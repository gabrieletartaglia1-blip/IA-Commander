import type { SyncProgress } from '../../../packages/cards/src/node-sync.ts';

/** Le funzioni che l'app desktop espone alla pagina come window.iacDesktop. */
export interface DesktopBridge {
  /** Il database salvato sul computer, come testo JSON, o null se non c'è ancora. */
  getCards(): Promise<string | null>;
  /** Scarica le carte da Scryfall, salva il database e lo restituisce come testo JSON. */
  syncCards(): Promise<string>;
  onSyncProgress(cb: (p: SyncProgress) => void): () => void;
  version: string;
}
