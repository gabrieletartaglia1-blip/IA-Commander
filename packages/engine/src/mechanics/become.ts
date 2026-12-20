/**
 * Un permanente che diventa un'altra cosa per sempre ("becomes a Treasure artifact … and loses all other card types and abilities").
 * Si usa il retro dell'oggetto (`front`): lasciando il campo la carta torna com'era (vedi resetFace in game.ts).
 */
import type { Card } from '@iac/cards';
import { findPerm, log, refreshAttachments } from '../game.ts';
import { c9, defineEffect, defineSentence } from './registry.ts';

defineSentence((s) => {
  if (/^Target creature becomes a Treasure artifact with "\{T\}, Sacrifice (?:~|this artifact): Add one mana of any color" and loses all other card types and abilities$/.test(s)) return [c9('treasure25', { target: 'creature' as never })];
  return undefined;
});

defineEffect({
  id: 'treasure25',
  resolve: ({ state, player, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x) return true;
    const o = x.obj;
    const card: Card = { ...o.card, id: `${o.card.id}-treasure25`, typeLine: 'Artifact — Treasure', oracleText: '{T}, Sacrifice this artifact: Add one mana of any color.', keywords: [], power: undefined, toughness: undefined };
    if (!o.front) o.front = o.card;
    o.card = card;
    x.damage = 0;
    log(state, `${o.front.name} diventa un Tesoro.`, player);
    refreshAttachments(state);
    return true;
  },
});
