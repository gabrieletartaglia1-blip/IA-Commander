/** Partite automatiche per provare un mazzo contro l'IA: una partita alla volta, con un limite di turni e di tempo. */
import { runAI } from './ai.ts';
import { DeckWatcher, type DeckReport } from './deck-watch.ts';
import { createGame, type PlayerSetup } from './game.ts';

export interface PlaytestOptions {
  /** Tempo massimo dell'IA per ogni decisione. */
  aiMs?: number;
  /** Turni (di un giocatore) dopo i quali la partita si ferma senza vincitore. */
  maxTurns?: number;
  /** Tempo massimo per una partita. */
  maxMs?: number;
}

export interface PlaytestGame {
  won: boolean;
  /** Com'è finita: con un vincitore, fermata dal limite, interrotta da un errore del motore. */
  end: 'won' | 'limit' | 'error';
  /** Turni giocati in tutto; ogni giro ne ha uno per giocatore ancora in gioco. */
  turns: number;
  /** Perché ha perso il mazzo provato, e in che turno. */
  lost?: { why: string; turn: number };
  ms: number;
  error?: string;
  /** Le carte del mazzo provato passate dalla mano: usate, o rimaste in mano per almeno quattro suoi turni. */
  cards: { name: string; used: boolean; stuck: boolean }[];
  /** Com'è andato il mazzo: serve ai consigli. */
  report: DeckReport;
}

export const PLAYTEST_DEFAULTS = { aiMs: 20, maxTurns: 100, maxMs: 60000 } satisfies PlaytestOptions;

/** Gioca una partita intera; il mazzo provato è il primo. */
export function playtestGame(setups: PlayerSetup[], seed: number, options: PlaytestOptions = {}): PlaytestGame {
  const o = { ...PLAYTEST_DEFAULTS, ...options };
  const t0 = performance.now();
  const g = createGame(setups.map((s) => ({ ...s, isHuman: false })), seed, { aiMs: o.aiMs });
  const watch = new DeckWatcher(0);
  let error: string | undefined;
  watch.look(g);
  try {
    while (g.step !== 'gameOver' && g.turn <= o.maxTurns && performance.now() - t0 < o.maxMs) {
      runAI(g, 1);
      watch.look(g);
    }
  } catch (e) {
    error = String((e as Error).message ?? e);
  }
  const report = watch.report();
  const out = g.recap?.out.find((x) => x.p === 0);
  return {
    won: g.step === 'gameOver' && g.winner === 0,
    end: error !== undefined ? 'error' : g.step === 'gameOver' ? 'won' : 'limit',
    turns: Math.min(g.turn, o.maxTurns),
    ...(out && { lost: { why: out.why, turn: out.turn } }),
    ms: performance.now() - t0,
    ...(error !== undefined && { error }),
    cards: report.cards, report,
  };
}

/** Intervallo di Wilson al 95% per una percentuale: fra quali valori sta probabilmente la vera, con `wins` successi su `n`. */
export function wilson(wins: number, n: number, z = 1.96): { low: number; high: number } {
  if (n <= 0) return { low: 0, high: 1 };
  const p = wins / n;
  const d = 1 + (z * z) / n;
  const mid = (p + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return { low: Math.max(0, mid - half), high: Math.min(1, mid + half) };
}

/** Le carte rimaste spesso in mano: solo quelle viste abbastanza volte da dire qualcosa. */
export function stuckCards(games: Pick<PlaytestGame, 'cards'>[], minSeen = 8, share = 0.5): { name: string; seen: number; stuck: number }[] {
  const m = new Map<string, { seen: number; stuck: number }>();
  for (const g of games) for (const c of g.cards) {
    const x = m.get(c.name) ?? { seen: 0, stuck: 0 };
    x.seen++;
    if (c.stuck) x.stuck++;
    m.set(c.name, x);
  }
  return [...m].map(([name, x]) => ({ name, ...x })).filter((x) => x.seen >= minSeen && x.stuck / x.seen >= share).sort((a, b) => b.stuck / b.seen - a.stuck / a.seen);
}
