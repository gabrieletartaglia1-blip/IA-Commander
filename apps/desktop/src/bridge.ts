import type { SyncProgress } from '../../../packages/cards/src/bulk.ts';
import type { BanListChanges } from '../../../packages/cards/src/banlist.ts';
import type { ArchidektDeck, ArchidektDeckSummary } from '../../../packages/deck/src/archidekt.ts';
import type { ComboDeckList, DeckCombo } from '../../../packages/deck/src/spellbook.ts';

/** Le funzioni che l'app dà alla pagina: Electron come window.iacDesktop, Android con apps/web/src/android.ts. */
export interface DesktopBridge {
  /** Il database salvato sul computer, come testo JSON, o null se non c'è ancora. */
  getCards(): Promise<string | null>;
  /** Scarica le carte da Scryfall, salva il database e lo restituisce come testo JSON. */
  syncCards(): Promise<string>;
  onSyncProgress(cb: (p: SyncProgress) => void): () => void;
  /** Scarica la ban list di Commander e la applica al database salvato (null se non c'è ancora). Assente nelle versioni vecchie. */
  updateBanList?(): Promise<{ json: string; changes: BanListChanges } | null>;
  version: string;
  /** Solo nell'app Android. */
  platform?: 'android';
  /** Solo su Android: entrando al tavolo lo schermo va in orizzontale, a tutto schermo e sempre acceso. */
  setTable?(on: boolean): void;
  /** Stato dell'aggiornamento dell'app. */
  getUpdateStatus(): Promise<UpdateStatus>;
  onUpdateStatus(cb: (s: UpdateStatus) => void): () => void;
  /** Chiude l'app, installa la versione scaricata e la riapre. */
  installUpdate(): Promise<void>;
  /** Controlla subito se c'è una versione nuova. */
  checkForUpdates(): Promise<void>;
  /** I mazzi pubblici di un utente Archidekt (nome o link al profilo). */
  archidektDecks(user: string): Promise<ArchidektDeckSummary[]>;
  /** Un mazzo Archidekt, già convertito in lista. */
  archidektDeck(id: number): Promise<ArchidektDeck>;
  /** Le combo complete del mazzo secondo Commander Spellbook. Assente nelle versioni vecchie. */
  deckCombos?(deck: ComboDeckList): Promise<DeckCombo[]>;
  /** Aggiunge una segnalazione al file Documenti/IA Commander/segnalazioni.txt (e salva la partita accanto); restituisce la cartella. Assente nelle versioni vecchie. */
  reportIssue?(entry: string, game?: { name: string; json: string }): Promise<string>;
  /** Apre la cartella delle segnalazioni. */
  openReports?(): Promise<void>;
}

export interface UpdateStatus {
  state: 'idle' | 'checking' | 'latest' | 'downloading' | 'ready' | 'installing' | 'error';
  version?: string;
  percent?: number;
  message?: string;
}
