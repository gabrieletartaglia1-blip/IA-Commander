import type { Deck, DeckEntry } from './model.ts';

export interface ParsedList {
  commanders: string[];
  cards: DeckEntry[];
  /** Righe non riconosciute. */
  errors: string[];
}

const SECTION = /^(?:\/\/\s*)?(commanders?|comandanti?|deck|mazzo|main(?:board)?|sideboard|maybeboard|companion)\s*:?\s*$/i;
// "1 Sol Ring", "1x Sol Ring", "Sol Ring", con eventuale "(CMM) 123" o "*CMDR*" in coda
const LINE = /^(?:(\d+)\s*x?\s+)?(.+?)(?:\s+\([A-Za-z0-9]{2,6}\)(?:\s+[\w-]+)?)?(?:\s+\*[A-Z]+\*)?\s*$/;

/** Legge una lista testuale in uno dei formati più comuni. */
export function parseDeckList(text: string): ParsedList {
  const out: ParsedList = { commanders: [], cards: [], errors: [] };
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
    if (section === 'commander' || /\*CMDR\*/.test(line)) {
      out.commanders.push(name);
    } else {
      const e = out.cards.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (e) e.qty += qty;
      else out.cards.push({ name, qty });
    }
  }
  return out;
}

export function exportDeckList(d: Deck): string {
  const lines: string[] = [];
  if (d.commanders.length) {
    lines.push('Commander');
    for (const c of d.commanders) lines.push(`1 ${c}`);
    lines.push('');
  }
  lines.push('Deck');
  for (const e of [...d.cards].sort((a, b) => a.name.localeCompare(b.name))) lines.push(`${e.qty} ${e.name}`);
  return lines.join('\n') + '\n';
}
