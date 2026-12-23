/**
 * Ondata 32, gruppo f: Channel ("any time you could activate a mana ability, you may pay 1 life. If you do, add {C}").
 *
 * Il giocatore umano paga quando vuole con l'azione `life32` (un tasto accanto alla riserva di mana). L'IA paga i punti vita
 * solo per lanciare una magia che senza non potrebbe pagare: li mette nel piano di pagamento (`life29`). Sta da solo perché
 * lo usa mana.ts, che non deve importare il motore.
 */
import type { ManaCost } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';

/** Gli agganci di game.ts per queste carte (li riempiono w32-f.ts e w32-f2.ts: importarli da game.ts cambierebbe l'ordine dei moduli). */
export const GANCI32F: {
  /** Time Vault: vero se si aspetta la risposta di chi sta per cominciare il turno; `salta`: il turno di `p` si salta. */
  domanda?: (state: GameState) => boolean;
  salta?: (state: GameState, p: PlayerId) => boolean;
  /** Channel: paga 1 punto vita per {C}. */
  paga?: (state: GameState, p: PlayerId) => boolean;
  /** Shahrazad: comincia la sotto-partita; vero se è finita e si è tornati a quella principale. */
  inizia?: (state: GameState) => void;
  finita?: (state: GameState) => boolean;
} = {};
/** Il permesso dato da Channel a questo giocatore vale ancora (fino a fine turno)? */
export const canale32 = (state: GameState, player: PlayerId): boolean => { const c = state.x11?.channel32 as { t: number; ps: PlayerId[] } | undefined; return !!c && c.t === state.turn && c.ps.includes(player) && !state.players[player].lost; };
/** Quanti punti vita l'IA è disposta a pagare per una magia (ne tiene sempre almeno dieci). */
export const vitaIA32 = (state: GameState, player: PlayerId): number => Math.max(0, state.players[player].life - 10);
/** Per l'IA: il pagamento con meno punti vita possibile, se quello normale non riesce. */
export function pianoCanale32(state: GameState, player: PlayerId, rest: ManaCost, obj: CardObject | undefined, prova: (c: ManaCost) => { tap: Permanent[] } | undefined): { tap: Permanent[]; vita: number } | undefined {
  if (!obj || state.players[player].isHuman || !canale32(state, player)) return undefined;
  const incolori = rest.pips.filter((p) => p.includes('C')).length, max = Math.min(vitaIA32(state, player), rest.generic + incolori);
  for (let k = 1; k <= max; k++) {
    const via = Math.min(k, incolori);
    let n = via;
    const plan = prova({ generic: rest.generic - (k - via), pips: rest.pips.filter((p) => !(n > 0 && p.includes('C') && n--)) });
    if (plan) return { tap: plan.tap, vita: k };
  }
  return undefined;
}
