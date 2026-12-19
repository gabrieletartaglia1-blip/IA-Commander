import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Meccanica "Pescata impulsiva" (src/mechanics/impulse.ts).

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


const bolt = () => card({ name: `Fulmine`, typeLine: 'Instant', oracleText: 'Fulmine deals 3 damage to any target.', manaCost: '{R}', cmc: 1, colors: ['R'] });

describe('Pescata impulsiva', () => {
  it('"Exile the top two cards … You may play them this turn": esiliate e giocabili solo in questo turno', () => {
    const g = game();
    const [a, b] = g.players[0].library;
    cast(g, 'Exile the top two cards of your library. Until end of turn, you may play them.');
    expect(g.players[0].exile).toEqual(expect.arrayContaining([a, b]));
    expect(g.impulse10?.filter((x) => x.player === 0 && x.turn === g.turn).map((x) => x.obj).sort()).toEqual([a.id, b.id].sort());
  });

  it('"… until the end of your next turn" segna il permesso lungo', () => {
    const g = game();
    const a = g.players[0].library[0];
    cast(g, 'Exile the top card of your library. Until the end of your next turn, you may play that card.');
    expect(g.impulse10?.find((x) => x.obj === a.id)?.next17).toBe(true);
  });

  it('"Choose one of them": l\'umano sceglie quale potrà giocare', () => {
    const g = game();
    g.players[0].isHuman = true;
    const l = g.players[0].library;
    l.unshift(obj(g, bolt()), obj(g, bolt()), obj(g, bolt()));
    const [a, b, c] = l;
    cast(g, 'Exile the top three cards of your library. Choose one of them. You may play that card this turn.');
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('impCh22');
    const ids = top.choice?.kind === 'opt' ? top.choice.ids ?? [] : [];
    perform(g, 0, { type: 'resolve', pick: [ids.indexOf(b.id)] });
    expect(g.players[0].exile).toEqual(expect.arrayContaining([a, b, c]));
    expect(g.impulse10?.map((x) => x.obj)).toEqual([b.id]);
  });

  it('"Target player exiles the top two cards … You may play those cards": le gioca chi lancia, non il bersaglio', () => {
    const g = game();
    const [a, b] = g.players[1].library;
    const c = obj(g, card({ name: 'Magia', typeLine: 'Sorcery', oracleText: 'Target player exiles the top two cards of their library. You may play those cards until the end of your next turn.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'player', id: 1 } as never] });
    resolveAll(g);
    const perms = g.impulse10?.filter((x) => x.obj === a.id || x.obj === b.id) ?? [];
    expect(perms.map((x) => x.player)).toEqual([0, 0]);
  });
});
