/** Ondata 31, area activated: costi e condizioni d'attivazione. */
import { sub16 } from '../abilities.ts';
import {
  castSpec16, cmcOf, colorsOf, findPerm, hasSubtype, isCreature, isLand, isType, log, millCards, nm, pay, permValue0, power, refreshAttachments, removePermanent, sacrifice, sacrificeCandidates, st11, toughness,
} from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { discardObj } from './draw.ts';
import { loseLife } from './life.ts';
import { vita32, ACT30 } from './registry.ts';
import { log28 } from './turn-log.ts';
import { give30, kinds30 } from './w30-activated-costs.ts';
import { defineCond, defineCost, defineHead } from './w31-reg-activated.ts';

const mine = (state: GameState, p: PlayerId) => state.battlefield.filter((x) => x.controller === p);
/** Quello che si è dato per l'ultimo costo: lo leggono gli effetti ("the exiled card", "that Equipment"). */
export interface Paid { ids?: number[]; cards?: CardObject[]; n?: number; kind?: string; p?: number; t?: number; k?: string }
export const setPaid = (state: GameState, d: Paid) => { st11(state).pago31 = d as never; };
export const getPaid = (state: GameState): Paid => (st11(state).pago31 as Paid | undefined) ?? {};
/** Le creature TAPpate, le carte esiliate… con i costi del motore. */
export const paidIds = (state: GameState, k: string): number[] => ((st11(state).paid31 as Record<string, number[]> | undefined) ?? {})[k] ?? [];

type Ctx = { state: GameState; player: PlayerId; perm: Permanent; r: object };
/** Un costo fisso: `ok` e `pay`. */
const simple = (id: string, text: string | RegExp, ok: (c: Ctx) => boolean, pay_: (c: Ctx & { x?: number; ids?: number[] }) => void, more: { xs?: (c: Ctx) => number[]; pick?: (c: Ctx & { x: number }) => { perms?: number[]; cards?: CardObject[]; n: number } | undefined } = {}) =>
  defineCost<object>({ id, read: (p) => ((p === `Paga ${id}` || (typeof text === 'string' ? p === text : text.test(p))) ? { ...(more.xs && { x24: true }) } : undefined), ok, pay: pay_, ...more });
const rng = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const tot = (x: Permanent) => Object.values(kinds30(x)).reduce((a, b) => a + b, 0);

