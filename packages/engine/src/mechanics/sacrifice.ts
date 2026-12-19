/**
 * Sacrificare: i propri permanenti come effetto (non come costo), gli editti e i sacrifici
 * rimandati a fine combattimento o fine turno.
 *
 * Il sacrificio vero e proprio passa da `sacrifice` in game.ts; gli editti ("each opponent
 * sacrifices…") da `edictFor` / `edictOne`.
 */
import {
  castSpec16,
  edictFor,
  edictOne,
  findPerm,
  isCreature,
  isType,
  log,
  noteSac24,
  permMatches,
  pickPerms11,
  sacrifice,
  st11,
  subj17,
  worstFirst,
} from '../game.ts';
import { NUMW, num } from '../text.ts';
import { c9, defineEffect, defineSentence } from './registry.ts';

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^That player sacrifices a creature of their choice$/.test(s)) return [c9('thatPlayerSacrifices')];
  if ((m = new RegExp(`^Sacrifice ${NUMW} lands$`).exec(s))) return [c9('sacLands', { n: num(m[1]) })];
  if ((m = /^Sacrifice (?:it|~)( at end of combat| at the beginning of the next end step)$/.exec(s))) return [c9('sacLater17', { s: m[1].includes('combat') ? 'eoc' : 'end' })];
  if (/^Exile (?:it|~) at the beginning of the next end step$/.test(s)) return [c9('sacLater17', { s: 'exileEnd' })];
  if (/^At the beginning of the next end step, sacrifice (?:it|that creature|that token)$/.test(s)) return [c9('sacLater17', { s: 'end' })];
  if ((m = /^If there are no ([a-z]+) counters on ~, sacrifice (?:it|~)$/.exec(s))) return [c9('noCtrSac21', { s: m[1] })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Editti
// ---------------------------------------------------------------------------------------------

/** "That player sacrifices a creature of their choice". */
defineEffect({
  id: 'thatPlayerSacrifices',
  resolve: ({ state, source, item }) => {
    const who = item?.subjectPlayer;
    if (who !== undefined) edictOne(state, who, source, 'creature');
    return true;
  },
});

/** "Sacrifice N lands". */
defineEffect<{ n?: number }>({
  id: 'sacLands',
  resolve: ({ state, player, source, e }) => {
    edictFor(state, player, e.n ?? 1, 'land', source);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Sacrificare i propri permanenti
// ---------------------------------------------------------------------------------------------

/** "Sacrifice ~" subito. */
defineEffect({
  id: 'sacSelfNow',
  resolve: ({ state, source }) => {
    const x = findPerm(state, source.id);
    if (x) sacrifice(state, x);
    return true;
  },
});

/** "If there are no <tipo> counters on ~, sacrifice it". */
defineEffect<{ s?: string }>({
  id: 'noCtrSac21',
  resolve: ({ state, source, e }) => {
    const x = findPerm(state, source.id);
    const k = String(e.s);
    if (x && (x.named?.[k] ?? (k === 'charge' ? x.obj.charge ?? 0 : 0)) <= 0) sacrifice(state, x);
    return true;
  },
});

/** "Sacrifice N <tipo>" (altri permanenti tuoi): l'umano sceglie quali. */
defineEffect<{ n?: number; s?: string }>({
  id: 'sacN11',
  resolve: ({ state, player, source, e }) => {
    const n = e.n ?? 1;
    const cands = state.battlefield.filter((x) => x.controller === player && x.obj.id !== source.id && (e.s === 'other artifact or creature' ? isCreature(x.obj) || isType(x.obj, 'Artifact') : permMatches(x.obj, e.s!)));
    if (cands.length < n) return true;
    if (state.players[player].isHuman && cands.length > n) {
      pickPerms11(state, player, source, 'sacN11', worstFirst(cands), `scegli ${n} permanenti da sacrificare.`, n, n, undefined, n);
      return true;
    }
    for (const x of worstFirst(cands).slice(0, n)) sacrifice(state, x);
    log(state, `${state.players[player].name} sacrifica ${n} permanenti.`, player);
    return true;
  },
  pick: ({ state, picks, ids }) => {
    for (const id of new Set(picks.map((i) => ids[i]))) {
      const x = findPerm(state, id ?? -1);
      if (x) sacrifice(state, x);
    }
    return true;
  },
});

/** "Sacrifice N <tipo> (other than ~)" (la frase resta in abilities.ts: usa i filtri dell'ondata 16). */
defineEffect<{ n?: number; s?: string; m?: number }>({
  id: 'sacYou16',
  resolve: ({ state, player, source, e }) => {
    const cands = state.battlefield.filter((x) => x.controller === player && castSpec16(x.obj, String(e.s)) && !(e.m === 1 && x.obj === source));
    const n = Math.min(e.n ?? 1, cands.length);
    if (!n) return true;
    if (state.players[player].isHuman && cands.length > n) pickPerms11(state, player, source, 'sacYou16', cands, `quale ${e.s} sacrifichi?`, n, n);
    else {
      for (const x of worstFirst(cands).slice(0, n)) {
        noteSac24(x);
        sacrifice(state, x);
      }
    }
    return true;
  },
  pick: ({ state, picks, ids }) => {
    for (const id of new Set(picks.map((i) => ids[i]))) {
      const x = findPerm(state, id ?? -1);
      if (!x) continue;
      noteSac24(x);
      sacrifice(state, x);
    }
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Più tardi
// ---------------------------------------------------------------------------------------------

/** "Sacrifice/Exile it at end of combat / at the beginning of the (next / your next) end step". */
defineEffect<{ s?: string; m?: number }>({
  id: 'sacLater17',
  resolve: ({ state, player, source, e, item }) => {
    const x = e.m === 1 ? subj17(state, source, item, true) : findPerm(state, source.id);
    if (!x) return true;
    const s = st11(state);
    if (e.m) {
      s.end17 = [...((s.end17 ?? []) as unknown[]), { id: x.obj.id, act: e.s === 'exileEnd' ? 'exile' : 'sac', player }];
      return true;
    }
    if (e.s === 'eoc') s.eoc17 = [...((s.eoc17 ?? []) as unknown[]), { id: x.obj.id, act: 'sac', player }];
    else s.end17 = [...((s.end17 ?? []) as unknown[]), { id: x.obj.id, act: e.s === 'exileEnd' ? 'exile' : 'sac', player: state.active }];
    return true;
  },
});
