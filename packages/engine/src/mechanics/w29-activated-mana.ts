/**
 * Ondata 29: mana con condizioni. "Spend this mana only to …" (codice `s29:` in `spendOnly`), "If that mana is
 * spent on …" (`rider29`) e mana contato dal gioco (`dyn29`). Il mana già in riserva porta un'etichetta
 * (`tags29`) con le stesse regole, finché dura la fase in cui è stato prodotto.
 */
import { wave31 } from './registry.ts';
import { cnt19, parseEffects, scriptFor, spec16Ok } from '../abilities.ts';
import type { Effect, Keyword, ManaAbility, ManaSymbol } from '../abilities.ts';
import { registerMemory } from '../memory.ts';
import type { PaymentPlan } from '../mana.ts';
import { abilityProduces, manaAbilitiesOf } from '../mana.ts';
import {
  x11Perms, addTemp, alivePlayers, altCast, askOpt10, bag, bestColor11, castSpec16, cmcOf, colorsOf, evalCountOf29, exiledWith25, findPerm, hasSubtype, isLand, isType, log, nm, pushStack, st11, typeLine,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { NUM, X_N, num } from '../text.ts';
import type { Next29 } from './w29-activated-fx.ts';
import { subLine29 } from './w29-activated.ts';
import { ACT31 } from './registry.ts';
import { HOOKS29, c9, defineEffect, defineFirstLine, defineLine, definePre29, defineSentence29 } from './w29-reg-activated.ts';

/** Una cosa per cui il mana si può spendere. */
interface Alt { k: 'cast' | 'ab' | 'kind'; sp?: string; from?: 'gy' | 'exile' | 'nothand'; w?: string; mv?: number; mvMax31?: number; kind?: string }
interface Rule { a?: Alt[]; not?: Alt[] }

const SPELL_WORDS: [RegExp, string][] = [
  [/^kicked$/, 'kicked'], [/^face-down(?: creature)?$/, 'facedown'],
];
function readCast(t0: string): Alt | undefined {
  let t = t0.trim().replace(/^an? /, '');
  const a: Alt = { k: 'cast' };
  let m: RegExpExecArray | null;
  if (/^your commander$/.test(t)) return { ...a, sp: 'commander' };
  if ((m = / from (your graveyard|a graveyard|exile)$/.exec(t))) { a.from = m[1] === 'exile' ? 'exile' : 'gy'; t = t.slice(0, m.index); }
  if (wave31() && / from anywhere other than your hand$/.test(t)) { a.from = 'nothand'; t = t.replace(/ from anywhere other than your hand$/, ''); }
  if ((m = / with mana value (\d+) or greater$/.exec(t))) { a.mv = Number(m[1]); t = t.slice(0, m.index); }
  if ((m = / with \{X\} in (?:its|their) mana costs?$/.exec(t))) { a.w = 'x'; t = t.slice(0, m.index); }
  if ((m = / without \{X\} in its mana cost$/.exec(t))) { a.w = 'nox'; t = t.slice(0, m.index); }
  if ((m = / (?:with|that has) (flashback|devoid|freerunning)$/.exec(t))) { a.w = `kw:${m[1]}`; t = t.slice(0, m.index); }
  if ((m = / that's one or more colors$/.exec(t))) { a.sp = 'white or blue or black or red or green'; t = t.slice(0, m.index); }
  if ((m = / you don't own$/.exec(t))) { a.w = 'notown'; t = t.slice(0, m.index); }
  if ((m = / of the chosen type$/.exec(t))) { a.w = 'chtype'; t = t.slice(0, m.index); }
  if ((m = / of that color$/.exec(t))) { a.w = 'chcolor'; t = t.slice(0, m.index); }
  t = t.replace(/ ?spells?$/, '');
  for (const [re, w] of SPELL_WORDS) if (re.test(t)) return a.w || a.sp ? undefined : { ...a, w };
  if (!t || t === 'spell') return a;
  const sp = t.replace(/, and\/or | and\/or |, or |, and /g, ' or ').replace(/ and /g, ' or ').replace(/, /g, ' or ').replace(/^Omen$/, 'Omen');
  if (!spec16Ok(sp) || a.sp) return undefined;
  return { ...a, sp };
}
/** "to cast a Dragon spell or activate abilities of Dragons" → la regola. */
export function readSpend(s0: string): Rule | undefined {
  const s = s0.replace(/^to /, '');
  if (/^on costs that contain \{X\}$/.test(s0)) return { a: [{ k: 'cast', w: 'x' }, { k: 'ab', sp: 'X' }] };
  const out: Alt[] = [];
  // Si divide dove comincia un'altra azione, o un'altra descrizione di magia.
  const parts = s.split(/,? or (?:to )?(?=(?:cast|activate|pay|turn|unlock|foretell)\b)|, (?=(?:activate|pay|unlock|turn)\b)/);
  let m: RegExpExecArray | null;
  for (const p of parts) {
    if ((m = /^cast (.+)$/.exec(p))) for (const q of m[1].split(/ or (?=an? |spells\b)/)) { const a = readCast(q); if (!a) return undefined; out.push(a); }
    else if (/^activate (?:an ability|abilities)$/.test(p)) out.push({ k: 'ab' });
    else if ((m = /^activate (?:an ability|abilities) of (?:an? )?(.+?)(?: sources?)?$/.exec(p))) {
      const sp = m[1].replace(/^([A-Z][a-z]+)s$/, '$1').replace(/\b(artifact|creature|land|permanent|enchantment)s$/, '$1');
      if (!spec16Ok(sp)) return undefined;
      out.push({ k: 'ab', sp });
    } else if (/^activate an equip ability$/.test(p)) out.push({ k: 'ab', w: 'equip' });
    else if (/^activate power-up abilities$/.test(p)) out.push({ k: 'ab', w: 'powerup' });
    else if (/^turn (?:permanents?|creatures?|a (?:permanent|creature|manifested creature)) face up$/.test(p) || /^pay a mana cost to turn a manifested creature face up$/.test(p)) out.push({ k: 'kind', kind: 'faceUp' });
    else if (/^pay a morph cost$/.test(p)) out.push({ k: 'kind', kind: 'faceUp' });
    else if (/^pay a cost that contains \{C\}$/.test(p)) out.push({ k: 'cast', w: 'needC' });
    else if (/^unlock a door$/.test(p)) out.push({ k: 'kind', kind: 'unlock' });
    else if (/^foretell a card from your hand$/.test(p)) out.push({ k: 'kind', kind: 'foretell' });
    else if (/^pay a disturb cost$/.test(p)) out.push({ k: 'cast', w: 'disturb' });
    else return undefined;
  }
  // Magie a faccia in giù: si lanciano pagando {3}.
  if (out.some((a) => a.w === 'facedown')) out.push({ k: 'kind', kind: 'morph' });
  return out.length ? { a: out } : undefined;
}

function altOk(state: GameState, a: Alt, obj: CardObject | undefined, abil: CardObject | undefined, kind: string | undefined, src: Permanent | undefined): boolean {
  if (a.k === 'kind') return kind === a.kind;
  if (a.k === 'ab') {
    if (obj || !abil) return false;
    if (a.w === 'equip') return hasSubtype(abil, 'Equipment');
    if (a.w === 'powerup') return scriptFor(abil.card).activated.some((x) => x.powerUp17);
    if (a.w === 'chtype') return !!src?.chosenType && hasSubtype(abil, src.chosenType);
    if (a.sp === 'X') return scriptFor(abil.card).activated.some((x) => x.x11);
    return !a.sp || castSpec16(abil, a.sp);
  }
  if (!obj) return false;
  if (a.sp && !castSpec16(obj, a.sp)) return false;
  const owner = state.players[obj.owner];
  const cost = obj.card.faces?.[0]?.manaCost ?? obj.card.manaCost ?? '';
  if (a.from === 'gy' && !state.players.some((p) => p.graveyard.includes(obj))) return false;
  if (a.from === 'exile' && !state.players.some((p) => p.exile.includes(obj))) return false;
  if (a.from === 'nothand' && owner.hand.includes(obj)) return false;
  if (a.mv !== undefined && cmcOf(obj) < a.mv) return false;
  if (a.w?.startsWith('id:')) return obj.id === Number(a.w.slice(3));
  if (a.mvMax31 !== undefined && cmcOf(obj) > a.mvMax31) return false;
  switch (a.w) {
    case undefined: return true;
    case 'x': return /\{X\}/.test(cost);
    case 'nox': return !/\{X\}/.test(cost);
    case 'noab': return !(obj.card.faces?.[0]?.oracleText ?? obj.card.oracleText).trim();
    case 'col3': return colorsOf(obj).length === 3;
    case 'needC': return /\{C\}/.test(cost);
    case 'notown': return !state.players.some((p) => p.id === src?.controller && p.id === obj.owner);
    case 'chtype': return !!src?.chosenType && hasSubtype(obj, src.chosenType);
    case 'chcolor': return !!src?.chosenColor && colorsOf(obj).includes(src.chosenColor);
    // Il kicker si sceglie lanciando: basta che la magia ce l'abbia.
    case 'kicked': return !!scriptFor(obj.card).kicker;
    case 'facedown': return !!obj.faceDown;
    case 'disturb': return altCast(state, obj) === 'disturb';
    default: return a.w.startsWith('kw:') ? new RegExp(`(?:^|\\n)${a.w.slice(3)}\\b`, 'i').test(obj.card.faces?.[0]?.oracleText ?? obj.card.oracleText) : false;
  }
}
const ruleOk = (state: GameState, r: Rule, obj: CardObject | undefined, abil: CardObject | undefined, kind: string | undefined, src: Permanent | undefined) =>
  (r.a ? r.a.some((a) => altOk(state, a, obj, abil, kind, src)) : true) && !(r.not ?? []).some((a) => altOk(state, a, obj, abil, kind, src));
HOOKS29.spend = (state, code, obj, abil, src, kind) => ruleOk(state, JSON.parse(code) as Rule, obj, abil, kind, src);

// ---------------------------------------------------------------------------------------------
// La riserva con le etichette
// ---------------------------------------------------------------------------------------------

interface Tag { c: string; src: number; uid: number; subs: string[]; rule?: string; rider?: string; at: string }
const at = (state: GameState) => `${state.turn}:${state.step}:${state.active}`;
function tags(state: GameState, player: PlayerId, pool: string[]): Tag[] {
  const p = state.players[player];
  const all = (p.x11?.tags29 ?? []) as Tag[];
  if (!all.length) return all;
  const left: Record<string, number> = {};
  for (const c of pool) left[c] = (left[c] ?? 0) + 1;
  const out = all.filter((t) => (t.at === at(state) || t.at === `T${state.turn}`) && (left[t.c] ?? 0) > 0 && !!(left[t.c]--, 1));
  bag(p).tags29 = out;
  return out;
}
HOOKS29.locked = (state, player, pool, obj, abil, kind) => {
  const bad: Record<string, number> = {};
  for (const t of tags(state, player, pool)) if (t.rule && !ruleOk(state, JSON.parse(t.rule) as Rule, obj, abil, kind, findPerm(state, t.src))) bad[t.c] = (bad[t.c] ?? 0) + 1;
  return pool.flatMap((c, i) => ((bad[c] ?? 0) > 0 ? (bad[c]--, [i]) : []));
};
let UID = 0;
registerMemory('manaUid29', () => UID, (v) => { UID = Number(v ?? 0); });
/** Ondata 31: mana aggiunto da un effetto, con quello che succede quando lo si spende (`rider`) e per cosa si può spendere (`rule`). */
export function tagMana31(state: GameState, player: PlayerId, src: CardObject, made: ManaSymbol[], x: { rider?: object[]; rule?: object }) {
  const p = state.players[player];
  tags(state, player, p.manaPool);
  p.manaPool.push(...made);
  UID++;
  ((bag(p).tags29 ??= []) as Tag[]).push(...made.map((c) => ({ c, src: src.id, uid: UID, subs: [], ...(x.rider && { rider: JSON.stringify(x.rider) }), ...(x.rule && { rule: JSON.stringify(x.rule) }), at: at(state) }) as Tag));
  log(state, `${p.name} aggiunge ${made.map((c) => `{${c}}`).join('')}.`, player);
}
/** Mana aggiunto alla riserva TAPpando a mano una fonte: si ricorda da dove viene. */
export function tagPool29(state: GameState, player: PlayerId, perm: Permanent, a: ManaAbility, made: ManaSymbol[]) {
  const subs = (typeLine(perm.obj).split(' — ')[1] ?? '').split(' ').filter(Boolean);
  if (x11Perms(state, 'coin312').length && isType(perm.obj, 'Artifact')) subs.push('#Artifact');
  if (!a.rider29 && !subs.includes('Treasure') && !subs.includes('#Artifact')) return;
  const p = state.players[player];
  tags(state, player, p.manaPool);
  UID++;
  ((bag(p).tags29 ??= []) as Tag[]).push(...made.map((c) => ({ c, src: perm.obj.id, uid: UID, subs, ...(a.rider29 && { rider: a.rider29 }), at: at(state) })));
}
export interface Paid29 { subs: string[]; riders: { rider: string; src: CardObject | undefined; srcId: number }[]; tags: Tag[] }
let CUR: { plan: PaymentPlan; tags: Tag[] } | undefined;
/** Con che mana si sta pagando `plan`. */
export function paidWith29(state: GameState, player: PlayerId, plan: PaymentPlan, obj?: CardObject, abil?: CardObject): Paid29 {
  const pool = state.players[player].manaPool;
  const all = [...tags(state, player, pool)].sort((a, b) => Number(!!b.rule) - Number(!!a.rule) || Number(!!b.rider) - Number(!!a.rider));
  const used: Tag[] = [];
  for (const i of plan.pool) {
    const t = all.find((x) => x.c === pool[i] && !used.includes(x) && (!x.rule || ruleOk(state, JSON.parse(x.rule) as Rule, obj, abil, undefined, findPerm(state, x.src))));
    if (t) used.push(t);
  }
  CUR = { plan, tags: used };
  const riders: Paid29['riders'] = [];
  const seen = new Set<number>();
  for (const t of used) if (t.rider && !seen.has(t.uid)) { seen.add(t.uid); riders.push({ rider: t.rider, src: findPerm(state, t.src)?.obj, srcId: t.src }); }
  const subs = used.flatMap((t) => t.subs);
  for (const x of plan.tap) {
    subs.push(...(typeLine(x.obj).split(' — ')[1] ?? '').split(' ').filter(Boolean));
    for (const a of manaAbilitiesOf(state, x)) if (a.rider29) riders.push({ rider: a.rider29, src: x.obj, srcId: x.obj.id });
  }
  return { subs, riders, tags: used };
}
/** Toglie le etichette del mana speso (chiamata da `pay`). */
export function spendPool29(state: GameState, player: PlayerId, plan: PaymentPlan) {
  const p = state.players[player];
  const all = p.x11?.tags29 as Tag[] | undefined;
  if (!all?.length || !plan.pool.length) return;
  let used = CUR?.plan === plan ? CUR.tags : undefined;
  if (!used) {
    used = [];
    for (const i of plan.pool) { const free = p.manaPool.filter((c, j) => c === p.manaPool[i] && !plan.pool.includes(j)).length; const same = all.filter((t) => t.c === p.manaPool[i] && !used!.includes(t)); if (same.length > free) used.push(same.find((t) => !t.rule) ?? same[0]); }
  }
  bag(p).tags29 = all.filter((t) => !used!.includes(t));
  CUR = undefined;
}
/** Da che fonti viene il mana speso per attivare un'abilità ("If mana from a Treasure was spent …"). */
export function notePaid29(state: GameState, player: PlayerId, perm: Permanent, plan: PaymentPlan) {
  bag(perm.obj).paid31 = plan.spent ?? plan.tap.length + plan.pool.length;
  const pw31 = paidWith29(state, player, plan, undefined, perm.obj);
  bag(perm.obj).paid29 = { t: state.turn, subs: pw31.subs };
  if (pw31.riders.length) ACT31.paidAb?.(state, player, perm, pw31.riders);
}

// ---------------------------------------------------------------------------------------------
// "If that mana is spent on …"
// ---------------------------------------------------------------------------------------------

interface Rider { on: Alt[]; fx: { k: 'kw'; kws: string[]; eot?: boolean; next?: boolean } | { k: 'ctr'; n: number; cmd?: boolean } | { k: 'unc' } | { k: 'eff'; e: Effect[] } }
export function riderUncounter29(state: GameState, player: PlayerId, obj: CardObject, paid: Paid29): boolean {
  void player;
  return paid.riders.some((r) => { const d = JSON.parse(r.rider) as Rider[]; return d.some((x) => x.fx.k === 'unc' && x.on.some((a) => altOk(state, a, obj, undefined, undefined, findPerm(state, r.srcId)))); });
}
export function riders29(state: GameState, player: PlayerId, obj: CardObject, paid: Paid29) {
  if (obj.x11?.ent29) delete obj.x11.ent29;
  // "When you next cast …" (next29): vale una volta sola.
  const nx = (st11(state).next29 ?? []) as Next29[];
  if (nx.length) {
    st11(state).next29 = nx.filter((d) => {
      if (d.t !== state.turn) return false;
      if (d.p !== player || (d.sp && !castSpec16(obj, d.sp)) || (d.x && !/\{X\}/.test(obj.card.manaCost ?? ''))) return true;
      if (d.fx.k === 'ctr') { const e = (bag(obj).ent29 ??= { ctr: 0, kws: [], eot: [], next: [] }) as Ent; e.ctr += d.fx.n ?? 1; } else {
        const n = d.fx.cmd ? Object.values(state.players[player].commanderCasts).reduce((a, b) => a + b, 0) : 1;
        const effects = d.fx.k === 'copy' ? Array.from({ length: n }, () => ({ kind: 'c9', id: 'copySpellCast11' }) as Effect) : d.fx.e ?? [];
        if (effects.length) pushStack(state, { id: state.nextId++, kind: 'trigger', source: d.src, controller: player, effects, text: `${d.src.card.name}: la magia che aspettava.`, subject: obj.id, ...(obj.xPaid && { x: obj.xPaid }) });
      }
      return false;
    });
  }
  for (const r of paid.riders) for (const d of JSON.parse(r.rider) as Rider[]) {
    if (!d.on.some((a) => altOk(state, a, obj, undefined, undefined, findPerm(state, r.srcId)))) continue;
    const src = r.src ?? obj;
    const ent = () => (bag(obj).ent29 ??= { ctr: 0, kws: [], eot: [], next: [] }) as Ent;
    if (d.fx.k === 'kw') { const e = ent(); (d.fx.next ? e.next : d.fx.eot ? e.eot : e.kws).push(...d.fx.kws); log(state, `${nm(state, obj)} avrà ${d.fx.kws.join(', ')} grazie al mana di ${src.card.name}.`, player); } else if (d.fx.k === 'ctr') ent().ctr += d.fx.cmd ? state.players[player].commanderCasts[obj.id] ?? 0 : d.fx.n;
    else if (d.fx.k === 'eff') pushStack(state, { id: state.nextId++, kind: 'trigger', source: src, controller: player, effects: d.fx.e, text: `${src.card.name}: mana speso per ${obj.card.name}.`, subject: obj.id });
  }
}
interface Ent { ctr: number; kws: string[]; eot: string[]; next: string[] }
/** La magia pagata con quel mana entra: segnalini e abilità. */
export function enter29(state: GameState, perm: Permanent) {
  st11(state).ent29id = { t: state.turn, id: perm.obj.id };
  const e = perm.obj.x11?.ent29 as Ent | undefined;
  if (!e) return;
  delete perm.obj.x11!.ent29;
  if (!/\bCreature\b/.test(typeLine(perm.obj))) return;
  if (e.ctr) perm.counters = (perm.counters ?? 0) + e.ctr;
  if (e.kws.length) perm.permKw = [...(perm.permKw ?? []), ...(e.kws as Keyword[])];
  if (e.eot.length) addTemp(perm, 0, 0, e.eot as Keyword[]);
  if (e.next.length) perm.ntBonus = { power: 0, toughness: 0, keywords: e.next as Keyword[], until: perm.controller };
  void state;
}
const KW = '(haste|trample|flying|vigilance|hexproof)';
function readRider(s: string): Rider[] | undefined {
  let m = /^(?:If (?:that|this|any of that) mana is spent (?:on|to cast)|If you spend this mana to cast|When (?:that|this) mana is spent (?:on|to cast)|When you spend this mana to cast) (.+?), (.+)$/.exec(s);
  if (!m) return undefined;
  const on = readCast(m[1].replace(/^a non-Human creature/, 'a non-Human creature'));
  if (!on) return undefined;
  const t = m[2];
  if (/\. /.test(t)) return undefined;
  const one = (fx: Rider['fx']): Rider[] => [{ on: [on], fx }];
  if ((m = new RegExp(`^it gains ${KW}( until end of turn)?$`).exec(t))) return one({ k: 'kw', kws: [m[1]], ...(m[2] && { eot: true }) });
  if (/^that spell can't be countered$/.test(t)) return one({ k: 'unc' });
  if ((m = /^(?:that creature|it) enters with (an|two|three) additional \+1\/\+1 counters? on it(?: and gains (hexproof) until your next turn)?$/.exec(t))) return [...one({ k: 'ctr', n: num(m[1]) }), ...(m[2] ? one({ k: 'kw', kws: [m[2]], next: true }) : [])];
  if (/^it enters with a number of additional \+1\/\+1 counters on it equal to the number of times it's been cast from the command zone this game$/.test(t)) return one({ k: 'ctr', n: 0, cmd: true });
  if (/^copy that spell and you may choose new targets for the copy$/.test(t)) return one({ k: 'eff', e: [{ kind: 'c9', id: 'copySpellCast11' } as Effect] });
  if (/\b(?:it|that spell|that creature|it's)\b/.test(t.replace(/the number of times it's been cast from the command zone this game/, ''))) return undefined;
  const e = parseEffects(`${t.charAt(0).toUpperCase()}${t.slice(1).replace("the number of times it's been cast from the command zone this game", "the number of times you've cast your commander from the command zone this game")}.`);
  return e?.length ? one({ k: 'eff', e }) : undefined;
}

defineLine((script, line, isSpell) => {
  if (isSpell) return false;
  const l0 = line.replace(/\.$/, '');
  const m = /^((?:[^"]+: )?(?:[^"]*?\. )?Add [^"]+?)\. (?:Spend this mana only ([^"]+?)|This mana can't be spent ([^"]+?))?(?:(?:^|\. |(?<=\. ))((?:If (?:that|this|any of that|you spend this)|When (?:that|this|you spend this)) mana [^"]+|If you spend this mana [^"]+|When you spend this mana [^"]+))?$/.exec(l0);
  if (!m || (!m[2] && !m[3] && !m[4])) return false;
  if (/^Spend/.test(m[1])) return false;
  let rule: Rule | undefined;
  if (m[2]) { rule = readSpend(m[2]); if (!rule) return false; }
  if (m[3]) {
    const n = m[3] === 'to cast spells from your hand' ? { k: 'cast' as const } : m[3] === 'to cast a nonartifact spell' ? readCast('nonartifact spell') : undefined;
    if (!n) return false;
    rule = { not: [n] };
    if (m[3] === 'to cast spells from your hand') rule = { a: [{ k: 'cast', from: 'nothand' }, { k: 'ab' }, { k: 'kind', kind: 'faceUp' }, { k: 'kind', kind: 'unlock' }, { k: 'kind', kind: 'foretell' }] };
  }
  const rider = m[4] ? readRider(m[4]) : undefined;
  if (m[4] && !rider) return false;
  const s = subLine29(`${m[1]}.`);
  if (!s || s.triggers.length) return false;
  if (s.manaAbilities.length === 1 && !s.activated.length) {
    const a = s.manaAbilities[0];
    if (a.spendOnly || a.rider29) return false;
    script.manaAbilities.push({ ...a, ...(rule && { spendOnly: `s29:${JSON.stringify(rule)}` }), ...(rider && { rider29: JSON.stringify(rider) }) });
    return true;
  }
  if (s.activated.length === 1 && !s.manaAbilities.length) {
    const a = s.activated[0];
    script.activated.push({ ...a, text: line, effects: [c9('poolSnap29'), ...a.effects, c9('poolRule29', { s: JSON.stringify({ ...(rule && { rule: JSON.stringify(rule) }), ...(rider && { rider: JSON.stringify(rider) }) }) } as never)] });
    return true;
  }
  return false;
});
defineEffect({ id: 'poolSnap29', resolve: ({ state, player }) => { bag(state.players[player]).snap29 = [...state.players[player].manaPool]; return true; } });
/** Il mana aggiunto dopo `poolSnap29` prende la restrizione e l'effetto della riga. */
defineEffect({
  id: 'poolRule29',
  resolve: ({ state, player, source, e }) => {
    const p = state.players[player];
    const d = JSON.parse(String(e.s)) as { rule?: string; rider?: string; turn?: boolean };
    const before = [...((p.x11?.snap29 ?? []) as string[])];
    tags(state, player, p.manaPool);
    UID++;
    for (const c of p.manaPool) {
      const i = before.indexOf(c);
      if (i >= 0) { before.splice(i, 1); continue; }
      ((bag(p).tags29 ??= []) as Tag[]).push({ c, src: source.id, uid: UID, subs: [], ...d, at: d.turn ? `T${state.turn}` : at(state) });
    }
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Mana contato dal gioco
// ---------------------------------------------------------------------------------------------

interface Dyn { k: 'gyCols' | 'landCols' | 'exCols' | 'permCols' | 'combo' | 'amt' | 'colsEach' | 'chosen' | 'sacLand' | 'any'; sp?: string; cols?: string; c?: string; n?: number; type?: boolean }
const ALL = ['W', 'U', 'B', 'R', 'G'];
const landMakes = (state: GameState, x: Permanent, type: boolean) => manaAbilitiesOf(state, x).flatMap((a) => (a.dyn29 || a.opponentLands || a.ownLands ? [] : a.commanderIdentity ? state.players[x.controller].colorIdentity : abilityProduces(state, x.controller, a, x).flat())).filter((c) => type || c !== 'C');
function produce(state: GameState, player: PlayerId, d: Dyn, perm: Permanent | undefined): string[][] {
  const p = state.players[player];
  const one = (cs: Iterable<string>) => { const u = [...new Set(cs)]; return u.length ? [u] : []; };
  const mine = state.battlefield.filter((x) => x.controller === player);
  const n = d.c !== undefined ? Math.max(0, evalCountOf29(state, player, d.c, perm?.obj)) : d.n ?? 1;
  switch (d.k) {
    case 'gyCols': return one(p.graveyard.filter((o) => castSpec16(o, d.sp!)).flatMap((o) => colorsOf(o)));
    case 'landCols': return one(mine.filter((x) => x !== perm && isLand(x.obj) && (d.sp === 'Basic' ? isType(x.obj, 'Basic') : hasSubtype(x.obj, d.sp))).flatMap((x) => landMakes(state, x, !!d.type)));
    case 'exCols': return perm ? one(exiledWith25(state, perm).flatMap((o) => colorsOf(o))) : [];
    case 'permCols': return one(mine.flatMap((x) => colorsOf(x.obj)));
    case 'colsEach': return [...new Set(mine.filter((x) => castSpec16(x.obj, d.sp!)).flatMap((x) => colorsOf(x.obj)))].map((c) => [c]);
    case 'chosen': return perm?.chosenColor ? Array.from({ length: n }, () => [perm.chosenColor as string]) : [];
    case 'sacLand': { const o = st11(state).sac29 as { o: CardObject } | undefined; return o ? one(scriptFor(o.o.card).manaAbilities.flatMap((a) => a.produces.flat())) : []; }
    case 'combo': return Array.from({ length: n }, () => [...d.cols!]);
    case 'amt': return Array.from({ length: n }, () => [d.cols!]);
    case 'any': return Array.from({ length: n }, () => [...ALL]);
  }
}
let DEPTH = 0;
HOOKS29.produce = (state, player, code, perm) => { if (code.includes('spire312')) return [[...String(perm?.x11?.spire312 ?? 'WU')] as ManaSymbol[]]; if (DEPTH > 2) return []; DEPTH++; try { return produce(state, player, JSON.parse(code) as Dyn, perm); } finally { DEPTH--; } };

function readDyn(s: string): Dyn | undefined {
  let m: RegExpExecArray | null;
  const cnt = (t: string) => { const c = cnt19(t); return c ? `c19:${JSON.stringify(c)}` : undefined; };
  const cols = (t: string) => (t === 'colors' ? 'WUBRG' : [...t.matchAll(/\{([WUBRGC])\}/g)].map((x) => x[1]).join(''));
  if ((m = /^one mana of any color among (.+?) cards? in your graveyard$/.exec(s)) && spec16Ok(m[1])) return { k: 'gyCols', sp: m[1] };
  if ((m = /^one mana of any (color|type) that an? (basic land|Gate|[A-Z][a-z]+) you control could produce$/.exec(s))) return { k: 'landCols', sp: m[2] === 'basic land' ? 'Basic' : m[2], ...(m[1] === 'type' && { type: true }) };
  if (/^one mana of any of the exiled cards' colors$/.test(s)) return { k: 'exCols' };
  if ((m = /^X mana in any combination of (colors|\{[WUBRG]\}(?:,? and\/or \{[WUBRG]\})), where X is ([^.]+)$/.exec(s))) { const c = cnt(m[2]); return c ? { k: 'combo', cols: cols(m[1]), c } : undefined; }
  if ((m = /^an amount of \{([WUBRGC])\} equal to ([^.]+)$/.exec(s))) { const c = cnt(m[2]); return c && !/\btarget\b|sacrificed|\bX\b/.test(m[2]) ? { k: 'amt', cols: m[1], c } : undefined; }
  if ((m = /^\{([WUBRGC])\} for each ([^.]+)$/.exec(s))) { const c = cnt(m[2]) ?? cnt(`the number of ${m[2]}`); return c && !/\btarget\b|sacrificed|way|\bit\b/.test(m[2]) ? { k: 'amt', cols: m[1], c } : undefined; }
  if ((m = /^(two|three|four|five) mana of the chosen color$/.exec(s))) return { k: 'chosen', n: NUM[m[1]] };
  if ((m = /^(two|three|four) mana in any combination of (colors|\{[WUBRG]\}(?:,? and\/or \{[WUBRG]\}))$/.exec(s))) return { k: 'combo', n: NUM[m[1]], cols: cols(m[2]) };
  if (/^one mana of any type the sacrificed land could produce$/.test(s)) return { k: 'sacLand' };
  return undefined;
}
defineFirstLine((script, line, isSpell) => {
  if (isSpell) return false;
  const l0 = line.replace(/\.$/, '');
  let m = /^(?:\{(\d+)\}, )?\{T\}(, Sacrifice ~)?(?:, Pay (\d+) life)?: (.+)$/.exec(l0);
  if (!m) return false;
  const body = m[4];
  let d: Dyn | undefined;
  let k: RegExpExecArray | null;
  if ((k = /^Add (.+)$/.exec(body))) d = readDyn(k[1]);
  else if (/^Choose a color of a permanent you control\. Add one mana of that color$/.test(body)) d = { k: 'permCols' };
  else if ((k = /^For each color among (.+?)s you control, add one mana of that color$/.exec(body)) && spec16Ok(k[1])) d = { k: 'colsEach', sp: k[1] };
  if (!d || d.k === 'sacLand') return false;
  script.manaAbilities.push({ genericCost: m[1] ? Number(m[1]) : 0, produces: [d.k === 'amt' ? [d.cols as ManaSymbol] : ([...(d.cols ?? 'WUBRG')] as ManaSymbol[])], dyn29: JSON.stringify(d), ...(m[2] && { sacrifice: true }), ...(m[3] && { selfDamage: Number(m[3]) }) });
  return true;
});
/** Lo stesso mana come effetto (abilità di fedeltà, costi che non sono {T}). */
defineSentence29((s) => {
  const m = /^Add (.+)$/.exec(s);
  const d = m ? readDyn(m[1]) : undefined;
  if (d && d.k !== 'chosen' && !(d.k === 'combo' && d.n !== undefined && !d.c)) return [c9('dynMana29', { s: JSON.stringify(d) } as never)];
  if (m && /^X mana in any combination of colors$/.test(m[1])) return [c9('dynMana29', { n: X_N, s: JSON.stringify({ k: 'combo', cols: 'WUBRG' }) } as never)];
  if (m && /^X mana of any one color$/.test(m[1])) return undefined;
  if (/^Double the amount of each type of unspent mana you have$/.test(s)) return [c9('dblMana29')];
  if (/^A player of your choice adds \{C\}$/.test(s)) return [c9('chimes29')];
  return undefined;
});
definePre29((t) => t.replace(/^You add /, 'Add ').replace(/\. You add /g, '. Add '));
defineEffect({ id: 'dblMana29', resolve: ({ state, player }) => { const p = state.players[player]; p.manaPool.push(...p.manaPool); log(state, `${p.name} raddoppia il mana nella riserva (${p.manaPool.length}).`, player); return true; } });
defineEffect({
  id: 'chimes29',
  resolve: ({ state, player, source }) => { const ps = alivePlayers(state); askOpt10(state, player, source, { why: 'chimes29', options: ps.map((p) => p.name), min: 1, max: 1, ai: [ps.findIndex((p) => p.id === player)], ids: ps.map((p) => p.id) }, 'chi aggiunge {C}?'); return true; },
  pick: ({ state, picks, ids }) => { const q = state.players[ids[picks[0] ?? 0]]; if (q) { q.manaPool.push('C'); log(state, `${q.name} aggiunge {C}.`, q.id); } return true; },
});
defineEffect({
  id: 'dynMana29',
  resolve: ({ state, player, source, e }) => {
    const d = JSON.parse(String(e.s)) as Dyn;
    if (e.n !== undefined && d.k === 'combo' && d.c === undefined) d.n = Math.max(0, e.n);
    bag(source).dm29 = produce(state, player, d, findPerm(state, source.id)).map((o) => o.join(''));
    next(state, player, source);
    return true;
  },
  pick: ({ state, player, src, picks }) => {
    if (!src) return true;
    const l = (src.x11?.dm29 ?? []) as string[];
    const o = l.shift();
    if (o) state.players[player].manaPool.push(o[picks[0] ?? 0] as ManaSymbol);
    next(state, player, src);
    return true;
  },
});
/** Aggiunge il mana senza scelte e chiede il colore del prossimo che ne ha. */
function next(state: GameState, player: PlayerId, source: CardObject) {
  const p = state.players[player];
  const l = (source.x11?.dm29 ?? []) as string[];
  while (l.length && (l[0].length === 1 || !p.isHuman)) {
    const o = l.shift()!;
    const best = bestColor11(state, player);
    p.manaPool.push((o.includes(best) ? best : o[0]) as ManaSymbol);
  }
  if (l.length) askOpt10(state, player, source, { why: 'dynMana29', options: [...l[0]].map((c) => `{${c}}`), min: 1, max: 1, ai: [0] }, `di che colore è il mana? (ne restano ${l.length})`);
  else log(state, `${source.card.name} aggiunge mana: riserva ${p.manaPool.map((c) => `{${c}}`).join('')}.`, player);
}
