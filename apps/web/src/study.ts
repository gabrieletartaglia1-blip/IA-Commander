/**
 * Quello che l'app ha imparato sui mazzi dalle partite, per i Consigli.
 *
 * Sta in un archivio suo (non in `iac`): così chi torna a una versione dell'app senza i Consigli ritrova partita in
 * sospeso e replay come prima.
 */
import { watchFrames, type DeckReport, type StudiedGame } from '@iac/engine';
import { loadReplay, MAX_REPLAYS, replayIds } from './replays.ts';
import { loadStats, type GameRecord } from './stats.ts';

const STORE = 'partite';
/** Quante partite automatiche si tengono per mazzo. */
const MAX_AUTO = 300;

let db: Promise<IDBDatabase> | undefined;
function open(): Promise<IDBDatabase> {
  db ??= new Promise<IDBDatabase>((ok, ko) => {
    const r = indexedDB.open('iac-consigli', 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => {
      r.result.onversionchange = () => { r.result.close(); db = undefined; };
      r.result.onclose = () => (db = undefined);
      ok(r.result);
    };
    r.onerror = () => ko(r.error);
  }).catch((e) => { db = undefined; throw e; });
  return db;
}
/** La chiave è [id del mazzo, id della partita]. */
async function inStore<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const d = await open();
  return new Promise((ok, ko) => {
    const tx = d.transaction([STORE], mode);
    tx.onerror = tx.onabort = () => ko(tx.error);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => ok(req?.result);
  });
}
const rangeOf = (deckId: string) => IDBKeyRange.bound([deckId], [deckId, []]);
const keysOf = async (deckId: string) => ((await inStore('readonly', (s) => s.getAllKeys(rangeOf(deckId)))) ?? []) as [string, string][];
const AUTO = 'auto-';

/** Aggiunge una partita automatica di "Prova contro l'IA". */
export async function studyAuto(deckId: string, seed: number, report: DeckReport): Promise<void> {
  try {
    // L'id comincia con l'ora, sempre lunga uguale: in ordine di chiave vengono prima le più vecchie.
    await inStore('readwrite', (s) => { s.put({ ...report, auto: true } satisfies StudiedGame, [deckId, `${AUTO}${Date.now()}-${seed}`]); });
    const old = (await keysOf(deckId)).filter((k) => k[1].startsWith(AUTO)).slice(0, -MAX_AUTO);
    if (old.length) await inStore('readwrite', (s) => old.forEach((k) => s.delete(k)));
  } catch (e) {
    console.warn('Partita automatica non studiata:', e);
  }
}

/** Studia le partite di `records` di cui c'è il replay e che non sono già studiate. Un replay che non si apre si salta. */
async function studyRecords(records: GameRecord[], onProgress?: (done: number, total: number) => void, stop?: () => boolean): Promise<void> {
  const withReplay = await replayIds();
  const done = new Set<string>();
  for (const id of new Set(records.flatMap((r) => (r.deck ? [r.deck.id] : [])))) for (const k of await keysOf(id)) done.add(k[1]);
  const todo = records.filter((r) => r.deck && withReplay.has(r.id) && !done.has(r.id));
  for (const [i, r] of todo.entries()) {
    if (stop?.()) return;
    onProgress?.(i, todo.length);
    // Lascia respirare l'interfaccia fra un replay e l'altro.
    await new Promise((ok) => setTimeout(ok, 0));
    try {
      const frames = await loadReplay(r.id);
      const me = frames[0].players.find((p) => p.isHuman)?.id ?? 0;
      // Se sei uscito dal tavolo appena eliminato, il risultato lo sanno le statistiche.
      await inStore('readwrite', (s) => { s.put({ ...watchFrames(frames, me), won: r.won } satisfies StudiedGame, [r.deck!.id, r.id]); });
    } catch (e) {
      console.warn('Replay non studiato:', e);
    }
  }
}

/** Prima che i replay più vecchi spariscano, ne tiene quello che serve ai Consigli. */
export async function studyExpiring(): Promise<void> {
  await studyRecords(loadStats().slice(0, -MAX_REPLAYS)).catch((e) => console.warn('Consigli:', e));
}

/** Le partite studiate di un mazzo, dopo aver guardato quelle nuove. Quelle cancellate dalle Statistiche si dimenticano. */
export async function studyDeck(deckId: string, onProgress?: (done: number, total: number) => void, stop?: () => boolean): Promise<StudiedGame[]> {
  const mine = loadStats().filter((r) => r.deck?.id === deckId);
  await studyRecords(mine, onProgress, stop);
  const ids = new Set(mine.map((r) => r.id));
  const gone = (await keysOf(deckId)).filter((k) => !k[1].startsWith(AUTO) && !ids.has(k[1]));
  if (gone.length) await inStore('readwrite', (s) => gone.forEach((k) => s.delete(k)));
  return ((await inStore('readonly', (s) => s.getAll(rangeOf(deckId)))) ?? []) as StudiedGame[];
}

/** Il mazzo è stato eliminato: non serve più. */
export async function forgetDeck(deckId: string): Promise<void> {
  await inStore('readwrite', (s) => { s.delete(rangeOf(deckId)); }).catch(() => undefined);
  saveKept(deckId, []);
}

const KEEP_KEY = 'iac.consigli.tieni.v1';
function allKept(): Record<string, string[]> {
  try {
    const v = JSON.parse(localStorage.getItem(KEEP_KEY) ?? '{}') as unknown;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}
/** Le carte del mazzo che non vanno mai proposte da togliere. */
export const loadKept = (deckId: string): string[] => allKept()[deckId] ?? [];
export function saveKept(deckId: string, names: string[]): void {
  const { [deckId]: _old, ...rest } = allKept();
  try {
    localStorage.setItem(KEEP_KEY, JSON.stringify(names.length ? { ...rest, [deckId]: names } : rest));
  } catch {
    // Spazio finito: la scelta vale finché il pannello resta aperto.
  }
}
