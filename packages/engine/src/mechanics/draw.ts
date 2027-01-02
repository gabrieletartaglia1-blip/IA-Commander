/**
 * Pescare e scartare.
 *
 * `drawCards`, `discardObj` e `discardCards` sono le sole funzioni che muovono carte dal grimorio
 * alla mano pescando, o dalla mano al cimitero scartando:
 * - `drawCards` applica Narset ("non più di una carta"), le pescate in più (Archivio, ecc.),
 *   Dragare, la sconfitta per grimorio vuoto (e Laboratory Maniac) e fa scattare "whenever you draw";
 * - `discardObj` gestisce Follia e fa scattare "whenever you discard";
 * - `discardCards` fa scegliere all'umano quali carte scartare; per l'IA scarta le meno utili.
 */
import { noDisc30 } from './w30-statics-more.ts';
import { resolving30 } from '../game.ts';
import { draw30 } from './w30-statics-rules.ts';
import { draw31 } from './w31-statics1-lib.ts';
import { scriptFor } from '../abilities.ts';
import {
  LAST16,
  alivePlayers,
  askChoice,
  askOpt10,
  bag,
  castSpec16,
  cmcOf,
  creaturesOf,
  discard16,
  discarded11,
  discarded14,
  dredgeDraw12,
  drew11,
  drew14,
  edictCandidates,
  edictFor,
  findPerm,
  fireTriggers,
  fireWatchers,
  hasSubtype,
  isCreature,
  isLand,
  isType,
  log,
  opponents,
  pickCards11,
  pickPerms11,
  power,
  pushStack,
  resolveEffects,
  rng,
  sacrifice,
  shuffle16,
  st11,
  tPerm10,
  w9Perms,
  w9st,
  worstFirst,
} from '../game.ts';
import type { CardObject, GameState, PlayerId } from '../types.ts';
import { NUM, NUMW, NUM_RE, num } from '../text.ts';
import { addPlusCounters } from './counters.ts';
import { bottom312, leng312 } from './w31-statics2-lib.ts';
import { ACT30, c9, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

// ---------------------------------------------------------------------------------------------
// Primitive
// ---------------------------------------------------------------------------------------------

/** `player` pesca `n` carte, una alla volta. */
import { draw29, drawCount29 } from './w29-statics-rules.ts';
export function drawCards(state: GameState, player: PlayerId, n: number) {
  const p = state.players[player];
  n = drawCount29(state, player, n);
  const w = w9st(state);
  if (w.drawsTurn !== state.turn) {
    w.draws = {};
    w.drawsTurn = state.turn;
  }
  const draws = (w.draws ??= {});
  const narset = w9Perms(state, undefined, (f) => f.oppOneDraw).some((x) => x.controller !== player);
  const archive = w9Perms(state, player, (f) => f.drawTwoExceptFirst).length;
  const all23 = w9Perms(state, player, (f) => f.drawTwoAll23).length;
  for (let i = 0; i < n; i++) {
    if (narset && (draws[player] ?? 0) >= 1) {
      log(state, `${p.name} non può pescare più di una carta in questo turno.`, player);
      return;
    }
    // "Except the first one you draw in each of your draw steps": una carta pescata nel mantenimento non conta.
    const exempt = state.step === 'draw' && state.active === player && w.drawStep !== state.turn;
    if (exempt) w.drawStep = state.turn;
    if (draw30(state, player, draws[player] ?? 0)) continue;
    if (draw31(state, player, exempt, draws[player] ?? 0)) continue;
    if (draw29(state, player, exempt)) continue;
    if (ACT30.draw?.(state, player)) continue;
    draws[player] = (draws[player] ?? 0) + 1;
    if ((archive && !exempt) || all23) {
      for (let k = 0; k < (exempt ? 0 : archive) + all23; k++) {
        const extra = bottom312(state, player) ? p.library.pop() : p.library.shift();
        if (!extra) {
          p.drewFromEmpty = true;
          return;
        }
        p.hand.push(extra);
      }
    }
    if (dredgeDraw12(state, player)) continue;
    const c = bottom312(state, player) ? p.library.pop() : p.library.shift();
    if (!c) {
      p.drewFromEmpty = true;
      if (w9Perms(state, player, (f) => f.labMan).length) p.labWin = true;
      return;
    }
    p.hand.push(c);
    state.revealSnap?.drawn.push(c.id);
    drew11(state, player, c, exempt);
    drew14(state, player, c, draws[player] === 1);
    fireWatchers(state, 'draw', { obj: c, controller: player });
  }
}

/** Scarta una carta: con Follia va in esilio e si può lanciare pagando il suo costo. */
export function discardObj(state: GameState, pid: PlayerId, o: CardObject) {
  const pl = state.players[pid];
  const i = pl.hand.indexOf(o);
  if (i < 0) return;
  if (noDisc30(state, pid, resolving30())) return;
  pl.hand.splice(i, 1);
  discarded14(state, o);
  discard16(state, pid, o);
  const mad = scriptFor(o.card).madness;
  if (mad) {
    pl.exile.push(o);
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: pid, effects: [], text: `Follia: lancia ${o.card.name} per ${mad} o mettila nel cimitero.`, madness: mad });
  } else if (leng312(state, pid, o)) pl.library.unshift(o); else pl.graveyard.push(o);
  discarded11(state, pid, o);
  st11(state)[`disc23:${pid}`] = state.turn;
  { const k = st11(state)[`discN23:${pid}`] as { t: number; n: number } | undefined; st11(state)[`discN23:${pid}`] = { t: state.turn, n: (k?.t === state.turn ? k.n : 0) + 1 }; }
}

