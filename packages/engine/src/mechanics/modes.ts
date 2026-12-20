/**
 * Modi scelti a caso: "choose one at random. If you discarded a card this turn, you choose one instead" (Typhoid Mary).
 */
import { askOpt10, bag, gate9Open, log, resolveEffects, rng } from '../game.ts';
import type { Effect } from '../abilities.ts';
import { defineEffect } from './registry.ts';

/** I modi sono in `inner`, ognuno come { kind: 'c9', id: 'm24', inner: [...] }; `s` è la condizione per scegliere invece che tirare a caso. */
defineEffect<{ s?: string }>({
  id: 'rndMode24',
  resolve: ({ state, player, source, e, item }) => {
    const modes = (e.inner ?? []).map((m) => ((m as { inner?: Effect[] }).inner ?? []));
    if (!modes.length) return true;
    const texts = (e.inner ?? []).map((m, i) => String((m as { s?: string }).s ?? `modo ${i + 1}`));
    if (e.s && gate9Open(state, player, e.s, { obj: source, controller: player })) {
      bag(source).rm24 = JSON.stringify(modes);
      askOpt10(state, player, source, { why: 'rndMode24', options: texts, min: 1, max: 1, ai: [0] }, 'scegli un modo.');
      return true;
    }
    const i = Math.floor(rng(state).next() * modes.length);
    log(state, `${source.card.name}: a caso esce "${texts[i]}".`, player);
    resolveEffects(state, player, source, modes[i], [], item);
    return true;
  },
  pick: ({ state, player, picks, src }) => {
    if (!src) return true;
    const modes = JSON.parse(String(bag(src).rm24 ?? '[]')) as Effect[][];
    const m = modes[picks[0] ?? 0];
    if (m) resolveEffects(state, player, src, m, []);
    return true;
  },
});
