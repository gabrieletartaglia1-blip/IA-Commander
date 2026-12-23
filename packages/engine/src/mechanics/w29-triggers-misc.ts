/** Ondata 29: condizioni, conteggi, effetti su più bersagli scelti insieme, ritorni rimandati, danno e mazzi degli altri. */
import { MANA32 } from './registry.ts';
import { filterFrom, filterSpec, spec16Ok } from '../abilities.ts';
import type { Effect, Keyword } from '../abilities.ts';
import {
  addTemp, alivePlayers, askOpt10, bag, castSpec16, cmcOf, creaturesOf, dealDamage, enterBattlefield, findPerm, hasKw, isLand, isType, log, matchesFilter, nm, opponents,
  permValue0, pickPerms11, power, protectedFrom, refreshAttachments, removePermanent, rng, sacrifice, saveRng, setLastZ22, specMatches, st11, toughness, transformPerm, backFace, hasSubtype, LAST16, LASTZ22,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { NUM_RE, X_N, num } from '../text.ts';
import { flickerPerm, phaseOut } from './blink.ts';
import { distributeAsk } from './counters.ts';
import { airbend } from './instead.ts';
import { bloodTokens } from './tokens.ts';
import { connive } from './draw.ts';
import { exileToPlay } from './impulse.ts';
import { c9, defineCond, defineCount, defineEffect, defineSentence29 } from './w29-reg-triggers.ts';
import { AIM29, aim29, anyCard, crewOf, defenderOf, delay29, exiledBy29, num29, readCount, subjectOf } from './w29-triggers-lib.ts';
import { allCtr29, cap29, eff29, group29, putCtr29, takeCtr29 } from './w29-triggers-text.ts';
import { log28, ptOf } from './turn-log.ts';

// ————— Condizioni —————

const COND: Record<string, (x: { state: GameState; player: PlayerId; self?: CardObject; subj?: CardObject; item?: StackItem }) => boolean> = {
  '~ is in the command zone or on the battlefield': ({ state, self }) => !!self && (!!findPerm(state, self.id) || state.players.some((q) => q.commandZone.some((o) => o.id === self.id))),
  '~ is in the command zone': ({ state, self }) => !!self && state.players.some((q) => q.commandZone.some((o) => o.id === self.id)),
  'mana from a Treasure was spent to cast it': ({ self }) => !!self?.x11?.tr29,
  'it entered from your graveyard or you cast it from your graveyard': ({ state, player, self, subj }) => fromGy29(state, subj ?? self) && (subj ?? self)!.owner === player,
  'you control no creatures with decayed': ({ state, player }) => !creaturesOf(state, player).some((x) => x.obj.x11?.decayed19 || /\bdecayed\b/i.test(x.obj.card.oracleText ?? '')),
  "it isn't being declared as an attacker": ({ state, subj }) => !!subj && !state.attacks.some((a) => a.attacker === subj.id),
  'your opponents control no permanents with bounty counters on them': ({ state, player }) => !state.battlefield.some((x) => x.controller !== player && (x.named?.bounty ?? 0) > 0),
  "you didn't play a card from exile this turn": ({ state, player }) => !log28(state).ev.some((e) => (e.e === 'land' || e.e === 'cast') && e.p === player && e.f === 'exile'),
  'you chose a creature other than ~ as your Ring-bearer': ({ state, player, self }) => { const b = (st11(state).ring as Record<number, { bearer?: number }> | undefined)?.[player]?.bearer; return b !== undefined && b !== self?.id; },
  'it shares a card type with the exiled card': ({ state, self, subj }) => !!self && !!subj && exiledBy29(state, self.id).some((o) => ['Artifact', 'Creature', 'Enchantment', 'Instant', 'Land', 'Planeswalker', 'Sorcery', 'Battle', 'Kindred'].some((t) => isType(o, t) && isType(subj, t))),
  'its power was different from its base power': ({ state, subj }) => !!subj && ptOf(state, subj, 'power') !== (Number(subj.card.power) || 0),
  "it wasn't kicked": ({ self }) => !self?.kicked,
  '~ was kicked': ({ self }) => !!self?.kicked,
  "~ wasn't kicked": ({ self }) => !self?.kicked,
  "it didn't have decayed": ({ subj }) => !!subj && !subj.x11?.decayed19 && !/\bdecayed\b/i.test(subj.card.oracleText ?? ''),
  'it had decayed': ({ subj }) => !!subj && (!!subj.x11?.decayed19 || /\bdecayed\b/i.test(subj.card.oracleText ?? '')),
  'it has madness': ({ subj }) => /(?:^|\n)Madness\b/.test(subj?.card.oracleText ?? ''),
  "you haven't completed Tomb of Annihilation": () => true,
};
/** La carta è entrata dal cimitero, o è stata lanciata da lì. */
function fromGy29(state: GameState, o: CardObject | undefined): boolean {
  if (!o) return false;
  const snap = o.x11?.enterFrom29 as { t: number; f: string } | undefined;
  return o.x11?.from21 === 'gy' && !!o.x11.cast || (snap?.f === 'gy' && findPerm(state, o.id)?.enteredTurn === snap.t);
}
delete COND["you haven't completed Tomb of Annihilation"];
defineCond<{ c: string }>({
  id: 'fissa29',
  read: (c) => (Object.hasOwn(COND, c) ? { c } : undefined),
  open: ({ state, player, r, perm }) => { const item = curItem29(state, perm?.obj); return COND[r.c]({ state, player, self: perm?.obj, subj: subjectOf(state, item, undefined), item }); },
});
/** L'innesco in corso: quello che si risolve, o l'ultimo in pila della stessa fonte. */
const curItem29 = (state: GameState, self: CardObject | undefined): StackItem | undefined => { const t = trig29(state); return t && (!self || t.source.id === self.id) ? t : undefined; };
import { target28, trig29 } from '../game.ts';
defineCond<{ a: string; b: string; op: string }>({
  id: 'conf29',
  read: (c) => {
    const m = /^(.+?) is (greater than or equal to|less than or equal to|greater than|less than) (.+)$/.exec(c);
    const a = m && readCount(m[1]), b = m && readCount(m[3]);
    return a && b ? { a, b, op: m![2] } : undefined;
  },
  open: ({ state, player, r, perm }) => { const x = num29(state, player, perm?.obj, r.a), y = num29(state, player, perm?.obj, r.b); return r.op === 'greater than' ? x > y : r.op === 'less than' ? x < y : r.op.startsWith('greater') ? x >= y : x <= y; },
});
defineCond<{ n: number; sp: string }>({
  id: 'molti29',
  read: (c) => { const m = /^you control (one|ten|eleven|twelve|thirteen|fifteen|twenty|thirty|forty|fifty|\d+) or more (.+)$/.exec(c); const n = m && ({ one: 1, eleven: 11, twelve: 12, thirteen: 13, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, ten: 10 } as Record<string, number>)[m[1]]; const f = m && group29(m[2].replace(/^[a-z]+$/, (x) => x)); return m && f ? { n: n ?? Number(m[1]), sp: f } : undefined; },
  open: ({ state, player, r, perm }) => inMine(state, player, r.sp, perm?.obj).length >= r.n,
});
defineCond<{ n: number }>({
  id: 'attN29',
  read: (c) => { const m = /^~ and at least (two|three) other creatures attacked this combat$/.exec(c); return m ? { n: num(m[1]) + 1 } : undefined; },
  open: ({ state, r, perm }) => state.attacks.length >= r.n && state.attacks.some((a) => a.attacker === perm?.obj.id),
});
const inMine = (state: GameState, player: PlayerId, f: string, src?: CardObject) => state.battlefield.filter((x) => x.controller === player && ok29(state, player, src, x, f));
const ok29 = (state: GameState, player: PlayerId, src: CardObject | undefined, x: Permanent, f: string) => { const sp = filterSpec(f); return sp ? specMatches(x, sp, player, src) : matchesFilter(x, f, player); };

defineCount<{ k: string; sp?: string }>({
  id: 'conta29',
  read: (c0) => {
    const c = c0.replace(/^the number of /, '');
    let m: RegExpExecArray | null;
    if (/^dilemmas? you(?:'ve| have) faced this turn$/.test(c)) return { k: 'dil' };
    if (/^opponents? who (?:has|have) more cards in hand than you$/.test(c)) return { k: 'oppHand' };
    if (/^experience counters? you have$/.test(c)) return { k: 'exp' };
    if (/^creatures? that crewed (?:it|~) this turn$/.test(c)) return { k: 'crew' };
    if (/^counters? on (?:it|~)$|^counters it had on it$/.test(c)) return { k: 'ctr' };
    if (/^the amount of damage dealt to (?:it|~) this turn$/.test(c0)) return { k: 'dmgSelf' };
    if (/^(?:the )?excess damage$|^that excess damage$/.test(c)) return { k: 'exc' };
    if (/^that damage$|^the damage$/.test(c)) return { k: 'amt' };
    if (/^mana from a Cave spent to cast it$/.test(c)) return undefined;
    if ((m = /^colors (?:among (.+?) you control)$/.exec(c)) && filterFrom(m[1].replace(/s$/, ''))) return undefined;
    if (/^cards? put into (?:their|that player's) graveyard from anywhere this turn$/.test(c)) return { k: 'gyThat' };
    if (/^(?:the )?(?:amount of )?life (?:your )?opponents (?:have )?lost this turn$|^1 life your opponents have lost this turn$/.test(c)) return { k: 'lostO' };
    if (/^Auras? you controlled that (?:was|were) attached to it$/.test(c)) return undefined;
    return undefined;
  },
  value: ({ state, player, r, source }) => {
    const x = source && findPerm(state, source.id);
    const ev = log28(state).ev;
    switch (r.k) {
      case 'dil': return ev.filter((e) => e.e === 'dilemma' && e.p === player).length;
      case 'oppHand': return opponents(state, player).filter((q) => q.hand.length > state.players[player].hand.length).length;
      case 'exp': return Number((state.players[player].x11 as Record<string, unknown> | undefined)?.exp ?? 0);
      case 'crew': return crewOf(state, x).length;
      case 'ctr': return (x ? allCtr29(x) : ((source?.x11?.ctrL29 ?? []) as [string, number][])).reduce((n, [, v]) => n + v, 0);
      case 'dmgSelf': return ev.filter((e) => e.e === 'dmg' && e.to === source?.id).reduce((n, e) => n + (e.n ?? 0), 0);
      case 'exc': return [...ev].reverse().find((e) => e.e === 'dmg' && (e.x ?? 0) > 0)?.x ?? 0;
      case 'amt': return trig29(state)?.amount ?? 0;
      case 'gyThat': { const p = x?.enchantedPlayer ?? trig29(state)?.subjectPlayer; return ev.filter((e) => e.e === 'gyIn' && e.p === p).length; }
      case 'lostO': return ev.filter((e) => e.e === 'lose' && e.p !== player).reduce((n, e) => n + (e.n ?? 0), 0);
      default: return 0;
    }
  },
});

// ————— Più bersagli scelti insieme —————

interface Many { f: string; v: string; min: number; max: number; maxC?: string; amt?: boolean; tot?: { k: 'mv' | 'power'; n?: number; c?: string }; one?: boolean; ctr?: string; n?: number; good: boolean; diff?: boolean }
/** I permanenti bersagliabili che soddisfano il filtro. */
export function pool29(state: GameState, player: PlayerId, source: CardObject, item: StackItem | undefined, f: string): Permanent[] {
  const that = / that player controls$/.test(f);
  const g = that ? f.replace(/ that player controls$/, '') : f;
  return state.battlefield.filter((x) => (!that || x.controller === (item?.subjectPlayer ?? target28())) && ok29(state, player, source, x, g) && !(hasKw(x.obj, 'shroud') && !MANA32.open?.(state, player, x)) && !(hasKw(x.obj, 'hexproof') && x.controller !== player) && !protectedFrom(x.obj, source));
}
export function act29(state: GameState, player: PlayerId, source: CardObject, item: StackItem | undefined, x: Permanent, d: { v: string; ctr?: string; n?: number }) {
  const me = findPerm(state, source.id);
  switch (d.v) {
    case 'phase': phaseOut(state, x); break;
    case 'untap': x.tapped = false; break;
    case 'tap': x.tapped = true; break;
    case 'exile': removePermanent(state, x, 'exile'); break;
    case 'hold': removePermanent(state, x, 'exile'); if (me && state.players[x.obj.owner].exile.includes(x.obj)) (me.holding ??= []).push(x.obj.id); break;
    case 'bounce': removePermanent(state, x, 'hand'); break;
    case 'destroy': destroy(state, x); break;
    case 'dbl': for (const [k, v] of allCtr29(x)) if (!d.ctr || d.ctr === k) putCtr29(state, player, x, k, v); break;
    case 'clear': for (const [k, v] of allCtr29(x)) takeCtr29(x, k, v); break;
    case 'ctr': putCtr29(state, player, x, d.ctr!, d.n ?? 1); break;
    case 'switch': addTemp(x, toughness(x) - power(x), power(x) - toughness(x)); break;
    case 'attachSelf': if (me) { x.attachedTo = me.obj.id; } break;
    case 'attachSubj': { const h = item?.subject !== undefined && item.subject !== source.id ? findPerm(state, item.subject) : findPerm(state, me?.attachedTo ?? source.id); if (h && h !== x) x.attachedTo = h.obj.id; break; }
    case 'air': airbend(state, player, x.obj.id); break;
    case 'flickT': flickerPerm(state, player, x, { tapped: true }); break;
    case 'dmg': dealDamage(state, source, { kind: 'perm', id: x.obj.id }, d.n ?? 1, hasKw(source, 'deathtouch')); break;
    case 'myriad': addTemp(x, 0, 0, ['g19:Myriad' as Keyword]); break;
    case 'connive': connive(state, x.controller, x.obj); break;
    case 'pump': addTemp(x, 0, 0, [d.ctr as Keyword]); break;
  }
}
import { destroy } from '../game.ts';
defineEffect({
  id: 'many29',
  resolve: ({ state, player, source, item, e }) => {
    const d = JSON.parse(String(e.s)) as Many;
    let xs = pool29(state, player, source, item, d.f);
    let max = d.max;
    if (d.maxC) max = Math.min(max, /milled|way23\|gy/.test(d.maxC) && item?.amount !== undefined ? item.amount : num29(state, player, source, d.maxC));
    if (d.amt) max = Math.min(max, item?.amount ?? 0);
    if (d.one) max = Math.min(max, new Set(xs.map((x) => x.controller)).size);
    if (max <= 0 || !xs.length) return true;
    const tot = d.tot ? (d.tot.c ? num29(state, player, source, d.tot.c) : d.tot.n!) : undefined;
    xs = xs.sort((a, b) => (d.good ? Number(b.controller === player) - Number(a.controller === player) : Number(a.controller === player) - Number(b.controller === player)) || permValue0(b) - permValue0(a));
    const pays = (x: Permanent) => (d.tot?.k === 'power' ? power(x) : cmcOf(x.obj));
    // L'IA: solo i suoi se è un vantaggio, solo quelli degli altri se è un danno.
    const ai: number[] = [];
    let n = 0;
    xs.forEach((x, i) => { if (ai.length < max && (x.controller === player) === d.good && useful(x, d) && (tot === undefined || n + pays(x) <= tot) && !(d.one && ai.some((j) => xs[j].controller === x.controller))) { ai.push(i); n += pays(x); } });
    bag(source).many29 = { d: { ...d, n: e.n ?? d.n }, max, tot, subject: item?.subject } as never;
    pickPerms11(state, player, source, 'many29', xs, `quali bersagli? (${d.one ? 'uno per avversario' : `fino a ${Math.min(max, xs.length)}`}${tot !== undefined ? `, totale massimo ${tot}` : ''})`, Math.min(d.min, xs.length), max, ai);
    return true;
  },
  pick: ({ state, player, src, ids, picks }) => {
    const b = src?.x11?.many29 as { d: Many; max: number; tot?: number; subject?: number } | undefined;
    if (!src || !b) return true;
    let n = 0;
    const done: PlayerId[] = [];
    const pw = new Set<number>();
    for (const i of picks.slice(0, b.max)) {
      const x = findPerm(state, ids[i]);
      if (!x) continue;
      if (b.tot !== undefined) { n += b.d.tot?.k === 'power' ? power(x) : cmcOf(x.obj); if (n > b.tot) continue; }
      if (b.d.one) { if (done.includes(x.controller)) continue; done.push(x.controller); }
      if (b.d.diff) { if (pw.has(power(x))) continue; pw.add(power(x)); }
      act29(state, player, src, { subject: b.subject } as StackItem, x, b.d);
    }
    log(state, `${nm(state, src)}: effetto su ${picks.length} bersagli.`, player);
    refreshAttachments(state);
    return true;
  },
});
const useful = (x: Permanent, d: Many) => (d.v === 'untap' ? x.tapped : d.v === 'tap' ? !x.tapped : d.v === 'dbl' ? allCtr29(x).some(([k]) => !/stun|-1/.test(k)) : d.v === 'phase' || d.v === 'flickT' || d.v === 'air' || d.v === 'hold' && d.good ? false : d.v === 'switch' ? toughness(x) > power(x) : true);
const many = (f0: string, v: string, q: string, more: Partial<Many> = {}): Effect[] | undefined => {
  let s = f0;
  let x: string | undefined;
  let m: RegExpExecArray | null;
  if ((m = /, where X is (.+)$/.exec(s))) { x = readCount(m[1]); if (!x) return undefined; s = s.slice(0, m.index); }
  const o: Partial<Many> = {};
  if ((m = / with total (mana value|power) (\d+|X) or less$/.exec(s))) { if (m[2] === 'X' && !x) return undefined; o.tot = { k: m[1] === 'power' ? 'power' : 'mv', ...(m[2] === 'X' ? { c: x } : { n: Number(m[2]) }) }; s = s.slice(0, m.index); }
  const other = /^other /.test(s) || /other/.test(q);
  s = s.replace(/^other /, '').replace(/^target /, '');
  const g = group29(`all ${other ? 'other ' : ''}${s}`);
  if (!g) return undefined;
  const w = q.replace(/^(?:each of )?/, '').replace(/ other$| of$/g, '').trim();
  if (/^any number/.test(w)) { o.min = 0; o.max = 99; }
  else if (/that many/.test(w)) { o.amt = true; o.min = 0; o.max = 99; }
  else if (/X$/i.test(w)) { if (!x) return undefined; o.maxC = x; o.min = 0; o.max = 99; }
  else { const n = num(w.replace(/^up to /, '').replace('one hundred', '100')); if (!n) return undefined; o.max = n; o.min = /^up to/.test(w) ? 0 : n; }
  return [c9('many29', { ...(more.n !== undefined && { n: more.n }), s: JSON.stringify({ f: g, v, good: true, ...o, ...more }) })];
};
const Q = '((?:each of )?(?:any number of|up to (?:one hundred|that many|\\w+)|two|three)(?: other)?)';
defineSentence29((s0) => {
  let m: RegExpExecArray | null;
  const s = s0;
  if (/["]/.test(s)) return undefined;
  if ((m = new RegExp(`^${Q} target (.+?)(?: each)? (phase out|gain myriad until end of turn)$`, 'i').exec(s))) return many(m[2], m[3][0] === 'p' ? 'phase' : 'myriad', m[1].toLowerCase());
  if ((m = new RegExp(`^${Q} target (.+?)(?: each)? gain (flying|intimidate|trample|vigilance|haste|lifelink|first strike) until end of turn((?:, where X is .+)?)$`, 'i').exec(s))) return many(m[2] + m[4], 'pump', m[1].toLowerCase(), { ctr: m[3] });
  if ((m = new RegExp(`^(Exile|Destroy|Untap|Tap|Airbend) ${Q.replace('two|three', 'two|three|four|five')}(?: target)? (.+?)( until ~ leaves the battlefield)?$`).exec(s))) {
    if (m[4] && m[1] !== 'Exile') return undefined;
    const g = / you control\b/.test(m[3]);
    if (!/target /.test(s) && !/other|until ~/.test(s)) return undefined;
    return many(m[3], ({ Exile: m[4] ? 'hold' : 'exile', Destroy: 'destroy', Untap: 'untap', Tap: 'tap', Airbend: 'air' } as Record<string, string>)[m[1]], m[2], { good: m[1] === 'Untap' || (m[1] !== 'Tap' && g) });
  }
  if ((m = new RegExp(`^Return ${Q} target (.+?) to (?:its|their) owners?'s? hands?$`).exec(s)) && !/ card/.test(m[2])) return many(m[2], 'bounce', m[1], { good: false });
  if ((m = new RegExp(`^Put (an?|two|three) ([+-]1/[+-]1|[a-z]+) counters? on ${Q} target (.+)$`).exec(s))) return many(m[4], 'ctr', m[3], { ctr: m[2], n: num(m[1]) || 1, good: !/^-|stun/.test(m[2]) });
  if ((m = new RegExp(`^Double the number of (?:each kind of counter|([+-]1/[+-]1) counters) on ${Q} target (.+)$`).exec(s))) return many(m[3], 'dbl', m[2], m[1] ? { ctr: m[1] } : {});
  if ((m = new RegExp(`^Switch the power and toughness of ${Q} target (.+) until end of turn$`).exec(s))) return many(m[2], 'switch', m[1]);
  if ((m = /^(?:You may a|A)ttach (any number of|up to one|up to two)(?: target)? (Equipment|Auras and Equipment)( you control)? to (~|it|that creature)$/.exec(s))) return many(`${m[2] === 'Equipment' ? 'Equipment' : 'Auras and\/or Equipment'}${m[3] ?? ''}`, m[4] === '~' ? 'attachSelf' : 'attachSubj', m[1], { min: 0 });
  if ((m = /^Exile up to three target (.+?), then return them to the battlefield tapped under their owner's control$/.exec(s))) return many(m[1], 'flickT', 'up to three');
  // "For each opponent, … up to one target X that player controls …": uno per avversario.
  if ((m = /^For each opponent, (exile|tap|destroy|goad|~ deals (\d+) damage to) up to (?:one|two) target (.+?) that player controls( until ~ leaves the battlefield)?$/.exec(s)) && !/up to two/.test(s)) {
    const v = m[1] === 'exile' ? (m[4] ? 'hold' : 'exile') : m[2] ? 'dmg' : m[1];
    if (v === 'goad') return undefined;
    return many(`${m[3]}s an opponent controls`.replace(/s(?= an opponent)/, 's'), v, 'up to 9', { one: true, good: false, ...(m[2] && { n: Number(m[2]) }) });
  }
  return undefined;
});

// ————— Ritorni dal cimitero o dall'esilio —————

interface Back { w: 'subj' | 'self'; to: 'bf' | 'hand' | 'top'; as?: 'you' | 'owner'; tapped?: boolean; ctr?: string; ctrN?: number; xf?: boolean; fd?: boolean; att?: 'subj'; when?: 'end' | 'myUpkeep' | 'ownUpkeep'; if?: boolean; fromGy?: boolean }
function back(state: GameState, player: PlayerId, source: CardObject, id: number | undefined, d: Back, subject?: number) {
  const o = id === undefined ? undefined : state.players.flatMap((q) => [...q.graveyard, ...q.exile]).find((c) => c.id === id);
  if (!o || o.token || o.isToken) return;
  const owner = state.players[o.owner];
  for (const z of [owner.graveyard, owner.exile]) if (z.includes(o)) z.splice(z.indexOf(o), 1);
  setLastZ22(o.id);
  if (d.to === 'hand') { owner.hand.push(o); log(state, `${o.card.name} torna in mano a ${owner.name}.`, player); return; }
  if (d.to === 'top') { owner.library.unshift(o); log(state, `${o.card.name} va in cima al grimorio.`, player); return; }
  if (d.xf && !backFace(o.card)) { owner.graveyard.push(o); return; }
  const x = enterBattlefield(state, o, d.as === 'owner' ? o.owner : player);
  if (d.xf) transformPerm(state, x);
  if (d.tapped) x.tapped = true;
  if (/at the beginning of your next upkeep\. It gains haste/.test(o.card.oracleText ?? '')) x.permKw = [...(x.permKw ?? []), 'haste'];
  if (hasSubtype(x.obj, 'Aura') && x.attachedTo === undefined && !d.att) auraHost29(state, player, x);
  if (d.ctr) putCtr29(state, player, x, d.ctr, d.ctrN ?? 1);
  if (d.att && subject !== undefined && findPerm(state, subject)) x.attachedTo = subject;
  refreshAttachments(state);
  log(state, `${nm(state, x.obj)} torna sul campo di battaglia.`, x.controller);
}
/** Un'Aura che torna sul campo senza essere lanciata: chi la controlla sceglie cosa incanta. */
function auraHost29(state: GameState, player: PlayerId, a: Permanent) {
  const what = /^Enchant ([^\n(]+)/m.exec(a.obj.card.oracleText ?? '')?.[1].trim() ?? 'creature';
  const f = filterFrom(what);
  const xs = f ? state.battlefield.filter((x) => x !== a && ok29(state, player, a.obj, x, f) && !protectedFrom(x.obj, a.obj)) : [];
  if (!xs.length) return;
  // Per l'IA e finché non si sceglie: gli "Impetus" stanno bene sulle creature degli altri.
  const bad = /goaded|can't|loses|gets -/.test(a.obj.card.oracleText ?? '');
  xs.sort((x, y) => Number((x.controller === player) === bad) - Number((y.controller === player) === bad) || permValue0(y) - permValue0(x));
  a.attachedTo = xs[0].obj.id;
  if (state.players[player].isHuman && xs.length > 1) pickPerms11(state, player, a.obj, 'auraHost29', xs, 'cosa incanta?', 1, 1, [0]);
}
defineEffect({ id: 'auraHost29', resolve: () => true, pick: ({ state, src, ids, picks }) => { const a = src && findPerm(state, src.id); const h = findPerm(state, ids[picks[0] ?? 0]); if (a && h) { a.attachedTo = h.obj.id; refreshAttachments(state); } return true; } });
defineEffect({
  id: 'back29',
  resolve: ({ state, player, source, item, e }) => {
    const d = JSON.parse(String(e.s)) as Back;
    // "It": la carta appena esiliata come bersaglio, quella dell'innesco, altrimenti questa.
    const gone = LAST16?.kind === 'perm' && !findPerm(state, LAST16.id) ? LAST16.id : undefined;
    const id = d.w === 'self' ? source.id : gone ?? item?.subject ?? source.id;
    if (d.when) {
      delay29(state, { w: d.when === 'ownUpkeep' ? 'myUpkeep' : d.when, p: player, src: source, e: [c9('back29', { s: JSON.stringify({ ...d, when: undefined }), m: 1 })], text: `Torna ${d.w === 'self' ? source.card.name : 'la carta'}`, subject: d.w === 'self' ? item?.subject : id });
      return true;
    }
    if (d.if && !findPerm(state, source.id)) return true;
    back(state, player, source, id, d, item?.subject);
    return true;
  },
});
defineSentence29((s0) => {
  let s = s0;
  const d: Partial<Back> = {};
  let m: RegExpExecArray | null;
  if ((m = / if ~ is still on the battlefield$/.exec(s))) { d.if = true; s = s.slice(0, m.index); }
  if ((m = / at the beginning of (the next end step|your next upkeep)$/.exec(s))) { d.when = m[1] === 'the next end step' ? 'end' : 'myUpkeep'; s = s.slice(0, m.index); }
  if (/^Put that card on top of your library$/.test(s)) return [c9('back29', { s: JSON.stringify({ w: 'subj', to: 'top', ...d }) })];
  m = /^(Return|Put) (it|that card|~) (?:from your graveyard )?(to|onto) (its owner's hand|your hand|the battlefield)(.*)$/.exec(s);
  if (!m) return undefined;
  // "it" è la carta stessa quando l'innesco non parla di un'altra (lo decide chi risolve: senza soggetto vale la fonte).
  d.w = m[2] === '~' ? 'self' : 'subj';
  if (/ from your graveyard /.test(s) && d.w === 'self') d.fromGy = true;
  if (/hand$/.test(m[4])) { if (m[5]) return undefined; d.to = 'hand'; }
  else {
    d.to = 'bf';
    let r = m[5];
    const cut = (re: RegExp, f: (x: RegExpExecArray) => void) => { const x = re.exec(r); if (x) { f(x); r = r.slice(0, x.index) + r.slice(x.index + x[0].length); } };
    cut(/ transformed/, () => (d.xf = true));
    cut(/ tapped/, () => (d.tapped = true));
    cut(/ under (your|its owner's) control/, (x) => (d.as = x[1] === 'your' ? 'you' : 'owner'));
    cut(/ with (an?|two|three) (?:additional )?(\+1\/\+1|[a-z]+) counters? on (?:it|~)/, (x) => { d.ctr = x[2]; d.ctrN = num(x[1]) || 1; });
    cut(/ attached to that creature/, () => (d.att = 'subj'));
    if (r.trim()) return undefined;
  }
  if (!d.when && !d.xf && !d.ctr && !d.att && d.to === 'bf' && d.w === 'self') return undefined;
  return [c9('back29', { s: JSON.stringify(d) })];
});

// ————— Danno, vita, grimori degli altri —————

const byWho = (state: GameState, source: CardObject, item: StackItem | undefined, w: string): PlayerId[] => {
  if (w === 'that') return item?.subjectPlayer !== undefined ? [item.subjectPlayer] : [];
  if (w === 'def') { const d = defenderOf(state, source.id) ?? item?.subjectPlayer; return d !== undefined ? [d] : []; }
  return [];
};
defineEffect({
  id: 'dmgOth29',
  resolve: ({ state, player, source, item, e }) => { for (const q of opponents(state, player)) if (q.id !== item?.subjectPlayer) dealDamage(state, source, { kind: 'player', id: q.id }, Math.max(0, e.n ?? 0)); return true; },
});
defineEffect({ id: 'dmgNot29', resolve: ({ state, source, e, target }) => { if (target && (e.n ?? 0) > 0) dealDamage(state, source, target, e.n!, hasKw(source, 'deathtouch')); return true; } });
aim29('theirs', 'dmgNot29');
defineEffect({
  id: 'exTop29',
  resolve: ({ state, player, source, item, e }) => {
    const d = JSON.parse(String(e.s)) as { w: string; play?: 'turn' | 'next' | 'exiled'; any?: boolean; spell?: boolean; fd?: boolean };
    const who = d.w === 'each' ? opponents(state, player).map((q) => q.id) : d.w === 'all' ? alivePlayers(state).map((q) => q.id) : byWho(state, source, item, d.w);
    for (const p of who) {
      const q = state.players[p];
      const cs = q.library.splice(0, Math.max(0, e.n === X_N ? item?.amount ?? 0 : e.n ?? 1));
      if (!cs.length) continue;
      q.exile.push(...cs);
      setLastZ22(cs[cs.length - 1].id);
      if (d.play) exileToPlay(state, player, d.spell ? cs.filter((o) => !isLand(o)) : cs, { until: d.play, src: source.id, ...(d.any && { anyColor: true }) });
      else log(state, `${q.name} esilia ${cs.length === 1 ? cs[0].card.name : `${cs.length} carte`} dalla cima del grimorio.`, player);
    }
    return true;
  },
});
defineEffect({
  id: 'exPerm29',
  resolve: ({ state, source, item, e }) => {
    const d = JSON.parse(String(e.s)) as { w: string; sp: string };
    for (const p of byWho(state, source, item, d.w)) {
      const xs = state.battlefield.filter((x) => x.controller === p && (!d.sp || castSpec16(x.obj, d.sp))).sort((a, b) => permValue0(a) - permValue0(b));
      const n = Math.min(xs.length, Math.max(0, e.n ?? 1));
      if (n) pickPerms11(state, p, source, 'exPerm29', xs, `quali permanenti esili? (${n})`, n, n);
    }
    return true;
  },
  pick: ({ state, player, ids, picks }) => { for (const i of picks) { const x = findPerm(state, ids[i]); if (x) { log(state, `${state.players[player].name} esilia ${nm(state, x.obj)}.`, player); removePermanent(state, x, 'exile'); } } return true; },
});
defineEffect({
  id: 'shuffleGy29',
  resolve: ({ state, target, player }) => { if (target?.kind === 'player') { const q = state.players[target.id]; const cs = q.graveyard.splice(0); const r = rng(state); r.shuffle(cs); saveRng(state, r); q.library.push(...cs); log(state, `${q.name} mette ${cs.length} carte del cimitero in fondo al grimorio.`, player); } return true; },
});
AIM29.set('shuffleGy29', (state, me, _e, opts) => { const t = opts.filter((o) => o.kind === 'player' && o.id !== me).sort((a, b) => state.players[b.id].graveyard.length - state.players[a.id].graveyard.length)[0]; return t && state.players[t.id].graveyard.length ? { t, v: 2 } : undefined; });
/** Segnalini che ~ aveva quando ha lasciato il campo, o quelli del soggetto. */
defineEffect({
  id: 'those29',
  resolve: ({ state, player, source, item, e, target }) => {
    const x = e.m === 1 ? findPerm(state, source.id) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    const from = item?.subject !== undefined && item.subject !== source.id ? anyCard(state, item.subject) : source;
    const cs = (from?.x11?.ctrL29 ?? []) as [string, number][];
    if (!x || !cs.length) return true;
    for (const [k, n] of cs) if (k !== 'loyalty' && (e.s !== 'plus' || k === '+1/+1')) putCtr29(state, player, x, k, n);
    log(state, `${nm(state, x.obj)} riceve i segnalini di ${from!.card.name}.`, player);
    refreshAttachments(state);
    return true;
  },
});
defineEffect({ id: 'dbl29', resolve: ({ state, player, source, item, e, target }) => { const x = e.m === 1 ? findPerm(state, findPerm(state, source.id)?.attachedTo ?? -1) : e.m === 2 ? findPerm(state, source.id) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined; if (x) act29(state, player, source, item, x, { v: String(e.s).split(':')[0], ctr: String(e.s).split(':')[1] }); refreshAttachments(state); return true; } });
aim29('mine', 'those29');
AIM29.set('dbl29', (state, me, e, opts) => { const v = String((e as { s?: string }).s); const good = v.startsWith('dbl'); const t = opts.filter((o) => o.kind === 'perm').map((o) => findPerm(state, o.id)!).filter((x) => (x.controller === me) === good && allCtr29(x).length).sort((a, b) => allCtr29(b).reduce((n, [, k]) => n + k, 0) - allCtr29(a).reduce((n, [, k]) => n + k, 0))[0]; return t && { t: { kind: 'perm', id: t.obj.id } as TargetRef, v: 3 }; });
defineEffect({
  id: 'conniveX29',
  resolve: ({ state, target, e }) => { const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined; if (x) for (let i = 0; i < Math.max(0, e.n ?? 0); i++) connive(state, x.controller, x.obj); return true; },
});
aim29('mine', 'conniveX29');
defineEffect({
  id: 'dist29',
  resolve: ({ state, player, source, item, e }) => {
    const d = JSON.parse(String(e.s)) as { you: boolean; other: boolean; amt?: boolean };
    const n = d.amt ? item?.amount ?? num29(state, player, source, readCount('the amount of life you gained this turn')!) : Math.max(0, e.n ?? 0);
    if (n <= 0) return true;
    bag(source).dc21 = { left: n, max: 99, hit: [], k: '+1/+1', you: d.you, opp: false, ...(d.other && { other29: true }) } as never;
    distributeAsk(state, player, source);
    return true;
  },
});
defineEffect({
  id: 'ownerTok29',
  resolve: ({ state, source, e }) => {
    const o = exiledBy29(state, source.id)[0] ?? (LASTZ22 !== undefined ? anyCard(state, LASTZ22) : undefined);
    if (!o) return true;
    const d = JSON.parse(String(e.s)) as { col: string; sub: string };
    const mv = cmcOf(o);
    cardTokens(state, o.owner, { id: `own29-${d.sub}-${mv}`, name: d.sub, manaCost: '', cmc: 0, typeLine: `Creature — ${d.sub}`, oracleText: '', colors: d.col ? [d.col as 'U'] : [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '', power: String(mv), toughness: String(mv) });
    log(state, `${state.players[o.owner].name} crea ${d.sub} ${mv}/${mv}.`, o.owner);
    return true;
  },
});
import { cardTokens } from './tokens.ts';
defineEffect({
  id: 'keepTwo29',
  resolve: ({ state, source, item, e }) => {
    const p = item?.subjectPlayer;
    if (p === undefined) return true;
    const xs = creaturesOf(state, p).sort((a, b) => permValue0(b) - permValue0(a));
    if (xs.length <= (e.n ?? 2)) return true;
    pickPerms11(state, p, source, 'keepTwo29', xs, `quali creature tieni? (fino a ${e.n ?? 2}: le altre si sacrificano)`, 0, e.n ?? 2);
    return true;
  },
  pick: ({ state, player, ids, picks }) => { const keep = new Set(picks.map((i) => ids[i])); for (const id of ids) if (!keep.has(id)) { const x = findPerm(state, id); if (x && x.controller === player) sacrifice(state, x); } return true; },
});
defineEffect({
  id: 'sacAny29',
  resolve: ({ state, player, source }) => {
    const xs = state.battlefield.filter((x) => x.controller === player && x.obj.id !== source.id).sort((a, b) => permValue0(a) - permValue0(b));
    if (!xs.length) return true;
    const ai = xs.map((x, i) => [x, i] as const).filter(([x]) => (isLand(x.obj) && xs.filter((y) => isLand(y.obj)).length > 8) || !!x.obj.token).map(([, i]) => i).slice(0, 3);
    askOpt10(state, player, source, { why: 'sacAny29', options: xs.map((x) => x.obj.card.name), min: 0, max: xs.length, ai, ids: xs.map((x) => x.obj.id) }, 'quali permanenti sacrifichi? (peschi altrettante carte)');
    return true;
  },
  pick: ({ state, player, ids, picks }) => { let n = 0; for (const i of picks) { const x = findPerm(state, ids[i]); if (x) { sacrifice(state, x); n++; } } if (n) drawCards(state, player, n); log(state, `${state.players[player].name} sacrifica ${n} permanenti e pesca ${n} carte.`, player); return true; },
});
import { drawCards } from './draw.ts';

const COLS: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G', colorless: '' };
/** "That player / Defending player": chi. */
const who = (w: string) => (/^(?:that player|they)$/i.test(w) ? 'that' : 'def');
const withCount = (e: Effect, c: string): Effect => ({ ...e, x20: c } as unknown as Effect);
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^~ deals (\d+|X) damage to each other opponent$/.exec(s))) return [c9('dmgOth29', { n: m[1] === 'X' ? X_N : Number(m[1]) })];
  if ((m = /^~ deals (\d+|X) damage to any target that isn't an? ([A-Z][a-z]+|commander)$/.exec(s))) return [c9('dmgNot29', { n: m[1] === 'X' ? X_N : Number(m[1]), s: m[2], target: 'any' })];
  if ((m = new RegExp(`^(That player|Defending player|Each opponent|Each player) exiles the top (?:${NUM_RE} )?cards? of their library$`).exec(s))) return [c9('exTop29', { n: m[2] ? num(m[2]) : 1, s: JSON.stringify({ w: m[1] === 'Each opponent' ? 'each' : m[1] === 'Each player' ? 'all' : who(m[1]) }) })];
  // La prima carta del grimorio di un altro, che puoi giocare.
  if ((m = new RegExp(`^(?:Exile the top (?:${NUM_RE} )?cards? of that player's library|That player exiles the top (?:${NUM_RE} )?cards? of their library)(\\. |, then |, and )(.+)$`).exec(s))) {
    const p = play29(cap29(m[4]));
    return p && [c9('exTop29', { n: m[1] ?? m[2] ? num(m[1] ?? m[2]) : 1, s: JSON.stringify({ w: 'that', ...p }) })];
  }
  if ((m = /^Exile the top card of each opponent's library\. (.+)$/.exec(s)) || (m = /^Each opponent exiles the top card of their library\. (.+)$/.exec(s))) { const p = play29(m[1]); return p && [c9('exTop29', { n: 1, s: JSON.stringify({ w: 'each', ...p }) })]; }
  if ((m = new RegExp(`^(That player|Defending player) exiles ${NUM_RE} (.+?)s? they control$`).exec(s)) && (m[3] === 'permanent' || spec16Ok(m[3]))) return [c9('exPerm29', { n: num(m[2]), s: JSON.stringify({ w: who(m[1]), sp: m[3] === 'permanent' ? '' : m[3] }) })];
  if (/^(?:Up to one t|T)arget player puts all the cards from their graveyard on the bottom of their library in a random order$/.test(s)) return [c9('shuffleGy29', { target: 'player' })];
  if (/^Look at that player's hand$/.test(s)) return [c9('thatP19', { inner: [c9('lookHand', { target: 'player' })] })];
  if ((m = /^Put (those counters|its counters|its \+1\/\+1 counters) on (?:up to one )?target (.+)$/.exec(s))) { const f = filterFrom(m[2]); return f ? [c9('those29', { target: f, ...(/\+1/.test(m[1]) && { s: 'plus' }) })] : undefined; }
  if (/^Put (?:its|those) counters on ~$/.test(s)) return [c9('those29', { m: 1 })];
  if ((m = /^Double the number of (?:(each kind of counter)|([+-]1\/[+-]1|[a-z]+) counters) on (enchanted creature|equipped creature|~|(?:up to one )?target .+)$/.exec(s))) {
    const v = m[1] ? 'dbl' : `dbl:${m[2]}`;
    if (/^e/.test(m[3])) return [c9('dbl29', { m: 1, s: v })];
    if (m[3] === '~') return [c9('dbl29', { m: 2, s: v })];
    const f = filterFrom(m[3].replace(/^(?:up to one )?target /, ''));
    return f ? [c9('dbl29', { target: f, s: v })] : undefined;
  }
  if ((m = /^Remove all counters from (?:up to one )?target (.+)$/.exec(s))) { const f = filterFrom(m[1]); return f ? [c9('dbl29', { target: f, s: 'clear' })] : undefined; }
  if ((m = /^Target (.+?) connives X, where X is (.+)$/.exec(s))) { const f = filterFrom(m[1]); const c = readCount(m[2]); return f && c ? [withCount(c9('conniveX29', { target: f, n: X_N }), c)] : undefined; }
  if ((m = /^Distribute (X|up to that many|\w+) \+1\/\+1 counters among any number of (other )?target creatures( you control)?(?:, where X is (.+))?$/.exec(s))) {
    const c = m[4] ? readCount(m[4]) : undefined;
    if (m[1] === 'X' && !c) return undefined;
    const e = c9('dist29', { n: m[1] === 'X' ? X_N : /that/.test(m[1]) ? 0 : num(m[1]), s: JSON.stringify({ you: !!m[3], other: !!m[2], ...(/that/.test(m[1]) && { amt: true }) }) });
    return [c ? withCount(e, c) : e];
  }
  if ((m = /^The exiled card's owner creates an X\/X (\w+) ([A-Z][a-z]+) creature token, where X is the mana value of the exiled card$/.exec(s)) && m[1] in COLS) return [c9('ownerTok29', { s: JSON.stringify({ col: COLS[m[1]], sub: m[2] }) })];
  if ((m = /^That player chooses up to (two|three) creatures they control, then sacrifices the rest$/.exec(s))) return [c9('keepTwo29', { n: num(m[1]) })];
  if (/^Sacrifice any number of other permanents, then draw that many cards$/.test(s)) return [c9('sacAny29')];
  if ((m = new RegExp(`^Create (${NUM_RE.slice(1, -1)}|X) (tapped )?(Blood|Clue|Food|Treasure) tokens?$`).exec(s)) && m[1] === 'X') { const e: Effect = m[3] === 'Blood' ? bloodTokens.make({ count: X_N }) : m[3] === 'Treasure' ? { kind: 'treasure', n: X_N } : { kind: 'artifactToken', token: m[3] as 'Food', n: X_N }; return [m[2] ? c9('tappedTok16', { inner: [e] }) : e]; }
  if ((m = /^(That player|Defending player) adds (.+)$/.exec(s))) { const i = eff29(`add ${m[2].replace(/ they control\b/, ' you control')}`); return i && m[1] === 'That player' ? [c9('thatP19', { inner: [c9('asP22', { target: 'player', inner: i })] })] : undefined; }
  if (/^You recruit$/.test(s)) return eff29('recruit');
  if (/^(?:there is|there's) an additional combat phase after this phase$/i.test(s)) return eff29('after this phase, there is an additional combat phase');
  if (/^Exile it at end of combat, then return it to the battlefield transformed under your control$/.test(s)) return [c9('delay29', { s: 'eoc', inner: [{ kind: 'exileReturnTransformed' }] })];
  if (/^Transform it$/.test(s)) return eff29('transform ~');
  if ((m = /^(Another |Up to one other |Up to one )?[Tt]arget (.+?) gains (haste and )?myriad until end of turn$/.exec(s))) return eff29(`${m[1] ? (m[1] === 'Up to one ' ? '' : 'another ') : ''}target ${m[2]} gains ${m[3] ?? ''}"Myriad" until end of turn`);
  if ((m = /^Creatures you control (gain .+?) and get ([+-]X\/[+-][X0]) until end of turn, where X is (.+)$/.exec(s))) { const a = eff29(`creatures you control get ${m[2]} until end of turn, where X is ${m[3]}`); const b = eff29(`creatures you control ${m[1]} until end of turn`); return a && b ? [...a, ...b] : undefined; }
  if ((m = /^Create your choice of an? (\w+) token, an? (\w+) token, or an? (\w+) token$/.exec(s))) return eff29(`create a ${m[1]} token, a ${m[2]} token, or a ${m[3]} token`);
  if ((m = /^Attach (?:up to one )?target (Equipment|Aura or Equipment)( you control)? to ((?:up to one )?target .+|that creature|~|it)$/.exec(s)) && !/target/.test(m[3])) { const f = filterFrom(`${m[1]}${m[2] ?? ''}`); return f ? [c9('attEq29', { target: f, m: m[3] === '~' ? 1 : 0 })] : undefined; }
  return undefined;
});
defineEffect({ id: 'attEq29', resolve: ({ state, player, source, item, e, target }) => { const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined; if (x) act29(state, player, source, e.m ? undefined : item, x, { v: e.m ? 'attachSelf' : 'attachSubj' }); refreshAttachments(state); return true; } });
AIM29.set('attEq29', (state, me, _e, opts) => { const t = opts.map((o) => findPerm(state, o.id)).filter((x): x is Permanent => !!x && x.controller === me).sort((a, b) => cmcOf(b.obj) - cmcOf(a.obj))[0]; return t && { t: { kind: 'perm', id: t.obj.id } as TargetRef, v: 2 }; });
/** "You may play that card this turn", "… for as long as it remains exiled, and mana of any type can be spent to cast that spell". */
function play29(s0: string): { play: 'turn' | 'next' | 'exiled'; any?: boolean; spell?: boolean } | undefined {
  let s = s0;
  let any = false;
  const a = /,? and (?:mana of any type can be spent to cast (?:it|that spell|them|those spells|spells this way)|you may spend mana as though it were mana of any (?:color|type) to cast (?:it|that spell|those spells|them))$/.exec(s);
  if (a) { any = true; s = s.slice(0, a.index); }
  const C = '(?:that card|it|those cards|them|the exiled cards?)';
  const m = new RegExp(`^(?:You may (play|cast) ${C}(?: (this turn|until end of turn|until the end of your next turn|for as long as (?:it remains|they remain) exiled))|(Until end of turn|Until the end of your next turn), you may (play|cast) ${C})$`).exec(s);
  if (!m) return undefined;
  const t = m[2] ?? m[3];
  return { play: /next/.test(t) ? 'next' : /as long/.test(t) ? 'exiled' : 'turn', ...(any && { any: true }), ...((m[1] ?? m[4]) === 'cast' && { spell: true }) };
}
