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
for (const c of db.cards) {
  if (a.get(c.id) === b.get(c.id)) continue;
  const text = (c.faces?.map((f: { oracleText?: string }) => f.oracleText ?? '').join(' // ') ?? c.oracleText ?? '').replace(/\n/g, ' ¶ ');
  console.log(`CAMBIATA\t${c.name}\t${ok(base, c)} -> ${ok(branch, c)}\t${text}`);
}
