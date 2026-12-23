/**
 * Ondata 30, area "statics": effetti continui con soggetti o predicati insoliti, e altre regole.
 *
 * - `st30`   come `st29`, ma con i gruppi di w30-statics-lib.ts ("Creatures attacking your opponents have double strike");
 * - `add30`  tipi e colori aggiunti anche fuori dal campo ("The same is true for …"), e il tipo scelto;
 * - `kwsh30` "As long as a card exiled with ~ has flying, ~ has flying. The same is true for …";
 * - `noAc30` abilità attivate vietate; `sac30` sacrifici vietati; dadi, monete, profetizzare, pedine.
 */
import { noExile31 } from './w31-statics1-lib.ts';
import { cond18, grantOk19, type Keyword, KNOWN_KEYWORDS, parseEffects, scriptFor, X_N } from '../abilities.ts';
import type { CardScript, EquipBonus } from '../abilities.ts';
import {
  askOpt10, bag, castSpec16, cmcOf, colorsOf, evalFor29, exiledWith25, findPerm, gate9Open, hasKw, isCreature, isLand, log, nm, permSpec18, power, st11,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { c9, defineEffect, defineFirst29, defineFirstLine, defineRewrite, defineSentence29 } from './w30-reg-statics.ts';
import { any30, cap30, type G30, grp30, rules30, x30 } from './w30-statics-lib.ts';
import { drawCards } from './draw.ts';
import { hc as hc312, live as live312 } from './w31-statics2-lib.ts';
import { tokenCopy } from './tokens.ts';
import { type Cnt29, count29, desc29, type Mod29, read29 } from './w29-statics.ts';

// ---------------------------------------------------------------------------------------------
// Effetti continui con i gruppi di quest'ondata
// ---------------------------------------------------------------------------------------------

interface S30 { w: G30[]; p?: number; t?: number; n?: Cnt29; own?: string; kws?: Keyword[]; g?: string[]; lk?: Keyword[]; b?: [number | null, number | null]; bn?: Cnt29 | 'mv'; m?: Mod29; col?: string; colAdd?: boolean; c?: string; hs?: string; nhs?: string }
/** Un soggetto che group29 non sa descrivere: si legge il predicato con un soggetto normale e poi si cambia gruppo. */
const ODD = /(?: attacking (?:you|your opponents|enchanted player)\b|that's attacking (?:you|one of your opponents)|but don't own| you own\b|Face-down|with a mana ability|of the chosen quality|that share a (?:color|creature type)|with base power| named (?!~)[A-Z])/;
defineFirstLine((script: CardScript, line: string, isSpell: boolean) => {
  if (isSpell || !ODD.test(line) || /^(?:When|Whenever|At) /.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let c: string | undefined;
  const m = /^As long as ([^,]+), (.+)$/.exec(l);
  if (m) { c = cond18(m[1]); if (!c) return false; l = cap30(m[2]); }
  if (/^[^"]*: /.test(l)) return false;
  for (const v of l.matchAll(/ (?=(?:each |also )?(?:gets?|has|have|is|are|loses?|can't|can|attacks?|assigns?) )/g)) {
    if ((l.slice(0, v.index).match(/"/g)?.length ?? 0) % 2) break;
    const w = grp30(l.slice(0, v.index));
    if (!w || !w.some((g) => g.nx || g.stolen || g.own || g.atk || g.mvp || g.sh || g.base || g.manaAb || g.fd)) continue;
    const rs = read29(`Creatures you control ${l.slice(v.index! + 1).replace(/^has /, 'have ').replace(/^gets /, 'get ').replace(/^is /, 'are ')}`);
    if (!rs?.every((r) => r.w.length === 1 && r.w[0].who === 'you' && r.w[0].sp === 'creature')) continue;
    for (const r of rs) x30(script, 'st30', { ...r, w, ...(c && { c }) });
    return true;
  }
  return false;
});
function apply30(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const [w, r] of rules30<S30>(state, 'st30')) {
    if (r.c && !gate9Open(state, w.controller, r.c, w)) continue;
    const k = r.n ? evalFor29(state, w.controller, r.n, w.obj) : 1;
    for (const x of state.battlefield) {
      if (!any30(state, w, x, r.w)) continue;
      if (r.hs && !r.hs.split(/ or (?!greater\b|less\b)/).some((s) => permSpec18(x, s))) continue;
      add(x.obj.id, { power: (r.p ?? 0) * k, toughness: (r.t ?? 0) * k, keywords: r.kws ?? [], ...(r.g && { grant19: r.g }), ...(r.m && { m29: [r.m] }) });
      if (r.b && r.b[0] !== null && r.b[1] !== null) bag(x).base21 = { p: r.b[0], t: r.b[1] };
      if (r.col !== undefined) bag(x.obj).colS28 = r.colAdd ? [...new Set([...colorsOf(x.obj), ...r.col])].join('') : r.col;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Tipi e colori, anche fuori dal campo
// ---------------------------------------------------------------------------------------------

/** `t`: tipi fissi; `ch`: il tipo scelto (creatura o terra); `out`: anche magie e carte che possiedi altrove. */
interface Add30 { w?: G30[]; t?: string[]; ch?: 'type' | 'land'; set?: boolean; lose?: boolean; out?: string; col?: string; all?: boolean; lib?: boolean }
const BAS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
defineFirstLine((script, line, isSpell) => {
  if (isSpell || /["]/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const add = (r: Add30) => x30(script, 'add30', r);
  // "X are Y in addition to their other types. The same is true for …"
  if ((m = /^(.+?) (?:is|are) (.+?)( in addition to (?:its|their) other (?:creature |land |colors and )?types)?(?:\. The same is true for (.+))?$/.exec(l)) && (m[4] || /the chosen (?:creature )?(?:type|color)|chosen type|every (?:nonbasic|basic) land type/.test(m[2]))) {
    const land = /^(?:~|Enchanted land|Lands you control|Lands you control and land cards you own that aren't on the battlefield)$/.test(m[1]) && /chosen type/.test(m[2]);
    const w = m[1] === '~' ? [{ k: 'self' } as G30] : m[1].split(/ and (?=nontoken)/).map((p) => grp30(cap30(p))).reduce<G30[] | undefined>((a, b) => (a && b ? [...a, ...b] : undefined), []);
    if (!w) return false;
    let out: string | undefined;
    if (m[4]) {
      if ((m[4].match(/creature spells you control and creature cards you own that aren't on the battlefield/))) out = 'creature';
      else if (/^permanent spells you control and nonland permanent cards you own that aren't on the battlefield$/.test(m[4])) out = 'nonland permanent';
      else return false;
    }
    if (/^the chosen (?:creature )?type$/.test(m[2])) return add({ w, ch: land ? 'land' : 'type', ...(!m[3] && { set: true }), ...(land && !m[3] && m[1] !== '~' && { lose: true }), ...(out && { out }) });
    if (/^every (nonbasic|basic) land type$/.test(m[2])) { if (/^every nonbasic/.test(m[2])) return add({ w, t: ['Cave', 'Desert', 'Gate', 'Lair', 'Locus', 'Mine', 'Planet', 'Power-Plant', 'Sphere', 'Tower', 'Town', 'Urza’s'] }); return add({ w, t: BAS }); }
    const ty = desc29(m[2]);
    if (!ty || !m[3] || !out || / /.test(ty)) return false;
    return add({ w, t: [ty], out });
  }
  if (/^Lands you control and land cards you own that aren't on the battlefield are Deserts in addition to their other types$/.test(l)) return add({ w: [{ k: 'grp', who: 'you', sp: 'land' }], t: ['Desert'], out: 'land' });
  if (/^Enchanted land is a Mountain, Forest, and Plains$/.test(l)) return add({ w: [{ k: 'host' }], t: ['Mountain', 'Forest', 'Plains'], set: true, lose: true });
  if (/^Nonland permanents you control and permanent spells you control are enchantments in addition to their other types$/.test(l)) return add({ w: [{ k: 'grp', who: 'you', sp: 'nonland permanent' }], t: ['enchantment'], out: 'nonland permanent' });
  if (/^Each creature card in your graveyard has the chosen creature type in addition to its other types$/.test(l)) return add({ ch: 'type', out: 'gy:creature' });
  if (/^Lands you control and land cards in your library are basic$/.test(l)) return add({ w: [{ k: 'grp', who: 'you', sp: 'land' }], t: ['basic'], out: 'lib:land' });
  if (/^All cards that aren't on the battlefield, spells, and permanents are colorless$/.test(l)) return x30(script, 'col30', { c: '' });
  if (/^All cards that aren't on the battlefield, spells, and permanents are the chosen color in addition to their other colors$/.test(l)) return x30(script, 'col30', { ch: true });
  if (/^~ is all colors\. This ability doesn't affect its color identity$/.test(l)) return x30(script, 'st29', { w: [{ k: 'self' }], col: 'WUBRG' });
  if (/^(?:Black and\/or red permanents and spells are colorless sources of damage)$/.test(l)) return false;
  return false;
});
const ownTypes = (state: GameState, w: Permanent, r: Add30): string[] => (r.ch === 'type' ? (w.chosenType ? [w.chosenType] : []) : r.ch === 'land' ? (w.x11?.lt30 ? [String(w.x11.lt30)] : []) : r.t ?? []);
function types30(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const [w, r] of rules30<Add30>(state, 'add30')) {
    if (!r.w) continue;
    const ts = ownTypes(state, w, r);
    if (!ts.length) continue;
    for (const x of state.battlefield) if (any30(state, w, x, r.w)) add(x.obj.id, { power: 0, toughness: 0, keywords: [], m29: [r.set ? { subs: ts, ...(r.lose && { lose: true }) } : { add: ts }] });
  }
}
/** I tipi in più di una carta fuori dal campo (chiamata da `zones29`). */
export function zoneAdd30(state: GameState, p: PlayerId, o: CardObject, z: string): string | undefined {
  const out: string[] = [];
  for (const [w, r] of rules30<Add30>(state, 'add30', p)) {
    if (!r.out) continue;
    const [q, sp] = r.out.includes(':') ? r.out.split(':') : ['', r.out];
    if (q && q !== z) continue;
    if (sp === 'nonland permanent' ? !castSpec16(o, 'permanent') || castSpec16(o, 'land') : !castSpec16(o, sp)) continue;
    out.push(...ownTypes(state, w, r));
  }
  return out.length ? [...new Set(out)].join(' ') : undefined;
}
export const zonesOn30 = (state: GameState): boolean => rules30<Add30>(state, 'add30').some(([, r]) => !!r.out);
/** Colori di tutto (Mycosynth Lattice, Painter's Servant). */
function colors30(state: GameState) {
  const rs = rules30<{ c?: string; ch?: boolean; own?: boolean }>(state, 'col30');
  const s = st11(state);
  if (!rs.length && !s.col30) return;
  s.col30 = rs.length > 0 || undefined;
  const all = [...state.battlefield.map((x) => x.obj), ...state.stack.filter((i) => i.kind === 'spell').map((i) => i.source), ...state.players.flatMap((p) => [...p.hand, ...p.graveyard, ...p.exile, ...p.commandZone, ...p.library])];
  // Celestial Dawn (`own`): i permanenti non terra che controlli, le tue magie, le tue carte non terra altrove.
  const who = new Map<number, PlayerId>();
  if (rs.some(([, r]) => r.own)) { for (const x of state.battlefield) who.set(x.obj.id, x.controller); for (const i of state.stack) if (i.kind === 'spell') who.set(i.source.id, i.controller); }
  for (const o of all) {
    if (o.x11?.colZ30) { delete o.x11.colZ30; delete o.x11.colS28; }
    for (const [w, r] of rs) {
      if (r.own && ((who.get(o.id) ?? o.owner) !== w.controller || isLand(o))) continue;
      const c = r.ch ? (w.chosenColor ? [...new Set([...colorsOf(o), w.chosenColor])].join('') : undefined) : r.c;
      if (c !== undefined) { bag(o).colS28 = c; bag(o).colZ30 = true; }
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Parole chiave prese da altre carte o scelte
// ---------------------------------------------------------------------------------------------

interface Kwsh30 { w: G30[]; z: 'exw' | 'gyAll' | 'oppBf' | 'blood'; ks: string[] }
const isKw = (k: string): k is Keyword => (KNOWN_KEYWORDS as readonly string[]).includes(k);
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/The same is true for /.test(line)) return false;
  const l = line.replace(/\.$/, '').replace(/^~ has (flying) as long as (.+? has) it\. /, 'As long as $2 $1, ~ has $1. ');
  const m = /^(?:As long as|If) (.+?)(?: with flying (?:is in a graveyard|was exiled with ~'s delve ability|not named ~)| has flying), (.+?) has flying\. The same is true for (.+)$/.exec(l);
  if (!m) return false;
  const head = l.slice(0, l.indexOf(', '));
  const z: Kwsh30['z'] | undefined = /graveyard$/.test(head) ? 'gyAll' : /an opponent controls a creature with flying not named ~$/.test(head) ? 'oppBf' : /exiled with ~|delve ability/.test(head) ? 'exw' : /an exiled creature card with a blood counter on it has flying$/.test(head) ? 'blood' : undefined;
  const w = grp30(m[2]);
  if (!z || !w) return false;
  const ks = ['flying', ...m[3].split(/,? and |, /)];
  if (ks.some((k) => !isKw(k) && !['landwalk', 'protection', 'protection from any color'].includes(k))) return false;
  return x30(script, 'kwsh30', { w, z, ks });
});
function share30(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const [w, r] of rules30<Kwsh30>(state, 'kwsh30')) {
    const src = r.z === 'exw' ? [...exiledWith25(state, w), ...((w.obj.x11?.delvIds30 as number[] | undefined) ?? []).flatMap((id) => state.players.flatMap((p) => p.exile.filter((o) => o.id === id)))] : r.z === 'gyAll' ? state.players.flatMap((p) => p.graveyard.filter((o) => castSpec16(o, 'creature'))) : r.z === 'blood' ? state.players.flatMap((p) => p.exile.filter((o) => o.x11?.blood30)) : state.battlefield.filter((x) => x.controller !== w.controller && isCreature(x.obj) && x.obj.card.name !== w.obj.card.name).map((x) => x.obj);
    const kws: Keyword[] = [];
    const g: string[] = [];
    for (const k of r.ks) {
      if (isKw(k)) { if (src.some((o) => (r.z === 'oppBf' ? hasKw(o, k) : scriptFor(o.card).keywords.has(k)))) kws.push(k); continue; }
      for (const o of src) for (const t of (o.card.faces?.[0]?.oracleText ?? o.card.oracleText).replace(/\([^)]*\)/g, '').split('\n')) {
        for (const p of t.replace(/\.$/, '').split(/, /)) {
          if (k === 'landwalk' ? /^(?:Plains|Island|Swamp|Mountain|Forest|[A-Z]?[a-z]+)walk$/i.test(p) : /^protection from /i.test(p)) { const q = cap30(p.toLowerCase().startsWith('protection') ? `protection${p.slice(10)}` : p); if (grantOk19(q)) g.push(q); }
        }
      }
    }
    if (kws.length || g.length) for (const x of state.battlefield) if (any30(state, w, x, r.w)) add(x.obj.id, { power: 0, toughness: 0, keywords: kws, ...(g.length && { grant19: [...new Set(g)] }) });
  }
}

// ---------------------------------------------------------------------------------------------
// Righe divise in più righe
// ---------------------------------------------------------------------------------------------

const SUBJ = '(~|[Ee]quipped creature|[Ee]nchanted creature|[Ee]nchanted permanent)';
defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const out: string[][] = [];
  const low = (s: string) => (s === '~' ? '~' : s.charAt(0).toLowerCase() + s.slice(1));
  // "As long as C, A gets … and other creatures you control get …".
  if ((m = /^As long as ([^,"]+), (.+)$/.exec(l)) && !/"/.test(l)) for (const v of m[2].matchAll(/,? and (?=(?:other|creatures|equip|~|each|you|activated) )/g)) out.push([`As long as ${m[1]}, ${m[2].slice(0, v.index)}.`, `As long as ${m[1]}, ${m[2].slice(v.index! + v[0].length)}.`]);
  // "~ has A if you control X, B if you control Y, and C if …" / "… as long as you control …".
  if ((m = new RegExp(`^${SUBJ} (.+)$`).exec(l)) && (l.match(/ (?:if|as long as) you control an? /g)?.length ?? 0) > 1) {
    const ps = m[2].split(/, and |, /);
    let verb = '';
    const ls = ps.map((p) => { const v = /^(has|gets) /.exec(p)?.[1]; if (v) verb = v; const q = /^(?:has |gets )?(.+?) (?:if|as long as) (.+)$/.exec(p); return q ? `As long as ${q[2]}, ${low(m![1])} ${verb} ${q[1]}.` : ''; });
    if (ls.every(Boolean)) out.push(ls);
  }
  // Scion of Draco.
  if ((m = /^Each creature you control has (.+)$/.exec(l)) && / if it's /.test(l)) { const ls = m[1].split(/, and |, /).map((p) => { const q = /^([a-z ]+) if it's ([a-z]+)$/.exec(p); return q ? `${cap30(q[2])} creatures you control have ${q[1]}.` : ''; }); if (ls.every(Boolean)) out.push(ls); }
  // "… +1/+1 for each creature you control and +1/+1 for each Aura you control".
  if ((m = /^(.+?) (each get|gets?) (\+\d+\/\+\d+) for each (.+?) and (?:an additional )?(\+\d+\/\+\d+) for each (.+)$/.exec(l)) && !/[":]/.test(l)) out.push([`${m[1]} ${m[2]} ${m[3]} for each ${m[4]}.`, `${m[1]} ${m[2]} ${m[5]} for each ${m[6]}.`]);
  // "X has deathtouch during your turn. Otherwise, it has reach."
  if ((m = new RegExp(`^${SUBJ} has ([a-z ]+) during your turn\\. Otherwise, it has ([a-z ]+)$`).exec(l))) out.push([`As long as it's your turn, ${low(m[1])} has ${m[2]}.`, `As long as it's not your turn, ${low(m[1])} has ${m[3]}.`]);
  // "~ has A as long as C. Otherwise, it has B."
  if ((m = new RegExp(`^${SUBJ} has ([a-z ]+) as long as ([^.]+)\\. Otherwise, it has ([a-z ]+)$`).exec(l))) { const c = m[3].replace(/^it has/, `${low(m[1])} has`); out.push([`As long as ${c}, ${low(m[1])} has ${m[2]}.`, `As long as NOT⟨${c}⟩, ${low(m[1])} has ${m[4]}.`]); }
  // "As long as C, X gets -2/-2. It gets -5/-5 instead [as long as D]" (il testo di richiamo spiega quando).
  if ((m = /^(.+?) gets (\+\d+\/\+\d+) and has ([a-z ]+)\. ~ gets an additional (\+\d+\/\+\d+) as long as (.+)$/.exec(l))) out.push([`${m[1]} gets ${m[2]} and has ${m[3]}.`, `As long as ${m[5]}, ~ gets ${m[4]}.`]);
  // "Untap each creature you control during each other player's untap step."
  // "X can't attack …, and its activated abilities can't be activated …": due righe.
  if ((m = /^(Enchanted (?:creature|permanent)) (.+?)(?:, and its|\. Its) (activated abilities can't be activated.*)$/.exec(l))) out.push([`${m[1]} ${m[2]}.`, `${m[1]}'s ${m[3]}.`]);
  if ((m = /^(Enchanted (?:creature|permanent)) can't attack, block, or crew Vehicles$/.exec(l))) out.push([`${m[1]} can't attack or block.`, `${m[1]} can't crew Vehicles.`]);
  if ((m = /^(Enchanted creature) can't attack, block, or transform$/.exec(l))) out.push([`${m[1]} can't attack or block.`, `${m[1]} can't transform.`]);
  if ((m = /^(Enchanted (?:creature|permanent)) can't attack or block$/.exec(l))) out.push([`${m[1]} can't attack.`, `${m[1]} can't block.`]);
  if ((m = /^(Enchanted (?:creature|permanent)) (.+?) and (can't become untapped|can't have counters put on it)$/.exec(l))) out.push([`${m[1]} ${m[2]}.`, `${m[1]} ${m[3]}.`]);
  // "Equipped creature gets +2/+2, has haste, can't attack you or planeswalkers you control, and can't be sacrificed."
  if ((m = new RegExp(`^${SUBJ} (.+), and (can't be sacrificed)$`).exec(l))) out.push([...m[2].split(/, (?=(?:has|gets|can't) )/), m[3]].map((p) => `${m![1]} ${p}.`));
  // "I" e simili no; "As ~ enters or is turned face up, X" = entrando, oppure girata.
  if ((m = /^As ~ enters or is turned face up, put (.+?) on it(, where X is .+)?$/.exec(l))) out.push([`~ enters with ${m[1]} on it${m[2] ?? ''}.`, `When ~ is turned face up, put ${m[1]} on it${m[2] ?? ''}.`]);
  if ((m = /^Each land is a|^$/.exec(l))) return undefined;
  return out.length ? out : undefined;
});

// ---------------------------------------------------------------------------------------------
// Abilità attivate vietate, sacrifici vietati, STAP vietato
// ---------------------------------------------------------------------------------------------

interface NoAc30 { w?: G30[]; ep?: boolean; mana?: boolean; loy?: boolean; tapOnly?: boolean; crew?: boolean; c?: string }
defineFirstLine((script, line, isSpell) => {
  if (isSpell || /["]/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^(Enchanted (?:creature|permanent))'s activated abilities( with \{T\} in their costs)? can't be activated( unless they're mana abilities)?$/.exec(l))) return x30(script, 'noAc30', { w: [{ k: 'host' }], ...(m[3] && { mana: true }), ...(m[2] && { tapOnly: true }) });
  if (/^Enchanted (?:creature|permanent) can't crew Vehicles$/.test(l)) return x30(script, 'noAc30', { crew: true, w: [{ k: 'host' }] });
  if (/^Enchanted creature can't transform$/.test(l)) return x30(script, 'noTr30', { w: [{ k: 'host' }] });
  if ((m = /^(Non-Human Werewolves you control|.+? you control) can't transform$/.exec(l))) { const w = grp30(m[1]); return w ? x30(script, 'noTr30', { w }) : false; }
  if (/^Enchanted player can't activate abilities that aren't mana abilities or loyalty abilities$/.test(l)) return x30(script, 'noAc30', { ep: true, mana: true, loy: true });
  if (/^During combat, players can't cast spells or activate abilities that aren't mana abilities$/.test(l)) { x30(script, 'cant30', { who: 'any', when: 'combat' }); return x30(script, 'noAc30', { w: [{ k: 'grp', sp: 'permanent' }], mana: true, c: 'combat' }); }
  if ((m = /^Activated abilities of the chosen permanent can't be activated$/.exec(l))) return x30(script, 'noAc30', { c: 'chosen' });
  if ((m = /^(.+?) can't become untapped$/.exec(l))) { const w = grp30(m[1]); return w ? x30(script, 'noUn30', { w }) : false; }
  if ((m = /^(Creatures with flying) can't attack or block, and their activated abilities with \{T\} in their costs can't be activated$/.exec(l))) { const w = grp30(m[1])!; x30(script, 'st29', { w, g: ["~ can't attack", "~ can't block"] }); return x30(script, 'noAc30', { w, tapOnly: true }); }
  // Sacrifici.
  if (/^Spells and abilities your opponents control can't cause you to sacrifice permanents$/.test(l)) return x30(script, 'sac30', { opp: true });
  if (/^Spells and abilities your opponents control can't cause you to discard cards or sacrifice permanents$/.test(l)) return x30(script, 'sac30', { opp: true, disc: true });
  if ((m = /^You can't sacrifice (.+)$/.exec(l))) { const w = grp30(`${cap30(m[1])} you control`); return w ? x30(script, 'sac30', { w }) : false; }
  if ((m = /^(~|Equipped creature|Enchanted creature) can't be sacrificed$/.exec(l))) return x30(script, 'sac30', { w: [{ k: m[1] === '~' ? 'self' : 'host' }] });
  if ((m = /^Players can't pay life(?: or sacrifice (creatures|nonland permanents))? to cast spells or (?:to )?activate abilities( that aren't mana abilities)?$/.exec(l))) return x30(script, 'pay30', { life: true, ...(m[1] && { sp: m[1] === 'creatures' ? 'creature' : 'nonland permanent' }) });
  // La regola della leggenda qui non c'è: chi la sospende non cambia niente.
  if (/"legend rule" doesn't apply/.test(line)) return true;
  return false;
});
defineFirstLine((script, line, isSpell) => !isSpell && (/^(?:The|If there are exactly two permanents named ~ on the battlefield, the) "legend rule" doesn't apply to (?:.+)\.?$/.test(line) || /^~ isn't legendary if it's a token\.?$/.test(line)) && !!script);
/** Le abilità attivate di questo permanente sono vietate? */
export function noAct30(state: GameState, x: Permanent, p: PlayerId, mana: boolean, ab?: { tap?: boolean; loyalty?: number; crew?: number }): boolean {
  return rules30<NoAc30>(state, 'noAc30').some(([w, r]) => {
    if (r.crew) return false;
    if (mana && r.mana) return false;
    if (r.loy && ab?.loyalty !== undefined) return false;
    if (r.tapOnly && !ab?.tap && !mana) return false;
    if (r.c === 'combat' && state.step !== 'attack' && state.step !== 'block') return false;
    if (r.c === 'chosen') return w.x11?.cr30 === x.obj.id;
    return r.ep ? w.enchantedPlayer === p : any30(state, w, x, r.w!);
  });
}
export const noCrew30 = (state: GameState, x: Permanent): boolean => rules30<NoAc30>(state, 'noAc30').some(([w, r]) => !!r.crew && any30(state, w, x, r.w!));
export const noTransform30 = (state: GameState, x: Permanent): boolean => rules30<{ w: G30[] }>(state, 'noTr30').some(([w, r]) => any30(state, w, x, r.w));
/** Non si può sacrificare? `by` = chi controlla la magia o abilità che si sta risolvendo. */
export function noSac30(state: GameState, x: Permanent, by: PlayerId | undefined): boolean {
  for (const [w, h] of live312(state, 'noSac')) if ((h.noSac as (h: object, x: Permanent) => boolean)(hc312(state, w), x)) return true;
  if (noExile31(state, x)) return true;
  return rules30<{ opp?: boolean; w?: G30[] }>(state, 'sac30').some(([w, r]) => (r.w ? any30(state, w, x, r.w) : by !== undefined && x.controller === w.controller && by !== w.controller));
}
export const noDisc30 = (state: GameState, p: PlayerId, by: PlayerId | undefined): boolean => by !== undefined && by !== p && rules30<{ disc?: boolean }>(state, 'sac30', p).some(([, r]) => !!r.disc);
export const noPayLife30 = (state: GameState): boolean => rules30(state, 'pay30').length > 0;
export const noSacCost30 = (state: GameState, x: Permanent): boolean => rules30<{ sp?: string }>(state, 'pay30').some(([, r]) => !!r.sp && r.sp.split(' ').every((s) => permSpec18(x, s))) || noSac30(state, x, undefined);
/** Chi non può STAPparsi torna TAPpato. */
function stayTapped30(state: GameState) {
  const rs = rules30<{ w: G30[] }>(state, 'noUn30');
  for (const x of state.battlefield) {
    const on = rs.some(([w, r]) => any30(state, w, x, r.w));
    if (!on) { if (x.x11?.tap30) delete x.x11.tap30; continue; }
    if (x.tapped) bag(x).tap30 = true; else if (x.x11?.tap30) x.tapped = true;
  }
}

// ---------------------------------------------------------------------------------------------
// Altre regole statiche
// ---------------------------------------------------------------------------------------------

defineFirstLine((script, line, isSpell) => {
  if (isSpell) return false;
  const l = line.replace(/\.$/, '').replace(/^[A-Z][\w' ]+ — (?=If you would roll)/, '');
  let m: RegExpExecArray | null;
  const w9 = () => (script.statics.w9 ??= {});
  if ((m = /^Untap each (.+?) you control during each other player's untap step$/.exec(l)) && !w9().untapOthers) { const sp = m[1] === 'creature with a +1/+1 counter on it' ? 'creature with a +1/+1 counter on it' : desc29(m[1]); if (!sp) return false; w9().untapOthers = `spec:${sp}`; return true; }
  if (/^If you would roll one or more dice, instead roll that many dice plus one and ignore the lowest roll$/.test(l)) return x30(script, 'adv30', {});
  if (/^If you would flip a coin, instead flip two coins and ignore one$/.test(l)) return x30(script, 'thumb30', {});
  if (/^If you would scry a number of cards, scry that many cards plus one instead$/.test(l)) return x30(script, 'scry30', { plus: 1, k: 'scry' });
  if (/^If you would scry a number of cards, draw that many cards instead$/.test(l)) return x30(script, 'scry30', { draw: true, k: 'scry' });
  if (/^You may look at an additional two cards each time you surveil$/.test(l)) return x30(script, 'scry30', { plus: 2, k: 'surveil' });
  if (/^If a creature you control would explore, instead it explores, then it explores again$/.test(l)) return x30(script, 'expl30', { again: true });
  if (/^If a creature you control would explore, instead you scry 1, then that creature explores$/.test(l)) return x30(script, 'expl30', { scry: true });
  if (/^If you would proliferate, proliferate twice instead$/.test(l)) return x30(script, 'prol30', {});
  if (/^Auras attached to permanents you control have umbra armor$/.test(l)) return x30(script, 'umb30', {});
  if (/^Lethal damage dealt to creatures you control is determined by their power rather than their toughness$/.test(l)) return x30(script, 'leth30', {});
  if (/^If you would copy a spell one or more times, instead copy it that many times plus an additional time\. You may choose new targets for the additional copy$/.test(l)) return x30(script, 'copy30', {});
  if ((m = /^Hexproof from (.+)$/.exec(l))) {
    const t = m[1];
    if (/^each color$/.test(t)) { (script.x11 ??= {}).hexFrom23 = 'W|U|B|R|G'; return true; }
    if (/^activated and triggered abilities$/.test(t)) return x30(script, 'tgt30', { w: [{ k: 'self' }], opp: true, ab: '' });
    const ps = t.split(/,? and (?:from )?|, (?:from )?/);
    const T: Record<string, string> = { artifacts: 'Artifact', creatures: 'Creature', enchantments: 'Enchantment', instants: 'Instant', sorceries: 'Sorcery', planeswalkers: 'Planeswalker', white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
    if (ps.length > 1 && ps.every((p) => T[p])) { (script.x11 ??= {}).hexFrom23 = ps.map((p) => T[p]).join('|'); return true; }
    return false;
  }
  if (/^Each other creature you control has hexproof from each of its colors$/.test(l)) return x30(script, 'hexOwn30', { w: [{ k: 'grp', other: true, who: 'you', sp: 'creature' }] });
  if ((m = /^(Other [A-Z][a-z]+ creatures|Each Equipment|Sagas) you control (?:have|has) (riot|unleash|living weapon|read ahead)$/.exec(l))) { const w = grp30(`${m[1].replace(/^Each Equipment$/, 'Equipment')} you control`); return w ? x30(script, 'entKw30', { w, k: m[2] }) : false; }
  if (/^Counters remain on ~ as it moves to any zone other than a player's hand or library$/.test(l)) return x30(script, 'keepCt30', {});
  if ((m = /^Each other Vehicle and creature you control enters with an additional \+1\/\+1 counter on it if its mana value is 4 or less\. Otherwise, it enters with three additional \+1\/\+1 counters on it$/.exec(l))) return x30(script, 'entCt30', { w: [{ k: 'grp', other: true, who: 'you', sp: 'Vehicle or creature' }], le: 4, a: 1, b: 3 });
  if ((m = /^Face-down creatures you control enter with a flying counter on them$/.exec(l))) return x30(script, 'entCt30', { w: [{ k: 'grp', who: 'you', sp: 'creature', fd: true }], kw: 'flying' });
  if ((m = /^As long as ~ is in your graveyard, each (.+?) you control enters with an additional \+1\/\+1 counter on it$/.exec(l))) { const w = grp30(`${cap30(m[1])}s you control`); return w ? x30(script, 'gyCt30', { w }) : false; }
  if ((m = /^~ enters with a number of loyalty counters on ~ equal to (.+)$/.exec(l))) { const c = count29(m[1]); return c ? x30(script, 'ewc29', { k: 'loyalty', n: 1, cnt: c }) : false; }
  if ((m = /^~ enters with your choice of an? \+1\/\+1, ([a-z ]+), or ([a-z ]+) counter on it$/.exec(l))) return x30(script, 'entCh30', { ks: ['+1/+1', m[1], m[2]] });
  if ((m = /^~ enters with (?:(a|an|two|three|four|five|six|seven|eight|X) )\+1\/\+0 counters? on it$/.exec(l))) { const n = ({ a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 } as Record<string, number>)[m[1]]; return x30(script, 'ewc29', { k: '+1/+0', n: n ?? 'X' }); }
  if ((m = /^Enchant (creature|permanent|land) with another Aura attached to it$/.exec(l))) return false;
  return false;
});
defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^At end of combat, if ~ attacked or blocked this combat, remove a (\+1\/\+0) counter from it$/.exec(l))) return [['CLOCK30 off']];
  if ((m = /^\{X\}, \{T\}: Put up to X \+1\/\+0 counters on ~\. This ability can't cause the total number of \+1\/\+0 counters on ~ to be greater than (\w+)\. Activate only during your upkeep$/.exec(l))) return [[`{X}, {T}: CLOCK30 ${m[1]}. Activate only during your upkeep.`]];
  return undefined;
});
defineFirstLine((script, line) => {
  if (line !== 'CLOCK30 off') return false;
  script.triggers.push({ event: 'eoc21', effects: [{ kind: 'c9', id: 'clock30', n: -1 }], text: 'Alla fine del combattimento, se ha attaccato o bloccato, perde un segnalino +1/+0.', supported: true } as never);
  return true;
});
defineEffect<{ n?: number }>({
  id: 'clock30',
  resolve: ({ state, source, e }) => {
    const x = findPerm(state, source.id);
    if (!x) return true;
    const cur = x.named?.['+1/+0'] ?? 0;
    if (e.n === -1 && !(x.x11?.attP30 === state.turn || x.x11?.blkT30 === state.turn)) return true;
    if (cur > 0) x.named = { ...x.named, '+1/+0': cur - 1 };
    return true;
  },
});
defineSentence29((t) => { const m = /^CLOCK30 (\w+)$/.exec(t); return m ? [c9('clockUp30', { n: X_N, m: ({ four: 4, seven: 7 } as Record<string, number>)[m[1]] ?? Number(m[1]) })] : undefined; });
defineEffect<{ n?: number; m?: number }>({
  id: 'clockUp30',
  resolve: ({ state, source, e }) => { const x = findPerm(state, source.id); if (x) { const cur = x.named?.['+1/+0'] ?? 0; x.named = { ...(x.named ?? {}), '+1/+0': Math.max(cur, Math.min(e.m ?? 0, cur + Math.max(0, e.n ?? 0))) }; } return true; },
});
export const rollAdv30 = (state: GameState, p: PlayerId): number => rules30(state, 'adv30', p).length;
export const thumb30 = (state: GameState, p: PlayerId): boolean => rules30(state, 'thumb30', p).length > 0;
/** Quante carte si guardano davvero; 0 = già fatto (si è pescato). */
export function scryN30(state: GameState, p: PlayerId, n: number, surveil: boolean): number {
  for (const [, r] of rules30<{ plus?: number; draw?: boolean; k: string }>(state, 'scry30', p)) {
    if (n <= 0 || (r.k === 'surveil') !== surveil) continue;
    if (r.draw) { drawCards(state, p, n); return 0; }
    n += r.plus ?? 0;
  }
  return n;
}
export const explore30 = (state: GameState, p: PlayerId): { again: number; scry: number } => { const rs = rules30<{ again?: boolean; scry?: boolean }>(state, 'expl30', p).map(([, r]) => r); return { again: rs.filter((r) => r.again).length, scry: rs.filter((r) => r.scry).length }; };
export const prolif30 = (state: GameState, p: PlayerId): number => rules30(state, 'prol30', p).length;
export const umbraAll30 = (state: GameState, p: PlayerId): boolean => rules30(state, 'umb30', p).length > 0;
export const lethal30 = (state: GameState, x: Permanent): number | undefined => (rules30(state, 'leth30', x.controller).length ? Math.max(0, power(x)) : undefined);
export const copyPlus30 = (state: GameState, p: PlayerId): number => rules30(state, 'copy30', p).length;
export const hexOwn30 = (state: GameState, x: Permanent, src: CardObject | undefined): boolean => !!src && rules30<{ w: G30[] }>(state, 'hexOwn30').some(([w, r]) => any30(state, w, x, r.w) && colorsOf(src).some((c) => colorsOf(x.obj).includes(c)));
export const entKw30 = (state: GameState, x: Permanent, k: string): boolean => rules30<{ w: G30[]; k: string }>(state, 'entKw30').some(([w, r]) => r.k === k && w !== x && any30(state, w, x, r.w));
/** Mentre entra: segnalini in più. */
export function entering30(state: GameState, x: Permanent, plus: (n: number) => void) {
  for (const [w, r] of rules30<{ w: G30[]; le?: number; a?: number; b?: number; kw?: string }>(state, 'entCt30')) {
    if (w === x || !any30(state, w, x, r.w)) continue;
    if (r.kw) { x.named = { ...(x.named ?? {}), [r.kw]: (x.named?.[r.kw] ?? 0) + 1 }; x.permKw = [...(x.permKw ?? []), r.kw as Keyword]; } else plus(cmcOf(x.obj) <= r.le! ? r.a! : r.b!);
  }
  for (const o of state.players[x.controller].graveyard) { const s = scriptFor(o.card).x11?.gyCt30; if (s) for (const r of JSON.parse(String(s)) as { w: G30[] }[]) if (any30(state, { ...x, obj: o }, x, r.w)) plus(1); }
  const kc = x.obj.x11?.kept30 as { c?: number; n?: Record<string, number>; s?: number } | undefined;
  if (kc) { delete x.obj.x11!.kept30; if (kc.c) x.counters = (x.counters ?? 0) + kc.c; if (kc.n) x.named = { ...(x.named ?? {}), ...kc.n }; if (kc.s) x.stun = kc.s; }
}
export function leaving30(state: GameState, x: Permanent, to: string) { if (to !== 'hand' && !x.obj.token && rules30(state, 'keepCt30').some(([w]) => w === x)) bag(x.obj).kept30 = { c: x.counters, n: x.named, s: x.stun }; }
/** Dopo essere entrato: la scelta di un segnalino. */
export function entered30(state: GameState, x: Permanent) {
  if (x.obj.token || x.obj.faceDown) return;
  const s = scriptFor(x.obj.card).x11?.entCh30;
  if (s) for (const r of JSON.parse(String(s)) as { ks: string[] }[]) askOpt10(state, x.controller, x.obj, { why: 'entCh30', options: r.ks.map((k) => `Segnalino ${k}`), min: 1, max: 1, ai: [0] }, 'con quale segnalino entra?');
}
defineEffect({
  id: 'entCh30',
  resolve: () => true,
  pick: ({ state, choice, picks, src }) => {
    const x = src && findPerm(state, src.id);
    const k = choice.options[picks[0] ?? 0]?.replace(/^Segnalino /, '');
    if (!x || !k) return true;
    if (k === '+1/+1') x.counters = (x.counters ?? 0) + 1;
    else { x.named = { ...(x.named ?? {}), [k]: (x.named?.[k] ?? 0) + 1 }; if (isKw(k)) x.permKw = [...(x.permKw ?? []), k]; }
    log(state, `${nm(state, x.obj)} entra con un segnalino ${k}.`, x.controller);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Pedine
// ---------------------------------------------------------------------------------------------

interface TokR30 { of: 'host' | 'choose' | 'clue'; first?: 'turn' | 'mine'; kinds?: boolean }
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/create one or more tokens/.test(line)) return false;
  const l = line.replace(/\.$/, '').replace(/^As long as ~ is attached to a creature, the first/, 'The first');
  if (/^The first time you would create one or more tokens each turn, you may instead create that many tokens that are copies of (?:enchanted permanent|equipped creature)$/.test(l)) return x30(script, 'tokR30', { of: 'host', first: 'turn' });
  if (/^The first time you would create one or more tokens during each of your turns, you may instead choose a creature other than ~ and create that many tokens that are copies of that creature$/.test(l)) return x30(script, 'tokR30', { of: 'choose', first: 'mine' });
  return false;
});
let TBUSY = false;
/** Sostituisce la creazione di `k` pedine: `undefined` = niente sostituzione. L'IA e l'umano prendono la copia se vale di più. */
export function tokens30(state: GameState, p: PlayerId, k: number, value: number): Permanent[] | undefined {
  if (TBUSY || k <= 0) return undefined;
  for (const [w, r] of rules30<TokR30>(state, 'tokR30', p)) {
    if (r.first === 'mine' && state.active !== p) continue;
    if (w.x11?.tokR30 === state.turn) continue;
    bag(w).tokR30 = state.turn;
    const of = r.of === 'host' ? (w.attachedTo !== undefined ? findPerm(state, w.attachedTo) : undefined) : [...state.battlefield].filter((x) => x !== w && isCreature(x.obj)).sort((a, b) => cmcOf(b.obj) - cmcOf(a.obj) || power(b) - power(a))[0];
    if (!of || cmcOf(of.obj) + (isCreature(of.obj) ? power(of) : 0) < value) continue;
    TBUSY = true;
    try {
      const mark = state.nextId;
      log(state, `${nm(state, w.obj)}: ${k === 1 ? 'la pedina è una copia' : `le ${k} pedine sono copie`} di ${nm(state, of.obj)}.`, p);
      for (let i = 0; i < k; i++) tokenCopy(state, p, of.obj);
      return state.battlefield.filter((x) => x.obj.id >= mark);
    } finally { TBUSY = false; }
  }
  return undefined;
}

/** Tutto quello che si ricalcola a ogni aggiornamento del campo. */
export function more30(state: GameState, add: (id: number, b: EquipBonus) => void) {
  apply30(state, add);
  types30(state, add);
  share30(state, add);
  stayTapped30(state);
  for (const x of state.battlefield) { const n = x.named?.['+1/+0'] ?? 0; if (n) add(x.obj.id, { power: n, toughness: 0, keywords: [] }); }
}
export { colors30 };

/** "Search your library for a basic Forest card and a basic Plains card": due ricerche. */
defineFirst29((t) => {
  const m = /^[Ss]earch your library for an? ([^,]+?) card and an? ([^,]+?) card, reveal (?:those cards|them), put them into your hand, then shuffle$/.exec(t);
  if (!m) return undefined;
  const es = [m[1], m[2]].map((x) => parseEffects(`Search your library for a ${x} card, reveal it, put it into your hand, then shuffle.`));
  return es.every(Boolean) ? es.flatMap((x) => x!) : undefined;
});
