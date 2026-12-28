/**
 * Guarda una partita dalla parte di un giocatore e ne ricava com'è andato il suo mazzo: quali carte ha visto, usato o
 * lasciato in mano, e se gli sono mancate terre o carte. Legge solo lo stato, quindi va bene anche per i replay.
 */
import { frontTypeLine } from '@iac/cards';
import type { GameState, PlayerId } from './types.ts';

export interface DeckReport {
  /** Undefined se la partita si è fermata senza un risultato per questo mazzo. */
  won?: boolean;
  commanders: string[];
  /** I nomi delle carte del mazzo, una volta sola ciascuna. */
  deck: string[];
  /**
   * Le carte passate dalla mano: usate; ancora in mano alla fine dopo almeno STUCK_TURNS suoi turni; oppure ferme, cioè
   * tenute alla fine di almeno IDLE_TURNS suoi turni e mai usate, anche se poi scartate.
   */
  cards: { name: string; used: boolean; stuck: boolean; idle: boolean }[];
  /** Terre in campo al suo quinto turno, se ci è arrivato. */
  lands5?: number;
  /** Suoi turni dal quinto in poi, e quanti ne ha chiusi con al massimo una carta in mano. */
  late: number;
  lateEmpty: number;
  /** Terre rimaste in mano alla fine. */
  landsLeft: number;
}

export const STUCK_TURNS = 4;
export const IDLE_TURNS = 3;
const isLand = (typeLine: string) => /\bLand\b/.test(typeLine);

export class DeckWatcher {
  private readonly me: PlayerId;
  private deck?: string[];
  private commanders: string[] = [];
  private seen = new Map<number, { name: string; land: boolean; since: number; held: number; used: boolean }>();
  private hand: number[] = [];
  private mine = 0;
  private turn = 0;
  private active = false;
  private lands5?: number;
  private late = 0;
  private lateEmpty = 0;
  private won?: boolean;

  constructor(me: PlayerId = 0) {
    this.me = me;
  }

  /** Da chiamare dopo ogni mossa. */
  look(g: GameState): void {
    // Durante una sotto-partita (Shahrazad) le carte non sono quelle della partita vera.
    if (!g.recap || this.won !== undefined) return;
    const p = g.players[this.me];
    if (!this.deck) {
      const zones = [...p.library, ...p.hand, ...p.graveyard, ...p.exile, ...g.battlefield.filter((x) => x.obj.owner === this.me && !x.obj.token && !x.obj.isToken).map((x) => x.obj)];
      this.commanders = g.recap.commanders.filter((c) => c.owner === this.me).map((c) => c.name);
      this.deck = [...new Set(zones.filter((o) => !o.isCommander).map((o) => o.card.name))];
    }
    const over = g.step === 'gameOver';
    if (p.lost || over) {
      // Chi esce può perdere le carte in mano: vale l'ultima mano vista prima.
      if (!p.lost && g.winner === this.me) this.see(g);
      this.closeTurn();
      this.won = !p.lost && g.winner === this.me;
      return;
    }
    if (g.turn !== this.turn) {
      this.closeTurn();
      this.turn = g.turn;
      this.active = g.active === this.me;
      if (this.active) this.mine++;
    }
    if (g.step !== 'mulligan') this.see(g);
  }

  private see(g: GameState): void {
    const p = g.players[this.me];
    this.hand = p.hand.map((c) => c.id);
    for (const c of p.hand) if (!c.isCommander && !this.seen.has(c.id)) this.seen.set(c.id, { name: c.card.name, land: isLand(frontTypeLine(c.card)), since: this.mine, held: 0, used: false });
    let lands = 0;
    for (const x of g.battlefield) {
      const s = this.seen.get(x.obj.id);
      if (s) s.used = true;
      if (x.controller === this.me && isLand(frontTypeLine(x.obj.card))) lands++;
    }
    for (const x of g.stack) { const s = x.kind === 'spell' ? this.seen.get(x.source.id) : undefined; if (s) s.used = true; }
    if (this.active && this.mine === 5) this.lands5 = Math.max(this.lands5 ?? 0, lands);
  }

  private closeTurn(): void {
    if (!this.active) return;
    this.active = false;
    for (const id of this.hand) { const s = this.seen.get(id); if (s) s.held++; }
    if (this.mine < 5) return;
    this.late++;
    if (this.hand.length <= 1) this.lateEmpty++;
  }

  report(): DeckReport {
    const hand = new Set(this.hand);
    return {
      ...(this.won !== undefined && { won: this.won }),
      commanders: this.commanders, deck: this.deck ?? [],
      cards: [...this.seen].map(([id, c]) => ({ name: c.name, used: c.used, stuck: !c.used && hand.has(id) && this.mine - c.since >= STUCK_TURNS, idle: !c.used && c.held >= IDLE_TURNS })),
      ...(this.lands5 !== undefined && { lands5: this.lands5 }),
      late: this.late, lateEmpty: this.lateEmpty,
      landsLeft: [...this.seen].filter(([id, c]) => c.land && hand.has(id)).length,
    };
  }
}

/** Il rapporto di una partita già registrata, momento per momento. */
export function watchFrames(frames: Iterable<GameState>, me: PlayerId = 0): DeckReport {
  const w = new DeckWatcher(me);
  for (const f of frames) w.look(f);
  return w.report();
}
