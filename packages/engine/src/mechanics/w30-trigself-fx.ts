/** Ondata 30, inneschi su sé stesse: i passi scritti a mano dell'interprete (`fx:…`) e i conti in più. */
import { vita32 } from './registry.ts';
import { withX } from '../abilities.ts';
import type { Effect, Keyword } from '../abilities.ts';
import {
  addTemp, bag, castFreeAsAbility, castSpec16, cmcOf, creaturesOf, enterBattlefield, findPerm, fireTriggers, isCreature, isLand, isType, lifeLost, log, nm, opponents, pay, permValue0, power, pushStack,
  refreshAttachments, removePermanent, resolveEffects, rng, sacrifice, saveRng, shuffle16, st11, toughness, colorsOf, hasSubtype, setLastZ22, legalTargets, dealDamage, hasKw,
} from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import { X_N } from '../text.ts';
import type { CardObject, Permanent, PlayerId, TargetRef } from '../types.ts';
import { CAN30, NUMFX, anyObj, ask, bestCards, cardOk, groupOf, ids, num, objOf, pls, snap30, stat, zoneCards } from './w29-spells-run.ts';
import type { Group, Num, Run, Step, Zone } from './w29-spells-run.ts';
import { allCtr29, putCtr29, takeCtr29 } from './w29-triggers-text.ts';
import { attack29, addLasting29, crewOf, defenderOf, delay29, exiledBy29, type Dur29 } from './w29-triggers-lib.ts';
import { log28 } from './turn-log.ts';
import { becomeCard, ownCard } from './become-copy.ts';
import { takeControl } from './control.ts';
import { discardObj } from './draw.ts';
import { exileToPlay } from './impulse.ts';
import { phaseOut } from './blink.ts';
import { D32 } from './w32-d-hook.ts';
import { defineFx, fx } from './w30-trigself-read.ts';

const perm = (r: Run, id: number | undefined): Permanent | undefined => (id === undefined ? undefined : findPerm(r.state, id));
export const permsOf = (r: Run, v: string): Permanent[] => ids(r, v).map((id) => findPerm(r.state, id)).filter((x): x is Permanent => !!x);
export const cardsOf = (r: Run, v: string): CardObject[] => ids(r, v).map((id) => objOf(r, id)).filter((o): o is CardObject => !!o && !findPerm(r.state, o.id));
const own = (r: Run, o: CardObject) => r.state.players[o.owner];

// ————— Conti —————

