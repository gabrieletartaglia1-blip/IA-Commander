/**
 * Costi che non sono mana, dove il motore si aspettava solo mana: "Buyback—Sacrifice a land",
 * "Kicker—Pay 3 life", "Flashback—{1}{R}, Discard a card", "Cumulative upkeep—Sacrifice a creature".
 *
 * Usano le parti di costo delle abilità attivate (`Cost17`), quindi le stesse regole e le stesse scelte.
 */
import { paga31 } from './w31-trigother-ev.ts';
import { type Cost17, scriptFor } from '../abilities.ts';
import type { ActivatedAbility, Effect } from '../abilities.ts';
import { askOpt10, bag, costOk28, findPerm, log, nm, payCost28, resolveEffects, sacrifice } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { defineEffect } from './registry.ts';
import { extras29 } from './w29-statics-cast.ts';
import { extras312 } from './w31-statics2-lib.ts';

export interface Extra28 {
  cost17?: Cost17[];
  life?: number;
}
const read = (o: CardObject, key: string): Extra28 | undefined => {
  const s = scriptFor(o.card).x11?.[key];
  return s ? (JSON.parse(String(s)) as Extra28) : undefined;
};
const asPerm = (obj: CardObject, player: PlayerId) => ({ obj, controller: player }) as Permanent;

/** I costi in più della magia per come viene lanciata. */
export function spellExtras28(obj: CardObject, ch: { kicked?: boolean; buyback?: boolean; entwine?: boolean }, flashback: boolean, state?: GameState): Extra28[] {
  return [ch.kicked && read(obj, 'kick28'), ch.buyback && read(obj, 'buy28'), ch.entwine && read(obj, 'entw28'), flashback && read(obj, 'fb28'), ...(state && !flashback ? extras29(state, obj) : []), ...(state ? extras312(state, obj, ch) : [])].filter((x): x is Extra28 => !!x);
}
export function extrasOk28(state: GameState, player: PlayerId, obj: CardObject, xs: Extra28[]): boolean {
  return xs.every((x) => (!x.life || state.players[player].life > x.life) && costOk28(state, player, asPerm(obj, player), { cost17: (x.cost17 ?? []).map((c) => (c.k === 'discard' || c.k === 'exileGrave' ? { ...c, n: c.n + (inZone(state, player, obj, c) ? 1 : 0) } : c)) } as ActivatedAbility));
}
/** La carta stessa non può pagare il proprio costo: se conterebbe tra le candidate, ne serve una in più. */
function inZone(state: GameState, player: PlayerId, obj: CardObject, c: Cost17): boolean {
  return c.k === 'discard' ? state.players[player].hand.includes(obj) : state.players[player].graveyard.includes(obj);
}
export function payExtras28(state: GameState, player: PlayerId, obj: CardObject, xs: Extra28[]) {
  for (const x of xs) {
    if (x.life) {
      state.players[player].life -= x.life; paga31(state, player, x.life);
      log(state, `${state.players[player].name} paga ${x.life} punti vita.`, player);
    }
    if (x.cost17?.length) payCost28(state, player, asPerm(obj, player), { cost17: x.cost17 } as ActivatedAbility);
  }
}

/** Mantenimento cumulativo (m = 1) o Eco con un costo non di mana: paga, o sacrifica. */
defineEffect({
  id: 'upkeep28',
  resolve: ({ state, player, source, e }) => {
    const x = findPerm(state, source.id);
    if (!x) return true;
    if (!e.m && bag(source).echo28) return true;
    if (e.m) x.age = (x.age ?? 0) + 1;
    else bag(source).echo28 = true;
    const k = e.m ? x.age! : 1;
    const c = JSON.parse(String(e.s)) as Extra28;
    const ab = { cost17: (c.cost17 ?? []).map((y) => ({ ...y, n: y.n * k })) } as ActivatedAbility;
    const pay = () => {
      if (c.life) { state.players[player].life -= c.life * k; paga31(state, player, c.life * k); }
      payCost28(state, player, x, ab);
      for (let i = 0; i < k; i++) if (e.inner?.length) resolveEffects(state, player, source, e.inner, []);
      log(state, `${state.players[player].name} paga il mantenimento di ${nm(state, x.obj)}.`, player);
    };
    if ((c.life && state.players[player].life <= c.life * k) || !costOk28(state, player, x, ab)) sacrifice(state, x);
    else if (state.players[player].isHuman) {
      bag(source).upk28 = JSON.stringify({ k, e: { s: e.s, inner: e.inner } });
      askOpt10(state, player, source, { why: 'upkeep28', options: ['Paga', 'Sacrifica'], min: 1, max: 1, ai: [0] }, `${x.obj.card.name}: paghi il mantenimento${k > 1 ? ` (${k} volte)` : ''}?`);
    } else if (k <= 2) pay();
    else sacrifice(state, x);
    return true;
  },
  pick: ({ state, player, picks, src }) => {
    const x = src && findPerm(state, src.id);
    if (!x || !src) return true;
    if (picks[0]) { sacrifice(state, x); return true; }
    const d = JSON.parse(String(bag(src).upk28)) as { k: number; e: { s: string; inner?: Effect[] } };
    const c = JSON.parse(d.e.s) as Extra28;
    if (c.life) { state.players[player].life -= c.life * d.k; paga31(state, player, c.life * d.k); }
    payCost28(state, player, x, { cost17: (c.cost17 ?? []).map((y) => ({ ...y, n: y.n * d.k })) } as ActivatedAbility);
    for (let i = 0; i < d.k; i++) if (d.e.inner?.length) resolveEffects(state, player, src, d.e.inner, []);
    return true;
  },
});
