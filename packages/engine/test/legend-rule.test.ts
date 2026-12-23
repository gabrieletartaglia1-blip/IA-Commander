import { describe, expect } from 'vitest';
import { card, cardTest, creature } from './harness.ts';

const queen = creature('Regina', 3, 3, '', { typeLine: 'Legendary Creature — Human' });
const count = (t: any, n: string) => t.g.battlefield.filter((x: any) => x.obj.card.name === n && x.controller === 0).length;

describe('regola delle leggende', () => {
  cardTest('due leggendarie uguali', 'ne resta una sola, ed è quella con più segnalini', (t) => {
    const a = t.field(queen, 0, { counters: 2 });
    t.field(queen);
    t.cast(creature('Orso', 2, 2));
    expect(count(t, 'Regina')).toBe(1);
    expect(t.g.battlefield.some((x) => x.obj.id === a.id)).toBe(true);
    expect(t.g.players[0].graveyard.map((o) => o.card.name)).toContain('Regina');
  });
  cardTest('Mirror Gallery', 'spegne la regola', (t) => {
    t.field(card({ name: 'Mirror Gallery', typeLine: 'Artifact', oracleText: 'The "legend rule" doesn\'t apply.' }));
    t.field(queen); t.field(queen);
    t.cast(creature('Orso', 2, 2));
    expect(count(t, 'Regina')).toBe(2);
  });
  cardTest('Sakashima of a Thousand Faces', 'vale solo per i permanenti di chi la controlla', (t) => {
    t.field(card({ name: 'Mirror Box', typeLine: 'Artifact', oracleText: 'The "legend rule" doesn\'t apply to permanents you control.' }), 1);
    t.field(queen); t.field(queen);
    t.cast(creature('Orso', 2, 2));
    expect(count(t, 'Regina')).toBe(1);
  });
});

describe('cicli senza fine', () => {
  cardTest('Karmic Guide', 'un innesco obbligatorio che si ripete da solo viene interrotto', (t) => {
    t.field(card({ name: 'Peste', typeLine: 'Enchantment', oracleText: 'All creatures get -5/-5.' }));
    t.cast(creature('Guida', 2, 2, 'When ~ enters, return target creature card from your graveyard to the battlefield.'), {});
    t.resolve(3000);
    expect(t.g.log.some((l) => /ciclo senza fine/.test(l.text))).toBe(true);
    expect(t.g.stack.length).toBe(0);
  });
});
