import type { Card } from '@iac/cards';
import { frontTypeLine } from '@iac/cards';
import { allFacesUnsupported15, isPlayable } from './abilities.ts';

export interface CoveragePattern {
  text: string;
  count: number;
  example: string;
  /** Carte in cui è l'unica riga mancante: si sbloccano gestendo solo questa. */
  unlocks: number;
}

export interface CoverageReport {
  total: number;
  full: number;
  playable: number;
  /** Tra le carte più giocate (rango EDHREC ≤ 1000). */
  topTotal: number;
  topFull: number;
  byType: { type: string; total: number; full: number }[];
  patterns: CoveragePattern[];
  /** Le righe che da sole sbloccano più carte. */
  unlocking: CoveragePattern[];
  /** Le carte più giocate non ancora gestite. */
  topMissing: { name: string; rank: number; lines: string[] }[];
}

const TYPES = ['Creature', 'Land', 'Artifact', 'Enchantment', 'Instant', 'Sorcery', 'Planeswalker', 'Battle'];

/** Toglie numeri, simboli di mana e nomi per raggruppare righe simili. */
export function coveragePattern(line: string): string {
  return line
    .replace(/\{[^}]+\}/g, '{M}')
    .replace(/\b\d+\b/g, 'N')
    .replace(/\b(a|an|one|two|three|four|five|six)\b/g, 'N')
    .replace(/\s+/g, ' ')
    .slice(0, 90);
}

/** Le righe non gestite di una carta. */
const SEEN = new WeakMap<Card, string[]>();
export function cardUnsupported(c: Card): string[] {
  let u = SEEN.get(c);
  if (!u) SEEN.set(c, (u = allFacesUnsupported15(c)));
  return u;
}

export function coverageReport(cards: Card[], patternsMax = 60): CoverageReport {
  const byType = new Map<string, { total: number; full: number }>();
  const pats = new Map<string, CoveragePattern>();
  let full = 0;
  let playable = 0;
  let topTotal = 0;
  let topFull = 0;
  const topMissing: CoverageReport['topMissing'] = [];
  for (const c of cards) {
    const un = cardUnsupported(c);
    const ok = un.length === 0;
    if (ok) full++;
    if (isPlayable(c)) playable++;
    const rank = c.edhrecRank ?? 1e9;
    if (rank <= 1000) {
      topTotal++;
      if (ok) topFull++;
      else topMissing.push({ name: c.name, rank, lines: un });
    }
    const t = TYPES.find((x) => new RegExp(`\\b${x}\\b`).test(frontTypeLine(c))) ?? 'Altro';
    const bt = byType.get(t) ?? { total: 0, full: 0 };
    bt.total++;
    if (ok) bt.full++;
    byType.set(t, bt);
    const keys = [...new Set(un.map(coveragePattern))];
    for (const k of keys) {
      const p = pats.get(k) ?? { text: k, count: 0, example: c.name, unlocks: 0 };
      p.count++;
      if (keys.length === 1) p.unlocks++;
      pats.set(k, p);
    }
  }
  const all = [...pats.values()];
  return {
    total: cards.length,
    full,
    playable,
    topTotal,
    topFull,
    byType: [...byType].map(([type, v]) => ({ type, ...v })).sort((a, b) => b.total - a.total),
    patterns: [...all].sort((a, b) => b.count - a.count).slice(0, patternsMax),
    unlocking: [...all].filter((p) => p.unlocks > 0).sort((a, b) => b.unlocks - a.unlocks).slice(0, patternsMax),
    topMissing: topMissing.sort((a, b) => a.rank - b.rank),
  };
}

/** Il resoconto in testo (quello che si copia dall'app). */
export function coverageText(r: CoverageReport): string {
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—');
  return [
    `Copertura IA Commander: ${r.full}/${r.total} carte gestite per intero (${pct(r.full, r.total)}), tra le 1000 più giocate ${r.topFull}/${r.topTotal}.`,
    ...r.byType.map((t) => `${t.type}: ${t.full}/${t.total}`),
    '',
    'Righe non gestite più comuni:',
    ...r.patterns.map((p) => `${p.count}× ${p.text}  (es. ${p.example})`),
  ].join('\n');
}
