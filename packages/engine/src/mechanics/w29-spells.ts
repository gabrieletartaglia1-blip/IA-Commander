/**
 * Ondata 29, istantanei e stregonerie: le frasi. Ogni regola di `RULES` legge una frase (senza punto) e aggiunge
 * passi al programma; `compile` le mette in fila. Vedi w29-spells-read.ts (descrizioni, numeri, condizioni) e
 * w29-spells-run.ts (l'interprete).
 */
import type { Card } from '@iac/cards';
import { cur29, normalizeText, parseEffects, parseKeywordList } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { X_N } from '../text.ts';
import { c9, defineWhole, groupOn30, quiet29, wave30 } from './w29-reg-spells.ts';
import { HOOKS30 } from './registry.ts';
import {
  ANA, NW, THAT, X, anyTarget, hasX, attempt, become, cap, cond, count, fork, graveCards, group, imper, number, nv, perms, player, pred, pronoun, selfEff, setObj, sing, spellTarget, tgtPlayer, usesX, verb, withNum, word,
} from './w29-spells-read.ts';
import type { Ref, St, Zone } from './w29-spells-read.ts';
import type { Group, Num, Step } from './w29-spells-run.ts';
import './w29-spells-run.ts';

type Rule = (st: St, s: string) => boolean;
const RULES: Rule[] = [];
export const rule = (re: RegExp, f: (st: St, m: RegExpExecArray, s: string) => boolean) => { RULES.push((st, s) => { const m = re.exec(s); return !!m && f(st, m, s); }); };

/** Ondata 30 (gruppo spelltarget): regole provate prima di queste; quelle di `WHOLE30` leggono il testo intero (o più frasi di fila). */
const RULES30: Rule[] = [];
const WHOLE30: Rule[] = [];
/** Le più precise: provate per prime. */
const PRIME30: Rule[] = [];
export const prime30 = (re: RegExp, f: (st: St, m: RegExpExecArray, s: string) => boolean) => { PRIME30.push((st, s) => { const m = re.exec(s); return !!m && f(st, m, s); }); };
const POST30: ((st: St) => void)[] = [];
export const post30 = (f: (st: St) => void) => { POST30.push(f); };
export const rule30 = (re: RegExp, f: (st: St, m: RegExpExecArray, s: string) => boolean) => { RULES30.push((st, s) => { const m = re.exec(s); return !!m && f(st, m, s); }); };
export const whole30 = (re: RegExp, f: (st: St, m: RegExpExecArray, s: string) => boolean) => { WHOLE30.push((st, s) => { const m = re.exec(s); return !!m && f(st, m, s); }); };
const PREP30: ((t: string) => string)[] = [];
export const prep30 = (f: (t: string) => string) => { PREP30.push(f); };
/** Ondata 30: regole che valgono solo per i testi degli inneschi: prima delle altre, e dopo. */
const T30: Rule[] = [], T30L: Rule[] = [];
export const trule30 = (re: RegExp, f: (st: St, m: RegExpExecArray, s: string) => boolean) => { T30.push((st, s) => { const m = re.exec(s); return !!m && f(st, m, s); }); };
export const late30 = (re: RegExp, f: (st: St, m: RegExpExecArray, s: string) => boolean) => { T30L.push((st, s) => { const m = re.exec(s); return !!m && f(st, m, s); }); };

/** Regole provate dopo tutte le altre, quando nessuna divisione della frase ha funzionato. */
const LATE: Rule[] = [];
export const late = (re: RegExp, f: (st: St, m: RegExpExecArray, s: string) => boolean) => { LATE.push((st, s) => { const m = re.exec(s); return !!m && f(st, m, s); }); };

/** Ondata 30: regole provate prima delle altre (ogni regola controlla da sé di valere per la sua ondata). */
const EARLY: Rule[] = [];
export const early = (re: RegExp, f: (st: St, m: RegExpExecArray, s: string) => boolean) => { EARLY.push((st, s) => { const m = re.exec(s); return !!m && f(st, m, s); }); };

/** Male o bene per l'oggetto: decide dall'insieme del testo quando la frase dice solo "Choose target creature". */
const HARM = /\b(?:destroy|exile (?:it|that|them|those|target)|deals? .*damage to (?:it|that creature|them|the chosen)|gets? [-−]|can't (?:attack|block)|sacrifices?|tap (?:it|that|target)|loses all|counter (?:it|that)|gain control|its controller loses|-1\/-1 counter)/i;
export const harmful = (st: St) => HARM.test(st.text);

// ---------------------------------------------------------------------------------------------
// Scegliere
// ---------------------------------------------------------------------------------------------

rule(/^Choose ((?:another |up to one (?:other )?)?target .+|(?:one or two|two|three|X|up to \w+|any number of) (?:other )?target .+)$/, (st, m) => {
  if (/^target (?:player|opponent)$/.test(m[1])) { tgtPlayer(st, m[1].slice(7) as 'player', m[1] === 'target opponent' || harmful(st) || /that player (?:discards|loses|sacrifices|mills)/i.test(st.text)); return true; }
  if (/\bcards?\b/.test(m[1])) return !!graveCards(st, m[1]);
  if (/^target .*\bspell\b/.test(m[1])) return !!spellTarget(st, m[1]);
  return !!perms(st, m[1], harmful(st)) && st.obj?.kind === 'perm';
});
rule(/^Choose (any target|target (?:creature or player|player or planeswalker))$/, (st, m) => !!anyTarget(st, m[1]));
rule(/^Choose (an opponent|a player)$/, (st, m) => { const v = nv(st, 'p'); st.steps.push({ op: 'ppick', out: v, w: m[1] === 'a player' ? 'all' : 'opp', harm: m[1] !== 'a player' || harmful(st) }); st.ply = v; return true; });
rule(/^Choose ((?:an?|another|up to \w+|two|three|any number of) (?!color|card|creature type|number|kind|counter|basic|permanent type|nonland card).+? you (?:control|don't control))$/, (st, m) => !!perms(st, m[1], harmful(st) && !/you control$/.test(m[1])));
rule(/^Choose a color$/, (st) => { const v = nv(st, 's'); st.steps.push({ op: 'opt', v, options: ['bianco', 'blu', 'nero', 'rosso', 'verde'], ai: harmful(st) || /opponent|target player/i.test(st.text) ? -1 : 0, txt: 'scegli un colore.' }); st.chosen = { ...st.chosen, color: v }; return true; });
rule(/^Choose a (?:card|permanent|nonland permanent) type$/, (st, m) => {
  const v = nv(st, 's');
  const o = ['Creature', 'Artifact', 'Enchantment', ...(/nonland/.test(m[0]) ? [] : ['Land']), 'Planeswalker', ...(/card/.test(m[0]) ? ['Instant', 'Sorcery'] : [])];
  st.steps.push({ op: 'opt', v, options: o, ai: 0, txt: 'scegli un tipo di carta.' });
  st.chosen = { ...st.chosen, type: v };
  return true;
});
rule(/^Choose (creature|artifact|enchantment|land|instant|sorcery|planeswalker|nonland)(?:, (creature|artifact|enchantment|land|instant|sorcery|planeswalker|nonland),?)? or (creature|artifact|enchantment|land|instant|sorcery|planeswalker|nonland)$/, (st, m) => {
  const v = nv(st, 's');
  st.steps.push({ op: 'opt', v, options: [m[1], m[2], m[3]].filter(Boolean).map((x) => (x === 'nonland' ? 'nonland' : cap(x))), ai: m[3] === 'nonland' ? 1 : 0, txt: 'scegli.' });
  st.chosen = { ...st.chosen, type: v };
  return true;
});
rule(/^Choose a number between (\d+) and (\d+)$/, (st, m) => { const v = nv(st, 'n'); st.steps.push({ op: 'numopt', v, min: Number(m[1]), max: Number(m[2]), txt: 'scegli un numero.', ai: 'min' }); st.chosen = { ...st.chosen, num: v }; return true; });
rule(/^Choose odd or even$/, (st) => { const v = nv(st, 'n'); st.steps.push({ op: 'opt', v, options: ['pari', 'dispari'], ai: 0, txt: 'pari o dispari?' }); st.chosen = { ...st.chosen, num: v }; return true; });
rule(/^(Destroy|Exile) each (creature|nonland permanent) with mana value of the chosen quality$/, (st, m) => {
  if (!st.chosen?.num) return false;
  const v = nv(st);
  st.steps.push({ op: 'sel', v, g: { sp: m[2] === 'creature' ? 'creature' : 'nonland', odd: st.chosen.num } });
  setObj(st, { v, one: false, kind: 'perm' });
  return zap(st, m[1], st.obj!);
});

// ---------------------------------------------------------------------------------------------
// Permanenti: distruggere, esiliare, riprendere, TAPpare…
// ---------------------------------------------------------------------------------------------

export function zap(st: St, v: string, r: Ref, nr = false): boolean {
  if (v === 'Destroy') {
    if (r.kind !== 'perm' || r.mix) return false;
    const w = nv(st, 'w');
    st.steps.push({ op: 'kill', v: r.v, out: w, ...(nr && { nr: true }) });
    st.way = { v: w, verb: 'destroyed' };
  } else {
    st.steps.push(r.kind === 'spell' ? { op: 'move', v: r.v, to: 'exile' } : { op: 'move', v: r.v, to: 'exile' });
    st.way = { v: r.v, verb: 'exiled' };
    st.card = r;
  }
  return true;
}
rule(/^(Destroy|Exile) (.+)$/, (st, m) => {
  if (m[2] === '~' || / unless /.test(m[2])) return false;
  // "Destroy target creature and target land", "all Equipment attached to that creature".
  if (/\bgraveyard|\blibrary|\bhand\b/.test(m[2])) return false;
  const parts = / and (?:up to one )?(?:other )?target | and all | and each other /.test(m[2]) ? m[2].split(/,? and (?=(?:up to one )?(?:other )?target |all |each other )/) : [m[2]];
  if (parts.length > 2) return false;
  if (parts.length === 2) {
    const a = perms(st, parts[0], true);
    const keepA = a && { ...a };
    const b = a && perms(st, parts[1], true);
    if (!keepA || !b || b.kind !== 'perm' || keepA.kind !== 'perm') return false;
    const v = nv(st);
    st.steps.push({ op: 'join', v, from: [keepA.v, b.v] });
    setObj(st, { v, one: false, kind: 'perm' });
    return zap(st, m[1], st.obj!);
  }
  const sp = m[1] === 'Exile' && /^target .*spell/.test(m[2]) ? spellTarget(st, m[2]) : undefined;
  if (sp) return zap(st, 'Exile', sp);
  const r = perms(st, m[2], true) ?? (m[1] === 'Exile' ? pronoun(st, m[2]) : undefined);
  return !!r && zap(st, m[1], r);
});
rule(/^(?:It|They|That creature|Those creatures|The creature|A creature destroyed this way|Creatures destroyed this way|(?:Permanents|Artifacts|Lands) destroyed this way) can't be regenerated$/, (st) => {
  for (let i = st.steps.length - 1; i >= 0; i--) { const s = st.steps[i]; if (s.op === 'kill') { s.nr = true; return true; } if (s.op === 'if') { for (const x of [...s.t, ...(s.e ?? [])]) if (x.op === 'kill') x.nr = true; return true; } }
  return false;
});
rule(/^Return (.+?) to (?:its owner's|their owners'|their owner's|your) hands?$/, (st, m) => {
  if (/\bcards?\b/.test(m[1])) return false;
  const r = perms(st, m[1], !/you control$|you own$/.test(m[1]));
  if (!r || r.kind !== 'perm') return false;
  st.steps.push({ op: 'move', v: r.v, to: 'hand' });
  st.way = { v: r.v, verb: 'returned' };
  return true;
});
rule(/^Return to (?:their owners' hands|its owner's hand) (all .+)$/, (st, m) => sentence(st, `Return ${m[1]} to their owners' hands`));
rule(/^(?:Put|The owner of) (.+?) (on top|on the bottom) of (?:its owner's|their owners'|their owner's) librar(?:y|ies)(?: in any order| in a random order)?$/, (st, m) => {
  const r = perms(st, m[1], true) ?? pronoun(st, m[1]);
  if (!r) return false;
  st.steps.push({ op: 'move', v: r.v, to: m[2] === 'on top' ? 'top' : 'bottom' });
  return true;
});
rule(/^Put (.+?) into (?:its owner's|their owners'|their owner's) librar(?:y|ies) (second|third|fourth|fifth|seventh) from the top$/, (st, m) => {
  const r = perms(st, m[1], true) ?? pronoun(st, m[1]);
  if (!r) return false;
  st.steps.push({ op: 'move', v: r.v, to: 'nth', n: ({ second: 2, third: 3, fourth: 4, fifth: 5, seventh: 7 } as Record<string, number>)[m[2]] });
  return true;
});
rule(/^(?:Shuffle (.+?) into (?:its owner's|their owners'|their owner's) librar(?:y|ies)|(?:The owner|The owners) of (target [a-z ]+) shuffles? (?:it|them) into their librar(?:y|ies))$/, (st, m) => {
  const r = perms(st, m[1] ?? m[2], true) ?? pronoun(st, m[1] ?? m[2]);
  if (!r) return false;
  const p = nv(st, 'p');
  st.steps.push({ op: 'pof', v: r.v, out: p, own: true }, { op: 'move', v: r.v, to: 'bottom' }, { op: 'shuf', pv: p });
  st.ply = p;
  return true;
});
rule(/^(?:The owner of (target .+?)|(.+?)'s owner) puts (?:it|that permanent) (?:on their choice of the top or bottom of their library|on the top or bottom of their library|into their library second from the top or on the bottom)$/, (st, m, s) => {
  const r = perms(st, m[1] ?? m[2].charAt(0).toLowerCase() + m[2].slice(1), true);
  if (!r) return false;
  const p = nv(st, 'p');
  const second = /second from/.test(s);
  st.steps.push({ op: 'pof', v: r.v, out: p, own: true }, { op: 'opt', v: 'tb', by: p, options: [second ? 'seconda dalla cima' : 'in cima', 'in fondo'], ai: 0, txt: 'dove la metti?' },
    { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'tb' }, op: '=', b: 0 }, t: [second ? { op: 'move', v: r.v, to: 'nth', n: 2 } : { op: 'move', v: r.v, to: 'top' }], e: [{ op: 'move', v: r.v, to: 'bottom' }] });
  st.ply = p;
  return true;
});
rule(/^Its owner puts it on their choice of the top or bottom of their library$/, (st) => {
  const r = st.obj;
  if (!r?.one) return false;
  const p = nv(st, 'p');
  st.steps.push({ op: 'pof', v: r.v, out: p, own: true }, { op: 'opt', v: 'tb', by: p, options: ['in cima', 'in fondo'], ai: 0, txt: 'dove la metti?' }, { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'tb' }, op: '=', b: 0 }, t: [{ op: 'move', v: r.v, to: 'top' }], e: [{ op: 'move', v: r.v, to: 'bottom' }] });
  return true;
});
rule(/^(Tap|Untap|Goad|Regenerate|Detain|Suspect) (.+)$/, (st, m) => {
  if (/ and | or untap /.test(m[2]) && !/^(?:target|all|each|up to|any) [^.]*$/.test(m[2])) return false;
  const r = perms(st, m[2], m[1] === 'Tap' || m[1] === 'Goad' || m[1] === 'Detain');
  const e = r?.kind === 'perm' ? verb((n) => `${m[1]} ${n}`) : undefined;
  if (!r || !e) return false;
  st.steps.push({ op: 'do', v: r.v, e });
  st.way = { v: r.v, verb: m[1] === 'Tap' ? 'tapped' : 'done' };
  return true;
});
rule(/^Put (.+?) counters? on (.+)$/, (st, m) => {
  const w = withNum(st, `Put ${m[1]} counters on ${m[2]}`);
  if (!w) return false;
  const x = /^Put (?:an additional |a number of )?(\S+)(?: additional)? (\S+) counters on (.+?)(?: instead)?$/.exec(w.s);
  if (!x || !/^(?:[+-]\d\/[+-]\d|[a-z]+)$/.test(x[2]) || /^(?:additional|of)$/.test(x[2])) return false;
  const n = w.x !== undefined ? (x[1] === 'X' ? w.x : undefined) : word(x[1] === 'an' ? 'a' : x[1]);
  if (n === undefined) return false;
  const bad = /^(?:-\d\/-\d|stun|bounty|time|doom)$/.test(x[2]);
  if (/^~$/.test(x[3])) return false;
  const r = perms(st, x[3], bad);
  if (!r || r.kind !== 'perm') return false;
  const num = w.times === undefined ? n : w.times;
  if (/^[+-]1\/[+-]1$/.test(x[2])) st.steps.push({ op: 'ctr', v: r.v, n: num, ...(x[2] === '-1/-1' && { minus: true }) });
  else {
    const e = verb((t) => `Put X ${x[2]} counters on ${t}`);
    if (!e || !usesX(e)) return false;
    st.steps.push({ op: 'do', v: r.v, e, x: num });
  }
  st.way = { v: r.v, verb: 'countered' };
  return true;
});
rule(/^(?:Gain|You gain) control of (.+?)( until end of turn)?$/, (st, m) => {
  if (/\bspell\b|as long as|until/.test(m[1])) return false;
  const r = perms(st, m[1], true);
  if (!r || r.kind !== 'perm') return false;
  st.steps.push({ op: 'ctl', v: r.v, ...(m[2] && { eot: true }) });
  return true;
});
rule(/^(?:(Target (?:player|opponent)|That player|An opponent|Its owner|Its controller|Each player) )gains? control of (.+?)( until end of turn)?$/, (st, m) => {
  if (/^Each/.test(m[1])) return false;
  const p = player(st, m[1], false);
  const r = p && perms(st, m[2], /^(?:An opp|Target opp)/.test(m[1]) ? false : true);
  if (!p || !r || r.kind !== 'perm') return false;
  st.steps.push({ op: 'ctl', v: r.v, pv: p, ...(m[3] && { eot: true }) });
  return true;
});
rule(/^Double the number of (\+1\/\+1 counters|counters|each kind of counter) on (.+)$/, (st, m) => {
  if (m[1] !== '+1/+1 counters') return false;
  const r = perms(st, m[2], false);
  if (!r || r.kind !== 'perm') return false;
  st.steps.push({ op: 'ctr', v: r.v, n: { k: 'ctr', v: '@' } });
  return true;
});

