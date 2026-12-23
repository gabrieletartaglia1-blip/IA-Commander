/**
 * Ondata 30, area "statics": protezioni e costi.
 *
 * - `prot30` protezione da descrizioni insolite (valore di mana, giocatore scelto, colori di qualcos'altro…);
 * - `cost30` magie che costano di più o di meno; `kw30` costi di parole chiave (Ninjutsu, Lampo di guerra, Predire…);
 * - `cant30` magie che non si possono lanciare; `lib30` limiti alle ricerche nel grimorio;
 * - `flash30` lampo a certe condizioni; `loy30`, `twice30` abilità usabili più volte.
 */
import { TSELF31 } from './w31-trigself-hook.ts';
import { tooMany30 } from './w30-statics-misc.ts';
import { act312 } from './w31-statics2-lib.ts';
import { flashAll30 } from './w30-statics-from.ts';
import { cond18, scriptFor } from '../abilities.ts';
import type { ActivatedAbility, CardScript } from '../abilities.ts';
import {
  bag, castSpec16, cmcOf, colorsOf, evalFor29, exiledWith25, findPerm, frontTl28, gate9Open, hasSubtype, isCreature, isLand, isType, log, pay, permSpec18, power, st11, toughness,
} from '../game.ts';
import { type ManaCost, parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { defineCount, defineFirstLine, defineRewrite } from './w30-reg-statics.ts';
import { any30, cap30, type G30, grp30, num30, rules30, x30 } from './w30-statics-lib.ts';
import { sacLess30, targetFlash30, targetLess30, topFlash30 } from './w30-statics-text.ts';
import { log28 } from './turn-log.ts';
import { spell29 } from './w29-statics-cast.ts';
import { type Cnt29, count29, ctrs29, desc29 } from './w29-statics.ts';

const COLS = ['W', 'U', 'B', 'R', 'G'] as const;
const CNAME: Record<string, string> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };

// ---------------------------------------------------------------------------------------------
// Protezione
// ---------------------------------------------------------------------------------------------

