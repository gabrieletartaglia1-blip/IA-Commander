/** Analisi del mazzo: curva, colori, ruoli e fascia stimata. */
import { describe, expect, it } from 'vitest';
import { analyzeDeck, estimateBracket, FAST_MANA, GAME_CHANGERS, rolesOf } from '../src/index.ts';
import { card, creature, real, spell } from './harness.ts';

const named = (name: string, oracleText = '') => card({ name, typeLine: 'Artifact', oracleText });
const some = (n: number, from = [...GAME_CHANGERS].filter((x) => !FAST_MANA.has(x))) => from.slice(0, n).map((x) => named(x));

describe('curva e colori', () => {
  it('le terre non entrano nella curva e nella media', () => {
    const a = analyzeDeck([real('Tatyova, Benthic Druid')], [{ card: real('Forest'), qty: 30 }, { card: creature('Grande', 9, 9, '', { cmc: 9 }), qty: 1 }, { card: real('Sol Ring'), qty: 1 }]);
    expect(a).toMatchObject({ size: 33, lands: 30, curve: [0, 1, 0, 0, 0, 1, 0, 1] });
    expect(a.average).toBeCloseTo((5 + 9 + 1) / 3);
  });
  it('conta i simboli (mezzo per colore se ibridi) e le fonti di ogni colore', () => {
    const a = analyzeDeck([real('Tatyova, Benthic Druid')], [
      { card: spell('Draw a card.', 'Ibrida', false, { manaCost: '{G/U}{G}', cmc: 2 }), qty: 2 }, { card: real('Forest'), qty: 10 }, { card: real('Island'), qty: 4 }, { card: real('Temple of Mystery'), qty: 1 },
    ]);
    const [u, g] = ['U', 'G'].map((c) => a.colors.find((x) => x.color === c)!);
    expect(u).toEqual({ color: 'U', pips: 2, lands: 5, others: 0 });
    expect(g).toEqual({ color: 'G', pips: 4, lands: 11, others: 0 });
  });
});

describe('ruoli', () => {
  const role = (text: string, type = 'Sorcery') => rolesOf(card({ name: 'Prova', typeLine: type, oracleText: text }));
  it('riconosce accelerazione, pescate, rimozioni e rimozioni di massa', () => {
    expect(rolesOf(real('Sol Ring'))).toContain('ramp');
    expect(rolesOf(real('Rampant Growth'))).toEqual(['ramp']);
    expect(rolesOf(real('Mulldrifter'))).toContain('draw');
    expect(role('Destroy target creature.')).toEqual(['removal']);
    expect(role('Counter target spell.', 'Instant')).toEqual(['removal']);
    expect(role('Destroy all creatures.')).toEqual(['wipe']);
    expect(role('All creatures get -4/-4 until end of turn.')).toEqual(['wipe']);
  });
  it('non scambia condizioni e altre zone per il ruolo', () => {
    expect(role('Whenever you draw a card, you gain 1 life.', 'Enchantment')).toEqual([]);
    expect(role('Exile target card from a graveyard.')).toEqual([]);
    expect(rolesOf(real('Forest'))).toEqual([]);
  });
});

describe('fascia stimata', () => {
  it('segue i limiti ufficiali sui Game Changers', () => {
    expect(estimateBracket([creature()]).bracket).toBe(2);
    expect(estimateBracket(some(1)).bracket).toBe(3);
    expect(estimateBracket(some(3)).bracket).toBe(3);
    expect(estimateBracket(some(4)).bracket).toBe(4);
    expect(estimateBracket(some(6)).bracket).toBe(4);
    expect(estimateBracket(some(7)).bracket).toBe(5);
  });
  it('il mana veloce porta almeno alla 4, più di tre pezzi alla 5; Sol Ring non conta', () => {
    expect(estimateBracket(some(1, [...FAST_MANA])).bracket).toBe(4);
    expect(estimateBracket(some(3, [...FAST_MANA])).bracket).toBe(4);
    expect(estimateBracket(some(4, [...FAST_MANA])).bracket).toBe(5);
    expect(estimateBracket([real('Sol Ring')]).bracket).toBe(2);
  });
  it('un turno extra è ammesso ovunque, due no; la negazione delle terre solo nella 5', () => {
    const turn = (n: string) => spell('Take an extra turn after this one.', n);
    expect(estimateBracket([turn('Uno')]).bracket).toBe(2);
    expect(estimateBracket([turn('Uno'), turn('Due')])).toMatchObject({ bracket: 4, extraTurns: ['Uno', 'Due'] });
    expect(estimateBracket([spell('Destroy all lands.', 'Tutto giù')])).toMatchObject({ bracket: 5, landDenial: ['Tutto giù'] });
  });
  it('riconosce anche le carte a due facce della lista', () => {
    expect(estimateBracket([named("Tergrid, God of Fright // Tergrid's Lantern")]).gameChangers).toHaveLength(1);
    expect(GAME_CHANGERS.size).toBe(59);
  });
});
