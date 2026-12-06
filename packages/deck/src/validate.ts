import type { Card, CardIndex, Color } from '@iac/cards';
import { arePartners, canBeCommander, COLORS, isBackground, maxCopies } from '@iac/cards';
import type { Deck } from './model.ts';

export type IssueCode =
  | 'no-commander'
  | 'too-many-commanders'
  | 'not-a-commander'
  | 'not-partners'
  | 'unknown-card'
  | 'banned'
  | 'too-many-copies'
  | 'off-identity'
  | 'wrong-size';

export interface Issue {
  code: IssueCode;
  card?: string;
  message: string;
}

export interface Validation {
  legal: boolean;
  issues: Issue[];
  identity: Color[];
  size: number;
}

/** Controlla un mazzo con le regole di costruzione Commander. */
export function validateDeck(deck: Deck, index: CardIndex): Validation {
  const issues: Issue[] = [];
  const cmdCards: Card[] = [];

  if (deck.commanders.length === 0) issues.push({ code: 'no-commander', message: 'Scegli un comandante.' });
  if (deck.commanders.length > 2) issues.push({ code: 'too-many-commanders', message: 'Al massimo due comandanti.' });

  for (const name of deck.commanders) {
    const c = index.get(name);
    if (!c) {
      issues.push({ code: 'unknown-card', card: name, message: `"${name}" non esiste o non è ancora uscita.` });
      continue;
    }
    cmdCards.push(c);
    if (isBackground(c)) {
      // Un Background va bene solo come secondo comandante: lo controlla la verifica della coppia.
      if (deck.commanders.length === 1) {
        issues.push({ code: 'not-a-commander', card: c.name, message: `${c.name} è un Background: può essere solo il secondo comandante, accanto a una creatura con "Choose a Background".` });
      }
    } else if (!canBeCommander(c)) {
      issues.push({ code: 'not-a-commander', card: c.name, message: `${c.name} non può essere un comandante.` });
    }
    if (c.legality === 'banned') issues.push({ code: 'banned', card: c.name, message: `${c.name} è bandita in Commander.` });
  }
  if (cmdCards.length === 2 && cmdCards.every(isBackground)) {
    issues.push({ code: 'not-partners', message: 'Due Background non possono essere comandanti insieme: serve una creatura con "Choose a Background".' });
  } else if (cmdCards.length === 2 && !arePartners(cmdCards[0], cmdCards[1])) {
    issues.push({
      code: 'not-partners',
      message: `${cmdCards[0].name} e ${cmdCards[1].name} non possono essere comandanti insieme.`,
    });
  }

  const identity = COLORS.filter((col) => cmdCards.some((c) => c.colorIdentity.includes(col)));
  const counts = new Map<string, { card: Card; qty: number }>();
  for (const c of cmdCards) counts.set(c.id, { card: c, qty: 1 });

  for (const e of deck.cards) {
    const c = index.get(e.name);
    if (!c) {
      issues.push({ code: 'unknown-card', card: e.name, message: `"${e.name}" non esiste o non è ancora uscita.` });
      continue;
    }
    const prev = counts.get(c.id);
    if (prev) prev.qty += e.qty;
    else counts.set(c.id, { card: c, qty: e.qty });
    if (c.legality === 'banned') issues.push({ code: 'banned', card: c.name, message: `${c.name} è bandita in Commander.` });
    if (cmdCards.length && !c.colorIdentity.every((col) => identity.includes(col))) {
      issues.push({ code: 'off-identity', card: c.name, message: `${c.name} è fuori dall'identità di colore del comandante.` });
    }
  }
  for (const { card, qty } of counts.values()) {
    const max = maxCopies(card);
    if (qty > max) issues.push({ code: 'too-many-copies', card: card.name, message: `${card.name}: ${qty} copie, ne è permessa ${max === 1 ? 'una' : max}.` });
  }

  const size = deck.commanders.length + deck.cards.reduce((s, e) => s + e.qty, 0);
  if (size !== 100) issues.push({ code: 'wrong-size', message: `Il mazzo ha ${size} carte, ne servono 100 (comandanti inclusi).` });

  return { legal: issues.length === 0, issues, identity, size };
}
