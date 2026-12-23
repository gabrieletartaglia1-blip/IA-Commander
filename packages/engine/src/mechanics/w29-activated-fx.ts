/**
 * Ondata 29: effetti vari delle abilità attivate, scritti in modo generale: cimiteri, ricerche per
 * valore di mana contato, copie con eccezioni, segnalini di ogni tipo, attaccare Equipaggiamenti,
 * scambi di punti vita, "la prossima magia che lanci", distruzioni di gruppo.
 */
import { named32 } from './w32-d-hook.ts';
import { agent32 } from './w32-a2.ts';
import { lib30 } from './w30-statics-cast.ts';
import { cnt19, effectNeedsTarget, filterFrom, filterSpec, grantOk19, parseEffects, scriptFor, spec16Ok } from '../abilities.ts';
import type { ActivatedAbility, Effect } from '../abilities.ts';
import {
  addTemp, alivePlayers, askOpt10, bag, bestFirst, castSpec16, cmcOf, colorsOf, creaturesOf, dealDamage, destroy, enterBattlefield, evalCountOf29, exiledWith25, findPerm, hasKw, hasSubtype, host16,
  isCreature, isLand, isType, itPerm16, legalTargets, log, nm, opponents, permSpec18, pickCards11, pickPerms11, power, refreshAttachments, removePermanent, resolveEffects, rng, saveRng, shuffle16, specMatches, st11, toughness, worstFirst,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { NUM, X_N, num } from '../text.ts';
import { phaseOut } from './blink.ts';
import { takeControl } from './control.ts';
import { ownCard } from './become-copy.ts';
import { addPlusCounters } from './counters.ts';
import { gainLife, loseLife } from './life.ts';
import { tokenCopy } from './tokens.ts';
import { become29, build, typePhrase, abilities29, type Mod29, type Until29 } from './w29-activated-become.ts';
import { targets29, tgt29 } from './w29-activated-prevent.ts';
import { c9, defineCond, defineCount, defineEffect, defineFirst29, definePre29, defineSentence29 } from './w29-reg-activated.ts';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const cnt = (t: string): string | undefined => { const c = cnt19(t); return c ? `c19:${JSON.stringify(c)}` : undefined; };
const N = '(a|an|one|two|three|four|five|six|seven|eight|nine|ten|\\d+)';
const tperm = (state: GameState, t: TargetRef | undefined | null) => (t?.kind === 'perm' ? findPerm(state, t.id) : undefined);
const fromAnywhere = (state: GameState, o: CardObject) => { for (const q of state.players) for (const z of [q.library, q.hand, q.graveyard, q.exile, q.commandZone]) { const i = z.indexOf(o); if (i >= 0) z.splice(i, 1); } };

// ---------------------------------------------------------------------------------------------
// Carte nei cimiteri (o esiliate con ~): si scelgono quando l'effetto si risolve
// ---------------------------------------------------------------------------------------------

interface Gy {
  z?: 'exw';
  who?: 'you' | 'any' | 'opp';
  /** Tutte dallo stesso cimitero. */
  one?: boolean;
  sp?: string;
  /** Valore di mana: uguale alla X pagata, uguale o al massimo un conto. */
  mv?: { eq?: string; le?: string; plus?: number };
  w?: 'adventure' | 'milled' | 'fresh' | 'died';
  n: number; upTo?: boolean; all?: boolean; random?: boolean;
  to: 'hand' | 'bf' | 'bottom' | 'lib' | 'exile' | 'gy' | 'top';
  tapped?: boolean; ctl?: 'owner'; ctr?: string; ctrN?: number; mod?: Mod29; haste?: boolean;
  /** Anche le altre carte con lo stesso nome. */
  same?: boolean;
}
/** Le carte finite nel cimitero in questo turno, dal registro degli eventi (`died` = dal campo). */
const gyNow = (state: GameState, how: 'milled' | 'fresh' | 'died'): Set<number> => {
  const l = st11(state).log28 as { t: number; ev: { e: string; o?: number; f?: string }[] } | undefined;
  return new Set((l?.t === state.turn ? l.ev : []).filter((e) => (how === 'milled' ? e.e === 'mill' : how === 'died' ? e.e === 'leave' && e.f === 'graveyard' : e.e === 'mill' || e.e === 'gyLib' || e.e === 'discard' || (e.e === 'leave' && e.f === 'graveyard'))).map((e) => e.o!));
};
function gyCands(state: GameState, player: PlayerId, source: CardObject, d: Gy, x: number | undefined): CardObject[] {
  const me = findPerm(state, source.id);
  const pool = d.z === 'exw' ? (me ? exiledWith25(state, me) : ((source.x11?.exw29 ?? []) as number[]).flatMap((id) => state.players.flatMap((q) => q.exile.filter((o) => o.id === id))))
    : (d.who === 'any' ? alivePlayers(state) : d.who === 'opp' ? opponents(state, player) : [state.players[player]]).flatMap((q) => q.graveyard);
  const now = d.w && d.w !== 'adventure' ? gyNow(state, d.w) : undefined;
  const val = (c: string) => (c === 'X' ? (x ?? 0) : evalCountOf29(state, player, c, source)) + (d.mv?.plus ?? 0);
  return pool.filter((o) => o !== source && (!d.sp || castSpec16(o, d.sp)) && (d.w !== 'adventure' || o.card.layout === 'adventure') && (!now || now.has(o.id)) && (d.mv?.eq === undefined || cmcOf(o) === val(d.mv.eq)) && (d.mv?.le === undefined || cmcOf(o) <= val(d.mv.le)));
}
function gyDo(state: GameState, player: PlayerId, source: CardObject, d: Gy, os: CardObject[]) {
  const libs = new Set<PlayerId>();
  for (const o of os) {
    if (!state.players.some((q) => q.graveyard.includes(o) || q.exile.includes(o))) continue;
    fromAnywhere(state, o);
    const owner = state.players[o.owner];
    const name = o.card.name;
    if (d.to === 'hand') { owner.hand.push(o); log(state, `${name} torna in mano a ${owner.name}.`, o.owner); } else if (d.to === 'exile') { owner.exile.push(o); log(state, `${name} viene esiliata dal cimitero.`, o.owner); } else if (d.to === 'gy') { owner.graveyard.push(o); log(state, `${name} va nel cimitero di ${owner.name}.`, o.owner); } else if (d.to === 'bottom') { owner.library.push(o); log(state, `${name} finisce in fondo al grimorio di ${owner.name}.`, o.owner); } else if (d.to === 'top') { owner.library.unshift(o); log(state, `${name} finisce in cima al grimorio di ${owner.name}.`, o.owner); } else if (d.to === 'lib') { owner.library.push(o); libs.add(o.owner); log(state, `${name} viene rimescolata nel grimorio di ${owner.name}.`, o.owner); } else {
      const x = enterBattlefield(state, o, d.ctl === 'owner' ? o.owner : player);
      if (d.tapped) x.tapped = true;
      if (d.ctr) { if (d.ctr === '+1/+1') addPlusCounters(state, x, d.ctrN ?? 1); else (x.named ??= {})[d.ctr] = (x.named?.[d.ctr] ?? 0) + (d.ctrN ?? 1); }
      if (d.haste) x.permKw = [...(x.permKw ?? []), 'haste'];
      if (d.mod) become29(state, x, d.mod, 'perm', player, source.id);
      log(state, `${name} entra sul campo${d.tapped ? ' TAPpata' : ''}.`, x.controller);
    }
  }
  for (const p of libs) shuffle16(state, state.players[p].library);
  bag(source).gyLast29 = os.map((o) => o.id);
  if (os[0]) { st11(state).lastEx29 = os[0].id; st11(state).own29 = os[0].owner; if (d.to === 'exile') st11(state).exc29 = os[0].id; }
  refreshAttachments(state);
}
defineEffect({
  id: 'gy29',
  resolve: ({ state, player, source, e, item }) => {
    const d = JSON.parse(String(e.s)) as Gy;
    if (d.n === X_N) d.n = Math.max(0, e.n ?? 0);
    const x = item?.x;
    let cs = gyCands(state, player, source, d, x);
    if (!cs.length || (!d.all && d.n < 1)) { log(state, `${source.card.name}: nessuna carta adatta.`, player); return true; }
    if (d.random) { const r = rng(state); const pick: CardObject[] = []; while (pick.length < d.n && cs.length) pick.push(...cs.splice(r.int(cs.length), 1)); saveRng(state, r); gyDo(state, player, source, d, pick); return true; }
    if (d.all) { gyDo(state, player, source, d, cs); return true; }
    // Le carte degli avversari si vogliono togliere; per rimetterle in mano a loro si scelgono le peggiori.
    cs = bestFirst(cs);
    if (d.who === 'opp' && d.to === 'hand') cs.reverse();
    bag(source).gy29 = JSON.stringify(d);
    const want = d.upTo && (d.to === 'bottom' || d.to === 'lib') && d.who !== 'any' ? 0 : Math.min(d.n, cs.length);
    let ai = [...Array(want).keys()];
    if (d.one) { const o = cs[0].owner; ai = cs.map((c, i) => [c, i] as const).filter(([c]) => c.owner === o).slice(0, d.n).map(([, i]) => i); }
    pickCards11(state, player, source, 'gy29', cs, d.to === 'bf' ? 'quali carte metti sul campo?' : d.to === 'hand' ? 'quali carte tornano in mano?' : 'quali carte scegli?', d.upTo ? 0 : 1, Math.min(d.n, cs.length), ai);
    return true;
  },
  pick: ({ state, player, src, picks, ids }) => {
    if (!src) return true;
    const d = JSON.parse(String(src.x11?.gy29 ?? '{}')) as Gy;
    let os = picks.map((i) => ids[i]).map((id) => state.players.flatMap((q) => [...q.graveyard, ...q.exile]).find((o) => o.id === id)).filter((o): o is CardObject => !!o);
    if (d.one && os.length) os = os.filter((o) => o.owner === os[0].owner);
    if (d.same && os[0]) os = [...os, ...state.players[os[0].owner].graveyard.filter((o) => o !== os[0] && o.card.name === os[0].card.name)];
    gyDo(state, player, src, d, os);
    return true;
  },
});
const gy = (d: Gy, n?: number): Effect[] => [c9('gy29', { s: JSON.stringify(d), ...(n !== undefined && { n }) } as never)];

/** "Dragon creature card or Ugin planeswalker card", "artifact, instant, or sorcery card", "creature card with mana value X". */
function cardPhrase(t0: string): Pick<Gy, 'sp' | 'mv' | 'w'> | undefined {
  let t = t0.trim();
  const out: Pick<Gy, 'sp' | 'mv' | 'w'> = {};
  let m: RegExpExecArray | null;
  if ((m = / that has an Adventure$/.exec(t))) { out.w = 'adventure'; t = t.slice(0, m.index); }
  if ((m = / with mana value X( or less)?( plus 1)?$/.exec(t))) { out.mv = m[1] ? { le: 'X' } : { eq: 'X', ...(m[2] && { plus: 1 }) }; t = t.slice(0, m.index); }
  if ((m = / with mana value (?:equal to|(less than or equal to)) (.+)$/.exec(t))) { const c = cnt(m[2]); if (!c) return undefined; out.mv = m[1] ? { le: c } : { eq: c }; t = t.slice(0, m.index); }
  const mv = / with mana value \d+ or (?:less|greater)$/.exec(t)?.[0] ?? '';
  if (mv) t = t.slice(0, -mv.length);
  t = t.replace(/\bcards?\b/g, '').replace(/ +/g, ' ').replace(/ ,/g, ',').trim().replace(/, or |, and\/or |,? and\/or /g, ' or ').replace(/, /g, ' or ');
  if (t && !spec16Ok(t)) return undefined;
  if (mv && / or /.test(t)) return undefined;
  if (t || mv) out.sp = `${t}${mv}`.trim();
  return out;
}
const DESTS: [RegExp, Partial<Gy>][] = [
  [/^(?:to|into) (?:your|its owner's|their owner's|their owners'|their) hands?$/, { to: 'hand' }],
  [/^(?:to|onto) the battlefield$/, { to: 'bf' }],
  [/^(?:to|onto) the battlefield under your control$/, { to: 'bf' }],
  [/^(?:to|onto) the battlefield tapped(?: under your control)?$/, { to: 'bf', tapped: true }],
  [/^(?:to|onto) the battlefield under (?:its owner's|their owner's|their owners') control$/, { to: 'bf', ctl: 'owner' }],
  [/^(?:to|onto) the battlefield with a (finality|\+1\/\+1|flying) counter on (?:it|them|~)$/, { to: 'bf', ctr: '$' }],
  [/^on the bottom of (?:your|its owner's|their owner's|their owners') librar(?:y|ies)(?: in any order)?$/, { to: 'bottom' }],
  [/^on top of (?:your|its owner's|their) library(?: in any order)?$/, { to: 'top' }],
  [/^into (?:your|its owner's|their owner's|their owners') librar(?:y|ies)$/, { to: 'lib' }],
  [/^into its owner's graveyard$/, { to: 'gy' }],
];
function dest(t: string): Partial<Gy> | undefined { for (const [re, d] of DESTS) { const m = re.exec(t); if (m) return d.ctr ? { ...d, ctr: m[1] } : d; } return undefined; }
const ZONES: Record<string, Pick<Gy, 'who' | 'one' | 'z' | 'w'>> = {
  'from your graveyard': { who: 'you' }, 'in your graveyard': { who: 'you' }, 'from a graveyard': { who: 'any' }, 'from graveyards': { who: 'any' }, 'in a graveyard': { who: 'any' },
  "from an opponent's graveyard": { who: 'opp', one: true }, "from a player's graveyard": { who: 'any', one: true }, 'exiled with ~': { z: 'exw' },
  'in a graveyard that was milled this turn': { who: 'any', w: 'milled' }, 'from a graveyard that was put there this turn': { who: 'any', w: 'fresh' },
};
const ZRE = Object.keys(ZONES).sort((a, b) => b.length - a.length).join('|');
function moveCards(s: string): Effect[] | undefined {
  // "Return/Put/Shuffle/Exile [N] target X card(s) from ZONA DEST".
  const m = new RegExp(`^(Return|Put|Shuffle|Exile) (?:(any number of|up to ${N}|X|${N}) )?(target )?(.*?)\\bcards?\\b(.*?) (${ZRE})(?: (.+))?$`).exec(s);
  if (m) {
    const [, verb, q, n1, n2, tgt, a, b, zone, d0] = m;
    if (!tgt && !q) return undefined;
    if (!tgt && zone !== 'exiled with ~' && zone !== 'from graveyards') return undefined;
    if (/^other\b/.test(a) || /\btarget\b/.test(a + b)) return undefined;
    const ph = cardPhrase(`${a}card${b}`);
    const to = verb === 'Exile' ? (d0 ? undefined : { to: 'exile' as const }) : d0 ? dest(d0) : undefined;
    if (!ph || !to) return undefined;
    const n = !q ? 1 : q === 'any number of' ? 99 : q === 'X' ? X_N : num(n1 ?? n2);
    const z = ZONES[zone];
    if (verb === 'Shuffle' && to.to !== 'lib') return undefined;
    return gy({ ...z, ...ph, ...(z.w && { w: z.w }), n, ...(/^up|^any/.test(q ?? '') && { upTo: true }), ...to } as Gy, n === X_N ? X_N : undefined);
  }
  return undefined;
}
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  { const r = moveCards(s); if (r) return r; }
  // "Return all/each X cards exiled with ~ to …".
  if ((m = /^(?:Return|Put) (?:all|each) (.*?)cards? exiled with ~ (.+)$/.exec(s))) { const ph = cardPhrase(m[1] || 'card'); const to = dest(m[2]); return ph && to ? gy({ z: 'exw', ...ph, n: 99, all: true, ...to } as Gy) : undefined; }
  if ((m = /^Return each (.+?) cards? with mana value X from your graveyard to the battlefield$/.exec(s))) { const ph = cardPhrase(`${m[1]} with mana value X`); return ph && gy({ who: 'you', ...ph, n: 99, all: true, to: 'bf' }); }
  if ((m = /^Return an? (.+?) card at random from your graveyard to (?:your hand|(the battlefield))$/.exec(s))) { const ph = cardPhrase(m[1]); return ph && gy({ who: 'you', ...ph, n: 1, random: true, to: m[2] ? 'bf' : 'hand' }); }
  if ((m = /^Return target (.+?) card and all other cards with the same name as that card from your graveyard to the battlefield( tapped)?$/.exec(s))) { const ph = cardPhrase(m[1]); return ph && gy({ who: 'you', ...ph, n: 1, same: true, to: 'bf', ...(m[2] && { tapped: true }) }); }
  if ((m = /^Return up to one target (.+?) card and up to one target (.+?) card from your graveyard to your hand$/.exec(s))) { const a = cardPhrase(m[1]), b = cardPhrase(m[2]); return a && b ? [c9('seqGy29', { inner: [...gy({ who: 'you', ...a, n: 1, upTo: true, to: 'hand' }), ...gy({ who: 'you', ...b, n: 1, upTo: true, to: 'hand' })] } as never)].flatMap((e) => (e as { inner: Effect[] }).inner) : undefined; }
  if ((m = /^Return to your hand all (.+?) cards in your graveyard that were put there from the battlefield this turn$/.exec(s))) { const ph = cardPhrase(m[1]); return ph && gy({ who: 'you', ...ph, w: 'died', n: 99, all: true, to: 'hand' }); }
  if ((m = /^Put onto the battlefield under your control all (.+?) cards in all graveyards that were put there from anywhere this turn$/.exec(s))) { const ph = cardPhrase(m[1]); return ph && gy({ who: 'any', ...ph, w: 'fresh', n: 99, all: true, to: 'bf' }); }
  if ((m = /^Each player returns all (.+?) and all (.+?) cards from their graveyard to the battlefield$/.exec(s))) { const ph = cardPhrase(`${m[1]} creature or ${m[2]} card`); return ph && gy({ who: 'any', ...ph, n: 99, all: true, to: 'bf', ctl: 'owner' }); }
  if (/^Put the top card of your graveyard on the bottom of your library$/.test(s)) return [c9('gyTop29', { s: 'topBottom' } as never)];
  if (/^Exile the bottom card of target player's graveyard$/.test(s)) return [c9('gyTop29', { s: 'exBottom', target: 'player' } as never)];
  if (/^If the top card of target player's graveyard is a creature card, put that card on top of that player's library$/.test(s)) return [c9('gyTop29', { s: 'topTop', target: 'player' } as never)];
  if (/^Exile any number of target players' graveyards$/.test(s)) return [c9('exGys29')];
  if (/^Shuffle all nonland cards from your graveyard into your library$/.test(s)) return gy({ who: 'you', sp: 'nonland', n: 99, all: true, to: 'lib' });
  if (/^Shuffle ~ and your graveyard into (?:their owner's|your) library$/.test(s)) return [c9('elixir29')];
  if (/^Exile all cards from all opponents' hands and graveyards$/.test(s)) return [c9('exHG29')];
  if (/^Put all commanders you own from the command zone and from your graveyard into your hand$/.test(s)) return [c9('campfire29')];
  if (/^Target player puts the bottom card of their library into their graveyard$/.test(s)) return [c9('botGy29', { target: 'player' } as never)];
  if (/^If it's a creature card, you create a 2\/2 black Zombie creature token$/.test(s)) return undefined;
  return undefined;
});
defineEffect({
  id: 'gyTop29',
  resolve: ({ state, player, target, e }) => {
    const p = state.players[target?.kind === 'player' ? target.id : player];
    const g = p.graveyard;
    // La cima del cimitero è l'ultima carta arrivata.
    if (e.s === 'exBottom') { const o = g.shift(); if (o) { p.exile.push(o); log(state, `${o.card.name} viene esiliata dal fondo del cimitero.`, p.id); } return true; }
    const o = g[g.length - 1];
    if (!o || (e.s === 'topTop' && !isType(o, 'Creature'))) return true;
    g.pop();
    if (e.s === 'topTop') p.library.unshift(o); else p.library.push(o);
    log(state, `${o.card.name} va ${e.s === 'topTop' ? 'in cima' : 'in fondo'} al grimorio.`, p.id);
    return true;
  },
});
defineEffect({
  id: 'exGys29',
  resolve: ({ state, player, source }) => { const ps = alivePlayers(state).filter((p) => p.graveyard.length); if (!ps.length) return true; askOpt10(state, player, source, { why: 'exGys29', options: ps.map((p) => `${p.name} (${p.graveyard.length} carte)`), min: 0, max: ps.length, ai: ps.flatMap((p, i) => (p.id === player ? [] : [i])), ids: ps.map((p) => p.id) }, 'quali cimiteri esili?'); return true; },
  pick: ({ state, picks, ids }) => { for (const i of picks) { const p = state.players[ids[i]]; p.exile.push(...p.graveyard.splice(0)); log(state, `Il cimitero di ${p.name} viene esiliato.`, p.id); } return true; },
});
defineEffect({
  id: 'elixir29',
  resolve: ({ state, player, source }) => {
    const x = findPerm(state, source.id);
    const p = state.players[source.owner];
    if (x) { removePermanent(state, x, 'hand'); const i = p.hand.indexOf(source); if (i >= 0) { p.hand.splice(i, 1); p.library.push(source); } }
    const me = state.players[player];
    me.library.push(...me.graveyard.splice(0));
    shuffle16(state, me.library);
    log(state, `${me.name} rimescola ${source.card.name} e il cimitero nel grimorio.`, player);
    return true;
  },
});
defineEffect({ id: 'exHG29', resolve: ({ state, player }) => { for (const q of opponents(state, player)) { q.exile.push(...q.hand.splice(0), ...q.graveyard.splice(0)); log(state, `Mano e cimitero di ${q.name} vengono esiliati.`, q.id); } return true; } });
defineEffect({ id: 'campfire29', resolve: ({ state, player }) => { const p = state.players[player]; for (const z of [p.commandZone, p.graveyard]) for (const o of z.filter((c) => c.isCommander)) { z.splice(z.indexOf(o), 1); p.hand.push(o); log(state, `${o.card.name} va in mano.`, player); } return true; } });
defineEffect({ id: 'botGy29', resolve: ({ state, target, source }) => { if (target?.kind !== 'player') return true; const p = state.players[target.id]; const o = p.library.pop(); if (o) { p.graveyard.push(o); st11(state).lastEx29 = o.id; log(state, `${o.card.name} va dal fondo del grimorio al cimitero.`, p.id); } return true; } });

// ---------------------------------------------------------------------------------------------
// Ricerche con un valore di mana contato
// ---------------------------------------------------------------------------------------------

interface Srch { sp: string; eq?: string; le?: string; lt?: string; to: 'bf' | 'hand'; tapped?: boolean; ctr?: string; ctrN?: number; att?: 'creature'; n?: number }
defineEffect({
  id: 'srch29',
  resolve: ({ state, player, source, e }) => {
    const d = JSON.parse(String(e.s)) as Srch;
    const v = (c: string) => evalCountOf29(state, player, c, source);
    const p = state.players[player];
    const cs = bestFirst(lib30(state, player).filter((o) => (!d.sp || castSpec16(o, d.sp)) && (d.eq === undefined || cmcOf(o) === v(d.eq)) && (d.le === undefined || cmcOf(o) <= v(d.le)) && (d.lt === undefined || cmcOf(o) < v(d.lt)))).filter((o, i, a) => a.findIndex((c) => c.card.name === o.card.name) === i);
    bag(source).srch29 = JSON.stringify(d);
    if (agent32(state, player, source, cs, 1)) return true;
    if (!cs.length) { shuffle16(state, p.library); log(state, `${p.name} cerca nel grimorio ma non trova nulla.`, player); return true; }
    pickCards11(state, player, source, 'srch29', cs, 'quale carta prendi dal grimorio?', 0, 1, [0]);
    return true;
  },
  pick: ({ state, player, src, picks, ids }) => {
    if (!src) return true;
    const d = JSON.parse(String(src.x11?.srch29 ?? '{}')) as Srch;
    const p = state.players[player];
    const o = p.library.find((c) => c.id === ids[picks[0] ?? -1]);
    if (o) {
      p.library.splice(p.library.indexOf(o), 1);
      if (d.to === 'hand') { p.hand.push(o); log(state, `${p.name} rivela ${o.card.name} e la prende in mano.`, player, [o]); } else {
        const x = enterBattlefield(state, o, player);
        if (d.tapped) x.tapped = true;
        if (d.ctr) (x.named ??= {})[d.ctr] = (x.named?.[d.ctr] ?? 0) + (d.ctrN ?? 1);
        log(state, `${p.name} mette ${o.card.name} sul campo dal grimorio.`, player);
        const cr = d.att ? creaturesOf(state, player).filter((c) => c !== x) : [];
        if (cr.length) { bag(src).att29x = x.obj.id; pickPerms11(state, player, src, 'attTo29', cr.sort((a, b) => power(b) - power(a)), `a quale creatura assegni ${o.card.name}?`, 1, 1, [0]); }
      }
    }
    shuffle16(state, p.library);
    refreshAttachments(state);
    return true;
  },
});
defineEffect({ id: 'attTo29', resolve: () => true, pick: ({ state, src, picks, ids }) => { const a = src && findPerm(state, Number(src.x11?.att29x ?? -1)); const h = findPerm(state, ids[picks[0] ?? 0]); if (a && h) { a.attachedTo = h.obj.id; refreshAttachments(state); log(state, `${nm(state, a.obj)} viene assegnato a ${nm(state, h.obj)}.`, a.controller); } return true; } });
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^Search your library for an? (.+?) card with mana value (equal to|less than or equal to|less than) (.+?), (?:put (?:it|that card) onto the battlefield( tapped)?|reveal it, (?:and )?put it into your hand), then shuffle$/.exec(s)) && spec16Ok(m[1])) {
    const c = cnt(m[3]);
    if (!c) return undefined;
    return [c9('srch29', { s: JSON.stringify({ sp: m[1], [m[2] === 'equal to' ? 'eq' : m[2] === 'less than' ? 'lt' : 'le']: c, to: /reveal it/.test(s) ? 'hand' : 'bf', ...(m[4] && { tapped: true }) }) } as never)];
  }
  if ((m = new RegExp(`^Search your library for an? (.+?) card, put it onto the battlefield with ${N} ([a-z]+) counters? on it, then shuffle$`).exec(s)) && spec16Ok(m[1])) return [c9('srch29', { s: JSON.stringify({ sp: m[1], to: 'bf', ctr: m[3], ctrN: num(m[2]) }) } as never)];
  if (/^Search your library for an Equipment card, put it onto the battlefield, attach it to a creature you control, then shuffle$/.test(s)) return [c9('srch29', { s: JSON.stringify({ sp: 'Equipment', to: 'bf', att: 'creature' }) } as never)];
  if (/^Search your library for a land card with a basic land type, put it onto the battlefield tapped, then shuffle$/.test(s)) return [c9('srch29', { s: JSON.stringify({ sp: 'Plains or Island or Swamp or Mountain or Forest', to: 'bf', tapped: true }) } as never)];
  // "Search your library for up to two basic land cards [and/or Gate cards], reveal them, put one onto the battlefield tapped and the other into your hand".
  if ((m = /^Search your library for up to two (basic land cards(?: and\/or Gate cards)?), reveal (?:them|those cards), put one onto the battlefield tapped and the other into your hand, then shuffle$/.exec(s))) return [c9('two29', { s: /Gate/.test(m[1]) ? 'basic land or Gate' : 'basic land' } as never)];
  if ((m = /^Search target player's library for (?:up to )?(three|five) cards and exile them$/.exec(s))) return [c9('cap29', { n: NUM[m[1]], target: 'player' } as never)];
  return undefined;
});
defineEffect({
  id: 'two29',
  resolve: ({ state, player, source, e }) => { const p = state.players[player]; const cs = p.library.filter((o) => castSpec16(o, String(e.s))).filter((o, i, a) => a.filter((c, j) => j < i && c.card.name === o.card.name).length < 2); if (agent32(state, player, source, cs, 2)) return true; bag(source).two29 = 0; pickCards11(state, player, source, 'two29', cs, 'quali terre prendi (la prima entra sul campo TAPpata, la seconda va in mano)?', 0, 2, cs.length > 1 ? [0, cs.findIndex((c) => c.card.name !== cs[0].card.name) > 0 ? cs.findIndex((c) => c.card.name !== cs[0].card.name) : 1] : cs.length ? [0] : []); return true; },
  pick: ({ state, player, picks, ids }) => {
    const p = state.players[player];
    picks.map((i) => p.library.find((o) => o.id === ids[i])).forEach((o, k) => { if (!o) return; p.library.splice(p.library.indexOf(o), 1); if (k === 0) { enterBattlefield(state, o, player).tapped = true; log(state, `${p.name} mette ${o.card.name} sul campo TAPpata.`, player); } else { p.hand.push(o); log(state, `${p.name} prende in mano ${o.card.name}.`, player); } });
    shuffle16(state, p.library);
    return true;
  },
});
defineEffect({
  id: 'cap29',
  resolve: ({ state, player, source, target, e }) => { if (target?.kind !== 'player') return true; const q = state.players[target.id]; bag(source).cap29 = q.id; pickCards11(state, player, source, 'cap29', bestFirst(q.library).filter((o) => !isLand(o)).concat(q.library.filter(isLand)), `quali carte esili dal grimorio di ${q.name}?`, 0, e.n ?? 3); return true; },
  pick: ({ state, player, src, picks, ids }) => { const q = state.players[Number(src?.x11?.cap29 ?? player)]; for (const i of picks) { const o = q.library.find((c) => c.id === ids[i]); if (o) { q.library.splice(q.library.indexOf(o), 1); q.exile.push(o); } } shuffle16(state, q.library); log(state, `${picks.length} carte esiliate dal grimorio di ${q.name}.`, player); return true; },
});

// ---------------------------------------------------------------------------------------------
// Copie con eccezioni
// ---------------------------------------------------------------------------------------------

/** "it isn't legendary and it's a Robot artifact in addition to its other types": il cambiamento da applicare alla copia. */
export function except29(t0: string): Mod29 | undefined {
  const hold: string[] = [];
  const t = t0.replace(/"[^"]*"/g, (q) => { hold.push(q); return `@${hold.length - 1}@`; });
  const back = (x: string) => x.replace(/@(\d+)@/g, (_y, i: string) => hold[Number(i)]);
  let mod: Mod29 & { nl?: boolean } = {};
  for (const p0 of t.split(/,? and (?=it |it's|they|gains? )|, (?=it |it's |they)/)) {
    const p = back(p0.trim()).replace(/^they're /, "it's ").replace(/^they /, 'it ');
    let m: RegExpExecArray | null;
    if (/^it(?: isn't|'s not) legendary$/.test(p)) { mod.nl = true; continue; }
    if (/^it's legendary(?: in addition to its other types)?$/.test(p)) { mod.sup = ['Legendary']; continue; }
    if ((m = /^it's (\d+)\/(\d+)$/.exec(p))) { mod.p = Number(m[1]); mod.t = Number(m[2]); continue; }
    if ((m = /^it has (.+)$/.exec(p)) || (m = /^gains? (.+)$/.exec(p))) { const a = abilities29(m[1]); if (!a) return undefined; mod.kws = [...(mod.kws ?? []), ...a.kws]; mod.txt = [...(mod.txt ?? []), ...a.txt]; continue; }
    if ((m = /^it's ((?:an? ).+)$/.exec(p))) { const y = typePhrase(m[1]); if (!y || y.rest || y.x) return undefined; const k = { ...y.mod }; if (k.types && !/in addition/.test(p)) k.keep = /\bartifact creature\b/.test(p); if (k.subs && !k.types && !k.keepSubs) k.types = undefined; mod = { ...mod, ...JSON.parse(JSON.stringify(k)) as Mod29 }; continue; }
    return undefined;
  }
  return mod;
}
/** La carta copiabile con le eccezioni. */
function copyCard(o: CardObject, mod: Mod29 & { nl?: boolean }): CardObject {
  const base = o.front ?? ownCard(o);
  let card = Object.keys(mod).some((k) => k !== 'nl') ? build(base, [mod]) : base;
  if (mod.nl) card = { ...card, id: `${card.id}:nl`, typeLine: card.typeLine.replace(/\bLegendary /, ''), ...(card.faces?.length && { faces: [{ ...card.faces[0], typeLine: card.faces[0].typeLine.replace(/\bLegendary /, '') }, ...card.faces.slice(1)] }) };
  return { ...o, card, front: undefined };
}
interface Cp { from: 'target' | 'gy' | 'exw' | 'sac' | 'exiled' | 'self' | 'group'; g?: Gy; sp?: string; mod: Mod29 & { nl?: boolean }; n: number; tapped?: boolean; haste?: 'eot' | 'perm' }
const allCards = (state: GameState) => state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand, ...q.library, ...q.commandZone]);
function mkCopies(state: GameState, player: PlayerId, source: CardObject, d: Cp, of: CardObject[]) {
  for (const o of of) {
    const xs = tokenCopy(state, player, copyCard(o, d.mod), undefined, d.n);
    for (const x of xs) {
      if (d.tapped) x.tapped = true;
      if (o.token && d.mod.p !== undefined && x.obj.token) x.obj.token = { ...x.obj.token, power: d.mod.p, toughness: d.mod.t ?? x.obj.token.toughness };
      if (d.haste) { if (d.haste === 'eot') addTemp(x, 0, 0, ['haste']); else x.permKw = [...(x.permKw ?? []), 'haste']; }
    }
    log(state, `${state.players[player].name} crea ${xs.length === 1 ? 'una copia' : `${xs.length} copie`} di ${o.card.name}.`, player);
  }
  void source;
  refreshAttachments(state);
}
defineEffect({
  id: 'cp29',
  resolve: ({ state, player, source, e, target }) => {
    const d = JSON.parse(String(e.s)) as Cp;
    if (d.from === 'gy' || d.from === 'exw') {
      const cs = bestFirst(gyCands(state, player, source, { ...(d.g ?? { n: 1, to: 'hand' }), ...(d.from === 'exw' && { z: 'exw' as const }) }, undefined));
      if (!cs.length) return true;
      bag(source).cp29 = JSON.stringify(d);
      pickCards11(state, player, source, 'cp29', cs, 'di quale carta crei una copia?', 1, 1, [0]);
      return true;
    }
    const s = st11(state).sac29 as { o: CardObject; turn: number } | undefined;
    const of = d.from === 'target' ? [tperm(state, target)?.obj] : d.from === 'self' ? [findPerm(state, source.id)?.obj ?? source] : d.from === 'sac' ? [s?.turn === state.turn ? s.o : undefined]
      : d.from === 'exiled' ? [allCards(state).find((o) => o.id === Number(st11(state).exc29 ?? -1))] : state.battlefield.filter((x) => specMatches(x, filterSpec(d.sp!), player, source)).map((x) => x.obj);
    mkCopies(state, player, source, d, of.filter((o): o is CardObject => !!o));
    return true;
  },
  pick: ({ state, player, src, picks, ids }) => { const o = allCards(state).find((c) => c.id === ids[picks[0] ?? 0]); if (src && o) mkCopies(state, player, src, JSON.parse(String(src.x11?.cp29)) as Cp, [o]); return true; },
});
defineSentence29((s) => {
  const m = /^(?:Create (a|two|three|five|X)( tapped)? tokens? that(?:'s a copy| are copies) of (.+?)|For each (creature token you control), create a token that's a copy of that creature)(?:, except (.+))?$/.exec(s);
  if (!m) return undefined;
  const mod = m[5] ? except29(m[5]) : {};
  if (!mod) return undefined;
  const base = { mod, n: m[4] ? 1 : num(m[1]), ...(m[2] && { tapped: true }) };
  if (base.n < 1) return undefined;
  const mk = (d: Partial<Cp>, target?: string): Effect[] => [c9('cp29', { s: JSON.stringify({ ...d, ...base }), ...(target && { target }) } as never)];
  if (m[4]) return mk({ from: 'group', sp: m[4] });
  const w = m[3];
  let k: RegExpExecArray | null;
  if (w === '~') return mk({ from: 'self' });
  if (/^the sacrificed (?:creature|artifact|permanent)$/.test(w)) return mk({ from: 'sac' });
  if (/^the exiled card$/.test(w)) return mk({ from: 'exiled' });
  if ((k = new RegExp(`^target (.+?) card (${ZRE})$`).exec(w))) { const ph = cardPhrase(k[1]); return ph ? mk({ from: ZONES[k[2]].z ? 'exw' : 'gy', g: { ...ZONES[k[2]], ...ph, n: 1, to: 'hand' } as Gy }) : undefined; }
  if ((k = /^(another )?target (.+)$/.exec(w))) { const f = filterFrom(`${k[1] ?? ''}${k[2]}`); return f ? mk({ from: 'target' }, f) : undefined; }
  return undefined;
});

/** Naga Fleshcrafter: "Each other creature you control becomes a copy of that creature until end of turn" (quella appena bersagliata). */
defineFirst29((s) => (/^Each other creature you control becomes a copy of that creature until end of turn$/.test(s) ? [c9('bc29', { s: JSON.stringify({ who: 'group', of: 'that', mod: {}, until: 'eot', sp: 'creature you control' }) } as never)] : undefined));

/** "~ / target X becomes a copy of target Y [until …], except …". */
interface Bc { who: 'self' | 'target' | 'group'; sp?: string; of: 'target' | 'gy' | 'that' | 'sac'; g?: Gy; mod: Mod29 & { nl?: boolean; name?: boolean; keepText?: string }; until: Until29 }
function becomeCopy(state: GameState, player: PlayerId, source: CardObject, d: Bc, xs: Permanent[], of: CardObject) {
  for (const x of xs) {
    if (x.obj.id === of.id) continue;
    const c = copyCard(of, d.mod).card;
    const own = x.obj.card.name;
    const f = c.faces?.[0] ?? c;
    // La copia è una voce di `mods29`: finisce come gli altri cambiamenti.
    become29(state, x, { cp: { ...c, ...(d.mod.name && { name: own }), oracleText: [f.oracleText, d.mod.keepText?.replaceAll('~', d.mod.name ? own : f.name)].filter(Boolean).join('\n'), ...(d.mod.name && { oracleText: [f.oracleText.replaceAll(f.name, own), d.mod.keepText?.replaceAll('~', own)].filter(Boolean).join('\n') }), typeLine: f.typeLine, faces: undefined, power: f.power ?? c.power, toughness: f.toughness ?? c.toughness } } as Mod29, d.until, player, source.id);
    log(state, `${own} diventa una copia di ${of.card.name}.`, player);
  }
  refreshAttachments(state);
}
defineEffect({
  id: 'bc29',
  resolve: ({ state, player, source, e, target, item }) => {
    const d = JSON.parse(String(e.s)) as Bc;
    const me = findPerm(state, source.id);
    const ts = targets29(source);
    if (d.of === 'gy') {
      const cs = bestFirst(gyCands(state, player, source, d.g!, item?.x));
      if (!cs.length || !me) return true;
      bag(source).bc29 = JSON.stringify(d);
      pickCards11(state, player, source, 'bc29', cs, 'di quale carta diventa una copia?', 1, 1, [0]);
      return true;
    }
    const s = st11(state).sac29 as { o: CardObject; turn: number } | undefined;
    const ofO = d.of === 'sac' ? (s?.turn === state.turn ? s.o : undefined) : d.of === 'that' ? itPerm16(state, source, item)?.obj ?? allCards(state).find((o) => (source.x11?.gyLast29 as number[] | undefined)?.includes(o.id)) : tperm(state, target ?? ts[ts.length - 1])?.obj;
    const xs = d.who === 'self' ? [me] : d.who === 'group' ? state.battlefield.filter((x) => specMatches(x, filterSpec(d.sp!), player, source)) : [tperm(state, ts[0])];
    if (ofO) becomeCopy(state, player, source, d, xs.filter((x): x is Permanent => !!x), ofO);
    return true;
  },
  pick: ({ state, player, src, picks, ids }) => { const me = src && findPerm(state, src.id); const o = allCards(state).find((c) => c.id === ids[picks[0] ?? 0]); if (src && me && o) becomeCopy(state, player, src, JSON.parse(String(src.x11?.bc29)) as Bc, [me], o); return true; },
});
defineSentence29((s0) => {
  let until: Until29 = 'perm';
  let s = s0;
  const pre = /^Until (end of turn|your next turn), (.+)$/.exec(s);
  if (pre) { until = pre[1] === 'end of turn' ? 'eot' : 'next'; s = cap(pre[2]); }
  const m = /^(~|Each other (?:.+?)|Target (?:.+?)) becomes? a copy of (.+?)(?: until (end of turn|your next turn))?(?:, except (.+))?$/.exec(s);
  if (!m) return undefined;
  if (m[3]) until = m[3] === 'end of turn' ? 'eot' : 'next';
  let ex = m[4];
  let name = false;
  if (ex) { const x = ex.replace(/^(?:~'s|its) name is ~(?:, | and |$)/, ''); if (x !== ex) { name = true; ex = x; } }
  if (ex && /\bthis ability\b/.test(ex)) return undefined;
  const mod = ex ? except29(ex) : {};
  if (!mod) return undefined;
  const d: Bc = { who: m[1] === '~' ? 'self' : /^Each/.test(m[1]) ? 'group' : 'target', of: 'target', mod: { ...mod, ...(name && { name: true }) }, until };
  if (d.who === 'group') { const g = m[1].slice(5); if (!filterSpec(g)) return undefined; d.sp = g; }
  const w = m[2];
  let k: RegExpExecArray | null;
  if (w === 'the sacrificed creature') { d.of = 'sac'; return d.who === 'self' ? [c9('bc29', { s: JSON.stringify(d) } as never)] : undefined; }
  if (w === 'that creature' || w === 'that card') { d.of = 'that'; return d.who === 'target' ? undefined : [c9('bc29', { s: JSON.stringify(d) } as never)]; }
  if ((k = new RegExp(`^target (.+?) card (${ZRE})( with mana value X)?$`).exec(w)) && d.who === 'self') { const ph = cardPhrase(`${k[1]}${k[3] ?? ''}`); if (!ph) return undefined; d.of = 'gy'; d.g = { ...ZONES[k[2]], ...ph, n: 1, to: 'hand' } as Gy; return [c9('bc29', { s: JSON.stringify(d) } as never)]; }
  const f = /^(?:a second |another )?target (.+)$/.exec(w)?.[1];
  if (!f) return undefined;
  if (d.who === 'target') { const t = tgt29([m[1].replace(/^T/, 't'), /^another|^a second/.test(w) ? `another target ${f}` : `target ${f}`]); return t && [...t, c9('bc29', { s: JSON.stringify(d) } as never)]; }
  const ff = filterFrom(/^another/.test(w) ? `another ${f}` : f);
  return ff ? [c9('bc29', { s: JSON.stringify(d), target: ff } as never)] : undefined;
});

// ---------------------------------------------------------------------------------------------
// Segnalini
// ---------------------------------------------------------------------------------------------

/** Tutti i segnalini di un permanente, per nome. */
function kinds(x: Permanent): Record<string, number> {
  const o: Record<string, number> = {};
  for (const [k, v] of Object.entries(x.named ?? {})) if (v > 0) o[k] = v;
  if ((x.counters ?? 0) > 0) o['+1/+1'] = x.counters!;
  if ((x.counters ?? 0) < 0) o['-1/-1'] = -x.counters!;
  if ((x.loyalty ?? 0) > 0 && isType(x.obj, 'Planeswalker')) o.loyalty = x.loyalty!;
  if ((x.stun ?? 0) > 0) o.stun = x.stun!;
  if ((x.lore ?? 0) > 0) o.lore = x.lore!;
  if ((x.time ?? 0) > 0) o.time = x.time!;
  if ((x.fade ?? 0) > 0) o.fade = x.fade!;
  return o;
}
function give(state: GameState, x: Permanent, k: string, n: number) {
  if (k === '+1/+1' && n > 0) addPlusCounters(state, x, n);
  else if (k === '+1/+1') x.counters = (x.counters ?? 0) + n;
  else if (k === '-1/-1') x.counters = (x.counters ?? 0) - n;
  else if (k === 'loyalty') x.loyalty = (x.loyalty ?? 0) + n;
  else if (k === 'stun' && x.stun !== undefined) x.stun = Math.max(0, x.stun + n);
  else if (k === 'lore' && x.lore !== undefined) x.lore += n;
  else if (k === 'time' && x.time !== undefined) x.time += n;
  else if (k === 'fade' && x.fade !== undefined) x.fade += n;
  else (x.named ??= {})[k] = Math.max(0, (x.named?.[k] ?? 0) + n);
}
defineEffect({
  id: 'ctrs29',
  resolve: ({ state, player, source, e, target }) => {
    const x = e.target ? tperm(state, target) : findPerm(state, source.id);
    if (!x) return true;
    const ks = kinds(x);
    const l = Object.keys(ks);
    if (e.s === 'dbl') { for (const k of l) give(state, x, k, ks[k]); log(state, `I segnalini su ${nm(state, x.obj)} raddoppiano.`, player); refreshAttachments(state); return true; }
    if (e.s === 'each') { for (const k of l) give(state, x, k, 1); log(state, `${nm(state, x.obj)} prende un altro segnalino di ogni tipo che ha.`, player); refreshAttachments(state); return true; }
    if (e.s === 'clear') { for (const k of l) give(state, x, k, -ks[k]); log(state, `${nm(state, x.obj)} perde tutti i segnalini.`, player); refreshAttachments(state); return true; }
    if (!l.length) return true;
    bag(source).ctrs29 = x.obj.id;
    const ord = l.sort((a, b) => ks[b] - ks[a]);
    askOpt10(state, player, source, { why: 'ctrs29', options: ord, min: 1, max: 1, ai: [0] }, `un altro segnalino di quale tipo su ${x.obj.card.name}?`);
    return true;
  },
  pick: ({ state, player, src, choice, picks }) => { const x = src && findPerm(state, Number(src.x11?.ctrs29 ?? -1)); const k = choice.options[picks[0] ?? 0]; if (x && k) { give(state, x, k, 1); refreshAttachments(state); log(state, `${nm(state, x.obj)} prende un segnalino ${k}.`, player); } return true; },
});
defineEffect({ id: 'fadeAll29', resolve: ({ state, player, e }) => { for (const x of state.battlefield) if (x.controller === player && scriptFor(x.obj.card).statics[e.s === 'time' ? 'vanishing' : 'fading']) give(state, x, String(e.s), 1); return true; } });
defineEffect({
  id: 'mvCtr29',
  resolve: ({ state, player, source, e }) => {
    const d = JSON.parse(String(e.s)) as { k: string; all?: boolean; a: number | 'self'; b: number | 'self' };
    const ts = targets29(source);
    const g = (i: number | 'self') => (i === 'self' ? findPerm(state, source.id) : tperm(state, ts[i]));
    const a = g(d.a), b = g(d.b);
    if (!a || !b || a === b) return true;
    const ks = kinds(a);
    const list = d.k === 'any' ? Object.keys(ks) : [d.k].filter((k) => ks[k]);
    const mv = (k: string) => { const n = d.all ? ks[k] : 1; give(state, a, k, -n); give(state, b, k, n); log(state, `${n} segnalini ${k} passano da ${nm(state, a.obj)} a ${nm(state, b.obj)}.`, player); st11(state).rm29 = { t: state.turn, n }; };
    st11(state).rm29 = { t: state.turn, n: 0 };
    if (d.k === 'any' && list.length > 1) { bag(source).mv29 = [a.obj.id, b.obj.id]; askOpt10(state, player, source, { why: 'mvCtr29', options: list, min: 1, max: 1, ai: [0] }, 'quale segnalino sposti?'); return true; }
    for (const k of list) mv(k);
    refreshAttachments(state);
    return true;
  },
  pick: ({ state, src, choice, picks }) => { const [a, b] = ((src?.x11?.mv29 ?? []) as number[]).map((id) => findPerm(state, id)); const k = choice.options[picks[0] ?? 0]; if (a && b) { give(state, a, k, -1); give(state, b, k, 1); refreshAttachments(state); } return true; },
});
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  const T = (f: string, k: string): Effect[] | undefined => { const t = filterFrom(f); return t ? [c9('ctrs29', { s: k, target: t } as never)] : undefined; };
  if ((m = /^Double the number of each kind of counter on target (.+)$/.exec(s))) return T(m[1], 'dbl');
  if ((m = /^Double the number of each kind of counter on up to two target (.+)$/.exec(s))) { const f = m[1].replace(/creatures and\/or artifacts/, 'creature or artifact').replace(/s\b(?= you control|$)/, ''); const a = T(f, 'dbl'); return a && [...a, ...structuredClone(a)]; }
  if ((m = /^Remove all counters from target (.+)$/.exec(s))) return T(m[1], 'clear');
  if ((m = /^Choose a counter on target (.+?)\. (?:Put another counter of that kind on it|Give that permanent another counter of that kind)$/.exec(s))) return T(m[1], 'pick');
  if ((m = /^For each kind of counter on target (?:permanent or player|(.+?)), (?:give that permanent or player|put) another counter of that kind(?: on (?:it|that permanent))?$/.exec(s))) return T(m[1] ?? 'permanent', 'each');
  if ((m = /^Put a (fade|time) counter on each permanent with (?:fading|vanishing) you control$/.exec(s))) return [c9('fadeAll29', { s: m[1] } as never)];
  if ((m = /^Move (a|all) (?:([+-]1\/[+-]1|[a-z]+) )?counters? from (~|target .+?) onto (~|(?:a second |another )?target .+?)$/.exec(s))) {
    const ts: string[] = [];
    const ix = (w: string) => (w === '~' ? ('self' as const) : (ts.push(w.replace(/^a second target/, 'another target').replace(/^another target/, ts.length ? 'another target' : 'another target')), ts.length - 1));
    const a = ix(m[3]), b = ix(m[4]);
    const t = tgt29(ts);
    return t && (m[2] || m[1] === 'a') ? [...t, c9('mvCtr29', { s: JSON.stringify({ k: m[2] ?? 'any', ...(m[1] === 'all' && { all: true }), a, b }) } as never)] : undefined;
  }
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Equipaggiamenti e Aure
// ---------------------------------------------------------------------------------------------

defineEffect({
  id: 'att29',
  resolve: ({ state, player, source, e }) => {
    const ts = targets29(source);
    const me = findPerm(state, source.id);
    const host = e.s === 'toSelf' || e.s === 'allSelf' || e.s === 'maySelf' ? me : e.s === 'self' ? tperm(state, ts[0]) : tperm(state, ts[1]);
    const as = e.s === 'allSelf' ? state.battlefield.filter((x) => x.controller === player && hasSubtype(x.obj, 'Equipment')) : e.s === 'self' ? [me] : [tperm(state, ts[0])];
    if (!host) return true;
    for (const a of as) if (a && a !== host && a.attachedTo !== host.obj.id) { a.attachedTo = host.obj.id; log(state, `${nm(state, a.obj)} viene assegnato a ${nm(state, host.obj)}.`, player); }
    refreshAttachments(state);
    return true;
  },
});
defineEffect({
  id: 'mayEq29',
  resolve: ({ state, player, source, item }) => {
    const h = newestToken(state, player) ?? itPerm16(state, source, item);
    const eq = state.battlefield.filter((x) => x.controller === player && hasSubtype(x.obj, 'Equipment'));
    if (!h || !eq.length) return true;
    bag(source).mayEq29 = h.obj.id;
    pickPerms11(state, player, source, 'mayEq29', eq, `quale Equipaggiamento assegni a ${h.obj.card.name}?`, 0, 1, [0]);
    return true;
  },
  pick: ({ state, src, picks, ids }) => { const h = src && findPerm(state, Number(src.x11?.mayEq29 ?? -1)); const a = findPerm(state, ids[picks[0] ?? -1]); if (h && a) { a.attachedTo = h.obj.id; refreshAttachments(state); log(state, `${nm(state, a.obj)} viene assegnato a ${nm(state, h.obj)}.`, a.controller); } return true; },
});
const newestToken = (state: GameState, player: PlayerId) => state.battlefield.filter((x) => x.controller === player && x.obj.token && x.enteredTurn === state.turn).sort((a, b) => b.obj.id - a.obj.id)[0];
defineSentence29((s) => {
  if (s === 'Attach all Equipment you control to ~') return [c9('att29', { s: 'allSelf' } as never)];
  let m: RegExpExecArray | null;
  if ((m = /^Attach (target .+?) to ~$/.exec(s))) { const t = tgt29([m[1]]); return t && [...t, c9('att29', { s: 'toSelf' } as never)]; }
  if ((m = /^Attach ~ to target creature other than enchanted creature$/.exec(s))) return [...tgt29(['target creature'])!, c9('att29', { s: 'self' } as never)];
  if ((m = /^Attach (target (?:Aura or Equipment|Equipment|Aura)(?: you control)?) to (target creature(?: you control)?)$/.exec(s))) { const t = tgt29([m[1], m[2]]); return t && [...t, c9('att29', { s: 'two' } as never)]; }
  if (s === 'You may attach an Equipment you control to it') return [c9('mayEq29')];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Punti vita, controllo, permanenti attaccati, magie in pila
// ---------------------------------------------------------------------------------------------

const setLife = (state: GameState, p: PlayerId, n: number) => { const d = n - state.players[p].life; if (d > 0) gainLife(state, p, d); else if (d < 0) loseLife(state, p, -d); };
defineEffect({
  id: 'life29',
  resolve: ({ state, player, source, e, target }) => {
    const me = findPerm(state, source.id);
    if (e.s === 'swap2') { const [a, b] = targets29(source); if (a?.kind !== 'player' || b?.kind !== 'player' || a.id === b.id) return true; const [x, y] = [state.players[a.id].life, state.players[b.id].life]; setLife(state, a.id, y); setLife(state, b.id, x); log(state, `${state.players[a.id].name} e ${state.players[b.id].name} si scambiano i punti vita.`, player); return true; }
    if (e.s === 'creatures') { for (const p of alivePlayers(state)) setLife(state, p.id, creaturesOf(state, p.id).length); return true; }
    if (e.s === 'half') { for (const p of alivePlayers(state)) dealDamage(state, source, { kind: 'player', id: p.id }, Math.floor(Math.max(0, p.life) / 2), hasKw(source, 'deathtouch')); return true; }
    if (!me) return true;
    const pid = target?.kind === 'player' ? target.id : player;
    const life = state.players[pid].life;
    const v = e.m ? toughness(me) : power(me);
    setLife(state, pid, v);
    become29(state, me, e.m ? { t: life } : { p: life }, 'perm', player, source.id);
    log(state, `${state.players[pid].name} scambia i punti vita (${life}) con ${e.m ? 'la costituzione' : 'la forza'} di ${nm(state, me.obj)} (${v}).`, player);
    refreshAttachments(state);
    return true;
  },
});
/** Dare un permanente a un altro giocatore. */
defineEffect({
  id: 'give29',
  resolve: ({ state, player, source, e, target }) => {
    const ts = targets29(source);
    if (e.s === 'pt') { const p = ts[0], x = tperm(state, ts[1]); if (p?.kind === 'player' && x) { takeControl(state, p.id, x); log(state, `${state.players[p.id].name} prende il controllo di ${nm(state, x.obj)}.`, player); } refreshAttachments(state); return true; }
    const x = e.s === 'self' || e.s === 'right' ? findPerm(state, source.id) : tperm(state, target);
    if (!x) return true;
    const al = alivePlayers(state);
    const to = e.s === 'right' ? al[(al.findIndex((p) => p.id === player) - 1 + al.length) % al.length].id : target?.kind === 'player' ? target.id : undefined;
    if (to !== undefined && (e.s !== 'self' || to !== source.owner)) { takeControl(state, to, x); log(state, `${state.players[to].name} prende il controllo di ${nm(state, x.obj)}.`, player); refreshAttachments(state); }
    return true;
  },
});
defineEffect({
  id: 'spell29',
  resolve: ({ state, player, target, e }) => {
    const it = target?.kind === 'stack' ? state.stack.find((i) => i.id === target.id) : undefined;
    if (!it) return true;
    if (e.s === 'unc') { it.uncounterable10 = true; log(state, `${it.source.card.name} non può essere neutralizzata.`, player); } else { const c = String(e.s); bag(it.source).col20 = c === '-' ? '' : c; log(state, `${it.source.card.name} cambia colore.`, player); }
    return true;
  },
});
/** L'effetto su chi è incantato o equipaggiato: come se fosse il bersaglio, ma senza bersagliarlo. */
defineEffect({
  id: 'host29',
  resolve: ({ state, player, source, e, item }) => { const h = host16(state, source) ?? findPerm(state, Number(source.x11?.att29 ?? -1)); if (h) resolveEffects(state, player, source, e.inner ?? [], [{ kind: 'perm', id: h.obj.id }], item); return true; },
});
defineEffect({ id: 'phaseHost29', resolve: ({ state, source }) => { const h = host16(state, source); if (h) phaseOut(state, h); return true; } });
defineEffect({
  id: 'thirdTuck29',
  resolve: ({ state, player, target, e, source }) => {
    const x = tperm(state, target);
    if (!x) return true;
    const own = state.players[x.obj.owner];
    removePermanent(state, x, 'hand');
    const i = own.hand.indexOf(x.obj);
    if (i < 0) return true;
    own.hand.splice(i, 1);
    if (e.s === 'choice') { own.library.push(x.obj); bag(source).tk29 = x.obj.id; askOpt10(state, own.id, source, { why: 'thirdTuck29', options: ['In cima', 'In fondo'], min: 1, max: 1, ai: [0] }, `dove metti ${x.obj.card.name}?`); return true; }
    if (e.s === 'shuf') { own.library.push(x.obj); shuffle16(state, own.library); } else own.library.splice(Math.min(e.n ?? 0, own.library.length), 0, x.obj);
    log(state, `${x.obj.card.name} finisce nel grimorio di ${own.name}.`, player);
    return true;
  },
  pick: ({ state, src, picks }) => { const id = Number(src?.x11?.tk29 ?? -1); for (const q of state.players) { const o = q.library.find((c) => c.id === id); if (o && picks[0] !== 1) { q.library.splice(q.library.indexOf(o), 1); q.library.unshift(o); } } return true; },
});
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^Exchange (your|target opponent's) life total with ~'s (power|toughness)$/.exec(s))) return [c9('life29', { s: 'self', m: m[2] === 'toughness' ? 1 : 0, ...(m[1] !== 'your' && { target: 'opponent' }) } as never)];
  if (s === 'Two target players exchange life totals') return [...tgt29(['target player', 'target player'])!, c9('life29', { s: 'swap2' } as never)];
  if (s === "Each player's life total becomes the number of creatures they control") return [c9('life29', { s: 'creatures' } as never)];
  if (s === "~ deals damage to each player equal to half that player's life total, rounded down") return [c9('life29', { s: 'half' } as never)];
  if ((m = /^Target player gains control of target (.+ you control)$/.exec(s))) { const t = tgt29(['target player', `target ${m[1]}`]); return t && [...t, c9('give29', { s: 'pt' } as never)]; }
  if ((m = /^Target opponent gains control of (?:another )?target (.+ you control)$/.exec(s))) { const t = tgt29(['target opponent', `${/another target/.test(s) ? 'another ' : ''}target ${m[1]}`]); return t && [...t, c9('give29', { s: 'pt' } as never)]; }
  if (s === 'The player to your right gains control of ~') return [c9('give29', { s: 'right' } as never)];
  if (s === "Target player other than ~'s owner gains control of it") return [c9('give29', { s: 'self', target: 'player' } as never)];
  if (s === "Target spell can't be countered") return [c9('spell29', { s: 'unc', target: 'spell' } as never)];
  if ((m = /^Target (?:instant or sorcery )?spell becomes (colorless|white|blue|black|red|green)$/.exec(s))) return [c9('spell29', { s: ({ colorless: '-', white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[m[1]], target: 'spell' } as never)];
  if (/^(?:Enchanted|Equipped) (?:creature|permanent) phases out$/.test(s)) return [c9('phaseHost29')];
  // "Enchanted creature gets +X/+0", "Destroy enchanted land", "Equipped creature can't be blocked this turn".
  if ((m = /\b([Ee]nchanted|[Ee]quipped) (creature|land|permanent|artifact)\b/.exec(s)) && !/\btarget\b|~|"/.test(s.replace(m[0], '')) && s.split(m[0]).length === 2) {
    const t = `${s.slice(0, m.index)}${/^[EQ]/.test(m[1]) ? 'T' : 't'}arget ${m[2]}${s.slice(m.index + m[0].length)}`;
    const r = parseEffects(`${t}.`);
    if (r?.length && r.filter(effectNeedsTarget).length === 1 && effectNeedsTarget(r[0])) return [c9('host29', { inner: r } as never)];
  }
  if ((m = /^Shuffle target (.+?) into its owner's library$/.exec(s))) { const f = filterFrom(m[1]); return f && [c9('thirdTuck29', { s: 'shuf', target: f } as never)]; }
  if ((m = /^Put target (.+?) into its owner's library (second|third|fourth|fifth) from the top$/.exec(s))) { const f = filterFrom(m[1]); return f && [c9('thirdTuck29', { s: 'nth', n: ['second', 'third', 'fourth', 'fifth'].indexOf(m[2]) + 1, target: f } as never)]; }
  if ((m = /^The owner of target (.+?) puts it on their choice of the top or bottom of their library$/.exec(s))) { const f = filterFrom(m[1]); return f && [c9('thirdTuck29', { s: 'choice', target: f } as never)]; }
  if ((m = /^Put target (.+?) you own on the bottom of your library$/.exec(s))) { const f = filterFrom(`${m[1]} you own`); return f && [c9('thirdTuck29', { s: 'nth', n: 9999, target: f } as never)]; }
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Distruzioni di gruppo
// ---------------------------------------------------------------------------------------------

interface Da { sp: string; mv?: { eq?: string; le?: string }; no?: string; w?: 'hitByMe' | 'color'; v: 'destroy' | 'exile'; clr?: string }
function doDa(state: GameState, player: PlayerId, source: CardObject, d: Da, x: number | undefined, col?: string) {
  const val = (c: string) => (c === 'X' ? x ?? 0 : evalCountOf29(state, player, c, source));
  const eq = d.mv?.eq !== undefined ? val(d.mv.eq) : undefined;
  const le = d.mv?.le !== undefined ? val(d.mv.le) : undefined;
  const hit = new Set(((st11(state).log28 as { t: number; ev: { e: string; o?: number; q?: number; to?: number; f?: string }[] } | undefined)?.ev ?? []).filter((e) => e.e === 'dmg' && e.o === source.id && e.to === undefined && e.f === 'combat').map((e) => e.q));
  const xs = state.battlefield.filter((y) => permSpec18(y, d.sp, source.id) && (eq === undefined || cmcOf(y.obj) === eq) && (le === undefined || cmcOf(y.obj) <= le) && !(d.no && (y.named?.[d.no] ?? 0) > 0) && (d.w !== 'hitByMe' || hit.has(y.controller)) && (d.w !== 'color' || (colorsOf(y.obj) as string[]).includes(col!)));
  let k = 0;
  for (const y of xs) { if (d.v === 'exile') removePermanent(state, y, 'exile'); else destroy(state, y); if (!findPerm(state, y.obj.id)) k++; }
  log(state, `${source.card.name}: ${k} permanenti ${d.v === 'exile' ? 'esiliati' : 'distrutti'}.`, player);
  if (d.clr) for (const y of state.battlefield) if (y.named?.[d.clr]) y.named[d.clr] = 0;
}
defineEffect({
  id: 'da29',
  resolve: ({ state, player, source, e, item }) => {
    const d = JSON.parse(String(e.s)) as Da;
    if (d.w === 'color') {
      const cs = ['W', 'U', 'B', 'R', 'G'];
      const v = (c: string) => state.battlefield.filter((y) => permSpec18(y, d.sp) && (colorsOf(y.obj) as string[]).includes(c)).reduce((t, y) => t + (y.controller === player ? -1 : 1), 0);
      bag(source).da29 = String(e.s);
      askOpt10(state, player, source, { why: 'da29', options: ['Bianco', 'Blu', 'Nero', 'Rosso', 'Verde'], min: 1, max: 1, ai: [cs.map((c, i) => [i, v(c)] as const).sort((a, b) => b[1] - a[1])[0][0]] }, 'quale colore?');
      return true;
    }
    doDa(state, player, source, d, item?.x);
    return true;
  },
  pick: ({ state, player, src, picks }) => { if (src) doDa(state, player, src, JSON.parse(String(src.x11?.da29)) as Da, undefined, ['W', 'U', 'B', 'R', 'G'][picks[0] ?? 0]); return true; },
});
/** "artifact, creature, and enchantment" → una descrizione. */
const grp = (t: string) => { const sp = t.replace(/, and\/or |, and | and\/or | and |, or /g, ' or ').replace(/, /g, ' or ').replace(/\b(creature|artifact|enchantment|permanent|land)s\b/g, '$1'); return spec16Ok(sp) ? sp : undefined; };
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  const mk = (d: Da): Effect[] => [c9('da29', { s: JSON.stringify(d) } as never)];
  if ((m = /^(Destroy|Exile) each (.+?) with (?:mana value X( or less)?|(?:mana value equal to|the same mana value as) (.+?))( whose controller was dealt combat damage by ~ this turn)?$/.exec(s))) {
    const sp = grp(m[2]);
    const c = m[4] ? cnt(m[4].replace(/^the sacrificed (creature|artifact|permanent)$/, "the sacrificed $1's mana value")) : 'X';
    return sp && c ? mk({ sp, mv: m[3] ? { le: c } : { eq: c }, v: m[1] === 'Exile' ? 'exile' : 'destroy', ...(m[5] && { w: 'hitByMe' as const }) }) : undefined;
  }
  if ((m = /^Destroy each (.+?) without an? ([a-z]+) counter on (?:it|~), then remove all \2 counters from all permanents$/.exec(s))) { const sp = grp(m[1]); return sp ? mk({ sp, no: m[2], clr: m[2], v: 'destroy' }) : undefined; }
  if (/^Destroy all permanents except for artifacts and lands$/.test(s)) return mk({ sp: 'nonartifact nonland', v: 'destroy' });
  if ((m = /^Destroy all (.+?)s of the color of your choice$/.exec(s))) { const sp = grp(m[1]); return sp ? mk({ sp, w: 'color', v: 'destroy' }) : undefined; }
  // "Destroy up to X target lands, where X is …": tante volte "up to" quanti sono i segnalini.
  if ((m = /^(Destroy|Return) up to X target (.+?)( to their owners' hands)?, where X is (.+)$/.exec(s))) { const f = m[2].replace(/^artifacts and\/or enchantments$/, 'artifact or enchantment').replace(/s$/, ''); const c = cnt(m[4]); return c && filterSpec(f) ? [c9('upX29', { s: JSON.stringify({ f, c, v: m[1] === 'Return' ? 'bounce' : 'destroy' }) } as never)] : undefined; }
  return undefined;
});
defineEffect({
  id: 'upX29',
  resolve: ({ state, player, source, e }) => {
    const d = JSON.parse(String(e.s)) as { f: string; c: string; v: string };
    const n = evalCountOf29(state, player, d.c, source);
    const xs = legalTargets(state, player, { kind: 'destroy', target: d.f } as Effect, source).map((t) => findPerm(state, t.id)!).filter(Boolean);
    if (n < 1 || !xs.length) return true;
    const ord = [...worstFirst(xs.filter((x) => x.controller !== player)).reverse(), ...xs.filter((x) => x.controller === player)];
    bag(source).upX29 = d.v;
    pickPerms11(state, player, source, 'upX29', ord, `quali permanenti scegli (fino a ${n})?`, 0, n, ord.flatMap((x, i) => (x.controller !== player && i < n ? [i] : [])));
    return true;
  },
  pick: ({ state, src, picks, ids }) => { for (const i of picks) { const x = findPerm(state, ids[i]); if (x) { if (src?.x11?.upX29 === 'bounce') { log(state, `${nm(state, x.obj)} torna in mano.`); removePermanent(state, x, 'hand'); } else { log(state, `${nm(state, x.obj)} viene distrutto.`); destroy(state, x); } } } return true; },
});

// ---------------------------------------------------------------------------------------------
// "La prossima magia che lanci in questo turno", abilità fino a fine turno
// ---------------------------------------------------------------------------------------------

/** Un'abilità statica o innescata concessa fino a fine turno, scritta come testo. */
const G = (t: string) => (/\bchcol23\b/.test(t) || (/\bthat creature\b/.test(t) && !/^[^,]*\ba creature\b/.test(t)) ? undefined : grantOk19(t) ? `g19:${t}` : undefined);
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  const pump = (kw: string | undefined, who: { self?: boolean; target?: string }): Effect[] | undefined => (kw ? [{ kind: 'pump', power: 0, toughness: 0, keywords: [kw as never], ...who } as Effect] : undefined);
  const EVA = /^(~|Another target .+?|Target .+?) can't be blocked this turn except by (.+)$/.exec(s);
  if (EVA) {
    const g = G(`~ can't be blocked except by ${EVA[2]}`);
    if (EVA[1] === '~') return pump(g, { self: true });
    const f = filterFrom(EVA[1].replace(/^Another target /, 'another ').replace(/^Target /, ''));
    return f ? pump(g, { target: f }) : undefined;
  }
  if ((m = /^(?:Until end of turn, )?[Tt]arget (.+?) can't be blocked by (creatures with power \d+ or less|Walls)(?: and\/or (Walls))?(?: this turn)?$/.exec(s))) { const f = filterFrom(m[1]); const a = G(`~ can't be blocked by ${m[2]}`); const b = m[3] ? G(`~ can't be blocked by ${m[3]}`) : undefined; return f && a && (!m[3] || b) ? [{ kind: 'pump', power: 0, toughness: 0, keywords: [a, b].filter(Boolean) as never[], target: f } as Effect] : undefined; }
  if ((m = /^(~|Target .+?) can attack this turn as though it didn't have defender$/.exec(s))) { const g = G("~ can attack as though it didn't have defender"); const f = m[1] === '~' ? undefined : filterFrom(m[1].slice(7)); return m[1] === '~' ? pump(g, { self: true }) : f ? pump(g, { target: f }) : undefined; }
  if (/^Creatures you control with defender can attack this turn as though they didn't have defender$/.test(s)) { const g = G("~ can attack as though it didn't have defender"); return g ? [c9('each19', { s: JSON.stringify({ who: 'you', kw: 'defender', body: 'creature' }), inner: [{ kind: 'pump', power: 0, toughness: 0, keywords: [g as never], self: true }] } as never)] : undefined; }
  if ((m = /^(?:Until end of turn, )?target (.+?) assigns combat damage equal to its toughness rather than its power$/i.exec(s))) { const f = filterFrom(m[1]); return f ? pump(G('~ assigns combat damage equal to its toughness rather than its power'), { target: f }) : undefined; }
  if ((m = /^Target (creature(?: you control)?) gains (firebending \d+) until end of turn$/.exec(s))) return pump(G(cap(m[2])), { target: filterFrom(m[1]) });
  // "Until end of turn, whenever X, E" / "Whenever X this turn, E" con ~: un'abilità di questo permanente.
  if ((m = /^Until end of turn, (when(?:ever)? [^"]+)$/.exec(s)) || (m = /^((?:Whenever|When) [^,"]+?) this turn, ([^"]+)$/.exec(s))) {
    const t = m[2] ? `${m[1]}, ${m[2]}` : cap(m[1]);
    if (!/^When/.test(t) || /\. /.test(t) || /\b(?:that creature|target creature|next)\b/.test(t.split(',')[0]) || !/~/.test(t)) return undefined;
    return pump(G(t), { self: true });
  }
  if (/^Until end of turn, creatures your opponents control lose hexproof and shroud and can't have hexproof or shroud$/.test(s)) return [c9('become29', { s: JSON.stringify({ mod: { lk: ['hexproof', 'shroud'] }, until: 'eot', who: 'group', g: 'creature an opponent controls' }) } as never)];
  if (/^Until end of turn, your opponents and creatures your opponents control with hexproof can be the targets of spells and abilities you control as though they didn't have hexproof$/.test(s)) return [c9('noHex29')];
  return undefined;
});
defineCond<{ sp: string }>({ id: 'last', read: (c) => { const m = /^the last card is ([a-z]+)$/.exec(c); return m && spec16Ok(m[1]) ? { sp: m[1] } : undefined; },
  open: ({ state, r }) => { const o = allCards(state).find((x) => x.id === Number(st11(state).lastEx29 ?? -1)); return !!o && castSpec16(o, r.sp); } });
/** "That player" = chi possiede le carte appena scelte nei cimiteri. */
defineSentence29((s) => { const m = /^The owner of those cards ([^.]+)$/.exec(s); const r = m && parseEffects(`Target player ${m[1]}.`); return m && r && r.filter(effectNeedsTarget).length === 1 && effectNeedsTarget(r[0]) ? [c9('own29', { inner: r } as never)] : undefined; });
defineEffect({ id: 'own29', resolve: ({ state, player, source, e, item }) => { const p = st11(state).own29 as PlayerId | undefined; if (p !== undefined && !state.players[p].lost) resolveEffects(state, player, source, e.inner ?? [], [{ kind: 'player', id: p }], item); return true; } });
defineEffect({ id: 'noHex29', resolve: ({ state, player }) => { st11(state).noHex29 = { p: player, t: state.turn }; log(state, `${state.players[player].name} può bersagliare gli avversari e le loro creature come se non avessero anti-malocchio.`, player); return true; } });

/** "When you next cast a X spell this turn, …". */
defineSentence29((s) => {
  const m = /^When you next cast (.+?) this turn, ([^.]+(?:\. You may choose new targets for the cop(?:y|ies))?)$/.exec(s);
  if (!m) return undefined;
  const w = m[1].replace(/^an? /, '').replace(/ ?spell(?= |$)/, '').trim();
  let mm: RegExpExecArray | null;
  let sp = w;
  let x = false;
  if ((mm = /^with \{X\} in its mana cost$/.exec(w))) { sp = ''; x = true; }
  if (sp && !spec16Ok(sp)) return undefined;
  const mk = (fx: object): Effect[] => [c9('next29', { s: JSON.stringify({ sp, ...(x && { x: true }), fx }) } as never)];
  if (/^copy (?:it|that spell)(?: and you may choose new targets for the copy|\. You may choose new targets for the copy)?$/.test(m[2])) return mk({ k: 'copy' });
  if ((mm = /^(?:it|that creature) enters with (an|two|three) additional \+1\/\+1 counters? on it$/.exec(m[2]))) return mk({ k: 'ctr', n: num(mm[1]) });
  if (/^copy it for each time you've cast your commander from the command zone this game(?:\. You may .+)?$/.test(m[2])) return mk({ k: 'copy', cmd: true });
  if (/\b(?:it|that spell|that creature|its)\b/.test(m[2])) return undefined;
  const e = parseEffects(`${cap(m[2])}.`);
  return e?.length ? mk({ k: 'eff', e }) : undefined;
});
export interface Next29 { p: PlayerId; t: number; sp: string; x?: boolean; fx: { k: 'copy' | 'ctr' | 'eff'; n?: number; cmd?: boolean; e?: Effect[] }; src: CardObject }
defineEffect({ id: 'next29', resolve: ({ state, player, source, e }) => { ((st11(state).next29 ??= []) as Next29[]).push({ ...(JSON.parse(String(e.s)) as Omit<Next29, 'p' | 't' | 'src'>), p: player, t: state.turn, src: source }); log(state, `${source.card.name}: aspetta la prossima magia di ${state.players[player].name}.`, player); return true; } });

// ---------------------------------------------------------------------------------------------
// Il resto
// ---------------------------------------------------------------------------------------------

defineEffect({
  id: 'exTopOf29',
  resolve: ({ state, target, e, source, player }) => { if (target?.kind !== 'player') return true; const q = state.players[target.id]; const os = q.library.splice(0, e.n ?? 1); q.exile.push(...os); st11(state).lastEx29 = os[0]?.id; const me = findPerm(state, source.id); if (me) ((bag(me).exw25 ??= []) as number[]).push(...os.map((o) => o.id)); log(state, `${os.map((o) => o.card.name).join(', ') || 'Niente'} esiliate dalla cima del grimorio di ${q.name}.`, player); return true; },
});
defineEffect({
  id: 'lookEx29',
  resolve: ({ state, player, target, source }) => { if (target?.kind !== 'player') return true; const q = state.players[target.id]; pickCards11(state, player, source, 'lookEx29', q.library.slice(0, 2), `quale carta di ${q.name} esili?`, 1, 1, [0]); return true; },
  pick: ({ state, picks, ids }) => { for (const q of state.players) { const o = q.library.find((c) => c.id === ids[picks[0] ?? 0]); if (o) { q.library.splice(q.library.indexOf(o), 1); q.exile.push(o); log(state, `Una carta di ${q.name} viene esiliata.`, q.id); } } return true; },
});
defineEffect({
  id: 'handBf29',
  resolve: ({ state, player, source, e, item }) => {
    const d = JSON.parse(String(e.s)) as { sp: string; eq?: string; le?: string; pt?: number; gy?: boolean; ctr?: number; many?: boolean; ch?: boolean };
    const p = state.players[player];
    const v = (c: string) => (c === 'X' ? item?.x ?? 0 : evalCountOf29(state, player, c, source));
    const ct = d.ch ? findPerm(state, source.id)?.chosenType : undefined;
    const pt = (o: CardObject) => (parseInt(o.card.power ?? '0', 10) || 0) + (parseInt(o.card.toughness ?? '0', 10) || 0);
    const cs = bestFirst([...p.hand, ...(d.gy ? p.graveyard : [])].filter((o) => (!d.sp || castSpec16(o, d.sp)) && (!d.ch || (!!ct && hasSubtype(o, ct))) && (d.eq === undefined || cmcOf(o) === v(d.eq)) && (d.le === undefined || cmcOf(o) <= v(d.le)) && (d.pt === undefined || pt(o) <= d.pt)));
    if (!cs.length) return true;
    bag(source).hb29 = d.ctr ?? 0;
    pickCards11(state, player, source, 'handBf29', cs, d.many ? 'quali carte metti sul campo?' : 'quale carta metti sul campo?', 0, d.many ? cs.length : 1, d.many ? [...cs.keys()] : [0]);
    return true;
  },
  pick: ({ state, player, src, picks, ids }) => {
    const p = state.players[player];
    for (const i of picks) { const o = [...p.hand, ...p.graveyard].find((c) => c.id === ids[i]); if (!o) continue; fromAnywhere(state, o); const x = enterBattlefield(state, o, player); const k = Number(src?.x11?.hb29 ?? 0); if (k) addPlusCounters(state, x, k); log(state, `${p.name} mette ${o.card.name} sul campo.`, player); }
    return true;
  },
});
defineEffect({
  id: 'opChoice29',
  resolve: ({ state, player, source, e }) => { // Danno a un secondo bersaglio scelto da un avversario.
    const o = opponents(state, player)[0];
    if (!o) return true;
    const ts = legalTargets(state, o.id, { kind: 'damage', n: 1, target: 'any' } as Effect, source);
    const val = (t: TargetRef) => (t.kind === 'player' ? (t.id === player ? 3 : 0) : (() => { const x = findPerm(state, t.id)!; return x.controller === player ? (toughness(x) - x.damage <= (e.n ?? 1) ? 6 + cmcOf(x.obj) : 1) : 0; })());
    const ord = ts.sort((a, b) => val(b) - val(a));
    if (!ord.length) return true;
    bag(source).opc29 = ord;
    bag(source).opcN29 = e.n ?? 1;
    askOpt10(state, o.id, source, { why: 'opChoice29', options: ord.map((t) => (t.kind === 'player' ? state.players[t.id].name : nm(state, findPerm(state, t.id)!.obj))), min: 1, max: 1, ai: [0] }, `a chi infligge ${e.n ?? 1} danni?`);
    return true;
  },
  pick: ({ state, src, picks }) => { const t = ((src?.x11?.opc29 ?? []) as TargetRef[])[picks[0] ?? 0]; if (src && t) dealDamage(state, src, t, Number(src.x11!.opcN29), hasKw(src, 'deathtouch')); return true; },
});
defineEffect({ id: 'noUntapSelf29', resolve: ({ state, source }) => { const x = findPerm(state, source.id); if (x) bag(x).noUntap14 = true; return true; } });
defineEffect({ id: 'faceUpT29', resolve: ({ state, target }) => { const x = tperm(state, target); if (x?.obj.faceDown) { x.obj.faceDown = undefined; x.obj.token = undefined; log(state, `${x.obj.card.name} viene girata a faccia in su.`, x.controller); refreshAttachments(state); } return true; } });
defineEffect({ id: 'swapHL29', resolve: ({ state, player }) => { const p = state.players[player]; [p.hand, p.library] = [p.library, p.hand]; shuffle16(state, p.library); log(state, `${p.name} scambia mano e grimorio.`, player); return true; } });
defineEffect({
  id: 'chCtr29',
  resolve: ({ state, player, source, target, e }) => { const x = tperm(state, target); if (!x) return true; bag(source).chc29x = x.obj.id; const o = String(e.s).split('|'); askOpt10(state, player, source, { why: 'chCtr29', options: o, min: 1, max: 1, ai: [0] }, `quale segnalino su ${x.obj.card.name}?`); return true; },
  pick: ({ state, src, choice, picks }) => { const x = src && findPerm(state, Number(src.x11?.chc29x ?? -1)); const k = choice.options[picks[0] ?? 0]; if (x && k) { give(state, x, k, 1); if (/^[a-z]/.test(k)) x.permKw = [...(x.permKw ?? []), k as never]; refreshAttachments(state); log(state, `${nm(state, x.obj)} prende un segnalino ${k}.`, x.controller); } return true; },
});
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^Exile the top (?:${N} )?cards? of target (player|opponent)'s library$`).exec(s))) return [c9('exTopOf29', { n: m[1] ? num(m[1]) : 1, target: m[2] } as never)];
  if (/^Look at the top two cards of target opponent's library, then exile one of them$/.test(s)) return [c9('lookEx29', { target: 'opponent' } as never)];
  if ((m = /^You may put an? (.*?)card(?: with mana value (?:(X)|equal to (.+?)|less than or equal to (.+?)))?( of the chosen type)?( with total power and toughness (\d+) or less)? (?:from your hand onto the battlefield|onto the battlefield from your hand (or graveyard)(?: with two \+1\/\+1 counters on it)?)$/.exec(s))) {
    const sp = m[1].trim();
    if (sp && !spec16Ok(sp)) return undefined;
    const eq = m[2] ? 'X' : m[3] ? cnt(m[3]) : undefined, le = m[4] ? cnt(m[4]) : undefined;
    if ((m[3] && !eq) || (m[4] && !le) || !(m[2] || m[3] || m[4] || m[5] || m[6])) return undefined;
    return [c9('handBf29', { s: JSON.stringify({ sp, ...(eq && { eq }), ...(le && { le }), ...(m[5] && { ch: true }), ...(m[7] && { pt: Number(m[7]) }), ...(m[8] && { gy: true }), ...(/with two \+1/.test(s) && { ctr: 2 }) }) } as never)];
  }
  if ((m = /^You may put an? (.+?) card with mana value (\d+|X) or less from your hand onto the battlefield$/.exec(s)) && spec16Ok(m[1])) return [c9('handBf29', { s: JSON.stringify(m[2] === 'X' ? { sp: m[1], le: 'X' } : { sp: `${m[1]} with mana value ${m[2]} or less` }) } as never)];
  if (/^Put any number of permanent cards from your hand onto the battlefield$/.test(s)) return [c9('handBf29', { s: JSON.stringify({ sp: 'permanent', many: true }) } as never)];
  if ((m = /^~ deals (\d+) damage to any target and (\d+) damage to any target of an opponent's choice$/.exec(s))) return [{ kind: 'damage', n: Number(m[1]), target: 'any' }, c9('opChoice29', { n: Number(m[2]) } as never)];
  if (/^~ doesn't untap during your next untap step$/.test(s)) return [c9('noUntapSelf29')];
  if ((m = /^(.+?) and doesn't untap during your next untap step$/.exec(s)) && /^~ /.test(m[1])) { const r = parseEffects(`${m[1]}.`); return r && [...r, c9('noUntapSelf29')]; }
  if (/^Turn target face-down creature(?: you control)? face up$/.test(s)) { const f = filterFrom(/you control/.test(s) ? 'face-down creature you control' : 'face-down creature'); return f ? [c9('faceUpT29', { target: f } as never)] : undefined; }
  if (/^Exchange your hand and library, then shuffle$/.test(s)) return [c9('swapHL29')];
  if ((m = /^Put your choice of (.+?) counters? on (?:it|target (.+?))$/.exec(s)) && m[2]) { const o = m[1].split(/,? or |, /).map((k) => k.replace(/^an? /, '').replace(/ counter$/, '')); const f = filterFrom(m[2]); return f && o.every((k) => /^[a-z ]+$/.test(k)) ? [c9('chCtr29', { s: o.join('|'), target: f } as never)] : undefined; }
  if ((m = /^Put (an? .+?) counter or (an? .+?) counter on target (.+)$/.exec(s))) { const f = filterFrom(m[3]); const o = [m[1], m[2]].map((k) => k.replace(/^an? /, '')); return f && o.every((k) => /^[+-]1\/[+-]1$|^[a-z ]+$/.test(k)) ? [c9('chCtr29', { s: o.join('|'), target: f } as never)] : undefined; }
  if ((m = /^Support (\d+)$/.exec(s))) return parseEffects(`Put a +1/+1 counter on each of up to ${['', 'one', 'two', 'three', 'four', 'five'][Number(m[1])]} other target creatures.`);
  if (/^Flip a coin$/.test(s)) return parseEffects('Flip a coin. If you win the flip, you gain 0 life.');
  if ((m = /^Proliferate X times, where X is (.+)$/.exec(s))) { const c = cnt(m[1]); return c ? [c9('prolX29', { s: c } as never)] : undefined; }
  if (/^Transform target Incubator token you control$/.test(s)) return undefined;
  if ((m = /^(?:Until end of turn, )?(~ and each other creature with the same name as it|creatures you control named ~) gets? ([+-]\d+)\/([+-]\d+) until end of turn$/i.exec(s))) return [c9('named29', { n: Number(m[2]), m: Number(m[3]), s: /you control/.test(m[1]) ? 'you' : 'all' } as never)];
  if (/^Creatures named ~ can't be blocked this turn$/.test(s)) return [c9('named29', { n: 0, m: 0, s: 'unb' } as never)];
  return undefined;
});
defineEffect({ id: 'prolX29', resolve: ({ state, player, source, e, item }) => { const n = evalCountOf29(state, player, String(e.s), source); const one = parseEffects('Proliferate.'); for (let i = 0; i < Math.min(n, 30); i++) if (one) resolveEffects(state, player, source, structuredClone(one), [], item); return true; } });
defineEffect({ id: 'named29', resolve: ({ state, player, source, e }) => { for (const x of state.battlefield) if (isCreature(x.obj) && named32(x.obj, source.card.name) && (e.s !== 'you' || x.controller === player)) { addTemp(x, e.n ?? 0, e.m ?? 0); if (e.s === 'unb') resolveEffects(state, player, source, [c9('unblockable', { target: 'creature' } as never)], [{ kind: 'perm', id: x.obj.id }]); } refreshAttachments(state); return true; } });

// Due soggetti in una frase: "Return ~ and target creature you control to their owner's hand".
defineFirst29((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^(Return|Put|Shuffle) ~ and (target [^,]+?) (to|into|on top of) their owners?' (hands?|librar(?:y|ies))(, then those players shuffle(?: their libraries)?)?$/.exec(s)) || (m = /^(Return|Put|Shuffle) ~ and (target [^,]+?) (to|into|on top of) their owner's (hand|library)()$/.exec(s))) {
    const lib = /librar/.test(m[4]);
    const a = lib ? 'Shuffle ~ into its owner\'s library.' : "Return ~ to its owner's hand.";
    const b = lib ? `Shuffle ${m[2]} into its owner's library.` : `Return ${m[2]} to its owner's hand.`;
    if (lib && m[3] === 'on top of' && !m[5]) return undefined;
    const x = parseEffects(b), y = parseEffects(a);
    return x && y ? [...x, ...y] : undefined;
  }
  if ((m = /^~ and up to one other target creature each (get|gain) (.+)$/.exec(s))) { const x = parseEffects(`~ ${m[1]}s ${m[2]}.`), y = parseEffects(`Another target creature ${m[1]}s ${m[2]}.`); return x && y ? [...x, ...y] : undefined; }
  return undefined;
});
/** Il valore di mana della carta (o della creatura) esiliata come costo. */
defineCount<object>({ id: 'excMv', read: (c) => (c === 'the mana value paid by exile' ? {} : undefined), value: ({ state }) => Number(st11(state).excMv29 ?? 0) });
definePre29((t) => (/\b[Ee]xile (?!~)/.test(t) ? t : t.replace(/\bthe exiled (?:card|creature|permanent)'s mana value\b|\bthe mana value of the exiled (?:card|creature)\b/g, 'the mana value paid by exile')));
definePre29((t) => t
  .replace(/((?:from (?:an opponent's|a player's) graveyard)[^.]*\. )(?:Then t|T)hat player /, '$1The owner of those cards ')
  .replace(/(with mana value X from (?:your|a) graveyard\. Create a token that's a copy of )it\b/, '$1the exiled card')
  .replace(/^You take the initiative, /, 'You take the initiative. You ')
  .replace(/(^|\. )Until end of turn, ([^."]+? each opponent) /g, '$1$2 '));

/** La X che l'IA sceglie quando l'effetto vuole un valore esatto ("with mana value X"): quella della carta o del bersaglio migliore. */
export function wantX29(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility, max: number, targets: TargetRef[]): number {
  for (const [i, e] of ab.effects.filter(effectNeedsTarget).entries()) {
    const f = String((e as { target?: string }).target ?? (e as { filter?: string }).filter ?? '');
    const r = f.startsWith('29|') ? filterSpec(f)?.f29?.find((y) => y.id === 'xeq') : undefined;
    const x = r && tperm(state, targets[i]);
    if (r && x) return Math.min(max, (r.r as { w: string }).w === 'power' ? power(x) : cmcOf(x.obj));
  }
  for (const e of ab.effects) {
    if (e.kind !== 'c9' || !/^(?:gy29|bc29|handBf29|da29)$/.test(e.id)) continue;
    const d = JSON.parse(String(e.s)) as Gy & { g?: Gy; eq?: string };
    const g = e.id === 'bc29' ? d.g : d;
    if (e.id === 'handBf29' ? d.eq !== 'X' : g?.mv?.eq !== 'X') continue;
    const vals = e.id === 'handBf29' ? state.players[player].hand.filter((o) => !d.sp || castSpec16(o, d.sp)).map(cmcOf)
      : e.id === 'da29' ? state.battlefield.filter((x) => x.controller !== player && permSpec18(x, d.sp ?? '')).map((x) => cmcOf(x.obj)) : [...Array(max + 1).keys()].filter((x) => gyCands(state, player, perm.obj, g!, x).length);
    const ok = vals.filter((v) => v <= max);
    if (ok.length) return Math.max(...ok);
  }
  return max;
}
