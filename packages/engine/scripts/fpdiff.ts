/**
 * Per le carte lette in modo diverso fra main e branch: testo, e se prima/dopo erano gestite per intero.
 *
 *   node packages/engine/scripts/fpdiff.ts cards.json fp-base.tsv fp-branch.tsv base/packages/engine/src/index.ts
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [cardsPath, basePath, branchPath, baseEngine] = process.argv.slice(2);
const base = await import(pathToFileURL(resolve(baseEngine)).href);
const branch = await import('../src/index.ts');
const fp = (p: string) => new Map(readFileSync(p, 'utf8').split('\n').filter(Boolean).map((l) => { const [id, , h] = l.split('\t'); return [id, h] as const; }));
const a = fp(basePath);
const b = fp(branchPath);
const db = JSON.parse(readFileSync(resolve(cardsPath), 'utf8'));
const ok = (m: typeof branch, c: Parameters<typeof branch.cardUnsupported>[0]) => (m.cardUnsupported(c).length === 0 ? 'gestita' : 'non gestita');
// Prima il riassunto e le carte che erano già gestite (le possibili regressioni), poi tutte le altre.
const rows: { was: string; now: string; line: string }[] = [];
for (const c of db.cards) {
  if (a.get(c.id) === b.get(c.id)) continue;
  const text = (c.faces?.map((f: { oracleText?: string }) => f.oracleText ?? '').join(' // ') ?? c.oracleText ?? '').replace(/\n/g, ' ¶ ');
  const was = ok(base, c);
  const now = ok(branch, c);
  rows.push({ was, now, line: `CAMBIATA\t${c.name}\t${was} -> ${now}\t${text}` });
}
const count = (was: string, now: string) => rows.filter((r) => r.was === was && r.now === now).length;
console.log(`=== CAMBIATE: nuove ${count('non gestita', 'gestita')}, perse ${count('gestita', 'non gestita')}, già gestite ma lette in altro modo ${count('gestita', 'gestita')}, ancora non gestite ${count('non gestita', 'non gestita')}`);
const rank = (r: { was: string; now: string }) => (r.was !== 'gestita' ? 2 : r.now === 'gestita' ? 1 : 0);
for (const r of rows.sort((x, y) => rank(x) - rank(y))) console.log(r.line);
