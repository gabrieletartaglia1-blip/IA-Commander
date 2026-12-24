/**
 * IA avversaria, a regole: valuta le giocate con euristiche semplici e
 * ragiona sul tavolo a quattro (chi è la minaccia, chi è più debole).
 */
import { AIM29 } from './mechanics/w29-triggers-lib.ts';
import type { Effect } from './abilities.ts';
import { X_N, effectNeedsTarget, scriptFor, withX } from './abilities.ts';
import {
  extraCombats11, alt10Usable, additionalSacrifice, pitchCards10, canBlock, castView, casualtyCandidates, bargainCandidates, creatureTypesFor, ninjutsuOptions, canPayUpkeep, canTurnFaceUp, sacrificeCandidates, unearthable, suspendable, graveReturnable, castableCards, colorsOf, costOf, creaturesOf, crewPick, morphCastable, stationCrew, findPerm, hasKw, isCreature, isLand, isType, legalTargets,
  forcedAttacks30, MAX_HAND, maxHand20, faceOptions15, withFace15, activatableAbilities, maxX, modalEffects, modeCount, mulliganBottom, mustAttack, opponents, perform, planCast, playableLands,
  possibleAttackers, chargeOf, bothOk21, power, spellEffectsOf, stackTargetsNeeded, toughness,
  emblemPerms,
} from './game.ts';
import { ACT31, withTaken29 } from './mechanics/registry.ts';
import { parseCost, planPayment } from './mana.ts';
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
  const opts = legalTargets(state, me, e, source);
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
      v = e.n >= o.life ? 100 : e.n * 0.5 + (40 - o.life) * 0.05;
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
        v = mine ? -permValue(p) : permValue(p) * (e.kind === 'bounce' ? 0.4 : 1) + threat(state, me, p.controller) * 0.05;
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
}

function castOptions(state: GameState, me: PlayerId): Option[] {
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
      variants.push({ kicked: false, x, extra: base });
    }
    if (s.alt10 && alt10Usable(state, me, obj) && planCast(state, me, obj, { alt10: true }) && (s.alt10.kind === 'overload' || !planCast(state, me, obj))) variants.push({ kicked: false, x: 0, extra: { ...base, alt10: true } });
    const hand = state.players[me].hand.includes(obj);
    if (s.blitz && hand && planCast(state, me, obj, { blitz: true })) variants.push({ kicked: false, x: 0, extra: { blitz: true } });
    if (s.warp && hand && !planCast(state, me, obj) && planCast(state, me, obj, { warp: true })) variants.push({ kicked: false, x: 0, extra: { warp: true } });
    if (s.kicker && s.x11?.multikicker) {
      let k = 0;
      while (k < (s.x11?.andOr22 ? 3 : 10) && planCast(state, me, obj, { kicks11: k + 1 })) k++;
      if (k > 0 && !s.xCount) variants.push({ kicked: false, x: 0, extra: { ...base, kicks11: k } });
      // Ondata 21: X e multikicker insieme (Comet Storm): prova ogni ripartizione.
      if (s.xCount) for (let j = 1; j <= k; j++) variants.push({ kicked: false, x: maxX(state, me, obj, false, j), extra: { ...base, kicks11: j } });
    } else if (s.kicker && planCast(state, me, obj, { kicked: true })) variants.push({ kicked: true, x: maxX(state, me, obj, true) });
    if (s.evoke && state.players[me].hand.includes(obj) && planCast(state, me, obj, { evoke: true })) variants.push({ kicked: false, x: 0, evoke: true });
    let best: Option | undefined;
    for (const v of variants) {
      const o = castOption(state, me, obj, v.kicked, v.x, v.evoke, v.extra);
      if (o && (!best || o.score > best.score)) best = o;
    }
    if (best) out.push(best);
  }
  // Ondata 15: metà destra, Fuse, avventure, retro modali.
  for (const f of faceOptions15(state, me)) {
    if (f.land) continue;
    const o = withFace15(f.obj, f.face, () => (planCast(state, me, f.obj) ? castOption(state, me, f.obj, false, maxX(state, me, f.obj)) : undefined));
    if (o && o.action.type === 'cast') out.push({ ...o, action: { ...o.action, face15: f.face }, score: o.score + (f.kind === 'fuse' ? 0.5 : 0) });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Valuta una carta lanciata con queste scelte (kicker, X): il miglior modo e i bersagli. */
type Extra = { kicks11?: number; alt10?: boolean; blitz?: boolean; warp?: boolean; offspring?: boolean; casualty?: number; bargain?: number };

function castOption(state: GameState, me: PlayerId, obj: CardObject, kicked: boolean, x: number, evoke = false, extra: Extra = {}): Option | undefined {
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
    let score = 1 + costOf(state, obj, { x, kicked, evoke }).generic * 0.1 + obj.card.cmc * (evoke ? 0.2 : 0.6); // usare il mana è buono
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
        const bt = withTaken29(ts, () => bestTarget(state, me, e, view));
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
    if (isSpell && score < 2.5) return undefined; // non sprecare una magia senza un buon motivo
    return {
      action: { type: 'cast', card: obj.id, targets, ...(bestMode?.mode !== undefined && { mode: bestMode.mode }), ...(x && { x }), ...(kicked && { kicked }), ...(evoke && { evoke }), ...extra },
      score,
    };
  }
}

