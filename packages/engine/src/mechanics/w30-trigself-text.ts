/** Ondata 30, inneschi su sé stesse: le frasi. Ogni regola è come quelle di w29-spells.ts, ma vale solo per i testi degli inneschi. */
import { effectNeedsTarget, parseEffects, parseKeywordList } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { ME, addTgt, attempt, cap, cond, count, graveCards, group, hasX, nv, number, perms, player, pronoun, setObj, sing, usesX, verb, word } from './w30-trigself-lib.ts';
import type { Ref, St } from './w29-spells-read.ts';
import type { Cond, Group, Num, Step } from './w29-spells-run.ts';
import { except, inner, late30, trule30, sentence } from './w29-spells.ts';
import { THOOK30 } from './w30-trigself-lib.ts';
import { PAIRS, again, compile30, counters, did, fx } from './w30-trigself-read.ts';

// ————— Parole diverse per la stessa cosa —————

again(/ of that library\b/, (_m, s) => s.replace(/ of that library\b/, ' of their library'));
again(/ from among (?:the (?:milled cards|cards milled this way|cards exiled this way|cards revealed this way)|those exiled cards|those (?:nonland )?cards|cards (?:exiled|revealed|milled) this way|the (?:exiled|revealed) cards)\b/, (_m, s) => (/^(?:You may cast|Until|You may play)/.test(s) ? undefined : s.replace(/ from among [a-z ]*?(?:milled cards|cards milled this way|cards exiled this way|cards revealed this way|exiled cards|revealed cards|those nonland cards|those cards)\b/, ' from among them')));
// "A if C" = "If C, A".
again(/^((?!If |When )[^,"]+(?:, then [^,"]+)?) if ((?:you|it|~|that|its|there|an?|no|your|their) [^,"]+|~'s [^,"]+)$/, (m) => (/\bas$|instead$/.test(m[1]) || /\bmay\b/.test(m[1]) ? undefined : `If ${m[2]}, ${m[1].charAt(0) === '~' ? '~' : m[1].charAt(0).toLowerCase()}${m[1].slice(1)}`));
again(/^You may (.+) if ((?:you|~|there|~'s|it's) [^,"]+)$/, (m) => (/ (?:this turn|exiled)$/.test(m[1]) ? undefined : `If ${m[2]}, you may ${m[1]}`));
again(/^(?:You )?[Gg]et an amount of \{E\}\s+equal to (.+)$|^You get an amount of \{E\}\s+equal to (.+)$/, (m) => `You get X {E}, where X is ${m[1] ?? m[2]}`);
trule30(/^You get X \{E\}, where X is (.+)$/, (st, m) => { const n = number(st, m[1]); if (n === undefined) return false; st.steps.push(fx('getE', { n })); return true; });
/** "A and B, where X is N" con X in tutti e due: N si conta una volta sola. */
let VAR = 0;
trule30(/^(.*\bX\b.*?)(,? and |, then )(.*\bX\b.*), where X is ([^,]+)$/, (st, m) => {
  if (/\btarget\b.*\bcontrols\b$/.test(m[1]) || /[+-]X\/[+-]?X/.test(m[1]) && !/ until end of turn$/.test(m[1])) return false;
  const n = number(st, m[4]);
  if (n === undefined) return false;
  const v = `x${st.i++}`; VAR++;
  st.steps.push({ op: 'let', v, n });
  const b = /^(?:lose|gain|draw)\b/.test(m[3]) ? `you ${m[3]}` : m[3];
  return sentence(st, `${m[1]}, where X is VAR${v}`) && sentence(st, `${cap(b)}, where X is VAR${v}`);
});
void VAR;
{ const n0 = THOOK30.number!; THOOK30.number = (st, s) => { const m = /^VAR(x\d+)$/.exec(s); return m ? { k: 'var', v: m[1] } : n0(st, s); }; }

// ————— Subito ripetibili: cicli su giocatori —————

trule30(/^For each (opponent|player|other player|other opponent)(?: you have)?, (.+)$/, (st, m) => {
  const pv = player(st, `each ${m[1]}`, false);
  if (!pv) return false;
  const as = nv(st, 'it');
  const [ply, loop, way, obj, perm] = [st.ply, st.loop, st.way, st.obj, st.perm];
  st.ply = as; st.loop = true;
  let t = m[2].replace(/\bthat opponent\b/g, 'that player');
  const may = /^you may /.test(t) && /up to one/.test(t);
  if (may) t = t.replace(/^you may /, '');
  const body = inner(st, t);
  if (!body) return false;
  const [o, w] = [st.obj, st.way];
  st.ply = ply; st.loop = loop; st.way = way; st.obj = obj; st.perm = perm;
  // Quello che si è scelto a ogni giro, tutto insieme ("those creatures", "this way").
  if (o && o.v !== obj?.v) { const v = nv(st); st.steps.push({ op: 'join', v, from: [] }); body.push({ op: 'join', v, from: [v, o.v] }); setObj(st, { ...o, v, one: false }); }
  if (w && w.v !== way?.v && w.v !== '-') { const v = nv(st); st.steps.push({ op: 'join', v, from: [] }); body.push({ op: 'join', v, from: [v, w.v] }); st.way = { v, verb: w.verb }; }
  st.steps.push({ op: 'forp', pv, as, body });
  return true;
});

/** "Each player who discarded a card this way draws …", "each opponent who can't …": quelli per cui l'azione di prima è riuscita (o no). */
trule30(/^[Ee]ach (player|opponent|of those opponents) who (?:(can't|doesn't|didn't)(?: discard (?:an? )?(nonland card) this way)?|(?:discarded|sacrificed|exiled|searched|revealed|put) (?:an? |their |one or more )?(.+?)(?: this way)) (.+)$/, (st, m) => {
  if (!st.way || st.way.v === '-' || (!m[2] && !/this way/.test(m[0]))) return false;
  if (m[3]) m[4] = m[3];
  const pv = player(st, m[1] === 'player' ? 'each player' : 'each opponent', true);
  const g = (m[2] && !m[3]) || /^(?:cards?|library|permanent)$/.test(m[4]) ? { sp: '' } : group({ ...st, t30: undefined }, m[4], /card/.test(m[4]));
  if (!pv || !g) return false;
  const w = nv(st), [ply, loop] = [st.ply, st.loop];
  const way = st.way.v;
  st.ply = 'pc'; st.loop = true;
  const b = inner(st, `that player ${m[5]}`);
  st.ply = ply; st.loop = loop;
  if (!b) return false;
  const some: Cond = { k: 'some', v: w };
  st.steps.push({ op: 'forp', pv, as: 'pc', body: [{ op: 'filt', v: w, from: way, g: { ...g, pv: 'pc' } }, { op: 'if', c: m[2] ? { k: 'not', c: some } : some, t: b }] });
  return true;
});

// ————— Rimandare —————

const WHEN: Record<string, string> = { 'the next end step': 'end', 'your next end step': 'myEnd', 'end of combat': 'eoc', 'your next upkeep': 'myUpkeep', "the next turn's upkeep": 'upkeep' };
function later(st: St, w: string | undefined, text: string): boolean {
  if (!w || st.loop) return false;
  const c = compile30(cap(text), { ...st, tg: [], steps: [], open: undefined, nested: undefined, text });
  if (!c) return false;
  st.i = c.st.i;
  st.steps.push(fx('later', { w, e: c.e }));
  return true;
}
trule30(/^At the beginning of (the next end step|your next end step|your next upkeep|the next turn's upkeep), (.+)$/, (st, m) => later(st, WHEN[m[1]], m[2]));
trule30(/^At end of combat, (.+)$/, (st, m) => later(st, 'eoc', m[1]));
trule30(/^([^"]+?)(?: at the beginning of (the next end step|your next end step|your next upkeep)| at (end of combat))$/, (st, m) => {
  const c = /^(.+?), then (.+)$/.exec(m[1]);
  if (c && !/^[Ee]xile (?:it|~)$/.test(c[1])) return sentence(st, c[1]) && later(st, WHEN[m[2] ?? m[3]], c[2]);
  return later(st, WHEN[m[2] ?? m[3]], m[1]);
});
trule30(/^([^"]+?) at the beginning of the next end step unless (.+)$/, (st, m) => later(st, 'end', `${m[1]} unless ${m[2]}`));

// ————— Giocare carte esiliate —————

const ANY = '(?:,? and (?:you may spend mana as though it were mana of any (?:color|type) to cast (?:that spell|those spells|it|them|spells this way)|mana of any type can be spent to cast (?:that spell|those spells|it|them|spells this way)))?';
trule30(new RegExp(`^(?:Until (end of turn|the end of your next turn|your next end step), |For as long as (?:that card remains|those cards remain) (exiled), )?[Yy]ou may (play|cast|play lands and cast|look at and play|look at and cast) (it|them|that card|those cards|the exiled cards?|the exiled nonland card|one of (?:those cards|them|the exiled cards)|a card exiled this way|cards exiled this way|(?:[a-z ]+ |[A-Z][a-z]+ )?spells|(?:an?|one) (?:[a-z ]+ )?spell)( from among (?:them|those cards|those exiled cards|the exiled cards|cards exiled this way))?( this turn| until end of turn| until the end of your next turn| until your next end step| for as long as (?:it remains|they remain) exiled| for as long as you control ~)?( without paying (?:its|their) mana costs?)?${ANY}$`), (st, m, s) => {
  const dur = m[1] ?? m[2] ?? m[6]?.trim();
  if (!dur || st.way?.verb !== 'exiled' || !!m[1] && !!m[6]) return false;
  let v = st.way.v;
  const ref = m[4], one = /^(?:one of|a card|an? |one )/.test(ref);
  if (/^(?:it|that card|the exiled card)$/.test(ref) && !st.card) return false;
  if (/^(?:it|that card|the exiled (?:nonland )?card|those cards)$/.test(ref) && st.card) v = st.card.v;
  const q = /^(?:(?:an?|one) )?(.*?) ?spells?$/.exec(ref);
  if (q && (q[1] || m[3] !== 'play lands and cast')) {
    if (!m[5]) return false;
    if (q[1]) { const g = group(st, `${q[1]} card`, true); if (!g) return false; const w = nv(st); st.steps.push({ op: 'filt', v: w, from: v, g }); v = w; }
  }
  const until = /end of turn|this turn/.test(dur) && !/next/.test(dur) ? 'turn' : /next end step/.test(dur) ? 'nes' : /next turn/.test(dur) ? 'next' : 'exiled';
  st.steps.push(fx('play', { v, until, ...(/cast$/.test(m[3]) && !/lands/.test(m[3]) && { cast: true }), ...(one && { one: true }), ...(m[7] && { free: true }), ...(/control ~/.test(dur) && { ctl: true }), ...(/any (?:color|type)/.test(s) && { any: true }) }));
  return true;
});
const eachStep = (xs: Step[], f: (s: Record<string, any>) => boolean): boolean => { for (const x of [...xs].reverse() as Record<string, any>[]) { if (f(x)) return true; for (const k of ['t', 'e', 'body']) if (Array.isArray(x[k]) && eachStep(x[k], f)) return true; } return false; };
trule30(/^(?:If you cast (?:a spell|it|that card) this way, you may spend mana as though it were mana of any (?:color|type) to cast it|Mana of any type can be spent to cast (?:a spell this way|spells this way|that spell|those spells|it|them))$/, (st) => eachStep(st.steps, (x) => (x.op === 'fx:play' ? ((x.any = true), true) : false)));
trule30(/^(?:If (?:that spell|a spell cast this way|an instant or sorcery spell cast this way|it) would be put into (?:a|your|their|its owner's) graveyard(?: this turn)?, exile it instead)$/, (st) => eachStep(st.steps, (x) => (x.op === 'cast' ? ((x.ex = true), true) : false)));
/** "with mana value 8 or less", "if its mana value is odd": la condizione su una carta. */
function mvCond(st: St, t: string): Partial<Group> | undefined {
  let m: RegExpExecArray | null;
  if (t === 'odd') { st.steps.push({ op: 'let', v: 'uno', n: 1 }); return { odd: 'uno' }; }
  if ((m = /^(\d+) or (less|greater)$/.exec(t))) return { q: [['mv', m[2] === 'less' ? '<=' : '>=', Number(m[1])]] };
  if ((m = /^(?:less than or equal to|equal to or less than) (.+)$/.exec(t))) { const n = number(st, m[1]); return n === undefined ? undefined : { q: [['mv', '<=', n]] }; }
  return undefined;
}
trule30(/^You may cast (it|that card|the exiled card|the discarded card) without paying its mana cost(?: if (?:that spell's mana value is|its mana value is|it's a spell with mana value) (.+))?$/, (st, m) => {
  const r = st.card ?? (st.obj?.kind === 'card' ? st.obj : undefined);
  if (!r?.one) return false;
  const g = m[2] ? mvCond(st, m[2]) : undefined;
  if (m[2] && !g) return false;
  const left = nv(st);
  st.steps.push({ op: 'cast', v: r.v, max: 1, left, ...(g && { g: { sp: '', ...g } }) });
  st.way = { v: 'cast', verb: 'cast' };
  if (st.rest === r.v) st.rest = left;
  return true;
});
/** "You may cast a X spell [with …] from among them without paying its mana cost." */
trule30(/^You may cast (an?|any number of|up to (?:one|two|three)) (.*?)spells?( with (?:total )?mana value .+?)? from among (?:them|those cards|(?:the )?cards (?:exiled|milled|revealed) this way|the exiled cards) without paying (?:its|their) mana costs?$/, (st, m) => {
  if (!st.way || !/exiled|revealed|milled/.test(st.way.verb) || /total/.test(m[3] ?? '')) return false;
  const q = m[3] ? mvCond(st, m[3].replace(/^ with mana value /, '')) : {};
  const g = q && group(st, `${m[2]}card`, true);
  const c = count(m[1]);
  if (!g || !c) return false;
  const v = st.rest && !st.rest.startsWith('hand:') ? st.rest : st.way.v, left = nv(st);
  st.steps.push({ op: 'cast', v, max: c.max, g: { ...g, ...q }, left });
  st.rest = left;
  st.way = { v: 'cast', verb: 'cast' };
  return true;
});
trule30(/^If you (?:don't|didn't)(?: cast (?:it|that card|a spell)(?: this way)?)?, (.+)$/, (st, m) => {
  const at = st.steps[st.steps.length - 1];
  if (at?.op !== 'cast') return false;
  const b = inner(st, m[1]);
  if (!b) return false;
  st.steps.push({ op: 'if', c: { k: 'not', c: { k: 'some', v: 'cast' } }, t: b });
  return true;
});
trule30(/^If you cast a spell this way, (.+)$/, (st, m) => { if (st.way?.verb !== 'cast') return false; const b = inner(st, m[1]); if (!b) return false; st.steps.push({ op: 'if', c: { k: 'some', v: 'cast' }, t: b }); return true; });

// ————— Carte guardate o rivelate —————

trule30(/^(Exile|You may exile) (one|two|up to one|up to two|any number|an? .+? card) (?:of|from among) them( face down)?$/, (st, m) => {
  if (!st.rest || st.rest.startsWith('hand:')) return false;
  const one = /card$/.test(m[2]);
  const c = one ? { min: 1, max: 1 } : count(m[2] === 'any number' ? 'any number of' : m[2]);
  const g: Group | undefined = one ? group(st, m[2].replace(/^an? /, ''), true) : { sp: '' };
  if (!c || !g) return false;
  const v = nv(st), rest = nv(st), src = st.rest;
  st.steps.push({ op: 'zpick', v, z: 'any', pv: '*', g: { ...g, of: src }, min: /^You/.test(m[1]) ? 0 : c.min, max: c.max }, { op: 'filt', v: rest, from: src, not: v }, { op: 'move', v, to: 'exile' });
  st.rest = rest;
  setObj(st, { v, one: c.max === 1, kind: 'card' });
  st.way = { v, verb: 'exiled' };
  return true;
});
trule30(/^(You may put|Put|You may reveal) (an? .+? card) and\/or (an? .+? card) from among them (?:and put them )?((?:into|onto) .+)$/, (st, m) => sentence(st, `You may put ${m[2]} from among them ${m[4]}`) && (() => { const w = st.way; return sentence(st, `You may put ${m[3]} from among them ${m[4]}`) && !!w && !!st.way && (() => { const v = nv(st); st.steps.push({ op: 'join', v, from: [w.v, st.way!.v] }); st.way = { v, verb: 'put' }; return true; })(); })());
// "Reveal up to two creature cards from among them. Put the revealed cards into your hand."
trule30(/^(You may reveal|Reveal) (up to \w+|any number of|an?) (.+?) from among them$/, (st, m) => {
  if (!st.rest || st.rest.startsWith('hand:')) return false;
  const c = count(m[2]);
  const g = c && group(st, m[3], true);
  if (!c || !g) return false;
  const v = nv(st), rest = nv(st), src = st.rest;
  st.steps.push({ op: 'zpick', v, z: 'any', pv: '*', g: { ...g, of: src }, min: 0, max: c.max }, { op: 'filt', v: rest, from: src, not: v });
  st.rest = rest;
  setObj(st, { v, one: c.max === 1, kind: 'card' });
  st.way = { v, verb: 'revealed' };
  return true;
});
trule30(/^(Put one of them) into your hand and the other (into your graveyard|on the bottom of your library(?: in (?:any|a random) order)?)$/, (st, m) => sentence(st, `Put one of them into your hand and the rest ${m[2]}`));
// La carta in cima: "If it's a land card, …".
trule30(/^Look at the top card of (your library|that player's library)$/, (st, m) => {
  const pv = /^your/.test(m[1]) ? 'you' : st.ply;
  if (!pv) return false;
  const v = nv(st);
  st.steps.push({ op: 'top', v, pv, n: 1 });
  setObj(st, { v, one: true, kind: 'card' });
  st.rest = v; st.shown = v; st.way = { v, verb: 'revealed' };
  return true;
});
trule30(/^(You may put|Put|You may reveal it and put|That player puts) (it|that card) ((?:into|onto|on) .+)$/, (st, m) => {
  const r = st.card ?? (st.obj?.kind === 'card' ? st.obj : undefined);
  if (!r?.one || /attached|attacking/.test(m[3])) return false;
  const d = /^(?:into (?:your|their|its owner's) (hand|graveyard)|onto the (battlefield)( tapped)?( under your control)?|on (?:the )?(top|bottom) of (?:your|their|its owner's) library)$/.exec(m[3]);
  if (!d) return false;
  const to = d[1] === 'hand' ? 'hand' as const : d[1] ? 'gy' as const : d[2] ? 'bf' as const : d[5] as 'top';
  const mv: Step[] = [{ op: 'move', v: r.v, to, ...(d[2] && { ctl: 'you' }), ...(d[3] && { tap: true }) }];
  const v = nv(st);
  if (/may/.test(m[1])) { st.steps.push({ op: 'join', v, from: [] }, { op: 'may', t: [...mv, { op: 'join', v, from: [r.v] }], txt: `metti la carta ${to === 'bf' ? 'sul campo' : to === 'hand' ? 'in mano' : to === 'gy' ? 'nel cimitero' : 'nel grimorio'}?` }); st.open = { op: 'may', at: st.steps[st.steps.length - 1] }; st.way = { v, verb: 'put' }; } else { st.steps.push(...mv); st.way = { v: r.v, verb: 'put' }; }
  if (to === 'bf') st.obj = st.perm = { v: r.v, one: true, kind: 'perm' };
  return true;
});
trule30(/^If you (?:don't|didn't) (?:put (?:it|that card|the card|a card|cards?) (?:onto the battlefield|into your hand)(?: this way)?|put (?:a|no) .+? this way), (.+)$/, (st, m) => {
  if (st.way?.verb !== 'put' && st.way?.verb !== 'returned') return false;
  const w = st.way.v;
  const b = inner(st, m[1]);
  if (!b) return false;
  st.steps.push({ op: 'if', c: { k: 'not', c: { k: 'some', v: w } }, t: b });
  return true;
});
trule30(/^(Each player|Each opponent|That player|Target opponent) reveals the top card of their library$/, (st, m) => {
  const pv = player(st, m[1], true);
  if (!pv) return false;
  const v = nv(st);
  st.steps.push({ op: 'top', v, pv, n: 1, show: true });
  const one = !/^Each/.test(m[1]);
  setObj(st, { v, one, kind: 'card' });
  if (one) st.ply = pv;
  st.rest = v; st.shown = v; st.way = { v, verb: 'revealed' };
  return true;
});
trule30(/^Reveal (?:it|that card|the top card)$/, (st) => !!st.card);

// ————— Mani —————

trule30(/^(?:(Look at) (that player's|target opponent's|target player's) hand|(That player|Target opponent|Target player) reveals their hand)(?: and (you choose|choose) (an? .*?card(?: with .+?)?) from it)?$/, (st, m, s) => {
  if (!m[5]) return false;
  void s;
  return sentence(st, m[1] ? `Look at ${m[2]} hand` : `${m[3]} reveals their hand`) && sentence(st, `You choose ${m[5]} from it`);
});
trule30(/^You choose (an?) (noncreature, nonland card) from it$/, (st) => sentence(st, 'You choose a noncreature nonland card from it'));
trule30(/^(?:You may exile|Exile) (an? .*?card(?: with .+?)?) from (?:it|their hand) until ~ leaves the battlefield$/, (st, m, s) => {
  if (!sentence(st, `${/^You may/.test(s) ? 'You may choose' : 'You choose'} ${m[1]} from it`)) return false;
  st.steps.push(fx('holdCard', { v: st.card!.v }));
  st.way = { v: st.card!.v, verb: 'exiled' };
  return true;
});
trule30(/^Exile that card until ~ leaves the battlefield$/, (st) => { if (!st.card?.one || st.way?.verb !== 'chosen') return false; st.steps.push(fx('holdCard', { v: st.card.v })); st.way = { v: st.card.v, verb: 'exiled' }; return true; });
trule30(/^(?:You may exile|Exile) (an? .*?card(?: with .+?)?) from it$/, (st, m, s) => {
  if (!st.rest?.startsWith('hand:') || !sentence(st, `${/^You may/.test(s) ? 'You may choose' : 'You choose'} ${m[1]} from it`)) return false;
  st.steps.push({ op: 'move', v: st.card!.v, to: 'exile' });
  st.way = { v: st.card!.v, verb: 'exiled' };
  return true;
});

// ————— Dal cimitero —————

/** Una carta del cimitero come bersaglio scelto alla risoluzione (come le altre regole delle magie). */
trule30(/^(?:You may )?(?:return|put) (.+? cards?(?: .+?)?) from (your graveyard|that player's graveyard|an opponent's graveyard|a graveyard) (?:to|onto) the battlefield(.*)$/i, (st, m, s) => {
  const may = /^You may/.test(s);
  const t = `${/put/i.test(s.slice(0, 11)) ? 'Put' : 'Return'} ${m[1].replace(/^(?:up to one )?target /, may ? 'up to one target ' : m[1].startsWith('up') ? 'up to one target ' : 'target ')} from ${m[2]} ${/put/i.test(s.slice(0, 11)) ? 'onto' : 'to'} the battlefield`;
  const tail = /^(?: under your control)?( tapped)?(?: and attacking(?: that player)?)$/.exec(m[3]);
  if (!tail) return may && !m[3].includes('attack') ? sentence(st, t + m[3]) : false;
  if (!sentence(st, `${t} under your control`)) return false;
  st.steps.push(fx('atk', { v: st.obj!.v, ...(st.ply === 'ev' && { pv: 'ev' }) }));
  return true;
});
trule30(/^(?:It|That card|The token|Those tokens|The tokens|They) enters? tapped and attacking(?: that player| that opponent)?$/, (st) => { if (!st.perm || st.perm.v === 'me') return false; st.steps.push(fx('atk', { v: st.perm.v, ...(st.ply && { pv: st.ply }) })); return true; });

// ————— Pedine —————

trule30(/^(.*?)\b([Cc]reate) (an?|X|two|three|that many) tapped and attacking tokens? that(?:'s a copy|'re copies| are copies) of (.+)$/, (st, m) => {
  if (m[1] && !/^You may $/.test(m[1])) return false;
  if (!sentence(st, `Create ${m[3]} token${/^an?$/.test(m[3]) ? '' : 's'} that${/^an?$/.test(m[3]) ? "'s a copy" : ' are copies'} of ${m[4]}`)) return false;
  st.steps.push(fx('atk', { v: st.obj!.v, ...(st.loop && st.ply && { pv: st.ply }) }));
  return true;
});
trule30(/^Create (an?|X|two|three|four|five) (?:tapped and attacking (.+?) tokens?|(.+?) tokens? that(?:'s| are) tapped and attacking)( with .+)?$/, (st, m) => {
  if (/copy|copies/.test(m[0]) || !sentence(st, `Create ${m[1]} ${m[2] ?? m[3]} token${/^an?$/.test(m[1]) ? '' : 's'}${m[4] ?? ''}`) || !st.obj?.tok) return false;
  st.steps.push(fx('atk', { v: st.obj.v }));
  return true;
});

// ————— Assegnare —————

trule30(/^(You may )?[Aa]ttach (~|it|any number of target Equipment you control|(?:up to one )?target Equipment you control(?: with .+?)?|all Equipment on the battlefield) to (.+)$/, (st, m) => {
  const a = m[2] === '~' || (m[2] === 'it' && st.obj?.v === 'me') || (m[2] === 'it' && /target/.test(m[3]) && !st.steps.length) ? { ...ME } : m[2] === 'it' ? (st.obj?.one && st.obj.kind === 'perm' && /^that token$/.test(m[3]) ? st.obj : undefined) : perms(st, m[2], false);
  if (!a) return false;
  const A = { ...a };
  if (m[3] === 'it' && A.v === 'me' && st.perm) st.obj = st.perm;
  const b = m[3] === '~' || (m[3] === 'it' && A.v !== 'me' && st.t30!.head.includes('~')) ? { ...ME } : perms(st, m[3], false);
  if (!b || b.v === A.v || !b.one) return false;
  const s = fx('attach', { a: A.v, b: b.v });
  st.steps.push(m[1] ? { op: 'may', t: [s], txt: 'assegni?' } : s);
  st.way = { v: A.v, verb: 'put' };
  if (b.v !== 'me') setObj(st, b);
  return true;
});

trule30(/^Sacrifice all (.+?) you control$/, (st, m) => { const g = group(st, `${m[1]} you control`); if (!g) return false; const v = nv(st); st.steps.push({ op: 'sel', v, g }, fx('sacv', { v })); st.way = { v: 'sacd', verb: 'sacrificed' }; return true; });

// ————— Bonus —————

const PT = /^([+-])(\d+|X)\/([+-])(\d+|X)$/;
trule30(/^(~|It) (?:gets ([+-]\w+\/[+-]\w+))?(?: and )?(?:gains ([a-z, ]+?))? until end of turn(?:, where X is (.+)| for each (.+))?$/, (st, m) => {
  if (m[1] === 'It' && st.obj?.v !== 'me' || (!m[2] && !m[3])) return false;
  return pump(st, { ...ME }, m[2], m[3], m[4], m[5]);
});
function pump(st: St, r: Ref, pt: string | undefined, kw: string | undefined, where: string | undefined, each: string | undefined): boolean {
  const p = pt ? PT.exec(pt) : undefined;
  if (pt && !p) return false;
  const k = kw ? parseKeywordList(kw.replace(/, and |,? and /g, ', ')) ?? parseKeywordList(kw) : [];
  if (!k) return false;
  const x = where ? number(st, where) : each ? number(st, `the number of ${each}`) ?? number(st, `the number of ${plural(each)}`) : undefined;
  if ((where || each) && x === undefined) return false;
  const times = (n: Num, k: number): Num => (typeof n === 'number' ? n * k : { k: 'sum', a: n, b: 0, mul: k });
  const val = (sg: string, w: string): Num | undefined => { const n: Num | undefined = w === 'X' ? (where ? x : hasX() ? { k: 'x' } : undefined) : each && Number(w) ? times(x!, Number(w)) : Number(w); return n === undefined ? undefined : sg === '-' ? times(n, -1) : n; };
  const a = p ? val(p[1], p[2]) : 0, b = p ? val(p[3], p[4]) : 0;
  if (a === undefined || b === undefined) return false;
  st.steps.push(fx('pump', { v: r.v, p: a, t: b, ...(k.length && { kw: k }) }));
  return true;
}
const plural = (s: string) => s.replace(/^((?:other |attacking |[a-z]+ )*?)(creature|artifact|land|card|permanent|token|counter|enchantment|[A-Z][a-z]+)\b/, '$1$2s');
trule30(/^((?!You |~|It |If )[^",]+?) (?:each )?(gets?|gains?) (.+?) until end of turn(?:, where X is (.+)| for each (.+))?$/, (st, m) => {
  const bits = /^(?:gets? )?([+-]\w+\/[+-]\w+)?(?: and gains? )?([a-z, ]*)$/.exec(`${/^get/.test(m[2]) ? '' : ''}${m[3]}`);
  if (!bits || (!bits[1] && !bits[2])) return false;
  const neg = /^-|\/-[1-9X]/.test(bits[1] ?? '');
  const r = perms(st, m[1], neg);
  return !!r && r.kind === 'perm' && pump(st, { ...r }, bits[1], bits[2] || undefined, m[4], m[5]);
});

// ————— Dividere danni e segnalini —————

trule30(/^~ deals (\S+) damage divided as you choose among (.+?)(?:, where X is (.+))?$/, (st, m) => {
  const n = m[3] ? number(st, m[3]) : word(m[1]);
  if (n === undefined) return false;
  return divide(st, m[2], n);
});
trule30(/^~ deals damage equal to (.+?) divided as you choose among (.+)$/, (st, m) => { const n = number(st, m[1]); return n !== undefined && divide(st, m[2], n); });
function divide(st: St, to: string, n: Num): boolean {
  if (/^any number of targets$/.test(to)) { const v = nv(st); st.steps.push(fx('anyT', { v, max: 99 }), fx('divide', { v, n })); return true; }
  const r = perms(st, to, true);
  if (!r || r.kind !== 'perm') return false;
  st.steps.push(fx('divide', { v: r.v, n }));
  return true;
}
trule30(/^Distribute (\S+) \+1\/\+1 counters among (.+?)(?:, where X is (.+))?$/, (st, m) => {
  const n = m[3] ? number(st, m[3]) : word(m[1]);
  const r = n === undefined ? undefined : perms(st, m[2], false);
  if (n === undefined || !r || r.kind !== 'perm') return false;
  st.steps.push({ op: 'dist', v: r.v, n });
  return true;
});

// ————— Dadi, monete, voti —————

const inRow = (st: St, text: string): Step[] | undefined => { const c = compile30(text.endsWith('.') ? text : `${text}.`, { ...st, tg: [], steps: [], open: undefined, nested: true, loop: true, text }); if (!c || c.st.tg.length) return undefined; st.i = c.st.i; return c.st.steps; };
trule30(/^(?:Then )?[Rr]oll a (d\d+|six-sided die)((?: §\d+(?:—\d+)? \| [^§]+)+)$/, (st, m) => {
  const rows: object[] = [];
  let made = '';
  for (const r of m[2].split(' §').filter(Boolean)) {
    const x = /^(\d+)(?:—(\d+))? \| (.+)$/.exec(r);
    if (!x) return false;
    let t = x[3].trim();
    const more = /^Create (\w+) of those tokens$/.exec(t.replace(/\.$/, ''));
    if (more && made) t = made.replace(/^Create an? (.+?) token\b/, `Create ${more[1]} $1 tokens`);
    if (/^Create an? /.test(t)) made = t;
    const b = inRow(st, t);
    if (!b) return false;
    rows.push({ lo: Number(x[1]), hi: Number(x[2] ?? x[1]), t: b });
  }
  st.steps.push(fx('die', { n: /^d/.test(m[1]) ? Number(m[1].slice(1)) : 6, rows }));
  return true;
});
trule30(/^(?:Then )?[Rr]oll a (d\d+|six-sided die)$/, (st, m) => { st.steps.push(fx('die', { n: /^d/.test(m[1]) ? Number(m[1].slice(1)) : 6 })); return true; });
trule30(/^If the result is (\d+) or (less|greater|more), (?:you lose that much life|(.+))$/, (st, m) => {
  const b = m[3] ? inner(st, m[3].replace(/\bthat much damage\b/, 'VARDIE damage')) : [{ op: 'effp', pv: 'you', e: parseEffects('You lose X life.')!, x: { k: 'var', v: 'die' } } as Step];
  if (!b || /that much/.test(m[3] ?? '')) return false;
  st.steps.push({ op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'die' }, op: m[2] === 'less' ? '<=' : '>=', b: Number(m[1]) }, t: b });
  return true;
});
trule30(/^[Ff]lip (a|one|two|three|four|five|X) coins?(?: for each (opponent) you have)?$/, (st, m) => { const n = m[2] ? ({ k: 'cnt', c: 'x' } as Num) : word(m[1] === 'one' ? 'a' : m[1]); if (n === undefined || m[2]) return false; st.steps.push(fx('coins', { n })); return true; });
trule30(/^(?:For each flip you (win|lose)|If you (win|lose) the flip|If (?:both|all) coins come up (heads|tails)), (.+)$/, (st, m) => {
  if (!st.steps.some((x) => (x.op as string) === 'fx:coins')) return false;
  const b = inner(st, m[4]);
  if (!b) return false;
  const v = m[1] === 'win' || m[2] === 'win' || m[3] === 'heads' ? 'heads' : 'tails';
  st.steps.push(m[1] ? { op: 'rep', n: { k: 'var', v }, body: b } : m[3] ? { op: 'if', c: { k: 'cmp', a: { k: 'var', v: v === 'heads' ? 'tails' : 'heads' }, op: '=', b: 0 }, t: b } : { op: 'if', c: { k: 'cmp', a: { k: 'var', v }, op: '>', b: 0 }, t: b });
  return true;
});
trule30(/^[Ss]tarting with you, each player votes for (\w+) or (\w+)$/, (st, m) => { st.steps.push({ op: 'vote', opts: [m[1], m[2]] }); st.votes = [m[1], m[2]]; return true; });
trule30(/^(.+?) for each (\w+) vote(?:,? and (.+?) for each (\w+) vote)?$/, (st, m) => {
  if (!st.votes?.includes(m[2]) || (m[4] && !st.votes.includes(m[4]))) return false;
  const a = inner(st, m[1]), b = m[3] ? inner(st, m[3]) : [];
  if (!a || !b) return false;
  st.steps.push({ op: 'rep', n: { k: 'var', v: `voti:${m[2]}` }, body: a });
  if (m[3]) st.steps.push({ op: 'rep', n: { k: 'var', v: `voti:${m[4]}` }, body: b });
  return true;
});
trule30(/^For each (\w+) vote, (.+)$/, (st, m) => { if (!st.votes?.includes(m[1])) return false; const b = inner(st, m[2]); if (!b) return false; st.steps.push({ op: 'rep', n: { k: 'var', v: `voti:${m[1]}` }, body: b }); return true; });
/** Scelta malvagia. */
trule30(/^(That player|Each opponent) faces a villainous choice — (.+?), or (.+)$/, (st, m) => {
  const pv = player(st, m[1], true);
  if (!pv) return false;
  const ply = st.ply, loop = st.loop;
  st.ply = 'pc'; st.loop = true;
  const f = (t: string) => inner(st, t.replace(/\b[Tt]hat opponent\b/g, 'that player'));
  const a = f(m[2]), b = a && f(m[3]);
  st.ply = ply; st.loop = loop;
  if (!a || !b) return false;
  st.steps.push({ op: 'forp', pv, as: 'pc', body: [{ op: 'opt', v: 'vill', by: 'pc', options: [m[2], m[3]], ai: /sacrifice|discard/.test(m[2]) ? 1 : 0, txt: 'scelta malvagia:' }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'vill' }, op: '=', b: 0 }, t: a, e: b }] });
  return true;
});

// ————— Avversario scelto —————

trule30(/^[Cc]hoose (an opponent|a player|target opponent|target player)$/, (st, m) => { if (/^target/.test(m[1])) return !!player(st, m[1], true); const v = nv(st, 'p'); st.steps.push({ op: 'ppick', out: v, w: m[1] === 'a player' ? 'all' : 'opp', harm: m[1] !== 'a player' }); st.ply = v; return true; });
trule30(/^If (that player|target opponent) has more cards in hand than you, draw cards equal to the difference$/, (st) => {
  if (!st.ply) return false;
  st.steps.push({ op: 'effp', pv: 'you', e: parseEffects('Draw X cards.')!, x: { k: 'sum', a: { k: 'hand', pv: st.ply }, b: { k: 'hand', pv: 'you', mul: -1 } } });
  return true;
});

// ————— Controllo —————

trule30(/^[Gg]ain control of (.+?) for as long as (?:you control ~|~ remains on the battlefield)$/, (st, m, s) => {
  const r = perms(st, m[1], true);
  if (!r || r.kind !== 'perm') return false;
  st.steps.push(fx('stealWhile', { v: r.v, own: /you control ~$/.test(s) }));
  return true;
});

// ————— Diventare una copia —————

trule30(/^(?:You may have (~|it|that creature) become|(~|It|That creature) becomes) a copy of (.+?)( until end of turn)?(?:, except (.+?))?( until end of turn)?$/, (st, m, s) => {
  const who = m[1] ?? m[2];
  const x = who === '~' || (/^it$/i.test(who) && st.obj?.v === 'me') ? { ...ME } : perms(st, who, false);
  if (!x || x.kind !== 'perm' || !x.one) return false;
  const X = { ...x };
  if (m[5] && !/^(?:its name is ~ and )?it has this ability$/.test(m[5])) return false;
  const o = m[3] === '~' ? { ...ME } : /^(?:that card|the exiled card)$/.test(m[3]) ? st.card : perms(st, m[3], false);
  if (!o || !o.one || o.kind === 'spell') return false;
  const c = fx('copyOf', { v: X.v, of: o.v, ...((m[4] || m[6]) && { eot: true }), ...(m[5] && { keep: st.t30!.line ?? '', ...(/name/.test(m[5]) && { name: true }) }) });
  st.steps.push(/^You may/.test(s) ? { op: 'may', t: [c], txt: 'diventa una copia?' } : c);
  return true;
});
trule30(/^(?:You may have )?(?:the base power and toughness of (.+?) becomes?|(Its) base power and toughness become) equal to ~'s power and toughness until end of turn$/i, (st, m, s) => {
  const r = m[2] ? st.obj : perms(st, m[1], false);
  if (!r || r.kind !== 'perm' || r.v === 'me') return false;
  const c = fx('basePt', { v: r.v });
  st.steps.push(/^You may/.test(s) ? { op: 'may', t: [c], txt: 'cambi forza e costituzione?' } : c);
  return true;
});

// ————— Uscire dal campo: le carte esiliate con questa —————

trule30(/^(Return|Put) (the exiled cards?|each (?:permanent )?card exiled with (?:it|~)) (?:to|into|onto) (its owner's hand|their owners' hands|the battlefield)( tapped)?( under (?:your|its owner's|their owners'|the) control(?: of that card's owner)?)?$/, (st, m) => {
  if (st.steps.length && st.way?.verb === 'exiled') return false;
  const v = nv(st);
  st.steps.push(fx('exw', { v }));
  if (/permanent/.test(m[2])) st.steps.push({ op: 'filt', v, from: v, g: { sp: 'permanent' } });
  if (/hand/.test(m[3])) st.steps.push({ op: 'move', v, to: 'hand' });
  else { if (/^onto|^the/.test(m[3]) && !m[5]) return false; st.steps.push({ op: 'move', v, to: 'bf', ...(/your/.test(m[5]) && { ctl: 'you' }), ...(m[4] && { tap: true }) }); }
  st.way = { v, verb: 'returned' };
  return true;
});

// ————— Le frasi del motore con un solo bersaglio o pronome —————

late30(/\b(?:(?:up to one )?(?:another |other )?target |that (?:creature|permanent|land|artifact|token)\b|those (?:creatures|permanents|lands|tokens)\b|(?:^|\b)(?:it|them)\b)/i, (st, _m, s) => {
  if (/["]|\bif\b|\bunless\b|\bthis way\b|\bplayer\b|\bopponent\b(?! controls)|\bcards?\b|\bspell\b|graveyard|library|\bhand\b/i.test(s) || /^(?:You may|For each|Until|Choose)/.test(s)) return false;
  const re = /\b(?:(?:up to one )?(?:another |other )?target [^,]+?|that (?:creature|permanent|land|artifact|token)|those (?:creatures|permanents|lands|tokens)|it|them)(?=$|,|'s\b| (?:gets?|gains?|can't|doesn't|until|and|for|explores|connives|fights|attacks|blocks|becomes|deals|to|on|with|you control|an opponent controls)\b)/i;
  const m = re.exec(s);
  if (!m) return false;
  for (let end = m.index + m[0].length; end <= s.length; end = (() => { const k = s.slice(end + 1).search(/ |$|,/); return k < 0 ? s.length + 1 : end + 1 + k; })()) {
    const np = s.slice(m.index, end), rest = s.slice(end);
    if (/^'s/.test(rest) || /\b(?:target|that|those|it|its|them|they|their)\b/i.test(rest)) { if (end >= s.length) break; continue; }
    const pre = s.slice(0, m.index);
    const e = verb((t) => { const x = `${pre}${pre ? t : cap(t)}${rest}`; return x; });
    if (!e || (usesX(e) && !hasX())) { if (end >= s.length) break; continue; }
    if (attempt(st, (c) => {
      const r = /^(?:it)$/i.test(np) && c.obj?.v === 'me' ? { ...ME } : perms(c, np, /destroy|exile|damage|tap |gets -|can't|doesn't|sacrifice|loses/i.test(s) && !/untap/i.test(s));
      if (!r || r.kind !== 'perm' || r.mix) return false;
      c.steps.push({ op: 'do', v: r.v, e, ...(usesX(e) && { x: { k: 'x' } as Num }) });
      return true;
    })) return true;
    if (end >= s.length) break;
  }
  return false;
});
void addTgt; void cond; void graveCards; void pronoun; void sing; void counters; void did; void except; void effectNeedsTarget;
export type { Cond, Effect };
PAIRS.push(/^Choose .+ until end of turn\. /);
