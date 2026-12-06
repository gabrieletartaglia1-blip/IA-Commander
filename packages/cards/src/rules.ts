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

/** Può essere un comandante: creatura leggendaria, Background, o testo che lo consente. */
export function canBeCommander(c: Card): boolean {
  const t = frontTypeLine(c);
  if (/\bLegendary\b/.test(t) && /\bCreature\b/.test(t)) return true;
  if (/\bLegendary\b/.test(t) && /\bBackground\b/.test(t)) return true;
  return /can be your commander/i.test(c.oracleText);
}

export type PartnerKind =
  | { kind: 'partner' }
  | { kind: 'partnerWith'; name: string }
  | { kind: 'friendsForever' }
  | { kind: 'chooseBackground' }
  | { kind: 'background' }
  | { kind: 'doctorsCompanion' }
  | { kind: 'timeLordDoctor' };

/** Le abilità che permettono di avere due comandanti. */
export function partnerKinds(c: Card): PartnerKind[] {
  const out: PartnerKind[] = [];
  const text = c.oracleText;
  const pw = /^Partner with ([^(\n]+?)\s*(?:\(|$)/m.exec(text);
  if (pw) out.push({ kind: 'partnerWith', name: pw[1].trim() });
  else if (/^Partner\b(?! with)(?!—)/m.test(text) || c.keywords.includes('Partner')) out.push({ kind: 'partner' });
  if (/^Friends forever\b/m.test(text)) out.push({ kind: 'friendsForever' });
  if (/^Choose a Background\b/m.test(text)) out.push({ kind: 'chooseBackground' });
  if (/\bBackground\b/.test(frontTypeLine(c))) out.push({ kind: 'background' });
  if (/^Doctor's companion\b/m.test(text)) out.push({ kind: 'doctorsCompanion' });
  const t = frontTypeLine(c);
  if (/\bTime Lord\b/.test(t) && /\bDoctor\b/.test(t)) out.push({ kind: 'timeLordDoctor' });
  return out;
}

/** Due carte possono essere comandanti insieme? */
export function arePartners(a: Card, b: Card): boolean {
  const ka = partnerKinds(a);
  const kb = partnerKinds(b);
  const has = (ks: PartnerKind[], k: PartnerKind['kind']) => ks.some((x) => x.kind === k);
  const withName = (ks: PartnerKind[]) => ks.find((x) => x.kind === 'partnerWith') as { name: string } | undefined;
  if (withName(ka)?.name === b.name && withName(kb)?.name === a.name) return true;
  if (has(ka, 'partner') && has(kb, 'partner')) return true;
  if (has(ka, 'friendsForever') && has(kb, 'friendsForever')) return true;
  if (has(ka, 'chooseBackground') && has(kb, 'background')) return true;
  if (has(kb, 'chooseBackground') && has(ka, 'background')) return true;
  if (has(ka, 'doctorsCompanion') && has(kb, 'timeLordDoctor')) return true;
  if (has(kb, 'doctorsCompanion') && has(ka, 'timeLordDoctor')) return true;
  return false;
}
