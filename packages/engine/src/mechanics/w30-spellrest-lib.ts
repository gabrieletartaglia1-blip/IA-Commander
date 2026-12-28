/**
 * Ondata 30, istantanei e stregonerie senza bersagli: programmi scritti a mano per singole carte.
 *
 * `P(nome, …pezzi)` dice cosa fa una carta con gli stessi passi di w29-spells-run.ts. Un pezzo è una frase (la legge
 * w29-spells.ts, con i pronomi del caso), un passo, o `run(f)`: un pezzo di TypeScript eseguito durante la risoluzione.
 * Le righe d'effetto della carta diventano una riga `@P n`; parole chiave e costi restano com'erano.
 *
 * Nei passi si può scrivere in breve: `g: 'creature you control'`, `n: 'size:v'`, `c: 'you control a Forest'`, e
 * `$o`, `$p`, `$r`, `$w` per l'ultimo oggetto, l'ultimo giocatore, il resto delle carte rivelate e l'ultima azione.
 */
import type { Card } from '@iac/cards';
import { cur29, parseEffects } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { bag } from '../game.ts';
import { X_N } from '../text.ts';
import { c9, defineCard, defineCleared30, defineEffect, defineMano30, defineWhole, effectDef, groupOn30, quiet29 } from './w30-reg-spellrest.ts';
import { addTgt, cond, fork, group, number, pred, setObj, usesX, verb } from './w29-spells-read.ts';
import type { Ref, St } from './w29-spells-read.ts';
import { inner, sentence } from './w29-spells.ts';
import { INNER } from './w29-spells-run.ts';
import type { Run, Step } from './w29-spells-run.ts';
import { delay29 } from './w29-triggers-lib.ts';
import { TEXTS30 } from './w30-spellrest-texts.ts';

/** Un passo scritto in breve: i campi vengono completati da `norm`. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type S = Record<string, any>;
export type Item = string | S;
type Fn = (r: Run, s: S) => void;

const FNS = new Map<string, Fn>();
INNER.fn30 = (r, s) => FNS.get(s.f)?.(r, s);
/** Un pezzo di codice da eseguire: `r` è il programma in corso. */
export const run = (f: Fn): S => ({ op: 'fn30', F: f });
/** Un pezzo di codice richiamabile per nome (`{ op: 'fn30', f: 'ancora:<nome>' }`). */
export const def = (nome: string, f: Fn): void => { FNS.set(`ancora:${nome}`, f); };
/** Da un `run`: esegui questi passi (già completi) subito dopo. */
export const next = (r: Run, ...steps: S[]): void => { r.c.q.unshift(...(steps as Step[])); };

const DELAY = 'delay30';
INNER[DELAY] = (r, s) => {
  delay29(r.state, { w: s.w, p: s.pv ? r.c.p[s.pv]?.[0] ?? r.player : r.player, src: r.source, e: [c9('ctx30', { s: JSON.stringify({ t: s.t, o: r.c.o, p: r.c.p, n: r.c.n, s: r.c.s, x: r.c.x }) })], text: `${r.source.card.name}: effetto rimandato` });
};
/** Dà un nome all'ultimo oggetto (o giocatore, o "this way"): serve alle frasi che vengono dopo. */
export const as = (v: string, kind: Ref['kind'], one = false, verbo?: string): S => ({ nome: v, kind, one, verbo });

interface Opt { on?: RegExp; mode?: number; rw?: [RegExp, string][] }
interface Prog { name: string; i: number; o: Opt; items: Item[] }
/** L'impronta di un testo. */
export const hash30 = (t: string): number => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const PROGS = new Map<number, Prog>();
const SERIE = new Map<string, number>();
export const BYNAME = new Map<string, Prog[]>();

