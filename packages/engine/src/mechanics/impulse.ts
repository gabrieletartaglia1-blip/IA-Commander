/**
 * Pescata "impulsiva": esiliare carte (di solito dalla cima del grimorio) che si possono
 * giocare per un po' (in questo turno, fino alla fine del prossimo, finché restano esiliate).
 *
 * Il permesso sta in `state.impulse10`; leggerlo e giocare le carte resta in game.ts (`impOk17`).
 */
import { NUM, NUM_RE, NUMW, num } from '../text.ts';
import { LASTZ22, bag, bestFirst, castFreeAsAbility, isLand, log, pickCards11, rng } from '../game.ts';
import type { CardObject, GameState, PlayerId } from '../types.ts';
import { type Count, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

export interface PlayOpts {
  /** Si gioca senza pagarne il costo di mana. */
  free?: boolean;
  /** 'turn' (predefinito): in questo turno; 'next': fino alla fine del tuo prossimo turno; 'exiled': finché resta in esilio. */
  until?: 'turn' | 'next' | 'exiled';
  /** Per 'exiled': il permanente che dà il permesso. */
  src?: number;
  /** Ondata 26: si spende mana come se fosse di qualsiasi colore. */
  anyColor?: boolean;
}

/** Esilia `cards` (da dove sono) e permette a `player` di giocarle. */
export function exileToPlay(state: GameState, player: PlayerId, cards: CardObject[], opts: PlayOpts = {}) {
  const next = opts.until === 'next';
  const src23 = opts.until === 'exiled' ? opts.src : undefined;
  for (const o of cards) {
    const owner = state.players[o.owner];
    for (const z of [owner.library, owner.hand, owner.graveyard]) if (z.includes(o)) z.splice(z.indexOf(o), 1);
    if (!owner.exile.includes(o)) owner.exile.push(o);
    (state.impulse10 ??= []).push({ player, obj: o.id, turn: state.turn, ...(opts.free && { free: true }), ...(next && { next17: true }), ...(src23 !== undefined && { src23 }), ...(opts.anyColor && { any26: true }) });
  }
  if (cards.length) log(state, `${state.players[player].name} esilia ${cards.map((o) => o.card.name).join(', ')}: può giocarle ${src23 !== undefined ? 'finché restano in esilio' : next ? 'fino alla fine del suo prossimo turno' : 'in questo turno'}.`, player);
}

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^Exile the top (?:${NUMW} )?cards? of your library\\. (?:You may play (?:them|that card|those cards|it) this turn|Until end of turn, you may play (?:them|that card|those cards|it))$`).exec(s))) return [impulseThisTurn.make({ count: m[1] ? num(m[1]) : 1 })];
  if ((m = new RegExp(`^Exile the top (?:${NUM_RE} )?cards? of your library\\. You may play (?:those cards|them|that card|it) until end of turn$`).exec(s))) return [impulseThisTurn.make({ count: m[1] ? num(m[1]) : 1 })];
  if ((m = new RegExp(`^Exile the top (?:${NUM_RE} )?cards? of your library\\. (?:Until the end of your next turn, you may play (?:that card|those cards|them|it|the exiled cards|cards exiled this way)|You may play (?:that card|those cards|them|it) until the end of your next turn)$`).exec(s))) return [impulseNextTurn.make({ count: m[1] ? num(m[1]) : 1 })];
  if (/^Exile the top card of your library\. You may play (?:that card|it) for as long as it remains exiled$/.test(s)) return [impulseWhileExiled.make({ count: 1 })];
  if (/^(?:Create a Treasure token and )?exile the top card of that player's library\. Until end of turn, you may cast that card$/i.test(s)) return [...(/^Create/.test(s) ? [{ kind: 'treasure', n: 1 } as const] : []), impulseThatPlayer.make({})];
  // Anche "Target player exiles the top …": chi può giocare le carte è chi controlla l'effetto ("You may play").
  if ((m = new RegExp(`^(?:Exile the top (?:${NUM_RE} )?cards? of target (opponent|player)'s library|Target (opponent|player) exiles the top (?:${NUM_RE} )?cards? of their library)\\. You may play (?:those cards|that card|them|it|the exiled cards?) (this turn|until the end of your next turn)$`).exec(s))) {
    const n0 = m[1] ?? m[4];
    return [impulseTargetPlayer.make({ whose: (m[2] ?? m[3]) as 'opponent' | 'player', count: n0 ? num(n0) : 1, until: m[5] === 'this turn' ? 'turn' : 'next' })];
  }
  if ((m = /^Exile the top (two|three|four|five) cards of your library(?:\. Choose one(?: of them)?|, then choose one of them)\. (?:You may play that card this turn|Until end of turn, you may play that card)$/.exec(s))) return [impulseChooseOne.make({ count: NUM[m[1]], until: 'turn' })];
  if ((m = /^Exile the top (two|three|four|five) cards of your library(?:\. Choose one(?: of them)?|, then choose one of them)\. (?:You may play that card until the end of your next turn|Until the end of your next turn, you may play that card)$/.exec(s))) return [impulseChooseOne.make({ count: NUM[m[1]], until: 'next' })];
  // Ondata 24: "Exile the top N cards of your library. You may cast any number of / up to M spells from among them without paying their mana costs. [Put the rest into your hand]".
  if ((m = new RegExp(`^(Exile|Target opponent exiles) the top ${NUM_RE} cards of (?:your|their) library\\. You may cast (any number of spells|up to ${NUM_RE} spells|a spell) from among (?:them|the exiled cards|those cards) without paying (?:their|its) mana costs?(?:\\. (Put the rest into your hand|Put the rest into your graveyard|Put the rest on the bottom of your library in a random order|Put the exiled cards not cast this way into your hand))?$`).exec(s))) {
    const max = m[3] === 'a spell' ? 1 : m[3].startsWith('any') ? 99 : num(m[4]);
    const rest = !m[5] ? 'exile' : /hand/.test(m[5]) ? 'hand' : /graveyard/.test(m[5]) ? 'gy' : 'bottom';
    const e = castManyFromTop.make({ count: num(m[2]), max, rest, opp: m[1] !== 'Exile' });
    return [m[1] === 'Exile' ? e : ({ ...e, target: 'opponent' } as typeof e)];
  }
  if ((m = /^Look at the top (three|four|five|six|seven|eight) cards of your library\. You may cast a spell from among them without paying its mana cost\. Put the rest on the bottom of your library in a random order$/.exec(s))) return [castOneFromTop.make({ count: NUM[m[1]] })];
  return undefined;
});

