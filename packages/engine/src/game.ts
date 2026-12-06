import type { Card, Color } from '@iac/cards';
import { COLORS, frontTypeLine, printingImage } from '@iac/cards';
import type { ActivatedAbility, Effect, EquipBonus, Keyword, ManaSymbol, PermanentFilter, Trigger, TriggerEvent } from './abilities.ts';
import { effectNeedsTarget, isPlayable, scriptFor } from './abilities.ts';
import { abilityProduces, canTapForMana, parseCost, planPayment, type ManaCost, type PaymentPlan } from './mana.ts';
import { Rng } from './rng.ts';
import type { Action, Attack, Block, CardObject, GameState, Permanent, PlayerId, PlayerState, StackItem, TargetRef } from './types.ts';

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

export const typeLine = (o: CardObject) => (o.token ? 'Token Creature' : frontTypeLine(o.card));
export const isType = (o: CardObject, t: string) => new RegExp(`\\b${t}\\b`).test(typeLine(o));
export const isCreature = (o: CardObject) => isType(o, 'Creature');
export const isLand = (o: CardObject) => isType(o, 'Land');

export function keywords(o: CardObject): Set<Keyword> {
  const base = o.token ? new Set(o.token.keywords) : scriptFor(o.card).keywords;
  return o.extraKeywords?.length ? new Set([...base, ...o.extraKeywords]) : base;
}
export function hasKw(o: CardObject, k: Keyword): boolean {
  return keywords(o).has(k);
}

