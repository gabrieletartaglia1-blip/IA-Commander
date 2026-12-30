/**
 * Le combo di un mazzo, da Commander Spellbook (commanderspellbook.com), la stessa fonte che usa Archidekt.
 *
 * Si usa la loro API pubblica `find-my-combos`: riceve i nomi delle carte e risponde a pagine con le combo complete
 * (`included`) e con quelle quasi complete, che qui non servono. `estimate-bracket` da fine 2026 dà solo gli id. Dal browser non si può chiamare (CORS): funziona nell'app desktop.
 * I loro limiti: al massimo 80 richieste al minuto, un User-Agent riconoscibile e un link al sito.
 */
const API = 'https://backend.commanderspellbook.com/';
const URL_COMBOS = `${API}find-my-combos?limit=1000`;
/** Un mazzo normale sta in una o due pagine. */
const MAX_PAGES = 20;
const HEADERS = {
  'User-Agent': 'IACommander (deck builder; github.com/gabrieletartaglia1-blip/IA-Commander)',
  Accept: 'application/json',
  'Content-Type': 'application/json',
};

export interface DeckCombo {
  id: string;
  /** La pagina della combo su Commander Spellbook. */
  url: string;
  /** Le carte del mazzo che la formano. */
  cards: string[];
  /** Pezzi generici che servono in più, come "A creature with haste". */
  templates: string[];
  /** Che cosa produce, in inglese come sul sito: "Infinite mana"… */
  produces: string[];
  /** Condizioni particolari, se ce ne sono. */
  prerequisites: string;
  /** Due pezzi in tutto (comandante compreso) che fanno un ciclo, un blocco o una vittoria: il criterio delle fasce. */
  twoCard: boolean;
}

export interface ComboDeckList {
  commanders: string[];
  cards: { name: string; qty: number }[];
}

export interface RawCombo {
  id: string;
  uses: { card: { name: string }; quantity?: number }[];
  requires?: { template: { name: string }; quantity?: number }[];
  produces?: { feature: { name: string } }[];
  notablePrerequisites?: string | null;
}

/** Una pagina di `find-my-combos`. */
export interface RawComboPage {
  next?: string | null;
  results: { included: RawCombo[] };
}

const UNEXPECTED = 'Risposta inattesa da Commander Spellbook: forse il sito ha cambiato formato.';

const pieces = (xs: { quantity?: number }[] = []) => xs.reduce((n, x) => n + (x.quantity ?? 1), 0);

/** Un ciclo, un blocco o una vittoria, secondo quello che produce. Un ciclo conta anche se da solo non vince. */
const CLOSES = /\binfinite\b|^locks?\b|^win the game\b|^(?:each|target|up to) .*\bloses? the game\b|\bskips?\b.*\bturns?\b|^you control one opponent\b/i;
const closes = (c: RawCombo) => (c.produces ?? []).some((p) => CLOSES.test(p.feature.name));

/** Le combo del mazzo: prima quelle di due carte, poi le altre dalla più corta. */
export function parseSpellbookCombos(raw: RawCombo[]): DeckCombo[] {
  const size = (c: DeckCombo) => c.cards.length + c.templates.length;
  return raw
    .map((c) => ({
      id: c.id,
      url: `https://commanderspellbook.com/combo/${encodeURIComponent(c.id)}/`,
      cards: c.uses.map((u) => u.card.name),
      templates: (c.requires ?? []).map((r) => r.template.name),
      produces: (c.produces ?? []).map((p) => p.feature.name),
      prerequisites: c.notablePrerequisites?.trim() ?? '',
      twoCard: pieces(c.uses) + pieces(c.requires) <= 2 && closes(c),
    }))
    .sort((a, b) => Number(b.twoCard) - Number(a.twoCard) || size(a) - size(b));
}

/** Chiede a Commander Spellbook le combo complete del mazzo. */
export async function fetchDeckCombos(deck: ComboDeckList, fetchImpl: typeof fetch = fetch): Promise<DeckCombo[]> {
  const body = {
    commanders: deck.commanders.map((card) => ({ card, quantity: 1 })),
    main: deck.cards.filter((c) => c.qty > 0).map((c) => ({ card: c.name, quantity: c.qty })),
  };
  const found = new Map<string, RawCombo>();
  let url: string | null | undefined = URL_COMBOS;
  for (let page = 0; url; page++) {
    // Meglio dire che non si è potuto controllare che mostrare un elenco a metà.
    if (page === MAX_PAGES || !url.startsWith(API)) throw new Error(UNEXPECTED);
    const res: Response = await fetchImpl(url, { method: 'POST', headers: HEADERS, body: JSON.stringify(body) });
    if (res.status === 429) throw new Error('Commander Spellbook chiede di rallentare: riprova tra un minuto.');
    if (!res.ok) throw new Error(`Commander Spellbook non risponde (HTTP ${res.status}).`);
    const raw = (await res.json()) as RawComboPage;
    if (!Array.isArray(raw?.results?.included)) throw new Error(UNEXPECTED);
    for (const c of raw.results.included) found.set(c.id, c);
    url = raw.next;
  }
  return parseSpellbookCombos([...found.values()]);
}
