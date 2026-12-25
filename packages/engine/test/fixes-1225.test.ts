import { describe, expect } from 'vitest';
import type { Card } from '@iac/cards';
import { activatableAbilities, legalTargets, perform, power, scriptFor, toughness } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Segnalazioni del 24 e 25 dicembre 2026.

const land = (name: string, sub = name) => card({ name, typeLine: `Basic Land — ${sub}`, oracleText: `({T}: Add {${({ Swamp: 'B', Island: 'U', Mountain: 'R', Plains: 'W' } as Record<string, string>)[sub]}}.)` });
const [swamp, island, mountain, plains] = ['Swamp', 'Island', 'Mountain', 'Plains'].map((n) => land(n));
const gate = card({ name: 'Porta', typeLine: 'Land — Gate', oracleText: '{T}: Add {W}.' });
const golem = creature('Golem', 3, 3, '', { typeLine: 'Artifact Creature — Golem' });
const rock = card({ name: 'Pietra', typeLine: 'Artifact', oracleText: '{T}: Add {C}.' });
const bear = creature('Orso', 2, 2);
const elf = creature('Elfo', 1, 1, '', { typeLine: 'Creature — Elf' });
const full = (c: Card) => { expect(scriptFor(c).unsupported).toEqual([]); return c; };
const yes = (t: Table) => { t.act({ type: 'resolve', pick: ['yes'] }); t.resolve(); };
/** Le carte che la ricerca in corso propone. */
const found = (t: Table) => {
  const ch = t.choice();
  if (ch?.kind !== 'card') return [];
  return ch.ids.map((id) => t.g.players[0].library.find((o) => o.id === id)!.card.name).sort();
};
const attack = (t: Table, ids: number[], defender: number) => {
  t.act({ type: 'goToCombat' });
  t.act({ type: 'declareAttackers', attacks: ids.map((attacker) => ({ attacker, defender })) });
};
const logs = (t: Table, re: RegExp) => t.g.log.filter((l) => re.test(l.text)).length;

describe('ricerche con più parole', () => {
  const sphinx = creature('Sphinx Summoner', 3, 3, 'Flying\nWhen this creature enters, you may search your library for an artifact creature card, reveal it, put it into your hand, then shuffle.', { typeLine: 'Artifact Creature — Sphinx', manaCost: '{3}{U}{B}', cmc: 5 });
  cardTest('Sphinx Summoner', 'propone le creature artefatto e mette in mano quella scelta', (t) => {
    t.fieldN(swamp, 3); t.fieldN(island, 3);
    const g = t.top(golem); t.top(rock); t.top(bear);
    t.cast(full(sphinx));
    yes(t);
    expect(found(t)).toEqual(['Golem']);
    t.pick([g.id]);
    expect(t.handNames()).toEqual(['Golem']);
  }, { human: true });

  const search = (what: string) => `Search your library for ${what}, reveal it, put it into your hand, then shuffle.`;
  const pool = [golem, rock, bear, elf, gate, creature('Drago', 4, 4, '', { typeLine: 'Legendary Creature — Dragon', colors: ['R'] }), card({ name: 'Neve', typeLine: 'Snow Land', oracleText: '{T}: Add {C}.' })];
  const cases: [string, string, string[]][] = [
    ['Time of Need', 'a legendary creature card', ['Drago']],
    ["Sarkhan's Triumph", 'a Dragon creature card', ['Drago']],
    ['Eye of Ugin', 'a colorless creature card', ['Elfo', 'Golem', 'Orso']],
    ['Into the North', 'a snow land card', ['Neve']],
    ['Open the Gates', 'a basic land card or Gate card', ['Forest', 'Porta']],
    ['Moonsilver Key', 'an artifact card with a mana ability or a basic land card', ['Forest', 'Pietra']],
    ['Starfield Shepherd', 'a basic Plains card or a creature card with mana value 2 or less', ['Elfo', 'Golem', 'Orso', 'Plains']],
  ];
  for (const [name, what, want] of cases) cardTest(name, `cerca "${what}"`, (t) => {
    for (const c of pool) t.top(c);
    if (want.includes('Plains')) t.top(plains);
    t.castText(search(what));
    expect([...new Set(found(t))]).toEqual(want.includes('Elfo') && want.includes('Plains') ? ['Drago', ...want] : want);
  }, { human: true });
});

