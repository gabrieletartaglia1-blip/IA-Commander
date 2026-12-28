import { describe, expect } from 'vitest';
import { decide, findPerm, menaceAlone, mustTarget, perform, power, toughness } from '../src/index.ts';
import { cardTest, creature, type Table } from './harness.ts';

// Segnalazioni di Gabriele del 29 dicembre 2026, notte (versione 1.3.2).
const belcher = creature('Plague Belcher', 5, 4, 'Menace\nWhen this creature enters, put two -1/-1 counters on target creature you control.\nWhenever another Zombie you control dies, each opponent loses 1 life.', { manaCost: '{2}{B}', cmc: 3, typeLine: 'Creature — Zombie Beast', keywords: ['Menace'] });
const play = (t: Table) => { for (let i = 0; i < 30 && t.g.active === 0 && t.g.step.startsWith('main'); i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };

describe('Bersagli obbligatori degli inneschi', () => {
  cardTest('Plague Belcher', "l'IA deve mettere i segnalini su una sua creatura", (t) => {
    t.fieldN('Swamp', 3);
    const b = t.hand(belcher);
    play(t);
    expect([power(t.perm(b)), toughness(t.perm(b))]).toEqual([3, 2]);
  });
  cardTest('Plague Belcher', "l'IA li mette dove perde meno", (t) => {
    t.fieldN('Swamp', 3);
    const big = t.field(creature('Grossa', 6, 6)), b = t.hand(belcher);
    play(t);
    expect(t.onField(b)).toBe(true);
    expect((t.perm(b).counters ?? 0) + (t.perm(big).counters ?? 0)).toBe(-2);
  });
  cardTest('Plague Belcher', 'il bersaglio è obbligatorio, con "up to" o "may" no', (t) => {
    const b = t.field(belcher);
    const item = (text: string) => ({ id: 1, kind: 'trigger' as const, source: b, controller: 0, text, effects: [{ kind: 'c9' as const, id: 'minus16', target: 'creature you control', n: 2 }] }) as never;
    expect(mustTarget(t.g, item('put two -1/-1 counters on target creature you control.'))).toBe(true);
    expect(mustTarget(t.g, item('put two -1/-1 counters on up to one target creature you control.'))).toBe(false);
    expect(mustTarget(t.g, item('you may put two -1/-1 counters on target creature you control.'))).toBe(false);
  }, { human: true });
});

describe('Minaccia', () => {
  cardTest('Plague Belcher', 'con una sola creatura non si può bloccare, con due sì', (t) => {
    const b = t.field(belcher, 1), one = t.field(creature('Uno', 2, 2));
    expect(menaceAlone(t.g, findPerm(t.g, one.id)!, t.perm(b))).toBe(true);
    t.field(creature('Due', 2, 2));
    expect(menaceAlone(t.g, findPerm(t.g, one.id)!, t.perm(b))).toBe(false);
  }, { human: true });
});
