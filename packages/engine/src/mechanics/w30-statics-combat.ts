/**
 * Ondata 30, area "statics": chi può attaccare e bloccare, e a che prezzo.
 *
 * - `blk30`  questi non possono bloccare quelli ("Cowards can't block Warriors");
 * - `atk30`  questi non possono attaccare quel giocatore (te, il proprietario, chi controlla una terra STAPpata…);
 * - `set30`  regole sull'insieme degli attaccanti o dei bloccanti (da sola, almeno altre due, al massimo N…);
 * - `tax30`  attaccare o bloccare costa mana, punti vita, sacrifici.
 */
import { vita32 } from './registry.ts';
import { attack31 } from './w31-statics1-lib.ts';
import { cond18 } from '../abilities.ts';
import type { CardScript, Cost17 } from '../abilities.ts';
import { extraCost29 } from '../abilities.ts';
import {
  bag, colorsOf, costOk28, creaturesOf, evalFor29, findPerm, gate9Open, hasKw, IllegalAction, isCreature, isType, log, nm, opponents, pay, payCost28, permSpec18, permValue0,
  power, st11, toughness, x11Perms,
} from '../game.ts';
import type { ActivatedAbility } from '../abilities.ts';
import { type ManaCost, parseCost, planPayment } from '../mana.ts';
import type { Attack, Block, GameState, Permanent, PlayerId } from '../types.ts';
import { defineCond, defineFirstLine, defineRewrite } from './w30-reg-statics.ts';
import { any30, cap30, type G30, grp30, lastTurn30, num30, rules30, x30 } from './w30-statics-lib.ts';
import { type Cnt29, count29, ctrs29, desc29 } from './w29-statics.ts';

// ---------------------------------------------------------------------------------------------
// Chi non può bloccare chi
// ---------------------------------------------------------------------------------------------

