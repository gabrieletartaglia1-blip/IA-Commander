/**
 * Ondata 31, area "statics1": mattoni comuni.
 *
 * - `L(riga, f)`     una riga esatta: `f` scrive nel copione;
 * - `W(riga, …righe)` una riga esatta detta con altre righe che il motore capisce già;
 * - `C31`, `N31`     una condizione o un numero scritti a mano, legati al loro testo;
 * - `P31`            effetti continui calcolati da una funzione;
 * - `D31`            regole sul danno, `Q31` regole sulla pescata (statiche con `rule31`, a tempo con `time31`).
 * Le regole a tempo stanno in `state.x11.tm31`: solo dati, la funzione si ritrova dal nome.
 */
import { list27, sub16, with31 } from '../abilities.ts';
import type { CardScript, Effect, EquipBonus } from '../abilities.ts';
import { effectNeedsTarget, parseEffects, withX } from '../abilities.ts';
import { askOpt10, bag, cmcOf, hasKw, costOf, enterBattlefield, findPerm, hasSubtype, isCreature, isLand, isType, permSpec18, scriptX29, inRes31, lifeLost, log, nm, pay, pushStack, refreshAttachments, resolveEffects, st11, toughness } from '../game.ts';
import { type ManaCost, parseCost, planPayment } from '../mana.ts';
import type { Card } from '@iac/cards';
import { D32, named32 } from './w32-d-hook.ts';
import { gainLife, loseLife } from './life.ts';
import { rules28 } from './restrict.ts';
import { tokenCard } from './tokens.ts';
import { type Ev, note } from './turn-log.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { defineCond, defineCount, defineEffect, defineFirstLine } from './w31-reg-statics.ts';
import { rules30 } from './w30-statics-lib.ts';
import { Ctx, type Fn, type Part, S } from './w30-trigother-lib.ts';

