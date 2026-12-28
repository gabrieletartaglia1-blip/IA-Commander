/**
 * I replay salvati su questo computer. Durante la partita si aggiungono pezzi (JSON) insieme al salvataggio;
 * a partita finita diventano un pezzo solo, compresso (qualche centinaio di KB).
 */
import { readReplay, type GameState, type ReplayChunk } from '@iac/engine';
import { inStore, REPLAYS, transact } from './db.ts';
import type { Recording } from './savegame.ts';
import { loadStats } from './stats.ts';
import { studyExpiring } from './study.ts';

/** Da aumentare se cambia la forma della registrazione: i replay vecchi non si aprono più. */
const VERSION = 1;
/** Quanti replay si tengono: oltre, spariscono quelli delle partite più vecchie. */
export const MAX_REPLAYS = 100;

/** Un pezzo appena registrato (`json`: un ReplayChunk) o la partita intera compressa (`gz`: l'elenco dei pezzi). */
interface Stored { v: number; json?: string; gz?: Blob }

const rangeOf = (id: string) => IDBKeyRange.bound([id], [id, []]);

/** Aggiunge un pezzo in fondo al replay di `id`, dentro un'operazione già aperta. */
export function appendReplay(tx: IDBTransaction, id: string, chunk: ReplayChunk): void {
  const s = tx.objectStore(REPLAYS);
  const rec: Stored = { v: VERSION, json: JSON.stringify(chunk) };
  const last = s.openKeyCursor(rangeOf(id), 'prev');
  last.onsuccess = () => {
    const k = last.result?.key as [string, number] | undefined;
    s.put(rec, [id, k ? k[1] + 1 : 0]);
  };
}

const readStored = (id: string) => inStore<Stored[]>(REPLAYS, 'readonly', (s) => s.getAll(rangeOf(id))).then((l) => l ?? []);
const through = (b: Blob, t: GenericTransformStream) => new Response(b.stream().pipeThrough(t as ReadableWritablePair<Uint8Array, Uint8Array>));

/** A partita finita: scrive l'ultimo pezzo, comprime tutto e butta i replay di troppo. Se qualcosa non riesce si gioca lo stesso. */
export async function finishReplay({ rec, id }: Recording): Promise<void> {
  const chunk = id && rec.take();
  if (!chunk) return;
  try {
    await transact([REPLAYS], 'readwrite', (tx) => appendReplay(tx, id, chunk));
    const parts = await readStored(id);
    if (parts.every((p) => p.json && p.v === VERSION)) {
      const gz = await through(new Blob([`[${parts.map((p) => p.json).join(',')}]`]), new CompressionStream('gzip')).blob();
      await inStore(REPLAYS, 'readwrite', (s) => {
        s.delete(rangeOf(id));
        s.put({ v: VERSION, gz } satisfies Stored, [id, 0]);
      });
    }
    await studyExpiring();
    await pruneReplays([...loadStats().map((r) => r.id), id]);
  } catch (e) {
    console.warn('Replay non salvato:', e);
  }
}

/** Le partite che hanno un replay. */
export async function replayIds(): Promise<Set<string>> {
  const keys = await inStore(REPLAYS, 'readonly', (s) => s.getAllKeys()).catch(() => undefined);
  return new Set((keys ?? []).map((k) => (k as [string, number])[0]));
}

/** Tiene i replay delle ultime partite di `ids` (dalla più vecchia) e quello della partita in sospeso; cancella gli altri. */
export async function pruneReplays(ids: string[], pending?: string): Promise<void> {
  const keep = new Set([...ids.slice(-MAX_REPLAYS), ...(pending ? [pending] : [])]);
  const drop = [...(await replayIds())].filter((id) => !keep.has(id));
  if (drop.length) await inStore(REPLAYS, 'readwrite', (s) => drop.forEach((id) => s.delete(rangeOf(id)))).catch(() => undefined);
}

/** Tutti i momenti della partita. Se non si può aprire lancia un errore con il motivo. */
export async function loadReplay(id: string): Promise<GameState[]> {
  const parts = await readStored(id);
  if (!parts.length) throw new Error('Il replay di questa partita non c\'è più.');
  if (parts.some((p) => p.v !== VERSION)) throw new Error('Il replay è stato registrato con una versione diversa dell\'app.');
  const chunks: ReplayChunk[] = [];
  for (const p of parts) {
    if (p.gz) chunks.push(...(JSON.parse(await through(p.gz, new DecompressionStream('gzip')).text()) as ReplayChunk[]));
    else chunks.push(JSON.parse(p.json!) as ReplayChunk);
  }
  const frames = readReplay(chunks);
  if (!frames.length) throw new Error('Il replay è vuoto.');
  return frames;
}
