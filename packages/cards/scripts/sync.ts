/**
 * Genera il database delle carte da Scryfall per la versione web.
 *
 *   npm run sync-cards                 → apps/web/public/cards.json
 *   npm run sync-cards -- --as-of 2026-12-01 --out altro.json
 *   npm run sync-cards -- --input default-cards.json   (file già scaricato)
 */
import { mkdirSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncCards } from '../src/node-sync.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const out = resolve(arg('out') ?? resolve(root, 'apps/web/public/cards.json'));
  const input = arg('input');
  const db = await syncCards({
    asOf: arg('as-of'),
    inputPath: input && resolve(input),
    onProgress: (p) => {
      if (p.phase === 'download') process.stdout.write(`\r${(p.loaded / 1e6).toFixed(0)}${p.total ? ` / ${(p.total / 1e6).toFixed(0)}` : ''} MB`);
    },
  });
  mkdirSync(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(db));
  console.log(`\n${db.cards.length} carte valide al ${db.asOf}. Scritto ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
