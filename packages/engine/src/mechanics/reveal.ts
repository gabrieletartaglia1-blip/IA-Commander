/**
 * Carte rivelate: il motore annota chi ha rivelato che cosa e perché, e l'interfaccia le mostra in una finestra.
 *
 * - Chi rivela carte con un effetto suo passa le carte a `log` (quarto argomento) o chiama `reveal`.
 * - Per tutti gli altri effetti c'è una rete: prima di risolvere un oggetto il cui testo dice "reveal" si fotografano
 *   grimori e mani, e alla fine si annotano le carte che il testo rivela e che nessuno ha ancora annotato.
 */
import type { CardObject, GameState, PlayerId, StackItem } from '../types.ts';

/** Le carte di un giocatore rivelate insieme. */
export interface Reveal {
  id: number;
  turn: number;
  player: PlayerId;
  /** La carta che le ha fatte rivelare. */
  source?: string;
  /** La risoluzione: le rivelazioni con lo stesso numero sono successe insieme. */
  act: number;
  cards: CardObject[];
}
/** La fotografia prima di risolvere un effetto che rivela. */
export interface RevealSnap {
  text: string;
  source: string;
  act: number;
  /** L'ultima rivelazione già annotata. */
  last: number;
  controller: PlayerId;
  targets: PlayerId[];
  subject?: PlayerId;
  library: number[][];
  hand: number[][];
  drawn: number[];
}
const KEEP = 40;
const NUM: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

/** Annota carte rivelate, divise per proprietario. */
export function reveal(state: GameState, cards: readonly (CardObject | undefined)[]): void {
  const l = (state.reveals ??= []);
  const snap = state.revealSnap;
  const act = snap?.act ?? state.nextId;
  for (const q of state.players) {
    const cs = cards.filter((o): o is CardObject => !!o && o.owner === q.id);
    if (!cs.length) continue;
    // La stessa risoluzione può annotare due volte le stesse carte ("rivela le prime cinque", poi "rivela X e la prende").
    const same = snap && l.find((r) => r.act === snap.act && r.player === q.id);
    if (same) {
      const add = cs.filter((o) => !same.cards.some((x) => x.id === o.id));
      if (add.length) { same.cards = [...same.cards, ...add]; same.id = state.nextId++; }
    } else l.push({ id: state.nextId++, turn: state.turn, player: q.id, act, ...(snap && { source: snap.source }), cards: [...cs] });
  }
  if (l.length > KEEP) l.splice(0, l.length - KEEP);
}

const REVEALS = /\breveal(?:s|ed)?\b/i;
const rest = (item: StackItem) => item.text.endsWith("il resto dell'effetto");

/** Prima di risolvere: se l'effetto rivela, si fotografano grimori e mani. */
export function beforeReveal(state: GameState, item: StackItem, targets = item.targets): void {
  if (rest(item) && state.revealSnap) return;
  afterReveal(state, true);
  const card = item.source.card;
  const own = item.kind === 'spell' ? card.oracleText || (card.faces ?? []).map((f) => f.oracleText).join('\n') : item.text;
  // Un permanente che si risolve non rivela niente: lo faranno i suoi inneschi.
  if (!REVEALS.test(own) || (item.kind === 'spell' && !/\b(?:Instant|Sorcery)\b/.test(card.typeLine))) return;
  state.revealSnap = {
    text: own, source: card.name, act: state.nextId++, last: state.reveals?.at(-1)?.id ?? 0, controller: item.controller,
    targets: (targets ?? []).flatMap((t) => (t.kind === 'player' ? [t.id] : [])),
    ...(item.subjectPlayer !== undefined && { subject: item.subjectPlayer }),
    library: state.players.map((q) => q.library.map((o) => o.id)), hand: state.players.map((q) => q.hand.map((o) => o.id)), drawn: [],
  };
}

