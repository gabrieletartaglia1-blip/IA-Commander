import { legendRule } from './mechanics/legend-rule.ts';
import type { Card, Color } from '@iac/cards';
import { COLORS, frontTypeLine, printingImage } from '@iac/cards';
import type { ActivatedAbility, CardScript, Cost17, MayCost17, Prev19, Effect, EquipBonus, Face15, FilterSpec, Gate, Keyword, ManaSymbol, Modal, PermanentFilter, SpellFilter, Trigger, TriggerEvent } from './abilities.ts';
import { KWLINE20, X_N, SUF20, CUSTOM_TARGETS, NAMED_TOKENS16, parseEffects, effectNeedsTarget, faceSpell, faceCards15, filterSpec, gateOpenFor, isPlayable, scriptFor, tierValueOf, withX } from './abilities.ts';
import { painLandsHurt, setLandType21, setManaGate20, setNoAct21, abilityProduces, costValue, availableMana, canTapForMana, manaAbilitiesOf, manaAbilityCost, parseCost, planPayment, spendOk10, type ManaCost, type PaymentPlan } from './mana.ts';
import { Rng } from './rng.ts';
import { counter29Ok, ctSource29 } from './mechanics/w29-activated-more.ts';
import { wantX29 } from './mechanics/w29-activated-fx.ts';
import { shields29 } from './mechanics/w29-activated-prevent.ts';
import { apply29, bonus29, endTurn29, leave29, lost29, startTurn29 } from './mechanics/w29-activated-become.ts';
import { enter29, notePaid29, paidWith29, riderUncounter29, riders29, spendPool29, tagPool29 } from './mechanics/w29-activated-mana.ts';
import { costOk29, costPay29, evalCount29, legal29, castCopies29, openCond29, effectDef, withTaken29, HOOKS29, filterOk29, ACT30, ACT31, taken31, tick30, zoneGo30, zoneOk30, zoneOthers30, costPick30, costXs30 } from './mechanics/registry.ts';
import { takeControl } from './mechanics/control.ts';
import { attacca31Ok, bloccaNo31, entra31, pulizia31, costi31, costi31Ok, costoMana31, lampoCosto31 } from './mechanics/w31-spells-ganci.ts';
import { altPaga30, costo30, lampo30, lampo30No, scelte30Ok, scelte30Paga } from './mechanics/w30-spellrest-cost.ts';
import { allCtr29 } from './mechanics/w29-triggers-text.ts';
import { blank29, cmdWatchers29, deadCopy29, exileDead29, newest29, notTarget29, crewed29, filterOk30, lasting29, noteUntaps29, tick29 } from './mechanics/w29-triggers-lib.ts';
import { anth31, dredgeTerre31, muoreEsilio31, nin31, noExtra31 } from './mechanics/w31-trigother-st.ts';
import { combatOk31, fineExtra31, main31, primaDellaFine31, regolaCombat31, serveMain2_31, upkeep31 } from './mechanics/w31-trigother-phase.ts';
import { EV31, investiga31, paga31, manaDi31, paid31 as paidT31, resolved31, saga31, shuffled31, trig31, upkeepPaid31 } from './mechanics/w31-trigother-ev.ts';
import { backCards30, lifeCast30, playable30, skipCombat30 } from './mechanics/w30-trigself-zone.ts';
import { TSELF31, paid31 as paidPlan31, tapped31 } from './mechanics/w31-trigself-hook.ts';
import { exileUntilEnd, phaseOut } from './mechanics/blink.ts';
import { exileToPlay } from './mechanics/impulse.ts';
import { copyStackItem, copyTargetOk } from './mechanics/copies.ts';
import { asHaste30, asNoDef30, asReach30, attacked30, attackOk30, attackPay30, attackSet30, blocked30, blockExtra30, blockOk30, blockSet30, canAttack30, lureFor30, noWalk30, setCanBlock30, tapBlock30 } from './mechanics/w30-statics-combat.ts';
import { startTurn30 } from './mechanics/w30-statics-lib.ts';
import { statics30 } from './mechanics/w30-statics.ts';
import { badHost31, bands31, casc31, cost31, crewX31, cycDraw31, flash31, floor31, hand31, must31, noCycle31, noFace31, noLethal31, noMon31, noPhase31, noVenture31, saved31, search31, damage31, die31, eggs31, endure31, enter31, essence31, eqAny31, extra31, goad31, gySneak31, hide31, keepMyr31, leave31, markS31, noExile31, noLoss31, prev31, radGain31, rooms31, sba31, statics31, tap31, tokFor31, walk31, whip31, wind31, withIt31 } from './mechanics/w31-statics1-lib.ts';
import { anyAct30, dmgToLib30, infect30, keepDamage30, lockLife30, noHex30, noHexPl30, noLose30, noWard30, playerCounters30, targetOk30, unspent30, untapCap30, wither30, wouldDie30 } from './mechanics/w30-statics-rules.ts';
import { GANCI32F } from './mechanics/w32-f-canale.ts';
import { abilityCost30, activated30, boast2_30, castable30, flash30, foretellAny30, kwCost30, kwUsed30, lib30, loyMax30, loyPlus30, loyUse30, loyUsed30, noGyAct30, noLand30, prot30, protPl30, pwStay30, spellCost30 } from './mechanics/w30-statics-cast.ts';
import { energy30, hydra30, maxHand30, misc30 } from './mechanics/w30-statics-misc.ts';
import { suspendX30, timeOff30 } from './mechanics/w30-statics-heads.ts';
import { exAny30, grant30 } from './mechanics/w30-statics-from.ts';
import { entered30, entering30, entKw30, explore30, hexOwn30, leaving30, lethal30, noAct30, noCrew30, noPayLife30, noSac30, noSacCost30, noTransform30, rollAdv30, scryN30, thumb30, umbraAll30 } from './mechanics/w30-statics-more.ts';
import { beholdOk30, enterFor30, giveAsk30, noCounterSpell30, renown30, reveal30, sacLess30, sacPay30, skipUpkeep30, targetFlashOk30 } from './mechanics/w30-statics-text.ts';
import { choose30, openCast30, openHands30, openTurn30, stopped30, zones30 } from './mechanics/w30-statics-enter.ts';
import { learn312, again312, basicOnly312, basics312, echo312, flag312, maxHand312, noBlock312, posPow312, upCost312, used312, lands1312, stationPow312, coin312, exCast312, free312, gyCost312, gyLock312, held312, modular312, overPw312, rooms312, attacked312, untap312, castable312, alted312, carn312, castNo312, wardX312, imp312, dir312, noUp312, plotCost312, plotTop312, umbra312, unEn312, mad312, madPay312, cast312, casc312, cost312, demo312, dev312, entered312, entering312, flash312, gyWay312, lands312, ways312, statics312, unbl312 } from './mechanics/w31-statics2-lib.ts';
import { goad } from './mechanics/goad.ts';
import { addRegenShield } from './mechanics/regenerate.ts';
import { addCounters, addPlusCounters, halveOpp25, proliferate } from './mechanics/counters.ts';
import { gainLife, loseLife } from './mechanics/life.ts';
import { condOpen28, eval28, note, notePerm, log28 } from './mechanics/turn-log.ts';
import { hostLoses28, noPrevent28, restricted28, spellHas28, staticColors28 } from './mechanics/restrict.ts';
import { hasSt29, loses29, statics29, typeMod29, type Mod29 } from './mechanics/w29-statics.ts';
import { afterDie29, counters29, damage29, dieExile29, extraTriggers29, graveSweep29, muted29 } from './mechanics/w29-statics-rules.ts';
import { abilityCost29, altMana29, castable29, castNote29, entered29, equipFlash29, equipped29, exiled29, flash29, free29, gyCast29, landNote29, lands29, lifePips29, noActivate29, noHandLand29, spellCost29, topRule29, uncounterable29, zones29 } from './mechanics/w29-statics-cast.ts';
import { cloneCard29, cloned29, cloneGy29, cloneOk29, cycleCost29, cycleX29, entering29, enterTap29, extraOk29, extraPay29, ward29 } from './mechanics/w29-statics-enter.ts';
import { extrasOk28, payExtras28, spellExtras28 } from './mechanics/extra-costs.ts';
import { revertBecome } from './mechanics/become-copy.ts';
import { abilityDiscount, damagePlus, damageToCounters, extraCascade, fistOfSuns, freeSpell, groupUnblockable, keptMana, limitAttacks, millAmount, oneSpellLimit, spellDiscount } from './mechanics/rules.ts';
import { untapWhere } from './mechanics/tapping.ts';
import { discardCards, discardObj, discardValue, drawCards } from './mechanics/draw.ts';
import { cardTokens, createArtifactToken, createTreasure, makeToken, tokenCard, tokenCopy } from './mechanics/tokens.ts';
export { drawCards } from './mechanics/draw.ts';
import type { Action, Attack, Bag11, Block, CardObject, Choice, GameState, Permanent, PlayerId, PlayerState, StackItem, StopStep, TargetRef } from './types.ts';

export const STARTING_LIFE = 40;
export const COMMANDER_DAMAGE_TO_LOSE = 21;
export const MAX_HAND = 7;

export interface PlayerSetup {
  name: string;
  isHuman: boolean;
  commanders: Card[];
  /** Le altre carte (99 o 98), già risolte. */
  cards: Card[];
  /** Illustrazione scelta: nome della carta → id della stampa. */
  art?: Record<string, string>;
}

// ————— utilità —————

export const typeLine = (o: CardObject) =>
  o.x11?.tl ? (o.x11.tl as string) : o.token ? (/^Token Creature — /.test(o.card.typeLine) ? o.card.typeLine : 'Token Creature') : o.glimmer ? 'Enchantment' : o.bestowed ? 'Enchantment — Aura' : o.reconfigured ? frontTypeLine(o.card).replace(/\bCreature /, '') : frontTypeLine(o.card);
export const isType = (o: CardObject, t: string) => new RegExp(`\\b${t}\\b`).test(typeLine(o)) || (t === 'Artifact' && !!(o.x11?.anim17 as Anim17 | undefined)?.art);
export const isCreature = (o: CardObject) => (isType(o, 'Creature') && !godOff22(o)) || !!o.crewed || stationed(o) || !!o.x11?.anim17;
/** Ondata 22: un dio di Theros senza abbastanza devozione non è una creatura (solo sul campo). */
function godOff22(o: CardObject): boolean {
  if (!ST11 || !o.card.typeLine.includes('God')) return false;
  const g = scriptFor(o.card).statics.notCr22;
  if (!g) return false;
  const x = ST11.battlefield.find((p) => p.obj === o);
  if (!x) return false;
  const re = new RegExp(`\\{[^}]*[${g.c}][^}]*\\}`, 'g');
  const dev = ST11.battlefield.filter((p) => p.controller === x.controller && !p.obj.token).reduce((n, p) => n + (p.obj.card.manaCost.match(re) ?? []).length, 0);
  return dev < g.n;
}

/** Il valore che sblocca le sezioni a soglia: segnalini carica, segnalini livello o livello della Classe. */
/**
 * Segnalini carica di un oggetto: quelli della Stazione (obj.charge) più quelli messi da altre
 * carte ("put a charge counter on…", che finiscono tra i segnalini con nome del permanente).
 */
export function chargeOf(o: CardObject): number {
  const x = ST11 && !o.token ? findPerm(ST11, o.id) : undefined;
  return (o.charge ?? 0) + Math.max(0, Number(x?.named?.charge ?? 0));
}
const withCharge = (o: CardObject) => (o.token || !ST11 ? o : { ...o, charge: chargeOf(o) });
export const tierValue = (o: CardObject) => tierValueOf(withCharge(o));
export const gateOpen = (o: CardObject, g?: Gate) => !g || gateOpenFor(withCharge(o), g);
/** Astronave con abbastanza segnalini carica: è una creatura artefatto. */
function stationed(o: CardObject): boolean {
  if (o.token) return false;
  const st = scriptFor(o.card).station;
  return !!st && st.creatureAt > 0 && chargeOf(o) >= st.creatureAt;
}
/** La sezione a soglia attiva con forza/costituzione (Level up). */
function activeTierPT(o: CardObject): { power: number; toughness: number } | undefined {
  if (o.token) return undefined;
  const t = scriptFor(o.card).tiers?.filter((x) => x.power !== undefined && gateOpen(o, x)).pop();
  return t ? { power: t.power!, toughness: t.toughness! } : undefined;
}
export const POISON_TO_LOSE = 10;
export const isLand = (o: CardObject) => isType(o, 'Land');

export function keywords(o: CardObject): Set<Keyword> {
  let base = o.token ? new Set(o.token.keywords) : scriptFor(o.card).keywords;
  const tiers = o.token ? undefined : scriptFor(o.card).tiers;
  if (tiers?.some((t) => t.keywords.length && gateOpen(o, t))) base = new Set([...base, ...tiers.filter((t) => gateOpen(o, t)).flatMap((t) => t.keywords)]);
  const out = o.extraKeywords?.length ? new Set([...base, ...o.extraKeywords]) : base;
  if (o.x11?.lostKw?.length) {
    const cut = new Set(out);
    for (const k of o.x11.lostKw as Keyword[]) cut.delete(k);
    return cut;
  }
  return out;
}
export function hasKw(o: CardObject, k: Keyword): boolean {
  return keywords(o).has(k);
}

function pt(v: string | undefined): number {
  const n = parseInt(v ?? '0', 10);
  return Number.isFinite(n) ? n : 0;
}
export function power(p: Permanent): number {
  if (p.x11?.sw17) return toughRaw17(p);
  return powerRaw17(p);
}
export function toughness(p: Permanent): number {
  if (p.x11?.sw17) return powerRaw17(p);
  return toughRaw17(p);
}
function powerRaw17(p: Permanent): number {
  const a = p.obj.x11?.anim17 as Anim17 | undefined;
  const b17 = p.x11?.base17 ?? p.x11?.base29 ?? p.x11?.base21;
  if (a && !b17) return (p.counters ?? 0) + (p.bonus?.power ?? 0) + a.p;
  if (b17) return (p.counters ?? 0) + (p.bonus?.power ?? 0) + b17.p;
  const base = p.obj.token ? p.obj.token.power : p.dyn?.power ?? activeTierPT(p.obj)?.power ?? pt(p.obj.card.faces?.[0]?.power ?? p.obj.card.power);
  return (p.counters ?? 0) + (p.bonus?.power ?? 0) + base;
}
function toughRaw17(p: Permanent): number {
  const a = p.obj.x11?.anim17 as Anim17 | undefined;
  const b17 = p.x11?.base17 ?? p.x11?.base29 ?? p.x11?.base21;
  if (a && !b17) return (p.counters ?? 0) + (p.bonus?.toughness ?? 0) + a.t;
  if (b17) return (p.counters ?? 0) + (p.bonus?.toughness ?? 0) + b17.t;
  const base = p.obj.token ? p.obj.token.toughness : p.dyn?.toughness ?? activeTierPT(p.obj)?.toughness ?? pt(p.obj.card.faces?.[0]?.toughness ?? p.obj.card.toughness);
  return (p.counters ?? 0) + (p.bonus?.toughness ?? 0) + base;
}
export function colorsOf(o: CardObject): Color[] {
  if (o.x11?.col20 !== undefined) return String(o.x11.col20).split('').filter(Boolean) as Color[];
  if (o.x11?.colS28 !== undefined) return [...String(o.x11.colS28)] as Color[];
  if (!o.token && scriptFor(o.card).allCol23) return ['W', 'U', 'B', 'R', 'G'];
  const a = o.x11?.anim17 as Anim17 | undefined;
  if (a?.c.length) return a.c as Color[];
  return o.token ? o.token.colors : o.card.colors;
}

export function findPerm(state: GameState, id: number): Permanent | undefined {
  return state.battlefield.find((p) => p.obj.id === id);
}
export function alivePlayers(state: GameState): PlayerState[] {
  return state.players.filter((p) => !p.lost);
}
export function opponents(state: GameState, player: PlayerId): PlayerState[] {
  return alivePlayers(state).filter((p) => p.id !== player);
}
export function creaturesOf(state: GameState, player: PlayerId): Permanent[] {
  return state.battlefield.filter((p) => p.controller === player && isCreature(p.obj));
}

export function log(state: GameState, text: string, player?: PlayerId) {
  state.log.push({ turn: state.turn, player, text });
  if (state.log.length > 400) state.log.splice(0, state.log.length - 400);
}

export function rng(state: GameState): Rng {
  const r = new Rng(state.rngState), f = r.shuffle.bind(r);
  r.shuffle = (a) => { const b = f(a); shuffled31(state, a); return b; };
  return r;
}
export function saveRng(state: GameState, r: Rng) {
  state.rngState = r.state;
}

// ————— creazione —————

export function createGame(setups: PlayerSetup[], seed = Date.now()): GameState {
  const r = new Rng(seed);
  let nextId = 1;
  const players: PlayerState[] = setups.map((s, i) => {
    const imageOf = (card: Card) => {
      const chosen = s.art?.[card.name];
      const pr = chosen ? card.printings?.find((x) => x.id === chosen) : undefined;
      return (pr && printingImage(pr)) ?? card.image ?? (card.printings?.[0] && printingImage(card.printings[0]));
    };
    const mk = (card: Card, isCommander: boolean): CardObject => {
      const image = imageOf(card);
      return { id: nextId++, card, owner: i, isCommander, ...(image && { image }) };
    };
    const library = r.shuffle(s.cards.map((c) => mk(c, false)));
    const commandZone = s.commanders.map((c) => mk(c, true));
    const identity = COLORS.filter((c) => s.commanders.some((k) => k.colorIdentity.includes(c)));
    return {
      id: i,
      name: s.name,
      isHuman: s.isHuman,
      life: STARTING_LIFE,
      library,
      hand: library.splice(0, 7),
      graveyard: [],
      exile: [],
      commandZone,
      commanderCasts: {},
      commanderDamage: {},
      landsPlayed: 0,
      lost: false,
      drewFromEmpty: false,
      colorIdentity: identity,
      manaPool: [],
      mulligans: 0,
      kept: false,
      poison: 0,
    };
  });
  const first = r.int(players.length);
  const state: GameState = {
    players,
    battlefield: [],
    turn: 1,
    active: first,
    step: 'main1',
    waitingFor: first,
    attacks: [],
    pendingBlockers: [],
    blocks: [],
    stack: [],
    nextId,
    rngState: r.state,
    log: [],
  };
  log(state, `Inizia ${players[first].name}. Ognuno decide se tenere la mano o fare mulligan.`);
  state.step = 'mulligan';
  return state;
}

// ————— turni —————

function startTurn(state: GameState, player: PlayerId, draw = true) {
  state.prevActive = state.active;
  state.castsLastTurn = state.castsThisTurn ?? {};
  state.castsThisTurn = {};
  state.active = player;
  // Ondata 30: emblemi a tempo "fino al tuo prossimo turno".
  if (state.emblems?.some((e) => e.unt30 && e.player === player)) state.emblems = state.emblems.filter((e) => !(e.unt30 && e.player === player));
  for (const g of (st11(state).prossimo30 ?? []) as { p: PlayerId; ids: number[]; t: number }[]) if (g.p === player && g.t < state.turn) for (const id of g.ids.splice(0)) (state.impulse10 ??= []).push({ player, obj: id, turn: state.turn });
  for (const x of state.impulse10 ?? []) if (x.next17 && x.exp17 === undefined && x.player === player && state.turn > x.turn) x.exp17 = state.turn;
  { const nc = (st11(state).noCombatN30 ?? {}) as Record<number, boolean>; if (nc[player]) { delete nc[player]; ((st11(state).noCombat30 ??= {}) as Record<number, number>)[player] = state.turn; log(state, `${state.players[player].name} salta le fasi di combattimento di questo turno.`, player); } }
  ((st11(state).lastT30 ??= {}) as Record<string, number>)[player] = state.turn;
  state.attacks = [];
  state.blocks = [];
  state.pendingBlockers = [];
  const p = state.players[player];
  p.landsPlayed = 0;
  p.extraLands = 0;
  startTurn11(state, player);
  for (const perm of state.battlefield) if (perm.ntBonus?.until === player) perm.ntBonus = undefined;
  startTurn29(state, player);
  startTurn30(state, player);
  ACT31.turn?.(state, player);
  TSELF31.turn?.(state, player);
  untapStep(state, player);
  emptyPools(state);
  log(state, `— Turno ${state.turn}: ${p.name} —`, player);
  state.waitingFor = player;
  if (!draw) {
    state.step = 'main1';
    return;
  }
  upkeepStep(state, player);
}

/** Il passo di STAP (anche quello di una fase iniziale aggiuntiva). */
export function untapStep(state: GameState, player: PlayerId) {
  const p = state.players[player];
  const skU22 = Number(p.x11?.skipUn22 ?? 0);
  const nu22 = state.players.flatMap((q) => w9Perms(state, q.id, (f) => !!f.noUnt22).map((w) => statics(w).w9?.noUnt22 as string));
  if (skU22) { bag(p).skipUn22 = skU22 - 1; log(state, `${p.name} salta il passo di STAP.`, player); }
  const ut30 = skU22 ? new Set<Permanent>() : untap312(state, player, wind31(state, player, untapCap30(state, player)));
  for (const perm of skU22 ? [] : state.battlefield) {
    if (perm.controller !== player) continue;
    if (perm.tapped && ut30.has(perm)) continue;
    if (perm.tapped && (perm.bonus?.noUntap || (!perm.obj.token && scriptFor(perm.obj.card).statics.noUntap))) continue;
    if (skipUntap14(perm)) continue;
    if (perm.tapped && nu22.some((sp) => castSpec16(perm.obj, sp))) continue;
    if (perm.tapped && lockUntap21(state, perm)) continue;
    if (perm.tapped && perm.stun) {
      if (TSELF31.keepStun?.(state, perm)) continue;
      perm.stun--;
      log(state, `${nm(state, perm.obj)} perde un segnalino storditore invece di STAPparsi.`, player);
      continue;
    }
    if (perm.tapped) UNT21.push(perm);
    perm.tapped = false;
  }
  fireTriggers(state, 'untapSelf21', UNT21.splice(0));
  // "Stappa i tuoi permanenti durante il STAP di ogni altro giocatore" (Seedborn Muse…).
  for (const perm of state.battlefield) {
    if (perm.controller === player || !perm.tapped) continue;
    const u = w9Perms(state, perm.controller, (f) => f.untapOthers);
    if (u.some((w) => W9OF(w)!.untapOthers === 'all' || (W9OF(w)!.untapOthers === 'artifacts' && isType(perm.obj, 'Artifact')) || (W9OF(w)!.untapOthers === 'self' && w === perm) || (W9OF(w)!.untapOthers!.startsWith('spec:') && castSpec16(perm.obj, W9OF(w)!.untapOthers!.slice(5))))) perm.tapped = false;
  }
}

/** Il mantenimento (anche uno aggiuntivo). */
export function upkeepStep(state: GameState, player: PlayerId) {
  const p = state.players[player];
  // Mantenimento: prima le abilità innescate, poi (in settle) la pescata.
  state.step = 'upkeep';
  if (skipUpkeep30(state, player)) { log(state, `${p.name} salta il mantenimento.`, player); return; }
  tick30(state, 'upkeep');
  upkeepCosts(state, player);
  // Pescate rimandate "all'inizio del prossimo mantenimento".
  for (const d of state.delayedDraws ?? []) {
    if (state.players[d.player].lost) continue;
    drawCards(state, d.player, d.n);
    log(state, `${state.players[d.player].name} pesca ${d.n} ${d.n === 1 ? 'carta' : 'carte'} (rimandata).`, d.player);
  }
  state.delayedDraws = undefined;
  tick29(state, 'upkeep');
  pacts11(state, player);
  if (initiative12(state) === player) venture12(state, player, { id: state.nextId++, card: { ...BLANK11, name: "L'Iniziativa" }, owner: player, isCommander: false });
  dayNightAndWerewolves(state);
  // Svanire: toglie un segnalino tempo; all'ultimo si sacrifica.
  for (const perm of state.battlefield.filter((x) => x.controller === player && x.time !== undefined)) {
    perm.time = Math.max(0, (perm.time ?? 0) - 1);
    log(state, `${nm(state, perm.obj)} perde un segnalino tempo (${perm.time}).`, player);
    if (perm.time === 0) sacrifice(state, perm);
  }
  // Dissolvenza: toglie un segnalino; se non può, si sacrifica.
  for (const perm of state.battlefield.filter((x) => x.controller === player && x.fade !== undefined)) {
    if ((perm.fade ?? 0) > 0) perm.fade = (perm.fade ?? 0) - 1;
    else sacrifice(state, perm);
  }
  // Sospendere: un segnalino tempo in meno; all'ultimo si lancia gratis.
  for (const sp of (state.suspended ?? []).filter((x) => x.player === player)) {
    sp.time--;
    const ex = state.players[player].exile;
    const o = ex.find((x) => x.id === sp.obj);
    if (!o) continue;
    log(state, `${o.card.name}: ${sp.time} segnalini tempo.`, player);
    timeOff30(state, player, o, sp.time);
    if (sp.time > 0) continue;
    ex.splice(ex.indexOf(o), 1);
    o.suspendHaste = true;
    castFreeAsAbility(state, player, o, 'Sospendere');
  }
  state.suspended = (state.suspended ?? []).filter((x) => x.time > 0);
  // Ripresa: rilancia gratis le magie esiliate.
  const rb = (state.rebounds ?? []).filter((r) => r.player === player);
  state.rebounds = (state.rebounds ?? []).filter((r) => r.player !== player);
  for (const r of rb) {
    const ex = state.players[player].exile;
    const o = ex.find((x) => x.id === r.obj);
    if (!o) continue;
    ex.splice(ex.indexOf(o), 1);
    castFreeAsAbility(state, player, o, 'Ripresa');
  }
  for (const ep of ((st11(state).epicL23 ?? []) as { p: PlayerId; card: Card; x: number }[]).filter((q) => q.p === player)) {
    const o: CardObject = { id: state.nextId++, card: ep.card, owner: player, isCommander: false };
    const sc = scriptFor(ep.card);
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: player, effects: withX(sc.spellEffects, ep.x), text: `Copia di ${ep.card.name} (epico)`, copy: true, castFree: true });
  }
  fireTriggers(state, 'upkeep', [...state.battlefield, ...emblemPerms(state), ...graveWatchers17(state)].filter((x) => x.controller === player));
  for (const x of state.battlefield.filter((y) => y.controller === player && y.obj.isCommander && isCreature(y.obj))) nobleH23(state, x);
  openTurn30(state, player, 'upkeep');
  note(state, { e: 'mantiene31', p: player });
  fireTriggers(state, 'eachUpkeep', [...state.battlefield, ...emblemPerms(state), ...graveWatchers17(state)], undefined, player);
  fireTriggers(state, 'oppUpkeep', [...state.battlefield, ...emblemPerms(state)].filter((x) => x.controller !== player), undefined, player);
  // Fuori fase: tornano.
  for (const ph of (state.phased ?? []).filter((x) => x.controller === player && x.x11?.phasedTurn !== state.turn && !noPhase31(state) && !held312(state, x) && !TSELF31.stay?.(state, x) && !ACT31.noPhaseIn?.(state, x))) {
    state.battlefield.push(ph);
    log(state, `${nm(state, ph.obj)} torna in fase.`, player);
    fireTriggers(state, 'phaseIn23', [ph]);
    notePerm(state, 'rientro31', ph);
  }
  state.phased = (state.phased ?? []).filter((x) => x.controller !== player || x.x11?.phasedTurn === state.turn || noPhase31(state) || held312(state, x) || !!TSELF31.stay?.(state, x) || !!ACT31.noPhaseIn?.(state, x));
  fireTriggers(state, 'enchantedUpkeep', state.battlefield.filter((x) => x.enchantedPlayer === player));
  fireTriggers(state, 'enchCtlUp21', state.battlefield.filter((x) => findPerm(state, x.attachedTo ?? -1)?.controller === player), undefined, player);
  upkeep16(state, player);
}

/**
 * Eco, mantenimento cumulativo e "sacrifica ~ a meno che non paghi": vanno in pila e chi li controlla
 * sceglie, quando si risolvono, se pagare o sacrificare il permanente.
 */
function upkeepCosts(state: GameState, player: PlayerId) {
  for (const perm of state.battlefield.filter((x) => x.controller === player && !x.obj.token)) {
    const s = scriptFor(perm.obj.card);
    const items: { cost: string; what: string; life?: number }[] = [];
    if (perm.echoDue && s.echo) {
      items.push({ cost: echo312(state, player) ?? s.echo, what: 'Eco' });
      perm.echoDue = false;
    }
    if (s.cumulativeUpkeep) {
      perm.age = (perm.age ?? 0) + 1;
      items.push({ cost: s.cumulativeUpkeep.repeat(perm.age), what: `Mantenimento cumulativo (${perm.age})` });
    }
    if (s.cumLife21) {
      perm.age = (perm.age ?? 0) + 1;
      items.push({ cost: '', life: s.cumLife21 * perm.age, what: `Mantenimento cumulativo (${perm.age})` });
    }
    if (s.upkeepUnless) items.push({ cost: s.upkeepUnless, what: 'Mantenimento' });
    for (const it of items) {
      pushStack(state, {
        id: state.nextId++,
        kind: 'trigger',
        source: perm.obj,
        controller: player,
        effects: [],
        text: `${it.what}: paga ${it.life ? `${it.life} punti vita` : it.cost} o sacrifica ${perm.obj.card.name}.`,
        upkeep: { perm: perm.obj.id, cost: it.cost, what: it.what, ...(it.life && { life: it.life }) },
      });
    }
  }
}

/** Si può pagare adesso il costo di mantenimento in cima alla pila? */
export function canPayUpkeep(state: GameState, item: StackItem): boolean {
  if (item.upkeep?.life) return state.players[item.controller].life >= item.upkeep.life;
  return !!item.upkeep && !!planPayment(state, item.controller, parseCost(item.upkeep.cost));
}

function resolveUpkeep(state: GameState, player: PlayerId, item: StackItem, payIt: boolean) {
  const u = item.upkeep!;
  const perm = findPerm(state, u.perm);
  if (!perm) return;
  const p = state.players[player];
  if (u.life) {
    if (payIt && p.life < u.life) throw new IllegalAction('Punti vita insufficienti.');
    if (payIt) {
      p.life -= u.life;
      log(state, `${p.name} paga ${u.what} (${u.life} punti vita) per ${nm(state, perm.obj)}.`, player);
      upkeepPaid31(state, perm, u.what, true);
    } else {
      log(state, `${p.name} non paga ${u.what}: sacrifica ${nm(state, perm.obj)}.`, player);
      sacrifice(state, perm);
    }
    return;
  }
  const plan = payIt ? planPayment(state, player, parseCost(u.cost)) : undefined;
  if (payIt && !plan) throw new IllegalAction('Mana insufficiente: non puoi pagare.');
  if (plan) {
    pay(state, player, plan);
    log(state, `${p.name} paga ${u.what} (${u.cost}) per ${nm(state, perm.obj)}.`, player);
    if (u.what === 'Eco') notePerm(state, 'eco31', perm);
    upkeepPaid31(state, perm, u.what, true);
  } else {
    upkeepPaid31(state, perm, u.what, false);
    log(state, `${p.name} non paga ${u.what}: sacrifica ${nm(state, perm.obj)}.`, player);
    sacrifice(state, perm);
  }
}

/** Il nome da mostrare: le carte a faccia in giù degli avversari non si rivelano. */
export function nm(state: GameState, o: CardObject): string {
  return o.faceDown && !state.players[o.owner]?.isHuman ? 'una creatura a faccia in giù' : o.card.name;
}

/** Sacrifica un permanente (va al cimitero) e fa scattare "ogni volta che sacrifichi…". */
export function sacrifice(state: GameState, perm: Permanent) {
  if (noSac30(state, perm, IN_RES21 ? ITEM21?.controller : undefined)) { log(state, `${nm(state, perm.obj)} non può essere sacrificato.`, perm.controller); return; }
  const ctl = perm.controller;
  st11(state).lastSacMv = cmcOf(perm.obj);
  st11(state).sac29 = { o: perm.obj, cols: colorsOf(perm.obj), cr: isCreature(perm.obj), turn: state.turn, id: perm.obj.id };
  SACL23.push(perm.obj);
  if (SACL23.length > 500) { SACL23.splice(0, 250); if (WAY23) WAY23.sac = Math.max(0, WAY23.sac - 250); }
  { const k = `sacL23:${ctl}`; const pv = st11(state)[k] as { t: number; o: CardObject[] } | undefined; st11(state)[k] = { t: state.turn, o: [...(pv?.t === state.turn ? pv.o : []), { id: perm.obj.id, card: perm.obj.card, owner: perm.obj.owner, isCommander: false } as CardObject] }; }
  removePermanent(state, perm, 'graveyard');
  if (!perm.obj.token) fireTriggers(state, 'sacSelf21', [{ obj: perm.obj, controller: ctl }]);
  fireWatchers(state, 'sacrifice', { obj: perm.obj, controller: ctl });
  if (perm.obj.token || perm.obj.isToken) batsDrain11(state, ctl);
}

/** I permanenti che `player` può sacrificare per un costo "Sacrifica un/a <kind>". */
export function sacrificeCandidates(state: GameState, player: PlayerId, kind: string, self?: Permanent): Permanent[] {
  const other = kind.startsWith('another ');
  const k = kind.replace(/^another /, '');
  return state.battlefield.filter((x) => x.controller === player && !(other && x === self) && permMatches(x.obj, k) && !noSacCost30(state, x));
}

export function permMatches(o: CardObject, kind: string): boolean {
  switch (kind) {
    case 'land':
      return isLand(o);
    case 'creature':
      return isCreature(o);
    case 'permanent':
      return true;
    case 'nonland permanent':
      return !isLand(o);
    case 'nontoken permanent':
      return !o.token && !o.isToken;
    case 'token':
      return !!o.token || !!o.isToken;
    case 'black creature':
      return isCreature(o) && colorsOf(o).includes('B');
    default:
      return /^[A-Z]/.test(kind) ? frontTypeLine(o.card).includes(kind) : isType(o, kind.charAt(0).toUpperCase() + kind.slice(1));
  }
}

/** Il permanente meno prezioso da sacrificare (scelta automatica per l'IA). */
export function cheapest(state: GameState, perms: Permanent[]): Permanent | undefined {
  const v = (x: Permanent) => (x.obj.token || x.obj.isToken ? 0 : 10) + x.obj.card.cmc + (isCreature(x.obj) ? power(x) + toughness(x) : 0) + (isLand(x.obj) ? (x.tapped ? 0 : 1) + (frontTypeLine(x.obj.card).includes('Basic') ? 0 : 3) : 0);
  return [...perms].sort((a, b) => v(a) - v(b))[0];
}

export function nextTurn(state: GameState) {
  if (GANCI32F.domanda?.(state)) return; // Ondata 32: Time Vault
  pulizia31(state);
  if (state.emblems?.some((e) => e.eot23)) state.emblems = state.emblems.filter((e) => !e.eot23);
  if (state.emblems?.some((e) => e.nt24 !== undefined)) state.emblems = state.emblems.filter((e) => !(e.nt24 !== undefined && e.player === state.active && state.turn > e.nt24));
  // Fine turno: il danno sulle creature sparisce.
  for (const perm of state.battlefield) {
    if (!keepDamage30(state, perm)) perm.damage = 0;
    perm.deathtouched = false;
    perm.tempBonus = undefined;
    for (const l of (perm.x11?.tp22 ?? []) as { p: number; t: number; kw: string }[]) addTemp(perm, l.p, l.t, l.kw ? [l.kw as Keyword] : []);
    perm.regen = undefined;
    if (perm.x11) {
      delete perm.x11.sw17;
      delete perm.x11.base17;
    }
    if (perm.obj.x11) {
      delete perm.obj.x11.prot17;
      delete perm.obj.x11.col20;
      delete perm.obj.x11.sub20;
    }
    if ((perm.obj.x11?.anim17 as Anim17 | undefined)?.eot) delete perm.obj.x11!.anim17;
    perm.obj.crewed = undefined;
    perm.obj.saddled = undefined;
    perm.prevent = undefined;
    if (perm.threatenedFrom !== undefined) {
      perm.controller = perm.threatenedFrom;
      perm.threatenedFrom = undefined;
    }
  }
  tick30(state, 'cleanup');
  endTurn29(state);
  for (const p of state.players) p.prevent = undefined;
  state.damagedThisTurn = undefined;
  // Scatto: a fine turno torna in mano.
  for (const perm of state.battlefield.filter((x) => x.dashed && x.controller === state.active)) removePermanent(state, perm, 'hand');
  // Dissotterrare: a fine turno va in esilio.
  for (const perm of state.battlefield.filter((x) => x.unearthed)) removePermanent(state, perm, 'exile');
  refreshAttachments(state);
  const n = state.players.length;
  let next = state.active;
  for (let i = 0; i < 2 * n; i++) {
    // Ondata 31: con Aeon Engine l'ordine dei turni può essere al contrario.
    next = (next + (st11(state).rev31 ? n - 1 : 1)) % n;
    if (state.players[next].lost) continue;
    // Ondata 20: "You skip your next turn".
    const sk = Number(state.players[next].x11?.skip20 ?? 0);
    if (sk > 0 && !state.extraTurns?.length) {
      bag(state.players[next]).skip20 = sk - 1;
      log(state, `${state.players[next].name} salta il turno.`, next);
      continue;
    }
    if (GANCI32F.salta?.(state, next)) continue;
    break;
  }
  while (state.extraTurns?.length && (state.players[state.extraTurns[0]].lost || skipExtra11(state, state.extraTurns[0]))) state.extraTurns.shift();
  if (state.extraTurns?.length) {
    next = state.extraTurns.shift()!;
    { const b = bag(state.players[next]); if (Number(b.le23 ?? 0) > 0) { b.le23 = Number(b.le23) - 1; b.leNow23 = state.turn + 1; } }
    log(state, `${state.players[next].name} gioca un turno extra.`, next);
    st11(state).xturn30 = state.turn + 1;
  }
  state.turn++;
  st11(state).ls22 = { t: state.turn, l: state.players.map((q) => q.life) };
  startTurn(state, next);
}

// ————— la pila —————

function triggerText(t: Trigger): string {
  return t.text;
}

/** Mette in pila le abilità innescate da un evento sui permanenti indicati. */
export function fireTriggers(state: GameState, event: TriggerEvent, perms: { obj: CardObject; controller: PlayerId }[], chapter?: number, subjectPlayer?: PlayerId) {
  if (event === 'roll22' && perms[0]) { const b = bag(state.players[perms[0].controller]); const v = b.dice30 as { t: number; n: number } | undefined; b.dice30 = { t: state.turn, n: (v?.t === state.turn ? v.n : 0) + 1 }; }
  const cmd29 = event === 'upkeep' || event === 'beginCombat' || event === 'endStep' ? cmdWatchers29(state).filter((x) => x.controller === state.active) : [];
  for (const perm of cmd29.length ? [...perms, ...cmd29] : perms) {
    if (perm.obj.token) continue;
    for (const t of scriptFor(perm.obj.card).triggers) {
      if (cmd29.includes(perm as Permanent) && !/in the command zone/.test(t.text)) continue;
      if (t.event !== event || t.filter) continue;
      if (muted29(state, event, perm.obj, perm.controller)) continue;
      if (EX24 && !t.ex24) continue;
      if (t.nth24) { const [nm24, n24] = t.nth24.split('|'); if (((perm as Permanent).named?.[nm24] ?? 0) < Number(n24) || perm.obj.x11?.[`n24:${t.nth24}`]) continue; bag(perm.obj)[`n24:${t.nth24}`] = 1; }
      if (event === 'chapter' && t.chapter !== chapter) continue;
      if (t.ifKicked && !perm.obj.kicked) continue;
      if (t.ifSaddled && !perm.obj.saddled) continue;
      if (event === 'levelReached' ? t.gate?.min !== tierValue(perm.obj) : !gateOpen(perm.obj, t.gate)) continue;
      if (t.gate9 && !gate9Open(state, perm.controller, t.gate9, perm)) continue;
      if (!once16(state, perm.obj, t)) continue;
      if (event !== 'cycled16' && !graveOnly17(state, perm.obj, t)) continue;
      pushStack(state, {
        id: state.nextId++,
        kind: 'trigger',
        source: perm.obj,
        controller: perm.controller,
        effects: t.effects.some((e) => e.kind === 'c9' && e.id === 'mayPayX21') ? t.effects : withX(t.effects, perm.obj.xPaid ?? 0),
        text: triggerText(t),
        ...(subjectPlayer !== undefined ? { subjectPlayer } : event === 'attacks' && { subjectPlayer: state.attacks.find((a) => a.attacker === perm.obj.id)?.defender }),
        ...(AMT17 !== undefined && { amount: AMT17 }),
        ...(!t.supported && { unsupported: true }),
        ...(t.modal && { modal: t.modal }),
      });
      if (t.supported) double10(state, state.stack[state.stack.length - 1], event, perm.obj);
    }
  }
}

/** Abilità che guardano altri oggetti: "quando una terra entra", "quando lanci una magia", "quando una creatura muore". */
const LOG28: Partial<Record<TriggerEvent, string>> = { permEtb: 'enter', discard16: 'discard', sacrifice: 'sac', draw: 'draw', permDies: 'die', anyBlocks18: 'block', xformAny23: 'xform', anyFaceUp18: 'faceUp' };
export function fireWatchers(state: GameState, event: TriggerEvent, subject: { obj: CardObject; controller: PlayerId }, subjectPlayer?: PlayerId, self?: { obj: CardObject; controller: PlayerId }, amount10?: number) {
  if (LOG28[event]) notePerm(state, LOG28[event]!, subject, event === 'permEtb' && subject.obj.isCommander ? { f: 'cmd' } : {});
  else if (event === 'cast') notePerm(state, 'cast', subject, { f: String(subject.obj.x11?.from21 ?? 'other') });
  else if (event === 'creatureAttacks') notePerm(state, 'attack', subject, { q: subjectPlayer });
  if (EV31[event]) notePerm(state, EV31[event], subject, amount10 !== undefined ? { n: amount10 } : {});
  const cmd29 = cmdWatchers29(state);
  for (const w of [...state.battlefield, ...emblemPerms(state), ...(self ? [self] : []), ...graveWatchers17(state), ...cmd29]) {
    if (w.obj.token || w.obj.faceDown) continue;
    for (const t of scriptFor(w.obj.card).triggers) {
      if (cmd29.includes(w as Permanent) && !/in the command zone/.test(t.text)) continue;
      if (!graveOnly17(state, w.obj, t)) continue;
      if (t.event !== event || !t.filter || !gateOpen(w.obj, t.gate)) continue;
      if (w === self && t.filter.other) continue;
      if (!watch9(state, w, t, event, subject)) continue;
      if (!watch16(state, w, t, event, subject)) continue;
      const f = t.filter;
      if (f.whose === 'you' && subject.controller !== w.controller) continue;
      if (f.whose === 'opponent' && subject.controller === w.controller) continue;
      if (f.other && subject.obj.id === w.obj.id) continue;
      if (f.nontoken && (subject.obj.token || subject.obj.isToken)) continue;
      if (event === 'cast' && f.spell && !spellMatches(subject.obj, f.spell)) continue;
      if (event === 'sacrifice' && f.spell && !permMatches(subject.obj, f.spell)) continue;
      if (f.subtype && !hasSubtype(subject.obj, f.subtype)) continue;
      if (f.chosenType10) { const ct = (w as Permanent).chosenType; if (!ct || !hasSubtype(subject.obj, ct)) continue; }
      if (f.powerMax10 !== undefined) {
        const sp = findPerm(state, subject.obj.id);
        if (!sp || power(sp) > f.powerMax10) continue;
      }
      if (f.powerMin !== undefined) {
        const sp = findPerm(state, subject.obj.id);
        if (!sp || power(sp) < f.powerMin) continue;
      }
      if (muted29(state, event, subject.obj, w.controller)) continue;
      // "One or more": gli eventi dello stesso gruppo sono un innesco solo e si sommano ("that many"). Si guarda dopo
      // tutti i filtri: un evento che non li supera non deve consumare il gruppo né la volta del turno.
      if (f.batch23) {
        const k = `b23:${w.obj.id}:${t.text}`;
        const seen = BATCH_SEEN23.get(k);
        if (seen?.b === BATCH23) {
          const it = state.stack.find((x) => x.id === seen.id);
          if (it) it.amount = (it.amount ?? 0) + (amount10 ?? 1);
          continue;
        }
      }
      if (f.once) {
        const once = (w9st(state).once ??= {});
        const k = `${w.obj.id}:${t.text}`;
        if (once[k] === state.turn) continue;
        once[k] = state.turn;
      }
      if (f.batch23) {
        if (BATCH_SEEN23.size > 500) BATCH_SEEN23.clear();
        BATCH_SEEN23.set(`b23:${w.obj.id}:${t.text}`, { b: BATCH23, id: state.nextId });
      }
      if (!once16(state, w.obj, t)) continue;
      pushStack(state, {
        subjectPlayer: subjectPlayer ?? subject.controller,
        subject: subject.obj.id,
        ...((amount10 !== undefined || f.batch23) && { amount: amount10 ?? 1 }),
        ...(f.tap27 && { tap27: f.tap27 }),
        id: state.nextId++,
        kind: 'trigger',
        source: w.obj,
        controller: w.controller,
        effects: t.effects,
        text: t.text,
        ...(t.modal && { modal: t.modal }),
        ...(!t.supported && { unsupported: true }),
      });
      if (t.supported) double10(state, state.stack[state.stack.length - 1], event, subject.obj);
    }
  }
  // Una creatura che muore con l'abilità "quando un'altra creatura muore" non vede la propria morte: già escluso da "other".
}

function spellMatches(o: CardObject, kind: string): boolean {
  switch (kind) {
    case 'creature':
      return isCreature(o);
    case 'noncreature':
      return !isCreature(o);
    case 'instant or sorcery':
      return isType(o, 'Instant') || isType(o, 'Sorcery');
    case 'artifact':
      return isType(o, 'Artifact');
    case 'enchantment':
      return isType(o, 'Enchantment');
    case 'spirit or arcane':
      return hasSubtype(o, 'Spirit') || hasSubtype(o, 'Arcane');
    case 'legendary':
      return isType(o, 'Legendary');
    case 'colorless':
      return colorsOf(o).length === 0;
    case 'Aura, Equipment, or Vehicle':
      return hasSubtype(o, 'Aura') || hasSubtype(o, 'Equipment') || hasSubtype(o, 'Vehicle');
    default:
      return true;
  }
}

/**
 * Lancia una carta senza pagarne il costo (Cascata, Ripresa). I permanenti vanno in pila come magie;
 * istantanei e stregonerie come un'abilità che sceglie i bersagli quando si risolve. False se non si può.
 */
export function castFreeAsAbility(state: GameState, player: PlayerId, o: CardObject, why: string): boolean {
  const s = scriptFor(o.card);
  const isSp = isType(o, 'Instant') || isType(o, 'Sorcery');
  if (!isSp && (isType(o, 'Aura') || isLand(o))) return false;
  log(state, `${why}: ${state.players[player].name} lancia ${o.card.name} senza pagarne il costo.`, player);
  if (!isSp) {
    pushStack(state, { id: state.nextId++, kind: 'spell', source: o, controller: player, effects: [], text: o.card.oracleText });
  } else {
    const modal = s.modes && s.modeChoices ? { modes: s.modes, choices: s.modeChoices } : undefined;
    pushStack(state, {
      id: state.nextId++,
      kind: 'trigger',
      source: o,
      controller: player,
      effects: modal ? [] : withX(s.spellEffects, o.x11?.mad30 ? o.xPaid ?? 0 : 0),
      text: o.card.oracleText,
      castFree: true,
      ...(modal && { modal }),
      ...(!isPlayable(o.card) && { unsupported: true }),
    });
  }
  bag(o).castT30 = state.turn;
  bag(o).spent21 = 0;
  countCast(state, player, o);
  fireWatchers(state, 'cast', { obj: o, controller: player });
  return true;
}

function isPlotCast(state: GameState, obj: CardObject): boolean {
  return (state.plotted ?? []).some((x) => x.obj === obj.id) && state.players[obj.owner].exile.includes(obj);
}

export function permValue0(p: Permanent): number {
  return power(p) + toughness(p) + p.obj.card.cmc;
}

/** Velocità: sale di uno (max 4) la prima volta per turno che un avversario perde vita nel tuo turno. */
export function lifeLost(state: GameState, pid: PlayerId) {
  const a = state.players[state.active];
  if (pid === state.active || !a.speed || a.speed >= 4 || a.speedTurn === state.turn) return;
  a.speed++;
  a.speedTurn = state.turn;
  log(state, `La velocità di ${a.name} sale a ${a.speed}${a.speed === 4 ? ' (massima)' : ''}.`, a.id);
}

function resolveMadness(state: GameState, player: PlayerId, item: StackItem, payIt: boolean) {
  const pl = state.players[player];
  const o = item.source;
  const i = pl.exile.indexOf(o);
  if (i < 0) return;
  // Ondata 30: {X} nel costo di follia: quanto basta il mana già in riserva, altrimenti il massimo.
  let mad30 = item.madness!, x30 = 0;
  if (/\{X\}/.test(mad30)) { const at = (k: number) => item.madness!.replace(/\{X\}/g, `{${k}}`), tot = (k: number) => { const c = parseCost(at(k)); return c.generic + c.pips.length; }; while (x30 < 60 && (!pl.isHuman || !pl.manaPool.length || tot(x30 + 1) <= pl.manaPool.length) && planPayment(state, player, parseCost(at(x30 + 1)))) x30++; mad30 = at(x30); }
  const ok312 = payIt && mad312(state, player, o);
  const plan = ok312 ? planPayment(state, player, parseCost(mad30)) : undefined;
  if (payIt && !plan && (pl.isHuman || ok312)) throw new IllegalAction('Mana insufficiente: non puoi pagare.');
  pl.exile.splice(i, 1);
  if (plan) {
    pay(state, player, plan);
    madPay312(state, player, o);
    bag(o).mad30 = true;
    o.xPaid = x30;
    bag(o).cast = true;
    bag(o).alt30 = 'madness';
    castFreeAsAbility(state, player, o, 'Follia');
  } else {
    pl.graveyard.push(o);
    log(state, `${pl.name} non lancia ${o.card.name}: va nel cimitero.`, player);
  }
}

export function suspendable(state: GameState, player: PlayerId): CardObject[] {
  if (!isSorcerySpeed(state, player)) return [];
  return state.players[player].hand.filter((o) => {
    const s = scriptFor(o.card).suspend;
    return !!s && !!planPayment(state, player, parseCost(s.cost));
  });
}

export function plottable(state: GameState, player: PlayerId): CardObject[] {
  if (!isSorcerySpeed(state, player)) return [];
  return [...plotTop312(state, player), ...state.players[player].hand.filter((o) => {
    const s = scriptFor(o.card).plot;
    return !!s && !!planPayment(state, player, parseCost(s));
  })];
}

export function graveReturnable(state: GameState, player: PlayerId): CardObject[] {
  if (noGyAct30(state)) return [];
  if (state.waitingFor !== player || state.step === 'mulligan' || state.step === 'gameOver') return [];
  const sorcery = isSorcerySpeed(state, player);
  return [...state.players[player].graveyard, ...zoneOthers30(state, player)].filter((o) => {
    const g = scriptFor(o.card).graveReturn;
    if (g?.z30) return zoneOk30(state, player, o);
    if (g?.req23) { const fp = { obj: o, controller: player, tapped: false, damage: 0, enteredTurn: -1, deathtouched: false } as Permanent; if (!requires11(state, player, fp, g.req23) || !requires16(state, player, fp, g.req23, -1)) return false; }
    if (g?.sac24 && !sac24Ok(state, player, g.sac24)) return false;
    if (g?.pay28 && !extrasOk28(state, player, o, [{ cost17: g.pay28 }])) return false;
    return !!g && (sorcery || (!g.sorcery && canRespond(state, player))) && state.players[player].hand.length >= (g.disc22 ?? 0) && !!planPayment(state, player, gyCost312(state, player, o, parseCost(g.cost)));
  });
}

function countCast(state: GameState, player: PlayerId, o?: CardObject) {
  if (o && !isType(o, 'Creature')) st11(state)[`nc18:${player}`] = state.turn;
  const c = (state.castsThisTurn ??= {});
  c[player] = (c[player] ?? 0) + 1;
  bag(state.players[player]).casts30 = Number(state.players[player].x11?.casts30 ?? 0) + 1;
  if (o) { const k = `cl23:${player}`; const pv = st11(state)[k] as { t: number; o: CardObject[] } | undefined; st11(state)[k] = { t: state.turn, o: [...(pv?.t === state.turn ? pv.o : []), { id: o.id, card: o.card, owner: o.owner, isCommander: false } as CardObject] }; }
  if (o && (isType(o, 'Instant') || isType(o, 'Sorcery'))) {
    const s = st11(state);
    const k = `is21:${player}`;
    const prev = s[k] as { t: number; n: number } | undefined;
    s[k] = { t: state.turn, n: prev && prev.t === state.turn ? prev.n + 1 : 1 };
  }
}

// ————— carte a due facce —————

const backCache = new WeakMap<Card, Card>();
/** Il retro di una carta che si trasforma (come carta a sé), se c'è. */
export function backFace(card: Card): Card | undefined {
  const f = card.faces?.[1];
  if (!f || card.layout === 'modal_dfc' || card.layout === 'split' || card.layout === 'adventure' || card.layout === 'flip') return undefined;
  let b = backCache.get(card);
  if (!b) {
    b = {
      ...card,
      name: f.name,
      manaCost: '',
      typeLine: f.typeLine,
      oracleText: f.oracleText,
      power: f.power,
      toughness: f.toughness,
      loyalty: f.loyalty,
      colors: f.colors ?? card.colors,
      keywords: [],
      faces: undefined,
      image: f.image ?? card.image,
    };
    backCache.set(card, b);
  }
  return b;
}

/** Gira l'oggetto sull'altra faccia. False se non ha un retro. */
export function flipObj(obj: CardObject): boolean {
  if (obj.front) {
    obj.card = obj.front;
    obj.image = obj.frontImage;
    obj.front = undefined;
    obj.frontImage = undefined;
    return true;
  }
  const b = backFace(obj.card);
  if (!b) return false;
  obj.front = obj.card;
  obj.frontImage = obj.image;
  obj.card = b;
  obj.image = b.image;
  return true;
}

/** Quando lascia il campo una carta torna sul fronte. */
function resetFace(obj: CardObject) {
  if (obj.front) flipObj(obj);
}

export function transformPerm(state: GameState, perm: Permanent) {
  if (noTransform30(state, perm)) return;
  const was = perm.obj.card.name;
  if (!flipObj(perm.obj)) return;
  if (isType(perm.obj, 'Planeswalker') && perm.loyalty === undefined) perm.loyalty = parseInt(perm.obj.card.loyalty ?? '0', 10) || 0;
  log(state, `${was} si trasforma in ${perm.obj.card.name}.`, perm.controller);
  refreshAttachments(state);
  fireTriggers(state, 'xform20', [perm]);
  fireWatchers(state, 'xformAny23', perm);
}

/** Giorno/notte e licantropi, all'inizio di ogni turno. */
function dayNightAndWerewolves(state: GameState) {
  const last = state.castsLastTurn ?? {};
  const total = Object.values(last).reduce((a, b) => a + b, 0);
  const most = Math.max(0, ...Object.values(last));
  for (const perm of [...state.battlefield]) {
    const w = scriptFor(perm.obj.card).werewolf;
    if ((w === 'toNight' && total === 0) || (w === 'toDay' && most >= 2)) transformPerm(state, perm);
  }
  if (state.dayNight && state.prevActive !== undefined) {
    const n = last[state.prevActive] ?? 0;
    if (state.dayNight === 'day' && n === 0) state.dayNight = 'night';
    else if (state.dayNight === 'night' && n >= 2) state.dayNight = 'day';
    else return;
    log(state, state.dayNight === 'night' ? 'Scende la notte.' : 'Torna il giorno.');
    syncDayNight(state);
    for (const x of state.battlefield) {
      const eff = x.obj.token ? undefined : scriptFor(x.obj.card).dayChange14;
      if (eff) pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: eff, text: `${x.obj.card.name}: il giorno è cambiato.` });
    }
    fireTriggers(state, 'dayChange20', [...state.battlefield]);
  }
}

export function syncDayNight(state: GameState) {
  for (const perm of state.battlefield) {
    const front = perm.obj.front ?? perm.obj.card;
    if (!scriptFor(front).daybound) continue;
    if ((state.dayNight === 'night') !== !!perm.obj.front) transformPerm(state, perm);
  }
}

/** I tipi di creatura di una carta (dopo il trattino); cangiante = tutti. */
export function hasSubtype(o: CardObject, t?: string): boolean {
  if (!t) return false;
  if (t === 'Chosentype') { t = ST11 ? String(st11(ST11).ct22 ?? '') : ''; if (!t) return false; }
  if (ST11 && LT_BUSY21 === 0 && isLand(o)) {
    const x = findPerm(ST11, o.id);
    const lt = x ? landType21(ST11, x) : undefined;
    if (lt) return t === lt;
  }
  if (hasKw(o, 'changeling')) return true;
  // Ondata 26: "Creatures you control are the chosen type in addition to their other types" (Xenograft, Arcane Adaptation).
  if (ST11) for (const w of ST11.battlefield) {
    if (w.chosenType !== t) continue;
    const f = W9OF(w)?.allCt26;
    if (!f || !/\bCreature\b/.test(typeLine(o))) continue;
    const x = findPerm(ST11, o.id);
    if (x ? x.controller === w.controller : f === 'all' && (ST11.stack.find((it) => it.source === o)?.controller ?? o.owner) === w.controller) return true;
  }
  if (o.x11?.everyType && /\bCreature\b/.test(typeLine(o))) return true;
  if (t === 'Phyrexian' && o.x11?.phyrexian) return true;
  if (scriptFor(o.card).statics.alsoSub22?.includes(t)) return true;
  if (o.x11?.sub20 && /\bCreature\b/.test(typeLine(o))) return o.x11.sub20 === t;
  const a17 = o.x11?.anim17 as Anim17 | undefined;
  if (a17 && (a17.every || a17.sub.split(' ').includes(t))) return true;
  // Le pedine con il tipo scritto a parte (Esercito, Mappa, creature artefatto…) usano quello.
  const sub = ((o.x11?.tl as string | undefined) ?? o.card.typeLine).split(' // ')[0].split(/[—-]/)[1] ?? '';
  return sub.trim().split(/\s+/).includes(t);
}

/** Il tipo di creatura più frequente fra le carte del giocatore. */
function favoriteType(state: GameState, player: PlayerId): string {
  const p = state.players[player];
  const count = new Map<string, number>();
  const all = [...p.library, ...p.hand, ...p.graveyard, ...p.commandZone, ...state.battlefield.filter((x) => x.controller === player).map((x) => x.obj)];
  for (const o of all) {
    if (!/\bCreature\b/.test(frontTypeLine(o.card))) continue;
    const sub = frontTypeLine(o.card).split(/[—-]/)[1] ?? '';
    for (const t of sub.trim().split(/\s+/).filter(Boolean)) count.set(t, (count.get(t) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Human';
}

/** Il colore più frequente nei costi delle carte del giocatore (dentro la sua identità). */
function favoriteColor(state: GameState, player: PlayerId): Color {
  const p = state.players[player];
  const count = new Map<Color, number>();
  for (const o of [...p.library, ...p.hand, ...p.commandZone]) for (const m of o.card.manaCost.match(/\{([WUBRG])\}/g) ?? []) count.set(m[1] as Color, (count.get(m[1] as Color) ?? 0) + 1);
  return [...count].filter(([c]) => !p.colorIdentity.length || p.colorIdentity.includes(c)).sort((a, b) => b[1] - a[1])[0]?.[0] ?? p.colorIdentity[0] ?? 'G';
}

/** Mette in pila una scelta per il giocatore (umano): si risolve con la sua risposta. */
export function askChoice(state: GameState, pid: PlayerId, source: CardObject | undefined, choice: Choice, text: string) {
  const src = source ?? state.players[pid].hand[0] ?? state.players[pid].library[0];
  state.stack.push({ id: state.nextId++, kind: 'trigger', source: src, controller: pid, effects: [], text, choice });
}

/** Sfruttare: sacrifica la vittima e innesca "quando sfrutta una creatura". */
function exploitWith(state: GameState, player: PlayerId, permId: number, victim: Permanent) {
  const src = findPerm(state, permId)?.obj ?? (victim.obj.id === permId ? victim.obj : undefined);
  log(state, `${state.players[player].name} sfrutta: sacrifica ${nm(state, victim.obj)}.`, player);
  sacrifice(state, victim);
  if (src) fireTriggers(state, 'exploits', [{ obj: src, controller: player }]);
  if (src) notePerm(state, 'exploit', { obj: src, controller: player }, { to: victim.obj.id, toC: victim.obj.card, f: victim.obj.token || victim.obj.isToken ? 'token' : 'card' });
}

/** Armatura umbra: l'Aura viene distrutta al posto della creatura (che perde il danno). */
function umbraSave(state: GameState, perm: Permanent): boolean {
  const aura = state.battlefield.find((a) => a.attachedTo === perm.obj.id && !a.obj.token && ((scriptFor(a.obj.card).umbra && umbra312(a, perm)) || (umbraAll30(state, perm.controller) && isType(a.obj, 'Aura'))));
  if (!aura) return false;
  perm.damage = 0;
  perm.deathtouched = false;
  if (scriptFor(aura.obj.card).x11?.harm312) addTemp(perm, 0, 0, ['indestructible']);
  log(state, `${nm(state, aura.obj)} viene distrutta al posto di ${nm(state, perm.obj)} (armatura umbra).`, perm.controller);
  removePermanent(state, aura, 'graveyard');
  return true;
}

/** "Quando diventa bersaglio, sacrificala" (Illusioni). */
function targetedTriggers(state: GameState, targets: TargetRef[], caster?: PlayerId, spell?: boolean) {
  if (caster !== undefined) targeted11(state, targets, caster, !!spell);
  if (caster !== undefined) valiant15(state, targets, caster, !!spell);
  for (const t of targets) {
    if (t.kind === 'player' && caster !== undefined) note(state, { e: 'target', p: caster, q: t.id, f: spell ? 'spell' : 'ability' });
    if (t.kind !== 'perm') continue;
    const x = findPerm(state, t.id);
    if (x && caster !== undefined) notePerm(state, 'targetPerm', x, { q: caster, f: spell ? 'spell' : 'ability' });
    if (x && statics(x).sacWhenTargeted) pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: [{ kind: 'sacrificeSelf' }], text: `${x.obj.card.name} è bersaglio: si sacrifica.` });
  }
}

/** Gli emblemi come permanenti fittizi (fuori dal campo): per le abilità innescate e statiche. */
export function emblemPerms(state: GameState): Permanent[] {
  return (state.emblems ?? []).filter((e) => !state.players[e.player].lost).map((e) => ({ obj: e.obj, controller: e.player, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false }));
}

/** Il valore di un numero variabile ("for each creature you control", "your life total"…). */
/** Ondata 29: come evalCount, con `src` come "~". */
export function evalCountOf29(state: GameState, player: PlayerId, c: string, src: CardObject | undefined): number {
  const prev = SRC17;
  SRC17 = src;
  try { return evalCount(state, player, c); } finally { SRC17 = prev; }
}
export function evalCount(state: GameState, player: PlayerId, c: string): number {
  const p = state.players[player];
  const mine = state.battlefield.filter((x) => x.controller === player);
  if (c === 'your life total') return Math.max(0, p.life);
  if (c === 'the greatest power among creatures you control') return Math.max(0, ...mine.filter((x) => isCreature(x.obj)).map(power));
  let m = /^(?:the number of )?(creature|instant and sorcery|land|artifact)? ?cards in your (graveyard|hand)$/.exec(c);
  if (m) {
    const zone = m[2] === 'hand' ? p.hand : p.graveyard;
    return zone.filter((o) => !m![1] || (m![1] === 'instant and sorcery' ? isType(o, 'Instant') || isType(o, 'Sorcery') : isType(o, m![1].charAt(0).toUpperCase() + m![1].slice(1)))).length;
  }
  if (c.startsWith('c17:')) return evalCount17(state, player, c.slice(4));
  if (c.startsWith('c19:')) {
    const d = JSON.parse(c.slice(4)) as { c: string; mul: number; plus: number };
    if (d.c.startsWith('thp20|')) return evalCount(state, THP20 ?? player, `c19:${JSON.stringify({ ...d, c: d.c.slice(6) })}`);
    if (d.c.startsWith('def23|')) { const df = state.attacks.find((a) => a.attacker === SRC17?.id)?.defender; const dp = typeof df === 'number' ? df : state.attacks.find((a) => typeof a.defender === 'number')?.defender; return typeof dp === 'number' ? evalCount(state, dp as PlayerId, `c19:${JSON.stringify({ ...d, c: d.c.slice(6) })}`) : 0; }
    if (d.c.startsWith('died23|')) {
      const [, who, sp, nt] = d.c.split('|');
      const dl = st11(state).died23 as { t: number; l: { o: CardObject; ctl: PlayerId }[] } | undefined;
      const k = dl?.t === state.turn ? dl.l.filter((x) => (who !== 'you' || x.ctl === player) && (nt !== '1' || !x.o.token) && (sp === 'creature' || castSpec16(x.o, sp))).length : 0;
      return Math.max(0, Math.floor(d.plus + d.mul * k));
    }
    const me = SRC17 ? findPerm(state, SRC17.id) : undefined;
    const lki = SRC17 ? LKI18.get(SRC17.id) : undefined;
    const mineCr = () => state.battlefield.filter((x) => x.controller === player && isCreature(x.obj));
    const n = d.c.startsWith('dev20|') ? d.c.slice(6).split(',').reduce((t: number, k: string) => t + devotionTo(state, player, k), (1 - d.c.slice(6).split(',').length) * dev312(state, player)) : d.c.startsWith('atk20|') ? state.battlefield.filter((x) => isCreature(x.obj) && castSpec16(x.obj, d.c.slice(6))).length : d.c === 'gtgh20' ? Math.max(0, ...mineCr().map(toughness)) : d.c === 'tpow20' ? mineCr().reduce((t, x) => t + Math.max(0, power(x)), 0) : d.c === 'ttgh20' ? mineCr().reduce((t, x) => t + Math.max(0, toughness(x)), 0) : d.c === 'dnl20' ? new Set(state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).map((x) => x.obj.card.name)).size : d.c.startsWith('mv20|') ? mv20(state, player, d.c.slice(5)) : d.c === 'died20' ? (st11(state).diedTurn16 === state.turn ? Number(st11(state).diedN20 ?? 0) : 0) : d.c === 'gpow20' ? Math.max(0, ...state.battlefield.filter((x) => x.controller === player && isCreature(x.obj)).map(power)) : d.c === 'selfPow19' ? (me ? power(me) : lki?.p ?? 0) : d.c === 'selfTgh19' ? (me ? toughness(me) : lki?.t ?? 0) : d.c === 'life19' ? Math.max(0, p.life) : d.c === 'hands19' ? state.players.reduce((t, q) => t + q.hand.length, 0) : /^(?:lostY22|lostO22|tapped22|named22a|named22y|blk22|blk22b|kicks22|nply22|start22|gmv22|selfCtr22|cmdCast22|gyTypes22|drawn22|gtghO22|gpowO22|revMv23|scN23|spentSelf23|casts23|lib23|atkYou23|atkPl23|discN23|destr23|pows23|mvs23|poisO23|ctypes23|atkO23|gyTypesA23)$|^way23\||^isCast23\||^sum23\||^nmBf23\||^gmv25\||^ctTypes26\|/.test(d.c) ? count22(state, player, d.c, me) : d.c.startsWith('obj21|') || d.c.startsWith('sac21|') || /^(?:gain21|dom21|party21|cols21|desc21)$/.test(d.c) ? count21(state, player, d.c) : evalCount17(state, player, d.c);
    const v = d.plus + d.mul * n;
    return Math.max(0, (d as { r?: string }).r === 'u' ? Math.ceil(v) : Math.floor(v));
  }
  m = /^(?:the number of )?(?:(green|white|blue|black|red) )?(\w+?)s? you control$/.exec(c);
  if (!m) return 0;
  const col = m[1] ? ({ green: 'G', white: 'W', blue: 'U', black: 'B', red: 'R' } as Record<string, Color>)[m[1]] : undefined;
  const what = m[2];
  return mine.filter((x) => {
    if (col && !colorsOf(x.obj).includes(col)) return false;
    if (what === 'creature') return isCreature(x.obj);
    if (what === 'land') return isLand(x.obj);
    if (what === 'artifact') return isType(x.obj, 'Artifact');
    if (what === 'planeswalker') return isType(x.obj, 'Planeswalker');
    return hasSubtype(x.obj, what.charAt(0).toUpperCase() + what.slice(1));
  }).length;
}

/** Una carta soddisfa un filtro scritto a parole ("creature or land", "noncreature, nonland", "Swamp", "basic Mountain")? */
export function cardMatches(o: CardObject, f: string): boolean {
  const t = f.trim();
  if (t === 'card') return true;
  if (/^basic /.test(t)) return frontTypeLine(o.card).includes('Basic') && cardMatches(o, t.slice(6));
  const parts = t.split(/,? (?:and\/or|or) |, /).map((x) => x.trim());
  if (/^non/.test(parts[0]) && parts.every((x) => /^non/.test(x))) return parts.every((x) => !cardMatches(o, x.slice(3)));
  return parts.some((x) => {
    if (x === 'permanent') return !isType(o, 'Instant') && !isType(o, 'Sorcery');
    if (x === 'legendary') return frontTypeLine(o.card).includes('Legendary');
    if (/^[a-z]+$/.test(x)) return x === 'creature' ? /\bCreature\b/.test(frontTypeLine(o.card)) : isType(o, x.charAt(0).toUpperCase() + x.slice(1));
    return hasSubtype(o, x);
  });
}

/** Il giocatore difensore controlla una terra del tipo richiesto? */
function attackAllowed(state: GameState, atk: Permanent, defender: PlayerId, pw?: number): boolean {
  if (!attackOk30(state, atk, defender, pw)) return false;
  if (!dir312(state, atk.controller, defender)) return false;
  if (ACT31.allow && !ACT31.allow(state, atk, defender, pw)) return false;
  if (!attacca31Ok(state, atk, defender)) return false;
  if (state.battlefield.some((w) => w.attachedTo === atk.obj.id && w.controller === defender && !!scriptFor(w.obj.card).equipBonus?.noAtkYou23)) return false;
  if (restricted28(state, atk, 'attack', defender)) return false;
  { const m31 = atk.x11?.atkP31 ? TSELF31.mustAtk?.(state, atk) : undefined; if (m31 !== undefined && m31 !== defender) return false; }
  if (TSELF31.atkNo?.(state, atk, defender)) return false;
  if (state.x11?.noAtk30 && (state.x11.noAtk30 as { p: PlayerId; me: PlayerId; t: number }[]).some((r) => r.t === state.turn && r.p === atk.controller && r.me === defender)) return false;
  // Ondata 30: "can't attack you during their next turn".
  for (const r of (state.x11?.noAtkN30 ?? []) as { p: PlayerId; me: PlayerId; t: number; T?: number }[]) if (r.p === atk.controller && r.me === defender && state.active === r.p && state.turn > r.t && (r.T ??= state.turn) === state.turn) return false;
  if (atk.x11?.noAtkP31 === defender) return false;
  if (pw !== undefined && ((state.x11?.noPw31 ?? []) as { p: PlayerId; me: PlayerId; t: number; sub: string }[]).some((r) => r.t === state.turn && r.p === atk.controller && r.me === defender && hasSubtype(findPerm(state, pw)?.obj ?? atk.obj, r.sub))) return false;
  { const n = atk.x11?.noAtkTo31 as { t: number; p: PlayerId[] } | undefined; if (n?.t === state.turn && n.p.includes(defender)) return false; }
  const req = statics(atk).attackOnlyIf;
  return !req || state.battlefield.some((x) => x.controller === defender && isLand(x.obj) && frontTypeLine(x.obj.card).includes(req));
}

/** Ondata 20: tasse sulle magie dei permanenti in gioco. */
function tax20(state: GameState, obj: CardObject, cost: ManaCost) {
  for (const src of state.emblems?.length ? [...state.battlefield, ...emblemPerms(state)] : state.battlefield) {
    for (const t of statics(src).tax20 ?? []) {
      if (t.who === 'opp' && src.controller === obj.owner) continue;
      if (t.who === 'you' && src.controller !== obj.owner) continue;
      if (t.sp && !castSpec16(obj, t.sp)) continue;
      if (t.tgt) {
        const hit = (TARGETS15 ?? []).some((r) => {
          if (r.kind === 'player') return t.tgt === 'yours' && r.id === src.controller;
          const x = findPerm(state, r.id);
          if (!x) return false;
          return t.tgt === 'self' ? x === src : x.controller === src.controller && (t.tgt === 'yours' || permSpec18(x, t.tgt!));
        });
        if (!hit) continue;
      }
      const k = parseCost(t.cost);
      cost.generic += k.generic;
      cost.pips.push(...k.pips);
    }
  }
}

/** Riduzioni di costo ("Instant and sorcery spells you cast cost {1} less"). */
function costReduction(state: GameState, player: PlayerId, obj: CardObject): number {
  let n = 0;
  for (const src of [...state.battlefield, ...emblemPerms(state)]) {
    if (src.controller !== player || src.obj.token) continue;
    for (const r of scriptFor(src.obj.card).statics.costReduction ?? []) {
      const k = r.kind;
      const r9 = k === 'gy23' ? state.players[player].graveyard.includes(obj) : k === 'nyt23' ? state.active !== player : k.startsWith('cs22:') ? castSpec16(obj, k.slice(5)) : costReduction9(src, k, obj);
      const ok =
        r9 !== undefined ? r9 : k === 'spell' ||
        (k === 'instant and sorcery' ? isType(obj, 'Instant') || isType(obj, 'Sorcery') : k === 'noncreature' ? !isCreature(obj) : k === 'legendary' ? frontTypeLine(obj.card).includes('Legendary') : ['creature', 'artifact', 'enchantment', 'instant', 'sorcery'].includes(k) ? isType(obj, k.charAt(0).toUpperCase() + k.slice(1)) : hasSubtype(obj, k.charAt(0).toUpperCase() + k.slice(1)));
      if (ok && r.cnt22) { const prev = SRC17; SRC17 = src.obj; n += r.n * evalCount(state, player, r.cnt22); SRC17 = prev; } else if (ok) n += r.n;
    }
  }
  return n;
}

/** Ninjutsu: (ninja in mano, attaccante non bloccato) disponibili adesso. */
export function ninjutsuOptions(state: GameState, player: PlayerId): { card: number; attacker: number }[] {
  if (state.step !== 'block' || state.combatWindow?.stage !== 'blockers' || state.waitingFor !== player || state.stack.length) return [];
  const unblocked = state.attacks.filter((a) => !state.blocks.some((b) => b.attacker === a.attacker)).map((a) => findPerm(state, a.attacker)).filter((x): x is Permanent => !!x && x.controller === player);
  if (!unblocked.length) return [];
  const p = state.players[player];
  const ninjas = [...p.hand, ...gySneak31(state, player), ...p.commandZone.filter((o) => X11OF(o)?.cmdNin30)].filter((o) => (!!nin31(state, o) && !!planPayment(state, player, kwCost30(state, player, 'ninjutsu', parseCost(nin31(state, o)!)))) || (!!X11OF(o)?.sneak14 && !nin31(state, o) && !!planPayment(state, player, parseCost(String(X11OF(o)!.sneak14)), undefined, { forObj: o })));
  return ninjas.flatMap((n) => unblocked.map((u) => ({ card: n.id, attacker: u.obj.id })));
}

/** Carte in mano che si possono predire adesso (nel tuo turno, pagando {2}). */
export function foretellable(state: GameState, player: PlayerId): CardObject[] {
  if (state.active !== player || state.waitingFor !== player || state.step === 'mulligan' || state.step === 'gameOver') return [];
  if (!planPayment(state, player, kwCost30(state, player, 'foretell', parseCost('{2}')), undefined, { kind29: 'foretell' })) return [];
  return state.players[player].hand.filter((o) => !!scriptFor(o.card).foretell);
}

/** Come si lancia una carta dal cimitero o dall'esilio. */
/** Ondata 30: "You may cast it this turn" su una carta del tuo cimitero. */
const gy30 = (state: GameState, o: CardObject): boolean => ((st11(state).gy30 ?? []) as { p: PlayerId; id: number; t: number }[]).some((g) => g.id === o.id && g.t === state.turn && g.p === o.owner);
export function altCast(state: GameState, obj: CardObject): 'flashback' | 'retrace' | 'escape' | 'disturb' | 'foretold' | 'grave11' | undefined {
  const p = state.players[obj.owner];
  const s = scriptFor(obj.front ?? obj.card);
  if (p.graveyard.includes(obj)) {
    if (obj.x11?.sneak14 && gySneak31(state, obj.owner).includes(obj)) return 'grave11';
    if (s.flashback && !(s.fbLife20 && p.life <= s.fbLife20)) return 'flashback';
    const g11 = graveAlt11(state, obj);
    if (g11 === 'grave11' || gy30(state, obj)) return 'grave11';
    if (gyWay312(state, obj)) return 'grave11';
    const esc = escapeOf11(state, obj);
    if (esc && p.graveyard.length - 1 >= esc.n) return 'escape';
    if (s.disturb) return 'disturb';
    if (s.retrace || g11) return 'retrace';
  }
  if (p.exile.includes(obj) && (state.foretold ?? []).some((x) => x.obj === obj.id && x.turn < state.turn)) return 'foretold';
  return undefined;
}

/** La carta come verrà lanciata (con Disturbare: il retro), per bersagli e modi. */
export function castView(state: GameState, obj: CardObject): CardObject {
  if (altCast(state, obj) !== 'disturb') return obj;
  const back = backFace(obj.card);
  return back ? { ...obj, card: back } : obj;
}

/** I tipi di creatura delle carte del giocatore, dal più frequente (per la scelta del tipo). */
export function creatureTypesFor(state: GameState, player: PlayerId): string[] {
  const p = state.players[player];
  const count = new Map<string, number>();
  const all = [...p.library, ...p.hand, ...p.graveyard, ...p.commandZone, ...state.battlefield.filter((x) => x.controller === player).map((x) => x.obj)];
  for (const o of all) {
    if (!/\bCreature\b/.test(frontTypeLine(o.card))) continue;
    const sub = frontTypeLine(o.card).split(/[—-]/)[1] ?? '';
    for (const t of sub.trim().split(/\s+/).filter(Boolean)) count.set(t, (count.get(t) ?? 0) + 1);
  }
  const common = ['Human', 'Elf', 'Goblin', 'Zombie', 'Vampire', 'Dragon', 'Angel', 'Merfolk', 'Wizard', 'Soldier', 'Warrior', 'Knight', 'Spirit', 'Beast', 'Elemental', 'Dinosaur', 'Cat', 'Sliver', 'Faerie', 'Demon'];
  return [...[...count].sort((a, b) => b[1] - a[1]).map(([t]) => t), ...common.filter((t) => !count.has(t))];
}

function resolveChoice(state: GameState, player: PlayerId, item: StackItem, pick: (number | string)[]) {
  exW25(state, item.source, () => resolveChoice0(state, player, item, pick));
}
function resolveChoice0(state: GameState, player: PlayerId, item: StackItem, pick: (number | string)[]) {
  const c = item.choice!;
  const p = state.players[player];
  switch (c.kind) {
    case 'opt': {
      const picks = [...new Set(pick.map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < c.options.length);
      if (picks.length < Math.min(c.min, c.options.length) || picks.length > c.max) throw new IllegalAction(c.min === c.max ? `Scegli ${c.min === 1 ? "un'opzione" : `${c.min} opzioni`}.` : `Scegli da ${c.min} a ${c.max} opzioni.`);
      resolveOpt10(state, player, item, c, picks);
      return;
    }
    case 'type': {
      const perm = findPerm(state, c.perm);
      const t = String(pick[0] ?? '').trim();
      if (!t) throw new IllegalAction('Scegli un tipo di creatura.');
      if (c.w9) {
        typeChosen9(state, player, c.w9, t);
        return;
      }
      if (perm) perm.chosenType = t;
      log(state, `${p.name} sceglie il tipo ${t}.`, player);
      refreshAttachments(state);
      return;
    }
    case 'color': {
      const col = String(pick[0] ?? '') as Color;
      if (!COLORS.includes(col) || (c.options && !c.options.includes(col as 'W'))) throw new IllegalAction('Scegli un colore.');
      if (c.mana && c.w9) {
        const k = manaAmount9(state, player, c.w9, col);
        for (let i = 0; i < k; i++) p.manaPool.push(col as ManaSymbol);
        log(state, `${p.name} aggiunge ${k} mana {${col}}.`, player);
        return;
      }
      if (c.mana) {
        p.manaPool.push(col as ManaSymbol);
        log(state, `${p.name} aggiunge {${col}}.`, player);
        return;
      }
      const perm = findPerm(state, c.perm);
      if (perm) perm.chosenColor = col;
      log(state, `${p.name} sceglie il colore ${col}.`, player);
      return;
    }
    case 'protector': {
      const who = Number(pick[0]);
      if (!c.options.includes(who)) throw new IllegalAction('Scegli un avversario.');
      const perm = findPerm(state, c.perm);
      if (perm) perm.protector = who;
      log(state, `${state.players[who].name} protegge ${perm ? nm(state, perm.obj) : 'la battaglia'}.`, player);
      return;
    }
    case 'card': {
      const ids = [...new Set(pick.map(Number))];
      const max = c.max ?? 1;
      if (!ids.length && !c.optional && c.ids.length) throw new IllegalAction('Scegli una carta.');
      if (ids.length > max || ids.some((id) => !c.ids.includes(id))) throw new IllegalAction(max === 1 ? 'Carta non valida.' : `Scegli al massimo ${max} carte valide.`);
      if (choiceCard9(state, player, c, ids)) return;
      const zp = c.from !== undefined ? state.players[c.from] : p;
      const zone = c.zone === 'library' ? zp.library : c.zone === 'graveyard' ? zp.graveyard : c.zone === 'hand' ? zp.hand : zp.exile;
      if (c.dest === 'discard') {
        const objs = ids.map((id) => zone.find((x) => x.id === id)).filter((x): x is CardObject => !!x);
        for (const o of objs) {
          log(state, `${zp.name} scarta ${o.card.name}.`, zp.id);
          discardObj(state, zp.id, o);
        }
        if (objs.length && c.thenDraw) drawCards(state, player, c.thenDraw);
        if (objs.length && c.thenDraw) log(state, `${p.name} pesca ${c.thenDraw === 1 ? 'una carta' : `${c.thenDraw} carte`}.`, player);
        return;
      }
      const objs = ids.map((id) => zone.find((x) => x.id === id)).filter((x): x is CardObject => !!x);
      for (const o of objs) zone.splice(zone.indexOf(o), 1);
      if (c.rest) {
        const rest = c.rest.ids.map((id) => p.library.find((x) => x.id === id)).filter((x): x is CardObject => !!x && !objs.includes(x));
        for (const o of rest) p.library.splice(p.library.indexOf(o), 1);
        if (c.rest.to === 'bottom') p.library.push(...rest);
        else p.graveyard.push(...rest);
      }
      if (c.shuffle) rng(state).shuffle(p.library);
      for (const o of objs) {
        if (c.dest === 'top') p.library.unshift(o);
        else if (c.dest === 'hand') p.hand.push(o);
        else {
          const perm = enterBattlefield(state, o, player);
          if (c.tapped) perm.tapped = true;
        }
        log(state, c.zone === 'library' ? `${p.name} prende ${c.dest === 'hand' && !c.shuffle ? o.card.name : 'una carta'} dal grimorio e la mette ${c.dest === 'top' ? 'in cima' : c.dest === 'hand' ? 'in mano' : 'sul campo'}.` : `${p.name} mette ${o.card.name} ${c.dest === 'battlefield' ? 'sul campo' : 'in mano'}.`, player);
      }
      return;
    }
    case 'discard': {
      const ids = pick.map(Number);
      const objs = ids.map((id) => p.hand.find((o) => o.id === id));
      if (new Set(ids).size !== Math.min(c.n, p.hand.length) || objs.some((o) => !o)) throw new IllegalAction(`Scegli ${c.n} ${c.n === 1 ? 'carta' : 'carte'} da scartare.`);
      log(state, `${p.name} scarta ${objs.map((o) => o!.card.name).join(', ')}.`, player);
      st11(state).fx312 = true as never;
      for (const o of objs) discardObj(state, player, o!);
      delete st11(state).fx312;
      return;
    }
    case 'sacrifice': {
      const ids = [...new Set(pick.map(Number))];
      if (c.why === 'flickerEnd' || c.why === 'phaseOut' || c.why === 'proliferate') {
        if (ids.some((id) => !c.ids.includes(id))) throw new IllegalAction('Permanente non valido.');
        pickPerms9(state, player, c.why, ids.map((id) => findPerm(state, id)).filter((x): x is Permanent => !!x));
        return;
      }
      if (c.why === 'devour') {
        if (ids.some((id) => !c.ids.includes(id))) throw new IllegalAction('Permanente non valido.');
        devourWith(state, player, c.perm, ids.map((id) => findPerm(state, id)).filter((x): x is Permanent => !!x));
        return;
      }
      if (c.why === 'edict') {
        const need = Math.min(c.n ?? 1, c.ids.length);
        if (ids.length !== need || ids.some((id) => !c.ids.includes(id))) throw new IllegalAction(`Scegli ${need} ${need === 1 ? 'permanente' : 'permanenti'} da sacrificare.`);
        for (const id of ids) {
          const v = findPerm(state, id);
          if (v) {
            log(state, `${p.name} sacrifica ${nm(state, v.obj)}.`, player);
            sacrifice(state, v);
          }
        }
        return;
      }
      const id = ids[0];
      if (id === undefined) return;
      if (!c.ids.includes(id)) throw new IllegalAction('Permanente non valido.');
      const victim = findPerm(state, id);
      if (!victim) return;
      if (c.why === 'vraska') {
        const k = c.n === -9 ? Math.max(0, power(victim)) : 1;
        log(state, `${p.name} sacrifica ${nm(state, victim.obj)}.`, player);
        sacrifice(state, victim);
        gainLife(state, player, k);
        drawCards(state, player, k);
        return;
      }
      exploitWith(state, player, c.perm, victim);
      return;
    }
    case 'yesno': {
      const yes = pick[0] === 'yes';
      if (c.why === 'cmdZone') {
        const zone = c.then === 'exile' ? p.exile : c.then === 'hand' ? p.hand : p.graveyard;
        const o = zone.find((x) => x.id === c.perm);
        if (yes && o) {
          zone.splice(zone.indexOf(o), 1);
          p.commandZone.push(o);
          note(state, { e: 'cmdZ312', p: p.id, o: o.id, c: o.card, cmd: true });
          log(state, `${nm(state, o)} torna nella zona di comando.`, player);
        } else if (o) log(state, `${nm(state, o)} resta ${c.then === 'exile' ? 'in esilio' : c.then === 'hand' ? 'in mano' : 'nel cimitero'}.`, player);
        return;
      }
      const perm = findPerm(state, c.perm);
      if (yes && c.why === 'explore') {
        const top = p.library.shift();
        if (top) {
          p.graveyard.push(top);
          log(state, `${p.name} mette ${top.card.name} nel cimitero (esplorare).`, player);
        }
        return;
      }
      if (c.why === 'riot' && perm) {
        if (yes) {
          addPlusCounters(state, perm, 1);
          log(state, `${nm(state, perm.obj)} entra con un segnalino +1/+1 (sommossa).`, player);
        } else {
          perm.permKw = [...(perm.permKw ?? []), 'haste'];
          refreshAttachments(state);
          log(state, `${nm(state, perm.obj)} ha rapidità (sommossa).`, player);
        }
        return;
      }
      if (c.why === 'graft' && yes && perm && c.other !== undefined) {
        graftMove(state, player, perm, c.other);
        return;
      }
      if (c.why === 'extort' && yes) {
        extortPay(state, player, c.perm);
        return;
      }
      if (c.why === 'tax') {
        const plan = yes ? planPayment(state, player, { generic: c.cost ?? 1, pips: [] }) : undefined;
        if (yes && !plan) throw new IllegalAction(`Non hai abbastanza mana per pagare {${c.cost ?? 1}}.`);
        if (plan) {
          pay(state, player, plan);
          log(state, `${p.name} paga {${c.cost ?? 1}}.`, player);
        } else if (c.owner !== undefined && !state.players[c.owner].lost) taxEffect(state, c.owner, c.then);
        return;
      }
      if (c.why === 'may') {
        if (!yes) return;
        if (c.other === 21) bag(item.source).do21 = state.turn;
        if (c.cost) {
          const plan = planPayment(state, player, { generic: c.cost, pips: [] });
          if (!plan) throw new IllegalAction(`Non hai abbastanza mana per pagare {${c.cost}}.`);
          pay(state, player, plan);
        }
        resolveEffects(state, player, item.source, c.effects ?? [], [], item);
        return;
      }
      if (c.why === 'shuffle') {
        if (yes) {
          rng(state).shuffle(p.library);
          log(state, `${p.name} mescola il grimorio.`, player);
        }
        return;
      }
      if (c.why === 'mayDraw') {
        if (yes) {
          drawCards(state, player, 1);
          log(state, `${p.name} pesca una carta.`, player);
        }
        return;
      }
      if (perm && yes && c.why === 'unleash') {
        addPlusCounters(state, perm, 1);
        log(state, `${nm(state, perm.obj)} entra scatenata con un segnalino +1/+1.`, player);
      }
      return;
    }
  }
}

/** Saga: un segnalino sapere in più e il capitolo che ne segue. */
export function addLore(state: GameState, perm: Permanent) {
  perm.lore = (perm.lore ?? 0) + 1;
  log(state, `${nm(state, perm.obj)}: capitolo ${perm.lore}.`, perm.controller);
  notePerm(state, 'ctrAny', perm, { n: 1, f: 'lore', q: perm.controller });
  fireTriggers(state, 'chapter', [perm], perm.lore);
  saga31(state, perm);
}

/** Cascata: rivela finché trova una magia non terra di valore di mana minore e la lancia gratis. */
export function cascade(state: GameState, player: PlayerId, cmc: number) {
  const p = state.players[player];
  const rest: CardObject[] = [];
  while (p.library.length) {
    const c = p.library.shift()!;
    if (!isLand(c) && c.card.cmc < cmc) {
      casc31(state, player, rest);
      if (!castFreeAsAbility(state, player, c, 'Cascata')) rest.push(c);
      break;
    }
    rest.push(c);
  }
  p.library.push(...rng(state).shuffle(rest));
}

/** Carte nel cimitero che si possono dissotterrare adesso. */
export function unearthable(state: GameState, player: PlayerId): CardObject[] {
  if (noGyAct30(state)) return [];
  if (!isSorcerySpeed(state, player)) return [];
  return state.players[player].graveyard.filter((o) => {
    const u = scriptFor(o.card).unearth;
    return !!u && unEn312(state, player, o) && !!planPayment(state, player, parseCost(u));
  });
}

/** Per l'IA: ogni attaccante obbligato è tra gli attaccanti, contro qualcuno che può davvero attaccare. */
export function forcedAttacks30(state: GameState, player: PlayerId, attacks: { attacker: number; defender: PlayerId; planeswalker?: number }[]): typeof attacks {
  let out = attacks;
  for (const p of possibleAttackers(state, player)) {
    const ok = (d: PlayerId) => attackAllowed(state, p, d);
    const now = out.find((a) => a.attacker === p.obj.id);
    if (!mustAttack(p) || (now && ok(now.defender)) || !canAttack30(state, p, ok)) continue;
    const d = opponents(state, player).filter((o) => canAttack30(state, p, (x) => x === o.id && ok(x))).sort((a, b) => a.life - b.life)[0];
    if (d) out = [...out.filter((a) => a !== now), { attacker: p.obj.id, defender: d.id }];
  }
  return out;
}

export function pushStack(state: GameState, item: StackItem) {
  if (item.kind === 'trigger' && gyLock312(state, item.text)) { log(state, `${nm(state, item.source)}: nessun bersaglio legale nei cimiteri.`, item.controller); return; }
  if (item.modal?.un23) {
    const used = usedModes23(state, item.source, item.modal.un23);
    item.modal = { ...item.modal, choices: item.modal.choices.filter((c) => !c.some((i) => used.includes(i))) };
    if (!item.modal.choices.length) { log(state, `${nm(state, item.source)}: tutti i modi sono già stati scelti.`, item.controller); return; }
  }
  // Un ciclo obbligatorio senza fine (per le regole la partita sarebbe patta): dopo 500 inneschi dello stesso oggetto in un turno ci si ferma.
  if (item.kind === 'trigger') {
    const w = st11(state) as { ciclo30?: { t: number; n: Record<number, number> } };
    if (w.ciclo30?.t !== state.turn) w.ciclo30 = { t: state.turn, n: {} };
    const k = (w.ciclo30.n[item.source.id] = (w.ciclo30.n[item.source.id] ?? 0) + 1);
    if (k > 500) { if (k === 501) log(state, `${nm(state, item.source)}: ciclo senza fine interrotto.`, item.controller); return; }
  }
  state.stack.push(item);
  if (item.targets?.length && item.kind !== 'trigger') {
    crime18(state, item.controller, item.targets);
    targeted18(state, item, item.targets);
  }
  if (state.combatWindow && item.kind !== 'trigger') state.combatWindow.passed = [];
  if (item.kind === 'trigger' && !item.castFree) log(state, `Si innesca ${nm(state, item.source)}${item.unsupported ? ' (abilità non ancora gestita)' : ''}.`, item.controller);
}

/** Gli effetti della scelta `mode` di un'abilità o magia modale. */
export function modalEffects(m: Modal, mode: number): Effect[] {
  return (m.choices[mode] ?? m.choices[0]).flatMap((i) => m.modes[i]);
}

/** Bersagli che l'abilità in cima alla pila richiede, nell'ordine. */
export function stackTargetsNeeded(item: StackItem, mode?: number): Effect[] {
  if (item.kind !== 'trigger' || item.ward21Set) return [];
  return (item.modal ? modalEffects(item.modal, mode ?? 0) : item.effects).filter(effectNeedsTarget);
}

function resolveTop(state: GameState, player: PlayerId, targets: TargetRef[] | undefined, mode?: number) {
  BATCH23++;
  const item = state.stack[state.stack.length - 1];
  if (!item) throw new IllegalAction('La pila è vuota.');
  if (item.controller !== player) throw new IllegalAction('Non controlli questo oggetto in pila.');
  state.stack.pop();
  if (ENT23 && ENT23.src !== item.source.id) ENT23 = undefined;
  if (!item.text.endsWith("il resto dell'effetto") || !WAY23) WAY23 = { gy: new Set(state.players.flatMap((q) => q.graveyard.map((o) => o.id))), ex: new Set(state.players.flatMap((q) => q.exile.map((o) => o.id))), sac: SACL23.length };
  const p = state.players[player];
  const obj = item.source;
  LIFE18 = state.players.map((q) => q.life);
  // Il resto di un effetto interrotto da una scelta: è ancora la stessa risoluzione ("that card", "this way").
  if (!item.text.endsWith("il resto dell'effetto")) {
    LASTZ22 = undefined;
    EXW22 = [];
    RES28 = item.id;
  }
  // Un innesco che bersaglia un permanente con ward: qui i bersagli si scelgono alla risoluzione, quindi
  // ward si risolve prima (l'innesco torna in pila con i bersagli fissati) e può neutralizzarlo.
  if (item.kind === 'trigger' && item.ward21Set && !targets?.length) targets = item.targets;
  else if (item.kind === 'trigger' && targets?.length && !item.ward21Set && wardHit21(state, item, targets)) {
    item.targets = targets;
    item.ward21Set = true;
    state.stack.push(item);
    crime18(state, player, targets);
    targeted18(state, item, targets);
    return;
  }
  ITEM21 = item.kind === 'trigger' && targets?.length ? { ...item, targets } : item;
  if (item.kind === 'trigger' && targets?.length && !item.ward21Set) {
    crime18(state, player, targets);
    targeted18(state, item, targets);
  }
  if (item.kind === 'trigger' && item.subject !== undefined) bag(obj).subj18 = item.subject;
  if (item.kind === 'trigger') resolved31(state, item);
  if (item.kind === 'spell') {
    // Ascendere su istantanei e stregonerie: la benedizione si ottiene quando la magia si risolve.
    if (!p.blessing && /(?:^|\n)Ascend\b/.test(obj.card.oracleText ?? '') && state.battlefield.filter((x) => x.controller === player).length >= 10) {
      p.blessing = true;
      log(state, `${p.name} ottiene la benedizione della città.`, player);
    }
    if (obj.x11?.sac21) {
      LAST_SAC17 = JSON.parse(String(obj.x11.sac21));
      LAST_SAC10 = LAST_SAC17.p;
    }
    if (isType(obj, 'Instant') || isType(obj, 'Sorcery')) {
      log(state, `Si risolve ${nm(state, obj)}.`, player);
      giveGift14(state, player, obj);
      resolveEffects(state, player, obj, withX(item.effects, item.x ?? 0), item.targets ?? []);
      // Ondata 23: Epico: niente più magie per il resto della partita, e una copia a ogni tuo mantenimento.
      if (scriptFor(obj.card).epic23 && !item.copy) {
        ((st11(state).epicL23 ??= []) as { p: PlayerId; card: Card; x: number }[]).push({ p: player, card: obj.card, x: item.x ?? 0 });
        log(state, `Epico: ${state.players[player].name} non può più lanciare magie; copierà ${obj.card.name} a ogni suo mantenimento.`, player);
      }
      awakenAfter14(state, player, obj);
      if (obj.x11) delete obj.x11.giftTo;
      const toExile = item.flashback || scriptFor(obj.card).selfExile || obj.x11?.exSelf20 === state.turn;
      const owner = state.players[obj.owner];
      if (scriptFor(obj.card).shuffleSelf10 && !toExile && !item.buyback && !owner.lost && obj.prepCopyOf === undefined) {
        owner.library.push(obj);
        rng(state).shuffle(owner.library);
        log(state, `${nm(state, obj)} viene mescolata nel grimorio.`, player);
        return;
      }
      if (obj.x11?.hand30 === state.turn && !item.copy && !toExile && !owner.lost) { delete obj.x11.hand30; owner.hand.push(obj); log(state, `${nm(state, obj)} torna in mano.`, player); return; }
      if (obj.x11?.bot30 === state.turn && !item.copy && !toExile && !item.buyback && !owner.lost) { delete obj.x11.bot30; owner.library.push(obj); log(state, `${nm(state, obj)} va in fondo al grimorio.`, player); return; }
      if (item.rebound && !toExile && !owner.lost) {
        owner.exile.push(obj);
        (state.rebounds ??= []).push({ player, obj: obj.id });
        log(state, `${nm(state, obj)} viene esiliata: si rilancerà al tuo prossimo mantenimento (ripresa).`, player);
        return;
      }
      if (obj.prepCopyOf !== undefined) return;
      if (obj.x11?.faceKind15 === 'adventure' && !owner.lost && !toExile && !item.buyback) {
        restoreFace15(obj);
        owner.exile.push(obj);
        bag(obj).adventure15 = true;
        log(state, `${nm(state, obj)} va in esilio in avventura: potrai lanciare la creatura da lì.`, player);
        return;
      }
      if (obj.x11?.aftermathCast15 && !owner.lost) {
        delete obj.x11.aftermathCast15;
        restoreFace15(obj);
        owner.exile.push(obj);
        return;
      }
      if (!owner.lost) (item.buyback && !toExile ? owner.hand : toExile ? owner.exile : owner.graveyard).push(obj);
      if (toExile && !owner.lost && obj.x11?.time20) {
        // Ondata 20: "Exile ~ with three time counters on it" (come Sospendere).
        (state.suspended ??= []).push({ player: owner.id, obj: obj.id, time: Number(obj.x11.time20) });
        log(state, `${nm(state, obj)} va in esilio con ${obj.x11.time20} segnalini tempo.`, player);
        delete obj.x11.time20;
      }
      if (!toExile && !item.buyback && !owner.lost) cipherAfter12(state, player, obj);
      if (item.buyback && !toExile) log(state, `${nm(state, obj)} torna in mano (buyback).`, player);
      if (item.flashback) log(state, `${nm(state, obj)} viene esiliata (flashback).`, player);
    } else {
      const t = item.targets?.[0];
      if (item.effects.some((e) => e.kind === 'attachPlayer') && t) {
        if (t.kind !== 'player' || state.players[t.id].lost) {
          log(state, `${nm(state, obj)} non ha più un bersaglio e va nel cimitero.`, player);
          state.players[obj.owner].graveyard.push(obj);
          return;
        }
        const perm = enterBattlefield(state, obj, player);
        perm.enchantedPlayer = t.id;
        log(state, `${nm(state, obj)} incanta ${state.players[t.id].name}.`, player);
        return;
      }
      if (item.effects.some((e) => e.kind === 'attach') && t) {
        // Aura: se il bersaglio non c'è più, va nel cimitero.
        const host = findPerm(state, t.id);
        if (!host || !legalTargets(state, player, item.effects[0], obj).some((x) => sameTarget(x, t))) {
          if (obj.bestowed) {
            obj.bestowed = undefined;
            log(state, `${nm(state, obj)} non ha più un bersaglio: entra come creatura.`, player);
            enterBattlefield(state, obj, player);
            return;
          }
          log(state, `${nm(state, obj)} non ha più un bersaglio e va nel cimitero.`, player);
          state.players[obj.owner].graveyard.push(obj);
          return;
        }
        const perm = enterBattlefield(state, obj, player);
        perm.attachedTo = host.obj.id;
        log(state, `${nm(state, obj)} incanta ${nm(state, host.obj)}.`, player);
        refreshAttachments(state);
        return;
      }
      if (mutateResolve15(state, player, obj)) return;
      if (clone10Enter(state, player, obj)) return;
      if (moxDiamond10(state, player, obj)) return;
      log(state, `${obj.faceDown ? 'Una creatura a faccia in giù' : obj.card.name} entra nel campo di battaglia.`, player);
      enterBattlefield(state, obj, player);
    }
    return;
  }
  if (item.unsupported) {
    log(state, `L'abilità di ${nm(state, obj)} si risolve senza effetto: non è ancora gestita dal motore.`, player);
    return;
  }
  log(state, `Si risolve ${item.castFree ? '' : "l'abilità di "}${nm(state, obj)}.`, player);
  if (item.modal) {
    const choice = item.modal.choices[mode ?? 0] ? (mode ?? 0) : 0;
    if (item.modal.un23) {
      const used = usedModes23(state, obj, item.modal.un23);
      const pick = item.modal.choices[choice] ?? [];
      if (pick.some((i) => used.includes(i))) { log(state, `${nm(state, obj)}: quel modo è già stato scelto.`, player); return; }
      bag(obj).mc23 = { t: state.turn, m: [...(item.modal.un23 === 'turn' && (obj.x11?.mc23 as { t: number } | undefined)?.t !== state.turn ? [] : used), ...pick] } as never;
    }
    note(state, { e: 'dilemma', p: player });
    resolveEffects(state, player, obj, modalEffects(item.modal, choice), targets ?? [], item);
  } else resolveEffects(state, player, obj, item.effects, item.kind === 'ability' ? item.targets ?? [] : targets ?? [], item);
  if (item.castFree && !item.copy && !state.players[obj.owner].lost) (obj.x11?.exSelf20 === state.turn ? state.players[obj.owner].exile : obj.x11?.bot31 === state.turn ? state.players[obj.owner].library : state.players[obj.owner].graveyard).push(obj);
  void p;
}

/**
 * Porta avanti la partita finché serve una decisione: chi controlla la cima della pila,
 * oppure il prossimo passo del turno (pescata, danno da combattimento, fine turno).
 */
function settle(state: GameState) {
  // Ondata 27: "enters tapped" si controlla adesso, perché molti effetti TAPpano il permanente subito dopo averlo messo in campo.
  if (state.stack.some((it) => it.tap27)) state.stack = state.stack.filter((it) => {
    const want = it.tap27;
    delete it.tap27;
    return !want || !!findPerm(state, it.subject ?? -1)?.tapped === (want === 'tapped');
  });
  unface15(state);
  counters16(state);
  graveSweep29(state);
  zones30(state);
  afterDie29(state);
  graveLeave18(state);
  for (let guard = 0; guard < 200; guard++) {
    if (state.step === 'gameOver') return;
    state.stack = state.stack.filter((it) => !state.players[it.controller].lost);
    if (state.players[state.active].lost) {
      state.stack = [];
      // Se perde a metà combattimento, le finestre per rispondere rimaste aperte valevano per il suo turno.
      state.combatWindow = undefined;
      state.stepWin = undefined;
      state.priority = undefined;
      nextTurn(state);
      continue;
    }
    if (state.stack.length) {
      const top = state.stack[state.stack.length - 1];
      if (top.choice) {
        state.waitingFor = top.controller;
        return;
      }
      if (!state.priority || state.priority.item !== top.id) state.priority = { item: top.id, passed: [] };
      // Gli altri giocatori, in ordine di turno, possono rispondere (se hanno qualcosa da giocare).
      const n = state.players.length;
      const locked = splitSecond(state);
      for (let i = 1; i < n && !locked; i++) {
        const pid = (top.controller + i) % n;
        if (state.players[pid].lost || state.priority.passed.includes(pid)) continue;
        if (hasInstantAction(state, pid)) {
          state.waitingFor = pid;
          return;
        }
        state.priority.passed.push(pid);
      }
      state.waitingFor = top.controller;
      return;
    }
    state.priority = undefined;
    switch (state.step) {
      case 'mulligan':
        return;
      case 'upkeep':
        if (upkeep31(state)) continue;
        if (state.stepWin?.key !== `${state.turn}:upkeep`) { const ap = state.players[state.active]; const sd = Number(ap.x11?.skipDr23 ?? 0); if (sd > 0) { bag(ap).skipDr23 = sd - 1; log(state, `${ap.name} salta la pescata.`, state.active); } else if (!state.battlefield.some((x) => x.controller === state.active && !x.obj.token && scriptFor(x.obj.card).statics.skipDraw)) drawCards(state, state.active, 1); }
        if (stepWindow(state, ['upkeep'], 'upkeep')) return;
        fireTriggers(state, 'eachDrawStep', [...state.battlefield], undefined, state.active);
        fireTriggers(state, 'yourDraw20', state.battlefield.filter((x) => x.controller === state.active));
        fireTriggers(state, 'oppDraw21', [...state.battlefield, ...emblemPerms(state)].filter((x) => x.controller !== state.active), undefined, state.active);
        fireTriggers(state, 'enchCtlDraw21', state.battlefield.filter((x) => findPerm(state, x.attachedTo ?? -1)?.controller === state.active), undefined, state.active);
        fireTriggers(state, 'epDraw21', state.battlefield.filter((x) => x.enchantedPlayer === state.active), undefined, state.active);
        state.step = 'main1';
        fireTriggers(state, 'firstMain', [...state.battlefield, ...emblemPerms(state)].filter((x) => x.controller === state.active));
        openTurn30(state, state.active, 'main');
        fireTriggers(state, 'anyMain1_21', [...state.battlefield], undefined, state.active);
        rad22(state, state.active);
        manaDrain10(state);
        tick29(state, 'main1');
        // Saghe: dopo la pescata, un segnalino sapere e il capitolo corrispondente.
        for (const sg of state.battlefield.filter((x) => x.controller === state.active && x.lore !== undefined)) addLore(state, sg);
        checkStateBased(state);
        continue;
      case 'block':
        if (state.combatWindow && windowNext(state)) return;
        while (state.pendingBlockers.length && state.players[state.pendingBlockers[0]].lost) state.pendingBlockers.shift();
        if (state.pendingBlockers.length) {
          state.waitingFor = state.pendingBlockers[0];
          return;
        }
        // Attaccante umano bloccato da più creature: sceglie lui l'ordine in cui assegnare il danno.
        if (askDmgOrder21(state)) continue;
        if (!state.blockersWindowDone) {
          state.blockersWindowDone = true;
          state.combatWindow = { stage: 'blockers', passed: [] };
          if (windowNext(state)) return;
        }
        state.step = 'main2';
    main2_21(state);
        resolveCombat(state);
        for (const t of state.battlefield.filter((x) => x.obj.myriad && !keepMyr31(state, x))) removePermanent(state, t, 'exile');
        for (const t of state.battlefield.filter((x) => x.obj.x11?.decAtk19 === state.turn)) {
          log(state, `${nm(state, t.obj)} (decomposta) viene sacrificata.`, t.controller);
          sacrifice(state, t);
        }
        // Le creature muoiono mentre sono ancora in combattimento ("as long as it's not blocking": The Muckslinger Gang).
        checkStateBased(state);
        state.attacks = [];
        state.blocks = [];
        checkStateBased(state);
        continue;
      case 'end':
        if (fineExtra31(state)) return;
        if (stepWindow(state, ['main2', 'end'], 'end')) return;
        if (state.players[state.active].hand.length > maxHand20(state, state.active) && !hasNoMaxHand(state, state.active)) {
          state.step = 'discard';
          state.waitingFor = state.active;
          return;
        }
        nextTurn(state);
        continue;
      case 'attack':
        if (!state.attacks.length && stepWindow(state, ['main1', 'combat'], 'combat')) return;
        state.waitingFor = state.active;
        return;
      default: {
        const f = main31(state);
        if (f === 'again') continue;
        if (f === 'done') return;
        state.waitingFor = state.active;
        return;
      }
    }
  }
}

/**
 * Checkpoint: nel turno di un avversario, chi ha messo uno stop su una di queste fasi (e ha qualcosa
 * da giocare adesso) riceve la priorità a pila vuota. Ogni finestra si apre una volta per turno.
 */
function stepWindow(state: GameState, steps: StopStep[], step: StopStep): boolean {
  const key = `${state.turn}:${step}`;
  if (state.stepWin?.key !== key) state.stepWin = { key, step, passed: [], open: false };
  const w = state.stepWin;
  const n = state.players.length;
  for (let i = 1; i < n; i++) {
    const pid = (state.active + i) % n;
    const q = state.players[pid];
    if (q.lost || !q.isHuman || w.passed.includes(pid)) continue;
    if (!(state.stops?.[pid] ?? []).some((x) => steps.includes(x))) continue;
    w.open = true;
    if (hasInstantAction(state, pid)) {
      state.waitingFor = pid;
      return true;
    }
    w.passed.push(pid);
  }
  w.open = false;
  return false;
}

/** Finestra di combattimento: il prossimo giocatore (dal giocatore attivo) che ha qualcosa da giocare. */
function windowNext(state: GameState): boolean {
  const w = state.combatWindow!;
  const n = state.players.length;
  for (let i = 0; i < n; i++) {
    const pid = (state.active + i) % n;
    if (state.players[pid].lost || w.passed.includes(pid)) continue;
    if (hasInstantAction(state, pid)) {
      state.waitingFor = pid;
      return true;
    }
    w.passed.push(pid);
  }
  state.combatWindow = undefined;
  return false;
}

/** Ha istantanei, carte con lampo o abilità attivate (non "come stregoneria") da usare adesso? */
export function hasInstantAction(state: GameState, pid: PlayerId): boolean {
  const saved = state.waitingFor;
  state.waitingFor = pid;
  try {
    if (castableCards(state, pid).length || ninjutsuOptions(state, pid).length) return true;
    return state.battlefield.some((p) => p.controller === pid && activatableAbilities(state, pid, p).some((a) => !a.ability.sorcery));
  } finally {
    state.waitingFor = saved;
  }
}

/** Ondata 20: limite di carte in mano (7 meno le riduzioni). */
export function maxHand20(state: GameState, player: PlayerId): number {
  let n = MAX_HAND;
  for (const x of state.battlefield) {
    const r = x.obj.faceDown ? undefined : scriptFor(x.obj.card).handRed20;
    if (r && (r.who === 'you') === (x.controller === player)) n -= r.n;
  }
  return maxHand312(state, player) ?? hand31(state, player, Math.max(0, maxHand30(state, player, n)));
}

function hasNoMaxHand(state: GameState, player: PlayerId): boolean {
  if ((w9st(state).noMaxHand as PlayerId[] | undefined)?.includes(player)) return true;
  const t23 = (st11(state).nmh23 as Record<number, { t: number; next?: boolean }> | undefined)?.[player];
  if (t23 && (t23.next || t23.t === state.turn)) return true;
  return [...state.battlefield, ...emblemPerms(state)].some((x) => !x.obj.token && ((x.controller === player && !!scriptFor(x.obj.card).statics.noMaxHand) || !!scriptFor(x.obj.card).noMaxAll21));
}

// ————— azioni legali —————

export function commanderTax(p: PlayerState, obj: CardObject): number {
  return 2 * (p.commanderCasts[obj.id] ?? 0);
}

export interface CastChoices {
  x?: number;
  kicked?: boolean;
  buyback?: boolean;
  /** A faccia in giù: costa {3}. */
  faceDown?: boolean;
  /** Creatura da sacrificare per il costo aggiuntivo (se manca, la sceglie il motore). */
  sacrifice?: number;
  /** Evocare. */
  evoke?: boolean;
  /** Ondata 10: costo alternativo. */
  alt10?: boolean;
  /** Ondata 20: scelte per le parti non di mana del costo alternativo. */
  cost20?: number[][];
  /** Scatto. */
  dash?: boolean;
  /** Intrecciare: tutti i modi. */
  entwine?: boolean;
  /** Fuga: carte del cimitero da esiliare. */
  exile?: number[];
  bestow?: boolean;
  warp?: boolean;
  blitz?: boolean;
  offspring?: boolean;
  /** Vittima: la creatura da sacrificare. */
  casualty?: number;
  /** Patteggiare: il permanente da sacrificare. */
  bargain?: number;
  /** Il modo scelto (Spree: aggiunge il costo dei modi). */
  mode?: number;
  /** Ondata 11: quale dei due costi aggiuntivi. */
  addCost11?: number;
  /** Ondata 12: quante volte si paga il multikicker. */
  kicks11?: number;
  /** Carte da scartare per i costi e carte da esiliare con Scavare, scelte dal giocatore. */
  discard13?: number[];
  delve13?: number[];
}

/** Lanciata dal cimitero con flashback? */
export function isFlashbackCast(state: GameState, obj: CardObject): boolean {
  return (!!scriptFor(obj.card).flashback || !!X11OF(obj)?.jumpstart || !!X11OF(obj)?.beam15 || obj.x11?.fb21 === state.turn) && state.players[obj.owner].graveyard.includes(obj);
}

/** Ondata 29: "Once each turn, you may pay {0} rather than pay the mana cost …": gratis quando conviene. */
let FREE29 = false;
function freeCheck29(state: GameState, obj: CardObject): boolean {
  if (FREE29 || !x11Perms(state, 'free29').length) return false;
  FREE29 = true;
  try {
    const c = costOf(state, obj);
    return free29(state, obj, costValue(c), () => !!planPayment(state, obj.owner, c, undefined, { forObj: obj }));
  } finally { FREE29 = false; }
}
export function costOf(state: GameState, obj: CardObject, ch: CastChoices = {}, noDelve = false): ManaCost { return cost31(state, obj, costoBase31(state, obj, ch, noDelve), () => costoBase31(state, obj, ch, true), TARGETS15); }
function costoBase31(state: GameState, obj: CardObject, ch: CastChoices = {}, noDelve = false): ManaCost {
  ch = ways312(state, obj, ch);
  const card = obj.card;
  const s = scriptFor(card);
  if (ch.faceDown) return { generic: 3, pips: [] };
  if (isPlotCast(state, obj)) return { generic: 0, pips: [] };
  if (freeCast10(state, obj)) return { generic: 0, pips: [] };
  if (s.freeCommander && state.battlefield.some((x) => x.controller === obj.owner && x.obj.isCommander)) return { generic: 0, pips: [] };
  const alt = altCast(state, obj);
  const base14 = baseCost14(state, obj) ?? altMana29(state, obj);
  const cost =
    base14 ? parseCost(base14)
    : ch.alt10 && s.alt10 ? parseCost(s.alt10.mana)
    : ch.bestow && s.bestow ? parseCost(s.bestow)
    : ch.warp && s.warp ? parseCost(s.warp)
    : ch.blitz && s.blitz ? parseCost(s.blitz)
    : ch.dash && s.dash ? parseCost(s.dash)
    : ch.evoke && s.evoke ? parseCost(s.evoke)
    : alt === 'flashback' ? parseCost(s.flashback!)
    : alt === 'escape' ? parseCost(escapeOf11(state, obj)!.cost)
    : alt === 'disturb' ? parseCost(s.disturb!)
    : alt === 'foretold' ? parseCost(String(obj.x11?.fore31 ?? s.foretell!))
    : (state.impulse10 ?? []).some((x) => x.ab28 && x.obj === obj.id) ? parseCost('{2}')
    : !ch.x && (freeSpell(state, obj) || free312(state, obj) || freeCheck29(state, obj)) ? { generic: 0, pips: [] }
    : ((c) => (s.xCount ? c : fistOfSuns(state, obj, c)))(parseCost(card.faces?.[0]?.manaCost ?? card.manaCost.split(' // ')[0]));
  const p = state.players[obj.owner];
  if (p.commandZone.includes(obj)) cost.generic += commanderTax(p, obj);
  if (ch.x) cost.generic += ch.x * s.xCount;
  cost.generic += addCostMana11(obj, ch);
  if (s.wbAdd23) cost.generic += s.wbAdd23;
  const spree = s.modeCosts && ch.mode !== undefined ? (s.modeChoices?.[ch.mode] ?? []).map((i) => s.modeCosts![i]) : [];
  if (ch.kicks11 && s.x11?.andOr22 && s.kicker) {
    for (const [bit, kc] of [[1, s.kicker], [2, String(s.x11.andOr22)]] as const) if (ch.kicks11 & bit) { const k = parseCost(kc); cost.generic += k.generic; cost.pips.push(...k.pips); }
  } else if (ch.kicks11 && s.x11?.multikicker && s.kicker) {
    const k = parseCost(s.kicker);
    cost.generic += k.generic * ch.kicks11;
    for (let i = 0; i < ch.kicks11; i++) cost.pips.push(...k.pips);
  }
  if (s.escalate21 && ch.mode !== undefined) {
    const k = parseCost(s.escalate21);
    for (let i = 1; i < (s.modeChoices?.[ch.mode]?.length ?? 1); i++) { cost.generic += k.generic; cost.pips.push(...k.pips); }
  }
  for (const extra of [ch.kicked && !s.x11?.multikicker && s.kicker, ch.buyback && s.buyback, ch.entwine && s.entwine, ch.offspring && s.offspring, ...spree]) {
    if (!extra) continue;
    const k = parseCost(extra);
    cost.generic += k.generic;
    cost.pips.push(...k.pips);
  }
  if (ch.alt10 && s.alt10?.emerge21) {
    const ab = { cost17: s.alt10.cost20 } as ActivatedAbility;
    const cands = costPerms17(state, obj.owner, alt20Perm(obj, obj.owner), ab, s.alt10.cost20![0]);
    const id = ch.cost20?.[0]?.[0];
    const v = (id !== undefined ? cands.find((x) => x.obj.id === id) : undefined) ?? cheapest(state, cands);
    if (v) cost.generic = Math.max(0, cost.generic - cmcOf(v.obj));
  }
  costAdjust14(state, obj, cost);
  costAdjust15(state, obj, cost);
  costo30(state, obj, cost, ch, TARGETS15, base14 ?? (ch.alt10 && s.alt10 ? s.alt10.mana : alt === 'flashback' ? s.flashback : alt === 'foretold' ? s.foretell : undefined), s.xCount);
  costoMana31(state, obj, cost, alt === 'flashback', TARGETS15);
  tax20(state, obj, cost);
  // Ondata 23: "The second spell you cast each turn costs {N} less", "~ costs {N} less if it's bargained".
  { const v = st11(state)[`cl23:${obj.owner}`] as { t: number; o: unknown[] } | undefined; const n0 = v?.t === state.turn ? v.o.length : 0;
    if (n0 === 1) for (const x of state.battlefield) if (x.controller === obj.owner) { const sd = statics(x).secondDisc23; if (sd) cost.generic = Math.max(0, cost.generic - sd); } }
  if (s.bargDisc23 && ch.bargain !== undefined) cost.generic = Math.max(0, cost.generic - s.bargDisc23);
  // Ondata 23: "The next [X] spell you cast this turn costs {N} less to cast".
  for (const d of (st11(state).nd23 as { p: PlayerId; turn: number; spec: string; n: number }[] | undefined) ?? []) if (d.turn === state.turn && d.p === obj.owner && (!d.spec || castSpec16(obj, d.spec))) cost.generic = Math.max(0, cost.generic - d.n);
  // Ondata 26: "you may spend mana as though it were mana of any color to cast those spells" (Ixhel): i simboli colorati diventano generici.
  if ((state.impulse10 ?? []).some((x) => x.obj === obj.id && x.any26) || exAny30(state, obj)) { const col = cost.pips.filter((p) => p.every((c) => 'WUBRG'.includes(c))); cost.generic += col.length; cost.pips = cost.pips.filter((p) => !col.includes(p)); }
  if (s.affin21) {
    const n = state.battlefield.filter((x) => x.controller === obj.owner && permSpec18(x, s.affin21!)).length;
    cost.generic = Math.max(0, cost.generic - n);
  }
  if (s.affinityArtifacts) {
    const n = state.battlefield.filter((x) => x.controller === obj.owner && isType(x.obj, 'Artifact')).length;
    cost.generic = Math.max(0, cost.generic - n);
  }
  cost.generic = Math.max(0, cost.generic - costReduction(state, obj.owner, obj) - spellDiscount(state, obj) - selfCost9(state, obj) - cloudKey11(state, obj.owner, obj) - excalibur11(state, obj));
  spellCost29(state, obj, cost, ch, TARGETS15);
  spellCost30(state, obj, cost, ch, TARGETS15, alt === 'flashback');
  cost312(state, obj, cost, ch);
  TSELF31.cost?.(state, obj, cost);
  if (s.delve && !noDelve) cost.generic -= delveAmount(state, obj, cost.generic);
  return cost;
}

/** Scavare: quante carte del cimitero esiliare per pagare il generico. */
function delveAmount(state: GameState, obj: CardObject, generic: number): number {
  if (!scriptFor(obj.card).delve) return 0;
  const gy = state.players[obj.owner].graveyard.filter((o) => o !== obj).length;
  return Math.max(0, Math.min(generic, gy));
}

/** Può pagare il costo della carta con queste scelte (convocare compreso)? */
/** Ondata 26: il mana {C} che "can't be spent to cast nonartifact spells" (Karn, Legacy Reforged) resta nascosto mentre si paga una magia non artefatto. */
export function hideRestrictedC26<T>(state: GameState, player: PlayerId, obj: CardObject, fn: () => T): T {
  const p = state.players[player];
  const r = p.x11?.rC26 as { t: number; n: number } | undefined;
  if (!r || r.t !== state.turn || r.n <= 0 || isType(obj, 'Artifact')) return fn();
  const hidden: ManaSymbol[] = [];
  for (let i = p.manaPool.length - 1; i >= 0 && hidden.length < r.n; i--) if (p.manaPool[i] === 'C') hidden.push(...p.manaPool.splice(i, 1));
  try {
    return fn();
  } finally {
    p.manaPool.push(...hidden);
  }
}
export function planCast(state: GameState, player: PlayerId, obj: CardObject, ch: CastChoices = {}): PaymentPlan | undefined {
  ch = ways312(state, obj, ch);
  const s = scriptFor(obj.card);
  if (!beholdOk30(state, obj) || (ch.kicks11 && sacLess30(state, obj, ch.kicks11) === undefined)) return undefined;
  const c29 = costOf(state, obj, ch);
  if (basics312(obj)) return basicOnly312(state, player, () => planPayment(state, player, c29, undefined, { forObj: obj }));
  if (!scelte30Ok(state, player, obj, ch.kicks11 ?? 0)) return undefined;
  if (!costi31Ok(state, player, obj, ch)) return undefined;
  if (!extrasOk28(state, player, obj, spellExtras28(obj, ch, isFlashbackCast(state, obj), state))) return undefined;
  return hide31(state, player, obj, !!ch.alt10, () => hideRestrictedC26(state, player, obj, () => lifePlan29(state, player, c29, obj, { convoke: s.convoke || s.wb23 || spellHas28(state, player, obj, 'convoke'), improvise: s.improvise || s.wb23 || spellHas28(state, player, obj, 'improvise') || (!isType(obj, 'Artifact') && x11Perms(state, 'statuary', player).length > 0), forObj: obj })));
}
/** Ondata 29: il pagamento, con 2 punti vita al posto di alcuni simboli colorati solo se il mana non basta (K'rrik, i Defiler). */
function lifePlan29(state: GameState, player: PlayerId, cost: ManaCost, obj: CardObject | undefined, opts: Parameters<typeof planPayment>[4], exclude?: Permanent): PaymentPlan | undefined {
  const plan = planPayment(state, player, cost, exclude, opts);
  if (plan) return plan;
  const ix = lifePips29(state, player, cost, obj);
  for (let k = 1; k <= ix.length && state.players[player].life > 2 * k && !noPayLife30(state); k++) {
    const p2 = planPayment(state, player, { ...cost, pips: cost.pips.filter((_x, i) => !ix.slice(0, k).includes(i)) }, exclude, opts);
    if (p2) return { ...p2, life29: 2 * k };
  }
  return undefined;
}

/** La X più alta che il giocatore può pagare adesso. */
export function maxX(state: GameState, player: PlayerId, obj: CardObject, kicked = false, kicks11 = 0): number {
  const s = scriptFor(obj.card);
  if (s.xLife) return Math.max(0, state.players[player].life - 1);
  if (s.xDisc23) return state.players[player].hand.filter((o) => o.id !== obj.id).length;
  if (!s.xCount) return 0;
  let x = 0;
  while (x < 40 && planCast(state, player, obj, { x: x + 1, kicked, ...(kicks11 && { kicks11 }) })) x++;
  return x;
}

export function isSorcerySpeed(state: GameState, player: PlayerId): boolean {
  return state.active === player && (state.step === 'main1' || state.step === 'main2') && state.waitingFor === player && state.stack.length === 0;
}

/** Le carte che il giocatore può lanciare adesso (mano e zona di comando). */
export function castableCards(state: GameState, player: PlayerId): CardObject[] {
  TARGETS15 = undefined;
  const sorcery = isSorcerySpeed(state, player);
  if (!sorcery && !canRespond(state, player)) return [];
  const p = state.players[player];
  const flashback = p.graveyard.filter((o) => { const a = altCast(state, o); return !!a && (a !== 'retrace' || p.hand.some(isLand)); });
  const foretold = p.exile.filter((o) => altCast(state, o) === 'foretold');
  const plotted = sorcery ? p.exile.filter((o) => (state.plotted ?? []).some((x) => x.obj === o.id && x.turn < state.turn)) : [];
  const warped = p.exile.filter((o) => (state.warped ?? []).some((x) => x.obj === o.id && x.turn < state.turn));
  const prepared = p.exile.filter((o) => (o.prepCopyOf !== undefined && state.battlefield.some((x) => x.obj.id === o.prepCopyOf && x.prepared && x.controller === player)) || (o.x11?.adventure15 && !o.x11.faceOrig15));
  if (silenced9(state, player)) return [];
  const handOnly = w9Perms(state, undefined, (f) => f.oppHandOnly).some((w) => w.controller !== player);
  const extra10 = [...impulseCards10(state, player).filter((o) => !isLand(o)), ...topCastable10(state, player)];
  return (handOnly ? [...p.hand] : [...p.hand, ...p.commandZone, ...flashback, ...plotted, ...foretold, ...warped, ...prepared, ...extra10]).filter(
    (o) =>
      !isLand(o) &&
      ambushOk14(state, player, o) &&
      castReq15(state, player, o) &&
      castable30(state, player, o) &&
      castable312(state, player, o) &&
      (sorcery || isInstantSpeed(o) || flash9(state, player, o)) &&
      !(silence9Noncreature(state, player) && !isCreature(o)) &&
      !oneSpellLimit(state, player, o) &&
      isPlayable(o.card) &&
      (!scriptFor(o.card).sacrificeCreature || additionalSacrifice(state, player, o).length > 0) &&
      p.hand.filter((x) => x !== o).length >= (scriptFor(o.card).discardCost ?? 0) &&
      (!!planCast(state, player, o) ||
        (alt10Usable(state, player, o) && !!planCast(state, player, o, { alt10: true })) ||
        (!!scriptFor(o.card).evoke && p.hand.includes(o) && !!planCast(state, player, o, { evoke: true })) ||
        (!!scriptFor(o.card).dash && p.hand.includes(o) && !!planCast(state, player, o, { dash: true })) ||
        (!!scriptFor(o.card).warp && p.hand.includes(o) && !!planCast(state, player, o, { warp: true })) ||
        (!!scriptFor(o.card).blitz && p.hand.includes(o) && !!planCast(state, player, o, { blitz: true })) ||
        (!!scriptFor(o.card).bestow && !!planCast(state, player, o, { bestow: true }))) &&
      hasAllTargets(state, player, o),
  );
}

/** Istantanei e carte con lampo. */
export function isInstantSpeed(o: CardObject): boolean {
  return isType(o, 'Instant') || hasKw(o, 'flash');
}

/** Il giocatore può rispondere adesso (c'è qualcosa in pila e tocca a lui)? */
export function canRespond(state: GameState, player: PlayerId): boolean {
  return (state.stack.length > 0 || !!state.combatWindow || !!state.stepWin?.open) && state.waitingFor === player && state.step !== 'mulligan' && state.step !== 'gameOver' && !splitSecond(state);
}

/** Secondo fendente: con una magia così in pila nessuno può lanciare magie. */
function splitSecond(state: GameState): boolean {
  return state.stack.some((it) => it.kind === 'spell' && !it.faceDown && hasKw(it.source, 'split second'));
}

/** Le carte che il giocatore potrebbe giocare in risposta a ciò che è in pila. */
export function instantResponses(state: GameState, player: PlayerId): CardObject[] {
  const p = state.players[player];
  if (silenced9(state, player)) return [];
  return [...p.hand, ...p.commandZone, ...p.graveyard.filter((o) => !!scriptFor(o.card).flashback)].filter(
    (o) => !isLand(o) && (isInstantSpeed(o) || flash9(state, player, o)) && isPlayable(o.card) && !!planCast(state, player, o) && hasAllTargets(state, player, o),
  );
}

export function playableLands(state: GameState, player: PlayerId): CardObject[] {
  const no31 = ACT31.noCast;
  return no31 ? playableLands0(state, player).filter((o) => !no31(state, player, o)) : playableLands0(state, player);
}
function playableLands0(state: GameState, player: PlayerId): CardObject[] {
  if (!isSorcerySpeed(state, player)) return [];
  const p = state.players[player];
  if (p.landsPlayed >= landsAllowed(state, player) || noLand30(state, player)) return [];
  const extra10 = [...impulseCards10(state, player).filter(isLand), ...(p.library[0] && isLand(p.library[0]) && topRule10(state, player, p.library[0]) ? [p.library[0]] : [])];
  extra10.push(...lands29(state, player).filter((o) => !extra10.includes(o)));
  extra10.push(...lands312(state, player).filter((o) => !extra10.includes(o)));
  const hand29 = noHandLand29(state, player) ? [] : p.hand.filter(isLand);
  if (w9Perms(state, player, (f) => f.landsFromGraveyard).length) return [...hand29, ...p.graveyard.filter(isLand), ...extra10.filter((o) => !p.graveyard.includes(o))];
  return [...hand29, ...extra10];
}

/** Terre giocabili in questo turno: una, più quelle aggiuntive (effetti e permanenti). */
export function landsAllowed(state: GameState, player: PlayerId): number {
  if (st11(state)[`noLand20:${player}`] === state.turn) return 0;
  if (w9Perms(state, undefined, (f) => !!f.noLandW23).some((w) => { const k = W9OF(w)!.noLandW23; return k === 'all' || (k === 'you') === (w.controller === player); })) return 0;
  const extra = state.battlefield.filter((x) => x.controller === player && !x.obj.token && !x.obj.faceDown).reduce((n, x) => n + (scriptFor(x.obj.card).statics.extraLand ?? 0), 0) + w9Perms(state, undefined, (f) => !!f.landAll23).length;
  return 1 + extra + lands1312(state) + (state.players[player].extraLands ?? 0);
}

/** Effetti che richiedono un bersaglio, nell'ordine in cui vanno scelti. */
export function targetedEffects(obj: CardObject, mode?: number, kicked?: boolean, entwine?: boolean): Effect[] {
  // Solo le magie (e le Aure) scelgono i bersagli al lancio; le abilità innescate li scelgono quando si risolvono.
  return spellEffectsOf(obj, mode, kicked, entwine).filter(effectNeedsTarget);
}

/** Effetti di una magia al lancio: istantanei/stregonerie (col modo scelto) o l'Aura che si attacca. */
export function spellEffectsOf(obj: CardObject, mode?: number, kicked?: boolean, entwine?: boolean): Effect[] {
  const s = scriptFor(obj.card);
  if (obj.overloaded) return s.spellEffects.map((e) => (effectNeedsTarget(e) ? ({ kind: 'c9', id: 'overloadAll', inner: [e] } as Effect) : e));
  if (isType(obj, 'Instant') || isType(obj, 'Sorcery')) {
    const base = s.modes && entwine && s.entwine ? s.modes.flat() : s.modes && s.modeChoices ? [...modalEffects({ modes: s.modes, choices: s.modeChoices }, mode ?? 0), ...s.spellEffects] : s.spellEffects;
    if (kicked && s.kickedEffects) return s.kickedReplaces ? s.kickedEffects : [...base, ...s.kickedEffects];
    return base;
  }
  if (obj.bestowed) return [{ kind: 'attach', target: 'creature' }];
  if (isType(obj, 'Aura') && s.enchant) return [{ kind: 'attach', target: s.enchant }];
  if (isType(obj, 'Aura') && s.enchantPlayer) return [{ kind: 'attachPlayer' }];
  return [];
}

/** Numero di modi di una magia modale (0 se non lo è). */
export function modeCount(obj: CardObject): number {
  return scriptFor(obj.card).modeChoices?.length ?? 0;
}

/** Testo di una scelta modale: le righe "•" dei modi scelti. */
export function modeLabel(obj: CardObject, mode: number, modal?: Modal): string {
  const m = modal ?? (scriptFor(obj.card).modes ? { modes: scriptFor(obj.card).modes!, choices: scriptFor(obj.card).modeChoices! } : undefined);
  const lines = (obj.card.faces?.[0]?.oracleText ?? obj.card.oracleText).split('\n').filter((l) => l.startsWith('•') || /^\+ \{/.test(l)).map((l) => l.replace(/^(•|\+)\s*/, ''));
  const choice = m?.choices[mode] ?? [];
  return choice.map((i) => lines[i] ?? `Modo ${i + 1}`).join(' + ');
}

export function matchesFilter(perm: Permanent, f: PermanentFilter, player: PlayerId): boolean {
  const o = perm.obj;
  switch (f) {
    case 'creature you control':
      return isCreature(o) && perm.controller === player;
    case 'creature':
      return isCreature(o);
    case 'nonblack creature':
      return isCreature(o) && !colorsOf(o).includes('B');
    case 'artifact':
      return isType(o, 'Artifact');
    case 'enchantment':
      return isType(o, 'Enchantment');
    case 'artifact or enchantment':
      return isType(o, 'Artifact') || isType(o, 'Enchantment');
    case 'planeswalker':
      return isType(o, 'Planeswalker');
    case 'nonland permanent':
      return !isLand(o);
    case 'land':
      return isLand(o);
    case 'permanent':
      return true;
    case 'artifact or creature':
      return isType(o, 'Artifact') || isCreature(o);
    case 'creature or planeswalker':
      return isCreature(o) || isType(o, 'Planeswalker');
    default:
      if (/ that player controls$/.test(f)) {
        // Ondata 21: "target X that player controls" = il giocatore dell'innesco.
        const top = state0_21?.stack[state0_21.stack.length - 1];
        const who = IN_RES21 ? THP20 : top?.kind === 'trigger' ? top.subjectPlayer : undefined;
        return who !== undefined && perm.controller === who && matchesFilter(perm, f.replace(/ that player controls$/, '') as PermanentFilter, player);
      }
      { const bk = / blk22:(b|a|ba)$/.exec(f); if (bk) {
        // Ondata 22: "creature blocking / blocked by ~" (rispetto alla fonte).
        const st = state0_21; const src = LT_SRC17;
        if (!matchesFilter(perm, f.slice(0, bk.index) as PermanentFilter, player)) return false;
        if (!st || !src) return true;
        const hostId = st.battlefield.find((x) => x.obj.id === src.id)?.attachedTo ?? src.id;
        const ids = [src.id, hostId];
        return st.blocks.some((b) => (bk[1] !== 'a' && b.blocker === perm.obj.id && ids.includes(b.attacker)) || (bk[1] !== 'b' && b.attacker === perm.obj.id && ids.includes(b.blocker)));
      } }
      return specMatches(perm, filterSpec(f), player, LT_SRC17);
  }
}
let state0_21: GameState | undefined;
/** Ondata 17: la fonte dei bersagli in esame (per "another target …"). */
let LT_SRC17: CardObject | undefined;

/** Un filtro scritto a parole (vedi filterSpec). */
export function specMatches(perm: Permanent, spec: FilterSpec | undefined, player: PlayerId, source?: CardObject, x?: number): boolean {
  if (!spec) return false;
  if (spec.fn29) return !!ST11 && filterOk30(ST11, player, perm, spec.fn29, source);
  const o = perm.obj;
  const typeOk = (t: string) => (t === 'permanent' ? true : t === 'creature' ? isCreature(o) : isType(o, t.charAt(0).toUpperCase() + t.slice(1)));
  if (!spec.types.some((t) => (t === 'creature' && spec.flyingCreature ? isCreature(o) && hasKw(o, 'flying') : typeOk(t)))) return false;
  if (spec.notTypes.some((t) => (t === 'creature' ? isCreature(o) : isType(o, t.charAt(0).toUpperCase() + t.slice(1))))) return false;
  if (spec.subtype && !hasSubtype(o, spec.subtype)) return false;
  if (spec.commander20 && !o.isCommander) return false;
  if (spec.f29 && !(ST11 && filterOk29(ST11, player, perm, source, spec.f29, x ?? (IN_RES21 ? ITEM21?.x : undefined)))) return false;
  if (spec.lt28) { const sx = source && ST11 ? findPerm(ST11, source.id) : undefined; if (!sx || !isCreature(o) || (spec.lt28 === 'power' ? power(perm) >= power(sx) : toughness(perm) >= toughness(sx))) return false; }
  if (spec.pt28) { const ok = (v: number) => (spec.pt28!.up ? v >= spec.pt28!.n : v <= spec.pt28!.n); if (!isCreature(o) || !(ok(power(perm)) || ok(toughness(perm)))) return false; }
  if (spec.nm28 && source && (o.card.name === source.card.name) !== (spec.nm28 === 'same')) return false;
  if (spec.nonbasic10 && isLand(o) && /\bBasic\b/.test(frontTypeLine(o.card))) return false;
  if (spec.notSubtype && hasSubtype(o, spec.notSubtype)) return false;
  if (spec.notColor && colorsOf(o).includes(spec.notColor as Color)) return false;
  if (spec.color && !colorsOf(o).includes(spec.color as Color)) return false;
  if (spec.faceDown19 && !o.faceDown) return false;
  if (spec.alts19 && !spec.alts19.some((a) => (/^[A-Z]/.test(a) ? hasSubtype(o, a) : a.split(' ').every((w) => typeOk(w))))) return false;
  if (spec.ctr19 && !(spec.ctr19 === '+1/+1' ? (perm.counters ?? 0) > 0 : spec.ctr19 === '-1/-1' ? (perm.counters ?? 0) < 0 : (perm.named?.[spec.ctr19] ?? 0) > 0)) return false;
  if (spec.colors19 && !spec.colors19.some((c) => colorsOf(o).includes(c as Color))) return false;
  if (spec.colored && !colorsOf(o).length) return false;
  if (spec.who === 'you' && perm.controller !== player) return false;
  if (spec.own22 && o.owner !== player) return false;
  if ((spec.who === 'opponent' || spec.who === 'notYou') && perm.controller === player) return false;
  if (spec.who === 'defending17') {
    const a = source && ST11 ? ST11.attacks.find((y) => y.attacker === source.id) : undefined;
    if (a ? perm.controller !== a.defender : perm.controller === player) return false;
  }
  if (spec.damaged17 && !(perm.damage > 0)) return false;
  if (spec.cs22 && !castSpec16(o, spec.cs22)) return false;
  if (spec.ent22 && ST11 && perm.enteredTurn !== ST11.turn) return false;
  if (spec.dmg22 && ST11) { const dd = o.x11?.dmg22 as { turn: number; to: number[] } | undefined; if (!dd || dd.turn !== ST11.turn || (spec.dmg22 === 'you' && !dd.to.includes(player))) return false; }
  if (spec.powLe22 && ST11 && (!isCreature(o) || power(perm) > evalCount(ST11, player, spec.powLe22))) return false;
  const mv = cmcOf(o);
  if (spec.mvMin !== undefined && mv < spec.mvMin) return false;
  const mvMax = spec.mvMax === X_N ? x : spec.mvMax;
  if (mvMax !== undefined && mv > mvMax) return false;
  if (spec.powerMin !== undefined && (!isCreature(o) || power(perm) < spec.powerMin)) return false;
  const pMax = spec.powerMax === X_N ? x : spec.powerMax;
  if (pMax !== undefined && (!isCreature(o) || power(perm) > pMax)) return false;
  if (spec.toughMin17 !== undefined && (!isCreature(o) || toughness(perm) < spec.toughMin17)) return false;
  if (spec.toughMax17 !== undefined && (!isCreature(o) || toughness(perm) > spec.toughMax17)) return false;
  if (spec.tapped && !perm.tapped) return false;
  if (spec.untapped15 && perm.tapped) return false;
  if (spec.kw15 && !(spec.kw15 === 'toxic' ? toxicOf(perm) > 0 : hasKw(o, spec.kw15 as Keyword))) return false;
  if (spec.noKw15 && hasKw(o, spec.noKw15 as Keyword)) return false;
  if (spec.combat15 && ST11) {
    const atk = ST11.attacks.some((a) => a.attacker === o.id);
    const blk = ST11.blocks.some((b) => b.blocker === o.id);
    if (spec.combat15 === 'attacking' ? !atk : spec.combat15 === 'blocking' ? !blk : !atk && !blk) return false;
  }
  if (spec.other && source && o.id === source.id) return false;
  if (spec.legendary && !frontTypeLine(o.card).includes('Legendary')) return false;
  // Ondata 29: "creature token" / "nontoken creature" (prima letti ma non controllati).
  if (spec.token && !(o.token || o.isToken)) return false;
  if (spec.nontoken && (o.token || o.isToken)) return false;
  return true;
}

/** Bersagli legali per un effetto lanciato da `player`. */
/** Protezione: un oggetto con protezione da un colore non può essere bersagliato né danneggiato da fonti di quel colore. */
export function protectedFrom(o: CardObject, source?: CardObject): boolean {
  if (source && o.x11?.prot && colorsOf(source).some((c) => (o.x11!.prot as string).includes(c))) return true;
  if (source && o.x11?.protHumans && hasSubtype(source, 'Human')) return true;
  if (source && prot15(o, source)) return true;
  if (source && ST11 && prot30(ST11, o, source)) return true;
  if (source && o.x11?.prot17) {
    const p17 = String(o.x11.prot17);
    const cs = colorsOf(source);
    if (cs.some((c) => p17.includes(c)) || (p17.includes('C') && !cs.length) || (p17.includes('A') && isType(source, 'Artifact'))) return true;
  }
  if (source && source.id !== o.id && !o.faceDown && scriptFor(o.card).statics.protAll22) return true;
  if (source && ST11 && !o.faceDown && scriptFor(o.card).statics.protCh22) { const pp = findPerm(ST11, o.id); if (pp?.chosenColor && colorsOf(source).includes(pp.chosenColor as Color)) return true; }
  if (!source || o.token) return false;
  const prot = scriptFor(o.card).protection;
  return !!prot && colorsOf(source).some((c) => prot.includes(c));
}

/** Bersagli legali per un effetto di `player` (con la fonte, per protezione). */
export function legalTargets(state: GameState, player: PlayerId, e: Effect, source?: CardObject): TargetRef[] {
  let r = legalTargets0(state, player, e, source);
  if (ACT31.target && (e as { id?: string }).id?.startsWith('k30')) r = ACT31.target(state, player, e, source, r, taken31());
  if (ACT31.hex) r = r.filter((t) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return !x || NO_TARGETING || !ACT31.hex!(state, player, x); });
  const pf = st11(state).pf23 as Record<number, PlayerId[]> | undefined;
  return flag312(state, player, source, pf ? r.filter((t) => t.kind !== 'player' || !pf[t.id]?.includes(player)) : r);
}

/** Ondata 23: Noble Heritage dà al comandante "When ~ enters and at the beginning of your upkeep, …". */
const NOBLE23 = 'When ~ enters and at the beginning of your upkeep, each player may put two +1/+1 counters on a creature they control. For each opponent who does, you gain protection from that player until your next turn.';
function nobleH23(state: GameState, x: Permanent) {
  for (const _w of w9Perms(state, x.obj.owner, (f) => !!f.nobleH23)) pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: [{ kind: 'c9', id: 'nobleH23' } as Effect], text: NOBLE23 });
}

/** Ondata 23: il giocatore ha protezione da `from` (Noble Heritage)? */
function protFrom23(state: GameState, pid: PlayerId, from: PlayerId | undefined): boolean {
  const pf = st11(state).pf23 as Record<number, PlayerId[]> | undefined;
  return from !== undefined && !!pf?.[pid]?.includes(from);
}

function legalTargets0(state: GameState, player: PlayerId, e: Effect, source?: CardObject): TargetRef[] {
  state0_21 = state;
  LT_SRC17 = source;
  const out: TargetRef[] = [];
  const nh29 = st11(state).noHex29 as { p: PlayerId; t: number } | undefined;
  const noHex29 = nh29?.p === player && nh29.t === state.turn;
  const targetablePerm = (p: Permanent) =>
    NO_TARGETING || !(isCreature(p.obj) && source && !findPerm(state, source.id) && veil30(state, p.controller, source)) && !(p.tempBonus?.prot10 && source && colorsOf(source).some((c) => p.tempBonus!.prot10!.includes(c))) && !hasKw(p.obj, 'shroud') && !(hasKw(p.obj, 'hexproof') && p.controller !== player && !noHex29 && !noHex30(state, player, p)) && !protectedFrom(p.obj, source) && !(p.controller !== player && hexFrom23(p, source)) && targetOk30(state, player, p, source);
  if (e.kind === 'damage') {
    if (e.target === 'any' || e.target === 'player') for (const p of alivePlayers(state)) out.push({ kind: 'player', id: p.id });
    if (e.target === 'opponent') for (const p of opponents(state, player)) out.push({ kind: 'player', id: p.id });
    if (e.target === 'creatureOrPlaneswalker' || e.target === 'playerOrPlaneswalker') {
      if (e.target === 'playerOrPlaneswalker') for (const p of alivePlayers(state)) out.push({ kind: 'player', id: p.id });
      for (const p of state.battlefield) if (((e.target === 'creatureOrPlaneswalker' && isCreature(p.obj)) || isType(p.obj, 'Planeswalker')) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
    }
    // Ondata 30: un filtro qualunque ("X damage to target creature with flying"): prima non c'era nessun bersaglio legale.
    if (e.target.includes(' ')) for (const p of state.battlefield) if (matchesFilter(p, e.target as PermanentFilter, player) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
    if (e.target === 'attackingOrBlocking') {
      for (const p of state.battlefield) if ((state.attacks.some((a) => a.attacker === p.obj.id) || state.blocks.some((b) => b.blocker === p.obj.id)) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
    }
    if (e.target === 'any' || e.target === 'creature') {
      for (const p of state.battlefield) if ((isCreature(p.obj) || (e.target === 'any' && (isType(p.obj, 'Planeswalker') || isType(p.obj, 'Battle')))) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
    }
  } else if (e.kind === 'edict' || (e.kind === 'custom' && (CUSTOM_TARGETS[e.id] === 'player' || CUSTOM_TARGETS[e.id] === 'opponent'))) {
    const opp = e.kind === 'custom' && CUSTOM_TARGETS[e.id] === 'opponent';
    for (const p of opp ? opponents(state, player) : alivePlayers(state)) out.push({ kind: 'player', id: p.id });
  } else if (e.kind === 'custom' || e.kind === 'fight') {
    const f = e.kind === 'fight' ? e.target : (CUSTOM_TARGETS[e.id] as PermanentFilter);
    for (const p of state.battlefield) if (matchesFilter(p, f, player) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
  } else if (e.kind === 'attachPlayer') {
    for (const p of alivePlayers(state)) out.push({ kind: 'player', id: p.id });
  } else if (e.kind === 'chooseDiscard') {
    for (const p of opponents(state, player)) out.push({ kind: 'player', id: p.id });
  } else if (e.kind === 'stun') {
    for (const p of state.battlefield) if (matchesFilter(p, e.target, player) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
  } else if (e.kind === 'counterSpecial' && /^(?:ab|sp)19:/.test(e.filter)) {
    for (const it of state.stack) if (it.source !== source && counter19Ok(state, player, it, e.filter)) out.push({ kind: 'stack', id: it.id });
  } else if (e.kind === 'counterSpecial') {
    for (const it of state.stack) {
      if (it.kind !== 'spell' || it.source === source || scriptFor(it.source.card).uncounterable || cantBeCountered(state, it)) continue;
      if (counterSpecialMatches(it.source, e.filter)) out.push({ kind: 'stack', id: it.id });
    }
  } else if (e.kind === 'c9' && e.id === 'tg29') {
    out.push(...legal29(state, player, e, source, targetablePerm));
  } else if (e.kind === 'c9' && e.target) {
    const t = e.target;
    if (t === 'spell') {
      for (const it of state.stack) if (it.kind === 'spell' && it.source !== source && (e.id !== 'copy20' || copyTargetOk(it, player, String(e.s)))) out.push({ kind: 'stack', id: it.id });
      if ((e.id === 'retarget' && e.n !== 1 && e.n !== 2) || (e.id === 'fx29' && e.s === 'skite')) for (const it of state.stack) if (it.kind === 'ability' && it.targets?.length && !it.choice) out.push({ kind: 'stack', id: it.id });
      if (e.id === 'bounceSpellOrPerm') for (const p of state.battlefield) if (p.controller !== player && !isLand(p.obj) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
    } else if (t === 'player' || t === 'opponent') {
      for (const p of t === 'opponent' ? opponents(state, player) : alivePlayers(state)) out.push({ kind: 'player', id: p.id });
    } else if (t === 'any') {
      for (const p of alivePlayers(state)) out.push({ kind: 'player', id: p.id });
      for (const p of state.battlefield) if ((isCreature(p.obj) || isType(p.obj, 'Planeswalker') || isType(p.obj, 'Battle')) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
    } else {
      for (const p of state.battlefield) if (matchesFilter(p, t as PermanentFilter, player) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
    }
  } else if (e.kind === 'counter') {
    for (const it of state.stack) {
      if (it.kind !== 'spell' || it.source === source || scriptFor(it.source.card).uncounterable || cantBeCountered(state, it)) continue;
      if (spellFilterMatches(it.source, e.filter)) out.push({ kind: 'stack', id: it.id });
    }
  } else if (e.kind === 'playerDraw' || e.kind === 'playerDiscard' || e.kind === 'playerMill') {
    for (const p of e.who === 'opponent' ? opponents(state, player) : alivePlayers(state)) out.push({ kind: 'player', id: p.id });
  } else if (e.kind === 'prevent') {
    if (e.target === 'any') for (const p of alivePlayers(state)) out.push({ kind: 'player', id: p.id });
    for (const p of state.battlefield) if ((isCreature(p.obj) || (e.target === 'any' && isType(p.obj, 'Planeswalker'))) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
  } else if (e.kind === 'exileUntil') {
    for (const p of state.battlefield) if ((!e.opponent || p.controller !== player) && p.obj !== source && matchesFilter(p, e.target, player) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
  } else if (e.kind === 'threaten') {
    for (const p of state.battlefield) if (p.controller !== player && matchesFilter(p, e.target, player) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
  } else if (e.kind === 'counters' && e.on === 'target') {
    for (const p of state.battlefield) if (isCreature(p.obj) && (!e.filter || matchesFilter(p, e.filter, player)) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
  } else if (e.kind === 'destroy' || e.kind === 'exile' || e.kind === 'bounce' || e.kind === 'attach' || e.kind === 'tap' || e.kind === 'untap' || (e.kind === 'pump' && e.target)) {
    for (const p of state.battlefield) if (matchesFilter(p, e.target!, player) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
  }
  return out.filter((t) => t.kind !== 'player' || NO_TARGETING || noHex29 || noHexPl30(state, player, t.id) || (!playerHexproof12(state, t.id, player) && !(source && protPl30(state, t.id, source)))).filter((t) => !(t.kind === 'perm' && e.kind === 'c9' && notTarget29(e, findPerm(state, t.id)!.obj)));
}

function spellFilterMatches(o: CardObject, f: SpellFilter): boolean {
  switch (f) {
    case 'spell':
      return true;
    case 'creature spell':
      return isCreature(o);
    case 'noncreature spell':
      return !isCreature(o);
    case 'instant or sorcery spell':
      return isType(o, 'Instant') || isType(o, 'Sorcery');
    case 'artifact or enchantment spell':
      return isType(o, 'Artifact') || isType(o, 'Enchantment');
  }
}

export function hasAllTargets(state: GameState, player: PlayerId, obj: CardObject): boolean {
  // Le magie richiedono bersagli; le abilità "quando entra" no (se mancano, non fanno nulla).
  const n = Math.max(1, modeCount(obj));
  for (let m = 0; m < n; m++) if (targetedEffects(obj, m).every((e) => legalTargets(state, player, e, obj).length > 0)) return true;
  return false;
}

export function possibleAttackers(state: GameState, player: PlayerId): Permanent[] {
  if (((st11(state).noCombat30 ?? {}) as Record<number, number>)[player] === state.turn) return [];
  return creaturesOf(state, player).filter(
    (p) => !p.tapped && combatOk31(state, p) && !opponents(state, player).every((q) => restricted28(state, p, 'attack', q.id)) && (!hasKw(p.obj, 'defender') || asNoDef30(state, p) || Number(p.x11?.noDef20 ?? -1) >= state.turn || state.battlefield.some((w) => w.controller === p.controller && statics(w).allDef22 !== undefined && (!statics(w).allDef22 || castSpec16(p.obj, statics(w).allDef22!))) || (!!statics(p).atkDef20 && (statics(p).atkDef20 === 'always20' || gate9Open(state, player, statics(p).atkDef20!, p)))) && !p.bonus?.cantAttackOrBlock && !p.bonus?.cantAttack15 && (p.enteredTurn < state.turn || hasKw(p.obj, 'haste') || asHaste30(state, p)) && (!statics(p).atkIf20 || gate9Open(state, player, statics(p).atkIf20!, p)) && (hasKw(p.obj, 'flying') || !state.players.some((q) => w9Perms(state, q.id, (f) => !!f.moat22).length > 0)),
  );
}

setCanBlock30((b, a, state) => canBlock(b, a, state));
const LANDWALK: [Keyword, string][] = [['swampwalk', 'Swamp'], ['islandwalk', 'Island'], ['forestwalk', 'Forest'], ['mountainwalk', 'Mountain'], ['plainswalk', 'Plains']];

const statics = (p: Permanent) => (p.obj.token ? {} : scriptFor(p.obj.card).statics);
/** Ondata 25: Tossico N, anche dato da un effetto ("gains toxic 1 until end of turn") o dal testo di una pedina. */
export function toxicOf(p: Permanent): number {
  const own = scriptFor(p.obj.card).statics.toxic ?? 0;
  const g = p.x11?.toxG25 as { t: number; n: number } | undefined;
  return own + (g && ST11 && g.t === ST11.turn ? g.n : 0);
}

/** Può `blocker` bloccare `attacker`? Con `state` controlla anche i passaterra. */
export function canBlock(blocker: Permanent, attacker: Permanent, state?: GameState): boolean {
  if ((blocker.tapped && !tapBlock30(state, blocker)) || !isCreature(blocker.obj) || blocker.bonus?.cantAttackOrBlock || blocker.bonus?.cantBlock || statics(blocker).cantBlock || blocker.obj.x11?.decayed19 || blocker.x11?.susp21) return false;
  if (attacker.bonus?.unblockable || statics(attacker).unblockable) return false;
  { const sk = attacker.x11?.skr25 as { t: number; c: Color } | undefined; if (sk && state && sk.t === state.turn && colorsOf(blocker.obj).includes(sk.c)) return false; }
  if (state && !canBlock11(state, blocker, attacker)) return false;
  if (state && !blockOk30(state, blocker, attacker)) return false;
  if (state && noBlock312(state, blocker, attacker)) return false;
  if (state && bloccaNo31(state, blocker, attacker)) return false;
  if (state && walk31(state, blocker, attacker)) return false;
  if (state && groupUnblockable(state, attacker)) return false;
  if (state && ACT30.noBlock?.(state, blocker, attacker)) return false;
  if (state && ACT31.noBlock?.(state, blocker, attacker)) return false;
  if (state && restricted28(state, blocker, 'block')) return false;
  if (state && state.players.some((q) => w9Perms(state, q.id, (f) => !!f.noBlk22).length > 0)) return false;
  if (state && hasKw(blocker.obj, 'flying') && !hasKw(attacker.obj, 'flying') && w9Perms(state, undefined, (f) => !!f.flyBlk23).length) return false;
  if (state && hasKw(blocker.obj, 'flying') && w9Perms(state, attacker.controller, (f) => !!f.flyNoBlk23).length) return false;
  if (state && (blocker.x11?.goad || goadBy23(state, blocker) !== undefined) && w9Perms(state, undefined, (f) => !!f.noBlkGoad23).some((q) => q.controller !== blocker.controller)) return false;
  if (blocker.x11?.noBlk23) return false;
  if (state && statics(blocker).blkIf20 && !gate9Open(state, blocker.controller, statics(blocker).blkIf20!, blocker)) return false;
  if (!blocker.obj.token && (scriptFor(blocker.obj.card).unleash || (state && entKw30(state, blocker, 'unleash'))) && (blocker.counters ?? 0) > 0) return false;
  const a = attacker.obj;
  const b = blocker.obj;
  const r16b = a.x11?.r16 as { turn: number; what: string[] } | undefined;
  const evp22 = r16b && (!state || r16b.turn === state.turn) ? r16b.what.find((w) => w.startsWith('evPow:')) : undefined;
  if (evp22 && power(blocker) <= Number(evp22.slice(6))) return false;
  const ev = statics(attacker).evadePowerAtMost;
  if (ev !== undefined && power(blocker) <= ev) return false;
  if (statics(blocker).blockOnlyFlyers && !hasKw(a, 'flying')) return false;
  if (hasKw(a, 'skulk') && power(blocker) > power(attacker)) return false;
  if (state && w9Perms(state, attacker.controller, (f) => f.lambholt).some((w) => power(blocker) < power(w))) return false;
  if (protectedFrom(a, b)) return false;
  if (hasKw(a, 'flying') && !hasKw(b, 'flying') && !hasKw(b, 'reach') && !(state && asReach30(state, blocker, attacker))) return false;
  if (hasKw(a, 'horsemanship') && !hasKw(b, 'horsemanship')) return false;
  if (hasKw(a, 'shadow') !== hasKw(b, 'shadow') && !(hasKw(a, 'shadow') && W9OF(blocker)?.blkShadow23)) return false;
  if (hasKw(a, 'fear') && !isType(b, 'Artifact') && !colorsOf(b).includes('B')) return false;
  if (hasKw(a, 'intimidate') && !isType(b, 'Artifact') && !colorsOf(b).some((c) => colorsOf(a).includes(c))) return false;
  if (state && !noWalk30(state, blocker)) {
    for (const [kw, land] of LANDWALK) {
      if (hasKw(a, kw) && !w9Perms(state, undefined, (f) => !!f.noWalk23?.includes(kw)).length && state.battlefield.some((x) => x.controller === blocker.controller && new RegExp(`\\b${land}\\b`).test(typeLine(x.obj)))) return false;
    }
  }
  return true;
}

/** Ondata 23: chi provoca `p` con un effetto continuo ("… are goaded"), se qualcuno lo fa. */
function goadBy23(state: GameState, p: Permanent): PlayerId | undefined {
  if (!isCreature(p.obj)) return undefined;
  { const c312 = carn312(state); if (c312 !== undefined) return c312; }
  { const g31 = goad31(state, p); if (g31 !== undefined) return g31; }
  for (const s of w9Perms(state, undefined, (f) => !!f.goadS23)) {
    const [sp, opp, lt] = W9OF(s)!.goadS23!.split('|');
    if (opp === '1' && p.controller === s.controller) continue;
    if (lt === '1' && !(power(p) < power(s))) continue;
    if (sp && !permSpec18(p, sp)) continue;
    return s.controller;
  }
  return undefined;
}

/** Creature che devono attaccare se possono. */
export function mustAttack(p: Permanent): boolean {
  if (p.bonus?.goad15) return true;
  if (ACT31.must?.(p)) return true;
  if (ST11 && must31(ST11, p)) return true;
  if (ST11 && p.x11?.atkNow29 === ST11.turn) return true;
  if (ST11 && p.x11?.atkP31 && TSELF31.mustAtk?.(ST11, p) !== undefined) return true;
  if (ST11 && (p.x11?.goad || goadBy23(ST11, p) !== undefined || (st11(ST11).lure?.turn === ST11.turn && st11(ST11).lure.player !== p.controller))) return true;
  return !!statics(p).mustAttack;
}

// ————— esecuzione —————

export class IllegalAction extends Error {}

export function perform(state: GameState, player: PlayerId, action: Action): void {
  ST11 = state;
  BATCH23++;
  if (state.step === 'gameOver') throw new IllegalAction('La partita è finita.');
  if (state.waitingFor !== player) throw new IllegalAction('Non è il tuo momento di agire.');
  const p = state.players[player];
  REV21 = undefined;
  switch (action.type) {
    case 'playLand': {
      REV21 = action.reveal;
      if (action.face15 !== undefined) {
        playFace15(state, player, action.card, action.face15, action.payLife);
        break;
      }
      const obj = playableLands(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi giocare questa terra adesso.');
      const from = p.hand.includes(obj) ? p.hand : p.graveyard.includes(obj) ? p.graveyard : p.library.includes(obj) ? p.library : state.players[obj.owner].exile;
      landNote29(state, player, obj);
      from.splice(from.indexOf(obj), 1);
      state.impulse10 = (state.impulse10 ?? []).filter((x) => x.obj !== obj.id);
      p.landsPlayed++;
      const from29 = from === p.hand ? 'hand' : from === p.graveyard ? 'gy' : from === p.library ? 'library' : 'exile';
      bag(obj).played29 = { t: state.turn, f: from29 };
      log(state, `${p.name} gioca ${nm(state, obj)}.`, player);
      if (!clone10Enter(state, player, obj)) enterBattlefield(state, obj, player, action.payLife);
      { const lp = findPerm(state, obj.id); fireWatchers(state, 'playLand23', lp ?? { obj, controller: player }); notePerm(state, 'land', lp ?? { obj, controller: player }, { f: from29 }); }
      break;
    }
    case 'activateMana': {
      const perm = findPerm(state, action.perm);
      if (!perm || perm.controller !== player) throw new IllegalAction('Non controlli questo permanente.');
      const n31 = p.manaPool.length;
      { const n30 = p.manaPool.length; tapForMana(state, player, perm, action.choice, action.combo); if (isType(perm.obj, 'Snow')) bag(p).sn30 = Number(p.x11?.sn30 ?? 0) + p.manaPool.length - n30; manaDi31(state, perm, p.manaPool.length - n30); }
      tapped31(state, player, perm, p.manaPool.length - n31);
      return; // nessun cambio di fase
    }
    case 'life32':
      if (!GANCI32F.paga?.(state, player)) throw new IllegalAction('Non puoi pagare punti vita per il mana adesso.');
      if (p.life > 0) return;
      break;
    case 'activate': {
      COST13 = { discard: [...(action.discard13 ?? [])] };
      const ap23 = findPerm(state, action.perm);
      const sub23 = ap23 ? { obj: ap23.obj, controller: ap23.controller } : undefined;
      const eq29 = ap23 ? scriptFor(ap23.obj.card).activated[action.ability] : undefined;
      ACT_T29 = action.targets?.length ? action.targets : action.choose?.map((id) => ({ kind: 'perm' as const, id }));
      try { activateAbility(state, player, action.perm, action.ability, action.targets ?? [], action.choose, action.x, action.cost17); } finally { ACT_T29 = undefined; }
      if (eq29) equipped29(state, player, eq29);
      COST13 = undefined;
      // Ondata 23: "Whenever you activate an ability of a creature".
      if (sub23) {
        const ab28 = scriptFor(sub23.obj.card).activated[action.ability];
        const kind28 = /^[+−-]?[\dX]+: /.test(ab28?.text ?? '') ? 'loyalty' : /^Exhaust\b/.test(ab28?.text ?? '') ? 'exhaust' : /^Boast\b/.test(ab28?.text ?? '') ? 'boast' : 'other';
        notePerm(state, 'activate', { obj: sub23.obj, controller: player }, { f: kind28 });
        fireWatchers(state, 'actAb23', sub23, player);
      }
      break;
    }
    case 'mulligan': {
      if (state.step !== 'mulligan' || p.kept) throw new IllegalAction('Non puoi fare mulligan adesso.');
      const r = rng(state);
      p.library.push(...p.hand);
      p.hand = [];
      r.shuffle(p.library);
      saveRng(state, r);
      p.hand = p.library.splice(0, 7);
      p.mulligans++;
      log(state, `${p.name} fa mulligan${p.mulligans === 1 ? ' (il primo è gratuito)' : ''}.`, player);
      break;
    }
    case 'keep': {
      if (state.step !== 'mulligan' || p.kept) throw new IllegalAction('Hai già tenuto la mano.');
      const need = mulliganBottom(p);
      if (action.bottom.length !== need) throw new IllegalAction(`Devi mettere in fondo ${need} ${need === 1 ? 'carta' : 'carte'}.`);
      for (const id of action.bottom) {
        const o = p.hand.find((x) => x.id === id);
        if (!o) throw new IllegalAction('Carta non in mano.');
        p.hand.splice(p.hand.indexOf(o), 1);
        p.library.push(o);
      }
      p.kept = true;
      log(state, `${p.name} tiene ${p.hand.length} carte.`, player);
      for (const ley of p.hand.filter((o) => scriptFor(o.card).leyline)) {
        p.hand.splice(p.hand.indexOf(ley), 1);
        log(state, `${p.name} inizia la partita con ${ley.card.name} sul campo.`, player);
        enterBattlefield(state, ley, player);
      }
      const n = state.players.length;
      const next = Array.from({ length: n }, (_, i) => (state.active + i) % n).find((i) => !state.players[i].kept);
      if (next !== undefined) state.waitingFor = next;
      // In Commander (multigiocatore) anche chi inizia pesca nel primo turno.
      else { openHands30(state); startTurn(state, state.active); }
      break;
    }
    case 'cast': {
      if (action.face15 !== undefined && !action.faceDown) {
        castFace15(state, player, action);
        break;
      }
      const obj = action.faceDown ? morphCastable(state, player).find((o) => o.id === action.card) : castableCards(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi lanciare questa carta adesso.');
      if (action.faceDown) {
        castFaceDown(state, player, action.card);
        break;
      }
      castSpell(state, player, obj, action.targets ?? [], action.mode, castChoices15(action));
      break;
    }
    case 'foretell': {
      const obj = foretellable(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi predire questa carta adesso.');
      pay(state, player, planPayment(state, player, kwCost30(state, player, 'foretell', parseCost('{2}')), undefined, { kind29: 'foretell' })!);
      p.hand.splice(p.hand.indexOf(obj), 1);
      p.exile.push(obj);
      (state.foretold ??= []).push({ player, obj: obj.id, turn: state.turn });
      notePerm(state, 'foretell31', { obj, controller: player });
      log(state, `${p.name} predice una carta (esiliata a faccia in giù).`, player);
      return;
    }
    case 'ninjutsu': {
      if (!ninjutsuOptions(state, player).some((x) => x.card === action.card && x.attacker === action.attacker)) throw new IllegalAction('Ninjutsu non possibile adesso.');
      const ninja = [...p.hand, ...gySneak31(state, player), ...p.commandZone].find((o) => o.id === action.card)!;
      const atk = findPerm(state, action.attacker)!;
      if (!nin31(state, ninja)) {
        if (isType(ninja, 'Instant') || isType(ninja, 'Sorcery')) sneakSpell30(state, player, ninja, atk);
        else sneak14(state, player, ninja, atk);
        break;
      }
      pay(state, player, planPayment(state, player, kwCost30(state, player, 'ninjutsu', parseCost(nin31(state, ninja)!)))!);
      const a = state.attacks.find((x) => x.attacker === action.attacker)!;
      log(state, `${p.name} usa ninjutsu: ${nm(state, atk.obj)} torna in mano e ${ninja.card.name} attacca al suo posto.`, player);
      removePermanent(state, atk, 'hand');
      if (p.commandZone.includes(ninja)) p.commandZone.splice(p.commandZone.indexOf(ninja), 1); else p.hand.splice(p.hand.indexOf(ninja), 1);
      notePerm(state, 'ninj31', { obj: ninja, controller: player });
      const perm = enterBattlefield(state, ninja, player);
      perm.tapped = true;
      state.attacks.push({ ...a, attacker: ninja.id });
      break;
    }
    case 'suspend': {
      const obj = suspendable(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi sospendere questa carta adesso.');
      if (suspendX30(state, player, obj)) return;
      const sp = scriptFor(obj.card).suspend!;
      pay(state, player, planPayment(state, player, parseCost(sp.cost))!);
      p.hand.splice(p.hand.indexOf(obj), 1);
      p.exile.push(obj);
      (state.suspended ??= []).push({ player, obj: obj.id, time: sp.n });
      log(state, `${p.name} sospende ${obj.card.name} con ${sp.n} segnalini tempo.`, player);
      return;
    }
    case 'plot': {
      const obj = plottable(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi complottare questa carta adesso.');
      pay(state, player, planPayment(state, player, kwCost30(state, player, 'plot', parseCost(plotCost312(state, obj))))!);
      if (p.library[0] === obj) p.library.shift(); else p.hand.splice(p.hand.indexOf(obj), 1);
      p.exile.push(obj);
      (state.plotted ??= []).push({ player, obj: obj.id, turn: state.turn });
      log(state, `${p.name} complotta ${obj.card.name}: potrà lanciarla gratis da un prossimo turno.`, player);
      for (const t of scriptFor(obj.card).triggers) if (t.event === 'plotted23') pushStack(state, { id: state.nextId++, kind: 'trigger', source: obj, controller: player, effects: t.effects, text: t.text, ...(!t.supported && { unsupported: true }) });
      return;
    }
    case 'graveReturn': {
      const obj = graveReturnable(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi riprendere questa carta adesso.');
      notePerm(state, 'actGy30', { obj, controller: player });
      if (scriptFor(obj.card).graveReturn!.z30) { zoneGo30(state, player, obj); return; }
      pay(state, player, planPayment(state, player, gyCost312(state, player, obj, parseCost(scriptFor(obj.card).graveReturn!.cost)))!);
      const d22 = scriptFor(obj.card).graveReturn!.disc22;
      if (d22) {
        const hs = [...p.hand].sort((a, b) => (isLand(a) ? -1 : 0) - (isLand(b) ? -1 : 0) || cmcOf(a) - cmcOf(b));
        pickCards11(state, player, obj, 'grDisc22', hs, `quali ${d22} carte scarti per riprendere ${obj.card.name}?`, d22, d22);
        return;
      }
      if (scriptFor(obj.card).graveReturn!.sac24) { grSac24(state, player, obj, 0); return; }
      p.graveyard.splice(p.graveyard.indexOf(obj), 1);
      if (scriptFor(obj.card).graveReturn!.pay28) payExtras28(state, player, obj, [{ cost17: scriptFor(obj.card).graveReturn!.pay28 }]);
      if (graveAbility15(state, player, obj)) return;
      if (scriptFor(obj.card).graveReturn!.encore12) {
        p.exile.push(obj);
        for (const q of opponents(state, player)) {
          for (const t of tokenCopy(state, player, obj)) {
            addTemp(t, 0, 0, ['haste']);
            goad(state, t, -1);
            bag(t).encoreTo = q.id;
            (st11(state).sacAtEnd ??= []).push(t.obj.id);
          }
        }
        log(state, `${p.name} usa Bis su ${obj.card.name}: una copia per ogni avversario.`, player);
        return;
      }
      if (scriptFor(obj.card).graveReturn!.embalm14) {
        p.exile.push(obj);
        const card: Card = { ...(obj.front ?? obj.card), id: `${obj.card.id}-embalm`, colors: ['W'], manaCost: '', cmc: 0, typeLine: frontTypeLine(obj.card).replace(/ — /, ' — Zombie ') };
        tokenCopy(state, player, { ...obj, card, front: undefined });
        log(state, `${p.name} imbalsama ${obj.card.name}: crea una copia Zombie bianca.`, player);
        return;
      }
      if (scriptFor(obj.card).graveReturn!.eternalize11) {
        p.exile.push(obj);
        const card: Card = { ...(obj.front ?? obj.card), id: `${obj.card.id}-etern`, colors: ['B'], typeLine: frontTypeLine(obj.card).replace(/ — /, ' — Zombie ') };
        const t = tokenCopy(state, player, { ...obj, card, front: undefined }, { power: 4, toughness: 4 });
        log(state, `${p.name} eternizza ${obj.card.name}: crea una copia Zombie 4/4 nera.`, player);
        void t;
        return;
      }
      if (scriptFor(obj.card).graveReturn!.battlefield) {
        enterBattlefield(state, obj, player).tapped = !scriptFor(obj.card).graveReturn!.untapped23;
        log(state, `${p.name} rimette ${obj.card.name} sul campo dal cimitero.`, player);
        return;
      }
      p.hand.push(obj);
      log(state, `${p.name} riprende in mano ${obj.card.name} dal cimitero.`, player);
      return;
    }
    case 'unearth': {
      const obj = unearthable(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi dissotterrare questa carta adesso.');
      notePerm(state, 'actGy30', { obj, controller: player });
      pay(state, player, planPayment(state, player, parseCost(scriptFor(obj.card).unearth!))!);
      unEn312(state, player, obj, true);
      p.graveyard.splice(p.graveyard.indexOf(obj), 1);
      log(state, `${p.name} dissotterra ${obj.card.name}.`, player);
      const perm = enterBattlefield(state, obj, player);
      perm.unearthed = true;
      addTemp(perm, 0, 0, ['haste']);
      break;
    }
    case 'turnFaceUp': {
      turnFaceUp(state, player, action.perm);
      return; // azione speciale: nessun cambio di fase
    }
    case 'transmute':
      transmute(state, player, action.card);
      break;
    case 'channel':
      channel9(state, player, action.card);
      break;
    case 'cycle': {
      const obj = cyclableCards(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi ciclare questa carta adesso.');
      const cyc = cyclingOf(state, player, obj)!;
      const plan = planPayment(state, player, cycleCost29(state, player, cyc.mana));
      if (!plan) throw new IllegalAction('Mana insufficiente.');
      pay(state, player, plan);
      extraPay29(state, player, obj, 'cyc29');
      p.hand.splice(p.hand.indexOf(obj), 1);
      bag(obj).cyc31 = state.turn;
      p.graveyard.push(obj);
      log(state, `${p.name} cicla ${nm(state, obj)}.`, player);
      if (cycleX29(state, player, obj, cyc.mana)) break;
      cycled16(state, player, obj);
      const tc = X11OF(obj)?.typecycling as string | undefined;
      if (tc) pickCards11(state, player, obj, 'libToHand', p.library.filter((o) => tc.split('|').some((t) => hasSubtype(o, t) || (t.includes(' ') && castSpec16(o, t)))), `quale carta ${tc.split('|').join(' o ')} cerchi?`, 0, 1);
      else if (cyc.landcycling) resolveEffects(state, player, obj, [{ kind: 'searchBasics', n: 1, toBattlefield: 0, tapped: false }], []);
      else if (!cycDraw31(state, player, obj)) drawCards(state, player, 1);
      break;
    }
    case 'resolve': {
      const top = state.stack[state.stack.length - 1];
      if (top && top.controller !== player) throw new IllegalAction('Puoi solo rispondere o passare.');
      if (top?.upkeep) {
        state.stack.pop();
        resolveUpkeep(state, player, top, !!action.pay);
        break;
      }
      if (top?.choice) {
        state.stack.pop();
        try {
          resolveChoice(state, player, top, action.pick ?? []);
        } catch (err) {
          // Scelta non valida: resta in pila.
          state.stack.push(top);
          throw err;
        }
        break;
      }
      if (top?.madness) {
        state.stack.pop();
        resolveMadness(state, player, top, !!action.pay);
        break;
      }
      IN_RES21 = true;
      try {
        resolveTop(state, player, action.targets, action.mode);
      } finally {
        IN_RES21 = false;
      }
      break;
    }
    case 'pass': {
      const top = state.stack[state.stack.length - 1];
      if (!top && state.combatWindow) {
        state.combatWindow.passed.push(player);
        break;
      }
      if (!top && state.stepWin?.open && state.waitingFor === player) {
        state.stepWin.passed.push(player);
        state.stepWin.open = false;
        break;
      }
      if (top && !state.priority && top.controller !== player) {
        // Un'abilità innescata fuori dal flusso normale: la priorità passa a chi la controlla.
        state.waitingFor = top.controller;
        return;
      }
      if (!top || !state.priority || top.controller === player) throw new IllegalAction('Non c\'è niente a cui rispondere.');
      state.priority.passed.push(player);
      break;
    }
    case 'goToCombat': {
      if (state.stack.length) throw new IllegalAction('Prima risolvi la pila.');
      emptyPools(state);
      if (state.active !== player || !(state.step === 'main1' || (state.step === 'main2' && extraCombats11(state) > 0))) throw new IllegalAction('Non sei nella prima fase principale.');
      if (state.step === 'main2') useExtraCombat11(state, player);
      if (skipCombat30(state, player)) { state.step = 'main2'; main2_21(state); break; }
      combatCount11(state);
      state.step = 'attack';
      fireTriggers(state, 'beginCombat', [...state.battlefield, ...emblemPerms(state)].filter((x) => x.controller === player));
      fireTriggers(state, 'anyCombat20', [...state.battlefield, ...emblemPerms(state)]);
      tick30(state, 'combat');
      note(state, { e: 'combat31', p: state.active });
      fireTriggers(state, 'oppCombat21', state.battlefield.filter((x) => x.controller !== player), undefined, player);
      if (possibleAttackers(state, player).length === 0) {
        state.step = 'main2';
    main2_21(state);
      }
      break;
    }
    case 'declareAttackers': {
      if (state.step !== 'attack') throw new IllegalAction('Non è il momento di attaccare.');
      declareAttackers(state, player, action.attacks);
      { const k = `atkO23:${player}`; const pv = st11(state)[k] as { t: number; d: number[] } | undefined; st11(state)[k] = { t: state.turn, d: [...(pv?.t === state.turn ? pv.d : []), ...state.attacks.map((a) => a.defender).filter((d): d is PlayerId => typeof d === 'number' && d !== player)] }; }
      break;
    }
    case 'declareBlockers': {
      if (state.step !== 'block' || state.combatWindow || state.stack.length) throw new IllegalAction('Non è il momento di bloccare.');
      declareBlockers(state, player, action.blocks);
      break;
    }
    case 'endTurn': {
      if (!(state.step === 'main1' || state.step === 'main2' || state.step === 'attack') || state.active !== player) {
        throw new IllegalAction('Non puoi finire il turno adesso.');
      }
      if (state.stack.length) throw new IllegalAction('Prima risolvi la pila.');
      if (state.step !== 'main2' && serveMain2_31(state)) { state.step = 'main2'; state.attacks = []; main2_21(state); if (state.stack.length) break; }
      if (primaDellaFine31(state, player)) break;
      emptyPools(state);
      state.step = 'end';
      if (state.monarch === player) {
        drawCards(state, player, 1);
        log(state, `${p.name} pesca una carta perché è il monarca.`, player);
      }
      impend22(state, player);
      if (p.x11?.leNow23 === state.turn) { delete p.x11.leNow23; loseGame11(state, player, 'fine del turno extra'); }
      fireTriggers(state, 'endStep', [...state.battlefield, ...emblemPerms(state)].filter((x) => x.controller === player));
      fireTriggers(state, 'eachEnd18', [...state.battlefield, ...emblemPerms(state)], undefined, player);
      fireTriggers(state, 'oppEnd18', [...state.battlefield, ...emblemPerms(state)].filter((x) => x.controller !== player), undefined, player);
      fireTriggers(state, 'enchCtlEnd21', state.battlefield.filter((x) => findPerm(state, x.attachedTo ?? -1)?.controller === player), undefined, player);
      fireTriggers(state, 'epEnd21', state.battlefield.filter((x) => x.enchantedPlayer === player), undefined, player);
      if (state.monarch === player) fireTriggers(state, 'monEnd21', [...state.battlefield], undefined, player);
      endStep11(state, player);
      returnAtEnd9(state);
      tick29(state, 'end');
      for (const d of (state.delayedEnd ?? []).filter((x) => x.player === player)) {
        const ls = state.battlefield.filter((x) => x.controller === player && isLand(x.obj) && x.tapped).slice(0, d.untapLands);
        for (const l of ls) l.tapped = false;
        if (ls.length) log(state, `${state.players[player].name} STAPpa ${ls.length} terre.`, player);
      }
      state.delayedEnd = (state.delayedEnd ?? []).filter((x) => x.player !== player);
      endLater17(state, player);
      tick30(state, 'end');
      endStepWave8(state, player);
      break;
    }
    case 'discard': {
      if (state.step !== 'discard') throw new IllegalAction('Non devi scartare.');
      const need = p.hand.length - maxHand20(state, player);
      if (action.cards.length !== need) throw new IllegalAction(`Devi scartare ${need} carte.`);
      const objs = action.cards.map((id) => p.hand.find((o) => o.id === id));
      if (objs.some((o) => !o)) throw new IllegalAction('Carta non in mano.');
      for (const obj of objs) discardObj(state, player, obj!);
      log(state, `${p.name} scarta ${action.cards.length} carte.`, player);
      nextTurn(state);
      break;
    }
  }
  GANCI32F.inizia?.(state); // Ondata 32: Shahrazad
  checkStateBased(state);
  settle(state);
  while (GANCI32F.finita?.(state)) { checkStateBased(state); settle(state); }
}

/** Mulligan: il primo è gratuito, poi una carta in fondo per ciascuno. */
export function mulliganBottom(p: PlayerState): number {
  return Math.max(0, p.mulligans - 1);
}

function emptyPools(state: GameState) {
  const keep = (state as { x11?: { keep20?: Record<number, number> } }).x11?.keep20;
  for (const p of state.players) if (keep?.[p.id] !== state.turn) p.manaPool = unspent30(state, p.id, p.manaPool, keptMana(state, p.id, p.manaPool));
}

/** La terra chiede di pagare punti vita per entrare stappata (es. shock land)? */
export function payLifeToEnterUntapped(obj: CardObject): number {
  const u = scriptFor(obj.card).entersTappedUnless;
  return u?.kind === 'payLife' ? u.n : 0;
}

/** La carta da rivelare scelta giocando la terra (undefined = decide il motore). */
let REV21: number | undefined;
/** Le carte in mano che si possono rivelare per far entrare stappata una terra come Furycalm Snarl. */
export function revealCandidates(state: GameState, player: PlayerId, obj: CardObject): CardObject[] {
  const u = scriptFor(obj.card).entersTappedUnless;
  if (u?.kind !== 'revealType') return [];
  return state.players[player].hand.filter((o) => o !== obj && u.types.some((t) => new RegExp(`\\b${t}\\b`).test(o.card.typeLine)));
}

function entersTapped(state: GameState, obj: CardObject, controller: PlayerId, payLife?: boolean): boolean {
  const s = scriptFor(obj.card);
  if (s.entersTapped) return true;
  const u = s.entersTappedUnless;
  if (!u) return false;
  const lands = state.battlefield.filter((x) => x.controller === controller && isLand(x.obj));
  switch (u.kind) {
    case 'never':
      return false;
    case 'otherLandsAtLeast':
      return lands.length < u.n;
    case 'otherLandsAtMost':
      return lands.length > u.n;
    case 'basicLandsAtLeast':
      return lands.filter((x) => /\bBasic\b/.test(typeLine(x.obj))).length < u.n;
    case 'controlLandType':
      return !lands.some((x) => u.types.some((t) => new RegExp(`\\b${t}\\b`).test(typeLine(x.obj))));
    case 'earlyTurns':
      return state.turn > state.players.length * 3;
    case 'landTypeCount':
      return lands.filter((x) => new RegExp(`\\b${u.type}\\b`).test(typeLine(x.obj))).length < u.n;
    case 'lowLife':
      return !state.players.some((q) => !q.lost && q.life <= u.n);
    case 'legendaryCreature':
      return !state.battlefield.some((x) => x.controller === controller && isCreature(x.obj) && /\bLegendary\b/.test(typeLine(x.obj)));
    case 'controlType14':
      return !state.battlefield.some((x) => x.controller === controller && isType(x.obj, u.type));
    case 'spec21':
      return !state.battlefield.some((x) => x.controller === controller && permSpec18(x, u.spec));
    case 'oppLands15':
      return !oppLands15(state, controller, u.n);
    case 'revealType': {
      // Chi gioca la terra a mano sceglie se e quale carta rivelare (REV21: id della carta, -1 = nessuna).
      const cands = revealCandidates(state, controller, obj);
      const card = REV21 === undefined ? cands[0] : cands.find((o) => o.id === REV21);
      if (card) log(state, `${state.players[controller].name} rivela ${card.card.name}: ${nm(state, obj)} entra stappata.`, controller);
      return !card;
    }
    case 'payLife': {
      const p = state.players[controller];
      if (payLife ?? p.life > 15) {
        p.life -= u.n; paga31(state, p.id, u.n);
        log(state, `${p.name} paga ${u.n} punti vita per far entrare ${nm(state, obj)} stappata.`, controller);
        return false;
      }
      log(state, `${nm(state, obj)} entra tappata.`, controller);
      return true;
    }
  }
}

export function enterBattlefield(state: GameState, obj: CardObject, controller: PlayerId, payLife?: boolean): Permanent {
  { const e31 = entra31(state, obj, controller, RES28); if (typeof e31 === 'number') controller = e31; else if (e31) return e31; }
  { const st30 = stopped30(state, obj, controller); if (st30) return st30; }
  st11(state).ent29 = { id: obj.id, r: RES28 };
  bag(obj).enterFrom29 = { t: state.turn, f: (st11(state).gs18 as number[][] | undefined)?.some((q) => q.includes(obj.id)) && obj.x11?.from21 !== 'gy' ? 'gy' : 'other' };
  // Ondata 31: dall'esilio (anche se ci è appena finita). E un Veicolo che rientra non è più equipaggiato.
  if (obj.x11!.enterFrom29.f === 'other' && ((st11(state).ex30 as { ex: number[][] } | undefined)?.ex.some((q) => q.includes(obj.id)) || log28(state).ev.filter((e) => e.o === obj.id && (e.e === 'leave' || e.e === 'enter')).at(-1)?.f === 'exile')) obj.x11!.enterFrom29.f = 'exile';
  if (obj.crewed) obj.crewed = undefined;
  controller = enterFor30(state, obj, controller);
  controller = tokFor31(state, obj, controller);
  essence31(state, obj, controller);
  const s = scriptFor(obj.card);
  const perm: Permanent = { obj, controller, tapped: entersTapped(state, obj, controller, payLife), enteredTurn: state.turn, damage: 0, deathtouched: false };
  if (obj.x11?.piu30) { const n31 = Number(obj.x11.piu30); delete obj.x11.piu30; perm.counters = n31; }
  if (obj.token) st11(state)[`tok23:${controller}`] = state.turn;
  if (!isType(obj, 'Land')) { const b = bag(state.players[controller]); const pv = b.nlE23 as { t: number; n: number } | undefined; b.nlE23 = { t: state.turn, n: pv?.t === state.turn ? pv.n + 1 : 1 }; }
  enter29(state, perm);
  if (isType(obj, 'Planeswalker')) perm.loyalty = parseInt(obj.card.faces?.[0]?.loyalty ?? obj.card.loyalty ?? '0', 10) || 0;
  const ewc = obj.token ? undefined : s.statics.entersWithCounters;
  if (ewc !== undefined) {
    const n = ewc === X_N ? obj.xPaid ?? 0 : ewc;
    if (n !== 0) perm.counters = (perm.counters ?? 0) + n;
  }
  if (!obj.token && s.echo) perm.echoDue = true;
  if (!obj.token && obj.kicked && s.statics.kickedCounters) perm.counters = (perm.counters ?? 0) + s.statics.kickedCounters;
  if (!obj.token && obj.kicked && s.statics.kickedKw21) perm.permKw = [...(perm.permKw ?? []), s.statics.kickedKw21];
  if (!obj.token && s.statics.ewc20) {
    const [per, c] = String(s.statics.ewc20).split('|c19:');
    const n = Number(per) * evalCount(state, controller, `c19:${c}`);
    if (n) perm.counters = (perm.counters ?? 0) + n;
  }
  entering29(state, perm);
  entering30(state, perm, (n) => { perm.counters = (perm.counters ?? 0) + n; });
  grant30(perm);
  entering312(state, perm);
  entered29(perm, (n) => { perm.counters = (perm.counters ?? 0) + n; }, () => addTemp(perm, 0, 0, ['haste']));
  if (!obj.token && bag(obj).esc20) {
    delete bag(obj).esc20;
    if (s.x11?.escCtr20) perm.counters = (perm.counters ?? 0) + Number(s.x11.escCtr20);
  }
  if (!obj.token && s.statics.vanishing) perm.time = s.statics.vanishing;
  if (!obj.token && s.statics.fading) perm.fade = s.statics.fading;
  // I segnalini olio stanno con gli altri segnalini con nome (costi e conteggi leggono da lì).
  if (!obj.token && s.statics.oil) perm.named = { ...(perm.named ?? {}), oil: (perm.named?.oil ?? 0) + s.statics.oil };
  for (const c of obj.token ? [] : s.entCtr21 ?? []) {
    if (c.hand && bag(obj).from21 !== 'hand') continue;
    if (c.k === 'stun') { perm.stun = (perm.stun ?? 0) + c.n; continue; }
    perm.named = { ...(perm.named ?? {}), [c.k]: (perm.named?.[c.k] ?? 0) + c.n };
    if (['flying', 'first strike', 'double strike', 'deathtouch', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'trample', 'vigilance', 'haste'].includes(c.k)) perm.permKw = [...(perm.permKw ?? []), c.k as Keyword];
  }
  if (!obj.token && (s.statics.fabricate || s.statics.modular)) perm.counters = (perm.counters ?? 0) + (s.statics.fabricate ?? 0) + (s.statics.modular ?? 0);
  if (!obj.token && s.statics.sunburst && obj.colorsSpent) perm.counters = (perm.counters ?? 0) + obj.colorsSpent;
  if (!obj.token && s.x11?.sunCharge18 && obj.colorsSpent) obj.charge = (obj.charge ?? 0) + obj.colorsSpent;
  if (!obj.token && s.x11?.ewc18) for (const part of String(s.x11.ewc18).split(';').filter(Boolean)) {
    const [n, g] = part.split('|');
    if (gate9Open(state, controller, g, { obj, controller })) perm.counters = (perm.counters ?? 0) + Number(n);
  }
  if (!obj.token && s.x11?.raid18 && st11(state)[`raid18:${controller}`] === state.turn) perm.counters = (perm.counters ?? 0) + Number(s.x11.raid18);
  if (ENT23) {
    const c = ENT23;
    if (c.k === '+1/+1') perm.counters = (perm.counters ?? 0) + c.n;
    else if (c.k === '-1/-1') perm.counters = (perm.counters ?? 0) - c.n;
    else if (c.k === 'stun') perm.stun = (perm.stun ?? 0) + c.n;
    else {
      perm.named = { ...(perm.named ?? {}), [c.k]: (perm.named?.[c.k] ?? 0) + c.n };
      if (['flying', 'first strike', 'double strike', 'deathtouch', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'trample', 'vigilance', 'haste'].includes(c.k)) perm.permKw = [...(perm.permKw ?? []), c.k as Keyword];
    }
  }
  obj.colorsSpent = undefined;
  for (const mm of w9Perms(state, controller, (f) => f.extraCtr23)) { const [sp, ot, ...cn] = String(W9OF(mm)!.extraCtr23).split('|'); if (castSpec16(obj, sp) && !(ot === '1' && mm.obj === obj)) perm.counters = (perm.counters ?? 0) + (cn.length ? evalCount(state, controller, cn.join('|')) : 1); }
  if (isCreature(obj)) for (const mm of w9Perms(state, controller, (f) => f.mimic)) if (mm.chosenType && hasSubtype(obj, mm.chosenType)) perm.counters = (perm.counters ?? 0) + 1;
  if ((perm.counters ?? 0) > 0) {
    const k = perm.counters!;
    perm.counters = 0;
    addPlusCounters(state, perm, k);
  }
  if (!perm.tapped && w9Perms(state, undefined, (f) => !!f.allEnterT22).some((w) => w !== perm && castSpec16(obj, W9OF(w)!.allEnterT22!))) perm.tapped = true;
  if (!perm.tapped && w9Perms(state, undefined, (f) => f.oppEnterTapped).some((w) => w.controller !== controller && (W9OF(w)!.oppEnterTapped!.startsWith('spec20:') ? castSpec16(obj, W9OF(w)!.oppEnterTapped!.slice(7)) : isCreature(obj) || (W9OF(w)!.oppEnterTapped === 'artifactsCreatures' && isType(obj, 'Artifact'))))) perm.tapped = true;
  enterTap29(state, perm);
  if (perm.tapped && isLand(obj) && w9Perms(state, controller, (f) => f.landsUntapped).length) perm.tapped = false;
  if (obj.blitzed) {
    addTemp(perm, 0, 0, ['haste']);
    perm.blitzed = true;
    obj.blitzed = undefined;
  }
  if (obj.warped) {
    perm.warped = true;
    obj.warped = undefined;
  }
  if (obj.dashed || obj.suspendHaste) {
    addTemp(perm, 0, 0, ['haste']);
    if (obj.dashed) perm.dashed = true;
    obj.dashed = undefined;
    obj.suspendHaste = undefined;
  }
  if (!obj.token && s.engines && !state.players[controller].speed) state.players[controller].speed = 1;
  if (!obj.token && s.statics.bloodthirst && (state.damagedThisTurn ?? []).some((pid) => pid !== controller)) {
    addPlusCounters(state, perm, s.statics.bloodthirst);
    log(state, `${obj.card.name} ha sete di sangue: entra con ${s.statics.bloodthirst} segnalini +1/+1.`, controller);
  }
  state.battlefield.push(perm);
  // Evolvere: le tue creature con evolvere crescono se ne entra una più grande.
  if (isCreature(obj)) {
    for (const ev of state.battlefield) {
      if (ev === perm || ev.controller !== controller || !hasKw(ev.obj, 'evolve') || !isCreature(ev.obj)) continue;
      if (power(perm) > power(ev) || toughness(perm) > toughness(ev)) {
        addPlusCounters(state, ev, 1);
        log(state, `${nm(state, ev.obj)} evolve (+1/+1).`, controller);
        fireTriggers(state, 'evolves21', [ev]);
      }
    }
  }
  const human = state.players[controller].isHuman;
  choose30(state, perm);
  enter31(state, perm);
  misc30(state, perm);
  entered312(state, perm);
  entered30(state, perm);
  reveal30(state, perm);
  if (!obj.token && s.chooseType) {
    if (human) askChoice(state, controller, obj, { kind: 'type', perm: obj.id }, `${obj.card.name}: scegli un tipo di creatura.`);
    else {
      perm.chosenType = favoriteType(state, controller);
      log(state, `${state.players[controller].name} sceglie il tipo ${perm.chosenType} per ${obj.card.name}.`, controller);
    }
  }
  if (obj.isCommander && isCreature(obj)) nobleH23(state, perm);
  if (!obj.token && s.siege23) askOpt10(state, controller, obj, { why: 'siege23', options: s.siege23, min: 1, max: 1, ai: [state.nextId % 2] }, `${obj.card.name}: scegli ${s.siege23.join(' o ')}.`);
  if (!obj.token && s.chooseName21 !== undefined) {
    const names = names21(state, controller, s.chooseName21, !!s.noAct21);
    if (names.length) askOpt10(state, controller, obj, { why: 'name21', options: names, min: 1, max: 1, ai: [0] }, 'scegli un nome di carta.');
  }
  if (!obj.token && s.chooseColor) {
    const no27 = scriptFor(obj.card).x11?.noCol27 as Color | undefined;
    if (human && no27) askOpt10(state, controller, obj, { why: 'color27', options: ANY11.filter((c) => c !== no27), min: 1, max: 1, ai: [0] }, 'scegli un colore.');
    else if (human) askChoice(state, controller, obj, { kind: 'color', perm: obj.id }, `${obj.card.name}: scegli un colore.`);
    else {
      perm.chosenColor = favoriteColor(state, controller);
      if (perm.chosenColor === no27) perm.chosenColor = (state.players[controller].commandZone.flatMap((o) => o.card.colorIdentity).find((c) => c !== no27) ?? ANY11.find((c) => c !== no27)) as Color;
      log(state, `${state.players[controller].name} sceglie il colore ${perm.chosenColor} per ${obj.card.name}.`, controller);
    }
  }
  if (isType(obj, 'Battle')) {
    perm.defense = parseInt(obj.card.faces?.[0]?.defense ?? '0', 10) || 0;
    // Assedio: lo protegge l'avversario con l'esercito più debole (così è più facile sconfiggerlo).
    const opp = opponents(state, controller).sort((a, b) => creaturesOf(state, a.id).reduce((n, c) => n + power(c), 0) - creaturesOf(state, b.id).reduce((n, c) => n + power(c), 0))[0];
    if (state.players[controller].isHuman && opponents(state, controller).length > 1) {
      askChoice(state, controller, obj, { kind: 'protector', perm: obj.id, options: opponents(state, controller).map((o) => o.id) }, `${obj.card.name}: scegli l'avversario che la protegge.`);
    } else {
      perm.protector = opp?.id;
      if (opp) log(state, `${obj.card.name} entra con ${perm.defense} difesa, protetta da ${opp.name}.`, controller);
    }
  }
  if (!obj.token && (s.daybound || scriptFor(obj.front ?? obj.card).daybound || s.x11?.dayEnter14)) {
    if (!state.dayNight) state.dayNight = 'day';
    if (state.dayNight === 'night' && !obj.front) flipObj(obj);
  }
  if (!obj.token && (s.livingWeapon || entKw30(state, perm, 'living weapon'))) {
    const [germ] = makeToken(state, controller, 'Germe', 0, 0, ['B'], []);
    if (germ) perm.attachedTo = germ.obj.id;
    refreshAttachments(state);
  }
  if (!obj.token && s.jobSelect) {
    const [hero] = makeToken(state, controller, 'Eroe', 1, 1, [], []);
    if (hero) perm.attachedTo = hero.obj.id;
    refreshAttachments(state);
    log(state, `${obj.card.name} crea un Eroe 1/1 e gli si attacca.`, controller);
  }
  if (!obj.token && (s.unleash || entKw30(state, perm, 'unleash'))) {
    if (human) askChoice(state, controller, obj, { kind: 'yesno', perm: obj.id, why: 'unleash' }, `${obj.card.name}: scatenare? (entra con un segnalino +1/+1 ma non può bloccare)`);
    else {
      addPlusCounters(state, perm, 1);
      log(state, `${obj.card.name} entra scatenata con un segnalino +1/+1.`, controller);
    }
  }
  if (!obj.token) enterWave8(state, perm, human);
  if (!obj.token && s.exploit && isCreature(obj)) {
    const mine = creaturesOf(state, controller);
    if (human) askChoice(state, controller, obj, { kind: 'sacrifice', perm: obj.id, ids: mine.map((c) => c.obj.id), why: 'exploit' }, `${obj.card.name}: sfruttare? Scegli una creatura da sacrificare, o nessuna.`);
    else if (s.triggers.some((t) => t.event === 'exploits')) {
      const victim = mine.filter((c) => c.obj.token && c !== perm).sort((a, b) => power(a) - power(b))[0];
      if (victim) exploitWith(state, controller, obj.id, victim);
    }
  }
  // Ondata 21: "Creatures entering don't cause abilities to trigger".
  const torp21 = isCreature(obj) && state.battlefield.some((x) => !x.obj.faceDown && !!scriptFor(x.obj.card).torpor21);
  if (obj.evoked && torp21) obj.evoked = undefined;
  if (obj.evoked) {
    obj.evoked = undefined;
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: obj, controller, effects: [{ kind: 'sacrificeSelf' }], text: 'Evocare: sacrifica questa creatura.' });
  }
  enter11(state, perm, human);
  if (state.battlefield.some((x) => F15(x.obj)?.anthG19 || F15(x.obj)?.st29)) refreshAttachments(state);
  if (!torp21) fireTriggers(state, 'etb', [perm]);
  if (!obj.token && scriptFor(obj.card).sagaFinal && !perm.x11?.readAhead14) addLore(state, perm);
  if (isLand(obj)) fireWatchers(state, 'landfall', perm);
  if (isLand(obj)) for (const g of state.players[controller].graveyard.filter((o) => X11OF(o)?.bloodghast)) pushStack(state, { id: state.nextId++, kind: 'trigger', source: g, controller, effects: [{ kind: 'c9', id: 'may', inner: [C11('ghostform11', g.id)] } as Effect], text: `${g.card.name}: puoi riportarlo sul campo dal cimitero.` });
  if (isCreature(obj) && !torp21) fireWatchers(state, 'creatureEtb', perm);
  if (!torp21) fireWatchers(state, 'permEtb', perm);
  if (obj.token || obj.isToken) fireWatchers(state, 'tokCreate23', perm);
  return perm;
}

/** Ondata 24: il ciclo di una carta in mano, anche quello dato da un permanente ("Each land card in your hand has cycling {R}"). */
export function cyclingOf(state: GameState, player: PlayerId, o: CardObject): CardScript['cycling'] {
  const own = scriptFor(o.card).cycling;
  if (own) return own;
  for (const x of state.battlefield) {
    if (x.controller !== player || x.obj.faceDown) continue;
    const g = scriptFor(x.obj.card).x11?.grantCyc24 as string | undefined;
    if (!g) continue;
    const [sp, mana] = g.split('|');
    if (castSpec16(o, sp)) return { mana, landcycling: false };
  }
  return undefined;
}

/** Carte in mano che si possono ciclare adesso. */
export function cyclableCards(state: GameState, player: PlayerId): CardObject[] {
  if (noCycle31(state)) return [];
  if (state.waitingFor !== player || state.step === 'mulligan' || state.step === 'gameOver') return [];
  return state.players[player].hand.filter((o) => {
    const c = cyclingOf(state, player, o);
    return !!c && extraOk29(state, player, o, 'cyc29') && !!planPayment(state, player, cycleCost29(state, player, c.mana));
  });
}

function castSpell(state: GameState, player: PlayerId, obj: CardObject, targets: TargetRef[], mode?: number, ch: CastChoices = {}) {
  ch = ways312(state, obj, ch);
  const p = state.players[player];
  COST13 = { discard: [...(ch.discard13 ?? [])], delve: ch.delve13, sacrifice: ch.sacrifice };
  TARGETS15 = targets;
  const ac11 = addCostOptions11(obj);
  if (ac11) {
    if (ch.addCost11 === undefined) ch = { ...ch, addCost11: addCostDefault11(state, player, obj) };
    if (!addCostUsable11(state, player, obj, ac11[ch.addCost11!] ?? '')) throw new IllegalAction('Non puoi pagare questo costo aggiuntivo.');
  }
  const s0 = scriptFor(obj.card);
  let x = s0.xCount || s0.xLife || s0.xDisc23 ? Math.max(0, Math.floor(ch.x ?? 0)) : 0;
  if (s0.xDisc23 && x > p.hand.filter((o) => o.id !== obj.id).length) throw new IllegalAction('Non hai abbastanza carte da scartare.');
  { const no30 = lampo30No(state, obj, targets, x, isSorcerySpeed(state, player)); if (no30) throw new IllegalAction(no30); }
  { const no312 = castNo312(state, player, obj, ch, isSorcerySpeed(state, player)); if (no312) throw new IllegalAction(no312); }
  if (s0.xLife && x >= p.life) throw new IllegalAction('Non puoi pagare così tanti punti vita.');
  const alt10 = !!ch.alt10 && !!s0.alt10;
  if (alt10) alt10Check(state, player, obj, ch);
  obj.overloaded = (alt10 && s0.alt10!.kind === 'overload') || undefined;
  let kicked = (!!ch.kicked && !!s0.kicker && !s0.x11?.multikicker) || (!!s0.x11?.multikicker && (ch.kicks11 ?? 0) > 0);
  if (kicked && s0.x11?.teamwork15 && creaturesOf(state, player).filter((c) => !c.tapped).reduce((n, c) => n + Math.max(0, power(c)), 0) < Number(s0.x11.teamwork15)) {
    if (p.isHuman) throw new IllegalAction(`Teamwork ${s0.x11.teamwork15}: non hai abbastanza creature STAPpate.`);
    kicked = false;
  }
  const buyback = !!ch.buyback && !!s0.buyback;
  const flashback = isFlashbackCast(state, obj);
  const evoke = !!ch.evoke && !!s0.evoke && p.hand.includes(obj);
  const dash = !!ch.dash && !!s0.dash && p.hand.includes(obj);
  const plotCast = isPlotCast(state, obj);
  const alt = altCast(state, obj);
  const retrace = alt === 'retrace';
  const entwine = !!ch.entwine && !!s0.entwine && !!s0.modes;
  const fromHand = p.hand.includes(obj);
  const fromGy20 = p.graveyard.includes(obj);
  const fromEx21 = state.players.some((q) => q.exile.includes(obj));
  const bestow = !!ch.bestow && !!s0.bestow;
  const warp = !!ch.warp && !!s0.warp && (fromHand || gyWay312(state, obj) === 'warp');
  if (warp) st11(state).warp18 = state.turn;
  const blitz = !!ch.blitz && !!s0.blitz && (fromHand || gyWay312(state, obj) === 'blitz');
  const offspring = !!ch.offspring && !!s0.offspring;
  const warpCast = p.exile.includes(obj) && (state.warped ?? []).some((w) => w.obj === obj.id);
  const prepCast = obj.prepCopyOf !== undefined && p.exile.includes(obj);
  const impulse10Cast = !fromHand && impulseCards10(state, player).includes(obj);
  const top10Cast = !fromHand && p.library[0] === obj ? topRule10(state, player, obj) : undefined;
  const plan = planCast(state, player, obj, { x: s0.xLife ? 0 : x, kicked, buyback, evoke, dash, entwine, bestow, warp, blitz, offspring, alt10, addCost11: ch.addCost11, kicks11: ch.kicks11, ...(mode !== undefined && { mode }) });
  const extras28 = spellExtras28(obj, { kicked, buyback, entwine, warp, blitz, bestow, kicks11: ch.kicks11 } as never, flashback, state);
  if (!plan) {
    obj.overloaded = undefined;
    throw new IllegalAction('Mana insufficiente.');
  }
  // Vittima e Patteggiare: il permanente da sacrificare deve essere valido.
  const casualtyVictim = ch.casualty !== undefined && s0.casualty ? creaturesOf(state, player).find((c) => c.obj.id === ch.casualty && power(c) >= s0.casualty!) : undefined;
  if (ch.casualty !== undefined && !casualtyVictim) throw new IllegalAction(`Vittima: scegli una tua creatura con forza ${s0.casualty} o più.`);
  const bargainVictim = ch.bargain !== undefined && s0.bargain ? bargainCandidates(state, player, obj).find((c) => c.obj.id === ch.bargain) : undefined;
  if (ch.bargain !== undefined && !bargainVictim) throw new IllegalAction('Patteggiare: scegli un tuo artefatto, incantesimo o pedina.');
  const sunColors = s0.statics.sunburst ? colorsInPlan(state, player, plan) : 0;
  lifeCast30(state, player, obj);
  // Ondata 30: "if its surge cost was paid".
  bag(obj).alt30 = alt10 ? s0.alt10?.cond ?? 'alt' : undefined;
  bag(obj).sc23 = spentColors23(state, player, plan, costOf(state, obj, { x: s0.xLife ? 0 : x, kicked, buyback, evoke, dash, entwine, bestow, warp, blitz, offspring, alt10, addCost11: ch.addCost11, kicks11: ch.kicks11, ...(mode !== undefined && { mode }) }));
  bag(obj).spent21 = costValue(costOf(state, obj, { x: s0.xLife ? 0 : x, kicked, buyback, evoke, dash, entwine, bestow, warp, blitz, offspring, alt10, addCost11: ch.addCost11, kicks11: ch.kicks11, ...(mode !== undefined && { mode }) }));
  obj.bestowed = bestow || undefined;
  let escapeExile: CardObject[] = [];
  if (alt === 'escape') {
    const esc = escapeOf11(state, obj)!;
    const others = p.graveyard.filter((o) => o !== obj);
    escapeExile = ch.exile ? ch.exile.map((id) => others.find((o) => o.id === id)!).filter(Boolean) : [...others].sort((a, b) => Number(!isLand(a)) - Number(!isLand(b)) || a.card.cmc - b.card.cmc).slice(0, esc.n);
    if (escapeExile.length !== esc.n || new Set(escapeExile).size !== escapeExile.length) throw new IllegalAction(`Scegli ${esc.n} altre carte del cimitero da esiliare.`);
  }
  // Disturbare: si lancia la faccia posteriore.
  if (alt === 'disturb' && !flipObj(obj)) throw new IllegalAction('Questa carta non ha un retro da lanciare.');
  // Bersagli: uno per effetto mirato, e devono essere legali.
  if (!state.players[player].manaPool.length) delete bag(state.players[player]).tr29;
  const nModes = modeCount(obj);
  const needs = targetedEffects(obj, mode, kicked, entwine);
  const isSpell = isType(obj, 'Instant') || isType(obj, 'Sorcery');
  const withTargets = isSpell || needs.length > 0;
  try {
    if (nModes && !entwine && (mode === undefined || mode < 0 || mode >= nModes)) throw new IllegalAction('Scegli un modo.');
    if (s0.modesBoth21 && mode !== undefined && (s0.modeChoices?.[mode]?.length ?? 0) > 1 && !bothOk21(state, player, obj, kicked)) throw new IllegalAction('Puoi scegliere entrambi i modi solo se la condizione è soddisfatta.');
    if (s0.modesBothIfCommander && mode !== undefined && (s0.modeChoices?.[mode]?.length ?? 0) > 1 && !state.battlefield.some((x) => x.controller === player && x.obj.isCommander)) throw new IllegalAction('Puoi scegliere entrambi i modi solo se controlli un comandante.');
  if (withTargets && targets.length !== needs.length) throw new IllegalAction('Scegli i bersagli.');
  if (s0.xCount) obj.xPaid = x;
  needs.forEach((e, i) => {
    const t = targets[i];
    if (t && !withTaken29(targets.slice(0, i), () => legalTargets(state, player, e, obj)).some((x) => sameTarget(x, t))) throw new IllegalAction('Bersaglio non valido.');
  });
  } catch (err) {
    if (alt === 'disturb') resetFace(obj);
    obj.bestowed = undefined;
    obj.overloaded = undefined;
    throw err;
  }
  if (tgF30(obj) && !targetFlashOk30(state, obj, targets) && !isSorcerySpeed(state, player) && !isInstantSpeed(obj)) throw new IllegalAction('Fuori dal tuo turno il bersaglio deve essere quello indicato dalla carta.');
  const bf312 = [...state.battlefield];
  if (alt10) alt10Pay(state, player, obj, ch);
  if (alt10) alted312(state, obj, bf312);
  if (alt10) { altPaga30(state, player, obj); if (s0.x11?.shoal30) x = Number(bag(obj).shoal30 ?? 0); }
  if (alt10 && s0.x11?.mtmte30) flipObj(obj);
  if (alt === 'flashback' && s0.fbLife20) {
    p.life -= s0.fbLife20;
    log(state, `${p.name} paga ${s0.fbLife20} punti vita (flashback).`, player);
  }
  if (s0.xLife && x) {
    p.life -= x; paga31(state, p.id, x);
    log(state, `${p.name} paga ${x} punti vita per ${nm(state, obj)}.`, player);
  }
  const next10 = (state.uncounterNext10 ?? []).findIndex((u) => u.player === player && u.turn === state.turn && (!u.sp30 || castSpec16(obj, u.sp30)));
  if (next10 >= 0) state.uncounterNext10!.splice(next10, 1);
  const paid29 = paidWith29(state, player, plan);
  bag(obj).pay31 = { cols: colorsInPlan(state, player, plan), ...paidT31(state, player, plan) };
  const uncounter10 = next10 >= 0 || riderUncounter29(state, player, obj, paid29) || plan.tap.some((t) => manaAbilitiesOf(state, t).some((a) => a.spendUncounter && spendOk10(state, obj, a.spendOnly!, t)));
  if (escapeExile.length) {
    for (const o of escapeExile) {
      p.graveyard.splice(p.graveyard.indexOf(o), 1);
      p.exile.push(o);
    }
    bag(obj).escL312 = escapeExile.map((o) => o.id) as never;
    log(state, `${p.name} esilia ${escapeExile.length} carte dal cimitero (Fuga).`, player);
  }
  if (s0.delve) {
    // Scavare: esilia dal cimitero le carte che servono (prima le terre, poi le meno care).
    const n = delveAmount(state, obj, costOf(state, obj, { x, kicked }, true).generic);
    const chosen13 = (COST13?.delve ?? []).map((id) => p.graveyard.find((o) => o.id === id && o !== obj)).filter((o): o is CardObject => !!o);
    const gy = chosen13.length === n && new Set(chosen13).size === n ? chosen13 : p.graveyard.filter((o) => o !== obj).sort((a, b) => Number(!isLand(a)) - Number(!isLand(b)) || a.card.cmc - b.card.cmc).slice(0, n);
    for (const o of gy) {
      p.graveyard.splice(p.graveyard.indexOf(o), 1);
      p.exile.push(o);
    }
    if (gy.length) log(state, `${p.name} esilia ${gy.length} carte dal cimitero (Scavare).`, player);
    bag(obj).delvIds30 = gy.map((o) => o.id);
    bag(obj).delv30 = gy.filter((o) => isType(o, 'Instant') || isType(o, 'Sorcery')).length;
  }
  if (s0.sacrificeCreature) {
    // Costo aggiuntivo: la creatura scelta, altrimenti quella che vale meno.
    const cands = additionalSacrifice(state, player, obj);
    const victim = ch.sacrifice !== undefined ? cands.find((c) => c.obj.id === ch.sacrifice) : cheapest(state, cands);
    if (!victim) throw new IllegalAction('Scegli una tua creatura da sacrificare.');
    log(state, `${p.name} sacrifica ${nm(state, victim.obj)} per lanciare ${nm(state, obj)}.`, player);
    // Forza/costituzione com'erano sul campo (con i potenziamenti), ricordate sulla magia fino alla risoluzione (Life's Legacy).
    noteSac24(victim);
    bag(obj).sac21 = JSON.stringify(LAST_SAC17);
    sacrifice(state, victim);
  }
  for (const v of [casualtyVictim, bargainVictim]) {
    if (!v) continue;
    if (v === bargainVictim && s0.bargainKind21) {
      log(state, `${p.name} ${state.battlefield.includes(v) ? 'sceglie' : 'rivela'} ${nm(state, v.obj)}.`, player);
      continue;
    }
    log(state, `${p.name} sacrifica ${nm(state, v.obj)} (${v === casualtyVictim ? 'vittima' : 'patteggiare'}).`, player);
    sacrifice(state, v);
  }
  // Ondata 24: le creature che hanno "convocato" la magia (Lethal Scheme).
  if (scriptFor(obj.card).convoke) bag(obj).conv24 = plan.tap.filter((x) => isCreature(x.obj) && !scriptFor(x.obj.card).manaAbilities.length).map((x) => x.obj.id).join(',');
  if (state.w9?.flash?.some((f) => f.una30)) state.w9.flash = state.w9.flash.filter((f) => !(f.una30 && f.player === player && (!f.sp22 || castSpec16(obj, f.sp22))));
  if (isCreature(obj) && st11(state)[`piu30:${player}`] === state.turn) { delete st11(state)[`piu30:${player}`]; bag(obj).piu30 = 1; }
  scelte30Paga(state, player, obj, ch.kicks11 ?? 0);
  castNote29(state, player, obj);
  hideRestrictedC26(state, player, obj, () => pay(state, player, plan));
  { const r = p.x11?.rC26 as { t: number; n: number } | undefined; if (r) r.n = Math.min(r.n, p.manaPool.filter((c) => c === 'C').length); }
  const fromCommand = p.commandZone.includes(obj);
  if (fromCommand) {
    p.commandZone.splice(p.commandZone.indexOf(obj), 1);
    p.commanderCasts[obj.id] = (p.commanderCasts[obj.id] ?? 0) + 1;
  } else if (alt === 'foretold') {
    p.exile.splice(p.exile.indexOf(obj), 1);
    state.foretold = (state.foretold ?? []).filter((x) => x.obj !== obj.id);
  } else if (flashback || retrace || alt === 'escape' || alt === 'disturb' || alt === 'grave11') {
    p.graveyard.splice(p.graveyard.indexOf(obj), 1);
  } else if (plotCast) {
    p.exile.splice(p.exile.indexOf(obj), 1);
    state.plotted = (state.plotted ?? []).filter((x) => x.obj !== obj.id);
  } else if (warpCast) {
    p.exile.splice(p.exile.indexOf(obj), 1);
    state.warped = (state.warped ?? []).filter((x) => x.obj !== obj.id);
  } else if (impulse10Cast || top10Cast) {
    const zone = top10Cast ? p.library : state.players[obj.owner].exile;
    zone.splice(zone.indexOf(obj), 1);
    state.impulse10 = (state.impulse10 ?? []).filter((x) => x.obj !== obj.id);
    if (top10Cast && scriptFor(top10Cast.card).statics.w9?.castFromTop === 'citadel') {
      loseLife(state, p.id, obj.card.cmc);
      log(state, `${p.name} paga ${obj.card.cmc} punti vita (${top10Cast.card.name}).`, player);
    }
  } else if (obj.x11?.adventure15 && p.exile.includes(obj)) {
    p.exile.splice(p.exile.indexOf(obj), 1);
    delete obj.x11.adventure15;
  } else if (obj.x11?.faceOrig15 && p.graveyard.includes(obj)) {
    p.graveyard.splice(p.graveyard.indexOf(obj), 1);
    bag(obj).aftermathCast15 = true;
  } else if (prepCast) {
    p.exile.splice(p.exile.indexOf(obj), 1);
    const host = findPerm(state, obj.prepCopyOf!);
    if (host) host.prepared = undefined;
  } else {
    p.hand.splice(p.hand.indexOf(obj), 1);
  }
  if (alt === 'grave11' && gy30(state, obj)) bag(obj).exSelf20 = state.turn;
  if (alt === 'grave11' && X11OF(obj)?.beam15) bag(obj).beamCast15 = true;
  { const g25 = alt === 'grave11' ? gyOnce25(state, obj) : undefined; if (g25) { st11(state)[`go25:${g25.obj.id}`] = state.turn; if (statics(g25).w9?.gyOnce25?.endsWith('|fin')) bag(obj).fin25 = true; if (statics(g25).w9?.gyOnce25?.endsWith('|tap')) bag(obj).tap26 = true; } }
  if ((alt === 'grave11' && X11OF(obj)?.mutateGrave15) || (alt10 && s0.alt10?.cond === 'mutate15')) bag(obj).mutateCast15 = true;
  if (alt === 'grave11' && X11OF(obj)?.jumpstart) {
    const worst = costDiscard13(state, player);
    if (worst) discardObj(state, player, worst);
  }
  if (retrace) {
    const land = costDiscard13(state, player, isLand);
    if (land) discardObj(state, player, land);
  }
  for (let i = 0; i < (s0.discardCost ?? 0); i++) {
    const worst = costDiscard13(state, player);
    if (worst) discardObj(state, player, worst);
  }
  if (s0.xDisc23 && x > 0) {
    if (s0.xDisc23 === 2) {
      const r = rng(state);
      for (let i = 0; i < x && p.hand.length; i++) discardObj(state, player, p.hand[r.int(p.hand.length)]);
      saveRng(state, r);
    } else for (let i = 0; i < x; i++) { const w = costDiscard13(state, player); if (w) discardObj(state, player, w); }
  }
  obj.dashed = dash || undefined;
  obj.warped = warp || undefined;
  obj.blitzed = blitz || undefined;
  obj.offspringPaid = offspring || undefined;
  obj.colorsSpent = sunColors || undefined;
  obj.kicked = kicked || !!bargainVictim || (s0.bargainKind21 === 'reveal' && /\bcontrolled an? /.test(obj.card.oracleText ?? '') && state.battlefield.some((x) => x.controller === player && permSpec18(x, s0.bargainSpec21 ?? '')));
  obj.xPaid = x;
  obj.evoked = evoke || (alt10 && !!s0.x11?.evo27) || undefined;
  bag(obj).esc27 = alt === 'escape' || undefined;
  obj.disturbed = alt === 'disturb' || undefined;
  if (alt === 'escape') bag(obj).esc20 = true;
  cast11(state, player, obj, ch, plan, fromHand, flashback);
  bag(obj).fromGy20 = fromGy20 || undefined;
  if (alt === 'foretold') bag(obj).fore30 = true; else if (obj.x11?.fore30) delete obj.x11.fore30;
  bag(obj).from21 = fromHand ? 'hand' : fromEx21 ? 'exile' : fromGy20 ? 'gy' : 'other';
  if (fromGy20 && w9Perms(state, player, (f) => !!f.gyDieEx26).some((w) => castSpec16(obj, W9OF(w)!.gyDieEx26!))) bag(obj).gyEx26 = true;
  const rebound = !!s0.rebound && !flashback && !fromCommand;
  const extras = [bestow && 'con conferire', warp && 'con curvatura', blitz && 'con lampo di guerra', offspring && 'pagando la prole', bargainVictim && 'patteggiata', prepCast && 'preparata', fromCommand && 'dalla zona di comando', flashback && 'con flashback', alt === 'escape' && 'con fuga', alt === 'disturb' && 'con disturbare', alt === 'foretold' && 'predetta', entwine && 'intrecciata', kicked && 'con kicker', evoke && 'con evocare', s0.xCount && `con X = ${x}`].filter(Boolean);
  log(state, `${p.name} lancia ${nm(state, obj)}${extras.length ? ` ${extras.join(', ')}` : ''}.`, player);
  const face = obj.card.faces?.[0];
  pushStack(state, {
    id: state.nextId++,
    kind: 'spell',
    source: obj,
    controller: player,
    effects: spellEffectsOf(obj, mode, kicked || !!bargainVictim, entwine),
    ...(withTargets && { targets }),
    text: face ? face.oracleText : obj.card.oracleText,
    ...(x && { x }),
    ...((flashback || obj.x11?.exG29) && { flashback: true }),
    ...(buyback && { buyback: true }),
    ...(rebound && { rebound: true }),
    ...(uncounter10 && { uncounterable10: true }),
  });
  targetedTriggers(state, targets, player, true);
  cast14(state, player, obj, ch, plan);
  cast15(state, player, obj, ch);
  riders29(state, player, obj, paid29);
  nextCopy21(state, player, obj);
  { const s23 = st11(state); const l23 = (s23.nd23 as { p: PlayerId; turn: number; spec: string; n: number }[] | undefined) ?? []; if (l23.length) s23.nd23 = l23.filter((d) => d.turn === state.turn && ((d as { all?: boolean }).all || !(d.p === player && (!d.spec || castSpec16(obj, d.spec))))); }
  addCost19(state, player, obj);
  // Tempesta: una copia per ogni magia lanciata prima in questo turno.
  if (s0.storm && !isSpell) {
    const it30 = state.stack.find((i) => i.kind === 'spell' && i.source === obj);
    const k30 = Object.values(state.castsThisTurn ?? {}).reduce((a, b) => a + b, 0);
    if (it30) for (let i = 0; i < k30; i++) copyStackItem(state, player, it30);
  } else if (s0.storm) {
    const before = Object.values(state.castsThisTurn ?? {}).reduce((a, b) => a + b, 0);
    const modal = s0.modes && s0.modeChoices ? { modes: s0.modes, choices: s0.modeChoices } : undefined;
    for (let i = 0; i < before; i++) {
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: obj, controller: player, effects: modal ? [] : withX(s0.spellEffects, x), text: `Copia di ${obj.card.name} (tempesta)`, copy: true, castFree: true, ...(modal && { modal }) });
    }
    if (before) log(state, `Tempesta: ${before} ${before === 1 ? 'copia' : 'copie'} di ${obj.card.name}.`, player);
  }
  castCopies29(state, player, obj, (n, why) => {
    const modal = s0.modes && s0.modeChoices ? { modes: s0.modes, choices: s0.modeChoices } : undefined;
    for (let i = 0; i < n; i++) pushStack(state, { id: state.nextId++, kind: 'trigger', source: obj, controller: player, effects: modal ? [] : withX(spellEffectsOf(obj, mode, kicked, entwine), x), text: `Copia di ${obj.card.name} (${why})`, copy: true, castFree: true, ...(modal && { modal }) });
  });
  if (casualtyVictim) {
    const modal = s0.modes && s0.modeChoices ? { modes: s0.modes, choices: s0.modeChoices } : undefined;
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: obj, controller: player, effects: modal ? [] : withX(spellEffectsOf(obj, mode, kicked, entwine), x), text: `Copia di ${obj.card.name} (vittima)`, copy: true, castFree: true, ...(modal && { modal }) });
  }
  if (s0.demo23 || demo312(state, player, obj)) {
    const opps = opponents(state, player);
    if (opps.length) askOpt10(state, player, obj, { why: 'demo23', options: ['Non copiare', ...opps.map((q) => `Copia, e ${q.name} ne copia un'altra`)], min: 1, max: 1, ai: [0], ids: [-1, ...opps.map((q) => q.id)] }, 'Dimostrare: copi la magia? Se lo fai, un avversario a tua scelta la copia a sua volta.');
  }
  payExtras28(state, player, obj, extras28);
  sacPay30(state, player, obj, ch.kicks11 ?? 0);
  giveAsk30(state, player, obj);
  costi31(state, player, obj, { alt10, x, ...(mode !== undefined && { mode }) }, flashback);
  if (st11(state).nextHas28) st11(state).nextHas28 = ((st11(state).nextHas28 as { p: PlayerId }[]).filter((x) => x.p !== player));
  bag(obj).castT30 = state.turn;
  bag(obj).castOn30 = state.turn;
  countCast(state, player, obj);
  bag(obj).c30 = { alt: alt10, fore: alt === 'foretold', subs: paid29.subs, snow: Math.min(Number(p.x11?.sn30 ?? 0), plan.pool.length) + plan.tap.filter((y) => isType(y.obj, 'Snow')).length };
  if (!p.manaPool.length) delete bag(p).sn30;
  paidPlan31(state, player, obj, plan);
  openCast30(state, player, obj);
  bag(obj).tr29 = !!state.players[player].x11?.tr29;
  delete bag(state.players[player]).tr29;
  cast312(state, player, obj, plan, paid29);
  if (nModes > 1) note(state, { e: 'dilemma', p: player });
  fireWatchers(state, 'cast', { obj, controller: player });
  extortTriggers(state, player, obj);
  for (let i = (s0.cascade ?? 0) + (s0.x11?.selfCasc29 && gate9Open(state, player, String(s0.x11.selfCasc29), { obj, controller: player }) ? 1 : 0) + casc312(state, player, obj) + extraCascade(state, player, obj, fromHand ? 'hand' : fromEx21 ? 'exile' : 'other'); i > 0; i--) cascade(state, player, obj.card.cmc);
  if (s0.ripple21) {
    bag(obj).rip21 = s0.ripple21;
    askOpt10(state, player, obj, { why: 'ripple21', options: ['Non rivelare', `Rivela le prime ${s0.ripple21} carte`], min: 1, max: 1, ai: [1] }, `Increspatura ${s0.ripple21}: riveli le prime carte del grimorio?`);
  }
  // Prodezza: ogni magia non creatura dà +1/+1 fino a fine turno.
  if (!isCreature(obj)) {
    for (const perm of state.battlefield) {
      if (perm.controller !== player || !hasKw(perm.obj, 'prowess')) continue;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: perm.obj, controller: player, effects: [{ kind: 'pump', power: 1, toughness: 1, keywords: [], self: true }], text: 'Prodezza: +1/+1 fino a fine turno.' });
    }
  }
}

/** Carte in mano che si possono lanciare a faccia in giù adesso (Morph, Camuffare). */
export function morphCastable(state: GameState, player: PlayerId): CardObject[] {
  if (!isSorcerySpeed(state, player)) return [];
  return state.players[player].hand.filter((o) => !!scriptFor(o.card).morph && !!planPayment(state, player, { generic: 3, pips: [] }, undefined, { kind29: 'morph' }));
}

function castFaceDown(state: GameState, player: PlayerId, id: number) {
  const p = state.players[player];
  const obj = p.hand.find((o) => o.id === id)!;
  const plan = planPayment(state, player, { generic: 3, pips: [] }, undefined, { kind29: 'morph' });
  if (!plan) throw new IllegalAction('Mana insufficiente.');
  pay(state, player, plan);
  p.hand.splice(p.hand.indexOf(obj), 1);
  obj.faceDown = true;
  obj.token = { power: 2, toughness: 2, colors: [], keywords: [] };
  log(state, `${p.name} lancia una creatura a faccia in giù.`, player);
  pushStack(state, { id: state.nextId++, kind: 'spell', source: obj, controller: player, effects: [], text: 'Creatura 2/2 a faccia in giù.', faceDown: true });
}

/** Le creature a faccia in giù del giocatore che può girare adesso. */
export function canTurnFaceUp(state: GameState, player: PlayerId, perm: Permanent): boolean {
  if (noFace31(state, player, perm)) return false;
  const rm = room20(perm);
  if (rm) return perm.controller === player && state.waitingFor === player && isSorcerySpeed(state, player) && !!planPayment(state, player, kwCost30(state, player, 'unlock', parseCost(rm.locked.manaCost)), undefined, { kind29: 'unlock' });
  const m = perm.obj.faceDown && perm.controller === player ? faceUpCost18(perm) : undefined;
  if (!m || state.waitingFor !== player || state.step === 'mulligan' || state.step === 'gameOver') return false;
  if (noUp312(state, perm)) return false;
  return extraOk29(state, player, perm.obj, 'morph29') && !!planPayment(state, player, upCost312(state, perm, parseCost(m.mana)), undefined, { kind29: 'faceUp' });
}

export function turnFaceUp(state: GameState, player: PlayerId, id: number, x31?: number) {
  const perm = findPerm(state, id);
  if (!perm || !canTurnFaceUp(state, player, perm)) throw new IllegalAction('Non puoi girare questa creatura adesso.');
  const rm = room20(perm);
  if (rm) {
    unlock20(state, player, perm, rm);
    return;
  }
  const m = faceUpCost18(perm)!;
  // Ondata 31: Morph {X}: prima si sceglie X.
  if (/\{X\}/.test(m.mana)) { if (x31 === undefined) { ACT31.morphX?.(state, player, perm, m.mana); return; } bag(perm.obj).morphX31 = x31; }
  const mc31 = planPayment(state, player, upCost312(state, perm, parseCost(m.mana.replaceAll('{X}', `{${x31 ?? 0}}`))), undefined, { kind29: 'faceUp' });
  if (!mc31) throw new IllegalAction('Mana insufficiente per questa X.');
  pay(state, player, mc31);
  extraPay29(state, player, perm.obj, 'morph29');
  perm.obj.faceDown = undefined;
  perm.obj.token = undefined;
  if (m.mega) addPlusCounters(state, perm, 1);
  log(state, `${state.players[player].name} gira a faccia in su ${nm(state, perm.obj)}.`, player);
  refreshAttachments(state);
  fireTriggers(state, 'faceUp16', [perm]);
  fireWatchers(state, 'anyFaceUp18', perm);
  checkStateBased(state);
}

/** Ondata 20: Stanze. La porta chiusa di una Stanza in campo (se c'è). */
export function room20(perm: Permanent): { whole: Card; locked: NonNullable<Card['faces']>[number]; open: number } | undefined {
  const whole = (perm.obj.x11?.faceOrig15 as unknown as Card | undefined) ?? perm.obj.orig10 ?? perm.obj.card;
  if (perm.obj.token || whole.layout !== 'split' || !/\bRoom\b/.test(whole.typeLine) || (whole.faces?.length ?? 0) < 2 || perm.obj.x11?.room20) return undefined;
  const open = perm.obj.card === whole ? 0 : 1;
  return { whole, locked: whole.faces![1 - open], open };
}

/** Sblocca la porta chiusa (azione speciale): la Stanza ha le abilità di entrambe e si innesca "When you unlock this door". */
export function unlock20(state: GameState, player: PlayerId, perm: Permanent, rm: NonNullable<ReturnType<typeof room20>>, free31 = false) {
  if (!free31) pay(state, player, planPayment(state, player, kwCost30(state, player, 'unlock', parseCost(rm.locked.manaCost)), undefined, { kind29: 'unlock' })!);
  const faceIdx = 1 - rm.open;
  const door = faceCards15(rm.whole).find((f) => f.kind === 'room' && f.face === faceIdx)?.card ?? ({ ...rm.whole, id: `${rm.whole.id}:f0`, name: rm.locked.name, manaCost: rm.locked.manaCost, typeLine: rm.locked.typeLine, oracleText: rm.locked.oracleText, faces: undefined, layout: 'normal' } as Card);
  const fs = rm.whole.faces!;
  const both: Card = { ...rm.whole, id: `${rm.whole.id}:room20`, manaCost: fs[0].manaCost + fs[1].manaCost, cmc: (rm.whole.cmc ?? 0), typeLine: fs[0].typeLine, oracleText: `${fs[0].oracleText}\n${fs[1].oracleText}`, faces: undefined, layout: 'normal' };
  perm.obj.orig10 = rm.whole;
  bag(perm.obj).room20 = true;
  log(state, `${state.players[player].name} sblocca ${rm.locked.name}.`, player);
  perm.obj.card = door;
  fireTriggers(state, 'unlock20', [perm]);
  perm.obj.card = both;
  fireWatchers(state, 'fullUnlock20', perm);
  notePerm(state, 'room30', perm);
  refreshAttachments(state);
  checkStateBased(state);
}

/** Ondata 31: "Lock or unlock a door": sblocca gratis la porta chiusa, o chiude una delle due (0 o 1). */
export const doors31 = (perm: Permanent): { names: string[]; locked?: string } => { const rm = room20(perm), w = (perm.obj.orig10 ?? perm.obj.card); return { names: (w.faces ?? []).map((f) => f.name), ...(rm && { locked: rm.locked.name }) }; };
export function unlock31(state: GameState, player: PlayerId, perm: Permanent) { const rm = room20(perm); if (rm) unlock20(state, player, perm, rm, true); }
export function lock31(state: GameState, player: PlayerId, perm: Permanent, face: number) {
  const whole = perm.obj.orig10;
  if (!perm.obj.x11?.room20 || !whole) return;
  const door = 1 - face === 0 ? whole : faceCards15(whole).find((f) => f.kind === 'room' && f.face === 1 - face)?.card;
  if (!door) return;
  delete perm.obj.x11.room20;
  perm.obj.card = door;
  log(state, `${state.players[player].name} chiude ${whole.faces?.[face]?.name}.`, player);
  refreshAttachments(state);
}

/** Paga: usa la riserva e TAPpa le fonti scelte (le terre dolorose fanno 1 danno). */
export function pay(state: GameState, player: PlayerId, plan: PaymentPlan) {
  if (plan.life29) { loseLife(state, player, plan.life29); log(state, `${state.players[player].name} paga ${plan.life29} punti vita al posto del mana.`, player); }
  const p = state.players[player];
  if (plan.spent) expend20(state, player, plan.spent);
  spendPool29(state, player, plan);
  p.manaPool = p.manaPool.filter((_, i) => !plan.pool.includes(i));
  // Le terre dolorose fanno danno solo se serve il loro mana colorato; altrimenti danno {C}.
  const hurtPain = plan.pips ? new Set(painLandsHurt(state, player, plan.tap, plan.pips, (x) => !!scriptFor(x.obj.card).painLand)) : undefined;
  for (const perm of plan.tap) {
    perm.tapped = true;
    if (hasSubtype(perm.obj, 'Treasure')) bag(p).tr29 = true;
    fireTriggers(state, 'becomesTapped', [perm]);
    tapped20(state, perm);
    fireWatchers(state, 'tapMana23', perm);
    tap31(state, player, perm);
    mana11(state, player, perm, plan.tap);
    const sc = scriptFor(perm.obj.card);
    if (sc.manaAbilities.length && sc.manaAbilities.every((a) => a.sacrifice)) sacrifice(state, perm);
    const hurt = sc.manaAbilities.length && sc.manaAbilities.every((a) => a.selfDamage) ? sc.manaAbilities[0].selfDamage! : 0;
    if (hurt) {
      p.life -= hurt;
      log(state, `${p.name} perde ${hurt} punti vita (${nm(state, perm.obj)}).`, player);
    }
    if (sc.painLand && (!hurtPain || hurtPain.has(perm))) {
      p.life -= 1;
      log(state, `${nm(state, perm.obj)} infligge 1 danno a ${p.name}.`, player);
    }
  }
}

/** Ondata 20: mana speso in questo turno ("Whenever you expend N"). */
let EXP20: { prev: number; now: number } | undefined;
function expend20(state: GameState, player: PlayerId, n: number) {
  const k = `exp20:${player}`;
  const cur = st11(state)[k] as { t: number; n: number } | undefined;
  const prev = cur?.t === state.turn ? cur.n : 0;
  st11(state)[k] = { t: state.turn, n: prev + n };
  const p = state.players[player];
  const before = EXP20;
  EXP20 = { prev, now: prev + n };
  try {
    fireWatchers(state, 'expend20', { obj: p.hand[0] ?? p.library[0] ?? { id: -1, card: p.commandZone[0]?.card, owner: player, isCommander: false } as CardObject, controller: player });
  } finally { EXP20 = before; }
}

/** Le scelte di mana di un permanente adesso: un'opzione per ogni colore ottenibile. */
export function manaChoices(state: GameState, player: PlayerId, perm: Permanent): ManaSymbol[] {
  if (perm.controller !== player || !canTapForMana(state, perm)) return [];
  const out = new Set<ManaSymbol>();
  for (const a of manaAbilitiesOf(state, perm).filter((x) => gateOpen(perm.obj, x.gate) && !x.spendOnly)) {
    if (a.genericCost > 0 && !planPayment(state, player, manaAbilityCost(a), perm)) continue;
    for (const o of abilityProduces(state, player, a, perm)) for (const c of o) out.add(c);
  }
  return [...out];
}

/**
 * Le combinazioni di mana delle abilità che danno più mana insieme pagando un costo (terre filtro:
 * {U/R}, {T}: Add {U}{U}, {U}{R} o {R}{R}), da scegliere quando la si TAPpa a mano.
 */
export function manaCombos(state: GameState, player: PlayerId, perm: Permanent): ManaSymbol[][] {
  if (perm.controller !== player || !canTapForMana(state, perm)) return [];
  const out = new Map<string, ManaSymbol[]>();
  for (const a of manaAbilitiesOf(state, perm).filter((x) => gateOpen(perm.obj, x.gate) && !x.spendOnly && x.genericCost > 0)) {
    const prod = abilityProduces(state, player, a, perm);
    if (prod.length < 2 || prod.length > 3 || prod.every((o) => o.length === 1)) continue;
    if (!planPayment(state, player, manaAbilityCost(a), perm)) continue;
    let combos: ManaSymbol[][] = [[]];
    for (const o of prod) combos = combos.flatMap((k) => o.map((c) => [...k, c]));
    for (const k of combos) {
      const sorted = [...k].sort((x, y) => 'WUBRGC'.indexOf(x) - 'WUBRGC'.indexOf(y));
      out.set(sorted.join(''), sorted);
    }
  }
  return [...out.values()].slice(0, 12);
}

/** TAPpa a mano una fonte di mana: il mana va nella riserva. */
export function tapForMana(state: GameState, player: PlayerId, perm: Permanent, choice?: ManaSymbol, combo?: ManaSymbol[]) {
  const p = state.players[player];
  if (!canTapForMana(state, perm)) throw new IllegalAction('Non puoi TAPpare questo permanente adesso.');
  const s = scriptFor(perm.obj.card);
  const opts = manaAbilitiesOf(state, perm).filter((a) => gateOpen(perm.obj, a.gate) && !a.spendOnly)
    .map((a) => ({ a, prod: abilityProduces(state, player, a, perm) }))
    .filter((x) => x.prod.length && (!choice || x.prod.some((o) => o.includes(choice))) && (!combo || comboFits(x.prod, combo)))
    .sort((x, y) => x.a.genericCost - y.a.genericCost);
  const pick = opts[0];
  if (!pick) throw new IllegalAction('Questo permanente non produce quel mana.');
  if (pick.a.genericCost > 0) {
    const plan = planPayment(state, player, manaAbilityCost(pick.a), perm);
    if (!plan) throw new IllegalAction('Non hai il mana per attivarla.');
    pay(state, player, plan);
  }
  perm.tapped = true;
  fireTriggers(state, 'becomesTapped', [perm]);
  tapped20(state, perm);
  fireWatchers(state, 'tapMana23', perm);
  tap31(state, player, perm);
  mana11(state, player, perm, [perm]);
  if (pick.a.noUntap14) bag(perm).noUntap14 = true;
  if (pick.a.sacrifice) sacrifice(state, perm);
  const made = combo && comboFits(pick.prod, combo) ? [...combo] : pick.prod.map((o, i) => (i === 0 && choice && o.includes(choice) ? choice : choice && o.includes(choice) ? choice : o[0]));
  p.manaPool.push(...made);
  tagPool29(state, player, perm, pick.a, made);
  if (pick.a.selfDamage) {
    p.life -= pick.a.selfDamage;
    log(state, `${p.name} perde ${pick.a.selfDamage} punti vita (${nm(state, perm.obj)}).`, player);
  }
  if (s.painLand && made.some((c) => c !== 'C')) {
    p.life -= 1; paga31(state, p.id, 1);
    log(state, `${nm(state, perm.obj)} infligge 1 danno a ${p.name}.`, player);
  }
  log(state, `${p.name} TAPpa ${nm(state, perm.obj)} per ${made.map((c) => `{${c}}`).join('')}.`, player);
}

/** Le abilità attivate che il giocatore può usare adesso su un permanente, con il loro indice. */
export function activatableAbilities(state: GameState, player: PlayerId, perm: Permanent): { index: number; ability: ActivatedAbility }[] {
  const other18 = perm.controller !== player;
  if ((other18 && !scriptFor(perm.obj.card).activated.some((a) => a.anyPlayer18)) || (perm.obj.token && !scriptFor(perm.obj.card).activated.length)) return [];
  if (state.waitingFor !== player || state.step === 'mulligan' || state.step === 'gameOver') return [];
  if (detained18(state, perm)) return [];
  if (noAct21(state, perm, false) || noActivate29(state, player)) return [];
  const sorceryOk = state.active === player && (state.step === 'main1' || state.step === 'main2') && state.stack.length === 0;
  return scriptFor(perm.obj.card).activated
    .map((ability, index) => ({ ability, index }))
    .filter(({ ability, index }) => {
      if (other18 ? !ability.anyPlayer18 : ability.opp29) return false;
      // Nelle proprie fasi principali; quelle non "come una stregoneria" anche in risposta.
      const il = ability.loyalty !== undefined ? scriptFor(perm.obj.card).statics.instantLoyalty : undefined;
      const instantPw = il === 'always' || (ability.loyalty !== undefined && !!st11(state)[`loyAll31:${player}`]) || (ability.loyalty !== undefined && st11(state)[`loy30:${player}`] === state.turn && hasSubtype(perm.obj, 'Jace')) || (il === 'enteredTurn' && perm.enteredTurn === state.turn);
      if (!sorceryOk && (instantPw ? !canRespond(state, player) && state.waitingFor !== player : (ability.sorcery && !equipFlash29(state, player, ability)) || !canRespond(state, player))) return false;
      if ((ability.loyalty !== undefined || ability.loyaltyX) && w9Perms(state, undefined, (f) => !!f.noLoy26).length) return false;
      if ((ability.loyalty !== undefined || ability.loyaltyX) && ((st11(state).noLoy312 ?? []) as { p: PlayerId; t: number }[]).some((x) => x.t === state.turn && x.p !== player)) return false;
      if (gyLock312(state, ability.text)) return false;
      if (ability.loyalty !== undefined && (loyUsed30(state, perm) >= loyMax30(state, perm) || (perm.loyalty ?? 0) + ability.loyalty + loyPlus30(state, player) < 0)) return false;
      if (!gateOpen(perm.obj, ability.gate)) return false;
      if (noAct30(state, perm, player, false, ability) || (ability.sacrifice && noSacCost30(state, perm)) || (ability.payLife > 0 && noPayLife30(state))) return false;
      if (ability.classLevel !== undefined && tierValue(perm.obj) !== ability.classLevel - 1) return false;
      if (ability.station && !stationCrew(state, perm)) return false;
      if (ability.oncePerTurn && perm.usedTurn?.[index] === state.turn && !(ability.boast17 && boast2_30(state, player) && perm.x11?.boN30 !== state.turn)) return false;
      if (ability.requires10 === 'power4' && !creaturesOf(state, player).some((c) => power(c) >= 4)) return false;
      if (ability.requires10 === 'artifacts3' && state.battlefield.filter((x) => x.controller === player && isType(x.obj, 'Artifact')).length < 3) return false;
      if (ability.requires10 && !requires11(state, player, perm, ability.requires10)) return false;
      if (ability.requires10 && !requires16(state, player, perm, ability.requires10, index)) return false;
      if (ability.x11 && ability.mana === '' && !ability.x2 && false) return false;
      if (perm.monstrous && ability.effects.some((e) => e.kind === 'monstrosity')) return false;
      if (ability.energy && (state.players[player].energy ?? 0) < ability.energy) return false;
      if (ability.maxSpeed && (state.players[player].speed ?? 0) < 4) return false;
      if (ability.saddle && perm.obj.saddled) return false;
      if (ability.sacCost && !sacrificeCandidates(state, player, ability.sacCost, perm).length) return false;
      if (ability.cost17 && !cost17Ok(state, player, perm, ability)) return false;
      if (ability.exhaust17 && perm.x11?.exh17?.[index] && !again312(state, perm, ability, index)) return false;
      if (ability.boast17 && perm.x11?.att17 !== state.turn) return false;
      if (ability.threshold && state.players[player].graveyard.length < 7) return false;
      if (ability.removeCounters && (ability.removeCounters.name === '+1/+1' ? perm.counters ?? 0 : perm.named?.[ability.removeCounters.name] ?? 0) < ability.removeCounters.n) return false;
      if (ability.unattach && perm.attachedTo === undefined) return false;
      if (ability.tap && !canTapForMana(state, perm)) return false;
      if (ability.untap21 && (!perm.tapped || (isCreature(perm.obj) && perm.enteredTurn === state.turn && !hasKw(perm.obj, 'haste')))) return false;
      if (ability.crew !== undefined && (perm.obj.crewed || !crewPick(state, perm, ability.crew))) return false;
      if (ability.payLife > state.players[player].life) return false;
      if (ability.discard > state.players[player].hand.length) return false;
      if ((ability.mana || x11Perms(state, 'act29').length) && !lifePlan29(state, player, actCost29(state, perm, ability, undefined, parseCost(equipCost11(state, perm, ability))), undefined, { forAbil20: perm.obj, ...(ability.wb21 && { convoke: true, improvise: !(ability as { conv31?: boolean }).conv31 }) }, ability.tap ? perm : undefined)) return false;
      return ability.effects.filter(effectNeedsTarget).every((e) => legalTargets(state, player, e, perm.obj).some((t) => !(t.kind === 'perm' && t.id === perm.obj.id && e.kind === 'attach')));
    });
}

/** Ondata 29: i bersagli scelti per l'abilità che si sta attivando (per i costi che dipendono dal bersaglio). */
let ACT_T29: TargetRef[] | undefined;
function actCost29(state: GameState, perm: Permanent, ab: ActivatedAbility, targets: TargetRef[] | undefined, cost: ManaCost): ManaCost {
  if (anyAct30(state, perm)) cost = { generic: cost.generic + cost.pips.length, pips: [] };
  if (scriptFor(perm.obj.card).x11?.blueAny31) cost = { ...cost, pips: cost.pips.map((p) => (p.length && p.every((c) => 'WUBRG'.includes(c)) && !p.includes('U') ? [...p, 'U'] : p)) };
  const legal30 = () => costTargets29(state, perm, ab);
  ACT30.cost?.(state, perm, ab, cost as never, targets, legal30);
  return abilityCost30(state, perm, ab, abilityCost29(state, perm, ab, abilityDiscount(state, perm, ab, cost), targets, legal30), targets, legal30);
}
let COST_T29 = false;
/**
 * I bersagli possibili di un'abilità, per i costi che dipendono dal bersaglio (Kopala). Se a loro volta dipendono dal costo
 * ("creature with power X" guarda la X pagabile: Ent-Draught Basin), il conto interno ignora questi rincari: niente giro senza fine.
 */
function costTargets29(state: GameState, perm: Permanent, ab: ActivatedAbility): TargetRef[] {
  if (COST_T29) return [];
  COST_T29 = true;
  try {
    return ab.effects.filter(effectNeedsTarget).flatMap((e) => legalTargets(state, perm.controller, e, perm.obj));
  } finally { COST_T29 = false; }
}
export function activateAbility(state: GameState, player: PlayerId, permId: number, index: number, targets: TargetRef[], choose?: number[], xIn?: number, cost17?: number[][]) {
  const perm = findPerm(state, permId);
  if (!perm) throw new IllegalAction('Permanente non trovato.');
  const opt = activatableAbilities(state, player, perm).find((x) => x.index === index);
  if (!opt) throw new IllegalAction('Non puoi attivare questa abilità adesso.');
  const ab = opt.ability;
  const needs = ab.effects.filter(effectNeedsTarget);
  if (targets.length !== needs.length) throw new IllegalAction('Scegli i bersagli.');
  needs.forEach((e, i) => {
    if (!legalTargets(state, player, e, perm.obj).some((x) => sameTarget(x, targets[i]))) throw new IllegalAction('Bersaglio non valido.');
  });
  const p = state.players[player];
  // Le scelte per il costo (chi equipaggia, chi va in stazione, cosa sacrificare): prima si controllano tutte.
  const pickOf = (cands: Permanent[]) => (choose ?? []).map((id) => cands.find((c) => c.obj.id === id));
  let stationer: Permanent | undefined;
  let crew: Permanent[] | undefined;
  let sacked: Permanent | undefined;
  if (ab.station) {
    stationer = choose?.length ? pickOf(stationCandidates(state, perm))[0] : stationCrew(state, perm);
    if (!stationer) throw new IllegalAction('Scegli un\'altra tua creatura stappata.');
  }
  if (ab.crew !== undefined) {
    if (choose?.length) {
      const picked = pickOf(stationCandidates(state, perm));
      if (picked.some((c) => !c) || picked.reduce((n, c) => n + crewPow21(c!), 0) < ab.crew) throw new IllegalAction(`Servono creature stappate con forza totale ${ab.crew} o più.`);
      crew = picked as Permanent[];
    } else crew = crewPick(state, perm, ab.crew);
    if (!crew) throw new IllegalAction('Non hai abbastanza creature per equipaggiare.');
  }
  if (ab.sacCost) {
    const cands = sacrificeCandidates(state, player, ab.sacCost, perm);
    sacked = choose?.length ? pickOf(cands)[0] : cheapest(state, cands);
    if (!sacked) throw new IllegalAction('Scegli cosa sacrificare.');
    LAST_SAC10 = isCreature(sacked.obj) ? power(sacked) : 0;
    LAST_SAC17 = { p: LAST_SAC10, t: isCreature(sacked.obj) ? toughness(sacked) : 0, m: cmcOf(sacked.obj) };
  }
  if (ab.xSac24) { ACTX24 = Math.max(0, Math.floor(xIn ?? ACT30.aiX?.(state, player, perm, ab) ?? wantX29(state, player, perm, ab, maxSacX24(state, player, perm, ab), targets))); ACTX24 = snapX30(state, player, perm, ab, ACTX24); if (ACTX24 < (xs30(state, player, perm, ab) ? 0 : 1) || ACTX24 > maxSacX24(state, player, perm, ab)) throw new IllegalAction('Scegli una X valida.'); }
  if (ab.cost17) cost17Check(state, player, perm, ab, cost17);
  if ((ab.mana || x11Perms(state, 'act29').length) && !ab.x11) {
    const plan = lifePlan29(state, player, actCost29(state, perm, ab, ACT_T29, parseCost(equipCost11(state, perm, ab))), undefined, { forAbil20: perm.obj, ...(ab.wb21 && { convoke: true, improvise: !(ab as { conv31?: boolean }).conv31 }) }, ab.tap ? perm : undefined);
    if (!plan) throw new IllegalAction('Mana insufficiente.');
    notePaid29(state, player, perm, plan);
    bag(perm.obj).col31 = spentColors23(state, player, plan, parseCost(ab.mana));
    pay(state, player, plan);
  }
  if (ab.equipOnly11 && targets[0]?.kind === 'perm') {
    const host = findPerm(state, targets[0].id);
    if (!host || (ab.equipOnly11 === 'commander' ? !host.obj.isCommander : !/\bLegendary\b/.test(typeLine(host.obj)))) throw new IllegalAction(ab.equipOnly11 === 'commander' ? 'Si può equipaggiare così solo un comandante.' : 'Si può equipaggiare così solo una creatura leggendaria.');
  }
  if (ab.tap) perm.tapped = true;
  if (ab.untap21) perm.tapped = false;
  if (ab.removeCounters?.name === '+1/+1') perm.counters = (perm.counters ?? 0) - ab.removeCounters.n;
  else if (ab.removeCounters) (perm.named ??= {})[ab.removeCounters.name] -= ab.removeCounters.n;
  if (ab.exileSelf10) {
    removePermanent(state, perm, 'exile');
    log(state, `${nm(state, perm.obj)} viene esiliato.`, player);
  }
  let xVal = 0;
  if (ab.x11) {
    xVal = ab.xSac24 ? ACTX24 : Math.max(0, Math.floor(xIn ?? wantX29(state, player, perm, ab, maxActX11(state, player, perm, ab), targets)));
    const xc = parseCost(ab.mana);
    xc.generic += xVal * (ab.x3 ? 3 : ab.x2 ? 2 : 1);
    const plan = planPayment(state, player, actCost29(state, perm, ab, ACT_T29, xc), ab.tap ? perm : undefined, { forAbil20: perm.obj, ...(ab.wb21 && { convoke: true, improvise: !(ab as { conv31?: boolean }).conv31 }) });
    if (!plan) throw new IllegalAction('Mana insufficiente per questa X.');
    bag(perm.obj).col31 = spentColors23(state, player, plan, xc);
    pay(state, player, plan);
  }
  if (ab.loyaltyX || ab.loyalty !== undefined) { loyUse30(state, perm); perm.loyalty = (perm.loyalty ?? 0) + loyPlus30(state, player); }
  if (ab.loyaltyX) {
    // −X: per l'IA (senza scelta) X lascia il planeswalker con un segnalino.
    xVal = Math.floor(xIn ?? wantX29(state, player, perm, ab, Math.max(0, (perm.loyalty ?? 0) - 1), targets));
    if (xVal < 0 || xVal > (perm.loyalty ?? 0)) throw new IllegalAction(`X deve essere tra 0 e ${perm.loyalty ?? 0}.`);
    perm.loyalty = (perm.loyalty ?? 0) - xVal;
    perm.loyaltyUsedTurn = state.turn;
  } else if (ab.loyalty !== undefined) {
    perm.loyalty = (perm.loyalty ?? 0) + ab.loyalty;
    perm.loyaltyUsedTurn = state.turn;
  }
  if (ab.boast17 && perm.usedTurn?.[index] === state.turn) bag(perm).boN30 = state.turn;
  if (ab.oncePerTurn) perm.usedTurn = { ...perm.usedTurn, [index]: state.turn };
  { const b = bag(perm.obj); const pv = b.actN23 as { t: number; n: number } | undefined; b.actN23 = { t: state.turn, n: pv?.t === state.turn ? pv.n + 1 : 1 }; }
  if (ab.exhaust17) bag(perm).exh17 = { ...(perm.x11?.exh17 ?? {}), [index]: true };
  used312(state, perm, ab, index);
  if (ab.requires10 === "twice16" || ab.requires10 === "thrice16") used16(state, perm, index);
  if (ab.xSac24) xVal = ACTX24;
  let effects = ab.loyaltyX || ab.x11 || ab.xSac24 ? withX(ab.effects, xVal) : ab.effects;
  if (stationer) {
    const c = stationer;
    c.tapped = true;
    effects = [{ kind: 'station', n: stationPow312(state, c) * crewX31(c) }];
    log(state, `${nm(state, c.obj)} si mette in stazione su ${nm(state, perm.obj)}.`, player);
  }
  if (ab.classLevel !== undefined) effects = [{ kind: 'levelCounter' }];
  if (crew && ab.saddle) {
    for (const c of crew) c.tapped = true;
    perm.obj.saddled = true;
    crewed29(state, perm, crew, true);
    log(state, `${crew.map((c) => nm(state, c.obj)).join(', ')} sella ${nm(state, perm.obj)}.`, player);
    effects = [];
  } else if (crew) {
    for (const c of crew) c.tapped = true;
    crewed29(state, perm, crew, false);
    log(state, `${crew.map((c) => c.obj.card.name).join(', ')} ${crew.length === 1 ? 'equipaggia' : 'equipaggiano'} ${nm(state, perm.obj)}.`, player);
  }
  if (ab.payLife) { p.life -= ab.payLife; paga31(state, p.id, ab.payLife); }
  if (ab.energy) p.energy = (p.energy ?? 0) - ab.energy;
  for (let i = 0; i < ab.discard; i++) {
    const worst = costDiscard13(state, player);
    if (worst) discardObj(state, player, worst);
  }
  if (sacked) {
    log(state, `${p.name} sacrifica ${nm(state, sacked.obj)}.`, player);
    sacrifice(state, sacked);
  }
  if (ab.cost17) payCost17(state, player, perm, ab, cost17);
  log(state, `${p.name} attiva ${nm(state, perm.obj)}.`, player);
  pushStack(state, { id: state.nextId++, kind: 'ability', source: perm.obj, controller: player, effects, targets, text: ab.text, ...((ab.x11 || ab.xSac24 || ab.loyaltyX) && { x: xVal }) });
  notePerm(state, 'act30', perm, { p: player, n: state.nextId - 1, f: isType(perm.obj, 'Planeswalker') && /^[+−0-]/.test(ab.text) ? 'loyalty' : 'ability' });
  targetedTriggers(state, targets, player, false);
  activated30(state, perm, ab, targets);
  if (ab.sacrifice) sacrifice(state, perm);
}

/**
 * Le creature da TAPpare per Equipaggio N: prima quelle appena entrate (non potrebbero attaccare),
 * poi le più deboli, finché la forza totale arriva a N.
 */
/** Ondata 21: la forza con cui una creatura equipaggia/sella ("as though its power were 2 greater", "using its toughness"). */
export function crewPow21(c: Permanent): number {
  const s = scriptFor(c.obj.card);
  return ((s.crewTgh21 ? toughness(c) : power(c)) + (s.crewPlus21 ?? 0)) * crewX31(c);
}
export function crewPick(state: GameState, vehicle: Permanent, n: number): Permanent[] | undefined {
  const cands = creaturesOf(state, vehicle.controller)
    .filter((c) => c !== vehicle && !c.tapped && crewPow21(c) > 0)
    .sort((a, b) => Number(a.enteredTurn < state.turn) - Number(b.enteredTurn < state.turn) || crewPow21(a) - crewPow21(b));
  const out: Permanent[] = [];
  let tot = 0;
  for (const c of cands) {
    if (tot >= n) break;
    out.push(c);
    tot += crewPow21(c);
  }
  return tot >= n ? out : undefined;
}

/** Le creature che possono equipaggiare o andare in stazione: altre tue creature stappate. */
export function stationCandidates(state: GameState, ship: Permanent): Permanent[] {
  return creaturesOf(state, ship.controller).filter((c) => c !== ship && !c.tapped && !noCrew30(state, c));
}

/** Stazione: la creatura da TAPpare (la più forte tra quelle che non potrebbero attaccare, poi la più forte). */
export function stationCrew(state: GameState, ship: Permanent): Permanent | undefined {
  return creaturesOf(state, ship.controller)
    .filter((c) => c !== ship && !c.tapped && stationPow312(state, c) > 0)
    .sort((a, b) => Number(a.enteredTurn < state.turn) - Number(b.enteredTurn < state.turn) || stationPow312(state, b) - stationPow312(state, a))[0];
}

/** Ricalcola Equipaggiamenti, Aure, effetti statici e bonus fino a fine turno. */
export function refreshAttachments(state: GameState) {
  const had29 = hasSt29(state);
  apply29(state);
  // Aure che rubano una creatura ("You control enchanted creature").
  for (const perm of state.battlefield) {
    const thief = state.battlefield.find((a) => a.attachedTo === perm.obj.id && !a.obj.token && scriptFor(a.obj.card).equipBonus?.control);
    if (thief && perm.controller !== thief.controller) {
      perm.stolenFrom ??= perm.controller;
      perm.controller = thief.controller;
    } else if (!thief && perm.stolenFrom !== undefined) {
      perm.controller = perm.stolenFrom;
      perm.stolenFrom = undefined;
    }
  }
  // Ondata 21: aure che fissano forza e costituzione base (Ruolo Maledetto).
  for (const perm of state.battlefield) if (perm.x11?.base21) delete perm.x11.base21;
  for (const a of state.battlefield) {
    const b21 = a.attachedTo !== undefined ? scriptFor(a.obj.card).equipBonus?.base21 : undefined;
    const host = b21 ? findPerm(state, a.attachedTo!) : undefined;
    if (host && b21) (host.x11 ??= {}).base21 = { p: b21[0], t: b21[1] };
  }
  const bonus = new Map<number, EquipBonus>();
  let changed29 = false;
  const add = (id: number, b: EquipBonus) => {
    const cur = bonus.get(id) ?? { power: 0, toughness: 0, keywords: [] };
    bonus.set(id, {
      power: cur.power + b.power,
      toughness: cur.toughness + b.toughness,
      keywords: [...cur.keywords, ...b.keywords],
      ...((cur.cantAttackOrBlock || b.cantAttackOrBlock) && { cantAttackOrBlock: true }),
      ...((cur.cantBlock || b.cantBlock) && { cantBlock: true }),
      ...((cur.unblockable || b.unblockable) && { unblockable: true }),
      ...((cur.noUntap || b.noUntap) && { noUntap: true }),
      ...((cur.cantAttack15 || b.cantAttack15) && { cantAttack15: true }),
      ...((cur.goad15 || b.goad15) && { goad15: true }),
      ...((cur.grant19 || b.grant19) && { grant19: [...(cur.grant19 ?? []), ...(b.grant19 ?? [])] }),
      ...((cur.add19 || b.add19) && { add19: [cur.add19, b.add19].filter(Boolean).join(' ') }),
      ...((cur.m29 || b.m29) && { m29: [...(cur.m29 ?? []), ...(b.m29 ?? [])] }),
    });
  };
  for (const eq of [...state.battlefield]) {
    if (eq.attachedTo === undefined) continue;
    const host = findPerm(state, eq.attachedTo);
    const aura = isType(eq.obj, 'Aura');
    if (!host || (!aura && ((!isCreature(host.obj) && !eqAny31(eq, host)) || host.controller !== eq.controller)) || badHost31(state, eq, host)) {
      eq.attachedTo = undefined;
      // Ondata 21: un Licid che non incanta più nulla va nel cimitero.
      if (eq.obj.x11?.licid21) {
        delete eq.obj.x11.licid21;
        eq.obj.bestowed = undefined;
        removePermanent(state, eq, 'graveyard');
        continue;
      }
      // Conferire: senza creatura torna una creatura.
      if (eq.obj.bestowed) {
        eq.obj.bestowed = undefined;
        log(state, `${nm(state, eq.obj)} non incanta più nessuno: torna una creatura.`, eq.controller);
        continue;
      }
      // Un'Aura senza creatura va nel cimitero.
      if (aura) removePermanent(state, eq, 'graveyard');
      continue;
    }
    const b = scriptFor(eq.obj.card).equipBonus;
    if (b) add(host.obj.id, b);
    for (const c of b?.cond20 ?? []) if (castSpec16(host.obj, c.sp) && (!c.g20 || gate9Open(state, eq.controller, c.g20, eq))) add(host.obj.id, c);
  }
  for (const src of [...state.battlefield, ...emblemPerms(state)]) {
    if (src.obj.token) continue;
    if (scriptFor(src.obj.card).statics.indestructibleAll) {
      for (const x of state.battlefield) if (x.controller === src.controller && (isCreature(x.obj) || isLand(x.obj) || isType(x.obj, 'Artifact') || isType(x.obj, 'Enchantment'))) add(x.obj.id, { power: 0, toughness: 0, keywords: ['indestructible'] });
    }
    for (const a of scriptFor(src.obj.card).anthems.filter((x) => gateOpen(src.obj, x.gate))) {
      const tg22 = !!a.subtype && /^(Artifact|Enchantment|Land|Planeswalker)$/.test(a.subtype) && !a.power && !a.toughness;
      for (const c of tg22 ? state.battlefield.filter((x) => x.controller === src.controller && isType(x.obj, a.subtype!)) : creaturesOf(state, src.controller)) {
        if (a.others && c === src) continue;
        if (a.chosenType && !hasSubtype(c.obj, src.chosenType)) continue;
        if (a.subtype && !tg22 && !hasSubtype(c.obj, a.subtype)) continue;
        if (a.spec17 && !castSpec16(c.obj, a.spec17)) continue;
        if (a.kw17 && !hasKw(c.obj, a.kw17 as Keyword)) continue;
        add(c.obj.id, a);
      }
    }
  }
  for (const perm of state.battlefield) {
    if (perm.obj.token) continue;
    const st = scriptFor(perm.obj.card).statics;
    if (st.cda) {
      const n = cdaCount(state, perm.controller, st.cda.what);
      perm.dyn = { ...(st.cda.power && { power: n }), ...(st.cda.toughness && { toughness: n }) };
    }
    if (st.threshold && state.players[perm.controller].graveyard.length >= 7) add(perm.obj.id, st.threshold);
    if (st.yourTurnKw && perm.controller === state.active) add(perm.obj.id, { power: 0, toughness: 0, keywords: st.yourTurnKw });
    if (scriptFor(perm.obj.card).reconfigure) perm.obj.reconfigured = perm.attachedTo !== undefined || undefined;
  }
  staticColors28(state);
  zones29(state);
  statics9(state, add);
  statics10(state, add);
  statics11(state, add);
  statics12(state, add);
  statics14(state, add);
  statics15(state, add);
  statics16(state, add);
  statics18(state, add);
  statics17(state, add);
  statics19(state, add);
  statics29(state, add);
  statics30(state, add);
  statics312(state, add);
  statics31(state, add);
  lasting29(state, add);
  for (const perm of state.battlefield) if (perm.tempBonus) add(perm.obj.id, perm.tempBonus);
  for (const perm of state.battlefield) if (perm.ntBonus) add(perm.obj.id, perm.ntBonus);
  bonus29(state, add);
  for (const perm of state.battlefield) if (perm.permKw?.length) add(perm.obj.id, { power: 0, toughness: 0, keywords: perm.permKw });
  for (const perm of state.battlefield) {
    const b = bonus.get(perm.obj.id);
    if (b?.keywords.some((k) => String(k).startsWith('g19:'))) {
      b.grant19 = [...(b.grant19 ?? []), ...b.keywords.filter((k) => String(k).startsWith('g19:')).map((k) => String(k).slice(4))];
      b.keywords = b.keywords.filter((k) => !String(k).startsWith('g19:'));
    }
    // Ondata 29: tipi aggiunti per sempre mentre entrava ("as a Mutant in addition to its other types").
    if (b?.keywords.some((k) => String(k).startsWith('t29:'))) { b.add19 = [b.add19, ...b.keywords.filter((k) => String(k).startsWith('t29:')).map((k) => String(k).slice(4))].filter(Boolean).join(' '); b.keywords = b.keywords.filter((k) => !String(k).startsWith('t29:')); }
    perm.bonus = b;
    perm.obj.extraKeywords = b?.keywords;
    if (b?.grant19 || b?.add19 || b?.m29 || perm.obj.x11?.g19) { const c0 = perm.obj.card; grant19Apply(perm.obj, b?.grant19 ?? [], b?.add19, b?.m29); if (perm.obj.card !== c0) changed29 = true; }
  }
  lostKw11(state);
  lost29(state);
  // Ondata 29: un tipo o un'abilità cambiata può cambiare chi riceve gli altri effetti continui.
  if (changed29 && REFRESH29 < 2 && (had29 || hasSt29(state))) { REFRESH29++; try { refreshAttachments(state); } finally { REFRESH29--; } }
}
let REFRESH29 = 0;
/** Ondata 29: un conteggio `c19` con questa fonte ("cards in your hand", "Auras attached to ~"). */
export function evalFor29(state: GameState, player: PlayerId, c: { c: string; mul: number; plus: number }, src: CardObject): number {
  const prev = SRC17;
  SRC17 = src;
  try { return evalCount(state, player, `c19:${JSON.stringify(c)}`); } finally { SRC17 = prev; }
}

// ————— Ondata 19: abilità concesse da Equipaggiamenti, Aure ed effetti statici —————
function statics19(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const w of state.battlefield) {
    const cd = F15(w.obj)?.cda19;
    if (!cd || w.obj.faceDown) continue;
    const prev = SRC17;
    SRC17 = w.obj;
    const dyn: { power?: number; toughness?: number } = { ...(w.dyn ?? {}) };
    for (const a of JSON.parse(String(cd)) as { k: 'p' | 't'; c: string; mul: number; plus: number }[]) {
      // Tutti i conteggi, non solo quelli dell'ondata 17 (devozione, tipi nei cimiteri… prima valevano 0).
      dyn[a.k === 'p' ? 'power' : 'toughness'] = evalCount(state, w.controller, `c19:${JSON.stringify({ c: a.c, mul: a.mul, plus: a.plus })}`);
    }
    SRC17 = prev;
    w.dyn = dyn;
  }
  for (const w of [...state.battlefield, ...emblemPerms(state)]) {
    const f = F15(w.obj);
    if (!f?.anthG19 || w.obj.faceDown) continue;
    for (const a of JSON.parse(String(f.anthG19)) as { sp: string; p: number; t: number; kws: Keyword[]; g: string[]; c: string }[]) {
      if (a.c && !condSelf15(state, w, a.c)) continue;
      const b = { power: a.p, toughness: a.t, keywords: a.kws, grant19: a.g };
      if (a.sp === 'self') { add(w.obj.id, b); continue; }
      const sp = filterSpec(a.sp);
      const cr = /creature/.test(a.sp) || !/\b(?:land|artifact|enchantment|permanent|planeswalker|Mountain|Forest|Island|Plains|Swamp|Treasure|Food|Clue|Equipment|Vehicle)s?\b/i.test(a.sp);
      for (const c of state.battlefield) if ((!cr || isCreature(c.obj)) && specMatches(c, sp, w.controller, w.obj)) add(c.obj.id, b);
    }
  }
}

const GCARD19 = new Map<string, Card>();
type G19 = { base: Card; card: Card; key: string };
/** La carta del permanente con le abilità concesse aggiunte al testo (si ricalcola a ogni aggiornamento). */
export function grant19Apply(o: CardObject, grants: string[], add?: string, mods?: Mod29[]) {
  // Ondata 29: una pedina senza testo che riceve un'abilità diventa una pedina con il testo scritto (altrimenti non la userebbe).
  if (o.token && (grants.length || mods?.length)) {
    const t = o.token;
    const c0: Card = { ...o.card, typeLine: typeLine(o), oracleText: t.keywords.join(', '), power: String(t.power), toughness: String(t.toughness), colors: t.colors, colorIdentity: t.colors, id: `${o.card.id}-${t.power}/${t.toughness}-${t.colors.join('')}` };
    o.card = tokenCard(c0);
    if (o.x11?.tl) o.card = tokenCard({ ...c0, id: `${c0.id}-${o.x11.tl as string}`, typeLine: o.x11.tl as string });
    o.isToken = true;
    o.token = undefined;
  }
  // Una riga dei tipi scritta a parte (Esercito, dèi) entra nella carta modificata e torna dopo.
  if (mods?.length && o.x11?.tl) { o.x11.tlS29 = o.x11.tl; delete o.x11.tl; } else if (!mods?.length && o.x11?.tlS29) { o.x11.tl ??= o.x11.tlS29; delete o.x11.tlS29; }
  const tl29 = o.x11?.tlS29 as string | undefined;
  const g = o.x11?.g19 as G19 | undefined;
  const live = g && o.card === g.card;
  const base = live ? g.base : o.card;
  const m29 = mods?.length ? JSON.stringify(mods) + (tl29 ?? '') : '';
  const key = `${[...new Set(grants)].join('\n')}|${add ?? ''}${m29}`;
  if (key === '|') {
    if (live) o.card = g.base;
    if (g) delete o.x11!.g19;
    return;
  }
  if (live && g.key === key) return;
  const ck = `${base.id}|${base.name}|${base.oracleText}|${key}`;
  let c = GCARD19.get(ck);
  if (!c) {
    const txt = [...new Set(grants)].map((t) => `${t.replace(/~/g, base.name)}${KWLINE20.test(t) ? '' : '.'}`).join('\n');
    const addT = (tl: string) => {
      if (!add) return tl;
      const words = add.split(' ');
      const sup = words.filter((w) => /^[a-z]/.test(w)).map((w) => w[0].toUpperCase() + w.slice(1)).filter((w) => !new RegExp(`\\b${w}\\b`).test(tl.split(' — ')[0]));
      const sub = words.filter((w) => /^[A-Z]/.test(w) && !new RegExp(`\\b${w}\\b`).test(tl.split(' — ')[1] ?? ''));
      const [l, r] = tl.split(' — ');
      return `${sup.map((w) => `${w} `).join('')}${l}${r || sub.length ? ` — ${[r, ...sub].filter(Boolean).join(' ')}` : ''}`;
    };
    // Con le sezioni a soglia (livelli, Classi, Stazione) il testo concesso va in testa, fuori dalle soglie.
    const join = (o0: string) => (!txt ? o0 : /^(?:LEVEL \d|\{.+\}: Level \d|\d+\+ \|)/m.test(o0) ? `${txt}\n${o0}` : `${o0}\n${txt}`);
    c = { ...base, typeLine: addT(base.typeLine), oracleText: join(base.oracleText) };
    if (base.faces?.length) c.faces = [{ ...base.faces[0], typeLine: addT(base.faces[0].typeLine), oracleText: join(base.faces[0].oracleText) }, ...base.faces.slice(1)];
    if (mods?.length) {
      const lose = mods.some((x) => x.lose);
      const fix = <T extends { typeLine: string; oracleText: string; name: string }>(f: T): T => ({ ...f, typeLine: mods.reduce((tl, x) => typeMod29(tl, x), tl29 ?? f.typeLine), ...(lose && { oracleText: txt }), ...(mods.some((x) => x.nm) && { name: mods.find((x) => x.nm)!.nm! }) });
      c = { ...fix(c), ...(lose && { keywords: [] }) };
      if (c.faces?.length) c.faces = [fix(c.faces[0]), ...c.faces.slice(1)];
    }
    GCARD19.set(ck, c);
  }
  o.card = c;
  bag(o).g19 = { base, card: c, key };
}

/** Quando il permanente lascia il campo torna la carta senza abilità concesse. */
function ungrant19(o: CardObject) {
  const g = o.x11?.g19 as G19 | undefined;
  if (!g) return;
  if (o.card === g.card) o.card = g.base;
  delete o.x11!.g19;
  delete o.x11!.tlS29;
}

function cdaCount(state: GameState, player: PlayerId, what: 'lands' | 'creatures' | 'hand' | 'graveyard' | 'artifacts'): number {
  const p = state.players[player];
  if (what === 'hand') return p.hand.length;
  if (what === 'graveyard') return p.graveyard.length;
  return state.battlefield.filter((x) => x.controller === player && (what === 'lands' ? isLand(x.obj) : what === 'creatures' ? isCreature(x.obj) : isType(x.obj, 'Artifact'))).length;
}

export const sameTarget = (a: TargetRef, b: TargetRef) => a.kind === b.kind && a.id === b.id;

/** Ondata 26: "exiled with ~": le carte esiliate dalle abilità di un permanente restano legate a lui (bag(perm).exw25). */
function exW25<T>(state: GameState, src: CardObject | undefined, f: () => T): T {
  const perm = src && /\bexiled (?:with|cards?|creature cards?)\b/.test(src.card.oracleText ?? '') ? findPerm(state, src.id) : undefined;
  if (!perm) return f();
  const before = new Set(state.players.flatMap((q) => q.exile.map((o) => o.id)));
  const r = f();
  const now = state.players.flatMap((q) => q.exile.filter((o) => !before.has(o.id)).map((o) => o.id));
  if (now.length && findPerm(state, perm.obj.id) === perm) { ((bag(perm).exw25 ??= []) as number[]).push(...now); for (const id of now) ((bag(perm).exT30 ??= {}) as Record<number, number>)[id] = state.turn; }
  return r;
}
/** Ondata 26: le carte ancora in esilio legate a un permanente ("cards exiled with ~"). */
export function exiledWith25(state: GameState, perm: Permanent): CardObject[] {
  const ids = new Set((perm.x11?.exw25 ?? []) as number[]);
  return state.players.flatMap((q) => q.exile.filter((o) => ids.has(o.id)));
}
export function resolveEffects(state: GameState, player: PlayerId, source: CardObject, effects0: Effect[], targets: TargetRef[], item?: StackItem) {
  exW25(state, source, () => resolveEffects0(state, player, source, effects0, targets, item));
}
function resolveEffects0(state: GameState, player: PlayerId, source: CardObject, effects0: Effect[], targets: TargetRef[], item?: StackItem) {
  if (item && ITEM21?.id !== item.id) ITEM21 = item;
  if (effects0.some((x) => x.kind === 'c9' && (x.id === 'newTok21' || x.id === 'tokCtr28' || x.id.startsWith('nt29') || (x.id === 'later20' && x.m === 2)))) NT21 = state.nextId;
  let ti = 0;
  const p = state.players[player];
  let last: TargetRef | undefined;
  // Numeri variabili ("per ogni creatura che controlli").
  SRC17 = source;
  // Ondata 20: "quel giocatore" per i numeri ("cards in their hand"): il giocatore dell'innesco o il primo bersaglio giocatore.
  THP20 = item?.subjectPlayer ?? (targets.find((t) => t.kind === 'player')?.id as PlayerId | undefined);
  const effects = effects0.map((e) => ('count' in e && e.count && !LAZY23.test(e.count) && !(e.kind === 'eachOpponentLoses' && e.count.includes('thp20|')) ? ({ ...e, n: e.n * evalCount(state, player, e.count) } as Effect) : e)).map((e) => {
    // Ondata 20: "…+X/+X…, where X is …": la X calcolata adesso.
    const x20 = (e as { x20?: string }).x20;
    return x20 && !/k2[89]\|/.test(x20) ? withX([e], evalCount(state, player, x20), true)[0] : e;
  });
  last = item?.contLast;
  let mark = state.nextId;
  STOP17 = false;
  XPAY21 = undefined;
  for (let ei = 0; ei < effects.length; ei++) {
    // Ondata 17: un costo facoltativo non pagato ferma il resto.
    if (STOP17) {
      STOP17 = false;
      return;
    }
    // Se l'effetto precedente ha chiesto una scelta al giocatore, il resto aspetta la sua risposta.
    if (SKIP19 > 0) {
      SKIP19--;
      if (effectNeedsTarget(effects[ei])) ti++;
      continue;
    }
    if (ei > 0 && deferRest13(state, player, source, effects0.slice(ei), targets.slice(ti), last, item, mark)) return;
    mark = state.nextId;
    let e = XPAY21 !== undefined ? withX([effects[ei]], XPAY21)[0] : effects[ei];
    { const x20 = (e as { x20?: string }).x20; if (x20 && /k2[89]\|/.test(x20)) e = withX([e], evalCount(state, player, x20), true)[0]; }
    if ('count' in e && e.count && LAZY23.test(e.count) && !(e.kind === 'eachOpponentLoses' && e.count.includes('thp20|'))) e = { ...e, n: e.n * evalCount(state, player, e.count) } as Effect;
    if (INSTN22 !== undefined && !(e.kind === 'c9' && e.id === 'instN22')) {
      if ('n' in e && typeof e.n === 'number') e = { ...e, n: INSTN22 === -2 ? e.n * 2 : INSTN22 } as Effect;
      INSTN22 = undefined;
    }
    if ('same' in e && e.same) {
      if (!last || (last.kind === 'perm' && !findPerm(state, last.id))) continue;
      resolveSame(state, player, source, e, last);
      continue;
    }
    if (e.kind === 'c9' && e.id === 'bite15') {
      bite15(state, last, targets[ti++], player, e.n ?? 1, e.m ?? 0);
      continue;
    }
    if (e.kind === 'fight') {
      const t2 = targets[ti++];
      const a = last && last.kind === 'perm' ? findPerm(state, last.id) : undefined;
      const b = t2 && t2.kind === 'perm' ? findPerm(state, t2.id) : undefined;
      if (a && b && isCreature(a.obj) && isCreature(b.obj)) {
        log(state, `${nm(state, a.obj)} lotta con ${nm(state, b.obj)}.`, player);
        dealDamage(state, a.obj, { kind: 'perm', id: b.obj.id }, power(a), hasKw(a.obj, 'deathtouch'));
        dealDamage(state, b.obj, { kind: 'perm', id: a.obj.id }, power(b), hasKw(b.obj, 'deathtouch'));
      }
      continue;
    }
    if (effectNeedsTarget(e)) noteTarget(state, targets[ti]);
    LAST16 = last;
    if (effectNeedsTarget(e)) note16(state, targets[ti]);
    if (resolveMore(state, player, source, e, effectNeedsTarget(e) ? targets[ti] : undefined, item, last)) {
      if (effectNeedsTarget(e)) last = targets[ti++];
      continue;
    }
    const target = effectNeedsTarget(e) ? targets[ti++] : undefined;
    if (target) last = target;
    // Un bersaglio non più legale annulla quell'effetto.
    if (effectNeedsTarget(e) && (!target || !legalTargets(state, player, e, source).some((x) => sameTarget(x, target)))) continue;
    switch (e.kind) {
      case 'draw':
        drawCards(state, player, e.n);
        log(state, `${p.name} pesca ${e.n} ${e.n === 1 ? 'carta' : 'carte'}.`, player);
        break;
      case 'gainLife':
        gainLife(state, player, e.n);
        break;
      case 'station': {
        const x = findPerm(state, source.id);
        if (x && e.n) {
          x.obj.charge = (x.obj.charge ?? 0) + e.n;
          log(state, `${nm(state, source)}: ${chargeOf(x.obj)} segnalini carica${stationed(x.obj) ? ' (ora è una creatura)' : ''}.`, player);
          refreshAttachments(state);
        }
        break;
      }
      case 'levelCounter': {
        const x = findPerm(state, source.id);
        if (!x) break;
        x.obj.level = tierValue(x.obj) + 1;
        log(state, `${nm(state, source)} sale al livello ${x.obj.level}.`, player);
        if (scriptFor(source.card).levelKind === 'class') fireTriggers(state, 'levelReached', [x]);
        break;
      }
      case 'delayedDraw':
        state.delayedDraws = [...(state.delayedDraws ?? []), { player, n: e.n }];
        log(state, `${p.name} pescherà ${e.n} ${e.n === 1 ? 'carta' : 'carte'} al prossimo mantenimento.`, player);
        break;
      case 'eachOpponentLoses':
        for (const o of opponents(state, player)) {
          // Ondata 22: un conteggio riferito a "quel giocatore" si calcola per ogni avversario.
          let n = e.n;
          if (e.count) { const sv = THP20; THP20 = o.id; n = e.n * evalCount(state, player, e.count); THP20 = sv; }
          if (n <= 0) continue;
          loseLife(state, o.id, n);
          lifeLost(state, o.id);
        }
        log(state, `Ogni avversario di ${p.name} perde ${e.n} punti vita.`, player);
        break;
      case 'damage':
        dealDamage(state, source, target!, e.n);
        break;
      case 'damageEachOpponent':
        for (const o of opponents(state, player)) dealDamage(state, source, { kind: 'player', id: o.id }, e.n);
        break;
      case 'damageEachCreature':
        for (const c of state.battlefield.filter((x) => isCreature(x.obj))) dealDamage(state, source, { kind: 'perm', id: c.obj.id }, e.n);
        break;
      case 'destroy':
      case 'exile': {
        const perm = findPerm(state, (target as { id: number }).id)!;
        const gain = e.controllerGainsLifeEqualPower ? power(perm) : 0;
        const ctrl = perm.controller;
        if (e.kind === 'destroy') destroy(state, perm);
        else removePermanent(state, perm, 'exile');
        if (gain > 0) gainLife(state, ctrl, gain);
        break;
      }
      case 'bounce': {
        const perm = findPerm(state, (target as { id: number }).id)!;
        removePermanent(state, perm, 'hand');
        break;
      }
      case 'destroyAll': {
        const vs = state.battlefield.filter((x) => isCreature(x.obj));
        for (const c of vs) destroy(state, c);
        DESTROYED21 = vs.filter((v) => !state.battlefield.includes(v)).length;
      }
        log(state, 'Tutte le creature vengono distrutte.');
        break;
      case 'searchBasics': {
        const r = rng(state);
        const basics = lib30(state, player).filter((o) => /\bBasic\b/.test(typeLine(o)) && isLand(o));
        if (p.isHuman && basics.length) {
          const ids = basics.map((o) => o.id);
          const toHand = e.n - e.toBattlefield;
          if (toHand > 0) askChoice(state, player, source, { kind: 'card', ids, zone: 'library', dest: 'hand', optional: true, shuffle: true, max: toHand }, `${source.card.name}: scegli ${toHand === 1 ? 'una terra base' : `fino a ${toHand} terre base`} da prendere in mano.`);
          if (e.toBattlefield > 0) askChoice(state, player, source, { kind: 'card', ids, zone: 'library', dest: 'battlefield', optional: true, shuffle: toHand <= 0, tapped: !!e.tapped, max: e.toBattlefield }, `${source.card.name}: scegli ${e.toBattlefield === 1 ? 'una terra base' : `fino a ${e.toBattlefield} terre base`} da mettere sul campo${e.tapped ? ' TAPpata' : ''}.`);
          break;
        }
        // Sceglie basi di colori diversi, preferendo quelli che mancano.
        const picked: CardObject[] = [];
        for (const b of basics) {
          if (picked.length >= e.n) break;
          if (!picked.some((x) => x.card.name === b.card.name)) picked.push(b);
        }
        for (const b of basics) if (picked.length < e.n && !picked.includes(b)) picked.push(b);
        picked.forEach((b, i) => {
          p.library.splice(p.library.indexOf(b), 1);
          if (i < e.toBattlefield) {
            const perm = enterBattlefield(state, b, player);
            perm.tapped = e.tapped || perm.tapped;
          } else p.hand.push(b);
        });
        r.shuffle(p.library);
        saveRng(state, r);
        log(state, `${p.name} cerca ${picked.length} terre base.`, player);
        break;
      }
      case 'token': {
        const n = makeToken(state, player, e.name, e.power, e.toughness, e.colors, e.keywords, e.text, { n: e.n, ...(e.types && { types: e.types }) }).length;
        log(state, `${p.name} crea ${n} ${e.name} ${e.power}/${e.toughness}.`, player);
        break;
      }
      case 'scry': {
        let se = e;
        { const n30 = scryN30(state, player, e.n, !!e.surveil); if (n30 <= 0 && e.n > 0) break; if (n30 !== e.n) se = { ...e, n: n30 }; }
        note(state, { e: 'scry', p: player, n: se.n, f: se.surveil ? 'surveil' : 'scry' });
        ((st11(state).scry29 ??= {}) as Record<number, number>)[player] = state.turn;
        fireTriggers(state, se.surveil ? 'surveil17' : 'scry17', state.battlefield.filter((x) => x.controller === player));
        if (p.isHuman) {
          scryAsk13(state, player, source, se.n, !!se.surveil);
          break;
        }
        // IA: tiene le terre solo se ne ha poche, le altre carte sempre.
        const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
        const top = p.library.splice(0, se.n);
        const keep = top.filter((o) => !isLand(o) || lands < 5);
        const bottom = top.filter((o) => !keep.includes(o));
        p.library.unshift(...keep);
        if (se.surveil) { markS31(state, bottom); p.graveyard.push(...bottom); }
        else p.library.push(...bottom);
        if (!se.surveil && bottom.length) note(state, { e: 'scryBot31', p: player, n: bottom.length });
        log(state, `${p.name} ${se.surveil ? 'sorveglia' : 'profetizza'} ${se.n}${bottom.length ? `: ne mette ${bottom.length} ${se.surveil ? 'nel cimitero' : 'in fondo'}` : ''}.`, player);
        break;
      }
      case 'attach': {
        const eq = findPerm(state, source.id);
        const host = findPerm(state, (target as { id: number }).id);
        if (eq && host) {
          eq.attachedTo = host.obj.id;
          refreshAttachments(state);
          log(state, `${nm(state, source)} equipaggia ${nm(state, host.obj)}.`, player);
        }
        break;
      }
      case 'treasure':
        for (let i = 0; i < e.n; i++) createTreasure(state, player);
        log(state, `${p.name} crea ${e.n === 1 ? 'un Tesoro' : `${e.n} Tesori`}.`, player);
        break;
      case 'discard':
        discardCards(state, player, e.n);
        break;
      case 'addMana':
        for (let i = 0; i < e.n; i++) p.manaPool.push(e.color);
        log(state, `${p.name} aggiunge ${e.n} mana ${e.color}.`, player);
        break;
      case 'explore': {
        const me = findPerm(state, source.id);
        if (me && !(e as { r30?: boolean }).r30) {
          const x30 = explore30(state, player);
          const more = () => pushStack(state, { id: state.nextId++, kind: 'trigger', source, controller: player, effects: [{ kind: 'explore', r30: true } as unknown as Effect], text: 'Esplora.' });
          for (let i = 0; i < x30.again; i++) more();
          if (x30.scry) { more(); resolveEffects(state, player, source, [{ kind: 'scry', n: x30.scry }], []); break; }
        }
        if (me) fireWatchers(state, 'explores18', me);
        const top = p.library[0];
        if (me && top) notePerm(state, 'explo31', me, { f: isLand(top) ? 'land' : 'nonland', n: 1 });
        if (top && isLand(top)) {
          p.library.shift();
          p.hand.push(top);
          log(state, `${nm(state, source)} esplora: rivela ${top.card.name} e la prende in mano.`, player);
          break;
        }
        if (me) addPlusCounters(state, me, 1);
        if (!top) break;
        log(state, `${nm(state, source)} esplora: rivela ${top.card.name} (+1/+1).`, player);
        if (p.isHuman) askChoice(state, player, source, { kind: 'yesno', perm: source.id, why: 'explore' }, `Esplorare: mettere ${top.card.name} nel cimitero?`);
        else if (top.card.cmc > state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length + 2) {
          p.library.shift();
          p.graveyard.push(top);
          log(state, `${p.name} mette ${top.card.name} nel cimitero.`, player);
        }
        break;
      }
      case 'adapt': {
        const me = findPerm(state, source.id);
        const ad31 = !!me && me.x11?.adapt31 === state.turn;
        if (me && ad31) delete me.x11!.adapt31;
        if (me && ((me.counters ?? 0) <= 0 || ad31)) {
          addPlusCounters(state, me, e.n);
          log(state, `${nm(state, source)} si adatta (+${e.n} segnalini +1/+1).`, player);
        }
        break;
      }
      case 'preventCombat':
        state.preventCombatTurn = state.turn;
        log(state, 'Tutto il danno da combattimento di questo turno viene prevenuto.', player);
        break;
      case 'enchantedPlayer': {
        const ep = findPerm(state, source.id);
        const who = ep?.enchantedPlayer ?? (ep && hasSubtype(ep.obj, 'Aura') ? undefined : THP20);
        if (who === undefined || state.players[who].lost) break;
        const v = state.players[who];
        if (e.what === 'damage') dealDamage(state, source, { kind: 'player', id: who }, e.n);
        else if (e.what === 'loseLife') {
          loseLife(state, v.id, e.n);
          log(state, `${v.name} perde ${e.n} punti vita.`, who);
        } else if (e.what === 'discard') discardCards(state, who, e.n);
        else {
          const milled = millCards(state, v, e.n);
          log(state, `${v.name} macina ${milled.length} carte.`, who);
        }
        break;
      }
      case 'pump': {
        const perms = e.target ? [findPerm(state, (target as { id: number }).id)!] : e.self ? state.battlefield.filter((x) => x.obj.id === source.id) : e.all ? state.battlefield.filter((x) => isCreature(x.obj)) : creaturesOf(state, player);
        if (!perms.length) break;
        for (const x of perms) {
          const cur = x.tempBonus ?? { power: 0, toughness: 0, keywords: [] };
          x.tempBonus = { power: cur.power + e.power, toughness: cur.toughness + e.toughness, keywords: [...cur.keywords, ...e.keywords] };
        }
        refreshAttachments(state);
        log(state, `${perms.length === 1 ? perms[0].obj.card.name : `Le creature di ${p.name}`} ${e.power || e.toughness ? `prend${perms.length === 1 ? 'e' : 'ono'} ${e.power >= 0 ? '+' : ''}${e.power}/${e.toughness >= 0 ? '+' : ''}${e.toughness}` : 'guadagna'}${e.keywords.length ? ` e ${e.keywords.join(', ')}` : ''} fino a fine turno.`, player);
        break;
      }
      case 'threaten': {
        const x = findPerm(state, (target as { id: number }).id)!;
        if (x.threatenedFrom === undefined) x.threatenedFrom = x.controller;
        x.controller = player;
        x.tapped = false;
        x.enteredTurn = Math.min(x.enteredTurn, state.turn - 1);
        addTemp(x, 0, 0, ['haste']);
        state.attacks = state.attacks.filter((a) => a.attacker !== x.obj.id);
        state.blocks = state.blocks.filter((b) => b.blocker !== x.obj.id);
        log(state, `${p.name} prende il controllo di ${nm(state, x.obj)} fino a fine turno.`, player);
        refreshAttachments(state);
        break;
      }
      case 'prevent': {
        const t = target!;
        const sh = t.kind === 'player' ? state.players[t.id] : findPerm(state, t.id);
        if (sh) {
          sh.prevent = (sh.prevent ?? 0) + e.n;
          log(state, `I prossimi ${e.n} danni a ${t.kind === 'player' ? state.players[t.id].name : nm(state, (sh as Permanent).obj)} verranno prevenuti.`, player);
        }
        break;
      }
      case 'tap':
      case 'untap': {
        const x = findPerm(state, (target as { id: number }).id)!;
        x.tapped = e.kind === 'tap';
        log(state, `${nm(state, x.obj)} viene ${e.kind === 'tap' ? 'TAPpata' : 'STAPpata'}.`, player);
        break;
      }
      case 'returnLand': {
        const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj));
        const pick = [...lands].sort((a, b) => landReturnValue(a, source) - landReturnValue(b, source))[0];
        if (pick) removePermanent(state, pick, 'hand');
        break;
      }
      case 'returnSelfToHand': {
        const owner = state.players[source.owner];
        const gi = owner.graveyard.indexOf(source);
        if (gi >= 0) {
          owner.graveyard.splice(gi, 1);
          owner.hand.push(source);
          log(state, `${source.card.name} torna in mano a ${owner.name}.`, player);
        }
        break;
      }
      case 'playerDraw': {
        for (const pid of e.who === 'each' ? alivePlayers(state).map((x) => x.id) : [(target as TargetRef).id]) {
          drawCards(state, pid, e.n);
          log(state, `${state.players[pid].name} pesca ${e.n} ${e.n === 1 ? 'carta' : 'carte'}.`, pid);
        }
        break;
      }
      case 'playerDiscard': {
        const who = e.who === 'eachOpponent' ? opponents(state, player).map((x) => x.id) : [(target as TargetRef).id];
        for (const pid of who) discardCards(state, pid, e.n);
        break;
      }
      case 'playerMill': {
        const t = state.players[(target as TargetRef).id];
        const milled = millCards(state, t, e.n);
        log(state, `${t.name} macina ${milled.length} ${milled.length === 1 ? 'carta' : 'carte'}.`, player);
        break;
      }
      case 'raiseDead': {
        const ok = (o: CardObject) => e.filter === 'card' || (e.filter === 'permanent' ? !isType(o, 'Instant') && !isType(o, 'Sorcery') : e.filter === 'instant or sorcery' ? isType(o, 'Instant') || isType(o, 'Sorcery') : e.filter === 'creature' ? isCreature(o) : isType(o, e.filter.charAt(0).toUpperCase() + e.filter.slice(1)));
        const cands = p.graveyard.filter((o) => o !== source && ok(o) && (e.maxPow24 === undefined || pt(o.card.power) <= e.maxPow24) && (e.maxCmc === undefined || o.card.cmc <= e.maxCmc) && (e.minCmc === undefined || o.card.cmc >= e.minCmc) && (!e.subtype || hasSubtype(o, e.subtype)));
        if (p.isHuman) {
          if (cands.length) askChoice(state, player, source, { kind: 'card', ids: cands.map((o) => o.id), zone: 'graveyard', dest: 'hand', optional: !!e.optional }, `${source.card.name}: scegli una carta dal cimitero.`);
          break;
        }
        const best = cands.sort((a, b) => b.card.cmc - a.card.cmc)[0];
        if (best) {
          p.graveyard.splice(p.graveyard.indexOf(best), 1);
          p.hand.push(best);
          log(state, `${p.name} riprende ${best.card.name} dal cimitero.`, player);
        }
        break;
      }
      case 'tutor': {
        if (p.isHuman) {
          if (p.library.length) askChoice(state, player, source, { kind: 'card', ids: p.library.map((o) => o.id), zone: 'library', dest: e.top ? 'top' : 'hand', shuffle: true }, `${source.card.name}: scegli una carta dal grimorio.`);
          break;
        }
        // La carta più costosa che non sia una terra (se ha poche terre, una terra).
        const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
        const pick = lands < 4 ? p.library.find(isLand) : [...p.library].filter((o) => !isLand(o)).sort((a, b) => b.card.cmc - a.card.cmc)[0];
        if (!pick) break;
        p.library.splice(p.library.indexOf(pick), 1);
        rng(state).shuffle(p.library);
        if (e.top) p.library.unshift(pick);
        else p.hand.push(pick);
        log(state, `${p.name} cerca una carta nel grimorio e la mette ${e.top ? 'in cima' : 'in mano'}.`, player);
        break;
      }
      case 'untapLands': {
        const ls = state.battlefield.filter((x) => x.controller === player && isLand(x.obj) && x.tapped).slice(0, e.n);
        for (const l of ls) l.tapped = false;
        if (ls.length) log(state, `${p.name} STAPpa ${ls.length} terre.`, player);
        break;
      }
      case 'energy':
        { const en = energy30(state, player, e.n);
        p.energy = (p.energy ?? 0) + en;
        log(state, `${p.name} ottiene ${en} energia (totale ${p.energy}).`, player);
        if (en > 0) { AMT17 = en; try { fireTriggers(state, 'energy21', state.battlefield.filter((x) => x.controller === player)); } finally { AMT17 = undefined; } }
        } break;
      case 'tapEnchanted': {
        const aura = findPerm(state, source.id);
        const host = aura?.attachedTo !== undefined ? findPerm(state, aura.attachedTo) : undefined;
        if (host) {
          host.tapped = true;
          log(state, `${nm(state, host.obj)} viene TAPpata.`, player);
        }
        break;
      }
      case 'exileUntil': {
        const holder = findPerm(state, source.id);
        const x = findPerm(state, (target as TargetRef).id);
        if (!holder || !x) break;
        removePermanent(state, x, 'exile');
        if (state.players[x.obj.owner].exile.includes(x.obj)) (holder.holding ??= []).push(x.obj.id);
        break;
      }
      case 'transform': {
        const me = findPerm(state, source.id);
        if (me) transformPerm(state, me);
        break;
      }
      case 'exileReturnTransformed': {
        const me = findPerm(state, source.id);
        if (!me) break;
        removePermanent(state, me, 'exile');
        const owner = state.players[source.owner];
        const i = owner.exile.indexOf(source);
        if (i < 0 || !backFace(source.card)) break;
        owner.exile.splice(i, 1);
        flipObj(source);
        log(state, `${source.front!.name} torna sul campo trasformata in ${source.card.name}.`, player);
        enterBattlefield(state, source, player);
        break;
      }
      case 'sacrificeSelf': {
        const me = findPerm(state, source.id);
        if (me) sacrifice(state, me);
        break;
      }
      case 'monstrosity': {
        const me = findPerm(state, source.id);
        if (!me || me.monstrous) break;
        me.monstrous = true;
        addPlusCounters(state, me, e.n);
        bag(me.obj).monX23 = e.n;
        log(state, `${nm(state, source)} diventa mostruosa (+${e.n} segnalini +1/+1).`, player);
        fireTriggers(state, 'monstrous', [me]);
        break;
      }
      case 'extraLand': {
        const pl = state.players[player];
        pl.extraLands = (pl.extraLands ?? 0) + 1;
        log(state, `${pl.name} può giocare una terra aggiuntiva in questo turno.`, player);
        break;
      }
      case 'regenerate': {
        const x = findPerm(state, source.id);
        if (x) addRegenShield(state, x, player);
        break;
      }
      case 'counter': {
        const it = state.stack.find((x) => x.id === (target as { id: number }).id);
        if (!it) break;
        if (isCreature(it.source) && state.uncounterable?.some((u) => u.player === it.controller && u.turn === state.turn)) break;
        if (e.unless) {
          const plan = planPayment(state, it.controller, { generic: e.unless, pips: [] });
          if (plan && state.players[it.controller].isHuman) {
            askOpt10(state, it.controller, source, { why: 'un22', options: ['Non pagare', `Paga {${e.unless}}`], min: 1, max: 1, ai: [1], ids: [it.id], n: e.unless }, `paghi {${e.unless}}? Altrimenti ${nm(state, it.source)} viene neutralizzata.`);
            break;
          }
          if (plan) {
            pay(state, it.controller, plan);
            log(state, `${state.players[it.controller].name} paga {${e.unless}}: ${nm(state, it.source)} non viene neutralizzata.`, it.controller);
            break;
          }
        }
        counterItem(state, it);
        break;
      }
      case 'mill': {
        const milled = millCards(state, p, e.n);
        if (milled.length) LASTZ22 = milled[milled.length - 1].id;
        log(state, `${p.name} macina ${milled.length} ${milled.length === 1 ? 'carta' : 'carte'}.`, player);
        break;
      }
      case 'artifactToken':
        for (let i = 0; i < e.n; i++) createArtifactToken(state, player, e.token);
        if (e.token === 'Clue') investiga31(state, player, source, e.n);
        log(state, `${p.name} crea ${e.n} ${e.token === 'Food' ? 'Cibo' : 'Indizi'}.`, player);
        break;
      case 'monarch':
        if (noMon31(state, player)) break;
        if (state.monarch !== player) note(state, { e: 'monarch', p: player });
        state.monarch = player;
        log(state, `${p.name} diventa il monarca.`, player);
        break;
      case 'crew': {
        const x = findPerm(state, source.id);
        if (x) {
          x.obj.crewed = true;
          log(state, `${nm(state, source)} è equipaggiato: è una creatura fino a fine turno.`, player);
          fireTriggers(state, 'crewed23', [x]);
        }
        break;
      }
      case 'loseLife':
        loseLife(state, p.id, e.n);
        log(state, `${p.name} perde ${e.n} punti vita.`, player);
        break;
      case 'counters': {
        const perms =
          e.on === 'target' ? [findPerm(state, (target as { id: number }).id)!] : e.on === 'self' ? state.battlefield.filter((x) => x.obj.id === source.id) : creaturesOf(state, player);
        for (const x of perms) addPlusCounters(state, x, e.n);
        if (perms.length) log(state, `${e.n} segnalin${e.n === 1 ? 'o' : 'i'} +1/+1 su ${e.on === 'eachYours' ? `ogni creatura di ${p.name}` : perms[0].obj.card.name}.`, player);
        break;
      }
    }
  }
}


/** Effetti che usano il bersaglio precedente ("It gains…", "Untap it"). */
function resolveSame(state: GameState, player: PlayerId, source: CardObject, e: Effect, t: TargetRef) {
  const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined;
  if (!x) return;
  if (e.kind === 'c9' && e.id === 'anim17') return anim17(state, player, x, e);
  if (e.kind === 'pump') {
    addTemp(x, e.power, e.toughness, e.keywords);
    refreshAttachments(state);
  } else if (e.kind === 'untap') x.tapped = false;
  else if (e.kind === 'tap') x.tapped = true;
  else if (e.kind === 'counters') addPlusCounters(state, x, e.n);
  else if (e.kind === 'stun') {
    x.stun = (x.stun ?? 0) + e.n;
    log(state, `${nm(state, x.obj)} riceve ${e.n} ${e.n === 1 ? 'segnalino storditore' : 'segnalini storditore'}.`, player);
  } else if (e.kind === 'c9' && e.id === 'unequip15') {
    const eqs = state.battlefield.filter((y) => y.attachedTo === x.obj.id && hasSubtype(y.obj, 'Equipment'));
    for (const y of eqs) destroy(state, y);
  } else if (e.kind === 'custom' && e.id === 'permFlying') {
    x.permKw = [...(x.permKw ?? []), 'flying'];
    refreshAttachments(state);
  }
  void source;
  void player;
}

/** Le persone a cui tocca scegliere cosa sacrificare (editti): umani con una scelta, l'IA i meno preziosi. */
export function edictFor(state: GameState, victim: PlayerId, n: number, filter: string, source: CardObject) {
  const v = state.players[victim];
  if (v.lost) return;
  const gp = /\|gp23:(-?)(pow|tgh|mv)$/.exec(filter);
  if (gp) filter = filter.slice(0, gp.index);
  const st19 = /^(attacking|blocking|tapped|untapped) (.+)$/.exec(filter);
  if (st19) filter = st19[2];
  const cands0 = state.battlefield.filter((x) => x.controller === victim && (!st19 || (st19[1] === 'attacking' ? state.attacks.some((a) => a.attacker === x.obj.id) : st19[1] === 'blocking' ? state.blocks.some((b) => b.blocker === x.obj.id) : st19[1] === 'tapped' ? x.tapped : !x.tapped)) && (filter === 'permanent' || (filter === 'creature' ? isCreature(x.obj) : /^[a-z]+$/.test(filter) ? isType(x.obj, filter.charAt(0).toUpperCase() + filter.slice(1)) : castSpec16(x.obj, filter))));
  // Ondata 23: "with the greatest power / mana value among …": solo quelli col valore estremo (a pari merito sceglie chi sacrifica).
  const gv = (x: Permanent) => (gp?.[2] === 'pow' ? power(x) : gp?.[2] === 'tgh' ? toughness(x) : cmcOf(x.obj)) * (gp?.[1] ? -1 : 1);
  const top = gp && cands0.length ? Math.max(...cands0.map(gv)) : 0;
  const cands = (gp ? cands0.filter((x) => gv(x) === top) : cands0).filter((x) => !noSac30(state, x, srcCtl28(state, source)));
  if (!cands.length) return;
  if (v.isHuman && cands.length > n) {
    askChoice(state, victim, source, { kind: 'sacrifice', perm: source.id, ids: cands.map((c) => c.obj.id), why: 'edict', n }, `${source.card.name}: scegli ${n === 1 ? 'cosa sacrificare' : `${n} permanenti da sacrificare`}.`);
    return;
  }
  for (const c of [...cands].sort((a, b) => permValue0(a) - permValue0(b)).slice(0, n)) {
    log(state, `${v.name} sacrifica ${nm(state, c.obj)}.`, victim);
    sacrifice(state, c);
  }
}

/** Gli effetti nuovi (planeswalker, emblemi…). true = gestito. */
function resolveMore(state: GameState, player: PlayerId, source: CardObject, e: Effect, target: TargetRef | undefined, item: StackItem | undefined, last: TargetRef | undefined): boolean {
  const p = state.players[player];
  const legal = () => !!target && legalTargets(state, player, e, source).some((x) => sameTarget(x, target));
  const human = p.isHuman;
  if (resolve9(state, player, source, e, target, item, legal)) return true;
  switch (e.kind) {
    case 'namedCounter': {
      const x = findPerm(state, source.id);
      if (x) {
        const k29 = counters29(state, x, e.name, halveOpp25(state, x.controller, e.n * 2 ** x11Perms(state, 'innkeeper', x.controller).length), player);
        if (e.name === 'age') { x.age = (x.age ?? 0) + k29; return true; }
        (x.named ??= {})[e.name] = (x.named[e.name] ?? 0) + k29;
        log(state, `${nm(state, source)}: ${x.named[e.name]} segnalini ${e.name}.`, player);
      }
      return true;
    }
    case 'stun': {
      const x = target?.kind === 'perm' && legal() ? findPerm(state, target.id) : undefined;
      if (x) resolveSame(state, player, source, { ...e, same: true }, target!);
      return true;
    }
    case 'chooseDiscard': {
      if (!target || target.kind !== 'player' || !legal()) return true;
      const v = state.players[target.id];
      const ok = (o: CardObject) => (e.spec ? castSpec16(o, e.spec) : e.filter === 'any' || (!isLand(o) && (e.filter === 'nonland' || !isCreature(o))));
      const cands = v.hand.filter(ok);
      log(state, `${v.name} rivela la mano: ${v.hand.map((o) => o.card.name).join(', ') || 'vuota'}.`, target.id);
      if (!cands.length) return true;
      if (human) {
        askChoice(state, player, source, { kind: 'card', ids: cands.map((o) => o.id), zone: 'hand', from: target.id, dest: 'discard', ...((e as { may23?: boolean }).may23 && { optional: true }) }, `${source.card.name}: scegli la carta che ${v.name} scarta.`);
        return true;
      }
      const pick = [...cands].sort((a, b) => b.card.cmc - a.card.cmc)[0];
      log(state, `${v.name} scarta ${pick.card.name}.`, target.id);
      discardObj(state, target.id, pick);
      return true;
    }
    case 'emblem': {
      const who = e.who === 'you' ? [player] : target?.kind === 'player' ? [target.id] : opponents(state, player).map((o) => o.id);
      for (const pid of who) {
        const card: Card = { id: `emblem:${e.text}`, name: `Emblema (${source.card.name})`, manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'emblem', legality: 'legal', firstReleased: '', typeLine: 'Emblem', oracleText: e.text.replace(/\bthis emblem\b/g, `Emblema (${source.card.name})`) };
        (state.emblems ??= []).push({ player: pid, obj: { id: state.nextId++, card: tokenCard(card), owner: pid, isCommander: false }, ...(e.eot23 ? { eot23: true } : {}), ...(e.nt24 ? { nt24: state.active === pid ? state.turn : state.turn } : {}), ...(e.unt30 && { unt30: true }) });
        log(state, `${state.players[pid].name} ottiene un emblema: “${e.text}”`, pid);
      }
      refreshAttachments(state);
      return true;
    }
    case 'edict': {
      const victims = e.who === 'each' ? alivePlayers(state).map((x) => x.id) : e.who === 'eachOpponent' ? opponents(state, player).map((x) => x.id) : target?.kind === 'player' ? [target.id] : [];
      if (e.who === 'target' && !legal()) return true;
      for (const v of victims) edictFor(state, v, e.n, e.filter, source);
      return true;
    }
    case 'loyalty': {
      const me = findPerm(state, source.id);
      if (me) me.loyalty = (me.loyalty ?? 0) + e.n;
      return true;
    }
    case 'controllerDraws': {
      const x = last?.kind === 'perm' ? state.battlefield.find((b) => b.obj.id === last.id) : undefined;
      const owner = x?.controller ?? (last?.kind === 'perm' ? state.players.find((pl) => pl.graveyard.some((o) => o.id === last.id))?.id : undefined);
      if (owner !== undefined) drawCards(state, owner, e.n);
      return true;
    }
    case 'destroyAllFilter': {
      const spec = filterSpec(e.filter);
      const victims = state.battlefield.filter((x) => specMatches(x, spec, player, source, e.x));
      for (const v of victims) (e.exile ? removePermanent(state, v, 'exile') : destroy(state, v));
      DESTROYED21 = victims.filter((v) => !state.battlefield.includes(v)).length;
      log(state, `${e.exile ? 'Esiliati' : 'Distrutti'} ${victims.length} permanenti.`, player);
      return true;
    }
    case 'thatPlayer': {
      const who = item?.subjectPlayer;
      if (who === undefined || state.players[who].lost) return true;
      if (e.what === 'damage') dealDamage(state, source, { kind: 'player', id: who }, e.n);
      else if (e.what === 'loses') {
        loseLife(state, state.players[who].id, e.n);
        log(state, `${state.players[who].name} perde ${e.n} punti vita.`, who);
      } else loses(state, state.players[who], `effetto di ${source.card.name}`);
      return true;
    }
    case 'dig': {
      const top = p.library.slice(0, e.n);
      if (!top.length) return true;
      const ok = top.filter((o) => cardMatches(o, e.filter) && (e.maxMv === undefined || cmcOf(o) <= e.maxMv));
      log(state, `${p.name} guarda le prime ${top.length} carte del grimorio.`, player);
      if (e.all) {
        for (const o of top) p.library.splice(p.library.indexOf(o), 1);
        p.hand.push(...ok);
        p.graveyard.push(...top.filter((o) => !ok.includes(o)));
        if (ok.length) log(state, `${p.name} prende ${ok.map((o) => o.card.name).join(', ')}.`, player);
        return true;
      }
      const rest = { ids: top.map((o) => o.id), to: e.rest };
      if (human) {
        askChoice(state, player, source, { kind: 'card', ids: ok.map((o) => o.id), zone: 'library', dest: e.dest ?? 'hand', optional: true, max: e.take, rest }, `${source.card.name}: scegli ${e.take === 1 ? 'una carta' : 'le carte'} da prendere tra le prime ${top.length}.`);
        return true;
      }
      const pick = [...ok].sort((a, b) => b.card.cmc - a.card.cmc).slice(0, e.take);
      for (const o of top) p.library.splice(p.library.indexOf(o), 1);
      for (const o of pick) (e.dest === 'battlefield' ? enterBattlefield(state, o, player) : p.hand.push(o));
      const others = top.filter((o) => !pick.includes(o));
      if (e.rest === 'bottom') p.library.push(...others);
      else p.graveyard.push(...others);
      if (pick.length) log(state, `${p.name} prende una carta.`, player);
      return true;
    }
    case 'tutor': {
      if (!e.filter && !e.dest) return false;
      const cands = lib30(state, player).filter((o) => cardMatches(o, e.filter ?? 'card') && (e.maxMv === undefined || cmcOf(o) <= e.maxMv));
      const dest = e.dest ?? 'hand';
      if (human) {
        askChoice(state, player, source, { kind: 'card', ids: cands.map((o) => o.id), zone: 'library', dest, optional: true, shuffle: true, tapped: e.tapped }, `${source.card.name}: scegli una carta dal grimorio.`);
        return true;
      }
      const best = [...cands].sort((a, b) => b.card.cmc - a.card.cmc)[0];
      if (best) p.library.splice(p.library.indexOf(best), 1);
      rng(state).shuffle(p.library);
      if (!best) return true;
      if (dest === 'hand') p.hand.push(best);
      else {
        const perm = enterBattlefield(state, best, player);
        if (e.tapped) perm.tapped = true;
      }
      log(state, `${p.name} cerca ${best.card.name} nel grimorio.`, player);
      return true;
    }
    case 'raiseDead': {
      if (e.dest !== 'battlefield') return false;
      const ok = (o: CardObject) => (e.filter === 'permanent' ? !isType(o, 'Instant') && !isType(o, 'Sorcery') : e.filter === 'creature' ? /\bCreature\b/.test(frontTypeLine(o.card)) : isType(o, e.filter.charAt(0).toUpperCase() + e.filter.slice(1)));
      const cands = p.graveyard.filter((o) => ok(o) && (e.maxPow24 === undefined || pt(o.card.power) <= e.maxPow24) && (e.maxCmc === undefined || cmcOf(o) <= e.maxCmc) && (e.minCmc === undefined || cmcOf(o) >= e.minCmc));
      if (human) {
        if (cands.length) askChoice(state, player, source, { kind: 'card', ids: cands.map((o) => o.id), zone: 'graveyard', dest: 'battlefield', optional: !!e.optional }, `${source.card.name}: scegli la carta da rimettere sul campo.`);
        return true;
      }
      const best = [...cands].sort((a, b) => b.card.cmc - a.card.cmc)[0];
      if (best) {
        p.graveyard.splice(p.graveyard.indexOf(best), 1);
        log(state, `${p.name} rimette sul campo ${best.card.name}.`, player);
        enterBattlefield(state, best, player);
      }
      return true;
    }
    case 'addMana': {
      if (e.symbols) {
        p.manaPool.push(...e.symbols);
        log(state, `${p.name} aggiunge ${e.symbols.map((s) => `{${s}}`).join('')}.`, player);
        return true;
      }
      if (!e.choice) return false;
      for (let i = 0; i < e.n; i++) {
        if (human) askChoice(state, player, source, { kind: 'color', perm: source.id, mana: true, options: e.choice as ('W' | 'U' | 'B' | 'R' | 'G')[] }, `${source.card.name}: scegli il colore del mana${e.n > 1 ? ` (${i + 1} di ${e.n})` : ''}.`);
        else p.manaPool.push(e.choice[0]);
      }
      return true;
    }
    case 'playerDiscard': {
      if (e.who !== 'each') return false;
      for (const pl of alivePlayers(state)) discardCards(state, pl.id, e.n);
      return true;
    }
    case 'pump': {
      if (!e.withFlying && !e.untilNext) return false;
      for (const x of creaturesOf(state, player)) {
        if (e.withFlying && !hasKw(x.obj, 'flying')) continue;
        if (e.untilNext) x.ntBonus = { power: e.power, toughness: e.toughness, keywords: e.keywords, until: player };
        else addTemp(x, e.power, e.toughness, e.keywords);
      }
      refreshAttachments(state);
      log(state, `Le creature di ${p.name} prendono ${e.keywords.join(', ') || `${e.power >= 0 ? '+' : ''}${e.power}/${e.toughness >= 0 ? '+' : ''}${e.toughness}`}.`, player);
      return true;
    }
    case 'custom':
      return resolveCustom(state, player, source, e, target, legal, item);
    default:
      return false;
  }
}

/** Effetti scritti per una frase precisa. */
function resolveCustom(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'custom' }, target: TargetRef | undefined, legal: () => boolean, item?: StackItem): boolean {
  const p = state.players[player];
  const tPerm = () => (target?.kind === 'perm' ? findPerm(state, target.id) : undefined);
  if (CUSTOM_TARGETS[e.id] !== undefined && !legal()) return true;
  if (resolveCustom8(state, player, source, e.id, item)) return true;
  switch (e.id) {
    case 'lifeBecomes': {
      const v = state.players[target!.id];
      v.life = e.n ?? 10;
      log(state, `I punti vita di ${v.name} diventano ${v.life}.`, player);
      break;
    }
    case 'extraTurns':
      for (let i = 0; i < (e.n ?? 1); i++) (state.extraTurns ??= []).unshift(player);
      log(state, `${p.name} giocherà ${e.n === 1 ? 'un turno extra' : `${e.n} turni extra`}.`, player);
      break;
    case 'coinTurns': {
      const r = rng(state);
      let heads = 0;
      for (let i = 0; i < (e.n ?? 5); i++) if (r.next() < 0.5) heads++;
      saveRng(state, r);
      for (let i = 0; i < heads; i++) (state.extraTurns ??= []).unshift(player);
      log(state, `${p.name} lancia ${e.n} monete: ${heads} teste, ${heads} turni extra.`, player);
      break;
    }
    case 'winIfEmptyLibrary':
      if (!p.library.length) for (const o of opponents(state, player)) loses(state, o, `${p.name} vince con ${source.card.name}`);
      break;
    case 'wrathNonlandNontoken':
      for (const x of state.battlefield.filter((b) => b.obj.id !== source.id && !isLand(b.obj) && !b.obj.token && !b.obj.isToken)) destroy(state, x);
      break;
    case 'massReanimate':
      for (const pl of state.players) {
        for (const o of pl.graveyard.filter((c) => /\bCreature\b/.test(frontTypeLine(c.card)))) {
          pl.graveyard.splice(pl.graveyard.indexOf(o), 1);
          enterBattlefield(state, o, player);
        }
      }
      log(state, `${p.name} rimette sul campo tutte le creature dei cimiteri.`, player);
      break;
    case 'permanentsGraveToHand': {
      const all = p.graveyard.filter((o) => !isType(o, 'Instant') && !isType(o, 'Sorcery'));
      for (const o of all) p.graveyard.splice(p.graveyard.indexOf(o), 1);
      p.hand.push(...all);
      log(state, `${p.name} riprende in mano ${all.length} carte permanente.`, player);
      break;
    }
    case 'smallGraveToBattlefield':
    case 'enchantGraveToBattlefield': {
      const all = p.graveyard.filter((o) => (e.id === 'enchantGraveToBattlefield' ? isType(o, 'Enchantment') : !isLand(o) && !isType(o, 'Instant') && !isType(o, 'Sorcery') && cmcOf(o) <= (e.n ?? 3)));
      for (const o of all) {
        p.graveyard.splice(p.graveyard.indexOf(o), 1);
        enterBattlefield(state, o, player);
      }
      log(state, `${p.name} rimette sul campo ${all.length} carte dal cimitero.`, player);
      break;
    }
    case 'exileAllGraveyards':
      for (const pl of state.players) {
        pl.exile.push(...pl.graveyard);
        pl.graveyard = [];
      }
      log(state, 'Tutti i cimiteri vengono esiliati.', player);
      break;
    case 'landsFromHand':
    case 'permanentsFromHand': {
      const lands = e.id === 'landsFromHand';
      const cands = p.hand.filter((o) => (lands ? isLand(o) : !isType(o, 'Instant') && !isType(o, 'Sorcery')));
      const max = lands ? 99 : e.n ?? 7;
      if (p.isHuman) {
        if (cands.length) askChoice(state, player, source, { kind: 'card', ids: cands.map((o) => o.id), zone: 'hand', dest: 'battlefield', optional: true, max, tapped: lands }, `${source.card.name}: scegli ${lands ? 'le terre' : `fino a ${max} permanenti`} da mettere sul campo.`);
        break;
      }
      for (const o of [...cands].sort((a, b) => b.card.cmc - a.card.cmc).slice(0, max)) {
        p.hand.splice(p.hand.indexOf(o), 1);
        const perm = enterBattlefield(state, o, player);
        if (lands) perm.tapped = true;
      }
      break;
    }
    case 'xenagosUlt': {
      const top = p.library.splice(0, 7);
      p.exile.push(...top);
      const ok = top.filter((o) => isLand(o) || /\bCreature\b/.test(frontTypeLine(o.card)));
      log(state, `${p.name} esilia le prime ${top.length} carte del grimorio.`, player);
      if (p.isHuman) {
        if (ok.length) askChoice(state, player, source, { kind: 'card', ids: ok.map((o) => o.id), zone: 'exile', dest: 'battlefield', optional: true, max: 99 }, `${source.card.name}: scegli le creature e le terre da mettere sul campo.`);
        break;
      }
      for (const o of ok) {
        p.exile.splice(p.exile.indexOf(o), 1);
        enterBattlefield(state, o, player);
      }
      break;
    }
    case 'tuckThird': {
      const x = tPerm();
      if (!x) break;
      const owner = state.players[x.obj.owner];
      removePermanent(state, x, 'hand');
      const i = owner.hand.indexOf(x.obj);
      if (i >= 0) {
        owner.hand.splice(i, 1);
        owner.library.splice(Math.min(2, owner.library.length), 0, x.obj);
        log(state, `${x.obj.card.name} finisce terza dall'alto nel grimorio.`, player);
      }
      break;
    }
    case 'phaseOut': {
      const x = tPerm();
      if (!x) break;
      phaseOut(state, x);
      log(state, `${nm(state, x.obj)} va fuori fase fino al prossimo turno del suo controllore.`, player);
      break;
    }
    case 'exileLibraryButOne': {
      const v = state.players[target!.id];
      const keep = v.library.pop();
      v.exile.push(...v.library);
      v.library = keep ? [keep] : [];
      log(state, `${v.name} esilia tutto il grimorio tranne l'ultima carta.`, player);
      break;
    }
    case 'edictBiggest':
      for (const o of opponents(state, player)) {
        const cs = creaturesOf(state, o.id);
        const big = Math.max(...cs.map(power));
        const victim = cs.find((c) => power(c) === big);
        if (victim) {
          log(state, `${o.name} sacrifica ${nm(state, victim.obj)}.`, o.id);
          sacrifice(state, victim);
        }
      }
      break;
    case 'loyaltyOthers':
      for (const x of state.battlefield) if (x.controller === player && x.obj.id !== source.id && isType(x.obj, 'Planeswalker')) x.loyalty = (x.loyalty ?? 0) + 1;
      break;
    case 'tezzDraw':
      drawCards(state, player, state.battlefield.filter((x) => x.controller === player && isType(x.obj, 'Artifact')).length >= 3 ? 2 : 1);
      break;
    case 'uncounterableCreatures':
      (state.uncounterable ??= []).push({ player, turn: state.turn });
      break;
    case 'endUntapLands':
      (state.delayedEnd ??= []).push({ player, untapLands: e.n ?? 2 });
      break;
    case 'gristInsects': {
      for (let guard = 0; guard < 60; guard++) {
        makeToken(state, player, 'Insetto', 1, 1, ['B', 'G'], []);
        if (!p.library.length) break;
        const milled = millCards(state, p, 1)[0];
        if (!milled) break;
        log(state, `${p.name} crea un Insetto e macina ${milled.card.name}.`, player);
        if (!hasSubtype(milled, 'Insect')) break;
        const me = findPerm(state, source.id);
        if (me) me.loyalty = (me.loyalty ?? 0) + 1;
      }
      break;
    }
    case 'vraskaSac': {
      const cands = state.battlefield.filter((x) => x.controller === player && x.obj.id !== source.id);
      if (p.isHuman) {
        if (cands.length) askChoice(state, player, source, { kind: 'sacrifice', perm: source.id, ids: cands.map((c) => c.obj.id), why: 'vraska' }, `${source.card.name}: puoi sacrificare un altro permanente per guadagnare 1 punto vita e pescare.`);
        break;
      }
      const lands = cands.filter((x) => isLand(x.obj)).length;
      const victim = cands.find((x) => x.obj.token || x.obj.isToken) ?? (lands > 6 ? cands.find((x) => isLand(x.obj)) : undefined);
      if (victim) {
        sacrifice(state, victim);
        gainLife(state, player, 1);
        drawCards(state, player, 1);
      }
      break;
    }
    default:
      return false;
  }
  return true;
}

/** Quale terra rimettere in mano: prima una base TAPpata, mai la terra rimbalzo stessa se c'è altro. */
function landReturnValue(p: Permanent, source: CardObject): number {
  let v = 0;
  if (p.obj.id === source.id) v += 10;
  if (!/\bBasic\b/.test(typeLine(p.obj))) v += 3;
  if (!p.tapped) v += 2;
  return v;
}

/** Toglie una magia dalla pila: va nel cimitero (o nella zona di comando, o in esilio se con flashback). */
export function counterItem(state: GameState, it: StackItem) {
  state.stack.splice(state.stack.indexOf(it), 1);
  state.stack = state.stack.filter((x) => (x as { splice312?: number }).splice312 !== it.id);
  log(state, `${nm(state, it.source)} viene neutralizzata.`, it.controller);
  if (it.kind !== 'spell') return;
  notePerm(state, 'counter', { obj: it.source, controller: it.controller });
  if (ITEM21) notePerm(state, 'counterBy', { obj: it.source, controller: ITEM21.controller });
  resetFace(it.source);
  it.source.bestowed = undefined;
  if (it.source.prepCopyOf !== undefined) return;
  const owner = state.players[it.source.owner];
  if (owner.lost) return;
  if (it.source.isCommander) { owner.commandZone.push(it.source); note(state, { e: 'cmdZ312', p: owner.id, o: it.source.id, c: it.source.card, cmd: true }); }
  else (it.flashback ? owner.exile : owner.graveyard).push(it.source);
}

const srcCtl28 = (state: GameState, source: CardObject): PlayerId => findPerm(state, source.id)?.controller ?? state.stack.find((x) => x.source.id === source.id)?.controller ?? source.owner;
export function dealDamage(state: GameState, source: CardObject, target: TargetRef, n: number, deathtouch = false, lifelinkController?: PlayerId) {
  if (n <= 0) return;
  if (ACT31.prevent?.(state, source, target)) return;
  if (target.kind === 'perm') {
    const tobj = findPerm(state, target.id)?.obj;
    const rl = tobj?.x11?.redir22 as unknown as { n: number; to: number; turn: number }[] | undefined;
    for (const r of rl ?? []) {
      if (r.turn !== state.turn || r.n <= 0 || n <= 0 || r.to === target.id || !findPerm(state, r.to)) continue;
      const k = Math.min(r.n, n);
      r.n -= k;
      n -= k;
      dealDamage(state, source, { kind: 'perm', id: r.to }, k, deathtouch, lifelinkController);
    }
    if (n <= 0) return;
  }
  n = damageMult9(state, source, target, n);
  if (st11(state).sh29) { n = shields29(state, source, target, n, !!COMBAT_DMG, noPrevent28(state, source, !!COMBAT_DMG) || whip31(state, target), deathtouch); if (n <= 0) return; }
  const shield = target.kind === 'player' ? state.players[target.id] : findPerm(state, target.id);
  const np28 = noPrevent28(state, source, !!COMBAT_DMG) || whip31(state, target);
  n = damage29(state, source, target, n, !!COMBAT_DMG, np28, deathtouch, lifelinkController);
  n = damage31(state, source, target, n, !!COMBAT_DMG, np28, deathtouch, lifelinkController);
  if (n <= 0) return;
  n = hydra30(state, source, target, n, np28);
  if (n <= 0) return;
  if (shield?.prevent && !np28) {
    const stop = Math.min(shield.prevent, n);
    shield.prevent -= stop;
    n -= stop;
    log(state, `Vengono prevenuti ${stop} danni di ${nm(state, source)}.`);
    prev31(state, source, target, stop);
    if (n <= 0) return;
  }
  if (!np28) { const n31 = n; n = prevent19(state, source, target, n); prev31(state, source, target, n31 - n); }
  if (n <= 0) return;
  { const b = bag(source); const dd = b.dmg22 as { turn: number; to: number[] } | undefined; const to = target.kind === 'player' ? target.id : -1; b.dmg22 = (dd && dd.turn === state.turn ? { turn: state.turn, to: [...dd.to, to] } : { turn: state.turn, to: [to] }) as never; }
  DL21 = DL21 && DL21.item === ITEM21?.id && DL21.src === source.id ? { item: DL21.item, src: source.id, n: DL21.n + n } : { item: ITEM21?.id, src: source.id, n };
  if (target.kind === 'perm' && scriptFor(source.card).dmgEx21) { const y = findPerm(state, target.id); if (y) bag(y.obj).dmgEx21 = state.turn; }
  const infect = hasKw(source, 'infect') || (target.kind === 'player' && infect30(state, target.id));
  if (target.kind === 'player' && protFrom23(state, target.id, findPerm(state, source.id)?.controller ?? state.stack.find((x) => x.source.id === source.id)?.controller ?? source.owner)) {
    log(state, `${state.players[target.id].name} ha protezione da quel giocatore: il danno è prevenuto.`);
    return;
  }
  if (target.kind === 'player' && protPl30(state, target.id, source)) { log(state, `${state.players[target.id].name} ha protezione da ${nm(state, source)}: il danno è prevenuto.`); return; }
  if (target.kind === 'player' && protAll11(state, target.id)) {
    log(state, `${state.players[target.id].name} ha protezione da tutto: il danno è prevenuto.`);
    return;
  }
  if (target.kind === 'player' && COMBAT_DMG && inkshield11(state, target.id, n)) return;
  if (target.kind === 'player' && dmgToLib30(state, target.id, n)) return;
  if (target.kind === 'player') dmgTrack11(state, target.id, n);
  if (target.kind === 'player') notePerm(state, 'dmg', { obj: source, controller: srcCtl28(state, source) }, { q: target.id, n, f: COMBAT_DMG ? 'combat' : 'noncombat' });
  if (target.kind === 'player' && COMBAT_DMG) ringHit11(state, source);
  if (target.kind === 'player' && COMBAT_DMG) combatHit12(state, source, target.id);
  if (target.kind === 'perm') brash11(state, target.id, n);
  if (target.kind === 'player') {
    const pl = state.players[target.id];
    if (!(state.damagedThisTurn ??= []).includes(pl.id)) state.damagedThisTurn.push(pl.id);
    const nl31 = noLoss31(state, pl.id);
    if (!infect && !nl31) lifeLost(state, pl.id);
    if (infect) {
      pl.poison += n;
      log(state, `${nm(state, source)} dà ${n} segnalini veleno a ${pl.name}.`);
    } else {
      if (st11(state).noLoss30 !== state.turn && !nl31) pl.life -= floor31(state, pl.id, n);
      if (pl.life < 1 && n > 0 && w9Perms(state, pl.id, (f) => !!f.life1_23).length > 0) pl.life = Math.min(Math.max(1, pl.life), pl.life + n);
      log(state, `${nm(state, source)} infligge ${n} danni a ${pl.name}.`);
    }
  } else {
    const perm = findPerm(state, target.id);
    if (!perm) return;
    if (protectedFrom(perm.obj, source)) {
      log(state, `La protezione di ${nm(state, perm.obj)} previene il danno di ${nm(state, source)}.`);
      return;
    }
    if (isCreature(perm.obj) && shieldSave15(state, perm, 'damage')) return;
    if (!np28 && damageToCounters(state, perm, n)) return;
    if (F15(perm.obj)?.phantom15) {
      log(state, `Il danno a ${nm(state, perm.obj)} è prevenuto: perde un segnalino +1/+1.`, perm.controller);
      if ((perm.counters ?? 0) > 0) perm.counters = (perm.counters ?? 0) - 1;
      return;
    }
    if (isCreature(perm.obj)) dmgTrack15(state, perm, source);
    notePerm(state, 'dmg', { obj: source, controller: srcCtl28(state, source) }, { q: perm.controller, to: perm.obj.id, toC: perm.obj.card, n, f: COMBAT_DMG ? 'combat' : 'noncombat', x: Math.max(0, n - (isCreature(perm.obj) ? Math.max(0, hasKw(source, 'deathtouch') ? Math.min(1, toughness(perm) - perm.damage) : toughness(perm) - perm.damage) : isType(perm.obj, 'Battle') ? perm.defense ?? 0 : isType(perm.obj, 'Planeswalker') ? perm.loyalty ?? 0 : n)) });
    if (isType(perm.obj, 'Battle')) {
      perm.defense = (perm.defense ?? 0) - n;
      log(state, `${nm(state, source)} infligge ${n} danni a ${nm(state, perm.obj)} (difesa ${Math.max(0, perm.defense)}).`);
      if (lifelinkController !== undefined) gainLife(state, lifelinkController, n);
      return;
    }
    if (isType(perm.obj, 'Planeswalker') && !isCreature(perm.obj)) {
      perm.loyalty = (perm.loyalty ?? 0) - n;
      log(state, `${nm(state, source)} infligge ${n} danni a ${nm(state, perm.obj)} (fedeltà ${Math.max(0, perm.loyalty)}).`);
      if (lifelinkController !== undefined) gainLife(state, lifelinkController, n);
      return;
    }
    if (infect || hasKw(source, 'wither') || wither30(state)) {
      // Infettare e avvizzire: segnalini -1/-1 invece del danno.
      minus28(state, perm, n, srcCtl28(state, source));
      if (deathtouch) perm.deathtouched = true;
      log(state, `${nm(state, source)} mette ${n} segnalini -1/-1 su ${nm(state, perm.obj)}.`);
      if (lifelinkController !== undefined) gainLife(state, lifelinkController, n);
      return;
    }
    perm.damage += n;
    if (deathtouch) perm.deathtouched = true;
    log(state, `${nm(state, source)} infligge ${n} danni a ${nm(state, perm.obj)}.`);
  }
  dmg16(state, source, target, n);
  if (lifelinkController !== undefined) gainLife(state, lifelinkController, n);
}

export function destroy(state: GameState, perm: Permanent) {
  if (hasKw(perm.obj, 'indestructible')) return;
  if (saved31(state, perm)) return;
  if (shieldSave15(state, perm, 'destroy')) return;
  if (umbraSave(state, perm)) return;
  if (regenerate(state, perm)) return;
  notePerm(state, 'dist30', perm, { q: ITEM21?.controller });
  removePermanent(state, perm, 'graveyard');
}

/**
 * Rigenerazione: usa uno scudo, oppure (finché non c'è la priorità vera) paga subito
 * un'abilità "Regenerate ~" se il controllore ha il mana.
 */
function regenerate(state: GameState, perm: Permanent): boolean {
  if (!perm.regen && !perm.obj.faceDown && scriptFor(perm.obj.card).x11?.regenSelf24) perm.regen = 1;
  if (!perm.regen && !perm.obj.token && !state.players[perm.controller].isHuman) {
    // L'IA paga subito; tu attivi la rigenerazione in risposta o durante il combattimento.
    const ab = scriptFor(perm.obj.card).activated.find((a) => a.effects.length === 1 && a.effects[0].kind === 'regenerate' && !a.tap && !a.sacrifice);
    const plan = ab && planPayment(state, perm.controller, parseCost(ab.mana));
    if (!ab || !plan) return false;
    pay(state, perm.controller, plan);
    log(state, `${state.players[perm.controller].name} paga ${ab.mana} per rigenerare ${nm(state, perm.obj)}.`, perm.controller);
    perm.regen = 1;
  }
  if (!perm.regen) return false;
  if (st11(state).noRegen19 === state.turn || perm.x11?.noRegen19 === state.turn) return false;
  perm.regen--;
  { const d31 = perm.x11?.debito31 as { p: PlayerId; t: number } | undefined; if (d31?.t === state.turn && d31.p !== perm.controller) takeControl(state, d31.p, perm); }
  perm.tapped = true;
  perm.damage = 0;
  perm.deathtouched = false;
  state.attacks = state.attacks.filter((a) => a.attacker !== perm.obj.id);
  state.blocks = state.blocks.filter((b) => b.blocker !== perm.obj.id);
  log(state, `${nm(state, perm.obj)} si rigenera.`, perm.controller);
  ACT31.regen?.(state, perm);
  notePerm(state, 'regen31', perm);
  return true;
}

export function addTemp(perm: Permanent, power: number, toughness: number, keywords: Keyword[] = []) {
  const cur = perm.tempBonus ?? { power: 0, toughness: 0, keywords: [] };
  perm.tempBonus = { power: cur.power + power, toughness: cur.toughness + toughness, keywords: [...cur.keywords, ...keywords] };
}

/** Toglie un permanente; un comandante torna nella zona di comando. */
export function removePermanent(state: GameState, perm: Permanent, to: 'graveyard' | 'exile' | 'hand') {
  const i = state.battlefield.indexOf(perm);
  if (i < 0) return;
  if (perm.attachedTo !== undefined) ATT23.set(perm.obj.id, perm.attachedTo);
  if (perm.named || perm.counters) { LASTN23.set(perm.obj.id, { ...perm.named, ...((perm.counters ?? 0) > 0 && { '+1/+1': perm.counters! }), ...((perm.counters ?? 0) < 0 && { '-1/-1': -perm.counters! }) }); if (LASTN23.size > 200) LASTN23.clear(); }
  if (to === 'graveyard' && perm.obj.x11?.exDie17 === state.turn) to = 'exile';
  // Ondata 21: segnalino finalità e "If ~ would die, exile it instead".
  if (to === 'graveyard' && isCreature(perm.obj) && ((perm.named?.finality ?? 0) > 0 || (!perm.obj.faceDown && scriptFor(perm.obj.card).dieEx21) || perm.obj.x11?.dmgEx21 === state.turn || state.x11?.morteEs31 === state.turn)) to = 'exile';
  if (to === 'graveyard' && isCreature(perm.obj) && state.battlefield.some((y) => { const k = y !== perm && !y.obj.faceDown && scriptFor(y.obj.card).oppDieEx21; return !!k && (k === 'other' || (y.controller !== perm.controller && (k === 'opp' || !perm.obj.token))); })) to = 'exile';
  if (to === 'graveyard' && dieExile29(state, perm)) to = 'exile';
  // Ondata 30: Cosmic Intervention.
  if (to === 'graveyard' && st11(state)[`cosmic30:${perm.controller}`] === state.turn) { to = 'exile'; if (!perm.obj.token && !perm.obj.isToken) (w9st(state).returnAtEnd ??= []).push({ player: perm.obj.owner, obj: perm.obj.id }); }
  if (to === 'graveyard' && eggs31(perm, state.turn)) to = 'exile';
  if (to === 'exile' && noExile31(state, perm)) return;
  ACT30.leave?.(state, perm);
  leave31(state, perm, to);
  const lib30 = to === 'graveyard' ? wouldDie30(state, perm) : undefined;
  if (lib30) to = 'hand';
  const r11 = leave11(state, perm, to);
  if (r11 === 'done') return;
  to = leave14(state, perm, r11);
  leave15(state, perm, to);
  leave29(state, perm);
  leaving30(state, perm, to);
  if (perm.obj.orig10) {
    perm.obj.card = perm.obj.orig10;
    perm.obj.orig10 = undefined;
  }
  if (perm.obj.x11?.room20) delete perm.obj.x11.room20;
  if (to === 'graveyard' && muoreEsilio31(state, perm)) to = 'exile';
  if (perm.unearthed || perm.x11?.exLv30 || (perm.obj.disturbed && to === 'graveyard')) to = 'exile';
  perm.obj.disturbed = undefined;
  state.battlefield.splice(i, 1);
  if (to === 'exile' && !perm.obj.token) EXW22.push(perm.obj.id);
  // Modulare: i segnalini passano a una tua creatura artefatto.
  if (to === 'graveyard' && scriptFor(perm.obj.card).statics.modular && (perm.counters ?? 0) > 0) {
    const heir = creaturesOf(state, perm.controller).filter((c) => isType(c.obj, 'Artifact')).sort((a, b) => permValue0(b) - permValue0(a))[0];
    if (heir) {
      addPlusCounters(state, heir, (perm.counters ?? 0) + modular312(state, perm.controller));
      log(state, `Modulare: ${nm(state, heir.obj)} prende ${perm.counters} segnalini +1/+1.`, perm.controller);
    }
  }
  backCards30(state, perm);
  // Ciò che teneva in esilio torna sul campo.
  for (const id of perm.holding ?? []) {
    for (const pl of state.players) {
      const o = pl.exile.find((x) => x.id === id);
      if (!o || pl.lost) continue;
      pl.exile.splice(pl.exile.indexOf(o), 1);
      log(state, `${o.card.name} torna sul campo.`, o.owner);
      enterBattlefield(state, o, o.owner);
    }
  }
  if (to === 'graveyard') fireTriggers(state, 'dies', [perm]);
  if (to === 'exile') { EX24 = true; try { fireTriggers(state, 'dies', [perm]); } finally { EX24 = false; } }
  dieT22(state, perm, to === 'graveyard' && isCreature(perm.obj));
  ungrant19(perm.obj);
  leave16(state, perm, to);
  if (to === 'graveyard' && isCreature(perm.obj)) fireWatchers(state, 'creatureDies', perm, undefined, perm);
  if (to === 'graveyard') fireWatchers(state, 'permDies', perm);
  if (to === 'graveyard' && isCreature(perm.obj)) fireTriggers(state, 'equippedDies', state.battlefield.filter((e) => e.attachedTo === perm.obj.id && hasSubtype(e.obj, 'Equipment')));
  // Ondata 26: "it gains 'When this creature dies, exile it'" (Rivaz of the Claw).
  if (to === 'graveyard' && perm.obj.x11?.gyEx26 && isCreature(perm.obj)) { delete perm.obj.x11.gyEx26; pushStack(state, { id: state.nextId++, kind: 'trigger', source: perm.obj, controller: perm.controller, effects: [{ kind: 'c9', id: 'exSelfGy26' } as Effect], text: 'Quando muore, esiliala.' }); }
  if (to === 'graveyard' && perm.blitzed) pushStack(state, { id: state.nextId++, kind: 'trigger', source: perm.obj, controller: perm.controller, effects: [{ kind: 'draw', n: 1 }], text: 'Lampo di guerra: quando muore, pesca una carta.' });
  if (perm.prepared) unprepare(state, perm);
  perm.obj.bestowed = undefined;
  perm.obj.reconfigured = undefined;
  perm.obj.warped = undefined;
  perm.obj.blitzed = undefined;
  perm.obj.offspringPaid = undefined;
  perm.obj.evoked = undefined;
  resetFace(perm.obj);
  const owner = state.players[perm.obj.owner];
  // Una carta a faccia in giù torna una carta normale quando lascia il campo.
  if (perm.obj.faceDown) {
    perm.obj.faceDown = undefined;
    perm.obj.token = undefined;
  }
  perm.obj.charge = undefined;
  perm.obj.level = undefined;
  afterLeave11(state, perm, to);
  afterLeave15(state);
  if (perm.obj.token || perm.obj.isToken || owner.lost) return;
  // Immortale: torna con un segnalino +1/+1 se non ne aveva.
  if (to === 'graveyard' && isCreature(perm.obj) && hasKw(perm.obj, 'undying') && (perm.counters ?? 0) <= 0 && !perm.obj.isCommander) {
    log(state, `${nm(state, perm.obj)} è immortale e torna sul campo con un segnalino +1/+1.`, perm.controller);
    const back = enterBattlefield(state, perm.obj, perm.obj.owner);
    addPlusCounters(state, back, 1);
    return;
  }
  // Persistere: torna con un segnalino -1/-1 se non ne aveva.
  if (to === 'graveyard' && isCreature(perm.obj) && hasKw(perm.obj, 'persist') && (perm.counters ?? 0) >= 0 && !perm.obj.isCommander) {
    log(state, `${nm(state, perm.obj)} persiste e torna sul campo con un segnalino -1/-1.`, perm.controller);
    const back = enterBattlefield(state, perm.obj, perm.obj.owner);
    back.counters = (back.counters ?? 0) - 1;
    return;
  }
  perm.obj.glimmer = undefined;
  // Il proprietario umano sceglie: zona di comando o la zona dove stava andando (cimitero, esilio, mano).
  if (perm.obj.isCommander && owner.isHuman) {
    const dest = to === 'graveyard' ? owner.graveyard : to === 'exile' ? owner.exile : owner.hand;
    dest.push(perm.obj);
    log(state, `${nm(state, perm.obj)} lascia il campo di battaglia.`);
    askChoice(state, owner.id, perm.obj, { kind: 'yesno', perm: perm.obj.id, why: 'cmdZone', then: to }, `${perm.obj.card.name} ha lasciato il campo: dove lo metti?`);
    return;
  }
  if (perm.obj.isCommander && to !== 'hand') {
    owner.commandZone.push(perm.obj);
    note(state, { e: 'cmdZ312', p: owner.id, o: perm.obj.id, c: perm.obj.card, cmd: true });
    log(state, `${nm(state, perm.obj)} torna nella zona di comando.`);
    return;
  }
  if (lib30 && lib30 !== 'hand') { if (lib30 === 'top') owner.library.unshift(perm.obj); else owner.library.push(perm.obj); log(state, `${nm(state, perm.obj)} torna ${lib30 === 'top' ? 'in cima al' : 'in fondo al'} grimorio.`); return; }
  const dest = to === 'graveyard' ? owner.graveyard : to === 'exile' ? owner.exile : owner.hand;
  dest.push(perm.obj);
  log(state, `${nm(state, perm.obj)} ${to === 'graveyard' ? 'muore' : to === 'exile' ? 'viene esiliata' : 'torna in mano'}.`);
}

// ————— combattimento —————

function declareAttackers(state: GameState, player: PlayerId, attacks: Attack[]) {
  attacks = ACT31.attacks?.(state, player, attacks, possibleAttackers(state, player), (x, d) => attackAllowed(state, x, d)) ?? attacks;
  const legal = new Set(possibleAttackers(state, player).map((p) => p.obj.id));
  // "Può attaccare solo se il difensore controlla un'Isola": l'IA rinuncia, a te lo diciamo.
  const bad = attacks.filter((a) => { const x = findPerm(state, a.attacker); return !!x && !attackAllowed(state, x, a.defender, a.planeswalker); });
  if (bad.length && state.players[player].isHuman) { const bp = findPerm(state, bad[0].attacker)!; throw new IllegalAction(statics(bp).attackOnlyIf ? `${bp.obj.card.name} può attaccare solo un giocatore che controlla ${statics(bp).attackOnlyIf}.` : `${bp.obj.card.name} non può attaccare quel giocatore.`); }
  attacks = attacks.filter((a) => !bad.includes(a));
  {
    const keep = alone15(state, player, attacks.map((a) => a.attacker), 'attack');
    attacks = attacks.filter((a) => keep.includes(a.attacker));
  }
  attacks = attackSet30(state, player, attacks, possibleAttackers(state, player), (x, d) => attackAllowed(state, x, d));
  const seen = new Set<number>();
  for (const a of attacks) {
    if (!legal.has(a.attacker) || seen.has(a.attacker)) throw new IllegalAction('Attaccante non valido.');
    if (a.defender === player || state.players[a.defender]?.lost !== false) throw new IllegalAction('Difensore non valido.');
    if (a.planeswalker !== undefined) {
      const pw = findPerm(state, a.planeswalker);
      const okPw = !!pw && pw.controller === a.defender && isType(pw.obj, 'Planeswalker');
      const okBattle = !!pw && isType(pw.obj, 'Battle') && pw.protector === a.defender && a.defender !== player;
      if (!okPw && !okBattle) throw new IllegalAction('Bersaglio dell\'attacco non valido.');
    }
    seen.add(a.attacker);
  }
  for (const p of possibleAttackers(state, player)) {
    if (mustAttack(p) && !seen.has(p.obj.id) && canAttack30(state, p, (d) => attackAllowed(state, p, d))) throw new IllegalAction(`${p.obj.card.name} deve attaccare se può.`);
  }
  const lim27 = limitAttacks(state, attacks);
  if (lim27.over !== undefined && state.players[player].isHuman) throw new IllegalAction(`Troppe creature attaccano ${state.players[lim27.over].name}: un suo permanente ne limita il numero.`);
  attacks = attackPay30(state, player, attackTax9(state, player, lim27.ok));
  attacks = ACT31.pay?.(state, player, attacks) ?? attacks;
  attacksCheck11(state, player, attacks);
  state.attacks = attacks;
  refreshAttachments(state);
  emptyPools(state);
  if (!attacks.length) {
    state.step = 'main2';
    main2_21(state);
    return;
  }
  attacked11(state, player, attacks);
  attacked30(state, player, attacks);
  attacked312(state, player);
  for (const a of attacks) {
    const perm = findPerm(state, a.attacker)!;
    if (!hasKw(perm.obj, 'vigilance')) {
      perm.tapped = true;
      fireTriggers(state, 'becomesTapped', [perm]);
      tapped20(state, perm);
    }
  }
  const byDef = new Map<PlayerId, string[]>();
  for (const a of attacks) byDef.set(a.defender, [...(byDef.get(a.defender) ?? []), findPerm(state, a.attacker)!.obj.card.name]);
  for (const [d, names] of byDef) log(state, `${state.players[player].name} attacca ${state.players[d].name} con ${names.join(', ')}.`, player);
  // Mentore: un segnalino +1/+1 su un'altra creatura attaccante con forza minore.
  for (const a of attacks) {
    const m = findPerm(state, a.attacker)!;
    if (!hasKw(m.obj, 'mentor')) continue;
    const pupil = attacks.map((x) => findPerm(state, x.attacker)!).filter((x) => x !== m && power(x) < power(m)).sort((x, y) => power(y) - power(x))[0];
    if (pupil) {
      addPlusCounters(state, pupil, 1);
      notePerm(state, 'mentor31', m, { to: pupil.obj.id, toC: pupil.obj.card, q: player });
      log(state, `Mentore: ${nm(state, pupil.obj)} prende un segnalino +1/+1.`, player);
    }
  }
  // Grido di battaglia: le altre creature attaccanti prendono +1/+0.
  for (const a of attacks) {
    const c = findPerm(state, a.attacker)!;
    if (!hasKw(c.obj, 'battle cry')) continue;
    for (const o of attacks) if (o !== a) addTemp(findPerm(state, o.attacker)!, 1, 0);
    log(state, `Grido di battaglia di ${nm(state, c.obj)}: le altre attaccanti prendono +1/+0.`, player);
  }
  // Esaltato: una creatura che attacca da sola prende +1/+1 per ogni istanza.
  if (attacks.length === 1) {
    const n = state.battlefield.filter((x) => x.controller === player && hasKw(x.obj, 'exalted')).length;
    if (n) {
      addTemp(findPerm(state, attacks[0].attacker)!, n, n);
      log(state, `Esaltato: ${findPerm(state, attacks[0].attacker)!.obj.card.name} prende +${n}/+${n}.`, player);
    }
  }
  // I difensori bloccano in ordine di turno.
  const n = state.players.length;
  state.pendingBlockers = [];
  for (let i = 1; i < n; i++) {
    const d = (player + i) % n;
    if (byDef.has(d)) state.pendingBlockers.push(d);
  }
  state.blocks = [];
  state.step = 'block';
  state.waitingFor = state.pendingBlockers[0];
  // Prima dei bloccanti, chi vuole può giocare istantanei.
  state.combatWindow = { stage: 'attackers', passed: [] };
  state.blockersWindowDone = false;
  fireTriggers(state, 'attacks', attacks.map((a) => findPerm(state, a.attacker)!));
  attack16(state, attacks);
  for (const a of attacks) {
    const x = findPerm(state, a.attacker)!;
    fireWatchers(state, 'creatureAttacks', x, a.defender);
    fireTriggers(state, 'enchantedAttacks', state.battlefield.filter((e) => e.attachedTo === x.obj.id && hasSubtype(e.obj, 'Aura')), undefined, a.defender);
    fireTriggers(state, 'equippedAttacks', state.battlefield.filter((e) => e.attachedTo === x.obj.id && hasSubtype(e.obj, 'Equipment')), undefined, a.defender);
  }
  // Ondata 28: "one or more Merfolk you control attack a player": un evento per giocatore e per tipo.
  for (const d of new Set(attacks.map((a) => a.defender))) {
    const xs = attacks.filter((a) => a.defender === d).map((a) => findPerm(state, a.attacker)).filter((x): x is Permanent => !!x);
    attackPlayer28(state, player, d, xs);
  }
  for (const d of new Set(attacks.map((a) => a.defender))) fireTriggers(state, 'enchantedAttacked', state.battlefield.filter((e) => e.enchantedPlayer === d), undefined, d);
}

function declareBlockers(state: GameState, player: PlayerId, blocks0: Block[]) {
  let blocks = blockSet30(state, player, blockReqs15(state, player, blockReqs14(state, player, blocks0)));
  blocks = TSELF31.blocks?.(state, player, blocks) ?? blocks;
  {
    const keep = alone15(state, player, [...new Set(blocks.map((b) => b.blocker))], 'block');
    blocks = blocks.filter((b) => keep.includes(b.blocker));
  }
  const used = new Set<number>();
  for (const b of blocks) {
    const blocker = findPerm(state, b.blocker);
    const attacker = findPerm(state, b.attacker);
    const atk = state.attacks.find((a) => a.attacker === b.attacker);
    if (!blocker || !attacker || !atk || atk.defender !== player || blocker.controller !== player) throw new IllegalAction('Blocco non valido.');
    const times = blocks.filter((x) => x.blocker === b.blocker).length;
    const extra = Number(X11OF(blocker.obj)?.blockExtra14 ?? 0) + (blocker.x11?.blkX20t === state.turn ? Number(blocker.x11.blkX20 ?? 0) : 0) + blockExtra30(state, blocker);
    if ((used.has(b.blocker) && times > 1 + extra) || blocks.filter((x) => x.blocker === b.blocker && x.attacker === b.attacker).length > 1 || !canBlock(blocker, attacker, state)) throw new IllegalAction(`${blocker.obj.card.name} non può bloccare ${attacker.obj.card.name}.`);
    used.add(b.blocker);
  }
  // Minaccia: servono almeno due bloccanti.
  for (const a of state.attacks.filter((x) => x.defender === player)) {
    const n = blocks.filter((b) => b.attacker === a.attacker).length;
    const atk = findPerm(state, a.attacker);
    if (!atk) continue;
    if (n === 1 && hasKw(atk.obj, 'menace')) throw new IllegalAction(`${atk.obj.card.name} ha minaccia: servono almeno due bloccanti.`);
    const maxB = statics(atk).maxBlockers;
    if (maxB && n > maxB) throw new IllegalAction(`${nm(state, atk.obj)} non può essere bloccata da più di una creatura.`);
  }
  ACT31.payBlk?.(state, player, blocks);
  state.blocks.push(...blocks);
  blocked30(state, blocks);
  // "As long as it's not blocking" (The Muckslinger Gang): i bonus si ricalcolano subito, prima del danno.
  refreshAttachments(state);
  // Fiancheggiare: chi blocca una creatura con fiancheggiare (senza averlo) prende -1/-1.
  for (const b of blocks) {
    const atk = findPerm(state, b.attacker)!;
    const bl = findPerm(state, b.blocker)!;
    if (hasKw(atk.obj, 'flanking') && !hasKw(bl.obj, 'flanking')) {
      addTemp(bl, -1, -1);
      log(state, `Fiancheggiare: ${nm(state, bl.obj)} prende -1/-1.`, player);
    }
  }
  // Bushido: chi blocca o viene bloccato prende +N/+N.
  const bushidoed = new Set<number>();
  for (const b of blocks) {
    for (const id of [b.blocker, b.attacker]) {
      const perm = findPerm(state, id)!;
      const n = statics(perm).bushido;
      if (n && !bushidoed.has(id)) {
        bushidoed.add(id);
        addTemp(perm, n, n);
        log(state, `Bushido: ${nm(state, perm.obj)} prende +${n}/+${n}.`, perm.controller);
      }
    }
  }
  for (const b of blocks) log(state, `${findPerm(state, b.blocker)!.obj.card.name} blocca ${findPerm(state, b.attacker)!.obj.card.name}.`, player);
  blocked12(state, player, blocks);
  blocked14(state, blocks);
  blocked15(state, blocks);
  for (const a of state.attacks) { const x = a.defender === player && !blocks.some((b) => b.attacker === a.attacker) ? findPerm(state, a.attacker) : undefined; if (x) notePerm(state, 'unblk', x, { q: player }); }
  fireTriggers(state, 'unblocked18', state.attacks.filter((a) => a.defender === player && !blocks.some((b) => b.attacker === a.attacker)).map((a) => findPerm(state, a.attacker)).filter((x): x is Permanent => !!x));
  { const un = state.attacks.filter((a) => a.defender === player && a.planeswalker === undefined && !blocks.some((b) => b.attacker === a.attacker)).map((a) => findPerm(state, a.attacker)).filter((x): x is Permanent => !!x && x.controller !== player);
    if (un.length) for (const w of state.battlefield.filter((x) => x.controller === player && !x.obj.token)) for (const t of scriptFor(w.obj.card).triggers) if (t.event === 'unblkYou23') pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, subject: w.obj.id, subjectPlayer: un[0].controller, ...(!t.supported && { unsupported: true }) }); }
  state.pendingBlockers.shift();
  // settle() passa al prossimo difensore o risolve il combattimento.
}

function resolveCombat(state: GameState) {
  const hasFirst = (p: Permanent) => hasKw(p.obj, 'first strike') || hasKw(p.obj, 'double strike');
  const hasRegular = (p: Permanent) => !hasKw(p.obj, 'first strike') || hasKw(p.obj, 'double strike');
  const anyFirst = state.battlefield.some((p) => hasFirst(p) && (state.attacks.some((a) => a.attacker === p.obj.id) || state.blocks.some((b) => b.blocker === p.obj.id)));
  COMBAT_DMG = true;
  if (anyFirst) {
    combatDamageStep(state, hasFirst);
    applyLethalDamage(state);
  }
  combatDamageStep(state, hasRegular);
  COMBAT_DMG = false;
  eoc17(state);
  fireTriggers(state, 'eoc21', [...state.battlefield]);
  tick29(state, 'eoc');
}

function combatDamageStep(state: GameState, strikes: (p: Permanent) => boolean) {
  if (state.preventCombatTurn === state.turn && !noPrevent28(state, { id: -1 } as CardObject, true)) return;
  CD10 = [];
  try {
    combatDamageStep0(state, strikes);
  } finally {
    const hits = CD10;
    CD10 = undefined;
    oneOrMoreCombat10(state, hits);
  }
}

/** Chiede al giocatore umano l'ordine dei bloccanti per ogni sua creatura bloccata da due o più creature. */
function askDmgOrder21(state: GameState): boolean {
  for (const a of state.attacks) {
    const atk = findPerm(state, a.attacker);
    if (!atk || !state.players[atk.controller].isHuman || atk.x11?.dmgOrd21T === state.turn) continue;
    const bl = state.blocks.filter((b) => b.attacker === a.attacker).map((b) => findPerm(state, b.blocker)).filter((x): x is Permanent => !!x);
    if (bl.length < 2 || power(atk) <= 0) continue;
    bag(atk).dmgOrd21T = state.turn;
    askOpt10(state, atk.controller, atk.obj, { why: 'dmgOrd21', options: bl.map((x) => nm(state, x.obj)), min: bl.length, max: bl.length, ai: bl.map((_, i) => i), ids: bl.map((x) => x.obj.id) }, `scegli in che ordine assegnare il danno ai bloccanti (la prima riceve danno letale per prima, il resto passa alla successiva).`);
    return true;
  }
  return false;
}

function combatDamageStep0(state: GameState, strikes: (p: Permanent) => boolean) {
  // Chi blocca più creature divide il suo danno tra loro (letale al primo, poi al successivo).
  const left = new Map<number, number>();
  const blockDmg = (bl: Permanent, atk: Permanent): number => {
    if (state.blocks.filter((b) => b.blocker === bl.obj.id).length < 2) return cdPow21(state, bl);
    const have = left.get(bl.obj.id) ?? cdPow21(state, bl);
    const rest = state.blocks.filter((b) => b.blocker === bl.obj.id).map((b) => b.attacker);
    const last = rest[rest.length - 1] === atk.obj.id;
    const need = hasKw(bl.obj, 'deathtouch') ? 1 : Math.max(0, toughness(atk) - atk.damage);
    const give = last ? have : Math.min(have, need);
    left.set(bl.obj.id, have - give);
    return give;
  };
  for (const a of state.attacks) {
    const atk = findPerm(state, a.attacker);
    const blockers = state.blocks.filter((b) => b.attacker === a.attacker).map((b) => findPerm(state, b.blocker)).filter((x): x is Permanent => !!x);
    // Ordine scelto dal giocatore (askDmgOrder21).
    const ord = atk?.x11?.dmgOrd21T === state.turn ? String(atk.x11.dmgOrd21 ?? '').split(',').map(Number) : [];
    if (ord.length) blockers.sort((x, y) => (ord.indexOf(x.obj.id) + 1 || 99) - (ord.indexOf(y.obj.id) + 1 || 99));
    const wasBlocked = state.blocks.some((b) => b.attacker === a.attacker);
    // I bloccanti colpiscono l'attaccante.
    if (atk) {
      for (const bl of blockers) if (strikes(bl) && atk.x11?.noCombatDmg !== state.turn && bl.x11?.noCombatDmg !== state.turn) dealDamage(state, bl.obj, { kind: 'perm', id: atk.obj.id }, blockDmg(bl, atk), hasKw(bl.obj, 'deathtouch'), hasKw(bl.obj, 'lifelink') ? bl.controller : undefined);
    }
    if (!atk || !strikes(atk)) continue;
    if (atk.x11?.noCombatDmg === state.turn) continue;
    let dmg = cdPow21(state, atk);
    const dt = hasKw(atk.obj, 'deathtouch');
    const ll = hasKw(atk.obj, 'lifelink') ? atk.controller : undefined;
    // Attacco a un planeswalker: il danno va a lui (se c'è ancora).
    const pw = a.planeswalker !== undefined ? findPerm(state, a.planeswalker) : undefined;
    if (!wasBlocked || atk.x11?.unblockedDmg15 === state.turn) {
      const over312 = pw ? overPw312(atk, pw, dmg, dt) : 0;
      if (over312) { dmg -= over312; dealCombatToPlayer(state, atk, a.defender, over312, ll); }
      if (pw) dealDamage(state, atk.obj, { kind: 'perm', id: pw.obj.id }, dmg, dt, ll);
      else if (a.planeswalker === undefined) dealCombatToPlayer(state, atk, a.defender, dmg, ll);
      continue;
    }
    // Ondata 23: fasciare (banding). Se blocca una creatura con fasciare, il difensore divide il danno tra i bloccanti
    // (lo assegna tutto alla creatura che lo regge meglio, senza eccesso al giocatore).
    if (blockers.length > 1 && (blockers.some((b) => hasKw(b.obj, 'banding') && b.controller !== atk.controller) || bands31(state, blockers, atk))) {
      const left0 = (b: Permanent) => (hasKw(b.obj, 'indestructible') ? 1e6 : dt ? 0 : toughness(b) - b.damage);
      const sorted = [...blockers].sort((x, y) => left0(y) - left0(x) || cmcOf(x.obj) - cmcOf(y.obj));
      const best = sorted[0].obj && left0(sorted[0]) > dmg ? sorted[0] : [...blockers].sort((x, y) => cmcOf(x.obj) - cmcOf(y.obj) || power(x) - power(y))[0];
      dealDamage(state, atk.obj, { kind: 'perm', id: best.obj.id }, dmg, dt, ll);
      continue;
    }
    // Danno ai bloccanti in ordine: letale a ciascuno, il resto (con travolgere) al giocatore.
    for (const bl of blockers) {
      if (dmg <= 0) break;
      const lethal = dt ? 1 : Math.max(0, toughness(bl) - bl.damage);
      const give = blockers.indexOf(bl) === blockers.length - 1 && !hasKw(atk.obj, 'trample') ? dmg : Math.min(dmg, lethal);
      dealDamage(state, atk.obj, { kind: 'perm', id: bl.obj.id }, give, dt, ll);
      dmg -= give;
    }
    if (dmg > 0 && hasKw(atk.obj, 'trample')) {
      const over312 = pw ? overPw312(atk, pw, dmg, dt) : 0;
      if (over312) { dmg -= over312; dealCombatToPlayer(state, atk, a.defender, over312, ll); }
      if (pw) dealDamage(state, atk.obj, { kind: 'perm', id: pw.obj.id }, dmg, dt, ll);
      else if (a.planeswalker === undefined) dealCombatToPlayer(state, atk, a.defender, dmg, ll);
    }
  }
}

function dealCombatToPlayer(state: GameState, atk: Permanent, defender: PlayerId, n: number, lifelink?: PlayerId) {
  dealDamage(state, atk.obj, { kind: 'player', id: defender }, n, false, lifelink);
  if (n > 0) CD10?.push({ atk, defender, n });
  if (n > 0) {
    AMT17 = n;
    try {
      fireTriggers(state, 'combatDamagePlayer', [atk], undefined, defender);
    } finally {
      AMT17 = undefined;
    }
  }
  if (n > 0) {
    const before = state.stack.length;
    fireTriggers(state, 'equippedCombatDamage', state.battlefield.filter((e) => e.attachedTo === atk.obj.id && (hasSubtype(e.obj, 'Equipment') || hasSubtype(e.obj, 'Aura'))), undefined, defender);
    for (const it of state.stack.slice(before)) it.amount = n;
  }
  if (n > 0) fireWatchers(state, 'creatureCombatDamage', atk, defender, undefined, n);
  const renown = statics(atk).renown ?? (renown30(state, atk) || undefined);
  if (n > 0 && renown && !atk.renowned && !atk.obj.token) {
    atk.renowned = true;
    notePerm(state, 'renown', atk);
    addPlusCounters(state, atk, renown);
    log(state, `${nm(state, atk.obj)} diventa famosa (+${renown} segnalini +1/+1).`, atk.controller);
  }
  // Ondata 26: "Whenever a creature you control with toxic deals combat damage to a player, that player gets an additional poison counter" (Necrogen Rotpriest).
  const tx0 = toxicOf(atk);
  const toxic = halveOpp25(state, atk.controller, tx0 ? tx0 + w9Perms(state, atk.controller, (f) => !!f.toxPlus26).length : 0);
  if (n > 0 && toxic) {
    state.players[defender].poison += toxic;
    log(state, `Tossico: ${state.players[defender].name} prende ${toxic} segnalini veleno.`);
  }
  if (n > 0 && state.monarch === defender && atk.controller !== defender) {
    if (!noMon31(state, atk.controller)) state.monarch = atk.controller;
    note(state, { e: 'monarch', p: atk.controller });
    log(state, `${state.players[atk.controller].name} diventa il monarca.`, atk.controller);
  }
  if (atk.obj.isCommander && n > 0) {
    const d = state.players[defender];
    d.commanderDamage[atk.obj.id] = (d.commanderDamage[atk.obj.id] ?? 0) + n;
  }
}

function applyLethalDamage(state: GameState) {
  for (const perm of [...state.battlefield]) {
    if (!isCreature(perm.obj)) continue;
    if (toughness(perm) <= 0 || (perm.damage > 0 && (perm.damage >= (lethal30(state, perm) || toughness(perm)) || perm.deathtouched))) {
      if (toughness(perm) > 0 && hasKw(perm.obj, 'indestructible')) continue;
      if (toughness(perm) > 0 && (noLethal31(state, perm) || saved31(state, perm))) continue;
      if (toughness(perm) > 0 && umbraSave(state, perm)) continue;
      if (toughness(perm) > 0 && regenerate(state, perm)) continue;
      removePermanent(state, perm, 'graveyard');
    }
  }
}

// ————— azioni basate sullo stato —————

/** Ondata 20: il controllo preso "for as long as …" finisce quando la condizione non vale più. */
/** Ondata 22: Imminente: a ogni tua sottofase finale togli un segnalino tempo; senza segnalini torna una creatura. */
function impend22(state: GameState, player: PlayerId) {
  for (const x of state.battlefield) {
    if (x.controller !== player || !x.obj.x11?.impend22) continue;
    const n = Math.max(0, (x.named?.time ?? 0) - 1);
    (x.named ??= {}).time = n;
    if (n === 0) {
      delete x.obj.x11.tl;
      delete x.obj.x11.impend22;
      x.enteredTurn = Math.min(x.enteredTurn, state.turn);
      log(state, `${x.obj.card.name} non ha più segnalini tempo: ora è una creatura.`, player);
    } else log(state, `${x.obj.card.name}: tolto un segnalino tempo (ne restano ${n}).`, player);
  }
}

/** Ondata 22: bonus "for as long as ~ remains tapped". */
function tp22Check(state: GameState) {
  for (const x of state.battlefield) {
    const ls = x.x11?.tp22 as { src: number; p: number; t: number; kw: string }[] | undefined;
    if (!ls?.length) continue;
    const keep = ls.filter((l) => findPerm(state, l.src)?.tapped);
    for (const l of ls.filter((y) => !keep.includes(y))) {
      const cur = x.tempBonus ?? { power: 0, toughness: 0, keywords: [] };
      const kws = [...cur.keywords];
      if (l.kw && kws.includes(l.kw as Keyword)) kws.splice(kws.indexOf(l.kw as Keyword), 1);
      x.tempBonus = { power: cur.power - l.p, toughness: cur.toughness - l.t, keywords: kws };
    }
    x.x11!.tp22 = keep;
  }
}

/** Ondata 22: "Whenever ~ becomes (un)attached …" e "Whenever an Aura becomes attached to ~". */
function att22Check(state: GameState) {
  noteUntaps29(state);
  for (const x of state.battlefield) {
    const was = x.x11?.att22 as number | undefined;
    const now = x.attachedTo;
    if (was === now) continue;
    (x.x11 ??= {}).att22 = now;
    if (x.obj.token) continue;
    const ts = scriptFor(x.obj.card).triggers;
    const push = (t: Trigger, subject: number) => pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: t.effects, text: triggerText(t), subject });
    if (was !== undefined) for (const t of ts.filter((y) => y.event === 'unatt22')) push(t, was);
    const host = now !== undefined ? findPerm(state, now) : undefined;
    if (host) notePerm(state, 'attach', x, { to: host.obj.id, toC: host.obj.card, q: host.controller });
    if (host && isCreature(host.obj)) for (const t of ts.filter((y) => y.event === 'att22')) push(t, host.obj.id);
    if (host && !host.obj.token && hasSubtype(x.obj, 'Aura')) for (const t of scriptFor(host.obj.card).triggers.filter((y) => y.event === 'auraAtt22')) pushStack(state, { id: state.nextId++, kind: 'trigger', source: host.obj, controller: host.controller, effects: t.effects, text: triggerText(t), subject: x.obj.id });
  }
}

function ctl20Check(state: GameState) {
  tp22Check(state);
  att22Check(state);
  for (const x of state.battlefield) {
    const c = x.x11?.ctl20 as { src: number; ctl: PlayerId; back: PlayerId; how: string } | undefined;
    if (!c) continue;
    const src = findPerm(state, c.src);
    const keep = c.how.startsWith('ctr:') ? (c.how === 'ctr:shield' ? Number(x.x11?.shield15 ?? 0) : x.named?.[c.how.slice(4)] ?? 0) > 0 && x.controller === c.ctl : !!src && (c.how === 'bf' || src.controller === c.ctl) && (c.how !== 'ctlTap' || src.tapped) && x.controller === c.ctl;
    if (keep) continue;
    delete x.x11!.ctl20;
    if (x.controller === c.ctl && !state.players[c.back].lost) {
      x.controller = c.back;
      state.attacks = state.attacks.filter((a) => a.attacker !== x.obj.id);
      state.blocks = state.blocks.filter((b) => b.blocker !== x.obj.id);
      log(state, `${nm(state, x.obj)} torna sotto il controllo di ${state.players[c.back].name}.`, c.back);
    }
  }
}

export function checkStateBased(state: GameState) {
  ST11 = state;
  BATCH23++;
  stateTrig23(state);
  sba31(state);
  tick30(state, 'sba');
  ctl20Check(state);
  for (const x of state.battlefield) { const g = x.x11?.goad as { src23?: number } | undefined; if (g?.src23 && !state.battlefield.some((b) => b.obj.id === g.src23)) delete x.x11!.goad; }
  lifeLock11(state);
  lockLife30(state);
  playerCounters30(state);
  lifeWatch9(state);
  refreshAttachments(state);
  // Ascendere: con dieci permanenti si ottiene la benedizione della città.
  for (const pl of state.players) {
    if (pl.blessing || pl.lost) continue;
    if (state.battlefield.some((x) => x.controller === pl.id && hasKw(x.obj, 'ascend')) && state.battlefield.filter((x) => x.controller === pl.id).length >= 10) {
      pl.blessing = true;
      log(state, `${pl.name} ottiene la benedizione della città.`, pl.id);
    }
  }
  for (const perm of [...state.battlefield]) {
    if (isType(perm.obj, 'Planeswalker') && !isCreature(perm.obj) && (perm.loyalty ?? 0) <= 0 && !pwStay30(state, perm)) {
      log(state, `${nm(state, perm.obj)} non ha più fedeltà.`, perm.controller);
      removePermanent(state, perm, 'graveyard');
    }
    if (isType(perm.obj, 'Battle') && (perm.defense ?? 0) <= 0) defeatBattle(state, perm);
    const noLand = perm.obj.token ? undefined : scriptFor(perm.obj.card).statics.sacNoLand;
    if (noLand && !state.battlefield.some((x) => x.controller === perm.controller && new RegExp(`\\b${noLand}\\b`).test(typeLine(x.obj))) && !state.stack.some((it) => it.source === perm.obj && it.text.startsWith('Nessun'))) {
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: perm.obj, controller: perm.controller, effects: [{ kind: 'sacrificeSelf' }], text: `Nessun ${noLand}: si sacrifica.` });
    }
    const fin = scriptFor(perm.obj.card).sagaFinal;
    if (fin && (perm.lore ?? 0) >= fin && !state.stack.some((it) => it.source === perm.obj) && findPerm(state, perm.obj.id)) {
      log(state, `${nm(state, perm.obj)} ha finito i capitoli.`, perm.controller);
      sacrifice(state, perm);
    }
  }
  applyLethalDamage(state);
  legendRule(state);
  refreshAttachments(state);
  for (const p of state.players) {
    if (p.lost) continue;
    let reason: string | undefined;
    if (p.labWin) {
      p.labWin = undefined;
      p.drewFromEmpty = false;
      for (const o of opponents(state, p.id)) loses(state, o, `${p.name} vince pescando da un grimorio vuoto`);
      continue;
    }
    if (p.life <= 0) reason = 'punti vita a zero';
    else if (p.drewFromEmpty) reason = 'ha pescato da un grimorio vuoto';
    else if (Object.values(p.commanderDamage).some((d) => d >= COMMANDER_DAMAGE_TO_LOSE)) reason = '21 danni da un comandante';
    else if (p.poison >= POISON_TO_LOSE) reason = '10 segnalini veleno';
    if (reason) loses(state, p, reason);
  }
  const alive = alivePlayers(state);
  if (alive.length <= 1) {
    state.step = 'gameOver';
    state.winner = alive[0]?.id;
    if (alive[0]) log(state, `${alive[0].name} vince la partita!`);
    return;
  }
}

/** Battaglia sconfitta: va in esilio e chi la controlla la lancia trasformata senza pagarla. */
function defeatBattle(state: GameState, perm: Permanent) {
  const ctl = perm.controller;
  log(state, `${nm(state, perm.obj)} è sconfitta.`, ctl);
  removePermanent(state, perm, 'exile');
  const owner = state.players[perm.obj.owner];
  const i = owner.exile.indexOf(perm.obj);
  if (i < 0 || !backFace(perm.obj.card) || state.players[ctl].lost) return;
  owner.exile.splice(i, 1);
  flipObj(perm.obj);
  log(state, `${state.players[ctl].name} lancia ${perm.obj.card.name} senza pagarne il costo.`, ctl);
  pushStack(state, { id: state.nextId++, kind: 'spell', source: perm.obj, controller: ctl, effects: [], text: perm.obj.card.oracleText });
  countCast(state, ctl, perm.obj);
}

function loses(state: GameState, p: PlayerState, reason: string) {
  if (noLose23(state, p.id)) return;
  // Ondata 30: Stunning Reversal.
  if (st11(state)[`salva30:${p.id}`] === state.turn) { delete st11(state)[`salva30:${p.id}`]; log(state, `${p.name} non perde: pesca sette carte e va a 1 punto vita.`, p.id); p.drewFromEmpty = false; drawCards(state, p.id, 7); p.life = 1; return; }
  if (reason === 'punti vita a zero' && endure31(state, p.id)) return;
  if (noLose30(state, p, reason === 'punti vita a zero')) return;
  if (ACT31.noLose?.(state, p.id)) return;
  p.lost = true;
  p.lostReason = reason;
  log(state, `${p.name} perde la partita (${reason}).`, p.id);
  // I suoi permanenti lasciano la partita.
  state.battlefield = state.battlefield.filter((perm) => perm.controller !== p.id && perm.obj.owner !== p.id);
  // Le battaglie che proteggeva passano a un altro avversario.
  for (const b of state.battlefield.filter((x) => x.protector === p.id)) b.protector = opponents(state, b.controller).find((o) => o.id !== p.id && !o.lost)?.id;
  state.attacks = state.attacks.filter((a) => a.defender !== p.id && findPerm(state, a.attacker));
  if (state.monarch === p.id) state.monarch = state.players[state.active].lost ? undefined : state.active;
  note(state, { e: 'perde31', p: p.id });
}

export function winnerName(state: GameState): string | undefined {
  return state.winner === undefined ? undefined : state.players[state.winner].name;
}

/** Valore delle carte dal costo, per l'IA. */
export function cmcOf(o: CardObject): number {
  return o.card.cmc;
}

// ————— ondata 8 —————

/** Una pedina che copia una carta (Prole, Myriad): stesse abilità, forza/costituzione a scelta. */
/** Costo aggiuntivo "sacrifica una creatura" (o "un artefatto o una creatura"). */
export function additionalSacrifice(state: GameState, player: PlayerId, obj: CardObject): Permanent[] {
  const f = scriptFor(obj.card).sacrificeFilter;
  return state.battlefield.filter((x) => x.controller === player && (f === 'artifact' ? isType(x.obj, 'Artifact') : f === 'land' ? isLand(x.obj) : f === 'artifact or creature' ? isCreature(x.obj) || isType(x.obj, 'Artifact') : isCreature(x.obj)));
}

/** Patteggiare: un tuo artefatto, incantesimo o pedina. */
export function bargainCandidates(state: GameState, player: PlayerId, obj?: CardObject): Permanent[] {
  const sp = obj ? scriptFor(obj.card).bargainSpec21 : undefined;
  const bk = obj ? scriptFor(obj.card).bargainKind21 : undefined;
  if (bk && sp) {
    const hand = state.players[player].hand.filter((o) => o !== obj && castSpec16(o, sp)).map((o) => ({ obj: o, controller: player }) as Permanent);
    return bk === 'reveal' ? hand : [...state.battlefield.filter((x) => x.controller === player && permSpec18(x, sp)), ...hand];
  }
  if (sp) return state.battlefield.filter((x) => x.controller === player && permSpec18(x, sp));
  return state.battlefield.filter((x) => x.controller === player && (isType(x.obj, 'Artifact') || isType(x.obj, 'Enchantment') || !!x.obj.token || !!x.obj.isToken));
}

/** Vittima N: tue creature con forza N o più. */
export function casualtyCandidates(state: GameState, player: PlayerId, obj: CardObject): Permanent[] {
  const n = scriptFor(obj.card).casualty;
  return n ? creaturesOf(state, player).filter((c) => power(c) >= n) : [];
}

/** Bagliore: quanti colori diversi di mana paga questo piano (al meglio). */
/** Ondata 23: i colori del mana speso per lanciare una magia (per "If {R} was spent to cast ~"). */
function spentColors23(state: GameState, player: PlayerId, plan: PaymentPlan, cost: ReturnType<typeof costOf>): string {
  const pool = state.players[player].manaPool;
  const got: string[] = plan.pool.map((i) => String(pool[i]));
  const multi: string[][] = [];
  for (const perm of plan.tap) { const o = manaChoices(state, player, perm).map(String); if (o.length === 1) got.push(o[0]); else if (o.length) multi.push(o); }
  const have = [...got];
  for (const pip of cost.pips.map((p) => p.map(String))) {
    const i = have.findIndex((c) => pip.includes(c));
    if (i >= 0) { have.splice(i, 1); continue; }
    const j = multi.findIndex((o) => o.some((c) => pip.includes(c)));
    if (j >= 0) { got.push(multi[j].find((c) => pip.includes(c))!); multi.splice(j, 1); }
  }
  return got.join('');
}
function colorsInPlan(state: GameState, player: PlayerId, plan: PaymentPlan): number {
  const got = new Set<string>();
  const pool = state.players[player].manaPool;
  for (const i of plan.pool) if (pool[i] !== 'C') got.add(pool[i]);
  const options = plan.tap.map((perm) => manaChoices(state, player, perm).filter((c) => c !== 'C'));
  for (const o of options.filter((x) => x.length === 1)) got.add(o[0]);
  for (const o of options.filter((x) => x.length > 1)) {
    const fresh = o.find((c) => !got.has(c));
    if (fresh) got.add(fresh);
  }
  return got.size;
}

/** Fine turno: Lampo di guerra si sacrifica, Curvatura va in esilio (e si potrà rilanciare). */
function endStepWave8(state: GameState, player: PlayerId) {
  for (const perm of state.battlefield.filter((x) => x.blitzed && x.controller === player)) {
    log(state, `${nm(state, perm.obj)} si sacrifica (lampo di guerra).`, player);
    sacrifice(state, perm);
  }
  for (const perm of state.battlefield.filter((x) => x.warped)) {
    const o = perm.obj;
    removePermanent(state, perm, 'exile');
    if (state.players[o.owner].exile.includes(o)) {
      (state.warped ??= []).push({ player: o.owner, obj: o.id, turn: state.turn });
      log(state, `${o.card.name} va in esilio (curvatura): si potrà lanciare da un prossimo turno.`, o.owner);
    }
  }
}

/** Preparare: la copia della magia aspetta in esilio finché la creatura è preparata. */
function prepare(state: GameState, perm: Permanent) {
  const spell = faceSpell(perm.obj.front ?? perm.obj.card);
  if (!spell) return;
  unprepare(state, perm);
  perm.prepared = true;
  const copy: CardObject = { id: state.nextId++, card: spell, owner: perm.controller, isCommander: false, prepCopyOf: perm.obj.id, ...(perm.obj.image && { image: perm.obj.image }) };
  state.players[perm.controller].exile.push(copy);
  log(state, `${nm(state, perm.obj)} è preparata: puoi lanciare ${spell.name}.`, perm.controller);
}
function unprepare(state: GameState, perm: Permanent) {
  perm.prepared = undefined;
  for (const pl of state.players) pl.exile = pl.exile.filter((o) => o.prepCopyOf !== perm.obj.id);
}

/** Le copie preparate che il giocatore può vedere (per mostrarle). */
export function preparedSpells(state: GameState, player: PlayerId): CardObject[] {
  return state.players[player].exile.filter((o) => o.prepCopyOf !== undefined);
}

/** Quando entra: Sommossa, Divorare, Vorace, Prole, Preparare. */
function enterWave8(state: GameState, perm: Permanent, human: boolean) {
  const obj = perm.obj;
  const s = scriptFor(obj.card);
  const controller = perm.controller;
  if (s.statics.riot || entKw30(state, perm, 'riot') || (!obj.token && !obj.isToken && isCreature(obj) && w9Perms(state, controller, (f) => f.riotAll).length)) {
    if (human) askChoice(state, controller, obj, { kind: 'yesno', perm: obj.id, why: 'riot' }, `${obj.card.name}: sommossa. Sì = un segnalino +1/+1, No = rapidità.`);
    else {
      const haste = state.active === controller && state.step === 'main1';
      if (haste) perm.permKw = [...(perm.permKw ?? []), 'haste'];
      else addPlusCounters(state, perm, 1);
      log(state, `${obj.card.name}: sommossa, ${haste ? 'rapidità' : 'un segnalino +1/+1'}.`, controller);
    }
  }
  if (s.statics.devour) {
    const cands = creaturesOf(state, controller).filter((c) => c !== perm);
    if (cands.length) {
      if (human) askChoice(state, controller, obj, { kind: 'sacrifice', perm: obj.id, ids: cands.map((c) => c.obj.id), why: 'devour' }, `${obj.card.name}: divorare. Scegli le creature da sacrificare (anche nessuna).`);
      else devourWith(state, controller, obj.id, cands.filter((c) => (c.obj.token || c.obj.isToken) && power(c) <= 1));
    }
  }
  if (s.statics.ravenous && (obj.xPaid ?? 0) >= 5) pushStack(state, { id: state.nextId++, kind: 'trigger', source: obj, controller, effects: [{ kind: 'draw', n: 1 }], text: 'Vorace: X è 5 o più, pesca una carta.' });
  if (obj.offspringPaid) pushStack(state, { id: state.nextId++, kind: 'trigger', source: obj, controller, effects: [{ kind: 'custom', id: 'offspringCopy' }], text: 'Prole: crea una pedina copia 1/1.' });
  if (s.prepare) prepare(state, perm);
}

function devourWith(state: GameState, player: PlayerId, permId: number, victims: Permanent[]) {
  const perm = findPerm(state, permId);
  const n = scriptFor((perm?.obj ?? victims[0]?.obj)?.card ?? ({} as Card)).statics?.devour ?? 1;
  for (const v of victims) sacrifice(state, v);
  if (perm && victims.length) {
    bag(perm.obj).devN28 = victims.length;
    addPlusCounters(state, perm, n * victims.length);
    log(state, `${nm(state, perm.obj)} divora ${victims.length} ${victims.length === 1 ? 'creatura' : 'creature'}: ${n * victims.length} segnalini +1/+1.`, player);
  }
}

function graftMove(state: GameState, player: PlayerId, from: Permanent, to: number) {
  const dest = findPerm(state, to);
  if (!dest || (from.counters ?? 0) <= 0) return;
  from.counters = (from.counters ?? 0) - 1;
  addPlusCounters(state, dest, 1);
  log(state, `Innesto: un segnalino +1/+1 passa da ${nm(state, from.obj)} a ${nm(state, dest.obj)}.`, player);
}

const EXTORT_COST = '{W/B}';
/** Estorsione: per ogni permanente con estorsione, puoi pagare {W/B} per prosciugare 1. */
function extortTriggers(state: GameState, player: PlayerId, spell: CardObject) {
  const p = state.players[player];
  for (const perm of state.battlefield.filter((x) => x.controller === player && !x.obj.token && scriptFor(x.obj.card).extort)) {
    if (!planPayment(state, player, parseCost(EXTORT_COST))) return;
    if (p.isHuman) askChoice(state, player, perm.obj, { kind: 'yesno', perm: perm.obj.id, why: 'extort' }, `${perm.obj.card.name}: estorsione. Paghi {W/B} perché ogni avversario perda 1 punto vita (e tu lo guadagni)?`);
    else extortPay(state, player, perm.obj.id);
  }
  void spell;
}
function extortPay(state: GameState, player: PlayerId, permId: number) {
  const plan = planPayment(state, player, parseCost(EXTORT_COST));
  if (!plan) return;
  pay(state, player, plan);
  let lost = 0;
  for (const o of opponents(state, player)) {
    loseLife(state, o.id, 1);
    lost++;
  }
  gainLife(state, player, lost);
  const src = findPerm(state, permId);
  log(state, `${state.players[player].name} estorce${src ? ` con ${nm(state, src.obj)}` : ''}: ogni avversario perde 1 punto vita, guadagna ${lost} punti vita.`, player);
}

/** Abilità scritte per le parole chiave dell'ondata 8. true = gestita. */
function resolveCustom8(state: GameState, player: PlayerId, source: CardObject, id: string, item?: StackItem): boolean {
  const p = state.players[player];
  const self = findPerm(state, source.id);
  switch (id) {
    case 'learn': {
      // Imparare (in Commander non c'è la sideboard): puoi scartare una carta, se lo fai peschi.
      if (learn312(state, player)) return true;
      if (!p.hand.length) return true;
      if (p.isHuman) {
        askChoice(state, player, source, { kind: 'card', ids: p.hand.map((o) => o.id), zone: 'hand', dest: 'discard', optional: true, thenDraw: 1 }, `${source.card.name}: imparare. Puoi scartare una carta per pescarne una.`);
        return true;
      }
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
      const worst = [...p.hand].sort((a, b) => discardValue(a, lands) - discardValue(b, lands))[0];
      if (worst && discardValue(worst, lands) < 2) {
        discardObj(state, player, worst);
        drawCards(state, player, 1);
        log(state, `${p.name} impara: scarta ${worst.card.name} e pesca una carta.`, player);
      }
      return true;
    }
    case 'training': {
      if (!self) return true;
      const att = state.attacks.map((a) => findPerm(state, a.attacker)).filter((x): x is Permanent => !!x && x !== self);
      if (att.some((a) => power(a) > power(self))) {
        addPlusCounters(state, self, 1);
        log(state, `${nm(state, source)} si addestra: un segnalino +1/+1.`, player);
        notePerm(state, 'allena31', self);
      }
      return true;
    }
    case 'melee': {
      if (!self) return true;
      const n = new Set(state.attacks.filter((a) => findPerm(state, a.attacker)?.controller === player).map((a) => a.defender)).size;
      if (n) {
        addTemp(self, n, n);
        refreshAttachments(state);
        log(state, `${nm(state, source)}: mischia, +${n}/+${n} fino a fine turno.`, player);
      }
      return true;
    }
    case 'myriad': {
      if (!self) return true;
      const att = state.attacks.find((a) => a.attacker === source.id);
      if (!att) return true;
      for (const o of opponents(state, player)) {
        if (o.id === att.defender) continue;
        for (const t of tokenCopy(state, player, source)) {
          t.obj.myriad = true;
          t.tapped = true;
          state.attacks.push({ attacker: t.obj.id, defender: o.id });
        }
      }
      log(state, `${nm(state, source)}: myriad, una copia attacca ogni altro avversario.`, player);
      return true;
    }
    case 'graft': {
      const to = item?.subject !== undefined ? findPerm(state, item.subject) : undefined;
      if (!self || !to || to === self || (self.counters ?? 0) <= 0) return true;
      if (p.isHuman) askChoice(state, player, source, { kind: 'yesno', perm: source.id, why: 'graft', other: to.obj.id }, `${source.card.name}: innesto. Sposti un segnalino +1/+1 su ${to.obj.card.name}?`);
      else if (to.controller === player && power(to) <= 1) graftMove(state, player, self, to.obj.id);
      return true;
    }
    case 'forMirrodin': {
      const [rebel] = makeToken(state, player, 'Ribelle', 2, 2, ['R'], []);
      if (self && rebel) {
        self.attachedTo = rebel.obj.id;
        refreshAttachments(state);
      }
      log(state, `${source.card.name}: per Mirrodin! Crea un Ribelle 2/2 e gli si attacca.`, player);
      return true;
    }
    case 'offspringCopy': {
      tokenCopy(state, player, source, { power: 1, toughness: 1 });
      log(state, `${p.name} crea una pedina copia 1/1 di ${source.card.name} (prole).`, player);
      return true;
    }
    case 'unattachSelf': {
      if (self) {
        self.attachedTo = undefined;
        refreshAttachments(state);
        log(state, `${nm(state, source)} si stacca e torna una creatura.`, player);
      }
      return true;
    }
  }
  return false;
}

/** Carte in mano che si possono trasmutare adesso (come una stregoneria). */
export function transmutableCards(state: GameState, player: PlayerId): CardObject[] {
  if (!isSorcerySpeed(state, player)) return [];
  return state.players[player].hand.filter((o) => {
    const t = scriptFor(o.card).transmute;
    return !!t && !!planPayment(state, player, parseCost(t));
  });
}

function transmute(state: GameState, player: PlayerId, id: number) {
  const p = state.players[player];
  const obj = transmutableCards(state, player).find((o) => o.id === id);
  if (!obj) throw new IllegalAction('Non puoi trasmutare questa carta adesso.');
  pay(state, player, planPayment(state, player, parseCost(scriptFor(obj.card).transmute!))!);
  discardObj(state, player, obj);
  log(state, `${p.name} trasmuta ${obj.card.name}.`, player);
  const cands = lib30(state, player).filter((o) => o.card.cmc === obj.card.cmc);
  if (!cands.length) {
    rng(state).shuffle(p.library);
    return;
  }
  if (p.isHuman) {
    askChoice(state, player, obj, { kind: 'card', ids: cands.map((o) => o.id), zone: 'library', dest: 'hand', optional: true, shuffle: true }, `Trasmutare: scegli una carta con valore di mana ${obj.card.cmc}.`);
    return;
  }
  const best = [...cands].sort((a, b) => Number(isLand(a)) - Number(isLand(b)))[0];
  p.library.splice(p.library.indexOf(best), 1);
  p.hand.push(best);
  const r = rng(state);
  r.shuffle(p.library);
  saveRng(state, r);
  log(state, `${p.name} prende una carta dal grimorio.`, player);
}

// ───────────────────────── Ondata 9: le carte più giocate ─────────────────────────

export const W9OF = (p: Permanent) => (p.obj.token || p.obj.faceDown ? undefined : scriptFor(p.obj.card).statics.w9);
/** I permanenti del giocatore (o di chiunque, se player è undefined) con una regola dell'ondata 9. */
export function w9Perms(state: GameState, player: PlayerId | undefined, pred: (f: NonNullable<ReturnType<typeof W9OF>>) => unknown): Permanent[] {
  return (state.emblems?.length ? [...state.battlefield, ...emblemPerms(state)] : state.battlefield).filter((x) => (player === undefined || x.controller === player) && W9OF(x) && pred(W9OF(x)!));
}
export const w9st = (state: GameState) => (state.w9 ??= {});
/** Controllore e valore di mana dell'ultimo bersaglio (per "its controller…"). */
let LAST_CTRL: PlayerId | undefined;
export let LAST_MV = 0;

function noteTarget(state: GameState, t: TargetRef | undefined) {
  if (!t) return;
  if (t.kind === 'perm') {
    const x = findPerm(state, t.id);
    if (x) {
      LAST_CTRL = x.controller;
      LAST_MV = cmcOf(x.obj);
    }
  } else if (t.kind === 'stack') {
    const it = state.stack.find((s) => s.id === t.id);
    if (it) {
      LAST_CTRL = it.controller;
      LAST_MV = cmcOf(it.source);
    }
  } else if (t.kind === 'player') LAST_CTRL = t.id;
}

/** Filtro di carta con limite di valore di mana o forza ("creature card with mana value X or less"). */
function searchMatch(o: CardObject, filter: string, x: number): boolean {
  if (filter === 'any') return true;
  if (filter.startsWith('named ')) return filter.slice(6).split(/,? or |, /).includes(o.card.name);
  const m = / with (mana value|power|toughness) (X|\d+)( or less| or greater)?$/.exec(filter);
  const base = m ? filter.slice(0, m.index) : filter;
  if (m) {
    const lim = m[2] === 'X' ? x : Number(m[2]);
    const v = m[1] === 'mana value' ? cmcOf(o) : /\bCreature\b/.test(frontTypeLine(o.card)) ? Number((m[1] === 'toughness' ? o.card.toughness : o.card.power) ?? 0) : NaN;
    if (Number.isNaN(v) || (m[3] === ' or greater' ? v < lim : m[3] ? v > lim : v !== lim)) return false;
  }
  const col = /^(white|blue|black|red|green) (.+)$/.exec(base);
  if (col) {
    const c = ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, Color>)[col[1]];
    return o.card.colors.includes(c) && cardMatches(o, col[2]);
  }
  if (/ with mana cost \{0\} or \{1\}$/.test(base)) return /^\{[01]\}$/.test(o.card.manaCost) && cardMatches(o, base.replace(/ with mana cost .+$/, ''));
  return cardMatches(o, base);
}

/** L'IA sceglie le carte da cercare: terre dei colori che le mancano, altrimenti le più costose. */
function aiSearch(state: GameState, player: PlayerId, cands: CardObject[], n: number, dest: string): CardObject[] {
  const lands = cands.filter(isLand);
  if (lands.length === cands.length) {
    const have = new Set(state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).flatMap((x) => scriptFor(x.obj.card).manaAbilities.flatMap((a) => a.produces.flat())));
    const want = state.players[player].colorIdentity;
    const score = (o: CardObject) => scriptFor(o.card).manaAbilities.flatMap((a) => a.produces.flat()).filter((c) => want.includes(c as Color) && !have.has(c)).length;
    const out: CardObject[] = [];
    for (const o of [...lands].sort((a, b) => score(b) - score(a))) {
      if (out.length >= n) break;
      if (out.some((x) => x.card.name === o.card.name) && lands.some((l) => !out.includes(l) && l.card.name !== o.card.name && !out.some((x) => x.card.name === l.card.name))) continue;
      out.push(o);
    }
    for (const o of lands) if (out.length < n && !out.includes(o)) out.push(o);
    return out;
  }
  void dest;
  return [...cands].sort((a, b) => b.card.cmc - a.card.cmc).slice(0, n);
}

export function opponentSearched(state: GameState, player: PlayerId) {
  search31(state, player);
  st11(state)[`srch30:${player}`] = state.turn;
  for (const w of state.battlefield) {
    if (w.controller === player || w.obj.token) continue;
    for (const t of scriptFor(w.obj.card).triggers) {
      if (t.event !== 'oppSearch') continue;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), subjectPlayer: player });
    }
  }
}

/** Mette una carta del grimorio nella destinazione scelta. */
export function placeFound(state: GameState, player: PlayerId, o: CardObject, dest: string, tapped?: boolean) {
  const p = state.players[player];
  if (dest === 'hand') p.hand.push(o);
  else if (dest === 'top') p.library.unshift(o);
  else if (dest === 'graveyard') p.graveyard.push(o);
  else {
    const perm = enterBattlefield(state, o, player);
    if (tapped) perm.tapped = true;
  }
}

/** Effetti dell'ondata 9. True se l'effetto è stato gestito. */
function resolve9(state: GameState, player: PlayerId, source: CardObject, e: Effect, target: TargetRef | undefined, item: StackItem | undefined, legal: () => boolean): boolean {
  const p = state.players[player];
  const human = p.isHuman;
  switch (e.kind) {
    case 'search': {
      // X della magia (Green Sun's Zenith): le magie si risolvono senza `item`, X è sulla carta.
      const x = item?.x ?? source.xPaid ?? Number(source.x11?.monX23 ?? 0);
      const cands0 = lib30(state, player).filter((o) => searchMatch(o, e.filter, x));
      // Ondata 23: "with different names": un solo candidato per nome.
      const cands = e.s === 'diff23' ? cands0.filter((o, i) => cands0.findIndex((q) => q.card.name === o.card.name) === i) : cands0;
      opponentSearched(state, player);
      if (human) {
        if (cands.length) {
          askChoice(state, player, source, { kind: 'card', ids: cands.map((o) => o.id), zone: 'library', dest: e.dest, optional: true, shuffle: true, tapped: e.tapped, max: Math.min(e.n, cands.length), ...(e.s === 'landsToBattlefield' && { landsField: true }) }, `${source.card.name}: scegli ${e.n === 1 ? 'una carta' : `fino a ${e.n === 99 ? 'tutte le' : e.n} carte`} dal grimorio.`);
        } else {
          rng(state).shuffle(p.library);
          log(state, `${p.name} non trova carte adatte e mescola il grimorio.`, player);
        }
        return true;
      }
      const picks = aiSearch(state, player, cands, e.n, e.dest);
      for (const o of picks) p.library.splice(p.library.indexOf(o), 1);
      rng(state).shuffle(p.library);
      for (const o of picks) placeFound(state, player, o, e.s === 'landsToBattlefield' && isLand(o) ? 'battlefield' : e.dest, e.tapped || e.s === 'landsToBattlefield');
      log(state, picks.length ? `${p.name} cerca nel grimorio: ${e.dest === 'battlefield' || e.dest === 'graveyard' ? picks.map((o) => o.card.name).join(', ') : `${picks.length} ${picks.length === 1 ? 'carta' : 'carte'}`}.` : `${p.name} non trova carte adatte.`, player);
      return true;
    }
    case 'controllerGets': {
      const ctrl = LAST_CTRL;
      if (ctrl === undefined || state.players[ctrl].lost) return true;
      const cp = state.players[ctrl];
      if (e.what === 'token' && e.token) {
        const n = makeToken(state, ctrl, e.token.name, e.token.power, e.token.toughness, e.token.colors, e.token.keywords, undefined, { n: e.n }).length;
        log(state, `${cp.name} crea ${n === 1 ? 'una pedina' : `${n} pedine`} ${e.token.name} ${e.token.power}/${e.token.toughness}.`, ctrl);
      } else if (e.what === 'treasure') {
        const n = createTreasure(state, ctrl, false, e.n).length;
        log(state, `${cp.name} crea ${n === 1 ? 'un Tesoro' : `${n} Tesori`}.`, ctrl);
      } else if (e.what === 'life') {
        gainLife(state, ctrl, e.n);
      } else {
        const basics = lib30(state, ctrl).filter((o) => isLand(o) && frontTypeLine(o.card).includes('Basic'));
        opponentSearched(state, ctrl);
        if (cp.isHuman) {
          if (basics.length) askChoice(state, ctrl, source, { kind: 'card', ids: basics.map((o) => o.id), zone: 'library', dest: 'battlefield', optional: true, shuffle: true, tapped: e.what === 'basicTapped' }, `${source.card.name}: puoi cercare una terra base e metterla sul campo${e.what === 'basicTapped' ? ' TAPpata' : ''}.`);
        } else {
          const pick = aiSearch(state, ctrl, basics, 1, 'battlefield')[0];
          if (pick) cp.library.splice(cp.library.indexOf(pick), 1);
          rng(state).shuffle(cp.library);
          if (pick) {
            placeFound(state, ctrl, pick, 'battlefield', e.what === 'basicTapped');
            log(state, `${cp.name} cerca ${pick.card.name} e la mette sul campo.`, ctrl);
          }
        }
      }
      return true;
    }
    case 'loseLifeMv':
      if (LAST_MV > 0) {
        loseLife(state, p.id, LAST_MV);
        log(state, `${p.name} perde ${LAST_MV} punti vita.`, player);
      }
      return true;
    case 'counterSpecial': {
      if (!legal()) return true;
      const it = state.stack.find((x) => x.id === (target as { id: number }).id);
      if (it && !cantBeCountered(state, it)) {
        if (e.un22) {
          const q = state.players[it.controller];
          const plan = planPayment(state, it.controller, { generic: e.un22, pips: [] });
          if (plan && q.isHuman) {
            askOpt10(state, it.controller, source, { why: 'un22', options: ['Non pagare', `Paga {${e.un22}}`], min: 1, max: 1, ai: [1], ids: [it.id], n: e.un22 }, `paghi {${e.un22}}? Altrimenti ${nm(state, it.source)} viene neutralizzata.`);
            return true;
          }
          if (plan) {
            pay(state, it.controller, plan);
            log(state, `${q.name} paga {${e.un22}}: ${nm(state, it.source)} non viene neutralizzata.`, it.controller);
            return true;
          }
        }
        counterItem(state, it);
      }
      return true;
    }
    case 'c9':
      return resolveC9(state, player, source, e, target, item, legal);
    default:
      return false;
  }
}

/** Una magia che le regole dell'ondata 9 rendono non neutralizzabile. */
/** Ondata 30: Autumn's Veil: niente magie blu o nere contro le tue magie e le tue creature. */
const veil30 = (state: GameState, p: PlayerId, src: CardObject | undefined): boolean => st11(state)[`veil30:${p}`] === state.turn && !!src && colorsOf(src).some((c) => c === 'U' || c === 'B');
export function cantBeCountered(state: GameState, it: StackItem): boolean {
  if (noCounterSpell30(state) || uncounterable29(state, it.source, it.controller)) return true;
  if (it.kind !== 'spell') return false;
  if (it.uncounterable10) return true;
  { const u30 = X11OF(it.source)?.unc30 as string | undefined; if (u30 && (u30.startsWith('x') ? (it.source.xPaid ?? it.x ?? 0) >= Number(u30.slice(1)) : gate9Open(state, it.controller, u30, { obj: it.source, controller: it.controller }))) return true; }
  if (ITEM21 && veil30(state, it.controller, ITEM21.source)) return true;
  if (st11(state).uncounterTurn?.[it.controller] === state.turn) return true;
  if (state.players.some((q) => w9Perms(state, q.id, (f) => !!f.unctr22 && (f.unctr22.startsWith('all|') || q.id === it.controller) && castSpec16(it.source, f.unctr22.split('|')[1])).length > 0)) return true;
  return w9Perms(state, it.controller, (f) => f.uncounterableSpells === 'all' || (f.uncounterableSpells === 'creature' && isCreature(it.source))).length > 0;
}

/** Le magie in pila che un effetto "Counter target …" (ondata 9) può bersagliare. */
function counterSpecialMatches(o: CardObject, f: string): boolean {
  switch (f) {
    case 'instant spell':
      return isType(o, 'Instant');
    case 'blue spell':
      return colorsOf(o).includes('U');
    case 'enchantment, instant, or sorcery spell':
      return isType(o, 'Enchantment') || isType(o, 'Instant') || isType(o, 'Sorcery');
    case 'creature or planeswalker spell':
      return isCreature(o) || isType(o, 'Planeswalker');
    default: {
      const m = /^spell with mana value (\d+)$/.exec(f);
      return !!m && cmcOf(o) === Number(m[1]);
    }
  }
}

function devotionTo(state: GameState, player: PlayerId, c: string): number {
  return state.battlefield.filter((x) => x.controller === player && !x.obj.token).reduce((n, x) => n + (x.obj.card.manaCost.match(new RegExp(`\\{(?:${c}|${c}/[WUBRGP]|[WUBRG]/${c}|2/${c})\\}`, 'g')) ?? []).length, 0) + dev312(state, player);
}

/** Effetti scritti per una carta (ondata 9). */
function resolveC9(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined, item: StackItem | undefined, legal: () => boolean): boolean {
  const p = state.players[player];
  const human = p.isHuman;
  if (e.target && !legal()) return true;
  // Gli effetti definiti in mechanics/ (registro).
  { const def = effectDef(e.id); if (def) return def.resolve({ state, player, source, e, target, item }); }
  const tPerm = () => (target?.kind === 'perm' ? findPerm(state, target.id) : undefined);
  const amount = item?.amount ?? 0;
  switch (e.id) {
    case 'lookOrder': {
      const n = e.n ?? 3;
      const top = p.library.slice(0, n);
      if (!top.length) return true;
      if (human) {
        askChoice(state, player, source, { kind: 'card', ids: top.map((o) => o.id), zone: 'library', dest: 'top', ordered: true, exact: top.length, max: top.length }, `${source.card.name}: rimetti le prime ${top.length} carte in cima, nell'ordine in cui le scegli (la prima scelta sarà in cima).`);
        if (e.m) askChoice(state, player, source, { kind: 'yesno', perm: source.id, why: 'shuffle' }, `${source.card.name}: vuoi mescolare il grimorio?`);
        return true;
      }
      // L'IA: le carte non terra più costose in cima; se sono tutte terre e ne ha abbastanza, mescola.
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
      const good = (o: CardObject) => (isLand(o) ? (lands < 5 ? 5 : 0) : o.card.cmc <= lands + 1 ? 10 - Math.abs(lands - o.card.cmc) : 1);
      if (e.m && top.every((o) => good(o) < 3)) {
        rng(state).shuffle(p.library);
        log(state, `${p.name} guarda le prime carte e mescola il grimorio.`, player);
        return true;
      }
      p.library.splice(0, top.length, ...[...top].sort((a, b) => good(b) - good(a)));
      log(state, `${p.name} guarda le prime ${top.length} carte e le riordina.`, player);
      return true;
    }
    case 'putBack': {
      const n = Math.min(e.n ?? 2, p.hand.length);
      if (!n) return true;
      if (human) {
        askChoice(state, player, source, { kind: 'card', ids: p.hand.map((o) => o.id), zone: 'hand', dest: 'top', ordered: true, exact: n, max: n }, `${source.card.name}: scegli ${n} carte da rimettere in cima al grimorio (la prima scelta sarà in cima).`);
        return true;
      }
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
      const back = [...p.hand].sort((a, b) => (isLand(a) && lands >= 5 ? -1 : 0) - (isLand(b) && lands >= 5 ? -1 : 0) || b.card.cmc - a.card.cmc).slice(0, n);
      for (const o of back) p.hand.splice(p.hand.indexOf(o), 1);
      p.library.unshift(...back);
      log(state, `${p.name} rimette ${n} carte in cima al grimorio.`, player);
      return true;
    }
    case 'lastPlayerLoses': {
      const v = LAST_CTRL !== undefined ? state.players[LAST_CTRL] : undefined;
      if (v) {
        loseLife(state, v.id, e.n ?? 1);
        log(state, `${v.name} perde ${e.n ?? 1} punti vita.`, player);
      }
      return true;
    }
    case 'gainLostX': {
      const n = (item?.x ?? 0) * opponents(state, player).length;
      if (n) gainLife(state, player, n);
      return true;
    }
    case 'lookHand':
      if (target?.kind === 'player') log(state, `${p.name} guarda la mano di ${state.players[target.id].name}: ${state.players[target.id].hand.map((o) => o.card.name).join(', ') || 'vuota'}.`, player);
      return true;
    case 'commanderToHand': {
      const c = p.commandZone[0];
      if (c) {
        p.commandZone.splice(0, 1);
        p.hand.push(c);
        log(state, `${p.name} mette il suo comandante in mano.`, player);
      }
      return true;
    }
    case 'wipeOpponents':
      for (const x of state.battlefield.filter((b) => b.controller !== player && !isLand(b.obj))) destroy(state, x);
      log(state, 'Tutti i permanenti non terra degli avversari vengono distrutti.', player);
      return true;
    case 'chainReaction': {
      const n = state.battlefield.filter((x) => isCreature(x.obj)).length;
      for (const c of state.battlefield.filter((x) => isCreature(x.obj))) dealDamage(state, source, { kind: 'perm', id: c.obj.id }, n);
      return true;
    }
    case 'doublePT':
      for (const x of creaturesOf(state, player)) addTemp(x, Math.max(0, power(x)), Math.max(0, toughness(x)));
      refreshAttachments(state);
      log(state, `Le creature di ${p.name} raddoppiano forza e costituzione.`, player);
      return true;
    case 'defile': {
      const x = tPerm();
      const n = state.battlefield.filter((b) => b.controller === player && hasSubtype(b.obj, e.s ?? 'Swamp')).length;
      if (x) {
        addTemp(x, -n, -n);
        refreshAttachments(state);
      }
      return true;
    }
    case 'riteOfFlame': {
      const n = 2 + alivePlayers(state).reduce((k, pl) => k + pl.graveyard.filter((o) => o.card.name === source.card.name).length, 0);
      for (let i = 0; i < n; i++) p.manaPool.push('R');
      log(state, `${p.name} aggiunge ${'{R}'.repeat(n)}.`, player);
      return true;
    }
    case 'nykthos':
    case 'threeTree': {
      if (human) {
        askChoice(state, player, source, { kind: 'color', perm: source.id, mana: true, w9: e.id }, `${source.card.name}: scegli un colore.`);
        return true;
      }
      const best = (['W', 'U', 'B', 'R', 'G'] as Color[]).map((c) => ({ c, n: manaAmount9(state, player, e.id, c) })).sort((a, b) => b.n - a.n)[0];
      for (let i = 0; i < best.n; i++) p.manaPool.push(best.c as ManaSymbol);
      log(state, `${p.name} aggiunge ${best.n} mana ${best.c}.`, player);
      return true;
    }
    case 'flashTurn':
      (w9st(state).flash ??= []).push({ player, turn: state.turn, ...(e.s && { sp22: String(e.s) }) });
      log(state, `${p.name} può lanciare magie come se avessero lampo in questo turno.`, player);
      return true;
    case 'silence':
      (w9st(state).silence ??= []).push({ player, turn: state.turn, ...(e.s === 'noncreature' && { noncreature: true }) });
      log(state, `Gli avversari di ${p.name} non possono lanciare magie${e.s === 'noncreature' ? ' non creatura' : ''} in questo turno.`, player);
      return true;
    case 'distantMelody':
    case 'kindredWipe': {
      if (human) {
        askChoice(state, player, source, { kind: 'type', perm: source.id, w9: e.id === 'kindredWipe' ? `kindredWipe:${e.s}` : 'distantMelody' }, `${source.card.name}: scegli un tipo di creatura.`);
        return true;
      }
      const t = e.id === 'distantMelody' ? creatureTypesFor(state, player)[0] ?? 'Human' : bestTypeOnBoard(state, player);
      typeChosen9(state, player, e.id === 'kindredWipe' ? `kindredWipe:${e.s}` : 'distantMelody', t);
      return true;
    }
    case 'noMaxHandGame':
      (w9st(state).noMaxHand ??= []).push(player);
      return true;
    case 'noMaxT23':
      ((st11(state).nmh23 ??= {}) as Record<number, { t: number; next?: boolean }>)[player] = { t: state.turn, ...(e.m === 1 && { next: true }) };
      return true;
    case 'bounceSpell':
    case 'bounceSpellOrPerm': {
      if (target?.kind === 'stack') {
        const it = state.stack.find((x) => x.id === target.id);
        if (!it || it.kind !== 'spell') return true;
        state.stack.splice(state.stack.indexOf(it), 1);
        resetFace(it.source);
        if (!it.copy) state.players[it.source.owner].hand.push(it.source);
        log(state, `${nm(state, it.source)} torna in mano al suo proprietario.`, player);
      } else {
        const x = tPerm();
        if (x) removePermanent(state, x, 'hand');
      }
      return true;
    }
    case 'sacGainDraw': {
      const mine = creaturesOf(state, player).filter((x) => x.obj.id !== source.id);
      if (!mine.length) return true;
      if (human) {
        askChoice(state, player, source, { kind: 'sacrifice', perm: source.id, ids: mine.map((x) => x.obj.id), why: 'vraska', n: -9 }, `${source.card.name}: puoi sacrificare un'altra creatura per guadagnare punti vita e pescare pari alla sua forza.`);
        return true;
      }
      const victim = mine.filter((x) => x.obj.token || x.obj.isToken).sort((a, b) => power(b) - power(a))[0];
      if (victim) {
        const n = power(victim);
        sacrifice(state, victim);
        gainLife(state, player, n);
        drawCards(state, player, n);
        log(state, `${p.name} sacrifica ${victim.obj.card.name}: guadagna ${n} punti vita e pesca ${n} carte.`, player);
      }
      return true;
    }
    case 'tax': {
      const who = item?.subjectPlayer;
      if (who === undefined || state.players[who].lost) return true;
      const v = state.players[who];
      const n = e.n ?? 1;
      if (v.isHuman) {
        askChoice(state, who, source, { kind: 'yesno', perm: source.id, why: 'tax', cost: n, then: e.s, owner: player }, `${source.card.name}: paghi {${n}}? Se non paghi, ${e.s === 'draw' ? `${p.name} pesca una carta` : `${p.name} crea un Tesoro`}.`);
        return true;
      }
      // L'IA paga se ha mana avanzato abbastanza (non nel turno in cui le serve tutto).
      const plan = planPayment(state, who, { generic: n, pips: [] });
      if (plan && (state.active !== who || plan.tap.length <= 1)) {
        pay(state, who, plan);
        log(state, `${v.name} paga {${n}} per ${source.card.name}.`, who);
        return true;
      }
      taxEffect(state, player, e.s);
      return true;
    }
    case 'worldTree': {
      const sub = item?.subject !== undefined ? findPerm(state, item.subject) : undefined;
      if (!sub) return true;
      if (power(sub) >= 3) {
        drawCards(state, player, 1);
        log(state, `${p.name} pesca una carta.`, player);
      } else addPlusCounters(state, sub, 2);
      return true;
    }
    case 'blackMarket': {
      const x = findPerm(state, source.id);
      const n = x?.named?.charge ?? 0;
      for (let i = 0; i < n; i++) p.manaPool.push('B');
      if (n) log(state, `${p.name} aggiunge ${n} mana nero.`, player);
      return true;
    }
    case 'glimmerReturn': {
      const o = state.players[source.owner].graveyard.find((c) => c.id === source.id);
      if (!o || !/\bCreature\b/.test(frontTypeLine(o.card))) return true;
      state.players[source.owner].graveyard.splice(state.players[source.owner].graveyard.indexOf(o), 1);
      o.glimmer = true;
      enterBattlefield(state, o, source.owner);
      log(state, `${o.card.name} torna sul campo come incantesimo.`, player);
      return true;
    }
    case 'krenko': {
      const x = findPerm(state, source.id);
      const n = x && power(x) > 0 ? makeToken(state, player, 'Goblin', 1, 1, ['R'], [], undefined, { n: power(x) }).length : 0;
      if (n) log(state, `${p.name} crea ${n} Goblin.`, player);
      return true;
    }
    case 'myriadLandscape': {
      const basics = lib30(state, player).filter((o) => isLand(o) && frontTypeLine(o.card).includes('Basic'));
      opponentSearched(state, player);
      if (human) {
        if (basics.length) askChoice(state, player, source, { kind: 'card', ids: basics.map((o) => o.id), zone: 'library', dest: 'battlefield', optional: true, shuffle: true, tapped: true, max: 2, shareType: true }, `${source.card.name}: scegli fino a due terre base con un tipo in comune.`);
        return true;
      }
      const first = aiSearch(state, player, basics, 1, 'battlefield')[0];
      const picks = first ? [first, ...basics.filter((o) => o !== first && o.card.name === first.card.name).slice(0, 1)] : [];
      for (const o of picks) p.library.splice(p.library.indexOf(o), 1);
      rng(state).shuffle(p.library);
      for (const o of picks) placeFound(state, player, o, 'battlefield', true);
      if (picks.length) log(state, `${p.name} cerca ${picks.map((o) => o.card.name).join(', ')}.`, player);
      return true;
    }
    case 'may':
    case 'payMay': {
      const n = e.id === 'payMay' ? e.n ?? 1 : 0;
      if (e.s === 'once21' && bag(source).do21 === state.turn) return true;
      if (human) {
        askChoice(state, player, source, { kind: 'yesno', perm: source.id, why: 'may', cost: n, effects: e.inner, ...(e.s === 'once21' && { other: 21 }) }, n ? `${source.card.name}: paghi {${n}}?` : `${source.card.name}: vuoi farlo? (una volta per turno)`.replace(/ \(una volta per turno\)$/, e.s === 'once21' ? ' (una volta per turno)' : ''));
        return true;
      }
      if (e.s === 'once21') bag(source).do21 = state.turn;
      if (n) {
        const plan = planPayment(state, player, { generic: n, pips: [] });
        if (!plan) return true;
        pay(state, player, plan);
      }
      resolveEffects(state, player, source, e.inner ?? [], [], item);
      return true;
    }
    case 'grayMerchant': {
      const n = devotionTo(state, player, 'B');
      let lost = 0;
      for (const o of opponents(state, player)) {
        loseLife(state, o.id, n);
        lost += n;
      }
      log(state, `Ogni avversario perde ${n} punti vita (devozione al nero).`, player);
      if (lost) gainLife(state, player, lost);
      return true;
    }
    case 'landFromHand': {
      const lands = p.hand.filter(isLand);
      if (!lands.length) return true;
      if (human) {
        askChoice(state, player, source, { kind: 'card', ids: lands.map((o) => o.id), zone: 'hand', dest: 'battlefield', optional: true }, `${source.card.name}: puoi mettere sul campo una terra dalla mano.`);
        return true;
      }
      const pick = aiSearch(state, player, lands, 1, 'battlefield')[0];
      p.hand.splice(p.hand.indexOf(pick), 1);
      enterBattlefield(state, pick, player);
      log(state, `${p.name} mette ${pick.card.name} sul campo.`, player);
      return true;
    }
    case 'delayedDrawCtrl':
    case 'delayedDrawMe': {
      const who = e.id === 'delayedDrawMe' ? player : LAST_CTRL;
      if (who !== undefined) (state.delayedDraws ??= []).push({ player: who, n: e.n ?? 1 });
      return true;
    }
    case 'attachIt': {
      const eq = findPerm(state, item?.subject !== undefined && item.subject !== source.id ? item.subject : source.id);
      const host = tPerm();
      if (!eq || !host || !isCreature(host.obj)) return true;
      eq.attachedTo = host.obj.id;
      log(state, `${nm(state, eq.obj)} viene assegnato a ${nm(state, host.obj)}.`, player);
      refreshAttachments(state);
      return true;
    }
    case 'selfToBattlefield': {
      const o = state.players[source.owner].hand.find((c) => c.id === source.id);
      if (!o) return true;
      p.hand.splice(p.hand.indexOf(o), 1);
      enterBattlefield(state, o, player);
      log(state, `${p.name} mette ${o.card.name} sul campo dalla mano.`, player);
      return true;
    }
    default:
      return resolveC10(state, player, source, e, target, item);
  }
}

/** Mana di Nykthos (devozione) o Three Tree City (creature di quel colore). */
function manaAmount9(state: GameState, player: PlayerId, id: string, c: Color): number {
  return id === 'nykthos' ? devotionTo(state, player, c) : creaturesOf(state, player).filter((x) => colorsOf(x.obj).includes(c)).length;
}

/** Il tipo di creatura più comune tra le creature di chi lancia (per le spazzate "tranne il tipo scelto"). */
function bestTypeOnBoard(state: GameState, player: PlayerId): string {
  const count = new Map<string, number>();
  for (const x of state.battlefield.filter((b) => isCreature(b.obj))) {
    const sub = frontTypeLine(x.obj.card).split(/[—-]/)[1] ?? '';
    for (const t of sub.trim().split(/\s+/).filter(Boolean)) count.set(t, (count.get(t) ?? 0) + (x.controller === player ? 3 : -1));
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Human';
}

/** Dopo la scelta di un tipo di creatura (magie dell'ondata 9). */
function typeChosen9(state: GameState, player: PlayerId, what: string, t: string) {
  const p = state.players[player];
  if (what === 'ct22') {
    st11(state).ct22 = t;
    log(state, `${p.name} sceglie il tipo ${t}.`, player);
    return;
  }
  if (what === 'distantMelody') {
    const n = state.battlefield.filter((x) => x.controller === player && hasSubtype(x.obj, t)).length;
    drawCards(state, player, n);
    log(state, `${p.name} sceglie ${t} e pesca ${n} carte.`, player);
    return;
  }
  const bounce = what.endsWith(':bounce');
  for (const x of state.battlefield.filter((b) => isCreature(b.obj) && !hasSubtype(b.obj, t))) {
    if (bounce) removePermanent(state, x, 'hand');
    else destroy(state, x);
  }
  log(state, `${p.name} sceglie ${t}: le creature degli altri tipi ${bounce ? 'tornano in mano' : 'vengono distrutte'}.`, player);
}

/** Se l'avversario non paga: pesca o Tesoro per chi controlla l'abilità. */
function taxEffect(state: GameState, owner: PlayerId, what?: string) {
  if (what === 'treasure') {
    createTreasure(state, owner);
    log(state, `${state.players[owner].name} crea un Tesoro.`, owner);
  } else {
    drawCards(state, owner, 1);
    log(state, `${state.players[owner].name} pesca una carta.`, owner);
  }
}

/** Un giocatore sacrifica un permanente del tipo indicato (scelta sua se umano). */
export function edictOne(state: GameState, who: PlayerId, source: CardObject, kind: string) {
  const cands = state.battlefield.filter((x) => x.controller === who && permMatches(x.obj, kind) && !noSac30(state, x, srcCtl28(state, source)));
  if (!cands.length) return;
  if (state.players[who].isHuman && cands.length > 1) {
    askChoice(state, who, source, { kind: 'sacrifice', perm: source.id, ids: cands.map((x) => x.obj.id), why: 'edict', n: 1 }, `${source.card.name}: scegli ${kind === 'creature' ? 'una creatura' : 'un permanente'} da sacrificare.`);
    return;
  }
  const v = cheapest(state, cands)!;
  log(state, `${state.players[who].name} sacrifica ${v.obj.card.name}.`, who);
  sacrifice(state, v);
}

/** Segnalini +1/+1 con i modificatori (Hardened Scales, Doubling Season…). */

/** Condizioni "if …" delle abilità innescate dell'ondata 9. */
export function gate9Open(state: GameState, player: PlayerId, g: string, perm?: { obj: CardObject; controller: PlayerId }): boolean {
  if (g === 'never20') return false;
  const g18 = gate18(state, player, g, perm);
  if (g18 !== undefined) return g18;
  const g15 = gate15(state, player, g, perm);
  if (g15 !== undefined) return g15;
  const mine = state.battlefield.filter((x) => x.controller === player);
  const g11 = gate11(state, player, g, perm);
  if (g11 !== undefined) return g11;
  switch (g) {
    case 'ferocious':
      return mine.some((x) => isCreature(x.obj) && power(x) >= 4);
    case 'fewerLands': {
      const n = mine.filter((x) => isLand(x.obj)).length;
      return opponents(state, player).some((o) => state.battlefield.filter((x) => x.controller === o.id && isLand(x.obj)).length > n);
    }
    case 'noSnakes':
      return !mine.some((x) => hasSubtype(x.obj, 'Snake'));
    case 'artifact':
      return mine.some((x) => isType(x.obj, 'Artifact'));
    case 'fourCreatures':
      return mine.filter((x) => isCreature(x.obj)).length >= 4;
    default:
      return true;
  }
}

/** I filtri dell'ondata 9 per le abilità che guardano altri oggetti. */
function watch9(state: GameState, w: { obj: CardObject; controller: PlayerId }, t: Trigger, event: TriggerEvent, subject: { obj: CardObject; controller: PlayerId }): boolean {
  const f = t.filter!;
  if (t.gate9 && !gate9Open(state, w.controller, t.gate9, w)) return false;
  if ((event === 'permEtb' || event === 'permDies') && f.spell) {
    const ok = f.spell === 'artifact or creature' ? isCreature(subject.obj) || isType(subject.obj, 'Artifact') : f.spell === 'token' ? !!(subject.obj.token || subject.obj.isToken) : permMatches(subject.obj, f.spell);
    if (!ok) return false;
  }
  if (f.powerMax !== undefined || f.mvMax !== undefined) {
    const sp = findPerm(state, subject.obj.id);
    if (f.powerMax !== undefined && (!sp || power(sp) > f.powerMax)) return false;
    if (f.mvMax !== undefined && cmcOf(subject.obj) > f.mvMax) return false;
  }
  if (f.color && !colorsOf(subject.obj).includes(f.color as Color)) return false;
  if (f.second && (state.castsThisTurn?.[subject.controller] ?? 0) !== 2) return false;
  if (f.first21 && (state.castsThisTurn?.[subject.controller] ?? 0) !== 1) return false;
  if (!watch11(state, w, t, event, subject)) return false;
  return true;
}

/** True durante il danno da combattimento (per "noncombat damage"). */
let COMBAT_DMG = false;

/** Effetti statici dell'ondata 9 su forza, costituzione e abilità. */
function statics9(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const src of state.battlefield) {
    const f = W9OF(src);
    if (!f) continue;
    for (const x of state.battlefield) {
      const mine = x.controller === src.controller;
      const cre = isCreature(x.obj);
      if (f.eleshNorn && cre && !mine) add(x.obj.id, { power: -2, toughness: -2, keywords: [] });
      if (f.eleshNorn && cre && mine && x !== src) add(x.obj.id, { power: 2, toughness: 2, keywords: [] });
      if (f.tokenAnthem && cre && mine && (x.obj.token || x.obj.isToken)) add(x.obj.id, f.tokenAnthem);
      if (f.legendAnthem && cre && mine) add(x.obj.id, isType(x.obj, 'Legendary') ? { power: 2, toughness: 1, keywords: [] } : { power: 1, toughness: 1, keywords: [] });
      if (f.questBonus && cre && mine && ((src.named?.[f.questBonus.name] ?? 0) >= f.questBonus.n)) add(x.obj.id, { power: f.questBonus.power, toughness: f.questBonus.toughness, keywords: [] });
      if (f.othersIndestructible && mine && x !== src) add(x.obj.id, { power: 0, toughness: 0, keywords: ['indestructible'] });
      if (f.othersKw23 && mine && x !== src) add(x.obj.id, { power: 0, toughness: 0, keywords: f.othersKw23 });
      if (f.commanderBuff && cre && mine && x.obj.isCommander) add(x.obj.id, { power: 2, toughness: 2, keywords: ['indestructible'] });
      if (f.hexproofArtifacts && mine && isType(x.obj, 'Artifact')) add(x.obj.id, { power: 0, toughness: 0, keywords: ['hexproof'] });
    }
  }
}

/** Raddoppi e triplicazioni del danno (Dictate of the Twin Gods, Fiery Emancipation…). */
function damageMult9(state: GameState, source: CardObject, target: TargetRef, n: number): number {
  const ctrl = findPerm(state, source.id)?.controller ?? state.stack.find((s) => s.source.id === source.id)?.controller ?? source.owner;
  const tCtrl = target.kind === 'player' ? target.id : findPerm(state, target.id)?.controller;
  for (const w of w9Perms(state, undefined, (f) => f.damageMult)) {
    const d = W9OF(w)!.damageMult!;
    if (d.self23) { if (w.obj.id !== source.id || target.kind !== 'player' || (d.combat23 && !COMBAT_DMG)) continue; }
    else if (d.all23) { /* qualsiasi fonte, qualsiasi bersaglio */ }
    else if (d.anySrc23) { if (target.kind !== 'player' || target.id === w.controller || state.players[w.controller].lost) continue; }
    else if (w.controller !== ctrl) continue;
    else if (d.oppOnly && (tCtrl === undefined || tCtrl === ctrl)) continue;
    if (d.cr23) { const sp = findPerm(state, source.id); if (!sp || !isCreature(sp.obj)) continue; }
    if (d.noncombat && COMBAT_DMG) continue;
    n *= d.n;
  }
  return damagePlus(state, source, ctrl, target, n, COMBAT_DMG);
}

/** Perdite di vita: "whenever an opponent loses life" e "lose twice that much" (Bloodletter). */
function lifeWatch9(state: GameState) {
  const w = w9st(state);
  const prev = w.life;
  w.life = state.players.map((x) => x.life);
  if (!prev) return;
  for (const p of state.players) {
    const lost = (prev[p.id] ?? p.life) - p.life;
    if (lost <= 0 || p.lost) continue;
    let total = lost;
    const blood = w9Perms(state, state.active, (f) => f.doubleOppLifeLoss).length;
    if (blood && p.id !== state.active) {
      const extra = lost * (2 ** blood - 1);
      loseLife(state, p.id, extra);
      total += extra;
      log(state, `${p.name} perde ${extra} punti vita in più.`, p.id);
    }
    { const m31 = TSELF31.loseMul?.(state, p.id) ?? 0; if (m31 > 0) { const extra = total * (2 ** m31 - 1); loseLife(state, p.id, extra); total += extra; log(state, `${p.name} perde ${extra} punti vita in più.`, p.id); } }
    w.life[p.id] = p.life;
    note(state, { e: 'lose', p: p.id, n: total });
    const was20 = st11(state)[`ll18:${p.id}`];
    st11(state)[`ll18:${p.id}`] = state.turn;
    { const k = `lsN23:${p.id}`; const pv = st11(state)[k] as { t: number; n: number } | undefined; st11(state)[k] = { t: state.turn, n: (pv?.t === state.turn ? pv.n : 0) + total }; }
    { const k = `llTs23:${p.id}`; const pv = (st11(state)[k] as number[] | undefined) ?? []; if (!pv.includes(state.turn)) st11(state)[k] = [...pv.slice(-1), state.turn]; }
    for (const x of state.battlefield) {
      if (x.obj.token || x.obj.faceDown) continue;
      for (const t of scriptFor(x.obj.card).triggers) {
        if (t.event !== 'loseLife' || !t.filter) continue;
        if (t.filter.w16?.firstLoss20 && was20 === state.turn) continue;
        if (t.filter.whose === 'opponent' && x.controller === p.id) continue;
        if (t.filter.whose === 'you' && x.controller !== p.id) continue;
        pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), subjectPlayer: p.id, amount: total, ...(!t.supported && { unsupported: true }) });
      }
    }
  }
}

/** Ghostly Prison, Propaganda: le creature che attaccano chi le controlla costano {N} ciascuna. */
function attackTax9(state: GameState, player: PlayerId, attacks: Attack[]): Attack[] {
  const taxOf = (d: PlayerId) =>
    w9Perms(state, d, (f) => f.attackTax !== undefined).reduce((s, w) => s + (W9OF(w)!.attackTax! < 0 ? state.battlefield.filter((x) => x.controller === d && isType(x.obj, 'Enchantment')).length : W9OF(w)!.attackTax!), 0);
  let total = attacks.reduce((s, a) => s + taxOf(a.defender), 0);
  if (!total) return attacks;
  let plan = planPayment(state, player, parseCost(`{${total}}`));
  if (!plan) {
    if (state.players[player].isHuman) throw new IllegalAction(`Per attaccare così devi pagare {${total}} (tassa d'attacco) e non hai abbastanza mana.`);
    attacks = attacks.filter((a) => !taxOf(a.defender));
    total = attacks.reduce((s, a) => s + taxOf(a.defender), 0);
    if (!total) return attacks;
    plan = planPayment(state, player, parseCost(`{${total}}`));
    if (!plan) return [];
  }
  pay(state, player, plan);
  log(state, `${state.players[player].name} paga {${total}} per attaccare.`, player);
  return attacks;
}

/** Scelte di carte dell'ondata 9: ordine, numero esatto, cimiteri di tutti, cimitero come destinazione. */
function choiceCard9(state: GameState, player: PlayerId, c: Choice & { kind: 'card' }, ids: number[]): boolean {
  if (!(c.anyGrave || c.ordered || c.exact !== undefined || c.dest === 'graveyard' || c.control !== undefined || c.landsField || c.shareType)) return false;
  const p = state.players[player];
  if (c.shareType && ids.length === 2) {
    const [a, b] = ids.map((id) => p.library.find((x) => x.id === id)!);
    const basic = (o: CardObject) => ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].filter((t) => frontTypeLine(o.card).includes(t));
    if (!basic(a).some((t) => basic(b).includes(t))) throw new IllegalAction('Le due terre devono avere un tipo di terra in comune.');
  }
  if (c.exact !== undefined && ids.length !== Math.min(c.exact, c.ids.length)) throw new IllegalAction(`Scegli ${Math.min(c.exact, c.ids.length)} carte.`);
  const zp = c.from !== undefined ? state.players[c.from] : p;
  const zoneOf = (pl: PlayerState) => (c.zone === 'library' ? pl.library : c.zone === 'graveyard' ? pl.graveyard : c.zone === 'hand' ? pl.hand : pl.exile);
  const objs: CardObject[] = [];
  for (const id of ids) {
    for (const pl of c.anyGrave ? state.players : [zp]) {
      const z = zoneOf(pl);
      const o = z.find((x) => x.id === id);
      if (!o) continue;
      z.splice(z.indexOf(o), 1);
      objs.push(o);
      break;
    }
  }
  if (c.shuffle) rng(state).shuffle(p.library);
  if (c.dest === 'top') {
    for (const o of [...objs].reverse()) state.players[o.owner].library.unshift(o);
    log(state, `${p.name} mette ${objs.length === 1 ? 'una carta' : `${objs.length} carte`} in cima al grimorio.`, player);
    return true;
  }
  for (const o of objs) {
    if (c.dest === 'graveyard') {
      state.players[o.owner].graveyard.push(o);
      log(state, `${o.card.name} va nel cimitero.`, player);
    } else if (c.dest === 'discard') {
      state.players[o.owner].exile.push(o);
      log(state, `${p.name} esilia ${o.card.name}.`, player);
    } else if (c.dest === 'hand' && c.landsField && isLand(o)) {
      enterBattlefield(state, o, player).tapped = true;
      log(state, `${p.name} mette ${o.card.name} sul campo TAPpata.`, player);
    } else if (c.dest === 'hand') {
      p.hand.push(o);
      log(state, `${p.name} prende ${o.card.name} in mano.`, player);
    } else {
      const ctl = c.control !== undefined && c.control >= 0 ? c.control : player;
      const perm = enterBattlefield(state, o, ctl);
      if (c.tapped) perm.tapped = true;
      log(state, `${o.card.name} entra sul campo sotto il controllo di ${state.players[ctl].name}.`, player);
      if (c.thenDraw === -1 && cmcOf(o) > 0) {
        loseLife(state, p.id, cmcOf(o));
        log(state, `${p.name} perde ${cmcOf(o)} punti vita.`, player);
      }
    }
  }
  return true;
}

/** Riduzioni di costo dell'ondata 9 (undefined: non è uno dei nuovi tipi). */
function costReduction9(src: Permanent, k: string, obj: CardObject): boolean | undefined {
  if (k.startsWith('color:')) {
    const [c, cre] = k.slice(6).split(' ');
    return colorsOf(obj).includes(c as Color) && (!cre || isCreature(obj));
  }
  if (k.startsWith('colors:')) return colorsOf(obj).some((c) => k.slice(7).includes(c));
  if (k === 'aura') return hasSubtype(obj, 'Aura');
  if (k === 'equipment') return hasSubtype(obj, 'Equipment');
  if (k === 'chosenType') return isCreature(obj) && !!src.chosenType && hasSubtype(obj, src.chosenType);
  if (k === 'power4') return isCreature(obj) && Number(obj.card.power ?? 0) >= 4;
  return undefined;
}

/** "~ costa {1} in meno per ogni…". */
function selfCost9(state: GameState, obj: CardObject): number {
  const s = scriptFor(obj.card).selfCost;
  if (!s) return 0;
  const mine = creaturesOf(state, obj.owner);
  if (s === 'creatures on the battlefield') return state.battlefield.filter((x) => isCreature(x.obj)).length;
  if (s === 'total power') return mine.reduce((n, x) => n + Math.max(0, power(x)), 0);
  if (s === 'greatest power') return Math.max(0, ...mine.map(power));
  if (s.startsWith('ferocious:')) return mine.some((x) => power(x) >= 4) ? Number(s.slice(10)) : 0;
  if (s.startsWith('g19|')) {
    const [, n, g] = s.split('|');
    return gate9Open(state, obj.owner, g, { obj, controller: obj.owner }) ? Number(n) : 0;
  }
  if (s.startsWith('each19|')) return selfEach19(state, obj, s.split('|')[1]);
  // Ondata 20: un numero qualsiasi ("for each …", "where X is …").
  if (s.startsWith('c20|')) {
    const prev = SRC17;
    SRC17 = obj;
    try {
      return Math.max(0, evalCount(state, obj.owner, `c19:${s.slice(4)}`));
    } finally {
      SRC17 = prev;
    }
  }
  return selfCost15(state, obj, s);
}

/** "Gli avversari non possono lanciare magie" (Silence, Grand Abolisher, Teferi…). */
function silenced9(state: GameState, player: PlayerId): boolean {
  if ((state.castsThisTurn?.[player] ?? 0) >= 1 && state.battlefield.some((x) => !x.obj.faceDown && !!scriptFor(x.obj.card).oneSpell20)) return true;
  if ((state.w9?.silence ?? []).some((s) => s.turn === state.turn && s.player !== player && !s.noncreature)) return true;
  return state.active !== player && w9Perms(state, state.active, (f) => f.oppNoCastYourTurn).length > 0;
}
function silence9Noncreature(state: GameState, player: PlayerId): boolean {
  return (state.w9?.silence ?? []).some((s) => s.turn === state.turn && s.player !== player && s.noncreature);
}
/** Lampo concesso: "puoi lanciare magie come se avessero lampo". */
export function flash9(state: GameState, player: PlayerId, o: CardObject): boolean {
  if (X11OF(o)?.flashSac || flash14(state, o) || flash29(state, player, o) || flash30(state, player, o)) return true;
  if (X11OF(o)?.lampo30 && lampo30(state, player, o)) return true;
  if (flash312(state, player, o)) return true;
  if (X11OF(o)?.lampoC31 && lampoCosto31(state, player, o)) return true;
  if (flash31(state, player, o)) return true;
  if (X11OF(o)?.flashCond23 && gate9Open(state, player, String(X11OF(o)!.flashCond23))) return true;
  if ((state.w9?.flash ?? []).some((f) => f.player === player && f.turn === state.turn && (!f.sp22 || castSpec16(o, f.sp22)))) return true;
  return w9Perms(state, player, (f) => f.flashAll).some((w) => {
    const k = W9OF(w)!.flashAll;
    return k === 'all' || (typeof k === 'string' && k.startsWith('cs22:') && castSpec16(o, k.slice(5))) || (k === 'sorcery' && isType(o, 'Sorcery')) || (k === 'noncreature' && !isCreature(o)) || (k === 'auraEquipment' && (hasSubtype(o, 'Aura') || hasSubtype(o, 'Equipment')));
  });
}

/** Il costo di Canalizzare, con lo sconto per le creature leggendarie. */
export function channelCost(state: GameState, player: PlayerId, o: CardObject): ManaCost | undefined {
  const ch = scriptFor(o.card).channel;
  if (!ch) return undefined;
  const cost = parseCost(ch.cost);
  if (ch.legendDiscount) cost.generic = Math.max(0, cost.generic - creaturesOf(state, player).filter((x) => isType(x.obj, 'Legendary')).length);
  return cost;
}

/** Carte in mano con un'abilità attivabile dalla mano (Canalizzare) che si può usare adesso. */
export function channelableCards(state: GameState, player: PlayerId): CardObject[] {
  if (!isSorcerySpeed(state, player) && !canRespond(state, player)) return [];
  return state.players[player].hand.filter((o) => {
    if (scriptFor(o.card).channel?.z30) return zoneOk30(state, player, o);
    if (scriptFor(o.card).channel?.sorcery17 && !isSorcerySpeed(state, player)) return false;
    // Previsione: il motore non dà la priorità nel mantenimento, quindi vale fino al combattimento del proprio turno.
    if (scriptFor(o.card).channel?.forecast28 && (state.active !== player || !['upkeep', 'main1'].includes(state.step) || o.x11?.fore28 === state.turn || !extrasOk28(state, player, o, [{ cost17: scriptFor(o.card).channel!.pay28 }]))) return false;
    const c = channelCost(state, player, o);
    return !!c && !!planPayment(state, player, c);
  });
}

function channel9(state: GameState, player: PlayerId, id: number) {
  const p = state.players[player];
  const o = channelableCards(state, player).find((c) => c.id === id);
  if (!o) throw new IllegalAction('Non puoi usare questa abilità adesso.');
  const ch = scriptFor(o.card).channel!;
  if (ch.z30) { zoneGo30(state, player, o); return; }
  pay(state, player, planPayment(state, player, channelCost(state, player, o)!)!);
  if (ch.exile11) {
    p.hand.splice(p.hand.indexOf(o), 1);
    p.exile.push(o);
    log(state, `${p.name} esilia ${o.card.name} dalla mano.`, player);
    resolveEffects(state, player, o, ch.effects, [], undefined);
    return;
  }
  if (ch.forecast28) {
    if (ch.pay28) payExtras28(state, player, o, [{ cost17: ch.pay28 }]);
    bag(o).fore28 = state.turn;
    log(state, `${p.name} rivela ${o.card.name} dalla mano (previsione).`, player);
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: player, effects: ch.effects, text: `${o.card.name}: previsione.` });
    return;
  }
  const toField = ch.effects.some((e) => e.kind === 'c9' && e.id === 'selfToBattlefield');
  if (!toField) {
    p.hand.splice(p.hand.indexOf(o), 1);
    p.graveyard.push(o);
    log(state, `${p.name} canalizza ${o.card.name}.`, player);
  }
  pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: player, effects: ch.effects, text: `${o.card.name}: ${toField ? 'entra sul campo dalla mano' : 'canalizzare'}.` });
}

/** Scelte di più permanenti tuoi (Eerie Interlude, fuori fase, proliferare). */
function pickPerms9(state: GameState, player: PlayerId, why: 'flickerEnd' | 'phaseOut' | 'proliferate', perms: Permanent[]) {
  const p = state.players[player];
  if (why === 'proliferate') {
    const mine = perms.filter((x) => x.controller === player);
    const theirs = perms.filter((x) => x.controller !== player);
    proliferate(state, player, mine);
    // Sui permanenti degli avversari: un segnalino in più di ogni tipo che hanno.
    for (const x of theirs) {
      if ((x.counters ?? 0) > 0) addPlusCounters(state, x, 1);
      if ((x.counters ?? 0) < 0) x.counters = (x.counters ?? 0) - 1;
      if (x.loyalty !== undefined) x.loyalty++;
      if (x.named) for (const k of Object.keys(x.named)) if (x.named[k] > 0) x.named[k]++;
    }
    return;
  }
  for (const x of perms) {
    if (why === 'phaseOut') phaseOut(state, x);
    else exileUntilEnd(state, x);
  }
  if (perms.length) log(state, why === 'phaseOut' ? `${perms.length} permanenti di ${p.name} vanno fuori fase.` : `${p.name} esilia ${perms.length} creature: torneranno alla fine del turno.`, player);
}

/** "Return those cards at the beginning of the next end step". */
function returnAtEnd9(state: GameState) {
  const list = state.w9?.returnAtEnd ?? [];
  if (!list.length) return;
  state.w9!.returnAtEnd = [];
  for (const r of list) {
    const pl = state.players[r.player];
    const o = pl.exile.find((c) => c.id === r.obj);
    if (!o || pl.lost) continue;
    pl.exile.splice(pl.exile.indexOf(o), 1);
    enterBattlefield(state, o, r.player);
    log(state, `${o.card.name} torna sul campo.`, r.player);
  }
}

// ───────────────────────── Ondata 10 ─────────────────────────

/** Sovraccarico: gli effetti "each" colpiscono anche i permanenti con anti-malocchio. */
let NO_TARGETING = false;
/** Ondata 29: esegue un effetto già "mirato" su oggetti che non sono bersagli (niente anti-malocchio), e l'ultimo bersaglio usato. */
export function noTarget29(f: () => void) {
  const sv = NO_TARGETING;
  NO_TARGETING = true;
  try { f(); } finally { NO_TARGETING = sv; }
}
export const last29 = (): TargetRef | undefined => LAST16;

/** Il costo alternativo si può usare adesso? */
export function alt10Usable(state: GameState, player: PlayerId, obj: CardObject): boolean {
  const a = scriptFor(obj.card).alt10;
  const p = state.players[player];
  if (!a || !p.hand.includes(obj)) return false;
  if (a.life && p.life <= a.life) return false;
  if (a.pitch && !pitchCards10(state, player, obj).length) return false;
  if (a.cost20 && !cost17Ok(state, player, alt20Perm(obj, player), { cost17: a.cost20 } as ActivatedAbility)) return false;
  const c14 = altCond14(state, player, obj, a.cond) ?? altCond15(state, player, obj, a.cond);
  if (c14 !== undefined) return c14;
  if (a.cond?.startsWith('land23:')) { const [, x, y] = a.cond.split(':'); return opponents(state, player).some((o) => state.battlefield.some((z) => z.controller === o.id && hasSubtype(z.obj, x))) && state.battlefield.some((z) => z.controller === player && hasSubtype(z.obj, y)); }
  if (a.cond?.startsWith('g23:')) return gate9Open(state, player, a.cond.slice(4));
  switch (a.cond) {
    case 'notYourTurn': return state.active !== player;
    case 'swamp': return state.battlefield.some((x) => x.controller === player && /\bSwamp\b/.test(typeLine(x.obj)));
    case 'creatures13': return state.battlefield.filter((x) => isCreature(x.obj)).length >= 13;
    case 'opp3spells': return opponents(state, player).some((o) => (state.castsThisTurn?.[o.id] ?? 0) >= 3);
    case 'sacWhite': return creaturesOf(state, player).some((x) => !x.obj.token && !x.obj.isToken && colorsOf(x.obj).includes('W'));
  }
  return true;
}

/** Le carte che si possono esiliare per Force of Will / Force of Negation. */
export function pitchCards10(state: GameState, player: PlayerId, obj: CardObject): CardObject[] {
  const a = scriptFor(obj.card).alt10;
  if (!a?.pitch) return [];
  return state.players[player].hand.filter((o) => o !== obj && o.card.colors.includes(a.pitch as Color));
}

/** Ondata 20: la magia in mano come "permanente" per i costi dell'ondata 17. */
function alt20Perm(obj: CardObject, player: PlayerId): Permanent {
  return { obj, controller: player } as Permanent;
}

/** Ondata 20: le scelte per pagare il costo alternativo (sacrificare, TAPpare…). */
export function altSteps20(state: GameState, player: PlayerId, obj: CardObject): CostStep17[] {
  const a = scriptFor(obj.card).alt10;
  return a?.cost20 ? costSteps17(state, player, alt20Perm(obj, player), { cost17: a.cost20 } as ActivatedAbility) : [];
}

function alt10Check(state: GameState, player: PlayerId, obj: CardObject, ch: CastChoices) {
  if (!alt10Usable(state, player, obj)) throw new IllegalAction('Il costo alternativo non si può pagare adesso.');
  const a = scriptFor(obj.card).alt10!;
  if (a.cost20) cost17Check(state, player, alt20Perm(obj, player), { cost17: a.cost20 } as ActivatedAbility, ch.cost20);
  if (a.pitch && ch.exile?.length && !pitchCards10(state, player, obj).some((o) => o.id === ch.exile![0])) throw new IllegalAction('Scegli una carta blu dalla mano da esiliare.');
}

function alt10Pay(state: GameState, player: PlayerId, obj: CardObject, ch: CastChoices) {
  const a = scriptFor(obj.card).alt10!;
  const p = state.players[player];
  if (a.life) {
    p.life -= a.life; paga31(state, p.id, a.life);
    log(state, `${p.name} paga ${a.life} punti vita.`, player);
  }
  if (a.pitch) {
    const cands = pitchCards10(state, player, obj);
    const o = (ch.exile?.length ? cands.find((c) => c.id === ch.exile![0]) : undefined) ?? [...cands].sort((x, y) => x.card.cmc - y.card.cmc)[0];
    if (o) {
      p.hand.splice(p.hand.indexOf(o), 1);
      p.exile.push(o);
      bag(obj).shoal30 = cmcOf(o);
      log(state, `${p.name} esilia ${o.card.name} dalla mano.`, player);
    }
  }
  if (a.kind === 'overload') log(state, `${p.name} usa il Sovraccarico.`, player);
  if (a.cost20) payCost17(state, player, alt20Perm(obj, player), { cost17: a.cost20 } as ActivatedAbility, ch.cost20);
  if (a.cond === 'sacWhite') {
    const cands = creaturesOf(state, player).filter((x) => !x.obj.token && !x.obj.isToken && colorsOf(x.obj).includes('W'));
    const v = (ch.sacrifice !== undefined ? cands.find((x) => x.obj.id === ch.sacrifice) : undefined) ?? cheapest(state, cands);
    if (v) {
      log(state, `${p.name} sacrifica ${nm(state, v.obj)} invece di pagare il costo.`, player);
      sacrifice(state, v);
    }
  }
}

function resolveC10(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined, item: StackItem | undefined): boolean {
  const p = state.players[player];
  switch (e.id) {
    case 'overloadAll': {
      const inner = e.inner ?? [];
      NO_TARGETING = true;
      try {
        const ts = inner[0] ? legalTargets(state, player, inner[0], source) : [];
        for (const t of ts) resolveEffects(state, player, source, inner, [t], item);
      } finally {
        NO_TARGETING = false;
      }
      return true;
    }
    case 'nobleH23': {
      for (const q of alivePlayers(state)) {
        const mine = state.battlefield.filter((y) => y.controller === q.id && isCreature(y.obj));
        if (!mine.length) continue;
        if (q.isHuman) { pickPerms11(state, q.id, source, 'nobleH23', mine, 'su quale creatura metti due segnalini +1/+1? (nessuna = rifiuti)', 0, 1); bag(source).nobleBy23 = player as never; continue; }
        const best = [...mine].sort((a, b) => permValue0(b) - permValue0(a))[0];
        addPlusCounters(state, best, 2);
        log(state, `${q.name} mette due segnalini +1/+1 su ${nm(state, best.obj)}.`, q.id);
        if (q.id !== player) { const pf = (st11(state).pf23 ??= {}) as Record<number, PlayerId[]>; (pf[player] ??= []).push(q.id); log(state, `${state.players[player].name} ha protezione da ${q.name} fino al suo prossimo turno.`, player); }
      }
      return true;
    }
    case 'valakut23': {
      const ids = new Set((state.impulse10 ?? []).filter((x) => x.src23 === source.id).map((x) => x.obj));
      let n = 0;
      for (const q of state.players) for (const o of q.exile.filter((x) => ids.has(x.id))) { q.exile.splice(q.exile.indexOf(o), 1); q.graveyard.push(o); n++; }
      state.impulse10 = (state.impulse10 ?? []).filter((x) => x.src23 !== source.id);
      if (n) for (const q of opponents(state, player)) if (!q.lost) dealDamage(state, source, { kind: 'player', id: q.id }, n);
      return true;
    }
    case 'exileTopSelf': {
      const o = p.library.shift();
      if (o) {
        LASTZ22 = o.id;
        p.exile.push(o);
        log(state, `${p.name} esilia ${o.card.name} dalla cima del grimorio.`, player);
      }
      return true;
    }
    case 'chaosWarp': {
      const perm = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!perm) return true;
      const owner = state.players[perm.obj.owner];
      removePermanent(state, perm, 'hand');
      const i = owner.hand.indexOf(perm.obj);
      if (i >= 0) {
        owner.hand.splice(i, 1);
        owner.library.push(perm.obj);
      }
      rng(state).shuffle(owner.library);
      const top = owner.library[0];
      log(state, `${nm(state, perm.obj)} viene mescolato nel grimorio di ${owner.name}${top ? `, che rivela ${top.card.name}` : ''}.`, player);
      if (top && !isType(top, 'Instant') && !isType(top, 'Sorcery')) {
        owner.library.shift();
        enterBattlefield(state, top, owner.id);
      }
      return true;
    }
    case 'fabledPassage': {
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
      const eff = parseEffects('Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.') ?? [];
      resolveEffects(state, player, source, eff.map((x) => (x.kind === 'search' ? { ...x, tapped: lands + 1 < 4 } : x)), [], item);
      return true;
    }
    case 'heraldsHorn': {
      const top = p.library[0];
      const perm = findPerm(state, source.id);
      if (!top) return true;
      const tl = top.card.faces?.[0]?.typeLine ?? top.card.typeLine;
      const ok = /\bCreature\b/.test(tl) && !!perm?.chosenType && (new RegExp(`\\b${perm.chosenType}\\b`).test(tl) || /\bChangeling\b/i.test(top.card.oracleText));
      if (!ok) {
        if (p.isHuman) log(state, `${source.card.name}: in cima c'è ${top.card.name}.`, player);
        return true;
      }
      askOpt10(state, player, source, { why: 'heraldsHorn', options: [`Metti ${top.card.name} in mano`, 'Lasciala in cima'], min: 1, max: 1, ai: [0], ids: [top.id] }, `in cima c'è ${top.card.name}, del tipo scelto.`);
      return true;
    }
    case 'inspiringCall': {
      const cs = creaturesOf(state, player).filter((c) => (c.counters ?? 0) > 0);
      for (const c of cs) addTemp(c, 0, 0, ['indestructible']);
      drawCards(state, player, cs.length);
      return true;
    }
    case 'freeFromHand': {
      const n = e.n ?? 0;
      const cands = p.hand.filter((o) => !isLand(o) && cmcOf(o) <= n && isPlayable(o.card) && (!e.s || castSpec16(o, String(e.s))));
      if (!cands.length) return true;
      const best = [...cands].sort((a, b) => cmcOf(b) - cmcOf(a));
      askOpt10(state, player, source, { why: 'freeFromHand', options: best.map((o) => o.card.name), min: 0, max: 1, ai: [0], ids: best.map((o) => o.id) }, `quale magia lanci gratis?`);
      return true;
    }
    case 'gainPerSpell':
      gainLife(state, player, (e.n ?? 1) * (state.castsThisTurn?.[player] ?? 0));
      return true;
    case 'gainPerBig':
      gainLife(state, player, (e.n ?? 1) * creaturesOf(state, player).filter((c) => power(c) >= 4).length);
      return true;
    case 'ignition': {
      const c = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!c) return true;
      const n = power(c);
      for (const x of state.battlefield.filter((y) => isCreature(y.obj) && y !== c)) dealDamage(state, c.obj, { kind: 'perm', id: x.obj.id }, n);
      for (const o of opponents(state, player)) dealDamage(state, c.obj, { kind: 'player', id: o.id }, n);
      return true;
    }
    case 'livingDeath': {
      const exiled = state.players.map((q) => {
        const cs = q.graveyard.filter((o) => isCreature(o));
        q.graveyard = q.graveyard.filter((o) => !cs.includes(o));
        q.exile.push(...cs);
        return cs;
      });
      for (const c of state.battlefield.filter((x) => isCreature(x.obj))) sacrifice(state, c);
      state.players.forEach((q, i) => {
        for (const o of exiled[i]) {
          q.exile.splice(q.exile.indexOf(o), 1);
          enterBattlefield(state, o, q.id);
        }
      });
      log(state, 'Living Death: le creature dei cimiteri tornano, quelle sul campo vengono sacrificate.', player);
      return true;
    }
    case 'thresholdBB':
      if (p.graveyard.length >= 7) {
        p.manaPool.push('B', 'B');
        log(state, `Soglia: ${p.name} aggiunge altri {B}{B}.`, player);
      }
      return true;
    case 'doubleAllMine':
      for (const c of creaturesOf(state, player)) addTemp(c, Math.max(0, power(c)), Math.max(0, toughness(c)));
      log(state, `Le creature di ${p.name} raddoppiano forza e costituzione.`, player);
      return true;
    case 'fieldOfDead': {
      const names = new Set(state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).map((x) => x.obj.card.name));
      if (names.size >= 7) makeToken(state, player, 'Zombie', 2, 2, ['B'], []);
      return true;
    }
    case 'goreclaw':
      for (const c of creaturesOf(state, player).filter((x) => power(x) >= 4)) addTemp(c, 1, 1, ['trample']);
      return true;
    case 'allIsDust':
      for (const x of state.battlefield.filter((y) => colorsOf(y.obj).length > 0)) sacrifice(state, x);
      log(state, 'Ogni giocatore sacrifica i permanenti colorati.', player);
      return true;
    case 'archon': {
      const who = target?.kind === 'player' ? target.id : undefined;
      if (who !== undefined) {
        edictFor(state, who, 1, 'creature', source);
        if (state.players[who].hand.length) discardCards(state, who, 1);
        loseLife(state, state.players[who].id, 3);
        log(state, `${state.players[who].name} perde 3 punti vita.`, player);
      }
      drawCards(state, player, 1);
      gainLife(state, player, 3);
      return true;
    }
    case 'sacMay': {
      const cands = state.battlefield.filter((x) => x.controller === player && permMatches(x.obj, e.s ?? 'land'));
      if (!cands.length) return true;
      const sorted = [...cands].sort((a, b) => (cheapest(state, [a, b]) === a ? -1 : 1));
      SAC_MAY10.set(source.id, e.inner ?? []);
      askOpt10(state, player, source, { why: 'sacMay', options: sorted.map((x) => x.obj.card.name), min: 0, max: 1, ai: [0], ids: sorted.map((x) => x.obj.id) }, `sacrifichi un permanente (${e.s === 'land' ? 'una terra' : e.s})? Scegli quale, o nessuno.`);
      return true;
    }
    case 'lastMarch': {
      const n = Math.max(0, ...creaturesOf(state, player).map((c) => toughness(c)));
      drawCards(state, player, n);
      const cs = p.hand.filter((o) => isCreature(o));
      if (!cs.length) return true;
      if (p.isHuman) {
        askChoice(state, player, source, { kind: 'card', ids: cs.map((o) => o.id), zone: 'hand', dest: 'battlefield', optional: true, max: cs.length }, `${source.card.name}: scegli le creature da mettere sul campo dalla mano.`);
        return true;
      }
      for (const o of cs) {
        p.hand.splice(p.hand.indexOf(o), 1);
        enterBattlefield(state, o, player);
      }
      log(state, `${p.name} mette sul campo ${cs.length} creature dalla mano.`, player);
      return true;
    }
    case 'counterEachVig':
      for (const c of creaturesOf(state, player)) {
        addPlusCounters(state, c, 1);
        addTemp(c, 0, 0, ['vigilance']);
      }
      log(state, `${p.name} mette un segnalino +1/+1 su ogni sua creatura.`, player);
      return true;
    case 'thassa': {
      const x = devotionTo(state, player, 'U');
      if (x >= p.library.length) {
        p.labWin = true;
        log(state, `${p.name}: devozione al blu ${x}, il grimorio ha ${p.library.length} carte. Vince la partita!`, player);
        return true;
      }
      const top = p.library.slice(0, x);
      if (!top.length) return true;
      if (p.isHuman) {
        askChoice(state, player, source, { kind: 'card', ids: top.map((o) => o.id), zone: 'library', dest: 'top', optional: true, max: 1, rest: { ids: top.map((o) => o.id), to: 'bottom' } }, `${source.card.name}: scegli fino a una carta da tenere in cima; le altre vanno in fondo.`);
        return true;
      }
      const lands = state.battlefield.filter((y) => y.controller === player && isLand(y.obj)).length;
      const keep = [...top].sort((a, b) => (isLand(b) ? (lands < 5 ? 5 : 0) : 6) - (isLand(a) ? (lands < 5 ? 5 : 0) : 6))[0];
      p.library.splice(0, top.length);
      const rest = top.filter((o) => o !== keep);
      rng(state).shuffle(rest);
      p.library.unshift(keep);
      p.library.push(...rest);
      log(state, `${p.name} guarda le prime ${top.length} carte.`, player);
      return true;
    }
    case 'culling': {
      const victims = state.battlefield.filter((x) => !isLand(x.obj) && cmcOf(x.obj) <= 2);
      let n = 0;
      for (const v of victims) {
        destroy(state, v);
        if (!state.battlefield.includes(v)) n++;
      }
      if (!n) return true;
      askOpt10(state, player, source, { why: 'culling', options: [...Array(n + 1).keys()].map((k) => `${k} {B} e ${n - k} {G}`), min: 1, max: 1, ai: [p.colorIdentity.includes('B') ? n : 0], n }, `${n} permanenti distrutti: quanto mana nero e quanto verde?`);
      return true;
    }
    case 'factOrFiction': {
      if (fofHuman13(state, player, source)) return true;
      const top = p.library.splice(0, 5);
      if (!top.length) return true;
      // Un avversario (dell'IA) separa: la carta migliore da sola contro le altre.
      const best = [...top].sort((a, b) => cmcOf(b) - cmcOf(a))[0];
      const piles = [[best], top.filter((o) => o !== best)];
      FOF10.set(source.id, piles);
      log(state, `${p.name} rivela ${top.map((o) => o.card.name).join(', ')}. Pile: [${best.card.name}] e [${piles[1].map((o) => o.card.name).join(', ')}].`, player);
      askOpt10(state, player, source, { why: 'factOrFiction', options: piles.map((pl) => pl.map((o) => o.card.name).join(', ') || '(vuota)'), min: 1, max: 1, ai: [piles[1].length >= 3 ? 1 : 0] }, 'quale pila metti in mano? (L\'altra va nel cimitero.)');
      return true;
    }
    case 'uncounterNext':
      (state.uncounterNext10 ??= []).push({ player, turn: state.turn });
      log(state, `La prossima magia di ${p.name} in questo turno non può essere neutralizzata.`, player);
      return true;
    case 'destroyThenSearch': {
      const x = tPerm10(state, target);
      if (!x) return true;
      const ctrl = x.controller;
      destroy(state, x);
      const eff = parseEffects('Search your library for a basic land card, put it onto the battlefield, then shuffle.') ?? [];
      for (const who of e.s === 'both' ? [ctrl, player] : [ctrl]) if (!state.players[who].lost) resolveEffects(state, who, source, eff, [], item);
      return true;
    }
    case 'greaterGood':
      drawCards(state, player, LAST_SAC10);
      discardCards(state, player, 3);
      return true;
    case 'helm': {
      const eq = findPerm(state, source.id);
      const host = eq?.attachedTo !== undefined ? findPerm(state, eq.attachedTo) : undefined;
      if (!host) return true;
      const base = host.obj.front ?? host.obj.card;
      const fake: CardObject = { ...host.obj, card: { ...base, typeLine: base.typeLine.replace(/^Legendary /, '') }, front: undefined };
      for (const t of tokenCopy(state, player, fake)) t.permKw = [...(t.permKw ?? []), 'haste'];
      log(state, `${p.name} crea una copia non leggendaria di ${host.obj.card.name}.`, player);
      return true;
    }
    case 'allMinus': {
      const n = e.n ?? 0;
      for (const c of state.battlefield.filter((x) => isCreature(x.obj))) addTemp(c, -n, -n);
      log(state, `Tutte le creature prendono -${n}/-${n}.`, player);
      return true;
    }
    default:
      return resolveC11(state, player, source, e, target, item);
  }
}

/** Carte esiliate che `player` può giocare in questo turno (Jeska's Will, Ragavan…). */
export function impulseCards10(state: GameState, player: PlayerId): CardObject[] {
  const list = (state.impulse10 ?? []).filter((x) => x.player === player && impOk17(state, x) && !((st11(state).due30 ?? []) as { p: PlayerId; ids: number[]; n: number }[]).some((d) => d.p === player && d.ids.includes(x.obj) && d.ids.filter((i) => !state.players.some((q) => q.exile.some((o) => o.id === i))).length >= d.n));
  const own22 = state.players[player].exile.filter((o) => !!X11OF(o)?.castEx22 && !isLand(o));
  own22.push(...exiled29(state, player));
  own22.push(...exCast312(state, player).filter((o) => !own22.includes(o)));
  if (!list.length) return own22;
  return [...new Set([...state.players.flatMap((q) => q.exile).filter((o) => list.some((x) => x.obj === o.id)), ...own22])];
}

/** Il permanente che permette di giocare la carta in cima al grimorio (Oracle of Mul Daya, Bolas's Citadel…). */
export function topRule10(state: GameState, player: PlayerId, obj: CardObject): CardObject | undefined {
  const land = isLand(obj);
  const tl = obj.card.faces?.[0]?.typeLine ?? obj.card.typeLine;
  const perm = w9Perms(state, player, (f) => {
    if (land) return f.landsFromTop || f.castFromTop === 'citadel' || f.castFromTop === 'all21';
    if (f.castFromTop === 'all21' || (f.castFromTop?.startsWith('spec21:') && castSpec16(obj, f.castFromTop.slice(7)))) return true;
    return f.castFromTop === 'citadel' || (f.castFromTop === 'artifactColorless' && (/\bArtifact\b/.test(tl) || !obj.card.colors.length));
  })[0] ?? (!land ? w9Perms(state, player, (f) => f.castFromTop === 'chosenTypeCreature').find((x) => /\bCreature\b/.test(tl) && !!x.chosenType && (new RegExp(`\\b${x.chosenType}\\b`).test(tl) || obj.card.keywords.includes('Changeling'))) : undefined);
  return perm?.obj ?? topRule29(state, player, obj);
}

/**
 * Il giocatore può guardare la carta in cima al proprio grimorio quando vuole (Realmwalker,
 * Vizier of the Menagerie, Future Sight, Courser of Kruphix, Oracle of Mul Daya…).
 */
export function canSeeTop(state: GameState, player: PlayerId): boolean {
  if (w9Perms(state, player, (f) => !!f.castFromTop || !!f.landsFromTop).length) return true;
  return state.battlefield.some((x) => x.controller === player && !x.obj.faceDown && /look at the top card of your library (?:at )?any time|play with the top card of your library revealed/i.test(x.obj.card.oracleText));
}

/** La carta in cima al grimorio, se una regola permette di lanciarla. */
function topCastable10(state: GameState, player: PlayerId): CardObject[] {
  const top = state.players[player].library[0];
  if (!top || isLand(top)) return [];
  const src = topRule10(state, player, top);
  if (!src) return [];
  if (scriptFor(src.card).statics.w9?.castFromTop === 'citadel' && state.players[player].life <= top.card.cmc) return [];
  return [top];
}

/** Lanciata gratis (Bolas's Citadel: si paga in punti vita; esilio "senza pagare"). */
function freeCast10(state: GameState, obj: CardObject): boolean {
  const pid = obj.owner;
  const p = state.players[pid];
  if (p.library[0] === obj) return scriptFor(topRule10(state, pid, obj)?.card ?? obj.card).statics.w9?.castFromTop === 'citadel';
  return (state.impulse10 ?? []).some((x) => x.obj === obj.id && x.free && impOk17(state, x));
}

/** Esilia `cards` e li rende giocabili da `player` fino a fine turno. */
/** Ondata 22: l'ultima carta macinata o esiliata dalla cima ("You may play that card this turn"). */
export let LASTZ22: number | undefined;
/** Ondata 24: per i moduli di mechanics/ (l'ultima carta spostata a cui "that card" si riferisce). */
export function setLastZ22(id: number | undefined) { LASTZ22 = id; }
/** Ondata 22: carte esiliate dal campo durante la risoluzione corrente ("those cards"). */
let EXW22: number[] = [];

/** Ondata 17/18: una carta esiliata è ancora giocabile? ("until the end of your next turn"). */
function impOk17(state: GameState, x: { player: PlayerId; turn: number; next17?: boolean; exp17?: number; src23?: number }): boolean {
  if (!playable30(state, x)) return false;
  if (!imp312(state, x)) return false;
  if (TSELF31.playable?.(state, x) === false) return false;
  if (x.turn === state.turn || x.src23 !== undefined) return true;
  if (!x.next17) return false;
  if (x.exp17 === undefined && state.active === x.player && state.turn > x.turn) x.exp17 = state.turn;
  return x.exp17 === undefined || x.exp17 === state.turn;
}

/** Danni da combattimento ai giocatori in questo passo (per "one or more creatures you control deal combat damage"). */
let CD10: { atk: Permanent; defender: PlayerId; n: number }[] | undefined;

function oneOrMoreCombat10(state: GameState, hits: { atk: Permanent; defender: PlayerId; n: number }[]) {
  const keys = new Set(hits.map((h) => `${h.atk.controller}:${h.defender}`));
  const once25 = new Set<string>();
  for (const k of keys) {
    const [ctrl, def] = k.split(':').map(Number) as [PlayerId, PlayerId];
    const mine = hits.filter((h) => h.atk.controller === ctrl && h.defender === def);
    for (const x of state.battlefield.filter((b) => b.controller === ctrl)) {
      for (const t of scriptFor(x.obj.card).triggers.filter((t) => t.event === 'oneOrMoreCombat')) {
        const who = t.filter?.spell?.startsWith('sub22:') ? mine.filter((h) => hasSubtype(h.atk.obj, t.filter!.spell!.slice(6))) : t.filter?.spell === 'artifact' ? mine.filter((h) => isType(h.atk.obj, 'Artifact')) : t.filter?.spell === 'boosted11' ? mine.filter((h) => power(h.atk) > pt(h.atk.obj.card.power)) : mine;
        if (!who.length) continue;
        if (t.filter?.spell === 'players25') { const k25 = `${x.obj.id}:${t.text}`; if (once25.has(k25)) continue; once25.add(k25); }
        pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: ctrl, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), subjectPlayer: def, amount: who.reduce((a, h) => a + h.n, 0) });
      }
    }
  }
}

/** Chiede una scelta a parole: all'umano con una domanda, all'IA subito. */
export function askOpt10(state: GameState, player: PlayerId, source: CardObject, c: Omit<Choice & { kind: 'opt' }, 'kind' | 'perm'>, text: string) {
  const choice: Choice = { kind: 'opt', perm: source.id, ...c };
  if (state.players[player].isHuman) {
    askChoice(state, player, source, choice, `${source.card.name}: ${text}`);
    return;
  }
  const item: StackItem = { id: -1, kind: 'trigger', source, controller: player, effects: [], text: '', choice };
  resolveOpt10(state, player, item, choice as Choice & { kind: 'opt' }, c.ai ?? [...Array(Math.min(c.min, c.options.length)).keys()]);
}

function resolveOpt10(state: GameState, player: PlayerId, item: StackItem, c: Choice & { kind: 'opt' }, picks: number[]) {
  const p = state.players[player];
  const src = item.source;
  // Le scelte degli effetti definiti in mechanics/ (registro).
  { const def = effectDef(c.why) ?? effectDef(c.why.split(':')[0]); if (def?.pick && def.pick({ state, player, choice: c, picks, ids: (c.ids ?? []) as number[], src })) return; }
  switch (c.why) {
    default:
      resolveOpt10b(state, player, item, c, picks, src);
  }
}
function resolveOpt10b(state: GameState, player: PlayerId, item: StackItem, c: Choice & { kind: 'opt' }, picks: number[], src: CardObject) {
  const p = state.players[player];
  void item;
  switch (c.why) {
    case 'culling': {
      const k = picks[0] ?? 0;
      const n = c.n ?? 0;
      for (let i = 0; i < k; i++) p.manaPool.push('B');
      for (let i = 0; i < n - k; i++) p.manaPool.push('G');
      log(state, `${p.name} aggiunge ${k} {B} e ${n - k} {G}.`, player);
      return;
    }
    case 'factOrFiction': {
      const piles = FOF10.get(src.id) ?? [];
      FOF10.delete(src.id);
      piles.forEach((pl, i) => (i === picks[0] ? p.hand : p.graveyard).push(...pl));
      log(state, `${p.name} prende in mano ${piles[picks[0] ?? 0]?.length ?? 0} carte.`, player);
      return;
    }
    case 'moxDiamond': {
      const land = p.hand.find((o) => o.id === c.ids?.[picks[0] ?? -1]);
      if (!land) {
        p.graveyard.push(src);
        log(state, `${src.card.name} va nel cimitero.`, player);
        return;
      }
      discardObj(state, player, land);
      log(state, `${src.card.name} entra nel campo di battaglia.`, player);
      enterBattlefield(state, src, player);
      return;
    }
    case 'clone': {
      const id29 = c.ids?.[picks[0] ?? -1] ?? -1;
      const of = findPerm(state, id29) ?? cloneCandidates10(state, player, src).find((x) => x.obj.id === id29);
      clone10Apply(state, player, src, of);
      return;
    }
    case 'sacMay': {
      const perm = findPerm(state, c.ids?.[picks[0] ?? -1] ?? -1);
      const found = scriptFor(src.card).triggers.flatMap((t) => t.effects).find((x): x is Effect & { kind: 'c9' } => x.kind === 'c9' && x.id === 'sacMay');
      const inner = SAC_MAY10.get(src.id) ?? found?.inner ?? [];
      SAC_MAY10.delete(src.id);
      if (!perm) return;
      sacrifice(state, perm);
      log(state, `${p.name} sacrifica ${perm.obj.card.name}.`, player);
      resolveEffects(state, player, src, inner, [], item);
      return;
    }
    case 'freeFromHand': {
      const o = p.hand.find((x) => x.id === c.ids?.[picks[0] ?? -1]);
      if (o) castFreeAsAbility(state, player, o, src.card.name);
      return;
    }
    case 'heraldsHorn': {
      const top = p.library[0];
      if (picks[0] !== 0 || !top || top.id !== c.ids?.[0]) return;
      p.library.shift();
      p.hand.push(top);
      log(state, `${p.name} rivela ${top.card.name} e la mette in mano (${src.card.name}).`, player);
      return;
    }
    default:
      resolveOpt11(state, player, item, c, picks, src);
  }
}

/** Mana Drain: alla tua prossima fase principale aggiungi {C}. */
function manaDrain10(state: GameState) {
  const list = state.manaDrain10 ?? [];
  const mine = list.filter((x) => x.player === state.active);
  if (!mine.length) return;
  state.manaDrain10 = list.filter((x) => x.player !== state.active);
  const p = state.players[state.active];
  const n = mine.reduce((a, x) => a + x.n, 0);
  for (let i = 0; i < n; i++) p.manaPool.push('C');
  log(state, `${p.name} aggiunge ${n} mana {C} (Mana Drain).`, state.active);
}

/** Regole statiche dell'ondata 10 sulle caratteristiche. */
function statics10(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const src of state.battlefield) {
    const f = W9OF(src);
    if (f?.colorAnthem && src.chosenColor) for (const c of creaturesOf(state, src.controller).filter((x) => colorsOf(x.obj).includes(src.chosenColor!))) add(c.obj.id, { power: f.colorAnthem.p, toughness: f.colorAnthem.t, keywords: [] });
    if (f?.coatOfArms) {
      const cs = state.battlefield.filter((x) => isCreature(x.obj));
      const types = (x: Permanent) => (frontTypeLine(x.obj.card).split(' — ')[1] ?? '').split(' ').filter(Boolean);
      for (const c of cs) {
        const mine = types(c);
        const n = cs.filter((o) => o !== c && types(o).some((t) => mine.includes(t))).length;
        if (n) add(c.obj.id, { power: n, toughness: n, keywords: [] });
      }
    }
    if (!f?.selfPer) continue;
    if (f.selfPer.g25 && !gateOpen(src.obj, { min: f.selfPer.g25 })) continue;
    const mine = state.battlefield.filter((x) => x.controller === src.controller);
    const n =
      f.selfPer.what === 'artifact' ? mine.filter((x) => isType(x.obj, 'Artifact')).length
      : f.selfPer.what === 'land' ? mine.filter((x) => isLand(x.obj)).length
      : f.selfPer.what === 'creature' ? mine.filter((x) => isCreature(x.obj)).length
      : new Set(mine.flatMap((x) => colorsOf(x.obj))).size;
    add(src.obj.id, { power: n * f.selfPer.p, toughness: n * f.selfPer.t, keywords: [] });
  }
  for (const pl of state.players) {
    for (const o of pl.graveyard) {
      const g = scriptFor(o.card).statics.w9?.fromGrave;
      if (!g || !state.battlefield.some((x) => x.controller === pl.id && new RegExp(`\\b${g.land}\\b`).test(typeLine(x.obj)))) continue;
      for (const c of creaturesOf(state, pl.id)) add(c.obj.id, { power: 0, toughness: 0, keywords: [g.kw] });
    }
  }
}

/** "You may sacrifice …. If you do, …": gli effetti in attesa della scelta. */
const SAC_MAY10 = new Map<number, Effect[]>();

/** I permanenti che una carta "entra come copia" può copiare. */
function cloneCandidates10(state: GameState, player: PlayerId, obj: CardObject): Permanent[] {
  const c = scriptFor(obj.card).clone10;
  if (!c) return [];
  if (c.x29?.c && !gate9Open(state, player, c.x29.c)) return [];
  const gy29 = cloneGy29(state, player, c);
  if (gy29) return gy29;
  return state.battlefield.filter((x) => {
    if (x.obj.faceDown || !cloneOk29(state, player, c.x29, x)) return false;
    switch (c.from) {
      case 'artifactOrCreature': return isCreature(x.obj) || isType(x.obj, 'Artifact');
      case 'artifact': return isType(x.obj, 'Artifact');
      case 'creatureOrPwYou': return x.controller === player && (isCreature(x.obj) || isType(x.obj, 'Planeswalker'));
      case 'creatureMv': return isCreature(x.obj) && cmcOf(x.obj) <= (obj.xPaid ?? 0) + 1;
      case 'creatureAny': return isCreature(x.obj);
      case 'land': return isLand(x.obj);
      case 'spec19': return (!c.ctl || (c.ctl === 'you' ? x.controller === player : x.controller !== player)) && x.obj.id !== obj.id && permSpec18(x, c.spec ?? 'creature');
    }
    return false;
  });
}

/** Una magia "entra come copia" che si risolve: l'umano sceglie, l'IA prende la migliore. */
function clone10Enter(state: GameState, player: PlayerId, obj: CardObject): boolean {
  if (!scriptFor(obj.card).clone10 || obj.orig10) return false;
  const cands = cloneCandidates10(state, player, obj).sort((a, b) => permValue0(b) - permValue0(a));
  if (!cands.length) return false;
  if (state.players[player].isHuman) {
    askChoice(state, player, obj, { kind: 'opt', perm: obj.id, why: 'clone', options: cands.map((x) => `${x.obj.card.name} (${state.players[x.controller].name})`), min: 0, max: 1, ids: cands.map((x) => x.obj.id) }, `${obj.card.name}: cosa vuoi copiare? (Nessuna = entra come sé stessa)`);
    return true;
  }
  clone10Apply(state, player, obj, cands[0]);
  return true;
}

function clone10Apply(state: GameState, player: PlayerId, obj: CardObject, of: Permanent | undefined) {
  const c = scriptFor(obj.card).clone10;
  if (of && c) {
    const base = of.obj.front ?? of.obj.orig10 ?? of.obj.card;
    let tl = of.obj.card.typeLine;
    if (c.extra === 'artifact' && !/\bArtifact\b/.test(tl)) tl = `Artifact ${tl}`;
    if (c.extra === 'counter') tl = tl.replace(/^Legendary /, '');
    if (c.extra === 'bird') tl = tl.replace(/ — /, ' — Bird ');
    if (c.notLegend) tl = tl.replace(/^Legendary /, '');
    if (c.add) {
      const sup = c.add.split(' ').filter((w) => /^[a-z]/.test(w)).map((w) => w[0].toUpperCase() + w.slice(1));
      const sub = c.add.split(' ').filter((w) => /^[A-Z]/.test(w));
      const [l, r] = tl.split(' — ');
      tl = `${sup.filter((w) => !new RegExp(`\\b${w}\\b`).test(l)).map((w) => `${w} `).join('')}${l}${sub.length || r ? ` — ${[r, ...sub].filter(Boolean).join(' ')}` : ''}`;
    }
    const kwTxt = c.kws?.length ? `${c.kws.map((k) => k[0].toUpperCase() + k.slice(1)).join(', ')}\n` : '';
    const copy: Card = { ...of.obj.card, typeLine: tl, ...(c.extra === 'bird' && { oracleText: `Flying\n${of.obj.card.oracleText}` }), ...(kwTxt && { oracleText: `${kwTxt}${of.obj.card.oracleText}`, keywords: [...(of.obj.card.keywords ?? []), ...c.kws!.map((k) => k[0].toUpperCase() + k.slice(1))] }), ...(c.keepName && { name: obj.card.name }), ...(c.pt && { power: String(c.pt[0]), toughness: String(c.pt[1]) }) };
    if (c.txt20) copy.oracleText = `${copy.oracleText}\n${c.txt20}.`;
    void base;
    obj.orig10 = obj.card;
    obj.card = cloneCard29(copy, c.x29, obj.orig10);
    log(state, `${obj.orig10.name} entra come copia di ${of.obj.card.name}.`, player);
  } else log(state, `${obj.card.name} entra nel campo di battaglia.`, player);
  const perm = enterBattlefield(state, obj, player);
  if (of && c?.extra === 'tapped') perm.tapped = true;
  if (of && c?.extra === 'hasteEot') {
    addTemp(perm, 0, 0, ['haste']);
    (st11(state).revertAtEnd ??= []).push(obj.id);
  }
  if (of && c?.ctr) addPlusCounters(state, perm, c.ctr);
  if (of) cloned29(state, player, perm, of, c?.x29, (n) => addPlusCounters(state, perm, n));
  if (of && c?.extra === 'counter') {
    if (isType(obj, 'Planeswalker')) perm.loyalty = (perm.loyalty ?? 0) + 1;
    else addPlusCounters(state, perm, 1);
  }
}

/** Cambio di bersaglio in attesa della scelta: la magia e i bersagli possibili. */

/** Fact or Fiction: le due pile in attesa della scelta. */
const FOF10 = new Map<number, CardObject[][]>();
/** Forza dell'ultima creatura sacrificata come costo (Altar of Dementia, Greater Good). */
let LAST_SAC10 = 0;
/** La forza della creatura sacrificata come costo (per mechanics/). */
export const lastSacPower = () => LAST_SAC10;

export function tPerm10(state: GameState, target: TargetRef | undefined): Permanent | undefined {
  return target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
}

/** Mox Diamond: entra solo scartando una terra. */
function moxDiamond10(state: GameState, player: PlayerId, obj: CardObject): boolean {
  if (!scriptFor(obj.card).moxDiamond10) return false;
  const p = state.players[player];
  const lands = p.hand.filter(isLand);
  askOpt10(state, player, obj, { why: 'moxDiamond', options: lands.map((o) => `Scarta ${o.card.name}`), min: 0, max: 1, ai: lands.length ? [0] : [], ids: lands.map((o) => o.id) }, 'scarti una terra per farlo entrare? (Nessuna = va nel cimitero)');
  return true;
}

/** Raddoppio delle abilità innescate (Panharmonicon, Ancient Greenwarden, Veyran, Harmonic Prodigy, Roaming Throne…). */
/** Ondata 27: "If a creature attacking/dying (o un permanente che entra) causes a triggered ability…" (Isshin, Teysa, Yarok). */
function doubles27(state: GameState, d: Permanent, k: string, event: TriggerEvent, cause: CardObject): boolean {
  const [, what, who, spec] = k.split(':');
  const evs: Record<string, string[]> = {
    attacking: ['attacks', 'creatureAttacks', 'equippedAttacks', 'enchantedAttacks', 'attacksYou18', 'anyAttack21', 'alone16', 'youAttack16'],
    dying: ['dies', 'creatureDies', 'permDies', 'equippedDies', 'enchDies16'],
    entering: ['etb', 'creatureEtb', 'permEtb', 'landfall'],
  };
  if (!evs[what]?.includes(event)) return false;
  if (who === 'you' && (findPerm(state, cause.id)?.controller ?? cause.owner) !== d.controller) return false;
  return spec === 'permanent' || castSpec16(cause, spec);
}

function double10(state: GameState, item: StackItem | undefined, event: TriggerEvent, cause: CardObject) {
  if (item?.kind !== 'trigger') return;
  trig31(state, item, event, cause);
  const src = item.source;
  const srcPerm = findPerm(state, src.id);
  const tl = frontTypeLine(src.card);
  let n = 0;
  for (const d of w9Perms(state, item.controller, (f) => f.triggerDouble)) {
    const k = W9OF(d)!.triggerDouble;
    const entering = event === 'etb' || event === 'creatureEtb' || event === 'permEtb' || event === 'landfall';
    if (k === 'etbArtifactCreature' && entering && (isCreature(cause) || isType(cause, 'Artifact'))) n++;
    else if (k === 'landEtb' && entering && isLand(cause)) n++;
    else if (k === 'instantSorcery' && event === 'cast' && (isType(cause, 'Instant') || isType(cause, 'Sorcery'))) n++;
    else if (k === 'legendary' && /\bLegendary\b/.test(tl) && /\bCreature\b/.test(tl)) n++;
    else if (k === 'shamanWizard' && (hasSubtype(src, 'Shaman') || (hasSubtype(src, 'Wizard') && src.id !== d.obj.id))) n++;
    else if (k === 'chosenType' && src.id !== d.obj.id && isCreature(src) && !!d.chosenType && hasSubtype(src, d.chosenType)) n++;
    else if (k?.startsWith('w27:') && doubles27(state, d, k, event, cause)) n++;
    else if (k === 'smallPower' && srcPerm && isCreature(src) && power(srcPerm) <= 2) n++;
  }
  n += extraTriggers29(state, item.controller, src, event, cause);
  n += ACT31.trig?.(state, item.source.id) ?? 0;
  n += extra31(state, item, event, cause);
  for (let i = 0; i < n; i++) pushStack(state, { ...item, id: state.nextId++ });
  if (n) log(state, `L'abilità di ${src.card.name} si innesca ${n === 1 ? 'una volta in più' : `${n} volte in più`}.`, item.controller);
}

// ───────────────────────── Ondata 11 ─────────────────────────

/** Lo stato in uso (per le regole che servono dove lo stato non arriva: tipi, filtri). */
let ST11: GameState | undefined;
const X11OF = (o: CardObject) => (o.token ? undefined : scriptFor(o.card).x11);
/** I permanenti (e gli emblemi) con la regola `key` nel copione. */
export const x11Perms = (state: GameState, key: string, player?: PlayerId) => (state.emblems?.length ? [...state.battlefield, ...emblemPerms(state)] : state.battlefield).filter((x) => (player === undefined || x.controller === player) && !x.obj.faceDown && X11OF(x.obj)?.[key] !== undefined);
/** Ondata 29: una regola nuova nel copione di una carta (le pedine non ne hanno). */
export const scriptX29 = (o: CardObject, k: string) => X11OF(o)?.[k];
export const st11 = (state: GameState) => (state.x11 ??= {});
/** Ondata 28: per il registro del turno (mechanics/turn-log.ts): il tipo della faccia, la risoluzione in corso, il soggetto di "that creature". */
export const frontTl28 = (o: CardObject): string => frontTypeLine(o.card);
/** Chi controlla la magia o abilità che si sta risolvendo (chi "mette" i segnalini). */
export const actor28 = (): PlayerId | undefined => ITEM21?.controller;
/** Ondata 31: l'oggetto che si sta risolvendo adesso. */
export const adesso31 = (): StackItem | undefined => (IN_RES21 ? ITEM21 : undefined);
/** Il giocatore bersaglio di ciò che si sta risolvendo. */
export const target28 = (): PlayerId | undefined => ITEM21?.targets?.find((t) => t.kind === 'player')?.id as PlayerId | undefined;
/** Ondata 29: l'innesco che si sta risolvendo, o quello in cima alla pila mentre se ne scelgono i bersagli. */
export const trig29 = (state: GameState): StackItem | undefined => (IN_RES21 ? ITEM21 : state.stack[state.stack.length - 1]);
/** Un numero ("c19:…") visto da `src`. */
export function count29(state: GameState, player: PlayerId, src: CardObject | undefined, code: string): number {
  const [sv, it] = [SRC17, ITEM21];
  SRC17 = src ?? sv;
  if (!IN_RES21) ITEM21 = trig29(state) ?? it;
  try { return evalCount(state, player, code); } finally { SRC17 = sv; ITEM21 = it; }
}
/** "That many" per il resto della risoluzione. */
export function setAmount28(n: number) {
  if (ITEM21) ITEM21.amount = n;
}
/** Segnalini -1/-1 messi su un permanente (per gli inneschi che li guardano). */
export function minus28(state: GameState, x: Permanent, n: number, by: PlayerId | undefined) {
  n = counters29(state, x, '-1/-1', n, by);
  x.counters = (x.counters ?? 0) - n;
  if (n > 0) notePerm(state, 'ctr', x, { n, f: '-1/-1', q: by });
}
/** Le pedine create dall'effetto che si sta risolvendo. */
export const newTokens28 = (state: GameState) => state.battlefield.filter((y) => y.obj.id >= NT21 && (y.obj.token || y.obj.isToken));
/** Il giocatore per cui si sta contando ("attacking them"). */
export const thp28 = (): PlayerId | undefined => THP20;
export function item28(): number | undefined;
export function item28(what: 'player'): PlayerId | undefined;
export function item28(what?: 'player'): number | undefined {
  return what ? ITEM21?.subjectPlayer ?? THP20 : RES28;
}
/** Ondata 31: la fonte dell'abilità che si sta risolvendo (per "tokens created with ~"). */
export const resolving31 = (): number | undefined => (RES28 === undefined ? undefined : ITEM21?.source.id);
/** L'oggetto dell'evento che ha fatto scattare l'innesco, se c'è (la terra che è entrata), prima dei bersagli. */
export const eventSubject28 = (state: GameState): CardObject | undefined => (ITEM21?.subject !== undefined && ITEM21.subject !== ITEM21.source.id ? findPerm(state, ITEM21.subject)?.obj : undefined);
export function lastSubject28(state: GameState, self?: CardObject): CardObject | undefined {
  const ids = [LAST16?.kind === 'perm' ? LAST16.id : undefined, ITEM21?.targets?.find((t) => t.kind === 'perm')?.id, ITEM21?.subject !== self?.id ? ITEM21?.subject : undefined].filter((x): x is number => x !== undefined);
  for (const id of ids) {
    const o = findPerm(state, id)?.obj ?? state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand]).find((c) => c.id === id) ?? state.stack.find((it) => it.source.id === id)?.source;
    if (o) return o;
  }
  return self;
}
/** L'oggetto in pila che si sta risolvendo (per "this way"). */
let RES28: number | undefined;
let IF28: { i: number | undefined; p: PlayerId; s: string; r: boolean } | undefined;
export const bag = (x: { x11?: Bag11 }) => (x.x11 ??= {});
export const ANY11: Color[] = ['W', 'U', 'B', 'R', 'G'];

function tl11(o: CardObject): string {
  return frontTypeLine(o.card);
}

/** Opzioni "nessuna" + carte: per l'umano, l'IA prende la prima. */
/** Ondata 23: le carte rivelate; chi ha lanciato ne sceglie una da far scartare. */
function revDisc23b(state: GameState, caster: PlayerId, src: CardObject, revealed: number[]) {
  const d = JSON.parse(String(bag(src).rd23 ?? '{}')) as { q: number; c: number };
  const q = state.players[d.q];
  const cs = revealed.map((id) => q.hand.find((x) => x.id === id)).filter((o): o is CardObject => !!o);
  if (!cs.length) return;
  log(state, `${q.name} rivela ${cs.map((o) => o.card.name).join(', ')}.`, d.q);
  pickCards11(state, caster, src, 'rdB23', bestFirst(cs), `quale carta fai scartare a ${q.name}?`, 1, 1, [0]);
}
export function pickCards11(state: GameState, player: PlayerId, source: CardObject, why: string, cards: CardObject[], text: string, min = 0, max = 1, ai?: number[], n?: number) {
  askOpt10(state, player, source, { why, options: cards.map((o) => o.card.name), min: Math.min(min, cards.length), max: Math.min(max, cards.length), ai: ai ?? (cards.length ? [...Array(Math.min(max, cards.length)).keys()] : []), ids: cards.map((o) => o.id), ...(n !== undefined && { n }) }, text);
}
export function pickPerms11(state: GameState, player: PlayerId, source: CardObject, why: string, perms: Permanent[], text: string, min = 0, max = 1, ai?: number[], n?: number) {
  askOpt10(state, player, source, { why, options: perms.map((x) => `${x.obj.card.name}${x.controller !== player ? ` (${state.players[x.controller].name})` : ''}`), min: Math.min(min, perms.length), max: Math.min(max, perms.length), ai: ai ?? (perms.length ? [...Array(Math.min(max, perms.length)).keys()] : []), ids: perms.map((x) => x.obj.id), ...(n !== undefined && { n }) }, text);
}
export const bestFirst = (cs: CardObject[]) => [...cs].sort((a, b) => cmcOf(b) - cmcOf(a));
export const worstFirst = (ps: Permanent[]) => [...ps].sort((a, b) => permValue0(a) - permValue0(b));

function fromZones(state: GameState, o: CardObject) {
  for (const q of state.players) for (const z of [q.library, q.hand, q.graveyard, q.exile]) if (z.includes(o)) z.splice(z.indexOf(o), 1);
}

/** Pedina con un nome e P/F, eventualmente TAPpata e attaccante. */

/** Combattimenti extra: dopo la fase principale si può tornare al combattimento. */
export function extraCombats11(state: GameState): number {
  const e = st11(state).extraCombat;
  return e && e.turn === state.turn ? e.n : 0;
}
export function addExtraCombat11(state: GameState, untapAll = false) {
  const e = st11(state).extraCombat;
  st11(state).extraCombat = { turn: state.turn, n: (e?.turn === state.turn ? e.n : 0) + 1, untap: untapAll || e?.untap };
  log(state, `Ci sarà una fase di combattimento aggiuntiva.`, state.active);
}

/** Il giocatore ha protezione da tutto? */
export function protAll11(state: GameState, pid: PlayerId): boolean {
  const pr = st11(state).protAll as Record<number, number> | undefined;
  return !!pr && pr[pid] !== undefined;
}

function resolveC11(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined, item: StackItem | undefined): boolean {
  const p = state.players[player];
  const human = p.isHuman;
  const tp = () => tPerm10(state, target);
  const srcPerm = () => findPerm(state, source.id);
  switch (e.id) {
    case 'cantBlock11': {
      const x = tp();
      if (x) bag(x).noBlockTurn = state.turn;
      const more = state.battlefield.filter((c) => c !== x && isCreature(c.obj) && c.controller !== player);
      if (x) log(state, `${nm(state, x.obj)} non può bloccare in questo turno.`, player);
      if (more.length) pickPerms11(state, player, source, 'cantBlock2', worstFirst(more).reverse(), 'scegli una seconda creatura che non può bloccare (facoltativo).', 0, 1);
      return true;
    }
    case 'biteCounter11': {
      const x = tp();
      if (!x) return true;
      addPlusCounters(state, x, 1);
      const foes = state.battlefield.filter((c) => isCreature(c.obj) && c.controller !== player && !hasKw(c.obj, 'hexproof') && !hasKw(c.obj, 'shroud'));
      if (foes.length) pickPerms11(state, player, source, 'bite11', [...foes].sort((a, b) => permValue0(b) - permValue0(a)), `${x.obj.card.name} infligge danno pari alla sua forza a quale creatura?`, 1, 1, [0], x.obj.id);
      return true;
    }
    case 'archdruid11': {
      const cs = p.library.filter((o) => isCreature(o) || isLand(o));
      if (!cs.length) return true;
      pickCards11(state, player, source, 'archdruid', bestFirst(cs), 'quale carta creatura o terra cerchi?', 1, 1);
      return true;
    }
    case 'hexInd11': {
      const x = tp();
      if (x) addTemp(x, 0, 0, ['hexproof', 'indestructible']);
      return true;
    }
    case 'hexIndAll11':
      for (const x of state.battlefield.filter((c) => c.controller === player)) addTemp(x, 0, 0, ['hexproof', 'indestructible']);
      return true;
    case 'esper11': {
      const caster = item?.subjectPlayer;
      if (caster === undefined) return true;
      const sp = srcPerm();
      const xv = sp ? Math.max(0, power(sp)) : 0;
      const q = state.players[caster];
      const plan = xv > 0 ? planPayment(state, caster, { generic: xv, pips: [] }) : { tap: [], pool: [] };
      if (!plan) {
        drawCards(state, player, 1);
        log(state, `${q.name} non può pagare {${xv}}: ${p.name} pesca (${source.card.name}).`, player);
        return true;
      }
      if (xv === 0) {
        log(state, `${source.card.name}: X è 0, ${q.name} paga {0}.`, player);
        return true;
      }
      askOpt10(state, caster, source, { why: 'esperPay', options: [`Paga {${xv}}`, `Non pagare: ${p.name} pesca`], min: 1, max: 1, ai: [availableMana(state, caster) >= xv + 3 ? 0 : 1], n: xv, ids: [player] }, `paghi {${xv}} o ${p.name} pesca una carta?`);
      return true;
    }
    case 'loseNamed11': {
      const n = srcPerm()?.named?.[e.s!] ?? 0;
      if (n) {
        loseLife(state, p.id, n);
        log(state, `${p.name} perde ${n} punti vita (${source.card.name}).`, player);
      }
      return true;
    }
    case 'teferiProt11': {
      (st11(state).protAll ??= {})[player] = state.turn;
      (st11(state).lifeLock ??= {})[player] = { life: p.life, until: 'next' };
      const mine = state.battlefield.filter((x) => x.controller === player);
      for (const x of mine) phaseOut(state, x);
      log(state, `${p.name}: punti vita bloccati, protezione da tutto; ${mine.length} permanenti escono di fase.`, player);
      return true;
    }
    case 'sagaLevel11': {
      source.charge = e.n;
      return true;
    }
    case 'victimize11': {
      const cs = p.graveyard.filter((o) => isCreature(o));
      if (!cs.length || !creaturesOf(state, player).length) return true;
      pickCards11(state, player, source, 'victimize', bestFirst(cs), 'scegli fino a due carte creatura dal cimitero da riportare.', 1, 2);
      return true;
    }
    case 'imprint11': {
      const cs = p.hand.filter((o) => (e.s === 'instant2' ? isType(o, 'Instant') && cmcOf(o) <= 2 : !isType(o, 'Artifact') && !isLand(o)));
      if (!cs.length) return true;
      pickCards11(state, player, source, 'imprint', e.s === 'instant2' ? bestFirst(cs) : [...cs].sort((a, b) => cmcOf(a) - cmcOf(b)), 'quale carta imprimi (esili dalla mano)?', 0, 1);
      return true;
    }
    case 'isochron11': {
      const id = srcPerm() && bag(srcPerm()!).imprinted;
      const o = state.players.flatMap((q) => q.exile).find((c) => c.id === id);
      if (!o) return true;
      const copy: CardObject = { id: state.nextId++, card: o.card, owner: player, isCommander: false, x11: { copy: true } };
      castFreeAsAbility(state, player, copy, source.card.name);
      return true;
    }
    case 'hideaway11': {
      const top = p.library.slice(0, e.n ?? 4);
      if (!top.length) return true;
      const sp = srcPerm();
      if (sp) bag(sp).hideTop = top.map((o) => o.id);
      pickCards11(state, player, source, 'hideaway', bestFirst(top), 'quale carta nascondi (esiliata a faccia in giù)? Le altre vanno in fondo.', 1, 1);
      return true;
    }
    case 'hideawayPlay11': {
      const sp = srcPerm() ?? state.battlefield.find((x) => x.obj.id === source.id);
      const id = sp?.x11?.hidden ?? source.x11?.hidden;
      const o = state.players.flatMap((q) => q.exile).find((c) => c.id === id);
      if (!o) return true;
      const ok = e.s === 'ok29' ? true : e.s === 'power10' ? creaturesOf(state, player).reduce((n, c) => n + Math.max(0, power(c)), 0) >= 10
        : e.s === 'attacked3' ? (st11(state).attackedN?.[player]?.turn === state.turn && st11(state).attackedN[player].n >= 3)
        : opponents(state, player).some((q) => (st11(state).dmgTurn?.[q.id]?.turn === state.turn ? st11(state).dmgTurn[q.id].n : 0) >= 7);
      if (!ok) {
        log(state, `${source.card.name}: la condizione non è soddisfatta.`, player);
        return true;
      }
      o.faceDown = undefined;
      o.token = undefined;
      if (sp) sp.x11!.hidden = undefined;
      if (isLand(o)) {
        state.players[o.owner].exile.splice(state.players[o.owner].exile.indexOf(o), 1);
        enterBattlefield(state, o, player);
        log(state, `${p.name} gioca ${o.card.name} nascosta.`, player);
        return true;
      }
      state.players[o.owner].exile.splice(state.players[o.owner].exile.indexOf(o), 1);
      castFreeAsAbility(state, player, o, source.card.name);
      return true;
    }
    case 'animateDead11': {
      const cs = state.players.flatMap((q) => q.graveyard).filter((o) => isCreature(o));
      if (!cs.length) return true;
      pickCards11(state, player, source, 'animateDead', bestFirst(cs), 'quale creatura riporti sul campo (da qualsiasi cimitero)?', 1, 1);
      return true;
    }
    case 'rebirth11': {
      const x = tp();
      if (x) bag(x.obj).rebirth = state.turn;
      return true;
    }
    case 'scute11': {
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
      if (lands >= 6 && srcPerm()) tokenCopy(state, player, source);
      else makeToken(state, player, 'Insect', 1, 1, ['G']);
      return true;
    }
    case 'sylvan11': {
      if (state.active !== player) return true;
      askOpt10(state, player, source, { why: 'sylvan', options: ['Pesca due carte in più', 'No'], min: 1, max: 1, ai: [0] }, 'peschi due carte in più?');
      return true;
    }
    case 'amass11': {
      let army = state.battlefield.find((x) => x.controller === player && hasSubtype(x.obj, 'Army'));
      if (!army) army = makeToken(state, player, 'Orc Army', 0, 0, ['B'])[0];
      if (!army) return true;
      addPlusCounters(state, army, (e.n ?? 1));
      log(state, `${p.name} ammassa Orchi ${e.n ?? 1}.`, player);
      return true;
    }
    case 'etali11': {
      const cards: CardObject[] = [];
      for (const q of alivePlayers(state)) {
        if (e.n) {
          while (q.library.length) {
            const o = q.library.shift()!;
            q.exile.push(o);
            if (!isLand(o)) {
              cards.push(o);
              break;
            }
          }
        } else {
          const o = q.library.shift();
          if (o) {
            q.exile.push(o);
            if (!isLand(o)) cards.push(o);
          }
        }
      }
      if (!cards.length) return true;
      pickCards11(state, player, source, 'etali', bestFirst(cards), 'quali magie lanci gratis?', 0, cards.length);
      return true;
    }
    case 'realityShift11': {
      const x = tp();
      if (!x) return true;
      const ctl = x.controller;
      removePermanent(state, x, 'exile');
      manifest11(state, ctl);
      return true;
    }
    case 'finale11': {
      const xv = item?.x ?? source.xPaid ?? 0;
      const cs = [...p.library, ...p.graveyard].filter((o) => isCreature(o) && cmcOf(o) <= xv);
      if (cs.length) pickCards11(state, player, source, 'finale', bestFirst(cs), `quale creatura metti sul campo (valore di mana ${xv} o meno)?`, 0, 1, [0], xv);
      else if (xv >= 10) finaleBoost11(state, player, xv);
      return true;
    }
    case 'braids11': {
      const mine = state.battlefield.filter((x) => x.controller === player && /\b(Artifact|Creature|Enchantment|Land|Planeswalker)\b/.test(typeLine(x.obj)));
      if (!mine.length) return true;
      pickPerms11(state, player, source, 'braids', worstFirst(mine), 'puoi sacrificare un permanente (Braids).', 0, 1, [0]);
      return true;
    }
    case 'shadowspear11':
      st11(state).shadowspear = { turn: state.turn, player };
      log(state, `I permanenti degli avversari di ${p.name} perdono anti-malocchio e indistruttibile.`, player);
      return true;
    case 'ozolithMove11': {
      const sp = srcPerm();
      const n = sp?.x11?.ozolith ?? 0;
      const cs = creaturesOf(state, player);
      if (!sp || !n || !cs.length) return true;
      pickPerms11(state, player, source, 'ozolith', [...cs].sort((a, b) => permValue0(b) - permValue0(a)), `sposti ${n} segnalini +1/+1 su una creatura?`, 0, 1, [0]);
      return true;
    }
    case 'guardianProject11': {
      const o = state.battlefield.find((x) => x.obj.id === item?.subject)?.obj;
      if (!o) return true;
      const dup = state.battlefield.some((x) => x.controller === player && x.obj !== o && isCreature(x.obj) && x.obj.card.name === o.card.name) || p.graveyard.some((c) => isCreature(c) && c.card.name === o.card.name);
      if (!dup) drawCards(state, player, 1);
      return true;
    }
    case 'sevinne11': {
      const cs = p.graveyard.filter((o) => !isType(o, 'Instant') && !isType(o, 'Sorcery') && cmcOf(o) <= 3 && o !== source);
      if (!cs.length) return true;
      pickCards11(state, player, source, 'sevinne', bestFirst(cs), 'quale permanente (valore di mana 3 o meno) riporti sul campo?', 1, 1, undefined, item?.flashback ? 1 : 0);
      return true;
    }
    case 'pact11':
      (st11(state).pacts ??= []).push({ player, cost: e.s, name: source.card.name });
      return true;
    case 'indCounter11': {
      const sp = srcPerm();
      if (sp) {
        bag(sp).indestructible = true;
        log(state, `${sp.obj.card.name} prende un segnalino indistruttibile.`, player);
      }
      return true;
    }
    case 'lure11':
      st11(state).lure = { turn: state.turn, player };
      log(state, `Le creature degli avversari di ${p.name} devono attaccare in questo turno, se possono.`, player);
      return true;
    case 'entish11': {
      const n = creaturesOf(state, player).some((c) => power(c) >= 4) ? 3 : 2;
      resolveEffects(state, player, source, [{ kind: 'search', n, filter: 'basic land', dest: 'battlefield', tapped: true, upTo: true }], [], item);
      return true;
    }
    case 'birgi11':
      p.manaPool.push('R');
      bag(p).birgi = { turn: state.turn, n: (p.x11?.birgi?.turn === state.turn ? p.x11.birgi.n : 0) + 1 };
      log(state, `${p.name} aggiunge {R} (${source.card.name}).`, player);
      return true;
    case 'becomeArtifact11': {
      const x = tp();
      if (x) bag(x.obj).artTurn = state.turn;
      return true;
    }
    case 'veil11': {
      const blueBlack = opponents(state, player).some((q) => (st11(state).castColors?.[q.id]?.turn === state.turn) && /[UB]/.test(st11(state).castColors[q.id].c));
      if (blueBlack) drawCards(state, player, 1);
      (st11(state).uncounterTurn ??= {})[player] = state.turn;
      for (const x of state.battlefield.filter((c) => c.controller === player)) bag(x).hexFromUB = state.turn;
      log(state, `Le magie di ${p.name} non possono essere neutralizzate in questo turno; i suoi permanenti hanno anti-malocchio dal blu e dal nero.`, player);
      return true;
    }
    case 'valakut11': {
      if (!p.hand.length) {
        drawCards(state, player, 1);
        return true;
      }
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
      const worst = [...p.hand].sort((a, b) => discardValue(a, lands) - discardValue(b, lands));
      pickCards11(state, player, source, 'valakut', worst, 'quali carte metti in fondo al grimorio? Peschi quelle più una.', 0, p.hand.length, worst.map((_, i) => i).slice(0, Math.max(0, worst.length - 3)));
      return true;
    }
    case 'necro11': {
      const o = p.library.shift();
      if (!o) return true;
      o.faceDown = true;
      p.exile.push(o);
      (st11(state).necro ??= []).push({ player, id: o.id });
      log(state, `${p.name} esilia a faccia in giù la carta in cima al grimorio (la prende alla fine del turno).`, player);
      return true;
    }
    case 'giveToOpp11': {
      const sp = srcPerm();
      const opps = opponents(state, player);
      if (!sp || !opps.length) return true;
      askOpt10(state, player, source, { why: 'giveToOpp', options: opps.map((q) => q.name), min: 1, max: 1, ai: [0], ids: opps.map((q) => q.id) }, `a quale avversario dai il controllo di ${source.card.name}?`);
      return true;
    }
    case 'ripples11': {
      const milled = millCards(state, p, 3);
      log(state, `${p.name} macina ${milled.map((o) => o.card.name).join(', ')}.`, player);
      if (!milled.length || p.life <= 3 || !planPayment(state, player, { generic: 1, pips: [] })) return true;
      pickCards11(state, player, source, 'ripples', bestFirst(milled), 'paghi {1} e 3 vita per prenderne una in mano?', 0, 1, p.life > 15 ? [0] : []);
      return true;
    }
    case 'hearthHome11': {
      const mine = creaturesOf(state, player).filter((c) => c.obj.owner === player && !c.obj.isCommander);
      pickPerms11(state, player, source, 'hearthHome', [...mine].sort((a, b) => permValue0(b) - permValue0(a)), 'esili fino a una tua creatura (torna subito sul campo)?', 0, 1, []);
      return true;
    }
    case 'maze11': {
      const x = tp();
      if (!x) return true;
      x.tapped = false;
      bag(x).noCombatDmg = state.turn;
      log(state, `${nm(state, x.obj)} viene STAPpata: nessun danno da combattimento da o verso di lei.`, player);
      return true;
    }
    case 'sawInHalf11': {
      const x = tp();
      if (!x) return true;
      const ctl = x.controller;
      const of = x.obj;
      const pw = Math.ceil(power(x) / 2);
      const tg = Math.ceil(toughness(x) / 2);
      removePermanent(state, x, 'graveyard');
      if (state.battlefield.includes(x)) return true;
      if (!of.token) for (let i = 0; i < 2; i++) tokenCopy(state, ctl, of, { power: pw, toughness: tg });
      return true;
    }
    case 'addendum11':
      for (const c of creaturesOf(state, player)) addTemp(c, 0, 0, ['indestructible']);
      log(state, `Le creature di ${p.name} diventano indistruttibili.`, player);
      if (state.active === player && (state.step === 'main1' || state.step === 'main2')) resolveEffects(state, player, source, e.inner ?? [], [], item);
      return true;
    case 'emry11': {
      const cs = p.graveyard.filter((o) => isType(o, 'Artifact'));
      if (!cs.length) return true;
      pickCards11(state, player, source, 'emry', bestFirst(cs), 'quale artefatto potrai lanciare dal cimitero in questo turno?', 1, 1);
      return true;
    }
    case 'deathrite11': {
      const cs = state.players.flatMap((q) => q.graveyard).filter((o) => (e.s === 'land' ? isLand(o) : e.s === 'creature' ? isCreature(o) : isType(o, 'Instant') || isType(o, 'Sorcery')));
      if (!cs.length) return true;
      pickCards11(state, player, source, 'deathrite', cs, 'quale carta esili da un cimitero?', 1, 1, undefined, e.s === 'land' ? 0 : e.s === 'creature' ? 2 : 1);
      return true;
    }
    case 'torment11': {
      const n = item?.x ?? source.xPaid ?? 0;
      st11(state).torment = { player, left: n, src: source.id, opp: 0 };
      torment11(state, source);
      return true;
    }
    case 'fireCrystal11': {
      const x = tp();
      if (!x) return true;
      for (const t of tokenCopy(state, player, x.obj)) {
        addTemp(t, 0, 0, ['haste']);
        (st11(state).sacAtEnd ??= []).push(t.obj.id);
      }
      return true;
    }
    case 'squids11': {
      const n = Math.max(0, source.x11?.lastCounters ?? 0);
      for (let i = 0; i < n; i++) makeToken(state, player, 'Squid', 1, 1, ['U'], ['islandwalk']);
      if (n) log(state, `${p.name} crea ${n} Calamari 1/1.`, player);
      return true;
    }
    case 'animosity11': {
      const atk = findPerm(state, item?.subject ?? -1);
      if (!atk) return true;
      const types = (o: CardObject) => (tl11(o).split(' — ')[1] ?? '').split(' ').filter(Boolean);
      const mine = types(atk.obj);
      const n = state.attacks.filter((a) => a.attacker !== atk.obj.id).map((a) => findPerm(state, a.attacker)).filter((x) => x && (hasKw(x.obj, 'changeling') || types(x.obj).some((t) => mine.includes(t)))).length;
      if (n) addTemp(atk, n, 0);
      return true;
    }
    case 'destAllT23': {
      if (target?.kind !== 'player') return true;
      for (const x of state.battlefield.filter((y) => y.controller === target.id && castSpec16(y.obj, String(e.s)))) {
        if (e.m === 2) { x.controller = player; x.enteredTurn = state.turn; log(state, `${state.players[player].name} prende il controllo di ${nm(state, x.obj)}.`, player); }
        else if (e.m === 1) removePermanent(state, x, 'exile'); else destroy(state, x);
      }
      return true;
    }
    case 'lifeAll23': {
      const ps = alivePlayers(state);
      const v = e.m === 1 ? Math.max(...ps.map((q) => q.life)) : Math.min(...ps.map((q) => q.life));
      for (const q of ps) { if (q.life < v) gainLife(state, q.id, v - q.life); else if (q.life > v) { q.life = v; } }
      log(state, `Ogni giocatore ora ha ${v} punti vita.`, player);
      return true;
    }
    case 'noCastT23': {
      const who = e.m === 0 ? (target?.kind === 'player' ? [target.id] : []) : state.players.filter((q) => e.m === 2 || q.id !== player).map((q) => q.id);
      for (const q of who) ((st11(state).noCastT23 ??= []) as { p: PlayerId; t: number; s: string }[]).push({ p: q, t: state.turn, s: String(e.s) });
      log(state, `${who.map((q) => state.players[q].name).join(', ')} non può lanciare magie (${e.s}) in questo turno.`, player);
      return true;
    }
    case 'crown23': {
      const me = state.battlefield.find((x) => x.obj.id === source.id);
      const en = findPerm(state, me?.attachedTo ?? ATT23.get(source.id) ?? -1);
      const pe = (e.inner as Effect[] | undefined)?.[0] as { power: number; toughness: number; keywords: Keyword[] } | undefined;
      if (!en || !pe) return true;
      const sub = (o: CardObject) => (frontTypeLine(o.card).split(/[—-]/)[1] ?? '').trim().split(/\s+/).filter(Boolean);
      const ts = sub(en.obj);
      for (const x of state.battlefield.filter((y) => isCreature(y.obj) && (y === en || ts.some((t) => hasSubtype(y.obj, t))))) addTemp(x, pe.power, pe.toughness, pe.keywords);
      refreshAttachments(state);
      log(state, `${nm(state, en.obj)} e le creature che condividono un tipo con essa ricevono l'effetto.`, player);
      return true;
    }
    case 'retNamed23': {
      const q = state.players[player];
      for (const o of q.graveyard.filter((c) => c.card.name === source.card.name)) { q.graveyard.splice(q.graveyard.indexOf(o), 1); enterBattlefield(state, o, player); }
      return true;
    }
    case 'dblPowAll23': {
      for (const x of state.battlefield.filter((y) => y.controller === player && isCreature(y.obj) && (e.m !== 1 || y.obj.id !== source.id))) addTemp(x, Math.max(0, power(x)), e.s === 'pt' ? Math.max(0, toughness(x)) : 0);
      return true;
    }
    case 'selfLib24': {
      const owner = state.players[source.owner];
      for (const zone of [owner.graveyard, owner.exile]) {
        const i = zone.findIndex((o) => o.id === source.id);
        if (i < 0) continue;
        const [o] = zone.splice(i, 1);
        if (!o.token && !o.isToken) owner.library.splice(Math.min(owner.library.length, (e.n ?? 1) - 1), 0, o);
        log(state, `${o.card.name} torna nel grimorio di ${owner.name} (${e.n}ª dall'alto).`, owner.id);
        break;
      }
      return true;
    }
    case 'chCopy24': {
      const cands = state.battlefield.filter((x) => x.controller === player && castSpec16(x.obj, String(e.s)));
      if (!cands.length) return true;
      pickPerms11(state, player, source, 'chCopy24', [...cands].sort((a, b) => permValue0(b) - permValue0(a)), 'di quale permanente crei una copia?', 1, 1);
      return true;
    }
    case 'noAtkT23':
      ((st11(state).noAtkT23 ??= {}) as Record<number, boolean>)[player] = true;
      log(state, `Fino al prossimo turno di ${state.players[player].name}, le creature non possono attaccarlo.`, player);
      return true;
    case 'dblLife23': {
      const q = state.players[e.target && target?.kind === 'player' ? target.id : player];
      if (q.life > 0) gainLife(state, q.id, q.life);
      return true;
    }
    case 'discAll23': {
      const who = e.target ? (target?.kind === 'player' ? [state.players[target.id]] : []) : e.m === 1 ? opponents(state, player).filter((q) => !q.lost) : alivePlayers(state);
      for (const q of who) {
        log(state, `${q.name} rivela la mano: ${q.hand.map((o) => o.card.name).join(', ') || 'nessuna carta'}.`, player);
        for (const o of q.hand.filter((x) => e.s === 'card' || castSpec16(x, String(e.s)))) discardObj(state, q.id, o);
      }
      return true;
    }
    case 'curseSame23': {
      const attacked = findPerm(state, source.id)?.enchantedPlayer ?? item?.subjectPlayer;
      const inner = (e as { inner?: Effect[] }).inner ?? [];
      const atkPlayers = new Set(state.attacks.filter((a) => a.defender === attacked).map((a) => findPerm(state, a.attacker)?.controller).filter((v): v is PlayerId => v !== undefined));
      resolveEffects(state, player, source, inner, [], item);
      for (const q of atkPlayers) if (q !== player && q !== attacked && !state.players[q].lost) resolveEffects(state, q, source, inner, [], item);
      return true;
    }
    case 'opulence11': {
      const attacked = item?.subjectPlayer;
      const atkPlayers = new Set(state.attacks.filter((a) => a.defender === attacked).map((a) => findPerm(state, a.attacker)?.controller).filter((v): v is PlayerId => v !== undefined));
      createGold11(state, player);
      for (const q of atkPlayers) if (q !== player) createGold11(state, q);
      return true;
    }
    case 'groundNoBlock11':
      st11(state).groundNoBlock = state.turn;
      log(state, 'Le creature senza volare non possono bloccare in questo turno.', player);
      return true;
    case 'extraCombat11':
      addExtraCombat11(state, !!e.n);
      return true;
    case 'aurelia11': {
      const k = `aurelia:${source.id}`;
      if (st11(state)[k] === state.turn) return true;
      st11(state)[k] = state.turn;
      untapWhere(state, player, (x) => isCreature(x.obj));
      addExtraCombat11(state);
      return true;
    }
    case 'genji11': {
      if ((st11(state).combatN?.turn === state.turn ? st11(state).combatN.n : 1) > 1) return true;
      const eq = srcPerm();
      const host = eq?.attachedTo !== undefined ? findPerm(state, eq.attachedTo) : undefined;
      if (host) host.tapped = false;
      addExtraCombat11(state);
      return true;
    }
    case 'whip11': {
      const cs = p.graveyard.filter((o) => isCreature(o));
      if (!cs.length) return true;
      pickCards11(state, player, source, 'whip', bestFirst(cs), 'quale creatura riporti (con rapidità, esiliata a fine turno)?', 1, 1);
      return true;
    }
    case 'attachEntering11': {
      const eqId = item?.subject ?? source.id;
      const eq = findPerm(state, eqId);
      const cs = creaturesOf(state, player);
      if (!eq || !cs.length) return true;
      pickPerms11(state, player, source, 'attachEntering', [...cs].sort((a, b) => permValue0(b) - permValue0(a)), `a quale creatura attacchi ${eq.obj.card.name}? (facoltativo)`, 0, 1, [0], eq.obj.id);
      return true;
    }
    case 'discover11':
      discover11(state, player, source, e.n ?? 0);
      return true;
    case 'winGame11':
      for (const q of opponents(state, player)) loseGame11(state, q.id, `${source.card.name}`);
      return true;
    case 'flare11': {
      (st11(state).lifeLock ??= {})[player] = { life: p.life, until: 'eot', turn: state.turn };
      const cmd = e.s !== 'noCmd' && state.battlefield.some((x) => x.controller === player && x.obj.isCommander);
      for (const x of state.battlefield.filter((c) => c.controller === player)) addTemp(x, cmd && isCreature(x.obj) ? 2 : 0, 0, ['hexproof', 'indestructible']);
      log(state, `I punti vita di ${p.name} non possono cambiare in questo turno.`, player);
      return true;
    }
    case 'landFromHandCave11': {
      const lands = p.hand.filter(isLand);
      if (!lands.length) return true;
      pickCards11(state, player, source, 'cave', [...lands].sort((a, b) => Number(/\bCave\b/.test(tl11(b))) - Number(/\bCave\b/.test(tl11(a)))), 'puoi mettere sul campo una terra dalla mano.', 0, 1, [0]);
      return true;
    }
    case 'oranRief11': {
      const cs = creaturesOf(state, player).filter((c) => c.enteredTurn === state.turn && colorsOf(c.obj).includes('G'));
      for (const c of cs) addPlusCounters(state, c, 1);
      log(state, `${p.name} mette un segnalino +1/+1 su ${cs.length} creature verdi entrate in questo turno.`, player);
      return true;
    }
    case 'floodcaller11': {
      const cs = creaturesOf(state, player).filter((c) => ['Bird', 'Frog', 'Otter', 'Rat'].some((t) => hasSubtype(c.obj, t)));
      for (const c of cs) {
        addTemp(c, 1, 1);
        c.tapped = false;
      }
      return true;
    }
    case 'eldritch11': {
      const mv = st11(state).lastSacMv ?? 0;
      const cs = p.library.filter((o) => isCreature(o) && cmcOf(o) <= mv + 2);
      if (cs.length) pickCards11(state, player, source, 'toField', bestFirst(cs), `quale creatura (valore di mana ${mv + 2} o meno) metti sul campo?`, 0, 1, [0]);
      return true;
    }
    case 'harness11': {
      const sp = srcPerm();
      const cs = creaturesOf(state, player).filter((c) => c !== sp);
      if (!sp) return true;
      if (cs.length > 1 && p.isHuman) pickPerms11(state, player, source, 'exileMine13', worstFirst(cs), 'quale tua creatura esili?', 1, 1);
      else if (cs.length) {
        const v = cheapest(state, cs)!;
        removePermanent(state, v, 'exile');
      }
      bag(sp).harnessed = true;
      log(state, `${p.name} imbriglia ${source.card.name}.`, player);
      return true;
    }
    case 'inkshield11':
      (st11(state).inkshield ??= {})[player] = state.turn;
      return true;
    case 'urzaPlay11': {
      rng(state).shuffle(p.library);
      const o = p.library[0];
      if (o) exileToPlay(state, player, [o], { free: true });
      return true;
    }
    case 'highTide11':
      st11(state).highTide = state.turn;
      return true;
    case 'freeFromHandDmg11': {
      const n = item?.amount ?? 0;
      const cands = p.hand.filter((o) => !isLand(o) && cmcOf(o) <= n && isPlayable(o.card));
      if (!cands.length) return true;
      const best = bestFirst(cands);
      askOpt10(state, player, source, { why: 'freeFromHand', options: best.map((o) => o.card.name), min: 0, max: 1, ai: [0], ids: best.map((o) => o.id) }, 'quale magia lanci gratis?');
      return true;
    }
    case 'mizzix11': {
      const cs = p.graveyard.filter((o) => (isType(o, 'Instant') || isType(o, 'Sorcery')) && o !== source);
      if (!cs.length) return true;
      if (source.overloaded) {
        pickCards11(state, player, source, 'mizzix', bestFirst(cs), 'quali copie lanci gratis?', 0, cs.length, cs.map((_, i) => i), 1);
        return true;
      }
      pickCards11(state, player, source, 'mizzix', bestFirst(cs), 'quale istantaneo o stregoneria esili e copi?', 1, 1);
      return true;
    }
    case 'hasteThat11': {
      const x = findPerm(state, item?.subject ?? -1);
      if (x) addTemp(x, 0, 0, ['haste']);
      return true;
    }
    case 'loot11': {
      const top = p.library.slice(0, 6);
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
      const cs = top.filter((o) => isCreature(o) && cmcOf(o) <= lands);
      st11(state).lootTop = top.map((o) => o.id);
      pickCards11(state, player, source, 'loot', bestFirst(cs), 'quale creatura metti sul campo? Le altre vanno in fondo.', 0, 1, cs.length ? [0] : []);
      return true;
    }
    case 'coliseum11': {
      const who = target?.kind === 'player' ? target.id : player;
      drawCards(state, who, 3);
      resolveEffects(state, who, source, [{ kind: 'discard', n: 3 }], [], item);
      return true;
    }
    case 'beseech11': {
      if (!p.library.length) return true;
      pickCards11(state, player, source, 'beseech', bestFirst(p.library), 'quale carta cerchi?', 1, 1, undefined, source.kicked ? 1 : 0);
      return true;
    }
    case 'removeCombat11': {
      const x = tp();
      if (!x) return true;
      state.attacks = state.attacks.filter((a) => a.attacker !== x.obj.id);
      state.blocks = state.blocks.filter((b) => b.attacker !== x.obj.id);
      x.tapped = false;
      log(state, `${nm(state, x.obj)} viene rimossa dal combattimento.`, player);
      return true;
    }
    case 'expressive11': {
      const top = p.library.splice(0, 3);
      if (!top.length) return true;
      st11(state).expressive = top.map((o) => o.id);
      p.exile.push(...top);
      pickCards11(state, player, source, 'expressive1', bestFirst(top), 'quale carta metti in mano?', 1, 1);
      return true;
    }
    case 'kappa11': {
      const sp = srcPerm();
      if (!sp) return true;
      addPlusCounters(state, sp, 1);
      bag(sp).unblockTurn = state.turn;
      return true;
    }
    case 'myriadEquipped11': {
      const eq = srcPerm();
      const host = eq?.attachedTo !== undefined ? findPerm(state, eq.attachedTo) : undefined;
      if (host) resolveEffects(state, player, host.obj, [{ kind: 'custom', id: 'myriad' }], [], { ...(item ?? { id: -1, kind: 'trigger', controller: player, effects: [], text: '' }), source: host.obj } as StackItem);
      return true;
    }
    case 'swine11': {
      const n = item?.x ?? source.xPaid ?? 0;
      const cs = state.battlefield.filter((x) => isCreature(x.obj) && (x.controller === player || (!hasKw(x.obj, 'hexproof') && !hasKw(x.obj, 'shroud'))));
      if (!n || !cs.length) return true;
      pickPerms11(state, player, source, 'swine', [...cs].sort((a, b) => Number(a.controller === player) - Number(b.controller === player) || permValue0(b) - permValue0(a)), `quali creature esili (fino a ${n})?`, 0, n);
      return true;
    }
    case 'breachMulti11': {
      for (const q of alivePlayers(state)) {
        const m = millCards(state, q, 10);
      }
      log(state, 'Ogni giocatore macina dieci carte.', player);
      st11(state).breachQ = alivePlayers(state).map((q) => q.id);
      breachNext11(state, player, source);
      return true;
    }
    case 'boromir11': {
      const it = state.stack.find((s) => s.kind === 'spell' && s.source.id === item?.subject);
      if (it && !scriptFor(it.source.card).uncounterable) counterItem(state, it);
      return true;
    }
    case 'scrapTrawler11': {
      const died = item?.subject !== undefined ? [...p.graveyard].reverse().find((o) => o.id === item.subject) : source;
      const mv = died ? cmcOf(died) : 0;
      const cs = p.graveyard.filter((o) => isType(o, 'Artifact') && cmcOf(o) < mv);
      if (cs.length) pickCards11(state, player, source, 'toHand', bestFirst(cs), 'quale artefatto riprendi in mano?', 1, 1);
      return true;
    }
    case 'morbidSlip11': {
      const t = item?.targets?.[0];
      const x = t ? tPerm10(state, t) : undefined;
      if (x && st11(state).diedTurn === state.turn) addTemp(x, -12, -12);
      return true;
    }
    case 'gitrogUpkeep11': {
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj));
      const sp = srcPerm();
      if (!sp) return true;
      pickPerms11(state, player, source, 'gitrog', worstFirst(lands), 'sacrifichi una terra? (Altrimenti sacrifichi The Gitrog Monster)', 0, 1, lands.length ? [0] : []);
      return true;
    }
    case 'avernus11': {
      const n = srcPerm()?.named?.descent ?? 0;
      for (const q of alivePlayers(state)) for (let i = 0; i < n; i++) createTreasure(state, q.id);
      for (const q of alivePlayers(state)) dealDamage(state, source, { kind: 'player', id: q.id }, n);
      return true;
    }
    case 'promise11':
      st11(state).promiseQ = alivePlayers(state).map((q) => q.id);
      promiseNext11(state, player, source);
      return true;
    case 'temptDiscovery11': {
      const lands = p.library.filter(isLand);
      st11(state).temptQ = { opps: opponents(state, player).map((q) => q.id), accepted: 0 };
      if (lands.length) pickCards11(state, player, source, 'temptSelf', bestFirst(lands), 'quale terra metti sul campo?', 1, 1);
      else temptNext11(state, player, source);
      return true;
    }
    case 'taintedPact11':
      st11(state).pact = { names: [] as string[] };
      taintedNext11(state, player, source);
      return true;
    case 'battlesphere11': {
      const myr = creaturesOf(state, player).filter((c) => !c.tapped && hasSubtype(c.obj, 'Myr') && c.obj.id !== source.id);
      if (!myr.length) return true;
      askOpt10(state, player, source, { why: 'battlesphere', options: Array.from({ length: myr.length + 1 }, (_, i) => `TAPpa ${i} Myr`), min: 1, max: 1, ai: [myr.length], n: item?.subjectPlayer ?? -1 }, 'quanti Myr TAPpi?');
      return true;
    }
    case 'consultation11': {
      const names = [...new Set([...p.library].map((o) => o.card.name))].sort();
      if (!names.length) return true;
      askOpt10(state, player, source, { why: 'consultation', options: names, min: 1, max: 1, ai: [0] }, 'scegli un nome di carta.');
      return true;
    }
    case 'approach11': {
      const k = `approach:${player}`;
      const fromHand = !!source.x11?.fromHand;
      const prev = (st11(state)[k] ?? 0) as number;
      if (fromHand) st11(state)[k] = prev + 1;
      if (fromHand && prev >= 1) {
        log(state, `${p.name} vince la partita (${source.card.name})!`, player);
        for (const q of opponents(state, player)) loseGame11(state, q.id, source.card.name);
        return true;
      }
      st11(state).approachTop = source.id;
      gainLife(state, player, 7);
      return true;
    }
    case 'returnTransformed11': {
      const o = p.graveyard.find((c) => c.id === source.id);
      if (!o) return true;
      p.graveyard.splice(p.graveyard.indexOf(o), 1);
      const back = backFace(o.card);
      if (back) {
        o.front = o.card;
        o.card = back;
      }
      const perm = enterBattlefield(state, o, o.owner);
      perm.tapped = true;
      return true;
    }
    case 'agadeem11': {
      const xv = item?.x ?? source.xPaid ?? 0;
      const cs = p.graveyard.filter((o) => isCreature(o) && cmcOf(o) <= xv);
      if (cs.length) pickCards11(state, player, source, 'agadeem', bestFirst(cs), `quali creature riporti (valori di mana diversi, ${xv} o meno)?`, 0, cs.length);
      return true;
    }
    case 'copyFlying11': {
      const x = tp();
      if (!x) return true;
      const card = { ...(x.obj.front ?? x.obj.card) };
      card.typeLine = card.typeLine.replace(/^Legendary /, '');
      card.oracleText = `Flying\n${card.oracleText}`;
      card.id = `${card.id}:flying11`;
      tokenCopy(state, player, { ...x.obj, card, front: undefined });
      return true;
    }
    case 'mechanized11': {
      const aura = srcPerm();
      const host = aura?.attachedTo !== undefined ? findPerm(state, aura.attachedTo) : undefined;
      if (!host) return true;
      tokenCopy(state, player, host.obj);
      const names = new Map<string, number>();
      for (const a of state.battlefield.filter((x) => x.controller === player && isType(x.obj, 'Artifact'))) names.set(a.obj.card.name, (names.get(a.obj.card.name) ?? 0) + 1);
      if ([...names.values()].some((n) => n >= 8)) for (const q of opponents(state, player)) loseGame11(state, q.id, source.card.name);
      return true;
    }
    case 'chainVapor11': {
      const x = tp();
      if (!x) return true;
      const ctl = x.controller;
      removePermanent(state, x, 'hand');
      const lands = state.battlefield.filter((c) => c.controller === ctl && isLand(c.obj));
      if (!lands.length) return true;
      pickPerms11(state, ctl, source, 'chainVapor', worstFirst(lands), 'sacrifichi una terra per copiare Chain of Vapor?', 0, 1, []);
      return true;
    }
    case 'selvala11': {
      const x = findPerm(state, item?.subject ?? -1);
      if (!x) return true;
      const others = state.battlefield.filter((c) => c !== x && isCreature(c.obj));
      if (others.some((c) => power(c) >= power(x))) return true;
      askOpt10(state, x.controller, source, { why: 'mayDraw', options: ['Pesca una carta', 'No'], min: 1, max: 1, ai: [0] }, 'peschi una carta?');
      return true;
    }
    case 'springheart11': {
      const eq = srcPerm();
      const host = eq?.attachedTo !== undefined ? findPerm(state, eq.attachedTo) : undefined;
      if (host && host.controller === player && planPayment(state, player, parseCost('{1}{G}'))) {
        askOpt10(state, player, source, { why: 'springheart', options: [`Paga {1}{G}: copia di ${host.obj.card.name}`, 'Crea un Insetto 1/1'], min: 1, max: 1, ai: [0], ids: [host.obj.id] }, 'paghi {1}{G} per copiare la creatura?');
        return true;
      }
      makeToken(state, player, 'Insect', 1, 1, ['G']);
      return true;
    }
    case 'indYours11':
      for (const x of creaturesOf(state, player)) addTemp(x, 0, 0, ['indestructible']);
      log(state, `Le creature di ${p.name} sono indistruttibili fino alla fine del turno.`, player);
      return true;
    case 'tempt11': {
      const r = ((st11(state).ring ??= {})[player] ??= { n: 0 });
      r.n = Math.min(4, r.n + 1);
      const cs = creaturesOf(state, player);
      log(state, `L'Anello tenta ${p.name} (livello ${r.n}).`, player);
      fireTriggers(state, 'tempt21', state.battlefield.filter((x) => x.controller === player));
      note(state, { e: 'ring31', p: player });
      if (cs.length) pickPerms11(state, player, source, 'ringBearer', [...cs].sort((a, b) => permValue0(b) - permValue0(a)), 'scegli il Portatore dell\'Anello.', 1, 1);
      return true;
    }
    case 'dauthiPlay11': {
      const cs = opponents(state, player).flatMap((q) => q.exile.filter((o) => o.x11?.void));
      if (cs.length) pickCards11(state, player, source, 'dauthiPlay', bestFirst(cs), 'quale carta con un segnalino vuoto giochi gratis in questo turno?', 1, 1);
      return true;
    }
    case 'ancient11': {
      const sp = srcPerm();
      const n = sp?.counters ?? 0;
      const cs = creaturesOf(state, player).filter((x) => x !== sp);
      if (n > 0 && cs.length) pickPerms11(state, player, source, 'ancient', [...cs].sort((a, b) => permValue0(b) - permValue0(a)), `su quali creature sposti i segnalini (+1/+1, ne hai ${n})? Uno per creatura scelta.`, 0, Math.min(n, cs.length), []);
      return true;
    }
    case 'ghostform11': {
      const o = state.players.flatMap((q) => [...q.graveyard, ...q.exile]).find((c) => c.id === e.n);
      if (!o || o.isCommander) return true;
      fromZones(state, o);
      enterBattlefield(state, o, player);
      log(state, `${o.card.name} torna sul campo sotto il controllo di ${p.name}.`, player);
      return true;
    }
    case 'monument11': {
      const used = (bag(p).monument?.turn === state.turn ? bag(p).monument.used : []) as number[];
      const all = ['Pesca una carta', 'Crea un Tesoro', 'Ogni avversario perde 3 punti vita'];
      const free = [0, 1, 2].filter((i) => !used.includes(i));
      if (!free.length) return true;
      const aiPick = opponents(state, player).some((q) => q.life <= 3) ? 2 : 0;
      askOpt10(state, player, source, { why: 'monument', options: free.map((i) => all[i]), min: 1, max: 1, ai: [Math.max(0, free.indexOf(free.includes(aiPick) ? aiPick : free[0]))], ids: free }, 'scegli un modo.');
      return true;
    }
    case 'midnight11': {
      p.library.push(...p.hand.splice(0), ...p.graveyard.splice(0));
      rng(state).shuffle(p.library);
      drawCards(state, player, 7);
      const sp = srcPerm();
      if (sp) removePermanent(state, sp, 'exile');
      log(state, `${p.name} rimescola mano e cimitero nel grimorio e pesca sette carte.`, player);
      return true;
    }
    case 'mobilize11': {
      const atk = state.attacks.find((a) => a.attacker === source.id);
      const n = e.n ?? 1;
      for (const t of makeToken(state, player, 'Warrior', 1, 1, ['R'], [], undefined, { n })) {
        t.tapped = true;
        if (atk) state.attacks.push({ attacker: t.obj.id, defender: atk.defender, ...(atk.planeswalker !== undefined && { planeswalker: atk.planeswalker }) });
        (st11(state).sacAtEnd ??= []).push(t.obj.id);
      }
      log(state, `Mobilitare: ${p.name} crea ${n} Guerrieri 1/1 attaccanti.`, player);
      return true;
    }
    default:
      return resolveC12(state, player, source, e, target, item);
  }
}

function finaleBoost11(state: GameState, player: PlayerId, xv: number) {
  for (const c of creaturesOf(state, player)) addTemp(c, xv, xv, ['haste']);
  log(state, `Le creature di ${state.players[player].name} prendono +${xv}/+${xv} e rapidità.`, player);
}

export function manifest11(state: GameState, player: PlayerId) {
  const q = state.players[player];
  const o = q.library.shift();
  if (!o) return;
  o.faceDown = true;
  o.token = { power: 2, toughness: 2, colors: [], keywords: [] };
  bag(o).manifest18 = true;
  enterBattlefield(state, o, player);
  log(state, `${q.name} manifesta la carta in cima al grimorio (creatura 2/2 a faccia in giù).`, player);
}

function createGold11(state: GameState, player: PlayerId) {
  const card: Card = { id: 'token-gold', name: 'Oro (pedina)', manaCost: '', cmc: 0, typeLine: 'Token Artifact — Gold', oracleText: 'Sacrifice this artifact: Add one mana of any color.', colors: [], colorIdentity: [], keywords: [], layout: 'token', legality: 'legal', firstReleased: '' };
  cardTokens(state, player, tokenCard(card));
}

export function bestColor11(state: GameState, player: PlayerId): ManaSymbol {
  const ci = state.players[player].colorIdentity;
  return (ci[0] ?? 'C') as ManaSymbol;
}

function loseGame11(state: GameState, pid: PlayerId, why: string) {
  const q = state.players[pid];
  if (q.lost || noLose23(state, pid)) return;
  q.lost = true;
  q.lostReason = why;
  log(state, `${q.name} perde la partita (${why}).`, pid);
}

export function discover11(state: GameState, player: PlayerId, source: CardObject, n: number) {
  const p = state.players[player];
  const seen: CardObject[] = [];
  let hit: CardObject | undefined;
  while (p.library.length) {
    const o = p.library.shift()!;
    p.exile.push(o);
    if (!isLand(o) && cmcOf(o) <= n) {
      hit = o;
      break;
    }
    seen.push(o);
  }
  for (const o of seen) {
    p.exile.splice(p.exile.indexOf(o), 1);
    p.library.push(o);
  }
  rng(state).shuffle(p.library);
  if (!hit) return;
  note(state, { e: 'scoperta30', p: player, n: cmcOf(hit), x: n });
  askOpt10(state, player, source, { why: 'discover', options: [`Lancia ${hit.card.name} gratis`, 'Mettila in mano'], min: 1, max: 1, ai: [isPlayable(hit.card) ? 0 : 1], ids: [hit.id] }, `scopri ${hit.card.name}.`);
}

/** Torment of Hailfire: un'iterazione per volta, l'avversario sceglie. */
function torment11(state: GameState, source: CardObject) {
  const t = st11(state).torment;
  while (t && t.left > 0) {
    const opps = opponents(state, t.player);
    if (!opps.length) break;
    const q = opps[t.opp % opps.length];
    const perms = state.battlefield.filter((x) => x.controller === q.id && !isLand(x.obj));
    const opts = [...(perms.length ? ['Sacrifica un permanente non terra'] : []), ...(q.hand.length ? ['Scarta una carta'] : []), 'Perdi 3 punti vita'];
    t.opp++;
    if (t.opp % opps.length === 0) t.left--;
    if (q.isHuman && opts.length > 1) {
      askOpt10(state, q.id, source, { why: 'torment', options: opts, min: 1, max: 1, ai: [0] }, `Torment of Hailfire: cosa fai? (restano ${t.left} ripetizioni)`);
      return;
    }
    tormentPick11(state, q.id, opts, q.life > 12 ? opts.length - 1 : 0);
  }
  st11(state).torment = undefined;
}
function tormentPick11(state: GameState, who: PlayerId, opts: string[], i: number) {
  const q = state.players[who];
  const what = opts[i] ?? opts[opts.length - 1];
  if (what.startsWith('Sacrifica')) {
    const v = cheapest(state, state.battlefield.filter((x) => x.controller === who && !isLand(x.obj)));
    if (v) sacrifice(state, v);
  } else if (what.startsWith('Scarta')) {
    const lands = state.battlefield.filter((x) => x.controller === who && isLand(x.obj)).length;
    const o = [...q.hand].sort((a, b) => discardValue(a, lands) - discardValue(b, lands))[0];
    if (o) discardObj(state, who, o);
  } else {
    loseLife(state, q.id, 3);
    log(state, `${q.name} perde 3 punti vita.`, who);
  }
}

function breachNext11(state: GameState, player: PlayerId, source: CardObject) {
  const q = st11(state).breachQ as PlayerId[] | undefined;
  while (q?.length) {
    const who = q.shift()!;
    const cs = state.players[who].graveyard.filter((o) => isCreature(o) || isType(o, 'Planeswalker'));
    if (!cs.length) continue;
    pickCards11(state, player, source, 'breach', bestFirst(cs), `quale creatura o planeswalker prendi dal cimitero di ${state.players[who].name}?`, 1, 1);
    return;
  }
  for (const c of creaturesOf(state, player)) bag(c.obj).phyrexian = true;
}

function promiseNext11(state: GameState, player: PlayerId, source: CardObject) {
  const q = st11(state).promiseQ as PlayerId[] | undefined;
  while (q?.length) {
    const who = q.shift()!;
    const cs = creaturesOf(state, who);
    if (!cs.length) continue;
    if (cs.length === 1) {
      bag(cs[0]).vow = player;
      continue;
    }
    pickPerms11(state, who, source, 'promise', [...cs].sort((a, b) => permValue0(b) - permValue0(a)), 'quale creatura tieni (con un segnalino voto)? Le altre si sacrificano.', 1, 1, [0], player);
    return;
  }
}

function temptNext11(state: GameState, player: PlayerId, source: CardObject) {
  const t = st11(state).temptQ;
  while (t?.opps.length) {
    const who = t.opps.shift()!;
    const q = state.players[who];
    const lands = q.library.filter(isLand);
    if (!lands.length) continue;
    askOpt10(state, who, source, { why: 'temptOpp', options: ['Sì, cerca una terra', 'No'], min: 1, max: 1, ai: [1], n: player }, `Tempt with Discovery: cerchi una terra? (Anche ${state.players[player].name} ne prende una in più)`);
    return;
  }
  if (t && t.accepted > 0) {
    t.accepted--;
    const lands = state.players[player].library.filter(isLand);
    if (lands.length) {
      pickCards11(state, player, source, 'temptMore', bestFirst(lands), 'quale terra in più metti sul campo?', 1, 1);
      return;
    }
  }
  st11(state).temptQ = undefined;
}

function taintedNext11(state: GameState, player: PlayerId, source: CardObject) {
  const p = state.players[player];
  const t = st11(state).pact as { names: string[] } | undefined;
  if (!t) return;
  const o = p.library.shift();
  if (!o) return;
  p.exile.push(o);
  if (t.names.includes(o.card.name)) {
    log(state, `Tainted Pact: ${o.card.name} ha lo stesso nome di una carta già esiliata, fine.`, player);
    st11(state).pact = undefined;
    return;
  }
  t.names.push(o.card.name);
  askOpt10(state, player, source, { why: 'taintedPact', options: [`Prendi ${o.card.name}`, 'Continua'], min: 1, max: 1, ai: [cmcOf(o) >= 3 || t.names.length > 8 ? 0 : 1], ids: [o.id] }, `esiliata ${o.card.name}.`);
}

/** Le scelte 'opt' dell'ondata 11. */
function resolveOpt11(state: GameState, player: PlayerId, item: StackItem, c: Choice & { kind: 'opt' }, picks: number[], src: CardObject) {
  const p = state.players[player];
  const ids = (c.ids ?? []) as number[];
  const pickedIds = picks.map((i) => ids[i]).filter((v) => v !== undefined);
  const cardIn = (zone: CardObject[], id: number) => zone.find((o) => o.id === id);
  const anyGrave = (id: number) => state.players.flatMap((q) => q.graveyard).find((o) => o.id === id);
  const take = (o: CardObject) => fromZones(state, o);
  switch (c.why) {
    case 'cantBlock2': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (x) {
        bag(x).noBlockTurn = state.turn;
        log(state, `${nm(state, x.obj)} non può bloccare in questo turno.`, player);
      }
      return;
    }
    case 'bite11': {
      const me = findPerm(state, c.n ?? -1);
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (me && x) dealDamage(state, me.obj, { kind: 'perm', id: x.obj.id }, Math.max(0, power(me)));
      return;
    }
    case 'archdruid': {
      const o = cardIn(p.library, pickedIds[0] ?? -1);
      if (!o) return;
      take(o);
      if (isLand(o)) {
        const perm = enterBattlefield(state, o, player);
        perm.tapped = true;
      } else p.hand.push(o);
      rng(state).shuffle(p.library);
      log(state, `${p.name} rivela ${o.card.name}.`, player);
      return;
    }
    case 'esperPay': {
      const owner = ids[0];
      if (picks[0] === 0) {
        const plan = planPayment(state, player, { generic: c.n ?? 0, pips: [] });
        if (plan) {
          pay(state, player, plan);
          log(state, `${p.name} paga {${c.n}} (${src.card.name}).`, player);
          return;
        }
      }
      if (owner !== undefined) {
        drawCards(state, owner, 1);
        log(state, `${state.players[owner].name} pesca una carta (${src.card.name}).`, owner);
      }
      return;
    }
    case 'victimize': {
      const cs = pickedIds.map((id) => cardIn(p.graveyard, id)).filter((o): o is CardObject => !!o);
      const mine = creaturesOf(state, player);
      if (!mine.length) return;
      st11(state).victimize = cs.map((o) => o.id);
      if (p.isHuman && mine.length > 1) {
        pickPerms11(state, player, src, 'victimizeSac', worstFirst(mine), 'quale creatura sacrifichi?', 1, 1);
        return;
      }
      victimizeFinish11(state, player, cheapest(state, mine)!);
      return;
    }
    case 'victimizeSac': {
      const v = findPerm(state, pickedIds[0] ?? -1);
      if (v) victimizeFinish11(state, player, v);
      return;
    }
    case 'imprint': {
      const o = cardIn(p.hand, pickedIds[0] ?? -1);
      const sp = findPerm(state, src.id);
      if (!o || !sp) return;
      p.hand.splice(p.hand.indexOf(o), 1);
      p.exile.push(o);
      bag(sp).imprinted = o.id;
      bag(sp).imprintColors = [...o.card.colors];
      log(state, `${p.name} imprime ${o.card.name} su ${src.card.name}.`, player);
      return;
    }
    case 'hideaway': {
      const sp = findPerm(state, src.id);
      const top = (sp?.x11?.hideTop ?? []) as number[];
      const hid = cardIn(p.library, pickedIds[0] ?? -1);
      const rest = top.map((id) => cardIn(p.library, id)).filter((o): o is CardObject => !!o && o !== hid);
      for (const o of rest) {
        p.library.splice(p.library.indexOf(o), 1);
        p.library.push(o);
      }
      if (hid) {
        p.library.splice(p.library.indexOf(hid), 1);
        hid.faceDown = true;
        p.exile.push(hid);
        if (sp) bag(sp).hidden = hid.id;
        bag(src).hidden = hid.id;
        log(state, `${p.name} nasconde una carta sotto ${src.card.name}.`, player);
      }
      return;
    }
    case 'animateDead': {
      const o = anyGrave(pickedIds[0] ?? -1);
      const aura = findPerm(state, src.id);
      if (!o) return;
      take(o);
      const perm = enterBattlefield(state, o, player);
      if (aura) {
        aura.attachedTo = perm.obj.id;
        bag(aura).animated = perm.obj.id;
      }
      log(state, `${p.name} riporta ${o.card.name} sul campo (${src.card.name}).`, player);
      return;
    }
    case 'sylvan': {
      if (picks[0] !== 0) return;
      drawCards(state, player, 2);
      const drawn = ((p.x11?.drawnTurn === state.turn ? p.x11.drawn : []) as number[]).map((id) => cardIn(p.hand, id)).filter((o): o is CardObject => !!o);
      if (!drawn.length) return;
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
      const order = [...drawn].sort((a, b) => discardValue(a, lands) - discardValue(b, lands));
      pickCards11(state, player, src, 'sylvanBack', order, `scegli quali rimettere in cima: per ognuna delle due scelte che non rimetti paghi 4 punti vita (scegline fino a 2).`, 0, 2, [0, 1].slice(0, Math.min(2, order.length)));
      return;
    }
    case 'sylvanBack': {
      const back = pickedIds.map((id) => cardIn(p.hand, id)).filter((o): o is CardObject => !!o);
      for (const o of back.reverse()) {
        p.hand.splice(p.hand.indexOf(o), 1);
        p.library.unshift(o);
      }
      const pay4 = Math.max(0, 2 - back.length);
      if (pay4) {
        loseLife(state, p.id, 4 * pay4);
        log(state, `${p.name} paga ${4 * pay4} punti vita per tenere ${pay4} carte (Sylvan Library).`, player);
      }
      if (back.length) log(state, `${p.name} rimette ${back.length} carte in cima al grimorio.`, player);
      return;
    }
    case 'etali': {
      for (const id of pickedIds) {
        const o = state.players.flatMap((q) => q.exile).find((x) => x.id === id);
        if (!o) continue;
        take(o);
        castFreeAsAbility(state, player, o, src.card.name);
      }
      return;
    }
    case 'finale': {
      const o = [...p.library, ...p.graveyard].find((x) => x.id === pickedIds[0]);
      const fromLib = !!o && p.library.includes(o);
      if (o) {
        take(o);
        enterBattlefield(state, o, player);
        log(state, `${p.name} mette ${o.card.name} sul campo.`, player);
      }
      if (fromLib) rng(state).shuffle(p.library);
      if ((c.n ?? 0) >= 10) finaleBoost11(state, player, c.n ?? 0);
      return;
    }
    case 'braids': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (!x) return;
      const types = ['Artifact', 'Creature', 'Enchantment', 'Land', 'Planeswalker'].filter((t) => isType(x.obj, t));
      sacrifice(state, x);
      log(state, `${p.name} sacrifica ${x.obj.card.name}.`, player);
      st11(state).braids = { types, opps: opponents(state, player).map((q) => q.id), owner: player };
      braidsNext11(state, src);
      return;
    }
    case 'braidsOpp': {
      const b = st11(state).braids;
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (x) sacrifice(state, x);
      else if (b) braidsPunish11(state, player, b.owner);
      braidsNext11(state, src);
      return;
    }
    case 'ozolith': {
      const sp = findPerm(state, src.id);
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (!sp || !x) return;
      addPlusCounters(state, x, (sp.x11?.ozolith ?? 0));
      log(state, `${p.name} sposta ${sp.x11?.ozolith} segnalini su ${x.obj.card.name}.`, player);
      sp.x11!.ozolith = 0;
      return;
    }
    case 'sevinne': {
      const o = cardIn(p.graveyard, pickedIds[0] ?? -1);
      if (o) {
        take(o);
        enterBattlefield(state, o, player);
        log(state, `${p.name} riporta ${o.card.name} sul campo.`, player);
      }
      if (c.n) {
        const cs = p.graveyard.filter((x) => !isType(x, 'Instant') && !isType(x, 'Sorcery') && cmcOf(x) <= 3);
        if (cs.length) pickCards11(state, player, src, 'sevinne', bestFirst(cs), 'copia: quale altro permanente riporti?', 0, 1, [0], 0);
      }
      return;
    }
    case 'giveToOpp': {
      const sp = findPerm(state, src.id);
      const who = ids[picks[0] ?? 0];
      if (sp && who !== undefined) {
        sp.controller = who;
        log(state, `${state.players[who].name} prende il controllo di ${src.card.name}.`, player);
      }
      return;
    }
    case 'ripples': {
      const o = cardIn(p.graveyard, pickedIds[0] ?? -1);
      if (!o) return;
      const plan = planPayment(state, player, { generic: 1, pips: [] });
      if (!plan || p.life <= 3) return;
      pay(state, player, plan);
      p.life -= 3;
      take(o);
      p.hand.push(o);
      log(state, `${p.name} paga {1} e 3 punti vita e prende ${o.card.name}.`, player);
      return;
    }
    case 'hearthHome': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      const lands = p.library.filter((o) => isLand(o) && /\bBasic\b/.test(tl11(o)));
      let back: CardObject | undefined;
      if (x) {
        back = x.obj;
        removePermanent(state, x, 'exile');
      }
      if (back && p.exile.includes(back)) {
        p.exile.splice(p.exile.indexOf(back), 1);
        enterBattlefield(state, back, player);
      }
      if (p.isHuman && lands.length) {
        pickCards11(state, player, src, 'toField', bestFirst(lands), 'quale terra base metti sul campo?', 0, 1, [0]);
        return;
      }
      const land = bestFirst(lands)[0];
      if (land) {
        take(land);
        enterBattlefield(state, land, player);
      }
      rng(state).shuffle(p.library);
      return;
    }
    case 'emry': {
      const o = cardIn(p.graveyard, pickedIds[0] ?? -1);
      if (o) (st11(state).graveCast ??= []).push({ player, obj: o.id, turn: state.turn });
      return;
    }
    case 'deathrite': {
      const o = anyGrave(pickedIds[0] ?? -1);
      if (!o) return;
      const owner = state.players[o.owner];
      owner.graveyard.splice(owner.graveyard.indexOf(o), 1);
      owner.exile.push(o);
      log(state, `${p.name} esilia ${o.card.name} da un cimitero.`, player);
      if (c.n === 0) askChoice(state, player, src, { kind: 'color', perm: src.id, mana: true, options: [...ANY11] as ('W' | 'U' | 'B' | 'R' | 'G')[] }, `${src.card.name}: quale colore di mana aggiungi?`);
      if (c.n === 0 && !p.isHuman) p.manaPool.push(bestColor11(state, player));
      if (c.n === 1) for (const q of opponents(state, player)) {
        loseLife(state, q.id, 2);
        lifeLost(state, q.id);
      }
      if (c.n === 2) gainLife(state, player, 2);
      return;
    }
    case 'torment': {
      if (tormentHuman13(state, player, src, c.options[picks[0] ?? 0] ?? '')) return;
      tormentPick11(state, player, c.options, picks[0] ?? 0);
      torment11(state, src);
      return;
    }
    case 'whip': {
      const o = cardIn(p.graveyard, pickedIds[0] ?? -1);
      if (!o) return;
      take(o);
      const perm = enterBattlefield(state, o, player);
      addTemp(perm, 0, 0, ['haste']);
      bag(o).whip = true;
      (st11(state).exileAtEnd ??= []).push(o.id);
      return;
    }
    case 'attachEntering': {
      const eq = findPerm(state, c.n ?? -1);
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (eq && x) {
        eq.attachedTo = x.obj.id;
        log(state, `${eq.obj.card.name} si attacca a ${x.obj.card.name}.`, player);
      }
      return;
    }
    case 'discover': {
      const o = p.exile.find((x) => x.id === ids[0]);
      if (!o) return;
      p.exile.splice(p.exile.indexOf(o), 1);
      if (picks[0] === 0 && castFreeAsAbility(state, player, o, 'Scoprire')) return;
      p.hand.push(o);
      return;
    }
    case 'cave': {
      const o = cardIn(p.hand, pickedIds[0] ?? -1);
      if (!o) return;
      p.hand.splice(p.hand.indexOf(o), 1);
      enterBattlefield(state, o, player);
      if (/\bCave\b/.test(tl11(o))) gainLife(state, player, 4);
      return;
    }
    case 'toField': {
      const o = cardIn(p.library, pickedIds[0] ?? -1) ?? cardIn(p.graveyard, pickedIds[0] ?? -1);
      if (o) {
        take(o);
        enterBattlefield(state, o, player);
      }
      rng(state).shuffle(p.library);
      return;
    }
    case 'toHand': {
      const o = cardIn(p.graveyard, pickedIds[0] ?? -1);
      if (o) {
        take(o);
        p.hand.push(o);
      }
      return;
    }
    case 'mizzix': {
      for (const id of pickedIds) {
        const o = cardIn(p.graveyard, id);
        if (!o) continue;
        p.graveyard.splice(p.graveyard.indexOf(o), 1);
        p.exile.push(o);
        const copy: CardObject = { id: state.nextId++, card: o.card, owner: player, isCommander: false, x11: { copy: true } };
        castFreeAsAbility(state, player, copy, 'Mizzix\'s Mastery');
      }
      return;
    }
    case 'loot': {
      const top = ((st11(state).lootTop ?? []) as number[]).map((id) => cardIn(p.library, id)).filter((o): o is CardObject => !!o);
      const o = cardIn(p.library, pickedIds[0] ?? -1);
      if (o) {
        take(o);
        enterBattlefield(state, o, player);
      }
      const rest = top.filter((x) => x !== o);
      for (const x of rest) p.library.splice(p.library.indexOf(x), 1);
      rng(state).shuffle(rest);
      p.library.push(...rest);
      return;
    }
    case 'beseech': {
      const o = cardIn(p.library, pickedIds[0] ?? -1);
      if (!o) return;
      take(o);
      rng(state).shuffle(p.library);
      if (c.n && cmcOf(o) <= 4 && !isLand(o)) {
        p.exile.push(o);
        askOpt10(state, player, src, { why: 'beseechCast', options: [`Lancia ${o.card.name} gratis`, 'Mettila in mano'], min: 1, max: 1, ai: [0], ids: [o.id] }, 'lanci la carta gratis?');
        return;
      }
      p.hand.push(o);
      return;
    }
    case 'beseechCast': {
      const o = p.exile.find((x) => x.id === ids[0]);
      if (!o) return;
      p.exile.splice(p.exile.indexOf(o), 1);
      if (picks[0] === 0 && castFreeAsAbility(state, player, o, 'Beseech the Mirror')) return;
      p.hand.push(o);
      return;
    }
    case 'expressive1': {
      const all = ((st11(state).expressive ?? []) as number[]).map((id) => p.exile.find((o) => o.id === id)).filter((o): o is CardObject => !!o);
      const o = all.find((x) => x.id === pickedIds[0]);
      if (o) {
        p.exile.splice(p.exile.indexOf(o), 1);
        p.hand.push(o);
      }
      const rest = all.filter((x) => x !== o);
      if (rest.length < 2) {
        for (const x of rest) exileToPlay(state, player, [x]);
        return;
      }
      pickCards11(state, player, src, 'expressive2', rest, 'quale carta va in fondo al grimorio? (L\'altra resta esiliata e puoi giocarla in questo turno)', 1, 1, [rest[0].card.cmc > rest[1].card.cmc ? 0 : 1]);
      return;
    }
    case 'expressive2': {
      const all = ((st11(state).expressive ?? []) as number[]).map((id) => p.exile.find((o) => o.id === id)).filter((o): o is CardObject => !!o);
      const bottom = all.find((x) => x.id === pickedIds[0]);
      if (bottom) {
        p.exile.splice(p.exile.indexOf(bottom), 1);
        p.library.push(bottom);
      }
      exileToPlay(state, player, all.filter((x) => x !== bottom));
      return;
    }
    case 'swine': {
      for (const id of pickedIds) {
        const x = findPerm(state, id);
        if (!x) continue;
        const ctl = x.controller;
        removePermanent(state, x, 'exile');
        makeToken(state, ctl, 'Boar', 2, 2, ['G']);
      }
      return;
    }
    case 'breach': {
      const o = anyGrave(pickedIds[0] ?? -1);
      if (o) {
        take(o);
        enterBattlefield(state, o, player);
        log(state, `${p.name} prende ${o.card.name}.`, player);
      }
      breachNext11(state, player, src);
      return;
    }
    case 'gitrog': {
      const land = findPerm(state, pickedIds[0] ?? -1);
      if (land) sacrifice(state, land);
      else {
        const sp = findPerm(state, src.id);
        if (sp) sacrifice(state, sp);
      }
      return;
    }
    case 'promise': {
      const keep = findPerm(state, pickedIds[0] ?? -1);
      if (keep) bag(keep).vow = c.n;
      for (const x of creaturesOf(state, player).filter((y) => y !== keep)) sacrifice(state, x);
      promiseNext11(state, c.n ?? player, src);
      return;
    }
    case 'temptSelf':
    case 'temptMore': {
      const o = cardIn(p.library, pickedIds[0] ?? -1);
      if (o) {
        take(o);
        enterBattlefield(state, o, player);
      }
      rng(state).shuffle(p.library);
      temptNext11(state, player, src);
      return;
    }
    case 'temptOpp': {
      const owner = c.n ?? 0;
      if (picks[0] === 0 && p.isHuman && p.library.some(isLand)) {
        pickCards11(state, player, src, 'temptLand13', bestFirst(p.library.filter(isLand)), 'quale terra metti sul campo?', 0, 1, [0], owner);
        return;
      }
      if (picks[0] === 0) {
        const lands = p.library.filter(isLand);
        const o = bestFirst(lands)[0];
        if (o) {
          take(o);
          enterBattlefield(state, o, player);
          rng(state).shuffle(p.library);
          st11(state).temptQ.accepted++;
        }
      }
      temptNext11(state, owner, src);
      return;
    }
    case 'taintedPact': {
      const o = p.exile.find((x) => x.id === ids[0]);
      if (picks[0] === 0 && o) {
        p.exile.splice(p.exile.indexOf(o), 1);
        p.hand.push(o);
        st11(state).pact = undefined;
        log(state, `${p.name} prende ${o.card.name}.`, player);
        return;
      }
      taintedNext11(state, player, src);
      return;
    }
    case 'battlesphere': {
      const n = picks[0] ?? 0;
      const myr = creaturesOf(state, player).filter((x) => !x.tapped && hasSubtype(x.obj, 'Myr') && x.obj.id !== src.id).slice(0, n);
      for (const x of myr) x.tapped = true;
      const me = findPerm(state, src.id);
      if (me && n) {
        addTemp(me, n, 0);
        const a = state.attacks.find((y) => y.attacker === src.id);
        if (a) dealDamage(state, src, a.planeswalker !== undefined ? { kind: 'perm', id: a.planeswalker } : { kind: 'player', id: a.defender }, n);
      }
      return;
    }
    case 'consultation': {
      const name = c.options[picks[0] ?? 0];
      const six = p.library.splice(0, 6);
      p.exile.push(...six);
      while (p.library.length) {
        const o = p.library.shift()!;
        if (o.card.name === name) {
          p.hand.push(o);
          log(state, `${p.name} trova ${name}.`, player);
          return;
        }
        p.exile.push(o);
      }
      log(state, `${p.name} non trova ${name}: il grimorio è esiliato.`, player);
      return;
    }
    case 'agadeem': {
      const seen = new Set<number>();
      for (const id of pickedIds) {
        const o = cardIn(p.graveyard, id);
        if (!o || seen.has(cmcOf(o))) continue;
        seen.add(cmcOf(o));
        take(o);
        enterBattlefield(state, o, player);
      }
      return;
    }
    case 'chainVapor': {
      const land = findPerm(state, pickedIds[0] ?? -1);
      if (!land) return;
      sacrifice(state, land);
      const ts = state.battlefield.filter((x) => !isLand(x.obj) && (x.controller === player || (!hasKw(x.obj, 'hexproof') && !hasKw(x.obj, 'shroud'))));
      if (!ts.length) return;
      pickPerms11(state, player, src, 'chainVaporT', [...ts].sort((a, b) => Number(a.controller === player) - Number(b.controller === player) || permValue0(b) - permValue0(a)), 'copia di Chain of Vapor: quale permanente non terra fai tornare in mano?', 1, 1);
      return;
    }
    case 'chainVaporT': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (!x) return;
      const ctl = x.controller;
      removePermanent(state, x, 'hand');
      const lands = state.battlefield.filter((y) => y.controller === ctl && isLand(y.obj));
      if (lands.length) pickPerms11(state, ctl, src, 'chainVapor', worstFirst(lands), 'sacrifichi una terra per copiare Chain of Vapor?', 0, 1, []);
      return;
    }
    case 'mayDraw':
      if (picks[0] === 0) drawCards(state, player, 1);
      return;
    case 'ringBearer': {
      const r = st11(state).ring?.[player];
      if (r) r.bearer = pickedIds[0];
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (x) log(state, `${nm(state, x.obj)} è il Portatore dell'Anello di ${p.name}.`, player);
      return;
    }
    case 'dauthiPlay': {
      const o = state.players.flatMap((q) => q.exile).find((c) => c.id === pickedIds[0]);
      if (o) exileToPlay(state, player, [o], { free: true });
      return;
    }
    case 'ancient': {
      const sp = findPerm(state, src.id);
      for (const id of pickedIds) {
        const x = findPerm(state, id);
        if (!x || !sp || (sp.counters ?? 0) <= 0) continue;
        sp.counters = (sp.counters ?? 0) - 1;
        addPlusCounters(state, x, 1);
      }
      if (pickedIds.length) log(state, `${p.name} sposta ${pickedIds.length} segnalini +1/+1 da ${src.card.name}.`, player);
      return;
    }
    case 'libToHand': {
      const o = cardIn(p.library, pickedIds[0] ?? -1);
      if (o) {
        take(o);
        p.hand.push(o);
        log(state, `${p.name} cerca ${o.card.name} e la mette in mano.`, player);
      }
      rng(state).shuffle(p.library);
      return;
    }
    case 'pactPay': {
      const cost = st11(state).pactCost?.[src.id] as string | undefined;
      const plan = cost !== undefined ? planPayment(state, player, parseCost(cost)) : undefined;
      if (picks[0] === 0 && plan) {
        pay(state, player, plan);
        log(state, `${p.name} paga ${cost} per ${src.card.name}.`, player);
      } else loseGame11(state, player, `non paga il patto (${src.card.name})`);
      return;
    }
    case 'cardType11': {
      const types = ['Artifact', 'Creature', 'Enchantment', 'Instant', 'Sorcery'];
      const x = findPerm(state, src.id);
      const t = types[ids[picks[0] ?? 0] ?? 0];
      if (x) bag(x).cardType = t;
      log(state, `${p.name} sceglie ${c.options[picks[0] ?? 0]} per ${src.card.name}.`, player);
      return;
    }
    case 'monument': {
      const i = ids[picks[0] ?? 0] ?? 0;
      const b = bag(p);
      if (b.monument?.turn !== state.turn) b.monument = { turn: state.turn, used: [] };
      b.monument.used.push(i);
      if (i === 0) drawCards(state, player, 1);
      else if (i === 1) createTreasure(state, player);
      else for (const q of opponents(state, player)) loseLife(state, q.id, 3);
      return;
    }
    case 'springheart': {
      const host = findPerm(state, ids[0] ?? -1);
      if (picks[0] === 0 && host) {
        const plan = planPayment(state, player, parseCost('{1}{G}'));
        if (plan) {
          pay(state, player, plan);
          tokenCopy(state, player, host.obj);
          return;
        }
      }
      makeToken(state, player, 'Insect', 1, 1, ['G']);
      return;
    }
    default:
      resolveOpt12(state, player, item, c, picks, src);
  }
}

function victimizeFinish11(state: GameState, player: PlayerId, victim: Permanent) {
  const p = state.players[player];
  sacrifice(state, victim);
  for (const id of (st11(state).victimize ?? []) as number[]) {
    const o = p.graveyard.find((x) => x.id === id);
    if (!o) continue;
    fromZones(state, o);
    const perm = enterBattlefield(state, o, player);
    perm.tapped = true;
  }
  st11(state).victimize = undefined;
}

function braidsNext11(state: GameState, src: CardObject) {
  const b = st11(state).braids;
  while (b?.opps.length) {
    const who = b.opps.shift()!;
    const cands = state.battlefield.filter((x) => x.controller === who && b.types.some((t: string) => isType(x.obj, t)));
    if (!cands.length) {
      braidsPunish11(state, who, b.owner);
      continue;
    }
    if (state.players[who].isHuman) {
      pickPerms11(state, who, src, 'braidsOpp', worstFirst(cands), `Braids: sacrifichi un permanente dello stesso tipo? (Altrimenti perdi 2 punti vita e ${state.players[b.owner].name} pesca)`, 0, 1);
      return;
    }
    const v = cheapest(state, cands)!;
    if (state.players[who].life > 10 && permValue0(v) > 4) braidsPunish11(state, who, b.owner);
    else sacrifice(state, v);
  }
  st11(state).braids = undefined;
}
function braidsPunish11(state: GameState, who: PlayerId, owner: PlayerId) {
  loseLife(state, state.players[who].id, 2);
  lifeLost(state, who);
  log(state, `${state.players[who].name} perde 2 punti vita; ${state.players[owner].name} pesca.`, owner);
  drawCards(state, owner, 1);
}


// ————— Ondata 11: agganci nel motore —————

/** Devozione a un colore: simboli di quel colore nei costi dei tuoi permanenti. */
function devotion11(state: GameState, player: PlayerId, c: string): number {
  let n = dev312(state, player);
  for (const x of state.battlefield) if (x.controller === player && !x.obj.token) n += ((x.obj.card.faces?.[0]?.manaCost ?? x.obj.card.manaCost).match(new RegExp(`\\{[^}]*${c}[^}]*\\}`, 'g')) ?? []).length;
  return n;
}

const mineN11 = (state: GameState, player: PlayerId, pred: (x: Permanent) => boolean) => state.battlefield.filter((x) => x.controller === player && pred(x)).length;
const turnN11 = (v: { turn: number; n: number } | undefined, state: GameState) => (v && v.turn === state.turn ? v.n : 0);

/** I filtri nuovi delle abilità che guardano altri oggetti. */
function watch11(state: GameState, w: { obj: CardObject; controller: PlayerId }, t: Trigger, event: TriggerEvent, subject: { obj: CardObject; controller: PlayerId }): boolean {
  const f = t.filter!;
  const s = st11(state);
  if (f.first11 && turnN11(s.ncCast?.[subject.controller], state) !== 1) return false;
  if (event === 'draw') {
    const d = s.lastDraw as { player: PlayerId; exempt: boolean; n: number } | undefined;
    if (f.exceptFirst11 && (!d || d.exempt)) return false;
    if (f.nth11 !== undefined && d?.n !== f.nth11) return false;
  }
  if (f.moreLands11 && mineN11(state, subject.controller, (x) => isLand(x.obj)) <= mineN11(state, w.controller, (x) => isLand(x.obj))) return false;
  if (f.kw11 && !hasKw(subject.obj, f.kw11 as Keyword)) return false;
  if (f.modified11) {
    const sp = findPerm(state, subject.obj.id);
    if (!sp || !((sp.counters ?? 0) > 0 || Object.values(sp.named ?? {}).some((v) => v > 0) || state.battlefield.some((e) => e.attachedTo === sp.obj.id && e.controller === sp.controller && (hasSubtype(e.obj, 'Equipment') || isType(e.obj, 'Aura'))))) return false;
  }
  if (f.noMana11 && !subject.obj.x11?.noMana) return false;
  if (f.notTheirTurn11 && subject.controller === state.active) return false;
  return true;
}

/** Condizioni "if …" nuove: undefined = non è dell'ondata 11. */
function gate11(state: GameState, player: PlayerId, g: string, perm?: { obj: CardObject; controller: PlayerId }): boolean | undefined {
  const arts = () => mineN11(state, player, (x) => isType(x.obj, 'Artifact'));
  switch (g) {
    case 'wasCast':
      return !!perm?.obj.x11?.cast;
    case 'untapped': {
      const x = perm && findPerm(state, perm.obj.id);
      return !!x && !x.tapped;
    }
    case 'yourTurn':
      return state.active === player;
    case 'artifacts3':
      return arts() >= 3;
    case 'artifacts20':
      return arts() >= 20;
    case 'opponentHit':
      return true;
    case 'commander':
      return state.battlefield.some((x) => x.controller === player && x.obj.isCommander);
    case 'harnessed': {
      const x = perm && findPerm(state, perm.obj.id);
      return !!x?.x11?.harnessed;
    }
    case 'greatestArtifact': {
      const n = arts();
      return opponents(state, player).every((o) => mineN11(state, o.id, (x) => isType(x.obj, 'Artifact')) <= n);
    }
    case 'plains7':
      return mineN11(state, player, (x) => isLand(x.obj) && hasSubtype(x.obj, 'Plains')) >= 7;
    case 'mainPhase':
      return state.active === player && (state.step === 'main1' || state.step === 'main2');
    default:
      return undefined;
  }
}

/** Requisiti nuovi per attivare un'abilità. */
function requires11(state: GameState, player: PlayerId, perm: Permanent, r: string): boolean {
  if (r.startsWith('g18:')) return gate9Open(state, player, r.slice(4), perm);
  if (r.startsWith('upk23:')) return state.active === player && state.step === 'upkeep' && gate9Open(state, player, r.slice(6), perm);
  const n = (pred: (x: Permanent) => boolean) => mineN11(state, player, pred);
  switch (r) {
    case 'tokenThisTurn':
      return st11(state).tokenTurn?.[player] === state.turn;
    case 'tenNonland':
      return n((x) => !isLand(x.obj)) >= 10;
    case 'attacked2':
      return turnN11(st11(state).attackedN?.[player], state) >= 2;
    case 'twoOtherArtCre':
      return n((x) => x !== perm && (isCreature(x.obj) || isType(x.obj, 'Artifact'))) >= 2;
    case 'yourTurn':
      return state.active === player;
    case 'twoArtifacts':
      return n((x) => isType(x.obj, 'Artifact')) >= 2;
    case 'threeFoods':
      return n((x) => hasSubtype(x.obj, 'Food')) >= 3;
    default:
      return true;
  }
}

/** Costo di un'abilità (Puresteel Paladin: Equipaggiare {0} con metallurgia). */
function equipCost11(state: GameState, perm: Permanent, ab: ActivatedAbility): string {
  if (ab.powerUp17 && perm.enteredTurn === state.turn) {
    const c = parseCost(ab.mana);
    const sub = parseCost(perm.obj.card.manaCost ?? '');
    let extra = sub.generic;
    for (const pip of sub.pips) {
      const i = c.pips.findIndex((q) => q.join('/') === pip.join('/'));
      if (i >= 0) c.pips.splice(i, 1);
      else extra++;
    }
    c.generic = Math.max(0, c.generic - extra);
    return (c.generic ? `{${c.generic}}` : '') + c.pips.map((q) => `{${q.join('/')}}`).join('');
  }
  if (/^Equip\b/.test(ab.text) && x11Perms(state, 'puresteel', perm.controller).length && mineN11(state, perm.controller, (x) => isType(x.obj, 'Artifact')) >= 3) return '';
  if (ab.less19) {
    const c = parseCost(ab.mana);
    const [k, a, b] = ab.less19.split('|');
    const n = k === 'cnt23' ? (() => { const sv = SRC17; SRC17 = perm.obj; try { return Number(a) * evalCount(state, perm.controller, ab.less19!.split('|').slice(2).join('|')); } finally { SRC17 = sv; } })() : k === 'g19' ? (gate9Open(state, perm.controller, b, perm) ? Number(a) : 0) : Number(b) * selfEach19(state, perm.obj, a, perm.controller);
    c.generic = Math.max(0, c.generic - n);
    return (c.generic ? `{${c.generic}}` : '') + c.pips.map((q) => `{${q.join('/')}}`).join('');
  }
  return ab.mana;
}

/** La X più alta pagabile per un'abilità con {X}. */
export function maxActX11(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility): number {
  let x = 0;
  const ok = (k: number) => {
    const c = parseCost(ab.mana);
    c.generic += k * (ab.x3 ? 3 : ab.x2 ? 2 : 1);
    return !!planPayment(state, player, actCost29(state, perm, ab, ACT_T29, c), ab.tap ? perm : undefined, { forAbil20: perm.obj, ...(ab.wb21 && { convoke: true, improvise: !(ab as { conv31?: boolean }).conv31 }) });
  };
  while (x < 30 && ok(x + 1)) x++;
  return x;
}

/** Prima che un permanente lasci il campo: 'done' se è già andato altrove. */
function leave11(state: GameState, perm: Permanent, to: 'graveyard' | 'exile' | 'hand'): 'graveyard' | 'exile' | 'hand' | 'done' {
  if (perm.obj.x11?.origCard) {
    perm.obj.card = perm.obj.x11.origCard;
    perm.obj.x11.origCard = undefined;
  }
  if (to === 'graveyard' && !perm.obj.token && !perm.obj.isToken && X11OF(perm.obj)?.blightsteel) {
    state.battlefield.splice(state.battlefield.indexOf(perm), 1);
    const owner = state.players[perm.obj.owner];
    owner.library.push(perm.obj);
    rng(state).shuffle(owner.library);
    log(state, `${perm.obj.card.name} viene rimescolato nel grimorio di ${owner.name}.`, perm.obj.owner);
    return 'done';
  }
  if (to === 'graveyard' && dauthi11(state, perm.obj)) {
    bag(perm.obj).void = true;
    return 'exile';
  }
  return to;
}

/**
 * Macinare: le prime `n` carte del grimorio di `q` vanno nel cimitero; con Dauthi Voidwalker
 * di un avversario vanno invece in esilio con un segnalino vuoto. Restituisce le carte finite
 * nel cimitero (quelle "macinate in questo modo").
 */
export function millCards(state: GameState, q: PlayerState, n: number): CardObject[] {
  const out: CardObject[] = [];
  n = millAmount(state, q.id, n);
  for (const o of q.library.splice(0, Math.max(0, n))) {
    if (dauthi11(state, o)) {
      q.exile.push(o);
      bag(o).void = true;
    } else {
      q.graveyard.push(o);
      out.push(o);
    }
  }
  for (const o of out) notePerm(state, 'mill', { obj: o, controller: q.id });
  // Ondata 30: "When ~ is put into your graveyard from your library".
  for (const o of out) if (X11OF(o)?.mill30 && q.graveyard.includes(o)) pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: q.id, effects: JSON.parse(String(X11OF(o)!.mill30)) as Effect[], text: o.card.oracleText });
  return out;
}

/** Dauthi Voidwalker: le carte degli avversari vanno in esilio con un segnalino vuoto. */
export function dauthi11(state: GameState, o: CardObject): boolean {
  if (o.token || o.isToken) return false;
  return x11Perms(state, 'dauthi').some((d) => d.controller !== o.owner);
}

/** Dopo che un permanente ha lasciato il campo. */
function afterLeave11(state: GameState, perm: Permanent, to: 'graveyard' | 'exile' | 'hand') {
  const ctl = perm.controller;
  const o = perm.obj;
  if (o.x11) for (const k of ['cast', 'tl', 'lostKw', 'prot', 'protHumans', 'everyType', 'nbWalk', 'noMana']) delete o.x11[k];
  // The Ozolith: i segnalini delle tue creature che se ne vanno.
  const cnt = (perm.counters ?? 0) + Object.values(perm.named ?? {}).reduce((a, b) => a + Math.max(0, b), 0);
  if (isCreature(o) && cnt > 0) {
    for (const oz of x11Perms(state, 'ozolith', ctl)) {
      bag(oz).ozolith = (oz.x11!.ozolith ?? 0) + cnt;
      log(state, `${oz.obj.card.name} prende ${cnt} segnalini.`, ctl);
    }
  }
  if (perm.counters) bag(o).lastCounters = perm.counters;
  // Pedine che se ne vanno (Elas il-Kor / Nightblade).
  if (o.token || o.isToken) {
    for (const nb of x11Perms(state, 'nightblade', ctl)) {
      for (const q of opponents(state, ctl)) loseLife(state, q.id, 1);
      gainLife(state, ctl, 1);
      log(state, `${nb.obj.card.name}: una pedina se ne va, gli avversari perdono 1 e ${state.players[ctl].name} guadagna 1.`, ctl);
    }
  }
  // Aura che riporta la carta (quando muore o viene esiliata).
  if ((to === 'graveyard' || to === 'exile') && !o.token && !o.isToken) {
    for (const a of state.battlefield.filter((x) => x.attachedTo === o.id && X11OF(x.obj)?.ghostform)) {
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: a.obj, controller: a.controller, effects: [C11('ghostform11', o.id)], text: `${a.obj.card.name}: ${o.card.name} torna sul campo sotto il tuo controllo.` });
    }
  }
  if (to === 'graveyard' && isLand(o) && !o.token) gitrog11(state, o.owner);
  if (to === 'graveyard' && isCreature(o)) st11(state).diedTurn = state.turn;
}

function C11(id: string, n?: number, s?: string): Effect {
  return { kind: 'c9', id, ...(n !== undefined && { n }), ...(s !== undefined && { s }) } as Effect;
}


/** The Gitrog Monster: una o più carte terra nel tuo cimitero. */
function gitrog11(state: GameState, owner: PlayerId) {
  for (const g of x11Perms(state, 'gitrog', owner)) {
    if (state.stack.some((it) => it.source === g.obj && it.text.startsWith('Gitrog') && it.subject === state.turn)) continue;
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: g.obj, controller: g.controller, effects: [{ kind: 'draw', n: 1 }], text: `Gitrog: una terra nel cimitero, pesca una carta.`, subject: state.turn });
  }
}

/** Dopo uno scarto: Necropotence, Monument to Endurance, Gitrog. */
export function discarded11(state: GameState, pid: PlayerId, o: CardObject) {
  const p = state.players[pid];
  if (x11Perms(state, 'necroDiscard', pid).length && p.graveyard.includes(o)) {
    p.graveyard.splice(p.graveyard.indexOf(o), 1);
    p.exile.push(o);
    log(state, `${o.card.name} viene esiliata dal cimitero.`, pid);
  }
  if (dauthi11(state, o) && p.graveyard.includes(o)) {
    p.graveyard.splice(p.graveyard.indexOf(o), 1);
    p.exile.push(o);
    bag(o).void = true;
  }
  for (const m of x11Perms(state, 'monument', pid)) pushStack(state, { id: state.nextId++, kind: 'trigger', source: m.obj, controller: pid, effects: [C11('monument11')], text: `${m.obj.card.name}: hai scartato, scegli un modo non ancora scelto in questo turno.` });
  if (isLand(o)) gitrog11(state, pid);
}

/** Una tua pedina creata o sacrificata (Pitiless Plunderer e simili). */
function batsDrain11(state: GameState, ctl: PlayerId) {
  for (const b of x11Perms(state, 'bats', ctl)) {
    for (const q of opponents(state, ctl)) loseLife(state, q.id, 1);
    log(state, `${b.obj.card.name}: ogni avversario perde 1 punto vita.`, ctl);
  }
}

/** Dopo ogni carta pescata. */
export function drew11(state: GameState, player: PlayerId, c: CardObject, exempt: boolean) {
  const w = w9st(state);
  st11(state).lastDraw = { player, exempt, n: (w.draws as Record<number, number>)?.[player] ?? 1 };
  const p = state.players[player];
  const b = bag(p);
  if (b.drawnTurn !== state.turn) {
    b.drawnTurn = state.turn;
    b.drawn = [];
  }
  b.drawn.push(c.id);
}

const BECOME11 = new Map<Card, Map<string, Card>>();
function becomeCard11(orig: Card, kind: string): Card {
  const m = BECOME11.get(orig) ?? new Map<string, Card>();
  BECOME11.set(orig, m);
  const hit = m.get(kind);
  if (hit) return hit;
  const base: Card = { ...orig, faces: undefined, layout: 'normal', keywords: [], manaCost: orig.faces?.[0]?.manaCost ?? orig.manaCost.split(' // ')[0] };
  const c: Card =
    kind === 'elk' ? { ...base, id: `${orig.id}-x11-elk`, typeLine: 'Creature — Elk', oracleText: '', power: '3', toughness: '3', colors: ['G'] }
    : kind === 'blank21' ? { ...base, id: `${orig.id}-x11-blank`, oracleText: '', keywords: [] }
    : kind === 'darksteel' ? { ...base, id: `${orig.id}-x11-ds`, typeLine: 'Artifact Creature — Insect', oracleText: 'Indestructible', keywords: ['Indestructible'], power: '0', toughness: '1' }
    : { ...base, id: `${orig.id}-x11-moon`, typeLine: 'Land', oracleText: '{T}: Add {C}.', power: undefined, toughness: undefined, colors: [] };
  m.set(kind, c);
  return c;
}

/** Parole chiave tolte (da applicare dopo i bonus). */
const LOST11 = new Map<number, Keyword[]>();

/** Effetti statici dell'ondata 11. */
function statics11(state: GameState, add: (id: number, b: EquipBonus) => void) {
  LOST11.clear();
  const lose = (id: number, ks: Keyword[]) => LOST11.set(id, [...(LOST11.get(id) ?? []), ...ks]);
  hostLoses28(state, lose);
  loses29(state, lose);
  for (const src of state.battlefield) {
    for (const l of statics(src).loseKw20 ?? []) {
      for (const x of state.battlefield) if (isCreature(x.obj) && (l.who === 'all' || (l.who === 'opp') === (x.controller !== src.controller))) lose(x.obj.id, l.kws);
    }
  }
  for (const x of state.battlefield) if (x.obj.x11) for (const k of ['prot', 'protHumans', 'everyType', 'nbWalk']) delete x.obj.x11[k];
  // Aure "diventa …": la carta incantata cambia del tutto finché l'Aura è attaccata.
  const becomes = new Map<number, string>();
  for (const a of state.battlefield) {
    const k = a.attachedTo !== undefined ? (X11OF(a.obj)?.becomes as string | undefined) : undefined;
    if (k) becomes.set(a.attachedTo!, k);
  }
  for (const x of state.battlefield) if (x.x11?.blank22 === state.turn || blank29(state, x)) becomes.set(x.obj.id, 'blank21');
  for (const x of state.battlefield) {
    const k = becomes.get(x.obj.id);
    const orig = (x.obj.x11?.origCard as Card | undefined) ?? x.obj.card;
    if (k && !x.obj.token) {
      if (!x.obj.x11?.origCard) bag(x.obj).origCard = x.obj.card;
      x.obj.card = becomeCard11(orig, k);
      x.dyn = undefined;
    } else if (x.obj.x11?.origCard) {
      x.obj.card = x.obj.x11.origCard;
      x.obj.x11.origCard = undefined;
    }
  }
  for (const src of state.battlefield) {
    const f = X11OF(src.obj);
    if (!f || src.obj.faceDown) continue;
    const ctl = src.controller;
    const host = src.attachedTo !== undefined ? findPerm(state, src.attachedTo) : undefined;
    const mine = (pred: (x: Permanent) => boolean) => mineN11(state, ctl, pred);
    if (host) {
      if (f.equipPerLand) { const n = mine((x) => isLand(x.obj)); add(host.obj.id, { power: n, toughness: n, keywords: [] }); }
      if (f.glitters) { const n = mine((x) => isType(x.obj, 'Artifact') || isType(x.obj, 'Enchantment')); add(host.obj.id, { power: n, toughness: n, keywords: [] }); }
      if (f.plate) {
        const cmd = [...state.players[ctl].commandZone, ...state.battlefield.filter((y) => y.obj.isCommander && y.obj.owner === ctl).map((y) => y.obj)][0];
        const ident = cmd ? cmd.card.colorIdentity : [];
        bag(host.obj).prot = ANY11.filter((c) => !ident.includes(c)).join('');
      }
      if (f.helmLegend && /\bLegendary\b/.test(typeLine(host.obj))) add(host.obj.id, { power: 0, toughness: 0, keywords: ['hexproof'] });
      if (f.nonbasicWalk) bag(host.obj).nbWalk = true;
      if (f.losesFlying) lose(host.obj.id, ['flying']);
    }
    if (f.banner && src.chosenType && src.x11?.fellow === undefined) {
      const n = mine((x) => isCreature(x.obj) && hasSubtype(x.obj, src.chosenType));
      bag(src).fellow = n;
      (src.named ??= {}).fellowship = (src.named.fellowship ?? 0) + n;
    }
    if (f.bannerAnthem && src.chosenType) {
      const n = src.named?.fellowship ?? 0;
      if (n) for (const c of creaturesOf(state, ctl)) if (hasSubtype(c.obj, src.chosenType)) add(c.obj.id, { power: n, toughness: n, keywords: [] });
    }
    if (f.maskwood) {
      for (const c of creaturesOf(state, ctl)) bag(c.obj).everyType = true;
    }
    if (f.protHumans) bag(src.obj).protHumans = true;
    if (f.moraug) for (const c of creaturesOf(state, ctl)) { const n = turnN11(c.x11?.atkN, state); if (n) add(c.obj.id, { power: n, toughness: 0, keywords: [] }); }
    if (f.bloodghastHaste && opponents(state, ctl).some((o) => o.life <= 10)) add(src.obj.id, { power: 0, toughness: 0, keywords: ['haste'] });
    if (f.godDevotion) {
      if (devotion11(state, ctl, String(f.godDevotion)) < 5) bag(src.obj).tl = frontTypeLine(src.obj.card).replace(/\s*Creature\b/, '');
      else if (src.obj.x11) delete src.obj.x11.tl;
    }
  }
  // Ondata 23: protezione di gruppo ("Creatures you control have protection from black").
  for (const g of state.battlefield) {
    const pg = statics(g).protGrp23;
    if (!pg?.length) continue;
    for (const d of pg) for (const x of state.battlefield) if ((d.all || x.controller === g.controller) && (!d.other || x !== g) && castSpec16(x.obj, d.s)) bag(x.obj).prot = `${x.obj.x11?.prot ?? ''}${d.c}`;
  }
  // Protezione dai colori data da Equipaggiamenti e Aure (Sword of …).
  for (const e of state.battlefield) {
    if (e.attachedTo === undefined || e.obj.token) continue;
    const pr = scriptFor(e.obj.card).equipBonus?.prot11;
    const h = pr ? findPerm(state, e.attachedTo) : undefined;
    if (h) bag(h.obj).prot = `${h.obj.x11?.prot ?? ''}${pr === '*' ? e.chosenColor ?? '' : pr}`;
  }
  // Shadowspear: i permanenti degli avversari perdono anti-malocchio e indistruttibile.
  const sp = st11(state).shadowspear as { turn: number; player: PlayerId } | undefined;
  if (sp && sp.turn === state.turn) for (const x of state.battlefield) if (x.controller !== sp.player) lose(x.obj.id, ['hexproof', 'indestructible']);
  // Midnight Clock: al dodicesimo segnalino ora.
  for (const m of x11Perms(state, 'midnight')) {
    if ((m.named?.hour ?? 0) >= 12 && !m.x11?.midnightDone) {
      bag(m).midnightDone = true;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: m.obj, controller: m.controller, effects: [C11('midnight11')], text: `${m.obj.card.name}: dodicesima ora.` });
    }
  }
}

function lostKw11(state: GameState) {
  for (const x of state.battlefield) {
    const l = LOST11.get(x.obj.id);
    if (l?.length) bag(x.obj).lostKw = l;
    else if (x.obj.x11?.lostKw) delete x.obj.x11.lostKw;
  }
}

/** Inkshield: previene il danno da combattimento e crea Inkling. */
function inkshield11(state: GameState, pid: PlayerId, n: number): boolean {
  if (st11(state).inkshield?.[pid] !== state.turn) return false;
  for (let i = 0; i < n; i++) makeToken(state, pid, 'Inkling', 2, 1, ['W', 'B'], ['flying']);
  log(state, `Inkshield previene ${n} danni: ${state.players[pid].name} crea ${n} Inkling 2/1 volanti.`, pid);
  return true;
}

function dmgTrack11(state: GameState, pid: PlayerId, n: number) {
  const d = (st11(state).dmgTurn ??= {});
  d[pid] = { turn: state.turn, n: turnN11(d[pid], state) + n };
}

/** Brash Taunter: quando subisce danno lo infligge a un avversario bersaglio. */
function brash11(state: GameState, permId: number, n: number) {
  const x = findPerm(state, permId);
  if (!x || !X11OF(x.obj)?.brash || n <= 0) return;
  pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: [{ kind: 'damage', n, target: 'opponent' } as Effect], text: `${x.obj.card.name} infligge ${n} danni a un avversario bersaglio.` });
}

/** Restrizioni nuove sui bloccanti. */
function canBlock11(state: GameState, blocker: Permanent, attacker: Permanent): boolean {
  if (blocker.x11?.noBlockTurn === state.turn) return false;
  if (!attacker.obj.token) {
    const x = scriptFor(attacker.obj.card).x11;
    if (x?.evade18 && blockSpec18(blocker, attacker, String(x.evade18))) return false;
    if (x?.evadeEx18 && !blockSpec18(blocker, attacker, String(x.evadeEx18))) return false;
  }
  if (attacker.x11?.unblockTurn === state.turn) return false;
  if (st11(state).groundNoBlock === state.turn && !hasKw(blocker.obj, 'flying')) return false;
  if (x11Perms(state, 'delney', attacker.controller).length && power(attacker) <= 2 && power(blocker) >= 3) return false;
  if (attacker.obj.x11?.nbWalk && state.battlefield.some((x) => x.controller === blocker.controller && isLand(x.obj) && !/\bBasic\b/.test(typeLine(x.obj)))) return false;
  if (attacker.obj.x11?.protHumans && hasSubtype(blocker.obj, 'Human')) return false;
  if (!canBlock12(blocker, attacker)) return false;
  const ring = st11(state).ring?.[attacker.controller];
  if (ring?.bearer === attacker.obj.id && power(blocker) > power(attacker)) return false;
  return true;
}

/** "Your life total can't change": riporta i punti vita al valore bloccato. */
function lifeLock11(state: GameState) {
  const ll = st11(state).lifeLock as Record<number, { life: number }> | undefined;
  if (!ll) return;
  for (const [pid, v] of Object.entries(ll)) {
    const q = state.players[Number(pid)];
    if (q && !q.lost && q.life !== v.life) q.life = v.life;
  }
}

/** Inizio del turno di un giocatore: finiscono gli effetti "fino al tuo prossimo turno". */
function startTurn11(state: GameState, player: PlayerId) {
  const s = st11(state);
  if (s.protAll?.[player] !== undefined) delete s.protAll[player];
  if (s.pf23?.[player] !== undefined) delete s.pf23[player];
  if (s.nmh23?.[player] !== undefined) delete s.nmh23[player];
  if (s.noAtkT23?.[player] !== undefined) delete s.noAtkT23[player];
  phasing12(state, player);
  if (s.lifeLock?.[player] !== undefined) delete s.lifeLock[player];
  for (const x of state.battlefield) if (x.x11?.goad && x.x11.goad.by === player && x.x11.goad.turn < state.turn) delete x.x11.goad;
  for (const x of state.battlefield) if (x.x11?.noBlk23 && x.x11.noBlk23.by === player && x.x11.noBlk23.turn < state.turn) delete x.x11.noBlk23;
}

/** Patti: all'inizio del tuo prossimo mantenimento paghi o perdi la partita. */
function pacts11(state: GameState, player: PlayerId) {
  const s = st11(state);
  const mine = ((s.pacts ?? []) as { player: PlayerId; cost: string; name: string; turn?: number }[]).filter((x) => x.player === player);
  if (!mine.length) return;
  s.pacts = (s.pacts as { player: PlayerId }[]).filter((x) => x.player !== player);
  for (const pc of mine) {
    const src: CardObject = { id: state.nextId++, card: { ...BLANK11, name: pc.name }, owner: player, isCommander: false };
    const plan = planPayment(state, player, parseCost(pc.cost));
    if (!plan) {
      loseGame11(state, player, `non può pagare ${pc.cost} per ${pc.name}`);
      continue;
    }
    askOpt10(state, player, src, { why: 'pactPay', options: [`Paga ${pc.cost}`, 'Non pagare (perdi la partita)'], min: 1, max: 1, ai: [0], ids: [], n: 0 }, `paghi ${pc.cost} per il patto o perdi la partita?`);
    (st11(state).pactCost ??= {})[src.id] = pc.cost;
  }
}

const BLANK11: Card = { id: 'x11-blank', name: '', manaCost: '', cmc: 0, typeLine: '', oracleText: '', colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '' };

/** Fase finale: sacrifici ed esili "alla fine del turno". */
function endStep11(state: GameState, player: PlayerId) {
  void player;
  const s = st11(state);
  const ll = s.lifeLock as Record<number, { until: string }> | undefined;
  if (ll) for (const k of Object.keys(ll)) if (ll[Number(k)].until === 'eot') delete ll[Number(k)];
  for (const id of (s.sacAtEnd ?? []) as number[]) {
    const x = findPerm(state, id);
    if (x) {
      log(state, `${nm(state, x.obj)} viene sacrificata alla fine del turno.`, x.controller);
      sacrifice(state, x);
    }
  }
  s.sacAtEnd = [];
  for (const id of (s.exileAtEnd ?? []) as number[]) {
    const x = findPerm(state, id);
    if (x) removePermanent(state, x, 'exile');
  }
  s.exileAtEnd = [];
  for (const id of (s.revertAtEnd ?? []) as number[]) {
    const x = findPerm(state, id);
    if (x?.obj.orig10) {
      log(state, `${x.obj.card.name} torna ${x.obj.orig10.name}.`, x.controller);
      x.obj.card = x.obj.orig10;
      x.obj.orig10 = undefined;
    }
  }
  s.revertAtEnd = [];
  revertBecome(state);
}

/** Turni extra saltati (Stranglehold e simili). */
function skipExtra11(state: GameState, pid: PlayerId): boolean {
  if (noExtra31(state, pid)) return true;
  const w = x11Perms(state, 'noExtraTurns').find((x) => x.controller !== pid);
  if (w) log(state, `${state.players[pid].name} salta il turno extra (${w.obj.card.name}).`, pid);
  return !!w;
}

function useExtraCombat11(state: GameState, player: PlayerId) {
  const e = st11(state).extraCombat;
  if (!e || e.turn !== state.turn || e.n <= 0) return;
  e.n--;
  if (e.untap) untapWhere(state, player, (x) => isCreature(x.obj));
  log(state, `${state.players[player].name} inizia una fase di combattimento aggiuntiva.`, player);
  regolaCombat31(state);
}

function combatCount11(state: GameState) {
  const s = st11(state);
  s.combatN = { turn: state.turn, n: turnN11(s.combatN, state) + 1 };
}

/** Controlli sugli attacchi: le creature provocate non attaccano chi le ha provocate, se possono. */
function attacksCheck11(state: GameState, player: PlayerId, attacks: Attack[]) {
  // Ondata 23: "Creatures can't attack you [or planeswalkers you control]".
  const noAtk23 = (pid: PlayerId, pw: boolean) => !!(st11(state).noAtkT23 as Record<number, boolean> | undefined)?.[pid] || w9Perms(state, pid, (f) => !!f.noAtkMe23).some((w) => !pw || W9OF(w)!.noAtkMe23 === 'pw');
  for (let i = attacks.length - 1; i >= 0; i--) {
    const a = attacks[i];
    if (!noAtk23(a.defender, a.planeswalker !== undefined)) continue;
    if (state.players[player].isHuman) throw new IllegalAction(`Le creature non possono attaccare ${state.players[a.defender].name}.`);
    const alt = opponents(state, player).find((o) => !o.lost && !noAtk23(o.id, false));
    if (alt) { a.defender = alt.id; a.planeswalker = undefined; } else attacks.splice(i, 1);
  }
  const others = (by: PlayerId) => opponents(state, player).filter((o) => o.id !== by);
  for (const a of attacks) {
    const x = findPerm(state, a.attacker);
    const to = x?.x11?.encoreTo as PlayerId | undefined;
    if (to !== undefined && a.defender !== to && !state.players[to].lost) {
      if (state.players[player].isHuman) throw new IllegalAction(`${x!.obj.card.name} deve attaccare ${state.players[to].name}.`);
      a.defender = to;
      a.planeswalker = undefined;
    }
    if (x && protFrom23(state, a.defender, player) && a.planeswalker === undefined) {
      if (state.players[player].isHuman) throw new IllegalAction(`${state.players[a.defender].name} ha protezione da te: non puoi attaccarlo.`);
      const alt = opponents(state, player).find((o) => !o.lost && !protFrom23(state, o.id, player));
      if (alt) a.defender = alt.id;
    }
    const gb23 = x ? goadBy23(state, x) : undefined;
    const g = (x?.x11?.goad ?? (gb23 !== undefined ? { by: gb23 } : undefined)) as { by: PlayerId } | undefined;
    if (!g || a.defender !== g.by || !others(g.by).length) continue;
    if (state.players[player].isHuman) throw new IllegalAction(`${x!.obj.card.name} è provocata: deve attaccare un giocatore diverso da ${state.players[g.by].name}.`);
    a.defender = others(g.by)[0].id;
    a.planeswalker = undefined;
  }
}

/** Dopo la dichiarazione degli attaccanti. */
function attacked11(state: GameState, player: PlayerId, attacks: Attack[]) {
  const s = st11(state);
  (s.attackedN ??= {})[player] = { turn: state.turn, n: turnN11(s.attackedN[player], state) + attacks.length };
  for (const a of attacks) {
    const x = findPerm(state, a.attacker);
    if (x) bag(x).atkN = { turn: state.turn, n: turnN11(x.x11?.atkN, state) + 1 };
  }
  // L'Anello (livello 2): quando il Portatore attacca, peschi e poi scarti.
  const ring = st11(state).ring?.[player];
  if (ring && ring.n >= 2 && attacks.some((a) => a.attacker === ring.bearer)) {
    const b = findPerm(state, ring.bearer);
    if (b) pushStack(state, { id: state.nextId++, kind: 'trigger', source: b.obj, controller: player, effects: [{ kind: 'draw', n: 1 }, { kind: 'discard', n: 1 }], text: `L'Anello: il Portatore attacca, peschi una carta e poi ne scarti una.` });
  }
  // Mangara / Kazuul: due o più creature attaccano te.
  for (const o of opponents(state, player)) {
    const n = attacks.filter((a) => a.defender === o.id).length;
    if (n < 2) continue;
    for (const m of x11Perms(state, 'mangara', o.id)) pushStack(state, { id: state.nextId++, kind: 'trigger', source: m.obj, controller: o.id, effects: [{ kind: 'draw', n: 1 }], text: `${m.obj.card.name}: due o più creature ti attaccano, pesca una carta.` });
  }
  // Adeline: per ogni avversario, un Umano 1/1 TAPpato e attaccante.
  for (const ad of x11Perms(state, 'adeline', player)) {
    for (const o of opponents(state, player)) {
      for (const t of makeToken(state, player, 'Human', 1, 1, ['W'])) {
        t.tapped = true;
        state.attacks.push({ attacker: t.obj.id, defender: o.id });
      }
    }
    log(state, `${ad.obj.card.name} crea ${opponents(state, player).length} Umani 1/1 attaccanti.`, player);
  }
}

/** Quando qualcosa diventa bersaglio. */
function targeted11(state: GameState, targets: TargetRef[], caster: PlayerId, spell: boolean) {
  for (const t of targets) {
    if (t.kind !== 'perm') continue;
    const x = findPerm(state, t.id);
    const f = x && X11OF(x.obj);
    if (!x || !f) continue;
    if (spell && f.goldspanTarget) {
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: [{ kind: 'treasure', n: 1 } as Effect], text: `${x.obj.card.name} è bersaglio di una magia: crea un Tesoro.` });
    }
    if (spell && f.terror && caster !== x.controller) {
      loseLife(state, caster, 3);
      log(state, `${state.players[caster].name} paga 3 punti vita in più (${x.obj.card.name}).`, caster);
    }
  }
}

/** Quando una magia viene lanciata (prima che vada in pila). */
function cast11(state: GameState, player: PlayerId, obj: CardObject, ch: CastChoices, plan: PaymentPlan, fromHand: boolean, flashback: boolean) {
  const p = state.players[player];
  const s = st11(state);
  const b = bag(obj);
  b.cast = true;
  b.flashCast = !isSorcerySpeed(state, player) || undefined;
  b.kicks = ch.kicks11 && X11OF(obj)?.multikicker ? ch.kicks11 : undefined;
  if (X11OF(obj)?.andOr22) { b.kk22 = ch.kicks11 ?? 0; b.kicks = ((ch.kicks11 ?? 0) & 1) + (((ch.kicks11 ?? 0) >> 1) & 1) || undefined; }
  b.fromHand = fromHand;
  if (fromHand) s[`fh23:${player}`] = state.turn;
  b.noMana = !plan.tap.length && !plan.pool.length ? true : undefined;
  if (!isCreature(obj)) (s.ncCast ??= {})[player] = { turn: state.turn, n: turnN11(s.ncCast[player], state) + 1 };
  const cc = (s.castColors ??= {});
  cc[player] = { turn: state.turn, c: `${cc[player]?.turn === state.turn ? cc[player].c : ''}${colorsOf(obj).join('')}` };
  const f = X11OF(obj);
  // Costo aggiuntivo a scelta.
  if (f?.addCost) {
    const opts = String(f.addCost).split('|');
    const pick = opts[ch.addCost11 ?? addCostDefault11(state, player, obj)] ?? opts[0];
    addCostPay11(state, player, obj, pick);
  }
  if (flashback && f?.flashbackSac) {
    const cs = worstFirst(creaturesOf(state, player)).slice(0, Number(f.flashbackSac));
    for (const c of cs) sacrifice(state, c);
    log(state, `${p.name} sacrifica ${cs.length} creature (flashback di ${obj.card.name}).`, player);
  }
  const gc = ((s.graveCast ?? []) as { player: PlayerId; obj: number; turn: number }[]);
  s.graveCast = gc.filter((g) => g.obj !== obj.id);
}

/** Quale costo aggiuntivo può pagare (l'indice migliore). */
export function addCostUsable11(state: GameState, player: PlayerId, obj: CardObject, kind: string): boolean {
  const p = state.players[player];
  switch (kind) {
    case 'sacArtifact':
      return state.battlefield.some((x) => x.controller === player && isType(x.obj, 'Artifact'));
    case 'sacCreature':
      return state.battlefield.some((x) => x.controller === player && isCreature(x.obj));
    case 'discard':
      return p.hand.filter((o) => o !== obj).length > 0;
    case 'life5':
      return p.life > 5;
    case 'life3':
      return p.life > 3;
    case 'life4':
      return p.life > 4;
    case 'sacPerm':
      return state.battlefield.some((x) => x.controller === player);
    case 'mana2':
      return true;
    default:
      return false;
  }
}
export function addCostOptions11(obj: CardObject): string[] | undefined {
  const f = X11OF(obj);
  return f?.addCost ? String(f.addCost).split('|') : undefined;
}
function addCostDefault11(state: GameState, player: PlayerId, obj: CardObject): number {
  const opts = addCostOptions11(obj) ?? [];
  const pref = opts.map((k, i) => ({ k, i })).filter((x) => addCostUsable11(state, player, obj, x.k) && (x.k !== 'mana2' || !!planCast(state, player, obj, { addCost11: x.i })));
  const order = ['life5', 'life4', 'life3', 'mana2', 'sacArtifact', 'discard', 'sacPerm', 'sacCreature'];
  pref.sort((a, b) => (state.players[player].life < 15 ? order.indexOf(b.k) - order.indexOf(a.k) : order.indexOf(a.k) - order.indexOf(b.k)));
  return pref[0]?.i ?? 0;
}
function addCostPay11(state: GameState, player: PlayerId, obj: CardObject, kind: string) {
  const p = state.players[player];
  if (!addCostUsable11(state, player, obj, kind)) throw new IllegalAction('Non puoi pagare il costo aggiuntivo.');
  switch (kind) {
    case 'sacArtifact': {
      const arts = state.battlefield.filter((x) => x.controller === player && isType(x.obj, 'Artifact'));
      const a = arts.find((x) => x.obj.id === COST13?.sacrifice) ?? cheapest(state, arts);
      if (a) {
        log(state, `${p.name} sacrifica ${nm(state, a.obj)} (costo aggiuntivo).`, player);
        sacrifice(state, a);
      }
      return;
    }
    case 'sacCreature': {
      const crs = state.battlefield.filter((x) => x.controller === player && isCreature(x.obj));
      const a = crs.find((x) => x.obj.id === COST13?.sacrifice) ?? cheapest(state, crs);
      if (a) {
        log(state, `${p.name} sacrifica ${nm(state, a.obj)} (costo aggiuntivo).`, player);
        sacrifice(state, a);
      }
      return;
    }
    case 'discard': {
      const worst = costDiscard13(state, player, (o) => o !== obj);
      if (worst) discardObj(state, player, worst);
      return;
    }
    case 'sacPerm': {
      const xs = state.battlefield.filter((x) => x.controller === player);
      const a = xs.find((x) => x.obj.id === COST13?.sacrifice) ?? [...xs].sort((y, z) => permValue0(y) - permValue0(z))[0];
      if (a) { log(state, `${p.name} sacrifica ${nm(state, a.obj)} (costo aggiuntivo).`, player); sacrifice(state, a); }
      return;
    }
    case 'life4':
      loseLife(state, p.id, 4);
      lifeLost(state, player);
      log(state, `${p.name} paga 4 punti vita (costo aggiuntivo).`, player);
      return;
    case 'life5':
    case 'life3':
      loseLife(state, p.id, kind === 'life5' ? 5 : 3);
      lifeLost(state, player);
      log(state, `${p.name} paga ${kind === 'life5' ? 5 : 3} punti vita (costo aggiuntivo).`, player);
      return;
  }
}

/** Costi in più al lancio: {2} di un costo aggiuntivo scelto. */
function addCostMana11(obj: CardObject, ch: CastChoices): number {
  const opts = addCostOptions11(obj);
  if (!opts) return 0;
  return opts[ch.addCost11 ?? -1] === 'mana2' ? 2 : 0;
}

/** Cloud Key: magie del tipo scelto costano {1} in meno. */
function cloudKey11(state: GameState, player: PlayerId, obj: CardObject): number {
  let n = 0;
  for (const k of x11Perms(state, 'cloudKey', player)) {
    const t = k.x11?.cardType as string | undefined;
    if (t && isType(obj, t)) n++;
  }
  return n;
}

/** Fuga data da Underworld Breach: costo di mana della carta + esiliare tre carte. */
export function escapeOf11(state: GameState, obj: CardObject): { cost: string; n: number } | undefined {
  const s = scriptFor(obj.front ?? obj.card);
  if (s.escape) return s.escape;
  const p = state.players[obj.owner];
  if (!p.graveyard.includes(obj) || isLand(obj)) return undefined;
  if (!x11Perms(state, 'breach', obj.owner).length) return undefined;
  return { cost: obj.card.faces?.[0]?.manaCost ?? obj.card.manaCost.split(' // ')[0], n: 3 };
}

/** Ondata 25: "Once during each of your turns, you may cast a <X> spell from your graveyard" (Overflow Submatrix): il permanente che lo permette. */
function gyOnce25(state: GameState, obj: CardObject): Permanent | undefined {
  if (state.active !== obj.owner || isLand(obj)) return undefined;
  return state.battlefield.find((x) => {
    if (x.controller !== obj.owner || x.obj.faceDown) return false;
    const g = statics(x).w9?.gyOnce25;
    return !!g && st11(state)[`go25:${x.obj.id}`] !== state.turn && castSpec16(obj, g.split('|')[0]);
  });
}

/** Si può lanciare dal cimitero (Six: ripercorrere; Gravecrawler; Emry). */
function graveAlt11(state: GameState, obj: CardObject): 'retrace' | 'grave11' | undefined {
  const p = state.players[obj.owner];
  if (!p.graveyard.includes(obj)) return undefined;
  if (state.active === obj.owner && !isLand(obj) && /\b(Creature|Artifact|Enchantment|Planeswalker|Battle)\b/.test(frontTypeLine(obj.card)) && x11Perms(state, 'six', obj.owner).length) return 'retrace';
  const f = X11OF(obj);
  if (f?.jumpstart && p.hand.length > 0) return 'grave11';
  if (obj.x11?.fb21 === state.turn && !isLand(obj)) return 'grave11';
  if (f?.mayhem14 && obj.x11?.discTurn === state.turn) return 'grave11';
  if (f?.beam15 && creaturesOf(state, obj.owner).length > 0) return 'grave11';
  if (f?.mutateGrave15 && mutateHosts15(state, obj.owner).length > 0) return 'grave11';
  if (f?.gyCond23 && !isLand(obj) && (f.gyCond23 === '1' || gate9Open(state, obj.owner, String(f.gyCond23)))) return 'grave11';
  if (gyOnce25(state, obj) || gyCast29(state, obj)) return 'grave11';
  if (f?.castFromGrave && state.battlefield.some((x) => x.controller === obj.owner && hasSubtype(x.obj, String(f.castFromGrave)))) return 'grave11';
  if (((st11(state).graveCast ?? []) as { player: PlayerId; obj: number; turn: number }[]).some((g) => g.obj === obj.id && g.turn === state.turn && g.player === obj.owner)) return 'grave11';
  return undefined;
}

/** Quando un permanente entra (dopo i segnalini, prima delle abilità "quando entra"). */
function enter11(state: GameState, perm: Permanent, human: boolean) {
  const o = perm.obj;
  const ctl = perm.controller;
  if (o.token || o.isToken) {
    (st11(state).tokenTurn ??= {})[ctl] = state.turn;
    batsDrain11(state, ctl);
  }
  enter12(state, perm);
  if (o.x11?.fin25) { (perm.named ??= {}).finality = (perm.named.finality ?? 0) + 1; delete o.x11.fin25; }
  if (o.x11?.tap26) { perm.tapped = true; delete o.x11.tap26; }
  const f = X11OF(o);
  if (!f) return;
  if (f.wish3) (perm.named ??= {}).wish = 3;
  if (f.chooseCardType) {
    const types = ['Artifact', 'Creature', 'Enchantment', 'Instant', 'Sorcery'];
    const hand = state.players[ctl].hand;
    const best = types.map((t, i) => ({ i, n: hand.filter((c) => isType(c, t)).length + state.players[ctl].library.filter((c) => isType(c, t)).length })).sort((a, b) => b.n - a.n)[0].i;
    void human;
    askOpt10(state, ctl, o, { why: 'cardType11', options: ['Artefatto', 'Creatura', 'Incantesimo', 'Istantaneo', 'Stregoneria'], min: 1, max: 1, ai: [best], ids: types.map((_, i) => i) }, 'scegli un tipo di carta.');
  }
}

/** Il Tesoro di Goldspan: due mana di un colore. */
export function goldspanTreasure11(state: GameState, perm: Permanent): boolean {
  return hasSubtype(perm.obj, 'Treasure') && x11Perms(state, 'goldspan', perm.controller).length > 0;
}

/** Academy Manufactor: invece di un Indizio, Cibo o Tesoro, uno di ciascuno. */
export function manufactor11(state: GameState, player: PlayerId): boolean {
  const n = x11Perms(state, 'manufactor', player).length;
  if (!n) return false;
  const k = 3 ** (n - 1);
  for (let i = 0; i < k; i++) {
    createArtifactToken(state, player, 'Clue', true);
    createArtifactToken(state, player, 'Food', true);
    createTreasure(state, player, true);
  }
  return true;
}

/** Dopo aver TAPpato una fonte di mana: Springleaf Drum TAPpa anche una creatura; Forbidden Orchard dà uno Spirito. */
function mana11(state: GameState, player: PlayerId, perm: Permanent, used: Permanent[]) {
  if (perm.obj.token) return;
  const sc = scriptFor(perm.obj.card);
  if (sc.manaAbilities.some((a) => a.tapAlso11)) {
    const c = worstFirst(state.battlefield.filter((x) => x.controller === player && !x.tapped && !used.includes(x) && isCreature(x.obj)))[0];
    if (c) {
      c.tapped = true;
      log(state, `${state.players[player].name} TAPpa ${nm(state, c.obj)} (${perm.obj.card.name}).`, player);
    }
  }
  if (sc.x11?.orchard) {
    const opp = [...opponents(state, player)].sort((a, b) => creaturesOf(state, a.id).length - creaturesOf(state, b.id).length)[0];
    if (opp) {
      makeToken(state, opp.id, 'Spirit', 1, 1, [], []);
      log(state, `${perm.obj.card.name}: ${opp.name} crea uno Spirito 1/1.`, player);
    }
  }
}

/** L'Anello (livello 4): il Portatore infligge danno da combattimento a un giocatore, ogni avversario perde 3. */
function ringHit11(state: GameState, source: CardObject) {
  const x = findPerm(state, source.id);
  if (!x) return;
  const ring = st11(state).ring?.[x.controller];
  if (!ring || ring.n < 4 || ring.bearer !== source.id) return;
  for (const q of opponents(state, x.controller)) loseLife(state, q.id, 3);
  log(state, `L'Anello: ogni avversario di ${state.players[x.controller].name} perde 3 punti vita.`, x.controller);
}

/** Excalibur: costa {X} in meno, X = valore di mana totale dei tuoi permanenti storici. */
function excalibur11(state: GameState, obj: CardObject): number {
  if (!X11OF(obj)?.excalibur) return 0;
  return state.battlefield.filter((x) => x.controller === obj.owner && /\b(Legendary|Artifact|Saga)\b/.test(typeLine(x.obj))).reduce((n, x) => n + cmcOf(x.obj), 0);
}

// ───────────────────────── Ondata 12 ─────────────────────────

const st12 = (state: GameState) => (st11(state).w12 ??= {}) as Bag11;
const ROOMS12 = ['Entrata segreta', 'Forgia', 'Pozzo perduto', 'Trappola!', 'Arena', 'Nascondiglio', 'Archivi', 'Catacombe', 'Trono dei Tre Morti'];
const NEXT12: Record<number, number[]> = { 0: [1, 2], 1: [3, 4], 2: [4, 5], 3: [6], 4: [6, 7], 5: [7], 6: [8], 7: [8], 8: [] };

/** Chi ha l'iniziativa (undefined: nessuno). */
export function initiative12(state: GameState): PlayerId | undefined {
  return st12(state).initiative as PlayerId | undefined;
}

export function takeInitiative12(state: GameState, pid: PlayerId) {
  const src: CardObject = { id: state.nextId++, card: { ...BLANK11, name: "L'Iniziativa" }, owner: pid, isCommander: false };
  st12(state).initiative = pid;
  log(state, `${state.players[pid].name} prende l'iniziativa.`, pid);
  venture12(state, pid, src);
}

/** Avanza nella Sottocittà: la stanza dopo (o la prima). */
export function venture12(state: GameState, pid: PlayerId, src: CardObject) {
  const b = bag(state.players[pid]);
  const cur = b.undercity as number | undefined;
  if (cur === undefined || cur === 8) {
    enterRoom12(state, pid, src, 0);
    return;
  }
  const next = NEXT12[cur];
  if (next.length === 1) {
    enterRoom12(state, pid, src, next[0]);
    return;
  }
  const ai = next.includes(7) && creaturesOf(state, pid).length < 3 ? next.indexOf(7) : next.includes(1) && creaturesOf(state, pid).length ? next.indexOf(1) : next.includes(6) ? next.indexOf(6) : 0;
  askOpt10(state, pid, src, { why: 'room12', options: next.map((r) => ROOMS12[r]), min: 1, max: 1, ai: [ai], ids: next }, 'in quale stanza della Sottocittà entri?');
}

function enterRoom12(state: GameState, pid: PlayerId, src: CardObject, room: number) {
  const p = state.players[pid];
  bag(p).undercity = room;
  log(state, `${p.name} entra in: ${ROOMS12[room]}.`, pid);
  switch (room) {
    case 0: {
      const ls = p.library.filter((o) => isLand(o) && /\bBasic\b/.test(frontTypeLine(o.card)));
      if (ls.length) pickCards11(state, pid, src, 'libToHand', ls, 'quale terra base metti in mano?', 0, 1);
      return;
    }
    case 1: {
      const cs = state.battlefield.filter((x) => isCreature(x.obj));
      if (cs.length) pickPerms11(state, pid, src, 'forge12', [...cs].sort((a, b) => Number(b.controller === pid) - Number(a.controller === pid) || permValue0(b) - permValue0(a)), 'su quale creatura metti due segnalini +1/+1?', 1, 1);
      return;
    }
    case 2:
      resolveEffects(state, pid, src, [{ kind: 'scry', n: 2 }], []);
      return;
    case 3: {
      const opps = opponents(state, pid);
      const weakest = [...opps].sort((a, b) => a.life - b.life)[0];
      if (opps.length) askOpt10(state, pid, src, { why: 'trap12', options: opps.map((o) => o.name), min: 1, max: 1, ai: [opps.indexOf(weakest)], ids: opps.map((o) => o.id) }, 'quale giocatore perde 5 punti vita?');
      return;
    }
    case 4: {
      const cs = state.battlefield.filter((x) => isCreature(x.obj) && x.controller !== pid);
      if (cs.length) pickPerms11(state, pid, src, 'arena12', [...cs].sort((a, b) => permValue0(b) - permValue0(a)), 'quale creatura provochi?', 1, 1);
      return;
    }
    case 5:
      createTreasure(state, pid);
      return;
    case 6:
      drawCards(state, pid, 1);
      return;
    case 7:
      makeToken(state, pid, 'Skeleton', 4, 1, ['B'], ['menace']);
      return;
    case 8: {
      const top = p.library.slice(0, 10);
      const cs = top.filter(isCreature);
      if (cs.length) pickCards11(state, pid, src, 'throne12', bestFirst(cs), 'quale creatura metti sul campo con tre segnalini +1/+1?', 0, 1, [0]);
      else rng(state).shuffle(p.library);
      log(state, `${p.name} completa la Sottocittà.`, pid);
      return;
    }
  }
}

function resolveC12(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined, item: StackItem | undefined): boolean {
  void target; void item;
  const p = state.players[player];
  const srcPerm = () => findPerm(state, source.id);
  switch (e.id) {
    case 'annihilator12': {
      const atk = state.attacks.find((a) => a.attacker === source.id);
      if (!atk) return true;
      const def = atk.defender;
      const mine = state.battlefield.filter((x) => x.controller === def);
      const n = Math.min(e.n ?? 1, mine.length);
      if (n) pickPerms11(state, def, source, 'annihilator12', worstFirst(mine), `Annientatore: scegli ${n} permanenti da sacrificare.`, n, n);
      return true;
    }
    case 'support12': {
      const cs = creaturesOf(state, player).filter((x) => e.s !== 'other' || x.obj.id !== source.id);
      if (cs.length) pickPerms11(state, player, source, 'support12', [...cs].sort((a, b) => permValue0(b) - permValue0(a)), `su quali creature (fino a ${e.n}) metti un segnalino +1/+1?`, 0, Math.min(e.n ?? 1, cs.length));
      return true;
    }
    case 'enlist12': {
      const sp = srcPerm();
      const cs = creaturesOf(state, player).filter((x) => x !== sp && !x.tapped && !state.attacks.some((a) => a.attacker === x.obj.id) && (x.enteredTurn !== state.turn || hasKw(x.obj, 'haste')));
      if (sp && cs.length) pickPerms11(state, player, source, 'enlist12', [...cs].sort((a, b) => power(b) - power(a)), `Arruolare: TAPpi una creatura per aggiungere la sua forza a ${source.card.name}?`, 0, 1, cs.some((c) => power(c) >= 2 && !hasKw(c.obj, 'defender')) ? [] : [0]);
      return true;
    }
    case 'initiative12':
      takeInitiative12(state, player);
      return true;
    case 'kinship12': {
      const top = p.library[0];
      const sp = srcPerm();
      if (!top || !sp || !isCreature(top)) return true;
      const types = (frontTypeLine(sp.obj.card).split(' — ')[1] ?? '').split(' ').filter(Boolean);
      const shares = types.some((t) => hasSubtype(top, t)) || hasKw(top, 'changeling') || hasKw(sp.obj, 'changeling');
      if (!shares) {
        if (p.isHuman) log(state, `Affinità: in cima al grimorio c'è ${top.card.name}, nessun tipo in comune.`, player);
        return true;
      }
      askOpt10(state, player, source, { why: 'kinship12', options: [`Rivela ${top.card.name}`, 'Non rivelare'], min: 1, max: 1, ai: [0], ids: [] }, `${top.card.name} condivide un tipo di creatura: la riveli?`);
      return true;
    }
    case 'tribute12': {
      const opps = opponents(state, player);
      if (!opps.length) return true;
      if (p.isHuman && opps.length > 1) {
        askOpt10(state, player, source, { why: 'tributeOpp12', options: opps.map((o) => o.name), min: 1, max: 1, ai: [0], ids: opps.map((o) => o.id) }, 'quale avversario decide il tributo?');
        return true;
      }
      const ais = opps.filter((o) => !o.isHuman);
      tributeAsk12(state, (ais.length ? ais : opps)[0].id, source, player);
      return true;
    }
    case 'storageAdd12': {
      const sp = srcPerm();
      if (sp?.tapped) {
        (sp.named ??= {}).storage = (sp.named.storage ?? 0) + 1;
        log(state, `${nm(state, sp.obj)}: ${sp.named.storage} segnalini deposito.`, player);
      }
      return true;
    }
    case 'storage12': {
      const sp = srcPerm();
      const n = sp?.named?.storage ?? 0;
      if (!sp || !n) return true;
      if (p.isHuman && n > 1) {
        askOpt10(state, player, source, { why: `storage13:${e.s ?? 'C'}`, options: [...Array(n + 1).keys()].map((k) => `${k}`), min: 1, max: 1, ai: [n], n, ids: [sp.obj.id] }, `quanti segnalini deposito togli (uno per ogni mana ${e.s ?? 'C'})?`);
        return true;
      }
      storageTake13(state, player, sp, n, (e.s ?? 'C') as ManaSymbol);
      return true;
    }
    case 'cipherCast12': {
      const o = state.players.flatMap((q) => q.exile).find((c) => c.id === e.n);
      if (!o) return true;
      askOpt10(state, player, source, { why: 'cipher12', options: [`Lancia una copia di ${o.card.name}`, 'No'], min: 1, max: 1, ai: [0], ids: [o.id] }, `lanci una copia di ${o.card.name} senza pagarne il costo?`);
      return true;
    }
    default:
      void p;
      return resolveC14(state, player, source, e, target) || resolveC15(state, player, source, e, target) || resolveC16(state, player, source, e, target, item) || resolveC17(state, player, source, e, target, item);
  }
}

function resolveOpt12(state: GameState, player: PlayerId, item: StackItem, c: Choice & { kind: 'opt' }, picks: number[], src: CardObject) {
  void item;
  const p = state.players[player];
  const ids = (c.ids ?? []) as number[];
  const pickedIds = picks.map((i) => ids[i]).filter((v) => v !== undefined);
  switch (c.why) {
    case 'annihilator12':
      for (const id of pickedIds) {
        const x = findPerm(state, id);
        if (x) {
          log(state, `${p.name} sacrifica ${nm(state, x.obj)} (annientatore).`, player);
          sacrifice(state, x);
        }
      }
      return;
    case 'support12':
      for (const id of pickedIds) {
        const x = findPerm(state, id);
        if (x) addPlusCounters(state, x, 1);
      }
      return;
    case 'enlist12': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      const sp = findPerm(state, src.id);
      if (x && sp) {
        x.tapped = true;
        addTemp(sp, Math.max(0, power(x)), 0);
        notePerm(state, 'enlist31', sp, { to: x.obj.id, toC: x.obj.card });
        log(state, `${nm(state, x.obj)} si arruola: ${nm(state, sp.obj)} prende +${power(x)}/+0.`, player);
        notePerm(state, 'arruola31', sp, { to: x.obj.id });
      }
      return;
    }
    case 'room12':
      enterRoom12(state, player, src, ids[picks[0] ?? 0] ?? 0);
      return;
    case 'forge12': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (x) addPlusCounters(state, x, 2);
      return;
    }
    case 'trap12': {
      const q = ids[picks[0] ?? 0];
      if (q !== undefined) {
        loseLife(state, q, 5);
        log(state, `${state.players[q].name} perde 5 punti vita (Trappola!).`, player);
      }
      return;
    }
    case 'arena12': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (x) {
        goad(state, x, player);
        log(state, `${nm(state, x.obj)} viene provocata.`, player);
      }
      return;
    }
    case 'throne12': {
      const o = p.library.find((x) => x.id === pickedIds[0]);
      if (o) {
        p.library.splice(p.library.indexOf(o), 1);
        const perm = enterBattlefield(state, o, player);
        addPlusCounters(state, perm, 3);
        perm.ntBonus = { power: 0, toughness: 0, keywords: ['hexproof'], until: player };
      }
      rng(state).shuffle(p.library);
      return;
    }
    case 'dredge12': {
      const o = p.graveyard.find((x) => x.id === ids[picks[0] ?? 0]);
      const n = o ? Number(X11OF(o)?.dredge ?? dredgeTerre31(state, player, o) ?? 0) : 0;
      if (!o || p.library.length < n) {
        NO_DREDGE12 = true;
        try {
          drawCards(state, player, 1);
        } finally {
          NO_DREDGE12 = false;
        }
        return;
      }
      dredge12(state, player, o, n);
      return;
    }
    case 'kinship12': {
      if (picks[0] !== 0) return;
      const top = p.library[0];
      if (top) log(state, `${p.name} rivela ${top.card.name} (affinità).`, player);
      const inner = (item.effects.find((x): x is Effect & { kind: 'c9' } => x.kind === 'c9' && x.id === 'kinship12')?.inner) ?? scriptFor(src.card).triggers.flatMap((t) => t.effects).find((x): x is Effect & { kind: 'c9' } => x.kind === 'c9' && x.id === 'kinship12')?.inner ?? [];
      resolveEffects(state, player, src, inner, []);
      return;
    }
    case 'tributeOpp12': {
      const q = ids[picks[0] ?? 0];
      if (q !== undefined) tributeAsk12(state, q, src, player);
      return;
    }
    case 'tributePay12': {
      const x = findPerm(state, src.id);
      const n = Number(X11OF(src)?.tribute ?? 1);
      if (picks[0] === 0 && x) {
        addPlusCounters(state, x, n);
        log(state, `${p.name} paga il tributo: ${nm(state, x.obj)} prende ${n} segnalini +1/+1.`, player);
        return;
      }
      log(state, `${p.name} non paga il tributo.`, player);
      const inner = scriptFor(src.card).triggers.flatMap((t) => t.effects).find((x): x is Effect & { kind: 'c9' } => x.kind === 'c9' && x.id === 'tribute12')?.inner ?? [];
      const ctl = x?.controller ?? src.owner;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: src, controller: ctl, effects: inner, text: `${src.card.name}: il tributo non è stato pagato.` });
      return;
    }
    case 'pair12': {
      const a = findPerm(state, src.id);
      const b = findPerm(state, pickedIds[0] ?? -1);
      if (a && b) pair12(state, a, b);
      return;
    }
    case 'cipherEncode12': {
      const o = state.players.flatMap((q) => [...q.graveyard, ...q.exile]).find((x) => x.id === src.id);
      const host = findPerm(state, pickedIds[0] ?? -1);
      if (!o || !host) return;
      fromZones(state, o);
      state.players[o.owner].exile.push(o);
      ((bag(host).ciphers ??= []) as number[]).push(o.id);
      log(state, `${o.card.name} viene cifrata su ${nm(state, host.obj)}.`, player);
      return;
    }
    case 'cipher12': {
      const o = state.players.flatMap((q) => q.exile).find((x) => x.id === ids[0]);
      if (picks[0] === 0 && o) castCopy12(state, player, o);
      return;
    }
    default:
      resolveOpt13(state, player, c, picks, src);
  }
}

let NO_DREDGE12 = false;

function dredge12(state: GameState, player: PlayerId, o: CardObject, n: number) {
  const p = state.players[player];
  const milled = millCards(state, p, n);
  p.graveyard.splice(p.graveyard.indexOf(o), 1);
  p.hand.push(o);
  log(state, `${p.name} usa Dragare: macina ${n} carte e riprende ${o.card.name}.`, player);
  if (milled.some(isLand)) gitrog11(state, player);
}

/** Dragare: prima di una pescata. True = la pescata è stata sostituita (o rimandata a una scelta). */
export function dredgeDraw12(state: GameState, player: PlayerId): boolean {
  if (NO_DREDGE12) return false;
  const p = state.players[player];
  const drg31 = (o: CardObject) => (X11OF(o)?.dredge as number | undefined) ?? dredgeTerre31(state, player, o);
  const cards = p.graveyard.filter((o) => drg31(o) !== undefined && p.library.length >= Number(drg31(o)));
  if (!cards.length) return false;
  if (p.isHuman) {
    const src = cards[0];
    askOpt10(state, player, src, { why: 'dredge12', options: ['Pesca normalmente', ...cards.map((o) => `Draga ${o.card.name} (macina ${drg31(o)})`)], min: 1, max: 1, ai: [0], ids: [-1, ...cards.map((o) => o.id)] }, 'peschi o usi Dragare?');
    return true;
  }
  const best = bestFirst(cards)[0];
  if (p.library.length > Number(drg31(best)) + 15) {
    dredge12(state, player, best, Number(drg31(best)));
    return true;
  }
  return false;
}

/** Lancia una copia di una carta senza pagarne il costo (Cifrare). */
export function castCopy12(state: GameState, player: PlayerId, o: CardObject) {
  const copy: CardObject = { id: state.nextId++, card: o.card, owner: player, isCommander: false, isToken: true };
  bag(copy).copy = true;
  castFreeAsAbility(state, player, copy, 'Cifrare');
}

/** Accoppiare: due creature legate finché restano entrambe sotto il tuo controllo. */
function pair12(state: GameState, a: Permanent, b: Permanent) {
  bag(a).pair = b.obj.id;
  bag(b).pair = a.obj.id;
  log(state, `${nm(state, a.obj)} si accoppia con ${nm(state, b.obj)}.`, a.controller);
}

function soulbondEnter12(state: GameState, perm: Permanent) {
  if (!isCreature(perm.obj)) return;
  const ctl = perm.controller;
  const unpaired = (x: Permanent) => isCreature(x.obj) && x.controller === ctl && !x.x11?.pair && x !== perm;
  if (X11OF(perm.obj)?.soulbond) {
    const cs = state.battlefield.filter(unpaired);
    if (cs.length) pickPerms11(state, ctl, perm.obj, 'pair12', [...cs].sort((a, b) => permValue0(b) - permValue0(a)), 'con quale creatura la accoppi? (Nessuna = non accoppiare)', 0, 1, [0]);
    return;
  }
  const sb = state.battlefield.find((x) => unpaired(x) && X11OF(x.obj)?.soulbond);
  if (sb) askOpt10(state, ctl, sb.obj, { why: 'pair12', options: [`Accoppia con ${perm.obj.card.name}`, 'No'], min: 1, max: 1, ai: [0], ids: [perm.obj.id] }, `accoppi ${sb.obj.card.name} con ${perm.obj.card.name}?`);
}

/** Effetti statici dell'ondata 12 (accoppiamenti, Veicoli incantati). */
function statics12(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const x of state.battlefield) {
    const aura = state.battlefield.find((a) => a.attachedTo === x.obj.id && X11OF(a.obj)?.vehicleCreature);
    if (aura && hasSubtype(x.obj, 'Vehicle') && !/\bCreature\b/.test(frontTypeLine(x.obj.card).split(' — ')[0])) {
      bag(x.obj).tl = frontTypeLine(x.obj.card).replace(/^((?:Legendary )?Artifact)/, '$1 Creature');
      bag(x.obj).vehTl = true;
    } else if (x.obj.x11?.vehTl) {
      delete x.obj.x11.tl;
      delete x.obj.x11.vehTl;
    }
  }
  for (const x of state.battlefield) {
    const pid = x.x11?.pair as number | undefined;
    if (pid === undefined) continue;
    const o = findPerm(state, pid);
    if (!o || o.controller !== x.controller || !isCreature(x.obj) || !isCreature(o.obj)) {
      delete x.x11!.pair;
      continue;
    }
    for (const src of [x, o]) {
      const pb = X11OF(src.obj)?.pairBonus;
      if (!pb) continue;
      const b = JSON.parse(String(pb)) as { p: number; t: number; kws: Keyword[]; g?: string[] };
      // Il bonus di src vale per entrambe: lo applichiamo a x (o lo riceverà nel suo giro).
      add(x.obj.id, { power: b.p, toughness: b.t, keywords: b.kws, ...(b.g && { grant19: b.g }) });
    }
  }
}

/** Dopo i bloccanti: Affliggere. */
function blocked12(state: GameState, player: PlayerId, blocks: Block[]) {
  for (const id of new Set(blocks.map((b) => b.attacker))) {
    const a = findPerm(state, id);
    let n = a ? Number(X11OF(a.obj)?.afflict ?? 0) : 0;
    // Ondata 25: Affliggere e "-1/-1 a chi la blocca" dati a un gruppo (Cyberman Patrol, Extraction Integrant).
    if (a) for (const w of state.battlefield) {
      if (w.controller !== a.controller || w.obj.faceDown) continue;
      const f = statics(w).w9;
      if (f?.afflG25) { const [sp, k] = f.afflG25.split('|'); if (castSpec16(a.obj, sp)) n += Number(k); }
      if (f?.blkMin25) { const [sp, p1, t1] = f.blkMin25.split('|'); if (castSpec16(a.obj, sp)) for (const b of blocks.filter((x) => x.attacker === id)) { const bl = findPerm(state, b.blocker); if (bl) { addTemp(bl, -Number(p1), -Number(t1)); log(state, `${nm(state, bl.obj)} prende -${p1}/-${t1} (ha bloccato ${nm(state, a.obj)}).`, a.controller); } } }
    }
    if (a && n) pushStack(state, { id: state.nextId++, kind: 'trigger', source: a.obj, controller: a.controller, effects: [{ kind: 'thatPlayer', what: 'loses', n }], text: `Affliggere ${n}: ${state.players[player].name} perde ${n} punti vita.`, subjectPlayer: player });
  }
}

/** Regole di blocco dell'ondata 12. */
function canBlock12(blocker: Permanent, attacker: Permanent): boolean {
  const bn = scriptFor(blocker.obj.card).x11?.blkNon21 as string | undefined;
  if (bn && !hasSubtype(attacker.obj, bn)) return false;
  const an = scriptFor(attacker.obj.card).x11?.blkNon21 as string | undefined;
  if (an && !hasSubtype(blocker.obj, an)) return false;
  const bp = X11OF(blocker.obj)?.blkPow21;
  if (bp) {
    const [n, c] = String(bp).split('|');
    if (c === 'greater' ? power(attacker) >= Number(n) : power(attacker) <= Number(n)) return false;
  }
  const f = X11OF(attacker.obj);
  if (!f) return true;
  if (f.evadePowerMin !== undefined && power(blocker) >= Number(f.evadePowerMin)) return false;
  if (f.evadeLessPower && power(blocker) < power(attacker)) return false;
  return true;
}

/** "You have hexproof": i giocatori che non si possono bersagliare dagli avversari. */
function playerHexproof12(state: GameState, pid: PlayerId, by: PlayerId): boolean {
  // Ondata 29: "You gain hexproof until your next turn / until end of turn".
  const tmp = (st11(state).phex29 as { p: PlayerId; t: number; eot?: boolean }[] | undefined)?.some((x) => x.p === pid && (x.eot ? x.t === state.turn : !(state.active === pid && state.turn > x.t) && state.turn - x.t < state.players.length + 1));
  return pid !== by && (!!tmp || x11Perms(state, 'playerHexproof', pid).length > 0);
}

/** Quando un permanente entra (ondata 12). */
function enter12(state: GameState, perm: Permanent) {
  const o = perm.obj;
  const f = X11OF(o);
  if (f?.charge) o.charge = (o.charge ?? 0) + Number(f.charge);
  const kicks = o.x11?.kicks as number | undefined;
  if (f?.kickCharge && kicks) o.charge = (o.charge ?? 0) + Number(f.kickCharge) * kicks;
  if (f?.kickPlus && kicks) addPlusCounters(state, perm, Number(f.kickPlus) * kicks);
  if (f?.flashSac && o.x11?.flashCast) (st11(state).sacAtEnd ??= []).push(o.id);
  soulbondEnter12(state, perm);
  enter14(state, perm);
  enter15(state, perm);
}

/** Fasatura: all'inizio del tuo turno i permanenti con fasatura escono di fase. */
function phasing12(state: GameState, player: PlayerId) {
  for (const x of state.battlefield.filter((y) => y.controller === player && !y.obj.token && X11OF(y.obj)?.phasing)) {
    phaseOut(state, x, true);
    log(state, `${nm(state, x.obj)} esce di fase.`, player);
  }
}

/** Danno da combattimento a un giocatore: l'iniziativa passa, Cifrare. */
function combatHit12(state: GameState, source: CardObject, pid: PlayerId) {
  const x = findPerm(state, source.id);
  if (!x) return;
  const s = st12(state);
  if (s.initiative === pid && x.controller !== pid) {
    const hits = (s.hitTurn ??= {});
    if (hits[x.controller] !== `${state.turn}:${state.step}`) {
      hits[x.controller] = `${state.turn}:${state.step}`;
      takeInitiative12(state, x.controller);
    }
  }
  { const st = st11(state); const h = st.cdh26 as { t: number; l: { o: CardObject; p: PlayerId }[] } | undefined; st.cdh26 = { t: state.turn, l: [...(h?.t === state.turn ? h.l : []), { o: x.obj, p: pid }] }; }
  for (const id of (x.x11?.ciphers ?? []) as number[]) pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: [C11('cipherCast12', id)], text: `Cifrare: puoi lanciare una copia della carta cifrata.` });
  combatHit14(state, source, pid);
}

/** Una magia con Cifrare si è risolta: si può cifrare su una tua creatura. */
export function cipherAfter12(state: GameState, player: PlayerId, o: CardObject): boolean {
  if (!X11OF(o)?.cipher || o.isToken || o.x11?.copy) return false;
  const cs = creaturesOf(state, player);
  if (!cs.length) return false;
  pickPerms11(state, player, o, 'cipherEncode12', [...cs].sort((a, b) => Number(hasKw(b.obj, 'flying') || statics(b).unblockable) - Number(hasKw(a.obj, 'flying') || statics(a).unblockable) || power(b) - power(a)), `cifri ${o.card.name} su una tua creatura?`, 0, 1, [0]);
  return true;
}

/** Tributo: l'avversario sceglie se mettere i segnalini (l'IA li mette se la creatura resta piccola). */
function tributeAsk12(state: GameState, opp: PlayerId, src: CardObject, ctl: PlayerId) {
  void ctl;
  const x = findPerm(state, src.id);
  const n = Number(X11OF(src)?.tribute ?? 1);
  const pay = !!x && power(x) + n <= 4;
  askOpt10(state, opp, src, { why: 'tributePay12', options: [`Paga il tributo (${n} segnalini +1/+1 su ${src.card.name})`, 'Non pagare'], min: 1, max: 1, ai: [pay ? 0 : 1], ids: [] }, `paghi il tributo ${n}?`);
}

// ===================== Ondata 13: le scelte del giocatore non le fa più il motore =====================

/** Le scelte di costo del lancio o dell'attivazione in corso (carte da scartare, da esiliare, cosa sacrificare). */
let COST13: { discard: number[]; delve?: number[]; sacrifice?: number } | undefined;

/** Una carta da scartare per un costo: quella scelta dal giocatore, altrimenti (IA) la meno utile. */
function costDiscard13(state: GameState, player: PlayerId, pred: (o: CardObject) => boolean = () => true): CardObject | undefined {
  const p = state.players[player];
  const q = COST13?.discard ?? [];
  while (q.length) {
    const id = q.shift()!;
    const o = p.hand.find((x) => x.id === id && pred(x));
    if (o) return o;
  }
  const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
  return [...p.hand].filter(pred).sort((a, b) => discardValue(a, lands) - discardValue(b, lands))[0];
}

/** Le carte da scartare che il lancio richiede ('land' = deve essere una terra), da far scegliere al giocatore. */
export function castDiscardNeed13(state: GameState, player: PlayerId, obj: CardObject, ch: CastChoices = {}): ('any' | 'land')[] {
  const s0 = scriptFor(obj.card);
  const alt = altCast(state, obj);
  const out: ('any' | 'land')[] = [];
  if (alt === 'grave11' && X11OF(obj)?.jumpstart) out.push('any');
  if (alt === 'retrace') out.push('land');
  for (let i = 0; i < (s0.discardCost ?? 0); i++) out.push('any');
  if (s0.xDisc23 === 1) for (let i = 0; i < (ch.x ?? 0); i++) out.push('any');
  const ac = addCostOptions11(obj);
  if (ac && ac[ch.addCost11 ?? addCostDefault11(state, player, obj)] === 'discard') out.push('any');
  return out;
}

/** Il costo aggiuntivo scelto è "sacrifica un artefatto"? */
/** Ondata 23: il costo aggiuntivo scelto è "sacrifica una creatura"? */
export function addCostSacCreature23(obj: CardObject, ch: CastChoices = {}): boolean {
  const ac = addCostOptions11(obj);
  return !!ac && ch.addCost11 !== undefined && ac[ch.addCost11] === 'sacCreature';
}
export function addCostSacArtifact13(obj: CardObject, ch: CastChoices = {}): boolean {
  const ac = addCostOptions11(obj);
  return !!ac && ch.addCost11 !== undefined && ac[ch.addCost11] === 'sacArtifact';
}

/** Quante carte del cimitero esilia Scavare per questo lancio. */
export function delveNeed13(state: GameState, obj: CardObject, ch: CastChoices = {}): number {
  if (!scriptFor(obj.card).delve) return 0;
  return delveAmount(state, obj, costOf(state, obj, { x: ch.x, kicked: ch.kicked }, true).generic);
}

/**
 * Un effetto ha chiesto una scelta al giocatore: gli effetti che restano si mettono in pila sotto la scelta,
 * così si risolvono dopo la risposta (prima profetizzi, poi peschi).
 */
function deferRest13(state: GameState, player: PlayerId, source: CardObject, rest: Effect[], targets: TargetRef[], last: TargetRef | undefined, item: StackItem | undefined, mark: number): boolean {
  if (!rest.length) return false;
  const i0 = state.stack.findIndex((x) => x.id >= mark);
  if (i0 < 0 || !state.stack.slice(i0).some((x) => x.choice)) return false;
  state.stack.splice(i0, 0, {
    id: state.nextId++,
    kind: 'ability',
    source,
    controller: player,
    effects: rest,
    targets,
    text: `${source.card.name}: il resto dell'effetto`,
    ...(last && { contLast: last }),
    ...(item?.subjectPlayer !== undefined && { subjectPlayer: item.subjectPlayer }),
    ...(item?.subject !== undefined && { subject: item.subject }),
    ...(item?.amount !== undefined && { amount: item.amount }),
  });
  return true;
}

/** Profetizzare / Sorvegliare: il giocatore sceglie cosa tiene in cima e in che ordine. */
function scryAsk13(state: GameState, player: PlayerId, source: CardObject, n: number, surveil: boolean) {
  const top = state.players[player].library.slice(0, n);
  if (!top.length) return;
  askOpt10(
    state,
    player,
    source,
    { why: surveil ? 'surveil13' : 'scry13', options: top.map((o) => o.card.name), min: 0, max: top.length, ai: top.map((_, i) => i), ids: top.map((o) => o.id) },
    `${surveil ? 'sorveglia' : 'profetizza'} ${top.length}: scegli le carte da tenere in cima, nell'ordine (la prima scelta sarà in cima); le altre vanno ${surveil ? 'nel cimitero' : 'in fondo al grimorio'}.`,
  );
}

/** Fact or Fiction lanciato dall'IA: se tu sei l'avversario che separa, le pile le fai tu. */
function fofHuman13(state: GameState, caster: PlayerId, source: CardObject): boolean {
  const p = state.players[caster];
  if (p.isHuman) return false;
  const sep = opponents(state, caster).find((q) => q.isHuman);
  const top = p.library.slice(0, 5);
  if (!sep || !top.length) return false;
  log(state, `${p.name} rivela ${top.map((o) => o.card.name).join(', ')}: ${sep.name} le separa in due pile.`, caster);
  askOpt10(state, sep.id, source, { why: 'fofSplit13', options: top.map((o) => o.card.name), min: 0, max: top.length, ai: [0], ids: top.map((o) => o.id), n: caster }, `${p.name} ha lanciato ${source.card.name}: scegli le carte della prima pila (le altre formano la seconda). ${p.name} ne prende una in mano, l'altra va nel cimitero.`);
  return true;
}

function label13(state: GameState, t: TargetRef): string {
  if (t.kind === 'player') return state.players[t.id].name;
  if (t.kind === 'perm') {
    const x = findPerm(state, t.id);
    return x ? `${x.obj.card.name} (${state.players[x.controller].name})` : '?';
  }
  const it = state.stack.find((s) => s.id === t.id);
  return it ? `${it.source.card.name} in pila` : 'oggetto in pila';
}

/** "Puoi scegliere nuovi bersagli": per ogni bersaglio, il giocatore lo tiene o ne sceglie un altro. */
export function newTargets13(state: GameState, player: PlayerId, source: CardObject, it: StackItem, retarget = false) {
  const eff = it.effects.filter(effectNeedsTarget);
  if (!it.targets?.length || eff.length !== it.targets.length || !state.players[player].isHuman) return;
  st12(state).nt13 = { item: it.id, i: 0, retarget };
  newTargetNext13(state, player, source);
}
function newTargetNext13(state: GameState, player: PlayerId, source: CardObject) {
  const s = st12(state).nt13 as { item: number; i: number; opts?: TargetRef[] } | undefined;
  while (s) {
    const it = state.stack.find((x) => x.id === s.item);
    const eff = it?.effects.filter(effectNeedsTarget) ?? [];
    if (!it?.targets || s.i >= eff.length) break;
    const i = s.i++;
    const cur = it.targets[i];
    const opts = legalTargets(state, it.controller, eff[i], it.source).filter((t) => !sameTarget(t, cur) && !(t.kind === 'stack' && t.id === it.id));
    if (!opts.length) continue;
    s.opts = opts;
    askOpt10(state, player, source, { why: 'newTarget13', options: [`Tieni ${label13(state, cur)}`, ...opts.map((t) => label13(state, t))], min: 1, max: 1, ai: [0], n: i }, `${it.source.card.name}: bersaglio ${eff.length > 1 ? `${i + 1} di ${eff.length} ` : ''}(ora ${label13(state, cur)}). Lo cambi?`);
    return;
  }
  st12(state).nt13 = undefined;
}

function storageTake13(state: GameState, player: PlayerId, sp: Permanent, k: number, color: ManaSymbol) {
  const p = state.players[player];
  const n = Math.min(k, sp.named?.storage ?? 0);
  (sp.named ??= {}).storage = (sp.named.storage ?? 0) - n;
  for (let i = 0; i < n; i++) p.manaPool.push(color);
  log(state, `${p.name} toglie ${n} segnalini deposito da ${nm(state, sp.obj)} e aggiunge ${n} mana.`, player);
}

/** Torment of Hailfire: se scegli di sacrificare o scartare, scegli tu cosa. */
function tormentHuman13(state: GameState, who: PlayerId, src: CardObject, what: string): boolean {
  const q = state.players[who];
  if (what.startsWith('Sacrifica')) {
    const perms = state.battlefield.filter((x) => x.controller === who && !isLand(x.obj));
    if (perms.length < 2) return false;
    pickPerms11(state, who, src, 'tormentSac13', worstFirst(perms), 'quale permanente non terra sacrifichi?', 1, 1);
    return true;
  }
  if (what.startsWith('Scarta')) {
    if (q.hand.length < 2) return false;
    pickCards11(state, who, src, 'tormentDisc13', [...q.hand], 'quale carta scarti?', 1, 1);
    return true;
  }
  return false;
}

function resolveOpt13(state: GameState, player: PlayerId, c: Choice & { kind: 'opt' }, picks: number[], src: CardObject) {
  const p = state.players[player];
  const ids = (c.ids ?? []) as number[];
  const pickedIds = [...new Set(picks.map((i) => ids[i]).filter((v) => v !== undefined))];
  if (c.why.startsWith('storage13:')) {
    const sp = findPerm(state, ids[0] ?? -1);
    if (sp) storageTake13(state, player, sp, picks[0] ?? 0, c.why.slice(10) as ManaSymbol);
    return;
  }
  switch (c.why) {
    case 'dmgOrd21': {
      const sp = findPerm(state, src.id);
      if (sp) bag(sp).dmgOrd21 = [...pickedIds, ...ids.filter((id) => !pickedIds.includes(id))].join(',');
      return;
    }
    case 'scry13':
    case 'surveil13': {
      const top = ids.map((id) => p.library.find((o) => o.id === id)).filter((o): o is CardObject => !!o);
      const keep = pickedIds.map((id) => top.find((o) => o.id === id)).filter((o): o is CardObject => !!o);
      const rest = top.filter((o) => !keep.includes(o));
      for (const o of top) p.library.splice(p.library.indexOf(o), 1);
      p.library.unshift(...keep);
      if (c.why === 'surveil13') { markS31(state, rest); p.graveyard.push(...rest); }
      else p.library.push(...rest);
      if (c.why === 'scry13' && rest.length) note(state, { e: 'scryBot31', p: player, n: rest.length });
      log(state, `${p.name} ${c.why === 'surveil13' ? 'sorveglia' : 'profetizza'}: ${keep.length} in cima, ${rest.length} ${c.why === 'surveil13' ? 'nel cimitero' : 'in fondo'}.`, player);
      return;
    }
    case 'fofSplit13': {
      const caster = c.n ?? 0;
      const q = state.players[caster];
      const top = ids.map((id) => q.library.find((o) => o.id === id)).filter((o): o is CardObject => !!o);
      for (const o of top) q.library.splice(q.library.indexOf(o), 1);
      const piles = [top.filter((o) => pickedIds.includes(o.id)), top.filter((o) => !pickedIds.includes(o.id))];
      FOF10.set(src.id, piles);
      const val = (pl: CardObject[]) => pl.reduce((a, o) => a + 2 + (isLand(o) ? 0 : cmcOf(o)), 0);
      log(state, `Pile: [${piles[0].map((o) => o.card.name).join(', ')}] e [${piles[1].map((o) => o.card.name).join(', ')}].`, player);
      askOpt10(state, caster, src, { why: 'factOrFiction', options: piles.map((pl) => pl.map((o) => o.card.name).join(', ') || '(vuota)'), min: 1, max: 1, ai: [val(piles[0]) >= val(piles[1]) ? 0 : 1] }, "quale pila metti in mano? (L'altra va nel cimitero.)");
      return;
    }
    case 'newTarget13': {
      const s = st12(state).nt13 as { item: number; i: number; opts?: TargetRef[] } | undefined;
      const it = s && state.stack.find((x) => x.id === s.item);
      const k = picks[0] ?? 0;
      const t = k > 0 ? s?.opts?.[k - 1] : undefined;
      if (it?.targets && t && c.n !== undefined) {
        it.targets[c.n] = t;
        log(state, `${it.source.card.name} ora bersaglia ${label13(state, t)}.`, player);
      }
      newTargetNext13(state, player, src);
      return;
    }
    case 'temptLand13': {
      const o = p.library.find((x) => x.id === pickedIds[0]);
      if (o) {
        fromZones(state, o);
        enterBattlefield(state, o, player);
        st11(state).temptQ.accepted++;
      }
      rng(state).shuffle(p.library);
      temptNext11(state, c.n ?? 0, src);
      return;
    }
    case 'tormentSac13': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (x) {
        log(state, `${p.name} sacrifica ${nm(state, x.obj)}.`, player);
        sacrifice(state, x);
      }
      torment11(state, src);
      return;
    }
    case 'tormentDisc13': {
      const o = p.hand.find((x) => x.id === pickedIds[0]);
      if (o) {
        log(state, `${p.name} scarta ${o.card.name}.`, player);
        discardObj(state, player, o);
      }
      torment11(state, src);
      return;
    }
    case 'exileMine13': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (x) removePermanent(state, x, 'exile');
      return;
    }
    default:
      resolveOpt14(state, player, c, picks, src);
  }
}

// ===================== Ondata 14: meccaniche frequenti del pool =====================

const st14 = (state: GameState) => (st11(state).w14 ??= {}) as Bag11;
const F14 = (o: CardObject) => X11OF(o);

/** Nessuno può guadagnare punti vita (Erebos, Balefang…). */
/** Ondata 21: "Your opponents can't gain life". */
export function oppNoGain21(state: GameState, player: PlayerId): boolean {
  return state.battlefield.some((x) => x.controller !== player && !x.obj.faceDown && !!scriptFor(x.obj.card).oppNoGain21);
}

export function noGain14(state: GameState): boolean {
  return x11Perms(state, 'noGain14').length > 0;
}

/** Imboscata: solo durante la dichiarazione degli attaccanti, se ti hanno attaccato. */
function ambushOk14(state: GameState, player: PlayerId, o: CardObject): boolean {
  if (!F14(o)?.ambush14) return true;
  return state.step === 'attack' && state.combatWindow?.stage === 'attackers' && state.attacks.some((a) => a.defender === player);
}

/** Lampo pagando di più, finestra del Miracolo. */
function flash14(state: GameState, o: CardObject): boolean {
  if (F14(o)?.flashFor14) return true;
  return miracleOpen14(state, o);
}
function miracleOpen14(state: GameState, o: CardObject): boolean {
  const id = o.x11?.miracle14 as number | undefined;
  if (id === undefined || !F14(o)?.miracle14 || !state.players[o.owner].hand.includes(o)) return false;
  return state.stack.at(-1)?.id === id;
}

/** Costo che sostituisce quello stampato (Caos dal cimitero, Miracolo). */
function baseCost14(state: GameState, obj: CardObject): string | undefined {
  const f = F14(obj);
  if (!f) return undefined;
  if (f.mayhem14 && obj.x11?.discTurn === state.turn && state.players[obj.owner].graveyard.includes(obj)) return String(f.mayhem14);
  if (f.beam15 && state.players[obj.owner].graveyard.includes(obj)) return String(f.beam15);
  if (f.mutateGrave15 && f.mutate15 && state.players[obj.owner].graveyard.includes(obj)) return String(f.mutate15);
  if (f.sneak14 && obj.x11?.sneak14 && (state.players[obj.owner].hand.includes(obj) || gySneak31(state, obj.owner).includes(obj))) return String(f.sneak14);
  if (f.miracle14 && miracleOpen14(state, obj)) return String(f.miracle14);
  return undefined;
}

/** Aggiunte e sconti dell'ondata 14 al costo: lampo a pagamento, gruppo. */
function costAdjust14(state: GameState, obj: CardObject, cost: ManaCost) {
  const f = F14(obj);
  if (!f) return;
  if (f.flashFor14 && !isSorcerySpeed(state, obj.owner) && !miracleOpen14(state, obj)) {
    const k = parseCost(String(f.flashFor14));
    cost.generic += k.generic;
    cost.pips.push(...k.pips);
  }
  if (f.party14) cost.generic = Math.max(0, cost.generic - partySize14(state, obj.owner));
}

/** Il gruppo: fino a un Chierico, un Ladro, un Guerriero e un Mago, creature diverse. */
export function partySize14(state: GameState, player: PlayerId): number {
  const roles = ['Cleric', 'Rogue', 'Warrior', 'Wizard'];
  const cs = creaturesOf(state, player).map((c) => roles.map((r) => hasSubtype(c.obj, r) || hasKw(c.obj, 'changeling')));
  let best = 0;
  const go = (ri: number, used: Set<number>, n: number) => {
    if (ri === roles.length) {
      best = Math.max(best, n);
      return;
    }
    go(ri + 1, used, n);
    for (let i = 0; i < cs.length; i++) {
      if (used.has(i) || !cs[i][ri]) continue;
      used.add(i);
      go(ri + 1, used, n + 1);
      used.delete(i);
      if (best === 4) return;
    }
  };
  go(0, new Set(), 0);
  return best;
}

/** Condizioni dei costi alternativi dell'ondata 14 (undefined: non è una di queste). */
function altCond14(state: GameState, player: PlayerId, obj: CardObject, cond: string | undefined): boolean | undefined {
  const hits = ((st14(state).hits ?? {}) as Record<number, { turn: number; types: string[]; cmdr: boolean }>)[player];
  const hit = hits?.turn === state.turn ? hits : undefined;
  switch (cond) {
    case 'freerun':
      return !!hit && (hit.cmdr || hit.types.includes('Assassin'));
    case 'prowl': {
      const mine = (frontTypeLine(obj.card).split(' — ')[1] ?? '').split(' ').filter(Boolean);
      return !!hit && (hasKw(obj, 'changeling') || mine.some((t) => hit.types.includes(t)));
    }
    case 'proto':
    case 'awaken':
    case 'impend22':
      return true;
  }
  return undefined;
}

/** Danno da combattimento a un giocatore: Ingerire, chi ha colpito (Corsa libera, Aggirarsi). */
function combatHit14(state: GameState, source: CardObject, pid: PlayerId) {
  const x = findPerm(state, source.id);
  if (!x) return;
  const hits = (st14(state).hits ??= {}) as Record<number, { turn: number; types: string[]; cmdr: boolean }>;
  const h = hits[x.controller]?.turn === state.turn ? hits[x.controller] : (hits[x.controller] = { turn: state.turn, types: [], cmdr: false });
  for (const t of (typeLine(x.obj).split(' — ')[1] ?? '').split(' ').filter(Boolean)) if (!h.types.includes(t)) h.types.push(t);
  if (hasKw(x.obj, 'changeling')) h.types.push('Assassin', 'Rogue', 'Ninja');
  if (x.obj.isCommander) h.cmdr = true;
  if (F14(x.obj)?.ingest14) {
    const q = state.players[pid];
    const top = q.library.shift();
    if (top) {
      q.exile.push(top);
      log(state, `Ingerire: ${q.name} esilia ${top.card.name} dalla cima del grimorio.`, x.controller);
    }
  }
}

/** Obblighi di blocco: "deve essere bloccata se possibile" e "tutte le creature che possono bloccarla lo fanno". */
function blockReqs14(state: GameState, player: PlayerId, blocks: Block[]): Block[] {
  const incoming = state.attacks.filter((a) => a.defender === player).map((a) => findPerm(state, a.attacker)).filter((x): x is Permanent => !!x);
  const mine = creaturesOf(state, player).filter((c) => !c.tapped);
  let out = [...blocks];
  // Ondata 19: "Target creature blocks (~) this turn if able".
  for (const c of mine) {
    const r = c.x11?.mb19 ? (JSON.parse(String(c.x11.mb19)) as { t: number; a?: number }) : statics(c).mustBlock21 ? { t: state.turn } : undefined;
    if (!r || r.t !== state.turn) continue;
    const opts = incoming.filter((a) => (r.a === undefined || a.obj.id === r.a) && canBlock(c, a, state));
    if (!opts.length || out.some((b) => b.blocker === c.obj.id && opts.some((a) => a.obj.id === b.attacker))) continue;
    if (state.players[player].isHuman && r.a === undefined) throw new IllegalAction(`${nm(state, c.obj)} deve bloccare in questo turno, se possibile.`);
    out = out.filter((b) => b.blocker !== c.obj.id);
    out.push({ blocker: c.obj.id, attacker: opts[0].obj.id });
    log(state, `${nm(state, c.obj)} deve bloccare ${nm(state, opts[0].obj)}.`, player);
  }
  for (const c of mine.filter((y) => y.x11?.tutti31 === state.turn)) for (const a of incoming) if (canBlock(c, a, state) && !out.some((b) => b.blocker === c.obj.id && b.attacker === a.obj.id)) out.push({ blocker: c.obj.id, attacker: a.obj.id });
  for (const a of incoming.filter((x) => F14(x.obj)?.lure14 || x.x11?.lure19 === state.turn)) {
    for (const c of mine) {
      if (out.some((b) => b.blocker === c.obj.id && b.attacker === a.obj.id) || !canBlock(c, a, state) || !lureFor30(state, a, c)) continue;
      const prev = out.find((b) => b.blocker === c.obj.id);
      // Un'altra creatura che "deve essere bloccata" ha la stessa priorità: si lascia com'è.
      const prevAtk = prev ? findPerm(state, prev.attacker) : undefined;
      if (prevAtk && (F14(prevAtk.obj)?.lure14 || prevAtk.x11?.lure19 === state.turn)) continue;
      out = out.filter((b) => b.blocker !== c.obj.id);
      out.push({ blocker: c.obj.id, attacker: a.obj.id });
      log(state, `${nm(state, c.obj)} deve bloccare ${nm(state, a.obj)}.`, player);
    }
  }
  for (const a of incoming.filter((x) => F14(x.obj)?.mustBeBlocked14 || x.x11?.mbb19 === state.turn)) {
    if (out.some((b) => b.attacker === a.obj.id)) continue;
    const free = mine.filter((c) => !out.some((b) => b.blocker === c.obj.id) && canBlock(c, a, state));
    const any = mine.filter((c) => canBlock(c, a, state));
    if (!any.length) continue;
    if (state.players[player].isHuman) {
      if (free.length) throw new IllegalAction(`${nm(state, a.obj)} deve essere bloccata da almeno una creatura, se possibile.`);
      continue;
    }
    const pick = [...(free.length ? free : any)].sort((p, q) => permValue0(p) - permValue0(q))[0];
    out = out.filter((b) => b.blocker !== pick.obj.id);
    out.push({ blocker: pick.obj.id, attacker: a.obj.id });
  }
  return out;
}

/** Furia: +N/+N per ogni bloccante oltre il primo. */
function blocked14(state: GameState, blocks: Block[]) {
  for (const id of new Set(blocks.map((b) => b.attacker))) {
    const a = findPerm(state, id);
    const n = a ? Number(F14(a.obj)?.rampage14 ?? 0) : 0;
    const k = blocks.filter((b) => b.attacker === id).length - 1;
    if (a && n && k > 0) {
      addTemp(a, n * k, n * k);
      log(state, `Furia ${n}: ${nm(state, a.obj)} prende +${n * k}/+${n * k}.`, a.controller);
    }
  }
}

/** Statiche: le creature con segnalini +1/+1 hanno travolgere. */
function statics14(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const w of x11Perms(state, 'ctrTrample14')) {
    for (const c of creaturesOf(state, w.controller)) if ((c.counters ?? 0) > 0) add(c.obj.id, { power: 0, toughness: 0, keywords: ['trample'] });
  }
}

/** Quando lascia il campo: esiliata invece di morire; il Prototipo e il Risveglio tornano normali. */
function leave14(state: GameState, perm: Permanent, to: 'graveyard' | 'exile' | 'hand'): 'graveyard' | 'exile' | 'hand' {
  const o = perm.obj;
  if (o.x11?.impend22) delete o.x11.tl;
  if (o.x11) for (const k of ['proto14', 'awaken14', 'miracle14', 'giftTo', 'giftGiven', 'impend22']) delete o.x11[k];
  if (to === 'graveyard' && isCreature(o)) haunt14(state, perm);
  if (to === 'graveyard' && perm.x11?.exileDies14 === state.turn) {
    log(state, `${nm(state, o)} viene esiliata invece di morire.`, perm.controller);
    return 'exile';
  }
  return to;
}

/** Lanciata: Prototipo, Risveglio, Cospirare, Incremento. */
function cast14(state: GameState, player: PlayerId, obj: CardObject, ch: CastChoices, plan: PaymentPlan) {
  const f = F14(obj);
  if (f?.proto14 && ch.alt10) bag(obj).proto14 = true;
  if (f?.awaken14 && ch.alt10) bag(obj).awaken14 = true;
  if (f?.impend22 && ch.alt10) bag(obj).impend22 = true;
  const spent = plan.tap.length + plan.pool.length;
  for (const w of x11Perms(state, 'increment14', player)) {
    if (w.obj === obj || !isCreature(w.obj)) continue;
    if (spent > power(w) || spent > toughness(w)) {
      addPlusCounters(state, w, 1);
      log(state, `Incremento: ${nm(state, w.obj)} prende un segnalino +1/+1.`, player);
    }
  }
  if (f?.gift14) {
    const opps = opponents(state, player);
    if (opps.length) askOpt10(state, player, obj, { why: 'gift14', options: ['Non promettere', ...opps.map((o) => `Prometti a ${o.name}`)], min: 1, max: 1, ai: [1], ids: [-1, ...opps.map((o) => o.id)] }, `Dono (${f.gift14}): prometti un dono a un avversario?`);
  }
  if (f?.conspire14) {
    const col = colorsOf(obj);
    const cs = creaturesOf(state, player).filter((c) => !c.tapped && colorsOf(c.obj).some((k) => col.includes(k)));
    if (cs.length >= 2) pickPerms11(state, player, obj, 'conspire14', worstFirst(cs), 'cospirare: TAPpi due creature che condividono un colore con la magia per copiarla? (Scegline due, o nessuna)', 0, 2, [0, 1]);
  }
}

/** Entra nel campo: Squadra, Prototipo, Amplificare, Leggere avanti. */
function enter14(state: GameState, perm: Permanent) {
  const o = perm.obj;
  const f = F14(o);
  if (!f) return;
  const ctl = perm.controller;
  const kicks = o.x11?.kicks as number | undefined;
  if (f.squad14 && kicks) {
    for (let i = 0; i < kicks; i++) tokenCopy(state, ctl, o);
    log(state, `Squadra: ${state.players[ctl].name} crea ${kicks} ${kicks === 1 ? 'copia' : 'copie'} di ${o.card.name}.`, ctl);
  }
  if (f.impend22 && o.x11?.impend22) {
    (perm.named ??= {}).time = (perm.named.time ?? 0) + Number(f.impend22);
    o.x11.tl = frontTypeLine(o.card).replace(/\bCreature /, '').replace(/ — .*$/, '');
    log(state, `${o.card.name} entra con ${f.impend22} segnalini tempo: non è una creatura finché ne ha.`, ctl);
  }
  if (f.proto14 && o.x11?.proto14) {
    const [p, t] = String(f.proto14).split('/').map(Number);
    perm.dyn = { power: p, toughness: t };
    const alt = scriptFor(o.card).alt10;
    if (alt && !o.orig10) {
      o.orig10 = o.card;
      const cols = [...new Set((alt.mana.match(/[WUBRG]/g) ?? []) as Color[])];
      o.card = { ...o.card, manaCost: alt.mana, cmc: parseCost(alt.mana).generic + parseCost(alt.mana).pips.length, colors: cols };
    }
  }
  if (f.amplify14 && !o.isToken) {
    const types = (frontTypeLine(o.card).split(' — ')[1] ?? '').split(' ').filter(Boolean);
    const cands = state.players[ctl].hand.filter((c) => isCreature(c) && (hasKw(c, 'changeling') || types.some((t) => hasSubtype(c, t))));
    if (cands.length) pickCards11(state, ctl, o, 'amplify14', cands, `Amplificare ${f.amplify14}: quali creature con un tipo in comune riveli dalla mano?`, 0, cands.length, cands.map((_, i) => i), perm.obj.id);
  }
  if (o.x11?.giftTo !== undefined && !o.x11.giftGiven) giveGift14(state, ctl, o);
  const sn = o.x11?.sneak14 as Attack | undefined;
  if (sn) {
    delete o.x11!.sneak14;
    if (state.step === 'block' && !state.attacks.some((a) => a.attacker === o.id)) {
      perm.tapped = true;
      state.attacks.push({ ...sn, attacker: o.id });
      log(state, `${o.card.name} entra TAPpata e attaccante (Sneak).`, ctl);
    }
  }
  if ((f.readAhead14 || entKw30(state, perm, 'read ahead')) && !o.isToken) {
    const n = scriptFor(o.card).sagaFinal ?? 3;
    bag(perm).readAhead14 = true;
    askOpt10(state, ctl, o, { why: 'readAhead14', options: [...Array(n).keys()].map((k) => `Capitolo ${k + 1}`), min: 1, max: 1, ai: [0], ids: [o.id] }, 'leggere avanti: da quale capitolo parti?');
  }
}

/** Dopo la risoluzione di una magia con Risveglio pagato. */
function awakenAfter14(state: GameState, player: PlayerId, obj: CardObject) {
  if (!obj.x11?.awaken14) return;
  delete obj.x11.awaken14;
  const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj));
  if (!lands.length) return;
  pickPerms11(state, player, obj, 'awaken14', [...lands].sort((a, b) => Number(a.tapped) - Number(b.tapped)), `Risveglio: quale tua terra diventa una creatura 0/0 con rapidità e ${F14(obj)?.awaken14} segnalini +1/+1?`, 1, 1, [0], Number(F14(obj)?.awaken14 ?? 1));
}

/** Pesca: la prima carta del turno con Miracolo si può lanciare per il suo costo. */
export function drew14(state: GameState, player: PlayerId, c: CardObject, first: boolean) {
  if (!first || !F14(c)?.miracle14) return;
  const id = state.nextId++;
  bag(c).miracle14 = id;
  pushStack(state, { id, kind: 'trigger', source: c, controller: player, effects: [], text: `Miracolo: puoi lanciare ${c.card.name} per ${F14(c)!.miracle14} adesso.` });
}

/** Carte scartate: Caos le rende lanciabili dal cimitero in questo turno. */
export function discarded14(state: GameState, o: CardObject) {
  bag(o).discTurn = state.turn;
}

/** STAP: le creature "congelate" e le terre usate così restano TAPpate una volta. */
function skipUntap14(perm: Permanent): boolean {
  if (perm.tapped && perm.x11?.noUntap14) {
    delete perm.x11.noUntap14;
    return true;
  }
  return false;
}

function resolveC14(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined): boolean {
  const p = state.players[player];
  const tp = () => (target?.kind === 'perm' ? findPerm(state, target.id) : undefined);
  switch (e.id) {
    case 'cantBlock14': {
      const x = tp();
      if (x) {
        bag(x).noBlockTurn = state.turn;
        log(state, `${nm(state, x.obj)} non può bloccare in questo turno.`, player);
      }
      return true;
    }
    case 'haunt14': {
      const owner = state.players[source.owner];
      const x = tp();
      if (!owner.graveyard.includes(source)) return true;
      owner.graveyard.splice(owner.graveyard.indexOf(source), 1);
      owner.exile.push(source);
      if (x) {
        ((bag(x).hauntedBy ??= []) as number[]).push(source.id);
        log(state, `${source.card.name} viene esiliata e infesta ${nm(state, x.obj)}.`, player);
      }
      return true;
    }
    case 'ifGift14':
    case 'ifNoGift14': {
      const promised = source.x11?.giftTo !== undefined;
      if (promised === (e.id === 'ifGift14')) resolveEffects(state, player, source, e.inner ?? [], []);
      return true;
    }
    default:
      void p;
      return false;
  }
}

/** Incubare N: una pedina Incubatrice con N segnalini +1/+1 e "{2}: trasforma". */

function resolveOpt14(state: GameState, player: PlayerId, c: Choice & { kind: 'opt' }, picks: number[], src: CardObject) {
  const p = state.players[player];
  const ids = (c.ids ?? []) as number[];
  const pickedIds = [...new Set(picks.map((i) => ids[i]).filter((v) => v !== undefined))];
  switch (c.why) {
    case 'conspire14': {
      const cs = pickedIds.map((id) => findPerm(state, id)).filter((x): x is Permanent => !!x && !x.tapped);
      const it = state.stack.find((s) => s.kind === 'spell' && s.source === src);
      if (cs.length !== 2 || !it) return;
      for (const x of cs) x.tapped = true;
      log(state, `${p.name} cospira: TAPpa ${cs.map((x) => nm(state, x.obj)).join(' e ')}.`, player);
      copyStackItem(state, player, it);
      return;
    }
    case 'gift14': {
      const who = ids[picks[0] ?? 0];
      if (who !== undefined && who >= 0) {
        bag(src).giftTo = who;
        log(state, `${p.name} promette un dono a ${state.players[who].name}.`, player);
      }
      return;
    }
    case 'amplify14': {
      const x = findPerm(state, c.n ?? -1);
      const k = Number(F14(src)?.amplify14 ?? 1) * pickedIds.length;
      if (x && k) {
        addPlusCounters(state, x, k);
        log(state, `Amplificare: ${p.name} rivela ${pickedIds.length} carte, ${nm(state, x.obj)} prende ${k} segnalini +1/+1.`, player);
      }
      return;
    }
    case 'readAhead14': {
      const x = state.battlefield.find((y) => y.obj.id === ids[0]);
      if (!x) return;
      x.lore = picks[0] ?? 0;
      addLore(state, x);
      return;
    }
    default:
      resolveOpt15(state, player, c, picks, src);
      return;
    case 'awaken14': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (!x) return;
      if (!x.obj.orig10) x.obj.orig10 = x.obj.card;
      const tl0 = frontTypeLine(x.obj.card);
      const [sup, sub] = tl0.split(' — ');
      x.obj.card = { ...x.obj.card, typeLine: `${sup} Creature — ${sub ? `${sub} ` : ''}Elemental`, power: '0', toughness: '0' };
      (x.obj.extraKeywords ??= []).push('haste');
      addPlusCounters(state, x, c.n ?? 1);
      log(state, `${nm(state, x.obj)} si risveglia: è una creatura 0/0 con rapidità e ${c.n ?? 1} segnalini +1/+1.`, player);
      return;
    }
  }
}

/** Sneak: rimetti in mano un attaccante non bloccato e lancia la creatura per il costo di Sneak; entra attaccante. */
function sneak14(state: GameState, player: PlayerId, o: CardObject, atk: Permanent) {
  const a = state.attacks.find((x) => x.attacker === atk.obj.id)!;
  bag(o).sneak14 = { ...a };
  bag(o).sneakP31 = state.turn;
  if (!planCast(state, player, o)) {
    delete o.x11!.sneak14;
    throw new IllegalAction('Mana insufficiente per Sneak.');
  }
  log(state, `${state.players[player].name} usa Sneak: ${nm(state, atk.obj)} torna in mano e lancia ${o.card.name}.`, player);
  removePermanent(state, atk, 'hand');
  castSpell(state, player, o, [], undefined, {});
}

/** Ondata 30: Sneak su una magia: si paga il costo, l'attaccante torna in mano, i bersagli si scelgono quando si risolve. */
function sneakSpell30(state: GameState, player: PlayerId, o: CardObject, atk: Permanent) {
  const plan = planPayment(state, player, parseCost(String(X11OF(o)!.sneak14)), undefined, { forObj: o });
  if (!plan) throw new IllegalAction('Mana insufficiente per Sneak.');
  pay(state, player, plan);
  log(state, `${state.players[player].name} usa Sneak: ${nm(state, atk.obj)} torna in mano.`, player);
  bag(o).sneak30 = { ...state.attacks.find((x) => x.attacker === atk.obj.id)! };
  bag(o).cast = true;
  removePermanent(state, atk, 'hand');
  const h = state.players[player].hand;
  h.splice(h.indexOf(o), 1);
  bag(o).from21 = 'hand';
  castFreeAsAbility(state, player, o, 'Sneak');
}

/** Dono: l'avversario a cui è stato promesso riceve il dono prima degli altri effetti. */
function giveGift14(state: GameState, player: PlayerId, o: CardObject) {
  const who = o.x11?.giftTo as number | undefined;
  const kind = F14(o)?.gift14;
  if (who === undefined || !kind || o.x11?.giftGiven || state.players[who]?.lost) return;
  bag(o).giftGiven = true;
  note(state, { e: 'gift31', p: player, q: who });
  const q = state.players[who];
  switch (kind) {
    case 'extra turn':
      (state.extraTurns ??= []).unshift(who);
      log(state, `${q.name} riceve il dono: un turno extra.`, player);
      break;
    case 'card':
    case 'extra card':
      drawCards(state, who, 1);
      log(state, `${q.name} riceve il dono: pesca una carta.`, player);
      break;
    case 'Food':
      createArtifactToken(state, who, 'Food');
      log(state, `${q.name} riceve il dono: un Cibo.`, player);
      break;
    case 'Treasure':
      createTreasure(state, who);
      log(state, `${q.name} riceve il dono: un Tesoro.`, player);
      break;
    case 'tapped Fish':
      for (const t of makeToken(state, who, 'Fish', 1, 1, ['U'], [])) t.tapped = true;
      log(state, `${q.name} riceve il dono: un Pesce 1/1 TAPpato.`, player);
      break;
    case 'Octopus':
      makeToken(state, who, 'Octopus', 8, 8, ['U'], []);
      log(state, `${q.name} riceve il dono: un Polpo 8/8.`, player);
      break;
  }
}

/** Infestare: muore una creatura con Infestare (va a infestarne un'altra) o una creatura infestata (l'effetto si innesca). */
function haunt14(state: GameState, perm: Permanent) {
  const o = perm.obj;
  if (!o.token && !o.isToken && F14(o)?.haunt14) pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: perm.controller, effects: [C9X14('haunt14', 'creature')], text: `Infestare: ${o.card.name} viene esiliata infestando una creatura.` });
  for (const id of (perm.x11?.hauntedBy ?? []) as number[]) {
    const h = state.players.flatMap((q) => q.exile).find((c) => c.id === id);
    const eff = h && scriptFor(h.card).hauntDies14;
    if (h && eff) pushStack(state, { id: state.nextId++, kind: 'trigger', source: h, controller: h.owner, effects: eff, text: `${h.card.name}: la creatura infestata è morta.` });
  }
}
const C9X14 = (id: string, target: PermanentFilter): Effect => ({ kind: 'c9', id, target });

// ===================== Ondata 15: meccaniche che sbloccano più carte =====================

const F15 = (o: CardObject) => X11OF(o);
/** Bersagli della magia in corso di lancio (per gli sconti "se prende come bersaglio…"). */
let TARGETS15: TargetRef[] | undefined;

/** Entra TAPpata a meno che un avversario controlli N o più terre. */
function oppLands15(state: GameState, controller: PlayerId, n: number): boolean {
  return opponents(state, controller).some((q) => state.battlefield.filter((x) => x.controller === q.id && isLand(x.obj)).length >= n);
}

/** Requisiti per lanciare: esiliare una carta creatura dal cimitero. */
function castReq15(state: GameState, player: PlayerId, o: CardObject): boolean {
  if (!castable29(state, player, o)) return false;
  if (ACT31.noCast?.(state, player, o)) return false;
  const co = scriptFor(o.card).castOnly21;
  if (co && !castOnly21(state, player, co)) return false;
  const on = o.card.faces?.[0]?.name ?? o.card.name;
  if (state.battlefield.some((w) => w.controller === player && !w.obj.faceDown && !!scriptFor(w.obj.card).noCast21 && castSpec16(o, scriptFor(w.obj.card).noCast21!))) return false;
  if (w9Perms(state, undefined, (f) => !!f.noCastW23).some((w) => { const [k, sp] = W9OF(w)!.noCastW23!.split('|'); return (k === 'all' || (w.controller !== player)) && castSpec16(o, sp); })) return false;
  if (state.battlefield.some((w) => { const k = scriptFor(w.obj.card).noCastName21; return !!k && w.obj.x11?.name21 === on && (k === 'all' || w.controller !== player); })) return false;
  if (((st11(state).epicL23 ?? []) as { p: PlayerId }[]).some((q) => q.p === player)) return false;
  { const c30 = (st11(state).cap30 as Record<number, { t: number; n: number }> | undefined)?.[player]; if (c30?.t === state.turn && (state.castsThisTurn?.[player] ?? 0) >= c30.n) return false; }
  if (((st11(state).noCastT23 ?? []) as { p: PlayerId; t: number; s: string }[]).some((q) => q.p === player && q.t === state.turn && (q.s === 'spell' || castSpec16(o, q.s)))) return false;
  if (F15(o)?.exileGraveCreature15 && !state.players[player].graveyard.some((c) => c !== o && isCreature(c))) return false;
  const ac = F15(o)?.addCost19;
  if (ac) {
    const mc = JSON.parse(String(ac)) as MayCost17;
    if (!mayOk17(state, player, o, mc)) {
      if (!mc.orPay20) return false;
      const k = costOf(state, o, {});
      const x = parseCost(mc.orPay20);
      if (!planPayment(state, player, { ...k, generic: k.generic + x.generic, pips: [...k.pips, ...x.pips] })) return false;
    }
  }
  return true;
}

/** Il bersaglio soddisfa la condizione di sconto? */
function discountTarget15(state: GameState, t: TargetRef, what: string, player: PlayerId): boolean {
  if (t.kind !== 'perm') return false;
  const x = findPerm(state, t.id);
  if (!x) return false;
  if (what.startsWith('spec23:')) { const f = filterSpec(what.slice(7)); return !!f && specMatches(x, f, player); }
  switch (what) {
    case 'tapped creature':
      return isCreature(x.obj) && x.tapped;
    case 'creature that was dealt damage this turn':
      return isCreature(x.obj) && (x.damage > 0 || x.x11?.dmgTurn15 === state.turn);
    case 'attacking creature':
      return state.attacks.some((a) => a.attacker === x.obj.id);
    case 'blocking creature':
      return state.blocks.some((b) => b.blocker === x.obj.id);
    case 'legendary creature you control':
      return isCreature(x.obj) && x.controller === player && /\bLegendary\b/.test(typeLine(x.obj));
    default: {
      const col = /^(black|white|red|green|blue) permanent$/.exec(what);
      return !!col && colorsOf(x.obj).includes(COLOR_LETTER15[col[1]]);
    }
  }
}
const COLOR_LETTER15: Record<string, Color> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };

/** Sconti dell'ondata 15 al costo. */
function costAdjust15(state: GameState, obj: CardObject, cost: ManaCost) {
  const f = F15(obj);
  if (!f?.targetDiscount15) return;
  const [n, what] = String(f.targetDiscount15).split('|');
  const effs = scriptFor(obj.card).spellEffects.filter(effectNeedsTarget);
  const ok = TARGETS15
    ? TARGETS15.some((t) => discountTarget15(state, t, what, obj.owner))
    : effs.some((e) => legalTargets(state, obj.owner, e, obj).some((t) => discountTarget15(state, t, what, obj.owner)));
  if (ok) cost.generic = Math.max(0, cost.generic - Number(n));
}

/** Costo ridotto della carta stessa (ondata 15). */
/** Ondata 19: "costs {1} less to cast for each …". */
function selfEach19(state: GameState, obj: CardObject, k: string, ctl?: PlayerId): number {
  const pl = ctl ?? obj.owner;
  const p = state.players[pl];
  const [kind, spec] = k.split('~');
  switch (kind) {
    case 'mine': return state.battlefield.filter((x) => x.controller === pl && permSpec18(x, spec)).length;
    case 'opp': return state.battlefield.filter((x) => x.controller !== pl && permSpec18(x, spec)).length;
    case 'grave': return p.graveyard.filter((o) => o !== obj && castSpec16(o, spec)).length;
    case 'atkMine': return state.attacks.filter((a) => findPerm(state, a.attacker)?.controller === pl).length;
    case 'atk': return state.attacks.length;
    case 'drawn': return bag(p).drawnTurn === state.turn ? (bag(p).drawn as number[]).length : 0;
    case 'devotion': return devotionTo(state, pl, spec);
    case 'ctr': {
      const me = findPerm(state, obj.id);
      return !me ? 0 : spec === '+1/+1' ? Math.max(0, me.counters ?? 0) : spec === 'charge' ? chargeOf(me.obj) : spec === 'oil' ? me.named?.oil ?? 0 : me.named?.[spec] ?? 0;
    }
    case 'atkTurn21': { const a = st11(state).atkN21 as { t: number; n: number } | undefined; return a?.t === state.turn ? a.n : 0; }
    case 'oppCast': return opponents(state, pl).reduce((n, q) => n + (state.castsThisTurn?.[q.id] ?? 0), 0);
  }
  return 0;
}
function selfCost15(state: GameState, obj: CardObject, s: string): number {
  const p = state.players[obj.owner];
  const m = /^(creature|artifact|enchantment|land|instant and sorcery) cards in your graveyard$/.exec(s);
  if (m) return p.graveyard.filter((o) => o !== obj && (m[1] === 'instant and sorcery' ? isType(o, 'Instant') || isType(o, 'Sorcery') : isType(o, m[1].charAt(0).toUpperCase() + m[1].slice(1)))).length;
  const c = /^(artifact|enchantment|land)s you control$/.exec(s);
  if (c) return state.battlefield.filter((x) => x.controller === obj.owner && isType(x.obj, c[1].charAt(0).toUpperCase() + c[1].slice(1))).length;
  return 0;
}

/** Condizioni dei costi alternativi dell'ondata 15. */
function altCond15(state: GameState, player: PlayerId, _obj: CardObject, cond: string | undefined): boolean | undefined {
  if (cond === 'spect20') return gate9Open(state, player, 'oppLost18');
  if (cond?.startsWith('g18:')) return gate9Open(state, player, cond.slice(4));
  if (cond === 'surge15') return (state.castsThisTurn?.[player] ?? 0) > 0;
  if (cond === 'mutate15') return mutateHosts15(state, player).length > 0;
  return undefined;
}

/** Condizioni "if …" delle abilità innescate (Detronizzare, Tattiche di branco). */
function gate15(state: GameState, player: PlayerId, g: string, perm?: { obj: CardObject; controller: PlayerId }): boolean | undefined {
  if (g === 'dethrone15') {
    const a = perm && state.attacks.find((x) => x.attacker === perm.obj.id);
    if (!a) return false;
    const top = Math.max(...alivePlayers(state).map((q) => q.life));
    return state.players[a.defender].life >= top;
  }
  if (g === 'revolt15') return ((st11(state).left15 ?? {}) as Record<number, number>)[player] === state.turn;
  if (g.startsWith('pack15:')) {
    const need = Number(g.slice(7));
    const total = state.attacks.map((a) => findPerm(state, a.attacker)).filter((x): x is Permanent => !!x && x.controller === player).reduce((n, x) => n + Math.max(0, power(x)), 0);
    return total >= need;
  }
  return undefined;
}

/** Protezione da tipi di carta o sottotipi (artefatti, creature, Draghi…). */
function prot15(o: CardObject, source: CardObject): boolean {
  const f = scriptFor(o.card).x11?.protFrom15 as string | undefined;
  if (!f) return false;
  return f.split('|').filter(Boolean).some((t) => {
    if (t === 'multicolored') return colorsOf(source).length > 1;
    if (t === 'monocolored') return colorsOf(source).length === 1;
    if (t === 'colorless') return colorsOf(source).length === 0;
    return isType(source, t) || hasSubtype(source, t);
  });
}

/** Vita guadagnata: "guadagni quella quantità più N". */
export function lifePlus15(state: GameState, player: PlayerId, n: number): number {
  if (n <= 0) return n;
  for (const w of x11Perms(state, 'lifePlus15', player)) n += Number(F15(w.obj)!.lifePlus15);
  return n;
}

/** Segnalini scudo: prevengono il danno o la distruzione, togliendone uno. */
function shieldSave15(state: GameState, perm: Permanent, why: 'damage' | 'destroy'): boolean {
  const n = Number(perm.x11?.shield15 ?? 0);
  if (n <= 0) return false;
  bag(perm).shield15 = n - 1;
  log(state, `${nm(state, perm.obj)} perde un segnalino scudo invece di ${why === 'damage' ? 'subire danno' : 'essere distrutta'}.`, perm.controller);
  return true;
}

/** Danno a una creatura: chi l'ha ferita in questo turno (Barone Sengir). */
function dmgTrack15(state: GameState, perm: Permanent, source: CardObject) {
  const b = bag(perm);
  if (b.dmgTurn15 !== state.turn) {
    b.dmgTurn15 = state.turn;
    b.dmgBy15 = [];
  }
  const ids = b.dmgBy15 as number[];
  if (!ids.includes(source.id)) ids.push(source.id);
}

/** Statiche: le creature con segnalini +1/+1 hanno un'abilità. */
function statics15(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const w of state.emblems?.length ? [...state.battlefield, ...emblemPerms(state)] : state.battlefield) {
    const f = F15(w.obj);
    if (!f || w.obj.faceDown) continue;
    for (const part of String(f.allType15 ?? '').split(';').filter(Boolean)) {
      const [sub, pw, tg, kws] = part.split('|');
      for (const c of state.battlefield) if (isCreature(c.obj) && hasSubtype(c.obj, sub)) add(c.obj.id, { power: Number(pw), toughness: Number(tg), keywords: (kws ? kws.split(',') : []) as Keyword[] });
    }
    for (const part of String(f.anth18 ?? '').split(';').filter(Boolean)) {
      const [spec0, pw, tg, kws, cond] = part.split('|');
      if (cond && !condSelf15(state, w, cond)) continue;
      const ep23 = spec0.endsWith(' ep23');
      if (ep23) { if (w.enchantedPlayer === undefined) continue; for (const c of state.battlefield) if (isCreature(c.obj) && c.controller === w.enchantedPlayer && castSpec16(c.obj, spec0.slice(0, -5))) add(c.obj.id, { power: Number(pw), toughness: Number(tg), keywords: (kws ? kws.split(',') : []) as Keyword[] }); continue; }
      const spec = spec0;
      const sp = filterSpec(spec);
      for (const c of state.battlefield) if (isCreature(c.obj) && specMatches(c, sp, w.controller, w.obj)) add(c.obj.id, kws === 'unbl23' ? { power: 0, toughness: 0, keywords: [], unblockable: true } : { power: Number(pw), toughness: Number(tg), keywords: (kws ? kws.split(',') : []) as Keyword[] });
    }
    anth31(state, w, f, add);
    for (const part of String(f.condSelf15 ?? '').split(';').filter(Boolean)) {
      const [cond, pw, tg, kws] = part.split('|');
      if (!condSelf15(state, w, cond)) continue;
      add(w.obj.id, { power: Number(pw), toughness: Number(tg), keywords: (kws ? kws.split(',') : []) as Keyword[] });
    }
    for (const k of Object.keys(f)) {
      if (!k.startsWith('ctrKw15:')) continue;
      const [, kw, other, any] = k.split(':');
      for (const c of creaturesOf(state, w.controller)) if ((any ? (c.counters ?? 0) !== 0 || Object.values(c.named ?? {}).some((v) => v > 0) : (c.counters ?? 0) > 0) && !(other && c === w)) add(c.obj.id, { power: 0, toughness: 0, keywords: [kw as Keyword] });
    }
  }
}

/** Requisiti dei blocchi: Provocare e "non può essere bloccata se non da N o più creature". */
function blockReqs15(state: GameState, player: PlayerId, blocks: Block[]): Block[] {
  let out = [...blocks];
  for (const c of creaturesOf(state, player)) {
    const pv = c.x11?.provoke15 as { turn: number; by: number } | undefined;
    if (!pv || pv.turn !== state.turn || c.tapped) continue;
    const a = findPerm(state, pv.by);
    if (!a || !state.attacks.some((x) => x.attacker === a.obj.id && x.defender === player) || !canBlock(c, a, state)) continue;
    if (out.some((b) => b.blocker === c.obj.id && b.attacker === a.obj.id)) continue;
    if (state.players[player].isHuman) throw new IllegalAction(`${nm(state, c.obj)} è stata provocata: deve bloccare ${nm(state, a.obj)}.`);
    out = out.filter((b) => b.blocker !== c.obj.id);
    out.push({ blocker: c.obj.id, attacker: a.obj.id });
    log(state, `${nm(state, c.obj)} è stata provocata e blocca ${nm(state, a.obj)}.`, player);
  }
  for (const a of state.attacks.filter((x) => x.defender === player)) {
    const atk = findPerm(state, a.attacker);
    const need = atk ? Number(F15(atk.obj)?.minBlockers15 ?? 0) : 0;
    const n = out.filter((b) => b.attacker === a.attacker).length;
    if (!atk || !need || n === 0 || n >= need) continue;
    if (state.players[player].isHuman) throw new IllegalAction(`${nm(state, atk.obj)} può essere bloccata solo da ${need} o più creature.`);
    out = out.filter((b) => b.attacker !== a.attacker);
  }
  return out;
}

/** Dopo i blocchi: abilità "quando blocca / viene bloccata" e danno "come se non fosse bloccata". */
function blocked15(state: GameState, blocks: Block[]) {
  const blockers = [...new Set(blocks.map((b) => b.blocker))].map((id) => findPerm(state, id)).filter((x): x is Permanent => !!x);
  const attackers = [...new Set(blocks.map((b) => b.attacker))].map((id) => findPerm(state, id)).filter((x): x is Permanent => !!x);
  fireTriggers(state, 'blocks15', blockers);
  fireTriggers(state, 'blocked15', attackers);
  for (const b of blockers) fireWatchers(state, 'anyBlocks18', b);
  fireTriggers(state, 'enchBlocks18', state.battlefield.filter((a) => a.attachedTo !== undefined && blockers.some((b) => b.obj.id === a.attachedTo) && hasSubtype(a.obj, 'Aura')));
  fireTriggers(state, 'enchBlocked21', state.battlefield.filter((a) => a.attachedTo !== undefined && attackers.some((b) => b.obj.id === a.attachedTo) && hasSubtype(a.obj, 'Aura')));
  for (const a of attackers) {
    for (const w of state.battlefield) {
      if (w.obj.token) continue;
      for (const t of scriptFor(w.obj.card).triggers) {
        if (t.event !== 'yourBlocked18') continue;
        if (w.controller !== a.controller && t.filter?.whose !== 'any') continue;
        if (t.filter?.w16?.spec && !permSpec18(a, t.filter.w16.spec)) continue;
        if (!once16(state, w.obj, t)) continue;
        pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), subject: a.obj.id, ...(!t.supported && { unsupported: true }) });
      }
    }
  }
  for (const b of blocks) {
    const atk = findPerm(state, b.attacker);
    const blk = findPerm(state, b.blocker);
    if (atk && blk) {
      notePerm(state, 'blk', blk, { q: atk.controller, to: atk.obj.id, toC: atk.obj.card });
      pairTrig17(state, atk, 'blockedBy17', blk);
      pairTrig17(state, blk, 'blocksCr17', atk);
    }
  }
  for (const a of attackers) {
    if (!F15(a.obj)?.unblockedDmg15 && !unbl312(state, a)) continue;
    askOpt10(state, a.controller, a.obj, { why: 'unblockedDmg15', options: ['Danno ai bloccanti', 'Danno come se non fosse bloccata'], min: 1, max: 1, ai: [power(a) >= 4 ? 1 : 0], ids: [a.obj.id] }, `${a.obj.card.name}: come assegni il danno da combattimento?`);
  }
}

/** Valoroso: la prima volta nel turno che diventa bersaglio di una tua magia o abilità. */
function valiant15(state: GameState, targets: TargetRef[], caster: PlayerId, spell = false) {
  if (spell) {
    const seen = new Set<number>();
    for (const t of targets) {
      if (t.kind !== 'perm' || seen.has(t.id)) continue;
      seen.add(t.id);
      const x = findPerm(state, t.id);
      if (x && x.controller === caster) fireTriggers(state, 'heroic15', [x]);
    }
  }
  for (const t of targets) {
    if (t.kind !== 'perm') continue;
    const x = findPerm(state, t.id);
    if (!x || x.controller !== caster || x.x11?.valiant15 === state.turn) continue;
    if (!scriptFor(x.obj.card).triggers.some((tr) => tr.event === 'valiant15')) continue;
    bag(x).valiant15 = state.turn;
    fireTriggers(state, 'valiant15', [x]);
  }
}

/** Entra nel campo: segnalini scudo, Mutare. */
function enter15(state: GameState, perm: Permanent) {
  if (perm.obj.x11?.faceOrig15) {
    perm.obj.orig10 = perm.obj.x11.faceOrig15 as unknown as Card;
    delete perm.obj.x11.faceOrig15;
  }
  const f = F15(perm.obj);
  if (f?.shield15 && !perm.obj.token) bag(perm).shield15 = Number(perm.x11?.shield15 ?? 0) + Number(f.shield15);
}

/** Lascia il campo: carte esiliate collegate, terre piegate (Earthbend), creature ferite che muoiono. */
function leave15(state: GameState, perm: Permanent, to: 'graveyard' | 'exile' | 'hand') {
  const o = perm.obj;
  ((st11(state).left15 ??= {}) as Record<number, number>)[perm.controller] = state.turn;
  const linked = (perm.x11?.linked15 ?? []) as number[];
  if (linked.length) {
    for (const id of linked) {
      for (const q of state.players) {
        const i = q.exile.findIndex((c) => c.id === id);
        if (i < 0) continue;
        const c = q.exile.splice(i, 1)[0];
        q.hand.push(c);
        log(state, `${c.card.name} torna in mano a ${q.name}.`, perm.controller);
      }
    }
    delete perm.x11!.linked15;
  }
  if (to === 'graveyard' && isCreature(o) && perm.x11?.dmgTurn15 === state.turn) {
    const ids = (perm.x11.dmgBy15 ?? []) as number[];
    for (const w of state.battlefield) if (w !== perm && ids.includes(w.obj.id)) fireTriggers(state, 'dmgDies15', [w]);
    for (const w of state.battlefield) if (w !== perm) for (const t of scriptFor(w.obj.card).triggers) {
      if (t.event !== 'dmgByDies26' || !state.battlefield.some((y) => y.controller === w.controller && ids.includes(y.obj.id) && castSpec16(y.obj, t.filter?.w16?.spec ?? 'creature'))) continue;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, subject: o.id, subjectPlayer: perm.controller, ...(!t.supported && { unsupported: true }) });
    }
  }
  const mut = perm.x11?.mut15 as Mut15 | undefined;
  if (mut) {
    for (const c of mut.others) {
      const q = state.players[c.owner];
      (to === 'hand' ? q.hand : to === 'exile' ? q.exile : q.graveyard).push(c);
    }
    delete perm.x11!.mut15;
  }
  if (perm.x11?.earthbend15 && to !== 'hand') {
    delete perm.x11.earthbend15;
    (st11(state).earthbend15 ??= []).push({ id: o.id, owner: o.owner });
  }
}

/** Dopo che è uscita dal campo: le terre piegate tornano TAPpate. */
function afterLeave15(state: GameState) {
  const list = (st11(state).earthbend15 ?? []) as { id: number; owner: PlayerId }[];
  if (!list.length) return;
  st11(state).earthbend15 = [];
  for (const { id, owner } of list) {
    const q = state.players[owner];
    for (const z of [q.graveyard, q.exile]) {
      const i = z.findIndex((c) => c.id === id);
      if (i < 0) continue;
      const c = z.splice(i, 1)[0];
      if (c.orig10) {
        c.card = c.orig10;
        c.orig10 = undefined;
      }
      enterBattlefield(state, c, owner).tapped = true;
      log(state, `${c.card.name} torna sul campo TAPpata.`, owner);
      break;
    }
  }
}

/** Lanciata: Teamwork, Replicare, "quando lanci ~", costi aggiuntivi. */
function cast15(state: GameState, player: PlayerId, obj: CardObject, ch: CastChoices) {
  TARGETS15 = undefined;
  const f = F15(obj);
  const p = state.players[player];
  const it = state.stack.find((s) => s.kind === 'spell' && s.source === obj);
  if (obj.x11?.mutateCast15) {
    delete obj.x11.mutateCast15;
    const hosts = mutateHosts15(state, player);
    pickPerms11(state, player, obj, 'mutateOn15', [...hosts].sort((a, b) => permValue0(b) - permValue0(a)), `Mutare: su quale tua creatura non Umana muta ${obj.card.name}?`, 1, 1, [0]);
  }
  if (obj.x11?.beamCast15) {
    delete obj.x11.beamCast15;
    const cs = creaturesOf(state, player);
    pickPerms11(state, player, obj, 'beam15', worstFirst(cs), 'Beam me up: quale tua creatura rimetti in mano?', 1, 1, [0]);
  }
  if (f?.teamwork15 && obj.kicked) {
    const cs = creaturesOf(state, player).filter((c) => !c.tapped);
    pickPerms11(state, player, obj, 'teamwork15', [...cs].sort((a, b) => power(b) - power(a)), `Teamwork ${f.teamwork15}: quali creature TAPpi (forza totale ${f.teamwork15} o più)?`, 1, cs.length, teamworkAi15([...cs].sort((a, b) => power(b) - power(a)), Number(f.teamwork15)), Number(f.teamwork15));
  }
  if (f?.replicate15 && it && (ch.kicks11 ?? 0) > 0) {
    for (let i = 0; i < (ch.kicks11 ?? 0); i++) copyStackItem(state, player, it);
    log(state, `Replicare: ${p.name} copia ${obj.card.name} ${ch.kicks11} ${ch.kicks11 === 1 ? 'volta' : 'volte'}.`, player);
  }
  for (const t of scriptFor(obj.card).triggers) {
    if (t.event !== 'selfCast15') continue;
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: obj, controller: player, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }) });
  }
  if (f?.exileGraveCreature15) {
    const cs = p.graveyard.filter((c) => c !== obj && isCreature(c));
    pickCards11(state, player, obj, 'exileGrave15', [...cs].sort((a, b) => cmcOf(a) - cmcOf(b)), 'costo aggiuntivo: quale carta creatura esili dal tuo cimitero?', 1, 1);
  }
}

/** Le creature più forti finché la forza totale basta. */
function teamworkAi15(cs: Permanent[], need: number): number[] {
  const order = cs.map((c, i) => ({ i, p: power(c) })).sort((a, b) => b.p - a.p);
  const out: number[] = [];
  let tot = 0;
  for (const o of order) {
    if (tot >= need) break;
    out.push(o.i);
    tot += Math.max(0, o.p);
  }
  return out.sort((a, b) => a - b);
}

/** Jace (pedina planeswalker) per "Empower Jace N". */
function empowerJace15(state: GameState, player: PlayerId, n: number) {
  let j = state.battlefield.find((x) => x.controller === player && x.obj.x11?.jace15);
  if (!j) {
    const card: Card = { id: 'token-Jace-15', name: 'Jace (pedina)', manaCost: '', cmc: 0, typeLine: 'Token Legendary Planeswalker — Jace', oracleText: '[−1]: Surveil 1.\n[−3]: Draw a card.', colors: ['U'], colorIdentity: ['U'], keywords: [], layout: 'token', legality: 'legal', firstReleased: '', loyalty: '0' };
    const obj: CardObject = { id: state.nextId++, card: tokenCard(card), owner: player, isCommander: false, isToken: true };
    bag(obj).jace15 = true;
    j = enterBattlefield(state, obj, player);
    log(state, `${state.players[player].name} crea una pedina planeswalker Jace.`, player);
  }
  j.loyalty = (j.loyalty ?? 0) + n;
  log(state, `Jace riceve ${n} segnalini fedeltà (${j.loyalty}).`, player);
}

function resolveC15(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined): boolean {
  const p = state.players[player];
  const tp = () => (target?.kind === 'perm' ? findPerm(state, target.id) : undefined);
  switch (e.id) {
    case 'empowerJace15':
      empowerJace15(state, player, e.n ?? 1);
      return true;
    case 'earthbend15': {
      const x = tp();
      if (!x) return true;
      if (!x.obj.orig10) x.obj.orig10 = x.obj.card;
      const tl0 = frontTypeLine(x.obj.card);
      const [sup, sub] = tl0.split(' — ');
      x.obj.card = { ...x.obj.card, typeLine: `${sup} Creature${sub ? ` — ${sub}` : ''}`, power: '0', toughness: '0' };
      (x.obj.extraKeywords ??= []).push('haste');
      bag(x).earthbend15 = true;
      addPlusCounters(state, x, e.n ?? 1);
      log(state, `${nm(state, x.obj)} diventa una creatura 0/0 con rapidità e ${e.n} segnalini +1/+1 (Earthbend).`, player);
      return true;
    }
    case 'unblockSelf15': {
      const x = findPerm(state, source.id);
      if (x) {
        x.tempBonus = { ...(x.tempBonus ?? { power: 0, toughness: 0, keywords: [] }), unblockable: true };
        refreshAttachments(state);
        log(state, `${nm(state, x.obj)} non può essere bloccata in questo turno.`, player);
      }
      return true;
    }
    case 'shield15': {
      const x = tp();
      if (x) {
        bag(x).shield15 = Number(x.x11?.shield15 ?? 0) + 1;
        log(state, `${nm(state, x.obj)} riceve un segnalino scudo.`, player);
      }
      return true;
    }
    case 'shieldSelf15': {
      const x = findPerm(state, source.id);
      if (x) bag(x).shield15 = Number(x.x11?.shield15 ?? 0) + (e.n ?? 1);
      return true;
    }
    case 'provoke15': {
      const me = findPerm(state, source.id);
      const a = me && state.attacks.find((y) => y.attacker === me.obj.id);
      if (!me || !a) return true;
      const cs = creaturesOf(state, a.defender).filter((c) => canBlock({ ...c, tapped: false }, me, state));
      if (cs.length) pickPerms11(state, player, source, 'provoke15', [...cs].sort((x, y) => toughness(x) - toughness(y)), `Provocare: quale creatura di ${state.players[a.defender].name} STAPpi e costringi a bloccare ${source.card.name}? (Facoltativo)`, 0, 1, [0], me.obj.id);
      return true;
    }
    case 'kinship15': {
      const top = p.library[0];
      const me = findPerm(state, source.id);
      if (!top || !me) return true;
      const mine = (typeLine(me.obj).split(' — ')[1] ?? '').split(' ').filter(Boolean);
      const shares = isCreature(top) && (hasKw(top, 'changeling') || hasKw(me.obj, 'changeling') || mine.some((t) => hasSubtype(top, t)));
      if (!shares) {
        if (p.isHuman) log(state, `Affinità: ${top.card.name} non condivide un tipo di creatura.`, player);
        return true;
      }
      askOpt10(state, player, source, { why: 'kinship15', options: [`Rivela ${top.card.name}`, 'Non rivelare'], min: 1, max: 1, ai: [0], ids: [source.id] }, `affinità: ${top.card.name} condivide un tipo di creatura. La riveli?`);
      bag(source).kinship15 = state.stack.length;
      return true;
    }
    case 'tokenAttacking15': {
      const me = findPerm(state, source.id);
      const a = me && state.attacks.find((y) => y.attacker === me.obj.id);
      const [name, col] = String(e.s).split(':');
      for (const t of makeToken(state, player, name, e.n ?? 1, e.m ?? 1, [COLOR_LETTER15[col] ?? 'R'], [])) {
        if (!a) continue;
        t.tapped = true;
        state.attacks.push({ ...a, attacker: t.obj.id });
      }
      return true;
    }
    case 'playerGain15':
      if (target?.kind === 'player') gainLife(state, target.id, e.n ?? 0);
      return true;
    case 'amass15': {
      // "Amass Zombies 2": l'Esercito è uno Zombie (singolare); se ne esiste già uno, diventa anche di quel tipo.
      const sub = String(e.s ?? '').replace(/s$/, '');
      let army = state.battlefield.find((x) => x.controller === player && hasSubtype(x.obj, 'Army'));
      if (!army) {
        army = makeToken(state, player, `${sub} Army`, 0, 0, ['B'], [])[0];
        if (!army) return true;
        bag(army.obj).tl = `Token Creature — ${sub} Army`;
      } else if (sub && !hasSubtype(army.obj, sub)) {
        const tl = typeLine(army.obj);
        bag(army.obj).tl = tl.includes('—') ? tl.replace(/ Army\b/, ` ${sub} Army`) : `${tl} — ${sub}`;
      }
      addPlusCounters(state, army, e.n ?? 1);
      log(state, `${p.name} ammassa ${e.n} (${e.s}).`, player);
      return true;
    }
    case 'mayPay15': {
      const cost = String(e.s);
      if (!planPayment(state, player, parseCost(cost))) return true;
      askOpt10(state, player, source, { why: 'mayPay15', options: [`Paga ${cost}`, 'Non pagare'], min: 1, max: 1, ai: [0], ids: [source.id] }, `paghi ${cost}?`);
      bag(source).mayPay15 = { cost, inner: e.inner ?? [] } as never;
      return true;
    }
    case 'pumpPerBlocker15': {
      const me = findPerm(state, blkSubj22(state, source, ITEM21));
      if (!me) return true;
      const k = state.blocks.filter((b) => b.attacker === me.obj.id).length;
      addTemp(me, (e.n ?? 1) * k, (e.m ?? 1) * k);
      return true;
    }
    default:
      void p;
      return false;
  }
}

/** "Target creature you control deals damage equal to its power to target …" (il secondo bersaglio). */
function bite15(state: GameState, last: TargetRef | undefined, t2: TargetRef | undefined, player: PlayerId, mul = 1, how = 0) {
  const a = last && last.kind === 'perm' ? findPerm(state, last.id) : undefined;
  if (a && isCreature(a.obj) && t2?.kind === 'player') {
    // Ondata 24: "deals damage equal to its power to any other target" (anche un giocatore).
    log(state, `${nm(state, a.obj)} infligge danno pari alla sua forza a ${state.players[t2.id].name}.`, player);
    dealDamage(state, a.obj, t2, Math.max(0, power(a)) * mul, hasKw(a.obj, 'deathtouch'), hasKw(a.obj, 'lifelink') ? a.controller : undefined);
    if (how === 2) sacrifice(state, a);
    return;
  }
  const b = t2 && t2.kind === 'perm' ? findPerm(state, t2.id) : undefined;
  if (!a || !b || !isCreature(a.obj)) return;
  log(state, `${nm(state, a.obj)} infligge danno pari alla sua forza a ${nm(state, b.obj)}.`, player);
  let n = Math.max(0, power(a)) * mul;
  // Ondata 24: Ram Through: con travolgere, l'eccesso va al controllore.
  if (how === 1 && hasKw(a.obj, 'trample') && isCreature(b.obj)) {
    const need = hasKw(a.obj, 'deathtouch') ? Math.min(1, Math.max(0, toughness(b) - b.damage)) : Math.max(0, toughness(b) - b.damage);
    const ex = Math.max(0, n - need);
    n -= ex;
    const ctl = b.controller;
    dealDamage(state, a.obj, { kind: 'perm', id: b.obj.id }, n, hasKw(a.obj, 'deathtouch'), hasKw(a.obj, 'lifelink') ? a.controller : undefined);
    if (ex > 0) dealDamage(state, a.obj, { kind: 'player', id: ctl }, ex, false, hasKw(a.obj, 'lifelink') ? a.controller : undefined);
    return;
  }
  dealDamage(state, a.obj, { kind: 'perm', id: b.obj.id }, n, hasKw(a.obj, 'deathtouch'), hasKw(a.obj, 'lifelink') ? a.controller : undefined);
  if (how === 2) { const a2 = findPerm(state, a.obj.id); if (a2) sacrifice(state, a2); }
}

function resolveOpt15(state: GameState, player: PlayerId, c: Choice & { kind: 'opt' }, picks: number[], src: CardObject) {
  const p = state.players[player];
  const ids = (c.ids ?? []) as number[];
  const pickedIds = [...new Set(picks.map((i) => ids[i]).filter((v) => v !== undefined))];
  switch (c.why) {
    case 'teamwork15': {
      const cs = pickedIds.map((id) => findPerm(state, id)).filter((x): x is Permanent => !!x && !x.tapped);
      const tot = cs.reduce((n, x) => n + Math.max(0, power(x)), 0);
      if (tot < (c.n ?? 0)) {
        const all = creaturesOf(state, player).filter((x) => !x.tapped);
        log(state, `Teamwork: la forza totale scelta (${tot}) non basta, scegli di nuovo.`, player);
        pickPerms11(state, player, src, 'teamwork15', [...all].sort((a, b) => power(b) - power(a)), `Teamwork ${c.n}: quali creature TAPpi (forza totale ${c.n} o più)?`, 1, all.length, teamworkAi15([...all].sort((a, b) => power(b) - power(a)), c.n ?? 0), c.n);
        return;
      }
      for (const x of cs) notePerm(state, 'lavoro31', x);
      for (const x of cs) x.tapped = true;
      log(state, `Teamwork: ${p.name} TAPpa ${cs.map((x) => nm(state, x.obj)).join(', ')}.`, player);
      return;
    }
    case 'mutateOn15': {
      if (pickedIds[0] !== undefined) bag(src).mutateOn15 = pickedIds[0];
      return;
    }
    case 'mutateOver15': {
      const host = findPerm(state, ids[1] ?? -1);
      if (!host || !mutateLegal15(state, player, host)) {
        log(state, `${src.card.name} non ha più un bersaglio per mutare: entra come creatura.`, player);
        enterBattlefield(state, src, player);
        return;
      }
      mergeMutate15(state, host, src, picks[0] === 0);
      return;
    }
    case 'beam15': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (x) {
        removePermanent(state, x, 'hand');
        log(state, `${p.name} rimette in mano ${x.obj.card.name} (Beam me up).`, player);
      }
      return;
    }
    case 'exileGrave15': {
      const o = p.graveyard.find((x) => x.id === pickedIds[0]);
      if (o) {
        p.graveyard.splice(p.graveyard.indexOf(o), 1);
        p.exile.push(o);
        log(state, `${p.name} esilia ${o.card.name} dal cimitero.`, player);
      }
      return;
    }
    case 'provoke15': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (!x) return;
      x.tapped = false;
      bag(x).provoke15 = { turn: state.turn, by: c.n ?? -1 };
      log(state, `${nm(state, x.obj)} viene STAPpata e provocata.`, player);
      return;
    }
    case 'unblockedDmg15': {
      const x = findPerm(state, ids[0] ?? -1);
      if (x && picks[0] === 1) {
        bag(x).unblockedDmg15 = state.turn;
        log(state, `${nm(state, x.obj)} assegnerà il danno come se non fosse bloccata.`, player);
      }
      return;
    }
    case 'kinship15': {
      if (picks[0] !== 0 || !p.library[0]) return;
      log(state, `${p.name} rivela ${p.library[0].card.name}.`, player);
      const t = scriptFor(src.card).triggers.find((tr) => tr.effects[0]?.kind === 'c9' && (tr.effects[0] as { id: string }).id === 'kinship15');
      const inner = (t?.effects[0] as { inner?: Effect[] } | undefined)?.inner ?? [];
      resolveEffects(state, player, src, inner, []);
      return;
    }
    case 'mayPay15': {
      const mp = src.x11?.mayPay15 as unknown as { cost: string; inner: Effect[] } | undefined;
      if (!mp || picks[0] !== 0) return;
      const plan = planPayment(state, player, parseCost(mp.cost));
      if (!plan) return;
      pay(state, player, plan);
      resolveEffects(state, player, src, mp.inner, []);
      return;
    }
    case 'scavenge15': {
      const x = findPerm(state, pickedIds[0] ?? -1);
      if (x && c.n) {
        addPlusCounters(state, x, c.n);
        log(state, `Spazzinare: ${nm(state, x.obj)} prende ${c.n} segnalini +1/+1.`, player);
      }
      return;
    }
    default:
      resolveOpt16(state, player, c, picks, src);
  }
}

/** Spazzinare ed effetti "Esilia ~ dal cimitero:". */
function graveAbility15(state: GameState, player: PlayerId, obj: CardObject): boolean {
  const g = scriptFor(obj.card).graveReturn;
  const p = state.players[player];
  if (!g?.scavenge15 && !g?.effects15) return false;
  p.exile.push(obj);
  if (g.scavenge15) {
    const n = Math.max(0, parseInt(obj.card.power ?? '0', 10) || 0);
    const cs = creaturesOf(state, player).concat(state.battlefield.filter((x) => x.controller !== player && isCreature(x.obj) && !hasKw(x.obj, 'hexproof') && !hasKw(x.obj, 'shroud')));
    log(state, `${p.name} spazzina ${obj.card.name}.`, player);
    if (cs.length) pickPerms11(state, player, obj, 'scavenge15', [...cs].sort((a, b) => Number(b.controller === player) - Number(a.controller === player) || power(b) - power(a)), `Spazzinare: su quale creatura metti ${n} segnalini +1/+1?`, 1, 1, [0], n);
    return true;
  }
  log(state, `${p.name} esilia ${obj.card.name} dal cimitero.`, player);
  pushStack(state, { id: state.nextId++, kind: 'trigger', source: obj, controller: player, effects: g.effects15!, text: `${obj.card.name}: abilità dal cimitero.` });
  return true;
}

// ————— Mutare —————

interface Mut15 {
  /** Id delle carte dall'alto in basso. */
  order: number[];
  /** La carta del permanente originale. */
  own: Card;
  /** Le altre carte unite al permanente. */
  others: CardObject[];
}

/** Le tue creature non Umane che possiedi (dove si può mutare). */
function mutateHosts15(state: GameState, player: PlayerId): Permanent[] {
  return state.battlefield.filter((x) => mutateLegal15(state, player, x));
}
function mutateLegal15(_state: GameState, player: PlayerId, x: Permanent): boolean {
  return x.controller === player && x.obj.owner === player && isCreature(x.obj) && !hasSubtype(x.obj, 'Human') && !x.obj.faceDown;
}

/** Una magia di Mutare si risolve: chiede se va sopra o sotto. */
function mutateResolve15(state: GameState, player: PlayerId, obj: CardObject): boolean {
  const id = obj.x11?.mutateOn15 as number | undefined;
  if (id === undefined) return false;
  delete obj.x11!.mutateOn15;
  const host = findPerm(state, id);
  if (!host || !mutateLegal15(state, player, host)) {
    log(state, `${obj.card.name} non ha più un bersaglio per mutare: entra come creatura.`, player);
    return false;
  }
  askOpt10(state, player, obj, { why: 'mutateOver15', options: [`${obj.card.name} sopra`, `${obj.card.name} sotto`], min: 1, max: 1, ai: [power(host) >= parseInt(obj.card.power ?? '0', 10) ? 1 : 0], ids: [obj.id, host.obj.id] }, `mutare su ${nm(state, host.obj)}: la carta va sopra (usa le sue caratteristiche) o sotto?`);
  return true;
}

/** Unisce la carta al permanente: caratteristiche della carta in cima, abilità di tutte. */
function mergeMutate15(state: GameState, host: Permanent, obj: CardObject, onTop: boolean) {
  const o = host.obj;
  let m = host.x11?.mut15 as Mut15 | undefined;
  if (!m) {
    let own = o.orig10 ?? o.card;
    if (o.token) {
      own = { ...own, oracleText: [o.token.keywords.join(', '), own.oracleText].filter(Boolean).join('\n'), power: String(o.token.power), toughness: String(o.token.toughness), colors: o.token.colors };
      o.token = undefined;
      o.isToken = true;
    }
    m = { order: [o.id], own, others: [] };
    bag(host).mut15 = m;
  }
  if (onTop) m.order.unshift(obj.id);
  else m.order.push(obj.id);
  m.others.push(obj);
  const cardOf = (id: number) => (id === o.id ? m!.own : m!.others.find((c) => c.id === id)!.card);
  const top = cardOf(m.order[0]);
  const texts = m.order.map((id) => {
    const c = cardOf(id);
    return c.faces?.[0]?.oracleText ?? c.oracleText;
  });
  o.orig10 = m.own;
  o.card = { ...top, id: `mut15-${m.order.join('-')}`, oracleText: texts.filter(Boolean).join('\n'), faces: undefined, layout: 'normal' };
  log(state, `${obj.card.name} muta ${onTop ? 'sopra' : 'sotto'} ${m.own.name}: ora è ${top.name} con le abilità di ${m.order.length} carte.`, host.controller);
  refreshAttachments(state);
  { const b31 = bag(host.obj); b31.mut31 = Number(b31.mut31 ?? 0) + 1; }
  fireTriggers(state, 'mutates15', [host]);
  notePerm(state, 'mutate31', host);
}

// ————— Le altre facce: metà destra, Fuse, Aftermath, avventure, retro delle carte modali —————

type CastAction15 = Action & { type: 'cast' };
function castChoices15(action: CastAction15): CastChoices {
  return { x: action.x, kicked: action.kicked, buyback: action.buyback, sacrifice: action.sacrifice, evoke: action.evoke, alt10: action.alt10, cost20: action.cost20, dash: action.dash, entwine: action.entwine, exile: action.exile, bestow: action.bestow, warp: action.warp, blitz: action.blitz, offspring: action.offspring, casualty: action.casualty, bargain: action.bargain, addCost11: action.addCost11, kicks11: action.kicks11, discard13: action.discard13, delve13: action.delve13 };
}

/** Rimette la carta intera dopo che una sua faccia ha lasciato la pila. */
function restoreFace15(o: CardObject) {
  const orig = o.x11?.faceOrig15 as unknown as Card | undefined;
  if (!orig) return;
  o.card = orig;
  delete o.x11!.faceOrig15;
  delete o.x11!.faceKind15;
}

/** Nelle zone fuori dalla pila e dal campo, le carte tornano intere. */
function unface15(state: GameState) {
  for (const q of state.players) for (const z of [q.hand, q.graveyard, q.exile, q.library, q.commandZone]) for (const o of z) if (o.x11?.faceOrig15) restoreFace15(o);
}

/** Gira la carta sulla faccia scelta (con la carta intera da parte). */
function swapFace15(o: CardObject, f: Face15) {
  bag(o).faceOrig15 = o.card as never;
  bag(o).faceKind15 = f.kind;
  o.card = f.card;
}

/** Le facce alternative di una carta, se si può lanciare o giocare da dove si trova adesso. */
function faceZoneOk15(state: GameState, player: PlayerId, o: CardObject, f: Face15): boolean {
  const p = state.players[player];
  if (f.kind === 'aftermath') return p.graveyard.includes(o);
  return p.hand.includes(o);
}

export interface FaceOption15 {
  obj: CardObject;
  face: number;
  card: Card;
  kind: Face15['kind'];
  /** È una terra da giocare (retro modale). */
  land: boolean;
}

/** Le facce alternative che puoi lanciare o giocare adesso (per l'interfaccia e l'IA). */
export function faceOptions15(state: GameState, player: PlayerId): FaceOption15[] {
  const p = state.players[player];
  if (state.waitingFor !== player) return [];
  const out: FaceOption15[] = [];
  for (const o of [...p.hand, ...p.graveyard]) {
    if (o.x11?.faceOrig15) continue;
    for (const f of faceCards15(o.card)) {
      if (!faceZoneOk15(state, player, o, f)) continue;
      const land = /\bLand\b/.test(f.card.typeLine);
      swapFace15(o, f);
      let ok = false;
      try {
        ok = land ? playableLands(state, player).includes(o) : castableCards(state, player).includes(o) || (f.kind === 'aftermath' && faceCastableFromGrave15(state, player, o));
      } finally {
        restoreFace15(o);
      }
      if (ok) out.push({ obj: o, face: f.face, card: f.card, kind: f.kind, land });
    }
  }
  return out;
}

/** Aftermath: la metà destra si lancia dal cimitero come una magia normale. */
function faceCastableFromGrave15(state: GameState, player: PlayerId, o: CardObject): boolean {
  const p = state.players[player];
  if (!p.graveyard.includes(o)) return false;
  const sorcery = isSorcerySpeed(state, player);
  if (!sorcery && !(canRespond(state, player) && isInstantSpeed(o))) return false;
  return isPlayable(o.card) && !!planCast(state, player, o) && hasAllTargets(state, player, o);
}

function castFace15(state: GameState, player: PlayerId, action: CastAction15) {
  const p = state.players[player];
  const o = [...p.hand, ...p.graveyard].find((c) => c.id === action.card);
  const f = o && faceCards15(o.card).find((x) => x.face === action.face15);
  if (!o || !f || !faceZoneOk15(state, player, o, f)) throw new IllegalAction('Non puoi lanciare questa faccia adesso.');
  swapFace15(o, f);
  try {
    const ok = castableCards(state, player).includes(o) || (f.kind === 'aftermath' && faceCastableFromGrave15(state, player, o));
    if (!ok) throw new IllegalAction(`Non puoi lanciare ${f.card.name} adesso.`);
    castSpell(state, player, o, action.targets ?? [], action.mode, castChoices15(action));
  } catch (e) {
    if (p.hand.includes(o) || p.graveyard.includes(o)) restoreFace15(o);
    throw e;
  }
}

function playFace15(state: GameState, player: PlayerId, id: number, face: number, payLife?: boolean) {
  const p = state.players[player];
  const o = p.hand.find((c) => c.id === id);
  const f = o && faceCards15(o.card).find((x) => x.face === face);
  if (!o || !f || !/\bLand\b/.test(f.card.typeLine)) throw new IllegalAction('Non puoi giocare questa faccia.');
  swapFace15(o, f);
  if (!playableLands(state, player).includes(o)) {
    restoreFace15(o);
    throw new IllegalAction('Non puoi giocare questa terra adesso.');
  }
  p.hand.splice(p.hand.indexOf(o), 1);
  p.landsPlayed++;
  log(state, `${p.name} gioca ${f.card.name}.`, player);
  enterBattlefield(state, o, player, payLife);
}

/** Valuta qualcosa con la carta girata su una sua faccia (per l'IA e l'interfaccia). */
export function withFace15<T>(o: CardObject, face: number, fn: () => T): T {
  const f = faceCards15(o.card).find((x) => x.face === face);
  if (!f || o.x11?.faceOrig15) return fn();
  swapFace15(o, f);
  try {
    return fn();
  } finally {
    restoreFace15(o);
  }
}

/** Condizioni delle statiche su sé stessa (Metalcraft, Soglia, Delirio, nel tuo turno, mentre attacca). */
function condSelf15(state: GameState, w: Permanent, cond: string): boolean {
  const p = state.players[w.controller];
  switch (cond) {
    case 'metalcraft':
      return state.battlefield.filter((x) => x.controller === w.controller && isType(x.obj, 'Artifact')).length >= 3;
    case 'threshold':
      return p.graveyard.length >= 7;
    case 'delirium': {
      const types = new Set<string>();
      for (const o of p.graveyard) for (const t of ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery']) if (isType(o, t)) types.add(t);
      return types.size >= 4;
    }
    case 'yourTurn':
      return state.active === w.controller;
    case 'attacking':
      return state.attacks.some((a) => a.attacker === w.obj.id);
    case 'blocking':
      return state.blocks.some((b) => b.blocker === w.obj.id);
    case 'life30':
      return p.life >= 30;
  }
  if (cond.startsWith('g18:')) return gate9Open(state, w.controller, cond.slice(4), w);
  return false;
}

/** "Non può attaccare (o bloccare) da sola": l'umano riceve un errore, l'IA toglie la creatura. */
export function alone15(state: GameState, player: PlayerId, ids: number[], what: 'attack' | 'block'): number[] {
  if (ids.length !== 1) return ids;
  const x = findPerm(state, ids[0]);
  const f = x && F15(x.obj)?.alone15;
  if (!x || !f || (f !== 'attack or block' && f !== what)) return ids;
  if (state.players[player].isHuman) throw new IllegalAction(`${nm(state, x.obj)} non può ${what === 'attack' ? 'attaccare' : 'bloccare'} da sola.`);
  return [];
}

// ————— Ondata 16: forme generali —————

/** L'ultimo bersaglio dell'effetto precedente (per "it" / "that creature"). */
export let LAST16: TargetRef | undefined;

/** Chi controllava i bersagli quando l'effetto è iniziato ("its controller" dopo una distruzione o una contromagia). */
export const CTL16 = new Map<string, PlayerId>();
function note16(state: GameState, t: TargetRef | undefined) {
  if (!t) return;
  if (t.kind === 'perm') {
    const x = findPerm(state, t.id);
    if (x) CTL16.set(`perm:${t.id}`, x.controller);
    if (x && isCreature(x.obj)) LKI17.set(t.id, { p: power(x), t: toughness(x) });
    if (LKI17.size > 300) LKI17.clear();
  } else if (t.kind === 'stack') {
    const it = state.stack.find((s) => s.id === t.id);
    if (it) CTL16.set(`stack:${t.id}`, it.controller);
    if (it) STACKOBJ17.set(t.id, it.source);
    if (STACKOBJ17.size > 300) STACKOBJ17.clear();
  }
  if (CTL16.size > 500) CTL16.clear();
}

const COLOR16: Record<string, Color> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
let CHCOL23: Color | undefined;

/** Confronta una carta con una descrizione a parole ("red", "historic", "Spirit or Arcane", "creature with mana value 4 or greater"). */
export function castSpec16(o: CardObject, spec: string): boolean {
  let s = spec.trim();
  // "noncreature, nonland card": qui la virgola è una "e", non una "o".
  if (s.includes(', non')) s = s.replace(/\b(non-?[A-Za-z]+), (?=non)/g, '$1 ');
  // Ondata 20: "with deathtouch", "without flying", "with a +1/+1 counter on it".
  const sf = SUF20.exec(` ${s}`);
  if (sf) {
    s = s.slice(0, s.length - sf[0].length + 1).trim();
    const t = sf[0].trim();
    const kw = /^with(out)? (.+)$/.exec(t);
    if (!/counters? on/.test(t) && kw) {
      if (hasKw(o, kw[2] as Keyword) === !!kw[1]) return false;
    } else {
      const x = ST11 ? findPerm(ST11, o.id) : undefined;
      // Una creatura appena morta: i segnalini che aveva.
      const was = x ? undefined : (o.x11?.ctrL29 as [string, number][] | undefined);
      const has = (k: string) => (was?.find(([n]) => n === k)?.[1] ?? 0);
      const c = x?.counters ?? has('+1/+1') - has('-1/-1');
      if (was?.length && !/[+-]1\/[+-]1/.test(t)) return !s || castSpec16(o, s);
      const ok = /\+1\/\+1/.test(t) ? c > 0 : /-1\/-1/.test(t) ? c < 0 : c !== 0 || Object.values(x?.named ?? {}).some((v) => v > 0) || (x?.loyalty ?? 0) > 0;
      if (!ok) return false;
    }
  }
  const mv = / with (mana value|power|toughness) (\d+) or (greater|less)$/.exec(` ${s}`);
  if (mv) {
    s = s.slice(0, Math.max(0, s.length - mv[0].length + 1)).trim();
    // Sul campo contano la forza e la costituzione di adesso, non quelle stampate.
    const bf = mv[1] !== 'mana value' && ST11 && isCreature(o) ? findPerm(ST11, o.id) : undefined;
    const v = mv[1] === 'mana value' ? cmcOf(o) : bf ? (mv[1] === 'power' ? power(bf) : toughness(bf)) : pt(mv[1] === 'power' ? o.card.power : o.card.toughness);
    if (mv[3] === 'greater' ? v < Number(mv[2]) : v > Number(mv[2])) return false;
  }
  if (!s) return true;
  const word = (w: string): boolean => {
    const cs = colorsOf(o);
    if (COLOR16[w]) return cs.includes(COLOR16[w]);
    if (w === 'chcol23') return !!CHCOL23 && cs.includes(CHCOL23);
    switch (w) {
      case 'multicolored': return cs.length > 1;
      case 'monocolored': return cs.length === 1;
      case 'colorless': return cs.length === 0;
      case 'nonwhite': case 'nonblue': case 'nonblack': case 'nonred': case 'nongreen': return !cs.includes(COLOR16[w.slice(3)]);
      case 'historic': return isType(o, 'Artifact') || isType(o, 'Legendary') || hasSubtype(o, 'Saga');
      case 'creature': return isCreature(o) || isType(o, 'Creature');
      case 'noncreature': return !isType(o, 'Creature');
      case 'nonartifact': return !isType(o, 'Artifact');
      case 'nonenchantment': return !isType(o, 'Enchantment');
      case 'nonland': return !isLand(o);
      case 'nonbasic': return !isType(o, 'Basic');
      case 'nonlegendary': return !isType(o, 'Legendary');
      case 'nonsnow': return !isType(o, 'Snow');
      case 'nonattacking': return !ST11?.attacks.some((a) => a.attacker === o.id);
      case 'unenchanted': return !word('enchanted');
      case 'nonoutlaw': return !word('outlaw');
      case 'uncountered': case 'unplussed': {
        const x = ST11 ? findPerm(ST11, o.id) : undefined;
        return !x || (w === 'unplussed' ? (x.counters ?? 0) <= 0 : !(x.counters ?? 0) && !(x.loyalty ?? 0) && !Object.values(x.named ?? {}).some((v) => v > 0));
      }
      case 'nonblocking': return !ST11?.blocks.some((b) => b.blocker === o.id);
      case 'nonhistoric': return !(isType(o, 'Artifact') || isType(o, 'Legendary') || hasSubtype(o, 'Saga'));
      case 'nonplaneswalker': return !isType(o, 'Planeswalker');
      case 'permanent': return !isType(o, 'Instant') && !isType(o, 'Sorcery');
      case 'token': return !!(o.token || o.isToken);
      case 'nontoken': return !(o.token || o.isToken);
      case 'kindred': return isType(o, 'Kindred') || isType(o, 'Tribal');
      case 'modified': {
        const x = ST11 ? findPerm(ST11, o.id) : undefined;
        return !!x && ((x.counters ?? 0) !== 0 || Object.values(x.named ?? {}).some((v) => v > 0) || ST11!.battlefield.some((a) => a.attachedTo === x.obj.id && a.controller === x.controller && (isType(a.obj, 'Equipment') || isType(a.obj, 'Aura'))));
      }
      case 'commander': return !!o.isCommander;
      // Ondata 22.
      case 'face-down': return !!o.faceDown;
      case 'double-faced': return !!(o.card.faces && o.card.faces.length > 1);
      case 'transformed': return !!o.front;
      case 'nonbattle': return !isType(o, 'Battle');
      case 'colorles': return cs.length === 0;
      case 'stickered': return false;
      case 'goaded': case 'equipped': case 'enchanted': case 'blocked': case 'unblocked': case 'suspected': {
        const x = ST11 ? findPerm(ST11, o.id) : undefined;
        if (!x || !ST11) return false;
        if (w === 'goaded') return !!x.x11?.goad || goadBy23(ST11, x) !== undefined;
        if (w === 'suspected') return !!x.x11?.susp21;
        if (w === 'equipped' || w === 'enchanted') return ST11.battlefield.some((a) => a.attachedTo === x.obj.id && (w === 'equipped' ? isType(a.obj, 'Equipment') : hasSubtype(a.obj, 'Aura')));
        const atk = ST11.attacks.some((a) => a.attacker === x.obj.id);
        const bl = ST11.blocks.some((b) => b.attacker === x.obj.id);
        return w === 'blocked' ? atk && bl : atk && !bl;
      }
      case 'outlaw': return ['Assassin', 'Mercenary', 'Pirate', 'Rogue', 'Warlock'].some((t) => hasSubtype(o, t));
      // Ondata 20: stato del permanente.
      case 'attacking': return !!ST11?.attacks.some((a) => a.attacker === o.id);
      case 'blocking': return !!ST11?.blocks.some((b) => b.blocker === o.id);
      case 'tapped': case 'untapped': {
        const x = ST11 ? findPerm(ST11, o.id) : undefined;
        return !!x && x.tapped === (w === 'tapped');
      }
      default:
        if (/^non-[A-Z][a-z]+$/.test(w)) return !hasSubtype(o, w.slice(4));
        if (/^[A-Z]/.test(w)) return hasSubtype(o, w) || isType(o, w);
        return isType(o, w.charAt(0).toUpperCase() + w.slice(1));
    }
  };
  return s.split(/,? or |, |,? and\/or /).some((alt) => alt.trim().split(' ').every(word));
}

/** I filtri nuovi delle abilità che guardano altri oggetti. */
function watch16(state: GameState, w: { obj: CardObject; controller: PlayerId }, t: Trigger, event: TriggerEvent, subject: { obj: CardObject; controller: PlayerId }): boolean {
  const f = t.filter?.w16;
  if (!f) return true;
  if (f.spec && !castSpec16(subject.obj, f.spec)) return false;
  if (f.firstSp23) { const v = st11(state)[`cl23:${subject.controller}`] as { t: number; o: CardObject[] } | undefined; if ((v?.t === state.turn ? v.o.filter((x) => castSpec16(x, f.firstSp23!)).length : 0) !== 1) return false; }
  if (f.targetsMe) {
    const it = state.stack.find((s) => s.kind === 'spell' && s.source === subject.obj);
    if (!it?.targets?.some((x) => x.kind === 'perm' && x.id === w.obj.id)) return false;
  }
  if (f.oppTurn18 && state.active === w.controller) return false;
  if (f.x21 && !/\{X\}/.test(subject.obj.card.manaCost ?? '')) return false;
  if (f.firstIS21) {
    const v = st11(state)[`is21:${subject.controller}`] as { t: number; n: number } | undefined;
    if (!(isType(subject.obj, 'Instant') || isType(subject.obj, 'Sorcery')) || !v || v.t !== state.turn || v.n !== f.firstIS21) return false;
  }
  if (f.kw21 && !new RegExp(`(?:^|\\n)${f.kw21.charAt(0).toUpperCase() + f.kw21.slice(1)}\\b`).test(subject.obj.card.oracleText ?? '') && !(f.kw21 === 'flashback' && isFlashbackCast(state, subject.obj))) return false;
  if (f.adv21 && subject.obj.card.layout !== 'adventure') return false;
  if (f.tm21) {
    const it = state.stack.find((s) => s.kind === 'spell' && s.source === subject.obj);
    if (!it?.targets?.some((x) => { if (x.kind !== 'perm') return false; const y = findPerm(state, x.id); return !!y && y.controller === w.controller && permSpec18(y, f.tm21!); })) return false;
  }
  if (f.tm23) {
    const [who, only, spec] = f.tm23.split('|');
    const it = state.stack.find((s) => s.kind === 'spell' && s.source === subject.obj);
    const ok = (x: TargetRef) => {
      if (spec === 'player') return x.kind === 'player';
      if (x.kind !== 'perm') return false;
      const y = findPerm(state, x.id);
      if (!y) return false;
      if (who === 'self') return y.obj.id === w.obj.id;
      if (who === 'you' && y.controller !== w.controller) return false;
      if (who === 'opp' && y.controller === w.controller) return false;
      return spec === 'nonland permanent' ? !isType(y.obj, 'Land') : permSpec18(y, spec);
    };
    const ts = it?.targets ?? [];
    if (!ts.length || (only === '1' ? !ts.every(ok) : !ts.some(ok))) return false;
  }
  if (f.kicked18 && !subject.obj.kicked) return false;
  if (f.chosenColor20) {
    const cc = (w as Permanent).chosenColor;
    if (!cc || !(subject.obj.card.colors as string[]).includes(cc)) return false;
  }
  if (f.myTurn18 && state.active !== w.controller) return false;
  if (f.nth20 && (state.castsThisTurn?.[subject.controller] ?? 0) !== f.nth20) return false;
  if (f.fromGy20 && !bag(subject.obj).fromGy20) return false;
  if (f.from21 && (f.from21 === 'nothand' ? bag(subject.obj).from21 === 'hand' : bag(subject.obj).from21 !== f.from21)) return false;
  if (f.expend20 && !(EXP20 && EXP20.prev < f.expend20 && f.expend20 <= EXP20.now)) return false;
  if (f.firstGain20 && (st11(state)[`glc20:${subject.controller}`] as { n: number } | undefined)?.n !== 1) return false;
  if (f.firstOppTurn) {
    if (state.active === w.controller) return false;
    const s = st11(state);
    const k = `first16:${w.controller}`;
    if (s[k] === state.turn) return false;
    s[k] = state.turn;
  }
  return true;
}

/** "Una sola volta per turno": true se si può innescare (e lo segna). */
function once16(state: GameState, obj: CardObject, t: Trigger): boolean {
  if (!t.once16 && !t.filter?.once) return true;
  const k = `once16:${t.text}`;
  if (bag(obj)[k] === state.turn) return false;
  bag(obj)[k] = state.turn;
  return true;
}

/** Danni: "quando infligge danno", "quando subisce danno". */
function dmg16(state: GameState, source: CardObject, target: TargetRef, n: number) {
  if (n <= 0) return;
  AMT17 = n;
  try {
    dmg16b(state, source, target, n);
  } finally {
    AMT17 = undefined;
  }
}
function dmg16b(state: GameState, source: CardObject, target: TargetRef, n: number) {
  const sp = findPerm(state, source.id);
  if (target.kind === 'player') plDealt21(state, source, sp?.controller ?? (state.stack.find((i) => i.source?.id === source.id)?.controller ?? source.owner), target.id);
  if (sp) {
    const att = state.battlefield.filter((a) => a.attachedTo === sp.obj.id);
    fireTriggers(state, 'enchDmg20', att);
    if (COMBAT_DMG) fireTriggers(state, 'enchCDmg20', att);
    if (target.kind === 'player') fireTriggers(state, 'enchDmgP22', att, undefined, target.id);
    fireTriggers(state, 'dmgAny16', [sp]);
    if (COMBAT_DMG) fireTriggers(state, 'dmgCombat16', [sp]);
    if (target.kind === 'player') {
      fireTriggers(state, 'dmgPlayer16', [sp], undefined, target.id);
      if (target.id !== sp.controller) fireTriggers(state, 'dmgOpp16', [sp], undefined, target.id);
    }
  }
  if (target.kind === 'perm') {
    const tp = findPerm(state, target.id);
    if (tp) fireTriggers(state, 'dealt16', [tp]);
    if (tp && COMBAT_DMG) fireTriggers(state, 'dealtC21', [tp]);
    if (tp && isCreature(tp.obj)) fireWatchers(state, 'crDealt22', tp, undefined, undefined, AMT17);
    if (tp) fireTriggers(state, 'eqDealt21', state.battlefield.filter((a) => a.attachedTo === tp.obj.id && hasSubtype(a.obj, 'Equipment')));
    if (sp && tp && COMBAT_DMG && isCreature(tp.obj)) pairTrig17(state, sp, 'dmgCreature17', tp);
    if (sp && tp && isCreature(tp.obj)) pairTrig17(state, sp, 'dmgAnyCr18', tp);
    if (sp && tp && isCreature(tp.obj)) for (const w of state.battlefield) if (w.controller === sp.controller) for (const t of scriptFor(w.obj.card).triggers) {
      if (t.event !== 'yourDmgCr26' || (t.filter?.w16?.spec && !castSpec16(sp.obj, t.filter.w16.spec)) || !once16(state, w.obj, t)) continue;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, subject: sp.obj.id, subjectPlayer: sp.controller, ...(!t.supported && { unsupported: true }) });
    }
    if (tp) fireTriggers(state, 'enchDealt18', state.battlefield.filter((a) => a.attachedTo === tp.obj.id && hasSubtype(a.obj, 'Aura')));
    if (sp && COMBAT_DMG && tp && isType(tp.obj, 'Planeswalker')) fireTriggers(state, 'dmgPw18', [sp], undefined, tp.controller);
  }
}

/** Uscita dal campo: "quando lascia il campo", "quando la creatura incantata muore". */
function leave16(state: GameState, perm: Permanent, to: 'graveyard' | 'exile' | 'hand') {
  LKI18.set(perm.obj.id, { p: power(perm), t: toughness(perm), c: perm.counters ?? 0, ctl: perm.controller });
  if (LKI18.size > 300) LKI18.delete(LKI18.keys().next().value!);
  if (to === 'graveyard' && isCreature(perm.obj)) {
    const s = st11(state);
    s.diedN20 = s.diedTurn16 === state.turn ? Number(s.diedN20 ?? 0) + 1 : 1;
    s.diedTurn16 = state.turn;
    // Ondata 23: le creature morte in questo turno (per "the number of Zubera that died this turn").
    const dl = s.died23 as { t: number; l: { o: CardObject; ctl: PlayerId }[] } | undefined;
    s.died23 = { t: state.turn, l: [...(dl?.t === state.turn ? dl.l : []), { o: perm.obj, ctl: perm.controller }] };
  }
  fireTriggers(state, 'leaves16', [perm]);
  bag(perm.obj).exwL29 = perm.x11?.exw25;
  if (perm.x11?.cr30 !== undefined) bag(perm.obj).cr30 = perm.x11.cr30;
  bag(perm.obj).ctrL29 = allCtr29(perm);
  bag(perm.obj).attL31 = perm.attachedTo;
  bag(perm.obj).attL31l = state.battlefield.filter((x) => x.attachedTo === perm.obj.id).map((x) => x.obj.id);
  notePerm(state, 'leave', perm, { f: to });
  fireWatchers(state, 'permLeaves20', perm);
  fireTriggers(state, 'enchLeaves20', state.battlefield.filter((a) => a.attachedTo === perm.obj.id && isType(a.obj, 'Aura')));
  if (to === 'graveyard' && isCreature(perm.obj)) fireTriggers(state, 'enchDies16', state.battlefield.filter((a) => a.attachedTo === perm.obj.id && isType(a.obj, 'Aura')));
  if (perm.obj.x11) {
    delete perm.obj.x11.anim17;
    delete perm.obj.x11.cast;
    delete perm.obj.x11.fromHand;
    delete perm.obj.x11.lock21;
    delete perm.obj.x11.lt21;
  }
  if (to === 'graveyard' && isCreature(perm.obj)) st11(state)[`dm18:${perm.controller}`] = state.turn;
  if (!isLand(perm.obj)) st11(state).nl18 = state.turn;
}

/** Ciclo e scarto. */
export function cycled16(state: GameState, player: PlayerId, o: CardObject) {
  fireTriggers(state, 'cycled16', [{ obj: o, controller: player } as Permanent]);
  fireWatchers(state, 'cycleAny16', { obj: o, controller: player });
  fireWatchers(state, 'discard16', { obj: o, controller: player });
}
export function discard16(state: GameState, player: PlayerId, o: CardObject) {
  fireWatchers(state, 'discard16', { obj: o, controller: player });
  fireTriggers(state, 'selfDisc21', [{ obj: o, controller: player } as Permanent]);
  if (IN_RES21 && ITEM21 && ITEM21.controller !== player) fireTriggers(state, 'oppDisc21', [{ obj: o, controller: player } as Permanent], undefined, ITEM21.controller);
}

/** Attacchi: "quando attacchi", "attacca da sola". */
function attack16(state: GameState, attacks: Attack[]) {
  if (!attacks.length) return;
  for (const a of attacks) {
    const x = findPerm(state, a.attacker);
    if (x) bag(x).att17 = state.turn;
    if (x?.obj.x11?.decayed19) bag(x.obj).decAtk19 = state.turn;
  }
  const pl = state.active;
  st11(state)[`raid18:${pl}`] = state.turn;
  { const s21 = st11(state); const prev = s21.atkN21 as { t: number; n: number } | undefined; s21.atkN21 = { t: state.turn, n: (prev?.t === state.turn ? prev.n : 0) + attacks.length }; s21.atkTurn21 = [...(prev?.t === state.turn ? ((s21.atkTurn21 ?? []) as number[]) : []), ...attacks.map((a) => a.attacker)]; }
  attacksYou18(state, attacks);
  // Ondata 21: inneschi su qualsiasi attacco ("Whenever one or more creatures attack [you]", "enchanted player is attacked").
  for (const w of state.battlefield.filter((x) => !x.obj.token)) {
    for (const t of scriptFor(w.obj.card).triggers) {
      if (t.event === 'atkEach22') {
        const f2 = t.filter?.w16 ?? {};
        if (f2.plAtk23) {
          const seen = new Set<string>();
          for (const a of attacks) {
            const ap = findPerm(state, a.attacker);
            if (!ap || a.defender === w.controller || a.planeswalker !== undefined || seen.has(`${ap.controller}:${a.defender}`)) continue;
            seen.add(`${ap.controller}:${a.defender}`);
            if (t.gate9 && !gate9Open(state, w.controller, t.gate9, w)) continue;
            pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects.map((e) => (e.kind === 'c9' && e.id === 'ellie23' ? { ...e, n: a.defender } : e)), text: t.text, subject: ap.obj.id, subjectPlayer: ap.controller, ...(!t.supported && { unsupported: true }) });
          }
          continue;
        }
        for (const a of attacks) {
          const ap = findPerm(state, a.attacker);
          if (!ap || (f2.atkEp21 ? a.defender !== w.enchantedPlayer : a.defender === w.controller) || (a.planeswalker !== undefined && f2.atkEp21)) continue;
          if (f2.spec && !castSpec16(ap.obj, f2.spec)) continue;
          if (t.filter?.whose === 'opponent' && ap.controller === w.controller) continue;
          if (t.gate9 && !gate9Open(state, w.controller, t.gate9, w)) continue;
          pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, subject: ap.obj.id, subjectPlayer: ap.controller, ...(t.modal && { modal: t.modal }), ...(!t.supported && { unsupported: true }) });
        }
        continue;
      }
      if (t.event !== 'anyAttack21') continue;
      const f = t.filter?.w16 ?? {};
      const mine = attacks.filter((a) => (f.atkYou21 ? a.defender === w.controller && !a.planeswalker : f.atkEp21 ? a.defender === w.enchantedPlayer : true) && (!f.spec || castSpec16(findPerm(state, a.attacker)?.obj ?? ({} as CardObject), f.spec)));
      if (f.atkOpp21 && pl === w.controller) continue;
      if (!mine.length || mine.length < (f.attackN ?? 1) || !once16(state, w.obj, t)) continue;
      if (t.gate9 && !gate9Open(state, w.controller, t.gate9, w)) continue;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, subjectPlayer: pl, ...(t.modal && { modal: t.modal }), ...(!t.supported && { unsupported: true }) });
    }
  }
  note(state, { e: 'youAtk', p: pl, n: attacks.length });
  for (const a of attacks) ((st11(state).atkMe30 ??= {}) as Record<string, number>)[`${pl}>${a.defender}`] = state.turn;
  const ws = [...state.battlefield.filter((x) => x.controller === pl && !x.obj.token), ...graveWatchers17(state).filter((x) => x.controller === pl)];
  const cmd29 = cmdWatchers29(state).filter((x) => x.controller === pl);
  for (const w of [...ws, ...cmd29]) {
    for (const t of scriptFor(w.obj.card).triggers) {
      if (cmd29.includes(w) && !/in the command zone/.test(t.text)) continue;
      if (!graveOnly17(state, w.obj, t)) continue;
      if (t.event === 'youAttack16') {
        if (t.filter?.w16?.gate18 && !gate9Open(state, pl, t.filter.w16.gate18, w)) continue;
        const sp21 = t.filter?.w16?.spec;
        if ((sp21 ? attacks.filter((a) => castSpec16(findPerm(state, a.attacker)?.obj ?? ({ card: {} } as CardObject), sp21)).length : attacks.length) < (t.filter?.w16?.attackN ?? 1) || !once16(state, w.obj, t)) continue;
        pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: pl, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), ...(!t.supported && { unsupported: true }) });
      }
      if (t.event === 'alone16' && attacks.length === 1) {
        const a = findPerm(state, attacks[0].attacker);
        if (!a || a.controller !== pl) continue;
        if (t.filter?.w16?.self18 && a.obj !== w.obj) continue;
        if (t.filter?.w16?.eq21 && w.attachedTo !== a.obj.id) continue;
        if (t.filter?.w16?.spec && !castSpec16(a.obj, t.filter.w16.spec)) continue;
        if (t.gate9 && !gate9Open(state, pl, t.gate9, w)) continue;
        pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: pl, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), subject: a.obj.id });
      }
    }
  }
}

/** Mantenimento del controllore della creatura incantata. */
function upkeep16(state: GameState, player: PlayerId) {
  fireTriggers(state, 'enchUpkeep16', state.battlefield.filter((a) => {
    if (a.attachedTo === undefined) return false;
    const h = findPerm(state, a.attachedTo);
    return !!h && h.controller === player;
  }));
}

/** Segnalini +1/+1 messi su un permanente (controllati a ogni passaggio). */
function counters16(state: GameState) {
  // Ondata 21: "Whenever you put one or more +1/+1 counters on a creature you control".
  const any21 = state.battlefield.some((w) => !w.obj.token && scriptFor(w.obj.card).triggers.some((t) => t.event === 'ctrOn21'));
  for (const x of state.battlefield) {
    const now = x.counters ?? 0;
    const b = x.obj.x11?.c21 as number | undefined;
    if (!any21) {
      if (b !== undefined) delete x.obj.x11!.c21;
      continue;
    }
    if (b === now) continue;
    bag(x.obj).c21 = now;
    if (b !== undefined && now > b && isCreature(x.obj)) fireWatchers(state, 'ctrOn21', x, undefined, undefined, now - b);
  }
  // Ondata 24: "When the fifth plan counter is put on ~".
  for (const x of state.battlefield) if (!x.obj.token && scriptFor(x.obj.card).triggers.some((t) => t.event === 'ctrNth24')) fireTriggers(state, 'ctrNth24', [x]);
  // Ondata 23: segnalini di qualsiasi tipo ("Whenever a counter is put on a creature you control", "… on ~").
  const any23 = state.battlefield.some((w) => !w.obj.token && scriptFor(w.obj.card).triggers.some((t) => t.event === 'ctrAny23' || t.event === 'ctrSelf23'));
  if (any23) {
    for (const x of state.battlefield) {
      const now = Math.abs(x.counters ?? 0) + Object.values(x.named ?? {}).reduce((t: number, n) => t + Math.max(0, Number(n) || 0), 0) + (x.obj.charge ?? 0);
      const b = x.obj.x11?.c23 as number | undefined;
      if (b === now) continue;
      bag(x.obj).c23 = now;
      if (b === undefined || now <= b) continue;
      if (isCreature(x.obj)) fireWatchers(state, 'ctrAny23', x);
      if (!x.obj.token && scriptFor(x.obj.card).triggers.some((t) => t.event === 'ctrSelf23')) fireTriggers(state, 'ctrSelf23', [x]);
    }
  }
  for (const x of state.battlefield) {
    if (x.obj.token) continue;
    const now = x.counters ?? 0;
    const b = x.obj.x11?.c16 as number | undefined;
    if (b === undefined || now !== b) {
      if (scriptFor(x.obj.card).triggers.some((t) => t.event === 'counters16')) {
        bag(x.obj).c16 = now;
        if (now > (b ?? 0)) fireTriggers(state, 'counters16', [x]);
      } else if (x.obj.x11 && b !== undefined) delete x.obj.x11.c16;
    }
  }
}

/** Restrizioni e parole chiave tolte fino a fine turno. */
function statics16(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const x of state.battlefield) {
    const r = x.obj.x11?.r16 as { turn: number; what: string[] } | undefined;
    if (!r) continue;
    if (r.turn !== state.turn) {
      delete x.obj.x11!.r16;
      continue;
    }
    const b: EquipBonus = { power: 0, toughness: 0, keywords: [] };
    for (const w of r.what) {
      if (w === 'block') b.cantBlock = true;
      else if (w === 'attack') b.cantAttack15 = true;
      else if (w === 'attack or block') b.cantAttackOrBlock = true;
      else if (w === 'mustAttack') b.goad15 = true;
      else if (w === 'unblockable') b.unblockable = true;
      else if (w.startsWith('lose:')) LOST11.set(x.obj.id, [...(LOST11.get(x.obj.id) ?? []), w.slice(5) as Keyword]);
    }
    add(x.obj.id, b);
  }
}
export function restrict16(state: GameState, x: Permanent, what: string) {
  const r = (bag(x.obj).r16 as { turn: number; what: string[] } | undefined) ?? { turn: state.turn, what: [] };
  if (r.turn !== state.turn) r.what = [];
  r.turn = state.turn;
  r.what.push(what);
  bag(x.obj).r16 = r;
  refreshAttachments(state);
}

/** Restrizioni nuove delle abilità attivate. */
function requires16(state: GameState, player: PlayerId, perm: Permanent, r: string, index: number): boolean {
  switch (r) {
    case 'upkeep16':
      return state.active === player && state.step === 'upkeep';
    case 'beforeAttack16':
      return state.active === player && (state.step === 'upkeep' || state.step === 'main1' || (state.step === 'attack' && !state.attacks.length));
    case 'combat16':
      return state.step === 'attack' || state.step === 'block';
    case 'threshold16':
      return state.players[player].graveyard.length >= 7;
    case 'died16':
      return st11(state).diedTurn16 === state.turn;
    case 'attacking16':
      return state.attacks.some((a) => a.attacker === perm.obj.id);
    case 'twice16':
    case 'thrice16': {
      const u = (bag(perm.obj).uses16 ?? {}) as Record<number, { turn: number; n: number }>;
      const k = u[index];
      return !k || k.turn !== state.turn || k.n < (r === 'twice16' ? 2 : 3);
    }
    default:
      if (r.startsWith('ctrl16:')) return state.battlefield.some((x) => x.controller === player && specMatches(x, filterSpec(`${r.slice(7)} you control`), player));
      return true;
  }
}
function used16(state: GameState, perm: Permanent, index: number) {
  const u = ((bag(perm.obj).uses16 ??= {}) as Record<number, { turn: number; n: number }>);
  const k = u[index];
  u[index] = k && k.turn === state.turn ? { turn: state.turn, n: k.n + 1 } : { turn: state.turn, n: 1 };
}

/** La creatura a cui è attaccata la fonte (Aura o Equipaggiamento). */
export function host16(state: GameState, source: CardObject): Permanent | undefined {
  const sp = findPerm(state, source.id);
  return sp?.attachedTo !== undefined ? findPerm(state, sp.attachedTo) : undefined;
}

/** "It" / "that creature": l'ultimo bersaglio, altrimenti la fonte stessa. */
export function itPerm16(state: GameState, source: CardObject, item?: StackItem): Permanent | undefined {
  const l = LAST16;
  if (l?.kind === 'perm') return findPerm(state, l.id);
  if (item?.subject !== undefined && item.subject !== source.id) return findPerm(state, item.subject);
  return findPerm(state, source.id);
}

const NAMED_IT16: Record<string, string> = { Powerstone: 'Pietra del potere', Map: 'Mappa', Lander: 'Approdo', Mutagen: 'Mutageno', Gold: 'Oro', Shard: 'Frammento', Junk: 'Cianfrusaglia' };

function resolveC16(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined, item: StackItem | undefined): boolean {
  const p = state.players[player];
  const tp = () => (target?.kind === 'perm' ? findPerm(state, target.id) : undefined);
  switch (e.id) {
    case 'tuck16': {
      const x = tp();
      if (!x) return true;
      const owner = state.players[x.obj.owner];
      removePermanent(state, x, 'hand');
      const i = owner.hand.indexOf(x.obj);
      if (i >= 0) {
        owner.hand.splice(i, 1);
        if (e.s === 'top') owner.library.unshift(x.obj);
        else if (e.s === 'second') owner.library.splice(Math.min(1, owner.library.length), 0, x.obj);
        else owner.library.push(x.obj);
        if (e.s === 'shuf') shuffle16(state, owner.library);
        log(state, `${x.obj.card.name} finisce ${e.s === 'top' ? 'in cima al' : 'in fondo al'} grimorio.`, player);
      }
      return true;
    }
    case 'restrict16': {
      const x = tp();
      if (x) restrict16(state, x, e.s ?? 'block');
      return true;
    }
    case 'freeze16':
    case 'freezeSame16': {
      const x = e.id === 'freeze16' ? tp() : itPerm16(state, source, item);
      if (x) bag(x).noUntap14 = true;
      return true;
    }
    case 'killAtt16': {
      const x = host16(state, source);
      if (!x) return true;
      if (e.s === 'Exile') removePermanent(state, x, 'exile');
      else destroy(state, x);
      return true;
    }
    case 'bolster16': {
      const mine = creaturesOf(state, player);
      if (!mine.length) return true;
      const low = Math.min(...mine.map((x) => toughness(x)));
      const cands = mine.filter((x) => toughness(x) === low);
      if (cands.length > 1 && p.isHuman) pickPerms11(state, player, source, 'bolster16', cands, `Rafforzare ${e.n}: su quale creatura metti i segnalini?`, 1, 1, [0], e.n);
      else {
        addPlusCounters(state, cands[0], e.n ?? 1);
        log(state, `Rafforzare ${e.n}: ${nm(state, cands[0].obj)} riceve ${e.n} segnalini +1/+1.`, player);
      }
      return true;
    }
    case 'ctrlSame16': {
      const l = LAST16;
      const ctl = l && l.kind !== 'player' ? CTL16.get(`${l.kind}:${l.id}`) ?? itPerm16(state, source, item)?.controller : itPerm16(state, source, item)?.controller;
      if (ctl === undefined) return true;
      doPlayer16(state, player, source, ctl, String(e.s), e.n ?? 1);
      return true;
    }
    case 'defending16': {
      const a = state.attacks.find((y) => y.attacker === source.id);
      const def = a?.defender;
      if (def === undefined) return true;
      doPlayer16(state, player, source, def, String(e.s), e.n ?? 1);
      return true;
    }
    case 'lookHand16': {
      const q = target?.kind === 'player' ? state.players[target.id] : undefined;
      if (q) log(state, `Mano di ${q.name}: ${q.hand.map((o) => o.card.name).join(', ') || 'vuota'}.`, player);
      return true;
    }
    case 'named16': {
      const kind = String(e.s);
      for (const t of makeToken(state, player, NAMED_IT16[kind] ?? kind, 0, 0, [], [], NAMED_TOKENS16[kind], { n: e.n ?? 1, artifact: kind })) if (e.m) t.tapped = true;
      log(state, `${p.name} crea ${e.n} ${NAMED_IT16[kind] ?? kind}.`, player);
      return true;
    }
    default:
      void item;
      return false;
  }
}

/** Un giocatore perde, guadagna, macina, pesca, scarta o sacrifica. */
function doPlayer16(state: GameState, player: PlayerId, source: CardObject, who: PlayerId, what: string, n: number) {
  const q = state.players[who];
  switch (what) {
    case 'loses':
      loseLife(state, q.id, n);
      lifeLost(state, who);
      log(state, `${q.name} perde ${n} punti vita.`, player);
      break;
    case 'gains':
      gainLife(state, who, n);
      break;
    case 'mills': {
      const milled = millCards(state, q, n);
      log(state, `${q.name} macina ${milled.length} carte.`, player);
      break;
    }
    case 'draws':
      drawCards(state, who, n);
      break;
    case 'discards':
      resolveEffects(state, player, source, [{ kind: 'playerDiscard', n, who: 'target' }], [{ kind: 'player', id: who }]);
      break;
    case 'sacrifices':
      resolveEffects(state, player, source, [{ kind: 'edict', who: 'target', n, filter: 'creature' }], [{ kind: 'player', id: who }]);
      break;
  }
}

export function shuffle16(state: GameState, cards: CardObject[]) {
  const r = rng(state);
  r.shuffle(cards);
  saveRng(state, r);
}

function resolveOpt16(state: GameState, player: PlayerId, c: Choice & { kind: 'opt' }, picks: number[], src: CardObject) {
  const p = state.players[player];
  const ids = (c.ids ?? []) as number[];
  const pickedIds = [...new Set(picks.map((i) => ids[i]).filter((v) => v !== undefined))];
  const why = String(c.why);
  if (why === 'bolster16') {
    const x = findPerm(state, pickedIds[0]);
    if (x) addPlusCounters(state, x, c.n ?? 1);
    return;
  }
  if (why === 'gr24s16') {
    const x = findPerm(state, pickedIds[0]);
    if (x) { log(state, `${state.players[player].name} sacrifica ${nm(state, x.obj)}.`, player); sacrifice(state, x); }
    grSac24(state, player, src, Number(src.x11?.gr24 ?? 0) + 1);
    return;
  }
  resolveOpt17(state, player, c, picks, src);
  void src;
}

// ————— Ondata 17 —————

/** La fonte dell'effetto che si sta risolvendo (per i conteggi "on ~"). */
let SRC17: CardObject | undefined;
/** L'oggetto in pila preso di mira (per "se viene neutralizzata così, esiliala"). */
const STACKOBJ17 = new Map<number, CardObject>();

/** Conteggi a parole dell'ondata 17 (vedi count17). */
function evalCount17(state: GameState, player: PlayerId, c: string): number {
  if (c.startsWith('k28|')) return eval28(state, player, c, SRC17);
  if (c.startsWith('k29|')) return evalCount29(state, player, c, SRC17);
  const parts = c.split('|');
  const p = state.players[player];
  if (parts[0] === 'perm') {
    const [, other, where, spec, kw] = parts;
    return state.battlefield.filter((x) => {
      if (where === 'you control' && x.controller !== player) return false;
      if ((where === 'your opponents control' || where === 'an opponent controls') && x.controller === player) return false;
      if (other && SRC17 && x.obj.id === SRC17.id) return false;
      if (kw && !hasKw(x.obj, kw as Keyword)) return false;
      return castSpec16(x.obj, spec);
    }).length;
  }
  if (parts[0] === 'zone') {
    const [, zone, spec] = parts;
    const cards = zone === 'your hand' ? p.hand : zone === 'your graveyard' ? p.graveyard : zone === 'all graveyards' ? state.players.flatMap((q) => q.graveyard) : opponents(state, player).flatMap((q) => q.graveyard);
    return cards.filter((o) => !spec || castSpec16(o, spec)).length;
  }
  if (parts[0] === 'ctr') {
    const x = SRC17 ? findPerm(state, SRC17.id) : undefined;
    if (!x) return 0;
    return parts[1] === '+1/+1' ? Math.max(0, x.counters ?? 0) : parts[1] === '-1/-1' ? Math.max(0, -(x.counters ?? 0)) : parts[1] === 'charge' ? chargeOf(x.obj) : parts[1] === 'age' ? (x.named?.age ?? 0) + (x.age ?? 0) : x.named?.[parts[1]] ?? 0;
  }
  if (parts[0] === 'att') {
    const x = SRC17 ? findPerm(state, SRC17.id) : undefined;
    if (!x) return 0;
    return state.battlefield.filter((a) => a.attachedTo === x.obj.id && (parts[1].includes('Aura') && isType(a.obj, 'Aura') || parts[1].includes('Equipment') && hasSubtype(a.obj, 'Equipment'))).length;
  }
  if (parts[0] === 'opps') return opponents(state, player).length;
  if (parts[0] === 'exp21') return Number((st11(state).exp21 as Record<string, number> | undefined)?.[player] ?? 0);
  return 0;
}

let DYN22 = false;
/** Forza dinamica, signori con filtro a parole. */
function statics17(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const src of state.battlefield) {
    if (src.obj.token) continue;
    const d = scriptFor(src.obj.card).x11?.dyn17 as string | undefined;
    if (!d) continue;
    const o = JSON.parse(d) as { who: string; p: number; t: number; cnt: string; kws: Keyword[]; g25?: number };
    if (o.g25 && !gateOpen(src.obj, { min: o.g25 })) continue;
    const prev = SRC17;
    SRC17 = src.obj;
    let n = 0;
    if (o.cnt.startsWith('c19:')) {
      // Ondata 22: conteggi generici (con protezione dalla ricorsione: forza/costituzione ricalcolano i bonus statici).
      if (!DYN22) { DYN22 = true; try { n = evalCount(state, src.controller, o.cnt); } finally { DYN22 = false; } }
    } else n = evalCount17(state, src.controller, o.cnt);
    SRC17 = prev;
    // Ondata 23: "<gruppo> you control get +1/+1 for each …".
    if (o.who === 'grp') {
      const g = o as unknown as { sp: string; oth?: boolean };
      for (const x of state.battlefield) if (x.controller === src.controller && isCreature(x.obj) && (!g.oth || x !== src) && castSpec16(x.obj, g.sp)) add(x.obj.id, { power: o.p * n, toughness: o.t * n, keywords: o.kws });
      continue;
    }
    const host = o.who === 'self' ? src : src.attachedTo !== undefined ? findPerm(state, src.attachedTo) : undefined;
    if (host) add(host.obj.id, { power: o.p * n, toughness: o.t * n, keywords: o.kws });
  }
}

/** Azioni rimandate alla fine del combattimento. */
function eoc17(state: GameState) {
  const s = st11(state);
  const list = (s.eoc17 ?? []) as { id: number; act: string; player: PlayerId }[];
  s.eoc17 = [];
  for (const it of list) {
    const x = findPerm(state, it.id);
    if (!x) continue;
    if (it.act === 'destroy') destroy(state, x);
    else if (it.act === 'exile') removePermanent(state, x, 'exile');
    else if (it.act === 'sac') sacrifice(state, x);
    else if (it.act === 'bounce') removePermanent(state, x, 'hand');
    else if (it.act === 'tap') x.tapped = true;
    else if (it.act === 'untap') x.tapped = false;
    else if (it.act === 'rmCtr22') { if ((x.counters ?? 0) > 0) x.counters = (x.counters ?? 0) - 1; }
    else if (it.act === 'mCtr22') minus28(state, x, 1, actor28());
    else if (it.act === 'pCtr22') addPlusCounters(state, x, 1);
  }
}
function endLater17(state: GameState, player: PlayerId) {
  const s = st11(state);
  const ret = (s.ret17 ?? []) as { id: number; ctl: PlayerId; turn: number; step: string; gy29?: boolean; tap29?: boolean }[];
  s.ret17 = ret.filter((r) => r.turn === state.turn && r.step === 'end');
  for (const r of ret.filter((x) => !(x.turn === state.turn && x.step === 'end'))) {
    const owner = state.players.find((q) => q.exile.some((o) => o.id === r.id) || (r.gy29 && q.graveyard.some((o) => o.id === r.id)));
    const o = owner?.exile.find((x) => x.id === r.id) ?? owner?.graveyard.find((x) => x.id === r.id);
    if (!owner || !o) continue;
    const z29 = owner.exile.includes(o) ? owner.exile : owner.graveyard;
    z29.splice(z29.indexOf(o), 1);
    const back29 = enterBattlefield(state, o, r.ctl === -1 ? owner.id : r.ctl);
    if (r.tap29) back29.tapped = true;
    log(state, `${o.card.name} torna sul campo.`, player);
  }
  const list = (s.end17 ?? []) as { id: number; act: string; player: PlayerId }[];
  s.end17 = list.filter((x) => x.player !== player);
  for (const it of list.filter((x) => x.player === player)) {
    const x = findPerm(state, it.id);
    if (!x) continue;
    if (it.act === 'exile') removePermanent(state, x, 'exile');
    else if (it.act === 'destroy') destroy(state, x);
    else if (it.act === 'bounce') removePermanent(state, x, 'hand');
    else sacrifice(state, x);
  }
}

/** Le carte nel cimitero con un innesco che le riporta indietro (funziona dal cimitero). */
export function graveWatchers17(state: GameState): Permanent[] {
  const out: Permanent[] = [];
  for (const q of state.players) {
    if (q.lost) continue;
    for (const o of q.graveyard) if (graveTrig17(o.card)) out.push({ obj: o, controller: q.id, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
  }
  return out;
}
function graveTrig17(card: Card): boolean {
  return scriptFor(card).triggers.some((t) => gs22(t.effects));
}
/** Ondata 22: l'effetto riporta la carta dal cimitero (anche dentro "You may pay … If you do"). */
function gs22(effects: Effect[]): boolean {
  return effects.some((e) => e.kind === 'c9' && (e.id === 'graveSelf17' || e.id === 'recover21' || e.id === 'gyOk31' || (e.id === 'back29' && /"fromGy"/.test(String(e.s))) || (!!e.inner && gs22(e.inner))));
}
/** Dal cimitero valgono solo le abilità che la riportano indietro. */
export function graveOnly17(state: GameState, obj: CardObject, t: Trigger): boolean {
  const inGrave = state.players.some((q) => q.graveyard.includes(obj));
  return !inGrave || gs22(t.effects);
}

/** "That creature" / "it": il bersaglio precedente, l'oggetto dell'innesco, l'ospite o la fonte. */
export function subj17(state: GameState, source: CardObject, item: StackItem | undefined, it: boolean): Permanent | undefined {
  const l = LAST16;
  if (l?.kind === 'perm') return findPerm(state, l.id);
  if (item?.subject !== undefined && item.subject !== source.id) {
    const x = findPerm(state, item.subject);
    if (x) return x;
  }
  if (!it) return undefined;
  return host16(state, source) ?? findPerm(state, source.id);
}

function resolveC17(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined, item: StackItem | undefined): boolean {
  const p = state.players[player];
  const tp = () => (target?.kind === 'perm' ? findPerm(state, target.id) : undefined);
  if (e.id.endsWith('18') || e.id.endsWith('19') || e.id.endsWith('20') || e.id.endsWith('21') || e.id.endsWith('22') || e.id.endsWith('23') || e.id.endsWith('24')) return resolveC18(state, player, source, e, target, item);
  switch (e.id) {
    case 'mayPay17':
      mayPay17(state, player, source, JSON.parse(String(e.s)) as MayCost17);
      return true;
    case 'retEnd17': {
      const l = LAST16;
      if (l?.kind !== 'perm') return true;
      const owner = state.players.find((q) => q.exile.some((o) => o.id === l.id));
      if (!owner) return true;
      const s = st11(state);
      (s.ret17 ??= []).push({ id: l.id, ctl: e.m === 1 ? player : -1, turn: state.turn, step: state.step });
      return true;
    }
    case 'gainLki17': {
      const l = LAST16;
      const lki = e.m === 1 ? LAST_SAC17 : l?.kind === 'perm' ? LKI17.get(l.id) : undefined;
      const x = l?.kind === 'perm' && e.m !== 1 ? findPerm(state, l.id) : undefined;
      const anyObj = l?.kind === 'perm' ? (x?.obj ?? state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand]).find((o) => o.id === l.id)) : undefined;
      const v = e.s === 'mv' ? anyObj?.card.cmc ?? 0 : x ? (e.s === 'power' ? power(x) : toughness(x)) : lki ? (e.s === 'power' ? lki.p : lki.t) : 0;
      const who = e.n === 1 ? (x?.controller ?? anyObj?.owner ?? player) : player;
      if (v > 0) gainLife(state, who, v);
      return true;
    }
    case 'groupPump17': {
      const spec = filterSpec(String(e.s));
      const who = e.target && target?.kind === 'player' ? target.id : undefined;
      const xs = state.battlefield.filter((x) => (who === undefined || x.controller === who) && specMatches(x, spec, player, source));
      const mul = (e as { x23?: string }).x23 ? (() => { const sv = SRC17; SRC17 = source; try { return evalCount(state, player, (e as { x23?: string }).x23!); } finally { SRC17 = sv; } })() : 1;
      for (const x of xs) addTemp(x, (e.n ?? 0) * mul, (e.m ?? 0) * mul, (e.inner as unknown as Keyword[] | undefined) ?? []);
      refreshAttachments(state);
      return true;
    }
    case 'amt17': {
      const n = (item?.amount ?? 0) * (e.m ?? 1);
      if (n <= 0) return true;
      const act = String(e.s);
      if (act === 'draw') drawCards(state, player, n);
      else if (act.startsWith('rev26:')) {
        // Rivela N carte: una del tipo indicato in mano (la sceglie il giocatore), il resto nel cimitero.
        const p = state.players[player];
        const cs = p.library.splice(0, n);
        log(state, `${p.name} rivela ${cs.map((o) => o.card.name).join(', ')}.`, player);
        p.graveyard.push(...cs);
        const ok = bestFirst(cs.filter((o) => castSpec16(o, act.slice(6))));
        if (ok.length === 1 || (ok.length && !p.isHuman)) { p.graveyard.splice(p.graveyard.indexOf(ok[0]), 1); p.hand.push(ok[0]); log(state, `${p.name} prende ${ok[0].card.name}.`, player); }
        else if (ok.length) pickCards11(state, player, source, 'rev26', ok, 'quale carta prendi in mano?', 1, 1, [0]);
      }
      else if (act === 'gain') {
        gainLife(state, player, n);
      } else if (act === 'ctr') {
        const x = findPerm(state, source.id);
        if (x) addPlusCounters(state, x, n);
      } else if (act === 'dmg') {
        if (target) dealDamage(state, source, target, n);
      } else if (act === 'oppLose') for (const q of opponents(state, player)) { loseLife(state, q.id, n); }
      else if (act === 'loseSelf') loseLife(state, player, n);
      else if (act === 'dmgOpp' || act === 'dmgOtherOpp') for (const q of opponents(state, player)) { if (act === 'dmgOtherOpp' && q.id === item?.subjectPlayer) continue; dealDamage(state, source, { kind: 'player', id: q.id }, n); }
      else if (act === 'mill') millCards(state, p, n);
      return true;
    }
    case 'anim17': {
      const x = e.target ? tp() : findPerm(state, source.id);
      if (x) anim17(state, player, x, e);
      return true;
    }
    case 'base17': {
      const x = e.target ? tp() : findPerm(state, source.id);
      if (x) bag(x).base17 = { p: e.n ?? 0, t: e.m ?? 0 };
      return true;
    }
    case 'handToBf17': {
      const cs = bestFirst(p.hand.filter((o) => castSpec16(o, String(e.s)) && !isType(o, 'Instant') && !isType(o, 'Sorcery')));
      if (!cs.length) return true;
      bag(source).h2b17 = e.m ?? 0;
      bag(source).h2b24 = JSON.stringify({ haste: e.n === 1, t: (e as { t24?: string }).t24 ?? '', atk: state.attacks.find((y) => y.attacker === source.id) ?? null });
      pickCards11(state, player, source, 'handToBf17', cs, `quale carta metti sul campo dalla mano?`, 0, 1);
      return true;
    }
    case 'dig17': {
      const d = JSON.parse(String(e.s)) as { spec: string; min: number; max: number; d: string; rest: string };
      const top = p.library.slice(0, Math.max(0, e.n === X_N ? source.xPaid ?? 0 : e.n ?? 1));
      if (!top.length) return true;
      const cands = bestFirst(top.filter((o) => castSpec16(o, d.spec)));
      bag(source).dig17 = { top: top.map((o) => o.id), d: d.d, rest: d.rest, ...((d as { each?: string[] }).each && { each: (d as { each?: string[] }).each }) } as never;
      const where = d.d === 'hand' ? 'in mano' : d.d === 'grave' ? 'nel cimitero' : d.d === 'exile' ? 'in esilio' : d.d === 'top' ? 'in cima al grimorio' : 'sul campo';
      log(state, `${p.name} guarda le prime ${top.length} carte del grimorio.`, player);
      DIG21 = 0;
      if (d.min === -2) {
        // "Put all X cards revealed this way…": nessuna scelta.
        resolveDig20(state, player, source, cands.map((o) => o.id));
        return true;
      }
      pickCards11(state, player, source, 'dig17', cands, `quali carte metti ${where}? (prime ${top.length}: ${top.map((o) => o.card.name).join(', ')}; le altre vanno ${d.rest === 'grave' ? 'nel cimitero' : d.rest === 'exile' ? 'in esilio' : d.rest === 'hand' ? 'in mano' : d.rest === 'top' ? 'in cima' : 'in fondo'}${(d as { each?: string[] }).each ? `; al massimo una per tipo: ${(d as { each?: string[] }).each!.join(', ')}` : ''})`, d.min, d.max);
      return true;
    }
    case 'subj17': {
      if (e.s === 'exile' && item?.subject !== undefined && item.subject !== source.id && !findPerm(state, item.subject) && LAST16?.kind !== 'perm') { exileDead29(state, item.subject); return true; }
      // Ondata 30: "Whenever a card is put into your graveyard from anywhere, you may return it to your hand".
      if (e.s === 'bounce' && item?.subject !== undefined && / put into [^,]*graveyard from anywhere/.test(item.text)) {
        for (const q of state.players) { const o = q.graveyard.find((y) => y.id === item.subject); if (o) { q.graveyard.splice(q.graveyard.indexOf(o), 1); q.hand.push(o); log(state, `${o.card.name} torna in mano dal cimitero.`, q.id); } }
        return true;
      }
      const x = subj17(state, source, item, e.m === 1);
      // Ondata 30: "When ~ dies, exile it": la carta è ormai nel cimitero.
      if (!x && e.s === 'exile' && e.m === 1 && (item?.subject === undefined || item.subject === source.id) && /\b(?:dies|graveyard from the battlefield)\b/.test(item?.text ?? '')) { exileDead29(state, source.id); return true; }
      if (!x) return true;
      const act = String(e.s);
      if (act.endsWith('Eoc')) {
        const s = st11(state);
        s.eoc17 = [...((s.eoc17 ?? []) as unknown[]), { id: x.obj.id, act: act.slice(0, -3), player }];
        return true;
      }
      if (act === 'destroy') destroy(state, x);
      else if (act === 'exile') removePermanent(state, x, 'exile');
      else if (act === 'tap') x.tapped = true;
      else if (act === 'untap') x.tapped = false;
      else if (act === 'sac') sacrifice(state, x);
      else if (act === 'bounce') removePermanent(state, x, 'hand');
      else if (act === 'shuf') { const ow = state.players[x.obj.owner]; removePermanent(state, x, 'hand'); const i = ow.hand.indexOf(x.obj); if (i >= 0) { ow.hand.splice(i, 1); ow.library.push(x.obj); shuffle16(state, ow.library); log(state, `${x.obj.card.name} viene mescolato nel grimorio del proprietario.`, player); } }
      else if (act === 'damage') dealDamage(state, source, { kind: 'perm', id: x.obj.id }, e.n ?? 1);
      else if (act === 'pump') {
        addTemp(x, e.n ?? 0, e.m ?? 0);
        refreshAttachments(state);
      }
      return true;
    }
    case 'switch17': {
      const x = e.target ? tp() : findPerm(state, source.id);
      if (x) {
        bag(x).sw17 = !bag(x).sw17;
        log(state, `${nm(state, x.obj)} scambia forza e costituzione.`, player);
      }
      return true;
    }
    case 'unblock17': {
      const x = e.m === 1 ? findPerm(state, source.id) : LAST16?.kind === 'perm' ? findPerm(state, LAST16.id) : undefined;
      if (x) restrict16(state, x, 'unblockable');
      return true;
    }
    case 'noDefender17': {
      const x = findPerm(state, source.id);
      if (x) restrict16(state, x, 'lose:defender');
      return true;
    }
    case 'selfHit17': {
      const x = tp();
      if (x) dealDamage(state, x.obj, { kind: 'perm', id: x.obj.id }, power(x), hasKw(x.obj, 'deathtouch'));
      return true;
    }
    case 'ctrMove17': {
      const l = LAST16;
      const o = l?.kind === 'stack' ? STACKOBJ17.get(l.id) : undefined;
      if (!o) return true;
      const owner = state.players[o.owner];
      const i = owner.graveyard.indexOf(o);
      if (i < 0) return true;
      owner.graveyard.splice(i, 1);
      if (e.s === 'exile') owner.exile.push(o);
      else owner.library.unshift(o);
      log(state, `${o.card.name} ${e.s === 'exile' ? 'viene esiliata' : 'torna in cima al grimorio'}.`, player);
      return true;
    }
    case 'copySelf17': {
      const orig = (source.x11?.orig10 as Card | undefined) ?? source.card;
      cardTokens(state, player, orig, e.n ?? 1);
      log(state, `${p.name} crea ${e.n} copie di ${orig.name}.`, player);
      return true;
    }
    case 'populate17': {
      const toks = state.battlefield.filter((x) => x.controller === player && isCreature(x.obj) && (x.obj.token || x.obj.isToken));
      if (!toks.length) return true;
      if (p.isHuman && toks.length > 1) pickPerms11(state, player, source, 'populate17', toks, 'quale pedina copi?', 1, 1);
      else populate17(state, player, [...toks].sort((a, b) => power(b) - power(a))[0]);
      return true;
    }
    case 'graveSelf17': {
      const owner = state.players[source.owner];
      const i = owner.graveyard.indexOf(source);
      if (i < 0) return true;
      if (e.m === 3) {
        // Ondata 21: torna attaccata alla creatura dell'innesco.
        const host = item?.subject !== undefined ? findPerm(state, item.subject) : undefined;
        if (!host) return true;
        if (state.players[player].isHuman) {
          askOpt10(state, player, source, { why: 'attachBack21', options: ['No', `Sì, su ${nm(state, host.obj)}`], min: 1, max: 1, ai: [1], ids: [host.obj.id] }, `riporti ${source.card.name} sul campo attaccata a ${nm(state, host.obj)}?`);
          return true;
        }
        if (host.controller === player) attachBack21(state, player, source, host.obj.id);
        return true;
      }
      owner.graveyard.splice(i, 1);
      if (e.m === 0) {
        owner.hand.push(source);
        log(state, `${source.card.name} torna in mano a ${owner.name}.`, player);
      } else {
        const x = enterBattlefield(state, source, owner.id);
        if (e.m === 2 || e.m === 4) x.tapped = true;
        if (e.n) addPlusCounters(state, x, e.n);
        if (e.m === 4 && (state.step === 'attack' || state.step === 'block' || state.attacks.length > 0)) {
          const opps = opponents(state, player).filter((q) => !q.lost);
          if (opps.length) askOpt10(state, player, source, { why: 'tapAtk19', options: opps.map((q) => q.name), min: 1, max: 1, ai: [opps.indexOf([...opps].sort((a, b) => a.life - b.life)[0])], ids: [...opps.map((q) => q.id), -1, x.obj.id] }, `quale giocatore attacca ${source.card.name}?`);
        }
      }
      return true;
    }
    default:
      return false;
  }
}

function populate17(state: GameState, player: PlayerId, x: Permanent) {
  const t = x.obj.token;
  if (t) makeToken(state, player, x.obj.card.name.replace(/ \(pedina\)$/, ''), t.power, t.toughness, t.colors, t.keywords);
  else cardTokens(state, player, x.obj.card);
  log(state, `${state.players[player].name} popola: copia di ${nm(state, x.obj)}.`, player);
}

function resolveOpt17(state: GameState, player: PlayerId, c: Choice & { kind: 'opt' }, picks: number[], src?: CardObject) {
  const ids = (c.ids ?? []) as number[];
  if (c.why.endsWith('18') || c.why.endsWith('19') || c.why.endsWith('20') || c.why.endsWith('21') || c.why.endsWith('22') || c.why.endsWith('23') || c.why.endsWith('24')) return resolveOpt18(state, player, c, picks, ids, src);
  if (c.why === 'unlY23' && src) {
    const d = JSON.parse(String(src.x11?.unlY23 ?? '{}')) as { mc?: MayCost17; mcs?: MayCost17[]; n?: number };
    const ch = (picks[0] ?? 0) >= 1 ? (d.mcs?.[(picks[0] ?? 1) - 1] ?? d.mc) : undefined;
    if (ch && mayOk17(state, player, src, ch)) {
      payMay17(state, player, src, ch);
      for (let i = state.stack.length - 1; i >= 0; i--) {
        const it = state.stack[i];
        if (it.source === src && it.kind === 'ability' && it.text.endsWith("il resto dell'effetto")) { it.effects = it.effects.slice(d.n ?? 0); break; }
      }
    }
    return;
  }
  if (c.why === 'mayPay17' && src) {
    const mc = src.x11?.mayPay17 as MayCost17 | undefined;
    const k = picks[0] ?? 0;
    if (mc && k > 0 && mayOk17(state, player, src, mc)) {
      const pick = ids.length ? [[ids[k - 1]]] : undefined;
      payMay17(state, player, src, mc, pick);
      return;
    }
    // Non paga: il resto dell'effetto non avviene.
    for (let i = state.stack.length - 1; i >= 0; i--) {
      const it = state.stack[i];
      if (it.source === src && it.kind === 'ability' && it.text.endsWith("il resto dell'effetto")) {
        state.stack.splice(i, 1);
        break;
      }
    }
    log(state, `${state.players[player].name} non paga.`, player);
    return;
  }
  if (c.why === 'dig17' && src) {
    DIG21 = picks.length;
    resolveDig20(state, player, src, picks.map((i) => ids[i]));
    return;
  }
  if (c.why === 'handToBf17' && src) {
    const p = state.players[player];
    const o = p.hand.find((x) => x.id === ids[picks[0] ?? -1]);
    if (o && picks.length) {
      p.hand.splice(p.hand.indexOf(o), 1);
      const x = enterBattlefield(state, o, player);
      if (src.x11?.h2b17) x.tapped = true;
      const h24 = src.x11?.h2b24 ? (JSON.parse(String(src.x11.h2b24)) as { haste: boolean; t: string; atk: Attack | null }) : undefined;
      if (h24) {
        if (src.x11?.h2b17 === 2 && isCreature(x.obj)) { const a = h24.atk ?? (state.active === player && state.attacks.length ? state.attacks.find((y) => findPerm(state, y.attacker)?.controller === player) ?? null : null); if (a) state.attacks.push({ ...a, attacker: x.obj.id }); }
        if (h24.haste) x.permKw = [...(x.permKw ?? []), 'haste' as Keyword];
        if (h24.t) { const s = st11(state); s.end17 = [...((s.end17 ?? []) as unknown[]), { id: x.obj.id, act: h24.t, player: state.active }]; }
        delete src.x11!.h2b24;
      }
      log(state, `${p.name} mette ${o.card.name} sul campo dalla mano.`, player);
    }
    return;
  }
  if (c.why === 'populate17') {
    const x = findPerm(state, ids[picks[0] ?? 0]);
    if (x) populate17(state, player, x);
  }
}

// ————— Ondata 17: costi generali delle abilità attivate —————

/** Un passo di scelta per pagare un costo: permanenti o carte tra cui sceglierne n. */
export interface CostStep17 {
  title: string;
  perms?: number[];
  cards?: CardObject[];
  n: number;
}

function costPerms17(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility, c: Cost17): Permanent[] {
  if (c.spec && /\bChosentype\b/.test(c.spec)) { if (!perm.chosenType) return []; c = { ...c, spec: c.spec.replace('Chosentype', perm.chosenType) }; }
  const tp = /^tapped /.test(c.spec ?? '');
  const mine = state.battlefield.filter((x) => x.controller === player && !(c.other && x === perm) && (!tp || x.tapped) && castSpec16(x.obj, tp ? c.spec!.slice(7) : c.spec ?? ''));
  if (c.k === 'sac') return mine.filter((x) => !noSacCost30(state, x));
  if (c.k === 'tap') return mine.filter((x) => !x.tapped && !(ab.tap && x === perm));
  if (c.k === 'blight21') return mine.filter((x) => isCreature(x.obj));
  if (c.k === 'rmAmong') return mine.filter((x) => ctrOf17(x, c.ctr!) > 0);
  return mine;
}

function ctrOf17(x: Permanent, ctr: string): number {
  if (ctr === '+1/+1') return Math.max(0, x.counters ?? 0);
  if (ctr === '-1/-1') return Math.max(0, -(x.counters ?? 0));
  return x.named?.[ctr] ?? 0;
}


function costCards17(state: GameState, player: PlayerId, c: Cost17): CardObject[] {
  const p = state.players[player];
  if (c.k === 'exileGrave') return p.graveyard.filter((o) => castSpec16(o, c.spec ?? ''));
  if (c.k === 'discard') return p.hand.filter((o) => castSpec16(o, c.spec ?? ''));
  return [];
}

const PERM17 = new Set(['sac', 'tap', 'bounce', 'exileYou', 'rmAmong', 'blight21']);
const CARD17 = new Set(['exileGrave', 'discard']);

/** Si possono pagare i costi dell'ondata 17? */
function cost17Ok(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility): boolean {
  const p = state.players[player];
  // Ondata 29: più sacrifici diversi nello stesso costo: ognuno vuole il suo permanente.
  { const ss = (ab.cost17 ?? []).filter((c) => c.k === 'sac' && !c.x24); if (ss.length + (ab.sacCost ? 1 : 0) > 1) { const sets = [...ss.map((c) => ({ n: c.n, ids: costPerms17(state, player, perm, ab, c).map((x) => x.obj.id) })), ...(ab.sacCost ? [{ n: 1, ids: sacrificeCandidates(state, player, ab.sacCost, perm).map((x) => x.obj.id) }] : [])]; if (new Set(sets.flatMap((x) => x.ids)).size < sets.reduce((t, x) => t + x.n, 0)) return false; } }
  if ((ab.cost17 ?? []).some((c) => c.x24) && maxSacX24(state, player, perm, ab) < (xs30(state, player, perm, ab)?.length ? 0 : 1)) return false;
  for (const c of ab.cost17 ?? []) {
    if (PERM17.has(c.k)) {
      const ps = costPerms17(state, player, perm, ab, c);
      if (c.k === 'rmAmong' ? ps.reduce((s, x) => s + ctrOf17(x, c.ctr!), 0) < c.n : ps.length < c.n) return false;
    } else if (CARD17.has(c.k)) {
      if (costCards17(state, player, c).length < c.n) return false;
    } else if (c.k === 'discardRandom' && p.hand.length < c.n) return false;
    else if (c.k === 'rmAny' && Object.values(perm.named ?? {}).reduce((s, v) => s + Math.max(0, v), 0) + Math.abs(perm.counters ?? 0) < c.n) return false;
    else if (c.k === 'ctrSelf' && ctrOf17(perm, c.ctr!) < c.n) return false;
    else if (c.k.endsWith('28') && !cost28Ok(state, player, perm, c)) return false;
    else if (c.k === 'c29' && !costOk29(state, player, perm, c)) return false;
    else if (c.k === 'exert' && perm.x11?.exert17 === state.turn) return false;
  }
  return true;
}

const COST_NAME17: Record<string, string> = { sac: 'sacrificare', tap: 'TAPpare', bounce: 'far tornare in mano', exileYou: 'esiliare', rmAmong: 'da cui togliere un segnalino', blight21: 'su cui mettere i segnalini -1/-1 (avvizzire)', exileGrave: 'esiliare dal cimitero', discard: 'scartare' };

/** Le scelte che il giocatore deve fare per pagare i costi (una per parte di costo, in ordine). */
export function costSteps17(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility, x24?: number): CostStep17[] {
  if (x24 !== undefined) ACTX24 = x24;
  const out: CostStep17[] = [];
  for (const c of ab.cost17 ?? []) {
    const n = c.x24 ? ACTX24 : c.k === 'rmAmong' || c.k === 'blight21' ? 1 : c.n;
    const title = `${perm.obj.card.name}: scegli ${n === 1 ? '' : `${n} `}cosa ${COST_NAME17[c.k] ?? ''} per il costo`;
    if (PERM17.has(c.k)) out.push({ title, perms: costPerms17(state, player, perm, ab, c).map((x) => x.obj.id), n });
    else if (CARD17.has(c.k)) out.push({ title, cards: costCards17(state, player, c), n });
    else if (c.k === 'c29') { const y = costPick30(state, player, perm, { ...c, n: c.x24 ? ACTX24 : c.n }); if (y) out.push({ title: `${perm.obj.card.name}: scegli per il costo`, ...y }); }
  }
  return out;
}

/** Controlla le scelte prima di pagare qualsiasi cosa. */
function cost17Check(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility, picks?: number[][]) {
  if (!picks) return;
  const steps = costSteps17(state, player, perm, ab);
  steps.forEach((st, i) => {
    const ids = picks[i] ?? [];
    const pool = st.perms ?? st.cards!.map((o) => o.id);
    if (new Set(ids).size !== ids.length || ids.length !== Math.min(st.n, pool.length) || ids.some((id) => !pool.includes(id))) throw new IllegalAction('Scelta non valida per il costo.');
  });
}

/** Ondata 31: che cosa si è dato per l'ultimo costo di un certo tipo (creature TAPpate, carte esiliate…). */
function paid31(state: GameState, k: string, ids: number[]) { ((st11(state).paid31 ??= {}) as Record<string, number[]>)[k] = ids; }
/** Paga i costi dell'ondata 17 (con le scelte del giocatore, o le più economiche). */
function payCost17(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility, picks?: number[][]) {
  const p = state.players[player];
  let step = 0;
  // Ondata 29: "X" nel costo vale la X scelta all'attivazione.
  for (const c0 of ab.cost17 ?? []) {
    const c = c0.x24 ? { ...c0, n: ACTX24 } : c0;
    const pick = PERM17.has(c.k) || CARD17.has(c.k) ? picks?.[step++] : undefined;
    if (PERM17.has(c.k)) {
      const cands = costPerms17(state, player, perm, ab, c);
      const n = c.k === 'rmAmong' || c.k === 'blight21' ? 1 : c.n;
      let chosen = pick ? pick.map((id) => cands.find((x) => x.obj.id === id)).filter((x): x is Permanent => !!x) : [];
      if (chosen.length < n) {
        const rest = [...cands].filter((x) => !chosen.includes(x));
        if (c.k === 'rmAmong') rest.sort((a, b) => ctrOf17(b, c.ctr!) - ctrOf17(a, c.ctr!));
        while (chosen.length < n && rest.length) {
          const x = c.k === 'rmAmong' ? rest[0] : c.k === 'tap' ? [...rest].sort((a, b) => power(a) - power(b))[0] : cheapest(state, rest)!;
          chosen.push(x);
          rest.splice(rest.indexOf(x), 1);
        }
      }
      paid31(state, c.k, chosen.map((x) => x.obj.id));
      for (const x of chosen) {
        if (c.k === 'sac') {
          LAST_SAC10 = isCreature(x.obj) ? power(x) : 0;
          LAST_SAC17 = { p: LAST_SAC10, t: isCreature(x.obj) ? toughness(x) : 0, m: cmcOf(x.obj) };
          log(state, `${p.name} sacrifica ${nm(state, x.obj)}.`, player);
          sacrifice(state, x);
        } else if (c.k === 'tap') x.tapped = true;
        else if (c.k === 'blight21') {
          minus28(state, x, c.n, player);
          log(state, `${p.name} mette ${c.n} segnalini -1/-1 su ${nm(state, x.obj)} (avvizzire).`, player);
        }
        else if (c.k === 'bounce') removePermanent(state, x, 'hand');
        else if (c.k === 'exileYou') { (bag(perm.obj).exn30 ??= []).push(x.obj.id); st11(state).exc29 = x.obj.id; st11(state).excMv29 = cmcOf(x.obj); removePermanent(state, x, 'exile'); }
        else if (c.k === 'rmAmong') {
          let left = c.n;
          for (const y of [x, ...cands.filter((z) => z !== x)]) {
            const d = Math.min(left, ctrOf17(y, c.ctr!));
            addCounters(y, c.ctr!, -d);
            left -= d;
            if (!left) break;
          }
        }
      }
      if (c.k === 'tap') st11(state).tapPow30 = { t: state.turn, n: chosen[0] && isCreature(chosen[0].obj) ? power(chosen[0]) : 0 };
      if (c.k === 'tap' && chosen.length) log(state, `${p.name} TAPpa ${chosen.map((x) => nm(state, x.obj)).join(', ')}.`, player);
      if (c.k === 'bounce' && chosen.length) log(state, `${p.name} riprende in mano ${chosen.map((x) => nm(state, x.obj)).join(', ')}.`, player);
    } else if (CARD17.has(c.k)) {
      const cands = costCards17(state, player, c);
      const chosen = pick ? pick.map((id) => cands.find((o) => o.id === id)).filter((o): o is CardObject => !!o) : [];
      while (chosen.length < c.n) {
        const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
        const rest = cands.filter((o) => !chosen.includes(o)).sort((a, b) => (c.k === 'discard' ? discardValue(a, lands) - discardValue(b, lands) : a.card.cmc - b.card.cmc));
        if (!rest.length) break;
        chosen.push(rest[0]);
      }
      for (const o of chosen) {
        if (c.k === 'discard') discardObj(state, player, o);
        else {
          p.graveyard.splice(p.graveyard.indexOf(o), 1);
          p.exile.push(o);
        }
      }
      paid31(state, c.k, chosen.map((x) => x.id));
      if (c.k === 'exileGrave' && chosen[0]) { st11(state).exc29 = chosen[0].id; st11(state).excMv29 = cmcOf(chosen[0]); }
      if (c.k === 'exileGrave') log(state, `${p.name} esilia dal cimitero ${chosen.map((o) => o.card.name).join(', ')}.`, player);
    } else if (c.k === 'discardRandom') {
      const r = rng(state);
      for (let i = 0; i < c.n && p.hand.length; i++) discardObj(state, player, p.hand[r.int(p.hand.length)]);
      saveRng(state, r);
    } else if (c.k === 'discardHand') for (const o of [...p.hand]) discardObj(state, player, o);
    else if (c.k === 'mill') {
      const milled = millCards(state, p, c.n);
      log(state, `${p.name} macina ${milled.length} ${milled.length === 1 ? 'carta' : 'carte'}.`, player);
    } else if (c.k === 'ctrSelf') addCounters(perm, c.ctr!, -c.n);
    else if (c.k.endsWith('28')) cost28Pay(state, player, perm, c);
    else if (c.k === 'c29') costPay29(state, player, perm, c, costPick30(state, player, perm, c) ? picks?.[step++] : undefined);
    else if (c.k === 'rmAny') {
      let left = c.n;
      for (const k of Object.keys(perm.named ?? {})) {
        const d = Math.min(left, Math.max(0, perm.named![k]));
        perm.named![k] -= d;
        left -= d;
      }
      if (left && perm.counters) perm.counters += perm.counters > 0 ? -Math.min(left, perm.counters) : Math.min(left, -perm.counters);
    } else if (c.k === 'selfBounce') removePermanent(state, perm, 'hand');
    else if (c.k === 'sacSelf') {
      if (findPerm(state, perm.obj.id)) sacrifice(state, perm);
    }
    else if (c.k === 'exert') {
      bag(perm).exert17 = state.turn;
      notePerm(state, 'exert', perm);
      bag(perm).noUntap14 = true;
    }
  }
}

// ————— Ondata 17: costi facoltativi ("you may pay … If you do, …") —————

let STOP17 = false;

/** Un permanente finto per i costi di una magia o di una fonte che non è sul campo. */
function costHost17(state: GameState, player: PlayerId, source: CardObject): Permanent {
  return findPerm(state, source.id) ?? ({ obj: source, controller: player, tapped: false } as unknown as Permanent);
}

const NOAB17 = { tap: false } as ActivatedAbility;

function mayOk17(state: GameState, player: PlayerId, source: CardObject, mc: MayCost17): boolean {
  const p = state.players[player];
  if (mc.mana && !planPayment(state, player, parseCost(mc.mana))) return false;
  if (mc.life && p.life < mc.life) return false;
  if (mc.energy && (p.energy ?? 0) < mc.energy) return false;
  if (mc.cost17?.some((c) => c.k === 'sacSelf') && !findPerm(state, source.id)) return false;
  if (mc.rev23 && !p.hand.some((o) => o !== source && castSpec16(o, mc.rev23!)) && !(mc.beh23 && state.battlefield.some((x) => x.controller === player && x.obj !== source && castSpec16(x.obj, mc.rev23!)))) return false;
  return !mc.cost17 || cost17Ok(state, player, costHost17(state, player, source), { ...NOAB17, cost17: mc.cost17 });
}

function payMay17(state: GameState, player: PlayerId, source: CardObject, mc: MayCost17, picks?: number[][]) {
  const p = state.players[player];
  if (mc.mana) pay(state, player, planPayment(state, player, parseCost(mc.mana))!);
  if (mc.life) p.life -= mc.life;
  if (mc.energy) p.energy = (p.energy ?? 0) - mc.energy;
  if (mc.cost17) payCost17(state, player, costHost17(state, player, source), { ...NOAB17, cost17: mc.cost17 }, picks);
  log(state, `${p.name} paga il costo di ${source.card.name}.`, player);
}

/** Ondata 21: i materiali per Creare (permanenti che controlli e carte nel tuo cimitero). */
export function craftMats21(state: GameState, player: PlayerId, self: CardObject, spec: string): CardObject[] {
  const okC = (o: CardObject) => !spec || castSpec16(o, spec);
  const perms = state.battlefield.filter((x) => x.controller === player && x.obj.id !== self.id && (!spec || permSpec18(x, spec))).map((x) => x.obj);
  return [...perms, ...state.players[player].graveyard.filter(okC)];
}
export function craftDo21(state: GameState, player: PlayerId, source: CardObject, ids: number[]) {
  const self = findPerm(state, source.id);
  if (!self) return;
  const p = state.players[player];
  for (const id of ids) {
    const x = findPerm(state, id);
    if (x) { bag(x.obj).craft31 = state.turn; removePermanent(state, x, 'exile'); } else {
      const o = p.graveyard.find((c) => c.id === id);
      if (o) {
        p.graveyard.splice(p.graveyard.indexOf(o), 1);
        p.exile.push(o);
      }
    }
  }
  removePermanent(state, self, 'exile');
  const q = state.players[source.owner];
  const i = q.exile.indexOf(source);
  if (i < 0) return;
  q.exile.splice(i, 1);
  flipObj(source);
  log(state, `${p.name} crea ${source.card.name}.`, player);
  enterBattlefield(state, source, source.owner);
}

/** Ondata 21: il costo di Ward stampato sulla carta (n > 0 mana, life = punti vita). */
/** Ondata 22: ward concessa a un gruppo ("Artifacts you control have ward {1}"). */
function wardG22(state: GameState, y: Permanent): { n: number } | undefined {
  for (const w of state.battlefield) {
    if (w.controller !== y.controller || w.obj.faceDown) continue;
    const g = statics(w).w9?.wardG22;
    if (!g) continue;
    const [oth, sp, n] = g.split('|');
    if (oth === '1' && w === y) continue;
    if (castSpec16(y.obj, sp)) return { n: Number(n) };
  }
  return undefined;
}
function ward21(obj: CardObject): { n: number; life?: boolean } | undefined {
  const t = obj.card.oracleText ?? '';
  let m = /(?:^|\n|, )[Ww]ard \{(\d+)\}(?=$|\n|,| \()/.exec(t);
  if (m) return { n: Number(m[1]) };
  m = /(?:^|\n)Ward—Pay (\d+) life\.?(?=$|\n)/.exec(t);
  return m ? { n: Number(m[1]), life: true } : undefined;
}
/** n > 0 = mana generico, n < 0 = punti vita, 0 = nessun pagamento possibile. */
export function ward21Do(state: GameState, it: StackItem, payIt: boolean, n: number) {
  const q = state.players[it.controller];
  if (payIt && n > 0) {
    const plan = planPayment(state, it.controller, { generic: n, pips: [] });
    if (plan) {
      pay(state, it.controller, plan);
      log(state, `${q.name} paga {${n}} per Ward.`, it.controller);
      return;
    }
  }
  if (payIt && n < 0 && q.life >= -n) {
    q.life += n;
    log(state, `${q.name} paga ${-n} punti vita per Ward.`, it.controller);
    return;
  }
  if (it.kind === 'spell' && (scriptFor(it.source.card).uncounterable || it.uncounterable10)) return;
  counterItem(state, it);
}

export const ROLES21: Record<string, [string, string]> = {
  Cursed: ['Maledetto', 'Enchanted creature has base power and toughness 1/1.'],
  Monster: ['Mostro', 'Enchanted creature gets +1/+1 and has trample.'],
  Royal: ['Regale', 'Enchanted creature gets +1/+1 and has ward {1}.'],
  Sorcerer: ['Stregone', 'Enchanted creature gets +1/+1 and has "Whenever this creature attacks, scry 1."'],
  Wicked: ['Malvagio', 'Enchanted creature gets +1/+1.\nWhen this Aura is put into a graveyard from the battlefield, each opponent loses 1 life.'],
  'Young Hero': ['Giovane Eroe', 'Enchanted creature has "Whenever this creature attacks, if its toughness is 3 or less, put a +1/+1 counter on it."'],
  Virtuous: ['Virtuoso', 'Enchanted creature gets +1/+1 for each enchantment you control.'],
};

function attachBack21(state: GameState, player: PlayerId, source: CardObject, hostId: number) {
  const owner = state.players[source.owner];
  const host = findPerm(state, hostId);
  const i = owner.graveyard.indexOf(source);
  if (!host || i < 0) return;
  owner.graveyard.splice(i, 1);
  const x = enterBattlefield(state, source, player);
  x.attachedTo = host.obj.id;
  refreshAttachments(state);
  log(state, `${source.card.name} torna sul campo attaccata a ${nm(state, host.obj)}.`, player);
}

function flip21(state: GameState, x: Permanent) {
  const c = x.obj.card;
  const f = c.faces?.[1];
  if (!f || x.obj.front) return;
  const was = c.name;
  x.obj.front = c;
  x.obj.card = { ...c, id: `${c.id}-flip21`, name: f.name, typeLine: f.typeLine, oracleText: f.oracleText, power: f.power, toughness: f.toughness, faces: undefined, layout: 'normal' } as Card;
  log(state, `${was} si capovolge: ora è ${f.name}.`, x.controller);
  refreshAttachments(state);
}

/** Ondata 21: i momenti in cui una magia "Cast ~ only …" si può lanciare. */
function castOnly21(state: GameState, player: PlayerId, co: string): boolean {
  const combat = state.step === 'attack' || state.step === 'block';
  switch (co) {
    case 'combat': return combat;
    case 'preBlk': return state.step === 'attack';
    case 'atk': return state.step === 'attack' && state.attacks.length > 0;
    case 'blk': return state.step === 'block' && !!state.blockersWindowDone;
    case 'oppCombat': return combat && state.active !== player;
    case 'after': return state.step === 'main2';
    case 'myTurn': return state.active === player;
    case 'oppTurn': return state.active !== player;
    case 'another': return (state.castsThisTurn?.[player] ?? 0) > 0;
    case 'revCr23': return state.players[player].hand.some((c) => isCreature(c));
  }
  if (co.startsWith('g18:')) return gate9Open(state, player, co.slice(4));
  return true;
}

/** Ondata 21: le abilità attivate di questo permanente sono bloccate? (mana = abilità di mana) */
function noAct21(state: GameState, perm: Permanent, mana: boolean): boolean {
  if (ACT30.noAct?.(state, perm)) return true;
  if ((state.x11?.zitti31 as { id: number; me: PlayerId; t: number }[] | undefined)?.some((r) => r.id === perm.obj.id && (state.turn === r.t || (state.active !== r.me && state.turn - r.t < state.players.length)))) return true;
  if (!mana && (state.x11?.abey31 as { p: PlayerId; t: number }[] | undefined)?.some((r) => r.t === state.turn && r.p === perm.controller)) return true;
  for (const w of state.battlefield) {
    if (w.obj.faceDown) continue;
    const sc = scriptFor(w.obj.card);
    if (w.attachedTo === perm.obj.id && sc.equipBonus?.noAct21) return true;
    const n = sc.noAct21;
    if (!n || (mana && !n.mana)) continue;
    if (n.opp && w.controller === perm.controller) continue;
    if (n.spec === 'name21') {
      if (w.obj.x11?.name21 && w.obj.x11.name21 === (perm.obj.card.faces?.[0]?.name ?? perm.obj.card.name)) return true;
      continue;
    }
    if (n.spec.split(' or ').some((t) => isType(perm.obj, t.charAt(0).toUpperCase() + t.slice(1)))) return true;
  }
  return false;
}

/** Ondata 21: i nomi che si possono scegliere (carte visibili); per l'IA prima le carte avversarie più pericolose. */
export function names21(state: GameState, player: PlayerId, spec: string, act = false): string[] {
  const ok = (o: CardObject) => !spec || spec.split(' ').every((w) => castSpec16(o, w));
  const nm0 = (o: CardObject) => o.card.faces?.[0]?.name ?? o.card.name;
  const opp: CardObject[] = [];
  for (const q of state.players) {
    if (q.id === player) continue;
    const bf = state.battlefield.filter((x) => x.controller === q.id && !x.obj.token && !x.obj.isToken && !x.obj.faceDown && (!act || scriptFor(x.obj.card).activated.length > 0)).map((x) => x.obj).sort((a, b) => scriptFor(b.card).activated.length - scriptFor(a.card).activated.length || cmcOf(b) - cmcOf(a));
    opp.push(...(act ? [...bf, ...q.commandZone] : [...q.commandZone, ...bf]));
  }
  const rest: CardObject[] = [];
  for (const q of state.players) rest.push(...q.graveyard, ...q.exile, ...(q.id === player ? [...q.hand, ...q.library, ...q.commandZone] : []));
  rest.push(...state.battlefield.filter((x) => x.controller === player && !x.obj.token && !x.obj.isToken).map((x) => x.obj));
  const out: string[] = [];
  for (const o of [...opp, ...rest]) {
    if (o.token || o.isToken || !ok(o)) continue;
    const n = nm0(o);
    if (!out.includes(n)) out.push(n);
  }
  return out;
}

/** Ondata 21: si sta risolvendo un oggetto della pila (per "a spell or ability an opponent controls causes you to discard"). */
let IN_RES21 = false;

export function blight21(state: GameState, player: PlayerId, x: Permanent, n: number) {
  minus28(state, x, n, player);
  log(state, `${state.players[player].name} mette ${n} segnalini -1/-1 su ${nm(state, x.obj)} (avvizzire).`, player);
  checkStateBased(state);
}

function unlessTxt21(k: string): string {
  const [a, b] = k.split(':');
  return a === 'sac' ? `sacrifichi un ${b === 'creature' ? 'creatura' : b === 'land' ? 'terra' : 'permanente'}` : a === 'life' ? `perdi ${b} punti vita` : a === 'dmg' ? `subisci ${b} danni` : 'scarti una carta';
}
/** Ondata 22: il punitore generico. q può pagare il costo; se nessuno paga, l'effetto avviene. */
function pun22Can(state: GameState, q: PlayerId, k: string): boolean {
  if (k.includes('‖')) return k.split('‖').some((x) => pun22Can(state, q, x));
  const pl = state.players[q];
  if (!pl || pl.lost) return false;
  const [a, b] = k.split(':');
  if (a === 'mana') return !!planPayment(state, q, { generic: Number(b), pips: [] });
  if (a === 'life') return pl.life >= Number(b);
  if (a === 'disc') return pl.hand.length >= Number(b);
  if (a === 'dmg') return true;
  return state.battlefield.some((x) => x.controller === q && (b === 'permanent' || (b === 'creature' ? isCreature(x.obj) : castSpec16(x.obj, b))));
}
function pun22Next(state: GameState, ctl: PlayerId, source: CardObject, q: PlayerId | undefined) {
  const d = JSON.parse(String(bag(source).pun22 ?? '{}')) as { inner: Effect[]; t: TargetRef | null; s: string; rest: PlayerId[] };
  if (q === undefined || !pun22Can(state, q, d.s)) {
    const nx = d.rest.shift();
    bag(source).pun22 = JSON.stringify(d);
    if (nx !== undefined) return pun22Next(state, ctl, source, nx);
    resolveEffects(state, ctl, source, d.inner, d.t ? [d.t] : []);
    return;
  }
  // Ondata 23: due costi a scelta.
  if (d.s.includes('‖')) {
    const alts = d.s.split('‖').filter((x) => pun22Can(state, q, x));
    const tx = (k: string) => { const [a1, b1] = k.split(':'); return a1 === 'mana' ? `paga {${b1}}` : a1 === 'life' ? `paga ${b1} punti vita` : a1 === 'dmg' ? `subisci ${b1} danni da ${source.card.name}` : a1 === 'disc' ? `scarta ${b1 === '2' ? 'due carte' : 'una carta'}` : `sacrifica un permanente (${b1})`; };
    bag(source).pun23alts = JSON.stringify(alts);
    if (state.players[q].isHuman) {
      askOpt10(state, q, source, { why: 'pun22', options: ['Non pagare', ...alts.map((k) => { const x = tx(k); return x.charAt(0).toUpperCase() + x.slice(1); })], min: 1, max: 1, ai: [1], ids: [ctl] }, `vuoi pagare uno dei costi? Altrimenti l'effetto avviene.`);
      return;
    }
    const pl0 = state.players[q];
    const good = q === ctl ? undefined : alts.find((k) => { const [a1, b1] = k.split(':'); return a1 === 'mana' ? Number(b1) <= 3 : a1 === 'life' || a1 === 'dmg' ? pl0.life > Number(b1) * 3 + 5 : a1 === 'disc' ? pl0.hand.length > 2 : state.battlefield.filter((x) => x.controller === q).length > 4; });
    pun22Pay(state, ctl, q, source, !!good, good);
    return;
  }
  const [a, b] = d.s.split(':');
  const txt = a === 'mana' ? `paga {${b}}` : a === 'life' ? `paga ${b} punti vita` : a === 'dmg' ? `subisci ${b} danni da ${source.card.name}` : a === 'disc' ? `scarta ${b === '2' ? 'due carte' : 'una carta'}` : `sacrifica un permanente (${b})`;
  if (state.players[q].isHuman) {
    askOpt10(state, q, source, { why: 'pun22', options: ['Non pagare', txt.charAt(0).toUpperCase() + txt.slice(1)], min: 1, max: 1, ai: [1], ids: [ctl] }, `vuoi ${txt}? Altrimenti l'effetto avviene.`);
    return;
  }
  // L'IA paga se il costo è piccolo rispetto alla sua situazione (e non è lei a subire la scelta di sé stessa).
  const pl = state.players[q];
  const self = !!(JSON.parse(String(bag(source).pun22 ?? '{}')) as { self?: boolean }).self;
  const worth = self ? (a === 'mana' ? Number(b) <= 3 : a === 'life' ? pl.life > Number(b) * 3 + 5 : false) : q === ctl ? false : a === 'mana' ? Number(b) <= 3 : a === 'life' || a === 'dmg' ? pl.life > Number(b) * 3 + 5 : a === 'disc' ? pl.hand.length > 2 : state.battlefield.filter((x) => x.controller === q).length > 4;
  pun22Pay(state, ctl, q, source, worth);
}
function pun22Pay(state: GameState, ctl: PlayerId, q: PlayerId, source: CardObject, payIt: boolean, alt?: string) {
  const d = JSON.parse(String(bag(source).pun22 ?? '{}')) as { inner: Effect[]; t: TargetRef | null; s: string; rest: PlayerId[] };
  if (!payIt) return pun22Next(state, ctl, source, undefined);
  const pl = state.players[q];
  const [a, b] = (alt ?? d.s).split(':');
  if (a === 'mana') { const plan = planPayment(state, q, { generic: Number(b), pips: [] }); if (plan) pay(state, q, plan); log(state, `${pl.name} paga {${b}}.`, q); }
  else if (a === 'life') { pl.life -= Number(b); paga31(state, q, Number(b)); log(state, `${pl.name} paga ${b} punti vita.`, q); lifeLost(state, q); }
  else if (a === 'dmg') { log(state, `${pl.name} sceglie di subire ${b} danni.`, q); dealDamage(state, source, { kind: 'player', id: q }, Number(b)); }
  else if (a === 'disc') {
    if (pl.isHuman && pl.hand.length > Number(b)) pickCards11(state, q, source, 'discard18', [...pl.hand], `quali carte scarti? (${b})`, Number(b), Number(b));
    else for (const o of [...pl.hand].sort((x, y) => cmcOf(x) - cmcOf(y)).slice(0, Number(b))) discardObj(state, q, o);
  } else edictFor(state, q, 1, b, source);
}
/** Ondata 21: "… unless they pay {N}": q paga oppure subisce l'effetto. */
function unlessDo21(state: GameState, ctl: PlayerId, q: PlayerId, source: CardObject, k: string, payIt: boolean, n: number) {
  const pl = state.players[q];
  if (payIt) {
    const plan = planPayment(state, q, { generic: n, pips: [] });
    if (plan) {
      pay(state, q, plan);
      log(state, `${pl.name} paga {${n}}.`, q);
      return;
    }
  }
  const [a, b] = k.split(':');
  if (a === 'sac') edictFor(state, q, 1, b, source);
  else if (a === 'life') {
    pl.life -= Number(b); paga31(state, pl.id, Number(b));
    log(state, `${pl.name} perde ${b} punti vita.`, q);
    lifeLost(state, q);
  } else if (a === 'dmg') dealDamage(state, source, { kind: 'player', id: q }, Number(b));
  else if (a === 'disc' && pl.hand.length) {
    if (pl.isHuman) pickCards11(state, q, source, 'discard18', [...pl.hand], 'quale carta scarti?', 1, 1);
    else discardObj(state, q, [...pl.hand].sort((x, y) => cmcOf(x) - cmcOf(y))[0]);
  }
  void ctl;
}

/** Ondata 21: carte messe in un cimitero da qualsiasi zona ("is put into a graveyard from anywhere"). */
function graveEnter21(state: GameState) {
  const s = st11(state);
  const prev = s.ge21 as number[][] | undefined;
  const cur = state.players.map((q) => q.graveyard.map((o) => o.id));
  s.ge21 = cur;
  if (!prev) return;
  for (const q of state.players) {
    const before = new Set(prev[q.id] ?? []);
    const added = q.graveyard.filter((o) => !before.has(o.id));
    if (!added.length) continue;
    // Ondata 21: "discendere" = una carta permanente messa nel tuo cimitero.
    const perms21 = added.filter((o) => !isType(o, 'Instant') && !isType(o, 'Sorcery')).length;
    if (perms21) {
      const d = s[`desc21:${q.id}`] as { t: number; n: number } | undefined;
      s[`desc21:${q.id}`] = { t: state.turn, n: (d?.t === state.turn ? d.n : 0) + perms21 };
    }
    for (const o of added) notePerm(state, 'gyIn', { obj: o, controller: q.id });
    // La carta stessa ("When ~ is put into a graveyard from anywhere").
    for (const o of added) {
      for (const t of scriptFor(o.card).triggers) {
        if (t.event !== 'gyEnter21' || !t.filter?.w16?.self21) continue;
        pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: q.id, effects: t.effects, text: t.text, ...(!t.supported && { unsupported: true }) });
      }
    }
    for (const w of [...state.battlefield, ...emblemPerms(state)].filter((x) => !x.obj.token && !x.obj.faceDown)) {
      for (const t of scriptFor(w.obj.card).triggers) {
        if (t.event !== 'gyEnter21') continue;
        const f = t.filter?.w16 ?? {};
        if (f.self21) continue;
        if (f.gyWho21 === 'you' && q.id !== w.controller) continue;
        if (f.gyWho21 === 'opp' && q.id === w.controller) continue;
        const objs = added.filter((o) => !f.spec || castSpec16(o, f.spec));
        if (!objs.length) continue;
        const each = !f.oneOrMore21;
        for (const o of each ? objs : [objs[0]]) {
          if (t.gate9 && !gate9Open(state, w.controller, t.gate9, w)) continue;
          if (!once16(state, w.obj, t)) continue;
          pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, subject: o.id, subjectPlayer: q.id, ...(t.modal && { modal: t.modal }), ...(!t.supported && { unsupported: true }) });
        }
      }
    }
  }
}

/** Ondata 21: Scontro. Ognuno rivela la prima carta; vinci se il tuo valore di mana è maggiore. Poi ognuno sceglie cima o fondo. */
export function clash21(state: GameState, player: PlayerId, source: CardObject, opp: PlayerId) {
  const a = state.players[player].library[0];
  const b = state.players[opp].library[0];
  COIN21 = (a ? cmcOf(a) : -1) > (b ? cmcOf(b) : -1) ? 1 : 0;
  log(state, `Scontro: ${state.players[player].name} rivela ${a?.card.name ?? 'niente'}, ${state.players[opp].name} rivela ${b?.card.name ?? 'niente'}. ${state.players[player].name} ${COIN21 ? 'vince' : 'non vince'}.`, player);
  bag(source).clashW21 = COIN21;
  note(state, { e: 'clash31', p: player, q: opp, f: COIN21 ? 'win' : 'lose' });
  note(state, { e: 'clash31', p: opp, q: player, f: (b ? cmcOf(b) : -1) > (a ? cmcOf(a) : -1) ? 'win' : 'lose' });
  for (const [pid, o] of [[player, a], [opp, b]] as [PlayerId, CardObject | undefined][]) {
    if (!o) continue;
    const lands = state.battlefield.filter((x) => x.controller === pid && isLand(x.obj)).length;
    const bottom = isLand(o) ? lands >= 6 : cmcOf(o) > lands + 2;
    askOpt10(state, pid, source, { why: 'clashBot21', options: [`Lascia ${o.card.name} in cima`, `Metti ${o.card.name} in fondo`], min: 1, max: 1, ai: [bottom ? 1 : 0], ids: [o.id] }, `scontro: dove metti ${o.card.name}?`);
  }
}

/** Ondata 21: la condizione di "choose both instead" è soddisfatta? */
export function bothOk21(state: GameState, player: PlayerId, obj: CardObject, kicked = false): boolean {
  const g = scriptFor(obj.card).modesBoth21;
  if (!g) return true;
  if (g === 'kicked') return kicked;
  return !!gate9Open(state, player, g, { obj, controller: player } as Permanent);
}

function recover21(state: GameState, player: PlayerId, source: CardObject, payIt: boolean) {
  const q = state.players[source.owner];
  const i = q.graveyard.indexOf(source);
  if (i < 0) return;
  const mana = scriptFor(source.card).triggers.flatMap((t) => t.effects).find((e) => e.kind === 'c9' && e.id === 'recover21') as (Effect & { s?: string }) | undefined;
  q.graveyard.splice(i, 1);
  if (payIt && mana?.s) {
    pay(state, player, planPayment(state, player, parseCost(mana.s.slice(2)))!);
    q.hand.push(source);
    log(state, `${q.name} paga il Recupero e riprende ${source.card.name} in mano.`, player);
  } else {
    q.exile.push(source);
    log(state, `${source.card.name} viene esiliata (Recupero non pagato).`, player);
  }
}

function mayPay17(state: GameState, player: PlayerId, source: CardObject, mc: MayCost17) {
  const p = state.players[player];
  if (!mayOk17(state, player, source, mc)) {
    STOP17 = true;
    return;
  }
  const what = [mc.mana, mc.life && `${mc.life} punti vita`, mc.energy && `${mc.energy} energia`].filter(Boolean).join(' e ');
  if (p.isHuman) {
    const steps = mc.cost17 ? costSteps17(state, player, costHost17(state, player, source), { ...NOAB17, cost17: mc.cost17 }) : [];
    bag(source).mayPay17 = mc as never;
    if (steps.length === 1 && steps[0].n === 1) {
      const st = steps[0];
      const ids = st.perms ?? st.cards!.map((o) => o.id);
      const names = st.perms ? st.perms.map((id) => nm(state, findPerm(state, id)!.obj)) : st.cards!.map((o) => o.card.name);
      askOpt10(state, player, source, { why: 'mayPay17', options: ['Non farlo', ...names], min: 1, max: 1, ai: [0], ids }, `${st.title.replace(/ per il costo$/, '')}${what ? ` (e paghi ${what})` : ''}, oppure non farlo?`);
    } else askOpt10(state, player, source, { why: 'mayPay17', options: ['Non farlo', what ? `Paga ${what}` : 'Sì, fallo'], min: 1, max: 1, ai: [0] }, `paghi il costo${what ? ` (${what})` : ''}?`);
    return;
  }
  // IA: paga mana, vita (se ne ha abbastanza) e costi leggeri; sacrifica solo pedine.
  const heavy = mc.cost17?.some((c) => c.k === 'sac' || c.k === 'bounce' || c.k === 'exileYou' || c.k === 'sacSelf');
  const tokenOnly = mc.cost17?.every((c) => c.k !== 'sac' || costPerms17(state, player, costHost17(state, player, source), NOAB17, c).some((x) => x.obj.token || x.obj.isToken));
  const ok = (!mc.life || p.life - mc.life >= 10) && (!heavy || (tokenOnly && !mc.cost17!.some((c) => c.k === 'sacSelf' || c.k === 'bounce' || c.k === 'exileYou')));
  if (!ok) {
    STOP17 = true;
    return;
  }
  payMay17(state, player, source, mc);
}

const C9X17 = (id: string): Effect => ({ kind: 'c9', id }) as Effect;

/** Ondata 17: forza e costituzione dei bersagli e dell'ultima creatura sacrificata (ultima informazione nota). */
const LKI17 = new Map<number, { p: number; t: number }>();
export let LAST_SAC17 = { p: 0, t: 0, m: 0 };
/** Ondata 24: "Sacrifice a Swamp and a Forest: Return ~ from your graveyard…": ci sono permanenti distinti per ogni parte? */
function sac24Ok(state: GameState, player: PlayerId, specs: string[]): boolean {
  const used = new Set<number>();
  for (const sp of specs) {
    const x = state.battlefield.find((y) => y.controller === player && !used.has(y.obj.id) && castSpec16(y.obj, sp));
    if (!x) return false;
    used.add(x.obj.id);
  }
  return true;
}
/** Sacrifica le parti del costo una alla volta (il giocatore umano sceglie), poi riprende la carta. */
function grSac24(state: GameState, player: PlayerId, obj: CardObject, i: number) {
  const g = scriptFor(obj.card).graveReturn!;
  const specs = g.sac24 ?? [];
  const p = state.players[player];
  if (i >= specs.length) {
    const k = p.graveyard.indexOf(obj);
    if (k < 0) return;
    p.graveyard.splice(k, 1);
    if (g.battlefield) { enterBattlefield(state, obj, player).tapped = !g.untapped23; log(state, `${p.name} rimette ${obj.card.name} sul campo dal cimitero.`, player); }
    else { p.hand.push(obj); log(state, `${p.name} riprende in mano ${obj.card.name} dal cimitero.`, player); }
    return;
  }
  const rest = specs.slice(i + 1);
  const cands = state.battlefield.filter((y) => y.controller === player && castSpec16(y.obj, specs[i]) && (() => { const save = y.controller; void save; return true; })());
  // Restano permanenti per le parti dopo questa?
  const okC = cands.filter((y) => { const others = state.battlefield.filter((z) => z !== y); const st = { ...state, battlefield: others } as GameState; return sac24Ok(st, player, rest); });
  if (!okC.length) return;
  bag(obj).gr24 = i;
  if (p.isHuman && okC.length > 1) { pickPerms11(state, player, obj, 'gr24s16', okC, `quale ${specs[i]} sacrifichi per ${obj.card.name}?`, 1, 1); return; }
  const x = worstFirst(okC)[0];
  log(state, `${p.name} sacrifica ${nm(state, x.obj)}.`, player);
  sacrifice(state, x);
  grSac24(state, player, obj, i + 1);
}
let ACTX24 = 0;
/** Ondata 24: "Sacrifice X <tipo>": la X più grande possibile (quanti permanenti adatti ci sono). */
export function maxSacX24(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility): number {
  const c = (ab.cost17 ?? []).find((y) => y.x24);
  if (!c) return 0;
  // Ondata 30: X nel mana e in un altro costo insieme; costi registrati con i loro valori di X.
  if (ab.x11) return Math.min(maxActX11(state, player, perm, ab), maxSacX24(state, player, perm, { ...ab, x11: undefined }));
  if (c.k === 'c29') return Math.max(-1, ...costXs30(state, player, perm, c));
  if (c.k === 'ctrSelf') return ctrOf17(perm, c.ctr!);
  if (c.k === 'rmAmong') return costPerms17(state, player, perm, ab, c).reduce((s, x) => s + ctrOf17(x, c.ctr!), 0);
  if (CARD17.has(c.k)) return costCards17(state, player, c).length;
  return costPerms17(state, player, perm, ab, c).length;
}
/** Ondata 30: i valori di X ammessi da un costo registrato, e il più vicino (dal basso) a quello scelto. */
function xs30(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility): number[] | undefined {
  const c = (ab.cost17 ?? []).find((y) => y.x24 && y.k === 'c29');
  if (!c) return undefined;
  const m = ab.x11 ? maxActX11(state, player, perm, ab) : 999;
  return costXs30(state, player, perm, c).filter((x) => x <= m);
}
function snapX30(state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility, x: number): number {
  const xs = xs30(state, player, perm, ab);
  if (!xs) return x;
  const low = xs.filter((v) => v <= x);
  return low.length ? Math.max(...low) : xs.length ? Math.min(...xs) : -1;
}
/** Ondata 24: ricorda la creatura sacrificata ("that creature's power"). */
export function noteSac24(x: Permanent) { LAST_SAC10 = isCreature(x.obj) ? power(x) : 0; LAST_SAC17 = { p: LAST_SAC10, t: isCreature(x.obj) ? toughness(x) : 0, m: cmcOf(x.obj) }; }

/** Ondata 17: inneschi con un'altra creatura come soggetto (blocchi, danno a una creatura). */
function pairTrig17(state: GameState, perm: Permanent, event: TriggerEvent, other: Permanent) {
  for (const t of scriptFor(perm.obj.card).triggers) {
    if (t.event !== event) continue;
    const sp = t.filter?.w16?.spec ?? '';
    if (sp && !spec17Pair(other, sp)) continue;
    if (!once16(state, perm.obj, t)) continue;
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: perm.obj, controller: perm.controller, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), subject: other.obj.id, subjectPlayer: other.controller, ...(!t.supported && { unsupported: true }) });
  }
}
function spec17Pair(x: Permanent, sp: string): boolean {
  let s = sp;
  const nonT = /^non-([A-Z]\w+) /.exec(s);
  if (nonT) {
    if (hasSubtype(x.obj, nonT[1])) return false;
    s = s.slice(nonT[0].length);
  }
  const kw = / with (flying|trample|first strike|reach)$/.exec(s);
  if (kw) {
    if (!hasKw(x.obj, kw[1] as Keyword)) return false;
    s = s.slice(0, kw.index);
  }
  return castSpec16(x.obj, s);
}

/** Ondata 18: la quantità (danno inflitto) che passa agli inneschi "that many / that much". */
let AMT17: number | undefined;

// ————— Ondata 18: terre (e altri permanenti) che diventano creature —————
interface Anim17 { p: number; t: number; kw: Keyword[]; eot: boolean; every: boolean; c: string[]; sub: string; art: boolean }
function anim17(state: GameState, player: PlayerId, x: Permanent, e: Effect & { kind: 'c9' }) {
  const a = JSON.parse(String(e.s)) as Anim17 & { mv21?: boolean };
  if (a.mv21) a.p = a.t = cmcOf(x.obj);
  const b = (x.obj.x11 ??= {});
  b.anim17 = a;
  if (a.kw.length) {
    if (a.eot) addTemp(x, 0, 0, a.kw);
    else x.permKw = [...(x.permKw ?? []), ...a.kw];
  }
  refreshAttachments(state);
  log(state, `${nm(state, x.obj)} diventa una creatura ${a.p}/${a.t}${a.eot ? ' fino alla fine del turno' : ''}.`, player);
}

/** Ondata 18: "commettere un crimine" = bersagliare un avversario, un suo permanente o una sua magia. */
function crime18(state: GameState, player: PlayerId, targets: TargetRef[]) {
  const opp = (q: PlayerId | undefined) => q !== undefined && q !== player;
  const hit = targets.some((t) => (t.kind === 'player' ? opp(t.id) : t.kind === 'perm' ? opp(findPerm(state, t.id)?.controller) : opp(state.stack.find((x) => x.id === t.id)?.controller)));
  if (hit) st11(state)[`crime19:${player}`] = state.turn;
  if (hit) note(state, { e: 'crime', p: player });
  if (hit) fireTriggers(state, 'crime18', state.battlefield.filter((x) => x.controller === player));
}

// ————— Ondata 18: effetti generali —————
function resolveC18(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined, item: StackItem | undefined): boolean {
  if (e.id.endsWith('19') || e.id.endsWith('20') || e.id.endsWith('21') || e.id.endsWith('22') || e.id.endsWith('23') || e.id.endsWith('24')) return resolveC19(state, player, source, e, target, item);
  const p = state.players[player];
  const tp = () => (target?.kind === 'perm' ? findPerm(state, target.id) : undefined);
  void tp;
  void item;
  // `s` può essere anche un codice semplice ("gl18:3"), non solo JSON.
  const d = e.s && /^[{[]/.test(e.s) ? (JSON.parse(e.s) as Record<string, any>) : {};
  switch (e.id) {
    case 'gate18': {
      const perm = findPerm(state, source.id) ?? { obj: source, controller: player };
      if (String(e.s).startsWith('resN23:')) { const b = bag(source); const pv = b.resN23 as { t: number; n: number } | undefined; b.resN23 = { t: state.turn, n: pv?.t === state.turn ? pv.n + 1 : 1 }; }
      if (!gate9Open(state, player, String(e.s), perm)) {
        log(state, `La condizione di ${nm(state, source)} non è più vera: l'abilità non fa nulla.`, player);
        STOP17 = true;
      }
      return true;
    }
    case 'attachSubj18': {
      const eq = findPerm(state, source.id);
      const host = findPerm(state, Number(source.x11?.subj18 ?? -1));
      if (!eq || !host || !isCreature(host.obj)) return true;
      if (d.may) {
        pickPerms11(state, player, source, 'attachSubj18', [host], `${source.card.name}: lo assegni a ${nm(state, host.obj)}?`, 0, 1);
        return true;
      }
      attach18(state, player, eq, host);
      return true;
    }
    case 'manifest18': {
      const o = p.library[0];
      if (!o) return true;
      manifest11(state, player);
      bag(source).subj18 = o.id;
      return true;
    }
    case 'dread18': {
      const top = p.library.slice(0, 2);
      if (!top.length) return true;
      pickCards11(state, player, source, 'dread18', top, 'quale carta manifesti? (l\'altra va nel cimitero)', 1, 1, [top.findIndex((o) => /\bCreature\b/.test(o.card.typeLine)) >= 0 ? top.findIndex((o) => /\bCreature\b/.test(o.card.typeLine)) : 0]);
      return true;
    }
    case 'subjPow23': {
      const x = item?.subject !== undefined ? findPerm(state, item.subject) : undefined;
      const n = x ? power(x) : 0;
      if (x && target && n > 0) dealDamage(state, x.obj, target, n);
      return true;
    }
    case 'retThat18': {
      const id = item?.subject ?? (LAST16?.kind === 'perm' ? LAST16.id : undefined);
      if (id === undefined) return true;
      const q = state.players.find((z) => z.graveyard.some((o) => o.id === id));
      const o = q?.graveyard.find((z) => z.id === id);
      if (!q || !o) return true;
      q.graveyard.splice(q.graveyard.indexOf(o), 1);
      if (d.dest === 'hand') {
        state.players[o.owner].hand.push(o);
        log(state, `${o.card.name} torna in mano a ${state.players[o.owner].name}.`, player);
      } else {
        enterBattlefield(state, o, d.dest === 'owner' ? o.owner : player);
        log(state, `${o.card.name} torna sul campo di battaglia.`, player);
      }
      return true;
    }
    case 'halfLife18': {
      const who: PlayerId[] = d.w === 'each' ? opponents(state, player).map((q) => q.id) : d.w === 'that' ? [item?.subjectPlayer ?? -1] : d.w === 'def' ? state.attacks.filter((a) => a.attacker === source.id).map((a) => a.defender) : target?.kind === 'player' ? [target.id] : [];
      for (const id of who) {
        const q = state.players[id];
        if (!q || q.lost) continue;
        const n = Math.ceil(Math.max(0, q.life) / 2);
        loseLife(state, q.id, n);
        log(state, `${q.name} perde ${n} punti vita (metà).`, player);
      }
      return true;
    }
    case 'detain18': {
      const x = tp();
      if (x) {
        bag(x.obj).det18 = { by: player, turn: state.turn };
        refreshAttachments(state);
        log(state, `${nm(state, x.obj)} è trattenuta fino al prossimo turno di ${p.name}.`, player);
      }
      return true;
    }
    case 'multiT18': {
      if (d.n === X_N) d.n = (source.x11?.monX23 as number | undefined) ?? source.xPaid ?? 0;
      if (d.n === -7777) d.n = X11OF(source)?.strive21 ? 1 + Number(source.x11?.kicks ?? 0) : 99;
      if (!d.n) return true;
      const harm = d.v !== 'untap' && d.v !== 'ctr' && !(d.v === 'pump' && d.p >= 0);
      if (d.v === 'ctl21') d.f = d.f.replace(/^creature$/, "creature you don't control");
      const cs = state.battlefield.filter((x) => matchesFilter(x, d.f, player) && !hasKw(x.obj, 'shroud') && !(hasKw(x.obj, 'hexproof') && x.controller !== player) && ((d.v !== 'tap' && d.v !== 'tapStun') || !x.tapped) && (d.v !== 'untap' || x.tapped));
      if (!cs.length) return true;
      const order = [...cs].sort((a, b) => (harm ? Number(a.controller === player) - Number(b.controller === player) : Number(b.controller === player) - Number(a.controller === player)) || permValue0(b) - permValue0(a));
      const good = order.filter((x) => (x.controller === player) !== harm).length;
      const max = Math.min(d.n, order.length);
      bag(source).mt18 = d.v;
      bag(source).mtok24 = (d as { tok24?: string }).tok24 ?? '';
      bag(source).mun21 = d.un21 ? 1 : 0;
      bag(source).mnb22 = d.nb22 ? 1 : 0;
      if (d.v === 'ctr' || d.v === 'dmg') bag(source).mtp18 = d.p;
      if (d.v === 'pump') {
        bag(source).mtp18 = d.p;
        bag(source).mtt18 = d.t;
        bag(source).mtk20 = (d.kw ?? []).join(',');
      }
      pickPerms11(state, player, source, 'multiT18', order, `${d.v === 'detain' ? 'quali trattieni' : d.v === 'tap' || d.v === 'tapStun' ? 'quali TAPpi' : d.v === 'untap' ? 'quali STAPpi' : d.v === 'destroy' ? 'quali distruggi' : d.v === 'exile' ? 'quali esili' : d.v === 'ctr' ? 'su quali metti i segnalini' : d.v === 'dmg' ? 'a quali infliggi danno' : d.v === 'noBlock21' ? 'quali non possono bloccare' : d.v === 'noAtk21' ? 'quali non possono attaccare' : d.v === 'ctl21' ? 'di quali prendi il controllo' : d.v === 'goad' ? 'quali provochi' : 'quali fai tornare in mano'}? (${d.upTo ? 'fino a ' : ''}${d.n})`, d.upTo ? 0 : max, max, [...Array(d.upTo ? Math.min(max, good) : max).keys()]);
      return true;
    }
    case 'dmgMass18': {
      if (d.n === -1) d.n = e.n ?? 0;
      const parts = d.parts as string[];
      for (const q of alivePlayers(state)) if (parts.includes('player') || (parts.includes('opponent') && q.id !== player)) dealDamage(state, source, { kind: 'player', id: q.id }, d.n);
      const specs = parts.filter((x) => x.startsWith('perm:')).map((x) => filterSpec(x.slice(5)));
      for (const x of [...state.battlefield]) if (findPerm(state, x.obj.id) && specs.some((sp) => specMatches(x, sp, player, source))) dealDamage(state, source, { kind: 'perm', id: x.obj.id }, d.n);
      return true;
    }
    case 'massDo18': {
      const sp = filterSpec(d.spec);
      const xs = state.battlefield.filter((x) => specMatches(x, sp, player, source));
      for (const x of xs) {
        if (d.v === 'regen') x.regen = (x.regen ?? 0) + 1;
        else if (d.v === 'tap') x.tapped = true;
        else if (d.v === 'untap') x.tapped = false;
        else if (d.v === 'noBlock') restrict16(state, x, 'block');
        else if (d.v === 'bounce21') removePermanent(state, x, 'hand');
        else if (d.v === 'bottom22') { const ow = state.players[x.obj.owner]; removePermanent(state, x, 'hand'); const i = ow.hand.indexOf(x.obj); if (i >= 0) { ow.hand.splice(i, 1); ow.library.push(x.obj); } }
        else if (d.v === 'noAttack') restrict16(state, x, 'attack');
        else if (d.v === 'sac23' && x.controller === player) sacrifice(state, x);
      }
      if (xs.length) log(state, `${nm(state, source)}: effetto su ${xs.length} permanenti.`, player);
      return true;
    }
    case 'doublePT18': {
      const x = tp();
      if (x) {
        addTemp(x, Math.max(0, power(x)), Math.max(0, toughness(x)));
        refreshAttachments(state);
      }
      return true;
    }
    case 'gainLost18': {
      const before = LIFE18 ?? [];
      const n = state.players.reduce((a, q) => a + (q.id !== player ? Math.max(0, (before[q.id] ?? q.life) - q.life) : 0), 0);
      if (n > 0) gainLife(state, player, n);
      return true;
    }
    case 'sacUnless18': {
      const x = findPerm(state, source.id);
      if (!x) return true;
      const plan = planPayment(state, player, { generic: e.n ?? 0, pips: [] });
      bag(source).su18 = e.n ?? 0;
      askOpt10(state, player, source, { why: 'sacUnless18', options: [`Paga {${e.n}}`, `Sacrifica ${source.card.name}`], min: 1, max: 1, ai: [plan ? 0 : 1], ids: [], ...(!plan && { disabled: [0] }) } as never, `${source.card.name}: paghi {${e.n}} o la sacrifichi?`);
      return true;
    }
    case 'endure18': {
      const x = findPerm(state, source.id);
      bag(source).en18 = e.n ?? 1;
      if (!x) {
        endure18(state, player, source, 1);
        return true;
      }
      askOpt10(state, player, source, { why: 'endure18', options: [`${e.n} segnalini +1/+1 su ${source.card.name}`, `Pedina Spirito ${e.n}/${e.n}`], min: 1, max: 1, ai: [0], ids: [] }, `${source.card.name} resiste ${e.n}: cosa scegli?`);
      return true;
    }
    case 'tuckChoice18': {
      const x = tp();
      if (!x) return true;
      bag(source).tc18 = x.obj.id;
      const owner = x.obj.owner;
      askOpt10(state, owner, source, { why: 'tuckChoice18', options: ['In cima al grimorio', 'In fondo al grimorio'], min: 1, max: 1, ai: [0], ids: [] }, `${nm(state, x.obj)}: la metti in cima o in fondo al tuo grimorio?`);
      return true;
    }
    case 'divDmg18': {
      bag(source).dd18 = { left: e.n ?? 1, max: e.m === 99 && X11OF(source)?.strive21 ? 1 + Number(source.x11?.kicks ?? 0) : e.m ?? 2, hit: [] as number[], ...(e.s && { spec: e.s }) };
      if ((e.n ?? 1) <= 0) return true;
      divAsk18(state, player, source);
      return true;
    }
    case 'unblIt18': {
      const x = itPerm16(state, source, item);
      if (x) restrict16(state, x, 'unblockable');
      return true;
    }
    case 'kwIt18': {
      const x = itPerm16(state, source, item);
      if (x) {
        x.permKw = [...(x.permKw ?? []), ...(String(e.s).split(',') as Keyword[])];
        refreshAttachments(state);
      }
      return true;
    }
    case 'venture18':
      venture18(state, player, source);
      return true;
    case 'poison18': {
      const who = d.w === 'def' ? state.attacks.filter((a) => a.attacker === source.id).map((a) => a.defender) : d.w === 'each' ? opponents(state, player).map((q) => q.id) : d.w === 'tgt' ? (target?.kind === 'player' ? [target.id] : []) : [item?.subjectPlayer ?? -1];
      for (const id of who) {
        const q = state.players[id];
        if (!q) continue;
        q.poison = (q.poison ?? 0) + (e.n ?? 1);
        log(state, `${q.name} riceve ${e.n} segnalini veleno.`, player);
      }
      return true;
    }
    case 'bob18': {
      const o = p.library.shift();
      if (!o) return true;
      p.hand.push(o);
      log(state, `${p.name} rivela ${o.card.name} e la mette in mano.`, player);
      if (d.life === 'lose') loseLife(state, player, cmcOf(o));
      else if (d.life === 'gain') gainLife(state, player, cmcOf(o));
      return true;
    }
  }
  return false;
}

function resolveOpt18(state: GameState, player: PlayerId, c: Choice & { kind: 'opt' }, picks: number[], ids: number[], src?: CardObject) {
  if ((c.why.endsWith('19') || c.why.endsWith('20') || c.why.endsWith('21') || c.why.endsWith('22') || c.why.endsWith('23') || c.why.endsWith('24')) && resolveOpt19(state, player, c, picks, ids, src)) return;
  const p = state.players[player];
  const chosen = picks.map((i) => ids[i]);
  if (c.why === 'attachSubj18' && src) {
    const eq = findPerm(state, src.id);
    const host = findPerm(state, chosen[0] ?? -1);
    if (eq && host) attach18(state, player, eq, host);
    return;
  }
  if (c.why === 'dread18' && src) {
    const top = p.library.slice(0, 2);
    const keep = top.find((o) => o.id === chosen[0]) ?? top[0];
    for (const o of top) if (o !== keep) {
      p.library.splice(p.library.indexOf(o), 1);
      p.graveyard.push(o);
    }
    notePerm(state, 'dread31', { obj: top.find((o) => o !== keep) ?? src, controller: player });
    if (keep) {
      p.library.splice(p.library.indexOf(keep), 1);
      p.library.unshift(keep);
      manifest11(state, player);
      bag(src).subj18 = keep.id;
      
    }
    return;
  }
  if (c.why === 'multiT18' && src) {
    const v = src.x11?.mt18 as string;
    for (const id of chosen) {
      const x = findPerm(state, id);
      if (!x) continue;
      if (v === 'pump') {
        addTemp(x, Number(src.x11?.mtp18 ?? 0), Number(src.x11?.mtt18 ?? 0), String(src.x11?.mtk20 ?? '').split(',').filter(Boolean) as Keyword[]);
        if (src.x11?.mun21) x.tapped = false;
        refreshAttachments(state);
        continue;
      }
      if (v === 'ctr') {
        addPlusCounters(state, x, Number(src.x11?.mtp18 ?? 1));
        log(state, `${nm(state, x.obj)} riceve ${Number(src.x11?.mtp18 ?? 1)} segnalini +1/+1.`, player);
        continue;
      }
      if (v === 'dmg') {
        dealDamage(state, src, { kind: 'perm', id: x.obj.id }, Number(src.x11?.mtp18 ?? 1));
        if (src.x11?.mnb22 && findPerm(state, x.obj.id)) restrict16(state, x, 'block');
        continue;
      }
      if (v === 'noBlock21' || v === 'noAtk21') {
        restrict16(state, x, v === 'noBlock21' ? 'block' : 'attack');
        log(state, `${nm(state, x.obj)} non può ${v === 'noBlock21' ? 'bloccare' : 'attaccare'} in questo turno.`, player);
        continue;
      }
      if (v === 'ctl21') {
        threaten21(state, player, x);
        continue;
      }
      if (v === 'goad') {
        if (x.controller !== player) { goad(state, x, player); log(state, `${nm(state, x.obj)} è provocata.`, player); }
        continue;
      }
      if (v === 'detain') {
        bag(x.obj).det18 = { by: player, turn: state.turn };
        log(state, `${nm(state, x.obj)} è trattenuta fino al prossimo turno di ${state.players[player].name}.`, player);
        continue;
      }
      if (v === 'tap') x.tapped = true;
      else if (v === 'tapStun') {
        x.tapped = true;
        x.stun = (x.stun ?? 0) + 1;
        log(state, `${nm(state, x.obj)} viene TAPpata e riceve un segnalino stordimento.`, player);
      } else if (v === 'untap') x.tapped = false;
      else if (v === 'destroy') {
        destroy(state, x);
        const tk = String(src.x11?.mtok24 ?? '');
        if (tk && !state.battlefield.includes(x) && state.players[x.obj.owner].graveyard.includes(x.obj)) { const [tn, tp, tt, tc] = tk.split('|'); makeToken(state, x.controller, tn, Number(tp), Number(tt), tc ? [tc as Color] : [], []); log(state, `${state.players[x.controller].name} crea una pedina ${tn} ${tp}/${tt}.`, player); }
      }
      else if (v === 'exile') removePermanent(state, x, 'exile');
      else removePermanent(state, x, 'hand');
      log(state, `${nm(state, x.obj)}: ${v === 'tap' ? 'TAPpata' : v === 'untap' ? 'STAPpata' : v === 'destroy' ? 'distrutta' : v === 'exile' ? 'esiliata' : 'torna in mano'}.`, player);
    }
    return;
  }
  if (c.why === 'sacUnless18' && src) {
    const x = findPerm(state, src.id);
    const n = Number(src.x11?.su18 ?? 0);
    const plan = planPayment(state, player, { generic: n, pips: [] });
    if (picks[0] === 0 && plan) {
      pay(state, player, plan);
      log(state, `${p.name} paga {${n}} per tenere ${src.card.name}.`, player);
    } else if (x) sacrifice(state, x);
    return;
  }
  if (c.why === 'endure18' && src) {
    endure18(state, player, src, picks[0] ?? 0);
    return;
  }
  if (c.why === 'tuckChoice18' && src) {
    const x = findPerm(state, Number(src.x11?.tc18 ?? -1));
    if (!x) return;
    const owner = state.players[x.obj.owner];
    removePermanent(state, x, 'hand');
    const i = owner.hand.indexOf(x.obj);
    if (i >= 0) owner.hand.splice(i, 1);
    if (picks[0] === 1) owner.library.push(x.obj);
    else owner.library.unshift(x.obj);
    log(state, `${x.obj.card.name} va ${picks[0] === 1 ? 'in fondo' : 'in cima'} al grimorio di ${owner.name}.`, player);
    return;
  }
  if (c.why === 'divDmg18' && src) {
    const dd = src.x11?.dd18 as { left: number; max: number; hit: number[] } | undefined;
    if (!dd) return;
    const ref = ids[picks[0] ?? 0];
    if (ref !== undefined) {
      dd.hit.push(ref);
      dd.left -= 1;
      const t: TargetRef = ref < 0 ? { kind: 'player', id: -ref - 1 } : { kind: 'perm', id: ref };
      dealDamage(state, src, t, 1);
    }
    if (dd.left > 0) divAsk18(state, player, src);
    else delete src.x11!.dd18;
    return;
  }
  if (c.why === 'dungeon18' && src) {
    enterRoom18(state, player, src, picks[0] ?? 0, 0);
    return;
  }
  if (c.why === 'droom18' && src) {
    const d = Number(bag(p).dg18 ?? 0);
    enterRoom18(state, player, src, d, ids[picks[0] ?? 0] ?? 0);
    return;
  }
  if (c.why === 'storeroom18') {
    const x = findPerm(state, chosen[0] ?? -1);
    if (x) addPlusCounters(state, x, 1);
    return;
  }
  if (c.why === 'fungi18' || c.why === 'twisted18') {
    const x = findPerm(state, chosen[0] ?? -1);
    if (x) {
      bag(x.obj)[c.why] = { by: player, turn: state.turn };
      refreshAttachments(state);
      log(state, `${nm(state, x.obj)}: ${c.why === 'fungi18' ? 'prende -4/-0' : 'non può attaccare'} fino al prossimo turno di ${p.name}.`, player);
    }
    return;
  }
  if (c.why === 'lair18' && src) {
    const o = p.hand.find((x) => x.id === chosen[0]);
    if (o) {
      p.hand.splice(p.hand.indexOf(o), 1);
      if (!castFreeAsAbility(state, player, o, 'Covo del Mago Folle')) p.hand.push(o);
    }
    return;
  }
  if (c.why === 'veils18' || c.why === 'sandfall18') {
    if (picks[0] === 1) {
      if (c.why === 'veils18') {
        if (p.hand.length) pickCards11(state, player, src ?? p.hand[0], 'discard18', p.hand, 'quale carta scarti?', 1, 1, [p.hand.indexOf([...p.hand].sort((a, b) => cmcOf(a) - cmcOf(b))[0])]);
      } else {
        const xs = state.battlefield.filter((x) => x.controller === player && (isCreature(x.obj) || isLand(x.obj) || isType(x.obj, 'Artifact')));
        if (xs.length) pickPerms11(state, player, src ?? xs[0].obj, 'sac18', worstFirst(xs), 'cosa sacrifichi (un artefatto, una creatura o una terra)?', 1, 1);
      }
    } else loseLife(state, player, 2);
    return;
  }
  if (c.why === 'discard18') {
    const o = p.hand.find((x) => x.id === chosen[0]);
    if (o) discardObj(state, player, o);
    return;
  }
  if (c.why === 'sac18') {
    const x = findPerm(state, chosen[0] ?? -1);
    if (x) sacrifice(state, x);
    return;
  }

}

/** Ondata 18: condizioni degli inneschi ("if you attacked this turn" …). */
function gate18(state: GameState, player: PlayerId, g: string, perm?: { obj: CardObject; controller: PlayerId }): boolean | undefined {
  if (g.startsWith('k28:')) return condOpen28(state, player, g, perm);
  if (g.startsWith('k29:')) return openCond29(state, player, g, perm);
  const s = st11(state);
  const mine = () => state.battlefield.filter((x) => x.controller === player);
  const [k, a, b] = g.split(':');
  switch (k) {
    case 'raid18': return s[`raid18:${player}`] === state.turn;
    case 'died18': return s.diedTurn16 === state.turn;
    case 'gl18': {
      const c = s[`gl18:${player}`] as { t: number; n: number } | undefined;
      return c?.t === state.turn && c.n >= Number(a);
    }
    case 'delirium18': {
      const ts = new Set<string>();
      for (const o of state.players[player].graveyard) for (const t of ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery']) if (new RegExp(`\\b${t}\\b`).test(o.card.typeLine)) ts.add(t);
      return ts.size >= 4;
    }
    case 'tapped18':
    case 'untapped18': {
      const x = perm && findPerm(state, perm.obj.id);
      return !!x && x.tapped === (k === 'tapped18');
    }
    case 'nc18': return s[`nc18:${player}`] === state.turn;
    case 'monarch18': return state.monarch === player;
    case 'noMonarch18': return state.monarch === undefined;
    case 'initiative18': return initiative12(state) === player;
    case 'hand0': return state.players[player].hand.length === 0;
    case 'cmdr18': return mine().some((x) => x.obj.isCommander);
    case 'grave7': return state.players[player].graveyard.length >= 7;
    case 'myTurn18': return state.active === player;
    case 'notMyTurn18': return state.active !== player;
    case 'noCr18': return !state.battlefield.some((x) => isCreature(x.obj));
    case 'poison18': return opponents(state, player).some((q) => (q.poison ?? 0) >= 3);
    case 'moreCr18': {
      const n = mine().filter((x) => isCreature(x.obj)).length;
      return opponents(state, player).some((q) => state.battlefield.filter((x) => x.controller === q.id && isCreature(x.obj)).length > n);
    }
    case 'mostLife18': return opponents(state, player).every((q) => q.life < state.players[player].life);
    case 'lessLife18': return opponents(state, player).some((q) => q.life > state.players[player].life);
    case 'selfCr18': return !!perm && isCreature(perm.obj);
    case 'selfType18': return !!perm && isType(perm.obj, a);
    case 'lifeLe18': return state.players[player].life <= Number(a);
    case 'lifeGe18': return state.players[player].life >= Number(a);
    case 'pow18': return mine().filter((x) => isCreature(x.obj)).reduce((n, x) => n + Math.max(0, power(x)), 0) >= Number(a);
    case 'ctrl18': return mine().filter((x) => permSpec18(x, g.split(':').slice(2).join(':'), perm?.obj.id)).length >= Number(a);
    case 'kicked': return !!perm?.obj.kicked;
    case 'dungeon18': return Number(bag(state.players[player]).dgDone18 ?? 0) > 0 || bag(state.players[player]).undercity === 8;
    case 'upkeep18': return state.step === 'upkeep';
    case 'craft21': return !!perm && craftMats21(state, player, perm.obj, a ?? '').length > 0;
    case 'myUpkeep21': return state.step === 'upkeep' && state.active === player;
    case 'licid21': return !!perm?.obj.x11?.licid21;
    case 'notLicid21': return !perm?.obj.x11?.licid21;
    case 'isCast21': {
      const v = s[`is21:${player}`] as { t: number; n: number } | undefined;
      return !!v && v.t === state.turn && v.n >= Number(a);
    }
    case 'spent21': {
      const sp = [...state.stack].reverse().find((i) => i.kind === 'spell' && i.controller === player);
      return Number(sp?.source.x11?.spent21 ?? 0) >= Number(a);
    }
    case 'casts21': return (state.castsThisTurn?.[player] ?? 0) >= Number(a);
    case 'siege23': { const [nm23, inner] = g.slice(8).split('¤'); return perm?.obj.x11?.siege23 === nm23 && (!inner || gate9Open(state, player, inner, perm)); }
    case 'and21': return state.active === player && !!gate18(state, player, g.slice(6), perm);
    case 'nctr21': {
      const x = perm ? findPerm(state, perm.obj.id) : undefined;
      return !!x && (b === '+1/+1' ? Math.max(0, x.counters ?? 0) : b === '-1/-1' ? Math.max(0, -(x.counters ?? 0)) : b === 'time' ? x.time ?? 0 : b === 'oil' ? x.named?.oil ?? 0 : b === 'stun' ? x.stun ?? 0 : b === 'loyalty' ? x.loyalty ?? 0 : x.named?.[b] ?? (b === 'charge' ? x.obj.charge ?? 0 : 0)) >= Number(a);
    }
    case 'atkStep22': return state.step === 'attack' && state.attacks.length > 0;
    case 'gift23': return (perm?.obj ?? undefined)?.x11?.giftTo !== undefined;
    case 'not22': return !gate9Open(state, player, g.slice(6), perm);
    case 'fullParty22': return partySize14(state, player) >= 4;
    case 'nlEnt23': { const b = state.players[player].x11?.nlE23 as { t: number; n: number } | undefined; return !!b && b.t === state.turn && b.n >= Number(a); }
    case 'gyL23': return state.players[player].x11?.gyL23 === state.turn;
    case 'mostCol23': { const cnt = (c: string) => state.battlefield.filter((x) => colorsOf(x.obj).includes(c as Color)).length; const mine = cnt(a); return ['W', 'U', 'B', 'R', 'G'].every((c) => cnt(c) <= mine); }
    case 'noDmgYet23': return !perm?.obj.x11?.dmg22;
    case 'hostCr23': { const h = perm ? findPerm(state, perm.obj.id) : undefined; const x = h?.attachedTo !== undefined ? findPerm(state, h.attachedTo) : undefined; return !!x && isCreature(x.obj); }
    case 'gy0_23': return state.players[player].graveyard.length === 0;
    case 'hasKw23': { const x = perm ? findPerm(state, perm.obj.id) : undefined; return !!x && hasKw(x.obj, a as Keyword); }
    case 'anyCol23': return state.battlefield.some((x) => colorsOf(x.obj).includes(a as Color));
    case 'ncN23': return turnN11(st11(state).ncCast?.[player], state) >= Number(a);
    case 'libLe23': return state.players.some((q) => !q.lost && q.library.length <= Number(a));
    case 'sacT23': { const v = st11(state)[`sacL23:${player}`] as { t: number; o: CardObject[] } | undefined; return v?.t === state.turn && v.o.filter((o) => castSpec16(o, g.split(':').slice(2).join(':') || 'permanent')).length >= Number(a); }
    case 'ctrN23': { const x = perm ? findPerm(state, perm.obj.id) : undefined; const k = g.split(':').slice(2).join(':'); return !!x && (k === 'charge' ? (x.obj.charge ?? 0) : k === '+1/+1' ? Math.max(0, x.counters ?? 0) : Number(x.named?.[k] ?? 0)) >= Number(a); }
    case 'anyHand0_23': return state.players.some((q) => !q.lost && q.hand.length === 0);
    case 'oppLifeLe23': return opponents(state, player).some((q) => !q.lost && q.life <= Number(a));
    case 'from23': { const f = perm?.obj.x11?.from21; return !!perm?.obj.x11?.cast && (a === 'nothand' ? f !== 'hand' : f === a); }
    case 'exW23': { const ids = new Set((state.impulse10 ?? []).filter((x) => x.src23 === perm?.obj.id).map((x) => x.obj)); return state.players.some((q) => q.exile.some((o) => ids.has(o.id))); }
    case 'had23': {
      const id = ITEM21?.subject ?? perm?.obj.id;
      const live = id !== undefined ? findPerm(state, id) : undefined;
      const cs: Record<string, number> = live ? { ...live.named, ...((live.counters ?? 0) > 0 && { '+1/+1': live.counters! }), ...((live.counters ?? 0) < 0 && { '-1/-1': -live.counters! }) } : (id !== undefined ? LASTN23.get(id) ?? {} : {});
      const n = a === 'any' ? Object.values(cs).reduce((x, y) => x + Math.max(0, y), 0) : cs[a] ?? 0;
      return b === '0' ? n === 0 : n >= Number(b);
    }
    case 'thpHand23': { const q = THP20 !== undefined ? state.players[THP20] : undefined; if (!q) return false; return a === 'le' ? q.hand.length <= Number(b) : q.hand.length >= Number(b); }
    case 'atkMost24': case 'atkLeast24': {
      const at = state.attacks.find((y) => y.attacker === (ITEM21?.subject ?? perm?.obj.id) && y.planeswalker === undefined);
      if (!at) return false;
      const ls = state.players.filter((q) => !q.lost).map((q) => q.life);
      return k === 'atkMost24' ? state.players[at.defender].life >= Math.max(...ls) : state.players[at.defender].life <= Math.min(...ls);
    }
    case 'noLand23': return state.active !== player || state.players[player].landsPlayed === 0;
    case 'lost23': return state.players.filter((q) => q.lost).length >= Number(a);
    case 'castSp23': { const v = st11(state)[`cl23:${player}`] as { t: number; o: CardObject[] } | undefined; return (v?.t === state.turn ? v.o.filter((x) => castSpec16(x, g.split(':').slice(1).join(':'))).length : 0) >= 1; }
    case 'poisDef23': return opponents(state, player).some((q) => !q.lost && (q.poison ?? 0) > 0);
    case 'anyBf23': return state.battlefield.some((x) => castSpec16(x.obj, g.split(':').slice(1).join(':')));
    case 'gMine23': { const f = a === 'tgh' ? toughness : power; const cs = state.battlefield.filter((x) => isCreature(x.obj)); const mx = Math.max(...cs.map(f)); return cs.some((x) => x.controller === player && f(x) === mx && (b === 't' || cs.filter((y) => f(y) === mx).every((y) => y.controller === player))); }
    case 'land23x': return state.active === player && state.players[player].landsPlayed > 0;
    case 'mainNow23': return state.active === player && (state.step === 'main1' || state.step === 'main2');
    case 'sc23': { const o = perm?.obj; const sc = String(o?.x11?.sc23 ?? ''); return !!o?.x11?.cast && sc.split('').filter((c) => c === a).length >= Number(b); }
    case 'lsN23': {
      const got = (pid: PlayerId) => { const v = st11(state)[`lsN23:${pid}`] as { t: number; n: number } | undefined; return v?.t === state.turn ? v.n : 0; };
      const N = Number(a);
      if (b === 'y') return got(player) >= N;
      if (b === 'a') return state.players.some((q) => got(q.id) >= N);
      if (b === 'e') return opponents(state, player).every((q) => got(q.id) >= N);
      if (b === 't') { const tp = THP20 ?? player; return got(tp) >= N; }
      return opponents(state, player).some((q) => got(q.id) >= N);
    }
    case 'llLast23': return ((st11(state)[`llTs23:${player}`] as number[] | undefined) ?? []).includes(state.turn - 1);
    case 'dOpp23': { const dd = perm?.obj.x11?.dmg22 as { turn: number; to: number[] } | undefined; return !!dd && dd.turn === state.turn && dd.to.some((t) => t >= 0 && (a === 'a' || t !== player)); }
    case 'tok23': return st11(state)[`tok23:${player}`] === state.turn;
    case 'disc23': return st11(state)[`disc23:${player}`] === state.turn;
    case 'both23': { const nc = turnN11(st11(state).ncCast?.[player], state); return nc > 0 && (state.castsThisTurn?.[player] ?? 0) > nc; }
    case 'firstCb23': return (st11(state).combatN?.turn === state.turn ? st11(state).combatN.n : 1) <= 1;
    case 'noFH23': return st11(state)[`fh23:${player}`] !== state.turn;
    case 'actN23': { const b = perm?.obj.x11?.actN23 as { t: number; n: number } | undefined; return !!b && b.t === state.turn && b.n >= Number(a); }
    case 'resN23': { const b = perm?.obj.x11?.resN23 as { t: number; n: number } | undefined; return !!b && b.t === state.turn && b.n === Number(a); }
    case 'objIs22': { const o = obj22(state); return !!o && castSpec16(o, g.slice(8)); }
    case 'oppMoreHand22': return opponents(state, player).some((o) => o.hand.length > state.players[player].hand.length);
    case 'atkMe22': return state.attacks.some((x) => x.defender === player && x.planeswalker === undefined);
    case 'lifeEq22': return state.players[player].life === Number(a);
    case 'diedN22': return s.diedTurn16 === state.turn && Number(s.diedN20 ?? 0) >= Number(a);
    case 'main22': return state.active === player && (state.step === 'main1' || state.step === 'main2');
    case 'oppHand0_22': return opponents(state, player).some((o) => o.hand.length === 0);
    case 'handLt22': return state.players[player].hand.length < Number(a);
    case 'solved22': return !!(perm && findPerm(state, perm.obj.id)?.obj.x11?.solved22);
    case 'atkN22': { const an = st11(state).atkN21 as { t: number; n: number } | undefined; return !!an && an.t === state.turn && an.n >= Number(a); }
    case 'inGy22': return !!perm && state.players.some((q) => q.graveyard.some((o) => o.id === perm.obj.id));
    case 'hasCtr22': {
      const me = perm ? findPerm(state, perm.obj.id) : undefined;
      if (!me) return false;
      return a === '+1/+1' ? (me.counters ?? 0) > 0 : a === '-1/-1' ? (me.counters ?? 0) < 0 : a === 'charge' ? (me.obj.charge ?? 0) > 0 : a === 'loyalty' ? (me.loyalty ?? 0) > 0 : Number(me.named?.[a] ?? 0) > 0;
    }
    case 'kk22': {
      const k = Number((perm?.obj ?? SRC17)?.x11?.kk22 ?? 0); const want = Number(a);
      return (k & want) === want;
    }
    case 'host22': {
      const me = perm ? findPerm(state, perm.obj.id) : undefined;
      const h = me?.attachedTo !== undefined ? findPerm(state, me.attachedTo) : undefined;
      return !!h && (a === 'attacking' ? state.attacks.some((x) => x.attacker === h.obj.id) : a === 'tapped' ? h.tapped : !h.tapped);
    }
    case 'cntC23': return evalCount(state, player, g.split(':').slice(2).join(':')) >= Number(a);
    case 'cntGe22': return evalCount17(state, player, g.split(':').slice(2).join(':')) >= Number(a);
    case 'or22': case 'and22': {
      const [x, y] = g.slice(6).split('¦');
      const rx = gate9Open(state, player, x, perm), ry = gate9Open(state, player, y, perm);
      return k === 'or22' ? rx || ry : rx && ry;
    }
    case 'untapped22': { const me = perm ? findPerm(state, perm.obj.id) : undefined; return !!me && !me.tapped; }
    case 'tapped22': { const me = perm ? findPerm(state, perm.obj.id) : undefined; return !!me && me.tapped; }
    case 'monarch22': return state.monarch === player;
    case 'attached22': { const me = perm ? findPerm(state, perm.obj.id) : undefined; const h = me?.attachedTo !== undefined ? findPerm(state, me.attachedTo) : undefined; return !!h && isCreature(h.obj); }
    case 'enchanted22': return !!perm && state.battlefield.some((x) => x.attachedTo === perm.obj.id && hasSubtype(x.obj, 'Aura'));
    case 'attacking22': return !!perm && state.attacks.some((a) => a.attacker === perm.obj.id);
    case 'blkStep22': return state.step === 'block';
    case 'blocked21': return !!perm && state.blocks.some((bl) => bl.attacker === perm.obj.id);
    case 'combat21': return state.step === 'attack' || state.step === 'block';
    case 'dBlk21': return state.step === 'block';
    case 'preAtk21': return state.step === 'upkeep' || state.step === 'main1';
    case 'myPreAtk21': return state.active === player && (state.step === 'upkeep' || state.step === 'main1');
    case 'coven18': return new Set(mine().filter((x) => isCreature(x.obj)).map((x) => power(x))).size >= 3;
    case 'void18': return s.nl18 === state.turn || s.warp18 === state.turn;
    case 'diedMine18': return s[`dm18:${player}`] === state.turn;
    case 'mvs21': return new Set(state.players[player].graveyard.map((o) => cmcOf(o))).size >= Number(a);
    case 'xGe21': return (perm?.obj.xPaid ?? 0) >= Number(a);
    case 'desc21': {
      const d = s[`desc21:${player}`] as { t: number; n: number } | undefined;
      return d?.t === state.turn && d.n > 0;
    }
    case 'cdh26': { const h = s.cdh26 as { t: number; l: { o: CardObject; p: PlayerId }[] } | undefined; const sp = g.split(':').slice(2).join(':'); return h?.t === state.turn && h.l.some((x) => (a === 'any' || x.p !== player) && (!sp || castSpec16(x.o, sp))); }
    case 'oppLost18': return opponents(state, player).some((q) => s[`ll18:${q.id}`] === state.turn);
    case 'fromHand18': return !!perm?.obj.x11?.cast && !!perm.obj.x11.fromHand;
  }
  return gate19(state, player, g, perm);
}

/** Ondata 19: altre condizioni a parole ("As long as ~ is equipped, …"). */
function gate19(state: GameState, player: PlayerId, g: string, perm?: { obj: CardObject; controller: PlayerId }): boolean | undefined {
  const [k, a, b] = g.split(':');
  const me = perm ? findPerm(state, perm.obj.id) : undefined;
  const p = state.players[player];
  const att = (t: string) => !!me && state.battlefield.some((x) => x.attachedTo === me.obj.id && hasSubtype(x.obj, t));
  switch (k) {
    case 'equipped19': return att('Equipment');
    case 'enchanted19': return att('Aura');
    case 'encEq19': return att('Equipment') || att('Aura');
    case 'modified19': return att('Equipment') || state.battlefield.some((x) => x.attachedTo === me?.obj.id && hasSubtype(x.obj, 'Aura') && x.controller === player) || (me?.counters ?? 0) > 0 || Object.values(me?.named ?? {}).some((v) => v > 0);
    case 'monstrous19': return !!me?.monstrous;
    case 'renowned19': return !!me?.renowned;
    case 'atk19': return !!me && state.attacks.some((x) => x.attacker === me.obj.id);
    case 'alone21': return !!me && state.attacks.length === 1 && state.attacks[0].attacker === me.obj.id;
    case 'blk19': return !!me && state.blocks.some((x) => x.blocker === me.obj.id);
    case 'atkBlk19': return !!me && (state.attacks.some((x) => x.attacker === me.obj.id) || state.blocks.some((x) => x.blocker === me.obj.id));
    case 'paired19': return !!me?.x11?.pair;
    case 'multiOther19': return state.battlefield.some((x) => x.controller === player && x.obj.id !== perm?.obj.id && colorsOf19(x.obj).length >= 2);
    case 'entered19': return !!me && me.enteredTurn === state.turn;
    case 'attacked19': return !!me && me.x11?.att17 === state.turn;
    case 'blessing19': return !!p.blessing;
    case 'lostLife19': return st11(state)[`ll18:${player}`] === state.turn;
    case 'mostHand19': return opponents(state, player).every((q) => q.hand.length < p.hand.length);
    case 'onBf19': return !!me;
    case 'ctrlO19': return state.battlefield.some((x) => x.controller === player && x.obj.id !== perm?.obj.id && permSpec18(x, a));
    case 'none19': return !state.battlefield.some((x) => x.controller === player && permSpec18(x, a));
    case 'noneO19': return !state.battlefield.some((x) => x.controller === player && x.obj.id !== perm?.obj.id && permSpec18(x, a));
    case 'oppCtl19': return opponents(state, player).some((q) => state.battlefield.filter((x) => x.controller === q.id && permSpec18(x, b)).length >= Number(a));
    case 'crime19': return st11(state)[`crime19:${player}`] === state.turn;
    case 'night19': return state.dayNight === 'night';
    case 'cast19': return (state.castsThisTurn?.[player] ?? 0) > 0;
    case 'oppCr19': return opponents(state, player).reduce((n, q) => n + state.battlefield.filter((x) => x.controller === q.id && isCreature(x.obj)).length, 0) >= Number(a);
    case 'oppDrew19': return opponents(state, player).some((q) => bag(q).drawnTurn === state.turn && (bag(q).drawn as number[]).length >= Number(a));
    case 'ringBearer19': return !!me && st11(state).ring?.[player]?.bearer === me.obj.id;
    case 'ctr19': {
      if (!me) return false;
      const n = !b || b === '+1/+1' ? (me.counters ?? 0) : b === 'oil' ? (me.named?.oil ?? 0) : Number(me.named?.[b] ?? 0);
      return n >= Number(a);
    }
    case 'drawn19': return bag(p).drawnTurn === state.turn && (bag(p).drawn as number[]).length >= Number(a);
    case 'handGe19': return p.hand.length >= Number(a);
    case 'handEq27': return p.hand.length === Number(a);
    case 'handLe19': return p.hand.length <= Number(a);
    case 'graveCr19': return p.graveyard.filter((o) => isType(o, 'Creature')).length >= Number(a);
    case 'graveN19': return p.graveyard.length >= Number(a);
    case 'batt20': return !!perm && state.attacks.some((x) => x.attacker === perm.obj.id);
    case 'atkTop20': {
      const at = perm ? state.attacks.find((x) => x.attacker === perm.obj.id) : undefined;
      if (!at || at.planeswalker !== undefined) return false;
      const l = state.players[at.defender].life;
      return opponents(state, player).every((q) => q.life <= l);
    }
    case 'dctl20': {
      const at = state.attacks.find((x) => x.attacker === perm?.obj.id);
      return !!at && state.battlefield.filter((x) => x.controller === at.defender && permSpec18(x, g.split(':').slice(2).join(':'))).length >= Number(a);
    }
    case 'ent20': return state.battlefield.some((x) => x.controller === player && x.enteredTurn === state.turn && (a !== 'o' || x.obj.id !== perm?.obj.id) && permSpec18(x, g.split(':').slice(2).join(':')));
    case 'graveSp20': return p.graveyard.filter((o) => castSpec16(o, g.split(':').slice(2).join(':'))).length >= Number(a);
    case 'selfPow19': return !!me && power(me) >= Number(a);
    case 'exact19': return state.battlefield.filter((x) => x.controller === player && isType(x.obj, b[0].toUpperCase() + b.slice(1))).length === Number(a);
    case 'oppGrave19': return opponents(state, player).some((q) => q.graveyard.length >= Number(a));
    case 'devLt19': {
      const cs = b.split(',').map((c) => ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' })[c]!);
      let n = 0;
      for (const x of state.battlefield) if (x.controller === player) for (const sym of x.obj.card.manaCost?.match(/\{[^}]+\}/g) ?? []) if (cs.some((c) => sym.includes(c))) n++;
      return n < Number(a);
    }
  }
  return undefined;
}

function colorsOf19(o: CardObject): string[] {
  return colorsOf(o);
}

/** Una descrizione a parole confrontata con un permanente, con forza/costituzione attuali. */
export function permSpec18(x: Permanent, spec0: string, self?: number): boolean {
  let spec = spec0;
  let mm: RegExpExecArray | null;
  while ((mm = /^(other|tapped|untapped) /.exec(spec))) {
    if (mm[1] === 'other' && x.obj.id === self) return false;
    if (mm[1] === 'tapped' && !x.tapped) return false;
    if (mm[1] === 'untapped' && x.tapped) return false;
    spec = spec.slice(mm[0].length);
  }
  const m = /^(.*?) ?with (power|toughness) (\d+) or (greater|less)$/.exec(spec);
  if (!m) return castSpec16(x.obj, spec);
  const v = m[2] === 'power' ? power(x) : toughness(x);
  if (m[4] === 'greater' ? v < Number(m[3]) : v > Number(m[3])) return false;
  return castSpec16(x.obj, m[1]);
}

/** Ondata 21: "When you next cast an instant or sorcery spell this turn, copy that spell." */
function nextCopy21(state: GameState, player: PlayerId, obj: CardObject) {
  const s = st11(state);
  const list = (s.nc21 as { p: PlayerId; turn: number; spec: string; src: CardObject; n: number }[] | undefined) ?? [];
  const left: typeof list = [];
  for (const d of list) {
    if (d.turn !== state.turn) continue;
    if (d.p !== player || !castSpec16(obj, d.spec)) { left.push(d); continue; }
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: d.src, controller: player, effects: Array.from({ length: d.n }, () => ({ kind: 'c9', id: 'copySpellCast11' }) as Effect), text: 'Copia la magia', subject: obj.id, subjectPlayer: player });
  }
  s.nc21 = left;
}

/** Ondata 21: permanenti distrutti dall'ultimo "Destroy all" (per "for each creature destroyed this way"). */
export let DESTROYED21 = 0;

/** Ondata 21: "with mana value N or less/greater". */
function cmcOk21(o: CardObject, sp: string): boolean {
  const m = /with mana value (\d+) or (less|greater)$/.exec(sp);
  if (!m) return true;
  return m[2] === 'less' ? cmcOf(o) <= Number(m[1]) : cmcOf(o) >= Number(m[1]);
}

/** Ondata 21: prende il controllo fino a fine turno, STAPpa e dà rapidità. */
export function threaten21(state: GameState, player: PlayerId, x: Permanent) {
  if (x.threatenedFrom === undefined) x.threatenedFrom = x.controller;
  x.controller = player;
  x.tapped = false;
  x.enteredTurn = Math.min(x.enteredTurn, state.turn - 1);
  addTemp(x, 0, 0, ['haste']);
  state.attacks = state.attacks.filter((a) => a.attacker !== x.obj.id);
  state.blocks = state.blocks.filter((b) => b.blocker !== x.obj.id);
  log(state, `${state.players[player].name} prende il controllo di ${nm(state, x.obj)} fino a fine turno.`, player);
  refreshAttachments(state);
}

/** Ondata 30: carte messe in esilio da qualsiasi zona ("exIn"; f: gy, hand, bf, stack, altrimenti lib). */
function exileIn30(state: GameState) {
  const s = st11(state);
  const prev = s.ex30 as { ex: number[][]; gy: number[]; hd: number[]; st: number[] } | undefined;
  s.ex30 = { ex: state.players.map((q) => q.exile.map((o) => o.id)), gy: state.players.flatMap((q) => q.graveyard.map((o) => o.id)), hd: state.players.flatMap((q) => q.hand.map((o) => o.id)), st: state.stack.map((i) => i.source.id) };
  if (!prev) return;
  for (const q of state.players) {
    const was = new Set(prev.ex[q.id]);
    for (const o of q.exile.filter((c) => !was.has(c.id))) notePerm(state, 'exIn', { obj: o, controller: q.id }, { f: prev.gy.includes(o.id) ? 'gy' : prev.hd.includes(o.id) ? 'hand' : prev.st.includes(o.id) ? 'stack' : log28(state).ev.some((e) => e.e === 'leave' && e.o === o.id) ? 'bf' : 'lib' });
  }
}
/** Ondata 18: "whenever one or more cards leave your graveyard" (confronto con l'ultima volta). */
function graveLeave18(state: GameState) {
  exileIn30(state);
  graveEnter21(state);
  const s = st11(state);
  const prev = s.gs18 as number[][] | undefined;
  const cur = state.players.map((q) => q.graveyard.map((o) => o.id));
  s.gs18 = cur;
  if (!prev) return;
  const findObj = (id: number): CardObject | undefined => {
    for (const q of state.players) for (const z of [q.exile, q.hand, q.library, q.graveyard, q.commandZone]) { const o = z.find((x) => x.id === id); if (o) return o; }
    return state.battlefield.find((x) => x.obj.id === id)?.obj ?? state.stack.find((x) => x.source.id === id)?.source;
  };
  for (const q of state.players) {
    const now = new Set(cur[q.id]);
    const left = (prev[q.id] ?? []).filter((id) => !now.has(id));
    if (!left.length || q.lost) continue;
    bag(q).gyL23 = state.turn;
    const objs = left.map(findObj).filter((o): o is CardObject => !!o);
    for (const o of objs) notePerm(state, 'gyLeave', { obj: o, controller: q.id });
    for (const w of state.battlefield.filter((x) => x.controller === q.id && !x.obj.token)) {
      for (const t of scriptFor(w.obj.card).triggers) {
        if (t.event !== 'graveLeave18') continue;
        const f = t.filter?.w16;
        if (f?.spec && !objs.some((o) => castSpec16(o, f.spec!))) continue;
        if (f?.myTurn18 && state.active !== q.id) continue;
        if (t.gate9 && !gate9Open(state, q.id, t.gate9, w)) continue;
        if (!once16(state, w.obj, t)) continue;
        pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: q.id, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), ...(!t.supported && { unsupported: true }) });
      }
    }
  }
}

function attach18(state: GameState, player: PlayerId, eq: Permanent, host: Permanent) {
  eq.attachedTo = host.obj.id;
  refreshAttachments(state);
  log(state, `${nm(state, eq.obj)} viene assegnata a ${nm(state, host.obj)}.`, player);
}

/** Il costo per girare a faccia in su: metamorfosi, oppure il costo di mana di una creatura manifestata. */
export function faceUpCost18(perm: Permanent): { mana: string; mega?: boolean; room20?: string } | undefined {
  const rm = room20(perm);
  if (rm) return { mana: rm.locked.manaCost, room20: rm.locked.name };
  const m = scriptFor(perm.obj.card).morph;
  if (m) return m;
  if (perm.obj.x11?.manifest18 && /\bCreature\b/.test(frontTypeLine(perm.obj.card)) && perm.obj.card.manaCost) return { mana: perm.obj.card.manaCost };
  return undefined;
}

/** Ward di un permanente: la sua, quella concessa da un'aura/equipaggiamento o da un gruppo. */
function wardOf21(state: GameState, y: Permanent): { n: number; life?: boolean } | undefined {
  return wardX312(state, y) ?? ward21(y.obj) ?? state.battlefield.filter((a) => a.attachedTo === y.obj.id).map((a) => /has ward \{(\d+)\}/.exec(a.obj.card.oracleText ?? '')).filter(Boolean).map((m) => ({ n: Number(m![1]) }) as { n: number; life?: boolean })[0] ?? wardG22(state, y);
}
/** Qualche bersaglio ha ward contro il controllore di `item`? */
function wardHit21(state: GameState, item: StackItem, targets: TargetRef[]): boolean {
  return targets.some((x) => {
    const y = x.kind === 'perm' ? findPerm(state, x.id) : undefined;
    return !!y && y.controller !== item.controller && !y.obj.faceDown && !noWard30(state, y) && (!!wardOf21(state, y) || !!ward29(y.obj));
  });
}

/** Ondata 18: "whenever ~ becomes the target of a spell or ability …". */
function targeted18(state: GameState, item: StackItem, targets: TargetRef[]) {
  // Ondata 21: Ward {N} / Ward—Pay N life.
  for (const x of targets) {
    if (x.kind !== 'perm') continue;
    const y = findPerm(state, x.id);
    if (!y || y.controller === item.controller || y.obj.faceDown || noWard30(state, y)) continue;
    const w = wardOf21(state, y);
    const w29 = w ? undefined : ward29(y.obj);
    if (w29) {
      state.stack.push({ id: state.nextId++, kind: 'trigger', source: y.obj, controller: y.controller, effects: [{ kind: 'c9', id: 'ward29', s: JSON.stringify(w29) } as Effect], text: 'Ward', subject: y.obj.id, subjectPlayer: item.controller, tgtItem21: item.id });
      log(state, `Si innesca Ward di ${nm(state, y.obj)}.`, y.controller);
    }
    if (!w) continue;
    state.stack.push({ id: state.nextId++, kind: 'trigger', source: y.obj, controller: y.controller, effects: [{ kind: 'c9', id: 'ward21', n: w.n, m: w.life ? 2 : 1 } as Effect], text: 'Ward', subject: y.obj.id, subjectPlayer: item.controller, tgtItem21: item.id });
    log(state, `Si innesca Ward di ${nm(state, y.obj)}.`, y.controller);
  }
  for (const w of [...state.battlefield]) {
    if (w.obj.token || w.obj.faceDown) continue;
    for (const t of scriptFor(w.obj.card).triggers) {
      if (t.event !== 'targeted18') continue;
      const f = t.filter?.w16;
      if (!f?.who18) continue;
      if (f.spellOnly18 && item.kind !== 'spell') continue;
      if (f.by18 === 'opp' && item.controller === w.controller) continue;
      if (f.by18 === 'you' && item.controller !== w.controller) continue;
      const hit = targets.find((x) => {
        if (x.kind === 'player') return f.who18 === 'youOrPerm' && x.id === w.controller;
        if (x.kind !== 'perm') return false;
        const y = findPerm(state, x.id);
        if (!y) return false;
        switch (f.who18) {
          case 'self': return y.obj.id === w.obj.id;
          case 'ench': return w.attachedTo === y.obj.id;
          case 'yourCreature': return y.controller === w.controller && isCreature(y.obj);
          case 'yourPerm': return y.controller === w.controller && (!f.spec || castSpec16(y.obj, f.spec));
          case 'youOrPerm': return y.controller === w.controller;
          case 'anyCreature': return isCreature(y.obj);
        }
        return false;
      });
      if (!hit) continue;
      if (f.first18) {
        const k = `tg18:${t.text}`;
        if (bag(w.obj)[k] === state.turn) continue;
        bag(w.obj)[k] = state.turn;
      }
      if (t.gate9 && !gate9Open(state, w.controller, t.gate9, w)) continue;
      if (!once16(state, w.obj, t)) continue;
      state.stack.push({ id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), ...(hit.kind === 'perm' && { subject: hit.id }), subjectPlayer: item.controller, tgtItem21: item.id, ...(!t.supported && { unsupported: true }) });
      log(state, `Si innesca ${nm(state, w.obj)}.`, w.controller);
    }
  }
}

/** Ondata 18: "whenever a creature attacks you (or a planeswalker you control)". */
function attacksYou18(state: GameState, attacks: Attack[]) {
  const seen = new Set<string>();
  for (const a of attacks) {
    const att = findPerm(state, a.attacker);
    if (!att) continue;
    for (const w of state.battlefield) {
      if (w.obj.token || w.obj.faceDown || w.controller !== a.defender) continue;
      for (const t of scriptFor(w.obj.card).triggers) {
        if (t.event !== 'attacksYou18') continue;
        const f = t.filter?.w16 ?? {};
        if (a.planeswalker !== undefined && !f.pw18) continue;
        if (f.oppAttack18) {
          const k = `${w.obj.id}:${t.text}`;
          if (seen.has(k)) continue;
          seen.add(k);
        } else if (f.spec && !attSpec18(att, f.spec)) continue;
        if (t.gate9 && !gate9Open(state, w.controller, t.gate9, w)) continue;
        if (!once16(state, w.obj, t)) continue;
        pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), subject: att.obj.id, subjectPlayer: att.controller, ...(!t.supported && { unsupported: true }) });
      }
    }
  }
}
function attSpec18(x: Permanent, spec: string): boolean {
  const m = /^(.*?) with(out)? flying$/.exec(spec);
  if (m) return hasKw(x.obj, 'flying') !== !!m[2] && castSpec16(x.obj, m[1]);
  return permSpec18(x, spec);
}

export const LKI18 = new Map<number, { p: number; t: number; c: number; ctl: PlayerId }>();

/** Trattenere: non attacca, non blocca e non attiva abilità fino al prossimo turno di chi l'ha trattenuta. */
function detained18(state: GameState, x: Permanent): boolean {
  const d = x.obj.x11?.det18 as { by: PlayerId; turn: number } | undefined;
  if (!d) return false;
  if (state.active === d.by && state.turn > d.turn) {
    delete x.obj.x11!.det18;
    return false;
  }
  return true;
}
function statics18(state: GameState, add: (id: number, b: EquipBonus) => void) {
  for (const x of state.battlefield) if (detained18(state, x)) add(x.obj.id, { power: 0, toughness: 0, keywords: [], cantAttackOrBlock: true });
  for (const x of state.battlefield) {
    for (const k of ['fungi18', 'twisted18']) {
      const d = x.obj.x11?.[k] as { by: PlayerId; turn: number } | undefined;
      if (!d) continue;
      if (state.active === d.by && state.turn > d.turn) {
        delete x.obj.x11![k];
        continue;
      }
      add(x.obj.id, k === 'fungi18' ? { power: -4, toughness: 0, keywords: [] } : { power: 0, toughness: 0, keywords: [], cantAttack15: true });
    }
  }
}

let LIFE18: number[] | undefined;

/** Resistere N: segnalini +1/+1 sul permanente oppure una pedina Spirito N/N. */
function endure18(state: GameState, player: PlayerId, src: CardObject, pick: number) {
  const n = Number(src.x11?.en18 ?? 1);
  const x = findPerm(state, src.id);
  if (pick === 0 && x) {
    addPlusCounters(state, x, n);
    log(state, `${nm(state, src)} resiste: ${n} segnalini +1/+1.`, player);
  } else {
    makeToken(state, player, 'Spirito', n, n, ['W']);
    log(state, `${nm(state, src)} resiste: pedina Spirito ${n}/${n}.`, player);
  }
}

/** Danno diviso: un punto alla volta su un bersaglio scelto (al massimo `max` bersagli diversi). */
function divAsk18(state: GameState, player: PlayerId, src: CardObject) {
  const dd = src.x11?.dd18 as { left: number; max: number; hit: number[]; spec?: string };
  const distinct = new Set(dd.hit);
  const opts: { id: number; label: string; foe: boolean }[] = [];
  if (!dd.spec) for (const q of alivePlayers(state)) opts.push({ id: -q.id - 1, label: q.name, foe: q.id !== player });
  for (const x of state.battlefield) if ((dd.spec ? castSpec16(x.obj, dd.spec) && (isCreature(x.obj) || isType(x.obj, 'Planeswalker')) : isCreature(x.obj) || isType(x.obj, 'Planeswalker')) && !hasKw(x.obj, 'shroud') && !(hasKw(x.obj, 'hexproof') && x.controller !== player)) opts.push({ id: x.obj.id, label: `${x.obj.card.name}${x.controller !== player ? ` (${state.players[x.controller].name})` : ''}`, foe: x.controller !== player });
  const ok = opts.filter((o) => distinct.size < dd.max || distinct.has(o.id));
  if (!ok.length) return;
  const ai = Math.max(0, ok.findIndex((o) => o.foe && o.id >= 0 && dd.hit.includes(o.id)) >= 0 ? ok.findIndex((o) => o.foe && dd.hit.includes(o.id)) : ok.findIndex((o) => o.foe));
  askOpt10(state, player, src, { why: 'divDmg18', options: ok.map((o) => o.label), min: 1, max: 1, ai: [ai], ids: ok.map((o) => o.id) }, `${src.card.name}: a chi assegni il prossimo danno? (ne restano ${dd.left})`);
}

// ————— Ondata 18: "venture into the dungeon" (i tre dungeon base; la Sottocittà resta quella dell'iniziativa) —————
const DUNGEONS18: { name: string; rooms: { n: string; next: number[] }[] }[] = [
  { name: 'Miniera perduta di Phandelver', rooms: [
    { n: "Ingresso della caverna (profetizza 1)", next: [1, 2] },
    { n: 'Tana dei goblin (pedina Goblin 1/1)', next: [3, 4] },
    { n: 'Gallerie della miniera (pedina Tesoro)', next: [4, 5] },
    { n: 'Magazzino (segnalino +1/+1 su una creatura)', next: [6] },
    { n: 'Pozza oscura (ogni avversario perde 1, tu guadagni 1)', next: [6] },
    { n: 'Caverna dei funghi (una creatura prende -4/-0)', next: [6] },
    { n: 'Tempio di Dumathoin (peschi una carta)', next: [] },
  ] },
  { name: 'Dungeon del Mago Folle', rooms: [
    { n: 'Portale spalancato (guadagni 1 punto vita)', next: [1] },
    { n: 'Livello del dungeon (profetizza 1)', next: [2, 3] },
    { n: 'Bazar dei goblin (pedina Tesoro)', next: [4] },
    { n: 'Caverne contorte (una creatura non può attaccare)', next: [4] },
    { n: 'Livello perduto (profetizza 2)', next: [5, 6] },
    { n: 'Caverne delle rune (esili le prime due carte, puoi giocarle)', next: [7] },
    { n: 'Cimitero di Muiral (due pedine Scheletro 1/1)', next: [7] },
    { n: 'Miniere profonde (profetizza 3)', next: [8] },
    { n: 'Covo del Mago Folle (peschi tre carte, ne lanci una gratis)', next: [] },
  ] },
  { name: "Tomba dell'Annientamento", rooms: [
    { n: 'Ingresso con trappola (ogni giocatore perde 1)', next: [1, 3] },
    { n: 'Veli della paura (ogni giocatore perde 2 o scarta)', next: [2] },
    { n: 'Cella di sabbia (ogni giocatore perde 2 o sacrifica)', next: [4] },
    { n: 'Segreta (scarti e sacrifichi artefatto, creatura e terra)', next: [4] },
    { n: 'Culla del Dio della Morte (pedina Dio Orrore 4/4 con tocco letale)', next: [] },
  ] },
];

function venture18(state: GameState, pid: PlayerId, src: CardObject) {
  if (noVenture31(state, pid)) return;
  const p = state.players[pid];
  const b = bag(p);
  const uc = b.undercity as number | undefined;
  if (uc !== undefined && uc !== 8) {
    venture12(state, pid, src);
    return;
  }
  const d = b.dg18 as number | undefined;
  const r = b.dr18 as number | undefined;
  if (d === undefined || r === undefined) {
    askOpt10(state, pid, src, { why: 'dungeon18', options: DUNGEONS18.map((x) => x.name), min: 1, max: 1, ai: [0], ids: [] }, 'in quale dungeon entri?');
    return;
  }
  const next = DUNGEONS18[d].rooms[r].next;
  if (next.length === 1) {
    enterRoom18(state, pid, src, d, next[0]);
    return;
  }
  askOpt10(state, pid, src, { why: 'droom18', options: next.map((i) => DUNGEONS18[d].rooms[i].n), min: 1, max: 1, ai: [0], ids: next }, 'in quale stanza entri?');
}

function enterRoom18(state: GameState, pid: PlayerId, src: CardObject, d: number, room: number, again312 = false) {
  const p = state.players[pid];
  const b = bag(p);
  b.dg18 = d;
  b.dr18 = room;
  log(state, `${p.name} entra in: ${DUNGEONS18[d].rooms[room].n} (${DUNGEONS18[d].name}).`, pid);
  const fx = (effects: Effect[]) => resolveEffects(state, pid, src, effects, []);
  const k = `${d}:${room}`;
  const cr = state.battlefield.filter((x) => isCreature(x.obj) && !hasKw(x.obj, 'shroud') && !(hasKw(x.obj, 'hexproof') && x.controller !== pid));
  for (let i31 = rooms31(state, pid); i31 > 0; i31--) switch (k) {
    case '0:0': case '1:1': fx([{ kind: 'scry', n: 1 }]); break;
    case '0:1': makeToken(state, pid, 'Goblin', 1, 1, ['R']); break;
    case '0:2': case '1:2': createTreasure(state, pid); break;
    case '0:3': if (cr.length) pickPerms11(state, pid, src, 'storeroom18', [...cr].sort((a, c) => Number(c.controller === pid) - Number(a.controller === pid) || permValue0(c) - permValue0(a)), 'su quale creatura metti un segnalino +1/+1?', 1, 1); break;
    case '0:4':
      for (const q of opponents(state, pid)) loseLife(state, q.id, 1);
      gainLife(state, pid, 1);
      break;
    case '0:5': if (cr.length) pickPerms11(state, pid, src, 'fungi18', [...cr].sort((a, c) => Number(a.controller === pid) - Number(c.controller === pid) || power(c) - power(a)), 'quale creatura prende -4/-0 fino al tuo prossimo turno?', 1, 1); break;
    case '0:6': drawCards(state, pid, 1); break;
    case '1:0': gainLife(state, pid, 1); break;
    case '1:3': if (cr.length) pickPerms11(state, pid, src, 'twisted18', [...cr].sort((a, c) => Number(a.controller === pid) - Number(c.controller === pid) || power(c) - power(a)), 'quale creatura non può attaccare fino al tuo prossimo turno?', 1, 1); break;
    case '1:4': fx([{ kind: 'scry', n: 2 }]); break;
    case '1:5': exileToPlay(state, pid, p.library.slice(0, 2)); break;
    case '1:6':
      makeToken(state, pid, 'Scheletro', 1, 1, ['B']);
      makeToken(state, pid, 'Scheletro', 1, 1, ['B']);
      break;
    case '1:7': fx([{ kind: 'scry', n: 3 }]); break;
    case '1:8': {
      const before = new Set(p.hand.map((o) => o.id));
      drawCards(state, pid, 3);
      const drawn = p.hand.filter((o) => !before.has(o.id));
      log(state, `${p.name} rivela: ${drawn.map((o) => o.card.name).join(', ')}.`, pid);
      const ok = drawn.filter((o) => !isLand(o));
      if (ok.length) pickCards11(state, pid, src, 'lair18', bestFirst(ok), 'quale lanci senza pagarne il costo?', 0, 1);
      break;
    }
    case '2:0': for (const q of alivePlayers(state)) loseLife(state, q.id, 1); break;
    case '2:1': case '2:2':
      for (const q of alivePlayers(state)) {
        const has = room === 1 ? q.hand.length > 0 : state.battlefield.some((x) => x.controller === q.id && (isCreature(x.obj) || isLand(x.obj) || isType(x.obj, 'Artifact')));
        if (!has) {
          loseLife(state, q.id, 2);
          continue;
        }
        askOpt10(state, q.id, src, { why: room === 1 ? 'veils18' : 'sandfall18', options: ['Perdi 2 punti vita', room === 1 ? 'Scarta una carta' : 'Sacrifica un artefatto, una creatura o una terra'], min: 1, max: 1, ai: [q.life > 10 ? 0 : 1], ids: [] }, room === 1 ? 'perdi 2 punti vita o scarti una carta?' : 'perdi 2 punti vita o sacrifichi un permanente?');
      }
      break;
    case '2:3': {
      if (p.hand.length) pickCards11(state, pid, src, 'discard18', p.hand, 'quale carta scarti?', 1, 1, [p.hand.indexOf([...p.hand].sort((a, c) => cmcOf(a) - cmcOf(c))[0])]);
      for (const kind of ['Artifact', 'Creature', 'Land']) {
        const xs = state.battlefield.filter((x) => x.controller === pid && (kind === 'Creature' ? isCreature(x.obj) : kind === 'Land' ? isLand(x.obj) : isType(x.obj, 'Artifact')));
        if (xs.length) pickPerms11(state, pid, src, 'sac18', worstFirst(xs), `quale ${kind === 'Artifact' ? 'artefatto' : kind === 'Creature' ? 'creatura' : 'terra'} sacrifichi?`, 1, 1);
      }
      break;
    }
    case '2:4': makeToken(state, pid, 'Dio Orrore', 4, 4, ['B'], ['deathtouch']); break;
  }
  if (again312) return;
  for (let i = rooms312(state, pid); i > 0; i--) enterRoom18(state, pid, src, d, room, true);
  if (!DUNGEONS18[d].rooms[room].next.length) {
    delete b.dg18;
    delete b.dr18;
    b.dgDone18 = Number(b.dgDone18 ?? 0) + 1;
    { const b31 = bag(p); b31.dgNames31 = [...new Set([...((b31.dgNames31 as number[] | undefined) ?? []), d])]; }
    ((b.dgNomi31 ??= []) as string[]).push(DUNGEONS18[d].name);
    log(state, `${p.name} completa ${DUNGEONS18[d].name}.`, pid);
    fireTriggers(state, 'dungeonDone18', state.battlefield.filter((x) => x.controller === pid));
  }
}

/** Ondata 18: il bloccante corrisponde alla descrizione ("artifact creatures", "Walls and/or creatures with flying"…)? */
function blockSpec18(b: Permanent, a: Permanent, spec: string): boolean {
  return spec.split(/ and\/or | or /).some((alt) => {
    let t = alt.trim().replace(/^creatures? /, '').replace(/ creatures?$/, '');
    if (t === 'with greater power') return power(b) > power(a);
    const kw = /^(?:creatures )?with (flying|reach|defender|horsemanship|haste)$/.exec(alt.trim()) ?? /^with (flying|reach|defender|horsemanship|haste)$/.exec(t) ?? /^(reach|defender|horsemanship)$/.exec(t);
    if (kw) return hasKw(b.obj, kw[1] as Keyword);
    if (t === 'tokens' || t === 'token') return !!(b.obj.token || b.obj.isToken);
    t = t.replace(/s$/, '');
    if (t === '' || t === 'creature') return true;
    return castSpec16(b.obj, t);
  });
}

// ————— Ondata 19: costi addizionali delle magie ("As an additional cost to cast ~, sacrifice a creature") —————
function addCost19(state: GameState, player: PlayerId, obj: CardObject, chosen20 = false) {
  const ac = F15(obj)?.addCost19;
  if (!ac) return;
  const mc = JSON.parse(String(ac)) as MayCost17;
  const p = state.players[player];
  if (mc.orPay20 && !chosen20) {
    const can = mayOk17(state, player, obj, mc);
    const plan = planPayment(state, player, parseCost(mc.orPay20));
    if (!can) {
      if (plan) pay(state, player, plan);
      log(state, `${p.name} paga ${mc.orPay20} come costo aggiuntivo.`, player);
      return;
    }
    if (p.isHuman && plan) {
      askOpt10(state, player, obj, { why: 'orPay20', options: ['Paga il costo aggiuntivo in altro modo', `Paga ${mc.orPay20}`], min: 1, max: 1, ai: [0] }, 'come paghi il costo aggiuntivo?');
      return;
    }
  }
  if (!p.isHuman) {
    payMay17(state, player, obj, mc);
    return;
  }
  const steps = mc.cost17 ? costSteps17(state, player, costHost17(state, player, obj), { ...NOAB17, cost17: mc.cost17 }) : [];
  if (!steps.length) {
    payMay17(state, player, obj, mc);
    return;
  }
  const st = steps[0];
  const ids = st.perms ?? st.cards!.map((o) => o.id);
  const names = st.perms ? st.perms.map((id) => nm(state, findPerm(state, id)!.obj)) : st.cards!.map((o) => o.card.name);
  const n = Math.min(st.n, ids.length);
  askOpt10(state, player, obj, { why: 'addCost19', options: names, min: n, max: n, ai: names.slice(0, n).map((_x, i) => i), ids }, `${st.title}${mc.life ? ` (e paghi ${mc.life} punti vita)` : ''}`);
}

function resolveOpt19(state: GameState, player: PlayerId, c: Choice & { kind: 'opt' }, picks: number[], ids: number[], src?: CardObject): boolean {
  if (c.why === 'chCopy24') {
    const x = findPerm(state, ids[picks[0] ?? -1]);
    if (x) { tokenCopy(state, player, x.obj); log(state, `${state.players[player].name} crea una copia di ${nm(state, x.obj)}.`, player); }
    return true;
  }
  if (c.why === 'topIf21' && src) {
    const o = state.players[player].library[0];
    const opts = String(bag(src).top21 ?? '').split(',');
    if (o && o.id === ids[0]) top21Do(state, player, o, opts[picks[0] ?? 1] ?? 'none');
    return true;
  }
  if (c.why === 'gyCast21') {
    const o = state.players.flatMap((q) => q.graveyard).find((x) => x.id === ids[picks[0] ?? -1]);
    if (!o) return true;
    const p = state.players[o.owner];
    p.graveyard.splice(p.graveyard.indexOf(o), 1);
    bag(o).exSelf20 = state.turn;
    if (!castFreeAsAbility(state, player, o, src?.card.name ?? 'Cimitero')) p.graveyard.push(o);
    return true;
  }
  if (c.why === 'oppExHand21') {
    const p = state.players[player];
    const o = p.hand.find((x) => x.id === ids[picks[0] ?? -1]);
    if (o) {
      p.hand.splice(p.hand.indexOf(o), 1);
      p.exile.push(o);
      log(state, `${p.name} esilia ${o.card.name} dalla mano.`, player);
    }
    return true;
  }
  if (c.why === 'reanOpp21') {
    const q = state.players.find((y) => y.graveyard.some((o) => o.id === ids[picks[0] ?? -1]));
    const o = q?.graveyard.find((y) => y.id === ids[picks[0] ?? -1]);
    if (q && o) {
      q.graveyard.splice(q.graveyard.indexOf(o), 1);
      enterBattlefield(state, o, player);
      log(state, `${state.players[player].name} mette sul campo ${o.card.name} dal cimitero di ${q.name}.`, player);
    }
    return true;
  }
  if (c.why === 'reorder21' && src) {
    const q = state.players[Number(src.x11?.ro21 ?? player)];
    const sel = picks.map((i) => ids[i]);
    const n = ids.length;
    const top = q.library.slice(0, n);
    if (top.every((o) => ids.includes(o.id))) {
      const ord = [...sel.map((id) => top.find((o) => o.id === id)!).filter(Boolean), ...top.filter((o) => !sel.includes(o.id))];
      q.library.splice(0, n, ...ord);
      if (sel.length) log(state, `${state.players[player].name} riordina le prime ${n} carte del grimorio di ${q.name}.`, player);
    }
    return true;
  }
  if (c.why === 'handEx21' && src) {
    const v = state.players[Number(src.x11?.hx21 ?? -1)];
    const o = v?.hand.find((x) => x.id === ids[picks[0] ?? -1]);
    if (v && o) {
      v.hand.splice(v.hand.indexOf(o), 1);
      if (src.x11?.hxm21) {
        v.library.push(o);
        shuffle16(state, v.library);
        log(state, `${v.name} rimescola ${o.card.name} nel grimorio.`, player);
      } else {
        v.exile.push(o);
        log(state, `${state.players[player].name} esilia ${o.card.name} dalla mano di ${v.name}.`, player);
      }
    }
    return true;
  }
  if (c.why === 'kwCh21' && src) {
    const x = findPerm(state, src.id);
    const ks = c.options.map((o) => o.replace(/^segnalino /, ''));
    if (x) {
      for (const i of picks) {
        const k = ks[i];
        if (!k) continue;
        (x.named ??= {})[k] = (x.named[k] ?? 0) + 1;
        x.permKw = [...(x.permKw ?? []), k as Keyword];
        log(state, `${nm(state, x.obj)} riceve un segnalino ${k}.`, player);
      }
      refreshAttachments(state);
    }
    return true;
  }
  if (c.why === 'gyToHand21') {
    const q = state.players[player];
    const o = q.graveyard.find((x) => x.id === ids[picks[0] ?? -1]);
    if (o) {
      q.graveyard.splice(q.graveyard.indexOf(o), 1);
      q.hand.push(o);
      log(state, `${q.name} riprende in mano ${o.card.name} dal cimitero.`, player);
    }
    return true;
  }
  if (c.why === 'exGy21') {
    for (const id of picks.map((i) => ids[i])) {
      for (const q of state.players) {
        const o = q.graveyard.find((x) => x.id === id);
        if (o) {
          q.graveyard.splice(q.graveyard.indexOf(o), 1);
          q.exile.push(o);
          log(state, `${o.card.name} viene esiliata dal cimitero di ${q.name}.`, player);
        }
      }
    }
    return true;
  }
  if (c.why === 'tExGy21') {
    const q = state.players[player];
    for (const id of picks.map((i) => ids[i])) {
      const o = q.graveyard.find((x) => x.id === id);
      if (o) {
        q.graveyard.splice(q.graveyard.indexOf(o), 1);
        q.exile.push(o);
        log(state, `${q.name} esilia ${o.card.name} dal cimitero.`, player);
      }
    }
    return true;
  }
  if (c.why === 'gyBfN23') {
    const q = state.players[player];
    for (const id of picks.map((i) => ids[i])) { const o = q.graveyard.find((x) => x.id === id); if (o) { q.graveyard.splice(q.graveyard.indexOf(o), 1); enterBattlefield(state, o, player); } }
    return true;
  }
  if (c.why === 'gyToHandN21') {
    const q = state.players[player];
    for (const id of picks.map((i) => ids[i])) {
      const o = q.graveyard.find((x) => x.id === id);
      if (o) {
        q.graveyard.splice(q.graveyard.indexOf(o), 1);
        q.hand.push(o);
        log(state, `${q.name} riprende in mano ${o.card.name}.`, player);
      }
    }
    return true;
  }
  if (c.why === 'oppTop21') {
    const q = state.players[player];
    const o = q.hand.find((x) => x.id === ids[picks[0] ?? -1]);
    if (o) {
      q.hand.splice(q.hand.indexOf(o), 1);
      q.library.unshift(o);
      log(state, `${q.name} mette una carta dalla mano in cima al grimorio.`, player);
    }
    return true;
  }
  if (c.why === 'pmCh21' && src) {
    const x = findPerm(state, src.id);
    const [p0, t0] = (c.options[picks[0] ?? 0] ?? '+0/+0').split('/').map(Number);
    if (x) {
      addTemp(x, p0, t0);
      refreshAttachments(state);
      log(state, `${nm(state, x.obj)} prende ${c.options[picks[0] ?? 0]} fino a fine turno.`, player);
    }
    return true;
  }
  if (c.why === 'recover21' && src) {
    recover21(state, player, src, picks[0] === 1 && mayOk17(state, player, src, { mana: c.options[1].replace(/^Paga (\S+) .*/, '$1') }));
    return true;
  }
  if (c.why === 'craft21' && src) {
    craftDo21(state, player, src, picks.map((i) => ids[i]));
    return true;
  }
  if (c.why === 'ward21') {
    const it = state.stack.find((x) => x.id === ids[0]);
    if (it) ward21Do(state, it, picks[0] === 1, Number(c.n ?? 0));
    return true;
  }
  if (c.why === 'attachBack21' && src) {
    if (picks[0] === 1) attachBack21(state, player, src, ids[0]);
    return true;
  }
  if (c.why === 'flip21' && src) {
    const x = findPerm(state, src.id);
    if (x && picks[0] === 1) flip21(state, x);
    return true;
  }
  if (c.why === 'siege23' && src) {
    const n = c.options[picks[0] ?? 0];
    if (n) { bag(src).siege23 = n; log(state, `${state.players[player].name} sceglie ${n} per ${src.card.name}.`, player); }
    return true;
  }
  if (c.why === 'name21' && src) {
    const n = c.options[picks[0] ?? 0];
    if (n) {
      bag(src).name21 = n;
      log(state, `${state.players[player].name} sceglie il nome ${n} per ${src.card.name}.`, player);
    }
    return true;
  }
  if (c.why === 'gyTop21') {
    const q = state.players[player];
    const os = picks.map((i) => q.graveyard.find((o) => o.id === ids[i])).filter((o): o is CardObject => !!o);
    for (const o of [...os].reverse()) {
      q.graveyard.splice(q.graveyard.indexOf(o), 1);
      q.library.unshift(o);
    }
    if (os.length) log(state, `${q.name} mette ${os.length} carte dal cimitero in cima al grimorio.`, player);
    return true;
  }
  if (c.why === 'blight21' && src) {
    const x = picks.length ? findPerm(state, ids[picks[0]]) : undefined;
    if (x) blight21(state, player, x, Number(src.x11?.bl21 ?? 1));
    return true;
  }
  if (c.why === 'unless21' && src) {
    unlessDo21(state, ids[0] ?? player, player, src, String(src.x11?.unl21 ?? ''), picks[0] === 1, Number(c.n ?? 0));
    return true;
  }
  if (c.why === 'kickMulti21' && src) {
    const d = src.x11?.km21 as { v: string; x: number } | undefined;
    if (!d) return true;
    for (const id of picks.map((i) => ids[i])) {
      if (id < 0) {
        if (d.v === 'dmg') dealDamage(state, src, { kind: 'player', id: -id - 1 }, d.x);
        continue;
      }
      const y = findPerm(state, id);
      if (!y) continue;
      if (d.v === 'dmg') dealDamage(state, src, { kind: 'perm', id }, d.x);
      else addPlusCounters(state, y, d.x);
    }
    refreshAttachments(state);
    return true;
  }
  if (c.why === 'mayPayX21' && src) {
    const x = picks[0] ?? 0;
    const plan = x > 0 ? planPayment(state, player, { generic: x, pips: [] }) : undefined;
    for (let i = state.stack.length - 1; i >= 0; i--) {
      const it = state.stack[i];
      if (it.source === src && it.kind === 'ability' && it.text.endsWith("il resto dell'effetto")) {
        if (plan) it.effects = withX(it.effects, x);
        else state.stack.splice(i, 1);
        break;
      }
    }
    if (plan) {
      pay(state, player, plan);
      log(state, `${state.players[player].name} paga {${x}}.`, player);
    } else log(state, `${state.players[player].name} non paga.`, player);
    return true;
  }
  if (c.why === 'ripple21' && src) {
    if (picks[0] !== 1) return true;
    const p = state.players[player];
    const top = p.library.splice(0, Number(src.x11?.rip21 ?? 4));
    log(state, `Increspatura: ${p.name} rivela ${top.map((o) => o.card.name).join(', ') || 'niente'}.`, player);
    const same = top.filter((o) => o.card.name === src.card.name);
    p.library.push(...top.filter((o) => !same.includes(o)));
    for (const o of same) if (!castFreeAsAbility(state, player, o, 'Increspatura')) p.library.push(o);
    return true;
  }
  if (c.why === 'stackTop22') {
    const q = state.players[player];
    const chosen = picks.map((i) => q.library.find((x) => x.id === ids[i])).filter((o): o is CardObject => !!o);
    for (const o of chosen) q.library.splice(q.library.indexOf(o), 1);
    shuffle16(state, q.library);
    q.library.unshift(...chosen);
    log(state, `${q.name} rivela ${chosen.length} carte e le mette in cima al grimorio.`, player);
    return true;
  }
  if (c.why === 'grDisc22' && src) {
    const q = state.players[player];
    for (const i of picks) { const o = q.hand.find((x) => x.id === ids[i]); if (o) discardObj(state, player, o); }
    if (q.graveyard.includes(src)) {
      q.graveyard.splice(q.graveyard.indexOf(src), 1);
      enterBattlefield(state, src, player).tapped = true;
      log(state, `${q.name} rimette ${src.card.name} sul campo dal cimitero.`, player);
    }
    return true;
  }
  if (c.why === 'handDrop22') {
    const q = state.players[player];
    for (const i of picks) {
      const o = q.hand.find((x) => x.id === ids[i]);
      if (!o) continue;
      q.hand.splice(q.hand.indexOf(o), 1);
      enterBattlefield(state, o, player);
      log(state, `${q.name} mette in campo ${o.card.name} dalla mano.`, player);
    }
    return true;
  }
  if (c.why === 'selfTuck22' && src) {
    if ((picks[0] ?? 1) !== 0) return true;
    const q = state.players[src.owner];
    const z = [q.graveyard, q.exile, q.hand].find((zz) => zz.includes(src));
    if (!z) return true;
    z.splice(z.indexOf(src), 1);
    if (c.n) q.library.unshift(src); else q.library.push(src);
    log(state, `${src.card.name} va ${c.n ? 'in cima' : 'in fondo'} al grimorio di ${q.name}.`, player);
    return true;
  }
  if (c.why === 'champ22' && src) {
    const me = findPerm(state, src.id);
    const x = picks.length ? findPerm(state, ids[picks[0]]) : undefined;
    if (!me) return true;
    if (!x) { log(state, `${src.card.name} viene sacrificato.`, player); sacrifice(state, me); return true; }
    removePermanent(state, x, 'exile');
    if (state.players[x.obj.owner].exile.includes(x.obj)) (me.holding ??= []).push(x.obj.id);
    log(state, `${nm(state, x.obj)} viene esiliato come campione di ${src.card.name}.`, player);
    return true;
  }
  if (c.why === 'stoMix22' && src) {
    const sp = findPerm(state, ids[0]);
    const k = c.n ? 'charge' : 'storage';
    const want = picks[0] ?? 0;
    const n = sp ? Math.min(want, sp.named?.[k] ?? 0) : 0;
    if (sp) (sp.named ??= {})[k] = (sp.named[k] ?? 0) - n;
    const cols = String(bag(src).sto22 ?? 'C');
    const tot = n + (c.n ? 1 : 0);
    const p = state.players[player];
    if (cols.length === 1 || tot === 0) {
      for (let i = 0; i < tot; i++) p.manaPool.push(cols[0] as ManaSymbol);
      log(state, `${p.name} toglie ${n} segnalini e aggiunge ${tot} mana.`, player);
      return true;
    }
    const pips = (col: string) => p.hand.reduce((t, o) => t + (o.card.manaCost.split(col).length - 1), 0);
    const a = pips(cols[0]) >= pips(cols[1]) ? tot : 0;
    askOpt10(state, player, src, { why: 'stoCol22', options: [...Array(tot + 1).keys()].map((i) => `${i} {${cols[0]}} e ${tot - i} {${cols[1]}}`), min: 1, max: 1, ai: [a], n: tot, ids: [] }, `come dividi ${tot} mana?`);
    return true;
  }
  if (c.why === 'stoCol22' && src) {
    const cols = String(bag(src).sto22 ?? 'WU');
    const a = picks[0] ?? 0;
    const p = state.players[player];
    for (let i = 0; i < (c.n ?? 0); i++) p.manaPool.push((i < a ? cols[0] : cols[1]) as ManaSymbol);
    log(state, `${p.name} aggiunge ${a} {${cols[0]}} e ${(c.n ?? 0) - a} {${cols[1]}}.`, player);
    return true;
  }
  if (c.why === 'discUnl22' && src) {
    const p = state.players[player];
    const sp = String((c as any).s ?? '');
    if (picks[0] === 1) { resolveEffects(state, player, src, [{ kind: 'discard', n: ids[0] ?? 2 }], []); return true; }
    const match = p.hand.filter((o) => castSpec16(o, sp));
    if (match.length === 1) { log(state, `${p.name} scarta ${match[0].card.name}.`, player); discardObj(state, player, match[0]); }
    else if (match.length) askChoice(state, player, src, { kind: 'card', ids: match.map((o) => o.id), zone: 'hand', from: player, dest: 'discard' }, `${src.card.name}: scegli la carta da scartare.`);
    return true;
  }
  if (c.why === 'eachT22' && src) {
    const dmg = ids[0] ?? 1;
    for (const i of picks) { const id = ids[i + 1]; if (id === undefined) continue; dealDamage(state, src, id < 0 ? { kind: 'player', id: -id - 1 } : { kind: 'perm', id }, dmg); }
    return true;
  }
  if (c.why === 'mayOr22' && src) {
    const cs = (src.x11?.mayOr22 ?? []) as unknown as MayCost17[];
    const k = picks[0] ?? 0;
    if (k > 0 && cs[k - 1]) { mayPay17(state, player, src, cs[k - 1]); return true; }
    for (let i = state.stack.length - 1; i >= 0; i--) {
      const it = state.stack[i];
      if (it.source === src && it.kind === 'ability' && it.text.endsWith("il resto dell'effetto")) { state.stack.splice(i, 1); break; }
    }
    log(state, `${state.players[player].name} non paga.`, player);
    return true;
  }
  if (c.why === 'tempt23' && src) {
    const t = src.x11?.tempt23 as unknown as { b: Effect[]; c: Effect[]; by: PlayerId } | undefined;
    if (t && picks[0] === 1) { resolveEffects(state, player, src, t.b, []); resolveEffects(state, t.by, src, t.c, []); }
    return true;
  }
  if (c.why === 'eachMay22' && src) {
    if (picks[0] === 1) resolveEffects(state, player, src, (src.x11?.eachMay22 ?? []) as unknown as Effect[], []);
    return true;
  }
  if (c.why === 'kwCh22') {
    const x = findPerm(state, ids[0]);
    const k = c.options[picks[0] ?? 0] as Keyword;
    if (x && k) { addTemp(x, 0, 0, [k]); refreshAttachments(state); log(state, `${nm(state, x.obj)} ottiene ${k} fino a fine turno.`, player); }
    return true;
  }
  if (c.why === 'nobleH23' && src) {
    const x = findPerm(state, ids[picks[0] ?? -1] ?? -1);
    const by = src.x11?.nobleBy23 as PlayerId | undefined;
    if (x && picks.length) {
      addPlusCounters(state, x, 2);
      log(state, `${state.players[player].name} mette due segnalini +1/+1 su ${nm(state, x.obj)}.`, player);
      if (by !== undefined && by !== player) { const pf = (st11(state).pf23 ??= {}) as Record<number, PlayerId[]>; (pf[by] ??= []).push(player); log(state, `${state.players[by].name} ha protezione da ${state.players[player].name} fino al suo prossimo turno.`, by); }
    }
    return true;
  }
  if (c.why === 'eachOpp23' && src) {
    const seen = new Set<PlayerId>();
    const xs: Permanent[] = [];
    for (const i of picks) { const x = findPerm(state, ids[i] ?? -1); if (x && !seen.has(x.controller)) { seen.add(x.controller); xs.push(x); } }
    eachOpp23(state, player, src, xs);
    return true;
  }
  if (c.why === 'gyRet23' && src) {
    const q = state.players[player];
    const d = String(bag(src).gr23 ?? 'hand');
    for (const i of picks) {
      const o = q.graveyard.find((x) => x.id === ids[i]);
      if (!o) continue;
      q.graveyard.splice(q.graveyard.indexOf(o), 1);
      if (d === 'hand') { q.hand.push(o); log(state, `${q.name} riprende in mano ${o.card.name} dal cimitero.`, player); }
      else { const x = enterBattlefield(state, o, player); if (d === 'bfT') x.tapped = true; log(state, `${q.name} rimette ${o.card.name} sul campo dal cimitero.`, player); }
    }
    return true;
  }
  if (c.why === 'handBot23' && src) {
    const q = state.players[player];
    const top = bag(src).hb23 === 'top';
    for (const i of picks) { const o = q.hand.find((x) => x.id === ids[i]); if (!o) continue; q.hand.splice(q.hand.indexOf(o), 1); if (top) q.library.unshift(o); else q.library.push(o); }
    if (picks.length) log(state, `${q.name} mette ${picks.length} carte dalla mano ${top ? 'in cima' : 'in fondo'} al grimorio.`, player);
    return true;
  }
  if (c.why === 'rdA23' && src) {
    const d = JSON.parse(String(bag(src).rd23 ?? '{}')) as { q: number; c: number };
    revDisc23b(state, d.c, src, picks.map((i) => ids[i]));
    return true;
  }
  if (c.why === 'rdB23' && src) {
    const d = JSON.parse(String(bag(src).rd23 ?? '{}')) as { q: number; c: number };
    const q = state.players[d.q];
    const o = q?.hand.find((x) => x.id === ids[picks[0] ?? -1]);
    if (o) { log(state, `${q.name} scarta ${o.card.name}.`, d.q); discardObj(state, d.q, o); }
    return true;
  }
  if (c.why === 'demo23' && src) {
    const opp = ids[picks[0] ?? 0];
    const it = state.stack.find((x) => x.kind === 'spell' && x.source.id === src.id);
    if (opp === undefined || opp < 0 || !it) return true;
    copyStackItem(state, player, it);
    copyStackItem(state, opp as PlayerId, it);
    return true;
  }
  if (c.why === 'chCol23') {
    CHCOL23 = (['W', 'U', 'B', 'R', 'G'] as Color[])[picks[0] ?? 0];
    log(state, `${state.players[player].name} sceglie il colore ${CHCOL23}.`, player);
    return true;
  }
  if (c.why === 'exGy23' && src) {
    const q = state.players[player];
    for (const i of picks) { const o = q.graveyard.find((x) => x.id === ids[i]); if (o) { q.graveyard.splice(q.graveyard.indexOf(o), 1); q.exile.push(o); log(state, `${q.name} esilia ${o.card.name} dal cimitero.`, player); } }
    return true;
  }
  if (c.why === 'handEx23' && src) {
    const q = state.players[player];
    for (const i of picks) { const o = q.hand.find((x) => x.id === ids[i]); if (o) { q.hand.splice(q.hand.indexOf(o), 1); q.exile.push(o); log(state, `${q.name} esilia ${o.card.name} dalla mano.`, player); } }
    return true;
  }
  if (c.why === 'pun22' && src) {
    const alts = String(bag(src).pun22 ?? '').includes('‖') ? (JSON.parse(String(bag(src).pun23alts ?? '[]')) as string[]) : [];
    if (alts.length) { pun22Pay(state, ids[0] ?? player, player, src, (picks[0] ?? 0) >= 1, alts[(picks[0] ?? 1) - 1]); return true; }
    pun22Pay(state, ids[0] ?? player, player, src, picks[0] === 1);
    return true;
  }
  if (c.why === 'un22') {
    const it = state.stack.find((x) => x.id === ids[0]);
    if (!it) return true;
    const plan = picks[0] === 1 ? planPayment(state, player, { generic: Number(c.n ?? 0), pips: [] }) : undefined;
    if (plan) { pay(state, player, plan); log(state, `${state.players[player].name} paga {${c.n}}: ${nm(state, it.source)} non viene neutralizzata.`, player); }
    else counterItem(state, it);
    return true;
  }
  if (c.why === 'twoDiff22') {
    const cols = ['W', 'U', 'B', 'R', 'G'] as Color[];
    const pairs: [Color, Color][] = [];
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) pairs.push([cols[i], cols[j]]);
    const pr = pairs[picks[0] ?? 0];
    state.players[player].manaPool.push(pr[0], pr[1]);
    log(state, `${state.players[player].name} aggiunge {${pr[0]}}{${pr[1]}}.`, player);
    return true;
  }
  if (c.why === 'clash21' && src) {
    clash21(state, player, src, ids[picks[0] ?? 0] as PlayerId);
    return true;
  }
  if (c.why === 'clashBot21') {
    const lib = state.players[player].library;
    const i = lib.findIndex((o) => o.id === ids[0]);
    if (i >= 0 && picks[0] === 1) lib.push(...lib.splice(i, 1));
    return true;
  }
  if (c.why === 'shufT21' && src) {
    const q = state.players[Number(src.x11?.shT21 ?? player)];
    for (const id of picks.map((i) => ids[i])) {
      const i = q.graveyard.findIndex((o) => o.id === id);
      if (i >= 0) q.library.push(...q.graveyard.splice(i, 1));
    }
    shuffle16(state, q.library);
    log(state, `${q.name} rimescola ${picks.length} carte del cimitero nel grimorio.`, player);
    return true;
  }
  if (c.why === 'fb21') {
    const o = state.players[player].graveyard.find((x) => x.id === ids[picks[0] ?? -1]);
    if (o) {
      (o.x11 ??= {}).fb21 = state.turn;
      log(state, `${o.card.name} ha flashback fino alla fine del turno.`, player);
    }
    return true;
  }
  if (c.why === 'revU21') {
    const q = state.players[ids[1] ?? player];
    const o = q?.exile.find((x) => x.id === ids[0]);
    if (!o || !q) return true;
    q.exile.splice(q.exile.indexOf(o), 1);
    if (picks[0] === 0 && castFreeAsAbility(state, player, o, src?.card.name ?? 'Rivelare')) return true;
    if (c.n === 1) state.players[o.owner].graveyard.push(o);
    else if (c.n === 2) q.exile.push(o);
    else q.library.push(o);
    return true;
  }
  if (c.why === 'lt21') {
    const x = state.battlefield.find((y) => y.obj.id === ids[0]);
    const opt = c.options[picks[0] ?? -1];
    if (x && opt) {
      (x.obj.x11 ??= {}).lt21 = JSON.stringify({ t: opt, turn: ids[1] === 1 ? state.turn : -1 });
      log(state, `${nm(state, x.obj)} diventa ${opt}${ids[1] === 1 ? ' fino alla fine del turno' : ''}.`, player);
    }
    return true;
  }
  if ((c.why === 'col20' || c.why === 'sub20') && src) {
    const x = state.battlefield.find((y) => y.obj.id === ids[0]);
    const opt = c.options[picks[0] ?? -1];
    if (!x || !opt) return true;
    const b = (x.obj.x11 ??= {});
    if (c.why === 'col20') b.col20 = ({ Bianco: 'W', Blu: 'U', Nero: 'B', Rosso: 'R', Verde: 'G' } as Record<string, string>)[opt] ?? '';
    else b.sub20 = opt;
    log(state, `${nm(state, x.obj)} diventa ${c.why === 'col20' ? opt.toLowerCase() : `un ${opt}`} fino alla fine del turno.`, player);
    return true;
  }
  if (c.why === 'top20' && src) {
    const p = state.players[player];
    const o = p.library[0];
    const opt = c.options[picks[0] ?? -1];
    if (!o || o.id !== ids[0] || !opt) return true;
    if (opt === 'Prendila in mano') {
      p.library.shift();
      p.hand.push(o);
      log(state, `${p.name} prende ${o.card.name} in mano.`, player);
    } else if (opt === 'Mettila sul campo') {
      p.library.shift();
      const x = enterBattlefield(state, o, player);
      if (c.n === 1) x.tapped = true;
      log(state, `${p.name} mette ${o.card.name} sul campo.`, player);
    } else if (opt === 'Mettila nel cimitero') {
      p.library.shift();
      p.graveyard.push(o);
    } else if (opt === 'Mettila in fondo al grimorio') {
      p.library.shift();
      p.library.push(o);
    }
    return true;
  }
  if (c.why === 'sacUnl20' && src) {
    const d = src.x11?.sacUnl20 as unknown as { k: string } | undefined;
    const me = findPerm(state, src.id);
    const id = ids[picks[0] ?? -1];
    const p = state.players[player];
    if (!d || id === undefined || id === -1) {
      if (me) sacrifice(state, me);
      return true;
    }
    if (d.k === 'rnd') {
      const r = rng(state);
      const o = p.hand[Math.floor(r.next() * p.hand.length)];
      saveRng(state, r);
      if (o) discardObj(state, player, o);
    } else if (d.k === 'disc2') {
      pickCards11(state, player, src, 'disc2x20', [...p.hand], 'quali due carte scarti?', 2, 2);
    } else if (d.k === 'disc') {
      const o = p.hand.find((x) => x.id === id);
      if (o) discardObj(state, player, o);
    } else if (d.k === 'exg') {
      const i = p.graveyard.findIndex((x) => x.id === id);
      if (i >= 0) p.exile.push(...p.graveyard.splice(i, 1));
    } else {
      const x = findPerm(state, id);
      if (x) d.k === 'sac' ? sacrifice(state, x) : removePermanent(state, x, 'hand');
    }
    return true;
  }
  if (c.why === 'srchLG20') {
    const p = state.players[player];
    const id = ids[picks[0] ?? -1];
    const o = [...p.library, ...p.graveyard].find((x) => x.id === id);
    const fromLib = !!o && p.library.includes(o);
    if (o) {
      fromZones(state, o);
      p.hand.push(o);
      log(state, `${p.name} rivela ${o.card.name} e lo prende in mano.`, player);
    }
    if (fromLib) shuffle16(state, p.library);
    return true;
  }
  if (c.why === 'disc2x20') {
    const p = state.players[player];
    for (const id of picks.map((i) => ids[i])) {
      const o = p.hand.find((x) => x.id === id);
      if (o) discardObj(state, player, o);
    }
    return true;
  }
  if (c.why === 'retOther20') {
    const x = findPerm(state, ids[picks[0] ?? 0] ?? -1);
    if (x) {
      removePermanent(state, x, 'hand');
      log(state, `${x.obj.card.name} torna in mano.`, player);
    }
    return true;
  }
  if (c.why === 'cop20') {
    const id = ids[picks[0] ?? 0];
    if (id !== undefined) (st11(state).prev19 ??= []).push({ who: (c.n ?? 0) & 1 ? 'you' : 'any', by: `#${id}`, kind: 'all', once20: true, turn: state.turn, ctl: player, self: src?.id ?? -1, ...((c.n ?? 0) >= 2 ? { gl23: true } : {}) });
    return true;
  }
  if (c.why === 'tapAtk19') {
    const sep = ids.indexOf(-1);
    const who = ids[picks[0] ?? 0];
    for (const id of ids.slice(sep + 1)) if (findPerm(state, id) && !state.attacks.some((a) => a.attacker === id)) state.attacks.push({ attacker: id, defender: who as PlayerId });
    return true;
  }
  if (c.why === 'orPay20' && src) {
    const ac = F15(src)?.addCost19;
    if (!ac) return true;
    const mc = JSON.parse(String(ac)) as MayCost17;
    if (picks[0] === 1) {
      const plan = planPayment(state, player, parseCost(mc.orPay20!));
      if (plan) pay(state, player, plan);
      log(state, `${state.players[player].name} paga ${mc.orPay20} come costo aggiuntivo.`, player);
    } else addCost19(state, player, src, true);
    return true;
  }
  if (c.why === 'addCost19' && src) {
    const ac = F15(src)?.addCost19;
    if (ac) payMay17(state, player, src, JSON.parse(String(ac)) as MayCost17, [picks.map((i) => ids[i])]);
    return true;
  }
  return false;
}

// ————— Ondata 19: effetti generali —————
/** Quanti effetti saltare dopo un "If <condizione>, …" falso. */
let SKIP19 = 0;
/** Ondata 23: numeri che dipendono da ciò che è appena successo nella stessa risoluzione ("this way"): calcolati al momento. */
// Ondata 28: anche i conteggi del registro ("k28|") si fanno quando tocca a quell'effetto, dopo quelli che lo precedono.
const LAZY23 = /way23\||destr23|sac21\||revMv23|k2[89]\|/;
let ENT23: { k: string; n: number; src: number } | undefined;
/** Ondata 26: entra sul campo con N segnalini +1/+1 (come "enters with", sostituzioni comprese). */
export function enterWithCounters25(state: GameState, obj: CardObject, controller: PlayerId, n: number): Permanent {
  const prev = ENT23;
  ENT23 = { k: '+1/+1', n, src: -1 };
  try {
    return enterBattlefield(state, obj, controller);
  } finally {
    ENT23 = prev;
  }
}
/** Ondata 23: "this way": le carte già nei cimiteri / in esilio all'inizio della risoluzione e i permanenti sacrificati finora. */
let WAY23: { gy: Set<number>; ex: Set<number>; sac: number } | undefined;
const SACL23: CardObject[] = [];
/** Ondata 22: il numero che sostituisce quello del prossimo effetto ("… 4 damage instead"); -2 = il doppio. */
let INSTN22: number | undefined;
function resolveC19(state: GameState, player: PlayerId, source: CardObject, e: Effect & { kind: 'c9' }, target: TargetRef | undefined, item: StackItem | undefined): boolean {
  void target;
  void item;
  const d = e.s && /^[{[]/.test(e.s) ? (JSON.parse(e.s) as Record<string, any>) : {};
  switch (e.id) {
    case 'prev19': {
      const pv = JSON.parse(String(e.s)) as Prev19;
      const sj = pv.subj20 ? subj17(state, source, item, true) : undefined;
      if (pv.subj20 && !sj) return true;
      const sh = { ...pv, turn: state.turn, ctl: player, self: source.id, tgt: sj ? sj.obj.id : target?.kind === 'perm' ? target.id : undefined };
      if (pv.who === 'target' && !target && !sj) return true;
      (st11(state).prev19 ??= []).push(sh);
      log(state, `${nm(state, source)}: il danno verrà prevenuto.`, player);
      return true;
    }
    case 'itsCtl19': {
      const l = LAST16;
      const who = l?.kind === 'perm' ? (findPerm(state, l.id)?.controller ?? CTL16.get(`perm:${l.id}`)) : l?.kind === 'player' ? l.id : undefined;
      if (who === undefined || state.players[who].lost) return true;
      resolveEffects(state, player, source, e.inner ?? [], [{ kind: 'player', id: who }], item);
      return true;
    }
    case 'thatC23': {
      const t0 = (item ?? ITEM21)?.targets?.find((t) => t.kind === 'perm');
      const x = subj17(state, source, item, false) ?? (t0?.kind === 'perm' ? findPerm(state, t0.id) : undefined);
      // Ondata 27: diventare una copia della creatura appena esiliata (Identity Thief): la carta si legge dall'esilio.
const cp27 = !x && EXW22.length ? e.inner?.find((q) => q.kind === 'c9' && q.id === 'becomeCopy27') : undefined;
      if (cp27) return effectDef('becomeCopy27')!.resolve({ state, player, source, e: cp27 as never, target: { kind: 'perm', id: EXW22[EXW22.length - 1] }, item });
      if (!x) return deadCopy29(state, player, source, item, e.inner ?? []);
      resolveEffects(state, player, source, e.inner ?? [], [{ kind: 'perm', id: x.obj.id }], item);
      return true;
    }
    case 'thatP19': {
      // Ondata 29: senza un giocatore nell'evento o tra i bersagli, "that player" è chi controllava l'ultimo bersaglio.
      const who = item?.subjectPlayer ?? THP20 ?? (LAST16 && LAST16.kind !== 'player' ? CTL16.get(`${LAST16.kind}:${LAST16.id}`) : undefined);
      if (who === undefined || state.players[who].lost) return true;
      resolveEffects(state, player, source, e.inner ?? [], [{ kind: 'player', id: who }], item);
      return true;
    }
    case 'each19': {
      const xs = state.battlefield.filter((x) => group19(state, x, d as Record<string, string>, player, source));
      const prev = SRC17;
      for (const x of xs) if (findPerm(state, x.obj.id)) resolveEffects(state, player, x.obj, e.inner ?? [], []);
      SRC17 = prev;
      refreshAttachments(state);
      return true;
    }
    case 'eachP19': {
      const ps = e.s === 'all' ? alivePlayers(state).map((x) => x.id) : opponents(state, player).map((x) => x.id);
      const order = [...ps.filter((x) => x >= state.active), ...ps.filter((x) => x < state.active)];
      for (const who of order) if (!state.players[who].lost) resolveEffects(state, player, source, e.inner ?? [], [{ kind: 'player', id: who }], item);
      return true;
    }
    case 'tok19': {
      const mark = state.nextId;
      resolveEffects(state, player, source, e.inner ?? [], []);
      const xs = state.battlefield.filter((x) => x.obj.id >= mark && x.controller === player && (x.obj.token || x.obj.isToken));
      for (const x of xs) {
        if (d.pre) bag(x.obj).tl = x.obj.token ? `Token ${d.pre} Creature — ${x.obj.card.name.replace(/ \(pedina\)$/, '')}` : typeLine(x.obj).replace(/^Token Creature/, `Token ${d.pre} Creature`);
        if (d.dec) bag(x.obj).decayed19 = true;
        if (typeof d.nm === 'string') x.obj.card = { ...x.obj.card, name: `${d.nm} (pedina)` };
        if (typeof d.hy === 'string') { const plain = d.hy.replace('-', ''); x.obj.card = { ...x.obj.card, name: x.obj.card.name.replace(plain, d.hy) }; bag(x.obj).tl = (x.obj.x11?.tl ? String(x.obj.x11.tl) : typeLine(x.obj)).replace(plain, d.hy); }
      }
      if (d.atk && xs.length) {
        for (const x of xs) x.tapped = true;
        const inCombat = state.step === 'attack' || state.step === 'block' || state.attacks.length > 0;
        if (!inCombat) return true;
        const opps = opponents(state, player).filter((q) => !q.lost);
        if (!opps.length) return true;
        const mine = state.attacks.find((a) => a.attacker === source.id);
        const ai = mine ? Math.max(0, opps.findIndex((q) => q.id === mine.defender)) : opps.indexOf([...opps].sort((a, b) => a.life - b.life)[0]);
        askOpt10(state, player, source, { why: 'tapAtk19', options: opps.map((q) => q.name), min: 1, max: 1, ai: [ai], ids: [...opps.map((q) => q.id), -1, ...xs.map((x) => x.obj.id)] }, 'quale giocatore attaccano le nuove pedine?');
      }
      return true;
    }
    case 'cop20': {
      const objs: CardObject[] = [...state.battlefield.map((x) => x.obj), ...state.stack.filter((it) => it.kind === 'spell').map((it) => it.source)].filter((o) => !d.sp || castSpec16(o, String(d.sp)));
      if (!objs.length) return true;
      const ai = objs.map((o, i) => [i, (findPerm(state, o.id)?.controller ?? state.stack.find((it) => it.source === o)?.controller) !== player ? (findPerm(state, o.id) ? power(findPerm(state, o.id)!) : 5) : -1] as const).sort((a, b) => b[1] - a[1])[0][0];
      askOpt10(state, player, source, { why: 'cop20', options: objs.map((o) => nm(state, o)), min: 1, max: 1, ai: [ai], ids: objs.map((o) => o.id), n: (d.who === 'you' ? 1 : 0) + (d.gl23 ? 2 : 0) }, 'da quale fonte preveni il prossimo danno?');
      return true;
    }
    case 'subj20': {
      const id = item?.subject;
      // "It" in una magia senza soggetto: il permanente appena entrato, altrimenti il bersaglio della frase prima (Slip Out the Back).
      const x = id !== undefined ? findPerm(state, id) : newest29(state, source) ?? (item === undefined && LAST16?.kind === 'perm' ? findPerm(state, LAST16.id) : undefined);
      if (!x) return true;
      resolveEffects(state, player, source, e.inner ?? [], [{ kind: 'perm', id: x.obj.id }], item);
      return true;
    }
    case 'amt20': {
      resolveEffects(state, player, source, withX(e.inner ?? [], (item ?? ITEM21)?.amount ?? 0), [], item);
      return true;
    }
    case 'exSelf20': {
      const x = findPerm(state, source.id);
      if (x) {
        removePermanent(state, x, 'exile');
        log(state, `${nm(state, source)} viene esiliata.`, player);
      } else if (isType(source, 'Instant') || isType(source, 'Sorcery')) {
        bag(source).exSelf20 = state.turn;
        if (e.n) bag(source).time20 = e.n;
      }
      return true;
    }
    case 'lt21': {
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!x) return true;
      if (e.s === 'choice') {
        askOpt10(state, player, source, { why: 'lt21', options: ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'], min: 1, max: 1, ai: [1], ids: [x.obj.id, e.m ?? 0] }, `che tipo di terra base diventa ${x.obj.card.name}?`);
        return true;
      }
      (x.obj.x11 ??= {}).lt21 = JSON.stringify({ t: e.s, turn: e.m === 1 ? state.turn : -1 });
      log(state, `${nm(state, x.obj)} diventa ${e.s === 'Island' ? 'un\'' : 'un '}${e.s}${e.m === 1 ? ' fino alla fine del turno' : ''}.`, player);
      return true;
    }
    case 'swapLife21':
      if (target?.kind === 'player') {
        const a = state.players[player];
        const b = state.players[target.id];
        [a.life, b.life] = [b.life, a.life];
        log(state, `${a.name} e ${b.name} si scambiano i punti vita.`, player);
      }
      return true;
    case 'unblAll21':
      for (const x of state.battlefield) if ((x.controller === player || e.m === 1) && isCreature(x.obj)) x.tempBonus = { ...(x.tempBonus ?? { power: 0, toughness: 0, keywords: [] }), unblockable: true };
      refreshAttachments(state);
      log(state, `Le creature di ${state.players[player].name} non possono essere bloccate in questo turno.`, player);
      return true;
    case 'discHandAll21':
      for (const q of state.players) {
        if (q.lost || !q.hand.length) continue;
        const n = q.hand.length;
        for (const o of [...q.hand]) discardObj(state, q.id, o);
        log(state, `${q.name} scarta la mano (${n} carte).`, player);
      }
      return true;
    case 'massRean21': {
      const q = state.players[player];
      const cs = q.graveyard.filter((o) => (e.s ? castSpec16(o, String(e.s)) && !isType(o, 'Instant') && !isType(o, 'Sorcery') : isType(o, 'Creature')));
      for (const o of cs) {
        q.graveyard.splice(q.graveyard.indexOf(o), 1);
        const x = enterBattlefield(state, o, player);
        if (e.m) x.tapped = true;
      }
      log(state, `${q.name} rimette sul campo ${cs.length} carte dal cimitero.`, player);
      return true;
    }
    case 'halfLife21': {
      const q = state.players[player];
      const n = e.m === 1 ? Math.ceil(q.life / 2) : Math.floor(q.life / 2);
      loseLife(state, q.id, n);
      log(state, `${q.name} perde ${n} punti vita (metà).`, player);
      return true;
    }
    case 'xturn21':
      if (target?.kind === 'player') {
        (state.extraTurns ??= []).unshift(target.id);
        log(state, `${state.players[target.id].name} giocherà un turno extra.`, player);
      }
      return true;
    case 'topIf21': {
      const d = JSON.parse(e.s ?? '{}') as { spec: string; a: string; b: string; am: boolean; bm: boolean; dont: boolean };
      const p = state.players[player];
      const o = p.library[0];
      if (!o) return true;
      const hit = castSpec16(o, d.spec);
      log(state, `${p.name} rivela ${o.card.name} dalla cima del grimorio.`, player);
      const first = hit ? d.a : d.b;
      const may = hit ? d.am : d.bm;
      const alt = hit && d.am && d.dont ? d.b : 'none';
      if (first === 'none') return true;
      if (!may) {
        top21Do(state, player, o, first);
        return true;
      }
      const lab = (k: string) => ({ bf: 'Mettila sul campo', bfT: 'Mettila sul campo TAPpata', hand: 'Prendila in mano', grave: 'Mettila nel cimitero', bottom: 'Mettila in fondo al grimorio', draw: 'Pesca una carta', none: 'Lasciala in cima' })[k] ?? k;
      const opts = [first, alt === 'none' || alt === first ? 'none' : alt];
      askOpt10(state, player, source, { why: 'topIf21', options: opts.map(lab), min: 1, max: 1, ai: [0], ids: [o.id] }, `${o.card.name}: cosa fai?`);
      bag(source).top21 = opts.join(',') as never;
      return true;
    }
    case 'fb21': {
      const cs = state.players[player].graveyard.filter((o) => castSpec16(o, String(e.s)));
      if (!cs.length) return true;
      if (e.n === 1) {
        for (const o of cs) (o.x11 ??= {}).fb21 = state.turn;
        log(state, `Le carte istantaneo e stregoneria nel cimitero di ${state.players[player].name} hanno flashback fino alla fine del turno.`, player);
        return true;
      }
      pickCards11(state, player, source, 'fb21', bestFirst(cs), 'quale carta del cimitero ottiene flashback fino alla fine del turno?', 1, 1);
      return true;
    }
    case 'exp21': {
      const b = ((st11(state).exp21 ??= {}) as Record<string, number>);
      b[player] = (b[player] ?? 0) + (e.n ?? 1);
      log(state, `${state.players[player].name} ottiene ${e.n ?? 1} segnalino esperienza (totale ${b[player]}).`, player);
      return true;
    }
    case 'die21': {
      const r = rng(state);
      let v = 1 + Math.floor(r.next() * (e.n ?? 20));
      for (let i = rollAdv30(state, player); i > 0; i--) v = Math.max(v, 1 + Math.floor(r.next() * (e.n ?? 20)));
      saveRng(state, r);
      log(state, `${state.players[player].name} tira un d${e.n ?? 20}: ${v}.`, player);
      fireTriggers(state, 'roll22', state.battlefield.filter((x) => x.controller === player));
      v = die31(state, player, v, e.n ?? 20);
      note(state, { e: 'roll', p: player, n: v, f: String(e.n ?? 20) });
      const rows = JSON.parse(e.s ?? '[]') as { lo: number; hi: number; eff: Effect[] }[];
      const row = rows.find((x) => v >= x.lo && v <= x.hi);
      if (row) resolveEffects(state, player, source, row.eff, [], item);
      return true;
    }
    case 'gyCast21': {
      const zs = e.m === 1 ? alivePlayers(state) : e.m === 2 ? (item?.subjectPlayer !== undefined ? [state.players[item.subjectPlayer]] : THP20 !== undefined ? [state.players[THP20]] : []) : [state.players[player]];
      const cs = zs.flatMap((q) => q.graveyard).filter((o) => o !== source && castSpec16(o, String(e.s)));
      if (!cs.length) return true;
      pickCards11(state, player, source, e.n === 1 ? 'gyCast21' : 'fb21', bestFirst(cs), e.n === 1 ? 'quale carta del cimitero lanci gratis (poi va in esilio)?' : 'quale carta del cimitero puoi lanciare in questo turno (poi va in esilio)?', 0, 1);
      return true;
    }
    case 'oppExHand21': {
      if (target?.kind !== 'player') return true;
      const q = state.players[target.id];
      if (!q.hand.length) return true;
      pickCards11(state, target.id, source, 'oppExHand21', [...q.hand].sort((a, b) => a.card.cmc - b.card.cmc), 'quale carta della tua mano esili?', 1, 1);
      return true;
    }
    case 'excess21': {
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!x) return true;
      const ctl = x.controller;
      const lethal = Math.max(0, hasKw(source, 'deathtouch') ? 1 : toughness(x) - x.damage);
      const n = e.n ?? 0;
      dealDamage(state, source, { kind: 'perm', id: x.obj.id }, Math.min(n, lethal));
      if (n > lethal) dealDamage(state, source, { kind: 'player', id: ctl }, n - lethal);
      return true;
    }
    case 'suspect21': {
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : e.m === 7 ? host16(state, source) : subj17(state, source, item, false);
      if (!x) return true;
      if (TSELF31.noSuspect?.(state, x)) return true;
      bag(x).susp21 = true;
      x.permKw = [...(x.permKw ?? []), 'menace'];
      log(state, `${nm(state, x.obj)} diventa sospettata (minaccia, non può bloccare).`, player);
      return true;
    }
    case 'newTok21': {
      const xs = state.battlefield.filter((x) => x.obj.id >= NT21 && (x.obj.token || x.obj.isToken));
      for (const x of xs) {
        if (e.s === 'haste') addTemp(x, 0, 0, ['haste']);
        else if (String(e.s).startsWith('kw23:')) addTemp(x, 0, 0, [String(e.s).slice(5) as Keyword]);
        else if (e.s === 'sacrifice') (st11(state).sacAtEnd ??= []).push(x.obj.id);
        else (st11(state).exileAtEnd ??= []).push(x.obj.id);
      }
      return true;
    }
    case 'randSelf21': {
      const q = state.players[player];
      if (!q.hand.length) return true;
      const r = rng(state);
      const o = q.hand[Math.floor(r.next() * q.hand.length)];
      saveRng(state, r);
      log(state, `${q.name} scarta a caso ${o.card.name}.`, player);
      discardObj(state, player, o);
      return true;
    }
    case 'vehAll21':
      for (const x of state.battlefield) if (x.controller === player && hasSubtype(x.obj, 'Vehicle')) x.obj.crewed = true;
      log(state, `I Veicoli di ${state.players[player].name} diventano creature artefatto fino alla fine del turno.`, player);
      return true;
    case 'reanOpp21': {
      const cs = opponents(state, player).flatMap((q) => q.graveyard).filter((o) => castSpec16(o, String(e.s)));
      if (!cs.length) return true;
      pickCards11(state, player, source, 'reanOpp21', bestFirst(cs), 'quale carta dal cimitero di un avversario metti sul campo sotto il tuo controllo?', 1, 1);
      return true;
    }
    case 'shufGy21': {
      const q = state.players[player];
      q.library.push(...q.graveyard);
      q.graveyard = [];
      rng(state).shuffle(q.library);
      log(state, `${q.name} mescola il cimitero nel grimorio.`, player);
      return true;
    }
    case 'exploreT21': {
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (x) resolveEffects(state, x.controller, x.obj, [{ kind: 'explore' }], [], item);
      return true;
    }
    case 'shufT21': {
      const q = target?.kind === 'player' ? state.players[target.id] : undefined;
      if (!q || !q.graveyard.length) return true;
      bag(source).shT21 = q.id;
      pickCards11(state, player, source, 'shufT21', [...q.graveyard], `Quali carte del cimitero di ${q.name} rimescoli nel suo grimorio? (fino a ${e.n ?? 1})`, 0, e.n ?? 1, q.id === player ? [...Array(Math.min(e.n ?? 1, q.graveyard.length)).keys()] : []);
      return true;
    }
    case 'reorder21': {
      const q = target?.kind === 'player' ? state.players[target.id] : state.players[player];
      const top = q.library.slice(0, Math.max(0, e.n ?? 1));
      if (top.length < 2) return true;
      bag(source).ro21 = q.id;
      pickCards11(state, player, source, 'reorder21', top, `Riordina le prime ${top.length} carte del grimorio di ${q.name}: scegli le carte nell'ordine in cui vuoi che stiano, dalla cima in giù (le non scelte restano sotto, nell'ordine attuale).`, 0, top.length, [...top.keys()]);
      return true;
    }
    case 'handEx21': {
      const v = target?.kind === 'player' ? state.players[target.id] : undefined;
      if (!v) return true;
      log(state, `${v.name} rivela la mano: ${v.hand.map((o) => o.card.name).join(', ') || 'vuota'}.`, v.id);
      const sp = String(e.s ?? '').trim();
      const base = sp.replace(/\s*with mana value.*$/, '').trim();
      const cands = bestFirst(v.hand.filter((o) => (!base || castSpec16(o, base)) && cmcOk21(o, sp)));
      if (!cands.length) return true;
      bag(source).hx21 = v.id;
      bag(source).hxm21 = e.m ?? 0;
      pickCards11(state, player, source, 'handEx21', cands, `Quale carta della mano di ${v.name} ${e.m ? 'rimescola nel suo grimorio' : 'esili'}?`, 1, 1, [0]);
      return true;
    }
    case 'kwCh21': {
      const x = findPerm(state, source.id);
      if (!x) return true;
      const ks = String(e.s).split(',');
      const order = [...ks.keys()];
      askOpt10(state, player, source, { why: 'kwCh21', options: ks.map((k) => `segnalino ${k}`), min: e.n ?? 1, max: e.n ?? 1, ai: order.slice(0, e.n ?? 1) }, `${source.card.name}: con quali segnalini entra?`);
      return true;
    }
    case 'randDisc21': {
      const p = state.players[player];
      const r = rng(state);
      for (let i = 0; i < (e.n ?? 1) && p.hand.length; i++) {
        const o = p.hand[Math.floor(r.next() * p.hand.length)];
        log(state, `${p.name} scarta a caso ${o.card.name}.`, player);
        discardObj(state, player, o);
      }
      saveRng(state, r);
      return true;
    }
    case 'gyToHand21': {
      const p = state.players[player];
      const cs = bestFirst(p.graveyard.filter((o) => castSpec16(o, String(e.s))));
      if (cs.length) pickCards11(state, player, source, 'gyToHand21', cs, `Quale carta riprendi in mano dal cimitero? (puoi anche non prenderne)`, 0, 1, [0]);
      return true;
    }
    case 'tGain21': {
      if (target?.kind !== 'player') return true;
      gainLife(state, target.id, e.n ?? 1);
      return true;
    }
    case 'exGy21': {
      const cs = alivePlayers(state).flatMap((q) => q.graveyard);
      if (!cs.length) return true;
      const order = [...cs].sort((a, b) => Number(a.owner === player) - Number(b.owner === player) || cmcOf(b) - cmcOf(a));
      pickCards11(state, player, source, 'exGy21', order, `Quali carte esili dai cimiteri? (fino a ${e.n ?? 1})`, 0, e.n ?? 1);
      return true;
    }
    case 'tExGy21': {
      const v = target?.kind === 'player' ? state.players[target.id] : undefined;
      if (!v || !v.graveyard.length) return true;
      bag(source).tx21 = v.id;
      const order = [...v.graveyard].sort((a, b) => cmcOf(a) - cmcOf(b));
      pickCards11(state, v.id, source, 'tExGy21', order, `${source.card.name}: quale carta del tuo cimitero esili? (${e.n ?? 1})`, Math.min(e.n ?? 1, order.length), e.n ?? 1);
      return true;
    }
    case 'licid21': {
      const x = findPerm(state, source.id);
      const t = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!x || !t || t === x) return true;
      x.obj.bestowed = true;
      bag(x.obj).licid21 = true;
      x.attachedTo = t.obj.id;
      state.attacks = state.attacks.filter((a) => a.attacker !== x.obj.id);
      state.blocks = state.blocks.filter((b) => b.blocker !== x.obj.id);
      log(state, `${nm(state, x.obj)} diventa un'Aura e incanta ${nm(state, t.obj)}.`, player);
      refreshAttachments(state);
      return true;
    }
    case 'unlicid21': {
      const x = findPerm(state, source.id);
      if (!x || !x.obj.x11?.licid21) return true;
      delete x.obj.x11.licid21;
      x.obj.bestowed = undefined;
      x.attachedTo = undefined;
      log(state, `${nm(state, x.obj)} torna una creatura.`, player);
      refreshAttachments(state);
      return true;
    }
    case 'gainDealt21': {
      const n = DL21 && DL21.item === ITEM21?.id && DL21.src === source.id ? DL21.n : 0;
      if (n > 0) gainLife(state, player, n);
      return true;
    }
    case 'preCtl21': {
      const t = item?.targets?.find((x) => x.kind === 'perm');
      const x = t ? findPerm(state, t.id) : undefined;
      bag(source).pc21 = x ? x.controller === player : false;
      return true;
    }
    case 'gyToHandN21': {
      const q = state.players[player];
      const cs = bestFirst(q.graveyard.filter((o) => e.s === 'any' || castSpec16(o, String(e.s))));
      const n = Math.min(Math.max(0, e.n === X_N ? source.xPaid ?? 0 : e.n ?? 1), cs.length);
      if (n && e.m === 2) { pickCards11(state, player, source, 'gyBfN23', cs, `Quali carte rimetti sul campo dal cimitero? (${n})`, n, n); return true; }
      if (n) pickCards11(state, player, source, 'gyToHandN21', cs, `Quali carte riprendi in mano dal cimitero? (${e.m === 1 ? 'fino a ' : ''}${n})`, e.m === 1 ? 0 : n, n);
      return true;
    }
    case 'oppTop21': {
      const v = target?.kind === 'player' ? state.players[target.id] : undefined;
      if (!v || !v.hand.length) return true;
      const order = [...v.hand].sort((a, b) => cmcOf(a) - cmcOf(b));
      pickCards11(state, v.id, source, 'oppTop21', order, `${source.card.name}: quale carta della tua mano metti in cima al grimorio?`, 1, 1, [0]);
      return true;
    }
    case 'pmCh21': {
      const [a1, b1, a2, b2] = String(e.s).split(',');
      askOpt10(state, player, source, { why: 'pmCh21', options: [`${a1}/${b1}`, `${a2}/${b2}`], min: 1, max: 1, ai: [Number(a1) >= Number(a2) ? 0 : 1] }, `${source.card.name}: quale modifica fino a fine turno?`);
      return true;
    }
    case 'recover21': {
      // Recupero: paga il costo e riprendi la carta dal cimitero, altrimenti esiliala.
      const q = state.players[source.owner];
      if (!q.graveyard.includes(source)) return true;
      const mc = { mana: String(e.s).slice(2) };
      if (state.players[player].isHuman && mayOk17(state, player, source, mc)) {
        askOpt10(state, player, source, { why: 'recover21', options: ['Esiliala', `Paga ${mc.mana} e riprendila in mano`], min: 1, max: 1, ai: [1] }, `Recupero: paghi ${mc.mana} per riprendere ${source.card.name} in mano?`);
        return true;
      }
      recover21(state, player, source, mayOk17(state, player, source, mc));
      return true;
    }
    case 'craft21': {
      const mats = craftMats21(state, player, source, String(e.s ?? ''));
      const self = findPerm(state, source.id);
      if (!self || !mats.length) return true;
      if (state.players[player].isHuman) {
        pickCards11(state, player, source, 'craft21', mats, `Creare: scegli ${e.n ? 'uno o più materiali' : 'il materiale'} da esiliare.`, 1, e.n ? mats.length : 1);
        return true;
      }
      const best = [...mats].sort((x, y) => cmcOf(x) - cmcOf(y))[0];
      craftDo21(state, player, source, [best.id]);
      return true;
    }
    case 'endTurn21': {
      // Termina il turno: esilia tutto ciò che è in pila, toglie le creature dal combattimento e passa alla fase di cancellazione.
      for (const it of state.stack.splice(0)) {
        if (it.kind !== 'spell' || it.copy) continue;
        const q = state.players[it.source.owner];
        q.exile.push(it.source);
      }
      state.attacks = [];
      state.blocks = [];
      state.combatWindow = undefined;
      state.pendingBlockers = [];
      state.priority = undefined;
      emptyPools(state);
      if (isType(source, 'Instant') || isType(source, 'Sorcery')) bag(source).exSelf20 = state.turn;
      state.step = 'end';
      log(state, `${state.players[player].name} termina il turno.`, player);
      return true;
    }
    case 'ward21': {
      // Neutralizza la magia o abilità che ha bersagliato, a meno che il suo controllore paghi.
      const it = state.stack.find((x) => x.id === item?.tgtItem21);
      if (!it) return true;
      const n = Number(e.n ?? 0);
      const q = state.players[it.controller];
      const can = e.m === 2 ? q.life >= n : e.m === 1 ? !!planPayment(state, it.controller, { generic: n, pips: [] }) : false;
      if (can && q.isHuman) {
        askOpt10(state, it.controller, source, { why: 'ward21', options: ['Non pagare (viene neutralizzata)', e.m === 2 ? `Paga ${n} punti vita` : `Paga {${n}}`], min: 1, max: 1, ai: [1], ids: [it.id], n: e.m === 2 ? -n : n }, `${nm(state, source)}: paghi per non far neutralizzare ${nm(state, it.source)}?`);
        return true;
      }
      ward21Do(state, it, can, e.m === 2 ? -n : n);
      return true;
    }
    case 'flip21': {
      // Carte "flip" di Kamigawa: la carta si capovolge sulla seconda metà.
      const x = findPerm(state, source.id);
      if (!x || x.obj.front || x.obj.card.layout !== 'flip' || !x.obj.card.faces?.[1]) return true;
      if (e.n && state.players[player].isHuman) {
        askOpt10(state, player, source, { why: 'flip21', options: ['No', 'Sì, capovolgila'], min: 1, max: 1, ai: [1] }, `capovolgi ${nm(state, source)}?`);
        return true;
      }
      flip21(state, x);
      return true;
    }
    case 'gyTop21': {
      const q = state.players[player];
      const cs = bestFirst(q.graveyard.filter((o) => castSpec16(o, String(e.s))));
      if (!cs.length) return true;
      pickCards11(state, player, source, 'gyTop21', cs, 'quali carte metti in cima al grimorio? (la prima scelta finisce in cima)', 0, cs.length, [...Array(Math.min(2, cs.length)).keys()]);
      return true;
    }
    case 'blight21': {
      // Avvizzire N: metti N segnalini -1/-1 su una creatura che controlli.
      const who = target?.kind === 'player' ? target.id : player;
      const cs = creaturesOf(state, who);
      if (!cs.length) return true;
      if (e.m && state.players[who].isHuman) {
        pickPerms11(state, who, source, 'blight21', cs, `avvizzire ${e.n}: su quale creatura metti i segnalini -1/-1? (nessuna = non farlo)`, 0, 1, []);
        bag(source).bl21 = e.n;
        return true;
      }
      if (e.m) return true;
      if (state.players[who].isHuman) {
        pickPerms11(state, who, source, 'blight21', cs, `avvizzire ${e.n}: su quale creatura metti i segnalini -1/-1?`, 1, 1);
        bag(source).bl21 = e.n;
        return true;
      }
      const v = [...cs].sort((a, b) => toughness(b) - toughness(a) || permValue0(a) - permValue0(b))[0];
      blight21(state, who, v, e.n ?? 1);
      return true;
    }
    case 'unless21': {
      const who: PlayerId[] = e.m === 1 ? opponents(state, player).map((q) => q.id) : e.m === 2 ? [item?.subjectPlayer ?? (LAST16?.kind === 'player' ? LAST16.id : -1)] : target?.kind === 'player' ? [target.id] : [];
      for (const q of who) {
        if (q < 0 || state.players[q]?.lost) continue;
        const can = !!planPayment(state, q, { generic: Number(e.n ?? 0), pips: [] });
        if (can && state.players[q].isHuman) {
          askOpt10(state, q, source, { why: 'unless21', options: ['Non pagare', `Paga {${e.n}}`], min: 1, max: 1, ai: [1], ids: [player], n: Number(e.n ?? 0) }, `paghi {${e.n}}? Altrimenti: ${unlessTxt21(String(e.s))}.`);
          bag(source).unl21 = String(e.s);
          continue;
        }
        const k = String(e.s);
        const worth = k.startsWith('sac') || k === 'disc' || Number(k.split(':')[1] ?? 0) >= 2;
        unlessDo21(state, player, q, source, k, can && worth, Number(e.n ?? 0));
      }
      return true;
    }
    case 'gyShuf21': {
      const owner = state.players[source.owner];
      owner.library.push(...owner.graveyard.splice(0).filter((o) => !o.token && !o.isToken));
      shuffle16(state, owner.library);
      log(state, `${owner.name} rimescola il cimitero nel grimorio.`, owner.id);
      return true;
    }
    case 'kickMulti21': {
      // Comet Storm, Strength of the Tajuru: 1 + volte pagato il multikicker bersagli, X a ciascuno.
      const n = 1 + Number(source.x11?.kicks ?? 0);
      const x = Number(item?.x ?? source.xPaid ?? 0);
      const perms = state.battlefield.filter((y) => isCreature(y.obj) || (e.m === 1 && (isType(y.obj, 'Planeswalker') || isType(y.obj, 'Battle')))).filter((y) => !hasKw(y.obj, 'shroud') && !(hasKw(y.obj, 'hexproof') && y.controller !== player));
      const players = e.m === 1 ? state.players.filter((q) => !q.lost) : [];
      const dmg = e.s === 'dmg';
      const score = (k: { perm?: Permanent; pl?: PlayerId }) => (k.pl !== undefined ? (k.pl === player ? -100 : dmg ? 5 : -100) : (k.perm!.controller === player) === dmg ? -50 : permValue0(k.perm!) + (dmg && toughness(k.perm!) <= x ? 20 : 0));
      const cands = [...perms.map((y) => ({ perm: y }) as { perm?: Permanent; pl?: PlayerId }), ...players.map((q) => ({ pl: q.id }) as { perm?: Permanent; pl?: PlayerId })].sort((a, b) => score(b) - score(a));
      const ids = cands.map((k) => (k.perm ? k.perm.obj.id : -(k.pl! + 1)));
      const names = cands.map((k) => (k.perm ? `${nm(state, k.perm.obj)}${k.perm.controller !== player ? ` (${state.players[k.perm.controller].name})` : ''}` : state.players[k.pl!].name));
      const max = Math.min(n, cands.length);
      bag(source).km21 = { v: e.s, x };
      askOpt10(state, player, source, { why: 'kickMulti21', options: names, min: max, max, ai: [...Array(max).keys()], ids }, `scegli ${max} bersagli (${dmg ? `${x} danni` : `${x} segnalini +1/+1`} a ciascuno).`);
      return true;
    }
    case 'clash21': {
      // Scontro: il controllore sceglie l'avversario (o il giocatore in difesa).
      const def = e.n === 1 ? (state.attacks.find((a) => a.attacker === source.id)?.defender as PlayerId | undefined) : undefined;
      const opps = def !== undefined && typeof def === 'number' ? [state.players[def]] : alivePlayers(state).filter((q) => q.id !== player);
      COIN21 = 0;
      if (!opps.length) return true;
      if (opps.length === 1) { clash21(state, player, source, opps[0].id); return true; }
      askOpt10(state, player, source, { why: 'clash21', options: opps.map((q) => q.name), min: 1, max: 1, ai: [0], ids: opps.map((q) => q.id) }, 'con quale avversario fai lo scontro?');
      return true;
    }
    case 'coin21': {
      const r = rng(state);
      COIN21 = r.next() < 0.5 || (thumb30(state, player) && r.next() < 0.5) || coin312(state, player) ? 1 : 0;
      saveRng(state, r);
      log(state, `${state.players[player].name} lancia una moneta e ${COIN21 ? 'vince' : 'perde'} il lancio.`, player);
      note(state, { e: 'coin', p: player, f: COIN21 ? 'win' : 'lose' });
      return true;
    }
    case 'mayPayX21': {
      let mx = 0;
      while (mx < 30 && planPayment(state, player, { generic: mx + 1, pips: [] })) mx++;
      if (!mx) { STOP17 = true; return true; }
      if (state.players[player].isHuman) {
        askOpt10(state, player, source, { why: 'mayPayX21', options: ['Non pagare', ...Array.from({ length: mx }, (_, i) => `X = ${i + 1}`)], min: 1, max: 1, ai: [mx] }, 'paghi {X}? Scegli X.');
        return true;
      }
      pay(state, player, planPayment(state, player, { generic: mx, pips: [] })!);
      XPAY21 = mx;
      log(state, `${state.players[player].name} paga {${mx}}.`, player);
      return true;
    }
    case 'chCol23': {
      // L'IA sceglie il colore più presente tra i permanenti e le mani degli avversari.
      const cnt: Record<string, number> = { W: 0, U: 0, B: 0, R: 0, G: 0 };
      for (const q of opponents(state, player)) for (const o of [...state.battlefield.filter((x) => x.controller === q.id).map((x) => x.obj), ...q.hand]) for (const k of colorsOf(o)) cnt[k] = (cnt[k] ?? 0) + 1;
      const order: Color[] = ['W', 'U', 'B', 'R', 'G'];
      const best = order.reduce((b, k, i) => (cnt[k] > cnt[order[b]] ? i : b), 0);
      CHCOL23 = order[best];
      askOpt10(state, player, source, { why: 'chCol23', options: ['Bianco', 'Blu', 'Nero', 'Rosso', 'Verde'], min: 1, max: 1, ai: [best] }, 'scegli un colore.');
      return true;
    }
    case 'revRnd23': {
      const pid = target?.kind === 'player' ? target.id : THP20 ?? player;
      const h = state.players[pid].hand;
      const r = rng(state);
      const o = h.length ? h[r.int(h.length)] : undefined;
      saveRng(state, r);
      REVMV23 = o ? cmcOf(o) : 0;
      log(state, `${state.players[pid].name} rivela a caso ${o?.card.name ?? 'niente'} dalla mano.`, pid);
      return true;
    }
    case 'revTop21': {
      const o = state.players[player].library[0];
      COIN21 = o && castSpec16(o, String(e.s)) ? 1 : 0;
      REVMV23 = o ? cmcOf(o) : 0;
      log(state, `${state.players[player].name} rivela ${o?.card.name ?? 'niente'} dalla cima del grimorio.`, player);
      return true;
    }
    case 'stackTop22': {
      const q = state.players[player];
      const cs = lib30(state, q.id).filter((o) => hasSubtype(o, String(e.s)));
      if (!cs.length) { shuffle16(state, q.library); return true; }
      pickCards11(state, player, source, 'stackTop22', bestFirst(cs), `quali carte ${e.s} metti in cima al grimorio (nell'ordine scelto)?`, 0, cs.length, cs.map((_, i) => i));
      return true;
    }
    case 'handLe22':
    case 'handDiff22': {
      const who = item?.subjectPlayer;
      if (who === undefined || state.players[who].lost) return true;
      const h = state.players[who].hand.length;
      const n = e.id === 'handLe22' ? (h <= (e.n ?? 0) ? e.m ?? 0 : 0) : Math.max(0, (e.n ?? 0) - h);
      if (n > 0) dealDamage(state, source, { kind: 'player', id: who }, n);
      return true;
    }
    case 'exSelfGy22': {
      const q = state.players[source.owner];
      if (!q.graveyard.includes(source)) { SKIP19 = Number(e.m ?? 0); return true; }
      q.graveyard.splice(q.graveyard.indexOf(source), 1);
      q.exile.push(source);
      log(state, `${source.card.name} viene esiliata dal cimitero.`, player);
      return true;
    }
    case 'cntEmpty22':
      bag(source).ce22 = opponents(state, player).filter((q) => !q.hand.length).length;
      bag(source).ce22l = opponents(state, player).filter((q) => !q.hand.length).map((q) => q.id).join(',');
      return true;
    case 'emptyLose22':
      for (const id of String(bag(source).ce22l ?? '').split(',').filter(Boolean).map(Number)) {
        const q = state.players[id];
        if (q.lost) continue;
        loseLife(state, id, e.n ?? 1);
        log(state, `${q.name} non può scartare e perde ${e.n ?? 1} punti vita.`, player);
      }
      return true;
    case 'selfDo22': {
      const me = findPerm(state, source.id);
      if (!me) return true;
      resolveEffects(state, player, source, [e.s === 'sac' ? { kind: 'sacrificeSelf' } as Effect : e.s === 'bounce' ? { kind: 'returnSelfToHand' } as Effect : ({ kind: 'c9', id: 'exSelf20' } as Effect)], []);
      if (findPerm(state, source.id)) return true;
      resolveEffects(state, player, source, e.inner ?? [], target ? [target] : [], item);
      return true;
    }
    case 'dAtt22': {
      const me = findPerm(state, source.id);
      const host = e.m === 1 ? me : target?.kind === 'perm' ? findPerm(state, target.id) : subj17(state, source, item, false);
      if (!host) return true;
      for (const x of state.battlefield.filter((y) => y.attachedTo === host.obj.id && hasSubtype(y.obj, String(e.s)))) destroy(state, x);
      return true;
    }
    case 'named22': {
      for (const x of state.battlefield) if (x.controller === player && isCreature(x.obj) && x.obj.card.name === source.card.name) addTemp(x, e.n ?? 0, e.m ?? 0, []);
      return true;
    }
    case 'discUnl22': {
      const p = state.players[player];
      const sp = String(e.s);
      const match = p.hand.filter((o) => castSpec16(o, sp));
      if (!match.length) { resolveEffects(state, player, source, [{ kind: 'discard', n: e.n ?? 2 }], [], item); return true; }
      if (p.isHuman) {
        askOpt10(state, player, source, { why: 'discUnl22', options: [`Scarta una carta (${sp})`, `Scarta ${e.n ?? 2} carte`], min: 1, max: 1, ai: [0], ids: [e.n ?? 2], s: sp } as any, `${source.card.name}: cosa scarti?`);
        return true;
      }
      const pick = [...match].sort((a, b) => a.card.cmc - b.card.cmc)[0];
      log(state, `${p.name} scarta ${pick.card.name}.`, player);
      discardObj(state, player, pick);
      return true;
    }
    case 'skipDr23': {
      const who = e.target ? (target?.kind === 'player' ? target.id : undefined) : player;
      if (who !== undefined) { const b = bag(state.players[who]); b.skipDr23 = Number(b.skipDr23 ?? 0) + 1; log(state, `${state.players[who].name} salterà la prossima pescata.`, player); }
      return true;
    }
    case 'skipUn22': {
      const who = e.target ? (target?.kind === 'player' ? target.id : undefined) : player;
      if (who !== undefined) { const b = bag(state.players[who]); b.skipUn22 = Number(b.skipUn22 ?? 0) + 1; log(state, `${state.players[who].name} salterà il prossimo passo di STAP.`, player); }
      return true;
    }
    case 'evPow22': {
      const x = e.m === 1 ? findPerm(state, source.id) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (x) restrict16(state, x, `evPow:${e.n ?? 0}`);
      return true;
    }
    case 'look22': {
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (x) log(state, `${state.players[player].name} guarda ${x.obj.card.name} (a faccia in giù).`, player);
      return true;
    }
    case 'win22': {
      log(state, `${state.players[player].name} vince la partita (${source.card.name})!`, player);
      for (const q of opponents(state, player)) loseGame11(state, q.id, source.card.name);
      return true;
    }
    case 'eachT22': {
      const dmg = e.n === X_N ? source.xPaid ?? 0 : e.n ?? 1;
      const cnt = e.m === X_N ? source.xPaid ?? 0 : e.m ?? 2;
      if (dmg <= 0 || cnt <= 0) return true;
      const opts: { id: number; label: string; foe: boolean }[] = [];
      for (const q of alivePlayers(state)) opts.push({ id: -q.id - 1, label: q.name, foe: q.id !== player });
      for (const x of state.battlefield) if ((isCreature(x.obj) || isType(x.obj, 'Planeswalker') || isType(x.obj, 'Battle')) && !hasKw(x.obj, 'shroud') && !(hasKw(x.obj, 'hexproof') && x.controller !== player) && !protectedFrom(x.obj, source)) opts.push({ id: x.obj.id, label: `${x.obj.card.name}${x.controller !== player ? ` (${state.players[x.controller].name})` : ''}`, foe: x.controller !== player });
      const max = Math.min(cnt, opts.length);
      const ai = opts.map((o, i) => [o, i] as const).filter(([o]) => o.foe).slice(0, max).map(([, i]) => i);
      askOpt10(state, player, source, { why: 'eachT22', options: opts.map((o) => o.label), min: e.s === 'up' ? 0 : max, max, ai, ids: [dmg, ...opts.map((o) => o.id)] }, `a quali bersagli infliggi ${dmg} danni? (${e.s === 'up' ? 'fino a ' : ''}${max})`);
      return true;
    }
    case 'mayOr22': {
      const d2 = JSON.parse(String(e.s)) as { c: MayCost17[]; t: string[] };
      const ok = d2.c.map((c, i) => [c, d2.t[i]] as const).filter(([c]) => mayOk17(state, player, source, c));
      if (!ok.length) { STOP17 = true; return true; }
      if (!state.players[player].isHuman) { const light = ok.find(([c]) => !c.cost17?.some((x) => x.k === 'sac' || x.k === 'sacSelf')); mayPay17(state, player, source, (light ?? ok[0])[0]); return true; }
      bag(source).mayOr22 = ok.map(([c]) => c) as never;
      askOpt10(state, player, source, { why: 'mayOr22', options: ['Non farlo', ...ok.map(([, t]) => t)], min: 1, max: 1, ai: [0] }, 'quale costo paghi (o non farlo)?');
      return true;
    }
    case 'tempt23': {
      const { b, c } = JSON.parse(e.s!) as { b: Effect[]; c: Effect[] };
      resolveEffects(state, player, source, (e as { inner?: Effect[] }).inner ?? [], target ? [target] : [], item);
      let n = 0;
      for (const q of opponents(state, player)) {
        if (q.lost) continue;
        if (q.isHuman) {
          bag(source).tempt23 = { b, c, by: player } as never;
          askOpt10(state, q.id, source, { why: 'tempt23', options: ['No', 'Sì'], min: 1, max: 1, ai: [0] }, `offerta allettante: vuoi farlo anche tu? (${(item?.text ?? '').slice(0, 80)})`);
          continue;
        }
        resolveEffects(state, q.id, source, b, [], item);
        n++;
      }
      for (let i = 0; i < n; i++) resolveEffects(state, player, source, c, [], item);
      if (n) log(state, `${n} avversari accettano l'offerta.`, player);
      return true;
    }
    case 'eachMay22': {
      const inner = (e as { inner?: Effect[] }).inner ?? [];
      const who = (e.s === 'opponent' ? opponents(state, player) : alivePlayers(state)).map((q) => q.id);
      let human: PlayerId | undefined;
      for (const pid of who) {
        const q = state.players[pid];
        if (q.isHuman) { human = pid; continue; }
        const disc = inner.some((x) => x.kind === 'c9' && x.id === 'discHand19');
        if (disc && q.hand.length > 3) continue;
        resolveEffects(state, pid, source, inner, [], item);
      }
      if (human !== undefined) {
        bag(source).eachMay22 = inner as never;
        askOpt10(state, human, source, { why: 'eachMay22', options: ['No', 'Sì'], min: 1, max: 1, ai: [0] }, `vuoi farlo? (${(item?.text ?? '').slice(0, 80)})`);
      }
      return true;
    }
    case 'gyAllHand22': {
      const q = state.players[player];
      const cs = q.graveyard.filter((o) => castSpec16(o, String(e.s)));
      for (const o of cs) { q.graveyard.splice(q.graveyard.indexOf(o), 1); q.hand.push(o); }
      if (cs.length) log(state, `${q.name} riprende in mano ${cs.map((o) => o.card.name).join(', ')}.`, player);
      return true;
    }
    case 'ellie23': {
      const o = JSON.parse(e.s!) as { p: number; t: number; c: Color; ty: string; nm: string };
      const who = item?.subjectPlayer ?? player;
      const def = e.n as PlayerId;
      if (state.players[who].lost || state.players[def]?.lost) return true;
      const card: Card = { id: `token-${o.nm}-${o.ty}`, name: `${o.nm} (pedina)`, manaCost: '', cmc: 0, typeLine: `Token Creature — ${o.ty}`, oracleText: '', colors: [o.c], colorIdentity: [o.c], keywords: [], layout: 'token', legality: 'legal', firstReleased: '', power: String(o.p), toughness: String(o.t) };
      const t = enterBattlefield(state, { id: state.nextId++, card: tokenCard(card), owner: who, isCommander: false, token: { power: o.p, toughness: o.t, colors: [o.c], keywords: [] } }, who);
      t.tapped = true;
      if (state.attacks.length) state.attacks.push({ attacker: t.obj.id, defender: def });
      log(state, `${state.players[who].name} crea ${o.nm}, che attacca ${state.players[def].name}.`, player);
      return true;
    }
    case 'kwCh22': {
      const x = e.m === 1 ? findPerm(state, source.id) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!x) return true;
      const ks = String(e.s).split(',');
      const dd = (e as { d?: number }).d ?? 0;
      if (e.n || dd) { addTemp(x, e.n ?? 0, dd); refreshAttachments(state); }
      askOpt10(state, player, source, { why: 'kwCh22', options: ks, min: 1, max: 1, ai: [0], ids: [x.obj.id] }, `quale abilità ottiene ${nm(state, x.obj)} fino a fine turno?`);
      return true;
    }
    case 'solve22': {
      const x = findPerm(state, source.id);
      if (x && !x.obj.x11?.solved22) { bag(x.obj).solved22 = true; notePerm(state, 'caso31', x); log(state, `${nm(state, x.obj)} è risolto.`, player); }
      return true;
    }
    case 'chooseT22':
      return true;
    case 'redir22': {
      const me = findPerm(state, source.id);
      if (!me || target?.kind !== 'perm') return true;
      const b = bag(me.obj);
      const cur = ((b.redir22 as unknown as { n: number; to: number; turn: number }[] | undefined) ?? []).filter((r) => r.turn === state.turn);
      b.redir22 = [...cur, { n: e.n ?? 1, to: target.id, turn: state.turn }] as never;
      return true;
    }
    case 'animAll22': {
      const who = e.n === 1 ? 'all' : 'you'; const ty = ['', 'Forest', 'Island', 'Swamp', 'Mountain', 'Plains'][e.m ?? 0] ?? '';
      for (const x of state.battlefield.filter((y) => isLand(y.obj) && (who === 'all' || y.controller === player) && (!ty || hasSubtype(y.obj, ty)))) anim17(state, player, x, e);
      return true;
    }
    case 'blkGrp22': {
      const sid = blkSubj22(state, source, item);
      const bs = state.blocks.filter((b) => b.attacker === sid).map((b) => findPerm(state, b.blocker)).filter((x): x is Permanent => !!x);
      const sp = findPerm(state, sid);
      for (const x of bs) {
        if (e.s === 'pump') addTemp(x, e.n ?? 0, e.m ?? 0, []);
        else dealDamage(state, sp?.obj ?? source, { kind: 'perm', id: x.obj.id }, e.n ?? 1);
      }
      refreshAttachments(state);
      return true;
    }
    case 'exLib22': {
      const p = state.players[player]; const n = p.library.length;
      p.exile.push(...p.library.splice(0));
      log(state, `${p.name} esilia tutto il grimorio (${n} carte).`, player);
      return true;
    }
    case 'rad22': {
      const w = String(e.s);
      const atk = state.attacks.find((z) => z.attacker === source.id || z.attacker === host16(state, source)?.obj.id);
      const who: PlayerId[] = w === 'tgt' ? (target?.kind === 'player' ? [target.id as PlayerId] : []) : w === 'each' ? alivePlayers(state).map((q) => q.id) : w === 'opp' ? opponents(state, player).filter((q) => !q.lost).map((q) => q.id) : w === 'you' ? [player] : w === 'def' ? (atk ? [atk.defender] : item?.subjectPlayer !== undefined ? [item.subjectPlayer] : []) : item?.subjectPlayer !== undefined ? [item.subjectPlayer] : THP20 !== undefined ? [THP20] : [];
      for (const pid of who) {
        const q = state.players[pid];
        const b = (q.x11 ??= {} as never) as Record<string, unknown>;
        b.rad22 = Number(b.rad22 ?? 0) + (e.n ?? 1);
        log(state, `${q.name} prende ${e.n ?? 1} segnalini radiazione (totale ${b.rad22}).`, player);
      }
      return true;
    }
    case 'dieT22': {
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : subj17(state, source, item, false);
      if (!x) return true;
      const l = ((st11(state) as Record<string, unknown>).dieT22 ??= []) as DieT22[];
      l.push({ id: x.obj.id, turn: state.turn, ctl: player, src: source, eff: e.inner ?? [], ...(e.m === 1 && { lv: true }) });
      return true;
    }
    case 'retEx22': {
      const ids = [...EXW22];
      for (const id of ids) {
        const owner = state.players.find((q) => q.exile.some((o) => o.id === id));
        const o = owner?.exile.find((x) => x.id === id);
        if (!owner || !o) continue;
        if (e.s === 'end') { (st11(state).ret17 ??= []).push({ id, ctl: -1, turn: state.turn, step: state.step }); continue; }
        owner.exile.splice(owner.exile.indexOf(o), 1);
        enterBattlefield(state, o, owner.id);
        log(state, `${o.card.name} torna sul campo.`, player);
      }
      return true;
    }
    case 'pun22': {
      // Chi può pagare: il bersaglio (o il suo controllore), il giocatore dell'evento, oppure (any player) ciascuno a turno.
      const tp = target?.kind === 'player' ? target.id : target?.kind === 'perm' ? findPerm(state, target.id)?.controller : target?.kind === 'stack' ? state.stack.find((i) => i.id === target.id)?.controller : undefined;
      const q0 = tp ?? item?.subjectPlayer ?? (LAST16?.kind === 'player' ? LAST16.id : undefined);
      const payers: PlayerId[] = e.m === 3 ? [player] : e.m === 1 ? [player, ...opponents(state, player).map((x) => x.id)] : q0 !== undefined ? [q0] : [];
      bag(source).pun22 = JSON.stringify({ inner: e.inner ?? [], t: target ?? null, s: e.s, rest: payers.slice(1), self: e.m === 3 });
      pun22Next(state, player, source, payers[0]);
      return true;
    }
    case 'repEmpty22': {
      const n = Number(bag(source).ce22 ?? 0);
      for (let i = 0; i < n; i++) resolveEffects(state, player, source, e.inner ?? [], target ? [target] : [], item);
      return true;
    }
    case 'becArtCr22': {
      const me = findPerm(state, source.id);
      if (!me || isCreature(me.obj)) return true;
      const tl0 = typeLine(me.obj);
      me.obj.x11 = { ...(me.obj.x11 ?? {}), tl: /\bArtifact\b/.test(tl0) ? tl0.replace(/\bArtifact\b/, 'Artifact Creature') : `Artifact Creature${tl0.includes(' — ') ? ` — ${tl0.split(' — ')[1]}` : ''}` };
      log(state, `${source.card.name} diventa una creatura artefatto.`, player);
      return true;
    }
    case 'chType22': {
      if (state.players[player].isHuman) {
        askChoice(state, player, source, { kind: 'type', perm: source.id, w9: 'ct22' }, `${source.card.name}: scegli un tipo di creatura.`);
        return true;
      }
      typeChosen9(state, player, 'ct22', bestTypeOnBoard(state, player));
      return true;
    }
    case 'eocCtr22': {
      const x = findPerm(state, source.id);
      if (!x) return true;
      const s = st11(state);
      s.eoc17 = [...((s.eoc17 ?? []) as unknown[]), { id: x.obj.id, act: String(e.s), player }];
      return true;
    }
    case 'unCombat22': {
      const me = e.target ? (target?.kind === 'perm' ? findPerm(state, target.id) : undefined) : findPerm(state, source.id);
      if (!me) return true;
      if (!e.m) me.tapped = false;
      state.attacks = state.attacks.filter((a) => a.attacker !== me.obj.id);
      state.blocks = state.blocks.filter((b) => b.attacker !== me.obj.id && b.blocker !== me.obj.id);
      log(state, `${me.obj.card.name} ${e.m ? '' : 'si STAPpa e '}viene rimosso dal combattimento.`, player);
      return true;
    }
    case 'exch22': {
      const me = findPerm(state, source.id);
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!me || !x || me === x) return true;
      const a = me.controller;
      me.controller = x.controller;
      x.controller = a;
      for (const y of [me, x]) { state.attacks = state.attacks.filter((t) => t.attacker !== y.obj.id); state.blocks = state.blocks.filter((b) => b.blocker !== y.obj.id); y.enteredTurn = state.turn; }
      log(state, `${source.card.name} e ${nm(state, x.obj)} si scambiano controllore.`, player);
      refreshAttachments(state);
      return true;
    }
    case 'handDrop22': {
      const cs = state.players[player].hand.filter((o) => isCreature(o));
      if (cs.length) pickCards11(state, player, source, 'handDrop22', cs, 'quali creature metti in campo dalla mano?', 0, cs.length, cs.map((_, i) => i));
      return true;
    }
    case 'topRean22': {
      const q = state.players[player];
      const o = [...q.graveyard].reverse().find((c) => isCreature(c));
      if (!o) return true;
      q.graveyard.splice(q.graveyard.indexOf(o), 1);
      const x = enterBattlefield(state, o, player);
      addTemp(x, 0, 0, ['haste']);
      const s = st11(state);
      s.end17 = [...((s.end17 ?? []) as unknown[]), { id: x.obj.id, act: 'exile', player: state.active }];
      log(state, `${o.card.name} torna dal cimitero con rapidità: sarà esiliata alla fine del turno.`, player);
      return true;
    }
    case 'noteT23':
      return true;
    case 'attachT23': {
      const eq = LAST16?.kind === 'perm' ? findPerm(state, LAST16.id) : undefined;
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!eq || !x || x === eq || !isCreature(x.obj)) return true;
      eq.attachedTo = x.obj.id;
      refreshAttachments(state);
      log(state, `${nm(state, eq.obj)} viene assegnato a ${nm(state, x.obj)}.`, player);
      return true;
    }
    case 'destMvCtr23': {
      const me = findPerm(state, source.id);
      const n = (me ? me.named?.[String(e.s)] : LASTN23.get(source.id)?.[String(e.s)]) ?? 0;
      for (const y of [...state.battlefield]) if (!isType(y.obj, 'Land') && cmcOf(y.obj) === n) destroy(state, y);
      log(state, `Distrutti i permanenti non terra con valore di mana ${n}.`, player);
      return true;
    }
    case 'sameName23': {
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!x) return true;
      const nm0 = x.obj.card.name;
      const pe = (e.inner as Effect[] | undefined)?.[0] as { power: number; toughness: number; keywords: Keyword[] } | undefined;
      for (const y of state.battlefield.filter((z) => z.obj.card.name === nm0 && !z.obj.faceDown)) (e.s === 'pump' ? (isCreature(y.obj) && pe && addTemp(y, pe.power, pe.toughness, pe.keywords)) : e.s === 'bounce' ? removePermanent(state, y, 'hand') : e.s === 'exile' ? removePermanent(state, y, 'exile') : destroy(state, y));
      if (e.s === 'pump') { refreshAttachments(state); return true; }
      log(state, `${e.s === 'exile' ? 'Esiliati' : 'Distrutti'} tutti i permanenti chiamati ${nm0}.`, player);
      return true;
    }
    case 'handEx23': {
      const qs = e.m === 1 ? opponents(state, player) : e.m === 2 ? state.players.filter((q) => !q.lost) : target?.kind === 'player' ? [state.players[target.id]] : [];
      const n = e.n ?? 1;
      for (const q of qs) {
        if (q.lost || !q.hand.length) continue;
        if (q.hand.length <= n) { for (const o of [...q.hand]) { q.hand.splice(q.hand.indexOf(o), 1); q.exile.push(o); } log(state, `${q.name} esilia la mano.`, q.id); continue; }
        const cs = [...q.hand].sort((a, b) => cmcOf(a) - cmcOf(b));
        pickCards11(state, q.id, source, 'handEx23', cs, `esilia ${n} carta/e dalla tua mano.`, n, n);
      }
      return true;
    }
    case 'attachSelf22': {
      const me = findPerm(state, source.id);
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!me || !x || x === me) return true;
      me.attachedTo = x.obj.id;
      refreshAttachments(state);
      log(state, `${source.card.name} viene assegnato a ${nm(state, x.obj)}.`, player);
      return true;
    }
    case 'discHand22': {
      const q = target?.kind === 'player' ? state.players[target.id] : undefined;
      if (!q || q.lost) return true;
      const n = q.hand.length;
      for (const o of [...q.hand]) discardObj(state, q.id, o);
      log(state, `${q.name} scarta la mano (${n} carte).`, player);
      return true;
    }
    case 'selfTuck22': {
      const q = state.players[source.owner];
      const zs = [q.graveyard, q.exile, q.hand];
      const z = zs.find((zz) => zz.includes(source));
      if (!z || findPerm(state, source.id)) return true;
      const go = () => { z.splice(z.indexOf(source), 1); if (e.m) q.library.unshift(source); else q.library.push(source); log(state, `${source.card.name} va ${e.m ? 'in cima' : 'in fondo'} al grimorio di ${q.name}.`, player); };
      if (e.n && state.players[player].isHuman) { askOpt10(state, player, source, { why: 'selfTuck22', options: ['Sì', 'No'], min: 1, max: 1, ai: [0], n: e.m ?? 0 }, `metti ${source.card.name} ${e.m ? 'in cima' : 'in fondo'} al grimorio?`); return true; }
      go();
      return true;
    }
    case 'champ22': {
      const me = findPerm(state, source.id);
      if (!me) return true;
      const subs = String(e.s).split(' or ');
      const cs = state.battlefield.filter((x) => x !== me && x.controller === player && (e.s === 'creature' ? isCreature(x.obj) : subs.some((t) => hasSubtype(x.obj, t))));
      if (!cs.length) { log(state, `${source.card.name} non ha nessuno da campionare: viene sacrificato.`, player); sacrifice(state, me); return true; }
      pickPerms11(state, player, source, 'champ22', worstFirst(cs), `quale permanente esili come campione di ${source.card.name}? (nessuno = lo sacrifichi)`, 0, 1, [0]);
      return true;
    }
    case 'stoMix22': {
      const sp = findPerm(state, source.id);
      const k = e.m ? 'charge' : 'storage';
      const n = sp?.named?.[k] ?? 0;
      if (!sp) return true;
      askOpt10(state, player, source, { why: 'stoMix22', options: [...Array(n + 1).keys()].map((i) => `${i}`), min: 1, max: 1, ai: [n], n: e.m ?? 0, ids: [sp.obj.id] }, `quanti segnalini ${k === 'charge' ? 'carica' : 'deposito'} togli?`);
      bag(source).sto22 = String(e.s);
      return true;
    }
    case 'ctrCast22': {
      const it = state.stack.find((s) => s.kind === 'spell' && s.source.id === item?.subject);
      if (it && !cantBeCountered(state, it)) counterItem(state, it);
      return true;
    }
    case 'ordeal22': {
      const me = findPerm(state, source.id);
      const x = me?.attachedTo !== undefined ? findPerm(state, me.attachedTo) : me;
      if (me && x && (x.counters ?? 0) >= (e.n ?? 3)) sacrifice(state, me);
      return true;
    }
    case 'twoDiff22': {
      const cols = ['W', 'U', 'B', 'R', 'G'] as Color[];
      const pairs: [Color, Color][] = [];
      for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) pairs.push([cols[i], cols[j]]);
      const want = cols.map((c) => state.players[player].hand.reduce((n, o) => n + (o.card.manaCost.match(new RegExp(`\\{${c}`, 'g'))?.length ?? 0), 0));
      const best = pairs.map((pr, i) => ({ i, v: want[cols.indexOf(pr[0])] + want[cols.indexOf(pr[1])] })).sort((a, b) => b.v - a.v)[0].i;
      const names: Record<string, string> = { W: 'Bianco', U: 'Blu', B: 'Nero', R: 'Rosso', G: 'Verde' };
      askOpt10(state, player, source, { why: 'twoDiff22', options: pairs.map((pr) => `${names[pr[0]]} + ${names[pr[1]]}`), min: 1, max: 1, ai: [best] }, 'quali due colori di mana aggiungi?');
      return true;
    }
    case 'digNone21':
      if (DIG21 > 0) SKIP19 = Number(e.m);
      return true;
    case 'coinIf21':
      if (COIN21 !== e.n) SKIP19 = Number(e.m);
      return true;
    case 'revU21': {
      const d = JSON.parse(e.s ?? '{}') as { spec: string; n: number; dest: string; rest: string; v: string };
      const pid = target?.kind === 'player' ? target.id : e.n === 1 ? item?.subjectPlayer : player;
      if (pid === undefined) return true;
      const q = state.players[pid];
      const hits: CardObject[] = [];
      const rest: CardObject[] = [];
      const spec = d.spec.replace(/^(?:a|an) /, '');
      while (q.library.length && hits.length < d.n) {
        const o = q.library.shift()!;
        (castSpec16(o, spec) ? hits : rest).push(o);
      }
      log(state, `${q.name} ${d.v === 'exile' ? 'esilia' : 'rivela'} ${hits.length + rest.length} carte dalla cima del grimorio${hits.length ? `: trova ${hits.map((o) => o.card.name).join(', ')}` : ' senza trovare nulla'}.`, player);
      const restTo = (cs: CardObject[]) => {
        if (d.rest === 'grave') for (const o of cs) state.players[o.owner].graveyard.push(o);
        else if (d.rest === 'exile') for (const o of cs) state.players[o.owner].exile.push(o);
        else state.players[pid].library.push(...rng(state).shuffle(cs));
      };
      restTo(rest);
      for (const o of hits) {
        if (d.dest === 'hand') {
          state.players[player].hand.push(o);
        } else if (d.dest.startsWith('bf')) {
          const x = enterBattlefield(state, o, d.dest.endsWith('C') || pid === player ? player : pid);
          if (d.dest.startsWith('bfT')) x.tapped = true;
          if (d.dest.startsWith('bfTA') && isCreature(x.obj)) { const a = state.attacks.find((y) => y.attacker === source.id) ?? state.attacks.find((y) => findPerm(state, y.attacker)?.controller === player); if (a) state.attacks.push({ ...a, attacker: x.obj.id }); }
        } else if (d.dest === 'cast') {
          if (isLand(o) || isType(o, 'Aura')) {
            restTo([o]);
            continue;
          }
          q.exile.push(o);
          askOpt10(state, player, source, { why: 'revU21', options: [`Lancia ${o.card.name} gratis`, 'Non lanciarla'], min: 1, max: 1, ai: [isPlayable(o.card) ? 0 : 1], ids: [o.id, pid], n: d.rest === 'grave' ? 1 : d.rest === 'exile' ? 2 : 0 }, `lanci ${o.card.name} senza pagarne il costo?`);
        }
      }
      return true;
    }
    case 'lock21': {
      const x = subj17(state, source, item, false);
      const me = findPerm(state, source.id);
      if (x && me) (x.obj.x11 ??= {}).lock21 = JSON.stringify({ src: source.id, k: e.s, ctl: me.controller });
      return true;
    }
    case 'landFreeze21':
      for (const x of state.battlefield) if (x.controller === player && isLand(x.obj)) bag(x).noUntap14 = true;
      log(state, `Le terre di ${state.players[player].name} non si STAPpano al prossimo STAP.`, player);
      return true;
    case 'final21': {
      const x = e.m === 1 ? findPerm(state, source.id) : subj17(state, source, item, false);
      if (x) {
        x.named = { ...(x.named ?? {}), finality: (x.named?.finality ?? 0) + 1 };
        log(state, `${nm(state, x.obj)} riceve un segnalino finalità.`, player);
      }
      return true;
    }
    case 'exGyAll23': {
      const who = e.m === 0 ? (target?.kind === 'player' ? [state.players[target.id]] : []) : e.m === 1 ? opponents(state, player) : e.m === 3 ? [state.players[player]] : state.players;
      for (const q of who) {
        const out = q.graveyard.filter((o) => e.s === 'card' || castSpec16(o, String(e.s)));
        q.graveyard = q.graveyard.filter((o) => !out.includes(o));
        q.exile.push(...out);
        if (out.length) log(state, `${q.name} esilia ${out.length} carte dal cimitero.`, player);
      }
      return true;
    }
    case 'exOppGy21':
      for (const q of opponents(state, player)) {
        q.exile.push(...q.graveyard);
        q.graveyard = [];
        log(state, `${q.name} esilia il proprio cimitero.`, player);
      }
      return true;
    case 'dblPow21': {
      const x = e.m === 1 ? findPerm(state, source.id) : e.m === 2 ? subj17(state, source, item, true) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (x) {
        const n = Math.max(0, power(x));
        addTemp(x, n, e.s === 'pt' ? Math.max(0, toughness(x)) : 0, []);
        log(state, `${nm(state, x.obj)} raddoppia la sua forza.`, player);
      }
      return true;
    }
    case 'crewSelf20': {
      const x = findPerm(state, source.id);
      if (x && isType(x.obj, 'Artifact') && x.obj.card.power !== undefined) {
        x.obj.crewed = true;
        log(state, `${nm(state, x.obj)} diventa una creatura artefatto fino alla fine del turno.`, player);
      }
      return true;
    }
    case 'skip20': {
      const who = e.target ? (target?.kind === 'player' ? target.id : undefined) : player;
      if (who !== undefined) {
        const b = bag(state.players[who]);
        b.skip20 = Number(b.skip20 ?? 0) + 1;
        log(state, `${state.players[who].name} salterà il prossimo turno.`, player);
      }
      return true;
    }
    case 'retSelf20': {
      const owner = state.players.find((q) => q.exile.some((o) => o.id === source.id));
      if (owner) (st11(state).ret17 ??= []).push({ id: source.id, ctl: e.m === 1 ? player : -1, turn: state.turn, step: state.step });
      return true;
    }
    case 'shufMe20':
      shuffle16(state, state.players[player].library);
      return true;
    case 'top20': {
      const p = state.players[player];
      const o = p.library[0];
      if (!o) return true;
      const ok = castSpec16(o, String(d.sp));
      if (p.isHuman) log(state, `${p.name} guarda la prima carta del grimorio: ${o.card.name}.`, player);
      const opts = [ok ? (d.dest === 'hand' ? 'Prendila in mano' : 'Mettila sul campo') : '', d.else ? (d.else === 'grave' ? 'Mettila nel cimitero' : 'Mettila in fondo al grimorio') : '', 'Lasciala in cima'].filter(Boolean);
      if (opts.length === 1) return true;
      askOpt10(state, player, source, { why: 'top20', options: opts, min: 1, max: 1, ai: [0], ids: [o.id], n: d.dest === 'bfT' ? 1 : 0 }, `cosa fai con ${o.card.name}?`);
      return true;
    }
    case 'peek20': {
      if (target?.kind !== 'player') return true;
      const top = state.players[target.id].library.slice(0, e.n ?? 1);
      if (state.players[player].isHuman && top.length) log(state, `${state.players[player].name} guarda: ${top.map((o) => o.card.name).join(', ')}.`, player);
      return true;
    }
    case 'sacUnl20': {
      const me = findPerm(state, source.id);
      if (!me) return true;
      const d = JSON.parse(String(e.s)) as { k: string; sp: string; other: boolean };
      const p = state.players[player];
      const okSpec = (o: CardObject) => !d.sp || (/^non([A-Z]\w+) (.+)$/.test(d.sp) ? !hasSubtype(o, /^non([A-Z]\w+)/.exec(d.sp)![1]) && castSpec16(o, d.sp.replace(/^non[A-Z]\w+ /, '')) : castSpec16(o, d.sp));
      let ids: number[] = [];
      let opts: string[] = [];
      if (d.k === 'rnd' || d.k === 'disc2') {
        if (p.hand.length >= (d.k === 'disc2' ? 2 : 1)) { ids = [0]; opts = [d.k === 'rnd' ? 'Scarta una carta a caso' : 'Scarta due carte (scegli dopo)']; }
      } else if (d.k === 'disc') {
        const cs = p.hand.filter(okSpec);
        ids = cs.map((o) => o.id);
        opts = cs.map((o) => `Scarta ${o.card.name}`);
      } else if (d.k === 'exg') {
        ids = p.graveyard.map((o) => o.id);
        opts = p.graveyard.map((o) => `Esilia ${o.card.name} dal cimitero`);
      } else {
        const cs = state.battlefield.filter((x) => x.controller === player && (!d.other || x.obj.id !== source.id) && (d.k !== 'sac' || x.obj.id !== source.id) && okSpec(x.obj));
        ids = cs.map((x) => x.obj.id);
        opts = cs.map((x) => `${d.k === 'sac' ? 'Sacrifica' : 'Fai tornare in mano'} ${x.obj.card.name}`);
      }
      if (!ids.length) {
        sacrifice(state, me);
        return true;
      }
      bag(source).sacUnl20 = d as never;
      askOpt10(state, player, source, { why: 'sacUnl20', options: [...opts, `Sacrifica ${source.card.name}`], min: 1, max: 1, ai: [0], ids: [...ids, -1] }, `${source.card.name}: paghi il costo o lo sacrifichi?`);
      return true;
    }
    case 'gyRet23': {
      const q = state.players[player];
      const d = JSON.parse(String(e.s)) as { sp: string; d: string };
      const cs = bestFirst(q.graveyard.filter((o) => o !== source && (!d.sp || castSpec16(o, d.sp)) && (d.d === 'hand' || !(isType(o, 'Instant') || isType(o, 'Sorcery')))));
      const n = Math.min(e.n ?? 1, cs.length);
      if (!n) return true;
      bag(source).gr23 = d.d;
      pickCards11(state, player, source, 'gyRet23', cs, `quale carta del tuo cimitero riprendi ${d.d === 'hand' ? 'in mano' : 'sul campo di battaglia'}? (fino a ${n})`, e.m ? n : 0, n);
      return true;
    }
    case 'handBot23': {
      const q = state.players[player];
      const n = Math.min(e.n ?? 1, q.hand.length);
      if (!n) return true;
      bag(source).hb23 = e.s;
      const ord = [...q.hand].sort((a, b) => (isLand(a) ? 0 : 1) - (isLand(b) ? 0 : 1) || cmcOf(b) - cmcOf(a));
      pickCards11(state, player, source, 'handBot23', ord, `quali carte della mano metti ${e.s === 'top' ? 'in cima' : 'in fondo'} al grimorio? (${n})`, e.m ? n : 0, n, e.m ? [...Array(n).keys()] : []);
      return true;
    }
    case 'exGy23': {
      const q = state.players[player];
      const cs = q.graveyard.filter((o) => o !== source && (!e.s || castSpec16(o, String(e.s))));
      const n = Math.min(e.n ?? 1, cs.length);
      if (!n) return true;
      const ord = [...cs].sort((a, b) => cmcOf(a) - cmcOf(b));
      pickCards11(state, player, source, 'exGy23', ord, `quale carta del tuo cimitero esili? (${n})`, n, n, [...Array(n).keys()]);
      return true;
    }
    case 'unlY23': {
      const raw = JSON.parse(String(e.s)) as MayCost17 | MayCost17[];
      const mcs = (Array.isArray(raw) ? raw : [raw]).filter((x) => mayOk17(state, player, source, x));
      if (!mcs.length) return true;
      const p = state.players[player];
      const whatOf = (mc: MayCost17) => [mc.mana, mc.life && `${mc.life} punti vita`, mc.energy && `${mc.energy} energia`, mc.cost17 && (mc.cost17.map((c) => (c.k === 'sac' ? `sacrificare (${c.spec ?? 'permanente'})` : c.k === 'discard' ? `scartare ${c.n ?? 1}` : null)).filter(Boolean).join(', ') || 'il costo'), mc.rev23 && `rivelare una carta ${mc.rev23}`].filter(Boolean).join(' e ');
      if (p.isHuman) {
        bag(source).unlY23 = JSON.stringify({ mc: mcs[0], mcs, n: e.n ?? 0 });
        askOpt10(state, player, source, { why: 'unlY23', options: ['Non pagare', ...mcs.map((mc) => `Paga (${whatOf(mc)})`)], min: 1, max: 1, ai: [1] }, `paghi ${mcs.map(whatOf).join(' oppure ')} per evitare l'effetto?`);
        return true;
      }
      const good = mcs.find((mc) => { const heavy = mc.cost17?.some((c) => c.k === 'sac' || c.k === 'bounce' || c.k === 'exileYou' || c.k === 'sacSelf'); return (!mc.life || p.life - mc.life >= 10) && !heavy; });
      if (good) { payMay17(state, player, source, good); SKIP19 = Number(e.n ?? 0); }
      return true;
    }
    case 'revDisc23': {
      const q = target?.kind === 'player' ? state.players[target.id] : undefined;
      if (!q || !q.hand.length) return true;
      const n = Math.max(0, e.n ?? 1);
      if (!n) return true;
      bag(source).rd23 = JSON.stringify({ q: q.id, c: player });
      if (q.hand.length <= n) { revDisc23b(state, player, source, q.hand.map((o) => o.id)); return true; }
      const ord = [...q.hand].sort((a, b) => cmcOf(a) - cmcOf(b));
      pickCards11(state, q.id, source, 'rdA23', ord, `quali ${n} carte della mano riveli? (${state.players[player].name} ne sceglierà una da farti scartare)`, n, n, [...Array(n).keys()]);
      return true;
    }
    case 'tgtIf23': {
      const d = JSON.parse(String(e.s)) as { a: string; op?: string; v?: number; c?: string; sp?: string };
      const t = target ?? item?.targets?.[0];
      const pm = t?.kind === 'perm' ? findPerm(state, t.id) : undefined;
      const o = pm?.obj ?? (t?.kind === 'stack' ? state.stack.find((y) => y.id === t.id)?.source : undefined);
      if (!o) return true;
      let ok = true;
      if (d.a === 'spec') ok = castSpec16(o, String(d.sp));
      else if (d.a === 'ctr') ok = !!pm && (d.sp === '+1/+1' ? (pm.counters ?? 0) > 0 : d.sp === '-1/-1' ? (pm.counters ?? 0) < 0 : (pm.named?.[String(d.sp)] ?? 0) > 0);
      else if (d.a === 'kw') ok = !!pm && hasKw(pm.obj, d.sp as Keyword);
      else {
        const v = d.a === 'mv' ? cmcOf(o) : pm ? (d.a === 'pow' ? power(pm) : toughness(pm)) : Number(d.a === 'pow' ? o.card.power : o.card.toughness) || 0;
        const w = d.c ? evalCount(state, player, d.c) : Number(d.v ?? 0);
        ok = d.op === 'le' ? v <= w : d.op === 'ge' ? v >= w : d.op === 'lt' ? v < w : d.op === 'gt' ? v > w : v === w;
      }
      if (!ok) { SKIP19 = Number(e.n ?? 0); log(state, `${nm(state, o)} non soddisfa la condizione: nessun effetto.`, player); }
      return true;
    }
    case 'mvX23': {
      const t = item?.targets?.[0];
      const cw = (e as { x26?: string }).x26;
      const x = cw ? evalCount(state, player, cw) : item?.x ?? 0;
      const o = t?.kind === 'perm' ? findPerm(state, t.id)?.obj : t?.kind === 'stack' ? state.stack.find((y) => y.id === t.id)?.source : undefined;
      if (!o) return true;
      const v = cmcOf(o);
      if (e.s === 'eq' ? v !== x : e.s === 'less' ? v > x : v < x) { SKIP19 = Number(e.n ?? 0); log(state, `${nm(state, o)} non ha il valore di mana richiesto (X = ${x}).`, player); }
      return true;
    }
    case 'eachOpp23': {
      const d = JSON.parse(String(e.s)) as { sp: string; v: string; min: number; fetch?: string };
      const opps = opponents(state, player).filter((q) => !q.lost).map((q) => q.id);
      const cands = state.battlefield.filter((x) => opps.includes(x.controller) && castSpec16(x.obj, d.sp));
      if (!cands.length) return true;
      bag(source).eo23 = d.v;
      bag(source).eo23f = d.fetch ?? '';
      const n = new Set(cands.map((x) => x.controller)).size;
      if (state.players[player].isHuman) {
        pickPerms11(state, player, source, 'eachOpp23', cands, `scegli al massimo un permanente per ogni avversario (${d.v === 'destroy' ? 'distruggi' : d.v === 'exile' ? 'esilia' : d.v === 'tap' ? 'TAPpa' : d.v === 'goad' ? 'provoca' : d.v === 'return' ? 'fai tornare in mano' : 'prendi il controllo'})`, d.min ? n : 0, n);
        return true;
      }
      const picks: Permanent[] = [];
      for (const pid of opps) { const best = [...cands.filter((x) => x.controller === pid)].sort((a, b) => permValue0(b) - permValue0(a))[0]; if (best) picks.push(best); }
      eachOpp23(state, player, source, picks);
      return true;
    }
    case 'nxtDisc23': {
      const s23 = st11(state);
      ((s23.nd23 ??= []) as { p: PlayerId; turn: number; spec: string; n: number; all?: boolean }[]).push({ p: player, turn: state.turn, spec: String(e.s ?? ''), n: Math.max(0, e.n ?? 1), ...(e.m === 1 && { all: true }) });
      log(state, `${state.players[player].name}: ${e.m === 1 ? 'le magie' : 'la prossima magia'} di questo turno ${e.m === 1 ? 'costano' : 'costa'} {${Math.max(0, e.n ?? 1)}} in meno.`, player);
      return true;
    }
    case 'destSelf23': {
      const x = findPerm(state, source.id);
      if (x) destroy(state, x);
      return true;
    }
    case 'selfHand23': {
      const x = findPerm(state, source.id);
      if (x) { removePermanent(state, x, 'hand'); return true; }
      const owner = state.players[source.owner];
      for (const z of [owner.graveyard, owner.exile]) {
        const i = z.indexOf(source);
        if (i < 0) continue;
        z.splice(i, 1);
        owner.hand.push(source);
        log(state, `${source.card.name} torna in mano a ${owner.name}.`, player);
        break;
      }
      return true;
    }
    case 'prep20': {
      const x = e.target ? (target?.kind === 'perm' ? findPerm(state, target.id) : undefined) : findPerm(state, source.id);
      if (x && !x.prepared) prepare(state, x);
      return true;
    }
    case 'none20':
      return true;
    case 'srchLG20': {
      const p = state.players[player];
      const cs = [...p.library, ...p.graveyard].filter((o) => o.card.name === e.s);
      if (!cs.length) {
        shuffle16(state, p.library);
        return true;
      }
      pickCards11(state, player, source, 'srchLG20', cs, `cerchi ${e.s} nel grimorio o nel cimitero?`, 0, 1, [0]);
      return true;
    }
    case 'later20': {
      if (e.m === 2 && newTokens28(state).length) {
        // "Exile that token at …": le pedine appena create, non questo permanente.
        const [act, when] = String(e.s).split('|');
        const k = when === 'eoc' ? 'eoc17' : 'end17';
        const s = st11(state);
        s[k] = [...((s[k] ?? []) as unknown[]), ...newTokens28(state).map((y) => ({ id: y.obj.id, act, player: when === 'eoc' ? player : state.active }))];
        return true;
      }
      const x = e.m === 1 ? findPerm(state, source.id) : subj17(state, source, item, false) ?? newest29(state, source) ?? subj17(state, source, item, true);
      if (!x) return true;
      const s = st11(state);
      const [act, when] = String(e.s).split('|');
      if (when === 'eoc') s.eoc17 = [...((s.eoc17 ?? []) as unknown[]), { id: x.obj.id, act, player }];
      else s.end17 = [...((s.end17 ?? []) as unknown[]), { id: x.obj.id, act, player: state.active }];
      return true;
    }
    case 'kwPerm20': {
      const x = subj17(state, source, item, false) ?? newest29(state, source) ?? subj17(state, source, item, true);
      if (x) x.permKw = [...(x.permKw ?? []), e.s as Keyword];
      return true;
    }
    case 'noLand20':
      if (target?.kind === 'player') {
        st11(state)[`noLand20:${target.id}`] = state.turn;
        log(state, `${state.players[target.id].name} non può giocare terre in questo turno.`, player);
      }
      return true;
    case 'noDef20': {
      const x = e.m === 2 ? subj17(state, source, item, true) : findPerm(state, source.id);
      if (x) (x.x11 ??= {}).noDef20 = e.s === 'eot' ? state.turn : 1e9;
      return true;
    }
    case 'col20': {
      const x = e.target ? (target?.kind === 'perm' ? findPerm(state, target.id) : undefined) : e.m === 2 ? subj17(state, source, item, true) : findPerm(state, source.id);
      if (!x) return true;
      const k = String(e.s);
      const b = (x.obj.x11 ??= {});
      if (k === 'col') {
        const names = ['Bianco', 'Blu', 'Nero', 'Rosso', 'Verde'];
        askOpt10(state, player, source, { why: 'col20', options: names, min: 1, max: 1, ai: [0], ids: [x.obj.id] }, `di che colore diventa ${x.obj.card.name}?`);
        return true;
      }
      if (k === 'sub') {
        const types = new Set<string>();
        for (const q of Object.values(state.players)) for (const o of [...q.hand, ...q.graveyard, ...q.library, ...q.commandZone]) if (/\bCreature\b/.test(o.card.typeLine)) for (const w of (o.card.typeLine.split(' // ')[0].split(/[—-]/)[1] ?? '').trim().split(/\s+/).filter(Boolean)) types.add(w);
        for (const y of state.battlefield) if (isCreature(y.obj)) for (const w of (y.obj.card.typeLine.split(' // ')[0].split(/[—-]/)[1] ?? '').trim().split(/\s+/).filter(Boolean)) types.add(w);
        const opts = [...types].sort();
        if (!opts.length) return true;
        askOpt10(state, player, source, { why: 'sub20', options: opts, min: 1, max: 1, ai: [0], ids: [x.obj.id] }, `che tipo di creatura diventa ${x.obj.card.name}?`);
        return true;
      }
      b.col20 = k === 'colorless' ? '' : ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[k] ?? '';
      log(state, `${nm(state, x.obj)} diventa ${k === 'colorless' ? 'incolore' : k} fino alla fine del turno.`, player);
      return true;
    }
    case 'life20': {
      const ps = e.m === 1 ? [player] : e.m === 3 ? state.players.map((q) => q.id) : target?.kind === 'player' ? [target.id as PlayerId] : [];
      for (const pid of ps) {
        const q = state.players[pid];
        if (q.lost) continue;
        q.life = e.n ?? 0;
        log(state, `I punti vita di ${q.name} diventano ${q.life}.`, player);
      }
      return true;
    }
    case 'blkX20': {
      const x = e.target ? (target?.kind === 'perm' ? findPerm(state, target.id) : undefined) : findPerm(state, source.id);
      if (!x) return true;
      const b = bag(x);
      b.blkX20 = (b.blkX20t === state.turn ? Number(b.blkX20 ?? 0) : 0) + (e.n ?? 1);
      b.blkX20t = state.turn;
      return true;
    }
    case 'ctr20': {
      const x = e.target ? (target?.kind === 'perm' ? findPerm(state, target.id) : undefined) : e.m === 2 ? subj17(state, source, item, true) : findPerm(state, source.id);
      if (!x) return true;
      const k = String(e.s);
      const n = k === '+1/+1' || k === '-1/-1' ? e.n ?? 1 : counters29(state, x, k, e.n ?? 1, player);
      if (k === '+1/+1') addPlusCounters(state, x, n);
      else if (k === '-1/-1') minus28(state, x, n, player);
      else if (k === 'shield') bag(x).shield15 = Number(x.x11?.shield15 ?? 0) + n;
      else {
        (x.named ??= {})[k] = (x.named[k] ?? 0) + n;
        if (['flying', 'first strike', 'double strike', 'deathtouch', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'trample', 'vigilance', 'haste'].includes(k)) x.permKw = [...(x.permKw ?? []), k as Keyword];
      }
      refreshAttachments(state);
      log(state, `${nm(state, x.obj)} riceve ${n} segnalin${n === 1 ? 'o' : 'i'} ${k}.`, player);
      return true;
    }
    case 'noCd20': {
      const x = findPerm(state, source.id);
      if (x) (x.x11 ??= {}).noCombatDmg = state.turn;
      return true;
    }
    case 'minusAtt20': {
      const x = host16(state, source);
      if (x) {
        minus28(state, x, e.n ?? 1, player);
        refreshAttachments(state);
      }
      return true;
    }
    case 'retOther20': {
      const cands = state.battlefield.filter((x) => x.controller === player && (e.m !== 1 || x.obj.id !== source.id) && castSpec16(x.obj, String(e.s)));
      if (!cands.length) return true;
      const sorted = [...cands].sort((a, b) => permValue0(a) - permValue0(b));
      pickPerms11(state, player, source, 'retOther20', sorted, 'quale permanente fai tornare in mano?', 1, 1, [0]);
      return true;
    }
    case 'graveSelf20': {
      const owner = state.players[source.owner];
      const i = owner.graveyard.indexOf(source);
      if (i < 0) return true;
      owner.graveyard.splice(i, 1);
      const x = enterBattlefield(state, source, e.s === 'you' ? player : owner.id);
      if (e.m === 1) x.tapped = true;
      if (e.n) addPlusCounters(state, x, e.n);
      log(state, `${source.card.name} torna sul campo.`, player);
      return true;
    }
    case 'last20': {
      const l = LAST16;
      if (!l || (l.kind === 'perm' && !findPerm(state, l.id)) || (l.kind === 'player' && state.players[l.id].lost)) return true;
      resolveEffects(state, player, source, e.inner ?? [], [l], item);
      return true;
    }
    case 'shufLib20': {
      if (target?.kind === 'player') shuffle16(state, state.players[target.id].library);
      return true;
    }
    case 'discHand19': {
      const p = state.players[player];
      for (const o of [...p.hand]) discardObj(state, player, o);
      log(state, `${p.name} scarta la mano.`, player);
      return true;
    }
    case 'randDisc19': {
      if (target?.kind !== 'player') return true;
      const v = state.players[target.id];
      const r = rng(state);
      for (let i = 0; i < (e.n ?? 1) && v.hand.length; i++) {
        const o = v.hand[Math.floor(r.next() * v.hand.length)];
        log(state, `${v.name} scarta a caso ${o.card.name}.`, target.id);
        discardObj(state, target.id, o);
      }
      saveRng(state, r);
      return true;
    }
    case 'rmCtr19': {
      const x = d.w === 'self' ? findPerm(state, source.id) : d.w === 'host' ? findPerm(state, findPerm(state, source.id)?.attachedTo ?? -1) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (!x) return true;
      const n = Number(d.n) < 0 ? Infinity : Number(d.n);
      const k = String(d.k);
      if (k === '+1/+1') x.counters = Math.max(0, (x.counters ?? 0) - n);
      else if (k === '-1/-1') x.counters = Math.min(0, (x.counters ?? 0) + n);
      else if (k === 'loyalty') x.loyalty = Math.max(0, (x.loyalty ?? 0) - n);
      else if (x.named?.[k]) x.named[k] = Math.max(0, x.named[k] - n);
      if (!Number.isFinite(x.counters ?? 0)) x.counters = 0;
      log(state, `Tolti segnalini ${k} da ${nm(state, x.obj)}.`, player);
      return true;
    }
    case 'noGain19': {
      const who = e.s === 'all' ? alivePlayers(state).map((x) => x.id) : e.s === 'opp' ? opponents(state, player).map((x) => x.id) : target?.kind === 'player' ? [target.id] : [];
      for (const w of who) st11(state)[`noGain19:${w}`] = state.turn;
      return true;
    }
    case 'shufSelf19': {
      const owner = state.players[source.owner];
      const x = findPerm(state, source.id);
      if (x) removePermanent(state, x, 'hand');
      for (const zone of [owner.hand, owner.graveyard, owner.exile]) {
        const i = zone.findIndex((o) => o.id === source.id);
        if (i < 0) continue;
        const [o] = zone.splice(i, 1);
        if (!o.token && !o.isToken) owner.library.push(o);
        shuffle16(state, owner.library);
        log(state, `${o.card.name} viene rimescolata nel grimorio di ${owner.name}.`, owner.id);
        break;
      }
      return true;
    }
    case 'mustBlock19': {
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (x) bag(x).mb19 = JSON.stringify({ t: state.turn, a: e.s === 'self' ? source.id : undefined });
      return true;
    }
    case 'mbb19':
    case 'lure19': {
      const x = target?.kind === 'perm' ? findPerm(state, target.id) : e.target ? undefined : findPerm(state, source.id);
      if (x) bag(x)[e.id] = state.turn;
      return true;
    }
    case 'blank22': {
      const x = e.m === 1 ? findPerm(state, source.id) : e.m === 2 ? subj17(state, source, item, false) : target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
      if (x) { bag(x).blank22 = state.turn; log(state, `${nm(state, x.obj)} perde tutte le abilità fino a fine turno.`, player); }
      return true;
    }
    case 'sameT22': {
      if (!LAST16 || (LAST16.kind === 'perm' && !findPerm(state, LAST16.id))) return true;
      resolveEffects(state, player, source, e.inner ?? [], (e.inner ?? []).map(() => LAST16!), item);
      return true;
    }
    case 'asP22': {
      if (target?.kind !== 'player' || state.players[target.id].lost) return true;
      resolveEffects(state, target.id, source, e.inner ?? [], [], item);
      return true;
    }
    case 'loseEx23': {
      const b = bag(state.players[player]);
      b.le23 = Number(b.le23 ?? 0) + 1;
      return true;
    }
    case 'loseGame22': {
      const q = state.players[player];
      q.life = Math.min(q.life, 0);
      log(state, `${q.name} perde la partita.`, player);
      checkStateBased(state);
      return true;
    }
    case 'lifeBe22': {
      const q = state.players[player];
      const d = Number(e.n ?? 0) - q.life;
      q.life = Number(e.n ?? 0);
      log(state, `${q.name}: i punti vita diventano ${q.life}.`, player);
      if (d < 0) lifeLost(state, player);
      return true;
    }
    case 'snap23': bag(source).snap23 = snap23(state); delete bag(source).did22; return true;
    case 'snapDid23': if (bag(source).snap23 !== snap23(state)) bag(source).did22 = 1; return true;
    case 'clrDid22': delete bag(source).did22; return true;
    case 'did22': bag(source).did22 = 1; return true;
    case 'ifDid22': { if (!bag(source).did22) SKIP19 = Number(e.n ?? 0); if (!e.m) delete bag(source).did22; return true; }
    case 'ent23': { ENT23 = e.s ? { ...(JSON.parse(String(e.s)) as { k: string; n: number }), src: source.id } : undefined; return true; }
    case 'ifNot23': { if (bag(source).did22) SKIP19 = Number(e.n ?? 0); delete bag(source).did22; return true; }
    case 'instN22': {
      const perm = findPerm(state, source.id) ?? { obj: source, controller: player };
      if (gate9Open(state, player, String(e.s), perm)) INSTN22 = Number(e.n);
      return true;
    }
    case 'instA22': {
      const perm = findPerm(state, source.id) ?? { obj: source, controller: player };
      if (gate9Open(state, player, String(e.s), perm)) SKIP19 = Number(e.n);
      return true;
    }
    case 'instB22': {
      const perm = findPerm(state, source.id) ?? { obj: source, controller: player };
      if (!gate9Open(state, player, String(e.s), perm)) SKIP19 = Number(e.n);
      return true;
    }
    case 'if19': {
      const perm = findPerm(state, source.id) ?? { obj: source, controller: player };
      if (String(d.s).startsWith('resN23:')) { const b = bag(source); const pv = b.resN23 as { t: number; n: number } | undefined; b.resN23 = { t: state.turn, n: pv?.t === state.turn ? pv.n + 1 : 1 }; }
      // "Otherwise": vale l'esito di prima, anche se il primo ramo ha cambiato le cose (un segnalino in più, per esempio).
      const code = String(d.s);
      const el = IF28 && IF28.i === ITEM21?.id && IF28.p === player && code === `not22:${IF28.s}`;
      const open = el ? !IF28!.r : gate9Open(state, player, code, perm);
      IF28 = el ? undefined : { i: ITEM21?.id, p: player, s: code, r: open };
      if (!open) SKIP19 = Number(d.k);
      return true;
    }
  }
  return false;
}

type Shield19 = Prev19 & { turn?: number; ctl: PlayerId; self: number; tgt?: number; host?: number; once20?: boolean };
/** Ondata 19: scudi di prevenzione (effetti di questo turno e permanenti). */
function prevent19(state: GameState, source: CardObject, target: TargetRef, n: number): number {
  const s = st11(state);
  const list = ((s.prev19 ?? []) as Shield19[]).filter((x) => x.turn === state.turn && (x.n === undefined || x.n > 0));
  if ((s.prev19 ?? []).length !== list.length) s.prev19 = list;
  const all: Shield19[] = [...list];
  for (const w of state.battlefield) {
    const f = F15(w.obj)?.prevS19;
    if (!f || w.obj.faceDown) continue;
    for (const pv of JSON.parse(String(f)) as Prev19[]) all.push({ ...pv, ctl: w.controller, self: w.obj.id, host: w.attachedTo });
  }
  if (!all.length) return n;
  const tp = target.kind === 'perm' ? findPerm(state, target.id) : undefined;
  const srcPerm = findPerm(state, source.id);
  for (const sh of all) {
    if (sh.kind === 'combat' && !COMBAT_DMG) continue;
    if (sh.kind === 'noncombat' && COMBAT_DMG) continue;
    // Chi riceve il danno.
    const w = sh.who;
    let ok = false;
    if (sh.both20) {
      const x = w === 'self' ? sh.self : w === 'host' ? sh.host : sh.tgt;
      if (x === undefined || !((target.kind === 'perm' && target.id === x) || source.id === x)) continue;
      ok = true;
    } else if (w === 'any') ok = true;
    else if (w === 'players') ok = target.kind === 'player';
    else if (w === 'you') ok = target.kind === 'player' && target.id === sh.ctl;
    else if (w === 'self') ok = target.kind === 'perm' && target.id === sh.self;
    else if (w === 'host') ok = target.kind === 'perm' && target.id === sh.host;
    else if (w === 'target') ok = target.kind === 'perm' && target.id === sh.tgt;
    else if (w.startsWith('youAnd:')) ok = (target.kind === 'player' && target.id === sh.ctl) || (!!tp && specMatches(tp, filterSpec(w.slice(7)), sh.ctl, findPerm(state, sh.self)?.obj));
    else if (w.startsWith('spec:')) ok = !!tp && specMatches(tp, filterSpec(w.slice(5)), sh.ctl, findPerm(state, sh.self)?.obj);
    if (!ok) continue;
    // Da chi viene.
    if (sh.by && !sh.both20) {
      if (sh.by === '@self' && source.id !== sh.self) continue;
      if (sh.by === '@host' && source.id !== sh.host) continue;
      if (sh.by === '@target' && source.id !== sh.tgt) continue;
      if (sh.by.startsWith('@col:') && !colorsOf(source).includes(sh.by.slice(5) as Color)) continue;
      if (sh.by === '@opp' && (srcPerm?.controller ?? source.owner) === sh.ctl) continue;
      if (sh.by.startsWith('#') && source.id !== Number(sh.by.slice(1))) continue;
      if (!sh.by.startsWith('@') && !sh.by.startsWith('#')) {
        if (srcPerm ? !specMatches(srcPerm, filterSpec(sh.by), sh.ctl) : !castSpec16(source, sh.by)) continue;
      }
    }
    if (sh.n !== undefined) {
      const stop = Math.min(sh.n, n);
      sh.n -= stop;
      n -= stop;
      log(state, `Vengono prevenuti ${stop} danni di ${nm(state, source)}.`);
      if (sh.gl23 && stop > 0) gainLife(state, sh.ctl, stop);
      if (n <= 0) return 0;
      continue;
    }
    log(state, `Il danno di ${nm(state, source)} viene prevenuto.`);
    if (sh.gl23 && n > 0) gainLife(state, sh.ctl, n);
    if (sh.once20) sh.n = 0;
    return 0;
  }
  return n;
}

/** Ondata 19: un permanente fa parte del gruppo descritto ("other artifact creatures you control with a +1/+1 counter on them")? */
function group19(state: GameState, x: Permanent, g: Record<string, string>, player: PlayerId, source: CardObject): boolean {
  if (g.who === 'you' && x.controller !== player) return false;
  if (g.who === 'opp' && x.controller === player) return false;
  if (g.other && x.obj.id === source.id) return false;
  if (g.kw && !hasKw(x.obj, g.kw as Keyword)) return false;
  if (g.nokw && hasKw(x.obj, g.nokw as Keyword)) return false;
  if (g.st === 'tapped' && !x.tapped) return false;
  if (g.st === 'untapped' && x.tapped) return false;
  if (g.st === 'attacking' && !state.attacks.some((a) => a.attacker === x.obj.id)) return false;
  if (g.st === 'blocking' && !state.blocks.some((b) => b.blocker === x.obj.id)) return false;
  if (g.ctr) {
    const n = g.ctr === '+1/+1' ? (x.counters ?? 0) : g.ctr === '-1/-1' ? -(x.counters ?? 0) : x.named?.[g.ctr] ?? 0;
    if (n <= 0) return false;
  }
  if (!/\b(creature|land|artifact|enchantment|planeswalker|permanent|battle)\b/.test(g.body) && /^[A-Z]/.test(g.body) && !isCreature(x.obj) && !hasSubtype(x.obj, g.body)) return false;
  return castSpec16(x.obj, g.body);
}

/** Ondata 19: bersagli delle contromagie descritte ("Counter target activated ability", "Counter target black spell that targets a creature you control"). */
function counter19Ok(state: GameState, player: PlayerId, it: StackItem, filter: string): boolean {
  if (filter.startsWith('sp19:{"k29"')) { ctSource29(LT_SRC17); return !cantBeCountered(state, it) && counter29Ok(state, player, it, filter.slice(5)); }
  if (filter.startsWith('ab19:')) {
    const k = filter.slice(5);
    if (it.choice || it.contLast || it.madness) return false;
    if (it.kind === 'spell') return k === 'all' && !scriptFor(it.source.card).uncounterable && !cantBeCountered(state, it);
    if (it.kind === 'ability') return k !== 'trig';
    return k !== 'act';
  }
  if (it.kind !== 'spell' || scriptFor(it.source.card).uncounterable || cantBeCountered(state, it)) return false;
  const f = JSON.parse(filter.slice(5)) as { sp: string; mv?: number; cmp?: string; tg?: string; x21?: string };
  if (f.sp && !f.sp.split(/ or (?!greater\b|less\b)/).some((a) => castSpec16(it.source, a))) return false;
  if (f.x21 === "you don't control" && it.controller === player) return false;
  if (f.x21 === 'cast from a graveyard' && bag(it.source).from21 !== 'gy') return false;
  if (f.x21 === 'if it was kicked' && !it.source.kicked) return false;
  if (f.tg === 'a player' && !(it.targets ?? []).some((t) => t.kind === 'player')) return false;
  if (f.tg && /^you or a /.test(f.tg) && (it.targets ?? []).some((t) => t.kind === 'player' && t.id === player)) return true;
  if (f.tg === 'a player') return true;
  if (f.mv !== undefined && (f.cmp === 'less' ? cmcOf(it.source) > f.mv : cmcOf(it.source) < f.mv)) return false;
  if (f.tg) {
    const ts = it.targets ?? [];
    const ok = ts.some((t) => {
      if (f.tg === 'you') return t.kind === 'player' && t.id === player;
      if (t.kind !== 'perm') return false;
      const x = findPerm(state, t.id);
      if (!x) return false;
      if (/you control/.test(f.tg!) && x.controller !== player) return false;
      const body = f.tg!.replace(/ you control$/, '').replace(/s$/, '').replace(/^you or a /, '');
      return body === 'permanent' || body.split(/ or (?!greater\b|less\b)/).some((b) => castSpec16(x.obj, b));
    });
    if (!ok) return false;
  }
  return true;
}

/** Ondata 20: sistema le carte guardate da dig17 (prese e resto). */
function resolveDig20(state: GameState, player: number, src: CardObject, chosenIds: number[]): void {
    const d = src.x11?.dig17 as unknown as { top: number[]; d: string; rest: string } | undefined;
    const p = state.players[player];
    if (!d) return;
    let chosen = chosenIds.filter((id) => d.top.includes(id));
    const each = (d as { each?: string[] }).each;
    if (each) {
      // "a creature card and/or a land card": al massimo una carta per ciascun tipo.
      const used = new Set<number>();
      chosen = chosen.filter((id) => {
        const o = p.library.find((c) => c.id === id);
        const k = o ? each.findIndex((sp, i) => !used.has(i) && castSpec16(o, sp)) : -1;
        if (k < 0) return false;
        used.add(k);
        return true;
      });
    }
    const top = d.top.map((id) => p.library.find((o) => o.id === id)).filter((o): o is CardObject => !!o);
    for (const o of top) p.library.splice(p.library.indexOf(o), 1);
    const taken = top.filter((o) => chosen.includes(o.id));
    const others = top.filter((o) => !chosen.includes(o.id));
    for (const o of taken) {
      if (d.d === 'hand') p.hand.push(o);
      else if (d.d === 'grave') p.graveyard.push(o);
      else if (d.d === 'exile') p.exile.push(o);
      else if (d.d === 'top') p.library.unshift(o);
      else {
        const x = enterBattlefield(state, o, player);
        if (d.d === 'bfT' || d.d === 'bfTA') x.tapped = true;
        if (d.d === 'bfTA' && state.active === player) {
          const a = state.attacks.find((y) => y.attacker === src.id) ?? state.attacks.find((y) => findPerm(state, y.attacker)?.controller === player);
          const def = a?.defender ?? opponents(state, player)[0]?.id;
          if (def !== undefined) state.attacks.push({ attacker: x.obj.id, defender: def, ...(a?.planeswalker !== undefined && { planeswalker: a.planeswalker }) });
        }
      }
    }
    if (d.rest === 'grave') p.graveyard.push(...others);
    else if (d.rest === 'exile') p.exile.push(...others);
    else if (d.rest === 'hand') p.hand.push(...others);
    else if (d.rest === 'top') p.library.unshift(...others);
    else {
      const r = rng(state);
      r.shuffle(others);
      saveRng(state, r);
      p.library.push(...others);
    }
    if (taken.length) log(state, `${p.name} prende ${taken.map((o) => o.card.name).join(', ')}.`, player);
    delete src.x11!.dig17;
}

// Ondata 20: le abilità di mana con "Activate only if …" usano le stesse condizioni degli inneschi.
setManaGate20((state, player, code, perm) => gate9Open(state, player, code, perm));
setNoAct21((state, perm) => noAct21(state, perm, true) || noAct30(state, perm, perm.controller, true));
setLandType21((state, perm) => landType21(state, perm));

/** Ondata 20: "Whenever enchanted creature/land becomes tapped". */
function tapped20(state: GameState, perm: Permanent) {
  notePerm(state, 'tap', perm, { q: ITEM21 && IN_RES21 ? ITEM21.controller : perm.controller });
  fireWatchers(state, 'permTapped23', perm);
  fireTriggers(state, 'enchTapped20', state.battlefield.filter((a) => a.attachedTo === perm.obj.id && (hasSubtype(a.obj, 'Aura') || hasSubtype(a.obj, 'Equipment'))));
}

/** Ondata 20: valore di mana totale dei permanenti contati da una descrizione "perm|…". */
function mv20(state: GameState, player: PlayerId, k: string): number {
  const [, other, where, spec, kw] = k.split('|');
  return state.battlefield.filter((x) => {
    if (where === 'you control' && x.controller !== player) return false;
    if (other && SRC17 && x.obj.id === SRC17.id) return false;
    if (kw && !hasKw(x.obj, kw as Keyword)) return false;
    return castSpec16(x.obj, spec);
  }).reduce((t, x) => t + (x.obj.token ? 0 : x.obj.card.cmc), 0);
}

let THP20: PlayerId | undefined;

// ————— Ondata 21: tipi di terra base imposti —————
let LT_BUSY21 = 0;
/** Il tipo di terra base imposto a una terra (Spreading Seas, Blood Moon, Dream Thrush…), o undefined. */
export function landType21(state: GameState, perm: Permanent): string | undefined {
  if (!isLand(perm.obj)) return undefined;
  LT_BUSY21++;
  try {
    const own = perm.obj.x11?.lt21 ? (JSON.parse(String(perm.obj.x11.lt21)) as { t: string; turn: number }) : undefined;
    if (own && (own.turn === -1 || own.turn === state.turn)) return own.t;
    for (const a of state.battlefield) {
      if (a.attachedTo !== perm.obj.id || a.obj.faceDown) continue;
      const t = scriptFor(a.obj.card).encLand21;
      if (t) return t;
    }
    for (const w of state.battlefield) {
      if (w.obj.faceDown) continue;
      const r = scriptFor(w.obj.card).ltAll21;
      if (r && permSpec18(perm, r.spec)) return r.t;
    }
    return undefined;
  } finally {
    LT_BUSY21--;
  }
}

/** Ondata 21: "doesn't untap … for as long as ~ remains tapped / you control ~", segnalini di esaurimento. */
function lockUntap21(state: GameState, perm: Permanent): boolean {
  const c = scriptFor(perm.obj.card).noUntapCtr21;
  if (c && !perm.obj.faceDown && (perm.named?.[c] ?? 0) > 0) return true;
  const raw = perm.obj.x11?.lock21;
  if (!raw) return false;
  const l = JSON.parse(String(raw)) as { src: number; k: string; ctl: PlayerId };
  const src = findPerm(state, l.src);
  const on = !!src && (l.k === 'tapped' ? src.tapped && src.controller === l.ctl : src.controller === l.ctl);
  if (!on) delete perm.obj.x11!.lock21;
  return on;
}

/** Ondata 21: "Whenever an opponent is dealt noncombat damage", "Whenever a source an opponent controls deals damage to you". */
function plDealt21(state: GameState, srcObj: CardObject, srcCtl: PlayerId, pid: PlayerId) {
  for (const x of state.battlefield) {
    if (x.obj.token || x.obj.faceDown) continue;
    for (const t of scriptFor(x.obj.card).triggers) {
      if (t.event !== 'plDealt21') continue;
      const d = t.filter?.w16?.pd21;
      if (!d) continue;
      if (d.who !== 'any' && (d.who === 'you' ? pid !== x.controller : pid === x.controller)) continue;
      if (d.combat !== undefined && d.combat !== !!COMBAT_DMG) continue;
      if (d.src && (d.src === 'you') !== (srcCtl === x.controller)) continue;
      if (d.cr && !(findPerm(state, srcObj.id) && isCreature(srcObj))) continue;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), subjectPlayer: pid, amount: AMT17, ...(!t.supported && { unsupported: true }) });
    }
  }
}

/** Ondata 21: "all'inizio della tua seconda fase principale" e "di ogni fase principale postcombattimento". */
function main2_21(state: GameState) {
  tick30(state, 'eoc');
  tick29(state, 'main2');
  fireTriggers(state, 'main2_21', state.battlefield.filter((x) => x.controller === state.active));
  fireTriggers(state, 'anyMain2_21', [...state.battlefield], undefined, state.active);
}

const UNT21: Permanent[] = [];
let COIN21 = 0;
let XPAY21: number | undefined;
let DIG21 = 0;

/** Ondata 21: sposta la carta in cima al grimorio dove dice top21. */
function top21Do(state: GameState, player: PlayerId, o: CardObject, k: string) {
  const p = state.players[player];
  if (p.library[0] !== o || k === 'none') return;
  if (k === 'draw') {
    drawCards(state, player, 1);
    return;
  }
  p.library.shift();
  if (k === 'hand') p.hand.push(o);
  else if (k === 'grave') p.graveyard.push(o);
  else if (k === 'bottom') p.library.push(o);
  else {
    const x = enterBattlefield(state, o, player);
    if (k === 'bfT') x.tapped = true;
  }
  log(state, `${o.card.name}: ${({ hand: 'in mano', grave: 'nel cimitero', bottom: 'in fondo al grimorio', bf: 'sul campo', bfT: 'sul campo TAPpata' } as Record<string, string>)[k] ?? k}.`, player);
}

/** Ondata 21: il danno da combattimento che assegna (forza, o costituzione se un effetto lo dice). */
function cdPow21(state: GameState, x: Permanent): number {
  for (const w of state.battlefield) {
    if (w.obj.token && !w.obj.card.oracleText) continue;
    const k = scriptFor(w.obj.card).tDmg21;
    if (!k) continue;
    const ok =
      k === 'all' ||
      (k === 'you' && w.controller === x.controller) ||
      (k === 'yourTurn' && state.active === w.controller) ||
      (k === 'tgp' && w.controller === x.controller && toughness(x) > power(x)) ||
      (k === 'def' && w.controller === x.controller && hasKw(x.obj, 'defender')) ||
      (k === 'self' && w === x) ||
      (k === 'ench' && w.attachedTo === x.obj.id);
    if (ok) return Math.max(0, toughness(x));
  }
  if (power(x) < 0 && posPow312(x)) return -power(x);
  return power(x);
}
let NT21 = -1;

let ITEM21: StackItem | undefined;
/** Ondata 21: danno inflitto dalla fonte mentre si risolve l'oggetto corrente ("the damage dealt this way"). */
let DL21: { item?: number; src: number; n: number } | undefined;
/** Ondata 21: numeri riferiti all'oggetto dell'evento ("its power", "that spell's mana value", "the sacrificed creature's power"). */
/** Ondata 22: l'oggetto a cui si riferisce "it" nella risoluzione (soggetto dell'evento, bersaglio o ultimo oggetto toccato). */
function obj22(state: GameState): CardObject | undefined {
  const tg = ITEM21?.targets?.find((t) => t.kind === 'perm' || t.kind === 'stack');
  const id = ITEM21?.subject !== undefined && ITEM21.subject !== ITEM21.source.id ? ITEM21.subject : tg?.id ?? (LAST16?.kind === 'perm' || LAST16?.kind === 'stack' ? LAST16.id : undefined);
  if (id === undefined) return undefined;
  const st = state.stack.find((i) => i.id === id || i.source.id === id);
  if (st) return st.source;
  const x = findPerm(state, id);
  if (x) return x.obj;
  for (const q of state.players) for (const z of [q.graveyard, q.exile, q.hand, q.library.slice(0, 10)]) { const o = z.find((y) => y.id === id); if (o) return o; }
  return undefined;
}

/** Ondata 22: conteggi semplici. */
/** Ondata 22: radiazioni all'inizio della prima fase principale: macina N, perde 1 vita e un segnalino per ogni carta non terra. */
function rad22(state: GameState, pid: PlayerId) {
  const q = state.players[pid];
  const b = q.x11 as Record<string, unknown> | undefined;
  const n = Number(b?.rad22 ?? 0);
  if (!b || n <= 0 || q.lost) return;
  const milled = millCards(state, q, n);
  const k = milled.filter((o) => !isLand(o)).length;
  b.rad22 = n - k;
  log(state, `Radiazioni: ${q.name} macina ${milled.length} carte, perde ${k} punti vita e ${k} segnalini.`, pid);
  if (radGain31(state, pid, k)) return;
  loseLife(state, pid, k);
}
/** Ondata 22: la creatura di cui si contano i bloccanti (soggetto dell'innesco, ospite o la carta). */
function blkSubj22(state: GameState, source: CardObject, item?: StackItem): number {
  if (item?.subject !== undefined && state.blocks.some((b) => b.attacker === item.subject)) return item.subject;
  const h = host16(state, source);
  if (h && state.blocks.some((b) => b.attacker === h.obj.id)) return h.obj.id;
  return source.id;
}
let REVMV23 = 0;
/** Ondata 23: "For each opponent, <azione> up to one target X that player controls". */
function eachOpp23(state: GameState, player: PlayerId, src: CardObject, xs: Permanent[]) {
  const v = String(src.x11?.eo23 ?? '');
  for (const x of xs) {
    if (!findPerm(state, x.obj.id)) continue;
    if (v === 'destroy') destroy(state, x);
    else if (v === 'exile') removePermanent(state, x, 'exile');
    else if (v === 'tap') x.tapped = true;
    else if (v === 'return') removePermanent(state, x, 'hand');
    else if (v === 'goad') goad(state, x, player);
    else if (v === 'ctl') {
      x.controller = player;
      state.attacks = state.attacks.filter((a) => a.attacker !== x.obj.id);
      state.blocks = state.blocks.filter((b) => b.blocker !== x.obj.id);
      log(state, `${state.players[player].name} prende il controllo di ${nm(state, x.obj)}.`, player);
    }
  }
  refreshAttachments(state);
  // Sylvan Primordial: per ogni permanente distrutto, una Foresta dal grimorio sul campo TAPpata.
  const fetch = String(src.x11?.eo23f ?? '');
  if (v === 'destroy' && fetch) {
    const k = xs.filter((x) => !state.battlefield.includes(x)).length;
    if (k > 0) resolveEffects(state, player, src, [{ kind: 'search', n: k, filter: fetch, dest: 'battlefield', tapped: true, upTo: k > 1 }], []);
  }
}
/** Ondata 23: un'impronta della partita per capire se un'azione obbligatoria ha fatto qualcosa ("If you do"). */
function snap23(state: GameState): string {
  const bf = state.battlefield.map((x) => `${x.obj.id}:${x.tapped ? 1 : 0}:${x.counters ?? 0}:${JSON.stringify(x.named ?? {})}:${x.obj.charge ?? 0}:${x.controller}:${x.attachedTo ?? ''}`).join(',');
  const pl = state.players.map((q) => `${q.hand.length}/${q.graveyard.length}/${q.exile.length}/${q.library.length}/${q.life}/${q.poison}/${q.energy ?? 0}`).join(';');
  return `${bf}|${pl}`;
}
function count22(state: GameState, player: PlayerId, c: string, me: Permanent | undefined): number {
  if (c === 'blk22' || c === 'blk22b') { const sid = blkSubj22(state, SRC17 ?? ({ id: -1 } as CardObject), ITEM21); const k = state.blocks.filter((b) => b.attacker === sid).length; return c === 'blk22' ? k : Math.max(0, k - 1); }
  const p = state.players[player];
  if (c === 'nply22') return state.players.filter((q) => !q.lost).length;
  if (c === 'start22') return 40;
  if (c === 'kicks22') return Number(SRC17?.x11?.kicks ?? 0);
  if (c === 'lostY22' || c === 'lostO22') {
    const ls = st11(state).ls22 as { t: number; l: number[] } | undefined;
    const lost = (pid: PlayerId) => { if (ls?.t !== state.turn) return 0; const g = st11(state)[`gl18:${pid}`] as { t: number; n: number } | undefined; return Math.max(0, (ls.l[pid] ?? 0) - state.players[pid].life + (g?.t === state.turn ? g.n : 0)); };
    return c === 'lostY22' ? lost(player) : opponents(state, player).reduce((t, q) => t + lost(q.id), 0);
  }
  if (c === 'tapped22') return Number(SRC17?.x11?.tapped22 ?? 0);
  if (c.startsWith('nmBf23|')) { const [, oth, yc, ty] = c.split('|'); const n0 = SRC17?.card.name; return n0 ? state.battlefield.filter((x) => x.obj.card.name === n0 && (yc === '0' || x.controller === player) && (oth === '0' || x.obj.id !== SRC17?.id) && castSpec16(x.obj, ty)).length : 0; }
  if (c === 'named22a' || c === 'named22y') { const n0 = SRC17?.card.name; return n0 ? (c === 'named22a' ? state.players : [p]).reduce((t, q) => t + q.graveyard.filter((o) => o.card.name === n0 || scriptX29(o, 'asName31') === n0).length, 0) : 0; }
  if (c === 'gtghO22' || c === 'gpowO22') return Math.max(0, ...state.battlefield.filter((x) => x.controller === player && isCreature(x.obj) && x !== me).map(c === 'gtghO22' ? toughness : power));
  if (c === 'gmv22') return Math.max(0, ...state.battlefield.filter((x) => x.controller === player).map((x) => cmcOf(x.obj)));
  if (c.startsWith('ctTypes26|')) { const sp = c.slice(10); const ts = new Set<string>(); for (const x of state.battlefield) if (x.controller === player && isCreature(x.obj) && castSpec16(x.obj, sp)) for (const t of (typeLine(x.obj).split(' — ')[1] ?? '').split(' ')) if (t) ts.add(t); return ts.size; }
  if (c.startsWith('gmv25|')) { const sp = c.slice(6); return Math.max(0, ...state.battlefield.filter((x) => x.controller === player && castSpec16(x.obj, sp)).map((x) => cmcOf(x.obj))); }
  if (c === 'selfCtr22') return me ? Math.abs(me.counters ?? 0) + (me.loyalty ?? 0) + (me.obj.charge ?? 0) + (me.age ?? 0) + (me.fade ?? 0) + (me.oil ?? 0) + Object.values(me.named ?? {}).reduce((t: number, n) => t + Math.max(0, Number(n) || 0), 0) : 0;
  if (c === 'cmdCast22') return Object.values(p.commanderCasts).reduce((t: number, n) => t + n, 0);
  if (c === 'gyTypes22') return new Set(p.graveyard.flatMap((o) => ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery'].filter((t) => isType(o, t)))).size;
  if (c === 'revMv23') return REVMV23;
  if (c === 'pows23') return new Set(state.battlefield.filter((x) => x.controller === player && isCreature(x.obj)).map(power)).size;
  if (c === 'mvs23') return new Set(state.battlefield.filter((x) => x.controller === player && !isLand(x.obj)).map((x) => cmcOf(x.obj))).size;
  if (c === 'poisO23') return opponents(state, player).reduce((t, q) => t + q.poison, 0);
  if (c === 'ctypes23' || c.startsWith('isCast23|')) {
    const v = st11(state)[`cl23:${player}`] as { t: number; o: CardObject[] } | undefined;
    const os = v?.t === state.turn ? v.o : [];
    if (c === 'ctypes23') return new Set(os.flatMap((o) => ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery'].filter((t) => isType(o, t)))).size;
    const n = os.filter((o) => isType(o, 'Instant') || isType(o, 'Sorcery')).length;
    return c.endsWith('|1') ? Math.max(0, n - (SRC17 && os.some((o) => o.id === SRC17!.id) ? 1 : 0)) : n;
  }
  if (c === 'scN23') return new Set(String(SRC17?.x11?.sc23 ?? '').split('').filter((k) => 'WUBRG'.includes(k))).size;
  if (c === 'spentSelf23') return Number(SRC17?.x11?.spent21 ?? 0);
  if (c === 'casts23') return state.castsThisTurn?.[player] ?? 0;
  if (c === 'lib23') return p.library.length;
  if (c === 'discN23') { const k = st11(state)[`discN23:${player}`] as { t: number; n: number } | undefined; return k?.t === state.turn ? k.n : 0; }
  if (c === 'destr23') return DESTROYED21;
  if (c.startsWith('way23|')) {
    const [, k, sp] = c.split('|');
    if (!WAY23) return 0;
    const ok = (o: CardObject) => !sp || castSpec16(o, sp);
    if (k === 'sac') return SACL23.slice(WAY23.sac).filter(ok).length;
    const w = WAY23;
    return state.players.reduce((t, q) => t + (k === 'ex' ? q.exile.filter((o) => !w.ex.has(o.id) && ok(o)) : q.graveyard.filter((o) => !w.gy.has(o.id) && ok(o))).length, 0);
  }
  if (c === 'atkYou23') return state.attacks.filter((a) => a.defender === player).length;
  if (c === 'atkO23') { const v = st11(state)[`atkO23:${player}`] as { t: number; d: number[] } | undefined; return v?.t === state.turn ? new Set(v.d).size : 0; }
  if (c === 'gyTypesA23') return new Set(state.players.flatMap((q) => q.graveyard).flatMap((o) => ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery'].filter((t) => isType(o, t)))).size;
  if (c.startsWith('sum23|')) return c.slice(6).split('§').reduce((t, k) => t + evalCount(state, player, `c19:${k}`), 0);
  if (c === 'atkPl23') return new Set(state.attacks.map((a) => a.defender).filter((d) => typeof d === 'number')).size;
  if (c === 'drawn22') { const w = w9st(state); return w.drawsTurn === state.turn ? w.draws?.[player] ?? 0 : 0; }
  return 0;
}
function count21(state: GameState, player: PlayerId, c: string): number {
  if (c === 'desc21') {
    const d = st11(state)[`desc21:${player}`] as { t: number; n: number } | undefined;
    return d?.t === state.turn ? d.n : 0;
  }
  if (c === 'gain21') {
    const g = st11(state)[`gl18:${player}`] as { t: number; n: number } | undefined;
    return g?.t === state.turn ? g.n : 0;
  }
  if (c === 'dom21') return ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].filter((t) => state.battlefield.some((x) => x.controller === player && isLand(x.obj) && hasSubtype(x.obj, t))).length;
  if (c === 'party21') return partySize14(state, player);
  if (c === 'cols21') return new Set(state.battlefield.filter((x) => x.controller === player).flatMap((x) => colorsOf(x.obj))).size;
  const k = c.split('|')[1];
  if (c.startsWith('sac21|')) return k === 'pow' ? LAST_SAC17.p : k === 'tgh' ? LAST_SAC17.t : LAST_SAC17.m;
  const tg = ITEM21?.targets?.find((t) => t.kind === 'perm' || t.kind === 'stack');
  const tid = tg?.kind === 'stack' ? state.stack.find((i) => i.id === tg.id)?.source.id : tg?.id;
  const id = ITEM21?.subject !== undefined && ITEM21.subject !== ITEM21.source.id ? ITEM21.subject : tid ?? (LAST16?.kind === 'perm' ? LAST16.id : undefined);
  if (id === undefined) return 0;
  if (k === 'spent') {
    const so = state.stack.find((i) => i.source.id === id)?.source ?? findPerm(state, id)?.obj;
    return Number(so?.x11?.spent21 ?? 0);
  }
  if (k === 'gyName') {
    const so = state.stack.find((i) => i.source.id === id)?.source ?? findPerm(state, id)?.obj ?? state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand]).find((y) => y.id === id);
    return so ? state.players.reduce((t, q) => t + q.graveyard.filter((o) => o.card.name === so.card.name).length, 0) : 0;
  }
  const x = findPerm(state, id);
  if (x) return k === 'pow' ? Math.max(0, power(x)) : k === 'tgh' ? Math.max(0, toughness(x)) : cmcOf(x.obj);
  const l = LKI18.get(id);
  if (l && k !== 'mv') return Math.max(0, k === 'pow' ? l.p : l.t);
  const o = state.stack.find((i) => i.source.id === id)?.source ?? state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand]).find((y) => y.id === id);
  if (!o) return 0;
  return k === 'mv' ? cmcOf(o) : Math.max(0, pt(k === 'pow' ? o.card.power : o.card.toughness));
}

type DieT22 = { id: number; turn: number; ctl: PlayerId; src: CardObject; eff: Effect[]; lv?: boolean };
/** Ondata 22: inneschi ritardati "When that creature dies this turn". */
function dieT22(state: GameState, perm: Permanent, died: boolean) {
  const l = (st11(state) as Record<string, unknown>).dieT22 as DieT22[] | undefined;
  if (!l?.length) return;
  for (const d of l.filter((d) => d.id === perm.obj.id && d.turn === state.turn && (died || d.lv))) {
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: d.src, controller: d.ctl, effects: d.eff, text: `Quando ${perm.obj.card.name} ${d.lv ? 'lascia il campo' : 'muore'} in questo turno`, subject: perm.obj.id });
  }
  (st11(state) as Record<string, unknown>).dieT22 = l.filter((d) => d.id !== perm.obj.id && d.turn === state.turn);
}

/** Ondata 23: segnalini con nome dell'ultimo permanente uscito (per i costi "Sacrifice ~"). */
const LASTN23 = new Map<number, Record<string, number>>();
const ATT23 = new Map<number, number>();
let EX24 = false;

/** Ondata 23: "You can't lose the game" (Platinum Angel). */
function noLose23(state: GameState, pid: PlayerId): boolean {
  return w9Perms(state, undefined, (f) => !!f.noLose23).some((w) => w.controller === pid || !!w.obj.x11?.tutti30);
}

/** Ondata 23: gruppo di eventi simultanei (azione, risoluzione, azioni di stato). */
let BATCH23 = 0;
const BATCH_SEEN23 = new Map<string, { b: number; id: number }>();

/** Ondata 23: "Hexproof from black/monocolored/multicolored/instants…". */
function hexFrom23(p: Permanent, source?: CardObject): boolean {
  if (ST11 && hexOwn30(ST11, p, source)) return true;
  const sk = p.x11?.skr25 as { t: number; c: Color } | undefined;
  if (sk && source && ST11 && sk.t === ST11.turn && colorsOf(source).includes(sk.c)) return true;
  const h = scriptFor(p.obj.card).x11?.hexFrom23 as string | undefined;
  if (!h || !source || p.obj.faceDown) return false;
  const cs = colorsOf(source);
  return h.split('|').some((k) => (k === 'mono' ? cs.length === 1 : k === 'multi' ? cs.length > 1 : k.length === 1 ? cs.includes(k as Color) : isType(source, k)));
}

const tgF30 = (o: CardObject): boolean => !!X11OF(o)?.tgF30;
/** Ondata 30: chi controlla la magia o abilità che si sta risolvendo adesso. */
/** Ondata 31: la magia o abilità che si sta risolvendo. */
export const inRes31 = (): StackItem | undefined => (IN_RES21 ? ITEM21 : undefined);
export const resolving30 = (): PlayerId | undefined => (IN_RES21 ? ITEM21?.controller : undefined);
/** Ondata 23: applica le eccezioni di una copia (forza/costituzione, colori, tipi) alla carta copiata. */
export function exc23Card(o: CardObject, fl: string[]): CardObject {
  if (!fl.some((f) => /^(?:pt|col|ty|sub|setSub)=/.test(f))) return o;
  const base = o.front ?? o.card;
  let [sup, sub] = base.typeLine.split(' — ');
  let subs = (sub ?? '').split(' ').filter(Boolean);
  let power = base.power, toughness = base.toughness;
  let colors = [...(base.colors ?? [])];
  for (const f of fl) {
    const [k, v] = f.split('=');
    if (k === 'pt') { [power, toughness] = v.split('/'); }
    else if (k === 'col') { const c = v.replace('+', '').split('') as Color[]; colors = v.endsWith('+') ? [...new Set([...colors, ...c])] : c; }
    else if (k === 'ty') { for (const t of v.split(' ')) if (t !== 'Legendary' && !new RegExp(`\\b${t}\\b`).test(sup)) sup = t === 'Creature' ? `${sup} Creature` : sup.replace(/^((?:Legendary |Basic |Snow )*)/, `$1${t} `); }
    else if (k === 'sub') subs = [...new Set([...subs, ...v.split(' ')])];
    else if (k === 'setSub') { subs = v.split(' '); }
  }
  if (fl.some((f) => f.startsWith('setSub=')) && !/\bCreature\b/.test(sup)) sup = `${sup} Creature`;
  const typeLine = subs.length ? `${sup} — ${subs.join(' ')}` : sup;
  return { ...o, card: { ...base, typeLine, power, toughness, colors }, front: undefined };
}

/** Ondata 23: i modi già scelti per "choose one that hasn't been chosen [this turn]". */
function usedModes23(state: GameState, obj: CardObject, un: 'game' | 'turn'): number[] {
  const v = obj.x11?.mc23 as { t: number; m: number[] } | undefined;
  if (!v) return [];
  return un === 'turn' && v.t !== state.turn ? [] : v.m;
}

/** Ondata 23: gli inneschi di stato vanno in pila quando la condizione è vera (una volta finché non si risolvono). */
function stateTrig23(state: GameState) {
  for (const x of state.battlefield) {
    if (x.obj.faceDown) continue;
    for (const t of scriptFor(x.obj.card).triggers) {
      if (t.event !== 'state23' || !t.gate9) continue;
      const k = `st23:${t.text}`;
      if (!gate9Open(state, x.controller, t.gate9, x)) { if (x.obj.x11?.[k]) delete x.obj.x11[k]; continue; }
      if (x.obj.x11?.[k] || state.stack.some((it) => it.source.id === x.obj.id && it.text === t.text)) continue;
      bag(x.obj)[k] = 1;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: t.effects, text: t.text, ...(!t.supported && { unsupported: true }) });
    }
  }
}

/** Ondata 28: attacco a un giocatore, contato per ogni innesco che guarda "N or more <tipo> attack a player". */
function attackPlayer28(state: GameState, p: PlayerId, d: PlayerId, xs: Permanent[]) {
  for (const w of [...state.battlefield]) {
    if (w.obj.token || w.obj.faceDown) continue;
    for (const t of scriptFor(w.obj.card).triggers) {
      const k = t.event === 'log28' && t.filter?.k28?.e === 'attackP' ? t.filter.k28 : undefined;
      if (!k || (k.who === 'you') !== (p === w.controller)) continue;
      if (k.toP === 'you' ? d !== w.controller : k.toP === 'opp' && d === w.controller) continue;
      const n = xs.filter((x) => !k.sp || permSpec18(x, k.sp)).length;
      if (n < (k.min ?? 1)) continue;
      pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }), subjectPlayer: d, amount: n });
    }
  }
}

/** Ondata 28: per i moduli di mechanics/. */
export const costOk28 = (state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility) => cost17Ok(state, player, perm, ab);
export const payCost28 = (state: GameState, player: PlayerId, perm: Permanent, ab: ActivatedAbility) => payCost17(state, player, perm, ab);
export const effectNeedsTarget28 = effectNeedsTarget;

/** Ondata 28: costi che si pagano da soli (cima del grimorio o del cimitero, prove, foraggiare…). */
const anyCtr28 = (x: Permanent) => Math.abs(x.counters ?? 0) + Object.values(x.named ?? {}).reduce((s, v) => s + Math.max(0, v), 0) + (x.obj.charge ?? 0);
export function evidence28(p: PlayerState, n: number, not?: CardObject): CardObject[] | undefined {
  // Le carte più economiche prima, togliendo poi quelle che non servono.
  const cs = p.graveyard.filter((o) => o !== not).sort((a, b) => cmcOf(b) - cmcOf(a));
  const out: CardObject[] = [];
  let t = 0;
  for (const o of cs) { if (t >= n) break; out.push(o); t += cmcOf(o); }
  if (t < n) return undefined;
  for (const o of [...out].reverse()) if (t - cmcOf(o) >= n) { out.splice(out.indexOf(o), 1); t -= cmcOf(o); }
  return out;
}
const topGrave28 = (p: PlayerState, spec?: string) => [...p.graveyard].reverse().filter((o) => !spec || castSpec16(o, spec));
function cost28Ok(state: GameState, player: PlayerId, perm: Permanent, c: Cost17): boolean {
  const p = state.players[player];
  switch (c.k) {
    case 'exTop28': return c.ctr === 'library' ? p.library.length >= c.n : topGrave28(p, c.spec).length >= c.n;
    case 'evid28': return !!evidence28(p, c.n, perm.obj);
    case 'forage28': return p.graveyard.filter((o) => o !== perm.obj).length >= 3 || state.battlefield.some((x) => x.controller === player && hasSubtype(x.obj, 'Food'));
    case 'rmOne28': return state.battlefield.some((x) => x.controller === player && !(c.other && x === perm) && (!c.spec || castSpec16(x.obj, c.spec)) && anyCtr28(x) > 0);
    case 'half28': return p.life > 1;
    case 'sacHost28': return perm.attachedTo !== undefined && findPerm(state, perm.attachedTo)?.controller === player;
    case 'discNm28': return p.hand.some((o) => o !== perm.obj && o.card.name === perm.obj.card.name);
    case 'proc28': return opponents(state, player).some((q) => q.exile.length > 0);
    default: return true;
  }
}
function cost28Pay(state: GameState, player: PlayerId, perm: Permanent, c: Cost17) {
  const p = state.players[player];
  const exile = (os: CardObject[]) => {
    for (const o of os) { p.graveyard.splice(p.graveyard.indexOf(o), 1); p.exile.push(o); }
    log(state, `${p.name} esilia dal cimitero ${os.map((o) => o.card.name).join(', ')}.`, player);
  };
  switch (c.k) {
    case 'exTop28': {
      if (c.ctr === 'library') { const os = p.library.splice(0, c.n); p.exile.push(...os); log(state, `${p.name} esilia dalla cima del grimorio ${os.map((o) => o.card.name).join(', ')}.`, player); } else exile(topGrave28(p, c.spec).slice(0, c.n));
      break;
    }
    case 'evid28': { const cs = evidence28(p, c.n, perm.obj) ?? []; exile(cs); withIt31(perm, cs); note(state, { e: 'evid31', p: player, n: c.n }); break; }
    case 'forage28': {
      note(state, { e: 'forage31', p: player });
      const food = state.battlefield.find((x) => x.controller === player && hasSubtype(x.obj, 'Food'));
      const gy = p.graveyard.filter((o) => o !== perm.obj).sort((a, b) => cmcOf(a) - cmcOf(b));
      if (gy.length >= 3) exile(gy.slice(0, 3));
      else if (food) sacrifice(state, food);
      break;
    }
    case 'putCtr28': if (c.ctr === '-1/-1') minus28(state, perm, c.n, player); else if (c.ctr === 'stun') perm.stun = (perm.stun ?? 0) + c.n; else if (c.ctr === 'charge') perm.obj.charge = (perm.obj.charge ?? 0) + c.n; else addCounters(perm, c.ctr!, c.n); break;
    case 'rmOne28': {
      const x = state.battlefield.filter((y) => y.controller === player && !(c.other && y === perm) && (!c.spec || castSpec16(y.obj, c.spec)) && anyCtr28(y) > 0).sort((a, b) => permValue0(a) - permValue0(b))[0];
      if (!x) break;
      const k = Object.keys(x.named ?? {}).find((q) => x.named![q] > 0);
      if (k) x.named![k]--;
      else if (x.obj.charge) x.obj.charge--;
      else x.counters = (x.counters ?? 0) - Math.sign(x.counters ?? 0);
      log(state, `${p.name} toglie un segnalino da ${nm(state, x.obj)}.`, player);
      break;
    }
    case 'half28': { const n = Math.ceil(p.life / 2); p.life -= n; paga31(state, player, n); log(state, `${p.name} paga ${n} punti vita.`, player); break; }
    case 'discNm28': { const o = p.hand.find((x) => x !== perm.obj && x.card.name === perm.obj.card.name); if (o) discardObj(state, player, o); break; }
    case 'sacHost28': { const h = findPerm(state, perm.attachedTo!); if (h) sacrifice(state, h); break; }
    case 'proc28': {
      const q = opponents(state, player).find((x) => x.exile.length > 0);
      const o = q?.exile[0];
      if (q && o) { q.exile.splice(0, 1); q.graveyard.push(o); log(state, `${o.card.name} passa dall'esilio al cimitero di ${q.name}.`, player); }
      break;
    }
  }
}

/** La combinazione `combo` si ottiene da queste opzioni (una per simbolo, in qualche ordine)? */
function comboFits(prod: ManaSymbol[][], combo: ManaSymbol[]): boolean {
  if (prod.length !== combo.length) return false;
  const used = new Set<number>();
  const go = (i: number): boolean => {
    if (i === combo.length) return true;
    for (let k = 0; k < prod.length; k++) {
      if (used.has(k) || !prod[k].includes(combo[i])) continue;
      used.add(k);
      if (go(i + 1)) return true;
      used.delete(k);
    }
    return false;
  };
  return go(0);
}
