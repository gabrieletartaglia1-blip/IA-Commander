import { describe, expect } from 'vitest';
import { canBlock, costOf, decide, hasKw, isCreature, millCards, perform, power, scriptFor, toughness, typeLine, type GameState } from '../src/index.ts';
import { gainLife } from '../src/mechanics/life.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 27: righe riscritte, regole statiche generali, copie fino a fine turno, effetti sui gruppi.

const elf = creature('Elfo', 1, 1, '', { typeLine: 'Creature — Elf Druid' });
const ench = (name: string, oracleText: string) => card({ name, typeLine: 'Enchantment', oracleText });
const art = (name: string, oracleText = '') => card({ name, typeLine: 'Artifact', oracleText, cmc: 3 });
const mountain = card({ name: 'Mountain', typeLine: 'Basic Land — Mountain', oracleText: '({T}: Add {R}.)' });
const lands = (t: Table, n: number, p = 0) => t.fieldN(mountain, n, p);
/** Un passo della partita: chi ha la priorità risolve, passa o non blocca. */
const step = (g: GameState) => perform(g, g.waitingFor, g.stack.length ? (g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' }) : g.step === 'block' ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
/** Il giocatore 0 finisce il turno. */
const endTurn = (g: GameState) => { const n = g.turn; perform(g, 0, { type: 'endTurn' }); for (let i = 0; i < 100 && g.turn === n; i++) step(g); };
const attack = (t: Table, ids: number[], defender: number) => {
  t.act({ type: 'goToCombat' });
  t.act({ type: 'declareAttackers', attacks: ids.map((attacker) => ({ attacker, defender })) });
};

describe('ondata 27: danno e prevenzione', () => {
  const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', false, { colors: ['R'] });
  cardTest('Torbran, Thane of Red Fell', '2 danni in più dalle fonti rosse, solo verso gli avversari', (t) => {
    t.field(ench('Torbran', 'If a red source you control would deal damage to an opponent or a permanent an opponent controls, it deals that much damage plus 2 instead.'));
    const [a, b] = [t.life(0), t.life(1)];
    t.cast(bolt, { targets: [{ kind: 'player', id: 1 }] });
    t.cast(bolt, { targets: [{ kind: 'player', id: 0 }] });
    expect(t.life(1)).toBe(b - 5);
    expect(t.life(0)).toBe(a - 3);
  });
  cardTest("Ugin's Conjurant", 'il danno è prevenuto e toglie altrettanti segnalini', (t) => {
    const u = t.field(creature('Evocato', 1, 1, 'If damage would be dealt to ~ while it has a +1/+1 counter on it, prevent that damage and remove that many +1/+1 counters from ~.'), 0, { counters: 4 });
    t.cast(bolt, { targets: [{ kind: 'perm', id: u.id }] });
    expect(t.perm(u).damage).toBe(0);
    expect(t.perm(u).counters).toBe(1);
  });
  cardTest('Vigor', 'il danno alle altre creature diventa segnalini', (t) => {
    t.field(creature('Vigor', 6, 6, 'If damage would be dealt to another creature you control, prevent that damage. Put a +1/+1 counter on that creature for each 1 damage prevented this way.'));
    const e = t.field(elf);
    t.cast(bolt, { targets: [{ kind: 'perm', id: e.id }] });
    expect(t.perm(e).counters).toBe(3);
  });
});

describe('ondata 27: costi e magie gratis', () => {
  const big = creature('Drago', 7, 7, '', { typeLine: 'Creature — Dragon', manaCost: '{6}{R}', cmc: 7 });
  cardTest('Omniscience', 'le magie dalla mano sono gratis', (t) => {
    t.field(ench('Omniscience', 'You may cast spells from your hand without paying their mana costs.'));
    const d = t.hand(big);
    expect(costOf(t.g, d)).toEqual({ generic: 0, pips: [] });
    t.cast(d);
    expect(t.onField(d)).toBe(true);
  });
  cardTest('Dracogenesis', 'solo i Draghi sono gratis', (t) => {
    t.field(ench('Dracogenesis', 'You may cast Dragon spells without paying their mana costs.'));
    expect(costOf(t.g, t.hand(big)).generic).toBe(0);
    expect(costOf(t.g, t.hand(creature('Orco', 5, 5, '', { manaCost: '{4}', cmc: 4 }))).generic).toBe(4);
  });
  cardTest('Shadow in the Warp', 'solo la prima creatura del turno costa {2} in meno', (t) => {
    t.field(ench('Ombra', 'The first creature spell you cast each turn costs {2} less to cast.'));
    lands(t, 6);
    const c = creature('Orco', 2, 2, '', { manaCost: '{3}', cmc: 3 });
    const [a, b] = [t.hand(c), t.hand(c)];
    expect(costOf(t.g, a).generic).toBe(1);
    t.cast(a);
    expect(costOf(t.g, b).generic).toBe(3);
  });
  cardTest('Training Grounds', 'le abilità costano {2} in meno, mai meno di un mana', (t) => {
    t.field(ench('Training Grounds', "Activated abilities of creatures you control cost {2} less to activate. This effect can't reduce the mana in that cost to less than one mana."));
    lands(t, 1);
    const x = t.field(creature('Studioso', 1, 1, '{2}: Draw a card.'));
    t.activate(x);
    expect(t.handNames().length).toBe(1);
    expect(t.g.battlefield.filter((p) => p.tapped).length).toBe(1);
  });
  cardTest('Solitude', 'evocata esiliando una carta bianca: entra, fa effetto e si sacrifica', (t) => {
    const s = t.hand(creature('Solitude', 3, 2, 'When ~ enters, draw a card.\nEvoke—Exile a white card from your hand.', { manaCost: '{3}{W}{W}', cmc: 5, colors: ['W'] }));
    t.hand(creature('Bianca', 1, 1, '', { colors: ['W'] }));
    t.cast(s, { alt10: true });
    expect(t.onField(s)).toBe(false);
    expect(t.graveNames()).toContain('Solitude');
    expect(t.exileNames()).toEqual(['Bianca']);
    expect(t.handNames()).toEqual(['Forest']);
  });
  cardTest("Uro, Titan of Nature's Wrath", 'senza fuga si sacrifica', (t) => {
    t.field(ench('Omniscience', 'You may cast spells from your hand without paying their mana costs.'));
    const u = t.cast(creature('Uro', 6, 6, 'When ~ enters, sacrifice it unless it escaped.\nEscape—{G}{G}{U}{U}, Exile five other cards from your graveyard.'));
    expect(t.onField(u)).toBe(false);
  });
});

describe('ondata 27: inneschi e cascata', () => {
  cardTest('Teysa Karlov', "un innesco per una creatura che muore avviene due volte", (t) => {
    t.field(creature('Teysa', 2, 4, 'If a creature dying causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time.'));
    t.field(creature('Artista', 0, 1, 'Whenever another creature you control dies, draw a card.'));
    const e = t.field(elf);
    t.castText('Destroy target creature.', [{ kind: 'perm', id: e.id }]);
    expect(t.handNames().length).toBe(2);
  });
  cardTest('Yarok, the Desecrated', "un innesco d'entrata avviene due volte", (t) => {
    t.field(creature('Yarok', 3, 5, 'If a permanent entering causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time.'));
    t.field(ench('Omniscience', 'You may cast spells from your hand without paying their mana costs.'));
    t.cast(creature('Visionario', 1, 1, 'When ~ enters, draw a card.'));
    expect(t.handNames().length).toBe(2);
  });
  cardTest('Amulet of Vigor', 'STAPpa anche ciò che un effetto mette in campo TAPpato', (t) => {
    t.field(art('Amuleto', 'Whenever a permanent you control enters tapped, untap it.'));
    t.top('Forest');
    t.castText('Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.');
    const f = t.g.battlefield.find((x) => x.obj.card.name === 'Forest')!;
    expect(f.tapped).toBe(false);
  });
  cardTest('Amulet of Vigor', "non si innesca se il permanente entra STAPpato", (t) => {
    t.field(art('Amuleto', 'Whenever a permanent you control enters tapped, draw a card.'));
    t.field(ench('Omniscience', 'You may cast spells from your hand without paying their mana costs.'));
    t.cast(elf);
    expect(t.handNames()).toEqual([]);
  });
  cardTest('The First Sliver', 'le altre magie Tramutante hanno cascata', (t) => {
    t.field(creature('Primo', 7, 7, 'Sliver spells you cast have cascade.'));
    t.field(ench('Omniscience', 'You may cast spells from your hand without paying their mana costs.'));
    const c = t.top(elf);
    c.card = { ...c.card, cmc: 1 };
    t.cast(creature('Tramutante', 3, 3, '', { typeLine: 'Creature — Sliver', cmc: 4 }));
    expect(t.fieldNames(0)).toContain('Elfo');
  });
  cardTest('City of Traitors', "si sacrifica solo per un'altra terra", (t) => {
    const c = t.hand(card({ name: 'Città', typeLine: 'Land', oracleText: 'When you play another land, sacrifice ~.\n{T}: Add {C}{C}.' }));
    t.act({ type: 'playLand', card: c.id });
    t.resolve();
    expect(t.onField(c)).toBe(true);
    t.g.players[0].landsPlayed = 0;
    t.act({ type: 'playLand', card: t.hand('Forest').id });
    t.resolve();
    expect(t.onField(c)).toBe(false);
  });
});

describe('ondata 27: copie e trasformazioni', () => {
  cardTest("Thespian's Stage", 'copia una terra e tiene la sua abilità', (t) => {
    lands(t, 4);
    const s = t.field(card({ name: 'Palco', typeLine: 'Land', oracleText: '{T}: Add {C}.\n{2}, {T}: ~ becomes a copy of target land, except it has this ability.' }));
    const f = t.field('Forest', 1);
    t.activate(s, 0, { targets: [{ kind: 'perm', id: f.id }] });
    expect(t.perm(s).obj.card.name).toBe('Forest');
    expect(typeLine(t.perm(s).obj)).toContain('Forest');
    expect(scriptFor(t.perm(s).obj.card).activated.length).toBe(1);
    t.castText('Destroy target land.', [{ kind: 'perm', id: s.id }]);
    expect(t.graveNames()).toContain('Palco');
  });
  cardTest('Mirage Mirror', "torna com'era a fine turno", (t) => {
    lands(t, 2);
    const m = t.field(art('Specchio', '{2}: ~ becomes a copy of target artifact, creature, enchantment, or land until end of turn.'));
    const e = t.field(elf, 1);
    t.activate(m, 0, { targets: [{ kind: 'perm', id: e.id }] });
    expect(isCreature(t.perm(m).obj)).toBe(true);
    endTurn(t.g);
    expect(t.perm(m).obj.card.name).toBe('Specchio');
    expect(t.perm(m).obj.orig10).toBeUndefined();
  });
  cardTest('Shifting Woodland', 'copia una carta permanente nel cimitero', (t) => {
    lands(t, 1);
    const w = t.field(card({ name: 'Bosco', typeLine: 'Land', oracleText: '{1}: ~ becomes a copy of target permanent card in your graveyard until end of turn.' }));
    t.grave(creature('Grosso', 7, 7, 'Trample', { cmc: 7 }));
    t.activate(w);
    expect(power(t.perm(w))).toBe(7);
  });
  cardTest('Identity Thief', 'copia la creatura che ha esiliato', (t) => {
    const th = t.field(creature('Ladro', 0, 3, "Whenever ~ attacks, you may exile another target nontoken creature. If you do, ~ becomes a copy of that creature until end of turn. Return the exiled card to the battlefield under its owner's control at the beginning of the next end step."));
    const big = t.field(creature('Grosso', 7, 7), 1);
    attack(t, [th.id], 2);
    t.act({ type: 'resolve', targets: [{ kind: 'perm', id: big.id }] });
    expect(t.onField(big)).toBe(false);
    expect(power(t.perm(th))).toBe(7);
  });
  cardTest('Cyberdrive Awakener', 'gli artefatti diventano 4/4 fino a fine turno', (t) => {
    const a = t.field(art('Ninnolo'));
    t.castText('Each noncreature artifact you control becomes a 4/4 artifact creature until end of turn.');
    expect([isCreature(t.perm(a).obj), power(t.perm(a)), toughness(t.perm(a))]).toEqual([true, 4, 4]);
    endTurn(t.g);
    expect(isCreature(t.perm(a).obj)).toBe(false);
  });
  cardTest('Mirror Entity', 'le tue creature diventano X/X', (t) => {
    lands(t, 5);
    const e = t.field(elf);
    const m = t.field(creature('Entità', 1, 1, '{X}: Until end of turn, creatures you control have base power and toughness X/X and gain all creature types.'));
    t.activate(m, 0, { x: 5 });
    expect([power(t.perm(e)), toughness(t.perm(e))]).toEqual([5, 5]);
  });
});

describe('ondata 27: gruppi, limiti, vita', () => {
  cardTest('Balefire Dragon', 'infligge il danno a ogni creatura di quel giocatore', (t) => {
    const d = t.field(creature('Drago', 6, 6, 'Whenever ~ deals combat damage to a player, it deals that much damage to each creature that player controls.'));
    const [a, b] = [t.field(creature('A', 3, 3), 1), t.field(creature('B', 3, 3), 2)];
    t.perm(a).tapped = true;
    attack(t, [d.id], 1);
    for (let i = 0; i < 40 && t.onField(a) && t.g.active === 0; i++) step(t.g);
    expect(t.onField(a)).toBe(false);
    expect(t.onField(b)).toBe(true);
  });
  cardTest('Wispdrinker Vampire', 'solo le creature con forza 2 o meno', (t) => {
    const [a, b] = [t.field(elf), t.field(creature('Grosso', 5, 5))];
    t.castText('Creatures you control with power 2 or less gain deathtouch and lifelink until end of turn.');
    expect(hasKw(t.perm(a).obj, 'deathtouch')).toBe(true);
    expect(hasKw(t.perm(b).obj, 'deathtouch')).toBe(false);
  });
  cardTest('Tribal Forcemage', 'solo le creature del tipo scelto', (t) => {
    const [a, b] = [t.field(elf), t.field(creature('Orso', 2, 2))];
    t.field(elf); t.field(elf);
    t.castText('Creatures of the creature type of your choice get +2/+2 and gain trample until end of turn.');
    expect(power(t.perm(a))).toBe(3);
    expect(power(t.perm(b))).toBe(2);
  });
  cardTest('Damning Verdict', 'distrugge solo le creature senza segnalini', (t) => {
    const [a, b] = [t.field(elf), t.field(elf, 1, { counters: 1 })];
    t.castText('Destroy all creatures with no counters on them.');
    expect([t.onField(a), t.onField(b)]).toEqual([false, true]);
  });
  cardTest('Tetsuko Umezawa, Fugitive', 'le creature piccole non si possono bloccare', (t) => {
    t.field(ench('Tetsuko', "Creatures you control with power or toughness 1 or less can't be blocked."));
    const [a, b, c] = [t.field(elf), t.field(creature('Grosso', 5, 5)), t.field(elf, 1)];
    expect(canBlock(t.perm(c), t.perm(a), t.g)).toBe(false);
    expect(canBlock(t.perm(c), t.perm(b), t.g)).toBe(true);
  });
  cardTest('Crawlspace', 'al massimo due attaccanti', (t) => {
    t.field(art('Cunicolo', 'No more than two creatures can attack you each combat.'), 1);
    const es = [t.field(elf), t.field(elf), t.field(elf)];
    attack(t, es.map((e) => e.id), 1);
    expect(t.g.attacks.length).toBeLessThanOrEqual(2);
  });
  cardTest('Bruvac the Grandiloquent', 'gli avversari macinano il doppio', (t) => {
    t.field(ench('Bruvac', 'If an opponent would mill one or more cards, they mill twice that many cards instead.'));
    millCards(t.g, t.g.players[1], 3);
    millCards(t.g, t.g.players[0], 3);
    expect([t.graveNames(1).length, t.graveNames(0).length]).toEqual([6, 3]);
  });
  cardTest('Tainted Remedy', 'gli avversari perdono la vita che guadagnerebbero', (t) => {
    t.field(ench('Rimedio', 'If an opponent would gain life, that player loses that much life instead.'));
    const [a, b] = [t.life(0), t.life(1)];
    gainLife(t.g, 0, 3);
    gainLife(t.g, 1, 3);
    expect([t.life(0), t.life(1)]).toEqual([a + 3, b - 3]);
  });
  cardTest('Electro, Assaulting Battery', 'il mana rosso resta, il resto si svuota', (t) => {
    t.field(ench('Electro', "You don't lose unspent red mana as steps and phases end."));
    t.g.players[0].manaPool = ['R', 'G', 'R'];
    t.act({ type: 'goToCombat' });
    expect(t.g.players[0].manaPool).toEqual(['R', 'R']);
  });
  cardTest('Hullbreaker Horror', 'fino a un modo: si può non scegliere nulla', () => {
    const s = scriptFor(creature('Orrore', 7, 8, "Whenever you cast a spell, choose up to one —\n• Return target spell you don't control to its owner's hand.\n• Return target nonland permanent to its owner's hand."));
    expect(s.unsupported).toEqual([]);
    expect(s.triggers[0].modal?.choices).toContainEqual([]);
  });
  cardTest('Thriving Isle', 'il colore scelto non è il blu', (t) => {
    const c = t.hand(card({ name: 'Thriving Isle', typeLine: 'Land', oracleText: '~ enters tapped. As it enters, choose a color other than blue.\n{T}: Add {U} or one mana of the chosen color.' }));
    t.act({ type: 'playLand', card: c.id });
    const ch = t.choice();
    expect(ch?.kind === 'opt' && ch.options).toEqual(['W', 'B', 'R', 'G']);
    t.pick([2]);
    expect(t.perm(c).chosenColor).toBe('R');
  }, { human: true });
  cardTest('Resplendent Angel', "una condizione che si ricontrolla alla risoluzione non blocca la partita", (t) => {
    t.field(creature('Angelo', 3, 3, 'At the beginning of each end step, if you gained 5 or more life this turn, create a 4/4 white Angel creature token with flying and vigilance.'));
    gainLife(t.g, 0, 5);
    endTurn(t.g);
    expect(t.tokens(0).length + t.g.battlefield.filter((x) => x.obj.isToken).length).toBeGreaterThan(0);
  });
});