/** L'effetto che si sta risolvendo rivela carte scelte dalla mano. */
export const revealsFromHand = (state: GameState): boolean => /\breveals? [^.•]*\b(?:from|in) (?:your|their|his or her) hands?\b/i.test(state.revealSnap?.text ?? '');

/** Quante carte ha tolto dalla cima un effetto che non ha mescolato: il resto del grimorio è rimasto in fila. */
function fromTop(old: number[], now: number[]): number {
  if (!now.length) return old.length;
  for (let k = 0; k <= old.length; k++) {
    const len = old.length - k;
    if (!len) return 0;
    if (old[k] === now[0] && old[old.length - 1] === now[len - 1]) return k;
  }
  return 0;
}

/** Alla fine della risoluzione (anche dopo le scelte): annota quello che il testo rivela e che non è ancora stato annotato. */
export function afterReveal(state: GameState, force = false): void {
  const s = state.revealSnap;
  if (!s) return;
  const top = state.stack[state.stack.length - 1];
  if (!force && top && (top.choice || rest(top))) return;
  const seen = new Set((state.reveals ?? []).filter((r) => r.act === s.act).flatMap((r) => r.cards.map((o) => o.id)));
  const all = new Map<number, CardObject>();
  for (const q of state.players) for (const z of [q.library, q.hand, q.graveyard, q.exile, q.commandZone]) for (const o of z) all.set(o.id, o);
  for (const x of state.battlefield) all.set(x.obj.id, x.obj);
  for (const i of state.stack) if (i.kind === 'spell') all.set(i.source.id, i.source);
  const add = (ids: number[]) => reveal(state, ids.filter((id) => !seen.has(id)).map((id) => all.get(id)));
  // Con più modi non si sa quale parte del testo è stata usata: si guardano solo le carte prese in mano.
  const modal = /•/.test(s.text);
  const topRev = !modal && /\breveals? (?:the top|(?:\w+ ){1,3}cards? from the top|cards from the top)/i.test(s.text);
  const oneRev = /\breveals? (?:it|them|that|those|this|the|an?|one|two|three|four|up to|any)\b/i.test(s.text);
  state.players.forEach((q, i) => {
    const old = s.library[i], now = q.library.map((o) => o.id);
    if (topRev && !seen.size) add(old.slice(0, fromTop(old, now)).filter((id) => !s.drawn.includes(id)));
    // "Reveal it, put it into your hand": le carte passate dal grimorio alla mano senza pescarle.
    if (oneRev) { const was = new Set(old); add(q.hand.filter((o) => was.has(o.id) && !s.drawn.includes(o.id)).map((o) => o.id)); }
    // "Search your library for …, reveal it, then shuffle and put that card on top".
    if (i === s.controller && /\bsearch your library\b.*\breveal\b.*\bon top\b/is.test(s.text) && now.length && old[0] !== now[0]) add([now[0]]);
  });
  // "Each opponent reveals their hand", "Reveal the top card of your library": carte che possono anche restare dov'erano.
  if (!seen.size && !modal) for (const m of s.text.matchAll(/([^.\n]*)\breveals? (?:(their|his or her|your) hands?|the top (?:(\w+) )?cards? of (their|his or her|your) librar(?:y|ies))\b([^.\n]*)/gi)) {
    if (/\b(?:may|if|unless|instead)\b/i.test(m[1] + m[5])) continue;
    const who = /each opponent/i.test(m[1]) ? state.players.filter((q) => q.id !== s.controller && !q.lost).map((q) => q.id)
      : /each player/i.test(m[1]) ? state.players.filter((q) => !q.lost).map((q) => q.id)
        : /your/i.test(m[2] ?? m[4]) ? [s.controller] : s.targets.length ? s.targets : s.subject !== undefined ? [s.subject] : [];
    const n = m[3] === undefined ? 1 : NUM[m[3].toLowerCase()] ?? 0;
    for (const p of who) add(m[2] ? s.hand[p] : s.library[p].slice(0, n));
    break;
  }
  delete state.revealSnap;
}
