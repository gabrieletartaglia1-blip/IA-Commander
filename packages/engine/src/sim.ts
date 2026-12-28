/**
 * Prove dell'IA: una copia della partita su cui giocare una mossa e vedere come va a finire,
 * senza toccare quella vera.
 */
import type { GameState } from './types.ts';
import { Rng } from './rng.ts';

/** Le carte non cambiano mai durante la partita: si condividono (e così i loro copioni già letti). */
const isCard = (v: object) => 'typeLine' in v && 'oracleText' in v;

function copy(v: unknown, seen: Map<object, unknown>): unknown {
  if (typeof v !== 'object' || v === null) return v;
  const hit = seen.get(v);
  if (hit) return hit;
  if (Array.isArray(v)) {
    const out: unknown[] = new Array(v.length);
    seen.set(v, out);
    for (let i = 0; i < v.length; i++) out[i] = copy(v[i], seen);
    return out;
  }
  if (isCard(v)) return v;
  if (v instanceof Set) {
    const out = new Set<unknown>();
    seen.set(v, out);
    for (const x of v) out.add(copy(x, seen));
    return out;
  }
  if (v instanceof Map) {
    const out = new Map<unknown, unknown>();
    seen.set(v, out);
    for (const [k, x] of v) out.set(copy(k, seen), copy(x, seen));
    return out;
  }
  const out: Record<string, unknown> = {};
  seen.set(v, out);
  for (const k of Object.keys(v)) out[k] = copy((v as Record<string, unknown>)[k], seen);
  return out;
}

/**
 * Copia della partita per una prova. Nella copia nessuno è umano (le scelte le fa l'IA) e, se `hide`,
 * i grimori sono rimescolati: l'IA non deve decidere sapendo che cosa pescherà.
 * `salt` diverso = pescate diverse.
 */
export function cloneState(state: GameState, hide = true, salt = 0): GameState {
  const seen = new Map<object, unknown>();
  // Il registro e le carte già mostrate non servono alla prova.
  seen.set(state.log, []);
  if (state.reveals) seen.set(state.reveals, []);
  const empty = {};
  if (state.recap) seen.set(state.recap, empty);
  const s = copy(state, seen) as GameState;
  delete s.recap;
  for (const p of s.players) p.isHuman = false;
  delete s.stops;
  delete s.keepMana;
  if (hide) {
    const r = new Rng(state.turn * 7919 + state.nextId + salt * 104729);
    for (const p of s.players) r.shuffle(p.library);
  }
  return s;
}
