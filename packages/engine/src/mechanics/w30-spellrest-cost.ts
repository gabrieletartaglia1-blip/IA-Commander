/**
 * Ondata 30, spellrest: costi. Scelte facoltative ripetute ("you may exile any number of blue cards"), dette come un
 * potenziamento multiplo gratuito; {X} nei costi alternativi; mana di un solo colore per {X}; sconti secondo i bersagli;
 * lampo secondo i bersagli o la X; carte esiliate con valore di mana X.
 */
import { cond18, scriptFor } from '../abilities.ts';
import type { CardScript, Effect } from '../abilities.ts';
import { bag, castSpec16, cmcOf, findPerm, isCreature, isType, legalTargets, log, nm, opponents, permSpec18, permValue0, power, sacrifice } from '../game.ts';
import { effectNeedsTarget } from '../abilities.ts';
import type { ManaCost } from '../mana.ts';
import { parseCost } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { discardObj } from './draw.ts';
import { log28 } from './turn-log.ts';
import { gainLife } from './life.ts';
import { defineCopie30, defineFirstLine, groupOn30 } from './w30-reg-spellrest.ts';

/** Una scelta pagata `kicks` volte: cosa si fa con ogni carta o permanente, quanto si risparmia. */
export interface Scelta { f: 'energy' | 'exile' | 'discard' | 'tap' | 'sac' | 'bounce'; sp: string; less?: number; min?: number }
interface Sconto { n: string; t: string }
const X = (o: CardObject) => scriptFor(o.card).x11;
const scelta = (o: CardObject): Scelta | undefined => { const s = X(o)?.opt30; return s ? (JSON.parse(String(s)) as Scelta) : undefined; };
const carte = (state: GameState, p: PlayerId, o: CardObject, s: Scelta): CardObject[] => state.players[p].hand.filter((c) => c !== o && (!s.sp || castSpec16(c, s.sp)));
const perms = (state: GameState, p: PlayerId, s: Scelta): Permanent[] => state.battlefield.filter((x) => x.controller === p && permSpec18(x, s.sp) && (s.f !== 'tap' || !x.tapped));

export function scelte30Ok(state: GameState, player: PlayerId, obj: CardObject, k: number): boolean {
  const s = scelta(obj);
  if (!s) return true;
  if (k < (s.min ?? 0)) return false;
  if (s.f === 'energy') return (state.players[player].energy ?? 0) >= k * Number(s.sp);
  return k === 0 || (s.f === 'exile' || s.f === 'discard' ? carte(state, player, obj, s) : perms(state, player, s)).length >= k;
}
/** Paga le scelte: le carte o i permanenti che valgono meno. Quello che serve all'effetto resta sulla magia (`c30x`). */
export function scelte30Paga(state: GameState, player: PlayerId, obj: CardObject, k: number): void {
  const s = scelta(obj);
  if (!s) return;
  bag(obj).c30x = { n: k, pw: 0 };
  if (!k) return;
  const p = state.players[player];
  if (s.f === 'energy') { p.energy = (p.energy ?? 0) - k * Number(s.sp); log(state, `${p.name} paga ${k * Number(s.sp)} energia.`, player); return; }
  if (s.f === 'exile' || s.f === 'discard') {
    for (const c of [...carte(state, player, obj, s)].sort((a, b) => cmcOf(a) - cmcOf(b)).slice(0, k)) {
      if (s.f === 'discard') { log(state, `${p.name} scarta ${c.card.name}.`, player); discardObj(state, player, c); } else { p.hand.splice(p.hand.indexOf(c), 1); p.exile.push(c); log(state, `${p.name} esilia ${c.card.name} dalla mano.`, player); }
    }
    return;
  }
  const xs = [...perms(state, player, s)].sort((a, b) => permValue0(a) - permValue0(b)).slice(0, k);
  bag(obj).c30x = { n: xs.length, pw: xs.reduce((a, x) => a + (isCreature(x.obj) ? Math.max(0, power(x)) : 0), 0) };
  for (const x of xs) {
    if (s.f === 'tap') { x.tapped = true; continue; }
    log(state, `${p.name} ${s.f === 'sac' ? 'sacrifica' : 'riprende in mano'} ${nm(state, x.obj)}.`, player);
    if (s.f === 'sac') sacrifice(state, x);
    else { state.battlefield.splice(state.battlefield.indexOf(x), 1); state.players[x.obj.owner].hand.push(x.obj); }
  }
  if (s.f === 'tap') log(state, `${p.name} TAPpa ${xs.length} creature.`, player);
}

