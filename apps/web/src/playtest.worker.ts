/** Gioca le partite di "Prova contro l'IA" fuori dall'interfaccia, una per messaggio. */
import type { Card } from '@iac/cards';
import { playtestGame, type PlayerSetup, type PlaytestGame, type PlaytestOptions } from '@iac/engine';

export interface PlaytestJob { setups: PlayerSetup[]; seed: number; options?: PlaytestOptions }

/** Le carte già viste: riusando lo stesso oggetto il motore non ne rilegge il testo a ogni partita. */
const known = new Map<string, Card>();
const same = (c: Card) => known.get(c.id) ?? (known.set(c.id, c), c);

const scope = self as unknown as { onmessage: (e: MessageEvent<PlaytestJob>) => void; postMessage: (r: PlaytestGame) => void };
scope.onmessage = (e) => {
  const { setups, seed, options } = e.data;
  scope.postMessage(playtestGame(setups.map((s) => ({ ...s, commanders: s.commanders.map(same), cards: s.cards.map(same) })), seed, options));
};
