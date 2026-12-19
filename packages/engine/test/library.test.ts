import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "Grimorio" (src/mechanics/library.ts).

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
const inHand = (g: GameState, cd: Card, owner = 0) => {
  const o = obj(g, cd, owner);
  g.players[owner].hand.push(o);
  return o;
};
const bear = (name: string, cmc = 2) => card({ name, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2', cmc });
const LAND = card({ name: 'Terra', typeLine: 'Land', oracleText: '' });

describe('Grimorio', () => {
  it('"Look at the top four cards… Put one into your hand and the rest on the bottom"', () => {
    const g = game();
    const before = g.players[0].library.length;
    const top4 = g.players[0].library.slice(0, 4);
    cast(g, 'Look at the top four cards of your library. Put one of them into your hand and the rest on the bottom of your library in any order.');
    expect(g.players[0].hand.length).toBe(1);
    expect(top4).toContain(g.players[0].hand[0]);
    expect(g.players[0].library.length).toBe(before - 1);
    expect(g.players[0].library.slice(-3).every((o) => top4.includes(o))).toBe(true);
  });

  it('"Put target creature on top of its owner\'s library"', () => {
    const g = game();
    const a = onField(g, bear('A'), 1);
    cast(g, "Put target creature on top of its owner's library.", [{ kind: 'perm', id: a.id }]);
    expect(g.players[1].library[0]).toBe(a);
  });
});
