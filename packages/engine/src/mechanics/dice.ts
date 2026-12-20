/**
 * Dadi: "Roll a d20. <effetto> equal to the result" (i Draghi Antichi). La frase è riconosciuta in abilities.ts,
 * che mette negli effetti interni X al posto del risultato.
 */
import { type Effect, withX } from '../abilities.ts';
import { fireTriggers, log, resolveEffects, rng, saveRng } from '../game.ts';
import { defineEffect } from './registry.ts';

defineEffect<{ n?: number; inner?: Effect[] }>({
  id: 'rollX26',
  resolve: ({ state, player, source, e, item }) => {
    const r = rng(state);
    const v = 1 + Math.floor(r.next() * (e.n ?? 20));
    saveRng(state, r);
    log(state, `${state.players[player].name} tira un d${e.n ?? 20}: ${v}.`, player);
    fireTriggers(state, 'roll22', state.battlefield.filter((x) => x.controller === player));
    resolveEffects(state, player, source, withX(e.inner ?? [], v), [], item);
    return true;
  },
});
