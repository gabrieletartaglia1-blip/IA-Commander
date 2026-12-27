/** "Tieni mana": segnare le carte in mano e accorgersi se una mossa toglie il mana per lanciarle. */
import { perform, sandbox } from './game.ts';
import { costValue, keptCards, planPayment, printedCost } from './mana.ts';
import { cloneState } from './sim.ts';
import type { Action, CardObject, GameState, PlayerId } from './types.ts';

/** Si può segnare questa carta? (Serve un costo di mana.) */
export const canKeepMana = (o: CardObject): boolean => costValue(printedCost(o)) > 0;

/** Segna o toglie il segno. */
export function toggleKeepMana(state: GameState, player: PlayerId, card: number): void {
  const ids = state.keepMana?.[player] ?? [];
  state.keepMana = { ...state.keepMana, [player]: ids.includes(card) ? ids.filter((x) => x !== card) : [...ids, card] };
}

const payable = (state: GameState, player: PlayerId, o: CardObject) => !!planPayment(state, player, printedCost(o), undefined, { forObj: o });

/** Le azioni che spendono mana. Rispondere sì a "paghi?" conta, gli altri modi di risolvere no. */
function spends(a: Action): boolean {
  if (a.type === 'resolve') return !!a.pay || !!a.pick?.includes('yes');
  return !['playLand', 'mulligan', 'keep', 'goToCombat', 'declareAttackers', 'declareBlockers', 'endTurn', 'discard', 'pass'].includes(a.type);
}

/** Le carte segnate che adesso si possono pagare e dopo questa mossa no (provata su una copia della partita). */
export function keepManaLost(state: GameState, player: PlayerId, action: Action): CardObject[] {
  if (!spends(action)) return [];
  const before = keptCards(state, player).filter((o) => !('card' in action && action.card === o.id) && payable(state, player, o));
  if (!before.length) return [];
  return sandbox(() => {
    try {
      const s = cloneState(state);
      s.keepMana = { [player]: before.map((o) => o.id) };
      perform(s, player, structuredClone(action));
      return before.filter((o) => {
        const now = s.players[player].hand.find((x) => x.id === o.id);
        return !!now && !payable(s, player, now);
      });
    } catch {
      // Mossa che il motore rifiuta: lo dirà quella vera.
      return [];
    }
  });
}
