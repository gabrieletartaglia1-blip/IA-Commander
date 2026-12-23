/**
 * Ondata 30, area "statics": lanciare e giocare da altre zone, e costi alternativi.
 *
 * Le regole sono quelle di w29-statics-cast.ts (`gyx29` dal cimitero, `exw29` tra le carte esiliate con un permanente,
 * `top29` dalla cima, `free29` senza pagare il mana) con qualche condizione in più:
 * - `q30` da dove o come la carta è arrivata lì; `types30` una carta per ogni tipo di permanente (Muldrotha);
 * - `gr30` un'abilità che il permanente prende entrando; `pay30` un costo non di mana al posto di quello di mana;
 * - `any30` mana di qualsiasi colore; `all30` vale per ogni giocatore.
 */
import { list27 } from '../abilities.ts';
import { bag, castSpec16, cmcOf, colorsOf, evalFor29, evidence28, exiledWith25, isType, log, st11 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { discardObj } from './draw.ts';
import { fromLib } from './turn-log.ts';
import { defineCond, defineFirstLine, defineRewrite } from './w30-reg-statics.ts';
import { rules30, x30 } from './w30-statics-lib.ts';
import { nathan31, surv31, used31 } from './w31-statics1-lib.ts';
import { ex30, type From29, spell29 } from './w29-statics-cast.ts';
import { count29 } from './w29-statics.ts';

/** Energia, prove da raccogliere, o una carta da scartare che condivide un colore con la magia. */
export interface Pay30 { e?: number; ev?: number; disc?: boolean }
const PT = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Land', 'Planeswalker'];
const typesOf = (o: CardObject) => PT.filter((t) => isType(o, t));
type Log30 = { t: number; ev: { e: string; o?: number; f?: string; p: PlayerId; c?: { typeLine: string } }[] };
const evs = (state: GameState) => { const l = st11(state).log28 as unknown as Log30 | undefined; return l?.t === state.turn ? l.ev : []; };
const usedTypes = (state: GameState, w: Permanent): string[] => { const u = st11(state)[`mul30:${w.obj.id}`] as unknown as { t: number; l: string[] } | undefined; return u?.t === state.turn ? u.l : []; };
const discs = (state: GameState, p: PlayerId, o: CardObject) => state.players[p].hand.filter((c) => c !== o && colorsOf(c).some((k) => colorsOf(o).includes(k))).sort((a, b) => cmcOf(a) - cmcOf(b));

/** Le condizioni in più di una regola "puoi lanciare da …". */
export function fromOk30(state: GameState, w: Permanent, r: From29, o: CardObject, player: PlayerId, key: string): boolean {
  if (r.types30) { const u = usedTypes(state, w); if (!typesOf(o).some((t) => !u.includes(t))) return false; }
  if (r.mv && key !== 'free29' && cmcOf(o) > evalFor29(state, player, r.mv, w.obj)) return false;
  if (r.pay30) {
    const q = state.players[player];
    if (r.pay30.e && (q.energy ?? 0) < r.pay30.e) return false;
    if (r.pay30.ev && !evidence28(q, r.pay30.ev, o)) return false;
    if (r.pay30.disc && !discs(state, player, o).length) return false;
  }
  switch (r.q30) {
    case undefined: return true;
    case 'lib32': return evs(state).some((e) => fromLib(e) && e.o === o.id);
    case 'mill': return evs(state).some((e) => e.e === 'mill' && e.o === o.id);
    case 'surv31': return surv31(state, o);
    case 'topGy31': return state.players[player].graveyard.at(-1) === o;
    case 'surveil': return evs(state).some((e) => e.o === o.id && e.e === 'surveil');
    case 'notBf': return evs(state).some((e) => e.o === o.id && (fromLib(e) || e.e === 'discard')) && !state.battlefield.some((x) => x.obj.id === o.id);
    case 'own': return o.owner === player;
    case 'cycling': return /(?:^|\n)[A-Z]?[a-z ]*cycling[ —]/i.test(o.card.oracleText);
    case 'share': return exiledWith25(state, w).some((c) => ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery'].some((t) => isType(c, t) && isType(o, t)));
    case 'exTurn': return evs(state).some((e) => e.o === o.id && e.e === 'exile') || (w.x11?.exT30 as Record<number, number> | undefined)?.[o.id] === state.turn;
    default: return false;
  }
}
/** Dopo aver usato il permesso: si segna il tipo, si paga il costo non di mana, si ricorda l'abilità da dare. */
export function used30(state: GameState, w: Permanent, r: From29, o: CardObject, player: PlayerId) {
  const q = state.players[player];
  if (r.types30) { const u = usedTypes(state, w); const t = typesOf(o).find((x) => !u.includes(x)); if (t) st11(state)[`mul30:${w.obj.id}`] = { t: state.turn, l: [...u, t] } as never; }
  if (r.gr30) bag(o).gr30 = r.gr30;
  if (r.mk31) bag(o).mk31 = true;
  if (r.fx31) used31(state, w, r.fx31, player);
  if (r.pay30?.e) { q.energy = (q.energy ?? 0) - r.pay30.e; log(state, `${q.name} paga ${r.pay30.e} energia al posto del mana.`, player); }
  if (r.pay30?.ev) { const cs = evidence28(q, r.pay30.ev, o) ?? []; for (const c of cs) { q.graveyard.splice(q.graveyard.indexOf(c), 1); q.exile.push(c); } log(state, `${q.name} raccoglie prove esiliando ${cs.map((c) => c.card.name).join(', ')}.`, player); }
  if (r.pay30?.disc) { const [c] = discs(state, player, o); if (c) { log(state, `${q.name} scarta ${c.card.name} al posto del mana.`, player); discardObj(state, player, c); } }
}
/** Entrando prende l'abilità promessa dal modo in cui è stato giocato. */
export function grant30(x: Permanent) {
  const b = x.obj.x11;
  if (!b?.gr30) return;
  (x.permKw ??= []).push(`g19:${String(b.gr30)}` as never);
  delete b.gr30;
}
/** Le magie esiliate che si pagano con mana di qualsiasi colore. */
export const exAny30 = (state: GameState, o: CardObject): boolean => nathan31(state, o) || !!state.players[o.owner]?.exile.includes(o) && !!ex30(state, o)?.[1].any30;

defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/\b(?:play|cast)\b/.test(line)) return false;
  const l = line.replace(/\.$/, '').replace(/^[A-Z][\w' ]+(?:\.\.\.\?)? — /, '');
  const add = (key: string, r: From29) => list27(script, key, r);
  let m: RegExpExecArray | null;
  if (/^During each of your turns, you may play a land and cast a permanent spell of each permanent type from your graveyard$/.test(l)) return add('gyx29', { land: '', sp: 'permanent', mine: true, types30: true });
  if (/^Once during each of your turns, you may play a land from your graveyard or cast a permanent spell with mana value 3 or less from your graveyard\. If you do, it gains "When ~ is put into a graveyard from the battlefield, exile it and you gain 2 life\."$/.test(l)) return add('gyx29', { land: '', sp: 'permanent with mana value 3 or less', once: 'mine', gr30: 'When ~ is put into a graveyard from the battlefield, exile it and you gain 2 life' });
  if (/^Once during each of your turns, you may play a land or cast a permanent spell from among cards in your graveyard that were put there from your library this turn$/.test(l)) return add('gyx29', { land: '', sp: 'permanent', once: 'mine', q30: 'lib32' });
  if (/^Once during each of your turns, you may cast a spell from among cards in your graveyard that were milled this turn$/.test(l)) return add('gyx29', { sp: '', once: 'mine', q30: 'mill' });
  if (/^Once during each of your turns, you may cast a creature spell from among cards in your graveyard that were put there from anywhere other than the battlefield this turn$/.test(l)) return add('gyx29', { sp: 'creature', once: 'mine', q30: 'notBf' });
  if (/^During your turn, you may cast creature spells with power or toughness 1 or less from your graveyard\. If you cast a spell this way, that creature enters with a finality counter on it$/.test(l)) return add('gyx29', { sp: 'creature with power 1 or less', mine: true, fin: true }) && add('gyx29', { sp: 'creature with toughness 1 or less', mine: true, fin: true });
  if (/^During your turn, you may cast instant and sorcery spells from your graveyard by paying 1 life in addition to their other costs$/.test(l)) return add('gyx29', { sp: 'instant or sorcery', mine: true, cost: { life: 1 } });
  if (/^You may play lands and cast spells from among cards in your graveyard you've surveilled this turn\. If you cast a spell this way, you pay life equal to its mana value rather than paying its mana cost$/.test(l)) return false;
  if (/^You may cast spells that have a cycling ability from your graveyard$/.test(l)) return add('gyx29', { sp: '', q30: 'cycling' });
  if (/^Once during each of your turns, you may cast an artifact or Human spell from your graveyard with mana value less than or equal to the number of quest counters on ~$/.test(l)) { const mv = count29('the number of quest counters on ~'); const a = spell29('artifact'), h = spell29('Human'); return !!mv && !!a && !!h && add('gyx29', { sp: a, once: 'mine', mv }) && add('gyx29', { sp: h, once: 'mine', mv }); }
  if (/^You may cast Dinosaur creature spells from among cards you own exiled with ~\. If you cast a spell this way, that creature enters with a finality counter on it$/.test(l)) return add('exw29', { sp: 'Dinosaur creature', q30: 'own', fin: true });
  if (/^During your turn, you may cast creature spells from among cards you own exiled with ~ by removing three counters from among creatures you control in addition to paying their other costs$/.test(l)) return add('exw29', { sp: 'creature', q30: 'own', mine: true, cost: { cost17: [{ k: 'rmAmong', n: 3, spec: 'creature' }] } });
  if (/^Once each turn, you may cast a spell with mana value less than or equal to the number of Elves and Faeries you control from among cards exiled with ~ this turn without paying its mana cost$/.test(l)) { const mv = count29('the number of Elves and Faeries you control') ?? count29('the number of Elves and/or Faeries you control'); return mv ? add('exw29', { sp: '', once: 'turn', free: true, mv, q30: 'exTurn' }) : false; }
  if (/^Once each turn, you may cast a spell from the top of your library if it shares a card type with a card exiled with ~$/.test(l)) return add('top29', { sp: 'nonland', once: 'turn', q30: 'share' });
  // Al posto del costo di mana.
  if ((m = /^You may pay (\w+) \{E\} rather than pay the mana cost for permanent spells you cast$/.exec(l))) return m[1] === 'eight' ? add('free29', { sp: 'permanent', free: true, pay30: { e: 8 } }) : false;
  if (/^You may collect evidence 10 rather than pay the mana cost for spells you cast$/.test(l)) return add('free29', { sp: '', free: true, pay30: { ev: 10 } });
  if (/^Rather than pay the mana cost for a spell, its controller may discard a card that shares a color with that spell$/.test(l)) return add('free29', { sp: '', free: true, pay30: { disc: true }, all30: true });
  if (/^Any player may cast creature spells with mana value 3 or less without paying their mana costs and as though they had flash$/.test(l)) return add('free29', { sp: 'creature with mana value 3 or less', free: true, all30: true }) && x30(script, 'flashAll30', { sp: 'creature with mana value 3 or less' });
  // Solo dal cimitero.
  if (/^You may cast ~ from your graveyard, but not from anywhere else$/.test(l)) { (script.x11 ??= {}).gyOnly30 = true; (script.x11).selfGy29 = '{}'; return true; }
  return false;
});
defineRewrite((l) => {
  const t = l.replace(/^Once each turn, you may pay \{0\} rather than pay the mana cost for a spell you cast/, 'Once each turn, you may pay {0} rather than pay the mana cost for a nonland spell you cast').replace(/^Once during each of your turns, you may cast a spell from your hand or the top of your library without/, 'Once during each of your turns, you may cast a nonland spell from your hand or the top of your library without');
  return t === l ? undefined : [[t]];
});
export const flashAll30 = (state: GameState, o: CardObject): boolean => rules30<{ sp: string }>(state, 'flashAll30').some(([, r]) => castSpec16(o, r.sp));
/** "a non-Zombie creature died this turn". */
defineCond<{ no: string }>({
  id: 'diedNo30',
  read: (c) => { const m = /^a non-([A-Z][a-z]+) creature died this turn$/.exec(c); return m ? { no: m[1] } : undefined; },
  open: ({ state, r }) => evs(state).some((e) => e.e === 'die' && /\bCreature\b/.test(e.c?.typeLine ?? '') && !new RegExp(`\\b${r.no}\\b`).test(e.c?.typeLine ?? '')),
});