export function add(name: string, o: Opt, items: Item[], carta = true): Prog {
  // Il numero non dipende dall'ordine dei file: può finire nel testo di un emblema salvato.
  const n = (SERIE.get(name) ?? 0) + 1;
  SERIE.set(name, n);
  const p: Prog = { name, i: hash30(`${name}#${n}`), o, items };
  let k = 0;
  const walk = (x: unknown): void => {
    if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') {
      const s = x as S;
      if (typeof s.F === 'function') { s.f = `${name}#${n}#${k++}`; FNS.set(s.f, s.F); if (s.F.name && s.F.name !== 'F') FNS.set(`ancora:${s.F.name}`, s.F); delete s.F; }
      Object.values(s).forEach(walk);
    }
  };
  walk(items);
  if (PROGS.has(p.i)) throw new Error(`Numero già usato: ${name}`);
  PROGS.set(p.i, p);
  if (carta) { BYNAME.set(name, [...(BYNAME.get(name) ?? []), p]); defineCleared30(name); defineMano30(name); }
  return p;
}
/** Tutte le righe d'effetto della carta. */
export const P = (name: string, ...items: Item[]) => add(name, {}, items);
/** Solo le righe che corrispondono a `on` (di seguito). */
export const PL = (name: string, on: RegExp, ...items: Item[]) => add(name, { on }, items);
/** Il modo numero `mode` (da 1) di una magia modale. */
export const PM = (name: string, mode: number, ...items: Item[]) => add(name, { mode }, items);
/** Un'abilità che si innesca mentre la magia è nel cimitero: la riga che corrisponde a `on` diventa `teste`, ognuna con lo stesso programma. */
export const GY = (name: string, on: RegExp, teste: string[], ...items: Item[]) => {
  const p = add(name, {}, items, false);
  RW(name, [on, teste.map((h) => `${h}, @G ${p.i}.`).join('\n')]);
};
/** Il testo riscritto con parole che il motore conosce. */
export const RW = (name: string, ...rw: [RegExp, string][]) => add(name, { rw }, []);

// ————— Completare i passi —————

