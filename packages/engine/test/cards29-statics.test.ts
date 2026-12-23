import { describe, expect } from 'vitest';
import { colorsOf, costOf, decide, hasKw, isCreature, perform, power, scriptFor, toughness, typeLine, type CardObject } from '../src/index.ts';
import { activatableAbilities, canBlock, castableCards, refreshAttachments } from '../src/game.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 29, area "statics": effetti continui generali e sostituzioni.

const bear = creature('Orso', 2, 2);
const elf = creature('Elfo', 1, 1, '{T}: Add {G}.', { typeLine: 'Creature — Elf Druid', colors: ['G'] });
const goblin = creature('Goblin', 1, 1, '', { typeLine: 'Creature — Goblin', colors: ['R'] });
const ench = (name: string, oracleText: string) => card({ name, typeLine: 'Enchantment', oracleText });
const aura = (name: string, oracleText: string, what = 'creature') => card({ name, typeLine: 'Enchantment — Aura', oracleText: `Enchant ${what}\n${oracleText}` });
const art = (name: string, oracleText = '', extra = {}) => card({ name, typeLine: 'Artifact', oracleText, cmc: 3, ...extra });
const forest = card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' });
const island = card({ name: 'Island', typeLine: 'Basic Land — Island', oracleText: '({T}: Add {U}.)' });
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'] });
const P = (id: number) => ({ kind: 'player' as const, id });
const T = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const ok = (c: { oracleText: string; name: string }) => expect(scriptFor(c as never).unsupported).toEqual([]);
const re = (t: Table) => refreshAttachments(t.g);
/** Mette un permanente e controlla che tutto il testo sia capito. */
const put = (t: Table, c: ReturnType<typeof card>, owner = 0, o = {}) => { ok(c); const x = t.field(c, owner, o); re(t); return x; };
const attach = (t: Table, a: ReturnType<typeof card>, host: CardObject, owner = 0) => { ok(a); const x = t.field(a, owner); t.perm(x).attachedTo = host.id; re(t); return x; };
const pt = (t: Table, o: CardObject) => `${power(t.perm(o))}/${toughness(t.perm(o))}`;
const settle = (t: Table) => { for (let i = 0; i < 40 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
const play = (t: Table, c: ReturnType<typeof card>, targets?: Parameters<Table['castText']>[1]) => { ok(c); return t.cast(c, targets ? { targets } : {}); };

describe('ondata 29 statiche: effetti continui', () => {
  cardTest('Frogify', 'toglie abilità, tipi e colori; tolta l\'Aura torna com\'era', (t) => {
    const e = t.field(elf, 1);
    const a = attach(t, aura('Rana', 'Enchanted creature loses all abilities and is a blue Frog creature with base power and toughness 1/1.'), e);
    expect(typeLine(e)).toBe('Creature — Frog');
    expect(scriptFor(e.card).manaAbilities.length).toBe(0);
    expect(colorsOf(e)).toEqual(['U']);
    t.g.battlefield = t.g.battlefield.filter((x) => x.obj !== a);
    re(t);
    expect(typeLine(e)).toBe('Creature — Elf Druid');
    expect(scriptFor(e.card).manaAbilities.length).toBe(1);
    expect(colorsOf(e)).toEqual(['G']);
  });
  cardTest('Song of the Dryads', 'un permanente diventa una Foresta incolore che fa mana', (t) => {
    const d = t.field(creature('Drago', 6, 6, 'Flying', { colors: ['R'] }), 1);
    attach(t, aura('Canto', 'Enchanted permanent is a colorless Forest land.', 'permanent'), d);
    expect(isCreature(d)).toBe(false);
    expect(typeLine(d)).toBe('Land — Forest');
    expect(hasKw(d, 'flying')).toBe(false);
    expect(scriptFor(d.card).manaAbilities).toEqual([{ genericCost: 0, produces: [['G']] }]);
  });
  cardTest('Humility', 'tutte le creature 1/1 senza abilità, anche le pedine', (t) => {
    const d = t.field(creature('Drago', 6, 6, 'Flying'));
    play(t, spell('Create a 4/4 white Angel creature token with flying.', 'Discesa'));
    put(t, ench('Umiltà', 'All creatures lose all abilities and have base power and toughness 1/1.'));
    const tok = t.g.battlefield.find((x) => /Angel/.test(x.obj.card.name))!;
    expect([pt(t, d), pt(t, tok.obj), hasKw(d, 'flying'), hasKw(tok.obj, 'flying')]).toEqual(['1/1', '1/1', false, false]);
  });
  cardTest('Living Plane', 'le terre sono creature 1/1 e restano terre', (t) => {
    const f = t.field(forest);
    put(t, ench('Piano vivo', 'All lands are 1/1 creatures that are still lands.'));
    expect([isCreature(f), pt(t, f), typeLine(f)]).toEqual([true, '1/1', 'Basic Land Creature — Forest']);
    expect(scriptFor(f.card).manaAbilities.length).toBe(1);
  });
  cardTest('March of the Machines', 'gli artefatti prendono forza pari al valore di mana e i signori li vedono', (t) => {
    const a = t.field(art('Aggeggio'));
    put(t, ench('Marcia', 'Each noncreature artifact is an artifact creature with power and toughness each equal to its mana value.'));
    put(t, ench('Inno', 'Creatures you control get +1/+1.'));
    expect(pt(t, a)).toBe('4/4');
  });
  cardTest('Bonds of Faith', 'su un Umano +2/+2, su un altro non attacca né blocca', (t) => {
    const h = t.field(creature('Umano', 1, 1, '', { typeLine: 'Creature — Human' }));
    const b = t.field(bear, 1);
    const f = aura('Legami', "Enchanted creature gets +2/+2 as long as it's a Human. Otherwise, it can't attack or block.");
    attach(t, f, h); attach(t, f, b);
    const a = t.field(goblin);
    expect(pt(t, h)).toBe('3/3');
    expect(pt(t, b)).toBe('2/2');
    expect(canBlock(t.perm(b), t.perm(a), t.g)).toBe(false);
  });
  cardTest('Sliver Legion', 'ogni altro Tramutante, non sé stesso', (t) => {
    const s = creature('Tramutante', 1, 1, '', { typeLine: 'Creature — Sliver' });
    const xs = t.fieldN(s, 2);
    put(t, creature('Legione', 7, 7, 'All Sliver creatures get +1/+1 for each other Sliver on the battlefield.', { typeLine: 'Creature — Sliver' }));
    expect(pt(t, xs[0])).toBe('3/3');
  });
  cardTest('Shalai', 'tu e le altre tue creature avete anti-malocchio, lei no', (t) => {
    const s = put(t, creature('Shalai', 3, 4, 'You, planeswalkers you control, and other creatures you control have hexproof.'));
    const b = t.field(bear);
    re(t);
    expect([hasKw(b, 'hexproof'), hasKw(s, 'hexproof')]).toEqual([true, false]);
    expect(() => perform(t.g, 1, { type: 'cast', card: t.hand(bolt, 1).id, targets: [P(0)] })).toThrow();
  });
  cardTest('Cryptolith per le pedine', 'una pedina che riceve un\'abilità la può usare', (t) => {
    play(t, spell('Create a 1/1 red Goblin creature token.', 'Orda'));
    put(t, ench('Scorta', 'Creatures you control have "{T}: Create a Treasure token."'));
    const tok = t.g.battlefield.find((x) => /Goblin/.test(x.obj.card.name))!;
    tok.enteredTurn = 0;
    expect(activatableAbilities(t.g, 0, tok).length).toBe(1);
    expect(pt(t, tok.obj)).toBe('1/1');
  });
  cardTest('Artist\'s Talent', 'la riga del livello 2 vale solo dal livello 2', (t) => {
    const c = card({ name: 'Talento', typeLine: 'Enchantment — Class', oracleText: 'Whenever you cast a noncreature spell, you may discard a card. If you do, draw a card.\n{2}{R}: Level 2\nNoncreature spells you cast cost {1} less to cast.' });
    const x = put(t, c);
    const s = t.hand(spell('Draw a card.', 'Studio', false, { manaCost: '{2}{U}' }));
    expect(costOf(t.g, s).generic).toBe(2);
    x.level = 2;
    re(t);
    expect(costOf(t.g, s).generic).toBe(1);
  });
  cardTest('Goblins you control', 'i tipi al plurale trovano le creature', (t) => {
    const g = t.field(goblin);
    put(t, ench('Fretta', 'As long as you control an enchantment, Goblins you control have haste.'));
    expect(hasKw(g, 'haste')).toBe(true);
  });
  cardTest('Riftstone Portal', 'vale dal cimitero, non dal campo', (t) => {
    const f = t.field(island);
    const portal = card({ name: 'Portale', typeLine: 'Land', oracleText: '{T}: Add {C}.\nAs long as ~ is in your graveyard, lands you control have "{T}: Add {G} or {W}."' });
    put(t, portal);
    expect(scriptFor(f.card).manaAbilities.length).toBe(1);
    t.grave(portal);
    re(t);
    expect(scriptFor(f.card).manaAbilities.length).toBe(2);
  });
});

describe('ondata 29 statiche: sostituzioni', () => {
  cardTest('Gisela', 'raddoppia agli avversari e dimezza a te', (t) => {
    put(t, creature('Gisela', 5, 5, 'If a source would deal damage to an opponent or a permanent an opponent controls, that source deals double that damage to that player or permanent instead.\nIf a source would deal damage to you or a permanent you control, prevent half that damage, rounded up.'));
    play(t, bolt, [P(1)]);
    expect(t.life(1)).toBe(34);
    play(t, bolt, [P(0)]);
    expect(t.life(0)).toBe(39);
  });
  cardTest('Pariah', 'il danno a te va alla creatura incantata', (t) => {
    const w = t.field(creature('Muro', 0, 8), 1);
    attach(t, aura('Paria', 'All damage that would be dealt to you is dealt to enchanted creature instead.'), w);
    play(t, bolt, [P(0)]);
    expect([t.life(0), t.perm(w).damage]).toEqual([40, 3]);
  });
  cardTest('Phytohydra', 'il danno diventa segnalini', (t) => {
    const h = put(t, creature('Idra', 1, 1, 'If damage would be dealt to ~, put that many +1/+1 counters on it instead.'));
    play(t, bolt, [T(h)]);
    expect([pt(t, h), t.perm(h).damage]).toEqual(['4/4', 0]);
  });
  cardTest('Soul-Scar Mage', 'segnalini -1/-1 su chi subisce, non sul Mago', (t) => {
    const m = put(t, creature('Mago', 1, 2, 'If a source you control would deal noncombat damage to a creature an opponent controls, put that many -1/-1 counters on that creature instead.'));
    const o = t.field(creature('Orco', 5, 5), 1);
    play(t, bolt, [T(o)]);
    expect([pt(t, o), pt(t, m)]).toEqual(['2/2', '1/2']);
  });
  cardTest('Chatterfang', 'altrettanti Scoiattoli per ogni pedina', (t) => {
    put(t, creature('Zanna', 3, 3, 'If one or more tokens would be created under your control, those tokens plus that many 1/1 green Squirrel creature tokens are created instead.'));
    play(t, spell('Create two 1/1 red Goblin creature tokens.', 'Orda'));
    const n = (re2: RegExp) => t.g.battlefield.filter((x) => re2.test(x.obj.card.name)).length;
    expect([n(/Goblin/), n(/Squirrel/)]).toEqual([2, 2]);
  });
  cardTest('Divine Visitation', 'Angeli al posto delle creature, i Tesori restano', (t) => {
    put(t, ench('Visita', 'If one or more creature tokens would be created under your control, that many 4/4 white Angel creature tokens with flying and vigilance are created instead.'));
    play(t, spell('Create two 1/1 red Goblin creature tokens. Create a Treasure token.', 'Orda'));
    const n = (re2: RegExp) => t.g.battlefield.filter((x) => re2.test(x.obj.card.name)).length;
    expect([n(/Goblin/), n(/Angel/), n(/Tesoro/)]).toEqual([0, 2, 1]);
  });
  cardTest('Benevolent Hydra', 'un segnalino in più sulle altre, non su sé stessa', (t) => {
    const h = put(t, creature('Idra', 1, 1, 'If one or more +1/+1 counters would be put on another creature you control, that many plus one +1/+1 counters are put on it instead.'));
    const b = t.field(bear);
    play(t, spell('Put a +1/+1 counter on each creature you control.', 'Crescita'));
    expect([pt(t, b), pt(t, h)]).toEqual(['4/4', '2/2']);
  });
  cardTest('Notion Thief', 'la seconda pescata dell\'avversario la fai tu', (t) => {
    put(t, creature('Ladro', 3, 1, 'If an opponent would draw a card except the first one they draw in each of their draw steps, instead that player skips that draw and you draw a card.'));
    const [a, b] = [t.g.players[0].hand.length, t.g.players[1].hand.length];
    play(t, spell('Target player draws two cards.', 'Dono'), [P(1)]);
    expect([t.g.players[0].hand.length - a, t.g.players[1].hand.length - b]).toEqual([2, 0]);
  });
  cardTest('Splinter', 'le abilità dei Ninja si innescano due volte', (t) => {
    put(t, creature('Maestro', 2, 2, 'If a triggered ability of a Ninja creature you control triggers, that ability triggers an additional time.'));
    play(t, creature('Ninja', 1, 1, 'When ~ enters, you gain 2 life.', { typeLine: 'Creature — Ninja' }));
    settle(t);
    expect(t.life(0)).toBe(44);
  });
  cardTest('Hushbringer', 'entrare e morire non fanno innescare niente', (t) => {
    put(t, creature('Silenzio', 1, 2, "Creatures entering or dying don't cause abilities to trigger."));
    const g = t.field(creature('Martire', 1, 1, 'When ~ dies, you gain 5 life.'));
    play(t, creature('Prete', 1, 1, 'When ~ enters, you gain 2 life.'));
    play(t, bolt, [T(g)]);
    settle(t);
    expect(t.life(0)).toBe(40);
  });
  cardTest('Rest in Peace', 'le creature e le magie vanno in esilio', (t) => {
    put(t, ench('Riposo', 'If a card or token would be put into a graveyard from anywhere, exile it instead.'));
    const g = t.field(bear, 1);
    play(t, bolt, [T(g)]);
    settle(t);
    expect([t.g.players[1].graveyard.length, t.g.players[1].exile.length]).toEqual([0, 1]);
    expect([t.g.players[0].graveyard.length, t.g.players[0].exile.length]).toEqual([0, 1]);
  });
  cardTest('Kalitas', 'esilia la creatura avversaria e crea uno Zombie', (t) => {
    put(t, creature('Kalitas', 3, 4, 'If a nontoken creature an opponent controls would die, instead exile that card and create a 2/2 black Zombie creature token.'));
    const g = t.field(bear, 1);
    play(t, bolt, [T(g)]);
    settle(t);
    expect(t.g.players[1].exile.length).toBe(1);
    expect(t.g.battlefield.filter((x) => /Zombie/.test(x.obj.card.name) && x.controller === 0).length).toBe(1);
  });
});

describe('ondata 29 statiche: lanci e costi', () => {
  const isl = (t: Table, n: number, p = 0) => t.fieldN(island, n, p);
  const swamp = card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '({T}: Add {B}.)' });
  /** Lo può lanciare adesso? Per gli altri giocatori serve qualcosa sulla pila a cui rispondere. */
  const can = (t: Table, o: CardObject, p = 0) => {
    const f = p ? t.cast(spell('You gain 1 life.', 'Preghiera'), { noResolve: true }) : undefined;
    if (f) t.g.waitingFor = p;
    const r = castableCards(t.g, p).some((x) => x.id === o.id);
    if (f) { t.g.stack = []; t.g.waitingFor = 0; }
    return r;
  };

  cardTest("K'rrik, Son of Yawgmoth", 'il nero si paga con la vita quando manca il mana', (t) => {
    put(t, creature('Figlio', 2, 2, 'For each {B} in a cost, you may pay 2 life rather than pay that mana.'));
    t.fieldN(forest, 1);
    const s = t.hand(spell('You gain 1 life.', 'Rito', false, { manaCost: '{1}{B}{B}', cmc: 3, colors: ['B'] }));
    t.cast(s);
    expect(t.life(0)).toBe(37);
  });
  cardTest('Defense Grid', 'costa 3 in più solo nel turno degli altri', (t) => {
    put(t, art('Griglia', "Each spell costs {3} more to cast except during its controller's turn."));
    expect([costOf(t.g, t.hand(bolt)).generic, costOf(t.g, t.hand(bolt, 1)).generic]).toEqual([0, 3]);
  });
  cardTest("Conqueror's Flail", 'gli avversari non lanciano nel tuo turno, solo se assegnata', (t) => {
    const c = card({ name: 'Mazza', typeLine: 'Artifact — Equipment', oracleText: "Equipped creature gets +1/+1 for each color among permanents you control.\nAs long as this Equipment is attached to a creature, your opponents can't cast spells during your turn.\nEquip {2}" });
    const e = put(t, c);
    const b = t.hand(bolt, 1);
    expect(can(t, b, 1)).toBe(true);
    const g = t.field(goblin);
    t.perm(e).attachedTo = g.id; re(t);
    expect(can(t, b, 1)).toBe(false);
    expect(pt(t, g)).toBe('2/2');
  });
  cardTest('Drannith Magistrate', 'gli avversari lanciano solo dalla mano', (t) => {
    put(t, creature('Magistrato', 1, 3, "Your opponents can't cast spells from anywhere other than their hands."));
    const f = t.grave(spell('You gain 1 life.\nFlashback {0}', 'Eco', true), 1);
    const h = t.hand(bolt, 1);
    const m = t.grave(spell('You gain 1 life.\nFlashback {0}', 'Eco', true), 0);
    expect([can(t, h, 1), can(t, f, 1), can(t, m, 0)]).toEqual([true, false, true]);
  });
  cardTest('Lier, Disciple of the Drowned', 'gli istantanei del cimitero hanno flashback al loro costo', (t) => {
    put(t, creature('Lier', 3, 4, "Spells can't be countered.\nEach instant and sorcery card in your graveyard has flashback. The flashback cost is equal to that card's mana cost."));
    const s = t.grave(spell('You gain 1 life.', 'Studio', false, { manaCost: '{1}{U}', cmc: 2 }));
    re(t);
    expect(can(t, s)).toBe(false);
    isl(t, 2); re(t);
    expect(can(t, s)).toBe(true);
    t.cast(s);
    expect([t.life(0), t.exileNames(0)]).toEqual([41, ['Studio']]);
  });
  cardTest('Sedris, the Traitor King', 'le creature del cimitero hanno Unearth', (t) => {
    put(t, creature('Sedris', 5, 5, 'Each creature card in your graveyard has unearth {2}{B}.'));
    const b = t.grave(bear);
    re(t);
    expect([scriptFor(b.card).unearth, scriptFor(t.obj(bear).card).unearth]).toEqual(['{2}{B}', undefined]);
  });
  cardTest('Training Grounds', 'le abilità delle creature costano 2 in meno, mai meno di uno', (t) => {
    const g = t.field(creature('Mago', 1, 1, '{3}: Draw a card.'));
    t.fieldN(forest, 1);
    expect(activatableAbilities(t.g, 0, t.perm(g)).length).toBe(0);
    put(t, ench('Campo', "Activated abilities of creatures you control cost {2} less to activate. This effect can't reduce the mana in that cost to less than one mana."));
    const n = t.g.players[0].hand.length;
    t.activate(g);
    expect(t.g.players[0].hand.length).toBe(n + 1);
    expect(t.g.battlefield.filter((x) => x.tapped).length).toBe(1);
  });
  cardTest('Prowling Serpopard', 'le tue creature non si neutralizzano', (t) => {
    put(t, creature('Gatto', 4, 3, "Creature spells you control can't be countered."));
    const b = t.cast(bear, { noResolve: true });
    const c = t.hand(spell('Counter target spell.', 'No', true), 1);
    t.g.waitingFor = 1;
    try { perform(t.g, 1, { type: 'cast', card: c.id, targets: [{ kind: 'stack', id: t.g.stack[0].id } as never] }); } catch { /* nessun bersaglio utile */ }
    settle(t);
    expect(t.onField(b)).toBe(true);
  });
  cardTest('Allosaurus Rider', 'esilia due carte verdi invece del mana', (t) => {
    const c = creature('Cavaliere', 0, 0, "You may exile two green cards from your hand rather than pay this spell's mana cost.\n~'s power and toughness are each equal to 1 plus the number of lands you control.".replace(/~/g, 'Cavaliere'), { manaCost: '{5}{G}{G}', cmc: 7 });
    ok(c);
    const o = t.hand(c);
    t.hand(elf);
    expect(can(t, o)).toBe(false);
    t.hand(elf);
    expect(can(t, o)).toBe(true);
    t.fieldN(forest, 2);
    t.cast(o, { alt10: true });
    settle(t);
    expect(t.exileNames(0)).toEqual(['Elfo', 'Elfo']);
    expect(pt(t, o)).toBe('3/3');
  });
  cardTest('Bayou Groff', 'sacrifica una creatura o paga 3', (t) => {
    const c = creature('Groff', 5, 4, 'As an additional cost to cast this spell, sacrifice a creature or pay {3}.', { manaCost: '' });
    ok(c);
    const o = t.hand(c);
    expect(can(t, o)).toBe(false);
    t.fieldN(forest, 3);
    expect(can(t, o)).toBe(true);
    t.cast(o); settle(t);
    expect([t.onField(o), t.g.battlefield.filter((x) => x.tapped).length]).toEqual([true, 3]);
  });
  cardTest('Westgate Regent', 'Ward: scarta una carta, altrimenti neutralizzata', (t) => {
    const w = put(t, creature('Reggente', 4, 4, 'Flying\nWard—Discard a card.'), 1);
    t.cast(bolt, { targets: [T(w)] }); settle(t);
    expect(t.perm(w).damage).toBe(0);
    t.hand(forest);
    t.cast(bolt, { targets: [T(w)] }); settle(t);
    expect([t.perm(w).damage, t.g.players[0].hand.length]).toEqual([3, 0]);
  });
  cardTest('Fluctuator', 'il ciclo costa 2 in meno; Street Wraith si cicla con la vita', (t) => {
    put(t, art('Fluttuatore', 'Cycling abilities you activate cost {2} less to activate.'));
    const a = t.hand(creature('Tigre', 3, 3, 'Cycling {2}'));
    t.act({ type: 'cycle', card: a.id }, 0); settle(t);
    const w = creature('Spettro', 3, 4, 'Swampwalk\nCycling—Pay 2 life.');
    ok(w);
    const b = t.hand(w);
    t.act({ type: 'cycle', card: b.id }, 0); settle(t);
    expect([t.graveNames(0), t.life(0)]).toEqual([['Tigre', 'Spettro'], 38]);
  });
  cardTest('Shark Typhoon', 'ciclo con X: lo Squalo è X/X', (t) => {
    const c = ench('Tifone', 'Cycling {X}{1}{U}\nWhen you cycle this card, create an X/X blue Shark creature token with flying.');
    ok(c);
    const o = t.hand(c);
    isl(t, 5);
    t.act({ type: 'cycle', card: o.id }, 0); settle(t);
    expect(t.tokens(0).map((x) => `${power(x)}/${toughness(x)}`)).toEqual(['3/3']);
  });
  cardTest('Zombie Cutthroat', 'Metamorfosi pagata con la vita', (t) => {
    const c = creature('Tagliagole', 3, 4, 'Morph—Pay 5 life.', { manaCost: '{3}{B}{B}' });
    ok(c);
    const o = t.field(c);
    o.faceDown = true;
    t.act({ type: 'turnFaceUp', perm: o.id }, 0);
    expect([!!o.faceDown, t.life(0)]).toEqual([false, 35]);
  });
  cardTest('Cho-Arrim Legate', 'gratis se l\'avversario ha una Palude e tu una Pianura', (t) => {
    const c = creature('Legato', 1, 2, 'If an opponent controls a Swamp and you control an Island, you may cast this spell without paying its mana cost.', { manaCost: '{2}{W}', cmc: 3 });
    ok(c);
    const o = t.hand(c);
    t.field(swamp, 1);
    expect(can(t, o)).toBe(false);
    isl(t, 1);
    expect(can(t, o)).toBe(true);
  });
});

