/**
 * Sincronizzazione con Scryfall, solo per Node (riga di comando e app desktop).
 * Legge in streaming il file bulk "default_cards" senza salvarlo su disco e
 * genera il database delle carte, escludendo quelle dei set non ancora usciti.
 */
import { createReadStream } from 'node:fs';
import { Readable, Transform } from 'node:stream';
import StreamJson from 'stream-json';
import StreamArray from 'stream-json/streamers/StreamArray.js';
import { CardDbBuilder, todayUtc } from './build.ts';
import type { CardDbFile, ScryfallCard } from './types.ts';

const { parser } = StreamJson;
const { streamArray } = StreamArray;

export const SCRYFALL_HEADERS = {
  'User-Agent': 'IACommander/0.2.1 (deck builder; github.com/gabrieletartaglia1-blip/IA-Commander)',
  Accept: 'application/json',
};

export interface SyncProgress {
  phase: 'meta' | 'download' | 'done';
  /** Byte letti finora e totali (se noti). */
  loaded: number;
  total?: number;
}

export interface SyncOptions {
  asOf?: string;
  /** File bulk già scaricato, al posto del download. */
  inputPath?: string;
  onProgress?: (p: SyncProgress) => void;
  fetchImpl?: typeof fetch;
}

export interface BulkMeta {
  download_uri: string;
  updated_at: string;
  size: number;
}

export async function fetchBulkMeta(fetchImpl: typeof fetch = fetch): Promise<BulkMeta> {
  // L'elenco dei file bulk: https://scryfall.com/docs/api/bulk-data
  const res = await fetchImpl('https://api.scryfall.com/bulk-data', { headers: SCRYFALL_HEADERS });
  if (!res.ok) throw new Error(`Scryfall non risponde (HTTP ${res.status}).`);
  const body = (await res.json()) as { data?: (Partial<BulkMeta> & { type?: string })[] };
  const entry = body.data?.find((d) => d.type === 'default_cards');
  if (!entry?.download_uri) throw new Error('Scryfall non indica dove scaricare le carte (manca "default_cards").');
  return { download_uri: entry.download_uri, updated_at: entry.updated_at ?? '', size: entry.size ?? 0 };
}

export async function syncCards(opts: SyncOptions = {}): Promise<CardDbFile> {
  const asOf = opts.asOf ?? todayUtc();
  const fetchImpl = opts.fetchImpl ?? fetch;
  const report = opts.onProgress ?? (() => {});
  let source: NodeJS.ReadableStream;
  let total: number | undefined;
  let updatedAt: string | undefined;

  if (opts.inputPath) {
    source = createReadStream(opts.inputPath);
  } else {
    report({ phase: 'meta', loaded: 0 });
    const meta = await fetchBulkMeta(fetchImpl);
    updatedAt = meta.updated_at;
    total = meta.size || undefined;
    const res = await fetchImpl(meta.download_uri, { headers: SCRYFALL_HEADERS });
    if (!res.ok || !res.body) throw new Error(`Download delle carte fallito (HTTP ${res.status}).`);
    source = Readable.fromWeb(res.body as never);
  }

  let loaded = 0;
  let lastReport = 0;
  const counter = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      loaded += chunk.length;
      if (loaded - lastReport > 2_000_000) {
        lastReport = loaded;
        report({ phase: 'download', loaded, total });
      }
      cb(null, chunk);
    },
  });

  const builder = new CardDbBuilder(asOf);
  const stream = source.pipe(counter).pipe(parser()).pipe(streamArray());
  for await (const { value } of stream as AsyncIterable<{ value: ScryfallCard }>) builder.add(value);
  const db = builder.build({ sourceUpdatedAt: updatedAt });
  report({ phase: 'done', loaded, total });
  return db;
}
