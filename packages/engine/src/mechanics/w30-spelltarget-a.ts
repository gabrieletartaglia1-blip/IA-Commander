/** Ondata 30, magie con bersagli: le regole generali (numeri, condizioni, descrizioni e frasi che valgono per più carte). */
import { cur29, effectNeedsTarget, filterFrom, parseEffects } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { X_N } from '../text.ts';
import { O, V, is } from './w30-spelltarget-lib.ts';
import type { Cond, Group, Num, Step } from './w30-spelltarget-lib.ts';
import { HOOK30, NW, X, addTgt, anyTarget, attempt, become, cap, cond, count, fork, graveCards, group, low, number, nv, perms, plOf, player, pronoun, setObj, spec, spellTarget, tgtPlayer, usesX, verb, withNum, word } from './w29-spells-read.ts';
import type { Ref, St } from './w29-spells-read.ts';
import { dest, inner, left, manyP, prep30, prime30, put, rule30 as R, sentence, whole30 as W } from './w29-spells.ts';

// ————— Attrezzi —————

const HARM30 = /\bdeals? (?:[^.]* )?damage to that (?:permanent|creature)|-1\/-1 (?:counters?|until)|~ deals that much damage/;
prime30(/^Choose (target .+)$/, (st, m) => { if (/\b(?:cards?|spells?|players?|opponents?|abilit\w+|and target|any target)\b/.test(m[1]) || !HARM30.test(st.text)) return false; const r = perms(st, m[1], true); return !!r?.one && r.kind === 'perm'; });
export const S = (st: St, s: string): boolean => sentence(st, cap(s));
/** Il corpo di un innesco rimandato: `f` prepara i pronomi, poi la frase si legge come annidata. */
export function body(st: St, s: string, f?: (c: St) => void): Step[] | undefined {
  const c = fork(st);
  c.nested = true; c.steps = []; c.way = undefined;
  f?.(c);
  for (const p of s.split(/\. (?=[A-Z~])/)) if (!sentence(c, cap(p))) return undefined;
  st.i = c.i;
  return c.steps;
}
export const obj = (st: St, v: string, one = true, kind: Ref['kind'] = 'perm'): Ref => { const r: Ref = { v, one, kind }; setObj(st, r); return r; };
/** Effetti del motore per un permanente, applicati a `v`. */
export function doV(st: St, v: string, f: (t: string) => string, x?: Num): boolean { const e = verb(f); if (!e || (x !== undefined && !usesX(e))) return false; st.steps.push({ op: 'do', v, e, ...(x !== undefined && { x }) }); return true; }
/** Effetti del motore per un giocatore. */
export function effP(st: St, pv: string, s: string, x?: Num, out?: string): boolean {
  const e = parseEffects(`${s}.`);
  if (!e?.length || e.some(effectNeedsTarget) || (x !== undefined) !== usesX(e)) return false;
  st.steps.push({ op: 'effp', pv, e, ...(x !== undefined && { x }), ...(out && { out }) });
  return true;
}
/** Due (o più) bersagli scelti al lancio, legati da una relazione. */
export function twoTgt(st: St, d: string, rel: string, harm: boolean, n = 2): Ref | undefined {
  if (st.nested) return undefined;
  const sg = d.replace(/s\b(?= |$)/, '');
  const f = [d.replace(/\b(creature|permanent|artifact|land)s\b/g, '$1'), sg].map((y) => filterFrom(y)).find(Boolean);
  if (!f) return undefined;
  const vs = Array.from({ length: n }, (_, i) => addTgt(st, { f: String(f), ...(i && { dif: true, ...(rel && { rel30: rel }) }) }, 'permanent', !harm));
  const v = nv(st);
  st.steps.push({ op: 'join', v, from: vs });
  setObj(st, { v, one: false, kind: 'perm' }, d);
  return st.obj;
}
const pick = (st: St, g: Group, min: Num, max: Num, harm: boolean, one: boolean): Ref => { const v = nv(st); st.steps.push({ op: 'pick', v, g, min, max, harm, tg: true }); return obj(st, v, one); };
const harmT = (st: St): boolean => /\b(?:destroy|exile|damage|sacrifice|tap|gain control|return|-\d\/|-X\/|goad|can't)\b/i.test(st.text) && !/\+1\/\+1|gains? (?:flying|haste)|untap/i.test(st.text);

// ————— Numeri —————

HOOK30.number.push((st, s) => {
  let m: RegExpExecArray | null;
  if (/ as you cast ~$/.test(s)) return number(st, s.replace(/ as you cast ~$/, ''));
  if ((m = /^the number of (.+? cards) in your graveyard$/.exec(s))) { const g = group(st, m[1], true); if (!g) return undefined; const v = nv(st); st.steps.push({ op: 'zsel', v, z: 'gy', pv: 'you', g }); return { k: 'size', v }; }
  if ((m = /^the number of ([A-Z]\w+) you control$/.exec(s))) { const g = group(st, m[1]); return g ? { k: 'gsize', g: { ...g, who: 'you' } } : undefined; }
  if ((m = /^the number of (.+?) target (player|opponent) controls$/.exec(s))) { const g = group(st, m[1]); if (!g) return undefined; g.pv = tgtPlayer(st, m[2] as 'player', true); return { k: 'gsize', g }; }
  if (s === 'the number of permanents you control that are creatures and/or Vehicles') return { k: 'gsize', g: { sp: 'creature§Vehicle', who: 'you' } };
  if (/^the greatest amount of damage dealt by a source to a permanent or player this turn$/.test(s)) return { k: 'x30', c: 'maxdmg' };
  if ((m = /^the (?:total )?number of (.+?) those (?:players|opponents) control$/.exec(s)) && st.ply) { const g = group(st, m[1]); if (g) { g.pv = st.ply; return { k: 'gsize', g }; } }
  if (s === 'the event amount' || /^the (?:amount of )?damage prevented this way$/.test(s)) return V('evn');
  if (/^(?:the amassed Army's power|the power of the amassed Army)$/.test(s)) return { k: 'x30', c: 'army' };
  if (s === 'the result') return st.steps.some((x) => x.op === ('t30roll' as never)) ? V('roll') : undefined;
  if (/^(?:the damage dealt to you this turn)$/.test(s)) return { k: 'x30', c: 'dmgme' };
  if ((m = /^target (.+?)'s (power|toughness|mana value)$/.exec(s)) || (m = /^the (power|toughness|mana value) of target (.+)$/.exec(s))) {
    const [t, k] = /^(?:power|toughness|mana value)$/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
    const r = perms(st, `target ${t}`, false);
    return r?.one && r.kind === 'perm' ? { k: k === 'power' ? 'pw' : k === 'toughness' ? 'th' : 'mv', v: r.v } : undefined;
  }
  if ((m = /^the (total )?(power|toughness|mana value) of the (?:creature|permanent|card|spell|artifact|enchantment)s? (?:exiled|returned|destroyed|countered|you exiled|sacrificed)(?: this way)?$/.exec(s))) {
    const v = st.way?.v ?? st.card?.v;
    return v ? { k: m[2] === 'power' ? 'pw' : m[2] === 'toughness' ? 'th' : 'mv', v } : undefined;
  }
  if ((m = /^the (?:total )?number of (.+?) (?:those (?:opponents|players)|they|that player|its controller) controls?$/.exec(s)) && st.ply) { const g = group(st, m[1]); if (g) { g.pv = st.ply; return { k: 'gsize', g }; } }
  if ((m = /^the greatest (power|mana value|toughness) among (.+)$/.exec(s))) { const g = group(st, m[2]); if (!g) return undefined; const v = nv(st); const f = m[1] === 'power' ? 'pw' : m[1] === 'toughness' ? 'th' : 'mv'; st.steps.push({ op: 'sel', v, g: { ...g, ext: [f, 'max'] } }, { op: 'sel', v: `${v}a`, g: { sp: '', of: v } }, O('first', { v })); return { k: f, v }; }
  if ((m = /^the difference between those players' life totals$/.exec(s))) return V('diff');
  if ((m = /^the number of creatures? cards? exiled this way$/.exec(s)) && st.way?.verb === 'exiled') return { k: 'size', v: st.way.v };
  return undefined;
});

// ————— Condizioni —————

HOOK30.cond.push((st, s) => {
  let m: RegExpExecArray | null;
  if ((m = /^(.+?) or if (.+)$/.exec(s))) { const a = cond(st, m[1]), b = a && cond(st, m[2]); return a && b ? { k: 'or', a, b } : undefined; }
  if (/^a permanent you controlled or a token was destroyed this way$/.test(s) && st.way?.verb === 'destroyed') return { k: 'or', a: { k: 'some', v: st.way.v, g: { sp: '', who: 'you' } }, b: { k: 'x30', id: 'wastok', v: st.way.v } };
  if (/^~ was cast from a graveyard$/.test(s)) return { k: 'x30', id: 'fromgy' };
  if (/^you win(?: the flip)?$/.test(s) && JSON.stringify(st.steps).includes('t30flip')) return is(V('flip'), '=', 1);
  if (/^(?:you lose(?: the flip)?|it comes up tails)$/.test(s) && JSON.stringify(st.steps).includes('t30flip')) return is(V('flip'), '=', 0);
  if (/^it comes up heads$/.test(s) && JSON.stringify(st.steps).includes('t30flip')) return is(V('flip'), '=', 1);
  if (/^you win$/.test(s) && JSON.stringify(st.steps).includes('t30clash')) return is(V('clash'), '=', 1);
  if (/^it's your combat phase$/.test(s)) return { k: 'x30', id: 'combatMine' };
  if (/^it isn't your main phase$/.test(s)) return { k: 'not', c: { k: 'x30', id: 'mainMine' } };
  if (/^at least three colorless mana was spent to cast ~$/.test(s)) return { k: 'x30', id: 'colorless3', n: 3 };
  if ((m = /^\{([WUBRG])\}\{([WUBRG])\} was spent to cast ~$/.exec(s))) return { k: 'and', a: { k: 'spent', c: m[1] }, b: { k: 'spent', c: m[2] } };
  if ((m = /^the result is (\d+) or (less|greater)$/.exec(s))) return is(V('roll'), m[2] === 'less' ? '<=' : '>=', Number(m[1]));
  if (/^that permanent is destroyed this way$|^that creature dies this way$/.test(s)) return st.way?.verb === 'destroyed' ? { k: 'some', v: st.way.v } : undefined;
  if ((m = /^an? (white |blue |black |red |green )?(creature|land|permanent|artifact) (?:dies|was destroyed|is destroyed) this way$/.exec(s)) && st.way?.verb === 'destroyed') return { k: 'some', v: st.way.v, g: { sp: `${m[1] ?? ''}${m[2] === 'permanent' ? '' : m[2]}`.trim() } };
  if (/^that land was (nonbasic|legendary)$/.test(s) && st.perm) return { k: 'some', v: st.perm.v, g: { sp: /nonbasic/.test(s) ? 'nonbasic land' : 'legendary' } };
  if ((m = /^(?:that (?:creature|permanent)|it) was an? ([A-Z]\w+)( planeswalker)?$/.exec(s)) && st.perm) return { k: 'some', v: st.perm.v, g: { sp: `${m[1]}${m[2] ?? ''}` } };
  if (/^you controlled that (?:artifact|creature|permanent)$/.test(s) && st.perm) return { k: 'some', v: st.perm.v, g: { sp: '', who: 'you' } };
  if (/^you control neither creature$/.test(s) && st.perm) return { k: 'not', c: { k: 'some', v: st.perm.v, g: { sp: '', who: 'you' } } };
  if (/^you control more creatures than that spell's controller$/.test(s) && st.spell) { const v = nv(st, 'p'); st.steps.push({ op: 'pof', v: st.spell.v, out: v }); return is({ k: 'gsize', g: { sp: 'creature', who: 'you' } }, '>', { k: 'gsize', g: { sp: 'creature', pv: v } }); }
  if ((m = /^its controller has more than (\w+) cards in hand$/.exec(s)) && st.perm) { const p = plOf(st, 'controller', st.perm); const n = word(m[1]); return p && n !== undefined ? is({ k: 'hand', pv: p }, '>', n) : undefined; }
  if (/^target player has exactly 10 life$/.test(s)) { const p = tgtPlayer(st, 'player', true); return is({ k: 'life', pv: p }, '=', 10); }
  if (/^target opponent has more cards in hand than you$/.test(s)) { const p = tgtPlayer(st, 'opponent', true); return is({ k: 'hand', pv: p }, '>', { k: 'hand', pv: 'you' }); }
  if (/^damage is prevented this way$/.test(s) && st.nested) return is(V('evn'), '>', 0);
  if (/^it shares a color with a creature you control$/.test(s) && st.obj) return { k: 'x30', id: 'sharecol', v: st.obj.v };
  if (/^(?:that card|it) has mana value (\d+) or less$/.test(s) && st.card) return is({ k: 'mv', v: st.card.v }, '<=', Number(/\d+/.exec(s)![0]));
  if ((m = /^its mana value is less than or equal to (.+)$/.exec(s)) && st.obj?.one) { const v = st.obj.v, n = number(st, m[1]); return n === undefined ? undefined : is({ k: 'mv', v }, '<=', n); }
  return undefined;
});

// ————— Descrizioni —————

const COLR = 'white|blue|black|red|green';
/** Code che il motore non conosce: diventano prove `GROUP30`. */
const TAILS: [RegExp, string | ((st: St) => string | undefined)][] = [
  [/ with mana value less than or equal to the number of cards in its controller's graveyard$/, 'mvgy'], [/ with an even mana value$/, 'even'], [/ with an odd mana value$/, 'odd'], [/ with no counters on (?:it|them)$/, 'noctr'],
  [/ that (?:was|were) put there from the battlefield this turn$/, 'bfturn'], [/ that (?:was|were) put (?:there|into (?:a|your) graveyard) from (?:the battlefield|anywhere) this turn$/, 'gyturn'], [/ (?:that )?you own$/, 'own'], [/ that blocked this turn$/, 'blockedturn'], [/ you own or control$/, 'ownctl'], [/ with no abilities$/, 'vanilla'], [/ that have -1\/-1 counters on them$/, 'minus'],
  [/ that blocked or was blocked by a legendary creature this turn$/, 'fought:legendary creature'], [/ that blocked or was blocked by an? ([A-Z]\w+) this turn$/, 'fought:Zombie'], [/ that is snow or could produce \{C\}$/, 'snowC'], [/ that was dealt damage this turn$/, 'hurt'],
];
HOOK30.group.push((st, s, card) => {
  for (const [re, k] of TAILS) if (re.test(s)) { const id = typeof k === 'string' ? k : k(st); const g = id && group(st, s.replace(re, ''), card); if (!g) return undefined; g.x30 = [g.x30, id].filter(Boolean).join('&'); return g; }
  let m: RegExpExecArray | null;
  if (!card && (m = /^(.+?) you control that's (?:an? )?([A-Z]\w+) or (?:an? )?([A-Z]\w+)$/.exec(s))) return { sp: `${m[2]}§${m[3]}`, who: 'you' };
  if (!card && (m = /^(.+?) you control (with .+)$/.exec(s))) return group(st, `${m[1]} ${m[2]} you control`);
  if (!card && s === 'Spirit, creature with disturb, or enchantment') return { sp: '', x30: 'exorcism' };
  if (!card && s === 'planeswalker that was activated this turn or tapped creature') return { sp: '', x30: 'cutshort' };
  // "land with the same name as that card" e simili restano alle regole vecchie.
  return undefined;
});
HOOK30.perms.push((st, s, harm) => {
  let m: RegExpExecArray | null;
  if ((m = /^(?:each |those )?(?:creatures?|permanents?) (?:that had (?:an? )?.+? counters? put on (?:it|them) this way)$/.exec(s))) return st.way?.verb === 'countered' ? { v: st.way.v, one: false, kind: 'perm' } : undefined;
  if (/^each creature that had .+ put on it this way$/.test(s)) return st.way?.verb === 'countered' ? { v: st.way.v, one: false, kind: 'perm' } : undefined;
  if (/^the (?:chosen|targeted) (?:creatures?|permanents?|lands?|artifacts?)$/.test(s) && st.perm) return st.perm;
  if ((m = /^two target (.+?) (?:that )?(?:controlled by )(different players|the same (?:player|opponent))$/.exec(s))) return twoTgt(st, `${m[1]}${/same opponent/.test(s) ? ' an opponent controls' : ''}`.replace(/s( an opponent|$)/, '$1'), m[2] === 'different players' ? 'difctl' : 'samectl', harm);
  if ((m = /^two target (permanents|creatures) that share (an? (?:permanent|card) type|no creature types)$/.exec(s))) return twoTgt(st, m[1].replace(/s$/, ''), /no/.test(m[2]) ? 'nosubshare' : 'sharetype', harm);
  if ((m = /^(any number of|up to X) target (.+?) (?:controlled by different players|with different controllers)$/.exec(s))) {
    const g = group(st, m[2]);
    if (!g) return undefined;
    const v = nv(st), a = nv(st), p = nv(st, 'p'), pc = nv(st, 'it');
    st.steps.push({ op: 'join', v, from: [] }, { op: 'pset', out: p, w: 'all' }, { op: 'forp', pv: p, as: pc, body: [{ op: 'pick', v: a, g: { ...g, pv: pc }, min: 0, max: 1, harm, tg: true }, { op: 'join', v, from: [v, a] }] });
    return obj(st, v, false);
  }
  if ((m = /^(target creature) and each other creature that shares a color with it$/.exec(s))) { const a = perms(st, m[1], harm); if (!a) return undefined; const A = a.v, b = nv(st), v = nv(st); st.steps.push({ op: 'sel', v: b, g: { sp: 'creature', ex: A, same: ['color', A] } }, { op: 'join', v, from: [A, b] }); return obj(st, v, false); }
  if ((m = /^any number of target (.+?) with equal toughness$/.exec(s))) { const g = group(st, m[1]); if (!g) return undefined; const a = pick(st, g, 0, 1, harm, true).v; const b = pick(st, { ...g, ex: a, x30: `eqth:${a}` }, 0, { k: 'size', v: a, mul: 999 }, harm, false).v; const v = nv(st); st.steps.push({ op: 'join', v, from: [a, b] }); return obj(st, v, false); }
  if ((m = /^target (.+? with no counters on it|.+? you own|.+? you own or control|.+? that blocked this turn|.+? that blocked or was blocked by .+|.+? that is snow or could produce \{C\}|Spirit, creature with disturb, or enchantment|planeswalker that was activated this turn or tapped creature|.+? with mana value less than or equal to .+|.+? with mana value less than or equal to the number of cards in its controller's graveyard)$/.exec(s))) {
    const g = group(st, m[1]);
    if (!g) return undefined;
    if (st.nested) return pick(st, g, 1, 1, harm, true);
    return obj(st, addTgt(st, { g }, 'permanent', !harm));
  }
  if ((m = /^(target .+?) you control and all Auras you control attached to it$/.exec(s))) { const a = perms(st, `${m[1]} you control`, harm); if (!a) return undefined; const A = a.v, b = nv(st), v = nv(st); st.steps.push({ op: 'sel', v: b, g: { sp: 'Aura', att: A, who: 'you' } }, { op: 'join', v, from: [A, b] }); return obj(st, v, false); }
  if ((m = /^(target creature|any number of target creatures) and all (white )?Auras (you own )?attached to (?:it|them)$/.exec(s))) { const a = perms(st, m[1], true); if (!a) return undefined; const A = a.v, b = nv(st), v = nv(st); st.steps.push({ op: 'sel', v: b, g: { sp: `${m[2] ?? ''}Aura`, att: A, ...(m[3] && { x30: 'own' }) } }, { op: 'join', v, from: [A, b] }); return obj(st, v, false); }
  return undefined;
});
HOOK30.spell.push((st, s) => {
  if (st.nested) return undefined;
  let m: RegExpExecArray | null;
  const T = (sp: object, one = true): Ref => { const r: Ref = { v: addTgt(st, { sp: sp as never }, 'spell', false), one, kind: 'spell' }; setObj(st, r); return r; };
  if (s === "target spell with mana value less than or equal to the number of cards in its controller's graveyard") return T({ sp: '', x30: 'mvgy' });
  if (/^target spell or ability(?: with one or more targets)?$/.test(s)) return T({ sp: '', ab: true, ...(/one or more/.test(s) && { x30: 'tgt' }) });
  if (s === "target spell that's the second spell cast this turn") return T({ sp: '', x30: 'second' });
  if (s === 'target spell that targets only a player') return T({ sp: '', x30: 'oneP' });
  if (s === 'target spell that targets only a single permanent or player') return T({ sp: '', x30: 'oneAny' });
  if (s === 'target instant or sorcery spell that targets only a single permanent or player') return T({ sp: 'instant or sorcery', x30: 'oneAny' });
  if ((m = /^target creature spell with power or toughness (\d+) or less$/.exec(s))) return undefined;
  // "target instant spell, sorcery spell, or triggered ability"
  const parts = s.replace(/^target /, '').split(/,? or |, /);
  const abil = parts.filter((p) => /\bability$/.test(p)), sps = parts.filter((p) => / spell$/.test(p));
  if (abil.length && sps.length && abil.length + sps.length === parts.length) {
    const a = abil.map((p) => ({ 'triggered ability': 'trig', 'activated ability': 'act' } as Record<string, string>)[p]);
    const sp = spec(sps.map((p) => p.slice(0, -6)).join(' or '));
    if (a.some((x) => !x) || !sp) return undefined;
    return T({ sp, ab: true, x30: a.length === 2 ? 'orab' : a[0] === 'trig' ? 'ortrig' : 'oract' });
  }
  return undefined;
});

// ————— Neutralizzare —————

R(/^Counter (target .+?|that spell|the chosen spell)$/, (st, m) => {
  const r = /^target/.test(m[1]) ? spellTarget(st, m[1]) : st.spell;
  if (!r) return false;
  st.steps.push(O('ctr', { v: r.v }));
  st.way = { v: 'ctd', verb: 'countered' };
  return true;
});
const CTL = "(?:that spell|it|the spell|an? [a-z ]+ spell)";
W(new RegExp(`^(Counter .+?)\\. If (that|the|an? [a-z ]+) spell is countered this way, (put (?:it|that card) into its owner's hand instead of into that player's graveyard|(?:put (?:it|that card)|you may put (?:it|that card)) on (the bottom|top|your choice of the top or bottom) of its owner's library instead of into (?:that player's|its owner's) graveyard|exile it instead of putting it into its owner's graveyard|exile it with \\w+ time counters on it instead of putting it into its owner's graveyard|put that card onto the battlefield under your control instead of into its owner's graveyard)$`), (st, m) => {
  if (!S(st, m[1]) || /unless/.test(m[1])) return false;
  const x = st.steps[st.steps.length - 1] as unknown as { op: string; to?: string; v: string };
  if (x.op !== 't30ctr') return false;
  const sp = /^an? /.test(m[2]) ? spec(m[2].replace(/^an? /, '').replace(/^permanent$/, 'permanent')) : '';
  if (sp === undefined) return false;
  st.card = { v: 'ctd', one: true, kind: 'card' };
  st.obj = st.card;
  const permSp = /^a permanent/.test(m[2]);
  const g: Group = permSp ? { sp: 'artifact or creature or enchantment or planeswalker or battle or land' } : { sp };
  const w = (q: Step[]) => st.steps.push(...(/^an? /.test(m[2]) ? [{ op: 'if', c: { k: 'some', v: 'ctd', g }, t: q } as Step] : q));
  if (/hand/.test(m[3].slice(0, 40))) w([{ op: 'move', v: 'ctd', to: 'hand' }]);
  else if (/onto the battlefield/.test(m[3])) { w([O('back', { v: 'ctd', ctl: 'you' })]); }
  else if (/^exile it with/.test(m[3])) { const n = word(/with (\w+)/.exec(m[3])![1]); if (n === undefined) return false; w([{ op: 'move', v: 'ctd', to: 'exile' }, O('suspend', { v: 'ctd', n })]); }
  else if (/^exile/.test(m[3])) w([{ op: 'move', v: 'ctd', to: 'exile' }]);
  else if (/your choice/.test(m[3])) w([{ op: 'opt', v: 'tb', options: ['in fondo', 'in cima'], ai: 0, txt: 'dove metti la carta?' }, { op: 'if', c: is(V('tb'), '=', 0), t: [{ op: 'move', v: 'ctd', to: 'bottom' }], e: [{ op: 'move', v: 'ctd', to: 'top' }] }]);
  else w([{ op: 'move', v: 'ctd', to: /bottom/.test(m[3]) ? 'bottom' : 'top' }]);
  st.way = { v: 'ctd', verb: 'countered' };
  return true;
});
R(/^If it doesn't have suspend, it gains suspend$/, (st) => JSON.stringify(st.steps).includes('t30suspend'));
R(/^Put ~ on the bottom of its owner's library$/, (st) => { st.steps.push(O('selfbot')); return true; });
R(/^Exile ~$/, (st) => { st.steps.push(O('exself')); return true; });
R(/^(?:You may choose new targets for|Change the target of) (target .+?|that spell|it|that spell or ability|the copy|the copies|the copies you control)(?: with a single target)?$/, (st, m, s) => {
  if (/^the cop/.test(m[1])) return JSON.stringify(st.steps).includes('t30copysp');
  let r = st.spell;
  if (/^target/.test(m[1])) r = spellTarget(st, m[1]);
  if (!r) return false;
  if (/with a single target$/.test(s)) { const t = st.tg[st.tg.length - 1] as { s?: string }; const d = JSON.parse(String(t.s)); d.sp.x30 = [d.sp.x30, 'one'].filter(Boolean).join('&'); t.s = JSON.stringify(d); }
  st.steps.push(O('retg', { v: r.v }));
  return true;
});
R(/^(?:Then )?[Cc]opy (target .+?|that spell|it|that spell or ability)(?:, except it isn't legendary if the spell is legendary)?( twice)?$/, (st, m, s) => {
  if (/card/.test(m[1])) return false;
  const r = /^target/.test(m[1]) ? spellTarget(st, m[1], / you control/.test(m[1])) : st.spell && (m[1] !== 'it' || st.obj?.kind === 'spell') ? st.spell : undefined;
  if (!r) return false;
  st.steps.push(O('copysp', { v: r.v, ...(m[2] && { n: 2 }), ...(/legendary/.test(s) && { nl: true }) }));
  return true;
});
R(/^Gain control of (target .*spell.*|that spell)( and you may choose new targets for it)?$/, (st, m) => {
  const r = m[1] === 'that spell' ? st.spell : spellTarget(st, m[1]);
  if (!r) return false;
  st.steps.push(O('ctlsp', { v: r.v }), ...(m[2] ? [O('retg', { v: r.v })] : []));
  setObj(st, r);
  return true;
});
R(/^Exile (target .*spell.*)$/, (st, m) => { const r = spellTarget(st, m[1]); if (!r) return false; st.steps.push({ op: 'move', v: r.v, to: 'exile' }); st.way = { v: r.v, verb: 'exiled' }; st.card = { v: r.v, one: true, kind: 'card' }; return true; });
/** "Counter target spell unless its controller pays {2} plus an additional {1} for each X". */
R(/^Counter (target .*spell|that spell|the chosen spell) unless its controller pays (?:\{(\d+)\} plus an additional )?\{(\d+)\} for each (.+)$/, (st, m) => {
  const r = /^target/.test(m[1]) ? spellTarget(st, m[1]) : st.spell;
  if (!r) return false;
  const c = fork(st);
  c.way = st.way;
  const w = withNum(st, `gain ${m[3]} life for each ${m[4]}`);
  if (w?.x === undefined) return false;
  const p = nv(st, 'p');
  st.steps.push({ op: 'pof', v: r.v, out: p }, { op: 'unless', pv: p, n: m[2] ? { k: 'sum', a: w.x, b: Number(m[2]) } : w.x, t: [], e: [O('ctr', { v: r.v })] });
  return true;
});
R(/^Counter (target .*spell) unless its controller (discards their hand|exiles all cards from their graveyard|has ~ deal (\d+) damage to them)$/, (st, m) => {
  const r = spellTarget(st, m[1]);
  if (!r) return false;
  const p = nv(st, 'p'), v = nv(st);
  const c = [O('ctr', { v: r.v })];
  st.steps.push({ op: 'pof', v: r.v, out: p });
  if (/hand/.test(m[2])) st.steps.push({ op: 'may', by: p, t: [O('disch', { pv: p })], e: c, txt: 'scarti la tua mano per non far neutralizzare la magia?' });
  else if (/graveyard/.test(m[2])) st.steps.push({ op: 'may', by: p, t: [{ op: 'zsel', v, z: 'gy', pv: p, g: { sp: '' } }, { op: 'move', v, to: 'exile' }], e: c, txt: 'esili il tuo cimitero per non far neutralizzare la magia?' });
  else st.steps.push({ op: 'may', by: p, t: [{ op: 'dmg', pv: p, n: Number(m[3]) }], e: c, txt: `subisci ${m[3]} danni per non far neutralizzare la magia?` });
  return true;
});
R(/^Counter up to (one|two|four) target (spells?|spells and\/or abilities)( unless its controller pays mana equal to (.+))?$/, (st, m) => {
  const v = nv(st), a = nv(st), p = nv(st, 'p');
  const n = m[4] ? number(st, m[4]) : undefined;
  if (m[3] && n === undefined) return false;
  st.steps.push(O('pickst', { v, max: word(m[1]), ...(/abil/.test(m[2]) && { ab: true }) }), O('forst', { v, as: a, body: n === undefined ? [O('ctr', { v: a })] : [{ op: 'pof', v: a, out: p }, { op: 'unless', pv: p, n, t: [], e: [O('ctr', { v: a })] }] }));
  return true;
});

// ————— Monete, dadi, scontri —————

R(/^(?:Then )?[Ff]lip a coin$/, (st) => { st.steps.push(O('flip')); return true; });
R(/^Clash with an opponent$/, (st) => { st.steps.push(O('clash')); return true; });
R(/^(?:Then )?[Rr]oll a (d20|six-sided die)(?: and add (.+))?$/, (st, m) => { const n = m[2] ? number(st, m[2]) : undefined; if (m[2] && n === undefined) return false; st.steps.push(O('roll', { sides: m[1] === 'd20' ? 20 : 6, ...(n !== undefined && { plus: n }) })); return true; });
prep30((t) => t.replace(/([a-z.]) (\d+\+) \| /g, '$1 $2 | ').replace(/([.!]) (\d+(?:—\d+)?|\d+\+|\d+ or (?:less|more|greater)) (?:\||—) (?=[A-Z~])/g, '$1 ⟦$2⟧ '));
W(/^([^⟦]*?)\.? (⟦.+)$/, (st, m) => {
  for (const p of m[1].split(/\. (?=[A-Z~])/)) if (!S(st, p)) return false;
  if (!JSON.stringify(st.steps).includes('t30roll')) return false;
  const rows = [...m[2].matchAll(/⟦([^⟧]+)⟧ ([^⟦]+)/g)];
  let left0: Step[] = [];
  const base = fork(st);
  const out: Step[] = [];
  for (const [, k, tx] of rows) {
    const c = fork(base);
    c.i = st.i;
    const b = body(c, tx.trim().replace(/\.$/, ''), undefined);
    if (!b) return false;
    st.i = c.i;
    const q = /^(\d+)(?:—(\d+))?(\+| or more| or greater| or less)?$/.exec(k);
    if (!q) return false;
    const lo = Number(q[1]), hi = q[3] ? 999 : Number(q[2] ?? q[1]);
    out.push({ op: 'if', c: q[3] === ' or less' ? is(V('roll'), '<=', lo) : lo <= 1 && hi < 999 ? is(V('roll'), '<=', hi) : { k: 'and', a: is(V('roll'), '>=', lo), b: is(V('roll'), '<=', hi) }, t: b });
  }
  void left0;
  st.steps.push(...out);
  return true;
});

// ————— Rimandare —————

const WHEN: Record<string, string> = { 'the next end step': 'end', 'your next end step': 'myEnd', 'the next upkeep': 'upkeep', 'your next upkeep': 'myUpkeep', 'your next main phase': 'myMain', 'your next first main phase': 'myMain1', 'your next precombat main phase': 'myMain1' };
R(/^At the beginning of (the next end step|your next end step|the next upkeep|your next upkeep|your next main phase|your next first main phase), (.+)$/, (st, m) => { const b = body(st, m[2]); if (!b?.length) return false; st.steps.push(O('late', { w: WHEN[m[1]], q: b })); return true; });
R(/^(.+?) at the beginning of (the next end step|your next upkeep|your next main phase|your next end step)$/, (st, m) => { if (/^(?:At|Until|If|When)/.test(m[1])) return false; const b = body(st, m[1]); if (!b?.length) return false; st.steps.push(O('late', { w: WHEN[m[2]], q: b })); return true; });
R(/^At this turn's next end of combat, (.+)$/, (st, m) => { const b = body(st, m[1]); if (!b?.length) return false; st.steps.push(O('late', { w: 'eoc', q: b })); return true; });
/** Le carte esiliate tornano. */
R(/^(?:Return|return) (that card|those cards|each of them|the exiled cards?|it|them) to the battlefield( tapped)? under (its owner's|their owners?'?s?|your) control( tapped)?(?: with (an?|two|three|X)(?: additional)? \+1\/\+1 counters? on (?:it|them))?$/, (st, m) => {
  const r = st.card ?? st.obj;
  if (!r || (st.way?.verb !== 'exiled' && !st.nested)) return false;
  const n = m[5] ? word(m[5] === 'an' ? 'a' : m[5]) : undefined;
  if (m[5] && n === undefined) return false;
  st.steps.push(O('back', { v: r.v, ...((m[2] || m[4]) && { tap: true }), ...(m[3] === 'your' && { ctl: 'you' }), ...(n !== undefined && { ctr: n }) }));
  st.perm = st.obj = { v: r.v, one: r.one, kind: 'perm' };
  return true;
});
function lastBack(st: St): Record<string, unknown> | undefined {
  const find = (q: Step[]): Record<string, unknown> | undefined => { for (let i = q.length - 1; i >= 0; i--) { const x = q[i] as unknown as { op: string; q?: Step[] }; if (x.op === 't30back') return x as never; if (x.op === 't30late' && x.q) { const y = find(x.q); if (y) return y; } } return undefined; };
  return find(st.steps);
}
R(/^If it enters as a creature, it enters with an additional \+1\/\+1 counter on it$/, (st) => { const b = lastBack(st); if (!b) return false; b.cr = 1; return true; });
R(/^Each of them enters with an additional \+1\/\+1 counter on it if it's a creature and an additional loyalty counter on it if it's a planeswalker$/, (st) => { const b = lastBack(st); if (!b) return false; b.cr = 1; b.pw = 1; return true; });
/** Dal cimitero al campo, con segnalini secondo il tipo: si riscrive il passo `move` appena fatto. */
const toBack = (st: St): Record<string, unknown> | undefined => {
  for (let i = st.steps.length - 1; i >= 0; i--) { const x = st.steps[i]; if (x.op === 'move' && x.to === 'bf') { const b = O('back', { v: x.v, ...(x.ctl && { ctl: x.ctl }), ...(x.tap && { tap: true }), ...(x.ctr && { ctr: x.ctr }) }); st.steps[i] = b; return b as never; } if ((x as { op: string }).op === 't30back') return x as never; }
  return undefined;
};
R(/^(?:If a creature enters this way, it enters|It enters) with (an|two) additional \+1\/\+1 counters? on it(?: if it's a creature)?$/, (st, m, s) => { const b = toBack(st); if (!b) return false; b[/creature/.test(s) ? 'cr' : 'ctr'] = m[1] === 'an' ? 1 : 2; return true; });
R(/^If a Hero enters this way, it enters with two additional \+1\/\+1 counters on it$/, (st) => { const b = toBack(st); if (!b) return false; b.hero = 2; return true; });
R(/^Each of them enters with an additional -1\/-1 counter on it$/, (st) => { const b = toBack(st); if (!b) return false; b.minus = 1; return true; });
R(/^If (\{[WUBRG]\}) was spent to cast ~, that creature enters with an additional \+1\/\+1 counter on it$/, (st, m) => { const b = toBack(st); if (!b) return false; const i = st.steps.indexOf(b as never); st.steps[i] = { op: 'if', c: { k: 'spent', c: m[1][1] }, t: [{ ...b, ctr: 1 } as never], e: [b as never] }; return true; });

// ————— "Whenever that creature … this turn" —————

const evt = (s: string) => s.replace(/\bthat many cards\b/g, 'cards equal to the event amount').replace(/\bthat much (damage|life)\b/g, '$1 equal to the event amount');
R(/^(?:Until end of turn, )?[Ww]hen(?:ever)? (that creature|the creature|it|target creature|a creature you control|a creature dealt damage this way|that creature deals|those creatures) (deals (?:combat )?damage(?: to (?:a player|a player or planeswalker|that player))?|is dealt damage(?: by an attacking creature)?|dies)(?: this turn)?, (.+)$/, (st, m, s) => {
  if (!/this turn|^Until end of turn/.test(s)) return false;
  const mine = m[1] === 'a creature you control';
  const o = mine ? undefined : m[1] === 'target creature' ? perms(st, m[1], false) : m[1] === 'a creature dealt damage this way' ? (st.way?.verb === 'dealt damage' ? { v: st.way.v, one: true, kind: 'perm' as const } : undefined) : st.perm;
  if (!mine && !o) return false;
  const die = m[2] === 'dies', to = /^is dealt/.test(m[2]);
  if (/by an attacking/.test(m[2])) return false;
  const b = body(st, evt(m[3]), (c) => {
    if (die) { const r: Ref = { v: 'evo', one: true, kind: 'perm' }; c.obj = c.perm = r; c.card = { ...r, kind: 'card' }; c.hist = [r]; } else if (o) c.obj = c.perm = { v: o.v, one: true, kind: 'perm' };
    if (/player/.test(m[2])) c.ply = 'evq';
  });
  if (!b?.length) return false;
  st.steps.push(O('watch', { e: die ? 'die' : 'dmg', ...(o ? { v: o.v } : { me: true }), ...(to && { side: 'to' }), ...(/combat/.test(m[2]) && { f: 'combat' }), ...(/that player/.test(m[2]) ? { toP: st.ply } : /player/.test(m[2]) ? { toP: 'any' } : {}), ...(/planeswalker/.test(m[2]) && { orPw: true }), q: b }));
  return true;
});

// ————— Riflessive: "When you … this way, …" —————

R(/^When (you (?:do|search your library this way|discard a nonland card this way|reveal an? .+? card this way|win the flip)|a creature is put onto the battlefield this way), (.+)$/, (st, m) => {
  let c: Cond | undefined;
  if (/discard a nonland/.test(m[1])) c = st.way?.verb === 'discarded' ? { k: 'some', v: st.way.v, g: { sp: 'nonland' } } : undefined;
  else if (/reveal|put onto/.test(m[1])) c = st.card || st.obj ? { k: 'some', v: (/put onto/.test(m[1]) ? st.obj : st.card ?? st.obj)!.v } : undefined;
  else {
    const last = st.steps[st.steps.length - 1];
    if (last?.op === 'may' && st.open?.op === 'may') { const b = inner(st, m[2]); const x = st.steps[st.steps.length - 1]; if (!b || x.op !== 'may') return false; x.t.push(...b); return true; }
    c = is(1, '=', 1);
  }
  if (!c) return false;
  const t = inner(st, m[2]);
  if (!t?.length) return false;
  st.steps.push({ op: 'if', c, t });
  return true;
});

// ————— Catena (Chain of …) —————

R(/^(?:Then )?[Tt]hat (?:player(?: or that permanent's controller)?|creature's controller|permanent's controller) may (?:pay (\{.+\})|discard a card|sacrifice a land of their choice|copy ~ and may choose (?:a new target|new targets) for (?:that|the) copy)$/, (st, m, s) => {
  if (!/If the player does, they may copy ~|may copy ~/.test(st.text)) return false;
  let p = st.ply && /^Then that player may copy|^That player may copy/.test(s) ? st.ply : undefined;
  if (!p) { const o = plOf(st, 'controller', st.perm ?? st.obj); if (!o) return false; p = o; if (/player or/.test(s) && st.ply) { p = nv(st, 'p'); st.steps.push({ op: 'pjoin', out: p, from: [st.ply, o] }); } }
  st.steps.push(O('chain', { pv: p, ...(m[1] && { mana: m[1] }), ...(/discard/.test(s) && { disc: true }), ...(/sacrifice/.test(s) && { land: true }) }));
  return true;
});
R(/^If the player does, they may copy ~ and may choose a new target for that copy$/, (st) => JSON.stringify(st.steps).includes('t30chain'));

// ————— Chi scopre una creatura (Polymorph) —————

W(/^(?:For each (?:of those creatures|creature (?:exiled|destroyed) this way|permanent (?:destroyed|exiled) this way), )?([Ii]ts controller|[Tt]hat creature's controller|[Tt]hat player|The player|its controller) reveals cards from the top of their library until (?:they reveal )?an? (.+?)(?: is revealed)?(?:, puts that card onto the battlefield|\. (?:That player|The player|They) puts? that card onto the battlefield|, puts that card (?:into their hand)|\. That player may cast that card without paying its mana cost),? (?:(?:and|then) )?(?:(shuffles)|(?:puts )?) ?(?:the rest|all other cards revealed this way)? ?(into their library|on the bottom of their library in a random order)$/, (st, m, s) => {
  const from = st.way && /destroyed|exiled/.test(st.way.verb) ? (/^For each (?:of those|creature exiled|permanent exiled)|exile/i.test(s) || st.way.verb === 'exiled' ? st.way.v : st.way.v) : st.obj?.v;
  if (!from) return false;
  const src = st.obj && /^For each/.test(s) === false ? st.obj.v : from;
  const it = nv(st, 'it'), p = nv(st, 'p'), v = nv(st), rest = nv(st);
  const c = fork(st);
  c.obj = c.perm = { v: it, one: true, kind: 'perm' };
  const g = group(c, m[2].replace(/ with it$/, ' with that permanent'), true);
  if (!g) return false;
  st.i = c.i;
  const b: Step[] = [{ op: 'pof', v: it, out: p }, { op: 'until', v, rest, pv: p, g }, { op: 'move', v, to: 'bf', ctl: p }, { op: 'move', v: rest, to: 'bottom', rand: true }, ...(m[3] ? [{ op: 'shuf', pv: p } as Step] : [])];
  st.steps.push({ op: 'for', v: src, as: it, body: b });
  return true;
});

// ————— Per ogni giocatore, un bersaglio —————

R(/^For (?:each|any number of) (player|opponents?)(?: who has three or more poison counters(?: as you cast ~)?)?, (choose|exile|destroy|return|put|gain control of|assimilate) (up to one |)?target (.+?)(?: (?:that|the) player controls(?: (with .+?))?| (?:from|in) that player's graveyard( that was put there from the battlefield this turn)?)(?: (onto the battlefield under your control|to (?:its|their) owner's hand))?$/, (st, m, s) => {
  const gy = /graveyard/.test(s), pc = nv(st, 'it'), p = nv(st, 'p'), a = nv(st), v = nv(st);
  const g = group(st, `${m[4]}${m[5] ? ` ${m[5]}` : ''}${m[6] ?? ''}`, gy);
  if (!g) return false;
  if (!gy) g.pv = pc;
  const opt0 = !!m[3] || /any number/.test(s);
  // Anche per una copia conviene scegliere la creatura migliore di quel giocatore.
  const harm = true;
  st.steps.push({ op: 'join', v, from: [] }, { op: 'pset', out: p, w: m[1] === 'player' ? 'all' : 'opp', ...(/poison/.test(s) && { c: is({ k: 'poison', pv: 'pq' }, '>=', 3) }) }, { op: 'forp', pv: p, as: pc, body: [gy ? { op: 'zpick', v: a, z: 'gy', pv: pc, g, min: opt0 ? 0 : 1, max: 1 } : { op: 'pick', v: a, g, min: opt0 ? 0 : 1, max: 1, harm, tg: true }, { op: 'join', v, from: [v, a] }] });
  const r = obj(st, v, false, gy ? 'card' : 'perm');
  if (m[2] === 'choose') { st.way = { v, verb: 'chosen' }; return !m[7]; }
  if (m[2] === 'exile') { st.steps.push({ op: 'move', v, to: 'exile' }); st.way = { v, verb: 'exiled' }; return !m[7]; }
  if (m[2] === 'destroy' && !gy) { const w = nv(st, 'w'); st.steps.push({ op: 'kill', v, out: w }); st.way = { v: w, verb: 'destroyed' }; return !m[7]; }
  if (m[2] === 'return' && !gy && /hand/.test(m[7] ?? '')) { st.steps.push({ op: 'move', v, to: 'hand' }); st.way = { v, verb: 'returned' }; return true; }
  if (m[2] === 'put' && gy && /battlefield/.test(m[7] ?? '')) { st.steps.push({ op: 'move', v: r.v, to: 'bf', ctl: 'you' }); obj(st, v, false); return true; }
  if (m[2] === 'assimilate' && gy) { st.steps.push(O('assim', { v })); return true; }
  if (m[2] === 'gain control of' && !gy && !m[7]) { st.steps.push({ op: 'ctl', v }); return true; }
  return false;
});
R(/^(?:For each opponent, )?you create a token that's a copy of up to one target creature that player controls$/i, (st) => S(st, 'For each opponent, choose up to one target creature that player controls') && S(st, "Create a token that's a copy of each of them"));
R(/^(?:For each (?:creature|of them|of those creatures|creature card exiled this way|card exiled this way|artifact creature)(?: chosen this way)?, )?[Cc]reate (a|X|two|three) (tapped )?tokens? (?:that's a copy|that are copies) of (?:it|them|each of them|that creature|that card|that permanent|the chosen \w+)(?:, except (.+))?$/, (st, m, s) => {
  const each = /^For each|each of them/.test(s);
  const src = each ? (/exiled/.test(s) ? st.way?.v : st.obj?.v) : st.obj?.v;
  if (!src || (!each && !st.obj?.one)) return false;
  const fl = exc(m[3]);
  const n = word(m[1]);
  if (!fl || n === undefined) return false;
  const out = nv(st);
  st.steps.push({ op: 'copy', v: src, n, out, ...((fl.length || m[2]) && { fl: [...fl, ...(m[2] ? ['tap'] : [])] }) });
  setObj(st, { v: out, one: !each && n === 1, kind: 'perm', tok: true });
  return true;
});
export function exc(s: string | undefined): string[] | undefined {
  if (!s) return [];
  const m = /^it's an? (\d+)\/(\d+) (white|blue|black|red|green) ([A-Z]\w+)$/.exec(s);
  if (m) return [`pt=${m[1]}/${m[2]}`, `col=${{ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[m[3]]}`, `setSub=${m[4]}`];
  if (/^it has changeling$/.test(s)) return ['kw=changeling'];
  if (/^it isn't legendary$/.test(s)) return ['nl'];
  const p = /^they're (\d+)\/(\d+) creatures in addition to their other types and they have ([a-z ]+)$/.exec(s);
  if (p) return [`pt=${p[1]}/${p[2]}`, 'ty=Creature', ...p[3].split(' and ').map((k) => `kw=${k}`)];
  return undefined;
}

// ————— Dadi di elenchi: "up to one target A card, up to one target B card, and …" —————

R(/^Return ((?:up to one )?target .+? cards?(?:(?: from your graveyard)?,? and(?:\/or)? | from your graveyard, |, ).*\btarget .+?) from your graveyard to (your hand|the battlefield)$/, (st, m) => {
  const ps = m[1].split(/, and |, | and /);
  if (ps.length < 2) return false;
  const v = nv(st);
  st.steps.push({ op: 'join', v, from: [] });
  for (const p0 of ps) {
    const p = /^(up to (?:one|two) )?target (.+)$/.exec(p0.replace(/^and\/or /, ''));
    if (!p) return false;
    const g = group(st, p[2], true);
    if (!g) return false;
    const a = nv(st);
    st.steps.push({ op: 'zpick', v: a, z: 'gy', pv: 'you', g: { ...g, ex: v }, min: p[1] ? 0 : 1, max: /two/.test(p[1] ?? '') ? 2 : 1 }, { op: 'join', v, from: [v, a] });
  }
  const bf = /battlefield/.test(m[2]);
  st.steps.push({ op: 'move', v, to: bf ? 'bf' : 'hand', ...(bf && { ctl: 'you' }) });
  obj(st, v, false, bf ? 'perm' : 'card');
  st.way = { v, verb: 'returned' };
  return true;
});
R(/^For each color, return up to one target (creature )?card of that color from your graveyard to your hand$/, (st, m) => {
  const v = nv(st);
  st.steps.push({ op: 'join', v, from: [] });
  for (const c of COLR.split('|')) { const a = nv(st); st.steps.push({ op: 'zpick', v: a, z: 'gy', pv: 'you', g: { sp: `${c} ${m[1]?.trim() ?? 'card'}`.replace(/ card$/, ''), ex: v }, min: 0, max: 1, txt: `quale carta (${c})?` }, { op: 'join', v, from: [v, a] }); }
  st.steps.push({ op: 'move', v, to: 'hand' });
  st.way = { v, verb: 'returned' };
  return true;
});

// ————— Non STAPpa —————

R(/^(?:Those|The) (?:creatures|permanents|lands) don't untap during (?:that player's|their controllers?'?s?) next untap steps?$|^(?:It|That creature|That permanent) doesn't untap during its controller's next untap step$/, (st) => { const r = st.perm; return !!r && doV(st, r.v, (t) => `${cap(t)} doesn't untap during its controller's next untap step`); });
R(/^((?:[Cc]reatures|[Ll]ands|[Pp]ermanents|[Cc]reatures and lands|[Nn]onland permanents)) (target (?:player|opponent) controls|they control|that player controls) don't untap during (?:that player's|their) next untap step$/, (st, m) => {
  const pv = /^target/.test(m[2]) ? tgtPlayer(st, /opponent/.test(m[2]) ? 'opponent' : 'player', true) : st.ply;
  const g = pv && group(st, low(m[1]));
  if (!g) return false;
  g.pv = pv;
  const v = nv(st);
  st.steps.push({ op: 'sel', v, g });
  obj(st, v, false);
  return doV(st, v, (t) => `${cap(t)} doesn't untap during its controller's next untap step`);
});

// ————— Frasi "Until end of turn, … gains "…"" —————

const NUMS = (s: string): [number, number] | undefined => { const m = /^([+-]\d+)\/([+-]\d+)$/.exec(s); return m ? [Number(m[1]), Number(m[2])] : undefined; };
/** Le parole tra virgolette diventano righe concesse (g19), se il motore le sa leggere. */
export function granted(st: St, k: string): { kws: string[] } | undefined {
  const kws: string[] = [];
  let rest = k;
  for (const m of k.matchAll(/"([^"]+?)\.?"/g)) { const e = parseEffects(`Target creature gains "${m[1]}" until end of turn.`); if (!e || !JSON.stringify(e).includes('g19:')) return undefined; kws.push(`g19:${m[1]}`); rest = rest.replace(m[0], ''); }
  void st;
  for (const w of rest.split(/,? and |, /).map((x) => x.trim()).filter(Boolean)) { const e = parseEffects(`Target creature gains ${w} until end of turn.`); const y = e?.length === 1 && e[0].kind === 'pump' ? (e[0].keywords as string[]) : undefined; if (!y?.length) return undefined; kws.push(...y); }
  return kws.length ? { kws } : undefined;
}
R(/^(?:Until end of turn, )?(.+?) (?:each )?(?:gets? ([+-]\S+\/[+-]\S+) and )?gains? ([^"]*"[^"]+")( until end of turn)?$/, (st, m, s) => {
  if (!m[4] && !/^Until end of turn/.test(s)) return false;
  const pt = m[2] ? NUMS(m[2]) : ([0, 0] as [number, number]);
  const x = m[2] && !pt ? /^\+X\/\+(0|X)$/.exec(m[2]) : null;
  const g = granted(st, m[3]);
  if ((!pt && !x) || !g || (x && word('X') === undefined)) return false;
  const r = perms(st, low(m[1]), false);
  if (!r || r.kind !== 'perm') return false;
  st.steps.push({ op: 'do', v: r.v, e: [{ kind: 'pump', power: x ? X_N : pt![0], toughness: x ? (x[1] === 'X' ? X_N : 0) : pt![1], keywords: g.kws as never, target: 'permanent' } as Effect], ...(x && { x: X }) });
  return true;
});

// ————— Il giocatore fa — detto con altre parole —————

/** "They put that card onto the battlefield and the rest on the bottom …". */
R(/^(?:They|That player|The player|Its controller) puts? (that card|the rest|those cards) (.+)$/, (st, m) => S(st, `Put ${m[1]} ${m[2].replace(/onto the battlefield( tapped)?/, 'onto the battlefield$1 under their control')}`));
R(/^(?:Then )?(?:the player|that player) shuffles$/i, (st) => { if (!st.ply) return false; st.steps.push({ op: 'shuf', pv: st.ply }); return true; });
R(/^(?:They|That player|Its controller|The player) may cast (?:that|the nonland) card without paying its mana cost$/, (st, _m, s) => { const p = /^Its/.test(s) ? plOf(st, 'controller', st.perm) : st.ply; if (!p || !st.card) return false; st.steps.push(O('castp', { v: st.card.v, pv: p })); return true; });
R(/^You may cast (?:an? )?(.*?)spell (?:with (equal or lesser mana value|mana value less than or equal to that spell's mana value)|that shares a card type with it) from your (hand|graveyard) without paying its mana cost$/, (st, m, s) => {
  const o = st.spell ?? st.obj;
  if (!o) return false;
  const sp = m[1].trim() ? spec(m[1].trim()) : '';
  if (sp === undefined) return false;
  const v = nv(st);
  st.steps.push({ op: 'zsel', v, z: m[3] === 'hand' ? 'hand' : 'gy', pv: 'you', g: { sp, ...(/shares/.test(s) ? { same: ['type', o.v] as ['type', string] } : { q: [['mv', '<=', { k: 'mv', v: o.v }]] }) } }, { op: 'cast', v, max: 1 });
  return true;
});
R(/^You may cast an? (creature, instant, sorcery, or planeswalker) spell from your graveyard with mana value less than or equal to that spell's mana value without paying its mana cost$/, (st, m) => { const o = st.spell; const sp = spec(m[1]); if (!o || sp === undefined) return false; const v = nv(st); st.steps.push({ op: 'zsel', v, z: 'gy', pv: 'you', g: { sp, q: [['mv', '<=', { k: 'mv', v: o.v }]] } }, { op: 'cast', v, max: 1 }); return true; });
R(/^You may cast an? (.+? )?spell from your hand without paying its mana cost$/, (st, m) => { const sp = m[1] ? spec(m[1].trim()) : ''; if (sp === undefined) return false; const v = nv(st); st.steps.push({ op: 'zsel', v, z: 'hand', pv: 'you', g: { sp } }, { op: 'cast', v, max: 1 }); return true; });
R(/^(?:You may cast the copy|You may cast the copies|Cast the copies if able) without paying (?:its|their) mana costs?$/, (st) => { const x = st.steps[st.steps.length - 1] as unknown as { op: string; pend?: boolean }; if (x?.op !== 't30castcopy' || !x.pend) return false; delete x.pend; return true; });
R(/^Copy (?:that|the exiled|those) cards?(?: (three|two|X) times(?:, where X is (.+))?)?$|^Copy it$/, (st, m) => { const r = st.card; if (!r || st.obj?.kind === 'spell') return false; const n = m[2] ? number(st, m[2]) : m[1] ? word(m[1]) : 1; if (n === undefined) return false; st.steps.push(O('castcopy', { v: r.v, n, pend: true })); return true; });

// ————— Mazzo —————

R(/^The owner of (target .+?) shuffles it into their library, then (draws two cards|discovers X, where X is its mana value)$/, (st, m) => {
  const r = perms(st, m[1], true);
  if (!r) return false;
  const p = nv(st, 'p');
  st.steps.push({ op: 'pof', v: r.v, out: p, own: true }, { op: 'move', v: r.v, to: 'bottom' }, { op: 'shuf', pv: p });
  st.ply = p;
  if (/draws/.test(m[2])) return effP(st, p, 'Draw two cards');
  st.steps.push(O('discover', { pv: p, n: { k: 'mv', v: r.v } }));
  return true;
});
R(/^(?:Then )?that player discovers X, where X is its mana value$/i, (st) => { if (!st.ply || !st.obj) return false; st.steps.push(O('discover', { pv: st.ply, n: { k: 'mv', v: st.obj.v } })); return true; });
R(/^You may (?:then )?have that player shuffle(?: that library)?$/, (st) => { if (!st.ply) return false; st.steps.push({ op: 'may', t: [{ op: 'shuf', pv: st.ply }], no: true, txt: 'fai mescolare il suo grimorio?' }); return true; });
R(/^Put (up to X|up to \w+) (.*?cards?) from your hand and\/or graveyard onto the battlefield( tapped)?$/, (st, m) => { const c = count(m[1]), g = group(st, m[2], true); if (!c || !g) return false; const a = nv(st), b = nv(st), v = nv(st); st.steps.push({ op: 'zsel', v: a, z: 'hand', pv: 'you', g }, { op: 'zsel', v: b, z: 'gy', pv: 'you', g }, { op: 'join', v: a, from: [a, b] }, { op: 'zpick', v, z: 'any', pv: 'you', g: { sp: '', of: a }, min: 0, max: c.max }, { op: 'move', v, to: 'bf', ctl: 'you', ...(m[3] && { tap: true }) }); obj(st, v, false); return true; });
R(/^Search (?:target player's|its owner's|that player's) (?:library|graveyard, hand, and library) for (?:any number of|all) cards with the same name as (?:that card|it|that permanent|that artifact) and exile them$/, () => false);
W(/^Exile (target .+?)\. Search its (owner's|controller's) graveyard, hand, and library for (?:any number of|all) cards with the same name as (?:that \w+) and exile them\. Then that player shuffles(?:, then draws a card for each card exiled from their hand this way)?$/, () => false);
W(/^Choose target card in a graveyard other than a basic land card\. Search its owner's graveyard, hand, and library for (?:any number of|all) cards with the same name as that card and exile them\. Then that player shuffles$/, (st) => {
  const v = nv(st), p = nv(st, 'p'), a = nv(st), t = nv(st);
  st.steps.push({ op: 'zsel', v: t, z: 'gy', pv: '*', g: { sp: 'basic land' } }, { op: 'zpick', v, z: 'gy', pv: '*', g: { sp: '', ex: t }, min: 1, max: 1 }, { op: 'pof', v, out: p, own: true }, { op: 'zsel', v: a, z: 'gyhl', pv: p, g: { sp: '', same: ['name', v] } }, { op: 'move', v: a, to: 'exile' }, { op: 'shuf', pv: p });
  return true;
});
R(/^Exile (?:up to )(twice X) target cards from graveyards$/, (st) => { if (word('X') === undefined) return false; const v = nv(st); st.steps.push({ op: 'zpick', v, z: 'gy', pv: '*', g: { sp: '' }, min: 0, max: { k: 'x', mul: 2 } }, { op: 'move', v, to: 'exile' }); st.way = { v, verb: 'exiled' }; return true; });
R(/^Return to the battlefield (target .+?) in your graveyard (with .+)$/, (st, m) => S(st, `Return ${m[1]} ${m[2]} from your graveyard to the battlefield`));
R(/^Put (one, two, or three|any number of|up to \w+) target (.+? cards?) from graveyards onto the battlefield under your control$/, (st, m) => { const c = m[1] === 'one, two, or three' ? { min: 1, max: 3 } : count(m[1]); const g = group(st, m[2], true); if (!c || !g) return false; const v = nv(st); st.steps.push({ op: 'zpick', v, z: 'gy', pv: '*', g, min: c.min, max: c.max }, { op: 'move', v, to: 'bf', ctl: 'you' }); obj(st, v, false); return true; });
R(/^You get an amount of \{E\} +equal to (.+)$/, (st, m) => { const n = number(st, m[1].replace(/^its mana value$/, st.spell ? "that spell's mana value" : 'its mana value')); return n !== undefined && (st.steps.push({ op: 'effp', pv: 'you', e: [{ kind: 'energy', n: X_N } as Effect], x: n }), true); });
R(/^Put (?:X|a number of) (\S+) counters on (.+?), where X is (.+)$/, (st, m) => {
  // Il numero può parlare di cose dette prima ("the creature exiled this way"): si legge prima dell'oggetto.
  const n = number(st, m[3]);
  if (n === undefined) return false;
  const r = perms(st, m[2], /^-/.test(m[1]));
  if (!r || r.kind !== 'perm') return false;
  st.steps.push(O('counter', { v: r.v, k: m[1], n }));
  return true;
});
R(/^Remove (up to )?(\w+|twice X|X) (?:([a-z+1/-]+) )?counters? from (target .+?|it|that creature)$/, (st, m) => {
  const n: Num | undefined = m[2] === 'twice X' ? (word('X') === undefined ? undefined : { k: 'x', mul: 2 }) : word(m[2]);
  const r = n === undefined || / or (?:opponent|player)|suspended/.test(m[4]) ? undefined : perms(st, m[4], !!m[3] && !/^-|time/.test(m[3]));
  if (!r?.one || r.kind !== 'perm') return false;
  st.steps.push(O('rmctr', { v: r.v, n, ...(m[1] && { up: true }), ...(m[3] && { k: m[3] }) }));
  return true;
});
R(/^Exchange control of (two target .+|target .+? and another target permanent that shares one of those types with it|two target (?:creatures|permanents) you don't control)$/, (st, m) => {
  let r: Ref | undefined;
  if (/^two/.test(m[1])) r = / that share|different players/.test(m[1]) ? perms(st, m[1], true) : twoTgt(st, m[1].slice(11), '', true);
  else return false;
  const j = st.steps[st.steps.length - 1];
  if (!r || j?.op !== 'join' || j.from.length !== 2) return false;
  st.steps.push(O('exch', { a: j.from[0], b: j.from[1] }));
  return true;
});
R(/^Exchange control of (?:those|the chosen) (?:permanents|creatures)$/, (st) => { const j = [...st.steps].reverse().find((x) => x.op === 'join' && x.v === st.obj?.v); if (j?.op !== 'join' || j.from.length !== 2) return false; st.steps.push(O('exch', { a: j.from[0], b: j.from[1] })); return true; });
R(/^Attach (?:it|that Equipment|them|that Aura) to (.+)$/, (st, m) => { const e = st.obj, a = e && { ...e }; const r = perms(st, m[1], false); if (!a || !r?.one) return false; st.steps.push(O('attach', { v: a.v, to: r.v })); return true; });
R(/^~ deals (.+?) damage divided as you choose among (.+?)(?:, where X is (.+))?$/, (st, m) => {
  const n = m[3] ? number(st, m[3]) : m[1] === 'twice X' ? (word('X') === undefined ? undefined : ({ k: 'x', mul: 2 } as Num)) : word(m[1]);
  if (n === undefined) return false;
  const e = parseEffects(`~ deals X damage divided as you choose among ${m[2].replace(/^them$/, 'any number of targets')}.`);
  if (!e?.length || m[2] === 'them' || !usesX(e)) return false;
  st.steps.push({ op: 'effp', pv: 'you', e, x: n });
  return true;
});
R(/^Any number of target (opponents|players) each (.+?), then (.+)$/, (st, m) => { const p = player(st, `any number of target ${m[1]}`, false); if (!p) return false; st.ply = p; const f = (x: string) => S(st, `each player ${x}`) && fixP(st, p); void f; const a = fork(st); a.ply = p; if (!S(a, `They ${m[2]}`) || !S(a, `They ${m[3]}`)) return false; become(st, a); return true; });
const fixP = (_st: St, _p: string) => true;
R(/^Choose any number of target (opponents|players)$/, (st, m) => { const p = player(st, `any number of target ${m[1]}`, true); if (!p) return false; st.ply = p; return true; });
R(/^Target (creature.*?|.+?) can't be the target of spells or abilities your opponents control this turn$/, (st, m) => S(st, `Target ${m[1]} gains hexproof until end of turn`));
R(/^(Exile|Destroy) (target .+?), then (.+)$/, (st, m) => { const c = fork(st); if (!S(c, `${m[1]} ${m[2]}`) || !S(c, m[3])) return false; become(st, c); return true; });
R(/^Airbend (.+)$/, (st, m) => { const r = perms(st, m[1], true); if (!r) return false; st.steps.push(O('airbend', { v: r.v })); return true; });
R(/^Choose up to one target creature, then airbend all other creatures$/, (st) => { const g = group(st, 'creature')!; const a = pick(st, g, 0, 1, false, true).v; const v = nv(st); st.steps.push({ op: 'sel', v, g: { sp: 'creature', ex: a } }, O('airbend', { v })); return true; });
R(/^Create twice X (.+)$/, (st, m) => { const e = parseEffects(`Create X ${m[1].replace(/ token with /, ' tokens with ')}.`); if (!e || !usesX(e) || word('X') === undefined) return false; st.steps.push({ op: 'effp', pv: 'you', e, x: { k: 'x', mul: 2 } }); return true; });
void anyTarget; void attempt; void dest; void left; void manyP; void put; void pronoun; void cond; void graveCards; void cur29; void NW;
