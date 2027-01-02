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
  /** Le immagini scelte dal giocatore: valgono in tutti i mazzi e in tutte le partite. */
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
   * Immagine di una pedina: prima con nome, forza/costituzione, colori e parole chiave uguali, poi
   * senza guardare le parole chiave, poi con nome e colori, infine solo con il nome. Si possono dare
   * più nomi, dal migliore: una pedina uguale con il secondo nome vince su una solo simile con il primo.
   * Undefined se il database non ha le pedine.
   */
  tokenImage(name: string | readonly string[], power?: string | number, toughness?: string | number, colors: readonly Color[] = [], keywords: readonly string[] = []): string | undefined {
    const t = this.db.tokens;
    if (!t) return undefined;
    if (!this.tokenByName) {
      this.tokenByName = new Map();
      for (const k of Object.keys(t)) {
        const n = normalizeName(k.split('|')[0]);
        const l = this.tokenByName.get(n) ?? [];
        l.push(k);
        this.tokenByName.set(n, l);
      }
    }
    const names = typeof name === 'string' ? [name] : [...name];
    // Le pedine nate prima che "Phyrexian" diventasse un tipo si chiamano ancora "Wurm", "Germ"…
    for (const n of [...names]) if (/^Phyrexian ./.test(n)) names.push(n.slice(10));
    const groups = names.map((n) => this.tokenByName!.get(normalizeName(n)) ?? []);
    const [, pt, col, kws = ''] = tokenKey('', power, toughness, colors, keywords).split('|');
    /** Quante parole chiave non coincidono. */
    const diff = (k: string) => {
      const a = (k.split('|')[3] ?? '').split(',').filter(Boolean), b = kws.split(',').filter(Boolean);
      return a.filter((x) => !b.includes(x)).length + b.filter((x) => !a.includes(x)).length;
    };
    const closest = (keys: string[]) => keys.reduce<string | undefined>((best, k) => (best === undefined || diff(k) < diff(best) ? k : best), undefined);
    const tests: ((p: string[]) => boolean)[] = [(p) => p[1] === pt && p[2] === col, (p) => p[2] === col, () => true];
    for (const test of tests) {
      for (const g of groups) {
        const key = closest(g.filter((k) => test(k.split('|'))));
        if (key !== undefined) return this.tokenArt(key);
      }
    }
    return undefined;
  }

  /** L'immagine scelta dal giocatore per una pedina. */
  chosenToken(key: string): string | undefined {
    const own = this.art.tokens[key];
    if (own) return own;
    // Scelta fatta quando la chiave non aveva le parole chiave: vale per la pedina di cui è una stampa.
    const old = this.art.tokens[key.split('|').slice(0, 3).join('|')];
    return old && this.db.tokenPrints?.[key]?.some((p) => p.img === old) ? old : undefined;
  }

  /** Immagine di una pedina del database: quella scelta dal giocatore, altrimenti la predefinita. */
  tokenArt(key: string): string | undefined {
    const v = this.chosenToken(key) ?? this.db.tokens?.[key];
    return v ? tokenImageUrl(v) : undefined;
  }

  /** Il database contiene tutte le stampe delle pedine? (quelli di una versione precedente no) */
  get hasTokenPrints(): boolean {
    return !!this.db.tokenPrints;
  }

  /** Il database sa quali pedine crea ogni carta? (quelli di una versione precedente no) */
  get knowsCardTokens(): boolean {
    return (this.db.builderVersion ?? 1) >= 7;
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

  /** Immagine della carta: della stampa scelta nel menù Immagini, altrimenti di quella indicata, altrimenti la predefinita. */
  image(card: Card, printingId?: string, face: 0 | 1 = 0): string | undefined {
    const p = this.printing(card, this.art.cards[card.name]) ?? this.printing(card, printingId);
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
