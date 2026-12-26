import { describe, expect } from 'vitest';
import { decide, power, scriptFor, toughness } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Seconda serie di segnalazioni del 26 dicembre 2026.

const emulator = creature('Stratagem Emulator', 2, 1, 'When this creature dies, create X 1/1 colorless Borg artifact creature tokens, where X is its power.', { typeLine: 'Artifact Creature — Borg' });
const borgs = (t: Table) => t.g.battlefield.filter((x) => x.controller === 0 && x.obj.card.name.startsWith('Borg'));

describe('Stratagem Emulator', () => {
  for (const counters of [0, 3]) cardTest('Stratagem Emulator', `crea ${2 + counters} Borg quando muore per danno`, (t) => {
    const e = t.field(emulator, 0, { counters });
    t.castText(`~ deals ${1 + counters} damage to target creature.`, [{ kind: 'perm', id: e.id }]);
    t.resolve();
    expect(t.onField(e)).toBe(false);
    expect(borgs(t)).toHaveLength(2 + counters);
  });
  cardTest('Stratagem Emulator', 'crea 2 Borg quando la uccide un\'abilità avversaria', (t) => {
    const e = t.field(emulator);
    const b = t.field(card({ name: 'Walking Ballista', typeLine: 'Artifact Creature — Construct', power: '0', toughness: '0', oracleText: 'Remove a +1/+1 counter from this creature: It deals 1 damage to any target.' }), 1, { counters: 3 });
    t.act({ type: 'activate', perm: b.id, ability: 0, targets: [{ kind: 'perm', id: e.id }] });
    t.resolve();
    expect(t.onField(e)).toBe(false);
    expect(borgs(t)).toHaveLength(2);
  }, { active: 1, human: true });
});

const station = "Station (Tap another creature you control: Put charge counters equal to its power on this Spacecraft. Station only as a sorcery. It's an artifact creature at 7+.)";
const cube = card({ name: 'Class-4 Tactical Cube', typeLine: 'Artifact — Spacecraft', manaCost: '{0}', power: '4', toughness: '4', oracleText: `When this Spacecraft enters, create two 1/1 colorless Borg artifact creature tokens.\n${station}\n7+ | Flying\nArtifact creatures you control get +1/+1.` });
const node = creature('Supplementation Node', 2, 2, 'Artifact creatures you control have "Whenever this creature deals combat damage to a player, put a +1/+1 counter on it."', { typeLine: 'Artifact Creature — Borg' });

describe('Class-4 Tactical Cube', () => {
  cardTest('Class-4 Tactical Cube', 'dà +1/+1 solo con 7 o più segnalini carica', (t) => {
    const c = t.cast(cube);
    t.resolve();
    expect(borgs(t).map((x) => [power(x), toughness(x)])).toEqual([[1, 1], [1, 1]]);
    for (const [n, p] of [[6, 1], [7, 2], [3, 1]]) {
      c.charge = n;
      t.castText('You gain 1 life.');
      expect(borgs(t).map((x) => power(x))).toEqual([p, p]);
    }
  });
  cardTest('The Seriema', "l'indistruttibilità vale solo dalla soglia in su", () => {
    const s = scriptFor(card({ name: 'The Seriema', typeLine: 'Legendary Artifact — Spacecraft', power: '5', toughness: '5', oracleText: `${station}\n7+ | Flying\nOther tapped legendary creatures you control have indestructible.` }));
    expect(s.x11!.anth18).toContain('tier29:{"min":7}');
  });
  cardTest('Joraga Treespeaker', 'gli Elfi hanno mana solo dal livello 5', () => {
    const s = scriptFor(creature('Joraga Treespeaker', 1, 1, 'Level up {1}{G}\nLEVEL 1-4\n1/2\n{T}: Add {G}{G}.\nLEVEL 5+\n1/4\nElves you control have "{T}: Add {G}{G}."'));
    expect(JSON.parse(String(s.x11!.anthG19))[0].c).toBe('g18:k29:tier29:{"min":5}');
  });
});

describe('pedine Borg', () => {
  cardTest('Supplementation Node', "l'abilità data alle pedine è gestita e funziona", (t) => {
    t.field(node);
    t.cast(cube);
    t.resolve();
    t.castText('You gain 1 life.');
    const b = borgs(t);
    for (const x of b) expect([x.obj.card.oracleText, scriptFor(x.obj.card).unsupported]).toEqual([expect.stringContaining('deals combat damage'), []]);
    b[0].enteredTurn = -1;
    t.act({ type: 'goToCombat' });
    t.act({ type: 'declareAttackers', attacks: [{ attacker: b[0].obj.id, defender: 1 }] });
    for (let i = 0; i < 12 && t.g.step === 'block'; i++) t.act(t.g.stack.length ? (t.g.stack.at(-1)!.controller === t.g.waitingFor ? { type: 'resolve' } : { type: 'pass' }) : { type: 'declareBlockers', blocks: [] });
    t.resolve();
    expect(t.life(1)).toBe(39);
    expect(t.perm(b[0].obj).counters).toBe(1);
  });
});

describe("terre che ne riprendono un'altra", () => {
  const turf = card({ name: 'Gruul Turf', typeLine: 'Land', oracleText: "This land enters tapped.\nWhen this land enters, return a land you control to its owner's hand.\n{T}: Add {R}{G}." });
  const karoo = card({ name: 'Karoo', typeLine: 'Land', oracleText: "This land enters tapped.\nWhen this land enters, sacrifice it unless you return an untapped Plains you control to its owner's hand.\n{T}: Add {C}{W}." });
  const lotus = card({ name: 'Lotus Field', typeLine: 'Land', oracleText: 'Hexproof\nThis land enters tapped.\nWhen this land enters, sacrifice two lands.\n{T}: Add three mana of any one color.' });
  const forest = card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' });
  const plains = card({ name: 'Plains', typeLine: 'Basic Land — Plains', oracleText: '({T}: Add {W}.)' });
  /** La terra che l'IA gioca con queste in mano e queste in campo. */
  const plays = (t: Table, hand: ReturnType<typeof card>[], field: ReturnType<typeof card>[]) => {
    for (const c of field) t.field(c, 1);
    const os = hand.map((c) => t.hand(c, 1));
    const a = decide(t.g, 1);
    return a.type === 'playLand' ? os.find((o) => o.id === a.card)!.card.name : undefined;
  };
  for (const [hand, field, want, what] of [
    [[turf], [], undefined, 'da sola aspetta'],
    [[turf, forest], [], 'Forest', "prima gioca l'altra terra"],
    [[turf], [forest], 'Gruul Turf', "con un'altra terra in campo si gioca"],
    [[karoo], [forest], undefined, 'Karoo aspetta una Pianura'],
    [[karoo], [plains], 'Karoo', 'Karoo con una Pianura si gioca'],
    [[lotus], [forest], undefined, 'Lotus Field aspetta due terre'],
    [[lotus], [forest, plains], 'Lotus Field', 'Lotus Field con due terre si gioca'],
  ] as const) cardTest(want ?? hand[0].name, what, (t) => {
    expect(plays(t, [...hand], [...field])).toBe(want);
  }, { active: 1 });
});
