/** Ondata 30, gruppo activated: costi non di mana, e righe riscritte perché il motore ne capisca il costo. */
import { spec16Ok } from '../abilities.ts';
import {
  castSpec16, cmcOf, colorsOf, isCreature, isLand, isType, log, nm, noteSac24, pay, permSpec18, permValue0, power, refreshAttachments, removePermanent, sacrifice, st11,
} from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import { num } from '../text.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { addCounters } from './counters.ts';
import { discardObj } from './draw.ts';
import { ACT30, defineCost, defineRewrite } from './w30-reg-activated.ts';

const mine = (state: GameState, player: PlayerId) => state.battlefield.filter((x) => x.controller === player);
const name = (state: GameState, p: PlayerId) => state.players[p].name;
/** I segnalini su un permanente, per tipo. */
export const kinds30 = (x: Permanent): Record<string, number> => ({
  ...((x.counters ?? 0) > 0 && { '+1/+1': x.counters! }), ...((x.counters ?? 0) < 0 && { '-1/-1': -x.counters! }), ...((x.loyalty ?? 0) > 0 && { loyalty: x.loyalty! }), ...((x.stun ?? 0) > 0 && { stun: x.stun! }),
  ...((x.time ?? 0) > 0 && { time: x.time! }), ...((x.lore ?? 0) > 0 && { lore: x.lore! }), ...Object.fromEntries(Object.entries(x.named ?? {}).filter(([, n]) => n > 0)),
});
export function give30(x: Permanent, k: string, n: number) {
  if (k === 'loyalty') x.loyalty = Math.max(0, (x.loyalty ?? 0) + n);
  else if (k === 'stun' && x.stun) x.stun = Math.max(0, x.stun + n);
  else if (k === 'time' && x.time) x.time = Math.max(0, x.time + n);
  else addCounters(x, k, n);
}
const sum = (o: Record<string, number>, ks?: string[]) => Object.entries(o).filter(([k]) => !ks || ks.includes(k)).reduce((a, [, n]) => a + n, 0);
/** Quale segnalino conviene togliere per primo. */
const worstKind = (o: Record<string, number>, ks?: string[]) => Object.keys(o).filter((k) => !ks || ks.includes(k)).sort((a, b) => { const v = (k: string) => (/^(?:-1\/-1|stun|finality)$/.test(k) ? 0 : k === '+1/+1' ? 2 : k === 'loyalty' ? 3 : 1); return v(a) - v(b); })[0];

