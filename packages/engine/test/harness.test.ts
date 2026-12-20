import { describe, expect } from 'vitest';
import { cardTest } from './harness.ts';

// Esempi di test per carta con la base comune (test/harness.ts): uno per ogni tipo di azione.

describe('test per carta', () => {
  cardTest('Sol Ring', 'TAPpato aggiunge {C}{C}', (t) => {
    const ring = t.field('Sol Ring');
    t.act({ type: 'activateMana', perm: ring.id }, 0);
    expect(t.g.players[0].manaPool).toEqual(['C', 'C']);
    expect(t.perm(ring).tapped).toBe(true);
  });

  cardTest('Raise the Alarm', 'crea due pedine Soldato 1/1', (t) => {
    t.fieldN('Plains', 2);
    t.cast('Raise the Alarm');
    expect(t.tokens(0).map((x) => x.obj.card.name)).toEqual(['Soldier (pedina)', 'Soldier (pedina)']);
    expect(t.tokens(0).map((x) => [x.obj.token?.power, x.obj.token?.toughness])).toEqual([[1, 1], [1, 1]]);
    expect(t.graveNames()).toEqual(['Raise the Alarm']);
  });

  cardTest('Mulldrifter', 'quando entra pesca due carte', (t) => {
    t.fieldN('Island', 5);
    const m = t.cast('Mulldrifter');
    expect(t.onField(m)).toBe(true);
    expect(t.g.players[0].hand.length).toBe(2);
  });
});
