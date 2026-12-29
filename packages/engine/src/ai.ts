/**
 * IA avversaria, a regole: valuta le giocate con euristiche semplici e
 * ragiona sul tavolo a quattro (chi è la minaccia, chi è più debole).
 */
import { planAttacks, planBlocks } from './ai-combat.ts';
import { HARD_MS, idleValue, lookAhead, otherTargets, wastesToken, tryActions } from './ai-look.ts';
import { fixColors } from './decks.ts';
import { HAND } from './ai-value.ts';
import { Rng } from './rng.ts';
import { AIM29 } from './mechanics/w29-triggers-lib.ts';
import type { Effect } from './abilities.ts';
import { X_N, effectNeedsTarget, scriptFor, withX } from './abilities.ts';
import { altCast,
  extraCombats11, alt10Usable, additionalSacrifice, pitchCards10, canBlock, castView, casualtyCandidates, bargainCandidates, creatureTypesFor, ninjutsuOptions, canPayUpkeep, canTurnFaceUp, sacrificeCandidates, unearthable, suspendable, graveReturnable, castableCards, colorsOf, costOf, creaturesOf, crewPick, morphCastable, stationCrew, findPerm, hasKw, isCreature, isLand, isType, typeLine, legalTargets,
  forcedAttacks30, MAX_HAND, maxHand20, isInstantSpeed, faceOptions15, withFace15, activatableAbilities, maxX, modalEffects, modeCount, mulliganBottom, mustAttack, opponents, perform, planCast, playableLands,
  possibleAttackers, chargeOf, bothOk21, power, spellEffectsOf, mustTarget, stackTargetsNeeded, toughness,
  emblemPerms,
} from './game.ts';
import { ACT31, withTaken29 } from './mechanics/registry.ts';
import { costValue, parseCost, planPayment } from './mana.ts';
import { log28 } from './mechanics/turn-log.ts';
import type { Action, Attack, Block, CardObject, Choice, GameState, Permanent, PlayerId, StackItem, TargetRef } from './types.ts';

/** Valore di un permanente sul tavolo (quanto vale toglierlo o tenerlo). */
export function permValue(p: Permanent): number {
  if (isCreature(p.obj)) {
    let v = power(p) * 1.5 + toughness(p) + p.obj.card.cmc * 0.5;
    for (const k of ['flying', 'trample', 'deathtouch', 'lifelink', 'double strike', 'first strike', 'menace', 'indestructible']) {
      if (hasKw(p.obj, k as never)) v += 1.5;
    }
    if (p.obj.isCommander) v += 4;
    return v;
  }
  if (isLand(p.obj)) return 1;
  if (isType(p.obj, 'Planeswalker')) return 3 + (p.loyalty ?? 0) * 0.8 + p.obj.card.cmc * 0.5;
  return 2 + p.obj.card.cmc * 0.7;
}

/** Quanto un avversario è pericoloso per `me`. */
export function threat(state: GameState, me: PlayerId, opp: PlayerId): number {
  const o = state.players[opp];
  const board = state.battlefield.filter((p) => p.controller === opp).reduce((s, p) => s + permValue(p), 0);
  const cmdDmgToMe = Object.entries(state.players[me].commanderDamage)
    .filter(([id]) => state.battlefield.some((p) => p.obj.id === Number(id) && p.controller === opp) || state.players[opp].commandZone.some((c) => c.id === Number(id)))
    .reduce((s, [, d]) => s + d, 0);
  return board + o.life * 0.2 + cmdDmgToMe * 0.8 + o.hand.length * 0.5;
}

function effectScore(state: GameState, me: PlayerId, e: Effect): number {
  switch (e.kind) {
    case 'draw':
      return 2.2 * e.n;
    case 'treasure':
      return 1.5 * e.n;
    case 'discard':
      return -1.5 * e.n;
    case 'pump':
      if (e.self) return state.step === 'main1' && state.active === me ? (e.power + e.keywords.length) * 0.9 : -1;
      return e.target ? 0.5 : creaturesOf(state, me).length * 0.6;
    case 'returnLand':
      return -0.5;
    case 'monarch':
      return state.monarch === me ? 0 : 5;
    case 'delayedDraw':
      return 2 * e.n;
    case 'levelCounter':
      return 2;
    case 'station':
      return (e.n ?? 0) * 0.6;
    case 'mill':
      return 0.2 * e.n;
    case 'artifactToken':
      return 1.5 * e.n;
    case 'counters':
      return e.n * (e.on === 'self' ? 1 : creaturesOf(state, me).length * 0.8);
    case 'scry':
      return e.n * 0.4;
    case 'loseLife':
      return -e.n * (state.players[me].life < 15 ? 0.5 : 0.2);
    case 'gainLife':
      return state.players[me].life < 20 ? e.n * 0.3 : e.n * 0.1;
    case 'monstrosity':
      return e.n * 1.2;
    case 'tutor':
      return e.top ? 1.5 : 3;
    case 'raiseDead':
      return state.players[me].graveyard.length ? 2.5 : 0;
    case 'untapLands':
      return e.n * 0.4;
    case 'energy':
      return e.n * 0.3;
    case 'playerDraw':
      return e.who === 'each' ? e.n * (1 - opponents(state, me).length * 0.3) : 0;
    case 'playerDiscard':
      return e.who === 'eachOpponent' ? e.n * opponents(state, me).length * 0.6 : 0;
    case 'returnSelfToHand':
      return 2;
    case 'extraLand':
      return state.players[me].hand.some(isLand) ? 1.5 : 0.2;
    case 'eachOpponentLoses':
    case 'damageEachOpponent':
      return e.n * opponents(state, me).length * 0.6;
    case 'searchBasics':
      return state.turn < 12 ? 4 + e.toBattlefield * 2 : 1.5;
    case 'token':
      return e.n * (e.power + e.toughness) * 0.7;
    case 'destroyAll': {
      const mine = creaturesOf(state, me).reduce((s, p) => s + permValue(p), 0);
      const theirs = state.battlefield.filter((p) => p.controller !== me && isCreature(p.obj)).reduce((s, p) => s + permValue(p), 0);
      return theirs - mine * 1.3 - 4;
    }
    case 'damageEachCreature': {
      let v = 0;
      for (const p of state.battlefield.filter((x) => isCreature(x.obj))) if (toughness(p) - p.damage <= e.n) v += p.controller === me ? -permValue(p) : permValue(p);
      return v - 2;
    }
    default:
      return ACT31.score?.(e, state, me) ?? 0;
  }
}

/** Quanto è pericolosa per `me` una magia in pila (per decidere se neutralizzarla). */
export function stackThreat(state: GameState, me: PlayerId, it: StackItem): number {
  if (it.controller === me) return -100;
  const o = it.source;
  let v = o.card.cmc * 0.9;
  if (isCreature(o)) v += (parseInt(o.card.power ?? '0', 10) || 0) * 0.5;
  if (o.isCommander) v += 2;
  for (const t of it.targets ?? []) {
    if (t.kind === 'player' && t.id === me) v += 3;
    if (t.kind === 'perm') {
      const p = findPerm(state, t.id);
      if (p?.controller === me) v += 2 + permValue(p) * 0.5;
    }
    if (t.kind === 'stack' && state.stack.find((x) => x.id === t.id)?.controller === me) v += 5;
  }
  for (const e of it.effects) {
    if (e.kind === 'destroyAll' || e.kind === 'damageEachCreature') v += creaturesOf(state, me).reduce((s, p) => s + permValue(p), 0) * 0.5;
    if (e.kind === 'eachOpponentLoses' || e.kind === 'damageEachOpponent') v += e.n;
  }
  return v + threat(state, me, it.controller) * 0.03;
}

