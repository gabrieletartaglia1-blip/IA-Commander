/**
 * Ondata 30, magie con bersagli: passi nuovi per l'interprete di programmi (w29-spells-run.ts).
 *
 * Ogni passo si registra con `defineOp` e si costruisce con `O(nome, campi)`. Qui stanno i mattoni riutilizzabili:
 * programmi rimandati (`late`) o legati a un evento del turno (`watch`), scambi di controllo, magie rubate o ribersagliate,
 * copie, dadi e monete, segnalini tolti, scudi con un seguito.
 */
import { coin312 } from './w31-statics2-lib.ts';
import { effectNeedsTarget, isPlayable, parseEffects, scriptFor, withX } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import {
  addTemp, alivePlayers, bag, takeInitiative12, clash21, cantBeCountered, castFreeAsAbility, castSpec16, cmcOf, colorsOf, counterItem, creaturesOf, dealDamage, discover11, matchesFilter, syncDayNight, transformPerm, enterBattlefield, enterWithCounters25, findPerm, hasKw, isCreature, isLand, isType, legalTargets, log, newTargets13, nm, opponents, pay, permValue0, power,
  pushStack, refreshAttachments, removePermanent, resolveEffects, rng, sacrifice, saveRng, st11, toughness, askOpt10,
} from '../game.ts';
import { assimilateCard } from './assimilate.ts';
import { gainLife, loseLife } from './life.ts';
import { makeToken } from './tokens.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { ownCard, becomeCard } from './become-copy.ts';
import { copyStackItem } from './copies.ts';
import { takeControl } from './control.ts';
import { addPlusCounters } from './counters.ts';
import { discardObj } from './draw.ts';
import { exileToPlay } from './impulse.ts';
import { LISTEN30, log28, note } from './turn-log.ts';
import { tira31 } from './w31-spells-fuori.ts';
import { D32 } from './w32-d-hook.ts';
import type { Ev } from './turn-log.ts';
import { AFTER30 } from './w29-activated-prevent.ts';
import type { By, Live, To } from './w29-activated-prevent.ts';
import { become29 } from './w29-activated-become.ts';
import { airbend } from './instead.ts';
import { delay29 } from './w29-triggers-lib.ts';
import { c9, defineEffect } from './w30-reg-spelltarget.ts';
import { COND30, GROUP30, INNER, NUM30, REL30, SPELL30, anyObj, ask, cardOk, cond, ctxOf, go, groupOf, ids, keep, moveOne, num, objOf, one, pls, snap, takeOut, targetable, zoneCards } from './w29-spells-run.ts';
import type { Cond, Ctx, Group, Num, Run, Step, Zone } from './w29-spells-run.ts';

export type { Cond, Group, Num, Run, Step, Zone };
export const O = (op: string, f: object = {}): Step => ({ ...f, op: `t30${op}` }) as never;
export const defineOp = (name: string, f: (r: Run, s: any) => void): void => { INNER[`t30${name}`] = f; };
/** Mette dei passi in cima a quelli che restano. */
export const first30 = (r: Run, ...q: Step[]): void => { r.c.q.unshift(...structuredClone(q)); };
export const V = (v: string, plus?: number): Num => ({ k: 'var', v, ...(plus && { plus }) });
export const is = (a: Num, op: '>=' | '<=' | '=' | '<' | '>', b: Num): Cond => ({ k: 'cmp', a, op, b });
const perm = (r: Run, v: string | undefined): Permanent | undefined => findPerm(r.state, ids(r, v)[0] ?? -1);
const itemOf = (r: Run, v: string): StackItem | undefined => r.state.stack.find((x) => x.id === r.c.n[`st:${v}`]) ?? r.state.stack.find((x) => x.kind === 'spell' && x.source.id === ids(r, v)[0]);

// ————— Programmi rimandati —————

const clone = (c: Ctx): Ctx => structuredClone({ ...c, q: [] });
defineEffect({
  id: 'pgl30',
  resolve: ({ state, player, source, e, item }) => {
    const d = JSON.parse(String((e as { s?: string }).s)) as { q: Step[]; c: Ctx };
    const c: Ctx = { ...d.c, q: d.q, tc: undefined, tl: undefined };
    c.p.you = [player];
    keep(source, c);
    go({ state, player, source, item, c });
    return true;
  },
});
const packed = (c: Ctx, q: Step[]): Effect[] => [c9('pgl30', { s: JSON.stringify({ q, c }) })];
/** Più tardi ("At the beginning of the next end step, …"): w = quando (vedi delay29). */
defineOp('late', (r, s) => { delay29(r.state, { w: s.w, p: r.player, src: r.source, e: packed(clone(r.c), s.q), text: s.t ?? `${r.source.card.name}: effetto rimandato` }); });

/** Un ascoltatore: `e` = evento del registro; `ids` = gli oggetti guardati (lato `side`); `me` = creature di chi l'ha creato. */
interface Watch { turn: number; e: string; ids?: number[]; side?: 'to'; me?: boolean; f?: string; toP?: number | 'any'; sp?: string; once?: boolean; mine?: boolean; q: Step[]; c: Ctx; p: PlayerId; src: CardObject; t: string; exc?: boolean; orPw?: boolean; ev?: boolean }
defineOp('watch', (r, s) => {
  const { v, toP, q, op: _op, ...rest } = s;
  void _op;
  const w: Watch = { ...rest, turn: r.state.turn, ...(v && { ids: [...ids(r, v)] }), ...(toP !== undefined && { toP: toP === 'any' ? 'any' : pls(r, toP)[0] ?? -1 }), q, c: clone(r.c), p: r.player, src: r.source, t: s.t ?? r.source.card.name };
  if (w.ids && !w.ids.length) return;
  ((st11(r.state).watch30 ??= []) as Watch[]).push(w);
});
LISTEN30.push((state, ev: Ev) => {
  const l = st11(state).watch30 as Watch[] | undefined;
  if (!l?.length) return;
  st11(state).watch30 = l.filter((w) => w.turn === state.turn);
  for (const w of l) {
    if (w.turn !== state.turn || w.e !== ev.e) continue;
    const id = w.side === 'to' ? ev.to : ev.o;
    if (w.ids && (id === undefined || !w.ids.includes(id))) continue;
    if (w.me && (ev.p !== w.p || !ev.c || !/\bCreature\b/.test(ev.c.typeLine) && !(ev.o !== undefined && findPerm(state, ev.o) && isCreature(findPerm(state, ev.o)!.obj)))) continue;
    if (w.mine && ev.p !== w.p) continue;
    if (w.f && ev.f !== w.f) continue;
    if (w.toP !== undefined) {
      const pw = w.orPw && ev.to !== undefined && !!ev.toC && /\bPlaneswalker\b/.test(ev.toC.typeLine);
      if (!pw && (ev.to !== undefined || ev.q === undefined || (w.toP !== 'any' && ev.q !== w.toP))) continue;
    }
    if (w.sp && !(ev.c && castSpec16({ id: -1, card: ev.c, owner: ev.p, isCommander: false } as CardObject, w.sp))) continue;
    if (w.once) w.turn = -1;
    const c = clone(w.c);
    c.o.evo = ev.o === undefined ? [] : [ev.o];
    c.o.evt = ev.to === undefined ? [] : [ev.to];
    c.p.evp = [ev.p];
    c.p.evq = ev.q === undefined ? [] : [ev.q];
    c.n.evn = ev.n ?? 1;
    if (ev.o !== undefined && ev.c) c.lk[ev.o] = { p: ev.pw ?? c.lk[ev.o]?.p ?? 0, t: ev.th ?? c.lk[ev.o]?.t ?? 0, m: ev.c.cmc, c: ev.cs?.['+1/+1'] ?? 0, ctl: ev.p, own: ev.ow ?? ev.p, card: ev.c };
    if (!state.players[w.p].lost) pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.src, controller: w.p, effects: packed(c, w.q), text: `${w.t}: innesco` });
  }
});

// ————— Controllo —————

