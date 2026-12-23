/**
 * Ondata 31, area activated: quello che dura oltre la risoluzione. Attese ("when you next cast …"), attacchi obbligati,
 * magie vietate per nome o per un po', turni controllati da un altro giocatore, permanenti che non rientrano in fase.
 */
import {
  alivePlayers, askOpt10, bag, castSpec16, creaturesOf, findPerm, hasKw, isCreature, log, names21, nm, opponents, pay, permSpec18, possibleAttackers, pushStack, refreshAttachments, resolveEffects, st11, IllegalAction,
} from '../game.ts';
import type { Card } from '@iac/cards';
import type { CardObject, GameState, Permanent, PlayerId, StackItem } from '../types.ts';
import { planPayment } from '../mana.ts';
import { loseLife } from './life.ts';
import './w30-activated-lib.ts';
import { vita32, ACT30, ACT31 } from './registry.ts';
import { type Ctx, eff30 } from './w30-trigother-lib.ts';
import { type Ev, LISTEN30 } from './turn-log.ts';
import { defineEffect } from './w31-reg-activated.ts';

// ————— Attese —————

export interface Wait {
  /** Evento del registro del turno; `t` = quello che subisce il danno. */
  e: string;
  who?: 'me' | 'opp' | PlayerId; sp?: string; f?: string; ids?: number[]; to?: number[]; toP?: PlayerId | 'any'; toPerm?: boolean;
  /** Una prova scritta a mano (`waitTest`). */
  ok?: string;
  until?: 'turn' | 'next' | 'game'; many?: boolean;
  /** Senza passare dalla pila. */
  now?: boolean;
  data?: Record<string, unknown>;
  /** Chi controlla l'innesco, se non sei tu. */
  ctl?: PlayerId;
}
interface W31 extends Wait { do: string; ctl: PlayerId; src: CardObject; turn: number; by: PlayerId | undefined }
const TESTS = new Map<string, (state: GameState, w: { ctl: PlayerId; data?: Record<string, unknown>; src: CardObject }, ev: Ev) => boolean>();
export const waitTest = (id: string, f: (state: GameState, w: { ctl: PlayerId; data?: Record<string, unknown>; src: CardObject }, ev: Ev) => boolean) => { TESTS.set(id, f); };
const waits = (state: GameState) => (st11(state).waitA31 ??= []) as W31[];
/** Quando succede `w`, esegue `text` (una frase, anche di `P(…)`): "that creature" è l'oggetto dell'evento, `c.data` i dati. */
export function when(c: Ctx, w: Wait, text: string) {
  waits(c.s).push({ until: 'turn', ...w, do: text, ctl: w.ctl ?? c.me, src: c.src, turn: c.s.turn, by: typeof w.who === 'number' ? w.who : w.who === 'me' ? c.me : undefined });
}
export const data = (c: Ctx): Record<string, any> => (c.item as unknown as { d31?: Record<string, unknown> }).d31 ?? {};
export const unwait = (state: GameState, ok: (w: W31) => boolean) => { st11(state).waitA31 = waits(state).filter((w) => !ok(w)); };
LISTEN30.push((state, ev) => {
  const l = st11(state).waitA31 as W31[] | undefined;
  if (!l?.length) return;
  for (const w of [...l]) {
    if (w.until === 'turn' ? w.turn !== state.turn : w.until === 'next' && state.active === w.ctl && state.turn > w.turn) { const i = l.indexOf(w); if (i >= 0) l.splice(i, 1); continue; }
    if (w.e !== ev.e || state.players[w.ctl].lost) continue;
    if (w.by !== undefined && ev.p !== w.by) continue;
    if (w.who === 'opp' && ev.p === w.ctl) continue;
    if (w.f && ev.f !== w.f) continue;
    if (w.ids && !(ev.o !== undefined && w.ids.includes(ev.o))) continue;
    if (w.to && !(ev.to !== undefined && w.to.includes(ev.to))) continue;
    if (w.toP !== undefined && (ev.to !== undefined || ev.q === undefined || (w.toP !== 'any' && ev.q !== w.toP))) continue;
    if (w.toPerm && ev.to === undefined) continue;
    if (w.sp && !(ev.c && castSpec16(findPerm(state, ev.o ?? -1)?.obj ?? ({ id: ev.o, card: ev.c, owner: ev.p } as CardObject), w.sp))) continue;
    if (w.ok && !TESTS.get(w.ok)?.(state, w, ev)) continue;
    if (!w.many) { const i = l.indexOf(w); if (i >= 0) l.splice(i, 1); }
    const e = eff30(w.do);
    if (!e) throw new Error(`Testo non capito: ${w.do}`);
    const it = { id: state.nextId++, kind: 'trigger', source: w.src, controller: w.ctl, effects: structuredClone(e), text: `${w.src.card.name}: effetto rimandato.`, ...(ev.o !== undefined && { subject: ev.o }), subjectPlayer: ev.q ?? ev.p, ...(ev.n !== undefined && { amount: ev.n }), d31: { ...w.data, to: ev.to, p: ev.p } } as unknown as StackItem;
    if (w.now) resolveEffects(state, w.ctl, w.src, it.effects, [], it); else pushStack(state, it);
  }
});

