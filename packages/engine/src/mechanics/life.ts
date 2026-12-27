/**
 * Vita: guadagnare e perdere punti vita.
 *
 * `gainLife` e `loseLife` sono le sole funzioni che cambiano la vita per un effetto (il danno
 * passa da `dealDamage`, i costi in vita restano dove si pagano):
 * - `gainLife` applica "non puoi guadagnare vita", i bonus (+N, raddoppi), "la tua vita non può
 *   cambiare" e fa scattare "whenever you gain life"; vale anche per il legame vitale;
 * - `loseLife` rispetta "la tua vita non può cambiare" e fa salire la velocità di chi è di turno.
 * Le abilità "whenever a player loses life" le fa scattare il controllo della vita a ogni passo.
 */
import { gain30 } from './w30-statics-rules.ts';
import type { CardObject, GameState, PlayerId } from '../types.ts';
import { noteHarm } from '../recap.ts';
import { adesso31, alivePlayers, fireWatchers, lifeLost, lifePlus15, log, noGain14, oppNoGain21, st11, w9Perms, w9st } from '../game.ts';
import { NUMW, num } from '../text.ts';
import { gainBecomesLoss } from './rules.ts';
import { vita32, type Count, c9, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/** `player` guadagna `n` punti vita (con tutte le regole che cambiano il guadagno). */
export function gainLife(state: GameState, player: PlayerId, n: number) {
  const p = state.players[player];
  if (noGain14(state) || oppNoGain21(state, player)) return;
  if (n > 0 && (n = gain30(state, player, n)) <= 0) return;
  if (st11(state)[`noGain19:${player}`] === state.turn) return;
  if (((st11(state).noGain30 ?? []) as number[]).includes(player)) return;
  if (n > 0 && gainBecomesLoss(state, player)) {
    log(state, `${p.name} perde ${n} punti vita invece di guadagnarli.`, player);
    loseLife(state, player, n);
    return;
  }
  // Teferi's Protection e simili: la vita non può cambiare.
  if (st11(state).lifeLock?.[player]) return;
  n = lifePlus15(state, player, n);
  n *= 2 ** w9Perms(state, player, (f) => f.doubleLifeGain).length;
  w9st(state).life ??= state.players.map((x) => x.life);
  if (n > 0) w9st(state).life![player] += n;
  if (n > 0) {
    const k = `gl18:${player}`;
    const cur = st11(state)[k] as { t: number; n: number } | undefined;
    st11(state)[k] = { t: state.turn, n: (cur?.t === state.turn ? cur.n : 0) + n };
    const kc = `glc20:${player}`;
    const cc = st11(state)[kc] as { t: number; n: number } | undefined;
    st11(state)[kc] = { t: state.turn, n: (cc?.t === state.turn ? cc.n : 0) + 1 };
  }
  p.life += n;
  log(state, `${p.name} guadagna ${n} punti vita.`, player);
  if (n > 0) fireWatchers(state, 'gainLife', { obj: p.hand[0] ?? p.library[0] ?? { id: -1, card: p.commandZone[0]?.card, owner: player, isCommander: false } as CardObject, controller: player }, undefined, undefined, n);
  // Ondata 30: False Cure.
  const f30 = st11(state).falsa30 as { t: number; n: number } | undefined;
  if (n > 0 && f30?.t === state.turn) { loseLife(state, player, 2 * n * f30.n); log(state, `${p.name} perde ${2 * n * f30.n} punti vita (False Cure).`, player); }
}

/** `pid` perde `n` punti vita (non danno). */
export function loseLife(state: GameState, pid: PlayerId, n: number) {
  const q = state.players[pid];
  if (q.lost || n <= 0) return;
  if (st11(state).lifeLock?.[pid] || st11(state).noLoss30 === state.turn) return;
  const by = adesso31();
  if (by) noteHarm(state, by.source.card.name, by.controller, pid, n, 'loss');
  q.life -= n;
  lifeLost(state, pid);
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^Target (player|opponent) loses ${NUMW} life$`).exec(s))) return [targetLosesLife.make({ whose: m[1] === 'player' ? 'player' : 'opponent', count: num(m[2]) })];
  if ((m = new RegExp(`^Target player loses ${NUMW} life and you gain ${NUMW} life$`).exec(s))) return [targetLosesLife.make({ whose: 'player', count: num(m[1]) }), { kind: 'gainLife', n: num(m[2]) }];
  if (/^Target opponent loses that much life$/.test(s)) return [c9('oppLosesThatMuch', { target: 'opponent' })];
  if (/^You gain that much life$/.test(s)) return [c9('gainThatMuch')];
  if (/^Draw a card, then you lose life equal to the number of cards in your hand$/.test(s)) return [{ kind: 'draw', n: 1 }, c9('loseHandSize')];
  if ((m = /^Each player loses (\d+) life$/.exec(s))) return [eachPlayerLosesLife.make({ count: Number(m[1]) })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Effetti
// ---------------------------------------------------------------------------------------------

/** "Target player/opponent loses N life". */
export const targetLosesLife = defineTypedEffect<Count & { whose: 'player' | 'opponent' }>({
  id: 'targetLoses',
  encode: (p) => ({ target: p.whose, n: p.count }),
  decode: (e) => ({ whose: e.target === 'opponent' ? 'opponent' : 'player', count: e.n ?? 1 }),
  resolve: ({ state, player, p, target }) => {
    if (target?.kind !== 'player') return true;
    loseLife(state, target.id, p.count);
    log(state, `${state.players[target.id].name} perde ${p.count} punti vita.`, player);
    return true;
  },
});

/** "Target opponent loses that much life" (la quantità dell'innesco). */
defineEffect({
  id: 'oppLosesThatMuch',
  resolve: ({ state, player, target, item }) => {
    const amount = item?.amount ?? 0;
    if (target?.kind !== 'player' || !amount) return true;
    loseLife(state, target.id, amount);
    log(state, `${state.players[target.id].name} perde ${amount} punti vita.`, player);
    return true;
  },
});

/** "You gain that much life". */
defineEffect({
  id: 'gainThatMuch',
  resolve: ({ state, player, item }) => {
    if (item?.amount) gainLife(state, player, item.amount);
    return true;
  },
});

/** "Target player gains N life". */
defineCountEffect({
  id: 'gainTarget17',
  fallback: 0,
  resolve: ({ state, p, target }) => {
    if (target?.kind === 'player') gainLife(state, target.id, p.count);
    return true;
  },
});

/** Pagare tanti punti vita quanti i colori dell'identità del comandante. */
defineEffect({
  id: 'payLifeCI',
  resolve: ({ state, player }) => {
    const p = state.players[player];
    const n = p.colorIdentity.length;
    loseLife(state, player, n); vita32(state, player, n);
    log(state, `${p.name} paga ${n} punti vita.`, player);
    return true;
  },
});

/** "… then you lose life equal to the number of cards in your hand". */
defineEffect({
  id: 'loseHandSize',
  resolve: ({ state, player }) => {
    const p = state.players[player];
    loseLife(state, player, p.hand.length);
    log(state, `${p.name} perde ${p.hand.length} punti vita.`, player);
    return true;
  },
});

/** "Each player loses N life". */
export const eachPlayerLosesLife = defineCountEffect({
  id: 'eachLose15',
  fallback: 0,
  resolve: ({ state, player, p }) => {
    for (const q of alivePlayers(state)) loseLife(state, q.id, p.count);
    log(state, `Ogni giocatore perde ${p.count} punti vita.`, player);
    return true;
  },
});
