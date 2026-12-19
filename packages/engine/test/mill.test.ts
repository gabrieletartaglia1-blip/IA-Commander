import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, parseEffectSentence, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "Macinare" (src/mechanics/mill.ts): lettura delle frasi ed esecuzione.

const card = (p: Partial<Card> & { name: string; typeLine: string; oracleText: string }): Card => ({
  id: p.name, manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '2020-01-01', ...p,
});
const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });

function game(human: boolean): GameState {
  const forest = idx.get('Forest')!;
  const decks = [0, 1, 2, 3].map((i) => ({ name: `G${i}`, isHuman: human && i === 0, commanders: [idx.get('Tatyova, Benthic Druid')!], cards: Array.from({ length: 40 }, () => forest) }));
  const g = createGame(decks, 42);
  g.active = 0;
  g.waitingFor = 0;
  g.step = 'main1';
  g.battlefield = [];
  for (const p of g.players) { p.hand = []; p.graveyard = []; }
  return g;
}
const resolveAll = (g: GameState) => {
  for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
};
const sorcery = (g: GameState, text: string) => {
  const c = obj(g, card({ name: 'Macina', typeLine: 'Sorcery', oracleText: text }));
  expect(scriptFor(c.card).unsupported).toEqual([]);
  g.players[0].hand.push(c);
  return c;
};

describe('Macinare: lettura delle frasi', () => {
  it('ogni frase dà lo stesso effetto di prima', () => {
    expect(parseEffectSentence('That player mills that many cards.')).toEqual([{ kind: 'c9', id: 'thatPlayerMillsThatMuch' }]);
    expect(parseEffectSentence('Mill three cards. You may put a land card from among them into your hand.')).toEqual([{ kind: 'c9', id: 'millTakeLand', n: 3 }]);
    expect(parseEffectSentence("Target player mills cards equal to the sacrificed creature's power.")).toEqual([{ kind: 'c9', id: 'millSacPower', target: 'player' }]);
    expect(parseEffectSentence('Each player mills two cards.')).toEqual([{ kind: 'c9', id: 'eachMill16', n: 2 }]);
    expect(parseEffectSentence('Target opponent mills half their library, rounded up.')).toEqual([{ kind: 'c9', id: 'millHalf21', target: 'opponent', m: 1 }]);
    expect(parseEffectSentence('Mill six cards. Put up to two artifact cards from among them into your hand.')).toEqual([{ kind: 'c9', id: 'millPick22', n: 6, m: 2, s: '{"sp":"artifact","ctr":false,"must":false}' }]);
    expect(parseEffectSentence('Mill two cards, then you may return a creature card milled this way to your hand.')).toEqual([{ kind: 'c9', id: 'millPick22', n: 2, m: 1, s: '{"sp":"creature","ctr":false,"must":false}' }]);
    expect(parseEffectSentence('Mill five cards. Put all creature and land cards from among them into your hand.')).toEqual([{ kind: 'c9', id: 'millPick22', n: 5, m: 1, s: '{"sp":"creature or land","ctr":false,"must":true,"all":1}' }]);
  });
});

describe('Macinare: esecuzione', () => {
  it('"Each player mills two cards"', () => {
    const g = game(false);
    const c = sorcery(g, 'Each player mills two cards.');
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    for (const p of g.players) expect(p.graveyard.filter((o) => o.card.name === 'Forest')).toHaveLength(2);
  });

  it('"rounded up": metà grimorio per eccesso', () => {
    const g = game(false);
    g.players[1].library.splice(5);
    const c = sorcery(g, 'Target opponent mills half their library, rounded up.');
    perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(g.players[1].graveyard).toHaveLength(3);
    expect(g.players[1].library).toHaveLength(2);
  });

  it('scelta del giocatore tra le carte macinate', () => {
    const g = game(true);
    const bear = obj(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }));
    g.players[0].library.unshift(bear);
    const c = sorcery(g, 'Mill three cards. You may put a creature card from among them into your hand.');
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('millPick22');
    perform(g, 0, { type: 'resolve', pick: [0] });
    resolveAll(g);
    expect(g.players[0].hand.map((o) => o.id)).toEqual([bear.id]);
    expect(g.players[0].graveyard.filter((o) => o.card.name === 'Forest')).toHaveLength(2);
  });

  it('con Dauthi Voidwalker di un avversario le carte macinate vanno in esilio', () => {
    const g = game(false);
    const dauthi = obj(g, card({ name: 'Dauthi', typeLine: 'Creature — Shade', oracleText: "If a card would be put into an opponent's graveyard from anywhere, instead exile it with a void counter on it.", power: '3', toughness: '2' }), 1);
    g.battlefield.push({ obj: dauthi, controller: 1, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    const c = sorcery(g, 'Each player mills two cards.');
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    expect(g.players[1].graveyard.filter((o) => o.card.name === 'Forest')).toHaveLength(2);
    for (const i of [0, 2, 3]) {
      expect(g.players[i].graveyard.filter((o) => o.card.name === 'Forest')).toHaveLength(0);
      expect(g.players[i].exile.filter((o) => o.card.name === 'Forest')).toHaveLength(2);
    }
  });
});
