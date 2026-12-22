import { describe, expect } from 'vitest';
import type { Card } from '@iac/cards';
import { decide, hasKw, hasSubtype, isCreature, perform, power, scriptFor, toughness, type CardObject, type GameState } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 29, inneschi: teste nuove, ritorni dal cimitero, gruppi, durate, pedine descritte per intero, effetti rimandati.

const elf = creature('Elfo', 1, 1, '', { typeLine: 'Creature — Elf Druid', cmc: 1 });
const bear = creature('Orso', 2, 2);
const giant = creature('Gigante', 6, 6, '', { cmc: 6 });
const ench = (name: string, oracleText: string) => card({ name, typeLine: 'Enchantment', oracleText });
const art = (name: string, oracleText = '') => card({ name, typeLine: 'Artifact', oracleText, cmc: 1 });
const kill = spell('Destroy target creature.', 'Colpo', true);
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'] });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const run = (g: GameState) => { for (let i = 0; i < 40 && g.stack.length; i++) perform(g, g.waitingFor, decide(g, g.waitingFor)); };
const step = (g: GameState) => perform(g, g.waitingFor, g.step === 'block' && !g.stack.length ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
const until = (g: GameState, f: () => boolean) => { for (let i = 0; i < 300 && !f(); i++) step(g); };
const attack = (t: Table, ids: number[], defender = 1) => {
  t.act({ type: 'goToCombat' });
  run(t.g);
  t.act({ type: 'declareAttackers', attacks: ids.map((attacker) => ({ attacker, defender })) });
};
const ok = (c: Card) => { expect(scriptFor(c).unsupported).toEqual([]); return c; };
const cr = (text: string, extra: Partial<Card> = {}, p = 2, q = 2) => ok(creature('Prova', p, q, text, extra));
const named = (t: Table, name: string, who?: number) => t.g.battlefield.filter((x) => x.obj.card.name.startsWith(name) && (who === undefined || x.controller === who));
const cast = (t: Table, c: Card, o: object = {}): CardObject => { const x = t.cast(c, { ...o, noResolve: true }); run(t.g); return x; };

describe('ondata 29: teste d\'innesco', () => {
  cardTest('Ral, Storm Conduit', 'lanciare e copiare fanno scattare due inneschi separati', (t) => {
    t.field(ok(ench('Condotto', 'Whenever you cast or copy an instant or sorcery spell, you gain 1 life.')));
    const l = t.life(0);
    cast(t, spell('You gain 5 life.'));
    expect(t.life(0)).toBe(l + 6);
  });
  cardTest('Prosper, Tome-Bound', 'una magia dalla mano non conta come carta giocata dall\'esilio', (t) => {
    t.field(ok(ench('Patto', 'Whenever you play a card from exile, create a Treasure token.')));
    cast(t, bear);
    expect(named(t, 'Tesoro').length).toBe(0);
  });
  cardTest('Bloodline Pretender', 'guarda il tipo di creatura scelto', (t) => {
    const p = t.field(cr('Whenever another creature you control of the chosen type enters, put a +1/+1 counter on ~.'));
    t.perm(p).chosenType = 'Elf';
    cast(t, bear);
    expect(t.perm(p).counters ?? 0).toBe(0);
    cast(t, elf);
    expect(t.perm(p).counters).toBe(1);
  });
  cardTest('Pollywog Prodigy', 'valore di mana minore della forza', (t) => {
    t.field(cr('Whenever you cast a noncreature spell with mana value less than ~\'s power, you gain 1 life.'));
    const l = t.life(0);
    cast(t, spell('Draw a card.', 'Piccola', false, { cmc: 1 }));
    expect(t.life(0)).toBe(l + 1);
    cast(t, spell('Draw a card.', 'Grande', false, { cmc: 2 }));
    expect(t.life(0)).toBe(l + 1);
  });
  cardTest('Namor the Sub-Mariner', '"that many" sono i simboli blu del costo', (t) => {
    t.field(cr('Whenever you cast a noncreature spell with one or more blue mana symbols in its mana cost, create that many 1/1 blue Merfolk creature tokens.'));
    t.g.players[0].manaPool.push('U', 'U', 'U');
    cast(t, spell('Draw a card.', 'Onda', false, { manaCost: '{U}{U}', cmc: 2 }));
    expect(named(t, 'Merfolk').length).toBe(2);
  });
  cardTest('Mazirek, Kraul Death Priest', 'solo il sacrificio di un altro permanente', (t) => {
    const m = t.field(cr('Whenever a player sacrifices another permanent, put a +1/+1 counter on ~.'));
    t.field(bear);
    cast(t, spell('Sacrifice a creature.', 'Rito'));
    expect((t.onField(m) ? t.perm(m).counters ?? 0 : 1)).toBe(1);
  });
  cardTest('Soul Warden', '"Whenever a creature enters" vale anche per le creature degli altri', (t) => {
    t.field(ench('Fiamma', 'Whenever a creature enters, you gain 1 life.'), 1);
    const l = t.life(1);
    cast(t, bear);
    expect(t.life(1)).toBe(l + 1);
  });
  cardTest('Oloro, Ageless Ascetic', 'Eminenza: vale dalla zona di comando', (t) => {
    const o = t.obj(cr('At the beginning of your upkeep, if ~ is in the command zone, you gain 2 life.'));
    t.g.players[1].commandZone.push({ ...o, owner: 1 });
    const l = t.life(1);
    perform(t.g, 0, { type: 'endTurn' });
    until(t.g, () => t.g.active === 1 && t.g.step === 'main1');
    expect(t.life(1)).toBe(l + 2);
  });
});

describe('ondata 29: ritorni', () => {
  cardTest('Marchesa, the Black Rose', 'la creatura con segnalini torna alla fine del turno', (t) => {
    t.field(ok(ench('Rosa', 'Whenever a creature you control with a +1/+1 counter on it dies, return that card to the battlefield under your control at the beginning of the next end step.')));
    const [a, b] = [t.field(bear, 0, { counters: 1 }), t.field(elf)];
    cast(t, kill, { targets: [perm(a)] });
    cast(t, kill, { targets: [perm(b)] });
    expect(t.onField(a)).toBe(false);
    perform(t.g, 0, { type: 'endTurn' });
    until(t.g, () => t.g.active === 1);
    expect([t.onField(a), t.onField(b)]).toEqual([true, false]);
  });
  cardTest('Nethroi, Apex of Death', 'rispetta il totale della forza', (t) => {
    const [g, a, b] = [t.grave(giant), t.grave(giant), t.grave(bear)];
    cast(t, cr('When ~ enters, return any number of target creature cards with total power 10 or less from your graveyard to the battlefield.'));
    expect([g, a, b].filter((o) => t.onField(o)).length).toBe(2);
  });
  cardTest('Jackdaw Savior', 'valore di mana minore di quello della creatura morta', (t) => {
    t.field(ok(ench('Salvatore', 'Whenever a creature you control dies, return another target creature card with lesser mana value from your graveyard to the battlefield.')));
    const [g, e] = [t.grave(giant), t.grave(elf)];
    const a = t.field(bear);
    cast(t, kill, { targets: [perm(a)] });
    expect([t.onField(g), t.onField(e), t.onField(a)]).toEqual([false, true, false]);
  });
  cardTest('Edea, Possessed Sorceress', '"it" è la creatura morta, non la carta dell\'innesco', (t) => {
    const e = t.field(cr('Whenever a creature you control but don\'t own dies, return it to the battlefield under its owner\'s control and you draw a card.'));
    const a = t.field(bear, 1, { controller: 0 });
    cast(t, kill, { targets: [perm(a)] });
    expect([t.onField(e), t.perm(a).controller]).toEqual([true, 1]);
  });
  cardTest('Edgar, Charmed Groom', 'torna trasformato', (t) => {
    const e = t.field(ok(card({ name: 'Edgar // Bara', typeLine: 'Creature — Vampire', oracleText: 'When Edgar dies, return it to the battlefield transformed under its owner\'s control.', layout: 'transform', power: '4', toughness: '4', faces: [
      { name: 'Edgar', typeLine: 'Creature — Vampire', oracleText: 'When Edgar dies, return it to the battlefield transformed under its owner\'s control.', manaCost: '', power: '4', toughness: '4' },
      { name: 'Bara', typeLine: 'Artifact', oracleText: '', manaCost: '' },
    ] as never })));
    cast(t, kill, { targets: [perm(e)] });
    expect([t.onField(e), isCreature(t.perm(e).obj)]).toEqual([true, false]);
  });
  cardTest('Admonition Angel', 'le carte esiliate con lei tornano quando se ne va', (t) => {
    const a = t.hand(cr('When ~ enters, exile target creature card from a graveyard.\nWhen ~ leaves the battlefield, return all cards exiled with it to the battlefield under their owners\' control.'));
    const b = t.grave(bear, 1);
    cast(t, a as never);
    expect(t.g.players[1].exile.some((o) => o.id === b.id)).toBe(true);
    cast(t, kill, { targets: [perm(a)] });
    expect(t.perm(b).controller).toBe(1);
  });
});

describe('ondata 29: gruppi e durate', () => {
  cardTest('Slinn Voda, the Rising Deep', 'tutte tranne alcuni tipi', (t) => {
    const [e, b] = [t.field(elf, 1), t.field(bear, 1)];
    cast(t, cr('When ~ enters, return all creatures to their owners\' hands except for Elves and Bears.'));
    expect([t.onField(e), t.onField(b)]).toEqual([true, true]);
    const g = t.field(creature('Uomo', 1, 1, '', { typeLine: 'Creature — Human' }), 1);
    cast(t, cr('When ~ enters, return all creatures to their owners\' hands except for Elves and Bears.'));
    expect(t.onField(g)).toBe(false);
  });
  cardTest('Temporary Lockdown', 'i permanenti tornano quando se ne va', (t) => {
    const [e, g] = [t.field(elf, 1), t.field(giant, 1)];
    const c = cast(t, cr('When ~ enters, exile each creature with mana value 1 or less until ~ leaves the battlefield.'));
    expect([t.onField(e), t.onField(g)]).toEqual([false, true]);
    cast(t, kill, { targets: [perm(c)] });
    expect(t.onField(e)).toBe(true);
  });
  cardTest('Awakener Druid', 'la terra è una creatura finché resta il Druido', (t) => {
    const f = t.field(card({ name: 'Foresta', typeLine: 'Basic Land — Forest', oracleText: '' }));
    const d = cast(t, cr('When ~ enters, target Forest becomes a 4/5 green Treefolk creature for as long as ~ remains on the battlefield. It\'s still a land.'));
    expect([isCreature(t.perm(f).obj), power(t.perm(f)), toughness(t.perm(f)), hasSubtype(t.perm(f).obj, 'Treefolk')]).toEqual([true, 4, 5, true]);
    cast(t, kill, { targets: [perm(d)] });
    expect(isCreature(t.perm(f).obj)).toBe(false);
  });
  cardTest('Extraction Specialist', '"that creature" è quella tornata dal cimitero', (t) => {
    const e = t.grave(elf);
    const x = cast(t, cr('When ~ enters, return target creature card with mana value 2 or less from your graveyard to the battlefield. That creature can\'t attack or block for as long as you control ~.'));
    expect(t.perm(e).bonus?.cantAttackOrBlock).toBe(true);
    expect(t.perm(x).bonus?.cantAttackOrBlock).toBeFalsy();
  });
  cardTest('Grasp of Fate', 'al massimo un permanente per avversario', (t) => {
    t.field(bear, 1); t.field(giant, 1); t.field(elf, 2);
    cast(t, cr('When ~ enters, for each opponent, exile up to one target nonland permanent that player controls until ~ leaves the battlefield.'));
    expect([1, 2].map((p) => t.g.battlefield.filter((x) => x.controller === p).length)).toEqual([1, 0]);
  });
  cardTest('Master Symmetrist', '"it gains" è la creatura che attacca', (t) => {
    const m = t.field(cr('Whenever a creature you control with power equal to its toughness attacks, it gains trample until end of turn.', {}, 2, 3));
    const b = t.field(bear);
    attack(t, [b.id]);
    run(t.g);
    expect([hasKw(t.perm(b).obj, 'trample'), hasKw(t.perm(m).obj, 'trample')]).toEqual([true, false]);
  });
  cardTest('Archfiend of Depravity', 'il giocatore tiene due creature', (t) => {
    t.field(ok(ench('Arcidemone', 'At the beginning of each opponent\'s end step, that player chooses up to two creatures they control, then sacrifices the rest.')), 1);
    for (const c of [elf, bear, giant, bear]) t.field(c);
    perform(t.g, 0, { type: 'endTurn' });
    until(t.g, () => t.g.active === 1);
    expect(t.g.battlefield.filter((x) => x.controller === 0).length).toBe(2);
  });
});

describe('ondata 29: pedine e quantità', () => {
  cardTest('Mabel, Heir to Cragflame', 'pedina Equipaggiamento con nome e abilità', (t) => {
    cast(t, cr('When ~ enters, create Cragflame, a legendary colorless Equipment artifact token with "Equipped creature gets +1/+1 and has vigilance, trample, and haste" and equip {2}.'));
    const c = named(t, 'Cragflame')[0];
    expect([hasSubtype(c.obj, 'Equipment'), scriptFor(c.obj.card).unsupported.length, !!scriptFor(c.obj.card).equipBonus]).toEqual([true, 0, true]);
  });
  cardTest('Reef Worm', 'ogni pedina ne lascia una più grande', (t) => {
    const w = t.field(cr('When ~ dies, create a 3/3 blue Fish creature token with "When this creature dies, create a 6/6 blue Whale creature token with \'When this creature dies, create a 9/9 blue Kraken creature token.\'"'));
    cast(t, kill, { targets: [perm(w)] });
    cast(t, kill, { targets: [perm(named(t, 'Fish')[0].obj)] });
    cast(t, kill, { targets: [perm(named(t, 'Whale')[0].obj)] });
    expect(power(named(t, 'Kraken')[0])).toBe(9);
  });
  cardTest('Stampede Surfer', 'una pedina che attacca ogni avversario', (t) => {
    const s = t.field(cr('Whenever ~ attacks, for each opponent, you create a 2/2 green Boar creature token that\'s tapped and attacking that opponent.'));
    attack(t, [s.id]);
    until(t.g, () => named(t, 'Boar').length > 0);
    const ids = named(t, 'Boar').map((x) => x.obj.id);
    expect(t.g.attacks.filter((a) => ids.includes(a.attacker)).map((a) => a.defender).sort()).toEqual([1, 2, 3]);
  });
  cardTest('Skyclave Apparition', 'la pedina va al proprietario della carta esiliata', (t) => {
    const g = t.field(giant, 1);
    const a = cast(t, cr('When ~ enters, exile target creature an opponent controls.\nWhen ~ leaves the battlefield, the exiled card\'s owner creates an X/X blue Illusion creature token, where X is the mana value of the exiled card.'));
    expect(t.onField(g)).toBe(false);
    cast(t, kill, { targets: [perm(a)] });
    const i = named(t, 'Illusion', 1);
    expect([i.length, power(i[0])]).toEqual([1, 6]);
  });
  cardTest('Uugguu, the Omniplasm', 'copie della creatura già morta', (t) => {
    t.field(ok(ench('Melma', 'Whenever another nontoken creature you control dies, create two tokens that are copies of that creature, except they\'re 2/2 and they aren\'t legendary.')));
    const g = t.field(giant);
    cast(t, kill, { targets: [perm(g)] });
    expect(named(t, 'Gigante').map(power)).toEqual([2, 2]);
  });
  cardTest('Blastoneuron', 'la pedina torna copia della carta esiliata e si sacrifica lei', (t) => {
    t.grave(elf);
    const b = cast(t, cr('When ~ enters, exile target creature card with mana value 3 or less from your graveyard. Create a token that\'s a copy of it. That token gains haste. Sacrifice it at the beginning of the next end step.'));
    expect(named(t, 'Elfo').length).toBe(1);
    perform(t.g, 0, { type: 'endTurn' });
    until(t.g, () => t.g.active === 1);
    expect([named(t, 'Elfo').length, t.onField(b)]).toEqual([0, true]);
  });
  cardTest('Bard\'s Company', 'Reclutare: Umano solo se si scarta una non terra', (t) => {
    t.hand(giant); t.hand(giant);
    cast(t, cr('When ~ enters, recruit.'));
    const n = t.g.players[0].graveyard.filter((o) => o.card.name === 'Gigante').length;
    expect(named(t, 'Human').length).toBe(n);
  });
  cardTest('Mogg Maniac', '"that much" con un bersaglio', (t) => {
    const m = t.field(cr('Whenever ~ is dealt damage, it deals that much damage to target opponent or planeswalker.', {}, 1, 5));
    const l = [1, 2, 3].reduce((n, p) => n + t.life(p), 0);
    cast(t, bolt, { targets: [perm(m)] });
    expect([1, 2, 3].reduce((n, p) => n + t.life(p), 0)).toBe(l - 3);
  });
  cardTest('The Earth King', '"that many" sono le creature che attaccano', (t) => {
    t.field(ok(ench('Re', 'Whenever one or more creatures you control with power 4 or greater attack, search your library for up to that many basic land cards, put them onto the battlefield tapped, then shuffle.')));
    const [a, b] = [t.field(giant), t.field(giant)];
    attack(t, [a.id, b.id]);
    run(t.g);
    expect(named(t, 'Forest', 0).length).toBe(2);
  });
  cardTest('The Wise Mothman', 'X sono le carte non terra macinate', (t) => {
    t.field(ok(ench('Falena', 'Whenever one or more nonland cards are milled, put a +1/+1 counter on each of up to X target creatures, where X is the number of nonland cards milled this way.')));
    const [a, b, c] = [t.field(bear), t.field(bear), t.field(bear)];
    t.top(elf); t.top(elf);
    cast(t, spell('Mill two cards.'));
    expect([a, b, c].reduce((n, o) => n + (t.perm(o).counters ?? 0), 0)).toBe(2);
  });
  cardTest('Super State', 'il danno agli altri avversari salta chi è stato colpito', (t) => {
    const s = t.field(cr('Whenever ~ deals combat damage to a player, it deals that much damage to each other opponent.', {}, 3, 3));
    const l = [1, 2, 3].map((p) => t.life(p));
    attack(t, [s.id]);
    until(t.g, () => t.life(1) < l[0] && !t.g.stack.length);
    expect([1, 2, 3].map((p, i) => l[i] - t.life(p))).toEqual([3, 3, 3]);
  });
});

describe('ondata 29: letture scartate', () => {
  cardTest('Letture scartate', 'frasi che si capirebbero solo a metà', () => {
    for (const x of [
      creature('A', 2, 2, 'When ~ enters, target opponent gains control of all other permanents you control.'),
      creature('B', 2, 2, 'When ~ is put into your graveyard from the battlefield, at the beginning of the next end step, you lose 1 life and return ~ to your hand.'),
      art('C', 'When ~ enters, target player shuffles any number of target cards from their graveyard into their library.'),
    ]) expect(scriptFor(x).unsupported.length).toBeGreaterThan(0);
  });
});