defineOp('exch', (r, s) => {
  const a = perm(r, s.a), b = perm(r, s.b);
  r.c.n.exch = 0;
  if (!a || !b || a === b || a.controller === b.controller) return;
  const [pa, pb] = [a.controller, b.controller];
  takeControl(r.state, pb, a);
  takeControl(r.state, pa, b);
  r.c.n.exch = 1;
});
defineOp('ctlsp', (r, s) => {
  const it = itemOf(r, s.v), p = pls(r, s.pv)[0];
  if (!it || p === undefined) return;
  it.controller = p;
  log(r.state, `${r.state.players[p].name} prende il controllo di ${it.source.card.name} (in pila).`, p);
});
/** Quanto conviene a `me` che `t` sia il bersaglio dell'effetto `e`. */
function aim(state: GameState, me: PlayerId, e: Effect, t: TargetRef): number {
  const x = e as { m?: number; id?: string; kind: string; power?: number; target?: string };
  const good = (x.id === 'tg29' && x.m === 1) || ['draw', 'playerDraw', 'counters', 'untap'].includes(x.kind) || (x.kind === 'pump' && (x.power ?? 0) >= 0);
  if (t.kind === 'stack') { const it = state.stack.find((y) => y.id === t.id); return it ? ((it.controller === me) === good ? 3 : -3) : 0; }
  if (t.kind === 'player') return (t.id === me) === good ? 4 + (good ? 0 : (40 - state.players[t.id].life) / 20) : -10;
  const y = findPerm(state, t.id);
  return y ? ((y.controller === me) === good ? permValue0(y) : -permValue0(y)) : 0;
}
/** Nuovi bersagli: l'umano sceglie, l'IA prende quelli che le convengono di più. */
export function retarget(state: GameState, player: PlayerId, source: CardObject, it: StackItem): void {
  if (state.players[player].isHuman) { newTargets13(state, player, source, it, true); return; }
  const eff = it.effects.filter(effectNeedsTarget);
  if (!it.targets?.length || eff.length !== it.targets.length) return;
  it.targets = it.targets.map((cur, i) => {
    const opts = legalTargets(state, it.controller, eff[i], it.source).filter((t) => !(t.kind === 'stack' && t.id === it.id));
    const best = opts.map((t) => ({ t, v: aim(state, player, eff[i], t) })).sort((a, b) => b.v - a.v)[0];
    return best && best.v > aim(state, player, eff[i], cur) ? best.t : cur;
  });
  if (eff.length) log(state, `${state.players[player].name} sceglie i bersagli di ${it.source.card.name}.`, player);
}
defineOp('retg', (r, s) => { const it = itemOf(r, s.v), p = pls(r, s.pv)[0]; if (it && p !== undefined && s.pl) { const eff = it.effects.filter(effectNeedsTarget); const l = eff[0] ? legalTargets(r.state, it.controller, eff[0], it.source).filter((t) => t.kind === 'player' && t.id !== it.targets?.[0]?.id) : []; if (!l.length) return; r.c.n[`st:rt`] = it.id; first30(r, O('retp', { l: l.map((t) => t.id) })); ask(r, p, 'rtp', l.map((t) => r.state.players[t.id].name), undefined, 1, 1, [Math.max(0, l.findIndex((t) => t.id !== p))], 'quale nuovo bersaglio?'); } else if (it && p !== undefined) retarget(r.state, p, r.source, it); });
defineOp('retp', (r, s) => { const it = r.state.stack.find((x) => x.id === r.c.n['st:rt']); if (it) it.targets = [{ kind: 'player', id: s.l[Math.max(0, r.c.n.rtp ?? 0)] }]; });
/** Copia la magia (o l'abilità) `v` `n` volte per `pv`; `nl` = la copia non è leggendaria. */
defineOp('copysp', (r, s) => {
  const it = itemOf(r, s.v), p = pls(r, s.pv)[0];
  if (!it || p === undefined) return;
  for (let i = 0; i < Math.min(30, num(r, s.n ?? 1)); i++) {
    const at = r.state.stack.length;
    const human = r.state.players[p].isHuman;
    if (it.kind === 'spell' || it.castFree) copyStackItem(r.state, p, it);
    else { pushStack(r.state, { ...it, id: r.state.nextId++, controller: p, ...(it.targets && { targets: [...it.targets] }) }); log(r.state, `${r.state.players[p].name} copia l'abilità di ${it.source.card.name}.`, p); if (human) newTargets13(r.state, p, r.source, r.state.stack[r.state.stack.length - 1]); }
    const cp = r.state.stack.slice(at).find((x) => !x.choice && x.id !== it.id);
    if (cp && s.nl) cp.source = { ...cp.source, card: { ...cp.source.card, typeLine: cp.source.card.typeLine.replace(/\bLegendary /, '') } };
    if (cp && !human) retarget(r.state, p, r.source, cp);
  }
});
/** "That player may copy ~ and may choose a new target for that copy" (con un eventuale costo). */
defineOp('chain', (r, s) => {
  const p = pls(r, s.pv)[0];
  if (p === undefined) return;
  const src = r.source, x = r.c.x;
  const effects = withX(scriptFor(src.card).spellEffects, x);
  const ts = ((bag(src).tg29 as unknown as TargetRef[] | undefined) ?? []).filter(Boolean);
  const need = effects.filter(effectNeedsTarget);
  if (need.length !== ts.length) return;
  const opts = need[0] ? legalTargets(r.state, p, need[0], src) : [];
  const best = Math.max(-1, ...opts.map((t) => aim(r.state, p, need[0], t)));
  const state = r.state;
  const plan = s.mana ? planPayment(state, p, parseCost(s.mana)) : undefined;
  if (s.mana && !plan) return;
  if (s.disc && !state.players[p].hand.length) return;
  if (s.land && !state.battlefield.some((y) => y.controller === p && isLand(y.obj))) return;
  r.c.p.chp = [p];
  const body: Step[] = [...(s.mana ? [{ op: 'paygo', pv: 'chp', mana: s.mana } as never as Step] : []), ...(s.disc ? [{ op: 'zpick', v: 'chd', z: 'hand', pv: 'chp', by: 'chp', g: { sp: '' }, min: 1, max: 1, worst: true } as Step, { op: 'disc', v: 'chd' } as Step] : []),
    ...(s.land ? [{ op: 'pick', v: 'chd', by: 'chp', g: { sp: 'land', pv: 'chp' }, min: 1, max: 1, harm: true } as Step, { op: 'sac', v: 'chd' } as Step] : []), O('chain2', { ts, x })];
  // L'IA non rilancia la catena all'infinito.
  const done = (bag(src).chnN30 as { t: number; n: number } | undefined)?.t === state.turn ? (bag(src).chnN30 as { n: number }).n : 0;
  bag(src).chnN30 = { t: state.turn, n: done + 1 } as never;
  first30(r, { op: 'may', by: 'chp', no: best <= 1 || done >= 3, t: body, txt: `copi ${src.card.name}${s.mana ? ` pagando ${s.mana}` : s.disc ? ' scartando una carta' : s.land ? ' sacrificando una terra' : ''}?` });
});
defineOp('chain2', (r, s) => {
  const p = r.c.p.chp?.[0], src = r.source;
  if (p === undefined) return;
  const it: StackItem = { id: r.state.nextId++, kind: 'spell', source: src, controller: p, copy: true, castFree: true, effects: structuredClone(withX(scriptFor(src.card).spellEffects, s.x)), targets: [...s.ts], text: `Copia di ${src.card.name}`, x: s.x };
  pushStack(r.state, it);
  log(r.state, `${r.state.players[p].name} copia ${src.card.name}.`, p);
  retarget(r.state, p, src, it);
});

// ————— Neutralizzare —————

defineOp('ctr', (r, s) => {
  const it = itemOf(r, s.v);
  r.c.o.ctd = [];
  if (!it || (it.kind === 'spell' && (cantBeCountered(r.state, it) || scriptFor(it.source.card).uncounterable || it.uncounterable10))) return;
  const o = it.source;
  counterItem(r.state, it);
  r.c.o.ctd = [o.id];
  if (s.to && it.kind === 'spell' && !it.copy && r.state.players[o.owner].graveyard.includes(o)) moveOne(r, o.id, { op: 'move', v: '', to: s.to });
});
/** Sceglie magie (o abilità) in pila mentre si risolve: "up to one target spell". */
defineOp('pickst', (r, s) => {
  const its = r.state.stack.filter((it) => !it.choice && it.source !== r.source && (it.kind === 'spell' ? !cantBeCountered(r.state, it) && (!s.sp || castSpec16(it.source, s.sp)) : !!s.ab)).reverse();
  r.c.o[s.v] = [];
  const max = Math.min(its.length, num(r, s.max));
  if (!max) return;
  const foe = its.map((it, i) => [it, i] as const).filter(([it]) => it.controller !== r.player).map(([, i]) => i).slice(0, max);
  ask(r, r.player, s.v, its.map((it) => `${it.source.card.name}${it.kind === 'spell' ? '' : ' (abilità)'} — ${r.state.players[it.controller].name}`), its.map((it) => it.id), num(r, s.min ?? 0), max, foe, 'quali magie in pila?');
});
defineOp('bindst', (r, s) => { r.c.o[s.v] = []; const it = r.state.stack.find((x) => x.id === s.id); if (!it) return; r.c.o[s.v] = [it.source.id]; r.c.n[`st:${s.v}`] = it.id; });
defineOp('forst', (r, s) => { for (const id of [...ids(r, s.v)].reverse()) first30(r, O('bindst', { v: s.as, id }), ...s.body); });

// ————— Dadi e monete —————

defineOp('roll', (r, s) => {
  const g = rng(r.state);
  let k = 1 + Math.floor(g.next() * s.sides);
  saveRng(r.state, g);
  k = D32.die?.(r.state, r.player, k, s.sides) ?? k;
  const plus = s.plus === undefined ? 0 : num(r, s.plus);
  r.c.n.roll = k + plus;
  log(r.state, `${r.state.players[r.player].name} lancia un d${s.sides}: ${k}${plus ? ` + ${plus} = ${k + plus}` : ''}.`, r.player);
  tira31(r.state, r.player, k, s.sides);
});
defineOp('dice', (r, s) => {
  const g = rng(r.state);
  const n = Math.min(100, num(r, s.n));
  let xs = Array.from({ length: n }, () => 1 + Math.floor(g.next() * 6));
  saveRng(r.state, g);
  xs = xs.map((v) => D32.die?.(r.state, r.player, v, 6) ?? v);
  r.c.n.even = xs.filter((x) => x % 2 === 0).length;
  r.c.n.oddr = n - r.c.n.even;
  log(r.state, `Dadi: ${xs.join(', ') || 'nessuno'}.`, r.player);
  for (const x of xs) tira31(r.state, r.player, x, 6);
});
defineOp('flip', (r, s) => {
  const p = pls(r, s.pv)[0] ?? r.player;
  const g = rng(r.state);
  const w = g.next() < 0.5 || coin312(r.state, p) ? 1 : 0;
  saveRng(r.state, g);
  r.c.n[s.v ?? 'flip'] = w;
  log(r.state, `${r.state.players[p].name} lancia una moneta e ${w ? 'vince' : 'perde'} il lancio.`, p);
  note(r.state, { e: 'coin', p, f: w ? 'win' : 'lose' });
});
/** Scelta a caso: `n` oggetti di `v` finiscono in `out`, gli altri in `rest`. */
defineOp('rand', (r, s) => {
  const g = rng(r.state);
  const l = [...ids(r, s.v)];
  g.shuffle(l);
  saveRng(r.state, g);
  r.c.o[s.out] = l.slice(0, num(r, s.n));
  r.c.o[s.rest] = l.slice(num(r, s.n));
  if (r.c.o[s.out].length) log(r.state, `A caso: ${r.c.o[s.out].map((id) => anyObj(r, id)?.card.name).join(', ')}.`, r.player);
});

