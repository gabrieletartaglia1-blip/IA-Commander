/**
 * Ondata 32, gruppo c: mana di colori cambiati o vincolati, costi in terre, danno prevenuto o sostituito, segnalini.
 *
 * Le regole che toccano il pagamento passano da `MANA32` (registry.ts): il motore lo chiama da `planPayment`, `pay`, `tapForMana`
 * e dai punti in cui si calcola un costo; qui si decide che cosa cambia. Quello che dura "fino a fine turno" sta in `x11.f32`.
 */
import { askOpt10, bag, costOf, findPerm, hasSubtype, isLand, isType, log, nm, planCast, permValue0, sacrifice, st11 } from '../game.ts';
import { type ManaCost, type Sac32, costValue, forKind29, parseCost, planPayment } from '../mana.ts';
import { type ManaSymbol, scriptFor } from '../abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { ACT30, ACT31, HOOKS30, MANA32 } from './registry.ts';
import { defineEffect } from './w31-reg-statics.ts';
import { rules30, x30 } from './w30-statics-lib.ts';
import { A, S, T, eff30, vale } from './w31-activated-lib.ts';
import { L } from './w31-statics1-lib.ts';
import { AIM29 } from './w29-triggers-lib.ts';
import { SP, costo32, emissari, riga } from './w32-c2.ts';

type M = ManaSymbol;
const WUBRG: M[] = ['W', 'U', 'B', 'R', 'G'];
const uniq = <X>(l: X[]): X[] => [...new Set(l)];
const colored = (p: M[]) => p.every((c) => c !== 'C');

// ————— "Fino a fine turno": chi è sotto quale effetto —————
type Flags = Record<string, { t: number; p: PlayerId[] }>;
/** Accende un effetto per `p` fino a fine turno (`-1`: per tutti); chi è già acceso conta di nuovo (North Star). */
function set32(state: GameState, k: string, p: PlayerId = -1) {
  const f = (st11(state).f32 ??= {} as never) as unknown as Flags;
  const was = f[k]?.t === state.turn ? f[k].p : [];
  f[k] = { t: state.turn, p: [...was, p] };
}
const on32 = (state: GameState, k: string, p: PlayerId = -1): number => {
  const f = (state.x11?.f32 as unknown as Flags | undefined)?.[k];
  return f?.t === state.turn ? f.p.filter((x) => x === p).length : 0;
};
function with32<X>(state: GameState, k: string, p: PlayerId, f: () => X): X {
  const was = st11(state).f32;
  st11(state).f32 = structuredClone(was ?? {}) as never;
  try { set32(state, k, p); return f(); } finally { if (was === undefined) delete st11(state).f32; else st11(state).f32 = was; }
}
/** Per l'IA: una carta in mano che si lancia solo grazie all'effetto `k`, con altro mana già speso per averlo. */
function serve(state: GameState, me: PlayerId, k: string, more: number): number {
  if (state.active !== me || (state.step !== 'main1' && state.step !== 'main2') || on32(state, k, me)) return 0;
  const l = state.players[me].hand.filter((o) => !isLand(o) && !planCast(state, me, o));
  return Math.max(0, ...l.map((o) => {
    const c = costOf(state, o);
    return with32(state, k, me, () => !!planPayment(state, me, { ...c, generic: c.generic + more }, undefined, { forObj: o })) ? costValue(c) : 0;
  }));
}
/** I punti che l'IA dà a una magia scritta con `S` (la prima frase): `SP`. */
const score = ACT31.score;
let KEYS: Map<string, (state: GameState, me: PlayerId) => number> | undefined;
const punti = (e: { s?: unknown }) => {
  KEYS ??= new Map([...SP].flatMap(([t, f]) => { const k = (eff30(t)?.[0] as { s?: string } | undefined)?.s; return k ? [[k, f] as const] : []; }));
  return KEYS.get(String(e.s ?? ''));
};
ACT31.score = (e, state, me) => { const f = punti(e as { s?: unknown }); return f ? f(state, me) : score?.(e, state, me) ?? 0; };
// Gli effetti con bersaglio: valgono quello che dice `SP` (0 = l'IA non li usa adesso).
for (const id of ['k30m', 'k30t']) {
  const f0 = AIM29.get(id);
  if (f0) AIM29.set(id, (state, me, e, opts) => { const f = punti(e as { s?: unknown }), v = f?.(state, me); return f ? (v! > 0 ? ((r) => r && { ...r, v: v! })(f0(state, me, e, opts)) : undefined) : f0(state, me, e, opts); });
}

