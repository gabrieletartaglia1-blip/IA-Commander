/**
 * TAPpare e STAPpare permanenti con un effetto (non come costo).
 *
 * `untapWhere` STAPpa i permanenti di un giocatore che rispettano una condizione.
 */
import type { Effect, Keyword } from '../abilities.ts';
import {
  addTemp,
  askOpt10,
  bag,
  castSpec16,
  findPerm,
  hasKw,
  host16,
  isCreature,
  isLand,
  itPerm16,
  log,
  nm,
  permValue0,
  pickPerms11,
  resolveEffects,
  st11,
  tPerm10,
} from '../game.ts';
import type { GameState, Permanent, PlayerId } from '../types.ts';
import { c9, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/** STAPpa i permanenti di `player` che rispettano `pred`. */
export function untapWhere(state: GameState, player: PlayerId, pred: (x: Permanent) => boolean) {
  for (const x of state.battlefield) if (x.controller === player && pred(x)) x.tapped = false;
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Untap all nonland permanents you control$/.test(s)) return [untapAllYours.make({ what: 'nonland' })];
  if (/^Untap all creatures you control$/.test(s)) return [untapAllYours.make({ what: 'creature' })];
  if (/^Untap all lands you control$/.test(s)) return [untapAllYours.make({ what: 'land' })];
  if (/^Untap enchanted creature$/.test(s)) return [c9('untapAtt16')];
  if (/^Tap that creature and it doesn't untap during its controller's next untap step$/.test(s)) return [c9('tapIt18'), c9('freezeSame16')];
  if ((m = /^Tap all (lands|creatures|permanents|artifacts|nonland permanents) target (player|opponent) controls$/.exec(s))) return [tapAllOfTarget.make({ what: m[1].replace(/s$/, ''), whose: m[2] as 'player' })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// STAPpare
// ---------------------------------------------------------------------------------------------

/** "Untap ~" / "Tap ~" (la fonte). La frase "Untap ~" resta in abilities.ts: qui la leggerebbe prima
 * anche il parser generico degli inneschi, cambiando il testo di carte come Tiger-Seal. */
for (const [id, tapped] of [['untapSelf', false], ['untapSelf17', false], ['tapSelf17', true], ['tapSelf22', true]] as const) {
  defineEffect({
    id,
    resolve: ({ state, source }) => {
      const x = findPerm(state, source.id);
      if (x) x.tapped = tapped;
      return true;
    },
  });
}

/** "Untap all creatures / lands / nonland permanents you control". */
export const untapAllYours = defineTypedEffect<{ what: 'nonland' | 'land' | 'creature' }>({
  id: 'untapAll',
  encode: (p) => ({ s: p.what }),
  decode: (e) => ({ what: e.s === 'nonland' || e.s === 'land' ? e.s : 'creature' }),
  resolve: ({ state, player, p: { what } }) => {
    untapWhere(state, player, (x) => (what === 'nonland' ? !isLand(x.obj) : what === 'land' ? isLand(x.obj) : isCreature(x.obj)));
    log(state, `${state.players[player].name} STAPpa ${what === 'nonland' ? 'i suoi permanenti non terra' : what === 'land' ? 'le sue terre' : 'le sue creature'}.`, player);
    return true;
  },
});

defineEffect({
  id: 'untapAllLands11',
  resolve: ({ state, player }) => {
    untapWhere(state, player, (x) => isLand(x.obj));
    log(state, `${state.players[player].name} STAPpa tutte le sue terre.`, player);
    return true;
  },
});

defineEffect({
  id: 'untapAllCreatures11',
  resolve: ({ state, player }) => {
    untapWhere(state, player, (x) => isCreature(x.obj));
    return true;
  },
});

/** STAPpa le tue creature che hanno attaccato in questo turno. */
defineEffect({
  id: 'untapAtk21',
  resolve: ({ state, player }) => {
    const ids = new Set((state.attacks ?? []).map((a) => a.attacker));
    const k = (st11(state).atkTurn21 ?? []) as number[];
    untapWhere(state, player, (x) => ids.has(x.obj.id) || k.includes(x.obj.id));
    return true;
  },
});

/** "Untap enchanted creature". */
defineEffect({
  id: 'untapAtt16',
  resolve: ({ state, source }) => {
    const x = host16(state, source);
    if (x) x.tapped = false;
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// TAPpare
// ---------------------------------------------------------------------------------------------

/** "Tap that creature" (quella dell'innesco, non la fonte). */
defineEffect({
  id: 'tapIt18',
  resolve: ({ state, source, item }) => {
    const x = itPerm16(state, source, item);
    if (x && x.obj.id !== source.id) x.tapped = true;
    return true;
  },
});

/** "Tap enchanted permanent" (la frase resta in abilities.ts: "Tap enchanted creature" la legge prima tapEnchanted). */
defineEffect({
  id: 'tapEnch21',
  resolve: ({ state, player, source }) => {
    const a = findPerm(state, source.id);
    const x = a?.attachedTo !== undefined ? findPerm(state, a.attachedTo) : undefined;
    if (x && !x.tapped) {
      x.tapped = true;
      log(state, `${nm(state, x.obj)} viene TAPpato.`, player);
    }
    return true;
  },
});

/** "Tap target creature. It doesn't untap during its controller's next untap step". */
defineEffect({
  id: 'tapFreeze14',
  resolve: ({ state, player, target }) => {
    const x = tPerm10(state, target);
    if (x) {
      x.tapped = true;
      bag(x).noUntap14 = true;
      log(state, `${nm(state, x.obj)} viene TAPpata e non si STAPpa al prossimo STAP.`, player);
    }
    return true;
  },
});

/** "Tap all <tipo> target player controls". */
export const tapAllOfTarget = defineTypedEffect<{ what: string; whose: 'player' | 'opponent' }>({
  id: 'tapAllT22',
  encode: (p) => ({ s: p.what, target: p.whose }),
  decode: (e) => ({ what: String(e.s), whose: e.target === 'opponent' ? 'opponent' : 'player' }),
  resolve: ({ state, player, p, target }) => {
    if (target?.kind !== 'player') return true;
    for (const x of state.battlefield) if (x.controller === target.id && castSpec16(x.obj, p.what)) x.tapped = true;
    log(state, `${state.players[player].name} TAPpa i permanenti di ${state.players[target.id].name}.`, player);
    return true;
  },
});

/** "Tap up to N target creatures" (prima quelle degli avversari). */
export const tapUpTo = defineCountEffect({
  id: 'tapUpTo12',
  fallback: 1,
  resolve: ({ state, player, source, p: { count } }) => {
    const cs = state.battlefield.filter((x) => isCreature(x.obj) && !x.tapped && !hasKw(x.obj, 'shroud') && !(hasKw(x.obj, 'hexproof') && x.controller !== player));
    if (cs.length) pickPerms11(state, player, source, 'tapUpTo12', [...cs].sort((a, b) => Number(a.controller === player) - Number(b.controller === player) || permValue0(b) - permValue0(a)), `quali creature (fino a ${count}) TAPpi?`, 0, Math.min(count, cs.length), [...Array(Math.min(count, cs.filter((c) => c.controller !== player).length)).keys()]);
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    for (const id of new Set(picks.map((i) => ids[i]))) {
      const x = findPerm(state, id ?? -1);
      if (x) {
        x.tapped = true;
        log(state, `${nm(state, x.obj)} viene TAPpata.`, player);
      }
    }
    return true;
  },
});

/** "Tap or untap target …": l'umano sceglie; l'IA TAPpa quelli degli altri e STAPpa i suoi. */
defineEffect({
  id: 'tapUntap16',
  resolve: ({ state, player, source, target }) => {
    const x = tPerm10(state, target);
    if (!x) return true;
    if (state.players[player].isHuman) askOpt10(state, player, source, { why: 'tapUntap16', options: ['TAPpa', 'STAPpa'], min: 1, max: 1, ai: [0], ids: [x.obj.id] }, `TAPpi o STAPpi ${nm(state, x.obj)}?`);
    else x.tapped = x.controller !== player;
    return true;
  },
  pick: ({ state, picks, ids }) => {
    const x = findPerm(state, ids[0] ?? -1);
    if (x) x.tapped = picks[0] === 0;
    return true;
  },
});

/** "Tap any number of untapped <tipo> you control": poi gli effetti interni (contano quanti ne hai TAPpati). */
defineEffect({
  id: 'tapAny22',
  resolve: ({ state, player, source, e }) => {
    const cands = state.battlefield.filter((x) => x.controller === player && !x.tapped && castSpec16(x.obj, String(e.s)));
    bag(source).tapped22 = 0;
    if (!cands.length) {
      resolveEffects(state, player, source, e.inner ?? [], []);
      return true;
    }
    (bag(source) as Record<string, unknown>).tapIn22 = e.inner ?? [];
    const ai = cands.map((_, i) => i).filter((i) => !state.attacks.some((a) => a.attacker === cands[i].obj.id) || hasKw(cands[i].obj, 'vigilance'));
    pickPerms11(state, player, source, 'tapAny22', cands, 'quali permanenti TAPpi?', 0, cands.length, ai);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    let k = 0;
    for (const i of picks) {
      const x = findPerm(state, ids[i]);
      if (x && !x.tapped) {
        x.tapped = true;
        k++;
      }
    }
    bag(src).tapped22 = k;
    log(state, `${state.players[player].name} TAPpa ${k} permanenti.`, player);
    resolveEffects(state, player, src, ((bag(src) as Record<string, unknown>).tapIn22 ?? []) as Effect[], []);
    return true;
  },
});

/** "Target creature gets +X/+Y (e un'abilità) for as long as ~ remains tapped". */
defineEffect({
  id: 'tapPump22',
  resolve: ({ state, player, source, e, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x) return true;
    const d = JSON.parse(String(e.s)) as { p: number; t: number; kw: string };
    addTemp(x, d.p, d.t, d.kw ? [d.kw as Keyword] : []);
    ((x.x11 ??= {}).tp22 as unknown[] | undefined) ?? (x.x11.tp22 = []);
    (x.x11.tp22 as unknown[]).push({ src: source.id, ...d });
    log(state, `${nm(state, x.obj)} prende ${d.p >= 0 ? '+' : ''}${d.p}/${d.t >= 0 ? '+' : ''}${d.t}${d.kw ? ` e ${d.kw}` : ''} finché ${source.card.name} resta TAPpato.`, player);
    return true;
  },
});
