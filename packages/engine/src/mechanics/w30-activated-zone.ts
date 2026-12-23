/**
 * Ondata 30, gruppo activated: abilità che si attivano da un'altra zona (mano, cimitero, esilio, zona di comando),
 * con X, più d'una sulla stessa carta e con costi non di mana. Stanno in `script.x11.zone30`; `channel` e
 * `graveReturn` portano solo il segno `z30`, così l'interfaccia e l'IA le trovano dove le cercavano già.
 */
import { MANA32 } from './registry.ts';
import { paga31 } from './w31-trigother-ev.ts';
import { cnt19, cond18, effectNeedsTarget, filterFrom, parseActivated, parseEffects, scriptFor, withX } from '../abilities.ts';
import type { CardScript, Cost17, Effect } from '../abilities.ts';
import { askOpt10, bag, canRespond, enterBattlefield, evalCountOf29, findPerm, gate9Open, hasSubtype, isCreature, isSorcerySpeed, isType, log, pay, pushStack, refreshAttachments, removePermanent, st11 } from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { addPlusCounters } from './counters.ts';
import { extrasOk28, payExtras28 } from './extra-costs.ts';
import { discardObj } from './draw.ts';
import { readReq } from './w29-activated.ts';
import { compile } from './w29-spells.ts';
import { ZONES30, c9, defineCond, defineCost, defineEffect, defineFirstLine, quiet29 } from './w30-reg-activated.ts';

