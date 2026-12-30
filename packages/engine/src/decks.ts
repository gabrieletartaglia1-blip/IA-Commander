import type { Card, CardIndex, Color } from '@iac/cards';
import { arePartners, canBeCommander, COLORS, isBasicLand, frontTypeLine, partnerKinds } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { isPlayable, scriptFor } from './abilities.ts';
import { plainText, planFor, subtypesOf } from './deck-themes.ts';
import type { PlayerSetup } from './game.ts';
import { Rng } from './rng.ts';

const BASIC_FOR: Record<Color, string> = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };

/** Trasforma un mazzo salvato nelle carte per la partita. Le carte sconosciute vengono saltate. */
export function setupFromDeck(deck: Deck, index: CardIndex, name: string, isHuman: boolean): PlayerSetup {
  const commanders = deck.commanders.map((n) => index.get(n)).filter((c): c is Card => !!c);
  const cards: Card[] = [];
  for (const e of deck.cards) {
    const c = index.get(e.name);
    if (c) for (let i = 0; i < e.qty; i++) cards.push(c);
  }
  return { name, isHuman, commanders, cards, deck: { id: deck.id, name: deck.name }, ...(deck.art && { art: deck.art }) };
}

/** Quante carte del mazzo il motore sa giocare con tutte le abilità. */
export function deckSupport(setup: PlayerSetup): { playable: number; full: number; total: number; partial: string[] } {
  const all = [...setup.commanders, ...setup.cards];
  const partial = new Set<string>();
  let playable = 0;
  let full = 0;
  for (const c of all) {
    if (isPlayable(c)) playable++;
    if (scriptFor(c).fullySupported) full++;
    else partial.add(c.name);
  }
  return { playable, full, total: all.length, partial: [...partial].sort() };
}

/**
 * Un mazzo casuale ma sensato: un comandante, 36-37 terre, ramp, rimozioni, pescate e un cuore di carte
 * che servono al comandante (vedi deck-themes.ts), preferendo quelle popolari e che il motore sa giocare.
 *
 * Le carte vengono analizzate (scriptFor) solo quando servono, scorrendole dalla più giocata:
 * analizzare tutto il pool richiede decine di secondi e rendeva lento l'avvio della partita.
 * `colors`: il numero di colori che deve avere; se manca, lo decide il caso (COLOR_MIX).
 */
