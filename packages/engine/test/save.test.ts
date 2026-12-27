/** La partita salvata e ripresa: stato e memoria del motore copiati insieme. */
import { describe, expect, it, vi } from 'vitest';
import { cloneable, createGame, randomDeck, restoreSnapshot, runAI, takeSnapshot, type GameState } from '../src/index.ts';
import { cardTest, table } from './harness.ts';
import { testIndex } from './test-cards.ts';

const newGame = (seed: number, aiMs?: number) => createGame([0, 1, 2, 3].map((i) => randomDeck(testIndex, seed + i, `IA ${i}`)), seed, { aiMs });
/** Salva e riprende, come fa IndexedDB. */
const roundtrip = (g: GameState) => restoreSnapshot(structuredClone(takeSnapshot(g)));

/** Il percorso della prima funzione trovata dentro un valore. */
function findFunction(v: unknown, path = 'stato', seen = new Set<unknown>()): string | undefined {
  if (typeof v === 'function' || typeof v === 'symbol') return path;
  if (typeof v !== 'object' || v === null || seen.has(v)) return undefined;
  seen.add(v);
  const inner: [string, unknown][] = v instanceof Map ? [...v].flatMap(([k, x], i) => [[`chiave${i}`, k], [`${String(k)}`, x]] as [string, unknown][]) : v instanceof Set ? [...v].map((x, i) => [String(i), x]) : Object.entries(v);
  for (const [k, x] of inner) { const f = findFunction(x, `${path}.${k}`, seen); if (f) return f; }
  return undefined;
}

describe('partita salvata', () => {
  for (const seed of [11, 230, 4100]) {
    it(`una partita fra IA salvata e ripresa ogni 7 azioni va avanti senza errori (seme ${seed})`, () => {
      // Qui conta il salvataggio, non quanto pensa l'IA: poco tempo per mossa.
      let g = newGame(seed, 30);
      for (let i = 0; i < 420 && g.step !== 'gameOver'; i++) {
        runAI(g, 1);
        if (i % 7) continue;
        const before = { turn: g.turn, step: g.step, life: g.players.map((p) => p.life), log: g.log.length, stack: g.stack.map((x) => x.text) };
        const old = g;
        g = roundtrip(g);
        expect(g).not.toBe(old);
        expect({ turn: g.turn, step: g.step, life: g.players.map((p) => p.life), log: g.log.length, stack: g.stack.map((x) => x.text) }).toEqual(before);
        if (i % 70 === 0) expect(findFunction(takeSnapshot(g))).toBeUndefined();
      }
      expect(g.turn).toBeGreaterThan(5);
    });
  }

  it('dopo la ripresa la partita è identica a quella mai interrotta', () => {
    // Orologio fermo: le prove dell'IA non finiscono mai il tempo, così le due partite scelgono le stesse mosse.
    const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
    const play = (save: boolean) => {
      let g = newGame(77);
      for (let i = 0; i < 160 && g.step !== 'gameOver'; i++) {
        if (save && i % 5 === 0) g = roundtrip(g);
        runAI(g, 1);
      }
      return { log: g.log.map((l) => l.text), life: g.players.map((p) => p.life), rng: g.rngState };
    };
    try { expect(play(true)).toEqual(play(false)); } finally { clock.mockRestore(); }
  });

  cardTest('Oggetto condiviso', 'la fonte in pila resta lo stesso oggetto del permanente', (t) => {
    const ring = t.field('Sol Ring');
    t.g.stack.push({ id: 900, kind: 'ability', source: ring, controller: 0, effects: [], text: 'prova' });
    const g = roundtrip(t.g);
    expect(g.stack[0].source).toBe(g.battlefield[0].obj);
    expect(g.battlefield[0].obj).not.toBe(ring);
  });

  it('un salvataggio rovinato dà un errore, non una partita rotta', () => {
    expect(() => restoreSnapshot({ game: {} as GameState, memory: {} })).toThrow('incompleto');
  });

  it('la copia di riserva toglie le funzioni e tiene cicli, Map e Set', () => {
    const o: Record<string, unknown> = { a: 1, f: () => 1, m: new Map([['x', new Set([1])]]) };
    o.io = o;
    const c = cloneable(o);
    expect(c).not.toHaveProperty('f');
    expect(c.io).toBe(c);
    expect((c.m as Map<string, Set<number>>).get('x')!.has(1)).toBe(true);
    expect(() => structuredClone(c)).not.toThrow();
  });

  it('anche "tieni mana" e i checkpoint tornano', () => {
    const t = table();
    t.g.keepMana = { 0: [5] };
    t.g.stops = { 0: ['end'] };
    const g = roundtrip(t.g);
    expect([g.keepMana, g.stops]).toEqual([{ 0: [5] }, { 0: ['end'] }]);
  });
});
