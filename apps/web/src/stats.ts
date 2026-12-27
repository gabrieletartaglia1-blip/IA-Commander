/** Statistiche personali: una riga per ogni partita vera finita, salvate solo su questo computer. */
import type { AiLevel, GameState, PlayerId } from '@iac/engine';

export interface GameRecord {
  /** L'id della partita: la stessa partita (anche ripresa da un salvataggio) si conta una volta sola. */
  id: string;
  date: string;
  /** Il mazzo salvato usato; senza, era un mazzo casuale. */
  deck?: { id: string; name: string };
  commanders: string[];
  opponents: string[][];
  won: boolean;
  /** In che turno è finita per te: quando hai vinto o sei stato eliminato. */
  turns: number;
  level: AiLevel;
}

const KEY = 'iac.stats.v1';
/** Quante partite si tengono: oltre, spariscono le più vecchie. */
export const MAX_RECORDS = 2000;
/** Con meno partite la percentuale non dice quasi niente. */
export const FEW_GAMES = 10;

/**
 * La riga da salvare, quando il risultato è deciso: la partita è finita, oppure sei stato eliminato
 * (per te è una sconfitta anche se gli altri continuano). Prove da solo e sotto-partite non contano.
 */
export function recordOf(s: GameState, me: PlayerId, now = new Date()): GameRecord | undefined {
  const r = s.recap;
  if (!r || s.practice) return undefined;
  const over = s.step === 'gameOver';
  if (!over && !s.players[me].lost) return undefined;
  const names = (p: PlayerId) => r.commanders.filter((c) => c.owner === p).map((c) => c.name);
  const others = s.players.filter((p) => p.id !== me);
  const deck = s.players[me].deck;
  return {
    id: r.id, date: now.toISOString(), ...(deck && { deck }), commanders: names(me), opponents: others.map((p) => names(p.id)),
    won: over && s.winner === me, turns: r.out.find((o) => o.p === me)?.turn ?? s.turn, level: others.find((p) => p.level)?.level ?? 'normale',
  };
}

export function loadStats(): GameRecord[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    return Array.isArray(v) ? (v as GameRecord[]).filter((x) => x && typeof x.id === 'string' && Array.isArray(x.commanders)) : [];
  } catch {
    return [];
  }
}
export function saveStats(list: GameRecord[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX_RECORDS)));
  } catch {
    // Spazio finito: la partita non entra nelle statistiche, ma si gioca lo stesso.
  }
}
/** Aggiunge la partita, se non c'è già. */
export const addRecord = (list: GameRecord[], r: GameRecord): GameRecord[] => (list.some((x) => x.id === r.id) ? list : [...list, r]);

export interface Summary { games: number; wins: number; /** Turni in media. */ turns: number }
export function summary(list: GameRecord[]): Summary {
  return { games: list.length, wins: list.filter((x) => x.won).length, turns: list.length ? list.reduce((n, x) => n + x.turns, 0) / list.length : 0 };
}

/** Le partite divise per mazzo (i mazzi casuali tutti insieme), dal più giocato. */
export function byDeck(list: GameRecord[]): { key: string; name: string; commanders: string[]; sum: Summary }[] {
  const m = new Map<string, GameRecord[]>();
  for (const r of list) {
    const k = r.deck?.id ?? 'random';
    m.set(k, [...(m.get(k) ?? []), r]);
  }
  return [...m].map(([key, l]) => {
    const last = l[l.length - 1];
    return { key, name: last.deck?.name ?? 'Mazzi casuali', commanders: last.deck ? last.commanders : [], sum: summary(l) };
  }).sort((a, b) => b.sum.games - a.sum.games);
}
