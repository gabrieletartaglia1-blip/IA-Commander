import { useCallback, useEffect, useState } from 'react';
import type { CardDbFile } from '@iac/cards';
import { CardIndex } from '@iac/cards';
import type { Deck } from '@iac/deck';

export interface CardData {
  index: CardIndex;
  /** true se stiamo usando il piccolo pool di esempio. */
  sample: boolean;
}

async function fetchDb(file: string, reload: boolean): Promise<CardDbFile | undefined> {
  const res = await fetch(`./${file}`, { cache: reload ? 'no-cache' : 'default' });
  if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return undefined;
  return (await res.json()) as CardDbFile;
}

export function useCardData() {
  const [data, setData] = useState<CardData>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (reload = false) => {
    setLoading(true);
    setError(undefined);
    try {
      const full = await fetchDb('cards.json', reload).catch(() => undefined);
      if (full) setData({ index: new CardIndex(full), sample: false });
      else {
        const sample = await fetchDb('cards.sample.json', reload);
        if (!sample) throw new Error('Nessun database delle carte trovato.');
        setData({ index: new CardIndex(sample), sample: true });
      }
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, error, loading, reload: () => load(true) };
}

const KEY = 'iac.decks.v1';

export function loadDecks(): Deck[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Deck[];
  } catch {
    return [];
  }
}

export function useDecks() {
  const [decks, setDecks] = useState<Deck[]>(loadDecks);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(decks));
  }, [decks]);
  const save = (d: Deck) => setDecks((ds) => (ds.some((x) => x.id === d.id) ? ds.map((x) => (x.id === d.id ? d : x)) : [d, ...ds]));
  const remove = (id: string) => setDecks((ds) => ds.filter((x) => x.id !== id));
  return { decks, save, remove };
}