describe('ondata 29 statiche: entrare nel campo', () => {
  cardTest('Body Double', 'copia una creatura di un cimitero', (t) => {
    t.grave(creature('Colosso', 8, 8, 'Trample'), 1);
    const d = play(t, creature('Sosia', 0, 0, 'You may have this creature enter as a copy of any creature card in a graveyard.'));
    settle(t);
    expect([pt(t, d), hasKw(d, 'trample')]).toEqual(['8/8', true]);
  });
  cardTest('Activated Sleeper', 'solo le creature morte questo turno', (t) => {
    t.grave(creature('Colosso', 8, 8), 1);
    const m = t.field(creature('Martire', 3, 3), 1);
    play(t, bolt, [T(m)]);
    const d = play(t, creature('Dormiente', 1, 1, "Flash\nYou may have this creature enter as a copy of any creature card in a graveyard that was put there from the battlefield this turn, except it's a Phyrexian in addition to its other types."));
    settle(t);
    expect([pt(t, d), typeLine(d)]).toEqual(['3/3', 'Creature — Bear Phyrexian']);
  });
  cardTest('Superior Spider-Man', '4/4, tipi in più, esilia la carta copiata', (t) => {
    t.grave(creature('Colosso', 8, 8, 'Trample'), 1);
    const d = play(t, creature('Ragno', 4, 4, "Mind Swap — You may have Ragno enter as a copy of any creature card in a graveyard, except his name is Ragno and he's a 4/4 Spider Human Hero in addition to his other types. When you do, exile that card.", { typeLine: 'Legendary Creature — Spider Human Hero' }));
    settle(t);
    expect([d.card.name, pt(t, d), typeLine(d), t.exileNames(1)]).toEqual(['Ragno', '4/4', 'Creature — Bear Spider Human Hero', ['Colosso']]);
  });
  cardTest('Imposter Mech', 'copia come Veicolo con Crew 3', (t) => {
    t.field(creature('Colosso', 8, 8, 'Trample'), 1);
    const d = play(t, card({ name: 'Finto', typeLine: 'Artifact — Vehicle', power: '3', toughness: '1', oracleText: "You may have this Vehicle enter as a copy of a creature an opponent controls, except it's a Vehicle artifact with crew 3 and it loses all other card types.\nCrew 3" }));
    settle(t);
    expect([typeLine(d), isCreature(d), d.card.power, activatableAbilities(t.g, 0, t.perm(d)).length]).toEqual(['Artifact — Vehicle', false, '8', 0]);
  });
  cardTest('Arwen, Weaver of Hope', 'le altre entrano con segnalini pari alla sua costituzione', (t) => {
    const a = put(t, creature('Arwen', 2, 1, "Each other creature you control enters with a number of additional +1/+1 counters on it equal to Arwen's toughness."));
    t.perm(a).counters = 1;
    const b = play(t, bear); settle(t);
    const c = t.cast(t.hand(bear, 0)); settle(t);
    expect([pt(t, b), pt(t, c)]).toEqual(['4/4', '4/4']);
  });
  cardTest('Giada, Font of Hope', 'un segnalino per ogni Angelo già in campo', (t) => {
    const ang = creature('Angelo', 4, 4, '', { typeLine: 'Creature — Angel' });
    put(t, creature('Giada', 2, 2, 'Each other Angel you control enters with an additional +1/+1 counter on it for each Angel you already control.', { typeLine: 'Creature — Angel' }));
    const a = play(t, ang); settle(t);
    const b = play(t, ang); settle(t);
    const o = play(t, bear); settle(t);
    expect([pt(t, a), pt(t, b), pt(t, o)]).toEqual(['5/5', '6/6', '2/2']);
  });
  cardTest('Master Chef', 'il comandante e le altre entrano con un segnalino', (t) => {
    const c = t.field(creature('Capo', 2, 2)); c.isCommander = true;
    put(t, card({ name: 'Cuoco', typeLine: 'Legendary Enchantment — Background', oracleText: 'Commander creatures you own have "This creature enters with an additional +1/+1 counter on it" and "Other creatures you control enter with an additional +1/+1 counter on them."' }));
    const b = play(t, bear); settle(t);
    expect(pt(t, b)).toBe('3/3');
  });
  cardTest('Hotheaded Giant', 'due segnalini -1/-1 a meno di un\'altra magia rossa', (t) => {
    const g = creature('Gigante', 4, 4, "Haste\nThis creature enters with two -1/-1 counters on it unless you've cast another red spell this turn.", { colors: ['R'] });
    const a = play(t, g); settle(t);
    const b = play(t, g); settle(t);
    expect([pt(t, a), pt(t, b)]).toEqual(['2/2', '4/4']);
  });
  cardTest('Banquet Guests', 'il doppio di X', (t) => {
    const c = creature('Ospiti', 0, 0, 'This creature enters with twice X +1/+1 counters on it.', { manaCost: '{X}{G}' });
    ok(c);
    t.fieldN(forest, 3);
    const o = t.cast(c, { x: 2 }); settle(t);
    expect(pt(t, o)).toBe('4/4');
  });
  cardTest('Idyllic Grange', 'TAPpata senza tre altre Pianure', (t) => {
    const plains = card({ name: 'Plains', typeLine: 'Basic Land — Plains', oracleText: '({T}: Add {W}.)' });
    const c = card({ name: 'Grangia', typeLine: 'Land — Plains', oracleText: '({T}: Add {W}.)\nThis land enters tapped unless you control three or more other Plains.\nWhen this land enters untapped, put a +1/+1 counter on target creature you control.' });
    ok(c);
    const b = t.field(bear);
    t.fieldN(plains, 2);
    const a = t.hand(c);
    t.act({ type: 'playLand', card: a.id }, 0); settle(t);
    expect([t.perm(a).tapped, pt(t, b)]).toEqual([true, '2/2']);
    t.g.players[0].landsPlayed = 0;
    const d = t.hand(c);
    t.act({ type: 'playLand', card: d.id }, 0); settle(t);
    expect([t.perm(d).tapped, pt(t, b)]).toEqual([false, '3/3']);
  });
  cardTest('Archelos, Lagoon Mystic', 'gli altri entrano TAPpati o STAPpati come lui', (t) => {
    const a = put(t, creature('Archelos', 2, 4, 'As long as Archelos is tapped, other permanents enter tapped.\nAs long as Archelos is untapped, other permanents enter untapped.'));
    t.perm(a).tapped = true;
    const b = play(t, bear); settle(t);
    t.perm(a).tapped = false;
    const c = play(t, creature('Lento', 1, 1, 'This creature enters tapped.')); settle(t);
    expect([t.perm(b).tapped, t.perm(c).tapped]).toEqual([true, false]);
  });
  cardTest('Webstrike Elite', 'distrugge un artefatto di valore X', (t) => {
    const c = creature('Arciere', 3, 3, 'Cycling {X}{G}{G}\nWhen you cycle this card, destroy up to one target artifact or enchantment with mana value X.');
    ok(c);
    const a = t.field(art('Tre'), 1);
    t.field(art('Uno', '', { cmc: 1 }), 1);
    t.fieldN(forest, 5);
    const o = t.hand(c);
    t.act({ type: 'cycle', card: o.id }, 0); settle(t);
    expect(t.onField(a)).toBe(false);
    expect(t.fieldNames(1)).toEqual(['Uno']);
  });
});