// ————— Che cosa producono le fonti —————
const was = HOOKS30.produce;
HOOKS30.produce = (state, player, perm, r) => {
  let l = was ? was(state, player, perm, r) : r;
  if (perm.x11?.gnomi32 && hasSubtype(perm.obj, 'Plains')) l = l.map((o) => uniq(o.map((c) => (c === 'W' ? 'C' : c))));
  if (state.x11?.f32 && isLand(perm.obj)) {
    if (on32(state, 'luna') && !isType(perm.obj, 'Basic')) l = l.map(() => ['C']);
    if (perm.controller === player && on32(state, 'acqua', player)) l = l.map(() => ['U']);
    if (on32(state, 'maga', player)) l = [[...WUBRG]];
  }
  if (on32(state, 'alba', player)) l = l.map((o) => uniq(o.map((c) => (c === 'C' ? c : 'W'))));
  // Snowfall: il mana in più si spende solo per il mantenimento cumulativo, quindi c'è solo quando se ne paga uno.
  if (forKind29() === 'cumup' && perm.controller === player && hasSubtype(perm.obj, 'Island'))
    for (const _ of rules30(state, 'neve32')) l = [...l, ['U'], ...(isType(perm.obj, 'Snow') ? [['U'] as M[]] : [])];
  return l;
};
S('Until end of turn, if a player taps a nonbasic land for mana, it produces colorless mana instead of any other type.', (c) => set32(c.s, 'luna'));
A('Harvest Mage|{G}', (c) => set32(c.s, 'maga', c.me));
A('Deep Water|{U}', (c) => set32(c.s, 'acqua', c.me));
S('GNOMI32.', T('Plains', (c) => { if (c.t) { bag(c.t).gnomi32 = true; c.log(`${nm(c.s, c.t.obj)} produrrà mana incolore invece che bianco.`); } }, 'theirs'));
riga('{T}: If target Plains is tapped for mana, it produces colorless mana instead of white mana', '{T}: GNOMI32.');
SP.set('GNOMI32.', (s, me) => (s.battlefield.some((x) => x.controller !== me && hasSubtype(x.obj, 'Plains') && !x.x11?.gnomi32) ? 2 : 0));
vale({
  'Harvest Mage|{G}': (s, me) => serve(s, me, 'maga', 1),
  'Deep Water|{U}': (s, me) => serve(s, me, 'acqua', 1),
});
L('Whenever an Island is tapped for mana, its controller may add an additional {U}. If that Island is snow, its controller may add an additional {U}{U} instead. Spend this mana only to pay cumulative upkeep costs', (s) => x30(s, 'neve32', {}));
const CUM = `s29:${JSON.stringify({ a: [{ k: 'kind', kind: 'cumup' }] })}`;
L('{T}: Add {U} or {C}{U}. Spend this mana only to pay cumulative upkeep costs', (s) => s.manaAbilities.push({ genericCost: 0, produces: [['U']], spendOnly: CUM }, { genericCost: 0, produces: [['C'], ['U']], spendOnly: CUM }));
L("{T}: Add {W}{U}{B}{R}{G}. This mana can't be spent to pay generic mana costs", (s) => s.manaAbilities.push({ genericCost: 0, produces: WUBRG.map((c) => [c]), noGen32: true }));