/** "Remove X counters from an artifact or creature you control", "Remove three counters from among creatures you control". */
defineCost<{ n: number; x24?: true; ks?: string[]; sp: string; among?: boolean }>({
  id: 'rm30',
  read: (p) => {
    const m = /^Remove (a|an|two|three|X) (?:(\+1\/\+1|[a-z]+) counters? or an? ([a-z]+) )?(?:([a-z]+) )?counters? from (among )?(?:an? )?(.+?) you control$/.exec(p);
    if (!m) return undefined;
    const sp = m[6].replace(/, or | and\/or |, /g, ' or ').replace(/\b(creature|artifact|permanent)s\b/g, '$1');
    if (sp !== 'permanent' && !spec16Ok(sp)) return undefined;
    if (!m[5] && /^(?:two|three)$/.test(m[1])) return undefined;
    const ks = m[2] ? [m[2], m[3]] : m[4] ? [m[4]] : undefined;
    return { n: m[1] === 'X' ? 0 : num(m[1]), sp: sp === 'permanent' ? '' : sp, ...(m[1] === 'X' && { x24: true as const }), ...(ks && { ks }), ...(m[5] && { among: true }) };
  },
  ok: ({ state, player, r }) => { const xs = mine(state, player).filter((x) => !r.sp || permSpec18(x, r.sp)).map((x) => sum(kinds30(x), r.ks)); return (r.among ? xs.reduce((a, b) => a + b, 0) : Math.max(0, ...xs)) >= Math.max(1, r.n); },
  xs: ({ state, player, r }) => Array.from({ length: Math.max(0, ...mine(state, player).filter((x) => !r.sp || permSpec18(x, r.sp)).map((x) => sum(kinds30(x), r.ks))) }, (_, i) => i + 1),
  pick: ({ state, player, r, x }) => (r.among ? undefined : { perms: mine(state, player).filter((y) => (!r.sp || permSpec18(y, r.sp)) && sum(kinds30(y), r.ks) >= (r.x24 ? x : r.n)).map((y) => y.obj.id), n: 1 }),
  pay: ({ state, player, r, x, ids }) => {
    let left = r.x24 ? x ?? 0 : r.n;
    const v = (y: Permanent) => { const k = worstKind(kinds30(y), r.ks); return k === '-1/-1' || k === 'stun' ? 0 : k === '+1/+1' ? 5 : k === 'loyalty' ? 9 : 2; };
    const ps = mine(state, player).filter((y) => (!r.sp || permSpec18(y, r.sp)) && sum(kinds30(y), r.ks) >= (r.among ? 1 : left)).sort((a, b) => Number(!!ids?.includes(b.obj.id)) - Number(!!ids?.includes(a.obj.id)) || v(a) - v(b));
    for (const y of r.among ? ps : ps.slice(0, 1)) while (left > 0) { const k = worstKind(kinds30(y), r.ks); if (!k) break; give30(y, k, -1); left--; }
    refreshAttachments(state);
    log(state, `${name(state, player)} toglie i segnalini per il costo.`, player);
  },
});
/** "Sacrifice any number of creatures", "Sacrifice up to three permanents": quanti è la X. */
const anyCands = (state: GameState, player: PlayerId, perm: Permanent, sp: string) => mine(state, player).filter((y) => y !== perm && (!sp || permSpec18(y, sp)));
defineCost<{ sp: string; n: number; x24: true }>({
  id: 'sacAny30',
  read: (p) => { const m = /^Sacrifice (?:(any number of)|up to (two|three)) (?:other )?([a-zA-Z -]+?)s?(?: you control)?$/.exec(p); return m && (m[3] === 'permanent' || spec16Ok(m[3])) ? { sp: m[3] === 'permanent' ? '' : m[3], n: m[1] ? 99 : num(m[2]), x24: true } : undefined; },
  ok: () => true,
  xs: ({ state, player, perm, r }) => Array.from({ length: Math.min(r.n, anyCands(state, player, perm, r.sp).length) + 1 }, (_, i) => i),
  pick: ({ state, player, perm, r, x }) => ({ perms: anyCands(state, player, perm, r.sp).map((y) => y.obj.id), n: x }),
  pay: ({ state, player, perm, r, x, ids }) => {
    const cs = anyCands(state, player, perm, r.sp);
    const out = (ids ? cs.filter((y) => ids.includes(y.obj.id)) : cheapSac(state, player, perm, r)).slice(0, x ?? 0);
    st11(state).sacAll30 = { t: state.turn, ty: out.map((y) => y.obj.card.typeLine), pw: out.reduce((n, y) => n + (isCreature(y.obj) ? Math.max(0, power(y)) : 0), 0), ids: out.map((y) => y.obj.id) };
    for (const y of out) { noteSac24(y); sacrifice(state, y); }
    log(state, `${name(state, player)} sacrifica ${out.length} permanenti.`, player);
  },
});
const TY = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'];
export const typesOf30 = (l: string[]) => TY.filter((t) => l.some((y) => new RegExp(`\\b${t}\\b`).test(y))).length;
/** Quello che l'IA dà via: cose di poco valore; con "up to three" solo se servono a fare tre tipi. */
function cheapSac(state: GameState, player: PlayerId, perm: Permanent, r: { sp: string; n: number }): Permanent[] {
  const cs = anyCands(state, player, perm, r.sp).filter((y) => !y.obj.isCommander && permValue0(y) <= (r.n < 99 ? 5 : 3)).sort((a, b) => permValue0(a) - permValue0(b));
  if (r.n === 99) return cs;
  const l: Permanent[] = [];
  for (const y of cs) if (l.length < r.n && typesOf30([...l, y].map((z) => z.obj.card.typeLine)) > typesOf30(l.map((z) => z.obj.card.typeLine))) l.push(y);
  return typesOf30(l.map((z) => z.obj.card.typeLine)) >= 3 ? l : [];
}
ACT30.aiX = (state, player, perm, ab) => { const c = (ab as { cost17?: { k: string; ctr?: string; spec?: string }[] }).cost17?.find((y) => y.k === 'c29' && y.ctr === 'sacAny30'); return c ? cheapSac(state, player, perm, JSON.parse(String(c.spec))).length : undefined; };
/** La carta impressa su ~ (esiliata con ~): X è il suo valore di mana. */
defineCost<{ x24: true }>({ id: 'imprint30', read: (p) => (p === 'IMPRINT' ? { x24: true } : undefined), ok: ({ state, perm }) => exw(state, perm).length > 0, xs: ({ state, perm }) => [...new Set(exw(state, perm).map(cmcOf))], pay: () => {} });
/** Esiliare una carta dalla mano. */
defineCost<{ sp: string }>({
  id: 'exHand30',
  read: (p) => { const m = /^Exile an? (.*?)card from your hand$/.exec(p); return m && (!m[1] || spec16Ok(m[1].trim())) ? { sp: m[1].trim() } : undefined; },
  ok: ({ state, player, r }) => state.players[player].hand.some((o) => !r.sp || castSpec16(o, r.sp)),
  pick: ({ state, player, r }) => ({ cards: state.players[player].hand.filter((o) => !r.sp || castSpec16(o, r.sp)), n: 1 }),
  pay: ({ state, player, r, ids }) => { const p = state.players[player]; const cs = p.hand.filter((o) => !r.sp || castSpec16(o, r.sp)).sort((a, b) => cmcOf(a) - cmcOf(b)); const o = cs.find((c) => ids?.includes(c.id)) ?? cs[0]; if (!o) return; p.hand.splice(p.hand.indexOf(o), 1); p.exile.push(o); st11(state).exc29 = o.id; st11(state).excMv29 = cmcOf(o); log(state, `${p.name} esilia ${o.card.name} dalla mano.`, player); },
});
const gy = (state: GameState, p: PlayerId) => state.players[p].graveyard;
const COL: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
/** "Reveal X white cards from your hand". */
defineCost<{ c: string; x24: true }>({
  id: 'reveal30',
  read: (p) => { const m = /^Reveal X (white|blue|black|red|green) cards from your hand$/.exec(p); return m ? { c: COL[m[1]], x24: true } : undefined; },
  ok: () => true,
  xs: ({ state, player, r }) => Array.from({ length: state.players[player].hand.filter((o) => (colorsOf(o) as string[]).includes(r.c)).length + 1 }, (_, i) => i),
  pick: ({ state, player, r, x }) => ({ cards: state.players[player].hand.filter((o) => (colorsOf(o) as string[]).includes(r.c)), n: x }),
  pay: ({ state, player, r, x, ids }) => { const cs = state.players[player].hand.filter((o) => (colorsOf(o) as string[]).includes(r.c)); const l = ids ? cs.filter((o) => ids.includes(o.id)) : cs.slice(0, x ?? 0); if (l.length) log(state, `${name(state, player)} rivela ${l.map((o) => o.card.name).join(', ')}.`, player, l); },
});
/** Carte con valore di mana X: scartare dalla mano, esiliare dal cimitero. */
defineCost<{ w: 'disc' | 'ex'; sp: string; x24: true }>({
  id: 'mvx30',
  read: (p) => { let m = /^Discard an? (.*?)card with mana value X$/.exec(p); if (m && (!m[1] || spec16Ok(m[1].trim()))) return { w: 'disc', sp: m[1].trim(), x24: true }; m = /^Exile an? (.*?)card with mana value X from your graveyard$/.exec(p); return m && (!m[1] || spec16Ok(m[1].trim())) ? { w: 'ex', sp: m[1].trim(), x24: true } : undefined; },
  ok: ({ state, player, r }) => (r.w === 'disc' ? state.players[player].hand : gy(state, player)).some((o) => !r.sp || castSpec16(o, r.sp)),
  xs: ({ state, player, r }) => [...new Set((r.w === 'disc' ? state.players[player].hand : gy(state, player)).filter((o) => !r.sp || castSpec16(o, r.sp)).map(cmcOf))],
  pick: ({ state, player, r, x }) => ({ cards: (r.w === 'disc' ? state.players[player].hand : gy(state, player)).filter((o) => (!r.sp || castSpec16(o, r.sp)) && cmcOf(o) === x), n: 1 }),
  pay: ({ state, player, r, x, ids }) => {
    const p = state.players[player];
    const cs = (r.w === 'disc' ? p.hand : p.graveyard).filter((o) => (!r.sp || castSpec16(o, r.sp)) && cmcOf(o) === x);
    const o = cs.find((c) => ids?.includes(c.id)) ?? cs[0];
    if (!o) return;
    if (r.w === 'disc') { log(state, `${p.name} scarta ${o.card.name}.`, player); discardObj(state, player, o); return; }
    p.graveyard.splice(p.graveyard.indexOf(o), 1); p.exile.push(o); st11(state).exc29 = o.id; st11(state).excMv29 = cmcOf(o);
    log(state, `${p.name} esilia ${o.card.name} dal cimitero.`, player);
  },
});
/** Due (o tre) carte della mano legate fra loro: stesso nome, nomi diversi, un colore in comune. */
function groupHand(state: GameState, player: PlayerId, k: string, n: number): CardObject[] | undefined {
  const h = [...state.players[player].hand].sort((a, b) => cmcOf(a) - cmcOf(b));
  if (k === 'diff') { const l = h.filter((o, i) => h.findIndex((y) => y.card.name === o.card.name) === i); return l.length >= n ? l.slice(0, n) : undefined; }
  for (const o of h) {
    if (k === 'legSame') { if (isType(o, 'Legendary') && state.battlefield.some((x) => x.controller === player && isType(x.obj, 'Legendary') && x.obj.card.name === o.card.name)) return [o]; continue; }
    if (k === 'same' && isLand(o)) continue;
    const l = [o, ...h.filter((y) => y !== o && (k === 'same' ? y.card.name === o.card.name : colorsOf(y).some((c) => colorsOf(o).includes(c))))];
    if (l.length >= n) return l.slice(0, n);
  }
  return undefined;
}
defineCost<{ k: string; n: number; rev?: boolean }>({
  id: 'hand30',
  read: (p) => (p === 'Discard two nonland cards with the same name' ? { k: 'same', n: 2 } : p === 'Discard three cards with different names' ? { k: 'diff', n: 3 }
    : p === 'Reveal two cards from your hand that share a color' ? { k: 'color', n: 2, rev: true } : p === 'Discard a legendary card with the same name as a legendary permanent you control' ? { k: 'legSame', n: 1 } : undefined),
  ok: ({ state, player, r }) => !!groupHand(state, player, r.k, r.n),
  pay: ({ state, player, r }) => { const l = groupHand(state, player, r.k, r.n) ?? []; log(state, `${name(state, player)} ${r.rev ? 'rivela' : 'scarta'} ${l.map((o) => o.card.name).join(', ')}.`, player, r.rev ? l : []); if (!r.rev) for (const o of l) discardObj(state, player, o); },
});
/** Il permanente stesso va in fondo al grimorio. */
defineCost<object>({ id: 'selfBottom30', read: (p) => (p === "Put ~ on the bottom of its owner's library" ? {} : undefined), ok: () => true,
  pay: ({ state, perm }) => { const ow = state.players[perm.obj.owner]; removePermanent(state, perm, 'hand'); const i = ow.hand.indexOf(perm.obj); if (i >= 0) { ow.hand.splice(i, 1); ow.library.push(perm.obj); } log(state, `${perm.obj.card.name} va in fondo al grimorio.`, ow.id); } });
