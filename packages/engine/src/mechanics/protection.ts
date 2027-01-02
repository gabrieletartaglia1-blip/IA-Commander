/**
 * Protezione data da un effetto fino a fine turno: da un colore (scelto o scritto), da
 * incolore, dagli artefatti, da tutto (fino al tuo prossimo turno).
 *
 * Due forme, come prima: `tempBonus.prot10` (lista di colori, sparisce con i bonus di fine
 * turno) e `bag(obj).prot17` (un colore, "A" artefatti, "C" incolore, "WUBRG" ogni colore).
 * Le regole che la leggono (bersagli, danni, blocchi) restano in game.ts.
 */
import { COLORS, type Color } from '@iac/cards';
import type { PermanentFilter } from '../abilities.ts';
import { filterSpec, parseEffectSentence, single16 } from '../abilities.ts';
import { addTemp, askOpt10, bag, colorsOf, creaturesOf, findPerm, host16, log, nm, specMatches, st11 } from '../game.ts';
import type { GameState, Permanent, PlayerId } from '../types.ts';
import { c9, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

const WUBRG: Color[] = ['W', 'U', 'B', 'R', 'G'];
const NAMES = ['Bianco', 'Blu', 'Nero', 'Rosso', 'Verde'];
const NAMES_LC = ['bianco', 'blu', 'nero', 'rosso', 'verde'];

/** Il colore (indice in WUBRG) più presente fra i permanenti di chi non è `who`: la scelta dell'IA. */
function threatColor(state: GameState, who: PlayerId): number {
  const freq = WUBRG.map((c) => state.battlefield.filter((y) => y.controller !== who && colorsOf(y.obj).includes(c)).length);
  return freq.indexOf(Math.max(...freq));
}

/** Protezione da `what` (colore, "A", "C" o "WUBRG") fino a fine turno. */
export function protectUntilEot(x: Permanent, what: string) {
  bag(x.obj).prot17 = what;
}

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Creatures you control gain lifelink, indestructible, and protection from each color until end of turn$/.test(s)) return [c9('akromaProt')];
  if ((m = /^(~|Target creature(?: you control)?|Enchanted creature|Equipped creature) gains protection from the color of your choice until end of turn$/.exec(s))) {
    return [protectionOfChoice.make({ on: m[1] === '~' ? 'self' : /^Target/.test(m[1]) ? 'target' : 'host', ...(/^Target/.test(m[1]) && { what: (m[1].includes('you control') ? 'creature you control' : 'creature') as PermanentFilter }) })];
  }
  // Feat of Resistance: la protezione va alla stessa creatura, non a un secondo bersaglio.
  if ((m = /^(Put (?:a|two|three) \+1\/\+1 counters? on target creature(?: you control)?)\. It gains protection from the color of your choice until end of turn$/.exec(s))) {
    const first = parseEffectSentence(m[1]);
    if (first) return [...first, c9('sameT22', { inner: [protectionOfChoice.make({ on: 'target', what: 'creature' })] })];
  }
  // La forma con un colore scritto o "of your choice" su altri bersagli (protC22) resta in abilities.ts:
  // per "Target Merfolk you control …" una regola generica arriva prima a protChoice17.
  if ((m = /^Choose a color\. (.+?) gains? protection from the chosen color until end of turn$/.exec(s))) {
    const sp = single16(m[1].replace(/^All /, '').replace(/^./, (c) => c.toLowerCase()));
    if (sp) return [protectGroup.make({ what: sp })];
  }
  return undefined;
});

/** Akroma's Will (modo): legame vitale, indistruttibile e protezione da ogni colore alle tue creature. */
defineEffect({
  id: 'akromaProt',
  resolve: ({ state, player }) => {
    for (const c of creaturesOf(state, player)) {
      addTemp(c, 0, 0, ['lifelink', 'indestructible']);
      c.tempBonus = { ...c.tempBonus!, prot10: [...COLORS] };
    }
    log(state, `Le creature di ${state.players[player].name} ottengono legame vitale, indistruttibile e protezione da tutti i colori.`, player);
    return true;
  },
});

