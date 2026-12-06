import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { syncCards } from '../src/node-sync.ts';
import { sc, SAMPLE } from './fixtures.ts';

const CARDS = [...SAMPLE, sc({ name: 'Future Thing', released_at: '2027-03-01' })];
const jsonArray = '[\n' + CARDS.map((c) => JSON.stringify(c)).join(',\n') + '\n]';
const jsonLines = CARDS.map((c) => JSON.stringify(c)).join('\n') + '\n';

function fakeScryfall(entry: Record<string, unknown>, file: string | Uint8Array) {
  const calls: string[] = [];
  const fetchImpl = (async (url: string) => {
    calls.push(url);
    if (url === 'https://api.scryfall.com/bulk-data') {
      return new Response(JSON.stringify({
        object: 'list',
        data: [
          { object: 'bulk_data', type: 'oracle_cards', jsonl_download_uri: 'https://data.example/oracle.jsonl.gz' },
          { object: 'bulk_data', type: 'default_cards', updated_at: '2026-12-06T10:06:28.074+00:00', ...entry },
        ],
      }));
    }
    return new Response(file as BodyInit);
  }) as typeof fetch;
  return { calls, fetchImpl };
}

describe('syncCards', () => {
  it('legge il formato attuale di Scryfall: JSON Lines compresso (jsonl_download_uri)', async () => {
    const gz = gzipSync(jsonLines);
    const { calls, fetchImpl } = fakeScryfall(
      { jsonl_download_uri: 'https://data.example/default-cards.jsonl.gz', compressed_size: gz.length },
      gz,
    );
    const progress: string[] = [];
    const db = await syncCards({ asOf: '2026-12-06', fetchImpl, onProgress: (p) => progress.push(p.phase) });
    expect(calls).toEqual(['https://api.scryfall.com/bulk-data', 'https://data.example/default-cards.jsonl.gz']);
    expect(db.sourceUpdatedAt).toBe('2026-12-06T10:06:28.074+00:00');
    expect(db.cards).toHaveLength(SAMPLE.length);
    expect(db.cards.some((c) => c.name === 'Future Thing')).toBe(false);
    expect(db.nextRelease).toBe('2027-03-01');
    expect(progress.at(-1)).toBe('done');
  });

  it('legge anche il vecchio formato: array JSON (download_uri)', async () => {
    const { fetchImpl } = fakeScryfall({ download_uri: 'https://data.example/default.json', size: jsonArray.length }, jsonArray);
    const db = await syncCards({ asOf: '2026-12-06', fetchImpl });
    expect(db.cards.some((c) => c.name === 'Sol Ring')).toBe(true);
    expect(db.cards.some((c) => c.name === 'Future Thing')).toBe(false);
  });

  it('dà un errore chiaro se manca default_cards o il link', async () => {
    const empty = (async () => new Response(JSON.stringify({ object: 'list', data: [{ type: 'rulings' }] }))) as unknown as typeof fetch;
    await expect(syncCards({ fetchImpl: empty })).rejects.toThrow(/default_cards.*rulings/);
    const { fetchImpl } = fakeScryfall({}, '');
    await expect(syncCards({ fetchImpl })).rejects.toThrow(/campi: object, type, updated_at/);
  });
});
