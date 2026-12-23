/**
 * Ondata 29, magie: un piccolo interprete di programmi.
 *
 * Una magia con più frasi legate fra loro ("Destroy target creature. Its controller creates …") diventa un solo
 * effetto `pg29` con una lista di passi in JSON. I passi si passano gli oggetti con delle variabili: insiemi di id
 * (permanenti, carte, magie), giocatori e numeri. Se un passo chiede una scelta a un giocatore umano, il resto
 * aspetta in pila (`pgc29`) e riprende con la risposta. Le frasi si leggono in w29-spells-read.ts.
 */
import { agent32 } from './w32-a2.ts';
import { gyLock312 } from './w31-statics2-lib.ts';
import { D32 } from './w32-d-hook.ts';
import { lib30 } from './w30-statics-cast.ts';
import type { Card, Color } from '@iac/cards';
import { effectNeedsTarget, withX, scriptFor } from '../abilities.ts';
import type { Effect, Keyword } from '../abilities.ts';
import {
  addTemp, alivePlayers, askOpt10, bag, cantBeCountered, castFreeAsAbility, castSpec16, cmcOf, colorsOf, counterItem, destroy, enterBattlefield, enterWithCounters25, evalCount, exc23Card,
  findPerm, gate9Open, hasKw, hasSubtype, isCreature, isLand, isType, legalTargets, lifeLost, log, matchesFilter, minus28, names21, opponentSearched, w9st, newTokens28, nm, noTarget29, opponents, pay, permSpec18, permValue0,
  power, pushStack, refreshAttachments, removePermanent, resolveEffects, rng, sacrifice, saveRng, shuffle16, st11, threaten21, toughness, last29, dealDamage, sameTarget,
} from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import { X_N } from '../text.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { becomeCard } from './become-copy.ts';
import { copySpell } from './copies.ts';
import { trig29 } from '../game.ts';
import { addPlusCounters } from './counters.ts';
import { takeControl } from './control.ts';
import { discardObj } from './draw.ts';
import { reveal, revealsFromHand } from './reveal.ts';
import { exileToPlay } from './impulse.ts';
import { gainLife, loseLife } from './life.ts';
import { c9, defineEffect, defineTargets29 } from './w29-reg-spells.ts';
import { tokenCopy } from './tokens.ts';
import { vita32, OPS30, VOTI31 } from './registry.ts';

/** Un numero calcolato quando serve. `v` = insieme di oggetti ('@' = quello in esame), `pv` = giocatori. */
export type Num = number | {
  k: 'x' | 'pw' | 'th' | 'mv' | 'ctr' | 'size' | 'var' | 'cnt' | 'life' | 'hand' | 'gsize' | 'sum' | 'names' | 'psize' | 'poison' | 'colors' | 'div' | 'mul' | 'x30';
  /** Ondata 30: un conto scritto a mano (NUMFX). */
  f?: string;
  v?: string; pv?: string; c?: string; g?: Group; a?: Num; b?: Num; mul?: number; plus?: number; half?: 'up' | 'down';
};
export type Q = [f: 'pw' | 'th' | 'mv' | 'pt', op: '>=' | '<=' | '=' | '<' | '>', n: Num];
/** Un gruppo di permanenti o di carte descritto a parole. */
export interface Group {
  sp: string;
  who?: 'you' | 'opp' | 'any';
  /** Li controlla (o possiede) questo giocatore. */
  pv?: string;
  /** Non questi. */
  ex?: string;
  q?: Q[];
  /** Con lo stesso nome, un colore o un tipo in comune con questi oggetti; assegnati a loro; che li bloccano; del colore o tipo scelto. */
  same?: ['name' | 'color' | 'type' | 'ctype', string];
  att?: string;
  blk?: string;
  chosen?: ['color' | 'type' | 'ctype', string];
  /** Solo un certo sottoinsieme di oggetti. */
  of?: string;
  /** Pari o dispari (variabile con 0 = pari). */
  odd?: string;
  /** Col nome scelto; con il valore più alto o più basso del gruppo. */
  name?: string;
  /** Era in mano quando è stata scelta. */
  hand?: boolean;
  ext?: ['mv' | 'pw' | 'th', 'max' | 'min'];
  /** Una prova scritta da un modulo dell'ondata 30 (`GROUP30`). */
  x30?: string;
}
export type Cond =
  | { k: 'code'; s: string; pv?: string }
  | { k: 'cmp'; a: Num; op: Q[1]; b: Num }
  | { k: 'some'; v: string; g?: Group; min?: number }
  | { k: 'isp'; v: string; pv: string }
  | { k: 'kicked' | 'cast' }
  | { k: 'spent'; c: string }
  | { k: 'not'; c: Cond }
  | { k: 'and' | 'or'; a: Cond; b: Cond }
  /** Una prova scritta da un modulo dell'ondata 30 (`COND30`). */
  | { k: 'x30'; id: string; v?: string; pv?: string; s?: string; n?: number };
export type Zone = 'gy' | 'hand' | 'exile' | 'lib' | 'gyl' | 'gyhl' | 'any';
export type Step =
  | { op: 'sel'; v: string; g: Group }
  | { op: 'pick'; v: string; by?: string; g: Group; min: Num; max: Num; harm?: boolean; tg?: boolean; txt?: string }
  | { op: 'zsel'; v: string; z: Zone; pv?: string; g: Group }
  | { op: 'zpick'; v: string; z: Zone; pv?: string; g: Group; min: Num; max: Num; by?: string; tot?: Num; dif?: boolean; worst?: boolean; rand?: boolean; txt?: string }
  | { op: 'filt'; v: string; from: string; g?: Group; gone?: boolean; not?: string }
  | { op: 'do'; v: string; e: Effect[]; x?: Num }
  | { op: 'effp'; pv: string; e: Effect[]; x?: Num; times?: Num; out?: string }
  | { op: 'dop'; pv: string; e: Effect[]; x?: Num }
  | { op: 'dmg'; src?: string; v?: string; pv?: string; n: Num; exc?: string; np?: boolean }
  | { op: 'copysp'; v: string }
  | { op: 'fight'; a: string; b: string }
  | { op: 'kill'; v: string; nr?: boolean; out?: string }
  | { op: 'move'; v: string; to: 'hand' | 'bf' | 'gy' | 'exile' | 'top' | 'bottom' | 'nth'; ctl?: string; tap?: boolean; ctr?: number; rand?: boolean; n?: number; atk?: boolean }
  | { op: 'top'; v: string; pv?: string; n: Num; show?: boolean; look?: boolean }
  | { op: 'until'; v: string; rest: string; pv?: string; g: Group; n?: Num }
  | { op: 'shuf'; pv: string }
  | { op: 'zone2lib'; pv: string; z: Zone[] }
  | { op: 'order'; v: string; by?: string }
  | { op: 'play'; v: string; pv?: string; until: 'turn' | 'next' | 'exiled'; free?: boolean; any?: boolean }
  | { op: 'cast'; v: string; max: Num; g?: Group; ex?: boolean; left?: string }
  | { op: 'ctl'; v: string; pv?: string; eot?: boolean }
  | { op: 'copy'; v: string; n?: Num; pv?: string; fl?: string[]; out?: string }
  | { op: 'end'; v: string; act: 'sac' | 'exile' }
  | { op: 'let'; v: string; n: Num }
  | { op: 'pof'; v: string; out: string; own?: boolean }
  | { op: 'pset'; out: string; w: 'all' | 'opp' | 'other'; ex?: string; c?: Cond }
  | { op: 'ppick'; out: string; w: 'all' | 'opp'; harm?: boolean; min?: Num; max?: Num }
  | { op: 'pjoin'; out: string; from: string[] }
  | { op: 'poison'; pv: string; n: Num }
  | { op: 'become'; v: string; p?: Num; t?: Num; sub?: string[]; ty?: string; col?: string; lose?: boolean; add?: boolean; kw?: string[]; eot?: boolean; tag?: string }
  | { op: 'opt'; v: string; by?: string; options: string[]; ai: number; txt: string }
  | { op: 'numopt'; v: string; by?: string; max: Num; min?: Num; txt: string; ai?: 'max' | 'min' }
  | { op: 'if'; c: Cond; t: Step[]; e?: Step[] }
  | { op: 'may'; by?: string; t: Step[]; e?: Step[]; txt: string; no?: boolean }
  | { op: 'unless'; pv: string; mana?: string; n?: Num; life?: Num; t: Step[]; e?: Step[] }
  | { op: 'for'; v: string; as: string; body: Step[] }
  | { op: 'forp'; pv: string; as: string; body: Step[]; from?: 'you' }
  | { op: 'rep'; n: Num; body: Step[] }
  | { op: 'ctrspell'; v: string; to?: 'exile' | 'hand' | 'top' | 'bottom'; }
  | { op: 'disc'; v: string }
  | { op: 'sac'; v: string }
  | { op: 'half'; what: 'life' }
  | { op: 'last'; v: string }
  | { op: 'die'; v: string }
  | { op: 'mana'; n: Num; c: string }
  | { op: 'ctr'; v: string; n: Num; minus?: boolean }
  /** Voto: in ordine di turno; i voti finiscono in `voti:<opzione>`. */
  | { op: 'vote'; opts: string[] }
  /** "Any player may have ~ deal N damage to them": chi accetta mette `done` a 1. */
  | { op: 'punish'; n: Num; life?: boolean; who: 'all' | 'opp' }
  | { op: 'joinf'; only?: boolean }
  | { op: 'energy' }
  | { op: 'prev'; v?: string; pv?: string; n: Num }
  | { op: 'nameopt'; v: string; sp: string }
  | { op: 'pile'; from: string; a: string; b: string; by?: string }
  | { op: 'pilec'; a: string; b: string; by?: string; out: string; rest: string; worst?: boolean }
  | { op: 'dist'; v: string; n: Num; minus?: boolean }
  | { op: 'movc'; a: string; b: string; any?: boolean }
  | { op: 'dies'; v: string; e: Step[] }
  | { op: 'setlife'; pv: string; n: Num }
  | { op: 'backend'; v: string; you?: boolean }
  | { op: 'phex'; pv: string; eot?: boolean }
  | { op: 'unatt'; v: string }
  | { op: 'combo'; n: Num; c: string[] }
  | { op: 'bag'; k: string }
  | { op: 'join'; v: string; from: string[] }
  | { op: 'log'; t: string }
  /** Ondata 30: un passo scritto in TypeScript da un modulo (`INNER.fn30`). */
  | { op: 'fn30'; f: string }
  /** Ondata 30: il permanente (o la carta) dell'abilità; un passo scritto in un altro modulo (`step30`). */
  | { op: 'src'; v: string }
  | { op: 'x30'; k: string; [arg: string]: unknown };

