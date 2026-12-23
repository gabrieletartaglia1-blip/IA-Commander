import { describe, expect, it } from 'vitest';
import { activatableAbilities, dealDamage, castableCards, colorsOf, decide, manaChoices, parseCost, perform, planCast, planPayment, refreshAttachments, scriptFor, type CardObject } from '../src/index.ts';
import { Ctx } from '../src/mechanics/w30-trigother-lib.ts';
import { card, cardTest as ct, creature, type Table, type TableOptions } from './harness.ts';

const c = (name: string, typeLine: string, manaCost: string, oracleText: string, x: object = {}) => card({ name, typeLine, manaCost, oracleText, colors: [...new Set(manaCost.match(/[WUBRG]/g) ?? [])] as never, cmc: [...manaCost.matchAll(/\{([^}]+)\}/g)].reduce((n, m) => n + (m[1] === 'X' ? 0 : Number(m[1]) || 1), 0), ...x });
const cr = (name: string, typeLine: string, manaCost: string, p: number, t: number, text: string) => c(name, typeLine, manaCost, text, { power: String(p), toughness: String(t) });
const CARDS = [
  cr('Jegantha, the Wellspring', 'Legendary Creature — Elemental Elk', '{4}{R/G}', 5, 5, "Companion — No card in your starting deck has more than one of the same mana symbol in its mana cost. (If this card is your chosen companion, you may put it into your hand from outside the game for {3} as a sorcery.)\n{T}: Add {W}{U}{B}{R}{G}. This mana can't be spent to pay generic mana costs."),
  c('Celestial Dawn', 'Enchantment', '{1}{W}{W}', "Lands you control are Plains.\nNonland permanents you control are white. The same is true for spells you control and nonland cards you own that aren't on the battlefield.\nYou may spend white mana as though it were mana of any color. You may spend other mana only as though it were colorless mana."),
  c('False Dawn', 'Sorcery', '{1}{W}', 'Until end of turn, spells and abilities you control that would add colored mana instead add that much white mana. Until end of turn, you may spend white mana as though it were mana of any color.\nDraw a card.'),
  c('Piracy', 'Sorcery', '{U}{U}', "Until end of turn, you may tap lands you don't control for mana. Spend this mana only to cast spells."),
  c('Pale Moon', 'Instant', '{1}{U}', 'Until end of turn, if a player taps a nonbasic land for mana, it produces colorless mana instead of any other type.'),
  cr('Harvest Mage', 'Creature — Human Spellshaper', '{2}{G}', 1, 1, '{G}, {T}, Discard a card: Until end of turn, if you tap a land for mana, it produces one mana of a color of your choice instead of any other type and amount.'),
  c('Deep Water', 'Enchantment', '{U}{U}', '{U}: Until end of turn, if you tap a land you control for mana, it produces {U} instead of any other type.'),
  cr('Quarum Trench Gnomes', 'Creature — Gnome', '{3}{R}', 1, 1, '{T}: If target Plains is tapped for mana, it produces colorless mana instead of white mana. (This effect lasts indefinitely.)'),
  c('Snowfall', 'Enchantment', '{2}{U}', 'Cumulative upkeep {U} (At the beginning of your upkeep, put an age counter on this permanent, then sacrifice it unless you pay its upkeep cost for each age counter on it.)\nWhenever an Island is tapped for mana, its controller may add an additional {U}. If that Island is snow, its controller may add an additional {U}{U} instead. Spend this mana only to pay cumulative upkeep costs.'),
  cr('Adarkar Unicorn', 'Creature — Unicorn', '{1}{W}{W}', 2, 2, '{T}: Add {U} or {C}{U}. Spend this mana only to pay cumulative upkeep costs.'),
  c('North Star', 'Artifact', '{4}', "{4}, {T}: For one spell this turn, you may spend mana as though it were mana of any type to pay that spell's mana cost. (Additional costs are still paid normally.)"),
  cr('Emblazoned Golem', 'Artifact Creature — Golem', '{2}', 1, 2, 'Kicker {X} (You may pay an additional {X} as you cast this spell.)\nSpend only colored mana on X. No more than one mana of each color may be spent this way.\nIf this creature was kicked, it enters with X +1/+1 counters on it.'),
  c('Drought', 'Enchantment', '{2}{W}{W}', 'At the beginning of your upkeep, sacrifice this enchantment unless you pay {W}{W}.\nSpells cost an additional "Sacrifice a Swamp" to cast for each black mana symbol in their mana costs.\nActivated abilities cost an additional "Sacrifice a Swamp" to activate for each black mana symbol in their activation costs.'),
  c('Brutal Suppression', 'Enchantment', '{R}', 'Activated abilities of nontoken Rebels cost an additional "Sacrifice a land" to activate.'),
  c('Convergence of Dominion', 'Legendary Artifact', '{3}', "Dynastic Command Node — As long as you control your commander, activated abilities of cards in your graveyard cost {2} less to activate. This effect can't reduce the mana in that ability's activation cost to less than one mana.\nTranslocation Protocols — {3}, {T}: Mill three cards."),
  cr('Grell Philosopher', 'Creature — Horror Wizard', '{2}{U}', 1, 4, 'Aberrant Tinkering — When this creature enters and at the beginning of your upkeep, each Horror you control gains all activated abilities of target artifact an opponent controls until end of turn. You may spend blue mana as though it were mana of any color to activate those abilities.'),
  c('Ashiok, Wicked Manipulator', 'Legendary Planeswalker — Ashiok', '{3}{B}{B}', 'If you would pay life while your library has at least that many cards in it, exile that many cards from the top of your library instead.\n+1: Look at the top two cards of your library. Exile one of them and put the other into your hand.\n−2: Create two 1/1 black Nightmare creature tokens with "At the beginning of combat on your turn, if a card was put into exile this turn, put a +1/+1 counter on this token."\n−7: Target player exiles the top X cards of their library, where X is the total mana value of cards you own in exile.', { loyalty: '5' }),
  cr('Atalya, Samite Master', 'Legendary Creature — Human Cleric', '{3}{W}{W}', 2, 3, '{X}, {T}: Choose one —\n• Prevent the next X damage that would be dealt to target creature this turn. Spend only white mana on X.\n• You gain X life. Spend only white mana on X.'),
  c('Protective Sphere', 'Enchantment', '{2}{W}', '{1}, Pay 1 life: Prevent all damage that would be dealt to you this turn by a source of your choice that shares a color with the mana spent on this activation cost. (Colorless mana prevents no damage.)'),
  cr('Vodalian War Machine', 'Creature — Wall', '{1}{U}{U}', 0, 4, "Defender (This creature can't attack.)\nTap an untapped Merfolk you control: This creature can attack this turn as though it didn't have defender.\nTap an untapped Merfolk you control: This creature gets +2/+1 until end of turn.\nWhen this creature dies, destroy all Merfolk tapped this turn to pay for its abilities."),
  cr('Balduvian Fallen', 'Creature — Zombie', '{3}{B}', 3, 5, "Cumulative upkeep {1} (At the beginning of your upkeep, put an age counter on this permanent, then sacrifice it unless you pay its upkeep cost for each age counter on it.)\nWhenever this creature's cumulative upkeep is paid, it gets +1/+0 until end of turn for each {B} or {R} spent this way."),
  cr('Balduvian Hydra', 'Creature — Hydra', '{X}{R}{R}', 0, 1, 'This creature enters with X +1/+0 counters on it.\nRemove a +1/+0 counter from this creature: Prevent the next 1 damage that would be dealt to it this turn.\n{R}{R}{R}: Put a +1/+0 counter on this creature. Activate only during your upkeep.'),
  c('Ghostly Flame', 'Enchantment', '{B}{R}', 'Black and/or red permanents and spells are colorless sources of damage.'),
  c('Silhouette', 'Instant', '{1}{U}', 'Choose target creature. If a spell or ability that targets that creature would cause a source to deal damage to that creature this turn, prevent that damage.'),
  cr('Autumn Willow', 'Legendary Creature — Avatar', '{4}{G}{G}', 4, 4, "Shroud (This creature can't be the target of spells or abilities.)\n{G}: Until end of turn, Autumn Willow can be the target of spells and abilities controlled by target player as though it didn't have shroud."),
  cr('Suncleanser', 'Creature — Human Cleric', '{1}{W}', 1, 4, "When this creature enters, choose one —\n• Remove all counters from target creature. It can't have counters put on it for as long as this creature remains on the battlefield.\n• Target opponent loses all counters. That player can't get counters for as long as this creature remains on the battlefield."),
  c('Pyramids', 'Artifact', '{6}', '{2}: Choose one —\n• Destroy target Aura attached to a land.\n• The next time target land would be destroyed this turn, remove all damage marked on it instead.'),
  cr('Foul Emissary', 'Creature — Human Horror', '{2}{G}', 1, 1, 'When this creature enters, look at the top four cards of your library. You may reveal a creature card from among them and put it into your hand. Put the rest on the bottom of your library in any order.\nWhen you sacrifice this creature while casting a spell with emerge, create a 3/2 colorless Eldrazi Horror creature token.'),
];
const get = (n: string) => { const x = CARDS.find((y) => y.name === n); if (!x) throw new Error(n); return x; };
const cardTest = (name: string, what: string, fn: (t: Table) => void, o?: TableOptions) => ct(name, what, fn, o);
const basic = (n: string, t = `Basic Land — ${n}`) => card({ name: n, typeLine: t, oracleText: '' });
const [PLAINS, ISLAND, SWAMP, MOUNTAIN, FOREST] = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].map((n) => basic(n));
const NONBASIC = card({ name: 'Torre', typeLine: 'Land', oracleText: '{T}: Add {R}.' });
const mk = (name: string, manaCost: string, text = 'You gain 1 life.', typeLine = 'Sorcery') => c(name, typeLine, manaCost, text);
const can = (t: Table, o: CardObject, p = o.owner) => castableCards(t.g, p).some((x) => x.id === o.id);
const tapMana = (t: Table, o: CardObject, choice?: string, p = 0) => perform(t.g, p, { type: 'activateMana', perm: o.id, ...(choice && { choice }) } as never);
const pool = (t: Table, p = 0) => [...t.g.players[p].manaPool].sort().join('');
const lands = (t: Table, p = 0) => t.g.battlefield.filter((x) => x.controller === p && /Land/.test(x.obj.card.typeLine));

