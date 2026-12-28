// Il piccolo archivio dell'app sul computer (IndexedDB): la partita in sospeso e i replay.

/** La partita in sospeso (savegame.ts). */
export const SAVED = 'partita';
/** I replay (replays.ts): la chiave è [id della partita, numero del pezzo]. */
export const REPLAYS = 'replay';
type Store = typeof SAVED | typeof REPLAYS;

let db: Promise<IDBDatabase> | undefined;
function open(): Promise<IDBDatabase> {
  db ??= new Promise<IDBDatabase>((ok, ko) => {
    const r = indexedDB.open('iac', 2);
    r.onupgradeneeded = () => {
      for (const s of [SAVED, REPLAYS]) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s);
    };
    r.onsuccess = () => {
      r.result.onversionchange = () => { r.result.close(); db = undefined; };
      r.result.onclose = () => (db = undefined);
      ok(r.result);
    };
    r.onerror = () => ko(r.error);
  }).catch((e) => { db = undefined; throw e; });
  return db;
}

/** Fa tutte le richieste di `fn` insieme: se una non riesce non resta niente. */
export async function transact<T>(stores: Store[], mode: IDBTransactionMode, fn: (tx: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  const d = await open();
  return new Promise((ok, ko) => {
    const tx = d.transaction(stores, mode);
    tx.onerror = tx.onabort = () => ko(tx.error);
    let req: IDBRequest<T> | void;
    try {
      req = fn(tx);
    } catch (e) {
      tx.abort();
      return ko(e);
    }
    tx.oncomplete = () => ok(req?.result);
  });
}
export const inStore = <T>(store: Store, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void) => transact(([store]), mode, (tx) => fn(tx.objectStore(store)));
