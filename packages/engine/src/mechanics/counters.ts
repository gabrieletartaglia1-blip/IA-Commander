/**
 * Segnalini: +1/+1 e -1/-1 (in `perm.counters`, positivo = +1/+1, negativo = -1/-1) e quelli
 * con un nome (in `perm.named`).
 *
 * Tutti i segnalini +1/+1 passano da `addPlusCounters`, che applica le sostituzioni:
 * Hardened Scales (+1), Branching Evolution / Doubling Season (×2), Innkeeper's Talent (×2).
 * Valgono anche per i segnalini con cui un permanente entra, per proliferare e per i
 * segnalini spostati da un permanente all'altro.
 */
import { filterSpec } from '../abilities.ts';
import { creaturesOf, findPerm, hasSubtype, host16, isCreature, isType, itPerm16, log, nm, specMatches, w9Perms, x11Perms } from '../game.ts';
import type { Permanent, GameState } from '../types.ts';
import { c9, defineEffect, defineSentence } from './registry.ts';

/** Mette `n` segnalini +1/+1 su `perm` (con le sostituzioni). `n` negativo = segnalini -1/-1. */
export function addPlusCounters(state: GameState, perm: Permanent, n: number) {
  if (n <= 0) {
    perm.counters = (perm.counters ?? 0) + n;
    return;
  }
  let k = n;
  for (const w of w9Perms(state, perm.controller, (f) => f.counterPlus)) if (w && (isCreature(perm.obj) || isType(perm.obj, 'Artifact'))) k += 1;
  for (const w of w9Perms(state, perm.controller, (f) => f.counterDouble)) if (w) k *= 2;
  for (const w of x11Perms(state, 'innkeeper', perm.controller)) if (w) k *= 2;
  perm.counters = (perm.counters ?? 0) + k;
}

/** Aggiunge (d > 0) o toglie (d < 0) segnalini di un tipo qualsiasi, senza sostituzioni. */
export function addCounters(x: Permanent, ctr: string, d: number) {
  if (ctr === '+1/+1') x.counters = (x.counters ?? 0) + d;
  else if (ctr === '-1/-1') x.counters = (x.counters ?? 0) - d;
  else (x.named ??= {})[ctr] = (x.named?.[ctr] ?? 0) + d;
}

