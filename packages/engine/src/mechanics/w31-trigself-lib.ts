/**
 * Ondata 31, inneschi su sé stesse: gli attrezzi in più rispetto a `w30-trigother-lib.ts` (`K`, `S`, `R`, `T`).
 *
 * - `D('nome', …passi)` + `push(c, 'nome', …)`: un innesco riflesso ("When you do, …") scritto a passi, con i suoi bersagli;
 * - `W('nome', prova, …passi)` + `watch(c, 'nome', …)`: un innesco rimandato che ascolta gli eventi del turno ("Whenever that
 *   creature deals damage this turn"); `now(…)`: lo stesso, ma senza passare dalla pila (sostituzioni, pulizie);
 * - `modWhile`: un cambiamento che dura finché la fonte resta sul campo, resta attaccata o resta tua;
 * - `EMB` + `emb(c, …)`: una regola a tempo scritta come sulla carta; `TOK` + `c.tokCard`: pedine con abilità;
 * - `playIf`: carte esiliate giocabili con una condizione, un sovrapprezzo, una sola fra tante;
 * - `phaseAway`: fuori fase finché la fonte resta sul campo; `askAtk` / `goAtk`: riscegliere chi è attaccato.
 */
import { type Effect, cond18, effectNeedsTarget, with30, withX } from '../abilities.ts';
import { bag, castSpec16, cmcOf, isCreature, enterBattlefield, findPerm, fireTriggers, flipObj, gate9Open, isType, legalTargets, log, nm, pay, pushStack, refreshAttachments, resolveEffects, resolving31, st11 } from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { phaseOut } from './blink.ts';
import type { PlayOpts } from './impulse.ts';
import { exileToPlay } from './impulse.ts';
import { type Ev, LISTEN30, log28, notePerm } from './turn-log.ts';
import { type Mod29, become29 } from './w29-activated-become.ts';
import { TSELF31 } from './w31-trigself-hook.ts';
import { exiledBy29 } from './w29-triggers-lib.ts';
import { c9, defineEffect, defineFirst29, defineFirstLine, definePre29 } from './w31-reg-trigself.ts';
import { type Ctx, Ctx as Contesto, type Fn, type Part, S, corpoS, eff30, fraseS, onda31, rigaK } from './w30-trigother-lib.ts';

// Le carte scritte con `K` e `S` valgono anche nella lettura del solo gruppo trigself, prima di ogni altra regola.
onda31();
defineFirstLine((s, l) => rigaK(s, l));
definePre29((t) => fraseS(t));
defineFirst29((s) => corpoS(s));

// ————— Inneschi riflessi e rimandati —————

defineEffect({ id: 'dati31', resolve: ({ state, e }) => { st11(state).d31 = JSON.parse(String(e.s)); return true; } });
const CATALOG = new Set<string>();
/** Il corpo di un innesco riflesso o rimandato; i dati passati a `push`/`watch` si leggono da `c.v`. */
export function D(name: string, ...parts: Part[]): void {
  if (CATALOG.has(name)) throw new Error(`Innesco già definito: ${name}`);
  CATALOG.add(name);
  S(`W31 ${name}.`, (c) => { Object.assign(c.v, st11(c.s).d31 ?? {}); delete st11(c.s).d31; }, ...parts);
}
export const names31 = (): string[] => [...CATALOG];
export const body31 = (name: string): Effect[] => { const e = eff30(`W31 ${name}.`); if (!e) throw new Error(`Innesco non capito: ${name}`); return structuredClone(e); };
export interface PushOpts { sub?: number; sp?: PlayerId; amount?: number; p?: PlayerId; src?: CardObject; v?: Record<string, unknown> }
export function pushTo(state: GameState, me: PlayerId, src: CardObject, name: string, o: PushOpts = {}): void {
  if (state.players[o.p ?? me].lost) return;
  pushStack(state, {
    id: state.nextId++, kind: 'trigger', source: o.src ?? src, controller: o.p ?? me, effects: [c9('dati31', { s: JSON.stringify(o.v ?? {}) }), ...body31(name)], text: `${src.card.name}: innesco`,
    ...(o.sub !== undefined && { subject: o.sub }), ...(o.sp !== undefined && { subjectPlayer: o.sp }), ...(o.amount !== undefined && { amount: o.amount }),
  });
}
/** "When you do, …": un innesco nuovo in pila, che sceglie i suoi bersagli. */
export const push = (c: Ctx, name: string, o: PushOpts = {}): void => pushTo(c.s, c.me, c.src, name, { sub: c.item.subject, sp: c.item.subjectPlayer, amount: c.item.amount, ...o });

