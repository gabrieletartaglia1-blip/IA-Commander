import { describe, expect, it } from 'vitest';
import { manaChoices, parseCost, planPayment, scriptFor } from '../../src/index.ts';
import { card, cardTest, table } from '../harness.ts';

// Regole del mana: pagare i costi, terre speciali, riserva di mana.

describe('pagare i costi', () => {
  it('sceglie le fonti giuste per i costi colorati', () => {
    const t = table();
    t.field('Forest');
    t.field('Island');
    t.field('Sol Ring');
    expect(planPayment(t.g, 0, parseCost('{3}{G}'))?.tap.length).toBe(3);
    expect(planPayment(t.g, 0, parseCost('{G}{G}'))).toBeUndefined();
    expect(planPayment(t.g, 0, parseCost('{1}{G}{U}'))?.tap.length).toBe(3);
  });

  cardTest('Command Tower', 'produce solo i colori del comandante', (t) => {
    t.field('Command Tower');
    expect(planPayment(t.g, 0, parseCost('{U}'))).toBeDefined();
    expect(planPayment(t.g, 0, parseCost('{R}'))).toBeUndefined();
  });

  cardTest('Simic Signet', 'si paga con un altro mana', (t) => {
    t.field('Simic Signet');
    expect(planPayment(t.g, 0, parseCost('{G}'))).toBeUndefined();
    t.field('Forest');
    expect(planPayment(t.g, 0, parseCost('{G}{U}'))?.tap.length).toBe(2);
  });
});

describe('terre', () => {
  const SHOCK = card({ name: 'Shock', typeLine: 'Land — Forest Island', oracleText: '({T}: Add {G} or {U}.)\nAs this land enters, you may pay 2 life. If you don\'t, it enters tapped.' });
  for (const pay of [true, false]) {
    it(`shock land: ${pay ? 'paga 2 vita ed entra STAPpata' : 'non paga ed entra TAPpata'}`, () => {
      const t = table();
      const o = t.hand(SHOCK);
      t.act({ type: 'playLand', card: o.id, payLife: pay });
      expect(t.perm(o).tapped).toBe(!pay);
      expect(t.life()).toBe(pay ? 38 : 40);
    });
  }

  it('fast land e check land: "enters tapped unless"', () => {
    expect(scriptFor(card({ name: 'Fast', typeLine: 'Land', oracleText: 'This land enters tapped unless you control two or fewer other lands.\n{T}: Add {R} or {W}.' })).entersTappedUnless).toEqual({ kind: 'otherLandsAtMost', n: 2 });
    expect(scriptFor(card({ name: 'Check', typeLine: 'Land', oracleText: 'This land enters tapped unless you control a Mountain or a Forest.\n{T}: Add {R} or {G}.' })).entersTappedUnless).toEqual({ kind: 'controlLandType', types: ['Mountain', 'Forest'] });
  });

  it('pain land: il mana colorato fa 1 danno', () => {
    const pain = scriptFor(card({ name: 'Pain', typeLine: 'Land', oracleText: '{T}: Add {C}.\n{T}: Add {R} or {G}. This land deals 1 damage to you.' }));
    expect(pain.painLand).toBe(true);
    expect(pain.fullySupported).toBe(true);
  });

  cardTest('Exotic Orchard', 'produce i colori delle terre avversarie e il mana resta nella riserva', (t) => {
    const o = t.field(card({ name: 'Exotic Orchard', typeLine: 'Land', oracleText: '{T}: Add one mana of any color that a land an opponent controls could produce.' }));
    expect(manaChoices(t.g, 0, t.perm(o))).toEqual([]);
    t.field('Island', 1);
    t.field('Mountain', 2);
    expect(manaChoices(t.g, 0, t.perm(o)).sort()).toEqual(['R', 'U']);
    t.act({ type: 'activateMana', perm: o.id, choice: 'R' }, 0);
    expect(t.g.players[0].manaPool).toEqual(['R']);
    t.cast('Lightning Bolt', { targets: [{ kind: 'player', id: 1 }], noResolve: true });
    expect(t.g.players[0].manaPool).toEqual([]);
  });
});
