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

/**
 * Può essere comandante da solo: creatura leggendaria, Veicolo o Astronave leggendari con forza
 * e costituzione (regola in vigore da Edge of Eternities, 2025), o testo che lo consente.
 */
export function canBeCommander(c: Card): boolean {
  const t = frontTypeLine(c);
  if (/\bLegendary\b/.test(t) && /\bCreature\b/.test(t)) return true;
  const pt = c.faces?.[0]?.power ?? c.power;
  if (/\bLegendary\b/.test(t) && /\b(Vehicle|Spacecraft)\b/.test(t) && pt !== undefined) return true;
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

/**
 * Regole di costruzione speciali date dai comandanti con "Rulebreaker".
 * Le leggiamo dal testo, così valgono anche per le carte future scritte allo stesso modo.
 */
export interface DeckBuildingRules {
  /** Testi Rulebreaker trovati, per mostrarli. */
  rulebreakers: string[];
  /** La carta può stare nel mazzo anche se è fuori dall'identità di colore. */
  allowsOffIdentity(card: Card): boolean;
  /** Tipi di carta che possono avere un colore in più (uno solo, a scelta, per tutto il mazzo). */
  extraColorTypes: string[];
  /** Nessun massimo di carte: il mazzo deve averne almeno 100. */
  noMaxSize: boolean;
}

function rulebreakerTexts(c: Card): string[] {
  const texts = [c.oracleText, ...(c.faces?.map((f) => f.oracleText) ?? [])];
  const out = new Set<string>();
  for (const t of texts) for (const line of t.split('\n')) if (/^Rulebreaker\b/i.test(line.trim())) out.add(line.trim());
  return [...out];
}

/** "creature cards with mana value 7 or greater", "artifact creature and Equipment cards", "Phyrexian cards"… */
function cardPredicate(desc: string): (c: Card) => boolean {
  let d = desc.replace(/\bcards?\b/gi, ' ');
  let minMv: number | undefined;
  const mv = /with mana value (\d+) or greater/i.exec(d);
  if (mv) {
    minMv = Number(mv[1]);
    d = d.replace(mv[0], ' ');
  }
  const phrases = d.split(/\s+and\s+|,\s*(?:or\s+)?|\s+or\s+/i).map((p) => p.trim().split(/\s+/).filter(Boolean)).filter((p) => p.length);
  return (c) => {
    if (minMv !== undefined && c.cmc < minMv) return false;
    if (!phrases.length) return true;
    const type = c.typeLine.toLowerCase();
    return phrases.some((words) =>
      words.every((w) => {
        const lw = w.toLowerCase();
        if (new RegExp(`\\b${lw}\\b`).test(type)) return true;
        // Una carta "Phyrexian" è anche una con mana phyrexiano nel costo.
        return lw === 'phyrexian' && /\/P\}/i.test(c.manaCost);
      }),
    );
  };
}

export function deckBuildingRules(commanders: Card[]): DeckBuildingRules {
  const allow: ((c: Card) => boolean)[] = [];
  const extraColorTypes: string[] = [];
  let noMaxSize = false;
  const texts = commanders.flatMap(rulebreakerTexts);
  for (const t of texts) {
    if (/no maximum deck size/i.test(t)) noMaxSize = true;
    if (/any basic land cards/i.test(t)) allow.push(isBasicLand);
    if (/can have any land cards/i.test(t)) allow.push((c) => /\bLand\b/.test(frontTypeLine(c)));
    const m = /can have (.+?) of any color identity/i.exec(t);
    if (m) allow.push(cardPredicate(m[1]));
    const x = /color identity of (.+?) cards in your deck can include one color/i.exec(t);
    if (x) extraColorTypes.push(...x[1].split(/\s+and\s+|,\s*|\s+or\s+/i).map((s) => s.trim()).filter(Boolean));
  }
  return {
    rulebreakers: texts,
    allowsOffIdentity: (c) => allow.some((f) => f(c)),
    extraColorTypes,
    noMaxSize,
  };
}

/** La carta è di uno dei tipi indicati (es. "instant", "sorcery")? */
export function hasAnyType(c: Card, types: string[]): boolean {
  const t = c.typeLine.toLowerCase();
  return types.some((x) => new RegExp(`\\b${x.toLowerCase()}\\b`).test(t));
}
