/**
 * Ondata 29, magie: come si legge un testo di più frasi e se ne ricava un programma per w29-spells-run.ts.
 *
 * `compile` prende la riga intera, la divide in frasi e tiene in `St` quello a cui si riferiscono i pronomi:
 * l'ultimo oggetto ("it", "those creatures"), l'ultimo giocatore ("that player") e le cose fatte ("this way").
 * Se una frase non si capisce del tutto si rinuncia a tutta la riga. Le parti note al motore ("Target creature
 * gets +2/+2 …") si leggono con le sue regole, sostituendo il soggetto.
 */
import { cnt19, cond18, cur29, effectNeedsTarget, filterFrom, parseEffects, spec16Ok } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { X_N } from '../text.ts';
import { c9, groupOn30 } from './w29-reg-spells.ts';
import type { Cond, Group, Num, Q, Step, Tgt, Zone } from './w29-spells-run.ts';

export interface Ref { v: string; one: boolean; kind: 'perm' | 'card' | 'spell'; tok?: boolean; what?: string; mix?: boolean }
export interface St {
  /** Ondata 30: si legge il testo di un innesco: che cosa porta l'evento. `loop`: dentro un "for each", i bersagli si scelgono giro per giro. */
  t30?: { head: string; amt?: boolean; line?: string };
  loop?: boolean;
  hist?: Ref[];
  tg: Effect[];
  steps: Step[];
  i: number;
  obj?: Ref;
  /** L'ultimo permanente nominato, l'ultima carta, l'ultima magia. */
  perm?: Ref;
  card?: Ref;
  spell?: Ref;
  ply?: string;
  /** Oggetti toccati dall'ultima azione, per "this way". */
  way?: { v: string; verb: string };
  rest?: string;
  /** L'intero testo (per capire se un bersaglio subisce o guadagna). */
  text: string;
  /** Il soggetto della frase: "its power" è il suo. */
  self?: boolean;
  chosen?: { color?: string; type?: string; ctype?: string; num?: string; name?: string };
  votes?: string[];
  paid?: boolean;
  /** Ondata 30: l'ultima carta si poteva lanciare pagando ("If you don't, …"). */
  paid30?: boolean;
  /** Moneta lanciata; Codie. */
  flip30?: boolean;
  codie30?: boolean;
  piles?: { a: string; b: string };
  pile?: { out: string; rest: string };
  /** La frase prima era "You may …" / "If …": per "If you do", "Otherwise". */
  open?: { op: 'may' | 'if'; at: Step; ref?: St };
  nested?: boolean;
  /** Dove cominciano i passi dell'ultima frase, e a cosa si riferivano i pronomi prima e dopo di lei (per "… instead"). */
  mark?: number;
  before?: Pick<St, 'obj' | 'perm' | 'card' | 'rest' | 'way' | 'shown'>;
  after?: Pick<St, 'obj' | 'rest'>;
  /** Tutte le carte rivelate o esiliate dall'ultima azione. */
  shown?: string;
}
/** Ondata 30: letture in più dei moduli `w30-spelltarget*.ts`, provate prima di quelle qui sotto (solo per il loro gruppo). */
export const HOOK30: {
  number: ((st: St, s: string) => Num | undefined)[]; cond: ((st: St, s: string) => Cond | undefined)[]; perms: ((st: St, s: string, harm: boolean) => Ref | undefined)[];
  player: ((st: St, s: string, harm: boolean) => string | undefined)[]; group: ((st: St, s: string, card: boolean) => Group | undefined)[]; spell: ((st: St, s: string) => Ref | undefined)[];
} = { number: [], cond: [], perms: [], player: [], group: [], spell: [] };
function hook30<T>(k: keyof typeof HOOK30, st: St, s: string, x?: boolean): T | undefined {
  if (!groupOn30('spelltarget')) return undefined;
  for (const f of HOOK30[k] as ((st: St, s: string, x?: boolean) => unknown)[]) { let r: unknown; if (attempt(st, (c) => (r = f(c, s, x)) !== undefined)) return r as T; }
  return undefined;
}
const W: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, twenty: 20 };
export const NW = '(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|twenty|X|\\d+)';
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const low = (s: string) => (/^X /.test(s) && groupOn30('spelltarget') ? s : s.charAt(0).toLowerCase() + s.slice(1));
const X: Num = { k: 'x' };
/** X si può leggere solo sulle magie e sulle abilità con X nel costo: altrove "X" non ha un valore. */
export const hasX = () => { const c = cur29(); if (c && groupOn30('activated') && /(?:^|\n|, |— )[−-]X: |\b(?:X|one or more|any number of)\b[^.:"\n]*: /.test(c.oracleText)) return true; return !c || /\{X\}/.test(`${c.manaCost}${c.oracleText}${c.faces?.map((f) => f.manaCost).join('') ?? ''}`); };
export const word = (s: string): Num | undefined => (s === 'X' ? (hasX() ? X : undefined) : W[s] ?? (/^\d+$/.test(s) ? Number(s) : undefined));
export const fork = (st: St): St => structuredClone(st);
export function become(st: St, o: St) { for (const k of Object.keys(st)) delete (st as unknown as Record<string, unknown>)[k]; Object.assign(st, o); }
/** Prova una lettura: se non riesce, lo stato torna com'era. */
export function attempt(st: St, f: (s: St) => boolean): boolean {
  const c = fork(st);
  if (!f(c)) return false;
  become(st, c);
  return true;
}
export const nv = (st: St, p = 'v'): string => `${p}${st.i++}`;
export const setObj = (st: St, r: Ref, what?: string) => { const x = what === undefined ? r : { ...r, what: what.replace(/ (?:attached to|blocking|with|that) .*$/, '') }; st.obj = x; st[r.kind] = x; if (r.kind === 'perm') (st.hist ??= []).push(x); };

// ---------------------------------------------------------------------------------------------
// Descrizioni
// ---------------------------------------------------------------------------------------------

const IRR: Record<string, string> = { Elves: 'Elf', Dwarves: 'Dwarf', Wolves: 'Wolf', Werewolves: 'Werewolf', Allies: 'Ally', Mercenaries: 'Mercenary', Fungi: 'Fungus', Heroes: 'Hero', Pegasi: 'Pegasus', Cyclopes: 'Cyclops', Octopuses: 'Octopus', Sphinxes: 'Sphinx', Foxes: 'Fox' };
export const sing = (s: string): string =>
  s.replace(/\b(creature|artifact|enchantment|land|planeswalker|permanent|token|battle|card|spell|instant|commander|outlaw|Aura|Vehicle)s\b/g, '$1').replace(/\bsorceries\b/g, 'sorcery')
    .replace(/\b([A-Z][a-z]+)\b/g, (w) => IRR[w] ?? (/^(?:Plains|Eldrazi|Merfolk|Samurai|Locus|Pegasus|Fungus|Octopus|Walrus|Citizens)$|ss$|us$/.test(w) ? w : w.replace(/s$/, '')));
const COL = ['white', 'blue', 'black', 'red', 'green'];
/** "red or white creature" → "red creature§white creature"; "artifact, creature, and land" → con "or". */
export function spec(s0: string): string | undefined {
  let s = sing(s0).replace(/, (?=non-?\w+)/g, ' ').replace(/^all /, '').replace(/ and\/or | and /g, ' or ').replace(/,? or /g, ' or ').replace(/, /g, ' or ').trim();
  if (s === 'permanent' || s === 'card' || s === '') return '';
  s = s.replace(/ cards?$/, '');
  const alts = s.split(' or ');
  const adj = new RegExp(`^(?:${COL.join('|')}|non(?:${COL.join('|')})|attacking|blocking|tapped|untapped|multicolored|colorless|legendary|snow|token)$`);
  const last = alts[alts.length - 1];
  const mm = /^(\S+) (.+)$/.exec(last);
  let out: string[];
  if (alts.length > 1 && alts.slice(0, -1).every((a) => adj.test(a)) && mm && adj.test(mm[1])) out = [...alts.slice(0, -1).map((a) => `${a} ${mm[2]}`), last];
  // "nontoken artifact or creature": l'aggettivo vale per tutte le alternative.
  else if (alts.length > 1 && /^(?:nontoken|tapped|untapped|attacking|legendary|noncreature|nonland|nonbasic|enchanted) /.test(alts[0])) { const a = alts[0].split(' ')[0]; out = alts.map((x, i) => (i ? `${a} ${x}` : x)); }
  else out = alts;
  return out.every((a) => spec16Ok(a) && a.split(' ').every((w) => w !== 'permanent' || true)) ? (out.length > 1 && (out.some((a) => / /.test(a))) ? out.join('§') : out.join(' or ')) : undefined;
}

const QF: Record<string, Q[0]> = { power: 'pw', toughness: 'th', 'mana value': 'mv', 'total power and toughness': 'pt' };
/** Descrizione (senza articolo) di permanenti o carte: chi li controlla, condizioni, tipo. */
export function group(st: St, s0: string, card = false): Group | undefined {
  { const h = hook30<Group>('group', st, s0.trim(), card); if (h) return h; }
  if (st.t30) { const h = THOOK30.group?.(st, s0.trim(), card); if (h !== undefined) return h ?? undefined; }
  let s = s0.trim();
  const g: Group = { sp: '' };
  let m: RegExpExecArray | null;
  const q: Q[] = [];
  const cut = (x: RegExpExecArray) => { s = (s.slice(0, x.index) + s.slice(x.index + x[0].length)).trim(); };
  for (let i = 0; i < 8; i++) {
    const s1 = s;
    if ((m = / (?:other than|except for) (?:~|that (?:creature|permanent|card)|the chosen creature)$/.exec(s))) { if (/~/.test(m[0]) || !st.obj) { if (!/~/.test(m[0])) return undefined; } else g.ex = st.obj.v; cut(m); }
    if (!card) {
      if ((m = / (?:that )?you control$/.exec(s))) { g.who = 'you'; cut(m); }
      else if ((m = / (?:you don't control|your opponents control|an opponent controls)$/.exec(s))) { g.who = 'opp'; cut(m); }
      else if ((m = / (?:controlled by )?target (player|opponent)(?: controls)?$/.exec(s)) && /control/.test(m[0])) { g.pv = tgtPlayer(st, m[1] as 'player', true); cut(m); }
      else if ((m = / (?:that player controls|they control|that player controlled|they controlled|controlled by that player)$/.exec(s))) { if (!st.ply) return undefined; g.pv = st.ply; cut(m); }
      else if ((m = / (?:its controller controls|with the same controller)$/.exec(s))) { if (!st.obj) return undefined; const v = nv(st, 'p'); st.steps.push({ op: 'pof', v: st.obj.v, out: v }); g.pv = v; if (/same/.test(m[0])) g.ex = st.obj.v; cut(m); }
      if ((m = / attached to (?:it|that (?:creature|permanent|land)|the creature)$/.exec(s))) { const o = st.perm; if (!o) return undefined; g.att = o.v; cut(m); }
      if ((m = / blocking (?:it|that creature)$/.exec(s))) { const o = st.perm; if (!o) return undefined; g.blk = o.v; cut(m); }
    }
    if ((m = / with (?:(power|toughness|mana value|total power and toughness)) (\d+|X)(?: or (greater|less|more|fewer))?$/.exec(s))) {
      const n = word(m[2]);
      if (n === undefined) return undefined;
      q.push([QF[m[1]], !m[3] ? '=' : /greater|more/.test(m[3]) ? '>=' : '<=', n]); cut(m);
    } else if ((m = / with (power|toughness|mana value) (less than or equal to|greater than or equal to|less than|greater than|equal to) (.+)$/.exec(s))) {
      const n = number(st, m[3]);
      if (n === undefined) return undefined;
      q.push([QF[m[1]], ({ 'less than or equal to': '<=', 'greater than or equal to': '>=', 'less than': '<', 'greater than': '>', 'equal to': '=' } as Record<string, Q[1]>)[m[2]], n]); cut(m);
    } else if ((m = / with (?:the chosen name|that name)$/.exec(s)) && st.chosen?.name) { g.name = st.chosen.name; cut(m); }
    else if ((m = / with (?:the same name as|that name)(?: (?:that (?:card|creature|spell|land|permanent|artifact|enchantment|token)|it))?$/.exec(s))) { if (!st.obj) return undefined; g.same = ['name', st.obj.v]; cut(m); }
    else if ((m = / that shares? an? (color|card type|creature type|permanent type) with (?:it|that (?:card|creature|spell|permanent)|the (?:exiled|discarded|sacrificed) (?:card|creature|permanent))$/.exec(s))) { if (!st.obj || /sacrificed|discarded/.test(m[0])) return undefined; g.same = [m[1] === 'color' ? 'color' : m[1] === 'creature type' ? 'ctype' : 'type', st.obj.v]; cut(m); }
    else if ((m = / with (?:the chosen name|that name|a name chosen this way)$/.exec(s)) && st.chosen?.name) { g.name = st.chosen.name; cut(m); }
    else if ((m = / (?:of|that are|that's|that is) the chosen (color|type|kind|creature type|card type)$/.exec(s))) {
      const k = m[1] === 'color' ? 'color' : st.chosen?.ctype && m[1] !== 'card type' && m[1] !== 'kind' ? 'ctype' : 'type';
      const v = st.chosen?.[k];
      if (!v) return undefined;
      g.chosen = [k, v]; cut(m);
    }
    if (s === s1) break;
  }
  if ((m = /^(?:other|another) /.exec(s))) { if (!st.obj) return undefined; if (!g.ex) g.ex = st.obj.v; s = s.slice(m[0].length); }
  if (q.length) g.q = q;
  const sp = spec(s);
  if (sp === undefined || (/\b(?:other|another|target|that|chosen|each)\b/.test(s))) return undefined;
  // Un gruppo di permanenti deve nominare un permanente; una carta può essere solo "card".
  if (!card && !/\b(?:creature|artifact|enchantment|land|planeswalker|permanent|token|battle|commander|outlaw)s?\b|\b[A-Z][a-z]+/.test(s)) return undefined;
  if (!card && /\b(?:card|spell|instant|sorcer)/.test(s)) return undefined;
  if (card && !/\bcards?$|\bspells?$/.test(s)) return undefined;
  g.sp = !card && sp && /^[A-Z]\w+$/.test(sp) && !/^(?:Plains|Island|Swamp|Mountain|Forest|Desert|Gate|Aura|Equipment|Vehicle|Treasure|Food|Clue|Attraction|Saga|Shrine|Role|Cave|Fortification|Curse|Blood|Map|Powerstone|Gold|Wall)$/.test(sp) ? sp : sp;
  return g;
}

// ---------------------------------------------------------------------------------------------
// Numeri
// ---------------------------------------------------------------------------------------------

const ANA = /\b(?:that|its|it|those|them|this way|their|they|the (?:exiled|returned|destroyed|discarded|revealed|chosen|spell|creature|permanent|card|artifact|land))\b/;
/** I nomi di un oggetto già nominato, al singolare. */
const THAT = "(?:that (?:creature|permanent|card|spell|artifact|land|enchantment|planeswalker|token|Aura|Equipment|Vehicle|object)|the (?:(?:exiled|returned|destroyed|discarded|revealed|chosen|milled|targeted) )?(?:creature|card|permanent|spell|artifact|enchantment|land))";
/** Ondata 30: letture in più per i testi degli inneschi (vedi w30-trigself-read.ts). */
export const THOOK30: {
  number?: (st: St, s: string) => Num | null | undefined; cond?: (st: St, s: string) => Cond | undefined; player?: (st: St, s: string) => string | null | undefined;
  group?: (st: St, s: string, card: boolean) => Group | null | undefined; target?: (st: St, s: string, harm: boolean, other: boolean) => Ref | null | undefined;
  pron?: (st: St, s: string) => Ref | undefined;
} = {};
export const ME: Ref = { v: 'me', one: true, kind: 'perm', what: 'permanent' };
/** "Another", "other": non questa carta e non l'ultimo oggetto nominato. */
export const exOf = (st: St): string => { const o = st.obj?.v ?? 'me'; if (o === 'me') return o; const v = nv(st); st.steps.push({ op: 'join', v, from: ['me', o] }); return v; };
export const refOf = (st: St, t: string): Ref | undefined => {
  if (st.t30 && /^(?:that|the)\b/.test(t)) { const r = refOf({ ...st, t30: undefined }, t); return r?.v === 'me' ? undefined : r; }
  if (/discarded/.test(t)) return st.way?.verb === 'discarded' ? st.card : undefined;
  if (/\bcard\b/.test(t)) return st.card ?? (st.obj?.kind === 'card' ? st.obj : undefined);
  if (/\bspell\b/.test(t)) return st.spell;
  if (/^(?:it|its)$/.test(t)) return st.obj;
  // "That creature" è l'ultima creatura nominata, anche se dopo si è parlato di un Equipaggiamento.
  const noun = /\b(creature|artifact|land|enchantment|planeswalker|token)\b/.exec(t)?.[1];
  if (noun) { const h = [...(st.hist ?? [])].reverse().find((r) => (noun === 'token' ? r.tok : !r.what || new RegExp(`\\b${noun}s?\\b|\\bpermanents?\\b`).test(r.what) || (noun === 'creature' && /\b[A-Z][a-z]+/.test(r.what) && !/Equipment|Aura|Vehicle|Forest|Island|Swamp|Plains|Mountain/.test(r.what)))); if (h) return h; }
  return st.perm ?? (st.obj?.kind !== 'spell' ? st.obj : undefined);
};
/** Ondata 30: numeri letti da altri moduli, provati per primi. */
export const NUM30: ((st: St, s: string) => Num | undefined)[] = [];
export function number(st: St, s0: string): Num | undefined {
  { const h = hook30<Num>('number', st, s0.trim()); if (h !== undefined) return h; }
  const s = s0.trim();
  if (groupOn30('activated')) for (const f of NUM30) { const n = f(st, s); if (n !== undefined) return n; }
  let m: RegExpExecArray | null;
  if (st.t30) { const h = THOOK30.number?.(st, s); if (h !== undefined) return h ?? undefined; }
  const w = word(s);
  if (w !== undefined) return w;
  const lin = (n: Num | undefined, o: { mul?: number; plus?: number; half?: 'up' | 'down' }): Num | undefined => (n === undefined ? undefined : typeof n === 'number' ? (o.half ? (o.half === 'up' ? Math.ceil(n / 2) : Math.floor(n / 2)) : n * (o.mul ?? 1) + (o.plus ?? 0)) : n.half || n.mul !== undefined || n.plus !== undefined ? { k: 'sum', a: n, b: 0, ...o } : { ...n, ...o });
  if ((m = /^twice (.+)$/.exec(s))) return lin(number(st, m[1]), { mul: 2 });
  if ((m = /^(two|three|four|five|ten) times (.+)$/.exec(s))) return lin(number(st, m[2]), { mul: W[m[1]] });
  if ((m = /^half (.+?),? rounded (up|down)$/.exec(s))) return lin(number(st, m[1]), { half: m[2] as 'up' });
  if ((m = /^(\w+) plus (.+)$/.exec(s)) && typeof W[m[1]] === 'number' || (m = /^(\d+) plus (.+)$/.exec(s))) { const a = word(m![1]); return typeof a === 'number' ? lin(number(st, m![2]), { plus: a }) : undefined; }
  if ((m = /^(.+?) (plus|minus) (\w+)$/.exec(s)) && word(m[3]) !== undefined) { const b = word(m[3]); return typeof b === 'number' ? lin(number(st, m[1]), { plus: m[2] === 'plus' ? b : -b }) : undefined; }
  if ((m = new RegExp(`^(?:the (power|toughness|mana value) of (${THAT}|it))$`).exec(s)) || (m = new RegExp(`^(${THAT}|it)(?:'s|s) (power|toughness|mana value)$`).exec(s))) {
    const [k, t] = /^(?:power|toughness|mana value)$/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
    if (t === 'it' && st.self) return { k: QF[k] as 'pw', v: '@' };
    const r = refOf(st, t);
    return r?.one ? { k: QF[k] as 'pw', v: r.v } : undefined;
  }
  if ((m = /^their (?:total )?(power|toughness|mana value)s?$/.exec(s)) && st.self) return { k: QF[m[1]] as 'pw', v: '@' };
  if ((m = /^the total (power|toughness|mana value) of (?:those|the) (?:exiled |revealed |returned |chosen )?(?:creatures|cards|permanents)$/.exec(s)) || (m = /^(?:their|its) total (power|toughness|mana value)$/.exec(s))) return st.obj ? { k: QF[m[1]] as 'pw', v: st.obj.v } : undefined;
  if (/^(?:that excess damage|the (?:amount of )?excess damage(?: dealt)?(?: to (?:it|that creature|that permanent))?(?: this way)?)$/.test(s)) return st.steps.some((x) => x.op === 'dmg') ? { k: 'var', v: 'exc' } : undefined;
  if ((m = /^the number of (.+?) exiled from (?:their|that player's) hand this way$/.exec(s)) && st.way) { if (!/^cards?$/.test(m[1])) return undefined; const v = nv(st); st.steps.push({ op: 'filt', v, from: st.way.v, g: { sp: '', hand: true } }); return { k: 'size', v }; }
  if ((m = /^the number of (.+?) (destroyed|exiled|returned|sacrificed|discarded|milled|revealed|tapped|put into [a-z' ]+?graveyards?|returned to [a-z' ]+?hands?|chosen|shuffled into [a-z' ]+)(?: (?:from|in) [a-z' ]+?)? this way$/.exec(s))) {
    if (!st.way) return undefined;
    const g = /^(?:cards?|permanents?|creatures? cards?)$/.test(m[1]) && !/creature/.test(m[1]) ? undefined : group(st, m[1], /card/.test(m[1]));
    if (!/^(?:cards?|permanents?)$/.test(m[1]) && !g) return undefined;
    if (!g || (g.sp === '' && Object.keys(g).length === 1)) return { k: 'size', v: st.way.v };
    const v = nv(st);
    st.steps.push({ op: 'filt', v, from: st.way.v, g });
    return { k: 'size', v };
  }
  if ((m = /^the number of cards in (that player's|their|its controller's|its owner's|that creature's controller's|your) hand$/.exec(s))) {
    const pv = m[1] === 'your' ? 'you' : /controller|owner/.test(m[1]) ? plOf(st, /owner/.test(m[1]) ? 'owner' : 'controller') : st.ply;
    return pv ? { k: 'hand', pv } : undefined;
  }
  if ((m = /^the number of (.+? (?:that player controls|they control))$/.exec(s))) { const g = group(st, m[1]); return g ? { k: 'gsize', g } : undefined; }
  if (s === 'the number of cards exiled this way' || s === 'the chosen number') return s.startsWith('the chosen') ? (st.chosen?.num ? { k: 'var', v: st.chosen.num } : undefined) : undefined;
  if ((m = /^the number of (.+?) (?:they|that player|you) controlled that were (?:destroyed|exiled|sacrificed|returned to [a-z' ]+?hands?) this way$/.exec(s)) && st.way) { const g = group(st, m[1]); if (!g || g.pv || g.who) return undefined; if (/ you controlled/.test(s)) g.who = 'you'; else { if (!st.ply) return undefined; g.pv = st.ply; } const v = nv(st); st.steps.push({ op: 'filt', v, from: st.way.v, g }); return { k: 'size', v }; }
  if (/^the (?:total amount of )?life lost this way$/.test(s)) return { k: 'var', v: 'lost' };
  if (/^the (?:total amount of )?damage (?:already )?dealt this way$/.test(s) && st.steps.some((x) => x.op === 'dmg')) return { k: 'var', v: 'dealt' };
  if (/^(?:the total amount of mana paid this way|the amount of \{E\} paid this way|the number of \{E\} paid this way)$/.test(s) && st.paid) return { k: 'var', v: 'paid' };
  if ((m = /^the number of (\w+) votes$/.exec(s)) && st.votes?.includes(m[1])) return { k: 'var', v: `voti:${m[1]}` };
  if (s === 'your life total') return { k: 'life', pv: 'you' };
  if (ANA.test(s.replace(/\b(?:put into|that were|that was|that died|that attacked|that entered)\b/g, ''))) return undefined;
  if (/\bX\b/.test(s)) return undefined;
  const c = cnt19(s);
  // I conteggi del motore riferiti all'evento o al bersaglio dipendono da altro stato: qui no.
  if (!c || /obj21|thp20|way23|destr23|def23|ctr\||att\||tapped22|blk22/.test(c.c)) return undefined;
  return { k: 'cnt', c: `c19:${JSON.stringify(c)}` };
}

/** Il numero di "for each …" (senza "for each"). */
const each = (st: St, s: string): Num | undefined => {
  let m: RegExpExecArray | null;
  if ((m = /^(.+?) (destroyed|exiled|returned|sacrificed|discarded|milled|revealed|put into [a-z' ]+?graveyards?|tapped)((?: [a-z' ]+?)?) this way$/.exec(s))) return number(st, `the number of ${plural(m[1])} ${m[2]}${m[3]} this way`);
  if ((m = /^(\w+) vote$/.exec(s)) && st.votes?.includes(m[1])) return { k: 'var', v: `voti:${m[1]}` };
  if (s === '{E} paid this way' && st.paid) return { k: 'var', v: 'paid' };
  const n = number(st, `the number of ${plural(s)}`);
  if (n !== undefined) return n;
  if (ANA.test(s) || /\bX\b/.test(s)) return undefined;
  const c = cnt19(s);
  return c && !/obj21|thp20|way23|destr23|def23|ctr\||att\||tapped22|blk22/.test(c.c) ? { k: 'cnt', c: `c19:${JSON.stringify(c)}` } : undefined;
};
const plural = (s: string) => s.replace(/^((?:\S+ )*?)(creature|artifact|enchantment|land|planeswalker|permanent|token|card|Mountain|Island|Forest|Swamp|opponent)\b(?! cards?\b| tokens?\b| or\b)/, '$1$2s').replace(/^((?:\S+ )*?)([A-Z][a-z]+)(?= you control| on the| your| that)/, (_x, a: string, b: string) => `${a}${b === 'Elf' ? 'Elves' : /s$/.test(b) ? b : `${b}s`}`);

/** Porta un numero nella forma "X" delle frasi del motore: "gains life equal to N" → "gains X life" e N. */
export function withNum(st: St, s: string): { s: string; x?: Num; times?: Num } | undefined {
  let m: RegExpExecArray | null;
  if ((m = /^(.+?), where X is (.+)$/.exec(s))) {
    if (!/\bX\b/.test(m[1])) return undefined;
    const n = number(st, m[2]);
    return n === undefined ? undefined : { s: m[1], x: n };
  }
  if ((m = /^((?:gains?|loses?) )(two times|twice|three times|half) X life(, rounded up|, rounded down)?$/.exec(s)) && word('X') !== undefined) return { s: `${m[1]}X life`, x: m[2] === 'half' ? { k: 'x', half: /down/.test(m[3] ?? '') ? 'down' : 'up' } : { k: 'x', mul: m[2] === 'three times' ? 3 : 2 } };
  if ((m = /^(.*?)\b(life|cards|damage|a number of [^.]+?) equal to (.+)$/.exec(s)) && !/\bto\b/.test(m[3].replace(/equal to|put into|added to/g, ''))) {
    const n = number(st, m[3]);
    if (n === undefined) return undefined;
    return { s: m[2].startsWith('a number of') ? `${m[1]}X ${m[2].slice(12)}` : `${m[1]}X ${m[2]}`, x: n };
  }
  if ((m = /^(.+?) for each (.+)$/.exec(s))) {
    const n = each(st, m[2]);
    if (n === undefined || /\bX\b/.test(m[1])) return undefined;
    const mul = (k: number): Num => (k === 1 ? n : { k: 'sum', a: n, b: 0, mul: k });
    let p: RegExpExecArray | null;
    if ((p = /^(.*?)([+-])(\d)\/([+-])(\d)(.*)$/.exec(m[1])) && (p[3] === p[5] || p[3] === '0' || p[5] === '0')) { const k = Number(p[3]) || Number(p[5]); return { s: `${p[1]}${p[2]}${p[3] === '0' ? '0' : 'X'}/${p[4]}${p[5] === '0' ? '0' : 'X'}${p[6]}`, x: mul(k) }; }
    if ((p = /^(.*?)\b(\d+) (life|damage)(.*)$/.exec(m[1]))) return { s: `${p[1]}X ${p[3]}${p[4]}`, x: mul(Number(p[2])) };
    if ((p = new RegExp(`^(draws?|discards?|mills?)(?: up to)? (${NW}) cards?$`, 'i').exec(m[1])) && typeof word(p[2]) === 'number') return { s: `${p[1]} X cards`, x: mul(word(p[2]) as number) };
    if ((p = new RegExp(`^(creates?|put) (${NW}) (.+?) (token|counter)s?( .+)?$`, 'i').exec(m[1])) && typeof word(p[2]) === 'number') return { s: `${p[1]} X ${p[3]} ${p[4]}s${p[5] ?? ''}`, x: mul(word(p[2]) as number) };
    return { s: m[1], times: n };
  }
  return { s };
}

// ---------------------------------------------------------------------------------------------
// Giocatori e oggetti
// ---------------------------------------------------------------------------------------------

export function addTgt(st: St, t: Omit<Tgt, 'v'>, target: string, good: boolean, p = 'v'): string {
  const v = nv(st, p);
  if (st.nested) return v;
  st.tg.push(c9('tg29', { target: target as 'creature', s: JSON.stringify({ v, ...t, i: st.tg.length }), ...(good && { m: 1 }), n: X_N }));
  return v;
}
export function tgtPlayer(st: St, w: 'player' | 'opponent', harm: boolean): string {
  if (st.nested) { const v = nv(st, 'p'); st.steps.push({ op: 'ppick', out: v, w: w === 'player' ? 'all' : 'opp', harm }); st.ply = v; return v; }
  const v = addTgt(st, { pl: w }, w, !harm, 'p');
  st.ply = v;
  return v;
}
export function plOf(st: St, k: 'controller' | 'owner', r: Ref | undefined = st.obj): string | undefined {
  if (!r) return undefined;
  const v = nv(st, 'p');
  st.steps.push({ op: 'pof', v: r.v, out: v, ...(k === 'owner' && { own: true }) });
  return v;
}
/** Il giocatore (o i giocatori) di cui parla la frase. */
export function player(st: St, s0: string, harm: boolean): string | undefined {
  { const h = hook30<string>('player', st, low(s0), harm); if (h) return h; }
  const s = low(s0);
  let m: RegExpExecArray | null;
  if (st.t30) { const h = THOOK30.player?.(st, s); if (h !== undefined) return h ?? undefined; }
  if (s === 'you') return 'you';
  if ((m = /^target (player|opponent)$/.exec(s))) return tgtPlayer(st, m[1] as 'player', harm);
  if (/^(?:that player|the player|they|that opponent)$/.test(s)) return st.ply;
  if ((m = new RegExp(`^(${NW}|any number of|up to ${NW}|one or two) target (players|opponents)(?: each)?$`).exec(s))) { const c = count(m[1]); if (!c) return undefined; const v = nv(st, 'p'); st.steps.push({ op: 'ppick', out: v, w: m[2] === 'players' ? 'all' : 'opp', harm, min: c.min, max: c.max }); st.ply = v; return v; }
  if ((m = /^you and (target (?:player|opponent)|that player)(?: each)?$/.exec(s))) { const o = player(st, m[1], harm); if (!o) return undefined; const v = nv(st, 'p'); st.steps.push({ op: 'pjoin', out: v, from: ['you', o] }); return v; }
  if ((m = new RegExp(`^(?:(its|their|${THAT}'s)|the) (controller|owner)s?$`).exec(s)) || (m = new RegExp(`^(?:()the )(controller|owner) of ${THAT}$`).exec(s))) { const v = plOf(st, m[2] as 'owner', m[1] && !/^(?:its|their)$/.test(m[1]) ? refOf(st, m[1]) : st.obj); if (v) st.ply = v; return v; }
  if ((m = /^each (player|opponent|other player|of your opponents|of those opponents|other opponent)$/.exec(s))) {
    const v = nv(st, 'p');
    if (m[1] === 'other opponent') { if (!st.ply) return undefined; st.steps.push({ op: 'pset', out: v, w: 'opp', ex: st.ply }); return v; }
    if (/those/.test(m[1])) return undefined;
    st.steps.push({ op: 'pset', out: v, w: m[1] === 'player' ? 'all' : 'opp' });
    return v;
  }
  if ((m = /^each (player|opponent)(?: other than (?:that player|its controller)|,? except for that player)$/.exec(s))) {
    const ex = /its controller/.test(s) ? plOf(st, 'controller') : st.ply;
    if (!ex) return undefined;
    const v = nv(st, 'p');
    st.steps.push({ op: 'pset', out: v, w: m[1] === 'player' ? 'all' : 'opp', ex });
    return v;
  }
  if ((m = /^each (player|opponent) who (.+)$/.exec(s))) {
    const v = nv(st, 'p');
    const c = cond(({ ...st, ply: 'pq' }) as St, `that player ${m[2]}`);
    if (!c) return undefined;
    st.steps.push({ op: 'pset', out: v, w: m[1] === 'player' ? 'all' : 'opp', c });
    return v;
  }
  if (s === 'an opponent' || s === 'choose an opponent') { const v = nv(st, 'p'); st.steps.push({ op: 'ppick', out: v, w: 'opp', harm: true }); st.ply = v; return v; }
  return undefined;
}

const PRON1 = new RegExp(`^(?:it|itself|${THAT}|the (?:creature|permanent|artifact|token|land|card|spell)|the token)$`);
const DMGW = /^(?:each |the |any )?(?:creatures?|permanents?) dealt damage (?:this way|by ~)$/;
const PRONN = /^(?:them|they|(?:each of |all )?(?:those|the chosen|the exiled|the returned) (?:creatures|permanents|tokens|lands|artifacts|cards|enchantments|creature tokens)|each of them|the tokens?|the rest of those (?:creatures|permanents))$/;
export function pronoun(st: St, s0: string): Ref | undefined {
  const s = low(s0);
  if (st.t30) { const h = s === '~' ? { ...ME } : THOOK30.pron?.(st, s); if (h) return h; }
  if (DMGW.test(s)) return st.way?.verb === 'dealt damage' ? { v: st.way.v, one: false, kind: 'perm' } : undefined;
  if (/^it$/.test(s)) return st.obj?.one ? st.obj : undefined;
  if (/^(?:them|they|each of them)$/.test(s)) return st.obj && !st.obj.one ? st.obj : undefined;
  if (PRON1.test(s)) { const r = refOf(st, s); return r?.one && (!/token/.test(s) || r.tok) ? r : undefined; }
  if (PRONN.test(s)) { const r = /cards/.test(s) ? st.card ?? st.obj : /tokens?$/.test(s) ? st.perm : st.perm ?? st.obj; return r && !r.one && (!/tokens?$/.test(s) || r.tok) ? r : undefined; }
  return undefined;
}

/** Quanti: "up to two", "one or two", "any number of", "X", "two". */
export function count(s: string): { min: Num; max: Num } | undefined {
  let m: RegExpExecArray | null;
  if (/^any number of$/.test(s)) return { min: 0, max: 999 };
  if ((m = new RegExp(`^up to (${NW})$`).exec(s))) { const n = word(m[1]); return n === undefined ? undefined : { min: 0, max: n }; }
  if ((m = /^(one|two)(?:,| or)(?: two,)?(?: or)? (two|three)$/.exec(s))) return { min: W[m[1]], max: W[m[2]] };
  if (s === 'one or more') return { min: 1, max: 999 };
  const n = word(s);
  return n === undefined ? undefined : { min: n, max: n };
}
const CNT = `(?:up to ${NW}|any number of|one or two|one, two, or three|two or three|one or more|${NW})`;

/** Legge un gruppo nominale di permanenti e ne fa un insieme. `harm`: agli oggetti succede qualcosa di male. */
/** "target spell or creature": una magia in pila o un permanente. */
function spellOrPerm(st: St, s: string, harm: boolean): Ref | undefined {
  const m = /^target spell or (nonland permanent|creature|permanent|planeswalker|creature or planeswalker)( an opponent controls| you don't control)?(?: with mana value (\d+|X) or (greater|less))?$/.exec(s);
  if (!m || st.nested) return undefined;
  const n = m[3] ? word(m[3]) : undefined;
  if (m[3] && n === undefined) return undefined;
  const op = m[4] === 'less' ? '<=' : '>=';
  const g = group(st, `${m[1]}${m[2] ?? ''}`);
  if (!g) return undefined;
  if (n !== undefined) g.q = [['mv', op, n]];
  const v = addTgt(st, { g, sp: { sp: '', ...(m[2] && { who: 'opp' as const }), ...(n !== undefined && { mv: [['mv', op, n]] as Q[] }) } }, 'permanent', !harm);
  const r: Ref = { v, one: true, kind: 'perm', mix: true };
  setObj(st, r, s);
  return r;
}
export function perms(st: St, s0: string, harm: boolean): Ref | undefined {
  { const h = hook30<Ref>('perms', st, low(s0.trim()), harm); if (h) return h; }
  if (/\bunless\b/.test(s0)) return undefined;
  const s = low(s0.trim());
  let m: RegExpExecArray | null;
  if (/^target spell or /.test(s)) return spellOrPerm(st, s, harm);
  // Ondata 30: nelle abilità attivate ~ è il permanente stesso.
  if (s === '~' && groupOn30('activated')) { const v = nv(st); st.steps.push({ op: 'src', v }); setObj(st, { v, one: true, kind: 'perm' }, '~'); return st.obj; }
  const p = pronoun(st, s);
  if (p) return p.kind === 'spell' ? undefined : p;
  const done = (r: Ref) => { setObj(st, r, s0); return st.obj; };
  if ((m = /^(another |other )?target ([^"]+)$/.exec(s)) && !/\btarget\b/.test(m[2].replace(/target (?:player|opponent) controls$/, ''))) {
    if (/\b(?:cards?|spells?|players?|opponents?|abilit)\b(?! control)/.test(m[2])) return undefined;
    const t = target(st, m[2], harm, !!m[1]);
    return t && done(t);
  }
  if ((m = new RegExp(`^(?:each of )?(${CNT}) (other |another )?target ([^"]+)$`).exec(s)) || (m = /^(up to one) (other |another )target ([^"]+)$/.exec(s))) {
    if (/\b(?:cards?|spells?|players?|opponents?|abilit)\b(?! control)/.test(m[3])) return undefined;
    const c = count(m[1]);
    const g = c && group(st, m[3]);
    if (!c || !g) return undefined;
    if (st.t30 && m[2]) g.ex ??= exOf(st);
    if (m[2]) { if (!st.obj) return undefined; g.ex ??= st.obj.v; }
    const v = nv(st);
    st.steps.push({ op: 'pick', v, g, min: c.min, max: c.max, harm: g.who === 'you' ? false : g.who === 'opp' ? true : harm, tg: true });
    return done({ v, one: c.max === 1, kind: 'perm' });
  }
  if ((m = /^(?:each|all)(?: of the)? (.+)$/.exec(s))) {
    const g = group(st, m[1]);
    if (!g) return undefined;
    const v = nv(st);
    st.steps.push({ op: 'sel', v, g });
    return done({ v, one: false, kind: 'perm' });
  }
  if ((m = new RegExp(`^(another|${CNT}) (.+)$`).exec(s)) && !/\btarget\b(?! (?:player|opponent) controls)/.test(m[2])) {
    const c = m[1] === 'another' ? { min: 1, max: 1 } : count(m[1]);
    const g = c && group(st, m[1] === 'another' ? `other ${m[2]}` : m[2]);
    if (!c || !g) return undefined;
    const v = nv(st);
    st.steps.push({ op: 'pick', v, g, min: c.min, max: c.max, harm });
    return done({ v, one: c.max === 1, kind: 'perm' });
  }
  // Plurale senza articolo: "creatures you control".
  if (/^(?:other |[a-z]+ (?:and )?)*(?:creatures|permanents|artifacts|enchantments|lands|planeswalkers|tokens)\b|^[a-z ]*[A-Z][a-z]+s\b/.test(s0) || /^(?:[a-z-]+,? (?:and |or )?)*(?:creatures|permanents|artifacts|enchantments|lands|planeswalkers|tokens)\b/.test(s)) {
    const g = group(st, s);
    if (!g) return undefined;
    const v = nv(st);
    st.steps.push({ op: 'sel', v, g });
    return done({ v, one: false, kind: 'perm' });
  }
  return undefined;
}

export function target(st: St, f0: string, harm: boolean, other: boolean): Ref | undefined {
  const f = f0.trim();
  const mine = / you control$/.test(f), theirs = / (?:an opponent controls|you don't control|your opponents control|defending player controls)$/.test(f);
  const good = mine || (!theirs && !harm);
  if (st.t30) { const h = THOOK30.target?.(st, f, !good, other); if (h !== undefined) return h ?? undefined; }
  if (st.nested) {
    const g = group(st, f);
    if (!g) return undefined;
    if (other && st.obj && !g.ex) g.ex = st.obj.v;
    const v = nv(st);
    st.steps.push({ op: 'pick', v, g, min: 1, max: 1, harm: !good, tg: true });
    return { v, one: true, kind: 'perm' };
  }
  let by: number | undefined;
  let d = f;
  let m: RegExpExecArray | null;
  if ((m = / (?:that player controls|they control|controlled by that player|controlled by the same player|its controller controls|with the same controller)$/.exec(f))) {
    if (!st.tg.length) return undefined;
    // Il giocatore deve essere proprio il bersaglio scelto prima (o chi lo controlla).
    const t = JSON.parse(String((st.tg[st.tg.length - 1] as { s?: string }).s)) as Tgt;
    if (/that player|they/.test(m[0]) && st.ply !== undefined && t.v !== st.ply) return undefined;
    by = st.tg.length - 1;
    d = f.slice(0, m.index);
  }
  const ff = filterFrom(d);
  const bad = typeof ff === 'string' && /\bX\b/.test(ff);
  let g: Group | undefined;
  if (!ff || bad) { g = group(st, d); if (!g || g.pv || g.att || g.blk) return undefined; }
  const v = addTgt(st, { ...(ff && !bad ? { f: String(ff) } : { g }), ...((other || by !== undefined) && { dif: true }), ...(by !== undefined && { by }) }, 'permanent', good);
  return { v, one: true, kind: 'perm' };
}

/** "any target", "target creature or player", "target player or planeswalker": oggetto e giocatore. */
export function anyTarget(st: St, s0: string): { v: string; other?: boolean } | undefined {
  const s = low(s0);
  const m = /^(?:(any target)|(any other target|another target)|target (creature or player|player or planeswalker|opponent or planeswalker|creature, player, or planeswalker|permanent or player|creature or opponent))$/.exec(s);
  if (!m || (st.nested && !groupOn30('activated'))) return undefined;
  const k = m[3];
  const f = !k || /creature, player/.test(k) ? 'creature or planeswalker' : /planeswalker/.test(k) ? 'planeswalker' : /permanent/.test(k) ? 'permanent' : 'creature';
  if (st.nested) { const v = nv(st); st.steps.push({ op: 'x30', k: 'anyt', v, f, pl: /opponent/.test(k ?? '') ? 'opponent' : 'player' }); st.ply = v; setObj(st, { v, one: true, kind: 'perm' }); return { v }; }
  if (st.t30 && m[2]) { const o = addTgt(st, { g: { sp: 'creature or planeswalker', ex: 'me' }, pl: 'player', dif: true }, 'any', false); st.ply = o; setObj(st, { v: o, one: true, kind: 'perm' }); return { v: o }; }
  const v = addTgt(st, { f: !k ? 'creature or planeswalker' : f, pl: /opponent/.test(k ?? '') ? 'opponent' : 'player', ...(m[2] && { dif: true }) }, !k ? 'any' : 'player', false);
  st.ply = v;
  setObj(st, { v, one: true, kind: 'perm' });
  return { v };
}

/** Una magia bersaglio: "target spell", "target creature spell with mana value 2 or less", "target instant or Aura spell that targets a permanent you control". */
export function spellTarget(st: St, s0: string, good = false): Ref | undefined {
  { const h = hook30<Ref>('spell', st, s0.trim()); if (h) return h; }
  const m = /^target (.*?)spell( you control| you don't control| an opponent controls)?((?: with| that) .+)?$/.exec(s0.trim());
  if (!m || st.nested) return undefined;
  let sp = m[1].trim();
  sp = sp ? spec(sp.replace(/^noncreature, nonland$/, 'noncreature')) ?? '?' : '';
  if (sp === '?') return undefined;
  const t: NonNullable<Tgt['sp']> = { sp, ...(m[2] && { who: m[2] === ' you control' ? 'you' : 'opp' }) };
  if (m[3]) {
    let q: RegExpExecArray | null;
    if ((q = /^ with mana value (\d+|X)(?: or (less|greater))?$/.exec(m[3]))) { const n = word(q[1]); if (n === undefined) return undefined; t.mv = [['mv', !q[2] ? '=' : q[2] === 'less' ? '<=' : '>=', n]]; }
    else if ((q = /^ with mana value (less|greater) than or equal to (.+)$/.exec(m[3]))) { const n = number(st, q[2]); if (n === undefined) return undefined; t.mv = [['mv', q[1] === 'less' ? '<=' : '>=', n]]; }
    else if ((q = /^ that targets (?:an? (permanent|creature|artifact|enchantment|land) you control|you or an? (permanent|creature|planeswalker) you control)$/.exec(m[3]))) t.hits = q[1] ?? `${q[2]}§you`;
    else if ((q = /^ that's (.+)$/.exec(m[3])) && spec(q[1])) { const a = spec(q[1])!; t.sp = t.sp ? a.split(/§| or /).map((x) => `${x} ${t.sp}`).join('§') : a; }
    else return undefined;
  }
  const v = addTgt(st, { sp: t }, 'spell', good);
  const r: Ref = { v, one: true, kind: 'spell' };
  setObj(st, r);
  return r;
}

/** Carte in un cimitero: "target creature card from your graveyard", "up to two target creature cards from your graveyard". */
export function graveCards(st: St, s0: string): Ref | undefined {
  const s = low(s0.trim());
  let m: RegExpExecArray | null;
  if (/^(?:that card|those cards|it|them|the exiled cards?|the chosen cards?|that creature card|those creature cards)$/.test(s)) { const r = /^(?:it|them)$/.test(s) ? st.obj : st.card ?? st.obj; return r && r.one === !/cards$|^them$/.test(s) ? r : undefined; }
  if (!(m = new RegExp(`^(?:(each|all)|(another|${CNT}))?(?: ?(other))?(?: ?target)? ?(.+?) (?:from|in) (your graveyard|a graveyard|graveyards|all graveyards|any graveyard|an opponent's graveyard|your opponents' graveyards|target player's graveyard|target opponent's graveyard|that player's graveyard|their graveyard|a single graveyard|its controller's graveyard|its owner's graveyard|target player's hand)(.*)$`).exec(s))) return undefined;
  if (/single|hand/.test(m[5])) return undefined;
  let d = m[4];
  let dif = false, tot: Num | undefined, rand = false;
  let tail = m[6];
  if (/ at random$/.test(d + tail)) { rand = true; d = d.replace(/ at random$/, ''); tail = tail.replace(/ at random$/, ''); }
  d += tail;
  if (/ with different names$/.test(d)) { dif = true; d = d.replace(/ with different names$/, ''); }
  let t: RegExpExecArray | null;
  if ((t = / with total mana value (\w+) or less$/.exec(d))) { tot = word(t[1]); if (tot === undefined) return undefined; d = d.slice(0, t.index); }
  d = d.replace(/(cards?) each (with .+)$/, '$1 $2').replace(/^(.+?) (with mana value .+?) cards?$/, '$1 card $2');
  const c = m[1] ? undefined : m[2] === 'another' ? { min: 1, max: 1 } : m[2] ? count(m[2]) : /^target /.test(s) ? { min: 1, max: 1 } : undefined;
  if (!m[1] && !c) return undefined;
  const g = group(st, d, true);
  if (!g) return undefined;
  if ((m[2] === 'another' || m[3]) && st.obj) g.ex = st.obj.v;
  let pv: string | undefined;
  const w = m[5];
  if (/target (player|opponent)/.test(w)) pv = tgtPlayer(st, /opponent/.test(w) ? 'opponent' : 'player', true);
  else if (/^(?:that player's|their)/.test(w)) { if (!st.ply) return undefined; pv = st.ply; }
  else if (/^its (controller|owner)/.test(w)) { pv = plOf(st, /owner/.test(w) ? 'owner' : 'controller'); if (!pv) return undefined; }
  else if (/^an opponent's/.test(w) && !(c?.max === 1)) { pv = nv(st, 'p'); st.steps.push({ op: 'ppick', out: pv, w: 'opp', harm: true }); }
  else if (/opponent/.test(w)) { pv = nv(st, 'p'); st.steps.push({ op: 'pset', out: pv, w: 'opp' }); }
  else if (!/^your/.test(w)) pv = '*';
  const v = nv(st);
  if (!c) st.steps.push({ op: 'zsel', v, z: 'gy', ...(pv && { pv }), g });
  else st.steps.push({ op: 'zpick', v, z: 'gy', ...(pv && { pv }), g, min: c.min, max: c.max, ...(tot !== undefined && { tot }), ...(dif && { dif: true }), ...(rand && { rand: true }) });
  const r: Ref = { v, one: !!c && c.max === 1, kind: 'card' };
  setObj(st, r);
  return r;
}

// ---------------------------------------------------------------------------------------------
// Condizioni
// ---------------------------------------------------------------------------------------------

export function cond(st: St, s0: string): Cond | undefined {
  { const h = hook30<Cond>('cond', st, s0.trim()); if (h) return h; }
  const s = s0.trim();
  let m: RegExpExecArray | null;
  if (st.t30) { const h = THOOK30.cond?.(st, s); if (h) return h; }
  const not = (c: Cond | undefined): Cond | undefined => c && { k: 'not', c };
  if (/^(?:~|it) was (?:kicked|bargained)$/.test(s)) return { k: 'kicked' };
  if (/^(?:~|it) wasn't kicked$/.test(s)) return { k: 'not', c: { k: 'kicked' } };
  if ((m = /^X is (\d+) or (more|greater|less)$/.exec(s))) return hasX() ? { k: 'cmp', a: X, op: m[2] === 'less' ? '<=' : '>=', b: Number(m[1]) } : undefined;
  if ((m = /^\{([WUBRG])\} was spent to cast (?:~|this spell)$/.exec(s))) return { k: 'spent', c: m[1] };
  if (/^excess damage (?:was|is) dealt(?: to (?:it|that creature|that permanent|that creature or planeswalker|a permanent|a creature))? this way$/.test(s)) return st.steps.some((x) => x.op === 'dmg') ? { k: 'cmp', a: { k: 'var', v: 'exc' }, op: '>', b: 0 } : undefined;
  if (/^(?:you control (?:it|that creature|that permanent)|you controlled (?:it|that creature|that permanent)|it was a creature you controlled)$/.test(s)) return st.perm?.one ? { k: 'some', v: st.perm.v, g: { sp: '', who: 'you' } } : undefined;
  if (/^(?:you don't control (?:it|that creature|that permanent)|an opponent controlled (?:it|that creature|that permanent))$/.test(s)) return st.perm?.one ? { k: 'some', v: st.perm.v, g: { sp: '', who: 'opp' } } : undefined;
  if (/^that player is you$|^you are that player$/.test(s) && st.ply) return { k: 'isp', v: st.ply, pv: 'you' };
  if ((m = new RegExp(`^(it|${THAT}|the (?:creature|permanent|card|land))(?: is|'s| was| isn't| wasn't)( an?| not an?)? (.+)$`).exec(s.replace(/^it's /, 'it is ').replace(/^that card's an? /, 'that card is a ')))) {
    const r = refOf(st, m[1]);
    const neg = / isn't| wasn't/.test(m[0].slice(0, m[0].length - m[3].length)) || m[2]?.startsWith(' not');
    const g = r?.one ? group({ ...st, obj: r } as St, m[3].replace(/ card$/, '') + (/ card$/.test(m[3]) || r.kind !== 'perm' ? ' card' : /\b(?:creature|artifact|enchantment|land|planeswalker|permanent|token|commander)\b|^[A-Z]/.test(m[3]) ? '' : ' permanent'), / card$/.test(m[3]) || r.kind !== 'perm') : undefined;
    if (g && !g.pv) return neg ? { k: 'not', c: { k: 'some', v: r!.v, g } } : { k: 'some', v: r!.v, g };
    return undefined;
  }
  if ((m = new RegExp(`^(?:(it|${THAT}) (?:has|had) (power|toughness|mana value)|(it|${THAT})(?:'s|s) (power|toughness|mana value) (?:is|was)) (\\d+|X)(?: or (greater|less|more))?$`).exec(s))) {
    const r = refOf(st, m[1] ?? m[3]);
    const n = word(m[5]);
    return r?.one && n !== undefined ? { k: 'cmp', a: { k: QF[m[2] ?? m[4]] as 'pw', v: r.v }, op: !m[6] ? '=' : m[6] === 'less' ? '<=' : '>=', b: n } : undefined;
  }
  if ((m = new RegExp(`^(?:it|${THAT}) (has|had|doesn't have|didn't have) ((?:a|an|one or more) [+\\w/-]+ counters? on it|flying|deathtouch|trample|defender|reach|first strike|haste|lifelink|vigilance|infect)$`).exec(s))) {
    const r = st.perm;
    if (!r?.one) return undefined;
    const sp = `creature with ${m[2]}`;
    return spec16Ok(sp) ? (/n't/.test(m[1]) ? not({ k: 'some', v: r.v, g: { sp } }) : { k: 'some', v: r.v, g: { sp } }) : undefined;
  }
  if ((m = /^(an?|no|another|one or more|two or more|three or more|four or more) (.+?) (?:was|were|is|are) (destroyed|exiled|returned|sacrificed|discarded|milled|countered|put into [a-z' ]+?graveyards?|returned to [a-z' ]+?hands?|revealed)(?: [a-z' ]+?)? this way$/.exec(s))) {
    if (!st.way) return undefined;
    const card = /\bcards?\b/.test(m[2]);
    const g = /^(?:cards?|permanents?)$/.test(m[2]) ? { sp: '' } : group(st, m[2], card);
    if (!g) return undefined;
    // Dopo "put … into your hand" le carte macinate o rivelate "this way" restano tutte quelle di prima.
    const put30 = groupOn30('activated') && st.way.verb === 'put' && /milled|revealed|exiled/.test(m[3]);
    if (put30 && !st.shown) return undefined;
    const c: Cond = { k: 'some', v: put30 ? st.shown! : st.way.v, g, min: m[1].startsWith('two') ? 2 : m[1].startsWith('three') ? 3 : m[1].startsWith('four') ? 4 : 1 };
    return m[1] === 'no' ? not(c) : c;
  }
  if ((m = new RegExp(`^(?:its|${THAT}'s) (controller|owner) ((?:has|controls|is) .+)$`).exec(s))) { const o = plOf(st, m[1] as 'owner', refOf(st, /\bspell\b/.test(s) ? 'that spell' : 'that permanent') ?? st.obj); return o ? cond({ ...st, ply: o } as St, `that player ${m[2]}`) : undefined; }
  if (/^(?:that spell|it|the spell) is countered this way$|^(?:that|the) spell (?:was|is) countered this way$/.test(s)) return { k: 'some', v: 'ctd' };
  if ((m = /^(?:you gained control of|you destroyed) .+$/.exec(s))) return undefined;
  if ((m = /^(?:that player|they) ((?:has|have|had|controls?|controlled|doesn't|don't|didn't|cast|lost|gained|attacked|is|are|was|were|discarded|drew) .+)$/.exec(s))) {
    if (!st.ply) return undefined;
    const t = `you ${m[1].replace(/^has /, 'have ').replace(/^controls /, 'control ').replace(/^controlled /, 'control ').replace(/^doesn't /, "don't ").replace(/^(?:is|are) /, 'are ').replace(/\btheir\b/g, 'your').replace(/\bthey\b/g, 'you')}`;
    let q: RegExpExecArray | null;
    if ((q = /^you control (an?|no|two or more|three or more|four or more|five or more) (.+)$/.exec(t))) {
      const g = group(st, q[2]);
      if (g) { const n = q[1] === 'no' ? 0 : W[q[1].split(' ')[0]] ?? 1; return { k: 'cmp', a: { k: 'gsize', g: { ...g, pv: st.ply } }, op: q[1] === 'no' ? '=' : '>=', b: n }; }
    }
    if ((q = /^you have (no|\w+ or more|\w+ or fewer) cards in (?:your )?hand$/.exec(t))) { const n = q[1] === 'no' ? 0 : W[q[1].split(' ')[0]]; return n === undefined ? undefined : { k: 'cmp', a: { k: 'hand', pv: st.ply }, op: /fewer/.test(q[1]) ? '<=' : q[1] === 'no' ? '=' : '>=', b: n }; }
    if ((q = /^you (?:are poisoned|have (\w+) or more poison counters)$/.exec(t))) return { k: 'cmp', a: { k: 'poison', pv: st.ply }, op: '>=', b: q[1] ? W[q[1]] ?? 99 : 1 };
    const c = !/\bopponents?\b/.test(t) ? cond18(t) : undefined;
    return c ? { k: 'code', s: c, pv: st.ply } : undefined;
  }
  if ((m = /^you control (an?|no|two or more|three or more|four or more|five or more) (.+)$/.exec(s)) && !ANA.test(m[2])) {
    const g = group(st, `${m[2]} you control`);
    if (g) return { k: 'cmp', a: { k: 'gsize', g }, op: m[1] === 'no' ? '=' : '>=', b: m[1] === 'no' ? 0 : W[m[1].split(' ')[0]] ?? 1 };
  }
  if (ANA.test(s.replace(/\b(?:that were|that was)\b/g, '')) || /\bX\b/.test(s)) return undefined;
  const c = cond18(s);
  return c ? { k: 'code', s: c } : undefined;
}

// ---------------------------------------------------------------------------------------------
// Ponte con le frasi del motore
// ---------------------------------------------------------------------------------------------

/** Effetti del motore per un predicato su un permanente ("gets +2/+2 until end of turn"). */
export function pred(p: string, noun: 'creature' | 'permanent' = 'creature'): Effect[] | undefined {
  if (/["]/.test(p) || /\b(?:target|its controller(?!'s (?:next )?untap step)|that player|their|those|them|unless|then|each|all creatures|if(?! able))\b/.test(p)) return undefined;
  for (const t of noun === 'creature' ? ['creature', 'permanent'] : ['permanent', 'creature']) {
    const e = parseEffects(`Target ${t} ${p}.`);
    if (e?.length && effectNeedsTarget(e[0]) && e.filter(effectNeedsTarget).length === 1 && !e.some((x) => x.kind === 'c9' && /29$/.test(x.id))) return wide(e);
  }
  return undefined;
}
/** L'oggetto è già stato scelto: il filtro del bersaglio non serve più (un artefatto può guadagnare rapidità). */
const wide = (e: Effect[]): Effect[] => e.map((x) => (typeof (x as { target?: unknown }).target === 'string' && !/^(?:player|opponent|any|spell|graveCard)$/.test(String((x as { target?: unknown }).target)) && x.kind !== 'counters' && x.kind !== 'threaten' ? ({ ...x, target: 'permanent' } as Effect) : x));
/** Effetti per un'azione all'imperativo su un permanente ("Tap target permanent"). */
export function verb(p: (noun: string) => string): Effect[] | undefined {
  for (const t of ['permanent', 'creature', 'land', 'artifact']) {
    const e = parseEffects(`${p(`target ${t}`)}.`);
    if (e?.length && effectNeedsTarget(e[0]) && e.filter(effectNeedsTarget).length === 1 && !e.some((x) => x.kind === 'c9' && /29$/.test(x.id))) return wide(e);
  }
  return undefined;
}
const V3: Record<string, string> = { draws: 'Draw', discards: 'Discard', gains: 'You gain', loses: 'You lose', creates: 'Create', mills: 'Mill', sacrifices: 'Sacrifice', exiles: 'Exile', returns: 'Return', puts: 'Put', reveals: 'Reveal', searches: 'Search', shuffles: 'Shuffle', scries: 'Scry', surveils: 'Surveil', gets: 'You get', untaps: 'Untap', taps: 'Tap', investigates: 'Investigate', proliferates: 'Proliferate', incubates: 'Incubate', manifests: 'Manifest', amasses: 'Amass', becomes: 'You become', takes: 'Take', may: 'You may', skips: 'You skip', looks: 'Look', cloaks: 'Cloak', discovers: 'Discover', populates: 'Populate', adds: 'Add', "can't": "You can't" };
/** "draws two cards" → "Draw two cards": quello che un giocatore fa, detto a lui. */
export function imper(p0: string): string | undefined {
  // Gli altri verbi della frase: "search their library for …, puts it onto …, then shuffles".
  const p = p0.replace(/^(\S+ .*?)$/, (x) => { const [a, ...b] = x.split(' '); return [a, b.join(' ').replace(/\b(put|shuffle|reveal|lose|gain|draw|discard|exile|create|sacrifice)s\b(?! with)/g, '$1').replace(/, then (draw|discard|shuffle)/g, ', then $1')].join(' '); });
  const m = /^(\S+)(.*)$/.exec(p);
  if (!m) return undefined;
  const base = V3[m[1]] ?? (V3[`${m[1]}s`] && !/^(?:get|lose|gain|become|skip)$/.test(m[1]) ? cap(m[1]) : undefined) ?? (/^(?:get|lose|gain|become|skip)$/.test(m[1]) ? `You ${m[1]}` : undefined);
  if (!base) return undefined;
  return (base + m[2]).replace(/\btheir\b/g, 'your').replace(/\bthey control\b/g, 'you control').replace(/\bthey own\b/g, 'you own').replace(/ of your choice\b/g, '').replace(/\bthem\b(?= .*damage)/, 'you');
}
export function selfEff(t: string): Effect[] | undefined {
  if (/\b(?:target|opponents?|that player|each player|this way|~)\b/.test(t.replace(/~ deals/, ''))) return undefined;
  const e = parseEffects(`${t}.`);
  return e?.length && !e.some(effectNeedsTarget) && !e.some((x) => x.kind === 'c9' && /^(?:pg29|tg29)$/.test(x.id)) ? e : undefined;
}
export const usesX = (e: Effect[]): boolean => JSON.stringify(e).includes(String(X_N));
export { X, ANA, THAT, PRON1, PRONN };
export type { Zone };
