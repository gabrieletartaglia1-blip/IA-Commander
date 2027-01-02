import type { Card, CardDbFile, CardFace, Color, Printing, ScryfallCard, ScryfallFace, TokenPrinting } from './types.ts';
import { CARD_DB_BUILDER_VERSION, COLORS } from './types.ts';

/** Layout che non sono carte da mazzo. */
const NON_DECK_LAYOUTS = new Set([
  'token', 'double_faced_token', 'emblem', 'art_series', 'planar', 'scheme', 'vanguard', 'reversible_card',
]);
/**
 * Tipi di set che non contano come "uscita" di una carta. I set "funny" (Un-set, ecc.) contano:
 * alcune loro carte sono legali in Commander, e lo decide il campo legalities di Scryfall.
 */
const IGNORED_SET_TYPES = new Set(['memorabilia', 'token', 'minigame', 'alchemy']);

export function oracleIdOf(c: ScryfallCard): string | undefined {
  return c.oracle_id ?? c.card_faces?.[0]?.oracle_id;
}

/** Data di oggi in UTC, formato YYYY-MM-DD. */
export function todayUtc(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function sortColors(cs: readonly Color[] | undefined): Color[] {
  return COLORS.filter((c) => cs?.includes(c));
}

/** Una stampa conta come "uscita" se è cartacea, in un set vero e con data non futura. */
export function isReleasedPaperPrinting(c: ScryfallCard, asOf: string): boolean {
  return (
    c.games.includes('paper') &&
    !c.digital &&
    !IGNORED_SET_TYPES.has(c.set_type) &&
    !NON_DECK_LAYOUTS.has(c.layout) &&
    c.released_at <= asOf
  );
}

interface Group {
  first: string;
  best: ScryfallCard;
  printings: { p: Printing; date: string }[];
  /** Id Scryfall delle pedine collegate a una qualsiasi stampa. */
  tokenIds: Set<string>;
}

/** Gli id Scryfall delle pedine che una carta crea (non gli emblemi né le carte segnalino come "Il Monarca"). */
function tokenIdsOf(c: ScryfallCard): string[] {
  return (c.all_parts ?? []).filter((p) => p.component === 'token' && p.id !== c.id).map((p) => p.id);
}

const SCRYFALL_IMAGES = 'https://cards.scryfall.io/normal/';

/** URL standard dell'immagine di una stampa Scryfall (senza il parametro anti-cache, che è facoltativo). */
export function standardImageUrl(id: string, side: 'front' | 'back' = 'front'): string {
  return `${SCRYFALL_IMAGES}${side}/${id[0]}/${id[1]}/${id}.jpg`;
}

function compactImage(url: string | undefined, id: string, side: 'front' | 'back'): true | string | undefined {
  if (!url) return undefined;
  return url.split('?')[0] === standardImageUrl(id, side) ? true : url;
}

/** Parole chiave che distinguono due pedine con lo stesso nome, per esempio i due Wurm 3/3 di Wurmcoil Engine. */
const TOKEN_KEYWORDS = new Set([
  'flying', 'reach', 'trample', 'deathtouch', 'lifelink', 'vigilance', 'haste', 'first strike', 'double strike', 'menace',
  'defender', 'indestructible', 'hexproof', 'shroud', 'shadow', 'fear', 'intimidate', 'infect', 'prowess', 'changeling', 'banding',
]);

/** Le parole chiave scritte nel testo di una pedina (le righe fatte solo di parole chiave). */
export function tokenKeywords(text: string | undefined): string[] {
  const out: string[] = [];
  for (const line of (text ?? '').replace(/\([^)]*\)/g, '').split('\n')) {
    for (const k of line.toLowerCase().split(/[,;]/).map((x) => x.trim())) if (TOKEN_KEYWORDS.has(k)) out.push(k);
  }
  return out;
}

/** Chiave delle immagini delle pedine: nome, forza/costituzione, colori (in ordine WUBRG) e, se ci sono, parole chiave. */
export function tokenKey(name: string, power: string | number | undefined, toughness: string | number | undefined, colors: readonly Color[], keywords: readonly string[] = []): string {
  const kws = [...new Set(keywords)].filter((k) => TOKEN_KEYWORDS.has(k)).sort();
  return `${name}|${power ?? ''}/${toughness ?? ''}|${sortColors(colors).join('')}${kws.length ? `|${kws.join(',')}` : ''}`;
}

/** L'URL di un'immagine di pedina salvata nel database (id della stampa o URL completo). */
export function tokenImageUrl(v: string): string {
  if (/^https?:/.test(v)) return v;
  const [id, back] = v.split('#');
  return standardImageUrl(id, back ? 'back' : 'front');
}