interface Blk30 { b: G30[]; a: G30[]; ex?: boolean; cmp?: 'ap>bp' | 'bp>ap' | 'ap>=bt'; lt?: Cnt29; c?: string; bsp?: string; tok?: boolean }
const ALL: G30[] = [{ k: 'grp', sp: 'creature' }];
function blkLine(l: string): Blk30[] | undefined {
  let m: RegExpExecArray | null;
  if ((m = /^(~|[Ee]nchanted creature) can't block creatures with power (greater than ~'s power|equal to or greater than the enchanted creature's toughness)$/.exec(l))) { const b = grp30(m[1]); return b && [{ b, a: ALL, cmp: /toughness/.test(m[2]) ? 'ap>=bt' : 'ap>bp' }]; }
  if (/^Creatures with power greater than ~'s power can't block it$/.test(l)) return [{ b: ALL, a: [{ k: 'self' }], cmp: 'bp>ap' }];
  if ((m = /^Creatures with power less than (.+) can't block ~$/.exec(l))) { const c = count29(m[1]); return c ? [{ b: ALL, a: [{ k: 'self' }], lt: c }] : undefined; }
  if ((m = /^[Ee]nchanted creature can't block if it's (white|blue|black|red|green)$/.exec(l))) return [{ b: [{ k: 'host' }], a: ALL, bsp: m[1] }];
  if ((m = /^(.+?) can't block or be blocked by (.+)$/.exec(l))) { const a = grp30(m[1]); const b = grp30(m[2]); return a && b ? [{ b: a, a: b }, { b, a }] : undefined; }
  if ((m = /^(.+?) can't be blocked except by (.+)$/.exec(l)) && !/or more creatures/.test(l)) { const a = grp30(m[1]); const b = grp30(m[2]); return a && b ? [{ b, a, ex: true }] : undefined; }
  if ((m = /^(.+?) can't be blocked by (.+)$/.exec(l))) { const a = grp30(m[1]); const b = grp30(m[2]); return a && b ? [{ b, a }] : undefined; }
  if ((m = /^(.+?) can't block (.+)$/.exec(l)) && !/^(?:and|or|unless|this)\b/.test(m[2])) { const b = grp30(m[1]); const a = grp30(m[2]); return a && b ? [{ b, a }] : undefined; }
  return undefined;
}
defineFirstLine((script: CardScript, line: string, isSpell: boolean) => {
  if (isSpell || !/can't (?:block|be blocked)/.test(line) || /this turn/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  const parts = l.split(/ and (?=~? ?can't )/).map((p, i, a) => (i ? `${/^(.+?) can't/.exec(a[0])?.[1]} ${p.replace(/^~ /, '')}` : p));
  const rs = blkLine(l) ?? (parts.length > 1 ? parts.reduce<Blk30[] | undefined>((o, p) => { const r = o && blkLine(p); return r && [...o!, ...r]; }, []) : undefined);
  if (!rs?.length) return false;
  for (const r of rs) x30(script, 'blk30', r);
  return true;
});
/** `b` può bloccare `a` (secondo queste regole)? */
export function blockOk30(state: GameState, b: Permanent, a: Permanent): boolean {
  for (const [w, r] of rules30<Blk30>(state, 'blk30')) {
    if (!any30(state, w, a, r.a)) continue;
    const hb = any30(state, w, b, r.b);
    if (r.ex) { if (!hb) return false; continue; }
    if (!hb) continue;
    if (r.bsp && !permSpec18(b, r.bsp)) continue;
    if (r.cmp && !(r.cmp === 'ap>bp' ? power(a) > power(b) : r.cmp === 'bp>ap' ? power(b) > power(a) : power(a) >= toughness(b))) continue;
    if (r.lt && !(power(b) < evalFor29(state, w.controller, r.lt, w.obj))) continue;
    return false;
  }
  return !setBlocked(state, b);
}
/** Regole sulla creatura che blocca: "can't block unless you control more creatures than attacking player". */
function setBlocked(state: GameState, b: Permanent): boolean {
  return rules30<Dc30>(state, 'bdc30').some(([w, r]) => any30(state, w, b, r.w) && defCond(state, b, state.active, r) !== !!r.unless);
}
/** Blocca come se l'attaccante non avesse volare / il blocco fosse da STAPpata. */
export const asReach30 = (state: GameState, b: Permanent, a: Permanent) => rules30<{ b: G30[]; a: string }>(state, 'reach30').some(([w, r]) => any30(state, w, b, r.b) && permSpec18(a, r.a));
export const tapBlock30 = (state: GameState | undefined, b: Permanent) => !!state && rules30<{ b: G30[] }>(state, 'tapBlk30').some(([w, r]) => any30(state, w, b, r.b));
/** I passaterra non contano (Staff of the Ages, Street Savvy). */
export const noWalk30 = (state: GameState, b: Permanent) => rules30<{ b: G30[] }>(state, 'noWalk30').some(([w, r]) => any30(state, w, b, r.b));
export const blockExtra30 = (state: GameState, b: Permanent): number => rules30<{ n: number; cnt?: Cnt29 }>(state, 'blkX30', b.controller).filter(([w]) => w === b).reduce((s, [w, r]) => s + r.n * (r.cnt ? evalFor29(state, w.controller, r.cnt, w.obj) : 1), 0);
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/\bblock/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^(.+?) can block (.+?) as though (?:it|they) had reach$/.exec(l))) { const b = grp30(m[1]); const a = desc29(m[2]); return b && a ? x30(script, 'reach30', { b, a }) : false; }
  if (/^~ can block creatures with shadow as though they didn't have shadow$/.test(l)) { (script.statics.w9 ??= {}).blkShadow23 = true; return true; }
  if ((m = /^(Tapped .+?) can block as though they were untapped$/.exec(l))) { const b = grp30(m[1]); return b ? x30(script, 'tapBlk30', { b }) : false; }
  if (/^Creatures with landwalk abilities can be blocked as though they didn't have those abilities$/.test(l)) return x30(script, 'noWalk30', { b: ALL });
  if (/^~ can block creatures with landwalk abilities as though they didn't have those abilities$/.test(l)) return x30(script, 'noWalk30', { b: [{ k: 'self' }] });
  if ((m = /^~ can block an additional ([a-z-]+) creatures each combat$/.exec(l)) && num30(m[1])) return x30(script, 'blkX30', { n: num30(m[1]) });
  if ((m = /^~ can block an additional creature each combat for each (.+)$/.exec(l))) { const c = count29(m[1]); return c ? x30(script, 'blkX30', { n: 1, cnt: c }) : false; }
  return false;
});

// ---------------------------------------------------------------------------------------------
// Chi non può attaccare chi
// ---------------------------------------------------------------------------------------------

/** Una condizione che guarda il giocatore attaccato (o che attacca). */
interface Dc30 { w: G30[]; k?: 'ctl' | 'more' | 'owner' | 'again' | 'cast' | 'arboria' | 'most' | 'none'; sp?: string; unless?: boolean; me?: 'you' | 'pw' | 'both'; c?: string; lt?: Cnt29; fight?: boolean; ctlCast?: boolean }
function defCond(state: GameState, a: Permanent, d: PlayerId, r: Dc30): boolean {
  const n = (p: PlayerId, sp: string) => state.battlefield.filter((x) => x.controller === p && sp.split(/ or (?!greater\b|less\b)/).some((s) => permSpec18(x, s))).length;
  switch (r.k) {
    case 'ctl': return n(d, r.sp!) > 0;
    case 'more': return n(a.controller, r.sp!) > n(d, r.sp!);
    case 'owner': return d === a.obj.owner;
    case 'again': { const v = a.x11?.atkP30 as { t: number; p: PlayerId[] } | undefined; return v?.t === state.turn && v.p.includes(d); }
    case 'arboria': return !((st11(state).act30 as Record<number, number> | undefined)?.[d] === lastTurn30(state, d) && lastTurn30(state, d) >= 0);
  }
  return true;
}
const more30 = (s: string) => /^you control more (creatures|lands) than (?:defending|attacking) player$/.exec(s)?.[1].slice(0, -1);
function atkLine(l: string): Dc30[] | undefined {
  let m: RegExpExecArray | null;
  if ((m = /^(.+?) can't attack (unless|if) (.+)$/.exec(l))) {
    const w = grp30(m[1]);
    if (!w) return undefined;
    const unless = m[2] === 'unless' ? { unless: true } : {};
    let q: RegExpExecArray | null;
    if ((q = /^defending player controls an? (.+)$/.exec(m[3]))) { const sp = desc29(q[1].replace(/^enchantment or an enchanted permanent$/, 'enchantment or enchanted permanent')); return sp ? [{ w, k: 'ctl', sp, ...unless }] : undefined; }
    if (more30(m[3]) && unless.unless) return [{ w, k: 'more', sp: more30(m[3]), unless: true }];
    return undefined;
  }
  if ((m = /^(.+?) can't attack (?:its|their) owner(?: or (?:planeswalkers|a permanent) (?:its|their) owner controls)?$/.exec(l))) { const w = grp30(m[1]); return w && [{ w, k: 'owner' }]; }
  if ((m = /^(.+?) can't attack a player it has already attacked this turn$/.exec(l))) { const w = grp30(m[1]); return w && [{ w, k: 'again' }]; }
  if ((m = /^(.+?) can't attack you( or planeswalkers you control)?$/.exec(l))) { const w = grp30(m[1].replace(/ that's enchanted by an? Aura you control$/, ' enchanted by an Aura you control')); return w && [{ w, me: m[2] ? 'both' : 'you' }]; }
  if (/^Creatures with power greater than the number of cards in your hand can't attack$/.test(l)) return [{ w: ALL, lt: count29('the number of cards in your hand')! }];
  if (/^Creatures can't attack a player unless that player cast a spell or put a nontoken permanent onto the battlefield during their last turn$/.test(l)) return [{ w: ALL, k: 'arboria' }];
  if ((m = /^Except for (creatures named ~) and (.+?), (creatures you control) can't attack$/.exec(l))) { const d = desc29(m[2]); return d ? [{ w: [{ k: 'grp', who: 'you', sp: 'creature' }], sp: `~|${d}`, k: 'none' }] : undefined; }
  if (/^Creatures that attacked during their controller's last turn can't attack$/.test(l)) return [{ w: ALL, c: 'attLast' }];
  if (/^Each opponent who cast a spell this turn can't attack with creatures$/.test(l)) return [{ w: [{ k: 'grp', who: 'opp', sp: 'creature' }], ctlCast: true }];
  return undefined;
}
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/can't (?:attack|block)/.test(line) || /this turn, |until/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^(.+?) can't block (unless|if) (.+)$/.exec(l))) {
    const w = grp30(m[1]);
    const sp = more30(m[3]);
    if (w && sp && m[2] === 'unless') return x30(script, 'bdc30', { w, k: 'more', sp, unless: true });
    return false;
  }
  if ((m = /^(.+?) can't block, and they (can't attack you(?: or planeswalkers you control)?)$/.exec(l))) { const b = grp30(m[1]); const a = atkLine(`${m[1]} ${m[2]}`); if (!b || !a) return false; x30(script, 'blk30', { b, a: ALL }); for (const r of a) x30(script, 'atk30', r); return true; }
  if ((m = /^(.+?) can't attack you or block creatures you control$/.exec(l))) { const w = grp30(m[1]); if (!w) return false; x30(script, 'atk30', { w, me: 'you' }); return x30(script, 'blk30', { b: w, a: [{ k: 'grp', who: 'you', sp: 'creature' }] }); }
  const rs = atkLine(l);
  if (!rs) return false;
  for (const r of rs) x30(script, 'atk30', r);
  return true;
});
/** `a` può attaccare `d` (o un suo planeswalker)? */
export function attackOk30(state: GameState, a: Permanent, d: PlayerId, pw?: number): boolean {
  if (pw === undefined && !attack31(state, a, d)) return false;
  for (const [w, r] of rules30<Dc30>(state, 'atk30')) {
    if (!any30(state, w, a, r.w)) continue;
    if (r.me && (d !== w.controller || (r.me === 'you' && pw !== undefined))) continue;
    if (r.lt && power(a) <= evalFor29(state, w.controller, r.lt, w.obj)) continue;
    if (r.ctlCast && !(state.castsThisTurn?.[a.controller] ?? 0)) continue;
    if (r.c === 'attLast' && !attLast30(state, a)) continue;
    if (r.k === 'none') { const [, sp] = r.sp!.split('|'); if (a.obj.card.name === w.obj.card.name || permSpec18(a, sp)) continue; return false; }
    if (r.k && defCond(state, a, d, r) === !!r.unless) continue;
    return false;
  }
  if (pw !== undefined && rules30<{ c: string }>(state, 'noPwA30').some(([w, r]) => w.obj.id === pw && gate9Open(state, w.controller, r.c, w))) return false;
  // Rapidità solo contro certi giocatori (Frenzied Saddlebrute).
  if (a.enteredTurn === state.turn && !hasKw(a.obj, 'haste') && !hasteFor(state, a, d)) return false;
  if (hasKw(a.obj, 'defender') && defOnly30(state, a) && !defOk30(state, a, d)) return false;
  return true;
}
const attLast30 = (state: GameState, a: Permanent) => { const t = lastTurn30(state, a.controller); return t >= 0 && (a.x11?.att17 === t || a.x11?.attP30 === t); };
interface Haste30 { w: G30[]; opp?: boolean }
const hasteFor = (state: GameState, a: Permanent, d: PlayerId) => rules30<Haste30>(state, 'hast30').some(([w, r]) => any30(state, w, a, r.w) && (!r.opp || d !== w.controller)) || !rules30(state, 'hast30').length;
/** Può attaccare anche se è appena entrata (almeno qualcuno). */
export const asHaste30 = (state: GameState, a: Permanent) => opponents(state, a.controller).some((q) => rules30<Haste30>(state, 'hast30').some(([w, r]) => any30(state, w, a, r.w) && (!r.opp || q.id !== w.controller)));
/** Weathered Sentinels: attacca chi l'ha attaccato nel suo ultimo turno come se non avesse difensore. */
const defOnly30 = (state: GameState, a: Permanent) => rules30(state, 'defAtk30').some(([w]) => w === a);
const defOk30 = (state: GameState, a: Permanent, d: PlayerId) => ((st11(state).atkMe30 as Record<string, number> | undefined)?.[`${d}>${a.controller}`] ?? -1) === lastTurn30(state, d);
export const asNoDef30 = (state: GameState, a: Permanent) => defOnly30(state, a) && opponents(state, a.controller).some((q) => defOk30(state, a, q.id));
defineFirstLine((script, line, isSpell) => {
  if (isSpell) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if (/^All creatures can attack your opponents and planeswalkers your opponents control as though those creatures had haste$/.test(l)) return x30(script, 'hast30', { w: ALL, opp: true });
  if ((m = /^(.+?) can attack as though (?:it|they) had haste$/.exec(l))) { const w = grp30(m[1]); return w ? x30(script, 'hast30', { w }) : false; }
  if (/^~ can attack players who attacked you during their last turn as though it didn't have defender$/.test(l)) return x30(script, 'defAtk30', {});
  return false;
});

// ---------------------------------------------------------------------------------------------
// L'insieme degli attaccanti e dei bloccanti
// ---------------------------------------------------------------------------------------------

type Set30 = { k: 'alone' | 'two' | 'gp' | 'also' | 'notAlone' | 'max' | 'pwMax' | 'all' | 'with' | 'each' | 'most' | 'every' | 'war'; n?: number; sp?: string; on?: 'a' | 'b'; c?: string; w?: G30[]; me?: boolean };
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/\b(?:attacks?|blocks?)\b/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const add = (r: Set30) => x30(script, 'set30', r);
  if (/^~ can only attack alone$/.test(l)) return add({ k: 'alone' });
  if ((m = /^~ can't (attack|block) unless (.+?) also (?:attacks?|blocks?)$/.exec(l) ?? /^~ can't (attack|block) unless (at least two other creatures) (?:attack|block)$/.exec(l))) {
    const on = m[1] === 'attack' ? 'a' : 'b';
    if (m[2] === 'at least two other creatures') return add({ k: 'two', on });
    if (m[2] === 'a creature with greater power') return add({ k: 'gp', on });
    const sp = desc29(m[2].replace(/^an? /, ''));
    return sp ? add({ k: 'also', on, sp }) : false;
  }
  if ((m = /^~ can't attack alone unless (.+)$/.exec(l))) { const c = cond18(m[1]); return c ? add({ k: 'notAlone', c, on: 'a' }) : false; }
  if ((m = /^No more than (\w+) creatures? can (attack|block) each combat$/.exec(l)) && num30(m[1])) return add({ k: 'max', n: num30(m[1]), on: m[2] === 'attack' ? 'a' : 'b' });
  if (/^No more than one creature can attack ~ each combat$/.test(l)) return add({ k: 'pwMax', n: 1 });
  if (/^If ~ attacks, all creatures you control attack if able$/.test(l)) return add({ k: 'all' });
  if (/^If a creature you control attacks, ~ also attacks if able$/.test(l)) return add({ k: 'with' });
  if (/^If a creature an opponent controls attacks, all creatures that opponent controls attack if able$/.test(l)) return add({ k: 'war' });
  if ((m = /^If (an? .+?) attacks, all (.+?) attack if able$/.exec(l))) { const a = grp30(m[1].replace(/^an? /, '').replace(/^creature with an? ([a-z]+) counter on it$/, 'Creatures with $1 counters on them')); const b = grp30(cap30(m[2])); return a && b && JSON.stringify(a) === JSON.stringify(b) ? add({ k: 'every', w: a }) : false; }
  if (/^Each opponent must attack with at least one creature each combat if able$/.test(l)) return add({ k: 'each' });
  if (/^Each opponent must attack you or a planeswalker you control with at least one creature each combat if able$/.test(l)) return add({ k: 'each', me: true });
  if ((m = /^~ attacks an opponent with the most life among your opponents each combat if able(?: unless (.+))?$/.exec(l))) { const c = m[1] ? cond18(m[1]) : undefined; if (m[1] && !c) return false; script.statics.mustAttack = !c || undefined; return add({ k: 'most', ...(c && { c }) }); }
  if (/^All creatures attack enchanted creature's controller each combat if able$/.test(l)) return add({ k: 'every', w: ALL, sp: 'hostCtl' });
  return false;
});
const bad = (state: GameState, p: PlayerId, t: string) => { if (state.players[p].isHuman) throw new IllegalAction(t); };
/** Può attaccare almeno un avversario, senza pagare? */
export const canAttack30 = (state: GameState, a: Permanent, ok: (d: PlayerId) => boolean) => opponents(state, a.controller).some((q) => ok(q.id) && !taxes(state, 'attack', a, q.id, undefined).length) && !rules30<Set30>(state, 'set30', a.controller).some(([w, r]) => w === a && ['alone', 'two', 'gp', 'also', 'notAlone'].includes(r.k) && r.on !== 'b') && !rules30<Set30>(state, 'set30').some(([, r]) => r.k === 'max' && r.on === 'a');
/** Corregge (IA) o rifiuta (umano) l'attacco dichiarato. `legal` = chi può attaccare; `ok` = può attaccare quel giocatore. */
export function attackSet30(state: GameState, player: PlayerId, as0: Attack[], legal: Permanent[], ok: (a: Permanent, d: PlayerId) => boolean): Attack[] {
  let as = [...as0];
  const rs = rules30<Set30>(state, 'set30');
  if (!rs.length) return as;
  const P = (id: number) => findPerm(state, id)!;
  const free = (x: Permanent) => !as.some((a) => a.attacker === x.obj.id);
  const defFor = (x: Permanent, pref?: PlayerId) => (pref !== undefined && ok(x, pref) ? pref : opponents(state, player).find((q) => ok(x, q.id) && !taxes(state, 'attack', x, q.id, undefined).length)?.id);
  const force = (x: Permanent, why: Permanent, pref?: PlayerId) => {
    const d = defFor(x, pref);
    if (d === undefined || taxes(state, 'attack', x, d, undefined).length) return;
    bad(state, player, `${nm(state, x.obj)} deve attaccare se può (${nm(state, why.obj)}).`);
    as.push({ attacker: x.obj.id, defender: d });
  };
  for (const [w, r] of rs) {
    if (r.k === 'all' && w.controller === player && as.some((a) => a.attacker === w.obj.id)) for (const x of legal) if (free(x)) force(x, w, as[0]?.defender);
    if (r.k === 'with' && w.controller === player && as.length && legal.includes(w) && free(w)) force(w, w, as[0].defender);
    if (r.k === 'war' && w.controller !== player && as.length) for (const x of legal) if (free(x)) force(x, w, as[0].defender);
    if (r.k === 'every' && r.sp === 'hostCtl') {
      const h = w.attachedTo !== undefined ? findPerm(state, w.attachedTo) : undefined;
      if (h && h.controller !== player) for (const x of legal) if (ok(x, h.controller) && !taxes(state, 'attack', x, h.controller, undefined).length) {
        const a = as.find((y) => y.attacker === x.obj.id);
        if (a?.defender === h.controller) continue;
        bad(state, player, `${nm(state, x.obj)} deve attaccare ${state.players[h.controller].name} se può.`);
        if (a) { a.defender = h.controller; a.planeswalker = undefined; } else as.push({ attacker: x.obj.id, defender: h.controller });
      }
    } else if (r.k === 'every' && as.some((a) => any30(state, w, P(a.attacker), r.w!))) for (const x of legal) if (free(x) && any30(state, w, x, r.w!)) force(x, w, as[0].defender);
    if (r.k === 'each' && w.controller !== player && !as.some((a) => !r.me || a.defender === w.controller)) {
      const x = [...legal].filter((y) => free(y) && (!r.me || (ok(y, w.controller) && !taxes(state, 'attack', y, w.controller, undefined).length))).sort((a, b) => permValue0(a) - permValue0(b))[0];
      if (x) force(x, w, r.me ? w.controller : undefined);
      else if (r.me) { const a = as.find((y) => ok(P(y.attacker), w.controller) && !taxes(state, 'attack', P(y.attacker), w.controller, undefined).length); if (a) { bad(state, player, `Devi attaccare ${state.players[w.controller].name} con almeno una creatura.`); a.defender = w.controller; a.planeswalker = undefined; } }
    }
    if (r.k === 'most' && w.controller === player && !(r.c && gate9Open(state, player, r.c, w)) && legal.includes(w)) {
      const top = Math.max(...opponents(state, player).map((q) => q.life));
      const ds = opponents(state, player).filter((q) => q.life === top && ok(w, q.id) && !taxes(state, 'attack', w, q.id, undefined).length);
      const a = as.find((y) => y.attacker === w.obj.id);
      if (!ds.length || (a && ds.some((q) => q.id === a.defender))) continue;
      bad(state, player, `${nm(state, w.obj)} deve attaccare l'avversario con più punti vita.`);
      if (a) { a.defender = ds[0].id; a.planeswalker = undefined; } else as.push({ attacker: w.obj.id, defender: ds[0].id });
    }
    if (r.k === 'pwMax') { const xs = as.filter((a) => a.planeswalker === w.obj.id); if (xs.length > r.n!) { bad(state, player, `Al massimo una creatura può attaccare ${nm(state, w.obj)}.`); for (const a of xs.slice(r.n!)) a.planeswalker = undefined; } }
  }
  // Massimo di attaccanti: restano i più forti.
  const max = Math.min(...rs.filter(([, r]) => r.k === 'max' && r.on === 'a').map(([, r]) => r.n!));
  if (as.length > max) { bad(state, player, `Al massimo ${max} ${max === 1 ? 'creatura può' : 'creature possono'} attaccare in ogni combattimento.`); as = [...as].sort((a, b) => power(P(b.attacker)) - power(P(a.attacker))).slice(0, max); }
  // "Può attaccare solo da sola": l'IA la manda da sola se è la più forte, altrimenti la tiene ferma.
  const solo = as.filter((a) => rs.some(([w, r]) => r.k === 'alone' && w.obj.id === a.attacker));
  if (solo.length && as.length > 1) {
    bad(state, player, `${nm(state, P(solo[0].attacker).obj)} può attaccare solo da sola.`);
    const rest = as.filter((a) => !solo.includes(a));
    as = !rest.length || power(P(solo[0].attacker)) >= rest.reduce((s, a) => s + power(P(a.attacker)), 0) ? [solo[0]] : rest;
  }
  for (let again = true; again; ) {
    again = false;
    for (const [w, r] of rs) if (as.some((a) => a.attacker === w.obj.id) && r.on !== 'b' && !together(state, w, r, as.map((a) => P(a.attacker)))) { bad(state, player, `${nm(state, w.obj)} non può attaccare così.`); as = as.filter((a) => a.attacker !== w.obj.id); again = true; }
  }
  return as;
}
/** La creatura `w` può stare in questo insieme di attaccanti (o bloccanti)? */
function together(state: GameState, w: Permanent, r: Set30, set: Permanent[]): boolean {
  const others = set.filter((x) => x !== w);
  switch (r.k) {
    case 'two': return others.length >= 2;
    case 'gp': return others.some((x) => power(x) > power(w));
    case 'also': return others.some((x) => r.sp!.split(/ or (?!greater\b|less\b)/).some((s) => permSpec18(x, s)));
    case 'notAlone': return others.length > 0 || gate9Open(state, w.controller, r.c!, w);
  }
  return true;
}
export function blockSet30(state: GameState, player: PlayerId, bs0: Block[]): Block[] {
  let bs = [...bs0];
  const P = (id: number) => findPerm(state, id);
  const rs = rules30<Set30>(state, 'set30');
  const who = () => [...new Set(bs.map((b) => b.blocker))];
  const max = Math.min(...rs.filter(([, r]) => r.k === 'max' && r.on === 'b').map(([, r]) => r.n!)) - new Set(state.blocks.map((b) => b.blocker)).size;
  if (who().length > max) { bad(state, player, `Al massimo ${Math.max(0, max)} creature possono ancora bloccare in questo combattimento.`); const keep = new Set(who().slice(0, Math.max(0, max))); bs = bs.filter((b) => keep.has(b.blocker)); }
  for (let again = true; again; ) {
    again = false;
    for (const [w, r] of rs) if (r.on === 'b' && who().includes(w.obj.id) && !together(state, w, r, who().map(P).filter((x): x is Permanent => !!x))) { bad(state, player, `${nm(state, w.obj)} non può bloccare così.`); bs = bs.filter((b) => b.blocker !== w.obj.id); again = true; }
  }
  for (const a of state.attacks.filter((x) => x.defender === player)) {
    const atk = P(a.attacker);
    if (!atk) continue;
    const mine = bs.filter((b) => b.attacker === a.attacker);
    const all = creaturesOf(state, player);
    for (const [w, r] of rules30<{ n?: number; all?: boolean; exact?: number }>(state, 'minB30')) if (w === atk && mine.length && (r.all ? all.some((c) => !mine.some((b) => b.blocker === c.obj.id)) : mine.length < r.n!)) { bad(state, player, r.all ? `${nm(state, atk.obj)} può essere bloccata solo da tutte le tue creature insieme.` : `${nm(state, atk.obj)} può essere bloccata solo da ${r.n} o più creature.`); bs = bs.filter((b) => b.attacker !== a.attacker); }
    // "Must be blocked by X if able".
    for (const [w, r] of rules30<{ by: string; n?: number; one?: boolean }>(state, 'mbBy30')) {
      if (w !== atk) continue;
      const cur = bs.filter((b) => b.attacker === a.attacker).map((b) => P(b.blocker)!);
      const okBy = (x: Permanent) => r.by.split(/ or (?!greater\b|less\b)/).some((s) => permSpec18(x, s));
      const need = (r.n ?? 1) - cur.filter(okBy).length;
      if (r.one && cur.length > 1) { bad(state, player, `${nm(state, atk.obj)} va bloccata da una sola creatura.`); bs = bs.filter((b) => b.attacker !== a.attacker || b.blocker === cur[0].obj.id); }
      if (need <= 0) continue;
      const can = all.filter((c) => okBy(c) && !cur.includes(c) && !bs.some((b) => b.blocker === c.obj.id) && CAN(c, atk, state)).sort((x, y) => permValue0(x) - permValue0(y));
      if (can.length < need) continue;
      bad(state, player, `${nm(state, atk.obj)} deve essere bloccata ${r.n && r.n > 1 ? `da ${r.n} o più creature` : 'da una creatura adatta'}, se possibile.`);
      for (const c of can.slice(0, need)) bs.push({ blocker: c.obj.id, attacker: a.attacker });
    }
  }
  return blockPay(state, player, bs);
}
let CAN: (b: Permanent, a: Permanent, state: GameState) => boolean = () => false;
export const setCanBlock30 = (f: typeof CAN): void => { CAN = f; };
/** "All Walls able to block ~ do so": solo loro. */
export const lureFor30 = (state: GameState, a: Permanent, b: Permanent) => { const rs = rules30<{ sp?: string; kw?: string }>(state, 'lureSp30').filter(([w]) => w === a); return !rs.length || rs.some(([, r]) => (r.kw ? hasKw(b.obj, r.kw as 'flying') : permSpec18(b, r.sp!))); };
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/\bblock/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^~ can't be blocked except by ([a-z]+) or more creatures$/.exec(l)) && num30(m[1])) return x30(script, 'minB30', { n: num30(m[1]) });
  if (/^~ can't be blocked unless all creatures defending player controls block it$/.test(l)) return x30(script, 'minB30', { all: true });
  if (/^~ must be blocked by exactly one creature if able$/.test(l)) return x30(script, 'mbBy30', { by: 'creature', one: true });
  if ((m = /^~ must be blocked if able, and ~ must be blocked by (\w+) or more creatures if able$/.exec(l))) { (script.x11 ??= {}).mustBeBlocked14 = true; return x30(script, 'mbBy30', { by: 'creature', n: num30(m[1]) }); }
  if ((m = /^~ must be blocked by an? (.+?) if able$/.exec(l))) { const by = desc29(m[1]); return by ? x30(script, 'mbBy30', { by }) : false; }
  if ((m = /^All creatures with (flying) able to block ~ do so$/.exec(l))) { (script.x11 ??= {}).lure14 = true; return x30(script, 'lureSp30', { kw: m[1] }); }
  if ((m = /^All (.+?) able to block ~ do so$/.exec(l)) && m[1] !== 'creatures') { const sp = desc29(m[1]); if (!sp) return false; (script.x11 ??= {}).lure14 = true; return x30(script, 'lureSp30', { sp }); }
  return false;
});

// ---------------------------------------------------------------------------------------------
// Pagare per attaccare o bloccare
// ---------------------------------------------------------------------------------------------

interface Tax30 { w: G30[]; act: 'attack' | 'block' | 'both'; me?: 'you' | 'pw' | 'both'; mana?: string; cnt?: Cnt29; own?: boolean; life?: number; cost17?: Cost17[]; c?: string; bl?: G30[]; each?: boolean; tot31?: boolean }
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/\bunless\b/.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  let c: string | undefined;
  if ((m = /^As long as ([^,]+), (.+)$/.exec(l))) { c = cond18(m[1]); if (!c) return false; l = cap30(m[2]); }
  const B = c ? { c } : {};
  const add = (r: Tax30) => x30(script, 'tax30', { ...r, ...B });
  const MANA = '((?:\\{[^}]+\\})+)';
  const EACH = "(?: for each (?:of those creatures|(?:creature|green creature|black creature)s? they control that's attacking (?:you|a planeswalker you control)|blocking creature they control))?";
  const me = (s: string): Tax30['me'] => (s === 'you' ? 'you' : s === 'planeswalkers you control' ? 'pw' : 'both');
  if ((m = new RegExp(`^(.+?) can't attack (you|planeswalkers you control|you or planeswalkers you control) unless their controller pays ${MANA}${EACH}(?:, where X is (.+))?$`).exec(l))) {
    const w = grp30(m[1]);
    const cnt = m[4] ? count29(m[4]) : undefined;
    if (!w || (/\{X\}/.test(m[3]) !== !!cnt)) return false;
    return add({ w, act: 'attack', me: me(m[2]), mana: m[3].replace('{X}', '{1}'), ...(cnt && { cnt }) });
  }
  if ((m = new RegExp(`^(.+?) can't (attack|block|attack or block) unless (?:its|their) controller pays ${MANA}(?: for each (.+))?$`).exec(l))) {
    const w = grp30(m[1]);
    if (!w) return false;
    const act = m[2] === 'attack or block' ? 'both' : (m[2] as 'attack');
    if (m[4] === 'of those creatures' || !m[4]) return add({ w, act, mana: m[3] });
    const cnt = count29(m[4]);
    return cnt ? add({ w, act, mana: m[3], cnt }) : false;
  }
  if ((m = new RegExp(`^~ can't (attack|block|attack or block) unless you pay ${MANA}( for each \\+1/\\+1 counter on it)?$`).exec(l))) return add({ w: [{ k: 'self' }], act: m[1] === 'attack or block' ? 'both' : (m[1] as 'attack'), mana: m[2], ...(m[3] && { own: true }) });
  if ((m = new RegExp(`^~ can't block (.+?) unless you pay ${MANA}$`).exec(l))) { const bl = grp30(m[1]); return bl ? add({ w: [{ k: 'self' }], act: 'block', bl, mana: m[2] }) : false; }
  if ((m = new RegExp(`^~ can't be blocked unless defending player pays ${MANA} for each creature they control that's blocking it$`).exec(l))) return add({ w: ALL, act: 'block', bl: [{ k: 'self' }], mana: m[1] });
  if ((m = /^(.+?) can't block (.+?) unless their controller pays (\d+) life for each blocking creature they control$/.exec(l))) { const w = grp30(m[1]); const bl = grp30(m[2]); return w && bl ? add({ w, act: 'block', bl, life: Number(m[3]) }) : false; }
  if ((m = /^(.+?) can't attack unless their controller sacrifices a land of their choice for each (?:green|black|white|red|blue) creature they control that's attacking$/.exec(l))) { const w = grp30(m[1]); const e = extraCost29(['Sacrifice a land']); return w && e?.cost17 ? add({ w, act: 'attack', cost17: e.cost17 }) : false; }
  if ((m = /^~ can't (attack|block|attack or block) unless you (sacrifice .+|return .+|tap .+)$/.exec(l))) {
    const t = m[2].replace(/ not declared as an attacking or blocking creature this combat$/, '').replace(/to its owner's hand$/, "to its owner's hand");
    const e = extraCost29([cap30(t)]);
    if (/^tap /.test(t)) for (const q of e?.cost17 ?? []) q.other = true;
    return e?.cost17 ? add({ w: [{ k: 'self' }], act: m[1] === 'attack or block' ? 'both' : (m[1] as 'attack'), cost17: e.cost17 }) : false;
  }
  return false;
});
function taxes(state: GameState, act: 'attack' | 'block', x: Permanent, d: PlayerId, pw: number | undefined, vs?: Permanent): (readonly [Permanent, Tax30])[] {
  return rules30<Tax30>(state, 'tax30').filter(([w, r]) => (r.act === act || r.act === 'both') && any30(state, w, x, r.w) && !(r.me && (d !== w.controller || (r.me === 'you' && pw !== undefined) || (r.me === 'pw' && pw === undefined))) && !(r.bl && !(vs && any30(state, w, vs, r.bl))) && !(r.c && !gate9Open(state, w.controller, r.c, w)) && (!r.own || (x.counters ?? 0) > 0));
}
/** Paga (se può) tutte le tasse di una lista; ritorna quali creature restano. */
function settleTax(state: GameState, player: PlayerId, items: { x: Permanent; t: (readonly [Permanent, Tax30])[] }[]): Set<Permanent> {
  const cut = new Set<Permanent>();
  const human = state.players[player].isHuman;
  const taxed = items.filter((i) => i.t.length).sort((a, b) => power(b.x) - power(a.x));
  // L'IA non sacrifica terre o permanenti per attaccare o bloccare.
  for (const i of taxed) if (!human && i.t.some(([, r]) => r.cost17)) cut.add(i.x);
  const cost = (is: typeof taxed): { c: ManaCost; life: number } => {
    const c: ManaCost = { generic: 0, pips: [] };
    let life = 0;
    for (const i of is) for (const [w, r] of i.t) {
      const k = r.tot31 ? allCtr31(i.x) : r.own ? Math.max(0, i.x.counters ?? 0) : r.cnt ? evalFor29(state, w.controller, r.cnt, w.obj) : 1;
      if (r.mana) { const q = parseCost(r.mana); for (let j = 0; j < k; j++) { c.generic += q.generic; c.pips.push(...q.pips); } }
      life += r.life ?? 0;
    }
    return { c, life };
  };
  let on = taxed.filter((i) => !cut.has(i.x));
  for (;;) {
    if (!on.length) return cut;
    const { c, life } = cost(on);
    // Il mana ibrido Phyrexiano si paga col mana o, se manca, con 2 punti vita.
    const phy = c.pips.filter((p) => p.length === 1);
    void phy;
    const plan = c.generic || c.pips.length ? planPayment(state, player, c) : undefined;
    const c17 = on.flatMap((i) => i.t.flatMap(([w, r]) => (r.cost17 ? [{ w: i.x, c: r.cost17 }] : [])));
    const ab = { cost17: c17.flatMap((q) => q.c) } as ActivatedAbility;
    if ((plan || !(c.generic || c.pips.length)) && state.players[player].life > life && (!c17.length || costOk28(state, player, on[0].x, ab))) {
      if (plan) { pay(state, player, plan); log(state, `${state.players[player].name} paga per ${on.map((i) => nm(state, i.x.obj)).join(', ')}.`, player); }
      if (life) { state.players[player].life -= life; vita32(state, player, life); log(state, `${state.players[player].name} paga ${life} punti vita.`, player); }
      for (const q of c17) payCost28(state, player, q.w, { cost17: q.c } as ActivatedAbility);
      return cut;
    }
    if (human) throw new IllegalAction('Non puoi pagare quello che serve per attaccare o bloccare così.');
    cut.add(on[on.length - 1].x);
    on = on.slice(0, -1);
  }
}
export function attackPay30(state: GameState, player: PlayerId, as: Attack[]): Attack[] {
  if (!x11Perms(state, 'tax30').length) return as;
  const cut = settleTax(state, player, as.map((a) => { const x = findPerm(state, a.attacker)!; return { x, t: taxes(state, 'attack', x, a.defender, a.planeswalker) }; }));
  return as.filter((a) => !cut.has(findPerm(state, a.attacker)!) && findPerm(state, a.attacker));
}
function blockPay(state: GameState, player: PlayerId, bs: Block[]): Block[] {
  if (!x11Perms(state, 'tax30').length || !bs.length) return bs;
  const cut = settleTax(state, player, bs.map((b) => { const x = findPerm(state, b.blocker)!; return { x, t: taxes(state, 'block', x, player, undefined, findPerm(state, b.attacker)) }; }));
  return bs.filter((b) => !cut.has(findPerm(state, b.blocker)!) && findPerm(state, b.blocker));
}
/** Dopo la dichiarazione: chi ha attaccato chi, in che turno. */
export function attacked30(state: GameState, player: PlayerId, as: Attack[]) {
  const s = st11(state);
  const m = (s.atkMe30 ??= {}) as Record<string, number>;
  for (const a of as) {
    const x = findPerm(state, a.attacker);
    if (a.planeswalker === undefined) m[`${player}>${a.defender}`] = state.turn;
    if (!x) continue;
    if (a.planeswalker === undefined) { const v = x.x11?.atkP30 as { t: number; p: PlayerId[] } | undefined; bag(x).atkP30 = { t: state.turn, p: [...(v?.t === state.turn ? v.p : []), a.defender] }; }
    if (x.x11?.attP30 !== state.turn) { bag(x).attPP30 = x.x11?.attP30; bag(x).attP30 = state.turn; }
  }
}
export function blocked30(state: GameState, bs: Block[]) { for (const b of bs) { const x = findPerm(state, b.blocker); if (x) bag(x).blkT30 = state.turn; } }

// ---------------------------------------------------------------------------------------------
// Condizioni che servono qui e non solo
// ---------------------------------------------------------------------------------------------

const NW = '(a|an|one|two|three|four|five|six|seven|eight|nine|ten|\\d+)';
defineCond<{ k: string; n?: number; a?: string; b?: string; g?: G30[]; cnt?: Cnt29 }>({
  id: 'st30',
  read: (c) => {
    let m: RegExpExecArray | null;
    if ((m = /^~ has an (even|odd) number of counters on it$/.exec(c))) return { k: 'par', a: m[1] };
    if ((m = new RegExp(`^there are ${NW} or more cards in exile$`).exec(c))) return { k: 'exile', n: num30(m[1]) };
    if ((m = new RegExp(`^there are ${NW} or more (.+?) (?:counters) among (.+?) you control$`).exec(c)) && !/different/.test(m[2])) { const g = grp30(`${cap30(m[3])} you control`); return g ? { k: 'ctrAmong', n: num30(m[1]), a: m[2], g } : undefined; }
    if ((m = new RegExp(`^there are ${NW} or more different kinds of counters among (.+?) you control$`).exec(c))) { const g = grp30(`${cap30(m[2])} you control`); return g ? { k: 'kinds', n: num30(m[1]), g } : undefined; }
    if (/^there's another creature on the battlefield$/.test(c)) return { k: 'otherCr' };
    if (/^(?:it|~) attacked during (?:your|its controller's) last turn$/.test(c)) return { k: 'attLast' };
    if (/^~ attacked or blocked this turn$/.test(c)) return { k: 'atkBlk' };
    if (/^you have an enduring story$/.test(c)) return { k: 'story' };
    if ((m = /^~ has (?:a|an|one or more) (.+?) counters? on (?:it|~)$/.exec(c)) && /^(?:\+1\/\+1|-1\/-1|[a-z]+)$/.test(m[1])) return { k: 'ctr', a: m[1], n: 1 };
    if ((m = new RegExp(`^(?:~|it) has ${NW} or (more|fewer) (.+?) counters on (?:it|~)$`).exec(c))) return { k: m[2] === 'more' ? 'ctr' : 'ctrLe', a: m[3], n: num30(m[1]) };
    if ((m = new RegExp(`^there (?:is|are) exactly ${NW} (.+?) counters? on (?:it|~)$`).exec(c))) return { k: 'ctrEq', a: m[2], n: num30(m[1]) };
    if ((m = new RegExp(`^there are ${NW} or more permanents named ~ on the battlefield$`).exec(c))) return { k: 'named', n: num30(m[1]) };
    if ((m = new RegExp(`^you control ${NW} or more permanents named ~$`).exec(c))) return { k: 'namedMine', n: num30(m[1]) };
    if ((m = /^you control (?:an? )?(?:creature|permanent) named (.+?)(?: or a permanent named (.+))?$/.exec(c))) return { k: 'nm', a: m[1], b: m[2] };
    if ((m = /^you control another (.+) or an? ([A-Z][a-z]+)$/.exec(c))) { const a = desc29(m[1]); const b = desc29(m[2]); return a && b ? { k: 'otherOr', a, b } : undefined; }
    if ((m = /^an opponent controls (.+?) with (flying|trample|first strike) not named ~$/.exec(c))) return { k: 'oppKw', a: m[2] };
    if (/^an opponent's life total is less than half their starting life total$/.test(c)) return { k: 'oppHalf' };
    if (/^an opponent has cast a spell this turn$/.test(c)) return { k: 'oppCast' };
    if (/^you've cast a spell this turn$/.test(c)) return { k: 'youCast' };
    if (/^you control a permanent of each color$/.test(c)) return { k: 'each5' };
    if ((m = new RegExp(`^there are ${NW} or more unlocked doors among Rooms you control$`).exec(c))) return { k: 'doors', n: num30(m[1]) };
    if (/^there are no cards in your library$/.test(c)) return { k: 'lib0' };
    if (/^~ is face down$/.test(c)) return { k: 'fd' };
    if (/^this is an extra turn$/.test(c)) return { k: 'xturn' };
    if (/^~'s power is (even|odd)$/.test(c)) return { k: 'pow', a: /even/.test(c) ? 'even' : 'odd' };
    if ((m = /^~ is enchanted by exactly (one|two) Auras?$/.exec(c))) return { k: 'auras', n: num30(m[1]) };
    if (/^~ is enchanted, equipped, and has a counter on it$/.test(c)) return { k: 'kosei' };
    if (/^another player controls ~$/.test(c)) return undefined;
    if ((m = /^the top card of your library is (?:an? )?(.+?)(?: card)?$/.exec(c))) { const sp = /^(?:white|blue|black|red|green)$/.test(m[1]) ? m[1] : desc29(m[1]); return sp ? { k: 'top', a: sp } : undefined; }
    if ((m = new RegExp(`^${NW} or more creatures are blocking (?:it|~)$`).exec(c))) return { k: 'blkBy', n: num30(m[1]) };
    if ((m = new RegExp(`^there are fewer than ${NW} cards in your graveyard$`).exec(c))) return { k: 'gyLt', n: num30(m[1]) };
    if ((m = new RegExp(`^${NW} or more nonland permanents entered the battlefield under your control this turn$`).exec(c))) return { k: 'nlE', n: num30(m[1]) };
    if ((m = new RegExp(`^you control ${NW} or more permanents you don't own$`).exec(c))) return { k: 'notOwn', n: num30(m[1]) };
    if ((m = new RegExp(`^there are ${NW} or more lore counters among Sagas you control$`).exec(c))) return { k: 'lore', n: num30(m[1]) };
    if ((m = /^there are exactly two permanents named ~ on the battlefield$/.exec(c))) return { k: 'namedEq', n: 2 };
    if ((m = /^an Equipment named (.+?) is attached to a creature you control$/.exec(c))) return { k: 'eqNamed', a: m[1] };
    if ((m = /^an opponent controls (two) or more creatures$/.exec(c))) return { k: 'oppCrOne', n: 2 };
    if ((m = new RegExp(`^you've rolled ${NW} or more dice this turn$`).exec(c))) return { k: 'dice', n: num30(m[1]) };
    if ((m = /^(?:~|it) (?:is|was) attacking a battle$|^~ attacked a battle this turn$/.exec(c))) return undefined;
    return undefined;
  },
  open: ({ state, player, r, perm }) => {
    const x = perm as Permanent | undefined;
    const me = state.players[player];
    const N = r.n ?? 0;
    switch (r.k) {
      case 'par': return !!x && (ctrs29(x, 'any') % 2 === 0) === (r.a === 'even');
      case 'exile': return state.players.reduce((s, q) => s + q.exile.length, 0) >= N;
      case 'ctrAmong': return !!x && state.battlefield.filter((y) => any30(state, x, y, r.g!)).reduce((s, y) => s + (r.a === 'lore' ? y.lore ?? 0 : ctrs29(y, r.a!)), 0) >= N;
      case 'lore': return state.battlefield.filter((y) => y.controller === player).reduce((s, y) => s + (y.lore ?? 0), 0) >= N;
      case 'kinds': { const ks = new Set<string>(); if (x) for (const y of state.battlefield) if (any30(state, x, y, r.g!)) { if ((y.counters ?? 0) > 0) ks.add('+1/+1'); if ((y.counters ?? 0) < 0) ks.add('-1/-1'); if (y.stun) ks.add('stun'); if (y.loyalty) ks.add('loyalty'); for (const [k, v] of Object.entries(y.named ?? {})) if (v > 0) ks.add(k); } return ks.size >= N; }
      case 'otherCr': return state.battlefield.some((y) => y.obj.id !== x?.obj.id && isCreature(y.obj));
      case 'attLast': return !!x && 'tapped' in x && attLast30(state, x);
      case 'atkBlk': return !!x && (x.x11?.attP30 === state.turn || x.x11?.blkT30 === state.turn);
      case 'story': return !!me.x11?.story30;
      case 'ctr': return !!x && ctrs29(x, r.a!) >= N;
      case 'ctrLe': return !!x && ctrs29(x, r.a!) <= N;
      case 'ctrEq': return !!x && ctrs29(x, r.a!) === N;
      case 'named': case 'namedEq': { const k = state.battlefield.filter((y) => y.obj.card.name === x?.obj.card.name).length; return r.k === 'named' ? k >= N : k === N; }
      case 'namedMine': return state.battlefield.filter((y) => y.controller === player && y.obj.card.name === x?.obj.card.name).length >= N;
      case 'nm': return state.battlefield.some((y) => y.controller === player && (y.obj.card.name === r.a || y.obj.card.name === r.b));
      case 'otherOr': return state.battlefield.some((y) => y.controller === player && ((y.obj.id !== x?.obj.id && permSpec18(y, r.a!)) || permSpec18(y, r.b!)));
      case 'oppKw': return state.battlefield.some((y) => y.controller !== player && isCreature(y.obj) && hasKw(y.obj, r.a as 'flying') && y.obj.card.name !== x?.obj.card.name);
      case 'oppHalf': return opponents(state, player).some((q) => q.life < 20);
      case 'oppCast': return opponents(state, player).some((q) => (state.castsThisTurn?.[q.id] ?? 0) > 0);
      case 'youCast': return (state.castsThisTurn?.[player] ?? 0) > 0;
      case 'each5': return ['W', 'U', 'B', 'R', 'G'].every((c) => state.battlefield.some((y) => y.controller === player && colorsOf(y.obj).includes(c as 'W')));
      case 'doors': return state.battlefield.filter((y) => y.controller === player && isType(y.obj, 'Room')).reduce((s, y) => s + (y.obj.x11?.room20 ? 2 : 1), 0) >= N;
      case 'lib0': return me.library.length === 0;
      case 'fd': return !!x?.obj.faceDown;
      case 'xturn': return st11(state).xturn30 === state.turn;
      case 'pow': return !!x && (Math.abs(power(x)) % 2 === 0) === (r.a === 'even');
      case 'auras': return state.battlefield.filter((y) => y.attachedTo === x?.obj.id && isType(y.obj, 'Aura')).length === N;
      case 'kosei': return !!x && ctrs29(x, 'any') > 0 && ['Aura', 'Equipment'].every((t) => state.battlefield.some((y) => y.attachedTo === x.obj.id && isType(y.obj, t)));
      case 'top': return !!me.library[0] && permSpecCard(me.library[0], r.a!);
      case 'blkBy': return state.blocks.filter((b) => b.attacker === x?.obj.id).length >= N;
      case 'gyLt': return me.graveyard.length < N;
      case 'nlE': { const v = me.x11?.nlE23 as { t: number; n: number } | undefined; return v?.t === state.turn && v.n >= N; }
      case 'notOwn': return state.battlefield.filter((y) => y.controller === player && y.obj.owner !== player).length >= N;
      case 'eqNamed': return state.battlefield.some((y) => y.obj.card.name === r.a && y.attachedTo !== undefined && findPerm(state, y.attachedTo)?.controller === player);
      case 'oppCrOne': return opponents(state, player).some((q) => creaturesOf(state, q.id).length >= N);
      case 'dice': { const v = me.x11?.dice30 as { t: number; n: number } | undefined; return v?.t === state.turn && v.n >= N; }
    }
    return false;
  },
});
const permSpecCard = (o: import('../types.ts').CardObject, sp: string) => sp.split(/ or (?!greater\b|less\b)/).some((s) => permSpec18({ obj: o, controller: o.owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false }, s));

/** Regole sulla carta stessa con una condizione: "can't attack unless C", "doesn't untap … if C". */
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !line.startsWith('~ ')) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const add = (c0: string, not: boolean, g: string[]) => {
    const c = cond18(c0.replace(/^it('s| has| attacked)/, (_x, a) => (a === "'s" ? '~ is' : `~${a}`)));
    if (!c || c.includes('¦')) return false;
    return x30(script, 'st29', { w: [{ k: 'self' }], c: not ? (c.startsWith('not22:') ? c.slice(6) : `not22:${c}`) : c, g });
  };
  if ((m = /^~ can't (attack|block|attack or block) (unless|if) ([^,]+)$/.exec(l)) && !/defending player|also attack/.test(m[3])) return add(m[3], m[2] === 'unless', m[1].split(' or ').map((a) => `~ can't ${a}`));
  if ((m = /^~ can't (attack|block) during extra turns$/.exec(l))) return add("this is an extra turn", false, [`~ can't ${m[1]}`]);
  if ((m = /^~ attacks each combat if able unless (.+)$/.exec(l))) return add(m[1], true, ['~ attacks each combat if able']);
  if ((m = /^~ doesn't untap during your untap step (if|unless) (.+)$/.exec(l))) return add(m[2], m[1] === 'unless', ["~ doesn't untap during your untap step"]);
  return false;
});
defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  const m = /^~ attacks each combat if able(, can't be sacrificed,)? and (can't attack its owner(?: or planeswalkers its owner controls)?)$/.exec(l);
  return m ? [['~ attacks each combat if able.', ...(m[1] ? ["~ can't be sacrificed."] : []), `~ ${m[2]}.`]] : undefined;
});
/** Ondata 31: quanti segnalini di ogni tipo ha una creatura ("{X}, where X is the number of counters on that creature"). */
const allCtr31 = (x: Permanent): number => Math.abs(x.counters ?? 0) + Object.values(x.named ?? {}).reduce((n, v) => n + Math.max(0, v), 0) + (x.stun ?? 0);