/** Quanto conviene tenere una carta in mano (più basso = si scarta prima). */
export function discardValue(o: CardObject, landsOnField: number): number {
  if (isLand(o)) return landsOnField >= 6 ? 0 : 5;
  return 10 - o.card.cmc;
}

/** Scarta N carte: l'umano le sceglie, l'IA scarta le meno utili. */
export function discardCards(state: GameState, pid: PlayerId, n: number) {
  const pl = state.players[pid];
  if (pl.isHuman && pl.hand.length > n && n > 0) {
    askChoice(state, pid, undefined, { kind: 'discard', n }, `Scegli ${n === 1 ? 'la carta' : `${n} carte`} da scartare.`);
    return;
  }
  const lands = state.battlefield.filter((x) => x.controller === pid && isLand(x.obj)).length;
  const worst = [...pl.hand].sort((a, b) => discardValue(a, lands) - discardValue(b, lands)).slice(0, n);
  if (worst.length) log(state, `${pl.name} scarta ${worst.map((o) => o.card.name).join(', ')}.`, pid);
  for (const o of worst) discardObj(state, pid, o);
}

/** Tramare: pesca, poi scarta una carta; se non è una terra, `who` prende un segnalino +1/+1 (vedi la scelta di connive11). */
export function connive(state: GameState, pid: PlayerId, who: CardObject) {
  const q = state.players[pid];
  // Leader, Super-Genius: "If a creature you control would connive, instead you draw a card, then that creature connives."
  const extra = state.battlefield.filter((x) => x.controller === pid && !x.obj.faceDown && scriptFor(x.obj.card).x11?.connDraw24).length;
  if (extra) drawCards(state, pid, extra);
  drawCards(state, pid, 1);
  if (!q.hand.length) return;
  const lands = state.battlefield.filter((x) => x.controller === pid && isLand(x.obj)).length;
  pickCards11(state, pid, who, 'connive11', [...q.hand].sort((a, b) => discardValue(a, lands) - discardValue(b, lands)), 'trama: quale carta scarti? (Se non è una terra, segnalino +1/+1)', 1, 1);
}

