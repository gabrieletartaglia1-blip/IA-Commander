/** Ondata 30, inneschi su sé stesse: altre frasi (costi pagati, metà, ricerche con parole chiave, modi con bersagli diversi, vita, energia). */
import { parseEffects } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { alivePlayers, bag, castSpec16, findPerm, isCreature, log, opponents, st11 } from '../game.ts';
import type { CardObject, GameState, PlayerId } from '../types.ts';
import { THOOK30, ME, addTgt, cap, cond, count, exOf, group, nv, number, perms, player, setObj, word } from './w30-trigself-lib.ts';
import type { St } from './w29-spells-read.ts';
import { ask, ids, num, pls, zones } from './w29-spells-run.ts';
import type { Cond, Group, Num, Step } from './w29-spells-run.ts';
import { attempt } from './w29-spells-read.ts';
import { inner, late30, trule30, sentence } from './w29-spells.ts';
import { cost30 } from './w30-trigself-cost.ts';
import { again, body30, compile30, defineFx, fx, headOf, push } from './w30-trigself-read.ts';
import { defineCond, defineFirstLine } from './w30-reg-trigself.ts';
import { log28 } from './turn-log.ts';

export const E = (t: string): Effect[] => parseEffects(t) ?? (() => { throw new Error(`Frase del motore non letta: ${t}`); })();
export const X_CARDS = (n: Num): Step => ({ op: 'effp', pv: 'you', e: [{ kind: 'draw', n: -9999 } as Effect], x: n });

// ————— Condizioni —————

