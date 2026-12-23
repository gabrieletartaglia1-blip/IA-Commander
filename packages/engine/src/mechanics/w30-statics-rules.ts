/**
 * Ondata 30, area "statics": regole del gioco cambiate da un permanente.
 *
 * - `tgt30`  chi non può essere bersagliato, e da cosa;
 * - `unt30`  quanti permanenti si STAPpano;
 * - `noCt30` niente segnalini;
 * - `die30`  invece di morire…;
 * - `lose30` perdere la partita, punti vita, guadagnare vita, pescare;
 * - `mana30` cosa producono le terre;
 * - `acts30` abilità attivate prese da altre carte.
 */
import { MANA32 } from './registry.ts';
import { toHand312 } from './w31-statics2-lib.ts';
import { cond18, grantOk19, normalizeText, scriptFor } from '../abilities.ts';
import type { CardScript, EquipBonus, ManaSymbol } from '../abilities.ts';
import type { Card } from '@iac/cards';
import {
  askOpt10, bag, castSpec16, exiledWith25, findPerm, gate9Open, hasSubtype, isCreature, isLand, isType, log, nm, permSpec18, permValue0, rng, saveRng, st11,
} from '../game.ts';
import { drawCards } from './draw.ts';
import { loseLife } from './life.ts';
import type { CardObject, GameState, Permanent, PlayerId, PlayerState } from '../types.ts';
import { defineEffect, defineFirstLine, defineRewrite, HOOKS30 } from './w30-reg-statics.ts';
import { any30, cap30, type G30, grp30, num30, rules30, x30 } from './w30-statics-lib.ts';
import { desc29 } from './w29-statics.ts';

// ---------------------------------------------------------------------------------------------
// Bersagli
// ---------------------------------------------------------------------------------------------

