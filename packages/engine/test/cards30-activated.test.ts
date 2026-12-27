import { describe, expect } from 'vitest';
import { colorsOf, decide, graveReturnable, hasKw, perform, power, scriptFor, toughness, type CardObject, type GameState } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 30: permanenti con abilità attivate o di lealtà (inneschi ritardati, costi con X, abilità da altre zone…).

const art = (name: string, oracleText = '', extra = {}) => card({ name, typeLine: 'Artifact', oracleText, ...extra });
const ench = (name: string, oracleText = '') => card({ name, typeLine: 'Enchantment', oracleText });
const walker = (name: string, oracleText: string, loyalty = 9) => card({ name, typeLine: `Legendary Planeswalker — ${name}`, oracleText, loyalty: String(loyalty) } as never);
const rainbow = card({ name: 'Arcobaleno', typeLine: 'Land', oracleText: '{T}: Add one mana of any color.' });
const bear = creature('Orso', 2, 2);
const big = creature('Gigante', 5, 5);
const bird = creature('Falco', 1, 1, 'Flying');
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'] });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const you = (id: number) => ({ kind: 'player' as const, id });
const read = (c: Parameters<typeof scriptFor>[0]) => { expect(scriptFor(c).unsupported).toEqual([]); return c; };
/** Mette sul campo una carta controllando che il motore ne legga tutto il testo. */
const put = (t: Table, c: Parameters<typeof scriptFor>[0], owner = 0, o = {}): CardObject => { const x = t.field(read(c), owner, o); const l = Number((c as { loyalty?: string }).loyalty); if (l) t.perm(x).loyalty = l; return x; };
const mana = (t: Table, n: number) => { t.fieldN(rainbow, n); };
const step = (g: GameState) => perform(g, g.waitingFor, g.stack.length ? (g.stack.at(-1)!.choice ? decide(g, g.waitingFor) : g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' }) : g.step === 'block' ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
/** Risolve tutta la pila, scelte comprese (decide l'IA). */
const settle = (t: Table) => { for (let i = 0; i < 60 && t.g.stack.length; i++) step(t.g); };
const endTurn = (g: GameState) => { const n = g.turn; perform(g, 0, { type: 'endTurn' }); for (let i = 0; i < 100 && g.turn === n; i++) step(g); };
const use = (t: Table, o: CardObject, n = 0, extra = {}) => { t.activate(o, n, extra as never); settle(t); };
const pt = (t: Table, o: CardObject) => [power(t.perm(o)), toughness(t.perm(o))];

describe('ondata 30: costi', () => {
  cardTest('Keldon Battlewagon', 'prende la forza della creatura TAPpata come costo', (t) => {
    const k = put(t, creature('Carro', 0, 3, 'Trample\n~ can\'t block.\nTap an untapped creature you control: ~ gets +X/+0 until end of turn, where X is the power of the creature tapped this way.'), 0, { tapped: true });
    const b = t.field(big);
    use(t, k);
    expect(t.perm(b).tapped).toBe(true);
    expect(pt(t, k)).toEqual([5, 3]);
  });
  cardTest('Loreseeker\'s Stone', 'costa di più per ogni carta in mano', (t) => {
    const p = put(t, art('Pietra', '{3}, {T}: Draw three cards. This ability costs {1} more to activate for each card in your hand.'));
    mana(t, 3);
    const h = t.hand(bear);
    expect(() => use(t, p)).toThrow();
    t.g.players[0].hand = t.g.players[0].hand.filter((o) => o !== h);
    use(t, p);
    expect(t.g.players[0].hand).toHaveLength(3);
  });
  cardTest('Crimson Hellkite', 'X si paga solo con mana rosso', (t) => {
    const h = put(t, creature('Drago', 6, 6, 'Flying\n{X}, {T}: ~ deals X damage to target creature. Spend only red mana on X.'));
    const b = t.field(big, 1);
    t.fieldN('Forest', 5);
    // La X offerta non conta le Foreste.
    const g2 = structuredClone(t.g);
    expect(() => perform(g2, 0, { type: 'activate', perm: h.id, ability: 0, x: 5, targets: [perm(b)] } as never)).toThrow();
    mana(t, 5);
    use(t, h, 0, { x: 5, targets: [perm(b)] });
    expect(t.onField(b)).toBe(false);
  });
  cardTest('Martyr of Sands', 'guadagna tre volte le carte bianche rivelate', (t) => {
    const m = put(t, creature('Martire', 1, 1, '{1}, Reveal X white cards from your hand, Sacrifice ~: You gain three times X life.'));
    mana(t, 1);
    for (let i = 0; i < 2; i++) t.hand({ ...bear, name: `Bianco ${i}`, colors: ['W'] });
    t.hand(bear);
    const a = t.life(0);
    use(t, m, 0, { x: 2 });
    expect(t.life(0)).toBe(a + 6);
    expect(t.onField(m)).toBe(false);
    expect(t.g.players[0].hand).toHaveLength(3);
  });
  cardTest('Sphinx of the Chimes', 'scarta due carte non terra con lo stesso nome', (t) => {
    const s = put(t, creature('Sfinge', 5, 6, 'Flying\nDiscard two nonland cards with the same name: Draw four cards.'));
    t.hand(bear); t.hand(big);
    expect(() => use(t, s)).toThrow();
    t.hand(bear);
    use(t, s);
    expect(t.graveNames(0)).toEqual(['Orso', 'Orso']);
    expect(t.g.players[0].hand).toHaveLength(5);
  });
  cardTest('Baba Lysaga', 'perde ogni avversario, ma guadagni e peschi una volta sola', (t) => {
    const b = put(t, creature('Strega', 2, 2, '{T}, Sacrifice up to three permanents: If there were three or more card types among the sacrificed permanents, each opponent loses 3 life, you gain 3 life, and you draw three cards.'));
    t.field(art('Sasso')); t.field(ench('Aria')); t.field('Forest');
    const a = [0, 1, 2, 3].map((i) => t.life(i));
    use(t, b, 0, { x: 3 });
    expect([0, 1, 2, 3].map((i) => t.life(i) - a[i])).toEqual([3, -3, -3, -3]);
    expect(t.g.players[0].hand).toHaveLength(3);
  });
});

describe('ondata 30: da altre zone', () => {
  cardTest('Champion of Stray Souls', 'dal cimitero torna in cima al grimorio', (t) => {
    mana(t, 7);
    const c = t.grave(read(creature('Campione', 4, 4, '{5}{B}{B}: Put ~ from your graveyard on top of your library.')));
    t.act({ type: 'graveReturn', card: c.id }); settle(t);
    expect(t.g.players[0].library[0].id).toBe(c.id);
  });
  cardTest('Winter Soldier', 'torna sul campo con un segnalino finality e allora va in esilio', (t) => {
    mana(t, 2);
    const c = t.grave(read(creature('Soldato', 2, 2, '{2}: Return ~ from your graveyard to the battlefield with a finality counter on it.')));
    t.act({ type: 'graveReturn', card: c.id }); settle(t);
    expect(t.onField(c)).toBe(true);
    t.castText('Destroy target creature.', [perm(c)]);
    expect(t.exileNames(0)).toEqual(['Soldato']);
  });
});

describe('ondata 30: inneschi ritardati e sostituzioni', () => {
  cardTest('Coffin Queen', 'la creatura rubata va in esilio quando la Regina si STAPpa', (t) => {
    const q = put(t, creature('Regina', 1, 1, 'You may choose not to untap ~ during your untap step.\n{2}{B}, {T}: Put target creature card from a graveyard onto the battlefield under your control. When ~ becomes untapped or you lose control of ~, exile that creature.'));
    mana(t, 3);
    const b = t.grave(big, 1);
    use(t, q);
    expect(t.perm(b).controller).toBe(0);
    t.castText('Untap target creature.', [perm(q)]); settle(t);
    expect(t.onField(b)).toBe(false);
    expect(t.exileNames(1)).toEqual(['Gigante']);
  });
  cardTest('Words of Worship', 'la prossima pescata diventa 5 punti vita, la seguente no', (t) => {
    const w = put(t, ench('Parole', '{1}: The next time you would draw a card this turn, you gain 5 life instead.'));
    mana(t, 1);
    const a = t.life(0);
    use(t, w);
    t.castText('Draw two cards.'); settle(t);
    expect(t.life(0)).toBe(a + 5);
    expect(t.g.players[0].hand).toHaveLength(1);
  });
  cardTest('Combine Guildmage', 'le creature che entrano in questo turno hanno un segnalino in più', (t) => {
    const m = put(t, creature('Mago', 2, 2, '{1}{G}, {T}: This turn, each creature you control enters with an additional +1/+1 counter on it.'));
    mana(t, 2);
    use(t, m);
    const b = t.cast(bear); settle(t);
    expect(pt(t, b)).toEqual([3, 3]);
    endTurn(t.g);
    expect(pt(t, b)).toEqual([3, 3]);
  });
  cardTest('Zirilan of the Claw', 'il Drago trovato ha rapidità e va in esilio a fine turno', (t) => {
    const z = put(t, creature('Zirilan', 3, 4, '{1}{R}{R}, {T}: Search your library for a Dragon permanent card, put that card onto the battlefield, then shuffle. That Dragon gains haste until end of turn. Exile it at the beginning of the next end step.'));
    mana(t, 3);
    const d = t.top(creature('Drago', 5, 5, 'Flying', { typeLine: 'Creature — Dragon' }));
    use(t, z);
    expect(hasKw(t.perm(d).obj, 'haste')).toBe(true);
    endTurn(t.g);
    expect(t.onField(d)).toBe(false);
    expect(t.exileNames(0)).toContain('Drago');
  });
  cardTest('Dark Apostle', 'la prossima magia non creatura ha cascata', (t) => {
    const a = put(t, creature('Apostolo', 2, 2, '{3}, {T}: The next noncreature spell you cast this turn has cascade.'));
    mana(t, 6);
    const o = t.top(art('Gingillo', '', { manaCost: '{1}', cmc: 1 }));
    use(t, a);
    t.cast(spell('You gain 1 life.', 'Cura', false, { manaCost: '{3}', cmc: 3 })); settle(t);
    expect(t.onField(o)).toBe(true);
  });
});

describe('ondata 30: bersagli dei danni', () => {
  cardTest('Unerring Sling', 'danni pari alla forza della creatura TAPpata, solo a chi vola in combattimento', (t) => {
    const f = put(t, art('Fionda', '{T}, Tap an untapped creature you control: ~ deals damage equal to the tapped creature\'s power to target attacking or blocking creature with flying.'));
    t.field(big);
    const v = t.field(creature('Aquila', 4, 5, 'Flying'), 1); const n = t.field(bear, 1);
    t.g.attacks = [{ attacker: v.id, defender: 0 }, { attacker: n.id, defender: 0 }] as never;
    use(t, f, 0, { targets: [perm(v)] });
    expect(t.onField(v)).toBe(false);
  });
});

describe('ondata 30: limiti e trasformazioni', () => {
  cardTest('Resilient Roadrunner', 'lo bloccano solo le creature con rapidità', (t) => {
    const r = put(t, creature('Corridore', 2, 2, '{3}: ~ can\'t be blocked this turn except by creatures with haste.'));
    mana(t, 3);
    use(t, r);
    const b = t.field(bear, 1); const h = t.field(creature('Lampo', 2, 2, 'Haste'), 1);
    perform(t.g, 0, { type: 'goToCombat' });
    for (let i = 0; i < 20 && t.g.step !== 'attack'; i++) step(t.g);
    perform(t.g, 0, { type: 'declareAttackers', attacks: [{ attacker: r.id, defender: 1 }] });
    for (let i = 0; i < 20 && t.g.step !== 'block'; i++) step(t.g);
    const go = (x: CardObject) => perform(t.g, 1, { type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: r.id }] } as never);
    expect(() => go(b)).toThrow();
    go(h);
  });
  cardTest('Deadlock Trap', 'le abilità del bersaglio non si attivano in questo turno', (t) => {
    const d = put(t, art('Trappola', '{T}: Tap target creature or planeswalker. Its activated abilities can\'t be activated this turn.'));
    const c = t.field(creature('Mago', 1, 1, '{0}: You gain 1 life.'));
    use(t, c);
    use(t, d, 0, { targets: [perm(c)] });
    expect(() => use(t, c)).toThrow();
  });
  cardTest('Eight-and-a-Half-Tails', 'fa diventare bianchi un permanente o una magia in pila', (t) => {
    const e = put(t, creature('Volpe', 2, 2, '{1}: Target spell or permanent becomes white until end of turn.'));
    mana(t, 2);
    const b = t.field({ ...bear, colors: ['G'] }, 1);
    use(t, e, 0, { targets: [perm(b)] });
    expect(colorsOf(t.perm(b).obj)).toEqual(['W']);
    const s = t.cast(bolt, { targets: [you(1)], noResolve: true });
    t.activate(e, 0, { targets: [{ kind: 'stack', id: t.g.stack.find((x) => x.source.id === s.id)!.id }], noResolve: true } as never);
    for (let i = 0; i < 10 && t.g.stack.length > 1; i++) step(t.g);
    expect(colorsOf(t.g.stack[0].source)).toEqual(['W']);
  });
  cardTest('Jolrael', 'le terre del giocatore diventano 3/3 e restano terre', (t) => {
    const j = put(t, creature('Jolrael', 3, 3, '{T}, Discard two cards: All lands target player controls become 3/3 creatures until end of turn. They\'re still lands.'));
    const f = t.field('Forest', 1); const m = t.field('Forest');
    t.hand(bear); t.hand(bear);
    use(t, j, 0, { targets: [you(1)] });
    expect(pt(t, f)).toEqual([3, 3]);
    expect(t.g.players[0].hand).toHaveLength(0);
    expect(t.perm(m).obj.card.typeLine).not.toMatch(/Creature/);
    t.castText('Destroy target land.', [perm(f)]);
    expect(t.onField(f)).toBe(false);
  });
  cardTest('Arashi', 'colpisce solo la creatura con volare', (t) => {
    const a = put(t, creature('Arashi', 5, 5, '{X}{G}, {T}: ~ deals X damage to target creature with flying.'));
    mana(t, 3);
    const f = t.field(bird, 1); const b = t.field(bear, 1);
    expect(() => perform(structuredClone(t.g), 0, { type: 'activate', perm: a.id, ability: 0, x: 2, targets: [perm(b)] } as never)).toThrow();
    use(t, a, 0, { x: 2, targets: [perm(f)] });
    expect(t.onField(f)).toBe(false);
  });
});

