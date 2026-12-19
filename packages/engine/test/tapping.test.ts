import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "TAPpare e STAPpare" (src/mechanics/tapping.ts).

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

describe('TAPpare e STAPpare', () => {
  it('"Untap all creatures you control" STAPpa solo le tue creature', () => {
    const g = game();
    const a = onField(g, bear('A'));
    const b = onField(g, bear('B'), 1);
    const l = onField(g, LAND);
    for (const o of [a, b, l]) permOf(g, o).tapped = true;
    cast(g, 'Untap all creatures you control.');
    expect([a, b, l].map((o) => permOf(g, o).tapped)).toEqual([false, true, true]);
  });

  it('"Tap all creatures target player controls"', () => {
    const g = game();
    const a = onField(g, bear('A'), 1);
    const l = onField(g, LAND, 1);
    const mine = onField(g, bear('Mia'));
    const c = obj(g, card({ name: 'Ghiaccio', typeLine: 'Sorcery', oracleText: 'Tap all creatures target player controls.' }));
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'player', id: 1 } as never] });
    resolveAll(g);
    expect([a, l, mine].map((o) => permOf(g, o).tapped)).toEqual([true, false, false]);
  });

  it('"Tap up to two target creatures": l\'umano sceglie', () => {
    const g = game();
    g.players[0].isHuman = true;
    const a = onField(g, bear('A'), 1);
    const b = onField(g, bear('B'), 2);
    cast(g, 'Tap up to two target creatures.');
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('tapUpTo12');
    const ids = top.choice?.kind === 'opt' ? top.choice.ids ?? [] : [];
    perform(g, 0, { type: 'resolve', pick: [ids.indexOf(b.id)] });
    resolveAll(g);
    expect([a, b].map((o) => permOf(g, o).tapped)).toEqual([false, true]);
  });
});
