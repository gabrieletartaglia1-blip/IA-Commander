/** Ondata 31, area "statics1": quarto blocco di carte e pezzi rimasti dei blocchi prima. */
import { cond18, sub16 } from '../abilities.ts';
import type { CardScript } from '../abilities.ts';
import {
  askOpt10, bag, castSpec16, cmcOf, colorsOf, costOf, counterItem, creatureTypesFor, dealDamage, enterBattlefield, exiledWith25, findPerm, hasSubtype, isCreature, isLand, isType, lifeLost, log, nm, opponents, permSpec18, permValue0, pay, power, refreshAttachments, removePermanent, resolveEffects, sacrifice, scriptX29, toughness,
} from '../game.ts';
import { refill, registerMemory } from '../memory.ts';
import { planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem } from '../types.ts';
import { drawCards } from './draw.ts';
import { gainLife } from './life.ts';
import { type Ev, log28 } from './turn-log.ts';
import { c9, defineCost, defineEffect, defineFirstLine } from './w31-reg-statics.ts';
import { rules30, x30 } from './w30-statics-lib.ts';
import { type Ctx, IS, K, L30, T } from './w30-trigother-lib.ts';
import { divide31 } from './w31-statics1-c.ts';
import { C31, CAST31, COST31, D31, E31, L, P31, Q31, S31 as S, SBA31, W, Z, castOne31, ctr31, ctx31, eff31, end31, noDraw31, read31, temp31, time31, timed31 } from './w31-statics1-lib.ts';

const host = [{ k: 'host' }];
const hostOf = (state: GameState, w: Permanent) => (w.attachedTo === undefined ? undefined : findPerm(state, w.attachedTo));
const WORD: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
const share = (a: CardObject, b: CardObject) => colorsOf(a).some((k) => colorsOf(b).includes(k));
export const me31 = (c: Ctx) => ({ ctl: c.me, src: c.src.id, nm: c.src.card.name });
const face = (o: CardObject) => o.card.faces?.[0] ?? o.card;
/** Le carte esiliate con la fonte, anche se non è più sul campo. */
const exw = (c: Ctx): CardObject[] => (c.self ? exiledWith25(c.s, c.self) : ((c.src.x11?.exwL29 ?? c.src.x11?.exw29 ?? []) as number[]).map((id) => c.obj(id)).filter((o): o is CardObject => !!o && c.s.players.some((p) => p.exile.includes(o))));
/** Scegliere una fonte di danno (prima le magie avversarie, poi chi ti attacca), eventualmente fra quelle che vanno bene. */
export const source = (tag: string, ok: (o: CardObject, c: Ctx) => boolean = () => true) => (c: Ctx) => {
  const l = [...c.s.stack.filter((i) => i.source.id !== c.src.id).sort((a, b) => Number(b.controller !== c.me) - Number(a.controller !== c.me)).map((i) => i.source), ...c.perms().sort((a, b) => Number(c.attacks(b)?.defender === c.me) - Number(c.attacks(a)?.defender === c.me) || Number(b.controller !== c.me) - Number(a.controller !== c.me) || power(b) - power(a)).map((x) => x.obj)].filter((o) => ok(o, c));
  c.ask(tag, l.map((o) => o.card.name), l.map((o) => o.id), 1, 1, [0], 'quale fonte?');
};
export const srcId = (c: Ctx, tag: string): number | undefined => c.f.a[tag]?.id[0];

// ————— pezzi rimasti —————
L('{3}{G}: Roll a d20. Activate only if ~ is in your graveyard', (s) => {
  const e = eff31('TROLL31.');
  if (!e) return false;
  (((s.x11 ??= {}).zone30 ??= [] as never) as unknown as string[]).push(JSON.stringify({ z: ['gy'], self: 'stay', mana: '{3}{G}', req: [], e, text: '{3}{G}: tira un d20' }));
  s.graveReturn = { cost: '{3}{G}', sorcery: false, z30: true } as never;
  return true;
});
S('TROLL31', (c) => { const r = c.roll(20); if (!c.pl(c.src.owner).graveyard.includes(c.src)) return; if (r < 10) c.put(c.src, 'top'); else if (r < 20) c.put(c.src, 'hand'); else c.bf(c.src, c.me, { tapped: true }); });
Z('1—9 | Put ~ on top of your library', '10—19 | Return ~ to your hand', '20 | Return ~ to the battlefield tapped');
/** {W}{U} che si spende solo per predire o per magie con Predire (vedi `poolRule29`). */
const niko = (c: Ctx) => { const rule = JSON.stringify({ a: [{ k: 'kind', kind: 'foretell' }, { k: 'cast', w: 'kw:foretell' }] }); resolveEffects(c.s, c.me, c.src, [c9('poolSnap29'), ...(eff31('Add {W}{U}.') ?? []), c9('poolRule29', { s: JSON.stringify({ rule }) } as never)], []); };
S('Add {W}{U}. Spend this mana only to foretell cards or cast spells that have foretell.', niko);
S('Add {W}{U}. Spend this mana only to foretell cards or cast spells that have "Foretell"', niko);
L('If you would roll one or more six-sided dice, instead roll them and you may exchange one result with ~\'s base power or base toughness', (s) => { x30(s, 'dieX31', {}); x30(s, 'tokP31', { opts: ['Non scambiare', 'Scambia con la forza', 'Scambia con la costituzione'], mk: [], txt: 'quando tiri un dado a sei facce, scambi il risultato?' }); return read31(s, false, ['At the beginning of your upkeep, PREF31.']); });
SBA31.push((state) => { for (const p of state.players) for (const o of [...p.exile]) { const n = Number((o.x11?.xc30 as Record<string, number> | undefined)?.egg ?? 0); if (!n || !scriptX29(o, 'egg31') || state.active !== p.id || o.x11?.eggT31 === state.turn) continue; bag(o).eggT31 = state.turn; (o.x11!.xc30 as unknown as Record<string, number>).egg = n - 1; log(state, `${o.card.name}: restano ${n - 1} segnalini uovo.`, p.id); if (n === 1) { p.exile.splice(p.exile.indexOf(o), 1); enterBattlefield(state, o, p.id); refreshAttachments(state); } } });
/** Dynaheir: la prossima abilità pagata con quattro o più mana si copia. */
export const act31 = (state: GameState, p: PlayerId, perm: number | undefined, id: number | undefined) => { const r = timed31(state, 'x').find((x) => x.id === 'dyna31' && x.ctl === p); const o = r && perm !== undefined ? findPerm(state, perm)?.obj : undefined; const it = state.stack.find((i) => i.id === id); if (!r || !it || Number((o ?? it.source).x11?.paid31 ?? 0) < 4) return; end31(state, r); ctx31(state, p, it.source).copyAbil(it); };

