/**
 * Registro delle meccaniche: ogni effetto "c9" può vivere in un modulo di `mechanics/`
 * insieme alla frase che lo riconosce e al codice che lo esegue, invece di essere sparso
 * tra un `parseEffectN` di abilities.ts e un `resolveCN` di game.ts.
 *
 * Questo file non importa nulla del motore (solo tipi), così sia abilities.ts sia game.ts
 * possono leggerlo senza cicli. I moduli delle meccaniche si registrano da soli quando
 * index.ts importa `mechanics/index.ts`.
 */
import type { CardScript, Effect } from '../abilities.ts';
import type { Card } from '@iac/cards';
import type { CardObject, Choice, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';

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

const LAST_SENTENCES: SentenceRule[] = [];
/** Registra una regola generale, provata solo quando nessun'altra ha riconosciuto la frase (non cambia le carte già lette). */
export function defineLastSentence(rule: SentenceRule): void {
  LAST_SENTENCES.push(rule);
}

/** Prova le regole generali, dopo tutte le altre. */
export function parseLastSentence(s: string): Effect[] | undefined {
  for (const rule of LAST_SENTENCES) {
    const r = rule(s);
    if (r) return r;
  }
  return undefined;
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

// ---------------------------------------------------------------------------------------------
// Ondata 29: regole che i moduli `w29-*.ts` registrano da soli
//
// Valgono solo nella terza lettura, fatta quando le prime due lasciano righe scoperte: aggiungerne
// una non cambia le carte già gestite. Le regole si provano nell'ordine in cui sono registrate.
// ---------------------------------------------------------------------------------------------

type PermLike = { obj: CardObject; controller: PlayerId };

/** Una condizione ("if …", "as long as …", "activate only if …"). `read` riceve il testo senza "if" e ritorna dati JSON. */
export interface CondRule<R extends object = any> {
  id: string;
  read(c: string): R | undefined;
  open(ctx: { state: GameState; player: PlayerId; r: R; perm?: PermLike }): boolean;
}
/** Un numero ("where X is …", "for each …", "equal to …"): si calcola quando tocca all'effetto che lo usa. */
export interface CountRule<R extends object = any> {
  id: string;
  read(c: string): R | undefined;
  value(ctx: { state: GameState; player: PlayerId; r: R; source: CardObject | undefined }): number;
}
/** Una parte di costo di un'abilità attivata ("Sacrifice …", "Exile …"). */
export interface CostRule<R extends object = any> {
  id: string;
  read(part: string): R | undefined;
  ok(ctx: { state: GameState; player: PlayerId; perm: Permanent; r: R }): boolean;
  pay(ctx: { state: GameState; player: PlayerId; perm: Permanent; r: R }): void;
}
/**
 * Ogni regola ricorda l'area che l'ha scritta (magie, inneschi, attivate, statiche): una carta si legge prima con le
 * sole regole della sua area, poi, se non basta, con tutte. Così aggiungere una regola in un'area non cambia le altre.
 */
export type Area29 = 'spells' | 'triggers' | 'activated' | 'statics';
const AREAS29 = new WeakMap<object, Area29>();
let ACTIVE29: Area29 | undefined;
export const setArea29 = (a: Area29 | undefined): void => { ACTIVE29 = a; };
export const area29 = (): string => ACTIVE29 ?? '';
export const areaOn29 = (a: Area29): boolean => !ACTIVE29 || ACTIVE29 === a;
const on29 = (rule: object): boolean => !ACTIVE29 || (AREAS29.get(rule) ?? ACTIVE29) === ACTIVE29;
/** Le stesse funzioni di registrazione, ma le regole appartengono a un'area (le usano i `w29-reg-*.ts`). */
export function inArea29<R extends object>(area: Area29, define: (rule: R) => void): (rule: R) => void {
  return (rule) => { AREAS29.set(rule, area); define(rule); };
}
const CONDS29 = new Map<string, CondRule>();
const COUNTS29 = new Map<string, CountRule>();
const COSTS29 = new Map<string, CostRule>();
const HEADS29: ((head: string) => object | undefined)[] = [];
const LINES29: ((script: CardScript, line: string, isSpell: boolean) => boolean)[] = [];
const REWRITES29: ((line: string) => string[][] | undefined)[] = [];
const once29 = (m: Map<string, unknown>, id: string) => { if (m.has(id) || /[:|]/.test(id)) throw new Error(`Regola già definita o nome non valido: ${id}`); };

export function defineCond<R extends object>(rule: CondRule<R>): void { once29(CONDS29, rule.id); CONDS29.set(rule.id, rule); }
export function defineCount<R extends object>(rule: CountRule<R>): void { once29(COUNTS29, rule.id); COUNTS29.set(rule.id, rule); }
export function defineCost<R extends object>(rule: CostRule<R>): void { once29(COSTS29, rule.id); COSTS29.set(rule.id, rule); }
/** Una testa d'innesco ("Whenever …", senza la virgola): ritorna un filtro `K28` del registro del turno (turn-log.ts). */
export function defineHead(rule: (head: string) => object | undefined): void { HEADS29.push(rule); }
/** Una riga intera: scrive nel copione e ritorna `true`, oppure `false` senza toccarlo. */
export function defineLine(rule: (script: CardScript, line: string, isSpell: boolean) => boolean): void { LINES29.push(rule); }
/** Altri modi di scrivere la riga: ogni alternativa è una lista di righe che, tutte lette, la sostituiscono. */
export function defineRewrite(rule: (line: string) => string[][] | undefined): void { REWRITES29.push(rule); }

export function readRule29(what: 'cond' | 'count', c: string): string | undefined {
  for (const r of (what === 'cond' ? CONDS29 : COUNTS29).values()) {
    if (!on29(r)) continue;
    const d = r.read(c);
    if (d) return what === 'cond' ? `k29:${r.id}:${JSON.stringify(d)}` : `k29|${r.id}|${JSON.stringify(d)}`;
  }
  return undefined;
}
const split29 = (code: string, sep: string): [string, any] => { const i = code.indexOf(sep, 4); return [code.slice(4, i), JSON.parse(code.slice(i + 1))]; };
export function openCond29(state: GameState, player: PlayerId, code: string, perm?: PermLike): boolean {
  const [id, r] = split29(code, ':');
  return CONDS29.get(id)?.open({ state, player, r, perm }) ?? false;
}
export function evalCount29(state: GameState, player: PlayerId, code: string, source: CardObject | undefined): number {
  const [id, r] = split29(code, '|');
  return COUNTS29.get(id)?.value({ state, player, r, source }) ?? 0;
}
export function costRule29(part: string): object | undefined {
  for (const c of COSTS29.values()) { if (!on29(c)) continue; const d = c.read(part); if (d) return { k: 'c29', n: 1, ctr: c.id, spec: JSON.stringify(d) }; }
  return undefined;
}
type C29 = { ctr?: string; spec?: string };
export const costOk29 = (state: GameState, player: PlayerId, perm: Permanent, c: C29): boolean => COSTS29.get(String(c.ctr))?.ok({ state, player, perm, r: JSON.parse(String(c.spec)) }) ?? false;
export function costPay29(state: GameState, player: PlayerId, perm: Permanent, c: C29): void { COSTS29.get(String(c.ctr))?.pay({ state, player, perm, r: JSON.parse(String(c.spec)) }); }
export function head29(h: string): object | undefined { for (const f of HEADS29) { if (!on29(f)) continue; const r = f(h); if (r) return r; } return undefined; }
export function lineRules29(script: CardScript, line: string, isSpell: boolean): boolean { return LINES29.some((f) => on29(f) && f(script, line, isSpell)); }
export function rewrites29(line: string): string[][] { return REWRITES29.flatMap((f) => (on29(f) ? f(line) : undefined) ?? []); }

const SENT29: SentenceRule[] = [];
/** Una frase d'effetto riconosciuta solo nella terza lettura. Preferirla a `defineLastSentence`. */
export function defineSentence29(rule: SentenceRule): void { SENT29.push(rule); }
export function parseSentence29(s: string): Effect[] | undefined { for (const f of SENT29) { if (!on29(f)) continue; const r = f(s); if (r) return r; } return undefined; }

// Bersagli descritti da un modulo (effetti `tg29`): permanenti, giocatori e magie in pila, anche con condizioni sui bersagli già scelti.
type LegalRule29 = (state: GameState, player: PlayerId, e: Effect, source: CardObject | undefined, ok: (p: Permanent) => boolean, taken: TargetRef[] | undefined) => TargetRef[];
let LEGAL29: LegalRule29 | undefined;
let TAKEN29: TargetRef[] | undefined;
export function defineTargets29(rule: LegalRule29): void { LEGAL29 = rule; }
export const legal29 = (state: GameState, player: PlayerId, e: Effect, source: CardObject | undefined, ok: (p: Permanent) => boolean): TargetRef[] => LEGAL29?.(state, player, e, source, ok, TAKEN29) ?? [];
/** Calcola i bersagli sapendo quali sono già stati scelti ("another target creature", "target creature that player controls"). */
export function withTaken29<T>(taken: TargetRef[], f: () => T): T {
  const sv = TAKEN29;
  TAKEN29 = taken;
  try { return f(); } finally { TAKEN29 = sv; }
}

let BUSY29 = 0;
/** Mentre una regola usa il motore per leggere una parte della sua frase, le regole che "compilano" righe intere non si richiamano. */
export const busy29 = (): string => (BUSY29 ? 'b' : '');
export function quiet29<T>(f: () => T): T {
  BUSY29++;
  try { return f(); } finally { BUSY29--; }
}

const WHOLE29: SentenceRule[] = [];
/** Una riga d'effetto intera, com'è scritta (con i punti), quando il motore non riesce a leggerla frase per frase. */
export function defineWhole(rule: SentenceRule): void { WHOLE29.push(rule); }
export function whole29(text: string): Effect[] | undefined {
  if (BUSY29) return undefined;
  for (const f of WHOLE29) { if (!on29(f)) continue; const r = f(text.trim()); if (r) return r; }
  return undefined;
}

type CardRule29 = (card: Card, read: (c: Card) => CardScript) => CardScript | undefined;
const CARDS29: CardRule29[] = [];
/** Un'intera carta riscritta (righe unite, un costo facoltativo detto come potenziamento…): `read` legge la carta riscritta. */
export function defineCard(rule: CardRule29): void { CARDS29.push(rule); }
export function cardRules29(card: Card, read: (c: Card) => CardScript): CardScript | undefined {
  for (const f of CARDS29) { if (!on29(f)) continue; const r = f(card, read); if (r && !r.unsupported.length) return r; }
  return undefined;
}

type CopyRule29 = (state: GameState, player: PlayerId, obj: CardObject, copy: (n: number, why: string) => void) => void;
let COPIES29: CopyRule29 | undefined;
/** "When you cast ~, copy it …": quante copie fare appena la magia è lanciata. */
export function defineCastCopies(rule: CopyRule29): void { COPIES29 = rule; }
export const castCopies29: CopyRule29 = (state, player, obj, copy) => COPIES29?.(state, player, obj, copy);
/**
 * Un filtro di bersagli o di gruppi che filterSpec non conosce ("creature that's attacking you", "1/1 creature").
 * `read` toglie dal testo la parte che capisce: ritorna il resto (letto da filterSpec) e i dati per `ok`.
 */
export interface FilterRule<R extends object = any> {
  id: string;
  read(f: string): { rest: string; r: R } | undefined;
  ok(ctx: { state: GameState; player: PlayerId; perm: Permanent; source: CardObject | undefined; r: R; x: number | undefined }): boolean;
}
const FILTERS29 = new Map<string, FilterRule>();
export function defineFilter<R extends object>(rule: FilterRule<R>): void { once29(FILTERS29, rule.id); FILTERS29.set(rule.id, rule); }
export type F29 = { id: string; r: object };
/** Toglie dal testo le parti capite dalle regole registrate; `undefined` se nessuna si applica. */
export function readFilter29(f: string): { rest: string; f29: F29[] } | undefined {
  let rest = f;
  const f29: F29[] = [];
  for (const rule of FILTERS29.values()) { const x = rule.read(rest); if (x) { rest = x.rest.trim(); f29.push({ id: rule.id, r: x.r }); } }
  return f29.length ? { rest, f29 } : undefined;
}
export const filterOk29 = (state: GameState, player: PlayerId, perm: Permanent, source: CardObject | undefined, fs: F29[], x: number | undefined): boolean =>
  fs.every((f) => FILTERS29.get(f.id)?.ok({ state, player, perm, source, r: f.r, x }) ?? false);

/** Agganci che i moduli `w29-*` riempiono e che mana.ts/game.ts chiamano (così mana.ts non dipende dai moduli). */
export const HOOKS29: {
  /** Il mana con questa restrizione può pagare la magia `obj`, l'abilità di `abil` o l'azione `kind` (girare a faccia in su…)? */
  spend?: (state: GameState, code: string, obj: CardObject | undefined, abil: CardObject | undefined, src: Permanent | undefined, kind: string | undefined) => boolean;
  /** Gli indici della riserva che non si possono spendere adesso. */
  locked?: (state: GameState, player: PlayerId, pool: string[], obj: CardObject | undefined, abil: CardObject | undefined, kind: string | undefined) => number[];
  /** Cosa produce un'abilità di mana con un conto o dei colori che dipendono dal gioco. */
  produce?: (state: GameState, player: PlayerId, code: string, perm: Permanent | undefined) => string[][];
} = {};

const FIRST29: SentenceRule[] = [];
/** Una frase che le regole vecchie spezzerebbero male: provata PRIMA di tutte le altre, solo nella terza lettura. */
export function defineFirst29(rule: SentenceRule): void { FIRST29.push(rule); }
export function parseFirst29(s: string): Effect[] | undefined { for (const f of FIRST29) { if (!on29(f)) continue; const r = f(s); if (r) return r; } return undefined; }
const PRE29: ((text: string) => string)[] = [];
/** Ritocchi al testo di un effetto (più frasi) prima di leggerlo, solo nella terza lettura: pronomi, sinonimi. */
export function definePre29(f: (text: string) => string): void { PRE29.push(f); }
export function pre29(text: string): string { return PRE29.reduce((t, f) => (on29(f) ? f(t) : t), text); }

const FIRSTLINES29: ((script: CardScript, line: string, isSpell: boolean) => boolean)[] = [];
/** Come `defineLine`, ma provata prima di tutte le altre letture della riga (solo nella terza lettura). */
export function defineFirstLine(rule: (script: CardScript, line: string, isSpell: boolean) => boolean): void { FIRSTLINES29.push(rule); }
export function firstLines29(script: CardScript, line: string, isSpell: boolean): boolean { return FIRSTLINES29.some((f) => on29(f) && f(script, line, isSpell)); }