/** Il bersaglio corrisponde alla descrizione dello sconto? */
function colpisce(state: GameState, t: TargetRef, what: string, me: PlayerId): boolean {
  const [k, sp] = what.split(':');
  const it = t.kind === 'stack' ? state.stack.find((x) => x.id === t.id) : undefined;
  const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined;
  if (k === 'magia') return !!it && it.kind === 'spell' && castSpec16(it.source, sp);
  if (k === 'perm') return !!x && sp.split('|').some((s) => permSpec18(x, s));
  if (k === 'mio') return !!x && x.controller === me;
  if (k === 'gy8') return !!x && isCreature(x.obj) && state.players[x.controller].graveyard.length >= 8;
  if (k === 'forte') return !!it?.targets?.some((y) => { const z = y.kind === 'perm' ? findPerm(state, y.id) : undefined; return !!z && z.controller === me && isCreature(z.obj) && power(z) >= 7; });
  return false;
}
function qualcuno(state: GameState, obj: CardObject, targets: TargetRef[] | undefined, what: string): boolean {
  if (targets) return targets.some((t) => t && colpisce(state, t, what, obj.owner));
  const s = scriptFor(obj.card);
  return [...s.spellEffects, ...(s.modes?.flat() ?? [])].filter(effectNeedsTarget).some((e: Effect) => legalTargets(state, obj.owner, e, obj).some((t) => colpisce(state, t, what, obj.owner)));
}
/** `base`: il costo che sostituisce quello stampato, se c'è. */
export function costo30(state: GameState, obj: CardObject, cost: ManaCost, ch: { x?: number; kicks11?: number }, targets: TargetRef[] | undefined, base: string | undefined, xs: number): void {
  // {X} nel costo alternativo: quante volte, invece che nel costo stampato.
  const inBase = base?.match(/\{X\}/g)?.length;
  if (base !== undefined && ch.x && (inBase ?? 0) !== xs && (inBase ?? 0) > 0) cost.generic = Math.max(0, cost.generic + ch.x * ((inBase ?? 0) - xs));
  const f = X(obj);
  if (!f) return;
  const col = f.xCol30 as string | undefined;
  if (col && ch.x && base === undefined) { cost.generic = Math.max(0, cost.generic - ch.x * xs); for (let i = 0; i < ch.x * xs; i++) cost.pips.push(col.split('') as never); }
  const s = scelta(obj);
  if (s?.less && ch.kicks11) cost.generic = Math.max(0, cost.generic - s.less * ch.kicks11);
  if (f.piu30 && state.active !== obj.owner) cost.generic += Number(f.piu30);
  if (f.att30 && state.active === obj.owner) cost.generic = Math.max(0, cost.generic - Number(f.att30) * new Set(state.attacks.map((a) => a.defender)).size);
  for (const d of f.sconti30 ? (JSON.parse(String(f.sconti30)) as Sconto[]) : []) {
    if (!qualcuno(state, obj, targets, d.t)) continue;
    const c = parseCost(d.n);
    cost.generic = Math.max(0, cost.generic - c.generic);
    for (const pip of c.pips) { const i = cost.pips.findIndex((q) => q.includes(pip[0])); if (i >= 0) cost.pips.splice(i, 1); }
  }
}
/** "You may cast ~ as though it had flash if it targets a permanent you control / if X is 3 or less". */
export function lampo30(state: GameState, _player: PlayerId, obj: CardObject): boolean {
  const l = String(X(obj)?.lampo30 ?? '');
  return l.startsWith('x') || qualcuno(state, obj, undefined, l);
}
/** Lanciata fuori tempo senza rispettare la condizione del lampo: perché no. */
export function lampo30No(state: GameState, obj: CardObject, targets: TargetRef[], x: number, sorcery: boolean): string | undefined {
  const l = X(obj)?.lampo30 as string | undefined;
  if (!l || sorcery) return undefined;
  if (l.startsWith('x')) return x <= Number(l.slice(1)) ? undefined : `Con lampo solo se X è ${l.slice(1)} o meno.`;
  return targets.some((t) => t && colpisce(state, t, l, obj.owner)) ? undefined : 'Con lampo solo con il bersaglio richiesto.';
}
/** Quello che dà un costo alternativo agli altri giocatori ("have an opponent gain 3 life"). */
export function altPaga30(state: GameState, player: PlayerId, obj: CardObject): void {
  const g = X(obj)?.regala30 as string | undefined;
  if (!g) return;
  const [chi, n] = g.split(':');
  const opps = opponents(state, player);
  const best = [...opps].sort((a, b) => a.life - b.life)[0];
  for (const q of chi === 'uno' ? (best ? [best] : []) : opps) gainLife(state, q.id, Number(n));
}
export const kicks30 = (o: CardObject): number => Number((o.x11?.c30x as { n: number } | undefined)?.n ?? o.x11?.kicks ?? 0);
export const forza30 = (o: CardObject): number => Number((o.x11?.c30x as { pw: number } | undefined)?.pw ?? 0);

