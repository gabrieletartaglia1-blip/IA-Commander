/**
 * Cimitero: riprendere carte in mano, rimetterle in cima al grimorio o sul campo, esiliare o
 * rimescolare i cimiteri.
 *
 * `takeFromGraveyard` è l'unico modo di togliere una carta da un cimitero qui dentro: cerca la
 * carta nei cimiteri e non fa nulla se nel frattempo non c'è più.
 */
import { frontTypeLine } from '@iac/cards';
import { createTreasure, makeToken } from './tokens.ts';
import { alivePlayers, askChoice, bag, setLastZ22, bestFirst, cardMatches, castSpec16, cmcOf, enterBattlefield, isCreature, isLand, isType, log, opponents, permValue0, pickCards11, pickPerms11, sacrifice, shuffle16 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, PlayerState } from '../types.ts';
import { c9, data, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/** Toglie `o` dal cimitero in cui si trova (di solito quello del proprietario) e dice di chi era; undefined se non c'è. */
export function takeFromGraveyard(state: GameState, o: CardObject): PlayerState | undefined {
  for (const q of [state.players[o.owner], ...state.players]) {
    const i = q.graveyard.indexOf(o);
    if (i < 0) continue;
    q.graveyard.splice(i, 1);
    return q;
  }
  return undefined;
}

/** Le carte scelte (per id) tra quelle in un cimitero qualsiasi. */
function pickedCards(state: GameState, picks: number[], ids: number[]): CardObject[] {
  const out: CardObject[] = [];
  for (const id of picks.map((i) => ids[i])) {
    const o = state.players.flatMap((q) => q.graveyard).find((x) => x.id === id);
    if (o && !out.includes(o)) out.push(o);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Exile target player's graveyard$/.test(s)) return [c9('exileGraveyard', { target: 'player' })];
  // "You may put …" no: lo avvolge già la regola generale di "you may".
  if ((m = /^[Pp]ut target (artifact|enchantment|creature|instant or sorcery) card from your graveyard on top of your library$/.exec(s))) return [graveyardToTop.make({ what: m[1], anyGraveyard: false })];
  if (/^Put target card from a graveyard on top of its owner's library$/.test(s)) return [graveyardToTop.make({ what: 'card', anyGraveyard: true })];
  if (/^Put target creature card from a graveyard onto the battlefield under your control$/.test(s)) return [c9('reanimateAny')];
  if ((m = /^Return up to (two|three) target (land|creature) cards from your graveyard to your hand$/.exec(s))) return [graveyardToHandUpTo.make({ count: m[1] === 'two' ? 2 : 3, what: m[2] })];
  if (/^Return all land cards from your graveyard to the battlefield tapped$/.test(s)) return [c9('landsGraveToBattlefield')];
  if (/^Exile target card from a graveyard$/.test(s)) return [c9('exileGraveCard')];
  if (/^Mill three cards, then return a creature or planeswalker card from your graveyard to your hand$/.test(s)) return [{ kind: 'mill', n: 3 }, c9('graveToHandCP')];
  if (/^Exile all graveyards$/.test(s)) return [c9('exileAllGraves')];
  if ((m = /^Return all creature cards with power (\d+) or less from your graveyard to your hand$/.exec(s))) return [smallCreaturesToHand.make({ count: Number(m[1]) })];
  if (/^Target player shuffles their graveyard into their library$/.test(s)) return [c9('graveShuffle16', { target: 'player' })];
  if (/^Each player shuffles their graveyard into their library$/.test(s)) return [c9('graveShuffleAll16')];
  if (/^Exile target opponent's graveyard$/.test(s)) return [c9('exileGraveyard', { target: 'opponent' })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Effetti
// ---------------------------------------------------------------------------------------------

/** "Exile target player's / opponent's graveyard". */
defineEffect({
  id: 'exileGraveyard',
  resolve: ({ state, player, target }) => {
    if (target?.kind !== 'player') return true;
    const v = state.players[target.id];
    v.exile.push(...v.graveyard);
    v.graveyard = [];
    log(state, `${v.name} esilia il proprio cimitero.`, player);
    return true;
  },
});

/** "Exile all graveyards". */
defineEffect({
  id: 'exileAllGraves',
  resolve: ({ state, player }) => {
    for (const q of state.players) {
      q.exile.push(...q.graveyard);
      q.graveyard = [];
    }
    log(state, 'Tutti i cimiteri vengono esiliati.', player);
    return true;
  },
});

/** "Target player / Each player shuffles their graveyard into their library". */
for (const id of ['graveShuffle16', 'graveShuffleAll16']) {
  defineEffect({
    id,
    resolve: ({ state, player, target }) => {
      const who = id === 'graveShuffle16' ? (target?.kind === 'player' ? [state.players[target.id]] : []) : alivePlayers(state);
      for (const q of who) {
        q.library.push(...q.graveyard.splice(0));
        shuffle16(state, q.library);
        log(state, `${q.name} rimescola il cimitero nel grimorio.`, player);
      }
      return true;
    },
  });
}

/**
 * "Put target X card from your graveyard on top of your library" (n: 1 = da un cimitero
 * qualsiasi, in cima al grimorio del proprietario). È anche la scelta `graveToTop` di
 * graveToTop11 e graveTop18.
 */
export const graveyardToTop = defineTypedEffect<{ what: string; anyGraveyard: boolean }>({
  id: 'graveToTop',
  encode: (p) => ({ s: p.what, ...(p.anyGraveyard && { n: 1 }) }),
  decode: (e) => ({ what: e.s ?? 'card', anyGraveyard: !!e.n }),
  resolve: ({ state, player, source, p: { what, anyGraveyard } }) => {
    const p = state.players[player];
    const pool = anyGraveyard ? alivePlayers(state).flatMap((pl) => pl.graveyard) : p.graveyard;
    const cands = pool.filter((o) => cardMatches(o, what));
    if (!cands.length) return true;
    if (p.isHuman) {
      askChoice(state, player, source, anyGraveyard
        ? { kind: 'card', ids: cands.map((o) => o.id), zone: 'graveyard', dest: 'top', anyGrave: true }
        : { kind: 'card', ids: cands.map((o) => o.id), zone: 'graveyard', dest: 'top', optional: true },
      `${source.card.name}: scegli la carta da mettere in cima al grimorio${anyGraveyard ? ' del suo proprietario' : ''}.`);
      return true;
    }
    const best = [...cands].sort((a, b) => b.card.cmc - a.card.cmc)[0];
    (takeFromGraveyard(state, best) ?? state.players[best.owner]).library.unshift(best);
    log(state, `${p.name} mette ${best.card.name} in cima al grimorio.`, player);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    const p = state.players[player];
    const o = p.graveyard.find((x) => x.id === ids[picks[0]]);
    if (!o || !takeFromGraveyard(state, o)) return true;
    p.library.unshift(o);
    log(state, `${p.name} mette ${o.card.name} in cima al grimorio.`, player);
    return true;
  },
});

/** Wave 11: "… put target creature / instant or sorcery card from your graveyard on top of your library" (scelta). */
export const graveyardToTopChoice = defineTypedEffect<{ what: 'creature' | 'instant or sorcery' }>({
  id: 'graveToTop11',
  encode: (p) => ({ s: p.what }),
  decode: (e) => ({ what: e.s === 'creature' ? 'creature' : 'instant or sorcery' }),
  resolve: ({ state, player, source, p }) => {
    const cs = state.players[player].graveyard.filter((o) => (p.what === 'creature' ? isCreature(o) : isType(o, 'Instant') || isType(o, 'Sorcery')));
    if (cs.length) pickCards11(state, player, source, 'graveToTop', bestFirst(cs), 'quale carta metti in cima al grimorio?', 0, 1);
    return true;
  },
});

/** "Put target [X] card from your graveyard on top of your library" (obbligatorio). */
export const graveyardToTopForced = defineTypedEffect<{ spec?: string }>({
  id: 'graveTop18',
  encode: (p) => ({ s: JSON.stringify({ spec: p.spec ?? '' }) }),
  decode: (e) => data<{ spec?: string }>(e),
  resolve: ({ state, player, source, p: d }) => {
    const cs = state.players[player].graveyard.filter((o) => !d.spec || castSpec16(o, d.spec));
    if (cs.length) pickCards11(state, player, source, 'graveToTop', bestFirst(cs), 'quale carta metti in cima al grimorio?', 1, 1);
    return true;
  },
});

/** "Return up to two/three target land/creature cards from your graveyard to your hand". */
export const graveyardToHandUpTo = defineTypedEffect<{ count: number; what: string }>({
  id: 'graveToHandN',
  encode: (p) => ({ n: p.count, s: p.what }),
  decode: (e) => ({ count: e.n ?? 1, what: e.s ?? 'card' }),
  resolve: ({ state, player, source, p: { count, what } }) => {
    const p = state.players[player];
    const cands = p.graveyard.filter((o) => cardMatches(o, what));
    const n = Math.min(count, cands.length);
    if (!n) return true;
    if (p.isHuman) {
      askChoice(state, player, source, { kind: 'card', ids: cands.map((o) => o.id), zone: 'graveyard', dest: 'hand', optional: true, max: n }, `${source.card.name}: scegli fino a ${n} carte da riprendere in mano.`);
      return true;
    }
    const picks = [...cands].sort((a, b) => b.card.cmc - a.card.cmc).slice(0, n);
    for (const o of picks) {
      takeFromGraveyard(state, o);
      p.hand.push(o);
    }
    log(state, `${p.name} riprende in mano ${picks.map((o) => o.card.name).join(', ')}.`, player);
    return true;
  },
});

/** "… return a creature or planeswalker card from your graveyard to your hand". */
defineEffect({
  id: 'graveToHandCP',
  resolve: ({ state, player, source }) => {
    const p = state.players[player];
    const cs = p.graveyard.filter((o) => isCreature(o) || isType(o, 'Planeswalker'));
    if (!cs.length) return true;
    if (p.isHuman) {
      askChoice(state, player, source, { kind: 'card', ids: cs.map((o) => o.id), zone: 'graveyard', dest: 'hand' }, `${source.card.name}: scegli una creatura o un planeswalker da riprendere in mano.`);
      return true;
    }
    const o = [...cs].sort((a, b) => cmcOf(b) - cmcOf(a))[0];
    takeFromGraveyard(state, o);
    p.hand.push(o);
    log(state, `${p.name} riprende in mano ${o.card.name}.`, player);
    return true;
  },
});

/** "Return all creature cards with power N or less from your graveyard to your hand". */
export const smallCreaturesToHand = defineCountEffect({
  id: 'smallPowGraveHand15',
  fallback: 2,
  resolve: ({ state, player, p: { count } }) => {
    const p = state.players[player];
    const all = p.graveyard.filter((o) => isType(o, 'Creature') && Number(o.card.power ?? 0) <= count);
    for (const o of all) takeFromGraveyard(state, o);
    p.hand.push(...all);
    log(state, `${p.name} riprende in mano ${all.length} creature.`, player);
    return true;
  },
});

/** "Return all land cards from your graveyard to the battlefield tapped". */
defineEffect({
  id: 'landsGraveToBattlefield',
  resolve: ({ state, player }) => {
    const p = state.players[player];
    const ls = p.graveyard.filter(isLand);
    for (const o of ls) {
      takeFromGraveyard(state, o);
      enterBattlefield(state, o, player).tapped = true;
    }
    if (ls.length) log(state, `${p.name} rimette sul campo ${ls.length} terre dal cimitero.`, player);
    return true;
  },
});

/** "Put target creature card from a graveyard onto the battlefield under your control" (e perdi vita pari al suo valore di mana). */
defineEffect({
  id: 'reanimateAny',
  resolve: ({ state, player, source }) => {
    const p = state.players[player];
    const cands = alivePlayers(state).flatMap((pl) => pl.graveyard.filter((o) => /\bCreature\b/.test(frontTypeLine(o.card))));
    if (!cands.length) return true;
    if (p.isHuman) {
      askChoice(state, player, source, { kind: 'card', ids: cands.map((o) => o.id), zone: 'graveyard', dest: 'battlefield', anyGrave: true, control: player, thenDraw: -1 }, `${source.card.name}: scegli la creatura da mettere sul campo (perdi vita pari al suo valore di mana).`);
      return true;
    }
    // L'IA non sceglie una creatura che la ucciderebbe.
    const best = [...cands].filter((o) => cmcOf(o) < p.life).sort((a, b) => b.card.cmc - a.card.cmc)[0];
    if (!best) return true;
    takeFromGraveyard(state, best);
    enterBattlefield(state, best, player);
    p.life -= cmcOf(best);
    log(state, `${p.name} rianima ${best.card.name} e perde ${cmcOf(best)} punti vita.`, player);
    return true;
  },
});

/** "Exile target card from a graveyard". */
defineEffect({
  id: 'exileGraveCard',
  resolve: ({ state, player, source }) => {
    const p = state.players[player];
    const cands = alivePlayers(state).flatMap((pl) => pl.graveyard);
    if (!cands.length) return true;
    if (p.isHuman) {
      askChoice(state, player, source, { kind: 'card', ids: cands.map((o) => o.id), zone: 'graveyard', dest: 'discard', anyGrave: true, control: -1 }, `${source.card.name}: scegli la carta da esiliare da un cimitero.`);
      return true;
    }
    const pick = [...cands].filter((o) => o.owner !== player).sort((a, b) => b.card.cmc - a.card.cmc)[0] ?? cands[0];
    (takeFromGraveyard(state, pick) ?? state.players[pick.owner]).exile.push(pick);
    // "If it was a creature card, …" (Cling to Dust).
    setLastZ22(pick.id);
    log(state, `${pick.card.name} viene esiliata dal cimitero.`, player);
    return true;
  },
});

/** "Return [up to N] target X card(s) from your graveyard to your hand / the battlefield [tapped] / top of library" (m: 0 mano, 1 campo, 2 campo TAPpata, 3 cima del grimorio). */
/** Dove `grave16` riporta le carte: è il numero salvato in `m` (e dopo i due punti nella scelta). */
const GRAVE16_DEST = ['hand', 'battlefield', 'battlefieldTapped', 'top'] as const;

export const returnFromGraveyard = defineTypedEffect<{ count: number; what: string; to: (typeof GRAVE16_DEST)[number] }>({
  id: 'grave16',
  encode: (p) => ({ n: p.count, s: p.what, m: GRAVE16_DEST.indexOf(p.to) }),
  decode: (e) => ({ count: e.n ?? 1, what: String(e.s), to: GRAVE16_DEST[e.m ?? 0] }),
  resolve: ({ state, player, source, p: { count, what, to } }) => {
    const p = state.players[player];
    const cands = p.graveyard.filter((o) => o !== source && castSpec16(o, what) && (to === 'hand' || to === 'top' || !isType(o, 'Instant') && !isType(o, 'Sorcery')));
    if (!cands.length) return true;
    const dest = { hand: 'in mano', battlefield: 'sul campo', battlefieldTapped: 'sul campo TAPpata', top: 'in cima al grimorio' }[to];
    pickCards11(state, player, source, `grave16:${GRAVE16_DEST.indexOf(to)}`, [...cands].sort((a, b) => cmcOf(b) - cmcOf(a)), `quale carta riporti ${dest}?`, 1, count);
    return true;
  },
  pick: ({ state, player, choice, picks, ids }) => {
    const p = state.players[player];
    const dest = Number(choice.why.slice('grave16:'.length));
    for (const o of pickedCards(state, picks, ids)) {
      if (!p.graveyard.includes(o) || !takeFromGraveyard(state, o)) continue;
      if (dest === 0) {
        p.hand.push(o);
        log(state, `${p.name} riprende in mano ${o.card.name}.`, player);
      } else if (dest === 3) {
        p.library.unshift(o);
        log(state, `${p.name} mette ${o.card.name} in cima al grimorio.`, player);
      } else {
        const x = enterBattlefield(state, o, player);
        if (dest === 2) x.tapped = true;
      }
    }
    return true;
  },
});

/** "Exile / Put on the bottom … target card(s) from a / an opponent's / a single graveyard" (s = come:dove). */
export const graveyardHate = defineTypedEffect<{ count: number; how: 'exile' | 'bottom'; where: string }>({
  id: 'graveHate16',
  encode: (p) => ({ n: p.count, s: `${p.how}:${p.where}` }),
  decode: (e) => {
    const [how, where] = String(e.s).split(':');
    return { count: e.n ?? 1, how: how === 'exile' ? 'exile' : 'bottom', where };
  },
  resolve: ({ state, player, source, p: { count, how, where } }) => {
    const owners = where === 'your' ? [state.players[player]] : where === "an opponent's" ? opponents(state, player) : alivePlayers(state);
    const cands = owners.flatMap((q) => q.graveyard);
    if (!cands.length) return true;
    const ai = [...cands.keys()].filter((i) => cands[i].owner !== player).slice(0, count);
    pickCards11(state, player, source, `graveHate16:${how}:${where}`, cands, `quali carte ${how === 'exile' ? 'esili' : 'metti in fondo al grimorio'}?`, 1, count, ai.length ? ai : [0]);
    return true;
  },
  pick: ({ state, player, choice, picks, ids }) => {
    const [, how, where] = choice.why.split(':');
    let firstOwner: PlayerId | undefined;
    for (const o of pickedCards(state, picks, ids)) {
      const holder = state.players.find((y) => y.graveyard.includes(o))!;
      if ((where === 'a single' || where === "target player's") && firstOwner !== undefined && holder.id !== firstOwner) continue;
      const q = takeFromGraveyard(state, o);
      if (!q) continue;
      firstOwner ??= q.id;
      if (how === 'exile') q.exile.push(o);
      else q.library.push(o);
      log(state, `${o.card.name} ${how === 'exile' ? 'viene esiliata dal cimitero' : 'finisce in fondo al grimorio'}.`, player);
    }
    return true;
  },
});

/** "Exile [up to] N target [X] cards from graveyards / an opponent's graveyard / a single graveyard". */
export const exileFromGraveyards = defineTypedEffect<{ n: number; upTo: boolean; spec: string; w: 'opp' | 'target' | 'any'; single: boolean }>({
  id: 'exGrave18',
  encode: (p) => ({ s: JSON.stringify(p) }),
  decode: (e) => data(e),
  resolve: ({ state, player, source, p: d }) => {
    const graves = d.w === 'opp' ? opponents(state, player) : alivePlayers(state);
    const cs = graves.flatMap((q) => q.graveyard).filter((o) => !d.spec || castSpec16(o, d.spec));
    if (!cs.length) return true;
    const order = [...cs].sort((a, b) => (a.owner === player ? 1 : 0) - (b.owner === player ? 1 : 0) || cmcOf(b) - cmcOf(a));
    bag(source).exg18 = d.single ? 1 : 0;
    pickCards11(state, player, source, 'exGrave18', order, `quali carte esili dai cimiteri?${d.single ? ' (tutte dallo stesso cimitero)' : ''}`, d.upTo ? 0 : Math.min(d.n, order.length), d.n);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    let owner: PlayerId | undefined;
    for (const o of pickedCards(state, picks, ids)) {
      const holder = state.players.find((y) => y.graveyard.includes(o))!;
      if (src.x11?.exg18) {
        if (owner === undefined) owner = holder.id;
        else if (owner !== holder.id) continue;
      }
      const q = takeFromGraveyard(state, o);
      if (!q) continue;
      q.exile.push(o);
      log(state, `${o.card.name} viene esiliata dal cimitero di ${q.name}.`, player);
    }
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Ondata 24: "Whenever you discard a card, you may exile that card from your graveyard" (Containment Construct, Currency Converter, Moonstone)
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  if (/^Exile that card from your graveyard$/.test(s)) return [c9('exDisc24')];
  if (/^Put a card exiled with ~ into its owner's graveyard\. If it's a land card, create a Treasure token\. If it's a nonland card, create a 2\/2 black Rogue creature token$/.test(s)) return [c9('exwGy24')];
  return undefined;
});

/** Esilia dal cimitero la carta che ha innescato l'abilità (quella scartata) e la ricorda come "esiliata con ~". */
defineEffect({
  id: 'exDisc24',
  resolve: ({ state, source, item }) => {
    const id = item?.subject;
    if (id === undefined) return true;
    for (const q of state.players) {
      const o = q.graveyard.find((x) => x.id === id);
      if (!o) continue;
      q.graveyard.splice(q.graveyard.indexOf(o), 1);
      state.players[o.owner].exile.push(o);
      const b = bag(source);
      b.exw24 = [String(b.exw24 ?? ''), String(o.id)].filter(Boolean).join(',');
      setLastZ22(o.id);
      log(state, `${o.card.name} viene esiliata dal cimitero.`);
      return true;
    }
    setLastZ22(undefined);
    return true;
  },
});

/** Una carta esiliata con ~ va nel cimitero del proprietario: terra = Tesoro, altrimenti Furfante 2/2 nero. */
defineEffect({
  id: 'exwGy24',
  resolve: ({ state, player, source }) => {
    const ids = new Set(String(source.x11?.exw24 ?? '').split(',').filter(Boolean).map(Number));
    const cs = state.players.flatMap((q) => q.exile.filter((o) => ids.has(o.id)));
    if (!cs.length) return true;
    pickCards11(state, player, source, 'exwGy24', bestFirst(cs.filter((o) => !isLand(o))).concat(cs.filter((o) => isLand(o))), 'quale carta esiliata metti nel cimitero?', 1, 1);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src || !picks.length) return true;
    const id = ids[picks[0]];
    for (const q of state.players) {
      const o = q.exile.find((x) => x.id === id);
      if (!o) continue;
      q.exile.splice(q.exile.indexOf(o), 1);
      state.players[o.owner].graveyard.push(o);
      bag(src).exw24 = String(src.x11?.exw24 ?? '').split(',').filter((x) => x && Number(x) !== id).join(',');
      log(state, `${o.card.name} va nel cimitero.`, player);
      if (isLand(o)) createTreasure(state, player);
      else makeToken(state, player, 'Rogue', 2, 2, ['B']);
    }
    return true;
  },
});

/**
 * Ondata 26: "Choose target artifact card in your graveyard. You may sacrifice an artifact. If you do, return the chosen card
 * to the battlefield" (Daretti, Rocketeer Engineer). Prima la carta, poi (facoltativo) l'artefatto da sacrificare.
 */
defineEffect({
  id: 'daretti26',
  resolve: ({ state, player, source }) => {
    const cs = bestFirst(state.players[player].graveyard.filter((o) => isType(o, 'Artifact')));
    if (!cs.length) return true;
    pickCards11(state, player, source, 'daretti26', cs, `${source.card.name}: scegli una carta artefatto nel tuo cimitero.`, 1, 1, [0]);
    return true;
  },
  pick: ({ state, player, choice, picks, ids, src }) => {
    if (!src) return true;
    if (choice.why === 'daretti26') {
      const o = state.players[player].graveyard.find((x) => x.id === ids[picks[0]]);
      if (!o) return true;
      bag(src).daretti26 = o.id;
      const arts = state.battlefield.filter((x) => x.controller === player && isType(x.obj, 'Artifact'));
      if (!arts.length) return true;
      // L'IA sacrifica l'artefatto che vale meno, solo se vale meno della carta scelta.
      const worst = [...arts].sort((a, b) => permValue0(a) - permValue0(b))[0];
      const ai = cmcOf(worst.obj) < cmcOf(o) || worst.obj.token ? [arts.indexOf(worst)] : [];
      pickPerms11(state, player, src, 'daretti26:sac', arts, `${src.card.name}: sacrifichi un artefatto per rimettere ${o.card.name} sul campo?`, 0, 1, ai);
      return true;
    }
    const sac: Permanent | undefined = picks.length ? state.battlefield.find((x) => x.obj.id === ids[picks[0]] && x.controller === player) : undefined;
    const id = bag(src).daretti26 as number | undefined;
    delete bag(src).daretti26;
    if (!sac) return true;
    sacrifice(state, sac);
    const o = state.players[player].graveyard.find((x) => x.id === id);
    if (o && takeFromGraveyard(state, o)) {
      enterBattlefield(state, o, player);
      log(state, `${state.players[player].name} rimette sul campo ${o.card.name}.`, player);
    }
    return true;
  },
});

defineSentence((s) => {
  if (/^(?:Then )?[Rr]eturn a creature card with lesser mana value than the creature that died from your graveyard to your hand$/.test(s)) return [c9('oasis26')];
  return undefined;
});

/** Ondata 26: "return a creature card with lesser mana value than the creature that died from your graveyard to your hand" (Death's Oasis). */
defineEffect({
  id: 'oasis26',
  resolve: ({ state, player, source, item }) => {
    const id = item?.subject;
    const died = id === undefined ? undefined : state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand, ...q.library]).find((o) => o.id === id);
    if (!died) return true;
    const cs = bestFirst(state.players[player].graveyard.filter((o) => isCreature(o) && cmcOf(o) < cmcOf(died)));
    if (!cs.length) return true;
    pickCards11(state, player, source, 'oasis26', cs, `${source.card.name}: quale creatura riprendi in mano?`, 1, 1, [0]);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    const p = state.players[player];
    const o = p.graveyard.find((x) => x.id === ids[picks[0]]);
    if (o && takeFromGraveyard(state, o)) {
      p.hand.push(o);
      log(state, `${p.name} riprende in mano ${o.card.name}.`, player);
    }
    return true;
  },
});

/** Ondata 26: "When this creature dies, exile it" dato da Rivaz: dal cimitero all'esilio. */
defineEffect({
  id: 'exSelfGy26',
  resolve: ({ state, source }) => {
    const q = state.players[source.owner];
    if (!q.graveyard.includes(source) || !takeFromGraveyard(state, source)) return true;
    q.exile.push(source);
    log(state, `${source.card.name} viene esiliata.`, source.owner);
    return true;
  },
});

/**
 * Ondata 26: "When ~ dies, exile it. When you do, return up to X target cards from your graveyard to your hand,
 * where X is the number of opponents who have three or more poison counters" (Glissa's Retriever).
 */
defineEffect({
  id: 'glissaRet26',
  resolve: ({ state, player, source }) => {
    const q = state.players[source.owner];
    if (!q.graveyard.includes(source) || !takeFromGraveyard(state, source)) return true;
    q.exile.push(source);
    log(state, `${source.card.name} viene esiliata.`, player);
    const k = opponents(state, player).filter((o) => !o.lost && o.poison >= 3).length;
    const cs = bestFirst(state.players[player].graveyard);
    if (!k || !cs.length) return true;
    pickCards11(state, player, source, 'glissaRet26', cs, `${source.card.name}: riprendi in mano fino a ${k} ${k === 1 ? 'carta' : 'carte'} dal cimitero.`, 0, k, [...Array(Math.min(k, cs.length)).keys()]);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    const p = state.players[player];
    for (const id of picks.map((i) => ids[i])) {
      const o = p.graveyard.find((x) => x.id === id);
      if (o && takeFromGraveyard(state, o)) p.hand.push(o);
    }
    if (picks.length) log(state, `${p.name} riprende in mano ${picks.length} ${picks.length === 1 ? 'carta' : 'carte'}.`, player);
    return true;
  },
});
