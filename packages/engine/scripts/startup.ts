/**
 * Misura quanto ci vuole ad avviare una partita con tre avversari a mazzo casuale (usato da GitHub Actions).
 *
 *   node packages/engine/scripts/startup.ts cards.json [--engine altro/index.ts]
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CardIndex } from '@iac/cards';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const index = new CardIndex(JSON.parse(readFileSync(resolve(process.argv[2]), 'utf8')));
  const enginePath = arg('engine');
  const mod = enginePath ? await import(pathToFileURL(resolve(enginePath)).href) : await import('../src/index.ts');
  const label = enginePath ? '(base)' : '(branch)';
  for (const seed of [1001, 2002, 3003]) {
    const t0 = performance.now();
    const setups = [0, 1, 2, 3].map((i) => ({ ...mod.randomDeck(index, seed + i * 7919, i ? `IA ${i}` : 'Tu'), isHuman: i === 0 }));
    const t1 = performance.now();
    const g = mod.createGame(setups, seed);
    mod.runAI(g, 2000);
    const t2 = performance.now();
    const cmd = setups.map((s: { commanders: { name: string }[] }) => s.commanders[0]?.name).join(', ');
    console.log(`=== AVVIO ${label} seme ${seed}: mazzi ${Math.round(t1 - t0)} ms, partita ${Math.round(t2 - t1)} ms (${cmd})`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
