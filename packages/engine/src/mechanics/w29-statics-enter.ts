/**
 * Ondata 29, area "statics": entrare nel campo di battaglia e i costi scritti in modo insolito.
 *
 * - `ewc29`   i segnalini (e le parole chiave) con cui la carta entra; `grpEnt29` quelli dati ad altri; `tapE29` chi entra TAPpato;
 * - copie: cloni dal cimitero, con testo, segnalini o tipi in più;
 * - costi aggiuntivi e alternativi, Morph e Ciclo pagati non in mana, Ciclo con X;
 * - conteggi nuovi.
 */
import { MANA32, vita32 } from './registry.ts';
import { mimeo31 } from './w31-statics1-lib.ts';
import type { Card } from '@iac/cards';
import { cond18, extraCost29, grantOk19, KNOWN_KEYWORDS, type Keyword, list27, scriptFor, sub16 } from '../abilities.ts';
import type { CardScript } from '../abilities.ts';
import { parseCost, planPayment, type ManaCost } from '../mana.ts';
import { askOpt10, bag, castSpec16, cmcOf, colorsOf, costOk28, creaturesOf, cycled16, evalFor29, exiledWith25, findPerm, gate9Open, isCreature, isLand, log, opponents, pay, payCost28, permSpec18, power, st11, toughness, ward21Do, x11Perms } from '../game.ts';
import type { ActivatedAbility } from '../abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import type { Extra28 } from './extra-costs.ts';
import { drawCards } from './draw.ts';
import { defineCost, defineCount, defineEffect, defineLine, defineRewrite } from './w29-reg-statics.ts';
import { rules28 } from './restrict.ts';
import { type Cnt29, count29, ctrs29, desc29, type G29, group29, inGroup29 } from './w29-statics.ts';

const NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const W = '(a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\d+|X|twice X)';
const isKw = (s: string): s is Keyword => (KNOWN_KEYWORDS as readonly string[]).includes(s);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const COLS: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };

// ---------------------------------------------------------------------------------------------
// Conteggi
// ---------------------------------------------------------------------------------------------

