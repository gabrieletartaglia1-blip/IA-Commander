// Temporaneo: riassume un .cpuprofile (funzioni con più tempo proprio e incluso).
import { readFileSync, readdirSync } from 'node:fs';
const dir = process.argv[2];
const f = readdirSync(dir).filter((x) => x.endsWith('.cpuprofile')).sort().at(-1);
const p = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'));
const nodes = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map();
for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const dt = new Map();
p.samples.forEach((s, i) => dt.set(s, (dt.get(s) ?? 0) + p.timeDeltas[i]));
const key = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').at(-1)}:${n.callFrame.lineNumber + 1}`;
const self = new Map(), inc = new Map();
let tot = 0;
for (const [id, t] of dt) {
  tot += t;
  const k = key(nodes.get(id));
  self.set(k, (self.get(k) ?? 0) + t);
  const seen = new Set();
  for (let j = id; j !== undefined; j = parent.get(j)) { const kk = key(nodes.get(j)); if (!seen.has(kk)) { seen.add(kk); inc.set(kk, (inc.get(kk) ?? 0) + t); } }
}
const show = (m, n, l) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).forEach(([k, v]) => console.log(`PROF ${l} ${(v / tot * 100).toFixed(1)}% ${(v / 1e6).toFixed(1)}s ${k}`));
show(self, 30, 'self');
show(inc, 50, 'incl');
