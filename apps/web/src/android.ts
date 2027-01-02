/**
 * Il ponte dell'app Android: le stesse funzioni che sul PC offre Electron (DesktopBridge).
 *
 * La parte nativa (apps/android) mette nella pagina l'oggetto IacAndroid e serve due indirizzi speciali:
 * - /__net?u=…      la richiesta la fa il telefono, non la pagina: così non c'è il blocco CORS dei siti;
 * - /__data/cards.json  il database delle carte salvato.
 */
import { applyBanList, fetchCommanderBanList, type CardDbFile } from '@iac/cards';
import { fetchArchidektDeck, fetchArchidektDecks, fetchDeckCombos } from '@iac/deck';
import type { DesktopBridge, UpdateStatus } from '../../desktop/src/bridge.ts';
import type { SyncProgress } from '../../../packages/cards/src/bulk.ts';
import { ANDROID_MANIFEST_URL, isNewer, netUrl, pieces, type AndroidRelease } from './android-lib.ts';
import type { SyncJob, SyncMessage } from './sync.worker.ts';
import SyncWorker from './sync.worker.ts?worker&inline';

/** Le funzioni scritte in Java (WebBridge.java). Solo testo e numeri. */
interface Native {
  version(): string;
  cardsBegin(): void;
  cardsChunk(part: string): void;
  /** Mette il file nuovo al posto del vecchio; false se la scrittura non è riuscita. */
  cardsCommit(): boolean;
  addReport(entry: string, gameName: string, gameJson: string): string;
  shareReports(): void;
  copy(text: string): void;
  setTable(on: boolean): void;
  keepAwake(on: boolean): void;
  downloadUpdate(url: string, version: string, sha256: string, size: number): void;
  installUpdate(): void;
}

const CHECK_EVERY_MS = 4 * 60 * 60 * 1000;

export function androidBridge(): DesktopBridge | undefined {
  const native = (window as unknown as { IacAndroid?: Native }).IacAndroid;
  if (!native) return undefined;

  const netFetch = ((url: string, init?: RequestInit) => fetch(netUrl(location.origin, url, init))) as typeof fetch;
  const version = native.version();

  // Negli "appunti" si copia passando dal telefono: la pagina da sola non ha il permesso.
  if (navigator.clipboard) navigator.clipboard.writeText = async (t: string) => native.copy(t);

  const saveCards = (json: string) => {
    native.cardsBegin();
    for (const p of pieces(json, 500_000)) native.cardsChunk(p);
    if (!native.cardsCommit()) throw new Error('non riesco a salvare le carte: forse sul telefono non c\'è abbastanza spazio');
    return json;
  };
  const getCards = async () => {
    const res = await fetch('/__data/cards.json');
    return res.ok ? res.text() : null;
  };

  const syncListeners = new Set<(p: SyncProgress) => void>();
  let syncing: Promise<string> | undefined;
  const syncCards = () => {
    syncing ??= new Promise<string>((ok, ko) => {
      const w = new SyncWorker();
      native.keepAwake(true);
      const end = () => {
        w.terminate();
        native.keepAwake(false);
        syncing = undefined;
      };
      w.onmessage = (e: MessageEvent<SyncMessage>) => {
        const m = e.data;
        if (m.kind === 'progress') return syncListeners.forEach((l) => l(m.progress));
        end();
        if (m.kind === 'error') return ko(new Error(m.message));
        try {
          ok(saveCards(m.json));
        } catch (err) {
          ko(err);
        }
      };
      w.onerror = (e) => {
        end();
        ko(new Error(e.message || 'memoria insufficiente'));
      };
      w.postMessage({ origin: location.origin } satisfies SyncJob);
    });
    return syncing;
  };

  // ————— aggiornamento dell'app —————
  let status: UpdateStatus = { state: 'idle' };
  const listeners = new Set<(s: UpdateStatus) => void>();
  const setStatus = (s: UpdateStatus) => {
    status = s;
    listeners.forEach((l) => l(s));
  };
  (window as unknown as { iacUpdate: (s: UpdateStatus) => void }).iacUpdate = setStatus;
  const checkForUpdates = async () => {
    if (status.state === 'checking' || status.state === 'downloading' || status.state === 'installing') return;
    const ready = status.state === 'ready' ? status : undefined;
    setStatus({ state: 'checking' });
    try {
      const res = await netFetch(ANDROID_MANIFEST_URL);
      // La versione per PC può uscire qualche minuto prima di quella per Android.
      if (res.status === 404) return setStatus(ready ?? { state: 'latest' });
      if (!res.ok) throw new Error(`GitHub non risponde (HTTP ${res.status})`);
      const r = (await res.json()) as AndroidRelease;
      if (!isNewer(r.version, version)) return setStatus({ state: 'latest' });
      if (ready?.version === r.version) return setStatus(ready);
      setStatus({ state: 'downloading', version: r.version, percent: 0 });
      native.downloadUpdate(r.url, r.version, r.sha256, r.size);
    } catch (e) {
      setStatus(ready ?? { state: 'error', message: String((e as Error).message ?? e).slice(0, 300) });
    }
  };
  const quietCheck = () => {
    // Senza rete non c'è niente da segnalare.
    if (navigator.onLine) void checkForUpdates();
  };
  setTimeout(quietCheck, 5_000);
  setInterval(quietCheck, CHECK_EVERY_MS);

  return {
    platform: 'android',
    version,
    getCards,
    syncCards,
    onSyncProgress: (cb) => {
      syncListeners.add(cb);
      return () => syncListeners.delete(cb);
    },
    updateBanList: async () => {
      if (syncing) await syncing.catch(() => undefined);
      const saved = await getCards();
      if (!saved) return null;
      const banned = await fetchCommanderBanList(netFetch);
      const { db, changes } = applyBanList(JSON.parse(saved) as CardDbFile, banned, new Date().toISOString());
      return { json: saveCards(JSON.stringify(db)), changes };
    },
    getUpdateStatus: async () => status,
    onUpdateStatus: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    installUpdate: async () => native.installUpdate(),
    checkForUpdates,
    archidektDecks: (user) => fetchArchidektDecks(user, netFetch),
    archidektDeck: (id) => fetchArchidektDeck(id, netFetch),
    deckCombos: (deck) => fetchDeckCombos(deck, netFetch),
    reportIssue: async (entry, game) => native.addReport(entry, game?.name ?? '', game?.json ?? ''),
    openReports: async () => native.shareReports(),
    setTable: (on) => native.setTable(on),
  };
}
