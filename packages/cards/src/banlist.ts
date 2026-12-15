/**
 * Ban list di Commander sempre aggiornata.
 *
 * Il database completo si rigenera solo quando esce un set o ogni 14 giorni, ma la ban list
 * può cambiare in qualsiasi momento. Per questo, una volta al giorno, chiediamo a Scryfall solo
 * l'elenco delle carte bandite in Commander (una o due pagine di ricerca, pochi KB) e
 * aggiorniamo il campo `legality` delle carte già presenti.
 */
import type { CardDbFile } from './types.ts';

export const BAN_LIST_URL = 'https://api.scryfall.com/cards/search?q=banned%3Acommander&unique=cards&order=name';

/** Sotto questa soglia la risposta è sospetta (la ban list ha sempre decine di carte): non la applichiamo. */
export const MIN_PLAUSIBLE_BANS = 20;

const HEADERS = {
  'User-Agent': 'IACommander/0.3 (deck builder; github.com/gabrieletartaglia1-blip/IA-Commander)',
  Accept: 'application/json',
};

interface SearchPage {
  object: string;
  data?: { name: string; legalities?: Record<string, string> }[];
  has_more?: boolean;
  next_page?: string;
  details?: string;
}

/** Scarica da Scryfall i nomi delle carte bandite in Commander. */
export async function fetchCommanderBanList(fetchImpl: typeof fetch = fetch): Promise<string[]> {
  const names: string[] = [];
  let url: string | undefined = BAN_LIST_URL;
  for (let page = 0; url && page < 10; page++) {
    if (page > 0) await new Promise((r) => setTimeout(r, 120)); // Scryfall chiede 50-100 ms tra le richieste.
    const res = await fetchImpl(url, { headers: HEADERS });
    if (!res.ok) throw new Error(`Scryfall ha risposto ${res.status} alla ricerca della ban list`);
    const body = (await res.json()) as SearchPage;
    if (body.object !== 'list' || !body.data) throw new Error(`Risposta inattesa da Scryfall: ${body.details ?? body.object}`);
    for (const c of body.data) if (!c.legalities || c.legalities.commander === 'banned') names.push(c.name);
    url = body.has_more ? body.next_page : undefined;
  }
  if (names.length < MIN_PLAUSIBLE_BANS) throw new Error(`Ban list sospetta: solo ${names.length} carte`);
  return names;
}

export interface BanListChanges {
  /** Carte che ora sono bandite. */
  banned: string[];
  /** Carte che non sono più bandite. */
  unbanned: string[];
}

/**
 * Applica la ban list al database. Restituisce un nuovo database (le carte cambiate sono copie)
 * con `banListCheckedAt` = `checkedAt`, e l'elenco dei cambiamenti.
 */
export function applyBanList(db: CardDbFile, bannedNames: Iterable<string>, checkedAt: string): { db: CardDbFile; changes: BanListChanges } {
  const bannedSet = new Set(bannedNames);
  const changes: BanListChanges = { banned: [], unbanned: [] };
  const cards = db.cards.map((c) => {
    const isBanned = bannedSet.has(c.name);
    if (isBanned && c.legality !== 'banned') {
      changes.banned.push(c.name);
      return { ...c, legality: 'banned' as const };
    }
    if (!isBanned && c.legality === 'banned') {
      changes.unbanned.push(c.name);
      return { ...c, legality: 'legal' as const };
    }
    return c;
  });
  return { db: { ...db, cards, banListCheckedAt: checkedAt }, changes };
}

/** Va ricontrollata la ban list? Una volta al giorno (`today` = YYYY-MM-DD). */
export function needsBanListCheck(db: Pick<CardDbFile, 'asOf' | 'banListCheckedAt'>, today: string): boolean {
  return (db.banListCheckedAt ?? db.asOf).slice(0, 10) < today;
}
