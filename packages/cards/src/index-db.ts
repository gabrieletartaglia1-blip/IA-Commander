import { printingImage, tokenImageUrl, tokenKey } from './build.ts';
import type { ArtChoices, Card, CardDbFile, Color, Printing } from './types.ts';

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
  /** Le immagini scelte dal giocatore: valgono ovunque non ci sia una scelta del mazzo. */
  art: ArtChoices = { cards: {}, tokens: {} };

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

  private tokenByName?: Map<string, string[]>;

  /**
   * Immagine di una pedina: prima con nome, forza/costituzione e colori uguali, poi con nome e
   * colori, poi solo con il nome. Undefined se il database non ha le pedine.
   */
  tokenImage(name: string, power?: string | number, toughness?: string | number, colors: readonly Color[] = []): string | undefined {
    const t = this.db.tokens;
    if (!t) return undefined;
    const exact = t[tokenKey(name, power, toughness, colors)];
    if (exact) return this.tokenArt(tokenKey(name, power, toughness, colors));
    if (!this.tokenByName) {
      this.tokenByName = new Map();
      for (const k of Object.keys(t)) {
        const n = normalizeName(k.split('|')[0]);
        const l = this.tokenByName.get(n) ?? [];
        l.push(k);
        this.tokenByName.set(n, l);
      }
    }
    const keys = this.tokenByName.get(normalizeName(name));
    if (!keys?.length) return undefined;
    const col = [...colors].sort().join('');
    const sameColor = keys.find((k) => k.split('|')[2].split('').sort().join('') === col);
    return this.tokenArt(sameColor ?? keys[0]);
  }

  /** Immagine di una pedina del database: quella scelta dal giocatore, altrimenti la predefinita. */
  tokenArt(key: string): string | undefined {
    const v = this.art.tokens[key] ?? this.db.tokens?.[key];
    return v ? tokenImageUrl(v) : undefined;
  }

  /** Il database contiene tutte le stampe delle pedine? (quelli di una versione precedente no) */
  get hasTokenPrints(): boolean {
    return !!this.db.tokenPrints;
  }

  get size(): number {
    return this.db.cards.length;
  }

  get(name: string): Card | undefined {
    return this.byName.get(normalizeName(name));
  }

  /** Il database contiene le stampe? (i database vecchi no) */
  get hasPrintings(): boolean {
    return !!this.db.sets;
  }

  setName(code: string): string {
    return this.db.sets?.[code] ?? code.toUpperCase();
  }

  printing(card: Card, printingId: string | undefined): Printing | undefined {
    return printingId ? card.printings?.find((p) => p.id === printingId) : undefined;
  }

  /** Cerca una stampa per set e numero da collezione (come in "1 Sol Ring (CMM) 464"). */
  findPrinting(card: Card, set: string, num?: string): Printing | undefined {
    const s = set.toLowerCase();
    const inSet = card.printings?.filter((p) => p.set === s) ?? [];
    return (num && inSet.find((p) => p.num.toLowerCase() === num.toLowerCase())) || inSet[0];
  }

  /** Immagine della carta: della stampa indicata, altrimenti di quella scelta per tutte le partite, altrimenti la predefinita. */
  image(card: Card, printingId?: string, face: 0 | 1 = 0): string | undefined {
    const p = this.printing(card, printingId) ?? this.printing(card, this.art.cards[card.name]);
    if (p) return printingImage(p, face) ?? (face === 0 ? card.image : undefined);
    if (face === 1) return card.faces?.[1]?.image;
    return card.image;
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
