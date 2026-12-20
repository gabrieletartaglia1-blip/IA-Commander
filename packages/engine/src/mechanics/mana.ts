/**
 * Mana prodotto da un effetto (non da un'abilità di mana): rituali, Mana Drain, Lotus Petal & co.
 *
 * Pagare e produrre mana con le abilità di mana resta in mana.ts (fuori da qui).
 */
import type { ManaSymbol } from '../abilities.ts';
import { ANY11, LAST_MV, askChoice, bag, bestColor11, isLand, log, st11 } from '../game.ts';
import type { GameState, PlayerId } from '../types.ts';
import { c9, defineCountEffect, defineEffect, defineSentence } from './registry.ts';

/** Aggiunge `n` mana di un colore alla riserva di `player`. */
export function addMana(state: GameState, player: PlayerId, c: ManaSymbol, n: number) {
  for (let i = 0; i < n; i++) state.players[player].manaPool.push(c);
}

defineSentence((s) => {
  if (/^Add \{R\} for each tapped land your opponents control$/.test(s)) return [c9('manaGeyser')];
  if (/^Add \{R\} for each card in target opponent's hand$/.test(s)) return [c9('manaOppHand', { target: 'opponent' })];
  if (/^Until end of turn, you don't lose this mana as steps and phases end$/.test(s)) return [c9('keepMana20')];
  if (/^This mana can't be spent to cast nonartifact spells$/.test(s)) return [c9('rC26')];
  return undefined;
});

/** Mana Geyser: {R} per ogni terra TAPpata degli avversari. */
defineEffect({
  id: 'manaGeyser',
  resolve: ({ state, player }) => {
    const n = state.battlefield.filter((x) => x.controller !== player && isLand(x.obj) && x.tapped).length;
    addMana(state, player, 'R', n);
    log(state, `${state.players[player].name} aggiunge ${n} mana rosso.`, player);
    return true;
  },
});

/** {R} per ogni carta nella mano dell'avversario bersaglio. */
defineEffect({
  id: 'manaOppHand',
  resolve: ({ state, player, target }) => {
    if (target?.kind !== 'player') return true;
    const n = state.players[target.id].hand.length;
    addMana(state, player, 'R', n);
    log(state, `${state.players[player].name} aggiunge ${n} mana {R}.`, player);
    return true;
  },
});

/** Mana Drain: alla prossima fase principale, {C} pari al valore di mana della magia neutralizzata. */
defineEffect({
  id: 'manaDrain',
  resolve: ({ state, player }) => {
    const n = LAST_MV;
    if (n > 0) (state.manaDrain10 ??= []).push({ player, n });
    return true;
  },
});

/** Tre mana (n) di un solo colore a scelta: l'umano lo sceglie, l'IA prende il colore che le serve di più. */
defineCountEffect({
  id: 'lotus11',
  fallback: 3,
  resolve: ({ state, player, source, p }) => {
    askChoice(state, player, source, { kind: 'color', perm: source.id, mana: true, options: [...ANY11] as ('W' | 'U' | 'B' | 'R' | 'G')[] }, `${source.card.name}: di quale colore sono i tre mana?`);
    if (!state.players[player].isHuman) addMana(state, player, bestColor11(state, player), p.count);
    else st11(state).lotusN = p.count;
    return true;
  },
});

/** "Until end of turn, you don't lose this mana as steps and phases end". */
defineEffect({
  id: 'keepMana20',
  resolve: ({ state, player }) => {
    ((st11(state) as { keep20?: Record<number, number> }).keep20 ??= {})[player] = state.turn;
    return true;
  },
});

/** Ondata 26: "This mana can't be spent to cast nonartifact spells" (Karn, Legacy Reforged): il {C} in riserva resta per artefatti e abilità. */
defineEffect({
  id: 'rC26',
  resolve: ({ state, player }) => {
    const n = state.players[player].manaPool.filter((c) => c === 'C').length;
    bag(state.players[player]).rC26 = { t: state.turn, n };
    return true;
  },
});
