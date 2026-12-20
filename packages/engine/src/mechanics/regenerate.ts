/**
 * Rigenerazione da effetti: dare uno scudo di rigenerazione e vietarla ("can't be regenerated").
 *
 * Usare lo scudo quando il permanente verrebbe distrutto resta in game.ts (`regenerate`).
 */
import type { PermanentFilter } from '../abilities.ts';
import { filterFrom } from '../abilities.ts';
import { bag, findPerm, host16, itPerm16, log, nm, st11 } from '../game.ts';
import type { GameState, Permanent, PlayerId } from '../types.ts';
import { c9, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/** Uno scudo di rigenerazione in più su `x`. */
export function addRegenShield(state: GameState, x: Permanent, player: PlayerId) {
  x.regen = (x.regen ?? 0) + 1;
  log(state, `${nm(state, x.obj)} ottiene uno scudo di rigenerazione.`, player);
}

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^Regenerate target (.+)$/.exec(s))) {
    const f = filterFrom(m[1]);
    if (f) return [c9('regen16', { target: f as PermanentFilter })];
  }
  if (/^Regenerate (?:enchanted|equipped) creature$/.test(s)) return [c9('regenAtt16')];
  if (/^Regenerate (?:it|that creature)$/.test(s)) return [c9('regenSame16')];
  if ((m = /^(Target creature|Creatures) can't be regenerated this turn$/.exec(s))) return [noRegeneration.make({ all: m[1] === 'Creatures' })];
  return undefined;
});

/** "Regenerate target …". */
defineEffect({
  id: 'regen16',
  resolve: ({ state, player, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (x) addRegenShield(state, x, player);
    return true;
  },
});

/** "Regenerate enchanted/equipped creature". */
defineEffect({
  id: 'regenAtt16',
  resolve: ({ state, player, source }) => {
    const x = host16(state, source);
    if (x) addRegenShield(state, x, player);
    return true;
  },
});

/** "Regenerate it / that creature". */
defineEffect({
  id: 'regenSame16',
  resolve: ({ state, player, source, item }) => {
    const x = itPerm16(state, source, item);
    if (x) addRegenShield(state, x, player);
    return true;
  },
});

/** "Target creature / Creatures can't be regenerated this turn". */
export const noRegeneration = defineTypedEffect<{ all: boolean }>({
  id: 'noRegen19',
  encode: (p) => (p.all ? { s: 'all' } : { target: 'creature' }),
  decode: (e) => ({ all: e.s === 'all' }),
  resolve: ({ state, p, target }) => {
    if (p.all) st11(state).noRegen19 = state.turn;
    else if (target?.kind === 'perm') {
      const x = findPerm(state, target.id);
      if (x) bag(x).noRegen19 = state.turn;
    }
    return true;
  },
});