// ————— La riserva —————
const now = (state: GameState) => `${state.turn}:${state.step}:${state.active}`;
interface Nog { at: string; c: Partial<Record<string, number>> }
const nog = (state: GameState, p: PlayerId): Nog | undefined => { const n = state.players[p].x11?.nog32 as Nog | undefined; return n?.at === now(state) ? n : undefined; };
/** Il mana di Jegantha nella riserva: i primi di ciascun colore. */
MANA32.noGen = (state, player) => {
  const n = nog(state, player);
  if (!n) return [];
  const left = { ...n.c };
  return state.players[player].manaPool.flatMap((c, i) => ((left[c] ?? 0) > 0 ? (left[c]!--, [i]) : []));
};
interface Tag { c: string; src: number; uid: number; subs: string[]; rule?: string; at: string }
const tag = (state: GameState, player: PlayerId, src: number, made: string[], rule: object) => {
  const uid = -state.nextId++;
  ((bag(state.players[player]).tags29 ??= []) as Tag[]).push(...made.map((c) => ({ c, src, uid, subs: [], rule: JSON.stringify(rule), at: now(state) })));
};
MANA32.tapped = (state, player, perm, a, made) => {
  const p = state.players[player];
  if (a.noGen32) {
    const n = nog(state, player) ?? { at: now(state), c: {} };
    for (const c of made) n.c[c] = (n.c[c] ?? 0) + 1;
    bag(p).nog32 = n;
  }
  // Piracy: "Spend this mana only to cast spells".
  if (perm.controller !== player && isLand(perm.obj)) tag(state, player, perm.obj.id, made, { a: [{ k: 'cast' }] });
  // Snowfall, a mano: solo mentre si sta per pagare un mantenimento cumulativo (altrimenti quel mana andrebbe perso).
  if (perm.controller === player && hasSubtype(perm.obj, 'Island') && state.stack.some((i) => i.upkeep && i.controller === player && /^Mantenimento cum/.test(i.upkeep.what))) {
    const n = rules30(state, 'neve32').length * (isType(perm.obj, 'Snow') ? 2 : 1);
    if (n) { const u = Array.from({ length: n }, () => 'U' as M); p.manaPool.push(...u); tag(state, player, perm.obj.id, u, { a: [{ k: 'kind', kind: 'cumup' }] }); }
  }
};

// ————— Piracy —————
MANA32.foreign = (state, player, perm, obj, manual) =>
  !!state.x11?.f32 && (!!obj || !!manual) && on32(state, 'pirati', player) > 0 && isLand(perm.obj)
  // Non si sacrifica quello che non si controlla.
  && !scriptFor(perm.obj.card).manaAbilities.some((a) => a.sacrifice);