// ————— righe dette in un altro modo —————
W("If a creature dealt damage by enchanted creature this turn would die, exile it instead", 'KUM31');
L('KUM31', (s) => x30(s, 'kum31', {}));
L('As ~ enters, choose a color and a creature type', (s) => { s.chooseColor = true; s.chooseType = true; });
S('Create an X/X creature token of the chosen color and type, where X is the number of charge counters on ~.', (c) => { const x = c.self ?? c.perm(c.src.id); const n = x ? c.ctrs(x, 'charge') : 0; const k = WORD[String(x?.chosenColor ?? 'G')], t = x?.chosenType ?? 'Golem'; if (n > 0) c.do(`Create a ${n}/${n} ${k} ${t} creature token.`); else c.log('La pedina 0/0 muore subito.'); });
L("You may cast spells from among cards exiled with ~", (s) => x30(s, 'exw29', { sp: '' }));
L('As long as seven or more cards are in your graveyard, you may cast the exiled card, and mana of any type can be spent to cast that spell', (s) => { const c = cond18('seven or more cards are in your graveyard') ?? cond18('there are seven or more cards in your graveyard'); return !!c && x30(s, 'exw29', { sp: '', any30: true, c }); });
Z('You may look at cards exiled with ~', "~ attacks a player you noted for cards named ~ each combat if able", 'Other creatures you control of a type you noted for cards named ~ get +1/+1', 'As long as you control one or more creatures with a name you noted for cards named ~, ~ and those creatures get +1/+1 and have lifelink');
W('Remove a +1/+0 counter from ~: Prevent the next 1 damage that would be dealt to it this turn', 'Remove a +1/+0 counter from ~: SHIELD31.');
S('SHIELD31', (c) => { if (c.self) c.self.prevent = (c.self.prevent ?? 0) + 1; });
W("~ can't attack or block if an enchantment is on the battlefield", 'As long as an enchantment is on the battlefield, ~ can\'t attack.', 'As long as an enchantment is on the battlefield, ~ can\'t block.');
W("~ can't attack or block unless it's paired with a creature with soulbond", 'As long as BOND31, ~ can\'t attack.', 'As long as BOND31, ~ can\'t block.');
C31('BOND31', ({ state, perm }) => { const y = perm?.x11?.pair === undefined ? undefined : findPerm(state, Number(perm.x11.pair)); return !(y && scriptX29(y.obj, 'soulbond')); });
L("Your opponents can't cast spells with mana value 3 or less", (s) => x30(s, 'cant29', { who: 'opp', sp: 'nonland with mana value 3 or less' }));
L('As long as you control a creature with three or more level counters on it, ~ gets +3/+3', (s) => { const c = cond18('LEVEL31'); return !!c && x30(s, 'st29', { w: [{ k: 'self' }], p: 3, t: 3, c }); });
C31('LEVEL31', ({ state, me }) => state.battlefield.some((x) => x.controller === me && isCreature(x.obj) && (x.named?.level ?? 0) >= 3));
C31("you've rolled a 6 this turn", ({ state, me }) => log28(state).ev.some((e) => e.e === 'roll' && e.p === me && e.n === 6));
L("As long as you've rolled a 6 this turn, you may cast ~ from your graveyard. If you cast it this way and it would be put into your graveyard, exile it instead", (s) => gy6(s));
const gy6 = (s: CardScript) => { const c = cond18("you've rolled a 6 this turn"); if (!c) return false; (s.x11 ??= {}).selfGy29 = JSON.stringify({ c, exile: true }); return true; };
L("You may cast ~ from your graveyard as long as you've rolled a 6 this turn. If you cast it this way and it would be put into your graveyard, exile it instead", (s) => gy6(s));
L("You can't choose an untapped permanent as ~'s target as you cast it", (s) => { s.enchant = 'tapped permanent'; });
W('Equipped creature gets +1/+0 for each blood counter on ~ and has "{T}, Sacrifice a creature: Put a blood counter on ~."', 'Equipped creature gets +1/+0 for each blood counter on ~.', 'Equipped creature has "{T}, Sacrifice a creature: RITE31."');
S('RITE31', (c) => { const e = c.self && c.s.battlefield.find((y) => y.attachedTo === c.self!.obj.id && y.obj.card.name === 'Rakdos Riteknife'); if (e) c.ctr(e, 'blood'); });
L('You may pay {R}{G} rather than pay ~\'s mana cost. Spend only mana produced by Treasures to cast it this way', (s) => { const r = read31(s, false, ["You may pay {R}{G} rather than pay ~'s mana cost."]); if (r) (s.x11 ??= {}).altMana31 = 'Treasure'; return r; });
L('You may pay {1} rather than pay the mana cost for Rune spells you cast', (s) => x30(s, 'rune31', {}));
COST31.push((state, o, c) => (c.generic + c.pips.length > 1 && hasSubtype(o, 'Rune') && rules30<object>(state, 'rune31', o.owner).length ? { ...c, generic: 1, pips: [] } : c));
L("Players can't cycle cards", (s) => x30(s, 'noCyc31', {}));
L("~ can't be destroyed by lethal damage unless lethal damage dealt by a single source is marked on it", (s) => { (s.x11 ??= {}).ogre31 = true; });
L("Permanents can't phase in", (s) => x30(s, 'noPhase31', {}));
L('If a permanent with a wind counter on it would untap during its controller\'s untap step, remove all wind counters from it instead', (s) => x30(s, 'wind31', {}));
L('Creatures you control enter as a copy of ~', (s) => x30(s, 'essen31', {}));
/** Colore del comandante deciso prima della partita: qui quello delle carte del mazzo che l'altro comandante non copre. */
const piper = P31('piper31', (state, w, _add, d) => { void d; if (w.obj.isCommander) bag(w.obj).colS28 = piperCol(state, w); });
const piperCol = (state: GameState, w: Permanent): string => { const p = state.players[w.obj.owner]; const b = bag(p); if (b.piper31) return String(b.piper31); const other = new Set([...p.commandZone, ...state.battlefield.filter((x) => x.obj.owner === p.id).map((x) => x.obj)].filter((o) => o.isCommander && o.card.name !== w.obj.card.name).flatMap((o) => o.card.colorIdentity)); const n = (k: string) => [...p.library, ...p.hand, ...p.graveyard].filter((o) => o.card.colorIdentity.includes(k as 'W')).length; const k = [...'WUBRG'].filter((y) => !other.has(y as 'W')).sort((a, c) => n(c) - n(a))[0] ?? 'W'; b.piper31 = k; return k; };
L('If ~ is your commander, choose a color before the game begins. ~ is the chosen color', (s) => piper(s));

