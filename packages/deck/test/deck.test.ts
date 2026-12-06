import { describe, expect, it } from 'vitest';
import { buildCardDb, CardIndex } from '@iac/cards';
import { SAMPLE, sc } from '../../cards/test/fixtures.ts';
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

describe('Rulebreaker', () => {
  const extra = [
    sc({ name: 'Maular, the Next Evolution', mana_cost: '{3}{G}', cmc: 4, type_line: 'Legendary Creature — Dinosaur Mutant', colors: ['G'], color_identity: ['G'], keywords: ['Rulebreaker'],
      oracle_text: 'Rulebreaker — A deck with this commander can have creature cards with mana value 7 or greater of any color identity and any basic land cards.\nWhenever a creature you control with mana value 7 or greater attacks, double its power and toughness until end of turn.' }),
    sc({ name: 'Big Blue Thing', mana_cost: '{6}{U}', cmc: 7, type_line: 'Creature — Leviathan', colors: ['U'], color_identity: ['U'] }),
    sc({ name: 'Small Blue Thing', mana_cost: '{U}', cmc: 1, type_line: 'Creature — Fish', colors: ['U'], color_identity: ['U'] }),
    sc({ name: 'Tolabow, Loch Rascal', mana_cost: '{1}{U}', cmc: 2, type_line: 'Legendary Creature — Otter', colors: ['U'], color_identity: ['U'], keywords: ['Rulebreaker'],
      oracle_text: "Rulebreaker — If Tolabow, Loch Rascal is your commander, the color identity of instant and sorcery cards in your deck can include one color of your choice not in your commander's color identity, and your deck can have any basic land cards." }),
    sc({ name: 'Whtz, the Bibliophile', mana_cost: '{2}{U}', cmc: 3, type_line: 'Legendary Creature — Bird', colors: ['U'], color_identity: ['U'], keywords: ['Rulebreaker'],
      oracle_text: 'Rulebreaker — A deck with this commander has no maximum deck size.' }),
    sc({ name: 'Magar of the Magic Strings', mana_cost: '{1}{B}{R}', cmc: 3, type_line: 'Legendary Creature — Minotaur Performer', set: 'unf', set_type: 'funny', colors: ['B', 'R'], color_identity: ['B', 'R'] }),
  ];
  const ridx = new CardIndex(buildCardDb([...SAMPLE, ...extra], '2026-12-06'));
  const deckOf = (cmd: string, cards: [string, number][]) => {
    let d = setCommanders(newDeck('r', 'r'), [cmd]);
    for (const [n, q] of cards) d = addCard(d, n, q);
    return d;
  };
  const codes = (d: ReturnType<typeof deckOf>) => validateDeck(d, ridx).issues.map((i) => `${i.code}:${i.card ?? ''}`);

  it('Maular: creature da 7+ e terre base di qualsiasi colore', () => {
    const d = deckOf('Maular, the Next Evolution', [['Big Blue Thing', 1], ['Island', 50], ['Forest', 48]]);
    expect(codes(d)).toEqual([]);
    expect(codes(addCard(d, 'Small Blue Thing'))).toContain('off-identity:Small Blue Thing');
  });

  it('Tolabow: istantanei e stregonerie di un solo colore in più', () => {
    const ok = deckOf('Tolabow, Loch Rascal', [['Lightning Bolt', 1], ['Island', 97], ['Mountain', 1]]);
    expect(codes(ok)).toEqual([]);
    const two = addCard(setQty(ok, 'Island', 96), 'Doom Blade');
    expect(codes(two).filter((c) => c.startsWith('off-identity'))).toHaveLength(1);
    expect(codes(addCard(setQty(ok, 'Island', 96), 'Llanowar Elves'))).toContain('off-identity:Llanowar Elves');
  });

  it('Whtz: nessun massimo, ma almeno 100 carte', () => {
    expect(codes(deckOf('Whtz, the Bibliophile', [['Island', 150]]))).toEqual([]);
    expect(codes(deckOf('Whtz, the Bibliophile', [['Island', 50]]))).toContain('wrong-size:');
  });

  it('le carte legali degli Un-set (es. Magar) ci sono', () => {
    expect(ridx.get('Magar of the Magic Strings')?.legality).toBe('legal');
  });
});