/** Immagine di una stampa: fronte (0) o retro (1). */
export function printingImage(p: Printing, face: 0 | 1 = 0): string | undefined {
  const v = face === 0 ? p.img : p.back;
  if (v === true) return standardImageUrl(p.id, face === 0 ? 'front' : 'back');
  return v;
}

export function toPrinting(c: ScryfallCard): Printing {
  const front = c.image_uris?.normal ?? c.card_faces?.[0]?.image_uris?.normal;
  const back = c.image_uris ? undefined : c.card_faces?.[1]?.image_uris?.normal;
  const p: Printing = { id: c.id, set: c.set, num: c.collector_number ?? '' };
  if (c.lang && c.lang !== 'en') p.lang = c.lang;
  const img = compactImage(front, c.id, 'front');
  if (img) p.img = img;
  const b = compactImage(back, c.id, 'back');
  if (b) p.back = b;
  return p;
}

/** Confronta numeri da collezione in modo naturale ("2" prima di "10"). */
function byNumber(a: string, b: string): number {
  return a.localeCompare(b, 'en', { numeric: true });
}

function betterRepresentative(a: ScryfallCard, b: ScryfallCard): ScryfallCard {
  // Preferisce l'inglese, le stampe non promo e non varianti, poi la più recente.
  const score = (c: ScryfallCard) => (c.lang === 'en' ? 4 : 0) + (c.promo ? 0 : 2) + (c.variation ? 0 : 1);
  const sa = score(a);
  const sb = score(b);
  if (sa !== sb) return sa > sb ? a : b;
  return a.released_at >= b.released_at ? a : b;
}

/**
 * Raggruppa le stampe per carta e tiene solo le carte con almeno una stampa
 * cartacea già uscita alla data `asOf` e legali (o bandite) in Commander.
 */
export class CardDbBuilder {
  private groups = new Map<string, Group>();
  /** Prima data di uscita futura vista: quando arriva, conviene risincronizzare. */
  private nextRelease: string | undefined;
  private sets = new Map<string, string>();
  /** Pedine: chiave → stampe in inglese già uscite. */
  private tokens = new Map<string, { p: TokenPrinting; date: string }[]>();
  /** Id Scryfall di una stampa di pedina → le sue chiavi (due se ha due facce). */
  private tokenKeys = new Map<string, string[]>();
  readonly asOf: string;
  constructor(asOf: string) {
    this.asOf = asOf;
  }

  add(c: ScryfallCard): void {
    if (c.released_at > this.asOf && isReleasedPaperPrinting(c, '9999-12-31')) {
      if (!this.nextRelease || c.released_at < this.nextRelease) this.nextRelease = c.released_at;
    }
    if (c.layout === 'token' || c.layout === 'double_faced_token') {
      this.addToken(c);
      return;
    }
    if (!isReleasedPaperPrinting(c, this.asOf)) return;
    const id = oracleIdOf(c);
    if (!id) return;
    const printing = { p: toPrinting(c), date: c.released_at };
    if (c.set_name) this.sets.set(c.set, c.set_name);
    const g = this.groups.get(id);
    if (!g) {
      this.groups.set(id, { first: c.released_at, best: c, printings: [printing], tokenIds: new Set(tokenIdsOf(c)) });
    } else {
      if (c.released_at < g.first) g.first = c.released_at;
      g.best = betterRepresentative(g.best, c);
      g.printings.push(printing);
      for (const t of tokenIdsOf(c)) g.tokenIds.add(t);
    }
  }

  private addToken(c: ScryfallCard): void {
    if (!c.games.includes('paper') || c.digital || c.released_at > this.asOf || (c.lang && c.lang !== 'en')) return;
    const faces = c.card_faces?.length ? c.card_faces.map((f, i) => ({ f, side: (i === 0 ? 'front' : 'back') as 'front' | 'back' })) : [{ f: c as ScryfallFace, side: 'front' as const }];
    for (const { f, side } of faces) {
      const url = f.image_uris?.normal ?? (side === 'front' ? c.image_uris?.normal : undefined);
      if (!url || !f.name) continue;
      const key = tokenKey(f.name, f.power, f.toughness, f.colors ?? (side === 'front' ? c.colors : undefined) ?? [], tokenKeywords(f.oracle_text));
      const img = url.split('?')[0] === standardImageUrl(c.id, side) ? (side === 'front' ? c.id : `${c.id}#back`) : url;
      this.tokenKeys.set(c.id, [...new Set([...(this.tokenKeys.get(c.id) ?? []), key])]);
      const list = this.tokens.get(key) ?? [];
      this.tokens.set(key, list);
      // Le pedine con le due facce uguali hanno due immagini diverse: contano tutte e due.
      if (!list.some((x) => x.p.img === img)) list.push({ p: { img, set: c.set, num: c.collector_number ?? '' }, date: c.released_at });
      if (c.set_name) this.sets.set(c.set, c.set_name);
    }
  }