// ————— I simboli da pagare —————
/** Un simbolo della X di Emblazoned Golem: un mana colorato, di un colore diverso dagli altri. */
const DIST = ['*dist'] as unknown as M[];
const isDist = (p: M[]) => (p[0] as string) === '*dist';
const ALL: M[] = [...WUBRG, 'C'];
function subsets(cs: M[], n: number): M[][] { if (!n) return [[]]; return cs.flatMap((c, i) => subsets(cs.slice(i + 1), n - 1).map((r) => [c, ...r])); }
const swamps = (state: GameState, p: PlayerId, sp: Sac32['sp']) => state.battlefield.filter((x) => x.controller === p && isLand(x.obj) && (sp === 'land' || hasSubtype(x.obj, 'Swamp')));
/** Ci sono le terre da sacrificare? L'IA non scende sotto tre terre. */
function sacOk(state: GameState, p: PlayerId, l: Sac32[]): boolean {
  const sw = l.filter((x) => x.sp === 'Swamp').reduce((n, x) => n + x.n, 0), all = l.reduce((n, x) => n + x.n, 0);
  const lands = swamps(state, p, 'land').length;
  return swamps(state, p, 'Swamp').length >= sw && lands >= all && (state.players[p].isHuman || lands - all >= 3);
}
const pipsOf = (o: CardObject) => parseCost(o.card.faces?.[0]?.manaCost ?? o.card.manaCost.split(' // ')[0]).pips;
MANA32.plan = (state, player, cost0, opts, go0) => {
  const sac = cost0.sac32?.filter((x) => x.n > 0);
  if (sac?.length && !sacOk(state, player, sac)) return undefined;
  const celeste = rules30(state, 'alba32', player).length > 0, falsa = on32(state, 'alba', player) > 0;
  const map = (p: M[]): M[] => {
    if (isDist(p) || p.length === ALL.length) return p;
    if (celeste) return uniq([...(p.some((c) => c !== 'C') ? ['W' as M] : []), ...(p.includes('C') ? (['C', 'U', 'B', 'R', 'G'] as M[]) : [])]);
    return falsa && colored(p) && !p.includes('W') ? [...p, 'W'] : p;
  };
  const go = (c: ManaCost) => {
    const pips = celeste || falsa ? c.pips.map(map) : c.pips;
    const n = pips.filter(isDist).length;
    if (!n) return go0({ ...(c.snow && { snow: c.snow }), generic: c.generic, pips });
    if (n > 5) return undefined;
    const rest = pips.filter((p) => !isDist(p));
    for (const s of subsets(WUBRG, n)) { const r = go0({ ...(c.snow && { snow: c.snow }), generic: c.generic, pips: [...rest, ...s.map((x) => [x])] }); if (r) return r; }
    return undefined;
  };
  const out = (p: ReturnType<typeof go0>, star = false) => p && { ...p, spent: costValue(cost0), ...(sac?.length && { sac32: sac }), ...(star && { star32: true }) };
  const r = go(cost0);
  if (r || !opts.forObj || opts.alt32 || !on32(state, 'stella', player)) return out(r);
  // North Star: mana di ogni tipo per i simboli del costo di mana stampato (non per i costi aggiuntivi).
  const left = pipsOf(opts.forObj).map((p) => p.join(''));
  return out(go({ ...(cost0.snow && { snow: cost0.snow }), generic: cost0.generic, pips: cost0.pips.map((p) => { const i = left.indexOf(p.join('')); return i < 0 ? p : (left.splice(i, 1), [...ALL]); }) }), true);
};
S("Until end of turn, you may tap lands you don't control for mana. Spend this mana only to cast spells.", (c) => { set32(c.s, 'pirati', c.me); c.log(`${c.name()} può TAPpare per mana le terre altrui, solo per lanciare magie.`); });
S('Until end of turn, spells and abilities you control that would add colored mana instead add that much white mana. Until end of turn, you may spend white mana as though it were mana of any color.', (c) => { set32(c.s, 'alba', c.me); vecchio(c.s, c.me); });
A('North Star|{4}', (c) => { set32(c.s, 'stella', c.me); c.log(`${c.name()} potrà pagare il costo di mana di una magia con mana di qualsiasi tipo.`); });
vale({ 'North Star|{4}': (s, me) => serve(s, me, 'stella', 4) });
SP.set("Until end of turn, you may tap lands you don't control for mana. Spend this mana only to cast spells.", (s, me) => serve(s, me, 'pirati', 2) * 1.5);
L("Nonland permanents you control are white. The same is true for spells you control and nonland cards you own that aren't on the battlefield", (s) => x30(s, 'col30', { c: 'W', own: true }));
L('You may spend white mana as though it were mana of any color. You may spend other mana only as though it were colorless mana', (s) => x30(s, 'alba32', {}));
L('Spend only colored mana on X. No more than one mana of each color may be spent this way', (s) => { (s.x11 ??= {} as never).distX32 = true; });