defineCount<{ k: string; a?: string; b?: string }>({
  id: 'misc29',
  read: (c) => {
    let m: RegExpExecArray | null;
    if ((m = /^(?:equipped|enchanted) creature's (power|toughness)$/.exec(c))) return { k: 'host', a: m[1] };
    if ((m = /^(?:the )?(?:number of )?(?:(.+?) )?cards? exiled with (?:~|it)$/.exec(c))) { const sp = m[1] ? desc29(m[1]) : ''; return sp === undefined ? undefined : { k: 'exw', a: sp }; }
    if ((m = /^the exiled (?:creature )?card's (power|toughness|mana value)$/.exec(c))) return { k: 'excard', a: m[1] };
    if (/^the highest life total among players$/.test(c)) return { k: 'maxLife', a: 'all' };
    if (/^the highest life total among your opponents$/.test(c)) return { k: 'maxLife', a: 'opp' };
    if ((m = /^the number of (white|blue|black|red|green) mana symbols in the mana costs of cards in your graveyard$/.exec(c))) return { k: 'gySym', a: COLS[m[1]] };
    if (/^the number of permanents of the chosen color your opponents control$/.test(c)) return { k: 'chCol' };
    if (/^the number of untapped artifacts, creatures, and lands you control$/.test(c)) return { k: 'mine', a: 'untapped artifact|untapped creature|untapped land' };
    if (/^the number of permanents you control that are Spirits and\/or enchantments$/.test(c)) return { k: 'mine', a: 'Spirit|enchantment' };
    if ((m = /^(?:the number of )?(?:other )?(.*?) ?cards in your opponents' graveyards$/.exec(c))) { const sp = m[1] ? desc29(m[1]) : ''; return sp === undefined ? undefined : { k: 'oppGy', a: sp }; }
    if (/^the number of other creature cards in your graveyard$/.test(c)) return { k: 'gyO', a: 'creature' };
    if (/^the greatest number of cards an opponent has drawn this turn$/.test(c)) return { k: 'oppDrawn' };
    if (/^the greatest number of creatures a player controls$/.test(c)) return { k: 'maxCr' };
    if (/^(?:the number of )?creatures? that convoked (?:it|~)$/.test(c)) return { k: 'conv' };
    if (/^the total life lost by your opponents this turn$/.test(c)) return { k: 'oppLost' };
    if (/^the greatest power among creatures you control and creature cards in your graveyard$/.test(c)) return { k: 'gpowGy' };
    if ((m = /^(?:the number of )?(.+?) cards? you own in exile and in your graveyard$/.exec(c))) { const sp = m[1] === 'instant and sorcery' ? 'instant or sorcery' : desc29(m[1]); return sp ? { k: 'exGy', a: sp } : undefined; }
    if (/^(?:the number of )?opponents? who control(?:s)? a creature with power 4 or greater$/.test(c)) return { k: 'opp4' };
    if (/^(?:the number of )?(?:the )?players? who controls? more lands than you$/.test(c)) return { k: 'moreLands' };
    if (/^(?:the number of )?lands? your opponents control that could produce \{C\}$/.test(c)) return { k: 'oppC' };
    if (/^cards? you've cycled or discarded this turn$/.test(c)) return { k: 'discN' };
    if (/^(?:the number of )?times? you've cast (?:a|your) commander from the command zone this game$/.test(c)) return { k: 'cmdN' };
    if (/^different mana values? among instant and sorcery cards in your graveyard$/.test(c)) return { k: 'gyMv', a: 'instant or sorcery' };
    if ((m = /^(?:the number of )?tapped (.+?) you control$/.exec(c))) { const sp = desc29(m[1]); return sp ? { k: 'mine', a: `tapped ${sp}` } : undefined; }
    return undefined;
  },
  value: ({ state, player, r, source }) => {
    const p = state.players[player];
    const me = source && findPerm(state, source.id);
    const n = (v: string | undefined) => { const x = parseInt(v ?? '0', 10); return Number.isFinite(x) ? Math.max(0, x) : 0; };
    switch (r.k) {
      case 'host': { const h = me?.attachedTo !== undefined ? findPerm(state, me.attachedTo) : undefined; return h ? Math.max(0, r.a === 'power' ? power(h) : toughness(h)) : 0; }
      case 'exw': return me ? exiledWith25(state, me).filter((o) => !r.a || castSpec16(o, r.a)).length : 0;
      case 'excard': { const o = me ? exiledWith25(state, me).at(-1) : undefined; return !o ? 0 : r.a === 'mana value' ? cmcOf(o) : n(r.a === 'power' ? o.card.power : o.card.toughness); }
      case 'maxLife': return Math.max(0, ...state.players.filter((q) => !q.lost && (r.a === 'all' || q.id !== player)).map((q) => q.life));
      case 'gySym': return p.graveyard.reduce((s, o) => s + (o.card.manaCost.match(/\{[^}]+\}/g) ?? []).filter((x) => x.includes(r.a!)).length, 0);
      case 'chCol': return me?.chosenColor ? state.battlefield.filter((x) => x.controller !== player && colorsOf(x.obj).includes(me.chosenColor!)).length : 0;
      case 'mine': return state.battlefield.filter((x) => x.controller === player && r.a!.split('|').some((s) => permSpec18(x, s))).length;
      case 'oppGy': return opponents(state, player).reduce((s, q) => s + state.players[q.id].graveyard.filter((o) => !r.a || castSpec16(o, r.a)).length, 0);
      case 'gyO': return p.graveyard.filter((o) => o !== source && castSpec16(o, r.a!)).length;
      case 'oppDrawn': { const d = state.w9?.drawsTurn === state.turn ? state.w9.draws ?? {} : {}; return Math.max(0, ...opponents(state, player).map((q) => d[q.id] ?? 0)); }
      case 'maxCr': return Math.max(0, ...state.players.map((q) => creaturesOf(state, q.id).length));
      case 'conv': return String(source?.x11?.conv24 ?? '').split(',').filter(Boolean).length;
      case 'oppLost': return opponents(state, player).reduce((s, q) => { const v = st11(state)[`lsN23:${q.id}`] as { t: number; n: number } | undefined; return s + (v?.t === state.turn ? v.n : 0); }, 0);
      case 'gpowGy': return Math.max(0, ...creaturesOf(state, player).map(power), ...p.graveyard.filter((o) => isCreature(o)).map((o) => n(o.card.power)));
      case 'exGy': return [...p.graveyard, ...p.exile].filter((o) => castSpec16(o, r.a!)).length;
      case 'opp4': return opponents(state, player).filter((q) => creaturesOf(state, q.id).some((x) => power(x) >= 4)).length;
      case 'moreLands': { const l = (id: number) => state.battlefield.filter((x) => x.controller === id && isLand(x.obj)).length; return opponents(state, player).filter((q) => l(q.id) > l(player)).length; }
      case 'oppC': return state.battlefield.filter((x) => x.controller !== player && isLand(x.obj) && !x.obj.token && scriptFor(x.obj.card).manaAbilities.some((a) => a.produces.some((o) => o.includes('C')))).length;
      case 'discN': { const v = st11(state)[`discN23:${player}`] as { t: number; n: number } | undefined; const c = st11(state)[`cycN29:${player}`] as { t: number; n: number } | undefined; return (v?.t === state.turn ? v.n : 0) + (c?.t === state.turn ? c.n : 0); }
      case 'cmdN': return Object.values(p.commanderCasts).reduce((a, b) => a + b, 0);
      case 'gyMv': return new Set(p.graveyard.filter((o) => castSpec16(o, r.a!)).map(cmcOf)).size;
    }
    return 0;
  },
});

// ---------------------------------------------------------------------------------------------
// Segnalini all'entrata
// ---------------------------------------------------------------------------------------------

interface Ewc29 { k?: string; n: number | 'X' | '2X'; cnt?: Cnt29; kws?: Keyword[]; g?: string[]; c?: string; kick?: boolean; xMin?: number; esc?: boolean }
/** "two +1/+1 counters and a lifelink counter", "X charge counters": tipi e quantità. */
function ctrList(t: string): { k: string; n: Ewc29['n'] }[] | undefined {
  const out: { k: string; n: Ewc29['n'] }[] = [];
  for (const p of t.replace(/ on (?:it|~)$/, '').split(/,? and (?=an? |one |two |three |X )|, (?=an? |one |two |three )/)) {
    const m = new RegExp(`^${W} (?:additional )?(\\+1\\/\\+1|-1\\/-1|\\+1\\/\\+0|[a-z]+(?: strike)?) counters?$`).exec(p.trim());
    if (!m || m[2] === '+1/+0') return undefined;
    out.push({ k: m[2], n: m[1] === 'X' ? 'X' : m[1] === 'twice X' ? '2X' : NUM[m[1]] ?? Number(m[1]) });
  }
  return out;
}
function ewcLine(l0: string): Ewc29[] | undefined {
  let l = l0;
  let m: RegExpExecArray | null;
  const B: Partial<Ewc29> = {};
  if ((m = /^If ~ was kicked, (?:it|~) enters with (.+)$/.exec(l))) { B.kick = true; l = `~ enters with ${m[1]}`; }
  else if ((m = /^If ([^,]+), ~ enters with (.+)$/.exec(l)) || ((m = /^(~ enters with .+?) if (.+)$/.exec(l)) && (m = [m[0], m[2], m[1].replace(/^~ enters with /, '')] as unknown as RegExpExecArray))) { const c = cond18(m[1]); if (!c) return undefined; B.c = c; l = `~ enters with ${m[2]}`; }
  else if ((m = /^~ enters with (.+?) unless (.+)$/.exec(l))) { const c = cond18(m[2]); if (!c) return undefined; B.c = `not22:${c}`; l = `~ enters with ${m[1]}`; }
  if (!(m = /^~ enters with (.+)$/.exec(l))) return undefined;
  let t = m[1];
  const out: Ewc29[] = [];
  const push = (cs: { k: string; n: Ewc29['n'] }[] | undefined, cnt?: Cnt29) => { if (!cs) return false; for (const c of cs) out.push({ ...B, ...c, ...(cnt && { cnt }) }); return true; };
  // "… on it. If X is 5 or more, it enters with an additional X +1/+1 counters on it."
  if ((m = /^(.+?)\. If X is (\d+) or more, it enters with an additional X \+1\/\+1 counters on it$/.exec(t))) { out.push({ ...B, k: '+1/+1', n: 'X', xMin: Number(m[2]) }); t = m[1]; }
  // "a +1/+1 counter on it plus an additional +1/+1 counter on it for each …"
  t = t.replace(/ on it plus an additional /, ' on it and an additional ').replace(/\ban additional \+1/g, 'a +1');
  if ((m = /^(.+? on (?:it|~)) and (.+? on (?:it|~) for each .+)$/.exec(t)) && !/ for each /.test(m[1])) { if (!push(ctrList(m[1]))) return undefined; t = m[2]; }
  if ((m = /^(.+? for each .+?) and (an? .+? on (?:it|~) for each .+)$/.exec(t))) { const a = ewcLine(`~ enters with ${m[1]}`); if (!a) return undefined; out.push(...a.map((x) => ({ ...B, ...x }))); t = m[2]; }
  // "with flying and with X +1/+1 counters on it", "… on it and with flying", "… on it and with \"…\"".
  if ((m = /^([a-z ]+) and with (.+)$/.exec(t)) && isKw(m[1])) { out.push({ ...B, n: 0, kws: [m[1]] }); t = m[2]; }
  if ((m = /^(.+? on (?:it|~)) and with ([a-z ]+|"[^"]+")$/.exec(t))) {
    if (m[2].startsWith('"')) { const q = m[2].slice(1, -1).replace(/\.$/, ''); if (!grantOk19(q)) return undefined; out.push({ ...B, n: 0, g: [q] }); } else if (isKw(m[2])) out.push({ ...B, n: 0, kws: [m[2]] }); else return undefined;
    t = m[1];
  }
  if ((m = /^a number of (?:additional )?(\+1\/\+1|-1\/-1|[a-z]+) counters on it equal to (.+)$/.exec(t))) { const c = count29(m[2]); return c && push([{ k: m[1], n: 1 }], c) ? out : undefined; }
  if ((m = /^X (\+1\/\+1|-1\/-1|[a-z]+) counters on it, where X is (.+)$/.exec(t))) { const c = count29(m[2]); return c && push([{ k: m[1], n: 1 }], c) ? out : undefined; }
  if ((m = /^(.+? on (?:it|~)) for each (.+)$/.exec(t))) { const cs = ctrList(m[1]); const c = count29(m[2]); return cs && c && cs.every((x) => typeof x.n === 'number') && push(cs, c) ? out : undefined; }
  if (!/ on (?:it|~)$/.test(t)) return undefined;
  return push(ctrList(t)) ? out : undefined;
}
defineLine((script, line, isSpell) => {
  if (isSpell || !/\benters\b/.test(line)) return false;
  const rs = ewcLine(line.replace(/\.$/, '').replace(/^[A-Z][\w' ]+ — /, ''));
  if (!rs || (rs.some((r) => r.n === 'X' || r.n === '2X' || r.xMin) && !script.hasX)) return false;
  for (const r of rs) list27(script, 'ewc29', r);
  return true;
});
export function addCtr29(x: Permanent, k: string, n: number) {
  if (!n) return;
  if (k === '+1/+1') x.counters = (x.counters ?? 0) + n;
  else if (k === '-1/-1') x.counters = (x.counters ?? 0) - n;
  else if (k === 'stun') x.stun = (x.stun ?? 0) + n;
  else if (k === 'loyalty') x.loyalty = (x.loyalty ?? 0) + n;
  else if (k === 'lore' && x.lore !== undefined) x.lore += n;
  else if (k === 'shield') bag(x).shield15 = Number(x.x11?.shield15 ?? 0) + n;
  else {
    x.named = { ...(x.named ?? {}), [k]: (x.named?.[k] ?? 0) + n };
    if (isKw(k)) x.permKw = [...(x.permKw ?? []), k];
  }
}
interface Grp29 { g: G29; n?: number; cnt?: Cnt29; own?: 'has'; k: string; type?: string; notHand?: boolean; adv?: boolean; kinds?: boolean }
defineLine((script, line, isSpell) => {
  if (isSpell || !/ enters? with /.test(line) || line.startsWith('~')) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const grp = (s0: string): { g: G29; notHand?: boolean; adv?: boolean } | undefined => {
    let s = s0;
    let notHand = false;
    let adv = false;
    if (/ that wasn't cast from your hand$/.test(s)) { notHand = true; s = s.replace(/ that wasn't cast from your hand$/, ''); }
    if (/ that has an Adventure$/.test(s)) { adv = true; s = s.replace(/ that has an Adventure$/, ''); }
    const g = group29(s);
    return g?.length === 1 && g[0].k === 'grp' ? { g: g[0], ...(notHand && { notHand }), ...(adv && { adv }) } : undefined;
  };
  if ((m = /^(.+?) enters? with a number of additional \+1\/\+1 counters on (?:it|them) equal to (.+?)( and as an? ([A-Z][a-z]+) in addition to its other types)?$/.exec(l))) {
    const g = grp(m[1]);
    const c = count29(m[2]);
    return g && c ? list27(script, 'grpEnt29', { ...g, k: '+1/+1', n: 1, cnt: c, ...(m[4] && { type: m[4] }) } satisfies Grp29) : false;
  }
  if ((m = /^(.+?) enters? with an additional X \+1\/\+1 counters on (?:it|them), where X is (.+)$/.exec(l))) { const g = grp(m[1]); const c = count29(m[2]); return g && c ? list27(script, 'grpEnt29', { ...g, k: '+1/+1', n: 1, cnt: c } satisfies Grp29) : false; }
  if ((m = new RegExp(`^(.+?) enters? with ${W} additional (\\+1\\/\\+1|loyalty|[a-z]+) counters? on (?:it|them)(?: for each (.+?)(?: you already control)?)?$`).exec(l)) && m[2] !== 'X') {
    const g = grp(m[1]);
    const c = m[4] ? count29(/you already control$/.test(l) ? `${m[4]} you control` : m[4]) : undefined;
    return g && (!m[4] || c) ? list27(script, 'grpEnt29', { ...g, k: m[3], n: NUM[m[2]] ?? Number(m[2]), ...(c && { cnt: c }) } satisfies Grp29) : false;
  }
  if ((m = /^For each kind of counter on ~, each (other .+? you control) enters with a counter of that kind on it$/.exec(l))) { const g = grp(cap(m[1])); return g ? list27(script, 'grpEnt29', { ...g, k: '', kinds: true } satisfies Grp29) : false; }
  return false;
});
/** Mentre entra: i suoi segnalini e quelli dati dagli altri permanenti. */
export function entering29(state: GameState, x: Permanent) {
  const o = x.obj;
  if (!o.token && !o.faceDown) for (const r of rules28<Ewc29>(x, 'ewc29')) {
    if (r.kick && !o.kicked) continue;
    const X = o.xPaid ?? 0;
    if (r.xMin && X < r.xMin) continue;
    if (r.c && !gate9Open(state, x.controller, r.c, { obj: o, controller: x.controller })) continue;
    const n = (r.n === 'X' ? X : r.n === '2X' ? 2 * X : r.n) * (r.cnt ? evalFor29(state, x.controller, r.cnt, o) : 1);
    if (r.k) addCtr29(x, r.k, n);
    if (r.kws) x.permKw = [...(x.permKw ?? []), ...r.kws];
    if (r.g) x.permKw = [...(x.permKw ?? []), ...r.g.map((g) => `g19:${g}` as Keyword)];
  }
  for (const w of x11Perms(state, 'grpEnt29')) for (const r of rules28<Grp29>(w, 'grpEnt29')) {
    if (w === x || !inGroup29(state, w, x, r.g)) continue;
    if (r.notHand && o.x11?.from21 === 'hand') continue;
    if (r.adv && !(o.card.layout === 'adventure' || (o.card.faces ?? []).some((f) => /\bAdventure\b/.test(f.typeLine)))) continue;
    if (r.kinds) { for (const k of ['+1/+1', '-1/-1', 'stun', ...Object.keys(w.named ?? {})]) if (ctrs29(w, k) > 0) addCtr29(x, k, 1); continue; }
    addCtr29(x, r.k, (r.n ?? 1) * (r.cnt ? evalFor29(state, w.controller, r.cnt, w.obj) : 1));
    if (r.type) x.permKw = [...(x.permKw ?? []), `t29:${r.type}` as Keyword];
  }
}

// Chi entra TAPpato (o STAPpato).
defineLine((script, line, isSpell) => {
  if (isSpell || !/\benters? (?:un)?tapped\b/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^~ enters tapped if (.+)$/.exec(l)) || (m = /^~ enters tapped unless (.+)$/.exec(l))) { const c = cond18(m[1]); return c ? list27(script, 'tapS29', { c: / tapped if /.test(l) ? c : `not22:${c}` }) : false; }
  let c: string | undefined;
  let s = l;
  if ((m = /^As long as ([^,]+), (.+)$/.exec(l))) { c = cond18(m[1]); if (!c) return false; s = cap(m[2]); }
  s = s.replace(/^Creatures played by your opponents enter/, 'Creatures your opponents control enter');
  if ((m = /^(.+?) enters? (tapped|untapped)$/.exec(s)) && m[1] !== '~') { const g = group29(m[1]); return g && g.every((x) => x.k === 'grp') ? list27(script, 'tapE29', { g, tap: m[2] === 'tapped', ...(c && { c }) }) : false; }
  return false;
});
export function enterTap29(state: GameState, x: Permanent) {
  if (!x.obj.token && !x.tapped && rules28<{ c: string }>(x, 'tapS29').some((r) => gate9Open(state, x.controller, r.c, { obj: x.obj, controller: x.controller }))) x.tapped = true;
  for (const w of x11Perms(state, 'tapE29')) for (const r of rules28<{ g: G29[]; tap: boolean; c?: string }>(w, 'tapE29')) if (w !== x && (!r.c || gate9Open(state, w.controller, r.c, w)) && r.g.some((g) => inGroup29(state, w, x, g))) x.tapped = r.tap;
}

// ---------------------------------------------------------------------------------------------
// Copie
// ---------------------------------------------------------------------------------------------

export interface Clone29 { gy?: 'any' | 'you'; fromBf?: boolean; ent?: boolean; other?: boolean; ctrX?: boolean; same?: boolean; shield?: boolean; keepText?: boolean; exile?: boolean; tapIt?: boolean; van?: number; veh?: number; ptSelf?: boolean; cr2?: boolean; c?: string; crTxt31?: string; mimeo31?: boolean; ex31?: string; col31?: boolean }
defineLine((script, line, isSpell) => {
  if (isSpell || script.clone10 || !/ enter (?:tapped )?as a copy of /.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const x: Clone29 = {};
  if ((m = /^If (.+?), you may have ~ enter (.+)$/.exec(l))) { const c = cond18(m[1]); if (!c) return false; x.c = c; l = `You may have ~ enter ${m[2]}`; }
  if (/\. When you do, exile that card$/.test(l)) { x.exile = true; l = l.replace(/\. When you do, exile that card$/, ''); }
  if ((m = /^(.+)\. When you do, tap the copied creature and it doesn't untap during its controller's untap step for as long as you control ~$/.exec(l))) { x.tapIt = true; l = m[1]; }
  if ((m = /^(.+)\. If you do, it enters with additional counters on it equal to the same number and kinds of counters the copied permanent has on it$/.exec(l))) { x.same = true; l = m[1]; }
  if (!(m = /^You may have ~ enter( tapped)? as a copy of (?:any|an?|(another)) (.+?)(?:, except (.+))?$/.exec(l))) return false;
  const cl: NonNullable<CardScript['clone10']> = { from: 'spec19' };
  if (m[1]) cl.extra = 'tapped';
  if (m[2]) x.other = true;
  let what = m[3];
  let q: RegExpExecArray | null;
  if ((q = /^(.+?) card in (a|your) graveyard( that was put there from the battlefield this turn)?$/.exec(what))) { x.gy = q[2] === 'your' ? 'you' : 'any'; if (q[3]) x.fromBf = true; what = q[1]; }
  else {
    if (/ that entered this turn$/.test(what)) { x.ent = true; what = what.replace(/ that entered this turn$/, ''); }
    if (/ you control\b/.test(what)) { cl.ctl = 'you'; what = what.replace(/ you control\b/, ''); } else if (/ an opponent controls\b/.test(what)) { cl.ctl = 'opp'; what = what.replace(/ an opponent controls\b/, ''); }
    what = what.replace(/ on the battlefield\b/, '');
  }
  const pw = / with (?:power|toughness) \d+ or (?:greater|less)$/.exec(what);
  const sp = desc29(pw ? what.slice(0, pw.index) : what);
  if (!sp) return false;
  cl.spec = sp + (pw?.[0] ?? '');
  const qs: string[] = [];
  const ex = (m[4] ?? '').replace(/"([^"]+)"/g, (_x, t: string) => (qs.push(t.replace(/\.$/, '')), 'Q20'));
  for (const p0 of ex.split(/, and, | and, |, and |, (?=if |has |is |it )| and (?=it|its|has|~)/).filter(Boolean)) {
    const p = p0.trim();
    if (/^(?:it )?has Q20$/.test(p) && qs.length === 1 && grantOk19(qs[0])) cl.txt20 = qs[0];
    else if ((q = /^(?:it's |is )(\d+)\/(\d+) ([A-Za-z ]+?) in addition to its other (?:creature )?types$/.exec(p.replace(/^(it's |is )an? /, '$1')))) { cl.pt = [Number(q[1]), Number(q[2])]; cl.add = q[3]; }
    else if ((q = /^(?:it's |is )(?:an? )?([A-Za-z ]+?) in addition to its other (?:creature )?types$/.exec(p))) cl.add = `${cl.add ? `${cl.add} ` : ''}${q[1].replace(/ and /g, ' ')}`;
    else if (/^it (?:isn't|is not) legendary$/.test(p)) cl.notLegend = true;
    else if (/^(?:its|~'s) name is ~$/.test(p)) cl.keepName = true;
    else if ((q = /^(?:it )?has ([a-z, ]+)$/.exec(p))) {
      for (const k of q[1].split(/,? and |, /)) if (isKw(k)) cl.kws = [...(cl.kws ?? []), k]; else if (/^(?:myriad|dethrone|melee|changeling)$/.test(k) && !cl.txt20) cl.txt20 = cap(k); else return false;
    } else if (/^it has ~'s other abilities$/.test(p)) x.keepText = true;
    else if (/^it enters with X additional \+1\/\+1 counters on it$/.test(p)) x.ctrX = true;
    else if (/^it enters with a shield counter on it if you control that creature$/.test(p)) x.shield = true;
    else if (/^it has vanishing 3 if that creature doesn't have vanishing$/.test(p)) x.van = 3;
    else if ((q = /^it's a Vehicle artifact with crew (\d+)$/.exec(p))) x.veh = Number(q[1]);
    else if (/^it loses all other card types$/.test(p) && x.veh) continue;
    else if (/^its power and toughness are equal to ~'s power and toughness$/.test(p)) x.ptSelf = true;
    else if (/^if it's a creature, it enters with two additional \+1\/\+1 counters on it$/.test(p)) x.cr2 = true;
    else return false;
  }
  if (x.ctrX && !script.hasX) return false;
  if (x.c && !x.c) return false;
  cl.x29 = x;
  script.clone10 = cl;
  return true;
});
const pseudo = (o: CardObject, controller: PlayerId): Permanent => ({ obj: o, controller, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
/** Le carte del cimitero che un clone di quest'ondata può copiare (come permanenti finti). */
export function cloneGy29(state: GameState, player: PlayerId, c: NonNullable<CardScript['clone10']>): Permanent[] | undefined {
  const x = c.x29;
  if (x?.ex31) return state.players.flatMap((p) => p.exile.filter((o) => castSpec16(o, 'creature') && Number((o.x11?.xc30 as Record<string, number> | undefined)?.[x.ex31!] ?? 0) > 0).map((o) => pseudo(o, p.id)));
  if (!x?.gy) return undefined;
  const died = st11(state).died23 as { t: number; l: { o: CardObject }[] } | undefined;
  return state.players.filter((p) => x.gy === 'any' || p.id === player).flatMap((p) => p.graveyard.filter((o) => castSpec16(o, c.spec!) && (!x.fromBf || (died?.t === state.turn && died.l.some((d) => d.o.id === o.id)))).map((o) => pseudo(o, p.id)));
}
export const cloneOk29 = (state: GameState, player: PlayerId, x: Clone29 | undefined, p: Permanent) => !x || (!(x.ent && p.enteredTurn !== state.turn) && !(x.c && !gate9Open(state, player, x.c)));
/** Le modifiche al testo della copia. */
export function cloneCard29(copy: Card, x: Clone29 | undefined, orig: Card): Card {
  if (!x) return copy;
  const c = { ...copy };
  const own = (orig.faces?.[0]?.oracleText ?? orig.oracleText).split('\n').filter((l) => !/ enter (?:the battlefield )?as a copy of /.test(l)).join('\n');
  if (x.keepText) c.oracleText = `${c.oracleText}\n${own.split(orig.name).join(copy.name).split(orig.name.split(',')[0]).join(copy.name)}`;
  if (x.van && !/\bVanishing\b/i.test(c.oracleText)) c.oracleText = `${c.oracleText}\nVanishing ${x.van}`;
  if (x.veh) { c.typeLine = `${/\bLegendary\b/.test(c.typeLine) ? 'Legendary ' : ''}Artifact — Vehicle`; c.oracleText = `${c.oracleText}\nCrew ${x.veh}`; }
  if (x.col31) c.colors = [...orig.colors];
  if (x.crTxt31 && /\bCreature\b/.test(c.typeLine)) c.oracleText = `${c.oracleText}\n${x.crTxt31}`;
  if (x.ptSelf) { c.power = orig.power; c.toughness = orig.toughness; }
  if (c.faces?.length) c.faces = [{ ...c.faces[0], oracleText: c.oracleText, typeLine: c.typeLine, power: c.power, toughness: c.toughness }, ...c.faces.slice(1)];
  return c;
}
export function cloned29(state: GameState, player: PlayerId, perm: Permanent, of: Permanent, x: Clone29 | undefined, plus: (n: number) => void) {
  if (!x) return;
  if (x.ctrX) plus(perm.obj.xPaid ?? 0);
  if (x.cr2 && isCreature(perm.obj)) plus(2);
  if (x.shield && of.controller === player) addCtr29(perm, 'shield', 1);
  if (x.same) for (const k of ['+1/+1', '-1/-1', 'stun', ...Object.keys(of.named ?? {})]) { const n = ctrs29(of, k); if (n > 0) { if (k === '+1/+1') plus(n); else addCtr29(perm, k, n); } }
  if (x.tapIt) { of.tapped = true; bag(of.obj).lock21 = JSON.stringify({ src: perm.obj.id, k: 'ctl', ctl: player }); }
  if (x.mimeo31) mimeo31(state, player, perm, of.obj.id);
  if (x.exile) for (const p of state.players) if (p.graveyard.includes(of.obj)) { p.graveyard.splice(p.graveyard.indexOf(of.obj), 1); p.exile.push(of.obj); log(state, `${of.obj.card.name} va in esilio.`, player); }
}

// ---------------------------------------------------------------------------------------------
// Costi
// ---------------------------------------------------------------------------------------------

/** "Exile two green cards from your hand", "Reveal a red card in your hand". */
const handCards = (state: GameState, player: PlayerId, sp: string, not: CardObject) => state.players[player].hand.filter((o) => o !== not && (!sp || castSpec16(o, sp)));
defineCost<{ n: number; sp: string; rev?: boolean }>({
  id: 'hand29',
  read: (p) => {
    const m = /^(Exile|Reveal) (an?|two|three) (?:(.+?) )?cards? (?:from|in) your hand$/.exec(p);
    if (!m) return undefined;
    const sp = m[3] ? desc29(m[3]) : '';
    return sp === undefined ? undefined : { n: NUM[m[2]], sp, ...(m[1] === 'Reveal' && { rev: true }) };
  },
  ok: ({ state, player, perm, r }) => handCards(state, player, r.sp, perm.obj).length >= r.n,
  pay: ({ state, player, perm, r }) => {
    const p = state.players[player];
    const xs = handCards(state, player, r.sp, perm.obj).sort((a, b) => Number(isLand(b)) - Number(isLand(a)) || cmcOf(a) - cmcOf(b)).slice(0, r.n);
    if (!r.rev) for (const o of xs) { p.hand.splice(p.hand.indexOf(o), 1); p.exile.push(o); }
    log(state, `${p.name} ${r.rev ? 'rivela' : 'esilia dalla mano'} ${xs.map((o) => o.card.name).join(', ')}.`, player, r.rev ? xs : []);
  },
});
/** Costi aggiuntivi dei permanenti: gli stessi delle magie. */
defineLine((script, line, isSpell) => {
  if (isSpell || script.x11?.addCost19 || !/^As an additional cost to cast ~, /.test(line)) return false;
  const l = line.replace(/\bartifacts, creatures, and\/or lands you control/, 'artifacts or creatures or lands you control').replace(/\bcreatures and\/or lands you control/, 'creatures or lands you control');
  const s = sub16(l, true);
  if (!s) return false;
  if (s.x11?.addCost19) { (script.x11 ??= {}).addCost19 = s.x11.addCost19; return true; }
  if (s.sacrificeCreature && !script.sacrificeCreature) { script.sacrificeCreature = true; if (s.sacrificeFilter) script.sacrificeFilter = s.sacrificeFilter; return true; }
  return false;
});
/** Le regole "If C, you may cast ~ without paying its mana cost" anche per i permanenti. */
defineLine((script, line, isSpell) => {
  if (isSpell || script.alt10) return false;
  const l = line.replace(/\.$/, '');
  const s = /^If .+, you may cast ~ without paying its mana cost$/.test(l) ? sub16(l, true) : undefined;
  if (s?.alt10) { script.alt10 = s.alt10; return true; }
  return false;
});
/** Morph, Megamorph, Disguise e Ciclo pagati in altro modo. */
function parts29(t: string): Extra28 | undefined {
  let life = 0;
  const ps: string[] = [];
  for (const p of t.split(/, (?=[A-Z])/)) { const m = /^Pay (\d+) life$/.exec(p); if (m) life += Number(m[1]); else ps.push(p); }
  const e = ps.length ? extraCost29(ps) : {};
  return e && { ...e, ...(life && { life }) };
}
defineLine((script, line, isSpell) => {
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if (!isSpell && (m = /^(Morph|Megamorph|Disguise)—((?:\{[^}X]+\})+, )?(.+)$/.exec(l)) && !script.morph) { const e = parts29(m[3]); if (!e) return false; script.morph = { mana: (m[2] ?? '{0}').replace(', ', ''), ...(m[1] === 'Megamorph' && { mega: true }) }; (script.x11 ??= {}).morph29 = JSON.stringify(e); return true; }
  if ((m = /^Cycling—((?:\{[^}X]+\})+, )?(.+)$/.exec(l)) && !script.cycling) { const e = parts29(m[2]); if (!e) return false; script.cycling = { mana: (m[1] ?? '{0}').replace(', ', ''), landcycling: false }; (script.x11 ??= {}).cyc29 = JSON.stringify(e); return true; }
  if ((m = /^Cycling ((?:\{[^}]+\})*\{X\}(?:\{[^}]+\})*)$/.exec(l)) && !script.cycling) { script.cycling = { mana: m[1], landcycling: false }; return true; }
  if ((m = /^Cycling abilities you activate cost \{(\d+)\} less to activate$/.exec(l))) return list27(script, 'cycLess29', { n: Number(m[1]) });
  if ((m = /^As long as (.+), you may pay \{0\} rather than pay cycling costs$/.exec(l))) { const c = cond18(m[1]); return c ? list27(script, 'cycLess29', { c, free: true }) : false; }
  if (/^You may pay \{0\} rather than pay the cycling cost of the first card you cycle each turn$/.test(l)) return list27(script, 'cycLess29', { first: true, free: true });
  return false;
});
const asPerm = (o: CardObject, player: PlayerId) => ({ obj: o, controller: player }) as Permanent;
const extraOf = (o: CardObject, key: string): Extra28 | undefined => { const s = scriptFor(o.card).x11?.[key]; return s ? (JSON.parse(String(s)) as Extra28) : undefined; };
export function extraOk29(state: GameState, player: PlayerId, o: CardObject, key: 'morph29' | 'cyc29'): boolean {
  const e = extraOf(o, key);
  // La carta ciclata non può pagare il proprio costo.
  return !e || ((!e.life || state.players[player].life > e.life) && (!e.cost17?.length || costOk28(state, player, asPerm(o, player), { cost17: e.cost17.map((c) => (c.k === 'discard' && key === 'cyc29' ? { ...c, n: c.n + 1 } : c)) } as ActivatedAbility)));
}
export function extraPay29(state: GameState, player: PlayerId, o: CardObject, key: 'morph29' | 'cyc29') {
  const e = extraOf(o, key);
  if (!e) return;
  if (e.life) { state.players[player].life -= e.life; vita32(state, player, e.life); log(state, `${state.players[player].name} paga ${e.life} punti vita.`, player); }
  if (e.cost17?.length) payCost28(state, player, asPerm(o, player), { cost17: e.cost17 } as ActivatedAbility);
}
/** Ward con un costo insolito: "Ward—Discard a card", "Ward—{2}, Pay 2 life", "Ward—Discard a card or pay {2}". */
interface Ward29 { alts: { mana?: string; life?: number; pow?: boolean; cost17?: Extra28['cost17']; t: string }[] }
export function ward29(o: CardObject): Ward29 | undefined {
  const m = /(?:^|\n)Ward—([^\n(]+?)\.?(?= ?\(|$|\n)/.exec(o.card.oracleText ?? '');
  if (!m) return undefined;
  const t = m[1].trim();
  if (/^Pay life equal to .+'s power$/.test(t)) return { alts: [{ pow: true, t }] };
  const q = /^(.+) or pay ((?:\{[^}]+\})+)$/.exec(t);
  const alts: Ward29['alts'] = q ? [{ mana: q[2], t: `Pay ${q[2]}` }] : [];
  const b = /^(?:Waterbend )?((?:\{[^}]+\})+)(?:, )?(.*)$/.exec(q ? q[1] : t);
  const rest = b ? b[2] : q ? q[1] : t;
  const e = rest ? parts29(rest) : {};
  if (!e) return undefined;
  alts.push({ ...(b && { mana: b[1] }), ...e, t: q ? q[1] : t });
  return { alts };
}
const wardOk = (state: GameState, pl: PlayerId, src: CardObject, a: Ward29['alts'][number]) => {
  const w = findPerm(state, src.id);
  const life = (a.life ?? 0) + (a.pow && w ? Math.max(0, power(w)) : 0);
  return (!a.mana || !!planPayment(state, pl, parseCost(a.mana))) && state.players[pl].life >= life && (!a.cost17?.length || costOk28(state, pl, asPerm(src, pl), { cost17: a.cost17 } as ActivatedAbility));
};
function wardPay(state: GameState, pl: PlayerId, src: CardObject, a: Ward29['alts'][number]) {
  const w = findPerm(state, src.id);
  const life = (a.life ?? 0) + (a.pow && w ? Math.max(0, power(w)) : 0);
  if (a.mana) pay(state, pl, planPayment(state, pl, parseCost(a.mana))!);
  if (life) { state.players[pl].life -= life; vita32(state, pl, life); }
  if (a.cost17?.length) payCost28(state, pl, asPerm(src, pl), { cost17: a.cost17 } as ActivatedAbility);
  log(state, `${state.players[pl].name} paga Ward (${a.t}).`, pl);
}
defineEffect<{ s: string }>({
  id: 'ward29',
  resolve: ({ state, item, source, e }) => {
    const it = state.stack.find((x) => x.id === item?.tgtItem21);
    if (!it) return true;
    const alts = (JSON.parse(e.s) as Ward29).alts.filter((a) => wardOk(state, it.controller, source, a));
    if (!alts.length) { ward21Do(state, it, false, 0); return true; }
    askOpt10(state, it.controller, source, { why: 'ward29', options: ['Non pagare (viene neutralizzata)', ...alts.map((a) => a.t)], min: 1, max: 1, ai: [1], ids: [it.id] }, `${source.card.name}: paghi per non far neutralizzare ${it.source.card.name}?`);
    return true;
  },
  pick: ({ state, player, choice, picks, ids, src }) => {
    const it = state.stack.find((x) => x.id === ids[0]);
    if (!it || !src) return true;
    const t = choice.options[picks[0] ?? 0];
    const a = picks[0] ? ward29(src)?.alts.find((x) => x.t === t) : undefined;
    if (a && wardOk(state, player, src, a)) wardPay(state, player, src, a); else ward21Do(state, it, false, 0);
    return true;
  },
});
export const cycled29 = (state: GameState, player: PlayerId): number => { const v = st11(state)[`cycN29:${player}`] as { t: number; n: number } | undefined; return v?.t === state.turn ? v.n : 0; };
/** Il costo di mana del ciclo, con gli sconti. */
export function cycleCost29(state: GameState, player: PlayerId, mana: string): ManaCost {
  const c = parseCost(mana);
  for (const w of x11Perms(state, 'cycLess29', player)) for (const r of rules28<{ n?: number; free?: boolean; first?: boolean; c?: string }>(w, 'cycLess29')) {
    if ((r.first && cycled29(state, player) > 0) || (r.c && !gate9Open(state, player, r.c, w))) continue;
    if (r.free) return { generic: 0, pips: [] };
    c.generic = Math.max(0, c.generic - (r.n ?? 0));
  }
  return MANA32.zone?.(state, player, undefined, c) ?? c;
}
/** Il ciclo con X: chiede (o sceglie) la X dopo aver pagato il resto. `true` = ci pensa lei a finire il ciclo. */
export function cycleX29(state: GameState, player: PlayerId, o: CardObject, mana: string): boolean {
  st11(state)[`cycN29:${player}`] = { t: state.turn, n: cycled29(state, player) + 1 };
  if (!/\{X\}/.test(mana)) return false;
  let max = 0;
  while (max < 30 && planPayment(state, player, { generic: max + 1, pips: [] })) max++;
  askOpt10(state, player, o, { why: 'cycX29', options: Array.from({ length: max + 1 }, (_x, i) => `X = ${i}`), min: 1, max: 1, ai: [max] }, 'quanto vale X per il ciclo?');
  return true;
}
defineEffect({
  id: 'cycX29',
  resolve: () => true,
  pick: ({ state, player, picks, src }) => {
    if (!src) return true;
    const x = picks[0] ?? 0;
    const plan = x ? planPayment(state, player, { generic: x, pips: [] }) : undefined;
    if (plan) pay(state, player, plan);
    src.xPaid = plan ? x : 0;
    cycled16(state, player, src);
    src.xPaid = undefined;
    drawCards(state, player, 1);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Altri modi di scrivere la stessa cosa
// ---------------------------------------------------------------------------------------------

defineRewrite((l) => {
  let m: RegExpExecArray | null;
  if (/"\[[+−-]?\d+\]: /.test(l)) return [[l.replace(/\[([+−-]?\d+)\]: /g, '$1: ')]];
  // Chi scarta una o più carte: contare una carta per volta dà lo stesso totale.
  if ((m = /^Whenever you discard one or more cards, put that many \+1\/\+1 counters on ~\.?$/.exec(l))) return [['Whenever you discard a card, put a +1/+1 counter on ~.']];
  if ((m = /^Whenever you discard one or more cards, ~ deals that much damage to (each opponent|any target)\.?$/.exec(l))) return [[`Whenever you discard a card, ~ deals 1 damage to ${m[1]}.`]];
  if (/^Whenever one or more creature cards are put into your graveyard from anywhere, put that many \+1\/\+1 counters on ~\.?$/.test(l)) return [['Whenever a creature card is put into your graveyard from anywhere, put a +1/+1 counter on ~.']];
  if ((m = /^Frenzy (\d+)\.?$/.exec(l))) return [[`Whenever ~ attacks and isn't blocked, it gets +${m[1]}/+0 until end of turn.`]];
  if ((m = /^Absorb (\d+)\.?$/.exec(l))) return [[`If a source would deal damage to ~, prevent ${m[1]} of that damage.`]];
  if ((m = /^Poisonous (\d+)\.?$/.exec(l))) return [[`Whenever ~ deals combat damage to a player, that player gets ${m[1] === '1' ? 'a poison counter' : `${({ 2: 'two', 3: 'three' } as Record<string, string>)[m[1]] ?? m[1]} poison counters`}.`]];
  if ((m = /^When ~ enters untapped, (.+)$/.exec(l))) return [[`When ~ enters, if ~ is untapped, ${m[1]}`]];
  if ((m = /^You may (.*?)tap (\w+) untapped creatures you control with ([a-z]+) rather than pay ~'s mana cost\.?$/.exec(l))) return [[`You may ${m[1]}tap ${m[2]} untapped creatures with ${m[3]} you control rather than pay ~'s mana cost.`]];
  if ((m = /^~ enters tapped with (.+)$/.exec(l))) return [['~ enters tapped.', `~ enters with ${m[1]}`]];
  return undefined;
});
