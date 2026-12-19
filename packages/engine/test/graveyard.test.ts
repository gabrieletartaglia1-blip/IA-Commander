import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "Cimitero" (src/mechanics/graveyard.ts).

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

const bear = (name = 'Orso') => card({ name, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2', cmc: 2 });
const inGrave = (g: GameState, cd: Card, owner = 0) => { const o = obj(g, cd, owner); g.players[owner].graveyard.push(o); return o; };

describe('Cimitero', () => {
  it('scelta del giocatore: riprende in mano la carta scelta', () => {
    const g = game();
    g.players[0].isHuman = true;
    const a = inGrave(g, bear('Uno'));
    const b = inGrave(g, bear('Due'));
    cast(g, 'Return target Bear card from your graveyard to your hand.');
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('grave16:0');
    const opts = top.choice?.kind === 'opt' ? top.choice.ids ?? [] : [];
    perform(g, 0, { type: 'resolve', pick: [opts.indexOf(b.id)] });
    resolveAll(g);
    expect(g.players[0].hand.map((o) => o.id)).toEqual([b.id]);
    expect(g.players[0].graveyard.map((o) => o.id)).toContain(a.id);
  });

  it('"from a single graveyard": tutte dallo stesso cimitero', () => {
    const g = game();
    g.players[0].isHuman = true;
    const x = inGrave(g, bear('X'), 1);
    const y = inGrave(g, bear('Y'), 2);
    cast(g, 'Exile up to two target cards from a single graveyard.');
    const top = g.stack.at(-1)!;
    const ids = top.choice?.kind === 'opt' ? top.choice.ids ?? [] : [];
    perform(g, 0, { type: 'resolve', pick: [ids.indexOf(x.id), ids.indexOf(y.id)] });
    resolveAll(g);
    expect(g.players[1].exile.map((o) => o.id)).toEqual([x.id]);
    expect(g.players[2].graveyard.map((o) => o.id)).toEqual([y.id]);
  });

  it('l\'IA non rianima una creatura che la ucciderebbe', () => {
    const g = game();
    g.players[0].life = 5;
    inGrave(g, card({ name: 'Enorme', typeLine: 'Creature — Eldrazi', oracleText: '', power: '15', toughness: '15', cmc: 15 }), 1);
    const small = inGrave(g, bear('Piccolo'), 2);
    cast(g, 'Put target creature card from a graveyard onto the battlefield under your control.');
    expect(g.players[0].life).toBe(3);
    expect(g.battlefield.some((x) => x.obj.id === small.id && x.controller === 0)).toBe(true);
  });

  it('"Each player shuffles their graveyard into their library"', () => {
    const g = game();
    for (const i of [0, 1, 2, 3]) inGrave(g, bear(), i);
    const before = g.players.map((q) => q.library.length);
    cast(g, 'Each player shuffles their graveyard into their library.');
    g.players.forEach((q, i) => expect(q.library.length).toBe(before[i] + 1));
    expect(g.players[1].graveyard).toHaveLength(0);
  });
});
