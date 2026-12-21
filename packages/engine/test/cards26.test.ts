import { describe, expect } from 'vitest';
import { activatableAbilities, hasKw, hasSubtype, isCreature, power, refreshAttachments, scriptFor, toughness, typeLine } from '../src/index.ts';
import { card, cardTest, creature } from './harness.ts';

// Ondata 26: Borg (Assimilare), Faerie e le altre famiglie chieste da Gabriele il 2026-12-20.

const elf = creature('Elfo', 1, 1, '', { typeLine: 'Creature — Elf Druid' });

describe('ondata 26: assimilare', () => {
  cardTest('Borg Queen, Perfection Manifest', "assimila una creatura dal cimitero di un avversario", (t) => {
    const e = t.grave(elf, 1);
    t.castText("Assimilate target creature card from an opponent's graveyard.");
    const x = t.perm(e);
    expect(x.controller).toBe(0);
    expect(x.counters).toBe(1);
    expect(typeLine(x.obj)).toBe('Artifact Creature — Borg');
    expect(hasSubtype(x.obj, 'Borg')).toBe(true);
    expect(hasSubtype(x.obj, 'Elf')).toBe(false);
    expect(t.graveNames(1)).toEqual([]);
  });

  cardTest('The Best of Both Worlds', 'assimila una creatura sul campo di un avversario', (t) => {
    const e = t.field(elf, 1);
    t.castText('Assimilate target nonartifact creature an opponent controls.', [{ kind: 'perm', id: e.id }]);
    const x = t.perm(e);
    expect(x.controller).toBe(0);
    expect(x.counters).toBe(1);
    expect(hasSubtype(x.obj, 'Borg')).toBe(true);
  });

  cardTest('Assimilation Assessor', 'assimila una carta esiliata da lei stessa', (t) => {
    const cube = t.field(card({ name: 'Cubo', typeLine: 'Artifact', oracleText: "{T}: Exile target opponent's graveyard.\n{1}: Assimilate a creature card exiled with it." }));
    const e = t.grave(elf, 1);
    t.grave('Forest', 1);
    t.activate(cube, 0, { targets: [{ kind: 'player', id: 1 }] });
    expect(t.exileNames(1).sort()).toEqual(['Elfo', 'Forest']);
    t.field('Forest');
    t.activate(cube, 1);
    expect(t.perm(e).controller).toBe(0);
    expect(t.exileNames(1)).toEqual(['Forest']);
    // Lasciando il campo torna la carta di prima.
    expect(t.perm(e).obj.front?.typeLine).toBe('Creature — Elf Druid');
  });

  cardTest('The Borg Queen', "l'avversario esilia fino a una creatura, che viene assimilata", (t) => {
    t.top(elf, 1);
    t.top('Forest', 1);
    const n = t.g.players[1].library.length;
    t.castText('Target opponent exiles cards from the top of their library until they exile a creature card. Assimilate that card. They put the rest on the bottom in a random order.', [{ kind: 'player', id: 1 }]);
    expect(t.fieldNames(0)).toEqual(['Elfo']);
    expect(t.g.players[1].library.length).toBe(n - 1);
    expect(t.g.players[1].library.at(-1)?.card.name).toBe('Forest');
  });
});

