import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { createGame, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

// Copie di magie e abilità, cambiare bersaglio (src/mechanics/copies.ts).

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
const shock = () => card({ name: 'Scossa', typeLine: 'Instant', oracleText: 'Scossa deals 2 damage to any target.', manaCost: '', colors: ['R'] });

/** Mette in pila una magia dell'avversario 1, senza risolverla. */
const opponentCasts = (g: GameState, cd: Card, targets: { kind: 'perm' | 'player'; id: number }[]) => {
  const c = obj(g, cd, 1);
  g.stack.push({ id: g.nextId++, kind: 'spell', source: c, controller: 1, effects: scriptFor(cd).spellEffects, targets, text: cd.name });
  return g.stack.at(-1)!;
};
const castOn = (g: GameState, text: string, it: { id: number }) => {
  const c = obj(g, card({ name: `Magia ${g.nextId}`, typeLine: 'Instant', oracleText: text }));
  expect(scriptFor(c.card).unsupported).toEqual([]);
  g.players[0].hand.push(c);
  perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'stack', id: it.id } as never] });
  perform(g, 0, { type: 'resolve' });
};

describe('Copie di magie', () => {
  it('"Copy target instant or sorcery spell twice": due copie in pila, controllate da chi copia', () => {
    const g = game();
    const b = onField(g, bear(), 1);
    const it = opponentCasts(g, shock(), [{ kind: 'perm', id: b.id }]);
    castOn(g, 'Copy target instant or sorcery spell twice. You may choose new targets for the copies.', it);
    const copies = g.stack.filter((x) => x.copy);
    expect(copies.length).toBe(2);
    expect(copies.every((x) => x.controller === 0)).toBe(true);
  });

  it('"Change the target of target spell with a single target": l\'IA sposta il bersaglio da sé', () => {
    const g = game();
    const mine = onField(g, bear('Mio'));
    const theirs = onField(g, bear('Suo'), 1);
    const it = opponentCasts(g, shock(), [{ kind: 'perm', id: mine.id }]);
    castOn(g, 'Change the target of target spell with a single target.', it);
    const top = g.stack.at(-1)!;
    if (top.choice) perform(g, 0, { type: 'resolve' });
    const t = it.targets?.[0];
    expect(t && t.kind === 'perm' ? t.id : undefined).not.toBe(mine.id);
    void theirs;
  });
});
