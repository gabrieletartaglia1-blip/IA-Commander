/**
 * Rimozione: distruggere, esiliare e far tornare in mano permanenti e magie.
 *
 * Le primitive restano in game.ts: `destroy` (indistruttibile, rigenerazione, armatura umbra…)
 * e `removePermanent` (verso cimitero, esilio o mano, con le sostituzioni "exile it instead").
 * Qui stanno gli effetti che le usano e le loro scelte.
 */
import { planPayment } from '../mana.ts';
import {
  DESTROYED21,
  LAST16,
  askOpt10,
  bag,
  castSpec16,
  dealDamage,
  destroy,
  findPerm,
  gate9Open,
  hasKw,
  host16,
  isCreature,
  isType,
  log,
  nm,
  pay,
  permValue0,
  pickPerms11,
  removePermanent,
  tPerm10,
  worstFirst,
} from '../game.ts';
import type { Permanent } from '../types.ts';
import { gainLife } from './life.ts';
import { c9, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Return all attacking creatures to their owner's hand$/.test(s)) return [c9('bounceAttackers')];
  if (/^Return enchanted creature to its owner's hand$/.test(s)) return [c9('bounceHost18')];
  if ((m = /^Return target (creature|nonland permanent|permanent|artifact or creature) to its owner's hand unless its controller pays \{(\d)\}$/.exec(s))) return [bounceUnlessPays.make({ what: m[1], cost: Number(m[2]) })];
  if (/^If (?:a|that|one) creature(?: or planeswalker)?(?: dealt damage(?: this way| by ~ this turn))? would die this turn, exile it instead$/.test(s) || /^If (?:that creature|that permanent|it) would die this turn, exile it instead$/.test(s)) return [c9('exileDie17')];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Tornare in mano
// ---------------------------------------------------------------------------------------------

/** "Return all attacking creatures to their owner's hand". */
defineEffect({
  id: 'bounceAttackers',
  resolve: ({ state, player }) => {
    for (const a of [...state.attacks]) {
      const x = findPerm(state, a.attacker);
      if (x) removePermanent(state, x, 'hand');
    }
    log(state, 'Tutte le creature attaccanti tornano in mano.', player);
    return true;
  },
});

/** "Return enchanted creature to its owner's hand". */
defineEffect({
  id: 'bounceHost18',
  resolve: ({ state, player, source }) => {
    const h = host16(state, source);
    if (h) {
      removePermanent(state, h, 'hand');
      log(state, `${h.obj.card.name} torna in mano al proprietario.`, player);
    }
    return true;
  },
});

/** "Return N <tipo> you control to their owner's hand" (la frase resta in abilities.ts: usa i filtri dell'ondata 16). */
export const bounceYourOwn = defineTypedEffect<{ count: number; what: string }>({
  id: 'bounceYou16',
  encode: (p) => ({ n: p.count, s: p.what }),
  decode: (e) => ({ count: e.n ?? 1, what: String(e.s) }),
  resolve: ({ state, player, source, p: { count, what } }) => {
    const p = state.players[player];
    const cands = state.battlefield.filter((x) => x.controller === player && castSpec16(x.obj, what));
    const n = Math.min(count, cands.length);
    if (!n) return true;
    if (p.isHuman && cands.length > n) pickPerms11(state, player, source, 'bounceYou16', cands, `quale ${what} riprendi in mano?`, n, n);
    else for (const x of worstFirst(cands).slice(0, n)) removePermanent(state, x, 'hand');
    return true;
  },
  pick: ({ state, picks, ids }) => {
    for (const id of picks.map((i) => ids[i])) {
      const x = findPerm(state, id ?? -1);
      if (x) removePermanent(state, x, 'hand');
    }
    return true;
  },
});

/** "Return target … to its owner's hand unless its controller pays {N}". */
export const bounceUnlessPays = defineTypedEffect<{ what: string; cost: number }>({
  id: 'bounceUnl21',
  encode: (p) => ({ target: p.what as 'creature', n: p.cost }),
  decode: (e) => ({ what: String(e.target), cost: e.n ?? 1 }),
  resolve: ({ state, player, source, p: { cost }, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x) return true;
    const q = state.players[x.controller];
    const plan = x.controller !== player ? planPayment(state, x.controller, { generic: cost, pips: [] }) : undefined;
    if (plan && !q.isHuman) {
      pay(state, x.controller, plan);
      log(state, `${q.name} paga {${cost}}: ${nm(state, x.obj)} resta sul campo.`, x.controller);
      return true;
    }
    if (plan && q.isHuman) {
      bag(source).bu21 = x.obj.id;
      askOpt10(state, x.controller, source, { why: 'bounceUnl21', options: [`Paga {${cost}}`, 'Non pagare'], min: 1, max: 1, ai: [0], n: cost }, `${source.card.name}: paghi {${cost}} perché ${x.obj.card.name} non torni in mano?`);
      return true;
    }
    removePermanent(state, x, 'hand');
    return true;
  },
  pick: ({ state, choice, picks, src }) => {
    if (!src) return false;
    const x = findPerm(state, Number(src.x11?.bu21 ?? -1));
    if (!x) return true;
    const plan = picks[0] === 0 ? planPayment(state, x.controller, { generic: choice.n ?? 1, pips: [] }) : undefined;
    if (plan) {
      pay(state, x.controller, plan);
      log(state, `${state.players[x.controller].name} paga {${choice.n ?? 1}}: ${nm(state, x.obj)} resta sul campo.`, x.controller);
    } else removePermanent(state, x, 'hand');
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Esiliare
// ---------------------------------------------------------------------------------------------

/** Esilia lo stesso bersaglio se la condizione `s` è vera. */
export const exileSameIf = defineTypedEffect<{ condition: string }>({
  id: 'exileSameIf11',
  encode: (p) => ({ s: p.condition }),
  decode: (e) => ({ condition: String(e.s) }),
  resolve: ({ state, player, p, item }) => {
    const t = item?.targets?.[0];
    const x = t ? tPerm10(state, t) : undefined;
    if (x && gate9Open(state, player, p.condition)) removePermanent(state, x, 'exile');
    return true;
  },
});

/** Esilia fino a N artefatti e/o incantesimi (non quelli con anti-malocchio o velo degli avversari). */
export const exileUpTo = defineTypedEffect<{ count: number; what: string }>({
  id: 'exileUpTo11',
  encode: (p) => ({ n: p.count, s: p.what }),
  decode: (e) => ({ count: e.n ?? 2, what: String(e.s) }),
  resolve: ({ state, player, source, p }) => {
    const cs = state.battlefield.filter((x) => (isType(x.obj, 'Artifact') || isType(x.obj, 'Enchantment')) && x.obj.id !== source.id && (x.controller === player || (!hasKw(x.obj, 'hexproof') && !hasKw(x.obj, 'shroud'))));
    if (!cs.length) return true;
    pickPerms11(state, player, source, 'exileUpTo11', [...cs].sort((a, b) => Number(a.controller === player) - Number(b.controller === player) || permValue0(b) - permValue0(a)), 'quali artefatti e/o incantesimi esili (fino a due)?', 0, p.count, cs.filter((x) => x.controller !== player).slice(0, 2).map((_, i) => i));
    return true;
  },
  pick: ({ state, picks, ids }) => {
    for (const id of picks.map((i) => ids[i])) {
      const x = findPerm(state, id ?? -1);
      if (x) removePermanent(state, x, 'exile');
    }
    return true;
  },
});

/** Esilia le magie scelte in pila. */
defineEffect({
  id: 'exileSpells11',
  resolve: ({ state, player, source }) => {
    const sp = state.stack.filter((it) => it.kind === 'spell' && it.source !== source);
    if (!sp.length) return true;
    askOpt10(state, player, source, { why: 'exileSpells11', options: sp.map((it) => `${nm(state, it.source)} (${state.players[it.controller].name})`), min: 0, max: sp.length, ai: sp.map((it, i) => (it.controller !== player ? i : -1)).filter((i) => i >= 0), ids: sp.map((it) => it.id) }, 'quali magie esili?');
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    for (const id of picks.map((i) => ids[i])) {
      const it = state.stack.find((s) => s.id === id);
      if (!it) continue;
      state.stack.splice(state.stack.indexOf(it), 1);
      if (!it.source.isToken && !it.source.x11?.copy) state.players[it.source.owner].exile.push(it.source);
      log(state, `${it.source.card.name} viene esiliata.`, player);
    }
    return true;
  },
});

/** Esilia il bersaglio e lo lega alla fonte (torna quando la fonte lascia il campo). */
defineEffect({
  id: 'exileLinked15',
  resolve: ({ state, source, target }) => {
    const x = tPerm10(state, target);
    const holder = findPerm(state, source.id);
    if (!x) return true;
    removePermanent(state, x, 'exile');
    if (holder && state.players[x.obj.owner].exile.includes(x.obj)) ((bag(holder).linked15 ??= []) as number[]).push(x.obj.id);
    return true;
  },
});

/** "~ deals N damage to target creature. If that creature would die this turn, exile it instead". */
export const damageThenExileIfDies = defineTypedEffect<{ amount: number }>({
  id: 'dmgExile14',
  encode: (p) => ({ target: 'creature', n: p.amount }),
  decode: (e) => ({ amount: e.n ?? 0 }),
  resolve: ({ state, source, p, target }) => {
    const x = tPerm10(state, target);
    if (!x || !target) return true;
    bag(x).exileDies14 = state.turn;
    dealDamage(state, source, target, p.amount);
    return true;
  },
});

/** "If that creature would die this turn, exile it instead" (l'ultimo bersaglio, o le creature ferite). */
defineEffect({
  id: 'exileDie17',
  resolve: ({ state }) => {
    const l = LAST16;
    const xs = l?.kind === 'perm' ? [findPerm(state, l.id)].filter((y): y is Permanent => !!y) : state.battlefield.filter((y) => y.damage > 0 && isCreature(y.obj));
    for (const y of xs) bag(y.obj).exDie17 = state.turn;
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Distruggere
// ---------------------------------------------------------------------------------------------

/** "Choose artifact or creature. Destroy/Exile all permanents of the chosen type" (m = 1: esilia). */
export const chooseTypeDestroyAll = defineTypedEffect<{ types: [string, string]; exile: boolean }>({
  id: 'chDestroy24',
  encode: (p) => ({ s: p.types.join('|'), m: p.exile ? 1 : 0 }),
  decode: (e) => ({ types: String(e.s).split('|') as [string, string], exile: e.m === 1 }),
  resolve: ({ state, player, source, p }) => {
    const ts = p.types;
    const it = { artifact: 'Artefatto', creature: 'Creatura', enchantment: 'Incantesimo', land: 'Terra', planeswalker: 'Planeswalker' } as Record<string, string>;
    const val = (t: string) => state.battlefield.filter((x) => castSpec16(x.obj, t)).reduce((n, x) => n + (x.controller === player ? -1 : 1), 0);
    bag(source).chd24 = ts.join('|');
    askOpt10(state, player, source, { why: 'chDestroy24', options: ts.map((t) => it[t] ?? t), min: 1, max: 1, ai: [val(ts[1]) > val(ts[0]) ? 1 : 0], ids: [], n: p.exile ? 1 : 0 }, 'scegli il tipo di permanenti.');
    return true;
  },
  pick: ({ state, player, choice, picks, src }) => {
    if (!src) return false;
    const t = String(src.x11?.chd24 ?? '').split('|')[picks[0] ?? 0];
    if (t) {
      for (const x of state.battlefield.filter((y) => castSpec16(y.obj, t))) (choice.n === 1 ? removePermanent(state, x, 'exile') : destroy(state, x));
      log(state, `${state.players[player].name} sceglie: ${t}.`, player);
    }
    return true;
  },
});

/** "… You gain N life for each permanent destroyed this way" (dopo una distruzione di massa). */
export const gainPerDestroyed = defineCountEffect({
  id: 'gainDestroyed21',
  fallback: 1,
  resolve: ({ state, player, p }) => {
    if (DESTROYED21 > 0) gainLife(state, player, DESTROYED21 * p.count);
    return true;
  },
});