export interface Lki { p: number; t: number; m: number; c: number; ctl: PlayerId; own: PlayerId; card: Card; tok?: boolean; tap?: boolean; at?: number; hz?: boolean }
export interface Ctx {
  q: Step[];
  o: Record<string, number[]>;
  p: Record<string, PlayerId[]>;
  n: Record<string, number>;
  s: Record<string, string>;
  lk: Record<number, Lki>;
  x: number;
  /** Bersagli chiesti e ancora legali. */
  tc?: number;
  tl?: number;
}
export interface Run { state: GameState; player: PlayerId; source: CardObject; item: StackItem | undefined; c: Ctx }

export const fresh = (player: PlayerId, x: number): Ctx => ({ q: [], o: {}, p: { you: [player] }, n: {}, s: {}, lk: {}, x });
/** Ondata 30: quello che l'innesco porta con sé: `me` (questa carta), `subj` (l'altro oggetto), `ev` (quel giocatore), `amt` (quella quantità). */
function seed30(c: Ctx, state: GameState, source: CardObject, item: StackItem | undefined): Ctx {
  if (item?.kind !== 'trigger' || item.source.id !== source.id) return c;
  const was = item.effects[0] as { id?: string; s?: string } | undefined;
  if (was?.id === 'pgctx30') recall30(c, state, JSON.parse(String(was.s)) as Snap30);
  c.o.me = [source.id];
  c.o.subj ??= [item.subject ?? source.id];
  c.p.ev ??= item.subjectPlayer !== undefined ? [item.subjectPlayer] : [];
  c.n.amt ??= item.amount ?? 0;
  return c;
}
/** Quello che un innesco riflesso ("when you do") o rimandato ("at the beginning of the next end step") ricorda del programma che l'ha creato. */
type Snap30 = Pick<Ctx, 'o' | 'p' | 'n' | 's' | 'lk' | 'x'> & { z: Record<number, string> };
const zone30 = (state: GameState, id: number): string => { if (findPerm(state, id)) return 'bf'; for (const q of state.players) for (const k of ['library', 'hand', 'graveyard', 'exile', 'commandZone'] as const) if (q[k].some((o) => o.id === id)) return k; return ''; };
export function snap30(r: Run): Effect {
  const z: Record<number, string> = {};
  for (const id of Object.values(r.c.o).flat()) z[id] = zone30(r.state, id);
  return c9('pgctx30', { s: JSON.stringify({ o: r.c.o, p: r.c.p, n: r.c.n, s: r.c.s, lk: r.c.lk, x: r.c.x, z }) });
}
/** Gli oggetti che nel frattempo hanno cambiato zona sono oggetti nuovi: non si toccano più. */
function recall30(c: Ctx, state: GameState, w: Snap30) {
  if (c.n['ricordo'] === 1) { c.x = w.x; return; }
  for (const [k, l] of Object.entries(w.o)) c.o[k] = l.filter((id) => zone30(state, id) === w.z[id]);
  c.p = { ...w.p, ...c.p }; c.n = { ...w.n, ...c.n }; c.s = { ...w.s, ...c.s }; c.lk = { ...w.lk, ...c.lk };
  c.x = w.x; c.n['ricordo'] = 1;
}
defineEffect({ id: 'pgctx30', resolve: () => true });
/** Ondata 30: conti scritti a mano (campo `f` di Num) e "si può pagare il costo di un «you may …»?". */
export const NUMFX: Record<string, (r: Run, n: Exclude<Num, number>, me?: number) => number> = {};
export const CAN30: { f: (r: Run, by: PlayerId, can: object) => 0 | 1 | 2 } = { f: () => 2 };
export const ctxOf = (o: CardObject): Ctx | undefined => bag(o).pg29 as unknown as Ctx | undefined;
export const keep = (o: CardObject, c: Ctx) => { bag(o).pg29 = c as never; };

// ---------------------------------------------------------------------------------------------
// Oggetti, numeri e condizioni
// ---------------------------------------------------------------------------------------------

export const zones = (state: GameState): CardObject[] => state.players.flatMap((q) => [...q.library, ...q.hand, ...q.graveyard, ...q.exile, ...q.commandZone]);
export function objOf(r: Run, id: number): CardObject | undefined {
  return findPerm(r.state, id)?.obj ?? zones(r.state).find((o) => o.id === id) ?? r.state.stack.find((it) => it.source.id === id)?.source;
}
/** Anche un oggetto che non c'è più (una pedina): la carta che era. */
export function anyObj(r: Run, id: number): CardObject | undefined {
  const o = objOf(r, id);
  if (o) return o;
  const l = r.c.lk[id];
  return l ? ({ id, card: l.card, owner: l.own, isCommander: false, ...(l.tok && { isToken: true }) } as CardObject) : undefined;
}
export function snap(r: Run) {
  const ids = new Set(Object.values(r.c.o).flat());
  const ev = ((st11(r.state).log28 as { ev?: { e: string; o?: number; pw?: number; th?: number }[] } | undefined)?.ev ?? []);
  for (const id of ids) {
    const x = findPerm(r.state, id);
    if (!x && r.c.lk[id]) for (let i = ev.length - 1; i >= 0; i--) if (ev[i].o === id && ev[i].e === 'leave' && ev[i].pw !== undefined) { r.c.lk[id].p = ev[i].pw!; r.c.lk[id].t = ev[i].th!; break; }
    if (x) r.c.lk[id] = { p: power(x), t: toughness(x), m: cmcOf(x.obj), c: x.counters ?? 0, ctl: x.controller, own: x.obj.owner, card: x.obj.card, ...((x.obj.token || x.obj.isToken) && { tok: true }), ...(x.tapped && { tap: true }), ...(x.attachedTo !== undefined && { at: x.attachedTo }) };
    else if (!r.c.lk[id]) {
      const it = r.state.stack.find((y) => y.source.id === id);
      const o = objOf(r, id);
      if (o) r.c.lk[id] = { p: Number(o.card.power ?? 0) || 0, t: Number(o.card.toughness ?? 0) || 0, m: cmcOf(o) + (it?.x ? it.x * (o.card.manaCost.match(/\{X\}/g)?.length ?? 0) : 0), c: 0, ctl: it?.controller ?? o.owner, own: o.owner, card: o.card, ...(r.state.players[o.owner].hand.includes(o) && { hz: true }) };
    }
  }
}
export const ids = (r: Run, v: string | undefined): number[] => (v ? r.c.o[v] ?? [] : []);
export const pls = (r: Run, v: string | undefined): PlayerId[] => (v ? r.c.p[v] ?? [] : [r.player]).filter((p) => !r.state.players[p].lost);

export function stat(r: Run, id: number, k: 'pw' | 'th' | 'mv' | 'ctr'): number {
  const x = findPerm(r.state, id);
  const l = r.c.lk[id];
  if (k === 'mv') return l?.m ?? (x ? cmcOf(x.obj) : cmcOf(anyObj(r, id) ?? ({ card: { cmc: 0 } } as CardObject)));
  if (x) return k === 'pw' ? power(x) : k === 'th' ? toughness(x) : x.counters ?? 0;
  if (l) return k === 'pw' ? l.p : k === 'th' ? l.t : l.c;
  const o = objOf(r, id);
  return o && k !== 'ctr' ? Number((k === 'pw' ? o.card.power : o.card.toughness) ?? 0) || 0 : 0;
}

/** Numeri, prove e filtri scritti dai moduli dell'ondata 30 (gruppo spelltarget). */
export const NUM30: Record<string, (r: Run, n: Extract<Num, object>, me: number | undefined) => number> = {};
export const COND30: Record<string, (r: Run, c: Extract<Cond, { k: 'x30' }>) => boolean> = {};
export const SPELL30: Record<string, (state: GameState, player: PlayerId, it: StackItem, source: CardObject | undefined) => boolean> = {};
export const REL30: Record<string, (state: GameState, x: Permanent, prev: Permanent[]) => boolean> = {};
export const GROUP30: Record<string, (r: Run, o: CardObject, g: Group, me: Permanent | undefined) => boolean> = {};
export function num(r: Run, n: Num | undefined, me?: number): number {
  if (n === undefined) return 0;
  if (typeof n === 'number') return n;
  if (n.f) return NUMFX[n.f]?.(r, n, me) ?? 0;
  let v = 0;
  const set = n.v === '@' ? (me === undefined ? [] : [me]) : ids(r, n.v);
  switch (n.k) {
    case 'x': v = r.c.x; break;
    case 'pw': case 'th': case 'mv': case 'ctr': v = set.reduce((s, id) => s + stat(r, id, n.k as 'pw'), 0); break;
    case 'size': v = set.length; break;
    case 'names': v = new Set(set.map((id) => anyObj(r, id)?.card.name)).size; break;
    case 'colors': v = new Set(set.flatMap((id) => { const o = anyObj(r, id); return o ? colorsOf(o) : []; })).size; break;
    case 'psize': v = (r.c.p[n.pv!] ?? []).length; break;
    case 'var': v = r.c.n[n.v!] ?? 0; break;
    case 'life': v = pls(r, n.pv).reduce((s, p) => s + Math.max(0, r.state.players[p].life), 0); break;
    case 'poison': v = pls(r, n.pv).reduce((s, p) => s + (r.state.players[p].poison ?? 0), 0); break;
    case 'hand': v = pls(r, n.pv).reduce((s, p) => s + r.state.players[p].hand.length, 0); break;
    case 'gsize': v = groupOf(r, n.g!).length; break;
    case 'div': { const b = num(r, n.b, me); v = b ? Math.floor(num(r, n.a, me) / b) : 0; break; }
    case 'x30': v = NUM30[n.c!]?.(r, n, me) ?? 0; break;
    case 'mul': v = num(r, n.a, me) * num(r, n.b, me); break;
    case 'cnt': v = evalCount(r.state, n.pv ? pls(r, n.pv)[0] ?? r.player : r.player, n.c!); break;
    case 'sum': v = num(r, n.a, me) + num(r, n.b, me); break;
  }
  v = v * (n.mul ?? 1);
  if (n.half) v = n.half === 'up' ? Math.ceil(v / 2) : Math.floor(v / 2);
  return v + (n.plus ?? 0);
}

