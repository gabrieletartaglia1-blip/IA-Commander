/**
 * Dadi: "Roll a d20. <effetto> equal to the result" (i Draghi Antichi). La frase è riconosciuta in abilities.ts,
 * che mette negli effetti interni X al posto del risultato.
 */
import { die31 } from './w31-statics1-lib.ts';
import { type Effect, withX } from '../abilities.ts';
import { fireTriggers, log, resolveEffects, rng, saveRng } from '../game.ts';
import { note } from './turn-log.ts';
import { defineEffect } from './registry.ts';
import { rollAdv30 } from './w30-statics-more.ts';

defineEffect<{ n?: number; inner?: Effect[] }>({
  id: 'rollX26',
  resolve: ({ state, player, source, e, item }) => {
    const r = rng(state);
    let v = 1 + Math.floor(r.next() * (e.n ?? 20));
    for (let i = rollAdv30(state, player); i > 0; i--) v = Math.max(v, 1 + Math.floor(r.next() * (e.n ?? 20)));
    saveRng(state, r);
    log(state, `${state.players[player].name} tira un d${e.n ?? 20}: ${v}.`, player);
    fireTriggers(state, 'roll22', state.battlefield.filter((x) => x.controller === player));
    v = die31(state, player, v, e.n ?? 20);
    note(state, { e: 'roll', p: player, n: v, f: String(e.n ?? 20) });
    resolveEffects(state, player, source, withX(e.inner ?? [], v), [], item);
    return true;
  },
});