// ————— Nomi —————

/** Fa scegliere un nome di carta fra quelli visibili (l'IA prende il primo, il più utile). */
export function askName(c: Ctx, tag: string, sp = '', o: { p?: PlayerId; no?: string[]; ai?: string[] } = {}) {
  let l = names21(c.s, o.p ?? c.me, sp).filter((n) => !o.no?.includes(n));
  if (o.ai) l = [...new Set([...o.ai.filter((n) => l.includes(n) || true), ...l])];
  l = l.slice(0, 300);
  c.v[`&${tag}`] = l;
  if (l.length) c.opt(tag, l, { ...(o.p !== undefined && { p: o.p }), txt: 'quale nome scegli?' });
}
export const gotName = (c: Ctx, tag: string): string => (c.v[`&${tag}`] as string[] | undefined)?.[Math.max(0, c.i(tag))] ?? '';
export const name1 = (o: CardObject | undefined): string => o?.card.faces?.[0]?.name ?? o?.card.name ?? '';

// ————— Magie vietate —————

interface No { p?: PlayerId; notP?: PlayerId; name?: string; names?: string[]; sp?: string; from?: 'hand'; land?: boolean; src?: number; until: 'turn' | 'next' | 'game'; own: PlayerId; t: number }
const live = (state: GameState, x: { until: string; own: PlayerId; t: number }) => (x.until === 'turn' ? x.t === state.turn : x.until === 'next' ? !(state.active === x.own && state.turn > x.t) : true);
/** `p` (o tutti tranne `notP`) non può lanciare magie (e giocare terre con `land`) che corrispondono. */
export function forbid(c: Ctx, n: Omit<No, 'own' | 't'>) { const l = ((st11(c.s).no31 ??= []) as No[]); st11(c.s).no31 = l.filter((x) => live(c.s, x)); (st11(c.s).no31 as No[]).push({ ...n, own: c.me, t: c.s.turn }); }
ACT31.noCast = (state, player, o) => {
  // Lukka: solo finché chi l'ha esiliata controlla un planeswalker Lukka.
  if (o.x11?.lukka31 !== undefined && state.players[o.owner].exile.includes(o) && !state.battlefield.some((x) => x.controller === player && /Planeswalker — Lukka/.test(x.obj.card.typeLine))) return true;
  const l = st11(state).no31 as No[] | undefined;
  if (!l?.length) return false;
  const land = /\bLand\b/.test(o.card.faces?.[0]?.typeLine ?? o.card.typeLine);
  return l.some((n) => live(state, n) && (n.p === undefined || n.p === player) && n.notP !== player && (!land || !!n.land) && (n.src === undefined || !!findPerm(state, n.src)) && (!n.name || name1(o) === n.name) && (!n.names || n.names.includes(name1(o))) && (!n.sp || castSpec16(o, n.sp)) && (!n.from || state.players[player].hand.includes(o)));
};

// ————— Attacchi —————

