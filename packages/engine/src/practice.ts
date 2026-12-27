/**
 * Prova da solo: il proprio mazzo contro un avversario che non fa niente, con qualche aiuto
 * (pescare, aggiungere mana, STAPpare) che nelle partite vere non esiste.
 */
import type { Card, CardIndex } from '@iac/cards';
import type { PlayerSetup } from './game.ts';

/** La vita dell'avversario finto: abbastanza alta da poter provare il mazzo a lungo. */
export const DUMMY_LIFE = 999;

/** L'avversario che non fa niente: solo terre base, che non gioca mai. */
export function dummySetup(index: CardIndex, name = 'Manichino'): PlayerSetup {
  const land = index.get('Wastes') ?? index.get('Forest') ?? index.db.cards.find((c) => /^Basic Land/.test(c.typeLine));
  const cards: Card[] = land ? Array.from({ length: 200 }, () => land) : [];
  return { name, isHuman: false, commanders: [], cards, life: DUMMY_LIFE, passive: true };
}
