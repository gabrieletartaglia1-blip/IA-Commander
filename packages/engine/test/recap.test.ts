/** Riepilogo di fine partita, difficoltà dell'IA, prova da solo e partite automatiche. */
import { describe, expect, it } from 'vitest';
import {
  cloneState, commanderHits, createGame, decide, dummySetup, DUMMY_LIFE, harmTotal, MAX_SOURCES, MAX_TURNS, noteHarm, noteLife, OTHER_SOURCES,
  perform, playtestGame, randomDeck, runAI, stuckCards, topHarm, wilson, type AiLevel,
} from '../src/index.ts';
import { creature, spell, table } from './harness.ts';
import { testIndex } from './test-cards.ts';

const decks = (seed: number, level?: AiLevel) => [0, 1, 2, 3].map((i) => ({ ...randomDeck(testIndex, seed + i, `IA ${i}`), ...(level && { level }) }));

describe('riepilogo', () => {
  it('in una partita intera segna la vita di ogni turno, chi esce e danni che tornano con i punti vita persi', () => {
    const g = createGame(decks(70), 5, { aiMs: 5 });
    runAI(g, 5000);
    expect(g.step).toBe('gameOver');
    const r = g.recap!;
    expect(r.life[0]).toEqual({ turn: 0, l: [40, 40, 40, 40] });
    expect(r.life.map((x) => x.turn)).toEqual(Array.from({ length: g.turn + 1 }, (_, i) => i));
    expect(r.life.at(-1)!.l).toEqual(g.players.map((p) => p.life));
    expect(r.out.map((x) => x.p).sort()).toEqual(g.players.filter((p) => p.lost).map((p) => p.id));
    expect(r.harm.length).toBeGreaterThan(0);
    expect(structuredClone(g).recap).toEqual(r);
    expect(JSON.parse(JSON.stringify(r))).toEqual(r);
    // L'IA ragiona a tempo: la stessa partita cambia da un computer all'altro, e su GitHub è durata da 4 a 38 secondi.
  }, 120_000);
  it('dice quale carta ha fatto danno, a chi e di chi era', () => {
    const t = table();
    const bolt = t.hand(spell('Prova Fulmine deals 3 damage to any target.', 'Prova Fulmine', true));
    perform(t.g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'player', id: 2 }] });
    for (let i = 0; i < 10 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, t.g.waitingFor === 0 ? { type: 'resolve' } : { type: 'pass' });
    expect(t.g.recap!.harm).toEqual([{ card: 'Prova Fulmine', from: 0, kind: 'damage', to: { 2: 3 } }]);
    expect(t.g.recap!.life.at(-1)!.l[2]).toBe(37);
  });
  it('il danno oltre la vita rimasta non conta', () => {
    const t = table();
    t.g.players[1].life = 2;
    const bolt = t.hand(spell('Prova Fulmine deals 3 damage to any target.', 'Prova Fulmine', true));
    perform(t.g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'player', id: 1 }] });
    for (let i = 0; i < 10 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, t.g.waitingFor === 0 ? { type: 'resolve' } : { type: 'pass' });
    expect(topHarm(t.g.recap!)).toEqual([{ card: 'Prova Fulmine', from: 0, kind: 'damage', to: { 1: 2 } }]);
    expect(t.g.recap!.out).toMatchObject([{ p: 1, turn: 1 }]);
  });
  it('conta anche i punti vita persi per un effetto, separati dal danno', () => {
    const t = table();
    const drain = t.hand(spell('Each opponent loses 2 life.', 'Prova Prosciugo'));
    perform(t.g, 0, { type: 'cast', card: drain.id });
    for (let i = 0; i < 10 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, t.g.waitingFor === 0 ? { type: 'resolve' } : { type: 'pass' });
    expect(t.g.recap!.harm).toEqual([{ card: 'Prova Prosciugo', from: 0, kind: 'loss', to: { 1: 2, 2: 2, 3: 2 } }]);
  });
  it('le prove dell\'IA non hanno il riepilogo e non lo toccano', () => {
    const t = table();
    const before = structuredClone(t.g.recap);
    const c = cloneState(t.g);
    expect(c.recap).toBeUndefined();
    noteHarm(c, 'Niente', 0, 1, 5, 'damage');
    noteLife(c);
    expect(t.g.recap).toEqual(before);
  });
  it('ha una misura massima, anche con moltissimi turni e fonti', () => {
    const t = table();
    for (let i = 0; i < 1000; i++) { t.g.turn = i; noteLife(t.g); noteHarm(t.g, `Carta ${i}`, i % 4, (i + 1) % 4, 1 + (i % 7), 'damage'); }
    const r = t.g.recap!;
    expect(r.life.length).toBeLessThanOrEqual(MAX_TURNS);
    expect(r.life.at(-1)!.turn).toBe(999);
    expect(r.harm.length).toBeLessThanOrEqual(MAX_SOURCES);
    expect(r.harm.some((h) => h.card === OTHER_SOURCES)).toBe(true);
    expect(r.harm.reduce((n, h) => n + harmTotal(h), 0)).toBe(Array.from({ length: 1000 }, (_, i) => 1 + (i % 7)).reduce((a, b) => a + b));
    expect(harmTotal(topHarm(r, 1)[0])).toBeGreaterThanOrEqual(harmTotal(topHarm(r, 2)[1]));
  });
  it('legge i danni da comandante col nome del comandante', () => {
    const t = table();
    const cmd = t.g.players[1].commandZone[0];
    t.g.players[3].commanderDamage[cmd.id] = 9;
    expect(commanderHits(t.g)).toEqual([{ name: cmd.card.name, owner: 1, to: 3, n: 9 }]);
  });
});