interface Watch { n: string; until: 'turn' | 'ever' | 'mine' | 'combat'; t: number; me: PlayerId; src: CardObject; once?: boolean; d: Record<string, any>; done?: boolean }
export interface WCtx { s: GameState; ev: Ev; me: PlayerId; src: CardObject; d: Record<string, any>; is(sp: string): boolean; x: Permanent | undefined }
type Test = (h: WCtx) => boolean;
const TESTS = new Map<string, { ok: Test; now?: Fn }>();
/** Un innesco rimandato: `ok` guarda l'evento, poi il corpo va in pila (soggetto = l'oggetto dell'evento). */
export function W(name: string, ok: Test, ...parts: Part[]): void { TESTS.set(name, { ok }); D(name, ...parts); }
/** Come `W`, ma la funzione si esegue subito, senza pila. */
export function now(name: string, ok: Test, fn: Fn): void { TESTS.set(name, { ok, now: fn }); }
export function watch(c: Ctx, name: string, o: { until?: Watch['until']; once?: boolean; d?: Record<string, any> } = {}): void {
  ((st11(c.s).w31 ??= []) as Watch[]).push({ n: name, until: o.until ?? 'turn', t: c.s.turn, me: c.me, src: c.src, ...(o.once !== false && { once: true }), d: o.d ?? {} });
}
/** Sta già ascoltando? */
export const watching = (s: GameState, name: string, src: number): boolean => ((st11(s).w31 ?? []) as Watch[]).some((w) => w.n === name && w.src.id === src);
const alive = (s: GameState, w: Watch) => !w.done && !s.players[w.me].lost && (w.until === 'ever' || w.t === s.turn || (w.until === 'mine' && !(s.active === w.me && s.turn > w.t))) && !(w.until === 'combat' && !s.attacks.length);
LISTEN30.push((state, ev) => {
  const l = st11(state).w31 as Watch[] | undefined;
  if (!l?.length) return;
  const x = ev.o === undefined ? undefined : findPerm(state, ev.o);
  for (const w of [...l]) {
    const r = TESTS.get(w.n);
    if (!r || !alive(state, w)) continue;
    const o = (ev.e === 'cast' ? state.stack.find((i) => i.source.id === ev.o)?.source : undefined) ?? x?.obj ?? (ev.c ? ({ id: ev.o ?? -1, card: ev.c, owner: ev.ow ?? ev.p, isCommander: !!ev.cmd } as CardObject) : undefined);
    if (!r.ok({ s: state, ev, me: w.me, src: w.src, d: w.d, x, is: (sp) => !!o && castSpec16(o, sp) })) continue;
    if (w.once) w.done = true;
    if (r.now) r.now(ctxOf(state, w.me, w.src, { subject: ev.o, subjectPlayer: ev.q ?? ev.p, amount: ev.n }, w.d));
    else pushTo(state, w.me, w.src, w.n, { sub: ev.o, sp: ev.q ?? ev.p, amount: ev.n, v: w.d });
  }
  st11(state).w31 = (st11(state).w31 as Watch[]).filter((w) => alive(state, w));
});
/** Un contesto fuori dalla pila, per le funzioni che non chiedono nulla. */
export function ctxOf(state: GameState, me: PlayerId, src: CardObject, it: Partial<StackItem> = {}, v: Record<string, any> = {}): Ctx {
  return new Contesto(state, me, src, { id: -1, kind: 'trigger', source: src, controller: me, effects: [], text: '', ...it }, { k: 'w31', v, a: {} }, undefined);
}

// ————— Cambiamenti che durano finché… —————

/** 'src31': finché la fonte resta sul campo; 'att31': finché la fonte resta attaccata; 'ctl31': finché la controlli; 'eoc': fine combattimento. */
export function modWhile(c: Ctx, x: Permanent | undefined, m: Mod29, how: 'src31' | 'att31' | 'ctl31' | 'eoc' | `ctr:${string}` = 'src31'): void {
  if (!x || (/31$/.test(how) && !c.self)) return;
  become29(c.s, x, m, how as never, c.me, c.src.id);
  refreshAttachments(c.s);
}
/** Vale ancora un cambiamento con una durata di questa ondata? (w29-activated-become.ts) */
TSELF31.alive = (state, e) => { const s = findPerm(state, e.src); return e.until === 'src31' ? !!s : e.until === 'att31' ? s?.attachedTo === e.id : s?.controller === e.by; };

// ————— Regole a tempo e pedine —————

export const TESTI: string[] = [];
export const EMB = (t: string): string => (TESTI.push(t), t);
/** Una regola a tempo: fino a fine turno, fino alla fine del tuo prossimo turno, fino al tuo prossimo turno, per sempre. */
export function emb(c: Ctx, text: string, dur: 'eot' | 'next' | 'until' | 'game' = 'eot', p = c.me): void {
  if (!TESTI.includes(text)) throw new Error(`Regola non dichiarata: ${text}`);
  resolveEffects(c.s, p, c.src, [{ kind: 'emblem', text, who: 'you', ...(dur === 'eot' ? { eot23: true } : dur === 'next' ? { nt24: true } : dur === 'until' ? { unt30: true } : {}) } as Effect], [], c.item);
}
export interface Tok { name: string; type: string; text?: string; p?: number; t?: number; colors?: string }
export const TOKS: Tok[] = [];
export const TOK = (d: Tok): Tok => (TOKS.push(d), d);
/** Parole chiave prese con `mod.txt`: i testi si controllano nei test. */
export const TXT = (t: string): string => (TESTI.push(t), t);

