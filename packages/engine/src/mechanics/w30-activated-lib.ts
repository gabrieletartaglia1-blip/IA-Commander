/**
 * Ondata 30, gruppo activated: mattoni usati da più regole. Inneschi ritardati ("At the beginning of the next end
 * step", "When that token leaves the battlefield"), limiti ai bloccanti e alle abilità con una durata, ultime
 * informazioni note, segnalini sulle carte in esilio, lanciare pagando mentre un effetto si risolve.
 */
import type { Effect } from '../abilities.ts';
import {
  alivePlayers, askOpt10, bag, castFreeAsAbility, castSpec16, cmcOf, colorsOf, costOf, findPerm, hasSubtype, isLand, isType, legalTargets, log, nm, opponents, pay, permSpec18, power, pushStack, refreshAttachments, st11,
} from '../game.ts';
import { planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { become29, type Mod29, type Until29 } from './w29-activated-become.ts';
import { ask, ids, num, objOf, pls, step30, type Run, type Step } from './w29-spells-run.ts';
import { kinds30 } from './w30-activated-costs.ts';
import { ACT30, c9, defineEffect, effectDef } from './w30-reg-activated.ts';

// ---------------------------------------------------------------------------------------------
// Inneschi ritardati
// ---------------------------------------------------------------------------------------------

interface Ev30 { e: string; o?: number; p?: PlayerId; q?: PlayerId; to?: number; f?: string; n?: number }
interface Late {
  /** Che cosa si aspetta: un momento ('t:end'…) o un evento del registro del turno. */
  w: string; ids?: number[]; f?: string; notF?: string;
  /** Vale solo nel turno di questo giocatore / se l'evento è di questo giocatore. */
  my?: PlayerId; who?: PlayerId; notWho?: PlayerId; sp?: string; toP?: boolean; toId?: number;
  /** 'un' = quando ~ si STAPpa, lascia il campo o cambia controllore. */
  until?: 'turn' | 'next'; many?: boolean; mvPw?: boolean;
  t: number; step: string; src: CardObject; ctl: PlayerId; steps: Step[]; ctx: object; now?: boolean;
}
const list = (state: GameState) => (st11(state).late30 ??= []) as Late[];
export function late30(r: Run, l: Partial<Late> & { w: string }, steps: Step[]) {
  const { q: _q, tc: _a, tl: _b, ...ctx } = r.c as unknown as Record<string, unknown>;
  list(r.state).push({ t: r.state.turn, step: r.state.step, src: r.source, ctl: r.player, steps, ctx: structuredClone(ctx), ...l } as Late);
}
function fire(state: GameState, l: Late, ev: Ev30) {
  const ctx = structuredClone(l.ctx) as { o: Record<string, number[]>; p: Record<string, number[]>; n: Record<string, number> };
  if (ev.o !== undefined) ctx.o.evo = [ev.o];
  if (ev.to !== undefined) ctx.o.evto = [ev.to];
  ctx.p.evp = ev.q !== undefined ? [ev.q] : ev.p !== undefined ? [ev.p] : [];
  ctx.n.evn = ev.n ?? 0;
  if (l.now) { run30(state, l.ctl, l.src, l.steps, ctx); return; }
  pushStack(state, { id: state.nextId++, kind: 'trigger', source: l.src, controller: l.ctl, effects: [c9('late30', { s: JSON.stringify({ ctx, steps: l.steps }) } as never)], text: `${l.src.card.name}: l'effetto rimandato.` });
}
/** Esegue passi con un contesto salvato. */
export function run30(state: GameState, player: PlayerId, source: CardObject, steps: Step[], ctx: object) {
  bag(source).pg29 = structuredClone({ ...ctx, q: [] }) as never;
  effectDef('pg29')!.resolve({ state, player, source, target: undefined, item: undefined, e: c9('pg29', { s: JSON.stringify(steps), m: 1, n: Number((ctx as { x?: number }).x ?? 0) } as never) as never });
}
defineEffect({ id: 'late30', resolve: ({ state, player, source, e }) => { const d = JSON.parse(String(e.s)) as { ctx: object; steps: Step[] }; run30(state, player, source, d.steps, d.ctx); return true; } });
let BUSY = false;
ACT30.event = (state, ev) => {
  const all = st11(state).late30 as Late[] | undefined;
  if (!all?.length || BUSY) return;
  if (ev.e === 't:sba') {
    for (const l of all.filter((y) => y.w === 'un')) { const x = findPerm(state, l.ids![0]); if (x?.tapped && x.controller === l.ctl) continue; list(state).splice(list(state).indexOf(l), 1); fire(state, l, {} as Ev30); }
    return;
  }
  if (ev.e === 't:cleanup') st11(state).late30 = all.filter((l) => l.until !== 'turn');
  if (ev.e === 't:upkeep') st11(state).late30 = list(state).filter((l) => !(l.until === 'next' && l.ctl === state.active && l.t !== state.turn));
  for (const l of [...list(state)]) {
    if (l.w !== ev.e || !list(state).includes(l)) continue;
    if (l.ids && !(ev.o !== undefined && l.ids.includes(ev.o))) continue;
    if (l.f && ev.f !== l.f) continue;
    if (l.notF && ev.f === l.notF) continue;
    if (l.my !== undefined && state.active !== l.my) continue;
    if (l.who !== undefined && ev.p !== l.who) continue;
    if (l.toP && ev.to !== undefined) continue;
    if (l.notWho !== undefined && ev.q === l.notWho) continue;
    if (l.toId !== undefined && ev.to !== l.toId) continue;
    if (l.sp) { const x = ev.o !== undefined ? findPerm(state, ev.o)?.obj ?? state.stack.find((i) => i.source.id === ev.o)?.source : undefined; if (!x || !castSpec16(x, l.sp)) continue; }
    if (l.mvPw) { const o = state.stack.find((i) => i.source.id === ev.o)?.source, x = findPerm(state, l.src.id); if (!o || !x || cmcOf(o) > power(x)) continue; }
    // Nato nello stesso passo: aspetta il prossimo.
    if (ev.e.startsWith('t:') && l.t === state.turn && l.step === state.step && ev.e !== 't:eoc') continue;
    if (!l.many) list(state).splice(list(state).indexOf(l), 1);
    fire(state, l, ev);
  }
};
/** `{k:'late', w, v?, steps, …}`: v = gli oggetti da guardare. */
step30('late', (r, s) => {
  const o = s.v ? [...ids(r, s.v)] : undefined;
  if (s.v && !o!.length) return;
  late30(r, { w: s.w, ...(o && { ids: o }), ...(s.f && { f: s.f }), ...(s.notF && { notF: s.notF }), ...(s.my && { my: r.player }), ...(s.who && { who: r.player }), ...(s.foe && { notWho: r.player }), ...(s.sp && { sp: s.sp }), ...(s.toP && { toP: true }), ...(s.until && { until: s.until }), ...(s.many && { many: true }), ...(s.now && { now: true }), ...(s.mvPw && { mvPw: true }) }, s.steps);
});

// ---------------------------------------------------------------------------------------------
// Ultime informazioni note
// ---------------------------------------------------------------------------------------------

interface Lk { t: number; ks: Record<string, number>; att: number[]; obj: CardObject; ctl: PlayerId }
ACT30.leave = (state, perm) => {
  const m = (st11(state).lk30 ??= {}) as Record<number, Lk>;
  for (const k of Object.keys(m)) if (m[Number(k)].t < state.turn - 1) delete m[Number(k)];
  m[perm.obj.id] = { t: state.turn, ks: kinds30(perm), att: state.battlefield.filter((y) => y.attachedTo === perm.obj.id).map((y) => y.obj.id), obj: { ...perm.obj, x11: undefined }, ctl: perm.controller };
};
export const lk30 = (state: GameState, id: number): Lk | undefined => (st11(state).lk30 as Record<number, Lk> | undefined)?.[id];

// ---------------------------------------------------------------------------------------------
// Bloccanti e abilità vietate per un po'
// ---------------------------------------------------------------------------------------------

/** `sp`: solo questi possono bloccare; `no`: questi non possono; `ctl`: le creature di questo giocatore non possono; `col`: di questo colore; `by`: solo questa creatura non può. */
interface Nb { id: number; until: 'turn' | 'next'; own: PlayerId; t: number; sp?: string; no?: string; ctl?: PlayerId; col?: string; by?: number; all?: boolean }
const live = (state: GameState, x: { until: string; own: PlayerId; t: number }) => (x.until === 'turn' ? x.t === state.turn : !(state.active === x.own && state.turn > x.t));
ACT30.noBlock = (state, blocker, attacker) => ((st11(state).nb30 ?? []) as Nb[]).some((n) => n.id === attacker.obj.id && live(state, n) && (n.all || (n.sp !== undefined && !permSpec18(blocker, n.sp)) || (n.no !== undefined && permSpec18(blocker, n.no)) || (n.ctl !== undefined && blocker.controller === n.ctl) || (n.col !== undefined && (colorsOf(blocker.obj) as string[]).includes(n.col)) || (n.by !== undefined && blocker.obj.id === n.by)));
step30('nb', (r, s) => {
  const l = (st11(r.state).nb30 = ((st11(r.state).nb30 ?? []) as Nb[]).filter((n) => live(r.state, n))) as Nb[];
  for (const id of ids(r, s.v)) l.push({ id, until: s.until ?? 'turn', own: r.player, t: r.state.turn, ...(s.sp !== undefined && { sp: s.sp }), ...(s.no && { no: s.no }), ...(s.pv && { ctl: pls(r, s.pv)[0] }), ...(s.col && { col: r.c.s[s.col] }), ...(s.by && { by: ids(r, s.by)[0] }), ...(s.all && { all: true }) });
  log(r.state, `${ids(r, s.v).map((id) => findPerm(r.state, id)?.obj.card.name).filter(Boolean).join(', ')}: bloccarla è più difficile.`, r.player);
});
interface Na { id: number; until: 'turn' | 'next' | 'tapped' | 'src' | 'perm'; own: PlayerId; t: number; src: number }
ACT30.noAct = (state, perm) => ((st11(state).na30 ?? []) as Na[]).some((n) => n.id === perm.obj.id && (n.until === 'perm' ? true : n.until === 'tapped' ? perm.tapped : n.until === 'src' ? !!findPerm(state, n.src)?.tapped : live(state, n)));
step30('na', (r, s) => { const l = (st11(r.state).na30 ??= []) as Na[]; for (const id of ids(r, s.v)) { l.push({ id, until: s.until, own: r.player, t: r.state.turn, src: r.source.id }); const x = findPerm(r.state, id); if (x) log(r.state, `Le abilità attivate di ${nm(r.state, x.obj)} non si possono attivare.`, r.player); } });

// ---------------------------------------------------------------------------------------------
// Cambiare un permanente (become29) dentro un programma
// ---------------------------------------------------------------------------------------------

export const mod30 = (v: string, mod: Mod29, until: Until29 = 'eot'): Step => ({ op: 'x30', k: 'mod', v, mod, until });
step30('mod', (r, s) => {
  for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) { const m = structuredClone(s.mod) as Mod29; if (s.pn !== undefined) m.p = m.t = Math.max(0, num(r, s.pn)); become29(r.state, x, m, s.until as Until29, r.player, r.source.id); log(r.state, `${nm(r.state, x.obj)} cambia.`, r.player); } else if (s.mod.cols !== undefined) { const it = r.state.stack.find((y) => y.source.id === id || y.id === id); if (it) { bag(it.source).col20 = s.mod.cols; log(r.state, `${it.source.card.name} cambia colore.`, r.player); } } }
  refreshAttachments(r.state);
});
/** "If it would leave the battlefield, exile it instead of putting it anywhere else." */
step30('exlv', (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) bag(x).exLv30 = true; } });