describe('ondata 32, gruppo c', () => {
  it('le carte si leggono tutte', () => { for (const x of CARDS) expect.soft([x.name, scriptFor(x).unsupported]).toEqual([x.name, []]); });

  // ————— Mana —————
  cardTest('Jegantha, the Wellspring', 'il suo mana paga solo simboli colorati', (t) => {
    t.field(get('Jegantha, the Wellspring'));
    expect(can(t, t.hand(mk('Cinque', '{W}{U}{B}{R}{G}')))).toBe(true);
    const due = t.hand(mk('Due', '{1}{G}'));
    expect(can(t, due)).toBe(false);
    t.field(FOREST);
    expect(can(t, due)).toBe(true);
    expect(can(t, t.hand(mk('Tre', '{2}{G}')))).toBe(false);
  });
  cardTest('Jegantha, the Wellspring', 'nella riserva resta vincolato', (t) => {
    const j = t.field(get('Jegantha, the Wellspring'));
    const f = t.field(FOREST);
    tapMana(t, j);
    expect(pool(t)).toBe('BGRUW');
    const due = t.hand(mk('Due', '{1}{W}'));
    expect(can(t, due)).toBe(true);
    tapMana(t, f, 'G');
    t.cast(due);
    expect(pool(t)).toBe('BGRU');
    expect(planPayment(t.g, 0, parseCost('{1}'))).toBeUndefined();
    expect(planPayment(t.g, 0, parseCost('{G}{R}'))).toBeTruthy();
  }, { human: true });
  cardTest('Celestial Dawn', 'tutto bianco, il bianco vale ogni colore e il resto solo incolore', (t) => {
    t.field(get('Celestial Dawn'));
    t.field(FOREST);
    const verde = t.field(creature('Verde', 2, 2, '', { colors: ['G'] }));
    const altrui = t.field(creature('Verde2', 2, 2, '', { colors: ['G'] }), 1);
    const nera = t.hand(mk('Nera', '{B}'));
    refreshAttachments(t.g);
    expect(colorsOf(t.perm(verde).obj)).toEqual(['W']);
    expect(colorsOf(altrui)).toEqual(['G']);
    expect(colorsOf(nera)).toEqual(['W']);
    expect(can(t, nera)).toBe(true);
    t.perm(lands(t)[0].obj).tapped = true;
    t.g.players[0].manaPool = ['B'];
    expect(can(t, nera)).toBe(false);
    expect(planPayment(t.g, 0, parseCost('{1}'))).toBeTruthy();
    expect(planPayment(t.g, 0, parseCost('{C}'))).toBeTruthy();
  });
  cardTest('False Dawn', 'le fonti danno bianco e il bianco vale ogni colore', (t) => {
    t.fieldN(PLAINS, 2);
    const f = t.field(FOREST);
    t.top(creature());
    t.cast(get('False Dawn'));
    expect(t.handNames()).toEqual(['Orso']);
    expect(manaChoices(t.g, 0, t.perm(f))).toEqual(['W']);
    expect(can(t, t.hand(mk('Blu', '{U}')))).toBe(true);
    t.cast(mk('Rito', '', 'Add {B}{B}{B}.'));
    expect(pool(t)).toBe('WWW');
    t.g.turn++;
    expect(manaChoices(t.g, 0, t.perm(f))).toEqual(['G']);
  });
  cardTest('Piracy', 'si TAPpano le terre altrui, solo per lanciare magie', (t) => {
    t.fieldN(ISLAND, 2);
    const m = t.field(MOUNTAIN, 1);
    t.cast(get('Piracy'));
    const rossa = t.hand(mk('Rossa', '{R}'));
    expect(can(t, rossa)).toBe(true);
    expect(planPayment(t.g, 0, parseCost('{R}'))).toBeUndefined();
    t.cast(rossa);
    expect(t.perm(m).tapped).toBe(true);
    expect(t.life()).toBe(41);
    t.perm(m).tapped = false;
    tapMana(t, m, 'R');
    expect(pool(t)).toBe('R');
    expect(planPayment(t.g, 0, parseCost('{R}'))).toBeUndefined();
    expect(can(t, t.hand(mk('Rossa2', '{R}')))).toBe(true);
    t.perm(m).tapped = false;
    t.g.turn++;
    expect(manaChoices(t.g, 0, t.perm(m))).toEqual([]);
  }, { human: true });
  cardTest('Pale Moon', 'le terre non base danno incolore, per tutti e fino a fine turno', (t) => {
    t.fieldN(ISLAND, 2);
    const n = t.field(NONBASIC, 1), b = t.field(MOUNTAIN, 1);
    t.cast(get('Pale Moon'));
    expect(manaChoices(t.g, 1, t.perm(n))).toEqual(['C']);
    expect(manaChoices(t.g, 1, t.perm(b))).toEqual(['R']);
    t.g.turn++;
    expect(manaChoices(t.g, 1, t.perm(n))).toEqual(['R']);
  });
  cardTest('Harvest Mage', 'le terre danno un mana di un colore a scelta', (t) => {
    const mage = t.field(get('Harvest Mage'));
    t.field(FOREST); const due = t.field(card({ name: 'Doppia', typeLine: 'Land', oracleText: '{T}: Add {C}{C}.' }));
    t.hand(creature());
    t.activate(mage);
    expect(t.handNames()).toEqual([]);
    expect(manaChoices(t.g, 0, t.perm(due)).sort()).toEqual(['B', 'G', 'R', 'U', 'W']);
    tapMana(t, due, 'B');
    expect(pool(t)).toBe('B');
  }, { human: true });
  cardTest('Deep Water', 'le tue terre danno {U}', (t) => {
    const w = t.field(get('Deep Water')); const i = t.field(ISLAND), f = t.field(FOREST), a = t.field(FOREST, 1);
    t.activate(w);
    expect(t.perm(i).tapped).toBe(true);
    expect(manaChoices(t.g, 0, t.perm(f))).toEqual(['U']);
    expect(manaChoices(t.g, 1, t.perm(a))).toEqual(['G']);
  }, { human: true });
  cardTest('Quarum Trench Gnomes', 'la Pianura bersaglio dà incolore, per sempre', (t) => {
    const g = t.field(get('Quarum Trench Gnomes')); const p = t.field(PLAINS, 1);
    t.activate(g, 0, { targets: [{ kind: 'perm', id: p.id }] });
    expect(manaChoices(t.g, 1, t.perm(p))).toEqual(['C']);
    t.g.turn += 5;
    expect(manaChoices(t.g, 1, t.perm(p))).toEqual(['C']);
  });
  const mantieni = (t: Table, x: CardObject, cost: string, pay = true) => {
    t.g.stack.push({ id: t.g.nextId++, kind: 'trigger', source: x, controller: 0, effects: [], text: '', upkeep: { perm: x.id, cost, what: 'Mantenimento cumulativo (2)' } });
    t.act({ type: 'resolve', pay } as never, 0);
  };
  cardTest('Snowfall', "un'Isola dà {U} in più solo per il mantenimento cumulativo", (t) => {
    const s = t.field(get('Snowfall')); t.field(ISLAND);
    expect(planPayment(t.g, 0, parseCost('{U}{U}'))).toBeUndefined();
    mantieni(t, s, '{U}{U}');
    expect(t.onField(s)).toBe(true);
    t.fieldN(basic('Snow-Covered Island', 'Basic Snow Land — Island'), 1);
    mantieni(t, s, '{U}{U}{U}');
    expect(t.onField(s)).toBe(true);
  }, { human: true });
  cardTest('Adarkar Unicorn', 'il suo mana paga solo mantenimenti cumulativi', (t) => {
    const u = t.field(get('Adarkar Unicorn')); const s = t.field(get('Snowfall'));
    expect(can(t, t.hand(mk('Blu', '{U}')))).toBe(false);
    mantieni(t, s, '{1}{U}');
    expect(t.onField(s)).toBe(true);
    expect(t.perm(u).tapped).toBe(true);
  }, { human: true });
  cardTest('North Star', 'una sola magia, col suo costo di mana pagato da qualsiasi mana', (t) => {
    const n = t.field(get('North Star')); t.fieldN(FOREST, 8);
    const a = t.hand(mk('Nera', '{1}{B}')), b = t.hand(mk('Blu', '{U}{U}'));
    expect(can(t, a)).toBe(false);
    t.activate(n);
    expect(can(t, a)).toBe(true);
    t.cast(a);
    expect(t.life()).toBe(41);
    expect(can(t, b)).toBe(false);
    expect(lands(t).filter((x) => !x.tapped).length).toBe(2);
  }, { human: true });
  cardTest('North Star', 'i costi aggiuntivi si pagano normalmente', (t) => {
    const n = t.field(get('North Star')); t.fieldN(FOREST, 8);
    const k = t.hand(mk('Potenziata', '{1}{B}', 'Kicker {R}\nYou gain 1 life. If this spell was kicked, you gain 3 life instead.'));
    t.activate(n);
    expect(planCast(t.g, 0, k)).toBeTruthy();
    expect(planCast(t.g, 0, k, { kicked: true })).toBeUndefined();
  }, { human: true });
  cardTest('Emblazoned Golem', 'la X si paga con colori diversi', (t) => {
    const g = t.hand(get('Emblazoned Golem'));
    t.fieldN(FOREST, 3);
    const w = t.field(card({ name: 'Deserto', typeLine: 'Land', oracleText: '{T}: Add {C}.' }));
    expect(planCast(t.g, 0, g, { kicks11: 1 })).toBeTruthy();
    expect(planCast(t.g, 0, g, { kicks11: 2 })).toBeUndefined();
    t.field(ISLAND);
    expect(planCast(t.g, 0, g, { kicks11: 2 })).toBeTruthy();
    expect(planCast(t.g, 0, g, { kicks11: 3 })).toBeUndefined();
    t.cast(g, { kicks11: 2 } as never);
    expect(t.perm(g).counters).toBe(2);
    expect(t.perm(w).tapped).toBe(true);
  }, { human: true });
  // ————— Costi —————
  cardTest('Drought', 'le magie nere costano una Palude per simbolo, e la scegli tu', (t) => {
    t.field(get('Drought')); const b = t.hand(mk('Nera', '{B}'));
    const ps = [t.field(SWAMP), t.field(SWAMP), t.field(SWAMP)];
    t.cast(b, { noResolve: true });
    expect(t.choice()?.kind).toBe('opt');
    t.pickId('terre32', ps[2].id);
    expect(t.onField(ps[2])).toBe(false);
    expect(t.onField(ps[0]) && t.onField(ps[1])).toBe(true);
    expect(t.life()).toBe(41);
    expect(can(t, t.hand(mk('Tre', '{B}{B}{B}')))).toBe(false);
  }, { human: true });
  cardTest('Drought', 'vale per tutti e per le abilità attivate', (t) => {
    t.field(get('Drought'));
    const x = t.field(creature('Ombra', 1, 1, '{B}: This creature gets +1/+1 until end of turn.'), 1);
    t.fieldN(SWAMP, 5, 1);
    t.g.active = 1; t.g.waitingFor = 1;
    t.activate(x);
    expect(lands(t, 1).length).toBe(4);
    t.fieldN(SWAMP, 1, 2);
    const y = t.field(creature('Ombra', 1, 1, '{B}: This creature gets +1/+1 until end of turn.'), 2);
    t.g.active = 2; t.g.waitingFor = 2;
    expect(activatableAbilities(t.g, 2, t.perm(y))).toEqual([]); // l'IA non resta senza terre
  });
  cardTest('Brutal Suppression', 'i Ribelli sacrificano una terra', (t) => {
    t.field(get('Brutal Suppression'), 1);
    const r = t.field(card({ name: 'Ribelle', typeLine: 'Creature — Human Rebel', power: '1', toughness: '1', oracleText: '{T}: You gain 1 life.' }));
    const o = t.field(card({ name: 'Altro', typeLine: 'Creature — Human', power: '1', toughness: '1', oracleText: '{T}: You gain 1 life.' }));
    expect(activatableAbilities(t.g, 0, t.perm(r)).length).toBe(0);
    expect(activatableAbilities(t.g, 0, t.perm(o)).length).toBe(1);
    t.field(FOREST);
    t.activate(r);
    expect(lands(t).length).toBe(0);
    expect(t.life()).toBe(41);
  }, { human: true });
  cardTest('Convergence of Dominion', 'le abilità dal cimitero costano {2} in meno, col comandante in campo', (t) => {
    t.field(get('Convergence of Dominion'));
    const z = t.grave(creature('Zombi', 2, 2, '{3}{B}: Return this card from your graveyard to your hand.'));
    const u = t.grave(creature('Uno', 2, 2, '{2}: Return this card from your graveyard to your hand.'));
    t.field(SWAMP); t.field(SWAMP);
    const go = (o: CardObject) => t.act({ type: 'graveReturn', card: o.id } as never, 0);
    expect(() => go(z)).toThrow();
    const cm = t.field(creature('Capo', 2, 2, '')); cm.isCommander = true;
    go(z); t.resolve();
    expect(t.handNames()).toEqual(['Zombi']);
    expect(() => go(u)).toThrow();
    t.field(SWAMP); go(u); t.resolve();
    expect(t.handNames()).toEqual(['Zombi', 'Uno']);
  }, { human: true });

  cardTest('Grell Philosopher', 'gli Orrori prendono le abilità attivate, e il blu vale ogni colore', (t) => {
    const a = t.field(card({ name: 'Marchingegno', typeLine: 'Artifact', oracleText: 'Flying\n{R}, {T}: You gain 3 life.\n{B}: This artifact becomes a 2/2 creature until end of turn.' }), 1);
    t.fieldN(ISLAND, 5);
    const g = t.cast(get('Grell Philosopher'), { noResolve: true });
    t.act({ type: 'resolve' }, 0);
    const o = t.field(card({ name: 'Orrore', typeLine: 'Creature — Horror', power: '1', toughness: '1', oracleText: '' }));
    t.act({ type: 'resolve', targets: [{ kind: 'perm', id: a.id }] }, 0);
    expect(t.perm(g).obj.card.oracleText).toMatch(/You gain 3 life/);
    t.fieldN(ISLAND, 1);
    t.activate(o, 0);
    expect(t.life()).toBe(43);
    const r = t.field(card({ name: 'Rossa', typeLine: 'Artifact', oracleText: '{R}: You gain 1 life.' }));
    expect(activatableAbilities(t.g, 0, t.perm(r))).toEqual([]);
  }, { human: true });
  // ————— Punti vita, danno —————
  const ashiok = (t: Table) => { const a = t.field(get('Ashiok, Wicked Manipulator')); t.perm(a).loyalty = 5; return a; };
  cardTest('Ashiok, Wicked Manipulator', 'invece di pagare punti vita esili dal grimorio', (t) => {
    ashiok(t);
    const x = t.field(creature('Pagatore', 1, 1, 'Pay 3 life: This creature gets +1/+1 until end of turn.'));
    t.activate(x);
    expect(t.life()).toBe(40);
    expect(t.g.players[0].exile.length).toBe(3);
    t.g.players[0].library.length = 2;
    t.activate(x);
    expect(t.life()).toBe(37);
    t.castText('You lose 2 life.');
    expect(t.life()).toBe(35);
  }, { human: true });
  cardTest('Ashiok, Wicked Manipulator', 'vale anche per i pagamenti proposti da un innesco', (t) => {
    const a = ashiok(t);
    const c = new Ctx(t.g, 0, a, { id: 1, kind: 'trigger', source: a, controller: 0, effects: [], text: '' }, { k: 'prova', v: {}, a: {} }, undefined);
    c.yes('y', 'paghi 3 punti vita per pescare?'); c.lose(3);
    expect([t.life(), t.exileNames().length]).toEqual([40, 3]);
    c.lose(1);
    expect(t.life()).toBe(39);
  });
  cardTest('Ashiok, Wicked Manipulator', '+1, −2 e −7', (t) => {
    const a = ashiok(t); const p = t.perm(a);
    const y = t.top(creature('Due')), x = t.top(creature('Uno'));
    t.activate(a, 0);
    t.pick([[x.id, y.id].indexOf(x.id)]);
    expect([t.handNames(), t.exileNames()].map((l) => l.length)).toEqual([1, 1]);
    p.loyaltyUsedTurn = -1; delete (p.x11 as Record<string, unknown> | undefined)?.loyN30; t.g.turn += 4;
    t.activate(a, 1);
    const inc = t.g.battlefield.filter((z) => z.obj.card.name === 'Nightmare');
    expect(inc.length).toBe(2);
    t.castText('Exile target creature.', [{ kind: 'perm', id: t.field(creature(), 1).id }]);
    t.act({ type: 'goToCombat' }, 0);
    t.resolve();
    expect(inc.map((z) => z.counters ?? 0)).toEqual([1, 1]);
    t.g.step = 'main1'; t.g.stack = []; t.g.turn += 4; p.loyalty = 7;
    const n = t.g.players[1].library.length, m = t.g.players[0].exile.reduce((s, o) => s + o.card.cmc, 0);
    expect(m).toBeGreaterThan(0);
    t.activate(a, 2, { targets: [{ kind: 'player', id: 1 }] });
    expect(t.g.players[1].library.length).toBe(n - m);
  }, { human: true });
  cardTest('Atalya, Samite Master', 'X solo con mana bianco', (t) => {
    const a = t.field(get('Atalya, Samite Master')); t.fieldN(PLAINS, 2); t.fieldN(FOREST, 3);
    const vita = activatableAbilities(t.g, 0, t.perm(a)).find((x) => /gain X life/i.test(x.ability.text) || x.ability.effects.some((e) => e.kind === 'gainLife'))!;
    expect(() => t.activate(a, vita.index, { x: 3 } as never)).toThrow();
    t.perm(a).tapped = false;
    t.activate(a, vita.index, { x: 2 } as never);
    expect(t.life()).toBe(42);
    t.perm(a).tapped = false; for (const l of lands(t)) l.tapped = false;
    const o = t.field(creature());
    t.activate(a, 1 - vita.index, { x: 2, targets: [{ kind: 'perm', id: o.id }] } as never);
    t.castText('~ deals 3 damage to target creature.', [{ kind: 'perm', id: o.id }]);
    expect(t.perm(o).damage).toBe(1);
  }, { human: true });
  cardTest('Protective Sphere', 'la fonte ha un colore del mana speso', (t) => {
    const s = t.field(get('Protective Sphere')); t.field(MOUNTAIN);
    const r = t.field(creature('Rossa', 3, 3, '', { colors: ['R'] }), 1), g = t.field(creature('Verde', 2, 2, '', { colors: ['G'] }), 1);
    const l = activatableAbilities(t.g, 0, t.perm(s));
    expect(l.map((x) => x.index)).toEqual([3]);
    t.activate(s, 3);
    expect(t.life()).toBe(39);
    expect(t.onField(r)).toBe(true);
    dealDamage(t.g, r, { kind: 'player', id: 0 }, 3); dealDamage(t.g, g, { kind: 'player', id: 0 }, 2);
    expect(t.life()).toBe(37);
    t.g.turn++;
    dealDamage(t.g, r, { kind: 'player', id: 0 }, 3);
    expect(t.life()).toBe(34);
  }, { human: true });
  cardTest('Ghostly Flame', 'le fonti nere e rosse fanno danno incolore', (t) => {
    const r = t.field(creature('Rossa', 3, 3, '', { colors: ['R'] }), 1);
    const p = t.field(creature('Protetta', 2, 4, 'Protection from red'));
    dealDamage(t.g, r, { kind: 'perm', id: p.id }, 2);
    expect(t.perm(p).damage).toBe(0);
    t.field(get('Ghostly Flame'));
    dealDamage(t.g, r, { kind: 'perm', id: p.id }, 2);
    expect(t.perm(p).damage).toBe(2);
    expect(colorsOf(r)).toEqual(['R']);
    // Protective Sphere (pagata col rosso) non trova più fonti rosse.
    const s = t.field(get('Protective Sphere')); t.field(MOUNTAIN);
    t.activate(s, 3);
    dealDamage(t.g, r, { kind: 'player', id: 0 }, 3);
    expect(t.life()).toBe(36);
  }, { human: true });
  cardTest('Silhouette', 'previene i danni di ciò che bersaglia la creatura', (t) => {
    t.fieldN(ISLAND, 2); const o = t.field(creature('Orso', 2, 9)), v = t.field(creature('Lupo', 3, 3));
    t.cast(get('Silhouette'), { targets: [{ kind: 'perm', id: o.id }] });
    t.castText('~ deals 3 damage to target creature.', [{ kind: 'perm', id: o.id }]);
    expect(t.perm(o).damage).toBe(0);
    t.castText('~ deals 2 damage to each creature.');
    expect(t.perm(o).damage).toBe(2);
    expect(t.perm(v).damage).toBe(2);
    dealDamage(t.g, v, { kind: 'perm', id: o.id }, 3);
    expect(t.perm(o).damage).toBe(5);
    t.g.turn++;
    t.castText('~ deals 3 damage to target creature.', [{ kind: 'perm', id: o.id }]);
    expect(t.perm(o).damage).toBe(8);
  });
  const MERF = card({ name: 'Tritone', typeLine: 'Creature — Merfolk', power: '1', toughness: '1', oracleText: '' });
  cardTest('Vodalian War Machine', 'morendo porta con sé i Tritoni TAPpati per lei', (t) => {
    const w = t.field(get('Vodalian War Machine')); const [a, b] = t.fieldN(MERF, 2);
    t.activate(w, 1);
    expect([a, b].filter((x) => t.perm(x).tapped).length).toBe(1);
    expect(t.perm(w).tempBonus?.power).toBe(2);
    t.castText('Destroy target creature.', [{ kind: 'perm', id: w.id }]);
    expect([a, b].filter((x) => t.onField(x)).length).toBe(1);
    expect(t.graveNames()).toContain('Tritone');
  });
  cardTest('Balduvian Fallen', '+1/+0 per ogni {B} o {R} speso nel mantenimento', (t) => {
    const f = t.field(get('Balduvian Fallen')); t.fieldN(FOREST, 2); t.fieldN(SWAMP, 2);
    mantieni(t, f, '{1}{1}{1}'); t.resolve();
    expect(t.onField(f)).toBe(true);
    expect(t.perm(f).tempBonus?.power).toBe(2);
    expect(t.perm(f).tempBonus?.toughness).toBe(0);
    mantieni(t, f, '{1}'); t.resolve();
    expect(t.perm(f).tempBonus?.power).toBe(2);
    mantieni(t, f, '{1}', false);
    expect(t.onField(f)).toBe(false);
  }, { human: true });
  cardTest('Balduvian Hydra', 'segnalini +1/+0 come scudi', (t) => {
    const h = t.field(get('Balduvian Hydra')); t.perm(h).named = { '+1/+0': 2 }; refreshAttachments(t.g);
    t.activate(h, 0);
    expect(t.perm(h).named?.['+1/+0']).toBe(1);
    dealDamage(t.g, t.field(creature(), 1), { kind: 'perm', id: h.id }, 1);
    expect(t.perm(h).damage).toBe(0);
    t.activate(h, 0);
    expect(activatableAbilities(t.g, 0, t.perm(h))).toEqual([]);
  });
  // ————— Bersagli e segnalini —————
  cardTest('Autumn Willow', 'il giocatore scelto la può bersagliare', (t) => {
    const w = t.field(get('Autumn Willow')); t.field(FOREST);
    const pump = () => t.castText('Target creature gets +1/+1 until end of turn.', [{ kind: 'perm', id: w.id }]);
    expect(pump).toThrow();
    t.activate(w, 0, { targets: [{ kind: 'player', id: 0 }] });
    pump();
    expect(t.perm(w).tempBonus?.power).toBe(1);
    t.g.active = 1; t.g.waitingFor = 1;
    expect(() => t.castText('Target creature gets +1/+1 until end of turn.', [{ kind: 'perm', id: w.id }], { by: 1 })).toThrow();
    t.g.active = 0; t.g.waitingFor = 0; t.g.turn++;
    expect(pump).toThrow();
  });
  const sole = (t: Table, mode: number, target: object) => { t.fieldN(PLAINS, 2); const s = t.cast(get('Suncleanser'), { noResolve: true }); t.act({ type: 'resolve' }, 0); t.act({ type: 'resolve', mode, targets: [target] } as never, 0); t.resolve(); return s; };
  cardTest('Suncleanser', 'una creatura senza segnalini finché resta in campo', (t) => {
    const o = t.field(creature(), 1, { counters: 3 });
    const s = sole(t, 0, { kind: 'perm', id: o.id });
    expect(t.perm(o).counters ?? 0).toBe(0);
    const metti = () => t.castText('Put a +1/+1 counter on target creature.', [{ kind: 'perm', id: o.id }]);
    metti();
    expect(t.perm(o).counters ?? 0).toBe(0);
    t.castText('Destroy target creature.', [{ kind: 'perm', id: s.id }]);
    metti();
    expect(t.perm(o).counters).toBe(1);
  }, { human: true });
  cardTest('Suncleanser', 'un avversario senza segnalini', (t) => {
    t.g.players[1].poison = 4; t.g.players[1].energy = 3;
    sole(t, 1, { kind: 'player', id: 1 });
    expect([t.g.players[1].poison, t.g.players[1].energy]).toEqual([0, 0]);
    t.castText('Target player gets a poison counter.', [{ kind: 'player', id: 1 }]);
    expect(t.g.players[1].poison).toBe(0);
  }, { human: true });
  cardTest('Pyramids', "distrugge un'Aura su una terra o protegge una terra", (t) => {
    const p = t.field(get('Pyramids')); t.fieldN(FOREST, 6); const f = lands(t)[0].obj;
    const a = t.field(card({ name: 'Laccio', typeLine: 'Enchantment — Aura', oracleText: 'Enchant land' }), 1); t.perm(a).attachedTo = f.id;
    const b = t.field(card({ name: 'Altra', typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature' }), 1); t.perm(b).attachedTo = t.field(creature(), 1).id;
    expect(() => t.activate(p, 0, { targets: [{ kind: 'perm', id: b.id }] })).toThrow();
    t.activate(p, 0, { targets: [{ kind: 'perm', id: a.id }] });
    expect(t.onField(a)).toBe(false);
    t.activate(p, 1, { targets: [{ kind: 'perm', id: f.id }] });
    const via = () => t.castText('Destroy target land.', [{ kind: 'perm', id: f.id }]);
    via();
    expect(t.onField(f)).toBe(true);
    via();
    expect(t.onField(f)).toBe(false);
  }, { human: true });
  cardTest('Foul Emissary', 'sacrificata per emersione lascia un 3/2', (t) => {
    const e = t.field(get('Foul Emissary')); t.fieldN(ISLAND, 7);
    const m = t.hand(c('Mostro', 'Creature — Eldrazi', '{8}', 'Emerge {5}{U} (You may cast this spell by sacrificing a creature and paying the emerge cost reduced by that creature\'s mana value.)', { power: '5', toughness: '5' }));
    t.cast(m, { alt10: true, cost20: [[e.id]], noResolve: true } as never);
    expect(t.g.stack.length).toBe(2);
    expect(t.g.stack[0].source.id).toBe(m.id);
    t.resolve();
    expect(t.onField(m)).toBe(true);
    expect(t.g.battlefield.filter((x) => x.obj.token || x.obj.isToken).length).toBe(1);
    t.field(get('Foul Emissary'));
    t.castText('Sacrifice a creature.');
    expect(t.g.battlefield.filter((x) => x.obj.token || x.obj.isToken).length).toBeLessThanOrEqual(1);
  }, { human: true });

  // ————— L'IA —————
  cardTest('Protective Sphere', "l'IA la usa contro chi sta per colpirla", (t) => {
    const s = t.field(get('Protective Sphere'), 1); t.field(MOUNTAIN, 1);
    const r = t.field(creature('Rossa', 5, 5, '', { colors: ['R'] }));
    t.act({ type: 'goToCombat' }, 0); t.act({ type: 'declareAttackers', attacks: [{ attacker: r.id, defender: 1 }] }, 0);
    for (let i = 0; i < 20 && t.g.attacks.length && !t.g.stack.length; i++) { const w = t.g.waitingFor; perform(t.g, w, w === 0 ? { type: 'pass' } : decide(t.g, w)); }
    for (let i = 0; i < 20 && t.g.waitingFor !== 0; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    expect(t.onField(s)).toBe(true);
    expect(t.life(1)).toBeGreaterThanOrEqual(39);
  }, { human: true });
  cardTest('Pyramids', "l'IA salva la terra bersagliata e non spreca mana", (t) => {
    const p = t.field(get('Pyramids'), 1); const [f] = t.fieldN(FOREST, 3, 1);
    t.castText('Destroy target land.', [{ kind: 'perm', id: f.id }], { noResolve: true });
    if (t.g.waitingFor === 0) t.act({ type: 'pass' }, 0);
    expect(t.g.waitingFor).toBe(1);
    expect(decide(t.g, 1)).toMatchObject({ type: 'activate', perm: p.id, ability: 1, targets: [{ kind: 'perm', id: f.id }] });
    t.g.stack = []; t.g.active = 1; t.g.waitingFor = 1;
    expect(decide(t.g, 1).type).not.toBe('activate');
  }, { human: true });
  cardTest('North Star', "l'IA la attiva solo se serve", (t) => {
    t.field(get('North Star')); t.fieldN(FOREST, 7);
    expect(decide(t.g, 0).type).not.toBe('activate');
    const m = t.hand(creature('Nera', 5, 5, '', { manaCost: '{2}{B}', cmc: 3 }));
    expect(decide(t.g, 0).type).toBe('activate');
    perform(t.g, 0, decide(t.g, 0)); t.resolve();
    expect(decide(t.g, 0)).toMatchObject({ type: 'cast', card: m.id });
  });
  cardTest('Piracy', "l'IA la lancia quando le apre una magia", (t) => {
    t.fieldN(ISLAND, 3); t.fieldN(MOUNTAIN, 4, 1); const p = t.hand(get('Piracy'));
    expect(decide(t.g, 0).type).not.toBe('cast');
    t.hand(creature('Rossa', 5, 5, '', { manaCost: '{3}{R}', cmc: 4 }));
    expect(decide(t.g, 0)).toMatchObject({ type: 'cast', card: p.id });
  });
});
