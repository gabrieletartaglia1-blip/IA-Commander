/** Scarica le carte e prepara il database fuori dall'interfaccia (app Android): il telefono non si blocca. */
import { syncCardsWeb } from '../../../packages/cards/src/web-sync.ts';
import type { SyncProgress } from '../../../packages/cards/src/bulk.ts';
import { netUrl } from './android-lib.ts';

export interface SyncJob { origin: string }
export type SyncMessage = { kind: 'progress'; progress: SyncProgress } | { kind: 'done'; json: string } | { kind: 'error'; message: string };

const scope = self as unknown as { onmessage: (e: MessageEvent<SyncJob>) => void; postMessage: (m: SyncMessage) => void };
scope.onmessage = async (e) => {
  try {
    const db = await syncCardsWeb({
      fetchImpl: ((url: string, init?: RequestInit) => fetch(netUrl(e.data.origin, url, init))) as typeof fetch,
      onProgress: (progress) => scope.postMessage({ kind: 'progress', progress }),
    });
    scope.postMessage({ kind: 'done', json: JSON.stringify(db) });
  } catch (err) {
    scope.postMessage({ kind: 'error', message: String((err as Error).message ?? err) });
  }
};