describe('ondata 29 statiche: controlli della rilettura', () => {
  cardTest('Panther Habit', 'i segnalini vanno sulla creatura equipaggiata', (t) => {
    const b = t.field(bear);
    const e = put(t, card({ name: 'Costume', typeLine: 'Artifact — Equipment', oracleText: 'If equipped creature would be dealt damage, prevent that damage and put that many +1/+1 counters on it.\nEquip {2}' }));
    t.perm(e).attachedTo = b.id; re(t);
    play(t, bolt, [T(b)]);
    expect([pt(t, b), t.perm(b).damage, t.perm(e).counters ?? 0]).toEqual(['5/5', 0, 0]);
  });
  cardTest('Kaito, Bane of Nightmares', 'è una creatura 3/4 solo nel suo turno e con segnalini fedeltà', (t) => {
    const k = put(t, card({ name: 'Kaito', typeLine: 'Legendary Planeswalker — Kaito', oracleText: "During your turn, as long as Kaito has one or more loyalty counters on him, he's a 3/4 Ninja creature and has hexproof.\n0: Surveil 2.", loyalty: '4' } as never));
    t.perm(k).loyalty = 4; re(t);
    expect([isCreature(k), pt(t, k), hasKw(k, 'hexproof'), activatableAbilities(t.g, 0, t.perm(k)).length]).toEqual([true, '3/4', true, 1]);
    t.g.active = 1; re(t);
    expect([isCreature(k), typeLine(k)]).toEqual([false, 'Legendary Planeswalker — Kaito']);
  });
  cardTest('Decree of Justice', "le abilità \"quando cicli questa carta\" si innescano", (t) => {
    const c = t.hand(spell('You gain 1 life.\nCycling {0}\nWhen you cycle this card, you gain 3 life.', 'Decreto'));
    t.act({ type: 'cycle', card: c.id }, 0); settle(t);
    expect(t.life(0)).toBe(43);
  });
  cardTest('Background', 'le creature comandante che possiedi ricevono il testo, le altre no', (t) => {
    const c = t.field(bear); c.isCommander = true;
    const b = t.field(bear);
    put(t, ench('Passato', 'Commander creatures you own get +1/+1 and have menace.'));
    expect([pt(t, c), pt(t, b)]).toEqual(['3/3', '2/2']);
  });
});