type Zone = 'hand' | 'gy' | 'exile' | 'cz';
interface Z30 {
  z: Zone[];
  /** Che cosa fa la carta per il costo: si scarta, si esilia, va in fondo al grimorio, si rivela o resta dov'è. */
  self: 'disc' | 'exile' | 'bottom' | 'reveal' | 'stay';
  mana: string; x?: number; x1?: boolean; cost17?: Cost17[]; life?: number; less?: string; lessIf?: [number, string];
  req: string[]; sorcery?: boolean; once?: boolean;
  e: Effect[]; text: string;
}
export const list30 = (o: CardObject): Z30[] => ((scriptFor(o.card).x11?.zone30 as string[] | undefined) ?? []).map((s) => JSON.parse(s) as Z30);
const where = (state: GameState, player: PlayerId, o: CardObject): Zone | undefined => { const p = state.players[player]; return p.hand.includes(o) ? 'hand' : p.graveyard.includes(o) ? 'gy' : p.exile.includes(o) ? 'exile' : p.commandZone.includes(o) ? 'cz' : undefined; };
const pile = (state: GameState, player: PlayerId, z: Zone) => { const p = state.players[player]; return z === 'hand' ? p.hand : z === 'gy' ? p.graveyard : z === 'exile' ? p.exile : p.commandZone; };
/** Le carte in esilio e nella zona di comando con un'abilità che si attiva da lì. */
const zoneOthers30 = (state: GameState, player: PlayerId): CardObject[] => [...state.players[player].exile, ...state.players[player].commandZone].filter((o) => o.owner === player && !!scriptFor(o.card).x11?.zone30);
const costFor = (state: GameState, player: PlayerId, o: CardObject, a: Z30, x: number) => { const c = parseCost(a.mana); c.generic += x * (a.x ?? 0); if (a.less) c.generic = Math.max(0, c.generic - evalCountOf29(state, player, a.less, o)); if (a.lessIf && gate9Open(state, player, a.lessIf[1])) c.generic = Math.max(0, c.generic - a.lessIf[0]); return MANA32.zone?.(state, player, o, c) ?? c; };
function usable(state: GameState, player: PlayerId, o: CardObject): { i: number; x: number }[] {
  const z = where(state, player, o);
  if (!z) return [];
  const fp = { obj: o, controller: player, tapped: false, damage: 0, enteredTurn: -1, deathtouched: false } as Permanent;
  return list30(o).flatMap((a, i) => {
    if (!a.z.includes(z) || !(isSorcerySpeed(state, player) || (!a.sorcery && canRespond(state, player)))) return [];
    if (a.once && (o.x11?.z30used as Record<number, number> | undefined)?.[i] === state.turn) return [];
    if (a.life && state.players[player].life <= a.life) return [];
    if (!a.req.every((c) => gate9Open(state, player, c, fp))) return [];
    if (a.cost17 && !extrasOk28(state, player, o, [{ cost17: a.cost17 }])) return [];
    const out: { i: number; x: number }[] = [];
    for (let x = a.x1 ? 1 : 0; x <= (a.x ? 20 : 0); x++) { if (!planPayment(state, player, costFor(state, player, o, a, x))) break; out.push({ i, x }); }
    return out;
  });
}
const zoneOk30 = (state: GameState, player: PlayerId, o: CardObject): boolean => usable(state, player, o).length > 0;
function zoneGo30(state: GameState, player: PlayerId, o: CardObject) {
  const us = usable(state, player, o);
  const as = list30(o);
  if (us.length <= 1) { if (us[0]) go(state, player, o, us[0].i, us[0].x); return; }
  // Con una X l'IA la paga tutta.
  const ai = us.reduce((b, u, k) => (u.i === us[b].i && u.x > us[b].x ? k : b), 0);
  askOpt10(state, player, o, { why: 'zone30', options: us.map((u) => `${as[u.i].text}${as[u.i].x ? ` (X = ${u.x})` : ''}`), min: 0, max: 1, ai: [ai], ids: us.map((u) => u.i * 100 + u.x) }, 'quale abilità attivi?');
}
defineEffect({ id: 'zone30', resolve: () => true, pick: ({ state, player, src, picks, ids }) => { const k = ids[picks[0] ?? -1]; if (src && k !== undefined && usable(state, player, src).some((u) => u.i * 100 + u.x === k)) go(state, player, src, Math.floor(k / 100), k % 100); return true; } });
function go(state: GameState, player: PlayerId, o: CardObject, i: number, x: number) {
  const a = list30(o)[i];
  const p = state.players[player];
  const plan = planPayment(state, player, costFor(state, player, o, a, x));
  const z = where(state, player, o);
  if (!plan || !z) return;
  pay(state, player, plan);
  if (a.life) { p.life -= a.life; paga31(state, player, a.life); }
  const from = pile(state, player, z);
  const at = from.indexOf(o);
  // La carta non può pagare il proprio costo.
  from.splice(at, 1);
  if (a.cost17) payExtras28(state, player, o, [{ cost17: a.cost17 }]);
  if (a.self === 'disc') { p.hand.push(o); discardObj(state, player, o); } else if (a.self === 'exile') p.exile.push(o); else if (a.self === 'bottom') p.library.push(o); else pile(state, player, z).splice(at, 0, o);
  if (a.once) bag(o).z30used = { ...((o.x11?.z30used as object | undefined) ?? {}), [i]: state.turn };
  log(state, `${p.name} attiva ${o.card.name} ${z === 'hand' ? 'dalla mano' : z === 'gy' ? 'dal cimitero' : z === 'exile' ? "dall'esilio" : 'dalla zona di comando'}.`, player, a.self === 'reveal' ? [o] : []);
  pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: player, effects: a.x ? withX(structuredClone(a.e), x) : a.e, text: a.text, ...(a.x && { x }) });
}

// ---------------------------------------------------------------------------------------------
// ~ torna dalla zona in cui si trova
// ---------------------------------------------------------------------------------------------

