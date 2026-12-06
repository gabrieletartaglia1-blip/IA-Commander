import { describe, expect, it } from 'vitest';
import { syncCards } from '../src/node-sync.ts';
import { sc, SAMPLE } from './fixtures.ts';

describe('syncCards', () => {
  it('scarica in streaming da Scryfall ed esclude i set futuri', async () => {
    const bulk = '[\n' + [...SAMPLE, sc({ name: 'Future Thing', released_at: '2027-03-01' })].map((c) => JSON.stringify(c)).join(',\n') + '\n]';
    const calls: string[] = [];
    const fakeFetch = (async (url: string) => {
      calls.push(url);
      if (url.includes('bulk-data')) {
        return new Response(JSON.stringify({ download_uri: 'https://data.example/default.json', updated_at: '2026-12-06T09:00:00Z', size: bulk.length }));
      }
      return new Response(bulk);
    }) as typeof fetch;
    const progress: string[] = [];
    const db = await syncCards({ asOf: '2026-12-06', fetchImpl: fakeFetch, onProgress: (p) => progress.push(p.phase) });
    expect(calls).toHaveLength(2);
    expect(db.sourceUpdatedAt).toBe('2026-12-06T09:00:00Z');
    expect(db.cards.some((c) => c.name === 'Future Thing')).toBe(false);
    expect(db.cards.some((c) => c.name === 'Sol Ring')).toBe(true);
    expect(progress.at(-1)).toBe('done');
  });
});
