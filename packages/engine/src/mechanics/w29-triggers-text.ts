/**
 * Ondata 29: bersagli descritti in modi nuovi, effetti su gruppi, effetti con una durata, "that many/that much",
 * effetti rimandati e riscritture di frasi.
 */
import { effectNeedsTarget, grantOk19, filterFrom, filterSpec, parseEffects, parseKeywordList, spec16Ok, withX } from '../abilities.ts';
import type { Effect, EquipBonus, Keyword, PermanentFilter } from '../abilities.ts';
import {
  addTemp, castSpec16, chargeOf, cmcOf, destroy, dealDamage, findPerm, hasKw, hasSubtype, isCreature, isLand, log, matchesFilter, minus28, nm, power, refreshAttachments,
  removePermanent, resolveEffects, restrict16, specMatches, toughness, 
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem } from '../types.ts';
import { NUM_RE, X_N, num } from '../text.ts';
import { phaseOut } from './blink.ts';
import { takeControl } from './control.ts';
import { addCounters, addPlusCounters } from './counters.ts';
import { goad } from './goad.ts';
import { c9, defineEffect, defineSentence29 } from './w29-reg-triggers.ts';
import { AIM29, type Dur29, addLasting29, crewOf, defenderOf, defineTarget29, it29, delay29, num29, readCount, subjectOf } from './w29-triggers-lib.ts';
import { notePerm, ptOf } from './turn-log.ts';

export const cap29 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const eff29 = (s: string): Effect[] | undefined => { const e = parseEffects(`${cap29(s.trim())}.`); return e?.length ? e : undefined; };

// ————— Bersagli —————

const STAT = (x: Permanent, k: string) => (k === 'mana value' ? cmcOf(x.obj) : k === 'power' ? power(x) : toughness(x));
const tail = (re: RegExp) => (s: string) => { const m = re.exec(s); return m ? { base: s.slice(0, m.index) + s.slice(m.index + m[0].length), m } : undefined; };
type TT = Parameters<typeof defineTarget29>[0];
const T = (id: string, re: RegExp, r: (m: RegExpExecArray) => object | undefined, ok: TT['ok']) => defineTarget29({ id, read: (s) => { const x = tail(re)(s); const d = x && r(x.m); return x && d ? { base: x.base, r: d } : undefined; }, ok });
T('cnt', / with (mana value|power|toughness) (less than or equal to|less than|equal to|greater than or equal to|greater than) ([^,]+?)(?= (?:you control|an opponent controls|that player controls)$|$)/, (m) => { const c = readCount(m[3]); return c ? { k: m[1], op: m[2], c } : undefined; },
  ({ state, player, perm, r, source }) => { if (r.k !== 'mana value' && !isCreature(perm.obj)) return false; const v = STAT(perm, r.k); const n = num29(state, player, source, r.c); return r.op === 'less than' ? v < n : r.op === 'equal to' ? v === n : r.op === 'greater than' ? v > n : r.op.startsWith('less') ? v <= n : v >= n; });