// ————— Carte esiliate giocabili —————

type IfFn = (state: GameState, p: PlayerId, src: number | undefined, o: CardObject | undefined) => boolean;
const IFS = new Map<string, IfFn>();
export const IF = (name: string, f: IfFn): string => (IFS.set(name, f), name);
export interface Play31 extends PlayOpts { p?: PlayerId; /** Solo quando… */ when?: string; /** Una sola di queste. */ one?: boolean; /** Finché controlli la fonte. */ ctl?: boolean; /** Costa {N} in più. */ tax?: number; /** Si paga in punti vita. */ life?: boolean; /** Se la si lancia così, dopo va in esilio. */ ex?: boolean }
export function playIf(c: Ctx, cs: CardObject[], o: Play31): void {
  const { p = c.me, when, one, ctl, tax, life, ex: _ex, ...x } = o;
  const n0 = (c.s.impulse10 ?? []).length;
  exileToPlay(c.s, p, cs, { ...x, ...(life && { free: true }), ...(x.until === 'exiled' && { src: c.src.id }) });
  for (const e of (c.s.impulse10 ?? []).slice(n0) as Record<string, unknown>[]) {
    if (when) e.if31 = when;
    if (one) e.one30 = cs.map((y) => y.id);
    if (ctl) e.ctl30 = [c.src.id, p];
    if (life) e.life30 = true;
  }
  if (tax) for (const y of cs) bag(y).tax31 = tax;
}
TSELF31.playable = (state, x0) => { const x = x0 as { if31?: string; player: PlayerId; src23?: number; obj: number }; return !x.if31 || !!IFS.get(x.if31)?.(state, x.player, x.src23, state.players.flatMap((q) => q.exile).find((o) => o.id === x.obj)); };
TSELF31.cost = (state, o, cost) => {
  if (!state.players[o.owner].exile.includes(o)) return;
  cost.generic = Math.max(0, cost.generic + Number(o.x11?.tax31 ?? 0));
  const aff = o.x11?.aff31 as { t: number; p: PlayerId } | undefined;
  if (aff?.t === state.turn) cost.generic = Math.max(0, cost.generic - state.battlefield.filter((x) => x.controller === aff.p && isType(x.obj, 'Artifact')).length);
};

// ————— Fuori fase —————