const top = (state: GameState, player: PlayerId, n: number | undefined) => state.players[player].library.slice(0, n ?? 1);

/** Quante carte dalla cima (X_N = X). */

/** Le prime N carte del tuo grimorio, giocabili in questo turno. */
export const impulseThisTurn = defineTypedEffect<Count>({
  id: 'impulse',
  encode: (p) => ({ n: p.count }),
  decode: (e) => ({ count: e.n ?? 1 }),
  resolve: ({ state, player, p }) => {
    exileToPlay(state, player, top(state, player, p.count));
    return true;
  },
});

/** … fino alla fine del tuo prossimo turno. */
export const impulseNextTurn = defineTypedEffect<Count>({
  id: 'impulseNext17',
  encode: (p) => ({ n: p.count }),
  decode: (e) => ({ count: e.n ?? 1 }),
  resolve: ({ state, player, p }) => {
    exileToPlay(state, player, top(state, player, p.count), { until: 'next' });
    return true;
  },
});

/** … finché resta in esilio. */
export const impulseWhileExiled = defineTypedEffect<Count>({
  id: 'impEver23',
  encode: (p) => ({ n: p.count }),
  decode: (e) => ({ count: e.n ?? 1 }),
  resolve: ({ state, player, source, p }) => {
    exileToPlay(state, player, top(state, player, p.count), { until: 'exiled', src: source.id });
    return true;
  },
});

/** La prima carta del grimorio del giocatore dell'innesco ("that player's library"). */
export const impulseThatPlayer = defineTypedEffect<object>({
  id: 'impulseThat',
  encode: () => ({}),
  decode: () => ({}),
  resolve: ({ state, player, item }) => {
    const who = item?.subjectPlayer;
    if (who !== undefined) exileToPlay(state, player, top(state, who, 1));
    return true;
  },
});