/** Con una X ancora da scegliere (NaN) il confronto non esclude nulla. */
const cmp = (a: number, op: Q[1], b: number) => Number.isNaN(b) || (op === '>=' ? a >= b : op === '<=' ? a <= b : op === '<' ? a < b : op === '>' ? a > b : a === b);
const cardTypes = (o: CardObject) => ['Creature', 'Artifact', 'Enchantment', 'Land', 'Planeswalker', 'Battle', 'Instant', 'Sorcery', 'Kindred'].filter((t) => isType(o, t));
const creatureSubs = (o: CardObject) => (isType(o, 'Creature') || isType(o, 'Kindred') ? (o.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter((w) => w && !['Equipment', 'Vehicle', 'Food', 'Clue', 'Treasure', 'Saga', 'Aura', 'Shrine'].includes(w)) : []);

/** Le condizioni che valgono sia per i permanenti sia per le carte. */
function qOk(r: Run, o: CardObject, g: Group, me?: Permanent): boolean {
  if (g.ex && ids(r, g.ex).includes(o.id)) return false;
  if (g.of && !ids(r, g.of).includes(o.id)) return false;
  if (g.x30 && !g.x30.split('&').every((k) => GROUP30[k.split(':')[0]]?.(r, o, g, me) ?? false)) return false;
  for (const [f, op, n] of g.q ?? []) {
    const val = (k: 'pw' | 'th') => (me ? (k === 'pw' ? power(me) : toughness(me)) : Number((k === 'pw' ? o.card.power : o.card.toughness) ?? 0) || 0);
    if (f !== 'mv' && !isCreature(o) && !isType(o, 'Creature')) return false;
    const a = f === 'mv' ? cmcOf(o) : f === 'pt' ? val('pw') + val('th') : val(f);
    if (!cmp(a, op, num(r, n, o.id))) return false;
  }
  if (g.same) {
    const others = ids(r, g.same[1]).map((id) => anyObj(r, id)).filter((x): x is CardObject => !!x);
    const k = g.same[0];
    if (!others.some((x) => (k === 'name' ? x.card.name === o.card.name : k === 'color' ? colorsOf(x).some((c) => colorsOf(o).includes(c)) : k === 'type' ? cardTypes(x).some((t) => cardTypes(o).includes(t)) : creatureSubs(x).some((t) => hasSubtype(o, t)) || (hasKw(x, 'changeling') && creatureSubs(o).length > 0)))) return false;
  }
  if (g.chosen) {
    const s = r.c.s[g.chosen[1]] ?? '';
    if (g.chosen[0] === 'color' ? !colorsOf(o).includes(s as Color) : g.chosen[0] === 'type' ? !castSpec16(o, s) : !hasSubtype(o, s)) return false;
  }
  if (g.hand && !r.c.lk[o.id]?.hz) return false;
  if (g.name && (o.card.faces?.[0]?.name ?? o.card.name) !== r.c.s[g.name]) return false;
  if (g.odd && cmcOf(o) % 2 !== (r.c.n[g.odd] ?? 0)) return false;
  return true;
}
export function inGroup(r: Run, x: Permanent, g: Group): boolean {
  if (g.who === 'you' && x.controller !== r.player) return false;
  if (g.who === 'opp' && x.controller === r.player) return false;
  if (g.pv && !(r.c.p[g.pv] ?? []).includes(x.controller)) return false;
  if (g.att && !(x.attachedTo !== undefined && ids(r, g.att).includes(x.attachedTo))) return false;
  if (g.blk && !r.state.blocks.some((b) => b.blocker === x.obj.id && ids(r, g.blk).includes(b.attacker))) return false;
  if (g.sp && !specAlt(x, g.sp)) return false;
  return qOk(r, x.obj, g, x);
}
/** I permanenti di un gruppo (con "the greatest power among …" solo quelli col valore estremo). */
export function groupOf(r: Run, g: Group): Permanent[] {
  const xs = r.state.battlefield.filter((x) => inGroup(r, x, g));
  if (!g.ext || !xs.length) return xs;
  const v = (x: Permanent) => (g.ext![0] === 'mv' ? cmcOf(x.obj) : g.ext![0] === 'pw' ? power(x) : toughness(x));
  const top = (g.ext[1] === 'max' ? Math.max : Math.min)(...xs.map(v));
  return xs.filter((x) => v(x) === top);
}
/** Alternative separate da "§" ("white creature§artifact"): basta una. */
const specAlt = (x: Permanent, sp: string) => sp.split('§').some((s) => permSpec18(x, s));
export const cardOk = (r: Run, o: CardObject, g: Group) => (!g.sp || g.sp.split('§').some((s) => castSpec16(o, s))) && qOk(r, o, g);

export function cond(r: Run, c: Cond): boolean {
  switch (c.k) {
    case 'code': {
      const p = c.pv ? pls(r, c.pv)[0] : r.player;
      return p !== undefined && gate9Open(r.state, p, c.s, findPerm(r.state, r.source.id) ?? { obj: r.source, controller: p });
    }
    case 'cmp': return cmp(num(r, c.a), c.op, num(r, c.b));
    case 'some': return ids(r, c.v).filter((id) => {
      if (!c.g) return true;
      const x = findPerm(r.state, id);
      const o = x?.obj ?? anyObj(r, id);
      if (!o) return false;
      if (x) return inGroup(r, x, c.g);
      const l = r.c.lk[id];
      if (l && ((c.g.who === 'you' && l.ctl !== r.player) || (c.g.who === 'opp' && l.ctl === r.player))) return false;
      if (l && /^tapped\b/.test(c.g.sp)) return !!l.tap && cardOk(r, o, { ...c.g, sp: c.g.sp.replace(/^tapped ?/, '') });
      return cardOk(r, o, c.g);
    }).length >= (c.min ?? 1);
    case 'isp': return pls(r, c.v).some((p) => pls(r, c.pv).includes(p));
    case 'kicked': return !!r.source.kicked;
    case 'cast': return !!r.item || !!bag(r.source).from21;
    case 'spent': return String(bag(r.source).sc23 ?? '').includes(c.c);
    case 'not': return !cond(r, c.c);
    case 'and': return cond(r, c.a) && cond(r, c.b);
    case 'or': return cond(r, c.a) || cond(r, c.b);
    case 'x30': return COND30[c.id]?.(r, c) ?? false;
  }
}

// ---------------------------------------------------------------------------------------------
// Bersagli
// ---------------------------------------------------------------------------------------------

/** Un bersaglio descritto: permanente (filtro del motore o gruppo), giocatore, magia. */
export interface Tgt {
  v: string;
  /** Filtro del motore ("creature an opponent controls"). */
  f?: string;
  g?: Group;
  pl?: 'player' | 'opponent';
  /** Magie: descrizione; di chi; che bersagliano un tuo permanente. */
  sp?: { sp: string; who?: 'you' | 'opp'; mv?: Q[]; ab?: boolean; hits?: string; x30?: string };
  /** Ondata 30: relazione con il bersaglio scelto prima (`REL30`). */
  rel30?: string;
  /** Diverso dai bersagli già scelti. */
  dif?: boolean;
  /** Lo controlla il giocatore scelto prima (indice del bersaglio), o chi controlla il permanente scelto prima. */
  by?: number;
  /** Neutralizza: solo magie che si possono neutralizzare. */
  ctr?: boolean;
}

defineTargets29((state, player, e, source, ok, taken) => {
  const t = JSON.parse(String((e as { s?: string }).s)) as Tgt;
  const out: TargetRef[] = [];
  const src = source ?? ({ id: -1, card: { name: '' } } as CardObject);
  const en = (e as { n?: number }).n;
  const c = { ...fresh(player, en !== undefined && en !== X_N ? en : source?.xPaid ?? NaN), ...(source && ctxOf(source) && { ...ctxOf(source)! }) };
  c.p = { ...c.p, you: [player] };
  if (source) { c.o = { ...c.o }; c.n = { ...c.n }; for (const k of ['subj'] as const) delete c.o[k]; delete c.p.ev; delete c.n.amt; delete c.n.ricordo; seed30(c, state, source, trig29(state)); }
  c.x = en !== undefined && en !== X_N ? en : source?.xPaid ?? NaN;
  const r: Run = { state, player, source: src, item: undefined, c };
  const prev = t.by !== undefined ? taken?.[t.by] ?? (taken ? undefined : null) : null;
  const ctl = prev === null || prev === undefined ? undefined : prev.kind === 'player' ? prev.id : prev.kind === 'perm' ? findPerm(state, prev.id)?.controller : undefined;
  if (t.f !== undefined || t.g) for (const x of state.battlefield) {
    if (!ok(x)) continue;
    if (t.f !== undefined && !matchesFilter(x, t.f, player)) continue;
    // Il motore può aver letto la riga con un filtro largo e aver messo quello vero solo in `target`.
    if (t.f === 'permanent' && !/^(?:permanent|any|player|opponent|spell)$/.test(String((e as { target?: string }).target)) && !matchesFilter(x, String((e as { target?: string }).target), player)) continue;
    if (t.g && !inGroup(r, x, t.g)) continue;
    if (t.by !== undefined && ctl !== undefined && x.controller !== ctl) continue;
    if (t.rel30 && taken && !REL30[t.rel30]?.(state, x, taken.map((y) => (y.kind === 'perm' ? findPerm(state, y.id) : undefined)).filter((y): y is Permanent => !!y))) continue;
    out.push({ kind: 'perm', id: x.obj.id });
  }
  if (t.pl) for (const q of t.pl === 'opponent' ? opponents(state, player) : alivePlayers(state)) out.push({ kind: 'player', id: q.id });
  if (t.sp) for (const it of state.stack) {
    if (it.source === source || it.choice) continue;
    if (it.kind !== 'spell' && !(t.sp.ab && (it.kind === 'ability' || it.kind === 'trigger'))) continue;
    if (t.sp.who && (t.sp.who === 'you') !== (it.controller === player)) continue;
    if (it.kind === 'spell' && t.sp.sp && !t.sp.sp.split('§').some((s) => castSpec16(it.source, s))) continue;
    if (t.sp.x30 && !t.sp.x30.split('&').every((k) => SPELL30[k]?.(state, player, it, source))) continue;
    if (t.sp.mv && !t.sp.mv.every(([, op, n]) => cmp(cmcOf(it.source), op, num(r, n)))) continue;
    if (t.sp.hits && !it.targets?.some((y) => (y.kind === 'perm' ? (() => { const x = findPerm(state, y.id); return !!x && x.controller === player && (t.sp!.hits === 'permanent' || permSpec18(x, t.sp!.hits!.replace(/§you$/, ''))); })() : t.sp!.hits!.endsWith('§you') && y.id === player))) continue;
    out.push({ kind: 'stack', id: it.id });
  }
  return t.dif && taken ? out.filter((x) => !taken.some((y) => sameTarget(x, y))) : out;
});

defineEffect({
  id: 'tg29',
  resolve: ({ state, player, source, e, target }) => {
    const t = JSON.parse(String(e.s)) as Tgt & { i: number };
    const x = e.n !== undefined && e.n !== X_N ? e.n : source.xPaid ?? 0;
    // Sovraccarico: lo stesso bersaglio si ripete per ogni permanente, e l'insieme cresce.
    const over = !!source.overloaded && !!bag(source).ov29;
    const c = (t.i === 0 && !over) || !ctxOf(source) ? fresh(player, x) : ctxOf(source)!;
    if (source.overloaded) bag(source).ov29 = true;
    seed30(c, state, source, trig29(state));
    keep(source, c);
    const ts = ((bag(source).tg29 as unknown as TargetRef[] | undefined) ?? []).slice(0, t.i);
    const good = !!target && legalTargets(state, player, e as Effect, source).some((y) => sameTarget(y, target)) && !(t.dif && ts.some((y) => sameTarget(y, target)));
    c.tc = (c.tc ?? 0) + 1;
    if (target) ts[t.i] = target;
    bag(source).tg29 = ts as never;
    const was = over ? c.o[t.v] ?? [] : [];
    c.o[t.v] = was;
    c.p[t.v] = [];
    if (!good || !target) return true;
    c.tl = (c.tl ?? 0) + 1;
    if (target.kind === 'player') c.p[t.v] = [target.id];
    else if (target.kind === 'perm') c.o[t.v] = [...was, target.id];
    else {
      const it = state.stack.find((y) => y.id === target.id);
      if (it) { c.o[t.v] = [it.source.id]; c.n[`st:${t.v}`] = it.id; }
    }
    snap({ state, player, source, item: undefined, c });
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// L'interprete
// ---------------------------------------------------------------------------------------------

/** Chiede a un giocatore: la risposta finisce in `o[v]` (oggetti) e `n[v]` (indice). */
export function ask(r: Run, by: PlayerId, v: string, options: string[], list: number[] | undefined, min: number, max: number, ai: number[], text: string) {
  const lo = Math.max(0, Math.min(min, options.length));
  const hi = Math.max(lo, Math.min(max, options.length));
  if (r.state.players[by].isHuman && options.length && !(lo === options.length && list)) {
    r.c.s['ask'] = v;
    keep(r.source, r.c);
    askOpt10(r.state, by, r.source, { why: 'pg29', options, min: lo, max: hi, ai, ...(list && { ids: list }) }, text);
    return;
  }
  const picks = lo === options.length ? options.map((_, i) => i) : ai.slice(0, hi);
  answer(r.c, v, picks, list);
}
function answer(c: Ctx, v: string, picks: number[], list: number[] | undefined) {
  if (list) c.o[v] = picks.map((i) => list[i]).filter((x) => x !== undefined);
  c.n[v] = picks[0] ?? -1;
}

/** I bersagli legali di "target permanent" per questa fonte (anti-malocchio e protezioni). */
export const targetable = (r: Run): Set<number> => new Set(legalTargets(r.state, r.player, c9('x29', { target: 'permanent' }), r.source).filter((t) => t.kind === 'perm').map((t) => t.id));
export const label = (r: Run, x: Permanent) => `${nm(r.state, x.obj)}${x.controller !== r.player ? ` (${r.state.players[x.controller].name})` : ''}`;

export function takeOut(r: Run, o: CardObject): boolean {
  for (const q of r.state.players) for (const z of [q.library, q.hand, q.graveyard, q.exile, q.commandZone]) if (z.includes(o)) { z.splice(z.indexOf(o), 1); return true; }
  return false;
}
const land = (o: CardObject) => isLand(o);
/** Le carte dalla più utile alla meno utile per chi le prende. */
export const bestCards = (r: Run, p: PlayerId, cs: CardObject[]) => {
  const lands = r.state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length;
  const v = (o: CardObject) => (land(o) ? (lands < 5 ? 4.5 : 0.5) : 1 + cmcOf(o));
  return [...cs].sort((a, b) => v(b) - v(a));
};

/** Esegue `f` una volta per ogni valore e raccoglie i permanenti nati nel frattempo. */
export function born(r: Run, f: () => void): number[] {
  const mark = r.state.nextId;
  f();
  return r.state.battlefield.filter((x) => x.obj.id >= mark).map((x) => x.obj.id);
}
export function nested(r: Run, pid: PlayerId, e: Effect[], t: TargetRef[]) {
  resolveEffects(r.state, pid, r.source, e, t, r.item);
}
export const prep = (e: Effect[], x: number | undefined): Effect[] => structuredClone(x === undefined ? e : withX(e, x));

export function moveOne(r: Run, id: number, st: Step & { op: 'move' }) {
  const { state } = r;
  let x = findPerm(state, id);
  if (x) {
    const o = x.obj;
    const tok = !!(o.token || o.isToken);
    if (st.to === 'bf') return;
    removePermanent(state, x, st.to === 'exile' ? 'exile' : st.to === 'gy' ? 'graveyard' : 'hand');
    if (tok || st.to === 'exile' || st.to === 'gy' || st.to === 'hand') return;
    const ow = state.players[o.owner];
    if (!ow.hand.includes(o)) return;
    ow.hand.splice(ow.hand.indexOf(o), 1);
    toLib(r, o, st);
    return;
  }
  const o = zones(state).find((y) => y.id === id);
  if (!o) {
    // Una magia in pila.
    const it = state.stack.find((y) => y.source.id === id && y.kind === 'spell');
    if (!it) return;
    state.stack.splice(state.stack.indexOf(it), 1);
    if (it.copy || it.source.x11?.copy) return;
    const ow = state.players[it.source.owner];
    if (st.to === 'exile') ow.exile.push(it.source);
    else if (st.to === 'hand') ow.hand.push(it.source);
    else if (st.to === 'gy') ow.graveyard.push(it.source);
    else toLib(r, it.source, st);
    return;
  }
  const ow = state.players[o.owner];
  if (st.to === 'bf') {
    if (isType(o, 'Instant') || isType(o, 'Sorcery')) return;
    takeOut(r, o);
    const ctl = st.ctl ? pls(r, st.ctl)[0] ?? o.owner : o.owner;
    x = st.ctr ? enterWithCounters25(state, o, ctl, st.ctr) : enterBattlefield(state, o, ctl);
    if (st.tap) x.tapped = true;
    log(state, `${o.card.name} entra nel campo di battaglia sotto il controllo di ${state.players[ctl].name}.`, r.player);
    return;
  }
  if (st.to === 'exile' && ow.exile.includes(o)) return;
  takeOut(r, o);
  if (st.to === 'hand') ow.hand.push(o);
  else if (st.to === 'exile') ow.exile.push(o);
  else if (st.to === 'gy') ow.graveyard.push(o);
  else toLib(r, o, st);
}
function toLib(r: Run, o: CardObject, st: Step & { op: 'move' }) {
  const lib = r.state.players[o.owner].library;
  if (st.to === 'top') lib.unshift(o);
  else if (st.to === 'nth') lib.splice(Math.min(lib.length, (st.n ?? 2) - 1), 0, o);
  else lib.push(o);
}

type Ops = { [K in Exclude<Step['op'], 'fn30'>]: (r: Run, s: Extract<Step, { op: K }>) => void };
/** Ondata 30: passi in più, scritti in altri moduli. */
const STEPS30 = new Map<string, (r: Run, s: any) => void>();
export function step30(k: string, f: (r: Run, s: any) => void): void { if (STEPS30.has(k)) throw new Error(`Passo già definito: ${k}`); STEPS30.set(k, f); }

const OPS: Ops = {
  sel: (r, s) => { r.c.o[s.v] = groupOf(r, s.g).map((x) => x.obj.id); },
  filt: (r, s) => {
    const no = s.not ? ids(r, s.not) : [];
    r.c.o[s.v] = ids(r, s.from).filter((id) => {
      if (no.includes(id)) return false;
      if (s.gone && findPerm(r.state, id)) return false;
      return !s.g || one(r, id, s.g);
    });
  },
  pick: (r, s) => {
    const by = pls(r, s.by)[0];
    r.c.o[s.v] = [];
    if (by === undefined) return;
    const tg = s.tg ? targetable(r) : undefined;
    let xs = groupOf(r, s.g).filter((x) => !tg || tg.has(x.obj.id));
    // Sforzo (Strive): "qualsiasi numero di bersagli" vuol dire quanti ne hai pagati.
    const paid = s.tg && s.max === 999 && scriptFor(r.source.card).x11?.strive21 ? 1 + Number(r.source.x11?.kicks ?? 0) : num(r, s.max);
    const max = Math.min(paid, xs.length), min = Math.min(num(r, s.min), xs.length);
    if (max <= 0) return;
    const good = (x: Permanent) => (x.controller === by) !== !!s.harm;
    xs = [...xs].sort((a, b) => Number(good(b)) - Number(good(a)) || ((s.harm && by === a.controller) ? permValue0(a) - permValue0(b) : permValue0(b) - permValue0(a)));
    const k = Math.max(min, Math.min(max, xs.filter(good).length));
    ask(r, by, s.v, xs.map((x) => label(r, x)), xs.map((x) => x.obj.id), min, max, [...Array(k).keys()], s.txt ?? `scegli ${min === max ? max : `da ${min} a ${max}`} permanenti.`);
  },
  zsel: (r, s) => { r.c.o[s.v] = zoneCards(r, s.z, s.pv).filter((o) => cardOk(r, o, s.g)).map((o) => o.id); },
  zpick: (r, s) => {
    const by = pls(r, s.by)[0];
    r.c.o[s.v] = [];
    if (by === undefined) return;
    let cs = zoneCards(r, s.z, s.pv).filter((o) => o !== r.source && cardOk(r, o, s.g));
    // "Reveal any number of … cards from your hand": scelte le carte, si mostrano.
    if (s.z === 'hand' && revealsFromHand(r.state)) r.c.q.unshift({ op: 'x30', k: 'mostra33', v: s.v } as never);
    if (s.z === 'gy' && gyLock312(r.state, r.item?.text, true)) cs = [];
    if (/^(?:lib|gyh?l)$/.test(s.z)) { const l30 = new Set(lib30(r.state, by)); cs = cs.filter((o) => !r.state.players[o.owner].library.includes(o) || o.owner !== by || l30.has(o)); }
    if (s.dif) cs = cs.filter((o, i) => cs.findIndex((y) => y.card.name === o.card.name) === i);
    if (s.tot !== undefined) { const t = num(r, s.tot); cs = cs.filter((o) => cmcOf(o) <= t); }
    let max = Math.min(num(r, s.max), cs.length), min = Math.min(num(r, s.min), cs.length);
    if (/^(?:lib|gyh?l)$/.test(s.z)) opponentSearched(r.state, by);
    if (/^(?:lib|gyh?l)$/.test(s.z)) { const l32 = cs.filter((o) => r.state.players[by].library.includes(o)); if (agent32(r.state, by, r.source, l32, max)) { cs = cs.filter((o) => !l32.includes(o)); max = Math.min(max, cs.length); min = Math.min(min, cs.length); } }
    if (max <= 0) return;
    if (s.rand) { const l = [...cs]; shuffle16(r.state, l); r.c.o[s.v] = l.slice(0, max).map((o) => o.id); return; }
    cs = bestCards(r, by, cs);
    if (s.worst) cs.reverse();
    let ai = [...Array(max).keys()];
    if (s.tot !== undefined) { let left = num(r, s.tot); ai = []; cs.forEach((o, i) => { if (ai.length < max && cmcOf(o) <= left) { ai.push(i); left -= cmcOf(o); } }); }
    ask(r, by, s.v, cs.map((o) => (s.pv === undefined || s.pv === '*' ? `${o.card.name}${o.owner !== by ? ` (${r.state.players[o.owner].name})` : ''}` : o.card.name)), cs.map((o) => o.id), min, max, ai, s.txt ?? `scegli ${min === max ? max : `da ${min} a ${max}`} carte.`);
    if (s.tot !== undefined) r.c.q.unshift({ op: 'let', v: `tot:${s.v}`, n: s.tot });
  },
  do: (r, s) => {
    for (const id of [...ids(r, s.v)]) {
      if (!findPerm(r.state, id)) continue;
      const e = prep(s.e, s.x === undefined ? undefined : num(r, s.x, id));
      noTarget29(() => nested(r, r.player, e, e.filter(effectNeedsTarget).map(() => ({ kind: 'perm', id }))));
    }
  },
  dop: (r, s) => {
    for (const id of pls(r, s.pv)) {
      const e = prep(s.e, s.x === undefined ? undefined : num(r, s.x));
      noTarget29(() => nested(r, r.player, e, e.filter(effectNeedsTarget).map(() => ({ kind: 'player', id }))));
    }
  },
  effp: (r, s) => {
    const out: number[] = [];
    for (const pid of pls(r, s.pv)) {
      const k = s.times === undefined ? 1 : Math.max(0, num(r, s.times));
      const x = s.x === undefined ? undefined : num(r, s.x);
      if (x !== undefined && x <= 0) continue;
      out.push(...born(r, () => { for (let i = 0; i < Math.min(k, 200); i++) nested(r, pid, prep(s.e, x), []); }));
    }
    if (s.out) r.c.o[s.out] = out;
  },
  dmg: (r, s) => {
    const srcs = s.src ? ids(r, s.src).map((id) => anyObj(r, id)).filter((o): o is CardObject => !!o) : [r.source];
    let exc = 0, done = 0;
    // "The damage can't be prevented": vale solo per questo danno.
    const np0 = st11(r.state).noPrev28;
    if (s.np) st11(r.state).noPrev28 = r.state.turn;
    for (const src of srcs) {
      const n = num(r, s.n, src.id);
      const dt = hasKw(src, 'deathtouch');
      for (const id of [...ids(r, s.v)]) {
        const x = findPerm(r.state, id);
        const k = num(r, s.n, s.src ? src.id : id);
        if (!x || k <= 0) continue;
        if (isCreature(x.obj)) exc += Math.max(0, k - (dt ? Math.min(1, toughness(x) - x.damage) : Math.max(0, toughness(x) - x.damage)));
        else if (x.loyalty !== undefined) exc += Math.max(0, k - x.loyalty);
        dealDamage(r.state, src, { kind: 'perm', id }, k, dt);
        done += k;
      }
      if (n > 0) for (const p of pls(r, s.pv ?? '-')) { dealDamage(r.state, src, { kind: 'player', id: p }, n); done += n; }
    }
    if (s.np) st11(r.state).noPrev28 = np0;
    r.c.n[s.exc ?? 'exc'] = exc;
    r.c.n['dealt'] = (r.c.n['dealt'] ?? 0) + done;
  },
  pjoin: (r, s) => { r.c.p[s.out] = [...new Set(s.from.flatMap((v) => r.c.p[v] ?? []))]; },
  poison: (r, s) => { const n = num(r, s.n); for (const p of pls(r, s.pv)) { const q = r.state.players[p]; q.poison = (q.poison ?? 0) + n; log(r.state, `${q.name} riceve ${n} ${n === 1 ? 'segnalino' : 'segnalini'} veleno (${q.poison}).`, p); } },
  become: (r, s) => {
    for (const id of ids(r, s.v)) {
      const x = findPerm(r.state, id);
      if (!x) continue;
      const base = x.obj.card;
      const [l, sub] = base.typeLine.split(' // ')[0].split(' — ');
      const subs = (sub ?? '').split(' ').filter(Boolean);
      let left = l;
      for (const t of (s.ty ?? '').split(' ').filter(Boolean)) if (!new RegExp(`\\b${t}\\b`).test(left)) left = t === 'Creature' ? `${left} Creature` : left.replace(/^((?:Legendary |Basic |Snow )*)/, `$1${t} `);
      // Senza "in addition" i tipi di creatura vecchi si perdono; quelli di terre e artefatti restano.
      const kept = s.add || !isCreature(x.obj) ? subs : subs.filter((w) => /^(?:Equipment|Vehicle|Treasure|Food|Clue|Aura|Plains|Island|Swamp|Mountain|Forest)$/.test(w));
      const typeLine = `${left}${kept.length || s.sub?.length ? ` — ${[...new Set([...kept, ...(s.sub ?? [])])].join(' ')}` : ''}`;
      const colors = s.col ? (s.add ? [...new Set([...base.colors, ...s.col])] : [...s.col]) as Color[] : base.colors;
      const text = [s.lose ? '' : base.oracleText, (s.kw ?? []).join(', ').replace(/^(\w)/, (y) => y.toUpperCase())].filter(Boolean).join('\n');
      const card: Card = { ...base, id: `${base.id}:b29:${s.tag ?? ''}:${num(r, s.p ?? 0)}/${num(r, s.t ?? 0)}:${typeLine}`, typeLine, colors, oracleText: text, keywords: s.lose ? [] : base.keywords, ...(s.p !== undefined && { power: String(num(r, s.p)), toughness: String(num(r, s.t)) }), faces: undefined };
      if (base.faces?.length && !s.lose) card.oracleText = [base.faces[0].oracleText, ...(s.kw ?? [])].join('\n');
      if (x.obj.token && s.eot) {
        // Le pedine hanno forza e abilità proprie: fino a fine turno cambiano solo quelle.
        if (s.p !== undefined) bag(x).base17 = { p: num(r, s.p), t: num(r, s.t) } as never;
        if (s.kw?.length) addTemp(x, 0, 0, s.kw as Keyword[]);
        refreshAttachments(r.state);
        continue;
      }
      if (x.obj.token) { x.obj.token = { ...x.obj.token, ...(s.p !== undefined && { power: num(r, s.p), toughness: num(r, s.t) }), colors, keywords: s.lose ? ((s.kw ?? []) as Keyword[]) : [...x.obj.token.keywords, ...((s.kw ?? []) as Keyword[])] }; }
      log(r.state, `${nm(r.state, x.obj)} diventa ${typeLine.replace(/^.*— /, '')}${s.p !== undefined ? ` ${num(r, s.p)}/${num(r, s.t)}` : ''}${s.eot ? ' fino a fine turno' : ''}.`, r.player);
      becomeCard(r.state, x, card, !!s.eot);
    }
  },
  copysp: (r, s) => { const it = r.state.stack.find((x) => x.id === r.c.n[`st:${s.v}`]); if (it) copySpell(r.state, r.player, r.source, it); },
  fight: (r, s) => {
    const a = findPerm(r.state, ids(r, s.a)[0] ?? -1), b = findPerm(r.state, ids(r, s.b)[0] ?? -1);
    if (!a || !b || !isCreature(a.obj) || !isCreature(b.obj)) return;
    log(r.state, `${nm(r.state, a.obj)} lotta con ${nm(r.state, b.obj)}.`, r.player);
    const [pa, pb] = [power(a), power(b)];
    dealDamage(r.state, a.obj, { kind: 'perm', id: b.obj.id }, pa, hasKw(a.obj, 'deathtouch'));
    dealDamage(r.state, b.obj, { kind: 'perm', id: a.obj.id }, pb, hasKw(b.obj, 'deathtouch'));
  },
  kill: (r, s) => {
    const xs = ids(r, s.v).map((id) => findPerm(r.state, id)).filter((x): x is Permanent => !!x);
    for (const x of xs) {
      if (s.nr) x.regen = undefined;
      destroy(r.state, x);
    }
    r.c.o[s.out ?? 'way'] = xs.filter((x) => !r.state.battlefield.includes(x)).map((x) => x.obj.id);
  },
  move: (r, s) => {
    const list = [...ids(r, s.v)];
    if (s.rand) { const cs = list.map((id) => ({ id }) as CardObject); shuffle16(r.state, cs); list.splice(0, list.length, ...cs.map((o) => o.id)); }
    if (s.to === 'top') list.reverse();
    const names = list.map((id) => anyObj(r, id)?.card.name).filter(Boolean);
    for (const id of list) moveOne(r, id, s);
    refreshAttachments(r.state);
    if (names.length && s.to !== 'bf') log(r.state, `${names.length > 6 || ((s.to === 'bottom' || s.to === 'hand' || s.to === 'top') && !r.c.s['shown']) ? `${names.length} carte` : names.join(', ')}: ${{ hand: 'in mano', gy: 'nel cimitero', exile: 'in esilio', top: 'in cima al grimorio', bottom: 'in fondo al grimorio', nth: 'nel grimorio' }[s.to]}.`, r.player);
  },
  top: (r, s) => {
    r.c.o[s.v] = [];
    const n = num(r, s.n);
    for (const p of pls(r, s.pv)) r.c.o[s.v].push(...r.state.players[p].library.slice(0, Math.max(0, n)).map((o) => o.id));
    if (s.show && r.c.o[s.v].length) log(r.state, `Carte rivelate: ${r.c.o[s.v].map((id) => anyObj(r, id)?.card.name).join(', ')}.`, r.player, r.c.o[s.v].map((id) => anyObj(r, id)));
    if (s.show) r.c.s['shown'] = '1';
  },
  until: (r, s) => {
    const found: number[] = [], rest: number[] = [];
    const n = s.n === undefined ? 1 : num(r, s.n);
    for (const p of pls(r, s.pv)) {
      let k = 0;
      for (const o of r.state.players[p].library) {
        if (k >= n) break;
        if (cardOk(r, o, s.g)) { k++; found.push(o.id); } else rest.push(o.id);
      }
    }
    r.c.o[s.v] = found;
    r.c.o[s.rest] = rest;
    r.c.s['shown'] = '1';
    log(r.state, found.length ? `Rivela ${found.map((id) => anyObj(r, id)?.card.name).join(', ')} (dopo altre ${rest.length} carte).` : `Rivela ${rest.length} carte senza trovare quella giusta.`, r.player, [...rest, ...found].map((id) => anyObj(r, id)));
  },
  shuf: (r, s) => { for (const p of pls(r, s.pv)) shuffle16(r.state, r.state.players[p].library); },
  zone2lib: (r, s) => {
    for (const p of pls(r, s.pv)) {
      const q = r.state.players[p];
      for (const z of s.z) { const a = z === 'hand' ? q.hand : q.graveyard; q.library.push(...a.splice(0, a.length)); }
      shuffle16(r.state, q.library);
      log(r.state, `${q.name} mescola ${s.z.map((z) => (z === 'hand' ? 'la mano' : 'il cimitero')).join(' e ')} nel grimorio.`, p);
    }
  },
  order: (r, s) => {
    const list = ids(r, s.v);
    const by = pls(r, s.by)[0];
    if (by === undefined || list.length < 2 || !r.state.players[by].isHuman) return;
    r.c.s['ask'] = s.v;
    keep(r.source, r.c);
    askOpt10(r.state, by, r.source, { why: 'pg29', options: list.map((id) => anyObj(r, id)?.card.name ?? '?'), min: list.length, max: list.length, ai: list.map((_, i) => i), ids: list }, 'scegli l\'ordine (la prima scelta sarà in cima).');
  },
  play: (r, s) => {
    const cs = ids(r, s.v).map((id) => objOf(r, id)).filter((o): o is CardObject => !!o && !findPerm(r.state, o.id));
    for (const p of pls(r, s.pv)) exileToPlay(r.state, p, cs, { until: s.until, ...(s.free && { free: true }), ...(s.any && { anyColor: true }), ...(s.until === 'exiled' && { src: r.source.id }) });
  },
  cast: (r, s) => {
    const cs = ids(r, s.v).map((id) => objOf(r, id)).filter((o): o is CardObject => !!o && !land(o) && !findPerm(r.state, o.id) && (!s.g || cardOk(r, o, s.g)) && !(isType(o, 'Aura') && !isType(o, 'Instant')));
    r.c.o['cast'] = [];
    const max = Math.min(num(r, s.max), cs.length);
    r.c.q.unshift({ op: 'castgo' as never, v: 'cast', ex: s.ex, from: s.v, left: s.left } as never);
    if (max <= 0) return;
    const best = [...cs].sort((a, b) => cmcOf(b) - cmcOf(a));
    ask(r, r.player, 'cast', best.map((o) => o.card.name), best.map((o) => o.id), 0, max, [...Array(max).keys()], `quali magie lanci senza pagarne il costo? (fino a ${max})`);
  },
  ctl: (r, s) => {
    const p = pls(r, s.pv)[0];
    if (p === undefined) return;
    for (const id of ids(r, s.v)) {
      const x = findPerm(r.state, id);
      if (!x) continue;
      if (s.eot) {
        const tap = x.tapped, ent = x.enteredTurn, b = x.tempBonus;
        threaten21(r.state, p, x);
        // Senza "untap" e "gains haste" scritti, restano com'erano.
        x.tapped = tap; x.enteredTurn = ent; x.tempBonus = b;
        refreshAttachments(r.state);
      } else if (x.controller !== p) takeControl(r.state, p, x);
    }
  },
  copy: (r, s) => {
    const out: number[] = [];
    for (const p of pls(r, s.pv)) for (const id of ids(r, s.v)) {
      let o = anyObj(r, id);
      if (!o) continue;
      const fl = s.fl ?? [];
      if (fl.includes('nl')) { const base = o.front ?? o.card; o = { ...o, card: { ...base, typeLine: base.typeLine.replace(/^Legendary /, '') }, front: undefined }; }
      o = exc23Card(o, fl);
      const k = s.n === undefined ? 1 : num(r, s.n);
      if (k <= 0) continue;
      for (const t of tokenCopy(r.state, p, o, undefined, k)) {
        out.push(t.obj.id);
        for (const f of fl) if (f.startsWith('kw=')) t.permKw = [...(t.permKw ?? []), f.slice(3) as Keyword];
        if (fl.includes('tap')) t.tapped = true;
      }
      log(r.state, `${r.state.players[p].name} crea ${k === 1 ? 'una copia' : `${k} copie`} di ${o.card.name}.`, p);
    }
    refreshAttachments(r.state);
    if (s.out) r.c.o[s.out] = out;
  },
  end: (r, s) => { for (const id of ids(r, s.v)) if (findPerm(r.state, id)) (s.act === 'sac' ? (st11(r.state).sacAtEnd ??= []) : (st11(r.state).exileAtEnd ??= [])).push(id); },
  let: (r, s) => {
    if (s.v.startsWith('tot:')) {
      let left = num(r, s.n);
      const v = s.v.slice(4);
      r.c.o[v] = ids(r, v).filter((id) => { const m = stat(r, id, 'mv'); if (m > left) return false; left -= m; return true; });
    } else r.c.n[s.v] = num(r, s.n);
  },
  pof: (r, s) => { r.c.p[s.out] = [...new Set(ids(r, s.v).map((id) => (s.own ? r.c.lk[id]?.own ?? objOf(r, id)?.owner : r.c.lk[id]?.ctl ?? findPerm(r.state, id)?.controller ?? objOf(r, id)?.owner)).filter((p): p is PlayerId => p !== undefined))]; },
  pset: (r, s) => {
    const base = s.w === 'all' ? alivePlayers(r.state) : opponents(r.state, r.player);
    // In ordine di turno, a partire da chi controlla la magia.
    const n = r.state.players.length;
    r.c.p[s.out] = base.map((q) => q.id).filter((p) => !(s.ex && (r.c.p[s.ex] ?? []).includes(p))).sort((a, b) => ((a - r.player + n) % n) - ((b - r.player + n) % n));
    if (s.c) r.c.p[s.out] = r.c.p[s.out].filter((p) => { r.c.p['pq'] = [p]; return cond(r, s.c!); });
  },
  ppick: (r, s) => {
    const qs = s.w === 'all' ? alivePlayers(r.state) : opponents(r.state, r.player);
    const score = (p: PlayerId) => r.state.battlefield.filter((x) => x.controller === p).reduce((a, x) => a + permValue0(x), 0) + r.state.players[p].life * 0.1;
    const l = [...qs].sort((a, b) => (s.harm ? score(b.id) - score(a.id) : score(a.id) - score(b.id)));
    if (s.w === 'all' && !s.harm) l.sort((a, b) => Number(b.id === r.player) - Number(a.id === r.player));
    r.c.q.unshift({ op: 'ppickgo', out: s.out } as never);
    if (s.max !== undefined) {
      const hi = Math.min(num(r, s.max), l.length), lo = Math.min(num(r, s.min ?? 0), hi);
      const good = l.filter((q) => (q.id === r.player) !== !!s.harm).length;
      ask(r, r.player, 'ppick', l.map((q) => q.name), l.map((q) => q.id), lo, hi, [...Array(Math.max(lo, Math.min(hi, good))).keys()], 'scegli i giocatori.');
      return;
    }
    ask(r, r.player, 'ppick', l.map((q) => q.name), l.map((q) => q.id), 1, 1, [0], 'scegli un giocatore.');
  },
  opt: (r, s) => {
    const by = pls(r, s.by)[0] ?? r.player;
    const col = s.options.length === 5 && s.options[0] === 'bianco';
    let ai = s.ai;
    if (col) { const cnt = (c: string) => r.state.battlefield.filter((x) => (s.ai < 0 ? x.controller !== r.player : x.controller === r.player) && colorsOf(x.obj).includes(c as Color)).length; ai = [0, 1, 2, 3, 4].sort((a, b) => cnt('WUBRG'[b]) - cnt('WUBRG'[a]))[0]; }
    r.c.q.unshift({ op: 'optgo', v: s.v, options: col ? [...'WUBRG'] : s.options } as never);
    // Ondata 32: The Valeyard fa affrontare la scelta malvagia una volta in più (la scelta e le sue conseguenze).
    if (/^scelta (?:malvagia|crudele)/.test(s.txt) && !(s as { v32?: boolean }).v32) for (let i = D32.vill?.(r.state, by) ?? 0; i > 0; i--) r.c.q.splice(2, 0, ...structuredClone([{ ...s, v32: true }, r.c.q[1]]) as never[]);
    ask(r, by, s.v, s.options, undefined, 1, 1, [Math.max(0, ai)], s.txt);
  },
  numopt: (r, s) => {
    const by = pls(r, s.by)[0] ?? r.player;
    const lo = num(r, s.min ?? 0), hi = Math.max(lo, num(r, s.max));
    const o = Array.from({ length: Math.min(60, hi - lo + 1) }, (_, i) => String(lo + i));
    if (lo) r.c.q.unshift({ op: 'let', v: s.v, n: { k: 'var', v: s.v, plus: lo } });
    ask(r, by, s.v, o, undefined, 1, 1, [s.ai === 'min' ? 0 : o.length - 1], s.txt);
  },
  if: (r, s) => { r.c.q.unshift(...structuredClone(cond(r, s.c) ? s.t : s.e ?? [])); },
  may: (r, s) => {
    const by = pls(r, s.by)[0];
    if (by === undefined) return;
    // Ondata 30: un costo che non si può pagare; 1 = si può, ma all'IA non conviene.
    const can = (s as { can?: object }).can ? CAN30.f(r, by, (s as { can?: object }).can!) : 2;
    if (!can) { r.c.q.unshift(...structuredClone(s.e ?? [])); return; }
    if (can === 1) s = { ...s, no: true };
    r.c.q.unshift({ op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'may' }, op: '=', b: 1 }, t: s.t, ...(s.e && { e: s.e }) });
    ask(r, by, 'may', ['No', 'Sì'], undefined, 1, 1, [s.no ? 0 : 1], s.txt);
  },
  unless: (r, s) => {
    const p = pls(r, s.pv)[0];
    const life = s.life === undefined ? 0 : num(r, s.life);
    const cost = s.mana ? parseCost(s.mana) : { generic: num(r, s.n), pips: [] };
    const plan = p === undefined ? undefined : s.life !== undefined ? undefined : planPayment(r.state, p, cost);
    const can = p !== undefined && (s.life !== undefined ? r.state.players[p].life > life : !!plan);
    if (!can) { r.c.q.unshift(...structuredClone(s.e ?? [])); return; }
    const txt = s.life !== undefined ? `${life} punti vita` : s.mana ?? `{${cost.generic}}`;
    r.c.q.unshift({ op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'pay' }, op: '=', b: 1 }, t: [{ op: 'paygo', pv: s.pv, mana: s.mana, n: cost.generic, life: s.life === undefined ? undefined : life } as never, ...s.t], ...(s.e && { e: s.e }) });
    ask(r, p!, 'pay', ['Non pagare', `Paga ${txt}`], undefined, 1, 1, [s.life !== undefined ? (r.state.players[p!].life > life * 2 + 5 ? 1 : 0) : 1], `paghi ${txt}?`);
  },
  for: (r, s) => { for (const id of [...ids(r, s.v)].reverse()) r.c.q.unshift({ op: 'bind', o: s.as, id } as never, ...structuredClone(s.body)); },
  forp: (r, s) => { for (const p of [...pls(r, s.pv)].reverse()) r.c.q.unshift({ op: 'bind', p: s.as, id: p } as never, ...structuredClone(s.body)); },
  rep: (r, s) => { for (let i = 0; i < Math.min(50, num(r, s.n)); i++) r.c.q.unshift(...structuredClone(s.body)); },
  ctrspell: (r, s) => {
    const it = r.state.stack.find((x) => x.id === r.c.n[`st:${s.v}`]);
    r.c.o['ctd'] = [];
    if (!it || cantBeCountered(r.state, it) || scriptUnc(it)) return;
    const o = it.source;
    counterItem(r.state, it);
    r.c.o['ctd'] = [o.id];
    if (s.to && r.state.players[o.owner].graveyard.includes(o)) moveOne(r, o.id, { op: 'move', v: s.v, to: s.to });
  },
  disc: (r, s) => { for (const id of ids(r, s.v)) { const q = r.state.players.find((p) => p.hand.some((o) => o.id === id)); const o = q?.hand.find((y) => y.id === id); if (q && o) { log(r.state, `${q.name} scarta ${o.card.name}.`, q.id); discardObj(r.state, q.id, o); } } },
  sac: (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) { log(r.state, `${r.state.players[x.controller].name} sacrifica ${nm(r.state, x.obj)}.`, x.controller); sacrifice(r.state, x); } } },
  half: (r) => { const n = Math.ceil(r.state.players[r.player].life / 2); loseLife(r.state, r.player, n); log(r.state, `${r.state.players[r.player].name} perde ${n} punti vita (metà).`, r.player); },
  last: (r, s) => { const t = last29(); if (t?.kind === 'perm') r.c.o[s.v] = [t.id]; else if (t?.kind === 'player') r.c.p[s.v] = [t.id]; },
  die: (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) bag(x.obj).exDie17 = r.state.turn; } },
  mana: (r, s) => { const n = num(r, s.n); for (let i = 0; i < n; i++) r.state.players[r.player].manaPool.push(s.c as Color); if (n > 0) log(r.state, `${r.state.players[r.player].name} aggiunge ${n} mana ${s.c}.`, r.player); },
  ctr: (r, s) => {
    for (const id of ids(r, s.v)) {
      const x = findPerm(r.state, id), n = num(r, s.n, id);
      if (!x || n <= 0) continue;
      if (s.minus) minus28(r.state, x, n, r.player); else addPlusCounters(r.state, x, n);
      log(r.state, `${n} segnalin${n === 1 ? 'o' : 'i'} ${s.minus ? '-1/-1' : '+1/+1'} su ${nm(r.state, x.obj)}.`, r.player);
    }
    refreshAttachments(r.state);
  },
  vote: (r, s) => {
    const n = r.state.players.length;
    const ps = alivePlayers(r.state).map((q) => q.id).sort((a, b) => ((a - r.player + n) % n) - ((b - r.player + n) % n));
    for (const o of s.opts) r.c.n[`voti:${o}`] = 0;
    // Ondata 31: voti in più ("while voting, you may vote an additional time") e chi decide i voti degli altri.
    r.c.p.voti31 = []; r.c.s.voti31 = '';
    r.c.q.unshift(...ps.flatMap((p): Step[] => Array.from({ length: VOTI31.n?.(r.state, p) ?? 1 }, () => { const by = VOTI31.per?.(r.state, p) ?? p; return [{ op: 'bind', p: 'pc', id: p } as never, { op: 'bind', p: 'vota31', id: by } as never, { op: 'opt', v: 'voto', by: 'vota31', options: s.opts, ai: by === r.player ? 0 : s.opts.length - 1, txt: by === p ? 'per cosa voti?' : `per cosa vota ${r.state.players[p].name}?` }, { op: 'voto' } as never]; }).flat() as Step[]), { op: 'votoFine31' } as never);
  },
  punish: (r, s) => {
    const n = r.state.players.length, k = num(r, s.n);
    r.c.n['done'] = 0;
    const ps = (s.who === 'opp' ? opponents(r.state, r.player) : alivePlayers(r.state)).map((q) => q.id).sort((a, b) => ((a - r.player + n) % n) - ((b - r.player + n) % n));
    r.c.q.unshift(...ps.flatMap((p): Step[] => (r.state.players[p].life <= k && s.life ? [] : [{ op: 'bind', p: 'pc', id: p } as never, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'done' }, op: '=', b: 0 }, t: [
      { op: 'may', by: 'pc', no: p === r.player || r.state.players[p].life <= k * 3, txt: s.life ? `paghi ${k} punti vita?` : `ti fai infliggere ${k} danni?`, t: [s.life ? { op: 'effp', pv: 'pc', e: [{ kind: 'loseLife', n: k }] } : { op: 'dmg', pv: 'pc', n: k }, { op: 'let', v: 'done', n: 1 }] }] }])));
  },
  joinf: (r, s) => {
    const n = r.state.players.length;
    r.c.n['paid'] = 0;
    const ps = alivePlayers(r.state).map((q) => q.id).filter((p) => !s.only || p === r.player).sort((a, b) => ((a - r.player + n) % n) - ((b - r.player + n) % n));
    const steps: Step[] = [];
    for (const p of ps) {
      let max = 0;
      while (max < 40 && planPayment(r.state, p, { generic: max + 1, pips: [] })) max++;
      if (max) steps.push({ op: 'bind', p: 'pc', id: p } as never, { op: 'numopt', v: 'mana', by: 'pc', max, ai: p === r.player ? 'max' : 'min', txt: 'quanto mana paghi?' }, { op: 'paymana' } as never);
    }
    r.c.q.unshift(...steps);
  },
  energy: (r) => { r.c.q.unshift({ op: 'numopt', v: 'paid', max: r.state.players[r.player].energy ?? 0, txt: 'quanta energia paghi?' }, { op: 'payenergy' } as never); },
  prev: (r, s) => {
    const n = num(r, s.n);
    if (n <= 0) return;
    for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) { x.prevent = (x.prevent ?? 0) + n; log(r.state, `I prossimi ${n} danni a ${nm(r.state, x.obj)} verranno prevenuti.`, r.player); } }
    for (const p of pls(r, s.pv ?? '-')) { const q = r.state.players[p]; q.prevent = (q.prevent ?? 0) + n; log(r.state, `I prossimi ${n} danni a ${q.name} verranno prevenuti.`, r.player); }
  },
  nameopt: (r, s) => {
    const o = names21(r.state, r.player, s.sp).filter((x) => !/^(?:Plains|Island|Swamp|Mountain|Forest)$/.test(x) || !/nonland/.test(s.sp)).slice(0, 300);
    if (!o.length) return;
    r.c.q.unshift({ op: 'optgo', v: s.v, options: o } as never);
    ask(r, r.player, s.v, o, undefined, 1, 1, [0], 'scegli un nome di carta.');
  },
  pile: (r, s) => {
    const by = pls(r, s.by)[0] ?? r.player;
    const list = [...ids(r, s.from)].sort((a, b) => stat(r, b, 'mv') - stat(r, a, 'mv'));
    // L'IA fa due pile dal valore simile.
    const a: number[] = []; let va = 0, vb = 0;
    list.forEach((id, i) => { const v = 1 + stat(r, id, 'mv'); if (va <= vb) { a.push(i); va += v; } else vb += v; });
    r.c.q.unshift({ op: 'filt', v: s.b, from: s.from, not: s.a });
    r.c.o[s.a] = [];
    if (list.length) ask(r, by, s.a, list.map((id) => anyObj(r, id)?.card.name ?? '?'), list, 0, list.length, a, 'scegli le carte della prima pila (le altre formano la seconda).');
  },
  pilec: (r, s) => {
    const by = pls(r, s.by)[0] ?? r.player;
    const val = (v: string) => ids(r, v).reduce((t, id) => t + 1 + stat(r, id, 'mv'), 0);
    const txt = (v: string) => ids(r, v).map((id) => anyObj(r, id)?.card.name).join(', ') || 'vuota';
    r.c.q.unshift({ ...s, op: 'pilego' } as never);
    ask(r, by, 'pila', [`Pila 1: ${txt(s.a)}`, `Pila 2: ${txt(s.b)}`], undefined, 1, 1, [(val(s.a) >= val(s.b)) !== !!s.worst ? 0 : 1], 'quale pila scegli?');
  },
  dist: (r, s) => {
    const xs = ids(r, s.v).filter((id) => findPerm(r.state, id));
    const n = num(r, s.n);
    if (!xs.length || n <= 0) return;
    // Uno a testa, poi gli altri uno alla volta.
    r.c.o['dv'] = xs.slice(0, n);
    const steps: Step[] = [{ op: 'ctr', v: 'dv', n: 1, ...(s.minus && { minus: true }) }];
    for (let i = xs.length; i < n; i++) steps.push({ op: 'pick', v: 'd1', g: { sp: '', of: s.v }, min: 1, max: 1, harm: !!s.minus, txt: 'su quale metti il prossimo segnalino?' }, { op: 'ctr', v: 'd1', n: 1, ...(s.minus && { minus: true }) });
    r.c.q.unshift(...steps);
  },
  movc: (r, s) => {
    const a = findPerm(r.state, ids(r, s.a)[0] ?? -1), b = findPerm(r.state, ids(r, s.b)[0] ?? -1);
    if (!a || !b || a === b) return;
    const n = a.counters ?? 0;
    if (n > 0) { a.counters = 0; addPlusCounters(r.state, b, n); } else if (n < 0 && !s.any) { a.counters = 0; minus28(r.state, b, -n, r.player); }
    if (!s.any) for (const [k, v] of Object.entries(a.named ?? {})) if (v > 0) { a.named![k] = 0; (b.named ??= {})[k] = (b.named[k] ?? 0) + v; }
    log(r.state, `I segnalini passano da ${nm(r.state, a.obj)} a ${nm(r.state, b.obj)}.`, r.player);
    refreshAttachments(r.state);
  },
  dies: (r, s) => {
    const l = ((st11(r.state) as Record<string, unknown>).dieT22 ??= []) as { id: number; turn: number; ctl: PlayerId; src: CardObject; eff: Effect[] }[];
    for (const id of ids(r, s.v)) if (findPerm(r.state, id)) l.push({ id, turn: r.state.turn, ctl: r.player, src: r.source, eff: [c9('pg29', { s: JSON.stringify(s.e), m: 1 })] });
  },
  setlife: (r, s) => { for (const p of pls(r, s.pv)) { r.c.p['pc'] = [p]; const q = r.state.players[p], n = num(r, s.n); if (n > q.life) gainLife(r.state, p, n - q.life); else if (n < q.life) loseLife(r.state, p, q.life - n); log(r.state, `${q.name} ha ora ${q.life} punti vita.`, p); } },
  backend: (r, s) => { for (const id of ids(r, s.v)) { const o = objOf(r, id); if (o && !findPerm(r.state, id) && r.state.players[o.owner].exile.includes(o)) (w9st(r.state).returnAtEnd ??= []).push({ player: s.you ? r.player : o.owner, obj: id }); } },
  phex: (r, s) => { for (const p of pls(r, s.pv)) { ((st11(r.state).phex29 ??= []) as { p: PlayerId; t: number; eot?: boolean }[]).push({ p, t: r.state.turn, ...(s.eot && { eot: true }) }); log(r.state, `${r.state.players[p].name} ha anti-malocchio.`, p); } },
  unatt: (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) x.attachedTo = undefined; } refreshAttachments(r.state); },
  combo: (r, s) => {
    const n = num(r, s.n);
    if (n <= 0) return;
    if (s.c.length === 2) { r.c.n['combo'] = n; r.c.q.unshift({ op: 'numopt', v: 'mix', max: n, txt: `quanti {${s.c[0]}} (gli altri saranno {${s.c[1]}})?`, ai: 'max' }, { op: 'mana', n: { k: 'var', v: 'mix' }, c: s.c[0] }, { op: 'mana', n: { k: 'sum', a: n, b: { k: 'var', v: 'mix', mul: -1 } }, c: s.c[1] }); return; }
    const names: Record<string, string> = { W: 'bianco', U: 'blu', B: 'nero', R: 'rosso', G: 'verde' };
    const steps: Step[] = [];
    for (let i = 0; i < Math.min(n, 30); i++) steps.push({ op: 'opt', v: 'cm', options: s.c.map((c) => names[c] ?? c), ai: 0, txt: `colore del mana (${i + 1} di ${n})?` }, { op: 'manacol', c: s.c } as never);
    r.c.q.unshift(...steps);
  },
  bag: (r, s) => { bag(r.source)[s.k] = true; },
  join: (r, s) => { r.c.o[s.v] = [...new Set(s.from.flatMap((v) => ids(r, v)))]; },
  log: (r, s) => log(r.state, s.t, r.player),
  src: (r, s) => { r.c.o[s.v] = [r.source.id]; },
  x30: (r, s) => { STEPS30.get(s.k)?.(r, s); },
};
step30('mostra33', (r, s) => reveal(r.state, ids(r, s.v).map((id) => anyObj(r, id))));
const scriptUnc = (it: StackItem) => /\bcan't be countered\b/.test(it.source.card.oracleText.split('\n').find((l) => /^(?:This spell|[^.]{0,60}) can't be countered/.test(l)) ?? '');
export const one = (r: Run, id: number, g: Group): boolean => { const x = findPerm(r.state, id); if (x) return inGroup(r, x, g); const o = anyObj(r, id), l = r.c.lk[id]; if (l && ((g.who === 'you' && l.ctl !== r.player) || (g.who === 'opp' && l.ctl === r.player) || (g.pv && !(r.c.p[g.pv] ?? []).includes(l.ctl)))) return false; return !!o && cardOk(r, o, g); };

