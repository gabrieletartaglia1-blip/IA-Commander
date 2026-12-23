import { describe, expect } from 'vitest';
import { LAND, card, cardTest, creature, spell } from './harness.ts';

/** "Becomes tapped": conta qualunque causa, una volta sola, e non chi entra già TAPpato. */
const SENSIBILE = creature('Sensibile', 2, 2, 'Whenever ~ becomes tapped, you gain 3 life.');
const GUARDIA = card({ name: 'Guardia', typeLine: 'Enchantment', oracleText: 'Whenever a creature you control becomes tapped, you gain 1 life.' });
describe('inneschi "quando viene TAPpata"', () => {
  cardTest('Magia che TAPpa', 'l\'innesco scatta una volta', (t) => {
    const a = t.field(SENSIBILE); t.field(GUARDIA);
    const l = t.life();
    t.castText('Tap target creature.', [{ kind: 'perm', id: a.id }]);
    expect(t.perm(a).tapped).toBe(true);
    expect(t.life()).toBe(l + 4);
  });
  cardTest('Magia che TAPpa', 'su una creatura già TAPpata non scatta', (t) => {
    const a = t.field(SENSIBILE, 0, { tapped: true });
    const l = t.life();
    t.castText('Tap target creature.', [{ kind: 'perm', id: a.id }]);
    expect(t.life()).toBe(l);
  });
  cardTest('TAPpare tutto', 'un innesco per creatura', (t) => {
    t.field(SENSIBILE); t.field(SENSIBILE); t.field(GUARDIA);
    const l = t.life();
    t.castText('Tap all creatures.');
    expect(t.life()).toBe(l + 8);
  });
  cardTest('Abilità con {T}', 'l\'innesco non raddoppia', (t) => {
    const a = t.field(creature('Mago', 1, 1, 'Whenever ~ becomes tapped, you gain 3 life.\n{T}: Draw a card.')); t.field(GUARDIA);
    t.top(LAND);
    const l = t.life();
    t.activate(a);
    expect(t.life()).toBe(l + 4);
  });
  cardTest('Convocare', 'la creatura TAPpata per il costo fa scattare l\'innesco', (t) => {
    t.field(creature('Verde', 2, 2, 'Whenever ~ becomes tapped, you gain 3 life.', { colors: ['G'] }));
    const l = t.life();
    t.cast(spell('Convoke\nDraw a card.', 'Raduno', false, { manaCost: '{G}', cmc: 1, colors: ['G'] }));
    expect(t.life()).toBe(l + 3);
  });
  cardTest('Entrare TAPpata', 'non è diventare TAPpata', (t) => {
    t.field(GUARDIA);
    const l = t.life();
    t.cast(creature('Lento', 2, 2, '~ enters tapped.\nWhenever ~ becomes tapped, you gain 3 life.'));
    expect(t.life()).toBe(l);
  });
  cardTest('Hylda of the Icy Crown', 'conta le creature avversarie TAPpate da un tuo effetto', (t) => {
    const b = t.field(creature(), 1);
    t.field(creature('Hylda of the Icy Crown', 3, 4, 'Whenever you tap an untapped creature an opponent controls, you may pay {1}. When you do, choose one —\n• Create a 4/4 white and blue Elemental creature token.\n• Put a +1/+1 counter on each creature you control.\n• Scry 2, then draw a card.'));
    t.field(card({ name: 'Wastes', typeLine: 'Basic Land', oracleText: '{T}: Add {C}.' }));
    t.castText('Tap target creature.', [{ kind: 'perm', id: b.id }], { noResolve: true });
    t.resolve(1);
    expect(t.g.stack.some((i) => /Hylda/.test(i.source.card.name)) || t.g.log.some((l) => /innesca Hylda/.test(l.text))).toBe(true);
  });
});
