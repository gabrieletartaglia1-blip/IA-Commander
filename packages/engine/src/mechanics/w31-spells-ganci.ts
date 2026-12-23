/** Ondata 31, spells: i ganci chiamati da game.ts (costi, sconti, obblighi di attacco). Non dipende dai programmi, che si registrano da w31-spells-costi.ts. */
import { vita32 } from './registry.ts';
import { scriptFor } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { altCast, bag, cmcOf, findPerm, isCreature, isType, log, nm, refreshAttachments, resolveEffects, st11 } from '../game.ts';
import { takeControl } from './control.ts';
import { loseLife } from './life.ts';
import { parseCost } from '../mana.ts';
import type { ManaCost } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';

/** `add`: costo aggiuntivo; `lampo`: da pagare se lanciata come un istantaneo; `alt`: al posto del costo di mana; `fb`: costo di flashback; `modi`: per ogni modo oltre il primo. */
export type Come31 = 'add' | 'lampo' | { alt: string; cond?: string } | { fb: string } | { fo: string } | 'modi';
export type Ok31 = (state: GameState, player: PlayerId, obj: CardObject, n: number) => boolean;
export interface Costo31 { re: RegExp; come: Come31; ok: Ok31; eff: () => Effect[] }
export const COSTI31 = new Map<string, Costo31[]>();
export type Sconto31 = (state: GameState, obj: CardObject, fb: boolean, targets: TargetRef[] | undefined) => string | number;
/** Cose da annotare quando la magia è lanciata ("as you cast ~"). */
export const LANCIO31 = new Map<string, (state: GameState, player: PlayerId, obj: CardObject) => void>();
export const SCONTI31 = new Map<string, Sconto31>();

const flash = (s: string | undefined) => !!s && !/\{X\}/.test(s);
export function lampoCosto31(state: GameState, player: PlayerId, obj: CardObject): boolean {
  return (COSTI31.get(obj.card.name) ?? []).some((c) => c.come === 'lampo' && c.ok(state, player, obj, 0));
}
export interface Scelte31 { alt10?: boolean; x?: number; mode?: number }
function attivi(obj: CardObject, ch: Scelte31, fb: boolean): Costo31[] {
  const k = scriptFor(obj.card).x11?.costo31;
  if (k === undefined) return [];
  const l = COSTI31.get(obj.card.name) ?? COSTI31.get(obj.card.faces?.[0]?.name ?? '') ?? [];
  return String(k).split(',').map((i) => l[Number(i)]).filter((c) => c && (c.come === 'add' || c.come === 'modi' || (c.come === 'lampo' ? !!obj.x11?.lampoc31 : 'fo' in c.come ? !!obj.x11?.fore30 : 'fb' in c.come ? fb : !!ch.alt10 && !fb)));
}
const quanti = (obj: CardObject, ch: Scelte31): number => (ch.mode === undefined ? 0 : (scriptFor(obj.card).modeChoices?.[ch.mode]?.length ?? 1) - 1);
export function costi31Ok(state: GameState, player: PlayerId, obj: CardObject, ch: Scelte31): boolean {
  const f = scriptFor(obj.card);
  if (!f.x11 && obj.x11?.vita31 === undefined) return true;
  f.x11 ??= {};
  const fb = altCast(state, obj) === 'flashback';
  // Lanciata con un flashback senza {X}: la X del costo di mana è 0.
  if (fb && f.x11.xfb31 && flash(f.flashback) && (ch.x ?? 0) > 0) return false;
  if (obj.x11?.vita31 === state.turn && state.players[obj.owner].exile.includes(obj) && ((ch.x ?? 0) > 0 || state.players[player].life < cmcOf(obj))) return false;
  if (f.x11.costo31 === undefined) return true;
  return attivi(obj, ch, fb).every((c) => c.come === 'lampo' || c.ok(state, player, obj, c.come === 'modi' ? quanti(obj, ch) : 0));
}
/** Esegue i passi dei costi, appena la magia è in pila. */
export function costi31(state: GameState, player: PlayerId, obj: CardObject, ch: Scelte31, fb: boolean): void {
  if (obj.x11?.pg31) delete obj.x11.pg31;
  LANCIO31.get(obj.card.name)?.(state, player, obj);
  if (obj.x11?.vita31 !== undefined) {
    if (obj.x11.vita31 === state.turn && cmcOf(obj) > 0) { loseLife(state, player, cmcOf(obj)); vita32(state, player, cmcOf(obj)); log(state, `${state.players[player].name} paga ${cmcOf(obj)} punti vita per ${obj.card.name}.`, player); }
    delete obj.x11.vita31;
  }
  if (scriptFor(obj.card).x11?.costo31 === undefined) return;
  // Lanciata fuori dai tempi di una stregoneria: vale il costo del lampo.
  bag(obj).lampoc31 = !(state.active === player && (state.step === 'main1' || state.step === 'main2') && state.stack[0]?.source === obj);
  for (const c of attivi(obj, ch, fb)) {
    bag(obj).nmodi31 = quanti(obj, ch);
    resolveEffects(state, player, obj, structuredClone(c.eff()), []);
  }
}
export function costoMana31(state: GameState, obj: CardObject, cost: ManaCost, fb: boolean, targets: TargetRef[] | undefined): void {
  if (obj.x11?.vita31 === state.turn && state.players[obj.owner].exile.includes(obj)) { cost.generic = 0; cost.pips = []; return; }
  const t = (state.x11?.tassa31 as Record<number, number> | undefined)?.[obj.id];
  if (t && state.players[obj.owner].exile.includes(obj)) cost.generic += t;
  for (const y of targets ?? []) { const it = y?.kind === 'stack' ? state.stack.find((q) => q.id === y.id) : undefined; if (it?.kind === 'spell' && it.source !== obj) cost.generic += Number(scriptFor(it.source.card).x11?.torcia31 ?? 0); }
  const k = scriptFor(obj.card).x11?.sconto31;
  const d = k ? SCONTI31.get(String(k))?.(state, obj, fb, targets) : undefined;
  if (!d) return;
  if (typeof d === 'number') { cost.generic = Math.max(0, cost.generic - d); return; }
  const c = parseCost(d);
  cost.generic = Math.max(0, cost.generic - c.generic);
  for (const pip of c.pips) { const i = cost.pips.findIndex((q) => q.includes(pip[0])); if (i >= 0) cost.pips.splice(i, 1); }
}

