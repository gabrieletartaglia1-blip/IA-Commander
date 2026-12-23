/** Ondata 32, gruppo b: i ganci di game.ts, riempiti da w32-b.ts (a parte, per non creare importazioni circolari). Di base non fanno nulla. */
import type { Attack, Block, CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';

export const B32 = {
  /** L'attaccante lo decide un altro giocatore: `true` se glielo sta chiedendo. */
  attacchi: (_s: GameState): boolean => false,
  /** Un permanente torna attaccando: il combattimento si fa anche senza altri attaccanti. */
  torna: (_s: GameState, _p: PlayerId): boolean => false,
  /** Appena dichiarati gli attaccanti. */
  dichiarati: (_s: GameState, _p: PlayerId): void => {},
  /** I blocchi di `pendingBlockers[0]` li decide qualcun altro: `true` se li ha dichiarati o li sta chiedendo. */
  blocchi: (_s: GameState, _dichiara: (p: PlayerId, b: Block[]) => void): boolean => false,
  /** Gli obblighi di blocco (`f`), o i blocchi così come sono se non li ha scelti il difensore. */
  obblighi: (_s: GameState, _p: PlayerId, _b: Block[], f: () => Block[]): Block[] => f(),
  /** Chi blocca una creatura della banda le blocca tutte. */
  bande: (_s: GameState, b: Block[]): Block[] => b,
  /** Prima del danno: chi deve dividerlo lo divide. `true` se si aspetta una risposta. */
  danni: (_s: GameState): boolean => false,
  /** Il danno di questo attaccante si divide liberamente: niente ordine dei bloccanti. */
  altri: (_s: GameState, _a: Attack): boolean => false,
  /** Il danno già diviso: [id del permanente, o −1−giocatore; quanto]. */
  daAtt: (_s: GameState, _x: Permanent, _n: number): [number, number][] | undefined => undefined,
  daBlo: (_s: GameState, _b: Permanent, _a: Permanent, _n: number): number | undefined => undefined,
  /** Il giocatore non può saltare questo combattimento (lancia un errore). */
  saltare: (_s: GameState, _p: PlayerId): void => {},
  tettoX: (_s: GameState, _p: PlayerId, _o: CardObject, x: number): number => x,
  bersagli: (_s: GameState, _src: CardObject | undefined, r: TargetRef[]): TargetRef[] => r,
};