interface Must {
  /** Queste creature, o tutte quelle di `ctl` (che corrispondono a `sp`). */
  ids?: number[]; ctl?: PlayerId; sp?: string;
  /** Chi devono attaccare (giocatore o permanente); `no`: non possono proprio attaccare. */
  def?: PlayerId; pw?: number; no?: boolean; onlyIds?: number[]; pay?: number; you?: PlayerId;
  /** Vale nel turno di questo giocatore (il prossimo), in questo turno, o fino al tuo prossimo turno. */
  until: 'turn' | 'next' | 'their'; tp?: PlayerId; T?: number; own: PlayerId; t: number;
}
const musts = (state: GameState) => (st11(state).must31 ??= []) as Must[];
export function must(c: Ctx, m: Omit<Must, 'own' | 't'>) { musts(c.s).push({ ...m, own: c.me, t: c.s.turn }); }
const on = (state: GameState, m: Must) => (m.until === 'their' ? state.active === m.tp && state.turn > m.t && (m.T === undefined || m.T === state.turn) : live(state, m));
let S31: GameState | undefined;
const hit = (state: GameState, m: Must, x: Permanent) => on(state, m) && (m.ids ? m.ids.includes(x.obj.id) : (m.ctl === undefined || x.controller === m.ctl) && (!m.sp || permSpec18(x, m.sp)));
ACT31.must = (x) => !!S31 && ((st11(S31).must31 ?? []) as Must[]).some((m) => !m.no && !m.pay && !m.onlyIds && hit(S31!, m, x) && (m.pw === undefined || !!findPerm(S31!, m.pw)));
ACT31.allow = (state, x, d, pw) => {
  S31 = state;
  for (const m of (st11(state).must31 ?? []) as Must[]) {
    if (!on(state, m)) continue;
    if (m.no && hit(state, m, x)) return false;
    if (m.onlyIds && x.controller === m.ctl && !m.onlyIds.includes(x.obj.id)) return false;
    if (m.def !== undefined && !m.no && hit(state, m, x) && d !== m.def && !state.players[m.def].lost && m.def !== x.controller) return false;
    if (m.pw !== undefined && hit(state, m, x)) { const w = findPerm(state, m.pw); if (w && w.controller !== x.controller && (d !== w.controller || (pw !== undefined && pw !== m.pw))) return false; }
  }
  const dir = ((st11(state).dir31 ?? []) as { until: string; own: PlayerId; t: number; left: boolean }[]).filter((y) => live(state, y)).at(-1);
  if (dir && d !== near(state, x.controller, dir.left)) return false;
  return true;
};
/** L'avversario più vicino a sinistra (chi gioca dopo) o a destra. */
export function near(state: GameState, p: PlayerId, left: boolean): PlayerId | undefined { const n = state.players.length; for (let i = 1; i < n; i++) { const q = (p + (left ? i : n - i)) % n; if (!state.players[q].lost) return q; } return undefined; }
export function setDir(c: Ctx, left: boolean) { ((st11(c.s).dir31 ??= []) as object[]).push({ until: 'next', own: c.me, t: c.s.turn, left }); }
ACT31.attacks = (state, player, as0, legal, ok) => {
  S31 = state;
  let as = as0;
  const human = state.players[player].isHuman;
  const ms = ((st11(state).must31 ?? []) as Must[]).filter((m) => on(state, m) && !m.no && !m.pay && !m.onlyIds);
  for (const x of legal) {
    const mine = ms.filter((m) => hit(state, m, x));
    if (!mine.length) continue;
    const at = as.find((a) => a.attacker === x.obj.id) as { attacker: number; defender: PlayerId; planeswalker?: number } | undefined;
    const pw = mine.find((m) => { const w = m.pw === undefined ? undefined : findPerm(state, m.pw); return !!w && /\bPlaneswalker\b/.test(w.obj.card.typeLine) && w.controller !== player && ok(x, w.controller); });
    const d = opponents(state, player).map((q) => q.id).find((q) => ok(x, q));
    if (d === undefined) continue;
    if (!at) { if (human) throw new IllegalAction(`${x.obj.card.name} deve attaccare se può.`); as = [...as, { attacker: x.obj.id, defender: d, ...(pw && { planeswalker: pw.pw }) } as never]; continue; }
    const wrong = !ok(x, at.defender) || (pw && at.planeswalker !== pw.pw);
    if (wrong) { if (human) throw new IllegalAction(`${x.obj.card.name} deve attaccare ${pw ? findPerm(state, pw.pw!)!.obj.card.name : state.players[d].name}.`); as = as.map((a) => (a === (at as never) ? ({ attacker: x.obj.id, defender: d, ...(pw && { planeswalker: pw.pw }) } as never) : a)); }
  }
  return as;
};

