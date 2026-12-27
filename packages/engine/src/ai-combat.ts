/**
 * Combattimento dell'IA: prevede come bloccherebbe ogni difensore, conta danni e perdite, e tiene conto
 * di che cosa resta in difesa quando toccherà agli avversari attaccare.
 */
import { scriptFor } from './abilities.ts';
import { boardValue, lifeValue } from './ai-value.ts';
import { canBlock, creaturesOf, findPerm, hasKw, isType, mustAttack, opponents, possibleAttackers, power, toughness, toxicOf } from './game.ts';
import { Rng } from './rng.ts';
import type { Attack, Block, GameState, Permanent, PlayerId } from './types.ts';

interface Unit {
  p: Permanent;
  id: number;
  pow: number;
  tou: number;
  val: number;
  first: boolean;
  double: boolean;
  death: boolean;
  trample: boolean;
  link: boolean;
  menace: boolean;
  vigil: boolean;
  safe: boolean;
  infect: boolean;
  toxic: number;
  /** Quanto guadagna chi la controlla se attacca, o se colpisce un giocatore. */
  onAttack: number;
  onHit: number;
}

function unit(p: Permanent): Unit {
  const k = (x: string) => hasKw(p.obj, x as never);
  const s = p.obj.token || p.obj.faceDown ? undefined : scriptFor(p.obj.card);
  const has = (ev: string) => s?.triggers.filter((t) => t.event === ev).length ?? 0;
  return {
    p, id: p.obj.id, pow: Math.max(0, power(p)), tou: toughness(p) - p.damage, val: boardValue(p),
    first: k('first strike') || k('double strike'), double: k('double strike'), death: k('deathtouch'), trample: k('trample'), link: k('lifelink'),
    menace: k('menace'), vigil: k('vigilance'), safe: k('indestructible'), infect: k('infect'), toxic: toxicOf(p),
    onAttack: has('attacks') * 1.8, onHit: (has('combatDamagePlayer') + has('creatureCombatDamage')) * 2.2,
  };
}

interface Clash {
  dead: boolean;
  killed: Unit[];
  /** Danno che passa al giocatore. */
  through: number;
  dealt: number;
}

/** Un attaccante contro i suoi bloccanti. */
function clash(a: Unit, bs: Unit[]): Clash {
  const hits = a.double ? 2 : 1;
  if (!bs.length) return { dead: false, killed: [], through: a.pow * hits, dealt: a.pow * hits };
  const need = (b: Unit) => (a.death ? 1 : Math.max(1, b.tou));
  const killed: Unit[] = [];
  // Prima i bloccanti che costano meno danni per il loro valore.
  const order = [...bs].sort((x, y) => (y.safe ? 0 : y.val / need(y)) - (x.safe ? 0 : x.val / need(x)));
  let left = a.pow * hits;
  for (const b of order) {
    const n = need(b);
    if (left >= n && a.pow > 0) {
      left -= n;
      if (!b.safe) killed.push(b);
    } else left = 0;
  }
  // Chi muore per l'attacco improvviso non restituisce il danno.
  const early = a.first ? firstKills(a, order, need) : new Set<Unit>();
  let back = 0;
  let deadly = false;
  for (const b of bs) {
    if (early.has(b) && !b.first) continue;
    back += b.pow * (b.double ? 2 : 1);
    if (b.death && b.pow > 0) deadly = true;
  }
  const dead = !a.safe && (back >= a.tou || deadly);
  // Un bloccante con attacco improvviso può ucciderla prima che colpisca.
  if (dead && !a.first) {
    const fb = bs.filter((b) => b.first);
    if (fb.reduce((s, b) => s + b.pow, 0) >= a.tou || fb.some((b) => b.death && b.pow > 0)) return { dead, killed: [], through: 0, dealt: 0 };
  }
  return { dead, killed, through: a.trample ? left : 0, dealt: a.pow };
}
function firstKills(a: Unit, order: Unit[], need: (b: Unit) => number): Set<Unit> {
  const out = new Set<Unit>();
  let left = a.pow;
  for (const b of order) {
    if (left < need(b)) break;
    left -= need(b);
    if (!b.safe) out.add(b);
  }
  return out;
}

/** Quanto perde il difensore se gli attaccanti `as` sono bloccati così. `mine` pesa le perdite dell'attaccante. */
interface Side {
  life: number;
  poison: number;
  cmd: (a: Unit) => number;
}
const sideOf = (state: GameState, id: PlayerId): Side => {
  const p = state.players[id];
  return { life: p.life, poison: p.poison, cmd: (a) => (a.p.obj.isCommander ? p.commanderDamage[a.id] ?? 0 : 0) };
};
/** Quanto è vicino alla sconfitta (1 = ha perso). */
const doom = (d: Side, dmg: number, poison: number, cmdMax: number) => dmg >= d.life || d.poison + poison >= 10 || cmdMax >= 21;