/** Passi interni, creati dagli altri. */
export const INNER: Record<string, (r: Run, s: any) => void> = {
  bind: (r, s) => { if (s.o) r.c.o[s.o] = [s.id]; else r.c.p[s.p] = [s.id]; },
  ppickgo: (r, s) => { r.c.p[s.out] = [...(r.c.o['ppick'] ?? [])]; },
  optgo: (r, s) => { r.c.s[s.v] = s.options[Math.max(0, r.c.n[s.v] ?? 0)] ?? ''; log(r.state, `Scelta: ${r.c.s[s.v]}.`, r.player); },
  paygo: (r, s) => {
    const p = pls(r, s.pv)[0];
    if (p === undefined) return;
    const q = r.state.players[p];
    if (s.life !== undefined) { q.life -= s.life; vita32(r.state, p, s.life); lifeLost(r.state, p); log(r.state, `${q.name} paga ${s.life} punti vita.`, p); return; }
    const plan = planPayment(r.state, p, s.mana ? parseCost(s.mana) : { generic: s.n, pips: [] });
    if (plan) { pay(r.state, p, plan); log(r.state, `${q.name} paga ${s.mana ?? `{${s.n}}`}.`, p); }
  },
  voto: (r) => { const o = r.c.s['voto']; r.c.n[`voti:${o}`] = (r.c.n[`voti:${o}`] ?? 0) + 1; (r.c.p[`voti:${o}`] ??= []).push(...(r.c.p['pc'] ?? [])); r.c.p.voti31.push(...(r.c.p['pc'] ?? [])); r.c.s.voti31 += `${o}|`; },
  votoFine31: (r) => { const l = (r.c.s.voti31 ?? '').split('|'); VOTI31.fine?.(r.state, (r.c.p.voti31 ?? []).map((p, i) => [p, l[i]]), r.player); },
  paymana: (r) => { const p = pls(r, 'pc')[0], n = r.c.n['mana'] ?? 0; const plan = p !== undefined && n > 0 ? planPayment(r.state, p, { generic: n, pips: [] }) : undefined; if (p !== undefined && plan) { pay(r.state, p, plan); r.c.n['paid'] = (r.c.n['paid'] ?? 0) + n; log(r.state, `${r.state.players[p].name} paga ${n} mana.`, p); } },
  payenergy: (r) => { const q = r.state.players[r.player], n = Math.max(0, r.c.n['paid'] ?? 0); q.energy = Math.max(0, (q.energy ?? 0) - n); if (n) log(r.state, `${q.name} paga ${n} energia.`, r.player); },
  pilego: (r, s) => { const a = (r.c.n['pila'] ?? 0) === 0; r.c.o[s.out] = [...ids(r, a ? s.a : s.b)]; r.c.o[s.rest] = [...ids(r, a ? s.b : s.a)]; },
  manacol: (r, s) => { r.state.players[r.player].manaPool.push(s.c[Math.max(0, r.c.n['cm'] ?? 0)]); },
  castgo: (r, s) => {
    const done: number[] = [];
    // L'ultima lanciata si risolve per prima: si lanciano al contrario, così la prima scelta si risolve per prima.
    for (const id of [...ids(r, 'cast')].reverse()) {
      const o = objOf(r, id);
      if (!o) continue;
      const at = r.state.players.find((q) => [q.library, q.hand, q.graveyard, q.exile].some((z) => z.includes(o)));
      const z = at && [at.library, at.hand, at.graveyard, at.exile].find((y) => y.includes(o))!;
      const i = z ? z.indexOf(o) : -1;
      if (!z) continue;
      z.splice(i, 1);
      if (s.ex) bag(o).exSelf20 = r.state.turn;
      if (castFreeAsAbility(r.state, r.player, o, r.source.card.name)) done.push(id);
      else z.splice(i, 0, o);
    }
    r.c.o['cast'] = done;
    if (s.left) r.c.o[s.left] = ids(r, s.from).filter((id) => !done.includes(id));
  },
};

