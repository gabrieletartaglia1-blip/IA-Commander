/**
 * Impronta di come il motore legge ogni carta (per verificare che un'ottimizzazione non cambi nulla).
 *
 *   node packages/engine/scripts/fingerprint.ts cards.json out.tsv [--engine altro/index.ts]
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const i = process.argv.indexOf('--engine');
const enginePath = i >= 0 ? process.argv[i + 1] : undefined;
const mod = enginePath ? await import(pathToFileURL(resolve(enginePath)).href) : await import('../src/index.ts');
const db = JSON.parse(readFileSync(resolve(process.argv[2]), 'utf8'));
const t0 = performance.now();
const rows: string[] = [];
for (const c of db.cards) {
  const s = JSON.stringify({ p: mod.isPlayable(c), s: mod.scriptFor(c), u: mod.allFacesUnsupported15(c) });
  rows.push(`${c.id}\t${c.name}\t${createHash('sha1').update(s).digest('hex')}`);
}
writeFileSync(process.argv[3], rows.join('\n') + '\n');
console.log(`=== IMPRONTE ${enginePath ? '(base)' : '(branch)'}: ${rows.length} carte in ${Math.round((performance.now() - t0) / 1000)} s`);
