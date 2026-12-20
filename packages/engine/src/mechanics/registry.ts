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

// ---------------------------------------------------------------------------------------------
// Effetti con parametri dal nome chiaro
// ---------------------------------------------------------------------------------------------

/** I campi grezzi di un effetto c9 (quelli che finiscono nel copione della carta). */
export type RawFields = Omit<Effect & { kind: 'c9' }, 'kind' | 'id'>;

/** Tutto quello che serve a un effetto con parametri mentre si risolve: `p` sono i parametri letti. */
export type TypedResolveCtx<P> = ResolveCtx & { p: P };

export interface TypedEffectDef<P> {
  id: string;
  /**
   * Scrive i parametri nei campi grezzi del copione (n, m, s, target…). Va scritto in modo da
   * produrre esattamente gli stessi campi, nello stesso ordine, che le carte hanno già: è quello
   * che l'impronta delle carte confronta.
   */
  encode(p: P): RawFields;
  /** Legge i parametri dai campi grezzi (anche da quelli scritti altrove, per esempio con X). */
  decode(e: C9Effect): P;
  resolve(ctx: TypedResolveCtx<P>): boolean;
  pick?(ctx: PickCtx): boolean;
}

/** Un effetto con parametri: `make` costruisce l'effetto da mettere nel copione. */
export interface TypedEffect<P> {
  id: string;
  make(p: P): Effect;
  read(e: C9Effect): P;
}

/**
 * Registra un effetto i cui parametri hanno un nome e un tipo. Le frasi lo costruiscono con
 * `make({ … })` e `resolve` lo riceve già letto in `p`, invece di frugare in n/m/s.
 */
export function defineTypedEffect<P>(def: TypedEffectDef<P>): TypedEffect<P> {
  defineEffect({
    id: def.id,
    resolve: (ctx) => def.resolve({ ...ctx, p: def.decode(ctx.e as C9Effect) }),
    ...(def.pick && { pick: def.pick }),
  });
  return { id: def.id, make: (p) => c9(def.id, def.encode(p)), read: (e) => def.decode(e) };
}

/** Il parametro più comune: un numero (quante carte, quanti segnalini, quanti punti vita; X_N = X). */
export interface Count {
  count: number;
}

/** Un effetto con un solo parametro, `count`, nel campo grezzo `n` (`fallback` se manca). */
export function defineCountEffect(def: { id: string; fallback: number; resolve(ctx: TypedResolveCtx<Count>): boolean; pick?(ctx: PickCtx): boolean }): TypedEffect<Count> {
  return defineTypedEffect<Count>({
    id: def.id,
    encode: (p) => ({ n: p.count }),
    decode: (e) => ({ count: e.n ?? def.fallback }),
    resolve: def.resolve,
    ...(def.pick && { pick: def.pick }),
  });
}
