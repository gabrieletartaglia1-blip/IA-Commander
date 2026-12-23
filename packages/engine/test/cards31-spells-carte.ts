/** Le carte vere usate da cards31-spells.test.ts (testo Oracle). */
export const CARTE = {
 "Kaervek's Torch": {
  "name": "Kaervek's Torch",
  "manaCost": "{X}{R}",
  "cmc": 1,
  "typeLine": "Sorcery",
  "oracleText": "As long as Kaervek's Torch is on the stack, spells that target it cost {2} more to cast.\nKaervek's Torch deals X damage to any target.",
  "colors": [
   "R"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Foil": {
  "name": "Foil",
  "manaCost": "{2}{U}{U}",
  "cmc": 4,
  "typeLine": "Instant",
  "oracleText": "You may discard an Island card and another card rather than pay this spell's mana cost.\nCounter target spell.",
  "colors": [
   "U"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Collective Brutality": {
  "name": "Collective Brutality",
  "manaCost": "{1}{B}",
  "cmc": 2,
  "typeLine": "Sorcery",
  "oracleText": "Escalate—Discard a card. (Pay this cost for each mode chosen beyond the first.)\nChoose one or more —\n• Target opponent reveals their hand. You choose an instant or sorcery card from it. That player discards that card.\n• Target creature gets -2/-2 until end of turn.\n• Target opponent loses 2 life and you gain 2 life.",
  "colors": [
   "B"
  ],
  "keywords": [
   "Escalate"
  ],
  "layout": "normal"
 },
 "Evil's Thrall": {
  "name": "Evil's Thrall",
  "manaCost": "{2}{R}",
  "cmc": 3,
  "typeLine": "Sorcery",
  "oracleText": "Gain control of target creature until end of turn. If you control a Villain with greater mana value than that creature, gain control of that creature until the end of your next turn instead. Untap that creature. It gains haste until end of turn.",
  "colors": [
   "R"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Ertai's Meddling": {
  "name": "Ertai's Meddling",
  "manaCost": "{X}{U}",
  "cmc": 1,
  "typeLine": "Instant",
  "oracleText": "X can't be 0.\nTarget spell's controller exiles it with X delay counters on it.\nAt the beginning of each of that player's upkeeps, if that card is exiled, remove a delay counter from it. If the card has no delay counters on it, the player puts it onto the stack as a copy of the original spell.",
  "colors": [
   "U"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Mystic Reflection": {
  "name": "Mystic Reflection",
  "manaCost": "{1}{U}",
  "cmc": 2,
  "typeLine": "Instant",
  "oracleText": "Choose target nonlegendary creature. The next time one or more creatures or planeswalkers enter this turn, they enter as copies of the chosen creature.\nForetell {U} (During your turn, you may pay {2} and exile this card from your hand face down. Cast it on a later turn for its foretell cost.)",
  "colors": [
   "U"
  ],
  "keywords": [
   "Foretell"
  ],
  "layout": "normal"
 },
 "Gather Specimens": {
  "name": "Gather Specimens",
  "manaCost": "{3}{U}{U}{U}",
  "cmc": 6,
  "typeLine": "Instant",
  "oracleText": "If a creature would enter the battlefield under an opponent's control this turn, it enters under your control instead.",
  "colors": [
   "U"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Hallowed Moonlight": {
  "name": "Hallowed Moonlight",
  "manaCost": "{1}{W}",
  "cmc": 2,
  "typeLine": "Instant",
  "oracleText": "Until end of turn, if a creature would enter and it wasn't cast, exile it instead.\nDraw a card.",
  "colors": [
   "W"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Soul Partition": {
  "name": "Soul Partition",
  "manaCost": "{1}{W}",
  "cmc": 2,
  "typeLine": "Instant",
  "oracleText": "Exile target nonland permanent. For as long as that card remains exiled, its owner may play it. A spell cast by an opponent this way costs {2} more to cast.",
  "colors": [
   "W"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Inside Information": {
  "name": "Inside Information",
  "manaCost": "{X}{B}{B}",
  "cmc": 2,
  "typeLine": "Sorcery",
  "oracleText": "Exile the top X cards of target opponent's library. You may play those cards this turn. If you cast a spell this way, pay life equal to its mana value rather than pay its mana cost.",
  "colors": [
   "B"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Curse of the Cabal": {
  "name": "Curse of the Cabal",
  "manaCost": "{9}{B}",
  "cmc": 10,
  "typeLine": "Sorcery",
  "oracleText": "Target player sacrifices half the permanents they control of their choice, rounded down.\nSuspend 2—{2}{B}{B} (Rather than cast this card from your hand, you may pay {2}{B}{B} and exile it with two time counters on it. At the beginning of your upkeep, remove a time counter. When the last is removed, you may cast it without paying its mana cost.)\nAt the beginning of each player's upkeep, if this card is suspended, that player may sacrifice a permanent of their choice. If the player does, put two time counters on this card.",
  "colors": [
   "B"
  ],
  "keywords": [
   "Suspend"
  ],
  "layout": "normal"
 },
 "Startled Awake // Persistent Nightmare": {
  "name": "Startled Awake // Persistent Nightmare",
  "manaCost": "{2}{U}{U}",
  "cmc": 4,
  "typeLine": "Sorcery // Creature — Nightmare",
  "oracleText": "Target opponent mills thirteen cards.\n{3}{U}{U}: Put this card from your graveyard onto the battlefield transformed. Activate only as a sorcery.\n//\nSkulk (This creature can't be blocked by creatures with greater power.)\nWhen this creature deals combat damage to a player, return it to its owner's hand.",
  "colors": [
   "U"
  ],
  "keywords": [
   "Skulk",
   "Transform",
   "Mill"
  ],
  "layout": "transform",
  "faces": [
   {
    "name": "Startled Awake",
    "manaCost": "{2}{U}{U}",
    "typeLine": "Sorcery",
    "oracleText": "Target opponent mills thirteen cards.\n{3}{U}{U}: Put this card from your graveyard onto the battlefield transformed. Activate only as a sorcery.",
    "colors": [
     "U"
    ],
    "image": "https://cards.scryfall.io/normal/front/e/6/e630fc56-a96f-4abf-be8d-f0f40d5a9edf.jpg?1783937793"
   },
   {
    "name": "Persistent Nightmare",
    "manaCost": "",
    "typeLine": "Creature — Nightmare",
    "oracleText": "Skulk (This creature can't be blocked by creatures with greater power.)\nWhen this creature deals combat damage to a player, return it to its owner's hand.",
    "power": "1",
    "toughness": "1",
    "colors": [
     "U"
    ],
    "image": "https://cards.scryfall.io/normal/back/e/6/e630fc56-a96f-4abf-be8d-f0f40d5a9edf.jpg?1783937793"
   }
  ]
 },
 "No One Left Behind": {
  "name": "No One Left Behind",
  "manaCost": "{4}{B}",
  "cmc": 5,
  "typeLine": "Sorcery",
  "oracleText": "This spell costs {3} less to cast if it targets a creature card with mana value 3 or less.\nReturn target creature card from your graveyard to the battlefield.",
  "colors": [
   "B"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Reiterating Bolt": {
  "name": "Reiterating Bolt",
  "manaCost": "{1}{R}",
  "cmc": 2,
  "typeLine": "Sorcery",
  "oracleText": "Replicate—Pay {E}{E}{E}. (When you cast this spell, copy it for each time you paid its replicate cost. You may choose new targets for the copies.)\nReiterating Bolt deals 3 damage to target creature or planeswalker.",
  "colors": [
   "R"
  ],
  "keywords": [
   "Replicate"
  ],
  "layout": "normal"
 },
 "Starnheim Unleashed": {
  "name": "Starnheim Unleashed",
  "manaCost": "{2}{W}{W}",
  "cmc": 4,
  "typeLine": "Sorcery",
  "oracleText": "Create a 4/4 white Angel Warrior creature token with flying and vigilance. If this spell was foretold, create X of those tokens instead.\nForetell {X}{X}{W} (During your turn, you may pay {2} and exile this card from your hand face down. Cast it on a later turn for its foretell cost.)",
  "colors": [
   "W"
  ],
  "keywords": [
   "Foretell"
  ],
  "layout": "normal"
 },
 "Tegwyll's Scouring": {
  "name": "Tegwyll's Scouring",
  "manaCost": "{4}{B}{B}",
  "cmc": 6,
  "typeLine": "Sorcery",
  "oracleText": "You may cast this spell as though it had flash by tapping three untapped creatures you control with flying in addition to paying its other costs.\nDestroy all creatures. Create three 1/1 black Faerie Rogue creature tokens with flying.",
  "colors": [
   "B"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Debt of Loyalty": {
  "name": "Debt of Loyalty",
  "manaCost": "{1}{W}{W}",
  "cmc": 3,
  "typeLine": "Instant",
  "oracleText": "Regenerate target creature. You gain control of that creature if it regenerates this way.",
  "colors": [
   "W"
  ],
  "keywords": [
   "Regenerate"
  ],
  "layout": "normal"
 },
 "Courageous Resolve": {
  "name": "Courageous Resolve",
  "manaCost": "{2}{W}",
  "cmc": 3,
  "typeLine": "Instant",
  "oracleText": "Up to one target creature you control gains protection from each of your opponents until end of turn. Draw a card. (It can't be blocked, targeted, dealt damage, enchanted, or equipped by anything controlled by those players.)\nFateful hour — If you have 5 or less life, you can't lose life this turn, you can't lose the game this turn, and your opponents can't win the game this turn.",
  "colors": [
   "W"
  ],
  "keywords": [
   "Fateful hour"
  ],
  "layout": "normal"
 },
 "Visions of Glory": {
  "name": "Visions of Glory",
  "manaCost": "{4}{W}",
  "cmc": 5,
  "typeLine": "Sorcery",
  "oracleText": "Create a 1/1 white Human creature token for each creature you control.\nFlashback {8}{W}{W}. This spell costs {X} less to cast this way, where X is the greatest mana value of a commander you own on the battlefield or in the command zone. (You may cast this card from your graveyard for its flashback cost. Then exile it.)",
  "colors": [
   "W"
  ],
  "keywords": [
   "Flashback"
  ],
  "layout": "normal"
 },
 "Discontinuity": {
  "name": "Discontinuity",
  "manaCost": "{3}{U}{U}{U}",
  "cmc": 6,
  "typeLine": "Instant",
  "oracleText": "During your turn, this spell costs {2}{U}{U} less to cast.\nEnd the turn. (Exile all spells and abilities from the stack, including this card. The player whose turn it is discards down to their maximum hand size. Damage wears off, and \"this turn\" and \"until end of turn\" effects end.)",
  "colors": [
   "U"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Dee Kay, Finder of the Lost": {
  "name": "Dee Kay, Finder of the Lost",
  "manaCost": "{1}{U}{B}",
  "cmc": 3,
  "typeLine": "Legendary Creature — Zombie Employee",
  "oracleText": "When Dee Kay enters, open an Attraction.\nWhenever you roll a 2, each opponent loses 1 life and you gain 1 life.\nWhenever you roll a 4, you may tap or untap target artifact or creature.\nWhenever you roll a 6, return target creature card from your graveyard to your hand.",
  "colors": [
   "U",
   "B"
  ],
  "power": "1",
  "toughness": "4",
  "keywords": [
   "Open an Attraction"
  ],
  "layout": "normal"
 },
 "Ticketomaton": {
  "name": "Ticketomaton",
  "manaCost": "{3}",
  "cmc": 3,
  "typeLine": "Artifact Creature — Robot",
  "oracleText": "When Ticketomaton enters, you get {TK}, then you may put a sticker on a nonland permanent you own.",
  "colors": [],
  "power": "2",
  "toughness": "2",
  "keywords": [],
  "layout": "normal"
 },
 "Call for Aid": {
  "name": "Call for Aid",
  "manaCost": "{4}{R}",
  "cmc": 5,
  "typeLine": "Sorcery",
  "oracleText": "Gain control of all creatures target opponent controls until end of turn. Untap those creatures. They gain haste until end of turn. You can't attack that player this turn. You can't sacrifice those creatures this turn.",
  "colors": [
   "R"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Furygale Flocking": {
  "name": "Furygale Flocking",
  "manaCost": "{8}{R}{R}",
  "cmc": 10,
  "typeLine": "Sorcery",
  "oracleText": "This spell costs {1} less to cast for each instant and sorcery card in your graveyard.\nFor each opponent, create two 3/3 blue and red Elemental creature tokens with flying that attack that opponent this turn if able. They gain haste until end of turn.",
  "colors": [
   "R"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Dimensional Breach": {
  "name": "Dimensional Breach",
  "manaCost": "{5}{W}{W}",
  "cmc": 7,
  "typeLine": "Sorcery",
  "oracleText": "Exile all permanents. For as long as any of those cards remain exiled, at the beginning of each player's upkeep, that player returns one of the exiled cards they own to the battlefield.",
  "colors": [
   "W"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Predators' Hour": {
  "name": "Predators' Hour",
  "manaCost": "{1}{B}",
  "cmc": 2,
  "typeLine": "Sorcery",
  "oracleText": "Until end of turn, creatures you control gain menace and \"Whenever this creature deals combat damage to a player, exile the top card of that player's library face down. You may look at and play that card for as long as it remains exiled, and you may spend mana as though it were mana of any color to cast that spell.\"",
  "colors": [
   "B"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Hellish Rebuke": {
  "name": "Hellish Rebuke",
  "manaCost": "{2}{B}",
  "cmc": 3,
  "typeLine": "Instant",
  "oracleText": "Until end of turn, permanents your opponents control gain \"When this permanent deals damage to the player who cast Hellish Rebuke, sacrifice this permanent. You lose 2 life.\"",
  "colors": [
   "B"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Immortal Obligation": {
  "name": "Immortal Obligation",
  "manaCost": "{1}{W}",
  "cmc": 2,
  "typeLine": "Instant",
  "oracleText": "Return target creature card from an opponent's graveyard to the battlefield under their control with a duty counter on it. For as long as that creature has a duty counter on it, it is goaded, can't attack you or a permanent you control, and can't block creatures you control.",
  "colors": [
   "W"
  ],
  "keywords": [
   "Goad"
  ],
  "layout": "normal"
 },
 "Wail of the Forgotten": {
  "name": "Wail of the Forgotten",
  "manaCost": "{U}{B}",
  "cmc": 2,
  "typeLine": "Sorcery",
  "oracleText": "Descend 8 — Choose one. If there are eight or more permanent cards in your graveyard as you cast this spell, choose one or more instead.\n• Return target nonland permanent to its owner's hand.\n• Target opponent discards a card.\n• Look at the top three cards of your library. Put one of them into your hand and the rest into your graveyard.",
  "colors": [
   "U",
   "B"
  ],
  "keywords": [
   "Descend"
  ],
  "layout": "normal"
 },
 "Firecat Blitz": {
  "name": "Firecat Blitz",
  "manaCost": "{X}{R}{R}",
  "cmc": 2,
  "typeLine": "Sorcery",
  "oracleText": "Create X 1/1 red Elemental Cat creature tokens with haste. Exile them at the beginning of the next end step.\nFlashback—{R}{R}, Sacrifice X Mountains. (You may cast this card from your graveyard for its flashback cost. Then exile it.)",
  "colors": [
   "R"
  ],
  "keywords": [
   "Flashback"
  ],
  "layout": "normal"
 },
 "Fog Patch": {
  "name": "Fog Patch",
  "manaCost": "{1}{G}",
  "cmc": 2,
  "typeLine": "Instant",
  "oracleText": "Cast this spell only during the declare blockers step.\nAttacking creatures become blocked. (This spell works on creatures that can't be blocked.)",
  "colors": [
   "G"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Cry of the Carnarium": {
  "name": "Cry of the Carnarium",
  "manaCost": "{1}{B}{B}",
  "cmc": 3,
  "typeLine": "Sorcery",
  "oracleText": "All creatures get -2/-2 until end of turn. Exile all creature cards in all graveyards that were put there from the battlefield this turn. If a creature would die this turn, exile it instead.",
  "colors": [
   "B"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Repeated Reverberation": {
  "name": "Repeated Reverberation",
  "manaCost": "{2}{R}{R}",
  "cmc": 4,
  "typeLine": "Instant",
  "oracleText": "When you next cast an instant spell, cast a sorcery spell, or activate a loyalty ability this turn, copy that spell or ability twice. You may choose new targets for the copies.",
  "colors": [
   "R"
  ],
  "keywords": [],
  "layout": "normal"
 },
 "Say Its Name": {
  "name": "Say Its Name",
  "manaCost": "{1}{G}",
  "cmc": 2,
  "typeLine": "Sorcery",
  "oracleText": "Mill three cards. Then you may return a creature or land card from your graveyard to your hand.\nExile this card and two other cards named Say Its Name from your graveyard: Search your graveyard, hand, and/or library for a card named Altanak, the Thrice-Called and put it onto the battlefield. If you search your library this way, shuffle. Activate only as a sorcery.",
  "colors": [
   "G"
  ],
  "keywords": [
   "Mill"
  ],
  "layout": "normal"
 },
 "Swell of Courage": {
  "name": "Swell of Courage",
  "manaCost": "{3}{W}{W}",
  "cmc": 5,
  "typeLine": "Instant",
  "oracleText": "Creatures you control get +2/+2 until end of turn.\nReinforce X—{X}{W}{W} ({X}{W}{W}, Discard this card: Put X +1/+1 counters on target creature.)",
  "colors": [
   "W"
  ],
  "keywords": [
   "Reinforce"
  ],
  "layout": "normal"
 },
 "Mind Extraction": {
  "name": "Mind Extraction",
  "manaCost": "{2}{B}",
  "cmc": 3,
  "typeLine": "Sorcery",
  "oracleText": "As an additional cost to cast this spell, sacrifice a creature.\nTarget player reveals their hand and discards all cards of each of the sacrificed creature's colors.",
  "colors": [
   "B"
  ],
  "keywords": [],
  "layout": "normal"
 }
} as const;
