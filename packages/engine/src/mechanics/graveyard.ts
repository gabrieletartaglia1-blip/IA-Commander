/**
 * Cimitero: riprendere carte in mano, rimetterle in cima al grimorio o sul campo, esiliare o
 * rimescolare i cimiteri.
 *
 * `takeFromGraveyard` è l'unico modo di togliere una carta da un cimitero qui dentro: cerca la
 * carta nei cimiteri e non fa nulla se nel frattempo non c'è più.
 */
import { frontTypeLine } from '@iac/cards';
import { alivePlayers, askChoice, bag, bestFirst, cardMatches, castSpec16, cmcOf, enterBattlefield, isCreature, isLand, isType, log, opponents, pickCards11, shuffle16 } from '../game.ts';
import type { CardObject, GameState, PlayerId, PlayerState } from '../types.ts';
import { c9, data, defineEffect, defineSentence } from './registry.ts';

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
  if ((m = /^[Pp]ut target (artifact|enchantment|creature|instant or sorcery) card from your graveyard on top of your library$/.exec(s))) return [c9('graveToTop', { s: m[1] })];
  if (/^Put target card from a graveyard on top of its owner's library$/.test(s)) return [c9('graveToTop', { s: 'card', n: 1 })];
  if (/^Put target creature card from a graveyard onto the battlefield under your control$/.test(s)) return [c9('reanimateAny')];
  if ((m = /^Return up to (two|three) target (land|creature) cards from your graveyard to your hand$/.exec(s))) return [c9('graveToHandN', { n: m[1] === 'two' ? 2 : 3, s: m[2] })];
  if (/^Return all land cards from your graveyard to the battlefield tapped$/.test(s)) return [c9('landsGraveToBattlefield')];
  if (/^Exile target card from a graveyard$/.test(s)) return [c9('exileGraveCard')];
  if (/^Mill three cards, then return a creature or planeswalker card from your graveyard to your hand$/.test(s)) return [{ kind: 'mill', n: 3 }, c9('graveToHandCP')];
  if (/^Exile all graveyards$/.test(s)) return [c9('exileAllGraves')];
  if ((m = /^Return all creature cards with power (\d+) or less from your graveyard to your hand$/.exec(s))) return [c9('smallPowGraveHand15', { n: Number(m[1]) })];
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
defineEffect<{ s?: string; n?: number }>({
  id: 'graveToTop',
  resolve: ({ state, player, source, e }) => {
    const p = state.players[player];
    const pool = e.n ? alivePlayers(state).flatMap((pl) => pl.graveyard) : p.graveyard;
    const cands = pool.filter((o) => cardMatches(o, e.s ?? 'card'));
    if (!cands.length) return true;
    if (p.isHuman) {
      askChoice(state, player, source, e.n
        ? { kind: 'card', ids: cands.map((o) => o.id), zone: 'graveyard', dest: 'top', anyGrave: true }
        : { kind: 'card', ids: cands.map((o) => o.id), zone: 'graveyard', dest: 'top', optional: true },
      `${source.card.name}: scegli la carta da mettere in cima al grimorio${e.n ? ' del suo proprietario' : ''}.`);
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
defineEffect<{ s?: string }>({
  id: 'graveToTop11',
  resolve: ({ state, player, source, e }) => {
    const cs = state.players[player].graveyard.filter((o) => (e.s === 'creature' ? isCreature(o) : isType(o, 'Instant') || isType(o, 'Sorcery')));
    if (cs.length) pickCards11(state, player, source, 'graveToTop', bestFirst(cs), 'quale carta metti in cima al grimorio?', 0, 1);
    return true;
  },
});

/** "Put target [X] card from your graveyard on top of your library" (obbligatorio). */
defineEffect<{ s: string }>({
  id: 'graveTop18',
  resolve: ({ state, player, source, e }) => {
    const d = data<{ spec?: string }>(e);
    const cs = state.players[player].graveyard.filter((o) => !d.spec || castSpec16(o, d.spec));
    if (cs.length) pickCards11(state, player, source, 'graveToTop', bestFirst(cs), 'quale carta metti in cima al grimorio?', 1, 1);
    return true;
  },
});

/** "Return up to two/three target land/creature cards from your graveyard to your hand". */
defineEffect<{ n?: number; s?: string }>({
  id: 'graveToHandN',
  resolve: ({ state, player, source, e }) => {
    const p = state.players[player];
    const cands = p.graveyard.filter((o) => cardMatches(o, e.s ?? 'card'));
    const n = Math.min(e.n ?? 1, cands.length);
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
defineEffect<{ n?: number }>({
  id: 'smallPowGraveHand15',
  resolve: ({ state, player, e }) => {
    const p = state.players[player];
    const all = p.graveyard.filter((o) => isType(o, 'Creature') && Number(o.card.power ?? 0) <= (e.n ?? 2));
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
    log(state, `${pick.card.name} viene esiliata dal cimitero.`, player);
    return true;
  },
});

/** "Return [up to N] target X card(s) from your graveyard to your hand / the battlefield [tapped] / top of library" (m: 0 mano, 1 campo, 2 campo TAPpata, 3 cima del grimorio). */
defineEffect<{ n?: number; m?: number; s: string }>({
  id: 'grave16',
  resolve: ({ state, player, source, e }) => {
    const p = state.players[player];
    const cands = p.graveyard.filter((o) => o !== source && castSpec16(o, String(e.s)) && (e.m === 0 || e.m === 3 || !isType(o, 'Instant') && !isType(o, 'Sorcery')));
    if (!cands.length) return true;
    const dest = ['in mano', 'sul campo', 'sul campo TAPpata', 'in cima al grimorio'][e.m ?? 0];
    pickCards11(state, player, source, `grave16:${e.m ?? 0}`, [...cands].sort((a, b) => cmcOf(b) - cmcOf(a)), `quale carta riporti ${dest}?`, 1, e.n ?? 1);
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
defineEffect<{ n?: number; s: string }>({
  id: 'graveHate16',
  resolve: ({ state, player, source, e }) => {
    const [how, where] = String(e.s).split(':');
    const owners = where === 'your' ? [state.players[player]] : where === "an opponent's" ? opponents(state, player) : alivePlayers(state);
    const cands = owners.flatMap((q) => q.graveyard);
    if (!cands.length) return true;
    const ai = [...cands.keys()].filter((i) => cands[i].owner !== player).slice(0, e.n ?? 1);
    pickCards11(state, player, source, `graveHate16:${how}:${where}`, cands, `quali carte ${how === 'exile' ? 'esili' : 'metti in fondo al grimorio'}?`, 1, e.n ?? 1, ai.length ? ai : [0]);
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
defineEffect<{ s: string }>({
  id: 'exGrave18',
  resolve: ({ state, player, source, e }) => {
    const d = data<{ n: number; upTo: boolean; spec: string; w: string; single: boolean }>(e);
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
