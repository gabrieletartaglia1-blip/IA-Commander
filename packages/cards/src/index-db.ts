import type { Card, CardDbFile, Color } from './types.ts';

/** Normalizza un nome per la ricerca: minuscole, senza accenti né punteggiatura. */
export function normalizeName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 /]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SearchQuery {
  text?: string;
  /** Solo carte con identità di colore dentro questi colori. */
  withinIdentity?: Color[];
  type?: string;
  maxCmc?: number;
  limit?: number;
}

/** Indice in memoria delle carte, con ricerca per nome. */
export class CardIndex {
  readonly byName = new Map<string, Card>();
  readonly byId = new Map<string, Card>();
  private readonly searchKeys: { key: string; card: Card }[] = [];

  readonly db: CardDbFile;

  constructor(db: CardDbFile) {
    this.db = db;
    for (const c of db.cards) {
      this.byId.set(c.id, c);
      this.byName.set(normalizeName(c.name), c);
      // Le carte a due facce si trovano anche con il nome della faccia frontale.
      if (c.faces) for (const f of c.faces) {
        const k = normalizeName(f.name);
        if (!this.byName.has(k)) this.byName.set(k, c);
      }
      this.searchKeys.push({ key: normalizeName(c.name), card: c });
    }
  }

  get size(): number {
    return this.db.cards.length;
  }

  get(name: string): Card | undefined {
    return this.byName.get(normalizeName(name));
  }

  search(q: SearchQuery, accept: (c: Card) => boolean = () => true): Card[] {
    const words = q.text ? normalizeName(q.text).split(' ').filter(Boolean) : [];
    const type = q.type?.toLowerCase();
    const limit = q.limit ?? 60;
    const scored: { card: Card; score: number }[] = [];
    for (const { key, card } of this.searchKeys) {
      if (words.length) {
        const text = card.oracleText.toLowerCase();
        let nameHits = 0;
        let ok = true;
        for (const w of words) {
          if (key.includes(w)) nameHits++;
          else if (!text.includes(w)) { ok = false; break; }
        }
        if (!ok) continue;
        const score = (key.startsWith(words.join(' ')) ? 1000 : 0) + nameHits * 100 - (card.edhrecRank ?? 50000) / 1000;
        if (!this.passes(card, q, type) || !accept(card)) continue;
        scored.push({ card, score });
      } else {
        if (!this.passes(card, q, type) || !accept(card)) continue;
        scored.push({ card, score: -(card.edhrecRank ?? 50000) });
      }
    }
    scored.sort((a, b) => b.score - a.score || a.card.name.localeCompare(b.card.name));
    return scored.slice(0, limit).map((s) => s.card);
  }

  private passes(card: Card, q: SearchQuery, type: string | undefined): boolean {
    if (type && !card.typeLine.toLowerCase().includes(type)) return false;
    if (q.maxCmc !== undefined && card.cmc > q.maxCmc) return false;
    if (q.withinIdentity && !card.colorIdentity.every((c) => q.withinIdentity!.includes(c))) return false;
    return true;
  }
}