// ————— Campo di battaglia —————

/** Rimette in gioco carte esiliate (o da un cimitero): `cr`/`pw` = segnalini in più se è una creatura o un planeswalker; `ctr` = segnalini in ogni caso. */
defineOp('back', (r, s) => {
  const out: number[] = [];
  for (const id of ids(r, s.v)) {
    const o = objOf(r, id);
    if (!o || findPerm(r.state, id) || o.token || o.isToken || isType(o, 'Instant') || isType(o, 'Sorcery')) continue;
    // Un comandante andato nella zona di comando resta lì.
    if (r.state.players[o.owner].commandZone.includes(o)) continue;
    if (s.z && !r.state.players[o.owner][s.z as 'exile'].includes(o)) continue;
    takeOut(r, o);
    const ctl = s.ctl ? pls(r, s.ctl)[0] ?? o.owner : o.owner;
    const n = (s.ctr ? num(r, s.ctr) : 0) + (s.cr && isCreature(o) ? num(r, s.cr) : 0) + (s.hero && isType(o, 'Hero') ? num(r, s.hero) : 0);
    const x = n > 0 ? enterWithCounters25(r.state, o, ctl, n) : enterBattlefield(r.state, o, ctl);
    if (s.pw && x.loyalty !== undefined) x.loyalty += num(r, s.pw);
    if (s.minus) addCtr(r, x, '-1/-1', num(r, s.minus));
    if (s.tap) x.tapped = true;
    if (s.haste) (x.permKw ??= []).push('haste');
    out.push(id);
    log(r.state, `${o.card.name} torna sul campo di battaglia sotto il controllo di ${r.state.players[ctl].name}.`, r.player);
  }
  r.c.o.back = out;
  refreshAttachments(r.state);
});
export function addCtr(r: Run, x: Permanent, kind: string, n: number): void {
  if (n <= 0) return;
  resolveEffects(r.state, r.player, r.source, structuredClone(withX(PUT(kind), n)), [{ kind: 'perm', id: x.obj.id }], r.item);
}
const PUTS = new Map<string, Effect[]>();
const PUT = (kind: string): Effect[] => {
  let e = PUTS.get(kind);
  if (!e) { e = (parseEffects(`Put X ${kind} counters on target permanent.`) ?? parseEffects(`Put X ${kind} counters on target creature.`) ?? []).map((x) => ('target' in x ? { ...x, target: 'permanent' } as Effect : x)); PUTS.set(kind, e); }
  return e;
};
/** Attacca `v` (Equipaggiamenti, Aure) a `to`. */
defineOp('attach', (r, s) => {
  const h = perm(r, s.to);
  for (const id of ids(r, s.v)) {
    const x = findPerm(r.state, id);
    if (!x || !h || x === h) continue;
    x.attachedTo = h.obj.id;
    log(r.state, `${nm(r.state, x.obj)} si assegna a ${nm(r.state, h.obj)}.`, r.player);
  }
  refreshAttachments(r.state);
});
const KINDS = (x: Permanent): [string, number][] => [
  ...((x.counters ?? 0) !== 0 ? [[(x.counters ?? 0) > 0 ? '+1/+1' : '-1/-1', Math.abs(x.counters!)] as [string, number]] : []), ...(x.loyalty ? [['loyalty', x.loyalty] as [string, number]] : []), ...(x.stun ? [['stun', x.stun] as [string, number]] : []),
  ...(x.obj.charge ? [['charge', x.obj.charge] as [string, number]] : []), ...(x.time ? [['time', x.time] as [string, number]] : []), ...(x.defense ? [['defense', x.defense] as [string, number]] : []), ...(x.lore ? [['lore', x.lore] as [string, number]] : []),
  ...Object.entries(x.named ?? {}).filter(([, n]) => n > 0),
];
export const ctrCount = (x: Permanent): number => KINDS(x).reduce((a, [, n]) => a + n, 0);
function take(x: Permanent, k: string, n: number) {
  if (k === '+1/+1') x.counters = Math.max(0, (x.counters ?? 0) - n);
  else if (k === '-1/-1') x.counters = Math.min(0, (x.counters ?? 0) + n);
  else if (k === 'loyalty') x.loyalty = Math.max(0, (x.loyalty ?? 0) - n);
  else if (k === 'stun') x.stun = Math.max(0, (x.stun ?? 0) - n);
  else if (k === 'charge') x.obj.charge = Math.max(0, (x.obj.charge ?? 0) - n);
  else if (k === 'time') x.time = Math.max(0, (x.time ?? 0) - n);
  else if (k === 'defense') x.defense = Math.max(0, (x.defense ?? 0) - n);
  else if (k === 'lore') x.lore = Math.max(0, (x.lore ?? 0) - n);
  else if (x.named) x.named[k] = Math.max(0, (x.named[k] ?? 0) - n);
}
/** Toglie fino a `n` segnalini (di un tipo, o a scelta) da `v`; `all` = proprio `n`. */
defineOp('rmctr', (r, s) => {
  const x = perm(r, s.v);
  const n = num(r, s.n);
  if (!x || n <= 0) return;
  const ks = KINDS(x).filter(([k]) => !s.k || k === s.k);
  if (!ks.length) return;
  const done = (k: string, m: number) => { take(x, k, m); r.c.n.rm = (r.c.n.rm ?? 0) + m; log(r.state, `${m} segnalin${m === 1 ? 'o' : 'i'} ${k} in meno su ${nm(r.state, x.obj)}.`, r.player); refreshAttachments(r.state); };
  r.c.n.rm = 0;
  if (s.k && !s.up) { done(ks[0][0], Math.min(n, ks[0][1])); return; }
  const mine = x.controller === r.player;
  const bad = (k: string) => /^-|stun|bounty|doom|time/.test(k);
  if (!r.state.players[r.player].isHuman) {
    let left = n;
    for (const [k, m] of ks) if (left > 0 && bad(k) === mine) { const q = Math.min(left, m); done(k, q); left -= q; }
    return;
  }
  first30(r, O('rmask', { v: s.v, left: n, k: s.k }));
});
defineOp('rmask', (r, s) => {
  const x = perm(r, s.v);
  const ks = x ? KINDS(x).filter(([k]) => !s.k || k === s.k) : [];
  if (!x || !ks.length || s.left <= 0) return;
  first30(r, O('rmdo', { v: s.v, left: s.left, k: s.k, ks: ks.map(([k]) => k) }));
  ask(r, r.player, 'rmk', ['Basta così', ...ks.map(([k, m]) => `Togli un segnalino ${k} (${m})`)], undefined, 1, 1, [0], `quali segnalini togli da ${nm(r.state, x.obj)}? (ancora ${s.left})`);
});
defineOp('rmdo', (r, s) => {
  const x = perm(r, s.v), k = s.ks[(r.c.n.rmk ?? 0) - 1] as string | undefined;
  if (!x || !k) return;
  take(x, k, 1);
  r.c.n.rm = (r.c.n.rm ?? 0) + 1;
  log(r.state, `Un segnalino ${k} in meno su ${nm(r.state, x.obj)}.`, r.player);
  refreshAttachments(r.state);
  first30(r, O('rmask', { v: s.v, left: s.left - 1, k: s.k }));
});
defineOp('counter', (r, s) => { for (const id of [...ids(r, s.v)]) { const x = findPerm(r.state, id); if (x) addCtr(r, x, s.k, num(r, s.n, id)); } });
/** Il permanente diventa una copia di `of`. */
defineOp('become', (r, s) => {
  const o = objOf(r, ids(r, s.of)[0] ?? -1) ?? anyObj(r, ids(r, s.of)[0] ?? -1);
  if (!o) return;
  const base = ownCard(o);
  for (const id of ids(r, s.v)) {
    const x = findPerm(r.state, id);
    if (!x || x.obj.id === o.id) continue;
    log(r.state, `${nm(r.state, x.obj)} diventa una copia di ${base.name}${s.eot ? ' fino a fine turno' : ''}.`, r.player);
    becomeCard(r.state, x, { ...base }, !!s.eot);
  }
  refreshAttachments(r.state);
});
/** Un cambiamento (tipi, colori, forza base, abilità) con una durata: vedi w29-activated-become.ts. */
defineOp('mod', (r, s) => {
  for (const id of ids(r, s.v)) {
    const x = findPerm(r.state, id);
    const m = { ...s.mod };
    if (s.p !== undefined) { m.p = num(r, s.p, id); m.t = num(r, s.t ?? s.p, id); }
    if (x) become29(r.state, x, m, s.until ?? 'eot', r.player, r.source.id);
  }
  refreshAttachments(r.state);
});
defineOp('down', (r, s) => {
  for (const id of ids(r, s.v)) {
    const x = findPerm(r.state, id);
    if (!x || x.obj.faceDown || x.obj.token || x.obj.isToken) continue;
    x.obj.faceDown = true;
    x.obj.token = { power: 2, toughness: 2, colors: [], keywords: [] };
    log(r.state, `${x.obj.card.name} viene girata a faccia in giù.`, r.player);
  }
  refreshAttachments(r.state);
});
defineOp('up', (r, s) => {
  for (const id of ids(r, s.v)) {
    const x = findPerm(r.state, id);
    if (!x?.obj.faceDown || (bag(x.obj).manifest18 && (isType({ ...x.obj, token: undefined } as CardObject, 'Instant') || isType({ ...x.obj, token: undefined } as CardObject, 'Sorcery')))) continue;
    resolveEffects(r.state, r.player, r.source, [c9('faceUpT29', { target: 'permanent' })], [{ kind: 'perm', id }], r.item);
  }
});
defineOp('fight', (r, s) => {
  const a = perm(r, s.a), b = perm(r, s.b);
  r.c.n.excb = r.c.n.exc = 0;
  if (!a || !b || !isCreature(a.obj) || !isCreature(b.obj)) return;
  const need = Math.max(0, toughness(b) - b.damage), pw = power(a), dt = hasKw(a.obj, 'deathtouch');
  first30(r, { op: 'fight', a: s.a, b: s.b });
  r.c.n.exc = r.c.n.excb = Math.max(0, pw - (dt ? Math.min(1, need) : need));
});
defineOp('discover', (r, s) => { const p = pls(r, s.pv)[0]; if (p !== undefined) discover11(r.state, p, r.source, num(r, s.n)); });

