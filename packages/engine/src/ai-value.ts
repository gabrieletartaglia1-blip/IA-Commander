/**
 * Quanto vale una situazione per l'IA: punti vita, permanenti, carte in mano e mana, rispetto agli avversari.
 * L'unità di misura è circa "mezza carta": una carta in mano vale poco più di 2.
 */
import { scriptFor } from './abilities.ts';
import { hasKw, isCreature, isLand, isType, opponents, power, toughness } from './game.ts';
import type { GameState, Permanent, PlayerId } from './types.ts';

/** Una carta in mano. */
export const HAND = 2.3;
const WIN = 10000;

/** Valore dei punti vita: ogni punto perso pesa di più quando ne restano pochi. */
export function lifeValue(life: number): number {
  return life <= 0 ? -40 : 40 * (1 - Math.exp(-life / 14)) + Math.max(0, Math.min(life, 200) - 40) * 0.04;
}

/** Parole chiave che rendono una creatura più pericolosa di quanto dicano forza e costituzione. */
const KW: [string, number, number][] = [
  // nome, valore fisso, valore per punto di forza
  ['flying', 0.5, 0.35], ['double strike', 0.5, 0.8], ['first strike', 0.6, 0.1], ['trample', 0.2, 0.2], ['menace', 0.3, 0.2],
  ['deathtouch', 1.8, 0], ['lifelink', 0.4, 0.35], ['vigilance', 0.4, 0.1], ['indestructible', 2.5, 0.2], ['hexproof', 1.2, 0.1], ['shroud', 1, 0], ['haste', 0.3, 0], ['reach', 0.3, 0],
];

/** Quanto conta un permanente sul campo, abilità comprese. */
export function boardValue(p: Permanent): number {
  const c = p.obj.card;
  const token = !!p.obj.token || !!p.obj.isToken;
  const s = p.obj.token || p.obj.faceDown ? undefined : scriptFor(c);
  // Un motore (innesca, si attiva, potenzia le altre) vale più del suo corpo.
  const engine = s && !isLand(p.obj) ? Math.min(4, s.triggers.filter((t) => t.event !== 'etb').length * 1.6 + s.activated.length * 0.7 + s.anthems.length * 1.5) : 0;
  let v = 0;
  if (isCreature(p.obj)) {
    const pw = Math.max(0, power(p));
    v = 0.6 + pw * 1.15 + Math.max(0, toughness(p)) * 0.55 + engine + (token ? 0 : c.cmc * 0.25);
    for (const [k, flat, per] of KW) if (hasKw(p.obj, k as never)) v += flat + per * pw;
    if (p.bonus?.cantAttackOrBlock) v *= 0.3;
    if (hasKw(p.obj, 'defender')) v -= pw * 0.6;
  } else if (isType(p.obj, 'Planeswalker')) v = 2.5 + (p.loyalty ?? 0) * 0.8 + c.cmc * 0.4;
  else if (isLand(p.obj)) v = 0.5 + engine;
  else if (token) v = 0.7;
  else if (p.attachedTo !== undefined) v = 1 + c.cmc * 0.3;
  else v = 1.2 + c.cmc * 0.65 + engine;
  if (s?.manaAbilities.length && !token) v += 0.6;
  if (p.obj.isCommander) v += 1;
  if (p.stun) v -= 0.5;
  return Math.max(0.1, v);
}

/** Valore delle fonti di mana: le prime contano molto, oltre le dieci quasi niente. */
function manaValue(n: number): number {
  let v = 0;
  for (let i = 1; i <= n; i++) v += i <= 5 ? 3.4 : i <= 8 ? 2.3 : i <= 10 ? 1 : 0.3;
  return v;
}

/** La forza di un giocatore al tavolo. */
export function standing(state: GameState, id: PlayerId): number {
  const p = state.players[id];
  if (p.lost) return 0;
  let v = lifeValue(p.life);
  let mana = 0;
  for (const x of state.battlefield) {
    if (x.controller !== id) continue;
    v += boardValue(x);
    if (isLand(x.obj) || (!x.obj.token && !x.obj.isToken && scriptFor(x.obj.card).manaAbilities.length)) mana++;
  }
  v += manaValue(mana);
  // Le carte oltre il limite della mano valgono poco: andranno scartate.
  for (let i = 0; i < p.hand.length; i++) v += i < 7 ? HAND : 0.4;
  v += p.graveyard.length * 0.03 - p.poison * p.poison * 0.35 + (p.energy ?? 0) * 0.2;
  for (const d of Object.values(p.commanderDamage)) v -= d * d * 0.04;
  if (state.monarch === id) v += 4;
  // Con il grimorio quasi vuoto pescare diventa un pericolo.
  if (p.library.length < 8) v -= (8 - p.library.length) * 2;
  return v;
}

/** Valore della partita per `me`: la propria forza meno quella degli avversari, i più forti pesano di più. */
export function evaluate(state: GameState, me: PlayerId): number {
  if (state.step === 'gameOver') return state.winner === me ? WIN : -WIN;
  if (state.players[me].lost) return -WIN;
  const opp = opponents(state, me).map((o) => standing(state, o.id)).sort((a, b) => b - a);
  let v = standing(state, me);
  opp.forEach((x, i) => { v -= x * (opp.length === 1 ? 0.95 : i === 0 ? 0.5 : 0.36); });
  // Un avversario eliminato è un passo verso la vittoria.
  return v + state.players.filter((p) => p.lost).length * 25;
}
