import { describe, expect, it } from 'vitest';
import { castableCards, costOf, decide, findPerm, hasKw, perform, playableLands, power, scriptFor, toughness, activatableAbilities, graveReturnable, faceOptions15, impulseCards10, type CardObject } from '../src/index.ts';
import { shown32 } from '../src/mechanics/w32-a2.ts';
import { upkeepStep } from '../src/game.ts';
import { note } from '../src/mechanics/turn-log.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 32, gruppo a: controllo degli altri, carte giocate da zone insolite, Karn che ricomincia la partita.

type C = Parameters<typeof scriptFor>[0];
const leg = (name: string, sub: string, manaCost: string, cmc: number, p: number, t: number, oracleText: string, extra: Partial<C> = {}) => creature(name, p, t, oracleText, { typeLine: `Legendary Creature — ${sub}`, manaCost, cmc, ...extra });
const two = (name: string, typeLine: string, manaCost: string, cmc: number, oracleText: string, p: string, t: string, b: { name: string; typeLine: string; manaCost: string; oracleText: string }): C =>
  ({ ...card({ name: `${name} // ${b.name}`, typeLine: `${typeLine} // ${b.typeLine}`, oracleText: `${oracleText}\n${b.oracleText}`, manaCost, cmc, power: p, toughness: t, layout: 'adventure' } as never), faces: [{ name, typeLine, manaCost, oracleText, power: p, toughness: t }, b] }) as never;

export const CARDS: Record<string, C> = {
  agent: creature('Opposition Agent', 3, 2, "Flash\nYou control your opponents while they're searching their libraries.\nWhile an opponent is searching their library, they exile each card they find. You may play those cards for as long as they remain exiled, and you may spend mana as though it were mana of any color to cast them.", { typeLine: 'Creature — Human Rogue', manaCost: '{2}{B}', cmc: 3, colors: ['B'] }),
  xan: leg('Xanathar, Guild Kingpin', 'Beholder', '{4}{U}{B}', 6, 5, 6, "At the beginning of your upkeep, choose target opponent. Until end of turn, that player can't cast spells, you may look at the top card of their library any time, you may play the top card of their library, and you may spend mana as though it were mana of any color to cast spells this way."),
  sen: { ...leg('Sen Triplets', 'Human Wizard', '{2}{W}{U}{B}', 5, 3, 3, "At the beginning of your upkeep, choose target opponent. This turn, that player can't cast spells or activate abilities and plays with their hand revealed. You may play lands and cast spells from that player's hand this turn."), typeLine: 'Legendary Artifact Creature — Human Wizard' } as C,
  cruel: spell("Choose target player and another target player. The first player controls the second player during the second player's next turn, and the second player controls the first player during the first player's next turn.", 'Cruel Entertainment', false, { manaCost: '{6}{B}', cmc: 7 }),
  word: spell("Look at target opponent's hand and choose a card from it. You control that player until Word of Command finishes resolving. The player plays that card if able. While doing so, the player can activate mana abilities only if they're from lands that player controls and only if mana they produce is spent to activate other mana abilities of lands the player controls and/or to play that card. If the chosen card is cast as a spell, you control the player while that spell is resolving.", 'Word of Command', true, { manaCost: '{B}{B}', cmc: 2 }),
  dom: card({ name: 'The Dominion Bracelet', typeLine: 'Legendary Artifact — Equipment', manaCost: '{2}', cmc: 2, oracleText: 'Equipped creature gets +1/+1 and has "{15}, Exile The Dominion Bracelet: You control target opponent during their next turn. This ability costs {X} less to activate, where X is this creature\'s power. Activate only as a sorcery." (You see all cards that player could see and make all decisions for them.)\nEquip {1}' }),
  coram: leg('Coram, the Undertaker', 'Human Warrior', '{1}{B}{R}{G}', 4, 2, 2, 'Coram gets +X/+0, where X is the greatest power among creature cards in all graveyards.\nWhenever Coram attacks, each player mills a card.\nDuring each of your turns, you may play a land and cast a spell from among cards in graveyards that were put there from libraries this turn.'),
  osteo: creature('Osteomancer Adept', 2, 2, "Deathtouch\n{T}: Until end of turn, you may cast creature spells from your graveyard by foraging in addition to paying their other costs. If you cast a spell this way, that creature enters with a finality counter on it. (To forage, exile three cards from your graveyard or sacrifice a Food. If a creature with a finality counter on it would die, exile it instead.)", { typeLine: 'Creature — Squirrel Warlock', manaCost: '{1}{B}' }),
  locke: leg('Locke, Treasure Hunter', 'Human Rogue', '{1}{R}', 2, 2, 3, "Locke can't be blocked by creatures with greater power.\nMug — Whenever Locke attacks, each player mills a card. If a land card was milled this way, create a Treasure token. Until end of turn, you may cast a spell from among those cards."),
  trance: spell("Other players can't play lands or cast spells from their graveyards this turn. You may play lands and cast spells from other players' graveyards this turn as though those cards were in your graveyard.", "Shaman's Trance", true, { manaCost: '{2}{R}', cmc: 3 }),
  aperture: card({ name: 'Temporal Aperture', typeLine: 'Artifact', manaCost: '{2}', cmc: 2, oracleText: '{5}, {T}: Shuffle your library, then reveal the top card. Until end of turn, for as long as that card remains on top of your library, play with the top card of your library revealed and you may play that card without paying its mana cost. (If it has X in its mana cost, X is 0.)' }),
  five: spell('Exile the top ten cards of your library. You may cast spells with exactly three colors from among them this turn. Add {W}{W}{U}{U}{B}{B}{R}{R}{G}{G}. Spend this mana only to cast spells with exactly three colors.', 'Meeting of the Five', false, { manaCost: '{3}{W}{U}{B}{R}{G}', cmc: 8, colors: ['W', 'U', 'B', 'R', 'G'] }),
  hama: leg('Hama, the Bloodbender', 'Human Warlock', '{2}{U/B}{U/B}{U/B}', 5, 3, 3, "When Hama enters, target opponent mills three cards. Exile up to one noncreature, nonland card from that player's graveyard. For as long as you control Hama, you may cast the exiled card during your turn by waterbending {X} rather than paying its mana cost, where X is its mana value. (While paying a waterbend cost, you can tap your artifacts and creatures to help. Each one pays for {1}.)"),
  moss: two('Mosswood Dreadknight', 'Creature — Human Knight', '{1}{G}', 2, 'Trample\nWhen Mosswood Dreadknight dies, you may cast it from your graveyard as an Adventure until the end of your next turn.', '3', '2', { name: 'Dread Whispers', typeLine: 'Sorcery — Adventure', manaCost: '{1}{B}', oracleText: 'You draw a card and you lose 1 life. (Then exile this card. You may cast the creature later from exile.)' }),
  hild: two('Hildibrand Manderville', 'Legendary Creature — Human Detective', '{2}{W}', 3, 'Creature tokens you control get +1/+1.\nWhen Hildibrand Manderville dies, you may cast it from your graveyard as an Adventure until the end of your next turn.', '2', '2', { name: "Gentleman's Rise", typeLine: 'Instant — Adventure', manaCost: '{2}{B}', oracleText: 'Create a 2/2 black Zombie creature token. (Then exile this card. You may cast the creature later from exile.)' }),
  scotty: leg('Scotty, Miracle Worker', 'Human Artificer', '{2}{U}{R}', 4, 2, 4, "During your main phase, each card in your graveyard has beam me up. The beam me up cost is equal to that spell's mana cost. Scotty can't be beamed up to cast a spell this way. (Only instant and sorcery spells can be cast this way. As an additional cost to cast it, return another creature you control to its owner's hand. Then exile the spell.)"),
  q: leg('Q, Stacking the Deck', 'God', '{3}{U}{R}', 5, 4, 4, 'When Q enters, shuffle your library, then exile cards from the top of your library until you exile a nonland card. That nonland card gains "Exile a card from your hand: Create a copy of this card. You may cast the copy. Activate only during your turn and only if this card is exiled."'),
  blood: creature('Marshland Bloodcaster', 3, 5, "Flying\n{1}{B}, {T}: Rather than pay the mana cost of the next spell you cast this turn, you may pay life equal to that spell's mana value.", { typeLine: 'Creature — Vampire Warlock', manaCost: '{4}{B}', cmc: 5 }),
  guile: creature('Guile', 6, 6, "Guile can't be blocked except by three or more creatures.\nIf a spell or ability you control would counter a spell, instead exile that spell and you may play that card without paying its mana cost.\nWhen Guile is put into a graveyard from anywhere, shuffle it into its owner's library.", { typeLine: 'Creature — Elemental Incarnation', manaCost: '{3}{U}{U}{U}', cmc: 6 }),
  volute: card({ name: 'Spellweaver Volute', typeLine: 'Enchantment — Aura', manaCost: '{3}{U}{U}', cmc: 5, oracleText: 'Enchant instant card in a graveyard\nWhenever you cast a sorcery spell, copy the enchanted instant card. You may cast the copy without paying its mana cost. If you do, exile the enchanted card and attach Spellweaver Volute to another instant card in a graveyard.' }),
  mask: card({ name: 'Illusionary Mask', typeLine: 'Artifact', manaCost: '{2}', cmc: 2, oracleText: "{X}: You may choose a creature card in your hand whose mana cost could be paid by some amount of, or all of, the mana you spent on {X}. If you do, you may cast that card face down as a 2/2 creature spell without paying its mana cost. If the creature that spell becomes as it resolves has not been turned face up and would assign or deal damage, be dealt damage, or become tapped, instead it's turned face up and assigns or deals damage, is dealt damage, or becomes tapped. Activate only as a sorcery." }),
  etrata: leg('Etrata, Deadly Fugitive', 'Vampire Assassin', '{1}{U}{B}', 3, 1, 4, "Deathtouch\nFace-down creatures you control have \"{2}{U}{B}: Turn this creature face up. If you can't, exile it, then you may cast the exiled card without paying its mana cost.\"\nWhenever an Assassin you control deals combat damage to an opponent, cloak the top card of that player's library."),
  karn: card({ name: 'Karn Liberated', typeLine: 'Legendary Planeswalker — Karn', manaCost: '{7}', cmc: 7, loyalty: '6', oracleText: '+4: Target player exiles a card from their hand.\n−3: Exile target permanent.\n−14: Restart the game, leaving in exile all non-Aura permanent cards exiled with Karn Liberated. Then put those cards onto the battlefield under your control.' } as never),
  story: card({ name: 'Storybook Ride', typeLine: 'Artifact — Attraction', oracleText: "Visit — Exile the top X cards of your library, where X is the number of Attractions you've visited this turn. You may play those cards this turn. At the beginning of the next end step, if any of those cards remain exiled, put them on the bottom of your library in any order." }),
  riku: leg('Riku of Many Paths', 'Human Wizard', '{1}{G}{U}{R}', 4, 3, 3, 'Whenever you cast a modal spell, choose up to X, where X is the number of times you chose a mode for that spell —\n• Exile the top card of your library. Until the end of your next turn, you may play it.\n• Put a +1/+1 counter on Riku of Many Paths. It gains trample until end of turn.\n• Create a 1/1 blue Bird creature token with flying.'),
};

