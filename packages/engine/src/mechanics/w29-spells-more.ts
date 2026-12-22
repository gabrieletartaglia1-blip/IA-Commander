/**
 * Ondata 29, magie: altre famiglie di frasi. Voti, pile, nomi scelti, energia, "any player may have …",
 * "When that creature dies this turn", segnalini distribuiti, mana a scelta, ritorni a fine turno.
 */
import { NW, X, attempt, cap, cond, count, fork, group, number, nv, perms, player, pronoun, setObj, tgtPlayer, verb, withNum, word } from './w29-spells-read.ts';
import type { Ref, St } from './w29-spells-read.ts';
import type { Group, Num, Step } from './w29-spells-run.ts';
import { dest, inner, late, put, rule, sentence, zap } from './w29-spells.ts';

// Voti.
rule(/^(?:Starting with you, each player votes|Each player secretly votes) for ([\w' -]+?)(?:, ([\w' -]+?),)? or ([\w' -]+?)(?:, then those votes are revealed)?$/, (st, m) => { const opts = [m[1], m[2], m[3]].filter(Boolean); st.steps.push({ op: 'vote', opts }); st.votes = opts; return true; });
rule(/^If (\w+) gets more votes( or the vote is tied)?, (.+)$/, (st, m) => {
  const o = st.votes;
  if (!o || o.length !== 2 || !o.includes(m[1])) return false;
  const other = o.find((x) => x !== m[1])!;
  const t = inner(st, m[3]);
  if (!t) return false;
  st.steps.push({ op: 'if', c: { k: 'cmp', a: { k: 'var', v: `voti:${m[1]}` }, op: m[2] ? '>=' : '>', b: { k: 'var', v: `voti:${other}` } }, t });
  return true;
});

// "Any player may have ~ deal 5 damage to them. If no one does, …"
rule(/^Any (player|opponent) may (?:have ~ deal (\d+|X) damage to them|pay (\d+) life)$/, (st, m) => { const n = word(m[2] ?? m[3]); if (n === undefined) return false; st.steps.push({ op: 'punish', n, who: m[1] === 'player' ? 'all' : 'opp', ...(m[3] && { life: true }) }); return true; });
rule(/^If (?:no one does|no player does|no one pays), (.+)$/, (st, m) => { if (!st.steps.some((x) => x.op === 'punish')) return false; const t = inner(st, m[1]); if (!t) return false; st.steps.push({ op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'done' }, op: '=', b: 0 }, t }); return true; });

rule(/^[Cc]opy (?:the|that) spell$/, (st) => { if (!st.spell) return false; st.steps.push({ op: 'copysp', v: st.spell.v }); return true; });
rule(/^You may choose new targets for (?:the|that) copy$/, (st) => JSON.stringify(st.steps).includes('"copysp"'));

// Join forces, energia.
rule(/^Starting with you, each player may pay any amount of mana$/, (st) => { st.steps.push({ op: 'joinf' }); st.paid = true; return true; });
rule(/^You may pay any amount of \{E\}$/, (st) => { st.steps.push({ op: 'energy' }); st.paid = true; return true; });

// Prevenzione con un numero del contesto.
rule(/^Prevent the next (.+?) damage that would be dealt to (.+?) this turn(?:, where X is (.+))?$/, (st, m) => {
  const n = m[3] ? (m[1] === 'X' ? number(st, m[3]) : undefined) : word(m[1]);
  if (n === undefined) return false;
  if (m[2] === 'you') { st.steps.push({ op: 'prev', pv: 'you', n }); return true; }
  const r = perms(st, m[2], false);
  if (!r || r.kind !== 'perm') return false;
  st.steps.push({ op: 'prev', v: r.v, n });
  return true;
});

