/** Perché un'abilità non si può attivare: domanda del 1° gennaio 2027 sulla seconda fase principale. */
import { describe, expect, it } from 'vitest';
import { activatableAbilities, decide, perform, whyNotActivate } from '../src/index.ts';
import { card, creature, Table } from './harness.ts';

const toMain2 = (t: Table, attacker?: number) => {
  perform(t.g, 0, { type: 'goToCombat' });
  if (t.g.step === 'attack') perform(t.g, 0, { type: 'declareAttackers', attacks: attacker ? [{ attacker, defender: 1 }] : [] });
  for (let i = 0; i < 30 && (t.g.step !== 'main2' || t.g.stack.length); i++) perform(t.g, t.g.waitingFor, t.g.waitingFor === 0 ? { type: 'pass' } : decide(t.g, t.g.waitingFor));
  expect(t.g.step).toBe('main2');
};

describe('perché non si può attivare', () => {
  it('nella seconda fase principale le abilità si attivano; quelle con {T} no se la creatura ha attaccato', () => {
    const t = new Table({ human: true });
    const tim = t.field(creature('Mago', 1, 1, '{T}: Draw a card.'));
    const idol = t.field(card({ name: 'Idolo', typeLine: 'Artifact', oracleText: '{T}: Draw a card.' }));
    toMain2(t, tim.id);
    expect(activatableAbilities(t.g, 0, t.perm(idol))).toHaveLength(1);
    expect(whyNotActivate(t.g, 0, t.perm(idol))).toBeUndefined();
    expect(activatableAbilities(t.g, 0, t.perm(tim))).toHaveLength(0);
    expect(whyNotActivate(t.g, 0, t.perm(tim))).toContain('ha attaccato');
  });

  it('dice se manca il mana, se la creatura è appena entrata o se il testo la limita', () => {
    const t = new Table({ human: true });
    const poor = t.field(card({ name: 'Caro', typeLine: 'Artifact', oracleText: '{5}: Draw a card.' }));
    const fresh = t.field(creature('Nuovo', 1, 1, '{T}: Draw a card.'), 0, { enteredTurn: t.g.turn });
    const early = t.field(creature('Capricious', 1, 1, '{T}: This creature deals 1 damage to any target. Activate only during your turn, before attackers are declared.'));
    expect(whyNotActivate(t.g, 0, t.perm(poor))).toContain('mana');
    expect(whyNotActivate(t.g, 0, t.perm(fresh))).toContain('entrato in questo turno');
    expect(whyNotActivate(t.g, 0, t.perm(early))).toBeUndefined();
    const mate = t.field(creature());
    toMain2(t, mate.id);
    expect(whyNotActivate(t.g, 0, t.perm(early))).toContain('before attackers are declared');
  });
});
