import { describe, expect } from 'vitest';
import { hasSubtype } from '../src/index.ts';
import { card, cardTest, creature, type Table } from './harness.ts';

// Segnalazioni del 27 dicembre 2026.

const prodigy = creature('Harmonic Prodigy', 1, 3, 'Prowess\nIf a triggered ability of a Shaman or another Wizard you control triggers, that ability triggers an additional time.', { typeLine: 'Creature — Human Wizard' });
const heritage = card({ name: 'Noble Heritage', typeLine: 'Legendary Enchantment — Background', oracleText: 'Commander creatures you own have "When this creature enters and at the beginning of your upkeep, each player may put two +1/+1 counters on a creature they control. For each opponent who does, you gain protection from that player until your next turn."' });
const commander = (type: string) => creature('Baeloth', 2, 5, '', { typeLine: `Legendary Creature — ${type}` });

describe('Harmonic Prodigy', () => {
  /** I segnalini sul comandante (unica creatura che li prende) dopo il mantenimento del giocatore. */
  const upkeep = (t: Table, type: string, double: boolean) => {
    t.field(heritage);
    if (double) t.field(prodigy);
    const c = t.field(commander(type));
    c.isCommander = true;
    t.perm(c).counters = 20;
    for (let i = 0; i < 400 && !(t.g.active === 0 && t.g.turn > 1 && t.g.step === 'main1' && !t.g.stack.length); i++) t.act(t.g.stack.length ? (t.g.stack.at(-1)!.controller === t.g.waitingFor ? { type: 'resolve' } : { type: 'pass' }) : t.g.step === 'attack' ? { type: 'declareAttackers', attacks: [] } : { type: 'endTurn' });
    return t.perm(c).counters! - 20;
  };
  cardTest('Harmonic Prodigy', "raddoppia l'abilità di Noble Heritage su un comandante Sciamano", (t) => {
    expect(upkeep(t, 'Elf Shaman', true)).toBe(4);
  });
  cardTest('Noble Heritage', 'senza Harmonic Prodigy si innesca una volta', (t) => {
    expect(upkeep(t, 'Elf Shaman', false)).toBe(2);
  });
  cardTest('Harmonic Prodigy', 'non raddoppia se il comandante non è Sciamano né Mago', (t) => {
    expect(upkeep(t, 'Elf Warrior', true)).toBe(2);
  });
});

describe('Changeling', () => {
  cardTest('Masked Vandal', 'ha ogni tipo di creatura, ma non è un\'Attrazione, un Equipaggiamento o una Foresta', (t) => {
    const v = t.field(creature('Masked Vandal', 1, 3, 'Changeling', { keywords: ['Changeling'], typeLine: 'Creature — Shapeshifter' }));
    expect(['Shaman', 'Goblin', 'Wall'].map((x) => hasSubtype(v, x))).toEqual([true, true, true]);
    expect(['Attraction', 'Equipment', 'Forest', 'Treasure', 'Vehicle'].map((x) => hasSubtype(v, x))).toEqual([false, false, false, false, false]);
  });
});
