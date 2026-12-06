import type { Card, CardIndex, Color, DeckBuildingRules } from '@iac/cards';
import { arePartners, canBeCommander, COLORS, deckBuildingRules, hasAnyType, isBackground, maxCopies } from '@iac/cards';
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
  /** Regole speciali dei comandanti (Rulebreaker). */
  rules: DeckBuildingRules;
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
  const rules = deckBuildingRules(cmdCards);
  /** Carte che usano il colore in più concesso da un Rulebreaker (es. Tolabow), per colore. */
  const extra = new Map<Color, Card[]>();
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
    const outside = c.colorIdentity.filter((col) => !identity.includes(col));
    if (cmdCards.length && outside.length && !rules.allowsOffIdentity(c)) {
      if (outside.length === 1 && hasAnyType(c, rules.extraColorTypes)) {
        extra.set(outside[0], [...(extra.get(outside[0]) ?? []), c]);
      } else {
        issues.push({ code: 'off-identity', card: c.name, message: `${c.name} è fuori dall'identità di colore del comandante.` });
      }
    }
  }
  // Il colore in più è uno solo: se ne servono di più, le carte dei colori meno usati sono fuori identità.
  if (extra.size > 1) {
    const [keep] = [...extra].sort((a, b) => b[1].length - a[1].length)[0];
    for (const [col, cards] of extra) {
      if (col === keep) continue;
      for (const c of cards) issues.push({ code: 'off-identity', card: c.name, message: `${c.name} è fuori dall'identità di colore: il comandante concede un solo colore in più.` });
    }
  }
  for (const { card, qty } of counts.values()) {
    const max = maxCopies(card);
    if (qty > max) issues.push({ code: 'too-many-copies', card: card.name, message: `${card.name}: ${qty} copie, ne è permessa ${max === 1 ? 'una' : max}.` });
  }

  const size = deck.commanders.length + deck.cards.reduce((s, e) => s + e.qty, 0);
  if (rules.noMaxSize ? size < 100 : size !== 100) {
    issues.push({ code: 'wrong-size', message: rules.noMaxSize ? `Il mazzo ha ${size} carte, ne servono almeno 100 (comandanti inclusi).` : `Il mazzo ha ${size} carte, ne servono 100 (comandanti inclusi).` });
  }

  return { legal: issues.length === 0, issues, identity, size, rules };
}