const mine = (r: Run): [string, number][] => { const x = findPerm(r.state, r.source.id); return x ? allCtr29(x) : ((r.source.x11?.ctrL29 ?? []) as [string, number][]); };
NUMFX.ctrMe = (r, n) => mine(r).filter(([k]) => !n.c || k === n.c).reduce((t, [, v]) => t + v, 0);
NUMFX.mutate = (r) => Math.max(0, ((findPerm(r.state, r.source.id)?.x11?.mut15 as { order?: unknown[] } | undefined)?.order?.length ?? 1) - 1);
NUMFX.tot = (r, n) => ids(r, n.v).reduce((t, id) => t + stat(r, id, n.c as 'pw'), 0);
NUMFX.max = (r, n) => Math.max(0, ...ids(r, n.v).map((id) => stat(r, id, n.c as 'pw')));
const sts = (r: Run, g: Group, k: string) => groupOf(r, g).filter((x) => k === 'mv' || isCreature(x.obj)).map((x) => (k === 'pw' ? power(x) : k === 'th' ? toughness(x) : cmcOf(x.obj)));
NUMFX.totg = (r, n) => sts(r, n.g!, n.c!).reduce((a, b) => a + b, 0);
NUMFX.maxg = (r, n) => Math.max(0, ...sts(r, n.g!, n.c!));
NUMFX.oppAtk = (r) => new Set(log28(r.state).ev.filter((e) => e.e === 'attack' && e.p === r.player && e.q !== undefined && e.q !== r.player).map((e) => e.q)).size;
NUMFX.sfruttata = (r, n) => { const ev = log28(r.state).ev, i = ev.map((e) => e.e === 'sac' && e.p === r.player).lastIndexOf(true); const o = ev[i]?.o; const l = [...ev].reverse().find((e) => e.e === 'leave' && e.o === o) as { pw?: number; th?: number } | undefined; return (n.c === 'pw' ? l?.pw : l?.th) ?? 0; };
NUMFX.maxVita = (r) => Math.max(...r.state.players.filter((q) => !q.lost).map((q) => q.life));
NUMFX.persa = (r, n) => { const ps = pls(r, n.pv); return log28(r.state).ev.filter((e) => e.e === 'lose' && e.p !== undefined && ps.includes(e.p)).reduce((t, e) => t + (e.n ?? 1), 0); };
NUMFX.oppColpiti = (r) => new Set(log28(r.state).ev.filter((e) => e.e === 'dmg' && e.f === 'combat' && e.q !== undefined && e.to === undefined && e.q !== r.player).map((e) => e.q)).size;
NUMFX.eccesso = (r) => [...log28(r.state).ev].reverse().find((e) => e.e === 'dmg' && (e.x ?? 0) > 0)?.x ?? 0;
NUMFX.ctrTra = (r, n) => groupOf(r, n.g!).reduce((t, x) => t + allCtr29(x).reduce((a, [, v]) => a + v, 0), 0);
NUMFX.maggiore = (r, n) => Math.max(num(r, n.a), num(r, n.b));
NUMFX.rad = (r, n) => pls(r, n.pv).reduce((t, p) => t + Number((r.state.players[p].x11 as Record<string, unknown> | undefined)?.rad22 ?? 0), 0);
NUMFX.tipi = (r, n) => { const os = ids(r, n.v).map((id) => anyObj(r, id)); return ['Artifact', 'Creature', 'Enchantment', 'Instant', 'Land', 'Planeswalker', 'Sorcery', 'Battle', 'Kindred'].filter((t) => os.some((o) => o && isType(o, t))).length; };
NUMFX.kicks = (r) => Number(r.source.x11?.kicks ?? (r.source.kicked ? 1 : 0));
NUMFX.energy = (r) => r.state.players[r.player].energy ?? 0;

// ————— Zone —————

