/**
 * Ondata 32, gruppo f: la zona ante, i cambi di proprietario, i turni saltati di Time Vault e la sotto-partita di Shahrazad.
 *
 * - **Ante.** Le partite non si giocano "per l'ante": nessuno punta una carta all'inizio. La zona nasce quando un effetto punta una
 *   carta e sta nello stato (`ante32`): le carte lì dentro sono fuori da tutte le altre zone e conservano il proprietario. Finita la
 *   partita non succede nulla ai mazzi salvati: i cambi di proprietario valgono solo per la partita in corso.
 * - **Sotto-partita.** Shahrazad segna `via32`; alla fine dell'azione game.ts chiama `inizia32` (tramite `GANCI32F`), che mette da parte lo stato della
 *   partita (dentro quello nuovo, `sub32`) e ne prepara uno nuovo coi grimori come mazzi. Lo stato resta lo stesso oggetto, quindi
 *   app e IA giocano la sotto-partita come una partita qualsiasi, mulligan compreso. Quando finisce, `finita32` rimette la partita
 *   principale com'era: grimori rimescolati, metà dei punti vita persa da chi non ha vinto.
 */
import { STARTING_LIFE, findPerm, log, nm, refreshAttachments, removePermanent, st11 } from '../game.ts';
import { Rng } from '../rng.ts';
import type { CardObject, GameState, PlayerId, PlayerState } from '../types.ts';
import { loseLife } from './life.ts';
import { GANCI32F } from './w32-f-canale.ts';
import { ask312, onAsk } from './w31-statics2-lib.ts';

// ————— La zona ante —————

export const ante32 = (state: GameState): CardObject[] => (state.x11?.ante32 as CardObject[] | undefined) ?? [];
/** Una carta fuori dal campo va nella zona ante. */
export function punta32(state: GameState, o: CardObject): void {
  (st11(state).ante32 ??= [] as never) as unknown;
  (st11(state).ante32 as unknown as CardObject[]).push(o);
  log(state, `${state.players[o.owner].name} punta ${o.card.name} (va nella zona ante).`, o.owner);
}
/** `p` punta la prima carta del suo grimorio: falso se non ne ha. */
export function puntaCima32(state: GameState, p: PlayerId): boolean {
  const o = state.players[p].library.shift();
  if (o) punta32(state, o);
  return !!o;
}
export function togliAnte32(state: GameState, o: CardObject): boolean { const l = ante32(state), i = l.findIndex((x) => x.id === o.id); if (i < 0) return false; l.splice(i, 1); return true; }

// ————— Cambi di proprietario —————

const ZONE = ['library', 'hand', 'graveyard', 'exile'] as const;
/** La carta cambia proprietario e passa nella stessa zona del nuovo. I comandanti restano di chi sono. Falso se la carta non c'è più. */
export function cambiaPadrone32(state: GameState, o: CardObject, p: PlayerId): boolean {
  if (o.isToken || o.token || o.isCommander) return false;
  let ok = !!findPerm(state, o.id) || ante32(state).some((x) => x.id === o.id) || state.stack.some((i) => i.source.id === o.id);
  for (const q of state.players) for (const z of ZONE) {
    const i = q[z].findIndex((x) => x.id === o.id);
    if (i < 0) continue;
    ok = true;
    if (q.id !== p) state.players[p][z].push(...q[z].splice(i, 1));
  }
  if (!ok) return false;
  if (o.owner !== p) {
    log(state, `${state.players[p].name} diventa proprietario di ${o.card.name} (per questa partita).`, p);
    // In una sotto-partita il cambio vale anche dopo.
    if (st11(state).sub32) ((st11(state).padroni32 ??= {} as never) as unknown as Record<number, PlayerId>)[o.id] = p;
  }
  o.owner = p;
  return true;
}
/** Una carta, ovunque sia (anche sul campo), va nel cimitero del suo proprietario. */
export function alCimitero32(state: GameState, o: CardObject): void {
  const x = findPerm(state, o.id);
  if (x) { log(state, `${nm(state, o)} va nel cimitero.`, o.owner); removePermanent(state, x, 'graveyard'); refreshAttachments(state); return; }
  if (state.players[o.owner].graveyard.some((y) => y.id === o.id)) return;
  let via = togliAnte32(state, o);
  for (const q of state.players) for (const z of ZONE) { const i = q[z].findIndex((y) => y.id === o.id); if (i >= 0) { q[z].splice(i, 1); via = true; } }
  if (via) { state.players[o.owner].graveyard.push(o); log(state, `${o.card.name} va nel cimitero di ${state.players[o.owner].name}.`, o.owner); }
}

