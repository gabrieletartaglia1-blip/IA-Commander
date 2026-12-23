/**
 * Regole statiche su gruppi: chi non può attaccare o bloccare, colori cambiati, abilità perse da chi
 * è incantato, danno che non si può prevenire. Le righe si leggono in `fallback28` (abilities.ts).
 */
import { type Color, COLORS } from '@iac/cards';
import { type Keyword, scriptFor } from '../abilities.ts';
import { bag, castSpec16, findPerm, permSpec18, st11, x11Perms } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';

import { noPrev30 } from './w30-statics-cast.ts';

const CACHE = new Map<string, unknown[]>();
export function rules28<T>(x: Permanent, key: string): T[] {
  const s = scriptFor(x.obj.card).x11?.[key];
  if (!s) return [];
  let v = CACHE.get(String(s));
  if (!v) CACHE.set(String(s), (v = JSON.parse(String(s)) as unknown[]));
  return v as T[];
}

interface Rst {
  sp: string;
  who: 'any' | 'you' | 'opp';
  act: string;
  /** Solo chi attacca il controllore della regola. */
  me?: boolean;
  /** Solo le creature del colore o del tipo scelto. */
  ch?: 'color' | 'type';
}

/** "Black creatures can't block", "Creatures without flying can't attack you". */
export function restricted28(state: GameState, x: Permanent, act: 'attack' | 'block', defender?: PlayerId): boolean {
  return x11Perms(state, 'rst28').some((w) => rules28<Rst>(w, 'rst28').some((r) => {
    if (!r.act.includes(act)) return false;
    if (r.me ? act === 'attack' && defender !== w.controller : false) return false;
    if (r.me && act === 'block') return false;
    if (r.who === 'you' ? x.controller !== w.controller : r.who === 'opp' ? x.controller === w.controller : false) return false;
    if (r.ch === 'color' && !(w.chosenColor && colorsIn(x.obj).includes(w.chosenColor as Color))) return false;
    if (r.ch === 'type' && !(w.chosenType && castSpec16(x.obj, w.chosenType))) return false;
    return permSpec18(x, r.sp);
  }));
}
const colorsIn = (o: CardObject): Color[] => (o.x11?.colS28 !== undefined ? ([...String(o.x11.colS28)] as Color[]) : (o.token?.colors ?? o.card.colors));

/** Il danno (di questa fonte, da combattimento o no) non si può prevenire. */
export function noPrevent28(state: GameState, source: CardObject, combat: boolean): boolean {
  if (st11(state).noPrev28 === state.turn) return true;
  if (noPrev30(state, source, combat)) return true;
  return x11Perms(state, 'noPrev28').some((w) => {
    const k = scriptFor(w.obj.card).x11!.noPrev28;
    return k === 'all' || (k === 'combat' && combat) || (k === 'self' && w.obj.id === source.id);
  });
}

/** Colori fissati da permanenti in gioco ("Enchanted creature is black", "All Slivers are colorless"). */
export function staticColors28(state: GameState) {
  const src = x11Perms(state, 'col28');
  for (const x of state.battlefield) if (x.obj.x11?.colS28 !== undefined) delete x.obj.x11.colS28;
  for (const w of src) {
    for (const r of rules28<{ g: 'self' | 'host' | 'group'; who?: string; sp?: string; c: string; add?: boolean }>(w, 'col28')) {
      const cs = r.c === 'chosen' ? String(w.chosenColor ?? '') : r.c === 'all' ? COLORS.join('') : r.c;
      if (r.c === 'chosen' && !cs) continue;
      const xs = r.g === 'self' ? [w] : r.g === 'host' ? [w.attachedTo !== undefined ? findPerm(state, w.attachedTo) : undefined] : state.battlefield.filter((x) => (r.who === 'you' ? x.controller === w.controller : r.who === 'opp' ? x.controller !== w.controller : true) && (!r.sp || permSpec18(x, r.sp)));
      for (const x of xs) if (x) bag(x.obj).colS28 = r.add ? [...new Set([...colorsIn(x.obj), ...cs])].join('') : cs;
    }
  }
}

/** Le abilità che la creatura incantata o equipaggiata perde. */
export function hostLoses28(state: GameState, lose: (id: number, ks: Keyword[]) => void) {
  for (const w of x11Perms(state, 'lose28')) if (w.attachedTo !== undefined) lose(w.attachedTo, String(scriptFor(w.obj.card).x11!.lose28).split(',') as Keyword[]);
}

/** Una magia ha un'abilità concessa da un permanente ("Creature spells you cast have convoke"). */
export function spellHas28(state: GameState, player: PlayerId, obj: CardObject, kw: string): boolean {
  if (((st11(state).nextHas28 ?? []) as { p: PlayerId; t: number; kw: string }[]).some((x) => x.p === player && x.t === state.turn && x.kw === kw)) return true;
  return x11Perms(state, 'has28', player).some((w) => rules28<{ sp: string; kw: string; ex?: boolean }>(w, 'has28').some((r) => r.kw === kw && (!r.sp || castSpec16(obj, r.sp)) && (!r.ex || state.players.some((q) => q.exile.includes(obj)))));
}
