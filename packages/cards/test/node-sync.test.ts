import { describe, expect, it } from 'vitest';
import { syncCards } from '../src/node-sync.ts';
import { sc, SAMPLE } from './fixtures.ts';

describe('syncCards', () => {
  it('scarica in streaming da Scryfall ed esclude i set futuri', async () => {
    const bulk = '[\n' + [...SAMPLE, sc({ name: 'Future Thing', released_at: '2027-03-01' })].map((c) => JSON.stringify(c)).join(',\n') + '\n]';
    const calls: string[] = [];
    const fakeFetch = (async (url: string) => {
      calls.push(url);
      if (url === 'https://api.scryfall.com/bulk-data') {
        return new Response(JSON.stringify({
          object: 'list',
          data: [
            { type: 'oracle_cards', download_uri: 'https://data.example/oracle.json', updated_at: '2026-12-06T09:00:00Z', size: 1 },
            { type: 'default_cards', download_uri: 'https://data.example/default.json', updated_at: '2026-12-06T09:00:00Z', size: bulk.length },
          ],
        }));
      }
      return new Response(bulk);
    }) as typeof fetch;
    const progress: string[] = [];
    const db = await syncCards({ asOf: '2026-12-06', fetchImpl: fakeFetch, onProgress: (p) => progress.push(p.phase) });
    expect(calls).toEqual(['https://api.scryfall.com/bulk-data', 'https://data.example/default.json']);
    expect(db.sourceUpdatedAt).toBe('2026-12-06T09:00:00Z');
    expect(db.cards.some((c) => c.name === 'Future Thing')).toBe(false);
    expect(db.cards.some((c) => c.name === 'Sol Ring')).toBe(true);
    expect(progress.at(-1)).toBe('done');
  });
});

describe('fetchBulkMeta', () => {
  it('dà un errore chiaro se manca il file default_cards', async () => {
    const fakeFetch = (async () => new Response(JSON.stringify({ object: 'list', data: [] }))) as unknown as typeof fetch;
    await expect(syncCards({ fetchImpl: fakeFetch })).rejects.toThrow(/default_cards/);
  });
});