// ————— Time Vault —————

interface Turni { t: number; no?: boolean; salta: PlayerId[]; chi?: PlayerId; extra?: boolean }
const volte = (state: GameState, p: PlayerId) => state.battlefield.filter((x) => x.controller === p && x.tapped && !x.obj.faceDown && !x.obj.token && x.obj.card.oracleText.includes('If you would begin your turn while') );
/**
 * Prima di passare il turno: chi sta per cominciarlo può saltarlo per STAPpare Time Vault. Vero se si aspetta la risposta di un
 * giocatore umano (poi `settle` richiama `nextTurn`). L'IA non salta turni: un turno perso adesso per uno in più dopo non le rende nulla.
 */
export function domanda32(state: GameState): boolean {
  if (!state.x11?.turni32 && !state.battlefield.some((x) => x.tapped && x.obj.card.name === 'Time Vault')) return false;
  let g = st11(state).turni32 as unknown as Turni | undefined;
  if (!g || g.t !== state.turn) st11(state).turni32 = (g = { t: state.turn, salta: [] }) as never;
  if (g!.no) return false;
  const ex = state.extraTurns?.find((p) => !state.players[p].lost);
  let p: PlayerId | undefined = ex;
  if (p === undefined) {
    const n = state.players.length, salta = [...g!.salta], pers = state.players.map((q) => Number(q.x11?.skip20 ?? 0));
    p = state.active;
    for (let i = 0; i < 3 * n; i++) {
      p = (p + (st11(state).rev31 ? n - 1 : 1)) % n;
      if (state.players[p].lost) continue;
      if (pers[p] > 0) { pers[p]--; continue; }
      const k = salta.indexOf(p);
      if (k >= 0) { salta.splice(k, 1); continue; }
      break;
    }
  }
  const [x] = volte(state, p);
  if (!x || !state.players[p].isHuman) { g!.no = true; return false; }
  g!.chi = p; g!.extra = ex !== undefined;
  state.step = 'end';
  ask312(state, p, x.obj, 'vault32', ['Inizio il turno', 'Salto il turno e la STAPpo'], { ai: [0], txt: `stai per cominciare un turno${ex !== undefined ? ' extra' : ''}: vuoi saltarlo?` });
  return true;
}
onAsk('vault32', ({ state, player, x, picks }) => {
  const g = st11(state).turni32 as unknown as Turni | undefined;
  if (!g) return;
  if (picks[0] !== 1 || !x || !x.tapped) { g.no = true; return; }
  x.tapped = false;
  log(state, `${state.players[player].name} salta il turno e STAPpa ${x.obj.card.name}.`, player);
  if (g.extra) state.extraTurns!.splice(state.extraTurns!.indexOf(player), 1); else g.salta.push(player);
});
/** Nel giro dei turni: questo giocatore ha scelto di saltare il suo? */
export function salta32(state: GameState, p: PlayerId): boolean { const l = (state.x11?.turni32 as unknown as Turni | undefined)?.salta, i = l?.indexOf(p) ?? -1; if (i < 0 || state.extraTurns?.length) return false; l!.splice(i, 1); return true; }

// ————— Shahrazad —————

interface Sotto { main: GameState; carta: string }
/** La partita principale messa da parte, se se ne sta giocando una dentro l'altra. */
export const sotto32 = (state: GameState): Sotto | undefined => state.x11?.sub32 as unknown as Sotto | undefined;
/** Quante sotto-partite sono aperte, una dentro l'altra. */
export const livello32 = (state: GameState): number => { let n = 0; for (let s = sotto32(state); s; s = sotto32(s.main)) n++; return n; };
export function chiedi32(state: GameState, carta: string): void { st11(state).via32 = carta as never; }
/** Il contenuto di `state` diventa `next` (l'oggetto resta lo stesso, perché app e IA lo tengono in mano). */
function scambia(state: GameState, next: GameState) { for (const k of Object.keys(state)) delete (state as unknown as Record<string, unknown>)[k]; Object.assign(state, next); }

