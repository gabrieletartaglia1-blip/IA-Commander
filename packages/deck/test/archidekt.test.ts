import { describe, expect, it } from 'vitest';
import { buildCardDb, CardIndex } from '@iac/cards';
import { SAMPLE } from '../../cards/test/fixtures.ts';
import type { RawArchidektDeck } from '../src/index.ts';
import { archidektDeckId, archidektUsername, deckFromList, fetchArchidektDecks, newDeck, parseArchidektDeck } from '../src/index.ts';

const solRing = SAMPLE.find((c) => c.name === 'Sol Ring')!;
const pid = 'eeee5555-0000-0000-0000-000000000005';
const idx = new CardIndex(buildCardDb([...SAMPLE, { ...solRing, id: pid, set: 'cmm', collector_number: '464', released_at: '2023-08-04' }], '2026-12-06'));

const card = (name: string, qty: number, categories: string[], extra: Partial<RawArchidektDeck['cards'][0]['card']> = {}) => ({
  quantity: qty, categories, deletedAt: null, card: { oracleCard: { name }, ...extra },
});

// Forma ridotta della risposta reale di https://archidekt.com/api/decks/{id}/
const RAW: RawArchidektDeck = {
  id: 7031486,
  name: 'Tatyova Lands',
  deckFormat: 3,
  categories: [
    { name: 'Commander', includedInDeck: true, isPremier: true },
    { name: 'Ramp', includedInDeck: true, isPremier: false },
    { name: 'Land', includedInDeck: true, isPremier: false },
    { name: 'Maybeboard', includedInDeck: false, isPremier: false },
    { name: 'Sideboard', includedInDeck: true, isPremier: false },
  ],
  cards: [
    card('Tatyova, Benthic Druid', 1, ['Commander']),
    card('Sol Ring', 1, ['Ramp'], { uid: pid, collectorNumber: '464', edition: { editioncode: 'cmm' } }),
    card('Doom Blade', 1, ['Ramp', 'Maybeboard']),
    card('Lightning Bolt', 1, ['Sideboard']),
    { ...card('Cultivate', 1, ['Ramp']), companion: true },
    card('Forest', 20, ['Land']),
    card('Island', 10, ['Land']),
    card('Rhystic Study', 1, ['Maybeboard']),
    { ...card('Counterspell', 1, ['Ramp']), deletedAt: '2026-01-01' },
  ],
};

describe('Archidekt', () => {
  it('converte un mazzo: comandante, quantità; esclude maybeboard, sideboard, compagno e carte tolte', () => {
    const a = parseArchidektDeck(RAW);
    expect(a.url).toBe('https://archidekt.com/decks/7031486');
    expect(a.list.commanders).toEqual(['Tatyova, Benthic Druid']);
    expect(a.list.cards).toEqual([{ name: 'Sol Ring', qty: 1 }, { name: 'Forest', qty: 20 }, { name: 'Island', qty: 10 }]);
  });

  it('tiene la stampa scelta su Archidekt', () => {
    const d = deckFromList(newDeck('x', 'x'), parseArchidektDeck(RAW).list, idx);
    expect(d.art).toEqual({ 'Sol Ring': pid });
  });

  it('riconosce nomi utente e link', () => {
    expect(archidektUsername('https://archidekt.com/u/Gabri%20T')).toBe('Gabri T');
    expect(archidektUsername(' @pippo ')).toBe('pippo');
    expect(archidektDeckId('https://archidekt.com/decks/123456/my_deck')).toBe(123456);
  });

  it('elenca i mazzi pubblici seguendo le pagine e segnala utenti inesistenti', async () => {
    const pages: Record<string, unknown> = {
      first: { count: 3, next: 'http://archidekt.com/api/decks/v3/?page=2', results: [
        { id: 1, name: 'A', size: 100, deckFormat: 3, updatedAt: '2026-01-01' },
        { id: 2, name: 'Segreto', size: 100, deckFormat: 3, private: true },
      ] },
      second: { count: 3, next: null, results: [{ id: 3, name: 'B', size: 60, deckFormat: 1 }] },
    };
    const urls: string[] = [];
    const fake = (async (u: string) => {
      urls.push(u);
      return new Response(JSON.stringify(u.includes('page=2') ? pages.second : pages.first));
    }) as unknown as typeof fetch;
    const l = await fetchArchidektDecks('https://archidekt.com/u/pippo', fake);
    expect(l.map((d) => d.id)).toEqual([1, 3]);
    expect(urls[0]).toContain('ownerUsername=pippo');
    expect(urls[1]).toMatch(/^https:/);

    const none = (async () => new Response(JSON.stringify({ count: -1, next: null, results: [], message: 'No username' }))) as unknown as typeof fetch;
    await expect(fetchArchidektDecks('nessuno', none)).rejects.toThrow('non esiste');
  });
});