/** Le prime N carte del grimorio del giocatore bersaglio. */
export const impulseTargetPlayer = defineTypedEffect<{ whose: 'opponent' | 'player'; count: number; until: 'turn' | 'next' }>({
  id: 'impOpp21',
  encode: (p) => ({ target: p.whose, n: p.count, m: p.until === 'next' ? 1 : 0 }),
  decode: (e) => ({ whose: e.target === 'opponent' ? 'opponent' : 'player', count: e.n ?? 1, until: e.m === 1 ? 'next' : 'turn' }),
  resolve: ({ state, player, target, p }) => {
    if (target?.kind === 'player') exileToPlay(state, player, top(state, target.id, p.count), { until: p.until });
    return true;
  },
});

/** "You may play that card this turn": l'ultima carta macinata o esiliata dalla cima. */
export const playThatCard = defineTypedEffect<object>({
  id: 'playThat22',
  encode: () => ({}),
  decode: () => ({}),
  resolve: ({ state, player }) => {
    const id = LASTZ22;
    const o = id === undefined ? undefined : state.players.flatMap((q) => [...q.exile, ...q.graveyard]).find((y) => y.id === id);
    if (o) exileToPlay(state, player, [o]);
    return true;
  },
});

/** Ondata 24: "Until the end of your next turn, you may play that card". */
export const playThatNext = defineTypedEffect<object>({
  id: 'playThatN24',
  encode: () => ({}),
  decode: () => ({}),
  resolve: ({ state, player }) => {
    const id = LASTZ22;
    const o = id === undefined ? undefined : state.players.flatMap((q) => [...q.exile, ...q.graveyard]).find((y) => y.id === id);
    if (o) exileToPlay(state, player, [o], { until: 'next' });
    return true;
  },
});

/** Esilia le prime N carte e se ne sceglie una da poter giocare. */
export const impulseChooseOne = defineTypedEffect<{ count: number; until: 'turn' | 'next' }>({
  id: 'impCh22',
  encode: (p) => ({ n: p.count, ...(p.until === 'next' && { m: 1 }) }),
  decode: (e) => ({ count: e.n ?? 2, until: e.m === 1 ? 'next' : 'turn' }),
  resolve: ({ state, player, source, p }) => {
    const q = state.players[player];
    const cs = q.library.slice(0, p.count);
    if (!cs.length) return true;
    for (const o of cs) {
      q.library.splice(q.library.indexOf(o), 1);
      q.exile.push(o);
    }
    log(state, `${q.name} esilia ${cs.map((o) => o.card.name).join(', ')} dalla cima del grimorio.`, player);
    const next = p.until === 'next';
    pickCards11(state, player, source, next ? 'impCh22:next' : 'impCh22', bestFirst(cs), next ? 'quale carta potrai giocare fino alla fine del tuo prossimo turno?' : 'quale carta potrai giocare in questo turno?', 1, 1);
    return true;
  },
  pick: ({ state, player, choice, picks, ids }) => {
    const o = state.players[player].exile.find((x) => x.id === ids[picks[0] ?? 0]);
    if (o) exileToPlay(state, player, [o], { until: choice.why === 'impCh22:next' ? 'next' : 'turn' });
    return true;
  },
});

