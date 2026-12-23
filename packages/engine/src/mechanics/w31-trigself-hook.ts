/** Ondata 31, inneschi su sé stesse: gli agganci che game.ts chiama e che `w31-trigself-*.ts` riempiono (qui nessuna dipendenza). */
import type { Block, CardObject, GameState, Permanent, PlayerId } from '../types.ts';

export const TSELF31: {
  /** Il permesso di giocare una carta esiliata vale adesso? (`false` = no) */
  playable?: (state: GameState, entry: object) => boolean;
  /** Sovrapprezzi delle carte esiliate da un effetto. */
  cost?: (state: GameState, obj: CardObject, cost: { generic: number; pips: string[][] }) => void;
  /** Il permanente resta fuori fase anche all'inizio del turno del suo controllore. */
  stay?: (state: GameState, x: Permanent) => boolean;
  /** Vale ancora un cambiamento con durata `…31`? */
  alive?: (state: GameState, e: { id: number; until: string; src: number; by: PlayerId }) => boolean;
  /** I segnalini storditore non si possono togliere da questo permanente. */
  keepStun?: (state: GameState, x: Permanent) => boolean;
  /** Questo giocatore non può lanciare la carta (nomi vietati, tipi vietati nel suo turno…). */
  noCast?: (state: GameState, player: PlayerId, o: CardObject) => boolean;
  /** Una magia appena pagata con mana di un artefatto. */
  artifactMana?: (state: GameState, player: PlayerId, o: CardObject) => void;
  /** Il giocatore che questa creatura deve attaccare, se può. */
  mustAtk?: (state: GameState, x: Permanent) => PlayerId | undefined;
  /** All'inizio di ogni turno: finiscono i testi prestati "fino alla fine del turno". */
  turn?: (state: GameState, player: PlayerId) => void;
  /** I blocchi dichiarati, corretti da chi li limita o li sceglie al posto del difensore. */
  blocks?: (state: GameState, player: PlayerId, blocks: Block[]) => Block[] | undefined;
  /** Questa creatura non può attaccare quel giocatore. */
  atkNo?: (state: GameState, atk: Permanent, defender: PlayerId) => boolean;
  /** Questa creatura non può diventare sospettata. */
  noSuspect?: (state: GameState, x: Permanent) => boolean;
  /** "If enchanted player would lose life, they lose twice that much life instead": quante volte raddoppia. */
  loseMul?: (state: GameState, player: PlayerId) => number;
} = {};

/** Mana prodotto da Tesori e Caverne ancora nella riserva, e quanto ne è stato speso per una carta (`mana31`). */
const SRC = ['Treasure', 'Cave', 'Artifact'];
const sub = (x: Permanent, t: string) => new RegExp(`\\b${t}\\b`).test(x.obj.card.typeLine) || (t === 'Treasure' && x.obj.card.name === 'Treasure');
export function tapped31(state: GameState, player: PlayerId, perm: Permanent, n: number): void {
  if (state.players[player].manaPool.length === n && state.players[player].x11) delete state.players[player].x11!.src31;
  for (const t of SRC) if (n > 0 && sub(perm, t)) { const b = ((state.players[player].x11 ??= {}).src31 ??= {}) as Record<string, number>; b[t] = (b[t] ?? 0) + n; }
}
export function paid31(state: GameState, player: PlayerId, obj: CardObject, plan: { tap: Permanent[]; pool: unknown[] }): void {
  const b = (state.players[player].x11?.src31 ?? {}) as Record<string, number>;
  const out: Record<string, number> = {};
  for (const t of SRC) { const n = Math.min(b[t] ?? 0, plan.pool.length) + plan.tap.filter((x) => sub(x, t)).length; if (n) out[t] = n; }
  if (Object.keys(out).length) (obj.x11 ??= {}).mana31 = out; else if (obj.x11) delete obj.x11.mana31;
  if (out.Artifact) TSELF31.artifactMana?.(state, player, obj);
  if (state.players[player].x11) delete state.players[player].x11!.src31;
}