/** Le carte scelte (per id) che sono ancora nella mano di `pid`. */
function pickedInHand(state: GameState, pid: PlayerId, picks: number[], ids: number[]): CardObject[] {
  const hand = state.players[pid].hand;
  return picks.map((i) => hand.find((o) => o.id === ids[i])).filter((o): o is CardObject => !!o);
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Each player discards their hand, then draws cards equal to the greatest number of cards a player discarded this way$/.test(s)) return [c9('windfall')];
  if ((m = /^Each player discards their hand, then draws (seven|three) cards$/.exec(s))) return [wheelOfFortune.make({ count: num(m[1]) })];
  if (/^Each player shuffles their hand and graveyard into their library, then draws seven cards$/.test(s)) return [c9('timetwister')];
  if (/^Each player draws a card, then discards a card$/.test(s)) return [c9('eachLoot')];
  if (/^Each opponent draws a card, then you draw a card for each opponent who drew a card this way$/.test(s)) return [c9('cutADeal')];
  if (/^Draw cards equal to the number of cards in your hand plus one$/.test(s)) return [c9('drawHandPlusOne')];
  if ((m = /^Discard (?:all the cards in your hand|your hand), then draw that many cards plus (one|two|three|\d+)$/.exec(s))) return [discardHandDraw.make({ plus: /^\d/.test(m[1]) ? Number(m[1]) : ['', 'one', 'two', 'three'].indexOf(m[1]) })];
  if (/^Discard all the cards in your hand, then draw that many cards$/.test(s) || /^Discard your hand, then draw that many cards$/.test(s)) return [discardHandDraw.make({})];
  if (/^You draw a card and target opponent may draw a card$/.test(s)) return [{ kind: 'draw', n: 1 }, c9('oppMayDraw', { target: 'opponent' })];
  if (/^You and target opponent each draw a card$/.test(s)) return [{ kind: 'draw', n: 1 }, targetDraws.make({ whose: 'opponent' })];
  if ((m = new RegExp(`^You and target (opponent|player) each draw ${NUMW} cards$`).exec(s))) return [{ kind: 'draw', n: num(m[2]) }, targetDraws.make({ whose: m[1] === 'player' ? 'player' : 'opponent', count: num(m[2]) })];
  if (/^Draw cards equal to the greatest power among non-Human creatures you control$/.test(s)) return [c9('drawPowerNonHuman')];
  if ((m = new RegExp(`^Draw cards until you have ${NUM_RE} cards in (?:your )?hand$`).exec(s))) return [drawUpTo24.make({ count: num(m[1]) })];
  if (/^Each creature that convoked ~ connives$/.test(s)) return [c9('convConn24')];
  { const lr = /^Draw a card, then discard a card\. When you discard a nonland card this way, put (a|two|three) (\w+) counters? on (?:up to one )?target (artifact|creature|permanent)$/.exec(s); if (lr) return [c9('lootRef25', { n: num(lr[1]), s: `${lr[2]}|${lr[3]}` })]; }
  if (/^(?:[Hh]ave (?:it|that creature) connive|That creature connives)$/.test(s)) return [c9('connSubj24')];
  if (/^(?:~|It) connives$/.test(s) || /^(?:He|She|They) connives?$/.test(s)) return [c9('connive11')];
  if ((m = new RegExp(`^Discard up to ${NUM_RE} cards?, then draw that many cards$`).exec(s))) return [rummage.make({ count: num(m[1]) })];
  if ((m = new RegExp(`^That player draws (an|${NUM_RE}) additional cards?$`).exec(s))) return [thatPlayerDraws.make({ count: m[1] === 'an' ? 1 : num(m[2]) })];
  if (/^Put the cards in your hand on the bottom of your library in any order, then draw that many cards$/.test(s)) return [c9('handBottomDraw21')];
  if ((m = /^Draw (two|three|four|five) cards, then discard (a card|one|two|three) of them$/.exec(s))) return [drawThenDiscardOfThem.make({ draw: NUM[m[1]], discard: m[2] === 'a card' ? 1 : NUM[m[2]] })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Effetti: ogni giocatore
// ---------------------------------------------------------------------------------------------

/** Windfall / Wheel of Fortune / Timetwister: ogni giocatore si libera della mano e ripesca `n` carte (Windfall: quante la mano più grande). */
function everyoneRedraws(state: GameState, player: PlayerId, how: 'windfall' | 'wheel' | 'timetwister', n?: number) {
  let most = 0;
  for (const pl of alivePlayers(state)) {
    most = Math.max(most, pl.hand.length);
    if (how === 'timetwister') {
      pl.library.push(...pl.hand, ...pl.graveyard);
      pl.hand = [];
      pl.graveyard = [];
      rng(state).shuffle(pl.library);
    } else for (const o of [...pl.hand]) discardObj(state, pl.id, o);
  }
  const k = n ?? most;
  for (const pl of alivePlayers(state)) drawCards(state, pl.id, k);
  log(state, `Ogni giocatore ${how === 'timetwister' ? 'rimescola mano e cimitero nel grimorio' : 'scarta la mano'} e pesca ${k} carte.`, player);
  return true;
}

defineEffect({ id: 'windfall', resolve: ({ state, player }) => everyoneRedraws(state, player, 'windfall') });
defineEffect({ id: 'timetwister', resolve: ({ state, player }) => everyoneRedraws(state, player, 'timetwister', 7) });

/** "Each player discards their hand, then draws N cards". */
export const wheelOfFortune = defineCountEffect({
  id: 'wheel',
  fallback: 7,
  resolve: ({ state, player, p }) => everyoneRedraws(state, player, 'wheel', p.count),
});

/** "Each player draws a card, then discards a card". */
defineEffect({
  id: 'eachLoot',
  resolve: ({ state, player }) => {
    for (const pl of alivePlayers(state)) {
      drawCards(state, pl.id, 1);
      discardCards(state, pl.id, 1);
    }
    log(state, 'Ogni giocatore pesca una carta e poi ne scarta una.', player);
    return true;
  },
});

/** "Each opponent draws a card, then you draw a card for each opponent who drew a card this way". */
defineEffect({
  id: 'cutADeal',
  resolve: ({ state, player }) => {
    const opps = opponents(state, player);
    for (const o of opps) drawCards(state, o.id, 1);
    drawCards(state, player, opps.length);
    log(state, `Ogni avversario pesca una carta; ${state.players[player].name} ne pesca ${opps.length}.`, player);
    return true;
  },
});

/** Plaguecrafter: ognuno sacrifica una creatura o un planeswalker; scarta una carta solo chi non può farlo. */
defineEffect({
  id: 'plagueDiscard',
  resolve: ({ state, source }) => {
    // Chi non può si decide prima che i sacrifici cambino il campo.
    const players = alivePlayers(state).map((q) => q.id);
    const cant = players.filter((id) => !edictCandidates(state, id, 'creature or planeswalker', source).length);
    for (const id of players) edictFor(state, id, 1, 'creature or planeswalker', source);
    for (const id of cant) if (state.players[id].hand.length) discardCards(state, id, 1);
    return true;
  },
});

/** Howling Mine: chi è di turno pesca una carta in più, se la Miniera è STAPpata. */
defineEffect({
  id: 'howlingMine',
  resolve: ({ state, source }) => {
    const x = findPerm(state, source.id);
    if (!x || x.tapped) return true;
    drawCards(state, state.active, 1);
    log(state, `${state.players[state.active].name} pesca una carta in più (${source.card.name}).`, state.active);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Effetti: pescare
// ---------------------------------------------------------------------------------------------

/** "Draw cards equal to the number of cards in your hand plus one". */
defineEffect({
  id: 'drawHandPlusOne',
  resolve: ({ state, player }) => {
    const p = state.players[player];
    const n = p.hand.length + 1;
    drawCards(state, player, n);
    log(state, `${p.name} pesca ${n} carte.`, player);
    return true;
  },
});

/** "Draw cards equal to the greatest power among non-Human creatures you control". */
defineEffect({
  id: 'drawPowerNonHuman',
  resolve: ({ state, player }) => {
    const n = Math.max(0, ...creaturesOf(state, player).filter((c) => !hasSubtype(c.obj, 'Human')).map((c) => power(c)));
    drawCards(state, player, n);
    return true;
  },
});

/** "You and target player each draw N cards" (la parte del bersaglio). */
export const targetDraws = defineTypedEffect<{ whose: 'opponent' | 'player'; count?: number }>({
  id: 'targetDraws',
  encode: (p) => ({ target: p.whose, ...(p.count !== undefined && { n: p.count }) }),
  decode: (e) => ({ whose: e.target === 'player' ? 'player' : 'opponent', count: e.n }),
  resolve: ({ state, p, target }) => {
    if (target?.kind === 'player') drawCards(state, target.id, p.count ?? 1);
    return true;
  },
});

/** Pesca tante carte quanti segnalini del tipo `s` ha la fonte (The One Ring). */
export const drawPerNamedCounter = defineTypedEffect<{ counter: string }>({
  id: 'drawNamed11',
  encode: (p) => ({ s: p.counter }),
  decode: (e) => ({ counter: String(e.s) }),
  resolve: ({ state, player, source, p }) => {
    drawCards(state, player, findPerm(state, source.id)?.named?.[p.counter] ?? 0);
    return true;
  },
});

/** Togli un segnalino +1/+1 dalla creatura bersaglio, poi pesca. */
defineEffect({
  id: 'minusCounterDraw11',
  resolve: ({ state, player, target }) => {
    const x = tPerm10(state, target);
    if (x) x.counters = (x.counters ?? 0) - 1;
    drawCards(state, player, 1);
    return true;
  },
});

/** "That player draws N additional cards" (chi ha fatto scattare, o chi è di turno). */
/** Ondata 24: "Draw cards until you have N cards in hand". */
export const drawUpTo24 = defineCountEffect({
  id: 'drawUpTo24',
  fallback: 7,
  resolve: ({ state, player, p }) => {
    const d = p.count - state.players[player].hand.length;
    if (d > 0) drawCards(state, player, d);
    return true;
  },
});

export const thatPlayerDraws = defineCountEffect({
  id: 'thatDraw18',
  fallback: 1,
  resolve: ({ state, p, item }) => {
    drawCards(state, item?.subjectPlayer ?? state.active, p.count);
    return true;
  },
});

/** Pesca una carta se la fonte ha preso il controllo (pc21). */
defineEffect({
  id: 'ctlDraw21',
  resolve: ({ state, player, source }) => {
    if (source.x11?.pc21) drawCards(state, player, 1);
    return true;
  },
});

/** Più giocatori bersaglio pescano N carte ciascuno. */
export const targetPlayersDraw = defineCountEffect({
  id: 'twoDraw22',
  fallback: 1,
  resolve: ({ state, p, target, item }) => {
    const ts = (item?.targets ?? []).filter((t) => t.kind === 'player');
    for (const t of ts.length ? ts : target ? [target] : []) if (t.kind === 'player') drawCards(state, t.id, p.count);
    return true;
  },
});

/** "You draw a card and target opponent may draw a card" (la parte dell'avversario; la risposta umana è 'mayDraw'). */
defineEffect({
  id: 'oppMayDraw',
  resolve: ({ state, source, target }) => {
    if (target?.kind !== 'player') return true;
    const v = state.players[target.id];
    if (v.isHuman) askChoice(state, v.id, source, { kind: 'yesno', perm: source.id, why: 'mayDraw' }, `${source.card.name}: vuoi pescare una carta?`);
    else {
      drawCards(state, v.id, 1);
      log(state, `${v.name} pesca una carta.`, v.id);
    }
    return true;
  },
});

/** "Its controller / That player / Target player may draw N cards" (la frase resta in abilities.ts: prima la leggono regole più generali). */
export const mayDraw = defineTypedEffect<{ count: number; who: 'target' | 'that' }>({
  id: 'mayDraw22',
  encode: (p) => ({ n: p.count, m: p.who === 'target' ? 0 : 1, ...(p.who === 'target' && { target: 'player' }) }),
  decode: (e) => ({ count: e.n ?? 1, who: e.m === 0 ? 'target' : 'that' }),
  resolve: ({ state, source, p, target, item }) => {
    const q = p.who === 'target' ? (target?.kind === 'player' ? target.id : undefined) : item?.subjectPlayer ?? (LAST16?.kind === 'player' ? LAST16.id : target?.kind === 'perm' ? findPerm(state, target.id)?.controller : undefined);
    if (q === undefined || state.players[q].lost) return true;
    askOpt10(state, q, source, { why: 'mayDraw22', options: ['No', 'Pesca'], min: 1, max: 1, ai: [1], ids: [q], n: p.count }, `vuoi pescare ${p.count === 1 ? 'una carta' : `${p.count} carte`}?`);
    return true;
  },
  pick: ({ state, player, choice, picks }) => {
    if (picks[0] === 1) drawCards(state, player, Number(choice.n ?? 1));
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Effetti: scartare
// ---------------------------------------------------------------------------------------------

/** Scarta una carta a caso. */
defineEffect({
  id: 'discardRandom11',
  resolve: ({ state, player }) => {
    const p = state.players[player];
    if (!p.hand.length) return true;
    const o = p.hand[rng(state).int(p.hand.length)];
    log(state, `${p.name} scarta a caso ${o.card.name}.`, player);
    discardObj(state, player, o);
    return true;
  },
});

/** Il giocatore dell'innesco scarta una carta. */
defineEffect({
  id: 'thatDiscards11',
  resolve: ({ state, source, item }) => {
    const who = item?.subjectPlayer;
    if (who !== undefined) resolveEffects(state, who, source, [{ kind: 'discard', n: 1 }], [], item);
    return true;
  },
});

/** "Discard your hand". */
defineEffect({
  id: 'discardHand11',
  resolve: ({ state, player }) => {
    for (const o of [...state.players[player].hand]) discardObj(state, player, o);
    log(state, `${state.players[player].name} scarta la mano.`, player);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Effetti: scartare (o rimettere) e ripescare
// ---------------------------------------------------------------------------------------------

/** "Discard your hand, then draw that many cards (plus N)". */
export const discardHandDraw = defineTypedEffect<{ plus?: number }>({
  id: 'wheelSelf17',
  encode: (p) => (p.plus === undefined ? {} : { n: p.plus }),
  decode: (e) => ({ plus: e.n }),
  resolve: ({ state, player, p: { plus } }) => {
    const p = state.players[player];
    const k = p.hand.length;
    for (const o of [...p.hand]) discardObj(state, player, o);
    drawCards(state, player, k + (plus ?? 0));
    return true;
  },
});

/** "Put the cards in your hand on the bottom of your library, then draw that many cards". */
defineEffect({
  id: 'handBottomDraw21',
  resolve: ({ state, player }) => {
    const q = state.players[player];
    const n = q.hand.length;
    q.library.push(...q.hand.splice(0));
    log(state, `${q.name} mette ${n} carte in fondo al grimorio e ne pesca altrettante.`, player);
    drawCards(state, player, n);
    return true;
  },
});

/** "Discard up to N cards, then draw that many cards". */
export const rummage = defineCountEffect({
  id: 'rummage18',
  fallback: 1,
  resolve: ({ state, player, source, p: { count } }) => {
    const p = state.players[player];
    if (!p.hand.length) return true;
    pickCards11(state, player, source, 'rummage18', p.hand, `quali carte scarti (fino a ${count})? Poi peschi lo stesso numero.`, 0, Math.min(count, p.hand.length), []);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    const cs = pickedInHand(state, player, picks, ids);
    for (const o of cs) discardObj(state, player, o);
    if (cs.length) drawCards(state, player, cs.length);
    return true;
  },
});

/** "Draw N cards, then discard M of them" (solo tra le carte appena pescate). */
export const drawThenDiscardOfThem = defineTypedEffect<{ draw: number; discard: number }>({
  id: 'drawDiscOf21',
  encode: (p) => ({ n: p.draw, m: p.discard }),
  decode: (e) => ({ draw: e.n ?? 1, discard: Number(e.m ?? 1) }),
  resolve: ({ state, player, source, p }) => {
    const q = state.players[player];
    const top = q.library.slice(0, p.draw);
    drawCards(state, player, p.draw);
    const drawn = top.filter((o) => q.hand.includes(o));
    const k = Math.min(p.discard, drawn.length);
    if (!k) return true;
    if (q.isHuman) {
      pickCards11(state, player, source, 'drawDiscOf21', drawn, `quali scarti tra le carte pescate? (${k})`, k, k);
      return true;
    }
    const lands = q.hand.filter(isLand).length;
    const order = [...drawn].sort((a, b) => (lands >= 3 ? Number(isLand(b)) - Number(isLand(a)) : 0) || cmcOf(b) - cmcOf(a));
    for (const o of order.slice(0, k)) discardObj(state, player, o);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    for (const o of pickedInHand(state, player, picks, ids)) discardObj(state, player, o);
    return true;
  },
});

/**
 * "Discard / Sacrifice / Shuffle any number of …, then draw that many cards" (s = disc, sac:<tipo>,
 * shufAny, shufAll). La frase resta in abilities.ts perché usa i filtri dell'ondata 16.
 */
export const anyNumberThenDraw = defineTypedEffect<{ mode: string }>({
  id: 'anyDraw23',
  encode: (p) => ({ s: p.mode }),
  decode: (e) => ({ mode: String(e.s) }),
  resolve: ({ state, player, source, p }) => {
    const q = state.players[player];
    const k = p.mode;
    if (k === 'shufAll') {
      const n = q.hand.length;
      q.library.push(...q.hand.splice(0));
      shuffle16(state, q.library);
      log(state, `${q.name} rimescola la mano nel grimorio.`, player);
      drawCards(state, player, n);
      return true;
    }
    if (k.startsWith('sac:')) {
      const ps = state.battlefield.filter((x) => x.controller === player && (k === 'sac:' || castSpec16(x.obj, k.slice(4))));
      if (!ps.length) return true;
      pickPerms11(state, player, source, 'anyDraw23', worstFirst(ps), 'quali permanenti sacrifichi? (peschi altrettante carte)', 0, ps.length, ps.filter((x) => x.obj.token || x.obj.isToken).map((x) => worstFirst(ps).indexOf(x)));
      bag(source).ad23 = k;
      return true;
    }
    if (!q.hand.length) return true;
    const cs = [...q.hand].sort((a, b) => Number(isLand(b)) - Number(isLand(a)));
    const lands = q.hand.filter(isLand).length;
    bag(source).ad23 = k;
    pickCards11(state, player, source, 'anyDraw23', cs, `quali carte ${k === 'disc' ? 'scarti' : 'rimescoli nel grimorio'}? (peschi altrettante carte)`, 0, cs.length, lands > 2 ? [...Array(lands - 2).keys()] : []);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    const q = state.players[player];
    const k = String(src.x11?.ad23 ?? '');
    let n = 0;
    if (k.startsWith('sac:')) {
      for (const i of picks) {
        const x = findPerm(state, ids[i] ?? -1);
        if (x) {
          sacrifice(state, x);
          n++;
        }
      }
    } else {
      for (const o of pickedInHand(state, player, picks, ids)) {
        n++;
        if (k === 'disc') discardObj(state, player, o);
        else {
          q.hand.splice(q.hand.indexOf(o), 1);
          q.library.push(o);
        }
      }
      if (k === 'shufAny' && n) shuffle16(state, q.library);
    }
    if (n) drawCards(state, player, n);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Tramare
// ---------------------------------------------------------------------------------------------

/** "~ connives": pesca, poi scarta; se non era una terra, segnalino +1/+1 sulla fonte. */
defineEffect({
  id: 'connive11',
  resolve: ({ state, player, source }) => {
    connive(state, player, source);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    const o = pickedInHand(state, player, picks, ids)[0];
    if (!o) return true;
    discardObj(state, player, o);
    const sp = src && findPerm(state, src.id);
    if (!isLand(o) && sp) addPlusCounters(state, sp, 1);
    if (sp) connived24(state, sp);
    return true;
  },
});

/** Ondata 24: "Whenever ~ connives" / "Whenever a creature you control connives". */
function connived24(state: GameState, sp: { obj: CardObject; controller: PlayerId }) {
  fireTriggers(state, 'connives24', [sp]);
  fireWatchers(state, 'connives24', sp);
}

/** Ondata 25: "Draw a card, then discard a card. When you discard a nonland card this way, put N X counters on up to one target Y" (Seven of Nine). */
defineEffect<{ n?: number; s?: string }>({
  id: 'lootRef25',
  resolve: ({ state, player, source, e }) => {
    drawCards(state, player, 1);
    const q = state.players[player];
    if (!q.hand.length) return true;
    bag(source).lr25 = `${e.n ?? 2}|${e.s ?? 'charge|artifact'}`;
    const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
    pickCards11(state, player, source, 'lootRef25', [...q.hand].sort((a, b) => discardValue(a, lands) - discardValue(b, lands)), 'quale carta scarti? (Se non è una terra, metti i segnalini)', 1, 1);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    const o = pickedInHand(state, player, picks, ids)[0];
    if (!o || !src) return true;
    discardObj(state, player, o);
    if (isLand(o)) return true;
    const [n, k, t] = String(src.x11?.lr25 ?? '2|charge|artifact').split('|');
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: src, controller: player, effects: [{ kind: 'c9', id: 'ctr20', n: Number(n), s: k, target: t } as never], text: `${src.card.name}: metti ${n} segnalini ${k} su un ${t} bersaglio.` });
    return true;
  },
});

/** Ondata 24: "Each creature that convoked ~ connives". */
defineEffect({
  id: 'convConn24',
  resolve: ({ state, source }) => {
    for (const id of String(source.x11?.conv24 ?? '').split(',').filter(Boolean).map(Number)) {
      const x = findPerm(state, id);
      if (x) connive(state, x.controller, x.obj);
    }
    return true;
  },
});

/** Ondata 24: "You may have it connive" (la creatura che ha innescato l'abilità). */
defineEffect({
  id: 'connSubj24',
  resolve: ({ state, source, item }) => {
    const x = item?.subject !== undefined ? findPerm(state, item.subject) : findPerm(state, source.id);
    if (x) connive(state, x.controller, x.obj);
    return true;
  },
});

/** La creatura bersaglio trama (pesca e scarta il suo controllore). */
defineEffect({
  id: 'connT21',
  resolve: ({ state, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (x) connive(state, x.controller, x.obj);
    return true;
  },
});


/**
 * Ondata 26: "Look at target player's hand. You may choose a nonland card from it. If you do, that player reveals the chosen card,
 * puts it on the bottom of their library, then draws a card" (Vendilion Clique). La frase intera è riconosciuta in abilities.ts.
 */
defineEffect({
  id: 'clique26',
  resolve: ({ state, player, source, target }) => {
    const q = target?.kind === 'player' ? state.players[target.id] : undefined;
    if (!q || q.lost) return true;
    const cs = q.hand.filter((o) => !isLand(o));
    log(state, `${state.players[player].name} guarda la mano di ${q.name}.`, player);
    if (!cs.length) return true;
    if (state.players[player].isHuman) {
      bag(source).clique26 = q.id;
      pickCards11(state, player, source, 'clique26', cs, `${source.card.name}: scegli una carta non terra di ${q.name} da mettere in fondo al grimorio (o nessuna).`, 0, 1, []);
      return true;
    }
    // L'IA toglie la carta migliore a un avversario; dalla propria mano toglie la peggiore solo se è costosa da lanciare.
    const pick = q.id === player ? [...cs].sort((a, b) => cmcOf(b) - cmcOf(a)).find((o) => cmcOf(o) > state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length + 2) : [...cs].sort((a, b) => cmcOf(b) - cmcOf(a))[0];
    if (pick) clique26(state, player, q.id, pick);
    return true;
  },
  pick: ({ state, player, src, picks, ids }) => {
    const qid = src ? (bag(src).clique26 as PlayerId | undefined) : undefined;
    if (qid === undefined) return true;
    const o = picks.length ? state.players[qid].hand.find((x) => x.id === ids[picks[0]]) : undefined;
    if (o) clique26(state, player, qid, o);
    return true;
  },
});

function clique26(state: GameState, player: PlayerId, q: PlayerId, o: CardObject) {
  const p = state.players[q];
  p.hand.splice(p.hand.indexOf(o), 1);
  p.library.push(o);
  log(state, `${p.name} rivela ${o.card.name}, la mette in fondo al grimorio e pesca una carta.`, player, [o]);
  drawCards(state, q, 1);
}
