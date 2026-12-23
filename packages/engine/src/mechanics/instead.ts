/**
 * "A. If C, B instead": al momento di risolvere vale A oppure B, sullo stesso bersaglio.
 * La frase si legge in `parseInstead28` (abilities.ts); `inner` tiene i due rami.
 */
import type { Effect } from '../abilities.ts';
import {
  bag, effectNeedsTarget28, findPerm, gate9Open, log, newTokens28, nm, refreshAttachments, removePermanent, resolveEffects, st11,
} from '../game.ts';
import type { GameState, PlayerId } from '../types.ts';
import { takeControl } from './control.ts';
import { defineEffect } from './registry.ts';
import { note } from './turn-log.ts';

defineEffect({
  id: 'alt28',
  resolve: ({ state, player, source, e, target, item }) => {
    const [a, b] = (e.inner ?? []) as { inner?: Effect[] }[];
    const c = String(e.s);
    const yes = c === 'kick28' ? !!source.kicked : gate9Open(state, player, c, findPerm(state, source.id) ?? { obj: source, controller: player });
    const branch = (yes ? b : a)?.inner ?? [];
    resolveEffects(state, player, source, branch, target && branch.some(effectNeedsTarget28) ? [target] : [], item);
    return true;
  },
});

/** Scambiare il controllo: il primo bersaglio si ricorda, il secondo fa lo scambio. */
defineEffect({
  id: 'swapA28',
  resolve: ({ source, target, e }) => {
    bag(source).swap28 = e.s === 'self' ? source.id : target?.kind === 'perm' ? target.id : undefined;
    return true;
  },
});
defineEffect({
  id: 'swapB28',
  resolve: ({ state, player, source, target }) => {
    const x = findPerm(state, Number(bag(source).swap28 ?? -1));
    const y = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x || !y || x === y || x.controller === y.controller) return true;
    const [p, q] = [x.controller, y.controller];
    takeControl(state, q as PlayerId, x);
    takeControl(state, p as PlayerId, y);
    log(state, `${nm(state, x.obj)} e ${nm(state, y.obj)} cambiano controllore.`, player);
    refreshAttachments(state);
    return true;
  },
});

/** Airbend: si esilia; finché resta in esilio il proprietario può lanciarla per {2}. */
defineEffect({
  id: 'airbend28',
  resolve: ({ state, player, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (x) { airbend(state, player, x.obj.id); note(state, { e: 'bend32', p: player, f: 'aria' }); }
    return true;
  },
});
export function airbend(state: GameState, player: PlayerId, id: number) {
  const x = findPerm(state, id);
  if (!x) return;
  const o = x.obj;
  log(state, `${nm(state, o)} viene esiliata: il proprietario può lanciarla per {2}.`, player);
  removePermanent(state, x, 'exile');
  if (!o.token && !o.isToken && state.players[o.owner].exile.includes(o)) (state.impulse10 ??= []).push({ player: o.owner, obj: o.id, turn: state.turn, src23: -1, ab28: true });
}

/** "Damage can't be prevented this turn." */
defineEffect({
  id: 'noPrev28',
  resolve: ({ state, player }) => {
    st11(state).noPrev28 = state.turn;
    log(state, 'In questo turno il danno non può essere prevenuto.', player);
    return true;
  },
});

/** "The next spell you cast this turn has convoke". */
defineEffect({
  id: 'nextHas28',
  resolve: ({ state, player, e }) => {
    ((st11(state).nextHas28 ??= []) as object[]).push({ p: player, t: state.turn, kw: String(e.s) });
    log(state, `La prossima magia di ${state.players[player].name} in questo turno ha ${e.s}.`, player);
    return true;
  },
});

/** "Create a 0/0 token. Put X +1/+1 counters on it, where X is …": i segnalini vanno sulle pedine appena create. */
defineEffect({
  id: 'tokCtr28',
  resolve: ({ state, player, e, item }) => {
    for (const x of newTokens28(state)) resolveEffects(state, player, x.obj, (e.inner ?? []) as Effect[], [], item);
    return true;
  },
});