/** "~ / Target creature / Enchanted creature gains protection from the color of your choice". */
export const protectionOfChoice = defineTypedEffect<{ on: 'self' | 'target' | 'host'; what?: PermanentFilter }>({
  id: 'protChoice17',
  encode: (p) => ({ s: p.on === 'host' ? 'att' : p.on, ...(p.what && { target: p.what }) }),
  decode: (e) => ({ on: e.s === 'self' ? 'self' : e.s === 'att' ? 'host' : 'target', what: e.target as PermanentFilter | undefined }),
  resolve: ({ state, player, source, p, target }) => {
    const x = p.on === 'self' ? findPerm(state, source.id) : p.on === 'host' ? host16(state, source) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x) return true;
    askOpt10(state, player, source, { why: 'protChoice17', options: NAMES, min: 1, max: 1, ai: [threatColor(state, x.controller)], ids: [x.obj.id] }, `protezione da quale colore per ${nm(state, x.obj)}?`);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    const x = findPerm(state, ids[0]);
    const col = WUBRG[picks[0] ?? 0];
    if (x && col) {
      protectUntilEot(x, col);
      log(state, `${nm(state, x.obj)} ha protezione dal ${NAMES_LC[picks[0] ?? 0]} fino a fine turno.`, player);
    }
    return true;
  },
});

/** "Choose a color. <gruppo> gain protection from the chosen color until end of turn". */
export const protectGroup = defineTypedEffect<{ what: string }>({
  id: 'protAll21',
  encode: (p) => ({ s: p.what }),
  decode: (e) => ({ what: String(e.s) }),
  resolve: ({ state, player, source, p }) => {
    const sp = filterSpec(p.what);
    const xs = state.battlefield.filter((x) => specMatches(x, sp, player, source));
    if (!xs.length) return true;
    askOpt10(state, player, source, { why: 'protAll21', options: NAMES, min: 1, max: 1, ai: [threatColor(state, player)], ids: xs.map((x) => x.obj.id) }, 'protezione da quale colore?');
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    const col = WUBRG[picks[0] ?? 0];
    for (const id of ids) {
      const x = findPerm(state, id);
      if (x) protectUntilEot(x, col);
    }
    log(state, `${ids.length} permanenti hanno protezione dal ${NAMES_LC[picks[0] ?? 0]} fino a fine turno.`, player);
    return true;
  },
});

/** Protezione scritta (s: colore/A/C/WUBRG) o a scelta (s: "ch-", "chC", "chA"); m: 0 ~, 1 bersaglio, 2 ospite; n: 1 sceglie il controllore. */
defineTypedEffect<{ on: 'self' | 'target' | 'host'; from: string; controllerChooses: boolean }>({
  id: 'protC22',
  // La frase resta in abilities.ts: qui solo la lettura dei campi (s: colore, "A", "C", "WUBRG" o "ch…" = a scelta).
  encode: (p) => ({ m: p.on === 'self' ? 0 : p.on === 'target' ? 1 : 2, s: p.from, ...(p.controllerChooses && { n: 1 }) }),
  decode: (e) => ({ on: e.m === 0 ? 'self' : e.m === 2 ? 'host' : 'target', from: String(e.s ?? ''), controllerChooses: e.n === 1 }),
  resolve: ({ state, player, source, p, target }) => {
    const x = p.on === 'self' ? findPerm(state, source.id) : p.on === 'host' ? host16(state, source) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x) return true;
    const sp = p.from;
    if (!sp.startsWith('ch')) {
      protectUntilEot(x, sp);
      log(state, `${nm(state, x.obj)} ha protezione fino a fine turno.`, player);
      return true;
    }
    const extra = sp.slice(2);
    const opts = [...NAMES, ...(extra === 'C' ? ['Incolore'] : extra === 'A' ? ['Artefatti'] : [])];
    const who = p.controllerChooses ? x.controller : player;
    askOpt10(state, who, source, { why: 'protC22', options: opts, min: 1, max: 1, ai: [threatColor(state, x.controller)], ids: [x.obj.id] }, `protezione da cosa per ${nm(state, x.obj)}?`);
    return true;
  },
  pick: ({ state, player, choice, picks, ids }) => {
    const x = findPerm(state, ids[0]);
    const col = [...WUBRG, choice.options[5] === 'Incolore' ? 'C' : 'A'][picks[0] ?? 0];
    if (x && col) {
      protectUntilEot(x, col);
      log(state, `${nm(state, x.obj)} ha protezione (${choice.options[picks[0] ?? 0]}) fino a fine turno.`, player);
    }
    return true;
  },
});

/** Protezione da tutto fino al tuo prossimo turno (Teferi's Protection e simili). */
defineEffect({
  id: 'protAll11',
  resolve: ({ state, player }) => {
    (st11(state).protAll ??= {})[player] = state.turn;
    log(state, `${state.players[player].name} ha protezione da tutto fino al suo prossimo turno.`, player);
    return true;
  },
});
