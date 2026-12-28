/** Analisi di un mazzo: curva di mana, colori, tipi, ruoli delle carte e fascia ("bracket") stimata. */
import type { Card, Color } from '@iac/cards';
import { COLORS, frontTypeLine } from '@iac/cards';
import { scriptFor } from './abilities.ts';
import { fixColors } from './decks.ts';
import { FAST_MANA, GAME_CHANGERS, LAND_DENIAL } from './game-changers.ts';

export { FAST_MANA, GAME_CHANGERS, GAME_CHANGERS_DATE } from './game-changers.ts';

export type Role = 'ramp' | 'draw' | 'removal' | 'wipe';
export const TYPES_SHOWN = ['Land', 'Creature', 'Artifact', 'Enchantment', 'Instant', 'Sorcery', 'Planeswalker', 'Battle'] as const;

export interface DeckAnalysis {
  /** Quante carte (comandanti compresi) e quante terre. */
  size: number;
  lands: number;
  /** Magie per valore di mana: da 0 a 6, l'ultima casella è "7 o più". Le terre non contano. */
  curve: number[];
  /** Valore di mana medio delle magie. */
  average: number;
  /** Per ogni colore del mazzo: simboli nei costi, terre che lo danno, altre fonti che lo danno. */
  colors: { color: Color; pips: number; lands: number; others: number }[];
  /** Carte per tipo: una carta con due tipi (artefatto creatura) conta in tutti e due. */
  types: { type: string; n: number }[];
  /** Le carte di ogni ruolo; una carta può averne più di uno. */
  roles: Record<Role, { name: string; qty: number }[]>;
  bracket: BracketEstimate;
}

export interface BracketEstimate {
  /** 2-5: la Fascia 1 (mazzi a tema) non si può riconoscere dalle carte. */
  bracket: 2 | 3 | 4 | 5;
  name: string;
  reasons: string[];
  gameChangers: string[];
  fastMana: string[];
  extraTurns: string[];
  landDenial: string[];
  /** Carte che cercano nel grimorio qualcosa che non è una terra. Le regole di oggi non le limitano: non cambiano la fascia. */
  tutors: string[];
  /** Combo di due carte; undefined se non sono state controllate. */
  twoCardCombos?: string[][];
}

/** I nomi ufficiali delle fasce (dicembre 2026). */
export const BRACKET_NAMES = { 1: 'Exhibition', 2: 'Battlecruiser', 3: 'Clash', 4: 'High-Power', 5: 'Unlimited' } as const;

const isLandCard = (c: Card) => /\bLand\b/.test(frontTypeLine(c));
/** Il testo di tutte le facce, senza le spiegazioni fra parentesi. La faccia terra di una magia non le dà un ruolo. */
const textOf = (c: Card) => (c.faces?.length ? c.faces.filter((f) => !/\bLand\b/.test(f.typeLine)).map((f) => f.oracleText) : [c.oracleText]).join('\n').replace(/\([^)]*\)/g, '');

