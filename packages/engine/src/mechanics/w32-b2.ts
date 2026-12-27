/**
 * Ondata 32, gruppo b: attaccare in banda (fasciare e "bands with other …") e chi divide il danno da combattimento.
 *
 * Le bande si formano appena dichiarati gli attaccanti (`dopoAttacchi32`); chi blocca una creatura della banda le blocca tutte
 * (`bande32`). Il danno si divide appena prima di infliggerlo (`danni32`), e `daAtt32`/`daBlo32` lo danno al motore già diviso.
 */
import { askOpt10, bag, cdPow21, creaturesOf, findPerm, hasKw, isCreature, log, nm, permSpec18, permValue0, power, st11, toughness } from '../game.ts';
import type { Attack, Block, GameState, Permanent, PlayerId } from '../types.ts';
import { defineEffect } from './w31-reg-statics.ts';
import { A, vale } from './w31-activated-lib.ts';
import { L, rules30, x30 } from './w31-statics2-lib.ts';
import { K } from './w30-trigother-lib.ts';
import { combat32 } from './w32-b.ts';

const vivo = (x: Permanent | undefined): x is Permanent => !!x;
const LEG = 'legendary creature';

// ————— Bande —————

L('Wolves of the Hunt|Bands with other creatures named', (s) => x30(s, 'lupi32', {}));
for (const [n, c] of [["Adventurers' Guildhouse", 'Green'], ['Unholy Citadel', 'Black']]) L(`${n}|${c} legendary creatures you control have "bands with other`, (s) => x30(s, 'bands31', { sp: `${c.toLowerCase()} ${LEG}` }));
A('Master of the Hunt|{2}{G}{G}', (c) => { c.tokCard({ name: 'Wolves of the Hunt', type: 'Token Creature — Wolf', text: 'Bands with other creatures named Wolves of the Hunt.', p: 1, t: 1, colors: 'G' }, 1); });
vale({ 'Master of the Hunt|{2}{G}{G}': 3 });

/** Le qualità di "bands with other": la creatura ce l'ha (`q`)? Ha l'abilità (`ab`)? */
const QUAL: { q: (x: Permanent) => boolean; ab: (state: GameState, x: Permanent) => boolean }[] = [
  { q: (x) => permSpec18(x, LEG), ab: (state, x) => rules30<{ sp: string }>(state, 'bands31').some(([w, r]) => w.controller === x.controller && permSpec18(x, r.sp)) },
  { q: (x) => x.obj.card.name === 'Wolves of the Hunt', ab: (state, x) => rules30<object>(state, 'lupi32').some(([w]) => w === x) },
];
const fascia = (x: Permanent) => hasKw(x.obj, 'banding');
/** Queste creature possono attaccare in una banda sola? */
function valida(state: GameState, l: Permanent[]): boolean {
  const f = l.filter(fascia).length;
  return l.length > 1 && ((f > 0 && l.length - f <= 1) || QUAL.some((k) => l.every(k.q) && l.some((x) => k.ab(state, x))));
}
/** Il danno tra queste creature lo divide chi le controlla e non chi lo infligge? (Una con fasciare, o due della stessa qualità.) */
const divide = (state: GameState, l: Permanent[]): boolean => l.some(fascia) || QUAL.some((k) => l.filter(k.q).length > 1 && l.some((x) => k.q(x) && k.ab(state, x)));

interface Bande { k: string; l: number[][]; fatti: string[]; n: number }
const bande = (state: GameState): Bande | undefined => { const b = st11(state).bande32 as Bande | undefined; return b?.k === combat32(state) ? b : undefined; };
/** Le altre creature della sua banda, finché attaccano ancora. */
export function banda32(state: GameState, id: number): Permanent[] {
  const att = (i: number) => state.attacks.some((a) => a.attacker === i);
  const b = bande(state)?.l.find((l) => l.includes(id));
  return b && att(id) ? b.filter((i) => i !== id && att(i)).map((i) => findPerm(state, i)).filter(vivo) : [];
}
const gruppo = (a: Attack) => `${a.defender}:${a.planeswalker ?? ''}`;
/** Le creature di un gruppo che possono ancora entrare in una banda. */
const libere = (state: GameState, g: string, b: Bande) => state.attacks.filter((a) => gruppo(a) === g && !b.l.some((l) => l.includes(a.attacker))).map((a) => findPerm(state, a.attacker)).filter(vivo);
const adatte = (state: GameState, l: Permanent[]) => l.filter((x) => l.some((y) => y !== x && valida(state, [x, y])));

