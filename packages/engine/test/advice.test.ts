/** Consigli di sostituzione: quando il mazzo è conosciuto, chi esce e chi entra. */
import { describe, expect, it } from 'vitest';
import type { Deck } from '@iac/deck';
import { validateDeck } from '@iac/deck';
import { adviseSwaps, createGame, deckKnowledge, DeckWatcher, estimateBracket, randomDeck, readReplay, ReplayRecorder, runAI, watchFrames, type StudiedGame } from '../src/index.ts';
import { CardIndex } from '@iac/cards';
import { card, creature } from './harness.ts';
import { testIndex } from './test-cards.ts';

const base = randomDeck(testIndex, 7, 'Tu');
/** Le carte di prova hanno una popolarità; in più ce n'è qualcuna molto giocata che il mazzo non ha, e una bandita. */
const index = new CardIndex({
  ...testIndex.db,
  cards: [
    ...testIndex.db.cards.map((c, i) => ({ ...c, edhrecRank: c.edhrecRank ?? 3000 + i })),
    ...[1, 2, 3, 4].map((i) => creature(`Costrutto ${i}`, 2, 2, '', { id: `costrutto-${i}`, cmc: 1, manaCost: '{1}', colors: [], colorIdentity: [], typeLine: 'Artifact Creature — Construct', edhrecRank: 10 + i })),
    card({ name: 'Terra nuova', typeLine: 'Land', oracleText: '{T}: Add {C}.', id: 'terra-nuova', edhrecRank: 9 }),
    creature('Bandita', 2, 2, '', { id: 'bandita', cmc: 1, manaCost: '{1}', colors: [], colorIdentity: [], legality: 'banned', edhrecRank: 1 }),
  ],
});
const deck: Deck = {
  id: 'd', name: 'Prova', createdAt: '', updatedAt: '', commanders: base.commanders.map((c) => c.name),
  cards: [...new Set(base.cards)].map((c) => ({ name: c.name, qty: base.cards.filter((x) => x === c).length })),
};
const land = (n: string) => /\bLand\b/.test(index.get(n)!.typeLine);
const spells = deck.cards.map((c) => c.name).filter((n) => !land(n));

/** `n` partite in cui si vede tutto il mazzo; le carte di `stuck` restano sempre in mano. */
const played = (n: number, stuck: string[] = [], more: Partial<StudiedGame> = {}): StudiedGame[] =>
  Array.from({ length: n }, (_, i) => ({
    won: i % 4 === 0, commanders: deck.commanders, deck: deck.cards.map((c) => c.name), late: 4, lateEmpty: 0, landsLeft: 0, lands5: 5,
    cards: spells.map((name) => ({ name, used: !stuck.includes(name), stuck: stuck.includes(name), idle: stuck.includes(name) })), ...more,
  }));
/** Una magia che non aspetta il momento giusto e non è tra le più giocate. */
const weak = [...spells].filter((n) => /Creature/.test(index.get(n)!.typeLine)).sort((a, b) => (index.get(b)!.edhrecRank ?? 1e6) - (index.get(a)!.edhrecRank ?? 1e6))[0];

describe('conoscere il mazzo', () => {
  it('con poche partite non consiglia niente, anche se una carta resta sempre in mano', () => {
    const a = adviseSwaps(deck, index, played(29, [weak]));
    expect(a.knowledge).toMatchObject({ ready: false, real: 29 });
    expect(a.knowledge.progress).toBeLessThan(1);
    expect(a.swaps).toEqual([]);
  });
  it('le partite automatiche valgono la metà', () => {
    expect(deckKnowledge(deck, index, played(59, [], { auto: true })).ready).toBe(false);
    expect(deckKnowledge(deck, index, played(60, [], { auto: true })).ready).toBe(true);
    expect(deckKnowledge(deck, index, [...played(20), ...played(20, [], { auto: true })]).ready).toBe(true);
  });
  it('servono anche tutte le carte viste abbastanza volte', () => {
    const half = spells.slice(0, spells.length / 2).map((name) => ({ name, used: true, stuck: false, idle: false }));
    const k = deckKnowledge(deck, index, played(100, [], { cards: half }));
    expect(k.ready).toBe(false);
    expect(k.known).toBe(half.length);
    expect(k.unseen).toHaveLength(spells.length - half.length);
  });
  it('non contano le partite con un altro comandante o con un mazzo molto diverso', () => {
    expect(deckKnowledge(deck, index, played(40, [], { commanders: ['Un altro'] }))).toMatchObject({ real: 0, old: 40, ready: false });
    expect(deckKnowledge(deck, index, played(40, [], { deck: spells.slice(0, 10) }))).toMatchObject({ real: 0, old: 40 });
    // Un cambio solo non fa dimenticare il mazzo.
    expect(deckKnowledge(deck, index, played(40, [], { deck: spells.slice(1) })).ready).toBe(true);
  });
});

