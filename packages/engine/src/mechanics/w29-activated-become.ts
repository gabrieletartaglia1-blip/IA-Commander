/**
 * Ondata 29: permanenti che diventano altro (tipi, colori, forza e costituzione base, abilità) per una
 * durata qualsiasi: fino a fine turno, fino al tuo prossimo turno, finché ~ resta TAPpato, per sempre.
 *
 * Ogni cambiamento è una voce di `mods29`; la carta del permanente si ricostruisce da quella vera
 * applicando le voci in ordine, così quando una finisce le altre restano (`apply29`).
 */
import { TSELF31 } from './w31-trigself-hook.ts';
import type { Card } from '@iac/cards';
import { KWLINE20, cnt19, filterFrom, filterSpec, grantOk19, parseKeywordList } from '../abilities.ts';
import type { Effect, Keyword } from '../abilities.ts';
import { bag, evalCount, findPerm, host16, isCreature, itPerm16, log, newTokens28, nm, resolveEffects, refreshAttachments, specMatches, st11 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { X_N } from '../text.ts';
import { ownCard } from './become-copy.ts';
import { c9, defineEffect, defineFirst29, definePre29, defineSentence29 } from './w29-reg-activated.ts';

export interface Mod29 {
  p?: number; t?: number;
  /** Forza e/o costituzione contate quando l'effetto si risolve. */
  cnt?: { c: string; pt: 'p' | 't' | 'pt' };
  /** Tipi di carta che diventa; `keep` = conserva gli altri. */
  types?: string[]; keep?: boolean;
  /** Sottotipi; `keepSubs` = in aggiunta. */
  subs?: string[]; keepSubs?: boolean;
  sup?: string[];
  cols?: string; keepCols?: boolean;
  kws?: Keyword[]; lk?: Keyword[]; txt?: string[];
  lose?: boolean;
  /** Ondata 31: perde le parole chiave che cominciano così (protezione, egida), scritte sulla carta. */
  rm31?: string[];
  /** Perde tutti i sottotipi (e il supertipo «base» resta). */
  dropSubs31?: boolean;
  /** Perde questo supertipo (Snow). */
  dropSup31?: string;
  /** "that's no longer an Equipment". */
  drop?: string;
  /** Tutti i tipi di creatura / nessuno. */
  allCt?: boolean; noCt?: boolean;
  pump?: [number, number];
  /** Diventa una copia di questa carta (le eccezioni sono già dentro). */
  cp?: Card;
}
export type Until29 = 'eot' | 'next' | 'upkeep' | 'tapped' | 'eoc' | 'perm' | `ctr:${string}` | `${string}31`;
interface Entry { id: number; mod: Mod29; until: Until29; by: PlayerId; src: number; turn: number }
interface Rec { base: Card; card: Card; key: string; tok?: NonNullable<CardObject['token']>; tl?: string | null }

const NONCREATURE_SUBS = /^(?:Plains|Island|Swamp|Mountain|Forest|Desert|Gate|Cave|Town|Sphere|Planet|Locus|Lair|Mine|Tower|Equipment|Vehicle|Food|Clue|Treasure|Blood|Map|Gold|Powerstone|Fortification|Contraption|Spacecraft|Aura|Saga|Curse|Shrine|Class|Case|Room|Background|Role|Cartouche|Rune|Urza’s|Urza's|Power-Plant)$/;
const CARD_TYPES = ['Artifact', 'Creature', 'Enchantment', 'Land', 'Planeswalker', 'Battle', 'Kindred', 'Tribal'];

const list = (state: GameState) => ((st11(state).mods29 ??= []) as Entry[]);
const BUILT = new Map<string, Card>();

function newType(tl: string, m: Mod29): string {
  const [left, right] = tl.split(' // ')[0].split(' — ');
  let l = left.split(' ');
  let r = (right ?? '').split(' ').filter(Boolean);
  if (m.types) {
    if (!m.keep) {
      l = l.filter((w) => !CARD_TYPES.includes(w));
      r = r.filter((w) => (!NONCREATURE_SUBS.test(w) ? true : false));
    }
    for (const t of m.types) if (!l.includes(t)) { if (t === 'Creature') l.push(t); else l.splice(l.findIndex((w) => CARD_TYPES.includes(w)) < 0 ? l.length : l.findIndex((w) => CARD_TYPES.includes(w)), 0, t); }
  }
  for (const s of m.sup ?? []) if (!l.includes(s)) l.unshift(s);
  if (m.subs && !m.keepSubs) r = r.filter((w) => NONCREATURE_SUBS.test(w));
  if (m.noCt) r = r.filter((w) => NONCREATURE_SUBS.test(w));
  if (m.drop) r = r.filter((w) => w !== m.drop);
  if (m.dropSubs31) r = [];
  if (m.dropSup31) l = l.filter((w) => w !== m.dropSup31);
  for (const s of m.subs ?? []) if (!r.includes(s)) r.push(s);
  return `${l.join(' ')}${r.length ? ` — ${r.join(' ')}` : ''}`;
}
const lines = (m: Mod29, name: string) => [
  ...(m.allCt ? ['Changeling'] : []),
  ...(m.kws ?? []).map((k) => k.charAt(0).toUpperCase() + k.slice(1)),
  ...(m.txt ?? []).map((t) => `${t.replaceAll('~', name)}${KWLINE20.test(t) || /[."]$/.test(t) ? '' : '.'}`),
];
export function build(base: Card, mods: Mod29[]): Card {
  const key = `${base.id}|${base.name}|${base.typeLine}|${base.oracleText}|${JSON.stringify(mods)}`;
  const hit = BUILT.get(key);
  if (hit) return hit;
  let f = { typeLine: base.faces?.[0]?.typeLine ?? base.typeLine, oracleText: base.faces?.[0]?.oracleText ?? base.oracleText };
  let colors = [...base.colors];
  let power = base.faces?.[0]?.power ?? base.power, toughness = base.faces?.[0]?.toughness ?? base.toughness;
  let name = base.faces?.[0]?.name ?? base.name;
  const copied = mods.filter((m) => m.cp).pop()?.cp;
  for (const m of mods) {
    if (m.cp) { f = { typeLine: m.cp.typeLine, oracleText: m.cp.oracleText }; colors = [...m.cp.colors]; power = m.cp.power; toughness = m.cp.toughness; name = m.cp.name; continue; }
    f = { typeLine: newType(f.typeLine, m), oracleText: [m.lose ? '' : m.noCt ? f.oracleText.replace(/(^|\n)Changeling[^\n]*/, '') : f.oracleText, ...lines(m, name)].filter(Boolean).join('\n') };
    if (m.rm31) f.oracleText = f.oracleText.split('\n').map((l) => { const ps = l.replace(/ ?\([^)]*\)/g, '').split(/[,;] /); return ps.every((q) => /^[A-Za-z][a-z ]*(?:from .+|\{.+\}| \d+)?\.?$/.test(q)) ? ps.filter((q) => !m.rm31!.some((k) => q.toLowerCase().startsWith(k))).join(', ') : l; }).filter(Boolean).join('\n');
    if (m.cols !== undefined) colors = (m.keepCols ? [...new Set([...colors, ...m.cols])] : [...m.cols]) as Card['colors'];
    if (m.p !== undefined) power = String(m.p);
    if (m.t !== undefined) toughness = String(m.t);
  }
  const card: Card = { ...base, ...(copied && { ...copied, image: copied.image ?? base.image }), ...f, name: copied ? copied.name : base.name, colors, power, toughness, id: `${base.id}:m29:${BUILT.size}` };
  if (base.faces?.length && !copied) card.faces = [{ ...base.faces[0], ...f, colors, power, toughness } as NonNullable<Card['faces']>[0], ...base.faces.slice(1)];
  if (BUILT.size > 2000) BUILT.clear();
  BUILT.set(key, card);
  return card;
}

/** Ricostruisce la carta dei permanenti cambiati (chiamata da refreshAttachments). */
export function apply29(state: GameState) {
  const all = st11(state).mods29 as Entry[] | undefined;
  if (!all?.length && !st11(state).any29) return;
  const alive = (all ?? []).filter((e) => {
    const x = findPerm(state, e.id);
    if (!x) return false;
    if (e.until === 'tapped') return !!findPerm(state, e.src)?.tapped;
    if (e.until === 'eoc') return state.step === 'attack' || state.step === 'block';
    if (e.until.endsWith('31')) return !!TSELF31.alive?.(state, e);
    if (e.until.startsWith('ctr:')) return (x.named?.[e.until.slice(4)] ?? 0) > 0;
    return true;
  });
  st11(state).mods29 = alive;
  st11(state).any29 = alive.length > 0;
  for (const x of state.battlefield) {
    const mods = alive.filter((e) => e.id === x.obj.id).map((e) => e.mod);
    const rec = x.obj.x11?.b29 as Rec | undefined;
    if (!mods.length && !rec) continue;
    const cur = ownCard(x.obj);
    const mine = rec && cur === rec.card;
    if (!mods.length) {
      if (mine) { x.obj.card = rec.base; if (x.obj.orig10 === rec.base) x.obj.orig10 = undefined; }
      if (rec?.tok) x.obj.token = rec.tok;
      if (rec && rec.tl !== undefined) { if (rec.tl === null) delete x.obj.x11!.tl; else x.obj.x11!.tl = rec.tl; }
      delete x.obj.x11!.b29;
      if (x.x11) delete x.x11.base29;
      continue;
    }
    const key = JSON.stringify(mods);
    if (mine && rec.key === key) continue;
    const base = mine ? rec.base : cur;
    const tok = rec?.tok ?? x.obj.token;
    const isTok = !!(x.obj.token || x.obj.isToken);
    const tl0 = rec?.tl !== undefined ? rec.tl : ((x.obj.x11?.tl as string | undefined) ?? null);
    const card = build(base, mods);
    x.obj.card = card;
    if (!isTok) x.obj.orig10 ??= base;
    if (tok) {
      let ks = [...tok.keywords];
      let colors = [...tok.colors];
      for (const m of mods) { if (m.lose) ks = []; ks.push(...(m.kws ?? []), ...(m.allCt ? ['changeling' as Keyword] : [])); if (m.cols !== undefined) colors = (m.keepCols ? [...new Set([...colors, ...m.cols])] : [...m.cols]) as typeof colors; }
      x.obj.token = { ...tok, keywords: ks, colors };
      let tl = tl0 ?? (/^Token Creature/.test(base.typeLine) ? base.typeLine : `Token Creature — ${base.name.replace(/ \(pedina\)$/, '')}`);
      for (const m of mods) tl = newType(tl, m);
      bag(x.obj).tl = tl;
    }
    bag(x.obj).b29 = { base, card, key, ...(tok && { tok, tl: tl0 }) } satisfies Rec;
    // Forza e costituzione base: l'ultima voce che le fissa vince.
    let p: number | undefined, t: number | undefined;
    for (const m of mods) { if (m.cp) p = t = undefined; p = m.p ?? p; t = m.t ?? t; }
    if (p === undefined && t === undefined) { if (x.x11) delete x.x11.base29; } else {
      const pt = (v: string | undefined) => { const n = parseInt(v ?? '0', 10); return Number.isFinite(n) ? n : 0; };
      bag(x).base29 = { p: p ?? tok?.power ?? x.dyn?.power ?? pt(card.power), t: t ?? tok?.toughness ?? x.dyn?.toughness ?? pt(card.toughness) };
    }
  }
}
/** Le abilità che le voci fanno perdere (dopo il calcolo dei bonus). */
export function lost29(state: GameState) {
  // In ordine: un'abilità persa e poi ottenuta di nuovo c'è, e viceversa.
  const lost = new Map<number, Set<Keyword>>();
  for (const e of (st11(state).mods29 ?? []) as Entry[]) {
    const l = lost.get(e.id) ?? new Set<Keyword>();
    for (const k of e.mod.kws ?? []) l.delete(k);
    for (const k of e.mod.lk ?? []) l.add(k);
    lost.set(e.id, l);
  }
  for (const [id, l] of lost) { const x = l.size ? findPerm(state, id) : undefined; if (x) bag(x.obj).lostKw = [...new Set([...((x.obj.x11?.lostKw ?? []) as Keyword[]), ...l])]; }
}
/** Bonus numerici con una durata diversa dalla fine del turno. */
export function bonus29(state: GameState, add: (id: number, b: { power: number; toughness: number; keywords: Keyword[] }) => void) {
  for (const x of state.battlefield) for (const [k, n] of Object.entries(x.named ?? {})) { const m = n > 0 ? /^([+-]\d+)\/([+-]\d+)$/.exec(k) : null; if (m) add(x.obj.id, { power: n * Number(m[1]), toughness: n * Number(m[2]), keywords: [] }); }
  for (const e of (st11(state).mods29 ?? []) as Entry[]) if (e.mod.pump) add(e.id, { power: e.mod.pump[0], toughness: e.mod.pump[1], keywords: [] });
}
/** Fine turno: finiscono gli effetti "fino a fine turno". */
export function endTurn29(state: GameState) {
  const l = st11(state).mods29 as Entry[] | undefined;
  if (l?.length) st11(state).mods29 = l.filter((e) => e.until !== 'eot' && e.until !== 'eoc');
}
/** Inizio del turno di `player`: finiscono gli effetti "fino al tuo prossimo turno". */
export function startTurn29(state: GameState, player: PlayerId) {
  const l = st11(state).mods29 as Entry[] | undefined;
  if (l?.length) { st11(state).mods29 = l.filter((e) => !((e.until === 'next' || e.until === 'upkeep') && e.by === player && e.turn !== state.turn)); refreshAttachments(state); }
}

/** Aggiunge un cambiamento a un permanente. */
export function become29(state: GameState, x: Permanent, mod: Mod29, until: Until29, by: PlayerId, src: number) {
  if (mod.types?.includes('Creature') && !isCreature(x.obj) && x.attachedTo !== undefined) x.attachedTo = undefined;
  list(state).push({ id: x.obj.id, mod, until, by, src, turn: state.turn });
  st11(state).any29 = true;
}

interface Data { mod: Mod29; until: Until29; who: 'self' | 'it' | 'host' | 'target' | 'group'; g?: string; if?: 'noncreature'; kwCond?: string }
defineEffect({
  id: 'become29',
  resolve: ({ state, player, source, e, target, item }) => {
    const d = JSON.parse(String(e.s)) as Data;
    const xs = d.who === 'group' ? state.battlefield.filter((x) => specMatches(x, filterSpec(d.g!), player, source))
      : [d.who === 'self' ? findPerm(state, source.id) : d.who === 'host' ? host16(state, source) : d.who === 'it' ? itPerm16(state, source, item) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined];
    for (const x of xs) {
      if (!x || (d.if === 'noncreature' && isCreature(x.obj))) continue;
      const mod = { ...d.mod };
      if (mod.txt?.some((t) => /the chosen color/.test(t))) {
        const c = (findPerm(state, source.id)?.chosenColor ?? source.x11?.chc29) as string | undefined;
        const w = c && Object.keys(COL).find((k) => COL[k] === c);
        mod.txt = mod.txt.flatMap((t) => (!/the chosen color/.test(t) ? [t] : w ? [t.replace('the chosen color', w)] : []));
      }
      if (mod.p === X_N) mod.p = Math.max(0, e.n ?? 0);
      if (mod.t === X_N) mod.t = Math.max(0, e.n ?? 0);
      if (mod.cnt) {
        const n = Math.max(0, mod.cnt.c === 'mv29' ? x.obj.card.cmc : evalCount(state, player, mod.cnt.c));
        if (mod.cnt.pt !== 't') mod.p = n;
        if (mod.cnt.pt !== 'p') mod.t = n;
        delete mod.cnt;
      }
      become29(state, x, mod, d.until, player, source.id);
      log(state, `${nm(state, x.obj)} cambia${mod.p !== undefined && mod.t !== undefined ? ` (${mod.p}/${mod.t})` : ''}${d.until === 'eot' ? ' fino a fine turno' : ''}.`, player);
    }
    refreshAttachments(state);
    return true;
  },
});
/** Bonus a un permanente fino al tuo prossimo turno e simili passano da qui; quelli fino a fine turno restano `pump`. */
export const mod29 = (who: Data['who'], mod: Mod29, until: Until29, extra: { g?: string; target?: string; n?: number; if?: 'noncreature' } = {}): Effect =>
  c9('become29', { s: JSON.stringify({ mod, until, who, ...(extra.g && { g: extra.g }), ...(extra.if && { if: extra.if }) }), ...(extra.target && { target: extra.target }), ...(extra.n !== undefined && { n: extra.n }) } as never);

// ---------------------------------------------------------------------------------------------
// Lettura
// ---------------------------------------------------------------------------------------------

const COL: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G', colorless: '' };
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

/** "flying, haste, and "~ can't block"": parole chiave e righe di testo. */
export function abilities29(s: string): { kws: Keyword[]; txt: string[] } | undefined {
  const txt: string[] = [];
  let rest = s.replace(/"([^"]+)"/g, (_x, q: string) => { txt.push(q.replace(/[.,]$/, '')); return '@'; });
  rest = rest.replace(/@/g, '').replace(/,? and\s*$/, '').replace(/^\s*(?:and )?/, '').replace(/[,\s]+$/, '').trim();
  const kws: Keyword[] = [];
  for (const k of rest.split(/,? and |, /).map((x) => x.trim()).filter(Boolean)) {
    const l = parseKeywordList(k);
    if (l) kws.push(...l);
    else if (KWLINE20.test(cap(k))) txt.push(cap(k));
    else return undefined;
  }
  for (const t of txt) if (/\b(?:chosen|your choice)\b|\b[Tt]hat (?:color|permanent|creature's colors)/.test(t.replace(/^Protection from the chosen color$/, '')) || !(t === 'Protection from the chosen color' || grantOk19(t))) return undefined;
  return kws.length + txt.length ? { kws, txt } : undefined;
}

/** La descrizione dopo "becomes": tipi, colori, P/T e abilità. */
export function typePhrase(s0: string): { mod: Mod29; rest: string; x: boolean } | undefined {
  let s = s0;
  const mod: Mod29 = {};
  let x = false;
  let m: RegExpExecArray | null;
  const eat = (re: RegExp) => { m = re.exec(s); if (m) s = s.slice(m[0].length); return m; };
  const inAdd = / in addition to its other (colors and types|creature types|types|colors)/.exec(s);
  const cut = (n: string) => (n === 'X' ? ((x = true), X_N) : Number(n));
  eat(/^(?:an? )/);
  if (eat(/^legendary /)) mod.sup = ['Legendary'];
  if (eat(/^(\d+|X)\/(\d+|X) /)) { mod.p = cut(m![1]); mod.t = cut(m![2]); }
  if (eat(/^legendary /)) mod.sup = ['Legendary'];
  if (eat(/^((?:white|blue|black|red|green|colorless)(?:(?:, and |, | and )(?:white|blue|black|red|green))*)(?= |$)/)) { mod.cols = m![1].split(/, and |, | and /).map((c) => COL[c]).join(''); s = s.replace(/^ /, ''); }
  const types: string[] = [];
  const subs: string[] = [];
  while (eat(/^(artifact|enchantment|land|creature|legendary|[A-Z][A-Za-z'-]+)(?=[ ,.]|$) ?/)) { const w = m![1]; if (w === 'legendary') (mod.sup ??= []).push('Legendary'); else if (/^[a-z]/.test(w)) types.push(cap(w)); else subs.push(w); }
  if (!types.length && !subs.length && mod.cols === undefined) return undefined;
  // "land creature": conserva la terra e i suoi tipi (vedi definePre29).
  if (types.includes('Land') && types.includes('Creature')) { types.splice(types.indexOf('Land'), 1); mod.keep = true; }
  if (types.length) mod.types = types;
  if (subs.length) mod.subs = subs;
  s = s.replace(/^ /, '');
  let inA = !!eat(/^ ?in addition to its other (?:colors and types|creature types|types|colors)/);
  if (eat(/^,? ?with base power and toughness (\d+|X)\/(\d+|X)/)) { mod.p = cut(m![1]); mod.t = cut(m![2]); }
  else if (eat(/^,? ?with (?:base )?power and (?:base )?toughness each equal to its mana value/)) mod.cnt = { c: 'mv29', pt: 'pt' };
  // Abilità: ", flying, and haste", "with trample", "with haste and "…"".
  const ab = /^ ?(?:with |, (?=(?:flying|trample|haste|vigilance|lifelink)\b))((?:"[^"]*"|[^".])*?)(?= in addition to its other|, where X|, and (?:gains|gets|loses|has|is)\b| and (?:gains|gets|loses)\b| that's |$)/.exec(s);
  if (ab && ab[1]) {
    const a = abilities29(ab[1]);
    if (!a) return undefined;
    if (a.kws.length) mod.kws = a.kws;
    if (a.txt.length) mod.txt = a.txt;
    s = s.slice(ab[0].length);
  }
  if (eat(/^ ?in addition to its other (?:colors and types|creature types|types|colors)/)) inA = true;
  if (inA !== !!inAdd) return undefined;
  if (inA) { mod.keep = true; mod.keepSubs = true; if (inAdd![1].startsWith('colors')) mod.keepCols = true; }
  if (eat(/^ ?that's still an? (?:planeswalker|land|artifact|enchantment)/)) mod.keep = true;
  if (eat(/^ ?that's no longer an? (Equipment|Vehicle)/)) mod.drop = m![1];
  return { mod, rest: s, x };
}

export function parseBecome29(s0: string): Effect[] | undefined {
  let s = s0;
  let until: Until29 = 'perm';
  let m: RegExpExecArray | null;
  if (/ becomes? a copy | becomes? (?:prepared|saddled|the monarch|tapped|untapped|blocked|unblocked)\b/.test(s.replace(/"[^"]*"/g, ''))) return undefined;
  let still = false;
  // "It's still a land." in coda.
  if ((m = /\.? (?:It's|That's|They're) still (?:an? )?(?:[A-Z][a-z]+ )?(?:lands?|artifacts?|enchantments?|planeswalkers?)$/.exec(s))) { still = true; s = s.slice(0, m.index); }
  let xc: ReturnType<typeof cnt19>;
  const take = (re: RegExp, u: Until29) => { if (until === 'perm' && re.test(s)) { until = u; s = s.replace(re, '').trim(); if (/^[a-z]/.test(s)) s = cap(s); } };
  take(/^Until end of turn, /, 'eot');
  take(/^Until your next turn, /, 'next');
  take(/^Until your next upkeep, /, 'upkeep');
  take(/^For as long as ~ remains tapped, /, 'tapped');
  if ((m = /, where X is ([^".]+)$/.exec(s))) { xc = cnt19(m[1]); if (!xc) return undefined; s = s.slice(0, m.index); }
  take(/ until end of turn$/, 'eot');
  take(/ until your next turn$/, 'next');
  take(/ until end of combat$/, 'eoc');
  take(/ for as long as ~ remains tapped$/, 'tapped');
  if (/ until | for as long as |\btoday\b/.test(s.replace(/"[^"]*"/g, ''))) return undefined;
  // Condizione "If ~ isn't a creature, it becomes …".
  let ifNc = false;
  if ((m = /^If it's not a creature, it (?=becomes)/.exec(s))) { ifNc = true; s = `It ${s.slice(m[0].length)}`; }
  if ((m = /^For as long as (?:that creature|it) has an? ([a-z]+) counter on it, it's (an? .+)$/.exec(s))) { until = `ctr:${m[1]}`; s = `It becomes ${m[2]}`; }
  if ((m = /^If ~ isn't a creature, (?:it|~) /.exec(s))) { ifNc = true; s = `~ ${s.slice(m[0].length)}`; }
  // Chi cambia.
  let who: Data['who'];
  let target: string | undefined;
  let g: string | undefined;
  const V = '(?=(?:becomes?|gets?|gains?|has|have|loses?|is|are) )';
  if ((m = /^~ (?!and )/.exec(s))) who = 'self';
  else if ((m = new RegExp(`^(?:It|That (?:creature|land|artifact|permanent|token|Vehicle)) ${V}`).exec(s))) who = 'it';
  else if ((m = new RegExp(`^(?:Enchanted|Equipped) (?:creature|land|permanent|artifact|Forest|Island|Swamp|Mountain|Plains) ${V}`).exec(s))) who = 'host';
  else if ((m = new RegExp(`^(?:Up to one |Another |Up to one other )?[Tt]arget (.+?) ${V}`).exec(s))) {
    who = 'target';
    target = filterFrom(`${/^Another|other/.test(m[0]) ? 'another ' : ''}${m[1]}`);
    if (!target) return undefined;
  } else if ((m = new RegExp(`^Each (.+?) ${V}`).exec(s))) { who = 'group'; g = m[1]; } else if ((m = new RegExp(`^((?:Other )?(?:[a-z-]+ )?(?:creature|artifact|land|enchantment)s? you control) ${V}`, 'i').exec(s))) {
    who = 'group';
    g = m[1].replace(/^([A-Z])/, (c) => c.toLowerCase()).replace(/\b(creature|artifact|land|enchantment)s\b/, '$1');
  } else if ((m = new RegExp(`^([A-Z][a-z]+) and ([A-Z][a-z]+?)s? you control ${V}`).exec(s))) { who = 'group'; g = `${m[1]} or ${m[2]} you control`; } else return undefined;
  if (g !== undefined && !filterSpec(g)) return undefined;
  s = s.slice(m[0].length);
  // Cosa succede, un pezzo per volta.
  let mod: Mod29 = {};
  let x = false;
  let became = false;
  for (let i = 0; i < 6 && s; i++) {
    s = s.replace(/^,? ?(?:and )?/, '');
    if (!s) break;
    let k: RegExpExecArray | null;
    if ((k = /^(?:becomes?|is|are) (?=(?:an? |red|blue|black|green|white|colorless|artifacts?\b|creatures?\b))/.exec(s))) {
      const t = typePhrase(s.slice(k[0].length).replace(/^(?:colorless )?creatures\b/, 'creature').replace(/\bcreatures(?= |$)/, 'creature').replace(/\btheir other\b/, 'its other'));
      if (!t || became) return undefined;
      became = true;
      x ||= t.x;
      mod = { ...mod, ...t.mod };
      s = t.rest;
    } else if ((k = /^gets? ([+-]\d+)\/([+-]\d+)(?=,| and |$)/.exec(s))) { mod.pump = [Number(k[1]), Number(k[2])]; s = s.slice(k[0].length); } else if ((k = /^(?:has|have) base power and toughness (\d+|X)\/(\d+|X)(?=,| and |$)/.exec(s)) || (k = /^base power and toughness (\d+|X)\/(\d+|X)(?=,| and |$)/.exec(s))) {
      mod.p = k[1] === 'X' ? X_N : Number(k[1]); mod.t = k[2] === 'X' ? X_N : Number(k[2]); if (k[1] === 'X' || k[2] === 'X') x = true; s = s.slice(k[0].length);
    } else if ((k = /^(?:has|have) base (?:power and base toughness|power and toughness) each equal to its mana value/.exec(s))) { mod.cnt = { c: 'mv29', pt: 'pt' }; s = s.slice(k[0].length); } else if ((k = /^(?:has|have) base (power|toughness) (\d+)(?=,| and |$)/.exec(s))) { if (k[1] === 'power') mod.p = Number(k[2]); else mod.t = Number(k[2]); s = s.slice(k[0].length); } else if ((k = /^loses? all (?:other )?abilities(?=,| and |$)/.exec(s))) { mod.lose = true; s = s.slice(k[0].length); } else if ((k = /^loses? ([a-z]+(?: strike)?)(?=,| and |$)/.exec(s)) && parseKeywordList(k[1])) { mod.lk = [...(mod.lk ?? []), ...parseKeywordList(k[1])!]; s = s.slice(k[0].length); } else if ((k = /^loses? all creature types$/.exec(s))) { mod.noCt = true; s = ''; } else if ((k = /^gains? all creature types$/.exec(s))) { mod.allCt = true; s = ''; } else if ((k = /^(?:gains?|has|have) ((?:"[^"]*"|[^".])+?)(?=,? and (?:becomes?|gets?|loses?|has base|is an?)\b|$)/.exec(s))) {
      const a = abilities29(k[1]);
      if (!a) return undefined;
      mod.kws = [...(mod.kws ?? []), ...a.kws];
      mod.txt = [...(mod.txt ?? []), ...a.txt];
      s = s.slice(k[0].length);
    } else return undefined;
  }
  if (s || !Object.keys(mod).length) return undefined;
  if (still && mod.types) mod.keep = true;
  if (still && !mod.types) return undefined;
  // "becomes a 4/4 artifact creature", "becomes an artifact creature": conserva gli altri tipi (205.1b).
  if (mod.types && mod.types.includes('Artifact') && mod.types.includes('Creature')) mod.keep = true;
  if (x) {
    if (!xc && who === 'group' && g) { /* X pagata */ }
    if (xc) { mod.cnt = { c: `c19:${JSON.stringify(xc)}`, pt: mod.p === X_N && mod.t === X_N ? 'pt' : mod.p === X_N ? 'p' : 't' }; if (mod.p === X_N) delete mod.p; if (mod.t === X_N) delete mod.t; }
  } else if (xc) return undefined;
  if (!mod.kws?.length) delete mod.kws;
  if (!mod.txt?.length) delete mod.txt;
  // Una carta che torna solo incantesimo o solo artefatto dipende da cosa l'aveva cambiata: non si legge.
  if (mod.types && !mod.types.includes('Creature') && !mod.keep) return undefined;
  // Il tipo che manca: "becomes a Bear in addition to…" su un gruppo di soli sottotipi va bene; "becomes a 3/3 Elemental" senza "creature" no.
  if (became && mod.p !== undefined && !mod.types && !mod.subs) return undefined;
  return [mod29(who, mod, until, { g, target, ...(x && !xc && { n: X_N }), ...(ifNc && { if: 'noncreature' as const }) })];
}
defineSentence29((s) => parseBecome29(s));
// Prima dei modi generali di spezzare la frase, che perderebbero la durata del primo o del secondo pezzo.
defineFirst29((s) => (/ becomes? | base (?:power|toughness) |^Until (?:end of turn|your next (?:turn|upkeep)), [^"]* and /.test(s) && !/^(?:When|If|You|Put|Choose|Each player|Destroy|Exile|Tap|Untap)/.test(s) ? parseBecome29(s) : undefined));
definePre29((t) => {
  // "Untap target land. It becomes a 3/3 Elemental creature. It's still a land.": la terra resta terra.
  if (/\b(?:It's|They're|That's) still (?:an? )?lands?\b/.test(t) && !/^[^."]*$/.test(t)) t = t.replace(/(\bbecomes? (?:an? )?(?:(?!creature)[^."])*?)(creatures?\b)(?=[^"]*?\. (?:It's|They're) still (?:an? )?lands?\b)/g, '$1land $2');
  // Un pronome dopo una pedina creata è la pedina.
  if (/\b[Cc]reate\b/.test(t)) t = t.replace(/(\b[Cc]reate (?:[^."]|"[^"]*")*\btokens?\b(?:[^."]|"[^"]*")*(?:\.|\."|")) (?:It|They|That token|Those tokens|The tokens?) (has|have|gains?) /, '$1 The created tokens $2 ');
  // Chi è appena entrato sul campo per effetto della frase prima ("… onto the battlefield. That creature gains haste").
  else if (/\b(?:on)?to the battlefield\b[^.]*\. (?:That (?:creature|permanent)|It) (?:is|gains?|becomes)\b|\b(?:on)?to the battlefield\b[^.]*\. It's an? /.test(t)) t = t.replace(/(\b(?:on)?to the battlefield\b[^.]*\. )(?:That (?:creature|permanent)|It) (is|gains?|becomes)\b/, '$1The entered permanent $2').replace(/(\b(?:on)?to the battlefield\b[^.]*\. )It's an? /, '$1The entered permanent is a ').replace(/At the beginning of the next end step, (sacrifice|exile) (?:that creature|it)\b/, 'The entered permanent is sent away with $1').replace(/(Sacrifice|Exile) (?:that creature|it) at the beginning of the next end step/, (_x, v: string) => `The entered permanent is sent away with ${v.toLowerCase()}`);
  // "Sacrifice it at the beginning of the next end step" dopo un bersaglio (o chi è equipaggiato) è quello, non ~.
  if (!/\bcreate\b/i.test(t)) t = t.replace(/((?:\b[Tt]arget|[Ee]quipped|[Ee]nchanted) [^.~"]*\. )(?:At the beginning of the next end step, (sacrifice|exile) (?:it|that (?:creature|permanent))|(Sacrifice|Exile) (?:it|that (?:creature|permanent)) at the beginning of the next end step)(?=\.|$)/, (_x, p: string, a?: string, b?: string) => `${p}That permanent is sent away with ${(a ?? b)!.toLowerCase()}`);
  // "It" dopo un bersaglio con la maiuscola è il bersaglio, non ~.
  if (!/\btokens?\b/.test(t) && /(?:^|\. |, )[^.~"]*\b[Tt]arget (?:[^.~"])*\. /.test(t)) t = t.replace(/(\b[Tt]arget [^.~"]*\. [^~"]*?\bcounters? on) it\b/, '$1 that creature').replace(/(\b[Tt]arget [^.~"]*\. )If it's (an? [a-zA-Z]+), it (gets|gains) /, '$1If that permanent is $2, it $3 ');
  t = t.replace(/((?:puts? the bottom card|[Ee]xile the top card of target)[^.]*\. )If it's an? ([a-z]+) card, /, '$1If the last card is $2, ');
  return t.replace(/(from your hand onto the battlefield)\. That artifact gains haste\./, '$1. It gains haste.');
});
/** "The entered permanent …": l'ultimo entrato sul campo; "That permanent is sent away with …": alla prossima fase finale. */
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^(The entered|That) permanent is sent away with (sacrifice|exile)$/.exec(s))) return [c9('away29', { s: m[2] === 'exile' ? 'exile' : 'sac', m: m[1] === 'That' ? 1 : 0 } as never)];
  if ((m = /^The entered permanent (.+)$/.exec(s))) { const r = parseBecome29(`~ ${m[1]}`); return r?.length === 1 ? [c9('entered29', { inner: r } as never)] : undefined; }
  return undefined;
});
const lastIn = (state: GameState): Permanent | undefined => { const id = st11(state).ent29id as { t: number; id: number } | undefined; return id?.t === state.turn ? findPerm(state, id.id) : undefined; };
defineEffect({ id: 'entered29', resolve: ({ state, player, e, item }) => { const x = lastIn(state); if (x) resolveEffects(state, player, x.obj, e.inner ?? [], [], item); return true; } });
defineEffect({
  id: 'away29',
  resolve: ({ state, source, e, item }) => { const x = e.m ? itPerm16(state, source, item) : lastIn(state); if (x && x.obj.id !== source.id) st11(state).end17 = [...((st11(state).end17 ?? []) as unknown[]), { id: x.obj.id, act: e.s, player: state.active }]; return true; },
});
/** "The created tokens have …": sulle pedine appena create. */
defineSentence29((s) => {
  const m = /^The created tokens (?:have|has|gains?) (.+?)( until end of turn)?$/.exec(s);
  const a = m && abilities29(m[1]);
  return m && a ? [c9('newTok29', { s: JSON.stringify({ mod: { ...(a.kws.length && { kws: a.kws }), ...(a.txt.length && { txt: a.txt }) }, until: m[2] ? 'eot' : 'perm' }) } as never)] : undefined;
});
defineEffect({
  id: 'newTok29',
  resolve: ({ state, player, source, e }) => {
    const d = JSON.parse(String(e.s)) as { mod: Mod29; until: Until29 };
    for (const x of newTokens28(state)) become29(state, x, d.mod, d.until, player, source.id);
    refreshAttachments(state);
    return true;
  },
});
/** Il permanente lascia il campo: i cambiamenti non lo seguono. */
export function leave29(state: GameState, x: Permanent) {
  const o = x.obj;
  if (x.chosenColor) bag(o).chc29 = x.chosenColor;
  if (x.chosenType) bag(o).cht29 = x.chosenType;
  if (x.x11?.exw25) bag(o).exw29 = x.x11.exw25;
  bag(o).att29 = x.attachedTo;
  const l = st11(state).mods29 as Entry[] | undefined;
  if (l?.length) st11(state).mods29 = l.filter((e) => e.id !== o.id);
  if (o.x11?.b29) delete o.x11.b29;
}
