import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Protezione, provocare e rigenerazione (src/mechanics/protection.ts, goad.ts, regenerate.ts).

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
const goaded = (g: GameState, o: CardObject) => permOf(g, o).x11?.goad as { by: number } | undefined;

describe('Protezione', () => {
  it('"Target creature gains protection from the color of your choice": l\'umano sceglie', () => {
    const g = game();
    g.players[0].isHuman = true;
    const b = onField(g, bear());
    cast(g, 'Target creature gains protection from the color of your choice until end of turn.', [{ kind: 'perm', id: b.id }]);
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('protChoice17');
    perform(g, 0, { type: 'resolve', pick: [3] });
    expect(b.x11?.prot17).toBe('R');
  });

  it('"Choose a color. Creatures you control gain protection from the chosen color"', () => {
    const g = game();
    g.players[0].isHuman = true;
    const a = onField(g, bear('A'));
    const b = onField(g, bear('B'));
    cast(g, 'Choose a color. Creatures you control gain protection from the chosen color until end of turn.');
    perform(g, 0, { type: 'resolve', pick: [2] });
    expect([a.x11?.prot17, b.x11?.prot17]).toEqual(['B', 'B']);
  });
});

describe('Provocare', () => {
  it('"Goad target creature" segna la creatura sul campo', () => {
    const g = game();
    const b = onField(g, bear(), 1);
    cast(g, 'Goad target creature.', [{ kind: 'perm', id: b.id }]);
    expect(goaded(g, b)?.by).toBe(0);
  });

  it('"For each opponent, goad up to one target creature that player controls": la creatura è davvero provocata', () => {
    const g = game();
    const b = onField(g, bear(), 1);
    const c = onField(g, bear(), 2);
    cast(g, 'For each opponent, goad up to one target creature that player controls.');
    expect(goaded(g, b)?.by).toBe(0);
    expect(goaded(g, c)?.by).toBe(0);
  });
});

describe('Rigenerazione', () => {
  it('"Regenerate target creature": lo scudo la salva dalla distruzione', () => {
    const g = game();
    const b = onField(g, bear());
    cast(g, 'Regenerate target creature.', [{ kind: 'perm', id: b.id }]);
    cast(g, 'Destroy target creature.', [{ kind: 'perm', id: b.id }]);
    expect(permOf(g, b).tapped).toBe(true);
  });

  it('"Target creature can\'t be regenerated this turn"', () => {
    const g = game();
    const b = onField(g, bear());
    cast(g, 'Regenerate target creature.', [{ kind: 'perm', id: b.id }]);
    cast(g, "Target creature can't be regenerated this turn.", [{ kind: 'perm', id: b.id }]);
    cast(g, 'Destroy target creature.', [{ kind: 'perm', id: b.id }]);
    expect(g.battlefield.some((x) => x.obj.id === b.id)).toBe(false);
  });
});