function chooseLand(state: GameState, me: PlayerId): CardObject | undefined {
  const lands = playableLands(state, me);
  if (!lands.length) return undefined;
  const have = new Set(state.battlefield.filter((p) => p.controller === me).flatMap((p) => scriptFor(p.obj.card).manaAbilities.flatMap((a) => a.produces.flat())));
  const needed = new Set(state.players[me].hand.flatMap((o) => (o.card.manaCost.match(/\{([WUBRG])\}/g) ?? []).map((x) => x[1])));
  const scoreLand = (o: CardObject) => {
    const s = scriptFor(o.card);
    const prod = new Set(s.manaAbilities.flatMap((a) => a.produces.flat()));
    let v = 0;
    for (const c of prod) if (needed.has(c) && !have.has(c)) v += 3;
    v += prod.size;
    if (s.entersTapped) v -= 1;
    return v;
  };
  return [...lands].sort((a, b) => scoreLand(b) - scoreLand(a))[0];
}

/** Attacchi: punta l'avversario più debole o più pericoloso, tenendo indietro i difensori necessari. */
function chooseAttacks(state: GameState, me: PlayerId): Attack[] {
  const attackers = possibleAttackers(state, me);
  const opps = opponents(state, me);
  if (!attackers.length || !opps.length) return [];
  // Pericolo per me nel prossimo giro: la potenza che gli avversari possono portare.
  const incoming = opps.reduce((s, o) => s + creaturesOf(state, o.id).reduce((x, p) => x + power(p), 0), 0);
  const myLife = state.players[me].life;

  const scored = opps.map((o) => {
    const blockers = creaturesOf(state, o.id).filter((p) => !p.tapped);
    const through = attackers.filter((a) => !blockers.some((b) => canBlock(b, a, state)));
    const throughDmg = through.reduce((s, a) => s + power(a), 0);
    const lethal = throughDmg >= o.life;
    return { o, blockers, score: (lethal ? 1000 : 0) + threat(state, me, o.id) + (40 - o.life) * 0.5 + throughDmg };
  });
  scored.sort((a, b) => b.score - a.score);
  const target = scored[0];

  const attacks: Attack[] = [];
  const sorted = [...attackers].sort((a, b) => permValue(a) - permValue(b));
  let keptBack = 0;
  for (const a of sorted.reverse()) {
    // Una creatura muore attaccando se un bloccante disponibile la uccide.
    const killers = target.blockers.filter((b) => canBlock(b, a, state) && (power(b) >= toughness(a) - a.damage || hasKw(b.obj, 'deathtouch')));
    const survivesAll = killers.length === 0;
    const trades = target.blockers.some((b) => canBlock(b, a, state) && power(a) >= toughness(b) && permValue(b) >= permValue(a) * 0.8);
    const vigilant = hasKw(a.obj, 'vigilance');
    // Tieni indietro abbastanza difesa se gli avversari possono ucciderci.
    const needDefense = incoming >= myLife * 0.6 && keptBack < 2 && !vigilant;
    if (mustAttack(a)) {
      attacks.push({ attacker: a.obj.id, defender: target.o.id });
      continue;
    }
    if (needDefense && !hasKw(a.obj, 'flying')) {
      keptBack++;
      continue;
    }
    if (survivesAll || trades || target.score >= 1000) attacks.push({ attacker: a.obj.id, defender: target.o.id });
  }
  // Se non è un attacco letale, abbatte i planeswalker del bersaglio con gli attaccanti più piccoli.
  if (target.score < 1000) {
    // Prima le mie Battaglie protette da lui (sconfiggerle mi dà il retro), poi i suoi planeswalker.
    const battles = state.battlefield.filter((p) => p.controller === me && isType(p.obj, 'Battle') && p.protector === target.o.id).sort((a, b) => (a.defense ?? 0) - (b.defense ?? 0));
    const pws = state.battlefield.filter((p) => p.controller === target.o.id && isType(p.obj, 'Planeswalker') && !isCreature(p.obj)).sort((a, b) => (a.loyalty ?? 0) - (b.loyalty ?? 0));
    const free = [...attacks].sort((x, y) => power(findPerm(state, x.attacker)!) - power(findPerm(state, y.attacker)!));
    for (const pw of [...battles, ...pws]) {
      let dmg = 0;
      const hp = isType(pw.obj, 'Battle') ? pw.defense ?? 0 : pw.loyalty ?? 0;
      while (dmg < hp && free.length) {
        const a = free.shift()!;
        a.planeswalker = pw.obj.id;
        dmg += power(findPerm(state, a.attacker)!);
      }
    }
  }
  const seen13 = new Set<number>();
  return attacks.filter((a) => !seen13.has(a.attacker) && !!seen13.add(a.attacker));
}

