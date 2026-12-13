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
  const slow = Number(arg('slowest') ?? 0);
  if (slow) {
    // Le carte più lente da leggere: ognuna su una copia nuova, per non usare la cache.
    const times: [number, string][] = [];
    const t0 = performance.now();
    for (const c of index.db.cards) {
      const t = performance.now();
      mod.isPlayable(structuredClone(c));
      times.push([performance.now() - t, c.name]);
    }
    times.sort((a, b) => b[0] - a[0]);
    console.log(`=== LETTURA ${label}: ${Math.round(performance.now() - t0)} ms per ${times.length} carte`);
    for (const [t, n] of times.slice(0, slow)) console.log(`LENTA ${label}\t${Math.round(t)} ms\t${n}`);
    const buckets = [1, 10, 100, 1000];
    for (const b of buckets) console.log(`>= ${b} ms: ${times.filter((x) => x[0] >= b).length} carte, ${Math.round(times.filter((x) => x[0] >= b).reduce((a, x) => a + x[0], 0))} ms`);
    return;
  }
  if (arg('warm') && mod.prepareRandomDecks) {
    // Come nell'app: le carte dei mazzi casuali preparate in anticipo, mentre si guardano i menu.
    const t = performance.now();
    const step = mod.prepareRandomDecks(index);
    while (!step(50));
    console.log(`=== PREPARAZIONE ${label}: ${Math.round(performance.now() - t)} ms`);
  }
  for (const seed of arg('once') ? [1001] : [1001, 2002, 3003]) {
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
