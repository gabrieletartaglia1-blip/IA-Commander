/**
 * Il replay: la partita registrata mossa per mossa, per rivederla avanti e indietro.
 *
 * Rigiocare le mosse dal seme non basta (le IA scelgono anche in base al tempo che hanno), quindi si registra lo stato
 * dopo ogni mossa. Per tenerlo piccolo si scrive solo ciò che è cambiato dalla mossa prima, e ogni carta una volta sola.
 * La registrazione è fatta di soli dati (JSON). Rileggendola, le parti che non cambiano sono le stesse in tutti i
 * momenti: si tengono in memoria tutti insieme e si salta subito a uno qualsiasi.
 */
import type { Card } from '@iac/cards';
import { importMemory } from './game.ts';
import type { GameState } from './types.ts';

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
/** Pezzi di elenco tolti e aggiunti, in ordine: da dove, quanti toglierne, che cosa mettere. */
type Splice = [at: number, del: number, add: Json[]];
/** Che cosa cambia: tutto il valore, dei campi (e quelli tolti), o un elenco (pezzi, poi gli elementi modificati). */
export type Patch = ['=', Json] | ['o', Record<string, Patch>, string[]?] | ['a', Splice[], Record<string, Patch>?];

export interface ReplayChunk {
  /** Si riparte da capo: la prima mossa è uno stato intero e le carte si contano da zero (partita ripresa). */
  start?: true;
  /** Le carte viste per la prima volta. */
  cards: Card[];
  frames: Patch[];
}

/** Se cambia solo questo, sul tavolo non si vede niente (per esempio qualcuno passa): non è una mossa da rivedere. */
const QUIET = new Set(['waitingFor', 'priority', 'stepWin', 'combatWindow', 'blockersWindowDone', 'rngState', 'nextId', 'stops', 'keepMana', 'revealSnap', 'aiMs', 'x11', 'w9', 'recap']);
/** Memoria di servizio che non serve per guardare la partita. */
const SKIP = new Set(['revealSnap', 'stops', 'keepMana', 'aiMs']);

const isPlain = (v: Json): v is { [k: string]: Json } => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Mappe, insiemi, carte e numeri infiniti sono scritti come oggetti con il campo "$": si cambiano tutti interi. */
const isTagged = (v: { [k: string]: Json }) => '$' in v;

function same(a: Json, b: Json): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!isPlain(a) || !isPlain(b)) return false;
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every((x) => x in b && same(a[x], b[x]));
}
/** Un oggetto di gioco o un permanente si riconosce dall'id anche se è cambiato. */
const idOf = (v: Json): Json | undefined => (isPlain(v) ? v.id ?? (isPlain(v.obj) ? v.obj.id : undefined) : undefined);
const alike = (a: Json, b: Json) => {
  const i = idOf(a);
  return i !== undefined ? i === idOf(b) : same(a, b);
};

function diff(a: Json, b: Json): Patch | undefined {
  if (a === b) return undefined;
  if (Array.isArray(a) && Array.isArray(b)) return diffList(a, b);
  if (!isPlain(a) || !isPlain(b) || isTagged(a) || isTagged(b)) return same(a, b) ? undefined : ['=', b];
  const set: Record<string, Patch> = {};
  for (const k of Object.keys(b)) {
    const p = k in a ? diff(a[k], b[k]) : (['=', b[k]] as Patch);
    if (p) set[k] = p;
  }
  const gone = Object.keys(a).filter((k) => !(k in b));
  if (gone.length) return ['o', set, gone];
  return Object.keys(set).length ? ['o', set] : undefined;
}

function diffList(a: Json[], b: Json[]): Patch | undefined {
  const cuts: Splice[] = [];
  // Il registro perde le righe più vecchie mentre ne arrivano di nuove: si cerca di quanto è scorso.
  if (a.length && b.length && !alike(a[0], b[0])) {
    const k = a.findIndex((_, i) => i > 0 && a.length - i <= b.length && a.slice(i).every((x, j) => alike(x, b[j])));
    if (k > 0) {
      cuts.push([0, k, []]);
      a = a.slice(k);
    }
  }
  let i = 0;
  while (i < a.length && i < b.length && alike(a[i], b[i])) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && alike(a[a.length - 1 - j], b[b.length - 1 - j])) j++;
  const del = a.length - i - j;
  const add = b.slice(i, b.length - j);
  if (del || add.length) cuts.push([i, del, add]);
  const edit: Record<string, Patch> = {};
  for (let k = 0; k < b.length; k++) {
    if (k >= i && k < i + add.length) continue;
    const p = diff(a[k < i ? k : k - add.length + del], b[k]);
    if (p) edit[k] = p;
  }
  if (Object.keys(edit).length) return ['a', cuts, edit];
  return cuts.length ? ['a', cuts] : undefined;
}

