import type { Card, CardIndex, Color } from '@iac/cards';
import { canBeCommander, COLORS, isBasicLand, frontTypeLine } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { isPlayable, scriptFor } from './abilities.ts';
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
  return { name, isHuman, commanders, cards, ...(deck.art && { art: deck.art }) };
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
 * Un mazzo casuale ma sensato: un comandante, 36-37 terre, ramp, rimozioni,
 * creature e pescate nei suoi colori, preferendo carte popolari e che il motore sa giocare.
 *
 * Le carte vengono analizzate (scriptFor) solo quando servono, scorrendole dalla più giocata:
 * analizzare tutto il pool richiede decine di secondi e rendeva lento l'avvio della partita.
 */
export function randomDeck(index: CardIndex, seed: number, name: string): PlayerSetup {
  const r = new Rng(seed);
  const rank = (c: Card) => c.edhrecRank ?? 1e6;
  const legal = index.db.cards.filter((c) => c.legality === 'legal');
  // Favorisce i comandanti più giocati, senza sceglierli sempre: uno a caso tra i 400 più giocati gestiti per intero.
  // Si sceglie prima la posizione e si analizzano solo i comandanti fino a quella.
  const possible = commanderOrder(index);
  const k = r.int(400);
  const ranked: Card[] = [];
  for (const c of possible) {
    if (ranked.length > k) break;
    if (/\bCreature\b/.test(frontTypeLine(c)) && scriptFor(c).fullySupported) ranked.push(c);
  }
  // Con meno di 400 comandanti (pool piccoli) la posizione si riparte dall'inizio.
  const commander = ranked.length ? ranked[k % ranked.length] : possible[k % Math.min(400, possible.length)];
  const identity = commander.colorIdentity;

  const inIdentity = (c: Card) => c.colorIdentity.every((x) => identity.includes(x));
  // Ordine per popolarità con un po' di caso; ogni carta ha il suo punteggio fisso per questo mazzo.
  const key = new Map<Card, number>();
  const base = legal.filter((c) => c.id !== commander.id && inIdentity(c) && !isBasicLand(c) && c.cmc <= 7);
  for (const c of base) key.set(c, rank(c) + r.int(3000));
  base.sort((a, b) => key.get(a)! - key.get(b)!);
  const usable = (c: Card) => isPlayable(c) && scriptFor(c).fullySupported;
  const isLandCard = (c: Card) => /\bLand\b/.test(frontTypeLine(c));
  const isCreatureCard = (c: Card) => /\bCreature\b/.test(frontTypeLine(c));
  const effectsOf = (c: Card) => [...scriptFor(c).spellEffects, ...scriptFor(c).etbEffects];
  const isRamp = (c: Card) => scriptFor(c).manaAbilities.length > 0 || effectsOf(c).some((e) => e.kind === 'searchBasics');
  const isRemoval = (c: Card) => effectsOf(c).some((e) => ['destroy', 'exile', 'damage', 'bounce', 'destroyAll'].includes(e.kind));
  const isDraw = (c: Card) => effectsOf(c).some((e) => e.kind === 'draw');

  const chosen: Card[] = [];
  const picked = new Set<Card>();
  // Per ramp, rimozioni, pescate e creature basta guardare le carte più giocate: se mancano, le completa il resto.
  const take = (want: (c: Card) => boolean, n: number, depth = base.length) => {
    for (const c of base.slice(0, depth)) {
      if (chosen.length >= 63 || n <= 0) break;
      if (picked.has(c) || isLandCard(c) || !usable(c) || !want(c)) continue;
      chosen.push(c);
      picked.add(c);
      n--;
    }
  };
  take(isRamp, 10, 5000);
  take(isRemoval, 9, 5000);
  take(isDraw, 6, 5000);
  take(isCreatureCard, 28, 5000);
  take(() => true, 63 - chosen.length);
  // Terre non base nei colori (fino a 8), poi le base divise per colore.
  const lands: Card[] = [];
  const maxLands = identity.length > 1 ? 8 : 3;
  for (const c of base) {
    if (lands.length >= maxLands) break;
    if (isLandCard(c) && usable(c)) lands.push(c);
  }
  const basicsNeeded = 99 - chosen.length - lands.length;
  const colors = identity.length ? identity : (['C'] as never as Color[]);
  const basics: Card[] = [];
  for (let i = 0; i < basicsNeeded; i++) {
    const col = colors[i % colors.length];
    const b = index.get(BASIC_FOR[col] ?? 'Wastes') ?? index.get('Wastes');
    if (b) basics.push(b);
  }
  return { name, isHuman: false, commanders: [commander], cards: [...chosen, ...lands, ...basics] };
}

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
