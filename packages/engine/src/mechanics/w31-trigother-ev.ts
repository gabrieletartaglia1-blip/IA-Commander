/**
 * Ondata 31, inneschi su altri eventi: gli eventi che il registro del turno non annotava.
 * `tapMana31` (TAPpato per mana), `gain31` (punti vita guadagnati), `fight31`, `foretell31`, `explo31` (land/nonland),
 * `saga31`/`sagaOk31` (capitolo finale innescato/risolto), `shuf31` (grimorio mescolato), `libIn31` (carte nel grimorio),
 * `ctl31` (cambio di controllo: p = nuovo, q = vecchio), `lost31` (un giocatore ha perso), `ctrOff31` (segnalini tolti),
 * `state31` (inneschi di stato). Gli ultimi si ricavano confrontando lo stato a ogni controllo, e solo se una carta li guarda.
 */
import { bag, findPerm, isCreature, isType, manaChoices, st11 } from '../game.ts';
import { scriptFor } from '../abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem } from '../types.ts';
import { ACT30, MANA32, TRIG31 } from './registry.ts';
import { type Ev, log28, matches31, note, notePerm } from './turn-log.ts';
import { allCtr29 } from './w29-triggers-text.ts';
import './w31-trigother-lib.ts';

const looks = (x: { obj: CardObject }, e: string) => !x.obj.token && !x.obj.faceDown && scriptFor(x.obj.card).triggers.some((t) => t.event === 'log28' && t.filter?.k28?.e === e);
const watched = (s: GameState, e: string) => s.battlefield.some((x) => looks(x, e));

/** `fireWatchers` di un evento che non era annotato. */
export const EV31: Record<string, string> = { tapMana23: 'tapMana31', gainLife: 'gain31', cycleAny16: 'cycle31' };

/** Un grimorio appena mescolato. */
export function shuffled31(s: GameState, arr: unknown) { const q = s.players?.find((y) => y.library === arr); if (q && s.battlefield?.length && watched(s, 'shuf31')) note(s, { e: 'shuf31', p: q.id }); }

/** Un nuovo capitolo di una Saga: se è l'ultimo, l'innesco e poi la sua risoluzione. */
export function saga31(s: GameState, x: Permanent, chapter: number) {
  const max = Math.max(0, ...scriptFor(x.obj.card).triggers.map((t) => t.chapter ?? 0));
  if (!max || chapter !== max) return;
  notePerm(s, 'saga31', x);
  const it = [...s.stack].reverse().find((i) => i.source.id === x.obj.id);
  if (it) ((st11(s).fin31 ??= []) as object[]).push({ it: it.id, o: x.obj.id, card: x.obj.card, p: x.controller });
}
/** L'abilità del capitolo si è risolta davvero (non è stata neutralizzata). */
export function resolved31(s: GameState, it: StackItem) { const l = st11(s).fin31 as { it: number; o: number; card: CardObject['card']; p: PlayerId }[] | undefined; const d = l?.find((y) => y.it === it.id); if (!l || !d) return; l.splice(l.indexOf(d), 1); note(s, { e: 'sagaOk31', p: d.p, o: d.o, c: d.card }); }

/** Mantenimento cumulativo pagato o no (`age31`: n = segnalini età). */
export function upkeepPaid31(s: GameState, x: Permanent, what: string, paid: boolean) { if (/^Mantenimento cum/.test(what)) notePerm(s, 'age31', x, { f: paid ? 'paid' : 'no', n: x.age ?? 0 }); }
/** Un'abilità innescata va in pila per colpa di un permanente che entra o che attacca (`trigOn31`: f = enter/attack, o = la causa, n = l'innesco). */
export function trig31(s: GameState, it: StackItem, event: string, cause: CardObject) {
  if (!watched(s, 'trigOn31')) return;
  const f = /^(?:etb|creatureEtb|permEtb|landfall)$/i.test(event) ? 'enter' : /^(?:attacks|creatureAttacks)$/i.test(event) ? 'attack' : undefined;
  const x = findPerm(s, cause.id);
  if (f && x) notePerm(s, 'trigOn31', x, { f, n: it.id, to: it.source.id, toC: it.source.card, q: it.controller });
}

TRIG31.f = (s, it, ev) => { const x = findPerm(s, ev.o ?? -1); if (x && it && it.source.id !== undefined && watched(s, 'trigOn31')) notePerm(s, 'trigOn31', x, { f: ev.e, n: it.id, to: it.source.id, toC: it.source.card, q: it.controller }); };

