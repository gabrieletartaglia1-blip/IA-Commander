import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "Danno" (src/mechanics/damage.ts): bruciare e lottare.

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

const crit = (name: string, pw: number, tg: number, text = '') => card({ name, typeLine: 'Creature — Beast', oracleText: text, power: String(pw), toughness: String(tg) });

describe('Danno', () => {
  // Lancia la creatura e risolve il suo innesco "entra" con il bersaglio dato.
  const castCreature = (g: GameState, cd: Card, victim: CardObject) => {
    const c = obj(g, cd);
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [] });
    for (let i = 0; i < 50 && g.stack.length; i++) {
      const top = g.stack.at(-1)!;
      if (top.controller !== g.waitingFor) perform(g, g.waitingFor, { type: 'pass' });
      else perform(g, g.waitingFor, { type: 'resolve', ...(top.kind === 'trigger' && { targets: [{ kind: 'perm' as const, id: victim.id }] }) });
    }
    return c;
  };

  it('lottare: ognuna infligge all\'altra danno pari alla sua forza', () => {
    const g = game();
    const b = onField(g, crit('Piccola', 2, 2), 1);
    const a = castCreature(g, crit('Grande', 4, 4, "When ~ enters, ~ fights target creature you don't control."), b);
    expect(g.players[1].graveyard).toContain(b);
    expect(permOf(g, a).damage).toBe(2);
  });

  it('lottare con tocco letale uccide anche una creatura grande', () => {
    const g = game();
    const b = onField(g, crit('Enorme', 8, 8), 1);
    const a = castCreature(g, crit('Mortale', 1, 1, "Deathtouch\nWhen ~ enters, ~ fights target creature you don't control."), b);
    expect(g.players[1].graveyard).toContain(b);
    expect(g.players[0].graveyard).toContain(a);
  });

  it('"~ deals N damage to any target and M damage to you"', () => {
    const g = game();
    const c = obj(g, card({ name: 'Fulmine', typeLine: 'Instant', oracleText: '~ deals 3 damage to any target and 1 damage to you.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(g.players[1].life).toBe(37);
    expect(g.players[0].life).toBe(39);
  });

  it('"Each creature deals 1 damage to its controller"', () => {
    const g = game();
    onField(g, crit('A', 1, 1));
    onField(g, crit('B', 1, 1));
    onField(g, crit('C', 1, 1), 2);
    cast(g, 'Each creature deals 1 damage to its controller.');
    expect(g.players.map((q) => q.life)).toEqual([38, 40, 39, 40]);
  });
});