// ---------------------------------------------------------------------------------------------
// Danno e lotta
// ---------------------------------------------------------------------------------------------

/** I bersagli di un danno: permanenti, giocatori o tutti e due. */
export function hit(st: St, s: string): { v?: string; pv?: string } | undefined {
  const t = s.charAt(0).toLowerCase() + s.slice(1);
  const any = anyTarget(st, t);
  if (any) return { v: any.v, pv: any.v };
  if (/^(?:that permanent or player|that creature or player|that player or planeswalker|that player or permanent|the chosen permanent or player|it)$/.test(t) && st.ply && st.obj?.v === st.ply) return { v: st.ply, pv: st.ply };
  if (/^you$/.test(t)) return { pv: 'you' };
  const keepP = st.ply;
  if (/^(?:target (?:player|opponent)|that player|each (?:other )?(?:player|opponent)|the (?:controller|owner) of .+|its (?:controller|owner)|(?:that \w+)'s (?:controller|owner)|their controllers?|each (?:player|opponent) .+)$/.test(t)) { const p = player(st, t, true); return p ? { pv: p } : undefined; }
  st.ply = keepP;
  const each = /^each (creature|creature and each planeswalker|.+?) and each (player|opponent|other player)$/.exec(t);
  if (each) { const r = perms(st, `each ${each[1]}`, true); const p = r && player(st, `each ${each[2]}`, true); return r && p ? { v: r.v, pv: p } : undefined; }
  if (/ and (?:to )?(?:you|each(?! other)|target|that|its|up to)\b/.test(t)) return undefined;
  const rad = /^(target .+?) and (each other .+)$/.exec(t);
  if (rad) { const a = perms(st, rad[1], true), A = a && { ...a }, b = A && perms(st, rad[2], true); if (!A || !b) return undefined; const v = nv(st); st.steps.push({ op: 'join', v, from: [A.v, b.v] }); setObj(st, { v, one: false, kind: 'perm' }); return { v }; }
  const r = perms(st, t, true);
  return r?.kind === 'perm' ? { v: r.v } : undefined;
}
rule(/^(~|.+?) deals? (.+)$/, (st, m) => {
  let src: Ref | undefined;
  const bad = / to (?:itself|its controller|their controllers?|that creature's controller)\b/.test(m[2]);
  // "it deals 4 damage": la magia; "it deals damage equal to its power": la creatura.
  const spell = m[1] === '~' || (/^[Ii]t$/.test(m[1]) && !/^damage equal to its (?:power|toughness)/.test(m[2]));
  if (!spell) {
    const a = m[1].replace(/ each$/, '');
    if (/^(?:That|The) (?:source|spell)/.test(a) || /damage/.test(a)) return false;
    const two = /^(.+?) and ((?:up to one )?(?:other )?target .+)$/.exec(a);
    if (two) {
      const p1 = perms(st, two[1], bad), c1 = p1 && { ...p1 }, p2 = c1 && perms(st, two[2], bad);
      if (!c1 || !p2) return false;
      const v = nv(st);
      st.steps.push({ op: 'join', v, from: [c1.v, p2.v] });
      src = { v, one: false, kind: 'perm' };
    } else src = perms(st, a, bad);
    if (!src || src.kind !== 'perm') return false;
    src = { ...src };
    setObj(st, src);
  }
  const rest = m[2].replace(/ instead$/, '').replace(/ and (?:the|that) damage can't be prevented$/, '');
  const np = / and (?:the|that) damage can't be prevented$/.test(m[2]);
  // "2 damage to target creature and 1 damage to its controller".
  const parts = rest.split(/,? and (?=(?:\w+|half X|that much) damage )|, (?=\w+ damage )/);
  if (parts.length > 3) return false;
  st.self = !!src;
  for (const p0 of parts) {
    let n: Num | undefined, to = '';
    const p = p0.replace(/^that much damage/, 'THAT damage');
    let q: RegExpExecArray | null;
    if ((q = /^(\S+|half X) damage to (.+?), where X is (.+)$/.exec(p))) { n = q[1] === 'X' ? number(st, q[3]) : undefined; to = q[2]; }
    else if ((q = /^(\S+|twice X|half X|X plus \d|\d plus X) damage to (.+?) for each (.+)$/.exec(p))) { const w = withNum(st, `${q[1]} damage for each ${q[3]}`); n = w?.x; to = q[2]; }
    else if ((q = /^damage equal to (.+?) to ((?:target|any|another|that|each|you|its|up to|it|him|her|the|all|two|one|itself)\b.*)$/.exec(p)) || (q = /^damage to (.+?) equal to (.+)$/.exec(p))) {
      const [ns, ts] = /^damage to/.test(p) ? [q[2], q[1]] : [q[1], q[2]];
      // Il numero può riferirsi al bersaglio: si legge dopo di lui, se prima non si capisce.
      const early = attemptNum(st, ns);
      to = ts;
      if (early === undefined) { const h = hitSelf(st, to, src); if (!h) return false; st.self = false; const late = number(st, ns); if (late === undefined) return false; st.steps.push({ op: 'dmg', ...(src && { src: src.v }), ...h, n: late, ...(np && { np: true }) }); continue; }
      n = early;
    } else if ((q = /^(\S+) damage to (.+)$/.exec(p))) { n = q[1] === 'THAT' ? undefined : word(q[1]); to = q[2]; }
    else if ((q = /^(X plus \d+|twice X|\d+ plus X) damage to (.+)$/.exec(p))) { n = number(st, q[1].replace(/^(\d+) plus X$/, 'X plus $1')); to = q[2]; }
    if (n === undefined || !to) return false;
    const h = hitSelf(st, to, src);
    if (!h) return false;
    st.steps.push({ op: 'dmg', ...(src && { src: src.v }), ...h, n, ...(np && { np: true }) });
  }
  st.self = false;
  if (src) st.obj = src.one && st.perm && st.perm.v !== src.v ? st.perm : st.obj;
  st.way = st.steps[st.steps.length - 1].op === 'dmg' && (st.steps[st.steps.length - 1] as { v?: string }).v ? { v: (st.steps[st.steps.length - 1] as { v: string }).v, verb: 'dealt damage' } : st.way;
  return true;
});
function attemptNum(st: St, s: string): Num | undefined { let n: Num | undefined; attempt(st, (c) => (n = number(c, s)) !== undefined); return n; }
function hitSelf(st: St, to: string, src: Ref | undefined): { v?: string; pv?: string } | undefined {
  if (src && /^itself$/.test(to)) return { v: src.v };
  const other = src && /^(each|all) other (.+)$/.exec(to);
  if (other) { const g = group(st, other[2]); if (!g) return undefined; g.ex = src.v; const v = nv(st); st.steps.push({ op: 'sel', v, g }); setObj(st, { v, one: false, kind: 'perm' }); return { v }; }
  return hit(st, to);
}
rule(/^(.+?) fights? (.+)$/, (st, m) => {
  if (/ and gains? | gets? /.test(m[1]) || m[1] === '~') return false;
  const a = perms(st, m[1], false);
  if (!a?.one || a.kind !== 'perm') return false;
  const A = { ...a };
  const b = perms(st, m[2], true);
  if (!b?.one || b.kind !== 'perm' || b.v === A.v) return false;
  st.steps.push({ op: 'fight', a: A.v, b: b.v });
  return true;
});
rule(/^If (.+?) would die this turn, exile (?:it|them|that creature) instead$/, (st, m) => {
  const o = /^(?:that creature|it|the creature|that permanent|a creature dealt damage this way|that creature or planeswalker)$/.test(m[1]) ? (/^th(?:at|e) creature$/.test(m[1]) ? pronoun(st, m[1]) : st.perm) : undefined;
  if (!o) return false;
  st.steps.push({ op: 'die', v: /dealt damage this way/.test(m[1]) && st.way?.verb === 'dealt damage' ? st.way.v : o.v });
  return true;
});

// ---------------------------------------------------------------------------------------------
// Soggetto + predicato
// ---------------------------------------------------------------------------------------------

/** Al singolare: "get +2/+2 and gain flying" → "gets +2/+2 and gains flying". */
const third = (p: string) => p.replace(/^(?:each )/, '').replace(/^(get|gain|lose|become|phase|attack|block|fight|deal)\b(?! by)/, '$1s').replace(/^have\b/, 'has').replace(/^don't\b/, "doesn't").replace(/\b(and|or|,) (get|gain|lose|become|phase|attack|block)\b/g, '$1 $2s').replace(/\band have\b/g, 'and has').replace(/\btheir controllers'/g, "its controller's").replace(/\btheir\b/g, 'its');
const PV = /^(.+?) ((?:each )?(?:gets?|gains?|loses?|becomes?|has|have|can't|can|doesn't|don't|phases? out|attacks?|blocks?) ?.*)$/;
RULES.push((st, s0) => {
  let s = s0;
  const u = /^Until (end of turn|your next turn), (.+)$/.exec(s);
  if (u) { if (/ until |"/.test(u[2])) return false; s = `${cap(u[2])} until ${u[1]}`; const w = /^(.+?), where X is (.+) until end of turn$/.exec(s); if (w) s = `${w[1]} until end of turn, where X is ${w[2]}`; }
  // Il soggetto più corto che si legge: "Target creature an opponent controls" contiene già altri verbi.
  const re = /(?:^|\s)((?:each )?(?:gets?|gains?|loses?|becomes?|has|have|can't|can|doesn't|don't|phases? out|attacks?|blocks?))\b/g;
  let k: RegExpExecArray | null;
  while ((k = re.exec(s))) {
    const at = k.index + (s[k.index] === ' ' ? 1 : 0);
    const subj = s.slice(0, at).trim(), p = s.slice(at);
    if (!subj || /^(?:~|You|If|When|Whenever|As|At|The next|During|For)\b/.test(subj)) return false;
    if (attempt(st, (c) => predicate(c, subj, p))) return true;
  }
  return false;
});
export function predicate(st: St, subj: string, p0: string): boolean {
  let p = third(p0.replace(/^each /, ''));
  const minus = /gets [-−]|loses|can't|doesn't untap|attacks|becomes (?!a |an )|gets \+\d+\/-/.test(p) && !/can't be blocked|can't be (?:countered|the target)/.test(p);
  if (/^gains control\b/.test(p)) return false;
  let w: { s: string; x?: Num; times?: Num } | undefined;
  const two = /^(.+?) and ((?:(?:up to one )?(?:other )?target|each other) .+)$/.exec(subj);
  let r: Ref | undefined;
  if (two) {
    const a = perms(st, two[1], minus), A = a && { ...a }, b = A && perms(st, two[2], minus);
    if (!A || !b || b.kind !== 'perm') return false;
    const v = nv(st);
    st.steps.push({ op: 'join', v, from: [A.v, b.v] });
    r = { v, one: false, kind: 'perm' };
    setObj(st, r);
  } else r = perms(st, subj, minus);
  if (!r || r.kind !== 'perm' || r.mix) return false;
  if (/^phases out$/.test(p)) p = 'phases out';
  st.self = true;
  w = withNum(st, p.replace(/ until end of turn(, where X is | for each )/, '$1').replace(/^(.*?)(, where X is .+| for each .+)$/, (x) => x));
  const eot = / until end of turn/.test(p);
  if (w && w.s !== p && eot && !/ until end of turn/.test(w.s)) w.s += ' until end of turn';
  st.self = false;
  if (!w) return false;
  if (w.x === undefined && /\bX\b/.test(w.s)) { w.x = X; if (word('X') === undefined) return false; }
  p = w.s.replace(/^(gets [+-]\S+) and gains additional /, '$1 and gains ').replace(/^gets an additional /, 'gets ');
  const e = pred(p) ?? predOne(p);
  if (!e || (w.x !== undefined && !usesX(e))) return false;
  if (w.times !== undefined) return false;
  st.steps.push({ op: 'do', v: r.v, e, ...(w.x !== undefined && { x: w.x }) });
  if (!st.way || st.way.verb !== 'destroyed') st.way = st.way ?? undefined;
  return true;
}
/** "gets +1/+1 and gains flying until end of turn" con liste di abilità che il motore legge solo separate. */
function predOne(p: string): Effect[] | undefined {
  let m = /^gets ([+-]\w+\/[+-]\w+)(?:,)? and gains (.+?) until end of turn$/.exec(p);
  if (m) { const a = pred(`gets ${m[1]} until end of turn`), b = pred(`gains ${m[2]} until end of turn`); return a && b && a.length === 1 && b.length === 1 ? [...a, ...b] : undefined; }
  m = /^gains (.+?) until end of turn$/.exec(p);
  const k = m && parseKeywordList(m[1]);
  return k?.length ? [{ kind: 'pump', power: 0, toughness: 0, keywords: k, target: 'permanent' } as Effect] : undefined;
}

// ---------------------------------------------------------------------------------------------
// Giocatori
// ---------------------------------------------------------------------------------------------

/** Quello che un giocatore fa ("draws two cards"), con un numero o un gruppo del contesto. */
export function act(st: St, pv: string, p0: string): boolean {
  let p = p0;
  let m: RegExpExecArray | null;
  const keep = st.ply;
  if (pv === 'you' && /\bdiscarded\b/.test(st.text) && /\bdiscard\b/.test(p)) return false;
  if (/^(?:discards?|exiles?) (?:that|the chosen|those|it|them|the)\b/.test(p)) {
    const r = /^\w+ (?:them|those|the chosen cards)/.test(p) ? st.card : st.card;
    if (!r || !/^(?:discards?|exiles?) (?:(?:that|the chosen|those|the exiled) cards?|it|them)$/.test(p)) return false;
    st.steps.push(/^d/.test(p) ? { op: 'disc', v: r.v } : { op: 'move', v: r.v, to: 'exile' });
    st.way = { v: r.v, verb: /^d/.test(p) ? 'discarded' : 'exiled' };
    return true;
  }
  if ((m = /^(?:shuffles?|then shuffles?)(?: their library)?$/.exec(p))) { st.steps.push({ op: 'shuf', pv }); return true; }
  if ((m = /^shuffles? (?:their (hand|graveyard)|their hand and (graveyard)) into their library$/.exec(p))) { st.steps.push({ op: 'zone2lib', pv, z: m[2] ? ['hand', 'gy'] : m[1] === 'hand' ? ['hand'] : ['gy'] }); return true; }
  if ((m = /^draws? (?:that many|as many) cards?(?: as they discarded this way)?$/.exec(p)) && st.way?.verb === 'discarded') return false;
  if ((m = new RegExp(`^gets? (${NW}) poison counters?$`).exec(p))) { const n = word(m[1]); if (n === undefined) return false; st.steps.push({ op: 'poison', pv, n }); return true; }
  // Dalla mano al campo, dal cimitero alla mano…: ognuno sceglie tra le sue carte.
  if ((m = new RegExp(`^(puts?|returns?|exiles?|chooses?) (${NW}|up to ${NW}|any number of) (.*?cards?(?: with .+?)?) (?:from|in) their (hand|graveyard)(?: ((?:to|onto|into|on) .+))?$`).exec(p))) {
    const c = count(m[2]), g = group(st, m[3], true), d = m[5] ? dest(m[5].replace(/^to (?=the battlefield)/, 'onto ').replace(/^to (?=their hand)/, 'into ')) : undefined;
    const ex = /^exile/.test(m[1]), ch = /^choose/.test(m[1]);
    if (!c || !g || (m[5] ? !d : !ex && !ch) || (d && (ex || ch))) return false;
    const v = nv(st), one = nv(st);
    st.steps.push({ op: 'join', v, from: [] }, { op: 'forp', pv, as: 'pc', body: [{ op: 'zpick', v: one, by: 'pc', pv: 'pc', z: m[4] === 'hand' ? 'hand' : 'gy', g, min: c.min, max: c.max, ...((ex || (d && d.to !== 'bf' && d.to !== 'hand')) && { worst: true }) }, ...(d?.to === 'bf' ? [{ op: 'move', v: one, to: 'bf', ctl: 'pc', ...(d.tap && { tap: true }) } as Step] : []), { op: 'join', v, from: [v, one] }] });
    setObj(st, { v, one: c.max === 1 && !manyP(st, pv), kind: d?.to === 'bf' ? 'perm' : 'card' });
    if (d && d.to !== 'bf') st.steps.push({ op: 'move', v, to: d.to });
    if (ex) { st.steps.push({ op: 'move', v, to: 'exile' }); }
    st.way = { v, verb: ex ? 'exiled' : ch ? 'chosen' : 'put' };
    return true;
  }
  if ((m = /^loses? half their life, rounded up$/.exec(p)) && pv === 'you') { st.steps.push({ op: 'half', what: 'life' }); return true; }
  if ((m = /^reveals? their hand$/.exec(p))) { const v = nv(st); st.steps.push({ op: 'zsel', v, z: 'hand', pv, g: { sp: '' } }); setObj(st, { v, one: false, kind: 'card' }); st.way = { v, verb: 'revealed' }; st.rest = `hand:${pv}`; return true; }
  if ((m = new RegExp(`^(sacrifices?|exiles?|chooses?|returns?) (that many|${NW}|any number of|up to ${NW}) (.+?)(?: of their choice)?(?: they control)?(?: to (?:its owner's|their owners'|their owner's) hands?)?$`).exec(p)) && !/\bcards?\b|graveyard|library|\bfor each\b|equal to|unless|~/.test(p)) {
    // "their" al singolare: ogni giocatore sceglie tra i suoi.
    const c = m[2] === 'that many' ? (st.chosen?.num ? { min: { k: 'var', v: st.chosen.num } as Num, max: { k: 'var', v: st.chosen.num } as Num } : undefined) : count(m[2]);
    const ex = /^(.+?) (?:they control )?with the (greatest|highest|least|lowest) (power|mana value|toughness) among (?:the )?(.+?) (?:they control|that player controls)$/.exec(m[3]);
    if (!c) return false;
    const g = group(st, (ex ? ex[1] : m[3]).replace(/ they control$/, ''));
    if (g && ex) { const all = group(st, ex[4]); if (!all || all.sp.replace('§', ' or ') !== g.sp.replace('§', ' or ') && all.sp !== '') return false; g.ext = [ex[3] === 'power' ? 'pw' : ex[3] === 'toughness' ? 'th' : 'mv', /great|high/.test(ex[2]) ? 'max' : 'min']; }
    if (!g || g.pv || g.who) return false;
    g.pv = 'pc';
    const v = nv(st), one = nv(st);
    if (/^return/.test(m[1]) && !/ to (?:its|their)/.test(p)) return false;
    st.steps.push({ op: 'join', v, from: [] }, { op: 'forp', pv, as: 'pc', body: [{ op: 'pick', v: one, by: 'pc', g, min: c.min, max: c.max, harm: !(/^choose/.test(m[1]) && (/\b[Oo]ther\b|\bthe rest\b|not chosen/.test(st.text) || !harmful(st))) }, { op: 'join', v, from: [v, one] }] });
    setObj(st, { v, one: c.max === 1 && !manyP(st, pv), kind: 'perm' });
    if (/^sac/.test(m[1])) { st.steps.push({ op: 'sac', v }); st.way = { v, verb: 'sacrificed' }; }
    else if (/^exile/.test(m[1])) { st.steps.push({ op: 'move', v, to: 'exile' }); st.way = { v, verb: 'exiled' }; st.card = st.obj; }
    else if (/^return/.test(m[1])) { st.steps.push({ op: 'move', v, to: 'hand' }); st.way = { v, verb: 'returned' }; }
    st.ply = keep;
    return true;
  }
  const many = manyP(st, pv);
  const from = st.steps.length;
  if (pv !== 'you') st.ply = many ? 'pc' : pv;
  const w = withNum(st, p);
  st.ply = keep;
  if (!w) return false;
  if (w.x === undefined && /\bX\b/.test(w.s)) { if (word('X') === undefined) return false; w.x = X; }
  const t = imper(w.s);
  if (!t) return false;
  // Con "your" al posto di "their" il senso deve restare quello: niente altri giocatori o oggetti già nominati.
  if (/\b(?:that|those|it|them|its)\b/.test(t.replace(/\bthat's\b|\bthat are\b/g, '')) && !(/token/.test(t) && !/\b(?:that|it|them|those|its)\b/.test(t.replace(/\bthat's\b|\bthat are\b|"[^"]*"/g, ''))) && !/^(?:Search|You may search|Reveal)/.test(t)) return false;
  const e = selfEff(t);
  if (!e || (w.x !== undefined && !usesX(e))) return false;
  const tok = /\btokens?\b/.test(t);
  // "Each player draws a card for each creature they control": il numero è diverso per ognuno.
  if (many && JSON.stringify([st.steps.slice(from), w.x, w.times]).includes('"pc"')) {
    const body = st.steps.splice(from);
    st.steps.push({ op: 'forp', pv, as: 'pc', body: [...body, { op: 'effp', pv: 'pc', e, ...(w.x !== undefined && { x: w.x }), ...(w.times !== undefined && { times: w.times }) }] });
    return true;
  }
  const out = tok ? nv(st) : undefined;
  st.steps.push({ op: 'effp', pv, e, ...(w.x !== undefined && { x: w.x }), ...(w.times !== undefined && { times: w.times }), ...(out && { out }) });
  if (out) setObj(st, { v: out, one: /^Create an? /.test(t) && w.times === undefined && !manyP(st, pv), kind: 'perm', tok: true });
  return true;
}
/** Il giocatore è più d'uno? ("each opponent"). */
export const manyP = (st: St, pv: string) => st.steps.some((s) => (s.op === 'pset' || s.op === 'pjoin' || (s.op === 'ppick' && s.max !== undefined)) && s.out === pv);

RULES.push((st, s) => {
  const m = new RegExp(`^(You and (?:target (?:player|opponent)|that player)(?: each)?|(?:Two|Three|Any number of|Up to \\w+|One or two) target (?:players|opponents)(?: each)?|You|Target (?:player|opponent)|That player|That opponent|The player|They|Each (?:other )?(?:player|opponent)(?: other than (?:that player|its controller))?|Each (?:player|opponent) who .+?|An opponent|(?:Its|Their|The|${THAT.replace('(?:that', '(?:That')}'s) (?:controller|owner)s?|The (?:controller|owner) of that \\w+) ((?:may )?(?:draw|discard|gain|lose|create|mill|sacrifice|exile|return|put|reveal|search|shuffle|scry|scrie|surveil|get|untap|investigate|proliferate|incubate|choose|manifest|become|take|add|skip|tap|look|cloak|discover|can't)(?:s|es)?\\b.*)$`).exec(s);
  if (!m || (m[1] === 'They' && !st.ply)) return false;
  const p = m[2];
  const harm = /^(?:discard|lose|mill|sacrifice|exile|reveal|return|skip|can't|choose)/.test(p);
  if (m[1] === 'You' && /^may /.test(p)) return false;
  const pv = player(st, m[1], harm);
  if (!pv) return false;
  if (m[1] !== 'You') st.ply = pv;
  if (/^may /.test(p)) return mayDo(st, pv, p.slice(4));
  return chain(st, p, (c, q) => act(c, pv, q));
});
/** "draws a card and loses 1 life", "discards two cards, then draws a card": ogni pezzo con lo stesso soggetto. */
export function chain(st: St, p: string, f: (st: St, q: string) => boolean): boolean {
  if (attempt(st, (c) => f(c, p))) return true;
  const cuts = [...p.matchAll(/,? and then |, then |, and |,? and |, /g)];
  for (const k of cuts) {
    const a = p.slice(0, k.index), b = p.slice(k.index! + k[0].length);
    if (!/^(?:draw|discard|gain|lose|create|mill|sacrifice|exile|return|put|reveal|search|shuffle|scrie|scry|surveil|get|untap|investigate|proliferate|may|choose|it |you |that |~ |each |target |its |then )/.test(b)) continue;
    if (attempt(st, (c) => f(c, a) && (/^(?:it|you|that|~|each|target|its) /.test(b) ? sentence(c, cap(b)) : chain(c, b, f)))) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------------------------
// Contromagie
// ---------------------------------------------------------------------------------------------

rule(/^Counter (.+?)(?: unless (?:its controller|that player|they) pays? (.+))?$/, (st, m) => {
  const r = /^(?:that spell|it|the spell)$/.test(m[1]) ? st.spell : spellTarget(st, m[1]);
  if (!r) return false;
  const c: Step = { op: 'ctrspell', v: r.v };
  if (!m[2]) { st.steps.push(c); st.way = { v: 'ctd', verb: 'countered' }; return true; }
  const p = nv(st, 'p');
  st.steps.push({ op: 'pof', v: r.v, out: p });
  st.ply = p;
  let q: RegExpExecArray | null;
  let u: Partial<Extract<Step, { op: 'unless' }>> | undefined;
  if (/^(?:\{[^}]+\})+$/.test(m[2])) { if (/\{X\}/.test(m[2])) { if (m[2] !== '{X}' || word('X') === undefined) return false; u = { n: X }; } else u = { mana: m[2] }; }
  else if ((q = /^\{X\}, where X is (.+)$/.exec(m[2]))) { const n = number(st, q[1]); if (n === undefined) return false; u = { n }; }
  else if ((q = /^\{(\d+)\} for each (.+)$/.exec(m[2])) || (q = /^\{1\} plus an additional \{(1)\} for each (.+)$/.exec(m[2]))) {
    const w = withNum(st, `${q[1]} life for each ${q[2]}`);
    if (!w || w.x === undefined) return false;
    u = { n: /plus an/.test(m[2]) ? { k: 'sum', a: w.x, b: 1 } : w.x };
  }
  if (!u) return false;
  st.steps.push({ op: 'unless', pv: p, ...u, t: [], e: [c] });
  st.way = { v: 'ctd', verb: 'countered' };
  return true;
});
rule(/^If (?:that spell|the spell|it|a spell|a permanent spell|an artifact or creature spell) (?:is|would be) countered this way, (exile it|put (?:it|that card) (?:on top of its owner's library|on the bottom of its owner's library|into its owner's hand)) instead of putting it into (?:its owner's|that player's) graveyard$/, (st, m, s) => {
  if (/permanent|artifact/.test(s.slice(0, 40))) return false;
  const to = /exile/.test(m[1]) ? 'exile' : /top/.test(m[1]) ? 'top' : /bottom/.test(m[1]) ? 'bottom' : 'hand';
  const fix = (xs: Step[]): boolean => { for (const x of xs) { if (x.op === 'ctrspell') { x.to = to; return true; } if (x.op === 'unless' && fix([...x.t, ...(x.e ?? [])])) return true; } return false; };
  if (!fix(st.steps)) return false;
  st.card = { v: 'ctd', one: true, kind: 'card' };
  return true;
});

// ---------------------------------------------------------------------------------------------
// Cimiteri
// ---------------------------------------------------------------------------------------------

const BF = "onto the battlefield|to the battlefield";
rule(new RegExp(`^(Return|Put) (.+?) (${BF})( tapped)?( under your control| under (?:its|their) owners?'?s? control)?( tapped)?(?: with (?:an additional|a|(two|three|four|X) additional|(two|three|four|X)) \\+1/\\+1 counters? on (?:it|them))?$`), (st, m, s) => {
  if (/\bhand\b|library|\btokens?\b/.test(m[2])) return false;
  const r = /graveyard/.test(m[2]) ? graveCards(st, m[2]) : /^(?:it|them|that card|those cards|the exiled cards?|the chosen cards?|that creature card|those creature cards)$/.test(m[2]) ? (/^(?:it|them)$/.test(m[2]) ? st.obj : st.card ?? st.obj) : undefined;
  if (!r) return false;
  if (!/graveyard/.test(m[2]) && r.one === /s$|^them$/.test(m[2])) return false;
  const k = m[7] ?? m[8];
  const n = / counters? on/.test(s) ? (k ? word(k) : 1) : undefined;
  if (n !== undefined && typeof n !== 'number') return false;
  const own = /owner/.test(m[5] ?? '');
  st.steps.push({ op: 'move', v: r.v, to: 'bf', ...(!own && { ctl: 'you' }), ...((m[4] || m[6]) && { tap: true }), ...(n !== undefined && { ctr: n }) });
  setObj(st, { v: r.v, one: r.one, kind: 'perm' }, 'creature permanent');
  st.way = { v: r.v, verb: 'returned' };
  return true;
});
rule(/^(.+? (?:onto|to) the battlefield(?: tapped)?(?: under (?:your|its owner's|their owners') control)?) with (an?|two|three|four|five|X) ([a-z]+) counters? on (?:it|them|each of them)$/, (st, m) => {
  if (/^(?:additional)$/.test(m[3]) || !sentence(st, m[1]) || st.obj?.kind !== 'perm') return false;
  const n = word(m[2]), e = verb((t) => `Put X ${m[3]} counters on ${t}`);
  if (n === undefined || !e || !usesX(e)) return false;
  st.steps.push({ op: 'do', v: st.obj.v, e, x: n });
  return true;
});
rule(/^(Return|Put) (.+?) (?:to|into) (?:your hand|its owner's hand|their owners' hands|their hand)$/, (st, m) => {
  const r = /graveyard/.test(m[2]) ? graveCards(st, m[2]) : /^(?:it|them|that card|those cards|the chosen cards?|the exiled cards?|the revealed cards?)$/.test(m[2]) ? st.card ?? st.obj : undefined;
  if (!r || (!/graveyard/.test(m[2]) && r.one === /s$|^them$/.test(m[2]))) return false;
  st.steps.push({ op: 'move', v: r.v, to: 'hand' });
  st.way = { v: r.v, verb: 'returned' };
  return true;
});
rule(/^Exile (.+)$/, (st, m) => {
  if (!/graveyard/.test(m[1]) || /\blibrary\b|\bhand\b/.test(m[1])) return false;
  const r = graveCards(st, m[1]);
  if (!r) return false;
  st.steps.push({ op: 'move', v: r.v, to: 'exile' });
  st.way = { v: r.v, verb: 'exiled' };
  return true;
});
rule(/^(?:Put|Shuffle) (.+?) (on top of|on the bottom of|into) (?:your|its owner's|their owners'|their) librar(?:y|ies)(?: in any order| in a random order)?$/, (st, m, s) => {
  if (!/graveyard/.test(m[1]) || (m[2] === 'into') !== /^Shuffle/.test(s)) return false;
  const r = graveCards(st, m[1]);
  if (!r) return false;
  const p = nv(st, 'p');
  if (m[2] === 'on top of' && !r.one) st.steps.push({ op: 'order', v: r.v });
  st.steps.push({ op: 'pof', v: r.v, out: p, own: true }, { op: 'move', v: r.v, to: m[2] === 'on top of' ? 'top' : 'bottom' });
  if (m[2] === 'into') st.steps.push({ op: 'shuf', pv: p });
  return true;
});

// ---------------------------------------------------------------------------------------------
// Grimorio e mano
// ---------------------------------------------------------------------------------------------

const LIB = "(your library|target player's library|target opponent's library|that player's library|their library|each player's library|each opponent's library|its owner's library|its controller's library)";
export function lib(st: St, s: string): string | undefined {
  if (s === 'your library') return 'you';
  if (/^(?:that player's|their)/.test(s)) return st.ply;
  if (/^target/.test(s)) return tgtPlayer(st, /opponent/.test(s) ? 'opponent' : 'player', true);
  return player(st, s.replace(/'s library$/, ''), true);
}
rule(new RegExp(`^(Look at|Reveal|Exile|Mill) the top (?:(${NW}|X plus one) )?cards? of ${LIB}(?:, where X is (.+))?$`), (st, m) => {
  const pv = lib(st, m[3]);
  if (!pv) return false;
  const n = m[4] ? (m[2] === 'X' ? number(st, m[4]) : undefined) : m[2] === 'X plus one' ? ({ k: 'x', plus: 1 } as Num) : m[2] ? word(m[2]) : 1;
  if (n === undefined) return false;
  const v = nv(st);
  st.steps.push({ op: 'top', v, pv, n, ...(m[1] === 'Reveal' && { show: true }) });
  setObj(st, { v, one: n === 1 && !manyP(st, pv), kind: 'card' });
  if (m[1] === 'Exile') { st.steps.push({ op: 'move', v, to: 'exile' }); st.way = { v, verb: 'exiled' }; }
  else st.way = { v, verb: 'revealed' };
  st.rest = v;
  st.shown = v;
  return true;
});
rule(new RegExp(`^(?:(Target player|Target opponent|That player|Each player|Each opponent|Its controller|Its owner) (reveals|exiles)|(Reveal|Exile)) cards from the top of (?:your|their) library until (?:you|they) (?:reveal|exile) (${NW}) (.+?)$`), (st, m) => {
  const pv = m[1] ? player(st, m[1], true) : 'you';
  const n = word(m[4]);
  if (!pv || n === undefined) return false;
  const g = group(st, m[5], true);
  if (!g) return false;
  if (m[1]) st.ply = pv;
  const v = nv(st), rest = nv(st);
  st.steps.push({ op: 'until', v, rest, pv, g, n });
  const all = nv(st);
  st.steps.push({ op: 'join', v: all, from: [v, rest] });
  if (/^exile/i.test(m[2] ?? m[3])) st.steps.push({ op: 'move', v: all, to: 'exile' });
  setObj(st, { v, one: n === 1 && !manyP(st, pv), kind: 'card' });
  st.rest = rest;
  st.shown = all;
  st.way = { v: all, verb: /^exile/i.test(m[2] ?? m[3]) ? 'exiled' : 'revealed' };
  return true;
});
type Dest = { to: 'hand' | 'bf' | 'gy' | 'exile' | 'top' | 'bottom'; tap?: boolean; rand?: boolean; ctl?: string; order?: boolean };
export function dest(s: string): Dest | undefined {
  let m: RegExpExecArray | null;
  if (/^into (?:your|their|its owner's|their owners'|that player's) hands?$/.test(s)) return { to: 'hand' };
  if ((m = /^onto the battlefield( tapped)?( under your control| under their control| under (?:its|their) owners?'?s? control)?( tapped)?$/.exec(s))) return { to: 'bf', ...((m[1] || m[3]) && { tap: true }), ...(m[2] === ' under your control' || !m[2] ? { ctl: 'you' } : {}) };
  if (/^into (?:your|their|its owner's|that player's|their owners') graveyards?$/.test(s)) return { to: 'gy' };
  if (/^into exile$/.test(s)) return { to: 'exile' };
  if ((m = /^on the bottom(?: of (?:your|their|its owner's|that player's|their owners') librar(?:y|ies))?(?: in (a random|any) order)?$/.exec(s))) return { to: 'bottom', ...(m[1] === 'a random' && { rand: true }) };
  if ((m = /^(?:back )?on top(?: of (?:your|their|its owner's|that player's|their owners') librar(?:y|ies))?(?: in (?:any|the same) order)?$/.exec(s))) return { to: 'top', order: true };
  return undefined;
}
const DEST = "(?:into|onto|on|back on) .+?";
export function put(st: St, v: string, d: Dest, many = true): void {
  if (d.order && many) st.steps.push({ op: 'order', v });
  st.steps.push({ op: 'move', v, to: d.to, ...(d.tap && { tap: true }), ...(d.rand && { rand: true }), ...(d.ctl && { ctl: d.ctl }) });
}
/** Quello che resta delle carte rivelate, tolte quelle prese. */
export function left(st: St, taken: string): string | undefined {
  if (!st.rest || st.rest.startsWith('hand:')) return undefined;
  const v = nv(st);
  st.steps.push({ op: 'filt', v, from: st.rest, not: taken });
  st.rest = v;
  return v;
}
rule(/^(You may p|P|You may r|R)(?:ut|eveal) (.+?) (?:from among (?:them|those cards|the revealed cards|the exiled cards|the milled cards|cards revealed this way)|of (?:them|those cards)|revealed this way|exiled this way|milled this way|(?<=^(?:You may p|P)ut (?:one|two|three))(?= ))(?:,? and put (?:it|them|that card|those cards))? (into|onto|on) (.+)$/, (st, m, s) => {
  if (!st.rest || st.rest.startsWith('hand:')) return false;
  const src = st.rest;
  const all = /^all\b/.exec(m[2]);
  if (/^all (?:of the )?cards?$/.test(m[2])) return false;
  const two = / and (the (?:rest|others?)(?: of (?:them|those cards|the revealed cards))?) ((?:into|onto|on) .+)$/.exec(m[4]);
  const d = dest(`${m[3]} ${two ? m[4].slice(0, two.index) : m[4]}`);
  const d2 = two ? dest(two[2]) : undefined;
  if (!d || (two && !d2)) return false;
  void s;
  const c = all ? undefined : (() => { const q = new RegExp(`^(up to ${NW}|any number of|${NW})(?: (.+))?$`).exec(m[2]); return q ? { c: count(q[1]), d: q[2] } : undefined; })();
  if (!all && !c?.c) return false;
  const desc = all ? m[2].slice(4) : c!.d ?? 'cards';
  const g = group(st, desc, true);
  if (!g) return false;
  g.of = src;
  const v = nv(st);
  const z = st.way?.verb === 'exiled' ? 'exile' : st.way?.verb === 'milled' ? 'gy' : 'lib';
  if (all) st.steps.push({ op: 'filt', v, from: src, g });
  else st.steps.push({ op: 'zpick', v, z, pv: '*', g, min: /^You may/.test(m[1]) ? 0 : c!.c!.min, max: c!.c!.max });
  const rest = left(st, v);
  if (!rest) return false;
  put(st, v, d, !!all || c!.c!.max !== 1);
  setObj(st, { v, one: !all && c!.c!.max === 1, kind: d.to === 'bf' ? 'perm' : 'card' });
  if (d.to !== 'bf') st.card = st.obj;
  st.way = { v, verb: 'put' };
  if (d2) put(st, rest, d2);
  return true;
});
rule(/^(?:Then )?(?:[Pp]ut|[Ss]huffle|[Ee]xile) (?:the (?:rest|others?|other cards?)|the rest of (?:the revealed cards|those cards|the cards|the exiled cards)|(?:all|the) other cards (?:revealed|exiled) this way|all cards (?:revealed|exiled) this way|the revealed cards|the remaining cards)(?: (.+?)|)$/, (st, m, s) => {
  const v = /all cards (?:revealed|exiled) this way|the revealed cards$/.test(s.replace(/ (?:on|into|onto) .+$/, '')) && !/rest of/.test(s) ? st.shown : st.rest;
  if (!v || v.startsWith('hand:')) return false;
  if (/huffle/.test(s.slice(0, 13))) { if (!/^into (?:your|their) library$/.test(m[1] ?? '')) return false; const pv = nv(st, 'p'); st.steps.push({ op: 'pof', v, out: pv, own: true }, { op: 'move', v, to: 'bottom' }, { op: 'shuf', pv: /your/.test(m[1]) ? 'you' : pv }); return true; }
  if (/xile/.test(s.slice(0, 11))) { if (m[1]) return false; st.steps.push({ op: 'move', v, to: 'exile' }); return true; }
  const d = m[1] ? dest(m[1]) : undefined;
  if (!d) return false;
  put(st, v, d);
  return true;
});
rule(/^(?:Then )?(?:[Pp]ut) (?:them|those cards|it|that card|the exiled cards?|the revealed card|the chosen cards) ((?:into|onto|on|back on) .+?)(?: and (?:the rest|all other cards revealed this way|the rest of the revealed cards) (?:(on|into) (.+)))?$/, (st, m, s) => {
  const r = st.card ?? (st.obj?.kind === 'card' ? st.obj : undefined);
  if (!r) return false;
  if (r.one !== /\bthat card|the revealed card|put it |the exiled card /i.test(s) && !/the exiled card/.test(s)) return false;
  const d = dest(m[1]);
  if (!d) return false;
  put(st, r.v, d, !r.one);
  if (d.to === 'bf') st.obj = st.perm = { v: r.v, one: r.one, kind: 'perm' };
  if (m[2]) {
    const d2 = dest(`${m[2]} ${m[3]}`);
    if (!d2 || !st.rest || st.rest.startsWith('hand:')) return false;
    // Dopo "until you reveal …" le altre carte sono già a parte.
    const o = st.steps.some((x) => x.op === 'until' && x.rest === st.rest) ? st.rest : left(st, r.v);
    if (!o) return false;
    put(st, o, d2);
  }
  return true;
});
rule(/^(?:(You may cast|Until end of turn, you may cast|Until end of turn, you may play|You may play|Until the end of your next turn, you may (?:play|cast)) )(it|them|that card|those cards|the exiled cards?|any number of spells|up to (?:one|two|three|four) (?:.*?)spells|(?:a|an) (?:.*?)spell|spells|cards exiled this way|lands and cast spells)((?: with mana value .+?)?)(?: from among (?:them|those cards|the exiled cards|cards exiled this way|those nonland cards|the cards exiled this way))?( this turn| until end of turn| until the end of your next turn| for as long as (?:it remains|they remain) exiled)?( without paying (?:its|their) mana costs?)?(, and (?:you may spend mana as though it were mana of any (?:color|type) to cast (?:that spell|those spells|it|them)|mana of any type can be spent to cast (?:it|them|that spell|those spells)))?$/, (st, m, s) => {
  const free = !!m[5];
  const now = free && !m[4] && !/^Until/.test(m[1]);
  const among = / from among /.test(s) || /^cards exiled/.test(m[2]);
  const r = among ? st.way ?? undefined : st.card ?? undefined;
  if (!r) return false;
  const v = among ? st.way!.v : (r as Ref).v;
  if (among && !/exiled|revealed|milled/.test(st.way!.verb)) return false;
  let g: Group | undefined;
  let max: Num = 999;
  const q = /^(?:(up to (?:one|two|three|four)|an?|any number of) )?(.*?)\s*spells?$/.exec(m[2]);
  if (q) {
    if (q[2] || m[3]) { g = group(st, `${q[2] ? `${q[2]} ` : ''}card${m[3]}`, true); if (!g) return false; }
    max = !q[1] || q[1].startsWith('any') ? 999 : q[1].startsWith('up to') ? word(q[1].slice(6))! : 1;
  } else if (/^(?:it|that card|the exiled card)$/.test(m[2])) { if (!among && !(r as Ref).one) return false; max = 1; } else if (m[3]) return false;
  if (now) {
    if (/play/.test(m[1])) return false;
    const rest = nv(st);
    st.steps.push({ op: 'cast', v, max, ...(g && { g }), left: rest });
    st.rest = rest;
    st.way = { v: 'cast', verb: 'cast' };
    return true;
  }
  if (!m[4] && !/^Until/.test(m[1])) return false;
  if (max !== 999 && !/^(?:it|that card|the exiled card)$/.test(m[2])) return false;
  const until = /next turn/.test((m[4] ?? '') + m[1]) ? 'next' : /as long as/.test(m[4] ?? '') ? 'exiled' : 'turn';
  let vv = v;
  // "cast" non comprende le terre.
  if (/cast$/.test(m[1]) || g) { vv = nv(st); st.steps.push({ op: 'filt', v: vv, from: v, g: g ?? { sp: 'nonland' } }); }
  st.steps.push({ op: 'play', v: vv, until, ...(free && { free: true }), ...(m[6] && { any: true }) });
  return true;
});
rule(/^You may cast (an?|any number of|up to two) (.*?)spells?((?: with mana value .+?)?) from your hand without paying (?:its|their) mana costs?$/, (st, m) => {
  const g = group(st, `${m[2]}card${m[3]}`, true);
  if (!g) return false;
  const v = nv(st);
  st.steps.push({ op: 'zsel', v, z: 'hand', pv: 'you', g }, { op: 'cast', v, max: m[1].startsWith('a') && m[1] !== 'any number of' ? 1 : m[1] === 'up to two' ? 2 : 999 });
  return true;
});
rule(/^You may cast (target |a |up to one target )(.+? card(?: with .+?)?) from (your graveyard|an opponent's graveyard|a graveyard|that player's graveyard) without paying its mana cost$/, (st, m) => {
  const r = graveCards(st, `up to one target ${m[2]} from ${m[3]}`);
  if (!r) return false;
  st.steps.push({ op: 'cast', v: r.v, max: 1, ex: true });
  return true;
});
rule(/^(?:If (?:that spell|a spell cast this way|it) would be put into (?:a|your|their|its owner's) graveyard(?: this turn)?, exile it instead)$/, (st) => { const c = st.steps.find((x) => x.op === 'cast') as Extract<Step, { op: 'cast' }> | undefined; if (c) c.ex = true; return !!c; });
rule(/^You may put (an?|up to (?:one|two|three)|any number of) (.+? cards?(?: with .+?)?) from your hand onto the battlefield( tapped)?$/, (st, m) => {
  const g = group(st, m[2], true);
  const c = count(m[1]);
  if (!g || !c) return false;
  const v = nv(st);
  st.steps.push({ op: 'zpick', v, z: 'hand', pv: 'you', g, min: 0, max: c.max }, { op: 'move', v, to: 'bf', ctl: 'you', ...(m[3] && { tap: true }) });
  setObj(st, { v, one: c.max === 1, kind: 'perm' });
  st.way = { v, verb: 'put' };
  return true;
});
rule(new RegExp(`^(?:Look at (target (?:player|opponent)'s|that player's) hand(?: and (choose .+))?|(Target (?:player|opponent)|That player) reveals their hand)$`), (st, m) => {
  const t = m[1] ?? m[3];
  const pv = /^that/i.test(t) ? st.ply : tgtPlayer(st, /opponent/.test(t) ? 'opponent' : 'player', true);
  if (!pv) return false;
  st.ply = pv;
  const v = nv(st);
  st.steps.push({ op: 'zsel', v, z: 'hand', pv, g: { sp: '' } });
  setObj(st, { v, one: false, kind: 'card' });
  st.way = { v, verb: 'revealed' };
  st.rest = `hand:${pv}`;
  return m[2] ? sentence(st, cap(m[2])) : true;
});
rule(new RegExp(`^(?:You (may )?choose|Choose) (up to ${NW}|${NW}) (.*?cards?(?: with .+?)?) from it$`), (st, m) => {
  const pv = st.rest?.startsWith('hand:') ? st.rest.slice(5) : undefined;
  const c = count(m[2]);
  const g = pv && group(st, m[3].replace(/noncreature, nonland/, 'noncreature nonland'), true);
  if (!pv || !g || !c) return false;
  const v = nv(st);
  st.steps.push({ op: 'zpick', v, z: 'hand', pv, by: 'you', g, min: m[1] ? 0 : c.min, max: c.max });
  setObj(st, { v, one: c.max === 1, kind: 'card' });
  st.way = { v, verb: 'chosen' };
  return true;
});
rule(/^You choose (an?) (.*?card(?: with .+?)?) from it or an? (.*?card(?: with .+?)?) from their graveyard$|^You choose (an?) (.*?card(?: with .+?)?) from (?:that player's|their) (?:graveyard or hand|hand or graveyard)( and exile it)?$/, (st, m) => {
  const pv = st.rest?.startsWith('hand:') ? st.rest.slice(5) : undefined;
  const g1 = pv && group(st, m[2] ?? m[5], true), g2 = pv && group(st, m[3] ?? m[5], true);
  if (!pv || !g1 || !g2) return false;
  const a = nv(st), b = nv(st), v = nv(st);
  st.steps.push({ op: 'zsel', v: a, z: 'hand', pv, g: g1 }, { op: 'zsel', v: b, z: 'gy', pv, g: g2 }, { op: 'join', v, from: [a, b] }, { op: 'zpick', v, z: 'any', pv, by: 'you', g: { sp: '', of: v }, min: 1, max: 1 });
  setObj(st, { v, one: true, kind: 'card' });
  if (m[6]) { st.steps.push({ op: 'move', v, to: 'exile' }); st.way = { v, verb: 'exiled' }; }
  return true;
});
rule(/^(?:Exile (?:that card|those cards|the chosen cards?))$/, (st) => { if (st.card === undefined) return false; st.steps.push({ op: 'move', v: st.card.v, to: 'exile' }); st.way = { v: st.card.v, verb: 'exiled' }; return true; });
rule(/^(?:Then s|S)huffle(?: your library)?$/, (st) => { st.steps.push({ op: 'shuf', pv: 'you' }); return true; });
rule(new RegExp(`^Search (your|target player's|target opponent's|that player's|their|its controller's|its owner's|that (?:spell|creature|land|permanent|card)'s (?:controller|owner)'s) (library|graveyard, hand, and library|library and graveyard|graveyard and library) for (?:(up to ${NW}|any number of|${NW}|all) )?(.+? cards?(?: (?:with(?! different names)|that) .+?)?|cards?(?: (?:with(?! different names)|that) .+?)?)( with different names)?(?:,? and (.+)|, (.+))?$`), (st, m) => {
  const own = m[1] === 'your';
  const pv = own ? 'you' : /controller|owner/.test(m[1]) ? player(st, m[1].slice(0, -2), true) : /target/.test(m[1]) ? tgtPlayer(st, /opponent/.test(m[1]) ? 'opponent' : 'player', true) : st.ply;
  if (!pv) return false;
  if (!own) st.ply = pv;
  const c = m[3] === 'all' ? { min: 0, max: 999 } : count(m[3] ?? 'a');
  const g = group(st, m[4], true);
  if (!g || !c) return false;
  const v = nv(st);
  const z: Zone = m[2] === 'library' ? 'lib' : /hand/.test(m[2]) ? 'gyhl' : 'gyl';
  st.steps.push({ op: 'zpick', v, z, pv, by: 'you', g, min: g.sp === '' && !g.q && !g.same ? c.min : 0, max: c.max, ...(m[5] && { dif: true }) });
  setObj(st, { v, one: c.max === 1, kind: 'card' });
  st.way = { v, verb: 'found' };
  st.rest = c.max === 1 ? undefined : v;
  const tail = m[6] ?? m[7];
  if (tail === 'exile the rest') { const r = nv(st); st.steps.push({ op: 'zsel', v: r, z, pv, g: { sp: '', ex: v } }, { op: 'move', v: r, to: 'exile' }); return true; }
  return !tail || foundTail(st, v, tail, c.max !== 1);
});
/** "reveal them, put them into your hand, then shuffle". */
export function foundTail(st: St, v: string, t0: string, many: boolean): boolean {
  let shuffle = false;
  for (const p of t0.split(/, then |,? and then |, and |, | and (?=put|exile|reveal|shuffle)/)) {
    const q = p.trim();
    let m: RegExpExecArray | null;
    if (/^(?:reveal (?:it|them|that card|those cards))$/.test(q)) { st.way = { v, verb: 'revealed' }; continue; }
    if (/^exile (?:it|them|that card|those cards)( face down)?$/.test(q)) { st.steps.push({ op: 'move', v, to: 'exile' }); st.way = { v, verb: 'exiled' }; continue; }
    if (/^shuffle$/.test(q)) { shuffle = true; st.steps.push({ op: 'shuf', pv: 'you' }); continue; }
    if ((m = /^put (?:it|them|that card|those cards) (.+)$/.exec(q))) {
      if (/on top/.test(m[1]) && !shuffle) return false;
      const d = dest(m[1]);
      if (!d) return false;
      put(st, v, d, many);
      if (d.to === 'bf') st.obj = st.perm = { v, one: !many, kind: 'perm' };
      continue;
    }
    return false;
  }
  return true;
}
rule(/^Mill (.+?) cards?$/, (st, m) => {
  const n = word(m[1]);
  if (n === undefined) return false;
  const v = nv(st);
  st.steps.push({ op: 'top', v, pv: 'you', n }, { op: 'effp', pv: 'you', e: [{ kind: 'mill', n: X_N }], x: n });
  setObj(st, { v, one: n === 1, kind: 'card' });
  st.way = { v, verb: 'milled' };
  if (groupOn30('activated')) st.shown = v;
  st.rest = v;
  return true;
});
rule(/^Discard (any number of|up to \w+|\w+) (.*?cards?)$/, (st, m) => {
  const c = count(m[1]);
  const g = group(st, m[2], true);
  if (!c || !g || c.min === 999) return false;
  const v = nv(st);
  st.steps.push({ op: 'zpick', v, z: 'hand', pv: 'you', g, min: c.min, max: c.max, worst: true, txt: 'quali carte scarti?' }, { op: 'disc', v });
  setObj(st, { v, one: c.max === 1, kind: 'card' });
  st.way = { v, verb: 'discarded' };
  return true;
});
rule(/^Draw that many cards(?: plus (\w+))?$/, (st, m) => { if (!st.way || !/discarded|returned|sacrificed|exiled|destroyed|put/.test(st.way.verb)) return false; const e = parseEffects('Draw X cards.'); if (!e) return false; const k = m[1] ? word(m[1]) : 0; if (typeof k !== 'number') return false; st.steps.push({ op: 'effp', pv: 'you', e, x: { k: 'size', v: st.way.v, plus: k } }); return true; });

// ---------------------------------------------------------------------------------------------
// Pedine
// ---------------------------------------------------------------------------------------------

/** "except it isn't legendary and it has haste" → i segni di exc23Card. */
export function except(s: string | undefined): string[] | undefined {
  if (!s) return [];
  const out: string[] = [];
  for (const p0 of s.split(/,? and (?=it|they|the|has|isn't|is )|, (?=it|they)/)) {
    const p = p0.replace(/^(?:it|they|the tokens?|the token) ?/, '').replace(/^(?:'s|'re|is|are) /, '').trim();
    let m: RegExpExecArray | null;
    if (/^(?:isn't|aren't) legendary$/.test(p)) out.push('nl');
    else if ((m = /^(?:has|have) (haste|flying|menace|trample|lifelink|vigilance|deathtouch)$/.exec(p))) out.push(`kw=${m[1]}`);
    else if ((m = /^(?:an? )?(\d+)\/(\d+)(?: (white|blue|black|red|green) ([A-Z]\w+))?(?: in addition to (?:its|their) other (?:colors and types|types))?$/.exec(p))) { out.push(`pt=${m[1]}/${m[2]}`); if (m[3]) out.push(`col=${{ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[m[3]]}${/addition/.test(p) ? '+' : ''}`, `${/addition/.test(p) ? 'sub' : 'setSub'}=${m[4]}`); }
    else if ((m = /^(?:an? )?(?:artifact|enchantment|([A-Z]\w+))(?: creatures?| artifacts?)? in addition to (?:its|their) other (?:creature )?types$/.exec(p))) out.push(m[1] ? `sub=${m[1]}` : `ty=${/enchantment/.test(p) ? 'Enchantment' : 'Artifact'}`);
    else return undefined;
  }
  return out;
}
rule(/^(?:Then )?[Cc]reate (an?|X|two|three|that many) (tapped )?tokens? that(?:'s a copy|'re copies| are copies) of ([^,]+?)(?:, except (.+))?$/, (st, m) => {
  if (m[1] === 'that many') return false;
  const n = word(m[1]);
  const fl = except(m[4]);
  if (n === undefined || !fl) return false;
  const card = /\bcards?\b/.test(m[3]);
  const r = card ? graveCards(st, m[3]) : perms(st, m[3], false);
  if (!r || r.kind === 'spell') return false;
  const out = nv(st);
  st.steps.push({ op: 'copy', v: r.v, n, ...((fl.length || m[2]) && { fl: [...fl, ...(m[2] ? ['tap'] : [])] }), out });
  setObj(st, { v: out, one: n === 1 && r.one, kind: 'perm', tok: true });
  return true;
});
rule(/^(Exile|Sacrifice) (it|them|that token|those tokens|the tokens?|that creature|those creatures) at the beginning of the next end step$/, (st, m) => {
  const r = /token/.test(m[2]) || /^(?:it|them)$/.test(m[2]) ? st.obj : st.perm;
  if (!r || (/token/.test(m[2]) && !r.tok) || r.kind !== 'perm' || r.one !== !/s$|^them$/.test(m[2])) return false;
  st.steps.push({ op: 'end', v: r.v, act: m[1] === 'Exile' ? 'exile' : 'sac' });
  return true;
});
rule(/^(?:Those tokens|They|That token|It|Those creatures|That creature|The tokens?) gains? haste$/, (st, m, s) => predicate(st, s.replace(/ gains? haste$/, ''), 'gains haste until end of turn') && !!m);

// ---------------------------------------------------------------------------------------------
// Ogni, se, puoi
// ---------------------------------------------------------------------------------------------

/** Una frase dentro un'altra: i bersagli nuovi si scelgono quando tocca a lei. Ritorna i suoi passi. */
export function inner(st: St, s: string): Step[] | undefined {
  const c = fork(st);
  const n = c.steps.length;
  const was = c.nested;
  c.nested = true;
  if (c.t30 && !c.loop) c.nested = false;
  if (!sentence(c, cap(s))) return undefined;
  const body = c.steps.splice(n);
  c.nested = was;
  become(st, c);
  return body;
}
/** Le pedine create a ogni giro di un "for each", tutte insieme ("Those tokens …"). */
function gather(st: St, body: Step[]): Ref | undefined {
  const outs = body.flatMap((s) => (s.op === 'copy' || s.op === 'effp') && s.out ? [s.out] : []);
  if (!outs.length) return undefined;
  const v = nv(st);
  st.steps.push({ op: 'join', v, from: [] });
  body.push({ op: 'join', v, from: [v, ...outs] });
  return { v, one: false, kind: 'perm', tok: true };
}
rule(/^For each (.+?), (.+)$/, (st, m) => {
  let from: string | undefined;
  let q: RegExpExecArray | null;
  const as = nv(st, 'it');
  const loop = st.loop;
  st.loop = true;
  if (/^(?:opponent|player|other player)$/.test(m[1])) {
    const pv = player(st, `each ${m[1]}`, false);
    if (!pv || /\bcopy ~|vote/.test(m[2])) return false;
    const keep = st.ply;
    st.ply = as;
    const body = inner(st, m[2]);
    st.ply = keep;
    st.loop = loop;
    if (!body) return false;
    const a = gather(st, body);
    st.steps.push({ op: 'forp', pv, as, body });
    if (a) setObj(st, a);
    return true;
  }
  if (/^of (?:those|them)|^(?:of )?those /.test(m[1]) && st.obj && !st.obj.one) from = st.obj.v;
  else if ((q = /^(.+?) (?:destroyed|exiled|returned|sacrificed|discarded|milled|revealed|put into [a-z' ]+?graveyards?|chosen|tapped)(?: [a-z' ]+?)? this way$/.exec(m[1])) && st.way) {
    from = st.way.v;
    if (!/^(?:cards?|permanents?)$/.test(q[1])) { const g = group(st, q[1], /\bcard\b/.test(q[1])); if (!g) return false; const v = nv(st); st.steps.push({ op: 'filt', v, from, g }); from = v; }
  } else if (/^(?:other )?[a-z ]*(?:creature|artifact|land|permanent|enchantment|token|[A-Z]\w+)\b/.test(m[1]) && !/\bcards?\b|^time\b/.test(m[1])) {
    const g = group(st, m[1]);
    if (!g) return false;
    from = nv(st);
    st.steps.push({ op: 'sel', v: from, g });
  }
  if (!from) return false;
  const kind = st.way?.v === from && /\bcard\b/.test(m[1]) ? 'card' : 'perm';
  const [o, p, pm, cd] = [st.obj, st.ply, st.perm, st.card];
  const hs = st.hist;
  st.obj = st.perm = { v: as, one: true, kind };
  st.hist = [...(hs ?? []), st.obj];
  if (kind === 'card') st.card = st.obj;
  const body = inner(st, m[2]);
  st.obj = o; st.ply = p; st.perm = pm; st.card = cd; st.hist = hs;
  st.loop = loop;
  if (!body) return false;
  const a = gather(st, body);
  st.steps.push({ op: 'for', v: from, as, body });
  if (a) setObj(st, a);
  return true;
});
rule(/^(?:Then )?[Ii]f (.+?), (.+)$/, (st, m) => {
  if ((/ instead$|^instead |, instead /.test(m[2]) && !/ would die this turn, exile it instead$/.test(m[2])) || / would die$/.test(m[1]) || /^(?:you do|you don't|they do|they don't|that player does|that player doesn't|you can't|a player does|no one does|no player does)$/.test(m[1])) return false;
  // La condizione può contenere virgole: si prova dalla più corta.
  const whole = `${m[1]}, ${m[2]}`;
  const cuts = [...whole.matchAll(/, /g)].map((x) => x.index!);
  for (const k of cuts) {
    if (attempt(st, (c) => {
      const cc = cond(c, whole.slice(0, k));
      if (!cc) return false;
      const t = inner(c, whole.slice(k + 2));
      if (!t?.length) return false;
      const step: Step = { op: 'if', c: cc, t };
      c.steps.push(step);
      c.open = { op: 'if', at: step };
      return true;
    })) return true;
  }
  return false;
});
/** "If C, B instead": B al posto dell'ultima frase. */
rule(/^If (.+?), (?:instead (.+)|(.+?) instead)$/, (st, m) => {
  const last = st.mark, before = st.before;
  if (last === undefined || !before) return false;
  const body = m[2] ?? m[3];
  // "that card", "it": l'oggetto scelto dalla frase di prima serve a tutti e due i rami; altrimenti il secondo sceglie da capo.
  const refs = /\b(?:that (?:card|creature|permanent)|it|them|those (?:creatures|permanents))\b/.test(body) && !/\b(?:search|choose|from among|of (?:them|those))\b|^(?:look|reveal)/i.test(body);
  const more = /^create (\w+) of those tokens$/.exec(body);
  if (more) {
    const n = word(more[1]), i = st.steps.length - 1, x = st.steps[i];
    const c = n === undefined ? undefined : cond(st, m[1]);
    const e = x?.op === 'effp' && x.e.length === 1 && x.e[0].kind === 'token' ? x.e[0] : undefined;
    if (!c || !e || n === undefined || x.op !== 'effp' || x.x !== undefined) return false;
    st.steps[i] = { op: 'if', c, t: [{ ...x, e: [{ ...e, n: 1 }], times: n }], e: [x] };
    return true;
  }
  const old = st.steps.splice(last);
  let k = 0;
  if (refs) {
    k = old.findIndex((x) => !['pof', 'pset', 'sel', 'filt', 'pick', 'zpick', 'zsel', 'join', 'top'].includes(x.op));
    if (k < 0) return false;
  } else { st.obj = before.obj; st.perm = before.perm; st.card = before.card; st.rest = before.rest; st.way = before.way; st.shown = before.shown; }
  const rest0 = st.after?.rest;
  const c = cond(st, m[1]);
  if (!c) return false;
  st.steps.push(...old.slice(0, k));
  const t = inner(st, body);
  if (!t?.length) return false;
  const e = old.slice(k);
  if (st.rest && rest0 && st.rest !== rest0) e.push({ op: 'join', v: st.rest, from: [rest0] });
  // Dopo "or … instead" gli oggetti dei due rami sono diversi: si uniscono in uno solo.
  const o0 = st.after?.obj;
  if (!refs && st.obj && o0 && st.obj.v !== o0.v) { e.push({ op: 'join', v: st.obj.v, from: [o0.v] }); if (o0.one !== st.obj.one) setObj(st, { ...st.obj, one: false }); }
  st.steps.push({ op: 'if', c, t, e });
  return true;
});
rule(/^Otherwise, (.+)$/, (st, m) => {
  if (st.open?.op !== 'if') return false;
  const at = st.steps[st.steps.length - 1];
  if (at.op !== 'if' || at.e) return false;
  const e = inner(st, m[1]);
  if (!e) return false;
  const x = st.steps[st.steps.length - 1];
  if (x.op === 'if') x.e = e;
  return true;
});
export function mayDo(st: St, pv: string, what: string): boolean {
  if (/^(?:cast|play) /.test(what)) return false;
  // Più giocatori: ognuno decide per sé.
  if (pv !== 'you' && pv !== 'pc' && manyP(st, pv)) {
    const d = fork(st);
    d.steps = [];
    d.ply = 'pc';
    if (!mayDo(d, 'pc', what)) return false;
    st.i = d.i;
    st.steps.push({ op: 'forp', pv, as: 'pc', body: d.steps });
    return true;
  }
  const c = fork(st);
  const n = c.steps.length;
  c.nested = true;
  if (c.t30 && !c.loop) c.nested = false;
  if (!(pv === 'you' ? sentence(c, cap(what)) : chain(c, what, (d, q) => act(d, pv, q)))) return false;
  const t = c.steps.splice(n);
  c.nested = st.nested;
  const e: Step[] = c.rest !== st.rest && c.rest && st.rest && !st.rest.startsWith('hand:') ? [{ op: 'join', v: c.rest, from: [st.rest] }] : [];
  const step: Step = { op: 'may', ...(pv !== 'you' && { by: pv }), t, ...(e.length && { e }), txt: `vuoi farlo? (${what.length > 90 ? `${what.slice(0, 88)}…` : what})` };
  c.steps.push(step);
  c.open = { op: 'may', at: step };
  become(st, c);
  return true;
}
rule(/^You may (.+)$/, (st, m) => mayDo(st, 'you', m[1]));
rule(/^If (?:they do|that player does|its controller does), (.+)$/, (st, m) => {
  const at = st.steps[st.steps.length - 1];
  if (at?.op !== 'unless') return false;
  const b = inner(st, m[1]);
  const x = st.steps[st.steps.length - 1];
  if (!b || x.op !== 'unless') return false;
  x.t.push(...b);
  return true;
});
rule(/^(If (?:you do|they do|that player does)|If (?:you don't|they don't|that player doesn't)|Otherwise), (.+)$/, (st, m) => {
  const at = st.steps[st.steps.length - 1];
  if (!at || at.op !== 'may' || st.open?.op !== 'may') return false;
  const b = inner(st, m[2]);
  if (!b) return false;
  const x = st.steps[st.steps.length - 1] as Extract<Step, { op: 'may' }>;
  if (x.op !== 'may') return false;
  if (/n't|Otherwise/.test(m[1])) x.e = [...(x.e ?? []), ...b]; else x.t.push(...b);
  return true;
});
rule(/^(Destroy|Exile|Return|Tap) (.+?) unless (its controller|that player|they) pays? (.+)$/, (st, m) => {
  if (!sentence(st, `${m[1]} ${m[2]}`)) return false;
  const k = st.steps.findIndex((x) => ['kill', 'move', 'do'].includes(x.op));
  const body = st.steps.splice(k);
  if (!st.obj?.one) return false;
  const p = nv(st, 'p');
  st.steps.push({ op: 'pof', v: st.obj.v, out: p, ...(m[3] === 'that player' && /owner's hand/.test(m[2]) && { own: true }) });
  let q: RegExpExecArray | null;
  let u: Partial<Extract<Step, { op: 'unless' }>> | undefined;
  if (m[4] === '{X}' && word('X') !== undefined) u = { n: X };
  else if (/^(?:\{[^}X]+\})+$/.test(m[4])) u = { mana: m[4] };
  else if ((q = /^(\d+) life$/.exec(m[4]))) u = { life: Number(q[1]) };
  else if ((q = /^life equal to (.+)$/.exec(m[4]))) { const n = number(st, q[1]); if (n !== undefined) u = { life: n }; }
  if (!u) return false;
  st.steps.push({ op: 'unless', pv: p, ...u, t: [], e: body });
  return true;
});

// ---------------------------------------------------------------------------------------------
// Ripetere, diventare
// ---------------------------------------------------------------------------------------------

rule(/^(.+?) (twice|(?:X|two|three|four|five) times|a number of times equal to (.+))$/, (st, m) => {
  if (/"|,/.test(m[1])) return false;
  const n = m[3] ? number(st, m[3]) : m[2] === 'twice' ? 2 : word(m[2].split(' ')[0]);
  if (n === undefined) return false;
  const body = inner(st, m[1]);
  if (!body?.length) return false;
  st.steps.push({ op: 'rep', n, body });
  return true;
});
const COL1: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
const COLS = '((?:(?:white|blue|black|red|green)(?:, | and |, and )?)*) ?';
/** "becomes a blue Dragon with base power and toughness 4/4, loses all abilities, and gains flying". */
rule(new RegExp(`^(?:Until end of turn, )?(.+?) (loses all abilities and )?becomes an? ${COLS}((?:[A-Z][a-z]+ ?)*)((?:artifact |enchantment )?creature)?(?:,? with base power and toughness (\\w+)/(\\w+))?( in addition to its other types)?((?:,|,? and) loses all abilities)?(?:,? and (?:gains|has) ([a-z, ]+?))?( until end of turn)?$`), (st, m, s) => {
  if (/^(?:~|You|If)\b/.test(m[1]) || (!m[4]?.trim() && !m[5]) || (!m[6] && !m[8])) return false;
  const eot = !!m[11] || /^Until end of turn/.test(s);
  const p = m[6] ? word(m[6]) : undefined, t = m[7] ? word(m[7]) : undefined;
  if (m[6] && (p === undefined || t === undefined)) return false;
  const k = m[10] ? parseKeywordList(m[10]) : [];
  if (!k) return false;
  const r = perms(st, m[1], !m[8] && !!(m[2] || m[9]) && harmful(st));
  if (!r || r.kind !== 'perm' || r.mix) return false;
  st.steps.push({ op: 'become', v: r.v, ...(p !== undefined && { p, t }), sub: (m[4] ?? '').trim().split(' ').filter(Boolean), ty: [m[5]?.includes('artifact') && 'Artifact', m[5]?.includes('enchantment') && 'Enchantment', (m[5] || m[6]) && 'Creature'].filter(Boolean).join(' '), ...(m[3] && { col: [...m[3].matchAll(/white|blue|black|red|green/g)].map((x) => COL1[x[0]]).join('') }), ...((m[2] || m[9]) && { lose: true }), ...(m[8] && { add: true }), ...(k.length && { kw: k }), ...(eot && { eot: true }), tag: String(st.i) });
  return true;
});
rule(/^(They're|It's|Each of (?:them|those creatures) is|That creature is|Those creatures are|They are) (?:an? )?(white |blue |black |red |green )?((?:[A-Z][a-z]+ ?)+)(creatures? )?in addition to (?:its|their) other (?:colors and )?(?:creature )?types$/, (st, m) => {
  const r = st.perm;
  if (!r || r.one !== /^(?:It|That)/.test(m[1])) return false;
  st.steps.push({ op: 'become', v: r.v, sub: m[3].trim().split(' ').map((w) => sing(w)), add: true, ...(m[2] && { col: COL1[m[2].trim()] }), tag: String(st.i) });
  return true;
});

// ---------------------------------------------------------------------------------------------
// Tenerne qualcuno e togliere il resto
// ---------------------------------------------------------------------------------------------

rule(new RegExp(`^(Each (?:player|opponent)) chooses (up to ${NW}|${NW}|any number of) (.+?) they control(?:, then sacrifices the rest|, then sacrifices all other (.+?) they control)$`), (st, m) => {
  const pv = player(st, m[1], true);
  const c = count(m[2]);
  const g = group(st, m[3]);
  const all = group(st, m[4] ?? m[3]);
  if (!pv || !c || !g || !all) return false;
  const k = nv(st), v = nv(st);
  st.steps.push({ op: 'forp', pv, as: 'pc', body: [{ op: 'pick', v: k, by: 'pc', g: { ...g, pv: 'pc' }, min: c.min, max: c.max, txt: 'quali tieni?' }, { op: 'sel', v, g: { ...all, pv: 'pc', ex: k } }, { op: 'sac', v }] });
  return true;
});
rule(/^(?:Choose|Each player chooses) (up to one|an?) (.+?)(?: (?:they|you) control)?\. (Destroy|Exile|Sacrifice) (?:the rest|all other (.+?))$/, (st, m, s) => {
  const mine = /you control\./.test(s), each = /^Each/.test(s);
  const g = group(st, m[2]);
  const all = group(st, m[4] ?? m[2]);
  if (!g || !all || m[3] === 'Sacrifice' || all.who || all.pv) return false;
  const c = count(m[1])!;
  const k = nv(st), one = nv(st), v = nv(st);
  if (each) { const pv = player(st, 'each player', false)!; st.steps.push({ op: 'join', v: k, from: [] }, { op: 'forp', pv, as: 'pc', body: [{ op: 'pick', v: one, by: 'pc', g: { ...g, pv: 'pc' }, min: c.min, max: 1, txt: 'quale tieni?' }, { op: 'join', v: k, from: [k, one] }] }); }
  else st.steps.push({ op: 'pick', v: k, g: { ...g, ...(mine && { who: 'you' as const }) }, min: c.min, max: 1, txt: 'quale tieni?' });
  st.steps.push({ op: 'sel', v, g: { ...all, ex: k } });
  setObj(st, { v, one: false, kind: 'perm' });
  return zap(st, m[3], st.obj!);
});

// ---------------------------------------------------------------------------------------------
// Frasi del motore dentro il programma, e mettere tutto in fila
// ---------------------------------------------------------------------------------------------

/** Frasi senza legami col resto: le legge il motore. */
RULES.push((st, s) => {
  const loose = s.replace(/"[^"]*"/g, '').replace(/\bthat's\b|\bthat are\b|\bthat (?:player|creature)'s (?:next|controller's next)\b/g, '');
  if (groupOn30('spelltarget') && /^(?:It|They|That|Those|Its|Their)\b/.test(s)) return false;
  if (ANA.test(loose) || /\b(?:instead|otherwise|target|chosen|the rest)\b|^(?:Then )?[Ii]f |^You may /.test(loose)) return false;
  // Con un numero del contesto ("equal to the number of …") e senza.
  if (/\bdiscarded\b/.test(st.text) && /\bdiscard\b/.test(s)) return false;
  const direct = selfEff(s);
  if (direct && !(usesX(direct) && word('X') === undefined)) {
    const tok = /\btokens?\b/.test(s) && /[Cc]reate/.test(s);
    const out = tok ? nv(st) : undefined;
    st.steps.push({ op: 'effp', pv: 'you', e: direct, ...(usesX(direct) && { x: X }), ...(out && { out }) });
    if (out) setObj(st, { v: out, one: /[Cc]reate an? /.test(s) && !/for each/.test(s), kind: 'perm', tok: true });
    return true;
  }
  return false;
});
RULES.push((st, s) => {
  // Quantità che il motore non legge insieme al resto: una pedina per volta.
  const m = new RegExp(`^(?:You c|C)reate (${NW}) (tapped )?(.+?) tokens?( with .+| named .+)?$`).exec(s);
  const n = m ? word(m[1]) : undefined;
  if (!m || n === undefined || / that's a copy|copies| attached |"|\btarget\b/.test(s)) return false;
  const e = selfEff(`Create ${/^[aeiou]/.test(m[3]) ? 'an' : 'a'} ${m[3]} token${m[4] ?? ''}`);
  if (!e || usesX(e)) return false;
  const out = nv(st);
  st.steps.push({ op: 'effp', pv: 'you', e, times: n, out });
  if (m[2]) { const t = verb((x) => `Tap ${x}`); if (!t) return false; st.steps.push({ op: 'do', v: out, e: t }); }
  setObj(st, { v: out, one: n === 1, kind: 'perm', tok: true });
  return true;
});
RULES.push((st, s) => {
  if (!/^(?:You |Draw|Create|Scry|Surveil|Discard|Mill|Investigate|Proliferate|Amass|Incubate|Put|Add|Sacrifice)/.test(s)) return false;
  return act(st, 'you', /^You /.test(s) ? s.slice(4) : s.charAt(0).toLowerCase() + s.slice(1));
});

/** Una frase (senza punto finale). */
export function sentence(st: St, s0: string): boolean {
  const s = s0.trim().replace(/^Then (?=\w)/, '').replace(/^(\w)/, (x) => x.toUpperCase());
  if (!s) return false;
  const m0 = st.steps.length;
  const b0 = { obj: st.obj, perm: st.perm, card: st.card, rest: st.rest, way: st.way, shown: st.shown };
  const all30 = (rs: Rule[]) => rs.some((r) => attempt(st, (c) => r(c, s))) && (st.nested || ((st.mark = m0), (st.before = b0), (st.after = { rest: st.rest, obj: st.obj })), true);
  if (st.t30 && all30(T30)) return true;
  for (const r of wave30() ? [...(groupOn30('spelltarget') ? PRIME30 : []), ...EARLY, ...(groupOn30('spelltarget') ? RULES30 : []), ...RULES] : RULES) if (attempt(st, (c) => r(c, s))) { if (!st.nested) { st.mark = m0; st.before = b0; st.after = { rest: st.rest, obj: st.obj }; } return true; }
  if (st.t30 && all30(T30L)) return true;
  // "If C, A and B": la condizione vale per tutti e due, quindi una frase con "if" non si divide.
  if (/^If /.test(s)) return false;
  // "A, then B", "A and B".
  for (const k of s.matchAll(/, then |,? and then |, and |,? and |, (?=reveal|put|exile|create|you |each |it |that )/g)) {
    const a = s.slice(0, k.index), b = s.slice(k.index! + k[0].length);
    if (!groupOn30('spelltarget') && !/^(?:destroy|exile|return|put|tap|untap|draw|discard|create|gain|lose|you|it|that|those|they|its|each|target|up to|~|scry|surveil|mill|shuffle|counter|sacrifice|reveal|look|search|choose|investigate|proliferate|goad|if|all|creatures|permanents)\b/.test(b)) continue;
    const imp = /^(?:gain|lose)\b/.test(b) ? `you ${b}` : b;
    if (attempt(st, (c) => sentence(c, a) && sentence(c, cap(imp)))) { st.mark = m0; st.before = b0; st.after = { rest: st.rest, obj: st.obj }; return true; }
  }
  for (const r of LATE) if (attempt(st, (c) => r(c, s))) { st.mark = m0; st.before = b0; st.after = { rest: st.rest, obj: st.obj }; return true; }
  return false;
}

const split = (t: string): string[] => t.split(/(?<=\.)\s+(?=[A-Z~"])/).map((x) => x.replace(/\.$/, '').trim()).filter(Boolean);

/** Per le prove: la frase che ha fermato la lettura. */
export const DBG30: { f?: (s: string, all: string) => void } = {};
/** Legge una riga intera: bersagli e programma, oppure niente. */
export function compile(text0: string, piece = false): Effect[] | undefined {
  let text = text0;
  const t30 = groupOn30('spelltarget');
  const q30 = t30 || groupOn30('activated');
  if (t30) for (const f of PREP30) text = f(text);
  if ((q30 ? /\n|•/.test(text) || (text.match(/"/g) ?? []).length % 2 === 1 : /\n|•|"[^"]*$/.test(text)) || text.length > (t30 ? 1500 : 700)) return undefined;
  text = text.replace(/^[A-Z][A-Za-z' ]{2,40} — (?=[A-Z~])/, '').replace(/( creature tokens?)\. (?:They have|It has|Those tokens have) ("[^"]+")/, '$1 with $2').replace(/\."$/, '.".');
  // Le frasi fra virgolette non si dividono.
  const hold: string[] = [];
  if (q30) text = text.replace(/"[^"]*"/g, (x) => { hold.push(x); return `"@${hold.length - 1}"${/\."$/.test(x) ? '\u0001' : ''}`; });
  const back = (x: string) => x.replace(/"@(\d+)"\u0001?/g, (_y, i: string) => hold[Number(i)]);
  if (q30) text = text.replace(/\u0001(?= [A-Z~])/g, '.').replace(/\u0001/g, '');
  const ss = split(text).map(back).map((x) => x.replace(/^([^,"]+?) instead if ([^"]+)$/, 'If $2, $1 instead'));
  const st: St = { tg: [], steps: [], i: 0, text };
  for (let i = 0; i < ss.length; i++) {
    if (t30) {
      let k = ss.length;
      for (; k > i; k--) { const t = ss.slice(i, k).join('. '); if (WHOLE30.some((r) => attempt(st, (c) => r(c, t)))) break; }
      if (k > i) { i = k - 1; continue; }
    }
    // "Choose X. Destroy the rest": due frasi insieme.
    if (i + 1 < ss.length && /^(?:Choose|Each player chooses) /.test(ss[i]) && /^(?:Destroy|Exile|Sacrifice) (?:the rest|all other )/.test(ss[i + 1]) && attempt(st, (c) => sentence(c, `${ss[i]}. ${ss[i + 1]}`))) { i++; continue; }
    if (/^X can't be 0$/.test(ss[i])) continue;
    // Un pezzo di riga: i pronomi devono riferirsi a una frase precedente dello stesso pezzo, non a quello che c'era prima.
    if (piece && !st.obj && !st.ply && !st.way && ANA.test(ss[i].replace(/\bthat's\b|\bthat are\b|\btheir owners?'s?\b|\bits owner's\b|\btheir power\b/g, ''))) return undefined;
    const open = st.open;
    if (!sentence(st, ss[i])) { DBG30.f?.(ss[i], text0); return undefined; }
    if (st.open === open) st.open = undefined;
  }
  if (!st.steps.length) return undefined;
  if (t30) for (const f of POST30) f(st);
  const x = hasX();
  if (!x) for (const t of st.tg) delete (t as { n?: number }).n;
  return [...st.tg, c9('pg29', { s: JSON.stringify(st.steps), ...(x && { n: X_N }), ...(st.tg.length > 0 && { m: 1 }) })];
}

const LINES = new WeakMap<Card, Set<string>>();
/** Le righe (o i modi) della carta, per sapere se un testo è una riga intera o un pezzo. */
function linesOf(c: Card): Set<string> {
  let v = LINES.get(c);
  if (!v) {
    v = new Set([c, ...(c.faces ?? [])].flatMap((f) => normalizeText(c, f.oracleText, f.name)).map((l) => l.replace(/^• ?/, '').replace(/^\d+(?:—\d+)? \| /, '').replace(/^\+ (?:\{[^}]+\})+ — /, '').replace(/^[A-Z][^—."]{0,40} — /, '').replace(/\.$/, '')));
    LINES.set(c, v);
  }
  return v;
}

/** Il programma vale solo per le magie: per un'abilità "it" e "that player" possono essere quelli dell'evento. */
defineWhole((s) => {
  const c = cur29();
  if (!c || !/\b(?:Instant|Sorcery)\b/.test(c.typeLine)) return undefined;
  return quiet29(() => compile(s, !linesOf(c).has(s.replace(/\.$/, ''))));
});
HOOKS30.compile = compile;