export function zoneCards(r: Run, z: Zone, pv: string | undefined): CardObject[] {
  const ps = pv === '*' ? r.state.players.map((q) => q.id) : pls(r, pv);
  return ps.flatMap((p) => { const q = r.state.players[p]; return z === 'gy' ? q.graveyard : z === 'hand' ? q.hand : z === 'exile' ? q.exile : z === 'lib' ? q.library : z === 'gyl' ? [...q.graveyard, ...q.library] : z === 'gyhl' ? [...q.graveyard, ...q.hand, ...q.library] : [...q.library, ...q.hand, ...q.graveyard, ...q.exile]; });
}

export function go(r: Run) {
  for (let i = 0; r.c.q.length && i < 5000; i++) {
    if (r.state.step === 'gameOver') return;
    const st = r.c.q.shift()!;
    snap(r);
    const mark = r.state.nextId;
    const life = r.state.players.map((q) => q.life);
    const f = (OPS as Record<string, (r: Run, s: Step) => void>)[st.op] ?? INNER[st.op] ?? OPS30[st.op];
    f(r, st);
    r.c.n['lost'] = (r.c.n['lost'] ?? 0) + r.state.players.reduce((a, q, i) => a + Math.max(0, life[i] - q.life), 0);
    snap(r);
    keep(r.source, r.c);
    if (!r.c.q.length) return;
    const i0 = r.state.stack.findIndex((x) => x.id >= mark);
    if (i0 < 0 || !r.state.stack.slice(i0).some((x) => x.choice)) continue;
    r.state.stack.splice(i0, 0, {
      id: r.state.nextId++, kind: 'ability', source: r.source, controller: r.player, effects: [c9('pgc29')], targets: [], text: `${r.source.card.name}: il resto dell'effetto`,
      ...(r.item?.subjectPlayer !== undefined && { subjectPlayer: r.item.subjectPlayer }), ...(r.item?.subject !== undefined && { subject: r.item.subject }), ...(r.item?.amount !== undefined && { amount: r.item.amount }),
    });
    return;
  }
}

