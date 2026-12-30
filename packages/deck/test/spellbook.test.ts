import { describe, expect, it } from 'vitest';
import type { RawCombo } from '../src/index.ts';
import { fetchDeckCombos, parseSpellbookCombos } from '../src/index.ts';

const combo = (id: string, uses: string[], produces = ['Infinite mana'], requires: string[] = []): RawCombo => ({
  id, uses: uses.map((name) => ({ card: { name }, quantity: 1 })), requires: requires.map((name) => ({ template: { name }, quantity: 1 })), produces: produces.map((name) => ({ feature: { name } })), notablePrerequisites: '',
});
const answers = (...pages: unknown[]) => {
  const calls: { url: string; body: unknown }[] = [];
  const impl = (async (url: string, init: RequestInit) => { calls.push({ url, body: JSON.parse(String(init.body)) }); return new Response(JSON.stringify(pages[Math.min(calls.length, pages.length) - 1])); }) as unknown as typeof fetch;
  return { calls, impl };
};
const EMPTY = { commanders: [], cards: [] };

describe('Commander Spellbook', () => {
  it('riconosce le combo di due pezzi e le mette per prime', () => {
    const out = parseSpellbookCombos([combo('1-2-3', ['A', 'B', 'C']), combo('1-9', ['A', 'B'], undefined, ['Una creatura con rapidità']), combo('4-5', ['D', 'E'])]);
    expect(out.map((c) => [c.id, c.twoCard])).toEqual([['4-5', true], ['1-2-3', false], ['1-9', false]]);
    expect(out[0]).toMatchObject({ cards: ['D', 'E'], produces: ['Infinite mana'], url: 'https://commanderspellbook.com/combo/4-5/' });
  });
  it('conta le copie, e lascia fuori le coppie che non chiudono un ciclo, un blocco o una vittoria', () => {
    const two = (produces: string[]) => parseSpellbookCombos([combo('9', ['A', 'B'], produces)])[0].twoCard;
    const double = combo('7', ['A', 'B']);
    double.uses[0].quantity = 2;
    expect(parseSpellbookCombos([double])[0].twoCard).toBe(false);
    expect(two(['Draw three cards'])).toBe(false);
    expect(two(['Exile your library', 'Win the game'])).toBe(true);
    expect(two(["Opponents can't cast spells", 'Lock'])).toBe(true);
    expect(two(['Target opponent loses the game'])).toBe(true);
    expect(two(['Each opponent skips their turn'])).toBe(true);
    expect(two(["You can't lose the game due to having 0 or less life"])).toBe(false);
  });
  it('manda comandanti e carte separati, e segue tutte le pagine', async () => {
    const next = 'https://backend.commanderspellbook.com/find-my-combos?limit=1000&offset=1000';
    const { calls, impl } = answers({ next, results: { included: [combo('1-2', ['A', 'B'])], almostIncluded: [combo('8-9', ['X', 'Y'])] } }, { next: null, results: { included: [combo('1-2', ['A', 'B']), combo('3-4', ['C', 'D'])] } });
    const out = await fetchDeckCombos({ commanders: ['K'], cards: [{ name: 'Forest', qty: 30 }, { name: 'Via', qty: 0 }] }, impl);
    expect(out.map((c) => c.id)).toEqual(['1-2', '3-4']);
    const body = { commanders: [{ card: 'K', quantity: 1 }], main: [{ card: 'Forest', quantity: 30 }] };
    expect(calls.map((c) => c.body)).toEqual([body, body]);
    expect(calls[1].url).toBe(next);
  });
  it('spiega gli errori, e non dà mai un elenco a metà', async () => {
    const status = (n: number) => (async () => new Response('', { status: n })) as unknown as typeof fetch;
    await expect(fetchDeckCombos(EMPTY, status(429))).rejects.toThrow('rallentare');
    await expect(fetchDeckCombos(EMPTY, status(500))).rejects.toThrow('HTTP 500');
    await expect(fetchDeckCombos(EMPTY, answers({ bracket: 3, reasons: [] }).impl)).rejects.toThrow('cambiato formato');
    await expect(fetchDeckCombos(EMPTY, answers({ next: 'https://altro.example/', results: { included: [] } }).impl)).rejects.toThrow('cambiato formato');
  });
});
