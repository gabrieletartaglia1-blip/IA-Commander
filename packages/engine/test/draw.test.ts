import { describe, expect, it } from 'vitest';
import { card, creature, LAND, table } from './harness.ts';

// Meccanica "Pescare e scartare" (src/mechanics/draw.ts).

describe('Pescare e scartare', () => {
  it('Wheel: ogni giocatore scarta la mano e pesca sette carte', () => {
    const t = table();
    t.hand(creature('A'), 1);
    t.hand(creature('B'), 1);
    t.castText('Each player discards their hand, then draws seven cards.');
    expect(t.g.players.map((q) => q.hand.length)).toEqual([7, 7, 7, 7]);
    expect(t.graveNames(1)).toEqual(['A', 'B']);
  });

  it('"Each player draws a card, then discards a card": la mano resta uguale', () => {
    const t = table();
    for (const q of t.g.players) t.hand(creature(`B${q.id}`), q.id);
    t.castText('Each player draws a card, then discards a card.');
    expect(t.g.players.map((q) => q.hand.length)).toEqual([1, 1, 1, 1]);
    expect(t.g.players.map((q) => q.graveyard.length)).toEqual([2, 1, 1, 1]);
  });

  it('"Discard your hand, then draw that many cards plus one"', () => {
    const t = table();
    t.hand(creature('A'));
    t.hand(creature('B'));
    t.castText('Discard your hand, then draw that many cards plus one.');
    expect(t.g.players[0].hand.length).toBe(3);
    expect(t.graveNames()).toEqual(expect.arrayContaining(['A', 'B']));
  });

  it("frugare: l'umano sceglie cosa scartare e ripesca altrettante carte", () => {
    const t = table({ human: true });
    const a = t.hand(creature('A'));
    const b = t.hand(creature('B'));
    t.castText('Discard up to two cards, then draw that many cards.');
    t.pickId('rummage18', a.id);
    expect(t.g.players[0].hand).toContain(b);
    expect(t.g.players[0].hand.length).toBe(2);
    expect(t.g.players[0].graveyard).toContain(a);
  });

  it('"Draw three cards, then discard one of them": si scarta solo tra le pescate', () => {
    const t = table();
    const keep = t.hand(LAND);
    t.castText('Draw three cards, then discard one of them.');
    expect(t.g.players[0].hand.length).toBe(3);
    expect(t.g.players[0].hand).toContain(keep);
  });

  it('tramare: se scarta una non terra, la creatura prende un segnalino +1/+1', () => {
    const t = table({ human: true });
    const g = t.g;
    const spy = t.field(creature('Spia', 1, 1));
    const b = t.hand(creature('A'));
    g.stack.push({ id: g.nextId++, kind: 'trigger', source: spy, controller: 0, effects: [{ kind: 'c9', id: 'connive11' }], text: 'trama' });
    t.act({ type: 'resolve' }, 0);
    t.pickId('connive11', b.id);
    expect(g.players[0].graveyard).toContain(b);
    expect(t.perm(spy).counters).toBe(1);
  });

  it("Follia: la carta scartata passa dall'esilio e si può lanciare", () => {
    const t = table();
    t.hand(card({ name: 'Folle', typeLine: 'Instant', oracleText: 'Draw a card.\nMadness {1}{R}', cmc: 3 }));
    t.castText('Discard your hand, then draw that many cards.');
    // Senza mana l'IA non la lancia: passa dalla Follia e finisce nel cimitero.
    expect(t.g.log.map((l) => l.text)).toContain('Si innesca Folle.');
    expect(t.graveNames()).toContain('Folle');
  });
});
