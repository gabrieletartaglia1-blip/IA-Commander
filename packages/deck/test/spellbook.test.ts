import { describe, expect, it } from 'vitest';
import type { RawBracketEstimate } from '../src/index.ts';
import { fetchDeckCombos, parseSpellbookCombos } from '../src/index.ts';

const combo = (id: string, uses: string[], extra: Partial<RawBracketEstimate['combos'][0]> = {}, requires: string[] = []): RawBracketEstimate['combos'][0] => ({
  combo: { id, uses: uses.map((name) => ({ card: { name }, quantity: 1 })), requires: requires.map((name) => ({ template: { name }, quantity: 1 })), produces: [{ feature: { name: 'Infinite mana' } }], notablePrerequisites: '' },
  relevant: true,
  ...extra,
});

describe('Commander Spellbook', () => {
  it('riconosce le combo di due pezzi e le mette per prime', () => {
    const out = parseSpellbookCombos({ combos: [combo('1-2-3', ['A', 'B', 'C']), combo('1-9', ['A', 'B'], {}, ['Una creatura con rapidità']), combo('4-5', ['D', 'E'])] });
    expect(out.map((c) => [c.id, c.twoCard])).toEqual([['4-5', true], ['1-2-3', false], ['1-9', false]]);
    expect(out[0]).toMatchObject({ cards: ['D', 'E'], produces: ['Infinite mana'], url: 'https://commanderspellbook.com/combo/4-5/' });
  });
  it('conta le copie, e lascia fuori le coppie che non chiudono un ciclo o un blocco', () => {
    const double = combo('7', ['A', 'B']);
    double.combo.uses[0].quantity = 2;
    expect(parseSpellbookCombos({ combos: [double] })[0].twoCard).toBe(false);
    const loop = combo('8', ['A', 'B'], { relevant: false });
    expect(parseSpellbookCombos({ combos: [loop] })[0].twoCard).toBe(true);
    const value = combo('9', ['A', 'B'], { relevant: false });
    value.combo.produces = [{ feature: { name: 'Draw three cards' } }];
    expect(parseSpellbookCombos({ combos: [value] })[0].twoCard).toBe(false);
    expect(parseSpellbookCombos({ combos: [{ ...value, lock: true }] })[0].twoCard).toBe(true);
  });
  it('manda comandanti e carte separati, e spiega gli errori', async () => {
    let sent: unknown;
    const ok = (async (_u: string, init: RequestInit) => { sent = JSON.parse(String(init.body)); return new Response(JSON.stringify({ combos: [] })); }) as unknown as typeof fetch;
    expect(await fetchDeckCombos({ commanders: ['K'], cards: [{ name: 'Forest', qty: 30 }, { name: 'Via', qty: 0 }] }, ok)).toEqual([]);
    expect(sent).toEqual({ commanders: [{ card: 'K', quantity: 1 }], main: [{ card: 'Forest', quantity: 30 }] });
    const status = (n: number) => (async () => new Response('', { status: n })) as unknown as typeof fetch;
    await expect(fetchDeckCombos({ commanders: [], cards: [] }, status(429))).rejects.toThrow('rallentare');
    await expect(fetchDeckCombos({ commanders: [], cards: [] }, status(500))).rejects.toThrow('HTTP 500');
  });
});