describe('ondata 26: Faerie e altro', () => {
  cardTest('Vendilion Clique', "l'avversario mette in fondo la carta scelta e pesca", (t) => {
    const big = t.hand(creature('Grosso', 7, 7, '', { cmc: 7 }), 1);
    t.hand('Forest', 1);
    t.castText("Look at target player's hand. You may choose a nonland card from it. If you do, that player reveals the chosen card, puts it on the bottom of their library, then draws a card.", [{ kind: 'player', id: 1 }]);
    expect(t.g.players[1].library.at(-1)).toBe(big);
    expect(t.g.players[1].hand.length).toBe(2);
  });

  cardTest('Scroll Rack', 'scambia le carte inutili della mano con le prime del grimorio', (t) => {
    const rack = t.field(card({ name: 'Rastrelliera', typeLine: 'Artifact', oracleText: '{T}: Exile any number of cards from your hand face down. Put that many cards from the top of your library into your hand. Then look at the exiled cards and put them on top of your library in any order.' }));
    t.hand('Forest');
    const f2 = t.hand('Forest');
    const big = t.hand(creature('Grosso', 7, 7, '', { cmc: 7 }));
    t.activate(rack, 0);
    expect(t.g.players[0].hand.length).toBe(3);
    expect(t.g.players[0].library.slice(0, 2).sort((a, b) => a.id - b.id)).toEqual([f2, big]);
  });

  cardTest('Ancient Gold Dragon', 'tira un d20 e crea tante Faerie Dragon quanto il risultato', (t) => {
    t.castText('Roll a d20. You create a number of 1/1 blue Faerie Dragon creature tokens with flying equal to the result.');
    const roll = Number(/tira un d20: (\d+)/.exec(t.g.log.map((l) => (typeof l === 'string' ? l : (l as { text: string }).text)).join('\n'))?.[1]);
    expect(roll).toBeGreaterThan(0);
    expect(t.tokens(0).length).toBe(roll);
  });

  cardTest('Xenograft', 'le tue creature sono anche del tipo scelto', (t) => {
    const xg = t.field(card({ name: 'Innesto', typeLine: 'Enchantment', oracleText: 'As this enchantment enters, choose a creature type.\nEach creature you control is the chosen type in addition to its other types.' }));
    t.perm(xg).chosenType = 'Faerie';
    const mine = t.field(elf);
    const theirs = t.field(elf, 1);
    // hasSubtype legge la partita in corso: un'azione qualsiasi la imposta.
    t.castText('You gain 1 life.');
    expect(hasSubtype(mine, 'Faerie')).toBe(true);
    expect(hasSubtype(theirs, 'Faerie')).toBe(false);
  });

  cardTest('Jean-Luc, Mon Capitaine', 'le Faerie entrano con un segnalino per ogni tipo fra le creature non Borg', (t) => {
    t.field(card({ name: 'Capitano', typeLine: 'Legendary Creature — Human', oracleText: 'Faeries you control enter with an additional +1/+1 counter on them for each creature type among non-Borg creatures you already control.', power: '2', toughness: '2' }));
    t.field(elf);
    t.fieldN('Island', 2);
    const f = t.cast(creature('Fata', 1, 1, '', { typeLine: 'Creature — Faerie' }));
    // Human, Elf, Druid.
    expect(t.perm(f).counters).toBe(3);
  });

  cardTest('The Immortal Sun', 'nessuno può attivare abilità di fedeltà', (t) => {
    const pw = t.field(card({ name: 'Viandante', typeLine: 'Legendary Planeswalker — Test', oracleText: '+1: You gain 1 life.', loyalty: '3' }));
    t.perm(pw).loyalty = 3;
    expect(activatableAbilities(t.g, 0, t.perm(pw)).length).toBe(1);
    t.field(card({ name: 'Sole', typeLine: 'Legendary Artifact', oracleText: "Players can't activate planeswalkers' loyalty abilities." }));
    expect(activatableAbilities(t.g, 0, t.perm(pw)).length).toBe(0);
  });

  cardTest('Tezzeret, Master of the Bridge', 'conta il valore di mana più alto fra i tuoi artefatti', (t) => {
    t.field(card({ name: 'Statua', typeLine: 'Artifact', oracleText: '', cmc: 4 }));
    t.field(card({ name: 'Anello', typeLine: 'Artifact', oracleText: '', cmc: 1 }));
    const l0 = t.life();
    t.castText('You gain X life, where X is the greatest mana value among artifacts you control.');
    expect(t.life()).toBe(l0 + 4);
  });

  cardTest("Mirri's Guile", 'si legge tutta', () => {
    expect(scriptFor(card({ name: 'Astuzia', typeLine: 'Enchantment', oracleText: 'At the beginning of your upkeep, you may look at the top three cards of your library, then put them back in any order.' })).unsupported).toEqual([]);
  });
});

