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
  /** Illustrazione scelta per carta: nome della carta → Scryfall id della stampa. */
  art?: Record<string, string>;
  /** Da dove è stato importato (es. link al mazzo su Archidekt), per poterlo aggiornare. */
  source?: string;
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
  return touch(d, { cards, art: pruneArt(d.art, d.commanders, cards) });
}

/** Sceglie l'illustrazione (la stampa) di una carta del mazzo; senza id torna a quella predefinita. */
export function setArt(d: Deck, name: string, printingId: string | undefined): Deck {
  const art = { ...d.art };
  if (printingId) art[name] = printingId;
  else delete art[name];
  return touch(d, { art: Object.keys(art).length ? art : undefined });
}

/** Toglie le scelte di carte non più nel mazzo. */
function pruneArt(art: Deck['art'], commanders: string[], cards: DeckEntry[]): Deck['art'] {
  if (!art) return undefined;
  const keep = new Set([...commanders, ...cards.map((e) => e.name)]);
  const out = Object.fromEntries(Object.entries(art).filter(([n]) => keep.has(n)));
  return Object.keys(out).length ? out : undefined;
}

export function removeCard(d: Deck, name: string): Deck {
  return setQty(d, name, 0);
}

export function setCommanders(d: Deck, commanders: string[]): Deck {
  // Una carta che diventa comandante esce dalla lista principale.
  const cards = d.cards.filter((e) => !commanders.includes(e.name));
  const cmd = commanders.slice(0, 2);
  return touch(d, { commanders: cmd, cards, art: pruneArt(d.art, cmd, cards) });
}

export function rename(d: Deck, name: string): Deck {
  return touch(d, { name });
}