describe('scelte "you may" che riguardano l\'evento', () => {
  const forger = creature('The Everforger', 4, 5, 'Whenever you cast an artifact creature or Equipment spell, you may copy that spell. Do this only once each turn. (The copy becomes a token.)', { typeLine: 'Legendary Artifact Creature — Construct' });
  cardTest('The Everforger', 'copia la magia (la copia è una pedina), una volta per turno', (t) => {
    t.field(full(forger));
    t.cast(golem);
    yes(t);
    expect(t.fieldNames(0).filter((n) => n === 'Golem')).toHaveLength(2);
    expect(t.g.battlefield.filter((x) => x.obj.card.name === 'Golem' && (x.obj.token || x.obj.isToken))).toHaveLength(1);
    t.cast(golem);
    expect(t.choice()).toBeUndefined();
    expect(t.fieldNames(0).filter((n) => n === 'Golem')).toHaveLength(3);
  }, { human: true });
  cardTest('The Everforger', 'se rispondi no puoi ancora copiare la prossima', (t) => {
    t.field(forger);
    t.cast(golem);
    t.act({ type: 'resolve', pick: ['no'] }); t.resolve();
    expect(t.fieldNames(0).filter((n) => n === 'Golem')).toHaveLength(1);
    t.cast(golem);
    yes(t);
    expect(t.fieldNames(0).filter((n) => n === 'Golem')).toHaveLength(3);
  }, { human: true });
});

describe('Blackblade Reforged', () => {
  const blade = card({ name: 'Blackblade Reforged', typeLine: 'Legendary Artifact — Equipment', manaCost: '{2}', cmc: 2, oracleText: 'Equipped creature gets +1/+1 for each land you control.\nEquip legendary creature {3}\nEquip {7}' });
  const hero = creature('Eroe', 2, 5, '', { typeLine: 'Legendary Creature — Elf' });
  cardTest('Blackblade Reforged', 'con {3} si sceglie solo una creatura leggendaria, con {7} qualsiasi', (t) => {
    t.fieldN(mountain, 7);
    const [h, b, s] = [t.field(hero), t.field(bear), t.field(full(blade))];
    const [three, seven] = activatableAbilities(t.g, 0, t.perm(s)).map((x) => legalTargets(t.g, 0, x.ability.effects[0], s).map((r) => r.id));
    expect(three).toEqual([h.id]);
    expect(seven).toEqual([h.id, b.id]);
    t.activate(s, 0, { targets: [{ kind: 'perm', id: h.id }] });
    expect([power(t.perm(h)), toughness(t.perm(h))]).toEqual([9, 12]);
    t.field(mountain);
    t.castText('You gain 1 life.');
    expect(power(t.perm(h))).toBe(10);
  }, { human: true });
  cardTest('Blackblade Reforged', 'senza creature leggendarie resta solo il costo {7}', (t) => {
    t.fieldN(mountain, 7);
    t.field(bear);
    const s = t.field(blade);
    expect(activatableAbilities(t.g, 0, t.perm(s)).map((x) => x.ability.mana)).toEqual(['{7}']);
  });
  cardTest("Commander's Plate", 'con {3} si sceglie solo un comandante', (t) => {
    t.fieldN(mountain, 5);
    const [h] = [t.field(hero), t.field(bear)];
    h.isCommander = true;
    const s = t.field(card({ name: 'Piastra', typeLine: 'Artifact — Equipment', oracleText: 'Equip commander {3}\nEquip {5}' }));
    const ab = activatableAbilities(t.g, 0, t.perm(s))[0];
    expect(legalTargets(t.g, 0, ab.ability.effects[0], s).map((r) => r.id)).toEqual([h.id]);
  });
});