/** Fuori fase finché la fonte di `c` resta sul campo (o, senza `src`, come sempre). */
export function phaseAway(c: Ctx, xs: Permanent[], tap = false): void {
  if (!c.self) return;
  for (const x of xs) {
    if (!c.s.battlefield.includes(x)) continue;
    const n0 = (c.s.phased ?? []).length;
    if (tap) x.tapped = true;
    phaseOut(c.s, x);
    for (const y of (c.s.phased ?? []).slice(n0)) bag(y).ph31 = c.src.id;
    log(c.s, `${nm(c.s, x.obj)} va fuori fase.`, x.controller);
  }
  now31(c, 'rientro31', { src: c.src.id });
}
const now31 = (c: Ctx, name: string, d: Record<string, any>) => { if (!watching(c.s, name, c.src.id)) watch(c, name, { until: 'ever', d }); };
now('rientro31', (h) => h.ev.e === 'leave' && h.ev.o === h.d.src, (c) => phaseIn(c.s, (x) => x.x11?.ph31 === c.v.src));
export function phaseIn(s: GameState, ok: (x: Permanent) => boolean): void {
  for (const x of (s.phased ?? []).filter(ok)) {
    s.phased = s.phased!.filter((y) => y !== x);
    if (x.x11) { delete x.x11.ph31; delete x.x11.ruota32; }
    s.battlefield.push(x);
    log(s, `${nm(s, x.obj)} torna in fase.`, x.controller);
    fireTriggers(s, 'phaseIn23' as never, [x]);
    notePerm(s, 'rientro31', x);
  }
  refreshAttachments(s);
}
/** Resta fuori fase: chi lo ha mandato via è ancora sul campo, o niente può tornare in fase. */
TSELF31.stay = (state, x) => (x.x11?.ph31 !== undefined && !!findPerm(state, x.x11.ph31 as number)) || state.battlefield.some((y) => !!y.obj.card.oracleText && /^Permanents can't phase in\.?$/m.test(y.obj.card.oracleText));

// ————— Combattimento —————

/** Tutti gli attacchi possibili di `x`: gli altri giocatori e i loro planeswalker. */
export function askAtk(c: Ctx, tag: string, x: Permanent, o: { may?: boolean; p?: PlayerId } = {}): void {
  const cur = c.attacks(x);
  const mine = x.controller === c.me;
  const l: { d: PlayerId; w?: number; t: string }[] = [];
  for (const p of c.all) if (p !== x.controller) { l.push({ d: p, t: c.name(p) }); for (const w of c.perms('planeswalker', p)) l.push({ d: p, w: w.obj.id, t: `${nm(c.s, w.obj)} (${c.name(p)})` }); }
  c.v[`>${tag}`] = l;
  // L'IA manda i suoi contro il più debole, e gli altri lontano da sé.
  const v = (y: (typeof l)[number]) => (y.d === c.me ? -1000 : 0) - (y.w === undefined ? 0 : 5) - (mine ? 1 : 0) * c.pl(y.d).life;
  const best = l.map((_, i) => i).sort((a, b) => v(l[b]) - v(l[a]))[0] ?? 0;
  const keep = l.findIndex((y) => y.d === cur?.defender && y.w === cur?.planeswalker);
  const ai = !mine && cur && cur.defender !== c.me && keep >= 0 ? keep : best;
  c.opt(tag, l.map((y) => y.t), { p: o.p, ai, txt: `chi attacca ${nm(c.s, x.obj)}?` });
}
export function goAtk(c: Ctx, tag: string, x: Permanent | undefined): void {
  const y = (c.v[`>${tag}`] as { d: PlayerId; w?: number; t: string }[] | undefined)?.[c.i(tag)];
  const a = x && c.attacks(x);
  if (!y || !a) return;
  a.defender = y.d;
  if (y.w === undefined) delete a.planeswalker; else a.planeswalker = y.w;
  log(c.s, `${nm(c.s, x!.obj)} ora attacca ${y.t}.`, c.me);
}
/** È la sottofase di dichiarazione delle creature attaccanti (dopo gli attacchi, prima dei blocchi). */
export const declaring = (c: Ctx): boolean => c.s.attacks.length > 0 && !c.s.blocks.length && c.s.step !== 'main2' && c.s.combatWindow?.stage !== 'blockers';
/** Toglie una creatura dal combattimento. */
export function outOfCombat(c: Ctx, x: Permanent | undefined): void { if (!x) return; c.s.attacks = c.s.attacks.filter((a) => a.attacker !== x.obj.id); c.s.blocks = c.s.blocks.filter((b) => b.blocker !== x.obj.id && b.attacker !== x.obj.id); }
/** Attacca senza TAPpare di nuovo né chiedere: contro `def` (giocatore), sotto il controllo di `c.me`. */
export const blockersOf = (c: Ctx, id: number): Permanent[] => c.s.blocks.filter((b) => b.attacker === id).map((b) => findPerm(c.s, b.blocker)).filter((x): x is Permanent => !!x);
export const blockedBy = (c: Ctx, id: number): Permanent[] => c.s.blocks.filter((b) => b.blocker === id).map((b) => findPerm(c.s, b.attacker)).filter((x): x is Permanent => !!x);

// ————— Varie —————

/** Diventa un'Aura (o la carta che è già) attaccata a `h`: per chi entra come incantesimo e si attacca dopo. */
export function attachTo(c: Ctx, a: Permanent | undefined, h: Permanent | undefined): void {
  if (!a || !h || a === h) return;
  a.attachedTo = h.obj.id;
  refreshAttachments(c.s);
  if (c.s.battlefield.includes(a)) { fireTriggers(c.s, 'attached' as never, [a]); log(c.s, `${nm(c.s, a.obj)} è assegnata a ${nm(c.s, h.obj)}.`, c.me); }
}
/** Le creature a cui un'Aura (carta) può essere assegnata. */
export function auraHosts(c: Ctx, a: CardObject, p = c.me): Permanent[] {
  const t = /^Enchant (.+?)(?: \(|$)/m.exec(a.card.faces?.[0]?.oracleText ?? a.card.oracleText)?.[1];
  if (!t || /player|opponent|graveyard/.test(t)) return [];
  const own = / you control$/.test(t), opp = / (?:an opponent controls|you don't control)$/.test(t);
  const sp = t.replace(/ (?:you control|an opponent controls|you don't control)$/, '');
  return c.s.battlefield.filter((x) => x.obj.id !== a.id && (!own || x.controller === p) && (!opp || x.controller !== p) && c.is(x, sp) && !c.hasKw(x, 'shroud'));
}
/** Un'Aura (carta in una zona qualunque) entra attaccata a `h`. */
export function auraTo(c: Ctx, a: CardObject | undefined, h: Permanent | undefined, p = c.me): Permanent | undefined {
  if (!a || !h || !c.takeOut(a)) return undefined;
  const x = enterBattlefield(c.s, a, p);
  x.attachedTo = h.obj.id;
  c.s.stack = c.s.stack.filter((i) => !(i.choice && i.source.id === a.id && i.choice.kind !== 'opt'));
  refreshAttachments(c.s);
  log(c.s, `${nm(c.s, x.obj)} entra assegnata a ${nm(c.s, h.obj)}.`, p);
  return x;
}
export const gate = (c: Ctx, cond: string): boolean => { const g = with30(() => cond18(cond)); if (!g) throw new Error(`Condizione non capita: ${cond}`); return gate9Open(c.s, c.me, g, c.self ?? { obj: c.src, controller: c.me }); };
/** Quante volte si può pagare `cost`: chiede il numero e lo paga (nel passo dopo, `times`). */
export function askTimes(c: Ctx, tag: string, cost: string, max = 20, txt = 'quante volte paghi'): void {
  let n = 0;
  while (n < max && canPay(c, cost.repeat(n + 1))) n++;
  c.v[`x${tag}`] = cost;
  c.amount(tag, n, `${txt} ${cost}?`);
}
export function times(c: Ctx, tag: string): number { const n = c.amt(tag); return n > 0 && payNow(c, (c.v[`x${tag}`] as string).repeat(n)) ? n : 0; }
export const canPay = (c: Ctx, cost: string, p = c.me): boolean => !!planPayment(c.s, p, parseCost(cost));
export function payNow(c: Ctx, cost: string, p = c.me): boolean { const plan = planPayment(c.s, p, parseCost(cost)); if (!plan) return false; pay(c.s, p, plan); log(c.s, `${c.name(p)} paga ${cost}.`, p); return true; }
export const evs = (c: Ctx) => log28(c.s).ev;
export const isT = isType;
/** I colori scritti in `sc23` (il mana speso per lanciare la carta). */
export const spentOf = (o: CardObject, col: string): number => [...String(o.x11?.sc23 ?? '')].filter((x) => x === col).length;

// ————— Scelte più comuni —————

/** Bersagli scelti da una lista già filtrata ("target creature that player controls"). */
export const tgt = (c: Ctx, tag: string, xs: Permanent[], o: Parameters<Ctx['pick']>[2] = {}): void => c.pick(tag, xs, o);
/** Il bersaglio di un passo `T('any', …)`. */
export const hit = (c: Ctx): Permanent | PlayerId | undefined => c.t ?? c.tp;
/** Quante carte si vogliono con valore di mana totale al massimo `x`. */
export function askTotal(c: Ctx, tag: string, cs: CardObject[], x: number, o: { max?: number; txt?: string } = {}): void {
  const ok = cs.filter((y) => cmcOf(y) <= x).sort((a, b) => cmcOf(b) - cmcOf(a));
  let left = x, n = o.max ?? 99;
  const ai: number[] = [];
  ok.forEach((y, i) => { if (cmcOf(y) <= left && n > 0) { ai.push(i); left -= cmcOf(y); n--; } });
  c.v[`t${tag}`] = x;
  c.ask(tag, ok.map((y) => `${y.card.name} (${cmcOf(y)})`), ok.map((y) => y.id), 0, o.max ?? 99, ai, `${o.txt ?? 'quali carte scegli?'} (valore di mana totale massimo ${x})`);
}
/** Le carte scelte, nell'ordine, finché il totale non supera il massimo. */
export function gotTotal(c: Ctx, tag: string): CardObject[] { let left = Number(c.v[`t${tag}`] ?? 0); return c.gotC(tag).filter((y) => cmcOf(y) <= left && (left -= cmcOf(y), true)); }
/** Una magia o un'abilità in pila (non quella che si sta risolvendo). */
export function askStack(c: Ctx, tag: string, ok: (i: StackItem) => boolean, o: { min?: number; max?: number; txt?: string; mine?: boolean } = {}): void {
  const l = c.s.stack.filter((i) => i.id !== c.item.id && !i.choice && ok(i)).sort((a, b) => Number((b.controller === c.me) === !!o.mine) - Number((a.controller === c.me) === !!o.mine) || cmcOf(b.source) - cmcOf(a.source));
  c.ask(tag, l.map((i) => `${i.source.card.name}${i.kind === 'spell' ? '' : ' (abilità)'} (${c.name(i.controller)})`), l.map((i) => i.id), o.min ?? 0, o.max ?? 1, l.length && (l[0].controller === c.me) === !!o.mine ? [0] : o.min ? [0] : [], o.txt ?? 'quale scegli?');
}
export const gotStack = (c: Ctx, tag: string): StackItem | undefined => c.s.stack.find((i) => i.id === c.f.a[tag]?.id[0]);
/** Questa carta è entrata dal cimitero o è stata lanciata da lì? */
export function fromGrave(s: GameState, o: CardObject | undefined): boolean { const e = o?.x11?.enterFrom29 as { t: number; f: string } | undefined; return e?.f === 'gy' && findPerm(s, o!.id)?.enteredTurn === e.t; }
/** Mana con una restrizione che resta fino a fine turno; `text` è una frase che aggiunge mana. */
export function manaRule(c: Ctx, text: string, x: number | undefined, rule: object | undefined, keep = true): void {
  const e = eff30(text);
  if (!e) throw new Error(`Testo non capito: ${text}`);
  if (x !== undefined && x <= 0) return;
  resolveEffects(c.s, c.me, c.src, [c9('poolSnap29'), ...(x === undefined ? structuredClone(e) : withX(structuredClone(e), x)), ...(rule ? [c9('poolRule29', { s: JSON.stringify({ rule: JSON.stringify(rule), ...(keep && { turn: true }) }) })] : []), ...(keep ? [c9('keepMana20')] : [])], [], c.item);
}

/** Una pedina Aura (testo scritto a mano) che nasce assegnata a `h`. */
export function tokAura(c: Ctx, d: Tok, h: Permanent | undefined): Permanent | undefined {
  if (!h) return undefined;
  const at = c.s.stack.length;
  const [x] = c.tokCard(d);
  if (!x) return undefined;
  c.s.stack = c.s.stack.filter((i, k) => k < at || !(i.choice && i.source.id === x.obj.id));
  attachTo(c, x, h);
  return x;
}
/** Neutralizza una magia mandandola in esilio; ritorna la carta, se è davvero in esilio. */
export function counterToExile(c: Ctx, it: StackItem | undefined): CardObject | undefined {
  if (!it) return undefined;
  const o = it.source;
  c.counter(it);
  if (c.s.stack.includes(it) || it.copy || o.token || o.isToken) return undefined;
  if (c.pl(o.owner).graveyard.includes(o)) c.put(o, 'exile');
  return c.pl(o.owner).exile.includes(o) ? o : undefined;
}
/** "Divided as you choose among up to N targets": tre passi (chi, quanto a ciascuno, esegui). */
export function split(tag: string, list: (c: Ctx) => (Permanent | PlayerId)[], n: (c: Ctx) => number, most: (c: Ctx) => number, go: (c: Ctx, x: Permanent | PlayerId, n: number) => void, o: { bad?: boolean; txt?: string; life?: boolean } = {}): Part[] {
  const bad = o.bad ?? true;
  return [
    (c) => {
      const q = n(c);
      if (q <= 0) return c.stop();
      const need = (x: Permanent | PlayerId) => (typeof x === 'number' ? 99 : c.tou(x) - x.damage);
      const good = (x: Permanent | PlayerId) => ((typeof x === 'number' ? x : x.controller) !== c.me) === bad;
      const l = list(c).sort((a, b) => Number(good(b)) - Number(good(a)) || Number(need(a) > q) - Number(need(b) > q) || (typeof a === 'number' ? 0 : c.mv(a)) * -1 + (typeof b === 'number' ? 0 : c.mv(b)));
      const ai: number[] = [];
      let left = q;
      l.forEach((x, i) => { if (good(x) && ai.length < Math.min(q, most(c)) && left > 0 && (bad ? need(x) <= left || !ai.length : ai.length < 1)) { ai.push(i); left -= Math.min(left, need(x)); } });
      c.v[`n${tag}`] = q;
      c.ask(tag, l.map((x) => (typeof x === 'number' ? c.name(x) : `${nm(c.s, x.obj)}${x.controller !== c.me ? ` (${c.name(x.controller)})` : ''}`)), l.map((x) => (typeof x === 'number' ? -1 - x : x.obj.id)), 0, Math.min(q, most(c)), ai, `${o.txt ?? 'fra quali bersagli dividi?'} (${q})`);
    },
    (c) => {
      const ids = c.f.a[tag]?.id ?? [];
      let left = Number(c.v[`n${tag}`]);
      ids.slice(0, -1).forEach((id, i) => { const x = id < 0 ? undefined : c.perm(id); const hi = left - (ids.length - 1 - i); const k = Math.max(1, Math.min(hi, bad && x ? c.tou(x) - x.damage : Math.ceil(left / (ids.length - i)))); c.amount(`${tag}${i}`, Number(c.v[`n${tag}`]) - ids.length + 1, `quanti a ${id < 0 ? c.name(-1 - id) : x ? nm(c.s, x.obj) : '?'}? (il resto va agli altri)`, { min: 1, ai: k }); left -= k; });
    },
    (c) => {
      const ids = c.f.a[tag]?.id ?? [];
      let left = Number(c.v[`n${tag}`]);
      ids.forEach((id, i) => { const k = i === ids.length - 1 ? left : Math.max(1, Math.min(left - (ids.length - 1 - i), c.amt(`${tag}${i}`))); left -= k; const x = id < 0 ? -1 - id : c.perm(id); if (x !== undefined && k > 0) go(c, x, k); });
    },
  ];
}
/** Quanto vale X: `cost` contiene {X}; la paga `paidX` nel passo dopo (e ritorna X). */
export function askX(c: Ctx, tag: string, cost: string, txt = 'quanto vale X?', top = 40, ai?: number): void {
  let n = -1;
  while (n < top && canPay(c, cost.replace(/\{X\}/g, `{${n + 1}}`))) n++;
  c.v[`c${tag}`] = cost;
  if (n <= 0) { c.f.a[tag] = { i: [], id: [] }; return; }
  c.amount(tag, n, `${txt} (${cost}; 0 = non paghi)`, { ...(ai !== undefined && { ai }) });
}
export function paidX(c: Ctx, tag: string): number { const n = c.f.a[tag]?.i.length ? c.amt(tag) : 0; return n > 0 && payNow(c, String(c.v[`c${tag}`]).replace(/\{X\}/g, `{${n}}`)) ? n : 0; }
/** Da quale carta è uscito il permanente a cui questa Aura era assegnata (anche dopo che è uscita). */
export const lastHost = (c: Ctx): Permanent | undefined => c.perm(c.src.x11?.attL31 as number | undefined);
/** Viaggiare nel tempo: su ognuno dei tuoi permanenti con segnalini tempo e delle tue carte sospese, uno in più o in meno. */
export const TIME: Part[] = [
  (c) => {
    const l = [...c.mine().filter((x) => (x.time ?? 0) > 0 || c.ctrs(x, 'time') > 0).map((x) => ({ id: x.obj.id, s: false, n: nm(c.s, x.obj) })), ...(c.s.suspended ?? []).filter((x) => x.player === c.me).map((x) => ({ id: x.obj, s: true, n: c.obj(x.obj)?.card.name ?? '?' }))];
    c.v.tempo = l;
    l.forEach((x, i) => c.opt(`w${i}`, ['Lascia', 'Togli un segnalino tempo', 'Aggiungi un segnalino tempo'], { ai: x.s ? 1 : 2, txt: `viaggio nel tempo: ${x.n}` }));
  },
  (c) => (c.v.tempo as { id: number; s: boolean }[]).forEach((x, i) => {
    const d = [0, -1, 1][Math.max(0, c.i(`w${i}`))];
    if (d) timeCtr(c, x.id, x.s, d);
  }),
];
/** Segnalini tempo su un permanente o su una carta sospesa; l'ultimo tolto la fa lanciare (o sacrificare). */
export function timeCtr(c: Ctx, id: number, susp: boolean, d: number): void {
  if (!susp) { const x = c.perm(id); if (x) { if (x.time !== undefined) { x.time = Math.max(0, x.time + d); if (!x.time && /\bVanishing\b/.test(x.obj.card.oracleText)) c.sac(x); } else if (d > 0) c.ctr(x, 'time', d); else c.unctr(x, 'time', -d); } return; }
  const e = (c.s.suspended ?? []).find((y) => y.obj === id), o = c.obj(id);
  if (!e || !o) return;
  e.time = Math.max(0, e.time + d);
  log(c.s, `${o.card.name}: ${e.time} segnalini tempo.`, e.player);
  if (e.time > 0) return;
  c.s.suspended = c.s.suspended!.filter((y) => y !== e);
  if (isCreature(o)) o.suspendHaste = true;
  c.free(o, { p: e.player });
}
/** "Until end of turn, you don't lose this mana as steps and phases end." */
export const tieni = (c: Ctx): void => resolveEffects(c.s, c.me, c.src, [c9('keepMana20')], [], c.item);

// ————— Attaccare quel giocatore, se può —————

interface Obbligo { p: PlayerId; by: PlayerId; t: number; next?: boolean; T?: number }
/** `x` attacca `p` se può: in questo turno, oppure (`next`) fino alla fine del prossimo turno di chi l'ha deciso. */
export function mustAttack(c: Ctx, x: Permanent, p: PlayerId, next = false): void { bag(x).atkP31 = { p, by: c.me, t: c.s.turn, ...(next && { next: true }) } satisfies Obbligo; log(c.s, `${nm(c.s, x.obj)} deve attaccare ${c.name(p)}, se può.`, c.me); }
TSELF31.mustAtk = (state, x) => {
  const o = x.x11?.atkP31 as Obbligo | undefined;
  if (!o || state.players[o.p].lost || x.controller === o.p) return undefined;
  if (o.next && state.active === o.by && state.turn > o.t) o.T ??= state.turn;
  return (o.next ? o.T === undefined || state.turn <= o.T : state.turn === o.t) ? o.p : undefined;
};

// ————— Testi prestati a una carta (fuori dal campo) —————

/** "Target card in your graveyard gains flashback/jump-start/escape … until end of turn": una riga in più nel testo, fino al prossimo turno. */
export function grantLine(c: Ctx, o: CardObject | undefined, line: string): void {
  if (!o) return;
  const k = o.card;
  const add = (t: string) => `${t}\n${line}`;
  bag(o).prest31 = { card: (o.x11?.prest31 as { card: unknown } | undefined)?.card ?? k, t: c.s.turn };
  o.card = { ...k, id: `${k.id}:p31:${line}`, oracleText: add(k.oracleText), ...(k.faces?.length && { faces: [{ ...k.faces[0], oracleText: add(k.faces[0].oracleText) }, ...k.faces.slice(1)] }) };
  log(c.s, `${k.name} ottiene "${line}" fino a fine turno.`, c.me);
}
TSELF31.turn = (state) => {
  for (const o of [...state.battlefield.map((x) => x.obj), ...state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand, ...q.library, ...q.commandZone])]) {
    const g = o.x11?.prest31 as { card: CardObject['card']; t: number } | undefined;
    if (!g || g.t >= state.turn) continue;
    if (/:p31:/.test(o.card.id)) o.card = g.card;
    delete o.x11!.prest31;
  }
};
export const costoDi = (o: CardObject): string => o.card.faces?.[0]?.manaCost ?? o.card.manaCost;

// ————— Copie per ogni altro bersaglio possibile —————

/** Copia `it` per ogni altro bersaglio legale fra quelli che piacciono a `ok`: ogni copia ne prende uno diverso. */
export function copyEach(c: Ctx, it: StackItem | undefined, ok: (t: TargetRef) => boolean): number {
  if (!it?.targets?.length) return 0;
  const e = it.effects.find(effectNeedsTarget);
  if (!e) return 0;
  const cur = it.targets[0];
  const l = legalTargets(c.s, c.me, e, it.source).filter((t) => !(t.kind === cur.kind && t.id === cur.id) && ok(t));
  for (const t of l.slice(0, 40)) {
    const cp: StackItem = { ...it, id: c.s.nextId++, controller: c.me, ...(it.kind === 'spell' && { copy: true, castFree: true }), text: `Copia di ${it.source.card.name}`, targets: it.targets.map(() => ({ ...t })) };
    pushStack(c.s, cp);
    if (it.kind === 'spell') notePerm(c.s, 'copy', { obj: it.source, controller: c.me });
  }
  if (l.length) log(c.s, `${c.name()} copia ${it.source.card.name} ${l.length} volte.`, c.me);
  return l.length;
}
/** Le righe di testo di una carta, col suo nome scritto "~". */
export function linesOf(o: CardObject): string[] {
  const t = o.token || o.isToken ? o.card.oracleText : o.card.faces?.[0]?.oracleText ?? o.card.oracleText;
  const n = o.card.faces?.[0]?.name ?? o.card.name;
  return t.split('\n').map((l) => l.split(n).join('~').split(n.split(',')[0]).join('~')).filter(Boolean);
}
/** Entra (dal cimitero, dalla mano, dall'esilio) con la faccia posteriore. */
export function backIn(c: Ctx, o: CardObject, p: PlayerId, before?: (x: Permanent) => void): Permanent | undefined {
  if (o.token || o.isToken || !c.takeOut(o)) return undefined;
  if (!flipObj(o)) { c.pl(o.owner).graveyard.push(o); return undefined; }
  const at = c.s.stack.length;
  const x = enterBattlefield(c.s, o, p);
  c.s.stack = c.s.stack.filter((i, k) => k < at || !(i.choice && i.source.id === o.id && i.choice.kind !== 'opt'));
  before?.(x);
  refreshAttachments(c.s);
  log(c.s, `${nm(c.s, x.obj)} entra trasformata (${c.name(p)}).`, p);
  return x;
}
/** Mana preciso con una restrizione, che si svuota come sempre. */
export function manaRaw(c: Ctx, sy: string, rule: object): void {
  resolveEffects(c.s, c.me, c.src, [c9('poolSnap29')], [], c.item);
  c.mana(sy);
  resolveEffects(c.s, c.me, c.src, [c9('poolRule29', { s: JSON.stringify({ rule: JSON.stringify(rule) }) })], [], c.item);
}
/** I permanenti creati da una carta ("tokens created with ~"). */
LISTEN30.push((state, ev) => { if (ev.e !== 'enter' || !ev.token || ev.o === undefined) return; const src = resolving31(), x = findPerm(state, ev.o); if (src !== undefined && x) bag(x).creata31 = src; });
export const createdBy = (c: Ctx): Permanent[] => c.s.battlefield.filter((x) => c.tok(x) && x.x11?.creata31 === c.src.id);
/** Le carte esiliate da questa carta, anche dopo che è uscita dal campo. */
export const exiledBy = (c: Ctx): CardObject[] => exiledBy29(c.s, c.src.id);
/** Diventa un'Aura e si assegna: "it becomes an Aura with enchant creature". */
export function becomeAura(c: Ctx, h: Permanent | undefined): void {
  const a = c.self;
  if (!a || !h) return;
  c.mod(a, { subs: ['Aura'], keep: true, keepSubs: true, txt: ['Enchant creature'] }, 'perm');
  attachTo(c, a, h);
}
/** La carta appena sacrificata per lanciarla o per l'effetto: com'era. */
export const lastSac = (c: Ctx): Ev | undefined => evs(c).filter((e) => e.e === 'sac' && e.p === c.me).at(-1);