describe('ondata 29: costi e bersagli che dipendono l\'uno dall\'altro', () => {
  cardTest('Ent-Draught Basin', 'con Kopala in campo il calcolo della X non gira a vuoto', (t) => {
    const basin = put(t, art('Ent-Draught Basin', '{X}, {T}: Put a +1/+1 counter on target creature with power X. Activate only as a sorcery.'));
    put(t, creature('Kopala, Warden of Waves', 2, 2, 'Spells your opponents cast that target a Merfolk you control cost {2} more to cast.\nAbilities your opponents activate that target a Merfolk you control cost {2} more to activate.', { typeLine: 'Legendary Creature — Merfolk Wizard' }), 1);
    const usable = () => activatableAbilities(t.g, 0, t.perm(basin)).length > 0;
    t.cast(spell('You gain 1 life.')); // Una magia qualsiasi: il motore aggiorna lo stato in uso.
    // L'unica creatura è di Kopala: servono {2} per la X e {2} di rincaro.
    for (let i = 0; i < 3; i++) t.field(forest);
    expect(usable()).toBe(false);
    t.field(forest);
    expect(usable()).toBe(true);
    // Con una creatura propria con forza 2 bastano due mana.
    const u = t.g.battlefield.filter((x) => x.obj.card.name === 'Forest').slice(0, 2);
    for (const x of u) x.tapped = true;
    expect(usable()).toBe(false);
    const mine = t.field(bear);
    expect(usable()).toBe(true);
    t.activate(basin, 0, { targets: [T(mine)], x: 2 });
    settle(t);
    expect(pt(t, mine)).toBe('3/3');
  });
});