describe('"its controller" negli inneschi', () => {
  const ancestor = creature('Vengeful Ancestor', 3, 4, 'Flying\nWhenever this creature enters or attacks, goad target creature. (Until your next turn, that creature attacks each combat if able and attacks a player other than you if able.)\nWhenever a goaded creature attacks, it deals 1 damage to its controller.', { typeLine: 'Creature — Spirit Dragon', colors: ['R'] });
  const baeloth = creature('Baeloth Barrityl, Entertainer', 2, 5, "Creatures your opponents control with power less than Baeloth Barrityl's power are goaded. (They attack each combat if able and attack a player other than you if able.)", { typeLine: 'Legendary Creature — Elf Shaman' });
  cardTest('Vengeful Ancestor', 'ogni creatura provocata che attacca fa 1 danno a chi la controlla', (t) => {
    t.field(full(ancestor)); t.field(full(baeloth));
    const [a, b, c] = [t.field(elf, 1), t.field(elf, 1), t.field(bear, 1)];
    attack(t, [a.id, b.id, c.id], 2);
    t.resolve();
    expect(t.life(1)).toBe(38);
    expect(t.life(0)).toBe(40);
    expect(logs(t, /^Elfo infligge 1 danni a G1/)).toBe(2);
  }, { human: true, active: 1 });
  cardTest('Heat of Battle', '1 danno a chi controlla ogni creatura che blocca, poi il combattimento prosegue', (t) => {
    t.field(full(card({ name: 'Heat of Battle', typeLine: 'Enchantment', oracleText: "Whenever a creature blocks, this enchantment deals 1 damage to that creature's controller." })));
    const [a, b] = [t.field(elf, 1), t.field(elf, 1)];
    const [x, y] = [t.field(golem, 0), t.field(golem, 0)];
    attack(t, [a.id, b.id], 0);
    t.resolve();
    while (t.g.step === 'block' && t.g.waitingFor !== 0) t.act({ type: 'pass' });
    perform(t.g, 0, { type: 'declareBlockers', blocks: [{ attacker: a.id, blocker: x.id }, { attacker: b.id, blocker: y.id }] });
    t.resolve();
    expect(t.life(0)).toBe(38);
    expect(t.life(1)).toBe(40);
  }, { human: true, active: 1 });
  cardTest('Ankh of Mishra', "2 danni a chi controlla la terra entrata", (t) => {
    t.field(full(card({ name: 'Ankh', typeLine: 'Artifact', oracleText: "Whenever a land enters, ~ deals 2 damage to that land's controller." })));
    t.act({ type: 'playLand', card: t.hand(mountain).id });
    t.resolve();
    expect(t.life(0)).toBe(38);
  });
  cardTest('Fecundity', 'pesca chi controllava la creatura morta', (t) => {
    t.field(full(card({ name: 'Fecundity', typeLine: 'Enchantment', oracleText: "Whenever a creature dies, that creature's controller may draw a card." })));
    const n = t.g.players[1].hand.length;
    t.castText('Destroy target creature.', [{ kind: 'perm', id: t.field(bear, 1).id }]);
    expect(t.g.players[1].hand.length).toBe(n + 1);
  });
});

describe('una frase con dentro un\'altra ricerca', () => {
  const fury = spell('Destroy target artifact, enchantment, or land. If a land was destroyed this way, its controller may search their library for up to two basic land cards, put them onto the battlefield tapped, then shuffle. Otherwise, its controller may search their library for a basic land card, put it onto the battlefield tapped, then shuffle.', 'Furia');
  for (const [what, c, n] of [['una terra distrutta: due terre base', mountain, 2], ['un artefatto distrutto: una terra base', rock, 1]] as const) cardTest('Furia', `${what} per chi la controllava`, (t) => {
    const x = t.field(c, 1);
    t.cast(full(fury), { targets: [{ kind: 'perm', id: x.id }] });
    expect(t.onField(x)).toBe(false);
    expect(t.fieldNames(1)).toEqual(Array(n).fill('Forest'));
    expect(t.fieldNames(0)).toEqual([]);
    expect(t.g.battlefield.every((q) => q.tapped)).toBe(true);
  });
});

