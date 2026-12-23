import { expect, it } from 'vitest';
// Ondata 32: Opposition Agent contro le ricerche più giocate, con i testi veri.
import { card, creature, table } from './harness.ts';
import { decide, perform, scriptFor } from '../src/index.ts';
const AG = creature('Opposition Agent', 3, 2, "Flash\nYou control your opponents while they're searching their libraries.\nWhile an opponent is searching their library, they exile each card they find. You may play those cards for as long as they remain exiled, and you may spend mana as though it were mana of any color to cast them.", { typeLine: 'Creature — Human Rogue' });
const L = (n: string, k: string) => card({ name: n, typeLine: `Basic Land — ${n}`, oracleText: `({T}: Add {${k}}.)` });
const S = (name: string, oracleText: string, o: any = {}) => ({ name, typeLine: 'Sorcery', oracleText, ...o });
const T: any[] = [
  S('Demonic Tutor', 'Search your library for a card, put that card into your hand, then shuffle.'),
  S('Vampiric Tutor', 'Search your library for a card, then shuffle and put that card on top. You lose 2 life.', { typeLine: 'Instant' }),
  S('Worldly Tutor', 'Search your library for a creature card, reveal it, then shuffle and put the card on top.', { typeLine: 'Instant' }),
  S('Cultivate', 'Search your library for up to two basic land cards, reveal those cards, put one onto the battlefield tapped and the other into your hand, then shuffle.'),
  S('Rampant Growth', 'Search your library for a basic land card, put that card onto the battlefield tapped, then shuffle.'),
  S('Farseek', 'Search your library for a Plains, Island, Swamp, or Mountain card, put it onto the battlefield tapped, then shuffle.'),
  S("Nature's Lore", 'Search your library for a Forest card, put that card onto the battlefield, then shuffle.'),
  S('Skyshroud Claim', 'Search your library for up to two Forest cards, put them onto the battlefield, then shuffle.'),
  S('Natural Order', 'As an additional cost to cast this spell, sacrifice a green creature.\nSearch your library for a green creature card, put it onto the battlefield, then shuffle.', { sac: true }),
  S('Crop Rotation', 'As an additional cost to cast this spell, sacrifice a land.\nSearch your library for a land card, put that card onto the battlefield, then shuffle.', { sac: true }),
  S('Gamble', 'Search your library for a card, put that card into your hand, discard a card at random, then shuffle.'),
  S('Entomb', 'Search your library for a card, put that card into your graveyard, then shuffle.', { typeLine: 'Instant' }),
  S('Buried Alive', 'Search your library for up to three creature cards, put them into your graveyard, then shuffle.'),
  S('Diabolic Intent', 'As an additional cost to cast this spell, sacrifice a creature.\nSearch your library for a card, put that card into your hand, then shuffle.', { sac: true }),
  S('Eladamri\'s Call', 'Search your library for a creature card, reveal that card, put it into your hand, then shuffle.', { typeLine: 'Instant' }),
  S('Boundless Realms', 'Search your library for up to X basic land cards, where X is the number of lands you control, put them onto the battlefield tapped, then shuffle.'),
  S('Tooth and Nail', 'Choose one —\n• Search your library for up to two creature cards, reveal them, put them into your hand, then shuffle.\n• Put up to two creature cards from your hand onto the battlefield.\nEntwine {2}', { mode: 0 }),
  S('Sakura-Tribe Elder', 'Sacrifice this creature: Search your library for a basic land card, put that card onto the battlefield tapped, then shuffle.', { typeLine: 'Creature — Snake Shaman', act: true, power: '1', toughness: '1' }),
  S('Fabled Passage', '{T}, Sacrifice this land: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle. Then if you control four or more lands, untap that land.', { typeLine: 'Land', act: true }),
  S('Misty Rainforest', '{T}, Pay 1 life, Sacrifice this land: Search your library for a Forest or Island card, put it onto the battlefield, then shuffle.', { typeLine: 'Land', act: true }),
  S('Fierce Empath', 'When this creature enters, you may search your library for a creature card with mana value 6 or greater, reveal it, put it into your hand, then shuffle.', { typeLine: 'Creature — Elf', power: '1', toughness: '1' }),
  S('Stoneforge Mystic', 'When this creature enters, you may search your library for an Equipment card, reveal it, put it into your hand, then shuffle.', { typeLine: 'Creature — Kor Artificer', power: '1', toughness: '2' }),
  S('Wood Elves', 'When this creature enters, search your library for a Forest card, put that card onto the battlefield, then shuffle.', { typeLine: 'Creature — Elf Scout', power: '1', toughness: '1' }),
  S('Solemn Simulacrum', 'When this creature enters, you may search your library for a basic land card, put that card onto the battlefield tapped, then shuffle.\nWhen this creature dies, you may draw a card.', { typeLine: 'Artifact Creature — Golem', power: '2', toughness: '2' }),
  S('Trinket Mage', 'When this creature enters, you may search your library for an artifact card with mana value 1 or less, reveal that card, put it into your hand, then shuffle.', { typeLine: 'Creature — Human Wizard', power: '2', toughness: '2' }),
  S('Knight of the White Orchid', 'First strike\nWhen this creature enters, if an opponent controls more lands than you, you may search your library for a Plains card, put it onto the battlefield, then shuffle.', { typeLine: 'Creature — Human Knight', power: '2', toughness: '2' }),
  S('Birthing Pod', "{1}, {T}, Sacrifice a creature: Search your library for a creature card with mana value equal to 1 plus the sacrificed creature's mana value, put that card onto the battlefield, then shuffle. Activate only as a sorcery.", { typeLine: 'Artifact', act: true }),
  S('Chord of Calling', 'Search your library for a creature card with mana value X or less, put it onto the battlefield, then shuffle.', { manaCost: '{X}', x: 3, typeLine: 'Instant' }),
  S('Finale of Devastation', 'Search your library and/or graveyard for a creature card with mana value X or less and put it onto the battlefield. If you search your library this way, shuffle. If X is 10 or more, creatures you control get +X/+X and gain haste until end of turn.', { manaCost: '{X}', x: 3 }),
  S("Assassin's Trophy", 'Destroy target permanent an opponent controls. Its controller may search their library for a basic land card, put it onto the battlefield, then shuffle.', { typeLine: 'Instant', trophy: true }),
  S('Mystical Tutor', 'Search your library for an instant or sorcery card, reveal it, then shuffle and put that card on top.', { typeLine: 'Instant' }),
  S('Enlightened Tutor', 'Search your library for an artifact or enchantment card, reveal it, then shuffle and put that card on top.', { typeLine: 'Instant' }),
  S('Eldritch Evolution', "As an additional cost to cast this spell, sacrifice a creature.\nSearch your library for a creature card with mana value X or less, where X is 2 plus the sacrificed creature's mana value. Put that card onto the battlefield, then shuffle. Exile Eldritch Evolution.", { sac: true }),
  S('Tempt with Discovery', 'Tempting offer — Search your library for a land card and put it onto the battlefield. Each opponent may search their library for a land card and put it onto the battlefield. For each opponent who searches a library this way, search your library for a land card and put it onto the battlefield. Then each player who searched a library this way shuffles.'),
  S('Squadron Hawk', 'Flying\nWhen this creature enters, you may search your library for up to three cards named Squadron Hawk, reveal them, put them into your hand, then shuffle.', { typeLine: 'Creature — Bird', power: '1', toughness: '1' }),
  S("Green Sun's Zenith", "Search your library for a green creature card with mana value X or less, put it onto the battlefield, then shuffle. Shuffle ~ into its owner's library.", { manaCost: '{X}', x: 3 }),
  S('Myriad Landscape', 'This land enters tapped.\n{T}: Add {C}.\n{2}, {T}, Sacrifice this land: Search your library for up to two basic land cards that share a land type, put them onto the battlefield tapped, then shuffle.', { typeLine: 'Land', act: true }),
];
it('Opposition Agent guida ogni ricerca avversaria e le carte trovate vanno in esilio', () => {
  for (const c0 of T) {
    const { x, sac, mode, act, trophy, ...c } = c0;
      const t = table();
      const me = trophy ? 1 : 0;
      t.field(AG, trophy ? 0 : 1);
      const lib = [L('Forest', 'G'), L('Forest', 'G'), L('Plains', 'W'), L('Island', 'U'), creature('Verde', 2, 2, '', { colors: ['G'], manaCost: '{1}{G}', cmc: 3 }), creature('Verde2', 2, 2, '', { colors: ['G'], manaCost: '{1}{G}', cmc: 1 }), creature('Grosso', 7, 7, '', { cmc: 7, colors: ['G'] }), card({ name: 'Spada', typeLine: 'Artifact — Equipment', oracleText: 'Equip {1}', cmc: 1 }), card({ name: 'Lampo', typeLine: 'Instant', oracleText: 'Draw a card.', cmc: 1 })];
      t.g.players[me].library.length = 0; for (const y of [...lib, creature('Squadron Hawk', 1, 1)]) t.top(y, me);
      for (let i = 0; i < 6; i++) t.field(L('Swamp', 'B'), 0); for (let i = 0; i < 8; i++) t.field(L('Swamp', 'B'), 1);
      const s = t.field(creature('Sacro', 1, 1, '', { colors: ['G'], cmc: 2, manaCost: '{1}{G}' }));
      const land = t.g.battlefield.find((y) => y.controller === 0 && /Land/.test(y.obj.card.typeLine))!.obj;
      const k = card(c); const un = scriptFor(k).unsupported.length;
      const tgt = trophy ? [{ kind: 'perm', id: t.g.battlefield.find((y) => y.controller === 1 && /Land/.test(y.obj.card.typeLine))!.obj.id }] : [];
      if (act) { const o = t.field(k); perform(t.g, 0, { type: 'activate', perm: o.id, ability: 0, targets: [], ...(c.name === 'Birthing Pod' && { choose: [s.id] }) } as any); }
      else t.cast(t.hand(k), { targets: tgt, noResolve: true, ...(x && { x }), ...(mode !== undefined && { mode }), ...(sac && { sacrifice: c.name === 'Crop Rotation' ? land.id : s.id }) } as any);
      for (let i = 0; i < 60 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
      expect(un, c.name).toBe(0);
      expect(t.g.log.some((l) => /controlla la ricerca/.test(l.text)), c.name).toBe(true);
      expect(t.exileNames(me).length, c.name).toBeGreaterThan(0);
      expect(t.handNames(me), c.name).toEqual([]);
  }
});