/** Sceglie il bersaglio migliore per un effetto mirato. */
function bestTarget(state: GameState, me: PlayerId, e: Effect, source?: CardObject): { t: TargetRef; v: number } | undefined {
  const opts = legalTargets(state, me, e, source).filter((t) => !wastesToken(state, me, e, source, t));
  if (e.kind === 'c9') return bestTarget9(state, me, e, opts);
  if (e.kind === 'counter' || e.kind === 'counterSpecial') {
    let best: { t: TargetRef; v: number } | undefined;
    for (const t of opts) {
      const it = state.stack.find((x) => x.id === t.id);
      if (!it) continue;
      // "A meno che paghi {N}": inutile se l'avversario può pagare.
      if (e.kind === 'counter' && e.unless && planPayment(state, it.controller, { generic: e.unless, pips: [] })) continue;
      const v = stackThreat(state, me, it) - 4;
      if (v > 0 && (!best || v > best.v)) best = { t, v };
    }
    return best;
  }
  if (e.kind === 'chooseDiscard') {
    const t = opts.map((x) => ({ t: x, n: state.players[x.id].hand.length + threat(state, me, x.id) * 0.1 })).sort((a, b) => b.n - a.n)[0];
    return t && state.players[t.t.id].hand.length ? { t: t.t, v: 2 } : undefined;
  }
  if (e.kind === 'stun') {
    const best = opts.map((t) => findPerm(state, t.id)!).filter((p) => p && p.controller !== me).sort((a, b) => permValue(b) - permValue(a))[0];
    return best ? { t: { kind: 'perm', id: best.obj.id }, v: permValue(best) * 0.4 } : undefined;
  }
  if (e.kind === 'threaten') {
    // Prende in prestito la creatura avversaria più forte, solo se può ancora attaccare in questo turno.
    if (state.active !== me || state.step !== 'main1') return undefined;
    const best = opts.map((t) => findPerm(state, t.id)!).filter((p) => p && isCreature(p.obj)).sort((a, b) => power(b) - power(a))[0];
    return best && power(best) >= 2 ? { t: { kind: 'perm', id: best.obj.id }, v: power(best) + permValue(best) * 0.2 } : undefined;
  }
  if (e.kind === 'counters' && e.on === 'target') {
    const mine = creaturesOf(state, me).sort((a, b) => permValue(b) - permValue(a))[0];
    return mine ? { t: { kind: 'perm', id: mine.obj.id }, v: e.n * 1.2 } : undefined;
  }
  if (e.kind === 'attach' || e.kind === 'pump' || e.kind === 'tap' || e.kind === 'untap') {
    // Aure ed equipaggiamenti "buoni" sulle mie creature migliori; quelli "cattivi" (Pacifismo) sulle loro.
    const bonus = source ? scriptFor(source.card).equipBonus : undefined;
    const harmful = e.kind === 'tap' || !!bonus?.cantAttackOrBlock || (e.kind === 'pump' && e.power < 0);
    let best: { t: TargetRef; v: number } | undefined;
    for (const t of opts) {
      if (t.kind !== 'perm') continue;
      const p = findPerm(state, t.id)!;
      const mine = p.controller === me;
      if (e.kind === 'untap') {
        if (!mine || !p.tapped) continue;
      } else if (harmful === mine) continue;
      if (e.kind === 'tap' && p.tapped) continue;
      const v = (isCreature(p.obj) ? permValue(p) : 1) * (harmful ? 0.8 : 0.4) + (harmful ? threat(state, me, p.controller) * 0.05 : 0);
      if (!best || v > best.v) best = { t, v };
    }
    return best;
  }
  let best: { t: TargetRef; v: number } | undefined;
  for (const t of opts) {
    let v = -Infinity;
    if (t.kind === 'player' && e.kind === 'playerDraw') {
      v = t.id === me ? e.n * 1.2 : -e.n;
    } else if (t.kind === 'player' && (e.kind === 'playerDiscard' || e.kind === 'playerMill')) {
      if (t.id === me) continue;
      v = e.kind === 'playerDiscard' ? Math.min(e.n, state.players[t.id].hand.length) * 0.9 : e.n * 0.15;
    } else if (t.kind === 'player' && (e.kind === 'edict' || e.kind === 'custom')) {
      // Editti, "i punti vita diventano 10", esilia il grimorio: sull'avversario più pericoloso.
      if (t.id === me) continue;
      const o = state.players[t.id];
      v = 1 + threat(state, me, t.id) * 0.05 + (e.kind === 'custom' && e.id === 'lifeBecomes' ? (o.life - 10) * 0.3 : 0);
    } else if (t.kind === 'player' && e.kind === 'attachPlayer') {
      // Maledizioni: sull'avversario più pericoloso.
      if (t.id === me) continue;
      v = 1 + threat(state, me, t.id) * 0.05;
    } else if (t.kind === 'player') {
      if (t.id === me || e.kind !== 'damage') continue;
      const o = state.players[t.id];
      // Se non lo elimina, meglio colpire chi è più pericoloso che accanirsi su chi è già basso.
      v = e.n >= o.life ? 100 : e.n * 0.5 + (40 - o.life) * 0.02 + threat(state, me, t.id) * 0.03;
    } else {
      const p = findPerm(state, t.id)!;
      const mine = p.controller === me;
      if (e.kind === 'damage') {
        if (toughness(p) - p.damage > e.n || hasKw(p.obj, 'indestructible')) continue;
        v = mine ? -permValue(p) : permValue(p) + threat(state, me, p.controller) * 0.05;
      } else if (e.kind === 'fight') {
        const mineBest = Math.max(0, ...creaturesOf(state, me).map(power));
        if (mine || toughness(p) - p.damage > mineBest) continue;
        v = permValue(p);
      } else if (e.kind === 'custom') {
        v = mine ? -permValue(p) : permValue(p) * 0.6 + threat(state, me, p.controller) * 0.05;
      } else if (e.kind === 'destroy' || e.kind === 'exile' || e.kind === 'bounce' || e.kind === 'exileUntil') {
        if (e.kind === 'destroy' && hasKw(p.obj, 'indestructible')) continue;
        v = mine ? -permValue(p) : permValue(p) * (e.kind === 'bounce' && !p.obj.token && !p.obj.isToken ? 0.4 : 1) + threat(state, me, p.controller) * 0.05;
        if (isLand(p.obj) && !mine) v = 0.5;
      }
    }
    if (!best || v > best.v) best = { t, v };
  }
  return best && best.v > 0 ? best : undefined;
}

interface Option {
  action: Action;
  score: number;
  /** La parte del punteggio data dagli effetti che le regole riconoscono (senza il corpo e il costo). */
  known?: number;
}

/** Una carta che senza potenziamento entra vuota e non fa niente (Everflowing Chalice). */
function emptyUnkicked(o: CardObject): boolean {
  if (!scriptFor(o.card).x11?.multikicker || !/enters with [^.\n]*for each time it was kicked/i.test(o.card.oracleText ?? '')) return false;
  return !isCreature(o) || (parseInt(o.card.toughness ?? '0', 10) || 0) <= 0;
}

