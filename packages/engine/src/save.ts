/**
 * La partita salvata: lo stato e la memoria interna del motore, da copiare insieme (structuredClone o IndexedDB
 * tengono Map, Set, cicli e oggetti condivisi) e solo tra un'azione e l'altra.
 */
import { castableCards, exportMemory, importMemory, sandbox } from './game.ts';
import type { EngineMemory } from './game.ts';
import type { GameState } from './types.ts';

export interface Snapshot {
  game: GameState;
  memory: Partial<EngineMemory>;
}

/** Stato e memoria di adesso: sono gli oggetti veri, chi salva deve copiarli subito. */
export function takeSnapshot(state: GameState): Snapshot {
  return { game: state, memory: exportMemory(state) };
}

/** Rimette la memoria del motore e restituisce la partita, controllando che si possa giocare. */
export function restoreSnapshot(snap: Snapshot): GameState {
  const { game, memory } = snap;
  if (!game || !Array.isArray(game.players) || !game.players.length || !Array.isArray(game.battlefield) || !game.players[game.waitingFor]) throw new Error('Il salvataggio è incompleto.');
  importMemory(game, memory ?? {});
  sandbox(() => castableCards(game, game.waitingFor));
  return game;
}

/**
 * Copia che lascia fuori ciò che non si può salvare (funzioni, simboli, WeakMap…): serve solo se la copia normale fallisce.
 * Gli oggetti condivisi restano condivisi.
 */
export function cloneable<T>(value: T): T {
  const seen = new Map<object, unknown>();
  const drop = (v: unknown) => typeof v === 'function' || typeof v === 'symbol' || v instanceof WeakMap || v instanceof WeakSet || v instanceof Promise;
  const copy = (v: unknown): unknown => {
    if (drop(v)) return undefined;
    if (typeof v !== 'object' || v === null) return v;
    if (seen.has(v)) return seen.get(v);
    if (v instanceof Map) {
      const out = new Map<unknown, unknown>();
      seen.set(v, out);
      for (const [k, x] of v) if (!drop(k) && !drop(x)) out.set(copy(k), copy(x));
      return out;
    }
    if (v instanceof Set) {
      const out = new Set<unknown>();
      seen.set(v, out);
      for (const x of v) if (!drop(x)) out.add(copy(x));
      return out;
    }
    const out: Record<string, unknown> | unknown[] = Array.isArray(v) ? [] : {};
    seen.set(v, out);
    for (const k of Object.keys(v)) {
      const x = (v as Record<string, unknown>)[k];
      if (!drop(x)) (out as Record<string, unknown>)[k] = copy(x);
    }
    return out;
  };
  return copy(value) as T;
}
