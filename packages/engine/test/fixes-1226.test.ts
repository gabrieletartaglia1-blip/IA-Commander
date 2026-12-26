import { describe, expect } from 'vitest';
import { decide, findPerm, perform, planTargets, runAI } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Segnalazioni del 26 dicembre 2026: i bersagli delle abilità delle IA si vedono prima che si risolvano.

const sage = creature('Reclamation Sage', 2, 1, 'When this creature enters, you may destroy target artifact or enchantment.', { typeLine: 'Creature — Elf Shaman' });
const tithe = card({ name: 'Smothering Tithe', typeLine: 'Enchantment', oracleText: 'Whenever an opponent draws a card, that player may pay {2}. If the player doesn\'t, you create a Treasure token.', cmc: 4 });
const vantage = card({ name: 'Anfora', typeLine: 'Artifact', oracleText: '', cmc: 1 });

/** L'IA G1 fa entrare la sciamana: resta in pila la sua abilità. */
const enter = (t: Table) => {
  const c = t.hand(sage, 1);
  perform(t.g, 1, { type: 'cast', card: c.id });
  for (let i = 0; i < 10 && t.g.stack.at(-1)?.kind !== 'trigger'; i++) perform(t.g, t.g.waitingFor, { type: t.g.stack.at(-1)!.controller === t.g.waitingFor ? 'resolve' : 'pass' });
  return t.g.stack.at(-1)!;
};

describe('bersagli annunciati', () => {
  cardTest('Reclamation Sage', "il bersaglio dell'IA si sa mentre l'abilità è in pila, ed è quello che viene distrutto", (t) => {
    const x = t.field(tithe);
    t.field(vantage);
    const top = enter(t);
    expect(planTargets(t.g)).toBe(true);
    expect(top.plan!.targets).toEqual([{ kind: 'perm', id: x.id }]);
    expect(t.onField(x)).toBe(true);
    // Una volta deciso non cambia più.
    expect(planTargets(t.g)).toBe(false);
    expect(decide(t.g, 1)).toMatchObject({ type: 'resolve', targets: [{ kind: 'perm', id: x.id }] });
    runAI(t.g, 1);
    expect(t.onField(x)).toBe(false);
  }, { human: true, active: 1 });
  cardTest('Reclamation Sage', 'il bersaglio si annuncia anche mentre tocca a te rispondere; se sparisce, l\'abilità non ne prende un altro', (t) => {
    const x = t.field(tithe);
    const y = t.field(vantage);
    t.hand(spell('Draw a card.', 'Lampo', true, { manaCost: '{0}' }));
    const top = enter(t);
    expect(t.g.waitingFor).toBe(0);
    expect(planTargets(t.g)).toBe(true);
    expect(t.g.waitingFor).toBe(0);
    expect(top.plan!.targets).toEqual([{ kind: 'perm', id: x.id }]);
    t.g.battlefield = t.g.battlefield.filter((p) => p !== findPerm(t.g, x.id));
    perform(t.g, 0, { type: 'pass' });
    runAI(t.g, 1);
    expect(t.g.stack).toEqual([]);
    expect(t.onField(y)).toBe(true);
  }, { human: true, active: 1 });
  cardTest('Reclamation Sage', 'per le tue abilità scegli tu', (t) => {
    t.field(tithe, 1);
    const c = t.hand(sage);
    perform(t.g, 0, { type: 'cast', card: c.id });
    for (let i = 0; i < 10 && t.g.stack.at(-1)?.kind !== 'trigger'; i++) perform(t.g, t.g.waitingFor, { type: t.g.stack.at(-1)!.controller === t.g.waitingFor ? 'resolve' : 'pass' });
    expect(planTargets(t.g)).toBe(false);
    expect(t.g.stack.at(-1)!.plan).toBeUndefined();
  }, { human: true });
});
