/** Ondata 31, spells: passi e scelte in più per i programmi (magie in pila, carte rivelate o permanenti, carte sospese, obblighi di attacco). */
import { bag, castFreeAsAbility, cmcOf, findPerm, hasSubtype, isLand, log, nm, permValue0, refreshAttachments } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem } from '../types.ts';
import { GROUP30, anyObj, ask, ids, label } from './w29-spells-run.ts';
import type { Run } from './w29-spells-run.ts';
import { cardVal, quota } from './w30-spellrest-ops.ts';
import { def, next, run } from './w30-spellrest-lib.ts';
import type { Item, S } from './w30-spellrest-lib.ts';
import { defineOp } from './w30-spelltarget-lib.ts';

export { altrui, anyT, askCards, askPerms, askType, campo, cardVal, caso, inOrdine, moneta, quota, suo, turno, turnoPrima, typesIn, uno } from './w30-spellrest-ops.ts';

/** Sceglie magie (o abilità) in pila; in `o[v]` gli id degli elementi della pila. */
export function poi31(r: Run, v: string, ok: (it: StackItem) => boolean, max: number, txt: string, min = 0): void {
  const l = r.state.stack.filter((it) => !it.choice && it.source !== r.source && ok(it)).reverse();
  r.c.o[v] = [];
  if (!l.length) return;
  ask(r, r.player, v, l.map((it) => `${it.source.card.name} — ${r.state.players[it.controller].name}`), l.map((it) => it.id), min, Math.min(max, l.length), l.map((_, i) => i).slice(0, max), txt);
}
/** "Reveal a … card from your hand or choose a … you control": una scelta sola fra mano e campo. In `o[v]`; `n[v+':m']` = 1 se viene dalla mano. */
export function svela(v: string, ok: (o: CardObject, r: Run) => boolean, o: { min?: number; max?: number; txt: string; score?: (y: Permanent) => number; mano?: boolean; exile?: (o: CardObject, r: Run) => boolean }): S[] {
  return [run((r) => {
    const q = r.state.players[r.player];
    const ps = r.state.battlefield.filter((y) => y.controller === r.player && ok(y.obj, r));
    const cs = [...(o.mano === false ? [] : q.hand.filter((c) => c !== r.source && ok(c, r))), ...(o.exile ? q.exile.filter((c) => o.exile!(c, r)) : [])];
    const l = [...ps.map((y) => ({ id: y.obj.id, t: label(r, y), s: o.score ? o.score(y) : permValue0(y) })), ...cs.map((c) => ({ id: c.id, t: `${c.card.name} (${q.hand.includes(c) ? 'dalla mano' : 'in esilio'})`, s: (Number(c.card.power ?? 0) || 0) - 0.5 }))].sort((a, b) => b.s - a.s);
    r.c.o[v] = [];
    if (!l.length) return;
    const max = Math.min(o.max ?? 1, l.length);
    ask(r, r.player, v, l.map((y) => y.t), l.map((y) => y.id), Math.min(o.min ?? 1, max), max, [...Array(max).keys()], o.txt);
  }), run((r) => {
    const l = ids(r, v).map((i) => anyObj(r, i)?.card.name).filter(Boolean);
    if (l.length) log(r.state, `Rivelate o scelte: ${l.join(', ')}.`, r.player, ids(r, v).map((i) => anyObj(r, i)).filter((y) => !r.state.battlefield.some((x) => x.obj === y)));
  })];
}
export const quantiSvela = (s: GameState, p: PlayerId, o: CardObject, ok: (c: CardObject) => boolean): number => s.players[p].hand.filter((c) => c !== o && ok(c)).length + s.battlefield.filter((y) => y.controller === p && ok(y.obj)).length;