describe('ondata 26: le 16 carte lette solo in parte', () => {
  cardTest('Armor Wars', 'le magie artefatto del turno costano {1} in meno, tutte', (t) => {
    t.castText('Artifact spells you cast this turn cost {1} less to cast.');
    t.field('Forest');
    const a1 = t.cast(card({ name: 'Ingranaggio', typeLine: 'Artifact', oracleText: '', manaCost: '{2}', cmc: 2 }));
    const a2 = t.cast(card({ name: 'Ruota', typeLine: 'Artifact', oracleText: '', manaCost: '{1}', cmc: 1 }));
    expect(t.onField(a1)).toBe(true);
    expect(t.onField(a2)).toBe(true);
  });

  cardTest('Karn, Legacy Reforged', 'il {C} riservato non paga magie non artefatto', (t) => {
    t.castText('Add {C}{C}. This mana can\'t be spent to cast nonartifact spells.');
    const bear = t.hand(creature('Orso', 2, 2, '', { manaCost: '{2}', cmc: 2 }));
    expect(() => t.cast(bear)).toThrow();
    const a = t.cast(card({ name: 'Ingranaggio', typeLine: 'Artifact', oracleText: '', manaCost: '{2}', cmc: 2 }));
    expect(t.onField(a)).toBe(true);
  });

  cardTest('Daretti, Rocketeer Engineer', "sacrifica un artefatto per rimettere sul campo quello scelto dal cimitero", (t) => {
    const big = t.grave(card({ name: 'Colosso', typeLine: 'Artifact Creature — Golem', oracleText: '', cmc: 6, power: '6', toughness: '6' }));
    const tok = t.field(card({ name: 'Rottame', typeLine: 'Artifact', oracleText: '', cmc: 0 }));
    t.castText('Choose target artifact card in your graveyard. You may sacrifice an artifact. If you do, return the chosen card to the battlefield.');
    expect(t.onField(big)).toBe(true);
    expect(t.onField(tok)).toBe(false);
  });

  cardTest("Glissa's Retriever", 'muore, va in esilio e riprendi carte per ogni avversario con 3+ veleno', (t) => {
    const r = t.field(creature('Recuperatore', 2, 2, 'When this creature dies, exile it. When you do, return up to X target cards from your graveyard to your hand, where X is the number of opponents who have three or more poison counters.'));
    t.grave('Forest');
    t.grave('Forest');
    t.g.players[1].poison = 3;
    t.castText('Destroy target creature.', [{ kind: 'perm', id: r.id }]);
    t.resolve();
    expect(t.exileNames(0)).toContain('Recuperatore');
    expect(t.handNames(0)).toEqual(['Forest']);
  });

  cardTest('Venser, Corpse Puppet', 'crea The Hollow Sentinel solo se non ce l\'hai già', (t) => {
    const text = "If you don't control a creature named The Hollow Sentinel, create The Hollow Sentinel, a legendary 3/3 colorless Phyrexian Golem artifact creature token.";
    t.castText(text);
    t.castText(text);
    const s = t.g.battlefield.filter((x) => x.obj.card.name === 'The Hollow Sentinel');
    expect(s.length).toBe(1);
    expect(s[0].obj.card.typeLine).toBe('Legendary Artifact Creature — Phyrexian Golem');
  });

  cardTest('Vivien, Arkbow Ranger', 'in Commander non ci sono carte fuori dal gioco', (t) => {
    t.castText('You may reveal a creature card you own from outside the game and put it into your hand.');
    expect(t.handNames(0)).toEqual([]);
  });
});