const norm = (s: string) => s.trim().replace(/\.$/, '');
const LINES = new Map<string, (script: CardScript, isSpell: boolean) => boolean>();
let BUSY = '';
defineFirstLine((script, line, isSpell) => {
  const k = norm(line);
  if (BUSY === k) return false;
  const f = LINES.get(k) ?? (k.includes('Ξ') ? LINES.get(k.replaceAll('Ξ', '~')) : undefined) ?? LINES.get(k.replace(/^[A-Z][^—".]{1,45} — /, ''));
  return f ? f(script, isSpell) : false;
});
/** Una riga esatta: `f` scrive nel copione (se ritorna `false` la riga resta scoperta). */
export function L(text: string, f: (script: CardScript, isSpell: boolean) => unknown) { LINES.set(norm(text), (s, i) => f(s, i) !== false); }
export function merge31(a: Record<string, unknown>, b: Record<string, unknown>) {
  for (const [k, v] of Object.entries(b)) {
    if (k === 'unsupported' || v === undefined || v === false) continue;
    const w = a[k];
    if (Array.isArray(v)) a[k] = [...((w as unknown[]) ?? []), ...v];
    else if (v instanceof Set) a[k] = new Set([...((w as Set<unknown>) ?? []), ...v]);
    else if (typeof v === 'string' && typeof w === 'string' && v.startsWith('[') && w.startsWith('[')) a[k] = JSON.stringify([...(JSON.parse(w) as unknown[]), ...(JSON.parse(v) as unknown[])]);
    else if (v && typeof v === 'object' && w && typeof w === 'object') merge31(w as Record<string, unknown>, v as Record<string, unknown>);
    else a[k] = v;
  }
}
/** Legge altre righe dentro il copione. */
export function read31(script: CardScript, isSpell: boolean, lines: string[]): boolean {
  const out = lines.map((x) => sub16(x, isSpell));
  if (out.some((s) => !s)) return false;
  for (const x of out as CardScript[]) merge31(script as never, x as never);
  return true;
}
export function W(text: string, ...lines: string[]) {
  const k = norm(text);
  LINES.set(k, (script, isSpell) => { const was = BUSY; BUSY = k; try { return read31(script, isSpell, lines); } finally { BUSY = was; } });
}
/** Righe che per il motore non cambiano nulla (informazioni che l'IA o il registro danno già). */
export function Z(...texts: string[]) { for (const t of texts) L(t, () => true); }
export const testi31 = () => [...LINES.keys()];

// ————— condizioni, numeri —————
type Who = { state: GameState; me: PlayerId; perm: Permanent | undefined };
const CONDS = new Map<string, (x: Who) => boolean>();
export function C31(text: string, f: (x: Who) => boolean) { CONDS.set(text, f); }
defineCond<{ k: string }>({ id: 'c31', read: (c) => (CONDS.has(c) ? { k: c } : undefined), open: ({ state, player, r, perm }) => CONDS.get(r.k)?.({ state, me: player, perm: perm as Permanent | undefined }) ?? false });
const NUMS = new Map<string, (x: { state: GameState; me: PlayerId; src: CardObject | undefined }) => number>();
export function N31(text: string, f: (x: { state: GameState; me: PlayerId; src: CardObject | undefined }) => number) { NUMS.set(text, f); }
defineCount<{ k: string }>({ id: 'nST31', read: (c) => (NUMS.has(c) ? { k: c } : undefined), value: ({ state, player, r, source }) => NUMS.get(r.k)?.({ state, me: player, src: source }) ?? 0 });

// ————— regole statiche con una funzione —————
export type Add31 = (x: Permanent, b: Partial<EquipBonus>) => void;
interface Rule31 { id: string; d?: any }
const ST = new Map<string, (state: GameState, w: Permanent, add: Add31, d: any) => void>();
/** Effetto continuo: `f` si chiama a ogni ricalcolo. */
export function P31(id: string, f: (state: GameState, w: Permanent, add: Add31, d: any) => void) { ST.set(id, f); return (script: CardScript, d?: unknown) => rule31(script, 'st31', id, d); }
export const rule31 = (script: CardScript, key: string, id: string, d?: unknown): true => list27(script, key, { id, ...(d !== undefined && { d }) });
export function statics31(state: GameState, add: (id: number, b: EquipBonus) => void) {
  const put: Add31 = (x, b) => add(x.obj.id, { power: 0, toughness: 0, keywords: [], ...b });
  for (const [w, r] of rules30<Rule31>(state, 'st31')) ST.get(r.id)?.(state, w, put, r.d);
  // Quelle a tempo: `w` è la fonte se c'è ancora, altrimenti un permanente finto di chi le ha create.
  for (const r of timed31(state, 'st')) ST.get(r.id)?.(state, findPerm(state, r.src) ?? ({ obj: src31(state, r.src, r.nm), controller: r.ctl, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false } as Permanent), put, r.d);
}

// ————— regole a tempo —————
export interface Time31 { id: string; k: 'dmg' | 'draw' | 'tok' | 'st' | 'x'; ctl: PlayerId; src: number; turn: number; until: 'turn' | 'next' | 'bf' | 'once'; d?: any; nm: string }
export const timed31 = (state: GameState, k?: Time31['k']): Time31[] => {
  const l = st11(state).tm31 as unknown as Time31[] | undefined;
  if (!l?.length) return [];
  const live = l.filter((r) => (r.until === 'turn' || r.until === 'once' ? r.turn === state.turn : r.until === 'next' ? r.turn === state.turn || state.active !== r.ctl : !!findPerm(state, r.src)));
  if (live.length !== l.length) st11(state).tm31 = live as never;
  return k ? live.filter((r) => r.k === k) : live;
};
export function time31(state: GameState, r: Omit<Time31, 'turn'>) { ((st11(state).tm31 ??= [] as never) as unknown as Time31[]).push({ ...r, turn: state.turn }); }
export function end31(state: GameState, r: Time31) { st11(state).tm31 = ((st11(state).tm31 ?? []) as unknown as Time31[]).filter((x) => x !== r) as never; }

// ————— danno —————
export interface Dmg31 { state: GameState; src: CardObject; target: TargetRef; /** Il permanente che lo subisce. */ tp: Permanent | undefined; /** Chi lo subisce, o chi controlla il permanente. */ vic: PlayerId; /** Chi controlla la fonte. */ by: PlayerId; n: number; combat: boolean; /** Non si può prevenire. */ np: boolean; me: PlayerId; w: Permanent | undefined; d: any; r?: Time31; dt: boolean; ll: PlayerId | undefined }
type DmgF = (x: Dmg31) => number | void;
const DMG = new Map<string, { f: DmgF; late: number }>();
/** Una regola sul danno: ritorna quanto ne resta. `late`: 0 quantità, 1 prevenzione o spostamento. */
export function D31(id: string, f: DmgF, late = 0) { DMG.set(id, { f, late }); return (script: CardScript, d?: unknown) => rule31(script, 'dmg31', id, d); }
let DEPTH = 0;
export const deep31 = (f: () => void) => { DEPTH++; try { f(); } finally { DEPTH--; } };
export function damage31(state: GameState, src: CardObject, target: TargetRef, n: number, combat: boolean, np: boolean, dt: boolean, ll: PlayerId | undefined): number {
  if (DEPTH > 4 || n <= 0) return n;
  const st = rules30<Rule31>(state, 'dmg31'), tm = timed31(state, 'dmg');
  if (!st.length && !tm.length) return n;
  const tp = target.kind === 'perm' ? findPerm(state, target.id) : undefined;
  if (target.kind === 'perm' && !tp) return n;
  const vic = tp ? tp.controller : (target.id as PlayerId);
  const by = findPerm(state, src.id)?.controller ?? state.stack.find((s) => s.source.id === src.id)?.controller ?? src.owner;
  const all = [...st.map(([w, r]) => ({ id: r.id, d: r.d, w: w as Permanent | undefined, me: w.controller, r: undefined as Time31 | undefined })), ...tm.map((r) => ({ id: r.id, d: r.d, w: findPerm(state, r.src), me: r.ctl, r: r as Time31 | undefined }))];
  for (const a of all.sort((p, q) => (DMG.get(p.id)?.late ?? 0) - (DMG.get(q.id)?.late ?? 0))) {
    if (n <= 0) return 0;
    if (a.w && !a.r && !state.battlefield.includes(a.w) && a.w.obj.card.typeLine !== 'Emblem') continue;
    const v = DMG.get(a.id)?.f({ state, src, target, tp, vic, by, n, combat, np, me: a.me, w: a.w, d: a.d, dt, ll, ...(a.r && { r: a.r }) });
    if (typeof v === 'number') n = Math.max(0, v);
  }
  return n;
}

// ————— pescata —————
export interface Draw31 { state: GameState; p: PlayerId; /** Carte già pescate in questo turno. */ drawn: number; /** La prima della sottofase di acquisizione. */ exempt: boolean; me: PlayerId; w: Permanent | undefined; d: any; r?: Time31 }
const DRAW = new Map<string, (x: Draw31) => boolean>();
/** Una regola sulla pescata: `true` = sostituita. */
export function Q31(id: string, f: (x: Draw31) => boolean) { DRAW.set(id, f); return (script: CardScript, d?: unknown) => rule31(script, 'draw31', id, d); }
const DBUSY = new Set<string>();
export function draw31(state: GameState, p: PlayerId, exempt: boolean, drawn: number): boolean {
  const st = rules30<Rule31>(state, 'draw31'), tm = timed31(state, 'draw');
  if (!st.length && !tm.length) return false;
  for (const a of [...st.map(([w, r]) => ({ id: r.id, d: r.d, w: w as Permanent | undefined, me: w.controller, k: `${w.obj.id}`, r: undefined as Time31 | undefined })), ...tm.map((r) => ({ id: r.id, d: r.d, w: findPerm(state, r.src), me: r.ctl, k: `t${r.src}:${r.id}`, r: r as Time31 | undefined }))]) {
    // Una sostituzione non si applica due volte allo stesso evento.
    if (DBUSY.has(a.k)) continue;
    DBUSY.add(a.k);
    try { if (DRAW.get(a.id)?.({ state, p, drawn, exempt, me: a.me, w: a.w, d: a.d, ...(a.r && { r: a.r }) })) return true; } finally { DBUSY.delete(a.k); }
  }
  return false;
}

/** Un contesto con gli attrezzi delle carte a passi (niente domande: qui si è a metà di un evento). */
export const ctx31 = (state: GameState, me: PlayerId, src: CardObject, item?: Partial<StackItem>): Ctx => new Ctx(state, me, src, { id: -1, kind: 'trigger', source: src, controller: me, effects: [], text: '', ...item }, { k: 'x31', v: {}, a: {} }, undefined);
const READ = new Map<string, Effect[] | undefined>();
export function eff31(text: string): Effect[] | undefined { if (!READ.has(text)) READ.set(text, with31(() => parseEffects(text))); return READ.get(text); }
/** Esegue un testo inglese senza bersagli. */
export function run31(state: GameState, me: PlayerId, src: CardObject, text: string) {
  const e = eff31(text);
  if (!e || e.some(effectNeedsTarget)) throw new Error(`Testo non capito: ${text}`);
  resolveEffects(state, me, src, structuredClone(e) as Effect[], []);
}
export const src31 = (state: GameState, id: number, nm: string): CardObject => findPerm(state, id)?.obj ?? ({ id, card: { name: nm, typeLine: 'Enchantment', oracleText: '', manaCost: '' }, owner: 0, isCommander: false } as unknown as CardObject);
export type { Fn };

// ————— mentre entra, inneschi in più, provocazione, costi, mana —————
export interface Ask31 { options: string[]; ids?: number[]; min?: number; max?: number; ai: number[]; txt: string }
type EntF = (state: GameState, x: Permanent, d: any, ask: (o: Ask31) => void) => void;
type EntP = (state: GameState, x: Permanent, ids: number[], picks: number[], d: any) => void;
const ENT = new Map<string, { f: EntF; pick?: EntP }>();
/** Una cosa da fare mentre ~ entra; le scelte tornano a `pick`. */
export function E31(id: string, f: EntF, pick?: EntP) { ENT.set(id, { f, ...(pick && { pick }) }); return (script: CardScript, d?: unknown) => rule31(script, 'ent31', id, d); }
const ents = (x: Permanent): Rule31[] => rules28<Rule31>(x, 'ent31');
export function enter31(state: GameState, x: Permanent) {
  if (!x.obj.faceDown && isCreature(x.obj) && rules30<object>(state, 'tapIn31').some(([w]) => w.x11?.odd30 && (w.x11.odd30 === 'odd') !== (cmcOf(x.obj) % 2 === 1))) x.tapped = true;
  if (x.obj.token || x.obj.faceDown) return;
  ents(x).forEach((r, i) => ENT.get(r.id)?.f(state, x, r.d, (o) => { if (o.options.length) askOpt10(state, x.controller, x.obj, { why: 'e31', options: o.options, min: o.min ?? 1, max: o.max ?? 1, ai: o.ai, n: i, ...(o.ids && { ids: o.ids }) }, o.txt); }));
}
defineEffect({ id: 'e31', resolve: () => true, pick: ({ state, choice, picks, ids, src }) => { const x = src && findPerm(state, src.id); const r = x && ents(x)[choice.n ?? 0]; if (x && r) { ENT.get(r.id)?.pick?.(state, x, picks.map((i) => ids[i]).filter((v) => v !== undefined), picks, r.d); refreshAttachments(state); } return true; } });

type Extra = (x: { state: GameState; w: Permanent; item: StackItem; src: CardObject; event: string; cause: CardObject | undefined; d: any }) => number | boolean;
const EXTRA = new Map<string, Extra>();
/** "That ability triggers an additional time": quante volte in più. */
export function X31(id: string, f: Extra) { EXTRA.set(id, f); return (script: CardScript, d?: unknown) => rule31(script, 'extra31', id, d); }
export function extra31(state: GameState, item: StackItem, event: string, cause: CardObject | undefined): number {
  return rules30<Rule31>(state, 'extra31', item.controller).reduce((n, [w, r]) => n + Number(EXTRA.get(r.id)?.({ state, w, item, src: item.source, event, cause, d: r.d }) ?? 0), 0);
}
/** "Other creatures with the same name as ~ are goaded." */
export const goad31 = (state: GameState, p: Permanent): PlayerId | undefined => rules30<object>(state, 'goad31').find(([w]) => w !== p && named32(p.obj, w.obj.card.name))?.[0].controller;
/** Trinisphere: niente costa meno di tre mana. */
export const COST31: ((state: GameState, obj: CardObject, c: ManaCost, targets: TargetRef[] | undefined) => ManaCost)[] = [];
export function cost31(state: GameState, obj: CardObject, c: ManaCost, noDelve: () => ManaCost, targets?: TargetRef[]): ManaCost {
  for (const f of COST31) c = f(state, obj, c, targets);
  if (!rules30<object>(state, 'tri31').some(([w]) => !w.tapped)) return c;
  const n = (x: ManaCost) => x.generic + x.pips.length;
  if (n(c) >= 3) return c;
  const full = n(noDelve());
  return full >= 3 ? c : { ...c, generic: c.generic + 3 - full };
}
/** Chi TAPpa per mana una terra con un costo in più ("cost an additional 1 life to activate"). */
export function tap31(state: GameState, player: PlayerId, x: Permanent) {
  if (rules28<object>(x, 'manaLife31').length) { loseLife(state, player, 1); lifeLost(state, player); }
}
export const noLoss31 = (state: GameState, p: PlayerId): boolean => rules30<{ k: string }>(state, 'noLoss31', p).some(([w, r]) => r.k !== 'mon' || state.monarch === w.controller);
export function radGain31(state: GameState, p: PlayerId, n: number): boolean { if (!rules30<object>(state, 'rad31', p).length) return false; if (n > 0) gainLife(state, p, n); return true; }
/** Le pedine creatura di chi controlla il Master non si sacrificano né si esiliano per le sue abilità innescate. */
export function noExile31(state: GameState, x: Permanent): boolean {
  if (!(x.obj.token || x.obj.isToken) || !isCreature(x.obj) || !rules30<object>(state, 'keepTok31', x.controller).length) return false;
  const it = inRes31();
  return !!it && it.kind === 'trigger' && it.controller === x.controller;
}
/** Myriad: "Exile the tokens at end of combat" non può farlo; l'abilità ci prova una volta sola. */
export function keepMyr31(state: GameState, x: Permanent): boolean { if (!rules30<object>(state, 'keepTok31', x.controller).length) return false; x.obj.myriad = undefined; return true; }
// ————— perdere il controllo —————
export function lost31(state: GameState, x: Permanent) {
  if (x.obj.faceDown || x.obj.token) return;
  for (const r of rules28<{ t: string }>(x, 'lose31')) pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: structuredClone(eff31(r.t) ?? []), text: `${x.obj.card.name}: ${r.t}` });
}
export const LEAVE31: ((state: GameState, x: Permanent, to: string) => void)[] = [];
export function leave31(state: GameState, x: Permanent, to: string) { lost31(state, x); for (const f of LEAVE31) f(state, x, to); }
/** Averna: una terra fra le carte della cascata entra TAPpata (conviene sempre, quindi si prende la prima). */
export function casc31(state: GameState, player: PlayerId, rest: CardObject[]) {
  for (const w of rules30<object>(state, 'casc31', player)) {
    const i = rest.findIndex(isLand);
    if (i < 0) return;
    const [o] = rest.splice(i, 1);
    enterBattlefield(state, o, player).tapped = true;
    log(state, `${nm(state, w[0].obj)}: ${o.card.name} entra TAPpata.`, player);
  }
}

// ————— una regola scritta come testo, per un po' —————
/** Un emblema nascosto con queste righe, fino a fine turno o fino al prossimo turno di `me`. */
export function temp31(state: GameState, me: PlayerId, nm0: string, lines: string[], until: 'eot' | 'next' = 'eot', x: Partial<CardObject> = {}): number {
  const card = tokenCard({ id: `temp31:${nm0}:${lines.join('|')}`, name: nm0, manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '', typeLine: 'Emblem', oracleText: lines.map((l) => (/[."]$/.test(l) ? l : `${l}.`)).join('\n') } as unknown as Card);
  const id = state.nextId++;
  (state.emblems ??= []).push({ player: me, obj: { id, card, owner: me, isCommander: false, ...x }, ...(until === 'next' ? { nt30: me } : { eot23: true }) } as never);
  log(state, `${nm0}: un effetto vale ${until === 'next' ? 'fino al suo prossimo turno' : 'fino a fine turno'}.`, me);
  refreshAttachments(state);
  return id;
}
// ————— lanciare una carta mentre un'abilità si risolve —————
export interface Cast31 { free?: boolean; ex?: boolean; bottom?: boolean; any?: boolean; cost?: string; txt?: string; must?: boolean; plus?: string; after?: (c: Ctx, o: CardObject) => void }
export const canPay31 = (c: Ctx, o: CardObject, x: Cast31) => x.free || !!planPayment(c.s, c.me, price31(c, o, x), undefined, { forObj: o });
function price31(c: Ctx, o: CardObject, x: Cast31): ManaCost {
  const k0 = x.cost ? parseCost(x.cost) : costOf(c.s, o), pl = x.plus ? parseCost(x.plus) : undefined;
  const k = pl ? { ...k0, generic: k0.generic + pl.generic, pips: [...k0.pips, ...pl.pips] } : k0;
  return x.any ? { generic: k.generic + k.pips.length, pips: [] } : k;
}
/** Due passi: quale carta lanci (fra quelle che si possono pagare), poi la si paga e la si lancia. */
export function castOne31(tag: string, list: (c: Ctx) => CardObject[], x: Cast31 = {}): Fn[] {
  return [
    (c) => c.card(tag, list(c).filter((o) => !isLand(o) && canPay31(c, o, x)), { txt: x.txt ?? 'quale carta lanci?', ...(x.must && { min: 1 }) }),
    (c) => {
      const [o] = c.gotC(tag);
      c.v.cast = 0;
      if (!o) return;
      if (!x.free) { const plan = planPayment(c.s, c.me, price31(c, o, x), undefined, { forObj: o }); if (!plan) return; pay(c.s, c.me, plan); }
      if (x.bottom) bag(o).bot31 = c.s.turn;
      if (c.free(o, { ex: !!x.ex })) { c.v.cast = o.id; x.after?.(c, o); }
    },
  ];
}
// ————— danno prevenuto —————
/** Quanti danni a questo giocatore sono stati prevenuti ("Whenever damage that would be dealt to you is prevented"). */
export function prev31(state: GameState, src: CardObject, target: TargetRef, n: number) { if (target.kind === 'player' && n > 0) note(state, { e: 'prev31', p: target.id, n, o: src.id, c: src.card }); }


// ————— frasi intere —————
/** Come `S`, ma il testo può arrivare senza punto finale o con la minuscola. */
export function S31(text: string, ...parts: Part[]) {
  const t = text.trim().replace(/\.$/, '');
  const low = t.charAt(0).toLowerCase() + t.slice(1);
  for (const x of new Set([t, `${t}.`, low, `${low}.`])) S(x, ...parts);
}

// ————— Sneak dal cimitero, a chi si assegna, stanze, passeggiare —————
export const gySneak31 = (state: GameState, p: PlayerId): CardObject[] => (rules30<object>(state, 'snGy31', p).length ? state.players[p].graveyard.filter((o) => isType(o, 'Creature') && !!scriptX29(o, 'sneak14')) : []);
/** Luxior: può stare su un planeswalker che non è una creatura. */
export const eqAny31 = (eq: Permanent, host: Permanent): boolean => !!scriptX29(eq.obj, 'eqAny31') && isType(host.obj, 'Planeswalker');
/** "~ can be attached only to …" */
export const badHost31 = (state: GameState, eq: Permanent, host: Permanent): boolean => { void state; const sp = scriptX29(eq.obj, 'only31'); return !!sp && !permSpec18(host, String(sp)); };
/** Quante volte si innesca l'abilità di una stanza. */
export const rooms31 = (state: GameState, p: PlayerId): number => 1 + rules30<object>(state, 'rooms31', p).length;
/** "Desertwalk", "legendary landwalk"…: il difensore controlla una terra così? */
export function walk31(state: GameState, b: Permanent, a: Permanent): boolean {
  return rules28<{ sp?: string; ch?: boolean; host?: boolean }>(a, 'walk31').some((r) => state.battlefield.some((x) => x.controller === b.controller && isLand(x.obj) && !!r.sp && r.sp.split(' ').every((s) => (s === 'nonbasic' ? !/\bBasic\b/.test(x.obj.card.typeLine) : permSpec18(x, s)))));
}
/** Restrizioni sul mana con cui si paga una magia ("Spend only mana produced by creatures"): le altre fonti non si vedono. */
export function hide31<T>(state: GameState, player: PlayerId, obj: CardObject, alt: boolean, fn: () => T): T {
  const k = (scriptX29(obj, 'onlyMana31') ?? (alt ? scriptX29(obj, 'altMana31') : undefined)) as string | undefined;
  if (!k) return fn();
  const p = state.players[player];
  const pool = p.manaPool;
  const off = state.battlefield.filter((x) => x.controller === player && !x.tapped && !(k === 'creature' ? isCreature(x.obj) : k === 'none' ? isCreature(x.obj) : hasSubtype(x.obj, k)));
  p.manaPool = [];
  for (const x of off) x.tapped = true;
  try { return fn(); } finally { p.manaPool = pool; for (const x of off) x.tapped = false; }
}
// ————— controlli a ogni verifica —————
export const SBA31: ((state: GameState) => void)[] = [];
export function sba31(state: GameState) { for (const f of SBA31) f(state); }
export const ENDURE31: ((state: GameState, p: PlayerId) => boolean)[] = [];
export const endure31 = (state: GameState, p: PlayerId): boolean => ENDURE31.some((f) => f(state, p));
// ————— pedine —————
/** Una pedina che nascerebbe sotto un avversario nasce sotto chi ha giocato Crafty Cutpurse. */
export function tokFor31(state: GameState, o: CardObject, p: PlayerId): PlayerId {
  if (!(o.token || o.isToken)) return p;
  const r = timed31(state, 'tok').find((x) => x.id === 'cutp31' && x.ctl !== p);
  if (!r) return p;
  o.owner = r.ctl;
  return r.ctl;
}
export interface Pref31 { opts: string[]; mk: string[]; txt: string }
let TB = false;
/** "If you would create one or more tokens, you may instead create that many …": vale la preferenza scelta (l'IA decide pedina per pedina). */
export function tokens31(state: GameState, p: PlayerId, k: number, info: { creature: boolean; artifact: boolean; name: string; pw?: number }): Permanent[] | undefined {
  if (TB || k <= 0) return undefined;
  for (const [w, r] of rules30<Pref31>(state, 'tokP31', p)) {
    const v = state.players[p].isHuman ? Number(w.x11?.pref31 ?? 0) : r.mk.length > 1 && info.creature && (info.pw ?? 9) <= 2 ? 2 : 0;
    if (!v || !r.mk[v - 1]) continue;
    TB = true;
    try {
      const mark = state.nextId;
      const e = eff31(r.mk[v - 1]);
      if (!e) continue;
      log(state, `${nm(state, w.obj)}: ${k} pedine diverse da quelle previste.`, p);
      resolveEffects(state, p, w.obj, withX(structuredClone(e) as Effect[], k), []);
      return state.battlefield.filter((x) => x.obj.id >= mark && (x.obj.token || x.obj.isToken));
    } finally { TB = false; }
  }
  return undefined;
}
/** The Mimeoplasm: le due carte vanno in esilio; la seconda dà i segnalini. */
export function mimeo31(state: GameState, player: PlayerId, x: Permanent, not: number) {
  const cs = state.players.flatMap((p) => p.graveyard).filter((o) => isType(o, 'Creature') && o.id !== not).sort((a, b) => pw31(b) - pw31(a));
  if (cs.length) askOpt10(state, player, x.obj, { why: 'mimeo31', options: cs.map((o) => `${o.card.name} (forza ${pw31(o)})`), min: 1, max: 1, ai: [0], ids: cs.map((o) => o.id) }, 'quale altra carta creatura esili? (segnalini +1/+1 pari alla sua forza)');
}
const pw31 = (o: CardObject) => { const k = parseInt(o.card.faces?.[0]?.power ?? o.card.power ?? '0', 10); return Number.isFinite(k) ? Math.max(0, k) : 0; };
defineEffect({ id: 'mimeo31', resolve: () => true, pick: ({ state, src, picks, ids }) => {
  const x = src && findPerm(state, src.id), id = ids[picks[0]];
  const p = state.players.find((q) => q.graveyard.some((o) => o.id === id));
  if (!x || !p) return true;
  const [o] = p.graveyard.splice(p.graveyard.findIndex((y) => y.id === id), 1);
  p.exile.push(o);
  if (pw31(o) > 0) ctx31(state, x.controller, x.obj).ctr(x, '+1/+1', pw31(o));
  return true;
} });
/** "When you do, create a Food token": dopo aver giocato una carta con un permesso. */
export function used31(state: GameState, w: Permanent, t: string, p: PlayerId) { pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: p, effects: structuredClone(eff31(t) ?? []), text: `${w.obj.card.name}: ${t}` }); }
/** Mentre `f` gira, la regola sulla pescata `key` non si applica (è già stata applicata). */
export function noDraw31(w: Permanent | undefined, f: () => void) { const k = `${w?.obj.id}`; const had = DBUSY.has(k); DBUSY.add(k); try { f(); } finally { if (!had) DBUSY.delete(k); } }

// ————— sorvegliate, dadi —————
export function markS31(state: GameState, os: CardObject[]) { for (const o of os) bag(o).surv31 = state.turn; }
export const surv31 = (state: GameState, o: CardObject): boolean => o.x11?.surv31 === state.turn;
/** "After you roll a die, you may pay … If you do, increase or decrease the result by 1": l'umano segue la preferenza scelta, l'IA alza quando serve. */
export function die31(state: GameState, p: PlayerId, v: number, sides: number): number {
  v = D32.die?.(state, p, v, sides) ?? v;
  // Vedalken Squirrel-Whacker: il risultato si scambia con la forza o la costituzione base.
  if (sides === 6) for (const [w] of rules30<object>(state, 'dieX31', p)) {
    const b = w.x11?.whack31 as [number, number] | undefined;
    if (!b) continue;
    const i = state.players[p].isHuman ? Number(w.x11?.pref31 ?? 0) - 1 : v > Math.min(...b) ? b.indexOf(Math.min(...b)) : -1;
    if (i < 0) continue;
    const was = b[i];
    b[i] = v; v = was;
    log(state, `${nm(state, w.obj)}: il risultato si scambia con la sua ${i ? 'costituzione' : 'forza'} base (ora ${b.join('/')}).`, p);
  }
  for (const [w, r] of rules30<{ k: 'life' | 'ctr' }>(state, 'die31', p)) {
    if (r.k === 'life' ? w.x11?.die31 === state.turn || state.players[p].life <= 1 : (w.counters ?? 0) <= 0) continue;
    const d = state.players[p].isHuman ? [0, 1, -1][Number(w.x11?.pref31 ?? 0)] : v < sides && (v + 1 === sides || v + 1 === 6 || v + 1 === 10) && (r.k === 'ctr' || state.players[p].life > 8) ? 1 : 0;
    if (!d || v + d < 1) continue;
    if (r.k === 'life') { bag(w).die31 = state.turn; loseLife(state, p, 1); lifeLost(state, p); } else w.counters = (w.counters ?? 0) - 1;
    v += d;
    log(state, `${nm(state, w.obj)}: il risultato diventa ${v}.`, p);
  }
  return v;
}
/** Island Sanctuary: `d` può essere attaccato da `a`? */
export const attack31 = (state: GameState, a: Permanent, d: PlayerId): boolean => { const b = foe31(state, a); return (b === undefined || b === d || state.players[b].lost) && island31(state, a, d); };
/** The Brothers' War: contro chi deve attaccare questa creatura. */
export const foe31 = (state: GameState, a: Permanent): PlayerId | undefined => { const r = timed31(state, 'x').find((x) => x.id === 'broth31' && (x.d.a === a.controller || x.d.b === a.controller)); return r ? (r.d.a === a.controller ? r.d.b : r.d.a) as PlayerId : undefined; };
export const must31 = (state: GameState, a: Permanent): boolean => { const b = foe31(state, a); return b !== undefined && !state.players[b].lost; };
const island31 = (state: GameState, a: Permanent, d: PlayerId): boolean => !timed31(state, 'x').some((r) => r.id === 'isl31' && r.ctl === d) || hasKw(a.obj, 'flying') || hasKw(a.obj, 'islandwalk' as never);
/** Le magie che un effetto a tempo guarda mentre vengono lanciate. */
export const CAST31: ((state: GameState, ev: Ev) => void)[] = [];

// ————— altri agganci di game.ts —————
/** "You can't become the monarch this turn." */
export const noMon31 = (state: GameState, p: PlayerId): boolean => timed31(state, 'x').some((r) => r.id === 'noMon31' && r.ctl === p);
/** Elderscale Wurm: il danno non porta i punti vita sotto 7. */
export const floor31 = (state: GameState, p: PlayerId, n: number): number => { const l = state.players[p].life; return l >= 7 && l - n < 7 && rules30<object>(state, 'floor31', p).length ? l - 7 : n; };
/** Cursed Rack: la mano massima del giocatore scelto. */
export const hand31 = (state: GameState, p: PlayerId, n: number): number => rules30<{ n: number }>(state, 'hand31').filter(([w]) => w.enchantedPlayer === p).reduce((k, [, r]) => Math.min(k, r.n), n);
export const noFace31 = (state: GameState, p: PlayerId, x: Permanent): boolean => !!x.obj.faceDown && rules30<object>(state, 'noFace31').some(([w]) => w.controller !== p && state.active === w.controller);
export const crewX31 = (x: Permanent): number => (scriptX29(x.obj, 'crewX31') && !x.obj.faceDown ? 3 : 1);
/** Keen-Eared Sentry: gli avversari entrano nel dungeon una volta sola per turno. */
export function noVenture31(state: GameState, p: PlayerId): boolean {
  if (!rules30<object>(state, 'vent31').some(([w]) => w.controller !== p)) return false;
  const b = bag(state.players[p]);
  if (b.vent31 === state.turn) { log(state, `${state.players[p].name} non può avventurarsi di nuovo nel dungeon in questo turno.`, p); return true; }
  b.vent31 = state.turn;
  return false;
}
/** "If … would be destroyed, instead …" */
export const SAVED31: ((state: GameState, x: Permanent) => boolean)[] = [];
export const saved31 = (state: GameState, x: Permanent): boolean => SAVED31.some((f) => f(state, x));
/** "Bands with other legendary creatures": due bloccanti leggendari, di cui uno con questa abilità. */
export const bands31 = (state: GameState, bs: Permanent[], atk: Permanent): boolean => bs.filter((b) => b.controller !== atk.controller && permSpec18(b, 'legendary creature')).length > 1 && rules30<{ sp: string }>(state, 'bands31').some(([w, r]) => bs.some((b) => b.controller === w.controller && b.controller !== atk.controller && permSpec18(b, r.sp)));
/** Primal Prayers: come se avesse lampo, ma solo pagando energia. */
const pray31 = (state: GameState, p: PlayerId, o: CardObject): boolean => (state.players[p].energy ?? 0) >= 1 && isType(o, 'Creature') && cmcOf(o) <= 3 && rules30<object>(state, 'pray31', p).length > 0;
export const flash31 = (state: GameState, p: PlayerId, o: CardObject): boolean => pray31(state, p, o);
/** Fuori dai tempi di una stregoneria si deve usare il costo che dà il lampo. */
export const needE31 = (state: GameState, p: PlayerId, o: CardObject): boolean => pray31(state, p, o) && !(state.active === p && (state.step === 'main1' || state.step === 'main2') && !state.stack.length) && !hasKw(o, 'flash');
/** Le prove in più di una regola "va in esilio invece che nel cimitero". */
export function gyOk31(state: GameState, w: Permanent, k: string, o: CardObject, ctl: PlayerId | undefined): boolean {
  if (k === 'cycl') return /(?:^|\n)[^\n"]*cycling[ —{]/i.test(o.card.faces?.[0]?.oracleText ?? o.card.oracleText) && o.x11?.cyc31 !== state.turn;
  if (k === 'valga') {
    // Una magia o un permanente che controllavi non va in esilio.
    if (ctl === w.controller || o.x11?.castBy31 === `${state.turn}:${w.controller}` || o.x11?.ctlB31 === `${state.turn}:${w.controller}`) return false;
    ((bag(w).exw25 ??= []) as number[]).push(o.id);
    return true;
  }
  if (k === 'blood') { bag(o).blood30 = true; return true; }
  return true;
}
/** Nathan Drake: mana di qualsiasi colore per le magie che non possiedi. */
export const nathan31 = (state: GameState, o: CardObject): boolean => ((state.impulse10 ?? []) as { player: PlayerId; obj: number }[]).some((x) => x.obj === o.id && x.player !== o.owner && rules30<object>(state, 'nath31', x.player).length > 0);
/** Unpredictable Cyclone: ciclare una carta non terra. */
export function cycDraw31(state: GameState, p: PlayerId, o: CardObject): boolean {
  if (isLand(o)) return false;
  const [w] = rules30<object>(state, 'cyclo31', p).find(([x]) => x.obj.id !== o.id) ?? [];
  if (!w) return false;
  const ts = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Planeswalker', 'Sorcery'].filter((t) => isType(o, t));
  const q = state.players[p], out: CardObject[] = [];
  let hit: CardObject | undefined;
  while (q.library.length) { const c = q.library.shift()!; q.exile.push(c); out.push(c); if (ts.some((t) => isType(c, t))) { hit = c; break; } }
  log(state, `${nm(state, w.obj)}: ${q.name} esilia ${out.length} carte${hit ? ` fino a ${hit.card.name}` : ''}.`, p);
  askOpt10(state, p, w.obj, { why: 'cyclo31', options: ['Lanciala senza pagare', 'Non lanciarla'], min: 1, max: 1, ai: [0], ids: [hit?.id ?? -1, ...out.map((c) => c.id)] }, hit ? `lanci ${hit.card.name}?` : 'nessuna carta adatta.');
  return true;
}
defineEffect({ id: 'cyclo31', resolve: () => true, pick: ({ state, player, src, picks, ids }) => {
  const c = ctx31(state, player, src ?? src31(state, -1, 'Unpredictable Cyclone'));
  const hit = c.obj(ids[0]);
  if (picks[0] === 0 && hit && !isLand(hit)) c.free(hit);
  c.bottom(ids.slice(1).map((id) => c.obj(id)).filter((x): x is CardObject => !!x && state.players[x.owner].exile.includes(x)));
  return true;
} });
/** Cercando nel proprio grimorio: Panglacial Wurm si può lanciare da lì. */
export const SEARCH31: ((state: GameState, p: PlayerId) => void)[] = [];
export function search31(state: GameState, p: PlayerId) { for (const f of SEARCH31) f(state, p); }

/** "Permanents can't phase in." */
export const noPhase31 = (state: GameState): boolean => rules30<object>(state, 'noPhase31').length > 0;
/** Freyalise's Winds: i segnalini vento si tolgono al posto di STAPpare. */
export function wind31(state: GameState, p: PlayerId, out: Set<Permanent>): Set<Permanent> {
  if (rules30<object>(state, 'wind31').length) for (const x of state.battlefield) if (x.controller === p && x.tapped && !out.has(x) && (x.named?.wind ?? 0) > 0) { x.named!.wind = 0; out.add(x); }
  return out;
}
export const noCycle31 = (state: GameState): boolean => rules30<object>(state, 'noCyc31').length > 0;
/** Ogre Enforcer: serve un danno letale da una sola fonte. */
export function noLethal31(state: GameState, x: Permanent): boolean {
  if (x.obj.faceDown || !scriptX29(x.obj, 'ogre31')) return false;
  const m = (x.x11?.bySrc31 ?? {}) as Record<string, number>;
  return !Object.values(m).some((n) => n >= toughness(x)) && !x.deathtouched;
}
/** Whippoorwill: il danno a questa creatura non si può prevenire. */
export const whip31 = (state: GameState, t: TargetRef): boolean => t.kind === 'perm' && findPerm(state, t.id)?.x11?.whip31 === state.turn;
/** Essence of the Wild: le creature di quel giocatore entrano come sue copie. */
export function essence31(state: GameState, o: CardObject, p: PlayerId) {
  if (o.faceDown || !isCreature(o) || D32.copyIn?.(state, o, p)) return;
  const w = rules30<object>(state, 'essen31', p).find(([x]) => x.obj !== o)?.[0];
  if (!w) return;
  const c = w.obj.front ?? w.obj.orig10 ?? w.obj.card;
  const copy = w.obj.orig10 ? w.obj.card : c;
  if (o.token || o.isToken) { o.card = tokenCard({ ...copy, id: `${copy.id}:tok31` }); o.token = undefined; o.isToken = true; } else { o.orig10 ??= o.card; o.card = copy; }
  log(state, `${nm(state, w.obj)}: entra come una sua copia.`, p);
}
/** "If ~ would die, instead exile it with three egg counters on it." */
export function eggs31(x: Permanent, turn: number): boolean {
  const n = x.obj.faceDown || x.obj.token ? 0 : Number(scriptX29(x.obj, 'egg31') ?? 0);
  if (!n || !isCreature(x.obj)) return false;
  bag(x.obj).xc30 = { egg: n } as never;
  bag(x.obj).eggT31 = turn;
  return true;
}
/** Le carte esiliate per pagare un costo di ~ sono "cards exiled with ~", per chi le nomina. */
export function withIt31(x: Permanent, cs: CardObject[]) { if (/exiled with (?:it|this)/.test(x.obj.card.oracleText)) ((bag(x).exw25 ??= []) as number[]).push(...cs.map((o) => o.id)); }
/** Quanti segnalini `k` ha la fonte, o aveva quando se n'è andata. */
export const ctr31 = (c: Ctx, k: string): number => (c.self ? c.ctrs(c.self, k) : Number((c.src.x11?.lastN31 as Record<string, number> | undefined)?.[k] ?? 0));
