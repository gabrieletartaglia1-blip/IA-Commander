/**
 * Ondata 30, area "statics": parole chiave insolite e modi diversi di scrivere la stessa cosa.
 *
 * - parole chiave su magie permanenti (Tempesta, Miracolo, Replicare, Dimostrare…) e "X spells you cast have …";
 * - Kicker {X}, costi "sacrifica quanti ne vuoi, costa {N} in meno per ciascuno" (`sacL30`), "behold … and exile it" (`bex30`);
 * - More Than Meets the Eye; Firebending/Mobilize/Bushido/Soulshift X;
 * - riscritture di frasi in forme che il motore già conosce.
 */
import { grantOk19, list27, scriptFor, sub16, withX, X_N } from '../abilities.ts';
import type { CardScript, Effect } from '../abilities.ts';
import {
  askOpt10, bag, castSpec16, chargeOf, cmcOf, evalFor29, findPerm, isCreature, log, nm, permSpec18, permValue0, pickCards11, power, removePermanent, resolveEffects, sacrifice,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { c9, defineCond, defineEffect, defineFirstLine, defineRewrite, defineSentence29 } from './w30-reg-statics.ts';
import { cap30, rules30, x30 } from './w30-statics-lib.ts';
import { spell29 } from './w29-statics-cast.ts';
import { type Cnt29, count29, desc29 } from './w29-statics.ts';
import { ward29 } from './w29-statics-enter.ts';

const COST = '((?:\\{[^}X]+\\})+)';
// ---------------------------------------------------------------------------------------------
// Parole chiave
// ---------------------------------------------------------------------------------------------

defineFirstLine((script: CardScript, line: string, isSpell: boolean) => {
  if (isSpell) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const F = (k: string, v: string | number | boolean = true): true => { (script.x11 ??= {})[k] = v; return true; };
  if (l === 'Storm') { script.storm = true; return true; }
  if (l === 'Demonstrate') { script.demo23 = true; return true; }
  if (l === 'Conspire') return F('conspire14');
  if ((m = new RegExp(`^Miracle ${COST}$`).exec(l))) return F('miracle14', m[1]);
  if ((m = new RegExp(`^Replicate ${COST}$`).exec(l)) && !script.kicker) { script.kicker = m[1]; F('multikicker'); return F('replicate15'); }
  if ((m = new RegExp(`^Commander ninjutsu ${COST}$`).exec(l)) && !script.ninjutsu) { script.ninjutsu = m[1]; return F('cmdNin30'); }
  if ((m = new RegExp(`^More Than Meets the Eye ${COST}$`).exec(l)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[1] }; return F('mtmte30'); }
  // Kicker {X}: come un multikicker da {1}; X è quante volte si paga.
  if ((m = /^Kicker \{X\}(?:\. X can't be 0)?$/.exec(l)) && !script.kicker) { script.kicker = '{1}'; F('multikicker'); script.hasX = true; return F('kickX30'); }
  if (/^Ward—/.test(l)) { const w = ward29({ card: { oracleText: l } } as CardObject); return !!w && w.alts.every((a) => a.mana || a.life || a.cost17?.length || a.pow); }
  if (/^Decayed$/.test(l)) { x30(script, 'st29', { w: [{ k: 'self' }], g: ["~ can't block", 'When ~ attacks, sacrifice it at end of combat'] }); return grantOk19('When ~ attacks, sacrifice it at end of combat'); }
  // X come quantità.
  if ((m = /^(Firebending|Mobilize|Soulshift|Bushido) X, where X is (.+)$/.exec(l))) {
    const cnt = count29(m[2]);
    if (!cnt) return false;
    if (m[1] === 'Firebending') { script.triggers.push({ event: 'attacks', effects: [{ kind: 'addMana', color: 'R', n: 1, symbols: ['R'], count: `c19:${JSON.stringify(cnt)}` } as Effect], text: line, supported: true }); return true; }
    if (m[1] === 'Mobilize') { script.triggers.push({ event: 'attacks', effects: [c9('dynX30', { s: JSON.stringify({ cnt, e: [c9('mobilize11', { n: X_N })] }) })], text: line, supported: true }); return true; }
    if (m[1] === 'Bushido') { for (const ev of ['blocks15', 'blocked15'] as const) script.triggers.push({ event: ev, effects: [c9('dynX30', { s: JSON.stringify({ cnt, e: [{ kind: 'pump', power: X_N, toughness: X_N, keywords: [], self: true }] }) })], text: line, supported: true }); return true; }
    return false;
  }
  if ((m = /^~ has (bushido|soulshift) X, where X is (.+)$/.exec(l)) && m[1] === 'bushido') { const cnt = count29(m[2]); if (!cnt) return false; for (const ev of ['blocks15', 'blocked15'] as const) script.triggers.push({ event: ev, effects: [c9('dynX30', { s: JSON.stringify({ cnt, e: [{ kind: 'pump', power: X_N, toughness: X_N, keywords: [], self: true }] }) })], text: line, supported: true }); return true; }
  return false;
});
/** Effetti con X calcolata quando si risolvono. */
defineEffect<{ s?: string }>({
  id: 'dynX30',
  resolve: ({ state, player, source, e }) => { const d = JSON.parse(String(e.s)) as { cnt: Cnt29; e: Effect[] }; const n = Math.max(0, evalFor29(state, player, d.cnt, source)); if (n) resolveEffects(state, player, source, withX(d.e, n), []); return true; },
});
/** "X spells you cast have …": la parola chiave si scrive sulla carta mentre la si lancia (`zones29`). */
const GKW = '(offspring|demonstrate|conspire|replicate|storm|cascade|casualty|evoke|web-slinging|split second|blitz|miracle|flash|freerunning|madness|sneak|prowl|warp|deathtouch|lifelink|retrace|dash|kicker)';
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/\b(?:has|have|gain)\b/.test(line) || /["]/.test(line)) return false;
  const l = line.replace(/\.$/, '').replace(/^[A-Z][\w' ]+ — /, '');
  let m: RegExpExecArray | null;
  let first = false;
  let t = l;
  if ((m = /^The first (.+?) spell you cast each turn has (.+)$/.exec(t))) { first = true; t = `${cap30(m[1])} spells you cast have ${m[2]}`; }
  t = t.replace(/^Each (.+?) spell you cast( from your hand| from exile)?( that's (?:exactly three colors|one or more colors))?( with (?:mana value|power|toughness) \d+ or (?:greater|less))? has /, (_x, a, b, c, d) => `${cap30(a)} spells you cast${b ?? ''}${c ?? ''}${d ?? ''} have `).replace(/^Each spell you cast that's/, "Spells you cast that's");
  t = t.replace(/^Each legendary spell you cast that's one or more colors has/, "Legendary spells you cast that's one or more colors have");
  if ((m = new RegExp(`^(?:(.+?) )?[Ss]pells you (?:cast|control)( from your hand| from exile)?( that's exactly three colors| that's one or more colors)?( with (?:mana value|power|toughness) \\d+ or (?:greater|less))? (?:have|gain|has) ${GKW}((?: \\d+| (?:\\{[^}]+\\})+)?)(?: as you cast them)?(?:\\. The \\5 cost is equal to its mana cost)?$`).exec(t))) {
    const sp = spell29(`${m[1] ?? ''}${m[4] ?? ''}`.trim()) ?? (m[1] || !m[4] ? undefined : `nonland${m[4]}`);
    if (sp === undefined) return false;
    const eq = /cost is equal to its mana cost/.test(t);
    const kw = `${cap30(m[5])}${eq ? ' {COST}' : m[6]}`;
    const sample = kw.replace('{COST}', '{2}');
    if (!grantOk19(sample) && !sub16(sample, true)) return false;
    return list27(script, 'zone29', { z: m[2] === ' from your hand' ? 'hand' : 'cast', sp, g: kw, ...(eq && { mvx: 0 }), ...(first && { first: true }), ...(m[2] === ' from exile' && { ex: true }), ...(m[3] && { col30: /three/.test(m[3]) ? 3 : 1 }) });
  }
  if ((m = /^(.+?) cards you own that aren't on the battlefield have flash$/.exec(t)) || (m = /^(.+?) cards in your hand have flash$/.exec(t))) { const sp = desc29(m[1]); return sp ? list27(script, 'zone29', { z: 'cast', sp, g: 'Flash' }) : false; }
  // "Each Vampire creature card you own that isn't on the battlefield has madness. The madness cost is equal to its mana cost."
  if ((m = /^Each (.+?) cards? (you own that isn't on the battlefield|in your hand|in each player's hand) has (madness|miracle|slivercycling|cycling)((?: (?:\{[^}]+\})+)?)(?:\. (?:The|Its) \3 cost is equal to its mana cost(?: reduced by \{(\d+)\})?)?$/.exec(t) ?? /^(Nonland) cards (in your hand) have (miracle)( \{0\})$/.exec(t))) {
    const sp = spell29(m[1]);
    if (!sp || (!m[4] && !/equal to its mana cost/.test(t))) return false;
    const g = `${cap30(m[3])}${m[4] || ' {COST}'}`;
    if (!grantOk19(g.replace('{COST}', '{2}'))) return false;
    return list27(script, 'zone29', { z: 'hand', sp, g, ...(!m[4] && { mvx: Number(m[5] ?? 0) }), ...(/each player/.test(m[2]) && { all30: true }) });
  }
  return false;
});

// ---------------------------------------------------------------------------------------------
// Costi aggiuntivi: sacrificare quanti ne vuoi; "behold … and exile it"
// ---------------------------------------------------------------------------------------------

interface SacL30 { n: number; sp: string; z?: 'gy' | 'ctr' }
const mergeSac = /^As an additional cost to cast ~, you may (sacrifice|exile|remove) any number of (.+?)\. ~ costs \{(\d+)\} less to cast for each (?:creature|permanent|card|counter) (?:sacrificed|exiled|removed) this way(.*)$/;
defineFirstLine((script, line) => {
  const m = mergeSac.exec(line.replace(/\.$/, ''));
  if (!m || script.kicker || m[4]) return false;
  let r: SacL30;
  if (m[1] === 'sacrifice') { const sp = desc29(m[2]); if (!sp) return false; r = { n: Number(m[3]), sp }; }
  else if (m[1] === 'exile' && m[2] === 'creature cards from your graveyard') r = { n: Number(m[3]), sp: 'creature', z: 'gy' };
  else if (m[2] === '+1/+1 counters from among creatures you control') r = { n: Number(m[3]), sp: 'creature', z: 'ctr' };
  else return false;
  script.kicker = '{0}';
  (script.x11 ??= {}).multikicker = true;
  return x30(script, 'sacL30', r);
});
const sacOf = (o: CardObject): SacL30 | undefined => { const s = scriptFor(o.card).x11?.sacL30; return s ? (JSON.parse(String(s)) as SacL30[])[0] : undefined; };
const sacPool = (state: GameState, p: PlayerId, r: SacL30): Permanent[] => state.battlefield.filter((x) => x.controller === p && r.sp.split(' or ').some((s) => permSpec18(x, s)));
/** Quanto toglie dal costo, o `undefined` se non si può pagare così tante volte. L'IA usa solo pedine e carte del cimitero. */
export function sacLess30(state: GameState, o: CardObject, kicks: number): number | undefined {
  const r = sacOf(o);
  if (!r || !kicks) return 0;
  const p = o.owner;
  const human = state.players[p].isHuman;
  const pool = sacPool(state, p, r);
  const max = r.z === 'gy' ? state.players[p].graveyard.filter((c) => c !== o && castSpec16(c, r.sp)).length : r.z === 'ctr' ? (human ? pool.reduce((s, x) => s + Math.max(0, x.counters ?? 0), 0) : 0) : human ? pool.length : pool.filter((x) => (x.obj.token || x.obj.isToken) && (!isCreature(x.obj) || power(x) <= 1)).length;
  return kicks > max ? undefined : r.n * kicks;
}
/** Dopo aver lanciato: chiede quali permanenti sacrificare (tanti quanti dichiarati). */
export function sacPay30(state: GameState, player: PlayerId, o: CardObject, kicks: number) {
  if (scriptFor(o.card).x11?.kickX30) o.xPaid = kicks;
  const r = sacOf(o);
  if (r && kicks) {
    const p = state.players[player];
    if (r.z === 'gy') pickCards11(state, player, o, 'sacL30', p.graveyard.filter((c) => c !== o && castSpec16(c, r.sp)).sort((a, b) => cmcOf(a) - cmcOf(b)), `quali ${kicks} carte creatura esili?`, kicks, kicks, undefined, 1);
    else {
      const xs = sacPool(state, player, r).sort((a, b) => Number(!(a.obj.token || a.obj.isToken)) - Number(!(b.obj.token || b.obj.isToken)) || permValue0(a) - permValue0(b));
      if (r.z === 'ctr') { let k = kicks; for (const x of xs.filter((y) => (y.counters ?? 0) > 0)) { const q = Math.min(k, x.counters ?? 0); x.counters = (x.counters ?? 0) - q; k -= q; if (!k) break; } log(state, `${p.name} toglie ${kicks} segnalini +1/+1.`, player); }
      else askOpt10(state, player, o, { why: 'sacL30', options: xs.map((x) => x.obj.card.name), min: kicks, max: kicks, ai: Array.from({ length: kicks }, (_y, i) => i), ids: xs.map((x) => x.obj.id) }, `quali ${kicks} permanenti sacrifichi?`);
    }
  }
  behold30(state, player, o);
}
defineEffect({
  id: 'sacL30',
  resolve: () => true,
  pick: ({ state, player, choice, picks, ids, src }) => {
    const p = state.players[player];
    if (choice.n === 1) { for (const k of picks) { const o = p.graveyard.find((c) => c.id === ids[k]); if (!o) continue; p.graveyard.splice(p.graveyard.indexOf(o), 1); p.exile.push(o); if (src) bag(src).delvIds30 = [...((src.x11?.delvIds30 as number[] | undefined) ?? []), o.id]; } log(state, `${p.name} esilia ${picks.length} carte dal cimitero.`, player); return true; }
    for (const k of picks) { const x = findPerm(state, ids[k]); if (x) { log(state, `${p.name} sacrifica ${nm(state, x.obj)}.`, player); sacrifice(state, x); } }
    return true;
  },
});
defineFirstLine((script, line) => {
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^As an additional cost to cast ~, behold an? ([A-Z][a-z]+) and exile it$/.exec(l))) return x30(script, 'bex30', { sp: m[1] });
  if (/^When ~ leaves the battlefield, return the exiled card to its owner's hand$/.test(l) && script.x11?.bex30) { script.triggers.push({ event: 'leaves16', effects: [c9('bexRet30')], text: line, supported: true } as never); return true; }
  return false;
});
const bexOf = (o: CardObject): string | undefined => { const s = scriptFor(o.card).x11?.bex30; return s ? (JSON.parse(String(s)) as { sp: string }[])[0].sp : undefined; };
const bexPool = (state: GameState, o: CardObject, sp: string): { hand: CardObject[]; bf: Permanent[] } => ({ hand: state.players[o.owner].hand.filter((c) => c !== o && castSpec16(c, sp)), bf: state.battlefield.filter((x) => x.controller === o.owner && permSpec18(x, sp)) });
export const beholdOk30 = (state: GameState, o: CardObject): boolean => { const sp = bexOf(o); if (!sp) return true; const q = bexPool(state, o, sp); return q.hand.length + q.bf.length > 0; };
function behold30(state: GameState, player: PlayerId, o: CardObject) {
  const sp = bexOf(o);
  if (!sp) return;
  const q = bexPool(state, o, sp);
  const hand = [...q.hand].sort((a, b) => cmcOf(a) - cmcOf(b));
  const bf = [...q.bf].sort((a, b) => permValue0(a) - permValue0(b));
  const opts = [...hand.map((c) => ({ id: c.id, t: `${c.card.name} (mano)` })), ...bf.map((x) => ({ id: x.obj.id, t: `${x.obj.card.name} (campo)` }))];
  if (opts.length) askOpt10(state, player, o, { why: 'bex30', options: opts.map((x) => x.t), min: 1, max: 1, ai: [0], ids: opts.map((x) => x.id) }, `quale ${sp} esili?`);
}
defineEffect({
  id: 'bex30',
  resolve: () => true,
  pick: ({ state, player, picks, ids, src }) => {
    const id = ids[picks[0] ?? 0];
    const p = state.players[player];
    const c = p.hand.find((o) => o.id === id);
    if (c) { p.hand.splice(p.hand.indexOf(c), 1); p.exile.push(c); log(state, `${p.name} esilia ${c.card.name} dalla mano.`, player); } else { const x = findPerm(state, id); if (x) removePermanent(state, x, 'exile'); }
    if (src) bag(src).bexId30 = id;
    return true;
  },
});
defineEffect({
  id: 'bexRet30',
  resolve: ({ state, source }) => {
    const id = source.x11?.bexId30 as number | undefined;
    for (const p of state.players) { const o = p.exile.find((c) => c.id === id); if (o) { p.exile.splice(p.exile.indexOf(o), 1); p.hand.push(o); log(state, `${o.card.name} torna in mano a ${p.name}.`, p.id); } }
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Riscritture
// ---------------------------------------------------------------------------------------------

defineCond<{ k: string }>({
  id: 'txt30',
  read: (c) => (c === "it's combat" ? { k: 'combat' } : c === 'it has an odd number of counters on it' ? { k: 'odd' } : undefined),
  open: ({ state, r, perm }) => (r.k === 'combat' ? state.step === 'attack' || state.step === 'block' : !!perm && ctrAll(perm as Permanent) % 2 === 1),
});
const ctrAll = (x: Permanent) => Math.abs(x.counters ?? 0) + (x.loyalty ?? 0) + (x.stun ?? 0) + Object.values(x.named ?? {}).reduce((s, v) => s + Math.max(0, v), 0) + (chargeOf(x.obj) - Math.max(0, x.named?.charge ?? 0));
defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const out: string[][] = [];
  const one = (re: RegExp, to: string) => { const t = l.replace(re, to); if (t !== l) out.push([/["]$/.test(t) ? t : `${t}.`]); };
  if ((m = /^If ~ hasn't been exerted this turn, you may exert it as it attacks\. When you do, (.+?) and after this phase, there is an additional combat phase$/.exec(l))) out.push([`You may exert ~ as it attacks. When you do, ${m[1]}. After this phase, there is an additional combat phase.`]);
  one(/^You may exert ~ as ~ attacks\./, 'You may exert ~ as it attacks.');
  one(/ is a creature in addition to its other types and has base power and base toughness each equal to its mana value$/, ' is a creature with base power and base toughness each equal to its mana value in addition to its other types');
  if ((m = /^(.+?) of the chosen type get (\+\d+\/\+\d+)\. As long as ([^,]+), they also have ([a-z ]+)$/.exec(l))) out.push([`${m[1]} of the chosen type get ${m[2]}.`, `As long as ${m[3]}, ${m[1].charAt(0).toLowerCase()}${m[1].slice(1)} of the chosen type have ${m[4]}.`]);
  one(/^Each creature you control of the chosen type other than ~ gets /, 'Other creatures you control of the chosen type get ');
  if (/^Each creature you control with defender assigns combat damage equal to its toughness rather than its power and can attack as though it didn't have defender$/.test(l)) out.push(['Each creature you control with defender assigns combat damage equal to its toughness rather than its power.', "Creatures you control with defender can attack as though they didn't have defender."]);
  // "Spells you cast with mana value N or greater": la descrizione vuole un nome.
  one(/^Spells you cast (with (?:mana value|power|toughness) \d+ or (?:greater|less)) /, 'Nonland spells you cast $1 ');
  one(/\bcast spells (with (?:mana value|power|toughness) \d+ or (?:greater|less) from)/, 'cast nonland spells $1');
  one(/^You may play cards from the top of your library$/, 'You may play lands and cast spells from the top of your library');
  if ((m = /^As long as ([^,]+), you may play cards from the top of your library$/.exec(l))) out.push([`As long as ${m[1]}, you may play lands and cast spells from the top of your library.`]);
  if ((m = /^(Double all damage) (~|equipped creature|enchanted creature) would deal$/.exec(l))) out.push([`If ${m[2]} would deal damage, it deals double that damage instead.`]);
  if ((m = /^~ isn't a creature unless (.+)$/.exec(l))) out.push([`As long as NOT⟨${m[1]}⟩, ~ isn't a creature.`]);
  if ((m = /^(~ has hexproof) unless it's (attacking or blocking|attacking)$/.exec(l))) out.push([`As long as NOT⟨~ is ${m[2]}⟩, ~ has hexproof.`]);
  if ((m = /^(Whenever [^,"]+?) during combat, (.+)$/.exec(l))) out.push([`${m[1]}, if it's combat, ${m[2]}.`]);
  one(/^10,000 Needles — /, '');
  one(/a number of \+1\/\+1 counters equal to that spell's mana value on up to one target creature$/, "X +1/+1 counters on up to one target creature, where X is that spell's mana value");
  if (/\bconvert (?:~|it)\b/.test(l)) out.push([`${l.replace(/\bconvert (~|it)\b/g, 'transform ~').replace(/\bconverted under\b/, 'transformed under')}.`]);
  if (/battlefield converted under/.test(l)) out.push([`${l.replace(/battlefield converted under/, 'battlefield transformed under')}.`]);
  one(/^You may cast noncreature spells from the top of your library\. If you cast a spell this way, you may cast it as though it had flash$/, 'TOPFLASH30 noncreature');
  if ((m = /^You may cast spells from the top of your library by (.+)$/.exec(l))) out.push([`You may cast nonland spells from the top of your library by ${m[1]}.`]);
  if ((m = /^At the beginning of each player's upkeep, that player gains control of ~, untaps it, and puts a \+1\/\+1 counter on it\. It gains haste until end of turn$/.exec(l))) out.push(['At the beginning of each player\'s upkeep, ALEX30.']);
  one(/^You control enchanted enchantment$/, 'You control enchanted permanent');
  one(/^You control enchanted artifact creature$/, 'You control enchanted creature');
  if ((m = /^As long as (.+?) and (~ has) ("[^"]+")$/.exec(l))) return out.length ? out : undefined;
  if ((m = /^As long as ([^,"]+), ~ (can't be attacked) and has (".+")$/.exec(l))) out.push([`As long as ${m[1]}, ~ ${m[2]}.`, `As long as ${m[1]}, ~ has ${m[3]}`]);
  if ((m = /^(Attacking creatures you control) have ([a-z ]+) and renown (\d+)$/.exec(l))) out.push([`${m[1]} have ${m[2]}.`, `RENOWN30 ${m[3]}`]);
  if ((m = /^If your life total is less than your starting life total, ~ costs \{X\} less to cast, where X is the difference$/.exec(l))) out.push(['~ costs {X} less to cast, where X is the life you are below your starting life total.']);
  if ((m = /^During your turn, if ([^,]+), (you may .+)$/.exec(l))) out.push([`As long as it's your turn and ${m[1]}, ${m[2]}.`]);
  if ((m = /^~ costs (\{\d+\}) less to cast if it targets an? (.+)$/.exec(l))) out.push([`TGLESS30 ${m[1]} ${m[2]}`]);
  one(/^As ~ enters, note your life total$/, 'As ~ enters, note your life total');
  return out.length ? out : undefined;
});
defineFirstLine((script, line, isSpell) => {
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^TGLESS30 \{(\d+)\} (.+)$/.exec(l))) { const sp = desc29(m[2]); return sp ? x30(script, 'tgL30', { n: Number(m[1]), sp }) : false; }
  if ((m = /^You may cast ~ as though it had flash if it targets an? (.+)$/.exec(l))) { const sp = desc29(m[1]); return sp ? x30(script, 'tgF30', { sp }) : false; }
  if (isSpell) return false;
  if ((m = /^TOPFLASH30 (.+)$/.exec(l))) { (script.statics.w9 ??= {}).castFromTop = `spec21:${m[1]}`; return x30(script, 'topF30', { sp: m[1] }); }
  if ((m = /^RENOWN30 (\d+)$/.exec(l))) return x30(script, 'ren30', { n: Number(m[1]) });
  if (/^As long as ~ is attached to a creature, ~ can't be attacked$/.test(l)) return x30(script, 'noPwA30', { c: 'attached22' });
  if ((m = /^Your opponents can't block with creatures with (even|odd) mana values$/.exec(l))) return x30(script, 'blk30', { b: [{ k: 'grp', who: 'opp', sp: 'creature', mvp: m[1] }], a: [{ k: 'grp', sp: 'creature' }] });
  if (/^Spells and abilities can't be countered$/.test(l)) return x30(script, 'noCtr30', {});
  if (/^Skip your upkeep step if you have no cards in hand$|^Players skip their upkeep steps$/.test(l)) return x30(script, 'skUp30', { any: /^Players/.test(l) });
  if ((m = /^~ enters under the control of an opponent of your choice$/.exec(l))) { script.triggers.push({ event: 'etb', effects: [c9('giveOpp30')], text: line, supported: true }); return x30(script, 'giveOpp30', {}); }
  if (/^You may have ~ enter tapped\. If you do, you get two rad counters$/.test(l)) return false;
  if ((m = /^~ isn't a creature$/.exec(l))) return false;
  if ((m = /^As ~ enters, you may reveal an? ([A-Z][a-z]+) card from your hand\. ~ enters tapped unless you revealed an? \1 card this way or you control an? \1$/.exec(l))) return x30(script, 'revT30', { t: m[1] });
  if ((m = /^As ~ enters, you may (?:reveal|behold) an? ([A-Z][a-z]+)(?: card from your hand)?\. If you do or if you control an? \1, ~ enters with an? \+1\/\+1 counter on it$/.exec(l))) return x30(script, 'revT30', { t: m[1], ctr: 1 });
  if ((m = /^As ~ enters, you may behold an? ([A-Z][a-z]+)\. If you don't, ~ enters tapped$/.exec(l))) return x30(script, 'revT30', { t: m[1] });
  return false;
});
/** "that player gains control of ~, untaps it, and puts a +1/+1 counter on it. It gains haste until end of turn." */
defineSentence29((t) => (t === 'ALEX30' ? [c9('alex30')] : undefined));
defineEffect({
  id: 'alex30',
  resolve: ({ state, source, item }) => {
    const x = findPerm(state, source.id);
    const p = item?.subjectPlayer ?? state.active;
    if (!x || state.players[p].lost) return true;
    if (x.controller !== p) { x.controller = p; x.enteredTurn = state.turn; }
    x.tapped = false;
    x.counters = (x.counters ?? 0) + 1;
    x.tempBonus = { power: x.tempBonus?.power ?? 0, toughness: x.tempBonus?.toughness ?? 0, keywords: [...(x.tempBonus?.keywords ?? []), 'haste'] };
    log(state, `${state.players[p].name} prende il controllo di ${nm(state, x.obj)}.`, p);
    return true;
  },
});
/** Entra sotto il controllo di un avversario: gli inneschi d'entrata sono già suoi (controllato prima di metterlo sul campo). */
defineEffect({ id: 'giveOpp30', resolve: () => true });
export function enterFor30(state: GameState, o: CardObject, p: PlayerId): PlayerId {
  if (o.token || !scriptFor(o.card).x11?.giveOpp30) return p;
  const os = state.players.filter((q) => !q.lost && q.id !== p);
  if (!os.length) return p;
  const pre = o.x11?.giveTo30 as PlayerId | undefined;
  // Scelta fatta al lancio (umano); altrimenti l'avversario con più punti vita.
  return pre !== undefined && !state.players[pre].lost && pre !== p ? pre : [...os].sort((a, b) => b.life - a.life)[0].id;
}
export function giveAsk30(state: GameState, player: PlayerId, o: CardObject) {
  if (!scriptFor(o.card).x11?.giveOpp30) return;
  const os = state.players.filter((q) => !q.lost && q.id !== player);
  if (os.length > 1) askOpt10(state, player, o, { why: 'giveTo30', options: os.map((q) => q.name), min: 1, max: 1, ai: [0], ids: os.map((q) => q.id) }, 'sotto il controllo di quale avversario entrerà?');
}
defineEffect({ id: 'giveTo30', resolve: () => true, pick: ({ picks, ids, src }) => { if (src) bag(src).giveTo30 = ids[picks[0] ?? 0]; return true; } });
/** Terre che entrano TAPpate se non riveli (o controlli) un certo tipo. */
export function reveal30(state: GameState, x: Permanent) {
  const s = x.obj.token ? undefined : scriptFor(x.obj.card).x11?.revT30;
  if (!s) return;
  for (const r of JSON.parse(String(s)) as { t: string; ctr?: number }[]) {
    const p = state.players[x.controller];
    const c = p.hand.find((o) => castSpec16(o, r.t));
    const ok = !!c || state.battlefield.some((y) => y !== x && y.controller === p.id && permSpec18(y, r.t));
    if (c && !state.battlefield.some((y) => y !== x && y.controller === p.id && permSpec18(y, r.t))) log(state, `${p.name} rivela ${c.card.name}.`, p.id, [c]);
    if (r.ctr) { if (ok) x.counters = (x.counters ?? 0) + r.ctr; } else if (!ok) x.tapped = true;
  }
}

/** "Costa {N} in meno se bersaglia X" e "come se avesse lampo se bersaglia X". */
export function targetLess30(state: GameState, o: CardObject, targets: { kind: string; id: number }[] | undefined): number {
  const s = scriptFor(o.card).x11?.tgL30;
  if (!s) return 0;
  return (JSON.parse(String(s)) as { n: number; sp: string }[]).reduce((n, r) => n + (state.battlefield.some((x) => (!targets || targets.some((t) => t.kind === 'perm' && t.id === x.obj.id)) && permSpec18(x, r.sp)) ? r.n : 0), 0);
}
const tgF = (o: CardObject): string[] => { const s = scriptFor(o.card).x11?.tgF30; return s ? (JSON.parse(String(s)) as { sp: string }[]).map((r) => r.sp) : []; };
export const targetFlash30 = (state: GameState, o: CardObject): boolean => tgF(o).some((sp) => state.battlefield.some((x) => permSpec18(x, sp)));
export const targetFlashOk30 = (state: GameState, o: CardObject, targets: { kind: string; id: number }[]): boolean => tgF(o).some((sp) => targets.some((t) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return !!x && permSpec18(x, sp); }));
export const topFlash30 = (state: GameState, p: PlayerId, o: CardObject): boolean => state.players[p].library[0] === o && rules30<{ sp: string }>(state, 'topF30', p).some(([, r]) => castSpec16(o, r.sp));
export const renown30 = (state: GameState, x: Permanent): number => rules30<{ n: number }>(state, 'ren30', x.controller).reduce((s, [, r]) => s + r.n, 0);
export const noCounterSpell30 = (state: GameState): boolean => rules30(state, 'noCtr30').length > 0;
export const skipUpkeep30 = (state: GameState, p: PlayerId): boolean => rules30<{ any?: boolean }>(state, 'skUp30').some(([w, r]) => !!r.any || (w.controller === p && !state.players[p].hand.length));
