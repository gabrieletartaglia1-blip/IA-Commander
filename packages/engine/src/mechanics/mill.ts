/**
 * Macinare: le carte che vanno dalla cima del grimorio al cimitero.
 *
 * Qui stanno insieme la lettura delle frasi e l'esecuzione degli effetti "macina" che prima
 * erano sparsi tra le ondate 9, 10, 11, 16, 21 e 22. Gli id degli effetti restano quelli di
 * prima, così le carte vengono lette esattamente come prima (stessa impronta).
 *
 * La macina vera e propria è `millCards` in game.ts (usata da tutti, anche fuori da qui).
 * Restano per ora in abilities.ts/game.ts gli effetti tipizzati `mill` e `playerMill`, e le
 * righe intere di singole carte (Whenever ~ attacks, mill three…; {1}{B}: Each player mills a card).
 */
import type { GameState, PlayerId, PlayerState } from '../types.ts';
import { spec16Ok } from '../abilities.ts';
import { NUM, NUM_RE, num } from '../text.ts';
import { alivePlayers, askChoice, bag, bestFirst, castSpec16, findPerm, isLand, lastSacPower, log, millCards, pickCards11 } from '../game.ts';
import { addPlusCounters } from './counters.ts';
import { c9, data, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

function logMilled(state: GameState, q: PlayerState, n: number, player: PlayerId) {
  log(state, `${q.name} macina ${n} carte.`, player);
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^That player mills that many cards$/.test(s)) return [c9('thatPlayerMillsThatMuch')];
  if (/^Mill three cards\. You may put a land card from among them into your hand$/.test(s)) return [millTakeLand.make({ count: 3 })];
  if (/^Target player mills cards equal to the sacrificed creature's power$/.test(s)) return [c9('millSacPower', { target: 'player' })];
  if ((m = new RegExp(`^Each player mills ${NUM_RE} cards?$`).exec(s))) return [eachPlayerMills.make({ count: num(m[1]) })];
  if ((m = /^Target (player|opponent) mills half their library, rounded (down|up)$/.exec(s))) return [millHalf.make({ whose: m[1] as 'player' | 'opponent', roundUp: m[2] === 'up' })];
  if ((m = /^Mill (two|three|four|five|six) cards\. (You may put|Put) (up to two|up to one|an?|all) (.+?) cards? (?:milled this way |from among (?:them|the cards milled this way|the milled cards) )?into your hand(\. If you don't, put a \+1\/\+1 counter on ~)?$/.exec(s))) {
    const sp0 = m[3] === 'all' ? m[4].replace(/^(\w+) and (\w+)$/, '$1 or $2') : m[4];
    const sp = / or /.test(sp0) ? sp0.replace(/,? or /g, ' or ').replace(/, /g, ' or ') : sp0.replace(/, /g, ' ');
    if (spec16Ok(sp)) {
      return [millAndTake.make({ count: NUM[m[1]], take: m[3] === 'up to two' ? 2 : 1, what: sp, counterIfNone: !!m[5], must: m[2] === 'Put' && !/up to/.test(m[3]), all: m[3] === 'all' })];
    }
  }
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Effetti
// ---------------------------------------------------------------------------------------------

/** Quante carte (X_N = X). */
interface Count {
  count: number;
}

/** "Each player mills N cards". */
export const eachPlayerMills = defineTypedEffect<Count>({
  id: 'eachMill16',
  encode: (p) => ({ n: p.count }),
  decode: (e) => ({ count: e.n ?? 1 }),
  resolve: ({ state, player, p }) => {
    for (const q of alivePlayers(state)) millCards(state, q, p.count);
    log(state, `Ogni giocatore macina ${p.count} carte.`, player);
    return true;
  },
});

/** "{1}{B}: Each player mills a card". */
defineTypedEffect<Count>({
  id: 'millEach11',
  encode: (p) => ({ n: p.count }),
  decode: (e) => ({ count: e.n ?? 1 }),
  resolve: ({ state, player, p }) => {
    for (const q of state.players.filter((x) => !x.lost)) millCards(state, q, p.count);
    log(state, `Ogni giocatore macina ${p.count} carta.`, player);
    return true;
  },
});

/** "Target player mills half their library, rounded down/up". */
export const millHalf = defineTypedEffect<{ whose: 'player' | 'opponent'; roundUp: boolean }>({
  id: 'millHalf21',
  encode: (p) => ({ target: p.whose, m: p.roundUp ? 1 : 0 }),
  decode: (e) => ({ whose: e.target === 'opponent' ? 'opponent' : 'player', roundUp: e.m === 1 }),
  resolve: ({ state, player, p, target }) => {
    if (target?.kind !== 'player') return true;
    const q = state.players[target.id];
    const n = p.roundUp ? Math.ceil(q.library.length / 2) : Math.floor(q.library.length / 2);
    millCards(state, q, n);
    logMilled(state, q, n, player);
    return true;
  },
});

/** "Target player mills cards equal to the sacrificed creature's power". */
defineEffect({
  id: 'millSacPower',
  resolve: ({ state, player, target }) => {
    const who = target?.kind === 'player' ? state.players[target.id] : undefined;
    if (!who) return true;
    logMilled(state, who, millCards(state, who, lastSacPower()).length, player);
    return true;
  },
});

/** "That player mills that many cards" (il giocatore e la quantità dell'innesco). */
defineEffect({
  id: 'thatPlayerMillsThatMuch',
  resolve: ({ state, player, item }) => {
    const who = item?.subjectPlayer;
    const amount = item?.amount ?? 0;
    if (who === undefined || !amount) return true;
    const v = state.players[who];
    logMilled(state, v, millCards(state, v, amount).length, player);
    return true;
  },
});

/** "Mill three cards. You may put a land card from among them into your hand". */
export const millTakeLand = defineTypedEffect<Count>({
  id: 'millTakeLand',
  encode: (p) => ({ n: p.count }),
  decode: (e) => ({ count: e.n ?? 3 }),
  resolve: ({ state, player, source, p: { count } }) => {
    const p = state.players[player];
    const milled = millCards(state, p, count);
    logMilled(state, p, milled.length, player);
    const lands = milled.filter(isLand);
    if (!lands.length) return true;
    if (p.isHuman) {
      askChoice(state, player, source, { kind: 'card', ids: lands.map((o) => o.id), zone: 'graveyard', dest: 'hand', optional: true }, `${source.card.name}: puoi prendere una terra tra quelle macinate.`);
      return true;
    }
    p.graveyard.splice(p.graveyard.indexOf(lands[0]), 1);
    p.hand.push(lands[0]);
    return true;
  },
});

/** I campi di millPick22 nel copione (JSON in s). */
interface MillPickData { sp: string; ctr: boolean; must: boolean; all?: number }

interface MillAndTake {
  /** Quante carte macinare. */
  count: number;
  /** Quante se ne possono prendere (1 o 2). */
  take: number;
  /** Quali carte ("creature", "land or instant"…). */
  what: string;
  /** "If you don't, put a +1/+1 counter on ~". */
  counterIfNone: boolean;
  /** "Put" invece di "You may put". */
  must: boolean;
  /** "Put all … into your hand". */
  all: boolean;
}

/** "Mill N cards. You may put a X card from among them into your hand[. If you don't, put a +1/+1 counter on ~]". */
export const millAndTake = defineTypedEffect<MillAndTake>({
  id: 'millPick22',
  encode: (p) => {
    const d: MillPickData = { sp: p.what, ctr: p.counterIfNone, must: p.must, ...(p.all && { all: 1 }) };
    return { n: p.count, m: p.take, s: JSON.stringify(d) };
  },
  decode: (e) => {
    const d = data<MillPickData>(e);
    return { count: e.n ?? 3, take: e.m ?? 1, what: d.sp, counterIfNone: d.ctr, must: d.must, all: !!d.all };
  },
  resolve: ({ state, player, source, p }) => {
    const q = state.players[player];
    const milled = millCards(state, q, p.count);
    logMilled(state, q, milled.length, player);
    const cs = bestFirst(milled.filter((o) => castSpec16(o, p.what)));
    // Ondata 23: "put all X cards from among them into your hand".
    if (p.all) {
      for (const o of cs) { const i = q.graveyard.indexOf(o); if (i >= 0) { q.graveyard.splice(i, 1); q.hand.push(o); } }
      if (cs.length) log(state, `${q.name} prende in mano ${cs.map((o) => o.card.name).join(', ')}.`, player);
      return true;
    }
    bag(source).mp22 = p.counterIfNone ? 1 : 0;
    if (!cs.length) { if (p.counterIfNone) { const me = findPerm(state, source.id); if (me) addPlusCounters(state, me, 1); } return true; }
    pickCards11(state, player, source, 'millPick22', cs, `quale carta macinata prendi in mano?${p.counterIfNone ? ' (nessuna = segnalino +1/+1)' : ''}`, p.must ? 1 : 0, p.take);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    const q = state.players[player];
    for (const i of picks) { const o = q.graveyard.find((x) => x.id === ids[i]); if (o) { q.graveyard.splice(q.graveyard.indexOf(o), 1); q.hand.push(o); log(state, `${q.name} prende in mano ${o.card.name}.`, player); } }
    if (!picks.length && bag(src).mp22) { const me = findPerm(state, src.id); if (me) addPlusCounters(state, me, 1); }
    return true;
  },
});
