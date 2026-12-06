/**
 * Sincronizzazione con Scryfall, solo per Node (riga di comando e app desktop).
 * Legge in streaming il file bulk "default_cards" senza salvarlo su disco e
 * genera il database delle carte, escludendo quelle dei set non ancora usciti.
 *
 * Scryfall oggi offre il file come JSON Lines compresso (jsonl_download_uri, .jsonl.gz);
 * in passato come array JSON (download_uri). Accettiamo entrambi, compressi o no.
 */
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { Readable, Transform } from 'node:stream';
import { createGunzip } from 'node:zlib';
import StreamJson from 'stream-json';
import StreamArray from 'stream-json/streamers/StreamArray.js';
import { CardDbBuilder, todayUtc } from './build.ts';
import type { CardDbFile, ScryfallCard } from './types.ts';

const { parser } = StreamJson;
const { streamArray } = StreamArray;

export const SCRYFALL_HEADERS = {
  'User-Agent': 'IACommander/0.3 (deck builder; github.com/gabrieletartaglia1-blip/IA-Commander)',
  Accept: 'application/json',
};

export interface SyncProgress {
  phase: 'meta' | 'download' | 'done';
  /** Byte scaricati finora e totali (se noti). */
  loaded: number;
  total?: number;
}

export interface SyncOptions {
  asOf?: string;
  /** File bulk già scaricato (JSON, JSON Lines, anche .gz), al posto del download. */
  inputPath?: string;
  onProgress?: (p: SyncProgress) => void;
  fetchImpl?: typeof fetch;
}

export interface BulkMeta {
  url: string;
  updated_at: string;
  /** Byte da scaricare, se noti. */
  size?: number;
}

interface BulkEntry {
  type?: string;
  download_uri?: string;
  jsonl_download_uri?: string;
  updated_at?: string;
  size?: number;
  compressed_size?: number;
}

export async function fetchBulkMeta(fetchImpl: typeof fetch = fetch): Promise<BulkMeta> {
  // L'elenco dei file bulk: https://scryfall.com/docs/api/bulk-data
  const res = await fetchImpl('https://api.scryfall.com/bulk-data', { headers: SCRYFALL_HEADERS });
  if (!res.ok) throw new Error(`Scryfall non risponde (HTTP ${res.status}).`);
  const text = await res.text();
  let body: { data?: BulkEntry[] };
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`Risposta di Scryfall non leggibile: ${text.slice(0, 200)}`);
  }
  const entry = body.data?.find((d) => d.type === 'default_cards');
  if (!entry) throw new Error(`Scryfall non elenca "default_cards". Tipi disponibili: ${body.data?.map((d) => d.type).join(', ') || 'nessuno'}.`);
  if (entry.jsonl_download_uri) {
    return { url: entry.jsonl_download_uri, updated_at: entry.updated_at ?? '', size: entry.compressed_size };
  }
  if (entry.download_uri) return { url: entry.download_uri, updated_at: entry.updated_at ?? '', size: entry.size };
  throw new Error(`Scryfall non indica dove scaricare "default_cards" (campi: ${Object.keys(entry).join(', ')}).`);
}

/** Restituisce il primo pezzo di uno stream e uno stream equivalente da cui ripartire. */
async function peek(stream: AsyncIterable<Buffer>): Promise<{ head: Buffer; rest: Readable }> {
  const it = stream[Symbol.asyncIterator]();
  const first = await it.next();
  const head = first.done ? Buffer.alloc(0) : Buffer.from(first.value);
  async function* all() {
    if (head.length) yield head;
    for (let r = await it.next(); !r.done; r = await it.next()) yield r.value;
  }
  return { head, rest: Readable.from(all()) };
}

/** Legge le carte da JSON o JSON Lines, compresso con gzip o no. */
export async function* readScryfallCards(input: AsyncIterable<Buffer>): AsyncGenerator<ScryfallCard> {
  let { head, rest } = await peek(input);
  if (head[0] === 0x1f && head[1] === 0x8b) {
    ({ head, rest } = await peek(rest.pipe(createGunzip())));
  }
  const firstChar = head.toString('utf8').trimStart()[0];
  if (firstChar === '[') {
    const stream = rest.pipe(parser()).pipe(streamArray());
    for await (const { value } of stream as AsyncIterable<{ value: ScryfallCard }>) yield value;
    return;
  }
  for await (const line of createInterface({ input: rest, crlfDelay: Infinity })) {
    const t = line.trim().replace(/,$/, '');
    if (t) yield JSON.parse(t) as ScryfallCard;
  }
}

export async function syncCards(opts: SyncOptions = {}): Promise<CardDbFile> {
  const asOf = opts.asOf ?? todayUtc();
  const fetchImpl = opts.fetchImpl ?? fetch;
  const report = opts.onProgress ?? (() => {});
  let source: Readable;
  let total: number | undefined;
  let updatedAt: string | undefined;

  if (opts.inputPath) {
    source = createReadStream(opts.inputPath);
  } else {
    report({ phase: 'meta', loaded: 0 });
    const meta = await fetchBulkMeta(fetchImpl);
    updatedAt = meta.updated_at;
    const res = await fetchImpl(meta.url, { headers: { 'User-Agent': SCRYFALL_HEADERS['User-Agent'], Accept: '*/*' } });
    if (!res.ok || !res.body) throw new Error(`Download delle carte fallito (HTTP ${res.status}).`);
    // Se il server comprime al volo, fetch decomprime da solo e la dimensione non è più quella attesa.
    total = res.headers.get('content-encoding') ? undefined : meta.size || Number(res.headers.get('content-length')) || undefined;
    source = Readable.fromWeb(res.body as never);
  }

  let loaded = 0;
  let lastReport = 0;
  const counter = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      loaded += chunk.length;
      if (loaded - lastReport > 1_000_000) {
        lastReport = loaded;
        report({ phase: 'download', loaded, total });
      }
      cb(null, chunk);
    },
  });

  const builder = new CardDbBuilder(asOf);
  for await (const card of readScryfallCards(source.pipe(counter))) builder.add(card);
  const db = builder.build({ sourceUpdatedAt: updatedAt });
  report({ phase: 'done', loaded, total });
  return db;
}
