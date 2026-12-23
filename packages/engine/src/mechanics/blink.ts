/**
 * Esiliare e far tornare subito (o alla fine del turno) un permanente, e mandarlo fuori fase.
 *
 * Un permanente fuori fase sta in `state.phased`: torna all'inizio del turno del suo
 * controllore (vedi l'acconciamento in game.ts). Va fuori fase con lui tutto quello che gli è
 * attaccato, ed esce dal combattimento.
 */
import type { PermanentFilter } from '../abilities.ts';
import { askChoice, bag, creaturesOf, enterBattlefield, findPerm, hasSubtype, isLand, log, nm, pickPerms11, removePermanent, w9st } from '../game.ts';
import type { GameState, Permanent, PlayerId } from '../types.ts';
import { notePerm } from './turn-log.ts';
import { addPlusCounters } from './counters.ts';
import { c9, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/** Manda `x` fuori fase, con quello che gli è attaccato. `mark`: segna il turno (fasatura). */
export function phaseOut(state: GameState, x: Permanent, mark = false) {
  const i = state.battlefield.indexOf(x);
  if (i < 0 || x.x11?.fermo31) return;
  // Ondata 31: Spatial Binding (fino al mantenimento di chi l'ha usata).
  { const n31 = x.x11?.noPhOut31 as { p: PlayerId; t: number } | undefined; if (n31 && !(state.active === n31.p && state.turn > n31.t)) return; }
  notePerm(state, 'phase30', x);
  state.battlefield.splice(i, 1);
  for (const a of state.battlefield.filter((b) => b.attachedTo === x.obj.id)) {
    state.battlefield.splice(state.battlefield.indexOf(a), 1);
    (state.phased ??= []).push(a);
  }
  if (mark) bag(x).phasedTurn = state.turn;
  (state.phased ??= []).push(x);
  state.attacks = state.attacks.filter((a) => a.attacker !== x.obj.id);
  state.blocks = state.blocks.filter((b) => b.blocker !== x.obj.id);
}

/** Esilia `x` e lo rimette subito sul campo (le pedine restano in esilio e spariscono). */
export function flickerPerm(state: GameState, player: PlayerId, x: Permanent, opts: { spiritCounter?: number; tapped?: boolean } = {}) {
  const owner = x.obj.owner;
  const wasToken = !!(x.obj.token || x.obj.isToken);
  removePermanent(state, x, 'exile');
  if (wasToken) return;
  const ex = state.players[owner].exile;
  const o = ex.find((c) => c.id === x.obj.id);
  if (!o) return;
  ex.splice(ex.indexOf(o), 1);
  const back = enterBattlefield(state, o, owner === player ? player : owner);
  if (opts.tapped) back.tapped = true;
  if (opts.spiritCounter && hasSubtype(back.obj, 'Spirit')) addPlusCounters(state, back, opts.spiritCounter);
  log(state, `${o.card.name} viene esiliata e torna sul campo.`, player);
}

/** Esilia `x`: torna sul campo all'inizio della prossima sottofase finale (le pedine no). */
export function exileUntilEnd(state: GameState, x: Permanent) {
  const tok = !!(x.obj.token || x.obj.isToken);
  removePermanent(state, x, 'exile');
  if (!tok) (w9st(state).returnAtEnd ??= []).push({ player: x.obj.owner, obj: x.obj.id });
}

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^(?:Exile|Exile up to one) target (creature|artifact or creature|nonland permanent|creature or artifact) you control, then return (?:it|that card) to the battlefield under (?:its owner's|your) control(?:\. If it's a Spirit, put a \+1\/\+1 counter on it)?$/.exec(s))) {
    return [flicker.make({ what: `${m[1]} you control` as PermanentFilter, spiritCounter: /Spirit/.test(s) })];
  }
  if (/^Exile two target artifacts, creatures, and\/or lands you control, then return those cards to the battlefield under your control$/.test(s)) {
    return [flicker.make({ what: 'artifact, creature, or land you control' }), flicker.make({ what: 'artifact, creature, or land you control' })];
  }
  if (/^Exile any number of target creatures you control\. Return those cards to the battlefield under their owner's control at the beginning of the next end step$/.test(s)) return [c9('flickerAllEnd')];
  if (/^Any number of target nonland permanents you control phase out$/.test(s)) return [c9('phaseOutMine')];
  if (/^~ phases out$/.test(s)) return [c9('phase19')];
  if ((m = /^Target (creature|permanent|artifact|nonland permanent|creature you control|permanent you control) phases out$/.exec(s))) return [c9('phase19', { target: m[1] as PermanentFilter })];
  return undefined;
});

const targetPerm = (state: GameState, target: { kind: string; id: number } | undefined) => (target?.kind === 'perm' ? findPerm(state, target.id) : undefined);