interface Self { z: Zone[]; to: 'hand' | 'bf' | 'top' | 'nth'; tapped?: boolean; atk?: boolean; ctr?: string; cn?: number; n?: number }
defineEffect({
  id: 'self30',
  resolve: ({ state, player, source, e, target }) => {
    const d = JSON.parse(String(e.s)) as Self;
    const ow = source.owner;
    const z = where(state, ow, source);
    if (!z || !d.z.includes(z)) return true;
    // "attached to target creature": senza bersaglio legale non succede nulla.
    if (e.target && !(target?.kind === 'perm' && findPerm(state, target.id))) return true;
    const from = pile(state, ow, z);
    from.splice(from.indexOf(source), 1);
    const q = state.players[ow];
    if (d.to !== 'bf') { if (d.to === 'hand') q.hand.push(source); else q.library.splice(d.to === 'top' ? 0 : Math.min(q.library.length, d.n! - 1), 0, source); log(state, `${source.card.name} ${d.to === 'hand' ? `torna in mano a ${q.name}` : `va nel grimorio di ${q.name}`}.`, player); return true; }
    const x = enterBattlefield(state, source, player);
    if (d.tapped) x.tapped = true;
    if (d.ctr === '+1/+1') addPlusCounters(state, x, d.cn ?? 1); else if (d.ctr) (x.named ??= {})[d.ctr] = (x.named?.[d.ctr] ?? 0) + (d.cn ?? 1);
    if (target?.kind === 'perm') x.attachedTo = target.id;
    if (d.atk) { const def = (st11(state).ninja30 as { t: number; d: PlayerId } | undefined); const a = def?.t === state.turn ? def.d : state.attacks.find((y) => findPerm(state, y.attacker)?.controller === player)?.defender; if (a !== undefined && isCreature(source)) state.attacks.push({ attacker: source.id, defender: a }); }
    refreshAttachments(state);
    log(state, `${source.card.name} entra sul campo${d.tapped ? ' TAPpata' : ''}.`, player);
    return true;
  },
});
/** Una creatura attaccante non bloccata torna in mano (come Ninjutsu). */
defineCost<{ s: string }>({
  id: 'ninja30',
  read: (p) => { const m = /^Return an unblocked attacking ([A-Z][a-z]+) you control to its owner's hand$/.exec(p); return m ? { s: m[1] } : undefined; },
  ok: ({ state, player, r }) => unbl(state, player, r.s).length > 0,
  pay: ({ state, player, r }) => { const x = unbl(state, player, r.s).sort((a, b) => a.obj.card.cmc - b.obj.card.cmc)[0]; if (!x) return; st11(state).ninja30 = { t: state.turn, d: state.attacks.find((a) => a.attacker === x.obj.id)!.defender }; log(state, `${x.obj.card.name} torna in mano.`, player); removePermanent(state, x, 'hand'); },
});
const unbl = (state: GameState, player: PlayerId, s: string) => (state.step !== 'block' ? [] : state.attacks.filter((a) => !state.blocks.some((b) => b.attacker === a.attacker)).map((a) => findPerm(state, a.attacker)).filter((x): x is Permanent => !!x && x.controller === player && hasSubtype(x.obj, s)));
defineCond<object>({ id: 'above30', read: (c) => (c === 'three or more creature cards are above ~' ? {} : undefined),
  // L'ultima carta del cimitero è quella in cima.
  open: ({ state, player, perm }) => { const g = state.players[player].graveyard; const i = perm ? g.indexOf(perm.obj) : -1; return i >= 0 && g.slice(i + 1).filter((o) => isType(o, 'Creature')).length >= 3; } });

const ZN: Record<string, Zone[]> = { 'your graveyard': ['gy'], 'your hand': ['hand'], exile: ['exile'], 'the command zone': ['cz'], 'your graveyard or from exile': ['gy', 'exile'] };
function read(line: string): Z30 | undefined {
  let l = line.replace(/^(?!Forecast)[A-Z][A-Za-z' !.-]{1,40} — (?=\{|Discard|Exile|Return|Put)/, '');
  let less: string | undefined;
  const lm = /\.? This ability costs \{1\} less to activate for each ([^."]+)\.?$/.exec(l);
  if (lm) { const c = cnt19(`the number of ${lm[1].replace(/^(basic land type)\b/, '$1s')}`) ?? cnt19(lm[1]); if (!c) return undefined; less = `c19:${JSON.stringify(c)}`; l = l.slice(0, lm.index); }
  let lessIf: [number, string] | undefined;
  const li = /\.? This ability costs \{(\d+)\} less to activate if ([^."]+)\.?$/.exec(l);
  if (li) { const c = cond18(li[2]); if (!c) return undefined; lessIf = [Number(li[1]), c]; l = l.slice(0, li.index); }
  const m = /^([^:"]+): (.+)$/s.exec(l);
  if (!m) return undefined;
  let body = m[2].replace(/\.$/, '');
  let self: Z30['self'] = 'stay';
  let z: Zone[] | undefined;
  const parts = m[1].split(/, (?![a-z])/).filter((p) => {
    const s = p === 'Discard ~' ? ['disc', 'hand'] : p === 'Exile ~ from your hand' ? ['exile', 'hand'] : p === 'Reveal ~ from your hand' ? ['reveal', 'hand'] : p === 'Exile ~ from your graveyard' ? ['exile', 'gy'] : p === 'Put ~ from your graveyard on the bottom of your library' ? ['bottom', 'gy'] : undefined;
    if (s) { self = s[0] as 'disc'; z = [s[1] as Zone]; }
    return !s;
  });
  body = body.replace(/^(Return|Put) ~ ((?:on)?to the battlefield) from the command zone/, '$1 ~ from the command zone $2');
  // "Return ~ and target land card from your graveyard …": due ritorni.
  body = body.replace(/^Return ~ and ((?:up to one other )?target (?:[a-z]+ )?card) from your graveyard to the battlefield( tapped)?/, 'Return ~ from your graveyard to the battlefield$2. Return $1 from your graveyard to the battlefield$2').replace('Return up to one other target', 'Return up to one target');
  // Restrizioni in coda.
  const a: Z30 = { z: [], self, mana: '', req: [], e: [], text: line, ...(less && { less }), ...(lessIf && { lessIf }) };
  const tail = /(?:\.|(?<=\.")) Activate (only .+)$/.exec(body);
  if (tail) {
    for (const p of tail[1].split(/,? and (?=only )/)) { const r = readReq(p); if (!r || r.who || r.once === 'game') return undefined; if (r.sorcery) a.sorcery = true; else for (const q of r.req ?? []) a.req.push(q.k === 'c' ? q.c! : `k29:req:${JSON.stringify({ all: [q] })}`); if (r.once) a.once = true; }
    body = body.slice(0, tail.index);
  }
  if (/\bX can't be 0/.test(body)) { a.x1 = true; body = body.replace(/\.? X can't be 0/, ''); }
  body = body.replace(/^(Return ~ from your graveyard to the battlefield), then sacrifice /, '$1. Sacrifice ');
  const s = /^(?:Return|Put) ~ from (your graveyard or from exile|your graveyard|your hand|exile|the command zone) (?:to (your hand)|(?:to|onto) the battlefield( tapped)?( and attacking)?(?: with (?:an?|(two|three)) (\+1\/\+1|[a-z]+) counters? on (?:it|~))?(?: attached to target ([^.]+?))?|on (top) of your library|into your library (second|third) from the top)(?:\. (.+))?$/.exec(body);
  const cn = s?.splice(5, 1)[0];
  let e: Effect[] | undefined;
  if (s) {
    z ??= ZN[s[1]];
    const d: Self = { z: ZN[s[1]], to: s[2] ? 'hand' : s[7] ? 'top' : s[8] ? 'nth' : 'bf', ...(s[3] && { tapped: true }), ...(s[4] && { atk: true }), ...(s[5] && { ctr: s[5] }), ...(cn && { cn: cn === 'two' ? 2 : 3 }), ...(s[8] && { n: s[8] === 'second' ? 2 : 3 }) };
    const f = s[6] ? filterFrom(s[6]) : undefined;
    if (s[6] && !f) return undefined;
    const rest = s[9] ? quiet29(() => compile(s[9].replace(/^It gains/, '~ gains').replace(/"$/, '".'))) ?? parseEffects(`${s[9]}.`) : [];
    if (!rest || (f && rest.some(effectNeedsTarget))) return undefined;
    e = [c9('self30', { s: JSON.stringify(d), ...(f && { target: f }) } as never), ...rest];
  } else if (z) e = parseEffects(/"$/.test(body) ? body : `${body}.`);
  if (!z || !e) return undefined;
  const ab = parts.length ? parseActivated(`${parts.join(', ')}: Draw a card.`) : undefined;
  if (parts.length && (!ab || ab.tap || ab.untap21 || ab.sacrifice || ab.energy || ab.removeCounters || ab.exileSelf10 || ab.xSac24 || ab.wb21 || (ab.cost17 ?? []).some((c) => ['sacSelf', 'selfBounce', 'ctrSelf', 'exert', 'rmAny'].includes(c.k)))) return undefined;
  const c17 = [...(ab?.cost17 ?? []), ...(ab?.discard ? [{ k: 'discard' as const, n: ab.discard, spec: '' }] : []), ...(ab?.sacCost ? [{ k: 'sac' as const, n: 1, spec: ab.sacCost.replace(/^another /, '') }] : [])];
  return { ...a, z, self, mana: ab?.mana ?? '', ...(ab?.x11 && { x: ab.x2 ? 2 : 1 }), ...(c17.length && { cost17: c17 }), ...(ab?.payLife && { life: ab.payLife }), e };
}
/** Ondata 31: un'abilità scritta a mano che si attiva da un'altra zona. */
export const addZone31 = (script: CardScript, z: Partial<Z30> & { z: Zone[]; e: Effect[]; text: string }): void => { add(script, { self: 'stay', mana: '', req: [], ...z }); if (z.z.includes('hand')) script.channel ??= { cost: z.mana ?? '', effects: z.e, z30: true } as never; else script.graveReturn ??= { cost: z.mana ?? '', sorcery: !!z.sorcery, z30: true } as never; };
const add = (script: CardScript, z: Z30) => {
  const l = ((script.x11 ??= {}).zone30 ??= [] as never) as unknown as string[];
  l.push(JSON.stringify(z));
};
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/~ from (?:your|exile|the command)|~ onto the battlefield from the command zone|: Return ~ and |^[^:"]*Discard ~/.test(line)) return false;
  const z = read(line);
  if (!z) return false;
  const hand = z.z.includes('hand');
  // Un'abilità dello stesso tipo già letta nel modo vecchio: tutte e due nella lista nuova.
  if (hand && script.channel && !script.channel.z30) { const c = script.channel; if (c.exile11 || c.forecast28 || c.pay28 || c.legendDiscount) return false; add(script, { z: ['hand'], self: 'disc', mana: c.cost, req: [], e: c.effects, text: 'Canalizzare', ...(c.sorcery17 && { sorcery: true }) }); }
  if (!hand && script.graveReturn && !script.graveReturn.z30) return false;
  add(script, z);
  if (hand) script.channel = { cost: z.mana, effects: z.e, z30: true };
  else script.graveReturn = { cost: z.mana, sorcery: !!z.sorcery, z30: true };
  return true;
});

ZONES30.fix = (script) => {
  for (const a of [...script.activated]) {
    if ((a.effects.length < 2 && !a.effects.some((e) => (e as { n?: number }).n)) || a.tap || !a.effects.some((e) => e.kind === 'c9' && e.id === 'graveSelf17')) continue;
    const z = read(a.text);
    if (!z?.z.includes('gy') || z.self !== 'stay') continue;
    script.activated.splice(script.activated.indexOf(a), 1);
    add(script, z);
    script.graveReturn = { cost: z.mana, sorcery: !!z.sorcery, z30: true };
  }
};
ZONES30.ok = zoneOk30;
ZONES30.go = zoneGo30;
ZONES30.others = zoneOthers30;