/** Registra una partita: `add` dopo ogni mossa, `take` per salvare ciò che si è aggiunto dall'ultima volta. */
export class ReplayRecorder {
  private prev: Json | undefined;
  private ids = new Map<string, number>();
  private known = new WeakMap<object, number>();
  private chunk: ReplayChunk = { start: true, cards: [], frames: [] };

  /** Registra la partita com'è adesso; falso se sul tavolo non è cambiato niente. */
  add(state: GameState): boolean {
    const now = this.encode(Object.fromEntries(Object.entries(state).filter(([k]) => !SKIP.has(k))), []) as Json;
    if (this.prev === undefined) this.chunk.frames.push(['=', now]);
    else {
      const p = diff(this.prev, now);
      if (!p || (p[0] === 'o' && Object.keys(p[1]).every((k) => QUIET.has(k)) && (p[2] ?? []).every((k) => QUIET.has(k)))) return false;
      this.chunk.frames.push(p);
    }
    this.prev = now;
    return true;
  }

  /** Quello che manca dall'ultima volta; undefined se non c'è niente di nuovo. */
  take(): ReplayChunk | undefined {
    if (!this.chunk.frames.length) return undefined;
    const c = this.chunk;
    this.chunk = { cards: [], frames: [] };
    return c;
  }

  /** Un pezzo è andato perso (salvataggio non riuscito): la prossima mossa si registra intera. */
  restart(): void {
    this.prev = undefined;
    this.ids.clear();
    this.known = new WeakMap();
    this.chunk = { start: true, cards: [], frames: [] };
  }

  private encode(v: unknown, path: object[]): Json | undefined {
    if (typeof v === 'number') return Number.isFinite(v) ? v : { $: 'n', v: String(v) };
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
    if (typeof v !== 'object') return undefined;
    // Un oggetto che contiene sé stesso: per guardare la partita non serve.
    if (path.includes(v)) return undefined;
    if ('oracleText' in v && 'typeLine' in v) return { $: 'c', v: this.cardId(v as Card) };
    path.push(v);
    let out: Json;
    if (Array.isArray(v)) out = v.map((x) => this.encode(x, path) ?? null);
    else if (v instanceof Map) out = { $: 'm', v: [...v].map(([k, x]) => [this.encode(k, path) ?? null, this.encode(x, path) ?? null]) };
    else if (v instanceof Set) out = { $: 's', v: [...v].map((x) => this.encode(x, path) ?? null) };
    else {
      out = {};
      for (const k in v) {
        const x = this.encode((v as Record<string, unknown>)[k], path);
        if (x !== undefined) out[k] = x;
      }
    }
    path.pop();
    return out;
  }

  private cardId(c: Card): number {
    let n = this.known.get(c);
    if (n === undefined) {
      // Il motore a volte crea copie della stessa carta: contano come una.
      const text = JSON.stringify(c);
      n = this.ids.get(text);
      if (n === undefined) {
        this.ids.set(text, (n = this.ids.size));
        this.chunk.cards.push(JSON.parse(text) as Card);
      }
      this.known.set(c, n);
    }
    return n;
  }
}

/** Tutti i momenti della partita, dal primo all'ultimo. Sono da guardare, non da giocare. */
export function readReplay(chunks: Iterable<ReplayChunk>): GameState[] {
  const out: GameState[] = [];
  let cards: Card[] = [];
  let now: unknown;
  const value = (v: Json): unknown => {
    if (Array.isArray(v)) return v.map(value);
    if (!isPlain(v)) return v;
    if (isTagged(v)) {
      if (v.$ === 'c') return cards[v.v as number];
      if (v.$ === 'n') return Number(v.v);
      return v.$ === 'm' ? new Map((v.v as Json[][]).map(([k, x]) => [value(k), value(x)])) : new Set((v.v as Json[]).map(value));
    }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, value(x)]));
  };
  const apply = (old: unknown, p: Patch): unknown => {
    if (p[0] === '=') return value(p[1]);
    if (p[0] === 'o') {
      const o = { ...(old as Record<string, unknown>) };
      for (const k of p[2] ?? []) delete o[k];
      for (const [k, x] of Object.entries(p[1])) o[k] = apply(o[k], x);
      return o;
    }
    const l = [...(old as unknown[])];
    for (const [at, del, add] of p[1]) l.splice(at, del, ...add.map(value));
    for (const [k, x] of Object.entries(p[2] ?? {})) l[Number(k)] = apply(l[Number(k)], x);
    return l;
  };
  for (const c of chunks) {
    if (c.start) {
      cards = [];
      // La partita ripresa riparte dal momento in cui era stata lasciata: non si mostra due volte.
      out.pop();
    }
    cards.push(...c.cards);
    for (const p of c.frames) out.push((now = apply(now, p)) as GameState);
  }
  return out;
}

/** Il motore calcola forza, tipi e colori sulla partita in corso: prima di disegnare un momento del replay va indicato quello. */
export function viewReplay(state: GameState): GameState {
  importMemory(state, {});
  return state;
}