/** I ruoli di una carta, dal copione del motore e dal testo. */
export function rolesOf(c: Card): Role[] {
  if (isLandCard(c)) return [];
  const s = scriptFor(c);
  const t = textOf(c);
  const out: Role[] = [];
  const effects = [...s.spellEffects, ...s.etbEffects] as { kind: string; toBattlefield?: number }[];
  if (
    (s.manaAbilities.length > 0 && !c.faces?.some((f) => /\bLand\b/.test(f.typeLine))) || effects.some((e) => e.kind === 'searchBasics' && (e.toBattlefield ?? 0) > 0) ||
    /search your library for [^.]*\b(?:land|Forest|Plains|Island|Swamp|Mountain)\b[^.]*battlefield/i.test(t) ||
    /\byou\b[^.]*create[^.]*Treasure token|(?:^|[,.:—] ?)create[^.]*Treasure token/im.test(t) || /play (?:an|two|three) additional lands?/i.test(t) || /\badds? (?:\{|an additional|one mana|two mana|that much|X mana)/i.test(t) || /spells? you cast cost \{\d\} less/i.test(t)
  ) out.push('ramp');
  // "Whenever you draw a card" è una condizione, non una pescata.
  const draws = t.replace(/\b(?:whenever|when|if|each time)\b[^,.]*\bdraws?\b[^,.]*,/gi, '');
  if (
    /(?:^|[\s,])(?:you (?:may )?draw|draw) (?:a card|cards|that many|X|(?:an additional|one|two|three|four|five|six|seven|\w+teen|ten)\b)/im.test(draws) ||
    /\b(?:target|each) player [^.]*draws (?:two|three|four|seven|X|that many|cards)/i.test(draws) ||
    /exile the top [^.]*\.[^.]*you may (?:play|cast)/i.test(t)
  ) out.push('draw');
  const wipe =
    /\b(?:destroy|exile) (?:all|each) (?!cards?\b|other cards?\b)[^.]*(?:creature|permanent|artifact|enchantment|planeswalker)/i.test(t) ||
    /\b(?:all|each) (?:other )?(?:nonartifact |non-\w+ )?creatures?[^.]* gets? -/i.test(t) || /damage to each (?:other )?(?:creature|nonflying|attacking)/i.test(t) ||
    /return (?:all|each) (?:other )?(?:nonland permanent|creature|permanent)[^.]*owner/i.test(t) || /^Overload /m.test(t);
  if (wipe) out.push('wipe');
  if (
    /\b(?:destroy|exile) (?:up to \w+ )?(?:other |another )?target (?![^.]*\b(?:cards?|you control)\b)[^.]*(?:creature|permanent|artifact|enchantment|planeswalker)/i.test(t) ||
    /damage to (?:any (?:other )?target|(?:up to \w+ )?target (?:\w+ )?(?:creature|planeswalker))/i.test(t) || /counter target/i.test(t) || /owner of target [^.]*shuffles it/i.test(t) ||
    /return (?:up to \w+ )?target (?![^.]*\bcards?\b)[^.]*owner's hand/i.test(t) || /target creature gets -/i.test(t) || /fights? (?:up to one )?(?:another )?target/i.test(t) ||
    /(?:target|each) (?:player|opponent) sacrifices/i.test(t)
  ) out.push('removal');
  return out;
}

/** Quanti simboli di ciascun colore ha un costo; un simbolo ibrido vale mezzo per ogni colore. */
function pipsOf(cost: string): Partial<Record<Color, number>> {
  const out: Partial<Record<Color, number>> = {};
  for (const m of cost.matchAll(/\{([^}]+)\}/g)) {
    const cols = COLORS.filter((c) => m[1].split('/').includes(c));
    for (const c of cols) out[c] = (out[c] ?? 0) + 1 / cols.length;
  }
  return out;
}

export function analyzeDeck(commanders: Card[], cards: { card: Card; qty: number }[], twoCardCombos?: string[][]): DeckAnalysis {
  const all = [...commanders.map((card) => ({ card, qty: 1 })), ...cards.filter((x) => x.qty > 0)];
  const identity = COLORS.filter((c) => commanders.some((k) => k.colorIdentity.includes(c)));
  const used = identity.length ? identity : COLORS.filter((c) => all.some((x) => x.card.colorIdentity.includes(c)));
  const curve = [0, 0, 0, 0, 0, 0, 0, 0];
  const roles: DeckAnalysis['roles'] = { ramp: [], draw: [], removal: [], wipe: [] };
  const colors = used.map((color) => ({ color, pips: 0, lands: 0, others: 0 }));
  let spells = 0;
  let total = 0;
  let lands = 0;
  for (const { card, qty } of all) {
    const land = isLandCard(card);
    const makes = fixColors(card, used);
    if (land) lands += qty;
    else {
      curve[Math.min(7, Math.max(0, Math.floor(card.cmc)))] += qty;
      spells += qty;
      total += card.cmc * qty;
    }
    const pips = land ? {} : pipsOf(card.manaCost || card.faces?.[0]?.manaCost || '');
    for (const c of colors) {
      c.pips += (pips[c.color] ?? 0) * qty;
      if (makes.includes(c.color)) c[land ? 'lands' : 'others'] += qty;
    }
    for (const r of rolesOf(card)) roles[r].push({ name: card.name, qty });
  }
  return {
    size: all.reduce((n, x) => n + x.qty, 0), lands, curve, average: spells ? total / spells : 0, colors,
    types: TYPES_SHOWN.map((type) => ({ type, n: all.reduce((n, x) => n + (new RegExp(`\\b${type}\\b`).test(frontTypeLine(x.card)) ? x.qty : 0), 0) })).filter((x) => x.n > 0),
    roles, bracket: estimateBracket(all.map((x) => x.card), twoCardCombos),
  };
}

const frontName = (c: Card) => c.name.split(' // ')[0];
const deniesLands = (c: Card) => {
  const t = textOf(c);
  return LAND_DENIAL.has(c.name) || /\bdestroy all (?:nonbasic )?lands\b/i.test(t) || /\beach player sacrifices (?:all|four|five|six|X) lands\b/i.test(t) || /\blands don't untap during their controllers' untap steps?/i.test(t);
};

