/**
 * Ondata 30, gruppo activated: frasi in più per l'interprete delle magie (w29-spells.ts), usate dalle abilità attivate.
 * `early30` prova prima delle regole vecchie, `rule30` dopo; `step30` aggiunge passi all'interprete.
 */
import { effectNeedsTarget, grantOk19, parseEffects, parseKeywordList, spec16Ok } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { findPerm, log, nm, refreshAttachments } from '../game.ts';
import { X_N } from '../text.ts';
import type { Permanent } from '../types.ts';
import { addPlusCounters } from './counters.ts';
import { typePhrase } from './w29-activated-become.ts';
import { ask, ids, num, objOf, step30 } from './w29-spells-run.ts';
import type { Run, Step } from './w29-spells-run.ts';
import { give30, kinds30 } from './w30-activated-costs.ts';
import { lk30, mod30 } from './w30-activated-lib.ts';
import { c9, groupOn30 } from './w30-reg-activated.ts';
import { ANA, NUM30, cap, cond, group, hasX, number, nv, perms, player, pronoun, setObj, usesX, word } from './w29-spells-read.ts';
import type { St } from './w29-spells-read.ts';
import { act, compile, early, inner, predicate, rule, sentence } from './w29-spells.ts';

type F = (st: St, m: RegExpExecArray, s: string) => boolean;
export const early30 = (re: RegExp, f: F) => early(re, (st, m, s) => groupOn30('activated') && f(st, m, s));
export const rule30 = (re: RegExp, f: F) => rule(re, (st, m, s) => groupOn30('activated') && f(st, m, s));

/** Frasi su ~ senza legami con quello che viene prima: le legge il motore com'erano. */
early30(/~/, (st, _m, s) => {
  const loose = s.replace(/"[^"]*"/g, '').replace(/^(~ [^.]*?)\b(?:its|it)\b/, '$1').replace(/\bthat's\b|\bthat are\b/g, '');
  if (ANA.test(loose) || /\b(?:instead|otherwise|target|chosen|the rest)\b|^(?:Then )?[Ii]f |^You may |^When/.test(loose)) return false;
  const e = parseEffects(`${s}.`);
  if (!e?.length || e.some(effectNeedsTarget) || e.some((x) => x.kind === 'c9' && /^(?:pg29|tg29)$/.test(x.id))) return false;
  if (usesX(e) && word('X') === undefined) return false;
  st.steps.push({ op: 'effp', pv: 'you', e, ...(usesX(e) && { x: { k: 'x' } as never }) });
  if (/^~ |^(?:Untap|Tap|Exile|Sacrifice) ~|counters? on ~$/.test(s)) { const v = nv(st); st.steps.push({ op: 'src', v }); setObj(st, { v, one: true, kind: 'perm' }, '~'); }
  return true;
});
early30(/^~ ((?:gets?|gains?|loses?|becomes?|has|can't|can|doesn't|phases out|attacks|blocks)\b.*)$/, (st, m) => predicate(st, '~', m[1]));


// ---------------------------------------------------------------------------------------------
// Testi interi
// ---------------------------------------------------------------------------------------------