/** Blocchi: scambi favorevoli, e blocchi d'emergenza se il danno sarebbe letale. */
function chooseBlocks(state: GameState, me: PlayerId): Block[] {
  const incoming = state.attacks.filter((a) => a.defender === me).map((a) => findPerm(state, a.attacker)!).filter(Boolean);
  const available = creaturesOf(state, me).filter((p) => !p.tapped);
  const used = new Set<number>();
  const blocks: Block[] = [];
  let damage = incoming.reduce((s, a) => s + power(a), 0);
  const life = state.players[me].life;
  const cmdDanger = (a: Permanent) => a.obj.isCommander && (state.players[me].commanderDamage[a.obj.id] ?? 0) + power(a) >= 21;

  // Dal più pericoloso al meno pericoloso.
  for (const a of [...incoming].sort((x, y) => power(y) - power(x))) {
    if (hasKw(a.obj, 'menace')) continue; // semplificazione: non blocchiamo la minaccia
    const candidates = available.filter((b) => !used.has(b.obj.id) && canBlock(b, a, state));
    const kills = (b: Permanent) => power(b) >= toughness(a) - a.damage || hasKw(b.obj, 'deathtouch');
    const survives = (b: Permanent) => power(a) < toughness(b) - b.damage && !hasKw(a.obj, 'deathtouch');
    let pick =
      candidates.find((b) => kills(b) && survives(b)) ??
      candidates.find((b) => survives(b)) ??
      candidates.find((b) => kills(b) && permValue(b) <= permValue(a));
    if (!pick && (damage >= life || cmdDanger(a))) {
      // Blocco d'emergenza con la creatura meno preziosa.
      pick = [...candidates].sort((x, y) => permValue(x) - permValue(y))[0];
    }
    if (pick) {
      used.add(pick.obj.id);
      blocks.push({ blocker: pick.obj.id, attacker: a.obj.id });
      if (!hasKw(a.obj, 'trample')) damage -= power(a);
    }
  }
  return blocks;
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

/** Mulligan: tiene 2-5 terre (dopo due mulligan tiene comunque). */
function chooseMulligan(state: GameState, me: PlayerId): Action {
  const p = state.players[me];
  const lands = p.hand.filter(isLand).length;
  const powder = lands < 2 || lands > 5 ? p.hand.find((o) => scriptFor(o.card).x11?.powder32) : undefined;
  if (powder) return { type: 'mulligan', powder32: powder.id };
  if (p.mulligans < 2 && (lands < 2 || lands > 5)) return { type: 'mulligan' };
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
function activationOptions(state: GameState, me: PlayerId): Option[] {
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
          const bt = bestTarget(state, me, e, perm.obj);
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
      if (ok && score > 1.5) out.push({ action: { type: 'activate', perm: perm.obj.id, ability: index, targets }, score });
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

/** La prossima azione dell'IA per il giocatore `me`. */
export function decide(state: GameState, me: PlayerId): Action {
  { const h31 = ACT31.decide?.(state, me); if (h31) return h31 as Action; }
  const top = state.stack[state.stack.length - 1];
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
    const targets = stackTargetsNeeded(top, mode).map((e) => bestTarget(state, me, e, top.source)?.t).filter((t): t is TargetRef => !!t);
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
      return { type: 'declareAttackers', attacks: forcedAttacks30(state, me, chooseAttacks(state, me)) };
    case 'block':
      return { type: 'declareBlockers', blocks: chooseBlocks(state, me) };
    case 'discard':
      return { type: 'discard', cards: chooseDiscard(state, me) };
    default:
      return { type: 'endTurn' };
  }
}

/** Fa giocare l'IA finché tocca a un umano o la partita finisce. Restituisce il numero di azioni eseguite. */
export function runAI(state: GameState, maxActions = 2000): number {
  let n = 0;
  while (state.step !== 'gameOver' && !state.players[state.waitingFor].isHuman && n < maxActions) {
    const me = state.waitingFor;
    let action = decide(state, me);
    try {
      perform(state, me, action);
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
