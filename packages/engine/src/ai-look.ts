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
 */
export function lookAhead(state: GameState, me: PlayerId, actions: Action[], budget: number): Tried[] {
  return sandbox(() => {
    const out: Tried[] = [];
    const end = performance.now() + budget;
    for (const action of actions) {
      if (out.length && performance.now() > end) break;
      try {
        const s = cloneState(state);
        // Il tempo per pensare dentro la prova è pochissimo.
        s.aiMs = 8;
        perform(s, me, structuredClone(action));
        const turn = s.turn;
        let done = false;
        for (let i = 0; i < 160 && performance.now() < end + budget; i++) {
          done = s.step === 'gameOver' || s.players[me].lost || (s.turn !== turn && s.active === me && s.step !== 'upkeep' && s.step !== 'draw');
          if (done) break;
          const who = s.waitingFor;
          const a = foresee(s, who, me);
          try { perform(s, who, a); } catch { perform(s, who, s.stack.length ? (s.stack[s.stack.length - 1].controller === who ? { type: 'resolve' } : { type: 'pass' }) : s.step === 'block' ? { type: 'declareBlockers', blocks: [] } : s.step === 'attack' ? { type: 'declareAttackers', attacks: [] } : { type: 'endTurn' }); }
        }
        // Una previsione interrotta a metà non si può confrontare con quelle complete: sembrerebbe migliore, perché mancano gli attacchi degli altri.
        if (done) out.push({ action, value: evaluate(s, me) });
      } catch {
        // Come sopra: non si considera.
      }
    }
    return out;
  });
}

/** Che cosa farebbe `who` durante una previsione. */
function foresee(s: GameState, who: PlayerId, me: PlayerId): Action {
  const top = s.stack[s.stack.length - 1];
  if (top ? top.controller !== who : s.combatWindow || s.stepWin?.open) return { type: 'pass' };
  if (who === me || top || (s.step !== 'main1' && s.step !== 'main2')) return quickDecide(s, who);
  return s.step === 'main1' ? { type: 'goToCombat' } : { type: 'endTurn' };
}

/** "Exile target creature you control, then return it…", "Return target creature to its owner's hand": una pedina così non torna più. */
const GONE = /\bexile (?:up to \w+ |any number of )?(?:other |another )?target [^\n]*?\breturn (?:that|those|it|them|the exiled)\b|\breturn (?:up to \w+ |any number of )?(?:other |another )?target [^.\n]*? to (?:its|their) owners?'s? hands?\b/i;
/** Vero se `t` è una propria pedina e questa carta la farebbe sparire per sempre. */
export function wastesToken(state: GameState, me: PlayerId, e: Effect, source: CardObject | undefined, t: TargetRef): boolean {
  if (t.kind !== 'perm') return false;
  const p = findPerm(state, t.id);
  if (!p || p.controller !== me || !(p.obj.token || p.obj.isToken)) return false;
  return e.kind === 'bounce' || (e.kind === 'c9' && /^flicker/.test(e.id)) || GONE.test(source?.card.oracleText ?? '');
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
    .filter((t) => !(chosen && t.kind === chosen.kind && t.id === chosen.id) && !wastesToken(state, me, e, source, t))
    .map((t) => ({ t, r: rank(t) }))
    .sort((a, b) => b.r - a.r)
    .slice(0, max)
    .map((x) => x.t);
}
