import { describe, expect } from 'vitest';
import { type CardLike, LAND, cardTest, creature, spell, type Table } from './harness.ts';

/** Le carte rivelate, come le vede la finestra: giocatore → nomi, più la carta che le ha fatte rivelare. */
const viste = (t: Table) => (t.g.reveals ?? []).map((r) => ({ p: r.player, src: r.source, n: r.cards.map((o) => o.card.name) }));
const cima = (t: Table, l: CardLike[], p: number) => { for (const c of [...l].reverse()) t.top(c, p); };
const svuota = (t: Table) => { for (const q of t.g.players) q.hand = []; };

describe('carte rivelate', () => {
  cardTest('Mind Funeral', 'mostra tutte le carte rivelate, non solo le terre', (t) => {
    cima(t, [creature('Uno'), LAND, creature('Due'), LAND, LAND, LAND, creature('Tre')], 1);
    t.cast(spell('Target opponent reveals cards from the top of their library until four land cards are revealed. That player puts all cards revealed this way into their graveyard.', 'Mind Funeral'), { targets: [{ kind: 'player', id: 1 }] });
    const v = viste(t);
    expect(v.length).toBe(1);
    expect(v[0]).toMatchObject({ p: 1, src: 'Mind Funeral' });
    expect([...v[0].n].sort()).toEqual(['Due', 'Terra', 'Terra', 'Terra', 'Terra', 'Uno']);
  });
  cardTest('Mano rivelata', 'mostra tutta la mano', (t) => {
    svuota(t); t.hand(creature('Uno'), 1); t.hand(LAND, 1);
    t.castText('Target opponent reveals their hand. You choose a nonland card from it. That player discards that card.', [{ kind: 'player', id: 1 }]);
    expect(viste(t).map((x) => [x.p, x.n])).toEqual([[1, ['Uno', 'Terra']]]);
  });
  cardTest('Più giocatori', 'le carte sono divise per giocatore nella stessa rivelazione', (t) => {
    svuota(t); for (const p of [1, 2, 3]) t.hand(creature(`Carta ${p}`), p);
    t.castText('Each opponent reveals their hand.');
    expect(viste(t).map((x) => [x.p, x.n])).toEqual([[1, ['Carta 1']], [2, ['Carta 2']], [3, ['Carta 3']]]);
    expect(new Set(t.g.reveals!.map((r) => r.act)).size).toBe(1);
  });
  cardTest('Cercare e rivelare', 'mostra solo la carta presa', (t) => {
    svuota(t); t.top(creature('Trovata'));
    t.castText('Search your library for a creature card, reveal it, put it into your hand, then shuffle.');
    expect(viste(t).map((x) => [x.p, x.n])).toEqual([[0, ['Trovata']]]);
  });
  cardTest('Guardare senza rivelare', 'non mostra niente', (t) => {
    cima(t, [creature('Uno'), creature('Due')], 0);
    t.castText('Look at the top two cards of your library. Put one of them into your hand and the other on the bottom of your library.');
    t.castText('Draw a card.');
    expect(viste(t)).toEqual([]);
  });
  cardTest('Guardare e rivelare una carta', 'mostra solo quella rivelata', (t) => {
    svuota(t); cima(t, [LAND, creature('Presa'), LAND], 0);
    t.castText('Look at the top three cards of your library. You may reveal a creature card from among them and put it into your hand. Put the rest on the bottom of your library in a random order.');
    expect(viste(t).map((x) => x.n)).toEqual([['Presa']]);
  });
  cardTest('Rivelare le prime carte', 'mostra tutte le carte in cima', (t) => {
    svuota(t); cima(t, [LAND, creature('Presa'), LAND], 0);
    t.castText('Reveal the top three cards of your library. Put all creature cards revealed this way into your hand and the rest into your graveyard.');
    expect(viste(t).map((x) => [...x.n].sort())).toEqual([['Presa', 'Terra', 'Terra']]);
  });
  cardTest('Giocatore umano', 'dopo la scelta la carta presa si vede una volta sola', (t) => {
    svuota(t); cima(t, [creature('Presa'), creature('Altra'), LAND], 0);
    t.castText('Look at the top three cards of your library. You may reveal a creature card from among them and put it into your hand. Put the rest on the bottom of your library in a random order.');
    expect(viste(t)).toEqual([]);
    for (let i = 0; i < 5 && t.choice(); i++) { const c = t.choice() as { ids?: number[]; kind: string }; t.pick([c.kind === 'card' ? c.ids![0] : 0]); }
    expect(t.g.players[0].hand.map((o) => o.card.name)).toEqual(['Presa']);
    expect(viste(t).map((x) => x.n)).toEqual([['Presa']]);
    expect(t.g.revealSnap).toBeUndefined();
  }, { human: true });
  cardTest('Carte scelte dalla mano', 'mostra solo quelle rivelate', (t) => {
    svuota(t); t.hand(creature('Uno', 1, 1, '', { cmc: 2 })); t.hand(creature('Due', 1, 1, '', { cmc: 2 })); t.hand(LAND);
    t.cast(creature('Prova', 1, 1, 'When ~ enters, reveal up to five nonland cards from your hand. For each of those cards that has the same mana value as another card revealed this way, create a Treasure token.'));
    expect(viste(t).map((x) => [...x.n].sort())).toEqual([['Due', 'Uno']]);
  });
  cardTest('Prima carta', 'si vede anche se resta in cima', (t) => {
    svuota(t); cima(t, [LAND], 0);
    t.castText('Reveal the top card of your library. If it\'s a creature card, put it into your hand.');
    expect(viste(t).map((x) => x.n)).toEqual([['Terra']]);
  });
  cardTest('Permanente con un innesco che rivela', 'mostra la mano quando si risolve l\'innesco', (t) => {
    svuota(t); t.hand(creature('Uno'), 1);
    t.cast(creature('Spia', 1, 1, 'When ~ enters, each opponent reveals their hand.'), { noResolve: true });
    t.act({ type: 'resolve' });
    expect(viste(t)).toEqual([]);
    t.resolve();
    expect(viste(t).map((x) => [x.p, x.src, x.n])).toEqual([[1, 'Spia', ['Uno']]]);
  });
});
