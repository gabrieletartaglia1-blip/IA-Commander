/** Colori di Magic: W bianco, U blu, B nero, R rosso, G verde. */
export type Color = 'W' | 'U' | 'B' | 'R' | 'G';
export const COLORS: readonly Color[] = ['W', 'U', 'B', 'R', 'G'];

export type CommanderLegality = 'legal' | 'banned';

export interface CardFace {
  name: string;
  manaCost: string;
  typeLine: string;
  oracleText: string;
  power?: string;
  toughness?: string;
  loyalty?: string;
  /** Difesa (Battaglie). */
  defense?: string;
  /** Colori della faccia (per il retro delle carte che si trasformano). */
  colors?: Color[];
  image?: string;
}

/**
 * Una stampa (edizione) di una carta, per scegliere l'illustrazione.
 * Le immagini: assenti se Scryfall non ne ha; `true` se l'URL è quello standard
 * ricavabile dall'id (vedi printingImage); altrimenti l'URL completo.
 */
export interface Printing {
  /** Scryfall id della stampa. */
  id: string;
  /** Codice del set, minuscolo (es. "cmm"). */
  set: string;
  /** Numero da collezione. */
  num: string;
  /** Lingua, solo se non è l'inglese. */
  lang?: string;
  img?: true | string;
  /** Retro, per le carte a due facce. */
  back?: true | string;
}

/** Una stampa di una pedina. */
export interface TokenPrinting {
  /** Id Scryfall della stampa ("id#back" per il retro) o l'URL completo dell'immagine: come i valori di `CardDbFile.tokens`. */
  img: string;
  set: string;
  num: string;
}

/** Immagini scelte dal giocatore al posto di quelle predefinite, per tutte le partite. */
export interface ArtChoices {
  /** Nome della carta → id della stampa. */
  cards: Record<string, string>;
  /** Chiave della pedina (vedi `CardDbFile.tokens`) → immagine (`TokenPrinting.img`). */
  tokens: Record<string, string>;
}

/** Una carta "oracle": una voce per ogni carta distinta, indipendente dalle ristampe. */
export interface Card {
  /** Scryfall oracle_id */
  id: string;
  name: string;
  manaCost: string;
  cmc: number;
  typeLine: string;
  oracleText: string;
  colors: Color[];
  colorIdentity: Color[];
  power?: string;
  toughness?: string;
  loyalty?: string;
  keywords: string[];
  layout: string;
  faces?: CardFace[];
  legality: CommanderLegality;
  /** Data (YYYY-MM-DD) della prima uscita in un set cartaceo. */
  firstReleased: string;
  /** Immagine (CDN Scryfall) della stampa più recente già uscita. */
  image?: string;
  edhrecRank?: number;
  /** Tutte le stampe già uscite, dalla più recente. */
  printings?: Printing[];
  /** Le pedine che la carta può creare (chiavi di `CardDbFile.tokens`), secondo Scryfall. Assente se non ne crea. */
  tokens?: string[];
}

export interface CardDbFile {
  /** Versione del formato del file. */
  format: 1;
  /** Giorno di riferimento usato per escludere i set non ancora usciti. */
  asOf: string;
  generatedAt: string;
  sourceUpdatedAt?: string;
  /** Prossima uscita nota di un set (YYYY-MM-DD): da quel giorno il database va rigenerato. */
  nextRelease?: string;
  /** Versione delle regole con cui è stato generato: se è più vecchia di CARD_DB_BUILDER_VERSION va rigenerato. */
  builderVersion?: number;
  /** Nomi dei set, per codice. Presente dai database che includono le stampe. */
  sets?: Record<string, string>;
  /** Quando è stata controllata l'ultima volta la ban list di Commander (ISO). Se manca vale asOf. */
  banListCheckedAt?: string;
  /**
   * Immagini delle pedine: chiave "Nome|forza/costituzione|colori" (es. "Soldier|1/1|W", "Treasure|/|"),
   * più le parole chiave se la pedina ne ha (es. "Wurm|3/3||lifelink"),
   * valore = id Scryfall della stampa (immagine standard) o l'URL completo.
   */
  tokens?: Record<string, string>;
  /** Tutte le stampe di ogni pedina (stesse chiavi di `tokens`), dalla più recente, per scegliere l'illustrazione. */
  tokenPrints?: Record<string, TokenPrinting[]>;
  cards: Card[];
}

/** Il sottoinsieme dei campi Scryfall che usiamo. */
export interface ScryfallFace {
  name: string;
  mana_cost?: string;
  type_line?: string;
  oracle_text?: string;
  colors?: Color[];
  power?: string;
  toughness?: string;
  loyalty?: string;
  defense?: string;
  oracle_id?: string;
  image_uris?: { normal?: string };
}

/** Un pezzo collegato a una carta: le pedine che crea, le carte con cui si fonde, gli emblemi… */
export interface ScryfallPart {
  id: string;
  component: string;
}

export interface ScryfallCard {
  id: string;
  oracle_id?: string;
  name: string;
  lang: string;
  layout: string;
  released_at: string;
  set: string;
  set_name?: string;
  collector_number?: string;
  set_type: string;
  games: string[];
  digital?: boolean;
  promo?: boolean;
  variation?: boolean;
  mana_cost?: string;
  cmc?: number;
  type_line?: string;
  oracle_text?: string;
  colors?: Color[];
  color_identity: Color[];
  power?: string;
  toughness?: string;
  loyalty?: string;
  defense?: string;
  keywords?: string[];
  legalities: Record<string, string>;
  card_faces?: ScryfallFace[];
  image_uris?: { normal?: string };
  edhrec_rank?: number;
  all_parts?: ScryfallPart[];
}

/** Sale quando cambiano le regole di generazione (2: carte legali degli Un-set; 3: difesa e colori delle facce; 4: immagini delle pedine; 5: tutte le stampe delle pedine; 6: pedine distinte per parole chiave; 7: pedine create da ogni carta). */
export const CARD_DB_BUILDER_VERSION = 7;

/** Il database va rigenerato? Sì se è uscito un set nuovo o se è più vecchio di `maxAgeDays`. */
export function needsRefresh(db: Pick<CardDbFile, 'asOf' | 'nextRelease' | 'builderVersion'>, today: string, maxAgeDays = 14): boolean {
  if ((db.builderVersion ?? 1) < CARD_DB_BUILDER_VERSION) return true;
  if (db.nextRelease && today >= db.nextRelease) return true;
  const age = (Date.parse(today) - Date.parse(db.asOf)) / 86_400_000;
  return age >= maxAgeDays;
}