type W = (st: St, m: RegExpExecArray) => boolean | Effect[] | undefined;
const WHOLE: [RegExp, W][] = [];
/** La X resta fuori se il programma non la usa (la carta può averla in un'altra abilità). */
const noX = (e: Effect[] | undefined): Effect[] | undefined => { if (e && !JSON.stringify(e.map((x) => (x as { s?: string }).s ?? '')).replace(/\\/g, '').includes('"k":"x"')) for (const x of e) if ((x as { n?: number }).n === X_N) delete (x as { n?: number }).n; return e; };
/** Per le prove: il testo è letto da un programma scritto a mano? */
export const byHand30 = (t: string): boolean => WHOLE.some(([re]) => re.test(t.trim().replace(/\.$/, '')));
/** Un testo intero (senza il punto finale) scritto come programma. */
export const whole30 = (re: RegExp, f: W) => { WHOLE.push([re, f]); };
export function compile30(text: string): Effect[] | undefined {
  const t = text.trim().replace(/\.$/, '').replace(/(?:\. X can't be 0|\. This ability can't be copied(?: and X can't be 0)?)$/, '');
  for (const [re, f] of WHOLE) {
    const m = re.exec(t);
    if (!m) continue;
    const st: St = { tg: [], steps: [], i: 0, text: t };
    const got = f(st, m);
    if (Array.isArray(got)) return got;
    if (!got || !st.steps.length) continue;
    return noX([...st.tg, c9('pg29', { s: JSON.stringify(st.steps), ...(hasX() && { n: X_N }), ...(st.tg.length > 0 && { m: 1 }) } as never)]);
  }
  return noX(compile(`${t}.`));
}
/* eslint-disable @typescript-eslint/no-explicit-any */
export const P = (st: St, ...s: any[]): true => { st.steps.push(...(s as Step[])); return true; };
export const Q = (k: string, a: object = {}): any => ({ op: 'x30', k, ...a });
/** Più frasi in fila. */
export const all = (st: St, ...ss: string[]): boolean => ss.every((s) => sentence(st, s));
/** Passi di una frase, con i bersagli scelti quando tocca a lei. */
export const later = (st: St, s: string): Step[] | undefined => { const p = s.split(/(?<=\.)\s+(?=[A-Z~])/).map((x) => x.replace(/\.$/, '')); const out: Step[] = []; for (const q of p) { const b = inner(st, q); if (!b) return undefined; out.push(...b); } return out; };

// Il tipo e il colore scelti entrando.
step30('srcChosen', (r) => { const x = findPerm(r.state, r.source.id); r.c.s.ct = String(x?.chosenType ?? r.source.x11?.cht29 ?? ''); r.c.s.cc = String(x?.chosenColor ?? r.source.x11?.chc29 ?? ''); });
early30(/of the chosen (?:type|color)/, (st, _m, s) => {
  if (st.chosen || /Choose a (?:creature type|color)/.test(st.text)) return false;
  P(st, Q('srcChosen'));
  st.chosen = { ctype: 'ct', color: 'cc' };
  return sentence(st, s);
});

// ---------------------------------------------------------------------------------------------
// Momenti successivi
// ---------------------------------------------------------------------------------------------

const WHEN: Record<string, object> = { 'the next end step': { w: 't:end' }, 'your next end step': { w: 't:end', my: true }, 'your next upkeep': { w: 't:upkeep', my: true }, "the next turn's upkeep": { w: 't:upkeep' }, 'the next combat': { w: 't:combat' }, 'the next cleanup step': { w: 't:cleanup', now: true }, 'end of combat': { w: 't:eoc' } };
const WH = Object.keys(WHEN).join('|');
early30(new RegExp(`^At the beginning of (${WH}), (.+)$`), (st, m) => { const b = later(st, m[2]); return !!b?.length && P(st, Q('late', { ...WHEN[m[1]], steps: b })); });
rule30(new RegExp(`^(.+?) (?:at the beginning of (${WH})|at (end of combat))$`), (st, m) => { const b = later(st, m[1]); return !!b?.length && P(st, Q('late', { ...WHEN[m[2] ?? m[3]], steps: b })); });
/** "When that token leaves the battlefield, …", "When that creature dies this turn, …". */
early30(/^When (that token|that creature|the token|it|the creature|that permanent) (dies|leaves the battlefield)( this turn)?, (.+)$/, (st, m) => {
  const r = pronoun(st, m[1]) ?? (st.obj?.kind === 'perm' && st.obj.one ? st.obj : undefined);
  if (!r) return false;
  const b = later(st, m[4]);
  return !!b?.length && P(st, Q('late', { w: 'leave', v: r.v, ...(m[2] === 'dies' && { f: 'graveyard' }), ...(m[3] && { until: 'turn' }), steps: b }));
});
early30(/^When ~ (?:leaves the battlefield or becomes untapped|becomes untapped or leaves the battlefield|becomes untapped or you lose control of ~), (.+)$/, (st, m) => { const v = nv(st); const b = later(st, m[1]); return !!b?.length && P(st, { op: 'src', v }, Q('late', { w: 'un', v, steps: b })); });
early30(/^When ~ leaves the battlefield( this turn)?, (.+)$/, (st, m) => { const v = nv(st); const b = later(st, m[2]); return !!b?.length && P(st, { op: 'src', v }, Q('late', { w: 'leave', v, ...(m[1] && { until: 'turn' }), steps: b })); });
/** "Whenever that creature deals damage this turn, …". */
early30(/^Whenever (that creature|it) (attacks|deals (?:combat )?damage)( to a player| one of your opponents)?( this turn)?, (.+)$/, (st, m) => {
  const r = pronoun(st, m[1]);
  if (!r || !/this turn/.test(m[0])) return false;
  const b = later(st, m[5]);
  return !!b?.length && P(st, Q('late', { ...(m[2] === 'attacks' ? { w: 'attack', ...(m[3] && { foe: true }) } : { w: 'dmg', ...(/combat/.test(m[2]) && { f: 'combat' }), ...(m[3] && { toP: true }) }), v: r.v, until: 'turn', many: true, steps: b }));
});
/** Riflessivi: "When you do, …", "When you discard a nonland card this way, …": i bersagli si scelgono adesso. */
early30(/^When you do, (.+)$/, (st, m) => { const b = later(st, m[1]); if (!b?.length) return false; const at = st.steps[st.steps.length - 1]; if (at?.op === 'may') at.t.push(...b); else P(st, ...b); return true; });
early30(/^When you (discard|exile) an? (.*?)card this way, (.+)$/, (st, m) => {
  if (!st.way || st.way.verb !== `${m[1]}ed`.replace('ee', 'e')) return false;
  const g = m[2] ? group(st, `${m[2]}card`, true) : { sp: '' };
  if (!g) return false;
  const v = st.way.v;
  const b = later(st, m[3]);
  return !!b?.length && P(st, { op: 'if', c: { k: 'some', v, g, min: 1 }, t: b });
});
early30(/^(Draw .+?), then (you may )?(discard .+)$/, (st, m) => all(st, m[1], m[2] ? `You may ${m[3]}` : cap(m[3])));
early30(/^(.+?)\b(at least|exactly) one\b(.*)$/, (st, m) => m[2] === 'at least' && /^If /.test(m[1]) && sentence(st, `${m[1]}one or more${m[3]}`.replace(/one or more (\w+) card is/, 'one or more $1 cards are')));
/** "Repeat this process (six more times)": tutto quello che c'è prima. */
early30(/^Repeat this process (\w+)(?: more times?)?$/, (st, m) => { const n = m[1] === 'once' ? 1 : word(m[1]); if (typeof n !== 'number' || st.tg.length) return false; const body = st.steps.splice(0); return P(st, { op: 'rep', n: n + 1, body }); });
early30(/^If (.+?), repeat this process once$/, (st, m) => { if (st.tg.length) return false; const c = cond(st, m[1]); if (!c) return false; const body = structuredClone(st.steps); return P(st, { op: 'if', c, t: body }); });
/** "Each opponent may discard a card. If they don't, they lose 3 life." */
early30(/^If they don't, they (.+)$/, (st, m) => {
  const at = st.steps[st.steps.length - 1];
  if (at?.op !== 'forp') return false;
  const y = at.body[at.body.length - 1];
  if (y?.op !== 'may') return false;
  const d: St = { ...st, tg: [], steps: [], ply: 'pc', nested: true };
  if (!act(d, 'pc', m[1])) return false;
  st.i = d.i;
  y.e = [...(y.e ?? []), ...d.steps];
  // Con la mano vuota non si può scartare.
  if (/\bdiscard/.test(y.txt)) at.body[at.body.length - 1] = { op: 'if', c: { k: 'cmp', a: { k: 'hand', pv: 'pc' }, op: '>=', b: 1 }, t: [y], e: structuredClone(d.steps) };
  return true;
});

// ---------------------------------------------------------------------------------------------
// Permanenti
// ---------------------------------------------------------------------------------------------

/** "Until end of turn, X gains "…" [and it can't be blocked this turn]". */
early30(/^(Until end of turn, )?(.+?) (?:gains?|has|have) ("[^"]+")(?: and (it can't be blocked this turn|"[^"]+"))?( until end of turn)?$/, (st, m) => {
  const who = m[2];
  if (/^(?:You|If|When|Creature cards?|Target land gains)\b/.test(who) || /"/.test(who)) return false;
  const txt = m[3].slice(1, -1).replace(/\.$/, '');
  const eot = !!(m[1] || m[5]);
  const r = perms(st, cap(who) === who && !who.startsWith('~') ? who.charAt(0).toLowerCase() + who.slice(1) : who, false);
  if (!r || r.kind !== 'perm') return false;
  if (/^If ~ would leave the battlefield, exile it instead of putting it anywhere else$/.test(txt)) return !eot && P(st, Q('exlv', { v: r.v }));
  const t2 = m[4]?.startsWith('"') ? m[4].slice(1, -1).replace(/\.$/, '') : undefined;
  if (!grantOk19(txt) || (t2 && !grantOk19(t2))) return false;
  P(st, mod30(r.v, { txt: [txt, ...(t2 ? [t2] : [])] }, eot ? 'eot' : 'perm'));
  if (m[4] && !t2) P(st, Q('nb', { v: r.v, all: true }));
  return true;
});
/** "They become 5/5 Elemental creatures with flying until end of turn. They're still lands." */
early30(/^(~|They|Those [a-z]+|It|That [a-z]+|(?:Up to one |Each |Another )?[Tt]arget .+?|Each .+?|All .+?) becomes? (.+?)( until end of turn| until your next turn)?$/, (st, m) => {
  if (/^a copy|"|^(?:the|tapped|untapped|saddled|prepared|blocked|unblocked|that|your|all|colorless)\b/.test(m[2]) || /, where|, loses|, gains/.test(m[2])) return false;
  const many = /^(?:They|Those|All)/.test(m[1]);
  let t = m[2];
  if (many) { t = t.replace(/\b(creature|artifact|enchantment|land)s\b/, '$1'); if (!/^\d/.test(t) && !/^[a-z]/.test(t)) return false; t = `a ${t}`; }
  if (/^\d+\/\d+ /.test(t)) t = `a ${t}`;
  const y = typePhrase(t);
  const rk = y && /^ and ([a-z, ]+)$/.exec(y.rest);
  const ks = rk ? parseKeywordList(rk[1]) : undefined;
  if (!y || y.x || (y.rest.trim() && !ks)) return false;
  const r = perms(st, who30(m[1]), false);
  if (!r || r.kind !== 'perm') return false;
  const mod = { ...y.mod, ...(ks && { kws: [...(y.mod.kws ?? []), ...ks] }) };
  if (/(?:They're|It's|That's) still /.test(st.text)) mod.keep = true;
  return P(st, mod30(r.v, mod, m[3] ? (/next/.test(m[3]) ? 'next' : 'eot') : 'perm'));
});
early30(/^(?:They're|It's|That's) still (?:an? )?(?:lands?|planeswalkers?|artifacts?)$/, (st) => st.steps.some((x) => (x as any).k === 'mod'));
early30(/^(?:It|That creature)'s (?:an? )?([A-Z][a-z]+) in addition to its other types and has no abilities$/, (st, m) => !!st.perm && P(st, mod30(st.perm.v, { subs: [m[1]], keepSubs: true, lose: true }, 'perm')));
/** Bloccanti vietati. */
const NBU: Record<string, string> = { 'this turn': 'turn' };
early30(/^(.+?) can't be blocked( this turn)? except by (creatures? with [a-z]+(?: or [a-z]+)?)$|^(.+?) can't be blocked except by (creatures? with [a-z]+(?: or [a-z]+)?) this turn$/, (st, m) => {
  const who = m[1] ?? m[4], sp0 = (m[3] ?? m[5]).replace(/^creatures/, 'creature');
  const k = /^creature with ([a-z]+)(?: or ([a-z]+))?$/.exec(sp0);
  const r = k && perms(st, who, false);
  if (!k || !r) return false;
  const sp = `creature with ${k[1]}`;
  if (k[2] || !spec16Ok(sp)) return false;
  void NBU;
  return P(st, Q('nb', { v: r.v, sp }));
});
early30(/^(.+?) can't be blocked by creatures that player controls this turn$/, (st, m) => { if (!st.ply) return false; const pv = st.ply; const r = perms(st, m[1], false); return !!r && P(st, Q('nb', { v: r.v, pv })); });
early30(/^Until your next turn, (target .+?) can't be blocked$/, (st, m) => { const r = perms(st, m[1], true); return !!r && P(st, Q('nb', { v: r.v, all: true, until: 'next' })); });
early30(/^Target creature can't block ~ this turn$/, (st) => { const r = perms(st, 'target creature', true); if (!r) return false; const v = nv(st); return P(st, { op: 'src', v }, Q('nb', { v, by: r.v })); });
/** Abilità attivate vietate. */
early30(/^(?:Its|Their|That (?:creature|permanent)'s) activated abilities can't be activated( this turn| until your next turn| for as long as it remains tapped)$/, (st, m) => { const r = st.perm; return !!r && P(st, Q('na', { v: r.v, until: /tapped/.test(m[1]) ? 'tapped' : /next/.test(m[1]) ? 'next' : 'turn' })); });
early30(/^(Until your next turn, )?(.+?) (can't attack or block|gets ([+-]\d)\/([+-]\d)) and its activated abilities can't be activated$/, (st, m) => { const r = m[1] ? perms(st, m[2], true) : undefined; return !!r && P(st, mod30(r.v, m[4] ? { pump: [Number(m[4]), Number(m[5])] } : { txt: ["~ can't attack or block"] }, 'next'), Q('na', { v: r.v, until: 'next' })); });

// ---------------------------------------------------------------------------------------------
// Carte rivelate, esiliate, giocate
// ---------------------------------------------------------------------------------------------

early30(/^(Each player|Target player|Target opponent) (reveals|mills|exiles) the top (?:(\w+) )?cards? of their library$/, (st, m) => {
  const pv = player(st, m[1], true); const n = m[3] ? word(m[3]) : 1;
  if (!pv || n === undefined) return false;
  const v = nv(st);
  P(st, { op: 'top', v, pv, n, show: true });
  if (m[2] === 'exiles') P(st, { op: 'move', v, to: 'exile' });
  setObj(st, { v, one: n === 1 && m[1] !== 'Each player', kind: 'card' });
  st.way = { v, verb: m[2] === 'exiles' ? 'exiled' : 'revealed' }; st.rest = v; st.shown = v;
  if (m[1] !== 'Each player') st.ply = pv;
  return true;
});
early30(/^Reveal any number of (.*?)cards(?: with (.+?))? (?:in|from) your hand$/, (st, m) => {
  const g = group(st, `${m[1]}card${m[2] ? ` with ${m[2]}` : ''}`, true);
  if (!g) return false;
  const v = nv(st);
  P(st, { op: 'zpick', v, z: 'hand', pv: 'you', g, min: 0, max: 999, txt: 'quali carte riveli?' }, Q('show', { v }));
  setObj(st, { v, one: false, kind: 'card' });
  st.way = { v, verb: 'revealed' }; st.shown = v;
  return true;
});
step30('show', (r, s) => { const l = ids(r, s.v).map((id) => objOf(r, id)?.card.name).filter(Boolean); if (l.length) log(r.state, `Rivelate: ${l.join(', ')}.`, r.player, ids(r, s.v).map((id) => objOf(r, id))); });
/** "You may cast that card. If you don't, …": si paga il suo costo. */
early30(/^(?:You may cast (?:that card|it|the exiled card))$/, (st) => { const r = st.card; if (!r?.one) return false; const l = nv(st); P(st, Q('paycast', { v: r.v, left: l })); st.rest = l; st.way = { v: 'cast', verb: 'cast' }; st.paid30 = true; return true; });
early30(/^If you don't, (.+)$/, (st, m) => { if (!st.paid30) return false; const b = later(st, m[1]); return !!b?.length && P(st, { op: 'if', c: { k: 'not', c: { k: 'some', v: 'cast' } }, t: b }); });
early30(/^(?:Then )?[Pp]ut (?:the exiled cards that weren't cast this way|all (?:exiled|revealed) cards not cast this way) on the bottom of (?:that|your) library in a random order$/, (st) => { const from = st.shown ?? st.rest; if (!from) return false; const v = nv(st); return P(st, { op: 'filt', v, from, not: 'cast' }, { op: 'move', v, to: 'bottom', rand: true }); });
early30(/^Then that player puts the rest on the bottom of their library in a random order$|^That player puts the rest on the bottom of their library in a random order$/, (st) => !!st.rest && P(st, { op: 'move', v: st.rest, to: 'bottom', rand: true }));
early30(/^(?:Put|Shuffle) ~ into your library from your graveyard$/, (st) => { const v = nv(st); return P(st, { op: 'src', v }, Q('selfLib', { v }), { op: 'shuf', pv: 'you' }); });
step30('selfLib', (r) => { for (const q of r.state.players) { const i = q.graveyard.indexOf(r.source); if (i >= 0) { q.graveyard.splice(i, 1); q.library.push(r.source); } } });
early30(/^Until the end of your next turn, you may cast an? (.+?) spell from among (?:those|the) exiled cards$/, (st, m) => {
  if (st.way?.verb !== 'exiled') return false;
  const g = group(st, `${m[1]} card`, true); if (!g) return false;
  const v = nv(st);
  return P(st, { op: 'filt', v, from: st.way.v, g }, { op: 'play', v, until: 'next' }, Q('late', { w: 'cast', v, steps: [Q('dropImp', { v })], now: true }));
});
step30('dropImp', (r, s) => { r.state.impulse10 = (r.state.impulse10 ?? []).filter((x) => !ids(r, s.v).includes(x.obj)); });
/** "You may put a creature card of the chosen quality exiled …": carte tue in esilio con un segnalino. */
early30(/^Put a card you own with a silver counter on it from exile into your hand$/, (st) => { const a = nv(st), v = nv(st); return P(st, Q('xsel', { v: a, c: 'silver', mine: true }), { op: 'zpick', v, z: 'exile', pv: 'you', g: { sp: '', of: a }, min: 1, max: 1 }, { op: 'move', v, to: 'hand' }); });
/** Mana. */
early30(/^Add (.+?) for each (.+?) revealed this way(?: and (you gain \d+ life))?$/, (st, m) => { if (!st.way) return false; const e = parseEffects(`Add ${m[1]}.`); const n = number(st, `the number of ${m[2] === 'card' ? 'cards' : m[2]} revealed this way`); return !!e?.length && n !== undefined && P(st, { op: 'effp', pv: 'you', e, times: n }); });

// ---------------------------------------------------------------------------------------------
// Segnalini
// ---------------------------------------------------------------------------------------------

/** Ogni segnalino è un'opzione (fino a 24), così si può scegliere quanti. */
function askCtrs(r: Run, x: Permanent, min: number, max: number, ai: boolean, txt: string) {
  const o: string[] = [];
  for (const [k, n] of Object.entries(kinds30(x))) for (let i = 0; i < n && o.length < 24; i++) o.push(k);
  r.c.o.cts = [];
  const names = o.map((k) => `segnalino ${k}`);
  r.c.o['cts:k'] = o.map((_, i) => i);
  r.c.s['cts:l'] = JSON.stringify(o);
  const lo = Math.min(min, o.length), hi = Math.min(max, o.length);
  ask(r, r.player, 'cts', names, o.map((_, i) => i), lo, hi, ai ? o.map((_, i) => i).slice(0, hi) : o.map((_, i) => i).slice(0, lo), txt);
}
/** Sposta (b) o toglie i segnalini scelti; `n.mvd` = quanti. */
step30('ctrs', (r, s) => {
  const x = findPerm(r.state, ids(r, s.a)[0] ?? -1);
  r.c.n.mvd = 0;
  if (!x) return;
  const good = s.b ? x.controller !== r.player || s.b !== 'none' : x.controller !== r.player;
  r.c.q.unshift(Q('ctrs2', { a: s.a, b: s.b }));
  askCtrs(r, x, s.min ?? 0, s.max === undefined ? 24 : num(r, s.max), s.ai ?? good, s.b ? 'quali segnalini sposti?' : 'quali segnalini togli?');
});
step30('ctrs2', (r, s) => {
  const x = findPerm(r.state, ids(r, s.a)[0] ?? -1), y = s.b ? findPerm(r.state, ids(r, s.b)[0] ?? -1) : undefined;
  if (!x || (s.b && (!y || y === x))) return;
  const l = JSON.parse(r.c.s['cts:l'] ?? '[]') as string[];
  for (const i of ids(r, 'cts')) { give30(x, l[i], -1); if (y) give30(y, l[i], 1); r.c.n.mvd++; }
  refreshAttachments(r.state);
  if (r.c.n.mvd) log(r.state, `${r.c.n.mvd} segnalini ${y ? `passano da ${nm(r.state, x.obj)} a ${nm(r.state, y.obj)}` : `tolti da ${nm(r.state, x.obj)}`}.`, r.player);
});
early30(/^Move (any number of|one or more) counters from (~|target .+?) onto (~|(?:a second|another) target .+)$/, (st, m) => { const a = perms(st, m[2], false), A = a && { ...a }; const b = A && perms(st, m[3].replace('a second', 'another'), false); return !!A && !!b && P(st, Q('ctrs', { a: A.v, b: b.v, min: m[1] === 'one or more' ? 1 : 0, ai: true })) && !!(st.way = { v: A.v, verb: 'moved' }); });
early30(/^Remove (any number of|up to (\w+)) counters from (target .+)$/, (st, m) => { const r = perms(st, m[3], false); const n = m[2] ? word(m[2]) : undefined; if (!r || (m[2] && n === undefined)) return false; P(st, Q('ctrs', { a: r.v, ...(n !== undefined && { max: n }), min: 0, ...(m[2] && { ai: true }) })); return true; });
early30(/^For each counter removed this way, (.+)$/, (st, m) => { const b = inner(st, m[1]); return !!b?.length && P(st, { op: 'rep', n: { k: 'var', v: 'mvd' }, body: b }); });
early30(/^If (?:you do|one or more (?:\+1\/\+1 )?counters are moved this way), (.+)$/, (st, m) => { if (st.way?.verb !== 'moved') return false; const b = inner(st, m[1].replace(/that much life/, 'X30 life')); return !!b?.length && P(st, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'mvd' }, op: '>=', b: 1 }, t: b }); });
/** "Put a +1/+1 counter and a counter from among flying, … on it", "your choice of a reach counter, …". */
early30(/^Put (?:(a \+1\/\+1 counter) and )?(?:a counter from among|your choice of) (.+?) on (it|target .+)$/, (st, m) => {
  const l = m[2].replace(/\bcounters?\b/g, '').split(/,? or |, /).map((x) => x.trim().replace(/^an? /, '')).filter(Boolean);
  const r = l.every((k) => /^(?:[a-z ]+|\+1\/\+1)$/.test(k)) ? perms(st, m[3], false) : undefined;
  if (!r) return false;
  const v = nv(st, 's');
  P(st, { op: 'if', c: { k: 'some', v: r.v }, t: [{ op: 'opt', v, options: l, ai: 0, txt: 'quale segnalino?' }, Q('give', { v: r.v, s: v })] });
  if (m[1]) P(st, { op: 'ctr', v: r.v, n: 1 });
  return true;
});
step30('give', (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); const k = s.kind ?? r.c.s[s.s]; if (x && k) { const n = s.n === undefined ? 1 : num(r, s.n); if (n <= 0) continue; if (k === '+1/+1') addPlusCounters(r.state, x, n); else give30(x, k, n); log(r.state, `${n} segnalin${n === 1 ? 'o' : 'i'} ${k} su ${nm(r.state, x.obj)}.`, r.player); } } refreshAttachments(r.state); });
early30(/^Put a ([+-]\d\/[+-]\d) counter or a ([+-]\d\/[+-]\d) counter on (target .+)$/, (st, m) => { const r = perms(st, m[3], false); const v = nv(st, 's'); return !!r && P(st, { op: 'opt', v, options: [m[1], m[2]], ai: 1, txt: 'quale segnalino?' }, Q('give', { v: r.v, s: v })); });
early30(/^Put an? ([a-z]+) counter on ~ or remove (?:one|an? \1 counter) from it$/, (st, m) => { const v = nv(st), o = nv(st, 'n'); return P(st, { op: 'src', v }, { op: 'opt', v: o, options: ['Metti', 'Togli'], ai: 1, txt: `un segnalino ${m[1]}: lo metti o lo togli?` }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: o }, op: '=', b: 0 }, t: [Q('give', { v, kind: m[1] })], e: [Q('take', { v, kind: m[1] })] }); });
step30('take', (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x && (kinds30(x)[s.kind] ?? 0) > 0) { give30(x, s.kind, -(s.n === undefined ? 1 : num(r, s.n))); log(r.state, `${nm(r.state, x.obj)} perde un segnalino ${s.kind}.`, r.player); } } refreshAttachments(r.state); });

/** Il gruppo scritto col tipo in maiuscolo ("Thopters you control"). */
export const who30 = (s: string): string => (/^[A-Z][a-z]+s (?:you control|on the battlefield)/.test(s) ? `each ${s}` : s);
/** Segnalini (e lealtà) su ~, anche se ~ non c'è più. */
NUM30.push((st, s) => {
  const m = /^(?:the number of (\+1\/\+1|[a-z]+) counters on ~|(~'s loyalty))$/.exec(s);
  if (!m) return undefined;
  const v = nv(st, 'n');
  st.steps.push(Q('ctrN', { v, kind: m[2] ? 'loyalty' : m[1] }));
  return { k: 'var', v };
});
step30('ctrN', (r, s) => { const x = findPerm(r.state, r.source.id); r.c.n[s.v] = (x ? kinds30(x) : lk30(r.state, r.source.id)?.ks ?? {})[s.kind] ?? 0; });
