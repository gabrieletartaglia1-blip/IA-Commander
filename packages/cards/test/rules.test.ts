import { describe, expect, it } from 'vitest';
import type { Card } from '../src/index.ts';
import { arePartners, buildCardDb, canBeCommander, canHavePartner, CardIndex, deckBuildingRules, isBackground, maxCopies } from '../src/index.ts';
import { SAMPLE } from './fixtures.ts';

const idx = new CardIndex(buildCardDb(SAMPLE, '2026-12-06'));
const c = (n: string) => idx.get(n)!;
const toCardForTest = (name: string, typeLine: string): Card => ({
  id: name, name, manaCost: '', cmc: 0, typeLine, oracleText: '', colors: [], colorIdentity: ['R'], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '2020-01-01',
});

describe('regole delle carte', () => {
  it('riconosce chi può essere comandante', () => {
    expect(canBeCommander(c('Tatyova, Benthic Druid'))).toBe(true);
    expect(canBeCommander(c('Teferi, Temporal Archmage'))).toBe(true);
    expect(canBeCommander(c('Jace, the Mind Sculptor'))).toBe(false);
    expect(canBeCommander(c('Grizzly Bears'))).toBe(false);
    const ship = (typeLine: string, power?: string) =>
      ({ id: 'x', name: 'Nave', manaCost: '{3}', cmc: 3, typeLine, oracleText: 'Station', colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '2025-08-01', ...(power && { power, toughness: '5' }) }) as Parameters<typeof canBeCommander>[0];
    expect(canBeCommander(ship('Legendary Artifact — Spacecraft', '5'))).toBe(true);
    expect(canBeCommander(ship('Legendary Artifact — Vehicle', '4'))).toBe(true);
    expect(canBeCommander(ship('Legendary Artifact — Spacecraft'))).toBe(false);
    expect(canBeCommander(ship('Artifact — Vehicle', '4'))).toBe(false);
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

describe('deckBuildingRules (Rulebreaker)', () => {
  const cmd = (text: string) => ({ ...toCardForTest('Cmd', 'Legendary Creature — Test'), oracleText: text });
  const card = (typeLine: string, cmc = 2, manaCost = '{1}{R}') => ({ ...toCardForTest('X', typeLine), cmc, manaCost });
  const rules = (t: string) => deckBuildingRules([cmd(t)]);

  it('legge i testi Rulebreaker reali', () => {
    const angel = rules('Rulebreaker — A deck with this commander can have Angel cards of any color identity and any basic land cards.');
    expect(angel.allowsOffIdentity(card('Creature — Angel'))).toBe(true);
    expect(angel.allowsOffIdentity(card('Basic Land — Mountain'))).toBe(true);
    expect(angel.allowsOffIdentity(card('Creature — Human'))).toBe(false);

    const forge = rules('Rulebreaker — A deck with this commander can have artifact creature and Equipment cards of any color identity and any basic land cards.');
    expect(forge.allowsOffIdentity(card('Artifact Creature — Golem'))).toBe(true);
    expect(forge.allowsOffIdentity(card('Artifact — Equipment'))).toBe(true);
    expect(forge.allowsOffIdentity(card('Artifact'))).toBe(false);

    const aura = rules('Rulebreaker — A deck with this commander can have Aura cards of any color identity and any basic land cards.');
    expect(aura.allowsOffIdentity(card('Enchantment — Aura'))).toBe(true);

    const phy = rules('Rulebreaker — A deck with this commander can have Phyrexian cards of any color identity and any basic land cards.');
    expect(phy.allowsOffIdentity(card('Creature — Phyrexian Horror'))).toBe(true);
    expect(phy.allowsOffIdentity(card('Instant', 1, '{R/P}'))).toBe(true);
    expect(phy.allowsOffIdentity(card('Instant'))).toBe(false);

    const lands = rules('Rulebreaker — A deck with this commander can have any land cards.');
    expect(lands.allowsOffIdentity(card('Land'))).toBe(true);
    expect(lands.allowsOffIdentity(card('Creature — Elf'))).toBe(false);

    expect(rules('Flying').rulebreakers).toEqual([]);
  });
});