// ————— effetti continui —————
const dyn = (id: string, f: (state: GameState, w: Permanent, h: Permanent) => { power?: number; toughness?: number; keywords?: string[]; grant19?: string[] } | undefined) => P31(id, (state, w, add) => { const h = hostOf(state, w); const b = h && f(state, w, h); if (h && b) add(h, b as never); });
const forests = (state: GameState, p: PlayerId, t = 'Forest') => state.battlefield.filter((x) => x.controller === p && hasSubtype(x.obj, t)).length;
const wolf = dyn('wolf31', (state, w) => { const n = forests(state, w.controller); return { power: Math.floor(n / 2), toughness: Math.ceil(n / 2) }; });
L('Enchanted creature gets +X/+Y, where X is half the number of Forests you control, rounded down, and Y is half the number of Forests you control, rounded up', (s) => wolf(s));
const stun = dyn('stun31', (_s, _w, h) => (/\bLegendary\b/.test(h.obj.card.typeLine) ? undefined : { grant19: ["~ doesn't untap during your untap step"] }));
L("As long as enchanted creature isn't legendary, it doesn't untap during its controller's untap step", (s) => stun(s));
const gold = dyn('gold31', (_s, _w, h) => ((h.named?.sleep ?? 0) > 0 ? { grant19: ["~ doesn't untap during your untap step"] } : undefined));
L("Enchanted creature doesn't untap during its controller's untap step if it has a sleep counter on it", (s) => gold(s));
const snow = dyn('snow31', (state, _w, h) => { const a = state.attacks.find((y) => y.attacker === h.obj.id); const p = a ? a.defender : h.controller; const n = state.battlefield.filter((x) => x.controller === p && isLand(x.obj) && /\bSnow\b/.test(x.obj.card.typeLine)).length; const t = Math.max(0, baseT(h) - 1); return { power: -n, toughness: -Math.min(n, t) }; });
/** La costituzione senza l'effetto di Snowblind (che la ricalcola a ogni giro). */
const baseT = (h: Permanent) => { const b = h.x11?.base21 as { t: number } | undefined; const v = b?.t ?? h.obj.token?.toughness ?? parseInt(face(h.obj).toughness ?? '0', 10); return (Number.isFinite(v) ? v : 0) + Math.max(0, h.counters ?? 0) + Math.min(0, h.counters ?? 0) + (h.tempBonus?.toughness ?? 0); };
L("Enchanted creature gets -X/-Y. If that creature is attacking, X is the number of snow lands defending player controls. Otherwise, X is the number of snow lands its controller controls. Y is equal to X or to enchanted creature's toughness minus 1, whichever is smaller", (s) => snow(s));
/** I colori più comuni fra dei permanenti. */
const commonest = (xs: Permanent[]): string[] => { const n = [...'WUBRG'].map((k) => [k, xs.filter((x) => colorsOf(x.obj).includes(k as 'W')).length] as const); const m = Math.max(...n.map(([, v]) => v)); return m ? n.filter(([, v]) => v === m).map(([k]) => k) : []; };
const defy = dyn('defy31', (state, _w, h) => (commonest(state.battlefield).some((k) => colorsOf(h.obj).includes(k as 'W')) ? undefined : { power: 3, toughness: 3 }));
L('Enchanted creature gets +3/+3 unless it shares a color with the most common color among all permanents or a color tied for most common', (s) => defy(s));
const arca = P31('arca31', (state, w, add) => { for (const x of state.battlefield) if (x.controller === w.controller && isCreature(x.obj) && !x.tapped && !state.attacks.some((a) => a.attacker === x.obj.id)) add(x, { toughness: 2 }); });
L("Each untapped creature you control gets +0/+2 as long as it's not attacking", (s) => arca(s));
const mob = P31('mob31', (state, w, add) => { const n = state.active === w.controller ? state.battlefield.filter((x) => x.controller !== w.controller && hasSubtype(x.obj, 'Swamp')).length : 0; if (n) add(w, { power: n, toughness: n }); });
for (const h of ["As long as it's your turn, ~'s", "During your turn, ~'s"]) L(`${h} power and toughness are each equal to 2 plus the number of Swamps your opponents control. During turns other than yours, ~'s power and toughness are each 2`, (s) => mob(s));
const liege = P31('liege31', (state, w, add) => { const a = state.attacks.find((y) => y.attacker === w.obj.id); const n = forests(state, a ? a.defender : w.controller); add(w, { power: n, toughness: n }); });
L("As long as ~ isn't attacking, its power and toughness are each equal to the number of Forests you control. As long as ~ is attacking, its power and toughness are each equal to the number of Forests defending player controls", (s) => liege(s));
P31('forest31', (state, _w, add, d) => { const x = findPerm(state, d.o as number); if (x) add(x, { m29: [{ subs: ['Forest'], lose: true }] } as never); });
S('Target land becomes a Forest until ~ leaves the battlefield.', T('land', (c) => { if (c.self) time31(c.s, { ...me31(c), id: 'forest31', k: 'st', until: 'bf', d: { o: c.t!.obj.id } }); c.refresh(); }));
const roil = P31('roil31', (state, w, add) => { const n = state.players[w.controller].life - Math.max(0, ...opponents(state, w.controller).map((p) => p.life)); add(w, { power: n, toughness: n }); });
L("~'s power and toughness are each equal to your life total minus the life total of an opponent with the most life", (s) => roil(s));
const shape = P31('shape31', (_s, w, add) => { const n = Number(w.x11?.num30 ?? 0); add(w, { power: n, toughness: 7 - n - (baseT(w)) }); });
L("~'s power is equal to the last chosen number and its toughness is equal to 7 minus that number", (s) => shape(s));
const cause = P31('cause31', (state, _w, add) => { const l = state.battlefield.filter((x) => isCreature(x.obj) && !isType(x.obj, 'Artifact')); if (l.length && [...'WUBRG'].some((k) => l.every((x) => colorsOf(x.obj).includes(k as 'W')))) for (const x of l) add(x, { power: 2, toughness: 2 }); });
L('Nonartifact creatures get +2/+2 as long as they all share a color', (s) => cause(s));
const pray = P31('shel31', (state, _w, add) => { const n = new Map<PlayerId, number>(); for (const x of state.battlefield) if (isLand(x.obj)) n.set(x.controller, (n.get(x.controller) ?? 0) + 1); for (const x of state.battlefield) if (isLand(x.obj) && /\bBasic\b/.test(x.obj.card.typeLine) && (n.get(x.controller) ?? 0) <= 3) add(x, { keywords: ['shroud'] }); });
L('Basic lands each player controls have shroud as long as that player controls three or fewer lands', (s) => pray(s));
/** Le magie in pila che danno un'abilità alle creature (Torrent of Lava). */
L('As long as ~ is on the stack, each creature has "{T}: Prevent the next 1 damage that would be dealt to ~ by ~ this turn."', (s) => { (s.x11 ??= {}).lava31 = true; });
CAST31.push((state, ev) => { const it = state.stack.find((i) => i.source.id === ev.o); if (it && scriptX29(it.source, 'lava31')) { time31(state, { id: 'lavaG31', k: 'st', ctl: it.controller, src: it.source.id, until: 'turn', nm: it.source.card.name }); refreshAttachments(state); } });
P31('lavaG31', (state, _w, add) => { if (state.stack.some((i) => scriptX29(i.source, 'lava31'))) for (const x of state.battlefield) if (isCreature(x.obj)) add(x, { grant19: ['{T}: LAVA31'] }); });
S('LAVA31', (c) => time31(c.s, { ...me31(c), id: 'lava31', k: 'dmg', until: 'turn', d: { o: c.src.id, n: 1 } }));
D31('lava31', (x) => { if (x.np || !x.r || x.tp?.obj.id !== x.d.o || x.src.card.name !== 'Torrent of Lava') return; end31(x.state, x.r); return x.n - 1; }, 1);
/** Call to Arms. */
const arms = (state: GameState, w: Permanent) => { const l = commonest(state.battlefield.filter((x) => x.controller === w.enchantedPlayer && !x.obj.token && !x.obj.isToken)); return !!w.chosenColor && l.length === 1 && l[0] === w.chosenColor; };
L('As ~ enters, choose a color and an opponent', (s) => read31(s, false, ['As ~ enters, choose a color.', 'As ~ enters, choose an opponent.']));
const armsP = P31('arms31', (state, w, add) => { if (arms(state, w)) for (const x of state.battlefield) if (isCreature(x.obj) && colorsOf(x.obj).includes('W')) add(x, { power: 1, toughness: 1 }); });
L("White creatures get +1/+1 as long as the chosen color is the most common color among nontoken permanents the chosen player controls but isn't tied for most common", (s) => armsP(s));
L("When the chosen color isn't the most common color among nontoken permanents the chosen player controls or is tied for most common, sacrifice ~", (s) => x30(s, 'arms31', {}));
SBA31.push((state) => { for (const [w] of rules30<object>(state, 'arms31')) if (w.chosenColor && w.enchantedPlayer !== undefined && !arms(state, w) && !state.stack.some((i) => i.source === w.obj)) { log(state, `${nm(state, w.obj)}: il colore scelto non è il più comune, viene sacrificato.`, w.controller); sacrifice(state, w); } });