const STR = /^\$([oprwsc])$/;
const NUMK = new Set(['n', 'max', 'min', 'x', 'times', 'life', 'tot']);
export class Bad extends Error {}
const bad = (w: string): never => { throw new Bad(w); };
function ref(st: St, k: string): string {
  const v = k === 'o' ? st.obj?.v : k === 'p' ? st.ply : k === 'r' ? st.rest : k === 'w' ? st.way?.v : k === 's' ? st.shown : st.card?.v;
  return v ?? bad(`$${k}`);
}
export function numOf(st: St, s: string): unknown {
  const m = /^(size|pw|th|mv|ctr|var|life|hand|names|colors|psize|poison|cnt|gs|half|halfd):(.+)$/.exec(s);
  if (s === 'x') return { k: 'x' };
  if (!m) return number(st, s) ?? bad(`numero: ${s}`);
  const v = m[2].replace(/^\$([oprwsc])$/, (_x, k: string) => ref(st, k));
  if (/^half/.test(m[1])) return { ...(numOf(st, v) as object), half: m[1] === 'half' ? 'up' : 'down' };
  if (m[1] === 'gs') return { k: 'gsize', g: group(st, v) ?? bad(`gruppo: ${v}`) };
  if (/^(?:life|hand|psize|poison)$/.test(m[1])) return { k: m[1], pv: v };
  return { k: m[1], v };
}
function eff(e: string): Effect[] {
  const x = parseEffects(/[."]$/.test(e) ? e : `${e}.`);
  return x?.length ? x : bad(`effetto: ${e}`);
}
/** I riferimenti (`$p`…) dentro i gruppi. */
const espandi = (st: St, o: S): S => Object.fromEntries(Object.entries(o).map(([k, v]) => { const r = typeof v === 'string' ? STR.exec(v) : null; return [k, r ? ref(st, r[1]) : v]; }));
export function norm(st: St, s0: S): S {
  const s: S = { ...s0 };
  if (Array.isArray(s.g)) s.g = [s.g[0], espandi(st, s.g[1])];
  else if (s.g && typeof s.g === 'object') s.g = espandi(st, s.g);
  const card = /^(?:zsel|zpick|until|cast)$/.test(s.op);
  if (Array.isArray(s.from)) s.from = s.from.map((f: string) => { const r = STR.exec(f); return r ? ref(st, r[1]) : f; });
  for (const [k, v] of Object.entries(s)) {
    if (typeof v === 'string') {
      const r = STR.exec(v);
      if (r) { s[k] = ref(st, r[1]); continue; }
      if (k === 'g') s.g = group(st, v, card || /\bcards?\b/.test(v)) ?? bad(`gruppo: ${v}`);
      else if (k === 'e' && s.op === 'effp') s.e = eff(v);
      else if (k === 'e' && s.op === 'dop') s.e = eff(v);
      else if (k === 'e' && s.op === 'do') s.e = (v.includes('#') ? verb((n) => v.replace('#', n)) : pred(v)) ?? bad(`predicato: ${v}`);
      else if (k === 'c' && (s.op === 'if' || s.op === 'pset')) s.c = cond(st, v) ?? bad(`condizione: ${v}`);
      else if (NUMK.has(k) && !(k === 'n' && s.op === 'log')) s[k] = numOf(st, v);
    } else if ((k === 't' || k === 'body' || (k === 'e' && s.op !== 'effp' && s.op !== 'do' && s.op !== 'dop')) && Array.isArray(v)) s[k] = steps(st, v);
    else if (k === 'c' && (s.op === 'if' || s.op === 'pset') && v && typeof v === 'object' && !Array.isArray(v)) s.c = condOf(st, v);
    else if (NUMK.has(k) && v && typeof v === 'object') s[k] = deepNum(st, v);
    else if (k === 'g' && v && typeof v === 'object' && Array.isArray(v.q)) s.g = { ...v, q: v.q.map((q: unknown[]) => [q[0], q[1], typeof q[2] === 'string' ? numOf(st, q[2]) : q[2]]) };
    else if (k === 'g' && Array.isArray(v)) { const g = group(st, v[0], card || /\bcards?\b/.test(v[0])) ?? bad(`gruppo: ${v[0]}`); s.g = { ...g, ...v[1], ...((g.q || v[1].q) && { q: [...(g.q ?? []), ...(v[1].q ?? []).map((q: unknown[]) => [q[0], q[1], typeof q[2] === 'string' ? numOf(st, q[2]) : q[2]])] }) }; }
  }
  if (s.emb) {
    delete s.emb;
  }
  if (s.op === 'effp' || s.op === 'dop') {
    s.pv ??= 'you';
    if (s.x === undefined && usesX(s.e)) s.x = { k: 'x' };
  }
  if (s.op === 'do' && s.x === undefined && usesX(s.e)) s.x = { k: 'x' };
  return s;
}
function deepNum(st: St, v: S): S {
  const o: S = { ...v };
  for (const k of ['a', 'b']) if (typeof o[k] === 'string') o[k] = numOf(st, o[k]); else if (o[k] && typeof o[k] === 'object') o[k] = deepNum(st, o[k]);
  if (typeof o.g === 'string') o.g = group(st, o.g) ?? bad(`gruppo: ${o.g}`);
  return o;
}
function condOf(st: St, c: S): S {
  const o = { ...c };
  for (const k of ['a', 'b', 'c']) if (typeof o[k] === 'string' && o.k !== 'cnt' && o.k !== 'spent') o[k] = /^(?:cmp)$/.test(o.k) ? numOf(st, o[k]) : cond(st, o[k]) ?? bad(`condizione: ${o[k]}`); else if (o[k] && typeof o[k] === 'object') o[k] = o.k === 'cmp' ? deepNum(st, o[k]) : condOf(st, o[k]);
  if (typeof o.g === 'string') o.g = group(st, o.g, /\bcards?\b/.test(o.g)) ?? bad(`gruppo: ${o.g}`);
  return o;
}
/** Passi dentro altri passi: anche qui si possono scrivere frasi. */
function steps(st: St, items: Item[]): Step[] {
  const out: Step[] = [];
  for (const it of items) {
    if (typeof it === 'string') { const b = inner(st, it.replace(/\.$/, '')); out.push(...(b ?? bad(`frase: ${it}`))); continue; }
    if (it.nome) { name(st, it); continue; }
    out.push(norm(st, it) as Step);
  }
  return out;
}
function name(st: St, a: S) {
  if (a.kind === 'player') { st.ply = a.nome; return; }
  setObj(st, { v: a.nome, one: a.one, kind: a.kind });
  if (a.kind === 'card') st.rest = st.shown = a.nome;
  if (a.verbo) st.way = { v: a.nome, verb: a.verbo };
}

/** Il programma di una carta, o l'errore che lo ferma (per i controlli). */
export function build(p: { items: Item[] }, text: string): Effect[] {
  const st: St = { tg: [], steps: [], i: 0, text };
  for (const it of p.items) {
    if (typeof it === 'string') {
      for (const s of it.split(/(?<=\.)\s+(?=[A-Z~"])/)) if (!sentence(st, s.replace(/\.$/, ''))) bad(`frase: ${s}`);
    } else if (it.nome) name(st, it);
    else if (it.tgt31) { const v = addTgt(st, it.tgt31, it.target, !!it.good); st.steps.push({ op: 'fn30', f: 'ancora:nome31', da: v, v: it.v } as never); }
    else { const c = fork(st); st.steps.push(norm(st, it) as Step); void c; }
  }
  const cc = cur29();
  const x = /\{X\}/.test(`${cc?.manaCost ?? ''}${cc?.faces?.[0]?.manaCost ?? ''}`);
  if (!x) for (const t of st.tg) delete (t as { n?: number }).n;
  return [...st.tg, c9('pg29', { s: JSON.stringify(st.steps), ...(x && { n: X_N }), ...(st.tg.length > 0 && { m: 1 }) })];
}

/** L'impronta del testo: se la carta cambia testo, il programma scritto per quello vecchio non vale più. */
/** L'impronta senza il testo di richiamo tra parentesi. */
export const impronta = (c: Card): number => hash30(faceText(c).replace(/ *\([^)]*\)/g, '').replace(/ +$/gm, ''));
export const faceText = (c: Card): string => c.faces?.[0]?.oracleText ?? c.oracleText;
/** Carte in cui un solo programma copre più righe (da rileggere a mano). */
export const PIU = new Map<string, string>();
const FAIL = new Map<string, string>();
/** Gli errori di lettura dei programmi (per i controlli a mano). */
export const failures30 = (): Map<string, string> => FAIL;

defineWhole((s) => {
  const m = /^@P (\d+)\.?$/.exec(s);
  const p = m && PROGS.get(Number(m[1]));
  const c = cur29();
  if (!p || !c) return undefined;
  return quiet29(() => { try { return build(p, faceText(c)); } catch (e) { FAIL.set(p.name, String(e)); if (e instanceof Bad) return undefined; throw e; } });
});

/** Righe che non sono effetti della magia: parole chiave, costi, permessi. */
const KEEP = /^(?:@C \d|(?:Flashback|Escape|Kicker|Buyback|Cycling|Overload|Madness|Suspend|Foretell|Escalate|Entwine|Strive|Replicate|Splice|Affinity|Bargain|Casualty|Gift|Teamwork|Freerunning|Sneak|Spectacle|Surge|Prowl|Jump-start|Aftermath|Fuse|Convoke|Delve|Improvise|Cascade|Storm|Rebound|Retrace|Epic|Cipher|Conspire|Demonstrate|Awaken|Multikicker|Undaunted|Miracle|Harmonize|Plot|Mayhem|Warp|Cleave|Basic landcycling|\w+cycling|Split second|Devoid|Ascend|Paradigm|Changeling|Exhaust|Assist|Compleated|Emerge|Dredge|Phasing|Gravestorm|Reinforce|Haunt|Evidence)\b|.*@G \d|(?:When|Whenever|At the beginning|\{|Tap |Sacrifice )[^\n]*from your graveyard to your hand|This spell (?:costs|can't)|As an additional cost|Cast this spell only|You may cast this spell|When you cast this spell|If this spell would|X can't be 0|.*\brather than pay this spell's mana cost)/;
/** "As an additional cost …, you may blight 1 / pay {2}{R}": è un potenziamento. */
function opzionale(t: string): string | undefined {
  const m = /^As an additional cost to cast this spell, you may (?:(pay) ((?:\{[^}X]+\})+)|(collect evidence \d+|blight \d+|sacrifice an? [^.]+))\.(?: \([^)]*\))?$/m.exec(t);
  if (!m) return undefined;
  return t.replace(m[0], m[1] ? `Kicker ${m[2]}` : `Kicker—${m[3].charAt(0).toUpperCase()}${m[3].slice(1)}.`)
    .replace(/\b([Ii])f (?:evidence was collected|this spell's additional cost was paid|this spell was blighted|the additional cost was paid|that cost was paid|you blighted|you paid the additional cost)\b/g, '$1f this spell was kicked');
}
defineCard((card, read) => {
  const t = groupOn30('spellrest') && !card.id.includes(':p30') ? opzionale(faceText(card)) : undefined;
  return t && /if this spell was kicked/i.test(t) ? read({ ...card, id: `${card.id}:opz`, oracleText: t, ...(card.faces?.length && { faces: [{ ...card.faces[0], oracleText: t }, ...card.faces.slice(1)] }) }) : undefined;
});
defineCard((card, read) => {
  if (!groupOn30('spellrest')) return undefined;
  const nome = card.faces?.[0]?.name ?? card.name;
  const ps = BYNAME.get(card.name) ?? BYNAME.get(nome);
  if (!ps || card.id.includes(':p30')) return undefined;
  const text = faceText(card);
  if (TEXTS30[ps[0].name] !== undefined && TEXTS30[ps[0].name] !== impronta(card)) return undefined;
  let t = text;
  for (const p of ps) for (const [a, b] of p.o.rw ?? []) { if (!a.test(t)) { FAIL.set(p.name, `riscrittura: ${a}`); return undefined; } t = t.replace(a, b); }
  t = opzionale(t) ?? t;
  const done = new Set<number>();
  let k = 0;
  const lines = t.split('\n').flatMap((l) => {
    const clean = l.replace(/ ?\([^)]*\)/g, '').trim();
    if (!clean) return [];
    if (/^[•+]/.test(clean)) { k++; const p = ps.find((x) => x.o.mode === k); if (p) return [`${/^\+ /.test(clean) ? clean.replace(/^(\+ .+? — ).*$/, '$1') : /^(• [^—.]+ — \{[^—]+ — )/.exec(clean)?.[1] ?? '• '}@P ${p.i}`]; return [l]; }
    const p = ps.find((x) => !x.o.rw && x.o.mode === undefined && (x.o.on ? x.o.on.test(clean) : !KEEP.test(clean.split(card.name).join('this spell').split(nome).join('this spell'))));
    if (!p) return [l];
    if (done.has(p.i)) { PIU.set(ps[0].name, text); return []; }
    done.add(p.i);
    return [`@P ${p.i}`];
  });
  const out = lines.join('\n');
  const c: Card = { ...card, id: `${card.id}:p30`, oracleText: out, ...(card.faces?.length && { faces: [{ ...card.faces[0], oracleText: out }, ...card.faces.slice(1)] }) };
  const s = read(c);
  if (s.unsupported.length && !FAIL.has(ps[0].name)) FAIL.set(ps[0].name, `scoperte: ${s.unsupported.join(' ¶ ')}`);
  return s;
});
export { X_N };

/** Riprende un programma rimandato, con le cose che erano già state scelte. */
defineEffect({
  id: 'ctx30',
  resolve: ({ state, player, source, e, item }) => {
    const d = JSON.parse(String(e.s)) as { t: Step[]; o: Record<string, number[]>; p: Record<string, number[]>; n: Record<string, number>; s: Record<string, string>; x: number };
    bag(source).pg29 = { q: [], o: d.o, p: d.p, n: d.n, s: d.s, lk: {}, x: d.x } as never;
    return effectDef('pg29')!.resolve({ state, player, source, item, target: undefined, e: { kind: 'c9', id: 'pg29', s: JSON.stringify(d.t), m: 1, n: d.x } as never });
  },
});

// ————— Scritture brevi —————

type N = number | string | S;
type Range = N | [N, N];
type G = string | S | [string, S];
const mm = (n: Range) => (Array.isArray(n) ? { min: n[0], max: n[1] } : { min: n, max: n });
/** Tutti i permanenti di un gruppo. */
export const sel = (v: string, g: G): S => ({ op: 'sel', v, g });
/** Scegli permanenti (`by`: chi sceglie; `harm`: gli succede qualcosa di male). */
export const pick = (v: string, g: G, n: Range = 1, o: S = {}): S => ({ op: 'pick', v, g, ...mm(n), ...o });
/** Scegli carte da una zona (`pv`: di chi; `by`: chi sceglie). */
export const zp = (v: string, z: string, g: G, n: Range = 1, o: S = {}): S => ({ op: 'zpick', v, z, g, ...mm(n), pv: 'you', ...o });
/** Tutte le carte di una zona. */
export const zs = (v: string, z: string, g: G = 'card', pv = 'you'): S => ({ op: 'zsel', v, z, g, pv });
/** Scegli fra le carte dell'insieme `from`. */
export const among = (v: string, from: string, g: string, n: Range = 1, o: S = {}): S => ({ op: 'zpick', v, z: 'any', pv: '*', g: [g, { of: from }], ...mm(n), ...o });
export const mv = (v: string, to: string, o: S = {}): S => ({ op: 'move', v, to, ...(to === 'bf' && { ctl: 'you' }), ...o });
export const filt = (v: string, from: string, o: S = {}): S => ({ op: 'filt', v, from, ...o });
export const top = (v: string, n: N = 1, o: S = {}): S => ({ op: 'top', v, n, pv: 'you', ...o });
/** Un effetto detto a un giocatore ("Draw two cards"). */
export const ef = (e: string | Effect[], o: S = {}): S => ({ op: 'effp', e, ...o });
/** Un predicato ("gets +1/+1 until end of turn") o un verbo ("Tap #") su un insieme. */
export const to = (v: string, e: string, o: S = {}): S => ({ op: 'do', v, e, ...o });
export const iff = (c: string | S, t: Item[], e?: Item[]): S => ({ op: 'if', c, t, ...(e && { e }) });
export const may = (txt: string, t: Item[], o: S = {}): S => ({ op: 'may', txt, t, ...o });
export const all = (out = 'tutti'): S => ({ op: 'pset', out, w: 'all' });
export const opp = (out = 'avv'): S => ({ op: 'pset', out, w: 'opp' });
/** Per ogni giocatore di `pv` (dentro si chiama `pc`). */
export const forp = (pv: string, ...body: Item[]): S => ({ op: 'forp', pv, as: 'pc', body });
export const fore = (v: string, ...body: Item[]): S => ({ op: 'for', v, as: 'it', body });
export const shuf = (pv = 'you'): S => ({ op: 'shuf', pv });
export const let_ = (v: string, n: N): S => ({ op: 'let', v, n });
export const join = (v: string, ...from: string[]): S => ({ op: 'join', v, from });
export const later = (w: 'end' | 'myEnd' | 'eoc' | 'upkeep' | 'myUpkeep', t: Item[], pv?: string): S => ({ op: 'delay30', w, t, ...(pv && { pv }) });
export const cmp = (a: N, op: string, b: N): S => ({ k: 'cmp', a, op, b });
export const some = (v: string, g?: string, min = 1): S => ({ k: 'some', v, ...(g && { g }), min });
export const no = (c: string | S): S => ({ k: 'not', c });
export const say = (t: string): S => ({ op: 'log', t });
/** Fino a fine turno, fino alla fine del tuo prossimo turno, fino al tuo prossimo turno. */
type Dur = 'eot' | 'next' | 'until';
/** Una regola che dura fino a fine turno (o fino al tuo prossimo turno): un emblema a tempo. */
/** I testi degli emblemi, per controllare che si leggano tutti (vedi i test). */
export const EMBLEMI: string[] = [];
export const emb = (text: string, dur: Dur = 'eot', o: S = {}): S => (EMBLEMI.push(text), { op: 'effp', emb: text, e: [{ kind: 'emblem', text, who: 'you', ...(dur === 'eot' ? { eot23: true } : dur === 'next' ? { nt24: true } : { unt30: true }) } as Effect], ...o });
/** Come `emb`, ma per un innesco ("Whenever a creature dies") il cui effetto è un programma. */
export const embP = (nome: string, head: string, dur: Dur, ...items: Item[]): S => emb(`${head}, @P ${add(nome, {}, items, false).i}.`, dur);
/** Uno scudo contro il danno fino a fine turno (vedi w29-activated-prevent.ts); `poi`: cosa succede ogni volta che previene ("$fonte", "padrone", `var:prev`). */
export const scudo = (sh: S, ...poi: Item[]): S => ({ op: 'scudo30', sh, ...(poi.length && { t: poi }) });
INNER.scudo30 = (r, s) => {
  const sh = { ...s.sh, ...(s.t && { then30: JSON.stringify({ t: s.t, o: r.c.o, p: r.c.p, n: r.c.n, src: r.source.id, nome: r.source.card.name }) }) };
  if (sh.nx) { sh.n = r.c.x; delete sh.nx; }
  next(r, { op: 'effp', pv: 'you', e: [c9('shield29', { s: JSON.stringify(sh), ...(sh.n !== undefined && { n: sh.n }) })] });
};
/** La magia va in esilio invece che nel cimitero. */
export const exself: S = { op: 'effp', e: [c9('exSelf20')] };
export const tuck: S = { op: 'effp', e: [c9('selfTuck22', { m: 0 })] };
export const bounceSelf: S = { op: 'effp', e: [{ kind: 'returnSelfToHand' } as Effect] };
