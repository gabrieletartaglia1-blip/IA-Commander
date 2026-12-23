/**
 * Ondata 30, gruppo statics: righe statiche, di sostituzione, costi e parole chiave rimaste scoperte.
 *
 * - `w30-statics-lib.ts`     gruppi di permanenti, regole a tempo;
 * - `w30-statics-combat.ts`  chi può attaccare e bloccare, e a che prezzo.
 * Qui: le righe che in partita non fanno niente (costruzione del mazzo, draft), le riscritture e gli effetti continui calcolati.
 */
import type { EquipBonus } from '../abilities.ts';
import { bag, isType, st11, x11Perms } from '../game.ts';
import type { GameState } from '../types.ts';
import { defineFirstLine, defineRewrite } from './w30-reg-statics.ts';
import { cap30 } from './w30-statics-lib.ts';
import './w30-statics-combat.ts';
import './w30-statics-enter.ts';
import './w30-statics-cast.ts';
import './w30-statics-text.ts';
import './w30-statics-saga.ts';
import './w30-statics-prog.ts';
import './w30-statics-from.ts';
import { exiledKw30, tests30 } from './w30-statics-misc.ts';
import { heads30 } from './w30-statics-heads.ts';
import { colors30, more30 } from './w30-statics-more.ts';
import { acts30 } from './w30-statics-rules.ts';

/** Effetti continui di quest'area (chiamata da `refreshAttachments`). */
export function statics30(state: GameState, add: (id: number, b: EquipBonus) => void) {
  acts30(state, add);
  more30(state, add);
  colors30(state);
  exiledKw30(state, (id, kws) => add(id, { power: 0, toughness: 0, keywords: kws as EquipBonus['keywords'] }));
  // Racconto duraturo ("Storied"): con tre o più artefatti, leggendari o Saghe, per il resto della partita.
  for (const x of x11Perms(state, 'storied15')) {
    const p = state.players[x.controller];
    if (!p.x11?.story30 && state.battlefield.filter((y) => y.controller === p.id && (isType(y.obj, 'Artifact') || isType(y.obj, 'Legendary') || isType(y.obj, 'Saga'))).length >= 3) bag(p).story30 = true;
  }
  // Arboria: chi, nel proprio turno, ha lanciato una magia o messo in campo un permanente non pedina.
  const a = state.active;
  if ((state.castsThisTurn?.[a] ?? 0) > 0 || state.battlefield.some((x) => x.controller === a && x.enteredTurn === state.turn && !x.obj.token && !x.obj.isToken)) ((st11(state).act30 ??= {}) as Record<number, number>)[a] = state.turn;
}

// Righe che valgono solo mentre si costruisce il mazzo o durante il draft: in partita non fanno niente.
defineFirstLine((_script, line) =>
  /^Companion — /.test(line)
  || /^Rulebreaker — /.test(line)
  || /^(?:Reveal ~ as you draft it|As you draft a (?:creature )?card, you may|During the draft, you may|Instead of drafting a card from a booster pack|Immediately after the draft|As long as ~ is face up during the draft|Each player passes the last card from each booster pack)/.test(line));

defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  const out: string[][] = [];
  // "Flying, protection from Demons", "Flash, convoke", "Flying; trample; rampage 4": una parola chiave per riga.
  if (/[,;]/.test(l) && !/[.:"—]|\{/.test(l) && l.split(/[,;] /).length <= 6) out.push(l.split(/[,;] /).map(cap30));
  return out.length ? out : undefined;
});

heads30();
tests30();