// ————— mentre entra —————
const CLAY = [{ p: 3, t: 3, n: 'una 3/3' }, { p: 2, t: 2, k: 'flying', n: 'una 2/2 con volare' }, { p: 1, t: 6, k: 'defender', n: 'un 1/6 con difensore' }];
const clayE = E31('clay31', (_s, _x, _d, ask) => ask({ options: CLAY.map((c) => c.n), ai: [0], txt: 'che cosa diventa?' }), (_s, x, _i, picks) => { bag(x).clay31 = (picks[0] ?? 0) + 1; });
const clayP = P31('clay31', (_s, w, add, d) => { const c = CLAY[Number(w.x11?.clay31 ?? 0) - 1]; if (!c) return; add(w, { keywords: (c.k ? [c.k] : []) as never, ...(d.wall && c.t === 6 && { m29: [{ add: ['Wall'] }] }) } as never); bag(w).base21 = { p: c.p, t: c.t }; });
L('As ~ enters, it becomes your choice of a 3/3 artifact creature, a 2/2 artifact creature with flying, or a 1/6 Wall artifact creature with defender in addition to its other types', (s) => { clayE(s); clayP(s, { wall: true }); });
L('As ~ enters, it becomes your choice of a 3/3 creature, a 2/2 creature with flying, or a 1/6 creature with defender', (s) => { clayE(s); clayP(s, {}); });
const valley = E31('valley31', (state, x) => { for (const y of [...state.battlefield]) if (y !== x && y.controller === x.controller && y.obj.card.name === x.obj.card.name) sacrifice(state, y); });
L('If ~ would enter, instead sacrifice each other permanent named ~ you control, then put ~ onto the battlefield', (s) => valley(s));
const blade = E31('blade31', (state, x, _d, ask) => { const l = state.battlefield.filter((y) => y.controller === x.controller && isCreature(y.obj)).sort((a, b) => permValue0(b) - permValue0(a)); ask({ options: l.map((y) => y.obj.card.name), ids: l.map((y) => y.obj.id), min: 0, ai: [0], txt: 'a quale creatura si assegna entrando?' }); }, (state, x, [id]) => { if (id !== undefined && findPerm(state, id)) x.attachedTo = id; });
L('As ~ enters, choose a creature you control it could be attached to. If you do, it enters attached to that creature', (s) => blade(s));
const equity = E31('equity31', (_s, _x, _d, ask) => ask({ options: ['Nero', 'Rosso'], ai: [0], txt: 'nero o rosso?' }), (_s, x, _i, picks) => { x.chosenColor = picks[0] === 1 ? 'R' : 'B'; });
L('As ~ enters, choose black or red', (s) => equity(s));
K("Mangara's Equity|Whenever a creature of the chosen color", { h: { e: 'dmg', ok: (h) => { const k = h.w.chosenColor, y = h.ev.to === undefined ? undefined : findPerm(h.s, h.ev.to), f = h.ev.o === undefined ? undefined : findPerm(h.s, h.ev.o); if (!k || !f || !isCreature(f.obj) || !colorsOf(f.obj).includes(k)) return false; const ok = y ? y.controller === h.me && isCreature(y.obj) && colorsOf(y.obj).includes('W') : h.ev.to === undefined && h.ev.q === h.me; if (ok) ((bag(h.w).equity31 ??= []) as number[]).push(f.obj.id); return ok; } } }, (c) => { const id = ((c.self?.x11?.equity31 ?? []) as number[]).shift(); c.dmg(c.perm(id), c.n); });
const frank = E31('frank31', (state, x, _d, ask) => {
  const n = x.obj.xPaid ?? 0, p = state.players[x.controller];
  const l = p.graveyard.filter((o) => isType(o, 'Creature')).sort((a, b) => cmcOf(a) - cmcOf(b)).slice(0, n);
  if (l.length < n) { log(state, `${nm(state, x.obj)}: non ci sono ${n} carte creatura, va nel cimitero.`, p.id); removePermanent(state, x, 'graveyard'); return; }
  for (const o of l) { p.graveyard.splice(p.graveyard.indexOf(o), 1); p.exile.push(o); }
  if (n) ask({ options: Array.from({ length: n }, (_, i) => ['+2/+0', '+1/+1', '+0/+2'].map((k) => `${k} (${i + 1})`)).flat(), min: n, max: n, ai: Array.from({ length: n }, (_, i) => i * 3 + 1), txt: `scegli ${n} segnalini.` });
}, (_s, x, _i, picks) => { for (const i of picks) { const k = i % 3; if (k === 1) x.counters = (x.counters ?? 0) + 1; else { const n = k ? '+0/+2' : '+2/+0'; x.named = { ...(x.named ?? {}), [n]: (x.named?.[n] ?? 0) + 1 }; } } });
const frankP = P31('frank31', (_s, w, add) => add(w, { power: 2 * (w.named?.['+2/+0'] ?? 0), toughness: 2 * (w.named?.['+0/+2'] ?? 0) }));
L("As ~ enters, exile X creature cards from your graveyard. If you can't, put ~ into its owner's graveyard instead of onto the battlefield. For each creature card exiled this way, ~ enters with a +2/+0, +1/+1, or +0/+2 counter on it", (s) => { frank(s); frankP(s); });
/** I Volver: un potenziamento, dei segnalini e un'abilità. */
const volv = E31('volv31', (_s, x, d) => { if (!(Number(x.obj.x11?.kk22 ?? 0) & (d.b as number))) return; x.counters = (x.counters ?? 0) + (d.n as number); (x.permKw ??= []).push((d.g ? `g19:${d.g as string}` : d.k) as never); });
defineFirstLine((s, line) => {
  const m = /^If ~ was kicked with its (first|second) kicker, it enters with (a|two) \+1\/\+1 counters? on it and with (.+)$/.exec(line.replace(/\.$/, ''));
  if (!m) return false;
  const q = /^"(.+?)\.?"$/.exec(m[3]);
  if (!q && !['trample', 'flying', 'first strike'].includes(m[3])) return false;
  return volv(s, { b: m[1] === 'first' ? 1 : 2, n: m[2] === 'a' ? 1 : 2, ...(q ? { g: q[1] } : { k: m[3] }) });
});

