import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "Esilio e ritorno, fuori fase" (src/mechanics/blink.ts).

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


const bear = (name = 'Orso') => card({ name, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' });

describe('Esilio e ritorno', () => {
  it('"Exile target creature you control, then return it": torna come nuovo oggetto, senza segnalini', () => {
    const g = game();
    const b = onField(g, bear());
    permOf(g, b).counters = 2;
    permOf(g, b).tapped = true;
    cast(g, "Exile target creature you control, then return that card to the battlefield under its owner's control.", [{ kind: 'perm', id: b.id }]);
    const back = permOf(g, b);
    expect(back).toBeDefined();
    expect(back.counters ?? 0).toBe(0);
    expect(back.tapped).toBe(false);
  });

  it('una pedina esiliata non torna', () => {
    const g = game();
    const t = onField(g, bear('Pedina'));
    t.isToken = true;
    cast(g, "Exile target creature you control, then return that card to the battlefield under its owner's control.", [{ kind: 'perm', id: t.id }]);
    expect(g.battlefield.some((x) => x.obj.id === t.id)).toBe(false);
  });
});

describe('Fuori fase', () => {
  it('"Target creature phases out": va fuori fase con le sue aure ed esce dal combattimento; torna nel turno del controllore', () => {
    const g = game();
    const b = onField(g, bear(), 1);
    const aura = onField(g, card({ name: 'Aura', typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature' }), 1);
    permOf(g, aura).attachedTo = b.id;
    g.attacks = [{ attacker: b.id, defender: { kind: 'player', id: 0 } } as never];
    cast(g, 'Target creature phases out.', [{ kind: 'perm', id: b.id }]);
    expect(g.battlefield.some((x) => x.obj.id === b.id || x.obj.id === aura.id)).toBe(false);
    expect(g.phased?.map((x) => x.obj.id).sort()).toEqual([b.id, aura.id].sort());
    expect(g.attacks.length).toBe(0);
  });
});
