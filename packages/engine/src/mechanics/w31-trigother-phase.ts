/**
 * Ondata 31, inneschi su altri eventi: passi e fasi aggiuntive.
 * `altroMantenimento` (subito dopo questo, oppure dopo il combattimento), `altraFaseIniziale` (STAP, mantenimento e pescata
 * dopo la fase principale in corso), `altraFine` (un altro passo finale) e i combattimenti aggiuntivi con una regola
 * ("only land creatures can attack during that combat phase").
 */
import { drawCards } from './draw.ts';
import { castSpec16, fireTriggers, log, perform, permSpec18, st11, untapStep, upkeepStep } from '../game.ts';
import { scriptFor } from '../abilities.ts';
import type { GameState, Permanent, PlayerId } from '../types.ts';

interface Ph { t: number; up: number; dopo: number; begin: number; end: number; ends: number; back?: { to: 'main2' | 'end'; draw?: boolean }; no?: 'main'; noP?: PlayerId }
const ph = (s: GameState): Ph => { const g = st11(s); const p = g.ph31 as Ph | undefined; if (p?.t === s.turn) return p; return (g.ph31 = { t: s.turn, up: 0, dopo: 0, begin: 0, end: 0, ends: 0 }) as Ph; };

/** Altri passi di mantenimento: subito dopo questo, o (dal combattimento) dopo questa fase. */
export function altroMantenimento(s: GameState, n: number, dopo = false) { if (n > 0) ph(s)[dopo ? 'dopo' : 'up'] += Math.min(n, 50); }
export function altraFaseIniziale(s: GameState) { ph(s).begin++; }
export function altraFine(s: GameState) { ph(s).end++; }
/** È il primo passo finale del turno? */
export const primaFine = (s: GameState): boolean => ph(s).ends <= 1;
/** Il giocatore di turno salta le fasi principali di questo turno. */
export function saltaMain(s: GameState) { ph(s).no = 'main'; }

const via = (s: GameState) => { s.step = 'upkeep'; log(s, `${s.players[s.active].name} ha un altro mantenimento.`, s.active); upkeepStep(s, s.active); };

/** Mantenimento a pila vuota: ce n'è un altro, o si torna dove si era? */
export function upkeep31(s: GameState): boolean {
  const p = ph(s);
  if (p.up > 0) { p.up--; via(s); return true; }
  if (!p.back) return false;
  if (p.back.draw) {
    p.back.draw = false;
    s.step = 'draw';
    drawCards(s, s.active, 1);
    log(s, `${s.players[s.active].name} pesca una carta (fase iniziale aggiuntiva).`, s.active);
    fireTriggers(s, 'eachDrawStep', [...s.battlefield], undefined, s.active);
    fireTriggers(s, 'yourDraw20', s.battlefield.filter((x) => x.controller === s.active));
    return true;
  }
  if (p.back.to === 'main2' && p.dopo > 0) { p.dopo--; via(s); return true; }
  if (p.back.to === 'end' && p.begin > 0) { iniziale(s); return true; }
  const to = p.back.to;
  p.back = undefined;
  s.step = 'main2';
  if (to === 'end') (p as { fine?: boolean }).fine = true;
  return true;
}
/** Acquisizione a pila vuota: se era quella di una fase iniziale aggiuntiva, si torna dove si era. */
export const dopoPesca31 = (s: GameState): boolean => !!ph(s).back && upkeep31(s);
function iniziale(s: GameState) {
  const p = ph(s);
  p.begin--;
  p.back = { to: 'end', draw: true };
  log(s, `${s.players[s.active].name} ha una fase iniziale aggiuntiva.`, s.active);
  untapStep(s, s.active);
  s.step = 'upkeep';
  upkeepStep(s, s.active);
}
/** Fase principale a pila vuota: 'again' = si ricomincia il giro, 'done' = ha già fatto tutto un'altra azione. */
export function main31(s: GameState): 'again' | 'done' | undefined {
  const p = (st11(s).ph31 as Ph | undefined)?.t === s.turn ? ph(s) : undefined;
  if (!p) return undefined;
  if (s.step === 'main2' && p.dopo > 0) { p.dopo--; p.back = { to: 'main2' }; via(s); return 'again'; }
  if ((s.step === 'main2' && (p as { fine?: boolean }).fine) || (p.no === 'main' && (s.step === 'main1' || s.step === 'main2'))) {
    const comb = p.no === 'main' && s.step === 'main1';
    s.waitingFor = s.active;
    if (!comb && !(p as { fine?: boolean }).fine) log(s, `${s.players[s.active].name} salta la fase principale.`, s.active);
    perform(s, s.active, { type: comb ? 'goToCombat' : 'endTurn' });
    return 'done';
  }
  return undefined;
}
/** Si sta per finire il turno: prima la fase iniziale aggiuntiva. Conta i passi finali. */
export function primaDellaFine31(s: GameState, _player: PlayerId): boolean {
  const p = ph(s);
  delete (p as { fine?: boolean }).fine;
  if (p.begin > 0) { iniziale(s); return true; }
  p.ends++;
  return false;
}
/** Il passo finale è finito: ce n'è un altro? */
export function fineExtra31(s: GameState): boolean {
  const p = (st11(s).ph31 as Ph | undefined)?.t === s.turn ? ph(s) : undefined;
  if (!p?.end) return false;
  p.end--;
  s.step = 'main2';
  s.waitingFor = s.active;
  log(s, `${s.players[s.active].name} ha un altro passo finale.`, s.active);
  perform(s, s.active, { type: 'endTurn' });
  return true;
}
/** Chi finisce il turno senza combattere salterebbe gli inneschi della seconda fase principale: qualcuno li aspetta? */
export const serveMain2_31 = (s: GameState): boolean => s.battlefield.some((x) => !x.obj.token && !x.obj.faceDown && scriptFor(x.obj.card).triggers.some((t) => String(t.event) === 'main2_21' || String(t.event) === 'epMain2_31' || String(t.event) === 'anyMain2_21'));

// ————— Combattimenti aggiuntivi con una regola —————

interface Reg { t: number; sp?: string; ids?: number[] }
/** Il prossimo combattimento aggiuntivo di questo turno: attaccano solo queste creature. */
export function soloIn(s: GameState, r: Omit<Reg, 't'>) { ((st11(s).reg31 ??= []) as Reg[]).push({ ...r, t: s.turn }); }
export function regolaCombat31(s: GameState) { const l = ((st11(s).reg31 ?? []) as Reg[]).filter((r) => r.t === s.turn); const c = l.shift(); st11(s).reg31 = l; st11(s).regOra31 = c; }
export function combatOk31(s: GameState, x: Permanent): boolean { if ((st11(s).nonAtt31 as Record<number, number> | undefined)?.[x.controller] === s.turn) return false; const r = st11(s).regOra31 as Reg | undefined; if (!r || r.t !== s.turn) return true; return r.ids ? r.ids.includes(x.obj.id) : !r.sp || permSpec18(x, r.sp) || castSpec16(x.obj, r.sp); }
