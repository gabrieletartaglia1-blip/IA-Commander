import type { ScryfallCard } from '../src/types.ts';

let n = 0;
/** Crea una stampa Scryfall minima per i test e per il database di esempio. */
export function sc(p: Partial<ScryfallCard> & { name: string }): ScryfallCard {
  n++;
  return {
    id: `print-${n}`,
    oracle_id: `oracle-${p.name.toLowerCase().replace(/[^a-z]+/g, '-')}`,
    lang: 'en',
    layout: 'normal',
    released_at: '2020-01-01',
    set: 'tst',
    set_type: 'expansion',
    games: ['paper', 'mtgo'],
    color_identity: [],
    legalities: { commander: 'legal' },
    keywords: [],
    cmc: 0,
    ...p,
  };
}

const basic = (name: string, col: 'W' | 'U' | 'B' | 'R' | 'G') =>
  sc({ name, type_line: `Basic Land — ${name}`, oracle_text: `({T}: Add {${col}}.)`, color_identity: [col] });

/** Un piccolo pool di carte per test e demo, con testi oracle reali. */
export const SAMPLE: ScryfallCard[] = [
  basic('Plains', 'W'), basic('Island', 'U'), basic('Swamp', 'B'), basic('Mountain', 'R'), basic('Forest', 'G'),
  sc({ name: 'Sol Ring', mana_cost: '{1}', cmc: 1, type_line: 'Artifact', oracle_text: '{T}: Add {C}{C}.', edhrec_rank: 1 }),
  sc({ name: 'Arcane Signet', mana_cost: '{2}', cmc: 2, type_line: 'Artifact', oracle_text: "{T}: Add one mana of any color in your commander's color identity.", edhrec_rank: 2 }),
  sc({ name: 'Command Tower', type_line: 'Land', oracle_text: "{T}: Add one mana of any color in your commander's color identity.", edhrec_rank: 3 }),
  sc({ name: 'Llanowar Elves', mana_cost: '{G}', cmc: 1, type_line: 'Creature — Elf Druid', oracle_text: '{T}: Add {G}.', colors: ['G'], color_identity: ['G'], power: '1', toughness: '1', edhrec_rank: 120 }),
  sc({ name: 'Cultivate', mana_cost: '{2}{G}', cmc: 3, type_line: 'Sorcery', oracle_text: 'Search your library for up to two basic land cards, reveal those cards, put one onto the battlefield tapped and the other into your hand, then shuffle.', colors: ['G'], color_identity: ['G'], edhrec_rank: 10 }),
  sc({ name: 'Counterspell', mana_cost: '{U}{U}', cmc: 2, type_line: 'Instant', oracle_text: 'Counter target spell.', colors: ['U'], color_identity: ['U'], edhrec_rank: 40 }),
  sc({ name: 'Swords to Plowshares', mana_cost: '{W}', cmc: 1, type_line: 'Instant', oracle_text: 'Exile target creature. Its controller gains life equal to its power.', colors: ['W'], color_identity: ['W'], edhrec_rank: 12 }),
  sc({ name: 'Lightning Bolt', mana_cost: '{R}', cmc: 1, type_line: 'Instant', oracle_text: 'Lightning Bolt deals 3 damage to any target.', colors: ['R'], color_identity: ['R'], edhrec_rank: 90 }),
  sc({ name: 'Doom Blade', mana_cost: '{1}{B}', cmc: 2, type_line: 'Instant', oracle_text: 'Destroy target nonblack creature.', colors: ['B'], color_identity: ['B'], edhrec_rank: 150 }),
  sc({ name: 'Beast Within', mana_cost: '{2}{G}', cmc: 3, type_line: 'Instant', oracle_text: 'Destroy target permanent. Its controller creates a 3/3 green Beast creature token.', colors: ['G'], color_identity: ['G'], edhrec_rank: 30 }),
  sc({ name: 'Rhystic Study', mana_cost: '{2}{U}', cmc: 3, type_line: 'Enchantment', oracle_text: 'Whenever an opponent casts a spell, you may draw a card unless that player pays {1}.', colors: ['U'], color_identity: ['U'], edhrec_rank: 25 }),
  sc({ name: 'Grizzly Bears', mana_cost: '{1}{G}', cmc: 2, type_line: 'Creature — Bear', colors: ['G'], color_identity: ['G'], power: '2', toughness: '2', edhrec_rank: 20000 }),
  sc({ name: 'Elvish Mystic', mana_cost: '{G}', cmc: 1, type_line: 'Creature — Elf Druid', oracle_text: '{T}: Add {G}.', colors: ['G'], color_identity: ['G'], power: '1', toughness: '1', edhrec_rank: 200 }),
  sc({ name: 'Simic Signet', mana_cost: '{2}', cmc: 2, type_line: 'Artifact', oracle_text: '{1}, {T}: Add {G}{U}.', color_identity: ['G', 'U'], edhrec_rank: 300 }),
  sc({ name: "Kodama's Reach", mana_cost: '{2}{G}', cmc: 3, type_line: 'Sorcery — Arcane', oracle_text: 'Search your library for up to two basic land cards, reveal those cards, put one onto the battlefield tapped and the other into your hand, then shuffle.', colors: ['G'], color_identity: ['G'], edhrec_rank: 15 }),
  sc({ name: 'Relentless Rats', mana_cost: '{1}{B}{B}', cmc: 3, type_line: 'Creature — Rat', oracle_text: 'Relentless Rats gets +1/+1 for each other creature on the battlefield named Relentless Rats.\nA deck can have any number of cards named Relentless Rats.', colors: ['B'], color_identity: ['B'], power: '2', toughness: '2' }),
  sc({ name: 'Seven Dwarves', mana_cost: '{1}{R}{R}', cmc: 3, type_line: 'Creature — Dwarf', oracle_text: 'Seven Dwarves gets +1/+1 for each other creature named Seven Dwarves you control.\nA deck can have up to seven cards named Seven Dwarves.', colors: ['R'], color_identity: ['R'], power: '2', toughness: '2' }),
  sc({ name: 'Mana Crypt', mana_cost: '{0}', cmc: 0, type_line: 'Artifact', oracle_text: 'At the beginning of your upkeep, flip a coin. If you lose the flip, Mana Crypt deals 3 damage to you.\n{T}: Add {C}{C}.', legalities: { commander: 'banned' } }),
  // Comandanti
  sc({ name: 'Tatyova, Benthic Druid', mana_cost: '{3}{G}{U}', cmc: 5, type_line: 'Legendary Creature — Merfolk Druid', oracle_text: 'Landfall — Whenever a land you control enters, you gain 1 life and draw a card.', colors: ['G', 'U'], color_identity: ['G', 'U'], power: '3', toughness: '3', edhrec_rank: 900 }),
  sc({ name: 'Marwyn, the Nurturer', mana_cost: '{2}{G}', cmc: 3, type_line: 'Legendary Creature — Elf Druid', oracle_text: 'Whenever another Elf you control enters, put a +1/+1 counter on Marwyn.\n{T}: Add an amount of {G} equal to Marwyn\'s power.', colors: ['G'], color_identity: ['G'], power: '1', toughness: '1' }),
  sc({ name: 'Thrasios, Triton Hero', mana_cost: '{G}{U}', cmc: 2, type_line: 'Legendary Creature — Merfolk Wizard', oracle_text: '{4}: Scry 1, then reveal the top card of your library. If it\'s a land card, put it onto the battlefield tapped. Otherwise, draw a card.\nPartner (You can have two commanders if both have partner.)', keywords: ['Partner'], colors: ['G', 'U'], color_identity: ['G', 'U'], power: '1', toughness: '3' }),
  sc({ name: 'Tymna the Weaver', mana_cost: '{1}{W}{B}', cmc: 3, type_line: 'Legendary Creature — Human Cleric', oracle_text: 'Lifelink\nAt the beginning of each of your postcombat main phases, you may pay X life, where X is the number of opponents that were dealt combat damage this turn. If you do, draw X cards.\nPartner (You can have two commanders if both have partner.)', keywords: ['Lifelink', 'Partner'], colors: ['W', 'B'], color_identity: ['W', 'B'], power: '2', toughness: '2' }),
  sc({ name: 'Pir, Imaginative Rascal', mana_cost: '{2}{G}', cmc: 3, type_line: 'Legendary Creature — Human', oracle_text: 'Partner with Toothy, Imaginary Friend (When this creature enters, target player may put Toothy into their hand from their library, then shuffle.)\nIf one or more counters would be put on a permanent your team controls, that many plus one of each of those kinds of counters are put on that permanent instead.', keywords: ['Partner with', 'Partner'], colors: ['G'], color_identity: ['G'], power: '1', toughness: '1' }),
  sc({ name: 'Toothy, Imaginary Friend', mana_cost: '{3}{U}', cmc: 4, type_line: 'Legendary Creature — Illusion', oracle_text: 'Partner with Pir, Imaginative Rascal (When this creature enters, target player may put Pir into their hand from their library, then shuffle.)\nWhenever you draw a card, put a +1/+1 counter on Toothy.\nWhen Toothy leaves the battlefield, draw a card for each +1/+1 counter on it.', keywords: ['Partner with', 'Partner'], colors: ['U'], color_identity: ['U'], power: '1', toughness: '1' }),
  sc({ name: 'Wilson, Refined Grizzly', mana_cost: '{1}{G}', cmc: 2, type_line: 'Legendary Creature — Bear Warrior', oracle_text: 'Vigilance, reach, trample\nWard {2}\nChoose a Background (You can have a Background as a second commander.)', keywords: ['Reach', 'Vigilance', 'Choose a background', 'Trample', 'Ward'], colors: ['G'], color_identity: ['G'], power: '2', toughness: '2' }),
  sc({ name: 'Raised by Giants', mana_cost: '{5}{G}', cmc: 6, type_line: 'Legendary Enchantment — Background', oracle_text: 'Commander creatures you own have base power and toughness 10/10 and are Giants in addition to their other types.', colors: ['G'], color_identity: ['G'] }),
  sc({ name: 'Criminal Past', mana_cost: '{3}{B}', cmc: 4, type_line: 'Legendary Enchantment — Background', oracle_text: 'Commander creatures you own have menace and "Whenever this creature attacks, you draw a card and you lose 1 life."', colors: ['B'], color_identity: ['B'] }),
  sc({ name: 'Joel, Resolute Survivor', mana_cost: '{3}{G}', cmc: 4, type_line: 'Legendary Creature — Human Survivor', oracle_text: 'Partner—Survivors (You can have two commanders if both have this ability.)\nMenace', keywords: ['Partner', 'Menace'], colors: ['G'], color_identity: ['G'], power: '4', toughness: '4' }),
  sc({ name: 'Ellie, Vengeful Hunter', mana_cost: '{1}{B}', cmc: 2, type_line: 'Legendary Creature — Human Survivor', oracle_text: 'Partner—Survivors (You can have two commanders if both have this ability.)', keywords: ['Partner'], colors: ['B'], color_identity: ['B'], power: '2', toughness: '2' }),
  sc({ name: 'Cecily, Haunted Mage', mana_cost: '{2}{U}{R}', cmc: 4, type_line: 'Legendary Creature — Human Wizard', oracle_text: 'Partner—Friends forever (You can have two commanders if both have this ability.)', keywords: ['Partner'], colors: ['U', 'R'], color_identity: ['U', 'R'], power: '2', toughness: '3' }),
  sc({ name: 'Bjorna, Nightfall Alchemist', mana_cost: '{U}{R}', cmc: 2, type_line: 'Legendary Creature — Human Wizard', oracle_text: 'Friends forever (You can have two commanders if both have friends forever.)', keywords: ['Friends forever'], colors: ['U', 'R'], color_identity: ['U', 'R'], power: '1', toughness: '3' }),
  sc({ name: 'Teferi, Temporal Archmage', mana_cost: '{4}{U}{U}', cmc: 6, type_line: 'Legendary Planeswalker — Teferi', oracle_text: '+1: Look at the top two cards of your library. Put one of them into your hand and the other on the bottom of your library.\n−1: Untap up to four target permanents.\n−10: You get an emblem with "You may activate loyalty abilities of planeswalkers you control on any player\'s turn any time you could cast an instant."\nTeferi, Temporal Archmage can be your commander.', colors: ['U'], color_identity: ['U'], loyalty: '5' }),
  sc({ name: 'Jace, the Mind Sculptor', mana_cost: '{2}{U}{U}', cmc: 4, type_line: 'Legendary Planeswalker — Jace', oracle_text: '+2: Look at the top card of target player\'s library. You may put that card on the bottom of that player\'s library.', colors: ['U'], color_identity: ['U'], loyalty: '3' }),
  // Due facce
  sc({
    name: 'Delver of Secrets // Insectile Aberration', layout: 'transform', oracle_id: 'oracle-delver', cmc: 1, colors: undefined, color_identity: ['U'],
    card_faces: [
      { name: 'Delver of Secrets', mana_cost: '{U}', type_line: 'Creature — Human Wizard', oracle_text: 'At the beginning of your upkeep, look at the top card of your library. You may reveal that card. If an instant or sorcery card is revealed this way, transform Delver of Secrets.', colors: ['U'], power: '1', toughness: '1' },
      { name: 'Insectile Aberration', mana_cost: '', type_line: 'Creature — Human Insect', oracle_text: 'Flying', colors: ['U'], power: '3', toughness: '2' },
    ],
  }),
];
