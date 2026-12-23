import { describe, expect } from 'vitest';
import type { Card } from '@iac/cards';
import { decide, hasKw, perform, power, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 30, inneschi su altri eventi: le carte scritte a passi (mechanics/w30-trigother-*.ts) dentro partite vere.

const run = (g: GameState) => { for (let i = 0; i < 60 && g.stack.length; i++) perform(g, g.waitingFor, decide(g, g.waitingFor)); };
const ok = (c: Card) => { expect(scriptFor(c).unsupported).toEqual([]); return c; };
const ench = (name: string, oracleText: string) => ok(card({ name, typeLine: 'Enchantment', oracleText }));
const art = (name: string, oracleText: string, sub = '') => ok(card({ name, typeLine: `Artifact${sub}`, oracleText }));
const cast = (t: Table, c: Card, o: object = {}): CardObject => { const x = t.cast(c, { ...o, noResolve: true }); run(t.g); return x; };
const attack = (t: Table, ids: number[], defender = 1) => { t.act({ type: 'goToCombat' }); run(t.g); t.act({ type: 'declareAttackers', attacks: ids.map((attacker) => ({ attacker, defender })) }); };
const step = (g: GameState) => perform(g, g.waitingFor, g.step === 'block' && !g.stack.length ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
const until = (g: GameState, f: () => boolean) => { for (let i = 0; i < 300 && !f(); i++) step(g); };
const bear = creature('Orso', 2, 2);
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });

