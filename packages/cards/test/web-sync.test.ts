import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { syncCards } from '../src/node-sync.ts';
import { syncCardsWeb } from '../src/web-sync.ts';
import { sc, SAMPLE } from './fixtures.ts';

const CARDS = [
  ...SAMPLE,
  sc({ name: 'Crea Bestie', all_parts: [{ id: 'beast-token', component: 'token' }, { id: 'altro', component: 'combo_piece' }] }),
  sc({ name: 'Future Thing', released_at: '2027-03-01' }),
  sc({ name: 'Æther Vial — “prova”', type_line: 'Artifact', image_uris: { normal: 'https://cards.scryfall.io/normal/front/a/b/ab.jpg' } }),
  sc({ id: 'beast-token', name: 'Beast', layout: 'token', power: '3', toughness: '3', colors: ['G'], image_uris: { normal: 'https://x.example/beast.jpg' } }),
];
const lines = CARDS.map((c) => JSON.stringify({ ...c, inutile: 'x'.repeat(500) })).join('\n') + '\n';

function scryfall(file: Uint8Array) {
  return (async (url: string) => {
    if (url.endsWith('/bulk-data')) return new Response(JSON.stringify({ data: [{ type: 'default_cards', updated_at: '2026-12-31', jsonl_download_uri: 'https://data.example/d.jsonl.gz', compressed_size: file.length }] }));
    // A pezzetti, per spezzare righe e caratteri di più byte.
    return new Response(new ReadableStream({
      start(c) {
        for (let i = 0; i < file.length; i += 777) c.enqueue(file.slice(i, i + 777));
        c.close();
      },
    }));
  }) as typeof fetch;
}

describe('syncCardsWeb (Android)', () => {
  for (const [name, file] of [['compresso', new Uint8Array(gzipSync(lines))], ['in chiaro', new TextEncoder().encode(lines)]] as const) {
    it(`dà lo stesso database della sincronizzazione del PC, file ${name}`, async () => {
      const opts = { asOf: '2026-12-31', fetchImpl: scryfall(file) };
      const [web, node] = [await syncCardsWeb(opts), await syncCards(opts)];
      const same = (d: object) => ({ ...JSON.parse(JSON.stringify(d)), generatedAt: '' });
      expect(same(web)).toEqual(same(node));
      expect(web.cards.length).toBeGreaterThan(30);
      expect(web.cards.find((c) => c.name === 'Crea Bestie')?.tokens).toEqual(['Beast|3/3|G']);
    });
  }
  it('un file vuoto è un errore, non un database senza carte', async () => {
    await expect(syncCardsWeb({ fetchImpl: scryfall(new TextEncoder().encode('\n')) })).rejects.toThrow('senza carte');
  });
});
