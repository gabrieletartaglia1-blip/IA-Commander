/**
 * Veleno e Tossico: Tossico dato da un effetto (Skrelv), "they get poison counters equal to the difference" (Vraska).
 * Il danno da combattimento con Tossico resta in game.ts (`toxicOf`).
 */
import { COLORS, type Color } from '@iac/cards';
import { askOpt10, bag, colorsOf, findPerm, log } from '../game.ts';
import type { GameState, PlayerId } from '../types.ts';
import { c9, defineEffect, defineSentence } from './registry.ts';

const COLOR_NAMES: Record<string, string> = { W: 'bianco', U: 'blu', B: 'nero', R: 'rosso', G: 'verde' };

/** Il colore più comune fra le creature degli avversari (scelta dell'IA). */
function bestColor(state: GameState, player: PlayerId): Color {
  const n: Record<string, number> = {};
  for (const x of state.battlefield) if (x.controller !== player) for (const c of colorsOf(x.obj)) n[c] = (n[c] ?? 0) + 1;
  return ([...COLORS].sort((a, b) => (n[b] ?? 0) - (n[a] ?? 0))[0] ?? 'W') as Color;
}

defineSentence((s) => {
  if (/^Choose a color\. Another target creature you control gains toxic 1 and hexproof from that color until end of turn\. It can't be blocked by creatures of that color this turn$/.test(s)) return [c9('skrelv25', { target: 'another creature you control' as never })];
  if (/^If target player has fewer than nine poison counters, they get a number of poison counters equal to the difference$/.test(s)) return [c9('poisonTo25', { n: 9, target: 'player' as never })];
  return undefined;
});

/** Skrelv: Tossico 1, anti-malocchio dal colore scelto e imbloccabile da quel colore, fino a fine turno. */
defineEffect({
  id: 'skrelv25',
  resolve: ({ state, player, source, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x) return true;
    bag(source).skr25t = x.obj.id;
    const best = bestColor(state, player);
    askOpt10(state, player, source, { why: 'skrelv25', options: COLORS.map((c) => COLOR_NAMES[c] ?? c), min: 1, max: 1, ai: [COLORS.indexOf(best)] }, 'scegli un colore.');
    return true;
  },
  pick: ({ state, player, picks, src }) => {
    if (!src) return true;
    const x = findPerm(state, Number(src.x11?.skr25t));
    const c = COLORS[picks[0] ?? 0];
    if (!x || !c) return true;
    bag(x).toxG25 = { t: state.turn, n: 1 };
    bag(x).skr25 = { t: state.turn, c };
    log(state, `${x.obj.card.name} ha tossico 1 e anti-malocchio dal ${COLOR_NAMES[c]} fino a fine turno.`, player);
    return true;
  },
});

/** Vraska: il giocatore bersaglio arriva a N segnalini veleno. */
defineEffect<{ n?: number }>({
  id: 'poisonTo25',
  resolve: ({ state, e, target }) => {
    if (target?.kind !== 'player') return true;
    const q = state.players[target.id];
    const n = e.n ?? 9;
    if (q.poison < n) {
      log(state, `${q.name} arriva a ${n} segnalini veleno.`);
      q.poison = n;
    }
    return true;
  },
});

