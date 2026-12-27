/**
 * Copiare magie e abilità in pila e cambiarne i bersagli.
 *
 * Una copia di magia è un nuovo oggetto in pila (`copy: true`, lanciata gratis) con gli stessi
 * bersagli: chi la controlla può sceglierne di nuovi (`newTargets13` in game.ts).
 */
import { copyPlus30 } from './w30-statics-more.ts';
import { notePerm } from './turn-log.ts';
import { refill, registerMemory } from '../memory.ts';
import type { TargetRef } from '../types.ts';
import { effectNeedsTarget, isPlayable, spec16Ok } from '../abilities.ts';
import { parseCost, planPayment } from '../mana.ts';
import {
  alivePlayers,
  askOpt10,
  bag,
  pay,
  bestFirst,
  castCopy12,
  castSpec16,
  cmcOf,
  colorsOf,
  findPerm,
  isType,
  legalTargets,
  log,
  newTargets13,
  opponents,
  pickCards11,
  pushStack,
  sameTarget,
  scriptX29,
} from '../game.ts';
import type { CardObject, GameState, PlayerId, StackItem } from '../types.ts';
import { loseLife } from './life.ts';
import { c9, data, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

const isInstantOrSorcery = (o: CardObject) => isType(o, 'Instant') || isType(o, 'Sorcery');
const stackTarget = (state: GameState, target: TargetRef | undefined) => (target?.kind === 'stack' ? state.stack.find((x) => x.id === target.id) : undefined);

/** Una copia non è lanciata: se la carta ha "When you cast this spell", il registro dice perché non si innesca di nuovo. */
const notCast = (it: StackItem) => (/\bwhen you cast this spell\b/i.test(it.source.card.oracleText) ? ' La copia non è lanciata: "quando lanci questa magia" non si innesca di nuovo.' : '');

/** Copia la magia `it` per `player` (stesso oggetto carta, lanciata gratis), poi nuovi bersagli. */
export function copySpell(state: GameState, player: PlayerId, source: CardObject, it: StackItem) {
  if (scriptX29(it.source, 'nocopy30')) { log(state, `${it.source.card.name} non si può copiare.`, player); return; }
  const cp: StackItem = { ...it, id: state.nextId++, controller: player, copy: true, castFree: true, text: `Copia di ${it.source.card.name}`, ...(it.targets && { targets: [...it.targets] }) };
  pushStack(state, cp);
  log(state, `${state.players[player].name} copia ${it.source.card.name}.${notCast(it)}`, player);
  notePerm(state, 'copy', { obj: it.source, controller: player });
  newTargets13(state, player, source, cp);
}

/** Copia la magia `it` per `player` con un nuovo oggetto carta (una pedina, se è un permanente). */
let CP30 = false;
export function copyStackItem(state: GameState, player: PlayerId, it: StackItem) {
  const copy: CardObject = { ...it.source, id: state.nextId++, owner: player, isCommander: false, x11: { ...(it.source.x11 ?? {}), copy: true } };
  if (!isInstantOrSorcery(it.source)) copy.isToken = true;
  const cp: StackItem = { ...it, id: state.nextId++, source: copy, controller: player, ...(it.targets && { targets: [...it.targets] }) };
  pushStack(state, cp);
  log(state, `${state.players[player].name} copia ${it.source.card.name}.${notCast(it)}`, player);
  notePerm(state, 'copy', { obj: copy, controller: player });
  newTargets13(state, player, it.source, cp);
  if (!CP30) { CP30 = true; try { for (let k = copyPlus30(state, player); k > 0; k--) copyStackItem(state, player, it); } finally { CP30 = false; } }
}

/** Copia un'abilità in pila per `player`, poi nuovi bersagli. */
function copyAbility(state: GameState, player: PlayerId, source: CardObject, id: number) {
  const it = state.stack.find((x) => x.id === id);
  if (!it) return;
  const cp: StackItem = { ...it, id: state.nextId++, controller: player, ...(it.targets && { targets: [...it.targets] }) };
  pushStack(state, cp);
  log(state, `${state.players[player].name} copia l'abilità di ${it.source.card.name}.`, player);
  newTargets13(state, player, source, cp);
}

/** I parametri di "Copy target [tipo] spell [you control] [with mana value N or less] [twice]". */
interface CopyTarget {
  /** "instant or sorcery", "red instant"…; vuoto = qualsiasi istantaneo o stregoneria. */
  spells: string;
  yoursOnly: boolean;
  times: number;
  maxManaValue?: number;
}
const readCopyTarget = (s: string): CopyTarget => {
  const f = JSON.parse(s) as { sp: string; you: boolean; n?: number; mv?: number };
  return { spells: f.sp, yoursOnly: f.you, times: Number(f.n ?? 1), maxManaValue: f.mv };
};

/** La magia `it` si può bersagliare con "Copy target … spell" (parametri come nel copione, campo s)? */
export function copyTargetOk(it: StackItem, player: PlayerId, s: string): boolean {
  return copyTargetMatches(it, player, readCopyTarget(s));
}
function copyTargetMatches(it: StackItem, player: PlayerId, p: CopyTarget): boolean {
  if (p.yoursOnly && it.controller !== player) return false;
  if (p.maxManaValue !== undefined && cmcOf(it.source) > p.maxManaValue) return false;
  if (!isInstantOrSorcery(it.source)) return false;
  return !p.spells || p.spells.split(' or ').some((a) => castSpec16(it.source, a));
}

/** Le abilità in pila che `player` può copiare (k: activated/triggered; src: tipo della fonte). */
function copyableAbilities(state: GameState, player: PlayerId, source: CardObject, f: { kinds: string; sourceType: string }): StackItem[] {
  return state.stack.filter((it) => it.controller === player && !it.choice && it.source !== source
    && (it.kind === 'trigger' ? f.kinds !== 'activated' : it.kind === 'ability' ? f.kinds !== 'triggered' : false)
    && (!f.sourceType || (f.sourceType === 'colorless' ? colorsOf(it.source).length === 0 : f.sourceType === 'creature' || f.sourceType === 'artifact' ? isType(it.source, f.sourceType === 'creature' ? 'Creature' : 'Artifact') : castSpec16(it.source, f.sourceType))));
}

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Copy target instant or sorcery spell\. You may choose new targets for the copy$/.test(s)) return [copyTargetSpell.make({ returnToHand: false })];
  if (/^Copy target instant or sorcery spell, then return it to its owner's hand\. You may choose new targets for the copy$/.test(s)) return [copyTargetSpell.make({ returnToHand: true })];
  if (/^Copy target instant spell, sorcery spell, activated ability, or triggered ability\. You may choose new targets for the copy$/.test(s)) return [copyTargetSpell.make({ returnToHand: false })];
  if (/^(?:You may choose new targets for target spell or ability|Change the target of target spell or ability with a single target)$/.test(s)) return [changeTarget.make({ spellsOnly: false, loseLife: false })];
  if (/^Change the target of target spell with a single target$/.test(s)) return [changeTarget.make({ spellsOnly: true, loseLife: false })];
  if (/^Change the target of target spell with a single target\. You lose life equal to that spell's mana value$/.test(s)) return [changeTarget.make({ spellsOnly: true, loseLife: true })];
  if (/^[Cc]opy (?:that spell|it), except the copy isn't legendary$/.test(s)) return [c9('copyNL25')];
  if ((m = /^[Cc]opy (?:that spell|it|the spell|that spell or ability)( twice| an additional time| three times)?(?:\. You may choose new targets for the cop(?:y|ies))?$/.exec(s))) {
    const k = m[1] === ' twice' ? 2 : m[1] === ' three times' ? 3 : 1;
    return Array.from({ length: k }, () => c9('copySpellCast11'));
  }
  if ((m = /^Copy target ([a-z ,]*?)spell(?: you control)?(?: with mana value (\d+) or less)?( twice)?(?:\. You may choose new targets for the cop(?:y|ies))?$/.exec(s))) {
    const sp = m[1].trim().replace(/,? or /g, ' or ').replace(/, /g, ' or ');
    if (!sp || spec16Ok(sp)) return [copyTargetSpells.make({ spells: sp, yoursOnly: / you control/.test(s), times: m[3] ? 2 : 1, ...(m[2] && { maxManaValue: Number(m[2]) }) })];
  }
  if ((m = /^Copy target (activated or triggered|triggered|activated) ability you control(?: from an? (colorless|creature|artifact) source)?(?:\. You may choose new targets for the copy)?$/.exec(s))) {
    return [copyTargetAbility.make({ kinds: m[1], sourceType: m[2] ?? '' })];
  }
  return undefined;
});

/** "Copy target instant or sorcery spell" (returnToHand: poi la magia torna in mano al proprietario). */
export const copyTargetSpell = defineTypedEffect<{ returnToHand: boolean }>({
  id: 'copySpell',
  encode: (p) => ({ target: 'spell', ...(p.returnToHand && { n: 1 }) }),
  decode: (e) => ({ returnToHand: e.n === 1 }),
  resolve: ({ state, player, source, p, target }) => {
    const it = stackTarget(state, target);
    if (!it || it.kind !== 'spell' || !isInstantOrSorcery(it.source)) return true;
    copySpell(state, player, source, it);
    if (p.returnToHand) {
      state.stack.splice(state.stack.indexOf(it), 1);
      if (!it.copy) state.players[it.source.owner].hand.push(it.source);
      log(state, `${it.source.card.name} torna in mano al suo proprietario.`, player);
    }
    return true;
  },
});

/** "Copy target [tipo] spell …" (anche due volte). */
export const copyTargetSpells = defineTypedEffect<CopyTarget>({
  id: 'copy20',
  encode: (p) => ({ target: 'spell', s: JSON.stringify({ sp: p.spells, you: p.yoursOnly, n: p.times, ...(p.maxManaValue !== undefined && { mv: p.maxManaValue }) }) }),
  decode: (e) => readCopyTarget(String(e.s)),
  resolve: ({ state, player, source, p, target }) => {
    const it = stackTarget(state, target);
    if (!it || it.kind !== 'spell' || !copyTargetMatches(it, player, p)) return true;
    for (let i = 0; i < p.times; i++) copySpell(state, player, source, it);
    return true;
  },
});

/** "Copy that spell" negli inneschi di lancio: la magia dell'evento. */
defineEffect({
  id: 'copySpellCast11',
  resolve: ({ state, player, item }) => {
    const it = state.stack.find((s) => s.kind === 'spell' && s.source.id === item?.subject);
    if (it) copyStackItem(state, player, it);
    return true;
  },
});

/** Ondata 25: "copy it, except the copy isn't legendary" (Iron Man, Bleeding Edge). */
defineEffect({
  id: 'copyNL25',
  resolve: ({ state, player, item }) => {
    const it = state.stack.find((s) => s.kind === 'spell' && s.source.id === item?.subject);
    if (!it) return true;
    copyStackItem(state, player, it);
    const cp = state.stack[state.stack.length - 1];
    if (cp && cp !== it && cp.source.id !== it.source.id) cp.source = { ...cp.source, card: { ...cp.source.card, typeLine: cp.source.card.typeLine.replace(/\bLegendary /, '') } };
    return true;
  },
});

/** Ondata 25: "<magie> you cast have replicate {C}" (Hugh): paga {C} quante volte vuoi, una copia per volta. */
defineEffect<{ s?: string }>({
  id: 'repl25',
  resolve: ({ state, player, source, e, item }) => {
    const it = state.stack.find((s) => s.kind === 'spell' && s.source.id === item?.subject);
    const cost = e.s ?? '{1}';
    if (!it) return true;
    let k = 0;
    while (k < 5 && planPayment(state, player, parseCost(cost.repeat(k + 1)))) k++;
    if (!k) return true;
    bag(source).repl25 = `${it.id}|${cost}`;
    askOpt10(state, player, source, { why: 'repl25', options: [...Array(k + 1).keys()].map((n) => `${n} volte`), min: 1, max: 1, ai: [k] }, `replicare ${cost}: quante volte paghi?`);
    return true;
  },
  pick: ({ state, player, picks, src }) => {
    if (!src) return true;
    const [id, cost] = String(src.x11?.repl25 ?? '').split('|');
    const n = picks[0] ?? 0;
    const it = state.stack.find((s) => s.id === Number(id));
    const plan = n > 0 ? planPayment(state, player, parseCost(cost.repeat(n))) : undefined;
    if (!it || !plan) return true;
    pay(state, player, plan);
    for (let i = 0; i < n; i++) copyStackItem(state, player, it);
    return true;
  },
});

/** "When you next cast a … spell this turn, copy that spell" (il lancio lo legge game.ts da st11.nc21). */
defineTypedEffect<{ spells: string; times: number }>({
  id: 'nextCopy21',
  // La frase resta in abilities.ts.
  encode: (p) => ({ s: p.spells, n: p.times }),
  decode: (e) => ({ spells: String(e.s), times: e.n ?? 1 }),
  resolve: ({ state, player, source, p }) => {
    const s11 = (state.x11 ??= {}) as Record<string, unknown>;
    ((s11.nc21 ??= []) as unknown[]).push({ p: player, turn: state.turn, spec: p.spells, src: source, n: p.times });
    return true;
  },
});

/** "Copy target activated/triggered ability you control". */
export const copyTargetAbility = defineTypedEffect<{ kinds: string; sourceType: string }>({
  id: 'copyAb21',
  encode: (p) => ({ s: JSON.stringify({ k: p.kinds, src: p.sourceType }) }),
  decode: (e) => {
    const f = data<{ k: string; src: string }>(e);
    return { kinds: f.k, sourceType: f.src };
  },
  resolve: ({ state, player, source, p }) => {
    const its = copyableAbilities(state, player, source, p);
    if (!its.length) return true;
    if (state.players[player].isHuman) {
      askOpt10(state, player, source, { why: 'copyAb21', options: its.map((it) => `${it.source.card.name}: ${it.text.slice(0, 60)}`), min: 1, max: 1, ai: [its.length - 1], ids: its.map((it) => it.id) }, 'quale abilità copi?');
      return true;
    }
    copyAbility(state, player, source, its[its.length - 1].id);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    if (picks.length) copyAbility(state, player, src, ids[picks[0]]);
    return true;
  },
});

/** Copia una tua abilità innescata in pila (Strionic Resonator). */
defineEffect({
  id: 'copyTrigger11',
  resolve: ({ state, player, source }) => {
    const trs = state.stack.filter((it) => it.kind === 'trigger' && it.controller === player && !it.choice);
    if (!trs.length) return true;
    askOpt10(state, player, source, { why: 'copyTrigger11', options: trs.map((it) => `${it.source.card.name}: ${it.text.slice(0, 60)}`), min: 1, max: 1, ai: [trs.length - 1], ids: trs.map((it) => it.id) }, 'quale abilità innescata copi?');
    return true;
  },
  pick: ({ state, player, picks, ids }) => {
    const it = state.stack.find((s) => s.id === ids[picks[0]]);
    if (it) {
      pushStack(state, { ...it, id: state.nextId++ });
      log(state, `${state.players[player].name} copia l'abilità di ${it.source.card.name}.`, player);
    }
    return true;
  },
});

/** Esilia una carta dal cimitero; poi si può lanciarne una copia gratis. */
defineTypedEffect<{ what: string; upToOne: boolean; whose: 'you' | 'opp' | 'any' }>({
  id: 'exCopy23',
  // La frase resta in abilities.ts.
  encode: (p) => ({ s: JSON.stringify({ spec: p.what, upTo: p.upToOne, w: p.whose }) }),
  decode: (e) => {
    const d = data<{ spec: string; upTo: boolean; w: 'you' | 'opp' | 'any' }>(e);
    return { what: d.spec, upToOne: d.upTo, whose: d.w };
  },
  resolve: ({ state, player, source, p }) => {
    const graves = p.whose === 'you' ? [state.players[player]] : p.whose === 'opp' ? opponents(state, player) : alivePlayers(state);
    const cs = graves.flatMap((q) => q.graveyard).filter((o) => o !== source && castSpec16(o, p.what));
    if (!cs.length) return true;
    pickCards11(state, player, source, 'exCopy23', bestFirst(cs), 'quale carta esili dal cimitero (potrai lanciarne una copia gratis)?', p.upToOne ? 0 : 1, 1);
    return true;
  },
  pick: ({ state, player, choice, picks, ids, src }) => {
    if (!src) return false;
    if (choice.why === 'exCopy23:cast') {
      const o = state.players.flatMap((q) => q.exile).find((x) => x.id === ids[0]);
      if (picks[0] === 0 && o) castCopy12(state, player, o);
      return true;
    }
    const o = state.players.flatMap((q) => q.graveyard).find((x) => x.id === ids[picks[0] ?? -1]);
    if (!o) return true;
    const q = state.players[o.owner];
    q.graveyard.splice(q.graveyard.indexOf(o), 1);
    q.exile.push(o);
    log(state, `${state.players[player].name} esilia ${o.card.name} dal cimitero.`, player);
    askOpt10(state, player, src, { why: 'exCopy23:cast', options: [`Lancia una copia di ${o.card.name} gratis`, 'Non lanciarla'], min: 1, max: 1, ai: [isPlayable(o.card) ? 0 : 1], ids: [o.id] }, `lanci una copia di ${o.card.name} senza pagarne il costo?`);
    return true;
  },
});

/** Le scelte in sospeso di "retarget": la magia e i nuovi bersagli possibili. */
const RETARGET = new Map<number, { item: number; opts: TargetRef[] }>();
registerMemory('retarget', () => new Map(RETARGET), (v) => refill(RETARGET, v));

/** "Change the target of target spell (or ability) with a single target" (loseLife: e perdi punti vita pari al suo valore di mana). */
export const changeTarget = defineTypedEffect<{ spellsOnly: boolean; loseLife: boolean }>({
  id: 'retarget',
  encode: (p) => ({ target: 'spell', ...(p.loseLife ? { n: 1 } : p.spellsOnly ? { n: 2 } : {}) }),
  decode: (e) => ({ spellsOnly: e.n === 1 || e.n === 2, loseLife: e.n === 1 }),
  resolve: ({ state, player, source, p, target }) => {
    const it = stackTarget(state, target);
    if (!it) return true;
    if (p.loseLife) {
      loseLife(state, player, cmcOf(it.source));
      log(state, `${state.players[player].name} perde ${cmcOf(it.source)} punti vita.`, player);
    }
    const eff = it.effects.filter(effectNeedsTarget);
    if (eff.length > 1 && eff.length === it.targets?.length) {
      newTargets13(state, player, source, it, true);
      return true;
    }
    if (eff.length !== 1 || it.targets?.length !== 1) return true;
    const cur = it.targets[0];
    const opts = legalTargets(state, it.controller, eff[0], it.source).filter((t) => !sameTarget(t, cur));
    if (!opts.length) return true;
    const label = (t: TargetRef) => (t.kind === 'player' ? state.players[t.id].name : t.kind === 'perm' ? `${findPerm(state, t.id)?.obj.card.name ?? '?'} (${state.players[findPerm(state, t.id)?.controller ?? 0].name})` : 'magia');
    const ctrlOf = (t: TargetRef) => (t.kind === 'player' ? t.id : t.kind === 'perm' ? findPerm(state, t.id)?.controller : undefined);
    const score = (t: TargetRef) => (ctrlOf(t) === player ? -10 : ctrlOf(t) === it.controller ? 5 : 2);
    const best = opts.map((t, i) => ({ i, s: score(t) })).sort((a, b) => b.s - a.s)[0];
    RETARGET.set(source.id, { item: it.id, opts });
    askOpt10(state, player, source, { why: 'retarget', options: opts.map(label), min: 0, max: 1, ai: best.s > score(cur) ? [best.i] : [] }, `nuovo bersaglio per ${it.source.card.name}? (ora: ${label(cur)})`);
    return true;
  },
  pick: ({ state, player, picks, src }) => {
    if (!src) return false;
    const r = RETARGET.get(src.id);
    RETARGET.delete(src.id);
    const it = r && state.stack.find((x) => x.id === r.item);
    const t = r?.opts[picks[0] ?? -1];
    if (!it || !t || !it.targets) return true;
    it.targets = [t];
    log(state, `${it.source.card.name} ora ha un nuovo bersaglio.`, player);
    return true;
  },
});

/** Spellskite: la magia bersaglio con un solo bersaglio ora bersaglia ~. */
defineEffect({
  id: 'retargetSelf11',
  resolve: ({ state, player, source, target }) => {
    const it = stackTarget(state, target);
    const sp = findPerm(state, source.id);
    if (!it || !sp || it.targets?.length !== 1 || !isInstantOrSorcery(it.source)) return true;
    askOpt10(state, player, source, { why: 'retargetSelf11', options: [`Sì: ${it.source.card.name} ora bersaglia ${source.card.name}`, 'No'], min: 1, max: 1, ai: [it.controller !== player ? 0 : 1], ids: [it.id] }, 'cambi il bersaglio della magia?');
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    const it = state.stack.find((s) => s.id === ids[0]);
    if (picks[0] === 0 && it) {
      it.targets = [{ kind: 'perm', id: src.id }];
      log(state, `${it.source.card.name} ora bersaglia ${src.card.name}.`, player);
    }
    return true;
  },
});
