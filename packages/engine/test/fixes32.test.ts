import { describe, expect } from 'vitest';
import { perform } from '../src/index.ts';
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
  for (const [quanti, blocca] of [[0, 0], [1, 2]] as const) cardTest('Watchdog', `contro minaccia, con ${quanti} compagni, ${blocca} creature bloccano`, (t) => {
    const a = t.field(creature('Bruto', 5, 5, 'Menace'), 1);
    t.field(card({ name: 'Watchdog', typeLine: 'Artifact Creature — Dog', oracleText: 'This creature blocks each combat if able.', power: '1', toughness: '2', cmc: 3 }));
    t.fieldN(creature(), quanti);
    t.g.active = 1; t.g.step = 'block'; t.g.attacks = [{ attacker: a.id, defender: 0 }] as never; t.g.pendingBlockers = [0]; t.g.waitingFor = 0;
    perform(t.g, 0, { type: 'declareBlockers', blocks: [] });
    // Watchdog fa 1 danno, il compagno 2: il combattimento si chiude subito, si guarda che cosa ha lasciato.
    expect(t.perm(a).damage).toBe(blocca ? 3 : 0);
    expect(t.life()).toBe(blocca ? 40 : 35);
  });
});
