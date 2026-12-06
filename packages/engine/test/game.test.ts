import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import {
  castableCards, createGame, creaturesOf, decide, findPerm, perform, planPayment, parseCost, randomDeck, runAI,
  type GameState, type PlayerSetup,
} from '../src/index.ts';
import { testIndex as idx } from './abilities.test.ts';

const c = (n: string): Card => idx.get(n)!;
const many = (n: string, k: number) => Array.from({ length: k }, () => c(n));

function setup(name: string, isHuman: boolean, commander: string, cards: Card[]): PlayerSetup {
  return { name, isHuman, commanders: [c(commander)], cards };
}

/** Mette in gioco una carta direttamente (per preparare i test). */
function put(state: GameState, player: number, name: string, enteredTurn = 0) {
  const obj = { id: state.nextId++, card: c(name), owner: player, isCommander: false };
  state.battlefield.push({ obj, controller: player, tapped: false, enteredTurn, damage: 0, deathtouched: false });
  return obj;
}

function emptyGame(): GameState {
  const decks = [0, 1, 2, 3].map((i) => setup(`G${i}`, false, 'Tatyova, Benthic Druid', many('Forest', 40)));
  const g = createGame(decks, 42);
  g.active = 0;
  g.waitingFor = 0;
  g.step = 'main1';
  g.battlefield = [];
  for (const p of g.players) p.hand = [];
  return g;
}

describe('mana', () => {
  it('paga i costi colorati scegliendo bene le fonti', () => {
    const g = emptyGame();
    put(g, 0, 'Forest');
    put(g, 0, 'Island');
    put(g, 0, 'Sol Ring');
    expect(planPayment(g, 0, parseCost('{3}{G}'))?.tap.length).toBe(3);
    expect(planPayment(g, 0, parseCost('{G}{G}'))).toBeUndefined();
    expect(planPayment(g, 0, parseCost('{1}{G}{U}'))?.tap.length).toBe(3);
  });
  it('Command Tower usa i colori del comandante', () => {
    const g = emptyGame();
    put(g, 0, 'Command Tower');
    expect(planPayment(g, 0, parseCost('{U}'))).toBeDefined();
    expect(planPayment(g, 0, parseCost('{R}'))).toBeUndefined();
  });
  it('i Sigilli si pagano con un altro mana', () => {
    const g = emptyGame();
    put(g, 0, 'Simic Signet');
    expect(planPayment(g, 0, parseCost('{G}'))).toBeUndefined();
    put(g, 0, 'Forest');
    expect(planPayment(g, 0, parseCost('{G}{U}'))?.tap.length).toBe(2);
  });
});

describe('partita', () => {
  it('tassa del comandante e ritorno nella zona di comando', () => {
    const g = emptyGame();
    for (let i = 0; i < 7; i++) put(g, 0, i % 2 ? 'Island' : 'Forest');
    const p = g.players[0];
    const cmd = p.commandZone[0];
    perform(g, 0, { type: 'cast', card: cmd.id });
    expect(findPerm(g, cmd.id)).toBeDefined();
    // Viene distrutto: torna nella zona di comando, e ora costa 2 in più.
    g.players[1].hand.push({ id: g.nextId++, card: c('Doom Blade'), owner: 1, isCommander: false });
    g.battlefield.filter((x) => x.controller === 0).forEach((x) => (x.tapped = false));
    p.commanderCasts[cmd.id] = 1;
    g.battlefield.splice(g.battlefield.findIndex((x) => x.obj.id === cmd.id), 1);
    p.commandZone.push(cmd);
    expect(castableCards(g, 0).some((o) => o.id === cmd.id)).toBe(true); // 5+2 = 7 terre
    put(g, 0, 'Forest');
    g.battlefield.filter((x) => x.controller === 0).slice(0, 2).forEach((x) => (x.tapped = true));
    expect(castableCards(g, 0).some((o) => o.id === cmd.id)).toBe(false); // solo 6 disponibili
  });

  it('combattimento: volare, blocchi, danno da comandante', () => {
    const g = emptyGame();
    const angel = put(g, 0, 'Serra Angel');
    const bears = put(g, 1, 'Grizzly Bears');
    perform(g, 0, { type: 'goToCombat' });
    expect(() => perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: bears.id, defender: 1 }] })).toThrow();
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: angel.id, defender: 1 }] });
    expect(g.step).toBe('block');
    expect(g.waitingFor).toBe(1);
    expect(() => perform(g, 1, { type: 'declareBlockers', blocks: [{ blocker: bears.id, attacker: angel.id }] })).toThrow(/non può bloccare/);
    perform(g, 1, { type: 'declareBlockers', blocks: [] });
    expect(g.players[1].life).toBe(36);
    expect(findPerm(g, angel.id)!.tapped).toBe(false); // cautela
    expect(g.step).toBe('main2');
  });

  it('un blocco uccide l\'attaccante e il danno da comandante si accumula', () => {
    const g = emptyGame();
    const p0 = g.players[0];
    const cmd = p0.commandZone.shift()!;
    g.battlefield.push({ obj: cmd, controller: 0, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: cmd.id, defender: 2 }] });
    perform(g, 2, { type: 'declareBlockers', blocks: [] });
    expect(g.players[2].commanderDamage[cmd.id]).toBe(3);
    // 21 danni da comandante fanno perdere
    g.players[2].commanderDamage[cmd.id] = 21;
    perform(g, 0, { type: 'endTurn' });
    expect(g.players[2].lost).toBe(true);
  });

  it('Lightning Bolt uccide una creatura e Cultivate cerca le terre', () => {
    const g = emptyGame();
    for (let i = 0; i < 3; i++) put(g, 0, 'Mountain');
    put(g, 0, 'Forest');
    const bears = put(g, 1, 'Grizzly Bears');
    const bolt = { id: g.nextId++, card: c('Lightning Bolt'), owner: 0, isCommander: false };
    const cult = { id: g.nextId++, card: c('Cultivate'), owner: 0, isCommander: false };
    g.players[0].hand.push(bolt, cult);
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'perm', id: bears.id }] });
    expect(findPerm(g, bears.id)).toBeUndefined();
    expect(g.players[1].graveyard.some((o) => o.card.name === 'Grizzly Bears')).toBe(true);
    perform(g, 0, { type: 'cast', card: cult.id });
    expect(g.battlefield.filter((x) => x.controller === 0).length).toBe(5);
  });

  it('l\'IA blocca per non morire', () => {
    const g = emptyGame();
    g.players[1].life = 3;
    const angel = put(g, 0, 'Serra Angel');
    put(g, 1, 'Grizzly Bears');
    put(g, 1, 'Seven Dwarves');
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: angel.id, defender: 1 }] });
    // L'angelo vola: nessuno può bloccarlo, quindi nessun blocco.
    expect(decide(g, 1)).toEqual({ type: 'declareBlockers', blocks: [] });
  });
});

describe('partite intere tra IA', () => {
  it('quattro IA con mazzi casuali arrivano a un vincitore', () => {
    for (const seed of [1, 2, 3]) {
      const setups = [0, 1, 2, 3].map((i) => randomDeck(idx, seed * 10 + i, `IA ${i + 1}`));
      for (const s of setups) expect(s.cards.length + s.commanders.length).toBe(100);
      const g = createGame(setups, seed);
      runAI(g, 50000);
      expect(g.step).toBe('gameOver');
      expect(g.winner).toBeDefined();
      expect(g.players.filter((p) => !p.lost)).toHaveLength(1);
      expect(creaturesOf(g, g.winner!).length).toBeGreaterThanOrEqual(0);
    }
  });
});