export function dopoAttacchi32(state: GameState, player: PlayerId): void {
  if (!state.attacks.length) return;
  delete st11(state).bande32;
  const l = state.attacks.map((a) => findPerm(state, a.attacker)).filter(vivo);
  if (!l.some((x) => fascia(x) || QUAL.some((k) => k.ab(state, x)))) return;
  st11(state).bande32 = { k: combat32(state), l: [], fatti: [], n: 0 } as never;
  forma(state, player);
}
function forma(state: GameState, player: PlayerId): void {
  const b = bande(state);
  if (!b) return;
  for (const g of new Set(state.attacks.map(gruppo))) {
    if (b.fatti.includes(g)) continue;
    const l = adatte(state, libere(state, g, b));
    if (l.length < 2 || b.n > 5) { b.fatti.push(g); b.n = 0; continue; }
    if (!state.players[player].isHuman) { b.fatti.push(g); const s = bandaIA(state, l); if (s) segna(state, b, s, player); continue; }
    askOpt10(state, player, l.find(fascia)?.obj ?? l[0].obj, { why: `banda32:${g.replace(':', '/')}`, options: l.map((x) => `${nm(state, x.obj)}${fascia(x) ? ' (fasciare)' : ''}`), ids: l.map((x) => x.obj.id), min: 0, max: l.length, ai: [] }, 'quali creature attaccano insieme in una banda? (nessuna = nessuna banda; chi ne blocca una le blocca tutte, e dividi tu il danno dei bloccanti)');
    return;
  }
}
function segna(state: GameState, b: Bande, l: Permanent[], player: PlayerId) { b.l.push(l.map((x) => x.obj.id)); log(state, `Attaccano in banda: ${l.map((x) => nm(state, x.obj)).join(', ')}.`, player); }
defineEffect({ id: 'banda32', resolve: () => true, pick: ({ state, choice, picks, player }) => {
  const b = bande(state), g = choice.why.split(':')[1]?.replace('/', ':');
  if (!b || g === undefined) return true;
  const l = picks.map((i) => findPerm(state, choice.ids![i])).filter(vivo);
  if (!l.length) { b.fatti.push(g); b.n = 0; } else if (valida(state, l)) segna(state, b, l, player);
  else { b.n++; log(state, 'Questa banda non è valida: servono creature con fasciare e al massimo una senza (o tutte della qualità scritta in "bands with other").', player); }
  forma(state, player);
  return true;
} });
/** L'IA protegge la sua creatura migliore, se non passa comunque sopra i bloccanti. */
function bandaIA(state: GameState, l: Permanent[]): Permanent[] | undefined {
  const lisce = l.filter((x) => !['flying', 'menace', 'shadow', 'fear', 'intimidate'].some((k) => hasKw(x.obj, k as never))).sort((x, y) => permValue0(y) - permValue0(x));
  const f = lisce.filter(fascia), altra = lisce.find((x) => !fascia(x));
  const s = f.length && altra ? [altra, f[f.length - 1]] : lisce.slice(0, 2);
  return s.length > 1 && valida(state, s) ? s : undefined;
}
/** Chi blocca una creatura della banda blocca anche le altre. */
export function bande32(state: GameState, blocks: Block[]): Block[] {
  if (!bande(state)?.l.length) return blocks;
  const out = [...blocks];
  for (const b of blocks) for (const x of banda32(state, b.attacker)) if (!out.some((y) => y.blocker === b.blocker && y.attacker === x.obj.id)) out.push({ blocker: b.blocker, attacker: x.obj.id });
  return out;
}

K('Icatian Skirmishers|Whenever ~ attacks', (c) => { for (const x of banda32(c.s, c.src.id)) c.pump(x, 0, 0, 'first strike'); });
A("Urza's Engine|{3}: Attacking creatures banded", (c) => { for (const x of banda32(c.s, c.src.id)) c.pump(x, 0, 0, 'trample'); });
vale({ "Urza's Engine|{3}: Attacking creatures banded": (s) => { const me = s.battlefield.find((x) => x.obj.card.name === "Urza's Engine" && banda32(s, x.obj.id).some((y) => !hasKw(y.obj, 'trample') && s.blocks.some((b) => b.attacker === y.obj.id))); return me ? 3 : 0; } });

// ————— Chi divide il danno —————