describe('mana dalle terre con più tipi base', () => {
  const tri = card({ name: 'Ketria Triome', typeLine: 'Land — Forest Island Mountain', oracleText: '({T}: Add {G}, {U}, or {R}.)\nThis land enters tapped.' });
  cardTest('Ketria Triome', 'tre Triomi pagano {G}{U}{R} e ognuno dà il colore che serve', (t) => {
    t.fieldN(tri, 3);
    const c = t.cast(creature('Tricolore', 3, 3, '', { manaCost: '{G}{U}{R}', cmc: 3 }));
    expect(t.onField(c)).toBe(true);
    expect(t.g.battlefield.filter((x) => x.obj.card.name === 'Ketria Triome').every((x) => x.tapped)).toBe(true);
  });

  cardTest('Steam Vents', 'una terra a due tipi paga entrambi i colori', (t) => {
    const vents = card({ name: 'Steam Vents', typeLine: 'Land — Island Mountain', oracleText: '({T}: Add {U} or {R}.)' });
    t.fieldN(vents, 2);
    const c = t.cast(creature('Bicolore', 2, 2, '', { manaCost: '{U}{R}', cmc: 2 }));
    expect(t.onField(c)).toBe(true);
  });
});

describe('pedine e carte che le riguardano', () => {
  cardTest('The Borg Queen', 'dà +2/+2 anche alle pedine creatura artefatto', (t) => {
    t.field(card({ name: 'Regina', typeLine: 'Legendary Artifact Creature — Borg Noble', oracleText: 'Artifact creatures you control get +2/+2.', power: '4', toughness: '4' }));
    t.castText('Create a 2/2 colorless Borg artifact creature token.');
    t.castText('Create a 1/1 colorless Thopter artifact creature token with flying.');
    t.castText('Create a 1/1 white Soldier creature token.');
    const tok = (n: string) => t.g.battlefield.find((x) => x.obj.card.name === `${n} (pedina)`)!;
    refreshAttachments(t.g);
    expect([power(tok('Borg')), toughness(tok('Borg'))]).toEqual([4, 4]);
    expect(power(tok('Thopter'))).toBe(3);
    expect(power(tok('Soldier'))).toBe(1);
    expect(hasSubtype(tok('Borg').obj, 'Borg')).toBe(true);
  });
  cardTest('Field Marshal', 'i signori di tipo danno il bonus alle pedine di quel tipo', (t) => {
    t.field(card({ name: 'Maresciallo', typeLine: 'Creature — Human Soldier', oracleText: 'Other Soldier creatures you control get +1/+1 and have first strike.', power: '2', toughness: '2' }));
    t.castText('Create a 1/1 white Human Soldier creature token.');
    t.castText('Create a 2/2 black Zombie creature token.');
    const tok = (n: string) => t.g.battlefield.find((x) => x.obj.card.name === `${n} (pedina)`)!;
    refreshAttachments(t.g);
    expect(power(tok('Human Soldier'))).toBe(2);
    expect(power(tok('Zombie'))).toBe(2);
  });

  cardTest('Amass', "l'Esercito è del tipo ammassato, al singolare, e prende anche i tipi successivi", (t) => {
    t.castText('Amass Zombies 2.');
    const army = t.g.battlefield.find((x) => hasSubtype(x.obj, 'Army'))!;
    expect(hasSubtype(army.obj, 'Zombie')).toBe(true);
    t.castText('Amass Orcs 1.');
    expect(t.g.battlefield.filter((x) => hasSubtype(x.obj, 'Army')).length).toBe(1);
    expect(hasSubtype(army.obj, 'Orc')).toBe(true);
    expect(army.counters).toBe(3);
  });

  cardTest('Pedine con nome', 'Mappa, Oro e Frammento hanno il loro sottotipo (il Frammento è un incantesimo)', (t) => {
    t.castText('Create a Map token.');
    t.castText('Create a Shard token.');
    const tok = (n: string) => t.g.battlefield.find((x) => x.obj.card.name === `${n} (pedina)`)!;
    expect(hasSubtype(tok('Mappa').obj, 'Map')).toBe(true);
    expect(typeLine(tok('Frammento').obj)).toBe('Token Enchantment — Shard');
    expect(hasSubtype(tok('Frammento').obj, 'Shard')).toBe(true);
  });
});

