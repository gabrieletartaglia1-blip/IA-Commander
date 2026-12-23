/** Ondata 32: i punti in cui game.ts chiama le congiure. Li riempie `w32-e.ts` (qui niente import del motore, per l'ordine di caricamento). */
import type { Card } from '@iac/cards';
import type { GameState, PlayerId, PlayerState } from '../types.ts';

export const CONG32: { primo?: (s: GameState) => void; prepara?: (s: GameState) => void; mano?: (p: PlayerState) => number; rivelabile?: (s: GameState, p: PlayerId) => boolean } = {};
/** È una congiura? */
export const congiura32 = (c: Card): boolean => /\bConspiracy\b/.test(c.typeLine);
export const primo32 = (s: GameState): void => CONG32.primo?.(s);
export const prepara32 = (s: GameState): void => CONG32.prepara?.(s);
export const mano32 = (p: PlayerState): number => CONG32.mano?.(p) ?? 7;
export const rivelabile32 = (s: GameState, p: PlayerId): boolean => !!CONG32.rivelabile?.(s, p);
