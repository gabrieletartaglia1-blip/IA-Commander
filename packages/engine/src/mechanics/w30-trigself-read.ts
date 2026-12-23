/**
 * Ondata 30, inneschi su sé stesse: il lettore di programmi delle magie (w29-spells.ts) usato per il testo di un innesco.
 *
 * La riga "When(ever) TESTA, [if C,] CORPO" si legge in due parti: la testa (con la condizione) la capisce il motore, dandole
 * un corpo finto ("draw a card"); il corpo diventa un programma `pg29`. Nel programma `me` è questa carta, `subj` l'altro
 * oggetto dell'evento, `ev` il giocatore dell'evento (chi è attaccato, chi subisce il danno) e `amt` la quantità.
 */
import { sub16, parseEffects, effectNeedsTarget } from '../abilities.ts';
import type { CardScript, Effect, Trigger } from '../abilities.ts';
import { X_N } from '../text.ts';
import { INNER } from './w29-spells-run.ts';
import type { Num, Run, Step } from './w29-spells-run.ts';
import { THOOK30, ME, addTgt, attempt, cond, cap, exOf, group, hasX, nv, number, perms, pronoun, refOf, setObj, usesX, withNum, word } from './w30-trigself-lib.ts';
import type { Ref, St } from './w29-spells-read.ts';
import { late30, trule30, sentence, zap } from './w29-spells.ts';
import { c9, defineCard, defineLine, quiet29 } from './w30-reg-trigself.ts';

// ————— Passi nuovi —————

export type Fx = (r: Run, s: Record<string, any>) => void;
/** Un passo scritto a mano: `{ op: 'fx:nome', … }`. */
export function defineFx(name: string, f: Fx): void { if (INNER[`fx:${name}`]) throw new Error(`Passo già definito: ${name}`); INNER[`fx:${name}`] = f; }
export const fx = (name: string, o: object = {}): Step => ({ op: `fx:${name}`, ...o }) as unknown as Step;
/** Un programma come effetto. */
export const prog = (steps: Step[], x = false): Effect[] => [c9('pg29', { s: JSON.stringify(steps), ...(x && { n: X_N }) })];

// ————— Pronomi, gruppi e numeri dell'evento —————