function defenseCost(d: Side, as: Unit[], on: Map<number, Unit[]>, trade: number): number {
  let dmg = 0;
  let poison = 0;
  let cmd = 0;
  let v = 0;
  for (const a of as) {
    const bs = on.get(a.id) ?? [];
    const r = clash(a, bs);
    if (r.dead) v -= a.val * trade;
    for (const b of r.killed) v += b.val;
    if (r.through > 0) {
      if (a.infect) poison += r.through; else dmg += r.through;
      poison += a.toxic;
      v += a.onHit * 0.6;
      if (a.p.obj.isCommander) { cmd = Math.max(cmd, d.cmd(a) + r.through); v += r.through * 0.35; }
    }
  }
  if (doom(d, dmg, poison, cmd)) return 500 + v + dmg * 0.5;
  return v + (lifeValue(d.life) - lifeValue(d.life - dmg)) + ((d.poison + poison) ** 2 - d.poison ** 2) * 0.35;
}

/**
 * I blocchi migliori per il difensore: parte da nessun blocco e aggiunge ogni volta il cambiamento che conviene di più.
 * `trade`: quanto vale per lui uccidere un attaccante rispetto a perdere una creatura propria dello stesso valore.
 */
function bestBlocks(d: Side, as: Unit[], bs: Unit[], can: (b: Unit, a: Unit) => boolean, trade: number, deep: boolean): { on: Map<number, Unit[]>; cost: number } {
  const on = new Map<number, Unit[]>();
  let cost = defenseCost(d, as, on, trade);
  const free = new Set(bs);
  for (let guard = 0; guard < bs.length + 2 && free.size; guard++) {
    let best: { a: Unit; add: Unit[]; cost: number } | undefined;
    for (const a of as) {
      const cur = on.get(a.id) ?? [];
      if (cur.length >= 3) continue;
      const able = [...free].filter((b) => can(b, a));
      const tryIt = (add: Unit[]) => {
        if (a.menace && cur.length + add.length < 2) return;
        on.set(a.id, [...cur, ...add]);
        const c = defenseCost(d, as, on, trade);
        if (c < (best?.cost ?? cost) - 0.05) best = { a, add, cost: c };
      };
      for (const b of able) tryIt([b]);
      // Blocchi in due: contro minaccia, o per abbattere insieme un attaccante grosso.
      if ((a.menace || deep) && cur.length === 0) {
        const few = able.length > 7 ? [...able].sort((x, y) => y.pow - x.pow).slice(0, 7) : able;
        for (let i = 0; i < few.length; i++) for (let j = i + 1; j < few.length; j++) tryIt([few[i], few[j]]);
      }
      if (cur.length) on.set(a.id, cur); else on.delete(a.id);
    }
    if (!best) break;
    const { a, add } = best;
    on.set(a.id, [...(on.get(a.id) ?? []), ...add]);
    for (const b of add) free.delete(b);
    cost = best.cost;
  }
  return { on, cost };
}

/** Che cosa può arrivarmi nel prossimo giro, se in difesa restano `home`. */
function crackback(state: GameState, me: PlayerId, home: Unit[], foes: { id: PlayerId; units: Unit[] }[], dead: Set<number>, can: (b: Unit, a: Unit) => boolean, life: number): number {
  let worst = 0;
  let total = 0;
  for (const f of foes) {
    const as = f.units.filter((u) => !dead.has(u.id) && u.pow > 0 && !u.p.bonus?.cantAttackOrBlock && !hasKw(u.p.obj, 'defender')).sort((x, y) => y.pow - x.pow);
    const free = [...home];
    let dmg = 0;
    for (const a of as) {
      const i = a.menace ? -1 : free.findIndex((b) => can(b, a));
      if (i >= 0) { free.splice(i, 1); continue; }
      dmg += a.pow * (a.double ? 2 : 1);
    }
    worst = Math.max(worst, dmg);
    total += dmg;
  }
  // Non tutti attaccheranno proprio me: in media una parte, ma un colpo letale va evitato.
  const n = Math.max(1, opponents(state, me).length);
  const exp = Math.max(worst * 0.6, (total / n) * 0.8);
  let risk = lifeValue(life) - lifeValue(Math.max(0.5, life - exp));
  if (worst >= life) risk += 45;
  else if (total >= life) risk += 14;
  return risk;
}

const canMemo = (state: GameState) => {
  const memo = new Map<string, boolean>();
  return (b: Unit, a: Unit) => {
    const k = `${b.id}:${a.id}`;
    let v = memo.get(k);
    if (v === undefined) memo.set(k, (v = canBlock(b.p, a.p, state)));
    return v;
  };
};

