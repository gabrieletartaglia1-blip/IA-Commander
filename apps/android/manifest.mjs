// Scrive android.json, il file della Release che dice alle app Android già installate qual è l'ultimo APK.
// Uso: node manifest.mjs <file.apk> <versione> <android.json>
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

const [apk, version, out] = process.argv.slice(2);
const data = readFileSync(apk);
writeFileSync(out, JSON.stringify({
  version,
  url: `https://github.com/gabrieletartaglia1-blip/IA-Commander/releases/download/v${version}/${basename(apk)}`,
  sha256: createHash('sha256').update(data).digest('hex'),
  size: data.length,
}, null, 2) + '\n');
