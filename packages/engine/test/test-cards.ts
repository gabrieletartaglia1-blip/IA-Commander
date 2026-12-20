/** Raccolta di carte vere (e di prova) usata dai test del motore. */
import { buildCardDb, CardIndex } from '@iac/cards';
import { SAMPLE, sc } from '../../cards/test/fixtures.ts';

export const testIndex = new CardIndex(buildCardDb([
  ...SAMPLE,
  sc({ name: 'Serra Angel', mana_cost: '{3}{W}{W}', cmc: 5, type_line: 'Creature — Angel', oracle_text: 'Flying, vigilance', colors: ['W'], color_identity: ['W'], power: '4', toughness: '4' }),
  sc({ name: 'Rampant Growth', mana_cost: '{1}{G}', cmc: 2, type_line: 'Sorcery', oracle_text: 'Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.', colors: ['G'], color_identity: ['G'] }),
  sc({ name: 'Mulldrifter', mana_cost: '{4}{U}', cmc: 5, type_line: 'Creature — Elemental', oracle_text: 'Flying\nWhen this creature enters, draw two cards.\nEvoke {2}{U} (You may cast this spell for its evoke cost. If you do, it\'s sacrificed when it enters.)', colors: ['U'], color_identity: ['U'], power: '2', toughness: '2' }),
  sc({ name: 'Raise the Alarm', mana_cost: '{1}{W}', cmc: 2, type_line: 'Instant', oracle_text: 'Create two 1/1 white Soldier creature tokens.', colors: ['W'], color_identity: ['W'] }),
  sc({ name: 'Talisman of Curiosity', mana_cost: '{2}', cmc: 2, type_line: 'Artifact', oracle_text: '{T}: Add {C}.\n{T}: Add {G} or {U}. Talisman of Curiosity deals 1 damage to you.', color_identity: ['G', 'U'] }),
  sc({ name: 'Fireball', mana_cost: '{X}{R}', cmc: 1, type_line: 'Sorcery', oracle_text: 'This spell costs {1} more to cast for each target beyond the first.\nFireball deals X damage divided as you choose among any number of targets.', colors: ['R'], color_identity: ['R'] }),
  sc({ name: 'Evolving Wilds', type_line: 'Land', oracle_text: '{T}, Sacrifice Evolving Wilds: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.' }),
  sc({ name: 'Temple of Mystery', type_line: 'Land', oracle_text: 'This land enters tapped.\nWhen this land enters, scry 1.\n{T}: Add {G} or {U}.', color_identity: ['G', 'U'] }),
  sc({ name: 'Prova Inno', mana_cost: '{2}{W}', cmc: 3, type_line: 'Enchantment', oracle_text: 'Creatures you control get +1/+1.', colors: ['W'], color_identity: ['W'] }),
  sc({ name: 'Prova Pace', mana_cost: '{1}{W}', cmc: 2, type_line: 'Enchantment — Aura', oracle_text: 'Enchant creature\nEnchanted creature can\'t attack or block.', colors: ['W'], color_identity: ['W'] }),
  sc({ name: 'Prova Forza', mana_cost: '{G}', cmc: 1, type_line: 'Enchantment — Aura', oracle_text: 'Enchant creature\nEnchanted creature gets +2/+0 and has trample.', colors: ['G'], color_identity: ['G'] }),
  sc({ name: 'Prova Fascino', mana_cost: '{1}{R}', cmc: 2, type_line: 'Instant', oracle_text: 'Choose one —\n• Prova Fascino deals 3 damage to any target.\n• Destroy target artifact.\n• Create a Treasure token.', colors: ['R'], color_identity: ['R'] }),
  sc({ name: 'Prova Spada', mana_cost: '{2}', cmc: 2, type_line: 'Artifact — Equipment', oracle_text: 'Equipped creature gets +2/+2.\nEquip {2}', color_identity: [] }),
  sc({ name: 'Prova Terreno', mana_cost: '{1}{G}', cmc: 2, type_line: 'Creature — Elemental', oracle_text: 'Landfall — Whenever a land you control enters, you gain 1 life.', colors: ['G'], color_identity: ['G'], power: '2', toughness: '2' }),
  sc({ name: 'Prova Tesoriere', mana_cost: '{1}{R}', cmc: 2, type_line: 'Creature — Goblin', oracle_text: 'When this creature enters, create a Treasure token.', colors: ['R'], color_identity: ['R'], power: '2', toughness: '1' }),
], '2026-12-06'));