T('less', / with (lesser|equal or lesser) (mana value|power|toughness)$/, (m) => ({ k: m[2], eq: m[1] !== 'lesser' }), ({ state, perm, r, source, item }) => {
  const o = subjectOf(state, item, source);
  if (!o || (r.k !== 'mana value' && !isCreature(perm.obj))) return false;
  const n = r.k === 'mana value' ? cmcOf(o) : ptOf(state, o, r.k);
  return r.eq ? STAT(perm, r.k) <= n : STAT(perm, r.k) < n;
});
T('atkWho', /(?: that's)? attacking (you|that player|one of your opponents|a player)$/, (m) => ({ w: m[1] }), ({ state, player, perm, r, item }) => { const d = defenderOf(state, perm.obj.id); return d !== undefined && (r.w === 'you' ? d === player : r.w === 'that player' ? d === item?.subjectPlayer : r.w === 'a player' ? true : d !== player); });
T('crew', / that (?:crewed|saddled) (?:it|~) this turn$/, () => ({}), ({ state, perm, source }) => crewOf(state, source && findPerm(state, source.id)).includes(perm.obj.id));
T('noCtr', / (?:that doesn't have|without) an? ([+-]1\/[+-]1|[a-z]+) counter on it$/, (m) => ({ c: m[1] }), ({ perm, r }) => !(r.c === '+1/+1' ? (perm.counters ?? 0) > 0 : r.c === '-1/-1' ? (perm.counters ?? 0) < 0 : (perm.named?.[r.c] ?? 0) > 0));
T('isnt', / that isn't (?:an? )?(legendary|commander|[A-Z][a-z]+)$/, (m) => ({ w: m[1] }), ({ perm, r }) => !castSpec16(perm.obj, r.w));
T('notThat', / other than (?:that creature|it)$/, () => ({}), ({ perm, item }) => perm.obj.id !== item?.subject);
T('notHost', / other than (?:enchanted|equipped) creature$/, () => ({}), ({ state, perm, source }) => perm.obj.id !== (source && findPerm(state, source.id)?.attachedTo));
T('lowMv', / with the lowest mana value$/, () => ({}), ({ state, perm }) => state.battlefield.every((x) => isLand(x.obj) || cmcOf(x.obj) >= cmcOf(perm.obj)));
T('orPT', / with power or toughness (\d+) or (less|greater)$/, (m) => ({ n: Number(m[1]), up: m[2] === 'greater' }), ({ perm, r }) => isCreature(perm.obj) && (r.up ? power(perm) >= r.n || toughness(perm) >= r.n : power(perm) <= r.n || toughness(perm) <= r.n));
T('ctChosen', / of the chosen type(?= you control$|$)/, () => ({}), ({ state, perm, source }) => { const t = source && findPerm(state, source.id)?.chosenType; return !!t && hasSubtype(perm.obj, t); });
T('that', / that player controls(?= with )/, () => ({}), ({ perm, item }) => perm.controller === item?.subjectPlayer);
T('tokenOnly', /^(?:another )?token(?= you control$| an opponent controls$|$)/, () => ({}), ({ perm }) => !!(perm.obj.token || perm.obj.isToken));
T('defWith', / defending player controls(?= with )/, () => ({}), ({ state, perm, source }) => perm.controller === defenderOf(state, source?.id));
// "target token": quello che resta è vuoto, quindi la base è "permanent".
defineTarget29({ id: 'token', read: (s) => { const m = /^(another )?token( you control| an opponent controls| that player controls)?$/.exec(s); return m ? { base: `${m[1] ?? ''}permanent${m[2] ?? ''}`, r: {} } : undefined; }, ok: ({ perm }) => !!(perm.obj.token || perm.obj.isToken) });
defineTarget29({ id: 'aAndB', read: (s) => { const m = /^((?:another |other )?[A-Za-z]+) and\/or ([A-Za-z]+)( .+)?$/.exec(s); return m ? { base: `${m[1]} or ${m[2]}${m[3] ?? ''}`, r: {} } : undefined; }, ok: () => true });

// ————— Gruppi —————

const IRR: Record<string, string> = { Elves: 'Elf', Wolves: 'Wolf', Werewolves: 'Werewolf', Dwarves: 'Dwarf', Zombies: 'Zombie', Faeries: 'Faerie', Allies: 'Ally', Mercenaries: 'Mercenary', Octopuses: 'Octopus', Foxes: 'Fox', Leviathans: 'Leviathan' };
export const sing29 = (s: string) => s.replace(/ and\/or /g, ' or ').replace(/\b(creature|artifact|enchantment|land|planeswalker|permanent|token|card|commander)s\b/g, '$1').replace(/\b[A-Z][a-z]+s\b/g, (w) => IRR[w] ?? (/(?:ss|us)$/.test(w) ? w : w.slice(0, -1)));
/** "each creature defending player controls", "all other nonland permanents you control" → filtro; `undefined` se non è un gruppo capito. */
export function group29(s0: string): string | undefined {
  let s = s0.trim();
  const m = /^(?:each|all|every) /i.exec(s);
  if (m) s = s.slice(m[0].length);
  else if (!/^(?:other |attacking |blocking |tapped |untapped |non[a-z]+ |[a-z]+ )*(?:creatures|artifacts|enchantments|lands|permanents|planeswalkers|tokens|[A-Z][a-z]+s)\b/.test(s)) return undefined;
  if (/\btarget\b|["]/.test(s)) return undefined;
  s = s.replace(/^permanent you control that's an? (.+)$/, '$1 you control');
  s = sing29(s).replace(/ your opponents control\b/, ' an opponent controls').replace(/ (?:he or she|they) controls?\b/, ' that player controls').replace(/ of those opponents controls?\b/, ' an opponent controls').replace(/ enchanted player controls\b/, ' that player controls').replace(/ on the battlefield$/, '');
  if (/ with (?:a|one or more) .*counters on them/.test(s)) s = s.replace(/counters on them/, 'counter on it').replace('one or more', 'a');
  const q = / that player controls$/.exec(s);
  if (q) { const f = filterFrom(s.slice(0, q.index)) as string | undefined; return f && !/^2[89]\|/.test(f) ? `${f} that player controls` : undefined; }
  return filterFrom(s) as string | undefined;
}
export function inGroup29(state: GameState, player: PlayerId, source: CardObject, item: StackItem | undefined, f: string): Permanent[] {
  const that = / that player controls$/.test(f) && !f.startsWith('30|');
  const def = / defending player controls$/.test(f);
  const g = that ? f.replace(/ that player controls$/, '') : def ? f.replace(/ defending player controls$/, '') : f;
  const who = that ? item?.subjectPlayer : def ? defenderOf(state, source.id) ?? item?.subjectPlayer : undefined;
  if ((that || def) && who === undefined) return [];
  const spec = filterSpec(g);
  // "Each other creature" detto da un'Aura: non la creatura incantata.
  const host = /^(?:30\|\{"b":")?other /.test(f) ? findPerm(state, source.id)?.attachedTo : undefined;
  return state.battlefield.filter((x) => x.obj.id !== host && ((that || def) ? x.controller === who : true) && (spec ? specMatches(x, spec, player, source) : matchesFilter(x, g as PermanentFilter, player)));
}

/** Segnalini di qualunque tipo su un permanente (con le sostituzioni per i +1/+1). */
export function putCtr29(state: GameState, player: PlayerId, x: Permanent, ctr: string, n: number) {
  if (n <= 0) return;
  if (ctr === '+1/+1') addPlusCounters(state, x, n);
  else if (ctr === '-1/-1') minus28(state, x, n, player);
  // I segnalini sapere di una Saga li annuncia loreChapters, insieme ai capitoli.
  else { if (!/^[+-]\d\/[+-]\d$/.test(ctr) && !(ctr === 'lore' && x.lore !== undefined)) notePerm(state, 'ctrAny', x, { n, f: ctr, q: player }); putOther29(state, player, x, ctr, n); }
}
function putOther29(state: GameState, player: PlayerId, x: Permanent, ctr: string, n: number) {
  if (/^-0\/-\d$|^\+0\/\+\d$/.test(ctr)) addLasting29(state, { id: x.obj.id, d: { k: 'ever', p: player, t: state.turn, src: 0 }, b: { power: 0, toughness: Number(ctr.split('/')[1]) * n } });
  else if (ctr === 'charge') x.obj.charge = (x.obj.charge ?? 0) + n;
  else if (ctr === 'stun') x.stun = (x.stun ?? 0) + n;
  else if (ctr === 'loyalty') x.loyalty = (x.loyalty ?? 0) + n;
  else if (ctr === 'lore' && x.lore !== undefined) x.lore += n;
  else {
    addCounters(x, ctr, n);
    if (/^(?:flying|first strike|double strike|deathtouch|hexproof|indestructible|lifelink|menace|reach|trample|vigilance|haste)$/.test(ctr)) x.permKw = [...(x.permKw ?? []), ctr as Keyword];
  }
}
/** Tutti i segnalini di un permanente. */
export const allCtr29 = (x: Permanent): [string, number][] => [
  ...((x.counters ?? 0) > 0 ? [['+1/+1', x.counters!] as [string, number]] : []), ...((x.counters ?? 0) < 0 ? [['-1/-1', -x.counters!] as [string, number]] : []),
  ...Object.entries(x.named ?? {}).filter(([, v]) => v > 0), ...(chargeOf(x.obj) > 0 ? [['charge', chargeOf(x.obj)] as [string, number]] : []), ...((x.stun ?? 0) > 0 ? [['stun', x.stun!] as [string, number]] : []),
  ...((x.loyalty ?? 0) > 0 ? [['loyalty', x.loyalty!] as [string, number]] : []), ...((x.lore ?? 0) > 0 ? [['lore', x.lore!] as [string, number]] : []),
];
export function takeCtr29(x: Permanent, ctr: string, n: number) {
  if (ctr === '+1/+1') x.counters = (x.counters ?? 0) - n;
  else if (ctr === '-1/-1') x.counters = (x.counters ?? 0) + n;
  else if (ctr === 'charge' && !(x.named?.charge)) x.obj.charge = Math.max(0, (x.obj.charge ?? 0) - n);
  else if (ctr === 'stun') x.stun = Math.max(0, (x.stun ?? 0) - n);
  else if (ctr === 'loyalty') x.loyalty = Math.max(0, (x.loyalty ?? 0) - n);
  else { addCounters(x, ctr, -n); if (x.permKw?.includes(ctr as Keyword)) x.permKw = x.permKw.filter((k) => k !== ctr); }
}

interface Mass { g: string; v: string; ctr?: string; ex?: string[]; mvCtr?: string; and?: string }
defineEffect({
  id: 'mass29',
  resolve: ({ state, player, source, item, e }) => {
    const d = JSON.parse(String(e.s)) as Mass;
    const n = Math.max(0, e.n ?? 0);
    const self = findPerm(state, source.id);
    let xs = inGroup29(state, player, source, item, d.g);
    if (d.ex) xs = xs.filter((x) => !d.ex!.some((s) => castSpec16(x.obj, s)));
    if (d.mvCtr) { const k = d.mvCtr === '+1/+1' ? self?.counters ?? 0 : d.mvCtr === 'age' ? self?.age ?? self?.named?.age ?? 0 : self?.named?.[d.mvCtr] ?? 0; xs = xs.filter((x) => cmcOf(x.obj) === k); }
    for (const x of xs) {
      if (d.v !== 'dmg' && !state.battlefield.includes(x)) continue;
      switch (d.v) {
        case 'dmg': dealDamage(state, source, { kind: 'perm', id: x.obj.id }, n, hasKw(source, 'deathtouch')); break;
        case 'destroy': destroy(state, x); break;
        case 'exile': removePermanent(state, x, 'exile'); break;
        case 'hold': removePermanent(state, x, 'exile'); if (self && state.players[x.obj.owner].exile.includes(x.obj)) (self.holding ??= []).push(x.obj.id); break;
        case 'bounce': removePermanent(state, x, 'hand'); break;
        case 'tap': x.tapped = true; break;
        case 'untap': x.tapped = false; break;
        case 'goad': if (isCreature(x.obj)) goad(state, x, player); break;
        case 'ctr': putCtr29(state, player, x, d.ctr!, n || 1); break;
        case 'unctr': { const has = allCtr29(x).find(([k]) => k === d.ctr); if (has) takeCtr29(x, d.ctr!, Math.min(has[1], n || 1)); break; }
        case 'clear': for (const [k, v] of allCtr29(x)) takeCtr29(x, k, v); break;
        case 'dbl': for (const [k, v] of allCtr29(x)) if (!d.ctr || d.ctr === k) putCtr29(state, player, x, k, v); break;
        case 'phase': phaseOut(state, x); break;
        case 'steal': if (x.controller !== player) takeControl(state, player, x); break;
        case 'noBlock': restrict16(state, x, 'block'); break;
        case 'dblPow': addTemp(x, Math.max(0, power(x)), 0); break;
        case 'dblTou': addTemp(x, 0, Math.max(0, toughness(x))); break;
      }
      if (d.and === 'untap' && state.battlefield.includes(x)) x.tapped = false;
    }
    log(state, `${nm(state, source)}: effetto su ${xs.length} permanenti.`, player);
    refreshAttachments(state);
    return true;
  },
});
const mass = (g: string | undefined, v: string, n?: number, more: Partial<Mass> = {}): Effect[] | undefined => (g ? [c9('mass29', { ...(n !== undefined && { n }), s: JSON.stringify({ g, v, ...more }) })] : undefined);
const N1 = (w: string | undefined) => (!w || w === 'a' || w === 'an' ? 1 : w === 'X' ? X_N : num(w));

defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if (/["]/.test(s)) return undefined;
  if ((m = new RegExp(`^~ deals (${NUM_RE.slice(1, -1)}|X) damage to (each [^,]+)$`).exec(s)) && !/ and /.test(m[2])) return /creature|planeswalker|[A-Z]/.test(m[2]) ? mass(group29(m[2]), 'dmg', N1(m[1])) : undefined;
  if ((m = /^Destroy each creature with mana value equal to the number of ([+-]1\/[+-]1|[a-z]+) counters on ~$/.exec(s))) return mass('creature', 'destroy', undefined, { mvCtr: m[1] });
  if ((m = /^(Destroy|Exile|Tap|Untap|Goad|Return) ((?:each|all) .+?)( until ~ leaves the battlefield| to (?:its|their) owners?'s? hands?)?(?: except for (.+))?$/.exec(s))) {
    if ((m[1] === 'Return') !== /owner/.test(m[3] ?? '')) return undefined;
    if (/until/.test(m[3] ?? '') && m[1] !== 'Exile') return undefined;
    const ex = m[4]?.split(/, and |, | and /).map(sing29);
    if (ex && !ex.every(spec16Ok)) return undefined;
    return mass(group29(m[2]), m[1] === 'Exile' && m[3] ? 'hold' : m[1] === 'Return' ? 'bounce' : m[1].toLowerCase(), undefined, ex ? { ex } : {});
  }
  if ((m = /^Put (an?|two|three|X) ([+-]\d\/[+-]\d|[a-z]+) counters? on (each .+?)(, then untap them)?$/.exec(s))) return mass(group29(m[3]), 'ctr', N1(m[1]), { ctr: m[2], ...(m[4] && { and: 'untap' }) });
  if ((m = /^Remove an? ([+-]\d\/[+-]\d|[a-z]+) counter from (each .+)$/.exec(s))) return mass(group29(m[2]), 'unctr', 1, { ctr: m[1] });
  if ((m = /^Remove all counters from (each .+|all .+)$/.exec(s))) return mass(group29(m[1]), 'clear');
  if ((m = /^Double the number of (?:(each kind of counter)s?|([+-]1\/[+-]1) counters) on (each .+)$/.exec(s))) return mass(group29(m[3]), 'dbl', undefined, m[2] ? { ctr: m[2] } : {});
  if ((m = /^(All .+|Each .+) phases? out$/.exec(s))) return mass(group29(m[1]), 'phase');
  if ((m = /^Gain control of (all .+?)(, then untap (?:all .+|them))?$/.exec(s))) return mass(group29(m[1]), 'steal', undefined, m[2] ? { and: 'untap' } : {});
  if ((m = /^Double the (power|toughness) of (each .+) until end of turn$/.exec(s))) return mass(group29(m[2]), m[1] === 'power' ? 'dblPow' : 'dblTou');
  if ((m = /^((?:Other |All )?[^,.]+?s(?: [^,.]+?)?) can't block this turn$/.exec(s)) && !/target/i.test(m[1])) return mass(group29(m[1].replace(/^[A-Z](?=[a-z]+s\b)/, (c) => (/^(?:Creatures|Other|All)/.test(m![1]) ? c.toLowerCase() : c))), 'noBlock');
  return undefined;
});

// ————— Durate —————

const DUR: [RegExp, Dur29['k']][] = [
  [/ for as long as you control ~$/, 'ctl'], [/ for as long as ~ remains on the battlefield$/, 'src'], [/ until your next (?:turn|upkeep)$/, 'nt'], [/ until the end of your next turn$/, 'nte'],
  [/ for as long as (?:it|that creature) has an? ([a-z]+|\+1\/\+1) counter on it$/, 'ctr'], [/ for as long as ~ remains attached to it$/, 'att'],
];
interface Last { k: Dur29['k']; c?: string; w: 'T' | 'it' | 'self'; b?: Partial<EquipBonus>; base?: [number, number]; blank?: boolean; g?: string }
/** "Until end of turn, X" / "X until end of turn": solo per frasi che nessun'altra regola ha letto. */
function eot29(s: string): { rest: string; k: 'eot'; c?: string } | undefined {
  const m = /^Until end of turn, ([^"]+(?:"[^"]+")?)$/.exec(s);
  if (m && !/until end of turn/.test(m[1])) return { rest: cap29(m[1]), k: 'eot' };
  const t = / until end of turn$/.exec(s);
  return t ? { rest: s.slice(0, t.index), k: 'eot' } : undefined;
}
function lastOf(s: string): { rest: string; k: Dur29['k']; c?: string } | undefined {
  for (const [re, k] of DUR) { const m = re.exec(s); if (m) return { rest: s.slice(0, m.index), k, ...(m[1] && { c: m[1] }) }; }
  const m = /^(Until your next turn|Until the end of your next turn), (.+)$/.exec(s);
  return m ? { rest: cap29(m[2]), k: m[1].includes('end') ? 'nte' : 'nt' } : undefined;
}
/** "gets +1/+1 and gains flying", "loses all abilities and has base power and toughness 1/1", "can't attack or block", "becomes a 4/5 green Treefolk creature". */
function body29(x: string): Pick<Last, 'b' | 'base' | 'blank'> | undefined {
  const out: Pick<Last, 'b' | 'base' | 'blank'> = {};
  const b: Partial<EquipBonus> = {};
  let m: RegExpExecArray | null;
  // "gains flying, vigilance, and trample": un solo pezzo.
  const parts = x.replace(/, and (?=(?:has|loses|can't|gets?|gains?|becomes|is|doesn't) )/g, ' ¦ ').replace(/,? and (?=(?:has|have|loses?|can't|gets?|gains?|becomes?|is|doesn't|don't) )/g, ' ¦ ').replace(/, (?=(?:has|loses|becomes|gets) )/g, ' ¦ ').split(' ¦ ');
  for (const p of parts) {
    if ((m = /^gets? ([+-]\d+)\/([+-]\d+)$/.exec(p))) { b.power = Number(m[1]); b.toughness = Number(m[2]); }
    else if ((m = /^(?:gains?|has|have) (?!base)(.+)$/.exec(p)) && !/"/.test(p)) { const k = parseKeywordList(m[1]); if (!k) return undefined; b.keywords = [...(b.keywords ?? []), ...k]; }
    else if ((m = /^(?:gains?|has|have) "([^"]+?)\.?"$/.exec(p))) { if (!grantOk19(m[1])) return undefined; b.grant19 = [...(b.grant19 ?? []), m[1]]; }
    else if (/^loses? all abilities$/.test(p)) out.blank = true;
    else if ((m = /^(?:has|have) base power and toughness (\d+)\/(\d+)$/.exec(p))) out.base = [Number(m[1]), Number(m[2])];
    else if (/^can't attack or block$/.test(p)) b.cantAttackOrBlock = true;
    else if (/^can't attack$/.test(p)) b.cantAttack15 = true;
    else if (/^can't block$/.test(p)) b.cantBlock = true;
    else if (/^(?:doesn't|don't) untap during (?:its|their) controllers?'s? untap steps?$/.test(p) || /^can't become untapped$/.test(p)) b.noUntap = true;
    else if ((m = /^becomes? an? (\d+)\/(\d+) (?:(?:white|blue|black|red|green) )?((?:[A-Z][a-z]+ )+)creature$/.exec(p))) { out.base = [Number(m[1]), Number(m[2])]; b.add19 = `creature ${m[3].trim()}`; }
    else if ((m = /^becomes? an artifact creature with base power and toughness (\d+)\/(\d+)$/.exec(p))) { out.base = [Number(m[1]), Number(m[2])]; b.add19 = 'artifact creature'; }
    else if ((m = /^(?:becomes?|is) an? ((?:[A-Z][a-z]+ ?)+) in addition to (?:its|their) other (?:creature )?types$/.exec(p))) b.add19 = [b.add19, m[1].trim()].filter(Boolean).join(' ');
    else return undefined;
  }
  return { ...out, ...(Object.keys(b).length > 0 && { b }) };
}
defineEffect({
  id: 'last29',
  resolve: ({ state, player, source, item, target, e }) => {
    const d = JSON.parse(String(e.s)) as Last;
    const xs = d.g ? inGroup29(state, player, source, item, d.g) : d.w === 'T' ? [target?.kind === 'perm' ? findPerm(state, target.id) : undefined] : d.w === 'self' ? [findPerm(state, source.id)] : [it29(state, source, item)];
    for (const x of xs) {
      if (!x) continue;
      const b = d.b && { ...d.b, ...(d.b.keywords && { keywords: d.b.keywords }), ...(e.n !== undefined && d.b.power === X_N && { power: e.n, toughness: d.b.toughness === X_N ? e.n : d.b.toughness }) };
      addLasting29(state, { id: x.obj.id, d: { k: d.k, p: player, t: state.turn, src: source.id, ...(d.c && { c: d.c }) }, ...(b && { b }), ...(d.base && { base: d.base }), ...(d.blank && { blank: true }) });
      log(state, `${nm(state, x.obj)}: effetto ${d.k === 'nt' ? 'fino al prossimo turno' : d.k === 'ever' ? 'permanente' : 'duraturo'} di ${nm(state, source)}.`, player);
    }
    refreshAttachments(state);
    return true;
  },
});
const goodBody = (d: Last) => !d.blank && !d.b?.cantAttackOrBlock && !d.b?.cantBlock && !d.b?.cantAttack15 && !d.b?.noUntap && !(d.base && d.base[0] < 3 && !d.b?.add19) && (d.b?.power ?? 0) >= 0 && (d.b?.toughness ?? 0) >= 0;
AIM29.set('last29', (state, me, e, opts) => {
  const d = JSON.parse(String((e as { s?: string }).s)) as Last;
  const mine = goodBody(d);
  const t = opts.map((o) => findPerm(state, o.id)).filter((x): x is Permanent => !!x && (x.controller === me) === mine).sort((a, b) => power(b) + cmcOf(b.obj) - power(a) - cmcOf(a.obj))[0];
  return t && { t: { kind: 'perm', id: t.obj.id }, v: 2 + cmcOf(t.obj) };
});
defineSentence29((s0) => {
  let s = s0;
  let m: RegExpExecArray | null;
  const l = lastOf(s) ?? eot29(s) ?? (/ (?:in addition to (?:its|their) other (?:creature )?types|loses? all abilities|base power and toughness \d+\/\d+)$/.test(s) ? { rest: s, k: 'ever' as const } : undefined);
  if (!l) return undefined;
  s = l.rest.replace(/\. (?:It's|They're) still (?:a )?lands?$/, '');
  if (/^~ /.test(s) && (l.k === 'src' || l.k === 'ctl')) return undefined;
  if (/\.|until end of turn/.test(s.replace(/"[^"]*"/g, ''))) return undefined;
  const mk = (w: Last['w'], body: string, g?: string) => { const b = body29(body); return b && { s: JSON.stringify({ k: l.k, ...(l.c && { c: l.c }), w, ...b, ...(g && { g }) }) }; };
  if ((m = /^(?:Up to one |Up to one other |Another |Any number of )?(?:[Oo]ther )?[Tt]arget (.+?) ((?:gets|gains|loses|has|can't|becomes|doesn't) .+)$/.exec(s)) && !/^Any number/.test(s)) {
    const other = /^(?:Up to one other|Another)/.test(s);
    const f = filterFrom(`${other ? 'another ' : ''}${m[1]}`);
    const x = f && mk('T', m[2]);
    return x ? [c9('last29', { target: f, ...x })] : undefined;
  }
  if ((m = /^(It|That creature|That permanent|That artifact|~) ((?:gets|gains|loses|has|can't|becomes|doesn't|is) .+)$/.exec(s)) || (m = /^(It)('s an? .+)$/.exec(s))) {
    const x = mk(m[1] === '~' ? 'self' : 'it', m[2].replace(/^'s /, 'is '));
    return x ? [c9('last29', x)] : undefined;
  }
  if ((m = /^((?:Other )?[Cc]reatures .+?|(?:Each |All )(?:other )?.+?) ((?:gets?|gains?|loses?|have|has|can't|don't) .+)$/.exec(s))) {
    const g = group29(m[1].replace(/^Creatures/, 'creatures').replace(/^Other/, 'other'));
    const x = g && mk('it', m[2], g);
    return x ? [c9('last29', x)] : undefined;
  }
  return undefined;
});

// ————— "That many", "that much" —————

/** Come amt20, ma con un bersaglio per l'effetto interno. */
defineEffect({
  id: 'amtT29',
  resolve: ({ state, player, source, item, e, target }) => {
    if (target) resolveEffects(state, player, source, withX(e.inner ?? [], item?.amount ?? 0), [target], item);
    return true;
  },
});
AIM29.set('amtT29', (state, me, e, opts) => {
  const i = ((e as { inner?: Effect[] }).inner ?? [])[0] as Effect & { kind: string };
  const good = i?.kind === 'counters' || (i?.kind === 'c9' && i.id === 'ctr20' && !/-1|stun/.test(String(i.s))) || (i?.kind === 'pump' && i.power >= 0);
  const v = (t: (typeof opts)[number]) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return x ? cmcOf(x.obj) + (isCreature(x.obj) ? power(x) : 0) + 1 : 2; };
  const t = opts.filter((o) => ((o.kind === 'player' ? o.id : findPerm(state, o.id)?.controller) === me) === good).sort((a, b) => v(b) - v(a))[0];
  return t && { t, v: v(t) };
});
defineSentence29((s) => {
  if (!/\bthat (?:many|much|amount of)\b/.test(s) || /\bX\b/.test(s)) return undefined;
  const t = s.replace(/\bdeals that much damage\b/, 'deals X damage').replace(/\bdeals that amount of damage\b/, 'deals X damage').replace(/\bthat much life\b/, 'X life').replace(/\bthat many\b/, 'X').replace(/\bAdd that much (\{[WUBRGC]\})/, 'Add X $1').replace(/\btwice X\b/, 'twice that many');
  if (/\bthat (?:many|much)\b/.test(t) || t === s) return undefined;
  const e = parseEffects(`${t}.`);
  if (!e?.length || !JSON.stringify(e).includes(String(X_N)) || /"x20"|k28\|/.test(JSON.stringify(e))) return undefined;
  const ts = e.filter(effectNeedsTarget);
  if (!ts.length) return [c9('amt20', { inner: e })];
  if (ts.length > 1 || e.length > 1) return undefined;
  const i = e[0] as Effect & { target?: string; filter?: string; kind: string; who?: string };
  const tg = i.kind === 'counters' ? i.filter ?? 'creature' : i.kind === 'damage' && !['any', 'player', 'opponent', 'creature'].includes(String(i.target)) ? ({ creatureOrPlaneswalker: 'creature or planeswalker' } as Record<string, string>)[String(i.target)] : i.who ? (i.who === 'opponent' ? 'opponent' : 'player') : i.target;
  return tg ? [c9('amtT29', { target: tg as PermanentFilter, inner: e })] : undefined;
});
defineEffect({ id: 'mana29', resolve: ({ state, player, e }) => { const n = Math.max(0, e.n ?? 0); for (let i = 0; i < n; i++) state.players[player].manaPool.push(...(String(e.s).split('') as 'R'[])); log(state, `${state.players[player].name} aggiunge ${n * String(e.s).length} mana ${e.s}.`, player); return true; } });
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^(?:You a|A)dd (${NUM_RE.slice(1, -1)}|X|twice that many|an additional) \\{([WUBRGC])\\}$`).exec(s)) || (m = /^Add (an additional) \{([WUBRGC])\}$/.exec(s))) return [c9('mana29', { n: m[1] === 'X' ? X_N : m[1] === 'an additional' ? 1 : num(m[1]), s: m[2] })];
  if ((m = /^Add \{([WUBRGC])\} for each (.+)$/.exec(s))) { const c = readCount(`the number of ${m[2]}`) ?? readCount(m[2]); return c ? [{ ...c9('mana29', { n: X_N, s: m[1] }), x20: c } as unknown as Effect] : undefined; }
  if ((m = /^That player adds ((?:\{[WUBRGC]\})+)$/.exec(s))) return [c9('thatP19', { inner: [c9('asP22', { target: 'player', inner: [c9('mana29', { n: 1, s: m[1].replace(/[{}]/g, '') })] })] })];
  return undefined;
});

// ————— Effetti rimandati —————

defineEffect({
  id: 'delay29',
  resolve: ({ state, player, source, item, e }) => {
    const it = it29(state, source, item);
    delay29(state, { w: String(e.s) as 'end', p: player, src: source, e: e.inner ?? [], text: `${source.card.name}: effetto rimandato`, subject: it && it.obj.id !== source.id ? it.obj.id : item?.subject, sp: item?.subjectPlayer, ...(item?.amount !== undefined && { amount: item.amount }) });
    return true;
  },
});
const WHEN: Record<string, string> = { 'the next end step': 'end', 'your next end step': 'myEnd', 'the end step': 'end', 'your next upkeep': 'myUpkeep', 'the next upkeep': 'upkeep', "the next turn's upkeep": 'upkeep' };
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  let w: string | undefined, b: string | undefined;
  if ((m = /^At the beginning of (the next end step|your next end step|your next upkeep|the next upkeep|the next turn's upkeep), ([^"]+)$/.exec(s))) { w = WHEN[m[1]]; b = m[2]; }
  else if ((m = /^At end of combat, ([^"]+)$/.exec(s))) { w = 'eoc'; b = m[1]; }
  else if ((m = /^([^"]+) at the beginning of (the next end step|your next end step|your next upkeep|the next upkeep|the next turn's upkeep)$/.exec(s))) { w = WHEN[m[2]]; b = m[1]; }
  else if ((m = /^([^"]+) at end of combat$/.exec(s))) { w = 'eoc'; b = m[1]; }
  // Una frase sola: il resto dell'effetto non si rimanda.
  if (!w || !b || /\. |, then |^you may\b/i.test(b) || (/ and /.test(b) && / at (?:the beginning|end)/.test(s.slice(-60))) || /\b(?:at the beginning|at end of combat|this turn|this way|those|them|they)\b|\btarget\b.*\btarget\b/i.test(b)) return undefined;
  // "Return ~ / it …": di chi si parla si sa solo dopo; qui solo frasi senza carte da cercare in altre zone.
  const e = eff29(b);
  return e && !/graveSelf|retThat|returnSelf/.test(JSON.stringify(e)) ? [c9('delay29', { s: w, inner: e })] : undefined;
});

// ————— Riscritture —————

const RW: [RegExp, string | ((...a: string[]) => string)][] = [
  [/^It deals /, '~ deals '],
  [/^Up to one other target /, 'Another target '],
  [/^(Tap|Untap|Destroy|Exile|Goad|Airbend|Detain|Transform) up to one other target /, '$1 another target '],
  [/^(.+) up to one other target (.+)$/, '$1 another target $2'],
  [/^(Transform|Detain|Untap|Goad|Suspect|Airbend) up to one target /, '$1 target '],
  [/^(Remove .+? from|Put .+? on) up to one target /, '$1 target '],
  [/ fights up to one target /, ' fights target '],
  [/^For each opponent, you may put up to one target (.+?) that player controls /, 'For each opponent, put up to one target $1 that player controls '],
  [/ to any target that isn't a commander$/, ' to any target'],
];
defineSentence29((s) => {
  for (const [re, to] of RW.slice(0, 8)) {
    const t = s.replace(re, to as string);
    if (t === s) continue;
    // "It deals" è questo permanente solo se la frase non parla di un'altra creatura (lo controlla chi chiama con ~).
    if (re === RW[0][0]) continue;
    const e = parseEffects(`${t}.`);
    if (e?.length) return e;
  }
  return undefined;
});