describe('astronavi e Stazione', () => {
  const ship = (at: number, extra = '') => card({ name: `Nave ${at}`, manaCost: '{3}', cmc: 3, typeLine: 'Artifact — Spacecraft', power: '5', toughness: '5',
    oracleText: `Station (Tap another creature you control: Put charge counters equal to its power on this Spacecraft. Station only as a sorcery. It's an artifact creature at ${at}+.)${extra}` });

  cardTest('Borg Cube', 'con la Stazione diventa una creatura e prende il +2/+2 della Regina Borg', (t) => {
    t.field(card({ name: 'Regina', typeLine: 'Legendary Artifact Creature — Borg Noble', oracleText: 'Artifact creatures you control get +2/+2.', power: '4', toughness: '4' }));
    const cube = t.field(card({ name: 'Borg Cube', manaCost: '{5}{W}{B}', cmc: 7, typeLine: 'Artifact — Spacecraft', power: '6', toughness: '6',
      // Testo come su Scryfall: "Station" senza richiamo, quindi è una creatura dalla sezione più alta (12+).
      oracleText: "Affinity for artifact creatures\nStation\n12+ | Artifact creatures you control have flying." }));
    expect(scriptFor(cube.card).station?.creatureAt).toBe(12);
    for (let i = 0; i < 3; i++) {
      expect(isCreature(cube)).toBe(false);
      t.field(creature(`Orso ${i}`, 4, 4));
      t.activate(cube, 0);
    }
    expect(isCreature(cube)).toBe(true);
    expect([power(t.perm(cube)), toughness(t.perm(cube))]).toEqual([8, 8]);
    expect(hasKw(cube, 'flying')).toBe(true);
  });

  cardTest('Stazione', 'contano anche i segnalini carica messi da altre carte', (t) => {
    const s = t.field(ship(6));
    t.field(creature('Orso', 4, 4));
    t.activate(s, 0);
    expect(isCreature(s)).toBe(false);
    t.castText('Put two charge counters on target artifact.', [{ kind: 'perm', id: s.id }]);
    expect(isCreature(s)).toBe(true);
  });

  cardTest('Proliferare', 'aggiunge un solo segnalino carica e può far diventare creatura', (t) => {
    const s = t.field(ship(6));
    t.field(creature('Orso', 4, 4));
    t.activate(s, 0);
    t.castText('Put a charge counter on target artifact.', [{ kind: 'perm', id: s.id }]);
    t.castText('Proliferate.');
    if (t.choice()) t.pick([0]);
    expect(isCreature(s)).toBe(true);
  });

  cardTest('Spostare segnalini', 'un segnalino carica spostato conta per la Stazione dove arriva', (t) => {
    const a = t.field(ship(6));
    const b = t.field(ship(6));
    t.field(creature('Orso', 4, 4));
    t.field(creature('Lupo', 4, 4));
    t.activate(a, 0, { choose: [t.g.battlefield.find((x) => x.obj.card.name === 'Orso')!.obj.id] });
    t.activate(b, 0, { choose: [t.g.battlefield.find((x) => x.obj.card.name === 'Lupo')!.obj.id] });
    t.castText('Put a charge counter on target artifact.', [{ kind: 'perm', id: b.id }]);
    const m = t.field(card({ name: 'Spostatore', typeLine: 'Artifact', oracleText: '{1}, {T}: Move a counter from target permanent you control onto a second target permanent. Activate only as a sorcery.' }));
    t.field('Forest');
    t.activate(m, 0);
    t.pickId('moveCounter11:from', a.id);
    t.pickId('moveCounter11:to', b.id);
    expect(isCreature(b)).toBe(true);
    expect(a.charge).toBe(3);
  }, { human: true });
});
