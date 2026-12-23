/** Ondata 31, inneschi su altri eventi: le votazioni. */
import { st11 } from '../game.ts';
import type { GameState, PlayerId } from '../types.ts';
import { VOTI31 } from './registry.ts';
import { note } from './turn-log.ts';
import { rules30 } from './w30-statics-lib.ts';

/** Quanti voti ha un giocatore; chi decide i voti (Illusion of Choice). */
export const votiDi31 = (s: GameState, p: PlayerId): number => 1 + rules30(s, 'vote31', p).length;
export const votaPer31 = (s: GameState, p: PlayerId): PlayerId => { const v = st11(s).voti31 as { p: PlayerId; t: number } | undefined; return v?.t === s.turn && !s.players[v.p].lost ? v.p : p; };

VOTI31.n = votiDi31;
VOTI31.per = votaPer31;
/** La votazione è finita: chi ha votato cosa resta scritto per gli inneschi. */
VOTI31.fine = (s, voti, player) => { st11(s).esito31 = voti; note(s, { e: 'voto31', p: player }); };