export function randomDeck(index: CardIndex, seed: number, name: string, colors?: number): PlayerSetup {
  const r = new Rng(seed);
  const rank = (c: Card) => c.edhrecRank ?? 1e6;
  const legal = index.db.cards.filter((c) => c.legality === 'legal');
  // Prima quanti colori ha il mazzo, poi uno a caso tra i comandanti più giocati con quei colori, gestito per intero.
  const possible = commanderOrder(index);
  const commanders = pickCommanders(possible, r, colors);
  const identity = COLORS.filter((x) => commanders.some((c) => c.colorIdentity.includes(x)));
  const many = identity.length >= 3;

  const inIdentity = (c: Card) => c.colorIdentity.every((x) => identity.includes(x));
  // Ordine per popolarità con un po' di caso; ogni carta ha il suo punteggio fisso per questo mazzo.
  const key = new Map<Card, number>();
  const base = legal.filter((c) => !commanders.some((x) => x.id === c.id) && inIdentity(c) && !isBasicLand(c) && c.cmc <= 7 && !(many && tooDemanding(c, identity.length)));
  for (const c of base) key.set(c, rank(c) + r.int(3000));
  base.sort((a, b) => key.get(a)! - key.get(b)!);
  const usable = (c: Card) => isPlayable(c) && scriptFor(c).fullySupported;
  const isLandCard = (c: Card) => /\bLand\b/.test(frontTypeLine(c));
  const isCreatureCard = (c: Card) => /\bCreature\b/.test(frontTypeLine(c));
  const effectsOf = (c: Card) => [...scriptFor(c).spellEffects, ...scriptFor(c).etbEffects];
  const isRamp = (c: Card) => (scriptFor(c).manaAbilities.length > 0 || effectsOf(c).some((e) => e.kind === 'searchBasics'));
  const isRemoval = (c: Card) => effectsOf(c).some((e) => ['destroy', 'exile', 'damage', 'bounce', 'destroyAll'].includes(e.kind));
  const isDraw = (c: Card) => effectsOf(c).some((e) => e.kind === 'draw');

  // Il mazzo gira attorno al comandante: a parità di ruolo passano avanti le carte che gli servono.
  const plans = commanders.map((x) => planFor(x, creatureTypes(index), (t) => base.filter((c) => subtypesOf(c).includes(t)).length));
  const wantCreatures = Math.round(plans.reduce((t, x) => t + x.creatures, 0) / plans.length);
  const syn = new Map(base.map((c) => [c, plans.reduce((t, x) => t + x.synergy(c), 0)]));
  const fit = (c: Card) => key.get(c)! - 2500 * Math.min(4, syn.get(c)!);
  const spells = base.filter((c) => !isLandCard(c)).sort((a, b) => fit(a) - fit(b));

  const chosen: Card[] = [];
  /** Posti per le carte che non sono terre: le terre sono sempre 36. */
  const room = 64 - commanders.length;
  const picked = new Set<Card>();
  /** Non troppe carte costose: con la mano piena di magie da sei mana non si gioca. */
  const heavy = { 5: 0, 6: 0 };
  const roomFor = (c: Card) => (c.cmc < 5 ? true : c.cmc < 6 ? heavy[5] < 7 : heavy[6] < 6);
  const take = (want: (c: Card) => boolean, n: number, list = spells) => {
    for (const c of list) {
      if (chosen.length >= room || n <= 0) break;
      if (picked.has(c) || !want(c) || !roomFor(c) || !usable(c)) continue;
      chosen.push(c);
      picked.add(c);
      if (c.cmc >= 6) heavy[6]++; else if (c.cmc >= 5) heavy[5]++;
      n--;
    }
    return n;
  };
  // Ramp, rimozioni e pescate: prima tra le carte che servono al comandante, ma guardandone poche (analizzarle costa);
  // quelle che mancano si prendono tra le più giocate.
  const popular = base.filter((c) => !isLandCard(c)).slice(0, 5000);
  const role = (want: (c: Card) => boolean, says: RegExp, n: number) => {
    const near = spells.filter((c) => syn.get(c)! >= 1 && says.test(plainText(c))).slice(0, 2 * n);
    take(want, take(want, n, near), popular);
  };
  const MANA = /\badds? |search your library for [^.]*land/;
  // Con tre o più colori il mana di ogni colore viene prima di tutto.
  if (many) take((c) => c.cmc <= 3 && isRamp(c) && fixes(c, identity) >= 2, 7, popular);
  role((c) => c.cmc <= 4 && isRamp(c), MANA, many ? 4 : 10);
  role(isRemoval, /(?:destroy|exile) (?:up to|target|all|each)|deals? [^.]*damage|return target/, 7);
  role(isDraw, /\bdraws? (?:a card|two|three|four|x|cards|that many)/, 6);
  // Il cuore del mazzo: le carte che servono al comandante, purché non siano troppo di nicchia.
  take((c) => syn.get(c)! >= 1 && rank(c) <= 16000, 24);
  take(isCreatureCard, Math.max(0, wantCreatures - chosen.filter(isCreatureCard).length));
  take(() => true, room - chosen.length);
  // Terre: prima quelle che danno più colori del mazzo, poi le base divise secondo i simboli di mana delle carte.
  const lands: Card[] = [];
  const n = identity.length;
  const cols = n ? identity : (['C'] as never as Color[]);
  const pips = cols.map((col) => 1 + [...commanders, ...chosen].reduce((t, c) => t + (c.manaCost.split(`{${col}}`).length - 1), 0));
  const maxLands = [3, 3, 10, 17, 22, 25][n];
  if (n >= 4) lands.push(...manyColorLands(base.filter((c) => isLandCard(c)), usable, identity, pips, maxLands));
  else {
    const maxPlain = n >= 3 ? 1 : 3;
    let plain = 0;
    for (const c of base) {
      if (lands.length >= maxLands) break;
      if (!isLandCard(c) || !usable(c)) continue;
      if (n >= 2 && fixes(c, identity) < 2) {
        if (plain >= maxPlain) continue;
        plain++;
      }
      lands.push(c);
    }
  }
  const basicsNeeded = 100 - commanders.length - chosen.length - lands.length;
  // Con quattro o cinque colori contano anche le fonti che le altre terre danno già, così nessun colore resta indietro.
  const count = cols.map((x) => (n >= 4 ? lands.reduce((t, c) => t + (fixColors(c, identity).includes(x) ? sourceWorth(c) : 0), 0) : 0));
  const need = n >= 4 ? sourcesNeeded(pips) : pips;
  const basics: Card[] = [];
  for (let i = 0; i < basicsNeeded; i++) {
    // Il colore più indietro rispetto a quanto serve.
    let k = 0;
    for (let q = 1; q < cols.length; q++) if ((count[q] + 1) / need[q] < (count[k] + 1) / need[k]) k = q;
    // Una base per colore c'è sempre: la cercano le magie che prendono terre dal mazzo.
    if (n >= 4 && i < n) k = i;
    count[k]++;
    const b = index.get(BASIC_FOR[cols[k]] ?? 'Wastes') ?? index.get('Wastes');
    if (b) basics.push(b);
  }
  return { name, isHuman: false, commanders, cards: [...chosen, ...lands, ...basics] };
}