const tek = (c: Ctx) => mine(c.state, c.player).filter((x) => x !== c.perm && (isCreature(x.obj) || isType(x.obj, 'Artifact') || isType(x.obj, 'Planeswalker')) && tot(x) > 0);
simple('tek31', 'Remove three counters from among other artifacts, creatures, and planeswalkers you control', (c) => tek(c).reduce((n, x) => n + tot(x), 0) >= 3, (c) => {
  const val: Record<string, number> = { '-1/-1': 0, stun: 0, finality: 0, '+1/+1': 3, loyalty: 5 };
  for (let i = 0; i < 3; i++) { const b = tek(c).flatMap((x) => Object.keys(kinds30(x)).map((k) => ({ x, k, v: val[k] ?? 1 }))).sort((a, d) => a.v - d.v)[0]; if (b) give30(b.x, b.k, -1); }
  refreshAttachments(c.state); log(c.state, `${c.state.players[c.player].name} toglie tre segnalini.`, c.player);
});
simple('lifeX31', 'Pay X life', () => true, (c) => { if (c.x) { loseLife(c.state, c.player, c.x); vita32(c.state, c.player, c.x); } }, { xs: (c) => rng(0, Math.max(0, Math.min(40, c.state.players[c.player].life))) });
const equip = (c: Ctx) => c.state.battlefield.filter((x) => x.attachedTo === c.perm.obj.id && hasSubtype(x.obj, 'Equipment'));
simple('unattA31', 'Unattach an Equipment from ~', (c) => equip(c).length > 0, (c) => { const x = equip(c).find((y) => c.ids?.includes(y.obj.id)) ?? equip(c).sort((a, b) => cmcOf(b.obj) - cmcOf(a.obj))[0]; if (!x) return; x.attachedTo = undefined; setPaid(c.state, { ids: [x.obj.id], n: cmcOf(x.obj) }); refreshAttachments(c.state); log(c.state, `${nm(c.state, x.obj)} si stacca da ${nm(c.state, c.perm.obj)}.`, c.player); }, { pick: (c) => ({ perms: equip(c).map((x) => x.obj.id), n: 1 }) });
const arts = (c: Ctx) => mine(c.state, c.player).filter((x) => x !== c.perm && isType(x.obj, 'Artifact')).sort((a, b) => permValue0(a) - permValue0(b));
/** I sottoinsiemi di artefatti la cui somma dei valori di mana è X (il più economico). */
function sumTo(xs: Permanent[], n: number): Permanent[] | undefined { let best = new Map<number, Permanent[]>([[0, []]]); for (const x of xs) { const nx = new Map(best); for (const [s, l] of best) { const t = s + cmcOf(x.obj); if (t <= 60 && !(nx.has(t) && nx.get(t)!.length)) nx.set(t, [...l, x]); } best = nx; } const l = best.get(n); return l?.length ? l : undefined; }
simple('exArts31', 'Exile one or more other artifacts you control with total mana value X', (c) => arts(c).length > 0, (c) => { const l = sumTo(arts(c), c.x ?? 0) ?? []; for (const x of l) removePermanent(c.state, x, 'exile'); log(c.state, `${c.state.players[c.player].name} esilia ${l.map((x) => x.obj.card.name).join(', ')}.`, c.player); }, { xs: (c) => rng(0, 40).filter((n) => !!sumTo(arts(c), n)) });
simple('reveal31', /^Reveal (?:your hand|the player you chose)$/, () => true, (c) => { const r = c.state.players[c.player]; if (r.hand.length) log(c.state, `${r.name} rivela: ${r.hand.map((o) => o.card.name).join(', ')}.`, c.player, r.hand); });
simple('sacDisc31', 'Sacrifice an artifact or discard a nonland card', (c) => arts({ ...c }).length > 0 || isType(c.perm.obj, 'Artifact') || c.state.players[c.player].hand.some((o) => !isLand(o)), (c) => {
  const h = c.state.players[c.player].hand.filter((o) => !isLand(o)).sort((a, b) => cmcOf(a) - cmcOf(b)), a = arts(c);
  const o = h.find((y) => c.ids?.includes(y.id)), x = a.find((y) => c.ids?.includes(y.obj.id));
  if (x || (!o && a.length && permValue0(a[0]) < 3) || (!o && !h.length)) { const y = x ?? a[0]; if (y) { log(c.state, `${c.state.players[c.player].name} sacrifica ${nm(c.state, y.obj)}.`, c.player); sacrifice(c.state, y); } } else { const d = o ?? h[0]; log(c.state, `${c.state.players[c.player].name} scarta ${d.card.name}.`, c.player); discardObj(c.state, c.player, d); }
}, { pick: (c) => ({ cards: [...arts(c).map((x) => x.obj), ...c.state.players[c.player].hand.filter((o) => !isLand(o))], n: 1 }) });
const timed = (c: Ctx) => ({ perms: mine(c.state, c.player).filter((x) => (kinds30(x).time ?? 0) > 0), susp: (c.state.suspended ?? []).filter((s) => s.player === c.player && s.time > 0) });
simple('time31', 'Remove a time counter from a permanent you control or suspended card you own', (c) => { const t = timed(c); return t.perms.length + t.susp.length > 0; }, (c) => { const t = timed(c); const s = [...t.susp].sort((a, b) => a.time - b.time)[0]; if (s) { s.time--; log(c.state, `Un segnalino tempo in meno (${s.time}).`, c.player); } else if (t.perms[0]) give30(t.perms[0], 'time', -1); });
simple('faceUp31', 'Exile a face-down permanent you control face up', (c) => mine(c.state, c.player).some((x) => x.obj.faceDown), (c) => { const l = mine(c.state, c.player).filter((x) => x.obj.faceDown); const x = l.find((y) => c.ids?.includes(y.obj.id)) ?? l[0]; if (!x) return; setPaid(c.state, { cards: [x.obj], ids: [x.obj.id] }); removePermanent(c.state, x, 'exile'); x.obj.faceDown = undefined; }, { pick: (c) => ({ perms: mine(c.state, c.player).filter((x) => x.obj.faceDown).map((x) => x.obj.id), n: 1 }) });
const spells = (c: Ctx) => c.state.stack.filter((i) => i.kind === 'spell' && i.controller === c.player && !i.choice);
simple('exSpell31', 'Exile a spell you control', (c) => spells(c).length > 0, (c) => { const it = spells(c).at(-1); if (!it) return; c.state.stack.splice(c.state.stack.indexOf(it), 1); setPaid(c.state, { n: cmcOf(it.source) + (it.x ?? 0) * ((it.source.card.manaCost ?? '').match(/\{X\}/g)?.length ?? 0) }); if (!it.source.x11?.copy && !it.source.isToken) c.state.players[it.source.owner].exile.push(it.source); log(c.state, `${it.source.card.name} viene esiliata dalla pila.`, c.player); });
const named = (c: Ctx, n: string) => mine(c.state, c.player).filter((x) => isType(x.obj, 'Artifact') && x.obj.card.name === n);
simple('vecna31', 'Exile ~ and artifacts you control named Eye of Vecna and Hand of Vecna', (c) => named(c, 'Eye of Vecna').length > 0 && named(c, 'Hand of Vecna').length > 0, (c) => { const l = [c.perm, named(c, 'Eye of Vecna')[0], named(c, 'Hand of Vecna')[0]].filter(Boolean); setPaid(c.state, { cards: l.map((x) => x.obj) }); for (const x of l) removePermanent(c.state, x, 'exile'); });
simple('splicer31', 'Choose flying, first strike, trample, or shadow', () => true, () => {});
simple('life2or31', 'Pay 2 life or {2}', (c) => c.state.players[c.player].life >= 2 || !!planPayment(c.state, c.player, parseCost('{2}')), (c) => { const pl = planPayment(c.state, c.player, parseCost('{2}')); if (pl) pay(c.state, c.player, pl); else { loseLife(c.state, c.player, 2); vita32(c.state, c.player, 2); } });
const scav = (c: Ctx) => parseCost(`{${Math.max(0, c.perm.counters ?? 0)}}`);
simple('scav31', 'Pay {1} for each +1/+1 counter on ~', (c) => !!planPayment(c.state, c.player, scav(c)), (c) => { const pl = planPayment(c.state, c.player, scav(c)); if (pl) pay(c.state, c.player, pl); });
/** Bargaining Table: X è il numero di carte in mano a un avversario (il più comodo). */
const tav = (c: Ctx) => parseCost(`{${Math.min(...c.state.players.filter((q) => !q.lost && q.id !== c.player).map((q) => q.hand.length), 99)}}`);
simple('tavolo31', 'Pay the table', (c) => !!planPayment(c.state, c.player, tav(c)), (c) => { const pl = planPayment(c.state, c.player, tav(c)); if (pl) pay(c.state, c.player, pl); });
/** Reflecting Mirror: la X si paga quando l'abilità si risolve. */
simple('specchio31', 'Pay the mirror', () => true, () => {});
const vel = (c: Ctx) => 3 * (c.perm.named?.velocity ?? 0);
simple('velocity31', 'Pay 3 life for each velocity counter on ~', (c) => c.state.players[c.player].life >= vel(c), (c) => { const n = vel(c); if (n) { loseLife(c.state, c.player, n); vita32(c.state, c.player, n); } });
const lastDrawn = (c: Ctx) => { const e = log28(c.state).ev.filter((x) => x.e === 'draw' && x.p === c.player).at(-1); return e && c.state.players[c.player].hand.find((o) => o.id === e.o); };
simple('jandor31', 'Discard the last card you drew this turn', (c) => !!lastDrawn(c), (c) => { const o = lastDrawn(c); if (o) { log(c.state, `${c.state.players[c.player].name} scarta ${o.card.name}.`, c.player); discardObj(c.state, c.player, o); } });
const swords = (c: Ctx) => mine(c.state, c.player).filter((x) => x !== c.perm && isCreature(x.obj)).sort((a, b) => power(a) - power(b));
simple('ages31', 'Sacrifice ~ and any number of creatures you control', () => true, (c) => { const l = c.ids ? swords(c).filter((x) => c.ids!.includes(x.obj.id)) : swords(c).slice(0, c.x ?? 0); const n = l.reduce((s, x) => s + Math.max(0, power(x)), 0); setPaid(c.state, { n, ids: [c.perm.obj.id, ...l.map((x) => x.obj.id)] }); for (const x of [...l, c.perm]) sacrifice(c.state, x); }, { xs: (c) => rng(0, swords(c).length), pick: (c) => ({ perms: swords(c).map((x) => x.obj.id), n: c.x }) });