// ————— Pagare per attaccare —————

interface Tax { me?: PlayerId; life?: number; mana?: number; until: 'turn' | 'next'; own: PlayerId; t: number }
/** Chi attacca `me` (o chiunque) paga `life` punti vita o `mana` mana per ogni creatura. */
export function tax(c: Ctx, t: Omit<Tax, 'own' | 't'>) { ((st11(c.s).taxA31 ??= []) as Tax[]).push({ ...t, own: c.me, t: c.s.turn }); }
ACT31.pay = (state, player, as) => {
  const l = ((st11(state).taxA31 ?? []) as Tax[]).filter((t) => live(state, t));
  if (!l.length || !as.length) return as;
  const q = state.players[player];
  const of = (d: PlayerId) => l.filter((t) => t.me === undefined || t.me === d);
  const need = (xs: typeof as) => ({ life: xs.reduce((n, a) => n + of(a.defender).reduce((m, t) => m + (t.life ?? 0), 0), 0), mana: xs.reduce((n, a) => n + of(a.defender).reduce((m, t) => m + (t.mana ?? 0), 0), 0) });
  let ok = as;
  const can = (xs: typeof as) => { const n = need(xs); return n.life <= (q.isHuman ? q.life : Math.max(0, q.life - 10)) && (!n.mana || !!planPayment(state, player, { generic: n.mana, pips: [] })); };
  if (!can(ok)) { if (q.isHuman) throw new IllegalAction(`Per attaccare così servono ${need(ok).life} punti vita e {${need(ok).mana}}.`); ok = [...as]; while (ok.length && !can(ok)) ok = ok.slice(0, -1); }
  const n = need(ok);
  if (n.life) { loseLife(state, player, n.life); vita32(state, player, n.life); log(state, `${q.name} paga ${n.life} punti vita per attaccare.`, player); }
  if (n.mana) { pay(state, player, planPayment(state, player, { generic: n.mana, pips: [] })!); log(state, `${q.name} paga {${n.mana}} per attaccare.`, player); }
  return ok;
};

/** Cadenza di guerra: chi blocca paga {X} per ogni bloccante. */
ACT31.payBlk = (state, player, bs) => {
  const n = ((st11(state).blkTax31 ?? []) as { t: number; n: number }[]).filter((x) => x.t === state.turn).reduce((a, x) => a + x.n, 0);
  if (!n || !bs.length) return;
  const cost = (k: number) => ({ generic: n * k, pips: [] });
  const k = new Set(bs.map((b) => b.blocker)).size;
  if (!planPayment(state, player, cost(k))) {
    if (state.players[player].isHuman) throw new IllegalAction(`Per bloccare così servono {${n * k}}.`);
    while (bs.length && !planPayment(state, player, cost(new Set(bs.map((b) => b.blocker)).size))) bs.pop();
    // Senza abbastanza bloccanti per minaccia il blocco cade.
    for (const b of [...bs]) { const a = findPerm(state, b.attacker); if (a && hasKw(a.obj, 'menace') && bs.filter((y) => y.attacker === b.attacker).length === 1) bs.splice(bs.indexOf(b), 1); }
  }
  const m = n * new Set(bs.map((b) => b.blocker)).size;
  if (!m) return;
  pay(state, player, planPayment(state, player, { generic: m, pips: [] })!);
  log(state, `${state.players[player].name} paga {${m}} per bloccare.`, player);
};

// ————— Turni controllati da un altro —————