/** Esilia finché questa carta resta sul campo (se è già uscita, non succede nulla). Anche carte di una mano. */
defineFx('hold', (r, s) => {
  const me = findPerm(r.state, r.source.id);
  for (const id of me ? ids(r, s.v) : []) {
    const x = findPerm(r.state, id);
    if (x) { removePermanent(r.state, x, 'exile'); if (own(r, x.obj).exile.includes(x.obj)) (me!.holding ??= []).push(id); }
  }
});
/** Dalla mano (o da un'altra zona) all'esilio finché questa carta resta sul campo: poi torna dov'era. */
defineFx('holdCard', (r, s) => {
  const me = findPerm(r.state, r.source.id);
  for (const o of me ? cardsOf(r, s.v) : []) {
    const q = own(r, o);
    for (const z of [q.hand, q.graveyard, q.library]) if (z.includes(o)) z.splice(z.indexOf(o), 1);
    q.exile.push(o);
    (bag(me!).back30 ??= []).push({ id: o.id, to: s.to ?? 'hand' });
    log(r.state, `${o.card.name} viene esiliata finché ${nm(r.state, me!.obj)} resta sul campo.`, r.player);
  }
});
/** Le carte esiliate da questa carta ("the exiled card", "each card exiled with ~"). */
defineFx('exw', (r, s) => { r.c.o[s.v] = exiledBy29(r.state, r.source.id).map((o) => o.id); });
defineFx('host', (r, s) => { const h = findPerm(r.state, r.source.id)?.attachedTo; r.c.o[s.v] = h === undefined ? [] : [h]; });
defineFx('crew', (r, s) => { r.c.o[s.v] = crewOf(r.state, findPerm(r.state, r.source.id)); });
/** Carte che un giocatore può giocare: come `play`, ma anche "una di quelle" e pagando punti vita. */
defineFx('play', (r, s) => {
  const cs = cardsOf(r, s.v).filter((o) => !s.cast || !isLand(o));
  for (const p of pls(r, s.pv)) {
    const n0 = (r.state.impulse10 ?? []).length;
    exileToPlay(r.state, p, cs, { until: s.until === 'nes' ? (r.state.active === p ? 'turn' : 'next') : s.until, ...((s.free || s.life) && { free: true }), ...(s.any && { anyColor: true }), ...(s.until === 'exiled' && { src: r.source.id }) });
    for (const e of (r.state.impulse10 ?? []).slice(n0) as { one30?: number[]; ctl30?: [number, number]; life30?: boolean }[]) { if (s.life) e.life30 = true; if (s.one) e.one30 = cs.map((o) => o.id); if (s.ctl) e.ctl30 = [r.source.id, r.player]; }
  }
});
/** Lanciare adesso, mentre l'effetto si risolve, pagando il costo (di qualsiasi colore se `any`). */
defineFx('castPay', (r, s) => {
  const o = cardsOf(r, s.v).filter((c) => !isLand(c))[0];
  r.c.o.cast = [];
  if (!o) return;
  const cost = s.any ? { generic: cmcOf(o), pips: [] } : parseCost(o.card.manaCost.split(' // ')[0].replace(/\{X\}/g, '') || '{0}');
  if (!planPayment(r.state, r.player, cost)) return;
  r.c.q.unshift(fx('castPayGo', { id: o.id, cost, ex: s.ex }));
  ask(r, r.player, 'paga', ['No', 'Sì'], undefined, 1, 1, [1], `lanci ${o.card.name} pagandone il costo?`);
});
defineFx('castPayGo', (r, s) => {
  if ((r.c.n.paga ?? 0) !== 1) return;
  const o = objOf(r, s.id), plan = planPayment(r.state, r.player, s.cost);
  if (!o || !plan) return;
  const q = r.state.players.find((p) => [p.hand, p.graveyard, p.exile, p.library, p.commandZone].some((z) => z.includes(o)))!;
  const z = [q.hand, q.graveyard, q.exile, q.library, q.commandZone].find((y) => y.includes(o))!, i = z.indexOf(o);
  z.splice(i, 1);
  if (s.ex) bag(o).exSelf20 = r.state.turn;
  if (castFreeAsAbility(r.state, r.player, o, r.source.card.name)) { pay(r.state, r.player, plan); r.c.o.cast = [o.id]; } else z.splice(i, 0, o);
});
defineFx('toGy', (r, s) => { for (const o of cardsOf(r, s.v)) { const q = own(r, o); for (const z of [q.hand, q.library, q.exile]) if (z.includes(o)) { z.splice(z.indexOf(o), 1); q.graveyard.push(o); } } });

// ————— Inneschi riflessi e rimandati —————

const X0 = (r: Run, e: Effect[]) => withX(e, r.c.x);
void X_N;
defineFx('push', (r, s) => { pushStack(r.state, { id: r.state.nextId++, kind: 'trigger', source: r.source, controller: r.player, effects: [snap30(r), ...X0(r, s.e as Effect[])], text: `${r.source.card.name}: innesco riflesso`, ...(r.item?.subject !== undefined && { subject: r.item.subject }), ...(r.item?.subjectPlayer !== undefined && { subjectPlayer: r.item.subjectPlayer }), ...(r.item?.amount !== undefined && { amount: r.item.amount }) }); });
defineFx('later', (r, s) => { delay29(r.state, { w: s.w, p: s.pv ? pls(r, s.pv)[0] ?? r.player : r.player, src: r.source, e: [snap30(r), ...X0(r, s.e as Effect[])], text: `${r.source.card.name}: effetto rimandato`, ...(r.item?.subject !== undefined && { subject: r.item.subject }), ...(r.item?.subjectPlayer !== undefined && { sp: r.item.subjectPlayer }) }); });

