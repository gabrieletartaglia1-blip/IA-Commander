import type { SyncProgress } from '../../../packages/cards/src/node-sync.ts';

/** Le funzioni che l'app desktop espone alla pagina come window.iacDesktop. */
export interface DesktopBridge {
  /** Il database salvato sul computer, come testo JSON, o null se non c'è ancora. */
  getCards(): Promise<string | null>;
  /** Scarica le carte da Scryfall, salva il database e lo restituisce come testo JSON. */
  syncCards(): Promise<string>;
  onSyncProgress(cb: (p: SyncProgress) => void): () => void;
  version: string;
  /** Stato dell'aggiornamento dell'app. */
  getUpdateStatus(): Promise<UpdateStatus>;
  onUpdateStatus(cb: (s: UpdateStatus) => void): () => void;
  /** Chiude l'app, installa la versione scaricata e la riapre. */
  installUpdate(): Promise<void>;
  /** Controlla subito se c'è una versione nuova. */
  checkForUpdates(): Promise<void>;
}

export interface UpdateStatus {
  state: 'idle' | 'checking' | 'latest' | 'downloading' | 'ready' | 'error';
  version?: string;
  percent?: number;
  message?: string;
}