/** Il piano d'attacco che conviene di più (anche nessun attacco), e di quanto migliora la situazione. */
export function planAttacks(state: GameState, me: PlayerId, ms = 150): { attacks: Attack[]; gain: number } {
  const end = performance.now() + ms;
  const mine = possibleAttackers(state, me).map(unit);
  const opps = opponents(state, me);
  if (!mine.length || !opps.length) return { attacks: [], gain: 0 };
  // Le orde di pedine: si ragiona sulle creature più forti, le altre seguono le uguali.
  mine.sort((a, b) => b.pow - a.pow || b.val - a.val);
  const lead = mine.slice(0, 16);
  const tail = mine.slice(16);
  const can = canMemo(state);
  const stay = creaturesOf(state, me).filter((p) => !p.tapped && !mine.some((u) => u.p === p)).map(unit);
  const foes = opps.map((o) => {
    const units = creaturesOf(state, o.id).map(unit);
    // Contro un'orda bastano i bloccanti migliori: gli altri cambiano poco la previsione.
    const blockers = units.filter((u) => !u.p.tapped).sort((x, y) => y.pow + y.tou - x.pow - x.tou).slice(0, 12);
    return { id: o.id, side: sideOf(state, o.id), units, blockers };
  });
  const weight = weights(state, me);
  const myLife = state.players[me].life;

  type Plan = (PlayerId | -1)[];
  const memo = new Map<string, number>();
  const full = (plan: Plan): [Unit, PlayerId][] => {
    const out: [Unit, PlayerId][] = [];
    lead.forEach((u, i) => { if (plan[i] >= 0) out.push([u, plan[i]]); });
    // Le creature in più attaccano insieme all'ultima delle principali.
    const last = plan[plan.length - 1];
    if (last >= 0) for (const u of tail) out.push([u, last]);
    return out;
  };
  const score = (plan: Plan): number => {
    const key = plan.join();
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    const all = full(plan);
    const dead = new Set<number>();
    let v = 0;
    let gained = 0;
    for (const f of foes) {
      const as = all.filter(([, d]) => d === f.id).map(([u]) => u);
      if (!as.length) continue;
      const bs = f.blockers;
      const { on } = bestBlocks(f.side, as, bs, can, 0.7, false);
      let dmg = 0;
      let poison = 0;
      let cmd = 0;
      for (const a of as) {
        const r = clash(a, on.get(a.id) ?? []);
        v += a.onAttack;
        if (r.dead) { v -= a.val + 0.5; dead.add(a.id); }
        for (const b of r.killed) { v += b.val * weight.get(f.id)!; dead.add(b.id); }
        if (a.link) gained += r.dealt;
        if (r.through > 0) {
          if (a.infect) poison += r.through; else dmg += r.through;
          poison += a.toxic;
          v += a.onHit;
          if (a.p.obj.isCommander) { const c = f.side.cmd(a) + r.through; cmd = Math.max(cmd, c); v += (c * c - f.side.cmd(a) ** 2) * 0.02; }
        }
      }
      const w = weight.get(f.id)!;
      if (doom(f.side, dmg, poison, cmd)) v += 60 + f.units.reduce((s, u) => s + u.val, 0) * 0.5 + (opps.length === 1 ? 5000 : 0);
      else v += hurt(f.side.life, dmg) * w + ((f.side.poison + poison) ** 2 - f.side.poison ** 2) * 0.3 + dmg * 0.12;
    }
    v += (lifeValue(myLife + gained) - lifeValue(myLife)) * 0.8;
    const gone = new Set(all.filter(([u]) => !u.vigil || dead.has(u.id)).map(([u]) => u.id));
    const home = [...stay, ...mine.filter((u) => !gone.has(u.id))].sort((a, b) => a.val - b.val);
    const alive = foes.filter((f) => f.units.length);
    v -= crackback(state, me, home, alive, dead, can, myLife + gained);
    memo.set(key, v);
    return v;
  };

  const forced = lead.map((u) => mustAttack(u.p));
  const foesFirst = [...opps].sort((a, b) => weight.get(b.id)! - weight.get(a.id)!);
  const strongest = foesFirst[0].id;
  const none: Plan = lead.map((_, i) => (forced[i] ? strongest : -1));
  const starts: Plan[] = [none, ...foesFirst.map((o) => lead.map(() => o.id))];
  const base = score(none);
  let best = none;
  let bestV = base;
  for (const s of starts) {
    if (performance.now() > end) break;
    let cur = s;
    let v = score(cur);
    for (let round = 0; round < 4; round++) {
      let better = false;
      for (let i = 0; i < lead.length && performance.now() < end; i++) {
        for (const to of [-1, ...foesFirst.map((o) => o.id)] as Plan) {
          if (to === cur[i] || (forced[i] && to === -1)) continue;
          const next = cur.slice();
          next[i] = to;
          const nv = score(next);
          if (nv > v + 0.01) { cur = next; v = nv; better = true; }
        }
      }
      if (!better) break;
    }
    if (v > bestV + 0.01) { best = cur; bestV = v; }
  }
  const attacks = full(best).map(([u, d]) => ({ attacker: u.id, defender: d }) as Attack);
  for (const u of tail) if (mustAttack(u.p) && !attacks.some((a) => a.attacker === u.id)) attacks.push({ attacker: u.id, defender: strongest });
  return { attacks: aimWalkers(state, me, attacks), gain: bestV - base };
}