interface Ctl { who: PlayerId; by: PlayerId; combat?: boolean; t: number ; extra?: boolean }
const CTL = 'ctlTurno31';
/** `by` controlla il prossimo turno (o combattimento) di `who`. */
export function controlTurn(c: Ctx, who: PlayerId, combat = false, extra = false) {
  const l = ((st11(c.s)[CTL] ??= []) as Ctl[]);
  l.push({ who, by: c.me, t: c.s.turn, ...(combat && { combat: true }), ...(extra && { extra: true }) });
  c.log(`${c.name()} controllerà ${c.name(who)} ${combat ? 'nella sua prossima fase di combattimento' : 'nel suo prossimo turno'}.`);
}
interface Now { who: PlayerId; by: PlayerId; T: number; human: boolean; combat?: boolean; tgt?: PlayerId }
const now = (state: GameState) => st11(state).ctlNow31 as Now | undefined;
export const controlled31 = (state: GameState, p: PlayerId): PlayerId | undefined => { const n = now(state); return n && n.T === state.turn && n.who === p ? n.by : undefined; };
ACT31.turn = (state, player) => {
  S31 = state;
  const was = now(state);
  if (was) { if (was.human) state.players[was.who].isHuman = true; delete st11(state).ctlNow31; }
  for (const m of musts(state)) if (m.until === 'their' && m.tp === player && state.turn > m.t) m.T ??= state.turn;
  st11(state).must31 = musts(state).filter((m) => (m.until === 'their' ? m.T === undefined || m.T === state.turn : live(state, m)));
  const l = (st11(state)[CTL] ?? []) as Ctl[];
  const mine = l.filter((x) => x.who === player);
  if (!mine.length) return;
  st11(state)[CTL] = l.filter((x) => x.who !== player) as never;
  // Se più giocatori controllano lo stesso turno vale l'ultimo effetto.
  const k = mine.filter((x) => !state.players[x.by].lost && x.by !== player).at(-1);
  if (!k) return;
  const q = state.players[player];
  // Emrakul: dopo quel turno il giocatore controllato ne gioca uno in più.
  if (mine.some((x) => x.extra)) (state.extraTurns ??= []).unshift(player);
  const n: Now = { who: player, by: k.by, T: state.turn, human: q.isHuman, ...(k.combat && { combat: true }) };
  st11(state).ctlNow31 = n as never;
  if (q.isHuman) q.isHuman = false;
  log(state, `${state.players[k.by].name} controlla ${q.name} ${k.combat ? 'nel combattimento di questo turno' : 'per questo turno'}.`, k.by);
  const tg = alivePlayers(state).filter((y) => y.id !== player && y.id !== k.by);
  if (state.players[k.by].isHuman && tg.length) askOpt10(state, k.by, { id: -31, card: { name: 'Controllo del turno' } } as CardObject, { why: 'ctl31', options: ['Nessuno', ...tg.map((y) => y.name)], min: 1, max: 1, ai: [1] }, `chi attacca ${q.name}?`);
  else n.tgt = tg.sort((a, b) => b.life - a.life)[0]?.id;
};
defineEffect({ id: 'ctl31', resolve: () => true, pick: ({ state, picks }) => { const n = now(state); if (n) { const tg = alivePlayers(state).filter((y) => y.id !== n.who && y.id !== n.by); const i = picks[0] ?? 0; if (i > 0) n.tgt = tg[i - 1]?.id; } return true; } });
/** Chi è controllato non lancia niente e attacca con tutto chi vuole l'altro giocatore. */
ACT31.decide = (state, me) => {
  const n = now(state);
  if (!n || n.who !== me || n.T !== state.turn || state.active !== me) return undefined;
  const top = state.stack[state.stack.length - 1];
  if (top) return top.controller !== me ? { type: 'pass' } : undefined;
  if (state.step === 'attack') { const d = n.tgt; return { type: 'declareAttackers', attacks: d === undefined ? [] : possibleAttackers(state, me).filter((x) => ACT31.allow!(state, x, d)).map((x) => ({ attacker: x.obj.id, defender: d })) }; }
  if (n.combat) return undefined;
  if (state.step === 'main1') return creaturesOf(state, me).length ? { type: 'goToCombat' } : { type: 'endTurn' };
  if (state.step === 'main2') return { type: 'endTurn' };
  return undefined;
};