defineEffect({
  id: 'pg29',
  resolve: ({ state, player, source, e, item }) => {
    const x = e.n !== undefined && e.n !== X_N ? e.n : source.xPaid ?? 0;
    const c = e.m === 1 && ctxOf(source) ? ctxOf(source)! : fresh(player, x);
    if (source.x11?.ov29) delete source.x11.ov29;
    if (e.m === 1) { c.x = x; c.p.you = [player]; }
    seed30(c, state, source, item);
    // Tutti i bersagli sono diventati illegali: la magia non fa nulla.
    if (c.tc && !c.tl) { log(state, `${nm(state, source)} non ha più bersagli legali.`, player); return true; }
    c.q = JSON.parse(String(e.s)) as Step[];
    go({ state, player, source, item, c });
    return true;
  },
  pick: ({ picks, choice, src }) => {
    const c = src && ctxOf(src);
    if (!c) return true;
    answer(c, c.s['ask'], picks, choice.ids as number[] | undefined);
    return true;
  },
});
defineEffect({
  id: 'pgc29',
  resolve: ({ state, player, source, item }) => {
    const c = ctxOf(source);
    if (c) go({ state, player, source, item, c });
    return true;
  },
});
export const keep29 = () => [newTokens28, addTemp, hasSubtype, sacrifice, pushStack, rng, saveRng];