export const SUBJ: Ref = { v: 'subj', one: true, kind: 'perm', what: 'creature' };
const TN: Record<string, 'pw' | 'th' | 'mv'> = { power: 'pw', toughness: 'th', 'mana value': 'mv' };
THOOK30.number = (st, s) => {
  let m: RegExpExecArray | null;
  if ((m = /^~'s (power|toughness|mana value)$/.exec(s))) return { k: TN[m[1]], v: 'me' };
  if ((m = /^its (power|toughness|mana value)$/.exec(s)) && st.obj?.v === 'me' && !st.self) return { k: TN[m[1]], v: 'me' };
  if (s === 'THATMANY') {
    if (st.way?.verb === 'paid') return { k: 'x' };
    if (st.way && /discarded|sacrificed|exiled|destroyed|returned|milled|put|tapped|removed|revealed/.test(st.way.verb)) return st.way.verb === 'removed' ? { k: 'var', v: 'tolti' } : { k: 'size', v: st.way.v };
    return st.t30?.amt ? { k: 'var', v: 'amt' } : undefined;
  }
  if (s === 'TARKIR') return { k: 'var', v: 'tarkir' };
  if (s === 'THATDMG' && st.t30?.amt) return { k: 'var', v: 'amt' };
  if (/^(?:that damage|the (?:amount of )?damage (?:~ |it )?dealt(?: to (?:that player|it|~))?)$/.test(s) && st.t30?.amt) return { k: 'var', v: 'amt' };
  if ((m = /^the number of ([+-]1\/[+-]1|[a-z]+) counters on (?:~|it)$/.exec(s)) && (/~$/.test(s) || st.obj?.v === 'me')) return { k: 'var', f: 'ctrMe', c: m[1] };
  if (/^the number of counters on (?:~|it)$/.test(s) && (/~$/.test(s) || st.obj?.v === 'me')) return { k: 'var', f: 'ctrMe' };
  if (/^the number of times ~ has mutated$/.test(s)) return { k: 'var', f: 'mutate' };
  if (/^the number of times ~ was kicked$/.test(s)) return { k: 'var', f: 'kicks' };
  if ((m = /^the (greatest|total) (power|toughness|mana value) (?:among|of) (.+)$/.exec(s))) {
    if (/this way$/.test(m[3])) { const v = st.way?.v; return v ? { k: 'var', f: m[1] === 'total' ? 'tot' : 'max', c: TN[m[2]], v } : undefined; }
    if (/ and /.test(m[3])) return undefined;
    const card = /\bcards?\b/.test(m[3]);
    if (card) return undefined;
    const g = group(st, m[3].replace(/^other (?!creat|art|perm|att)/, 'other '));
    return g ? { k: 'var', f: m[1] === 'total' ? 'totg' : 'maxg', c: TN[m[2]], g } : undefined;
  }
  if (/^the number of basic land types among lands you control$/.test(s)) { const n = number({ ...st, t30: undefined } as St, s); if (n !== undefined) return n; }
  if (/^the number of opponents who were dealt combat damage this turn$/.test(s)) return { k: 'var', f: 'oppColpiti' };
  if (/^that excess damage$/.test(s)) return { k: 'var', f: 'eccesso' };
  if (/^the number of nontoken attacking creatures$/.test(s)) return { k: 'gsize', g: { sp: 'nontoken attacking creature' } };
  if ((m = /^the number of counters among (.+)$/.exec(s))) { const g = group(st, m[1]); return g ? { k: 'var', f: 'ctrTra', g } : undefined; }
  if ((m = /^the number of opponents you attacked this turn$/.exec(s))) return { k: 'var', f: 'oppAtk' };
  if ((m = /^one plus (.+)$/.exec(s))) { const n = number(st, m[1]); return n === undefined ? undefined : { k: 'sum', a: n, b: 1 }; }
  if (/\b(?:those|these|their)\b/.test(s) && st.obj?.v === 'me' && /^the total |^their /.test(s)) return null;
  if (s === 'the result') return { k: 'var', v: 'die' };
  if ((m = /^the sacrificed \w+'s (power|toughness|mana value)$/.exec(s))) return { k: TN[m[1]], v: 'sacd' };
  if ((m = /^the exploited creature's (power|toughness)$/.exec(s))) return { k: 'var', f: 'sfruttata', c: TN[m[1]] };
  if (/^the number of card types among (?:the )?cards \w+ this way$/.test(s) && st.way) return { k: 'var', f: 'tipi', v: st.way.v };
  if ((m = /^that card's (power|toughness|mana value)$/.exec(s)) && st.card?.one) return { k: TN[m[1]], v: st.card.v };
  if ((m = /^the exiled card's (power|toughness|mana value)$|^the (power|toughness|mana value) of the exiled card$/.exec(s))) { const r = THOOK30.pron!(st, 'the exiled card'); return r && { k: TN[m[1] ?? m[2]], v: r.v }; }
  return undefined;
};
THOOK30.pron = (st, s) => {
  if (/^(?:enchanted|equipped) (?:creature|permanent|land|artifact)$/.test(s)) { const v = nv(st); st.steps.push(fx('host', { v })); return { v, one: true, kind: 'perm', what: 'creature' }; }
  if (s === 'the exiled card' && !st.card) { const v = nv(st); st.steps.push(fx('exw', { v })); return { v, one: true, kind: 'card' }; }
  return undefined;
};
THOOK30.player = (st, s) => {
  if (s === 'defending player' && /attack/.test(st.t30!.head)) return (st.ply = 'ev');
  if (/^(?:that spell(?: or ability)?'s controller|the controller of that spell)$/.test(s)) { if (/target of (?:a|an) (?:spell|Aura)/.test(st.t30!.head)) return (st.ply = 'ev'); if (!st.spell) return null; }
  // "That creature's controller" quando non si è nominata nessuna creatura: non si sa di chi si parla.
  const m = /^(that .+|the .+)'s (?:controller|owner)$/.exec(s);
  if (m && !refOf(st, m[1])) return null;
  return / who .*this way$| who (?:does|do|can't|didn't)\b/.test(s) ? null : undefined;
};
THOOK30.cond = (st, s) => {
  let m: RegExpExecArray | null;
  if (/^(?:it|~) was cast$/.test(s)) return { k: 'code', s: 'wasCast' };
  if ((m = /^~ has power (\d+) or greater$/.exec(s))) return { k: 'cmp', a: { k: 'pw', v: 'me' }, op: '>=', b: Number(m[1]) };
  if (/^you have the most life or are tied for most life$/.test(s)) return { k: 'cmp', a: { k: 'life', pv: 'you' }, op: '>=', b: { k: 'var', f: 'maxVita' } };
  if (/^(?:they|that player) lost life this turn$/.test(s) && st.ply) return { k: 'cmp', a: { k: 'var', f: 'persa', pv: st.ply }, op: '>', b: 0 };
  if (/^that creature had a (\w+) counter on it$/.test(s)) return undefined;
  if ((m = /^there are (\w+) or more ([+-]1\/[+-]1|[a-z]+) counters on (?:~|it)$/.exec(s))) { const n = word(m[1]); return n === undefined ? undefined : { k: 'cmp', a: { k: 'var', f: 'ctrMe', c: m[2] }, op: '>=', b: n }; }
  if ((m = /^creatures you control have total power (\d+) or greater$/.exec(s))) return { k: 'cmp', a: { k: 'var', f: 'totg', c: 'pw', g: { sp: 'creature', who: 'you' } }, op: '>=', b: Number(m[1]) };
  if ((m = /^(an?) (.+?) you controlled was (\w+) this way$/.exec(s)) && st.way) { const g = group({ ...st, t30: undefined }, m[2]); return g && { k: 'some', v: st.way.v, g: { ...g, who: 'you' } }; }
  if (/^(?:they|that player) (?:don't|doesn't) have any rad counters$/.test(s) && st.ply) return { k: 'cmp', a: { k: 'var', f: 'rad', pv: st.ply }, op: '=', b: 0 };
  if (/^you won (\w+) flips this way$/.test(s)) { const n = word(s.split(' ')[2]); return n === undefined ? undefined : { k: 'cmp', a: { k: 'var', v: 'heads' }, op: '>=', b: n }; }
  const bare = { ...st, t30: undefined } as St;
  if (st.obj?.v === 'me' && /^it\b/.test(s)) { const c = cond({ ...bare, obj: undefined }, s.replace(/^it's\b/, '~ is').replace(/^it\b/, '~')); if (c) return c; }
  if ((m = /^~'s (power|toughness) is (\d+) or (greater|less)$/.exec(s))) return { k: 'cmp', a: { k: TN[m[1]], v: 'me' }, op: m[3] === 'less' ? '<=' : '>=', b: Number(m[2]) };
  if ((m = /^(?:it|~) has (exactly |fewer than |at least )?(\w+)( or more)? (\+1\/\+1|[a-z]+) counters on it$/.exec(s))) { const n = word(m[2]); return typeof n === 'number' ? { k: 'cmp', a: { k: 'var', f: 'ctrMe', c: m[4] }, op: m[1] === 'exactly ' ? '=' : m[1] === 'fewer than ' ? '<' : '>=', b: n } : undefined; }
  // "You put a creature card into your hand this way", "a Saga was milled this way".
  if ((m = /^(?:you|that player|they) (didn't |did not |don't )?(?:put|puts|discard|discards|discarded|sacrificed|sacrifice|exiled|exile|returned|return|destroyed|tapped) (an?|one or more|no|two or more|at least one|another) (.+?)(?: (?:from|into|onto|on|to|with) .+?)? this way$/.exec(s)) && st.way && st.way.verb !== 'paid') {
    const card = /\bcards?$/.test(m[3]);
    const g = /^cards?$/.test(m[3]) ? { sp: '' } : group({ ...st, t30: undefined }, m[3], card);
    if (!g) return undefined;
    const c = { k: 'some' as const, v: st.way.v, g, min: m[2] === 'two or more' ? 2 : 1 };
    return !!m[1] !== (m[2] === 'no') ? { k: 'not', c } : c;
  }
  if ((m = /^(at least )?one ([A-Za-z]+) card (?:is|was) (milled|exiled|discarded) this way$/.exec(s))) return cond(st, `a ${m[2]} card was ${m[3]} this way`);
  if ((m = /^another (.+?) (?:was|is) \w+ this way$/.exec(s)) && st.way) { const g = group({ ...st, t30: undefined }, m[1], /card/.test(m[1])); return g && { k: 'some', v: st.way.v, g: { ...g, ex: 'me' } }; }
  if (/^you gained control of .+ this way$/.test(s)) return undefined;
  return undefined;
};
THOOK30.group = (st, s0, card) => {
  let s = s0;
  let m: RegExpExecArray | null;
  if (card && / cards? or .+ cards?$/.test(s)) s = s0 = s0.replace(/ cards?(?= or )/g, '');
  const bare = { ...st, t30: undefined } as St;
  const back = (g: ReturnType<typeof group>, more: object = {}) => { st.i = bare.i; return g && { ...g, ...more }; };
  // "… with mana value less than or equal to the number of counters among permanents you control": "you control" è del conto.
  if ((m = /^(.+?) with (power|toughness|mana value) (less than or equal to|greater than or equal to|less than|greater than|equal to) (the .+ you control)$/.exec(s))) {
    const n = number(bare, m[4]) ?? number({ ...bare, t30: st.t30 }, m[4]);
    const g = n === undefined ? undefined : group(st, m[1], card);
    return g ? { ...g, q: [...(g.q ?? []), [TN[m[2]], ({ 'less than or equal to': '<=', 'greater than or equal to': '>=', 'less than': '<', 'greater than': '>', 'equal to': '=' } as const)[m[3] as 'equal to'], n!]] } : null;
  }
  if (/ other than ~(?![\w'])/.test(s)) return back(group(bare, s.replace(/ other than ~(?![\w'])/, ''), card), { ex: 'me' });
  if ((m = / that shares? a creature type with (it|~)$/.exec(s))) { if (m[1] === 'it' && st.obj?.v !== 'me') return null; return back(group(bare, s.slice(0, m.index), card), { same: ['ctype', 'me'] }); }
  if ((m = /^(?:other|another) /.exec(s))) { const g = group(bare, s.slice(m[0].length), card); return back(g, g ? { ex: exOf(bare) } : {}); }
  if (!card && (m = / (?:that (crewed|saddled) (?:it|~) this turn)$/.exec(s))) { const v = nv(bare); st.steps.push(fx('crew', { v })); return back(group(bare, s.slice(0, m.index)), { of: v }); }
  if (!card && (m = / attached to (?:~|it)$/.exec(s)) && (/~$/.test(s) || st.obj?.v === 'me')) return back(group(bare, s.slice(0, m.index)), { att: 'me' });
  if (!card && (m = / with (toughness|power) (greater|less) than (?:its|their) (power|toughness)$/.exec(s))) { const g = group(bare, s.slice(0, m.index)); return back(g, g ? { q: [...(g.q ?? []), [TN[m[1]], m[2] === 'greater' ? '>' : '<', { k: TN[m[3]], v: '@' }]] } : {}); }
  if (!card && / (?:attached to )?enchanted creature$/.test(s)) return undefined;
  s = s.replace(/ (?:that|each) of those opponents controls?$/, ' an opponent controls');
  return s === s0 ? undefined : back(group(bare, s, card));
};
THOOK30.target = (st, f, harm, other) => {
  if (/\bnamed\b/.test(f)) return null;
  if (st.nested) return undefined;
  // "Target creature that player controls / defending player controls".
  if (st.ply === 'ev' && / (?:that player controls|they control|of that player's choice)\b/.test(f)) {
    const g = group(st, f.replace(/ (that player controls|they control)( with .+)$/, '$2 $1'));
    if (!g || (g.of !== undefined)) return null;
    if (other) g.ex = 'me';
    return { v: addTgt(st, { g }, 'permanent', false), one: true, kind: 'perm' };
  }
  if (!other) return undefined;
  const g = group(st, f);
  if (!g || g.pv || g.of || g.att || g.blk) return null;
  g.ex = 'me';
  return { v: addTgt(st, { g, ...(st.tg.length > 0 && { dif: true }) }, 'permanent', !harm), one: true, kind: 'perm' };
};

// ————— Frasi —————

export const again = (re: RegExp, f: (m: RegExpExecArray, s: string, st: St) => string | undefined) => trule30(re, (st, m, s) => { const t = f(m, s, st); return !!t && t !== s && sentence(st, t); });
trule30(/^((?:They|That player|Target (?:player|opponent)|Each (?:player|opponent)) .+?),? and ((?:you|~) .+)$/, (st, m) => !/"|\bmay\b|choice —/.test(m[1]) && sentence(st, m[1]) && sentence(st, cap(m[2])));
again(/^You mill (.+ cards?)$/, (m) => `Mill ${m[1]}`);
again(/\bdefending player\b|\bDefending player\b/, (_m, s, st) => { if (!/attack/.test(st.t30!.head)) return undefined; st.ply = 'ev'; return s.replace(/\bdefending player\b/g, 'that player').replace(/\bDefending player\b/g, 'That player'); });
again(/\bthat (?:much|many)\b/, (_m, s) => (/\bX\b/.test(s) || (s.match(/\bthat (?:much|many)\b/g) ?? []).length > 1 || /, (?:then|and) | and /.test(s) ? undefined : `${s.replace(/\bthat (?:much|many)\b/, 'X')}, where X is THATMANY`));
// "Look at X cards from the top of your library", "exile a number of cards from the top …".
again(/^(You may )?([Ll]ook at|[Rr]eveal|[Ee]xile|[Mm]ill) X cards from the top of (your library|that player's library|their library)(.*)$/, (m) => `${m[1] ?? ''}${m[1] ? m[2] : cap(m[2])} the top X cards of ${m[3]}${m[4]}`);
again(/^(That player|Each opponent|Each player|Target player|Target opponent) exiles the top (\w+ )?cards? of their library(.*)$/, (m) => (/^That/.test(m[1]) ? `Exile the top ${m[2] ?? ''}card${m[2] ? 's' : ''} of that player's library${m[3]}` : `Exile the top ${m[2] ?? ''}card${m[2] ? 's' : ''} of ${m[1].toLowerCase()}'s library${m[3]}`));
again(/^[Ii]t deals (.+)$/, (m, _s, st) => (st.obj?.v === 'me' ? `~ deals ${m[1]}` : st.obj?.kind === 'perm' && st.obj.one ? `That ${st.obj.tok ? 'token' : 'creature'} deals ${m[1]}` : undefined));
again(/^~ deals (.*)\bits (power|toughness)\b(.*)$/, (m) => `~ deals ${m[1]}~'s ${m[2]}${m[3]}`);
trule30(/^(Exile|Sacrifice|Destroy|Tap|Untap|Transform|Regenerate|Goad) (~|it)$/, (st, m) => {
  if (m[2] === 'it' && st.obj?.v !== 'me') return false;
  if (m[1] === 'Sacrifice') { st.steps.push(fx('sacv', { v: 'me' })); st.way = { v: 'sacd', verb: 'sacrificed' }; return true; }
  if (m[1] === 'Exile' || m[1] === 'Destroy') return zap(st, m[1], { ...ME });
  const e = parseEffects(`${m[1]} ~.`);
  if (!e || e.some(effectNeedsTarget)) return false;
  st.steps.push({ op: 'effp', pv: 'you', e });
  return true;
});
trule30(/^Return (~|it) to (?:its owner's|your) hand$/, (st, m) => { if (m[1] === 'it' && st.obj?.v !== 'me') return false; st.steps.push({ op: 'move', v: 'me', to: 'hand' }); st.way = { v: 'me', verb: 'returned' }; return true; });
/** Segnalini di qualunque tipo su un insieme di oggetti. */
export function counters(st: St, v: string, ctr: string, n: Num): boolean {
  if (/^[+-]1\/[+-]1$/.test(ctr)) { st.steps.push({ op: 'ctr', v, n, ...(ctr === '-1/-1' && { minus: true }) }); return true; }
  if (!/^[a-z]+(?: strike)?$/.test(ctr) || ctr === 'time') return false;
  st.steps.push(fx('named', { v, k: ctr, n }));
  return true;
}
trule30(/^Put (?:an additional )?(\w+)(?: additional)? ([+-]\d\/[+-]\d|[a-z]+(?: strike)?) counters? on (~|it|that creature|that permanent|them|each of them|those creatures|each of those [a-z]+)(?:, where X is (.+)| for each (.+)| equal to (.+))?$/, (st, m) => {
  const r = m[3] === '~' ? { ...ME } : pronoun(st, m[3].replace(/^each of (?=those)/, ''));
  if (!r || r.kind !== 'perm') return false;
  let n: Num | undefined = m[4] ? (m[1] === 'X' ? number(st, m[4]) : undefined) : word(m[1]);
  if (m[5]) { const w = withNum(st, `1 life for each ${m[5]}`); n = w?.x !== undefined && typeof n === 'number' ? (n === 1 ? w.x : { k: 'sum', a: w.x, b: 0, mul: n }) : undefined; }
  if (m[6] || n === undefined) return false;
  return counters(st, r.v, m[2], n);
});
trule30(/^Put (\w+) ([a-z]+(?: strike)?) counters? on (.+)$/, (st, m) => {
  const n = word(m[1]);
  if (n === undefined || /where X/.test(m[3]) || /^(?:additional)$/.test(m[2])) return false;
  const r = perms(st, m[3], /^(?:stun|bounty|doom)$/.test(m[2]));
  return !!r && r.kind === 'perm' && counters(st, r.v, m[2], n);
});
// "a number of … equal to" = "X …, where X is".
again(/^(.*?)\ba number of (.+?) equal to (.+)$/, (m, s) => (/\bX\b/.test(s) ? undefined : `${m[1]}X ${m[2]}, where X is ${m[3]}`));
// Esiliare finché questa carta resta sul campo.
trule30(/^Exile (.+?) until ~ leaves the battlefield$/, (st, m) => {
  if (/\bcards?\b|graveyard|\bhand\b|library/.test(m[1])) return false;
  const r = perms(st, m[1], true);
  if (!r || r.kind !== 'perm') return false;
  st.steps.push(fx('hold', { v: r.v }));
  st.way = { v: r.v, verb: 'exiled' };
  st.card = { ...r, kind: 'card' };
  return true;
});
// "The rest": le frasi del motore che parlano solo di questa carta e dell'evento.
late30(/^/, (st, _m, s0) => {
  let s = s0;
  if (/^If |^You may |^Otherwise|\btarget\b|this way|\bthose\b|\bthem\b|\bchosen\b|the rest|"[^"]*$|\binstead\b/.test(s)) return false;
  if (/\b[Ww]hen(?:ever)?\b/.test(s.replace(/"[^"]*"/g, '')) && /\bit\b|\bits\b/.test(s)) return false;
  if (/^[Yy]ou creates /.test(s)) return false;
  if (/\bthat player\b|\bthey\b|\btheir\b/i.test(s) && st.ply !== 'ev') return false;
  if (/\bit\b|\bits\b/.test(s.replace(/"[^"]*"/g, ''))) { if (st.obj?.v !== 'me') return false; s = s.replace(/\b[Ii]t\b(?!s|'s)/g, '~').replace(/\bits\b/g, "~'s"); }
  if (/\bthat (?!player)(?!'s)\w+|\bX\b/i.test(s.replace(/"[^"]*"/g, '').replace(/\bthat(?:'s| are| is| was| were| you| an?)\b/g, ''))) return false;
  const e = parseEffects(`${s}.`);
  if (!e?.length || e.some(effectNeedsTarget) || (usesX(e) && word('X') === undefined)) return false;
  if (e.some((x) => x.kind === 'c9' && /^(?:pg29|tg29)$/.test(x.id))) return false;
  const tok = /\btokens?\b/.test(s) && /[Cc]reate/.test(s);
  const out = tok ? nv(st) : undefined;
  st.steps.push({ op: 'effp', pv: 'you', e, ...(usesX(e) && { x: { k: 'x' } as Num }), ...(out && { out }) });
  if (out) setObj(st, { v: out, one: /[Cc]reate an? /.test(s) && !/for each/.test(s), kind: 'perm', tok: true });
  return true;
});

// ————— La riga —————

/** Le righe della tabella di un dado, unite alla riga che lo tira. */
defineCard((card, readCard) => {
  const t = card.faces?.[0]?.oracleText ?? card.oracleText;
  if (!/Each mode must target a different player\.\n• /.test(t) || card.id.startsWith('modi30:')) return undefined;
  const j = t.replace(/(Each mode must target a different player\.)((?:\n• [^\n]+)+)/g, (_x, a: string, b: string) => a + b.replace(/\n• /g, ' ◆ '));
  return readCard({ ...card, id: `modi30:${card.id}`, oracleText: j, ...(card.faces && { faces: card.faces.map((f, i) => (i ? f : { ...f, oracleText: j })) }) });
});
defineCard((card, readCard) => {
  const t = card.faces?.[0]?.oracleText ?? card.oracleText;
  if (!/\n\d+(?:—\d+)? \| /.test(t) || card.id.startsWith('dadi30:')) return undefined;
  const j = t.replace(/\n(?=\d+(?:—\d+)? \| )/g, ' ');
  return readCard({ ...card, id: `dadi30:${card.id}`, oracleText: j, ...(card.faces && { faces: card.faces.map((f, i) => (i ? f : { ...f, oracleText: j })) }) });
});

const DRAW = JSON.stringify([{ kind: 'draw', n: 1 }]);
/** La riga in lettura (per "it has this ability"). */
let LINE = '';
/** Il contesto con cui si legge il corpo, dalla testa. */
export function start(head: string): Partial<St> {
  const other = /~ (?:or|and\/or|and) (?:another|one or more)/.test(head);
  const vs = /(?:blocks|blocked by|damage to|blocks or becomes blocked by) (?:a|another|an) (?:[a-z-]+ )*creature|fights/.test(head);
  const ev = /attacks|\bplayer\b|\bopponent\b/.test(head) && !other;
  return {
    t30: { head, line: LINE, ...(/damage|gain|lose/.test(head) && { amt: true }) },
    obj: other ? { ...SUBJ } : { ...ME }, ...(other || vs ? { perm: { ...SUBJ }, hist: [{ ...SUBJ }] } : {}),
    ...(ev && { ply: 'ev' }), i: 0,
  };
}
/** Un corpo di più frasi: bersagli e programma, oppure niente. `from`: il contesto da cui si parte (inneschi riflessi e rimandati). */
export function compile30(text0: string, from: Partial<St>): { e: Effect[]; st: St } | undefined {
  if (/\n|•|"[^"]*$/.test(text0) || text0.length > 900) return undefined;
  const text = text0.replace(/( creature tokens?)\. (?:They have|It has|Those tokens have) ("[^"]+")/, '$1 with $2').replace(/\."$/, '.".');
  const ss = text.replace(/(\b[Rr]oll a (?:d\d+|six-sided die))\.((?:\s\d+(?:—\d+)? \| .+?)+)$/, (_x, a: string, b: string) => `${a} ${b.trim().replace(/^/, ' ').replace(/\s(?=\d+(?:—\d+)? \| )/g, ' §').replace(/\. ?(?=§|$)/g, '¬ ').replace(/\. /g, '¤ ').trim()}.`).split(/(?<=\.)\s+(?=[A-Z~"§])/).map((x) => x.replace(/\.$/, '').trim()).filter(Boolean).map((x) => x.replace(/¤ /g, '. ').replace(/¬/g, '')).map((x) => x.replace(/^([^,"]+?) instead if ([^"]+)$/, 'If $2, $1 instead'));
  const st: St = { tg: [], steps: [], i: 0, text, ...structuredClone(from) };
  for (let i = 0; i < ss.length; i++) {
    if (/^X can't be 0$|^You may choose new targets for (?:the cop(?:y|ies)|that copy)$/.test(ss[i]) && (i || /^X/.test(ss[i]))) { if (/^You/.test(ss[i]) && !/[Cc]opy/.test(ss[i - 1])) return undefined; continue; }
    // Un innesco riflesso si porta via tutto quello che segue.
    const rf = /^When (?:you do|you (?:discard|sacrifice|pay|remove|exile|put|return|tap) .+? this way|you (?:sacrifice|pay|discard) [^,]+|one or more .+? this way), (.+)$/.exec(ss[i]);
    // "one or more nonland cards …": contano solo quelle ("that many").
    const only = rf && /one or more (.+?) (?:are \w+ )?this way,/.exec(ss[i]);
    if (only && st.way && !/^(?:cards|permanents|creatures|artifacts|times|Zombies|Equipment|of them)\b/.test(only[1])) {
      const g = group({ ...st, t30: undefined }, only[1], /\bcards?$/.test(only[1]));
      if (!g) return undefined;
      const v = nv(st);
      st.steps.push({ op: 'filt', v, from: st.way.v, g });
      st.way = { v, verb: st.way.verb };
    }
    if (rf) { const b = reflex(st, [cap(rf[1]), ...ss.slice(i + 1)].join('. ')); if (b) return b; return undefined; }
    // Coppie di frasi che si leggono insieme.
    if (i + 1 < ss.length && PAIRS.some((re) => re.test(`${ss[i]}. ${ss[i + 1]}`)) && attempt(st, (c) => sentence(c, `${ss[i]}. ${ss[i + 1]}`))) { i++; continue; }
    const open = st.open;
    if (!sentence(st, ss[i])) { if (DEBUG30.on) console.log('   ✗', ss[i]); return undefined; }
    if (st.open === open && !/^(?:If|When) (?:you|they|that player) (?:do|does),/.test(ss[i])) st.open = undefined;
  }
  return st.steps.length && sound(st, text) ? { e: pack(st), st } : undefined;
}
const walk = (xs: Step[], f: (s: Record<string, any>) => void): void => { for (const x of xs as Record<string, any>[]) { f(x); for (const k of ['t', 'e', 'body']) if (Array.isArray(x[k]) && x[k][0]?.op) walk(x[k], f); } };
/** Controlli finali: carte giocabili solo se sono davvero in esilio; "exile it instead" solo se è scritto. */
function sound(st: St, text: string): boolean {
  let ok = true, ex = false;
  walk(st.steps, (x) => { if (x.op === 'move' && x.to === 'exile') ex = true; if (x.op === 'play' && !ex) ok = false; if (x.op === 'cast' && x.ex && !/exile (?:it|that card) instead/.test(text)) delete x.ex; });
  return ok;
}
export const DEBUG30 = { on: false };
/** Coppie di frasi che una regola legge insieme. */
export const PAIRS: RegExp[] = [/^(?:Choose|Each player chooses) .+?\. (?:Destroy|Exile|Sacrifice) (?:the rest|all other )/];
const pack = (st: St, ctx = false): Effect[] => {
  const x = hasX();
  if (!x) for (const t of st.tg) delete (t as { n?: number }).n;
  return [...st.tg, c9('pg29', { s: JSON.stringify(st.steps), ...(x && { n: X_N }), ...((st.tg.length > 0 || ctx) && { m: 1 }) })];
};
/** "When you do, …": un nuovo innesco, con i suoi bersagli, messo in pila quando l'azione prima è riuscita. */
function reflex(st: St, text: string): { e: Effect[]; st: St } | undefined {
  const b = compile30(text, { ...st, tg: [], steps: [], open: undefined, nested: undefined, text });
  if (!b) return undefined;
  const push = fx('push', { e: b.e });
  const last = st.steps[st.steps.length - 1];
  if (st.open?.op === 'may' && last?.op === 'may') last.t.push(...did(st, [push]));
  else st.steps.push(...did(st, [push]));
  return { e: pack(st), st };
}
/** Il seguito vale solo se l'azione prima ("this way") ha toccato qualcosa. */
export const did = (st: St, t: Step[]): Step[] => (st.way && st.way.v !== '-' && /discarded|sacrificed|exiled|returned|put|tapped|revealed|removed|destroyed/.test(st.way.verb) ? [{ op: 'if', c: st.way.verb === 'removed' ? { k: 'cmp', a: { k: 'var', v: 'tolti' }, op: '>', b: 0 } : { k: 'some', v: st.way.v }, t }] : t);
export const body30 = (head: string, body: string): Effect[] | undefined => quiet29(() => compile30(body, start(head))?.e);
/** Gli inneschi di una testa, con un corpo finto. */
export function headOf(head: string, tail = ''): Trigger[] | undefined {
  const s = sub16(`${head}, draw a card.${tail}`, false);
  return s && s.triggers.length && !s.activated.length && s.triggers.every((t) => t.supported && !t.modal && JSON.stringify(t.effects) === DRAW) ? s.triggers : undefined;
}
export function push(script: CardScript, ts: Trigger[], line: string, effects: Effect[]) {
  for (const t of ts) { script.triggers.push({ ...t, effects, text: line }); if (t.event === 'etb') script.etbEffects.push(...effects); }
}
export type Whole = (body: string, head: string) => Effect[] | undefined;
const WHOLE: Whole[] = [];
/** Un corpo intero scritto a mano. */
export function body(re: RegExp | string, f: Step[] | ((m: RegExpExecArray, head: string) => Step[] | undefined)): void {
  WHOLE.push((b, head) => { const m = typeof re === 'string' ? (b === re ? ([b] as unknown as RegExpExecArray) : null) : re.exec(b); const s = m && (typeof f === 'function' ? f(m, head) : f); return s ? prog(s, true) : undefined; });
}
/** Un testo riscritto in frasi che il lettore capisce; `§nome args` esegue il passo `fx:nome` (l'ultimo oggetto in `v`, il giocatore in `p`). */
export function as(re: RegExp | string, t: string | ((m: RegExpExecArray, head: string) => string | undefined)): void {
  WHOLE.push((b, head) => { const m = typeof re === 'string' ? (b === re ? ([b] as unknown as RegExpExecArray) : null) : re.exec(b); const x = m && (typeof t === 'function' ? t(m, head) : t.replace(/\$(\d)/g, (_y, d: string) => m[Number(d)] ?? '')); return x ? body30(head, x) : undefined; });
}
trule30(/^§(\w+)(?: ([^>]*?))?(?:>(one|many|card|cards))?$/, (st, m) => {
  if (!INNER[`fx:${m[1]}`]) return false;
  st.steps.push(fx(m[1], { ...(st.obj && { v: st.obj.v }), ...(st.way && { w: st.way.v }), ...(st.ply && { p: st.ply }), ...(m[2] && { a: m[2] }) }));
  if (m[3]) { const card = /card/.test(m[3]); setObj(st, { v: m[1], one: /^(?:one|card)$/.test(m[3]), kind: card ? 'card' : 'perm' }); st.way = { v: m[1], verb: card ? 'exiled' : 'done' }; st.rest = card ? m[1] : st.rest; }
  return true;
});
const read = (head: string, b: string): Effect[] | undefined => { for (const w of WHOLE) { const e = w(b, head); if (e) return e; } return body30(head, b); };

defineLine((script, line, isSpell) => {
  if (isSpell || /^[^.]*[,\n•] ?draw a card\.(?: This ability triggers only once each turn\.)?$/i.test(line)) return false;
  const l = line.replace(/^[A-Z][^—\n"]{1,40} — (?=When)/, '');
  LINE = l;
  if (!/^When(?:ever)? /.test(l) || !/~/.test(l)) return false;
  // "Each of your teammates creates …" arriva qui come "you creates": senza squadre non fa nulla, non si legge.
  if (/\byou creates\b/.test(l)) return false;
  if (DEBUG30.on) console.log(' >', l.slice(0, 300));
  const lim = / (?:This ability triggers only once each turn|Do this only once each turn)\.$/.exec(l);
  const l1 = (lim ? l.slice(0, lim.index) : l).replace(/, if ~ was cast, /, ', if it was cast, ').replace(/^When ~ blocks a creature, /, 'Whenever ~ blocks a creature, ').replace(/^Whenever ~ attacks an opponent, /, 'Whenever ~ attacks, ').replace(/^(Whenever ~ deals combat damage to )an opponent, /, '$1a player, ');
  const tail = lim ? ' This ability triggers only once each turn.' : '';
  for (const k of l1.matchAll(/, /g)) {
    const head = l1.slice(0, k.index), rest = l1.slice(k.index! + 2);
    if (/"|\. /.test(head)) return false;
    if (/^if /.test(rest)) {
      for (const j of rest.matchAll(/, /g)) {
        const c = rest.slice(0, j.index), b = rest.slice(j.index! + 2);
        if (/\. /.test(c)) break;
        const ts = headOf(`${head}, ${c}`, tail);
        if (!ts) continue;
        const e = read(head, b);
        if (!e) continue;
        push(script, ts, line, e);
        return true;
      }
    }
    const ts = headOf(head, tail);
    if (!ts) continue;
    const md = /^choose (?:one|two|up to one|one or both|one or more)[^\n]* —\n(• .+)$/s.exec(rest);
    if (md) {
      const ms = md[1].split(/\n/).map((x) => x.replace(/^• /, ''));
      const s = sub16(`${head}, ${rest.slice(0, rest.indexOf('\n'))}\n${ms.map(() => '• Draw a card.').join('\n')}`, false);
      const t = s?.triggers.length === 1 ? s.triggers[0] : undefined;
      if (!t?.modal || t.modal.modes.length !== ms.length) return false;
      const es = ms.map((x) => quiet29(() => parseEffects(x)) ?? read(head, x));
      if (es.some((x) => !x)) return false;
      script.triggers.push({ ...t, text: line, modal: { ...t.modal, modes: es as Effect[][] } });
      return true;
    }
    const e = read(head, rest);
    if (!e) return false;
    push(script, ts, line, e);
    return true;
  }
  return false;
});
