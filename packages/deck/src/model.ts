export interface DeckEntry {
  name: string;
  qty: number;
}

export interface Deck {
  id: string;
  name: string;
  /** Uno o due comandanti (nomi delle carte). */
  commanders: string[];
  /** Le altre 99 (o 98) carte. */
  cards: DeckEntry[];
  createdAt: string;
  updatedAt: string;
}

export function newDeck(name: string, id: string = crypto.randomUUID(), now = new Date()): Deck {
  const t = now.toISOString();
  return { id, name, commanders: [], cards: [], createdAt: t, updatedAt: t };
}

export function deckSize(d: Deck): number {
  return d.commanders.length + d.cards.reduce((s, e) => s + e.qty, 0);
}

function touch(d: Deck, patch: Partial<Deck>): Deck {
  return { ...d, ...patch, updatedAt: new Date().toISOString() };
}

export function addCard(d: Deck, name: string, qty = 1): Deck {
  const existing = d.cards.find((e) => e.name === name);
  const cards = existing
    ? d.cards.map((e) => (e.name === name ? { ...e, qty: e.qty + qty } : e))
    : [...d.cards, { name, qty }];
  return touch(d, { cards });
}

export function setQty(d: Deck, name: string, qty: number): Deck {
  const cards = qty <= 0 ? d.cards.filter((e) => e.name !== name) : d.cards.map((e) => (e.name === name ? { ...e, qty } : e));
  return touch(d, { cards });
}

export function removeCard(d: Deck, name: string): Deck {
  return setQty(d, name, 0);
}

export function setCommanders(d: Deck, commanders: string[]): Deck {
  // Una carta che diventa comandante esce dalla lista principale.
  const cards = d.cards.filter((e) => !commanders.includes(e.name));
  return touch(d, { commanders: commanders.slice(0, 2), cards });
}

export function rename(d: Deck, name: string): Deck {
  return touch(d, { name });
}
