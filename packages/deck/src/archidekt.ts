/**
 * Lettura dei mazzi pubblici di un profilo Archidekt.
 *
 * Archidekt non ha un'API ufficiale: usiamo quella che usa il loro sito
 * (scelta di Gabriele, 6/12/2026, pur sapendo che i loro termini non la prevedono).
 * Per disturbare il meno possibile: richieste solo su azione dell'utente, una alla volta.
 * Il browser blocca queste richieste (CORS), quindi funziona solo nell'app desktop.
 */
import type { ParsedList } from './text.ts';

const BASE = 'https://archidekt.com/api';
const HEADERS = { 'User-Agent': 'IACommander (deck builder; github.com/gabrieletartaglia1-blip/IA-Commander)', Accept: 'application/json' };
/** Formato "Commander / EDH" nell'API di Archidekt. */
export const ARCHIDEKT_COMMANDER_FORMAT = 3;

export interface ArchidektDeckSummary {
  id: number;
  name: string;
  /** Numero di carte. */
  size: number;
  format: number;
  updatedAt: string;
  url: string;
}

export function archidektDeckUrl(id: number | string): string {
  return `https://archidekt.com/decks/${id}`;
}

/** Ricava l'id da un link come https://archidekt.com/decks/123456/nome, o da un id. */
export function archidektDeckId(s: string): number | undefined {
  const m = /archidekt\.com\/decks\/(\d+)/.exec(s) ?? /^\s*(\d+)\s*$/.exec(s);
  return m ? Number(m[1]) : undefined;
}

/** Ricava il nome utente da un link al profilo (archidekt.com/u/nome) o dal nome stesso. */
export function archidektUsername(s: string): string {
  const m = /archidekt\.com\/u\/([^/?#\s]+)/.exec(s);
  return decodeURIComponent(m ? m[1] : s.trim().replace(/^@/, ''));
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson(url: string, fetchImpl: typeof fetch): Promise<unknown> {
  const res = await fetchImpl(url, { headers: HEADERS });
  if (res.status === 404) throw new Error('Non trovato su Archidekt (il mazzo è privato o non esiste).');
  if (res.status === 429) throw new Error('Archidekt chiede di rallentare: riprova tra qualche minuto.');
  if (!res.ok) throw new Error(`Archidekt non risponde (HTTP ${res.status}).`);
  return res.json();
}

interface RawSummary {
  id: number;
  name: string;
  size?: number;
  deckFormat?: number;
  updatedAt?: string;
  private?: boolean;
}

/** I mazzi pubblici di un utente, dal più recente. Al massimo `maxPages` pagine da 50. */
export async function fetchArchidektDecks(user: string, fetchImpl: typeof fetch = fetch, maxPages = 6): Promise<ArchidektDeckSummary[]> {
  const username = archidektUsername(user);
  if (!username) throw new Error('Scrivi il nome utente di Archidekt.');
  const out: ArchidektDeckSummary[] = [];
  let url: string | null = `${BASE}/decks/v3/?ownerUsername=${encodeURIComponent(username)}&orderBy=-updatedAt&pageSize=50`;
  for (let page = 0; url && page < maxPages; page++) {
    if (page) await pause(500);
    const body = (await getJson(url, fetchImpl)) as { count?: number; next?: string | null; results?: RawSummary[]; message?: string };
    if (body.count === -1) throw new Error(`Su Archidekt non esiste l'utente "${username}".`);
    for (const d of body.results ?? []) {
      if (d.private) continue;
      out.push({ id: d.id, name: d.name, size: d.size ?? 0, format: d.deckFormat ?? 0, updatedAt: d.updatedAt ?? '', url: archidektDeckUrl(d.id) });
    }
    url = body.next ? body.next.replace(/^http:/, 'https:') : null;
  }
  return out;
}

interface RawCategory {
  name: string;
  includedInDeck?: boolean;
  isPremier?: boolean;
}

interface RawDeckCard {
  quantity: number;
  companion?: boolean;
  categories?: string[] | null;
  deletedAt?: string | null;
  card: {
    uid?: string;
    collectorNumber?: string;
    edition?: { editioncode?: string };
    oracleCard: { name: string };
  };
}

export interface RawArchidektDeck {
  id: number;
  name: string;
  deckFormat?: number;
  categories?: RawCategory[];
  cards: RawDeckCard[];
}

export interface ArchidektDeck {
  id: number;
  name: string;
  url: string;
  list: ParsedList;
}

/** Categorie che su Archidekt non fanno parte del mazzo anche se non sono marcate. */
const OUTSIDE_DECK = /^(maybe ?board|maybe|side ?board|considering|wishlist|acquire|companion)$/i;

/**
 * Converte un mazzo Archidekt tenendo solo il main e i comandanti: una carta resta fuori
 * se una sua categoria non conta nel mazzo (Maybeboard, Sideboard…) o se è il compagno.
 * È comandante se ha la categoria "Commander".
 */
export function parseArchidektDeck(raw: RawArchidektDeck): ArchidektDeck {
  const cats = new Map((raw.categories ?? []).map((c) => [c.name, c]));
  const list: ParsedList = { commanders: [], cards: [], printings: {}, errors: [] };
  for (const c of raw.cards) {
    if (c.deletedAt) continue;
    const categories = c.categories ?? [];
    if (c.companion) continue;
    if (categories.some((n) => cats.get(n)?.includedInDeck === false || OUTSIDE_DECK.test(n.trim()))) continue;
    const name = c.card.oracleCard.name;
    const set = c.card.edition?.editioncode;
    if (set) list.printings[name] = { set: set.toLowerCase(), ...(c.card.collectorNumber && { num: c.card.collectorNumber }), ...(c.card.uid && { id: c.card.uid }) };
    const isCommander = categories.some((n) => n === 'Commander' || (cats.get(n)?.isPremier && /command/i.test(n)));
    if (isCommander) {
      list.commanders.push(name);
      continue;
    }
    const e = list.cards.find((x) => x.name === name);
    if (e) e.qty += c.quantity;
    else list.cards.push({ name, qty: c.quantity });
  }
  return { id: raw.id, name: raw.name, url: archidektDeckUrl(raw.id), list };
}

export async function fetchArchidektDeck(id: number, fetchImpl: typeof fetch = fetch): Promise<ArchidektDeck> {
  return parseArchidektDeck((await getJson(`${BASE}/decks/${id}/`, fetchImpl)) as RawArchidektDeck);
}