  private keysOf(ids: Iterable<string>): string[] {
    return [...new Set([...ids].flatMap((id) => this.tokenKeys.get(id) ?? []))];
  }

  build(meta: { sourceUpdatedAt?: string; now?: Date } = {}): CardDbFile {
    const cards: Card[] = [];
    for (const [id, g] of this.groups) {
      const card = toCard(id, g.best, g.first);
      if (!card) continue;
      g.printings.sort((a, b) => b.date.localeCompare(a.date) || a.p.set.localeCompare(b.p.set) || byNumber(a.p.num, b.p.num));
      card.printings = g.printings.map((x) => x.p);
      // Una stampa sola basta: le altre possono indicare versioni vecchie della stessa pedina ("Wurm" e "Phyrexian Wurm").
      const made = this.keysOf(tokenIdsOf(g.best));
      const tokens = made.length ? made : this.keysOf(g.tokenIds);
      if (tokens.length) card.tokens = tokens;
      cards.push(card);
    }
    cards.sort((a, b) => a.name.localeCompare(b.name));
    const tokens = [...this.tokens].sort(([a], [b]) => a.localeCompare(b)).map(([k, l]) => [k, l.sort((a, b) => b.date.localeCompare(a.date)).map((x) => x.p)] as const);
    return {
      format: 1,
      builderVersion: CARD_DB_BUILDER_VERSION,
      asOf: this.asOf,
      generatedAt: (meta.now ?? new Date()).toISOString(),
      sourceUpdatedAt: meta.sourceUpdatedAt,
      ...(this.nextRelease && { nextRelease: this.nextRelease }),
      sets: Object.fromEntries([...this.sets].sort(([a], [b]) => a.localeCompare(b))),
      ...(tokens.length && {
        tokens: Object.fromEntries(tokens.map(([k, l]) => [k, l[0].img])),
        tokenPrints: Object.fromEntries(tokens),
      }),
      cards,
    };
  }
}

export function toCard(id: string, c: ScryfallCard, firstReleased: string): Card | undefined {
  const leg = c.legalities.commander;
  if (leg !== 'legal' && leg !== 'banned' && leg !== 'restricted') return undefined;
  const faces: CardFace[] | undefined = c.card_faces?.map((f) => ({
    name: f.name,
    manaCost: f.mana_cost ?? '',
    typeLine: f.type_line ?? '',
    oracleText: f.oracle_text ?? '',
    ...(f.power !== undefined && { power: f.power }),
    ...(f.toughness !== undefined && { toughness: f.toughness }),
    ...(f.loyalty !== undefined && { loyalty: f.loyalty }),
    ...(f.defense !== undefined && { defense: f.defense }),
    ...(f.colors && { colors: sortColors(f.colors) }),
    ...(f.image_uris?.normal && { image: f.image_uris.normal }),
  }));
  const front = c.card_faces?.[0];
  const colors = c.colors ?? front?.colors ?? [];
  const card: Card = {
    id,
    name: c.name,
    manaCost: c.mana_cost ?? faces?.map((f) => f.manaCost).filter(Boolean).join(' // ') ?? '',
    cmc: c.cmc ?? 0,
    typeLine: c.type_line ?? faces?.map((f) => f.typeLine).join(' // ') ?? '',
    oracleText: c.oracle_text ?? faces?.map((f) => f.oracleText).join('\n//\n') ?? '',
    colors: sortColors(colors),
    colorIdentity: sortColors(c.color_identity),
    keywords: c.keywords ?? [],
    layout: c.layout,
    legality: leg === 'legal' ? 'legal' : 'banned',
    firstReleased,
  };
  const power = c.power ?? front?.power;
  const toughness = c.toughness ?? front?.toughness;
  const loyalty = c.loyalty ?? front?.loyalty;
  if (power !== undefined) card.power = power;
  if (toughness !== undefined) card.toughness = toughness;
  if (loyalty !== undefined) card.loyalty = loyalty;
  if (faces && faces.length > 1) card.faces = faces;
  const image = c.image_uris?.normal ?? faces?.[0]?.image;
  if (image) card.image = image;
  if (c.edhrec_rank !== undefined) card.edhrecRank = c.edhrec_rank;
  return card;
}

export function buildCardDb(printings: Iterable<ScryfallCard>, asOf: string, now?: Date): CardDbFile {
  const b = new CardDbBuilder(asOf);
  for (const p of printings) b.add(p);
  return b.build({ now });
}