describe('difficoltà', () => {
  for (const level of ['facile', 'difficile'] as const) {
    it(`a ${level} le partite arrivano in fondo senza errori`, () => {
      // Partite che finiscono sempre in 40-55 turni: con altri semi il pool di prova porta a stalli di 150 turni.
      for (const seed of [10, 13]) {
        const g = createGame(decks(seed, level), seed, { aiMs: 5 });
        for (let i = 0; i < 6000 && g.step !== 'gameOver'; i++) runAI(g, 1);
        expect(g.step).toBe('gameOver');
      }
    });
  }
  it('la difficoltà non cambia la partita finché nessuno decide, e Normale è come non sceglierla', () => {
    const play = (level?: AiLevel) => {
      const g = createGame(decks(31, level), 8);
      for (let i = 0; i < 80; i++) runAI(g, 1);
      return g.log.map((l) => l.text);
    };
    expect(play('normale')).toEqual(play());
  });
  it('a Facile la stessa situazione dà sempre la stessa scelta', () => {
    const t = table();
    t.g.players[0].level = 'facile';
    for (let i = 0; i < 4; i++) t.field(creature(`Mia ${i}`, 3, 3));
    t.g.step = 'attack';
    expect(decide(t.g, 0)).toEqual(decide(t.g, 0));
  });
});

describe('prova da solo', () => {
  const solo = () => {
    const g = createGame([{ ...randomDeck(testIndex, 3, 'Tu'), isHuman: true }, dummySetup(testIndex)], 4, { practice: true });
    while (g.waitingFor !== 0) runAI(g, 1);
    perform(g, 0, { type: 'keep', bottom: [] });
    for (let i = 0; i < 50 && !(g.waitingFor === 0 && g.active === 0 && g.step === 'main1'); i++) runAI(g, 1);
    return g;
  };
  it('l\'avversario finto non fa niente e il turno torna sempre a te', () => {
    const g = solo();
    expect(g.players[1].life).toBe(DUMMY_LIFE);
    for (let k = 0; k < 12; k++) {
      const turn = g.turn;
      perform(g, 0, { type: 'endTurn' });
      if (g.step === 'discard' && g.waitingFor === 0) perform(g, 0, { type: 'discard', cards: g.players[0].hand.slice(0, g.players[0].hand.length - 7).map((o) => o.id) });
      runAI(g, 50);
      expect(g.active).toBe(0);
      expect(g.turn).toBe(turn + 2);
    }
    expect(g.battlefield.some((x) => x.controller === 1)).toBe(false);
  });
  it('gli aiuti pescano, aggiungono mana e STAPpano, ma solo nella prova', () => {
    const g = solo();
    const n = g.players[0].hand.length;
    perform(g, 0, { type: 'practice', tool: 'draw' });
    expect(g.players[0].hand.length).toBe(n + 1);
    perform(g, 0, { type: 'practice', tool: 'mana', color: 'G' });
    expect(g.players[0].manaPool).toEqual(['G']);
    const land = { obj: g.players[0].library[0], controller: 0, tapped: true, enteredTurn: 0, damage: 0, deathtouched: false };
    g.players[0].library.shift();
    g.battlefield.push(land);
    perform(g, 0, { type: 'practice', tool: 'untap' });
    expect(land.tapped).toBe(false);
    expect(() => perform(table().g, 0, { type: 'practice', tool: 'draw' })).toThrow(/solo nella prova/);
  });
});

describe('partite automatiche', () => {
  it('gioca una partita e dice com\'è finita', () => {
    // Mazzi che finiscono sempre in 40-50 turni, lontano dal limite di 100: la durata cambia da una prova all'altra.
    const r = playtestGame(decks(4), 6, { aiMs: 5 });
    expect(r.end).toBe('won');
    expect(r.won).toBe(!r.lost);
    expect(r.turns).toBeGreaterThan(4);
    expect(r.cards.length).toBeGreaterThan(0);
  });
  it('si ferma al limite di turni', () => {
    const r = playtestGame(decks(40), 6, { aiMs: 5, maxTurns: 3 });
    expect(r).toMatchObject({ end: 'limit', won: false, turns: 3 });
  });
  it('l\'intervallo di Wilson contiene la percentuale e si stringe con più partite', () => {
    expect(wilson(5, 20).low).toBeCloseTo(0.1119, 3);
    expect(wilson(5, 20).high).toBeCloseTo(0.4687, 3);
    const w = (n: number) => wilson(n / 4, n).high - wilson(n / 4, n).low;
    expect(w(100)).toBeLessThan(w(20));
    expect(wilson(0, 0)).toEqual({ low: 0, high: 1 });
  });
  it('segnala le carte ferme in mano solo se viste abbastanza volte', () => {
    const game = (stuck: boolean, n = 1) => ({ won: false, end: 'won' as const, turns: 1, ms: 1, cards: Array.from({ length: n }, () => ({ name: 'Pesante', used: !stuck, stuck })) });
    expect(stuckCards([game(true, 7)])).toEqual([]);
    expect(stuckCards([game(true, 6), game(false, 2)])).toEqual([{ name: 'Pesante', seen: 8, stuck: 6 }]);
    expect(stuckCards([game(true, 2), game(false, 8)])).toEqual([]);
  });
});
