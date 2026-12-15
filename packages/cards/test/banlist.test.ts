import { describe, expect, it } from 'vitest';
import { applyBanList, BAN_LIST_URL, buildCardDb, fetchCommanderBanList, needsBanListCheck } from '../src/index.ts';
import { sc } from './fixtures.ts';

const db = buildCardDb([
  sc({ name: 'Sol Ring' }),
  sc({ name: 'Old Ban', legalities: { commander: 'banned' } }),
  sc({ name: 'New Ban' }),
  sc({ name: 'Front // Back' }),
], '2026-12-06');

const many = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => ({ name: `${prefix} ${i}`, legalities: { commander: 'banned' } }));

function fakeFetch(pages: Record<string, unknown>, calls: string[] = []): typeof fetch {
  return (async (url: string) => {
    calls.push(url);
    const body = pages[url];
    return { ok: body !== undefined, status: body ? 200 : 404, json: async () => body } as Response;
  }) as unknown as typeof fetch;
}

describe('ban list di Commander', () => {
  it('banna e sbanna le carte del database e segna il controllo', () => {
    const { db: out, changes } = applyBanList(db, ['New Ban', 'Front // Back', 'Not In Db'], '2026-12-15T10:00:00Z');
    expect(changes).toEqual({ banned: ['Front // Back', 'New Ban'], unbanned: ['Old Ban'] });
    const leg = Object.fromEntries(out.cards.map((c) => [c.name, c.legality]));
    expect(leg).toEqual({ 'Front // Back': 'banned', 'New Ban': 'banned', 'Old Ban': 'legal', 'Sol Ring': 'legal' });
    expect(out.banListCheckedAt).toBe('2026-12-15T10:00:00Z');
    expect(db.cards.find((c) => c.name === 'Old Ban')!.legality).toBe('banned'); // l'originale non cambia
  });

  it('si controlla una volta al giorno', () => {
    expect(needsBanListCheck({ asOf: '2026-12-15' }, '2026-12-15')).toBe(false);
    expect(needsBanListCheck({ asOf: '2026-12-06' }, '2026-12-15')).toBe(true);
    expect(needsBanListCheck({ asOf: '2026-12-06', banListCheckedAt: '2026-12-15T08:00:00Z' }, '2026-12-15')).toBe(false);
  });

  it('legge tutte le pagine della ricerca Scryfall', async () => {
    const calls: string[] = [];
    const names = await fetchCommanderBanList(fakeFetch({
      [BAN_LIST_URL]: { object: 'list', has_more: true, next_page: 'https://api.scryfall.com/p2', data: many(15, 'A') },
      'https://api.scryfall.com/p2': { object: 'list', has_more: false, data: [...many(10, 'B'), { name: 'Legal Now', legalities: { commander: 'legal' } }] },
    }, calls));
    expect(calls).toHaveLength(2);
    expect(names).toHaveLength(25);
    expect(names).not.toContain('Legal Now');
  });

  it('non accetta risposte sospette o errori', async () => {
    await expect(fetchCommanderBanList(fakeFetch({ [BAN_LIST_URL]: { object: 'list', has_more: false, data: many(3, 'A') } }))).rejects.toThrow(/sospetta/);
    await expect(fetchCommanderBanList(fakeFetch({}))).rejects.toThrow(/404/);
  });
});