// ————— Fuori fase —————

/** Il permanente non rientra in fase finché `src` resta sul campo (e TAPpato, con `tap`), o fino a un turno. */
export function lockPhase(x: Permanent, d: { src?: number; tap?: boolean; me?: PlayerId; t?: number }) { bag(x).phA31 = d as never; }
ACT31.noPhaseIn = (state, x) => {
  const d = x.x11?.phA31 as { src?: number; tap?: boolean; me?: PlayerId; T?: number } | undefined;
  if (!d) return false;
  if (d.me !== undefined) return d.T === undefined || state.turn <= d.T;
  const w = d.src === undefined ? undefined : findPerm(state, d.src);
  return !!w && (!d.tap || w.tapped);
};
/** Rientra subito in fase (quando ~ si STAPpa o lascia il campo). */
export function phaseInNow(state: GameState) {
  const l = (state.phased ?? []).filter((x) => { const d = x.x11?.phA31 as { me?: PlayerId } | undefined; return d && d.me === undefined && !ACT31.noPhaseIn!(state, x); });
  if (!l.length) return;
  const all = [...l, ...(state.phased ?? []).filter((x) => l.some((y) => y.obj.id === x.attachedTo))];
  state.phased = (state.phased ?? []).filter((x) => !all.includes(x));
  for (const x of all) { delete x.x11?.phA31; state.battlefield.push(x); log(state, `${nm(state, x.obj)} torna in fase.`, x.controller); }
}
// ————— "Quando ~ si STAPpa o lascia il campo" —————

interface Gone { src: CardObject; ctl: PlayerId; tap: boolean; do: string; d: Record<string, unknown> }
/** Quando ~ lascia il campo (o si STAPpa, con `tap`) esegue `text`; `data` tiene i dati. */
export function whenGone(c: Ctx, tap: boolean, text: string, d: Record<string, unknown> = {}) { ((st11(c.s).gone31 ??= []) as Gone[]).push({ src: c.src, ctl: c.me, tap, do: text, d }); }
const prev30 = ACT30.event;
ACT30.event = (state, ev) => {
  prev30?.(state, ev);
  if (ev.e !== 't:sba') return;
  if (state.phased?.some((x) => x.x11?.phA31)) phaseInNow(state);
  const l = st11(state).gone31 as Gone[] | undefined;
  if (!l?.length) return;
  for (const g of [...l]) {
    const x = findPerm(state, g.src.id);
    if (x && (!g.tap || x.tapped)) continue;
    l.splice(l.indexOf(g), 1);
    const e = eff30(g.do);
    if (e) pushStack(state, { id: state.nextId++, kind: 'trigger', source: g.src, controller: g.ctl, effects: structuredClone(e), text: `${g.src.card.name}: effetto rimandato.`, d31: g.d } as unknown as StackItem);
  }
};
// ————— Carte che ottengono un'abilità nel cimitero fino a fine turno —————

