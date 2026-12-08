/**
 * Misura la copertura del motore sul pool completo (usato da GitHub Actions).
 *
 *   node packages/engine/scripts/coverage.ts cards.json [--engine altro/index.ts] [--json out.json] [--lines N]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const db = JSON.parse(readFileSync(resolve(process.argv[2]), 'utf8'));
  const enginePath = arg('engine');
  const mod = enginePath ? await import(pathToFileURL(resolve(enginePath)).href) : await import('../src/index.ts');
  const n = Number(arg('lines') ?? 150);
  const cards = db.cards;
  let report;
  if (mod.coverageReport) report = mod.coverageReport(cards, n);
  else {
    // Motore vecchio (senza coverage.ts): solo i numeri.
    let full = 0, topTotal = 0, topFull = 0;
    for (const c of cards) {
      const ok = mod.scriptFor(c).fullySupported;
      if (ok) full++;
      if ((c.edhrecRank ?? 1e9) <= 1000) { topTotal++; if (ok) topFull++; }
    }
    report = { total: cards.length, full, topTotal, topFull, byType: [], patterns: [], unlocking: [], topMissing: [] };
  }
  const out = arg('json');
  if (out) writeFileSync(out, JSON.stringify({ total: report.total, full: report.full, topTotal: report.topTotal, topFull: report.topFull }));
  console.log(`=== COPERTURA ${enginePath ? '(base)' : '(branch)'}: ${report.full}/${report.total}, top-1000 ${report.topFull}/${report.topTotal}`);
  for (const t of report.byType) console.log(`${t.type}: ${t.full}/${t.total}`);
  console.log('\n=== RIGHE CHE DA SOLE SBLOCCANO PIÙ CARTE (sblocca / totale)');
  for (const p of report.unlocking) console.log(`${p.unlocks}/${p.count}\t${p.text}\t(es. ${p.example})`);
  console.log('\n=== RIGHE PIÙ COMUNI');
  for (const p of report.patterns) console.log(`${p.count}\t${p.text}\t(es. ${p.example})`);
  const dump = arg('dump');
  if (dump && mod.cardUnsupported) {
    // Una riga per carta non gestita: rank, nome, righe mancanti (per scegliere la prossima ondata).
    const rows: string[] = [];
    const hist = new Map<number, number>();
    for (const c of cards) {
      const un: string[] = mod.cardUnsupported(c);
      if (!un.length) continue;
      hist.set(un.length, (hist.get(un.length) ?? 0) + 1);
      rows.push([c.edhrecRank ?? '', c.name, ...un].join('\t'));
    }
    writeFileSync(dump, rows.join('\n'));
    console.log('\n=== CARTE PER NUMERO DI RIGHE MANCANTI');
    for (const [k, v] of [...hist].sort((a, b) => a[0] - b[0])) console.log(`${k}: ${v}`);
  }
  console.log('\n=== TOP-1000 NON GESTITE');
  for (const c of report.topMissing) console.log(`${c.rank}\t${c.name}\t${c.lines.join(' || ')}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
