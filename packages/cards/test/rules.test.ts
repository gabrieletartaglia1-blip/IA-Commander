import { describe, expect, it } from 'vitest';
import { arePartners, buildCardDb, canBeCommander, CardIndex, maxCopies } from '../src/index.ts';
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
});
