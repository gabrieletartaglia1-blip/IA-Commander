import { describe, expect, it } from 'vitest';
import { arePartners, buildCardDb, canBeCommander, canHavePartner, CardIndex, isBackground, maxCopies } from '../src/index.ts';
import { SAMPLE } from './fixtures.ts';

const idx = new CardIndex(buildCardDb(SAMPLE, '2026-12-06'));
const c = (n: string) => idx.get(n)!;

describe('regole delle carte', () => {
  it('riconosce chi può essere comandante', () => {
    expect(canBeCommander(c('Tatyova, Benthic Druid'))).toBe(true);
    expect(canBeCommander(c('Teferi, Temporal Archmage'))).toBe(true);
    expect(canBeCommander(c('Jace, the Mind Sculptor'))).toBe(false);
    expect(canBeCommander(c('Grizzly Bears'))).toBe(false);
  });
  it('conta le copie permesse', () => {
    expect(maxCopies(c('Forest'))).toBe(Infinity);
    expect(maxCopies(c('Relentless Rats'))).toBe(Infinity);
    expect(maxCopies(c('Seven Dwarves'))).toBe(7);
    expect(maxCopies(c('Sol Ring'))).toBe(1);
  });
  it('riconosce le coppie di comandanti', () => {
    expect(arePartners(c('Thrasios, Triton Hero'), c('Tymna the Weaver'))).toBe(true);
    expect(arePartners(c('Pir, Imaginative Rascal'), c('Toothy, Imaginary Friend'))).toBe(true);
    expect(arePartners(c('Pir, Imaginative Rascal'), c('Thrasios, Triton Hero'))).toBe(false);
    expect(arePartners(c('Wilson, Refined Grizzly'), c('Raised by Giants'))).toBe(true);
    expect(arePartners(c('Tatyova, Benthic Druid'), c('Thrasios, Triton Hero'))).toBe(false);
  });
  it('Choose a Background va con qualsiasi Background, anche di altri colori', () => {
    expect(isBackground(c('Criminal Past'))).toBe(true);
    expect(canBeCommander(c('Criminal Past'))).toBe(false); // da solo no
    expect(arePartners(c('Wilson, Refined Grizzly'), c('Criminal Past'))).toBe(true);
    expect(arePartners(c('Criminal Past'), c('Wilson, Refined Grizzly'))).toBe(true);
    expect(arePartners(c('Raised by Giants'), c('Criminal Past'))).toBe(false);
    expect(arePartners(c('Thrasios, Triton Hero'), c('Criminal Past'))).toBe(false);
    expect(canHavePartner(c('Wilson, Refined Grizzly'))).toBe(true);
    expect(canHavePartner(c('Tatyova, Benthic Druid'))).toBe(false);
  });
  it('Partner—gruppo va solo con lo stesso gruppo; la parola chiave "Partner" di Scryfall non basta', () => {
    expect(arePartners(c('Joel, Resolute Survivor'), c('Ellie, Vengeful Hunter'))).toBe(true);
    expect(arePartners(c('Joel, Resolute Survivor'), c('Thrasios, Triton Hero'))).toBe(false);
    expect(arePartners(c('Joel, Resolute Survivor'), c('Cecily, Haunted Mage'))).toBe(false);
    expect(arePartners(c('Cecily, Haunted Mage'), c('Bjorna, Nightfall Alchemist'))).toBe(true); // vecchio e nuovo Friends forever
    expect(arePartners(c('Pir, Imaginative Rascal'), c('Tymna the Weaver'))).toBe(false); // Partner with non è Partner
  });
});