// ————— Permanenti —————

/** Sacrifica e ricorda che cosa è stato davvero sacrificato (`sacd`). */
defineFx('sacv', (r, s) => {
  const xs = permsOf(r, s.v);
  for (const x of xs) { log(r.state, `${r.state.players[x.controller].name} sacrifica ${nm(r.state, x.obj)}.`, x.controller); sacrifice(r.state, x); }
  r.c.o.sacd = xs.filter((x) => !r.state.battlefield.includes(x)).map((x) => x.obj.id);
});
defineFx('conCtr', (r, s) => { r.c.o[s.v] = groupOf(r, s.g).filter((x) => allCtr29(x).some(([k]) => !s.k || k === s.k)).map((x) => x.obj.id); });
defineFx('named', (r, s) => {
  for (const x of permsOf(r, s.v)) { const n = num(r, s.n as Num, x.obj.id); if (n > 0) { putCtr29(r.state, r.player, x, s.k, n); log(r.state, `${n} segnalin${n === 1 ? 'o' : 'i'} ${s.k} su ${nm(r.state, x.obj)}.`, r.player); } }
  refreshAttachments(r.state);
});
/** Toglie fino a N segnalini di un tipo (o di qualunque tipo) da un insieme. */
defineFx('unctr', (r, s) => {
  let left = s.n === undefined ? 1e9 : num(r, s.n as Num), done = 0;
  for (const x of permsOf(r, s.v)) for (const [k, v] of allCtr29(x)) {
    if ((s.k && s.k !== k) || left <= 0) continue;
    const d = Math.min(v, left);
    takeCtr29(x, k, d); left -= d; done += d;
    log(r.state, `${d} segnalini ${k} tolti da ${nm(r.state, x.obj)}.`, r.player);
  }
  r.c.n.tolti = done;
  refreshAttachments(r.state);
});
/** TAPpati e attaccanti (contro `pv`, o contro lo stesso difensore di questa carta). */
defineFx('atk', (r, s) => { for (const x of permsOf(r, s.v)) { x.tapped = true; attack29(r.state, r.player, r.source, x, s.pv ? pls(r, s.pv)[0] : defenderOf(r.state, r.source.id) ?? r.item?.subjectPlayer); } });
defineFx('attach', (r, s) => {
  const h = permsOf(r, s.b)[0];
  if (!h) return;
  for (const x of permsOf(r, s.a)) if (x !== h && x.attachedTo !== h.obj.id) { x.attachedTo = h.obj.id; fireTriggers(r.state, 'attached' as never, [x]); log(r.state, `${nm(r.state, x.obj)} viene assegnata a ${nm(r.state, h.obj)}.`, r.player); }
  refreshAttachments(r.state);
});
defineFx('phase', (r, s) => { for (const x of permsOf(r, s.v)) phaseOut(r.state, x); });
defineFx('steal', (r, s) => { const p = pls(r, s.pv)[0]; if (p !== undefined) for (const x of permsOf(r, s.v)) if (x.controller !== p) takeControl(r.state, p, x); refreshAttachments(r.state); });
defineFx('tapv', (r, s) => { for (const x of permsOf(r, s.v)) x.tapped = !s.un; });
/** Bonus e parole chiave a un insieme, con una durata. */
defineFx('pump', (r, s) => {
  for (const x of permsOf(r, s.v)) {
    const p = num(r, (s.p ?? 0) as Num, x.obj.id) * (s.pm ?? 1), t = num(r, (s.t ?? 0) as Num, x.obj.id) * (s.tm ?? 1);
    if (!s.k) addTemp(x, p, t, (s.kw ?? []) as Keyword[]);
    else addLasting29(r.state, { id: x.obj.id, d: { k: s.k as Dur29['k'], p: r.player, t: r.state.turn, src: r.source.id }, b: { power: p, toughness: t, keywords: (s.kw ?? []) as Keyword[] } });
  }
  refreshAttachments(r.state);
});
/** Diventa una copia di un'altra (permanente o carta). */
defineFx('copyOf', (r, s) => {
  const o = anyObj(r, ids(r, s.of)[0] ?? -1);
  if (o) for (const x of permsOf(r, s.v)) if (x.obj.id !== o.id) { const c = ownCard(o); becomeCard(r.state, x, { ...c, ...(s.keep && { id: `${c.id}:k30:${r.source.card.id}`, oracleText: `${c.oracleText}\n${s.keep}`, faces: undefined, ...(s.name && { name: x.obj.card.name }) }) }, !!s.eot); log(r.state, `${nm(r.state, x.obj)} diventa una copia di ${o.card.name}.`, r.player); }
  refreshAttachments(r.state);
});