// ————— Carte —————

/** Un giocatore può lanciare gratis una carta (dove si trova); `n` = quante copie in più di ognuna. */
defineOp('castp', (r, s) => {
  const p = pls(r, s.pv)[0];
  if (p === undefined) return;
  const cs = ids(r, s.v).map((id) => objOf(r, id)).filter((o): o is CardObject => !!o && !findPerm(r.state, o.id) && !isLand(o) && !(isType(o, 'Aura') && !isType(o, 'Instant')) && (!s.g || cardOk(r, o, s.g)));
  r.c.o.castp = [];
  if (!cs.length) return;
  r.c.p.cpp = [p];
  first30(r, O('castp2', { v: s.v, out: s.out }));
  ask(r, p, 'castp', cs.map((o) => o.card.name), cs.map((o) => o.id), 0, 1, isPlayable(cs[0].card) ? [0] : [], 'quale magia lanci senza pagarne il costo?');
});
defineOp('castp2', (r, s) => {
  const p = r.c.p.cpp?.[0];
  const o = objOf(r, ids(r, 'castp')[0] ?? -1);
  if (p === undefined || !o) return;
  const q = r.state.players.find((y) => [y.library, y.hand, y.graveyard, y.exile].some((z) => z.includes(o)));
  const z = q && [q.library, q.hand, q.graveyard, q.exile].find((y) => y.includes(o));
  if (!z) return;
  const i = z.indexOf(o);
  z.splice(i, 1);
  if (!castFreeAsAbility(r.state, p, o, r.source.card.name)) { z.splice(i, 0, o); r.c.o.castp = []; return; }
  if (s.out) r.c.o[s.out] = ids(r, s.out).filter((y) => y !== o.id);
});
/** Copia le carte di `v` (`n` volte) e permette di lanciare le copie gratis. */
defineOp('castcopy', (r, s) => {
  const cs = ids(r, s.v).map((id) => anyObj(r, id)).filter((o): o is CardObject => !!o && !isLand(o) && isPlayable(o.card));
  const n = Math.min(20, num(r, s.n ?? 1));
  const copies = cs.flatMap((o) => Array.from({ length: Math.max(0, n) }, () => o.id));
  if (!copies.length) return;
  const max = s.max === undefined ? copies.length : Math.min(num(r, s.max), copies.length);
  first30(r, O('castcopy2', { list: copies }));
  ask(r, r.player, 'cc', copies.map((id) => `Copia di ${anyObj(r, id)?.card.name}`), copies.map((_, i) => i), 0, max, [...Array(max).keys()], 'quali copie lanci senza pagarne il costo?');
});
defineOp('castcopy2', (r, s) => {
  for (const i of ids(r, 'cc')) {
    const o = anyObj(r, s.list[i]);
    if (!o) continue;
    const copy: CardObject = { id: r.state.nextId++, card: ownCard(o), owner: r.player, isCommander: false, isToken: true };
    bag(copy).copy = true;
    castFreeAsAbility(r.state, r.player, copy, r.source.card.name);
  }
});
/** Esiliate, si possono giocare: `until` come per `play`, più 'end' = fino alla tua prossima sottofase finale. */
defineOp('play', (r, s) => {
  // Solo quelle davvero in esilio (un comandante o una magia non neutralizzata non c'è).
  const cs = ids(r, s.v).map((id) => objOf(r, id)).filter((o): o is CardObject => !!o && !findPerm(r.state, o.id) && r.state.players[o.owner].exile.includes(o));
  const by = (o: CardObject): PlayerId | undefined => (s.own ? o.owner : pls(r, s.pv)[0]);
  for (const o of cs) {
    const p = by(o);
    if (p === undefined || (s.nl && isLand(o))) continue;
    const until = s.until === 'end' ? (r.state.active === p && r.state.step !== 'end' ? 'turn' : 'next') : s.until;
    exileToPlay(r.state, p, [o], { until, ...(s.free && { free: true }), ...(s.any && { anyColor: true }), ...(until === 'exiled' && { src: r.source.id }) });
  }
});
defineOp('suspend', (r, s) => {
  for (const id of ids(r, s.v)) {
    const o = objOf(r, id);
    if (!o || findPerm(r.state, id) || o.isToken || o.token || !r.state.players[o.owner].exile.includes(o)) continue;
    (r.state.suspended ??= []).push({ player: o.owner, obj: o.id, time: num(r, s.n) });
    log(r.state, `${o.card.name} è sospesa con ${num(r, s.n)} segnalini tempo.`, o.owner);
  }
});
/** "Exile ~": la magia va in esilio invece che nel cimitero. */
defineOp('exself', (r) => { bag(r.source).exSelf20 = r.state.turn; });
defineOp('disch', (r, s) => { for (const p of pls(r, s.pv)) for (const o of [...r.state.players[p].hand]) { discardObj(r.state, p, o); log(r.state, `${r.state.players[p].name} scarta ${o.card.name}.`, p); } });
/** Carte che un giocatore pesca quando più giocatori fanno la stessa cosa. */
defineOp('losemana', (r, s) => { for (const p of pls(r, s.pv)) r.state.players[p].manaPool.length = 0; });

// ————— Scudi contro il danno —————

/** Uno scudo di questo turno: `by`/`to` = da chi e a chi ('v:<insieme>' = quegli oggetti, 'p:<giocatori>'); `after` = passi col danno fermato in `evn`. */
defineOp('shield', (r, s) => {
  const mk = (x: string): { ts: TargetRef[] } => ({ ts: x.startsWith('p:') ? pls(r, x.slice(2)).map((id) => ({ kind: 'player' as const, id })) : [...ids(r, x.slice(2)).map((id) => ({ kind: 'perm' as const, id })), ...pls(r, x.slice(2)).filter(() => (r.c.p[x.slice(2)] ?? []).length > 0).map((id) => ({ kind: 'player' as const, id }))] });
  const tos = s.to ? mk(s.to).ts : [undefined], bys = s.by ? mk(s.by).ts : [undefined];
  const n = s.n === undefined ? undefined : num(r, s.n);
  if (n !== undefined && n <= 0) return;
  for (const t of tos) for (const b of bys) {
    const ts = [...(t ? [t] : []), ...(b ? [b] : [])];
    const D = s.dest ? mk(s.dest).ts[0] : undefined;
    if (s.dest && !D) continue;
    const live = {
      by: (b ? { k: 't', i: ts.length - 1 } : s.bysp ? { k: 'spec', sp: s.bysp } : { k: 'any' }) as By, to: (t ? { k: 't', i: 0 } : s.yours ? { k: 'mine30' } : s.tosp ? { k: 'spec', sp: s.tosp } : { k: 'any' }) as To, act: s.act ?? 'prevent', ...(s.dest && { dest: { t: ts.length } }), ...(s.combat && { combat: true }), ...(n !== undefined && { n }), ...(s.once && { once: true }),
      ...(s.nt && { nt: true }), turn: r.state.turn, ctl: r.player, self: r.source.id, ts: D ? [...ts, D] : ts, ...(s.after && { then30: JSON.stringify({ q: s.after, c: clone(r.c), src: r.source.id }) }),
    } as Live;
    ((st11(r.state).sh29 ??= []) as unknown as Live[]).push(live);
  }
  log(r.state, `${r.source.card.name}: scudo contro il danno.`, r.player);
});
AFTER30.push((state, s, n, source) => {
  const d = JSON.parse(String(s.then30)) as { q: Step[]; c: Ctx; src: number };
  if (!d.q) return;
  d.c.n.evn = n;
  d.c.o.evo = [source.id];
  const ctl = findPerm(state, source.id)?.controller ?? state.stack.find((x) => x.source.id === source.id)?.controller ?? source.owner;
  d.c.p.evp = [ctl];
  d.c.n.evred = colorsOf(source).includes('R') ? 1 : 0;
  const src = state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand, ...q.library]).find((o) => o.id === d.src) ?? state.stack.find((x) => x.source.id === d.src)?.source;
  if (src) pushStack(state, { id: state.nextId++, kind: 'trigger', source: src, controller: s.ctl, effects: packed(d.c, d.q), text: `${src.card.name}: danno prevenuto` });
});
/** Come `shield`, ma la fonte la sceglie chi lancia la magia. */
defineOp('srcpick', (r, s) => {
  const objs = [...r.state.battlefield.map((y) => y.obj), ...r.state.stack.filter((it) => !it.choice).map((it) => it.source)].filter((o, i, a) => a.indexOf(o) === i && o !== r.source && (!s.sp || castSpec16(o, s.sp)));
  r.c.o[s.v] = [];
  if (!objs.length) return;
  const ctl = (o: CardObject) => findPerm(r.state, o.id)?.controller ?? r.state.stack.find((i) => i.source === o)?.controller;
  const val = (o: CardObject) => { const y = findPerm(r.state, o.id); return ctl(o) === r.player ? -1 : !y ? 20 : isCreature(y.obj) ? power(y) + (r.state.attacks.some((a) => a.attacker === o.id) ? 30 : 0) : 0; };
  objs.sort((a, b) => val(b) - val(a));
  ask(r, r.player, s.v, objs.map((o) => nm(r.state, o)), objs.map((o) => o.id), 1, 1, [0], 'quale fonte di danno?');
});

