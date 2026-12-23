import { describe, expect } from 'vitest';
import { LAND, card, cardTest, creature, spell } from './harness.ts';

/** Difetti generali del motore trovati scrivendo l'ondata 32. */
describe('correzioni dell\'ondata 32', () => {
  cardTest('Abilità con {X}', 'se il mana non basta il permanente non resta TAPpato', (t) => {
    const o = t.field(card({ name: 'Pozzo', typeLine: 'Artifact', oracleText: '{X}, {T}: You gain X life.' }));
    expect(() => t.activate(o, 0, { x: 5 })).toThrow();
    expect(t.perm(o).tapped).toBeFalsy();
  });
  cardTest('Becomes tapped', 'scatta anche TAPpando per pagare un\'abilità non di mana', (t) => {
    const o = t.field(creature('Guaritore', 1, 1, 'Whenever ~ becomes tapped, you gain 3 life.\n{T}: Draw a card.'));
    t.top(LAND);
    const a = t.life();
    t.activate(o);
    expect(t.life()).toBe(a + 3);
  });
  cardTest('Declare attackers', 'si lancia nella finestra dopo la dichiarazione degli attaccanti', (t) => {
    const b = t.field(creature('Attaccante', 2, 2), 1);
    const s = t.hand(spell('Cast this spell only during the declare attackers step.\nDraw a card.', 'Agguato', true));
    t.top(LAND);
    t.g.active = 1; t.g.step = 'block'; t.g.attacks = [{ attacker: b.id, defender: 0 }] as never;
    t.g.combatWindow = { stage: 'attackers', passed: [] }; t.g.waitingFor = 0;
    t.cast(s, { noResolve: true });
    expect(t.g.stack.length).toBe(1);
  });
});
