/**
 * Ondata 29: carte che si spostano da una zona nascosta o dal cimitero ("Return up to X target Zombie cards from
 * your graveyard to the battlefield", "Put any number of creature cards from your hand onto the battlefield").
 *
 * Un solo effetto, `zone29`: si leggono quali carte (`Zone29`), quante, con che limite e dove vanno.
 */
import { spec16Ok } from '../abilities.ts';
import type { Keyword } from '../abilities.ts';
import {
  addTemp, askOpt10, bag, bestFirst, castSpec16, cmcOf, enterBattlefield, findPerm, hasSubtype, isCreature, isLand, isType, log, nm, opponents, removePermanent, refreshAttachments, rng, saveRng, setLastZ22,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem } from '../types.ts';
import { num } from '../text.ts';
import { addCounters, addPlusCounters } from './counters.ts';
import { c9, defineEffect, defineSentence29 } from './w29-reg-triggers.ts';
import { attack29, defenderOf, delay29, exiledBy29, num29, readCount, subjectOf } from './w29-triggers-lib.ts';
import { log28, ptOf } from './turn-log.ts';

export interface Zone29 {
  /** Di chi: tuo, di tutti, degli avversari, del giocatore dell'evento, del difensore; `each` = ogni giocatore per sé. */
  w: 'you' | 'any' | 'opp' | 'that' | 'def';
  z: 'gy' | 'hand' | 'ex' | 'handGy' | 'lib' | 'libGy' | 'libHandGy' | 'libHand';
  sp: string;
  other?: boolean;
  min: number;
  max: number;
  /** Il massimo è un numero contato, o "that many". */
  maxC?: string;
  amt?: boolean;
  lim?: { k: 'mv' | 'power' | 'toughness'; n?: number; c?: string; rel?: 'lt' | 'le'; tot?: boolean };
  nm?: string;
  notSub?: string;
  notNm?: boolean;
  ct?: boolean;
  text?: string;
  ctrOn?: string;
  turn?: 'bf' | 'any';
  rand?: boolean;
  all?: boolean;
  to: 'bf' | 'hand' | 'top' | 'bottom' | 'exile' | 'gy' | 'owner' | 'shuffle';
  as?: 'you' | 'owner';
  tapped?: boolean;
  atk?: boolean;
  ctr?: string;
  att?: 'self' | 'host';
  kw?: Keyword[];
  /** Per sempre, invece che fino a fine turno. */
  kwEver?: boolean;
  base?: [number, number];
  later?: 'myEnd' | 'end';
  may?: boolean;
  /** Nomi tutti diversi; solo terre con un tipo di terra base; valori di mana ammessi. */
  names?: boolean;
  basicType?: boolean;
  mvs?: number[];
}
function shuffle29(state: GameState, player: PlayerId) { const r = rng(state); r.shuffle(state.players[player].library); saveRng(state, r); }

const plural = (s: string) => s.replace(/\bcards\b/g, 'card').replace(/ and\/or | and /g, ' or ').replace(/\b(artifact|creature|enchantment|land|planeswalker|permanent)s\b/g, '$1').trim();
const singSp = (s: string) => s.replace(/^non(\w+), non/, 'non$1 non').trim();

