import { describe, expect, it } from 'vitest';
import { scriptFor } from '../src/index.ts';
import { card, creature, table, type Table } from './harness.ts';

// Segnalazione di Gabriele del 28 dicembre 2026 (versione 1.2.0).

const plague = creature('Plaguecrafter', 3, 2, "When this creature enters, each player sacrifices a creature or planeswalker of their choice. Each player who can't discards a card.", { manaCost: '' });
const drain = card({ name: 'Conta morti', typeLine: 'Enchantment', oracleText: 'Whenever another creature dies, you gain 1 life.' });
const walker = card({ name: 'Viandante', typeLine: 'Legendary Planeswalker — Prova', oracleText: '+1: You gain 1 life.', loyalty: '3' });

/** Lancia Plaguecrafter e risolve finché l'umano deve scegliere. */
function enter(t: Table) {
  const o = t.cast(plague);
  return o;
}

describe('Plaguecrafter', () => {
  it('si legge per intero', () => expect(scriptFor(plague).unsupported).toEqual([]));

  it('chi ha una creatura la sacrifica e non scarta; scarta solo chi non può', () => {
    const t = table({ human: true });
    t.field(creature('Mia'));
    t.field(creature('Sua'), 1);
    t.hand('Forest'); t.hand('Forest');
    for (const p of [1, 2, 3]) t.hand('Forest', p);
    const o = enter(t);
    const ch = t.choice();
    if (ch?.kind !== 'sacrifice') throw new Error('manca la scelta del sacrificio');
    expect(ch.ids).toContain(o.id);
    t.pick([ch.ids.find((id) => id !== o.id)!]);
    expect(t.fieldNames()).toEqual(['Plaguecrafter']);
    expect([0, 1, 2, 3].map((p) => t.handNames(p).length)).toEqual([2, 1, 0, 0]);
  });

  it('la scelta viene prima degli inneschi nati dai sacrifici degli altri', () => {
    const t = table({ human: true });
    t.field(drain);
    t.field(creature('Mia'));
    for (const p of [1, 2, 3]) t.field(creature('Sua'), p);
    enter(t);
    expect(t.choice()?.kind).toBe('sacrifice');
    expect(t.life()).toBe(40);
    const ch = t.choice();
    t.pick([ch?.kind === 'sacrifice' ? ch.ids[0] : -1]);
    expect(t.life()).toBe(44);
  });

  it('chi ha solo un planeswalker sacrifica quello e non scarta', () => {
    const t = table({ human: true });
    const w = t.field(walker, 1);
    t.perm(w).loyalty = 3;
    t.hand('Forest', 1);
    enter(t);
    expect(t.onField(w)).toBe(false);
    expect(t.handNames(1).length).toBe(1);
  });
});
