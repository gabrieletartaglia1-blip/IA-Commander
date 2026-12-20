/**
 * Provocare (goad): la creatura deve attaccare ogni combattimento, se può, un giocatore diverso
 * da chi l'ha provocata, fino al prossimo turno di chi l'ha provocata.
 *
 * Il segno sta in `bag(perm).goad = { by, turn, src23? }`; attacchi e blocchi lo leggono in game.ts.
 */
import { bag, findPerm, isCreature, log, nm, subj17 } from '../game.ts';
import type { PermanentFilter } from '../abilities.ts';
import { filterFrom } from '../abilities.ts';
import type { GameState, Permanent, PlayerId } from '../types.ts';
import { c9, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/**
 * Provoca `x` da parte di `by` (-1 = nessun giocatore). `whileSrc`: resta provocata finché quel
 * permanente resta sul campo; `noBlock`: in più non può bloccare.
 */
export function goad(state: GameState, x: Permanent, by: PlayerId | -1, opts: { whileSrc?: number; noBlock?: boolean } = {}) {
  bag(x).goad = opts.whileSrc !== undefined ? { by, turn: 1e9, src23: opts.whileSrc } : { by, turn: state.turn };
  if (opts.noBlock) bag(x).noBlk23 = { by, turn: state.turn };
}

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^Goad target (.+)$/.exec(s))) {
    const f = filterFrom(m[1]);
    if (f) return [c9('goad17', { target: f as PermanentFilter })];
  }
  if (/^As long as ~ remains on the battlefield, (?:that creature|it) is (?:also )?goaded$/.test(s)) return [goadSubject.make({ it: false, whileSourceStays: true })];
  return undefined;
});

/** Provoca tutte le creature che non controlli (m: 1 = e non possono bloccare). */
defineTypedEffect<{ andCantBlock: boolean }>({
  id: 'goadAll11',
  encode: (p) => (p.andCantBlock ? { m: 1 } : {}),
  decode: (e) => ({ andCantBlock: e.m === 1 }),
  resolve: ({ state, player, p }) => {
    for (const x of state.battlefield.filter((c) => c.controller !== player && isCreature(c.obj))) goad(state, x, player, { noBlock: p.andCantBlock });
    log(state, `${state.players[player].name} provoca tutte le creature che non controlla.`, player);
    return true;
  },
});

/** "Goad target …". */
defineEffect({
  id: 'goad17',
  resolve: ({ state, player, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (x) {
      goad(state, x, player);
      log(state, `${nm(state, x.obj)} è provocata.`, player);
    }
    return true;
  },
});

/** "Goad that creature / it" (it: "it" invece di "that creature"; whileSourceStays: finché ~ resta sul campo). */
export const goadSubject = defineTypedEffect<{ it: boolean; whileSourceStays?: boolean }>({
  id: 'goadS22',
  encode: (p) => ({ m: p.it ? 1 : 0, ...(p.whileSourceStays && { n: 1 }) }),
  decode: (e) => ({ it: e.m === 1, whileSourceStays: e.n === 1 }),
  resolve: ({ state, player, source, p, item }) => {
    const x = subj17(state, source, item, p.it);
    if (x && x.controller !== player) {
      goad(state, x, player, p.whileSourceStays ? { whileSrc: source.id } : {});
      log(state, `${nm(state, x.obj)} è provocata.`, player);
    }
    return true;
  },
});