L('Defensive Formation|Rather than the attacking player, you assign', (s) => x30(s, 'dif32', {}));
L('Butcher Orgg|You may assign', (s) => x30(s, 'orgg32', {}));
L('Cunning Giant|If ~ is unblocked', (s) => x30(s, 'gig32', {}));
A('Gurzigost|{G}{G}, Discard a card', (c) => { if (c.self) { bag(c.self).gurz32 = c.s.turn; c.log(`${nm(c.s, c.self.obj)}: in questo turno puoi assegnare il danno come se non fosse bloccata.`); } });
vale({ 'Gurzigost|{G}{G}, Discard a card': (s, me) => { const x = s.battlefield.find((y) => y.controller === me && y.obj.card.name === 'Gurzigost' && y.x11?.gurz32 !== s.turn && s.blocks.some((b) => b.attacker === y.obj.id)); return x ? 6 : 0; } });

const ha = (state: GameState, x: Permanent, k: string) => rules30<object>(state, k).some(([w]) => w === x);
const bloccanti = (state: GameState, a: Attack) => state.blocks.filter((b) => b.attacker === a.attacker).map((b) => findPerm(state, b.blocker)).filter(vivo);
/** Il danno dell'attaccante ai bloccanti lo divide il difensore? */
const difende = (state: GameState, a: Attack, bs: Permanent[]): boolean => {
  const mie = bs.filter((b) => b.controller === a.defender);
  return divide(state, mie) || (a.planeswalker === undefined && rules30<object>(state, 'dif32').some(([w]) => w.controller === a.defender));
};
/** Destinatari: un numero ≥ 0 è un permanente, −1−p è il giocatore p. `n`: quanto a ciascuno. */
interface Div { to: number[]; n: number[]; tot: number; by: PlayerId }
interface Piano { k: string; m: Record<string, Div | 0> }
const piano = (state: GameState): Piano => { const p = st11(state).dan32 as Piano | undefined, k = combat32(state); return p?.k === k ? p : ((st11(state).dan32 = { k, m: {} } as never) as unknown as Piano); };
const resta = (x: Permanent, dt: boolean) => (hasKw(x.obj, 'indestructible') ? 1e6 : dt ? 1 : Math.max(1, toughness(x) - x.damage));
/** Il danno alle proprie creature: tutto a chi lo regge, altrimenti a chi vale meno. */
function sulleMie(l: Permanent[], n: number, dt: boolean): number { const ok = l.filter((x) => resta(x, dt) > n); return (ok.length ? ok : l).sort((x, y) => permValue0(x) - permValue0(y))[0].obj.id; }
/** Butcher Orgg nelle mani dell'IA: uccide ciò che può, il resto al giocatore (o tutto a lui, se così perde). */
function orggIA(state: GameState, a: Attack, l: Permanent[], n: number, dt: boolean): Div | 0 {
  const me = findPerm(state, a.attacker)!.controller, p = -1 - a.defender;
  if (state.players[a.defender].life <= n) return { to: [p], n: [n], tot: n, by: me };
  const to: number[] = [], q: number[] = [];
  let r = n;
  for (const x of [...l].sort((x, y) => permValue0(y) / resta(y, dt) - permValue0(x) / resta(x, dt))) { const k = resta(x, dt); if (k <= r && permValue0(x) > k) { to.push(x.obj.id); q.push(k); r -= k; } }
  if (!to.length && !state.blocks.some((b) => b.attacker === a.attacker)) return 0;
  return { to: [...to, p], n: [...q, r], tot: n, by: me };
}
/** Quanto danno basta a uccidere `x`, contando quello che ha già. */
const letale = (x: Permanent, dt: boolean) => { const k = Math.max(0, toughness(x) - x.damage); return dt ? Math.min(1, k) : k; };
/** Una divisione sensata, da cui parte il giocatore: uccide ciò che vale di più, il resto va a `over` o alla prima rimasta viva. */
function proposta(l: Permanent[], tot: number, dt: boolean, over: boolean): number[] {
  const n = l.map(() => 0);
  let r = tot;
  const ord = l.map((x, i) => ({ i, k: letale(x, dt), v: hasKw(x.obj, 'indestructible') ? 0 : permValue0(x) })).sort((a, b) => b.v - a.v || a.k - b.k);
  for (const o of ord) if (o.k <= r) { n[o.i] = o.k; r -= o.k; }
  if (over && l.every((x, i) => n[i] >= letale(x, dt))) return [...n, r];
  n[(ord.find((o) => n[o.i] < o.k) ?? ord[0]).i] += r;
  return over ? [...n, 0] : n;
}
const nome = (state: GameState, i: number) => (i < 0 ? state.players[-1 - i].name : (() => { const x = findPerm(state, i); return x ? `${nm(state, x.obj)}${isCreature(x.obj) ? ` (${power(x)}/${Math.max(0, toughness(x) - x.damage)})` : ''}` : '—'; })());
/** Prima del danno da combattimento: chi deve dividerlo lo divide. `true` se si aspetta una risposta. */
export function danni32(state: GameState): boolean {
  // Una scelta già fatta su chi è rimasto si tiene; `piano` è di questo combattimento.
  let P: Piano | undefined;
  const chiedi = (x: Permanent, by: PlayerId, ids: number[], min: number, max: number, txt: string) => {
    askOpt10(state, by, x.obj, { why: 'danno32', n: x.obj.id, options: ids.map((i) => nome(state, i)), ids, min, max, ai: [0] }, txt);
    return true;
  };
  /** Una finestra sola: quanto a ciascuno. `over`: chi prende ciò che avanza (travolgere). */
  const dividi = (x: Permanent, by: PlayerId, l: Permanent[], tot: number, txt: string, over?: number) => {
    const dt = hasKw(x.obj, 'deathtouch'), ids = [...l.map((y) => y.obj.id), ...(over === undefined ? [] : [over])];
    askOpt10(state, by, x.obj, {
      why: 'danno32:div', n: x.obj.id, options: ids.map((i) => nome(state, i)), ids, min: 0, max: ids.length, ai: proposta(l, tot, dt, over !== undefined),
      div: { tot, need: ids.map((_, i) => (l[i] ? letale(l[i], dt) : 0)), ...(over !== undefined && { over: l.length }) },
    }, txt);
    return true;
  };
  const fermo = (x: Permanent) => x.x11?.noCombatDmg === state.turn || state.preventCombatTurn === state.turn;
  for (const a of state.attacks) {
    const x = findPerm(state, a.attacker), n = x ? cdPow21(state, x) : 0;
    if (!x || n <= 0) continue;
    const bs = bloccanti(state, a), dt = hasKw(x.obj, 'deathtouch'), bl = state.blocks.some((b) => b.attacker === a.attacker), me = x.controller, human = state.players[me].isHuman;
    if (x.x11?.gurz32 === state.turn && bl && !(P ??= piano(state)).m[`g${a.attacker}`]) {
      P.m[`g${a.attacker}`] = { to: [], n: [], tot: 0, by: me };
      delete x.x11.unblockedDmg15;
      askOpt10(state, me, x.obj, { why: 'unblockedDmg15', options: ['Danno ai bloccanti', 'Danno come se non fosse bloccata'], min: 1, max: 1, ai: [1], ids: [a.attacker] }, 'come assegna il danno da combattimento?');
      if (human) return true;
    }
    if (x.x11?.unblockedDmg15 === state.turn || (P?.m ?? piano0(state)?.m)?.[a.attacker] !== undefined) continue;
    if (bs.length && difende(state, a, bs)) {
      // Un bloccante solo: non c'è niente da dividere, ma con travolgere il difensore non è tenuto a far passare il resto.
      if (bs.length < 2) { if (hasKw(x.obj, 'trample')) (P ??= piano(state)).m[a.attacker] = { to: [bs[0].obj.id], n: [n], tot: n, by: a.defender }; continue; }
      P ??= piano(state);
      if (state.players[a.defender].isHuman) return dividi(x, a.defender, bs, n, `scegli tu come divide i suoi ${n} danni tra i bloccanti.`);
      P.m[a.attacker] = { to: [sulleMie(bs, n, dt)], n: [n], tot: n, by: a.defender };
      continue;
    }
    const sue = creaturesOf(state, a.defender);
    if (ha(state, x, 'orgg32') && (sue.length || bl)) {
      P ??= piano(state);
      // Se attacca un planeswalker, il modo normale di assegnare il danno resta quello verso di lui.
      if (human) return chiedi(x, me, [-1 - a.defender, ...sue.map((y) => y.obj.id)], 0, sue.length + 1, `puoi dividere i suoi ${n} danni tra il giocatore in difesa e le sue creature: a chi? (nessuno = assegnazione normale)`);
      P.m[a.attacker] = orggIA(state, a, sue, n, dt);
    } else if (ha(state, x, 'gig32') && !bl && sue.length) {
      P ??= piano(state);
      if (human) return chiedi(x, me, sue.map((y) => y.obj.id), 0, 1, `non è bloccata: puoi assegnare i suoi ${n} danni a una creatura del difensore (nessuna = danno normale).`);
      const v = sue.filter((y) => resta(y, dt) <= n && permValue0(y) > n * 1.5).sort((y, z) => permValue0(z) - permValue0(y))[0];
      P.m[a.attacker] = v && state.players[a.defender].life > n ? { to: [v.obj.id], n: [n], tot: n, by: me } : 0;
    } else if (human && bs.length > 1 && !fermo(x)) {
      // Bloccata da più creature: chi attacca divide il danno come vuole; con travolgere, l'eccesso va al giocatore o al planeswalker.
      const pw = a.planeswalker !== undefined ? findPerm(state, a.planeswalker) : undefined;
      const over = !hasKw(x.obj, 'trample') ? undefined : a.planeswalker === undefined ? -1 - a.defender : pw?.obj.id;
      return dividi(x, me, bs, n, `come divide i suoi ${n} danni?`, over);
    }
  }
  // Il danno di chi blocca una banda (o due creature con "bands with other") lo divide chi attacca.
  for (const id of new Set(state.blocks.map((b) => b.blocker))) {
    const y = findPerm(state, id), n = y ? cdPow21(state, y) : 0;
    if (!y || n <= 0) continue;
    const l = state.blocks.filter((b) => b.blocker === id).map((b) => findPerm(state, b.attacker)).filter(vivo);
    if (l.length < 2 || (P?.m ?? piano0(state)?.m)?.[id] !== undefined) continue;
    if (!divide(state, l)) {
      // Chi blocca più creature divide il suo danno tra loro.
      if (state.players[y.controller].isHuman && !fermo(y)) return dividi(y, y.controller, l, n, `come divide i suoi ${n} danni tra le creature che blocca?`);
      continue;
    }
    P ??= piano(state);
    const by = l[0].controller;
    if (state.players[by].isHuman) return dividi(y, by, l, n, `scegli tu come divide i suoi ${n} danni tra le creature che blocca.`);
    P.m[id] = { to: [sulleMie(l, n, hasKw(y.obj, 'deathtouch'))], n: [n], tot: n, by };
  }
  return false;
}
const piano0 = (state: GameState): Piano | undefined => { const p = st11(state).dan32 as Piano | undefined; return p?.k === combat32(state) ? p : undefined; };
/** Quanto a ciascuno: una domanda per volta, l'ultimo prende ciò che resta. */
function quanto(state: GameState, x: Permanent, d: Div) {
  const r = d.tot - d.n.reduce((s, n) => s + n, 0);
  if (d.n.length === d.to.length - 1) { d.n.push(r); return; }
  if (d.n.length >= d.to.length) return;
  askOpt10(state, d.by, x.obj, { why: 'danno32:n', n: x.obj.id, options: Array.from({ length: r + 1 }, (_, i) => String(i)), min: 1, max: 1, ai: [r] }, `quanti danni a ${nome(state, d.to[d.n.length])}? (ne restano ${r} per ${d.to.length - d.n.length} destinatari)`);
}
defineEffect({ id: 'danno32', resolve: () => true, pick: ({ state, choice, picks, player }) => {
  const x = findPerm(state, choice.n as number), P = piano(state);
  if (!x) return true;
  if (choice.why === 'danno32:n') { const d = P.m[x.obj.id]; if (d) { d.n.push(picks[0] ?? 0); quanto(state, x, d); } return true; }
  if (choice.div) { P.m[x.obj.id] = { to: [...choice.ids!], n: picks, tot: choice.div.tot, by: player }; return true; }
  if (!picks.length) { P.m[x.obj.id] = 0; return true; }
  const d: Div = { to: picks.map((i) => choice.ids![i]), n: [], tot: power(x), by: player };
  P.m[x.obj.id] = d;
  quanto(state, x, d);
  return true;
} });
/** Le parti da infliggere adesso: ciò che era per chi non c'è più va all'ultimo rimasto. */
function parti(state: GameState, id: number, dmg: number): [number, number][] | undefined {
  const d = piano0(state)?.m[id];
  if (!d) return undefined;
  const on = d.to.map((i, k) => [i, d.n[k] ?? 0] as [number, number]).filter(([i]) => i < 0 || !!findPerm(state, i));
  let r = dmg;
  return on.map(([i, n], k) => { const q = k === on.length - 1 ? r : Math.min(r, n); r -= q; return [i, q] as [number, number]; }).filter(([, q]) => q > 0);
}
export const daAtt32 = (state: GameState, x: Permanent, dmg: number): [number, number][] | undefined => (x.x11?.unblockedDmg15 === state.turn ? undefined : parti(state, x.obj.id, dmg));
export const daBlo32 = (state: GameState, b: Permanent, a: Permanent, dmg: number): number | undefined => { const l = parti(state, b.obj.id, dmg); return l && (l.find(([i]) => i === a.obj.id)?.[1] ?? 0); };
