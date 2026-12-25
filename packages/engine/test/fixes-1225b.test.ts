import { describe, expect } from 'vitest';
import { decide, perform, playableLands, scriptFor } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Seconda serie di segnalazioni del 25 dicembre 2026.

const mountain = card({ name: 'Mountain', typeLine: 'Basic Land — Mountain', oracleText: '({T}: Add {R}.)' });

describe('Wandering Archaic', () => {
  const archaic = creature('Wandering Archaic // Explore the Vastlands', 4, 4, "Whenever an opponent casts an instant or sorcery spell, they may pay {2}. If they don't, you may copy that spell. You may choose new targets for the copy.", { typeLine: 'Creature — Avatar' });
  /** L'avversario lancia "Pesca due carte" con tante Montagne; il giocatore risponde `copy` se gli viene chiesto. */
  const play = (t: Table, lands: number, copy: 0 | 1) => {
    expect(scriptFor(archaic).unsupported).toEqual([]);
    t.field(archaic);
    t.fieldN(mountain, lands, 1);
    const s = t.hand(spell('Draw two cards.', 'Studio', false, { manaCost: '{R}', cmc: 1 }), 1);
    perform(t.g, 1, { type: 'cast', card: s.id });
    for (let i = 0; i < 20 && t.g.stack.length; i++) {
      const p = t.g.waitingFor;
      perform(t.g, p, p ? decide(t.g, p) : t.choice() ? { type: 'resolve', pick: [copy] } : { type: t.g.stack.at(-1)!.controller === 0 ? 'resolve' : 'pass' });
    }
  };
  const paid = (t: Table) => t.g.log.some((l) => l.text === 'G1 paga {2} (Wandering Archaic // Explore the Vastlands).');
  cardTest('Wandering Archaic', "se l'avversario paga {2} niente copia, e il registro lo dice", (t) => {
    play(t, 4, 0);
    expect([t.handNames(0).length, t.handNames(1).length, paid(t)]).toEqual([0, 2, true]);
    expect(t.g.battlefield.filter((x) => x.controller === 1 && x.tapped)).toHaveLength(3);
  }, { human: true, active: 1 });
  cardTest('Wandering Archaic', "se l'avversario non può pagare copi la magia", (t) => {
    play(t, 2, 0);
    expect([t.handNames(0).length, t.handNames(1).length, paid(t)]).toEqual([2, 2, false]);
  }, { human: true, active: 1 });
  cardTest('Wandering Archaic', 'puoi scegliere di non copiare', (t) => {
    play(t, 1, 1);
    expect([t.handNames(0).length, t.handNames(1).length]).toEqual([0, 2]);
  }, { human: true, active: 1 });
});

describe('terre', () => {
  cardTest('Seconda fase principale', 'si può giocare la terra del turno, una sola', (t) => {
    const [a, b] = [t.hand(mountain), t.hand(mountain)];
    t.field(creature());
    t.act({ type: 'goToCombat' });
    t.act({ type: 'declareAttackers', attacks: [] });
    expect(t.g.step).toBe('main2');
    t.act({ type: 'playLand', card: a.id });
    expect(t.onField(a)).toBe(true);
    expect(playableLands(t.g, 0)).toEqual([]);
    expect(() => t.act({ type: 'playLand', card: b.id })).toThrow();
  }, { human: true });
});