describe('ricerche di due carte diverse', () => {
  cardTest('Krosan Verge', 'una Foresta e una Pianura', (t) => {
    t.top(plains);
    const text = 'Search your library for a Forest card and a Plains card, put them onto the battlefield tapped, then shuffle.';
    t.cast(full(spell(text)));
    expect(t.fieldNames(0).sort()).toEqual(['Forest', 'Plains']);
    expect(t.g.battlefield.every((x) => x.tapped)).toBe(true);
  });
  cardTest('Axgard Armory', "un'Aura e un Equipaggiamento", (t) => {
    t.top(card({ name: 'Aura', typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature' }));
    t.top(card({ name: 'Spada', typeLine: 'Artifact — Equipment', oracleText: 'Equip {2}' }));
    t.cast(full(spell('Search your library for an Aura card and/or an Equipment card, reveal them, put them into your hand, then shuffle.')));
    expect(t.handNames().sort()).toEqual(['Aura', 'Spada']);
  });
  const col = (name: string, c: string) => creature(name, 1, 1, '', { colors: [c] as Card['colors'] });
  cardTest('Conflux', 'una carta per colore', (t) => {
    const all = [col('Bianca', 'W'), col('Blu', 'U'), col('Nera', 'B'), col('Rossa', 'R'), col('Verde', 'G')];
    for (const c of all) t.top(c);
    t.cast(full(spell('Search your library for a white card, a blue card, a black card, a red card, and a green card. Reveal those cards, put them into your hand, then shuffle.')));
    expect(t.handNames().sort()).toEqual(['Bianca', 'Blu', 'Nera', 'Rossa', 'Verde']);
  });
  cardTest('Shard Convergence', 'scegli tu una terra per tipo', (t) => {
    for (const c of [plains, island, swamp, mountain]) t.top(c);
    t.castText('Search your library for a Plains card, an Island card, a Swamp card, and a Mountain card. Reveal those cards, put them into your hand, then shuffle.');
    for (const n of ['Plains', 'Island', 'Swamp', 'Mountain']) {
      expect(found(t)).toEqual([n]);
      t.pick([(t.choice() as { ids: number[] }).ids[0]]);
    }
    expect(t.handNames()).toHaveLength(4);
  }, { human: true });
  cardTest('Gem of Becoming', "tre terre dall'abilità", (t) => {
    t.fieldN(mountain, 3);
    for (const c of [island, swamp, mountain]) t.top(c);
    const g = t.field(full(card({ name: 'Gemma', typeLine: 'Artifact', oracleText: '{3}, {T}, Sacrifice ~: Search your library for an Island card, a Swamp card, and a Mountain card. Reveal those cards, put them into your hand, then shuffle.' })));
    t.activate(g);
    expect(t.handNames().sort()).toEqual(['Island', 'Mountain', 'Swamp']);
  });
  for (const nissa of [false, true]) cardTest("Nissa's Triumph", nissa ? 'con Nissa tre terre' : 'due Foreste base', (t) => {
    if (nissa) t.perm(t.field(card({ name: 'Nissa', typeLine: 'Legendary Planeswalker — Nissa', oracleText: '' }))).loyalty = 5;
    t.castText('Search your library for up to two basic Forest cards. If you control a Nissa planeswalker, instead search your library for up to three land cards. Reveal those cards, put them into your hand, then shuffle.');
    expect(t.handNames()).toHaveLength(nissa ? 3 : 2);
  });
  for (const n of [0, 2]) cardTest('Tithe', n ? 'due Pianure se il bersaglio ha più terre' : 'una Pianura', (t) => {
    t.top(plains); t.top(plains); t.fieldN(mountain, n, 1);
    t.castText('Search your library for a Plains card. If target opponent controls more lands than you, you may search your library for an additional Plains card. Reveal those cards, put them into your hand, then shuffle.', [{ kind: 'player', id: 1 }]);
    expect(t.handNames()).toEqual(Array(n || 1).fill('Plains'));
  });
  const grow = spell('Kicker {2} (You may pay an additional {2} as you cast this spell.)\nSearch your library for a basic land card, put it onto the battlefield, then shuffle. If this spell was kicked, instead search your library for two basic land cards, put them onto the battlefield, then shuffle.', 'Grow from the Ashes', false, { manaCost: '{0}' });
  for (const kicked of [false, true]) cardTest('Grow from the Ashes', kicked ? 'con il potenziamento due terre' : 'una terra', (t) => {
    t.fieldN(mountain, 2);
    t.cast(full(grow), { kicked });
    expect(t.fieldNames(0).filter((n) => n === 'Forest')).toHaveLength(kicked ? 2 : 1);
  });
  const aang = spell('Kicker {2} (You may pay an additional {2} as you cast this spell.)\nSearch your library for a basic land card. If this spell was kicked, instead search your library for a basic land card and a Shrine card. Reveal those cards, put them into your hand, then shuffle.\nYou gain 2 life.', "Aang's Journey", false, { manaCost: '{0}' });
  for (const kicked of [false, true]) cardTest("Aang's Journey", kicked ? 'con il potenziamento anche un Sacrario' : 'una terra base', (t) => {
    t.fieldN(mountain, 2);
    t.top(card({ name: 'Sacrario', typeLine: 'Legendary Enchantment — Shrine', oracleText: '' }));
    t.cast(full(aang), { kicked });
    expect(t.handNames().sort()).toEqual(kicked ? ['Forest', 'Sacrario'] : ['Forest']);
    expect(t.life(0)).toBe(42);
  });
});

describe('Edric', () => {
  cardTest('Edric, Spymaster of Trest', 'pesca chi controlla la creatura che ha fatto danno, anche se non è chi controlla Edric', (t) => {
    t.field(full(creature('Edric', 2, 2, 'Whenever a creature deals combat damage to one of your opponents, its controller may draw a card.')));
    const a = t.field(elf, 1);
    const n = t.g.players[1].hand.length;
    attack(t, [a.id], 2);
    for (let i = 0; i < 10 && t.g.step === 'block'; i++) t.act(t.g.stack.length ? (t.g.stack.at(-1)!.controller === t.g.waitingFor ? { type: 'resolve' } : { type: 'pass' }) : { type: 'declareBlockers', blocks: [] });
    t.resolve();
    expect(t.life(2)).toBe(39);
    expect(t.g.players[1].hand.length).toBe(n + 1);
  }, { active: 1 });
});
