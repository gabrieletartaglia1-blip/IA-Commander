/**
 * Scarica i dati bulk di Scryfall ("default_cards") e genera il database delle carte
 * per l'app, escludendo le carte dei set non ancora usciti.
 *
 *   npm run sync-cards                 → apps/web/public/cards.json
 *   npm run sync-cards -- --as-of 2026-12-01 --out altro.json
 *   npm run sync-cards -- --input default-cards.json   (file già scaricato)
 *
 * Dati: Scryfall (https://scryfall.com/docs/api). Rispettiamo le loro linee guida:
 * un solo download del file bulk, User-Agent esplicito, nessun accesso a pagamento.
 */
import { createReadStream, createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { CardDbBuilder, todayUtc } from '../src/build.ts';
import type { ScryfallCard } from '../src/types.ts';

const require = createRequire(import.meta.url);
const { parser } = require('stream-json');
const { streamArray } = require('stream-json/streamers/StreamArray');

const HEADERS = { 'User-Agent': 'IACommander/0.1 (deck builder; github.com/gabrieletartaglia1-blip/IA-Commander)', Accept: 'application/json' };
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function download(): Promise<{ path: string; updatedAt: string }> {
  const res = await fetch('https://api.scryfall.com/bulk-data/default-cards', { headers: HEADERS });
  if (!res.ok) throw new Error(`Scryfall bulk-data: HTTP ${res.status}`);
  const meta = (await res.json()) as { download_uri: string; updated_at: string; size: number };
  const cacheDir = resolve(root, '.cache');
  mkdirSync(cacheDir, { recursive: true });
  const path = resolve(cacheDir, `default-cards-${meta.updated_at.slice(0, 10)}.json`);
  if (existsSync(path)) {
    console.log(`Uso il file già scaricato: ${path}`);
  } else {
    console.log(`Scarico ${(meta.size / 1e6).toFixed(0)} MB da Scryfall…`);
    const body = await fetch(meta.download_uri, { headers: HEADERS });
    if (!body.ok || !body.body) throw new Error(`Download fallito: HTTP ${body.status}`);
    await pipeline(Readable.fromWeb(body.body as never), createWriteStream(path));
  }
  return { path, updatedAt: meta.updated_at };
}

async function main() {
  const asOf = arg('as-of') ?? todayUtc();
  const out = resolve(arg('out') ?? resolve(root, 'apps/web/public/cards.json'));
  const input = arg('input');
  const src = input ? { path: resolve(input), updatedAt: undefined } : await download();

  const builder = new CardDbBuilder(asOf);
  let n = 0;
  const stream = createReadStream(src.path).pipe(parser()).pipe(streamArray());
  for await (const { value } of stream as AsyncIterable<{ value: ScryfallCard }>) {
    builder.add(value);
    n++;
  }
  const db = builder.build({ sourceUpdatedAt: src.updatedAt });
  mkdirSync(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(db));
  console.log(`${n} stampe lette → ${db.cards.length} carte valide al ${asOf}. Scritto ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