function pt(v: string | undefined): number {
  const n = parseInt(v ?? '0', 10);
  return Number.isFinite(n) ? n : 0;
}
export function power(p: Permanent): number {
  return (p.counters ?? 0) + (p.bonus?.power ?? 0) + (p.obj.token ? p.obj.token.power : pt(p.obj.card.faces?.[0]?.power ?? p.obj.card.power));
}
export function toughness(p: Permanent): number {
  return (p.counters ?? 0) + (p.bonus?.toughness ?? 0) + (p.obj.token ? p.obj.token.toughness : pt(p.obj.card.faces?.[0]?.toughness ?? p.obj.card.toughness));
}
export function colorsOf(o: CardObject): Color[] {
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

function log(state: GameState, text: string, player?: PlayerId) {
  state.log.push({ turn: state.turn, player, text });
  if (state.log.length > 400) state.log.splice(0, state.log.length - 400);
}

function rng(state: GameState): Rng {
  return new Rng(state.rngState);
}
function saveRng(state: GameState, r: Rng) {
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
  state.active = player;
  state.attacks = [];
  state.blocks = [];
  state.pendingBlockers = [];
  const p = state.players[player];
  p.landsPlayed = 0;
  for (const perm of state.battlefield) if (perm.controller === player) perm.tapped = false;
  emptyPools(state);
  log(state, `— Turno ${state.turn}: ${p.name} —`, player);
  state.waitingFor = player;
  if (!draw) {
    state.step = 'main1';
    return;
  }
  // Mantenimento: prima le abilità innescate, poi (in settle) la pescata.
  state.step = 'upkeep';
  fireTriggers(state, 'upkeep', state.battlefield.filter((x) => x.controller === player));
}

function nextTurn(state: GameState) {
  // Fine turno: il danno sulle creature sparisce.
  for (const perm of state.battlefield) {
    perm.damage = 0;
    perm.deathtouched = false;
    perm.tempBonus = undefined;
  }
  refreshAttachments(state);
  const n = state.players.length;
  let next = state.active;
  for (let i = 0; i < n; i++) {
    next = (next + 1) % n;
    if (!state.players[next].lost) break;
  }
  state.turn++;
  startTurn(state, next);
}

// ————— la pila —————

function triggerText(t: Trigger): string {
  return t.text;
}

/** Mette in pila le abilità innescate da un evento sui permanenti indicati. */
function fireTriggers(state: GameState, event: TriggerEvent, perms: { obj: CardObject; controller: PlayerId }[]) {
  for (const perm of perms) {
    if (perm.obj.token) continue;
    for (const t of scriptFor(perm.obj.card).triggers) {
      if (t.event !== event) continue;
      pushStack(state, {
        id: state.nextId++,
        kind: 'trigger',
        source: perm.obj,
        controller: perm.controller,
        effects: t.effects,
        text: triggerText(t),
        ...(!t.supported && { unsupported: true }),
      });
    }
  }
}

/** Abilità che guardano altri oggetti: "quando una terra entra", "quando lanci una magia", "quando una creatura muore". */
function fireWatchers(state: GameState, event: TriggerEvent, subject: { obj: CardObject; controller: PlayerId }) {
  for (const w of [...state.battlefield]) {
    if (w.obj.token) continue;
    for (const t of scriptFor(w.obj.card).triggers) {
      if (t.event !== event || !t.filter) continue;
      const f = t.filter;
      if (f.whose === 'you' && subject.controller !== w.controller) continue;
      if (f.whose === 'opponent' && subject.controller === w.controller) continue;
      if (f.other && subject.obj.id === w.obj.id) continue;
      if (f.nontoken && (subject.obj.token || subject.obj.isToken)) continue;
      if (event === 'cast' && f.spell && !spellMatches(subject.obj, f.spell)) continue;
      pushStack(state, {
        id: state.nextId++,
        kind: 'trigger',
        source: w.obj,
        controller: w.controller,
        effects: t.effects,
        text: t.text,
        ...(!t.supported && { unsupported: true }),
      });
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
    case 'legendary':
      return isType(o, 'Legendary');
    default:
      return true;
  }
}

function pushStack(state: GameState, item: StackItem) {
  state.stack.push(item);
  if (item.kind === 'trigger') log(state, `Si innesca ${item.source.card.name}${item.unsupported ? ' (abilità non ancora gestita)' : ''}.`, item.controller);
}

/** Bersagli che l'abilità in cima alla pila richiede, nell'ordine. */
export function stackTargetsNeeded(item: StackItem): Effect[] {
  return item.kind === 'trigger' ? item.effects.filter(effectNeedsTarget) : [];
}

function resolveTop(state: GameState, player: PlayerId, targets: TargetRef[] | undefined) {
  const item = state.stack[state.stack.length - 1];
  if (!item) throw new IllegalAction('La pila è vuota.');
  if (item.controller !== player) throw new IllegalAction('Non controlli questo oggetto in pila.');
  state.stack.pop();
  const p = state.players[player];
  const obj = item.source;
  if (item.kind === 'spell') {
    if (isType(obj, 'Instant') || isType(obj, 'Sorcery')) {
      log(state, `Si risolve ${obj.card.name}.`, player);
      resolveEffects(state, player, obj, item.effects, item.targets ?? []);
      if (!state.players[obj.owner].lost) state.players[obj.owner].graveyard.push(obj);
    } else {
      const t = item.targets?.[0];
      if (item.effects.some((e) => e.kind === 'attach') && t) {
        // Aura: se il bersaglio non c'è più, va nel cimitero.
        const host = findPerm(state, t.id);
        if (!host || !legalTargets(state, player, item.effects[0]).some((x) => sameTarget(x, t))) {
          log(state, `${obj.card.name} non ha più un bersaglio e va nel cimitero.`, player);
          state.players[obj.owner].graveyard.push(obj);
          return;
        }
        const perm = enterBattlefield(state, obj, player);
        perm.attachedTo = host.obj.id;
        log(state, `${obj.card.name} incanta ${host.obj.card.name}.`, player);
        refreshAttachments(state);
        return;
      }
      log(state, `${obj.card.name} entra nel campo di battaglia.`, player);
      enterBattlefield(state, obj, player);
    }
    return;
  }
  if (item.unsupported) {
    log(state, `L'abilità di ${obj.card.name} si risolve senza effetto: non è ancora gestita dal motore.`, player);
    return;
  }
  log(state, `Si risolve l'abilità di ${obj.card.name}.`, player);
  resolveEffects(state, player, obj, item.effects, item.kind === 'ability' ? item.targets ?? [] : targets ?? []);
  void p;
}

/**
 * Porta avanti la partita finché serve una decisione: chi controlla la cima della pila,
 * oppure il prossimo passo del turno (pescata, danno da combattimento, fine turno).
 */
function settle(state: GameState) {
  for (let guard = 0; guard < 200; guard++) {
    if (state.step === 'gameOver') return;
    state.stack = state.stack.filter((it) => !state.players[it.controller].lost);
    if (state.players[state.active].lost) {
      state.stack = [];
      nextTurn(state);
      continue;
    }
    if (state.stack.length) {
      state.waitingFor = state.stack[state.stack.length - 1].controller;
      return;
    }
    switch (state.step) {
      case 'mulligan':
        return;
      case 'upkeep':
        drawCards(state, state.active, 1);
        state.step = 'main1';
        checkStateBased(state);
        continue;
      case 'block':
        while (state.pendingBlockers.length && state.players[state.pendingBlockers[0]].lost) state.pendingBlockers.shift();
        if (state.pendingBlockers.length) {
          state.waitingFor = state.pendingBlockers[0];
          return;
        }
        state.step = 'main2';
        resolveCombat(state);
        state.attacks = [];
        state.blocks = [];
        checkStateBased(state);
        continue;
      case 'end':
        if (state.players[state.active].hand.length > MAX_HAND) {
          state.step = 'discard';
          state.waitingFor = state.active;
          return;
        }
        nextTurn(state);
        continue;
      default:
        state.waitingFor = state.active;
        return;
    }
  }
}

export function drawCards(state: GameState, player: PlayerId, n: number) {
  const p = state.players[player];
  for (let i = 0; i < n; i++) {
    const c = p.library.shift();
    if (!c) {
      p.drewFromEmpty = true;
      return;
    }
    p.hand.push(c);
  }
}

// ————— azioni legali —————

export function commanderTax(p: PlayerState, obj: CardObject): number {
  return 2 * (p.commanderCasts[obj.id] ?? 0);
}

export function costOf(state: GameState, obj: CardObject): ManaCost {
  const card = obj.card;
  const cost = parseCost(card.faces?.[0]?.manaCost ?? card.manaCost.split(' // ')[0]);
  const p = state.players[obj.owner];
  if (p.commandZone.includes(obj)) cost.generic += commanderTax(p, obj);
  return cost;
}

function isSorcerySpeed(state: GameState, player: PlayerId): boolean {
  return state.active === player && (state.step === 'main1' || state.step === 'main2') && state.waitingFor === player && state.stack.length === 0;
}

/** Le carte che il giocatore può lanciare adesso (mano e zona di comando). */
export function castableCards(state: GameState, player: PlayerId): CardObject[] {
  if (!isSorcerySpeed(state, player)) return [];
  const p = state.players[player];
  return [...p.hand, ...p.commandZone].filter((o) => !isLand(o) && isPlayable(o.card) && !!planPayment(state, player, costOf(state, o)) && hasAllTargets(state, player, o));
}

export function playableLands(state: GameState, player: PlayerId): CardObject[] {
  if (!isSorcerySpeed(state, player)) return [];
  const p = state.players[player];
  if (p.landsPlayed >= 1) return [];
  return p.hand.filter(isLand);
}

/** Effetti che richiedono un bersaglio, nell'ordine in cui vanno scelti. */
export function targetedEffects(obj: CardObject, mode?: number): Effect[] {
  // Solo le magie (e le Aure) scelgono i bersagli al lancio; le abilità innescate li scelgono quando si risolvono.
  return spellEffectsOf(obj, mode).filter(effectNeedsTarget);
}

/** Effetti di una magia al lancio: istantanei/stregonerie (col modo scelto) o l'Aura che si attacca. */
export function spellEffectsOf(obj: CardObject, mode?: number): Effect[] {
  const s = scriptFor(obj.card);
  if (isType(obj, 'Instant') || isType(obj, 'Sorcery')) {
    if (s.modes) return s.modes[mode ?? 0] ?? [];
    return s.spellEffects;
  }
  if (isType(obj, 'Aura') && s.enchant) return [{ kind: 'attach', target: s.enchant }];
  return [];
}

/** Numero di modi di una magia modale (0 se non lo è). */
export function modeCount(obj: CardObject): number {
  return scriptFor(obj.card).modes?.length ?? 0;
}

function matchesFilter(perm: Permanent, f: PermanentFilter, player: PlayerId): boolean {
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
  }
}

/** Bersagli legali per un effetto lanciato da `player`. */
export function legalTargets(state: GameState, player: PlayerId, e: Effect): TargetRef[] {
  const out: TargetRef[] = [];
  const targetablePerm = (p: Permanent) =>
    !hasKw(p.obj, 'shroud') && !(hasKw(p.obj, 'hexproof') && p.controller !== player);
  if (e.kind === 'damage') {
    if (e.target === 'any' || e.target === 'player') for (const p of alivePlayers(state)) out.push({ kind: 'player', id: p.id });
    if (e.target === 'opponent') for (const p of opponents(state, player)) out.push({ kind: 'player', id: p.id });
    if (e.target === 'any' || e.target === 'creature') {
      for (const p of state.battlefield) if (isCreature(p.obj) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
    }
  } else if (e.kind === 'destroy' || e.kind === 'exile' || e.kind === 'bounce' || e.kind === 'attach' || e.kind === 'tap' || e.kind === 'untap' || (e.kind === 'pump' && e.target)) {
    for (const p of state.battlefield) if (matchesFilter(p, e.target!, player) && targetablePerm(p)) out.push({ kind: 'perm', id: p.obj.id });
  }
  return out;
}

function hasAllTargets(state: GameState, player: PlayerId, obj: CardObject): boolean {
  // Le magie richiedono bersagli; le abilità "quando entra" no (se mancano, non fanno nulla).
  const n = Math.max(1, modeCount(obj));
  for (let m = 0; m < n; m++) if (targetedEffects(obj, m).every((e) => legalTargets(state, player, e).length > 0)) return true;
  return false;
}

export function possibleAttackers(state: GameState, player: PlayerId): Permanent[] {
  return creaturesOf(state, player).filter(
    (p) => !p.tapped && !hasKw(p.obj, 'defender') && !p.bonus?.cantAttackOrBlock && (p.enteredTurn < state.turn || hasKw(p.obj, 'haste')),
  );
}

export function canBlock(blocker: Permanent, attacker: Permanent): boolean {
  if (blocker.tapped || !isCreature(blocker.obj) || blocker.bonus?.cantAttackOrBlock) return false;
  if (hasKw(attacker.obj, 'flying') && !hasKw(blocker.obj, 'flying') && !hasKw(blocker.obj, 'reach')) return false;
  return true;
}

// ————— esecuzione —————

export class IllegalAction extends Error {}

export function perform(state: GameState, player: PlayerId, action: Action): void {
  if (state.step === 'gameOver') throw new IllegalAction('La partita è finita.');
  if (state.waitingFor !== player) throw new IllegalAction('Non è il tuo momento di agire.');
  const p = state.players[player];
  switch (action.type) {
    case 'playLand': {
      const obj = playableLands(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi giocare questa terra adesso.');
      p.hand.splice(p.hand.indexOf(obj), 1);
      p.landsPlayed++;
      log(state, `${p.name} gioca ${obj.card.name}.`, player);
      enterBattlefield(state, obj, player, action.payLife);
      break;
    }
    case 'activateMana': {
      const perm = findPerm(state, action.perm);
      if (!perm || perm.controller !== player) throw new IllegalAction('Non controlli questo permanente.');
      tapForMana(state, player, perm, action.choice);
      return; // nessun cambio di fase
    }
    case 'activate': {
      activateAbility(state, player, action.perm, action.ability, action.targets ?? []);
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
      const n = state.players.length;
      const next = Array.from({ length: n }, (_, i) => (state.active + i) % n).find((i) => !state.players[i].kept);
      if (next !== undefined) state.waitingFor = next;
      // Il primo giocatore non pesca nel primo turno.
      else startTurn(state, state.active, false);
      break;
    }
    case 'cast': {
      const obj = castableCards(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi lanciare questa carta adesso.');
      castSpell(state, player, obj, action.targets ?? [], action.mode);
      break;
    }
    case 'cycle': {
      const obj = cyclableCards(state, player).find((o) => o.id === action.card);
      if (!obj) throw new IllegalAction('Non puoi ciclare questa carta adesso.');
      const cyc = scriptFor(obj.card).cycling!;
      const plan = planPayment(state, player, parseCost(cyc.mana));
      if (!plan) throw new IllegalAction('Mana insufficiente.');
      pay(state, player, plan);
      p.hand.splice(p.hand.indexOf(obj), 1);
      p.graveyard.push(obj);
      log(state, `${p.name} cicla ${obj.card.name}.`, player);
      if (cyc.landcycling) resolveEffects(state, player, obj, [{ kind: 'searchBasics', n: 1, toBattlefield: 0, tapped: false }], []);
      else drawCards(state, player, 1);
      break;
    }
    case 'resolve': {
      resolveTop(state, player, action.targets);
      break;
    }
    case 'goToCombat': {
      if (state.stack.length) throw new IllegalAction('Prima risolvi la pila.');
      emptyPools(state);
      if (state.step !== 'main1' || state.active !== player) throw new IllegalAction('Non sei nella prima fase principale.');
      state.step = 'attack';
      if (possibleAttackers(state, player).length === 0) {
        state.step = 'main2';
      }
      break;
    }
    case 'declareAttackers': {
      if (state.step !== 'attack') throw new IllegalAction('Non è il momento di attaccare.');
      declareAttackers(state, player, action.attacks);
      break;
    }
    case 'declareBlockers': {
      if (state.step !== 'block') throw new IllegalAction('Non è il momento di bloccare.');
      declareBlockers(state, player, action.blocks);
      break;
    }
    case 'endTurn': {
      if (!(state.step === 'main1' || state.step === 'main2' || state.step === 'attack') || state.active !== player) {
        throw new IllegalAction('Non puoi finire il turno adesso.');
      }
      if (state.stack.length) throw new IllegalAction('Prima risolvi la pila.');
      emptyPools(state);
      state.step = 'end';
      fireTriggers(state, 'endStep', state.battlefield.filter((x) => x.controller === player));
      break;
    }
    case 'discard': {
      if (state.step !== 'discard') throw new IllegalAction('Non devi scartare.');
      const need = p.hand.length - MAX_HAND;
      if (action.cards.length !== need) throw new IllegalAction(`Devi scartare ${need} carte.`);
      for (const id of action.cards) {
        const obj = p.hand.find((o) => o.id === id);
        if (!obj) throw new IllegalAction('Carta non in mano.');
        p.hand.splice(p.hand.indexOf(obj), 1);
        p.graveyard.push(obj);
      }
      log(state, `${p.name} scarta ${action.cards.length} carte.`, player);
      nextTurn(state);
      break;
    }
  }
  checkStateBased(state);
  settle(state);
}

/** Mulligan: il primo è gratuito, poi una carta in fondo per ciascuno. */
export function mulliganBottom(p: PlayerState): number {
  return Math.max(0, p.mulligans - 1);
}

function emptyPools(state: GameState) {
  for (const p of state.players) p.manaPool = [];
}

/** La terra chiede di pagare punti vita per entrare stappata (es. shock land)? */
export function payLifeToEnterUntapped(obj: CardObject): number {
  const u = scriptFor(obj.card).entersTappedUnless;
  return u?.kind === 'payLife' ? u.n : 0;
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
    case 'payLife': {
      const p = state.players[controller];
      if (payLife ?? p.life > 15) {
        p.life -= u.n;
        log(state, `${p.name} paga ${u.n} punti vita per far entrare ${obj.card.name} stappata.`, controller);
        return false;
      }
      log(state, `${obj.card.name} entra tappata.`, controller);
      return true;
    }
  }
}

function enterBattlefield(state: GameState, obj: CardObject, controller: PlayerId, payLife?: boolean): Permanent {
  const s = scriptFor(obj.card);
  void s;
  const perm: Permanent = { obj, controller, tapped: entersTapped(state, obj, controller, payLife), enteredTurn: state.turn, damage: 0, deathtouched: false };
  state.battlefield.push(perm);
  fireTriggers(state, 'etb', [perm]);
  if (isLand(obj)) fireWatchers(state, 'landfall', perm);
  if (isCreature(obj)) fireWatchers(state, 'creatureEtb', perm);
  return perm;
}

/** Carte in mano che si possono ciclare adesso. */
export function cyclableCards(state: GameState, player: PlayerId): CardObject[] {
  if (state.waitingFor !== player || state.step === 'mulligan' || state.step === 'gameOver') return [];
  return state.players[player].hand.filter((o) => {
    const c = scriptFor(o.card).cycling;
    return !!c && !!planPayment(state, player, parseCost(c.mana));
  });
}

function castSpell(state: GameState, player: PlayerId, obj: CardObject, targets: TargetRef[], mode?: number) {
  const p = state.players[player];
  const cost = costOf(state, obj);
  const plan = planPayment(state, player, cost);
  if (!plan) throw new IllegalAction('Mana insufficiente.');
  // Bersagli: uno per effetto mirato, e devono essere legali.
  const nModes = modeCount(obj);
  if (nModes && (mode === undefined || mode < 0 || mode >= nModes)) throw new IllegalAction('Scegli un modo.');
  const needs = targetedEffects(obj, mode);
  const isSpell = isType(obj, 'Instant') || isType(obj, 'Sorcery');
  const withTargets = isSpell || needs.length > 0;
  if (withTargets && targets.length !== needs.length) throw new IllegalAction('Scegli i bersagli.');
  needs.forEach((e, i) => {
    const t = targets[i];
    if (t && !legalTargets(state, player, e).some((x) => sameTarget(x, t))) throw new IllegalAction('Bersaglio non valido.');
  });
  pay(state, player, plan);
  const fromCommand = p.commandZone.includes(obj);
  if (fromCommand) {
    p.commandZone.splice(p.commandZone.indexOf(obj), 1);
    p.commanderCasts[obj.id] = (p.commanderCasts[obj.id] ?? 0) + 1;
  } else {
    p.hand.splice(p.hand.indexOf(obj), 1);
  }
  log(state, `${p.name} lancia ${obj.card.name}${fromCommand ? ' dalla zona di comando' : ''}.`, player);
  const s = scriptFor(obj.card);
  const face = obj.card.faces?.[0];
  pushStack(state, {
    id: state.nextId++,
    kind: 'spell',
    source: obj,
    controller: player,
    effects: spellEffectsOf(obj, mode),
    ...(withTargets && { targets }),
    text: face ? face.oracleText : obj.card.oracleText,
  });
  void s;
  fireWatchers(state, 'cast', { obj, controller: player });
}

/** Paga: usa la riserva e TAPpa le fonti scelte (le terre dolorose fanno 1 danno). */
function pay(state: GameState, player: PlayerId, plan: PaymentPlan) {
  const p = state.players[player];
  p.manaPool = p.manaPool.filter((_, i) => !plan.pool.includes(i));
  for (const perm of plan.tap) {
    perm.tapped = true;
    const sc = scriptFor(perm.obj.card);
    if (sc.manaAbilities.length && sc.manaAbilities.every((a) => a.sacrifice)) removePermanent(state, perm, 'graveyard');
    if (sc.painLand) {
      p.life -= 1;
      log(state, `${perm.obj.card.name} infligge 1 danno a ${p.name}.`, player);
    }
  }
}

/** Le scelte di mana di un permanente adesso: un'opzione per ogni colore ottenibile. */
export function manaChoices(state: GameState, player: PlayerId, perm: Permanent): ManaSymbol[] {
  if (perm.controller !== player || !canTapForMana(state, perm)) return [];
  const out = new Set<ManaSymbol>();
  for (const a of scriptFor(perm.obj.card).manaAbilities) {
    if (a.genericCost > 0 && !planPayment(state, player, { generic: a.genericCost, pips: [] }, perm)) continue;
    for (const o of abilityProduces(state, player, a)) for (const c of o) out.add(c);
  }
  return [...out];
}

/** TAPpa a mano una fonte di mana: il mana va nella riserva. */
function tapForMana(state: GameState, player: PlayerId, perm: Permanent, choice?: ManaSymbol) {
  const p = state.players[player];
  if (!canTapForMana(state, perm)) throw new IllegalAction('Non puoi TAPpare questo permanente adesso.');
  const s = scriptFor(perm.obj.card);
  const opts = s.manaAbilities
    .map((a) => ({ a, prod: abilityProduces(state, player, a) }))
    .filter((x) => x.prod.length && (!choice || x.prod.some((o) => o.includes(choice))))
    .sort((x, y) => x.a.genericCost - y.a.genericCost);
  const pick = opts[0];
  if (!pick) throw new IllegalAction('Questo permanente non produce quel mana.');
  if (pick.a.genericCost > 0) {
    const plan = planPayment(state, player, { generic: pick.a.genericCost, pips: [] }, perm);
    if (!plan) throw new IllegalAction('Non hai il mana per attivarla.');
    pay(state, player, plan);
  }
  perm.tapped = true;
  if (pick.a.sacrifice) removePermanent(state, perm, 'graveyard');
  const made = pick.prod.map((o, i) => (i === 0 && choice && o.includes(choice) ? choice : choice && o.includes(choice) ? choice : o[0]));
  p.manaPool.push(...made);
  if (s.painLand && made.some((c) => c !== 'C')) {
    p.life -= 1;
    log(state, `${perm.obj.card.name} infligge 1 danno a ${p.name}.`, player);
  }
  log(state, `${p.name} TAPpa ${perm.obj.card.name} per ${made.map((c) => `{${c}}`).join('')}.`, player);
}

/** Le abilità attivate che il giocatore può usare adesso su un permanente, con il loro indice. */
export function activatableAbilities(state: GameState, player: PlayerId, perm: Permanent): { index: number; ability: ActivatedAbility }[] {
  if (perm.controller !== player || perm.obj.token) return [];
  if (state.waitingFor !== player || state.step === 'mulligan' || state.step === 'gameOver') return [];
  const sorceryOk = state.active === player && (state.step === 'main1' || state.step === 'main2') && state.stack.length === 0;
  return scriptFor(perm.obj.card).activated
    .map((ability, index) => ({ ability, index }))
    .filter(({ ability }) => {
      // Per ora le abilità si attivano nelle proprie fasi principali.
      if (!sorceryOk) return false;
      if (ability.tap && !canTapForMana(state, perm)) return false;
      if (ability.payLife > state.players[player].life) return false;
      if (ability.discard > state.players[player].hand.length) return false;
      if (ability.mana && !planPayment(state, player, parseCost(ability.mana), ability.tap ? perm : undefined)) return false;
      return ability.effects.filter(effectNeedsTarget).every((e) => legalTargets(state, player, e).some((t) => !(t.kind === 'perm' && t.id === perm.obj.id && e.kind === 'attach')));
    });
}

function activateAbility(state: GameState, player: PlayerId, permId: number, index: number, targets: TargetRef[]) {
  const perm = findPerm(state, permId);
  if (!perm) throw new IllegalAction('Permanente non trovato.');
  const opt = activatableAbilities(state, player, perm).find((x) => x.index === index);
  if (!opt) throw new IllegalAction('Non puoi attivare questa abilità adesso.');
  const ab = opt.ability;
  const needs = ab.effects.filter(effectNeedsTarget);
  if (targets.length !== needs.length) throw new IllegalAction('Scegli i bersagli.');
  needs.forEach((e, i) => {
    if (!legalTargets(state, player, e).some((x) => sameTarget(x, targets[i]))) throw new IllegalAction('Bersaglio non valido.');
  });
  const p = state.players[player];
  if (ab.mana) {
    const plan = planPayment(state, player, parseCost(ab.mana), ab.tap ? perm : undefined);
    if (!plan) throw new IllegalAction('Mana insufficiente.');
    pay(state, player, plan);
  }
  if (ab.tap) perm.tapped = true;
  if (ab.payLife) p.life -= ab.payLife;
  for (let i = 0; i < ab.discard; i++) {
    const worst = [...p.hand].sort((a, b) => a.card.cmc - b.card.cmc)[0];
    if (worst) {
      p.hand.splice(p.hand.indexOf(worst), 1);
      p.graveyard.push(worst);
    }
  }
  log(state, `${p.name} attiva ${perm.obj.card.name}.`, player);
  pushStack(state, { id: state.nextId++, kind: 'ability', source: perm.obj, controller: player, effects: ab.effects, targets, text: ab.text });
  if (ab.sacrifice) removePermanent(state, perm, 'graveyard');
}

/** Ricalcola Equipaggiamenti, Aure, effetti statici e bonus fino a fine turno. */
function refreshAttachments(state: GameState) {
  const bonus = new Map<number, EquipBonus>();
  const add = (id: number, b: EquipBonus) => {
    const cur = bonus.get(id) ?? { power: 0, toughness: 0, keywords: [] };
    bonus.set(id, {
      power: cur.power + b.power,
      toughness: cur.toughness + b.toughness,
      keywords: [...cur.keywords, ...b.keywords],
      ...((cur.cantAttackOrBlock || b.cantAttackOrBlock) && { cantAttackOrBlock: true }),
    });
  };
  for (const eq of [...state.battlefield]) {
    if (eq.attachedTo === undefined) continue;
    const host = findPerm(state, eq.attachedTo);
    const aura = isType(eq.obj, 'Aura');
    if (!host || (!aura && (!isCreature(host.obj) || host.controller !== eq.controller))) {
      eq.attachedTo = undefined;
      // Un'Aura senza creatura va nel cimitero.
      if (aura) removePermanent(state, eq, 'graveyard');
      continue;
    }
    const b = scriptFor(eq.obj.card).equipBonus;
    if (b) add(host.obj.id, b);
  }
  for (const src of state.battlefield) {
    if (src.obj.token) continue;
    for (const a of scriptFor(src.obj.card).anthems) {
      for (const c of creaturesOf(state, src.controller)) if (!(a.others && c === src)) add(c.obj.id, a);
    }
  }
  for (const perm of state.battlefield) if (perm.tempBonus) add(perm.obj.id, perm.tempBonus);
  for (const perm of state.battlefield) {
    const b = bonus.get(perm.obj.id);
    perm.bonus = b;
    perm.obj.extraKeywords = b?.keywords;
  }
}

const sameTarget = (a: TargetRef, b: TargetRef) => a.kind === b.kind && a.id === b.id;

function resolveEffects(state: GameState, player: PlayerId, source: CardObject, effects: Effect[], targets: TargetRef[]) {
  let ti = 0;
  const p = state.players[player];
  for (const e of effects) {
    const target = effectNeedsTarget(e) ? targets[ti++] : undefined;
    // Un bersaglio non più legale annulla quell'effetto.
    if (effectNeedsTarget(e) && (!target || !legalTargets(state, player, e).some((x) => sameTarget(x, target)))) continue;
    switch (e.kind) {
      case 'draw':
        drawCards(state, player, e.n);
        log(state, `${p.name} pesca ${e.n} ${e.n === 1 ? 'carta' : 'carte'}.`, player);
        break;
      case 'gainLife':
        p.life += e.n;
        log(state, `${p.name} guadagna ${e.n} punti vita.`, player);
        break;
      case 'eachOpponentLoses':
        for (const o of opponents(state, player)) o.life -= e.n;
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
        if (gain > 0) state.players[ctrl].life += gain;
        break;
      }
      case 'bounce': {
        const perm = findPerm(state, (target as { id: number }).id)!;
        removePermanent(state, perm, 'hand');
        break;
      }
      case 'destroyAll':
        for (const c of state.battlefield.filter((x) => isCreature(x.obj))) destroy(state, c);
        log(state, 'Tutte le creature vengono distrutte.');
        break;
      case 'searchBasics': {
        const r = rng(state);
        const basics = p.library.filter((o) => /\bBasic\b/.test(typeLine(o)) && isLand(o));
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
      case 'token':
        for (let i = 0; i < e.n; i++) {
          const card: Card = {
            id: `token-${e.name}`,
            name: `${e.name} (pedina)`,
            manaCost: '',
            cmc: 0,
            typeLine: `Token Creature — ${e.name}`,
            oracleText: '',
            colors: e.colors,
            colorIdentity: e.colors,
            keywords: [],
            layout: 'token',
            legality: 'legal',
            firstReleased: '',
            power: String(e.power),
            toughness: String(e.toughness),
          };
          const obj: CardObject = { id: state.nextId++, card, owner: player, isCommander: false, token: { power: e.power, toughness: e.toughness, colors: e.colors, keywords: e.keywords } };
          enterBattlefield(state, obj, player);
        }
        log(state, `${p.name} crea ${e.n} ${e.name} ${e.power}/${e.toughness}.`, player);
        break;
      case 'scry': {
        // Semplificato: tiene le terre solo se ne ha poche, le altre carte sempre.
        const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
        const top = p.library.splice(0, e.n);
        const keep = top.filter((o) => !isLand(o) || lands < 5);
        const bottom = top.filter((o) => !keep.includes(o));
        p.library.unshift(...keep);
        p.library.push(...bottom);
        log(state, `${p.name} guarda le prime ${e.n} carte del grimorio${bottom.length ? ` e ne mette ${bottom.length} in fondo` : ''}.`, player);
        break;
      }
      case 'attach': {
        const eq = findPerm(state, source.id);
        const host = findPerm(state, (target as { id: number }).id);
        if (eq && host) {
          eq.attachedTo = host.obj.id;
          refreshAttachments(state);
          log(state, `${source.card.name} equipaggia ${host.obj.card.name}.`, player);
        }
        break;
      }
      case 'treasure':
        for (let i = 0; i < e.n; i++) createTreasure(state, player);
        log(state, `${p.name} crea ${e.n === 1 ? 'un Tesoro' : `${e.n} Tesori`}.`, player);
        break;
      case 'discard': {
        const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
        const worst = [...p.hand].sort((a, b) => discardValue(a, lands) - discardValue(b, lands)).slice(0, e.n);
        for (const o of worst) {
          p.hand.splice(p.hand.indexOf(o), 1);
          p.graveyard.push(o);
        }
        if (worst.length) log(state, `${p.name} scarta ${worst.map((o) => o.card.name).join(', ')}.`, player);
        break;
      }
      case 'pump': {
        const perms = e.target ? [findPerm(state, (target as { id: number }).id)!] : creaturesOf(state, player);
        for (const x of perms) {
          const cur = x.tempBonus ?? { power: 0, toughness: 0, keywords: [] };
          x.tempBonus = { power: cur.power + e.power, toughness: cur.toughness + e.toughness, keywords: [...cur.keywords, ...e.keywords] };
        }
        refreshAttachments(state);
        log(state, `${perms.length === 1 ? perms[0].obj.card.name : `Le creature di ${p.name}`} ${e.power || e.toughness ? `prend${perms.length === 1 ? 'e' : 'ono'} ${e.power >= 0 ? '+' : ''}${e.power}/${e.toughness >= 0 ? '+' : ''}${e.toughness}` : 'guadagna'}${e.keywords.length ? ` e ${e.keywords.join(', ')}` : ''} fino a fine turno.`, player);
        break;
      }
      case 'tap':
      case 'untap': {
        const x = findPerm(state, (target as { id: number }).id)!;
        x.tapped = e.kind === 'tap';
        log(state, `${x.obj.card.name} viene ${e.kind === 'tap' ? 'TAPpata' : 'STAPpata'}.`, player);
        break;
      }
      case 'returnLand': {
        const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj));
        const pick = [...lands].sort((a, b) => landReturnValue(a, source) - landReturnValue(b, source))[0];
        if (pick) removePermanent(state, pick, 'hand');
        break;
      }
      case 'loseLife':
        p.life -= e.n;
        log(state, `${p.name} perde ${e.n} punti vita.`, player);
        break;
      case 'counters': {
        const perms = e.on === 'self' ? state.battlefield.filter((x) => x.obj.id === source.id) : creaturesOf(state, player);
        for (const x of perms) x.counters = (x.counters ?? 0) + e.n;
        if (perms.length) log(state, `${e.n} segnalin${e.n === 1 ? 'o' : 'i'} +1/+1 su ${e.on === 'self' ? source.card.name : `ogni creatura di ${p.name}`}.`, player);
        break;
      }
    }
  }
}

function discardValue(o: CardObject, landsOnField: number): number {
  if (isLand(o)) return landsOnField >= 6 ? 0 : 5;
  return 10 - o.card.cmc;
}

/** Quale terra rimettere in mano: prima una base TAPpata, mai la terra rimbalzo stessa se c'è altro. */
function landReturnValue(p: Permanent, source: CardObject): number {
  let v = 0;
  if (p.obj.id === source.id) v += 10;
  if (!/\bBasic\b/.test(typeLine(p.obj))) v += 3;
  if (!p.tapped) v += 2;
  return v;
}

function createTreasure(state: GameState, player: PlayerId) {
  const card: Card = {
    id: 'token-treasure',
    name: 'Tesoro (pedina)',
    manaCost: '',
    cmc: 0,
    typeLine: 'Token Artifact — Treasure',
    oracleText: '{T}, Sacrifice this artifact: Add one mana of any color.',
    colors: [],
    colorIdentity: [],
    keywords: [],
    layout: 'token',
    legality: 'legal',
    firstReleased: '',
  };
  const obj: CardObject = { id: state.nextId++, card, owner: player, isCommander: false, isToken: true };
  enterBattlefield(state, obj, player);
}

function dealDamage(state: GameState, source: CardObject, target: TargetRef, n: number, deathtouch = false, lifelinkController?: PlayerId) {
  if (n <= 0) return;
  if (target.kind === 'player') {
    const pl = state.players[target.id];
    pl.life -= n;
    log(state, `${source.card.name} infligge ${n} danni a ${pl.name}.`);
  } else {
    const perm = findPerm(state, target.id);
    if (!perm) return;
    perm.damage += n;
    if (deathtouch) perm.deathtouched = true;
    log(state, `${source.card.name} infligge ${n} danni a ${perm.obj.card.name}.`);
  }
  if (lifelinkController !== undefined) state.players[lifelinkController].life += n;
}

export function destroy(state: GameState, perm: Permanent) {
  if (hasKw(perm.obj, 'indestructible')) return;
  removePermanent(state, perm, 'graveyard');
}

/** Toglie un permanente; un comandante torna nella zona di comando. */
function removePermanent(state: GameState, perm: Permanent, to: 'graveyard' | 'exile' | 'hand') {
  const i = state.battlefield.indexOf(perm);
  if (i < 0) return;
  state.battlefield.splice(i, 1);
  if (to === 'graveyard' && isCreature(perm.obj)) {
    fireTriggers(state, 'dies', [perm]);
    fireWatchers(state, 'creatureDies', perm);
  }
  const owner = state.players[perm.obj.owner];
  if (perm.obj.token || perm.obj.isToken || owner.lost) return;
  if (perm.obj.isCommander && to !== 'hand') {
    owner.commandZone.push(perm.obj);
    log(state, `${perm.obj.card.name} torna nella zona di comando.`);
    return;
  }
  const dest = to === 'graveyard' ? owner.graveyard : to === 'exile' ? owner.exile : owner.hand;
  dest.push(perm.obj);
  log(state, `${perm.obj.card.name} ${to === 'graveyard' ? 'muore' : to === 'exile' ? 'viene esiliata' : 'torna in mano'}.`);
}

// ————— combattimento —————

function declareAttackers(state: GameState, player: PlayerId, attacks: Attack[]) {
  const legal = new Set(possibleAttackers(state, player).map((p) => p.obj.id));
  const seen = new Set<number>();
  for (const a of attacks) {
    if (!legal.has(a.attacker) || seen.has(a.attacker)) throw new IllegalAction('Attaccante non valido.');
    if (a.defender === player || state.players[a.defender]?.lost !== false) throw new IllegalAction('Difensore non valido.');
    seen.add(a.attacker);
  }
  state.attacks = attacks;
  emptyPools(state);
  if (!attacks.length) {
    state.step = 'main2';
    return;
  }
  for (const a of attacks) {
    const perm = findPerm(state, a.attacker)!;
    if (!hasKw(perm.obj, 'vigilance')) perm.tapped = true;
  }
  const byDef = new Map<PlayerId, string[]>();
  for (const a of attacks) byDef.set(a.defender, [...(byDef.get(a.defender) ?? []), findPerm(state, a.attacker)!.obj.card.name]);
  for (const [d, names] of byDef) log(state, `${state.players[player].name} attacca ${state.players[d].name} con ${names.join(', ')}.`, player);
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
  fireTriggers(state, 'attacks', attacks.map((a) => findPerm(state, a.attacker)!));
}

function declareBlockers(state: GameState, player: PlayerId, blocks: Block[]) {
  const used = new Set<number>();
  for (const b of blocks) {
    const blocker = findPerm(state, b.blocker);
    const attacker = findPerm(state, b.attacker);
    const atk = state.attacks.find((a) => a.attacker === b.attacker);
    if (!blocker || !attacker || !atk || atk.defender !== player || blocker.controller !== player) throw new IllegalAction('Blocco non valido.');
    if (used.has(b.blocker) || !canBlock(blocker, attacker)) throw new IllegalAction(`${blocker.obj.card.name} non può bloccare ${attacker.obj.card.name}.`);
    used.add(b.blocker);
  }
  // Minaccia: servono almeno due bloccanti.
  for (const a of state.attacks.filter((x) => x.defender === player)) {
    const n = blocks.filter((b) => b.attacker === a.attacker).length;
    const atk = findPerm(state, a.attacker)!;
    if (n === 1 && hasKw(atk.obj, 'menace')) throw new IllegalAction(`${atk.obj.card.name} ha minaccia: servono almeno due bloccanti.`);
  }
  state.blocks.push(...blocks);
  for (const b of blocks) log(state, `${findPerm(state, b.blocker)!.obj.card.name} blocca ${findPerm(state, b.attacker)!.obj.card.name}.`, player);
  state.pendingBlockers.shift();
  // settle() passa al prossimo difensore o risolve il combattimento.
}

function resolveCombat(state: GameState) {
  const hasFirst = (p: Permanent) => hasKw(p.obj, 'first strike') || hasKw(p.obj, 'double strike');
  const hasRegular = (p: Permanent) => !hasKw(p.obj, 'first strike') || hasKw(p.obj, 'double strike');
  const anyFirst = state.battlefield.some((p) => hasFirst(p) && (state.attacks.some((a) => a.attacker === p.obj.id) || state.blocks.some((b) => b.blocker === p.obj.id)));
  if (anyFirst) {
    combatDamageStep(state, hasFirst);
    applyLethalDamage(state);
  }
  combatDamageStep(state, hasRegular);
}

function combatDamageStep(state: GameState, strikes: (p: Permanent) => boolean) {
  for (const a of state.attacks) {
    const atk = findPerm(state, a.attacker);
    const blockers = state.blocks.filter((b) => b.attacker === a.attacker).map((b) => findPerm(state, b.blocker)).filter((x): x is Permanent => !!x);
    const wasBlocked = state.blocks.some((b) => b.attacker === a.attacker);
    // I bloccanti colpiscono l'attaccante.
    if (atk) {
      for (const bl of blockers) if (strikes(bl)) dealDamage(state, bl.obj, { kind: 'perm', id: atk.obj.id }, power(bl), hasKw(bl.obj, 'deathtouch'), hasKw(bl.obj, 'lifelink') ? bl.controller : undefined);
    }
    if (!atk || !strikes(atk)) continue;
    let dmg = power(atk);
    const dt = hasKw(atk.obj, 'deathtouch');
    const ll = hasKw(atk.obj, 'lifelink') ? atk.controller : undefined;
    if (!wasBlocked) {
      dealCombatToPlayer(state, atk, a.defender, dmg, ll);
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
    if (dmg > 0 && hasKw(atk.obj, 'trample')) dealCombatToPlayer(state, atk, a.defender, dmg, ll);
  }
}

function dealCombatToPlayer(state: GameState, atk: Permanent, defender: PlayerId, n: number, lifelink?: PlayerId) {
  dealDamage(state, atk.obj, { kind: 'player', id: defender }, n, false, lifelink);
  if (n > 0) fireTriggers(state, 'combatDamagePlayer', [atk]);
  if (atk.obj.isCommander && n > 0) {
    const d = state.players[defender];
    d.commanderDamage[atk.obj.id] = (d.commanderDamage[atk.obj.id] ?? 0) + n;
  }
}

function applyLethalDamage(state: GameState) {
  for (const perm of [...state.battlefield]) {
    if (!isCreature(perm.obj)) continue;
    if (toughness(perm) <= 0 || (perm.damage > 0 && (perm.damage >= toughness(perm) || perm.deathtouched))) {
      if (toughness(perm) > 0 && hasKw(perm.obj, 'indestructible')) continue;
      removePermanent(state, perm, 'graveyard');
    }
  }
}

// ————— azioni basate sullo stato —————

export function checkStateBased(state: GameState) {
  refreshAttachments(state);
  applyLethalDamage(state);
  refreshAttachments(state);
  for (const p of state.players) {
    if (p.lost) continue;
    let reason: string | undefined;
    if (p.life <= 0) reason = 'punti vita a zero';
    else if (p.drewFromEmpty) reason = 'ha pescato da un grimorio vuoto';
    else if (Object.values(p.commanderDamage).some((d) => d >= COMMANDER_DAMAGE_TO_LOSE)) reason = '21 danni da un comandante';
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

function loses(state: GameState, p: PlayerState, reason: string) {
  p.lost = true;
  p.lostReason = reason;
  log(state, `${p.name} perde la partita (${reason}).`, p.id);
  // I suoi permanenti lasciano la partita.
  state.battlefield = state.battlefield.filter((perm) => perm.controller !== p.id && perm.obj.owner !== p.id);
  state.attacks = state.attacks.filter((a) => a.defender !== p.id && findPerm(state, a.attacker));
}

export function winnerName(state: GameState): string | undefined {
  return state.winner === undefined ? undefined : state.players[state.winner].name;
}

/** Valore delle carte dal costo, per l'IA. */
export function cmcOf(o: CardObject): number {
  return o.card.cmc;
}