// ————— danno —————
D31('psy31', (x) => { if (!x.combat || x.src.id !== x.d.o || !x.r) return; end31(x.state, x.r); const p = findPerm(x.state, x.src.id)?.controller ?? x.me; dealDamage(x.state, x.src, { kind: 'player', id: p }, x.n, x.dt, x.ll); return 0; }, 1);
K('Goblin Psychopath', (c) => { if (!c.flip()) time31(c.s, { ...me31(c), id: 'psy31', k: 'dmg', until: 'turn', d: { o: c.src.id } }); });
const nyx = D31('nyx31', (x) => (!x.np && x.w && x.src.id === x.w.attachedTo && !isType(x.src, 'Enchantment') ? 0 : undefined), 1);
L("Enchanted creature has double strike as long as it's an enchantment. Otherwise, prevent all damage that would be dealt by enchanted creature", (s) => { x30(s, 'st29', { w: host, hs: 'enchantment', kws: ['double strike'] }); nyx(s); });
D31('shoal31', (x) => { if (!x.r || x.src.id !== x.d.o || (x.tp ? x.tp.controller !== x.me || !isCreature(x.tp.obj) : x.vic !== x.me)) return; const k = Math.min(x.n, x.d.n as number); (x.r.d as { n: number }).n -= k; if ((x.r.d as { n: number }).n <= 0) end31(x.state, x.r); const t = x.d.p !== undefined ? { kind: 'player' as const, id: x.d.p as number } : { kind: 'perm' as const, id: x.d.to as number }; if (t.kind === 'perm' && !findPerm(x.state, t.id)) return; log(x.state, `${k} danni di ${nm(x.state, x.src)} vengono spostati.`, x.me); dealDamage(x.state, x.src, t, k, x.dt, x.ll); return x.n - k; }, 1);
S('The next X damage that a source of your choice would deal to you and/or creatures you control this turn is dealt to any target instead.', T('any', (c) => { c.v.to = c.t?.obj.id; c.v.p = c.tp; source('s')(c); }, 'theirs'), (c) => { const o = srcId(c, 's'), n = c.item.x ?? c.src.xPaid ?? 0; if (o !== undefined && n > 0) time31(c.s, { ...me31(c), id: 'shoal31', k: 'dmg', until: 'turn', d: { o, n, ...(c.v.to !== undefined ? { to: c.v.to } : { p: c.v.p }) } }); });
D31('eq231', (x) => (x.n >= 1 ? 2 : undefined));
S('If any source would deal 1 or more damage to a permanent or player this turn, it deals 2 damage to that permanent or player instead.', (c) => time31(c.s, { ...me31(c), id: 'eq231', k: 'dmg', until: 'turn' }));
const plans = D31('plans31', (x) => { const f = findPerm(x.state, x.src.id); return !x.np && x.tp && f && f !== x.tp && isCreature(f.obj) && isCreature(x.tp.obj) && share(f.obj, x.tp.obj) ? 0 : undefined; }, 1);
L('Prevent all damage that would be dealt to a creature by another creature if they share a color', (s) => plans(s));
const bronze = D31('bronze31', (x) => { if (x.np || !x.w || x.tp !== x.w || !x.state.battlefield.some((y) => y !== x.w && y.controller === x.me && isCreature(y.obj))) return; const it = x.state.stack.find((i) => i.source.id === x.src.id) ?? (!findPerm(x.state, x.src.id) ? ({ targets: LASTT.get(x.src.id) } as Partial<StackItem>) : undefined); return it?.targets?.some((t) => t.kind === 'perm' && t.id === x.w!.obj.id) ? 0 : undefined; }, 1);
/** I bersagli dell'ultima magia lanciata, per quando si sta risolvendo e non è più in pila. */
const LASTT = new Map<number, StackItem['targets']>();
registerMemory('lastTargets31', () => new Map(LASTT), (v) => refill(LASTT, v));
CAST31.push((state, ev) => { const it = state.stack.find((i) => i.source.id === ev.o); if (it?.targets) { if (LASTT.size > 50) LASTT.clear(); LASTT.set(it.source.id, it.targets); } });
L('As long as you control another creature, prevent all damage that would be dealt to ~ by spells that target it', (s) => bronze(s));
S('All creatures lose trample until end of turn. If a creature would deal combat damage to a creature this turn, it deals double that damage to that creature instead.', 'All creatures lose trample until end of turn.', (c) => time31(c.s, { ...me31(c), id: 'fury31', k: 'dmg', until: 'turn' }));
D31('fury31', (x) => (x.combat && x.tp && isCreature(x.tp.obj) ? x.n * 2 : undefined));
D31('echo31', (x) => { if (x.tp || x.vic !== x.me || !x.w) return; const k = x.n; x.w.named = { ...(x.w.named ?? {}), echo: Math.max(0, (x.w.named?.echo ?? 0) - k) }; log(x.state, `${nm(x.state, x.w.obj)}: perde ${k} segnalini eco al posto del danno.`, x.me); return 0; }, 2);
K('Soul Echo|At the beginning', { h: 'At the beginning of your upkeep' }, (c) => { if (!c.self) return c.stop(); if (c.ctrs(c.self, 'echo') <= 0) { c.sac(c.self); return c.stop(); } c.who('o', c.opps, { txt: 'quale avversario decide?' }); }, (c) => { const [p] = c.gotP('o'); if (p === undefined) return c.stop(); c.yes('y', `il danno a ${c.name()} toglie segnalini eco invece di punti vita fino al suo prossimo mantenimento?`, { p, ai: c.pl().life <= 0 || c.ctrs(c.self, 'echo') < 5 }); }, (c) => { if (c.y('y') && c.self) time31(c.s, { ...me31(c), id: 'echo31', k: 'dmg', until: 'next' }); });
const camel = D31('camel31', (x) => (!x.np && x.w && x.tp === x.w && hasSubtype(x.src, 'Desert') && x.state.attacks.some((a) => a.attacker === x.w!.obj.id) ? 0 : undefined), 1);
L('As long as ~ is attacking, prevent all damage Deserts would deal to ~ and to creatures banded with ~', (s) => camel(s));
D31('veng31', (x) => { if (x.np || x.tp || x.vic !== x.me || !x.r) return; const r = x.r.d as { n: number; t?: number; to?: number; src: CardObject }; const k = Math.min(x.n, r.n); r.n -= k; if (r.n <= 0) end31(x.state, x.r); log(x.state, `Vengono prevenuti ${k} danni.`, x.me); if (k) dealDamage(x.state, findPerm(x.state, x.r.src)?.obj ?? r.src, { kind: 'player', id: r.t! }, k); return x.n - k; }, 1);
S('Prevent the next X damage that would be dealt to you this turn. If damage is prevented this way, ~ deals that much damage to target player or planeswalker.', T('player', (c) => { const n = c.item.x ?? c.item.amount ?? 0; if (n > 0) time31(c.s, { ...me31(c), id: 'veng31', k: 'dmg', until: 'turn', d: { n, t: c.tp, src: { id: c.src.id, card: c.src.card, owner: c.src.owner, isCommander: false } } }); }, 'theirs'));
const byCol = D31('byCol31', (x) => (!x.np && x.w && x.tp && x.tp.obj.id === x.w.attachedTo && x.w.chosenColor && castSpec16(x.src, WORD[x.w.chosenColor]) ? 0 : undefined), 1);
L('Prevent all damage that would be dealt to enchanted creature by sources of the chosen color', (s) => byCol(s));
L('Prevent all damage that would be dealt to enchanted creature by sources of the last chosen color', (s) => byCol(s));
const harsh = D31('harsh31', (x) => { if (x.tp || x.vic !== x.me || !x.w?.chosenColor || !IS(x.src) || !castSpec16(x.src, WORD[x.w.chosenColor]) || x.by === x.me) return; log(x.state, `${nm(x.state, x.w.obj)}: il danno torna a ${x.state.players[x.by].name}.`, x.me); dealDamage(x.state, x.src, { kind: 'player', id: x.by }, x.n, x.dt, x.ll); return 0; }, 1);
L('If an instant or sorcery spell of the chosen color would deal damage to you, it deals that damage to its controller instead', (s) => harsh(s));
const surg = D31('surg31', (x) => { if (x.np || !x.combat || !x.w || x.tp !== x.w) return; const c = ctx31(x.state, x.me, x.w.obj); log(x.state, `${nm(x.state, x.w.obj)}: ${x.n} danni prevenuti.`, x.me); for (const o of c.top(x.n)) c.exile(o); return 0; }, 1);
L('If combat damage would be dealt to ~, prevent that damage and exile that many cards from the top of your library', (s) => surg(s));
const rock = D31('rock31', (x) => { if (x.np || !x.w || x.tp !== x.w) return; const k = Math.min(x.n, Math.max(0, x.w.counters ?? 0)); if (!k) return; x.w.counters = (x.w.counters ?? 0) - k; log(x.state, `${nm(x.state, x.w.obj)}: ${k} danni prevenuti, perde ${k} segnalini +1/+1.`, x.me); refreshAttachments(x.state); return x.n - k; }, 1);
L('For each 1 damage that would be dealt to ~, if it has a +1/+1 counter on it, remove a +1/+1 counter from it and prevent that 1 damage', (s) => rock(s));
/** Una fonte scelta: la prossima volta. `k`: cosa succede al danno. */
D31('once31', (x) => {
  if (!x.r || x.src.id !== x.d.o) return;
  const mine = x.tp ? x.d.cr && x.tp.controller === x.me && isCreature(x.tp.obj) : x.vic === x.me;
  if (!mine || (x.np && x.d.k !== 'redir')) return;
  end31(x.state, x.r);
  const c = ctx31(x.state, x.me, x.w?.obj ?? x.src);
  if (x.d.k === 'redir') { if (!findPerm(x.state, x.d.to as number)) return; log(x.state, `${x.n} danni di ${nm(x.state, x.src)} vengono spostati.`, x.me); dealDamage(x.state, x.src, { kind: 'perm', id: x.d.to as number }, x.n, x.dt, x.ll); return 0; }
  log(x.state, `${x.n} danni di ${nm(x.state, x.src)} vengono prevenuti.`, x.me);
  if (x.d.k === 'mask') for (const o of c.top(x.n)) c.exile(o);
  if (x.d.k === 'bane' && castSpec16(x.src, 'black')) gainLife(x.state, x.me, x.n);
  return 0;
}, 1);
const once = (tag: string, d: object) => (c: Ctx) => { const o = srcId(c, tag); if (o !== undefined) time31(c.s, { ...me31(c), id: 'once31', k: 'dmg', until: 'turn', d: { o, ...d } }); };
S('The next time a source of your choice would deal damage to you this turn, prevent that damage. Exile cards from the top of your library equal to the damage prevented this way.', source('s'), once('s', { k: 'mask' }));
S('The next time a source of your choice would deal damage to you and/or creatures you control this turn, prevent that damage. If damage from a black source is prevented this way, you gain that much life.', source('s'), once('s', { k: 'bane', cr: true }));
S("The next time a source of your choice would deal damage to you this turn, that damage is dealt to target creature of an opponent's choice instead.", (c) => c.who('p', c.opps, { txt: 'quale avversario sceglie la creatura?' }), (c) => { const [p] = c.gotP('p'); if (p === undefined) return c.stop(); c.pick('x', c.legal('creature'), { p, bad: true, txt: 'quale creatura prenderà il danno?' }); }, (c) => { const [x] = c.got('x'); if (!x) return c.stop(); c.v.to = x.obj.id; source('s')(c); }, (c) => once('s', { k: 'redir', to: c.v.to })(c));
const circle = (i: number) => [(c: Ctx) => { const p = c.opps[i]; if (p === undefined || c.v.done) return; c.pay(`p${i}`, '{1}', { p, txt: `impedisci lo scudo di ${c.name()}`, ai: c.maxMana(p) > 2 }); }, (c: Ctx) => { if (!c.v.done && c.opps[i] !== undefined && c.paid(`p${i}`)) c.v.done = true; }];
S('Any player may pay {1}. If no one does, the next time a source of your choice would deal damage to you this turn, prevent that damage.', ...[0, 1, 2, 3, 4].flatMap(circle), (c) => { if (c.v.done) return c.stop(); source('s')(c); }, once('s', { k: 'prev' }));
S('Prevent all damage that would be dealt this turn by a source of your choice that shares a color with the exiled card.', source('s', (o, c) => { const e = c.exiledWith().at(-1); return !!e && share(o, e); }), (c) => { const o = srcId(c, 's'); if (o !== undefined) time31(c.s, { ...me31(c), id: 'noBy31', k: 'dmg', until: 'turn', d: { o } }); });
D31('noCb31', (x) => (!x.np && x.combat && x.src.id === x.d.o ? 0 : undefined), 1);
S('Choose a permanent you control. Prevent all combat damage target creature would deal this turn if it shares a color with that permanent.', T('creature', (c) => { c.v.t = c.t!.obj.id; c.pick('x', c.mine().sort((a, b) => Number(share(b.obj, c.t!.obj)) - Number(share(a.obj, c.t!.obj))), { ai: [0], txt: 'quale tuo permanente?' }); }, 'theirs'), (c) => { const [x] = c.got('x'), y = c.perm(c.v.t); if (x && y && share(x.obj, y.obj)) time31(c.s, { ...me31(c), id: 'noCb31', k: 'dmg', until: 'turn', d: { o: y.obj.id } }); });
D31('zeal31', (x) => { if (x.tp?.obj.id !== x.d.o || !findPerm(x.state, x.d.to as number)) return; dealDamage(x.state, x.src, { kind: 'perm', id: x.d.to as number }, x.n, x.dt, x.ll); return 0; }, 1);
K("Karona's Zealot|When", { h: 'When ~ is turned face up' }, T('creature', (c) => time31(c.s, { ...me31(c), id: 'zeal31', k: 'dmg', until: 'turn', d: { o: c.src.id, to: c.t!.obj.id } }), 'theirs'));
D31('incar31', (x) => { if (!x.r || x.tp?.obj.id !== x.d.o) return; end31(x.state, x.r); dealDamage(x.state, x.src, { kind: 'player', id: x.d.p as number }, 1, false, x.ll); return x.n - 1; }, 1);
S("The next 1 damage that would be dealt to ~ this turn is dealt to its owner instead.", (c) => time31(c.s, { ...me31(c), id: 'incar31', k: 'dmg', until: 'turn', d: { o: c.src.id, p: c.src.owner } }));
W("{0}: The next 1 damage that would be dealt to ~ this turn is dealt to its owner instead. Only ~'s owner may activate this ability", '{0}: The next 1 damage that would be dealt to ~ this turn is dealt to its owner instead.');
D31('mart131', (x) => { const to = findPerm(x.state, x.d.to as number); if (!x.r || !to || (x.d.p !== undefined ? x.tp || x.vic !== x.d.p : x.tp?.obj.id !== x.d.o)) return; end31(x.state, x.r); dealDamage(x.state, x.src, { kind: 'perm', id: to.obj.id }, 1, x.dt, x.ll); return x.n - 1; }, 1);
S('MART31', T('any', (c) => time31(c.s, { ...me31(c), id: 'mart131', k: 'dmg', until: 'turn', d: { to: c.src.id, ...(c.t ? { o: c.t.obj.id } : { p: c.tp }) } }), 'mine'));
S('Until end of turn, target creature you control gains "{0}: The next 1 damage that would be dealt to target creature, planeswalker, or player this turn is dealt to ~ instead." Only you may activate this ability.', T('creature you control', (c) => c.mod(c.t, { txt: ['{0}: MART31'] }, 'eot')));
const prevN = (c: Ctx, n: number) => { const x = c.t ?? (c.tp !== undefined ? c.pl(c.tp) : undefined); if (x && n > 0) { x.prevent = (x.prevent ?? 0) + n; c.log(`I prossimi ${n} danni vengono prevenuti.`); } };
S('Prevent the next 2 damage that would be dealt to target player or planeswalker this turn.', T('player', (c) => prevN(c, 2), 'mine'));
S('Prevent the next 1 damage that would be dealt to target player or planeswalker this turn.', T('player', (c) => prevN(c, 1), 'mine'));
S('Prevent the next 4 damage that would be dealt this turn to target creature you control. Tap that creature. It doesn\'t untap during your next untap step.', T('creature you control', (c) => { prevN(c, 4); c.tap(c.t); if (c.t) bag(c.t).noUntap14 = true; }));
L('If ~ was kicked, prevent the next 4 damage that would be dealt to that permanent or player this turn instead', (s, isSpell) => { const e = isSpell ? eff31('ORIM31.') : undefined; if (!e) return false; s.spellEffects = [...e]; return true; });
S('ORIM31', T('any', (c) => prevN(c, c.src.kicked ? 4 : 2), 'mine'));
S('Prevent the next X damage that would be dealt to any target this turn. Until end of turn, you may pay {1} any time you could cast an instant. If you do, prevent the next 1 damage that would be dealt to that permanent or player this turn.', T('any', (c) => { prevN(c, c.item.x ?? c.src.xPaid ?? 0); c.v.o = c.t?.obj.id; c.v.p = c.tp; const m = c.maxMana(); if (m > 0) c.amount('n', m, 'quanto mana paghi in più? (1 danno prevenuto per ogni {1})', { ai: 0 }); else c.stop(); }, 'mine'), (c) => { if (c.amt('n') > 0) c.pay('p', `{${c.amt('n')}}`); else c.stop(); }, (c) => { if (!c.paid('p')) return; const x = c.v.o !== undefined ? c.perm(c.v.o) : c.pl(c.v.p); if (x) x.prevent = (x.prevent ?? 0) + c.amt('n'); });
D31('scars31', (x) => { if (x.np || !x.r || (x.d.p !== undefined ? x.tp || x.vic !== x.d.p : x.tp?.obj.id !== x.d.o)) return; const r = x.r.d as { n: number; k: number }; const k = Math.min(x.n, r.n); r.n -= k; r.k += k; if (k) log(x.state, `Vengono prevenuti ${k} danni.`, x.me); return x.n - k; }, 1);
S("Prevent the next 7 damage that would be dealt to any target this turn. If it's a creature, put a +0/+1 counter on it for each 1 damage prevented this way at the beginning of the next end step.", T('any', (c) => { time31(c.s, { ...me31(c), id: 'scars31', k: 'dmg', until: 'turn', d: { n: 7, k: 0, ...(c.t ? { o: c.t.obj.id } : { p: c.tp }) } }); if (c.t && isCreature(c.t.obj)) c.later('end', 'scars31', c.t.obj.id); }, 'mine'));
L30('scars31', (c) => { const r = timed31(c.s, 'dmg').find((x) => x.id === 'scars31' && x.d.o === c.item.subject); const k = Number(r?.d.k ?? 0); if (c.subP && k) c.ctr(c.subP, '+0/+1', k); });
S('Prevent the next X damage that would be dealt this turn to any number of targets, divided as you choose, where X is the number of verse counters on ~.', ...divide31((c) => ctr31(c, 'verse')));
S('For each attacking red creature, prevent all combat damage that would be dealt by that creature this turn unless its controller pays {2}{R}.', (c) => { c.v.l = c.attackers().filter((x) => c.is(x, 'red')).map((x) => x.obj.id); }, ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((i) => [(c: Ctx) => { const x = c.perm((c.v.l as number[])[i]); if (x) c.pay(`p${i}`, '{2}{R}', { p: x.controller, txt: `il danno di ${nm(c.s, x.obj)}` }); }, (c: Ctx) => { const x = c.perm((c.v.l as number[])[i]); if (x && !c.paid(`p${i}`)) time31(c.s, { ...me31(c), id: 'noCb31', k: 'dmg', until: 'turn', d: { o: x.obj.id } }); }]));
S("Tap target creature. Prevent all combat damage that would be dealt by that creature this turn. It doesn't untap during its controller's next two untap steps.", T('creature', (c) => { c.tap(c.t); time31(c.s, { ...me31(c), id: 'noCb31', k: 'dmg', until: 'turn', d: { o: c.t!.obj.id } }); bag(c.t!).noUntap14 = true; bag(c.t!).tele31 = 1; }, 'theirs'));
S("Target creature can't be regenerated this turn. Damage that would be dealt to that creature this turn can't be prevented or dealt instead to another permanent or player. When the creature dies this turn, exile the creature.", T('creature', (c) => { bag(c.t!).noRegen19 = c.s.turn; bag(c.t!).whip31 = c.s.turn; time31(c.s, { ...me31(c), id: 'die31', k: 'x', until: 'turn', d: { o: c.t!.obj.id, t: 'EXI31' } }); }, 'theirs'));
S('EXI31', (c) => { const o = c.sub; if (o) c.exile(o); });
S('Prevent all combat damage that would be dealt this turn. You may look at each face-down creature that\'s attacking or blocking.', 'Prevent all combat damage that would be dealt this turn.', (c) => { if (c.pl().isHuman) for (const x of c.perms()) if (x.obj.faceDown && x.controller !== c.me && (c.attacks(x) || c.s.blocks.some((b) => b.blocker === x.obj.id))) c.log(`A faccia in giù c'è ${(x.obj.front ?? x.obj.card).name}.`); });