// False Dawn: anche il mana aggiunto dagli effetti (rituali…) diventa bianco; quello che c'era già resta com'era.
const conta = (l: string[]) => { const n: Record<string, number> = {}; for (const c of l) if (c !== 'C' && c !== 'W') n[c] = (n[c] ?? 0) + 1; return n; };
const vecchio = (s: GameState, p: PlayerId) => { bag(s.players[p]).old32 = conta(s.players[p].manaPool) as never; };
function sbianca(state: GameState) {
  for (const p of state.players) {
    if (!on32(state, 'alba', p.id)) continue;
    const old = { ...((p.x11?.old32 ?? {}) as Record<string, number>) };
    const seen: Record<string, number> = {};
    p.manaPool = p.manaPool.map((c) => {
      if (c === 'C' || c === 'W' || (seen[c] = (seen[c] ?? 0) + 1) <= (old[c] ?? 0)) return c;
      const t = ((p.x11?.tags29 ?? []) as Tag[]).filter((x) => x.c === c).at(-1);
      if (t) t.c = 'W';
      return 'W';
    });
    vecchio(state, p.id);
  }
}

// ————— Costi in terre —————
const neri = (cost: string) => (cost.match(/\{[^}]*B[^}]*\}/g) ?? []).length;
const more = (cost: ManaCost, sp: Sac32['sp'], n: number): ManaCost => (n > 0 ? { ...cost, sac32: [...(cost.sac32 ?? []), { sp, n }] } : cost);
MANA32.cast = (state, obj, cost, ch) => {
  const k = ch.kicks11 ?? 0;
  if (k && scriptFor(obj.card).x11?.distX32) { const n = Math.min(k, cost.generic); cost.generic -= n; for (let i = 0; i < n; i++) cost.pips.push(DIST); }
  const d = rules30(state, 'siccita32').length;
  if (d && !(ch as { faceDown?: boolean }).faceDown) { const n = neri(obj.card.faces?.[0]?.manaCost ?? obj.card.manaCost.split(' // ')[0]) * d; if (n) cost.sac32 = more(cost, 'Swamp', n).sac32!; }
};
MANA32.act = (state, perm, ab, cost) => {
  const d = rules30(state, 'siccita32').length, b = isRebel(perm) ? rules30(state, 'ribelli32').length : 0;
  const c = more(more(cost, 'Swamp', d * neri(costo32(ab))), 'land', b);
  return perm.x11?.grell32 ? blu(state, perm, ab.text, c) : c;
};
const isRebel = (x: Permanent) => !x.obj.token && !x.obj.isToken && hasSubtype(x.obj, 'Rebel');
/** Grell Philosopher: il blu vale come ogni colore per le abilità date in questo turno. */
const blu = (state: GameState, x: Permanent, text: string, c: ManaCost): ManaCost => {
  const g = x.x11?.grell32 as { t: number; l: string[] } | undefined;
  return g?.t === state.turn && g.l.includes(text) ? { ...c, pips: c.pips.map((p) => (colored(p) && !p.includes('U') ? [...p, 'U'] : p)) } : c;
};
MANA32.zone = (state, player, o, cost) => {
  const c = { ...cost };
  if (o && state.players[player].graveyard.includes(o) && o.owner === player && state.battlefield.some((x) => x.controller === player && x.obj.isCommander && x.obj.owner === player))
    for (const _ of rules30(state, 'dominio32', player)) c.generic = Math.max(Math.min(c.generic, c.pips.length ? 0 : 1), c.generic - 2);
  return more(c, 'Swamp', rules30(state, 'siccita32').length * c.pips.filter((p) => p.includes('B')).length);
};
/** Con Drought le abilità di mana col nero nel costo non si offrono: sceglierebbero una Palude da sacrificare in mezzo a un pagamento. */
MANA32.abilities = (state, _perm, l) => (l.some((a) => a.costPip?.includes('B')) && rules30(state, 'siccita32').length ? l.filter((a) => !a.costPip?.includes('B')) : l);
L('Spells cost an additional "Sacrifice a Swamp" to cast for each black mana symbol in their mana costs', (s) => x30(s, 'siccita32', {}));
L('Activated abilities cost an additional "Sacrifice a Swamp" to activate for each black mana symbol in their activation costs', () => true);
L('Activated abilities of nontoken Rebels cost an additional "Sacrifice a land" to activate', (s) => {
  x30(s, 'ribelli32', {});
  // Una regola che non cambia il mana: così il costo si guarda anche per le abilità che non ne chiedono.
  return x30(s, 'act29', { who: 'you', n: 0 });
});
L("As long as you control your commander, activated abilities of cards in your graveyard cost {2} less to activate. This effect can't reduce the mana in that ability's activation cost to less than one mana", (s) => x30(s, 'dominio32', {}));

