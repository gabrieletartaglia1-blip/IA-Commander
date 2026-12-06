/** Genera apps/web/public/cards.sample.json dal piccolo pool di test, per provare l'app senza scaricare nulla. */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCardDb, todayUtc } from '../src/build.ts';
import { SAMPLE } from '../test/fixtures.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const out = resolve(root, 'apps/web/public/cards.sample.json');
writeFileSync(out, JSON.stringify(buildCardDb(SAMPLE, todayUtc()), null, 1));
console.log(`Scritto ${out}`);
