/**
 * Ondata 30, inneschi su altri eventi: le carte dal testo unico, scritte a passi.
 *
 * `K('Nome', …passi)` dà alla riga innescata della carta il suo effetto. La testa ("Whenever …, if …") la legge il motore;
 * il resto sono passi: una frase inglese che il motore sa già eseguire, una funzione che riceve `c` (il contesto), oppure
 * `T(filtro, funzione)` per un bersaglio. Tra un passo e l'altro il motore aspetta le scelte dei giocatori umani: chi chiede
 * qualcosa (`c.yes`, `c.pick`, `c.card`, `c.opt`, `c.pay`…) legge la risposta nel passo DOPO.
 * `R('Nome', …righe)` riscrive la riga in righe equivalenti; `S('frase', …passi)` insegna una frase intera (modi, attivate).
 */
import { die31 } from './w31-statics1-lib.ts';
import { D32 } from './w32-d-hook.ts';
import { agent32 } from './w32-a2.ts';
import { type CardScript, type Effect, type Keyword, cond18, cur29, effectNeedsTarget, filterFrom, parseEffects, spec16Ok, sub16, with30, withX, with31 } from '../abilities.ts';
import {
  fireTriggers, fireWatchers, bestColor11, manaChoices, newTargets13, pushStack, addTemp, alivePlayers, askOpt10, bag, castFreeAsAbility, castSpec16, cmcOf, counterItem, creaturesOf, dealDamage, destroy, enterBattlefield, exc23Card, exiledWith25, findPerm, gate9Open, hasKw, isCreature, isLand, isType, legalTargets,
  lifeLost, log, millCards, nm, noTarget29, opponents, pay, permSpec18, permValue0, power, refreshAttachments, removePermanent, resolveEffects, rng, sacrifice, sameTarget, saveRng, shuffle16, st11, toughness, w9st, initiative12, opponentSearched, typeLine, hasSubtype,
} from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { phaseOut } from './blink.ts';
import { takeControl } from './control.ts';
import { copySpell, copyStackItem } from './copies.ts';
import { discardObj, discardValue, drawCards } from './draw.ts';
import { type PlayOpts, exileToPlay } from './impulse.ts';
import { gainLife, loseLife } from './life.ts';
import { cardTokens, tokenCard, tokenCopy } from './tokens.ts';
import type { Card } from '@iac/cards';
import { type Ev, fromLib, type K28, log28, note, notePerm, ptOf } from './turn-log.ts';
import { type Mod29, become29 } from './w29-activated-become.ts';
import { except29 } from './w29-activated-fx.ts';
import { build } from './w29-activated-become.ts';
import { ownCard } from './become-copy.ts';
import { AIM29, aim29, anyCard, attack29, defenderOf, defineTest29, delay29, num29, readCount } from './w29-triggers-lib.ts';
import { pool29 } from './w29-triggers-misc.ts';
import { allCtr29, putCtr29, takeCtr29 } from './w29-triggers-text.ts';
import { c9, defineCleared30, defineCleared31, defineEffect, defineFirst29, defineFirstLine, definePre29 } from './w30-reg-trigother.ts';

export type Fn = (c: Ctx) => void;
interface TStep { f: string; fn: Fn; aim?: 'mine' | 'theirs'; opt?: boolean }
export type Part = string | Fn | TStep;
/** Un passo con un bersaglio. `opt`: "up to one", il resto si fa anche senza. */
export const T = (f: string, fn: Fn, aim?: 'mine' | 'theirs', opt = false): TStep => ({ f, fn, ...(aim && { aim }), ...(opt && { opt }) });

interface Frame { k: string; v: Record<string, any>; a: Record<string, { i: number[]; id: number[] }>; stop?: boolean }
const frames = (state: GameState, id: number): Frame[] => (((st11(state).k30 ??= {}) as Record<number, Frame[]>)[id] ??= []);

const READ = new Map<string, Effect[] | undefined>();
/** Gli effetti di un testo inglese, letti con tutte le regole. */
export function eff30(text: string): Effect[] | undefined {
  // Ondata 31: un testo che solo le regole nuove capiscono si legge con quelle (gli altri non cambiano).
  if (!READ.has(text)) READ.set(text, with30(() => parseEffects(text)) ?? with31(() => parseEffects(text)));
  return READ.get(text);
}

export interface RunOpts { p?: PlayerId; x?: number; sub?: number; sp?: PlayerId; on?: (Permanent | CardObject | PlayerId)[]; src?: CardObject }
export interface AskOpts { p?: PlayerId; ai?: boolean | number | number[]; txt?: string; min?: number; max?: number; bad?: boolean }

