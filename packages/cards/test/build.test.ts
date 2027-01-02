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
    expect(needsRefresh({ asOf: AS_OF, builderVersion: 1 }, '2026-12-07')).toBe(true);
  });

  it('sa quali pedine crea ogni carta', () => {
    const tok = (id: string, name: string, extra: Partial<Parameters<typeof sc>[0]> = {}) =>
      sc({ id, name, layout: 'token', set_type: 'token', released_at: '2023-01-01', image_uris: { normal: `https://img.test/${id}.jpg` }, ...extra });
    const wurm = { power: '3', toughness: '3' };
    const part = (...ids: string[]) => ids.map((id) => ({ id, component: 'token' }));
    const engine = sc({ name: 'Wurmcoil Engine', released_at: '2010-10-01', all_parts: part('old') });
    const db = buildCardDb([
      // La pedina può arrivare nel file prima o dopo la carta che la crea.
      engine,
      sc({ name: 'Wurmcoil Engine', released_at: '2024-01-01', oracle_id: engine.oracle_id, all_parts: part('dt', 'll') }),
      tok('old', 'Wurm', { ...wurm, oracle_text: 'Lifelink' }),
      tok('dt', 'Phyrexian Wurm', { ...wurm, oracle_text: 'Deathtouch' }),
      tok('ll', 'Phyrexian Wurm', { ...wurm, oracle_text: 'Lifelink' }),
      tok('inc', 'Incubator // Phyrexian', { image_uris: undefined, card_faces: [
        { name: 'Incubator', image_uris: { normal: 'https://img.test/inc.jpg' } },
        { name: 'Phyrexian', power: '0', toughness: '0', image_uris: { normal: 'https://img.test/phy.jpg' } },
      ] }),
      sc({ name: 'Chrome Host Seedshark', all_parts: part('inc') }),
      sc({ name: 'Emblem Maker', all_parts: [{ id: 'dt', component: 'combo_piece' }] }),
      sc({ name: 'Unreleased Token', all_parts: part('missing') }),
    ], AS_OF);
    const made = (n: string) => db.cards.find((c) => c.name === n)!.tokens;
    expect(made('Wurmcoil Engine')).toEqual(['Phyrexian Wurm|3/3||deathtouch', 'Phyrexian Wurm|3/3||lifelink']);
    expect(made('Chrome Host Seedshark')).toEqual(['Incubator|/|', 'Phyrexian|0/0|']);
    expect(made('Emblem Maker')).toBeUndefined();
    expect(made('Unreleased Token')).toBeUndefined();
    expect(new CardIndex(db).knowsCardTokens).toBe(true);
    expect(needsRefresh({ asOf: AS_OF, builderVersion: 6 }, '2026-12-07')).toBe(true);
  });

  it('raccoglie le immagini delle pedine (la stampa più recente) senza farle diventare carte', () => {
    const tok = (name: string, date: string, extra: Partial<Parameters<typeof sc>[0]> = {}) =>
      sc({ name, layout: 'token', set_type: 'token', released_at: date, type_line: `Token Creature — ${name}`, image_uris: { normal: `https://img.test/${name}-${date}.jpg` }, ...extra });
    const db = buildCardDb([
      tok('Soldier', '2019-01-01', { power: '1', toughness: '1', colors: ['W'] }),
      tok('Soldier', '2023-01-01', { power: '1', toughness: '1', colors: ['W'] }),
      tok('Soldier', '2027-03-01', { power: '1', toughness: '1', colors: ['W'] }),
      tok('Soldier', '2022-01-01', { power: '2', toughness: '2', colors: ['R', 'W'] }),
      tok('Treasure', '2021-01-01', { type_line: 'Token Artifact — Treasure' }),
      sc({ name: 'Real Card' }),
    ], AS_OF);
    expect(db.cards.map((c) => c.name)).toEqual(['Real Card']);
    expect(db.tokens?.['Soldier|1/1|W']).toBe('https://img.test/Soldier-2023-01-01.jpg');
    const idx = new CardIndex(db);
    expect(idx.tokenImage('Soldier', 1, 1, ['W'])).toBe('https://img.test/Soldier-2023-01-01.jpg');
    expect(idx.tokenImage('Soldier', 3, 3, ['W', 'R'])).toBe('https://img.test/Soldier-2022-01-01.jpg');
    expect(idx.tokenImage('Treasure')).toBe('https://img.test/Treasure-2021-01-01.jpg');
    expect(idx.tokenImage('Dragon', 5, 5, ['R'])).toBeUndefined();
    // Tutte le stampe uscite, dalla più recente, per scegliere l'immagine.
    expect(db.tokenPrints?.['Soldier|1/1|W'].map((p) => p.img)).toEqual(['https://img.test/Soldier-2023-01-01.jpg', 'https://img.test/Soldier-2019-01-01.jpg']);
    idx.art = { cards: {}, tokens: { 'Soldier|1/1|W': 'https://img.test/Soldier-2019-01-01.jpg' } };
    expect(idx.tokenImage('Soldier', 1, 1, ['W'])).toBe('https://img.test/Soldier-2019-01-01.jpg');
    expect(idx.tokenImage('Soldier', 3, 3, ['W', 'R'])).toBe('https://img.test/Soldier-2022-01-01.jpg');
  });

  it('distingue le pedine per parole chiave: i due Wurm di Wurmcoil Engine', () => {
    const tok = (name: string, img: string, date: string, text: string, pt: string, colors: ('B' | 'G')[] = []) =>
      sc({ name, layout: 'token', set_type: 'token', released_at: date, type_line: `Token Artifact Creature — ${name}`, oracle_text: text, power: pt, toughness: pt, colors, image_uris: { normal: `https://img.test/${img}.jpg` } });
    const db = buildCardDb([
      tok('Wurm', 'dt-new', '2020-08-07', 'Deathtouch (Any amount of damage this deals to a creature is enough to destroy it.)', '3'),
      tok('Wurm', 'dt-old', '2010-10-01', 'Deathtouch', '3'),
      tok('Wurm', 'll-new', '2020-08-07', 'Lifelink', '3'),
      tok('Wurm', 'green', '2022-09-09', '', '5', ['G']),
      tok('Wurm', 'green-trample', '2024-09-27', 'Trample', '5', ['G']),
      tok('Phyrexian Wurm', 'toxic', '2023-02-03', 'Trample\nToxic 1', '*', ['G']),
    ], AS_OF);
    const idx = new CardIndex(db);
    const url = (x: string) => `https://img.test/${x}.jpg`;
    // Prima usciva il Phyrexian Wurm verde, l'unico con quel nome.
    expect(idx.tokenImage('Phyrexian Wurm', 3, 3, [], ['deathtouch'])).toBe(url('dt-new'));
    expect(idx.tokenImage('Phyrexian Wurm', 3, 3, [], ['lifelink'])).toBe(url('ll-new'));
    expect(idx.tokenImage('Wurm', 5, 5, ['G'])).toBe(url('green'));
    expect(idx.tokenImage('Wurm', 5, 5, ['G'], ['trample'])).toBe(url('green-trample'));
    // Una scelta fatta con la chiave di prima vale solo per la pedina di cui è una stampa.
    idx.art = { cards: {}, tokens: { 'Wurm|3/3|': url('dt-old') } };
    expect(idx.tokenImage('Wurm', 3, 3, [], ['deathtouch'])).toBe(url('dt-old'));
    expect(idx.tokenImage('Wurm', 3, 3, [], ['lifelink'])).toBe(url('ll-new'));
    // Con il database di prima, finché non si aggiorna, resta almeno il Wurm giusto.
    const old = new CardIndex({ ...db, tokens: { 'Wurm|3/3|': url('dt-new'), 'Phyrexian Wurm|*/*|G': url('toxic') }, tokenPrints: undefined });
    expect(old.tokenImage('Phyrexian Wurm', 3, 3, [], ['lifelink'])).toBe(url('dt-new'));
  });

  it("l'immagine scelta nel menù Immagini vince sulla stampa indicata nel mazzo", () => {
    const [a, b] = ['aa000000-0000-0000-0000-000000000001', 'bb000000-0000-0000-0000-000000000002'];
    const p = (id: string, date: string) => sc({ id, name: 'Sol Ring', oracle_id: 'sol', released_at: date, image_uris: { normal: `https://img.test/${id}.jpg` } });
    const i = new CardIndex(buildCardDb([p(a, '2020-01-01'), p(b, '2022-01-01')], AS_OF));
    const c = i.get('Sol Ring')!;
    expect(i.image(c)).toBe(`https://img.test/${b}.jpg`);
    expect(i.image(c, a)).toBe(`https://img.test/${a}.jpg`);
    i.art = { cards: { 'Sol Ring': a }, tokens: {} };
    expect(i.image(c)).toBe(`https://img.test/${a}.jpg`);
    expect(i.image(c, b)).toBe(`https://img.test/${a}.jpg`);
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

describe('stampe e illustrazioni', () => {
  const id1 = 'aaaa1111-0000-0000-0000-000000000001';
  const id2 = 'bbbb2222-0000-0000-0000-000000000002';
  const old = sc({
    id: id1, name: 'Art Card', set: 'lea', set_name: 'Limited Edition Alpha', collector_number: '10', released_at: '1993-08-05',
    image_uris: { normal: `https://cards.scryfall.io/normal/front/a/a/${id1}.jpg?123` },
  });
  const promo = sc({
    id: id2, name: 'Art Card', oracle_id: old.oracle_id, set: 'pxyz', set_name: 'Promo XYZ', collector_number: '2★', released_at: '2024-01-01', promo: true, lang: 'ja',
    image_uris: { normal: 'https://example.org/altro.jpg' },
  });
  const future = sc({ name: 'Art Card', oracle_id: old.oracle_id, set: 'fut', collector_number: '1', released_at: '2027-03-01' });
  const db = buildCardDb([old, promo, future], AS_OF);
  const idx = new CardIndex(db);
  const card = idx.get('Art Card')!;

  it('tiene tutte le stampe già uscite, dalla più recente, e i nomi dei set', () => {
    expect(card.printings?.map((p) => p.set)).toEqual(['pxyz', 'lea']);
    expect(card.printings?.[0]).toMatchObject({ num: '2★', lang: 'ja' });
    expect(db.sets).toMatchObject({ lea: 'Limited Edition Alpha', pxyz: 'Promo XYZ' });
    expect(db.sets?.fut).toBeUndefined();
  });

  it('salva in forma compatta gli URL standard e ricostruisce le immagini', () => {
    expect(card.printings?.[1].img).toBe(true);
    expect(idx.image(card, id1)).toBe(`https://cards.scryfall.io/normal/front/a/a/${id1}.jpg`);
    expect(idx.image(card, id2)).toBe('https://example.org/altro.jpg');
    expect(idx.image(card, undefined)).toBe(card.image);
  });

  it('trova una stampa per set e numero', () => {
    expect(idx.findPrinting(card, 'LEA', '10')?.id).toBe(id1);
    expect(idx.findPrinting(card, 'pxyz')?.id).toBe(id2);
    expect(idx.findPrinting(card, 'fut', '1')).toBeUndefined();
  });

  it('carte a due facce: fronte e retro della stampa', () => {
    const id = 'cccc3333-0000-0000-0000-000000000003';
    const dfc = sc({
      id, name: 'Day // Night', layout: 'transform', set: 'abc', collector_number: '5',
      card_faces: [
        { name: 'Day', image_uris: { normal: `https://cards.scryfall.io/normal/front/c/c/${id}.jpg?1` } },
        { name: 'Night', image_uris: { normal: `https://cards.scryfall.io/normal/back/c/c/${id}.jpg?1` } },
      ],
    });
    const i = new CardIndex(buildCardDb([dfc], AS_OF));
    const c = i.get('Day // Night')!;
    expect(c.printings?.[0]).toMatchObject({ img: true, back: true });
    expect(i.image(c, id, 1)).toBe(`https://cards.scryfall.io/normal/back/c/c/${id}.jpg`);
  });
});