const N: Record<string, string> = { Spirits: 'Spirit', creatures: 'creature', lands: 'land', 'land cards': 'land', 'creature cards': 'creature', Swamps: 'Swamp', Mountains: 'Mountain' };
export const metti = (s: CardScript, o: Scelta): boolean => { if (s.kicker || s.x11?.opt30) return false; (s.x11 ??= {}).opt30 = JSON.stringify(o); s.x11.multikicker = true; s.kicker = '{0}'; return true; };
const TG: [RegExp, string][] = [
  [/^a (blue|white|black|red|green) spell$/, 'magia:$1'], [/^a creature spell$/, 'magia:creature'], [/^an instant or sorcery spell$/, 'magia:instant or sorcery'],
  [/^an attacking or tapped creature$/, 'perm:attacking creature|tapped creature'], [/^a permanent you control$/, 'mio'],
  [/^a creature whose controller has eight or more cards in their graveyard$/, 'gy8'], [/^a spell or ability that targets a creature you control with power 7 or greater$/, 'forte'],
];
/** Quando si può lanciare: condizioni di w30-spellrest-cond.ts. */
const QUANDO: Record<string, string> = {
  'during combat on your turn': 'q_mio', 'during your end step': 'myend', "during an opponent's turn after their upkeep step": 'q_dopo', "during the declare blockers step on an opponent's turn": 'q_blk',
  'before attackers are declared': 'q_prima', "during an opponent's turn, before attackers are declared": 'q_primaopp', "during an opponent's upkeep": 'q_mant', 'before combat or during combat before blockers are declared': 'q_primablk',
  'before blockers are declared': 'q_primablk', 'during combat on your turn before blockers are declared': 'q_mioatk',
};
const tg = (s: string): string | undefined => { const r = TG.find(([re]) => re.test(s)); return r && s.replace(r[0], r[1]); };
defineFirstLine((script, line, isSpell) => {
  if (!isSpell || !groupOn30('spellrest')) return false;
  const l = line.replace(/\.$/, '');
  const f = (script.x11 ??= {});
  let m: RegExpExecArray | null;
  if ((m = /^As an additional cost to cast ~, you may exile any number of (white|blue|black|red|green) cards from your hand\. ~ costs \{(\d)\} less to cast for each card exiled this way$/.exec(l))) return metti(script, { f: 'exile', sp: m[1], less: Number(m[2]) });
  if ((m = /^As an additional cost to cast ~, you may tap any number of untapped creatures you control\. ~ costs \{(\d)\} less to cast for each creature tapped this way$/.exec(l))) return metti(script, { f: 'tap', sp: 'creature', less: Number(m[1]) });
  if ((m = /^As an additional cost to cast ~, (?:you may )?sacrifice any number of (Spirits|creatures|lands)$/.exec(l))) return metti(script, { f: 'sac', sp: N[m[1]] });
  if (/^As an additional cost to cast ~, tap any number of untapped creatures you control$/.test(l)) return metti(script, { f: 'tap', sp: 'creature' });
  if ((m = /^As an additional cost to cast ~, discard X (land cards|creature cards)$/.exec(l))) return metti(script, { f: 'discard', sp: N[m[1]] });
  if (/^As an additional cost to cast ~, return X Swamps you control to their owner's hand$/.test(l)) return metti(script, { f: 'bounce', sp: 'Swamp' });
  if (/^As an additional cost to cast ~, you may sacrifice one or more creatures\. When you do, copy ~ for each creature sacrificed this way$/.test(l)) { f.copie30 = 'kicks'; return metti(script, { f: 'sac', sp: 'creature' }); }
  if (/^When you cast ~, copy it X times\. You may choose new targets for the copies$/.test(l)) { f.copie30 = 'x'; return true; }
  if (/^When you cast ~, copy it for each kind of counter among permanents you control\./.test(l)) { f.copie30 = 'segnalini'; return true; }
  if (/^When you cast ~ from your hand, copy it if you control an artifact, then copy it if you control an enchantment\./.test(l)) { f.copie30 = 'fiaba'; return true; }
  if (/^When you cast ~ while you control a creature, you may copy ~$/.test(l)) { f.copie30 = 'creatura'; return true; }
  if (/^~ can't be copied$/.test(l)) { f.nocopy30 = true; return true; }
  if ((m = /^(?:[A-Z][a-z ]+ — )?If (.+), ~ can't be countered(?: and the damage can't be prevented)?$/.exec(l))) { const n = /^X is (\d+) or more$/.exec(m[1]); const c = n ? `x${n[1]}` : cond18(m[1]); if (!c) return false; f.unc30 = c; return true; }
  if ((m = /^Cast ~ only (.+)$/.exec(l)) && QUANDO[m[1]] && !script.castOnly21) { script.castOnly21 = `g18:k29:r30:{"k":"${QUANDO[m[1]]}"}`; return true; }
  if ((m = /^Cleave ((?:\{[WUBRG\d]+\})+)$/.exec(l)) && !script.alt10 && !script.kicker) { script.alt10 = { kind: 'alt', mana: m[1] } as never; return true; }
  if ((m = /^Spend only (black|red|green|white|blue|black and\/or red) mana on X$/.exec(l))) { f.xCol30 = { black: 'B', red: 'R', green: 'G', white: 'W', blue: 'U', 'black and/or red': 'BR' }[m[1]]!; return true; }
  if ((m = /^(?:Flashback|Harmonize) ((?:\{X\})+(?:\{[WUBRG\d]+\})*)$/.exec(l)) && !script.flashback) { script.flashback = m[1]; return true; }
  if ((m = /^~ costs ((?:\{[^}]+\})+) less to cast if it targets (.+)$/.exec(l)) && tg(m[2])) { f.sconti30 = JSON.stringify([...(f.sconti30 ? JSON.parse(String(f.sconti30)) : []), { n: m[1], t: tg(m[2])! }]); return true; }
  if ((m = /^You may cast ~ as though it had flash if it targets (.+)$/.exec(l)) && tg(m[1])) { f.lampo30 = tg(m[1])!; return true; }
  if ((m = /^You may cast ~ as though it had flash if X is (\d+) or less$/.exec(l))) { f.lampo30 = `x${m[1]}`; return true; }
  if ((m = /^During turns other than yours, ~ costs \{(\d+)\} more to cast$/.exec(l))) { f.piu30 = Number(m[1]); return true; }
  if ((m = /^~ costs \{(\d+)\} less to cast for each opponent you're attacking$/.exec(l))) { f.att30 = Number(m[1]); return true; }
  if ((m = /^You may exile a (white|blue|black|red|green) card with mana value X from your hand rather than pay ~'s mana cost$/.exec(l)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: '', pitch: { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[m[1]] } as never; f.shoal30 = true; return true; }
  if ((m = /^If you control a Forest, rather than pay ~'s mana cost, you may have (an opponent|each other player) gain (\d+) life$/.exec(l)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: '', cond: 'g23:ctrl18:1:Forest' } as never; f.regala30 = `${m[1] === 'an opponent' ? 'uno' : 'tutti'}:${m[2]}`; return true; }
  if (/^If you have no land cards in hand, you may reveal your hand rather than pay ~'s mana cost$/.test(l) && !script.alt10) { script.alt10 = { kind: 'alt', mana: '', cond: 'g23:k29:r30:{"k":"noland"}' } as never; return true; }
  if (/^If ~ is the first spell you've cast this game, you may cast it without paying its mana cost$/.test(l) && !script.alt10) { script.alt10 = { kind: 'alt', mana: '', cond: 'g23:k29:r30:{"k":"nospell"}' } as never; return true; }
  if ((m = /^If a black creature with flying is attacking, you may pay (\{G\}) rather than pay ~'s mana cost$/.exec(l)) && !script.alt10) { script.alt10 = { kind: 'alt', mana: m[1], cond: 'g23:k29:r30:{"k":"blackfly"}' } as never; return true; }
  return false;
});

/** Copie della magia appena lanciata. */
defineCopie30((state, player, obj, copy) => {
  const k = X(obj)?.copie30 as string | undefined;
  if (!k) return;
  const mie = state.battlefield.filter((x) => x.controller === player);
  let n = 0;
  if (k === 'kicks') n = kicks30(obj);
  else if (k === 'x') n = obj.xPaid ?? 0;
  else if (k === 'creatura') n = mie.some((x) => isCreature(x.obj)) ? 1 : 0;
  else if (k === 'morto31') n = log28(state).ev.some((e) => e.e === 'die' && /\bCreature\b/.test(e.c?.typeLine ?? '')) ? 1 : 0;
  else if (k === 'fiaba') n = obj.x11?.from21 === 'hand' ? Number(mie.some((x) => isType(x.obj, 'Artifact'))) + Number(mie.some((x) => isType(x.obj, 'Enchantment'))) : 0;
  else if (k === 'segnalini') { const s = new Set<string>(); for (const x of mie) { if ((x.counters ?? 0) > 0) s.add('+'); if ((x.counters ?? 0) < 0) s.add('-'); for (const [c, v] of Object.entries(x.named ?? {})) if (v > 0) s.add(c); for (const c of ['loyalty', 'lore', 'time', 'oil', 'fade', 'age', 'stun', 'defense'] as const) if (Number(x[c] ?? 0) > 0) s.add(c); if (x.obj.charge) s.add('charge'); } n = s.size; }
  if (n > 0) { copy(n, 'innesco al lancio'); log(state, `${obj.card.name}: ${n} ${n === 1 ? 'copia' : 'copie'}.`, player); }
});
