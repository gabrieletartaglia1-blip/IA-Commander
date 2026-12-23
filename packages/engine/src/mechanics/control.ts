/**
 * Controllo: prendere, dare e restituire il controllo dei permanenti.
 *
 * `takeControl` cambia il controllore per sempre; `threaten21` (game.ts) lo fa fino a fine turno
 * (con rapidità e STAPpando la creatura).
 */
import { noSteal312 } from './w31-statics2-lib.ts';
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
import { lost31 } from './w31-statics1-lib.ts';
import { type Count, c9, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/** `player` prende il controllo di `x` per sempre. */
export function takeControl(state: GameState, player: PlayerId, x: Permanent) {
  if (x.controller !== player && noSteal312(state, x)) { log(state, `Il controllo di ${nm(state, x.obj)} non può cambiare.`, player); return; }
  if (x.controller !== player) lost31(state, x);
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
  if ((m = /^(?:You gain|Gain) control of all (creatures|artifacts|enchantments|lands|permanents|nonland permanents)(?: you don't control)?$/.exec(s))) return [gainControlOfAll.make({ what: m[1].replace(/s$/, '') })];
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
export const gainControlOfAll = defineTypedEffect<{ what: string }>({
  id: 'ctlAllP23',
  encode: (p) => ({ s: p.what }),
  decode: (e) => ({ what: String(e.s) }),
  resolve: ({ state, player, p }) => {
    for (const x of state.battlefield.filter((y) => y.controller !== player && castSpec16(y.obj, p.what))) {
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

/** "Each player gains control of all … they own" (onlyYou: solo tu). La frase resta in abilities.ts:
 * "Each player …" la legge prima la regola generale per ogni giocatore. */
defineTypedEffect<{ what: string; onlyYou: boolean }>({
  id: 'ownCtl23',
  encode: (p) => ({ s: p.what, ...(p.onlyYou && { m: 1 }) }),
  decode: (e) => ({ what: String(e.s), onlyYou: e.m === 1 }),
  resolve: ({ state, player, p }) => {
    for (const x of state.battlefield) {
      if (x.controller !== x.obj.owner && (!p.onlyYou || x.obj.owner === player) && castSpec16(x.obj, p.what) && !state.players[x.obj.owner].lost) {
        x.controller = x.obj.owner;
        log(state, `${state.players[x.obj.owner].name} riprende il controllo di ${nm(state, x.obj)}.`, player);
      }
    }
    return true;
  },
});

/** "Gain control of target … until end of turn / for as long as …" (la frase resta in abilities.ts). */
defineTypedEffect<{ until: 'eot' | 'ctlTap' | 'ctl' | 'bf' }>({
  id: 'ctl20',
  // until: 'eot' fine turno; 'ctlTap' finché ~ resta TAPpato; 'ctl' finché controlli ~; 'bf' finché ~ resta sul campo.
  encode: (p) => ({ s: p.until }),
  decode: (e) => ({ until: (e.s ?? 'bf') as 'eot' | 'ctlTap' | 'ctl' | 'bf' }),
  resolve: ({ state, player, source, p, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x) return true;
    if (p.until === 'eot') {
      if (x.threatenedFrom === undefined) x.threatenedFrom = x.controller;
    } else bag(x).ctl20 = { src: source.id, ctl: player, back: x.controller, how: p.until } as never;
    x.controller = player;
    state.attacks = state.attacks.filter((a) => a.attacker !== x.obj.id);
    state.blocks = state.blocks.filter((b) => b.blocker !== x.obj.id);
    log(state, `${state.players[player].name} prende il controllo di ${nm(state, x.obj)}${p.until === 'eot' ? ' fino a fine turno' : ''}.`, player);
    refreshAttachments(state);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Fino a fine turno
// ---------------------------------------------------------------------------------------------

/** "Gain control of all <filtro> target player / your opponents control until end of turn". */
defineTypedEffect<{ what: string; ofAllOpponents: boolean }>({
  id: 'ctlAll21',
  // La frase resta in abilities.ts; il giocatore bersaglio, se c'è, sta in target.
  encode: (p) => ({ s: p.what, m: p.ofAllOpponents ? 1 : 0 }),
  decode: (e) => ({ what: String(e.s), ofAllOpponents: !!e.m }),
  resolve: ({ state, player, p, target }) => {
    const who = p.ofAllOpponents ? state.players.filter((q) => q.id !== player).map((q) => q.id) : target?.kind === 'player' ? [target.id] : undefined;
    for (const x of state.battlefield.filter((y) => (who ? who.includes(y.controller) : y.controller !== player) && permSpec18(y, p.what))) threaten21(state, player, x);
    return true;
  },
});

/** "For each opponent, gain control of up to one target … that player controls until end of turn". */
defineTypedEffect<{ what: string }>({
  id: 'ctlEach21',
  // La frase resta in abilities.ts. what può finire con " with mana value N or less".
  encode: (p) => ({ s: p.what }),
  decode: (e) => ({ what: String(e.s) }),
  resolve: ({ state, player, source, p }) => {
    const sp = p.what;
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
