import type { Card } from './types.ts';

const BASIC_LANDS = new Set([
  'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Wastes',
  'Snow-Covered Plains', 'Snow-Covered Island', 'Snow-Covered Swamp', 'Snow-Covered Mountain', 'Snow-Covered Forest',
  'Snow-Covered Wastes',
]);

export function frontTypeLine(c: Card): string {
  return c.faces?.[0]?.typeLine ?? c.typeLine.split(' // ')[0];
}

export function isBasicLand(c: Card): boolean {
  return BASIC_LANDS.has(c.name) || /^Basic\b.*\bLand\b/.test(frontTypeLine(c));
}

/** Quante copie di questa carta può contenere un mazzo Commander. */
export function maxCopies(c: Card): number {
  if (isBasicLand(c)) return Infinity;
  const t = c.oracleText;
  if (/A deck can have any number of cards named/i.test(t)) return Infinity;
  const m = /A deck can have up to (\w+) cards named/i.exec(t);
  if (m) {
    const words: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
    return words[m[1].toLowerCase()] ?? (Number(m[1]) || 1);
  }
  return 1;
}

/** Un Background: può essere solo il secondo comandante, accanto a "Choose a Background". */
export function isBackground(c: Card): boolean {
  const t = frontTypeLine(c);
  return /\bLegendary\b/.test(t) && /\bBackground\b/.test(t);
}

/** Può essere comandante da solo: creatura leggendaria o testo che lo consente. */
export function canBeCommander(c: Card): boolean {
  const t = frontTypeLine(c);
  if (/\bLegendary\b/.test(t) && /\bCreature\b/.test(t)) return true;
  return /can be your commander/i.test(c.oracleText);
}

/** Può stare nella zona di comando: da solo o come secondo comandante (Background). */
export function canBeInCommandZone(c: Card): boolean {
  return canBeCommander(c) || isBackground(c);
}

export type PartnerKind =
  | { kind: 'partner' }
  | { kind: 'partnerWith'; name: string }
  | { kind: 'partnerGroup'; group: string }
  | { kind: 'chooseBackground' }
  | { kind: 'background' }
  | { kind: 'doctorsCompanion' }
  | { kind: 'timeLordDoctor' };

/**
 * Le abilità che permettono di avere due comandanti, lette dal testo oracle
 * (le parole chiave di Scryfall non bastano: "Partner" compare anche per
 * "Partner with" e "Partner—Survivors").
 */
export function partnerKinds(c: Card): PartnerKind[] {
  const out: PartnerKind[] = [];
  const text = c.oracleText;
  const pw = /^Partner with ([^(\n]+?)\s*(?:\(|$)/m.exec(text);
  if (pw) out.push({ kind: 'partnerWith', name: pw[1].trim() });
  const pg = /^Partner\s*[—-]\s*([^(\n]+?)\s*(?:\(|$)/m.exec(text);
  if (pg) out.push({ kind: 'partnerGroup', group: pg[1].trim().toLowerCase() });
  if (/^Partner\s*(?:\(|$)/m.test(text)) out.push({ kind: 'partner' });
  // Le prime stampe scrivevano solo "Friends forever": è lo stesso gruppo di "Partner—Friends forever".
  if (/^Friends forever\b/m.test(text)) out.push({ kind: 'partnerGroup', group: 'friends forever' });
  if (/^Choose a Background\b/m.test(text)) out.push({ kind: 'chooseBackground' });
  if (isBackground(c)) out.push({ kind: 'background' });
  if (/^Doctor's companion\b/m.test(text)) out.push({ kind: 'doctorsCompanion' });
  const t = frontTypeLine(c);
  if (/\bTime Lord\b/.test(t) && /\bDoctor\b/.test(t)) out.push({ kind: 'timeLordDoctor' });
  return out;
}

/** Due carte possono essere comandanti insieme? */
export function arePartners(a: Card, b: Card): boolean {
  if (a.id === b.id) return false;
  const ka = partnerKinds(a);
  const kb = partnerKinds(b);
  const has = (ks: PartnerKind[], k: PartnerKind['kind']) => ks.some((x) => x.kind === k);
  const withName = (ks: PartnerKind[]) => ks.find((x) => x.kind === 'partnerWith') as { name: string } | undefined;
  const groups = (ks: PartnerKind[]) => ks.flatMap((x) => (x.kind === 'partnerGroup' ? [x.group] : []));
  if (withName(ka)?.name === b.name && withName(kb)?.name === a.name) return true;
  if (has(ka, 'partner') && has(kb, 'partner')) return true;
  if (groups(ka).some((g) => groups(kb).includes(g))) return true;
  // Background solo con "Choose a Background", e la creatura dev'essere un comandante valido.
  if (has(ka, 'chooseBackground') && has(kb, 'background') && canBeCommander(a)) return true;
  if (has(kb, 'chooseBackground') && has(ka, 'background') && canBeCommander(b)) return true;
  if (has(ka, 'doctorsCompanion') && has(kb, 'timeLordDoctor')) return true;
  if (has(kb, 'doctorsCompanion') && has(ka, 'timeLordDoctor')) return true;
  return false;
}

/** Ha un'abilità che permette un secondo comandante? */
export function canHavePartner(c: Card): boolean {
  return partnerKinds(c).some((k) => k.kind !== 'background');
}