// ————— Bersagli misti: creature, planeswalker e giocatori insieme —————

defineOp('pickany', (r, s) => {
  const tg = targetable(r);
  const hurt = (f: (e: Ev) => boolean) => !s.hurt || log28(r.state).ev.some((e) => e.e === 'dmg' && f(e));
  const ps = (s.opp ? opponents(r.state, r.player) : alivePlayers(r.state)).map((q) => q.id).filter((p) => hurt((e) => e.to === undefined && e.q === p));
  const xs = r.state.battlefield.filter((x) => tg.has(x.obj.id) && hurt((e) => e.to === x.obj.id) && (s.pw ? isType(x.obj, 'Planeswalker') : isCreature(x.obj) || isType(x.obj, 'Planeswalker') || isType(x.obj, 'Battle')));
  const all = [...ps.map((p) => ({ id: -1 - p, l: r.state.players[p].name, v: p === r.player ? -5 : 3 })), ...xs.map((x) => ({ id: x.obj.id, l: `${nm(r.state, x.obj)} (${r.state.players[x.controller].name})`, v: x.controller === r.player ? -5 : permValue0(x) - (s.dmg ? Math.max(0, toughness(x) - x.damage - num(r, s.dmg)) * 5 : 0) }))].sort((a, b) => b.v - a.v);
  const max = Math.min(num(r, s.max), all.length);
  first30(r, O('anysplit', { v: s.v }));
  if (max <= 0) return;
  ask(r, r.player, s.v, all.map((a) => a.l), all.map((a) => a.id), num(r, s.min ?? 0), max, all.map((a, i) => [a, i] as const).filter(([a]) => a.v > 0).map(([, i]) => i).slice(0, max), 'quali bersagli?');
});
defineOp('anysplit', (r, s) => { const l = ids(r, s.v); r.c.o[s.v] = l.filter((x) => x >= 0); r.c.p[s.v] = l.filter((x) => x < 0).map((x) => (-1 - x) as PlayerId); });
/** Ripete `body` per ogni oggetto e per ogni giocatore di `v` (uno alla volta, in `as`). */
defineOp('forany', (r, s) => {
  for (const p of [...(r.c.p[s.v] ?? [])].reverse()) first30(r, { op: 'bind', p: s.as, id: p } as never, O('none', { v: s.as }), ...s.body);
  for (const id of [...ids(r, s.v)].reverse()) first30(r, { op: 'bind', o: s.as, id } as never, O('nonep', { v: s.as }), ...s.body);
});
defineOp('none', (r, s) => { r.c.o[s.v] = []; });
defineOp('nonep', (r, s) => { r.c.p[s.v] = []; });

defineOp('first', (r, s) => { r.c.o[s.v] = ids(r, s.v).slice(0, 1); });
defineOp('selfbot', (r) => { bag(r.source).bot30 = r.state.turn; });
defineOp('airbend', (r, s) => { for (const id of [...ids(r, s.v)]) airbend(r.state, r.player, id); note(r.state, { e: 'bend32', p: r.player, f: 'aria' }); });
defineOp('clash', (r) => {
  const opps = opponents(r.state, r.player);
  if (!opps.length) { r.c.n.clash = 0; return; }
  first30(r, O('clash2'));
  ask(r, r.player, 'clp', opps.map((q) => q.name), undefined, 1, 1, [0], 'con quale avversario fai lo scontro?');
});
defineOp('clash2', (r) => { const o = opponents(r.state, r.player)[Math.max(0, r.c.n.clp ?? 0)]; clash21(r.state, r.player, r.source, o.id); r.c.n.clash = Number(bag(r.source).clashW21 ?? 0); });

/** L'umano guarda le carte in cima al grimorio (le vede solo lui, nel testo della scelta). */
defineOp('see', (r, s) => { if (!r.state.players[r.player].isHuman || !ids(r, s.v).length) return; const l = ids(r, s.v); ask(r, r.player, 'vis', l.map((id) => anyObj(r, id)?.card.name ?? '?'), undefined, 0, 1, [], 'carte guardate (conferma per continuare).'); });
/** Raddoppia la forza (e la costituzione) fino a fine turno. */
defineOp('dbl', (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) { addTemp(x, power(x), s.th ? toughness(x) : 0); refreshAttachments(r.state); log(r.state, `${nm(r.state, x.obj)} è ora ${power(x)}/${toughness(x)}.`, r.player); } } });
/** Quanto danno basta per uccidere `v` (per il danno in eccesso). */
defineOp('need', (r, s) => { const x = perm(r, s.v); r.c.n.need = x && isCreature(x.obj) ? Math.max(0, toughness(x) - x.damage) : 0; });
defineOp('payen', (r, s) => { const n = num(r, s.n), q = r.state.players[r.player]; r.c.n.paidok = 0; if ((q.energy ?? 0) < n) return; first30(r, { op: 'may', txt: `paghi ${n} energia?`, t: [O('payen2', { n })] }); });
defineOp('payen2', (r, s) => { const q = r.state.players[r.player]; q.energy = Math.max(0, (q.energy ?? 0) - s.n); r.c.n.paidok = 1; r.c.n.paid = s.n; log(r.state, `${q.name} paga ${s.n} energia.`, r.player); });
defineOp('init', (r) => { takeInitiative12(r.state, r.player); });
defineOp('beneath', (r, s) => { for (const id of ids(r, s.v)) moveOne(r, id, { op: 'move', v: '', to: 'nth', n: num(r, s.n) + 1 }); });
defineOp('noact', (r, s) => { for (const id of ids(r, s.v)) resolveEffects(r.state, r.player, r.source, NOACT(), [{ kind: 'perm', id }], r.item); });
const NOACT = (): Effect[] => structuredClone(parseEffects("Target permanent's activated abilities can't be activated this turn.") ?? []);
/** Copia le magie appena lanciate gratis (Finale of Promise). */
defineOp('copycast', (r, s) => { for (const id of ids(r, 'cast')) { const it = r.state.stack.find((x) => x.source.id === id); if (it) for (let i = 0; i < s.n; i++) copyStackItem(r.state, r.player, it); } });
/** Un tipo di creatura fra quelli presenti. */
defineOp('typeopt', (r, s) => {
  const cs = s.gy ? r.state.players[r.player].graveyard : r.state.battlefield.filter((x) => (x.controller !== r.player) === !!s.harm).map((x) => x.obj);
  const all = s.gy ? cs : r.state.battlefield.map((x) => x.obj);
  const n = new Map<string, number>();
  for (const o of all) for (const t of ctypes(o)) n.set(t, (n.get(t) ?? 0) + (cs.includes(o) ? 10 : 0));
  const l = [...n].sort((a, b) => b[1] - a[1]).map(([t]) => t).filter((t) => !/^(?:Equipment|Vehicle|Aura|Treasure|Food|Clue)$/.test(t));
  if (!l.length) { r.c.s[s.v] = ''; return; }
  first30(r, { op: 'optgo', v: s.v, options: l } as never);
  ask(r, r.player, s.v, l, undefined, 1, 1, [0], 'scegli un tipo di creatura.');
});

// ————— Numeri, prove e filtri —————

