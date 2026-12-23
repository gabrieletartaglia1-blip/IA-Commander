/** Ondata 30, inneschi su sé stesse: "you may <costo>. If you do, …", "… unless you <costo>", e i costi letti a parole. */
import { cap, cond, count, group, nv, number, perms, pronoun, word } from './w30-trigself-lib.ts';
import type { St } from './w29-spells-read.ts';
import type { Num, Step } from './w29-spells-run.ts';
import { inner, trule30, sentence } from './w29-spells.ts';
import { did, fx } from './w30-trigself-read.ts';

const N0: Record<string, number> = { a: 1, an: 1, another: 1 };
const nOf = (w: string): number | undefined => N0[w] ?? (typeof word(w) === 'number' ? (word(w) as number) : undefined);
export interface Cost30 { can: object[]; steps: Step[] }
/** Un costo a parole ("pay {2} and sacrifice a creature") fatto da `pv`; lascia in `st.way` che cosa è stato speso. */
export function cost30(st: St, s0: string, pv = 'you'): Cost30 | undefined {
  const s = s0.trim();
  const two = /^(pay (?:\{[^}]+\})+|discard a card|sacrifice it|exile it) and (.+)$/.exec(s);
  if (two) { const a = cost30(st, two[1], pv), b = a && cost30(st, two[2], pv); return a && b && { can: [...a.can, ...b.can], steps: [...a.steps, ...b.steps] }; }
  let m: RegExpExecArray | null;
  const P = pv === 'you' ? {} : { pv };
  if ((m = /^pay ((?:\{E\})+)$/.exec(s)) || (m = /^pay (\w+) \{E\}$/.exec(s))) { const n: Num | undefined = m[1][0] === '{' ? m[1].length / 3 : nOf(m[1]); st.way = { v: '-', verb: 'paid' }; return n === undefined ? undefined : { can: [{ k: 'energy', n }], steps: [fx('payE', { n, ...P })] }; }
  if (/^pay one or more \{E\}$/.test(s)) { st.way = { v: '-', verb: 'paid' }; return { can: [{ k: 'energy', n: 1 }], steps: [fx('chooseX', { e: true, lo: 1 }), fx('payE', { n: { k: 'x' } })] }; }
  if ((m = /^pay ((?:\{[^}]+\})+)$/.exec(s))) {
    st.way = { v: '-', verb: 'paid' };
    if (/\{E\}/.test(m[1])) return undefined;
    if (/\{X\}/.test(m[1])) return { can: [{ k: 'mana', m: m[1] }], steps: [fx('chooseX', { m: m[1], ...P }), fx('payMana', { m: m[1], x: true, ...P })] };
    return { can: [{ k: 'mana', m: m[1] }], steps: [fx('payMana', { m: m[1], ...P })] };
  }
  if ((m = /^pay ((?:\{[^}X]+\})+) (?:any number of times|up to (two|three|four) times)$/.exec(s))) { st.way = { v: '-', verb: 'paid' }; return { can: [{ k: 'mana', m: m[1] }], steps: [fx('chooseX', { m: m[1], times: true, lo: 1, ...(m[2] && { top: nOf(m[2]) }) })] }; }
  if ((m = /^pay any amount of \{([WUBRG])\}$/.exec(s))) { const c = `{${m[1]}}`; st.way = { v: '-', verb: 'paid' }; return { can: [{ k: 'mana', m: c }], steps: [fx('chooseX', { m: c, times: true, lo: 1 })] }; }
  if ((m = /^pay (\w+) life$/.exec(s)) && word(m[1]) !== undefined && m[1] !== 'X') { const n = word(m[1])!; st.way = { v: '-', verb: 'paid' }; return { can: [{ k: 'life', n }], steps: [fx('payLife', { n, ...P })] }; }
  if ((m = /^pay (?:an amount of life|life) equal to (.+)$/.exec(s))) { const n = number(st, m[1]); st.way = { v: '-', verb: 'paid' }; return n === undefined ? undefined : { can: [{ k: 'life', n }], steps: [fx('payLife', { n, ...P })] }; }
  if ((m = /^pay an amount of \{E\}\s+equal to (.+)$/.exec(s))) { const n = number(st, m[1]); if (n === undefined) return undefined; st.way = { v: '-', verb: 'paid' }; return { can: [{ k: 'energy', n }], steps: [fx('payE', { n, ...P })] }; }
  if ((m = /^collect evidence (\d+|X)$/.exec(s)) && m[1] !== 'X') { st.way = { v: '-', verb: 'paid' }; return { can: [{ k: 'evid', n: Number(m[1]) }], steps: [fx('evidence', { n: Number(m[1]) })] }; }
  if (s === 'forage') { st.way = { v: '-', verb: 'paid' }; return { can: [{ k: 'forage' }], steps: [fx('forage')] }; }
  if (/^discard (?:your hand|all the cards in your hand)$/.test(s)) { const v = nv(st); st.way = { v, verb: 'discarded' }; st.card = { v, one: false, kind: 'card' }; st.hist = st.hist ?? []; return { can: [{ k: 'hand' }], steps: [fx('discHand', { out: v })] }; }
  if (/^sacrifice (?:~|it)$/.test(s) && (s.endsWith('~') || st.obj?.v === 'me')) { st.way = { v: 'sacd', verb: 'sacrificed' }; return { can: [{ k: 'me' }], steps: [fx('sacv', { v: 'me' })] }; }
  if (/^exile (?:~|it)$/.test(s) && (s.endsWith('~') || st.obj?.v === 'me')) { st.way = { v: 'me', verb: 'exiled' }; return { can: [], steps: [{ op: 'move', v: 'me', to: 'exile' }] }; }
  if (/^return (?:~|it) to its owner's hand$/.test(s) && (/~/.test(s) || st.obj?.v === 'me')) { st.way = { v: 'me', verb: 'returned' }; return { can: [{ k: 'me' }], steps: [{ op: 'move', v: 'me', to: 'hand' }] }; }
  if ((m = /^remove (an?|one) (?:([+-]1\/[+-]1|[a-z]+) )?counter from (an? .+ you control)$/.exec(s))) {
    const g = group(st, m[3].replace(/^an? /, ''));
    if (!g) return undefined;
    const a = nv(st), v = nv(st);
    st.way = { v, verb: 'removed' };
    return { can: [{ k: 'conCtr', g, ctr: m[2] }], steps: [fx('conCtr', { v: a, g, k: m[2] }), { op: 'pick', v, g: { sp: '', of: a }, min: 1, max: 1, harm: true, txt: 'da quale togli un segnalino?' }, fx('unctr', { v, n: 1, k: m[2] })] };
  }
  // Sacrificare, scartare, esiliare dal cimitero, rivelare: chi paga sceglie.
  if ((m = /^sacrifice (an?|another|one|two|three|four|any number of|one or more|up to \w+) (.+?)(?: of (?:your|their) choice)?$/.exec(s)) && !/\bthat\b|total/.test(m[2].replace(/that (?:crewed|saddled)/, ''))) {
    const c = count(m[1] === 'another' ? 'a' : m[1]);
    const g = c && group(st, `${m[1] === 'another' ? 'other ' : ''}${m[2].replace(/ you control$/, '')}`);
    if (!c || !g) return undefined;
    const v = nv(st);
    st.way = { v: 'sacd', verb: 'sacrificed' };
    st.perm = { v, one: c.max === 1, kind: 'perm', what: m[2] };
    (st.hist ??= []).push(st.perm);
    return { can: [{ k: 'sac', g, n: Math.max(1, Number(c.min)) }], steps: [{ op: 'pick', v, by: pv, g: { ...g, pv }, min: c.min, max: c.max, harm: true, txt: 'cosa sacrifichi?' }, fx('sacv', { v })] };
  }
  if ((m = /^(discard|exile|reveal) (an?|another|one|two|three|four|any number of|one or more|up to \w+|X) (.*?cards?(?: with [^,]+?)?)(?: from (?:your|their) (graveyard|hand)| in your hand)?(?: face down)?$/.exec(s)) && !(m[1] !== 'exile' && m[4] === 'graveyard')) {
    const c = count(m[2] === 'another' ? 'a' : m[2]);
    const g = c && group(st, m[3], true);
    if (!c || !g || (m[1] === 'exile' && !m[4])) return undefined;
    const z = m[4] === 'graveyard' ? 'gy' as const : 'hand' as const;
    const v = nv(st);
    st.way = { v, verb: m[1] === 'discard' ? 'discarded' : m[1] === 'exile' ? 'exiled' : 'revealed' };
    st.card = { v, one: c.max === 1, kind: 'card' };
    st.obj = st.card;
    return { can: [{ k: 'card', z, g, n: typeof c.min === 'number' ? Math.max(1, c.min) : c.min }], steps: [{ op: 'zpick', v, z, by: pv, pv, g, min: c.min, max: c.max, ...(m[1] !== 'reveal' && { worst: true }), txt: m[1] === 'discard' ? 'quali carte scarti?' : m[1] === 'exile' ? 'quali carte esili?' : 'quali carte riveli?' }, ...(m[1] === 'discard' ? [{ op: 'disc', v } as Step] : m[1] === 'exile' ? [{ op: 'move', v, to: 'exile' } as Step] : [])] };
  }
  if ((m = /^remove (an?|one|two|three|four|five|any number of) (?:([+-]1\/[+-]1|[a-z]+) )?counters? from (~|it)$/.exec(s)) && (m[3] === '~' || st.obj?.v === 'me')) {
    const n = nOf(m[1]);
    if (n === undefined) return undefined;
    st.way = { v: '-', verb: 'paid' };
    return { can: [{ k: 'ctr', n, ctr: m[2] }], steps: [fx('unctr', { v: 'me', k: m[2], n })] };
  }
  return undefined;
}