describe('ondata 30: emblemi e lealtà', () => {
  cardTest('Saheeli, Filigree Master', 'i due emblemi: +1/+1 e sconto agli artefatti', (t) => {
    const s = put(t, walker('Saheeli', '−4: You get an emblem with "Artifact creatures you control get +1/+1" and "Artifact spells you cast cost {1} less to cast."'));
    const r = t.field(creature('Robot', 1, 1, '', { typeLine: 'Artifact Creature — Robot' }));
    use(t, s);
    expect(pt(t, r)).toEqual([2, 2]);
    mana(t, 1);
    const a = t.cast(art('Sfera', '', { manaCost: '{2}', cmc: 2 }));
    expect(t.onField(a)).toBe(true);
  });
  cardTest('Goblin Goliath', 'raddoppia i danni agli avversari solo per questo turno', (t) => {
    const g = put(t, creature('Golia', 5, 4, '{3}{R}, {T}: If a source you control would deal damage to an opponent this turn, it deals double that damage to that player instead.'));
    mana(t, 4);
    use(t, g);
    const a = t.life(1); const m = t.life(0);
    t.cast(bolt, { targets: [you(1)] });
    expect(t.life(1)).toBe(a - 6);
    t.cast(bolt, { targets: [you(0)] });
    expect(t.life(0)).toBe(m - 3);
    endTurn(t.g);
    expect(t.g.emblems ?? []).toHaveLength(0);
  });
  cardTest('Tamiyo, the Moon Sage', 'niente limite di mano, e le carte tornano dal cimitero', (t) => {
    const s = put(t, walker('Tamiyo', '−8: You get an emblem with "You have no maximum hand size" and "Whenever a card is put into your graveyard from anywhere, you may return it to your hand."'));
    use(t, s);
    const b = t.field(bear);
    t.castText('Destroy target creature.', [perm(b)]); settle(t);
    expect(t.handNames(0)).toContain('Orso');
    for (let i = 0; i < 10; i++) t.hand(big);
    const n = t.g.players[0].hand.length;
    endTurn(t.g);
    expect(t.g.players[0].hand.length).toBe(n);
  });
  cardTest('Huatli, Warrior Poet', 'divide X danni e chi li subisce non può bloccare', (t) => {
    const h = put(t, walker('Huatli', '−X: ~ deals X damage divided as you choose among any number of target creatures. Creatures dealt damage this way can\'t block this turn.'));
    const b = t.field(bear, 1);
    use(t, h, 0, { x: 2 });
    expect(t.onField(b)).toBe(false);
    expect(t.perm(h).loyalty).toBe(7);
  });
  cardTest('Loot, the Nexus', 'un mana per ogni forza diversa', (t) => {
    const l = put(t, creature('Loot', 1, 3, '{T}: Choose a color. Add one mana of that color for each different power among creatures you control.'));
    t.field(bear); t.field(bear); t.field(big);
    use(t, l);
    expect(t.g.players[0].manaPool).toHaveLength(3);
  });
});

describe('ondata 30: ritorni dal cimitero letti prima solo dal campo', () => {
  cardTest('Retrofitted Transmogrant', 'torna TAPpata con due segnalini +1/+1', (t) => {
    for (let i = 0; i < 4; i++) t.field(card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '({T}: Add {B}.)' }));
    const o = t.grave(creature('Rottame', 1, 1, '{3}{B}: Return this card from your graveyard to the battlefield tapped with two +1/+1 counters on it.'));
    expect(graveReturnable(t.g, 0)).toContain(o);
    t.act({ type: 'graveReturn', card: o.id }); t.resolve();
    expect(t.perm(o).tapped).toBe(true);
    expect(t.perm(o).counters).toBe(2);
  });
});