/** Una carta esiliata con ~ torna nel cimitero di chi la possiede. */
defineCost<{ sp: string }>({
  id: 'exwGy30',
  read: (p) => { const m = /^Put an? (.*?)card exiled with ~ into its owner's graveyard$/.exec(p); return m && (!m[1] || spec16Ok(m[1].trim())) ? { sp: m[1].trim() } : undefined; },
  ok: ({ state, perm, r }) => exw(state, perm).some((o) => !r.sp || castSpec16(o, r.sp)),
  pick: ({ state, perm, r }) => ({ cards: exw(state, perm).filter((o) => !r.sp || castSpec16(o, r.sp)), n: 1 }),
  pay: ({ state, perm, r, ids, player }) => { const cs = exw(state, perm).filter((o) => !r.sp || castSpec16(o, r.sp)).sort((a, b) => Number(a.owner === player) - Number(b.owner === player)); const o = cs.find((c) => ids?.includes(c.id)) ?? cs[0]; if (!o) return; const q = state.players[o.owner]; q.exile.splice(q.exile.indexOf(o), 1); q.graveyard.push(o); log(state, `${o.card.name} torna nel cimitero di ${q.name}.`, player); },
});
/** Carte da un cimitero qualsiasi. */
const pairs = (state: GameState, n: number, sp: string, one: boolean) => { const q = state.players.filter((p) => !p.lost).map((p) => p.graveyard.filter((o) => castSpec16(o, sp))); return one ? q.find((l) => l.length >= n) : q.flat().length >= n ? q.flat() : undefined; };
defineCost<{ n: number; sp: string; one?: boolean }>({
  id: 'anyGy30',
  read: (p) => { const m = /^Exile (an?|two) (.+?) cards? from a (single )?graveyard$/.exec(p); return m && spec16Ok(m[2]) ? { n: num(m[1]), sp: m[2], ...(m[3] && { one: true }) } : undefined; },
  ok: ({ state, r }) => !!pairs(state, r.n, r.sp, !!r.one),
  pay: ({ state, player, r }) => { const all = r.one ? state.players.filter((p) => p.graveyard.filter((o) => castSpec16(o, r.sp)).length >= r.n).sort((a, b) => Number(a.id === player) - Number(b.id === player))[0]?.graveyard.filter((o) => castSpec16(o, r.sp)) : [...(pairs(state, r.n, r.sp, false) ?? [])].sort((a, b) => Number(a.owner === player) - Number(b.owner === player)); for (const o of (all ?? []).slice(0, r.n)) { const q = state.players[o.owner]; q.graveyard.splice(q.graveyard.indexOf(o), 1); q.exile.push(o); st11(state).exc29 = o.id; log(state, `${o.card.name} viene esiliata dal cimitero di ${q.name}.`, player); } },
});
defineCost<{ n: number; sp: string }>({
  id: 'sacAll30',
  read: (p) => { const m = /^Sacrifice all (land|creature|artifact)s you control$/.exec(p); return m ? { n: 0, sp: m[1] } : undefined; },
  ok: () => true,
  pay: ({ state, player, r }) => { for (const x of mine(state, player).filter((y) => permSpec18(y, r.sp))) sacrifice(state, x); log(state, `${name(state, player)} sacrifica tutto per il costo.`, player); },
});
/** Sacrificare o TAPpare permanenti con un nome, un segnalino, una parola chiave, attaccati a ~. */
defineCost<{ v: 'sac' | 'tap'; nm?: string; n: number; other?: boolean; ctr?: string; sp?: string; att?: boolean; atk?: boolean }>({
  id: 'named30',
  read: (p) => {
    let m: RegExpExecArray | null;
    if (p === 'Sacrifice an Equipment attached to ~') return { v: 'sac', n: 1, sp: 'Equipment', att: true };
    if (p === 'Sacrifice an Aura attached to ~') return { v: 'sac', n: 1, sp: 'Aura', att: true };
    if ((m = /^Sacrifice (a|six) (?:creature|token)s? named (.+)$/.exec(p)) && !/,| and /.test(m[2])) return { v: 'sac', n: m[1] === 'six' ? 6 : 1, nm: m[2] };
    if ((m = /^Sacrifice a land with an? ([a-z]+) counter on it$/.exec(p))) return { v: 'sac', n: 1, sp: 'land', ctr: m[1] };
    if (/^Tap another untapped creature you control with flying$/.test(p)) return { v: 'tap', n: 1, sp: 'creature with flying', other: true };
    if ((m = /^Tap an untapped (.+?) you control other than ~$/.exec(p)) && spec16Ok(m[1])) return { v: 'tap', n: 1, sp: m[1], other: true };
    if (/^Tap five untapped attacking creatures you control named ~$/.test(p)) return { v: 'tap', n: 5, nm: '~', atk: true };
    return undefined;
  },
  ok: ({ state, player, perm, r }) => cand(state, player, perm, r).length >= r.n,
  pick: ({ state, player, perm, r }) => ({ perms: cand(state, player, perm, r).map((x) => x.obj.id), n: r.n }),
  pay: ({ state, player, perm, r, ids }) => {
    const cs = cand(state, player, perm, r).sort((a, b) => Number(!!ids?.includes(b.obj.id)) - Number(!!ids?.includes(a.obj.id)) || permValue0(a) - permValue0(b)).slice(0, r.n);
    st11(state).tapPow30 = { t: state.turn, n: cs[0] && isCreature(cs[0].obj) ? power(cs[0]) : 0 };
    log(state, `${name(state, player)} ${r.v === 'tap' ? 'TAPpa' : 'sacrifica'} ${cs.map((x) => nm(state, x.obj)).join(', ')}.`, player);
    for (const x of cs) if (r.v === 'tap') x.tapped = true; else { noteSac24(x); sacrifice(state, x); }
  },
});
function cand(state: GameState, player: PlayerId, perm: Permanent, r: { v: string; nm?: string; other?: boolean; ctr?: string; sp?: string; att?: boolean; atk?: boolean }): Permanent[] {
  return mine(state, player).filter((x) => (r.v !== 'tap' || !x.tapped) && !(r.other && x === perm) && (!r.nm || x.obj.card.name === (r.nm === '~' ? perm.obj.card.name : r.nm) || (x.obj.card.name === `${r.nm} (pedina)`)) && (!r.sp || permSpec18(x, r.sp)) && (!r.ctr || (x.named?.[r.ctr] ?? 0) > 0) && (!r.att || x.attachedTo === perm.obj.id) && (!r.atk || state.attacks.some((a) => a.attacker === x.obj.id)));
}
/** Mana in più contato dal gioco. */
defineCost<{ k: 'perCtr' | 'gyMv' }>({
  id: 'mana30',
  read: (p) => (p === 'Pay {1} for each +1/+1 counter on ~' ? { k: 'perCtr' } : p === 'Exile a creature card from your graveyard and pay its mana cost' ? { k: 'gyMv' } : undefined),
  ok: ({ state, player, perm, r }) => (r.k === 'perCtr' ? !!planPayment(state, player, { generic: Math.max(0, perm.counters ?? 0), pips: [] }) : payable(state, player).length > 0),
  pick: ({ state, player, r }) => (r.k === 'gyMv' ? { cards: payable(state, player), n: 1 } : undefined),
  pay: ({ state, player, perm, r, ids }) => {
    if (r.k === 'perCtr') { const pl = planPayment(state, player, { generic: Math.max(0, perm.counters ?? 0), pips: [] }); if (pl) pay(state, player, pl); return; }
    const cs = payable(state, player); const o = cs.find((c) => ids?.includes(c.id)) ?? cs[0];
    const pl = o && planPayment(state, player, parseCost(costStr(o)));
    if (!pl) return;
    pay(state, player, pl);
    const g = gy(state, player); g.splice(g.indexOf(o), 1); state.players[player].exile.push(o); st11(state).exc29 = o.id; st11(state).excMv29 = cmcOf(o);
    log(state, `${name(state, player)} esilia ${o.card.name} e ne paga il costo.`, player);
  },
});
const costStr = (o: CardObject) => (o.card.faces?.[0]?.manaCost ?? o.card.manaCost).replace(/\{X\}/g, '');
const payable = (state: GameState, player: PlayerId) => gy(state, player).filter((o) => isType(o, 'Creature') && !!costStr(o) && !!planPayment(state, player, parseCost(costStr(o)))).sort((a, b) => cmcOf(b) - cmcOf(a));
defineCost<object>({
  id: 'gyBottom30',
  read: (p) => (p === 'Put three cards from your graveyard on the bottom of your library' ? {} : undefined),
  ok: ({ state, player }) => gy(state, player).length >= 3,
  pick: ({ state, player }) => ({ cards: [...gy(state, player)], n: 3 }),
  pay: ({ state, player, ids }) => { const g = gy(state, player); const l = ids ? g.filter((o) => ids.includes(o.id)) : [...g].sort((a, b) => cmcOf(a) - cmcOf(b)).slice(0, 3); for (const o of l) { g.splice(g.indexOf(o), 1); state.players[player].library.push(o); } log(state, `${name(state, player)} mette tre carte dal cimitero in fondo al grimorio.`, player); },
});
defineCost<object>({
  id: 'oppGy30',
  read: (p) => (p === 'Exile cards from your graveyard equal to the number of opponents you have' ? {} : undefined),
  ok: ({ state, player }) => gy(state, player).length > opp(state, player),
  pick: ({ state, player }) => ({ cards: [...gy(state, player)], n: opp(state, player) }),
  pay: ({ state, player, ids }) => { const g = gy(state, player); const l = ids ? g.filter((o) => ids.includes(o.id)) : [...g].sort((a, b) => Number(isType(a, 'Creature')) - Number(isType(b, 'Creature')) || cmcOf(a) - cmcOf(b)).slice(0, opp(state, player)); for (const o of l) { g.splice(g.indexOf(o), 1); state.players[player].exile.push(o); } log(state, `${name(state, player)} esilia ${l.length} carte dal cimitero.`, player); },
});
const opp = (state: GameState, player: PlayerId) => state.players.filter((q) => q.id !== player && !q.lost).length;
/** Una magia che controlli in pila, esiliata. */
defineCost<{ sp: string }>({
  id: 'exSpell30',
  read: (p) => (p === 'Exile an instant or sorcery spell you control' ? { sp: 'instant or sorcery' } : undefined),
  ok: ({ state, player, r }) => state.stack.some((i) => i.kind === 'spell' && i.controller === player && castSpec16(i.source, r.sp)),
  pay: ({ state, player, r }) => { const i = [...state.stack].reverse().find((y) => y.kind === 'spell' && y.controller === player && castSpec16(y.source, r.sp)); if (!i) return; state.stack.splice(state.stack.indexOf(i), 1); if (!i.copy && !i.source.x11?.copy) state.players[i.source.owner].exile.push(i.source); log(state, `${name(state, player)} esilia ${i.source.card.name} dalla pila.`, player); },
});
function exw(state: GameState, perm: Permanent): CardObject[] { const ids = new Set<number>([...((perm.x11?.exw25 ?? []) as number[]), ...((perm.obj.x11?.exw29 ?? []) as number[])]); return state.players.flatMap((q) => q.exile.filter((o) => ids.has(o.id))); }

// ---------------------------------------------------------------------------------------------
// Righe riscritte
// ---------------------------------------------------------------------------------------------

/** I testi nati da una riscrittura: valgono come testo di un'abilità attivata (vedi isBody30). */
export const REWRITTEN30 = new Set<string>();
const NUMW: Record<string, string> = { thirteen: '13', ten: '10' };
defineRewrite((l) => {
  const m = /^((?:[^:"])+?): (.+)$/s.exec(l);
  if (!m || /^(?:When|Whenever|At) /.test(l)) return undefined;
  let c = m[1], e = m[2];
  const c0 = c;
  // "… and sacrifice it / exile it", "Sacrifice X and ~".
  c = c.replace(/ from ~ and exile it$/, ' from ~, Exile ~').replace(/( counters? from among [^,]+) and sacrifice ~$/, '$1, Sacrifice ~')
    .replace(/^(.*)Sacrifice ~ and (thirteen|ten) (.+)$/, (_x, a: string, n: string, s: string) => `${a}Sacrifice ${NUMW[n]} ${s}, Sacrifice ~`)
    .replace(/^(.*)Sacrifice two lands and ~$/, '$1Sacrifice two lands, Sacrifice ~').replace(/^(.*)Exile two cards from your graveyard and ~$/, '$1Exile two cards from your graveyard, Exile ~')
    .replace(/^Sacrifice a creature named ([^,]+), a creature named ([^,]+), and ~$/, 'Sacrifice a creature named $1, Sacrifice a creature named $2, Sacrifice ~').replace(/^Sacrifice ~ and a creature named ([^,]+)$/, 'Sacrifice a creature named $1, Sacrifice ~')
    .replace(/^(.*)Exile ~ and four other artifact creatures and\/or Vehicles you control$/, '$1Exile four other artifact creature or Vehicles you control, Exile ~')
    .replace(/^(.*)Sacrifice ~ and any number of other (non-Eldrazi )?creatures$/, '$1Sacrifice any number of $2creatures, Sacrifice ~').replace(/^(.*)Sacrifice ~ and any number of creatures you control$/, '$1Sacrifice any number of creatures, Sacrifice ~')
    .replace(/^(.*)Sacrifice a creature and a snow Swamp$/, '$1Sacrifice a creature, Sacrifice a snow Swamp')
    .replace(/Sacrifice an artifact, creature, or land/, 'Sacrifice an artifact or creature or land').replace(/Discard a land card or Shrine card/, 'Discard a land or Shrine card')
    .replace(/from an artifact, creature, land, or planeswalker you control/, 'from an artifact or creature or land or planeswalker you control').replace(/Pay half your life, rounded up/, 'Pay half your life rounded up');
  // X scritta in un altro modo.
  const q = /(?:one or more|any number of) (?=(?:[+a-z0-9/]+ )?(?:counters|artifacts|(?:creature )?cards)\b)/.exec(c);
  if (q) {
    c = c.replace(q[0], 'X ');
    e = e.replace(/^Create that many /, 'Create X ').replace(/\bAdd that much \{C\}/, 'Add X {C}').replace(/\bdeals that much damage\b/, 'deals X damage').replace(/, where X is the number of [^.,]*?(?:removed|exiled) this way/, '')
      .replace(/less than or equal to the number of [^.,]*?removed this way/, 'X or less').replace(/, where X is twice the number of cards exiled this way/, ', where X is twice X');
  }
  if (/Remove all charge counters from ~/.test(c)) e = e.replace(/^(?:It|~) deals that much damage to (.+?)\.?$/, '~ deals X damage to $1, where X is the number of charge counters removed this way.');
  const s = /Sacrifice (?:a creature you control with mana value X other than ~|an artifact with mana value X)/.exec(c);
  if (s) {
    const w = /creature/.test(s[0]) ? 'creature' : 'artifact';
    c = c.replace(s[0], w === 'creature' ? 'Sacrifice another creature' : 'Sacrifice an artifact');
    e = e.replace(/ with mana value X plus 1 /, ` with mana value equal to 1 plus the sacrificed ${w}'s mana value `).replace(/ with mana value less than X /, ` with mana value less than the sacrificed ${w}'s mana value `);
  }
  // Sacrifici in numero libero: la X scelta.
  if (/any number of (?:non-Eldrazi )?creatures|Sacrifice up to three permanents/.test(c)) e = e.replace(/^Create an? (.+?) token for each creature sacrificed this way/, 'Create X $1 tokens');
  if (/^\{X\}, \{T\}$/.test(c) && /X is the mana value of (?:that|the exiled) card\.?$/.test(e)) { c += ', IMPRINT'; e = e.replace(/ X is the mana value of (?:that|the exiled) card\.?$/, ''); }
  // "Roll a d8" nel costo: si tira quando l'abilità si risolve.
  if (/, Roll a d8$/.test(c)) { c = c.replace(/, Roll a d8$/, ''); e = `Roll a d8. ${e}`; }
  if (c === c0 && e === m[2]) return undefined;
  REWRITTEN30.add(e);
  return [[`${c}: ${e}`]];
});
