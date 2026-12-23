/**
 * Regole statiche generali: danno in più, costi ridotti, cascata concessa, magie gratis, mana che
 * non si svuota, limiti agli attacchi. Le righe si leggono in abilities.ts (`fallback27`), che le
 * salva in `x11`; qui c'è cosa fanno, e game.ts chiama queste funzioni nei punti giusti.
 */
import type { Color } from '@iac/cards';
import { scriptFor } from '../abilities.ts';
import type { ActivatedAbility } from '../abilities.ts';
import { type ManaCost, costValue, planPayment, parseCost } from '../mana.ts';
import { bag, castSpec16, findPerm, isCreature, log, nm, power, sacrifice, st11, toughness, x11Perms } from '../game.ts';
import type { Attack, CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { addPlusCounters } from './counters.ts';
import { c9, defineEffect, defineLastSentence, ACT30 } from './registry.ts';

const CACHE = new Map<string, unknown[]>();
/** La lista di regole `key` di un permanente. */
function rules<T>(x: Permanent, key: string): T[] {
  const s = scriptFor(x.obj.card).x11?.[key];
  if (!s) return [];
  let v = CACHE.get(String(s));
  if (!v) CACHE.set(String(s), (v = JSON.parse(String(s)) as unknown[]));
  return v as T[];
}

// ---------------------------------------------------------------------------------------------
// Danno
// ---------------------------------------------------------------------------------------------

interface Dmg27 {
  /** Descrizione della fonte ('' = qualsiasi). */
  sp: string;
  other?: boolean;
  ctr?: boolean;
  when?: 'noncombat' | 'combat';
  to: 'oppSide' | 'opp' | 'player' | 'any';
  plus?: number | 'power';
  mult?: number;
}

/** "If a red source you control would deal damage to …, it deals that much damage plus 2 instead" (Torbran). */
export function damagePlus(state: GameState, source: CardObject, ctrl: PlayerId, target: TargetRef, n: number, combat: boolean): number {
  const tCtrl = target.kind === 'player' ? target.id : target.kind === 'perm' ? findPerm(state, target.id)?.controller : undefined;
  for (const w of x11Perms(state, 'dmg27', ctrl)) {
    for (const r of rules<Dmg27>(w, 'dmg27')) {
      if (r.other && w.obj.id === source.id) continue;
      if (r.when && (r.when === 'combat') !== combat) continue;
      if (r.sp && !castSpec16(source, r.sp)) continue;
      if (r.ctr && !((findPerm(state, source.id)?.counters ?? 0) > 0)) continue;
      if (r.to === 'player' && target.kind !== 'player') continue;
      if (r.to === 'opp' && (target.kind !== 'player' || target.id === ctrl)) continue;
      if (r.to === 'oppSide' && (tCtrl === undefined || tCtrl === ctrl)) continue;
      n = n * (r.mult ?? 1) + (r.plus === 'power' ? Math.max(0, power(w)) : (r.plus ?? 0));
    }
  }
  return n;
}

/** Danno a un permanente prevenuto da una regola statica. `true` = prevenuto. */
export function damageToCounters(state: GameState, x: Permanent, n: number): boolean {
  if (x.obj.token || x.obj.faceDown) return vigor(state, x, n);
  const ph = scriptFor(x.obj.card).x11?.ph27;
  if (ph && (x.counters ?? 0) > 0) {
    const k = ph === 'one' ? 1 : Math.min(n, x.counters!);
    x.counters = x.counters! - k;
    log(state, `Il danno a ${nm(state, x.obj)} è prevenuto: perde ${k} segnalini +1/+1.`, x.controller);
    return true;
  }
  return vigor(state, x, n);
}

/** Vigor: il danno alle altre tue creature diventa segnalini +1/+1. */
function vigor(state: GameState, x: Permanent, n: number): boolean {
  if (!isCreature(x.obj) || !x11Perms(state, 'vig27', x.controller).some((w) => w !== x)) return false;
  log(state, `Il danno a ${nm(state, x.obj)} è prevenuto e diventa ${n} segnalini +1/+1.`, x.controller);
  addPlusCounters(state, x, n);
  return true;
}

// ---------------------------------------------------------------------------------------------
// Costi
// ---------------------------------------------------------------------------------------------

const count = (state: GameState, player: PlayerId, sp: string) => {
  const v = st11(state)[`cl23:${player}`] as { t: number; o: CardObject[] } | undefined;
  return v?.t === state.turn ? v.o.filter((o) => castSpec16(o, sp)).length : 0;
};

/** Quanto costa in meno (di generico) la magia `obj` per queste regole. */
export function spellDiscount(state: GameState, obj: CardObject): number {
  const p = obj.owner;
  let n = ACT30.spell?.(state, obj) ?? 0;
  for (const w of x11Perms(state, 'less27')) {
    for (const r of rules<{ sp: string; n: number; first?: boolean; notHand?: boolean; all?: boolean }>(w, 'less27')) {
      if (!r.all && w.controller !== p) continue;
      if (r.notHand && state.players[p].hand.includes(obj)) continue;
      if (r.sp && !castSpec16(obj, r.sp)) continue;
      if (r.first && count(state, p, r.sp) > 0) continue;
      n += r.n;
    }
  }
  return n;
}

/** La magia si lancia senza pagare il costo di mana (Omniscience, Dracogenesis). */
export function freeSpell(state: GameState, obj: CardObject): boolean {
  return x11Perms(state, 'free27', obj.owner).some((w) => rules<{ sp: string; hand?: boolean }>(w, 'free27').some((r) => (!r.hand || state.players[obj.owner].hand.includes(obj)) && castSpec16(obj, r.sp)));
}

const WUBRG = '{W}{U}{B}{R}{G}';
/** Fist of Suns: {W}{U}{B}{R}{G} al posto del costo, quando conviene o quando il costo normale non si può pagare. */
export function fistOfSuns(state: GameState, obj: CardObject, normal: ManaCost): ManaCost {
  if (!x11Perms(state, 'fist27', obj.owner).length) return normal;
  const alt = parseCost(WUBRG);
  if (!planPayment(state, obj.owner, alt)) return normal;
  return costValue(normal) > 5 || !planPayment(state, obj.owner, normal) ? alt : normal;
}

/** Riduce il costo (generico) di un'abilità attivata. */
export function abilityDiscount(state: GameState, perm: Permanent, ab: ActivatedAbility, cost: ManaCost): ManaCost {
  let n = 0;
  let min = false;
  const equip = /^Equip\b/.test(ab.text);
  for (const w of x11Perms(state, 'act27')) {
    for (const r of rules<{ sp: string; n: number | 'power'; all?: boolean; min?: boolean; equip?: boolean; other?: boolean }>(w, 'act27')) {
      if (!r.all && w.controller !== perm.controller) continue;
      if (r.equip ? !equip || (r.other && w === perm) : !castSpec16(perm.obj, r.sp)) continue;
      n += r.n === 'power' ? Math.max(0, power(w)) : r.n;
      if (r.min) min = true;
    }
  }
  if (!n) return cost;
  const floor = min && !cost.pips.length ? 1 : 0;
  return { ...cost, generic: Math.max(Math.min(floor, cost.generic), cost.generic - n) };
}

// ---------------------------------------------------------------------------------------------
// Cascata, mana, limiti
// ---------------------------------------------------------------------------------------------

/** Quante volte in più ha cascata la magia appena lanciata (già contata tra quelle del turno). */
export function extraCascade(state: GameState, player: PlayerId, obj: CardObject, from: 'hand' | 'exile' | 'other'): number {
  let ex = 0;
  if (from === 'exile') {
    const k = `ex27:${player}`;
    const v = st11(state)[k] as { t: number; n: number } | undefined;
    ex = v?.t === state.turn ? v.n + 1 : 1;
    st11(state)[k] = { t: state.turn, n: ex };
  }
  let n = 0;
  for (const w of x11Perms(state, 'casc27', player)) {
    for (const r of rules<{ sp: string; first: boolean; from: string; n: number }>(w, 'casc27')) {
      if (r.from && r.from !== from) continue;
      if (!castSpec16(obj, r.sp)) continue;
      if (r.first && (r.from === 'exile' ? ex : count(state, player, r.sp)) !== 1) continue;
      n += r.n;
    }
  }
  return n;
}

/** Il mana che resta nella riserva quando un passo finisce. */
export function keptMana<T extends string>(state: GameState, player: PlayerId, pool: T[]): T[] {
  if (!pool.length) return [];
  const keep = x11Perms(state, 'keep27', player).map((w) => String(scriptFor(w.obj.card).x11!.keep27)).join('');
  if (!keep) return [];
  const same = pool.filter((c) => keep.includes(c));
  return keep.includes('C') ? [...same, ...pool.filter((c) => !keep.includes(c)).map(() => 'C' as T)] : same;
}

/** Vero se il controllore di `attacker` lo rende imbloccabile (Herald of Secret Streams, Tetsuko). */
export function groupUnblockable(state: GameState, attacker: Permanent): boolean {
  return x11Perms(state, 'unblk27', attacker.controller).some((w) =>
    scriptFor(w.obj.card).x11!.unblk27 === 'ctr' ? (attacker.counters ?? 0) > 0 : power(attacker) <= 1 || toughness(attacker) <= 1);
}

/** Crawlspace: non più di N creature possono attaccare quel giocatore. */
export function limitAttacks(state: GameState, attacks: Attack[]): { ok: Attack[]; over: PlayerId | undefined } {
  const n = new Map<PlayerId, number>();
  let over: PlayerId | undefined;
  const ok = attacks.filter((a) => {
    const max = Math.min(...x11Perms(state, 'atkMax27', a.defender).map((w) => Number(scriptFor(w.obj.card).x11!.atkMax27)));
    const k = (n.get(a.defender) ?? 0) + 1;
    if (k > max) { over = a.defender; return false; }
    n.set(a.defender, k);
    return true;
  });
  return { ok, over };
}

/** "Each player can't cast more than one noncreature spell each turn" (Deafening Silence). */
export function oneSpellLimit(state: GameState, player: PlayerId, obj: CardObject): boolean {
  return x11Perms(state, 'oneSp27').some((w) => {
    const sp = String(scriptFor(w.obj.card).x11!.oneSp27);
    return castSpec16(obj, sp) && count(state, player, sp) > 0;
  });
}

/** Quante carte macina davvero `player` (Bruvac, The Water Crystal). */
export function millAmount(state: GameState, player: PlayerId, n: number): number {
  if (n <= 0) return n;
  const ks = x11Perms(state, 'mill27').filter((w) => w.controller !== player).map((w) => Number(scriptFor(w.obj.card).x11!.mill27));
  for (const k of ks.sort((a, b) => b - a)) n = k < 0 ? n * -k : n + k;
  return n;
}

/** Tainted Remedy: `player` perde la vita che guadagnerebbe. */
export const gainBecomesLoss = (state: GameState, player: PlayerId) => x11Perms(state, 'gainLose27').some((w) => w.controller !== player);

// ---------------------------------------------------------------------------------------------
// Effetti
// ---------------------------------------------------------------------------------------------

defineLastSentence((s) => (s === 'Do nothing' ? [c9('noop27')] : undefined));

/** "choose up to one —": nessun modo. */
defineEffect({ id: 'noop27', resolve: () => true });

/** "When ~ enters, sacrifice it unless it escaped" (Uro, Kroxa, Phlage). */
defineEffect({
  id: 'escSac27',
  resolve: ({ state, player, source }) => {
    const x = findPerm(state, source.id);
    const esc = bag(source).esc27;
    delete bag(source).esc27;
    if (!x || esc) return true;
    log(state, `${nm(state, x.obj)} non è fuggito dal cimitero: viene sacrificato.`, player);
    sacrifice(state, x);
    return true;
  },
});

/** Terre Thriving: il colore scelto quando entrano. */
defineEffect({
  id: 'color27',
  resolve: () => true,
  pick: ({ state, player, choice, picks, src }) => {
    const x = src && findPerm(state, src.id);
    const c = choice.options[picks[0] ?? 0] as Color | undefined;
    if (!x || !c) return true;
    x.chosenColor = c;
    log(state, `${state.players[player].name} sceglie il colore ${c} per ${nm(state, x.obj)}.`, player);
    return true;
  },
});
