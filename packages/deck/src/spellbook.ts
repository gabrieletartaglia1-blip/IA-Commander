/**
 * Le combo di un mazzo, da Commander Spellbook (commanderspellbook.com), la stessa fonte che usa Archidekt.
 *
 * Una sola richiesta per lista, alla loro API pubblica `estimate-bracket`: riceve i nomi delle carte e risponde
 * con le combo complete già presenti nel mazzo. Dal browser non si può chiamare (CORS): funziona nell'app desktop.
 * I loro limiti: al massimo 80 richieste al minuto, un User-Agent riconoscibile e un link al sito.
 */
const URL_ESTIMATE = 'https://backend.commanderspellbook.com/estimate-bracket';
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

interface RawCombo {
  combo: {
    id: string;
    uses: { card: { name: string }; quantity?: number }[];
    requires?: { template: { name: string }; quantity?: number }[];
    produces?: { feature: { name: string } }[];
    notablePrerequisites?: string | null;
  };
  relevant?: boolean;
  borderlineRelevant?: boolean;
  lock?: boolean;
  skipTurns?: boolean;
  controlAllOpponents?: boolean;
}

export interface RawBracketEstimate {
  combos: RawCombo[];
}

const pieces = (xs: { quantity?: number }[] = []) => xs.reduce((n, x) => n + (x.quantity ?? 1), 0);

/** Un ciclo, un blocco o una vittoria, secondo i loro giudizi o quello che produce. Un ciclo conta anche se da solo non vince. */
const closes = (c: RawCombo) =>
  !!(c.relevant || c.borderlineRelevant || c.lock || c.skipTurns || c.controlAllOpponents) || (c.combo.produces ?? []).some((p) => /\binfinite\b/i.test(p.feature.name));

/** Le combo del mazzo: prima quelle di due carte, poi le altre dalla più corta. */
export function parseSpellbookCombos(raw: RawBracketEstimate): DeckCombo[] {
  if (!Array.isArray(raw?.combos)) throw new Error('Risposta inattesa da Commander Spellbook.');
  const size = (c: DeckCombo) => c.cards.length + c.templates.length;
  return raw.combos
    .map(({ combo, ...is }) => ({
      id: combo.id,
      url: `https://commanderspellbook.com/combo/${encodeURIComponent(combo.id)}/`,
      cards: combo.uses.map((u) => u.card.name),
      templates: (combo.requires ?? []).map((r) => r.template.name),
      produces: (combo.produces ?? []).map((p) => p.feature.name),
      prerequisites: combo.notablePrerequisites?.trim() ?? '',
      twoCard: pieces(combo.uses) + pieces(combo.requires) <= 2 && closes({ combo, ...is }),
    }))
    .sort((a, b) => Number(b.twoCard) - Number(a.twoCard) || size(a) - size(b));
}

/** Chiede a Commander Spellbook le combo complete del mazzo. */
export async function fetchDeckCombos(deck: ComboDeckList, fetchImpl: typeof fetch = fetch): Promise<DeckCombo[]> {
  const body = {
    commanders: deck.commanders.map((card) => ({ card, quantity: 1 })),
    main: deck.cards.filter((c) => c.qty > 0).map((c) => ({ card: c.name, quantity: c.qty })),
  };
  const res = await fetchImpl(URL_ESTIMATE, { method: 'POST', headers: HEADERS, body: JSON.stringify(body) });
  if (res.status === 429) throw new Error('Commander Spellbook chiede di rallentare: riprova tra un minuto.');
  if (!res.ok) throw new Error(`Commander Spellbook non risponde (HTTP ${res.status}).`);
  return parseSpellbookCombos((await res.json()) as RawBracketEstimate);
}
