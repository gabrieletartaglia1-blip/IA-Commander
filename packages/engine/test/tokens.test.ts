import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { effectDef } from '../src/mechanics/registry.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "Pedine" (src/mechanics/tokens.ts): raddoppi uguali per ogni effetto che crea pedine.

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
const cast = (g: GameState, text: string) => {
  const c = obj(g, card({ name: `Magia ${g.nextId}`, typeLine: 'Sorcery', oracleText: text }));
  expect(scriptFor(c.card).unsupported).toEqual([]);
  g.players[0].hand.push(c);
  perform(g, 0, { type: 'cast', card: c.id });
  resolveAll(g);
};
const named = (g: GameState, re: RegExp) => g.battlefield.filter((x) => x.controller === 0 && re.test(x.obj.card.name));

const DOUBLER = card({ name: 'Raddoppio', typeLine: 'Enchantment', oracleText: 'If an effect would create one or more tokens under your control, it creates twice that many of those tokens instead.' });
const TRIPLER = card({ name: 'Triplo', typeLine: 'Legendary Creature — God', oracleText: 'If one or more creature tokens would be created under your control, three times that many of those tokens are created instead.', power: '3', toughness: '3' });

describe('Pedine: raddoppi', () => {
  it('il raddoppio vale anche per Tesori e Sangue', () => {
    const g = game();
    onField(g, DOUBLER);
    cast(g, 'Create a Treasure token.');
    expect(named(g, /^Tesoro/)).toHaveLength(2);
    cast(g, 'Create two Blood tokens.');
    expect(named(g, /^Blood/)).toHaveLength(4);
  });

  it('il triplo delle sole creature non vale per le pedine artefatto', () => {
    const g = game();
    onField(g, TRIPLER);
    cast(g, 'Create two Blood tokens.');
    expect(named(g, /^Blood/)).toHaveLength(2);
    cast(g, 'Create a 1/1 white Soldier creature token.');
    expect(named(g, /^Soldier/)).toHaveLength(3);
  });

  it('i Tesori TAPpati raddoppiati sono tutti TAPpati', () => {
    const g = game();
    onField(g, DOUBLER);
    cast(g, 'Create two tapped Treasure tokens.');
    const ts = named(g, /^Tesoro/);
    expect(ts).toHaveLength(4);
    expect(ts.every((x) => x.tapped)).toBe(true);
  });

  it('il d20 fa avanzare il generatore casuale', () => {
    const g = game();
    const src = onField(g, card({ name: 'Drago', typeLine: 'Creature — Dragon', oracleText: '', power: '4', toughness: '4' }));
    const before = g.rngState;
    effectDef('d20Treasure')!.resolve({ state: g, player: 0, source: src, e: { kind: 'c9', id: 'd20Treasure' }, target: undefined, item: undefined });
    expect(g.rngState).not.toBe(before);
    expect(named(g, /^Tesoro/).length).toBeGreaterThan(0);
  });
});

describe('Pedine: copie', () => {
  const castT = (g: GameState, text: string, id: number) => {
    const c = obj(g, card({ name: `Magia ${g.nextId}`, typeLine: 'Sorcery', oracleText: text }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'perm', id }] });
    resolveAll(g);
  };

  it('copia non leggendaria di una creatura', () => {
    const g = game();
    const a = onField(g, card({ name: 'Eroe', typeLine: 'Legendary Creature — Human', oracleText: '', power: '2', toughness: '2' }), 1);
    castT(g, "Create a token that's a copy of target creature, except it isn't legendary.", a.id);
    const t = g.battlefield.find((x) => x.controller === 0 && x.obj.isToken);
    expect(t).toBeDefined();
    expect(t!.obj.card.typeLine.startsWith('Legendary')).toBe(false);
  });
});