// Nomi.
rule(/^Choose an? (?:(nonland|artifact|creature|nonbasic land|noncreature, nonland) )?card name(?: other than a basic land card name)?$/, (st, m, s) => { const v = nv(st, 's'); st.steps.push({ op: 'nameopt', v, sp: m[1] ? m[1].replace(',', '') : /other than a basic/.test(s) ? 'nonbasic' : '' }); st.chosen = { ...st.chosen, name: v }; return true; });

// Pile.
const PILEBY = '(You|An opponent|Target opponent|Target player|That player|That opponent)';
rule(new RegExp(`^${PILEBY} separates? (?:those cards|them|those creatures|the revealed cards|all creatures (?:you|that player) controls?) into two piles$`), (st, m, s) => {
  const from = /all creatures/.test(s) ? undefined : st.shown ?? st.obj?.v;
  if (!from) return false;
  const by = m[1] === 'You' ? 'you' : player(st, m[1], true);
  if (!by) return false;
  const a = nv(st), b = nv(st);
  st.steps.push({ op: 'pile', from, a, b, by });
  st.piles = { a, b };
  return true;
});
rule(/^(Reveal the top (?:\w+|X plus one) cards of your library) and separate them into two piles$/, (st, m) => sentence(st, m[1]) && sentence(st, 'You separate those cards into two piles'));
function choose(st: St, by: string, worst: boolean): boolean {
  if (!st.piles) return false;
  const out = nv(st), rest = nv(st);
  st.steps.push({ op: 'pilec', ...st.piles, by, out, rest, ...(worst && { worst: true }) });
  st.pile = { out, rest };
  return true;
}
rule(new RegExp(`^${PILEBY} chooses? one of (?:those piles|the piles|them)$`), (st, m) => { const by = m[1] === 'You' ? 'you' : player(st, m[1], true); return !!by && choose(st, by, by !== 'you' && /(?:that|the chosen) pile into your hand|pile onto the battlefield under your/i.test(st.text)); });
rule(/^Put (that pile|the chosen pile|one pile|the pile of an opponent's choice) ((?:into|onto|on) .+?) and the other (?:pile )?((?:into|onto|on) .+)$/, (st, m) => {
  if (m[1] === 'one pile' && !choose(st, 'you', !/hand|battlefield/.test(m[2]))) return false;
  if (/opponent/.test(m[1])) { const by = player(st, 'an opponent', true); if (!by || !choose(st, by, /hand|battlefield/.test(m[2]))) return false; }
  const a = dest(m[2]), b = dest(m[3]);
  if (!st.pile || !a || !b) return false;
  put(st, st.pile.out, a);
  put(st, st.pile.rest, b);
  setObj(st, { v: st.pile.out, one: false, kind: a.to === 'bf' ? 'perm' : 'card' });
  st.way = { v: st.pile.out, verb: 'put' };
  return true;
});
rule(/^Put (?:that pile|the chosen pile) ((?:into|onto|on) .+)$/, (st, m) => { const d = dest(m[1]); if (!d || !st.pile || / and the other /.test(m[1])) return false; put(st, st.pile.out, d); st.shown = st.pile.rest; st.rest = st.pile.rest; return true; });
rule(/^(?:Put|Exile) the other pile(?: ((?:into|onto|on) .+))?$/, (st, m, s) => { const d = m[1] ? dest(m[1]) : /^Exile/.test(s) ? { to: 'exile' as const } : undefined; if (!d || !st.pile) return false; put(st, st.pile.rest, d); return true; });

