/**
 * Macinare: le carte che vanno dalla cima del grimorio al cimitero.
 *
 * Qui stanno insieme la lettura delle frasi e l'esecuzione degli effetti "macina" che prima
 * erano sparsi tra le ondate 9, 10, 11, 16, 21 e 22. Gli id degli effetti restano quelli di
 * prima, così le carte vengono lette esattamente come prima (stessa impronta).
 *
 * Restano per ora in abilities.ts/game.ts gli effetti tipizzati `mill` e `playerMill`, e le
 * righe intere di singole carte (Whenever ~ attacks, mill three…; {1}{B}: Each player mills a card).
 */
import type { CardObject, GameState, PlayerId, PlayerState } from '../types.ts';
import { spec16Ok } from '../abilities.ts';
import { NUM, NUM_RE, num } from '../text.ts';
import { addPlusCounters, alivePlayers, askChoice, bag, bestFirst, castSpec16, dauthi11, findPerm, isLand, lastSacPower, log, pickCards11 } from '../game.ts';
import { c9, data, defineEffect, defineSentence } from './registry.ts';

/** Sposta le prime `n` carte del grimorio di `q` nel cimitero e le restituisce. */
function millCards(q: PlayerState, n: number): CardObject[] {
  const milled = q.library.splice(0, n);
  q.graveyard.push(...milled);
  return milled;
}

function logMilled(state: GameState, q: PlayerState, n: number, player: PlayerId) {
  log(state, `${q.name} macina ${n} carte.`, player);
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^That player mills that many cards$/.test(s)) return [c9('thatPlayerMillsThatMuch')];
  if (/^Mill three cards\. You may put a land card from among them into your hand$/.test(s)) return [c9('millTakeLand', { n: 3 })];
  if (/^Target player mills cards equal to the sacrificed creature's power$/.test(s)) return [c9('millSacPower', { target: 'player' })];
  if ((m = new RegExp(`^Each player mills ${NUM_RE} cards?$`).exec(s))) return [c9('eachMill16', { n: num(m[1]) })];
  if ((m = /^Target (player|opponent) mills half their library, rounded (down|up)$/.exec(s))) return [c9('millHalf21', { target: m[1] as 'player' | 'opponent', m: m[2] === 'up' ? 1 : 0 })];
  if ((m = /^Mill (two|three|four|five|six) cards\. (You may put|Put) (up to two|up to one|an?|all) (.+?) cards? (?:milled this way |from among (?:them|the cards milled this way|the milled cards) )?into your hand(\. If you don't, put a \+1\/\+1 counter on ~)?$/.exec(s))) {
    const sp0 = m[3] === 'all' ? m[4].replace(/^(\w+) and (\w+)$/, '$1 or $2') : m[4];
    const sp = / or /.test(sp0) ? sp0.replace(/,? or /g, ' or ').replace(/, /g, ' or ') : sp0.replace(/, /g, ' ');
    if (spec16Ok(sp)) {
      const d: MillPickData = { sp, ctr: !!m[5], must: m[2] === 'Put' && !/up to/.test(m[3]), ...(m[3] === 'all' && { all: 1 }) };
      return [c9('millPick22', { n: NUM[m[1]], m: m[3] === 'up to two' ? 2 : 1, s: JSON.stringify(d) })];
    }
  }
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Effetti
// ---------------------------------------------------------------------------------------------

/** "Each player mills N cards". */
defineEffect<{ n: number }>({
  id: 'eachMill16',
  resolve: ({ state, player, e }) => {
    for (const q of alivePlayers(state)) millCards(q, e.n ?? 1);
    log(state, `Ogni giocatore macina ${e.n} carte.`, player);
    return true;
  },
});

/** "{1}{B}: Each player mills a card" (con Dauthi Voidwalker le carte avversarie vanno in esilio). */
defineEffect<{ n?: number }>({
  id: 'millEach11',
  resolve: ({ state, player, e }) => {
    for (const q of state.players.filter((x) => !x.lost)) {
      for (const o of q.library.splice(0, e.n ?? 1)) {
        if (dauthi11(state, o)) {
          q.exile.push(o);
          bag(o).void = true;
        } else q.graveyard.push(o);
      }
    }
    log(state, `Ogni giocatore macina ${e.n ?? 1} carta.`, player);
    return true;
  },
});

/** "Target player mills half their library, rounded down/up" (m: 1 = per eccesso). */
defineEffect<{ m?: number }>({
  id: 'millHalf21',
  resolve: ({ state, player, e, target }) => {
    if (target?.kind !== 'player') return true;
    const q = state.players[target.id];
    const n = e.m === 1 ? Math.ceil(q.library.length / 2) : Math.floor(q.library.length / 2);
    millCards(q, n);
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
    logMilled(state, who, millCards(who, lastSacPower()).length, player);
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
    logMilled(state, v, millCards(v, amount).length, player);
    return true;
  },
});

/** "Mill three cards. You may put a land card from among them into your hand". */
defineEffect<{ n?: number }>({
  id: 'millTakeLand',
  resolve: ({ state, player, source, e }) => {
    const p = state.players[player];
    const milled = millCards(p, e.n ?? 3);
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

/** Dati di millPick22: descrizione delle carte, segnalino se non prendi nulla, obbligo, "all". */
interface MillPickData { sp: string; ctr: boolean; must: boolean; all?: number }

/** "Mill N cards. You may put a X card from among them into your hand[. If you don't, put a +1/+1 counter on ~]". */
defineEffect<{ n?: number; m?: number; s: string }>({
  id: 'millPick22',
  resolve: ({ state, player, source, e }) => {
    const q = state.players[player];
    const milled = millCards(q, e.n ?? 3);
    logMilled(state, q, milled.length, player);
    const d = data<MillPickData>(e);
    const cs = bestFirst(milled.filter((o) => castSpec16(o, d.sp)));
    // Ondata 23: "put all X cards from among them into your hand".
    if (d.all) {
      for (const o of cs) { const i = q.graveyard.indexOf(o); if (i >= 0) { q.graveyard.splice(i, 1); q.hand.push(o); } }
      if (cs.length) log(state, `${q.name} prende in mano ${cs.map((o) => o.card.name).join(', ')}.`, player);
      return true;
    }
    bag(source).mp22 = d.ctr ? 1 : 0;
    if (!cs.length) { if (d.ctr) { const me = findPerm(state, source.id); if (me) addPlusCounters(state, me, 1); } return true; }
    pickCards11(state, player, source, 'millPick22', cs, `quale carta macinata prendi in mano?${d.ctr ? ' (nessuna = segnalino +1/+1)' : ''}`, d.must ? 1 : 0, e.m ?? 1);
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
