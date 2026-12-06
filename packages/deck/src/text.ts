import type { CardIndex } from '@iac/cards';
import type { Deck, DeckEntry } from './model.ts';

/** Stampa indicata in una riga, es. "(CMM) 464". */
export interface PrintingRef {
  set: string;
  num?: string;
  /** Scryfall id della stampa, se noto (es. da Archidekt). */
  id?: string;
}

export interface ParsedList {
  commanders: string[];
  cards: DeckEntry[];
  /** Stampe indicate nella lista, per nome della carta. */
  printings: Record<string, PrintingRef>;
  /** Righe non riconosciute. */
  errors: string[];
}

const SECTION = /^(?:\/\/\s*)?(commanders?|comandanti?|deck|mazzo|main(?:board)?|sideboard|maybeboard|companion)\s*:?\s*$/i;
// "1 Sol Ring", "1x Sol Ring", "Sol Ring", con eventuale "(CMM) 123", "*F*" o "*CMDR*" in coda
const LINE = /^(?:(\d+)\s*x?\s+)?(.+?)(?:\s+\(([A-Za-z0-9]{2,6})\)(?:\s+([^\s*]+))?)?((?:\s+\*[A-Z]+\*)*)\s*$/;

/** Legge una lista testuale in uno dei formati più comuni. */
export function parseDeckList(text: string): ParsedList {
  const out: ParsedList = { commanders: [], cards: [], printings: {}, errors: [] };
  let section: 'commander' | 'main' | 'skip' = 'main';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const sec = SECTION.exec(line);
    if (sec) {
      const s = sec[1].toLowerCase();
      section = s.startsWith('command') || s.startsWith('comandant') ? 'commander' : s === 'sideboard' || s === 'maybeboard' ? 'skip' : 'main';
      continue;
    }
    if (line.startsWith('//') || line.startsWith('#')) continue;
    if (section === 'skip') continue;
    const m = LINE.exec(line);
    if (!m) {
      out.errors.push(line);
      continue;
    }
    const qty = m[1] ? Number(m[1]) : 1;
    const name = m[2].trim();
    if (m[3]) out.printings[name] = { set: m[3].toLowerCase(), ...(m[4] && { num: m[4] }) };
    if (section === 'commander' || /\*CMDR\*/.test(m[5])) {
      out.commanders.push(name);
    } else {
      const e = out.cards.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (e) e.qty += qty;
      else out.cards.push({ name, qty });
    }
  }
  return out;
}

/**
 * Scrive il mazzo come lista di testo. Con l'indice delle carte, le illustrazioni
 * scelte finiscono nella lista come "(SET) numero", il formato letto dagli altri siti.
 */
export function exportDeckList(d: Deck, index?: CardIndex): string {
  const suffix = (name: string): string => {
    const id = d.art?.[name];
    const card = id && index?.get(name);
    const p = card ? index!.printing(card, id) : undefined;
    return p ? ` (${p.set.toUpperCase()}) ${p.num}` : '';
  };
  const lines: string[] = [];
  if (d.commanders.length) {
    lines.push('Commander');
    for (const c of d.commanders) lines.push(`1 ${c}${suffix(c)}`);
    lines.push('');
  }
  lines.push('Deck');
  for (const e of [...d.cards].sort((a, b) => a.name.localeCompare(b.name))) lines.push(`${e.qty} ${e.name}${suffix(e.name)}`);
  return lines.join('\n') + '\n';
}

/** Costruisce un mazzo da una lista già letta, con i nomi corretti e le illustrazioni indicate. */
export function deckFromList(base: Deck, p: ParsedList, index: CardIndex): Deck {
  const resolve = (n: string) => index.get(n)?.name ?? n;
  const art: Record<string, string> = {};
  for (const [raw, ref] of Object.entries(p.printings)) {
    const card = index.get(raw);
    const pr = card && ((ref.id && index.printing(card, ref.id)) || index.findPrinting(card, ref.set, ref.num));
    if (card && pr) art[card.name] = pr.id;
  }
  const cards: DeckEntry[] = [];
  for (const e of p.cards) {
    const name = resolve(e.name);
    const ex = cards.find((c) => c.name === name);
    if (ex) ex.qty += e.qty;
    else cards.push({ name, qty: e.qty });
  }
  const commanders = p.commanders.map(resolve).slice(0, 2);
  return {
    ...base,
    commanders,
    cards: cards.filter((e) => !commanders.includes(e.name)),
    ...(Object.keys(art).length && { art }),
    updatedAt: new Date().toISOString(),
  };
}