// ————— Carte sospese —————
/** Un segnalino tempo in più o in meno su un permanente o su una carta sospesa (all'ultimo si lancia). */
export function tempo31(r: Run, id: number | undefined, d: number): void {
  if (id === undefined) return;
  const y = findPerm(r.state, id);
  if (y) {
    if ((y.time ?? 0) > 0) y.time = Math.max(0, (y.time ?? 0) + d); else if (y.named) y.named.time = Math.max(0, (y.named.time ?? 0) + d);
    log(r.state, `${nm(r.state, y.obj)}: ${(y.time ?? 0) + (y.named?.time ?? 0)} segnalini tempo.`, r.player);
    return;
  }
  const s = (r.state.suspended ?? []).find((x) => x.obj === id);
  if (!s) return;
  s.time = Math.max(0, s.time + d);
  const ex = r.state.players[s.player].exile, o = ex.find((x) => x.id === id);
  if (o) log(r.state, `${o.card.name}: ${s.time} segnalini tempo.`, r.player);
  if (s.time > 0) return;
  r.state.suspended = (r.state.suspended ?? []).filter((x) => x !== s);
  if (o) { ex.splice(ex.indexOf(o), 1); o.suspendHaste = true; castFreeAsAbility(r.state, s.player, o, 'Sospendere'); }
}
def('tempo31', (r, s) => { for (const i of ids(r, s.v)) tempo31(r, i, s.n); });
/** "Target permanent or suspended card": permanenti adatti e carte sospese insieme. `harm`: agli altri fa male. */
export const sceltiSosp = (v: string, ok: (y: Permanent) => boolean, txt: string, conSegnalini = false, harm = false): Item[] => [run((r) => {
  const ps = r.state.battlefield.filter((y) => ok(y) && (!conSegnalini || segnalini(y).length > 0) && (y.controller === r.player || !/hexproof|shroud/.test([...(y.bonus?.keywords ?? [])].join())));
  const ss = (r.state.suspended ?? []).map((x) => ({ x, o: r.state.players[x.player].exile.find((c) => c.id === x.obj) })).filter((x) => x.o);
  const val = (mio: boolean, n: number) => (mio !== harm ? n : -n);
  const l = [...ps.map((y) => ({ id: y.obj.id, t: label(r, y), s: val(y.controller === r.player, permValue0(y)) })), ...ss.map(({ x, o }) => ({ id: x.obj, t: `${o!.card.name} (sospesa, ${x.time})`, s: val(x.player === r.player, cardVal(o!)) }))].sort((a, b) => b.s - a.s);
  r.c.o[v] = [];
  if (l.length) ask(r, r.player, v, l.map((y) => y.t), l.map((y) => y.id), 1, 1, [0], `quale permanente o carta sospesa (${txt})?`);
})];
export const haSegnalini = (y: Permanent): boolean => segnalini(y).length > 0;
const segnalini = (y: Permanent): string[] => [...((y.counters ?? 0) > 0 ? ['+1/+1'] : (y.counters ?? 0) < 0 ? ['-1/-1'] : []), ...(['loyalty', 'stun', 'time', 'defense', 'lore', 'oil'] as const).filter((k) => Number((y as never as Record<string, number>)[k] ?? 0) > 0), ...(y.obj.charge ? ['charge'] : []), ...Object.entries(y.named ?? {}).filter(([, n]) => n > 0).map(([k]) => k)];
/** Clockspinning: scegli un tipo di segnalino, poi togline o aggiungine uno. */
defineOp('clock31', (r, s) => {
  const id = ids(r, s.v)[0], y = findPerm(r.state, id ?? -1);
  if (id === undefined) return;
  const ks = y ? segnalini(y) : ['time'];
  next(r, { op: 'fn30', f: 'ancora:clock31', id, ks });
  ask(r, r.player, 'ck', ks.flatMap((k) => [`Aggiungi un segnalino ${k}`, `Togli un segnalino ${k}`]), undefined, 1, 1, [y ? (y.controller === r.player ? 0 : 1) : 1], 'cosa fai?');
});
def('clock31', (r, s) => {
  const i = Math.max(0, r.c.n.ck ?? 0), k = s.ks[i >> 1] as string, d = i % 2 ? -1 : 1, y = findPerm(r.state, s.id);
  if (!y || k === 'time') { tempo31(r, s.id, d); return; }
  r.c.o.ckv = [s.id];
  if (d > 0) next(r, { op: 't30counter', v: 'ckv', k, n: 1 }); else next(r, { op: 't30rmctr', v: 'ckv', k, n: 1 });
  refreshAttachments(r.state);
});
def('unasola31', (r) => { const k = (r.source.x11 ??= {}) as Record<string, unknown>; if (k.una31 === r.state.turn) r.c.q = []; else k.una31 = r.state.turn; });
def('lealta31', (r) => { r.c.n['st:aa'] = r.c.n.evn; });

def('valore31', (r) => { const o = anyObj(r, ids(r, 'evo')[0] ?? -1), it = r.state.stack.find((y) => y.source === o); r.c.n.mv31 = o ? cmcOf(o) + (it?.x ?? 0) * (o.card.manaCost.match(/\{X\}/g)?.length ?? 0) : 0; });
/** Danni divisi (`dividi30`) dalla magia ai bersagli di `b`. */
def('colpisci31', (r) => { for (const [t, k] of quota(r, 'b')) if (k > 0) { if (t.kind === 'perm') r.c.o[`d${t.id}`] = [t.id]; else r.c.p[`d${t.id}`] = [t.id]; next(r, { op: 'dmg', n: k, ...(t.kind === 'perm' ? { v: `d${t.id}` } : { pv: `d${t.id}` }) }); } });

// ————— Lanciare pagando punti vita —————
/** "If you cast a spell this way, pay life equal to its mana value rather than pay its mana cost". */
def('vita31', (r, s) => { for (const i of ids(r, s.v)) { const o = anyObj(r, i); if (o && !isLand(o)) bag(o).vita31 = r.state.turn; } });
GROUP30.gyopp31 = (r, o) => o.owner !== r.player;

/** Una creatura modificata: segnalini, Equipaggiamenti, Aure di chi la controlla. */
export const modificata = (s: GameState, y: Permanent): boolean => segnalini(y).length > 0 || s.battlefield.some((a) => a.attachedTo === y.obj.id && (hasSubtype(a.obj, 'Equipment') || (hasSubtype(a.obj, 'Aura') && a.controller === y.controller)));