/** Telekinesis: il secondo STAP saltato. */
SBA31.push((state) => { for (const x of state.battlefield) if (Number(x.x11?.tele31 ?? 0) > 0 && !x.x11!.noUntap14) { x.x11!.noUntap14 = true; x.x11!.tele31 = Number(x.x11!.tele31) - 1; } });
/** Danno inflitto: chi ha già colpito in combattimento, quanto da ogni fonte, Kumano's Blessing. */
export function hurt31(state: GameState, ev: Ev) {
  const f = ev.o === undefined ? undefined : findPerm(state, ev.o), y = ev.to === undefined ? undefined : findPerm(state, ev.to);
  if (f && ev.f === 'combat') bag(f.obj).hitC31 = true;
  if (y && scriptX29(y.obj, 'ogre31')) { const k = y.x11?.byT31 === state.turn ? ((y.x11.bySrc31 ?? {}) as Record<string, number>) : {}; k[String(ev.o)] = (k[String(ev.o)] ?? 0) + (ev.n ?? 0); bag(y).bySrc31 = k as never; bag(y).byT31 = state.turn; }
  if (y && f && isCreature(y.obj) && rules30<object>(state, 'kum31').some(([w]) => w.attachedTo === f.obj.id)) bag(y.obj).dmgEx21 = state.turn;
}