/** "Remove one or more +1/+1 counters from ~" / "… from among artifacts you control": X è quanti. */
simple('ctrX31', 'Remove one or more +1/+1 counters from ~', (c) => (c.perm.counters ?? 0) > 0, (c) => { give30(c.perm, '+1/+1', -(c.x ?? 1)); refreshAttachments(c.state); }, { xs: (c) => rng(1, c.perm.counters ?? 0) });
const ctrArt = (c: Ctx) => mine(c.state, c.player).filter((x) => isType(x.obj, 'Artifact') && (x.counters ?? 0) > 0);
simple('ctrA31', 'Remove one or more +1/+1 counters from among artifacts you control', (c) => ctrArt(c).length > 0, (c) => { let left = c.x ?? 1; for (const x of ctrArt(c)) { const k = Math.min(left, x.counters ?? 0); give30(x, '+1/+1', -k); left -= k; } refreshAttachments(c.state); }, { xs: (c) => rng(1, ctrArt(c).reduce((n, x) => n + (x.counters ?? 0), 0)) });
/** "Exile one or more creature cards from your graveyard". */
const gyc = (c: Ctx) => c.state.players[c.player].graveyard.filter((o) => isType(o, 'Creature')).sort((a, b) => cmcOf(a) - cmcOf(b));
simple('gyX31', 'Exile one or more creature cards from your graveyard', (c) => gyc(c).length > 0, (c) => { const p = c.state.players[c.player]; const l = (c.ids ? gyc(c).filter((o) => c.ids!.includes(o.id)) : gyc(c)).slice(0, c.x ?? 1); for (const o of l) { p.graveyard.splice(p.graveyard.indexOf(o), 1); p.exile.push(o); } log(c.state, `${p.name} esilia ${l.map((o) => o.card.name).join(', ')} dal cimitero.`, c.player); }, { xs: (c) => rng(1, gyc(c).length), pick: (c) => ({ cards: gyc(c), n: c.x }) });
/** "Exile cards from your graveyard equal to the number of opponents you have". */
const nOpp = (c: Ctx) => c.state.players.filter((q) => !q.lost && q.id !== c.player).length;
simple('araumi31', 'Exile cards from your graveyard equal to the number of opponents you have', (c) => c.state.players[c.player].graveyard.length >= nOpp(c), (c) => { const g = c.state.players[c.player].graveyard; const l = [...g].sort((a, b) => Number(c.ids?.includes(b.id) ?? 0) - Number(c.ids?.includes(a.id) ?? 0) || Number(isCreature(a)) - Number(isCreature(b)) || cmcOf(a) - cmcOf(b)).slice(0, nOpp(c)); for (const o of l) { g.splice(g.indexOf(o), 1); c.state.players[c.player].exile.push(o); } log(c.state, `${c.state.players[c.player].name} esilia ${l.length} carte dal cimitero.`, c.player); }, { pick: (c) => ({ cards: c.state.players[c.player].graveyard, n: nOpp(c) }) });