/** Esilia il bersaglio e lo rimette sul campo (spiritCounter: segnalino +1/+1 se è uno Spirito). */
export const flicker = defineTypedEffect<{ what: PermanentFilter; spiritCounter?: boolean }>({
  id: 'flicker',
  encode: (p) => ({ target: p.what, ...(p.spiritCounter !== undefined && { n: p.spiritCounter ? 1 : 0 }) }),
  decode: (e) => ({ what: e.target as PermanentFilter, spiritCounter: e.n === 1 }),
  resolve: ({ state, player, p, target }) => {
    const x = targetPerm(state, target);
    if (x) flickerPerm(state, player, x, { spiritCounter: p.spiritCounter ? 1 : 0 });
    return true;
  },
});

/** "Exile ~, then return it to the battlefield (tapped)". */
defineTypedEffect<{ tapped: boolean }>({
  id: 'flkSelf20',
  encode: (p) => ({ s: p.tapped ? 't' : '' }),
  decode: (e) => ({ tapped: e.s === 't' }),
  resolve: ({ state, player, source, p }) => {
    const x = findPerm(state, source.id);
    if (x) flickerPerm(state, player, x, { tapped: p.tapped });
    return true;
  },
});

/** Esilia il bersaglio e lo rimette subito sul campo sotto il controllo del proprietario. */
defineEffect({
  id: 'flickerNow11',
  resolve: ({ state, target }) => {
    const x = targetPerm(state, target);
    if (!x) return true;
    const o = x.obj;
    removePermanent(state, x, 'exile');
    const owner = state.players[o.owner];
    if (owner.exile.includes(o)) {
      owner.exile.splice(owner.exile.indexOf(o), 1);
      enterBattlefield(state, o, o.owner);
    }
    return true;
  },
});

/** Eerie Interlude: le tue creature scelte (per l'IA: tutte) tornano alla fine del turno. */
defineEffect({
  id: 'flickerAllEnd',
  resolve: ({ state, player, source }) => {
    const mine = creaturesOf(state, player).filter((x) => !x.obj.token && !x.obj.isToken);
    if (state.players[player].isHuman && mine.length) {
      askChoice(state, player, source, { kind: 'sacrifice', perm: source.id, ids: mine.map((x) => x.obj.id), why: 'flickerEnd' }, `${source.card.name}: scegli le creature da esiliare (tornano alla fine del turno).`);
      return true;
    }
    for (const x of mine) exileUntilEnd(state, x);
    log(state, `${state.players[player].name} esilia le sue creature: torneranno alla fine del turno.`, player);
    return true;
  },
});

/** "Any number of target nonland permanents you control phase out" (per l'IA: tutti). */
defineEffect({
  id: 'phaseOutMine',
  resolve: ({ state, player, source }) => {
    const mine = state.battlefield.filter((x) => x.controller === player && !isLand(x.obj) && x.obj.id !== source.id);
    if (state.players[player].isHuman && mine.length) {
      askChoice(state, player, source, { kind: 'sacrifice', perm: source.id, ids: mine.map((x) => x.obj.id), why: 'phaseOut' }, `${source.card.name}: scegli i permanenti non terra da mandare fuori fase.`);
      return true;
    }
    for (const x of mine) phaseOut(state, x);
    log(state, `I permanenti non terra di ${state.players[player].name} vanno fuori fase.`, player);
    return true;
  },
});

/** Il bersaglio esce di fase. */
defineEffect({
  id: 'phaseOut11',
  resolve: ({ state, player, target }) => {
    const x = targetPerm(state, target);
    if (!x) return true;
    phaseOut(state, x);
    log(state, `${nm(state, x.obj)} esce di fase.`, player);
    return true;
  },
});

/** "~ phases out" / "Target … phases out". */
defineEffect({
  id: 'phase19',
  resolve: ({ state, player, source, e, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : e.target ? undefined : findPerm(state, source.id);
    if (!x) return true;
    phaseOut(state, x);
    log(state, `${nm(state, x.obj)} va fuori fase fino al prossimo turno del suo controllore.`, player);
    return true;
  },
});

/** Ripples of Potential: i tuoi permanenti scelti con segnalini escono di fase. */
defineEffect({
  id: 'ripplesPhase11',
  resolve: ({ state, player, source }) => {
    const mine = state.battlefield.filter((x) => x.controller === player && ((x.counters ?? 0) !== 0 || Object.values(x.named ?? {}).some((v) => v > 0) || (x.loyalty ?? 0) > 0));
    if (mine.length) pickPerms11(state, player, source, 'ripplesPhase11', mine, 'quali permanenti escono di fase?', 0, mine.length, []);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    for (const id of picks.map((i) => ids[i])) {
      const x = findPerm(state, id ?? -1);
      if (!x) continue;
      phaseOut(state, x);
      log(state, `${nm(state, x.obj)} esce di fase.`, player);
    }
    return true;
  },
});