describe('cambi', () => {
  it('se il mazzo va bene non propone niente', () => expect(adviseSwaps(deck, index, played(40)).swaps).toEqual([]));
  it('toglie la carta che resta in mano; dopo il cambio il mazzo resta legale e della stessa fascia', () => {
    const a = adviseSwaps(deck, index, played(40, [weak]));
    const s = a.swaps.find((x) => x.out === weak)!;
    expect(s, `nessun consiglio per ${weak}`).toBeDefined();
    expect(s.outWhy[0]).toContain('40 volte su 40');
    const bracket = (d: Deck) => estimateBracket([...d.commanders, ...d.cards.map((c) => c.name)].map((n) => index.get(n)!)).bracket;
    const before = validateDeck(deck, index).issues.length;
    expect(s.ins.length).toBeGreaterThan(0);
    for (const x of s.ins) {
      expect(spells).not.toContain(x.name);
      const d = { ...deck, cards: [...deck.cards.filter((c) => c.name !== weak), { name: x.name, qty: 1 }] };
      expect(validateDeck(d, index).issues.length).toBeLessThanOrEqual(before);
      expect(bracket(d)).toBeLessThanOrEqual(bracket(deck));
    }
  });
  it('una carta che vuoi tenere non viene proposta', () => {
    expect(adviseSwaps(deck, index, played(40, [weak]), [weak]).swaps.map((s) => s.out)).not.toContain(weak);
  });
  it('una volta sola in mano non basta', () => {
    const l = played(40);
    l[0] = played(1, [weak])[0];
    expect(adviseSwaps(deck, index, l).swaps.flatMap((s) => s.outWhy).join()).not.toContain('in mano per almeno');
  });
  it('se mancano le terre propone una terra', () => {
    const a = adviseSwaps(deck, index, played(40, [], { lands5: 2 }));
    expect(a.needs[0]).toMatchObject({ need: 'land' });
    const s = a.swaps.find((x) => x.outWhy.some((w) => /tre terre/.test(w)))!;
    expect(s.ins.length).toBeGreaterThan(0);
    expect(s.ins.every((x) => land(x.name))).toBe(true);
  });
});

describe('quando segnala una carta', () => {
  /** In `idle` partite su `n` la carta resta ferma, nelle altre si gioca. */
  const mixed = (n: number, idle: number, auto = false) => [...played(idle, [weak], { auto }), ...played(n - idle, [], { auto })];
  const flagged = (l: StudiedGame[], ...x: [string[]?, string[]?]) => adviseSwaps(deck, index, l, ...x).swaps.find((s) => s.out === weak && !s.optional);
  it('con tante partite automatiche basta che resti ferma chiaramente più delle altre', () => {
    expect(flagged(mixed(179, 54, true))).toBeDefined();
    expect(flagged(mixed(179, 10, true))).toBeUndefined();
  });
  it('un pezzo di una combo si segnala, ma avvisando', () => {
    expect(flagged(mixed(100, 60), [], [weak])!.outWhy.join()).toContain('combo');
    expect(flagged(mixed(100, 60), [weak], [weak])).toBeUndefined();
  });
  it('dice quali carte restano più ferme anche senza cambi', () => {
    expect(adviseSwaps(deck, index, mixed(179, 10), [weak]).weakest[0]).toEqual({ name: weak, seen: 179, idle: 10 });
  });
});

describe('guardare le partite', () => {
  it('dal replay si ricava lo stesso rapporto che dalla partita vera', () => {
    const g = createGame([base, ...[1, 2, 3].map((i) => randomDeck(index, i, `IA ${i}`))], 5, { aiMs: 5 });
    const rec = new ReplayRecorder();
    const live = new DeckWatcher(0);
    const note = () => { if (rec.add(g)) live.look(g); };
    note();
    for (let i = 0; i < 3000 && g.step !== 'gameOver'; i++) runAI(g, 1, note);
    const r = live.report();
    expect(watchFrames(readReplay([rec.take()!]))).toEqual(r);
    expect(r.commanders).toEqual(deck.commanders);
    expect([...r.deck].sort()).toEqual(deck.cards.map((c) => c.name).sort());
    expect(r.cards.length).toBeGreaterThanOrEqual(7);
    expect(r.cards.some((c) => c.used)).toBe(true);
    expect(r.won).toBe(g.step === 'gameOver' ? g.winner === 0 : undefined);
  }, 60000);
});
