/** Ondata 30, gruppo activated: sconti e limiti scritti sull'abilità stessa, abilità modali con altre frasi, tabelle dei dadi, emblemi doppi. */
import { cnt19, cond18, parseEffects, scriptFor } from '../abilities.ts';
import type { ActivatedAbility } from '../abilities.ts';
import { colorsOf, evalCountOf29, findPerm, gate9Open, log, permSpec18, rng, saveRng, st11 } from '../game.ts';
import { parseCost } from '../mana.ts';
import type { PlayerId } from '../types.ts';
import { subLine29 } from './w29-activated.ts';
import { castSpec16 } from '../game.ts';
import { group, number, nv, setObj } from './w29-spells-read.ts';
import { sentence } from './w29-spells.ts';
import { num, pls, step30 } from './w29-spells-run.ts';
import { REWRITTEN30 } from './w30-activated-costs.ts';
import { P, Q, compile30, early30, later, whole30 } from './w30-activated-pg.ts';
import { ACT30, defineCard, defineFirstLine } from './w30-reg-activated.ts';

interface Less { m: string; more?: boolean; k: 'turn' | 'if' | 'per' | 'tgt'; c?: string; sp?: string; two?: boolean }
type Ab30 = ActivatedAbility & { less30?: Less; col30?: string; allCol30?: boolean };
const COL: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
defineFirstLine((script, line, isSpell) => {
  if (isSpell) return false;
  let l = line;
  let less: Less | undefined, col: string | undefined, allCol = false;
  let m = /\.? This ability costs ((?:\{[^}]+\})+) (less|more) to activate (during your turn|if .+?|for each .+?|if it targets .+?)(?=\. |\.?$)/.exec(l);
  if (m) {
    const w = m[3];
    const b = { m: m[1], ...(m[2] === 'more' && { more: true }) };
    let q: RegExpExecArray | null;
    if (w === 'during your turn') less = { ...b, k: 'turn' };
    else if ((q = /^if it targets (?:an? (.+)|two (.+?)s( you control))$/.exec(w))) less = { ...b, k: 'tgt', sp: q[1] ?? `${q[2]}${q[3]}`, ...(q[2] && { two: true }) };
    else if ((q = /^for each (.+)$/.exec(w))) { const c = cnt19(`the number of ${q[1].replace(/^card in your hand$/, 'cards in your hand').replace(/^(\S+) you control$/, '$1s you control')}`) ?? cnt19(q[1]); if (!c) return false; less = { ...b, k: 'per', c: `c19:${JSON.stringify(c)}` }; }
    else { const c = cond18(w.slice(3)); if (!c) return false; less = { ...b, k: 'if', c }; }
    l = l.slice(0, m.index) + l.slice(m.index + m[0].length);
  }
  if ((m = /\.? Spend only (white|blue|black|red|green) mana on X\.?$/.exec(l))) { col = COL[m[1]]; l = l.slice(0, m.index); }
  if ((m = /\.? Spend only mana of the chosen color to activate this ability\.?$/.exec(l))) { allCol = true; l = l.slice(0, m.index); }
  if (!less && !col && !allCol) return false;
  if (!/["]$/.test(l)) l = `${l.replace(/\.$/, '')}.`;
  const b = /^[^:"]+: (.+)$/s.exec(l);
  if (b) REWRITTEN30.add(b[1]);
  const s = subLine29(l);
  if (!s || s.activated.length !== 1 || s.triggers.length || s.manaAbilities.length) return false;
  script.activated.push({ ...s.activated[0], text: line, ...(less && { less30: less }), ...(col && { col30: col }), ...(allCol && { allCol30: true }) } as Ab30);
  return true;
});
ACT30.cost = (state, perm, ab0, cost, targets, legal) => {
  const ab = ab0 as Ab30;
  if (ab.col30) { const base = parseCost(ab.mana).generic; for (let i = cost.generic; i > base; i--) cost.pips.push([ab.col30]); cost.generic = Math.min(cost.generic, base); }
  if (ab.allCol30) { const c = perm.chosenColor; if (c) { for (let i = cost.generic; i > 0; i--) cost.pips.push([c]); cost.generic = 0; } }
  const l = ab.less30;
  if (!l) return;
  const p = perm.controller;
  let k = 0;
  if (l.k === 'turn') k = state.active === p ? 1 : 0;
  else if (l.k === 'if') k = gate9Open(state, p, l.c!, perm) ? 1 : 0;
  else if (l.k === 'per') k = Math.max(0, evalCountOf29(state, p, l.c!, perm.obj));
  else { const xs = (targets ?? legal()).filter((t) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return !!x && permSpec18(x, l.sp!.replace(/ you control$/, '')) && (!/ you control$/.test(l.sp!) || x.controller === p); }); k = xs.length >= (l.two ? 2 : 1) ? 1 : 0; }
  const c = parseCost(l.m);
  for (let i = 0; i < k; i++) {
    if (l.more) { cost.generic += c.generic; continue; }
    cost.generic = Math.max(0, cost.generic - c.generic);
    for (const q of c.pips) { const j = cost.pips.findIndex((y) => y.length === q.length && y.every((z, n) => z === q[n])); if (j >= 0) cost.pips.splice(j, 1); }
  }
};

// ---------------------------------------------------------------------------------------------
// "Choose one. Activate only …" con i modi sotto; tabelle dei dadi
// ---------------------------------------------------------------------------------------------

const TABLES: { die: number; pre: string; rows: [number, number, string][] }[] = [];
const SEEN = new Map<string, number>();
defineCard((card, read) => {
  const f = card.faces?.[0];
  const text = f?.oracleText ?? card.oracleText;
  const nm = f?.name ?? card.name;
  const redo = (t: string) => read({ ...card, id: `${card.id}:w30`, oracleText: f ? card.oracleText : t, ...(f && { faces: [{ ...f, oracleText: t }, ...card.faces!.slice(1)] }) });
  // Modi.
  const mo = /(^|\n)([^\n:]+: )Choose one\. ([^\n]+)((?:\n• [^\n]+)+)/.exec(text);
  if (mo) {
    let modes = mo[4], tail = mo[3];
    const x = /^X is (the number of [^.]+)\.?/.exec(tail);
    if (x) { modes = modes.split('\n').map((l) => (/\bX\b/.test(l) ? l.replace(/\.$/, `, where X is ${x[1]}.`) : l)).join('\n'); tail = tail.slice(x[0].length).trim(); }
    const r = redo(text.slice(0, mo.index) + `${mo[1]}${mo[2]}Choose one —${modes}` + text.slice(mo.index + mo[0].length));
    if (r.unsupported.length) return undefined;
    const cost = mo[2].replaceAll(nm, '~').replace(/\bthis (?:creature|artifact|enchantment|land)\b/gi, '~');
    const ab = r.activated.find((a) => a.text.startsWith(cost)) ?? (r.activated.length === 1 ? r.activated[0] : undefined);
    if (!ab) return undefined;
    if (/^Activate only as a sorcery\.?$/.test(tail)) ab.sorcery = true;
    else if (/^Activate only once each turn\.?$/.test(tail)) ab.oncePerTurn = true;
    else if (tail) { const q = /^Activate only if (.+?)\.?$/.exec(tail.replaceAll(nm, '~').replace(/\bthis (?:creature|artifact|enchantment|land)\b/gi, '~')); const c = q && cond18(q[1]); if (!c || ab.requires10) return undefined; ab.requires10 = `g18:${c}`; }
    return r;
  }
  const d = /(^|\n)([^\n:]+: )([^\n]*?)(?:, then roll| ?Roll) a d20\.((?:\n\d+(?:—\d+)? \| [^\n]+)+)/.exec(text);
  if (d) {
    const rows = d[4].trim().split('\n').map((l) => { const q = /^(\d+)(?:—(\d+))? \| (?:[A-Z][^—.!]*! — )?(.+)$/.exec(l)!; return [Number(q[1]), Number(q[2] ?? q[1]), q[3].replaceAll(nm, '~').replace(/\bthis (?:creature|artifact|enchantment|land)\b/gi, '~')] as [number, number, string]; });
    const key = JSON.stringify([d[3], rows]);
    if (!SEEN.has(key)) { SEEN.set(key, TABLES.length); TABLES.push({ die: 20, pre: d[3].trim(), rows }); }
    const body = `Rolltable ${SEEN.get(key)}.`;
    REWRITTEN30.add(body);
    return redo(text.slice(0, d.index) + `${d[1]}${d[2]}${body}` + text.slice(d.index + d[0].length));
  }
  return undefined;
});
export const roll30 = (state: Parameters<typeof rng>[0], player: PlayerId, n: number) => { const g = rng(state); const v = 1 + g.int(n); saveRng(state, g); log(state, `${state.players[player].name} tira un d${n}: ${v}.`, player); return v; };
whole30(/^Rolltable (\d+)$/, (st, m) => {
  const t = TABLES[Number(m[1])];
  if (t.pre && !sentence(st, t.pre.replace(/\.$/, ''))) return false;
  P(st, Q('die', { n: t.die }));
  for (const [a, b, s] of t.rows) {
    const k = st.obj, p = st.perm;
    const body = later(st, s.replace(/\. Otherwise, /, '. Otherwise, '));
    st.obj = k; st.perm = p;
    if (!body?.length) return false;
    P(st, { op: 'if', c: { k: 'and', a: { k: 'cmp', a: { k: 'var', v: 'die' }, op: '>=', b: a }, b: { k: 'cmp', a: { k: 'var', v: 'die' }, op: '<=', b } }, t: body });
  }
  return true;
});

// ---------------------------------------------------------------------------------------------
// Emblemi con due abilità; sconti di un turno; pedine doppie
// ---------------------------------------------------------------------------------------------

early30(/^(You|Target player) gets? an emblem with ("[^"]+")(?: and ("[^"]+"))?$/, (st, m) => {
  if (m[1] === 'You' && !m[3]) return false;
  const out = [];
  for (const t of [m[2], m[3]].filter(Boolean)) { const e = parseEffects(`You get an emblem with ${t.replace(/\.?"$/, '."')}`); if (!e?.length || e.some((x) => x.kind !== 'emblem')) return false; out.push(...e); }
  if (m[1] === 'You') return P(st, { op: 'effp', pv: 'you', e: out });
  if (!sentence(st, 'Choose target player')) return false;
  return P(st, { op: 'effp', pv: st.ply, e: out });
});
interface Disc { p: PlayerId; t: number; until: 'turn' | 'next'; n: number; art?: boolean; cols?: string; sp?: string; next?: boolean; id: number }
ACT30.spell = (state, o) => {
  const l = st11(state).disc30 as Disc[] | undefined;
  if (!l?.length) return 0;
  return l.filter((d) => d.p === o.owner && (d.until === 'turn' ? d.t === state.turn : !(state.active === d.p && state.turn > d.t)) && (!d.cols || (colorsOf(o) as string[]).some((c) => d.cols!.includes(c))) && (!d.sp || castSpec16(o, d.sp)))
    .reduce((n, d) => n + (d.art ? state.battlefield.filter((x) => x.controller === d.p && permSpec18(x, 'artifact')).length : d.n), 0);
};
step30('disc', (r, s) => {
  for (const p of pls(r, s.pv ?? 'you')) {
    const id = r.state.nextId++;
    ((st11(r.state).disc30 ??= []) as Disc[]).push({ p, t: r.state.turn, until: s.until ?? 'turn', n: s.n === undefined ? 0 : num(r, s.n), ...(s.art && { art: true }), ...(s.cols && { cols: s.cols }), ...(s.sp && { sp: s.sp }), id });
    if (s.next) r.c.q.unshift(Q('late', { w: 'cast', who: true, until: 'turn', now: true, ...(s.sp && { sp: s.sp }), steps: [Q('undisc', { id })] }));
    log(r.state, `${r.state.players[p].name}: le prossime magie costano meno.`, p);
  }
});
step30('undisc', (r, s) => { st11(r.state).disc30 = ((st11(r.state).disc30 ?? []) as Disc[]).filter((d) => d.id !== s.id); });
early30(/^Spells you cast this turn that are (white|blue|black|red|green) and\/or (white|blue|black|red|green) cost \{X\} less to cast, where X is (.+)$/, (st, m) => { const n = number(st, m[3]); return n !== undefined && P(st, Q('disc', { cols: COL[m[1]] + COL[m[2]], n })); });
early30(/^The next (?:(.+?) )?spell you cast this turn has affinity for artifacts$/, (st, m) => P(st, Q('disc', { art: true, next: true, ...(m[1] && { sp: m[1] }) })));
early30(/^Until your next turn, instant, sorcery, and planeswalker spells that player casts cost \{2\} less to cast$/, (st) => !!st.ply && P(st, Q('disc', { pv: st.ply, n: 2, sp: 'instant or sorcery or planeswalker', until: 'next' })));
ACT30.tokens = (state, player) => 2 ** ((st11(state).tokx30 ?? []) as { p: PlayerId; t: number }[]).filter((x) => x.p === player && x.t === state.turn).length;
early30(/^Until end of turn, if one or more tokens would be created under your control, twice that many of those tokens are created instead$/, (st) => P(st, Q('tokx')));
step30('tokx', (r) => { ((st11(r.state).tokx30 ??= []) as object[]).push({ p: r.player, t: r.state.turn }); log(r.state, `${r.state.players[r.player].name}: le pedine create in questo turno raddoppiano.`, r.player); });
void group; void nv; void setObj; void compile30; void scriptFor;
