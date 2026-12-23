/**
 * Ondata 30, area "statics": teste d'innesco che guardano una scelta fatta entrando, lo sforzo ("exert"), la Sospensione con X
 * e i segnalini tempo tolti in esilio.
 */
import { scriptFor, sub16 } from '../abilities.ts';
import { askOpt10, cmcOf, findPerm, log, pay, pushStack } from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, PlayerId } from '../types.ts';
import { defineEffect, defineFirstLine, defineHead, defineRewrite } from './w30-reg-statics.ts';
import { hasManaAb30 } from './w30-statics-rules.ts';
import { anyCard, defineTest29 } from './w29-triggers-lib.ts';

// ————— prove —————
const N = (v: string | undefined) => { const k = parseInt(v ?? '', 10); return Number.isFinite(k) ? k : NaN; };
export function heads30() {
  /** Valore di mana, forza o costituzione pari al numero scelto. */
  defineTest29('num30', ({ state, w, ev }) => { const k = Number(findPerm(state, w.obj.id)?.x11?.num30 ?? NaN); const c = ev.c; const f = c?.faces?.[0]; return !!c && (cmcOf((anyCard(state, ev.o ?? -1) ?? { card: c }) as CardObject) === k || N(f?.power ?? c.power) === k || N(f?.toughness ?? c.toughness) === k); });
  /** Pari o dispari, come scelto. */
  defineTest29('odd30', ({ state, w, ev }) => { const q = findPerm(state, w.obj.id)?.x11?.odd30; const o = anyCard(state, ev.o ?? -1); return !!q && !!o && (cmcOf(o) % 2 === 1) === (q === 'odd'); });
  /** Non è di chi la lancia. */
  defineTest29('notOwn30', ({ state, ev }) => { const o = anyCard(state, ev.o ?? -1); return !!o && o.owner !== ev.p; });
  defineTest29('manaAb30', ({ perm }) => !!perm && hasManaAb30(perm));
  defineTest29('renown30', ({ perm }) => !!perm?.renowned);
  /** Il nome scelto dalla fonte. */
  defineTest29('name30', ({ state, w, ev }) => { const n = findPerm(state, w.obj.id)?.x11?.name21; return !!n && ev.c?.name.split(' // ')[0] === n; });
}
defineHead((h) => {
  const s = h.replace(/^(?:Whenever|When) /, '');
  if (s === h) return undefined;
  if (s === 'an opponent casts a spell with mana value, power, or toughness equal to the chosen number') return { e: 'cast', who: 'opp', x29: { num30: 1 } };
  if (s === 'an opponent casts a spell with mana value of the chosen quality') return { e: 'cast', who: 'opp', x29: { odd30: 1 } };
  if (s === "you cast a noncreature spell you don't own") return { e: 'cast', who: 'you', sp: 'noncreature', x29: { notOwn30: 1 } };
  if (s === "you cast a spell you don't own") return { e: 'cast', who: 'you', x29: { notOwn30: 1 } };
  if (s === 'a creature you control with a mana ability attacks') return { e: 'attack', who: 'you', sp: 'creature', x29: { manaAb30: 1 } };
  if (s === 'a renowned creature you control deals combat damage to a player') return { e: 'dmg', who: 'you', sp: 'creature', toP: 'player', f: 'combat', x29: { renown30: 1 } };
  if (s === 'enchanted player is dealt damage') return { e: 'dmg', who: 'any', toP: 'player', encP: true };
  if (s === 'enchanted player casts a spell') return { e: 'cast', who: 'any', encP: true };
  if (s === 'you exert a creature') return { e: 'exert', who: 'you' };
  return undefined;
});

defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^Whenever (.+?) and whenever ([^,]+), (.+)$/.exec(l))) return [[`Whenever ${m[1]}, ${m[3]}.`, `Whenever ${m[2]}, ${m[3]}.`]];
  if ((m = /^(Whenever|When) ~ enters or becomes tapped, (.+)$/.exec(l))) return [[`When ~ enters, ${m[2]}.`, `Whenever ~ becomes tapped, ${m[2]}.`]];
  if ((m = /^Whenever (there are .+? counters on ~), (.+)$/.exec(l))) return [[`When ${m[1]}, ${m[2]}.`]];
  if ((m = /^(Whenever a renowned creature you control deals combat damage to a player), double the number of \+1\/\+1 counters on it$/.exec(l))) return [[`${m[1]}, DBL30.`]];
  // Il nome dell'abilità contiene il nome della carta.
  if ((m = /^~ [A-Z][A-Za-z' ]+ — (.+)$/.exec(l))) return [[`${m[1]}.`]];
  if ((m = /^(.+? dies), (return it to the battlefield) converted( under its owner's control)$/.exec(l))) return [[`${m[1]}, ${m[2]} transformed${m[3]}.`]];
  return undefined;
});

// ————— Sforzo, Sospensione con X, segnalini tempo —————
defineFirstLine((script, line, isSpell) => {
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if (l === 'You may exert ~ as it attacks' && !isSpell) {
    const s = sub16('Whenever ~ attacks, you may exert ~. If you do, ~ gets +0/+0 until end of turn.', false);
    if (!s?.triggers.length) return false;
    script.triggers.push(...s.triggers);
    return true;
  }
  if ((m = /^Suspend X—\{X\}((?:\{[^}]+\})+)(?:\. X can't be 0)?$/.exec(l)) && !script.suspend) {
    script.suspend = { n: 1, cost: `{1}${m[1]}` };
    (script.x11 ??= {}).suspX30 = m[1];
    return true;
  }
  if ((m = /^When(?:ever)? (a|the last) time counter is removed from ~ while it's exiled, (.+)$/.exec(l))) {
    const s = sub16(`When ~ dies, ${m[2]}.`, false);
    if (!s || s.unsupported.length || s.triggers.length !== 1) return false;
    script.triggers.push({ ...s.triggers[0], event: (m[1] === 'a' ? 'time30' : 'timeLast30') as never, text: line });
    return true;
  }
  return false;
});
/** Sospendere con X: si sceglie X (almeno 1) tra quelle che si possono pagare. */
export function suspendX30(state: GameState, player: PlayerId, o: CardObject): boolean {
  const c = scriptFor(o.card).x11?.suspX30;
  if (!c) return false;
  let max = 0;
  while (max < 20 && planPayment(state, player, parseCost(`{${max + 1}}${String(c)}`))) max++;
  if (max) askOpt10(state, player, o, { why: 'suspX30', options: Array.from({ length: max }, (_x, i) => String(i + 1)), min: 1, max: 1, ai: [Math.min(max, 3) - 1] }, 'con quanti segnalini tempo la sospendi?');
  return true;
}
defineEffect({
  id: 'suspX30',
  resolve: () => true,
  pick: ({ state, player, picks, src }) => {
    const p = state.players[player];
    const o = p.hand.find((x) => x.id === src?.id);
    const n = (picks[0] ?? 0) + 1;
    const plan = o && planPayment(state, player, parseCost(`{${n}}${String(scriptFor(o.card).x11?.suspX30)}`));
    if (!o || !plan) return true;
    pay(state, player, plan);
    p.hand.splice(p.hand.indexOf(o), 1);
    p.exile.push(o);
    (state.suspended ??= []).push({ player, obj: o.id, time: n });
    log(state, `${p.name} sospende ${o.card.name} con ${n} segnalini tempo.`, player);
    return true;
  },
});
/** Un segnalino tempo tolto da una carta sospesa. */
export function timeOff30(state: GameState, player: PlayerId, o: CardObject, left: number) {
  for (const t of scriptFor(o.card).triggers) {
    const e = String(t.event);
    if (e !== 'time30' && !(e === 'timeLast30' && left <= 0)) continue;
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: player, effects: t.effects, text: t.text });
  }
}