/** Raddoppia i segnalini +1/+1 di `x` (passa dalle sostituzioni come ogni altro segnalino messo). */
function doublePlus(state: GameState, x: Permanent | undefined) {
  if (x && (x.counters ?? 0) > 0) addPlusCounters(state, x, x.counters ?? 0);
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Put a \+1\/\+1 counter on each artifact creature you control$/.test(s)) return [c9('countersEach', { s: 'artifact creature' })];
  if (/^Put a -1\/-1 counter on up to one target creature and draw a card$/.test(s)) return [c9('minusCounter', { target: 'creature' }), { kind: 'draw', n: 1 }];
  if (/^Double the number of \+1\/\+1 counters on ~$/.test(s)) return [c9('doubleCountersSelf')];
  if (/^Double the number of \+1\/\+1 counters on each creature you control$/.test(s)) return [c9('doubleCountersAll')];
  if ((m = /^Put a \+1\/\+1 counter on each ([A-Z][a-z]+) creature you control$/.exec(s))) return [c9('counterEachType', { s: m[1] })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Effetti
// ---------------------------------------------------------------------------------------------

/** "Put a +1/+1 counter on each artifact creature you control". */
defineEffect({
  id: 'countersEach',
  resolve: ({ state, player }) => {
    for (const x of creaturesOf(state, player).filter((c) => isType(c.obj, 'Artifact'))) addPlusCounters(state, x, 1);
    return true;
  },
});

/** "Put a +1/+1 counter on each <Tipo> creature you control". */
defineEffect<{ s: string }>({
  id: 'counterEachType',
  resolve: ({ state, player, e }) => {
    const cs = creaturesOf(state, player).filter((c) => hasSubtype(c.obj, e.s));
    for (const c of cs) addPlusCounters(state, c, 1);
    log(state, `${state.players[player].name} mette un segnalino +1/+1 su ${cs.length} creature.`, player);
    return true;
  },
});

/** "Put a -1/-1 counter on up to one target creature". */
defineEffect({
  id: 'minusCounter',
  resolve: ({ state, player, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (x) {
      x.counters = (x.counters ?? 0) - 1;
      log(state, `${nm(state, x.obj)} prende un segnalino -1/-1.`, player);
    }
    return true;
  },
});

/** "Put a -1/-1 counter on ~" (come costo di un'abilità). */
defineEffect({
  id: 'minusOneSelf',
  resolve: ({ state, source }) => {
    const perm = findPerm(state, source.id);
    if (perm) perm.counters = (perm.counters ?? 0) - 1;
    return true;
  },
});

/** "Put N -1/-1 counters on target X" (minus16) / "on that creature" (minusSame16). */
for (const id of ['minus16', 'minusSame16']) {
  defineEffect<{ n?: number }>({
    id,
    resolve: ({ state, player, source, e, target, item }) => {
      const x = id === 'minus16' ? (target?.kind === 'perm' ? findPerm(state, target.id) : undefined) : itPerm16(state, source, item);
      if (!x) return true;
      x.counters = (x.counters ?? 0) - (e.n ?? 1);
      log(state, `${nm(state, x.obj)} riceve ${e.n} segnalini -1/-1.`, player);
      return true;
    },
  });
}

/** "Put N +1/+1 counters on target X". */
defineEffect<{ n?: number }>({
  id: 'plus16',
  resolve: ({ state, player, e, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (x) {
      addPlusCounters(state, x, e.n ?? 1);
      log(state, `${nm(state, x.obj)} riceve ${e.n} segnalini +1/+1.`, player);
    }
    return true;
  },
});

/** "Put N +1/+1 (o -1/-1, n negativo) counters on each <descrizione>". */
defineEffect<{ n?: number; s: string }>({
  id: 'plusEach16',
  resolve: ({ state, player, source, e }) => {
    const spec = filterSpec(String(e.s));
    for (const x of state.battlefield.filter((y) => specMatches(y, spec, player, source))) addPlusCounters(state, x, e.n ?? 1);
    log(state, `${state.players[player].name} mette ${e.n} segnalini +1/+1 su ogni ${e.s}.`, player);
    return true;
  },
});

/** "Put N +1/+1 counters on that creature / it". */
defineEffect<{ n?: number }>({
  id: 'plusSame16',
  resolve: ({ state, source, e, item }) => {
    const x = itPerm16(state, source, item);
    if (x) addPlusCounters(state, x, e.n ?? 1);
    return true;
  },
});

/** "Put N +1/+1 counters on enchanted/equipped creature". */
defineEffect<{ n?: number }>({
  id: 'plusAtt16',
  resolve: ({ state, source, e }) => {
    const x = host16(state, source);
    if (x) addPlusCounters(state, x, e.n ?? 1);
    return true;
  },
});

/** "Double the number of +1/+1 counters on ~". */
defineEffect({
  id: 'doubleCountersSelf',
  resolve: ({ state, source }) => {
    doublePlus(state, findPerm(state, source.id));
    return true;
  },
});

/** "Double the number of +1/+1 counters on each creature you control". */
defineEffect({
  id: 'doubleCountersAll',
  resolve: ({ state, player }) => {
    for (const x of creaturesOf(state, player)) doublePlus(state, x);
    return true;
  },
});

/** "Double the number of +1/+1 counters on target X / ~ / that creature" (m: 1 = ~, 2 = il primo bersaglio). */
defineEffect<{ m?: number }>({
  id: 'dblCtr22',
  resolve: ({ state, source, e, target, item }) => {
    const t0 = item?.targets?.[0];
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : e.m === 1 ? findPerm(state, source.id) : e.m === 2 && t0?.kind === 'perm' ? findPerm(state, t0.id) : undefined;
    doublePlus(state, x);
    return true;
  },
});