const PAID: Record<string, string> = { surge: 'surge15', spectacle: 'spect20', madness: 'madness' };
defineCond<{ k: string }>({ id: 'costo30', read: (c) => { const m = /^(?:its|~'s) (surge|spectacle|madness) cost was paid$/.exec(c); return m ? { k: PAID[m[1]] } : undefined; }, open: ({ r, perm }) => perm?.obj.x11?.alt30 === r.k });
defineCond<{ c: string; n: number }>({ id: 'mana30', read: (c) => { const m = /^((?:\{[WUBRG]\})+) was spent to cast (?:it|~)$/.exec(c); const l = m && [...m[1].matchAll(/\{(\w)\}/g)].map((x) => x[1]); return l && l.length > 1 && l.every((x) => x === l[0]) ? { c: l[0], n: l.length } : undefined; }, open: ({ r, perm }) => [...String(perm?.obj.x11?.sc23 ?? '')].filter((x) => x === r.c).length >= r.n });
defineCond<{ n: number }>({ id: 'uguali30', read: (c) => { const m = /^at least (three|four|five) mana of the same color was spent to cast (?:it|~)$/.exec(c); return m ? { n: { three: 3, four: 4, five: 5 }[m[1]]! } : undefined; }, open: ({ r, perm }) => { const s = String(perm?.obj.x11?.sc23 ?? ''); return [...'WUBRG'].some((c) => [...s].filter((x) => x === c).length >= r.n); } });
defineCond<{ k: string; sp?: string; n?: number }>({
  id: 'vario30',
  read: (c) => {
    let m: RegExpExecArray | null;
    if (/^you cast it from your hand and there are five or more other creatures on the battlefield$/.test(c)) return { k: 'altre5' };
    if (/^there are twenty or more counters on it or you have twenty or more cards in hand$/.test(c)) return { k: 'rospo' };
    if (/^that player attacked you during their last turn$/.test(c)) return undefined;
    if ((m = /^an? (.+) crewed it this turn$/.exec(c))) return { k: 'equip', sp: m[1] };
    if (/^it was crewed by exactly two creatures$/.test(c)) return { k: 'equip2' };
    if (/^(?:it's|~ is) (?:a creature|not a token)$/.test(c)) return undefined;
    if ((m = /^(?:they|it|~) (?:were|was) (a creature|a nonland creature)$/.exec(c))) return { k: 'era' };
    if ((m = /^~ wasn't an? ([A-Z]\w+)$/.exec(c)) || (m = /^it's not an? ([A-Z]\w+)$/.exec(c))) return { k: 'nonera', sp: m[1] };
    if (/^it entered from (?:a|your) graveyard$/.test(c)) return { k: 'dalCim' };
    if (/^a card is exiled with (?:it|~)$/.test(c)) return { k: 'esil' };
    if (/^defending player has more cards in hand than you$/.test(c)) return { k: 'manoDif' };
    if (/^you gained (\d+) or more life this turn$/.test(c)) return undefined;
    return undefined;
  },
  open: ({ state, player: p, r, perm }) => {
    const me = perm && findPerm(state, perm.obj.id);
    const crew = ((me?.x11?.crew29 as { t: number; ids: number[] } | undefined)?.t === state.turn ? (me!.x11!.crew29 as { ids: number[] }).ids : []);
    switch (r.k) {
      case 'altre5': return perm?.obj.x11?.from21 === 'hand' && state.battlefield.filter((x) => isCreature(x.obj) && x.obj.id !== perm.obj.id).length >= 5;
      case 'rospo': return state.players[p].hand.length >= 20 || (!!me && (me.counters ?? 0) + Object.values(me.named ?? {}).reduce((a, b) => a + b, 0) >= 20);
      case 'equip': return crew.some((id) => { const x = findPerm(state, id); return !!x && castSpec16(x.obj, r.sp!); });
      case 'equip2': return new Set(crew).size === 2;
      case 'era': { const e = [...log28(state).ev].reverse().find((x) => x.e === 'leave' && x.o === perm?.obj.id); return !!e && /\bCreature\b/.test(e.c?.typeLine ?? perm?.obj.card.typeLine ?? ''); }
      case 'nonera': return !!perm && !castSpec16(perm.obj, r.sp!);
      case 'dalCim': { const f = perm?.obj.x11?.enterFrom29 as { t: number; f: string } | undefined; return f?.f === 'gy' && f.t === state.turn; }
      case 'esil': return state.players.some((q) => q.exile.some((o) => ((perm?.obj.x11?.exwL29 ?? me?.x11?.exw25 ?? []) as number[]).includes(o.id)));
      case 'manoDif': { const d = state.attacks.find((a) => a.attacker === perm?.obj.id)?.defender; return d !== undefined && state.players[d].hand.length > state.players[p].hand.length; }
      default: return false;
    }
  },
});

// ————— Carte descritte dal loro testo —————

/** Carte con un'abilità o una caratteristica che i filtri del motore non conoscono: si controlla il testo. */
const TXT: [RegExp, (m: RegExpExecArray) => string | undefined][] = [
  [/ with ((?:defender|deathtouch|hexproof|reach|trample|flashback|disturb|eternalize|embalm|awaken|flying|haste|flash|indestructible|lifelink|vigilance|menace|cycling|madness)(?:(?:,| or|, or)? (?:defender|deathtouch|hexproof|reach|trample|flashback|disturb|eternalize|embalm|flying|haste|flash|indestructible|lifelink|vigilance|menace|cycling|madness))*)(?= from | in |$)/, (m) => `(?:^|\\n|, )(?:${m[1].split(/,? or |, /).join('|')})\\b`],
  [/ with a kicker ability/, () => '(?:^|\\n)(?:Multik|K)icker'],
  [/ with no abilities/, () => '^$'],
  [/ with \{X\} in its mana cost/, () => 'COSTOX'],
];
export const cardsWith = (state: GameState, re: string): CardObject[] => zones(state).filter((o) => (re === 'COSTOX' ? /\{X\}/.test(o.card.manaCost) : new RegExp(re, 'i').test((o.card.oracleText ?? '').replace(/\([^)]*\)/g, '').trim())));
defineFx('txt', (r, s) => { r.c.o[s.v] = cardsWith(r.state, s.re).map((o) => o.id); });
{ const g0 = THOOK30.group!;
  THOOK30.group = (st, s, card) => {
    if (card) for (const [re, f] of TXT) {
      const m = re.exec(s), q = m && f(m);
      if (!m || !q) continue;
      const g = group(st, s.slice(0, m.index) + s.slice(m.index + m[0].length), card);
      if (!g || g.of) return null;
      const v = nv(st);
      st.steps.push(fx('txt', { v, re: q }));
      return { ...g, of: v };
    }
    if (!card && / with flash or haste$/.test(s)) return null;
    return g0(st, s, card);
  }; }
// Due gruppi: "a land card or a card with {X} in its mana cost".

// ————— Metà —————

defineFx('half', (r, s) => {
  for (const p of pls(r, s.pv)) {
    const q = r.state.players[p];
    const xs = s.k === 'hand' ? q.hand.length : s.k === 'lib' ? q.library.length : s.k === 'life' ? q.life : r.state.battlefield.filter((x) => x.controller === p && (!s.g.sp || s.g.sp.split('§').some((a: string) => castSpec16(x.obj, a)))).length;
    const n = (s.up ? Math.ceil : Math.floor)(xs / (s.d ?? 2));
    if (n <= 0) continue;
    r.c.p.meta = [p];
    const t: Step[] = s.k === 'hand' ? [{ op: 'zpick', v: 'meta', z: 'hand', by: 'meta', pv: 'meta', g: { sp: '' }, min: n, max: n, worst: true, txt: 'quali carte scarti?' }, { op: 'disc', v: 'meta' }]
      : s.k === 'lib' ? [{ op: 'effp', pv: 'meta', e: [{ kind: 'mill', n } as Effect] }] : s.k === 'life' ? [{ op: 'effp', pv: 'meta', e: [{ kind: 'loseLife', n } as Effect] }]
        : [{ op: 'pick', v: 'meta', by: 'meta', g: { ...s.g, pv: 'meta' }, min: n, max: n, harm: true, txt: 'cosa sacrifichi?' }, { op: 'sac', v: 'meta' }];
    r.c.q.unshift({ op: 'bind', p: 'meta', id: p } as never, ...t);
  }
});
trule30(/^(You|Each player|Each opponent|That player|Target opponent|Target player|) ?([Dd]iscards?|[Ss]acrifices?|[Mm]ills?|[Ll]oses?) (half|a third of|a tenth of) (?:the )?(cards in (?:their|your) hand|their library|(?:their|your) life|.+? (?:they|you) control)(?: of their choice)?, rounded (up|down)$/, (st, m) => {
  const pv = m[1] ? player(st, m[1], true) : 'you';
  if (!pv) return false;
  const k = /hand$/.test(m[4]) ? 'hand' : /library$/.test(m[4]) ? 'lib' : /life$/.test(m[4]) ? 'life' : 'perm';
  const g = k === 'perm' ? group({ ...st, t30: undefined }, m[4].replace(/ (?:they|you) control$/, '')) : { sp: '' };
  if (!g || (k === 'hand') !== /iscard/.test(m[2]) || (k === 'perm') !== /acrifice/.test(m[2]) || (k === 'lib') !== /ill/.test(m[2])) return false;
  st.steps.push(fx('half', { pv, k, g, up: m[5] === 'up', d: m[3] === 'half' ? 2 : /third/.test(m[3]) ? 3 : 10 }));
  return true;
});

// ————— Radiazioni, vita —————

trule30(/^(That player|They|Each opponent|Target player|Defending player) gets? (?:X|a number of) rad counters(?:,? (?:where X is|equal to) (.+))$/, (st, m) => { const pv = player(st, m[1], true); const n = pv && number(st, m[2]); if (!pv || n === undefined) return false; st.steps.push({ op: 'effp', pv, e: [{ kind: 'c9', id: 'rad22', n: -9999, s: 'you' } as Effect], x: n as Num }); return true; });
trule30(/^(They|That player|Each opponent) gets? THAT rad counters$/, () => false);
defineFx('noGain', (r, s) => { const l = (st11(r.state).noGain30 ??= []) as number[]; for (const p of pls(r, s.pv)) if (!l.includes(p)) { l.push(p); log(r.state, `${r.state.players[p].name} non può più guadagnare punti vita.`, p); } });
trule30(/^(?:That player|They) can't gain life for the rest of the game$/, (st) => { if (!st.ply) return false; st.steps.push(fx('noGain', { pv: st.ply })); return true; });
trule30(/^If a player is dealt damage this way, they (.+)$/, (st, m) => { if (!st.ply || !st.tg.length) return false; return sentence(st, `That player ${m[1].replace(/^(discard|lose|sacrifice|mill)\b/, '$1s')}`); });
trule30(/^Your life total becomes (.+)$/, (st, m) => { const n = m[1] === 'equal to your starting life total' ? 40 : number(st, m[1]); if (n === undefined) return false; st.steps.push({ op: 'setlife', pv: 'you', n }); return true; });
again(/^[Ii]t becomes equal to your starting life total$/, () => 'Your life total becomes equal to your starting life total');

// ————— Pezzi di frase —————

/** "Each opponent discards a card, loses 2 life, and sacrifices a creature": tre frasi. */
trule30(/^((?:Each|Target|That) (?:opponent|player)) ([a-z]+s [^,]+), ([a-z]+s [^,]+), and ([a-z]+s .+)$/, (st, m) => { const s = /^Target/.test(m[1]) ? 'That player' : m[1]; return sentence(st, `${m[1]} ${m[2]}`) && sentence(st, `${s} ${m[3]}`) && sentence(st, `${s} ${m[4]}`); });
trule30(/^(~|It) and (that creature|up to one (?:other )?target .+?) (phase out|connive)$/, (st, m) => {
  const r = perms(st, m[2], false);
  if (!r) return false;
  const v = nv(st);
  st.steps.push({ op: 'join', v, from: ['me', r.v] }, fx('phase', { v }));
  return m[3] === 'phase out';
});
trule30(/^(?:Draw|You draw) cards equal to (.+)$/, (st, m) => {
  let q: RegExpExecArray | null;
  let n: Num | undefined;
  if ((q = /^(.+?) or (the number of .+), whichever is greater$/.exec(m[1]))) { const a = number(st, q[1]), b = number(st, q[2]); n = a !== undefined && b !== undefined ? { k: 'var', f: 'maggiore', a, b } : undefined; }
  else if ((q = /^(the number of cards in .+? hand) minus (the number of cards in your hand)$/.exec(m[1]))) { const a = number(st, q[1].replace("defending player's", "that player's")), b = number(st, q[2]); n = a !== undefined && b !== undefined ? { k: 'sum', a, b: { k: 'hand', pv: 'you', mul: -1 } } : undefined; }
  else n = number(st, m[1]);
  if (n === undefined) return false;
  st.steps.push(X_CARDS(n));
  st.way = { v: '-', verb: 'drawn' };
  return true;
});
trule30(/^You gain life and draw cards equal to (.+)$/, (st, m) => { const n = number(st, m[1]); if (n === undefined) return false; st.steps.push({ op: 'effp', pv: 'you', e: [{ kind: 'gainLife', n: -9999 } as Effect], x: n }, X_CARDS(n)); return true; });
trule30(/^Mill twice X cards$/, (st) => sentence(st, 'Mill X cards') && sentence(st, 'Mill X cards'));
trule30(/^(?:That player|They|You) (?:get|take) that many additional .+$/, () => false);
trule30(/^Create half X (.+?) tokens?, rounded (up|down)$/, (st, m) => { const e = parseEffects(`Create a ${m[1]} token.`); if (!e || word('X') === undefined) return false; st.steps.push({ op: 'effp', pv: 'you', e, times: { k: 'x', half: m[2] as 'up' } }); return true; });
trule30(/^Draw half X cards, rounded (up|down)$/, (st, m) => { if (word('X') === undefined) return false; st.steps.push(X_CARDS({ k: 'x', half: m[1] as 'up' })); return true; });
trule30(/^Exile (?:all cards from )?(your|that player's) hand$|^Exile all cards from (your|that player's) hand$/, (st, m) => { const pv = (m[1] ?? m[2]) === 'your' ? 'you' : st.ply; if (!pv) return false; const v = nv(st); st.steps.push({ op: 'zsel', v, z: 'hand', pv, g: { sp: '' } }, { op: 'move', v, to: 'exile' }); setObj(st, { v, one: false, kind: 'card' }); st.way = { v, verb: 'exiled' }; return true; });
trule30(/^(They|You|That player) draws? (?:that|as) many cards$/, (st, m) => { const pv = m[1] === 'You' ? 'you' : st.ply; const n = number(st, 'THATMANY'); if (!pv || n === undefined) return false; st.steps.push({ ...X_CARDS(n), pv } as Step); return true; });
trule30(/^Draw that many cards$/, (st) => { const n = number(st, 'THATMANY'); if (n === undefined) return false; st.steps.push(X_CARDS(n)); return true; });
trule30(/^(Each opponent|Each player|That player) exiles (an?|two|three) (.*?cards?) from their (hand|graveyard) until ~ leaves the battlefield$/, (st, m) => {
  if (!sentence(st, `${m[1]} exiles ${m[2]} ${m[3]} from their ${m[4]}`)) return false;
  const i = st.steps.map((x) => x.op === 'move' && x.to === 'exile').lastIndexOf(true);
  if (i < 0) return false;
  st.steps[i] = fx('holdCard', { v: (st.steps[i] as { v: string }).v, to: m[4] });
  return true;
});
trule30(/^(Tap|Untap|Exile|Destroy|Sacrifice|Return) (it|~) and (.+)$/, (st, m) => {
  if (m[1] === 'Return' || (m[2] === 'it' && st.obj?.v !== 'me') || !/^(?:up to|target|all|each)/.test(m[3])) return false;
  const r = perms(st, m[3], !/you control$/.test(m[3]));
  if (!r) return false;
  const v = nv(st);
  st.steps.push({ op: 'join', v, from: ['me', r.v] });
  st.obj = st.perm = { v, one: false, kind: 'perm' };
  return sentence(st, `${m[1]} them`);
});
trule30(/^Return (all .+|each .+) to (?:its|their) owners?'s? hands?(?:, where X is (.+))?$/, (st, m) => {
  if (m[2]) { const n = number(st, m[2]); if (n === undefined) return false; const g = group(st, m[1].replace(/^(?:all|each) /, '').replace(/ with (toughness|power|mana value) X or (less|greater)/, '')); const q = / with (toughness|power|mana value) X or (less|greater)/.exec(m[1]); if (!g || !q) return false; const v = nv(st); st.steps.push({ op: 'sel', v, g: { ...g, q: [[({ toughness: 'th', power: 'pw', 'mana value': 'mv' } as const)[q[1] as 'power'], q[2] === 'less' ? '<=' : '>=', n]] } }, { op: 'move', v, to: 'hand' }); return true; }
  return false;
});
/** "… target X with mana value N or less, where X is …" dentro la descrizione: N si conta e diventa la condizione. */
trule30(/^(.*?\b(?:mana value|power|toughness)) X or (less|greater)(.*), where X is (.+)$/, (st, m) => {
  if (/\bX\b/.test(m[1] + m[3])) return false;
  const n = number(st, m[4]);
  if (n === undefined) return false;
  // Un permanente bersaglio: il conto va nella condizione, e chi lo controlla resta quello scritto nella descrizione.
  const t = /^(.*?)\b(another )?target ([^,]+?) with (mana value|power|toughness)$/.exec(m[1]);
  const own = / (?:an opponent controls|you control|you don't control)$/.exec(m[3])?.[0] ?? '';
  if (t && !/\bcards?\b|up to|any number/.test(t[1] + t[3]) && !st.loop) {
    const g = group(st, `${t[2] ? 'other ' : ''}${t[3]}${own}`);
    if (!g) return false;
    const q = ({ 'mana value': 'mv', power: 'pw', toughness: 'th' } as const)[t[4] as 'power'];
    const v = addTgt(st, { g: { ...g, q: [...(g.q ?? []), [q, m[2] === 'less' ? '<=' : '>=', n]] } }, 'permanent', !/[Dd]estroy|[Ee]xile|[Gg]ain control|[Tt]ap|[Rr]eturn/.test(t[1]));
    setObj(st, { v, one: true, kind: 'perm' }, 'permanent');
    return sentence(st, `${t[1]}it${own ? m[3].slice(0, m[3].length - own.length) : m[3]}`);
  }
  return sentence(st, `${m[1]} ${m[2] === 'less' ? 'less' : 'greater'} than or equal to ${m[4]}${m[3]}`);
});
trule30(/^([Tt]ap|[Ee]xile|[Dd]estroy|[Gg]oad|[Uu]ntap) (up to )?X (other )?target ([^,]+?)(?:, where X is (.+))?$/, (st, m) => {
  const n = m[5] ? number(st, m[5]) : word('X');
  const g = n === undefined ? undefined : group(st, `${m[3] ?? ''}${m[4]}`);
  if (n === undefined || !g) return false;
  const v = nv(st), verb = cap(m[1]);
  st.steps.push({ op: 'pick', v, g, min: m[2] ? 0 : n, max: n, harm: verb !== 'Untap', tg: true });
  setObj(st, { v, one: false, kind: 'perm' });
  return sentence(st, `${verb} them`);
});
again(/^(.+) target creatures? (you control|an opponent controls) with (greater|lesser) power$/, () => undefined);

// ————— Pescare e rimettere —————

late30(/^(.+?), then (?:you )?(discard|lose|gain|draw|create|put|exile|return|it|~|that player|each) (.+)$/, (st, m) => { if (/^If /.test(m[1])) return false; return attempt(st, (c) => sentence(c, m[1]) && sentence(c, `${/^(?:lose|gain)$/.test(m[2]) ? `You ${m[2]}` : cap(m[2])} ${m[3]}`)); });

// ————— Modi con giocatori diversi —————

defineFx('ppickx', (r, s) => {
  const no = r.c.p.usati ?? [];
  const qs = (s.w === 'all' ? alivePlayers(r.state) : opponents(r.state, r.player)).filter((q) => !no.includes(q.id));
  r.c.p[s.out] = [];
  if (!qs.length) return;
  const l = [...qs].sort((a, b) => (s.harm ? Number(a.id === r.player) - Number(b.id === r.player) || b.life - a.life : Number(b.id === r.player) - Number(a.id === r.player)));
  r.c.q.unshift(fx('ppickxgo', { out: s.out }));
  ask(r, r.player, 'ppick', l.map((q) => q.name), l.map((q) => q.id), 1, 1, [0], 'scegli un giocatore (diverso per ogni modo).');
});
defineFx('ppickxgo', (r, s) => { const p = ids(r, 'ppick'); r.c.p[s.out] = [...p]; (r.c.p.usati ??= []).push(...p); });
/** "Choose one or more. Each mode must target a different player." + righe puntate. */
defineFirstLine((script, line, isSpell) => {
  const m = /^(?:[A-Z][^—\n]{1,40} — )?((?:When|Whenever) [^,]+), choose one or (both|more)\. Each mode must target a different player\. (◆ .+)$/s.exec(line);
  if (!m || isSpell) return false;
  const ts = headOf(m[1]);
  const ms = m[3].split(/ ?◆ /).filter(Boolean);
  if (!ts) return false;
  const bodies = ms.map((x) => compile30(x, { t30: { head: m[1], line }, obj: { ...ME }, i: 0, nested: true, loop: true }));
  if (bodies.some((b) => !b || b.st.tg.length)) return false;
  const fix = (xs: Step[], t: string): Step[] => xs.map((x) => (x.op === 'ppick' ? fx('ppickx', { out: x.out, w: x.w, harm: x.w === 'opp' || !/\bdraws|returns|creates|\+1\/\+1|gains/.test(t) }) : x));
  const steps: Step[] = [{ op: 'let', v: 'fatti', n: 0 }, ...bodies.map((b, i): Step => { const t: Step[] = [...fix(b!.st.steps, ms[i]), { op: 'let', v: 'fatti', n: 1 }]; return i === ms.length - 1 ? { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'fatti' }, op: '=', b: 0 }, t, e: [{ op: 'may', t, txt: `anche questo modo? (${ms[i].slice(0, 80)})` }] } : { op: 'may', t, txt: `scegli questo modo? (${ms[i].slice(0, 80)})` }; })];
  push(script, ts, line, [{ kind: 'c9', id: 'pg29', s: JSON.stringify(steps) } as Effect]);
  return true;
});

// ————— "A, then repeat this process" —————

trule30(/^Repeat this process$|^[Rr]epeat this process once$/, () => false);

void cond; void count; void exOf; void inner; void cost30; void body30; void num; void bag;
export type { Cond, Group, PlayerId, St };
