/**
 * L'IA prova le mosse prima di farle: per ogni mossa possibile gioca una copia della partita, risolve la pila
 * e confronta com'è la situazione dopo. Così capisce anche le carte di cui non conosce gli effetti a memoria.
 *
 * Non bara: nella copia i grimori sono rimescolati e degli avversari conta solo quante carte hanno in mano.
 */
import { effectNeedsTarget } from './abilities.ts';
import { quickDecide } from './ai.ts';
import { planAttacks } from './ai-combat.ts';
import { boardValue, evaluate } from './ai-value.ts';
import { findPerm, legalTargets, perform, sandbox } from './game.ts';
import { cloneState } from './sim.ts';
import type { Effect } from './abilities.ts';
import type { Action, CardObject, GameState, PlayerId, TargetRef } from './types.ts';

/** Tempo massimo per una decisione: poi si sceglie fra le mosse già provate. */
const BUDGET_MS = 300;
/** Lo stesso a Difficile. */
export const HARD_MS = 900;
const budgetOf = (state: GameState, me: PlayerId) => state.aiMs ?? (state.players[me].level === 'difficile' ? HARD_MS : BUDGET_MS);
/** Azioni per svuotare la pila in una prova. */
const DEPTH = 40;

export interface Tried {
  action: Action;
  /** Quanto vale la situazione dopo la mossa; undefined = la mossa non è riuscita. */
  value: number;
}

/** Risolve la pila (e il combattimento in corso) nella copia: nessuno risponde, perché l'IA non sa che cosa hanno in mano gli altri. */
function finish(s: GameState, end: number): void {
  const fight = s.step === 'block';
  for (let i = 0; i < DEPTH && s.step !== 'gameOver' && performance.now() < end; i++) {
    const top = s.stack[s.stack.length - 1];
    if (!top && !(fight && s.step === 'block')) return;
    const who = s.waitingFor;
    if (top ? top.controller !== who : s.combatWindow) perform(s, who, { type: 'pass' });
    else {
      try { perform(s, who, quickDecide(s, who)); } catch { perform(s, who, top ? { type: 'resolve' } : { type: 'declareBlockers', blocks: [] }); }
    }
  }
}

/** Il valore di una situazione; prima di attaccare conta anche l'attacco che si potrà fare. */
function worth(s: GameState, me: PlayerId): number {
  let v = evaluate(s, me);
  if (s.step === 'main1' && s.active === me && !s.players[me].lost) v += planAttacks(s, me, Math.min(25, s.aiMs ?? 25)).gain * 0.8;
  return v;
}

/** Il valore di non fare niente, per confronto. */
export function idleValue(state: GameState, me: PlayerId): number {
  return sandbox(() => worth(cloneState(state), me));
}

/** Prova le mosse, in ordine, finché c'è tempo. */
export function tryActions(state: GameState, me: PlayerId, actions: Action[], hide = true, budget = budgetOf(state, me)): Tried[] {
  return sandbox(() => {
    const out: Tried[] = [];
    const end = performance.now() + budget;
    for (const action of actions) {
      if (out.length && performance.now() > end) break;
      try {
        const s = cloneState(state, hide);
        perform(s, me, structuredClone(action));
        finish(s, end + budget);
        out.push({ action, value: worth(s, me) });
      } catch {
        // Mossa illegale o che il motore non completa: non si considera.
      }
    }
    return out;
  });
}

/**
 * Gioca la mossa in una copia e poi manda avanti la partita fino al prossimo turno di `me`.
 * Il resto del proprio turno si gioca a regole; degli avversari si prevedono solo gli attacchi e i blocchi con quello
 * che hanno già sul campo, perché le loro mani non si conoscono (nella copia non lanciano niente).
 * `rounds`: quante volte rifarlo con pescate diverse; il valore è la media, così conta meno la fortuna.
 */
