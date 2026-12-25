/**
 * Grimorio: guardare le prime carte, prenderne alcune, rimettere permanenti in cima, cercare
 * copie con lo stesso nome.
 *
 * `putOnTop` è l'unica strada per rimettere un permanente in cima al grimorio del proprietario.
 */
import { COLORS } from '@iac/cards';
import { spec16Ok } from '../abilities.ts';
import {
  askChoice,
  askOpt10,
  bag,
  castSpec16,
  cmcOf,
  colorsOf,
  enterBattlefield,
  findPerm,
  isLand,
  log,
  pickCards11,
  resolveEffects,
  removePermanent,
  shuffle16,
  tPerm10,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { NUMW, NUM_RE, num } from '../text.ts';
import { makeToken } from './tokens.ts';
import { agent32 } from './w32-a2.ts';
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
  // Ondata 25: "Exile the top N cards of your library. Put all X cards [exiled this way|from among them] onto the battlefield" (Deep Space 9, Tezzeret).
  if ((m = new RegExp(`^Exile the top ${NUM_RE} cards of your library\\. Put all (.+?) cards (?:exiled this way|from among them) onto the battlefield$`).exec(s)) && spec16Ok(m[2])) return [exPutAll25.make({ count: num(m[1]), spec: m[2] })];
  if ((m = new RegExp(`^Look at the top ${NUMW} cards of your library\\. Put ${NUMW} of them into your hand and the rest on the bottom of your library in (?:any|a random) order$`).exec(s))) return [lookAndTake.make({ look: num(m[1]), take: num(m[2]) })];
  if (/^Draw a card, then put ~ on top of its owner's library$/.test(s)) return [{ kind: 'draw', n: 1 }, c9('selfToTop')];
  if (/^Put ~ on top of its owner's library$/.test(s)) return [c9('selfTop17')];
  // Tithe: la seconda Pianura c'è solo se l'avversario bersaglio controlla più terre di te.
  if (/^Search your library for a Plains card\. If target opponent controls more lands than you, you may search your library for an additional Plains card\. Reveal those cards, put them into your hand, then shuffle$/.test(s)) return [c9('tithe34', { target: 'opponent' })];
  if (s === 'Look at the top card of your library') return [c9('lookTop22')];
  return undefined;
});

defineEffect({
  id: 'tithe34',
  resolve: ({ state, player, source, target, item }) => {
    const lands = (p: PlayerId) => state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length;
    const n = target?.kind === 'player' && lands(target.id) > lands(player) ? 2 : 1;
    resolveEffects(state, player, source, [{ kind: 'search', n, filter: 'Plains', dest: 'hand', upTo: true }], [], item);
    return true;
  },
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
    if (agent32(state, player, source, cs, d.n)) return true;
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

/** Ondata 25: esilia le prime N carte e mette sul campo tutte quelle che corrispondono. */
export const exPutAll25 = defineTypedEffect<{ count: number; spec: string }>({
  id: 'exPutAll25',
  encode: (p) => ({ n: p.count, s: p.spec }),
  decode: (e) => ({ count: e.n ?? 1, spec: String(e.s ?? 'permanent') }),
  resolve: ({ state, player, p }) => {
    const q = state.players[player];
    const cs = q.library.slice(0, p.count);
    for (const o of cs) q.library.splice(q.library.indexOf(o), 1);
    q.exile.push(...cs);
    log(state, `${q.name} esilia ${cs.map((o) => o.card.name).join(', ') || 'niente'}.`, player);
    for (const o of cs.filter((x) => castSpec16(x, p.spec) && !/\b(Instant|Sorcery)\b/.test(x.card.typeLine))) {
      q.exile.splice(q.exile.indexOf(o), 1);
      enterBattlefield(state, o, player);
    }
    return true;
  },
});

const COLOR_IT: Record<string, string> = { W: 'bianco', U: 'blu', B: 'nero', R: 'rosso', G: 'verde' };

/**
 * Ondata 26: "Choose a color. Target opponent exiles the top X cards of their library. For each card of the chosen color exiled this way,
 * create a 1/1 blue and black Faerie Rogue creature token with flying" (Oona). La frase intera è riconosciuta in abilities.ts.
 */
defineEffect<{ n?: number }>({
  id: 'oona26',
  resolve: ({ state, player, source, e, target }) => {
    if (target?.kind !== 'player') return true;
    const q = state.players[target.id];
    // L'IA sceglie il colore più presente fra le carte che l'avversario ha già mostrato.
    const seen: Record<string, number> = {};
    for (const o of [...q.graveyard, ...state.battlefield.filter((x) => x.controller === q.id).map((x) => x.obj)]) for (const c of colorsOf(o)) seen[c] = (seen[c] ?? 0) + 1;
    const best = [...COLORS].sort((a, b) => (seen[b] ?? 0) - (seen[a] ?? 0))[0];
    bag(source).oona26 = { q: q.id, n: Math.max(0, e.n ?? 0) };
    askOpt10(state, player, source, { why: 'oona26', options: COLORS.map((c) => COLOR_IT[c] ?? c), min: 1, max: 1, ai: [COLORS.indexOf(best)] }, 'scegli un colore.');
    return true;
  },
  pick: ({ state, player, src, picks }) => {
    const d = src ? (bag(src).oona26 as { q: PlayerId; n: number } | undefined) : undefined;
    const c = COLORS[picks[0] ?? 0];
    if (!d || !c || !src) return true;
    delete bag(src).oona26;
    const q = state.players[d.q];
    const cards = q.library.splice(0, d.n);
    q.exile.push(...cards);
    const k = cards.filter((o) => colorsOf(o).includes(c)).length;
    log(state, `${q.name} esilia ${cards.map((o) => o.card.name).join(', ') || 'nessuna carta'}: ${k} ${k === 1 ? 'carta' : 'carte'} ${COLOR_IT[c]}.`, player);
    if (k) makeToken(state, player, 'Faerie Rogue', 1, 1, ['U', 'B'], ['flying'], undefined, { n: k });
    return true;
  },
});

/**
 * Ondata 26: "Exile any number of cards from your hand face down. Put that many cards from the top of your library into your hand.
 * Then look at the exiled cards and put them on top of your library in any order" (Scroll Rack). Le carte tornano in cima nell'ordine scelto.
 */
defineEffect({
  id: 'scrollRack26',
  resolve: ({ state, player, source }) => {
    const p = state.players[player];
    if (!p.hand.length) return true;
    // L'IA rimette le terre in più (ne tiene una) e le carte troppo costose per il mana che ha.
    const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
    const handLands = p.hand.filter((o) => isLand(o));
    const ai = p.hand.map((o, i) => ((isLand(o) ? handLands.indexOf(o) > 0 : cmcOf(o) > lands + 2) ? i : -1)).filter((i) => i >= 0);
    pickCards11(state, player, source, 'scrollRack26', p.hand, `${source.card.name}: quali carte esili dalla mano (le rimetterai in cima)?`, 0, p.hand.length, ai);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    const p = state.players[player];
    const cs = picks.map((i) => p.hand.find((o) => o.id === ids[i])).filter((o): o is CardObject => !!o);
    if (!cs.length) return true;
    for (const o of cs) p.hand.splice(p.hand.indexOf(o), 1);
    const got = p.library.splice(0, cs.length);
    p.hand.push(...got);
    p.library.unshift(...cs);
    log(state, `${p.name} scambia ${cs.length} ${cs.length === 1 ? 'carta' : 'carte'} della mano con le prime del grimorio.`, player);
    return true;
  },
});

/** Ondata 26: la carta scelta fra quelle rivelate (Glint Raker) passa dal cimitero alla mano. */
defineEffect({
  id: 'rev26',
  resolve: () => true,
  pick: ({ state, player, picks, ids }) => {
    const p = state.players[player];
    const o = p.graveyard.find((x) => x.id === ids[picks[0]]);
    if (!o) return true;
    p.graveyard.splice(p.graveyard.indexOf(o), 1);
    p.hand.push(o);
    log(state, `${p.name} prende ${o.card.name}.`, player);
    return true;
  },
});

/** Ondata 26: "a card you own from outside the game": la partita Commander non ha carte fuori dal gioco, quindi non succede nulla. */
defineEffect({
  id: 'wish26',
  resolve: ({ state, player }) => {
    log(state, `${state.players[player].name} non ha carte fuori dal gioco da prendere.`, player);
    return true;
  },
});