const K = CARDS;
const land = (name: string, m: string) => card({ name, typeLine: 'Land', oracleText: `{T}: Add {${m}}.` });
const rainbow = card({ name: 'Arcobaleno', typeLine: 'Land', oracleText: '{T}: Add one mana of any color.' });
const bear = creature('Orso', 2, 2, '', { manaCost: '{1}{G}', colors: ['G'] });
const big = creature('Gigante', 5, 5, '', { manaCost: '{4}{G}', cmc: 5, colors: ['G'] });
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { manaCost: '{R}', cmc: 1, colors: ['R'] });
const draw3 = spell('Draw three cards.', 'Pesca', false, { manaCost: '{2}{U}', cmc: 3, colors: ['U'] });
const P = (id: number) => ({ kind: 'player' as const, id });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const put = (t: Table, c: C, owner = 0): CardObject => { const x = t.field(c, owner); const l = Number((c as { loyalty?: string }).loyalty); if (l) t.perm(x).loyalty = l; return x; };
const mana = (t: Table, n: number, p = 0, c = rainbow) => { t.fieldN(c, n, p); };
const noCmd = (t: Table) => { for (const p of t.g.players) p.commandZone = []; };
const settle = (t: Table) => { for (let i = 0; i < 80 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
const step = (t: Table) => perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
/** Il mantenimento di un giocatore, fino alla sua fase principale. */
const upkeep = (t: Table, p = 0) => { t.g.active = t.g.waitingFor = p; upkeepStep(t.g, p); settle(t); t.g.step = 'main1'; t.g.waitingFor = p; };
const answer = (t: Table, i: number | number[], p = 0) => { perform(t.g, p, { type: 'resolve', pick: Array.isArray(i) ? i : [i] }); t.resolve(); };
const has = (l: CardObject[], o: CardObject) => l.includes(o);
/** Gli avversari non reagiscono: niente comandanti e niente in mano. */
const quiet = (t: Table) => { noCmd(t); };

describe('ondata 32 a: lettura', () => {
  for (const c of Object.values(K)) it(c.name, () => { const s = scriptFor(c); expect(s.unsupported).toEqual([]); expect(s.fullySupported).toBe(true); });
});

describe('ondata 32 a: giocare le carte degli altri', () => {
  const tutor = spell('Search your library for a creature card, reveal it, put it into your hand, then shuffle.', 'Cerca', false, { manaCost: '{G}', cmc: 1 });
  cardTest('Opposition Agent', "la carta trovata dall'avversario va in esilio e la gioca chi ha l'Agente, con mana di qualsiasi colore", (t) => {
    quiet(t); put(t, K.agent); mana(t, 5, 0, land('Palude', 'B')); mana(t, 1, 1);
    const g = t.top(big, 1);
    t.g.active = t.g.waitingFor = 1;
    t.cast(tutor, { by: 1 }); settle(t);
    expect(t.handNames(1)).toEqual([]);
    expect(t.exileNames(1)).toEqual(['Gigante']);
    t.g.active = t.g.waitingFor = 0;
    expect(has(castableCards(t.g, 0), g)).toBe(true);
    t.g.waitingFor = 1; expect(has(castableCards(t.g, 1), g)).toBe(false); t.g.waitingFor = 0;
    t.cast(g, { by: 0 }); settle(t);
    expect(t.perm(g).controller).toBe(0);
    expect(g.owner).toBe(1);
  });
  cardTest('Opposition Agent', 'la persona sceglie che cosa trova; chi la controlla cerca normalmente', (t) => {
    quiet(t); put(t, K.agent); mana(t, 1); mana(t, 1, 1);
    t.top(big, 1); const b = t.top(bear, 1); const mine = t.top(big, 0);
    t.g.active = t.g.waitingFor = 1;
    t.cast(tutor, { by: 1 });
    t.pickId('agent32', b.id);
    expect(t.exileNames(1)).toEqual(['Orso']);
    settle(t); t.g.active = t.g.waitingFor = 0;
    t.cast(tutor); const ch = t.choice(); expect(ch && ch.kind === 'opt' && ch.why === 'agent32').toBeFalsy();
    if (ch) answer(t, mine.id);
    expect(t.exileNames(0)).toEqual([]);
  }, { human: true });
  cardTest('Xanathar, Guild Kingpin', 'gioca dalla cima del grimorio altrui (e l\'altro non lancia)', (t) => {
    quiet(t); put(t, K.xan); mana(t, 6, 0, land('Palude', 'B')); mana(t, 3, 1);
    for (const q of [1, 2, 3]) { t.top(big, q); t.top(land('Bosco', 'G'), q); }
    const h = t.hand(bolt, 1), h2 = t.hand(bolt, 2), h3 = t.hand(bolt, 3);
    void h; void h2; void h3;
    upkeep(t);
    const s = shown32(t.g, 0, () => false);
    expect(s).toHaveLength(1);
    const q = s[0].owner;
    expect(has(playableLands(t.g, 0), s[0])).toBe(true);
    perform(t.g, 0, { type: 'playLand', card: s[0].id });
    expect(t.perm(s[0]).controller).toBe(0);
    const g = t.g.players[q].library[0];
    expect(g.card.name).toBe('Gigante');
    expect(has(castableCards(t.g, 0), g)).toBe(true);
    expect(costOf(t.g, g).generic).toBe(5);
    t.cast(g, { by: 0, noResolve: true });
    expect(t.g.waitingFor).not.toBe(q);
    settle(t);
    expect(t.perm(g).controller).toBe(0);
    expect(t.g.players[q].library).toHaveLength(33);
  });
  cardTest('Sen Triplets', 'gioca terre e magie dalla mano altrui; le abilità del bersaglio sono ferme', (t) => {
    quiet(t); put(t, K.sen); mana(t, 5);
    const l = t.hand(land('Bosco', 'G'), 1), b = t.hand(bear, 1), f = t.hand(bolt, 1);
    const ping = put(t, creature('Pizzica', 1, 1, '{T}: ~ deals 1 damage to any target.'), 1);
    t.g.players[2].lost = t.g.players[3].lost = true;
    upkeep(t);
    expect(shown32(t.g, 0, () => false).map((o) => o.id).sort()).toEqual([l.id, b.id, f.id].sort());
    t.g.waitingFor = 1; expect(activatableAbilities(t.g, 1, t.perm(ping))).toHaveLength(0); t.g.waitingFor = 0;
    perform(t.g, 0, { type: 'playLand', card: l.id });
    t.cast(b, { by: 0 });
    expect(t.perm(b).controller).toBe(0);
    t.cast(f, { by: 0, targets: [P(1)] });
    expect(t.life(1)).toBe(37);
    expect(t.graveNames(1)).toEqual(['Fulmine']);
    expect(t.handNames(1)).toEqual([]);
    // Nel turno dopo il permesso non c'è più.
    const x = t.hand(bolt, 1); t.g.turn++;
    expect(has(castableCards(t.g, 0), x)).toBe(false);
  });
  cardTest("Shaman's Trance", 'usa il flashback degli altri e blocca i loro cimiteri', (t) => {
    quiet(t); mana(t, 6);
    const fb = spell('Draw two cards.\nFlashback {1}{U}', 'Ritorno', false, { manaCost: '{1}{U}', cmc: 2, colors: ['U'] });
    const theirs = t.grave(fb, 1), plain = t.grave(draw3, 1); mana(t, 3, 1);
    t.cast(K.trance); settle(t);
    expect(has(castableCards(t.g, 0), theirs)).toBe(true);
    expect(has(castableCards(t.g, 0), plain)).toBe(false);
    t.cast(theirs, { by: 0 }); settle(t);
    expect(t.g.players[0].hand).toHaveLength(2);
    expect(t.exileNames(1)).toEqual(['Ritorno']);
    const again = t.grave(fb, 1);
    t.g.active = t.g.waitingFor = 1; expect(has(castableCards(t.g, 1), again)).toBe(false);
    t.g.turn++; expect(has(castableCards(t.g, 1), again)).toBe(true);
  });
  cardTest('Coram, the Undertaker', 'una terra e una magia per turno fra le carte macinate', (t) => {
    quiet(t); const c = put(t, K.coram); mana(t, 6); t.g.players[2].lost = t.g.players[3].lost = true;
    const a = t.top(bear, 0), b = t.top(big, 1), old = t.grave(bear, 1); void old;
    t.g.step = 'attack';
    perform(t.g, 0, { type: 'declareAttackers', attacks: [{ attacker: c.id, defender: 1 }] }); settle(t);
    
    for (let i = 0; i < 20 && String(t.g.step) !== 'main2'; i++) step(t);
    t.g.step = 'main2'; t.g.waitingFor = 0;
    expect(t.graveNames(1)).toContain('Gigante');
    expect(power(t.perm(c))).toBe(7);
    const l = castableCards(t.g, 0);
    expect([has(l, a), has(l, b), has(l, old)]).toEqual([true, true, false]);
    t.cast(b, { by: 0 }); settle(t);
    expect(t.perm(b).controller).toBe(0);
    expect(has(castableCards(t.g, 0), a)).toBe(false);
  });
  cardTest('Locke, Treasure Hunter', 'tutti macinano, un Tesoro per la terra, una sola magia da lì', (t) => {
    quiet(t); const c = put(t, K.locke); mana(t, 6);
    const a = t.top(bolt, 1), b = t.top(bolt, 2);
    t.g.step = 'attack';
    perform(t.g, 0, { type: 'declareAttackers', attacks: [{ attacker: c.id, defender: 3 }] });
    t.resolve();
    expect(t.fieldNames(0)).toContain('Tesoro (pedina)');
    t.g.step = 'main2'; t.g.waitingFor = 0; t.g.stack = [];
    expect([has(castableCards(t.g, 0), a), has(castableCards(t.g, 0), b)]).toEqual([true, true]);
    t.cast(a, { by: 0, targets: [P(2)] });
    expect(t.life(2)).toBe(37);
    expect(t.graveNames(1)).toContain('Fulmine');
    expect(has(castableCards(t.g, 0), b)).toBe(false);
  });
  cardTest('Hama, the Bloodbender', 'lancia la carta esiliata TAPpando creature, solo nel proprio turno e finché resta', (t) => {
    quiet(t); mana(t, 5); t.g.players[2].lost = t.g.players[3].lost = true;
    const d = t.top(draw3, 1); t.top(bear, 1); t.top(bear, 1);
    const h = t.cast(K.hama, { noResolve: true }); settle(t);
    expect(t.exileNames(1)).toEqual(['Pesca']);
    expect(t.graveNames(1)).toHaveLength(2);
    expect(has(castableCards(t.g, 0), d)).toBe(false);
    for (let i = 0; i < 3; i++) t.field(bear);
    expect(costOf(t.g, d)).toMatchObject({ generic: 3, pips: [] });
    expect(has(castableCards(t.g, 0), d)).toBe(true);
    t.g.active = 1; t.g.waitingFor = 0; t.g.stack = []; expect(has(castableCards(t.g, 0), d)).toBe(false); t.g.active = 0;
    const n = t.g.players[0].hand.length;
    t.cast(d, { by: 0 });
    expect(t.g.players[0].hand).toHaveLength(n + 3);
    expect(t.graveNames(1)).toContain('Pesca');
    void h;
  });
  cardTest('Hama, the Bloodbender', 'senza Hama il permesso finisce', (t) => {
    quiet(t); mana(t, 8); t.g.players[2].lost = t.g.players[3].lost = true;
    const d = t.top(draw3, 1); const h = t.cast(K.hama, { noResolve: true }); settle(t);
    expect(has(castableCards(t.g, 0), d)).toBe(true);
    t.g.battlefield = t.g.battlefield.filter((x) => x.obj !== h);
    expect(has(castableCards(t.g, 0), d)).toBe(false);
  });
  cardTest('Temporal Aperture', 'gioca gratis la carta rivelata finché resta in cima', (t) => {
    quiet(t); const a = put(t, K.aperture); mana(t, 5);
    t.g.players[0].library = []; const c = t.top(big, 0);
    t.activate(a); settle(t);
    expect(has(castableCards(t.g, 0), c)).toBe(true);
    const over = t.top(bear, 0); expect(castableCards(t.g, 0)).toEqual([]); t.g.players[0].library = t.g.players[0].library.filter((o) => o !== over);
    t.cast(c, { by: 0 });
    expect(t.onField(c)).toBe(true);
  });
  cardTest('Temporal Aperture', 'X vale 0', (t) => {
    quiet(t); const a = put(t, K.aperture); mana(t, 9);
    t.g.players[0].library = []; const c = t.top(spell('~ deals X damage to any target.', 'Palla', false, { manaCost: '{X}{R}', cmc: 1 }), 0);
    t.activate(a); settle(t);
    expect(() => t.cast(c, { by: 0, x: 4, targets: [P(1)] })).toThrow();
    t.cast(c, { by: 0, x: 0, targets: [P(1)] });
    expect(t.life(1)).toBe(40);
  });
  cardTest('Osteomancer Adept', 'creature dal cimitero foraggiando, con segnalino finalità', (t) => {
    quiet(t); const a = put(t, K.osteo); mana(t, 2);
    const b = t.grave(bear); t.grave(draw3); t.grave(draw3);
    t.activate(a); settle(t);
    expect(has(castableCards(t.g, 0), b)).toBe(false);
    t.grave(draw3);
    expect(has(castableCards(t.g, 0), b)).toBe(true);
    t.cast(b, { by: 0 }); settle(t);
    expect(t.perm(b).named?.finality).toBe(1);
    expect(t.exileNames(0)).toHaveLength(3);
  });
  cardTest('Meeting of the Five', 'solo magie di tre colori esatti, col mana vincolato', (t) => {
    quiet(t); mana(t, 8);
    const tri = creature('Trio', 4, 4, '', { manaCost: '{1}{W}{U}{B}', cmc: 4, colors: ['W', 'U', 'B'] });
    const a = t.top(tri), b = t.top(bear), h = t.hand(bear);
    t.cast(K.five); settle(t);
    expect(t.g.players[0].exile).toHaveLength(10);
    expect(t.g.players[0].manaPool).toHaveLength(10);
    const l = castableCards(t.g, 0);
    expect([has(l, a), has(l, b), has(l, h)]).toEqual([true, false, false]);
    t.cast(a, { by: 0 });
    expect(t.onField(a)).toBe(true);
    expect(t.g.players[0].manaPool).toHaveLength(6);
  });
});

describe('ondata 32 a: dal cimitero e dall\'esilio', () => {
  const kill = spell('Destroy target creature.', 'Uccidi', true, { manaCost: '{B}', cmc: 1 });
  for (const [c, face, ok] of [[K.moss, 1, (t: Table) => t.g.players[0].hand.length === 1], [K.hild, 1, (t: Table) => t.tokens(0).length === 1]] as [C, number, (t: Table) => boolean][]) cardTest(c.name, "morendo si lancia come Avventura dal cimitero fino alla fine del prossimo turno, poi la creatura dall'esilio", (t) => {
    quiet(t); mana(t, 8);
    const m = put(t, c);
    const f0 = t.grave(c);
    t.cast(kill, { targets: [perm(m)] }); settle(t);
    const f = faceOptions15(t.g, 0);
    expect(f.map((x) => x.obj)).toEqual([m]); void f0;
    expect(has(castableCards(t.g, 0), m)).toBe(false);
    t.g.turn += 1; t.g.active = 1; expect(faceOptions15(t.g, 0)).toHaveLength(0); t.g.turn -= 1; t.g.active = 0;
    perform(t.g, 0, { type: 'cast', card: m.id, face15: face, targets: [] }); settle(t);
    expect(ok(t)).toBe(true);
    expect(t.g.players[0].exile).toContain(m);
    expect(has(castableCards(t.g, 0), m)).toBe(true);
    t.cast(m, { by: 0 }); expect(t.onField(m)).toBe(true);
  });
  cardTest('Mosswood Dreadknight // Dread Whispers', 'il permesso scade dopo il tuo prossimo turno', (t) => {
    quiet(t); mana(t, 8); for (const p of t.g.players) p.isHuman = false;
    const m = put(t, K.moss); t.cast(kill, { targets: [perm(m)] }); settle(t);
    const turn = () => { const n = t.g.turn; for (let i = 0; i < 200 && t.g.turn === n; i++) { if (t.g.stack.length) step(t); else if (t.g.step === 'main1' || t.g.step === 'main2') perform(t.g, t.g.waitingFor, { type: 'endTurn' }); else step(t); } };
    for (let i = 0; i < 4; i++) turn();
    expect(t.g.active).toBe(0); settle(t); t.g.step = 'main1'; t.g.waitingFor = 0; t.g.players[0].hand = [];
    expect(faceOptions15(t.g, 0)).toHaveLength(1);
    for (let i = 0; i < 4; i++) turn();
    settle(t); t.g.step = 'main1'; t.g.waitingFor = 0; t.g.players[0].hand = [];
    expect(faceOptions15(t.g, 0)).toHaveLength(0);
  });
  cardTest('Scotty, Miracle Worker', 'istantanei e stregonerie dal cimitero rimettendo in mano un\'altra creatura, poi in esilio', (t) => {
    quiet(t); mana(t, 6); const s = put(t, K.scotty); const d = t.grave(draw3);
    expect(has(castableCards(t.g, 0), d)).toBe(false);
    const b = t.field(bear);
    expect(has(castableCards(t.g, 0), d)).toBe(true);
    t.cast(d, { by: 0 }); settle(t);
    expect(t.onField(s)).toBe(true); expect(t.onField(b)).toBe(false);
    expect(t.handNames(0)).toHaveLength(4);
    expect(t.exileNames(0)).toEqual(['Pesca']);
    t.g.step = 'attack'; t.field(bear); expect(has(castableCards(t.g, 0), t.grave(bolt))).toBe(false);
  });
  cardTest('Q, Stacking the Deck', 'la carta esiliata si copia esiliando una carta dalla mano', (t) => {
    quiet(t); mana(t, 5); t.g.players[0].library = []; t.top(land('Isola', 'U')); const d = t.top(draw3);
    t.cast(K.q); settle(t);
    const x = t.g.players[0].exile.find((o) => o.id === d.id)!;
    expect(x).toBeTruthy();
    mana(t, 3); expect(has(graveReturnable(t.g, 0), x)).toBe(false);
    for (let i = 0; i < 5; i++) t.top(bear);
    t.hand(bear);
    expect(has(graveReturnable(t.g, 0), x)).toBe(true);
    t.g.active = 1; expect(has(graveReturnable(t.g, 0), x)).toBe(false); t.g.active = 0;
    perform(t.g, 0, { type: 'graveReturn', card: x.id } as never); settle(t);
    expect(t.g.players[0].hand).toHaveLength(3);
    expect(t.g.players[0].exile).toContain(x);
    // Fuori dall'esilio torna la carta di prima.
    t.g.players[0].exile = t.g.players[0].exile.filter((o) => o !== x); t.g.players[0].hand.push(x); mana(t, 1); t.cast(bolt, { targets: [P(1)] });
    expect(x.card.oracleText).toBe('Draw three cards.');
  });
  cardTest('Storybook Ride', 'esilia tante carte quante attrazioni visitate; a fine turno in fondo', (t) => {
    quiet(t); t.top(bear); const s = put(t, K.story); void s;
    expect(scriptFor(K.story).triggers).toHaveLength(1);
    const e = scriptFor(K.story).triggers[0].effects;
    t.g.stack.push({ id: t.g.nextId++, kind: 'trigger', source: s, controller: 0, effects: e, text: 'visita' });
    t.resolve(); expect(t.exileNames(0)).toHaveLength(0);
    // La stanza si innesca da sola con la visita (la seconda di questo turno).
    note(t.g, { e: 'visit31', p: 0, o: 9999 }); note(t.g, { e: 'visit31', p: 0, o: s.id });
    t.resolve();
    expect(t.exileNames(0)).toHaveLength(2);
    mana(t, 2); expect(castableCards(t.g, 0).map((o) => o.card.name)).toEqual(['Orso']);
    const n = t.g.turn; for (let i = 0; i < 60 && t.g.turn === n; i++) { if (t.g.step === 'main1' || t.g.step === 'main2') { if (t.g.stack.length) step(t); else perform(t.g, 0, { type: 'endTurn' }); } else step(t); }
    expect(t.exileNames(0)).toHaveLength(0);
    expect(t.g.players[0].library.slice(-2).map((o) => o.card.name)).toContain('Orso');
  });
});

describe('ondata 32 a: regole che cambiano le magie', () => {
  const counter = spell('Counter target spell.', 'Nega', true, { manaCost: '{U}{U}', cmc: 2, colors: ['U'] });
  cardTest('Marshland Bloodcaster', 'la prossima magia si paga in punti vita se il mana non basta', (t) => {
    quiet(t); const b = put(t, K.blood); mana(t, 3); const g = t.hand(big), g2 = t.hand(big);
    t.activate(b, 0, { noResolve: true }); settle(t);
    expect(has(castableCards(t.g, 0), g)).toBe(true);
    t.cast(g); expect(t.onField(g)).toBe(true);
    expect(t.life(0)).toBe(35);
    expect(has(castableCards(t.g, 0), g2)).toBe(false);
  });
  cardTest('Marshland Bloodcaster', 'la persona può scegliere di pagarla sempre così', (t) => {
    quiet(t); const b = put(t, K.blood); mana(t, 6); const g = t.hand(bear);
    t.activate(b, 0); answer(t, 1);
    t.cast(g); expect(t.life(0)).toBe(38);
    expect(t.g.battlefield.filter((x) => isMana(x.obj) && !x.tapped)).toHaveLength(4);
    const h = t.hand(bear); t.cast(h); expect(t.life(0)).toBe(38);
  }, { human: true });
  const isMana = (o: CardObject) => o.card.name === 'Arcobaleno';
  cardTest('Guile', 'neutralizzando esilia la magia e la gioca gratis', (t) => {
    quiet(t); put(t, K.guile); mana(t, 2); mana(t, 5, 1);
    t.g.active = t.g.waitingFor = 1; const n = t.hand(counter, 0);
    const g = t.cast(big, { by: 1, noResolve: true });
    t.g.waitingFor = 0;
    t.cast(n, { targets: [{ kind: 'stack', id: t.g.stack[0].id }] }); settle(t);
    expect(t.perm(g).controller).toBe(0);
    expect(t.graveNames(1)).toEqual([]);
    expect(t.graveNames(0)).toEqual(['Nega']);
  });
  cardTest('Guile', 'la persona può rifiutare: la carta resta in esilio', (t) => {
    quiet(t); put(t, K.guile); mana(t, 2); mana(t, 5, 1);
    t.g.active = t.g.waitingFor = 1; const n = t.hand(counter, 0);
    const g = t.cast(big, { by: 1, noResolve: true });
    t.g.waitingFor = 0;
    t.cast(n, { targets: [{ kind: 'stack', id: t.g.stack[0].id }] }); answer(t, 1);
    expect(t.g.players[1].exile).toContain(g); expect(t.onField(g)).toBe(false);
  }, { human: true });
  cardTest('Spellweaver Volute', 'copia l\'istantaneo incantato, lo esilia e passa a un altro', (t) => {
    quiet(t); mana(t, 8); const v0 = t.hand(K.volute);
    expect(has(castableCards(t.g, 0), v0)).toBe(false);
    const gain = spell('You gain 5 life.', 'Cura', true, { manaCost: '{W}', cmc: 1 });
    const a = t.grave(gain, 1);
    t.cast(v0); settle(t);
    expect(t.onField(v0)).toBe(true);
    const b = t.grave(gain, 0);
    t.cast(draw3, { noResolve: true }); settle(t);
    expect(t.life(0)).toBe(45);
    expect(t.g.players[1].exile).toEqual([a]);
    expect(t.onField(v0)).toBe(true);
    // Se la carta incantata se ne va, l'Aura va nel cimitero.
    t.g.players[0].graveyard = t.g.players[0].graveyard.filter((o) => o !== b);
    mana(t, 1); t.cast(bolt, { targets: [P(1)] });
    expect(t.onField(v0)).toBe(false); expect(t.graveNames(0)).toContain('Spellweaver Volute');
  });
  cardTest('Riku of Many Paths', 'tanti modi quanti quelli scelti per la magia modale', (t) => {
    quiet(t); const r = put(t, K.riku); mana(t, 8);
    const both = spell('Choose one or both —\n• You gain 2 life.\n• Draw a card.', 'Doppia', false, { manaCost: '{W}', cmc: 1 });
    const l = scriptFor(both).modeChoices!;
    const m2 = l.findIndex((x) => x.length === 2), m1 = l.findIndex((x) => x.length === 1);
    t.cast(both, { mode: m1, noResolve: true }); settle(t);
    expect(t.g.players[0].exile).toHaveLength(1);
    expect(t.tokens(0)).toHaveLength(0); expect(power(t.perm(r))).toBe(3);
    t.cast(both, { mode: m2, noResolve: true }); settle(t);
    expect(t.g.players[0].exile).toHaveLength(2);
    expect(t.tokens(0)).toHaveLength(1);
    expect(hasKw(t.tokens(0)[0].obj, 'flying')).toBe(true);
    t.cast(draw3); settle(t); expect(t.g.players[0].exile).toHaveLength(2);
  });
  cardTest('Riku of Many Paths', 'la persona sceglie segnalino e travolgere, o nessun modo', (t) => {
    quiet(t); const r = put(t, K.riku); mana(t, 2);
    const one = spell('Choose one —\n• You gain 2 life.\n• Draw a card.', 'Bivio', false, { manaCost: '{W}', cmc: 1 });
    t.cast(one, { mode: 0 }); expect(() => answer(t, [0, 1])).toThrow(); answer(t, 1);
    expect([power(t.perm(r)), hasKw(t.perm(r).obj, 'trample')]).toEqual([4, true]);
    t.cast(one, { mode: 0 }); answer(t, []); expect(t.g.players[0].exile).toHaveLength(0);
  }, { human: true });
  cardTest('Illusionary Mask', 'creatura coperta pagandone il costo; si scopre quando viene TAPpata o combatte', (t) => {
    quiet(t); const m = put(t, K.mask); mana(t, 7); const b = t.hand(big), s = t.hand(bear);
    t.activate(m); t.pick([(t.choice() as { ids: number[] }).ids.indexOf(b.id)]);
    expect(t.perm(b).obj.faceDown).toBe(true); expect(power(t.perm(b))).toBe(2);
    expect(t.g.battlefield.filter((x) => isMana(x.obj) && !x.tapped)).toHaveLength(2);
    t.activate(m); t.pick([0]);
    expect(t.perm(s).obj.faceDown).toBe(true);
    t.perm(b).enteredTurn = 0; t.g.step = 'attack';
    perform(t.g, 0, { type: 'declareAttackers', attacks: [{ attacker: b.id, defender: 1 }] }); settle(t);
    for (let i = 0; i < 20 && t.life(1) === 40; i++) step(t);
    expect(t.perm(b).obj.faceDown).toBeFalsy();
    expect(t.life(1)).toBe(35);
    // Subire danno la scopre.
    t.g.step = 'main2'; t.g.waitingFor = 0; t.g.stack = []; mana(t, 1);
    const fat = t.hand(creature('Muro', 0, 7, '', { manaCost: '{G}', cmc: 1 })); t.activate(m); t.pick([(t.choice() as { ids: number[] }).ids.indexOf(fat.id)]);
    mana(t, 1); t.cast(bolt, { targets: [perm(fat)] });
    expect(t.perm(fat).obj.faceDown).toBeFalsy(); expect(t.perm(fat).damage).toBe(3);
  }, { human: true });
  cardTest('Etrata, Deadly Fugitive', 'copre la carta in cima del grimorio di chi colpisce (egida {2}), poi la scopre', (t) => {
    quiet(t); const e = put(t, K.etrata); mana(t, 4); mana(t, 2, 1); const g = t.top(big, 1);
    t.g.step = 'attack';
    perform(t.g, 0, { type: 'declareAttackers', attacks: [{ attacker: e.id, defender: 1 }] });
    for (let i = 0; i < 20 && !t.onField(g); i++) step(t);
    const x = t.perm(g); expect([x.controller, x.obj.faceDown, power(x), x.obj.card.name]).toEqual([0, true, 2, 'Gigante']);
    // Egida {2}: il Fulmine da solo viene neutralizzato.
    t.g.active = t.g.waitingFor = 1; t.g.step = 'main1'; t.g.stack = []; for (const y of t.g.battlefield) if (y.controller === 1) y.tapped = false;
    t.cast(bolt, { by: 1, targets: [perm(g)], noResolve: true }); settle(t);
    expect(t.perm(g).damage).toBe(0); expect(t.graveNames(1)).toEqual(['Fulmine']);
    t.g.active = t.g.waitingFor = 0; for (const y of t.g.battlefield) y.tapped = false;
    t.activate(e, 0, { noResolve: true }); settle(t);
    expect([power(t.perm(g)), t.perm(g).obj.card.name, t.perm(g).obj.isToken]).toEqual([5, 'Gigante', undefined]);
    expect(t.perm(g).permKw ?? []).toEqual([]);
  });
  cardTest('Etrata, Deadly Fugitive', 'scopre una creatura coperta, o la esilia e la lancia se è una magia', (t) => {
    quiet(t); const e = put(t, K.etrata); mana(t, 8);
    const down = (c: C, owner: number) => { const o = t.field(c, owner, { controller: 0 }); o.faceDown = true; o.token = { power: 2, toughness: 2, colors: [], keywords: [] }; return o; };
    expect(activatableAbilities(t.g, 0, t.perm(e)).length).toBeGreaterThan(0);
    const g = down(big, 1); t.activate(e, 0, { noResolve: true }); settle(t);
    expect(t.perm(g).obj.faceDown).toBeFalsy(); expect(power(t.perm(g))).toBe(5);
    const d = down(draw3, 1); const n = t.g.players[0].hand.length;
    t.activate(e, 0, { noResolve: true }); settle(t);
    expect(t.onField(d)).toBe(false); expect(t.g.players[0].hand).toHaveLength(n + 3); expect(t.graveNames(1)).toEqual(['Pesca']);
  });
});

describe('ondata 32 a: controllare gli altri, ricominciare', () => {
  const ctls = (t: Table) => ((t.g.x11 as Record<string, unknown> | undefined)?.ctlTurno31 ?? []) as { who: number; by: number }[];
  const turn = (t: Table) => { const n = t.g.turn; for (let i = 0; i < 300 && t.g.turn === n; i++) { if (!t.g.stack.length && (t.g.step === 'main1' || t.g.step === 'main2') && t.g.waitingFor === t.g.active) perform(t.g, t.g.waitingFor, { type: 'endTurn' }); else step(t); } };
  cardTest('Cruel Entertainment', 'i due giocatori si controllano a vicenda', (t) => {
    quiet(t); mana(t, 7); t.cast(K.cruel, { targets: [P(1), P(2)] }); settle(t);
    expect(ctls(t)).toMatchObject([{ who: 2, by: 1 }, { who: 1, by: 2 }]);
    const x = t.hand(bear, 1); mana(t, 2, 1); void x;
    turn(t);
    expect(t.g.active).toBe(1);
    expect(t.g.log.some((l) => /G2 controlla G1/.test(l.text))).toBe(true);
    turn(t); expect(t.g.log.some((l) => /G1 controlla G2/.test(l.text))).toBe(true);
    turn(t); turn(t); turn(t); expect(t.g.log.filter((l) => /controlla G/.test(l.text) && !/controllerà/.test(l.text))).toHaveLength(2);
  });
  cardTest('Cruel Entertainment', 'non lo stesso giocatore due volte', (t) => { quiet(t); mana(t, 7); expect(() => t.cast(K.cruel, { targets: [P(1), P(1)] })).toThrow(); });
  cardTest('The Dominion Bracelet', 'costa meno per la forza della creatura equipaggiata e serve una tua creatura', (t) => {
    quiet(t); const d = put(t, K.dom); mana(t, 9);
    const i = scriptFor(K.dom).activated.findIndex((a) => /15/.test(a.text));
    const can = () => activatableAbilities(t.g, 0, t.perm(d)).includes(i as never) || activatableAbilities(t.g, 0, t.perm(d)).some((a) => /15/.test((a as { text?: string }).text ?? ''));
    expect(can()).toBe(false);
    const g = t.field(big); t.perm(d).attachedTo = g.id; t.cast(bolt, { targets: [P(3)] });
    expect(power(t.perm(g))).toBe(6);
    expect(() => t.activate(d, i, { targets: [P(1)] })).toThrow();
    mana(t, 1);
    t.activate(d, i, { targets: [P(1)] }); settle(t);
    expect(ctls(t)).toMatchObject([{ who: 1, by: 0 }]);
    expect(t.exileNames(0)).toEqual(['The Dominion Bracelet']);
  });
  cardTest('Word of Command', "scelgo la carta e il bersaglio; la paga l'altro con le sue terre", (t) => {
    quiet(t); mana(t, 2); mana(t, 1, 1); const f = t.hand(bolt, 1); t.hand(big, 1);
    const w = t.hand(K.word); t.cast(w, { targets: [P(1)] });
    t.pickId('k30:' + (t.choice() as { why: string }).why.split(':')[1] + ':w', f.id);
    const ch = t.choice() as { options: string[] }; const me = ch.options.indexOf('G1'); expect(me).toBeGreaterThanOrEqual(0);
    answer(t, me); settle(t);
    expect(t.life(1)).toBe(37);
    expect(t.graveNames(1)).toEqual(['Fulmine']);
    expect(t.graveNames(0)).toEqual(['Word of Command']);
    expect(t.g.battlefield.filter((x) => x.controller === 1 && x.tapped)).toHaveLength(1);
    expect(t.g.waitingFor).toBe(0);
  }, { human: true });
  cardTest('Word of Command', "se l'altro non può pagarla non succede niente; il mana dei non-terra non vale", (t) => {
    quiet(t); mana(t, 2); const f = t.hand(bolt, 1);
    const r = put(t, card({ name: 'Anello', typeLine: 'Artifact', oracleText: '{T}: Add {R}.' }), 1);
    t.cast(K.word, { targets: [P(1)], noResolve: true }); settle(t);
    expect(t.g.players[1].hand).toEqual([f]); expect(t.perm(r).tapped).toBe(false); expect(t.life(1)).toBe(40);
  });
  cardTest('Word of Command', 'una terra solo nel turno di quel giocatore', (t) => {
    quiet(t); mana(t, 4); const l = t.hand(land('Bosco', 'G'), 1);
    t.cast(K.word, { targets: [P(1)], noResolve: true }); settle(t);
    expect(t.onField(l)).toBe(false);
    t.g.active = 1; t.g.waitingFor = 1; mana(t, 1, 1); t.cast(bolt, { by: 1, targets: [P(2)], noResolve: true }); t.g.waitingFor = 0;
    t.cast(K.word, { targets: [P(1)], noResolve: true }); settle(t);
    expect(t.perm(l).controller).toBe(1); expect(t.g.players[1].landsPlayed).toBe(1);
  });
  cardTest('Karn Liberated', 'ricominciando spariscono emblemi, segnalini e effetti, ma restano difficoltà e mazzi', (t) => {
    const k = put(t, K.karn); t.perm(k).loyalty = 20;
    t.castText('You get an emblem with "Whenever a creature dies, target opponent loses 1 life and you gain 1 life."');
    t.castText('You get an emblem with "Creatures you control get +1/+1."');
    expect(t.g.emblems).toHaveLength(2);
    t.g.monarch = 1; t.g.players[1].energy = 4; t.g.players[1].commanderDamage = { 1: 5 };
    t.g.players[1].level = 'difficile'; t.g.players[0].deck = { id: 'm1', name: 'Il mio' };
    t.activate(k, 2, { noResolve: true });
    for (let i = 0; i < 10 && t.g.step !== 'mulligan'; i++) step(t);
    expect(t.g.step).toBe('mulligan');
    expect(t.g.emblems ?? []).toHaveLength(0);
    expect(t.g.monarch).toBeUndefined();
    expect([t.g.players[1].energy ?? 0, t.g.players[1].commanderDamage]).toEqual([0, {}]);
    expect([t.g.players[1].level, t.g.players[0].deck?.id]).toEqual(['difficile', 'm1']);
    // Nella partita nuova una creatura che muore non fa scattare più niente.
    for (let i = 0; i < 10 && t.g.step === 'mulligan'; i++) step(t);
    settle(t);
    expect(t.g.emblems ?? []).toHaveLength(0);
  });
  cardTest('Karn Liberated', 'ricomincia la partita: le carte esiliate entrano dopo i mulligan', (t) => {
    const k = put(t, K.karn); t.perm(k).loyalty = 20; const g = t.field(big, 1), h = t.hand(draw3, 2), aura = t.field(card({ name: 'Velo', typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature\nEnchanted creature gets +1/+1.' }), 1);
    t.perm(aura).attachedTo = g.id; const g2 = t.field(bear, 1); t.perm(aura).attachedTo = g2.id;
    t.tokens(0); t.g.players[1].life = 7; t.g.players[1].poison = 3; t.g.players[3].lost = true; const cmds = t.g.players[1].commandZone.length;
    const use = (i: number, targets: object[]) => { t.activate(k, i, { targets: targets as never, noResolve: true }); settle(t); for (const x of t.g.battlefield) if (x.obj === k) { (x as { loyaltyTurn?: number }).loyaltyTurn = undefined; } t.g.turn++; };
    use(1, [perm(g)]); expect(t.exileNames(1)).toEqual(['Gigante']);
    use(0, [P(2)]); expect(t.exileNames(2)).toEqual(['Pesca']); void h;
    use(1, [perm(aura)]);
    expect(t.g.players[1].exile).toHaveLength(2);
    t.activate(k, 2, { noResolve: true });
    for (let i = 0; i < 10 && t.g.step !== 'mulligan'; i++) step(t);
    expect(t.g.step).toBe('mulligan');
    expect(t.g.active).toBe(0);
    expect(t.g.battlefield).toHaveLength(0);
    expect(t.g.players.map((p) => p.life).slice(0, 3)).toEqual([40, 40, 40]);
    expect([t.g.players[1].poison, t.g.players[3].lost, t.g.players[0].hand.length]).toEqual([0, true, 7]);
    expect(t.exileNames(1)).toEqual(['Gigante']); expect(t.exileNames(2)).toEqual([]);
    expect(t.g.players[1].commandZone).toHaveLength(cmds);
    expect([...t.g.players[0].library, ...t.g.players[0].hand].map((o) => o.card.name)).toContain('Karn Liberated');
    expect([...t.g.players[2].library, ...t.g.players[2].hand].map((o) => o.card.name)).toContain('Pesca');
    for (let i = 0; i < 10 && t.g.step === 'mulligan'; i++) step(t);
    settle(t);
    const x = t.g.battlefield.find((y) => y.obj.card.name === 'Gigante')!;
    expect([x.controller, x.obj.owner]).toEqual([0, 1]);
    expect(t.exileNames(1)).toEqual([]);
    expect(t.g.active).toBe(0);
    // La partita va avanti da sola.
    for (let i = 0; i < 400 && t.g.step !== 'gameOver' && t.g.turn < 8; i++) step(t);
    expect(t.g.turn).toBeGreaterThan(4);
  });
});