// ————— Giocatori —————

defineFx('payMana', (r, s) => { const p = pls(r, s.pv)[0]; const plan = p === undefined ? undefined : planPayment(r.state, p, manaOf(s.m, s.x ? r.c.x : 0)); if (plan) { pay(r.state, p!, plan); log(r.state, `${r.state.players[p!].name} paga ${s.m}${s.x ? ` (X = ${r.c.x})` : ''}.`, p); } });
const manaOf = (m: string, x: number) => { const c = parseCost(m.replace(/\{X\}/g, '') || '{0}'); c.generic += x * (m.match(/\{X\}/g)?.length ?? 0); return c; };
/** Quanto si può pagare al massimo per X (o quante volte lo stesso costo). */
const maxPay = (r: Run, p: PlayerId, m: string, times = false) => { let n = 0; while (n < 40 && planPayment(r.state, p, times ? parseCost(m.repeat(n + 1)) : manaOf(m, n + 1))) n++; return n; };
defineFx('chooseX', (r, s) => {
  const p = pls(r, s.pv)[0] ?? r.player;
  const hi = Math.min(s.top ?? 99, s.e ? r.state.players[p].energy ?? 0 : s.life ? Math.max(0, r.state.players[p].life - 1) : maxPay(r, p, s.m, s.times));
  r.c.q.unshift(fx('setX', { lo: s.lo ?? 0, ...(s.times && { m: s.m, pv: s.pv }) }));
  const o = Array.from({ length: Math.max(1, hi - (s.lo ?? 0) + 1) }, (_, i) => String((s.lo ?? 0) + i));
  ask(r, p, 'px', o, undefined, 1, 1, [s.life ? Math.min(o.length - 1, Math.floor(r.state.players[p].life / 4)) : o.length - 1], s.times ? 'quante volte paghi?' : 'quanto vale X?');
});
defineFx('setX', (r, s) => { r.c.x = (s.lo ?? 0) + Math.max(0, r.c.n.px ?? 0); if (s.m && r.c.x > 0) r.c.q.unshift(fx('payMana', { m: s.m.repeat(r.c.x), pv: s.pv })); });
defineFx('payE', (r, s) => { const q = r.state.players[pls(r, s.pv)[0] ?? r.player]; const n = num(r, s.n as Num); q.energy = Math.max(0, (q.energy ?? 0) - n); log(r.state, `${q.name} paga ${n} energia.`, q.id); });
defineFx('payLife', (r, s) => { const p = pls(r, s.pv)[0]; const n = num(r, s.n as Num); if (p !== undefined && n > 0) { r.state.players[p].life -= n; vita32(r.state, p, n); lifeLost(r.state, p); log(r.state, `${r.state.players[p].name} paga ${n} punti vita.`, p); } });
defineFx('getE', (r, s) => { const n = num(r, s.n as Num); if (n > 0) resolveEffects(r.state, r.player, r.source, [{ kind: 'energy', n } as Effect], [], r.item); });
defineFx('discHand', (r, s) => { for (const p of pls(r, s.pv)) { const cs = [...r.state.players[p].hand]; r.c.o[s.out ?? 'disc'] = cs.map((o) => o.id); for (const o of cs) discardObj(r.state, p, o); log(r.state, `${r.state.players[p].name} scarta la mano (${cs.length} carte).`, p); } });
const evid = (r: Run, p: PlayerId, n: number): CardObject[] | undefined => { const out: CardObject[] = []; let t = 0; for (const o of r.state.players[p].graveyard.filter((c) => c !== r.source).sort((a, b) => cmcOf(b) - cmcOf(a))) { if (t >= n) break; out.push(o); t += cmcOf(o); } return t >= n ? out : undefined; };
defineFx('evidence', (r, s) => { const n = num(r, s.n as Num); const cs = evid(r, r.player, n) ?? []; const q = r.state.players[r.player]; for (const o of cs) { q.graveyard.splice(q.graveyard.indexOf(o), 1); q.exile.push(o); } log(r.state, `${q.name} raccoglie indizi ${n}: esilia ${cs.map((o) => o.card.name).join(', ')}.`, r.player); });
defineFx('forage', (r) => {
  const q = r.state.players[r.player], gy = q.graveyard.filter((o) => o !== r.source).sort((a, b) => cmcOf(a) - cmcOf(b));
  const food = r.state.battlefield.find((x) => x.controller === r.player && hasSubtype(x.obj, 'Food'));
  if (food) sacrifice(r.state, food); else for (const o of gy.slice(0, 3)) { q.graveyard.splice(q.graveyard.indexOf(o), 1); q.exile.push(o); }
  log(r.state, `${q.name} foraggia.`, r.player);
});
/** "Una carta a caso": un sottoinsieme casuale. */
defineFx('rand', (r, s) => { const cs = ids(r, s.from).map((id) => ({ id }) as CardObject); shuffle16(r.state, cs); r.c.o[s.v] = cs.slice(0, num(r, (s.n ?? 1) as Num)).map((o) => o.id); });
export const roll = (r: Run, sides: number): number => { const g = rng(r.state); const v = 1 + Math.floor(g.next() * sides); saveRng(r.state, g); return D32.die?.(r.state, r.player, v, sides) ?? v; };
/** Un dado: il risultato decide la riga; `x`: il risultato è X. */
defineFx('die', (r, s) => {
  const v = roll(r, s.n);
  log(r.state, `${r.state.players[r.player].name} tira un d${s.n}: ${v}.`, r.player);
  fireTriggers(r.state, 'roll22', r.state.battlefield.filter((x) => x.controller === r.player));
  if (s.x) r.c.x = v;
  r.c.n.die = v;
  const row = (s.rows as { lo: number; hi: number; t: Step[] }[] | undefined)?.find((y) => v >= y.lo && v <= y.hi);
  if (row) r.c.q.unshift(...structuredClone(row.t));
});
/** N monete: `heads` vinte, `tails` perse. */
defineFx('coins', (r, s) => { const n = num(r, s.n as Num); let h = 0; for (let i = 0; i < n; i++) h += roll(r, 2) - 1; r.c.n.heads = h; r.c.n.tails = n - h; log(r.state, `${r.state.players[r.player].name} lancia ${n} monet${n === 1 ? 'a' : 'e'}: ${h} vint${h === 1 ? 'a' : 'e'}.`, r.player); });
/** Copia una carta e la si può lanciare senza pagare (o quasi: la copia smette di esistere se non si lancia). */
defineFx('castCopy', (r, s) => {
  const cs = ids(r, s.v).map((id) => objOf(r, id)).filter((o): o is CardObject => !!o && !isLand(o));
  r.c.o.cpy = cs.map((o) => o.id);
  r.c.q.unshift(fx('castCopyGo'));
  if (cs.length) ask(r, r.player, 'cpy', cs.map((o) => o.card.name), cs.map((o) => o.id), 0, Math.min(cs.length, s.max ?? 99), cs.map((_, i) => i), 'quali copie lanci senza pagarne il costo?');
});
defineFx('castCopyGo', (r) => {
  for (const id of [...ids(r, 'cpy')].reverse()) {
    const o = objOf(r, id);
    if (!o) continue;
    const c: CardObject = { id: r.state.nextId++, card: o.card, owner: r.player, isCommander: false, ...(!isType(o, 'Instant') && !isType(o, 'Sorcery') && { isToken: true }) };
    const n = r.state.stack.length;
    if (castFreeAsAbility(r.state, r.player, c, `Copia di ${o.card.name}`)) for (const it of r.state.stack.slice(n)) if (it.source === c) it.copy = true;
  }
});