const IT_DO = /^(?:You may|you may) (.+)$/;
function mayPay(st: St, text: string, pv: string): boolean {
  const c = cost30(st, text, pv);
  if (!c) return false;
  const step = { op: 'may', ...(pv !== 'you' && { by: pv }), t: c.steps, can: c.can, txt: `vuoi farlo? (${text.slice(0, 90)})` } as unknown as Step;
  st.steps.push(step);
  st.open = { op: 'may', at: step };
  return true;
}
trule30(IT_DO, (st, m) => mayPay(st, m[1], 'you'));
trule30(/^(That player|They|Target opponent|That opponent) may (.+)$/, (st, m) => {
  if (/^Target/.test(m[1])) return false;
  return !!st.ply && mayPay(st, m[2], st.ply);
});
/** "If you do": solo se il costo è stato pagato davvero. */
trule30(/^(?:If (?:you|they|that player) (?:do|does)), (.+)$/, (st, m) => {
  const at = st.steps[st.steps.length - 1] as Extract<Step, { op: 'may' }> | undefined;
  if (at?.op === 'may' && st.open?.op === 'may') {
    const w = st.way && { ...st.way };
    const b = inner(st, m[1]);
    const x = st.steps[st.steps.length - 1] as Extract<Step, { op: 'may' }>;
    if (!b || x.op !== 'may') return false;
    x.t.push(...did({ ...st, way: w }, b));
    return true;
  }
  // "Sacrifice it. If you do, …": senza "may" conta che cosa è successo.
  if (st.open || !st.way || st.way.v === '-' || !/sacrificed|discarded|exiled|returned|removed/.test(st.way.verb)) return false;
  const w = { ...st.way };
  const b = inner(st, m[1]);
  if (!b) return false;
  st.steps.push(...did({ ...st, way: w }, b));
  return true;
});
trule30(/^(.+?) unless (you|that player|they) (.+)$/, (st, m) => {
  if (/pays? \{/.test(m[3]) && m[2] !== 'you') return false;
  const pv = m[2] === 'you' ? 'you' : st.ply;
  if (!pv || /,/.test(m[3])) return false;
  const n = st.steps.length;
  if (!sentence(st, cap(m[1]))) return false;
  const e = st.steps.splice(n);
  // "… unless you have the city's blessing": una condizione, non un costo.
  { const q = cond(st, `${m[2]} ${m[3]}`); if (q) { st.steps.push({ op: 'if', c: { k: 'not', c: q }, t: e }); return true; } }
  const w = { way: st.way, obj: st.obj };
  const c = cost30(st, m[3].replace(/^(pay|sacrifice|discard|exile|return)s\b/, '$1'), pv);
  if (!c) return false;
  st.way = w.way; st.obj = w.obj;
  st.steps.push({ op: 'may', ...(pv !== 'you' && { by: pv }), t: c.steps, e, can: c.can, txt: `vuoi pagare? (${m[3]})` } as unknown as Step);
  return true;
});
/** Gli stessi costi come ordini: "Discard any number of cards", "Reveal any number of Dragon cards from your hand". */
trule30(/^((?:Reveal|Exile) (?:any number of|up to \w+) .+ from your (?:hand|graveyard)|Sacrifice (?:any number of|up to \w+) .+|Discard (?:any number of|up to \w+) .+)$/, (st, m) => { const c = cost30(st, m[1].charAt(0).toLowerCase() + m[1].slice(1)); if (!c) return false; st.steps.push(...c.steps); return true; });
void perms; void pronoun;
