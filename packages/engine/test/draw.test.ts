import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "Pescare e scartare" (src/mechanics/draw.ts).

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

describe('Pescare e scartare', () => {
  it('Wheel: ogni giocatore scarta la mano e pesca sette carte', () => {
    const g = game();
    inHand(g, bear('A'), 1);
    inHand(g, bear('B'), 1);
    cast(g, 'Each player discards their hand, then draws seven cards.');
    expect(g.players.map((q) => q.hand.length)).toEqual([7, 7, 7, 7]);
    expect(g.players[1].graveyard.map((o) => o.card.name)).toEqual(['A', 'B']);
  });

  it('"Each player draws a card, then discards a card": la mano resta uguale', () => {
    const g = game();
    for (const q of g.players) inHand(g, bear(`B${q.id}`), q.id);
    cast(g, 'Each player draws a card, then discards a card.');
    expect(g.players.map((q) => q.hand.length)).toEqual([1, 1, 1, 1]);
    expect(g.players.map((q) => q.graveyard.length)).toEqual([2, 1, 1, 1]);
  });

  it('"Discard your hand, then draw that many cards plus one"', () => {
    const g = game();
    inHand(g, bear('A'));
    inHand(g, bear('B'));
    cast(g, 'Discard your hand, then draw that many cards plus one.');
    expect(g.players[0].hand.length).toBe(3);
    expect(g.players[0].graveyard.map((o) => o.card.name)).toEqual(expect.arrayContaining(['A', 'B']));
  });

  it('frugare: l\'umano sceglie cosa scartare e ripesca altrettante carte', () => {
    const g = game();
    g.players[0].isHuman = true;
    const a = inHand(g, bear('A'));
    const b = inHand(g, bear('B'));
    cast(g, 'Discard up to two cards, then draw that many cards.');
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('rummage18');
    const ids = top.choice?.kind === 'opt' ? top.choice.ids ?? [] : [];
    perform(g, 0, { type: 'resolve', pick: [ids.indexOf(a.id)] });
    resolveAll(g);
    expect(g.players[0].hand).toContain(b);
    expect(g.players[0].hand.length).toBe(2);
    expect(g.players[0].graveyard).toContain(a);
  });

  it('"Draw three cards, then discard one of them": si scarta solo tra le pescate', () => {
    const g = game();
    const keep = inHand(g, LAND);
    cast(g, 'Draw three cards, then discard one of them.');
    expect(g.players[0].hand.length).toBe(3);
    expect(g.players[0].hand).toContain(keep);
  });

  it('tramare: se scarta una non terra, la creatura prende un segnalino +1/+1', () => {
    const g = game();
    g.players[0].isHuman = true;
    const spy = onField(g, card({ name: 'Spia', typeLine: 'Creature — Rogue', oracleText: '', power: '1', toughness: '1' }));
    const b = inHand(g, bear('A'));
    g.stack.push({ id: g.nextId++, kind: 'trigger', source: spy, controller: 0, effects: [{ kind: 'c9', id: 'connive11' }], text: 'trama' });
    perform(g, 0, { type: 'resolve' });
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('connive11');
    const ids = top.choice?.kind === 'opt' ? top.choice.ids ?? [] : [];
    perform(g, 0, { type: 'resolve', pick: [ids.indexOf(b.id)] });
    resolveAll(g);
    expect(g.players[0].graveyard).toContain(b);
    expect(permOf(g, spy).counters).toBe(1);
  });

  it("Follia: la carta scartata passa dall'esilio e si può lanciare", () => {
    const g = game();
    inHand(g, card({ name: 'Folle', typeLine: 'Instant', oracleText: 'Draw a card.\nMadness {1}{R}', cmc: 3 }));
    cast(g, 'Discard your hand, then draw that many cards.');
    // Senza mana l'IA non la lancia: passa dalla Follia e finisce nel cimitero.
    expect(g.log.map((l) => l.text)).toContain('Si innesca Folle.');
    expect(g.players[0].graveyard.map((o) => o.card.name)).toContain('Folle');
  });
});