// ————— Danno diviso —————

/** Bersagli qualsiasi: permanenti (`v`) e giocatori (`v` tra i giocatori). */
defineFx('anyT', (r, s) => {
  const xs = r.state.battlefield.filter((x) => (isCreature(x.obj) || x.loyalty !== undefined) && legal(r, x) && !(s.no && ids(r, s.no).includes(x.obj.id))).sort((a, b) => Number(b.controller !== r.player) - Number(a.controller !== r.player) || permValue0(b) - permValue0(a));
  const ps = [...opponents(r.state, r.player), r.state.players[r.player]].filter((q) => !q.lost && !(s.no && (r.c.p[s.no] ?? []).includes(q.id)));
  r.c.q.unshift(fx('anyTgo', { v: s.v }));
  ask(r, r.player, s.v, [...ps.map((q) => q.name), ...xs.map((x) => `${nm(r.state, x.obj)} (${r.state.players[x.controller].name})`)], [...ps.map((q) => -1 - q.id), ...xs.map((x) => x.obj.id)], s.min ?? 0, s.cap === undefined ? s.max : num(r, s.cap as Num), Array.from({ length: Math.min(ps.length - 1, s.cap === undefined ? s.max === 99 ? 1 : s.max : 9) }, (_, i) => i), 'scegli i bersagli.');
});
defineFx('anyTgo', (r, s) => { const l = ids(r, s.v); r.c.p[s.v] = l.filter((i) => i < 0).map((i) => -1 - i); r.c.o[s.v] = l.filter((i) => i >= 0); });
const legal = (r: Run, x: Permanent) => { const ts = legalTargets(r.state, r.player, { kind: 'c9', id: 'x29', target: 'permanent' } as Effect, r.source); return ts.some((t) => t.kind === 'perm' && t.id === x.obj.id); };
/** Danni divisi a scelta: almeno 1 a ciascun bersaglio. */
defineFx('divide', (r, s) => {
  const n = num(r, s.n as Num);
  const ts: TargetRef[] = [...permsOf(r, s.v).map((x) => ({ kind: 'perm' as const, id: x.obj.id })), ...(r.c.p[s.v] ?? []).map((id) => ({ kind: 'player' as const, id }))].slice(0, Math.max(0, n));
  if (ts.length) r.c.q.unshift(fx('divideGo', { ts, left: n, i: 0, out: [] }));
});
defineFx('divideGo', (r, s) => {
  const ts = s.ts as TargetRef[], out = [...(s.out as number[])];
  if (s.i > 0) out.push(1 + Math.max(0, r.c.n.quota ?? 0));
  const left = (s.left as number) - (s.i > 0 ? out[out.length - 1] : 0), rest = ts.length - (s.i as number) - 1;
  if (rest <= 0) { out.push(left); ts.forEach((t, i) => { if (out[i] > 0 && (t.kind === 'player' || findPerm(r.state, t.id))) dealDamage(r.state, r.source, t, out[i], hasKw(r.source, 'deathtouch')); }); return; }
  r.c.q.unshift(fx('divideGo', { ts, left, i: (s.i as number) + 1, out }));
  const t = ts[s.i as number], x = t.kind === 'perm' ? findPerm(r.state, t.id) : undefined;
  const hi = left - rest, need = x ? Math.min(hi, Math.max(1, toughness(x) - x.damage)) : 1;
  ask(r, r.player, 'quota', Array.from({ length: hi }, (_, i) => String(i + 1)), undefined, 1, 1, [need - 1], `quanti danni a ${x ? nm(r.state, x.obj) : r.state.players[t.id].name}?`);
});

