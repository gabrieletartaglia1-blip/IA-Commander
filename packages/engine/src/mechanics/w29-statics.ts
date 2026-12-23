/**
 * Ondata 29, area "statics": il motore generale degli effetti continui.
 *
 *   [As long as C, ] SOGGETTO PREDICATO [e PREDICATO…] [as long as C].
 *
 * Il soggetto è questo permanente, quello a cui è assegnato, o uno o più gruppi a parole; il predicato
 * dà forza/costituzione (fisse o contate), parole chiave, abilità tra virgolette, tipi, colori, forza
 * base, oppure toglie abilità. Le regole finiscono in `x11.st29`; `statics29` le applica a ogni
 * `refreshAttachments` (game.ts). Le altre famiglie sono nei file `w29-statics-*.ts`.
 */

import { share32 } from './w32-d-hook.ts';
import type { Card } from '@iac/cards';
import { cnt19, cond18, count17, grantOk19, KNOWN_KEYWORDS, type Keyword, list27, scriptFor, spec16Ok } from '../abilities.ts';
import type { CardScript, EquipBonus } from '../abilities.ts';
import { bag, cmcOf, colorsOf, emblemPerms, evalFor29, gate9Open, gateOpen, hasKw, hasSubtype, isCreature, permSpec18, power, toughness, typeLine, x11Perms } from '../game.ts';
import type { GameState, Permanent } from '../types.ts';
import { defineCond, defineLine } from './w29-reg-statics.ts';
import { rules28 } from './restrict.ts';

export interface Cnt29 { c: string; mul: number; plus: number }
/** Un gruppo di permanenti. */
export interface G29 {
  k: 'self' | 'host' | 'grp' | 'you';
  sp?: string;
  sp2?: string;
  who?: 'you' | 'opp' | 'ep';
  other?: boolean;
  ch?: 'color' | 'type';
  /** Segnalini: un tipo, 'any'; `noctr` = senza segnalini +1/+1. */
  ctr?: string;
  noctr?: boolean;
  kw?: string[];
  nokw?: string[];
  ent?: boolean;
  tgp?: boolean;
  noab?: boolean;
  nm?: boolean;
  /** Incantate da Aure che controlli. */
  myAura?: boolean;
}
/** Cosa cambia della carta: abilità perse, tipi aggiunti o sostituiti, nome. */
export interface Mod29 {
  lose?: boolean;
  add?: string[];
  subs?: string[];
  types?: string[];
  noct?: boolean;
  /** Un soprattipo che non ha più (Melting). */
  rm312?: string;
  nm?: string;
}
interface S29 {
  w: G29[];
  p?: number;
  t?: number;
  n?: Cnt29;
  own?: string;
  kws?: Keyword[];
  g?: string[];
  lk?: Keyword[];
  b?: [number | null, number | null];
  bn?: Cnt29 | 'mv';
  m?: Mod29;
  col?: string;
  colAdd?: boolean;
  c?: string;
  /** Solo se il soggetto (non) è così. */
  hs?: string;
  nhs?: string;
  /** Il soggetto si guarda com'era prima delle modifiche ("noncreature artifact is a creature"). */
  b0?: boolean;
}

// ---------------------------------------------------------------------------------------------
// Lettura
// ---------------------------------------------------------------------------------------------

const IRR: Record<string, string> = { Elves: 'Elf', Dwarves: 'Dwarf', Wolves: 'Wolf', Werewolves: 'Werewolf', Allies: 'Ally', Mercenaries: 'Mercenary', Fungi: 'Fungus', Sphinxes: 'Sphinx', Foxes: 'Fox', Mice: 'Mouse', Cyclopes: 'Cyclops', Jellyfish: 'Jellyfish', Fish: 'Fish', Heroes: 'Hero', Boxes: 'Box', Leeches: 'Leech', Harpies: 'Harpy', Thalakos: 'Thalakos', Pegasi: 'Pegasus', Octopuses: 'Octopus', Homunculi: 'Homunculus', Plains: 'Plains', Locus: 'Locus' };
const LOWER = /^(?:Creature|Artifact|Enchantment|Land|Planeswalker|Permanent|Legendary|Nonlegendary|Snow|Basic|Nonbasic|Token|Nontoken|Attacking|Blocking|Tapped|Untapped|White|Blue|Black|Red|Green|Colorless|Multicolored|Monocolored|Nonwhite|Nonblue|Nonblack|Nonred|Nongreen|Noncreature|Nonartifact|Nonland|Nonenchantment|Commander|Historic|Modified|Enchanted|Equipped|Goaded|Outlaw|Battle|Unblocked|Blocked|Suspected|Face-down|Transformed)s?$/;
const word = (w: string): string => {
  if (LOWER.test(w)) w = w.toLowerCase();
  if (/^[A-Z]/.test(w)) return IRR[w] ?? (/(?:ss|us)$/.test(w) ? w : /ies$/.test(w) && !/^(?:Zombies|Faeries|Pixies|Brownies|Kelpies|Yetis)$/.test(w) ? w.replace(/ies$/, 'y') : w.replace(/s$/, ''));
  return /^(?:creature|artifact|enchantment|land|planeswalker|permanent|token|commander|outlaw|battle)s$/.test(w) ? w.slice(0, -1) : w === 'non-Equipment' ? w : w;
};
/** Parole con la maiuscola che non sono tipi: un gruppo che le contiene è stato letto male. */
const NOTYPE = /\b(?:Both|Spell|Card|Player|Opponent|Another|Other|Ability|Source|Damage|Mana|Life|You|Your|They|Those|These|That|This|The|If|As|During|All|Each|Any|No|Except|Two|One|Three|Whenever|When|At|Until|Lands|Creatures|Permanent|Commander|Chosen|Loyalty|Activated|Triggered|Equip|It|Its|Counters?|Target|Combat|Unspent|Your|Such)\b/;
const COLW = '(?:white|blue|black|red|green)';
/** "red or green instant or sorcery" = ognuno dei colori con ognuno dei tipi. */
export function crossColors(s: string): string {
  const m = new RegExp(`^(${COLW}(?:(?:,? or |, )${COLW})+) (.+)$`).exec(s.replace(/ and\/or | and /g, ' or '));
  if (!m) return s;
  const cs = m[1].split(/,? or |, /);
  return m[2].split(/,? or |, /).flatMap((n) => cs.map((c) => `${c} ${n}`)).join(' or ');
}
/** "Artifact creatures and Heroes" → "artifact creature or Hero"; undefined se una parola non è nota. */
export function desc29(s0: string): string | undefined {
  let alts = crossColors(s0.trim().replace(/^(White|Blue|Black|Red|Green)\b/, (w) => w.toLowerCase())).split(/,? and\/or |,? and |,? or |, /).map((a) => a.trim().replace(/^an? /, '').split(' ').map(word).join(' ')).filter(Boolean);
  if (!alts.length) return undefined;
  // "snow and Zombie creatures": il nome finale vale per tutte le voci che non ne hanno uno.
  const tail = /\b(creature|artifact|enchantment|land|permanent|planeswalker)$/.exec(alts[alts.length - 1])?.[1];
  if (alts.length > 1 && tail && alts[alts.length - 1] !== tail) alts = alts.map((a) => (/\b(?:creature|artifact|enchantment|land|permanent|planeswalker)\b/.test(a) || /^[a-z]*token$/.test(a) ? a : `${a} ${tail}`));
  // "Attacking Ninjas and Rogues": lo stato vale per tutte le voci.
  const st = /^(attacking|blocking|tapped|untapped|nontoken|equipped|enchanted|modified) (?=[A-Z])/.exec(alts[0])?.[1];
  if (st) alts = alts.map((a) => (a.startsWith(`${st} `) ? a : `${st} ${a}`));
  const out = alts.join(' or ');
  return spec16Ok(out) && !/\b(?:card|spell|player|instant|sorcery)\b/.test(out) && !NOTYPE.test(out) ? out : undefined;
}