/** Guarda le prime N carte, lancia gratis una magia fra quelle; le altre in fondo in ordine casuale. */
export const castOneFromTop = defineTypedEffect<Count>({
  id: 'digCast22',
  encode: (p) => ({ n: p.count }),
  decode: (e) => ({ count: e.n ?? 4 }),
  resolve: ({ state, player, source, p }) => {
    const q = state.players[player];
    const cs = q.library.slice(0, p.count);
    if (!cs.length) return true;
    for (const o of cs) q.library.splice(q.library.indexOf(o), 1);
    q.exile.push(...cs);
    bag(source).dc22 = cs.map((o) => o.id).join(',');
    log(state, `${q.name} guarda ${cs.map((o) => o.card.name).join(', ')}.`, player);
    pickCards11(state, player, source, 'digCast22', bestFirst(cs.filter((o) => !isLand(o))), 'quale magia lanci senza pagarne il costo? (nessuna = tutte in fondo)', 0, 1);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    const q = state.players[player];
    const all = String(bag(src).dc22 ?? '').split(',').filter(Boolean).map(Number);
    const pick = picks.length ? ids[picks[0]] : undefined;
    const rest: CardObject[] = [];
    for (const id of all) {
      const o = q.exile.find((x) => x.id === id);
      if (!o || id === pick) continue;
      q.exile.splice(q.exile.indexOf(o), 1);
      rest.push(o);
    }
    const chosen = pick !== undefined ? q.exile.find((x) => x.id === pick) : undefined;
    if (chosen) {
      q.exile.splice(q.exile.indexOf(chosen), 1);
      if (!castFreeAsAbility(state, player, chosen, src.card.name)) rest.push(chosen);
    }
    rng(state).shuffle(rest);
    q.library.push(...rest);
    return true;
  },
});

/** Ondata 24: esilia le prime N carte (tue o dell'avversario bersaglio) e lancia gratis fino a `max` magie fra quelle. */
export const castManyFromTop = defineTypedEffect<{ count: number; max: number; rest: 'exile' | 'hand' | 'gy' | 'bottom'; opp: boolean }>({
  id: 'exCastN24',
  encode: (p) => ({ n: p.count, m: p.max, s: `${p.rest}|${p.opp ? 1 : 0}` }),
  decode: (e) => { const [rest, opp] = String(e.s ?? 'exile|0').split('|'); return { count: e.n ?? 1, max: e.m ?? 1, rest: rest as 'exile', opp: opp === '1' }; },
  resolve: ({ state, player, source, target, p }) => {
    const who = p.opp ? (target?.kind === 'player' ? target.id : undefined) : player;
    if (who === undefined) return true;
    const q = state.players[who];
    const cs = q.library.slice(0, p.count);
    if (!cs.length) return true;
    for (const o of cs) q.library.splice(q.library.indexOf(o), 1);
    q.exile.push(...cs);
    bag(source).ecn24 = `${who}|${p.rest}|${cs.map((o) => o.id).join(',')}`;
    log(state, `${q.name} esilia ${cs.map((o) => o.card.name).join(', ')}.`, player);
    const spells = bestFirst(cs.filter((o) => !isLand(o)));
    pickCards11(state, player, source, 'exCastN24', spells, `quali magie lanci senza pagarne il costo? (fino a ${Math.min(p.max, spells.length)})`, 0, Math.min(p.max, spells.length));
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    const [w, rest, list] = String(bag(src).ecn24 ?? '').split('|');
    const q = state.players[Number(w)];
    const all = (list ?? '').split(',').filter(Boolean).map(Number);
    const chosen = new Set(picks.map((i) => ids[i]));
    const left: CardObject[] = [];
    for (const id of all) {
      const o = q.exile.find((x) => x.id === id);
      if (!o) continue;
      if (chosen.has(id)) {
        q.exile.splice(q.exile.indexOf(o), 1);
        if (castFreeAsAbility(state, player, o, src.card.name)) continue;
        q.exile.push(o);
      }
      left.push(o);
    }
    if (rest === 'exile') return true;
    for (const o of left) q.exile.splice(q.exile.indexOf(o), 1);
    if (rest === 'hand') q.hand.push(...left);
    else if (rest === 'gy') q.graveyard.push(...left);
    else { rng(state).shuffle(left); q.library.push(...left); }
    return true;
  },
});

/**
 * Ondata 26: "each opponent who has three or more poison counters exiles the top card of their library face down. You may look at and play
 * those cards for as long as they remain exiled, and you may spend mana as though it were mana of any color to cast those spells" (Ixhel).
 */
defineEffect({
  id: 'ixhel26',
  resolve: ({ state, player, source }) => {
    const cards = state.players.filter((q) => q.id !== player && !q.lost && q.poison >= 3 && q.library.length).map((q) => q.library[0]);
    exileToPlay(state, player, cards, { until: 'exiled', src: source.id, anyColor: true });
    return true;
  },
});