/** Quanti mazzi su cento hanno quel numero di colori, e tra quanti comandanti (i più giocati) si sceglie. */
const COLOR_MIX: { colors: number[]; share: number; top: number }[] = [
  { colors: [0, 1], share: 12, top: 120 },
  { colors: [2], share: 30, top: 200 },
  { colors: [3], share: 28, top: 150 },
  { colors: [4], share: 14, top: 40 },
  { colors: [5], share: 16, top: 60 },
];

/** Con quattro colori i comandanti singoli sono pochi: metà delle volte se ne gioca una coppia con Partner, due colori ciascuno. */
function pickCommanders(possible: Card[], r: Rng, colors?: number): Card[] {
  let roll = r.int(100);
  const mix = COLOR_MIX.find((m) => (colors === undefined ? (roll -= m.share) < 0 : m.colors.includes(colors)))!;
  if (mix.colors.includes(4) && r.int(2)) {
    const two = possible.filter((c) => c.colorIdentity.length === 2 && partnerKinds(c).some((k) => k.kind === 'partner') && scriptFor(c).fullySupported);
    const pairs = two.flatMap((a, i) => two.slice(i + 1).filter((b) => arePartners(a, b) && !a.colorIdentity.some((x) => b.colorIdentity.includes(x))).map((b) => [a, b]));
    if (pairs.length) return pairs[r.int(pairs.length)];
  }
  return [pickCommander(possible, r, mix)];
}

function pickCommander(possible: Card[], r: Rng, mix: (typeof COLOR_MIX)[number]): Card {
  const good = (c: Card) => /\bCreature\b/.test(frontTypeLine(c));
  const at = r.int(mix.top);
  // Se con quei colori non c'è nessuno (pool piccoli), va bene qualunque comandante.
  for (const list of [possible.filter((c) => good(c) && mix.colors.includes(c.colorIdentity.length)).slice(0, mix.top), possible.filter(good)]) {
    for (let i = 0; i < list.length; i++) {
      const c = list[(at + i) % list.length];
      if (scriptFor(c).fullySupported) return c;
    }
  }
  return possible[at % possible.length];
}

/** Colori (tra quelli dati) che una terra o una fonte di mana può dare, anche cercando un'altra terra. */
export function fixColors(c: Card, identity: Color[]): Color[] {
  const s = scriptFor(c);
  const out = new Set<string>(s.manaAbilities.flatMap((a) => a.produces.flat()));
  for (const e of [...s.activated.flatMap((a) => a.effects), ...s.spellEffects, ...s.etbEffects] as { kind: string; id?: string; filter?: string; dest?: string }[]) {
    if (e.kind === 'searchBasics' || e.id === 'fabledPassage') return identity;
    if (e.kind !== 'search' || e.dest !== 'battlefield' || !e.filter) continue;
    if (/basic land|land card/i.test(e.filter)) return identity;
    for (const col of COLORS) if (e.filter.includes(BASIC_FOR[col])) out.add(col);
  }
  return identity.filter((x) => out.has(x));
}
const fixes = (c: Card, identity: Color[]) => fixColors(c, identity).length;

/** Quante fonti servono a ogni colore: una quindicina anche per chi compare poco, qualcuna in più per i colori più usati. */
const sourcesNeeded = (pips: number[]) => pips.map((p) => 12 + p / 4);

/** Terre che fanno male a chi le usa o aiutano gli avversari: coprono tanti colori, ma in una partita lunga costano care. */
function landToll(c: Card): number {
  const t = c.oracleText;
  if (/opponent creates|each opponent (?:may|draws)/i.test(t)) return 0.3;
  if (/Pay 1 life: Add|becomes tapped, it deals \d damage to you|if you control an artifact/i.test(t)) return 0.6;
  return /Add [^\n]*damage to you/i.test(t) ? 0.8 : 1;
}