interface Gy { id: number; base: Card; card: Card; t: number }
/** La carta nel cimitero ottiene una riga in più fino a fine turno ("gains embalm"). */
export function gyGain(c: Ctx, o: CardObject, line: string) {
  const f = o.card.faces?.[0], base = o.card;
  const card: Card = { ...base, id: `${base.id}:g31:${line}`, oracleText: `${f?.oracleText ?? base.oracleText}\n${line}`.trim(), ...(f && { faces: [{ ...f, oracleText: `${f.oracleText}\n${line}`.trim() }, ...base.faces!.slice(1)] }) };
  o.card = card;
  ((st11(c.s).gy31 ??= []) as Gy[]).push({ id: o.id, base, card, t: c.s.turn });
  c.log(`${base.name} ottiene fino a fine turno: ${line}`);
}
/** Le si può lanciare dal cimitero in questo turno. */
export function castGy(c: Ctx, os: CardObject[]) { for (const o of os) ((st11(c.s).graveCast ??= []) as object[]).push({ player: c.me, obj: o.id, turn: c.s.turn }); if (os.length) c.log(`${c.name()} può lanciare dal cimitero: ${os.map((o) => o.card.name).join(', ')}.`); }
const unGy = (state: GameState) => {
  const l = st11(state).gy31 as Gy[] | undefined;
  if (!l?.length) return;
  const all = [...state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand, ...q.library, ...q.commandZone]), ...state.battlefield.map((x) => x.obj), ...state.stack.map((i) => i.source)];
  for (const g of [...l].reverse()) { for (const o of all) { if (o.id === g.id && o.card.id === g.card.id) o.card = g.base; if (o.orig10?.id === g.card.id) o.orig10 = g.base; } }
  st11(state).gy31 = [] as never;
};
const prevTurn = ACT31.turn;
ACT31.turn = (state, p) => {
  unGy(state);
  // "Until the end of your next turn, they can't phase in".
  for (const x of state.phased ?? []) { const d = x.x11?.phA31 as { me?: PlayerId; t?: number; T?: number } | undefined; if (d?.me === p && d.T === undefined && state.turn > (d.t ?? 0)) d.T = state.turn; }
  // Magus of the Unseen: l'artefatto torna TAPpato.
  for (const x of state.battlefield) if (x.x11?.tapEnd31 !== undefined && Number(x.x11.tapEnd31) < state.turn) { delete x.x11.tapEnd31; x.tapped = true; }
  prevTurn?.(state, p);
};
// ————— Bloccare e attivare —————

interface Nob { ids?: number[]; sp?: string; ctl?: PlayerId; until: 'turn' | 'next'; own: PlayerId; t: number; atk?: number[] }
/** Queste creature non possono bloccare (o non possono bloccare `atk`). */
export function noBlk(c: Ctx, n: Omit<Nob, 'own' | 't'>) { ((st11(c.s).nob31 ??= []) as Nob[]).push({ ...n, own: c.me, t: c.s.turn }); }
ACT31.noBlock = (state, b, a) => ((st11(state).nob31 ?? []) as Nob[]).some((n) => live(state, n) && (!n.ids || n.ids.includes(b.obj.id)) && (n.ctl === undefined || b.controller === n.ctl) && (!n.sp || permSpec18(b, n.sp)) && (!n.atk || n.atk.includes(a.obj.id)));
/** Le abilità attivate di `x` non si possono attivare. */
export function noAct(c: Ctx, x: Permanent, until: 'turn' | 'next' = 'next') { ((st11(c.s).na30 ??= []) as object[]).push({ id: x.obj.id, until, own: c.me, t: c.s.turn, src: c.src.id }); }

// ————— "When it regenerates this way" —————

export interface Reg { k: 'sentry' | 'm1' | 'p1'; p?: PlayerId }
ACT31.regen = (state, x) => {
  const l = x.x11?.regDo31 as Reg[] | undefined;
  const d = l?.shift();
  if (!d) return;
  if (d.k === 'sentry') { if (d.p !== undefined && !state.players[d.p].lost) pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: d.p, effects: structuredClone(eff30('You may draw a card.')!), text: `${x.obj.card.name}: può pescare.` } as StackItem); } else { x.counters = (x.counters ?? 0) + (d.k === 'p1' ? 1 : -1); log(state, `${nm(state, x.obj)}: un segnalino ${d.k === 'p1' ? '+1/+1' : '-1/-1'}.`, x.controller); refreshAttachments(state); }
};
export const regDo = (c: Ctx, d: Reg) => { if (c.self) (bag(c.self).regDo31 = [...((c.self.x11?.regDo31 as Reg[] | undefined) ?? []), d] as never); };

// ————— Sconti di un turno —————

const prevSpell = ACT30.spell;
ACT30.spell = (state, o) => (prevSpell?.(state, o) ?? 0) + ((st11(state).nomeMeno31 ?? []) as { n: string; t: number; k: number }[]).filter((x) => x.t === state.turn && x.n === name1(o)).reduce((n, x) => n + x.k, 0) + ((o.x11?.less31 as { t: number; n: number } | undefined)?.t === state.turn ? (o.x11!.less31 as { n: number }).n : 0);
export { isCreature };