const thisTurn = (state: GameState, e: string, id: number) => log28(state).ev.some((x) => x.e === e && x.o === id);
GROUP30.mvgy = (r, o, _g, me) => cmcOf(o) <= r.state.players[me?.controller ?? o.owner].graveyard.length;
GROUP30.even = (_r, o) => cmcOf(o) % 2 === 0;
GROUP30.odd = (_r, o) => cmcOf(o) % 2 === 1;
GROUP30.noctr = (_r, _o, _g, me) => !!me && ctrCount(me) === 0;
GROUP30.hasctr = (_r, _o, _g, me) => !!me && ctrCount(me) > 0;
GROUP30.bfturn = (r, o) => thisTurn(r.state, 'die', o.id);
GROUP30.gyturn = (r, o) => thisTurn(r.state, 'gyIn', o.id) || thisTurn(r.state, 'die', o.id);
GROUP30.own = (r, o) => o.owner === r.player;
GROUP30.blockedturn = (r, o) => log28(r.state).ev.some((x) => x.e === 'blk' && x.o === o.id) || r.state.blocks.some((b) => b.blocker === o.id);
const vOf = (g: Group, k: string) => new RegExp(`(?:^|&)${k}:(\\w+)`).exec(g.x30 ?? '')?.[1];
const ctlOf = (r: Run, id: number) => findPerm(r.state, id)?.controller ?? r.c.lk[id]?.ctl;
/** Controllato da un giocatore diverso da quelli di un insieme / dallo stesso. */
GROUP30.difctl = (r, _o, g, me) => !!me && !ids(r, vOf(g, 'difctl')).some((id) => ctlOf(r, id) === me.controller);
GROUP30.samectl = (r, _o, g, me) => !!me && ids(r, vOf(g, 'samectl')).every((id) => ctlOf(r, id) === me.controller);
GROUP30.eqth = (r, _o, g, me) => { const l = ids(r, vOf(g, 'eqth')); return !!me && l.every((id) => (findPerm(r.state, id) ? toughness(findPerm(r.state, id)!) : r.c.lk[id]?.t) === toughness(me)); };
const PT = ['Creature', 'Artifact', 'Enchantment', 'Land', 'Planeswalker', 'Battle'];
const shareType = (a: CardObject, b: CardObject) => PT.some((t) => isType(a, t) && isType(b, t));
const ctypes = (o: CardObject) => (isCreature(o) ? (o.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean) : []);
const shareCtype = (a: CardObject, b: CardObject) => (hasKw(a, 'changeling') && (hasKw(b, 'changeling') || ctypes(b).length > 0)) || (hasKw(b, 'changeling') && ctypes(a).length > 0) || ctypes(a).some((t) => ctypes(b).includes(t));
GROUP30.sharectype = (r, o, g) => ids(r, vOf(g, 'sharectype')).every((id) => { const y = anyObj(r, id); return !!y && shareCtype(y, o); });
GROUP30.difmv = (r, o, g) => !ids(r, vOf(g, 'difmv')).some((id) => { const y = anyObj(r, id); return !!y && cmcOf(y) === cmcOf(o); });
REL30.difctl = (_s, x, prev) => prev.every((y) => y.controller !== x.controller);
REL30.samectl = (_s, x, prev) => prev.every((y) => y.controller === x.controller);
REL30.sharetype = (_s, x, prev) => prev.every((y) => shareType(y.obj, x.obj));
REL30.nosubshare = (_s, x, prev) => prev.every((y) => !shareCtype(y.obj, x.obj));
SPELL30.trig = (_s, _p, it) => it.kind === 'trigger' && !it.castFree;
SPELL30.act = (_s, _p, it) => it.kind === 'ability' && !/il resto dell'effetto$/.test(it.text);
SPELL30.orab = (_s, _p, it) => it.kind === 'spell' || SPELL30.trig(_s, _p, it, undefined) || SPELL30.act(_s, _p, it, undefined);
SPELL30.ortrig = (_s, _p, it) => it.kind === 'spell' || SPELL30.trig(_s, _p, it, undefined);
SPELL30.oract = (_s, _p, it) => it.kind === 'spell' || SPELL30.act(_s, _p, it, undefined);
SPELL30.loyal = (s, _p, it) => it.kind === 'ability' && /^[+−-]?(?:\d+|X): |^\[/.test(it.text) && (findPerm(s, it.source.id)?.loyalty !== undefined || isType(it.source, 'Planeswalker'));
SPELL30.mvgy = (s, _p, it) => cmcOf(it.source) + (it.x ? it.x * (it.source.card.manaCost.match(/\{X\}/g)?.length ?? 0) : 0) <= s.players[it.controller].graveyard.length;
SPELL30.tgt = (_s, _p, it) => (it.targets?.length ?? 0) > 0;
SPELL30.one = (_s, _p, it) => it.targets?.length === 1;
SPELL30.oneCr = (s, _p, it) => it.targets?.length === 1 && it.targets[0].kind === 'perm' && !!findPerm(s, it.targets[0].id) && isCreature(findPerm(s, it.targets[0].id)!.obj);
SPELL30.oneP = (_s, _p, it) => it.targets?.length === 1 && it.targets[0].kind === 'player';
SPELL30.oneAny = (_s, _p, it) => it.targets?.length === 1 && it.targets[0].kind !== 'stack';
SPELL30.second = (s, _p, it) => { const c = log28(s).ev.filter((x) => x.e === 'cast'); return c[1]?.o === it.source.id; };
NUM30.army = (r) => Math.max(0, ...creaturesOf(r.state, r.player).filter((x) => /\bArmy\b/.test(`${x.obj.x11?.tl ?? ''} ${x.obj.card.typeLine}`)).map(power));
NUM30.strive = (r) => 1 + Number(r.source.x11?.kicks ?? 0);
NUM30.allctr = (r, n) => ids(r, n.v).reduce((a, id) => a + (findPerm(r.state, id) ? ctrCount(findPerm(r.state, id)!) : (r.c.n[`cs:${id}`] ?? r.c.lk[id]?.c ?? 0)), 0);
NUM30.maxof = (r, n) => Math.max(num(r, n.a), num(r, n.b));
NUM30.dmgme = (r) => log28(r.state).ev.filter((x) => x.e === 'dmg' && x.to === undefined && x.q === r.player).reduce((a, x) => a + (x.n ?? 0), 0);
NUM30.xn = (r, n) => num(r, n.a) * r.c.x;
COND30.combatMine = (r) => r.state.active === r.player && (r.state.step === 'attack' || r.state.step === 'block');
COND30.mainMine = (r) => r.state.active === r.player && (r.state.step === 'main1' || r.state.step === 'main2');
COND30.fromgy = (r) => bag(r.source).from21 === 'gy';
COND30.colorless3 = (r, c) => (String(bag(r.source).sc23 ?? '').match(/C/g)?.length ?? 0) >= (c.n ?? 3);
COND30.sharecol = (r, c) => { const x = anyObj(r, ids(r, c.v)[0] ?? -1); return !!x && creaturesOf(r.state, r.player).some((y) => colorsOf(y.obj).some((k) => colorsOf(x).includes(k))); };
COND30.humanTrue = () => true;
void askOpt10; void groupOf; void one; void pay; void removePermanent; void sacrifice; void snap; void zoneCards; void cond; void ctxOf; void addPlusCounters;

defineOp('assim', (r, s) => { for (const id of ids(r, s.v)) { const o = objOf(r, id); if (o) assimilateCard(r.state, r.player, o, r.source); } });
defineOp('transform', (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) transformPerm(r.state, x); } });
defineOp('night', (r) => { if (r.state.dayNight === 'night') return; r.state.dayNight = 'night'; log(r.state, 'Scende la notte.', r.player); syncDayNight(r.state); });
defineOp('radiate', (r, s) => {
  const it = itemOf(r, s.v), cur = it?.targets?.[0], need = it?.effects.filter(effectNeedsTarget) ?? [];
  if (!it || !cur || need.length !== 1) return;
  for (const t of legalTargets(r.state, it.controller, need[0], it.source).filter((y) => y.kind !== 'stack' && !(y.kind === cur.kind && y.id === cur.id)).slice(0, 40)) pushStack(r.state, { ...it, id: r.state.nextId++, controller: r.player, copy: true, castFree: true, targets: [t], text: `Copia di ${it.source.card.name}` });
  log(r.state, `${it.source.card.name} viene copiata per ogni altro bersaglio possibile.`, r.player);
});
/** Mette in gioco a faccia in giù (manifest) le carte di `v`. */
defineOp('manif', (r, s) => { for (const id of ids(r, s.v)) { const o = objOf(r, id); if (!o || findPerm(r.state, id)) continue; takeOut(r, o); o.faceDown = true; o.token = { power: 2, toughness: 2, colors: [], keywords: [] }; bag(o).manifest18 = true; enterBattlefield(r.state, o, r.player); } log(r.state, `${ids(r, s.v).length} carte manifestate.`, r.player); });
/** Cambia parole nel testo (Glamerdye, Artificial Evolution): `k` = color, land, type. */
const WORDS: Record<string, string[]> = { color: ['white', 'blue', 'black', 'red', 'green'], land: ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'] };
defineOp('hack', (r, s) => {
  const id = ids(r, s.v)[0], o = id === undefined ? undefined : objOf(r, id);
  if (!o) return;
  const txt = `${o.card.typeLine} ${o.card.faces?.[0]?.oracleText ?? o.card.oracleText}`;
  const from: string[] = [];
  for (const k of (s.k as string).split('|')) if (k === 'type') from.push(...[...new Set([...ctypes(o), ...r.state.battlefield.flatMap((x) => ctypes(x.obj))])].filter((w) => new RegExp(`\\b${w}s?\\b`).test(txt))); else from.push(...WORDS[k].filter((w) => new RegExp(`\\b(?:non)?${w}s?\\b`, 'i').test(txt)));
  if (!from.length) { log(r.state, `${o.card.name}: nessuna parola da cambiare.`, r.player); return; }
  first30(r, O('hack2', { ...s, from }));
  ask(r, r.player, 'hka', from, undefined, 1, 1, [0], 'quale parola cambi?');
});
defineOp('hack2', (r, s) => {
  const w = s.from[Math.max(0, r.c.n.hka ?? 0)] as string;
  const kind = WORDS.color.includes(w) ? 'color' : WORDS.land.includes(w) ? 'land' : 'type';
  const to = s.to ? [s.to] : kind === 'type' ? [...new Set(r.state.battlefield.flatMap((x) => ctypes(x.obj)))].filter((y) => y !== w && y !== 'Wall') : WORDS[kind].filter((y) => y !== w);
  if (!to.length) return;
  first30(r, O('hack3', { ...s, w, kind, tos: to }));
  ask(r, r.player, 'hkb', to, undefined, 1, 1, [0], `con cosa sostituisci "${w}"?`);
});
defineOp('hack3', (r, s) => {
  const id = ids(r, s.v)[0], o = id === undefined ? undefined : objOf(r, id), b = s.tos[Math.max(0, r.c.n.hkb ?? 0)] as string;
  if (!o || !b) return;
  const f = (t: string) => t.replace(new RegExp(`\\b(non-?)?${s.w}(s?)\\b`, s.kind === 'color' ? 'gi' : 'g'), (x, n: string | undefined, pl: string) => `${n ?? ''}${/^[A-Z]/.test(x) && s.kind === 'color' && !n ? b[0].toUpperCase() + b.slice(1) : b}${s.w === 'Plains' || b === 'Plains' ? '' : pl}`);
  const base = ownCard(o);
  // Un tipo di terra cambia solo i sottotipi; i nomi e i simboli di mana non si toccano mai.
  const tl = (t: string) => (s.kind === 'color' ? t : t.split(' — ').map((y, i) => (i ? f(y) : y)).join(' — '));
  const lines = (t: string) => t.split('\n').map((l) => l.replaceAll(base.name, '\u0001')).map(f).join('\n').replaceAll('\u0001', base.name);
  const card = { ...base, id: `${base.id}:hack:${s.w}>${b}`, typeLine: tl(base.typeLine), oracleText: lines(base.oracleText), ...(base.faces?.length && { faces: base.faces.map((y, i) => (i ? y : { ...y, typeLine: tl(y.typeLine ?? base.typeLine), oracleText: lines(y.oracleText ?? '') })) }) } as typeof base;
  log(r.state, `Nel testo di ${o.card.name} "${s.w}" diventa "${b}"${s.eot ? ' fino a fine turno' : ''}.`, r.player);
  const x = findPerm(r.state, o.id);
  if (x) { becomeCard(r.state, x, card, !!s.eot); refreshAttachments(r.state); return; }
  const it = r.state.stack.find((y) => y.kind === 'spell' && y.source === o);
  if (!it || !(isType(o, 'Instant') || isType(o, 'Sorcery'))) return;
  const eff = withX(scriptFor(card).spellEffects, it.x ?? 0);
  if (!scriptFor(card).unsupported.length && !scriptFor(card).modes && eff.filter(effectNeedsTarget).length === it.effects.filter(effectNeedsTarget).length) it.effects = eff;
});
/** Gli scudi "a tutte le creature tranne …" e simili: uno per ogni fonte del gruppo. */
defineOp('selfhand', (r) => { bag(r.source).hand30 = r.state.turn; });
/** Lanci ripetuti: Mana Clash, Game of Chaos, Fiery Gambit. */
defineOp('clashmana', (r, s) => {
  const o = pls(r, s.pv)[0];
  if (o === undefined) return;
  for (let i = 0; i < 100; i++) {
    const g = rng(r.state); const a = g.next() < 0.5, b = g.next() < 0.5; saveRng(r.state, g);
    log(r.state, `Monete: ${a ? 'testa' : 'croce'} e ${b ? 'testa' : 'croce'}.`, r.player);
    if (!a) dealDamage(r.state, r.source, { kind: 'player', id: r.player }, 1);
    if (!b) dealDamage(r.state, r.source, { kind: 'player', id: o }, 1);
    if (a && b) return;
  }
});
defineOp('chaos', (r, s) => {
  const o = pls(r, s.pv)[0];
  if (o === undefined || s.n > 2 ** 20) return;
  const g = rng(r.state); const w = g.next() < 0.5 || coin312(r.state, r.player); saveRng(r.state, g);
  note(r.state, { e: 'coin', p: r.player, f: w ? 'win' : 'lose' });
  const [a, b] = w ? [r.player, o] : [o, r.player];
  log(r.state, `${r.state.players[r.player].name} ${w ? 'vince' : 'perde'} il lancio.`, r.player);
  gainLife(r.state, a, s.n); loseLife(r.state, b, s.n);
  r.c.p.gc = [a];
  if (r.state.players[r.player].life <= 0 || r.state.players[o].life <= 0) return;
  first30(r, { op: 'may', by: 'gc', no: r.state.players[a].life <= s.n * 2 + 5, txt: `lanci ancora la moneta (posta ${s.n * 2})?`, t: [O('chaos', { pv: s.pv, n: s.n * 2 })] });
});
defineOp('gambit', (r) => {
  const g = rng(r.state); const w = g.next() < 0.5 || coin312(r.state, r.player); saveRng(r.state, g);
  note(r.state, { e: 'coin', p: r.player, f: w ? 'win' : 'lose' });
  r.c.n.gw = w ? (r.c.n.gw ?? 0) + 1 : 0;
  log(r.state, `${r.state.players[r.player].name} ${w ? `vince il lancio (${r.c.n.gw})` : 'perde il lancio: nessun effetto'}.`, r.player);
  if (!w || r.c.n.gw >= 3) return;
  first30(r, { op: 'may', no: r.c.n.gw >= 2, txt: `hai vinto ${r.c.n.gw} lanci: continui?`, t: [O('gambit')] });
});
/** Asta di punti vita per `v` (Illicit Auction, Mages' Contest). */
defineOp('bid', (r, s) => { r.c.n.bid = s.start; r.c.p.bidder = [r.player]; r.c.n.bidval = s.val === undefined ? 4 : Math.max(1, Math.ceil(num(r, s.val) * 1.2)); first30(r, O('bid2', { ps: pls(r, s.who), i: 1, pass: 0 })); });
defineOp('bid2', (r, s) => {
  const l = s.ps as PlayerId[];
  if (s.pass >= l.length - 1) return;
  const p = l[s.i % l.length], hi = r.c.n.bid;
  if (r.c.p.bidder[0] === p) return;
  const can = r.state.players[p].life > hi + 1;
  if (!can) { first30(r, O('bid2', { ps: l, i: s.i + 1, pass: s.pass + 1 })); return; }
  first30(r, O('bid3', { ps: l, i: s.i, pass: s.pass, p }));
  const want = hi < r.c.n.bidval && r.state.players[p].life > hi + 8;
  ask(r, p, 'bd', ['Passa', ...Array.from({ length: Math.min(20, r.state.players[p].life - hi - 1) }, (_, i) => `${hi + 1 + i} punti vita`)], undefined, 1, 1, [want ? 1 : 0], `asta: offerta più alta ${hi} (${r.state.players[r.c.p.bidder[0]].name}). Rilanci?`);
});
defineOp('bid3', (r, s) => { const k = r.c.n.bd ?? 0; if (k > 0) { r.c.n.bid += k; r.c.p.bidder = [s.p]; log(r.state, `${r.state.players[s.p].name} offre ${r.c.n.bid} punti vita.`, s.p); } first30(r, O('bid2', { ps: s.ps, i: s.i + 1, pass: k > 0 ? 0 : s.pass + 1 })); });
/** Un avversario a caso, o quello alla tua sinistra. */
defineOp('randopp', (r, s) => { const l = opponents(r.state, r.player); const g = rng(r.state); r.c.p[s.v] = l.length ? [l[Math.floor(g.next() * l.length)].id] : []; saveRng(r.state, g); });
defineOp('pt', (r, s) => { const pw = Math.max(0, num(r, s.p)), th = Math.max(0, num(r, s.t)); makeToken(r.state, r.player, s.name, pw, th, s.col); const x = r.state.battlefield[r.state.battlefield.length - 1]; r.c.o[s.v] = x ? [x.obj.id] : []; });
defineOp('auramove', (r, s) => {
  const a = perm(r, s.v);
  if (!a) return;
  const h = findPerm(r.state, a.attachedTo ?? -1);
  const e = scriptFor(a.obj.card).enchant;
  const l = r.state.battlefield.filter((x) => x !== h && x !== a && (e ? matchesFilter(x, e, a.controller) : true) && (!s.same || (h && ((isCreature(h.obj) && isCreature(x.obj)) || (isLand(h.obj) && isLand(x.obj))))));
  if (!l.length) return;
  first30(r, O('attach', { v: s.v, to: 'amv' }));
  const v = (x: Permanent) => (x.controller === r.player ? 100 : 0) + permValue0(x);
  l.sort((x, y) => v(y) - v(x));
  ask(r, r.player, 'amv', l.map((x) => `${nm(r.state, x.obj)} (${r.state.players[x.controller].name})`), l.map((x) => x.obj.id), 1, 1, [0], 'a quale permanente la assegni?');
});
/** Sceglie fra magie, permanenti non terra e carte nei cimiteri (Endless Detour). */
defineOp('pick3', (r, s) => {
  const sp = r.state.stack.filter((it) => it.kind === 'spell' && it.source !== r.source && !it.choice && !it.copy);
  const tg = targetable(r), xs = r.state.battlefield.filter((x) => !isLand(x.obj) && tg.has(x.obj.id)).sort((a, b) => Number(a.controller === r.player) - Number(b.controller === r.player) || permValue0(b) - permValue0(a));
  const gy = r.state.players.flatMap((q) => q.graveyard).filter((o) => o !== r.source);
  const l = [...xs.map((x) => ({ id: x.obj.id, t: `${nm(r.state, x.obj)} (${r.state.players[x.controller].name})` })), ...sp.map((it) => ({ id: it.source.id, t: `${it.source.card.name} (in pila)` })), ...gy.map((o) => ({ id: o.id, t: `${o.card.name} (cimitero di ${r.state.players[o.owner].name})` }))];
  r.c.o[s.v] = [];
  if (!l.length) return;
  const foe = sp.findIndex((it) => it.controller !== r.player);
  ask(r, r.player, s.v, l.map((y) => y.t), l.map((y) => y.id), 1, 1, [foe >= 0 ? xs.length + foe : 0], 'quale bersaglio?');
});
const blks = (state: GameState, f: (blk: number, atk: number) => boolean) => log28(state).ev.some((x) => x.e === 'blk' && x.o !== undefined && x.to !== undefined && f(x.o, x.to)) || state.blocks.some((b) => f(b.blocker, b.attacker));
/** Ha bloccato o è stata bloccata da `v` in questo turno. */
GROUP30.blkwith = (r, o, g) => ids(r, vOf(g, 'blkwith')).some((id) => blks(r.state, (b, a) => (b === o.id && a === id) || (a === o.id && b === id)));
GROUP30.blkby = (r, o, g) => ids(r, vOf(g, 'blkby')).some((id) => blks(r.state, (b, a) => a === o.id && b === id));
GROUP30.blocking = (r, o, g) => ids(r, vOf(g, 'blocking')).some((id) => r.state.blocks.some((b) => b.blocker === o.id && b.attacker === id));
GROUP30.isblocked = (r, o, g) => ids(r, vOf(g, 'isblocked')).some((id) => r.state.blocks.some((b) => b.attacker === o.id && b.blocker === id));
GROUP30.fought = (r, o, g) => { const sp = /fought:([^&]+)/.exec(g.x30 ?? '')?.[1] ?? ''; const ok = (id: number) => { const y = findPerm(r.state, id)?.obj ?? objOf(r, id); return !!y && castSpec16(y, sp); }; return blks(r.state, (b, a) => (b === o.id && ok(a)) || (a === o.id && ok(b))); };
GROUP30.ownctl = (r, o, _g, me) => o.owner === r.player || me?.controller === r.player;
GROUP30.vanilla = (_r, o) => !o.card.oracleText.replace(/ ?\([^)]*\)/g, '').trim();
GROUP30.minus = (_r, _o, _g, me) => (me?.counters ?? 0) < 0;
GROUP30.snowC = (_r, o) => /\bSnow\b/.test(o.card.typeLine) || /\bAdd [^.]*(?:\{C\}|one mana of any type)/.test(o.card.oracleText);
GROUP30.hurt = (r, o) => log28(r.state).ev.some((x) => x.e === 'dmg' && x.to === o.id);
GROUP30.exorcism = (_r, o) => /\bSpirit\b/.test(o.card.typeLine) || isType(o, 'Enchantment') || (isCreature(o) && /\bDisturb\b/.test(`${o.card.oracleText} ${o.card.faces?.map((f) => f.oracleText).join(' ')} ${o.front?.oracleText ?? ''}`));
GROUP30.cutshort = (r, o, _g, me) => (isCreature(o) && !!me?.tapped) || (isType(o, 'Planeswalker') && log28(r.state).ev.some((x) => x.e === 'activate' && x.o === o.id));
GROUP30.leftopp = (r, _o, _g, me) => { const n = r.state.players.length; for (let i = 1; i < n; i++) { const p = r.state.players[(r.player + i) % n]; if (!p.lost) return me?.controller === p.id; } return false; };
GROUP30.sharekind = (r, o, g) => ids(r, vOf(g, 'sharekind')).every((id) => { const y = findPerm(r.state, id)?.obj; return !!y && ['Artifact', 'Creature'].some((t) => isType(y, t) && isType(o, t)); });
REL30.shareac = (_s, x, prev) => prev.every((y) => ['Artifact', 'Creature'].some((t) => isType(y.obj, t) && isType(x.obj, t)));
COND30.wastok = (r, c) => ids(r, c.v).some((id) => !!r.c.lk[id]?.tok);
COND30.hitscmd = (r, c) => { const it = itemOf(r, c.v!); return !!it?.targets?.some((t) => t.kind === 'perm' && !!findPerm(r.state, t.id)?.obj.isCommander && findPerm(r.state, t.id)!.controller === r.player); };
COND30.isv = (r, c) => { const x = perm(r, c.v); return !!x && (c.s === 'att' ? r.state.attacks.some((a) => a.attacker === x.obj.id) : r.state.blocks.some((b) => b.blocker === x.obj.id)); };
COND30.common = (r, c) => { const x = perm(r, c.v); if (!x) return false; const n: Record<string, number> = {}; for (const y of r.state.battlefield) for (const k of colorsOf(y.obj)) n[k] = (n[k] ?? 0) + 1; const top = Math.max(0, ...Object.values(n)); return colorsOf(x.obj).some((k) => n[k] === top); };
COND30.leastpw = (r, c) => { const x = perm(r, c.v); return !!x && power(x) <= Math.min(...r.state.battlefield.filter((y) => isCreature(y.obj)).map(power)); };
COND30.samecol = (r, c) => { const [a, b] = ids(r, c.v).map((id) => findPerm(r.state, id)); return !!a && !!b && [...colorsOf(a.obj)].sort().join() === [...colorsOf(b.obj)].sort().join(); };
COND30.col = (r, c) => r.c.s[c.v!] === c.s;
NUM30.maxdmg = (r) => Math.max(0, ...log28(r.state).ev.filter((x) => x.e === 'dmg').map((x) => x.n ?? 0));
NUM30.anysize = (r, n) => ids(r, n.v).length + (r.c.p[n.v!] ?? []).length;
NUM30.discs = (r, n) => log28(r.state).ev.filter((x) => x.e === 'discard' && (r.c.p[n.pv!] ?? []).includes(x.p)).length;
NUM30.bluesym = (r, n) => ids(r, n.v).reduce((a, id) => a + ((anyObj(r, id)?.card.manaCost ?? '').match(/\{[^}]*U[^}]*\}/g)?.length ?? 0), 0);
defineOp('noreg', (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) bag(x).noRegen19 = r.state.turn; } });
defineOp('unsus', (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x?.x11?.susp21) { delete x.x11.susp21; log(r.state, `${nm(r.state, x.obj)} non è più sospettata.`, r.player); } } refreshAttachments(r.state); });
GROUP30.attd = (_r, _o, _g, me) => me?.attachedTo !== undefined;
GROUP30.toppw = (r, _o, _g, me) => !!me && power(me) >= Math.max(...r.state.battlefield.filter((y) => isCreature(y.obj)).map(power));
GROUP30.samename = (r, o) => o.card.name === r.source.card.name;
defineOp('retcr', (r, s) => { const it = itemOf(r, s.v), e = it?.effects.filter(effectNeedsTarget)[0], cur = it?.targets?.[0]; if (!it || !e || !cur) return; const l = legalTargets(r.state, it.controller, e, it.source).filter((t) => t.kind === 'perm' && t.id !== cur.id && isCreature(findPerm(r.state, t.id)!.obj)); if (!l.length) return; r.c.n['st:rt'] = it.id; first30(r, O('retcr2')); const v = (id: number) => { const x = findPerm(r.state, id)!; return (x.controller === r.player ? -50 : 0) + permValue0(x); }; l.sort((a, b) => v(b.id) - v(a.id)); ask(r, r.player, 'rtc', l.map((t) => nm(r.state, findPerm(r.state, t.id)!.obj)), l.map((t) => t.id), 1, 1, [0], 'quale creatura diventa il bersaglio?'); });
defineOp('retcr2', (r) => { const it = r.state.stack.find((x) => x.id === r.c.n['st:rt']), id = ids(r, 'rtc')[0]; if (it && id !== undefined) { it.targets = [{ kind: 'perm', id }]; log(r.state, `${it.source.card.name} ha un nuovo bersaglio.`, r.player); } });
GROUP30.unblk = (r, o) => r.state.attacks.some((a) => a.attacker === o.id) && !r.state.blocks.some((b) => b.attacker === o.id);
COND30.foretold = (r) => !!bag(r.source).fore30;
GROUP30.difname = (r, o, g) => !ids(r, vOf(g, 'difname')).some((id) => anyObj(r, id)?.card.name === o.card.name);
GROUP30.flashback = (_r, o) => !!scriptFor(o.card).flashback || /^Flashback\b/m.test(o.card.oracleText);
GROUP30.faceup = (_r, o) => !o.faceDown;
GROUP30.facedown = (_r, o) => !!o.faceDown;
GROUP30.morph = (_r, o) => !o.faceDown && /^(?:Morph|Megamorph)\b/m.test(o.card.oracleText);
GROUP30.spelladv = (_r, o) => isType(o, 'Instant') || isType(o, 'Sorcery') || /Adventure/.test(o.card.typeLine) || !!o.card.faces?.some((f) => /Adventure/.test(f.typeLine ?? ''));
GROUP30.ownp = (r, o, g) => (r.c.p[vOf(g, 'ownp') ?? ''] ?? []).includes(o.owner);
GROUP30.hasmate = (r, o) => r.state.players[o.owner].graveyard.some((y) => y !== o && isType(y, 'Creature') && shareCtype(y, o));
GROUP30.fighting = (r, o, g) => ids(r, vOf(g, 'fighting')).some((id) => r.state.blocks.some((b) => (b.blocker === o.id && b.attacker === id) || (b.attacker === o.id && b.blocker === id)));
GROUP30.hostof = (r, o, g) => ids(r, vOf(g, 'hostof')).some((id) => findPerm(r.state, id)?.attachedTo === o.id);
SPELL30.small2 = (_s, _p, it) => Number(it.source.card.power ?? 99) <= 2 || Number(it.source.card.toughness ?? 99) <= 2;
SPELL30.anyab = (_s, _p, it) => SPELL30.trig(_s, _p, it, undefined) || SPELL30.act(_s, _p, it, undefined);
NUM30.loyal = (r, n) => findPerm(r.state, ids(r, n.v)[0] ?? -1)?.loyalty ?? 0;
NUM30.minof = (r, n) => Math.min(num(r, n.a), num(r, n.b));
NUM30.over = (r, n) => Math.max(0, num(r, n.a) - num(r, n.b));
NUM30.absdiff = (r, n) => Math.abs(num(r, n.a) - num(r, n.b));
NUM30.all99 = () => 999;
