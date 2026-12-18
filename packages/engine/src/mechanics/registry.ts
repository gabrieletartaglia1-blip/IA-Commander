/**
 * Registro delle meccaniche: ogni effetto "c9" può vivere in un modulo di `mechanics/`
 * insieme alla frase che lo riconosce e al codice che lo esegue, invece di essere sparso
 * tra un `parseEffectN` di abilities.ts e un `resolveCN` di game.ts.
 *
 * Questo file non importa nulla del motore (solo tipi), così sia abilities.ts sia game.ts
 * possono leggerlo senza cicli. I moduli delle meccaniche si registrano da soli quando
 * index.ts importa `mechanics/index.ts`.
 */
import type { Effect } from '../abilities.ts';
import type { CardObject, Choice, GameState, PlayerId, StackItem, TargetRef } from '../types.ts';

/** Un effetto "c9" con i campi che la meccanica dichiara come presenti. */
export type C9Effect<F extends object = object> = Effect & { kind: 'c9' } & F;

/** Tutto quello che serve a un effetto mentre si risolve. */
export interface ResolveCtx<F extends object = object> {
  state: GameState;
  player: PlayerId;
  source: CardObject;
  e: C9Effect<F>;
  target: TargetRef | undefined;
  item: StackItem | undefined;
}

/** Una scelta "opt" fatta dal giocatore e tornata all'effetto che l'aveva chiesta. */
export interface PickCtx {
  state: GameState;
  player: PlayerId;
  choice: Choice & { kind: 'opt' };
  picks: number[];
  ids: number[];
  src: CardObject | undefined;
}

export interface EffectDef<F extends object = object> {
  /** L'id dell'effetto (`C9(id, …)`). */
  id: string;
  /** Esegue l'effetto. `true` = gestito. */
  resolve(ctx: ResolveCtx<F>): boolean;
  /** Se l'effetto chiede una scelta con `why` = id, qui arriva la risposta. */
  pick?(ctx: PickCtx): boolean;
}

/** Riconosce una frase già normalizzata (senza punto finale) e ne ricava gli effetti. */
export type SentenceRule = (s: string) => Effect[] | undefined;

const EFFECTS = new Map<string, EffectDef<any>>();
const SENTENCES: SentenceRule[] = [];

/** Registra un effetto. Un id può avere una sola definizione. */
export function defineEffect<F extends object>(def: EffectDef<F>): EffectDef<F> {
  if (EFFECTS.has(def.id)) throw new Error(`Effetto già definito: ${def.id}`);
  EFFECTS.set(def.id, def);
  return def;
}

/** Registra una regola di lettura delle frasi (provate in ordine di registrazione). */
export function defineSentence(rule: SentenceRule): void {
  SENTENCES.push(rule);
}

export function effectDef(id: string): EffectDef<any> | undefined {
  return EFFECTS.get(id);
}

/** Prova le frasi delle meccaniche registrate; `undefined` se nessuna la riconosce. */
export function parseMechanicSentence(s: string): Effect[] | undefined {
  for (const rule of SENTENCES) {
    const r = rule(s);
    if (r) return r;
  }
  return undefined;
}

/** Costruisce un effetto c9 (come `C9` di abilities.ts). */
export function c9<F extends object>(id: string, extra: Omit<Effect & { kind: 'c9' }, 'kind' | 'id'> & F = {} as F): Effect {
  return { kind: 'c9', id, ...extra } as Effect;
}

/** I dati JSON che un effetto tiene nel campo `s`. */
export function data<T>(e: { s?: string }): T {
  return JSON.parse(String(e.s)) as T;
}
