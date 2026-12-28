import { useEffect, useState } from 'react';
import type { ComboDeckList, Deck, DeckCombo } from '@iac/deck';
import { desktop } from './data.ts';

export type ComboState =
  | { state: 'loading' }
  | { state: 'ready'; combos: DeckCombo[] }
  | { state: 'error'; message: string; retry: () => void }
  /** Nel browser Commander Spellbook non si può chiamare. */
  | { state: 'unavailable' };

/** Le risposte già avute, finché l'app resta aperta: riaprire l'analisi non rifà la richiesta. */
const known = new Map<string, DeckCombo[]>();

/** Le combo del mazzo secondo Commander Spellbook. Aspetta che la lista stia ferma un attimo prima di chiederle. */
export function useDeckCombos(deck: Deck): ComboState {
  const list: ComboDeckList = { commanders: deck.commanders, cards: deck.cards.map(({ name, qty }) => ({ name, qty })).sort((a, b) => (a.name < b.name ? -1 : 1)) };
  const key = JSON.stringify(list);
  const [result, setResult] = useState<{ key: string; error: string }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!desktop?.deckCombos || known.has(key)) return;
    let stale = false;
    setResult(undefined);
    const timer = setTimeout(() => {
      desktop!.deckCombos!(JSON.parse(key) as ComboDeckList).then(
        (combos) => { known.set(key, combos); if (!stale) setResult({ key, error: '' }); },
        (e: unknown) => { if (!stale) setResult({ key, error: String(e instanceof Error ? e.message : e).replace(/^Error invoking remote method '[^']+': (?:Error: )?/, '') }); },
      );
    }, 800);
    return () => { stale = true; clearTimeout(timer); };
  }, [key, attempt]);
  if (!desktop?.deckCombos) return { state: 'unavailable' };
  const combos = known.get(key);
  if (combos) return { state: 'ready', combos };
  if (result?.key === key && result.error) return { state: 'error', message: result.error, retry: () => setAttempt((n) => n + 1) };
  return { state: 'loading' };
}
