import { decide, perform } from '../src/index.ts';
import { describe, expect } from 'vitest';
import { LAND, type CardLike, card, cardTest, creature, spell, type Table } from './harness.ts';

/** "Dal grimorio al cimitero" non vuol dire solo macinare: vale anche rivelare, sorvegliare, "metti il resto nel cimitero". */
const CAPITANO = creature("Captain N'ghathrod", 3, 6, "Horrors you control have menace.\nWhenever a Horror you control deals combat damage to a player, that player mills that many cards.\nAt the beginning of your end step, choose target artifact or creature card in an opponent's graveyard that was put there from their library this turn. Put it onto the battlefield under your control.", { typeLine: 'Legendary Creature — Horror Pirate' });
const MIND_FUNERAL = spell('Target opponent reveals cards from the top of their library until four land cards are revealed. That player puts all cards revealed this way into their graveyard.', 'Mind Funeral');
const mine = (t: Table, name: string) => t.g.battlefield.filter((x) => x.controller === 0 && x.obj.card.name === name).length;
/** Fino al turno dopo, scegliendo sempre la prima carta offerta. */
function finoAllaFine(t: Table) {
  const g = t.g, turn = g.turn;
  perform(g, 0, { type: 'endTurn' });
  for (let i = 0; i < 100 && g.turn === turn; i++) {
    const top = g.stack.at(-1);
    if (top) perform(g, g.waitingFor, top.controller === g.waitingFor ? { type: 'resolve', ...(top.choice && { pick: [0] }) } : { type: 'pass' });
    else perform(g, g.waitingFor, decide(g, g.waitingFor));
  }
}
/** Mette carte in cima al grimorio: la prima dell'elenco è la prima carta. */
const cima = (t: Table, l: CardLike[], p: number) => [...l].reverse().map((c) => t.top(c, p)).reverse();
const SPIA = card({ name: 'Spia', typeLine: 'Enchantment', oracleText: 'Whenever a creature card is put into your graveyard from your library, you gain 1 life.' });

describe('carte messe nel cimitero dal grimorio', () => {
  cardTest("Captain N'ghathrod", 'prende una creatura finita nel cimitero con Mind Funeral', (t) => {
    t.field(CAPITANO);
    cima(t, [creature('Preda', 5, 5), LAND, LAND, LAND, LAND], 1);
    t.cast(MIND_FUNERAL, { targets: [{ kind: 'player', id: 1 }] });
    expect(t.g.players[1].graveyard.filter((o) => o.card.name === 'Preda' || o.card.name === 'Terra').length).toBe(5);
    finoAllaFine(t);
    expect(mine(t, 'Preda')).toBe(1);
  });
  cardTest("Captain N'ghathrod", 'prende ancora le carte macinate', (t) => {
    t.field(CAPITANO);
    cima(t, [creature('Preda', 5, 5), LAND], 1);
    t.castText('Target player mills two cards.', [{ kind: 'player', id: 1 }]);
    finoAllaFine(t);
    expect(mine(t, 'Preda')).toBe(1);
  });
  cardTest("Captain N'ghathrod", 'non prende le creature morte o scartate', (t) => {
    t.field(CAPITANO);
    const m = t.field(creature('Morta', 5, 5), 1);
    t.hand(creature('Scartata', 5, 5), 1);
    t.castText('Destroy target creature.', [{ kind: 'perm', id: m.id }]);
    t.castText('Each opponent discards a card.');
    expect(t.g.players[1].graveyard.length).toBe(2);
    finoAllaFine(t);
    expect(mine(t, 'Morta') + mine(t, 'Scartata')).toBe(0);
  });
  for (const [come, testo] of [['macinata', 'Mill a card.'], ['sorvegliata o messa via', 'Look at the top two cards of your library. Put one of them into your hand and the other into your graveyard.']] as const)
    cardTest('Dal grimorio al cimitero', `una creatura ${come} fa scattare l'innesco una volta sola`, (t) => {
      t.field(SPIA);
      cima(t, [creature('Uno'), creature('Due')], 0);
      const l = t.life();
      t.castText(testo);
      if (t.choice()) t.pick([0]);
      expect(t.life()).toBe(l + 1);
    });
  cardTest('Dal grimorio al cimitero', 'scartare una creatura non fa scattare l\'innesco', (t) => {
    t.field(SPIA); t.hand(creature('Uno'));
    const l = t.life();
    t.castText('Discard a card.');
    expect(t.life()).toBe(l);
  });
});
