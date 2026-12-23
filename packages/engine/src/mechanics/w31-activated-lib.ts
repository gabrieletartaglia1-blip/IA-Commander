/**
 * Ondata 31, area activated: carte dal testo unico, scritte a passi (vedi w30-trigother-lib.ts per `Ctx`, `T`, `S`, `K`).
 *
 * `A('Nome|inizio della riga', …passi)`: il costo (o la testa) e le restrizioni in coda li legge il motore, il corpo sono i passi.
 * `L('Nome|inizio della riga', …righe)`: la riga riscritta in righe equivalenti; dentro si può usare `P(…passi)` per un effetto.
 */
import type { Card } from '@iac/cards';
import { type CardScript, type Effect, cur29, effectNeedsTarget, sub16 } from '../abilities.ts';
import { tokenCard } from './tokens.ts';
import { bag, findPerm, legalTargets, refreshAttachments, resolveEffects, sameTarget, st11 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { ACT31 } from './registry.ts';
import { log28 } from './turn-log.ts';
import { type Ctx, type Fn, type Part, S, T, cmcOf, eff30, isCreature, isType, nm, step31, toughness } from './w30-trigother-lib.ts';
import { defineCleared31, defineFirstLine } from './w31-reg-activated.ts';

export { K, L30, N, R, S, T, cmcOf, isCreature, isLand, isPerm, isType, kin, nm, opponents, power, share, toughness, types } from './w30-trigother-lib.ts';
export { eff30 } from './w30-trigother-lib.ts';
export { hasSubtype } from '../game.ts';
export type { Ctx, Part } from './w30-trigother-lib.ts';

let NUM = 0;
/** Un effetto scritto a passi, da mettere dentro una riga: ritorna la frase che lo richiama. */
export function P(...parts: Part[]): string { const t = `Esegui a31 numero ${++NUM}.`; S(t, ...parts); return t; }

interface Row { start: string; lines?: string[]; body?: string; tail?: string; head?: string; mana?: { base: string; rule?: object; rider?: () => object[] } }
const ROWS = new Map<string, Row[]>();
export const names31a = () => [...ROWS.keys()];
const add = (k: string, r: Omit<Row, 'start'>) => { const i = k.indexOf('|'); const name = i < 0 ? k : k.slice(0, i); if (!ROWS.has(name)) { ROWS.set(name, []); defineCleared31(name); } ROWS.get(name)!.push({ start: i < 0 ? '' : k.slice(i + 1), ...r }); };
/** Un effetto con un nome, da usare in `when`, `whenGone`, `c.later`: va scritto a livello di modulo, così resta valido nelle partite salvate. */
export function D(id: string, ...parts: Part[]): string { const t = `Esegui a31 ${id}.`; S(t, ...parts); return t; }
/** `{ tail }` come primo passo: le restrizioni riscritte (al posto di quelle in coda alla riga); `{ head }`: il costo o la testa riscritti. */
export function A(k: string, ...parts: (Part | { tail?: string; head?: string })[]) {
  const o = typeof parts[0] === 'object' && !('fn' in parts[0]) ? (parts.shift() as { tail?: string; head?: string }) : {};
  add(k, { body: P(...(parts as Part[])), ...o });
}
export function L(k: string, ...lines: string[]) { add(k, { lines }); }

/** Un'abilità di mana scritta a mano: `rule` = per cosa si può spendere, `rider` = che cosa succede quando si spende (w29-activated-mana.ts). */
export function manaLine(k: string, base: string, o: { rule?: object; rider?: () => object[] }) { add(k, { mana: { base, ...o } }); }

/** Restrizioni e note in coda che riguardano l'attivazione. */
const TAIL = /(?:(?<=[.")]) |^)((?:Activate|Any player may activate|Only your opponents may|X can't be 0|This ability costs)\b.*)$/;
/** Parole che non sono solo un nome: «Exhaust — …» si attiva una volta sola. */
const KEEP = /^(?:Boast|Exhaust|Power-up|Max speed) — /;
const strip = (l: string, all = true) => (!all && KEEP.test(l)) || /^(?:[IVX]+)(?:, [IVX]+)* — /.test(l) ? l : l.replace(/^(?:[A-Z.][^"{:]{0,40}? )?— (?=\{|Pay|Tap|Sacrifice|Exile|Discard|Remove|Return)/, '').replace(/^[A-Z.][^—\n"{:]{0,40} — (?=\{|Pay|Tap|Sacrifice|Exile|Discard|Remove|Return|When|At )/, '');
/** Divide una riga in costo o testa, corpo e coda. */
export function cut31(line: string): { head: string; body: string; tail: string } | undefined {
  const l = strip(line, false);
  let head: string;
  const rom = /^[IVX]+(?:, [IVX]+)* — /.exec(l);
  if (rom) head = rom[0];
  else if (/^(?:When|Whenever|At) /.test(l)) { const i = l.indexOf(', '); if (i < 0) return undefined; head = l.slice(0, i + 2); }
  else { let q = false, i = 0; for (; i < l.length; i++) { if (l[i] === '"') q = !q; if (!q && l[i] === ':' && l[i + 1] === ' ') break; } if (i >= l.length) { const m = /^(?:I|V|X)+(?:, (?:I|V|X)+)* — /.exec(l); if (!m) return undefined; head = m[0]; } else head = l.slice(0, i + 2); }
  const rest = l.slice(head.length);
  const t = TAIL.exec(rest);
  return { head, body: t ? rest.slice(0, t.index) : rest, tail: t ? ` ${t[1]}` : '' };
}
export function merge31(a: Record<string, unknown>, b: Record<string, unknown>) {
  for (const [k, v] of Object.entries(b)) {
    if (k === 'unsupported' || v === undefined || v === false) continue;
    const w = a[k];
    if (Array.isArray(v)) a[k] = [...((w as unknown[]) ?? []), ...v];
    else if (v instanceof Set) a[k] = new Set([...((w as Set<unknown>) ?? []), ...v]);
    else if (v && typeof v === 'object' && w && typeof w === 'object') merge31(w as Record<string, unknown>, v as Record<string, unknown>);
    else a[k] = v;
  }
}
/** Legge una riga; se il motore non arriva a "Esegui a31 …" (inneschi con teste particolari) la legge con "draw a card" e scambia l'effetto. */
function sub31(line: string): CardScript | undefined {
  const swap = (): CardScript | undefined => {
    const m = /Esegui a31 [^."]+\./.exec(line);
    if (!m || line.slice(0, m.index).includes('"')) return undefined;
    const e = eff30(m[0]);
    const s = e && sub16(line.replace(m[0], /, $/.test(line.slice(0, m.index)) ? 'draw a card.' : 'Draw a card.'), false);
    if (!s) return undefined;
    const it = (x: { effects: Effect[] }) => ({ ...x, effects: x.effects.flatMap((y) => (y.kind === 'draw' && y.n === 1 ? structuredClone(e!) : [y])) });
    const n = [...s.activated, ...s.triggers].filter((x) => x.effects.some((y) => y.kind === 'draw')).length;
    return n ? { ...s, activated: s.activated.map((x) => ({ ...it(x), text: x.text.replace(/draw a card\.?/i, m[0]) })), triggers: s.triggers.map((x) => ({ ...it(x), text: x.text.replace(/draw a card\.?/i, m[0]) })) } as CardScript : undefined;
  };
  return /^(?:When|Whenever|At) /.test(line) ? swap() ?? sub16(line, false) : sub16(line, false) ?? swap();
}
// ————— Quanto le vuole attivare l'IA —————

type Vale = number | ((state: GameState, me: PlayerId) => number);
const AI = new Map<string, Vale>();
/** `'Nome|inizio' → punti`: senza, l'IA non attiva un'abilità senza bersagli (vedi `effectScore`). */
export function vale(o: Record<string, Vale>) { for (const [k, v] of Object.entries(o)) AI.set(k, v); }
let KEYS: Map<string, Vale> | undefined;
ACT31.score = (e, state, me) => {
  const x = e as { kind: string; id?: string; s?: string };
  if (x.kind !== 'c9' || !x.id?.startsWith('k30')) return 0;
  const [k, i] = String(x.s).split('§');
  if (i !== '0') return 0;
  if (!KEYS) { KEYS = new Map(); for (const [n, rows] of ROWS) for (const r of rows) { const v = AI.get(`${n}|${r.start}`) ?? AI.get(n); const s = v !== undefined && r.body ? (eff30(r.body)?.[0] as { s?: string } | undefined)?.s : undefined; if (s) KEYS.set(s.split('§')[0], v!); } }
  const v = KEYS.get(k) ?? 0;
  return typeof v === 'number' ? v : v(state, me);
};
let BUSY = false;
export const why31: string[] = [];
defineFirstLine((script, line) => {
  if (BUSY) return false;
  const name = cur29()?.name;
  if (!name) return false;
  const rows = ROWS.get(name) ?? (name.includes(' // ') ? name.split(' // ').flatMap((n) => ROWS.get(n) ?? []) : [...ROWS].filter(([k]) => k.includes(' // ') && k.split(' // ').includes(name)).flatMap(([, v]) => v));
  if (!rows.length) return false;
  const l = strip(line);
  const r = rows.find((x) => (x.start ? line.startsWith(x.start) || l.startsWith(x.start) : !/^(?:When|Whenever|At) /.test(l) && !!cut31(line)));
  if (!r) return false;
  if (r.mana) {
    const s = sub16(r.mana.base, false);
    if (!s || !s.manaAbilities.length) return false;
    script.manaAbilities.push(...s.manaAbilities.map((a) => ({ ...a, ...(r.mana!.rule && { spendOnly: `s29:${JSON.stringify(r.mana!.rule)}` }), ...(r.mana!.rider && { rider29: JSON.stringify(r.mana!.rider()) }) })));
    return true;
  }
  let lines = r.lines;
  if (r.body) { const c = cut31(line); if (!c) return false; lines = [`${r.head ?? c.head}${r.body}${r.tail !== undefined ? (r.tail && ` ${r.tail}`) : c.tail}`]; }
  BUSY = true;
  try {
    const out: CardScript[] = [];
    for (const x of lines!) { const s = sub31(x); if (!s) { !why31.includes(`${name}: ${x}`) && why31.push(`${name}: ${x}`); return false; } out.push(s); }
    for (const s of out) { for (const t of [...s.activated, ...s.triggers]) if (/a31 /.test(t.text)) t.text = line; merge31(script as never, s as never); }
    return true;
  } finally { BUSY = false; }
});

// ————— Bersagli con una condizione —————

export interface Tx { s: GameState; me: PlayerId; src: CardObject | undefined; self: Permanent | undefined; x?: Permanent; q?: PlayerId; it?: StackItem; prev: TargetRef[] }
type Test = (t: Tx) => boolean;
/** Come `T`, ma il bersaglio deve anche superare `ok`. `spell`: magie; `ability`: magie e abilità in pila. */
export function T31(f: string, ok: Test, fn: Fn, o: { aim?: 'mine' | 'theirs'; opt?: boolean } = {}): Part { return { ...T(f === 'ability' ? 'spell' : f, fn, o.aim, o.opt), ok31: ok, ...(f === 'ability' && { ab31: true }) } as Part; }
/** Un altro bersaglio, diverso dai precedenti. */
export const T2 = (f: string, fn: Fn, o: { aim?: 'mine' | 'theirs'; opt?: boolean } = {}): Part => T31(f, (t) => !t.prev.some((y) => y.kind === 'perm' && y.id === t.x?.obj.id), fn, o);
ACT31.target = (state, me, e, src, list, prev) => {
  const st = step31(e as { s?: string }) as unknown as { ok31?: Test; ab31?: boolean } | undefined;
  if (!st?.ok31) return list;
  const all = st.ab31 ? state.stack.filter((i) => !i.choice && i.source !== undefined).map((i) => ({ kind: 'stack' as const, id: i.id })) : list;
  const self = src && findPerm(state, src.id);
  return all.filter((t) => st.ok31!({ s: state, me, src, self, prev: prev ?? list.filter(() => false), ...(t.kind === 'perm' ? { x: findPerm(state, t.id) } : t.kind === 'player' ? { q: t.id } : { it: state.stack.find((i) => i.id === t.id) }) }));
};
/** La magia o l'abilità in pila presa come bersaglio. */
export const tgIt = (c: Ctx): StackItem | undefined => (c.target?.kind === 'stack' ? c.s.stack.find((i) => i.id === c.target!.id) : undefined);

// ————— Mattoni —————

/** La X pagata per l'abilità. */
export const X = (c: Ctx): number => c.item.x ?? c.src.xPaid ?? 0;
/** Il permanente sacrificato per il costo. */
export const sacd = (c: Ctx): CardObject | undefined => { const s = st11(c.s).sac29 as { o: CardObject; turn: number } | undefined; return s?.turn === c.s.turn ? s.o : undefined; };
/** Le carte esiliate con ~, anche se ~ non è più in campo (le segna `pin`). */
export const pin = (c: Ctx, os: (CardObject | undefined)[]) => { const b = bag(c.src); const l = ((b.exw30 as number[] | undefined) ?? []); b.exw30 = [...l, ...os.filter((o): o is CardObject => !!o).map((o) => o.id)] as never; };
export const pinned = (c: Ctx): CardObject[] => { const l = new Set((bag(c.src).exw30 as number[] | undefined) ?? []); const m = new Map<number, CardObject>(); for (const o of [...c.exiledWith(), ...c.s.players.flatMap((q) => q.exile.filter((x) => l.has(x.id)))]) m.set(o.id, o); return [...m.values()]; };
export type St = GameState; export type Pid = PlayerId;
/** Un testo d'effetto com'è scritto (dentro un emblema o un'abilità data), con e senza maiuscola. */
export function E(text: string, ...parts: Part[]) { S(text, ...parts); const t = text.charAt(0).toLowerCase() + text.slice(1); S(t, ...parts); }
/** Le carte esiliate con una serie di mosse finiscono fra quelle "exiled with ~". */
export const exileWith = (c: Ctx, os: (CardObject | undefined)[]) => { const l = os.filter((o): o is CardObject => !!o && c.exile(o)); pin(c, l); return l; };
export const seq = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i);
/** I giocatori a cui ~ ha inflitto danno in questo turno. */
export const hurt = (c: { s: GameState; src: CardObject | undefined }, q: PlayerId | undefined, combat = false): boolean => log28(c.s).ev.some((e) => e.e === 'dmg' && e.o === c.src?.id && e.q === q && e.to === undefined && (!combat || e.f === 'combat'));

// ————— Danno diviso —————

/** "N damage divided as you choose among up to `max` targets": prima i bersagli, poi quanto a ciascuno. */
export function dividi(n: (c: Ctx) => number, max: number, who: (c: Ctx) => { xs: Permanent[]; ps?: PlayerId[] }, src?: (c: Ctx) => CardObject | Permanent | undefined, done?: (c: Ctx, xs: Permanent[]) => void): Part[] {
  const ref = (p: PlayerId) => -1 - p;
  return [(c) => {
    const k = n(c); c.v.dn = k;
    const { xs, ps = [] } = who(c);
    if (k <= 0 || !(xs.length + ps.length)) return c.stop();
    const left = (x: Permanent) => toughness(x) - x.damage;
    const good = xs.filter((x) => x.controller !== c.me && isCreature(x.obj)).sort((a, b) => cmcOf(b.obj) - cmcOf(a.obj));
    let r = k; const ai: Permanent[] = [];
    for (const x of good) if (ai.length < max && left(x) <= r && left(x) > 0) { ai.push(x); r -= left(x); }
    const l = [...ai, ...xs.filter((x) => !ai.includes(x))], pp = [...ps].sort((a, b) => Number(a === c.me) - Number(b === c.me));
    c.v.need = Object.fromEntries(ai.map((x) => [x.obj.id, left(x)]));
    const opts = [...l.map((x) => ({ t: `${nm(c.s, x.obj)}${x.controller !== c.me ? ` (${c.name(x.controller)})` : ''}`, id: x.obj.id })), ...pp.map((p) => ({ t: c.name(p), id: ref(p) }))];
    const pick = seq(ai.length); if (r > 0 && pick.length < max && pp.length && pp[0] !== c.me) pick.push(l.length); if (!pick.length) pick.push(pp.length && pp[0] !== c.me ? l.length : 0);
    c.ask('dt', opts.map((o) => o.t), opts.map((o) => o.id), 1, Math.min(max, k), pick, `dividi ${k} danni: scegli i bersagli.`);
  }, (c) => {
    const ts = c.f.a.dt?.id ?? [], k = c.v.dn as number;
    for (const [i, id] of ts.slice(0, -1).entries()) c.amount(`da${i}`, k - ts.length + 1, `quanti danni a ${id < 0 ? c.name(-1 - id) : c.obj(id)?.card.name}?`, { min: 1, ai: Number((c.v.need as Record<number, number>)[id] ?? 1) });
  }, (c) => {
    const ts = c.f.a.dt?.id ?? []; let left = c.v.dn as number; const hit: Permanent[] = [];
    for (const [i, id] of ts.entries()) {
      const rest = ts.length - i - 1; const m = rest ? Math.max(1, Math.min(c.amt(`da${i}`), left - rest)) : left; left -= m;
      const x = id < 0 ? undefined : c.perm(id); if (x) hit.push(x);
      c.dmg(id < 0 ? -1 - id : x, m, src?.(c) ?? c.src);
    }
    done?.(c, hit);
  }];
}
/** I permanenti che si possono bersagliare con "any target". */
export const anyT = (c: Ctx) => ({ xs: c.perms().filter((x) => isCreature(x.obj) || isType(x.obj, 'Planeswalker') || isType(x.obj, 'Battle')).filter((x) => c.legal('permanent').includes(x)), ps: c.all });
/** Un emblema a tempo con questo testo (`eot`: fino a fine turno; `next`: fino al tuo prossimo turno). */
export function emb(c: Ctx, text: string, dur: 'eot' | 'next' | 'game' = 'eot', p: PlayerId = c.me) {
  const card = { id: `emblem:${text}`, name: `Emblema (${c.src.card.name})`, manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'emblem', legality: 'legal', firstReleased: '', typeLine: 'Emblem', oracleText: text } as unknown as Card;
  (c.s.emblems ??= []).push({ player: p, obj: { id: c.s.nextId++, card: tokenCard(card), owner: p, isCommander: false }, ...(dur === 'eot' && { eot23: true }), ...(dur === 'next' && { nt30: p }) } as never);
  refreshAttachments(c.s);
}
/** Esegue effetti del motore così come sono. */
export function fx(c: Ctx, ...e: Effect[]) { resolveEffects(c.s, c.me, c.src, e, [], c.item); resolveEffects(c.s, c.me, c.src, [], [], c.item); }
export const C9 = (id: string, x: object = {}): Effect => ({ kind: 'c9', id, ...x }) as unknown as Effect;
/** Copre una carta: 2/2 a faccia in giù con egida {2}. */
export function cloak(c: Ctx, o: CardObject | undefined, p: PlayerId = c.me): Permanent | undefined { const x = c.manifest(o, p); if (x) { x.permKw = [...(x.permKw ?? []), 'g19:Ward {2}' as never]; refreshAttachments(c.s); } return x; }
const LINES = new Map<string, string[]>();
/** Una riga (anche di un emblema) riscritta parola per parola in altre righe. */
export function R31(line: string, ...to: string[]) { LINES.set(line, to); }
defineFirstLine((script, line) => {
  const to = LINES.get(line);
  if (!to) return false;
  const out = to.map((x) => sub31(x));
  if (out.some((s) => !s)) { why31.push(`riga ${line}`); return false; }
  for (const s of out as CardScript[]) { for (const t of [...s.activated, ...s.triggers]) t.text = line; merge31(script as never, s as never); }
  return true;
});

/** Cambia il bersaglio (uno solo) di una magia o abilità in pila con uno che supera `ok`; due passi. */
export function cambia(it: (c: Ctx) => StackItem | undefined, ok: (c: Ctx, t: TargetRef) => boolean = () => true, min = 0, by?: (c: Ctx) => PlayerId): Part[] {
  return [(c) => {
    const x = it(c), e = x?.effects.filter(effectNeedsTarget) ?? [];
    if (!x || e.length !== 1 || x.targets?.length !== 1) return c.stop();
    const cur = x.targets[0];
    const l = legalTargets(c.s, x.controller, e[0], x.source).filter((t) => !sameTarget(t, cur) && ok(c, t));
    if (!l.length) return c.stop();
    c.v.it31 = x.id; c.v.ts31 = l;
    const own = (t: TargetRef) => (t.kind === 'player' ? t.id : t.kind === 'perm' ? c.perm(t.id)?.controller : undefined);
    const nome = (t: TargetRef) => (t.kind === 'player' ? c.name(t.id) : t.kind === 'perm' ? `${c.obj(t.id)?.card.name} (${c.name(own(t)!)})` : 'una magia');
    const p = by?.(c) ?? c.me;
    const best = l.findIndex((t) => own(t) !== p);
    c.ask('nt31', l.map(nome), undefined, min, 1, best >= 0 ? [best] : min ? [0] : [], `nuovo bersaglio per ${x.source.card.name}?`, p);
  }, (c) => { const x = c.s.stack.find((i) => i.id === c.v.it31), t = (c.v.ts31 as TargetRef[] | undefined)?.[c.i('nt31')]; if (x && t && c.i('nt31') >= 0) { x.targets = [t]; c.log(`${x.source.card.name} ha un nuovo bersaglio.`); } }];
}