/** Cerca nel proprio grimorio una carta che non deve essere una terra (come il conteggio "tutor" di Archidekt). */
function isTutor(c: Card): boolean {
  if (/^Transmute\b/m.test(textOf(c))) return true;
  return [...textOf(c).matchAll(/search your (?:(?:graveyard|hand|library|and\/or|and),? )+for ([^.]*)/gi)].some(([, what]) => {
    // Solo l'oggetto della ricerca: quello che succede dopo ("put that card onto the battlefield") non conta.
    const target = what.split(/,? (?:reveal|put|exile|then)\b|, (?!or\b)/i)[0];
    // "a creature or land card" trova anche altro; "a basic land card or a Gate card" no.
    return target.split(/,? \b(?:and\/or|or|and)\b /i).some((x) => !/\b(?:lands?|Plains|Islands?|Swamps?|Mountains?|Forests?|Gates?|Deserts?|Caves?|Towns?|Spheres?|Planets?)\b/i.test(x));
  });
}

/**
 * La fascia più bassa di cui il mazzo rispetta le regole ufficiali sulle carte (annuncio del 14 dicembre 2026):
 * 1-2 nessun Game Changer; 3 fino a tre, senza mana veloce; 4 fino a sei, con al massimo tre di mana veloce, e anche
 * più turni extra; 5 nessun limite. La negazione di massa delle terre è ammessa solo nella 5.
 * Anche le combo di due carte sono ammesse solo dalla 4: arrivano da fuori (Commander Spellbook), qui si contano e basta.
 * Conta anche quanto è veloce il mazzo, e quello dalle carte non si vede: è una stima.
 */
export function estimateBracket(cards: Card[], twoCardCombos?: string[][]): BracketEstimate {
  const uniq = [...new Map(cards.map((c) => [c.name, c])).values()];
  const names = (f: (c: Card) => boolean) => uniq.filter(f).map((c) => c.name);
  const gameChangers = names((c) => GAME_CHANGERS.has(c.name) || GAME_CHANGERS.has(frontName(c)));
  const fastMana = names((c) => FAST_MANA.has(c.name));
  const extraTurns = names((c) => /\btakes? (?:an|two|X) extra turns?\b/i.test(textOf(c).replace(/that player takes an extra turn/gi, '')));
  const landDenial = names(deniesLands);
  const tutors = names(isTutor);
  const reasons: string[] = [];
  let bracket: BracketEstimate['bracket'] = 2;
  const atLeast = (b: BracketEstimate['bracket'], why: string) => {
    if (b > bracket) bracket = b;
    reasons.push(why);
  };
  const n = gameChangers.length;
  const list = (a: string[]) => a.join(', ');
  if (n > 6) atLeast(5, `${n} Game Changers (più di sei solo nella Fascia 5): ${list(gameChangers)}.`);
  else if (n > 3) atLeast(4, `${n} Game Changers (più di tre dalla Fascia 4): ${list(gameChangers)}.`);
  else if (n > 0) atLeast(3, `${n} Game ${n === 1 ? 'Changer' : 'Changers'} (fino a tre nella Fascia 3): ${list(gameChangers)}.`);
  if (fastMana.length > 3) atLeast(5, `${fastMana.length} Game Changers di mana veloce (più di tre solo nella Fascia 5): ${list(fastMana)}.`);
  else if (fastMana.length) atLeast(4, `Mana veloce tra i Game Changers (dalla Fascia 4): ${list(fastMana)}.`);
  if (landDenial.length) atLeast(5, `Negazione di massa delle terre (solo nella Fascia 5): ${list(landDenial)}.`);
  if (extraTurns.length > 1) atLeast(4, `${extraTurns.length} carte che danno turni extra (più di una dalla Fascia 4): ${list(extraTurns)}.`);
  else if (extraTurns.length === 1) reasons.push(`Una sola carta che dà turni extra (ammessa in tutte le fasce): ${extraTurns[0]}.`);
  if (twoCardCombos?.length) atLeast(4, `${twoCardCombos.length} combo di due carte (dalla Fascia 4): ${twoCardCombos.map((c) => c.join(' + ')).join('; ')}.`);
  if (bracket === 2) reasons.unshift(`Nessun Game Changer, nessuna negazione di massa delle terre,${twoCardCombos ? ' nessuna combo di due carte,' : ''} al massimo una carta che dà turni extra. Se il mazzo è nato per il tema più che per vincere può essere anche di Fascia 1.`);
  return { bracket, name: BRACKET_NAMES[bracket], reasons, gameChangers, fastMana, extraTurns, landDenial, tutors, twoCardCombos };
}