interface Q30 { k: 'sp' | 'mvLe' | 'mvGe' | 'own' | 'mine' | 'pl' | 'opps' | 'col' | 'type' | 'ct' | 'ex' | 'par' | 'mvNot' | 'mvAmong' | 'ctr' | 'now' | 'ring' | 'name' | 'spellInst' | 'spCol32'; sp?: string; n?: number }
interface Prot30 { w?: G30[]; you?: boolean; q: Q30[]; c?: string }
function protWhat(s0: string): Q30[] | undefined {
  const s = s0.replace(/^from /, '').trim();
  let m: RegExpExecArray | null;
  if ((m = /^mana value (\d+) or (less|greater)$/.exec(s))) return [{ k: m[2] === 'less' ? 'mvLe' : 'mvGe', n: Number(m[1]) }];
  if (/^each of (?:its|their) colors$/.test(s)) return [{ k: 'own' }];
  if (/^each color among permanents you control$/.test(s)) return [{ k: 'mine' }];
  if (/^the chosen player$/.test(s)) return [{ k: 'pl' }];
  if (/^each of your opponents$/.test(s)) return [{ k: 'opps' }];
  if (/^the (?:last )?chosen color$/.test(s)) return [{ k: 'col' }];
  if (/^creatures of the chosen type$/.test(s)) return [{ k: 'type' }];
  if (/^the chosen card type$/.test(s)) return [{ k: 'ct' }];
  if (/^each of the exiled card's card types$/.test(s)) return [{ k: 'ex' }];
  if (/^each mana value of the chosen quality$/.test(s)) return [{ k: 'par' }];
  if (/^each mana value other than the chosen number$/.test(s)) return [{ k: 'mvNot' }];
  if (/^each mana value among artifacts you control$/.test(s)) return [{ k: 'mvAmong' }];
  if ((m = /^permanents with ([a-z]+) counters on them$/.exec(s))) return [{ k: 'ctr', sp: m[1] }];
  if (/^spells and from permanents that were cast this turn$/.test(s)) return [{ k: 'now' }];
  if (/^Ring-bearers$/.test(s)) return [{ k: 'ring' }];
  if (/^the chosen card name$/.test(s)) return [{ k: 'name' }];
  if (/^each color$/.test(s)) return [{ k: 'sp', sp: 'white or blue or black or red or green' }];
  if (/^snow$/.test(s)) return [{ k: 'sp', sp: 'snow' }];
  if ((m = /^([a-z]+(?: spells)?|[A-Z][a-z]+s|(?:legendary|non-?[A-Za-z]+|[A-Z][a-z]+) (?:creatures|permanents))$/.exec(s))) { const sp = CNAME[m[1]] ? m[1] : desc29(m[1]); return sp && !/\b(?:everything|each|chosen)\b/.test(m[1]) ? [{ k: 'sp', sp }] : undefined; }
  return undefined;
}
defineFirstLine((script: CardScript, line: string, isSpell: boolean) => {
  if (isSpell || !/\b[Pp]rotection from\b/.test(line) || /["]/.test(line)) return false;
  let l = line.replace(/\.$/, '').replace(/^[A-Z][\w' ]+ — (?=Protection)/, '').replace(/\. This effect doesn't remove (?:~|Auras(?: and Equipment(?: you control)?)?(?: that are already attached to it)?)$/, '');
  let m: RegExpExecArray | null;
  let c: string | undefined;
  if ((m = /^As long as ([^,]+), (.+)$/.exec(l))) { c = cond18(m[1]); if (!c) return false; l = cap30(m[2]); }
  const C = c ? { c } : {};
  // I casi semplici ("Protection from white", "from Goblins") li sanno già fare le letture vecchie: qui solo gli altri.
  if ((m = /^Protection from (.+)$/.exec(l))) { const q = protWhat(m[1]); return q && !(q[0].k === 'sp' && /^[a-z]+$/.test(m[1]) && CNAME[m[1]]) ? x30(script, 'prot30', { w: [{ k: 'self' }], q, ...C }) : false; }
  if (!(m = /^(.+?) (?:has|have) protection from (.+)$/.exec(l))) return false;
  const q = protWhat(m[2]);
  if (!q) return false;
  if (m[1] === 'You') return x30(script, 'prot30', { you: true, q, ...C });
  const y = /^You and (.+)$/.exec(m[1]);
  const w = grp30(y ? cap30(y[1]) : m[1]);
  if (!w) return false;
  return x30(script, 'prot30', { w, ...(y && { you: true }), q, ...C });
});
/** Righe composte: "… gets +2/+0 and has protection from the last chosen color", "has X, protection from Y". */
defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^(Equipped creature|Enchanted creature) (gets [+-]\d+\/[+-]\d+) and has (protection from [^,"]+)$/.exec(l))) return [[`${m[1]} ${m[2]}.`, `${m[1]} has ${m[3]}.`]];
  return undefined;
});
function qOk(state: GameState, w: Permanent, x: Permanent | undefined, src: CardObject, q: Q30): boolean {
  const ctl = findPerm(state, src.id)?.controller ?? state.stack.find((s) => s.source.id === src.id)?.controller ?? src.owner;
  const onBf = findPerm(state, src.id);
  switch (q.k) {
    case 'sp': return q.sp!.split(/ or (?!greater\b|less\b)/).some((s) => castSpec16(src, s));
    case 'mvLe': return cmcOf(src) <= q.n!;
    case 'mvGe': return cmcOf(src) >= q.n!;
    case 'own': return !!x && colorsOf(src).some((c) => colorsOf(x.obj).includes(c));
    case 'mine': return colorsOf(src).some((c) => state.battlefield.some((y) => y.controller === w.controller && colorsOf(y.obj).includes(c)));
    case 'pl': return w.enchantedPlayer !== undefined && ctl === w.enchantedPlayer;
    case 'opps': return ctl !== w.controller;
    case 'col': return !!w.chosenColor && colorsOf(src).includes(w.chosenColor);
    case 'type': return !!w.chosenType && isCreature(src) && hasSubtype(src, w.chosenType);
    case 'ct': return !!w.x11?.cardType && isType(src, String(w.x11.cardType));
    case 'ex': { const e = exiledWith25(state, w).at(-1); return !!e && ['Artifact', 'Creature', 'Enchantment', 'Instant', 'Sorcery', 'Planeswalker', 'Land', 'Battle', 'Kindred'].some((t) => new RegExp(`\\b${t}\\b`).test(frontTl28(e)) && isType(src, t)); }
    case 'par': return !!w.x11?.odd30 && (cmcOf(src) % 2 === 1) === (w.x11.odd30 === 'odd');
    case 'mvNot': return w.x11?.num30 !== undefined && cmcOf(src) !== Number(w.x11.num30);
    case 'mvAmong': return state.battlefield.some((y) => y.controller === w.controller && isType(y.obj, 'Artifact') && cmcOf(y.obj) === cmcOf(src));
    case 'ctr': return !!onBf && ctrs29(onBf, q.sp!) > 0;
    case 'now': return !onBf || src.x11?.castOn30 === state.turn;
    case 'ring': return Object.values((st11(state).ring ?? {}) as Record<number, { bearer?: number }>).some((r) => r?.bearer === src.id);
    case 'name': return !!w.obj.x11?.name21 && (src.card.faces?.[0]?.name ?? src.card.name) === w.obj.x11.name21;
    // Ondata 32: "spells that are one or more colors": una magia (in pila o mentre la si lancia), non un permanente né un'abilità.
    case 'spCol32': return !onBf && colorsOf(src).length > 0 && (isType(src, 'Instant') || isType(src, 'Sorcery') || isType(src, 'Aura') || state.stack.some((i) => i.kind === 'spell' && i.source.id === src.id));
    case 'spellInst': return false;
  }
}
/** Il permanente ha protezione da questa fonte (regole di quest'area)? */
export function prot30(state: GameState, o: CardObject, src: CardObject): boolean {
  const rs = rules30<Prot30>(state, 'prot30');
  if (!rs.length) return false;
  const x = findPerm(state, o.id);
  return !!x && rs.some(([w, r]) => !!r.w && any30(state, w, x, r.w) && !(r.c && !gate9Open(state, w.controller, r.c, w)) && r.q.some((q) => qOk(state, w, x, src, q)));
}
export const protPl30 = (state: GameState, p: PlayerId, src: CardObject): boolean => rules30<Prot30>(state, 'prot30', p).some(([w, r]) => !!r.you && !(r.c && !gate9Open(state, p, r.c, w)) && r.q.some((q) => qOk(state, w, undefined, src, q)));

// ---------------------------------------------------------------------------------------------
// Costi delle magie
// ---------------------------------------------------------------------------------------------

type Cost30 = { who?: 'opp' | 'any'; sp?: string; first?: 'turn' | 'mine'; myTurn?: boolean; more?: boolean; n: string; cnt?: Cnt29; own?: 'share' | 'extg' | 'mvTg' | 'casts' | 'tgts' | 'chCols'; x?: boolean; mut?: boolean; adv?: boolean; tgp?: boolean; tg?: G30[]; nm?: boolean; ct?: boolean; noKw?: string; c?: string; ep?: boolean };
const MANA = '((?:\\{[^}]+\\})+)';
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/\bcosts?\b/.test(line)) return false;
  const l = line.replace(/\.$/, '').replace(/ {2,}/g, ' ');
  let m: RegExpExecArray | null;
  const add = (r: Cost30) => x30(script, 'cost30', r);
  if ((m = /^Each (.*?)spell a player casts costs \{1\} more to cast for each other spell that player has cast this turn$/.exec(l))) return add({ who: 'any', n: '{1}', more: true, own: 'casts' });
  if ((m = new RegExp(`^The first (.*?)spell (with flying |with \\{X\\} in its mana cost )?you cast (with \\{X\\} in its mana cost )?(each turn|during each of your turns) costs ${MANA} less to cast(?: for each (.+?))?( and can be cast as though it had flash)?$`).exec(l))) {
    const sp = spell29(m[1].trim() + (m[2] === 'with flying ' ? '' : ''));
    const cnt = m[6] ? count29(m[6]) : undefined;
    if (sp === undefined || (m[6] && !cnt)) return false;
    const spf = m[2] === 'with flying ' ? `${sp} with flying` : sp;
    const first = m[4] === 'each turn' ? 'turn' : 'mine';
    if (m[7]) x30(script, 'flash30', { sp: spf, first });
    return add({ sp: spf, first, n: m[5], ...(cnt && { cnt }), ...((/X/.test(m[2] ?? '') || m[3]) && { x: true }) });
  }
  if ((m = /^During your turn, spells your opponents cast cost \{1\} more to cast and abilities your opponents activate cost \{1\} more to activate unless they're mana abilities$/.exec(l))) { add({ who: 'opp', n: '{1}', more: true, myTurn: true }); return x30(script, 'act29', { who: 'opp', more: true, n: 1, myTurn: true, notMana: true }); }
  if ((m = new RegExp(`^Spells you cast cost ${MANA} less to cast for each card type they share with cards exiled with ~$`).exec(l))) return add({ n: m[1], own: 'extg' });
  if ((m = new RegExp(`^Spells you cast that share a card type with the exiled card cost ${MANA} less to cast$`).exec(l))) return add({ n: m[1], own: 'share' });
  if ((m = new RegExp(`^Spells (you|your opponents) cast cost ${MANA} (less|more) to cast for each target$`).exec(l))) return add({ ...(m[1] !== 'you' && { who: 'opp' as const }), n: m[2], ...(m[3] === 'more' && { more: true }), own: 'tgts' });
  if ((m = new RegExp(`^(?:(.+?) )?[Ss]pells (you|your opponents) cast that target (enchanted creature|~) cost ${MANA} (less|more) to cast$`).exec(l))) { const sp = spell29(m[1] ?? ''); return sp === undefined ? false : add({ ...(m[2] !== 'you' && { who: 'opp' as const }), sp, tg: m[3] === '~' ? [{ k: 'self' }] : [{ k: 'host' }], n: m[4], ...(m[5] === 'more' && { more: true }) }); }
  if ((m = new RegExp(`^Each creature spell you cast costs ${MANA} less to cast if it has mutate$`).exec(l))) return add({ sp: 'creature', mut: true, n: m[1] });
  if ((m = new RegExp(`^Permanent spells you cast that have an Adventure cost ${MANA} less to cast$`).exec(l))) return add({ adv: true, n: m[1] });
  if ((m = new RegExp(`^Each creature spell you cast with toughness greater than its power costs ${MANA} less to cast$`).exec(l))) return add({ sp: 'creature', tgp: true, n: m[1] });
  if ((m = new RegExp(`^Spells of the chosen type cost ${MANA} more to cast$`).exec(l))) return add({ who: 'any', ct: true, n: m[1], more: true });
  if ((m = new RegExp(`^Spells with the chosen name (you cast|enchanted player casts) cost ${MANA} (less|more) to cast$`).exec(l))) return add({ nm: true, ...(m[1] !== 'you cast' && { ep: true, who: 'any' as const }), n: m[2], ...(m[3] === 'more' && { more: true }) });
  if ((m = new RegExp(`^Each spell you cast costs ${MANA} less to cast for each of the chosen colors it is$`).exec(l))) return add({ n: m[1], own: 'chCols' });
  // Costi delle parole chiave.
  if ((m = /^(Ninjutsu|Equip|Boast) (?:abilities|costs) you (?:activate|pay) cost \{(\d+)\} less(?: to activate)?(?: for each (.+))?$/.exec(l))) { const cnt = m[3] ? count29(m[3]) : undefined; return m[3] && !cnt ? false : x30(script, 'kw30', { k: m[1].toLowerCase(), n: Number(m[2]), ...(cnt && { cnt }) }); }
  if ((m = /^(Unlock|Dash|Blitz|Flashback) costs you pay cost \{(\d+)\} less(?: for each time you've cast your commander from the command zone this game)?$/.exec(l))) return x30(script, 'kw30', { k: m[1].toLowerCase(), n: Number(m[2]), ...(/for each time/.test(l) && { cmd: true }) });
  if ((m = /^(Buyback) costs cost \{(\d+)\} less$/.exec(l))) return x30(script, 'kw30', { k: 'buyback', n: Number(m[2]) });
  if ((m = /^Flashback costs your opponents pay cost \{(\d+)\} more$/.exec(l))) return x30(script, 'kw30', { k: 'flashback', n: -Number(m[1]), who: 'opp' });
  if ((m = /^Plotting cards from your hand costs \{(\d+)\} less$/.exec(l))) return x30(script, 'kw30', { k: 'plot', n: Number(m[1]) });
  if (/^Foretelling cards from your hand costs \{1\} less and can be done on any player's turn$/.test(l)) return x30(script, 'kw30', { k: 'foretell', n: 1, any: true });
  if (/^The first card you foretell each turn costs \{0\} to foretell$/.test(l)) return x30(script, 'kw30', { k: 'foretell', n: 99, first: true });
  if ((m = /^All morph costs cost \{(\d+)\} more$/.exec(l))) return x30(script, 'kw30', { k: 'morph', n: -Number(m[1]), who: 'any' });
  // Abilità attivate.
  if ((m = /^The first activated ability( of an artifact)? you activate (each turn|during your turn)( that targets a creature you control)? costs \{(\d+)\} less to activate$/.exec(l))) return x30(script, 'acL30', { first: m[2] === 'each turn' ? 'turn' : 'mine', n: Number(m[4]), ...(m[1] && { sp: 'artifact' }), ...(m[3] && { tg: 'creature' }) });
  if ((m = /^Abilities you activate that aren't mana abilities cost \{(\d+)\} less to activate\. This effect can't reduce the mana in that cost to less than one mana$/.exec(l))) return x30(script, 'acL30', { n: Number(m[1]), min: true });
  if ((m = /^Equip abilities you activate that target enchanted creature cost \{(\d+)\} less to activate$/.exec(l))) return x30(script, 'acL30', { n: Number(m[1]), eq: true, tg: 'host' });
  if ((m = /^As long as it's your turn, creatures you control have (.+) and equip abilities you activate cost \{(\d+)\} less to activate$/.exec(l))) { x30(script, 'st29', { w: [{ k: 'grp', who: 'you', sp: 'creature' }], c: 'myTurn18', kws: [m[1]] }); return x30(script, 'kw30', { k: 'equip', n: Number(m[2]), mine: true }); }
  if ((m = /^~'s equip ability costs \{(\d+)\} less to activate if it targets an? (.+)$/.exec(l))) { const sp = desc29(m[2]); return sp ? x30(script, 'eqL30', { n: Number(m[1]), sp }) : false; }
  return false;
});
/** "Equip {4}. This ability costs {1} less to activate for each color of the creature it targets." */
defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^(Equip \{\d+\})\. This ability costs \{(1|X)\} less to activate(?: for each (color of|\+1\/\+1 counter on) the creature it targets|, where X is the power of the creature it targets)$/.exec(l))) return [[`${m[1]}`, `EQL30 ${m[3] === 'color of' ? 'colors' : m[3] ? 'ctr' : 'power'}`]];
  if ((m = /^(.+? spells) you cast have affinity for ([A-Z][a-z]+?)s$/.exec(l))) return [[`${m[1]} you cast cost {1} less to cast for each ${m[2]} you control.`]];
  if ((m = /^Spells you cast (with .+?) (cost \{\d+\} less to cast) and can't be countered$/.exec(l))) return [[`Spells you cast ${m[1]} ${m[2]}.`, `Spells you cast ${m[1]} can't be countered.`]];
  return undefined;
});
defineFirstLine((script, line) => { const m = /^EQL30 (colors|ctr|power)\.?$/.exec(line); return m ? x30(script, 'eqL30', { n: 1, own: m[1] }) : false; });
const cast30 = (state: GameState, p: PlayerId): CardObject[] => { const v = st11(state)[`cl23:${p}`] as { t: number; o: CardObject[] } | undefined; return v?.t === state.turn ? v.o : []; };
const hasXc = (o: CardObject) => /\{X\}/.test(o.card.faces?.[0]?.manaCost ?? o.card.manaCost);
export const TYPES30 = ['Artifact', 'Creature', 'Enchantment', 'Instant', 'Sorcery', 'Planeswalker', 'Land', 'Battle', 'Kindred'];
const ctypes = (o: CardObject) => TYPES30.filter((t) => new RegExp(`\\b${t}\\b`).test(frontTl28(o)));
const okFirst = (state: GameState, w: Permanent, p: PlayerId, r: { first?: string; sp?: string; x?: boolean }) => !r.first || ((r.first !== 'mine' || state.active === w.controller) && !cast30(state, p).some((o) => (!r.sp || castSpec16(o, r.sp)) && (!r.x || hasXc(o))));
type Ch = { kicked?: boolean; buyback?: boolean; dash?: boolean; blitz?: boolean };
/** Gli ultimi ritocchi al costo di una magia (chiamata da `costOf`). */
export function spellCost30(state: GameState, o: CardObject, cost: ManaCost, ch: Ch, targets: TargetRef[] | undefined, flashback: boolean) {
  const p = o.owner;
  const drop = (n: string, k: number) => { const c = parseCost(n); for (let i = 0; i < k; i++) { cost.generic = Math.max(0, cost.generic - c.generic); for (const pip of c.pips) { const j = cost.pips.findIndex((q) => q.includes(pip[0])); if (j >= 0) cost.pips.splice(j, 1); else cost.generic = Math.max(0, cost.generic - 1); } } };
  for (const [w, r] of rules30<Cost30>(state, 'cost30')) {
    if (r.ep ? w.enchantedPlayer !== p : r.who === 'any' ? false : (r.who === 'opp') === (w.controller === p)) continue;
    if (r.myTurn && state.active !== w.controller) continue;
    if (r.sp && !castSpec16(o, r.sp)) continue;
    if (r.x && !hasXc(o)) continue;
    if (!okFirst(state, w, p, r)) continue;
    if (r.mut && !/^Mutate\b/m.test(o.card.oracleText)) continue;
    if (r.adv && !(o.card.layout === 'adventure' || (o.card.faces ?? []).some((f) => /\bAdventure\b/.test(f.typeLine)))) continue;
    if (r.tgp && !(Number(o.card.toughness ?? 0) > Number(o.card.power ?? 0))) continue;
    if (r.ct && !(w.x11?.cardType && isType(o, String(w.x11.cardType)))) continue;
    if (r.nm && String(w.obj.x11?.name21 ?? '\0') !== (o.card.faces?.[0]?.name ?? o.card.name)) continue;
    if (r.tg && !(targets ?? []).some((t) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return !!x && any30(state, w, x, r.tg!); })) continue;
    let k = r.cnt ? evalFor29(state, w.controller, r.cnt, w.obj) : 1;
    if (r.own === 'share' || r.own === 'extg') { const ts = new Set((r.own === 'share' ? exiledWith25(state, w).slice(-1) : exiledWith25(state, w)).flatMap(ctypes)); k = ctypes(o).filter((t) => ts.has(t)).length; if (r.own === 'share') k = Math.min(1, k); }
    if (r.own === 'casts') k = cast30(state, p).length;
    if (r.own === 'tgts') k = (targets ?? []).length;
    if (r.own === 'chCols') k = colorsOf(o).filter((c) => String(w.x11?.cols30 ?? '').includes(c)).length;
    if (k <= 0) continue;
    if (r.more) { const c = parseCost(r.n); cost.generic += c.generic * k; for (let i = 0; i < k; i++) cost.pips.push(...c.pips); } else drop(r.n, k);
  }
  cost.generic = Math.max(0, cost.generic - targetLess30(state, o, targets) - (sacLess30(state, o, (ch as { kicks11?: number }).kicks11 ?? 0) ?? 0));
  for (const [k, on] of [['buyback', ch.buyback], ['dash', ch.dash], ['blitz', ch.blitz], ['flashback', flashback]] as const) if (on) cost.generic = kwCost30(state, p, k, cost).generic;
}
type Kw30 = { k: string; n: number; cnt?: Cnt29; who?: 'opp' | 'any'; first?: boolean; cmd?: boolean; mine?: boolean; any?: boolean };
/** Il costo di una parola chiave dopo sconti e aumenti. */
export function kwCost30(state: GameState, p: PlayerId, k: string, cost: ManaCost): ManaCost {
  const c = { generic: cost.generic, pips: [...cost.pips] };
  for (const [w, r] of rules30<Kw30>(state, 'kw30')) {
    if (r.k !== k || (r.who === 'any' ? false : (r.who === 'opp') === (w.controller === p))) continue;
    if (r.mine && state.active !== w.controller) continue;
    if (r.first && st11(state)[`kwU30:${k}:${p}`] === state.turn) continue;
    const n = r.n * (r.cnt ? evalFor29(state, w.controller, r.cnt, w.obj) : r.cmd ? Object.values(state.players[p].commanderCasts).reduce((a, b) => a + b, 0) : 1);
    if (r.first) return { generic: 0, pips: [] };
    c.generic = Math.max(0, c.generic - n);
  }
  return c;
}
export const kwUsed30 = (state: GameState, p: PlayerId, k: string) => { st11(state)[`kwU30:${k}:${p}`] = state.turn; };
export const foretellAny30 = (state: GameState, p: PlayerId): boolean => rules30<Kw30>(state, 'kw30', p).some(([, r]) => r.k === 'foretell' && !!r.any);
interface AcL30 { first?: 'turn' | 'mine'; n: number; sp?: string; tg?: 'creature' | 'host'; eq?: boolean; min?: boolean }
const EQ = /^(?:[A-Z][^—]* — )?Equip\b/;
/** Il costo di un'abilità attivata dopo gli sconti di quest'area. */
export function abilityCost30(state: GameState, perm: Permanent, ab: ActivatedAbility, cost: ManaCost, targets: TargetRef[] | undefined, legal: () => TargetRef[]): ManaCost {
  let c = { generic: cost.generic, pips: [...cost.pips] };
  c = act312(state, perm, ab, c);
  const p = perm.controller;
  const equip = EQ.test(ab.text);
  const ts = () => (targets ?? legal()).map((t) => (t.kind === 'perm' ? findPerm(state, t.id) : undefined)).filter((x): x is Permanent => !!x);
  if (equip) {
    c = kwCost30(state, p, 'equip', c);
    for (const r of rules30<{ n: number; own?: string; sp?: string }>(state, 'eqL30', p).filter(([w]) => w === perm).map(([, y]) => y)) {
      const v = ts().map((x) => (r.sp ? (permSpec18(x, r.sp) ? r.n : 0) : r.own === 'colors' ? colorsOf(x.obj).length : r.own === 'ctr' ? Math.max(0, x.counters ?? 0) : Math.max(0, power(x))));
      c.generic = Math.max(0, c.generic - Math.max(0, ...v));
    }
  }
  if (/^Boast\b/.test(ab.text) || ab.boast17) c = kwCost30(state, p, 'boast', c);
  for (const [w, r] of rules30<AcL30>(state, 'acL30', p)) {
    if (r.first && ((r.first === 'mine' && state.active !== p) || st11(state)[`acU30:${w.obj.id}`] === state.turn)) continue;
    if (r.eq && !equip) continue;
    if (r.sp && !permSpec18(perm, r.sp)) continue;
    if (r.tg && !ts().some((x) => (r.tg === 'host' ? w.attachedTo === x.obj.id : isCreature(x.obj) && x.controller === p))) continue;
    c.generic = Math.max(r.min && !c.pips.length ? Math.min(c.generic, 1) : 0, c.generic - r.n);
  }
  return c;
}
/** Dopo l'attivazione: la "prima abilità del turno" è usata. */
export function activated30(state: GameState, perm: Permanent, ab: ActivatedAbility, targets: TargetRef[]) {
  void ab;
  for (const [w, r] of rules30<AcL30>(state, 'acL30', perm.controller)) if (r.first && (!r.sp || permSpec18(perm, r.sp)) && (!r.tg || targets.some((t) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return !!x && isCreature(x.obj) && x.controller === perm.controller; }))) st11(state)[`acU30:${w.obj.id}`] = state.turn;
}

// ---------------------------------------------------------------------------------------------
// Non si può lanciare
// ---------------------------------------------------------------------------------------------

interface Cant30 { who: 'you' | 'opp' | 'any' | 'ep'; sp?: string; x?: boolean; when?: 'combat' | 'mine'; num?: boolean; nm?: boolean; ex?: boolean; from?: string[]; more?: string; land?: boolean; noLoy?: boolean; act?: boolean; type?: string; act2?: boolean; max?: number; share?: boolean; same?: boolean }
defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/can't|can cast|only/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const add = (r: Cant30) => x30(script, 'cant30', r);
  const WHO: Record<string, Cant30['who']> = { 'Your opponents': 'opp', Players: 'any', You: 'you', 'Enchanted player': 'ep' };
  if ((m = /^(Your opponents|Players) can't cast spells during combat$/.exec(l))) return add({ who: WHO[m[1]], when: 'combat' });
  if (/^Noncreature spells with \{X\} in their mana costs can't be cast$/.test(l)) return add({ who: 'any', sp: 'noncreature', x: true });
  if (/^Noncreature spells with mana value equal to the chosen number can't be cast$/.test(l)) return add({ who: 'any', sp: 'noncreature', num: true });
  if ((m = /^(.+? spells(?: with .+)?) can't be cast$/.exec(l))) { const sp = spell29(m[1].replace(/ spells(?= with|$)/, '')); return sp ? add({ who: 'any', sp }) : false; }
  if ((m = /^(Your opponents|Players) can't cast (spells with mana value .+)$/.exec(l))) { const sp = spell29(m[2].replace(/^spells /, ' ')); return sp ? add({ who: WHO[m[1]], sp }) : false; }
  if (/^Your opponents can't cast spells with the same name as a card exiled with ~$/.test(l)) return add({ who: 'opp', ex: true });
  if ((m = /^Players can't cast (?:(.+?) )?spells from (graveyards|exile|graveyards or exile)$/.exec(l))) { const sp = spell29(m[1] ?? ''); return sp === undefined ? false : add({ who: 'any', sp, from: [...(/grave/.test(m[2]) ? ['gy'] : []), ...(/exile/.test(m[2]) ? ['exile'] : [])] }); }
  if (/^Players can't cast spells from graveyards or activate abilities of cards in graveyards$/.test(l)) return add({ who: 'any', from: ['gy'], act2: true });
  if (/^Your opponents can't play land cards from graveyards$/.test(l)) return add({ who: 'opp', from: ['gy'], land: true });
  if (/^Players can't cast spells of the chosen type$/.test(l)) return add({ who: 'any', type: 'ct' });
  if ((m = /^You can't cast ~ if (.+)$/.exec(l)) && !script.castOnly21) { const c = cond18(m[1].replace(/^you've played a land this turn$/, 'you played a land this turn')); if (!c) return false; script.castOnly21 = `g18:not22:${c}`; return true; }
  if (/^You can't play lands if ~ was cast this turn$/.test(l)) return x30(script, 'rockJ30', {});
  if (/^You can cast spells only during your turn and you can cast no more than two spells each turn$/.test(l)) { add({ who: 'you', when: 'mine' }); return add({ who: 'you', max: 2 }); }
  if (/^Players can't cast spells that share a color with the spell most recently cast this turn$/.test(l)) return add({ who: 'any', share: true });
  if (/^Players can't cast spells with the same name as a nontoken permanent$/.test(l)) return add({ who: 'any', same: true });
  if (/^Players can't play nonbasic lands with the same name as a nontoken permanent$/.test(l)) return x30(script, 'landNm30', {});
  if (/^Cast ~ only if no permanents named ~ are on the battlefield$/.test(l)) { x30(script, 'castNo30', {}); return true; }
  return false;
});
const zone = (state: GameState, o: CardObject) => { const p = state.players[o.owner]; return p.hand.includes(o) ? 'hand' : p.graveyard.includes(o) ? 'gy' : p.exile.includes(o) ? 'exile' : p.library[0] === o ? 'lib' : 'cmd'; };
/** Il giocatore può lanciare questa magia (o giocare questa terra)? */
export function castable30(state: GameState, p: PlayerId, o: CardObject): boolean {
  if (TSELF31.noCast?.(state, p, o)) return false;
  if (tooMany30(state, p, o)) return false;
  if (scriptFor(o.card).x11?.gyOnly30 && !state.players[o.owner].graveyard.includes(o)) return false;
  if (scriptFor(o.card).x11?.castNo30 && state.battlefield.some((x) => x.obj.card.name === o.card.name)) return false;
  const land = isLand(o);
  if (land && rules30(state, 'landNm30').length && !isType(o, 'Basic') && state.battlefield.some((x) => !x.obj.token && !x.obj.isToken && x.obj.card.name === o.card.name)) return false;
  return !rules30<Cant30>(state, 'cant30').some(([w, r]) => {
    if (r.who === 'you' ? w.controller !== p : r.who === 'opp' ? w.controller === p : r.who === 'ep' && w.enchantedPlayer !== p) return false;
    if (land !== !!r.land) return false;
    if (r.when === 'combat' && state.step !== 'attack' && state.step !== 'block') return false;
    if (r.when === 'mine') return state.active !== p;
    if (r.max !== undefined) return (state.castsThisTurn?.[p] ?? 0) >= r.max;
    if (r.sp && !castSpec16(o, r.sp)) return false;
    if (r.x && !hasXc(o)) return false;
    if (r.num && !(w.x11?.num30 !== undefined && cmcOf(o) === Number(w.x11.num30))) return false;
    if (r.ex && !exiledWith25(state, w).some((e) => e.card.name === o.card.name)) return false;
    if (r.from && !r.from.includes(zone(state, o))) return false;
    if (r.type === 'ct' && !(w.x11?.cardType && isType(o, String(w.x11.cardType)))) return false;
    if (r.share) { const last = log28(state).ev.filter((e) => e.e === 'cast').at(-1)?.c; if (!last || !colorsOf(o).some((c) => last.colors.includes(c))) return false; }
    if (r.same && !state.battlefield.some((x) => !x.obj.token && !x.obj.isToken && x.obj.card.name === o.card.name)) return false;
    return true;
  });
}
/** Lampo dato da queste regole. */
export const flash30 = (state: GameState, p: PlayerId, o: CardObject): boolean => targetFlash30(state, o) || topFlash30(state, p, o) || flashAll30(state, o) || rules30<{ sp?: string; first?: string }>(state, 'flash30', p).some(([w, r]) => (!r.sp || castSpec16(o, r.sp)) && okFirst(state, w, p, r));
defineFirstLine((script, line, isSpell) => {
  if (isSpell) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if ((m = /^You may cast the first (.+?) spell you cast each turn as though it had flash$/.exec(l))) { const sp = spell29(m[1]); return sp ? x30(script, 'flash30', { sp, first: 'turn' }) : false; }
  if (/^Combat damage that would be dealt by creatures you control can't be prevented$/.test(l)) return x30(script, 'noPrev30', { sp: 'creature', combat: true });
  // Abilità usabili più volte.
  if ((m = /^You may activate the loyalty abilities of (planeswalkers you control|~) twice each turn rather than only once$/.exec(l))) return x30(script, 'loy30', { self: m[1] === '~' });
  if (/^Creatures you control can boast twice during each of your turns rather than once$/.test(l)) return x30(script, 'boast30', {});
  if (/^As long as ~ entered this turn, you may activate ~'s loyalty abilities any time you could cast an instant$/.test(l)) { script.statics.instantLoyalty = 'enteredTurn'; return true; }
  if (/^Planeswalkers' loyalty abilities you activate cost an additional \[\+1\] to activate$/.test(l)) return x30(script, 'carth30', {});
  if (/^Planeswalkers you control aren't put into their owners' graveyards for having 0 loyalty$/.test(l)) return x30(script, 'pw030', {});
  // Ricerche.
  if ((m = /^(Your opponents|Players) can't search libraries$/.exec(l))) return x30(script, 'lib30', { who: m[1] === 'Players' ? 'any' : 'opp' });
  if (/^Players can't search libraries\. Any player may pay \{2\} for that player to ignore this effect until end of turn$/.test(l)) return x30(script, 'lib30', { who: 'any', pay: 2 });
  if (/^Spells and abilities your opponents control can't cause their controller to search their library$/.test(l)) return x30(script, 'lib30', { who: 'opp' });
  if ((m = /^If an opponent would search a library, that player searches the top (\w+) cards of that library instead$/.exec(l))) return x30(script, 'lib30', { who: 'opp', top: num30(m[1]) });
  return false;
});
export const noPrev30 = (state: GameState, src: CardObject, combat: boolean): boolean => rules30<{ sp: string; combat?: boolean }>(state, 'noPrev30').some(([w, r]) => { const x = findPerm(state, src.id); return !!x && x.controller === w.controller && (!r.combat || combat) && permSpec18(x, r.sp); });
/** Quante volte si possono usare le abilità di fedeltà in un turno. */
export const loyMax30 = (state: GameState, x: Permanent): number => (rules30<{ self?: boolean }>(state, 'loy30', x.controller).some(([w, r]) => !r.self || w === x) ? 2 : 1) + (x.x11?.loy312t === state.turn ? Number(x.x11.loy312n ?? 0) : 0) + ((x.x11?.due31 as { t: number; n: number } | undefined)?.t === state.turn ? (x.x11!.due31 as { n: number }).n : 0);
export const loyUsed30 = (state: GameState, x: Permanent): number => { const v = x.x11?.loyN30 as { t: number; n: number } | undefined; return x.loyaltyUsedTurn !== state.turn ? 0 : v?.t === state.turn ? v.n : 1; };
export const loyUse30 = (state: GameState, x: Permanent) => { bag(x).loyN30 = { t: state.turn, n: loyUsed30(state, x) + 1 }; };
export const loyPlus30 = (state: GameState, p: PlayerId): number => rules30(state, 'carth30', p).length;
export const pwStay30 = (state: GameState, x: Permanent): boolean => rules30(state, 'pw030', x.controller).length > 0;
export const boast2_30 = (state: GameState, p: PlayerId): boolean => rules30(state, 'boast30', p).length > 0;
/** Il pezzo di grimorio in cui `p` può cercare. */
export function lib30(state: GameState, p: PlayerId): CardObject[] {
  let lib = state.players[p].library;
  for (const [w, r] of rules30<{ who: 'any' | 'opp'; pay?: number; top?: number }>(state, 'lib30')) {
    if (r.who === 'opp' && w.controller === p) continue;
    if (r.top) { lib = lib.slice(0, r.top); continue; }
    if (r.pay) {
      if (st11(state)[`arb30:${w.obj.id}:${p}`] === state.turn) continue;
      const plan = planPayment(state, p, { generic: r.pay, pips: [] });
      if (plan) { pay(state, p, plan); st11(state)[`arb30:${w.obj.id}:${p}`] = state.turn; log(state, `${state.players[p].name} paga {${r.pay}} per poter cercare (${w.obj.card.name}).`, p); continue; }
    }
    log(state, `${state.players[p].name} non può cercare nel grimorio (${w.obj.card.name}).`, p);
    return [];
  }
  return lib;
}

// ---------------------------------------------------------------------------------------------
// Conteggi
// ---------------------------------------------------------------------------------------------

defineCount<{ k: string; a?: string; b?: string; n?: number }>({
  id: 'cast30',
  read: (c0) => {
    const c = c0.replace(/^the number of /, '');
    let m: RegExpExecArray | null;
    if (/^cards in your graveyard that are instant cards, sorcery cards, and\/or have an Adventure$/.test(c)) return { k: 'advGy' };
    if (/^card you own in exile and in your graveyard that's an instant card, a sorcery card, or a card that has an Adventure$/.test(c)) return { k: 'advBoth' };
    if (/^counters? among players and permanents$/.test(c)) return { k: 'allCtr' };
    if (/^different mana values? among cards in your graveyard$/.test(c)) return { k: 'gyMvAll' };
    if (/^creature types? among creatures you control$/.test(c)) return { k: 'ctypes' };
    if (/^instant and sorcery spells? you've cast this turn$/.test(c)) return { k: 'isCast' };
    if (/^(?:the )?total amount of noncombat damage dealt to your opponents this turn$/.test(c)) return { k: 'ncDmg' };
    if (/^card types? among permanents you've sacrificed this turn$/.test(c)) return { k: 'sacTypes' };
    if ((m = /^lands? you control with an? ([a-z]+) counter on (?:it|them)$/.exec(c))) return { k: 'landCtr', a: m[1] };
    if (/^(?:the )?attacking creatures$/.test(c)) return { k: 'atk' };
    if ((m = /^nontoken (.+?) you control$/.exec(c))) { const sp = desc29(m[1]); return sp ? { k: 'nontok', a: sp } : undefined; }
    if (/^players? who has lost the game$/.test(c)) return { k: 'lost' };
    if (/^opponents? whose life total is less than half their starting life total$/.test(c)) return { k: 'half' };
    if (/^(?:lands? you control but don't own)$/.test(c)) return { k: 'stolenLand' };
    if (/^your devotion to .+$/.test(c)) return undefined;
    if (/^the life you are below your starting life total$/.test(c)) return { k: 'below' };
    if (/^cards? your opponents own in exile$/.test(c)) return { k: 'oppExile' };
    if (/^foretold cards? you own in exile$/.test(c)) return { k: 'foretold' };
    if (/^(?:total number of )?rad counters among players$/.test(c) || /^the total number of rad counters among players$/.test(c0)) return { k: 'radAll' };
    if (/^rad counters? you have$/.test(c)) return { k: 'radMe' };
    if ((m = /^greatest power among creature cards in all graveyards$/.exec(c.replace(/^the /, '')))) return { k: 'gpGy' };
    if ((m = /^other creatures you control with base power (\d+)$/.exec(c))) return { k: 'base1', n: Number(m[1]) };
    if (/^creatures you control with base power or toughness 1$/.test(c.replace(/^creature /, 'creatures '))) return { k: 'base1or' };
    if (/^point of bushido it has$/.test(c)) return undefined;
    if (/^creatures you control that are (.+?) and\/or (.+)$/.test(c)) { const q = /^creatures you control that are (.+?) and\/or (.+)$/.exec(c)!; const a = desc29(q[1]); const b = desc29(q[2]); return a && b ? { k: 'eit', a, b } : undefined; }
    if (/^\{E\} you've paid or lost this turn$/.test(c)) return { k: 'eLost' };
    if (/^creatures you control$/.test(c)) return undefined;
    if (/^basic land types? among lands your opponents control$/.test(c)) return { k: 'oppDom' };
    if ((m = /^(.+?) cards? exiled with (?:it|~)$/.exec(c)) && /^instant and sorcery$/.test(m[1])) return { k: 'exIS' };
    if (/^loyalty counters? on planeswalkers you control$/.test(c)) return { k: 'loyAll' };
    if (/^mana spent to cast it$/.test(c)) return { k: 'spent' };
    if (/^colors? of mana spent to cast it$/.test(c)) return { k: 'colSpent' };
    if (/^greatest mana value among noncreature permanents you control and noncreature cards in your graveyard$/.test(c.replace(/^the /, ''))) return { k: 'gmvNc' };
    if ((m = /^(?:tapped lands|nonbasic lands|creatures) enchanted player controls$/.exec(c))) return { k: 'epCtl', a: /^tapped/.test(c) ? 'tapped land' : /^nonb/.test(c) ? 'nonbasic land' : 'creature' };
    if ((m = /^cards in enchanted player's (hand|graveyard)$/.exec(c))) return { k: 'epZone', a: m[1] };
    if (/^green creature cards in enchanted player's graveyard$/.test(c)) return { k: 'epZone', a: 'graveyard', b: 'green creature' };
    if (/^highest life total among players$/.test(c)) return undefined;
    return undefined;
  },
  value: ({ state, player, r, source }) => {
    const me = state.players[player];
    const bf = state.battlefield;
    const x = source && findPerm(state, source.id);
    const adv = (o: CardObject) => isType(o, 'Instant') || isType(o, 'Sorcery') || o.card.layout === 'adventure' || (o.card.faces ?? []).some((f) => /\bAdventure\b/.test(f.typeLine));
    const subs = (o: CardObject) => (o.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter((s) => /^[A-Z]/.test(s) && !['Equipment', 'Vehicle', 'Aura', 'Food', 'Clue', 'Treasure', 'Saga'].includes(s));
    const ep = x?.enchantedPlayer;
    const nn = (v: string | undefined) => { const k = parseInt(v ?? '0', 10); return Number.isFinite(k) ? k : 0; };
    switch (r.k) {
      case 'advGy': return me.graveyard.filter((o) => o !== source && adv(o)).length;
      case 'advBoth': return [...me.graveyard, ...me.exile].filter((o) => o !== source && adv(o)).length;
      case 'allCtr': return bf.reduce((s, y) => s + ctrs29(y, 'any') + (y.lore ?? 0) + (y.defense ?? 0), 0) + state.players.reduce((s, p) => s + p.poison + (p.energy ?? 0) + Number((st11(state).exp21 as Record<number, number> | undefined)?.[p.id] ?? 0) + Number(p.x11?.rad22 ?? 0), 0);
      case 'gyMvAll': return new Set(me.graveyard.map(cmcOf)).size;
      case 'ctypes': return new Set(bf.filter((y) => y.controller === player && isCreature(y.obj)).flatMap((y) => subs(y.obj))).size;
      case 'isCast': return cast30(state, player).filter((o) => o !== source && (isType(o, 'Instant') || isType(o, 'Sorcery'))).length;
      case 'ncDmg': return log28(state).ev.filter((e) => e.e === 'dmg' && e.f === 'noncombat' && e.to === undefined && e.q !== undefined && e.q !== player).reduce((s, e) => s + (e.n ?? 0), 0);
      case 'sacTypes': return new Set(log28(state).ev.filter((e) => e.e === 'sac' && e.p === player && e.c).flatMap((e) => TYPES30.filter((t) => new RegExp(`\\b${t}\\b`).test(e.c!.typeLine)))).size;
      case 'landCtr': return bf.filter((y) => y.controller === player && isLand(y.obj) && ctrs29(y, r.a!) > 0).length;
      case 'atk': return state.attacks.length;
      case 'nontok': return bf.filter((y) => y.controller === player && !y.obj.token && !y.obj.isToken && permSpec18(y, r.a!)).length;
      case 'lost': return state.players.filter((p) => p.lost).length;
      case 'half': return state.players.filter((p) => !p.lost && p.id !== player && p.life < 20).length;
      case 'stolenLand': return bf.filter((y) => y.controller === player && y.obj.owner !== player && isLand(y.obj)).length;
      case 'below': return Math.max(0, 40 - me.life);
      case 'oppExile': return state.players.filter((p) => p.id !== player).reduce((s, p) => s + p.exile.length, 0);
      case 'foretold': return (state.foretold ?? []).filter((f) => f.player === player).length;
      case 'radAll': return state.players.reduce((s, p) => s + Number(p.x11?.rad22 ?? 0), 0);
      case 'radMe': return Number(me.x11?.rad22 ?? 0);
      case 'gpGy': return Math.max(0, ...state.players.flatMap((p) => p.graveyard.filter((o) => isCreature(o)).map((o) => nn(o.card.power))));
      case 'base1': return bf.filter((y) => y.obj !== source && y.controller === player && isCreature(y.obj) && power(y) - (y.counters ?? 0) - (y.bonus?.power ?? 0) === r.n).length;
      case 'base1or': return bf.filter((y) => y.controller === player && isCreature(y.obj) && (power(y) - (y.counters ?? 0) - (y.bonus?.power ?? 0) === 1 || toughness(y) - (y.counters ?? 0) - (y.bonus?.toughness ?? 0) === 1)).length;
      case 'eit': return bf.filter((y) => y.controller === player && isCreature(y.obj) && (permSpec18(y, r.a!) || permSpec18(y, r.b!))).length;
      case 'eLost': { const v = me.x11?.eLost30 as { t: number; n: number } | undefined; return v?.t === state.turn ? v.n : 0; }
      case 'oppDom': return ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].filter((t) => bf.some((y) => y.controller !== player && isType(y.obj, t))).length;
      case 'exIS': return x ? exiledWith25(state, x).filter((o) => isType(o, 'Instant') || isType(o, 'Sorcery')).length : Number(source?.x11?.delv30 ?? 0);
      case 'loyAll': return bf.filter((y) => y.controller === player && isType(y.obj, 'Planeswalker')).reduce((s, y) => s + (y.loyalty ?? 0), 0);
      case 'spent': return Number(source?.x11?.spent21 ?? 0);
      case 'colSpent': return new Set(String(source?.x11?.sc23 ?? '').split('').filter((c) => (COLS as readonly string[]).includes(c))).size;
      case 'gmvNc': return Math.max(0, ...bf.filter((y) => y.controller === player && !isCreature(y.obj)).map((y) => cmcOf(y.obj)), ...me.graveyard.filter((o) => !isType(o, 'Creature')).map(cmcOf));
      case 'epCtl': return ep === undefined ? 0 : bf.filter((y) => y.controller === ep && permSpec18(y, r.a!)).length;
      case 'epZone': return ep === undefined ? 0 : r.a === 'hand' ? state.players[ep].hand.length : state.players[ep].graveyard.filter((o) => !r.b || castSpec16(o, r.b)).length;
    }
    return 0;
  },
});
/** Rock Jockey: niente terre se è stato lanciato in questo turno. */
export const noLand30 = (state: GameState, p: PlayerId): boolean => cast30(state, p).some((o) => !!scriptFor(o.card).x11?.rockJ30);
export const noGyAct30 = (state: GameState): boolean => rules30<Cant30>(state, 'cant30').some(([, r]) => !!r.act2);