export class Ctx {
  s: GameState; me: PlayerId; src: CardObject; item: StackItem; f: Frame; target: TargetRef | undefined;
  constructor(s: GameState, me: PlayerId, src: CardObject, item: StackItem, f: Frame, target: TargetRef | undefined) {
    this.s = s; this.me = me; this.src = src; this.item = item; this.f = f; this.target = target;
  }
  /** Variabili che passano da un passo all'altro (solo JSON). */
  get v() { return this.f.v; }
  stop() { this.f.stop = true; }
  // ————— Chi e cosa —————
  /** Il giocatore dell'evento ("that player"). */
  get p(): PlayerId { return this.item.subjectPlayer ?? this.me; }
  /** "That many". */
  get n(): number { return this.item.amount ?? 0; }
  get self() { return findPerm(this.s, this.src.id); }
  /** L'oggetto dell'evento, anche se non è più sul campo. */
  get sub(): CardObject | undefined { return this.item.subject === undefined ? undefined : this.obj(this.item.subject); }
  get subP() { return this.item.subject === undefined ? undefined : findPerm(this.s, this.item.subject); }
  get t() { return this.target?.kind === 'perm' ? findPerm(this.s, this.target.id) : undefined; }
  get tp(): PlayerId | undefined { return this.target?.kind === 'player' ? this.target.id : undefined; }
  get host() { const x = this.self?.attachedTo; return x === undefined ? undefined : findPerm(this.s, x); }
  /** Il giocatore difensore contro cui attacca un oggetto. */
  def(id = this.item.subject ?? this.src.id) { return defenderOf(this.s, id); }
  /** Avversari e giocatori vivi, in ordine di turno da chi controlla l'abilità. */
  get opps(): PlayerId[] { return this.all.filter((p) => p !== this.me); }
  get all(): PlayerId[] { const n = this.s.players.length; return alivePlayers(this.s).map((q) => q.id).sort((a, b) => ((a - this.me + n) % n) - ((b - this.me + n) % n)); }
  pl(p: PlayerId = this.me) { return this.s.players[p]; }
  name(p: PlayerId = this.me) { return this.s.players[p].name; }
  perm(id: number | undefined) { return id === undefined ? undefined : findPerm(this.s, id); }
  obj(id: number | undefined): CardObject | undefined {
    if (id === undefined) return undefined;
    const o = findPerm(this.s, id)?.obj ?? anyCard(this.s, id);
    if (o) return o;
    const e = [...log28(this.s).ev].reverse().find((x) => x.o === id && x.c);
    return e ? ({ id, card: e.c!, owner: e.ow ?? e.p, isCommander: false, ...(e.token && { isToken: true }) } as CardObject) : undefined;
  }
  /** La magia dell'evento, se è ancora in pila. */
  get spell(): StackItem | undefined { return this.s.stack.find((i) => i.source.id === this.item.subject && (i.kind === 'spell' || i.castFree)); }
  is(o: CardObject | Permanent | undefined, sp: string): boolean { return !!o && ('obj' in o ? permSpec18(o, sp, this.src.id) : castSpec16(o, sp)); }
  mv(o: CardObject | Permanent | undefined): number {
    const x = o && 'obj' in o ? o.obj : o;
    if (!x) return 0;
    const it = this.s.stack.find((i) => i.source.id === x.id);
    return cmcOf(x) + (it?.x ? it.x * ((x.card.faces?.[0]?.manaCost ?? x.card.manaCost ?? '').match(/\{X\}/g)?.length ?? 0) : 0);
  }
  pow(o: CardObject | Permanent | undefined): number { return !o ? 0 : ptOf(this.s, 'obj' in o ? o.obj : o, 'power'); }
  tou(o: CardObject | Permanent | undefined): number { return !o ? 0 : ptOf(this.s, 'obj' in o ? o.obj : o, 'toughness'); }
  /** I permanenti che corrispondono a una descrizione; `p`: di chi. */
  perms(sp = '', p?: PlayerId): Permanent[] { return this.s.battlefield.filter((x) => (p === undefined || x.controller === p) && (!sp || permSpec18(x, sp, this.src.id))); }
  mine(sp = '') { return this.perms(sp, this.me); }
  tok(x: Permanent) { return !!(x.obj.token || x.obj.isToken); }
  /** Eventi del turno. */
  /** Le carte finite in un cimitero da un grimorio in questo turno, macinate o no. */
  fromLib(ok: (x: Ev) => boolean = () => true): Ev[] { return log28(this.s).ev.filter((x) => fromLib(x) && ok(x)); }
  evs(e: string, ok: (x: Ev) => boolean = () => true): Ev[] { return log28(this.s).ev.filter((x) => x.e === e && ok(x)); }
  num(txt: string): number { const k = with30(() => readCount(txt)); if (!k) throw new Error(`Numero non capito: ${txt}`); return num29(this.s, this.me, this.src, k); }
  if(cond: string): boolean { const g = with30(() => cond18(cond)); if (!g) throw new Error(`Condizione non capita: ${cond}`); return gate9Open(this.s, this.me, g, this.self ?? { obj: this.src, controller: this.me }); }
  ctrs(x: Permanent | undefined, k: string): number { return x ? allCtr29(x).find(([n]) => n === k)?.[1] ?? 0 : 0; }
  allCtrs(x: Permanent | undefined): [string, number][] { return x ? allCtr29(x) : []; }
  attacks(x: Permanent) { return this.s.attacks.find((a) => a.attacker === x.obj.id); }
  attackers(p?: PlayerId): Permanent[] { return this.s.attacks.map((a) => findPerm(this.s, a.attacker)).filter((x): x is Permanent => !!x && (p === undefined || x.controller === p)); }
  /** Una sola volta per turno, o quante volte si è già risolta in questo turno (da 1). */
  times(tag = ''): number { const m = (st11(this.s).k30n ??= {}) as Record<string, { t: number; n: number }>; const k = `${this.src.id}:${this.f.k}:${tag}`; const was = m[k]; m[k] = { t: this.s.turn, n: was?.t === this.s.turn ? was.n + 1 : 1 }; return m[k].n; }
  /** "Do this only once each turn": è già stato fatto? `did` lo segna. */
  get done(): boolean { const m = (st11(this.s).k30n ?? {}) as Record<string, { t: number }>; return m[`${this.src.id}:${this.f.k}:do`]?.t === this.s.turn; }
  did() { this.times('do'); }
  // ————— Domande (la risposta si legge nel passo dopo) —————
  ask(tag: string, options: string[], ids: number[] | undefined, min: number, max: number, ai: number[], txt: string, p = this.me) {
    this.f.a[tag] = { i: [], id: [] };
    const hi = Math.min(max, options.length), lo = Math.min(min, hi);
    if (hi <= 0) return;
    if (ids && lo === options.length) { this.f.a[tag] = { i: options.map((_, i) => i), id: [...ids] }; return; }
    askOpt10(this.s, p, this.src, { why: `k30:${this.f.k.replaceAll(':', '¦')}:${tag}`, options, min: lo, max: hi, ai: [...new Set(ai)].slice(0, Math.max(lo, hi)), ...(ids && { ids }) }, txt);
  }
  yes(tag: string, txt: string, o: AskOpts = {}) { this.ask(tag, ['Sì', 'No'], undefined, 1, 1, [o.ai === false ? 1 : 0], txt, o.p); }
  y(tag: string) { return this.f.a[tag]?.i[0] === 0; }
  opt(tag: string, options: string[], o: AskOpts = {}) { this.ask(tag, options, undefined, 1, 1, [typeof o.ai === 'number' ? o.ai : 0], o.txt ?? 'scegli.', o.p); }
  i(tag: string): number { return this.f.a[tag]?.i[0] ?? -1; }
  /** Un numero da `min` a `max`. */
  amount(tag: string, max: number, txt: string, o: AskOpts = {}) { const lo = o.min ?? 0; this.v[`#${tag}`] = lo; const k = Math.min(60, Math.max(0, max - lo)) + 1; this.opt(tag, Array.from({ length: k }, (_, i) => String(lo + i)), { ...o, txt, ai: typeof o.ai === 'number' ? Math.max(0, Math.min(k - 1, o.ai - lo)) : k - 1 }); }
  amt(tag: string): number { return Math.max(0, this.i(tag)) + (this.v[`#${tag}`] ?? 0); }
  /** Permanenti: di base uno, obbligatorio. `bad`: è un danno per chi lo controlla. */
  pick(tag: string, xs: Permanent[], o: AskOpts = {}) {
    const p = o.p ?? this.me, max = o.max ?? 1, min = o.min ?? max;
    const good = (x: Permanent) => (x.controller === p) !== !!o.bad;
    const l = [...xs].sort((a, b) => Number(good(b)) - Number(good(a)) || (o.bad && a.controller === p ? permValue0(a) - permValue0(b) : permValue0(b) - permValue0(a)));
    const k = Array.isArray(o.ai) ? o.ai : o.ai === false ? [] : [...Array(Math.max(Math.min(min, l.length), Math.min(max, l.filter(good).length))).keys()];
    this.ask(tag, l.map((x) => `${nm(this.s, x.obj)}${x.controller !== p ? ` (${this.name(x.controller)})` : ''}`), l.map((x) => x.obj.id), min, max, o.ai === false && min ? [...Array(min).keys()] : k, o.txt ?? 'scegli.', p);
  }
  got(tag: string): Permanent[] { return (this.f.a[tag]?.id ?? []).map((id) => findPerm(this.s, id)).filter((x): x is Permanent => !!x); }
  /** Un giocatore fra `ps`: l'IA prende il più minaccioso (`bad`) o il meno. */
  who(tag: string, ps: PlayerId[], o: AskOpts = {}) {
    const v = (p: PlayerId) => (p === (o.p ?? this.me) ? (o.bad ? -1e6 : 1e6) : (o.bad ? 1 : -1) * (this.pl(p).life + this.perms('', p).reduce((n, x) => n + permValue0(x), 0)));
    const l = [...ps].sort((a, b) => v(b) - v(a));
    this.ask(tag, l.map((p) => this.name(p)), l, o.min ?? 1, o.max ?? 1, [...Array(o.max ?? 1).keys()], o.txt ?? 'scegli un giocatore.', o.p);
  }
  gotP(tag: string): PlayerId[] { return this.f.a[tag]?.id ?? []; }
  /** Carte: di base al massimo una, facoltativa; `bad`: si comincia dalla meno utile. */
  card(tag: string, cs: CardObject[], o: AskOpts = {}) {
    const p = o.p ?? this.me, max = o.max ?? 1, min = o.min ?? 0;
    const lands = this.perms('land', p).length;
    const val = (x: CardObject) => (isLand(x) ? (lands < 5 ? 4.5 : 0.5) : 1 + cmcOf(x));
    const l = [...cs].sort((a, b) => (o.bad ? val(a) - val(b) : val(b) - val(a)));
    const k = o.ai === false ? [...Array(min).keys()] : Array.isArray(o.ai) ? o.ai : [...Array(Math.min(max, l.length)).keys()];
    this.ask(tag, l.map((x) => x.card.name), l.map((x) => x.id), min, max, k, o.txt ?? 'scegli una carta.', p);
  }
  gotC(tag: string): CardObject[] { return (this.f.a[tag]?.id ?? []).map((id) => this.obj(id)).filter((x): x is CardObject => !!x); }
  /** Chi paga cosa: se accetta e può, paga subito nel passo dopo con `paid`. */
  pay(tag: string, cost: string, o: AskOpts & { txt?: string } = {}) {
    const p = o.p ?? this.me;
    this.f.a[tag] = { i: [], id: [] };
    this.v[`$${tag}`] = { cost, p };
    if (!planPayment(this.s, p, parseCost(cost))) return;
    this.yes(tag, `${o.txt ? `${o.txt} — ` : ''}paghi ${cost}?`, { ...o, p });
  }
  paid(tag: string): boolean {
    const d = this.v[`$${tag}`] as { cost: string; p: PlayerId } | undefined;
    if (!d || !this.y(tag)) return false;
    const plan = planPayment(this.s, d.p, parseCost(d.cost));
    if (!plan) return false;
    pay(this.s, d.p, plan);
    log(this.s, `${this.name(d.p)} paga ${d.cost} (${nm(this.s, this.src)}).`, d.p);
    return true;
  }
  maxMana(p = this.me): number { let n = 0; while (n < 40 && planPayment(this.s, p, { generic: n + 1, pips: [] })) n++; return n; }
  /** Una modalità fra quelle non ancora scelte (in questo turno, o mai): poi `mode`. */
  fresh(tag: string, labels: string[], per: 'turn' | 'game' = 'turn', ai: number[] = []) {
    const m = (((st11(this.s).k30m ??= {}) as Record<string, { t: number; l: number[] }>)[`${this.src.id}:${this.f.k}`] ??= { t: this.s.turn, l: [] });
    if (per === 'turn' && m.t !== this.s.turn) { m.t = this.s.turn; m.l = []; }
    const left = labels.map((_, i) => i).filter((i) => !m.l.includes(i));
    this.v[`@${tag}`] = left;
    if (left.length) this.opt(tag, left.map((i) => labels[i]), { txt: 'quale modo scegli?', ai: Math.max(0, left.indexOf(ai.find((i) => left.includes(i)) ?? left[0])) });
  }
  mode(tag: string): number {
    const i = (this.v[`@${tag}`] as number[])[this.i(tag)] ?? -1;
    if (i >= 0) { const l = (st11(this.s).k30m as Record<string, { l: number[] }>)[`${this.src.id}:${this.f.k}`].l; if (!l.includes(i)) l.push(i); }
    return i;
  }
  /** Cercare nel grimorio (poi `gotC`, e `shuffle`). */
  search(tag: string, cs: CardObject[], o: AskOpts = {}) { opponentSearched(this.s, o.p ?? this.me); if (agent32(this.s, o.p ?? this.me, this.src, cs, o.max ?? 1)) { this.f.a[tag] = { i: [], id: [] }; return; } this.card(tag, cs, o); }
  // ————— Azioni —————
  log(t: string, p = this.me) { log(this.s, t, p); }
  /** Esegue un testo inglese. `on`: gli oggetti al posto dei bersagli; `sub`: "that creature"; `p`: chi è "you". */
  do(text: string, o: RunOpts = {}) {
    let e = eff30(text) ?? with30(() => parseEffects(text), true); // le frasi dell'ondata 31
    if (!e) throw new Error(`Testo non capito: ${text}`);
    e = structuredClone(e);
    if (o.x !== undefined) e = withX(e, o.x);
    const on: TargetRef[] = (o.on ?? []).map((x) => (typeof x === 'number' ? { kind: 'player', id: x } : { kind: 'perm', id: 'obj' in x ? x.obj.id : x.id }));
    const { contLast: _c, targets: _t, ...it } = this.item;
    const item: StackItem = { ...it, id: this.item.id + 0.001 * (1 + Math.floor(Math.random() * 0)), ...(o.sub !== undefined && { subject: o.sub }), ...(o.sp !== undefined && { subjectPlayer: o.sp }), ...(o.x !== undefined && { amount: o.x }), targets: on };
    const go = () => resolveEffects(this.s, o.p ?? this.me, o.src ?? this.src, e!, on, item);
    if (on.length) noTarget29(go); else go();
    resolveEffects(this.s, this.me, this.src, [], [], this.item);
  }
  /** Permanenti nati mentre si esegue `f`. */
  born(f: () => void): Permanent[] { const m = this.s.nextId; f(); return this.s.battlefield.filter((x) => x.obj.id >= m); }
  draw(n = 1, p = this.me) { if (n > 0) { drawCards(this.s, p, n); log(this.s, `${this.name(p)} pesca ${n} ${n === 1 ? 'carta' : 'carte'}.`, p); } }
  gain(n: number, p = this.me) { if (n > 0) gainLife(this.s, p, n); }
  lose(n: number, p = this.me) { if (n > 0) { loseLife(this.s, p, n); lifeLost(this.s, p); log(this.s, `${this.name(p)} perde ${n} punti vita.`, p); } }
  dmg(to: Permanent | PlayerId | undefined, n: number, src: CardObject | Permanent = this.src) {
    if (to === undefined || n <= 0) return;
    const o = 'obj' in src ? src.obj : src;
    dealDamage(this.s, o, typeof to === 'number' ? { kind: 'player', id: to } : { kind: 'perm', id: to.obj.id }, n, hasKw(o, 'deathtouch'));
  }
  destroy(x: Permanent | undefined) { if (x && this.s.battlefield.includes(x)) destroy(this.s, x); return !!x && !this.s.battlefield.includes(x); }
  sac(x: Permanent | undefined) { if (!x || !this.s.battlefield.includes(x)) return false; log(this.s, `${this.name(x.controller)} sacrifica ${nm(this.s, x.obj)}.`, x.controller); sacrifice(this.s, x); return true; }
  bounce(x: Permanent | undefined) { if (x && this.s.battlefield.includes(x)) { log(this.s, `${nm(this.s, x.obj)} torna in mano.`, x.obj.owner); removePermanent(this.s, x, 'hand'); } }
  /** Esilia un permanente o una carta da qualunque zona. */
  exile(x: Permanent | CardObject | undefined): boolean {
    if (!x) return false;
    if ('obj' in x) { if (!this.s.battlefield.includes(x)) return false; removePermanent(this.s, x, 'exile'); return !this.s.battlefield.includes(x); }
    if (findPerm(this.s, x.id)) return this.exile(findPerm(this.s, x.id));
    return this.put(x, 'exile');
  }
  takeOut(o: CardObject): boolean { for (const q of this.s.players) for (const z of [q.library, q.hand, q.graveyard, q.exile, q.commandZone]) { const i = z.findIndex((y) => y.id === o.id); if (i >= 0) { z.splice(i, 1); return true; } } return false; }
  put(o: CardObject | undefined, z: 'hand' | 'graveyard' | 'exile' | 'top' | 'bottom'): boolean {
    if (!o || o.token || o.isToken || !this.takeOut(o)) return false;
    const q = this.pl(o.owner);
    if (z === 'top') q.library.unshift(o); else if (z === 'bottom') q.library.push(o); else q[z].push(o);
    if (z === 'exile') log(this.s, `${o.card.name} va in esilio.`, o.owner);
    return true;
  }
  bottom(cs: CardObject[]) { const l = [...cs]; shuffle16(this.s, l); for (const o of l) this.put(o, 'bottom'); }
  /** Una carta entra sul campo (di chi la possiede, o `p`). */
  bf(o: CardObject | undefined, p?: PlayerId, x: { tapped?: boolean; ctr?: [string, number]; atk?: PlayerId | true } = {}): Permanent | undefined {
    if (!o || o.token || o.isToken || isType(o, 'Instant') || isType(o, 'Sorcery') || !this.takeOut(o)) return undefined;
    const y = enterBattlefield(this.s, o, p ?? o.owner);
    if (x.tapped) y.tapped = true;
    if (x.ctr) putCtr29(this.s, this.me, y, x.ctr[0], x.ctr[1]);
    if (x.atk !== undefined) attack29(this.s, y.controller, this.src, y, x.atk === true ? undefined : x.atk);
    refreshAttachments(this.s);
    log(this.s, `${nm(this.s, y.obj)} entra nel campo di battaglia (${this.name(y.controller)}).`, y.controller);
    return this.s.battlefield.includes(y) ? y : undefined;
  }
  top(n = 1, p = this.me): CardObject[] { return this.pl(p).library.slice(0, Math.max(0, n)); }
  reveal(cs: CardObject[], p = this.me) { if (cs.length) log(this.s, `${this.name(p)} rivela ${cs.map((o) => o.card.name).join(', ')}.`, p, cs); }
  mill(n: number, p = this.me): CardObject[] { const q = this.pl(p); const was = q.library.slice(0, Math.max(0, n)); millCards(this.s, q, n); if (was.length) log(this.s, `${q.name} macina ${was.length} ${was.length === 1 ? 'carta' : 'carte'}.`, p); return was; }
  /** Le carte dalla cima fino alla prima che va bene (compresa); restano dove sono. */
  until(ok: (o: CardObject) => boolean, p = this.me): { hit?: CardObject; all: CardObject[]; rest: CardObject[] } {
    const l = this.pl(p).library; const i = l.findIndex(ok);
    const all = i < 0 ? [...l] : l.slice(0, i + 1);
    return { ...(i >= 0 && { hit: l[i] }), all, rest: i < 0 ? all : all.slice(0, -1) };
  }
  shuffle(p = this.me) { shuffle16(this.s, this.pl(p).library); }
  random<X>(xs: X[]): X | undefined { if (!xs.length) return undefined; const r = rng(this.s); const l = [...xs]; r.shuffle(l); saveRng(this.s, r); return l[0]; }
  /** Le si può giocare: 'turn', 'next' (fine del tuo prossimo turno), 'exiled'. "Until your next end step" = `c.endStep`. */
  play(cs: CardObject[], o: PlayOpts & { p?: PlayerId } = {}) { const { p, ...x } = o; exileToPlay(this.s, p ?? this.me, cs, { ...x, ...(x.until === 'exiled' && { src: this.src.id }) }); }
  get endStep(): 'turn' | 'next' { return this.s.active === this.me && this.s.step !== 'end' ? 'turn' : 'next'; }
  /** Lancia una carta senza pagarne il costo; `ex`: poi va in esilio. */
  free(o: CardObject | undefined, x: { p?: PlayerId; ex?: boolean } = {}): boolean {
    if (!o || isLand(o)) return false;
    const at = this.s.players.flatMap((q) => [q.library, q.hand, q.graveyard, q.exile]).find((z) => z.includes(o));
    if (!at) return false;
    const i = at.indexOf(o);
    at.splice(i, 1);
    const q = this.pl(o.owner);
    bag(o).from21 = at === q.hand ? 'hand' : at === q.graveyard ? 'gy' : at === q.exile ? 'exile' : 'other';
    if (x.ex) bag(o).exSelf20 = this.s.turn;
    if (castFreeAsAbility(this.s, x.p ?? this.me, o, this.src.card.name)) return true;
    at.splice(i, 0, o);
    return false;
  }
  castable(o: CardObject) { return !isLand(o) && (isType(o, 'Instant') || isType(o, 'Sorcery') || !isType(o, 'Aura') && !hasAura(o)); }
  /** Lancia una copia di una carta senza pagarne il costo. */
  freeCopy(o: CardObject, p = this.me): boolean {
    const copy: CardObject = { id: this.s.nextId++, card: o.card, owner: p, isCommander: false, isToken: true };
    bag(copy).copy = true;
    return castFreeAsAbility(this.s, p, copy, this.src.card.name);
  }
  /** Copia una magia in pila. */
  copy(it: StackItem | undefined = this.spell, p = this.me) { if (!it) return; if (isType(it.source, 'Instant') || isType(it.source, 'Sorcery')) copySpell(this.s, p, this.src, it); else copyStackItem(this.s, p, it); }
  /** L'abilità appena attivata (testa `act30`). */
  get abil(): StackItem | undefined { return this.s.stack.find((i) => i.id === this.item.amount); }
  copyAbil(it: StackItem | undefined = this.abil) { if (!it) return; const cp: StackItem = { ...it, id: this.s.nextId++, controller: this.me, ...(it.targets && { targets: [...it.targets] }) }; pushStack(this.s, cp); log(this.s, `${this.name()} copia l'abilità di ${it.source.card.name}.`, this.me); newTargets13(this.s, this.me, this.src, cp); }
  /** "One mana of any type that land produced": chiede fra i tipi possibili; poi `gotType`. */
askType(tag: string, x: Permanent | undefined = this.subP, p = this.me) {
    let l: string[] = [];
    if (x) { const was = x.tapped, ent = x.enteredTurn; x.tapped = false; x.enteredTurn = 0; l = [...new Set(manaChoices(this.s, x.controller, x) as string[])]; x.tapped = was; x.enteredTurn = ent; }
    // Un Tesoro sacrificato: qualsiasi colore.
    else if (/mana of any (?:one )?color/.test(this.sub?.card.oracleText ?? '')) l = [...'WUBRG'];
    this.v[`%${tag}`] = l;
    if (l.length) this.opt(tag, l.map((y) => `{${y}}`), { p, txt: 'quale mana aggiungi?' });
  }
  gotType(tag: string): string { return (this.v[`%${tag}`] as string[])[Math.max(0, this.i(tag))] ?? ''; }
  /** Un colore ({W}…): con `gotColor`. */
  color(tag: string, o: AskOpts = {}) { this.opt(tag, ['bianco', 'blu', 'nero', 'rosso', 'verde'], { ...o, ai: 'WUBRG'.indexOf(bestColor11(this.s, o.p ?? this.me)), txt: o.txt ?? 'quale colore?' }); }
  gotColor(tag: string): string { return 'WUBRG'[Math.max(0, this.i(tag))]; }
  counter(it: StackItem | undefined = this.spell) { if (it) counterItem(this.s, it); }
  discard(o: CardObject | undefined, p = this.me): boolean { if (!o || !this.pl(p).hand.includes(o)) return false; log(this.s, `${this.name(p)} scarta ${o.card.name}.`, p); discardObj(this.s, p, o); return true; }
  /** Chiede cosa scartare (di base una carta, obbligatoria). */
  askDiscard(tag: string, o: AskOpts = {}) { const p = o.p ?? this.me, n = this.perms('land', p).length; const l = [...this.pl(p).hand].sort((a, b) => discardValue(a, n) - discardValue(b, n)); this.ask(tag, l.map((x) => x.card.name), l.map((x) => x.id), o.min ?? 1, o.max ?? 1, o.ai === false ? [] : [...Array(o.max ?? 1).keys()], o.txt ?? 'quale carta scarti?', p); }
  ctr(x: Permanent | undefined, k: string, n = 1) { if (x && n > 0 && this.s.battlefield.includes(x)) { putCtr29(this.s, this.me, x, k, n); log(this.s, `${n} ${n === 1 ? 'segnalino' : 'segnalini'} ${k} su ${nm(this.s, x.obj)}.`, this.me); refreshAttachments(this.s); } }
  unctr(x: Permanent | undefined, k: string, n = 1): number { const m = Math.min(n, this.ctrs(x, k)); if (x && m > 0) { takeCtr29(x, k, m); refreshAttachments(this.s); } return m; }
  pump(x: Permanent | undefined, p: number, t: number, ...kws: string[]) { if (x) { addTemp(x, p, t, kws as Keyword[]); refreshAttachments(this.s); } }
  tap(x: Permanent | undefined, on = true) { if (x) x.tapped = on; }
  steal(x: Permanent | undefined, p = this.me) { if (x && x.controller !== p) takeControl(this.s, p, x); }
  mana(s: string, p = this.me) { this.pl(p).manaPool.push(...([...s] as 'R'[])); if (s) log(this.s, `${this.name(p)} aggiunge ${[...s].map((y) => `{${y}}`).join('')}.`, p); }
  attack(x: Permanent | undefined, def?: PlayerId) { if (x) { x.tapped = true; attack29(this.s, x.controller, this.src, x, def); } }
  /** Pedine copia di un oggetto, con le eccezioni scritte come sulla carta ("it's a 5/5 black Demon"). */
  copyTok(o: CardObject | Permanent | undefined, o2: { n?: number; p?: PlayerId; except?: string; tapped?: boolean; haste?: boolean } = {}): Permanent[] {
    if (!o) return [];
    let c = 'obj' in o ? o.obj : o;
    const mod = o2.except ? with30(() => except29(o2.except!)) as (Mod29 & { nl?: boolean }) | undefined : {};
    if (!mod) throw new Error(`Eccezione non capita: ${o2.except}`);
    const { nl, ...m } = mod;
    let card = Object.keys(m).length ? build(c.front ?? ownCard(c), [m]) : c.front ?? ownCard(c);
    if (nl) card = { ...card, id: `${card.id}:nl`, typeLine: card.typeLine.replace(/\bLegendary /, ''), ...(card.faces?.length && { faces: [{ ...card.faces[0], typeLine: card.faces[0].typeLine.replace(/\bLegendary /, '') }, ...card.faces.slice(1)] }) };
    c = { ...c, card, front: undefined };
    const out = tokenCopy(this.s, o2.p ?? this.me, c, undefined, o2.n ?? 1);
    for (const x of out) {
      if (o2.tapped) x.tapped = true;
      if (o2.haste) x.permKw = [...(x.permKw ?? []), 'haste'];
      if (x.obj.token && m.p !== undefined) x.obj.token = { ...x.obj.token, power: m.p, toughness: m.t ?? x.obj.token.toughness };
    }
    if (out.length) log(this.s, `${this.name(o2.p ?? this.me)} crea ${out.length === 1 ? 'una copia' : `${out.length} copie`} di ${c.card.name}.`, o2.p ?? this.me);
    refreshAttachments(this.s);
    return out;
  }
  /** Pedine da una carta scritta a mano (artefatti con abilità, terre…). */
  tokCard(d: { name: string; type: string; text?: string; p?: number; t?: number; colors?: string }, n = 1, p = this.me): Permanent[] {
    const card = { id: `token-k30-${d.name}-${d.p ?? ''}`, name: d.name, manaCost: '', cmc: 0, typeLine: `Token ${d.type}`, oracleText: d.text ?? '', colors: [...(d.colors ?? '')], colorIdentity: [], keywords: [], layout: 'token', legality: 'legal', firstReleased: '', ...(d.p !== undefined && { power: String(d.p), toughness: String(d.t ?? d.p) }) } as Card;
    return cardTokens(this.s, p, tokenCard(card), n);
  }
  /** `x` diventa una copia di `o` con le eccezioni scritte come sulla carta. */
  become(x: Permanent | undefined, o: CardObject | Permanent | undefined, until: 'eot' | 'next' | 'perm' = 'eot', except?: string, keepText?: string) {
    if (!x || !o) return;
    const c = 'obj' in o ? o.obj : o;
    const mod = except ? with30(() => except29(except)) as (Mod29 & { nl?: boolean }) | undefined : {};
    if (!mod) throw new Error(`Eccezione non capita: ${except}`);
    const { nl: _nl, ...m } = mod;
    const base = c.front ?? ownCard(c);
    let card = Object.keys(m).length ? build(base, [m]) : base;
    if (keepText) card = { ...card, id: `${card.id}:k30:${this.src.card.name}`, name: base.name, oracleText: `${card.faces?.[0]?.oracleText ?? card.oracleText}\n${keepText}`, faces: undefined };
    become29(this.s, x, { cp: card }, until, this.me, this.src.id);
    log(this.s, `${nm(this.s, x.obj)} diventa una copia di ${base.name}.`, this.me);
    refreshAttachments(this.s);
  }
  /** Un cambiamento con durata (tipi, forza…), scritto come Mod29. */
  mod(x: Permanent | undefined, m: Mod29, until: 'eot' | 'next' | 'upkeep' | 'perm' = 'eot') { if (x) { become29(this.s, x, m, until, this.me, this.src.id); refreshAttachments(this.s); } }
  /** Effetto rimandato: `text` si esegue allora, con "that creature" = `sub`. */
  later(w: 'end' | 'myEnd' | 'eoc' | 'upkeep' | 'myUpkeep', what: string, sub?: number, o: { sp?: PlayerId; amount?: number; p?: PlayerId } = {}) {
    const e = LATER.has(what) ? [c9('k30l', { s: what })] : eff30(what);
    if (!e) throw new Error(`Testo non capito: ${what}`);
    delay29(this.s, { w, p: o.p ?? this.me, src: this.src, e, text: `${this.src.card.name}: effetto rimandato`, subject: sub ?? this.item.subject, sp: o.sp ?? this.item.subjectPlayer, ...(o.amount !== undefined && { amount: o.amount }) });
  }
  /** Le creature o i permanenti che questa abilità può bersagliare. */
  legal(f: string): Permanent[] { const g = with30(() => filterFrom(f)); if (!g) throw new Error(`Filtro non capito: ${f}`); return pool29(this.s, this.me, this.src, this.item, g as string); }
  exiledWith(): CardObject[] { return this.self ? exiledWith25(this.s, this.self) : []; }
  creatures(p = this.me) { return creaturesOf(this.s, p); }
  gy(sp = '', p = this.me) { return this.pl(p).graveyard.filter((o) => !sp || castSpec16(o, sp)); }
  hand(sp = '', p = this.me) { return this.pl(p).hand.filter((o) => !sp || castSpec16(o, sp)); }
  lib(sp = '', p = this.me) { return this.pl(p).library.filter((o) => !sp || castSpec16(o, sp)); }
  hasKw(x: Permanent | CardObject | undefined, k: string) { return !!x && hasKw('obj' in x ? x.obj : x, k as Keyword); }
  /** "You may cast …" pagandone il costo di mana (stampato): poi `paid` e `free`. */
  castPay(tag: string, o: CardObject, p = this.me) { this.pay(tag, (o.card.faces?.[0]?.manaCost ?? o.card.manaCost ?? '').replace(/\{X\}/g, '') || '{0}', { p, txt: `lanci ${o.card.name}?` }); }
  /** Quel giocatore non può attaccarti in questo turno. */
  noAttackMe(p: PlayerId) { (((st11(this.s).noAtk30 ??= []) as { p: PlayerId; me: PlayerId; t: number }[])).push({ p, me: this.me, t: this.s.turn }); log(this.s, `${this.name(p)} non può attaccare ${this.name()} in questo turno.`, p); }
  /** Manifesta una carta (anche di altri) sotto il tuo controllo. */
  manifest(o: CardObject | undefined, p = this.me): Permanent | undefined { if (!o || !this.takeOut(o)) return undefined; o.faceDown = true; o.token = { power: 2, toughness: 2, colors: [], keywords: [] }; bag(o).manifest18 = true; const x = enterBattlefield(this.s, o, p); log(this.s, `${this.name(p)} manifesta una carta.`, p); refreshAttachments(this.s); return x; }
  /** "Until you exile another card with ~": le carte di prima non si giocano più. */
  unplay() { this.s.impulse10 = (this.s.impulse10 ?? []).filter((x) => x.src23 !== this.src.id); }
  /** Chi controlla l'abilità vince: gli altri perdono. */
  win() { for (const p of this.opps) { this.pl(p).lost = true; this.pl(p).lostReason = `${this.src.card.name}: ${this.name()} vince`; } log(this.s, `${this.name()} vince la partita.`, this.me); }
  get initiative(): PlayerId | undefined { return initiative12(this.s); }
  /** Esilia un permanente finché questo resta sul campo. */
  hold(x: Permanent | undefined) { const me = this.self; if (!x || !this.exile(x)) return; if (me && this.pl(x.obj.owner).exile.includes(x.obj)) (me.holding ??= []).push(x.obj.id); }
  /** La magia dell'evento, invece che nel cimitero, va in esilio (con `time` segnalini tempo: è sospesa). */
  exileOnResolve(time = 0) { const o = this.sub; if (!o || !this.spell) return; bag(o).exSelf20 = this.s.turn; if (time) bag(o).time20 = time; }
  noAttackNext(p: PlayerId) { (((st11(this.s).noAtkN30 ??= []) as { p: PlayerId; me: PlayerId; t: number }[])).push({ p, me: this.me, t: this.s.turn }); }
  isGoaded(x: Permanent): boolean { return !!x.x11?.goad; }
  ungoad(x: Permanent) { if (x.x11) delete x.x11.goad; }
  phase(x: Permanent) { phaseOut(this.s, x); }
  kin(a: CardObject, b: CardObject) { return kin(a, b); }
  roll(sides: number, p = this.me): number { const r = rng(this.s); const v0 = r.int(sides) + 1; saveRng(this.s, r); const v = die31(this.s, p, v0, sides); log(this.s, `${this.name(p)} tira un d${sides}: ${v}.`, p); note(this.s, { e: 'roll', p, n: v, f: String(sides) }); return v; }
  /** Lancia una moneta: vero = vinto. */
  flip(p = this.me): boolean { const r = rng(this.s); const v = r.int(2) === 0; saveRng(this.s, r); log(this.s, `${this.name(p)} lancia una moneta e ${v ? 'vince' : 'perde'} il lancio.`, p); note(this.s, { e: 'coin', p, f: v ? 'win' : 'lose' }); return v; }
  noAttackPw(p: PlayerId) { this.noAttackMe(p); }
  /** Esilia una carta con `n` segnalini tempo: è sospesa. */
  suspend(o: CardObject | undefined, n: number) { if (!o || !this.put(o, 'exile')) return; (this.s.suspended ??= []).push({ player: o.owner, obj: o.id, time: n }); log(this.s, `${o.card.name} è sospesa (${n} segnalini tempo).`, o.owner); }
  /** Copia la magia dell'evento con un altro bersaglio (se è legale). */
  copyAt(ids: number[], p = this.me, it: StackItem | undefined = this.spell) {
    if (!it) return;
    const need = it.effects.filter(effectNeedsTarget);
    const ts: TargetRef[] = (it.targets ?? []).map((t, i) => (t.kind === 'perm' ? { kind: 'perm' as const, id: ids[Math.min(i, ids.length - 1)] } : t));
    if (need.length && !need.every((e, i) => !ts[i] || legalTargets(this.s, p, e, it.source).some((x) => sameTarget(x, ts[i])))) return;
    const cp: StackItem = { ...it, id: this.s.nextId++, controller: p, copy: true, castFree: true, text: `Copia di ${it.source.card.name}`, targets: ts };
    pushStack(this.s, cp);
    log(this.s, `${this.name(p)} copia ${it.source.card.name}.`, p);
    notePerm(this.s, 'copy', { obj: it.source, controller: p });
  }
  /** Gira a faccia in su senza pagare. */
  faceUp(x: Permanent | undefined) { if (!x?.obj.faceDown || D32.upAsk?.(this.s, x.controller, x, true)) return; x.obj.faceDown = undefined; x.obj.token = undefined; log(this.s, `${this.name(x.controller)} gira a faccia in su ${nm(this.s, x.obj)}.`, x.controller); D32.up?.(this.s, x); refreshAttachments(this.s); fireTriggers(this.s, 'faceUp16', [x]); fireWatchers(this.s, 'anyFaceUp18', x); }
  energy(n: number, p = this.me) { if (n > 0) resolveEffects(this.s, p, this.src, [{ kind: 'energy', n }], [], this.item); }
  rad(p: PlayerId, n: number) { const b = bag(this.pl(p)); b.rad22 = Number(b.rad22 ?? 0) + n; log(this.s, `${this.name(p)} riceve ${n} segnalini radiazione.`, p); }
  /** Mana speso per lanciare la magia dell'evento. */
  get spent(): number { return Number(this.sub?.x11?.spent21 ?? 0); }
  refresh() { refreshAttachments(this.s); }
}
export const isPerm = (o: CardObject) => !isType(o, 'Instant') && !isType(o, 'Sorcery');
export const IS = (o: CardObject) => isType(o, 'Instant') || isType(o, 'Sorcery');
const CT = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Land', 'Planeswalker', 'Sorcery', 'Kindred'];
export const types = (o: CardObject) => CT.filter((t) => isType(o, t));
export const share = (a: CardObject, b: CardObject) => types(a).some((t) => isType(b, t));
/** Hanno un tipo di creatura in comune. */
export const kin = (a: CardObject, b: CardObject) => { const sub = (o: CardObject) => (isCreature(o) || isType(o, 'Creature') ? (typeLine(o).split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter((w) => w && !/^(?:Equipment|Vehicle|Food|Clue|Treasure|Aura|Saga|Shrine)$/.test(w)) : []); return sub(a).some((t) => hasSubtype(b, t)) || sub(b).some((t) => hasSubtype(a, t)); };
const hasAura = (o: CardObject) => /\bAura\b/.test(o.card.faces?.[0]?.typeLine ?? o.card.typeLine);
export { cmcOf, isCreature, isLand, isType, w9st, power, toughness, opponents, nm };

defineTest29('onlyMe30', ({ state, w, ev }) => { const t = state.stack.find((i) => i.source.id === ev.o && (i.kind === 'spell' || i.castFree))?.targets ?? []; return t.length > 0 && t.every((y) => y.kind === 'perm' && y.id === w.obj.id); });

/** Effetti rimandati scritti a mano: `L30('id', fn)` e poi `c.later('end', 'id', …)`. */
const LATER = new Map<string, Fn>();
export function L30(id: string, fn: Fn) { LATER.set(id, fn); }
defineEffect({
  id: 'k30l',
  resolve: ({ state, player, source, e, item }) => { LATER.get(String(e.s))?.(new Ctx(state, player, source, item ?? { id: -1, kind: 'trigger', source, controller: player, effects: [], text: '' }, { k: String(e.s), v: {}, a: {} }, undefined)); return true; },
});

L30('torna30', (c) => { if (c.sub && !c.subP) c.bf(c.sub); });
L30('graveBetrayal', (c) => { const o = c.sub; if (!o || !c.s.players.some((q) => q.graveyard.includes(o))) return; const x = c.bf(o, c.me, { ctr: ['+1/+1', 1] }); c.mod(x, { subs: ['Zombie'], keep: true, keepSubs: true, cols: 'B', keepCols: true }, 'perm'); });

// ————— Esecuzione dei passi —————

const STEPS = new Map<string, Part[]>();
/** Il passo scritto nell'effetto (`s` = chiave§numero§ultimo). */
export const step31 = (e: { s?: string }): Part | undefined => { const [k, i] = String(e.s).split('§'); return STEPS.get(k)?.[Number(i)]; };
const run = {
  resolve: ({ state, player, source, e, target, item }: { state: GameState; player: PlayerId; source: CardObject; e: Effect & { s?: string; target?: string }; target: TargetRef | undefined; item: StackItem | undefined }) => {
    const [key, si, last] = String(e.s).split('§');
    const i = Number(si);
    const fs = frames(state, source.id);
    if (i === 0) { fs.push({ k: key, v: {}, a: {} }); if (fs.length > 8) fs.shift(); }
    let f = fs[fs.length - 1];
    if (!f || f.k !== key) fs.push((f = { k: key, v: {}, a: {} }));
    const st = STEPS.get(key)?.[i];
    if (st && !f.stop) {
      const it = item ?? ({ id: -1, kind: 'trigger', source, controller: player, effects: [], text: '' } as StackItem);
      const tg = typeof st === 'object';
      const ok = !tg || (!!target && legalTargets(state, player, e as Effect, source).some((x) => sameTarget(x, target)));
      if (tg && !ok && !st.opt) f.stop = true;
      else {
        const c = new Ctx(state, player, source, it, f, ok ? target : undefined);
        if (typeof st === 'string') c.do(st); else if (tg) st.fn(c); else st(c);
      }
    }
    if (last === '1') { const k = fs.indexOf(f); if (k >= 0) fs.splice(k, 1); if (!fs.length) delete (st11(state).k30 as Record<number, unknown>)[source.id]; }
    return true;
  },
  pick: ({ state, choice, picks, ids, src }: { state: GameState; choice: { why: string }; picks: number[]; ids: number[]; src: CardObject | undefined }) => {
    const [, k, tag] = choice.why.split(':');
    const f = src && [...frames(state, src.id)].reverse().find((x) => x.k.replaceAll(':', '¦') === k);
    if (f) f.a[tag] = { i: [...picks], id: picks.map((i) => ids[i]).filter((x) => x !== undefined) };
    return true;
  },
};
defineEffect({ id: 'k30', ...run } as never);
defineEffect({ id: 'k30m', ...run } as never);
defineEffect({ id: 'k30t', ...run } as never);
aim29('mine', 'k30m');
aim29('theirs', 'k30t');
void AIM29;

/** I passi diventano effetti del copione. `undefined` se una frase o un filtro non si capisce. */
export function compile(key: string, parts: Part[]): Effect[] | undefined {
  STEPS.set(key, parts);
  const out: Effect[] = [];
  for (const [i, p] of parts.entries()) {
    const s = `${key}§${i}§${i === parts.length - 1 ? 1 : 0}`;
    if (typeof p === 'string') { const e = eff30(p); if (!e || e.some(effectNeedsTarget)) return undefined; out.push(c9('k30', { s })); }
    else if (typeof p === 'function') out.push(c9('k30', { s }));
    else {
      const f = /^(?:player|opponent|any|spell)$/.test(p.f) ? p.f : filterFrom(p.f);
      if (!f) return undefined;
      const aim = p.aim ?? (/you control/.test(p.f) ? 'mine' : /opponent|don't control/.test(p.f) ? 'theirs' : undefined);
      out.push(c9(aim === 'mine' ? 'k30m' : aim === 'theirs' ? 'k30t' : 'k30', { target: f, s } as never));
    }
  }
  return out;
}

// ————— Carte —————

interface Entry { start: string; key: string; parts?: Part[]; lines?: string[]; head?: Head[] }
/** Una testa letta dal motore, oppure un evento del registro del turno con una prova a mano. */
type Head = string | (K28 & { ok?: HeadOk });
export interface HeadCtx { s: GameState; ev: Ev; w: Permanent; me: PlayerId; x: Permanent | undefined; o: CardObject | undefined; is(sp: string): boolean; first(ok?: (e: Ev) => boolean): boolean; it: StackItem | undefined }
type HeadOk = (h: HeadCtx) => boolean;
export const OKS = new Map<string, HeadOk>();
export const headOk30 = (k: string, ok: HeadOk): void => { OKS.set(k, ok); };
defineTest29('t30', ({ state, w, r, ev, perm }) => {
  const o = perm?.obj ?? (ev.c ? ({ id: ev.o ?? -1, card: ev.c, owner: ev.ow ?? ev.p, isCommander: !!ev.cmd } as CardObject) : undefined);
  const it = state.stack.find((i) => i.source.id === ev.o && (i.kind === 'spell' || i.castFree));
  return !!OKS.get(String(r))?.({ s: state, ev, w: w as Permanent, me: w.controller, x: perm, o: it?.source ?? o, it, is: (sp) => (perm ? permSpec18(perm, sp, w.obj.id) : !!o && castSpec16(it?.source ?? o, sp)), first: (ok) => log28(state).ev.filter((y) => y.e === ev.e && (ok ? ok(y) : y.p === ev.p)).length === 1 });
});
const ENTRIES = new Map<string, Entry[]>();
export const names30 = () => [...ENTRIES.keys()];
export const texts30 = () => [...STEPS.values()].flat().filter((x): x is string => typeof x === 'string');
/** Dai moduli `w31-*`: le carte scritte con `K` valgono solo nella quinta lettura (non riaprono le vecchie letture sbagliate). */
let ONDA = 30;
export const onda31 = (): void => { ONDA = 31; };
const add = (k: string, e: Omit<Entry, 'start' | 'key'>) => {
  const i = k.indexOf('|');
  const name = i < 0 ? k : k.slice(0, i);
  const l = ENTRIES.get(name) ?? [];
  if (!l.length) { ENTRIES.set(name, l); if (ONDA === 31) defineCleared31(name); else defineCleared30(name); }
  l.push({ start: i < 0 ? '' : k.slice(i + 1), key: k.replaceAll('§', ''), ...e });
};
/** `'Nome'` o `'Nome|inizio della riga'` (serve se la carta ha più inneschi). `{ h }`: la testa da leggere al posto di quella scritta. */
export function K(k: string, ...parts: (Part | { h: Head | Head[] })[]) {
  const h = typeof parts[0] === 'object' && 'h' in parts[0] ? (parts.shift() as { h: Head | Head[] }).h : undefined;
  add(k, { parts: parts as Part[], ...(h && { head: Array.isArray(h) ? h : [h] }) });
}
const ALSO = new Map<string, { h: Head; parts: Part[] }[]>();
/** Un innesco in più che serve a una carta già scritta con `K` ("When you cast a spell this way, …"). */
export function also(name: string, h: Head, ...parts: Part[]) { ALSO.set(name, [...(ALSO.get(name) ?? []), { h, parts }]); }
/** Righe già comprese nell'innesco scritto con `K` (i punti di un elenco, i risultati di un dado). */
export function N(name: string, ...starts: string[]) { for (const x of starts) add(`${name}|${x}`, {}); }
export function R(k: string, ...lines: string[]) { add(k, { lines }); }

const strip = (l: string) => l.replace(/^[A-Z][^—\n".]{1,40} — (?=When|At|\{|[A-Z~])/, '');
const TRIG = /^(?:When|Whenever|At|After|The first time) /;
let BUSY = false;
/** Il copione di una riga con l'effetto finto "draw a card": serve per la testa e per i limiti. */
function shell(line: string, head?: string): { s: CardScript; g?: string } | undefined {
  const once = /This ability triggers only once each turn\.?$/.test(line) ? ' This ability triggers only once each turn.' : '';
  const heads: string[] = [];
  if (head) heads.push(head);
  else if (TRIG.test(line)) { for (let i = line.indexOf(', '); i > 0; i = line.indexOf(', ', i + 1)) heads.push(line.slice(0, i)); }
  else { const m = /^([^":]+): /.exec(line); if (m) heads.push(m[1]); }
  for (const h of heads) {
    const act = !TRIG.test(h);
    const tries: string[] = [];
    // "If X" subito dopo la testa: la condizione vale all'innesco e quando si risolve.
    if (!act && !head && line.startsWith(`${h}, if `)) {
      const r = line.slice(h.length + 5);
      for (let i = r.indexOf(', '); i > 0; i = r.indexOf(', ', i + 1)) {
        const g = cond18(r.slice(0, i));
        const s = g && shell(`${h}, draw a card.${once}`, h);
        if (s) return { ...s, g };
      }
    }
    const rest = line.slice(h.length + 2);
    if (!act && !head) {
      const m = /^if /.exec(rest);
      if (m) { for (let i = rest.indexOf(', '); i > 0; i = rest.indexOf(', ', i + 1)) tries.push(`${h}, ${rest.slice(0, i)}, draw a card.${once}`); }
      else tries.push(`${h}, draw a card.${once}`);
    } else tries.push(act ? `${h}: Draw a card.${/ Activate only as a sorcery\.?$/.test(line) ? ' Activate only as a sorcery.' : ''}` : `${h}, draw a card.${once}`);
    for (const t of tries) {
      const s = sub16(t, false);
      if (!s) continue;
      const list = act ? s.activated : s.triggers;
      if (!list.length || (act ? s.triggers : s.activated).length || !list.every((x) => x.effects.filter((e) => e.kind === 'draw' && e.n === 1).length === 1 && x.effects.every((e) => (e.kind === 'draw' && e.n === 1) || (e.kind === 'c9' && e.id === 'gate18')))) continue;
      return { s };
    }
  }
  return undefined;
}
export const debug30 = { shell: (l: string) => shell(l) };

/** Aggiunge al copione tutto quello che c'è nell'altro. */
function merge(a: Record<string, unknown>, b: Record<string, unknown>) {
  for (const [k, v] of Object.entries(b)) {
    if (k === 'unsupported' || v === undefined || v === false) continue;
    const w = a[k];
    if (Array.isArray(v)) a[k] = [...((w as unknown[]) ?? []), ...v];
    else if (v instanceof Set) a[k] = new Set([...((w as Set<unknown>) ?? []), ...v]);
    // Regole già scritte come testo (liste JSON, o voci precedute da ";"): si aggiungono, non si sostituiscono.
    else if (typeof v === 'string' && typeof w === 'string' && v.startsWith('[') && w.startsWith('[')) a[k] = JSON.stringify([...(JSON.parse(w) as unknown[]), ...(JSON.parse(v) as unknown[])]);
    else if (typeof v === 'string' && typeof w === 'string' && v.startsWith(';') && w.startsWith(';')) a[k] = w + v;
    else if (v && typeof v === 'object' && w && typeof w === 'object') merge(w as Record<string, unknown>, v as Record<string, unknown>);
    else a[k] = v;
  }
}

/** Una riga di una carta scritta con `K`, `R`, `N` (esportata per i gruppi dell'ondata 31, che la provano per prima). */
export function rigaK(script: CardScript, line: string): boolean {
  if (BUSY) return false;
  const name = cur29()?.name;
  if (!name) return false;
  const mine = [...(ENTRIES.get(name) ?? (name.includes(' // ') ? name.split(' // ').flatMap((n) => ENTRIES.get(n) ?? []) : [...ENTRIES].filter(([k]) => k.includes(' // ') && k.split(' // ').includes(name)).flatMap(([, v]) => v)))];
  // Ondata 31: "except it has this ability": la riga conservata (l'ultima) è quella dell'altra carta.
  const kid = mine.length ? undefined : cur29()!.id.split(':k30:')[1];
  if (kid && line.length > 9 && cur29()!.oracleText.split('\n').at(-1)!.includes(line.slice(0, -1))) mine.push(...(ENTRIES.get(kid) ?? []));
  mine.unshift(...(ENTRIES.get('*') ?? []));
  if (!mine.length) return false;
  const l = strip(line);
  const e = mine.find((x) => (x.start ? line.startsWith(x.start) || l.startsWith(x.start) : TRIG.test(l)));
  if (!e) return false;
  if (!e.parts && !e.lines) return true;
  BUSY = true;
  try {
    const extra = ALSO.get(e.key.split('|')[0]);
    if (extra) for (const [i, a] of extra.entries()) {
      const fx = compile(`${e.key}+${i}`, a.parts);
      const { ok, ...k } = a.h as K28 & { ok?: HeadOk };
      if (ok) OKS.set(`${e.key}+${i}`, ok);
      if (!fx) return false;
      const text = `(${name}: resto dell'abilità ${i + 1})`;
      if (!script.triggers.some((t) => t.text === text)) script.triggers.push({ event: 'log28', filter: { whose: 'any', k28: { ...k, ...(ok && { x29: { ...k.x29, t30: `${e.key}+${i}` } }) } }, effects: fx, text, supported: true } as never);
    }
    if (e.lines) {
      const out = e.lines.map((x) => sub16(x, false));
      if (out.some((s) => !s)) return false;
      for (const x of out as CardScript[]) merge(script as never, x as never);
      return true;
    }
    const fx = compile(e.key, e.parts!);
    if (!fx) return false;
    const once = /This ability triggers only once each turn\.?$/.test(l);
    if (e.head) {
      // La riga può arrivare già divisa in due ("Whenever A or B, X"): le teste scritte valgono per tutta, una volta sola.
      if (script.triggers.some((t) => t.text.slice(-40) === line.slice(-40) && JSON.stringify(t.effects) === JSON.stringify(fx))) return true;
      const ts: CardScript['triggers'] = [];
      for (const [i, h] of e.head.entries()) {
        if (typeof h === 'string') {
          const s = shell(once ? `${h}, x. This ability triggers only once each turn.` : `${h}, x.`, h);
          if (!s) return false;
          for (const t of s.s.triggers) ts.push({ ...t, effects: t.effects.flatMap((x) => (x.kind === 'draw' ? fx : [x])), text: line });
        } else {
          const { ok, ...k } = h;
          if (ok) OKS.set(`${e.key}#${i}`, ok);
          ts.push({ event: 'log28', filter: { whose: 'any', ...(once && { once: true }), k28: { ...k, ...(ok && { x29: { ...k.x29, t30: `${e.key}#${i}` } }) } }, effects: fx, text: line, supported: true } as never);
        }
      }
      script.triggers.push(...ts);
      return true;
    }
    const sh = shell(l.replace(/ Do this only once each turn\.?$/, ''));
    if (!sh) return false;
    const swap = (es: Effect[]) => es.flatMap((x) => (x.kind === 'draw' ? fx : [x]));
    for (const t of sh.s.triggers) script.triggers.push({ ...t, ...(sh.g && { gate9: sh.g }), effects: [...(sh.g ? [c9('gate18', { s: sh.g })] : []), ...swap(t.effects)], text: line });
    for (const a of sh.s.activated) script.activated.push({ ...a, effects: swap(a.effects) });
    return true;
  } finally { BUSY = false; }
}
export const first30 = rigaK;
defineFirstLine(rigaK);

const SENT = new Map<string, { key: string; parts: Part[] }>();
const SKEY = new Map<string, string>();
/** Un testo d'effetto intero (un modo, l'effetto di un'attivata), scritto com'è sulla carta, col punto finale. */
export function S(text: string, ...parts: Part[]) { const k = `K30 frase ${SENT.size}`; SKEY.set(text.trim(), k); SENT.set(k, { key: k, parts }); }
export const fraseS = (t: string): string => (BUSY && !t.startsWith('W31 ') ? t : SKEY.get(t.trim()) ?? SKEY.get(`${t.trim()}.`) ?? t);
export const corpoS = (s: string): Effect[] | undefined => { const d = SENT.get(s); return d && compile(d.key, d.parts); };
definePre29(fraseS);
defineFirst29(corpoS);
void exc23Card; void creaturesOf; void spec16Ok;