/** `sp`/`ab`: descrizione della magia / della fonte dell'abilità ('' = tutte), assente = non riguarda. */
interface Tgt30 { w: G30[]; opp?: boolean; sp?: string; ab?: string; c?: string }
const srcSpec = (s: string | undefined): string | undefined => (s === undefined || s === '' ? '' : /^(?:Aura|Sliver)$/.test(s) ? s : desc29(`${s} permanent`)?.replace(/ permanent\b/g, '') ?? (/^(?:non)?(?:white|blue|black|red|green)$/.test(s) ? s : undefined));
function tgtWhat(t0: string): { opp?: boolean; sp?: string; ab?: string }[] | undefined {
  let t = t0;
  let opp = false;
  if (/ your opponents control$/.test(t)) { opp = true; t = t.replace(/ your opponents control/g, ''); }
  const O = opp ? { opp } : {};
  const out: { opp?: boolean; sp?: string; ab?: string }[] = [];
  for (const p0 of t.split(/ or (?=(?:the )?(?:activated |triggered )?abilities\b)/)) {
    const p = p0.trim();
    let m: RegExpExecArray | null;
    if ((m = /^(?:(.+) )?spells$/.exec(p))) {
      const sp = (m[1] ?? '').split(' or ').map((x) => srcSpec(x));
      if (sp.some((x) => x === undefined)) return undefined;
      out.push({ ...O, sp: sp.join(' or ') });
    } else if ((m = /^(?:activated or triggered )?abilities(?: from (.+) sources)?$/.exec(p))) { const ab = srcSpec(m[1]); if (ab === undefined) return undefined; out.push({ ...O, ab }); } else return undefined;
  }
  return out.length ? out : undefined;
}
defineFirstLine((script: CardScript, line: string, isSpell: boolean) => {
  if (isSpell || !/can't be the targets? of/.test(line) || /[":]/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m = /^(.+?) can't be the targets? of (.+?)( unless it attacked or blocked this turn)?$/.exec(l);
  if (!m) return false;
  if (/graveyard/.test(m[1])) return false;
  const w = grp30(m[1]);
  // "spells that can target only Walls": in pratica nessuna magia di un mazzo Commander moderno; meglio non fingere.
  if (/that can target only/.test(m[2])) return false;
  const and = /^(.+?) and can't be enchanted by other Auras$/.exec(m[2]);
  const ts = tgtWhat(and ? and[1] : m[2]);
  if (!w || !ts) return false;
  let c: string | undefined;
  if (m[3]) { const k = cond18('~ attacked or blocked this turn'); if (!k) return false; c = `not22:${k}`; }
  // Contano magie e abilità insieme quando è solo "di spells or abilities": due regole.
  for (const t of ts) x30(script, 'tgt30', { w, ...t, ...(c && { c }) });
  if (and) x30(script, 'noAura30', { w });
  m = null;
  return true;
});
defineFirstLine((script, line, isSpell) => {
  if (isSpell) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if (/^~ can't be equipped$/.test(l)) return x30(script, 'noEq30', {});
  if ((m = /^(Enchanted (?:land|artifact|creature|permanent)) has indestructible and can't be enchanted by other Auras$/.exec(l))) { x30(script, 'st29', { w: [{ k: 'host' }], kws: ['indestructible'] }); return x30(script, 'noAura30', { w: [{ k: 'host' }] }); }
  // Antimalocchio ignorato.
  if ((m = /^(?:Your opponents and permanents your opponents control|Creatures your opponents control) with hexproof can be the targets of spells and abilities you control as though they didn't have hexproof$/.exec(l))) return x30(script, 'noHex30', { all: /^Your/.test(l), mine: true });
  if (/^Creatures your opponents control can be the targets of spells and abilities as though they didn't have hexproof\. Ward abilities of those creatures don't trigger$/.test(l)) return x30(script, 'noHex30', { ward: true });
  return false;
});
/** Il permanente si può bersagliare con questa fonte? */
export function targetOk30(state: GameState, player: PlayerId, x: Permanent, source: CardObject | undefined): boolean {
  if (!source) return true;
  const onField = !!findPerm(state, source.id);
  const isSpell = !onField && (isType(source, 'Instant') || isType(source, 'Sorcery') || isType(source, 'Aura') || !!source.bestowed);
  for (const [w, r] of rules30<Tgt30>(state, 'tgt30')) {
    if (r.opp && player === w.controller) continue;
    if (isSpell ? r.sp === undefined : r.ab === undefined) continue;
    const d = isSpell ? r.sp! : r.ab!;
    if (d && !castSpec16(source, d)) continue;
    if (!any30(state, w, x, r.w)) continue;
    if (r.c && !gate9Open(state, w.controller, r.c, w)) continue;
    return false;
  }
  if (isType(source, 'Aura') && isSpell && rules30<{ w: G30[] }>(state, 'noAura30').some(([w, r]) => any30(state, w, x, r.w))) return false;
  if (onField && isType(source, 'Equipment') && rules30(state, 'noEq30').some(([w]) => w === x)) return false;
  return true;
}
/** Antimalocchio che per questo giocatore non conta. */
export const noHex30 = (state: GameState, player: PlayerId, x: Permanent): boolean => rules30<{ all?: boolean; mine?: boolean }>(state, 'noHex30').some(([w, r]) => x.controller !== w.controller && (!r.mine || player === w.controller) && (!!r.all || isCreature(x.obj)));
export const noHexPl30 = (state: GameState, player: PlayerId, q: PlayerId): boolean => rules30<{ all?: boolean }>(state, 'noHex30', player).some(([, r]) => !!r.all && q !== player);
export const noWard30 = (state: GameState, x: Permanent): boolean => isCreature(x.obj) && rules30<{ ward?: boolean }>(state, 'noHex30').some(([w, r]) => !!r.ward && x.controller !== w.controller);

// ---------------------------------------------------------------------------------------------
// STAP
// ---------------------------------------------------------------------------------------------

interface Unt30 { n: number; sp: string; c?: string; you?: boolean }
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/untap/.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  let c: string | undefined;
  if ((m = /^As long as ([^,]+), (.+)$/.exec(l))) { c = cond18(m[1]); if (!c) return false; l = cap30(m[2]); }
  if ((m = /^(Players|You) can't untap more than (one|two) (.+?) during (?:their untap steps|your untap step)$/.exec(l))) { const sp = desc29(m[3]); return sp ? x30(script, 'unt30', { n: num30(m[2]), sp, ...(c && { c }), ...(m[1] === 'You' && { you: true }) }) : false; }
  if (/^(?:Players|Each player) skips? their untap steps?$/.test(l) && !c) return x30(script, 'unt30', { n: 0, sp: '' });
  if (/^Each land with an activated ability that isn't a mana ability doesn't untap during its controller's untap step$/.test(l)) return x30(script, 'unt30', { n: 0, sp: 'web' });
  return false;
});
/** Chi resta TAPpato: ritorna i permanenti da non STAPpare; l'umano sceglie poi quali STAPpare tra questi. */
export function untapCap30(state: GameState, player: PlayerId): Set<Permanent> {
  const out = new Set<Permanent>();
  for (const [w, r] of rules30<Unt30>(state, 'unt30')) {
    if (r.you && w.controller !== player) continue;
    if ((r as { opp31?: boolean }).opp31 && w.controller === player) continue;
    if (r.c && !gate9Open(state, w.controller, r.c, w)) continue;
    const xs = state.battlefield.filter((x) => x.controller === player && x.tapped && (r.sp === 'web' ? isLand(x.obj) && scriptFor(x.obj.card).activated.length > 0 : !r.sp || permSpec18(x, r.sp)));
    if (xs.length <= r.n) continue;
    const keep = [...xs].sort((a, b) => permValue0(b) - permValue0(a));
    const free = keep.filter((x) => !out.has(x) && !x.stun && !x.bonus?.noUntap && !(scriptFor(x.obj.card).statics.noUntap));
    if (r.n && state.players[player].isHuman && free.length > r.n) {
      for (const x of xs) out.add(x);
      askOpt10(state, player, w.obj, { why: 'unt30', options: free.map((x) => x.obj.card.name), min: 0, max: r.n, ai: [0], ids: free.map((x) => x.obj.id) }, `scegli ${r.n === 1 ? 'cosa STAPpare' : `fino a ${r.n} permanenti da STAPpare`}.`);
    } else { const ok = new Set(free.slice(0, r.n)); for (const x of xs) if (!ok.has(x)) out.add(x); }
  }
  return out;
}
defineEffect({ id: 'unt30', resolve: () => true, pick: ({ state, picks, ids }) => { for (const k of picks) { const x = findPerm(state, ids[k]); if (x) { x.tapped = false; log(state, `${nm(state, x.obj)} si STAPpa.`, x.controller); } } return true; } });

// ---------------------------------------------------------------------------------------------
// Segnalini
// ---------------------------------------------------------------------------------------------

defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/counters?\b/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^(.+?) can't have (?:(\+1\/\+1|-1\/-1) )?counters put on (?:it|them)$/.exec(l))) { const w = grp30(m[1]); return w ? x30(script, 'noCt30', { w, ...(m[2] && { k: m[2] }) }) : false; }
  if (/^Counters can't be put on artifacts, creatures, enchantments, or lands$/.test(l)) return x30(script, 'noCt30', { w: [{ k: 'grp', sp: 'artifact or creature or enchantment or land' }] });
  if (/^Players can't get counters$/.test(l)) return x30(script, 'noPl30', { any: true });
  if (/^You can't get poison counters$/.test(l)) return x30(script, 'noPl30', { poison: true });
  if ((m = /^If you would put one or more counters on a creature or planeswalker you control or on yourself, put that many plus one of each of those kinds of counters on that permanent or player instead$/.exec(l))) { x30(script, 'plEn30', { plus: 1 }); return x30(script, 'ctr29', { on: [{ k: 'grp', who: 'you', sp: 'creature or planeswalker' }], k: 'any', op: 'plus', me: true }); }
  if ((m = /^If you would put one or more counters on (?:an? )?(.+? you control), put twice that many of each of those kinds of counters on that (?:creature|permanent) instead$/.exec(l))) { const on = grp30(m[1]); return on ? x30(script, 'ctr29', { on, k: 'any', op: 'x2', me: true }) : false; }
  if (/^If you would get one or more counters, you get that many plus one of each of those kinds of counters instead$/.test(l)) return x30(script, 'plEn30', { plus: 1 });
  if ((m = /^If you would get one or more \{E\}, you get (that many plus one|twice that many) \{E\} instead$/.exec(l))) return x30(script, 'plEn30', /twice/.test(m[1]) ? { x2: true } : { plus: 1 });
  return false;
});
export const noCounter30 = (state: GameState, x: Permanent, k: string): boolean => rules30<{ w: G30[]; k?: string }>(state, 'noCt30').some(([w, r]) => (!r.k || r.k === k) && any30(state, w, x, r.w)) || !!MANA32.noCtr?.(state, x);
export const noPlayerCtr30 = (state: GameState, p: PlayerId, k: 'poison' | 'other'): boolean => rules30<{ any?: boolean; poison?: boolean }>(state, 'noPl30').some(([w, r]) => !!r.any || (!!r.poison && k === 'poison' && w.controller === p)) || !!MANA32.noCtrP?.(state, p);
/** Segnalini energia ed esperienza: quanti davvero. Si confronta con l'ultimo valore visto. */
export function playerCounters30(state: GameState) {
  const s = st11(state);
  const prev = s.plC30 as number[][] | undefined;
  const now = () => state.players.map((p) => [p.energy ?? 0, p.poison, Number(p.x11?.exp ?? 0)]);
  if (prev) for (const p of state.players) {
    const e = (p.energy ?? 0) - prev[p.id][0];
    if (e < 0) { const v = p.x11?.eLost30 as { t: number; n: number } | undefined; bag(p).eLost30 = { t: state.turn, n: (v?.t === state.turn ? v.n : 0) - e }; }
    if (e > 0) {
      let n = e;
      for (const [, r] of rules30<{ plus?: number; x2?: boolean }>(state, 'plEn30', p.id)) n = r.x2 ? n * 2 : n + r.plus!;
      if (noPlayerCtr30(state, p.id, 'other')) n = 0;
      if (n !== e) { p.energy = prev[p.id][0] + n; log(state, `${p.name} prende ${n} energia invece di ${e}.`, p.id); }
    }
    if (p.poison > prev[p.id][1] && noPlayerCtr30(state, p.id, 'poison')) p.poison = prev[p.id][1];
  }
  s.plC30 = now();
}

// ---------------------------------------------------------------------------------------------
// Invece di morire
// ---------------------------------------------------------------------------------------------

interface Die30 { w: G30[]; to: 'top' | 'bottom' | 'hand'; }
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/would die/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^If (.+?) would die, (?:put it on (top|the bottom) of its owner's library|return it to its owner's (hand)) instead$/.exec(l))) { const w = grp30(m[1].replace(/^an? /, '').replace(/ you control that's enchanted$/, ' you control').replace(/^creature you control$/, /enchanted/.test(m[1]) ? 'enchanted creature you control' : 'creature you control').replace(/^enchanted creature you control$/, 'Creatures you control that are enchanted')); return w ? x30(script, 'die30', { w, to: m[3] ? 'hand' : m[2] === 'top' ? 'top' : 'bottom' }) : false; }
  return false;
});
/** Dove va chi sta per morire; `undefined` = nel cimitero come al solito. */
export function wouldDie30(state: GameState, x: Permanent): 'top' | 'bottom' | 'hand' | undefined {
  if (!isCreature(x.obj)) return undefined;
  if (toHand312(state, x)) return 'hand';
  return rules30<Die30>(state, 'die30').find(([w, r]) => any30(state, w, x, r.w))?.[1].to;
}

// ---------------------------------------------------------------------------------------------
// Perdere, guadagnare vita, pescare
// ---------------------------------------------------------------------------------------------

interface Lose30 { k: 'life0' | 'opps' | 'instead' | 'mirror' | 'infect0'; n?: number; c?: string }
defineFirstLine((script, line, isSpell) => {
  if (isSpell || /["]/.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  let c: string | undefined;
  if ((m = /^As long as ([^,]+), (you don't lose .+)$/.exec(l))) { c = cond18(m[1]); if (!c) return false; l = cap30(m[2]); }
  const C = c ? { c } : {};
  if (/^You don't lose the game for having 0 or less life$/.test(l)) return x30(script, 'lose30', { k: 'life0', ...C });
  if (/^You have no maximum hand size and don't lose the game for having 0 or less life$/.test(l)) return false;
  if (/^You can't win the game and your opponents can't lose the game$/.test(l)) return x30(script, 'lose30', { k: 'opps' });
  if (/^As long as you have 0 or less life, all damage is dealt to you as though its source had infect$/.test(l)) return x30(script, 'lose30', { k: 'infect0' });
  if ((m = /^If you would lose the game, instead exile ~ and your life total becomes (\d+|equal to your starting life total)$/.exec(l))) return x30(script, 'lose30', { k: 'instead', n: m[1].startsWith('eq') ? 40 : Number(m[1]) });
  if (/^If you would lose the game, instead shuffle your hand, your graveyard, and all permanents you own into your library, then draw seven cards and your life total becomes 20$/.test(l)) return x30(script, 'lose30', { k: 'mirror' });
  // Vita.
  if (/^(?:Players|Enchanted player) can't gain life$/.test(l)) return x30(script, 'gain30', { k: 'no', who: /^E/.test(l) ? 'ep' : 'any' });
  if (/^If a spell or ability would cause its controller to gain life, that player loses that much life instead$/.test(l)) return x30(script, 'gain30', { k: 'loss', who: 'any' });
  if (/^If you would gain life while you have 5 or less life, you gain twice that much life instead$/.test(l)) return x30(script, 'gain30', { k: 'x2', who: 'you', le: 5 });
  if (/^If you would gain life, draw that many cards instead$/.test(l)) return x30(script, 'gain30', { k: 'draw', who: 'you' });
  if (/^Your life total can't change$/.test(l)) return x30(script, 'lock30', {});
  // Pescate.
  if (/^Players can't draw cards$/.test(l)) return x30(script, 'draw30', { k: 'no', who: 'any' });
  if (/^Each player can't draw more than one card each turn$/.test(l)) return x30(script, 'draw30', { k: 'one', who: 'any' });
  if ((m = /^If you would draw a card, you may (skip that draw|put an? ([a-z]+) counter on ~) instead$/.exec(l))) return x30(script, 'draw30', { k: 'may', who: 'you', ...(m[2] && { ctr: m[2] }) });
  if (/^All damage is dealt as though its source had wither$/.test(l)) return x30(script, 'wither30', {});
  if (/^Damage isn't removed from ~ during cleanup steps$/.test(l)) return x30(script, 'keepDmg30', {});
  if ((m = /^If damage would be dealt to a player, that player exiles that many cards from the top of their library instead$/.exec(l))) return x30(script, 'toLib30', {});
  return false;
});
defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  if (l === "Players can't draw cards or gain life") return [["Players can't draw cards.", "Players can't gain life."]];
  if (l === "You have no maximum hand size and don't lose the game for having 0 or less life") return [['You have no maximum hand size.', "You don't lose the game for having 0 or less life."]];
  let m: RegExpExecArray | null;
  if ((m = /^If you control (an? .+?), (damage that would reduce .+)$/.exec(l))) return [[`As long as you control ${m[1]}, ${m[2]}.`]];
  return undefined;
});
/** `true` = la sconfitta non avviene (o è stata sostituita). */
export function noLose30(state: GameState, p: PlayerState, life0: boolean): boolean {
  for (const [w, r] of rules30<Lose30>(state, 'lose30')) {
    if (r.c && !gate9Open(state, w.controller, r.c, w)) continue;
    if (r.k === 'opps' && w.controller !== p.id) return true;
    if (w.controller !== p.id) continue;
    if (r.k === 'life0' && life0) return true;
    if (r.k === 'instead') {
      state.battlefield.splice(state.battlefield.indexOf(w), 1);
      if (!w.obj.token && !w.obj.isToken) state.players[w.obj.owner].exile.push(w.obj);
      p.life = r.n!; p.drewFromEmpty = false;
      log(state, `${p.name} non perde: ${w.obj.card.name} va in esilio e i suoi punti vita diventano ${r.n}.`, p.id);
      return true;
    }
    if (r.k === 'mirror') {
      for (const x of state.battlefield.filter((y) => y.obj.owner === p.id)) { state.battlefield.splice(state.battlefield.indexOf(x), 1); if (!x.obj.token && !x.obj.isToken) { const g = x.obj.x11?.g19 as { base: Card } | undefined; if (g) { x.obj.card = g.base; delete x.obj.x11!.g19; } p.library.push(x.obj); } }
      p.library.push(...p.hand.splice(0), ...p.graveyard.splice(0));
      const g = rng(state); g.shuffle(p.library); saveRng(state, g);
      p.life = 20; p.drewFromEmpty = false;
      log(state, `${p.name} non perde: rimescola tutto, pesca sette carte e torna a 20 punti vita (Lich's Mirror).`, p.id);
      drawCards(state, p.id, 7);
      return true;
    }
  }
  return false;
}
export const infect30 = (state: GameState, p: PlayerId): boolean => state.players[p].life <= 0 && rules30<Lose30>(state, 'lose30', p).some(([, r]) => r.k === 'infect0');
export const wither30 = (state: GameState): boolean => rules30(state, 'wither30').length > 0;
export const keepDamage30 = (state: GameState, x: Permanent): boolean => rules30(state, 'keepDmg30').some(([w]) => w === x);
/** Quanti punti vita si guadagnano davvero (0 = nessuno, già sostituito). */
export function gain30(state: GameState, player: PlayerId, n: number): number {
  if (n <= 0) return n;
  if (state.players[player].x11?.noVita31 === state.turn) return 0;
  if (rules30(state, 'lock30', player).length) return 0;
  for (const [w, r] of rules30<{ k: 'no' | 'loss' | 'x2' | 'draw'; who: string; le?: number }>(state, 'gain30')) {
    if (r.who === 'you' ? w.controller !== player : r.who === 'ep' && w.enchantedPlayer !== player) continue;
    if (r.k === 'no') return 0;
    if (r.k === 'x2') { if (state.players[player].life <= (r.le ?? 0)) n *= 2; continue; }
    if (r.k === 'loss') { loseLife(state, player, n); return 0; }
    if (r.k === 'draw') { log(state, `${state.players[player].name} pesca ${n} carte invece di guadagnare punti vita.`, player); drawCards(state, player, n); return 0; }
  }
  return n;
}
/** "Your life total can't change": si rimette il valore di prima. */
export function lockLife30(state: GameState) {
  const s = st11(state);
  const L = (s.lk30 ??= {}) as Record<number, number>;
  for (const p of state.players) {
    if (p.x11?.noPerdi31 !== undefined) { if (p.x11.noPerdi31 !== state.turn) delete p.x11.noPerdi31; else if (p.life < Number(p.x11.perdi31 ?? p.life)) p.life = Number(p.x11.perdi31); p.x11.perdi31 = p.life; }
    if (!rules30(state, 'lock30', p.id).length) { delete L[p.id]; continue; }
    if (L[p.id] === undefined) L[p.id] = p.life;
    else if (p.life !== L[p.id]) p.life = L[p.id];
  }
}
/** `true` = questa pescata non c'è. */
export function draw30(state: GameState, player: PlayerId, drawn: number): boolean {
  for (const [w, r] of rules30<{ k: 'no' | 'one' | 'may'; who: string; ctr?: string }>(state, 'draw30')) {
    if (r.who === 'you' && w.controller !== player) continue;
    if (r.k === 'no' || (r.k === 'one' && drawn >= 1)) { log(state, `${state.players[player].name} non può pescare (${nm(state, w.obj)}).`, player); return true; }
    if (r.k !== 'may') continue;
    const p = state.players[player];
    const b = bag(p);
    // L'umano imposta la scelta (una domanda alla prima pescata del turno); l'IA salta solo se morirebbe pescando.
    if (!p.isHuman) { if (p.library.length > 3) continue; } else if ((b.skipD30 as { t: number; v: boolean } | undefined)?.t !== state.turn) {
      b.skipD30 = { t: state.turn, v: false };
      askOpt10(state, player, w.obj, { why: 'skipD30', options: ['Pesca', r.ctr ? `Metti un segnalino invece di pescare` : 'Salta le pescate'], min: 1, max: 1, ai: [0] }, 'le tue pescate da qui a fine turno?');
      continue;
    } else if (!(b.skipD30 as { v: boolean }).v) continue;
    if (r.ctr) w.named = { ...(w.named ?? {}), [r.ctr]: (w.named?.[r.ctr] ?? 0) + 1 };
    log(state, `${p.name} salta la pescata (${nm(state, w.obj)}).`, player);
    return true;
  }
  return false;
}
defineEffect({ id: 'skipD30', resolve: () => true, pick: ({ state, player, picks }) => { bag(state.players[player]).skipD30 = { t: state.turn, v: picks[0] === 1 }; return true; } });
/** Crumbling Sanctuary: il danno a un giocatore diventa carte esiliate. */
export function dmgToLib30(state: GameState, player: PlayerId, n: number): boolean {
  if (!rules30(state, 'toLib30').length) return false;
  const p = state.players[player];
  p.exile.push(...p.library.splice(0, n));
  log(state, `${p.name} esilia ${n} carte dalla cima del grimorio invece di subire danno.`, player);
  return true;
}

// ---------------------------------------------------------------------------------------------
// Mana
// ---------------------------------------------------------------------------------------------

const COL: Record<string, ManaSymbol> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
interface Mana30 { sp?: string; all?: ManaSymbol; map?: Record<string, ManaSymbol>; any?: boolean; one?: boolean; two?: boolean; x3?: boolean; you?: boolean; keepN?: boolean }
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/mana/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^If a land is tapped for mana, it produces (?:\{([WUBRGC])\}|(colorless) mana) instead of any other type( and amount)?$/.exec(l))) return x30(script, 'mana30', { sp: 'land', all: m[1] ?? 'C', ...(m[3] && { one: true }) });
  if (/^If a land is tapped for two or more mana, it produces \{C\} instead of any other type and amount$/.test(l)) return x30(script, 'mana30', { sp: 'land', all: 'C', one: true, two: true });
  if (/^If you tap a basic land for mana, it produces three times as much of that mana instead$/.test(l)) return x30(script, 'mana30', { sp: 'basic land', x3: true, you: true });
  if (/^If a basic land you control is tapped for mana, it produces mana of a color of your choice instead of any other type$/.test(l)) return x30(script, 'mana30', { sp: 'basic land', any: true, you: true });
  if (/^If tapped for mana, .+ instead of any other type$/.test(l)) {
    const map: Record<string, ManaSymbol> = {};
    for (const q of l.matchAll(/\b(Plains|Islands|Swamps|Mountains|Forests) produce \{([WUBRG])\}/g)) map[q[1] === 'Plains' ? 'Plains' : q[1].slice(0, -1)] = q[2] as ManaSymbol;
    return Object.keys(map).length >= 4 ? x30(script, 'mana30', { sp: 'land', map }) : false;
  }
  // Mana che non si perde o cambia.
  if (/^Players don't lose unspent mana as steps and phases end$/.test(l)) return x30(script, 'keepM30', { all: true });
  if ((m = /^If you would lose unspent mana, that mana becomes (white|blue|black|red|green) instead$/.exec(l))) return x30(script, 'keepM30', { to: COL[m[1]] });
  if (/^A player losing unspent mana causes that player to lose that much life$/.test(l)) return x30(script, 'keepM30', { burn: true });
  if ((m = /^You may spend (white|blue|black|red|green) mana as though it were (white|blue|black|red|green) mana$/.exec(l))) return x30(script, 'asM30', { from: COL[m[1]], to: COL[m[2]] });
  return false;
});
HOOKS30.produce = (state, player, perm, r) => {
  const rs = rules30<Mana30>(state, 'mana30');
  for (const [w, q] of rs) {
    if (q.you && w.controller !== player) continue;
    if (q.sp && !permSpec18(perm, q.sp)) continue;
    if (q.two && r.length < 2) continue;
    if (q.x3) { r = [...r, ...r, ...r]; continue; }
    let c: ManaSymbol[] | undefined = q.all ? [q.all] : q.any ? ['W', 'U', 'B', 'R', 'G'] : undefined;
    if (q.map) { const cs = Object.entries(q.map).filter(([t]) => hasSubtype(perm.obj, t)).map(([, v]) => v); if (!cs.length) continue; c = cs; }
    if (c) r = q.one ? [c] : r.map(() => c!);
  }
  // "Come se fosse mana di un altro colore": la fonte può dare anche quello.
  for (const [, q] of rules30<{ from: ManaSymbol; to: ManaSymbol }>(state, 'asM30', player)) r = r.map((o) => (o.includes(q.from) && !o.includes(q.to) ? [...o, q.to] : o));
  return r;
};
/** Il mana che resta quando finisce una fase. */
export function unspent30(state: GameState, player: PlayerId, before: ManaSymbol[], after: ManaSymbol[]): ManaSymbol[] {
  const rs = rules30<{ all?: boolean; to?: ManaSymbol; burn?: boolean }>(state, 'keepM30');
  if (!rs.length || !before.length) return after;
  if (rs.some(([, r]) => r.all)) return before;
  const to = rs.find(([w, r]) => r.to && w.controller === player)?.[1].to;
  if (to) return [...after, ...Array.from({ length: before.length - after.length }, () => to)];
  if (before.length > after.length && rs.some(([, r]) => r.burn)) { log(state, `${state.players[player].name} perde ${before.length - after.length} mana non speso.`, player); loseLife(state, player, before.length - after.length); }
  return after;
}

// ---------------------------------------------------------------------------------------------
// Abilità attivate di altre carte
// ---------------------------------------------------------------------------------------------

interface Acts30 { w: G30[]; z: 'brain31' | 'bf' | 'gy' | 'gyAll' | 'exw' | 'top' | 'chosen' | 'lastEx'; g?: G30[]; sp?: string; k?: 'loy' | 'noLoy' | 'noMana'; dif?: boolean; c?: string }
const KWACT = /^(?:Outlast|Level up|Crew) /;
const baseCard = (o: CardObject): Card => (o.x11?.g19 as { base: Card } | undefined)?.base ?? o.card;
const ACT = new Map<string, { t: string; k: 'loy' | 'mana' | 'act' }[]>();
const BL: [string, string][] = [['Plains', 'W'], ['Island', 'U'], ['Swamp', 'B'], ['Mountain', 'R'], ['Forest', 'G']];
/** Le righe di abilità attivata di una carta, già capite dal motore. */
export function actLines30(card: Card): { t: string; k: 'loy' | 'mana' | 'act' }[] {
  const key = `${card.id}|${card.typeLine}|${card.oracleText}`;
  let v = ACT.get(key);
  if (v) return v;
  v = [];
  const f = card.faces?.[0] ?? card;
  for (const l0 of normalizeText(card, f.oracleText, f.name)) {
    const l = l0.replace(/\.$/, '');
    if (!/^[^"]*?: /.test(l) && !KWACT.test(l)) continue;
    if (/^(?:When|Whenever|At|As|If|Choose) /.test(l) || /Activate only (?:if ~ is in|from) your|\bfrom your graveyard: |\bDiscard ~: /.test(l)) continue;
    if (/^Exile ~ from your (?:graveyard|hand)|: Return ~ from your graveyard/.test(l) || !grantOk19(l)) continue;
    const loy = /^[+−-]?(?:\d+|X): /.test(l);
    const s = scriptFor({ id: `act30:${l}`, name: 'Ospite Prova', manaCost: '{2}', cmc: 2, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '', typeLine: 'Creature — Human', oracleText: `${l.replace(/~/g, 'Ospite Prova')}${KWACT.test(l) ? '' : '.'}`, power: '2', toughness: '2' } as unknown as Card);
    v.push({ t: l, k: loy ? 'loy' : s.manaAbilities.length && !s.activated.length ? 'mana' : 'act' });
  }
  for (const [t, c] of BL) if (new RegExp(`\\b${t}\\b`).test(card.typeLine) && /\bLand\b/.test(card.typeLine)) v.push({ t: `{T}: Add {${c}}`, k: 'mana' });
  ACT.set(key, v);
  return v;
}
export const hasManaAb30 = (x: Permanent): boolean => { const c = x.obj.card; return !x.obj.faceDown && (scriptFor(c).manaAbilities.length > 0 || actLines30(c).some((a) => a.k === 'mana')); };
function sources30(state: GameState, w: Permanent, x: Permanent, r: Acts30): Card[] {
  const P = state.players;
  const fits = (o: CardObject) => !r.sp || castSpec16(o, r.sp);
  switch (r.z) {
    case 'bf': return state.battlefield.filter((y) => y !== x && !y.obj.faceDown && any30(state, w, y, r.g!) && !(r.dif && y.obj.card.name === x.obj.card.name)).map((y) => baseCard(y.obj));
    case 'gy': return P[w.controller].graveyard.filter(fits).map((o) => o.card);
    case 'gyAll': return P.flatMap((p) => p.graveyard.filter(fits).map((o) => o.card));
    case 'exw': return exiledWith25(state, w).filter(fits).map((o) => o.card);
    case 'lastEx': { const l = exiledWith25(state, w); return l.length ? [l[l.length - 1].card] : []; }
    // Ondata 31: carte in esilio con segnalini cervello; l'ultima carta scelta.
    case 'brain31': return P.flatMap((p) => p.exile.filter((o) => Number((o.x11?.xc30 as Record<string, number> | undefined)?.brain ?? 0) > 0).map((o) => o.card));
    case 'top': { const o = P[w.controller].library[0]; return o && fits(o) ? [o.card] : []; }
    case 'chosen': { const y = findPerm(state, Number(w.x11?.cr30 ?? -1)); return y && !y.obj.faceDown ? [baseCard(y.obj)] : []; }
  }
}
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/abilities of /.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  let anyMana = false;
  if ((m = /^(.+)\. (?:You may spend mana as though it were mana of any color to (?:activate those abilities|pay the activation costs of ~'s abilities)|Mana of any type can be spent to activate ~'s abilities)$/.exec(l))) { anyMana = true; l = m[1]; }
  l = l.replace(/^As long as ~ is on the battlefield, it has /, '~ has ');
  const done = (r: Acts30) => { if (anyMana) x30(script, 'anyAct30', {}); return x30(script, 'acts30', r); };
  const card = (s: string) => { const t = s.replace(/^(?:artifact or creature)$/, 'artifact or creature'); return desc29(t); };
  if ((m = /^As long as the top card of your library is an? (.+?) card, ~ has all activated abilities of that card$/.exec(l))) { const sp = card(m[1]); return sp ? done({ w: [{ k: 'self' }], z: 'top', sp }) : false; }
  if (!(m = /^(.+?) (?:has|have) (?:all|the) (activated|loyalty) abilities of (.+?)( except mana abilities| except for loyalty abilities)?$/.exec(l))) return false;
  const w = grp30(m[1]);
  if (!w) return false;
  const B: Omit<Acts30, 'z'> = { w, ...(m[2] === 'loyalty' ? { k: 'loy' as const } : m[4] ? { k: /mana/.test(m[4]) ? ('noMana' as const) : ('noLoy' as const) } : {}) };
  const s = m[3].replace(/^(?:all|each) /, '');
  let q: RegExpExecArray | null;
  if ((q = /^(?:(.+?) )?cards exiled with (?:~|it)$/.exec(s))) { const sp = q[1] ? card(q[1]) : ''; return sp === undefined ? false : done({ ...B, z: 'exw', ...(sp && { sp }) }); }
  if (s === 'the exiled card') return done({ ...B, z: 'lastEx' });
  if (s === 'the chosen permanent') return done({ ...B, z: 'chosen' });
  if ((q = /^(.+?) cards in (all graveyards|your graveyard)$/.exec(s))) { const sp = card(q[1]); return sp ? done({ ...B, z: q[2] === 'your graveyard' ? 'gy' : 'gyAll', sp }) : false; }
  if (s === '~' && B.k === 'loy') return done({ ...B, z: 'bf', g: [{ k: 'self' }] });
  const dif = / that don't have the same name as ~$/.test(s);
  const g = grp30(cap30(s.replace(/ that don't have the same name as ~$/, '').replace(/ on the battlefield$/, '').replace(/^other creature with a \+1\/\+1 counter on it$/, 'other creatures with +1/+1 counters on them')));
  return g ? done({ ...B, z: 'bf', g, ...(dif && { dif }) }) : false;
});
/** Dà le abilità (chiamata da `statics30`). */
export function acts30(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const [w, r] of rules30<Acts30>(state, 'acts30')) for (const x of state.battlefield) {
    if (x.obj.faceDown || !any30(state, w, x, r.w)) continue;
    const g = sources30(state, w, x, r).flatMap((c) => actLines30(c)).filter((a) => (r.k === 'loy' ? a.k === 'loy' : r.k === 'noLoy' ? a.k !== 'loy' : r.k === 'noMana' ? a.k !== 'mana' : true) && (a.k !== 'loy' || isType(x.obj, 'Planeswalker'))).map((a) => a.t);
    if (g.length) add(x.obj.id, { power: 0, toughness: 0, keywords: [], grant19: [...new Set(g)] });
  }
}
export const anyAct30 = (state: GameState, x: Permanent): boolean => (x.controller !== x.obj.owner && rules30(state, 'nath31', x.controller).length > 0) || rules30(state, 'anyAct30').some(([w]) => w === x);