describe('ondata 30: inneschi su altri eventi', () => {
  cardTest('Laelia, the Blade Reforged', 'le carte esiliate dal grimorio le danno un segnalino (uno solo per gruppo)', (t) => {
    const l = t.field(ok(creature('Laelia, the Blade Reforged', 2, 2, 'Haste\nWhenever Laelia attacks, exile the top card of your library. You may play that card this turn.\nWhenever one or more cards are put into exile from your library and/or your graveyard, put a +1/+1 counter on Laelia.', { typeLine: 'Legendary Creature — Spirit Warrior' })));
    t.castText('Exile the top two cards of your library. You may play them this turn.');
    run(t.g);
    expect(t.perm(l).counters).toBe(1);
  });

  cardTest('Rings of Brighthearth', 'pagando {2} si copia un\'abilità attivata', (t) => {
    t.field(art('Rings of Brighthearth', "Whenever you activate an ability, if it isn't a mana ability, you may pay {2}. If you do, copy that ability. You may choose new targets for the copy."));
    for (let i = 0; i < 3; i++) t.field('Forest');
    const a = t.field(art('Globo', '{T}: Draw a card.'));
    t.activate(a, 0, { noResolve: true });
    run(t.g);
    expect(t.g.players[0].hand.length).toBe(2);
  });

  cardTest('Illusionist\'s Bracers', 'copia solo le abilità della creatura equipaggiata', (t) => {
    const e = t.field(art("Illusionist's Bracers", "Whenever an ability of equipped creature is activated, if it isn't a mana ability, copy that ability. You may choose new targets for the copy.\nEquip {3}", ' — Equipment'));
    const c = t.field(ok(creature('Mago', 1, 1, '{T}: Draw a card.')));
    const d = t.field(ok(creature('Altro', 1, 1, '{T}: Draw a card.')));
    t.perm(e).attachedTo = c.id;
    t.activate(d, 0, { noResolve: true }); run(t.g);
    expect(t.g.players[0].hand.length).toBe(1);
    t.activate(c, 0, { noResolve: true }); run(t.g);
    expect(t.g.players[0].hand.length).toBe(3);
  });

  cardTest('Charismatic Conqueror', 'chi non TAPpa la creatura regala un Vampiro', (t) => {
    t.field(ok(creature('Charismatic Conqueror', 2, 2, "Vigilance\nWhenever an artifact or creature an opponent controls enters untapped, they may tap that permanent. If they don't, you create a 1/1 white Vampire creature token with lifelink.")));
    t.g.active = t.g.waitingFor = 1;
    const x = cast(t, bear, { by: 1 });
    expect(t.perm(x).tapped || t.tokens().length === 1).toBe(true);
    expect(t.perm(x).tapped && t.tokens().length > 0).toBe(false);
  });

  cardTest('Consuming Aberration', 'gli avversari macinano fino a una terra', (t) => {
    t.field(ok(creature('Consuming Aberration', 0, 0, "Consuming Aberration's power and toughness are each equal to the number of cards in your opponents' graveyards.\nWhenever you cast a spell, each opponent reveals cards from the top of their library until they reveal a land card, then puts those cards into their graveyard.")), 0, { counters: 1 });
    t.top(bear, 1);
    cast(t, bear);
    expect([1, 2, 3].map((p) => t.g.players[p].graveyard.length)).toEqual([2, 1, 1]);
  });

  cardTest('Kodama of the East Tree', 'il permanente messo dalla mano non fa ripartire l\'abilità', (t) => {
    t.field(ok(creature('Kodama of the East Tree', 6, 6, "Reach\nWhenever another permanent you control enters, if it wasn't put onto the battlefield with this ability, you may put a permanent card with equal or lesser mana value from your hand onto the battlefield.")));
    t.hand(bear); t.hand(bear);
    cast(t, creature('Primo', 3, 3, '', { cmc: 3 }));
    expect(t.fieldNames(0).filter((n) => n === 'Orso').length).toBe(1);
  });

  cardTest('Keeper of the Accord', 'il Soldato arriva solo se quell\'avversario ha più creature', (t) => {
    t.field(ok(creature('Keeper of the Accord', 3, 4, "At the beginning of each opponent's end step, if that player controls more creatures than you, create a 1/1 white Soldier creature token.\nAt the beginning of each opponent's end step, if that player controls more lands than you, you may search your library for a basic Plains card, put it onto the battlefield tapped, then shuffle.")));
    t.fieldN(bear, 3, 1);
    t.g.active = t.g.waitingFor = 1;
    until(t.g, () => t.g.active !== 1);
    expect(t.tokens().length).toBe(1);
  });

  cardTest('Generous Patron', 'un segnalino su una creatura altrui fa pescare, su una propria no', (t) => {
    t.field(ok(creature('Generous Patron', 1, 4, "When this creature enters, support 2.\nWhenever you put one or more counters on a creature you don't control, draw a card.")));
    const mine = t.field(bear), his = t.field(bear, 1);
    t.castText('Put a +1/+1 counter on target creature.', [perm(mine)]); run(t.g);
    expect(t.g.players[0].hand.length).toBe(0);
    t.castText('Put a +1/+1 counter on target creature.', [perm(his)]); run(t.g);
    expect(t.g.players[0].hand.length).toBe(1);
  });

  cardTest('Belladonna Took', 'tre effetti diversi alla prima, seconda e terza volta', (t) => {
    const b = t.field(ok(creature('Belladonna Took', 1, 1, "Whenever a token you control enters, you gain 1 life if this is the first time this ability has resolved this turn. If it's the second time, draw a card. If it's the third time, put a +1/+1 counter on each creature you control.")));
    for (let i = 0; i < 3; i++) { t.castText('Create a 1/1 green Elf creature token.'); run(t.g); }
    expect([t.life(), t.g.players[0].hand.length, t.perm(b).counters]).toEqual([41, 1, 1]);
  });

  cardTest('Hedge Shredder', 'le terre macinate entrano TAPpate', (t) => {
    t.field(art('Hedge Shredder', 'Whenever this Vehicle attacks, you may mill two cards.\nWhenever one or more land cards are put into your graveyard from your library, put them onto the battlefield tapped.\nCrew 1', ' — Vehicle'));
    t.castText('Mill three cards.'); run(t.g);
    const f = t.g.battlefield.filter((x) => x.controller === 0 && x.obj.card.name === 'Forest');
    expect(f.length).toBe(3);
    expect(f.every((x) => x.tapped)).toBe(true);
  });

  cardTest('Champions of Minas Tirith', 'senza pagare, il monarca non si può attaccare', (t) => {
    t.field(ok(creature('Champions of Minas Tirith', 4, 4, "When this creature enters, you become the monarch.\nAt the beginning of combat on each opponent's turn, if you're the monarch, that opponent may pay {X}, where X is the number of cards in their hand. If they don't, they can't attack you this combat.")));
    t.g.monarch = 0;
    const x = t.field(bear, 1);
    t.hand(bear, 1);
    t.g.active = t.g.waitingFor = 1;
    t.act({ type: 'goToCombat' }); run(t.g);
    // L'IA ci prova: l'attacco non è permesso e viene tolto.
    t.act({ type: 'declareAttackers', attacks: [{ attacker: x.id, defender: 0 }] });
    expect(t.g.attacks).toEqual([]);
  });

  cardTest('Ghyrson Starn, Kelermorph', 'due danni in più a chi ne ha subito esattamente uno', (t) => {
    t.field(ok(creature('Ghyrson Starn, Kelermorph', 3, 2, 'Ward {2}\nThree Autostubs — Whenever another source you control deals exactly 1 damage to a permanent or player, Ghyrson Starn deals 2 damage to that permanent or player.')));
    t.castText('~ deals 1 damage to any target.', [{ kind: 'player', id: 2 }]); run(t.g);
    expect(t.life(2)).toBe(37);
    t.castText('~ deals 2 damage to any target.', [{ kind: 'player', id: 2 }]); run(t.g);
    expect(t.life(2)).toBe(35);
  });

  cardTest('Zada, Hedron Grinder', 'la magia che bersaglia solo lei si copia per le altre creature', (t) => {
    const z = t.field(ok(creature('Zada, Hedron Grinder', 3, 3, 'Whenever you cast an instant or sorcery spell that targets only Zada, copy that spell for each other creature you control that the spell could target. Each copy targets a different one of those creatures.')));
    const a = t.field(bear), b = t.field(bear), c = t.field(bear, 1);
    cast(t, spell('Target creature gains flying until end of turn.', 'Volo', true), { targets: [perm(z)] });
    expect([z, a, b, c].map((o) => hasKw(t.perm(o).obj, 'flying'))).toEqual([true, true, true, false]);
  });

  cardTest('The Ur-Dragon', 'tanti Draghi all\'attacco, tante carte', (t) => {
    const u = t.field(ok(creature('The Ur-Dragon', 10, 10, 'Flying\nWhenever one or more Dragons you control attack, draw that many cards, then you may put a permanent card from your hand onto the battlefield.', { typeLine: 'Legendary Creature — Dragon Avatar' })));
    const d = t.field(creature('Drago', 4, 4, '', { typeLine: 'Creature — Dragon' }));
    const n = t.g.players[0].library.length;
    attack(t, [u.id, d.id]);
    run(t.g);
    expect(n - t.g.players[0].library.length).toBe(2);
  });

  cardTest('Valkyrie\'s Call', 'la creatura torna come Angelo volante', (t) => {
    t.field(ench("Valkyrie's Call", "Whenever a nontoken, non-Angel creature you control dies, return that card to the battlefield under its owner's control with a +1/+1 counter on it. It has flying and is an Angel in addition to its other types."));
    const x = t.field(bear);
    t.castText('Destroy target creature.', [perm(x)]); run(t.g);
    const y = t.g.battlefield.find((q) => q.obj.card.name === 'Orso')!;
    expect(power(y)).toBe(3);
    expect(hasKw(y.obj, 'flying')).toBe(true);
    expect(y.obj.card.typeLine).toContain('Angel');
  });

  cardTest('Krark, the Thumbless', 'la magia torna in mano o si copia', (t) => {
    t.field(ok(creature('Krark, the Thumbless', 2, 2, 'Whenever you cast an instant or sorcery spell, flip a coin. If you lose the flip, return that spell to its owner\'s hand. If you win the flip, copy that spell, and you may choose new targets for the copy.\nPartner')));
    cast(t, spell('You gain 3 life.', 'Cura', true));
    expect([[40, 1], [46, 0]]).toContainEqual([t.life(), t.g.players[0].hand.length]);
  });

  cardTest('Well of Lost Dreams', 'un umano sceglie quanto pagare', (t) => {
    t.field(art('Well of Lost Dreams', 'Whenever you gain life, you may pay {X}, where X is less than or equal to the amount of life you gained. If you do, draw X cards.'));
    for (let i = 0; i < 4; i++) t.field('Forest');
    t.castText('You gain 3 life.');
    expect(t.choice()?.kind).toBe('opt');
    t.pick([2]); // X = 2
    t.pick([0]); // sì
    expect(t.g.players[0].hand.length).toBe(2);
  }, { human: true });
});