let IN = false;
const chain = ACT30.event;
ACT30.event = (s, ev) => {
  chain?.(s, ev);
  const g = st11(s);
  if (ev.e === 'attack' && ev.o !== undefined) { const x = findPerm(s, ev.o); if (x && ev.q !== undefined) ((bag(x.obj).atkNow31 ??= []) as number[]).push(ev.q); return; }
  if (ev.e === 't:combat') { for (const x of s.battlefield) if (x.controller === s.active && (x.obj.x11?.atkNow31 || x.obj.x11?.cbt31)) { bag(x.obj).cbt31 = x.obj.x11?.atkNow31 ?? []; delete x.obj.x11!.atkNow31; } return; }
  if (ev.e === 't:upkeep' || ev.e === 't:end') { note(s, { e: ev.e === 't:end' ? 'fine31' : 'mant31', p: s.active }); return; }
  // Chaos Moon: una Montagna TAPpata per mana ne dà un altro rosso.
  if (ev.e === 'tapMana31') { const m = g.moon31 as { t: number; odd: boolean } | undefined; if (m?.t === s.turn && m.odd && ev.p !== undefined && /\bMountain\b/.test((ev as Ev).c?.typeLine ?? '')) s.players[ev.p].manaPool.push('R'); return; }
  if (ev.e !== 't:sba' || IN || s.step === 'mulligan') return;
  IN = true;
  try {
    // Un giocatore ha perso.
    const lost = s.players.filter((q) => q.lost).map((q) => q.id), was = (g.lost31 as number[] | undefined) ?? [];
    if (lost.length !== was.length) { g.lost31 = lost; for (const p of lost) if (!was.includes(p)) note(s, { e: 'lost31', p }); }
    // Cambi di controllo.
    if (watched(s, 'ctl31') || g.ctl31) {
      const pre = (g.ctl31 as Record<number, PlayerId> | undefined) ?? {}, now: Record<number, PlayerId> = {};
      for (const x of s.battlefield) now[x.obj.id] = x.controller;
      g.ctl31 = now;
      for (const x of [...s.battlefield]) { const p = pre[x.obj.id]; if (p !== undefined && p !== x.controller) notePerm(s, 'ctl31', x, { q: p }); }
    }
    // Carte finite in un grimorio.
    if (watched(s, 'libIn31')) {
      const pre = g.lib31 as number[][] | undefined, now = s.players.map((q) => q.library.map((o) => o.id));
      g.lib31 = now;
      if (pre) for (const q of s.players) { const w = new Set(pre[q.id]); for (const o of q.library) if (!w.has(o.id)) notePerm(s, 'libIn31', { obj: o, controller: q.id }); }
    } else delete g.lib31;
    for (const x of [...s.battlefield]) {
      if (x.obj.token || x.obj.faceDown) continue;
      // Segnalini tolti da questo permanente.
      if (looks(x, 'ctrOff31')) {
        const now = Object.fromEntries([...allCtr29(x), ...(x.time ? [['time', x.time] as [string, number]] : []), ...(x.loyalty ? [['loyalty', x.loyalty] as [string, number]] : [])]);
        const pre = (x.x11?.cs31 as Record<string, number> | undefined) ?? {};
        bag(x).cs31 = now;
        for (const [k, n] of Object.entries(pre)) if ((now[k] ?? 0) < n) notePerm(s, 'ctrOff31', x, { f: k, n: n - (now[k] ?? 0) });
      }
      // Inneschi di stato: una volta sola finché la condizione resta vera.
      for (const [i, t] of scriptFor(x.obj.card).triggers.entries()) {
        const k = t.event === 'log28' ? t.filter?.k28 : undefined;
        if (k?.e !== 'state31') continue;
        const on = matches31(s, x, k, { e: 'state31', p: x.controller, o: x.obj.id, c: x.obj.card } as Ev), key = `st31:${i}`;
        if (on && !x.x11?.[key]) { bag(x)[key] = 1; notePerm(s, 'state31', x); } else if (!on && x.x11?.[key]) delete x.x11[key];
      }
    }
  } finally { IN = false; }
};

/** Indagare (`investig31`), e non "create a Clue token". */
export function investiga31(s: GameState, p: PlayerId, src: CardObject, n: number) { if (/nvestigat/.test(`${src.card.oracleText}${src.card.faces?.map((f) => f.oracleText).join('') ?? ''}`)) for (let i = 0; i < n; i++) note(s, { e: 'investig31', p }); }
/** Con che mana si è pagata una magia: creature e fonti nevose TAPpate (e mana di creature già in riserva). */
export function paid31(s: GameState, p: PlayerId, plan: { tap: Permanent[]; pool: number[] }): { cr: number; snow: string[] } {
  const b = bag(s.players[p]), at = `${s.turn}:${s.step}`, c = b.cr31 as { at: string; n: number } | undefined;
  const pool = c?.at === at ? Math.min(c.n, plan.pool.length) : 0;
  if (pool) c!.n -= pool;
  return { cr: pool + plan.tap.filter((x) => isCreature(x.obj)).length, snow: plan.tap.filter((x) => isType(x.obj, 'Snow')).flatMap((x) => manaChoices(s, p, x) as string[]) };
}
/** Mana fatto a mano da una creatura, finché resta nella riserva. */
export function manaDi31(s: GameState, x: Permanent, n: number, p: PlayerId = x.controller) { if (!isCreature(x.obj) || n <= 0) return; const b = bag(s.players[p]), at = `${s.turn}:${s.step}`, c = b.cr31 as { at: string; n: number } | undefined; b.cr31 = { at, n: (c?.at === at ? c.n : 0) + n }; }
/** Punti vita pagati (costi): `payLife31`. */
export function paga31(s: GameState, p: PlayerId, n: number) { if (n > 0 && !MANA32.life?.(s, p, n)) note(s, { e: 'payLife31', p, n }); }
/** Gli eventi del costo dell'abilità appena attivata (`act30`): sacrifici, punti vita… */
export function costoDi(s: GameState, ev: Ev): Ev[] {
  const l = log28(s).ev, i = l.lastIndexOf(ev), out: Ev[] = [];
  for (let k = i - 1; k >= 0 && ['sac', 'leave', 'die', 'lose', 'tap', 'tapMana31', 'discard', 'payLife31', 'activate', 'gyIn', 'exIn', 'targetPerm', 'target', 'crime', 'ctrOff31'].includes(l[k].e) && l[k].i === ev.i; k--) out.push(l[k]);
  return out;
}