/** Legge "up to two target creature cards with mana value 3 or less" (senza la zona). */
function what29(s0: string, xc: string | undefined): Partial<Zone29> | undefined {
  let s = plural(s0);
  const o: Partial<Zone29> = {};
  const cut = (re: RegExp, f: (m: RegExpExecArray) => boolean | void): boolean => { const m = re.exec(s); if (!m) return true; if (f(m) === false) return false; s = (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).replace(/ +/g, ' ').trim(); return true; };
  if (!cut(/ at random\b/, () => { o.rand = true; })) return undefined;
  if (!cut(/ with (lesser|equal or lesser) (mana value|power|toughness)\b/, (m) => { o.lim = { k: m[2] === 'mana value' ? 'mv' : (m[2] as 'power'), rel: m[1] === 'lesser' ? 'lt' : 'le' }; })) return undefined;
  if (!cut(/ with (total )?(mana value|power|toughness) (?:less than or equal to (.+?)|(X|\d+) or less)$/, (m) => {
    if (!m[1] && m[4] && m[4] !== 'X') { if (m[2] === 'mana value') return false; }
    const c = m[3] ? readCount(m[3]) : m[4] === 'X' ? xc : undefined;
    if ((m[3] || m[4] === 'X') && !c) return false;
    o.lim = { k: m[2] === 'mana value' ? 'mv' : (m[2] as 'power'), ...(c ? { c } : { n: Number(m[4]) }), ...(m[1] && { tot: true }) };
    return true;
  }) && !/ with mana value \d+ or less$/.test(s)) return undefined;
  if (!cut(/ of the chosen type\b/, () => { o.ct = true; })) return undefined;
  if (!cut(/ that isn't an? ([A-Z][a-z]+)\b/, (m) => { o.notSub = m[1]; })) return undefined;
  if (!cut(/ not named ~/, () => { o.notNm = true; })) return undefined;
  if (/ named .*(?:\bcard\b|reveal)/.test(s) || /Chosentype/.test(s)) return undefined;
  if (!cut(/ named (~|[A-Z][\w' ,-]+)$/, (m) => { o.nm = m[1]; })) return undefined;
  if (!cut(/ with (?:an? )?(cycling|kicker|flashback|morph)(?: ability| abilities)$/, (m) => { o.text = m[1]; })) return undefined;
  if (!cut(/ with (mutate|cycling|madness|flashback|disturb|warp)\b/, (m) => { o.text = m[1]; })) return undefined;
  if (!cut(/ with an? ([a-z]+) counter on it$/, (m) => { o.ctrOn = m[1]; })) return undefined;
  const q = /^(up to one other|up to (?:one|two|three|four|five|six|X|that many)|any number of(?: other)?|all other|all|each|another|one|two|three|four|five|X|that many|an?)\b ?/i.exec(s);
  const Q = q?.[1].toLowerCase() ?? '';
  if (q) s = s.slice(q[0].length);
  else if (!/^target /.test(s)) return undefined;
  if (/other|another/.test(Q)) o.other = true;
  s = s.replace(/^(other )?target /, (_x, a?: string) => { if (a) o.other = true; return ''; }).replace(/^of target /, '').replace(/^other /, () => { o.other = true; return ''; });
  if (Q.startsWith('any number')) { o.min = 0; o.max = 99; }
  else if (/^(?:all|each)/.test(Q)) { o.all = true; o.min = 0; o.max = 99; }
  else {
    const w = Q.replace(/^up to /, '').replace(/ ?other$/, '');
    if (w === 'x') { if (!xc) return undefined; o.maxC = xc; o.max = 99; o.min = Q.startsWith('up') ? 0 : 99; }
    else if (w === 'that many') { o.amt = true; o.max = 99; o.min = Q.startsWith('up') ? 0 : 99; }
    else { const n = !w || w === 'a' || w === 'an' || w === 'another' ? 1 : num(w); o.max = n; o.min = Q.startsWith('up') ? 0 : n; }
  }
  if (!/\bcard\b/.test(s)) return undefined;
  s = singSp(s.replace(/\bcard\b/g, '').replace(/ +/g, ' ').trim());
  if (/ with (?!mana value \d+ or (?:less|greater)|power \d+ or|toughness \d+ or)/.test(s) || !spec16Ok(s)) return undefined;
  o.sp = s;
  return o;
}

const ZONES: [RegExp, Zone29['w'], Zone29['z']][] = [
  [/^your graveyard$/, 'you', 'gy'], [/^(?:a graveyard|graveyards|any graveyard|all graveyards)$/, 'any', 'gy'], [/^(?:an opponent's graveyard|your opponents' graveyards)$/, 'opp', 'gy'],
  [/^(?:that player's|their) graveyard$/, 'that', 'gy'], [/^defending player's graveyard$/, 'def', 'gy'], [/^your hand$/, 'you', 'hand'], [/^your hand (?:or|and\/or) graveyard$/, 'you', 'handGy'],
];

export function readZone29(s0: string): Zone29 | undefined {
  let s = s0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  let xc: string | undefined;
  const o: Partial<Zone29> = {};
  if ((m = /, where X is ([^,]+)$/.exec(s))) { xc = readCount(m[1]); if (!xc) return undefined; s = s.slice(0, m.index); }
  s = s.replace(/\. If you search(?:ed)? your library this way, shuffle$/, '');
  // Le frasi in coda sulla creatura tornata.
  if ((m = /\. (?:It|That creature|They|Those creatures) gains? ([a-z, ]+?)( until end of turn)?$/.exec(s))) {
    const ks = m[1].split(/, and |, | and /);
    if (!ks.every((k) => /^(?:haste|flying|trample|lifelink|vigilance|menace|deathtouch|indestructible|first strike|double strike)$/.test(k))) return undefined;
    o.kw = ks as Keyword[]; if (!m[2]) o.kwEver = true; s = s.slice(0, m.index);
  }
  if ((m = /\. (?:Exile|Sacrifice) it at the beginning of (your next|the next) end step$/.exec(s)) && /Exile/.test(m[0])) { o.later = m[1] === 'your next' ? 'myEnd' : 'end'; s = s.slice(0, m.index); }
  if ((m = /\. It has base power and toughness (\d+)\/(\d+)$/.exec(s))) { o.base = [Number(m[1]), Number(m[2])]; s = s.slice(0, m.index); }
  if (/[.;:"]/.test(s)) return undefined;
  if ((m = /^You may /.exec(s))) { o.may = true; s = s[8].toUpperCase() + s.slice(9); }
  // Ordine diverso: "Return to your hand all creature cards in your graveyard that were put there from the battlefield this turn".
  // Cercare nel grimorio (e nel cimitero o in mano).
  if ((m = /^Search your (library|library and\/or graveyard|graveyard, hand, and library|graveyard, hand,? and\/or library|library and graveyard|hand and\/or library|library, hand, and\/or graveyard) for (.+?)(?:, reveal (?:it|them|that card|those cards))?,? (?:and |then )?put (?:it|them|that card|those cards) ((?:into|onto) .+?)(?:, then shuffle|, and shuffle|, then shuffle your library)?$/.exec(s))) {
    let w0 = m[2];
    if (/ with a basic land type$/.test(w0)) { o.basicType = true; w0 = w0.replace(/ with a basic land type$/, ''); }
    if (/ (?:that each have|with) different names$/.test(w0)) { o.names = true; w0 = w0.replace(/ (?:that each have|with) different names$/, ''); }
    const mv = / with mana value (\d+) or (\d+)$/.exec(w0);
    if (mv) { o.mvs = [Number(mv[1]), Number(mv[2])]; w0 = w0.slice(0, mv.index); }
    const mx = / with mana value (\d+)$/.exec(w0);
    if (mx) { o.mvs = [Number(mx[1])]; w0 = w0.slice(0, mx.index); }
    const w = what29(w0, xc);
    const d = w && dest29(m[3]);
    if (!w || !d) return undefined;
    const z = /hand/.test(m[1]) ? (/graveyard/.test(m[1]) ? 'libHandGy' : 'libHand') : /graveyard/.test(m[1]) ? 'libGy' : 'lib';
    return { w: 'you', z, ...w, ...d, ...o, min: 0 } as Zone29;
  }
  s = s.replace(/^Return to (your hand|the battlefield) (.+? in your graveyard(?: that (?:was|were) put there from (?:the battlefield|anywhere) this turn)?)$/, 'Return $2 to $1').replace(/^(Return|Put) (.+?) in your graveyard that (was|were) put there from (the battlefield|anywhere) this turn (to|onto) /, '$1 $2 from your graveyard that $3 put there from $4 this turn $5 ');
  // "with total power X or less from your graveyard", "from your graveyard with mana value N or less": la zona è sempre "from …".
  m = /^(Return|Put|Exile|Shuffle) (.+?) from (your graveyard|a graveyard|graveyards|any graveyard|all graveyards|an opponent's graveyard|your opponents' graveyards|that player's graveyard|their graveyard|defending player's graveyard|your hand(?: (?:or|and\/or) graveyard)?)((?: that (?:was|were) put there from (?:the battlefield|anywhere) this turn)?)(?: (to|onto|into|on)(.*))?$/.exec(s);
  if (!m) {
    // Carte esiliate con questo permanente.
    m = /^(Return|Put) (.+?) exiled with (?:~|it) (to|onto|into) (.+)$/.exec(s);
    if (!m) return undefined;
    const w = what29(m[2], xc);
    const d = w && dest29(`${m[3]} ${m[4]}`);
    return w && d ? ({ w: 'any', z: 'ex', ...w, ...d, ...o } as Zone29) : undefined;
  }
  const zone = ZONES.find(([re]) => re.test(m![3]));
  const w = what29(m[2], xc);
  if (!zone || !w) return undefined;
  if (m[4]) o.turn = /battlefield/.test(m[4]) ? 'bf' : 'any';
  const d = m[1] === 'Exile' ? (m[5] ? undefined : { to: 'exile' as const }) : m[1] === 'Shuffle' ? (/^ (?:your library|their owners' libraries)$/.test(m[6] ?? '') ? { to: 'shuffle' as const } : undefined) : m[5] ? dest29(`${m[5]}${m[6]}`) : undefined;
  if (!d) return undefined;
  return { w: zone[1], z: zone[2], ...w, ...d, ...o } as Zone29;
}
function dest29(s0: string): Partial<Zone29> | undefined {
  let m: RegExpExecArray | null;
  if (/^to your hand$|^into your hand$/.test(s0)) return { to: 'hand' };
  if (/^to (?:its|their) owners?'s? hands?$|^into (?:its|their) owners?'s? hands?$/.test(s0)) return { to: 'owner' };
  if (/^on top of (?:your library|its owner's library)$/.test(s0)) return { to: 'top' };
  if (/^on the bottom of (?:your|its owner's|their|their owners') (?:library|libraries)(?: in (?:any|a random) order)?$/.test(s0)) return { to: 'bottom' };
  if ((m = /^(?:to|onto) the battlefield(.*)$/.exec(s0))) {
    let r = m[1];
    const d: Partial<Zone29> = { to: 'bf' };
    const cut = (re: RegExp, f: (x: RegExpExecArray) => void) => { const x = re.exec(r); if (x) { f(x); r = (r.slice(0, x.index) + ' ' + r.slice(x.index + x[0].length)).replace(/ +/g, ' ').trimEnd(); } };
    cut(/ under (your|its owner's|their owners'|their owner's) control/, (x) => (d.as = x[1] === 'your' ? 'you' : 'owner'));
    cut(/ tapped and attacking/, () => { d.tapped = true; d.atk = true; });
    cut(/ tapped/, () => (d.tapped = true));
    cut(/ with (?:an? (?:additional )?)([+-]1\/[+-]1|[a-z]+) counter on (?:it|each of them)/, (x) => (d.ctr = x[1]));
    cut(/ attached to (~|enchanted creature|equipped creature)/, (x) => (d.att = x[1] === '~' ? 'self' : 'host'));
    return r.trim() ? undefined : d;
  }
  return undefined;
}

/** Tutte le carte che si possono scegliere. */
export function cards29(state: GameState, player: PlayerId, source: CardObject, item: StackItem | undefined, d: Zone29): CardObject[] {
  const who = d.w === 'that' ? item?.subjectPlayer : d.w === 'def' ? defenderOf(state, source.id) ?? item?.subjectPlayer : undefined;
  const qs = d.w === 'you' ? [state.players[player]] : d.w === 'any' ? state.players.filter((q) => !q.lost) : d.w === 'opp' ? opponents(state, player) : who !== undefined ? [state.players[who]] : [];
  const pool = d.z === 'ex' ? exiledBy29(state, source.id) : qs.flatMap((q) => (d.z === 'gy' ? q.graveyard : d.z === 'hand' ? q.hand : d.z === 'lib' ? q.library : d.z === 'libGy' ? [...q.library, ...q.graveyard] : d.z === 'libHand' ? [...q.library, ...q.hand] : d.z === 'libHandGy' ? [...q.library, ...q.hand, ...q.graveyard] : [...q.hand, ...q.graveyard]));
  const ref = d.lim?.rel ? subjectOf(state, item, source) : undefined;
  const val = (o: CardObject) => (d.lim!.k === 'mv' ? cmcOf(o) : Number((d.lim!.k === 'power' ? o.card.power : o.card.toughness) ?? 0) || 0);
  const refV = ref && (d.lim!.k === 'mv' ? cmcOf(ref) : ptOf(state, ref, d.lim!.k));
  const top = d.lim && !d.lim.rel ? (d.lim.c ? num29(state, player, source, d.lim.c) : d.lim.n!) : undefined;
  const ev = d.turn ? new Set(log28(state).ev.filter((e) => (d.turn === 'bf' ? e.e === 'leave' && e.f === 'graveyard' : e.e === 'gyIn')).map((e) => e.o)) : undefined;
  const ct = d.ct ? findPerm(state, source.id)?.chosenType : undefined;
  return pool.filter((o) => {
    if (d.other && (o === source || o.id === item?.subject)) return false;
    if (d.sp && !castSpec16(o, d.sp)) return false;
    if (d.to === 'bf' && (isType(o, 'Instant') || isType(o, 'Sorcery'))) return false;
    if (d.ct && !(ct && hasSubtype(o, ct))) return false;
    if (d.notSub && hasSubtype(o, d.notSub)) return false;
    if (d.nm && o.card.name !== (d.nm === '~' ? source.card.name : d.nm)) return false;
    if (d.notNm && o.card.name === source.card.name) return false;
    if (d.text && !new RegExp(`\\b${d.text}\\b`, 'i').test(o.card.faces?.[0]?.oracleText ?? o.card.oracleText ?? '')) return false;
    if (d.ctrOn && !(((o.x11?.exCtr29 as Record<string, number> | undefined)?.[d.ctrOn] ?? 0) > 0)) return false;
    if (ev && !ev.has(o.id)) return false;
    if (d.basicType && !['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].some((t) => hasSubtype(o, t))) return false;
    if (d.mvs && !d.mvs.includes(cmcOf(o))) return false;
    if (d.lim?.rel) return d.lim.rel === 'lt' ? val(o) < refV! : val(o) <= refV!;
    return top === undefined || val(o) <= top;
  });
}

/** Mette le carte scelte dove vanno; ritorna i permanenti entrati. */
export function move29(state: GameState, player: PlayerId, source: CardObject, objs: CardObject[], d: Partial<Zone29>, def?: PlayerId): Permanent[] {
  const out: Permanent[] = [];
  const host = findPerm(state, source.id)?.attachedTo;
  for (const o of objs) {
    let owner = state.players[o.owner];
    for (const q of state.players) for (const z of [q.graveyard, q.hand, q.exile, q.library]) if (z.includes(o)) { z.splice(z.indexOf(o), 1); owner = state.players[o.owner]; }
    setLastZ22(o.id);
    if (d.to === 'hand' || d.to === 'owner') { owner.hand.push(o); log(state, `${o.card.name} torna in mano a ${owner.name}.`, player); }
    else if (d.to === 'top') { owner.library.unshift(o); log(state, `${o.card.name} va in cima al grimorio di ${owner.name}.`, player); }
    else if (d.to === 'bottom' || d.to === 'shuffle') { owner.library.push(o); log(state, `${o.card.name} va nel grimorio di ${owner.name}.`, player); }
    else if (d.to === 'exile') { owner.exile.push(o); const me = findPerm(state, source.id); if (me) { const l = (bag(me).exw25 ??= []) as number[]; if (!l.includes(o.id)) l.push(o.id); } log(state, `${o.card.name} viene esiliata.`, player); }
    else if (d.to === 'gy') owner.graveyard.push(o);
    else {
      const x = enterBattlefield(state, o, d.as === 'owner' ? o.owner : player);
      if (d.tapped) x.tapped = true;
      if (d.ctr === '+1/+1') addPlusCounters(state, x, 1);
      else if (d.ctr) addCounters(x, d.ctr, 1);
      if (d.att) { const h = d.att === 'self' ? source.id : host; if (h !== undefined && findPerm(state, h)) x.attachedTo = h; }
      if (d.base) x.dyn = { ...x.dyn, power: d.base[0], toughness: d.base[1] };
      if (d.kw) { if (d.kwEver) x.permKw = [...(x.permKw ?? []), ...d.kw]; else addTemp(x, 0, 0, d.kw); }
      if (d.atk && isCreature(x.obj)) attack29(state, player, source, x, def);
      if (d.later) delay29(state, { w: d.later, p: player, src: source, e: [c9('exIt29')], text: `Esilia ${o.card.name}`, subject: x.obj.id });
      log(state, `${nm(state, o)} entra sul campo di battaglia.`, x.controller);
      out.push(x);
    }
  }
  if (d.to === 'shuffle') for (const q of new Set(objs.map((o) => o.owner))) { const r = rng(state); r.shuffle(state.players[q].library); saveRng(state, r); }
  if (out.length) refreshAttachments(state);
  return out;
}

defineEffect({
  id: 'exIt29',
  resolve: ({ state, item, player }) => {
    const x = findPerm(state, item?.subject ?? -1);
    if (x) { log(state, `${nm(state, x.obj)} viene esiliata.`, player); removePermanent(state, x, 'exile'); }
    return true;
  },
});
defineEffect({
  id: 'zone29',
  resolve: ({ state, player, source, item, e }) => {
    const d = JSON.parse(String(e.s)) as Zone29;
    const cs = cards29(state, player, source, item, d);
    if (!cs.length) { if (d.z.startsWith('lib')) shuffle29(state, player); return true; }
    const def = defenderOf(state, source.id);
    if (d.all) { move29(state, player, source, cs, d, def); return true; }
    let max = Math.min(d.max, cs.length);
    if (d.maxC) max = Math.min(max, num29(state, player, source, d.maxC));
    if (d.amt) max = Math.min(max, item?.amount ?? 0);
    if (max <= 0) return true;
    if (d.rand) { const r = rng(state); const zs = [...cs]; r.shuffle(zs); saveRng(state, r); move29(state, player, source, zs.slice(0, max), d, def); return true; }
    const min = d.may ? 0 : Math.min(d.min, max);
    // Un limite sul totale: si scelgono le migliori finché ci stanno.
    const tot = d.lim?.tot ? (d.lim.c ? num29(state, player, source, d.lim.c) : d.lim.n!) : undefined;
    const sorted = d.to === 'exile' && d.w !== 'you' ? [...cs].sort((a, b) => Number(a.owner === player) - Number(b.owner === player) || cmcOf(b) - cmcOf(a)) : d.to === 'bf' || d.to === 'hand' ? bestFirst(cs).sort((a, b) => Number(isLand(a)) - Number(isLand(b))) : bestFirst(cs);
    const ai = fit29(sorted, d, tot, max);
    bag(source).zone29 = { d, tot, max, def } as never;
    askOpt10(state, player, source, { why: 'zone29', options: sorted.map((o) => (o.owner === player ? o.card.name : `${o.card.name} (${state.players[o.owner].name})`)), min, max, ai, ids: sorted.map((o) => o.id) }, `quali carte ${d.to === 'exile' ? 'esili' : d.to === 'bf' ? 'metti sul campo' : 'riprendi'}?${tot !== undefined ? ` (totale massimo ${tot})` : ''}`);
    return true;
  },
  pick: ({ state, player, src, ids, picks }) => {
    if (!src) return true;
    const b = bag(src).zone29 as { d: Zone29; tot?: number; max: number; def?: PlayerId } | undefined;
    if (!b) return true;
    const objs = picks.map((i) => state.players.flatMap((q) => [...q.graveyard, ...q.hand, ...q.exile, ...q.library]).find((o) => o.id === ids[i])).filter((o): o is CardObject => !!o);
    move29(state, player, src, fit29(objs, b.d, b.tot, b.max).map((i) => objs[i]).filter((o, i, a) => !b.d.names || a.findIndex((x) => x.card.name === o.card.name) === i), b.d, b.def);
    if (b.d.z.startsWith('lib') && b.d.to !== 'top') shuffle29(state, player);
    return true;
  },
});
function fit29(cs: CardObject[], d: Zone29, tot: number | undefined, max: number): number[] {
  const out: number[] = [];
  let n = 0;
  const v = (o: CardObject) => (d.lim?.k === 'mv' ? cmcOf(o) : Number((d.lim?.k === 'power' ? o.card.power : o.card.toughness) ?? 0) || 0);
  cs.forEach((o, i) => { if (out.length < max && (tot === undefined || n + v(o) <= tot)) { out.push(i); n += v(o); } });
  return out;
}

defineSentence29((s) => {
  const z = readZone29(s);
  return z && [c9('zone29', { s: JSON.stringify(z) })];
});