// ————— Condizioni —————

const cond = (id: string, text: string | RegExp, open: (c: { state: GameState; player: PlayerId; perm?: { obj: CardObject; controller: PlayerId } }) => boolean) => defineCond<object>({ id, read: (c) => ((typeof text === 'string' ? c === text : text.test(c)) ? {} : undefined), open });
const evs = (state: GameState, e: string) => log28(state).ev.filter((x) => x.e === e);
/** Energia e segnalini persi in questo turno: si confrontano le quantità a ogni controllo delle azioni di stato. */
interface Lost { t: number; en: Record<number, number>; lost: Record<number, number>; oil: Record<number, number>; rm: Record<number, boolean> }
const lostNow = (state: GameState): Lost => { const m = st11(state).lostA31 as Lost | undefined; if (m?.t === state.turn) return m; const n: Lost = { t: state.turn, en: m?.en ?? {}, lost: {}, oil: m?.oil ?? {}, rm: {} }; st11(state).lostA31 = n as never; return n; };
const prev = ACT30.event;
ACT30.event = (state, ev) => {
  prev?.(state, ev);
  if (ev.e !== 't:sba') return;
  const l = lostNow(state);
  for (const q of state.players) { const e = q.energy ?? 0; if (e < (l.en[q.id] ?? 0)) l.lost[q.id] = (l.lost[q.id] ?? 0) + l.en[q.id] - e; l.en[q.id] = e; }
  const oil: Record<number, number> = {};
  for (const x of state.battlefield) { const n = x.named?.oil ?? 0, w = l.oil[x.obj.id] ?? 0; if (n < w) l.rm[x.controller] = true; if (n) oil[x.obj.id] = n; }
  l.oil = oil;
};
cond('energy31', "you've paid or lost four or more {E} this turn", ({ state, player }) => { const l = lostNow(state); return (l.lost[player] ?? 0) + Math.max(0, (l.en[player] ?? 0) - (state.players[player].energy ?? 0)) >= 4; });
cond('oil31', /^an oil counter was removed from a permanent you controlled this turn or/, ({ state, player }) => { const l = lostNow(state); return !!l.rm[player] || state.battlefield.some((x) => x.controller === player && (x.named?.oil ?? 0) < (l.oil[x.obj.id] ?? 0)) || evs(state, 'leave').some((e) => e.f === 'graveyard' && (e.cs?.oil ?? 0) > 0); });
cond('jace25', /^there are twenty-five or more loyalty counters among (?:~|Jace)s you control$/, ({ state, player }) => mine(state, player).filter((x) => isType(x.obj, 'Planeswalker') && hasSubtype(x.obj, 'Jace')).reduce((n, x) => n + (x.loyalty ?? 0), 0) >= 25);
cond('bone31', "three or more cards left your graveyard this turn or if you've sacrificed a Food this turn", ({ state, player }) => evs(state, 'gyLeave').filter((e) => e.p === player).length >= 3 || evs(state, 'sac').some((e) => e.p === player && /\bFood\b/.test(e.c?.typeLine ?? '')));
// I mazzi di Commander hanno cento carte.
cond('deck200', 'you had 200 or more cards in your starting deck', () => false);
cond('nineLands31', 'there are nine or more lands with different names among the basic, Sphere, and Locus lands you control', ({ state, player }) => new Set(mine(state, player).filter((x) => isLand(x.obj) && (/\bBasic\b/.test(x.obj.card.typeLine) || hasSubtype(x.obj, 'Sphere') || hasSubtype(x.obj, 'Locus'))).map((x) => x.obj.card.name)).size >= 9);
cond('blue31', '~ is blue', ({ perm }) => !!perm && colorsOf(perm.obj).includes('U'));
cond('attBy31', 'at least one creature is blocking ~', ({ state, perm }) => state.blocks.some((b) => b.attacker === perm?.obj.id));
cond('blkBlue31', '~ blocked or was blocked by a blue creature this turn', ({ state, perm }) => evs(state, 'blk').some((e) => (e.o === perm?.obj.id ? !!e.toC?.colors.includes('U') : e.to === perm?.obj.id && !!e.c?.colors.includes('U'))));
cond('wisps31', '~ was activated fewer times this turn than the number of snow Swamps you control', ({ state, player, perm }) => { const a = perm?.obj.x11?.actN23 as { t: number; n: number } | undefined; return (a?.t === state.turn ? a.n : 0) < mine(state, player).filter((x) => hasSubtype(x.obj, 'Swamp') && castSpec16(x.obj, 'snow')).length; });
cond('harness31', '~ is harnessed', ({ state, perm }) => !!findPerm(state, perm?.obj.id ?? -1)?.x11?.harnessed);

cond('preAtk31', "attackers haven't been declared31", ({ state }) => state.step === 'upkeep' || state.step === 'draw' || state.step === 'main1' || (state.step === 'attack' && !state.attacks.length));
cond('capri31', '~ is attacking you31', ({ state, player, perm }) => state.step === 'attack' && state.attacks.some((a) => a.attacker === perm?.obj.id && a.defender === player));

// ————— Teste —————

defineHead((h) => {
  if (h === 'Whenever an opponent casts a spell with the chosen name') return { e: 'cast', who: 'opp', x29: { name30: 1 } };
  if (h === 'Whenever an opponent activates an ability of a source with the chosen name') return { e: 'act30', who: 'opp', x29: { name30: 1 } };
  if (h === 'Whenever enchanted player casts a spell with the chosen name') return { e: 'cast', encP: true, x29: { name30: 1 } };
  if (h === 'Whenever you put a lore counter on a Saga you control') return { e: 'ctrAny', who: 'you', f: 'lore', act: 'you', sp: 'Saga' };
  return undefined;
});
void sub16; void sacrificeCandidates; void millCards; void toughness;