/** Quanto vale una terra come fonte dei suoi colori: meno di 1 se costa mana, porta via altre terre o vale solo per certe magie. */
function sourceWorth(c: Card): number {
  const t = c.oracleText;
  if (/\{T\}[^:\n]*Sacrifice[^:\n]*:[^\n]*Search/i.test(t) && /\{\d\}[^:\n]*:[^\n]*Search/i.test(t)) return 0.3;
  if (/sacrifice (?:it unless|two)|\{[2-9]\}, \{T\}[^:\n]*: (?:Choose|Add)/i.test(t)) return 0.4;
  // Con {1} per un solo mana (Mycosynth Gardens) si cambia colore ma si perde un mana; altre danno colori solo a certe condizioni.
  if (/\{1\}, \{T\}[^:\n]*: Add (?:one mana|\{\w\}(?!\{))|among (?!lands)|chosen type/i.test(t)) return 0.3;
  if (/Spend this mana only/i.test(t)) return 0.4;
  return /\{1\}, \{T\}[^:\n]*: Add/.test(t) ? 0.8 : 1;
}

/**
 * Le terre non base di un mazzo da quattro o cinque colori: tra le più giocate, ogni volta quella che aiuta di più
 * i colori ancora scoperti, meglio se non entra TAPpata.
 */
function manyColorLands(all: Card[], usable: (c: Card) => boolean, identity: Color[], pips: number[], max: number): Card[] {
  const need = sourcesNeeded(pips);
  const pool: { c: Card; cols: Color[]; w: number; v: number }[] = [];
  // Se ne guardano poche più di quelle che servono: analizzarle costa.
  for (const c of all) {
    if (pool.length >= 70) break;
    if (!usable(c)) continue;
    const cols = fixColors(c, identity);
    if (cols.length < 2) continue;
    const s = scriptFor(c);
    const w = sourceWorth(c);
    pool.push({ c, cols, w, v: w * landToll(c) * (s.entersTapped ? 0.6 : s.manaAbilities.length ? 1 : 0.85) });
  }
  const have = identity.map(() => 0);
  const out: Card[] = [];
  while (out.length < max && pool.length) {
    const worth = pool.map((x) => x.v * identity.reduce((t, col, i) => t + (x.cols.includes(col) ? 1 / (1 + (3 * have[i]) / need[i]) : 0), 0));
    const [x] = pool.splice(worth.indexOf(Math.max(...worth)), 1);
    out.push(x.c);
    identity.forEach((col, i) => { if (x.cols.includes(col)) have[i] += x.w; });
  }
  return out;
}

/** Troppi simboli dello stesso colore per un mazzo che ne ha tanti: resterebbe in mano. */
function tooDemanding(c: Card, colors: number): boolean {
  const most = Math.max(...COLORS.map((x) => c.manaCost.split(`{${x}}`).length - 1));
  return most >= 3 || (colors >= 4 && most >= 2 && c.cmc <= 3);
}

/** Tutti i tipi di creatura del pool. */
export function creatureTypes(index: CardIndex): ReadonlySet<string> {
  let hit = TYPES.get(index);
  if (!hit) TYPES.set(index, (hit = new Set(index.db.cards.filter((c) => /\bCreature\b/.test(frontTypeLine(c))).flatMap(subtypesOf))));
  return hit;
}
const TYPES = new WeakMap<CardIndex, ReadonlySet<string>>();

/** Le carte che possono essere comandante, dalla più giocata. */
function commanderOrder(index: CardIndex): Card[] {
  let hit = COMMANDERS.get(index);
  if (!hit) {
    hit = index.db.cards.filter((c) => c.legality === 'legal' && canBeCommander(c)).sort((a, b) => (a.edhrecRank ?? 1e6) - (b.edhrecRank ?? 1e6));
    COMMANDERS.set(index, hit);
  }
  return hit;
}
const COMMANDERS = new WeakMap<CardIndex, Card[]>();

/**
 * Prepara in anticipo, a piccoli passi, le carte che i mazzi casuali guardano per prime
 * (comandanti e carte più giocate), così l'avvio della partita non deve aspettarle.
 * Ogni chiamata del passo lavora al massimo per `ms` millisecondi; restituisce true quando ha finito.
 */
export function prepareRandomDecks(index: CardIndex, count = 3000): (ms: number) => boolean {
  const todo = [
    ...commanderOrder(index).slice(0, 600),
    ...index.db.cards.filter((c) => c.legality === 'legal' && c.edhrecRank !== undefined && c.edhrecRank <= count),
  ];
  let i = 0;
  return (ms: number) => {
    const end = performance.now() + ms;
    while (i < todo.length && performance.now() < end) isPlayable(todo[i++]);
    return i >= todo.length;
  };
}

export { COLORS };
