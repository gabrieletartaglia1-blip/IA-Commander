/**
 * Ondata 29: abilità attivate. Qui ci sono i filtri di bersaglio, le restrizioni ("Activate only …"),
 * i conteggi, i costi e le riscritture; gli effetti nuovi stanno nei moduli `w29-activated-*.ts`.
 */
import { vita32 } from './registry.ts';
import { cond18, filterFrom, filterSpec, parseEffects, spec16Ok, sub16 } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import {
  alivePlayers, bag, castSpec16, cmcOf, colorsOf, creaturesOf, exiledWith25, findPerm, gate9Open, hasSubtype, host16, isCreature, isLand, isType, log, maxActX11, nm,
  opponents, permSpec18, power, sacrifice, st11, toughness, typeLine,
} from '../game.ts';
import { scriptFor } from '../abilities.ts';
import type { GameState, Permanent, PlayerId } from '../types.ts';
import { NUM, num } from '../text.ts';
import { defineCond, defineCost, defineCount, defineFilter, defineLine, definePre29, defineRewrite, defineSentence29 } from './w29-reg-activated.ts';
import './w29-activated-become.ts';
import './w29-activated-mana.ts';
import './w29-activated-prevent.ts';
import './w29-activated-fx.ts';
import './w29-activated-more.ts';

export const cap29 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const NAME = "[A-Z][\\w'-]+";

// ---------------------------------------------------------------------------------------------
// Filtri di bersaglio
// ---------------------------------------------------------------------------------------------