// ————— Dopo aver pagato —————
type Pend = { p: PlayerId; sp: Sac32['sp']; n: number };
const pend = (state: GameState) => ((st11(state).pend32 ??= [] as never) as unknown as Pend[]);
const palude = (state: GameState, p: PlayerId, x: Permanent) => { log(state, `${state.players[p].name} sacrifica ${nm(state, x.obj)} per il costo.`, p); sacrifice(state, x); };
function sacs(state: GameState, p: PlayerId, sp: Sac32['sp'], n: number) {
  // Prima le terre già TAPpate, poi le meno utili.
  const l = swamps(state, p, sp).sort((a, b) => Number(b.tapped) - Number(a.tapped) || Number(isType(b.obj, 'Basic')) - Number(isType(a.obj, 'Basic')) || permValue0(a) - permValue0(b));
  if (state.players[p].isHuman && l.length > n) { pend(state).push({ p, sp, n }); return; }
  for (const x of l.slice(0, n)) palude(state, p, x);
}
defineEffect({ id: 'terre32', resolve: () => true, pick: ({ state, player, picks, ids }) => { for (const k of picks) { const x = findPerm(state, ids[k]); if (x) palude(state, player, x); } return true; } });
function chiedi(state: GameState) {
  if (!state.x11?.pend32) return;
  const l = pend(state);
  delete st11(state).pend32;
  for (const { p, sp, n } of l) {
    const c = swamps(state, p, sp);
    if (c.length <= n) { for (const x of c) palude(state, p, x); continue; }
    const why = rules30(state, sp === 'Swamp' ? 'siccita32' : 'ribelli32')[0]?.[0].obj ?? c[0].obj;
    askOpt10(state, p, why, { why: 'terre32', options: c.map((x) => `${nm(state, x.obj)}${x.tapped ? ' (TAPpata)' : ''}`), ids: c.map((x) => x.obj.id), min: n, max: n, ai: [...Array(n).keys()] }, `scegli ${n === 1 ? (sp === 'Swamp' ? 'la Palude' : 'la terra') : `${n} ${sp === 'Swamp' ? 'Paludi' : 'terre'}`} da sacrificare per il costo.`);
  }
}
MANA32.paid = (state, player, plan, before) => {
  if (before) {
    const n = nog(state, player);
    if (n) { const at = MANA32.noGen!(state, player); for (const i of plan.pool) if (at.includes(i)) n.c[state.players[player].manaPool[i]]!--; }
    return;
  }
  if (plan.star32) { const f = (st11(state).f32 as unknown as Flags).stella; f.p.splice(f.p.indexOf(player), 1); }
  for (const x of plan.sac32 ?? []) sacs(state, player, x.sp, x.n);
};
/** Da chiamare quando la magia o l'abilità è già in pila: le scelte vanno sopra. */
const dopo: ((state: GameState) => void)[] = [emissari, chiedi, sbianca];
const ev = ACT30.event;
ACT30.event = (state, e) => { ev?.(state, e); if (e.e === 't:sba') for (const f of dopo) f(state); };
