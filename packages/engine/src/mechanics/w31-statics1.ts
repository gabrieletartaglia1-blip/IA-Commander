/**
 * Ondata 31, area statics1: statiche, sostituzioni di danno, di pescate e di pedine.
 * I mattoni stanno in `w31-statics1-lib.ts`, le carte (una alla volta, con il testo esatto) in `w31-statics1-a.ts` e seguenti.
 */
import './w31-reg-statics.ts';
import './w31-statics1-lib.ts';
import './w31-statics1-a.ts';
import './w31-statics1-b.ts';
import './w31-statics1-c.ts';
import { act31, hurt31 } from './w31-statics1-d.ts';
import { bag, cascade, castSpec16, cmcOf, pushStack } from '../game.ts';
import type { CardObject } from '../types.ts';
import { LISTEN30 } from './turn-log.ts';
import { c9, defineEffect } from './w31-reg-statics.ts';
import { CAST31, end31, timed31 } from './w31-statics1-lib.ts';

LISTEN30.push((state, ev) => {
  if (ev.e === 'cast') { const it = state.stack.find((i) => i.source.id === ev.o); if (it) bag(it.source).castBy31 = `${state.turn}:${it.controller}`; for (const f of CAST31) f(state, ev); }
  if (ev.e === 'act30') act31(state, ev.p, ev.o, ev.n);
  if (ev.e === 'dmg') hurt31(state, ev);
});
CAST31.push((state, ev) => {
  for (const r of timed31(state, 'x')) {
    if (r.ctl !== ev.p) continue;
    const it = state.stack.find((i) => i.source.id === ev.o);
    if (r.id === 'casc31' && it) { end31(state, r); pushStack(state, { id: state.nextId++, kind: 'trigger', source: it.source, controller: ev.p, effects: [c9('casc31')], text: `Cascata: ${it.source.card.name}`, amount: cmcOf(it.source) } as never); }
    if (r.id === 'nextFree31' && ev.c && castSpec16({ id: -1, card: ev.c, owner: ev.p, isCommander: false } as CardObject, r.d.sp)) { end31(state, r); state.emblems = (state.emblems ?? []).filter((e) => e.obj.id !== r.d.em); }
  }
});
defineEffect({ id: 'casc31', resolve: ({ state, player, item }) => { cascade(state, player, item?.amount ?? 0); return true; } });
