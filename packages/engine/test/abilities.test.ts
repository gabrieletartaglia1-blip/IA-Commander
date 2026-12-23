import { describe, expect, it } from 'vitest';
import { isPlayable, parseEffectSentence, scriptFor } from '../src/index.ts';
import { testIndex as idx } from './test-cards.ts';

const s = (n: string) => scriptFor(idx.get(n)!);

describe('lettura delle abilità', () => {
  it('effetti uniti da "and"', () => {
    expect(s('Tatyova, Benthic Druid').fullySupported).toBe(true);
  });
  it('parole chiave', () => {
    expect([...s('Serra Angel').keywords].sort()).toEqual(['flying', 'vigilance']);
    expect(s('Serra Angel').fullySupported).toBe(true);
  });
  it('abilità di mana', () => {
    expect(s('Sol Ring').manaAbilities[0].produces).toEqual([['C'], ['C']]);
    expect(s('Forest').manaAbilities[0].produces).toEqual([['G']]);
    expect(s('Simic Signet').manaAbilities[0]).toMatchObject({ genericCost: 1, produces: [['G'], ['U']] });
    expect(s('Command Tower').manaAbilities[0].commanderIdentity).toBe(true);
    expect(s('Llanowar Elves').fullySupported).toBe(true);
  });
  it('magie', () => {
    expect(s('Lightning Bolt').spellEffects).toEqual([{ kind: 'damage', n: 3, target: 'any' }]);
    expect(s('Swords to Plowshares').spellEffects).toEqual([{ kind: 'exile', target: 'creature', controllerGainsLifeEqualPower: true }]);
    expect(s('Doom Blade').spellEffects).toEqual([{ kind: 'destroy', target: 'nonblack creature', controllerGainsLifeEqualPower: false }]);
    expect(s('Cultivate').spellEffects[0]).toMatchObject({ kind: 'searchBasics', n: 2, toBattlefield: 1 });
    expect(s('Rampant Growth').spellEffects[0]).toMatchObject({ kind: 'searchBasics', n: 1, toBattlefield: 1, tapped: true });
    expect(s('Raise the Alarm').spellEffects[0]).toMatchObject({ kind: 'token', n: 2, power: 1, toughness: 1, name: 'Soldier' });
    expect(isPlayable(idx.get('Counterspell')!)).toBe(true); // contromagie dalla 0.11
    expect(isPlayable(idx.get('Fireball')!)).toBe(true); // X e un costo per ogni bersaglio in più (ondata 30)
  });
  it('abilità quando entra e terre che entrano TAPpate', () => {
    expect(s('Mulldrifter').etbEffects).toEqual([{ kind: 'draw', n: 2 }]);
    expect(s('Mulldrifter').unsupported).toEqual([]);
    expect(s('Mulldrifter').evoke).toBe('{2}{U}');
    expect(s('Temple of Mystery').entersTapped).toBe(true);
    expect(s('Temple of Mystery').manaAbilities[0].produces).toEqual([['G', 'U']]);
  });
  it('frasi singole', () => {
    expect(parseEffectSentence('Draw a card.')).toEqual([{ kind: 'draw', n: 1 }]);
    expect(parseEffectSentence('Each opponent loses 2 life.')).toEqual([{ kind: 'eachOpponentLoses', n: 2 }]);
    expect(parseEffectSentence('Return target creature to its owner\'s hand.')).toEqual([{ kind: 'bounce', target: 'creature' }]);
    expect(parseEffectSentence('Destroy all creatures. They can\'t be regenerated.')).toEqual([{ kind: 'destroyAll', filter: 'creatures' }]);
  });
});

