import { describe, expect, it } from 'vitest';
import { buildCardDb, CardIndex } from '@iac/cards';
import { SAMPLE } from '../../cards/test/fixtures.ts';
import { addCard, deckFromList, exportDeckList, newDeck, parseDeckList, setArt, setCommanders, setQty, validateDeck } from '../src/index.ts';

const idx = new CardIndex(buildCardDb(SAMPLE, '2026-12-06'));

function tatyovaDeck() {
  let d = setCommanders(newDeck('Tatyova', 'd1'), ['Tatyova, Benthic Druid']);
  for (const n of ['Sol Ring', 'Arcane Signet', 'Command Tower', 'Cultivate', 'Counterspell', 'Rhystic Study', "Kodama's Reach", 'Simic Signet', 'Llanowar Elves']) d = addCard(d, n);
  d = addCard(d, 'Forest', 45);
  d = addCard(d, 'Island', 45);
  return d;
}

describe('validateDeck', () => {
  it('accetta un mazzo legale da 100 carte', () => {
    const v = validateDeck(tatyovaDeck(), idx);
    expect(v.issues).toEqual([]);
    expect(v.legal).toBe(true);
    expect(v.identity).toEqual(['U', 'G']);
  });

  it('segnala carte fuori identità, bandite, doppie e il numero sbagliato', () => {
    let d = tatyovaDeck();
    d = addCard(d, 'Lightning Bolt');
    d = addCard(d, 'Mana Crypt');
    d = addCard(d, 'Sol Ring');
    const codes = validateDeck(d, idx).issues.map((i) => i.code).sort();
    expect(codes).toEqual(['banned', 'off-identity', 'too-many-copies', 'wrong-size'].sort());
  });

  it('segnala carte sconosciute o non ancora uscite', () => {
    const v = validateDeck(addCard(tatyovaDeck(), 'Carta Del Futuro'), idx);
    expect(v.issues.some((i) => i.code === 'unknown-card')).toBe(true);
  });

  it('controlla i comandanti', () => {
    expect(validateDeck(setCommanders(newDeck('x'), ['Grizzly Bears']), idx).issues.map((i) => i.code)).toContain('not-a-commander');
    expect(validateDeck(setCommanders(newDeck('x'), ['Tatyova, Benthic Druid', 'Thrasios, Triton Hero']), idx).issues.map((i) => i.code)).toContain('not-partners');
    expect(validateDeck(setCommanders(newDeck('x'), ['Thrasios, Triton Hero', 'Tymna the Weaver']), idx).identity).toEqual(['W', 'U', 'B', 'G']);
  });
});

describe('comandanti con Background', () => {
  it('accetta Wilson + un Background di un altro colore e allarga l\'identità', () => {
    let d = setCommanders(newDeck('Wilson', 'w'), ['Wilson, Refined Grizzly', 'Criminal Past']);
    d = addCard(d, 'Doom Blade');
    d = addCard(d, 'Forest', 49);
    d = addCard(d, 'Swamp', 48);
    const v = validateDeck(d, idx);
    expect(v.issues).toEqual([]);
    expect(v.identity).toEqual(['B', 'G']);
  });
  it('rifiuta un Background da solo o due Background', () => {
    expect(validateDeck(setCommanders(newDeck('x'), ['Criminal Past']), idx).issues.map((i) => i.code)).toContain('not-a-commander');
    expect(validateDeck(setCommanders(newDeck('x'), ['Criminal Past', 'Raised by Giants']), idx).issues.map((i) => i.code)).toContain('not-partners');
  });
});

describe('liste testuali', () => {
  it('legge i formati più comuni', () => {
    const p = parseDeckList(`Commander
1 Tatyova, Benthic Druid

Deck
1x Sol Ring
1 Cultivate (M21) 172
Counterspell
30 Forest
1 Forest
Sideboard
1 Lightning Bolt`);
    expect(p.commanders).toEqual(['Tatyova, Benthic Druid']);
    expect(p.cards).toEqual([
      { name: 'Sol Ring', qty: 1 },
      { name: 'Cultivate', qty: 1 },
      { name: 'Counterspell', qty: 1 },
      { name: 'Forest', qty: 31 },
    ]);
    expect(p.errors).toEqual([]);
  });

  it('esporta e reimporta senza perdite', () => {
    const d = tatyovaDeck();
    const p = parseDeckList(exportDeckList(d));
    expect(p.commanders).toEqual(d.commanders);
    expect(p.cards.length).toBe(d.cards.length);
  });

  it('riconosce *CMDR*', () => {
    expect(parseDeckList('1 Marwyn, the Nurturer *CMDR*\n1 Forest').commanders).toEqual(['Marwyn, the Nurturer']);
  });
});

describe('illustrazioni scelte', () => {
  const pid = 'dddd4444-0000-0000-0000-000000000004';
  const solRing = SAMPLE.find((c) => c.name === 'Sol Ring')!;
  const reprint = { ...solRing, id: pid, set: 'cmm', set_name: 'Commander Masters', collector_number: '464', released_at: '2023-08-04' };
  const artIdx = new CardIndex(buildCardDb([...SAMPLE, reprint], '2026-12-06'));

  it('legge "(SET) numero" e le marcature come *F*', () => {
    const p = parseDeckList('1 Sol Ring (CMM) 464 *F*\n1 Tatyova, Benthic Druid (C21) 12 *CMDR*');
    expect(p.cards).toEqual([{ name: 'Sol Ring', qty: 1 }]);
    expect(p.commanders).toEqual(['Tatyova, Benthic Druid']);
    expect(p.printings['Sol Ring']).toEqual({ set: 'cmm', num: '464' });
  });

  it('importa, esporta e reimporta la stampa scelta', () => {
    const d = deckFromList(newDeck('x', 'x'), parseDeckList('Commander\n1 Tatyova, Benthic Druid\nDeck\n1 sol ring (CMM) 464\n10 Forest'), artIdx);
    expect(d.art).toEqual({ 'Sol Ring': pid });
    const text = exportDeckList(d, artIdx);
    expect(text).toContain('1 Sol Ring (CMM) 464');
    expect(deckFromList(newDeck('y', 'y'), parseDeckList(text), artIdx).art).toEqual(d.art);
  });

  it('setArt sceglie e azzera; togliere la carta toglie la scelta', () => {
    let d = addCard(newDeck('x', 'x'), 'Sol Ring');
    d = setArt(d, 'Sol Ring', pid);
    expect(d.art).toEqual({ 'Sol Ring': pid });
    expect(setArt(d, 'Sol Ring', undefined).art).toBeUndefined();
    expect(setQty(d, 'Sol Ring', 0).art).toBeUndefined();
  });
});