export function lookAhead(state: GameState, me: PlayerId, actions: Action[], budget: number, rounds = 1): Tried[] {
  return sandbox(() => {
    const end = performance.now() + budget;
    let left = actions.map((action) => ({ action, sum: 0, n: 0 }));
    for (let round = 0; round < rounds; round++) {
      if (round && (left.length < 2 || performance.now() > end)) break;
      const got: { t: (typeof left)[number]; v: number }[] = [];
      let late = false;
      for (const t of left) {
        if (got.length && performance.now() > end) { late = true; break; }
        const v = foreseen(state, me, t.action, round, end + budget);
        if (v !== undefined) got.push({ t, v });
      }
      // Un giro a metà darebbe ad alcune mosse una prova in più delle altre: non si conta (il primo sì, è tutto quello che c'è).
      if (round && late) break;
      for (const { t, v } of got) { t.sum += v; t.n++; }
      left = left.filter((t) => t.n > round);
      // Con altre pescate si riprovano solo le mosse migliori, e sempre la prima, che è quella di riferimento.
      if (round + 1 < rounds) {
        const best = new Set([...left].sort((p, q) => q.sum - p.sum).slice(0, Math.max(2, Math.ceil(left.length / 2))));
        const next = left.filter((t) => best.has(t) || t.action === actions[0]);
        if (performance.now() <= end) left = next;
      }
    }
    return left.map((t) => ({ action: t.action, value: t.sum / t.n }));
  });
}

/** Quanto vale la partita all'inizio del prossimo turno di `me` dopo la mossa; undefined = illegale o interrotta a metà. */
function foreseen(state: GameState, me: PlayerId, action: Action, salt: number, until: number): number | undefined {
  try {
    const s = cloneState(state, true, salt);
    // Il tempo per pensare dentro la prova è pochissimo.
    s.aiMs = 8;
    perform(s, me, structuredClone(action));
    const turn = s.turn;
    for (let i = 0; i < 160 && performance.now() < until; i++) {
      // Una previsione interrotta a metà non si può confrontare con quelle complete: sembrerebbe migliore, perché mancano gli attacchi degli altri.
      if (s.step === 'gameOver' || s.players[me].lost || (s.turn !== turn && s.active === me && s.step !== 'upkeep')) return evaluate(s, me);
      const who = s.waitingFor;
      const a = foresee(s, who, me);
      try { perform(s, who, a); } catch { perform(s, who, s.stack.length ? (s.stack[s.stack.length - 1].controller === who ? { type: 'resolve' } : { type: 'pass' }) : s.step === 'block' ? { type: 'declareBlockers', blocks: [] } : s.step === 'attack' ? { type: 'declareAttackers', attacks: [] } : s.combatWindow || s.stepWin?.open ? { type: 'pass' } : { type: 'endTurn' }); }
    }
  } catch {
    // Mossa illegale o che il motore non completa: non si considera.
  }
  return undefined;
}

/** Che cosa farebbe `who` durante una previsione. */
function foresee(s: GameState, who: PlayerId, me: PlayerId): Action {
  const top = s.stack[s.stack.length - 1];
  if (top ? top.controller !== who : s.combatWindow || s.stepWin?.open) return { type: 'pass' };
  if (who === me || top || (s.step !== 'main1' && s.step !== 'main2')) return quickDecide(s, who);
  return s.step === 'main1' ? { type: 'goToCombat' } : { type: 'endTurn' };
}

/** Altri bersagli possibili per una magia o abilità con un solo bersaglio (il primo è quello scelto a regole). */
export function otherTargets(state: GameState, me: PlayerId, e: Effect, source: CardObject | undefined, chosen: TargetRef | undefined, max = 3): TargetRef[] {
  if (!effectNeedsTarget(e)) return [];
  const rank = (t: TargetRef) => {
    if (t.kind === 'player') return t.id === me ? 3 : 6;
    if (t.kind === 'stack') return 5;
    const p = findPerm(state, t.id);
    return p ? boardValue(p) : 0;
  };
  return legalTargets(state, me, e, source)
    .filter((t) => !(chosen && t.kind === chosen.kind && t.id === chosen.id))
    .map((t) => ({ t, r: rank(t) }))
    .sort((a, b) => b.r - a.r)
    .slice(0, max)
    .map((x) => x.t);
}