/** `loose`: anche le magie di cui le regole non vedono il motivo (le valuterà la prova). */
function castOptions(state: GameState, me: PlayerId, loose = false): Option[] {
  const out: Option[] = [];
  for (const obj of castableCards(state, me)) {
    const s = scriptFor(obj.card);
    const variants: { kicked: boolean; x: number; evoke?: boolean; extra?: Extra }[] = [];
    const base: Extra = {};
    if (s.offspring && planCast(state, me, obj, { offspring: true })) base.offspring = true;
    const tokenVictim = (cands: Permanent[]) => cands.filter((c) => c.obj.token || c.obj.isToken).sort((a, b) => permValue(a) - permValue(b))[0];
    if (s.casualty) {
      const v = tokenVictim(casualtyCandidates(state, me, obj));
      if (v) base.casualty = v.obj.id;
    }
    if (s.bargain) {
      const v = tokenVictim(bargainCandidates(state, me, obj));
      if (v) base.bargain = v.obj.id;
    }
    if (planCast(state, me, obj)) {
      let x = maxX(state, me, obj);
      if (s.xDisc23) x = Math.min(x, 2);
      if (s.xLife) {
        const tough = Math.max(0, ...state.battlefield.filter((c) => c.controller !== me && isCreature(c.obj)).map((c) => toughness(c)));
        x = Math.min(tough, state.players[me].life - 8);
      }
      if (!emptyUnkicked(obj)) variants.push({ kicked: false, x, extra: base });
    }
    if (s.alt10 && alt10Usable(state, me, obj) && planCast(state, me, obj, { alt10: true }) && (s.alt10.kind === 'overload' || !planCast(state, me, obj))) variants.push({ kicked: false, x: 0, extra: { ...base, alt10: true } });
    const hand = state.players[me].hand.includes(obj);
    if (s.blitz && hand && planCast(state, me, obj, { blitz: true })) variants.push({ kicked: false, x: 0, extra: { blitz: true } });
    if (s.warp && hand && !planCast(state, me, obj) && planCast(state, me, obj, { warp: true })) variants.push({ kicked: false, x: 0, extra: { warp: true } });
    if (s.kicker && s.x11?.multikicker) {
      let k = 0;
      while (k < (s.x11?.andOr22 ? 3 : 10) && planCast(state, me, obj, { kicks11: k + 1 })) k++;
      // Il massimo, e anche meno volte: il mana che resta può servire per un'altra carta.
      if (!s.xCount) for (let j = k; j > 0 && (j === k || (loose && !s.x11?.andOr22 && j > k - 4)); j--) variants.push({ kicked: false, x: 0, extra: { ...base, kicks11: j } });
      // Ondata 21: X e multikicker insieme (Comet Storm): prova ogni ripartizione.
      if (s.xCount) for (let j = 1; j <= k; j++) variants.push({ kicked: false, x: maxX(state, me, obj, false, j), extra: { ...base, kicks11: j } });
    } else if (s.kicker && planCast(state, me, obj, { kicked: true })) variants.push({ kicked: true, x: maxX(state, me, obj, true) });
    if (s.evoke && state.players[me].hand.includes(obj) && planCast(state, me, obj, { evoke: true })) variants.push({ kicked: false, x: 0, evoke: true });
    let best: Option | undefined;
    for (const v of variants) {
      const o = castOption(state, me, obj, v.kicked, v.x, v.evoke, v.extra, loose);
      if (!o) continue;
      if (!best || o.score > best.score) best = o;
      // Con e senza potenziamento: la prova dice se conviene pagare di più o tenere il mana per altro.
      if (loose && s.kicker && variants.length > 1) out.push(o);
    }
    if (best && !out.includes(best)) out.push(best);
  }
  // Ondata 15: metà destra, Fuse, avventure, retro modali.
  for (const f of faceOptions15(state, me)) {
    if (f.land) continue;
    const o = withFace15(f.obj, f.face, () => (planCast(state, me, f.obj) ? castOption(state, me, f.obj, false, maxX(state, me, f.obj), false, {}, loose) : undefined));
    if (o && o.action.type === 'cast') out.push({ ...o, action: { ...o.action, face15: f.face }, score: o.score + (f.kind === 'fuse' ? 0.5 : 0) });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Valuta una carta lanciata con queste scelte (kicker, X): il miglior modo e i bersagli. */
type Extra = { kicks11?: number; alt10?: boolean; blitz?: boolean; warp?: boolean; offspring?: boolean; casualty?: number; bargain?: number };

function castOption(state: GameState, me: PlayerId, obj: CardObject, kicked: boolean, x: number, evoke = false, extra: Extra = {}, loose = false): Option | undefined {
  {
    const view = castView(state, obj);
    const s = scriptFor(view.card);
    if ((s.xCount || s.xLife || s.xDisc23) && x < 1) return undefined; // una magia con X = 0 non vale la carta
    if (extra.alt10 && s.alt10?.kind === 'overload') {
      // Sovraccarico: vale per quanti permanenti degli avversari colpisce, meno i propri.
      const inner = s.spellEffects.find(effectNeedsTarget);
      if (!inner) return undefined;
      const ts = legalTargets(state, me, inner, obj).map((t) => (t.kind === 'perm' ? findPerm(state, t.id) : undefined)).filter((p): p is Permanent => !!p);
      const sc = ts.reduce((a, p) => a + (p.controller === me ? -permValue(p) : permValue(p) * 0.6), 0);
      if (sc < 4) return undefined;
      return { action: { type: 'cast', card: obj.id, targets: [], alt10: true }, score: 3 + sc };
    }
    // I patti ("al tuo prossimo mantenimento paga o perdi"): solo se le proprie fonti di mana bastano a pagare.
    const pact = /At the beginning of your next upkeep, pay ((?:\{[^}]+\})+)\. If you don't, you lose the game/.exec(view.card.oracleText ?? '')?.[1];
    const owed = ((state.x11?.pacts ?? []) as { player: PlayerId }[]).some((x) => x.player === me);
    if (pact && (owed || !canPayLater(state, me, pact))) return undefined;
    let score = 1 + costOf(state, obj, { x, kicked, evoke, ...(extra.kicks11 && { kicks11: extra.kicks11 }) }).generic * 0.1 + obj.card.cmc * (evoke ? 0.2 : 0.6); // usare il mana è buono
    const targets: TargetRef[] = [];
    let ok = true;
    const isSpell = isType(view, 'Instant') || isType(view, 'Sorcery');
    // Magie modali: prova ogni scelta e tiene la migliore.
    const nModes = modeCount(view);
    const modes = nModes ? [...Array(nModes).keys()] : [undefined];
    let bestMode: { mode?: number; score: number; targets: TargetRef[] } | undefined;
    for (const mode of modes) {
      if (mode !== undefined && (s.modeCosts || s.escalate21) && !planCast(state, me, obj, { x, kicked, mode, ...extra, casualty: undefined, bargain: undefined })) continue;
      if (mode !== undefined && s.modesBoth21 && (s.modeChoices?.[mode]?.length ?? 0) > 1 && !bothOk21(state, me, obj, !!kicked)) continue;
      if (mode !== undefined && s.modesBothIfCommander && (s.modeChoices?.[mode]?.length ?? 0) > 1 && !state.battlefield.some((p) => p.controller === me && p.obj.isCommander)) continue;
      let ms = 0;
      const ts: TargetRef[] = [];
      let mok = true;
      const effs = withX(spellEffectsOf(view, mode, kicked), x);
      for (const e of effs.filter(effectNeedsTarget)) {
        const bt = withTaken29(ts, () => bestTarget(state, me, e, view) ?? (loose ? looseTarget(state, me, e, view) : undefined));
        if (!bt) {
          mok = false;
          break;
        }
        ts.push(bt.t);
        ms += bt.v;
      }
      if (!mok) continue;
      if (isSpell) for (const e of effs) ms += effectScore(state, me, e);
      if (!bestMode || ms > bestMode.score) bestMode = { mode, score: ms, targets: ts };
    }
    if (!bestMode) ok = false;
    else {
      targets.push(...bestMode.targets);
      score += bestMode.score;
    }
    if (!ok) return undefined;
    // Le abilità "quando entra" con bersaglio valgono quanto il miglior bersaglio di adesso.
    if (!isSpell) {
      const etb = withX(s.triggers.filter((t) => t.event === 'etb' && t.supported && (!t.ifKicked || kicked)).flatMap((t) => (t.modal ? modalEffects(t.modal, 0) : t.effects)), x);
      for (const e of etb.filter(effectNeedsTarget)) score += bestTarget(state, me, e)?.v ?? 0;
      for (const e of etb) score += effectScore(state, me, e);
    }
    if (extra.offspring) score += 1.5;
    if (extra.casualty !== undefined || extra.bargain !== undefined) score += 1;
    if (extra.blitz) score -= 1;
    if (evoke) score -= 1.5; // con Evocare resta solo l'abilità "quando entra"
    // Uro, Kroxa: senza Fuga restano solo le abilità "quando entra".
    else if (s.escape && s.triggers.some((t) => t.effects.some((e) => e.kind === 'c9' && e.id === 'escSac27')) && altCast(state, obj) !== 'escape') score -= obj.card.cmc * 0.4;
    else if (isCreature(view)) {
      const ewc = s.statics.entersWithCounters;
      const c = ewc === X_N ? x : ewc ?? 0;
      const p = (parseInt(view.card.power ?? view.card.faces?.[0]?.power ?? '0', 10) || 0) + c;
      const t = (parseInt(view.card.toughness ?? view.card.faces?.[0]?.toughness ?? '0', 10) || 0) + c;
      score += p + t * 0.5 + s.keywords.size * 0.5;
      if (s.statics.cantBlock) score -= 1;
    }
    if (s.sacrificeCreature) {
      const victim = [...additionalSacrifice(state, me, obj)].sort((a, b) => permValue(a) - permValue(b))[0];
      score -= victim ? permValue(victim) : 100;
    }
    if (s.manaAbilities.length && !isLand(obj)) score += state.turn < 10 ? 5 : 1.5; // accelerare all'inizio
    if (obj.isCommander) score += 3;
    if (isSpell && score < 2.5 && !loose) return undefined; // non sprecare una magia senza un buon motivo
    return {
      action: { type: 'cast', card: obj.id, targets, ...(bestMode?.mode !== undefined && { mode: bestMode.mode }), ...(x && { x }), ...(kicked && { kicked }), ...(evoke && { evoke }), ...extra },
      score,
      known: bestMode?.score ?? 0,
    };
  }
}

/** Con tutte le fonti di mana STAPpate (nel prossimo turno) si potrà pagare questo costo? */
function canPayLater(state: GameState, me: PlayerId, cost: string): boolean {
  const src = state.battlefield.filter((x) => x.controller === me && !x.obj.token && !x.obj.isToken && scriptFor(x.obj.card).manaAbilities.length);
  const c = parseCost(cost);
  if (src.length <= c.generic + c.pips.length) return false;
  const cols = src.map((x) => fixColors(x.obj.card, state.players[me].colorIdentity));
  return (['W', 'U', 'B', 'R', 'G'] as const).every((k) => cols.filter((x) => x.includes(k)).length >= cost.split(`{${k}}`).length - 1);
}

/** Un bersaglio qualsiasi tra i migliori, quando le regole non sanno a che cosa serve l'effetto. */
/** Nessun bersaglio conviene, ma l'innesco ne vuole uno per forza: il meno peggio. */
function forcedTarget(state: GameState, me: PlayerId, e: Effect, top: StackItem, mode?: number): { t: TargetRef; v: number } | undefined {
  if (!mustTarget(state, top, mode)) return undefined;
  const good = e.kind === 'counters' || e.kind === 'untap' || e.kind === 'attach' || (e.kind === 'pump' && e.power >= 0);
  const rank = (t: TargetRef): number => {
    if (t.kind === 'stack') return 0;
    if (t.kind === 'player') return (t.id === me) === good ? 100 : -threat(state, me, t.id) * (good ? 1 : -1) - 100;
    const p = findPerm(state, t.id);
    if (!p) return 0;
    // Un effetto dannoso va prima di tutto sugli altri; fra i propri, sul permanente che vale meno.
    return p.controller === me ? (good ? 100 + permValue(p) : -100 - permValue(p)) : good ? -permValue(p) : permValue(p);
  };
  const opts = legalTargets(state, me, e, top.source);
  const best = opts.map((t) => ({ t, r: rank(t) + (wastesToken(state, me, e, top.source, t) ? -1000 : 0) })).sort((a, b) => b.r - a.r)[0];
  return best && { t: best.t, v: 0 };
}

function looseTarget(state: GameState, me: PlayerId, e: Effect, source?: CardObject): { t: TargetRef; v: number } | undefined {
  const t = otherTargets(state, me, e, source, undefined, 1)[0];
  return t && { t, v: 0 };
}

/** La terra da giocare: prima i colori che mancano per la mano e il comandante, e quelle TAPpate quando il mana non serve subito. */
/** Le terre che entrando ne fanno riprendere in mano o sacrificare altre (Gruul Turf, Karoo, Lotus Field…). */
const LAND_TOLL = /(?:\benters?\b|\bwould enter\b)[^\n]*?(?<!may )\b(?:return|sacrifice) (a|an|two) ([^\n.]*?\b(?:lands?|Plains|Islands?|Swamps?|Mountains?|Forests?)\b)/i;
/** Vero se in campo ci sono già le terre che questa si porta via: altrimenti tornerebbe in mano lei stessa e si perderebbe il turno. */
function landTollOk(state: GameState, me: PlayerId, o: CardObject): boolean {
  const m = LAND_TOLL.exec(o.card.oracleText ?? '');
  if (!m) return true;
  const sub = /\b(Plains|Island|Swamp|Mountain|Forest)s?\b/.exec(m[2])?.[1];
  return state.battlefield.filter((x) => x.controller === me && isLand(x.obj) && (!sub || typeLine(x.obj).includes(sub))).length >= (/two/i.test(m[1]) ? 2 : 1);
}

function chooseLand(state: GameState, me: PlayerId): CardObject | undefined {
  const lands = playableLands(state, me).filter((o) => landTollOk(state, me, o));
  if (lands.length < 2) return lands[0];
  const p = state.players[me];
  const identity = p.colorIdentity;
  const have: Record<string, number> = {};
  let sources = 0;
  for (const x of state.battlefield) {
    if (x.controller !== me || x.obj.token || !scriptFor(x.obj.card).manaAbilities.length) continue;
    sources++;
    for (const c of fixColors(x.obj.card, identity)) have[c] = (have[c] ?? 0) + 1;
  }
  const need: Record<string, number> = {};
  for (const o of [...p.hand, ...p.commandZone]) {
    // Pesano di più le carte che si potranno lanciare presto.
    const w = o.card.cmc <= sources + 2 ? 1 : 0.4;
    for (const m of o.card.manaCost.match(/\{([WUBRG])\}/g) ?? []) need[m[1]] = (need[m[1]] ?? 0) + w;
  }
  const spells = p.hand.filter((o) => !isLand(o));
  const useNow = [...spells, ...p.commandZone].some((o) => o.card.cmc === sources + 1);
  const scoreLand = (o: CardObject) => {
    const s = scriptFor(o.card);
    const cols = fixColors(o.card, identity);
    let v = cols.length * 0.4;
    for (const c of cols) v += Math.min(3, need[c] ?? 0) / (1 + 2 * (have[c] ?? 0)) * 1.5;
    const slow = s.entersTapped || (!s.manaAbilities.length && cols.length > 0 && !s.activated.some((a) => a.effects.some((e) => e.kind === 'search')));
    if (slow) v += useNow ? -2.5 : 1;
    else if (useNow && !cols.length && !s.manaAbilities.length) v -= 2;
    return v;
  };
  const scores = new Map(lands.map((o) => [o, scoreLand(o)]));
  return [...lands].sort((a, b) => scores.get(b)! - scores.get(a)!)[0];
}

function chooseDiscard(state: GameState, me: PlayerId): number[] {
  const p = state.players[me];
  const n = p.hand.length - maxHand20(state, p.id);
  const landsOnField = state.battlefield.filter((x) => x.controller === me && isLand(x.obj)).length;
  const sorted = [...p.hand].sort((a, b) => {
    const va = isLand(a) ? (landsOnField >= 6 ? 0 : 5) : 10 - a.card.cmc;
    const vb = isLand(b) ? (landsOnField >= 6 ? 0 : 5) : 10 - b.card.cmc;
    return va - vb;
  });
  return sorted.slice(0, n).map((o) => o.id);
}

/** Una mano si tiene se ha terre e qualcosa da fare nei primi turni, nei colori che quelle terre danno. */
function goodHand(state: GameState, me: PlayerId): boolean {
  const p = state.players[me];
  const lands = p.hand.filter(isLand);
  if (lands.length < 2 || lands.length > 5) return false;
  const cols = new Set<string>(lands.flatMap((o) => fixColors(o.card, p.colorIdentity)));
  const early = [...p.hand.filter((o) => !isLand(o)), ...p.commandZone].filter((o) => o.card.cmc <= 3 && (o.card.manaCost.match(/\{([WUBRG])\}/g) ?? []).every((m) => cols.has(m[1])));
  // Con due terre servono carte economiche; con tre o più basta un modo di iniziare.
  if (lands.length === 2) return early.filter((o) => o.card.cmc <= 2).length >= 2;
  return early.length >= 1 || lands.length === 4;
}

/** Mulligan: il primo è gratuito, quindi si tiene solo una mano giocabile; poi ci si accontenta di 2-5 terre. */
function chooseMulligan(state: GameState, me: PlayerId): Action {
  const p = state.players[me];
  const lands = p.hand.filter(isLand).length;
  const powder = lands < 2 || lands > 5 ? p.hand.find((o) => scriptFor(o.card).x11?.powder32) : undefined;
  if (powder) return { type: 'mulligan', powder32: powder.id };
  if (p.mulligans === 0 ? !goodHand(state, me) : p.mulligans < 2 && (lands < 2 || lands > 5)) return { type: 'mulligan' };
  const n = mulliganBottom(p);
  // In fondo: terre in eccesso se ne ha tante, altrimenti le magie più care.
  const sorted = [...p.hand].sort((a, b) => keepValue(b, lands) - keepValue(a, lands));
  return { type: 'keep', bottom: sorted.slice(sorted.length - n).map((o) => o.id) };
}
function keepValue(o: CardObject, lands: number): number {
  if (isLand(o)) return lands > 3 ? 2 : 10;
  return 8 - o.card.cmc;
}

/** Abilità attivate che vale la pena usare (equipaggiare, pescare…). */
function activationOptions(state: GameState, me: PlayerId, loose = false): Option[] {
  const out: Option[] = [];
  for (const perm of state.emblems?.length ? [...state.battlefield, ...emblemPerms(state)] : state.battlefield) {
    if (perm.controller !== me) continue;
    for (const { index, ability } of activatableAbilities(state, me, perm)) {
      let score = -1 - (ability.sacrifice ? permValue(perm) : 0) - ability.payLife * 0.3 - ability.discard * 2 - (ability.sacCost ? sacCostValue(state, me, ability.sacCost, perm) : 0);
      if (ability.loyalty !== undefined) {
        score += 1 + ability.loyalty * 0.6;
        if ((perm.loyalty ?? 0) + ability.loyalty <= 0) score -= permValue(perm);
      }
      // Fetch land (Windswept Heath…): si apre subito, la terra cercata vale più di quella sacrificata.
      if (ability.sacrifice && isLand(perm.obj) && ability.effects.some((e) => e.kind === 'search' && e.dest === 'battlefield')) {
        const e = ability.effects.find((x) => x.kind === 'search') as { filter: string };
        const lib = state.players[me].library;
        const words = e.filter.split(/,? or |, /).map((w) => w.replace(/ card$/, '').trim());
        const found = lib.some((o) => isLand(o) && words.some((w) => w === 'land' || w === 'basic land' || o.card.typeLine.includes(w.replace(/^basic /, ''))));
        score += found && state.players[me].life > ability.payLife + 5 ? permValue(perm) + 5 : -10;
      }
      const targets: TargetRef[] = [];
      let ok = true;
      const cost = score;
      for (const e of ability.effects) {
        if (e.kind === 'station') {
          // Stazione: TAPpa una creatura che comunque non attaccherebbe (appena entrata) o se il turno è finito per lei.
          const c = stationCrew(state, perm);
          if (!c) {
            ok = false;
            continue;
          }
          const st = scriptFor(perm.obj.card).station;
          const becomes = st && (perm.obj.charge ?? 0) < st.creatureAt && (perm.obj.charge ?? 0) + power(c) >= st.creatureAt;
          score += power(c) * 0.8 + (becomes ? 4 : 0) - (c.enteredTurn < state.turn && state.step === 'main1' ? power(c) * 1.2 : 0);
          continue;
        }
        if (e.kind === 'crew') {
          // Equipaggia solo prima di attaccare, se il Veicolo vale più di chi lo equipaggia.
          const crew = crewPick(state, perm, ability.crew ?? 0) ?? [];
          const lost = crew.filter((c) => c.enteredTurn < state.turn).reduce((s, c) => s + power(c), 0);
          score += state.step === 'main1' && perm.enteredTurn < state.turn ? power(perm) - lost * 1.2 : -10;
          continue;
        }
        if (e.kind === 'attach') {
          // Equipaggia la creatura migliore che non ha già questo equipaggiamento.
          const only = (ability as { equipOnly11?: string }).equipOnly11;
          const can = new Set(legalTargets(state, me, e, perm.obj).map((t) => (t.kind === 'perm' ? t.id : -1)));
          const best = creaturesOf(state, me).filter((c) => perm.attachedTo !== c.obj.id && can.has(c.obj.id) && (!only || (only === 'commander' ? c.obj.isCommander : /\bLegendary\b/.test(c.obj.card.typeLine)))).sort((a, b) => permValue(b) - permValue(a))[0];
          if (!best) ok = false;
          else {
            targets.push({ kind: 'perm', id: best.obj.id });
            score += perm.attachedTo === undefined ? 4 : -5;
          }
          continue;
        }
        if (effectNeedsTarget(e)) {
          const bt = bestTarget(state, me, e, perm.obj) ?? (loose ? looseTarget(state, me, e, perm.obj) : undefined);
          if (!bt) ok = false;
          else {
            targets.push(bt.t);
            score += bt.v;
          }
          continue;
        }
        score += effectScore(state, me, e);
      }
      // Ondata 29: due permanenti che si STAPpano a vicenda non devono tenere l'IA in un giro senza fine.
      if (ok && log28(state).ev.filter((v) => v.e === 'activate' && v.o === perm.obj.id).length >= 20) ok = false;
      if (ok && (score > 1.5 || loose)) out.push({ action: { type: 'activate', perm: perm.obj.id, ability: index, targets }, score, known: score - cost });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Quanto costa sacrificare il permanente meno prezioso per un costo "Sacrifica un/a …". */
function sacCostValue(state: GameState, me: PlayerId, kind: string, self: Permanent): number {
  const lands = state.battlefield.filter((x) => x.controller === me && isLand(x.obj)).length;
  const vals = sacrificeCandidates(state, me, kind, self).map((x) => (x.obj.token || x.obj.isToken ? 0.5 : isLand(x.obj) ? (lands >= 6 ? 1.5 : 4) : permValue(x)));
  return vals.length ? Math.min(...vals) : 99;
}

/** Scelte in pila (normalmente sono tue; l'IA le risolve se mai toccassero a lei). */
function aiPick(state: GameState, me: PlayerId, c: Choice): (number | string)[] {
  const p = state.players[me];
  switch (c.kind) {
    case 'type':
      return [creatureTypesFor(state, me)[0] ?? 'Human'];
    case 'color':
      return [p.commandZone[0]?.card.colorIdentity[0] ?? state.battlefield.find((x) => x.controller === me && x.obj.isCommander)?.obj.card.colorIdentity[0] ?? 'G'];
    case 'protector':
      return [c.options[0]];
    case 'card': {
      if (c.dest === 'discard') {
        const zp = c.from !== undefined ? state.players[c.from] : p;
        const cards = zp.hand.filter((o) => c.ids.includes(o.id));
        if (c.from !== undefined) return cards.sort((a, b) => b.card.cmc - a.card.cmc).slice(0, 1).map((o) => o.id);
        const land = cards.find((o) => isLand(o) && state.battlefield.filter((x) => x.controller === me && isLand(x.obj)).length >= 6);
        return land ? [land.id] : [];
      }
      const zone = c.anyGrave ? state.players.flatMap((x) => x.graveyard) : c.zone === 'library' ? p.library : c.zone === 'graveyard' ? p.graveyard : c.zone === 'hand' ? p.hand : p.exile;
      const ranked = zone.filter((o) => c.ids.includes(o.id)).sort((a, b) => (c.zone === 'hand' ? a.card.cmc - b.card.cmc : b.card.cmc - a.card.cmc));
      if (c.exact !== undefined) return ranked.slice(0, c.exact).map((o) => o.id);
      return ranked[0] ? [ranked[0].id] : [];
    }
    case 'discard':
      return [...p.hand].sort((a, b) => a.card.cmc - b.card.cmc).slice(0, c.n).map((o) => o.id);
    case 'sacrifice':
      if (c.why === 'edict') return c.ids.map((id) => findPerm(state, id)).filter((x): x is Permanent => !!x).sort((a, b) => permValue(a) - permValue(b)).slice(0, c.n ?? 1).map((x) => x.obj.id);
      if (c.why === 'devour') return c.ids.map((id) => findPerm(state, id)).filter((x): x is Permanent => !!x && (!!x.obj.token || !!x.obj.isToken) && power(x) <= 1).map((x) => x.obj.id);
      return [];
    case 'opt':
      return c.ai ?? [...Array(Math.min(c.min, c.options.length)).keys()];
    case 'yesno':
      if (c.why === 'tax') return planPayment(state, me, { generic: c.cost ?? 1, pips: [] }) ? ['yes'] : ['no'];
      return c.why === 'explore' || c.why === 'graft' ? [] : ['yes'];
  }
}

/** La prossima azione scelta solo a regole, senza provare le mosse: veloce, serve anche dentro le prove. */
export function quickDecide(state: GameState, me: PlayerId): Action {
  { const h31 = ACT31.decide?.(state, me); if (h31) return h31 as Action; }
  const top = state.stack[state.stack.length - 1];
  const planned = top?.controller === me && plannedResolve(state, top);
  if (planned) return planned;
  if (top && top.controller !== me) {
    // Risposta: la migliore magia istantanea che vale la pena giocare adesso, altrimenti passa.
    const opt = castOptions(state, me).find((o) => o.score > 4);
    return opt ? opt.action : { type: 'pass' };
  }
  if (top?.choice) return { type: 'resolve', pick: aiPick(state, me, top.choice) };
  if (top?.madness) {
    const plan = planPayment(state, me, parseCost(top.madness));
    return { type: 'resolve', pay: !!plan };
  }
  if (top?.upkeep) {
    // Costi di mantenimento: paga se può e se il permanente vale qualcosa.
    const perm = findPerm(state, top.upkeep.perm);
    return { type: 'resolve', pay: !!perm && canPayUpkeep(state, top) && permValue(perm) >= 1 && (!top.upkeep.life || state.players[top.controller].life - top.upkeep.life > 5) };
  }
  if (top) {
    // Abilità modali: sceglie il modo che vale di più.
    let mode: number | undefined;
    if (top.modal) {
      let bestV = -Infinity;
      top.modal.choices.forEach((_, i) => {
        const effs = modalEffects(top.modal!, i);
        let v = 0;
        for (const e of effs) v += effectNeedsTarget(e) ? bestTarget(state, me, e, top.source)?.v ?? -1 : effectScore(state, me, e);
        if (v > bestV) {
          bestV = v;
          mode = i;
        }
      });
    }
    const targets = stackTargetsNeeded(top, mode).map((e) => (bestTarget(state, me, e, top.source) ?? forcedTarget(state, me, e, top, mode))?.t).filter((t): t is TargetRef => !!t);
    return { type: 'resolve', targets, ...(mode !== undefined && { mode }) };
  }
  if (state.combatWindow) {
    // Ninjutsu: scambia un attaccante non bloccato più debole con un ninja più forte.
    const nj = ninjutsuOptions(state, me)
      .map((o) => { const c = state.players[me].hand.find((h) => h.id === o.card)?.card; return { o, gain: (/\b(?:Instant|Sorcery)\b/.test(c?.typeLine ?? '') ? 2 : parseInt(c?.power ?? '0', 10) || 0) - power(findPerm(state, o.attacker)!) }; })
      .sort((a, b) => b.gain - a.gain)[0];
    if (nj && nj.gain > 0) return { type: 'ninjutsu', card: nj.o.card, attacker: nj.o.attacker };
    // Finestra di combattimento: un trucco istantaneo se vale la pena, altrimenti passa.
    const opt = castOptions(state, me).find((o) => o.score > 4);
    return opt ? opt.action : { type: 'pass' };
  }
  switch (state.step) {
    case 'mulligan':
      return chooseMulligan(state, me);
    case 'main1':
    case 'main2': {
      const land = chooseLand(state, me);
      if (land) return { type: 'playLand', card: land.id };
      const backLand = faceOptions15(state, me).find((f) => f.land);
      if (backLand) return { type: 'playLand', card: backLand.obj.id, face15: backLand.face };
      const opt = castOptions(state, me)[0];
      if (opt) return opt.action;
      const act = activationOptions(state, me)[0];
      if (act) return act.action;
      // Morph: gira le creature a faccia in giù se può, altrimenti ne lancia una se non ha di meglio.
      // Sospendere: le carte che adesso non può lanciare.
      const sus = suspendable(state, me).find((o) => !planCast(state, me, o));
      if (sus) return { type: 'suspend', card: sus.id };
      const gr = state.step === 'main2' ? graveReturnable(state, me)[0] : undefined;
      if (gr) return { type: 'graveReturn', card: gr.id };
      const ue = state.step === 'main1' ? unearthable(state, me).find((o) => isCreature(o) && (parseInt(o.card.power ?? '0', 10) || 0) >= 2) : undefined;
      if (ue) return { type: 'unearth', card: ue.id };
      const fd = state.battlefield.find((p) => p.controller === me && canTurnFaceUp(state, me, p));
      if (fd) return { type: 'turnFaceUp', perm: fd.obj.id };
      const morph = state.turn >= 3 ? morphCastable(state, me)[0] : undefined;
      if (morph) return { type: 'cast', card: morph.id, faceDown: true };
      if (state.step === 'main1') return { type: 'goToCombat' };
      if (state.step === 'main2' && extraCombats11(state) > 0 && state.battlefield.some((p) => p.controller === me && isCreature(p.obj) && !p.tapped)) return { type: 'goToCombat' };
      return { type: 'endTurn' };
    }
    case 'attack':
      return { type: 'declareAttackers', attacks: forcedAttacks30(state, me, planAttacks(state, me, Math.min(ATTACK_MS, state.aiMs ?? ATTACK_MS)).attacks) };
    case 'block':
      return { type: 'declareBlockers', blocks: planBlocks(state, me) };
    case 'discard':
      return { type: 'discard', cards: chooseDiscard(state, me) };
    default:
      return { type: 'endTurn' };
  }
}

/** Tempo massimo per scegliere gli attacchi. */
const ATTACK_MS = 150;

/** Tempo per guardare fino al proprio turno successivo a Normale. */
const LOOK_MS = 250;
/** Quante mosse si provano: a Difficile di più. */
const NORMAL = { cast: 9, act: 7, targets: 2, replyCast: 5, replyAct: 4 };
const HARD: typeof NORMAL = { cast: 16, act: 14, targets: 5, replyCast: 9, replyAct: 8 };
/** Nelle partite automatiche, con pochissimo tempo per decisione, solo le mosse più promettenti. */
const QUICK: typeof NORMAL = { cast: 4, act: 3, targets: 1, replyCast: 2, replyAct: 2 };
const width = (state: GameState, me: PlayerId) => (state.players[me].level === 'difficile' ? HARD : (state.aiMs ?? 300) <= 20 ? QUICK : NORMAL);

/** L'avversario della prova da solo: tiene la mano, passa sempre e risolve solo quello che lo riguarda. */
function idleDecide(state: GameState, me: PlayerId): Action {
  const top = state.stack[state.stack.length - 1];
  if (top) return top.controller === me ? quickDecide(state, me) : { type: 'pass' };
  if (state.combatWindow || state.stepWin?.open) return { type: 'pass' };
  if (state.step === 'mulligan') return { type: 'keep', bottom: [] };
  if (state.step === 'attack') return { type: 'declareAttackers', attacks: forcedAttacks30(state, me, []) };
  if (state.step === 'block') return { type: 'declareBlockers', blocks: [] };
  if (state.step === 'discard') return quickDecide(state, me);
  return { type: 'endTurn' };
}

/**
 * Difficoltà Facile: solo le regole, senza provare le mosse, e qualche disattenzione (magie tenute in mano,
 * attaccanti lasciati a casa, blocchi dimenticati). Le mosse sono sempre fra quelle permesse.
 */
function easyDecide(state: GameState, me: PlayerId): Action {
  // Il caso dipende dalla situazione e non tocca quello della partita: la stessa situazione dà la stessa scelta.
  const roll = (salt: number) => new Rng(state.turn * 7919 + me * 104729 + salt * 31337).next();
  const quick = quickDecide(state, me);
  const top = state.stack[state.stack.length - 1];
  if (top) return top.controller !== me && roll(top.id) < 0.6 ? { type: 'pass' } : quick;
  if (state.combatWindow) return roll(1) < 0.6 ? { type: 'pass' } : quick;
  if (quick.type === 'declareAttackers') {
    const keep = quick.attacks.filter((a) => { const p = findPerm(state, a.attacker); return (p && mustAttack(p)) || roll(a.attacker) >= 0.3; });
    return { type: 'declareAttackers', attacks: forcedAttacks30(state, me, keep) };
  }
  // Un blocco si dimentica tutto intero: così chi va bloccato da due creature non resta con una sola.
  if (quick.type === 'declareBlockers') return { type: 'declareBlockers', blocks: quick.blocks.filter((b) => roll(b.attacker) >= 0.35) };
  if (quick.type !== 'cast' && quick.type !== 'activate') return quick;
  const go: Action = state.step === 'main1' ? { type: 'goToCombat' } : { type: 'endTurn' };
  const used = log28(state).ev.filter((v) => v.e === 'activate' && v.p === me).length;
  if (quick.type === 'activate') return used >= 12 || roll(quick.perm) < 0.4 ? go : quick;
  if (roll(state.step === 'main1' ? 2 : 3) < 0.3) return go;
  // Non sempre la magia migliore: una delle prime tre.
  const options = castOptions(state, me).slice(0, 3);
  return options[Math.floor(roll(state.nextId) * options.length)]?.action ?? quick;
}

/** Difficile: il piano d'attacco delle regole si confronta anche con non attaccare e con attaccare in meno, guardando fino al proprio turno. */
function hardAttack(state: GameState, me: PlayerId, plan: Action & { type: 'declareAttackers' }): Action {
  const must = (as: Attack[]) => forcedAttacks30(state, me, as);
  const forced = plan.attacks.filter((a) => { const p = findPerm(state, a.attacker); return !!p && mustAttack(p); });
  const all = possibleAttackers(state, me);
  if (!all.length) return plan;
  const options: Attack[][] = [plan.attacks];
  if (plan.attacks.length > forced.length) options.push(must(forced));
  for (const o of opponents(state, me)) options.push(must(all.map((p) => ({ attacker: p.obj.id, defender: o.id }))));
  if (plan.attacks.length > 1) for (const a of plan.attacks) if (!forced.includes(a)) options.push(must(plan.attacks.filter((x) => x !== a)));
  const actions = options.slice(0, 9).map((attacks): Action => ({ type: 'declareAttackers', attacks }));
  const seen = lookAhead(state, me, actions, state.aiMs ?? HARD_MS);
  const base = seen.find((t) => t.action === actions[0]);
  const best = seen.sort((a, b) => b.value - a.value)[0];
  return best && base && best.value > base.value + 1 ? best.action : plan;
}

/** Che cosa una mossa consuma o rischia, oltre a quello che la prova vede. */
const MIN_GAIN = 0.4;

/** Le magie da tenere pronte nel turno degli altri: contromagie e rimozioni istantanee, con quanto contano. */
function answers(state: GameState, me: PlayerId): { id: number; cost: number; v: number }[] {
  const p = state.players[me];
  const out: { id: number; cost: number; v: number }[] = [];
  for (const o of p.hand) {
    if (!isInstantSpeed(o) || isCreature(o)) continue;
    const effs = spellEffectsOf(o);
    const v = effs.some((e) => e.kind === 'counter' || e.kind === 'counterSpecial') ? 2 : effs.some((e) => e.kind === 'destroy' || e.kind === 'exile' || (e.kind === 'damage' && effectNeedsTarget(e))) ? 1 : 0;
    if (!v) continue;
    const c = costOf(state, o);
    if (costValue(c) > 0 && planPayment(state, me, c, undefined, { forObj: o })) out.push({ id: o.id, cost: costValue(c), v });
  }
  return out;
}

/** Prova le mosse possibili e tiene la migliore, se è meglio di non fare niente. */
function bestMain(state: GameState, me: PlayerId): Action | undefined {
  const w = width(state, me);
  const cast = castOptions(state, me, true).slice(0, w.cast);
  const act = activationOptions(state, me, true).slice(0, w.act);
  const options: Option[] = [];
  for (const o of [...cast, ...act]) {
    options.push(o);
    const a = o.action;
    if ((a.type !== 'cast' && a.type !== 'activate') || a.targets?.length !== 1) continue;
    const src = a.type === 'activate' ? findPerm(state, a.perm)?.obj : [...state.players[me].hand, ...state.players[me].commandZone, ...state.players[me].graveyard, ...state.players[me].exile].find((x) => x.id === a.card);
    if (!src) continue;
    const effs = a.type === 'activate' ? scriptFor(src.card).activated[a.ability]?.effects ?? [] : withX(spellEffectsOf(castView(state, src), a.mode, !!a.kicked), a.x ?? 0);
    const e = effs.find(effectNeedsTarget);
    if (e) for (const t of otherTargets(state, me, e, src, a.targets[0], w.targets)) options.push({ action: { ...a, targets: [t] }, score: o.score - 1 });
  }
  if (!options.length) return undefined;
  const from = new Map(options.map((o) => [o.action, o]));
  const idle = idleValue(state, me);
  const tried = tryActions(state, me, options.map((o) => o.action))
    .map((t) => {
      const o = from.get(t.action)!;
      const seen = t.value - idle;
      // Effetti che si vedranno solo dopo (aprire la strada a un'altra magia, scegliere gli attacchi…): la prova vede
      // solo la carta spesa. Se le regole li riconoscono e li ritengono buoni, ci si fida delle regole.
      const spent = o.action.type === 'cast' ? -HAND : 0;
      if (Math.abs(seen - spent) < 0.2 && (o.known ?? 0) >= 2 && o.score > (o.action.type === 'cast' ? 2.5 : 1.5)) return { ...t, gain: Math.min(4, o.known! * 0.4), trust: true };
      // Per il resto le regole pesano un poco (conoscono gli effetti nel tempo).
      return { ...t, gain: seen + Math.max(-1, Math.min(2.5, o.score * 0.12)), trust: false };
    })
    .filter((t) => t.gain > MIN_GAIN);
  const hard = state.players[me].level === 'difficile';
  if (!tried.length) return undefined;
  if (tried.length < 2 && w === QUICK) return tried[0].action;
  // Due magie economiche possono valere più di una sola costosa: si sceglie l'insieme migliore che il mana permette.
  const mana = freeMana(state, me);
  const items = tried.map((t) => ({ ...t, ...actionCost(state, me, t.action) }));
  const total = (first: (typeof items)[number]) => {
    const best = new Map<string, (typeof items)[number]>();
    for (const x of items) if (x.key !== first.key && x.gain > (best.get(x.key)?.gain ?? 0)) best.set(x.key, x);
    const left = Math.max(0, mana - first.cost);
    const dp: number[] = new Array(left + 1).fill(0);
    for (const x of best.values()) for (let m = left; m >= x.cost; m--) dp[m] = Math.max(dp[m], dp[m - x.cost] + x.gain);
    return first.gain + (first.ramp ? 0.6 : 0) + dp[left] * 0.95;
  };
  const ranked = items.map((x) => ({ x, v: total(x) })).sort((a, b) => b.v - a.v || b.x.gain - a.x.gain);
  // Nelle partite automatiche, con pochissimo tempo, ci si ferma qui. A Normale anche quando ci si è fidati delle regole:
  // nemmeno la previsione vede quegli effetti.
  if (w === QUICK || (!hard && ranked[0].x.trust)) return ranked[0].x.action;
  // Le più promettenti, e anche il non fare niente, si giocano fino al proprio turno successivo.
  const skip: Action = state.step === 'main1' ? { type: 'goToCombat' } : { type: 'endTurn' };
  const plans = ranked.slice(0, hard ? 4 : 3);
  const seen = lookAhead(state, me, [...plans.map((p) => p.x.action), skip], state.aiMs ?? (hard ? HARD_MS : LOOK_MS));
  const value = (t: (typeof seen)[number]) => t.value + (plans.find((p) => p.x.action === t.action)?.v ?? 0) * 0.5;
  const best = seen.sort((p, q) => value(q) - value(p))[0];
  // A Normale la previsione è meno precisa: cambia la mossa solo se la differenza è netta.
  const first = seen.find((t) => t.action === plans[0].x.action);
  if (!hard && best && first && value(best) < value(first) + 1) return first.action;
  return best ? (best.action === skip ? undefined : best.action) : ranked[0].x.action;
}

/** Il mana che si può ancora produrre in questo momento. */
function freeMana(state: GameState, me: PlayerId): number {
  let n = 0;
  while (n < 30 && planPayment(state, me, { generic: n + 1, pips: [] })) n++;
  return n;
}

/** Quanto mana costa una mossa e da quale carta viene (la stessa carta non si gioca due volte). */
function actionCost(state: GameState, me: PlayerId, a: Action): { cost: number; key: string; ramp: boolean } {
  if (a.type === 'activate') {
    const p = findPerm(state, a.perm);
    const m = p && scriptFor(p.obj.card).activated[a.ability]?.mana;
    const c = m ? parseCost(m) : undefined;
    return { cost: c ? c.generic + c.pips.length : 0, key: `p${a.perm}`, ramp: false };
  }
  if (a.type !== 'cast') return { cost: 0, key: a.type, ramp: false };
  const p = state.players[me];
  const o = [...p.hand, ...p.commandZone, ...p.graveyard, ...p.exile].find((x) => x.id === a.card);
  if (!o) return { cost: 0, key: `c${a.card}`, ramp: false };
  const c = costOf(state, o, { x: a.x, kicked: a.kicked, evoke: a.evoke, ...(a.kicks11 && { kicks11: a.kicks11 }) });
  return { cost: c.generic + c.pips.length, key: `c${a.card}`, ramp: !isLand(o) && scriptFor(o.card).manaAbilities.length > 0 };
}

/** Quanto deve migliorare la situazione perché valga la pena rispondere subito invece di aspettare. */
const MIN_REPLY = { cast: 1, activate: 0.5 };

/** Nella finestra per rispondere (pila o combattimento): confronta passare con le magie e abilità istantanee. */
function bestResponse(state: GameState, me: PlayerId, quick: Action): Action {
  const w = width(state, me);
  const cast = castOptions(state, me, true).slice(0, w.replyCast);
  const act = activationOptions(state, me, true).filter((o) => o.action.type === 'activate' && !abilityOf(state, o.action)?.sorcery).slice(0, w.replyAct);
  const pass: Action = { type: 'pass' };
  const options = [...cast, ...act].map((o) => o.action);
  if (!options.length) return quick;
  // Lo stesso innesco che si ripete (decine di pedine uguali): se una volta ha passato, passa ancora.
  const top = state.stack[state.stack.length - 1];
  const key = top && top.kind !== 'spell' ? `${me}:${top.source.card.name}:${top.text}:${options.length}` : undefined;
  let seen = PASSED.get(state);
  if (seen?.turn !== state.turn) PASSED.set(state, (seen = { turn: state.turn, keys: new Set() }));
  if (key && seen.keys.has(key)) return pass;
  const tried = tryActions(state, me, [pass, ...options]);
  const base = tried.find((t) => t.action === pass);
  if (!base) return quick;
  const over = (t: (typeof tried)[number]) => t.value - base.value - (t.action.type === 'activate' ? MIN_REPLY.activate : MIN_REPLY.cast);
  const best = tried.filter((t) => t !== base).sort((a, b) => over(b) - over(a))[0];
  if (best && over(best) > 0) return best.action;
  if (key) seen.keys.add(key);
  return pass;
}
/** Le abilità a cui l'IA ha già deciso di non rispondere in questo turno. */
const PASSED = new WeakMap<GameState, { turn: number; keys: Set<string> }>();
const abilityOf = (state: GameState, a: Action & { type: 'activate' }) => {
  const p = findPerm(state, a.perm);
  return p && activatableAbilities(state, state.waitingFor, p).find((x) => x.index === a.ability)?.ability;
};

/** Risposte a una scelta o a un'abilità in pila: le alternative da provare oltre a quella a regole. */
function resolveOptions(state: GameState, me: PlayerId, base: Action): Action[] {
  const top = state.stack[state.stack.length - 1];
  const out: Action[] = [base];
  const add = (a: Action) => { if (!out.some((x) => JSON.stringify(x) === JSON.stringify(a))) out.push(a); };
  const c = top.choice;
  if (c) {
    if (c.kind === 'yesno') { add({ type: 'resolve', pick: ['yes'] }); add({ type: 'resolve', pick: ['no'] }); }
    if (c.kind === 'opt' && c.options.length <= 12) {
      if (c.min === 0) add({ type: 'resolve', pick: [] });
      if (c.min <= 1 && c.max >= 1) c.options.forEach((_, i) => add({ type: 'resolve', pick: [i] }));
      if (c.max >= c.options.length && c.options.length > 1) add({ type: 'resolve', pick: c.options.map((_, i) => i) });
    }
    return out.slice(0, 13);
  }
  if (top.madness || top.upkeep) { add({ type: 'resolve', pay: true }); add({ type: 'resolve', pay: false }); return out; }
  const modes = top.modal ? top.modal.choices.map((_, i) => i) : [undefined];
  for (const mode of modes) {
    const need = stackTargetsNeeded(top, mode);
    const first = need.map((e) => (bestTarget(state, me, e, top.source) ?? forcedTarget(state, me, e, top, mode) ?? looseTarget(state, me, e, top.source))?.t).filter((t): t is TargetRef => !!t);
    if (mode !== undefined) add({ type: 'resolve', targets: first, mode });
    if (need.length === 1) for (const t of otherTargets(state, me, need[0], top.source, first[0], 4)) add({ type: 'resolve', targets: [t], ...(mode !== undefined && { mode }) });
  }
  return out.slice(0, 13);
}

/** L'innesco in cima alla pila ha già i bersagli annunciati: si risolve con quelli, e un bersaglio non più legale va perso. */
function plannedResolve(state: GameState, top: StackItem): Action | undefined {
  const plan = top.plan;
  if (!plan?.targets.length || top.ward21Set) return undefined;
  const need = stackTargetsNeeded(top, plan.mode);
  const targets = plan.targets.map((t, i): TargetRef =>
    !need[i] || legalTargets(state, top.controller, need[i], top.source).some((x) => x.kind === t.kind && x.id === t.id) ? t : { kind: 'perm', id: -1 });
  return { type: 'resolve', targets, ...(plan.mode !== undefined && { mode: plan.mode }) };
}

/**
 * Se in cima alla pila c'è un innesco di un'IA che vuole dei bersagli, li decide subito e li scrive in `plan`:
 * il tavolo può indicarli mentre gli altri giocatori decidono se rispondere. Vero se ha deciso adesso.
 */
export function planTargets(state: GameState): boolean {
  const top = state.stack[state.stack.length - 1];
  if (!top || top.plan || top.kind !== 'trigger' || top.choice || top.madness || top.upkeep || top.ward21Set) return false;
  const me = top.controller;
  if (state.players[me].isHuman) return false;
  if (!(top.modal ? top.modal.choices.some((_, i) => stackTargetsNeeded(top, i).length) : stackTargetsNeeded(top).length)) return false;
  // Decide come se toccasse già a chi la controlla; la partita vera non cambia.
  const action = decide({ ...state, waitingFor: me }, me);
  if (action.type !== 'resolve') return false;
  top.plan = { targets: action.targets ?? [], ...(action.mode !== undefined && { mode: action.mode }) };
  return true;
}

/** La prossima azione dell'IA per il giocatore `me`: prova le mosse che contano, per le altre bastano le regole. */
export function decide(state: GameState, me: PlayerId): Action {
  if (state.players[me].passive) return idleDecide(state, me);
  // Carte che decidono al posto del giocatore (chi controlla il turno di un altro…): non si discute.
  const forced = ACT31.decide?.(state, me);
  if (forced) return forced as Action;
  if (state.players[me].level === 'facile') return easyDecide(state, me);
  const quick = quickDecide(state, me);
  if (quick.type === 'declareAttackers' && state.players[me].level === 'difficile') return hardAttack(state, me, quick);
  const top = state.stack[state.stack.length - 1];
  if ((top && top.controller !== me) || (!top && state.combatWindow)) return quick.type === 'ninjutsu' ? quick : bestResponse(state, me, quick);
  if (top) {
    if (top.controller !== me || quick.type !== 'resolve' || (top.plan?.targets.length && !top.ward21Set)) return quick;
    const options = resolveOptions(state, me, quick);
    if (options.length < 2) return quick;
    // Con una scelta in corso le carte in cima al grimorio possono essere già state guardate: restano al loro posto.
    const tried = tryActions(state, me, options, !top.choice);
    const base = tried.find((t) => t.action === quick);
    const best = tried.sort((a, b) => b.value - a.value)[0];
    return best && (!base || best.value > base.value + 0.3) ? best.action : quick;
  }
  if ((state.step === 'main1' || state.step === 'main2') && state.active === me && (quick.type === 'cast' || quick.type === 'activate' || quick.type === 'goToCombat' || quick.type === 'endTurn')) {
    const best = bestMain(state, me);
    if (best) return best;
    if (quick.type === 'cast' || quick.type === 'activate') return state.step === 'main1' ? { type: 'goToCombat' } : { type: 'endTurn' };
  }
  return quick;
}

/** Fa giocare l'IA finché tocca a un umano o la partita finisce. Restituisce il numero di azioni eseguite. `onAction` è chiamata dopo ognuna. */
export function runAI(state: GameState, maxActions = 2000, onAction?: () => void): number {
  let n = 0;
  while (state.step !== 'gameOver' && !state.players[state.waitingFor].isHuman && n < maxActions) {
    const me = state.waitingFor;
    let action = decide(state, me);
    try {
      // Pagando nel proprio turno lascia libere, se può, le fonti giuste per la risposta che vuole tenere.
      const keep = (action.type === 'cast' || action.type === 'activate') && state.active === me && !state.stack.length ? answers(state, me).filter((k) => !('card' in action) || k.id !== action.card) : [];
      if (keep.length) state.keepMana = { ...state.keepMana, [me]: [keep.sort((a, b) => b.v - a.v)[0].id] };
      try { perform(state, me, action); } finally { if (keep.length && state.keepMana) delete state.keepMana[me]; }
    } catch {
      // Se una scelta risulta illegale, ripiega su un'azione sempre valida.
      action = state.step === 'mulligan' ? { type: 'keep', bottom: state.players[me].hand.slice(0, mulliganBottom(state.players[me])).map((o) => o.id) } : state.stack.length ? (state.stack[state.stack.length - 1].controller === me ? { type: 'resolve' } : { type: 'pass' }) : state.combatWindow ? { type: 'pass' } : state.step === 'attack' ? { type: 'declareAttackers', attacks: [] } : state.step === 'block' ? { type: 'declareBlockers', blocks: [] } : state.step === 'discard' ? { type: 'discard', cards: chooseDiscard(state, me) } : { type: 'endTurn' };
      try {
        perform(state, me, action);
      } catch (err) {
        // Ultimo tentativo: un'azione semplice che sblocca la situazione.
        const opp = opponents(state, me)[0];
        const tries: Action[] = state.step === 'attack' && opp ? [{ type: 'declareAttackers', attacks: possibleAttackers(state, me).filter((a) => mustAttack(a)).map((a) => ({ attacker: a.obj.id, defender: opp.id })) }] : [];
        tries.push({ type: 'resolve' }, { type: 'pass' }, { type: 'endTurn' });
        if (!tries.some((t) => { try { perform(state, me, t); return true; } catch { return false; } })) throw err;
      }
    }
    n++;
    onAction?.();
  }
  return n;
}

export { colorsOf };

/** Bersagli per gli effetti dell'ondata 9. */
function bestTarget9(state: GameState, me: PlayerId, e: Effect & { kind: 'c9' }, opts: TargetRef[]): { t: TargetRef; v: number } | undefined {
  // Ondata 29: bersagli ricordati per scudi e simili: l'IA non li usa (m = 9).
  if (e.id === 'tgt29' && e.m === 9) return undefined;
  // Segnalini messi su un bersaglio (ctr20): buoni per i propri permanenti, salvo quelli dannosi.
  const friendly = (e.id === 'tg29' && e.m === 1) || ['flicker', 'permGains', 'pumpX', 'unblockable', 'copyToken'].includes(e.id) || (e.id === 'ctr20' && !['-1/-1', 'stun', 'bounty'].includes(String(e.s)));
  // Ondata 29: m = 1: il bersaglio ne trae vantaggio (il proprio permanente, la propria magia, sé stessi).
  const good29 = e.id === 'tg29' && e.m === 1;
  if (AIM29.has(e.id)) return AIM29.get(e.id)!(state, me, e, opts);
  let best: { t: TargetRef; v: number } | undefined;
  for (const t of opts) {
    let v = -Infinity;
    if (t.kind === 'stack') {
      const it = state.stack.find((x) => x.id === t.id);
      if (!it || (it.controller === me) !== good29) continue;
      if (good29) { if (!best) best = { t, v: 3 }; continue; }
      v = stackThreat(state, me, it) - 3;
    } else if (t.kind === 'player') {
      if (good29) { if (t.id === me) best = { t, v: 2 }; continue; }
      if (t.id === me) continue;
      const o = state.players[t.id];
      v = 1 + threat(state, me, t.id) * 0.05 + (e.id === 'exileGraveyard' ? o.graveyard.length * 0.1 : 0) + (e.id === 'oppMayDraw' ? -threat(state, me, t.id) * 0.1 : 0);
    } else {
      const p = findPerm(state, t.id);
      if (!p) continue;
      const mine = p.controller === me;
      if (friendly !== mine) continue;
      if (e.id === 'flicker' && (p.obj.token || p.obj.isToken)) continue;
      if (e.id === 'unblockable' && (p.tapped || state.active !== me)) continue;
      v = friendly ? (isCreature(p.obj) ? power(p) + permValue(p) * 0.2 : 1) : permValue(p) + threat(state, me, p.controller) * 0.05;
      // Segnalini carica: meglio su un'Astronave che deve ancora arrivare alla soglia.
      if (e.id === 'ctr20' && e.s === 'charge') { const st = scriptFor(p.obj.card).station; v += st && chargeOf(p.obj) < st.creatureAt ? 10 : 0; }
    }
    if (v > 0 && (!best || v > best.v)) best = { t, v };
  }
  return best;
}