// ————— Glittering Lynx e Lion —————
for (const n of ['{2}', '{3}']) W(`${n}: Until end of turn, ~ loses "Prevent all damage that would be dealt to ~." Any player may activate this ability`, `${n}: GLIT31. Any player may activate this ability.`);
S('GLIT31', (c) => c.mod(c.self, { lose: true }, 'eot'));

// ————— magie e carte —————
S("Until end of turn, you may cast target instant or sorcery card from your graveyard without paying its mana cost. If that spell would be put into your graveyard, exile it instead. Exile ~.", (c) => { bag(c.src).exSelf20 = c.s.turn; c.card('g', c.gy().filter(IS), { min: 1, txt: 'quale carta potrai lanciare gratis dal cimitero?' }); }, (c) => { const [o] = c.gotC('g'); if (!o) return; ((c.s.x11 ??= {}).gy30 = [...((c.s.x11.gy30 ?? []) as unknown as object[]), { p: c.me, id: o.id, t: c.s.turn }] as never); bag(o).sins31 = c.s.turn; });
COST31.push((state, o, c) => (o.x11?.sins31 === state.turn && state.players[o.owner].graveyard.includes(o) ? { generic: 0, pips: [] } : c));
L('Enchanted land has "{T}: Counter target spell if it would destroy a land you control."', (s) => x30(s, 'st29', { w: host, g: ['{T}: EQNX31'] }));
/** La magia distruggerebbe una terra di `p`? */
const kills = (c: Ctx, it: StackItem): boolean => { const t = face(it.source).oracleText; if (!/\bdestroy/i.test(t)) return false; if (it.targets?.some((y) => { const x = y.kind === 'perm' ? c.perm(y.id) : undefined; return !!x && x.controller === c.me && isLand(x.obj); })) return true; return /destroy (?:all|each) (?:[a-z]+ )*(?:lands?|permanents?)\b/i.test(t) && c.mine('land').length > 0; };
S('EQNX31', (c) => { const l = c.s.stack.filter((i) => i.kind === 'spell' || i.castFree).sort((a, b) => Number(kills(c, b)) - Number(kills(c, a))); c.ask('s', l.map((i) => i.source.card.name), l.map((i) => i.id), 1, 1, [0], 'quale magia neutralizzi (se distruggerebbe una tua terra)?'); }, (c) => { const it = c.s.stack.find((i) => i.id === srcId(c, 's')); if (it && kills(c, it)) c.counter(it); });
S('Turn all cards exiled with ~ face up. Counter all spells with those names.', (c) => { const l = exw(c); c.reveal(l); const n = new Set(l.map((o) => o.card.name)); for (const it of c.s.stack.filter((i) => (i.kind === 'spell' || i.castFree) && n.has(i.source.card.name))) counterItem(c.s, it); });
K("Kylox's Voltstrider|Whenever", ...castOne31('g', (c) => c.exiledWith().filter(IS), { bottom: true, txt: 'quale magia esiliata lanci?' }));
S('KHAN31', (c) => { const x = c.perm(Number(c.src.x11?.khan31 ?? -1)); if (x) c.do('Gain control of target creature until end of turn. Untap that creature. It gains haste until end of turn.', { on: [x] }); });
S('~ deals 4 damage to target creature an opponent controls. At the beginning of the next combat this turn, gain control of that creature until end of turn. Untap it. It gains haste until end of turn.', T('creature an opponent controls', (c) => { c.dmg(c.t, 4); temp31(c.s, c.me, 'The Wrath of Khan', ['At the beginning of combat on your turn, KHAN31.'], 'eot', { x11: { khan31: c.t!.obj.id } } as never); }));
L('TOPGY31', (s) => x30(s, 'gyx29', { sp: 'instant or sorcery', q30: 'topGy31', exile: true }));
S('Until end of turn, you may cast instant and sorcery spells from the top of your graveyard. If a spell cast this way would be put into a graveyard, exile it instead.', (c) => { temp31(c.s, c.me, c.src.card.name, ['TOPGY31']); });
K('Chorus of the Conclave|As an additional cost', { h: { e: 'cast', who: 'you', sp: 'creature' } }, (c) => { const m = c.maxMana(); if (!m || !c.spell) return c.stop(); c.amount('x', m, 'quanto mana paghi in più? (altrettanti segnalini +1/+1)', { ai: c.s.step === 'main2' ? m : 0 }); }, (c) => { if (c.amt('x') > 0) c.pay('p', `{${c.amt('x')}}`); else c.stop(); }, (c) => { if (c.paid('p') && c.spell) bag(c.spell.source).ctr29 = Number(c.spell.source.x11?.ctr29 ?? 0) + c.amt('x'); });
defineFirstLine((s, line, isSpell) => {
  if (isSpell || !/^\{X\}, \{T\}: Choose one — .*Spend only white mana on X/.test(line)) return false;
  const n = s.activated.length;
  if (!read31(s, false, [line.replace(/ Spend only white mana on X\.?/g, '').replace(/\s+• /g, '\n• ')])) return false;
  for (const a of s.activated.slice(n)) (a as { col30?: string }).col30 = 'W';
  return s.activated.length > n;
});
L('All Slivers have "{1}: ~ becomes the creature type of your choice in addition to its other types until end of turn."', (s) => x30(s, 'st29', { w: [{ k: 'grp', sp: 'Sliver' }], g: ['{1}: MIST31'] }));
S('MIST31', (c) => { const l = [...new Set([...creatureTypesFor(c.s, c.me), 'Human', 'Elf', 'Goblin', 'Zombie', 'Wizard', 'Warrior', 'Dragon', 'Angel', 'Vampire', 'Merfolk', 'Soldier', 'Knight', 'Elemental', 'Beast', 'Spirit', 'Cleric', 'Rogue', 'Dinosaur', 'Pirate', 'Cat', 'Dog', 'Bird', 'Wall'])]; c.v.l = l; c.opt('t', l, { txt: 'quale tipo di creatura?' }); }, (c) => { const t = (c.v.l as string[])[c.i('t')]; if (t) c.mod(c.self, { subs: [t], keepSubs: true }, 'eot'); });
K('Ogre Battlecaster|Whenever', ...castOne31('g', (c) => c.gy().filter(IS), { ex: true, plus: '{R}{R}', txt: 'quale magia lanci dal cimitero (pagando anche {R}{R})?', after: (c, o) => c.pump(c.self, cmcOf(o), 0) }));
S('Discard a card, then draw a card. When you discard an instant or sorcery card this way, ~ deals damage equal to that card\'s mana value to target creature or planeswalker you don\'t control.', (c) => c.askDiscard('d'), (c) => { const [o] = c.gotC('d'); const did = !!o && c.discard(o); c.draw(); if (!did || !IS(o)) return c.stop(); c.v.n = cmcOf(o); c.pick('t', [...c.legal('creature'), ...c.legal('planeswalker')].filter((x, i, a) => a.indexOf(x) === i && x.controller !== c.me), { bad: true, txt: `${c.v.n} danni a quale creatura o planeswalker?` }); }, (c) => c.dmg(c.got('t')[0], c.v.n));
S("All artifacts and creatures phase out. Create a 0/1 white Human creature token with \"Permanents can't phase in.\"", (c) => { for (const x of c.perms().filter((y) => isType(y.obj, 'Artifact') || isCreature(y.obj))) if (c.s.battlefield.includes(x)) c.phase(x); c.tokCard({ name: 'Human', type: 'Creature — Human', text: "Permanents can't phase in.", p: 0, t: 1, colors: 'W' }); });
L('You may discard ~ any time you could cast an instant', (s) => { const c = cond18('HUMAN31'); if (!c) return false; (((s.x11 ??= {}).zone30 ??= [] as never) as unknown as string[]).push(JSON.stringify({ z: ['hand'], self: 'disc', mana: '', req: [c], e: [], text: 'Scarta questa carta' })); s.channel = { cost: '', effects: [], z30: true } as never; return true; });
C31('HUMAN31', ({ state, me }) => state.players[me].isHuman);
/** {X} pari ai segnalini sleight. */
defineCost<{ k: string }>({ id: 'sleight31', read: (p) => (p === 'CHROM31' ? { k: 'sleight' } : undefined), ok: ({ state, player, perm }) => !!planPayment(state, player, { generic: perm.named?.sleight ?? 0, pips: [] }), pay: ({ state, player, perm }) => { const plan = planPayment(state, player, { generic: perm.named?.sleight ?? 0, pips: [] }); if (plan) pay(state, player, plan); } });
W('{X}: Put a sleight counter on ~ and choose a color. X is the number of sleight counters on ~', 'CHROM31: SLEI31.');
S('SLEI31', (c) => { c.ctr(c.self, 'sleight'); c.opt('k', ['bianco', 'blu', 'nero', 'rosso', 'verde'], { txt: 'quale colore?', ai: Math.max(0, 'WUBRG'.indexOf(commonest(c.perms().filter((x) => x.controller !== c.me))[0] ?? 'R')) }); }, (c) => { if (c.self) c.self.chosenColor = c.gotColor('k') as never; });
const fast = Q31('fast31', ({ state, p, me, w, exempt }) => { if (p !== me || !exempt || !w || state.active !== me) return false; const q = state.players[me]; askOpt10(state, me, w.obj, { why: 'fast31', options: ['Pesca', 'Salta la sottofase: guadagni 2 punti vita'], min: 1, max: 1, ai: [q.life <= 5 ? 1 : 0] }, 'salti la sottofase di acquisizione?'); return true; });
defineEffect({ id: 'fast31', resolve: () => true, pick: ({ state, player, src, picks }) => { if (picks[0] === 1) gainLife(state, player, 2); else noDraw31(src && findPerm(state, src.id), () => drawCards(state, player, 1)); return true; } });
L('If you would begin your draw step, you may skip that step instead. If you do, you gain 2 life', (s) => fast(s));

