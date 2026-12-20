import { describe, expect, it } from 'vitest';
import { card, creature, table } from './harness.ts';

// Meccanica "Segnalini" (src/mechanics/counters.ts): le sostituzioni valgono per ogni segnalino +1/+1.

const SCALES = card({ name: 'Scaglie', typeLine: 'Enchantment', oracleText: 'If one or more +1/+1 counters would be put on a creature you control, that many plus one +1/+1 counters are put on it instead.' });

describe('Segnalini: sostituzioni', () => {
  it('una creatura che entra con segnalini ne riceve uno in più', () => {
    const t = table();
    t.field(SCALES);
    const c = t.cast(card({ name: 'Idra', typeLine: 'Creature — Hydra', oracleText: 'This creature enters with two +1/+1 counters on it.', power: '0', toughness: '0' }));
    expect(t.perm(c).counters).toBe(3);
  });

  it('proliferare passa dalle sostituzioni', () => {
    const t = table();
    t.field(SCALES);
    const b = t.field(creature(), 0, { counters: 1 });
    t.castText('Proliferate.');
    expect(t.perm(b).counters).toBe(3);
  });

  it('"Put a +1/+1 counter on each Bear creature you control" con le sostituzioni', () => {
    const t = table();
    t.field(SCALES);
    const b = t.field(creature());
    t.castText('Put a +1/+1 counter on each Bear creature you control.');
    expect(t.perm(b).counters).toBe(2);
  });
});

describe('Segnalini: distribuire, scegliere, togliere', () => {
  it('"Distribute three +1/+1 counters": uno alla volta, con le sostituzioni', () => {
    const t = table({ human: true });
    t.field(SCALES);
    const a = t.field(creature());
    const b = t.field(creature());
    t.castText('Distribute three +1/+1 counters among one, two, or three target creatures you control.');
    t.pickId('distCtr21', a.id);
    t.pickId('distCtr21', a.id);
    t.pickId('distCtr21', b.id);
    expect(t.perm(a).counters).toBe(4);
    expect(t.perm(b).counters).toBe(2);
    expect(t.g.stack.length).toBe(0);
  });

  it('"Put two +1/+1 counters on a creature you control": l\'umano sceglie', () => {
    const t = table({ human: true });
    const a = t.field(creature());
    const b = t.field(creature());
    t.castText('Put two +1/+1 counters on a creature you control.');
    t.pickId('ctrChoose23', b.id);
    expect(t.perm(b).counters).toBe(2);
    expect(t.perm(a).counters ?? 0).toBe(0);
  });

  it('"Remove a counter from target permanent": si sceglie il tipo', () => {
    const t = table({ human: true });
    const a = t.field(creature(), 0, { counters: 2 });
    t.perm(a).named = { oil: 3 };
    t.castText('Remove a counter from target permanent.', [{ kind: 'perm', id: a.id }]);
    const ch = t.choice();
    expect(ch?.kind === 'opt' && ch.options).toEqual(['+1/+1', 'oil']);
    t.pick([1]);
    expect(t.perm(a).named?.oil).toBe(2);
    expect(t.perm(a).counters).toBe(2);
  });

  it('"Move a +1/+1 counter from ~ onto another target creature"', () => {
    const t = table();
    const a = t.field(card({ name: 'Mentore', typeLine: 'Creature — Human', oracleText: '{T}: Move a +1/+1 counter from this creature onto another target creature.', power: '1', toughness: '1' }), 0, { counters: 2 });
    const b = t.field(creature());
    t.activate(a, 0, { targets: [{ kind: 'perm', id: b.id }] });
    expect(t.perm(a).counters).toBe(1);
    expect(t.perm(b).counters).toBe(1);
  });
});