let KWS0: string[] | undefined;
const KWS = () => (KWS0 ??= [...(KNOWN_KEYWORDS as readonly string[])].sort((a, b) => b.length - a.length));
const isKw = (s: string): s is Keyword => (KNOWN_KEYWORDS as readonly string[]).includes(s);

function one29(t0: string): G29 | undefined {
  let t = t0.trim();
  const g: G29 = { k: 'grp' };
  if (t === '~') return { k: 'self' };
  if (/^(?:enchanted|equipped) (?:creature|permanent|artifact|land|planeswalker|enchantment)$/i.test(t) || /^(?:Enchanted|Equipped) [A-Z][a-z]+[^s]$/.test(t)) return { k: 'host' };
  if (/^[Yy]ou$/.test(t)) return { k: 'you' };
  if (/\bYou\b/.test(t)) return undefined;
  let m: RegExpExecArray | null;
  t = t.replace(/^(?:[Ee]ach|[Aa]ll) /, '');
  if (/^[Oo]ther /.test(t)) { g.other = true; t = t.slice(6); }
  const who: [RegExp, G29['who']][] = [[/ you control\b/, 'you'], [/ (?:your opponents control|an opponent controls|you don't control)\b/, 'opp'], [/ enchanted player controls\b/, 'ep']];
  for (const [re, w] of who) if (re.test(t)) { if (g.who) return undefined; g.who = w; t = t.replace(re, ''); }
  if ((m = / of the chosen (color|type)\b/.exec(t))) { g.ch = m[1] as 'color'; t = t.replace(m[0], ''); }
  if (/ (?:that's|that are) enchanted by (?:an )?Auras? you control$/.test(t0) || / enchanted by (?:an )?Auras? you control\b/.test(t0)) {
    g.myAura = true;
    t = t0.replace(/^(?:[Ee]ach|[Aa]ll) /, '').replace(/^[Oo]ther /, '').replace(/ (?:that's|that are) enchanted by (?:an )?Auras? you control\b/, '');
    g.who = / you control\b/.test(t) ? 'you' : undefined;
    t = t.replace(/ you control\b/, '');
  }
  if (/ that entered this turn\b/.test(t)) { g.ent = true; t = t.replace(/ that entered this turn\b/, ''); }
  if (/ with toughness greater than its power\b/.test(t)) { g.tgp = true; t = t.replace(/ with toughness greater than its power\b/, ''); }
  if (/ with no abilities\b/.test(t)) { g.noab = true; t = t.replace(/ with no abilities\b/, ''); }
  if (/ named ~/.test(t)) { g.nm = true; t = t.replace(/ named ~/, ''); }
  if ((m = / without an? \+1\/\+1 counters? on (?:it|them)\b/.exec(t))) { g.noctr = true; t = t.replace(m[0], ''); }
  if ((m = / with (?:an? |one or more )?(?:([a-z]+|\+1\/\+1|-1\/-1) )?counters? on (?:it|them)\b/.exec(t))) { g.ctr = m[1] && m[1] !== 'a' ? m[1] : 'any'; t = t.replace(m[0], ''); }
  if ((m = / with(out)? ([a-z ]+?)(?: (or) ([a-z ]+))?$/.exec(t)) && isKw(m[2]) && (!m[4] || (m[1] && isKw(m[4])))) { const ks = [m[2], m[4]].filter(Boolean) as string[]; if (m[1]) g.nokw = ks; else g.kw = ks; t = t.replace(m[0], ''); }
  let suf = '';
  if ((m = / with (?:power|toughness|mana value) \d+ or (?:greater|less)$/.exec(t))) { suf = m[0]; t = t.replace(m[0], ''); }
  if ((m = /^(.+?) (?:that's|that are) (.+)$/.exec(t))) {
    const d = desc29(m[2].replace(/^(?:an? )/, ''));
    if (!d) return undefined;
    g.sp2 = d;
    t = m[1];
  }
  const sp = desc29(t);
  if (!sp || / with /.test(t)) return undefined;
  g.sp = sp + suf;
  if (suf && / or /.test(sp)) return undefined;
  return g;
}
/** Il soggetto di una regola: "~ and other Vampires you control", "Goblins you control and Elementals you control". */
export function group29(t: string): G29[] | undefined {
  const s = t.trim();
  const y = /^[Yy]ou(?:, (.+ you control),)? and (.+)$/.exec(s);
  if (y) {
    const rest = [...(y[1] ? [y[1]] : []), y[2]].map((p) => group29(p));
    return rest.every(Boolean) ? [{ k: 'you' }, ...rest.flatMap((r) => r!)] : undefined;
  }
  const parts = /^~ and /.test(s) ? ['~', s.slice(6)]
    : /^(.+?) and ~$/.test(s) ? [s.slice(0, -6), '~']
    : (s.match(/ you control\b/g)?.length ?? 0) > 1 ? s.split(/(?<= you control),? and /) : [s];
  const out = parts.map((p) => one29(p));
  return out.every(Boolean) ? (out as G29[]) : undefined;
}

/** Un conteggio con le parole di "for each" o di "where X is". */
export function count29(x0: string): Cnt29 | undefined {
  const x = x0.trim().replace(/\.$/, '').replace(/^1 life your opponents have lost this turn$/, 'life your opponents have lost this turn');
  if (/ and each | and the number of /.test(x)) {
    const p = x.split(/ and each | and the number of /).map((y) => count29(y));
    return p.length === 2 && p[0] && p[1] ? { c: `sum23|${JSON.stringify(p[0])}§${JSON.stringify(p[1])}`, mul: 1, plus: 0 } : undefined;
  }
  const k = count17(x);
  if (k) return { c: k, mul: 1, plus: 0 };
  return cnt19(x) ?? cnt19(`the number of ${x}`) ?? cnt19(`the number of ${x.replace(/^((?:(?:other|untapped|tapped|nontoken|[a-z]+) )*?)([A-Za-z]+)(?= you control| in your| on the| card)/, '$1$2s')}`) ?? cnt19(`the number of ${x.replace(/ card in /, ' cards in ')}`);
}
/** Conteggi che cambiano da creatura a creatura. */
function own29(x: string): string | undefined {
  if (/^(?:of )?its colors$/.test(x) || /^color(?: of it)?$/.test(x)) return 'colors';
  if (/^(?:other )?creature (on the battlefield|you control) that shares a creature type with it$/.test(x)) return `share|${/you control/.test(x) ? 'you' : 'any'}`;
  if (/^other creature you control with the same name as that creature$/.test(x)) return 'name';
  if (/^\+1\/\+1 counter on it$/.test(x)) return 'ctr|+1/+1';
  if (/^counter on it$/.test(x)) return 'ctr|any';
  let m: RegExpExecArray | null;
  if ((m = /^([a-z]+) counters? on (?:it|them)$/.exec(x))) return `ctr|${m[1]}`;
  if ((m = /^(white|blue|black|red|green) mana symbol in its mana cost$/.exec(x))) return `sym|${COL[m[1]]}`;
  if (/^of its creature types, to a maximum of 10$/.test(x)) return 'ctypes';
  if ((m = /^(Aura|Equipment|Aura and Equipment|Aura or Equipment) attached to it$/.exec(x))) return `att|${m[1].replace(' and ', ' or ')}`;
  return undefined;
}

const COL: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
const TYPES = ['artifact', 'creature', 'enchantment', 'land', 'planeswalker'];
const SUPER = ['legendary', 'snow', 'basic'];

/** "a blue Frog creature with base power and toughness 1/1 named X". */
function isWhat29(d0: string, o: S29): boolean {
  let d = d0.trim();
  let m: RegExpExecArray | null;
  if (/^(?:every creature type|all creature types)$/.test(d)) { (o.kws ??= []).push('changeling'); return true; }
  if ((m = /^the chosen color$/.exec(d))) return false;
  const colors = (s: string): string | undefined => { const cs = s.split(/,? and |, | /).filter(Boolean); if (s === 'colorless') return ''; return cs.length && cs.every((c) => COL[c]) ? cs.map((c) => COL[c]).join('') : undefined; };
  { const c = colors(d); if (c !== undefined) { o.col = c; return true; } }
  const inAdd = / in addition to (?:its|their) other (colors and |creature )?types$/.exec(d);
  if (inAdd) d = d.slice(0, inAdd.index);
  const still = / that(?:'s| are) still (?:a land|lands)$/.exec(d);
  if (still) d = d.slice(0, still.index);
  if ((m = / named ([A-Z][\w' ]+)$/.exec(d))) { o.m = { ...o.m, nm: m[1] }; d = d.slice(0, m.index); }
  if ((m = / with base power and toughness (\d+)\/(\d+)$/.exec(d))) { o.b = [Number(m[1]), Number(m[2])]; d = d.slice(0, m.index); }
  if ((m = / with (?:base )?power and (?:base )?toughness each equal to its mana value$/.exec(d))) { o.bn = 'mv'; d = d.slice(0, m.index); }
  if ((m = / with (".+"|crew \d+)$/.exec(d))) {
    const q = m[1].startsWith('"') ? m[1].slice(1, -1).replace(/[.,]$/, '') : m[1].replace(/^c/, 'C');
    if (!grantOk29(q)) return false;
    (o.g ??= []).push(q);
    d = d.slice(0, m.index);
  } else if ((m = / with ([a-z ]+)$/.exec(d))) {
    const ks = m[1].split(/,? and /);
    if (!ks.every(isKw)) return false;
    (o.kws ??= []).push(...(ks as Keyword[]));
    d = d.slice(0, m.index);
  }
  d = d.replace(/^an? /, '');
  if ((m = /^(\d+)\/(\d+) /.exec(d))) { o.b = [Number(m[1]), Number(m[2])]; d = d.slice(m[0].length); }
  // Colori davanti.
  if ((m = /^((?:(?:white|blue|black|red|green)(?:,? and |, | )?)+|colorless )/.exec(d))) {
    const c = colors(m[1].trim());
    if (c === undefined) return false;
    o.col = c;
    if (inAdd?.[1] === 'colors and ') o.colAdd = true;
    d = d.slice(m[0].length).trim();
  }
  const ws = d.replace(/,? and /g, ' ').split(' ').filter(Boolean).map(word);
  if (!ws.length) return false;
  const types = ws.filter((w) => TYPES.includes(w));
  const sup = ws.filter((w) => SUPER.includes(w));
  const subs = ws.filter((w) => /^[A-Z][a-z]+$/.test(w));
  if (types.length + sup.length + subs.length !== ws.length) return false;
  const M: Mod29 = { ...o.m };
  if (inAdd || still || (!types.length && !subs.length)) M.add = [...sup, ...types, ...subs];
  else {
    if (sup.length) M.add = sup;
    // "Becomes an artifact creature": tiene i tipi e i sottotipi che aveva (205.1b).
    if (types.includes('artifact') && types.includes('creature')) M.add = [...sup, ...types, ...subs];
    else {
      M.subs = subs;
      if (types.length) M.types = types;
      if (types.length === 1 && types[0] === 'land' && subs.some((x) => /^(?:Plains|Island|Swamp|Mountain|Forest)$/.test(x))) M.lose = true;
    }
  }
  o.m = M;
  return true;
}

/** Le parole chiave e le abilità dopo "has". */
function hasWhat29(r0: string, o: S29): string | undefined {
  let r = r0;
  let got = false;
  const g: string[] = [];
  const kws: Keyword[] = [];
  for (;;) {
    const s = r.replace(/^(?:, and |,? and |, )/, '');
    let m: RegExpExecArray | null;
    if ((m = /^"([^"]+)"/.exec(s))) { const q = m[1].replace(/[.,]$/, ''); if (!grantOk29(q)) return undefined; g.push(q); }
    else if ((m = /^protection from (white|blue|black|red|green)((?:,? and from (?:white|blue|black|red|green))*)(?=,| and |$)/.exec(s))) for (const c of [m[1], ...m[2].split(/,? and from /).filter(Boolean)]) g.push(`Protection from ${c}`);
    else if ((m = /^protection from each color(?=,| and |$)/.exec(s))) for (const c of Object.keys(COL)) g.push(`Protection from ${c}`);
    else if ((m = /^mobilize X, where X is its power$/.exec(s)) && grantOk19("Mobilize X, where X is ~'s power")) g.push("Mobilize X, where X is ~'s power");
    else if ((m = /^(?:ward \{\d+\}|ward—[^",]+?|(?:toxic|annihilator|bushido|afflict|firebending|rampage|frenzy|poisonous|absorb|mobilize) \d+|protection from [a-zA-Z ]+?|hexproof from [a-z ]+?|dethrone|melee|myriad|training|extort|outlast \{[^}]+\}|firebending \d+|horsemanship)(?=,| and |$)/.exec(s))) { const q = m[0][0].toUpperCase() + m[0].slice(1); if (!grantOk29(q)) return undefined; g.push(q); }
    else {
      const k = KWS().find((x) => s.startsWith(x) && /^(?:,| and |$)/.test(s.slice(x.length)));
      if (!k) break;
      m = [k] as unknown as RegExpExecArray;
      kws.push(k as Keyword);
    }
    got = true;
    r = s.slice(m[0].length);
    if (!r) break;
  }
  if (!got) return undefined;
  if (g.length) o.g = [...(o.g ?? []), ...g];
  if (kws.length) o.kws = [...(o.kws ?? []), ...kws];
  return r;
}

/** Un'abilità che si può dare a un permanente già in campo (non quelle che contano solo mentre entra). */
const grantOk29 = (t: string) => !/Ξ|^(?:~ enters|As ~ enters|Living weapon|Riot|Devour|Unleash|Sunburst|Modular|Fabricate|You may have ~ enter)/.test(t) && grantOk19(t);

const VERB = '(?:gets?|has|have|is|are|loses?|gains?|can\'t|can|attacks?|blocks?|must|doesn\'t|don\'t|assigns?|becomes?)';
const NEXT = new RegExp(`(?:,? and |, )(?=${VERB} |it (?:has|loses) |they (?:have|lose) )`);
/** Il predicato intero, o undefined se resta qualcosa di non capito. */
function pred29(s0: string, o: S29, X0?: Cnt29): boolean {
  let r = s0.trim();
  let m: RegExpExecArray | null;
  let X = X0;
  if (!/"/.test(r) && !/ base power /.test(r) && !/mobilize X/.test(r) && (m = /^(.*?), where X is (.+)$/.exec(r))) { X = count29(m[2]); if (!X) return false; r = m[1]; }
  let guard = 0;
  while (r && guard++ < 8) {
    r = r.replace(/^(?:, and |,? and |, )/, '').replace(/^(?:it|they|also|each) (?=[a-z])/, '');
    if ((m = /^(?:each )?gets? (?:an additional )?([+-])(\d+|X)\/([+-])(\d+|X)/.exec(r))) {
      if (o.p !== undefined) return false;
      const v = (s: string, n: string) => (s === '-' ? -1 : 1) * (n === 'X' ? 1 : Number(n));
      o.p = v(m[1], m[2]); o.t = v(m[3], m[4]);
      const isX = m[2] === 'X' || m[4] === 'X';
      if (isX) {
        if (!X || (m[2] !== 'X' && m[2] !== '0') || (m[4] !== 'X' && m[4] !== '0')) return false;
        o.n = X; X = undefined;
      }
      r = r.slice(m[0].length);
      if ((m = /^ for each /.exec(r))) {
        if (isX) return false;
        const rest = r.slice(m[0].length);
        const cut = /(?:,? and |, )(?=(?:has|have|is|are|can't|loses?|gets?) )/.exec(rest);
        const what = cut ? rest.slice(0, cut.index) : rest;
        const own = own29(what);
        if (own) o.own = own;
        else { const c = count29(what); if (!c) return false; o.n = c; }
        r = cut ? rest.slice(cut.index) : '';
      }
      continue;
    }
    if ((m = /^(?:has|have) base (power and toughness|power|toughness) /.exec(r))) {
      let q = r.slice(m[0].length);
      let x: RegExpExecArray | null;
      if (m[1] === 'power and toughness' && (x = /^(\d+)\/(\d+)/.exec(q))) { o.b = [Number(x[1]), Number(x[2])]; q = q.slice(x[0].length); }
      else if (m[1] === 'power and toughness' && ((x = /^X\/X, where X is (.+)$/.exec(q)) || (x = /^each equal to (.+)$/.exec(q)))) { const c = count29(x[1]); if (!c) return false; o.bn = c; q = ''; }
      else if (m[1] !== 'power and toughness' && (x = /^(\d+)/.exec(q))) { o.b = m[1] === 'power' ? [Number(x[1]), null] : [null, Number(x[1])]; q = q.slice(x[0].length); }
      else return false;
      // "has base power and toughness 5/5, flying, and …": il resto sono ancora cose che ha.
      if (/^(?:, and |,? and |, )/.test(q) && !NEXT.test(q.slice(0, 12))) { const z = hasWhat29(q, o); if (z !== undefined) q = z; }
      r = q;
      continue;
    }
    if ((m = /^(?:has|have) /.exec(r))) { const z = hasWhat29(r.slice(m[0].length), o); if (z === undefined) return false; r = z; continue; }
    if ((m = /^loses? all (?:other )?abilities/.exec(r))) { o.m = { ...o.m, lose: true }; r = r.slice(m[0].length); continue; }
    if ((m = /^loses? all other card types(?: and (?=abilities))?(?:abilities)?/.exec(r))) { if (!o.m?.types) return false; if (/abilities/.test(m[0])) o.m.lose = true; r = r.slice(m[0].length); continue; }
    if ((m = /^loses? all creature types/.exec(r))) { o.m = { ...o.m, noct: true }; r = r.slice(m[0].length); continue; }
    if ((m = /^loses? /.exec(r))) {
      const ks = r.slice(m[0].length).split(/,? and |, /);
      if (!ks.every(isKw)) return false;
      o.lk = ks as Keyword[];
      r = '';
      continue;
    }
    if ((m = /^(?:is|are) /.exec(r))) {
      const rest = r.slice(m[0].length);
      // Il pezzo più corto che si capisce, fino al prossimo verbo.
      const cuts = [...rest.matchAll(new RegExp(NEXT.source, 'g'))].filter((c) => (rest.slice(0, c.index).match(/"/g)?.length ?? 0) % 2 === 0).map((c) => c.index!);
      let done = false;
      for (const c of [...cuts, rest.length]) {
        const o2 = JSON.parse(JSON.stringify(o)) as S29;
        if (isWhat29(rest.slice(0, c), o2)) { Object.assign(o, o2); r = rest.slice(c); done = true; break; }
      }
      if (!done) return false;
      continue;
    }
    // Una regola della creatura stessa, come testo concesso ("can't block", "attacks each combat if able").
    if ((m = /^(?:can't|can|attacks?|blocks?|must|doesn't|don't|assigns?) .+$/.exec(r))) {
      const one = (z: string) => z.replace(/^attack /, 'attacks ').replace(/^block /, 'blocks ').replace(/^assign /, 'assigns ').replace(/^don't untap during their controllers' untap steps$/, "doesn't untap during your untap step").replace(/^(?:doesn't|don't) untap during its controller's untap step$/, "doesn't untap during your untap step").replace(/ equal to their toughness rather than their power/, ' equal to its toughness rather than its power').replace(/as though (?:it|they) didn't have defender/, "as though it didn't have defender");
      // Prima il pezzo più corto, se il resto si capisce anche lui.
      for (const i of [...[...r.matchAll(new RegExp(NEXT.source, 'g'))].map((c) => c.index!), r.length]) {
        const z = one(r.slice(0, i));
        if (/["]/.test(z) || !grantOk29(`~ ${z}`)) continue;
        const o2 = JSON.parse(JSON.stringify(o)) as S29;
        (o2.g ??= []).push(`~ ${z}`);
        if (i < r.length ? !pred29(r.slice(i), o2, X) : X) continue;
        Object.assign(o, o2);
        return true;
      }
      return false;
    }
    return false;
  }
  return !r && !X;
}

const splitQ = (l: string): string[] => {
  const out: string[] = [];
  let q = false;
  let a = 0;
  for (let i = 0; i < l.length; i++) {
    if (l[i] === '"') { q = !q; if (!q && l[i - 1] === '.' && l[i + 1] === ' ' && /[A-Z~]/.test(l[i + 2] ?? '')) { out.push(l.slice(a, i + 1)); a = i + 2; } } else if (!q && l[i] === '.' && l[i + 1] === ' ') { out.push(l.slice(a, i)); a = i + 2; }
  }
  out.push(l.slice(a).replace(/\.$/, ''));
  return out;
};
/** "it's a Human", "it's attacking" → la descrizione del soggetto. */
function subj29(c: string): string | undefined {
  const m = /^(?:it's|they're|(?:enchanted|equipped) (?:creature|permanent|artifact|land) is) (not )?(.+)$/.exec(c);
  if (!m || m[1]) return undefined;
  return desc29(m[2].replace(/^an? /, ''));
}

export interface Rules29 { rules: S29[] }
/** Una riga intera, o undefined. */
export function read29(l0: string): S29[] | undefined {
  // Il nome della carta tra virgolette è la carta stessa: vale solo se le abilità vanno a lei.
  if (l0.includes('Ξ')) l0 = /^(?:As long as [^"]+, )?(?:~|it) [^"]*"/.test(l0) ? l0.replace(/Ξ/g, '~') : l0;
  // "nonartifact, nonwhite creatures": la virgola qui è una "e".
  const ss = splitQ(l0.replace(/\.$/, '').replace(/\b([Nn]on-?[A-Za-z]+), (?=non-?[A-Za-z]+ )/g, '$1 '));
  const out: S29[] = [];
  let w: G29[] | undefined;
  for (let i = 0; i < ss.length; i++) {
    let s = ss[i];
    let m: RegExpExecArray | null;
    if (/^This effect doesn't remove (?:~|Auras(?: and Equipment(?: you control)?)?(?: that are already attached to it)?)$/.test(s) && i) continue;
    if (/^(?:It's|They're) still (?:a land|lands|artifacts?|an artifact|a planeswalker)$/.test(s) && i) {
      const M = out[out.length - 1]?.m;
      if (!M) return undefined;
      if (M.types || M.subs) { M.add = [...(M.add ?? []), ...(M.types ?? []), ...(M.subs ?? [])]; delete M.types; delete M.subs; }
      continue;
    }
    const base: Partial<S29> = {};
    let cpre: string | undefined;
    if ((m = /^As long as (.+?), (?=(?:it|they|that creature|~|[a-z]|[A-Z]))(.+)$/.exec(s))) { cpre = m[1]; s = m[2]; }
    else if ((m = /^During (your turn|turns other than yours), (.+)$/.exec(s))) { cpre = m[1] === 'your turn' ? "it's your turn" : "it's not your turn"; s = m[2]; }
    const other = /^Otherwise, (.+)$/.exec(s);
    if (other) {
      const prev = out[out.length - 1];
      if (!prev || !(prev.hs || prev.c)) return undefined;
      if (prev.hs) base.nhs = prev.hs; else base.c = prev.c!.startsWith('not22:') ? prev.c!.slice(6) : `not22:${prev.c}`;
      s = other[1];
    }
    if (!/"/.test(s) && (m = /^(.+?) as long as (.+)$/.exec(s)) || (m = /^(.+") as long as ([^"]+)$/.exec(s))) { if (cpre) return undefined; cpre = m![2]; s = m![1]; }
    if (cpre) {
      const h = subj29(cpre);
      const host = /^(?:enchanted|equipped) /.test(cpre);
      const n = h ? undefined : cond18(cpre.replace(/^it (?=has|is)/, '~ '));
      if (h) base.hs = h;
      else if (n) { if (/^it('s)?\b/.test(cpre) && !/^it's (?:not )?your turn/.test(cpre)) return undefined; base.c = n; } else return undefined;
      if (/^that creature\b/.test(s) && /^you control exactly one creature$/.test(cpre)) s = s.replace(/^that creature/, 'creatures you control');
      // "It gets …. As long as it's red, it has trample": lo stesso soggetto della frase prima.
      if (i && w && /^it (?=has|gets|loses|is|can)/.test(s) && !host) {
        const o: S29 = { w, ...base };
        if (!pred29(s.slice(3), o)) return undefined;
        out.push(o);
        continue;
      }
      if (/^(?:it|that creature)\b/.test(s)) s = s.replace(/^(?:it|that creature)/, host ? 'enchanted creature' : '~').replace(/^(~|enchanted creature)'s/, '$1 is');
      if (host && !/^(?:enchanted|equipped) /i.test(s)) return undefined;
      if (h && !host && i === 0 && /^~/.test(s)) return undefined;
    }
    if (i && !cpre && /^(?:It|it|They|they)(?:'s|'re)?\b/.test(s) && w) {
      const o: S29 = { w, ...base };
      const prev = out[out.length - 1];
      if (!other) { if (prev.c) o.c = prev.c; if (prev.hs) o.hs = prev.hs; }
      if (!pred29(s.replace(/^[Ii]t's /, 'is ').replace(/^[Tt]hey're /, 'are ').replace(/^(?:[Ii]t|[Tt]hey) /, ''), o)) return undefined;
      out.push(o);
      continue;
    }
    if (i && other && w && /^that creature /.test(s)) s = s.replace(/^that creature /, 'it ');
    let ok = false;
    for (const v of s.matchAll(new RegExp(` (?=(?:each |also |both )?${VERB} )`, 'g'))) {
      if (((s.slice(0, v.index).match(/"/g) ?? []).length) % 2) break;
      const g = i && cpre && /^it$/.test(s.slice(0, v.index)) ? w : group29(s.slice(0, v.index));
      if (!g) continue;
      const o: S29 = { w: g, ...base };
      if (!pred29(s.slice(v.index! + 1), o)) continue;
      // "… can't be blocked as long as defending player controls X": la condizione guarda chi attacca, quindi va nel testo concesso.
      if (cpre && /defending player/.test(cpre) && g.some((y) => y.k !== 'self')) {
        const only = o.g?.length === 1 && Object.keys(o).every((k) => ['w', 'c', 'g'].includes(k));
        const t = `As long as ${cpre}, ${o.g?.[0]}`;
        if (!only || !grantOk29(t)) return undefined;
        o.g = [t];
        delete o.c;
      }
      w = g;
      out.push(o);
      ok = true;
      break;
    }
    if (!ok) return undefined;
  }
  for (const o of out) {
    if (/"(?:obj21|sac21|way23|thp20)\|/.test(JSON.stringify([o.n, o.bn]))) return undefined;
    if (o.w.some((g) => g.k === 'you')) {
      if (o.g || o.p !== undefined || o.b || o.bn || o.m || o.lk || o.col !== undefined || !o.kws?.every((k) => k === 'hexproof' || k === 'shroud')) return undefined;
    }
    // Forza che dipende dalla forza: non sapremmo dove fermarci.
    if ((o.p || o.t || o.n || o.own) && [o.hs, o.nhs, ...o.w.map((g) => g.sp)].some((x) => / with (?:power|toughness) /.test(x ?? ''))) return undefined;
    if (o.m && !Object.keys(o.m).length) delete o.m;
    if (o.m && o.c === 'not22:hostCr23') { delete o.c; o.nhs = 'creature'; }
    if (o.m && (o.nhs || o.w.some((g) => /\bnon-?[a-zA-Z]/.test(g.sp ?? '')))) o.b0 = true;
    if (o.m?.types && !o.m.types.includes('creature') && (o.b || o.bn)) return undefined;
  }
  return out.length ? out : undefined;
}

defineLine((script: CardScript, line: string, isSpell: boolean) => {
  if (isSpell) return false;
  const rs = read29(line);
  if (!rs) return false;

  for (const r of rs) {
    if (r.w.some((g) => g.k === 'you')) {
      list27(script, 'anthG19', { sp: 'self', p: 0, t: 0, kws: [], g: r.kws!.map((k) => `You have ${k}`), c: r.c ? `g18:${r.c}` : '' });
      r.w = r.w.filter((g) => g.k !== 'you');
    }
    if (r.w.length) list27(script, 'st29', r);
  }
  return true;
});

/** Una sezione a soglia (Classi, livelli, Stazione): vale finché la soglia è aperta. */
defineCond<{ min: number; max?: number }>({ id: 'tier29', read: () => undefined, open: ({ perm, r }) => !!perm && gateOpen(perm.obj, r) });

// ---------------------------------------------------------------------------------------------
// Applicazione
// ---------------------------------------------------------------------------------------------

export const ctrs29 = (x: Permanent, k: string): number => {
  if (k === '+1/+1') return Math.max(0, x.counters ?? 0);
  if (k === '-1/-1') return Math.max(0, -(x.counters ?? 0));
  if (k === 'loyalty') return x.loyalty ?? 0;
  if (k === 'stun') return x.stun ?? 0;
  if (k === 'charge') return (x.named?.charge ?? 0) + (x.obj.charge ?? 0);
  if (k !== 'any') return x.named?.[k] ?? 0;
  return Math.abs(x.counters ?? 0) + (x.loyalty ?? 0) + (x.stun ?? 0) + (x.obj.charge ?? 0) + (x.age ?? 0) + (x.oil ?? 0) + (x.time ?? 0) + Object.values(x.named ?? {}).reduce((s, v) => s + Math.max(0, v), 0);
};
export function inGroup29(state: GameState, w: Permanent, x: Permanent, g: G29): boolean {
  if (g.k === 'you') return false;
  if (g.k === 'self') return x === w;
  if (g.k === 'host') return w.attachedTo === x.obj.id;
  if (g.other && x === w) return false;
  if (g.who === 'you' && x.controller !== w.controller) return false;
  if (g.who === 'opp' && x.controller === w.controller) return false;
  if (g.who === 'ep' && x.controller !== w.enchantedPlayer) return false;
  if (g.ch === 'type' && !(w.chosenType && hasSubtype(x.obj, w.chosenType))) return false;
  if (g.ch === 'color' && !(w.chosenColor && colorsOf(x.obj).includes(w.chosenColor))) return false;
  if (g.ent && x.enteredTurn !== state.turn) return false;
  if (g.tgp && !(toughness(x) > power(x))) return false;
  if (g.ctr && ctrs29(x, g.ctr) <= 0) return false;
  if (g.noctr && (x.counters ?? 0) > 0) return false;
  if (g.kw && !g.kw.every((k) => hasKw(x.obj, k as Keyword))) return false;
  if (g.nokw && g.nokw.some((k) => hasKw(x.obj, k as Keyword))) return false;
  if (g.nm && x.obj.card.name !== w.obj.card.name) return false;
  if (g.noab && (x.obj.token ? x.obj.token.keywords.length > 0 || !!x.obj.card.oracleText : !!((x.obj.card.faces?.[0]?.oracleText ?? x.obj.card.oracleText) || '').replace(/\([^)]*\)/g, '').trim())) return false;
  if (g.myAura && !state.battlefield.some((a) => a.attachedTo === x.obj.id && a.controller === w.controller && hasSubtype(a.obj, 'Aura'))) return false;
  if (g.sp && !g.sp.split(/ or (?!greater\b|less\b)/).some((s) => permSpec18(x, s))) return false;
  if (g.sp2 && !g.sp2.split(/ or (?!greater\b|less\b)/).some((s) => permSpec18(x, s))) return false;
  return true;
}
function ownCount(state: GameState, w: Permanent, x: Permanent, k: string): number {
  const [a, b] = k.split('|');
  const subs = (y: Permanent) => (typeLine(y.obj).split(' — ')[1] ?? '').split(' ').filter((s) => /^[A-Z]/.test(s) && !['Equipment', 'Vehicle', 'Aura', 'Food', 'Clue', 'Treasure'].includes(s));
  switch (a) {
    case 'colors': return colorsOf(x.obj).length;
    case 'share': return state.battlefield.filter((y) => y !== x && isCreature(y.obj) && (b === 'any' || y.controller === w.controller) && (hasKw(x.obj, 'changeling') ? subs(y).length > 0 || hasKw(y.obj, 'changeling') : subs(x).some((s) => hasSubtype(y.obj, s)))).length;
    case 'name': return state.battlefield.filter((y) => y !== x && isCreature(y.obj) && y.controller === w.controller && share32(y, x)).length;
    case 'ctr': return ctrs29(x, b);
    case 'sym': return (x.obj.card.manaCost.match(/\{[^}]+\}/g) ?? []).filter((s) => s.includes(b)).length;
    case 'ctypes': return hasKw(x.obj, 'changeling') ? 10 : Math.min(10, subs(x).length);
    case 'att': return state.battlefield.filter((y) => y.attachedTo === x.obj.id && b.split(' or ').some((s) => hasSubtype(y.obj, s))).length;
  }
  return 0;
}

let BUSY = false;
/** Le regole attive adesso, con il permanente che le dà. */
function* active(state: GameState): Generator<[Permanent, S29]> {
  const gy = state.players.flatMap((p) => p.graveyard.filter((o) => String(scriptFor(o.card).x11?.st29 ?? '').includes('inGy22')).map((obj) => ({ obj, controller: p.id, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false }) as Permanent));
  for (const w of [...state.battlefield, ...emblemPerms(state), ...gy]) {
    if (w.obj.token || w.obj.faceDown || !scriptFor(w.obj.card).x11?.st29) continue;
    for (const r of rules28<S29>(w, 'st29')) {
      if (r.c && !gate9Open(state, w.controller, r.c, w)) continue;
      yield [w, r];
    }
  }
}
/** Applica gli effetti continui (chiamata da `refreshAttachments`). */
export function statics29(state: GameState, add: (id: number, b: EquipBonus) => void) {
  if (BUSY) return;
  BUSY = true;
  try {
    for (const x of state.battlefield) if (x.obj.x11?.colB29 !== undefined) delete x.obj.x11.colB29;
    for (const [w, r] of active(state)) {
      // "for each other X": gli altri rispetto a chi riceve il bonus.
      const each = !!r.n && /perm\|other\|/.test(JSON.stringify(r.n)) && !r.w.every((g) => g.k === 'self');
      const n = r.n && !each ? evalFor29(state, w.controller, r.n, w.obj) : 1;
      for (const x of state.battlefield) {
        const now0 = x.obj.card;
        const g0 = x.obj.x11?.g19 as { base: Card; card: Card } | undefined;
        if (r.b0 && g0 && g0.card === now0) x.obj.card = g0.base;
        const hit = r.w.some((g) => inGroup29(state, w, x, g)) && !(r.hs && !r.hs.split(/ or (?!greater\b|less\b)/).some((s) => permSpec18(x, s))) && !(r.nhs && r.nhs.split(/ or (?!greater\b|less\b)/).some((s) => permSpec18(x, s)));
        x.obj.card = now0;
        if (!hit) continue;
        const k = r.own ? ownCount(state, w, x, r.own) : each ? evalFor29(state, w.controller, r.n!, x.obj) : n;
        add(x.obj.id, { power: (r.p ?? 0) * k, toughness: (r.t ?? 0) * k, keywords: r.kws ?? [], ...(r.g && { grant19: r.g }), ...(r.m && { m29: [r.m] }) });
        if (r.b || r.bn) {
          const v = r.bn === 'mv' ? cmcOf(x.obj) : r.bn ? evalFor29(state, w.controller, r.bn, w.obj) : 0;
          const now = () => ({ p: power(x) - (x.counters ?? 0) - (x.bonus?.power ?? 0), t: toughness(x) - (x.counters ?? 0) - (x.bonus?.toughness ?? 0) });
          const cur = r.b && (r.b[0] === null || r.b[1] === null) ? now() : { p: 0, t: 0 };
          bag(x).base21 = r.bn ? { p: v, t: v } : { p: r.b![0] ?? cur.p, t: r.b![1] ?? cur.t };
        }
        if (r.col !== undefined) bag(x.obj).colS28 = r.colAdd ? [...new Set([...colorsOf(x.obj), ...r.col])].join('') : r.col;
      }
    }
  } finally {
    BUSY = false;
  }
}
/** Le parole chiave perse ("All creatures lose flying"). */
export function loses29(state: GameState, lose: (id: number, ks: Keyword[]) => void) {
  for (const [w, r] of active(state)) if (r.lk) for (const x of state.battlefield) if (r.w.some((g) => inGroup29(state, w, x, g)) && (!r.hs || permSpec18(x, r.hs))) lose(x.obj.id, r.lk);
}
/** La riga dei tipi dopo le modifiche. */
export function typeMod29(tl: string, m: Mod29): string {
  const NOCRE = new Set(['Equipment', 'Vehicle', 'Aura', 'Fortification', 'Food', 'Clue', 'Treasure', 'Blood', 'Map', 'Saga', 'Shrine', 'Curse', 'Class', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Desert', 'Gate', 'Cave', 'Lair', 'Locus', 'Sphere', 'Urza’s', 'Town', 'Spacecraft', 'Planet']);
  const [l, r = ''] = tl.split(' // ')[0].split(' — ');
  let left = l.split(' ');
  let subs = r.split(' ').filter(Boolean);
  const cap = (w: string) => w[0].toUpperCase() + w.slice(1);
  const TY = TYPES.map(cap);
  if (m.types) { left = [...left.filter((w) => !TY.includes(w) && w !== 'Battle'), ...m.types.map(cap)]; subs = [...(m.subs ?? [])]; } else if (m.subs) subs = [...subs.filter((s) => NOCRE.has(s)), ...m.subs];
  if (m.noct) subs = subs.filter((s) => NOCRE.has(s));
  if (m.rm312) left = left.filter((w) => w !== m.rm312);
  for (const w of m.add ?? []) {
    if (/^[A-Z]/.test(w)) { if (!subs.includes(w)) subs.push(w); } else if (!left.includes(cap(w))) { if (SUPER.includes(w)) left.unshift(cap(w)); else left.push(cap(w)); }
  }
  return `${left.join(' ')}${subs.length ? ` — ${subs.join(' ')}` : ''}`;
}
export const hasSt29 = (state: GameState) => x11Perms(state, 'st29').length > 0 || !!state.emblems?.length;
/**
 * Una regola statica con una condizione ("As long as C, X", "X as long as C", "During your turn, X"): se X da
 * sola è capita, vale come testo concesso a questo permanente finché C è vera.
 */
defineLine((script: CardScript, line: string, isSpell: boolean) => {
  if (isSpell || line.startsWith('As long as ~ is in your graveyard')) return false;
  const l = line.replace(/\.$/, '');
  const m = /^As long as ([^,"]+), (.+)$/.exec(l) ?? /^(During your turn|During turns other than yours), (.+)$/.exec(l) ?? ((x) => (x ? [x[0], x[2], x[1]] : null))(/^([^"]+?) as long as ([^,"]+)$/.exec(l));
  if (!m) return false;
  const c = m[1] === 'During your turn' ? 'myTurn18' : m[1] === 'During turns other than yours' ? 'notMyTurn18' : cond18(m[1]);
  let x = m[2];
  if (/^~ has /.test(x) && m[1] === 'it was cast') return list27(script, 'anthG19', { sp: 'self', p: 0, t: 0, kws: [], g: [x], c: 'g18:wasCast' });
  if (!c || /^(?:it|they|that)\b|^you may cast ~|^~ has (?:cascade|storm|affinity|convoke|improvise|delve)\b/i.test(x) || /^(?:it|they)\b(?!'s (?:your|not your|night|day)\b)/.test(m[1]) || /\benchanted\b|\bequipped\b/.test(m[1])) return false;
  x = x[0].toUpperCase() + x.slice(1);
  if (!grantOk29(x) || /^[^"]*: /.test(x)) return false;
  return list27(script, 'anthG19', { sp: 'self', p: 0, t: 0, kws: [], g: [x], c: `g18:${c}` });
});
import './w29-statics-rules.ts';
import './w29-statics-cast.ts';
import './w29-statics-enter.ts';