// ————— Attrazioni: senza mazzo di Attrazioni non si visitano mai, ma il testo si legge —————
defineFirstLine((s, line) => {
  const m = /^Visit — (.+)$/.exec(line);
  const e = m && (eff31(m[1]) ?? sub16(`When ~ enters, ${m[1].charAt(0).toLowerCase()}${m[1].slice(1)}`, false)?.triggers[0]?.effects);
  if (!e) return false;
  s.triggers.push({ event: 'log28', filter: { whose: 'any', k28: { e: 'visit31', self: true } }, effects: e, text: line, supported: true } as never);
  return true;
});
S('Return target creature card from your graveyard to the battlefield. It gains haste. Exile it at the beginning of your next end step.', (c) => c.card('g', c.gy('creature'), { min: 1, txt: 'quale creatura torna sul campo?' }), (c) => { const x = c.bf(c.gotC('g')[0], c.me); if (x) { (x.permKw ??= []).push('haste'); c.later('myEnd', 'EXI31.', x.obj.id); c.refresh(); } });
S('Mill two cards, then return a card at random from your graveyard to your hand.', (c) => { c.mill(2); c.put(c.random(c.gy()), 'hand'); });
S("Return a creature you don't control with the lowest toughness among creatures you don't control to its owner's hand.", (c) => { const l = c.perms('creature').filter((x) => x.controller !== c.me), m = Math.min(...l.map((x) => toughness(x))); c.pick('x', l.filter((x) => toughness(x) === m), { bad: true, txt: 'quale creatura torna in mano?' }); }, (c) => c.bounce(c.got('x')[0]));
S('Target creature gains flying until end of turn, or until any player rolls a 1, whichever comes first.', T('creature', (c) => c.pump(c.t, 0, 0, 'flying'), 'mine'));
S('Choose an opponent. They choose a creature they control, then you choose a creature you control. You may exile the chosen creatures. If you do, return them to the battlefield under their owners\' control at the beginning of the next end step. Otherwise, the chosen creatures fight each other.', (c) => c.who('p', c.opps, { txt: 'quale avversario?' }), (c) => { const [p] = c.gotP('p'); if (p === undefined) return c.stop(); c.pick('a', c.creatures(p), { p, txt: 'quale tua creatura scegli?' }); }, (c) => c.pick('b', c.creatures(), { txt: 'quale tua creatura scegli?' }), (c) => { if (!c.got('a')[0] || !c.got('b')[0]) return c.stop(); c.yes('y', 'esili le due creature fino alla prossima sottofase finale? (altrimenti combattono)', { ai: false }); }, (c) => { const [a] = c.got('a'), [b] = c.got('b'); if (!c.y('y')) { c.do('Target creature fights another target creature.', { on: [b, a] }); return; } for (const x of [a, b]) if (c.exile(x)) c.later('end', 'torna30', x.obj.id); });
void [c9, costOf, lifeLost, permSpec18, removePermanent];