// ---------------------------------------------------------------------------------------------
// Segnalini sulle carte in esilio
// ---------------------------------------------------------------------------------------------

export const xctr30 = (o: CardObject, k: string): number => Number((o.x11?.xc30 as Record<string, number> | undefined)?.[k] ?? 0);
step30('xctr', (r, s) => { for (const id of ids(r, s.v)) { const o = objOf(r, id); if (o && !findPerm(r.state, id)) { const c = (bag(o).xc30 ??= {}) as Record<string, number>; c[s.c] = (c[s.c] ?? 0) + (s.n ?? 1); } } });
/** Le carte in esilio con quel segnalino (`mine`: tue). */
step30('xsel', (r, s) => { r.c.o[s.v] = r.state.players.filter((q) => !s.mine || q.id === r.player).flatMap((q) => q.exile).filter((o) => xctr30(o, s.c) > 0 && (!s.sp || castSpec16(o, s.sp))).map((o) => o.id); });

// ---------------------------------------------------------------------------------------------
// Lanciare pagando il costo mentre l'effetto si risolve
// ---------------------------------------------------------------------------------------------

const payFor = (r: Run, o: CardObject, less = 0) => { const c = costOf(r.state, o); return planPayment(r.state, r.player, { ...c, generic: Math.max(0, c.generic - less) }); };
/** "You may cast that card": `o.cast` = quella lanciata, `o[left]` = le altre. */
step30('paycast', (r, s) => {
  const cs = ids(r, s.v).map((id) => objOf(r, id)).filter((o): o is CardObject => !!o && !isLand(o) && !(isType(o, 'Aura') && !isType(o, 'Instant')) && !!payFor(r, o));
  r.c.o.cast = [];
  if (s.left) r.c.o[s.left] = [...ids(r, s.v)];
  if (!cs.length) return;
  r.c.q.unshift({ op: 'if', c: { k: 'some', v: 'pc30' }, t: [{ op: 'x30', k: 'paygo30', left: s.left }] } as Step);
  ask30(r, 'pc30', cs, 0, 1, [0], 'la lanci pagandone il costo?');
});
step30('paygo30', (r, s) => {
  const o = objOf(r, ids(r, 'pc30')[0] ?? -1);
  const pl = o && payFor(r, o);
  if (!o || !pl) return;
  const q = r.state.players.find((p) => [p.library, p.hand, p.graveyard, p.exile].some((z) => z.includes(o)));
  const z = q && [q.library, q.hand, q.graveyard, q.exile].find((y) => y.includes(o));
  if (!z) return;
  const i = z.indexOf(o);
  pay(r.state, r.player, pl);
  z.splice(i, 1);
  castFreeAsAbility(r.state, r.player, o, `${r.source.card.name} (pagata)`);
  r.c.o.cast = [o.id];
  if (s.left) r.c.o[s.left] = ids(r, s.left).filter((id: number) => id !== o.id);
});
/** "Any target" scelto quando l'effetto si risolve: un permanente o un giocatore. */
step30('anyt', (r, s) => {
  const ps = (s.pl === 'opponent' ? opponents(r.state, r.player) : alivePlayers(r.state)).map((q) => q.id);
  const xs = legalTargets(r.state, r.player, { kind: 'damage', n: 1, target: 'any' } as Effect, r.source).flatMap((t) => (t.kind === 'perm' ? [findPerm(r.state, t.id)!] : [])).filter((x) => x && permSpec18(x, s.f));
  const foe = [...ps].filter((p) => p !== r.player).sort((a, b) => r.state.players[a].life - r.state.players[b].life);
  const all = [...foe.map((p) => ({ p })), ...xs.sort((a, b) => Number(a.controller === r.player) - Number(b.controller === r.player)).map((x) => ({ x })), ...ps.filter((p) => p === r.player).map((p) => ({ p }))] as { p?: PlayerId; x?: Permanent }[];
  r.c.o[s.v] = []; r.c.p[s.v] = [];
  if (!all.length) return;
  r.c.q.unshift({ op: 'x30', k: 'anyt2', v: s.v, l: all.map((y) => (y.x ? { x: y.x.obj.id } : { p: y.p })) } as Step);
  ask(r, r.player, 'anyt', all.map((y) => (y.x ? `${nm(r.state, y.x.obj)} (${r.state.players[y.x.controller].name})` : r.state.players[y.p!].name)), undefined, 1, 1, [0], 'scegli il bersaglio.');
});
step30('anyt2', (r, s) => { const y = s.l[r.c.n.anyt ?? 0]; r.c.o[s.v] = y?.x !== undefined ? [y.x] : []; r.c.p[s.v] = y?.p !== undefined ? [y.p] : []; });
/** Una scelta tra carte: finisce in `o[v]`. */
export function ask30(r: Run, v: string, cs: CardObject[], min: number, max: number, ai: number[], text: string, by: PlayerId = r.player) {
  r.c.o[v] = [];
  if (!cs.length || max < 1) return;
  if (r.state.players[by].isHuman) { r.c.s.ask = v; bag(r.source).pg29 = r.c as never; askOpt10(r.state, by, r.source, { why: 'pg29', options: cs.map((o) => o.card.name), min: Math.min(min, cs.length), max: Math.min(max, cs.length), ai, ids: cs.map((o) => o.id) }, text); return; }
  r.c.o[v] = ai.slice(0, max).map((i) => cs[i]?.id).filter((x) => x !== undefined);
}
export { hasSubtype };
export type { Effect, Permanent };