defineFilter<{ p: number; t: number }>({
  id: 'pt',
  read: (f) => { const m = /^(\d+)\/(\d+) (creature.*)$/.exec(f); return m ? { rest: m[3], r: { p: Number(m[1]), t: Number(m[2]) } } : undefined; },
  ok: ({ perm, r }) => isCreature(perm.obj) && power(perm) === r.p && toughness(perm) === r.t,
});
/** "with mana value X", "with power X", "with mana value X or less" quando X è la X pagata. */
defineFilter<{ w: string; sac?: boolean }>({
  id: 'xeq',
  read: (f) => { const m = /^(.+?) with (mana value|power) X(?= |$)(?! or| plus)(.*)$/.exec(f); return m ? { rest: m[1] + m[3], r: { w: m[2] } } : undefined; },
  ok: ({ state, player, perm, source, r, x }) => {
    const v = r.w === 'power' ? (isCreature(perm.obj) ? power(perm) : -1) : cmcOf(perm.obj);
    if (x !== undefined) return v === x;
    // Prima di scegliere X: solo quelli che X può raggiungere.
    const sp = source && findPerm(state, source.id);
    const ab = sp && scriptFor(sp.obj.card).activated.find((a) => a.x11);
    return v >= 0 && (!sp || !ab || v <= maxActX11(state, player, sp, ab));
  },
});
defineFilter<object>({
  id: 'atkYou',
  read: (f) => { const m = /^(.+?) that's attacking you(?: or a planeswalker you control)?$/.exec(f); return m ? { rest: m[1], r: {} } : undefined; },
  ok: ({ state, player, perm }) => state.attacks.some((a) => a.attacker === perm.obj.id && a.defender === player),
});
defineFilter<{ d: 'by' | 'of' | 'both' | 'host' }>({
  id: 'blk',
  read: (f) => {
    let m = /^(.+?) (?:~|it)(?:'s| is) blocking$/.exec(f);
    if (m) return { rest: m[1], r: { d: 'by' } };
    if ((m = /^(.+?) blocking or (?:being )?blocked by ~$/.exec(f))) return { rest: m[1], r: { d: 'both' } };
    if ((m = /^(.+?) blocking ~$/.exec(f))) return { rest: m[1], r: { d: 'of' } };
    return undefined;
  },
  ok: ({ state, perm, source, r }) => !!source && state.blocks.some((b) => (r.d !== 'of' && b.blocker === source.id && b.attacker === perm.obj.id) || (r.d !== 'by' && b.attacker === source.id && b.blocker === perm.obj.id)),
});
defineFilter<{ sp: string }>({
  id: 'thatsA',
  read: (f) => { const m = /^(.+?) that's an? ([a-z]+), ([a-z]+), or ([a-z]+)$/.exec(f); const sp = m && `${m[2]} or ${m[3]} or ${m[4]}`; return m && spec16Ok(sp!) ? { rest: m[1], r: { sp: sp! } } : undefined; },
  ok: ({ perm, r }) => castSpec16(perm.obj, r.sp),
});
defineFilter<{ h: string; mine?: boolean }>({
  id: 'attTo',
  read: (f) => { const m = /^(Aura|Equipment|Aura or Equipment) attached to an? (creature|land|artifact|permanent)( you control)?$/.exec(f); return m ? { rest: m[1], r: { h: m[2], ...(m[3] && { mine: true }) } } : undefined; },
  ok: ({ state, player, perm, r }) => { const h = perm.attachedTo !== undefined ? findPerm(state, perm.attachedTo) : undefined; return !!h && castSpec16(h.obj, r.h) && (!r.mine || h.controller === player); },
});
defineFilter<{ k: 'color' | 'type' }>({
  id: 'chosen',
  read: (f) => { const m = /^(.+?) of the chosen (color|type)( .+)?$/.exec(f); return m ? { rest: m[1] + (m[3] ?? ''), r: { k: m[2] as 'color' } } : undefined; },
  ok: ({ state, perm, source, r }) => {
    const w = source && findPerm(state, source.id);
    const ch = r.k === 'color' ? w?.chosenColor ?? source?.x11?.chc29 : w?.chosenType ?? source?.x11?.cht29;
    return !!ch && (r.k === 'color' ? (colorsOf(perm.obj) as string[]).includes(ch as string) : hasSubtype(perm.obj, ch as string));
  },
});
defineFilter<{ k?: string }>({
  id: 'anyCtr',
  read: (f) => { const m = /^(.+?) with (?:an?|one or more) ([a-z]+ )?counters? on (?:it|them)(.*)$/.exec(f); return m && (!m[2] || true) ? { rest: m[1] + m[3], r: { ...(m[2] && { k: m[2].trim() }) } } : undefined; },
  ok: ({ perm, r }) => (r.k ? (r.k === 'stun' ? (perm.stun ?? 0) > 0 || (perm.named?.stun ?? 0) > 0 : (perm.named?.[r.k] ?? 0) > 0) : (perm.counters ?? 0) !== 0 || (perm.loyalty ?? 0) > 0 || (perm.stun ?? 0) > 0 || Object.values(perm.named ?? {}).some((v) => v > 0)),
});
defineFilter<{ own: boolean; ctl: boolean }>({
  id: 'ownCtl',
  read: (f) => { const m = /^(.+?) you (?:both )?own and control$/.exec(f); return m ? { rest: m[1], r: { own: true, ctl: true } } : undefined; },
  ok: ({ player, perm }) => perm.obj.owner === player && perm.controller === player,
});
defineFilter<object>({
  id: 'cmdr',
  read: (f) => { const m = /^(another )?(?:attacking )?commander(?! creature)( .+)?$/.exec(f); return m && !/attacking/.test(f) ? { rest: `${m[1] ?? ''}permanent${m[2] ?? ''}`, r: {} } : undefined; },
  ok: ({ perm }) => perm.obj.isCommander,
});
defineFilter<{ s: string }>({
  id: 'ctlHas',
  read: (f) => { const m = new RegExp(`^(.+?) whose controller controls an? (${NAME})$`).exec(f); return m ? { rest: m[1], r: { s: m[2] } } : undefined; },
  ok: ({ state, perm, r }) => state.battlefield.some((y) => y.controller === perm.controller && hasSubtype(y.obj, r.s)),
});
defineFilter<object>({
  id: 'tapAb',
  read: (f) => { const m = /^(.+?) that has an activated ability with \{T\} in its cost$/.exec(f); return m ? { rest: m[1], r: {} } : undefined; },
  ok: ({ perm }) => { const s = scriptFor(perm.obj.card); return s.manaAbilities.length > 0 || s.activated.some((a) => a.tap); },
});
defineFilter<object>({
  id: 'inName',
  read: (f) => { const m = /^(creature|permanent|artifact)s?( you control)? named ~$/.exec(f); return m ? { rest: `${m[1]}${m[2] ?? ''}`, r: {} } : undefined; },
  ok: ({ perm, source }) => perm.obj.card.name === source?.card.name,
});
defineFilter<{ sp: string }>({
  id: 'orKind',
  read: (f) => { const m = /^creature that's an? ([a-z]+) or (?:an? )?([A-Z][a-z]+)( you control)?$/.exec(f.replace(/^creature you control that's (.+)$/, "creature that's $1 you control").replace(/^creature you control that's/, 'creature')); const sp = m && `${m[1]} or ${m[2]}`; return m && spec16Ok(sp!) ? { rest: `creature${m[3] ?? ''}`, r: { sp: sp! } } : undefined; },
  ok: ({ perm, r }) => castSpec16(perm.obj, r.sp),
});
defineFilter<object>({
  id: 'noKwAny',
  read: (f) => { const m = /^creature with toughness greater than its power(.*)$/.exec(f); return m ? { rest: `creature${m[1]}`, r: {} } : undefined; },
  ok: ({ perm }) => toughness(perm) > power(perm),
});
defineFilter<{ n: 'p' | 't' }>({
  id: 'ltSelf',
  read: (f) => { const m = /^(creature.*?) with power (?:less than|less than or equal to) ~'s power$/.exec(f); return m && !/equal/.test(f) ? { rest: m[1], r: { n: 'p' } } : undefined; },
  ok: ({ state, perm, source }) => { const s = source && findPerm(state, source.id); return !!s && power(perm) < power(s); },
});

/** Una frase con "target <descrizione>" capita solo dai filtri nuovi: si legge col tipo base e poi si mette il filtro. */
let TGT29 = 0;
defineSentence29((s) => {
  if (TGT29 > 0) return undefined;
  const re = /\b([Tt])arget /g;
  let mm: RegExpExecArray | null;
  while ((mm = re.exec(s))) {
    const from = mm.index + mm[0].length;
    const words = s.slice(from).split(' ');
    for (let n = Math.min(words.length, 14); n >= 1; n--) {
      const ph = words.slice(0, n).join(' ').replace(/[,.]$/, '');
      if (filterSpec(ph)) break;
      const f = filterFrom(ph);
      if (!f || !String(f).startsWith('29|')) continue;
      const base = filterSpec(f)!.types;
      const b = base.length === 1 && base[0] !== 'permanent' ? base[0] : /^(?:another )?permanent|^Aura|^Equipment/.test(ph) || base[0] === 'permanent' ? 'permanent' : 'creature';
      TGT29++;
      try {
        const r = parseEffects(`${s.slice(0, from)}${b}${s.slice(from + ph.length)}`);
        const hits = r?.filter((e) => (e as { target?: unknown }).target === b || (e.kind === 'counters' && e.on === 'target' && !e.filter)) ?? [];
        if (r && hits.length === 1) return r.map((e) => (e !== hits[0] ? e : e.kind === 'counters' ? { ...e, filter: f } : e.kind === 'damage' ? ({ kind: 'c9', id: 'dmgFilter15', n: e.n, target: f, ...(e.count && { count: e.count }) } as unknown as Effect) : ({ ...e, target: f } as Effect)));
      } finally { TGT29--; }
      return undefined;
    }
  }
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Restrizioni di attivazione
// ---------------------------------------------------------------------------------------------

export interface Req { k: string; n?: number; c?: string; sp?: string }
defineCond<{ all: Req[] }>({
  id: 'req',
  read: () => undefined,
  open: ({ state, player, r, perm }) => r.all.every((q) => reqOk(state, player, q, perm as Permanent | undefined)),
});
function reqOk(state: GameState, player: PlayerId, q: Req, perm: Permanent | undefined): boolean {
  const me = state.active === player;
  // Dichiarati gli attaccanti lo step è già 'block': fino ai blocchi è ancora la sottofase degli attaccanti.
  const inAtk = state.step === 'attack' || state.combatWindow?.stage === 'attackers';
  switch (q.k) {
    case 'c': return gate9Open(state, player, q.c!, perm);
    case 'sorcery': return me && (state.step === 'main1' || state.step === 'main2') && state.stack.length === 0;
    case 'oppUpkeep': return !me && state.step === 'upkeep';
    case 'oppTurn': return !me;
    case 'oppPreCombat': return !me && (state.step === 'upkeep' || state.step === 'draw' || state.step === 'main1' || (state.step === 'attack' && !state.attacks.length));
    case 'preDamage': return state.step === 'upkeep' || state.step === 'draw' || state.step === 'main1' || state.step === 'attack' || state.step === 'block';
    case 'preBlock': return state.step === 'upkeep' || state.step === 'draw' || state.step === 'main1' || inAtk;
    case 'afterBlock': return state.step === 'block' && state.combatWindow?.stage !== 'attackers';
    case 'atkStep': return inAtk && state.attacks.length > 0;
    case 'anyMain': return me;
    case 'attackedMe': return inAtk && state.attacks.some((a) => a.defender === player);
    case 'atkTwo': return inAtk && new Set(state.attacks.filter((a) => findPerm(state, a.attacker)?.controller === player).map((a) => a.defender)).size >= 2;
    case 'noCombat': return state.step !== 'attack' && state.step !== 'block';
    case 'ctrlLong': return !!perm && perm.enteredTurn < state.turn;
    case 'defSnow': { const d = state.attacks.length ? state.attacks[0].defender : undefined; const has = d !== undefined && state.battlefield.some((x) => x.controller === d && isLand(x.obj) && isType(x.obj, 'Snow')); return (state.step === 'attack' || state.step === 'block') && has === (q.n === 1); }
    default: return true;
  }
}
/** Legge una restrizione ("only as a sorcery", "only if you control an Island", "only during your turn"). */
export function readReq(p: string): { req?: Req[]; once?: 'turn' | 'game'; sorcery?: boolean; who?: 'opp' | 'any' } | undefined {
  const R = (k: string, n?: number): { req: Req[] } => ({ req: [{ k, ...(n !== undefined && { n }) }] });
  let m: RegExpExecArray | null;
  switch (p) {
    case 'only as a sorcery': return { sorcery: true, ...R('sorcery') };
    case 'only once each turn': return { once: 'turn' };
    case 'only once': return { once: 'game' };
    case 'only during your turn': return { req: [{ k: 'c', c: 'myTurn18' }] };
    case 'only during your upkeep': return { req: [{ k: 'c', c: 'myUpkeep21' }] };
    case 'only during any upkeep step': return { req: [{ k: 'c', c: 'upkeep18' }] };
    case "only during an opponent's upkeep": return R('oppUpkeep');
    case "only during an opponent's turn": return R('oppTurn');
    case "only during an opponent's turn, before attackers are declared": case "only before combat": return R('oppPreCombat');
    case 'only during combat': return { req: [{ k: 'c', c: 'combat21' }] };
    case 'only during combat after blockers are declared': case 'only during the declare blockers step': return R('afterBlock');
    case 'only during the declare attackers step': return R('atkStep');
    case 'only before blockers are declared': return R('preBlock');
    case 'only before the combat damage step': case 'only before the end of combat step': return R('preDamage');
    case "only if you've been attacked this step": return R('attackedMe');
    case "only if you're attacking two or more opponents": return R('atkTwo');
    case 'only if defending player controls a snow land': return R('defSnow', 1);
    case 'only if defending player controls no snow lands': return R('defSnow', 0);
    case "only if you've controlled ~ continuously since the beginning of your most recent turn": return R('ctrlLong');
  }
  if ((m = /^only if (.+)$/.exec(p))) { const c = cond18(m[1]); return c ? { req: [{ k: 'c', c }] } : undefined; }
  return undefined;
}
/** Come sub16, senza le abilità di mana che vengono dal tipo della terra (una Palude con un'altra abilità). */
export function subLine29(text: string): ReturnType<typeof sub16> {
  const s = sub16(text, false);
  if (!s) return undefined;
  const k = sub16('Flying', false)?.manaAbilities.length ?? 0;
  return k ? { ...s, manaAbilities: s.manaAbilities.slice(k) } : s;
}
defineLine((script, line, isSpell) => {
  if (isSpell) return false;
  const l0 = line.replace(/\.$/, '');
  let body: string;
  let tail: string;
  let any: 'opp' | 'any' | undefined;
  let m = /^(.+)\. (?:Activate|You may activate this ability) (only .+)$/s.exec(l0);
  if (m) { body = m[1]; tail = m[2]; } else if ((m = /^(.+)\. (Only your opponents|Any player) may activate this ability(?: (?:but |and )?(only .+))?$/s.exec(l0))) { body = m[1]; tail = m[3] ?? ''; any = m[2].startsWith('Only') ? 'opp' : 'any'; } else if ((m = /^(.+)\. You can't activate this ability during combat$/s.exec(l0))) { body = m[1]; tail = 'NOCOMBAT'; } else return false;
  if (/\bonly .*\. /.test(tail)) return false;
  const req: Req[] = [];
  let once: 'turn' | 'game' | undefined;
  let sorcery = false;
  for (const p0 of tail === 'NOCOMBAT' ? [] : tail ? tail.split(/,? and (?=only )|, (?=only )/) : []) {
    const p = p0.replace(/^only during their turn$/, 'only during your turn').replace(/^only during their draw step$/, 'only during your upkeep').replace(/^only during their turn before the end step$/, 'only during your turn');
    const r = readReq(p);
    if (!r) return false;
    req.push(...(r.req ?? []));
    if (r.once) once = r.once;
    if (r.sorcery) sorcery = true;
  }
  if (tail === 'NOCOMBAT') req.push({ k: 'noCombat' });
  const s = subLine29(`${body}.`);
  if (!s || s.triggers.length || s.channel) return false;
  const code = req.length ? (req.length === 1 && req[0].k === 'c' ? req[0].c! : `k29:req:${JSON.stringify({ all: req })}`) : undefined;
  if (s.graveReturn && !s.activated.length && !s.manaAbilities.length) {
    if (script.graveReturn || s.graveReturn.z30 || s.graveReturn.req23 || once || any) return false;
    script.graveReturn = { ...s.graveReturn, ...(code && { req23: `g18:${code}` }) };
    return true;
  }
  // Mana: basta la condizione.
  if (s.manaAbilities.length && !s.activated.length) {
    if (once || any || !code || s.manaAbilities.some((a) => a.gate20 || a.requires)) return false;
    script.manaAbilities.push(...s.manaAbilities.map((a) => ({ ...a, gate20: code })));
    return true;
  }
  if (s.activated.length !== 1 || s.manaAbilities.length) return false;
  const a = { ...s.activated[0], text: line };
  if (code) {
    const old = a.requires10;
    if (old && !old.startsWith('g18:')) return false;
    a.requires10 = old ? `g18:and21:k29:req:${JSON.stringify({ all: [...req, { k: 'c', c: old.slice(4) }] })}`.replace('and21:', '') : `g18:${code}`;
  }
  if (sorcery && !any) a.sorcery = true;
  if (once === 'turn') a.oncePerTurn = true;
  if (once === 'game') a.exhaust17 = true;
  if (any) { a.anyPlayer18 = true; if (any === 'opp') a.opp29 = true; }
  script.activated.push(a);
  return true;
});

// Condizioni nuove.
defineCond<{ n: number }>({ id: 'gyPerm', read: (c) => { const m = /^there are (\w+) or more permanent types among cards in your graveyard$/.exec(c); return m && NUM[m[1]] ? { n: NUM[m[1]] } : undefined; },
  open: ({ state, player, r }) => ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'].filter((t) => state.players[player].graveyard.some((o) => isType(o, t))).length >= r.n });
defineCond<{ n: number }>({ id: 'sameLands', read: (c) => { const m = /^you control (\w+) or more lands with the same name$/.exec(c); return m ? { n: num(m[1]) } : undefined; },
  open: ({ state, player, r }) => { const k = new Map<string, number>(); for (const x of state.battlefield) if (x.controller === player && isLand(x.obj)) k.set(x.obj.card.name, (k.get(x.obj.card.name) ?? 0) + 1); return Math.max(0, ...k.values()) >= r.n; } });
defineCond<{ sp: string; n: number }>({ id: 'gyAtLeast', read: (c) => { const m = /^there are at least (\w+) (.+?) cards in your graveyard$/.exec(c); return m && NUM[m[1]] && spec16Ok(m[2]) ? { n: NUM[m[1]], sp: m[2] } : undefined; },
  open: ({ state, player, r }) => state.players[player].graveyard.filter((o) => castSpec16(o, r.sp)).length >= r.n });
defineCond<{ n: number }>({ id: 'fewLands', read: (c) => { const m = /^an opponent controls at least (\w+) more lands than you$/.exec(c); return m ? { n: num(m[1]) } : undefined; },
  open: ({ state, player, r }) => { const k = (p: PlayerId) => state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length; return opponents(state, player).some((o) => k(o.id) >= k(player) + r.n); } });
defineCond<{ a: number[] }>({ id: 'handIs', read: (c) => { const m = /^you have exactly (\w+) or (\w+) cards in hand$/.exec(c); return m ? { a: [m[1] === 'zero' ? 0 : num(m[1]), num(m[2])] } : undefined; },
  open: ({ state, player, r }) => r.a.includes(state.players[player].hand.length) });
defineCond<{ s: string; n: number }>({ id: 'caves', read: (c) => { const m = /^the number of other (\w+)s you control plus the number of (\w+) cards in your graveyard is (\w+) or greater$/.exec(c); return m && m[1] === m[2] ? { s: m[1], n: num(m[3]) } : undefined; },
  open: ({ state, player, r, perm }) => state.battlefield.filter((x) => x.controller === player && x.obj !== perm?.obj && hasSubtype(x.obj, r.s)).length + state.players[player].graveyard.filter((o) => hasSubtype(o, r.s)).length >= r.n });
defineCond<{ h: string[] }>({ id: 'hostIs', read: (c) => { const m = /^enchanted (?:creature|land) is ((?:white|blue|black|red|green|untapped|tapped)(?: and (?:untapped|tapped))?)$/.exec(c); return m ? { h: m[1].split(' and ') } : undefined; },
  open: ({ state, r, perm }) => { const h = perm && host16(state, perm.obj); return !!h && r.h.every((w) => (w === 'tapped' ? h.tapped : w === 'untapped' ? !h.tapped : castSpec16(h.obj, w))); } });
defineCond<{ n: number }>({ id: 'gates', read: (c) => { const m = /^you control (\w+) or more Gates with different names$/.exec(c); return m ? { n: num(m[1]) } : undefined; },
  open: ({ state, player, r }) => new Set(state.battlefield.filter((x) => x.controller === player && hasSubtype(x.obj, 'Gate')).map((x) => x.obj.card.name)).size >= r.n });
defineCond<{ t: string }>({ id: 'treasSpent', read: (c) => (c === 'mana from a Treasure was spent to activate this ability' ? { t: 'Treasure' } : undefined),
  open: ({ state, perm }) => { const v = perm && (bag(perm.obj).paid29 as { t: number; subs: string[] } | undefined); return !!v && v.t === state.turn && v.subs.includes('Treasure'); } });
defineCond<{ a: string[] }>({ id: 'orC', read: (c) => { const m = /^(.+?) or if (.+)$/.exec(c) ?? /^(you(?:'ve)? .+?) or ((?:you|a|an|three|two) .+)$/.exec(c); if (!m) return undefined; const x = cond18(m[1]), y = cond18(m[2]); return x && y ? { a: [x, y] } : undefined; },
  open: ({ state, player, r, perm }) => r.a.some((c) => gate9Open(state, player, c, perm)) });
defineCond<{ e: string[] }>({ id: 'scried', read: (c) => (c === "you've scried or surveilled this turn" ? { e: ['scry', 'surveil'] } : undefined),
  open: ({ state, player }) => (st11(state).scry29 as Record<number, number> | undefined)?.[player] === state.turn });

// ---------------------------------------------------------------------------------------------
// Conteggi
// ---------------------------------------------------------------------------------------------

defineCount<{ k: string }>({
  id: 'gpEnt',
  read: (c) => (c === 'the greatest power among creatures you control that entered this turn' ? { k: 'p' } : undefined),
  value: ({ state, player }) => Math.max(0, ...creaturesOf(state, player).filter((x) => x.enteredTurn === state.turn).map(power)),
});
defineCount<{ sp: string }>({
  id: 'colsAmong',
  read: (c) => { const m = /^the number of colors among (?:those creatures|(.+?)s you control)$/.exec(c); const sp = m ? (m[1] ?? 'creature') : undefined; return sp && spec16Ok(sp) && m![1] ? { sp } : undefined; },
  value: ({ state, player, r }) => new Set(state.battlefield.filter((x) => x.controller === player && permSpec18(x, r.sp)).flatMap((x) => colorsOf(x.obj))).size,
});
defineCount<object>({ id: 'pwTypes', read: (c) => (c === 'the number of planeswalker types among planeswalkers you control' ? {} : undefined),
  value: ({ state, player }) => new Set(state.battlefield.filter((x) => x.controller === player && isType(x.obj, 'Planeswalker')).flatMap((x) => (x.obj.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean))).size });
defineCount<{ sp: string }>({ id: 'entN', read: (c) => { const m = /^the number of (.+?)s you control that entered this turn$/.exec(c); return m && spec16Ok(m[1]) ? { sp: m[1] } : undefined; },
  value: ({ state, player, r }) => state.battlefield.filter((x) => x.controller === player && x.enteredTurn === state.turn && permSpec18(x, r.sp)).length });
defineCount<object>({ id: 'lostAll', read: (c) => (c === 'the total life lost by all players this turn' ? {} : undefined),
  value: ({ state }) => alivePlayers(state).reduce((n, p) => n + (((st11(state).lost29 as Record<number, { t: number; n: number }> | undefined)?.[p.id]?.t === state.turn ? (st11(state).lost29 as Record<number, { t: number; n: number }>)[p.id].n : 0)), 0) });
defineCount<object>({ id: 'pinned', read: (c) => (c === 'the number of cards exiled with ~' ? {} : undefined),
  value: ({ state, source }) => { const x = source && findPerm(state, source.id); return x ? exiledWith25(state, x).length : 0; } });

// ---------------------------------------------------------------------------------------------
// Costi
// ---------------------------------------------------------------------------------------------

const mine = (state: GameState, player: PlayerId) => state.battlefield.filter((x) => x.controller === player);
const worst = (xs: Permanent[]) => [...xs].sort((a, b) => a.obj.card.cmc - b.obj.card.cmc);
defineCost<{ n: number; sp: string }>({
  id: 'untap',
  read: (p) => { const m = /^Untap (an?|two|three|four|five|fifteen) tapped (.+?)s? you control$/.exec(p); return m && spec16Ok(m[2]) ? { n: num(m[1]), sp: m[2] } : undefined; },
  ok: ({ state, player, r }) => mine(state, player).filter((x) => x.tapped && permSpec18(x, r.sp)).length >= r.n,
  pay: ({ state, player, r }) => { for (const x of mine(state, player).filter((y) => y.tapped && permSpec18(y, r.sp)).sort((a, b) => power(b) - power(a)).slice(0, r.n)) x.tapped = false; log(state, `${state.players[player].name} STAPpa ${r.n} ${r.n === 1 ? 'permanente' : 'permanenti'} per il costo.`, player); },
});
defineCost<{ all: boolean }>({
  id: 'unattach',
  read: (p) => (p === 'Unattach ~' ? { all: false } : undefined),
  ok: ({ perm }) => perm.attachedTo !== undefined,
  pay: ({ perm }) => { perm.attachedTo = undefined; },
});
/** Due creature STAPpate che condividono un tipo: le meno forti. */
const pairShare = (state: GameState, player: PlayerId) => {
  const cs = creaturesOf(state, player).filter((x) => !x.tapped).sort((a, b) => power(a) - power(b));
  for (const a of cs) for (const b of cs) if (a !== b && shareType29(a, b)) return [a, b];
  return undefined;
};
export const creatureTypes29 = (x: Permanent): string[] => (typeLine(x.obj).split(' — ')[1] ?? '').split(' ').filter((w) => w && !/^(?:Equipment|Vehicle|Aura|Food|Clue|Treasure|Forest|Island|Swamp|Mountain|Plains)$/.test(w));
export const shareType29 = (a: Permanent, b: Permanent): boolean => creatureTypes29(a).some((t) => hasSubtype(b.obj, t)) || creatureTypes29(b).some((t) => hasSubtype(a.obj, t));
defineCost<object>({
  id: 'tapShare',
  read: (p) => (p === 'Tap two untapped creatures you control that share a creature type' ? {} : undefined),
  ok: ({ state, player }) => !!pairShare(state, player),
  pay: ({ state, player }) => { const ps = pairShare(state, player); for (const x of ps ?? []) x.tapped = true; if (ps) log(state, `${state.players[player].name} TAPpa ${ps.map((x) => nm(state, x.obj)).join(' e ')}.`, player); },
});
defineCost<{ w: 'land' | 'creature' }>({
  id: 'tapHost',
  read: (p) => { const m = /^Tap enchanted (creature|land)$/.exec(p); return m ? { w: m[1] as 'land' } : undefined; },
  ok: ({ state, perm }) => { const h = host16(state, perm.obj); return !!h && !h.tapped; },
  pay: ({ state, perm }) => { const h = host16(state, perm.obj); if (h) h.tapped = true; },
});
defineCost<{ k: string }>({
  id: 'rmAll',
  read: (p) => { const m = /^Remove all ([+-]1\/[+-]1|[a-z]+) counters from ~$/.exec(p); return m && m[1] !== 'loyalty' ? { k: m[1] } : undefined; },
  ok: ({ perm, r }) => ctrs(perm, r.k) > 0,
  pay: ({ state, perm, r }) => { st11(state).rm29 = { t: state.turn, n: ctrs(perm, r.k) }; setCtrs(perm, r.k, 0); },
});
const ctrs = (x: Permanent, k: string) => (k === '+1/+1' ? Math.max(0, x.counters ?? 0) : k === '-1/-1' ? Math.max(0, -(x.counters ?? 0)) : x.named?.[k] ?? 0);
const setCtrs = (x: Permanent, k: string, n: number) => { if (k === '+1/+1') x.counters = n; else if (k === '-1/-1') x.counters = -n; else (x.named ??= {})[k] = n; };
defineCount<object>({ id: 'rmN', read: (c) => (/^the number of (?:[+-]1\/[+-]1 |[a-z]+ )?counters removed this way$/.test(c) || /^the number of (?:[+-]1\/[+-]1 |[a-z]+ )?counters? removed$/.test(c) ? {} : undefined),
  value: ({ state }) => { const v = st11(state).rm29 as { t: number; n: number } | undefined; return v?.t === state.turn ? v.n : 0; } });
defineCost<{ w: 'top' | 'bottom' | 'topHand' }>({
  id: 'handTop',
  read: (p) => (p === 'Put a card from your hand on top of your library' ? { w: 'topHand' } : undefined),
  ok: ({ state, player }) => state.players[player].hand.length > 0,
  pay: ({ state, player }) => { const p = state.players[player]; const o = [...p.hand].sort((a, b) => a.card.cmc - b.card.cmc)[0]; if (o) { p.hand.splice(p.hand.indexOf(o), 1); p.library.unshift(o); log(state, `${p.name} mette una carta dalla mano in cima al grimorio.`, player); } },
});
defineCost<{ n: number; other?: boolean }>({
  id: 'm1ctr',
  read: (p) => (p === 'Put a -1/-1 counter on a creature you control' ? { n: 1 } : undefined),
  ok: ({ state, player }) => creaturesOf(state, player).length > 0,
  pay: ({ state, player }) => { const x = creaturesOf(state, player).sort((a, b) => (toughness(b) > 1 ? 1 : 0) - (toughness(a) > 1 ? 1 : 0) || a.obj.card.cmc - b.obj.card.cmc)[0]; if (x) { x.counters = (x.counters ?? 0) - 1; log(state, `${nm(state, x.obj)} prende un segnalino -1/-1.`, player); } },
});
defineCost<object>({
  id: 'halfLife',
  read: (p) => (/^Pay half your life(?: rounded up)?$/.test(p) ? {} : undefined),
  ok: ({ state, player }) => state.players[player].life > 0,
  pay: ({ state, player }) => { const p = state.players[player]; const n = Math.ceil(p.life / 2); p.life -= n; vita32(state, player, n); log(state, `${p.name} paga ${n} punti vita.`, player); },
});
defineCost<{ sp: string }>({
  id: 'sacAttached',
  read: (p) => { const m = /^Sacrifice an (Aura|Equipment) attached to ~$/.exec(p); return m ? { sp: m[1] } : undefined; },
  ok: ({ state, player, perm, r }) => mine(state, player).some((x) => x.attachedTo === perm.obj.id && hasSubtype(x.obj, r.sp)),
  pay: ({ state, player, perm, r }) => { const x = worst(mine(state, player).filter((y) => y.attachedTo === perm.obj.id && hasSubtype(y.obj, r.sp)))[0]; if (x) { log(state, `${state.players[player].name} sacrifica ${nm(state, x.obj)}.`, player); sacrifice(state, x); } },
});

// ---------------------------------------------------------------------------------------------
// Riscritture della riga
// ---------------------------------------------------------------------------------------------

const REW: [RegExp, string][] = [
  // Costi.
  [/^(\{X\}, )?((?:\{[^}]+\})*,? ?)Exile another creature card from your graveyard: (Return ~ from your graveyard)/, '$1$2Exile a creature card from your graveyard: $3'],
  [/^(.*?)Exile (two|three) other creature cards from your graveyard: (Return ~ from your graveyard)/, '$1Exile $2 creature cards from your graveyard: $3'],
  [/^(.*?)Sacrifice an? ([a-z]+) of the chosen type: /, '$1Sacrifice a Chosentype $2: '],
  [/^(.*?)Sacrifice an artifact or another creature: /, '$1Sacrifice another artifact or creature: '],
  // Restrizioni.
  [/\. Activate only if ~ is (white|blue|black|red|green) and only once\.$/, '. Activate only once and only if ~ is $1.'],
];
defineRewrite((l) => {
  const out: string[][] = [];
  for (const [re, to] of REW) if (re.test(l)) out.push([l.replace(re, to)]);
  // "10 — …" ecc.: niente. "Two abilità in una frase": "Choose one that hasn't been chosen" resta al motore.
  return out.length ? out : undefined;
});
definePre29((t) => t
  .replace(/\bTarget ([A-Z][a-z]+), ([A-Z][a-z]+), ([A-Z][a-z]+), or ([A-Z][a-z]+) /, 'Target $1 or $2 or $3 or $4 ')
  .replace(/\b([Tt])arget ([A-Z][a-z]+) or ([A-Z][a-z]+) creature\b/, '$1arget $2 or $3'));
