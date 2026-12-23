/** Ondata 30: gli agganci di game.ts per gli inneschi su sé stesse (carte che tornano in mano, permessi di giocare con una condizione). */
import { vita32 } from './registry.ts';
import { cmcOf, findPerm, lifeLost, log, st11 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';

/** "Exile … from their hand until ~ leaves the battlefield": quando esce, le carte tornano dov'erano. */
export function backCards30(state: GameState, perm: Permanent): void {
  for (const b of (perm.x11?.back30 ?? []) as { id: number; to: 'hand' | 'graveyard' }[]) for (const q of state.players) {
    const o = q.exile.find((c) => c.id === b.id);
    if (!o || q.lost) continue;
    q.exile.splice(q.exile.indexOf(o), 1);
    q[b.to].push(o);
    log(state, `${o.card.name} torna ${b.to === 'hand' ? 'in mano' : 'nel cimitero'} a ${q.name}.`, q.id);
  }
}
/** Permesso di giocare una carta esiliata: "one of those cards" (nessun'altra è già stata giocata), "for as long as you control ~". */
export function playable30(state: GameState, x0: object): boolean {
  const x = x0 as { one30?: number[]; ctl30?: [number, number]; life30?: boolean; obj?: number; player?: number };
  if ((x0 as { mio31?: boolean }).mio31 && state.active !== x.player) return false;
  const lv = (x0 as { liv31?: number }).liv31;
  if (lv && (findPerm(state, x.ctl30?.[0] ?? -1)?.obj.level ?? 1) < lv) return false;
  if ((x0 as { altra31?: boolean }).altra31 && !(state.castsThisTurn?.[x.player!])) return false;
  if (x.one30 && !x.one30.every((id) => state.players.some((q) => q.exile.some((o) => o.id === id)))) return false;
  // Pagando punti vita invece del mana: bisogna averne abbastanza.
  if (x.life30) { const o = state.players.flatMap((q) => q.exile).find((c) => c.id === x.obj); if (o && state.players[x.player!].life < cmcOf(o)) return false; }
  return !x.ctl30 || findPerm(state, x.ctl30[0])?.controller === x.ctl30[1];
}
/** Una magia lanciata dall'esilio "pagando punti vita pari al suo valore di mana". Si chiama prima che lasci l'esilio. */
export function lifeCast30(state: GameState, player: PlayerId, o: CardObject): void {
  if (!(state.impulse10 ?? []).some((x) => x.obj === o.id && x.player === player && (x as { life30?: boolean }).life30)) return;
  const n = cmcOf(o);
  state.players[player].life -= n; vita32(state, player, n);
  if (n) lifeLost(state, player);
  log(state, `${state.players[player].name} paga ${n} punti vita per ${o.card.name}.`, player);
}
/** "That player skips their next combat phase": vero se la fase va saltata adesso. */
export function skipCombat30(state: GameState, player: PlayerId): boolean {
  const s = (st11(state).noCombat30 ?? {}) as Record<number, number>;
  if (!s[player]) return false;
  s[player]--;
  log(state, `${state.players[player].name} salta la fase di combattimento.`, player);
  return true;
}
