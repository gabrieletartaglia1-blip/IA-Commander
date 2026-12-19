/**
 * Controllo: prendere, dare e restituire il controllo dei permanenti.
 *
 * `takeControl` cambia il controllore per sempre; `threaten21` (game.ts) lo fa fino a fine turno
 * (con rapidità e STAPpando la creatura).
 */
import {
  bag,
  castSpec16,
  cmcOf,
  findPerm,
  hasKw,
  isType,
  log,
  nm,
  permSpec18,
  permValue0,
  pickPerms11,
  refreshAttachments,
  tPerm10,
  threaten21,
} from '../game.ts';
import type { GameState, Permanent, PlayerId } from '../types.ts';
import { c9, defineEffect, defineSentence } from './registry.ts';

/** `player` prende il controllo di `x` per sempre. */
export function takeControl(state: GameState, player: PlayerId, x: Permanent) {
  x.controller = player;
  x.threatenedFrom = undefined;
  x.enteredTurn = state.turn;
  refreshAttachments(state);
  log(state, `${state.players[player].name} prende il controllo di ${nm(state, x.obj)}.`, player);
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^(?:You gain|Gain) control of all (creatures|artifacts|enchantments|lands|permanents|nonland permanents)(?: you don't control)?$/.exec(s))) return [c9('ctlAllP23', { s: m[1].replace(/s$/, '') })];
  if ((m = /^Target (opponent|player) gains control of ~$/.exec(s))) return [c9('giveCtl19', { target: m[1] as 'player' | 'opponent' })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Per sempre
// ---------------------------------------------------------------------------------------------

/** "Gain control of target …". */
defineEffect({
  id: 'steal18',
  resolve: ({ state, player, target }) => {
    const x = tPerm10(state, target);
    if (x && x.controller !== player) takeControl(state, player, x);
    return true;
  },
});

/** "Target player gains control of ~". */
defineEffect({
  id: 'giveCtl19',
  resolve: ({ state, source, target }) => {
    const x = findPerm(state, source.id);
    if (!x || target?.kind !== 'player' || state.players[target.id].lost) return true;
    takeControl(state, target.id, x);
    return true;
  },
});

/** "Gain control of all <tipo> (you don't control)". */
defineEffect<{ s?: string }>({
  id: 'ctlAllP23',
  resolve: ({ state, player, e }) => {
    for (const x of state.battlefield.filter((y) => y.controller !== player && castSpec16(y.obj, String(e.s)))) {
      x.controller = player;
      x.enteredTurn = state.turn;
      log(state, `${state.players[player].name} prende il controllo di ${nm(state, x.obj)}.`, player);
    }
    return true;
  },
});

/** Prende il controllo di tutti gli artefatti del giocatore colpito. */
defineEffect({
  id: 'stealArtifacts11',
  resolve: ({ state, player, item }) => {
    const who = item?.subjectPlayer;
    if (who === undefined) return true;
    const arts = state.battlefield.filter((x) => x.controller === who && isType(x.obj, 'Artifact'));
    for (const a of arts) a.controller = player;
    log(state, `${state.players[player].name} prende il controllo di ${arts.length} artefatti di ${state.players[who].name}.`, player);
    return true;
  },
});

/** "Each player gains control of all … they own" (m = 1: solo tu). La frase resta in abilities.ts:
 * "Each player …" la legge prima la regola generale per ogni giocatore. */
defineEffect<{ s?: string; m?: number }>({
  id: 'ownCtl23',
  resolve: ({ state, player, e }) => {
    for (const x of state.battlefield) {
      if (x.controller !== x.obj.owner && (e.m !== 1 || x.obj.owner === player) && castSpec16(x.obj, String(e.s)) && !state.players[x.obj.owner].lost) {
        x.controller = x.obj.owner;
        log(state, `${state.players[x.obj.owner].name} riprende il controllo di ${nm(state, x.obj)}.`, player);
      }
    }
    return true;
  },
});

/** "Gain control of target … until end of turn / for as long as …" (s = eot, ctlTap, ctl, bf). */
defineEffect<{ s?: string }>({
  id: 'ctl20',
  resolve: ({ state, player, source, e, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x) return true;
    if (e.s === 'eot') {
      if (x.threatenedFrom === undefined) x.threatenedFrom = x.controller;
    } else bag(x).ctl20 = { src: source.id, ctl: player, back: x.controller, how: e.s } as never;
    x.controller = player;
    state.attacks = state.attacks.filter((a) => a.attacker !== x.obj.id);
    state.blocks = state.blocks.filter((b) => b.blocker !== x.obj.id);
    log(state, `${state.players[player].name} prende il controllo di ${nm(state, x.obj)}${e.s === 'eot' ? ' fino a fine turno' : ''}.`, player);
    refreshAttachments(state);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Fino a fine turno
// ---------------------------------------------------------------------------------------------

/** "Gain control of all <filtro> target player / your opponents control until end of turn". */
defineEffect<{ s?: string; m?: number }>({
  id: 'ctlAll21',
  resolve: ({ state, player, e, target }) => {
    const who = e.m ? state.players.filter((q) => q.id !== player).map((q) => q.id) : target?.kind === 'player' ? [target.id] : undefined;
    for (const x of state.battlefield.filter((y) => (who ? who.includes(y.controller) : y.controller !== player) && permSpec18(y, String(e.s)))) threaten21(state, player, x);
    return true;
  },
});

/** "For each opponent, gain control of up to one target … that player controls until end of turn". */
defineEffect<{ s?: string }>({
  id: 'ctlEach21',
  resolve: ({ state, player, source, e }) => {
    const sp = String(e.s);
    const mv = / with mana value (\d+) or less$/.exec(sp);
    const base = sp.replace(/ with mana value \d+ or less$/, '');
    const cs = state.battlefield.filter((x) => x.controller !== player && permSpec18(x, base) && (!mv || cmcOf(x.obj) <= Number(mv[1])) && !hasKw(x.obj, 'shroud') && !hasKw(x.obj, 'hexproof'));
    if (!cs.length) return true;
    const order = [...cs].sort((a, b) => permValue0(b) - permValue0(a));
    const ai: number[] = [];
    const seen = new Set<PlayerId>();
    order.forEach((x, i) => {
      if (!seen.has(x.controller)) {
        seen.add(x.controller);
        ai.push(i);
      }
    });
    pickPerms11(state, player, source, 'ctlEach21', order, 'Di quali creature prendi il controllo? (al massimo una per avversario)', 0, seen.size, ai);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    const seen = new Set<PlayerId>();
    for (const id of picks.map((i) => ids[i])) {
      const x = findPerm(state, id ?? -1);
      if (!x || x.controller === player || seen.has(x.controller)) continue;
      seen.add(x.controller);
      threaten21(state, player, x);
    }
    return true;
  },
});