// ————— Controllo e forza —————

defineFx('stealWhile', (r, s) => { for (const x of permsOf(r, s.v)) { if (!findPerm(r.state, r.source.id)) return; resolveEffects(r.state, r.player, r.source, [{ kind: 'c9', id: 'ctl20', s: s.own ? 'ctl' : 'bf', target: 'permanent' } as Effect], [{ kind: 'perm', id: x.obj.id }], r.item); } });
/** Forza e costituzione base uguali a quelle di questa carta, fino a fine turno. */
defineFx('basePt', (r, s) => { const p = stat(r, r.source.id, 'pw'), t = stat(r, r.source.id, 'th'); for (const x of permsOf(r, s.v)) addLasting29(r.state, { id: x.obj.id, d: { k: 'eot', p: r.player, t: r.state.turn, src: r.source.id }, base: [p, t] }); });

// ————— Costi facoltativi —————

/** Si può pagare il costo? 1 = sì, ma all'IA non conviene. */
CAN30.f = (r, by, c0) => {
  const cs = c0 as { k: string; m?: string; n?: Num; g?: Group; z?: Zone; min?: number; ctr?: string; v?: string }[];
  const q = r.state.players[by];
  let out: 0 | 1 | 2 = 2;
  for (const c of cs) {
    const n = c.n === undefined ? 1 : num(r, c.n);
    if (c.k === 'mana') { if (!planPayment(r.state, by, manaOf(c.m!, c.min ?? 0))) return 0; }
    else if (c.k === 'energy') { if ((q.energy ?? 0) < n) return 0; }
    else if (c.k === 'life') { if (q.life < n) return 0; if (q.life <= n * 2 + 3) out = 1; }
    else if (c.k === 'evid') { if (!evid(r, by, n)) return 0; }
    else if (c.k === 'forage') { if (q.graveyard.filter((o) => o !== r.source).length < 3 && !r.state.battlefield.some((x) => x.controller === by && hasSubtype(x.obj, 'Food'))) return 0; }
    else if (c.k === 'hand') { if (q.hand.length > 3) out = 1; }
    else if (c.k === 'card') { const cs2 = zoneCards({ ...r, player: by }, c.z!, 'you').length ? r.state.players[by] : q; const l = (c.z === 'gy' ? cs2.graveyard : cs2.hand).filter((o) => (o !== r.source || c.z === 'hand') && cardOk(r, o, c.g!)); if (l.length < n) return 0; }
    else if (c.k === 'sac') { const xs = r.state.battlefield.filter((x) => x.controller === by && groupOf(r, { ...c.g!, who: undefined }).includes(x)); if (xs.length < n) return 0; if (Math.min(...xs.map(permValue0)) > 4) out = 1; }
    else if (c.k === 'ctr') { const x = perm(r, ids(r, c.v ?? 'me')[0]); if (!x || allCtr29(x).filter(([k]) => !c.ctr || k === c.ctr).reduce((t, [, v]) => t + v, 0) < n) return 0; }
    else if (c.k === 'conCtr') { if (!groupOf(r, c.g!).some((x) => allCtr29(x).some(([k]) => !c.ctr || k === c.ctr))) return 0; }
    else if (c.k === 'me') { if (!perm(r, r.source.id)) return 0; }
  }
  return out;
};
void bestCards; void castSpec16; void creaturesOf; void enterBattlefield; void opponents; void st11; void colorsOf; void setLastZ22;