// Un avversario sceglie fra le carte rivelate.
rule(new RegExp(`^(An opponent|Target opponent|That player|That opponent) chooses (${NW}) (?:(.+? cards?) )?(?:from among them|of those cards|of them|of the revealed cards|of the exiled cards)$`), (st, m) => {
  const from = st.rest && !st.rest.startsWith('hand:') ? st.rest : undefined;
  const by = from && player(st, m[1], true);
  const c = count(m[2]);
  const g: Group | undefined = m[3] ? group(st, m[3], true) : { sp: '' };
  if (!from || !by || !c || !g) return false;
  g.of = from;
  const v = nv(st), rest = nv(st);
  const mine = /(?:Put (?:that card|the chosen cards|those cards)|chosen cards?) (?:into your hand|onto the battlefield)|the chosen cards? into your hand/i.test(st.text);
  st.steps.push({ op: 'zpick', v, z: 'any', pv: '*', by, g, min: c.min, max: c.max, ...(mine && { worst: true }) }, { op: 'filt', v: rest, from, not: v });
  st.rest = rest;
  setObj(st, { v, one: c.max === 1, kind: 'card' });
  st.way = { v, verb: 'chosen' };
  return true;
});

// Segnalini distribuiti o spostati.
rule(new RegExp(`^Distribute (${NW}) (\\+1/\\+1|-1/-1) counters among (.+?)(?:, where X is (.+))?$`), (st, m) => {
  const n = m[4] ? number(st, m[4]) : word(m[1]);
  const t = m[3].replace(/^one, two, or three target/, 'up to three target').replace(/^one or two target/, 'up to two target');
  const r = n === undefined ? undefined : perms(st, t, m[2] === '-1/-1');
  if (n === undefined || !r || r.kind !== 'perm') return false;
  for (const x of st.steps) if (x.op === 'pick' && x.v === r.v) { if (x.min === 0 && /^(?:one|any)/.test(m[3])) x.min = 1; if (typeof n === 'number' && x.max === 999) x.max = n; }
  st.steps.push({ op: 'dist', v: r.v, n, ...(m[2] === '-1/-1' && { minus: true }) });
  return true;
});
rule(/^Move (all counters|any number of \+1\/\+1 counters|all \+1\/\+1 counters) from (.+?) onto (.+)$/, (st, m) => {
  const a = perms(st, m[2], true), A = a && { ...a }, b = A?.one ? perms(st, m[3], false) : undefined;
  if (!A || !b?.one || b.v === A.v || b.kind !== 'perm') return false;
  st.steps.push({ op: 'movc', a: A.v, b: b.v, ...(m[1] !== 'all counters' && { any: true }) });
  return true;
});

// "When that creature dies this turn, …"
rule(/^When (?:it|that creature|the creature) dies this turn, (.+)$/, (st, m, s) => {
  const o = /^When it /.test(s) ? st.perm : pronoun(st, 'that creature');
  if (!o?.one) return false;
  const c = fork(st);
  c.nested = true;
  c.steps = [];
  c.obj = c.perm = o;
  c.card = { v: o.v, one: true, kind: 'card' };
  if (!sentence(c, cap(m[1]))) return false;
  st.i = c.i;
  st.steps.push({ op: 'dies', v: o.v, e: c.steps });
  return true;
});

