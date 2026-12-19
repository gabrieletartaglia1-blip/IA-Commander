import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "Segnalini" (src/mechanics/counters.ts): le sostituzioni valgono per ogni segnalino +1/+1.

const card = (p: Partial<Card> & { name: string; typeLine: string; oracleText: string }): Card => ({
  id: p.name, manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '2020-01-01', ...p,
});
const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
const onField = (g: GameState, cd: Card, owner = 0) => {
  const o = obj(g, cd, owner);
  g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
  return o;
};

function game(): GameState {
  const forest = idx.get('Forest')!;
  const decks = [0, 1, 2, 3].map((i) => ({ name: `G${i}`, isHuman: false, commanders: [idx.get('Tatyova, Benthic Druid')!], cards: Array.from({ length: 40 }, () => forest) }));
  const g = createGame(decks, 42);
  g.active = 0;
  g.waitingFor = 0;
  g.step = 'main1';
  g.battlefield = [];
  for (const p of g.players) p.hand = [];
  return g;
}
const resolveAll = (g: GameState) => {
  for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
};
const cast = (g: GameState, text: string, targets: { kind: 'perm'; id: number }[] = []) => {
  const c = obj(g, card({ name: `Magia ${g.nextId}`, typeLine: 'Sorcery', oracleText: text }));
  expect(scriptFor(c.card).unsupported).toEqual([]);
  g.players[0].hand.push(c);
  perform(g, 0, { type: 'cast', card: c.id, targets });
  resolveAll(g);
};
const permOf = (g: GameState, o: CardObject) => g.battlefield.find((x) => x.obj.id === o.id)!;

const SCALES = card({ name: 'Scaglie', typeLine: 'Enchantment', oracleText: 'If one or more +1/+1 counters would be put on a creature you control, that many plus one +1/+1 counters are put on it instead.' });
const bear = () => card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' });

describe('Segnalini: sostituzioni', () => {
  it('una creatura che entra con segnalini ne riceve uno in più', () => {
    const g = game();
    onField(g, SCALES);
    const c = obj(g, card({ name: 'Idra', manaCost: '', typeLine: 'Creature — Hydra', oracleText: 'This creature enters with two +1/+1 counters on it.', power: '0', toughness: '0' }));
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    expect(permOf(g, c).counters).toBe(3);
  });

  it('proliferare passa dalle sostituzioni', () => {
    const g = game();
    onField(g, SCALES);
    const b = onField(g, bear());
    permOf(g, b).counters = 1;
    cast(g, 'Proliferate.');
    expect(permOf(g, b).counters).toBe(3);
  });

  it('"Put a +1/+1 counter on each Bear creature you control" con le sostituzioni', () => {
    const g = game();
    onField(g, SCALES);
    const b = onField(g, bear());
    cast(g, 'Put a +1/+1 counter on each Bear creature you control.');
    expect(permOf(g, b).counters).toBe(2);
  });
});

const pickId = (g: GameState, why: string, id: number) => {
  const top = g.stack.at(-1)!;
  expect(top.choice?.kind === 'opt' && top.choice.why).toBe(why);
  const ids = top.choice?.kind === 'opt' ? top.choice.ids ?? [] : [];
  perform(g, 0, { type: 'resolve', pick: [ids.indexOf(id)] });
  resolveAll(g);
};

describe('Segnalini: distribuire, scegliere, togliere', () => {
  it('"Distribute three +1/+1 counters": uno alla volta, con le sostituzioni', () => {
    const g = game();
    g.players[0].isHuman = true;
    onField(g, SCALES);
    const a = onField(g, bear());
    const b = onField(g, bear());
    cast(g, 'Distribute three +1/+1 counters among one, two, or three target creatures you control.');
    pickId(g, 'distCtr21', a.id);
    pickId(g, 'distCtr21', a.id);
    pickId(g, 'distCtr21', b.id);
    expect(permOf(g, a).counters).toBe(4);
    expect(permOf(g, b).counters).toBe(2);
    expect(g.stack.length).toBe(0);
  });

  it('"Put two +1/+1 counters on a creature you control": l\'umano sceglie', () => {
    const g = game();
    g.players[0].isHuman = true;
    const a = onField(g, bear());
    const b = onField(g, bear());
    cast(g, 'Put two +1/+1 counters on a creature you control.');
    pickId(g, 'ctrChoose23', b.id);
    expect(permOf(g, b).counters).toBe(2);
    expect(permOf(g, a).counters ?? 0).toBe(0);
  });

  it('"Remove a counter from target permanent": si sceglie il tipo', () => {
    const g = game();
    g.players[0].isHuman = true;
    const a = onField(g, bear());
    permOf(g, a).counters = 2;
    permOf(g, a).named = { oil: 3 };
    cast(g, 'Remove a counter from target permanent.', [{ kind: 'perm', id: a.id }]);
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.options).toEqual(['+1/+1', 'oil']);
    perform(g, 0, { type: 'resolve', pick: [1] });
    expect(permOf(g, a).named?.oil).toBe(2);
    expect(permOf(g, a).counters).toBe(2);
  });

  it('"Move a +1/+1 counter from ~ onto another target creature"', () => {
    const g = game();
    const a = onField(g, card({ name: 'Mentore', typeLine: 'Creature — Human', oracleText: '{T}: Move a +1/+1 counter from this creature onto another target creature.', power: '1', toughness: '1' }));
    const b = onField(g, bear());
    permOf(g, a).counters = 2;
    perform(g, 0, { type: 'activate', perm: a.id, ability: 0, targets: [{ kind: 'perm', id: b.id }] });
    resolveAll(g);
    expect(permOf(g, a).counters).toBe(1);
    expect(permOf(g, b).counters).toBe(1);
  });
});
