/**
 * Ondata 31, area "statics2": attrezzi comuni e agganci del motore.
 *
 * - `L('Nome|inizio riga', fn)`  una riga di una carta sola, scritta a mano nel copione;
 * - `H('Nome|inizio riga', {…})` la stessa cosa, ma la riga vale come un insieme di agganci (`Hook`): effetto continuo,
 *   ingresso, costo, lancio…; `G('riga intera', …)` una riga con la sua testa, per le abilità concesse a chiunque;
 * - `ask312` una domanda con la risposta data a una funzione;
 * - le funzioni `…312` sono chiamate da game.ts.
 */
import { MANA32, vita32 } from './registry.ts';
import { cond18, cur29, with31, type CardScript, type EquipBonus, scriptFor } from '../abilities.ts';
import { adesso31, askOpt10, cheapest, cmcOf, evalFor29, exiledWith25, findPerm, flash9, gate9Open, hasKw, hasSubtype, isCreature, isInstantSpeed, isLand, isType, log, pay, permSpec18, permValue0, power, resolving30, scriptX29, st11, toughness } from '../game.ts';
import { manaAbilitiesOf, type ManaCost, parseCost, type PaymentPlan, planPayment } from '../mana.ts';
import type { CardObject, Choice, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { type Extra28, extrasOk28, payExtras28 } from './extra-costs.ts';
import { type K28, log28 } from './turn-log.ts';
import type { Paid29 } from './w29-activated-mana.ts';
import { count29 } from './w29-statics.ts';
import { rules30, x30 } from './w30-statics-lib.ts';
import { Ctx, compile, first30, headOk30, type HeadCtx, K as K30, N as N30, type Part, R as R30, S as S30 } from './w30-trigother-lib.ts';
import { defineEffect, defineFirstLine } from './w31-reg-statics.ts';

export { T, L30, Ctx, compile, kin, types, IS, share } from './w30-trigother-lib.ts';
export { x30, rules30 };

/** Un contesto (le azioni comode di w30-trigother-lib.ts) fuori da un innesco. */
export const ctx = (state: GameState, me: PlayerId, src: CardObject): Ctx => new Ctx(state, me, src, { id: -1, kind: 'trigger', source: src, controller: me, effects: [], text: '' } as StackItem, { k: 'h312', v: {}, a: {} }, undefined);

/** Un testo d'effetto intero, con l'iniziale maiuscola o minuscola (dopo una testa). */
export function S(text: string, ...parts: Part[]): void { for (const t of new Set([text.charAt(0).toUpperCase() + text.slice(1), text.charAt(0).toLowerCase() + text.slice(1)])) S30(t, ...parts); }
// Le stesse funzioni di w30-trigother-lib.ts, ma le righe valgono già nella lettura delle sole statiche: così vengono prima di quelle del motore.
const MINE = new Set<string>();
const mine312 = (k: string) => { MINE.add(k.split('|')[0]); };
export const K: typeof K30 = (k, ...p) => { mine312(k); K30(k, ...p); };
export const N: typeof N30 = (k, ...p) => { mine312(k); N30(k, ...p); };
export const R: typeof R30 = (k, ...p) => { mine312(k); R30(k, ...p); };
type LineFn = (script: CardScript, line: string) => boolean | void;
const LINES = new Map<string, { start: string; fn: LineFn }[]>();
/** `'Nome|inizio'`: più nomi separati da `¦`. Il nome è quello della faccia o della carta intera. */
export function L(k: string, fn: LineFn): void {
  const i = k.indexOf('|');
  for (const n of k.slice(0, i).split('¦')) LINES.set(n, [...(LINES.get(n) ?? []), { start: k.slice(i + 1), fn }]);
}
defineFirstLine((script, line) => {
  const c = cur29();
  if (!c) return false;
  if (MINE.has('*') || [c.name, ...c.name.split(' // '), c.faces?.[0]?.name ?? ''].some((n) => MINE.has(n))) { if (first30(script, line)) return true; }
  const l = line.replace(/^[A-Z][^—\n".{]{1,40} — /, '');
  for (const n of new Set([c.name, ...c.name.split(' // '), ...(c.faces?.[0] ? [c.faces[0].name] : [])])) for (const e of LINES.get(n) ?? []) if ((line.startsWith(e.start) || l.startsWith(e.start)) && e.fn(script, line) !== false) return true;
  return false;
});
/** Una riga intera (con `~`), di chiunque: per le abilità concesse. `h`: la testa, se il motore non la legge. */
export function G(line: string, ...parts: Parameters<typeof K> extends [string, ...infer P] ? P : never): void { K(`*|${line}`, ...parts); }
/** Un capitolo di una Saga. */
export function chap(k: string, ns: number[], ...parts: Part[]): void {
  L(k, (script, line) => {
    const fx = compile(`c312 ${k.replace(/[|§]/g, ' ')}`, parts);
    if (!fx) return false;
    for (const chapter of ns) script.triggers.push({ event: 'chapter', chapter, effects: fx, text: line, supported: true });
    script.sagaFinal = Math.max(script.sagaFinal ?? 0, ...ns);
    return true;
  });
}
/** Un innesco (o più) scritto a mano nel copione della riga. */
export const trig = (script: CardScript, line: string, event: string, key: string, parts: Part[], extra: object = {}): boolean => {
  const fx = compile(key, parts);
  if (!fx) return false;
  script.triggers.push({ event, effects: fx, text: line, supported: true, ...extra } as never);
  return true;
};

// ————— agganci —————

export interface HC { s: GameState; w: Permanent; me: PlayerId; c: Ctx }
export type Add = (id: number, b: EquipBonus) => void;
export interface Hook {
  /** Effetto continuo (a ogni `refreshAttachments`). */
  on?: (h: HC, add: Add) => void;
  /** Un permanente (`x`) entra: prima degli inneschi. `self` = la carta stessa. */
  enter?: (h: HC, x: Permanent, self: boolean) => void;
  /** Prima di essere sul campo (segnalini): solo le altre carte, o la carta stessa. */
  pre?: (h: HC, x: Permanent, self: boolean) => void;
  /** Quanto costa in più (o in meno, negativo) la magia `o`. */
  cost?: (h: HC, o: CardObject, cost: ManaCost, ch: Record<string, unknown>) => void;
  /** Una magia è stata lanciata. */
  cast?: (h: HC, o: CardObject, paid: { treasure: number; artifact: number }) => void;
  /** Quante volte in più ha Cascata. */
  casc?: (h: HC, o: CardObject) => number;
  demo?: (h: HC, o: CardObject) => boolean;
  /** Danno come se non fosse bloccata. */
  unbl?: (h: HC, x: Permanent) => boolean;
  dev?: number;
  flash?: (h: HC, o: CardObject) => boolean;
  /** Lampo per la carta stessa, mentre è fuori dal campo. */
  selfFlash?: (s: GameState, p: PlayerId, o: CardObject) => boolean;
  selfCost?: (s: GameState, o: CardObject, cost: ManaCost, ch: Record<string, unknown>) => void;
  /** Costi in più della carta stessa. */
  selfExtra?: (s: GameState, o: CardObject, ch: Record<string, unknown>) => Extra28 | undefined;
  /** Altri agganci usati da un solo punto del motore. */
  [k: string]: unknown;
}
const HOOKS = new Map<string, Hook>();
/** Solo gli agganci, senza riga (la mette `x30(script, 'h312', { k })`). */
export const hook = (k: string, h: Hook): void => { HOOKS.set(k, h); };
export function H(k: string, h: Hook): void {
  HOOKS.set(k, h);
  L(k, (script) => x30(script, 'h312', { k }));
}
const keysOf = (o: CardObject): string[] => { const s = o.token || o.faceDown ? undefined : scriptFor(o.card).x11?.h312; return s ? (JSON.parse(String(s)) as { k: string }[]).map((r) => r.k) : []; };
export const hooksOf = (o: CardObject): Hook[] => keysOf(o).map((k) => HOOKS.get(k)!).filter(Boolean);
export const hc = (s: GameState, w: Permanent): HC => ({ s, w, me: w.controller, c: ctx(s, w.controller, w.obj) });
/** Gli agganci dei permanenti in gioco che hanno la funzione `f`. */
export function* live(state: GameState, f: string, p?: PlayerId): Generator<[Permanent, Hook]> {
  for (const [w, r] of rules30<{ k: string }>(state, 'h312', p)) { const h = HOOKS.get(r.k); if (h && h[f] !== undefined) yield [w, h]; }
}
export const any = (state: GameState, f: string, p?: PlayerId): boolean => { for (const x of live(state, f, p)) { void x; return true; } return false; };

export const B0: EquipBonus = { power: 0, toughness: 0, keywords: [] };
export function statics312(state: GameState, add: Add): void { for (const [w, h] of [...live(state, 'on')]) h.on!(hc(state, w), add); }
export function entering312(state: GameState, x: Permanent): void {
  for (const h of hooksOf(x.obj)) h.pre?.(hc(state, x), x, true);
  for (const [w, h] of live(state, 'pre')) if (w !== x) h.pre!(hc(state, w), x, false);
  if (x.obj.x11?.mana312) delete x.obj.x11.mana312;
}
export function entered312(state: GameState, x: Permanent): void {
  for (const h of hooksOf(x.obj)) h.enter?.(hc(state, x), x, true);
  for (const [w, h] of [...live(state, 'enter')]) if (w !== x) h.enter!(hc(state, w), x, false);
}
export function cost312(state: GameState, o: CardObject, cost: ManaCost, ch: object): void {
  offer312(state, o, cost, ch as never);
  for (const h of hooksOf(o)) h.selfCost?.(state, o, cost, ch as never);
  for (const [w, h] of live(state, 'cost')) h.cost!(hc(state, w), o, cost, ch as never);
}
/** Quanto mana di un certo tipo di fonte è stato speso. */
export function cast312(state: GameState, player: PlayerId, o: CardObject, plan: PaymentPlan, paid: Paid29): void {
  const made = (x: Permanent) => Math.max(1, ...manaAbilitiesOf(state, x).map((a) => a.produces.length));
  const n = (sub: string, ok: (x: Permanent) => boolean) => paid.tags.filter((t) => t.subs.includes(sub)).length + plan.tap.filter(ok).reduce((s, x) => s + made(x), 0);
  const treasure = n('Treasure', (x) => isType(x.obj, 'Treasure'));
  const artifact = n('#Artifact', (x) => isType(x.obj, 'Artifact'));
  const t = { treasure, artifact };
  (o.x11 ??= {}).mana312 = t as never;
  (st11(state)[`cast312:${player}`] as { t: number } | undefined)?.t === state.turn || (st11(state)[`cast312:${player}`] = { t: state.turn, l: [] } as never);
  (st11(state)[`cast312:${player}`] as unknown as { l: object[] }).l.push({ o: o.id, ...t, from: o.x11?.from21 });
  if (isCreature(o) && st11(state)[`haste312:${player}`] === state.turn) { delete st11(state)[`haste312:${player}`]; o.x11.has29 = true as never; }
  for (const [w, h] of [...live(state, 'cast')]) h.cast!(hc(state, w), o, t);
  splice312(state, player, o);
  { const l = (st11(state).ents312 ?? []) as unknown as { p: PlayerId; t: number; ty: string }[]; const hit = l.filter((r) => r.p === player && r.t === state.turn && isCreature(o) && hasSubtype(o, r.ty)); if (hit.length) { st11(state).ents312 = l.filter((r) => !hit.includes(r)) as never; o.x11.piu30 = 1; } }
  for (const h of hooksOf(o)) (h.selfCast as ((s: GameState, p: PlayerId, o: CardObject) => void) | undefined)?.(state, player, o);
}
/** Le magie lanciate da un giocatore in questo turno, in ordine (l'ultima è quella di adesso). */
export const casts312 = (state: GameState, p: PlayerId): { o: number; treasure: number; artifact: number; from?: string }[] => { const v = st11(state)[`cast312:${p}`] as { t: number; l: never[] } | undefined; return v?.t === state.turn ? v.l : []; };
export const casc312 = (state: GameState, p: PlayerId, o: CardObject): number => { let n = 0; for (const [w, h] of live(state, 'casc', p)) n += h.casc!(hc(state, w), o); return n; };
export const demo312 = (state: GameState, p: PlayerId, o: CardObject): boolean => { for (const [w, h] of live(state, 'demo', p)) if (h.demo!(hc(state, w), o)) return true; return false; };
export const unbl312 = (state: GameState, x: Permanent): boolean => { for (const [w, h] of live(state, 'unbl')) if (h.unbl!(hc(state, w), x)) return true; return false; };
export const dev312 = (state: GameState, p: PlayerId): number => { let n = 0; for (const [, h] of live(state, 'dev', p)) n += h.dev!; return n; };
export const flash312 = (state: GameState, p: PlayerId, o: CardObject): boolean => { if (OFF && state.players[p].isHuman && offers(state, p, o).length) return true; if (hooksOf(o).some((h) => h.selfFlash?.(state, p, o))) return true; for (const [w, h] of live(state, 'flash', p)) if (h.flash!(hc(state, w), o)) return true; return false; };
/** Una terra da giocare dal cimitero per una sua regola (Mayhem). */
export const lands312 = (state: GameState, p: PlayerId): CardObject[] => state.players[p].graveyard.filter((o) => isLand(o) && !!scriptFor(o.card).x11?.mayh312 && log28(state).ev.some((e) => e.e === 'discard' && e.o === o.id));

// ————— modi di lanciare con un costo non di mana ("Warp—{B}, Pay 2 life"), anche dal cimitero —————

/** `way312`: per ogni modo (warp, blitz, bestow, escape, madness) il costo in più; `gyWay312`: il modo che vale anche dal cimitero. */
export type Way = 'warp' | 'blitz' | 'bestow' | 'escape' | 'madness';
const wayOf = (o: CardObject): Partial<Record<Way, Extra28>> => { const s = scriptFor(o.card).x11?.way312; return s ? Object.assign({}, ...(JSON.parse(String(s)) as object[])) : {}; };
export const gyWay312 = (state: GameState, o: CardObject): Way | undefined => { const w = scriptFor(o.card).x11?.gyWay312 as Way | undefined; return w && state.players[o.owner].graveyard.includes(o) && (w !== 'bestow' || state.players[o.owner].isHuman) ? w : undefined; };
export function ways312<C extends object>(state: GameState, o: CardObject, ch: C): C { const w = gyWay312(state, o); return w && !(ch as Record<string, unknown>)[w] ? { ...ch, [w]: true } : ch; }
export function extras312(state: GameState, o: CardObject, ch: object): Extra28[] {
  const out: Extra28[] = [];
  const w = wayOf(o);
  const c = ways312(state, o, ch) as Record<string, unknown>;
  for (const k of ['warp', 'blitz', 'bestow'] as const) if (c[k] && w[k]) out.push(w[k]!);
  if (w.escape && state.players[o.owner].graveyard.includes(o)) out.push(w.escape);
  for (const h of hooksOf(o)) { const e = h.selfExtra?.(state, o, c); if (e) out.push(e); }
  return out;
}
/** Follia con punti vita. L'IA li paga solo se gliene restano abbastanza. */
export const mad312 = (state: GameState, p: PlayerId, o: CardObject): boolean => { const n = wayOf(o).madness?.life ?? 0; return !n || state.players[p].life > n + (state.players[p].isHuman ? 0 : 8); };
export function madPay312(state: GameState, p: PlayerId, o: CardObject): void { const n = wayOf(o).madness?.life ?? 0; if (n) { state.players[p].life -= n; vita32(state, p, n); log(state, `${state.players[p].name} paga ${n} punti vita.`, p); } }

// ————— domande —————

type AskFn = (a: { state: GameState; player: PlayerId; src: CardObject; picks: number[]; ids: number[]; x: Permanent | undefined; choice: Choice & { kind: 'opt' } }) => void;
const ASKS = new Map<string, AskFn>();
export const onAsk = (k: string, fn: AskFn): void => { ASKS.set(k, fn); };
export function ask312(state: GameState, p: PlayerId, src: CardObject, k: string, options: string[], o: { ids?: number[]; min?: number; max?: number; ai?: number[]; txt: string }): void {
  if (options.length) askOpt10(state, p, src, { why: `a312:${k}`, options, min: o.min ?? 1, max: o.max ?? 1, ai: o.ai ?? [0], ...(o.ids && { ids: o.ids }) }, o.txt);
}
defineEffect({ id: 'a312', resolve: () => true, pick: ({ state, player, choice, picks, ids, src }) => { if (src) ASKS.get(choice.why.slice(5))?.({ state, player, src, picks, ids: ids ?? [], x: findPerm(state, src.id), choice }); return true; } });

// ————— comodità —————

/** Una condizione scritta in inglese, letta alla prima volta. */
export const when = (t: string) => { let c: string | undefined; return (h: HC): boolean => { c ??= with31(() => cond18(t)); if (!c) throw new Error(`Condizione non capita: ${t}`); return gate9Open(h.s, h.me, c, h.w); }; };
export const howMany = (t: string) => (h: HC): number => { const c = with31(() => count29(t)); if (!c) throw new Error(`Numero non capito: ${t}`); return evalFor29(h.s, h.me, c, h.w.obj); };
export const zoneOf = (s: GameState, o: CardObject): string => { const p = s.players[o.owner]; return p.hand.includes(o) ? 'hand' : p.graveyard.includes(o) ? 'gy' : p.commandZone.includes(o) ? 'cmd' : s.players.some((q) => q.exile.includes(o)) ? 'exile' : p.library[0] === o ? 'lib' : 'other'; };
export const exw = (h: HC): CardObject[] => exiledWith25(h.s, h.w);

// ————— piccole regole chiamate da game.ts —————

/** Pramikon: si attacca solo l'avversario più vicino nella direzione scelta. */
export function dir312(state: GameState, p: PlayerId, defender: PlayerId): boolean {
  for (const [w] of live(state, 'dir')) {
    const d = w.x11?.dir312 as number | undefined;
    if (!d) continue;
    const n = state.players.length;
    for (let i = 1; i < n; i++) { const q = state.players[(p + d * i + n * i) % n]; if (q.lost) continue; if (q.id !== defender) return false; break; }
  }
  return true;
}
export const noUp312 = (state: GameState, x: Permanent): boolean => { for (const [w, h] of live(state, 'noUp')) if ((h.noUp as (h: HC, x: Permanent) => boolean)(hc(state, w), x)) return true; return false; };
export const umbra312 = (a: Permanent, x: Permanent): boolean => !scriptFor(a.obj.card).x11?.dog312 || a.controller === x.controller;
/** La prima carta del grimorio si può complottare al suo costo di mana (Fblthp). */
export function plotTop312(state: GameState, p: PlayerId): CardObject[] {
  const o = state.players[p].library[0];
  if (!o || isLand(o) || !any(state, 'plotTop', p)) return [];
  const cs = plotCost312(state, o);
  return cs && planPayment(state, p, parseCost(cs)) ? [o] : [];
}
export const plotCost312 = (state: GameState, o: CardObject): string => (state.players[o.owner].library[0] === o ? undefined : scriptFor(o.card).plot) ?? (o.card.faces?.[0]?.manaCost ?? o.card.manaCost).replace(/\{X\}/g, '');
/** Dissotterrare pagando energia. */
export function unEn312(state: GameState, p: PlayerId, o: CardObject, doPay = false): boolean {
  const n = Number(scriptFor(o.card).x11?.unEn312 ?? 0), q = state.players[p];
  if (doPay && n) { q.energy = (q.energy ?? 0) - n; log(state, `${q.name} paga ${n} energia.`, p); }
  return (q.energy ?? 0) >= n;
}

/** Scartata per un effetto: può andare in cima al grimorio. L'IA ci mette le carte utili; l'umano sceglie subito dopo. */
export function leng312(state: GameState, p: PlayerId, o: CardObject): boolean {
  const by = resolving30() ?? (st11(state).fx312 ? p : undefined);
  if (by === undefined || o.token || o.isToken) return false;
  const w = state.battlefield.find((x) => x.controller === p && !x.obj.faceDown && scriptX29(x.obj, 'leng312') && (JSON.parse(String(scriptX29(x.obj, 'leng312'))) as { opp: boolean }[]).some((r) => !r.opp || by !== p));
  if (!w) return false;
  if (!state.players[p].isHuman) { const ok = !isLand(o) || state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length < 4; if (ok) log(state, `${state.players[p].name} mette ${o.card.name} in cima al grimorio.`, p); return ok; }
  ask312(state, p, w.obj, 'leng', ['In cima al grimorio', 'Nel cimitero'], { ids: [o.id, o.id], txt: `${o.card.name}: dove va la carta scartata?` });
  return false;
}

/** Maximum Carnage: chi l'ha giocata, finché non torna il suo turno. */
export function carn312(state: GameState): PlayerId | undefined { const l = (st11(state).carn312 as { p: number; t: number }[] | undefined)?.filter((r) => state.turn === r.t || state.active !== r.p); return l?.at(-1)?.p; }
/** Ward {X} con X contata adesso. */
export function wardX312(state: GameState, x: Permanent): { n: number; life?: boolean } | undefined { for (const [w, h] of live(state, 'ward')) if (w === x) { const n = (h.ward as (h: HC) => number)(hc(state, w)); if (n > 0) return { n }; } return undefined; }
/** Dopo aver pagato un costo alternativo: il valore di mana di chi è tornato in mano (o è stato sacrificato). */
export function alted312(state: GameState, o: CardObject, before: Permanent[]): void { (o.x11 ??= {}).web312 = { mv: before.filter((x) => !state.battlefield.includes(x)).reduce((s, x) => s + cmcOf(x.obj), 0) } as never; }
const offers = (state: GameState, p: PlayerId, o: CardObject): Permanent[] => { const c = scriptFor(o.card).alt10?.cost20?.[0]; return c && scriptFor(o.card).x11?.offer312 ? state.battlefield.filter((x) => x.controller === p && permSpec18(x, c.spec ?? '')).sort((a, b) => permValue0(a) - permValue0(b)) : []; };
/** Offerta: il costo scende del costo di mana del permanente sacrificato, colori compresi. */
function offer312(state: GameState, o: CardObject, cost: ManaCost, ch: Record<string, unknown>): void {
  if (!ch.alt10 || !scriptFor(o.card).x11?.offer312) return;
  const xs = offers(state, o.owner, o), id = (ch.cost20 as number[][] | undefined)?.[0]?.[0];
  const v = xs.find((x) => x.obj.id === id) ?? cheapest(state, xs);
  if (!v || v.obj.token) return;
  const c = parseCost((v.obj.front ?? v.obj.card).faces?.[0]?.manaCost ?? (v.obj.front ?? v.obj.card).manaCost);
  let g = c.generic;
  for (const p of c.pips) { const i = cost.pips.findIndex((q) => q.some((y) => p.includes(y))); if (i >= 0) cost.pips.splice(i, 1); else g++; }
  cost.generic = Math.max(0, cost.generic - g);
}
export function castNo312(state: GameState, p: PlayerId, o: CardObject, ch: object, sorcery: boolean): string | undefined {
  if (sorcery) return undefined;
  if (hooksOf(o).some((h) => h.onlyKicked) && !(ch as { kicked?: boolean }).kicked && !isInstantSpeed(o)) return 'Con lampo solo usando il lavoro di squadra.';
  if ((ch as { alt10?: boolean }).alt10 || !scriptFor(o.card).x11?.offer312) return undefined;
  OFF = false;
  try { return isInstantSpeed(o) || flash9(state, p, o) ? undefined : "Fuori dal tuo turno si lancia solo con l'offerta."; } finally { OFF = true; }
}
let OFF = true;
export const imp312 = (state: GameState, x: { player: PlayerId }): boolean => !(x as { wiz312?: boolean }).wiz312 || state.battlefield.some((y) => y.controller === x.player && hasSubtype(y.obj, 'Wizard'));

/** Travolgere anche oltre i planeswalker: l'eccesso va a chi li controlla. */
export const overPw312 = (atk: Permanent, pw: Permanent, n: number, dt: boolean): number => (hooksOf(atk.obj).some((h) => h.overPw) && hasKw(atk.obj, 'trample') ? Math.max(0, n - (dt ? 1 : pw.loyalty ?? 0)) : 0);
export const rooms312 = (state: GameState, p: PlayerId): number => { let n = 0; for (const x of live(state, 'rooms', p)) { void x; n++; } return n; };
/** La prima moneta del turno di chi ha Edgar viene testa. */
export function coin312(state: GameState, p: PlayerId): boolean { const k = `coin312:${p}`; const first = st11(state)[k] !== state.turn; st11(state)[k] = state.turn; return first && any(state, 'coin', p); }
export const modular312 = (state: GameState, p: PlayerId): number => { let n = 0; for (const x of live(state, 'modular', p)) { void x; n++; } return n; };
/** Weftwalking: la prima magia di ogni giocatore nel suo turno è gratis. */
export const free312 = (state: GameState, o: CardObject): boolean => state.active === o.owner && !(state.castsThisTurn?.[o.owner] ?? 0) && any(state, 'freeFirst');
/** Carte in esilio che un permanente fa lanciare per una sua regola. */
export function exCast312(state: GameState, p: PlayerId): CardObject[] { const out: CardObject[] = []; for (const [w, h] of live(state, 'exCast', p)) { const c = hc(state, w); for (const q of state.players) for (const o of q.exile) if (!out.includes(o) && (h.exCast as (h: HC, o: CardObject) => boolean)(c, o)) out.push(o); } return out; }
export function gyCost312(state: GameState, p: PlayerId, o: CardObject, c: ManaCost): ManaCost { let n = 0; if (state.players[p].graveyard.includes(o) && isCreature(o)) for (const x of live(state, 'gyLess', p)) { void x; n++; } if (n) c = { ...c, generic: Math.max(0, c.generic - n) }; return MANA32.zone?.(state, p, o, c) ?? c; }
const GYT = /\btarget (?!player|opponent)(?:[^.]{0,80} )?cards?\b[^.]{0,70}\bgraveyards?\b/;
/** "Cards in graveyards can't be the targets": `opt` = anche i bersagli facoltativi ("up to one"), che allora restano vuoti. */
export function gyLock312(state: GameState, text: string | undefined, opt = false): boolean {
  if (!text || !GYT.test(text) || !any(state, 'gyLock')) return false;
  return opt || !/\b(?:up to|any number of)\b[^.]*\btarget\b|^•|—\s*•|\bchoose (?:one|two|up to)\b/i.test(text);
}
export function castable312(state: GameState, p: PlayerId, o: CardObject): boolean {
  if (locked312(state, o)) return false;
  if ((isType(o, 'Instant') || isType(o, 'Sorcery')) && gyLock312(state, o.card.faces?.[0]?.oracleText ?? o.card.oracleText)) return false;
  for (const [w, h] of live(state, 'cant')) if ((h.cant as (h: HC, p: PlayerId, o: CardObject) => boolean)(hc(state, w), p, o)) return false;
  return true;
}
/** Uscito di fase finché chi l'ha fatto uscire controlla la fonte. */
export const held312 = (state: GameState, x: Permanent): boolean => { const id = x.x11?.held312 as { id: number; p: number } | undefined; const w = id && findPerm(state, id.id); return !!w && w.controller === id!.p; };
export function untap312(state: GameState, p: PlayerId, out: Set<Permanent>): Set<Permanent> { for (const [w, h] of live(state, 'untap')) (h.untap as (h: HC, p: PlayerId, out: Set<Permanent>) => void)(hc(state, w), p, out); return out; }
export const bottom312 = (state: GameState, p: PlayerId): boolean => any(state, 'drawBottom', p);
/** Costo di un'attivata: mana di qualsiasi colore. */
export function act312(state: GameState, x: Permanent, ab: { text: string }, c: ManaCost): ManaCost { for (const h of hooksOf(x.obj)) if (h.anyMana) { const col = c.pips.filter((q) => q.every((y) => 'WUBRG'.includes(y))); return { generic: c.generic + col.length, pips: c.pips.filter((q) => !col.includes(q)) }; } for (const [w, h] of live(state, 'act')) (h.act as (h: HC, x: Permanent, ab: { text: string }, c: ManaCost) => void)(hc(state, w), x, ab, c); return c; }
const ATT = new Map<string, (state: GameState, p: PlayerId) => void>();
export const onAttack = (k: string, f: (state: GameState, p: PlayerId) => void): void => { ATT.set(k, f); };
export function attacked312(state: GameState, p: PlayerId): void { for (const f of ATT.values()) f(state, p); }
export const stationPow312 = (state: GameState, x: Permanent): number => (toughness(x) > power(x) && any(state, 'stTou', x.controller) ? toughness(x) : power(x));

// ————— Fondere in (splice) —————
/** `splice312`: su cosa ('Arcane' o 'is'), il costo di mana e quello che non è mana. */
interface Splice312 { on: string; mana?: string; cost?: Extra28 }
const spliceOf = (o: CardObject): Splice312 | undefined => { const s = scriptFor(o.card).x11?.splice312; return s ? (JSON.parse(String(s)) as Splice312[])[0] : undefined; };
function spliceable(state: GameState, p: PlayerId, spell: CardObject): CardObject[] {
  return state.players[p].hand.filter((o) => { const r = spliceOf(o); return !!r && o !== spell && (r.on === 'is' || hasSubtype(spell, 'Arcane')) && (!r.mana || !!planPayment(state, p, parseCost(r.mana))) && extrasOk28(state, p, o, r.cost ? [r.cost] : []); });
}
/** Appena lanciata una magia: quali carte in mano si rivelano per aggiungerne il testo. L'effetto aspetta in pila sotto la magia. */
export function splice312(state: GameState, p: PlayerId, spell: CardObject): void {
  if (!isType(spell, 'Instant') && !isType(spell, 'Sorcery')) return;
  const cs = spliceable(state, p, spell);
  if (cs.length) ask312(state, p, spell, 'splice', cs.map((o) => o.card.name), { ids: cs.map((o) => o.id), min: 0, max: cs.length, ai: cs.map((_o, i) => i), txt: 'quali carte rivelate fondi in questa magia (pagandone il costo)?' });
}
onAsk('splice', ({ state, player, src, picks, ids }) => {
  const it = state.stack.find((x) => x.kind === 'spell' && x.source.id === src.id);
  if (!it) return;
  for (const k of picks) {
    const o = state.players[player].hand.find((c) => c.id === ids[k]);
    const r = o && spliceable(state, player, src).includes(o) ? spliceOf(o) : undefined;
    if (!o || !r) continue;
    if (r.mana) pay(state, player, planPayment(state, player, parseCost(r.mana))!);
    if (r.cost) payExtras28(state, player, o, [r.cost]);
    const s = scriptFor(o.card);
    (((src.x11 ??= {}).spliced312 as unknown as string[] | undefined) ?? (src.x11.spliced312 = [] as never) as unknown as string[]).push(o.card.name);
    log(state, `${state.players[player].name} fonde ${o.card.name} in ${src.card.name}.`, player);
    state.stack.splice(state.stack.indexOf(it), 0, { id: state.nextId++, kind: 'trigger', source: o, controller: player, effects: structuredClone(s.spellEffects), text: `${o.card.name} (fusa in ${src.card.name}): ${o.card.oracleText.split('\n')[0]}`, splice312: it.id } as never);
  }
});
/** Un innesco del registro del turno con la testa scritta a mano. */
export function headTrig(script: CardScript, line: string, key: string, h: K28 & { ok?: (h: HeadCtx) => boolean }, parts: Part[]): boolean {
  const { ok, ...k } = h;
  if (ok) headOk30(key, ok);
  return trig(script, line, 'log28', key, parts, { filter: { whose: 'any', k28: { ...k, ...(ok && { x29: { ...k.x29, t30: key } }) } } });
}
/** Terre in più per ogni giocatore. */
export const lands1312 = (state: GameState): number => { let n = 0; for (const x of live(state, 'landAll')) { void x; n++; } return n; };
export function maxHand312(state: GameState, p: PlayerId): number | undefined { let n: number | undefined; for (const [w, h] of live(state, 'maxHand', p)) n = (h.maxHand as (h: HC) => number)(hc(state, w)); return n; }
/** Abilità "una volta sola" che si possono usare ancora (Elvish Refueler, Wonder Man). */
export function again312(state: GameState, x: Permanent, ab: { text: string; powerUp17?: boolean }, i: number): boolean {
  const n = (x.x11?.exhN312 as Record<number, number> | undefined)?.[i] ?? 1;
  if (ab.powerUp17) { let k = 0; for (const z of live(state, 'powerUp', x.controller)) { void z; k++; } return n <= k; }
  return /^Exhaust\b/.test(ab.text) && state.active === x.controller && any(state, 'refuel', x.controller) && st11(state)[`exh312:${x.controller}`] !== state.turn;
}
export function used312(state: GameState, x: Permanent, ab: { text: string; powerUp17?: boolean; exhaust17?: boolean }, i: number): void {
  if (!ab.exhaust17) return;
  const b = (x.x11 ??= {}); const m = (b.exhN312 ??= {} as never) as unknown as Record<number, number>;
  m[i] = (m[i] ?? 0) + 1;
  if (ab.powerUp17) st11(state)[`pwr312:${x.controller}`] = state.turn; else if (/^Exhaust\b/.test(ab.text)) st11(state)[`exh312:${x.controller}`] = state.turn;
}
/** Il costo per girare a faccia in su, con gli sconti della carta. */
export function upCost312(state: GameState, x: Permanent, c: ManaCost): ManaCost { const f = scriptFor(x.obj.card).x11?.upLess312; if (!f) return c; const n = state.players[x.controller].graveyard.filter((o) => isType(o, 'Instant') || isType(o, 'Sorcery')).length; return { ...c, generic: Math.max(0, c.generic - n) }; }
export const posPow312 = (x: Permanent): boolean => hooksOf(x.obj).some((h) => h.posPow);
/** Portabandiera: chi sceglie bersagli per una magia o un'abilità attivata deve prenderne uno, se può. */
export function flag312(state: GameState, p: PlayerId, source: CardObject | undefined, r: TargetRef[]): TargetRef[] {
  if (source && isType(source, 'Aura') && any(state, 'noEnch')) r = r.filter((t) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return !x || ![...live(state, 'noEnch')].some(([w, h]) => (h.noEnch as (h: HC, x: Permanent) => boolean)(hc(state, w), x)); });
  if (!any(state, 'flag')) return r;
  let on = false;
  for (const [w] of live(state, 'flag')) if (w.controller !== p) on = true;
  const top = state.stack[state.stack.length - 1];
  // Mentre l'oggetto si risolve i bersagli sono già scelti.
  if (!on || (top?.kind === 'trigger' && top.source.id === source?.id) || (source && adesso31()?.source.id === source.id)) return r;
  const f = r.filter((t) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return !!x && hasSubtype(x.obj, 'Flagbearer'); });
  return f.length ? f : r;
}
export function noBlock312(state: GameState, blocker: Permanent, atk: Permanent): boolean {
  for (const [w, h] of live(state, 'noBlock')) if ((h.noBlock as (h: HC, b: Permanent, a: Permanent) => boolean)(hc(state, w), blocker, atk)) return true;
  return false;
}
export const basics312 = (o: CardObject): boolean => !!scriptFor(o.card).x11?.basics312;
/** Solo mana prodotto da terre base: le altre fonti restano nascoste mentre si calcola il pagamento. */
export function basicOnly312<T>(state: GameState, p: PlayerId, f: () => T): T {
  const hid = state.battlefield.filter((x) => x.controller === p && !x.tapped && !(isLand(x.obj) && isType(x.obj, 'Basic')));
  for (const x of hid) x.tapped = true;
  try { return f(); } finally { for (const x of hid) x.tapped = false; }
}
export const echo312 = (state: GameState, p: PlayerId): string | undefined => (any(state, 'echo0', p) ? '{0}' : undefined);
export function noSteal312(state: GameState, x: Permanent): boolean { for (const [w, h] of live(state, 'noSteal')) if ((h.noSteal as (h: HC, x: Permanent) => boolean)(hc(state, w), x)) return true; return false; }
/** Firestorm Phoenix: torna in mano invece di morire, e resta bloccata fino al prossimo turno di chi la possiede. */
export function toHand312(state: GameState, x: Permanent): boolean {
  if (!hooksOf(x.obj).some((h) => h.toHand)) return false;
  const s = st11(state); s.lock312 = [...((s.lock312 as object[] | undefined) ?? []), { id: x.obj.id, p: x.obj.owner, t: state.turn }] as never;
  return true;
}
export const locked312 = (state: GameState, o: CardObject): boolean => ((st11(state).lock312 as { id: number; p: number; t: number }[] | undefined) ?? []).some((l) => l.id === o.id && (state.turn === l.t || state.active !== l.p) && state.players[l.p].hand.includes(o));
/** "If you would learn, you may instead return ~ from your graveyard to the battlefield". `true` = già fatto (o chiesto). */
export function learn312(state: GameState, p: PlayerId): boolean {
  const o = state.players[p].graveyard.find((c) => scriptFor(c.card).x11?.learnGy312);
  if (!o) return false;
  if (state.players[p].isHuman) { ask312(state, p, o, 'learn', ['Rimetti la Fenice sul campo', 'Impara'], { txt: `${o.card.name}: invece di imparare?` }); return true; }
  ctx(state, p, o).bf(o, p);
  return true;
}
onAsk('learn', ({ state, player, src, picks }) => { const c = ctx(state, player, src); if (picks[0] === 0) c.bf(state.players[player].graveyard.find((o) => o.id === src.id), player); else { const sv = state.players[player].graveyard; const i = sv.findIndex((o) => o.id === src.id); const [o] = i >= 0 ? sv.splice(i, 1) : []; c.do('Learn'); if (o) sv.splice(i, 0, o); } });
