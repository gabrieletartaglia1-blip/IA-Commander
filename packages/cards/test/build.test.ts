import { describe, expect, it } from 'vitest';
import { buildCardDb, CardIndex, needsRefresh } from '../src/index.ts';
import { sc, SAMPLE } from './fixtures.ts';

const AS_OF = '2026-12-06';

describe('buildCardDb', () => {
  it('esclude le carte presenti solo in set non ancora usciti', () => {
    const db = buildCardDb([
      sc({ name: 'Old Card', released_at: '2020-01-01' }),
      sc({ name: 'Spoiled Card', released_at: '2027-01-15' }),
    ], AS_OF);
    expect(db.cards.map((c) => c.name)).toEqual(['Old Card']);
  });

  it('una ristampa in un set futuro non rende invalida una carta già uscita', () => {
    const old = sc({ name: 'Reprinted', released_at: '2019-05-01', set: 'old' });
    const future = sc({ name: 'Reprinted', released_at: '2027-02-01', set: 'new', oracle_id: old.oracle_id });
    const db = buildCardDb([future, old], AS_OF);
    expect(db.cards).toHaveLength(1);
    expect(db.cards[0].firstReleased).toBe('2019-05-01');
  });

  it('ricorda la prossima uscita e dice quando aggiornare', () => {
    const db = buildCardDb([
      sc({ name: 'Old Card' }),
      sc({ name: 'Soon', released_at: '2027-01-10' }),
      sc({ name: 'Later', released_at: '2027-02-20' }),
      sc({ name: 'Arena Soon', released_at: '2026-12-20', games: ['arena'], digital: true }),
    ], AS_OF);
    expect(db.nextRelease).toBe('2027-01-10');
    expect(needsRefresh(db, '2026-12-10')).toBe(false);
    expect(needsRefresh(db, '2027-01-10')).toBe(true);
    expect(needsRefresh({ asOf: AS_OF }, '2026-12-25')).toBe(true);
  });

  it('una carta che esce oggi è valida', () => {
    const db = buildCardDb([sc({ name: 'Today', released_at: AS_OF })], AS_OF);
    expect(db.cards).toHaveLength(1);
  });

  it('esclude stampe solo digitali, token e carte non legali in Commander', () => {
    const db = buildCardDb([
      sc({ name: 'Arena Only', games: ['arena'], digital: true }),
      sc({ name: 'Goblin Token', layout: 'token' }),
      sc({ name: 'Silly Card', legalities: { commander: 'not_legal' }, set_type: 'funny' }),
      sc({ name: 'Real Card' }),
    ], AS_OF);
    expect(db.cards.map((c) => c.name)).toEqual(['Real Card']);
  });

  it('tiene le carte bandite, segnate come tali', () => {
    const db = buildCardDb(SAMPLE, AS_OF);
    const idx = new CardIndex(db);
    expect(idx.get('Mana Crypt')?.legality).toBe('banned');
  });

  it('gestisce le carte a due facce', () => {
    const idx = new CardIndex(buildCardDb(SAMPLE, AS_OF));
    const delver = idx.get('Delver of Secrets');
    expect(delver?.name).toBe('Delver of Secrets // Insectile Aberration');
    expect(delver?.colors).toEqual(['U']);
    expect(delver?.power).toBe('1');
    expect(delver?.faces).toHaveLength(2);
  });
});

describe('CardIndex.search', () => {
  const idx = new CardIndex(buildCardDb(SAMPLE, AS_OF));
  it('trova per nome, ignorando maiuscole e accenti', () => {
    expect(idx.search({ text: 'sol r' })[0].name).toBe('Sol Ring');
    expect(idx.get('KODAMAS REACH')?.name).toBe("Kodama's Reach");
  });
  it("filtra per identità di colore", () => {
    const names = idx.search({ withinIdentity: ['G'], limit: 500 }).map((c) => c.name);
    expect(names).toContain('Cultivate');
    expect(names).toContain('Sol Ring');
    expect(names).not.toContain('Counterspell');
  });
  it('cerca anche nel testo delle regole', () => {
    expect(idx.search({ text: 'counter target spell' }).map((c) => c.name)).toEqual(['Counterspell']);
  });
});