/**
 * Quanto vale togliere `dmg` punti vita a un avversario senza eliminarlo. Chi è già basso vale un po' di più, ma non molto:
 * altrimenti tutti si accaniscono sullo stesso giocatore, e chi sta vincendo resta tranquillo.
 */
const hurt = (life: number, dmg: number) => (lifeValue(life) - lifeValue(life - dmg)) * 0.3 + dmg * 0.35;

/** Quanto conviene colpire ciascun avversario: chi è più avanti conta di più. */
function weights(state: GameState, me: PlayerId): Map<PlayerId, number> {
  const opps = opponents(state, me);
  const str = opps.map((o) => ({ id: o.id, v: lifeValue(o.life) * 0.5 + state.battlefield.filter((p) => p.controller === o.id).reduce((s, p) => s + boardValue(p), 0) + o.hand.length }));
  const top = Math.max(1, ...str.map((x) => x.v));
  // A situazioni quasi pari il bersaglio cambia di turno in turno: non è sempre il primo posto al tavolo.
  const mood = (id: PlayerId) => 0.88 + 0.24 * new Rng(state.turn * 7919 + me * 104729 + id * 31337).next();
  return new Map(str.map((x) => [x.id, opps.length === 1 ? 0.95 : (0.2 + 0.45 * (x.v / top)) * mood(x.id)]));
}

/** Se nessuno muore per questo attacco, gli attaccanti più piccoli abbattono i planeswalker (o le Battaglie) dei difensori. */
function aimWalkers(state: GameState, me: PlayerId, attacks: Attack[]): Attack[] {
  for (const d of new Set(attacks.map((a) => a.defender))) {
    const as = attacks.filter((a) => a.defender === d).sort((x, y) => power(findPerm(state, x.attacker)!) - power(findPerm(state, y.attacker)!));
    if (as.reduce((s, a) => s + power(findPerm(state, a.attacker)!), 0) >= state.players[d].life) continue;
    const battles = state.battlefield.filter((p) => p.controller === me && isType(p.obj, 'Battle') && p.protector === d).sort((a, b) => (a.defense ?? 0) - (b.defense ?? 0));
    const pws = state.battlefield.filter((p) => p.controller === d && isType(p.obj, 'Planeswalker') && !p.obj.token && !hasCreatureBody(p)).sort((a, b) => (a.loyalty ?? 0) - (b.loyalty ?? 0));
    for (const pw of [...battles, ...pws]) {
      let hp = isType(pw.obj, 'Battle') ? pw.defense ?? 0 : pw.loyalty ?? 0;
      while (hp > 0 && as.length) {
        const a = as.shift()!;
        a.planeswalker = pw.obj.id;
        hp -= power(findPerm(state, a.attacker)!);
      }
    }
  }
  return attacks;
}
const hasCreatureBody = (p: Permanent) => isType(p.obj, 'Creature');

/** I blocchi migliori contro gli attacchi dichiarati contro `me`. */
export function planBlocks(state: GameState, me: PlayerId): Block[] {
  const as = state.attacks.filter((a) => a.defender === me && a.planeswalker === undefined).map((a) => findPerm(state, a.attacker)).filter((p): p is Permanent => !!p).map(unit);
  const onPw = state.attacks.filter((a) => a.defender === me && a.planeswalker !== undefined).map((a) => findPerm(state, a.attacker)).filter((p): p is Permanent => !!p).map(unit);
  const bs = creaturesOf(state, me).filter((p) => !p.tapped).map(unit);
  if (!bs.length || (!as.length && !onPw.length)) return [];
  const can = canMemo(state);
  const n = opponents(state, me).length;
  const { on } = bestBlocks(sideOf(state, me), as, bs, can, n > 1 ? 0.55 : 0.95, true);
  const used = new Set([...on.values()].flat());
  // Chi attacca un planeswalker: si blocca solo se conviene di per sé.
  const rest = bs.filter((b) => !used.has(b));
  if (onPw.length && rest.length) for (const [k, v] of bestBlocks({ life: 12, poison: 0, cmd: () => 0 }, onPw, rest, can, 0.55, true).on) on.set(k, v);
  return [...on].flatMap(([attacker, list]) => list.map((b) => ({ blocker: b.id, attacker })));
}
