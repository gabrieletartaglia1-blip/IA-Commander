/**
 * Previsione del combattimento: si gioca su una copia la dichiarazione che il giocatore sta preparando, con le regole
 * vere del motore, e si guarda come va a finire se nessuno risponde. La copia non dice nulla delle carte nascoste.
 */
import { quickDecide } from './ai.ts';
import { findPerm, isCreature, isType, perform, sandbox } from './game.ts';
import { log28 } from './mechanics/turn-log.ts';
import { cloneState } from './sim.ts';
import type { Action, Attack, Block, GameState, Permanent, PlayerId } from './types.ts';

/** Tempo massimo di una previsione: oltre, meglio non dire niente che dire una cosa a metà. */
const BUDGET_MS = 1000;
const MAX_ACTIONS = 200;

export interface PlayerForecast {
  player: PlayerId;
  /** Danno da combattimento subito (anche se la vita non cala: infettare, legame vitale…). */
  damage: number;
  life: { from: number; to: number };
  poison: { from: number; to: number };
  /** Il danno più alto subito da un solo comandante, se questo combattimento lo aumenta. */
  commander?: { id: number; from: number; to: number };
  /** Esce dal gioco. */
  out: boolean;
}

export interface CombatForecast {
  /** Creature e planeswalker (id) che lasciano il campo, di tutti. */
  dies: number[];
  /** I giocatori a cui succede qualcosa. */
  players: PlayerForecast[];
}

/** Gli attacchi che sta per dichiarare il giocatore di turno, o i blocchi di chi si difende. */
export type CombatPlan = { attacks: Attack[] } | { blocks: Block[] };

/** Svolge il combattimento: chi deve ancora bloccare non blocca, chi può rispondere passa. */
function playOut(s: GameState, end: number): boolean {
  for (let i = 0; i < MAX_ACTIONS; i++) {
    const top = s.stack[s.stack.length - 1];
    if (s.step === 'gameOver' || (!top && s.step !== 'block')) return true;
    if (performance.now() > end) return false;
    const who = s.waitingFor;
    if (top ? top.controller !== who : s.combatWindow) perform(s, who, { type: 'pass' });
    else if (!top) perform(s, who, { type: 'declareBlockers', blocks: [] });
    else {
      let a: Action = { type: 'resolve' };
      try { a = quickDecide(s, who); } catch { /* si risolve senza scelte */ }
      try { perform(s, who, a); } catch { perform(s, who, { type: 'resolve' }); }
    }
  }
  return false;
}

/** Come va a finire il combattimento con questa dichiarazione; undefined se non è valida o non si riesce a prevederlo. */
export function forecastCombat(state: GameState, me: PlayerId, plan: CombatPlan): CombatForecast | undefined {
  if (state.waitingFor !== me || state.stack.length || state.combatWindow || state.step !== ('blocks' in plan ? 'block' : 'attack')) return undefined;
  return sandbox(() => {
    try {
      const end = performance.now() + BUDGET_MS;
      const s = cloneState(state);
      if ('blocks' in plan) {
        // Conta solo chi attacca me: come bloccheranno gli altri non si sa.
        const mine = new Set(s.attacks.filter((a) => a.defender === me).map((a) => a.attacker));
        s.attacks = s.attacks.filter((a) => mine.has(a.attacker));
        s.blocks = s.blocks.filter((b) => mine.has(b.attacker));
        s.pendingBlockers = [me];
      }
      const seen = log28(s).ev.length;
      const turn = s.turn;
      perform(s, me, 'blocks' in plan ? { type: 'declareBlockers', blocks: plan.blocks.map((b) => ({ ...b })) } : { type: 'declareAttackers', attacks: plan.attacks.map((a) => ({ ...a })) });
      if (!playOut(s, end)) return undefined;
      const l = log28(s);
      const hits = (s.turn === turn ? l.ev : l.prev).slice(seen).filter((e) => e.e === 'dmg' && e.f === 'combat' && e.to === undefined);
      const gone = (p: PlayerId) => s.players[p].lost && !state.players[p].lost;
      // Chi perde porta via tutti i suoi permanenti: non sono morti in combattimento.
      const died = (x: Permanent) => (isCreature(x.obj) || isType(x.obj, 'Planeswalker')) && !gone(x.controller) && !gone(x.obj.owner)
        && !findPerm(s, x.obj.id) && !s.phased?.some((y) => y.obj.id === x.obj.id) && !s.players[x.obj.owner].hand.some((o) => o.id === x.obj.id);
      const players = state.players.filter((p) => !p.lost).map((p): PlayerForecast => {
        const q = s.players[p.id];
        const cmd = Object.entries(q.commanderDamage).map(([id, to]) => ({ id: Number(id), from: p.commanderDamage[Number(id)] ?? 0, to })).filter((c) => c.to > c.from).sort((a, b) => b.to - a.to)[0];
        return {
          player: p.id,
          damage: hits.filter((e) => e.q === p.id).reduce((n, e) => n + (e.n ?? 0), 0),
          life: { from: p.life, to: q.life },
          poison: { from: p.poison, to: q.poison },
          ...(cmd && { commander: cmd }),
          out: gone(p.id),
        };
      });
      return {
        dies: state.battlefield.filter(died).map((x) => x.obj.id),
        players: players.filter((p) => p.damage || p.out || p.commander || p.life.from !== p.life.to || p.poison.from !== p.poison.to),
      };
    } catch {
      return undefined;
    }
  });
}
