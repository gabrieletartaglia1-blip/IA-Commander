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
import { it29 } from './w29-triggers-lib.ts';
import { type Count, c9, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^That player sacrifices a creature of their choice$/.test(s)) return [c9('thatPlayerSacrifices')];
  if ((m = new RegExp(`^Sacrifice ${NUMW} lands$`).exec(s))) return [sacrificeLands.make({ count: num(m[1]) })];
  if ((m = /^Sacrifice (?:it|~)( at end of combat| at the beginning of the next end step)$/.exec(s))) return [sacrificeLater.make({ when: m[1].includes('combat') ? 'eoc' : 'end', of: 'self', yourNextEndStep: false })];
  if (/^Exile (?:it|~) at the beginning of the next end step$/.test(s)) return [sacrificeLater.make({ when: 'exileEnd', of: 'self', yourNextEndStep: false })];
  if (/^At the beginning of the next end step, sacrifice (?:it|that creature|that token)$/.test(s)) return [sacrificeLater.make({ when: 'end', of: 'self', yourNextEndStep: false })];
  if ((m = /^If there are no ([a-z]+) counters on ~, sacrifice (?:it|~)$/.exec(s))) return [sacrificeIfNoCounters.make({ counter: m[1] })];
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
export const sacrificeLands = defineCountEffect({
  id: 'sacLands',
  fallback: 1,
  resolve: ({ state, player, source, p }) => {
    edictFor(state, player, p.count, 'land', source);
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
export const sacrificeIfNoCounters = defineTypedEffect<{ counter: string }>({
  id: 'noCtrSac21',
  encode: (p) => ({ s: p.counter }),
  decode: (e) => ({ counter: String(e.s) }),
  resolve: ({ state, source, p }) => {
    const x = findPerm(state, source.id);
    const k = p.counter;
    if (x && (x.named?.[k] ?? (k === 'charge' ? x.obj.charge ?? 0 : 0)) <= 0) sacrifice(state, x);
    return true;
  },
});

/** "Sacrifice N <tipo>" (altri permanenti tuoi): l'umano sceglie quali (le carte le scrive handleLine11). */
defineTypedEffect<Count & { what: string }>({
  id: 'sacN11',
  encode: (p) => ({ n: p.count, s: p.what }),
  decode: (e) => ({ count: e.n ?? 1, what: String(e.s) }),
  resolve: ({ state, player, source, p }) => {
    const n = p.count;
    const cands = state.battlefield.filter((x) => x.controller === player && x.obj.id !== source.id && (p.what === 'other artifact or creature' ? isCreature(x.obj) || isType(x.obj, 'Artifact') : permMatches(x.obj, p.what)));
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
defineTypedEffect<Count & { what: string; otherThanSelf: boolean }>({
  id: 'sacYou16',
  encode: (p) => ({ n: p.count, s: p.what, ...(p.otherThanSelf && { m: 1 }) }),
  decode: (e) => ({ count: e.n ?? 1, what: String(e.s), otherThanSelf: e.m === 1 }),
  resolve: ({ state, player, source, p }) => {
    const cands = state.battlefield.filter((x) => x.controller === player && castSpec16(x.obj, p.what) && !(p.otherThanSelf && x.obj === source));
    const n = Math.min(p.count, cands.length);
    if (!n) return true;
    if (state.players[player].isHuman && cands.length > n) pickPerms11(state, player, source, 'sacYou16', cands, `quale ${p.what} sacrifichi?`, n, n);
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

interface SacrificeLater {
  /** 'eoc' = a fine combattimento; 'end' = sacrificalo, 'exileEnd' = esilialo, nella sottofase finale. */
  when: 'eoc' | 'end' | 'exileEnd';
  /** ~ oppure il soggetto ("it", "that creature", "that token"). */
  of: 'self' | 'subject';
  /** "your next end step" invece di "the next end step". */
  yourNextEndStep: boolean;
}

/** "Sacrifice/Exile it at end of combat / at the beginning of the (next / your next) end step". */
export const sacrificeLater = defineTypedEffect<SacrificeLater>({
  id: 'sacLater17',
  encode: (p) => ({ s: p.when, ...(p.yourNextEndStep && { m: p.of === 'subject' ? 1 : 2 }) }),
  decode: (e) => ({ when: (e.s ?? 'end') as SacrificeLater['when'], of: e.m === 1 ? 'subject' : 'self', yourNextEndStep: !!e.m }),
  resolve: ({ state, player, source, p, item }) => {
    const x = p.of === 'subject' ? subj17(state, source, item, true)
      // "It" / "that creature" sono il bersaglio o ciò che è appena entrato; solo "~" è sempre questo permanente.
      : p.yourNextEndStep || /(?:sacrifice|exile) ~ at/i.test(item?.text ?? '') ? findPerm(state, source.id) : it29(state, source, item);
    if (!x) return true;
    const s = st11(state);
    const act = p.when === 'exileEnd' ? 'exile' : 'sac';
    if (p.yourNextEndStep) {
      s.end17 = [...((s.end17 ?? []) as unknown[]), { id: x.obj.id, act, player }];
      return true;
    }
    if (p.when === 'eoc') s.eoc17 = [...((s.eoc17 ?? []) as unknown[]), { id: x.obj.id, act: 'sac', player }];
    else s.end17 = [...((s.end17 ?? []) as unknown[]), { id: x.obj.id, act, player: state.active }];
    return true;
  },
});