// ————— Attacchi e blocchi —————
/** Pedine che devono attaccare un certo avversario; creature con un segnalino dovere. */
export function attacca31Ok(state: GameState, a: Permanent, d: PlayerId): boolean {
  const s = st11(state);
  const dov = s.dovere31 as { id: number; me: PlayerId }[] | undefined;
  if (dov?.some((x) => x.id === a.obj.id && x.me === d && (a.named?.duty ?? 0) > 0)) return false;
  const l = (s.attacca31 as { id: number; p: PlayerId; t: number }[] | undefined)?.filter((x) => x.t === state.turn && x.id === a.obj.id);
  return !l?.length || l.some((x) => x.p === d) || l.every((x) => state.players[x.p].lost);
}
export function bloccaNo31(state: GameState, b: Permanent, a: Permanent): boolean {
  return !!(st11(state).dovere31 as { id: number; me: PlayerId }[] | undefined)?.some((x) => x.id === b.obj.id && x.me === a.controller && (b.named?.duty ?? 0) > 0);
}

// ————— Chi entra —————
/** Un nuovo controllore, un permanente finto (non è entrato) oppure niente. */
export function entra31(state: GameState, obj: CardObject, controller: PlayerId, res?: number): PlayerId | Permanent | undefined {
  // "The next time one or more …": vale per tutto quello che entra nella stessa risoluzione.
  type N = { t: number; k: string; p?: PlayerId; r?: number; c?: CardObject['card'] };
  const cop = (state.x11?.noentra31 as N[] | undefined)?.find((x) => x.t === state.turn && x.k === 'copia' && (x.r === undefined || x.r === (res ?? 0)));
  if (cop?.c && (isCreature(obj) || isType(obj, 'Planeswalker'))) {
    cop.r = res ?? 0;
    obj.orig10 ??= obj.card;
    obj.card = cop.c;
    if (obj.token) { obj.token = undefined; obj.isToken = true; }
    log(state, `Entra come copia di ${cop.c.name}.`, controller);
  }
  const piu = (state.x11?.noentra31 as N[] | undefined)?.find((x) => x.t === state.turn && x.k === 'piu' && x.p === controller && (x.r === undefined || x.r === (res ?? 0)));
  if (piu && isCreature(obj) && isType(obj, 'Enchantment')) { bag(obj).piu30 = 2; piu.r = res ?? 0; }
  const l = (state.x11?.noentra31 as { t: number; k: string; p?: PlayerId }[] | undefined)?.filter((x) => x.t === state.turn);
  if (!l?.length || !(obj.token || isCreature(obj))) return undefined;
  if (obj.x11?.castT30 !== state.turn && l.some((x) => x.k === 'nolanciata')) {
    if (!obj.token && !obj.isToken) state.players[obj.owner].exile.push(obj);
    log(state, `${nm(state, obj)} va in esilio invece di entrare.`, controller);
    return { obj, controller, tapped: false, enteredTurn: state.turn, damage: 0, deathtouched: false } as Permanent;
  }
  const r = [...l].reverse().find((x) => x.k === 'ruba' && x.p !== undefined && x.p !== controller && !state.players[x.p].lost);
  if (r) log(state, `${nm(state, obj)} entra sotto il controllo di ${state.players[r.p!].name}.`, r.p!);
  return r?.p;
}
/** Fine del turno (`state.active` è ancora chi lo ha giocato). */
export function pulizia31(state: GameState): void {
  const s = state.x11;
  if (!s) return;
  if (s.pulizia31) {
    for (const { id, n } of s.pulizia31 as { id: number; n: number }[]) { const y = findPerm(state, id); if (y) y.counters = (y.counters ?? 0) - Math.min(n, Math.max(0, y.counters ?? 0)); }
    delete s.pulizia31;
    refreshAttachments(state);
  }
  if (s.stacca31) {
    for (const { id } of s.stacca31 as { id: number }[]) { const y = findPerm(state, id); if (y) y.attachedTo = undefined; }
    delete s.stacca31;
    refreshAttachments(state);
  }
  if (s.ridai31) {
    const l = s.ridai31 as { id: number; me: PlayerId; a: PlayerId; t: number }[];
    const ora = l.filter((x) => state.turn > x.t && state.active === x.me);
    for (const x of ora) { const y = findPerm(state, x.id); if (y && y.controller === x.me && !state.players[x.a].lost) takeControl(state, x.a, y); }
    s.ridai31 = l.filter((x) => !ora.includes(x));
  }
}
