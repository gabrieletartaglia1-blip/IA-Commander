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
 */
export function randomDeck(index: CardIndex, seed: number, name: string): PlayerSetup {
  const r = new Rng(seed);
  const legal = index.db.cards.filter((c) => c.legality === 'legal');
  const commanders = legal.filter((c) => canBeCommander(c) && /\bCreature\b/.test(frontTypeLine(c)) && scriptFor(c).fullySupported);
  const pool = commanders.length ? commanders : legal.filter((c) => canBeCommander(c));
  // Favorisce i comandanti più giocati, senza sceglierli sempre.
  const ranked = [...pool].sort((a, b) => (a.edhrecRank ?? 1e6) - (b.edhrecRank ?? 1e6)).slice(0, 400);
  const commander = r.pick(ranked.length ? ranked : pool);
  const identity = commander.colorIdentity;

  const inIdentity = (c: Card) => c.colorIdentity.every((x) => identity.includes(x));
  const candidates = legal.filter(
    (c) => c.id !== commander.id && inIdentity(c) && !isBasicLand(c) && isPlayable(c) && scriptFor(c).fullySupported && c.cmc <= 7,
  );
  const sortByRank = (cs: Card[]) => [...cs].sort((a, b) => (a.edhrecRank ?? 1e6) + r.int(3000) - ((b.edhrecRank ?? 1e6) + r.int(3000)));
  const isLandCard = (c: Card) => /\bLand\b/.test(frontTypeLine(c));
  const isCreatureCard = (c: Card) => /\bCreature\b/.test(frontTypeLine(c));
  const isRamp = (c: Card) => !isLandCard(c) && (scriptFor(c).manaAbilities.length > 0 || [...scriptFor(c).spellEffects, ...scriptFor(c).etbEffects].some((e) => e.kind === 'searchBasics'));
  const isRemoval = (c: Card) => [...scriptFor(c).spellEffects, ...scriptFor(c).etbEffects].some((e) => ['destroy', 'exile', 'damage', 'bounce', 'destroyAll'].includes(e.kind));
  const isDraw = (c: Card) => [...scriptFor(c).spellEffects, ...scriptFor(c).etbEffects].some((e) => e.kind === 'draw');

  const chosen: Card[] = [];
  const take = (cs: Card[], n: number) => {
    for (const c of sortByRank(cs)) {
      if (chosen.length >= 63 || n <= 0) break;
      if (chosen.includes(c)) continue;
      chosen.push(c);
      n--;
    }
  };
  const nonland = candidates.filter((c) => !isLandCard(c));
  take(nonland.filter(isRamp), 10);
  take(nonland.filter(isRemoval), 9);
  take(nonland.filter(isDraw), 6);
  take(nonland.filter(isCreatureCard), 28);
  take(nonland, 63 - chosen.length);
  // Terre non base nei colori (fino a 8), poi le base divise per colore.
  const lands: Card[] = sortByRank(candidates.filter(isLandCard)).slice(0, identity.length > 1 ? 8 : 3);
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

export { COLORS };