rule(/^Return (it|them|that card|those cards|the exiled cards?|that creature|those creatures) to the battlefield under (its owner's|their owners'|their owner's|your) control at the beginning of the next end step$/, (st, m) => {
  const r: Ref | undefined = st.card ?? st.obj;
  if (!r || r.one !== !/s$|^them$/.test(m[1]) && !/the exiled/.test(m[1])) return false;
  st.steps.push({ op: 'backend', v: r.v, ...(m[2] === 'your' && { you: true }) });
  return true;
});
rule(/^You gain hexproof until (end of turn|your next turn)$/, (st, m) => { st.steps.push({ op: 'phex', pv: 'you', ...(m[1] === 'end of turn' && { eot: true }) }); return true; });
rule(/^(?:Until your next turn, you gain hexproof|Until end of turn, you gain hexproof)$/, (st, _m, s) => { st.steps.push({ op: 'phex', pv: 'you', ...(/end of turn/.test(s) && { eot: true }) }); return true; });
rule(/^You and (permanents|creatures) you control gain hexproof until end of turn$/, (st, m) => { st.steps.push({ op: 'phex', pv: 'you', eot: true }); return sentence(st, `${cap(m[1])} you control gain hexproof until end of turn`); });
rule(/^Unattach all Equipment from (.+)$/, (st, m) => { const r = perms(st, m[1], true); if (!r || r.kind !== 'perm') return false; const v = nv(st); st.steps.push({ op: 'sel', v, g: { sp: 'Equipment', att: r.v } }, { op: 'unatt', v }); return true; });
rule(/^The damage can't be prevented$/, (st) => { const x = st.steps[st.steps.length - 1]; if (x?.op !== 'dmg') return false; x.np = true; return true; });
rule(/^(You create|Create) (?:an?|a) (.+? Role) token attached to (.+)$/, (st, m) => {
  const e = verb((t) => `Create a ${m[2]} token attached to ${t}`);
  const r = e && perms(st, m[3], /Cursed|Wicked/.test(m[2]) && /Cursed/.test(m[2]));
  if (!e || !r || r.kind !== 'perm') return false;
  st.steps.push({ op: 'do', v: r.v, e });
  return true;
});

// Punti vita.
rule(/^(Each player|Target player|Each opponent|Your)(?:'s)? life total becomes (.+)$/, (st, m) => {
  const pv = m[1] === 'Your' ? 'you' : player(st, m[1], false);
  const k = st.ply;
  st.ply = 'pc';
  const n = pv ? number(st, m[2]) : undefined;
  st.ply = k;
  if (!pv || n === undefined) return false;
  st.steps.push({ op: 'setlife', pv, n });
  return true;
});

// Mana a scelta.
const CI: Record<string, string[]> = { colors: ['W', 'U', 'B', 'R', 'G'] };
rule(/^Add (\w+) mana in any combination of (colors|\{[WUBRGC]\} and\/or \{[WUBRGC]\})(?:, where X is (.+))?$/, (st, m) => {
  const n = m[3] ? number(st, m[3]) : word(m[1]);
  const c = CI[m[2]] ?? [...m[2].matchAll(/\{(\w)\}/g)].map((x) => x[1]);
  if (n === undefined) return false;
  st.steps.push({ op: 'combo', n, c });
  return true;
});
rule(/^Add \{([WUBRGC])\} for each (.+)$/, (st, m) => { const w = withNum(st, `gain 1 life for each ${m[2]}`); if (!w?.x) return false; st.steps.push({ op: 'mana', n: w.x, c: m[1] }); return true; });

// Danno diviso in parti uguali.
rule(/^~ deals X damage divided evenly, rounded down, among (.+)$/, (st, m) => {
  if (word('X') === undefined) return false;
  const r = perms(st, m[1], true);
  if (!r || r.kind !== 'perm') return false;
  st.steps.push({ op: 'let', v: 'parte', n: { k: 'div', a: X, b: { k: 'size', v: r.v } } }, { op: 'dmg', v: r.v, n: { k: 'var', v: 'parte' } });
  return true;
});

// Carte dalla mano.
rule(new RegExp(`^(?:Then )?Put (${NW}) cards? from your hand (on top|on the bottom) of your library(?: in any order)?$`), (st, m) => {
  const n = word(m[1]);
  if (n === undefined) return false;
  const v = nv(st);
  st.steps.push({ op: 'zpick', v, z: 'hand', pv: 'you', g: { sp: '' }, min: n, max: n, worst: true }, { op: 'order', v }, { op: 'move', v, to: m[2] === 'on top' ? 'top' : 'bottom' });
  return true;
});
rule(/^(?:Then )?[Pp]ut (them|the rest|it) back (?:in any order|on top in any order)$/, (st, m) => { const v = m[1] === 'the rest' ? st.rest : st.shown ?? st.obj?.v; if (!v || v.startsWith('hand:')) return false; put(st, v, { to: 'top', order: true }); return true; });
rule(/^You may reveal (?:an? )(.*?)card you own from outside the game(?:,| and) put it into your hand$/, (st) => { st.steps.push({ op: 'log', t: "Fuori dalla partita non c'è nessuna carta da prendere." }); return true; });

// "Each player discards their hand, then draws that many cards [minus one]".
rule(/^(Each player|Target player|Each opponent|You|That player)(?: |$)(?:discards?|exiles?) (?:(?:their|your) hand|all the cards in (?:their|your) hand), then (draws?|creates?) that many (.+?)(?: (minus|plus) (\w+))?$/, (st, m) => {
  const pv = player(st, m[1], !/^(?:Each player|You)$/.test(m[1]));
  if (!pv) return false;
  const e1 = perPlayer(st, 'discards their hand');
  const e2 = perPlayer(st, `${m[2].replace(/s?$/, 's')} X ${m[3]}`);
  const k = m[4] ? word(m[5]) : 0;
  if (!e1 || !e2 || typeof k !== 'number' || e2.op !== 'effp') return false;
  e2.x = { k: 'var', v: 'mano', ...(k && { plus: m[4] === 'minus' ? -k : k }) };
  // Prima scartano tutti, poi ognuno pesca quante ne ha scartate.
  st.steps.push({ op: 'forp', pv, as: 'pc', body: [{ op: 'let', v: 'mano', n: { k: 'hand', pv: 'pc' } }, e1, e2] });
  return true;
});
function perPlayer(st: St, p: string): Step | undefined {
  const c = fork(st);
  c.steps = [];
  c.ply = 'pc';
  if (!sentence(c, `They ${p.replace(/^(\w+?)s /, '$1 ')}`) || c.steps.length !== 1) return undefined;
  st.i = c.i;
  return c.steps[0];
}

// "S if C": per ultima, quando nessun'altra regola ha letto la frase.
late(/^(.+?)(,?) (if|unless) (.+)$/, (st, m, s) => {
  if (/^If |^You may |\bwould\b|\binstead\b/.test(s) || /^able\b/.test(m[4]) || / pays? /.test(m[4])) return false;
  return attempt(st, (c) => {
    const n = c.steps.length;
    if (!sentence(c, m[1])) return false;
    // Prima si scelgono gli oggetti, poi si guarda la condizione (che può parlare di loro), poi si agisce.
    const body = c.steps.splice(n);
    const k = body.findIndex((x) => !['pof', 'pset', 'sel', 'filt', 'pick', 'zpick', 'zsel', 'join', 'top'].includes(x.op));
    if (k < 0) return false;
    c.steps.push(...body.slice(0, k));
    const cc = cond(c, m[4]);
    if (!cc) return false;
    c.steps.push({ op: 'if', c: m[3] === 'unless' ? { k: 'not', c: cc } : cc, t: body.slice(k) });
    return true;
  });
});
export type { Num };
void zap; void tgtPlayer;

// "Destroy all lands or all creatures".
rule(/^(Destroy|Exile|Tap) all (.+?) or all (.+)$/, (st, m) => {
  const v = nv(st, 's');
  const a = inner(st, `${m[1]} all ${m[2]}`), b = a && inner(st, `${m[1]} all ${m[3]}`);
  if (!a || !b) return false;
  st.steps.push({ op: 'opt', v, options: [m[2], m[3]], ai: 0, txt: 'quali?' }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v }, op: '=', b: 0 }, t: a, e: b });
  return true;
});
rule(/^If you (?:don't|didn't) (?:put (?:it|that card|the card) onto the battlefield|cast (?:it|that card)|put a card .+?|do so),? (.+)$/, (st, m) => {
  const at = st.steps[st.steps.length - 1];
  if (at?.op !== 'may') return false;
  const b = inner(st, m[1].replace(/^, /, ''));
  const x = st.steps[st.steps.length - 1];
  if (!b || x.op !== 'may') return false;
  x.e = [...(x.e ?? []), ...b];
  return true;
});
