/**
 * Grimorio: guardare le prime carte, prenderne alcune, rimettere permanenti in cima, cercare
 * copie con lo stesso nome.
 *
 * `putOnTop` è l'unica strada per rimettere un permanente in cima al grimorio del proprietario.
 */
import {
  askChoice,
  bag,
  cmcOf,
  enterBattlefield,
  findPerm,
  isLand,
  log,
  pickCards11,
  removePermanent,
  shuffle16,
  tPerm10,
} from '../game.ts';
import type { CardObject, GameState, Permanent } from '../types.ts';
import { NUMW, num } from '../text.ts';
import { type Count, c9, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/** Mette `x` in cima al grimorio del proprietario (passando dalla mano, per le sostituzioni). True se ci è arrivato. */
export function putOnTop(state: GameState, x: Permanent): boolean {
  const owner = state.players[x.obj.owner];
  removePermanent(state, x, 'hand');
  const i = owner.hand.indexOf(x.obj);
  if (i < 0) return false;
  owner.hand.splice(i, 1);
  owner.library.unshift(x.obj);
  return true;
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^Look at the top ${NUMW} cards of your library\\. Put ${NUMW} of them into your hand and the rest on the bottom of your library in (?:any|a random) order$`).exec(s))) return [lookAndTake.make({ look: num(m[1]), take: num(m[2]) })];
  if (/^Draw a card, then put ~ on top of its owner's library$/.test(s)) return [{ kind: 'draw', n: 1 }, c9('selfToTop')];
  if (/^Put ~ on top of its owner's library$/.test(s)) return [c9('selfTop17')];
  if (s === 'Look at the top card of your library') return [c9('lookTop22')];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Rimettere in cima
// ---------------------------------------------------------------------------------------------

/** "Put ~ on top of its owner's library" (selfToTop e selfTop17 sono la stessa cosa). */
for (const id of ['selfToTop', 'selfTop17']) {
  defineEffect({
    id,
    resolve: ({ state, player, source }) => {
      const x = findPerm(state, source.id);
      if (!x) return true;
      putOnTop(state, x);
      log(state, `${x.obj.card.name} torna in cima al grimorio.`, player);
      return true;
    },
  });
}

/** "Put target … on top of its owner's library". */
defineEffect({
  id: 'topLib15',
  resolve: ({ state, player, target }) => {
    const x = tPerm10(state, target);
    if (x && putOnTop(state, x)) log(state, `${x.obj.card.name} va in cima al grimorio di ${state.players[x.obj.owner].name}.`, player);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Guardare le prime carte
// ---------------------------------------------------------------------------------------------

/** "Look at the top card of your library" (la vede solo l'umano). */
defineEffect({
  id: 'lookTop22',
  resolve: ({ state, player }) => {
    const q = state.players[player];
    const o = q.library[0];
    log(state, q.isHuman && o ? `${q.name} guarda la prima carta del grimorio: ${o.card.name}.` : `${q.name} guarda la prima carta del grimorio.`, player);
    return true;
  },
});

/** "Look at the top N cards. Put M of them into your hand and the rest on the bottom". */
export const lookAndTake = defineTypedEffect<{ look: number; take: number }>({
  id: 'digN',
  encode: (p) => ({ n: p.look, m: p.take }),
  decode: (e) => ({ look: e.n ?? 7, take: e.m ?? 2 }),
  resolve: ({ state, player, source, p: { look, take } }) => {
    const p = state.players[player];
    const top = p.library.slice(0, look);
    const k = Math.min(take, top.length);
    if (!top.length) return true;
    if (p.isHuman) {
      askChoice(state, player, source, { kind: 'card', ids: top.map((o) => o.id), zone: 'library', dest: 'hand', exact: k, max: k, rest: { ids: top.map((o) => o.id), to: 'bottom' } }, `${source.card.name}: scegli ${k} carte da mettere in mano; le altre vanno in fondo al grimorio.`);
      return true;
    }
    const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
    const val = (o: CardObject) => (isLand(o) ? (lands < 5 ? 5 : 0) : 6 - Math.abs(cmcOf(o) - lands));
    const pick = [...top].sort((a, b) => val(b) - val(a)).slice(0, k);
    p.library.splice(0, top.length);
    p.hand.push(...pick);
    p.library.push(...top.filter((o) => !pick.includes(o)));
    log(state, `${p.name} guarda le prime ${top.length} carte e ne prende ${k}.`, player);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Cercare
// ---------------------------------------------------------------------------------------------

/** "Search your library for up to N cards named ~ (and put them into your hand / onto the battlefield)". */
defineTypedEffect<{ upTo: number; may: boolean; dest: string }>({
  id: 'tutorName18',
  // La frase resta in abilities.ts. dest: 'hand', 'bf' (sul campo) o 'bfT' (sul campo TAPpate).
  encode: (p) => ({ s: JSON.stringify({ n: p.upTo, may: p.may, dest: p.dest }) }),
  decode: (e) => {
    const d = JSON.parse(String(e.s)) as { n: number; may: boolean; dest: string };
    return { upTo: d.n, may: d.may, dest: d.dest };
  },
  resolve: ({ state, player, source, p: d0 }) => {
    const p = state.players[player];
    const d = { n: d0.upTo, may: d0.may, dest: d0.dest };
    const cs = p.library.filter((o) => o.card.name === source.card.name);
    bag(source).tn18 = d.dest;
    if (!cs.length) {
      shuffle16(state, p.library);
      return true;
    }
    pickCards11(state, player, source, 'tutorName18', cs, `quante copie di ${source.card.name} prendi dal grimorio?`, d.may ? 0 : Math.min(1, cs.length), d.n);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    const p = state.players[player];
    const dest = src.x11?.tn18 as string | undefined;
    for (const id of picks.map((i) => ids[i])) {
      const o = p.library.find((x) => x.id === id);
      if (!o) continue;
      p.library.splice(p.library.indexOf(o), 1);
      if (dest === 'hand') {
        p.hand.push(o);
        log(state, `${p.name} mostra ${o.card.name} e la mette in mano.`, player);
      } else {
        const x = enterBattlefield(state, o, player);
        if (dest === 'bfT') x.tapped = true;
        log(state, `${p.name} mette ${o.card.name} sul campo dal grimorio.`, player);
      }
    }
    shuffle16(state, p.library);
    return true;
  },
});
