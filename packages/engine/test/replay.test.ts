/** Il replay: la registrazione rende gli stessi stati, mossa per mossa. */
import { describe, expect, it } from 'vitest';
import { createGame, keywords, power, randomDeck, readReplay, ReplayRecorder, runAI, toughness, viewReplay, type GameState, type ReplayChunk } from '../src/index.ts';
import { cardTest } from './harness.ts';
import { testIndex } from './test-cards.ts';

/** Quello che si vede sul tavolo. */
const seen = (g: GameState) => ({
  turn: g.turn, step: g.step, active: g.active, log: g.log.map((l) => l.text), attacks: g.attacks, winner: g.winner,
  stack: g.stack.map((x) => [x.id, x.source.card.name, x.text]),
  players: g.players.map((p) => [p.life, p.lost, p.poison, p.manaPool, ...[p.hand, p.library, p.graveyard, p.exile, p.commandZone].map((z) => z.map((o) => `${o.id} ${o.card.name}`))]),
  field: g.battlefield.map((p) => [p.obj.id, p.obj.card.name, p.controller, p.tapped, p.counters, p.damage, power(p), toughness(p), [...keywords(p.obj)].sort()]),
});
/** Come fa il salvataggio: solo dati, in JSON. */
const stored = (c: ReplayChunk[]) => JSON.parse(JSON.stringify(c)) as ReplayChunk[];

describe('replay', () => {
  for (const seed of [11, 230]) {
    it(`una partita intera si rivede uguale, avanti e indietro (seme ${seed})`, () => {
      const g = createGame([0, 1, 2, 3].map((i) => randomDeck(testIndex, seed + i, `IA ${i}`)), seed, { aiMs: 5 });
      const rec = new ReplayRecorder();
      const chunks: ReplayChunk[] = [];
      const want: ReturnType<typeof seen>[] = [];
      const note = () => { if (rec.add(g)) want.push(seen(g)); };
      note();
      // Con 5 ms per decisione la partita dipende dalla velocità del computer: ogni tanto finisce in uno stallo di centinaia di turni.
      for (let i = 0; i < 1500 && g.step !== 'gameOver' && g.turn <= 100; i++) {
        runAI(g, 5, note);
        // Ogni tanto si salva, e una volta la partita viene ripresa da un salvataggio.
        if (i % 3 === 0) { const c = rec.take(); if (c) chunks.push(c); }
        if (i === 30) { const c = rec.take(); if (c) chunks.push(c); rec.restart(); want.pop(); note(); }
      }
      const last = rec.take();
      if (last) chunks.push(last);
      const frames = readReplay(stored(chunks));
      expect(frames.length).toBe(want.length);
      expect(frames.length).toBeGreaterThan(100);
      for (let i = frames.length - 1; i >= 0; i--) expect(seen(viewReplay(frames[i])), `momento ${i}`).toEqual(want[i]);
    }, 120000);
  }

  cardTest('Mosse invisibili', 'se cambia solo chi deve decidere non si registra niente', (t) => {
    const rec = new ReplayRecorder();
    expect(rec.add(t.g)).toBe(true);
    t.g.waitingFor = 2;
    t.g.rngState++;
    expect(rec.add(t.g)).toBe(false);
    t.g.players[1].life -= 3;
    expect(rec.add(t.g)).toBe(true);
    const [a, b] = readReplay([rec.take()!]);
    expect(a.players[1].life - b.players[1].life).toBe(3);
    expect(b.waitingFor).toBe(2);
    expect(rec.take()).toBeUndefined();
  });

  it('gli oggetti che contengono sé stessi, le Map, i Set e gli infiniti non rompono la registrazione', () => {
    const g = createGame([0, 1, 2, 3].map((i) => randomDeck(testIndex, i, `IA ${i}`)), 1, {}) as GameState & { zz?: unknown };
    const o: Record<string, unknown> = { a: 1, m: new Map([['x', new Set([1])]]), n: Infinity };
    o.io = o;
    g.zz = o;
    const rec = new ReplayRecorder();
    rec.add(g);
    const [f] = readReplay(stored([rec.take()!])) as (GameState & { zz: unknown })[];
    expect(f.zz).toEqual({ a: 1, m: new Map([['x', new Set([1])]]), n: Infinity });
  });
});