/** Se Shahrazad si è appena risolta, comincia la sotto-partita. */
export function inizia32(state: GameState): void {
  const carta = state.x11?.via32 as string | undefined;
  if (!carta) return;
  delete state.x11!.via32;
  const { log: righe, ...resto } = state;
  const main = resto as GameState;
  const r = new Rng(state.rngState);
  const copia = (o: CardObject): CardObject => ({ id: o.id, card: o.front ?? o.card, owner: o.owner, isCommander: o.isCommander, ...((o.frontImage ?? o.image) && { image: o.frontImage ?? o.image }) });
  const players: PlayerState[] = main.players.map((q) => {
    const library = q.lost ? [] : r.shuffle(q.library.map(copia));
    return {
      id: q.id, name: q.name, isHuman: q.isHuman, life: q.lost ? 0 : STARTING_LIFE, library, hand: library.splice(0, 7), graveyard: [], exile: [],
      commandZone: q.lost ? [] : q.commandZone.filter((o) => o.isCommander).map(copia), commanderCasts: {}, commanderDamage: {}, landsPlayed: 0,
      lost: q.lost, ...(q.lostReason && { lostReason: q.lostReason }), drewFromEmpty: false, colorIdentity: q.colorIdentity, manaPool: [], mulligans: 0, kept: q.lost, poison: 0,
      ...(q.level && { level: q.level }), ...(q.passive && { passive: true }), ...(q.deck && { deck: q.deck }),
    };
  });
  log(state, `Comincia una sotto-partita (${carta}): i grimori fanno da mazzi. Chi non la vince perde metà dei punti vita nella partita principale.`);
  // Chi non arriva a sette carte perde appena si controlla.
  for (const q of players) if (!q.lost && q.hand.length < 7) { q.lost = q.kept = true; q.lostReason = 'meno di sette carte nel mazzo'; log(state, `${q.name} perde la sotto-partita (${q.lostReason}).`, q.id); }
  const vivi = players.filter((q) => !q.lost).map((q) => q.id);
  const primo = vivi.length ? r.pick(vivi) : main.active;
  scambia(state, {
    players, battlefield: [], turn: 1, active: primo, step: 'mulligan', waitingFor: primo, attacks: [], pendingBlockers: [], blocks: [], stack: [],
    nextId: main.nextId, rngState: r.state, log: righe, ...(main.stops && { stops: main.stops }), ...(main.practice && { practice: true }), ...(main.aiMs && { aiMs: main.aiMs }), x11: { sub32: { main, carta } as never },
  });
  if (vivi.length > 1) log(state, `Inizia ${players[primo].name}. Ognuno decide se tenere la mano o fare mulligan.`);
}

/** Se la sotto-partita è finita, torna a quella principale. Vero se è successo (game.ts ricontrolla lo stato). */
export function finita32(state: GameState): boolean {
  const s = sotto32(state);
  if (!s || state.step !== 'gameOver') return false;
  const { main, carta } = s, vince = state.winner, r = new Rng(state.rngState);
  const padroni = (state.x11!.padroni32 ?? {}) as unknown as Record<number, PlayerId>;
  scambia(state, { ...main, log: state.log, nextId: state.nextId, ...(state.stops && { stops: state.stops }) });
  // Le carte tornano nei grimori (anche quelle di chi ha perso, puntate o esiliate), nelle mani dell'ultimo proprietario.
  for (const q of state.players) for (const o of [...q.library]) { const p = padroni[o.id]; if (p !== undefined && p !== o.owner) { q.library.splice(q.library.indexOf(o), 1); o.owner = p; state.players[p].library.push(o); } }
  for (const q of state.players) r.shuffle(q.library);
  state.rngState = r.state;
  log(state, vince === undefined ? `La sotto-partita (${carta}) finisce senza vincitori: si torna alla partita principale.` : `${state.players[vince].name} vince la sotto-partita (${carta}): si torna alla partita principale.`);
  for (const q of state.players) {
    if (q.lost || q.id === vince || q.life <= 0) continue;
    const n = Math.ceil(q.life / 2);
    log(state, `${q.name} perde ${n} punti vita (metà).`, q.id);
    loseLife(state, q.id, n);
  }
  refreshAttachments(state);
  return true;
}
Object.assign(GANCI32F, { domanda: domanda32, salta: salta32, inizia: inizia32, finita: finita32 });
