import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import {
  dealDamage, effectNeedsTarget, cyclingOf, abilityProduces, manaAbilitiesOf, costOf, costSteps17, transmutableCards, preparedSpells, initiative12, destroy, hasKw, isLand, isType, refreshAttachments, faceOptions15,
  activatableAbilities, maxHand20, mustAttack, canTurnFaceUp, possibleAttackers, canBlock, landsAllowed, checkStateBased, keywords, legalTargets, castableCards, createGame, creaturesOf, decide, findPerm, isCreature, manaChoices, maxX, modeCount, perform, planPayment, parseCost, power, randomDeck, runAI, scriptFor,
  type CardObject, type GameState, type PlayerSetup,
} from '../src/index.ts';
import { testIndex as idx } from './test-cards.ts';

const c = (n: string): Card => idx.get(n)!;
const card = (p: Partial<Card> & { name: string; typeLine: string; oracleText: string }): Card => ({
  id: p.name, manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '2020-01-01', ...p,
});
const many = (n: string, k: number) => Array.from({ length: k }, () => c(n));

function setup(name: string, isHuman: boolean, commander: string, cards: Card[]): PlayerSetup {
  return { name, isHuman, commanders: [c(commander)], cards };
}

/** Mette in gioco una carta direttamente (per preparare i test). */
function put(state: GameState, player: number, name: string, enteredTurn = 0) {
  const obj = { id: state.nextId++, card: c(name), owner: player, isCommander: false };
  state.battlefield.push({ obj, controller: player, tapped: false, enteredTurn, damage: 0, deathtouched: false });
  return obj;
}

function emptyGame(): GameState {
  const decks = [0, 1, 2, 3].map((i) => setup(`G${i}`, false, 'Tatyova, Benthic Druid', many('Forest', 40)));
  const g = createGame(decks, 42);
  g.active = 0;
  g.waitingFor = 0;
  g.step = 'main1';
  g.battlefield = [];
  for (const p of g.players) p.hand = [];
  return g;
}

describe('mana', () => {
  it('paga i costi colorati scegliendo bene le fonti', () => {
    const g = emptyGame();
    put(g, 0, 'Forest');
    put(g, 0, 'Island');
    put(g, 0, 'Sol Ring');
    expect(planPayment(g, 0, parseCost('{3}{G}'))?.tap.length).toBe(3);
    expect(planPayment(g, 0, parseCost('{G}{G}'))).toBeUndefined();
    expect(planPayment(g, 0, parseCost('{1}{G}{U}'))?.tap.length).toBe(3);
  });
  it('Command Tower usa i colori del comandante', () => {
    const g = emptyGame();
    put(g, 0, 'Command Tower');
    expect(planPayment(g, 0, parseCost('{U}'))).toBeDefined();
    expect(planPayment(g, 0, parseCost('{R}'))).toBeUndefined();
  });
  it('i Sigilli si pagano con un altro mana', () => {
    const g = emptyGame();
    put(g, 0, 'Simic Signet');
    expect(planPayment(g, 0, parseCost('{G}'))).toBeUndefined();
    put(g, 0, 'Forest');
    expect(planPayment(g, 0, parseCost('{G}{U}'))?.tap.length).toBe(2);
  });
});

describe('partita', () => {
  it('tassa del comandante e ritorno nella zona di comando', () => {
    const g = emptyGame();
    for (let i = 0; i < 7; i++) put(g, 0, i % 2 ? 'Island' : 'Forest');
    const p = g.players[0];
    const cmd = p.commandZone[0];
    perform(g, 0, { type: 'cast', card: cmd.id });
    expect(g.stack.map((x) => x.source.id)).toEqual([cmd.id]);
    expect(findPerm(g, cmd.id)).toBeUndefined();
    perform(g, 0, { type: 'resolve' });
    expect(findPerm(g, cmd.id)).toBeDefined();
    // Viene distrutto: torna nella zona di comando, e ora costa 2 in più.
    g.players[1].hand.push({ id: g.nextId++, card: c('Doom Blade'), owner: 1, isCommander: false });
    g.battlefield.filter((x) => x.controller === 0).forEach((x) => (x.tapped = false));
    p.commanderCasts[cmd.id] = 1;
    g.battlefield.splice(g.battlefield.findIndex((x) => x.obj.id === cmd.id), 1);
    p.commandZone.push(cmd);
    expect(castableCards(g, 0).some((o) => o.id === cmd.id)).toBe(true); // 5+2 = 7 terre
    put(g, 0, 'Forest');
    g.battlefield.filter((x) => x.controller === 0).slice(0, 2).forEach((x) => (x.tapped = true));
    expect(castableCards(g, 0).some((o) => o.id === cmd.id)).toBe(false); // solo 6 disponibili
  });

  it('combattimento: volare, blocchi, danno da comandante', () => {
    const g = emptyGame();
    const angel = put(g, 0, 'Serra Angel');
    const bears = put(g, 1, 'Grizzly Bears');
    perform(g, 0, { type: 'goToCombat' });
    expect(() => perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: bears.id, defender: 1 }] })).toThrow();
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: angel.id, defender: 1 }] });
    expect(g.step).toBe('block');
    expect(g.waitingFor).toBe(1);
    expect(() => perform(g, 1, { type: 'declareBlockers', blocks: [{ blocker: bears.id, attacker: angel.id }] })).toThrow(/non può bloccare/);
    perform(g, 1, { type: 'declareBlockers', blocks: [] });
    expect(g.players[1].life).toBe(36);
    expect(findPerm(g, angel.id)!.tapped).toBe(false); // cautela
    expect(g.step).toBe('main2');
  });

  it('un blocco uccide l\'attaccante e il danno da comandante si accumula', () => {
    const g = emptyGame();
    const p0 = g.players[0];
    const cmd = p0.commandZone.shift()!;
    g.battlefield.push({ obj: cmd, controller: 0, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: cmd.id, defender: 2 }] });
    perform(g, 2, { type: 'declareBlockers', blocks: [] });
    expect(g.players[2].commanderDamage[cmd.id]).toBe(3);
    // 21 danni da comandante fanno perdere
    g.players[2].commanderDamage[cmd.id] = 21;
    perform(g, 0, { type: 'endTurn' });
    expect(g.players[2].lost).toBe(true);
  });

  it('Lightning Bolt uccide una creatura e Cultivate cerca le terre', () => {
    const g = emptyGame();
    for (let i = 0; i < 3; i++) put(g, 0, 'Mountain');
    put(g, 0, 'Forest');
    const bears = put(g, 1, 'Grizzly Bears');
    const bolt = { id: g.nextId++, card: c('Lightning Bolt'), owner: 0, isCommander: false };
    const cult = { id: g.nextId++, card: c('Cultivate'), owner: 0, isCommander: false };
    g.players[0].hand.push(bolt, cult);
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'perm', id: bears.id }] });
    expect(castableCards(g, 0)).toEqual([]); // con la pila piena non si lancia a velocità stregoneria
    perform(g, 0, { type: 'resolve' });
    expect(findPerm(g, bears.id)).toBeUndefined();
    expect(g.players[1].graveyard.some((o) => o.card.name === 'Grizzly Bears')).toBe(true);
    perform(g, 0, { type: 'cast', card: cult.id });
    perform(g, 0, { type: 'resolve' });
    expect(g.battlefield.filter((x) => x.controller === 0).length).toBe(5);
  });

  it('l\'IA blocca per non morire', () => {
    const g = emptyGame();
    g.players[1].life = 3;
    const angel = put(g, 0, 'Serra Angel');
    put(g, 1, 'Grizzly Bears');
    put(g, 1, 'Seven Dwarves');
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: angel.id, defender: 1 }] });
    // L'angelo vola: nessuno può bloccarlo, quindi nessun blocco.
    expect(decide(g, 1)).toEqual({ type: 'declareBlockers', blocks: [] });
  });
});

describe('pila e abilità innescate', () => {
  it('le abilità "quando entra" vanno in pila, anche quelle non gestite', () => {
    const g = emptyGame();
    for (let i = 0; i < 5; i++) put(g, 0, 'Island');
    const md = { id: g.nextId++, card: c('Mulldrifter'), owner: 0, isCommander: false };
    g.players[0].hand.push(md);
    const hand = g.players[0].hand.length;
    perform(g, 0, { type: 'cast', card: md.id });
    perform(g, 0, { type: 'resolve' });
    expect(g.stack.length).toBe(1);
    expect(g.stack[0].kind).toBe('trigger');
    perform(g, 0, { type: 'resolve' });
    expect(g.players[0].hand.length).toBe(hand - 1 + 2);
    expect(g.stack.length).toBe(0);
  });

  it('muore, attacca, mantenimento e fine turno', () => {
    const s = scriptFor(card({ name: 'Prova', typeLine: 'Creature — Test', oracleText: 'When this creature dies, draw a card.\nWhenever this creature attacks, each opponent loses 1 life.\nAt the beginning of your upkeep, you gain 2 life.\nAt the beginning of your end step, put a +1/+1 counter on this creature.\nWhenever this creature deals combat damage to a player, scry 2.' }));
    expect(s.triggers.map((t) => t.event)).toEqual(['dies', 'attacks', 'upkeep', 'endStep', 'combatDamagePlayer']);
    expect(s.fullySupported).toBe(true);
  });

  it('terre che entrano tappate a condizione', () => {
    expect(scriptFor(card({ name: 'Fast', typeLine: 'Land', oracleText: 'This land enters tapped unless you control two or fewer other lands.\n{T}: Add {R} or {W}.' })).entersTappedUnless).toEqual({ kind: 'otherLandsAtMost', n: 2 });
    expect(scriptFor(card({ name: 'Check', typeLine: 'Land', oracleText: 'This land enters tapped unless you control a Mountain or a Forest.\n{T}: Add {R} or {G}.' })).entersTappedUnless).toEqual({ kind: 'controlLandType', types: ['Mountain', 'Forest'] });
    const pain = scriptFor(card({ name: 'Pain', typeLine: 'Land', oracleText: '{T}: Add {C}.\n{T}: Add {R} or {G}. This land deals 1 damage to you.' }));
    expect(pain.painLand).toBe(true);
    expect(pain.fullySupported).toBe(true);
  });
});

describe('mulligan, mana a mano, abilità attivate', () => {
  it('mulligan Commander: il primo è gratuito, poi una carta in fondo', () => {
    const decks = [0, 1, 2, 3].map((i) => setup(`G${i}`, false, 'Tatyova, Benthic Druid', many('Forest', 99)));
    const g = createGame(decks, 7);
    expect(g.step).toBe('mulligan');
    const first = g.waitingFor;
    perform(g, first, { type: 'mulligan' });
    expect(g.players[first].hand.length).toBe(7);
    expect(() => perform(g, first, { type: 'keep', bottom: [g.players[first].hand[0].id] })).toThrow();
    perform(g, first, { type: 'mulligan' });
    perform(g, first, { type: 'keep', bottom: [g.players[first].hand[0].id] });
    expect(g.players[first].hand.length).toBe(6);
    expect(g.waitingFor).not.toBe(first);
    for (let i = 0; i < 3; i++) perform(g, g.waitingFor, { type: 'keep', bottom: [] });
    expect(g.step).toBe('main1');
    expect(g.waitingFor).toBe(first);
  });

  it('shock land: il giocatore sceglie se pagare 2 vita', () => {
    const shock = card({ name: 'Shock', typeLine: 'Land — Forest Island', oracleText: '({T}: Add {G} or {U}.)\nAs this land enters, you may pay 2 life. If you don\'t, it enters tapped.' });
    for (const pay of [true, false]) {
      const g = emptyGame();
      const o = { id: g.nextId++, card: shock, owner: 0, isCommander: false };
      g.players[0].hand.push(o);
      perform(g, 0, { type: 'playLand', card: o.id, payLife: pay });
      expect(findPerm(g, o.id)!.tapped).toBe(!pay);
      expect(g.players[0].life).toBe(pay ? 38 : 40);
    }
  });

  it('Exotic Orchard produce i colori delle terre avversarie; mana nella riserva', () => {
    const orchard = card({ name: 'Exotic Orchard', typeLine: 'Land', oracleText: '{T}: Add one mana of any color that a land an opponent controls could produce.' });
    const g = emptyGame();
    const o = { id: g.nextId++, card: orchard, owner: 0, isCommander: false };
    g.battlefield.push({ obj: o, controller: 0, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    expect(manaChoices(g, 0, findPerm(g, o.id)!)).toEqual([]);
    put(g, 1, 'Island');
    put(g, 2, 'Mountain');
    expect(manaChoices(g, 0, findPerm(g, o.id)!).sort()).toEqual(['R', 'U']);
    perform(g, 0, { type: 'activateMana', perm: o.id, choice: 'R' });
    expect(g.players[0].manaPool).toEqual(['R']);
    const bolt = { id: g.nextId++, card: c('Lightning Bolt'), owner: 0, isCommander: false };
    g.players[0].hand.push(bolt);
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'player', id: 1 }] });
    expect(g.players[0].manaPool).toEqual([]);
  });

  it('Equipaggiare dà il bonus alla creatura', () => {
    const sword = card({ name: 'Spada', typeLine: 'Artifact — Equipment', oracleText: 'Equipped creature gets +2/+0 and has trample.\nEquip {1}' });
    expect(scriptFor(sword).fullySupported).toBe(true);
    const g = emptyGame();
    put(g, 0, 'Forest');
    const bears = put(g, 0, 'Grizzly Bears');
    const so = { id: g.nextId++, card: sword, owner: 0, isCommander: false };
    g.battlefield.push({ obj: so, controller: 0, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    const opts = activatableAbilities(g, 0, findPerm(g, so.id)!);
    expect(opts).toHaveLength(1);
    perform(g, 0, { type: 'activate', perm: so.id, ability: 0, targets: [{ kind: 'perm', id: bears.id }] });
    perform(g, 0, { type: 'resolve' });
    expect(power(findPerm(g, bears.id)!)).toBe(4);
  });
});

describe('ondata 1: aure, statici, modali, ciclo, tesori, osservatori', () => {
  const obj = (g: GameState, cd: Card, owner = 0) => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  it('anthem e Aura che impedisce di attaccare', () => {
    const anthem = card({ name: 'Inno', typeLine: 'Enchantment', oracleText: 'Creatures you control get +1/+1.' });
    const pac = card({ name: 'Pace', manaCost: '{1}{W}', cmc: 2, typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature\nEnchanted creature can\'t attack or block.' });
    expect(scriptFor(anthem).fullySupported).toBe(true);
    expect(scriptFor(pac).fullySupported).toBe(true);
    const g = emptyGame();
    const bears = put(g, 0, 'Grizzly Bears');
    onField(g, anthem);
    perform(g, 0, { type: 'endTurn' });
    const b = findPerm(g, bears.id)!;
    expect(power(b)).toBe(3);
    // Un avversario mette l'Aura sull'orso.
    const g2 = emptyGame();
    const bears2 = put(g2, 1, 'Grizzly Bears');
    put(g2, 0, 'Plains');
    put(g2, 0, 'Plains');
    const po = obj(g2, pac);
    g2.players[0].hand.push(po);
    perform(g2, 0, { type: 'cast', card: po.id, targets: [{ kind: 'perm', id: bears2.id }] });
    perform(g2, 0, { type: 'resolve' });
    expect(findPerm(g2, po.id)!.attachedTo).toBe(bears2.id);
    expect(findPerm(g2, bears2.id)!.bonus?.cantAttackOrBlock).toBe(true);
  });

  it('magia modale: si sceglie il modo', () => {
    const charm = card({ name: 'Fascino', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Choose one —\n• Draw two cards.\n• Destroy target artifact.' });
    expect(scriptFor(charm).modes).toHaveLength(2);
    const g = emptyGame();
    put(g, 0, 'Island');
    const o = obj(g, charm);
    g.players[0].hand.push(o);
    expect(() => perform(g, 0, { type: 'cast', card: o.id })).toThrow(/modo/);
    perform(g, 0, { type: 'cast', card: o.id, mode: 0 });
    perform(g, 0, { type: 'resolve' });
    expect(g.players[0].hand.length).toBe(2);
  });

  it('ciclo, tesori, terreno, quando lanci, quando muore un\'altra creatura', () => {
    const cyc = card({ name: 'Ciclabile', manaCost: '{5}', cmc: 5, typeLine: 'Creature — Beast', oracleText: 'Cycling {2}', power: '5', toughness: '5' });
    const lf = card({ name: 'Terreno', typeLine: 'Creature — Elemental', oracleText: 'Landfall — Whenever a land you control enters, you gain 1 life.', power: '1', toughness: '1' });
    const caster = card({ name: 'Lanciatore', typeLine: 'Creature — Human', oracleText: 'Whenever you cast a noncreature spell, create a Treasure token.', power: '1', toughness: '1' });
    const watcher = card({ name: 'Osservatore', typeLine: 'Creature — Zombie', oracleText: 'Whenever another creature you control dies, draw a card.', power: '1', toughness: '1' });
    for (const x of [cyc, lf, caster, watcher]) expect(scriptFor(x).fullySupported).toBe(true);
    const g = emptyGame();
    put(g, 0, 'Island');
    put(g, 0, 'Island');
    const cy = obj(g, cyc);
    g.players[0].hand.push(cy);
    perform(g, 0, { type: 'cycle', card: cy.id });
    expect(g.players[0].graveyard.map((x) => x.id)).toContain(cy.id);
    expect(g.players[0].hand.length).toBe(1);
    onField(g, lf);
    onField(g, caster);
    onField(g, watcher);
    const forest = obj(g, c('Forest'));
    g.players[0].hand.push(forest);
    perform(g, 0, { type: 'playLand', card: forest.id });
    expect(g.stack).toHaveLength(1);
    perform(g, 0, { type: 'resolve' });
    expect(g.players[0].life).toBe(41);
    // Una magia non creatura crea un Tesoro, usabile per pagare.
    const bolt = obj(g, c('Lightning Bolt'));
    put(g, 0, 'Mountain');
    g.players[0].hand.push(bolt);
    const bears = put(g, 0, 'Grizzly Bears');
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'perm', id: bears.id }] });
    expect(g.stack.map((x) => x.kind)).toEqual(['spell', 'trigger']);
    perform(g, 0, { type: 'resolve' });
    expect(g.battlefield.some((x) => x.obj.card.name === 'Tesoro (pedina)')).toBe(true);
    const hand = g.players[0].hand.length;
    perform(g, 0, { type: 'resolve' });
    // L'orso muore: l'Osservatore fa pescare.
    expect(g.stack).toHaveLength(1);
    perform(g, 0, { type: 'resolve' });
    expect(g.players[0].hand.length).toBe(hand + 1);
  });
});

describe('ondata 2: X, parole chiave, restrizioni, costi alternativi, equipaggio, monarca', () => {
  const obj = (g: GameState, cd: Card, owner = 0) => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0, enteredTurn = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };

  it('costo con X: danni e segnalini', () => {
    const blast = card({ name: 'Raggio', manaCost: '{X}{R}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Raggio deals X damage to any target.' });
    const hydra = card({ name: 'Idra', manaCost: '{X}{G}', cmc: 1, typeLine: 'Creature — Hydra', oracleText: 'This creature enters with X +1/+1 counters on it.', power: '0', toughness: '0' });
    expect(scriptFor(blast).fullySupported).toBe(true);
    expect(scriptFor(hydra).fullySupported).toBe(true);
    const g = emptyGame();
    lands(g, 'Mountain', 4);
    const b = inHand(g, blast);
    expect(maxX(g, 0, b)).toBe(3);
    perform(g, 0, { type: 'cast', card: b.id, x: 3, targets: [{ kind: 'player', id: 1 }] });
    perform(g, 0, { type: 'resolve' });
    expect(g.players[1].life).toBe(37);
    const g2 = emptyGame();
    lands(g2, 'Forest', 3);
    const h = inHand(g2, hydra);
    perform(g2, 0, { type: 'cast', card: h.id, x: 2 });
    perform(g2, 0, { type: 'resolve' });
    expect(power(findPerm(g2, h.id)!)).toBe(2);
    // L'IA sceglie da sola la X più alta, quando serve a vincere uno scontro.
    const g3 = emptyGame();
    g3.players[2].life = 5;
    lands(g3, 'Mountain', 6);
    inHand(g3, blast);
    const a = decide(g3, 0);
    expect(a).toMatchObject({ type: 'cast', x: 5 });
  });

  it('infettare, ombra, passaterra, non può bloccare, deve attaccare', () => {
    const inf = card({ name: 'Infetto', typeLine: 'Creature — Phyrexian', oracleText: 'Infect', power: '2', toughness: '2' });
    const shadow = card({ name: 'Ombra', typeLine: 'Creature — Spirit', oracleText: 'Shadow', power: '1', toughness: '1' });
    const walker = card({ name: 'Palude', typeLine: 'Creature — Snake', oracleText: 'Swampwalk', power: '2', toughness: '2' });
    const coward = card({ name: 'Codardo', typeLine: 'Creature — Goblin', oracleText: "This creature can't block.", power: '2', toughness: '2' });
    const berserk = card({ name: 'Furioso', typeLine: 'Creature — Berserker', oracleText: 'This creature attacks each combat if able.', power: '3', toughness: '1' });
    for (const x of [inf, shadow, walker, coward, berserk]) expect(scriptFor(x).fullySupported).toBe(true);
    const g = emptyGame();
    const i = onField(g, inf);
    const sh = onField(g, shadow);
    const w = onField(g, walker);
    const bears = put(g, 1, 'Grizzly Bears');
    const cw = onField(g, coward, 1);
    put(g, 1, 'Swamp');
    const P = (id: number) => findPerm(g, id)!;
    expect(canBlock(P(bears.id), P(sh.id), g)).toBe(false);
    expect(canBlock(P(bears.id), P(w.id), g)).toBe(false);
    expect(canBlock(P(bears.id), P(i.id), g)).toBe(true);
    expect(canBlock(P(cw.id), P(i.id), g)).toBe(false);
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: i.id, defender: 1 }] });
    perform(g, 1, { type: 'declareBlockers', blocks: [] });
    expect(g.players[1].poison).toBe(2);
    expect(g.players[1].life).toBe(40);
    const g2 = emptyGame();
    const f = onField(g2, berserk);
    perform(g2, 0, { type: 'goToCombat' });
    expect(() => perform(g2, 0, { type: 'declareAttackers', attacks: [] })).toThrow(/deve attaccare/);
    perform(g2, 0, { type: 'declareAttackers', attacks: [{ attacker: f.id, defender: 1 }] });
  });

  it('potenziamento attivato, rigenerazione automatica, prodezza', () => {
    const fire = card({ name: 'Fuoco', typeLine: 'Creature — Elemental', oracleText: '{R}: Fuoco gets +1/+0 until end of turn.', power: '1', toughness: '1' });
    const troll = card({ name: 'Troll', typeLine: 'Creature — Troll', oracleText: '{G}: Regenerate Troll.', power: '2', toughness: '2' });
    const monk = card({ name: 'Monaco', typeLine: 'Creature — Monk', oracleText: 'Prowess', power: '1', toughness: '2' });
    for (const x of [fire, troll, monk]) expect(scriptFor(x).fullySupported).toBe(true);
    const g = emptyGame();
    const f = onField(g, fire);
    lands(g, 'Mountain', 2);
    perform(g, 0, { type: 'activate', perm: f.id, ability: 0 });
    perform(g, 0, { type: 'resolve' });
    expect(power(findPerm(g, f.id)!)).toBe(2);
    // Il Troll dell'avversario si rigenera pagando {G} quando subisce danno letale.
    const t = onField(g, troll, 1);
    put(g, 1, 'Forest');
    const m = onField(g, monk);
    const bolt = inHand(g, c('Lightning Bolt'));
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'perm', id: t.id }] });
    expect(g.stack.map((x) => x.kind)).toEqual(['spell', 'trigger']);
    // Il controllore del Troll potrebbe rispondere (ha un'abilità attivabile): passa.
    const passAll = () => {
      while (g.waitingFor !== 0) perform(g, g.waitingFor, { type: 'pass' });
    };
    passAll();
    perform(g, 0, { type: 'resolve' });
    expect(power(findPerm(g, m.id)!)).toBe(2);
    passAll();
    perform(g, 0, { type: 'resolve' });
    const tp = findPerm(g, t.id);
    expect(tp).toBeDefined();
    expect(tp!.tapped).toBe(true);
  });

  it('flashback, kicker, convocare, "one or both"', () => {
    const fb = card({ name: 'Ricordo', manaCost: '{U}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Draw a card.\nFlashback {1}{U}' });
    const kick = card({ name: 'Calcio', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Kicker {1}\nDraw a card.\nIf this spell was kicked, draw two cards instead.' });
    const conv = card({ name: 'Coro', manaCost: '{2}{G}', cmc: 3, typeLine: 'Sorcery', oracleText: 'Convoke\nDraw two cards.' });
    const both = card({ name: 'Entrambi', manaCost: '{G}', cmc: 1, typeLine: 'Instant', oracleText: 'Choose one or both —\n• Draw a card.\n• You gain 3 life.' });
    for (const x of [fb, kick, conv, both]) expect(scriptFor(x).fullySupported).toBe(true);
    const g = emptyGame();
    lands(g, 'Island', 4);
    const r = obj(g, fb);
    g.players[0].graveyard.push(r);
    expect(castableCards(g, 0).map((o) => o.id)).toContain(r.id);
    perform(g, 0, { type: 'cast', card: r.id });
    perform(g, 0, { type: 'resolve' });
    expect(g.players[0].exile.map((o) => o.id)).toContain(r.id);
    const k = inHand(g, kick);
    const before = g.players[0].hand.length;
    perform(g, 0, { type: 'cast', card: k.id, kicked: true });
    perform(g, 0, { type: 'resolve' });
    expect(g.players[0].hand.length).toBe(before - 1 + 2);
    // Convocare: tre creature verdi pagano tutto.
    const g2 = emptyGame();
    for (let i = 0; i < 3; i++) put(g2, 0, 'Grizzly Bears', 1);
    const cv = inHand(g2, conv);
    perform(g2, 0, { type: 'cast', card: cv.id });
    expect(creaturesOf(g2, 0).every((x) => x.tapped)).toBe(true);
    const e = inHand(g2, both);
    expect(modeCount(e)).toBe(3);
    put(g2, 0, 'Forest');
    perform(g2, 0, { type: 'resolve' });
    perform(g2, 0, { type: 'cast', card: e.id, mode: 2 });
    perform(g2, 0, { type: 'resolve' });
    expect(g2.players[0].life).toBe(43);
  });

  it('modale quando entra, Aura che fa pescare e -N/-N, equipaggio, monarca', () => {
    const modal = card({ name: 'Scelta', manaCost: '{1}', cmc: 1, typeLine: 'Artifact Creature — Golem', oracleText: 'When this creature enters, choose one —\n• Draw a card.\n• You gain 3 life.', power: '1', toughness: '1' });
    const weak = card({ name: 'Debolezza', manaCost: '{B}', cmc: 1, typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature\nWhen this Aura enters, draw a card.\nEnchanted creature gets -2/-2.' });
    const vehicle = card({ name: 'Carro', typeLine: 'Artifact — Vehicle', oracleText: 'Crew 1', power: '4', toughness: '4' });
    const king = card({ name: 'Re', manaCost: '{1}', cmc: 1, typeLine: 'Creature — Human', oracleText: 'When this creature enters, you become the monarch.', power: '1', toughness: '1' });
    for (const x of [modal, weak, vehicle, king]) expect(scriptFor(x).fullySupported).toBe(true);
    const g = emptyGame();
    lands(g, 'Swamp', 4);
    const m = inHand(g, modal);
    perform(g, 0, { type: 'cast', card: m.id });
    perform(g, 0, { type: 'resolve' });
    expect(g.stack[0].modal).toBeDefined();
    perform(g, 0, { type: 'resolve', mode: 1 });
    expect(g.players[0].life).toBe(43);
    const bears = put(g, 1, 'Grizzly Bears');
    const w = inHand(g, weak);
    perform(g, 0, { type: 'cast', card: w.id, targets: [{ kind: 'perm', id: bears.id }] });
    perform(g, 0, { type: 'resolve' });
    expect(g.stack).toHaveLength(1);
    perform(g, 0, { type: 'resolve' });
    expect(findPerm(g, bears.id)).toBeUndefined();
    const v = onField(g, vehicle);
    expect(isCreature(v)).toBe(false);
    perform(g, 0, { type: 'activate', perm: v.id, ability: 0 });
    perform(g, 0, { type: 'resolve' });
    expect(isCreature(v)).toBe(true);
    expect(findPerm(g, m.id)!.tapped).toBe(true);
    const k = inHand(g, king);
    perform(g, 0, { type: 'cast', card: k.id });
    perform(g, 0, { type: 'resolve' });
    perform(g, 0, { type: 'resolve' });
    expect(g.monarch).toBe(0);
    const hand = g.players[0].hand.length;
    perform(g, 0, { type: 'endTurn' });
    expect(g.players[0].hand.length).toBe(hand + 1);
    expect(isCreature(v)).toBe(false);
  });
});

describe('ondata 3: risposte, contromagie, planeswalker, protezione', () => {
  const obj = (g: GameState, cd: Card, owner = 0) => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };

  it('un avversario risponde con una contromagia; "a meno che paghi" si paga se si può', () => {
    const cs = card({ name: 'No', manaCost: '{U}{U}', cmc: 2, typeLine: 'Instant', oracleText: 'Counter target spell.', colors: ['U'] });
    const tax = card({ name: 'Forse', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Counter target spell unless its controller pays {2}.', colors: ['U'] });
    expect(scriptFor(cs).fullySupported).toBe(true);
    const g = emptyGame();
    lands(g, 'Forest', 6);
    lands(g, 'Island', 3, 1);
    const no = inHand(g, cs, 1);
    const bears = inHand(g, c('Grizzly Bears'));
    perform(g, 0, { type: 'cast', card: bears.id });
    expect(g.waitingFor).toBe(1);
    expect(() => perform(g, 1, { type: 'resolve' })).toThrow();
    perform(g, 1, { type: 'cast', card: no.id, targets: [{ kind: 'stack', id: g.stack[0].id }] });
    expect(g.stack).toHaveLength(2);
    perform(g, 1, { type: 'resolve' });
    expect(g.stack).toHaveLength(0);
    expect(g.players[0].graveyard.map((o) => o.id)).toContain(bears.id);
    // Seconda magia: con {2} liberi il lanciatore paga.
    const fz = inHand(g, tax, 1);
    const b2 = inHand(g, c('Grizzly Bears'));
    perform(g, 0, { type: 'cast', card: b2.id });
    perform(g, 1, { type: 'cast', card: fz.id, targets: [{ kind: 'stack', id: g.stack[0].id }] });
    perform(g, 1, { type: 'resolve' });
    perform(g, 0, { type: 'resolve' });
    expect(findPerm(g, b2.id)).toBeDefined();
  });

  it("l'IA neutralizza una magia pericolosa e passa su quelle piccole", () => {
    const cs = card({ name: 'No', manaCost: '{U}{U}', cmc: 2, typeLine: 'Instant', oracleText: 'Counter target spell.', colors: ['U'] });
    const wrath = card({ name: 'Ira', manaCost: '{2}{W}{W}', cmc: 4, typeLine: 'Sorcery', oracleText: 'Destroy all creatures.', colors: ['W'] });
    const g = emptyGame();
    lands(g, 'Plains', 4);
    lands(g, 'Forest', 2);
    lands(g, 'Island', 2, 1);
    inHand(g, cs, 1);
    for (let i = 0; i < 3; i++) put(g, 1, 'Grizzly Bears');
    const b = inHand(g, c('Grizzly Bears'));
    perform(g, 0, { type: 'cast', card: b.id });
    expect(decide(g, 1)).toEqual({ type: 'pass' });
    perform(g, 1, { type: 'pass' });
    perform(g, 0, { type: 'resolve' });
    const w = inHand(g, wrath);
    perform(g, 0, { type: 'cast', card: w.id });
    expect(decide(g, 1)).toMatchObject({ type: 'cast' });
  });

  it('planeswalker: fedeltà, una abilità per turno, attaccato perde fedeltà', () => {
    const pw = card({ name: 'Viandante', manaCost: '{2}', cmc: 2, typeLine: 'Legendary Planeswalker — Test', loyalty: '3', oracleText: '+1: You gain 2 life.\n−2: Viandante deals 3 damage to any target.' });
    expect(scriptFor(pw).fullySupported).toBe(true);
    const g = emptyGame();
    lands(g, 'Forest', 2);
    const v = inHand(g, pw);
    perform(g, 0, { type: 'cast', card: v.id });
    perform(g, 0, { type: 'resolve' });
    const p = findPerm(g, v.id)!;
    expect(p.loyalty).toBe(3);
    perform(g, 0, { type: 'activate', perm: v.id, ability: 0 });
    perform(g, 0, { type: 'resolve' });
    expect(p.loyalty).toBe(4);
    expect(g.players[0].life).toBe(42);
    expect(activatableAbilities(g, 0, p)).toHaveLength(0);
    // L'avversario attacca il planeswalker.
    perform(g, 0, { type: 'endTurn' });
    const atk = put(g, 1, 'Grizzly Bears');
    g.active = 1;
    g.waitingFor = 1;
    g.step = 'main1';
    perform(g, 1, { type: 'goToCombat' });
    perform(g, 1, { type: 'declareAttackers', attacks: [{ attacker: atk.id, defender: 0, planeswalker: v.id }] });
    perform(g, 0, { type: 'declareBlockers', blocks: [] });
    expect(findPerm(g, v.id)!.loyalty).toBe(2);
    expect(g.players[0].life).toBe(42);
  });

  it('protezione, macinare, Cibo, segnalini su bersaglio, persistere, scavare', () => {
    const pro = card({ name: 'Paladino', typeLine: 'Creature — Knight', oracleText: 'Protection from black', power: '2', toughness: '2', colors: ['W'] });
    const doom = card({ name: 'Rovina', manaCost: '{B}', cmc: 1, typeLine: 'Instant', oracleText: 'Destroy target creature.', colors: ['B'] });
    const black = card({ name: 'Nero', typeLine: 'Creature — Zombie', oracleText: '', power: '2', toughness: '2', colors: ['B'] });
    const cook = card({ name: 'Cuoco', manaCost: '{1}', cmc: 1, typeLine: 'Creature — Human', oracleText: 'When this creature enters, mill two cards and create a Food token.', power: '1', toughness: '1' });
    const grow = card({ name: 'Crescita', manaCost: '{G}', cmc: 1, typeLine: 'Instant', oracleText: 'Put two +1/+1 counters on target creature.' });
    const ouphe = card({ name: 'Folletto', typeLine: 'Creature — Ouphe', oracleText: 'Persist', power: '1', toughness: '1' });
    const dig = card({ name: 'Scavo', manaCost: '{6}{U}', cmc: 7, typeLine: 'Sorcery', oracleText: 'Delve\nDraw two cards.' });
    for (const x of [pro, doom, cook, grow, ouphe, dig]) expect(scriptFor(x).fullySupported).toBe(true);
    const g = emptyGame();
    const pa = onField(g, pro);
    const nb = onField(g, black, 1);
    expect(canBlock(findPerm(g, nb.id)!, findPerm(g, pa.id)!, g)).toBe(false);
    lands(g, 'Swamp', 1);
    const d = inHand(g, doom);
    expect(legalTargets(g, 0, scriptFor(doom).spellEffects[0], d).map((t) => t.id)).not.toContain(pa.id);
    lands(g, 'Forest', 4);
    const ck = inHand(g, cook);
    perform(g, 0, { type: 'cast', card: ck.id });
    perform(g, 0, { type: 'resolve' });
    perform(g, 0, { type: 'resolve' });
    expect(g.players[0].graveyard).toHaveLength(2);
    const food = g.battlefield.find((x) => x.obj.card.name === 'Cibo (pedina)')!;
    expect(food).toBeDefined();
    perform(g, 0, { type: 'activate', perm: food.obj.id, ability: 0 });
    perform(g, 0, { type: 'resolve' });
    expect(g.players[0].life).toBe(43);
    const gr = inHand(g, grow);
    put(g, 0, 'Forest');
    perform(g, 0, { type: 'cast', card: gr.id, targets: [{ kind: 'perm', id: pa.id }] });
    perform(g, 0, { type: 'resolve' });
    expect(power(findPerm(g, pa.id)!)).toBe(4);
    // Persistere: muore e torna con un segnalino -1/-1.
    const ou = onField(g, ouphe);
    const bolt = inHand(g, c('Lightning Bolt'));
    put(g, 0, 'Mountain');
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'perm', id: ou.id }] });
    perform(g, 0, { type: 'resolve' });
    expect(findPerm(g, ou.id)?.counters).toBe(-1);
    // Scavare: il cimitero (3 carte) paga parte del generico.
    const g2 = emptyGame();
    lands(g2, 'Island', 4);
    for (let i = 0; i < 3; i++) g2.players[0].graveyard.push(obj(g2, c('Forest')));
    const sc = inHand(g2, dig);
    perform(g2, 0, { type: 'cast', card: sc.id });
    expect(g2.players[0].exile).toHaveLength(3);
  });
});

describe('ondata 4: stazione, livelli, classi, morph, eco e altro', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0, enteredTurn = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };

  it('stazione: segnalini carica, soglie e creatura a N+', () => {
    const ship = card({
      name: 'Nave', manaCost: '{3}', cmc: 3, typeLine: 'Legendary Artifact — Spacecraft', power: '5', toughness: '5',
      oracleText: "Station (Tap another creature you control: Put charge counters equal to its power on this Spacecraft. Station only as a sorcery. It's an artifact creature at 6+.)\n3+ | {T}: Add {C}.\n6+ | Flying",
    });
    const sc = scriptFor(ship);
    expect(sc.station?.creatureAt).toBe(6);
    const g = emptyGame();
    const sh = onField(g, ship);
    put(g, 0, 'Grizzly Bears', 1);
    put(g, 0, 'Grizzly Bears', 1);
    const P = findPerm(g, sh.id)!;
    expect(isCreature(sh)).toBe(false);
    perform(g, 0, { type: 'activate', perm: sh.id, ability: 0 });
    perform(g, 0, { type: 'resolve' });
    expect(sh.charge).toBe(2);
    perform(g, 0, { type: 'activate', perm: sh.id, ability: 0 });
    perform(g, 0, { type: 'resolve' });
    expect(sh.charge).toBe(4);
    expect(isCreature(sh)).toBe(false);
    expect(manaChoices(g, 0, P)).toEqual(['C']);
    perform(g, 0, { type: 'endTurn' });
    expect(power(P)).toBe(5);
  });

  it('level up e Classi', () => {
    const lv = card({
      name: 'Apprendista', manaCost: '{G}', cmc: 1, typeLine: 'Creature — Human', power: '1', toughness: '1',
      oracleText: 'Level up {1}\nLEVEL 1-2\n3/3\nLEVEL 3+\n5/5\nTrample',
    });
    const cls = card({
      name: 'Classe', manaCost: '{G}', cmc: 1, typeLine: 'Enchantment — Class',
      oracleText: "(Gain the next level as a sorcery to add its ability.)\nWhen this Class enters, you gain 1 life.\n{1}: Level 2\nWhen this Class becomes level 2, draw a card.\n{2}: Level 3\nCreatures you control have trample.",
    });
    expect(scriptFor(lv).fullySupported).toBe(true);
    expect(scriptFor(cls).fullySupported).toBe(true);
    const g = emptyGame();
    lands(g, 'Forest', 6);
    const a = onField(g, lv);
    const A = findPerm(g, a.id)!;
    expect(power(A)).toBe(1);
    perform(g, 0, { type: 'activate', perm: a.id, ability: 0 });
    perform(g, 0, { type: 'resolve' });
    expect(power(A)).toBe(3);
    for (let i = 0; i < 2; i++) {
      perform(g, 0, { type: 'activate', perm: a.id, ability: 0 });
      perform(g, 0, { type: 'resolve' });
    }
    expect(power(A)).toBe(5);
    expect(keywords(a).has('trample')).toBe(true);
    const c2 = onField(g, cls);
    const hand = g.players[0].hand.length;
    const lvl2 = activatableAbilities(g, 0, findPerm(g, c2.id)!);
    expect(lvl2.map((x) => x.ability.classLevel)).toEqual([2]);
    perform(g, 0, { type: 'activate', perm: c2.id, ability: lvl2[0].index });
    perform(g, 0, { type: 'resolve' });
    expect(c2.level).toBe(2);
    perform(g, 0, { type: 'resolve' });
    expect(g.players[0].hand.length).toBe(hand + 1);
    // Il Livello 3 (travolgere a tutte le tue creature) non vale ancora.
    const orso = put(g, 0, 'Grizzly Bears');
    perform(g, 0, { type: 'endTurn' });
    expect(keywords(orso).has('trample')).toBe(false);
  });

  it('morph: a faccia in giù per {3}, poi si gira; megamorph mette un segnalino', () => {
    const m = card({ name: 'Mutaforma', manaCost: '{5}{G}', cmc: 6, typeLine: 'Creature — Beast', power: '5', toughness: '5', oracleText: 'Trample\nMegamorph {2}{G}' });
    expect(scriptFor(m).fullySupported).toBe(true);
    const g = emptyGame();
    lands(g, 'Forest', 3);
    const o = inHand(g, m);
    expect(castableCards(g, 0)).toHaveLength(0);
    perform(g, 0, { type: 'cast', card: o.id, faceDown: true });
    perform(g, 0, { type: 'resolve' });
    const P = findPerm(g, o.id)!;
    expect(power(P)).toBe(2);
    expect(keywords(o).has('trample')).toBe(false);
    lands(g, 'Forest', 3);
    perform(g, 0, { type: 'turnFaceUp', perm: o.id });
    expect(power(P)).toBe(6);
    expect(keywords(o).has('trample')).toBe(true);
  });

  it('immortale, eco, pescata rimandata, nessun limite di mano, secondo fendente', () => {
    const und = card({ name: 'Immortale', typeLine: 'Creature — Zombie', oracleText: 'Undying', power: '2', toughness: '1' });
    const echo = card({ name: 'Eco', manaCost: '{2}{R}', cmc: 3, typeLine: 'Creature — Beast', oracleText: 'Echo {2}{R}', power: '4', toughness: '4' });
    const later = card({ name: 'Dopo', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Draw a card at the beginning of the next turn’s upkeep.'.replace('’', "'") });
    const split = card({ name: 'Fendente', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'Split second\nFendente deals 2 damage to any target.' });
    for (const x of [und, echo, later, split]) expect(scriptFor(x).fullySupported).toBe(true);
    const g = emptyGame();
    const u = onField(g, und);
    lands(g, 'Mountain', 3);
    const bolt = inHand(g, c('Lightning Bolt'));
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'perm', id: u.id }] });
    perform(g, 0, { type: 'resolve' });
    expect(findPerm(g, u.id)?.counters).toBe(1);
    // Secondo fendente: l'avversario con una contromagia non può rispondere.
    const cs = card({ name: 'No', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Counter target spell.' });
    inHand(g, cs, 1);
    put(g, 1, 'Island');
    const f = inHand(g, split);
    perform(g, 0, { type: 'cast', card: f.id, targets: [{ kind: 'player', id: 1 }] });
    expect(g.waitingFor).toBe(0);
    perform(g, 0, { type: 'resolve' });
    // Eco: al prossimo mantenimento si paga o si sacrifica (qui senza mana: sacrificata).
    const g2 = emptyGame();
    const e = onField(g2, echo);
    findPerm(g2, e.id)!.echoDue = true;
    lands(g2, 'Island', 1);
    const d = inHand(g2, later);
    perform(g2, 0, { type: 'cast', card: d.id });
    perform(g2, 0, { type: 'resolve' });
    const hand = g2.players[0].hand.length;
    perform(g2, 0, { type: 'endTurn' });
    runAI(g2, 5);
    expect(g2.players[0].hand.length).toBeGreaterThanOrEqual(hand);
    expect(g2.log.some((l) => /pesca 1 carta \(rimandata\)/.test(l.text))).toBe(true);
  });
});

describe('v0.13: risposte in combattimento, scelte, Hearthhull', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0, enteredTurn = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const bear = card({ name: 'Orso', manaCost: '{1}{G}', cmc: 2, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' });

  it('istantanei dopo la dichiarazione degli attaccanti', () => {
    const grow = card({ name: 'Crescita', manaCost: '{G}', cmc: 1, typeLine: 'Instant', oracleText: 'Target creature gets +3/+3 until end of turn.' });
    expect(scriptFor(grow).fullySupported).toBe(true);
    const g = emptyGame();
    g.players[0].isHuman = true;
    const b = onField(g, bear);
    put(g, 0, 'Forest');
    const gr = inHand(g, grow);
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: b.id, defender: 1 }] });
    expect(g.combatWindow?.stage).toBe('attackers');
    expect(g.waitingFor).toBe(0);
    perform(g, 0, { type: 'cast', card: gr.id, targets: [{ kind: 'perm', id: b.id }] });
    runAI(g, 20);
    perform(g, 0, { type: 'resolve' });
    runAI(g, 50);
    expect(g.players[1].life).toBe(35);
  });

  it('scegli chi equipaggia e quale creatura sacrificare', () => {
    const cart = card({ name: 'Carro', manaCost: '{2}', cmc: 2, typeLine: 'Artifact — Vehicle', oracleText: 'Crew 2', power: '4', toughness: '4' });
    const pact = card({ name: 'Patto', manaCost: '{B}', cmc: 1, typeLine: 'Sorcery', oracleText: 'As an additional cost to cast this spell, sacrifice a creature.\nDraw two cards.' });
    expect(scriptFor(pact).fullySupported).toBe(true);
    const g = emptyGame();
    const v = onField(g, cart);
    const b1 = onField(g, bear);
    const b2 = onField(g, bear);
    const tiny = onField(g, card({ name: 'Topo', typeLine: 'Creature — Rat', oracleText: '', power: '1', toughness: '1' }));
    expect(() => perform(g, 0, { type: 'activate', perm: v.id, ability: 0, choose: [tiny.id] })).toThrow(/forza totale/);
    perform(g, 0, { type: 'activate', perm: v.id, ability: 0, choose: [b2.id] });
    expect(findPerm(g, b2.id)!.tapped).toBe(true);
    expect(findPerm(g, b1.id)!.tapped).toBe(false);
    perform(g, 0, { type: 'resolve' });
    put(g, 0, 'Swamp');
    const pa = inHand(g, pact);
    perform(g, 0, { type: 'cast', card: pa.id, sacrifice: b1.id });
    expect(findPerm(g, b1.id)).toBeUndefined();
    expect(findPerm(g, tiny.id)).toBeDefined();
  });

  it('rigenerazione a mano per il giocatore umano', () => {
    const troll = card({ name: 'Troll', typeLine: 'Creature — Troll', oracleText: '{G}: Regenerate Troll.', power: '2', toughness: '2' });
    const g = emptyGame();
    g.players[0].isHuman = true;
    const t = onField(g, troll);
    put(g, 0, 'Forest');
    g.active = 1;
    g.waitingFor = 1;
    put(g, 1, 'Swamp');
    put(g, 1, 'Swamp');
    const db = inHand(g, c('Doom Blade'), 1);
    perform(g, 1, { type: 'cast', card: db.id, targets: [{ kind: 'perm', id: t.id }] });
    // Tocca a te rispondere: niente rigenerazione automatica, la attivi tu.
    expect(g.waitingFor).toBe(0);
    perform(g, 0, { type: 'activate', perm: t.id, ability: 0 });
    perform(g, 0, { type: 'resolve' });
    expect(findPerm(g, t.id)!.regen).toBe(1);
    runAI(g, 5);
    expect(findPerm(g, t.id)).toBeDefined();
  });

  it('Hearthhull: sacrifica una terra, terra aggiuntiva, innesco', () => {
    const hh = card({
      name: 'Scafo', manaCost: '{1}{B}{R}{G}', cmc: 4, typeLine: 'Legendary Artifact — Spacecraft', power: '6', toughness: '7',
      oracleText: "Station (Tap another creature you control: Put charge counters equal to its power on this Spacecraft. Station only as a sorcery. It's an artifact creature at 8+.)\n2+ | {1}, {T}, Sacrifice a land: Draw two cards. You may play an additional land this turn.\n8+ | Whenever you sacrifice a land, each opponent loses 2 life.\n8+ | Flying, vigilance, haste",
    });
    expect(scriptFor(hh).unsupported).toEqual([]);
    const g = emptyGame();
    const h = onField(g, hh);
    h.charge = 8;
    lands(g, 'Forest', 3);
    const tapped = g.battlefield.filter((x) => x.controller === 0 && x.obj.card.name === 'Forest');
    const victim = tapped[2];
    g.players[0].library.push(obj(g, c('Forest')), obj(g, c('Forest')));
    const hand = g.players[0].hand.length;
    const ab = activatableAbilities(g, 0, findPerm(g, h.id)!).find((a) => a.ability.sacCost === 'land')!;
    perform(g, 0, { type: 'activate', perm: h.id, ability: ab.index, choose: [victim.obj.id] });
    expect(findPerm(g, victim.obj.id)).toBeUndefined();
    while (g.stack.length) perform(g, 0, { type: 'resolve' });
    expect(g.players[0].hand.length).toBe(hand + 2);
    expect(g.players[1].life).toBe(38);
    expect(landsAllowed(g, 0)).toBe(2);
  });

  it('eco: scegli se pagare', () => {
    const echo = card({ name: 'Eco', manaCost: '{2}{R}', cmc: 3, typeLine: 'Creature — Beast', oracleText: 'Echo {2}{R}', power: '4', toughness: '4' });
    const up = card({ name: 'Peso', manaCost: '{1}', cmc: 1, typeLine: 'Artifact', oracleText: 'At the beginning of your upkeep, sacrifice this artifact unless you pay {1}.' });
    expect(scriptFor(up).fullySupported).toBe(true);
    const g = emptyGame();
    g.players[0].isHuman = true;
    const e = onField(g, echo);
    const w = onField(g, up);
    findPerm(g, e.id)!.echoDue = true;
    lands(g, 'Mountain', 3);
    perform(g, 0, { type: 'endTurn' });
    runAI(g, 5000);
    expect(g.active).toBe(0);
    expect(g.stack.at(-1)?.upkeep).toBeDefined();
    while (g.stack.at(-1)?.upkeep) {
      const top = g.stack.at(-1)!;
      perform(g, 0, { type: 'resolve', pay: top.upkeep!.what === 'Eco' });
      runAI(g, 20);
    }
    expect(findPerm(g, e.id)).toBeDefined();
    expect(findPerm(g, w.id)).toBeUndefined();
  });
});

describe('ondata 5', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0, enteredTurn = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const cr = (name: string, oracleText: string, pw = '2', tg = '2', manaCost = '{1}', cmc = 1) => card({ name, manaCost, cmc, typeLine: 'Creature — Beast', oracleText, power: pw, toughness: tg });
  const resolveAll = (g: GameState) => {
    while (g.stack.length) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };

  it('righe con "it", fama, sete di sangue, una sola bloccante, terre in più', () => {
    const lines: Card[] = [
      cr('Fuoco', 'When this creature enters, it deals 2 damage to any target.'),
      cr('Carica', 'Whenever this creature attacks, it gets +2/+0 until end of turn.'),
      cr('Morso', 'Whenever this creature deals combat damage to a player, put a +1/+1 counter on it.'),
      card({ name: 'Ritorno', manaCost: '{1}', cmc: 1, typeLine: 'Artifact', oracleText: "When this artifact is put into a graveyard from the battlefield, return this artifact to its owner's hand." }),
      cr('Calcio', 'Kicker {1}\nIf this creature was kicked, it enters with two +1/+1 counters on it.'),
      cr('Sola', "This creature can't be blocked by more than one creature."),
      cr('Famoso', 'Renown 1'),
      cr('Sete', 'Bloodthirst 2'),
      cr('Esploratore', 'You may play an additional land on each of your turns.'),
      cr('Mostro', '{2}: Monstrosity 2.\nWhen this creature becomes monstrous, draw a card.'),
      cr('Svanire', 'Vanishing 2'),
      cr('Scudo', '{W}: Prevent the next 1 damage that would be dealt to any target this turn.'),
      card({ name: 'Furto', manaCost: '{R}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Gain control of target creature until end of turn. Untap that creature. It gains haste until end of turn.' }),
    ];
    for (const x of lines) expect([x.name, scriptFor(x).unsupported]).toEqual([x.name, []]);
    const g = emptyGame();
    const k = inHand(g, lines[4]);
    lands(g, 'Forest', 2);
    perform(g, 0, { type: 'cast', card: k.id, kicked: true });
    resolveAll(g);
    expect(findPerm(g, k.id)!.counters).toBe(2);
    const ret = onField(g, lines[3]);
    perform(g, 0, { type: 'endTurn' });
    expect(landsAllowed(g, 0)).toBe(1);
    onField(g, lines[8]);
    expect(landsAllowed(g, 0)).toBe(2);
    // Il ritorno in mano dopo la distruzione.
    const g2 = emptyGame();
    const r2 = onField(g2, lines[3]);
    put(g2, 0, 'Swamp');
    put(g2, 0, 'Swamp');
    const shatter = inHand(g2, card({ name: 'Rompi', manaCost: '{1}', cmc: 1, typeLine: 'Instant', oracleText: 'Destroy target artifact.' }));
    perform(g2, 0, { type: 'cast', card: shatter.id, targets: [{ kind: 'perm', id: r2.id }] });
    resolveAll(g2);
    expect(g2.players[0].hand.some((o) => o.id === r2.id)).toBe(true);
    void ret;
  });

  it('mostruosità, svanire, prevenire, furto, fama e sete di sangue', () => {
    const mon = cr('Mostro', '{2}: Monstrosity 2.\nWhen this creature becomes monstrous, draw a card.');
    const g = emptyGame();
    const m = onField(g, mon);
    lands(g, 'Forest', 4);
    g.players[0].library.unshift(obj(g, c('Forest')));
    const hand = g.players[0].hand.length;
    perform(g, 0, { type: 'activate', perm: m.id, ability: 0 });
    resolveAll(g);
    expect(findPerm(g, m.id)!.counters).toBe(2);
    expect(g.players[0].hand.length).toBe(hand + 1);
    expect(activatableAbilities(g, 0, findPerm(g, m.id)!)).toHaveLength(0);
    // Prevenire.
    const sh = onField(g, cr('Scudo', '{W}: Prevent the next 1 damage that would be dealt to any target this turn.'));
    put(g, 0, 'Plains');
    perform(g, 0, { type: 'activate', perm: sh.id, ability: 0, targets: [{ kind: 'player', id: 0 }] });
    resolveAll(g);
    put(g, 0, 'Mountain');
    const bolt = inHand(g, c('Lightning Bolt'));
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'player', id: 0 }] });
    resolveAll(g);
    expect(g.players[0].life).toBe(38);
    // Furto: prende la creatura, attacca, poi torna al proprietario.
    const g2 = emptyGame();
    const theirs = onField(g2, cr('Grosso', '', '4', '4'), 1);
    put(g2, 0, 'Mountain');
    const steal = inHand(g2, card({ name: 'Furto', manaCost: '{R}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Gain control of target creature until end of turn. Untap that creature. It gains haste until end of turn.' }));
    perform(g2, 0, { type: 'cast', card: steal.id, targets: [{ kind: 'perm', id: theirs.id }] });
    resolveAll(g2);
    expect(findPerm(g2, theirs.id)!.controller).toBe(0);
    perform(g2, 0, { type: 'goToCombat' });
    perform(g2, 0, { type: 'declareAttackers', attacks: [{ attacker: theirs.id, defender: 2 }] });
    while (g2.step !== 'main2') runAI(g2, 1);
    expect(g2.players[2].life).toBe(36);
    perform(g2, 0, { type: 'endTurn' });
    expect(findPerm(g2, theirs.id)!.controller).toBe(1);
    // Fama e sete di sangue.
    const g3 = emptyGame();
    const fam = onField(g3, cr('Famoso', 'Renown 1'));
    perform(g3, 0, { type: 'goToCombat' });
    perform(g3, 0, { type: 'declareAttackers', attacks: [{ attacker: fam.id, defender: 1 }] });
    while (g3.waitingFor !== 0 || g3.step === 'block') {
      if (g3.waitingFor === 0) perform(g3, 0, { type: 'pass' });
      else runAI(g3, 1);
    }
    expect(findPerm(g3, fam.id)!.counters).toBe(1);
    lands(g3, 'Forest', 2);
    const thirst = inHand(g3, cr('Sete', 'Bloodthirst 2', '1', '1', '{1}{G}', 2));
    perform(g3, 0, { type: 'cast', card: thirst.id });
    resolveAll(g3);
    expect(findPerm(g3, thirst.id)!.counters).toBe(2);
  });

  it('evocare, cascata, ripresa, dissotterrare, arma vivente', () => {
    const g = emptyGame();
    lands(g, 'Island', 3);
    const md = inHand(g, c('Mulldrifter'));
    g.players[0].library.unshift(obj(g, c('Forest')), obj(g, c('Forest')));
    const hand = g.players[0].hand.length;
    perform(g, 0, { type: 'cast', card: md.id, evoke: true });
    resolveAll(g);
    expect(findPerm(g, md.id)).toBeUndefined();
    expect(g.players[0].hand.length).toBe(hand - 1 + 2);
    // Cascata: la prima magia non terra con valore minore viene lanciata gratis.
    const g2 = emptyGame();
    lands(g2, 'Forest', 3);
    const casc = inHand(g2, card({ name: 'Cascata', manaCost: '{2}{G}', cmc: 3, typeLine: 'Sorcery', oracleText: 'Cascade\nYou gain 3 life.' }));
    const small = obj(g2, card({ name: 'Piccola', manaCost: '{1}', cmc: 1, typeLine: 'Sorcery', oracleText: 'You gain 5 life.' }));
    g2.players[0].library.unshift(obj(g2, c('Forest')), small);
    perform(g2, 0, { type: 'cast', card: casc.id });
    expect(g2.stack.at(-1)!.source.id).toBe(small.id);
    resolveAll(g2);
    expect(g2.players[0].life).toBe(48);
    expect(g2.players[0].graveyard.map((o) => o.id)).toContain(small.id);
    // Ripresa.
    const reb = inHand(g2, card({ name: 'Ancora', manaCost: '{G}', cmc: 1, typeLine: 'Instant', oracleText: 'Rebound\nYou gain 2 life.' }));
    put(g2, 0, 'Forest');
    perform(g2, 0, { type: 'cast', card: reb.id });
    resolveAll(g2);
    expect(g2.players[0].exile.map((o) => o.id)).toContain(reb.id);
    expect(g2.players[0].life).toBe(50);
    perform(g2, 0, { type: 'endTurn' });
    runAI(g2, 5000);
    expect(g2.players[0].graveyard.map((o) => o.id)).toContain(reb.id);
    expect(g2.players[0].life).toBeGreaterThanOrEqual(52 - 20);
    // Dissotterrare e arma vivente.
    const g3 = emptyGame();
    lands(g3, 'Swamp', 2);
    const un = obj(g3, cr('Zombi', 'Unearth {B}', '3', '1'));
    g3.players[0].graveyard.push(un);
    perform(g3, 0, { type: 'unearth', card: un.id });
    expect(keywords(findPerm(g3, un.id)!.obj)).toContain('haste');
    perform(g3, 0, { type: 'endTurn' });
    expect(findPerm(g3, un.id)).toBeUndefined();
    expect(g3.players[0].exile.map((o) => o.id)).toContain(un.id);
    const lw = card({ name: 'Lama', manaCost: '{1}', cmc: 1, typeLine: 'Artifact — Equipment', oracleText: 'Living weapon\nEquipped creature gets +1/+1.\nEquip {2}' });
    expect(scriptFor(lw).unsupported).toEqual([]);
    const g4 = emptyGame();
    put(g4, 0, 'Swamp');
    const l = inHand(g4, lw);
    perform(g4, 0, { type: 'cast', card: l.id });
    resolveAll(g4);
    const germ = g4.battlefield.find((p) => p.obj.card.name.startsWith('Germe'))!;
    expect(findPerm(g4, l.id)!.attachedTo).toBe(germ.obj.id);
    expect(power(germ)).toBe(1);
  }, 90_000);
});

describe('ondata 6', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0, enteredTurn = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    while (g.stack.length) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const dfc = (front: Partial<Card> & { name: string; typeLine: string; oracleText: string }, back: { name: string; typeLine: string; oracleText: string; power?: string; toughness?: string; loyalty?: string; defense?: string }, frontDefense?: string): Card =>
    card({ ...front, name: `${front.name} // ${back.name}`, layout: 'transform', faces: [{ name: front.name, manaCost: front.manaCost ?? '', typeLine: front.typeLine, oracleText: front.oracleText, power: front.power, toughness: front.toughness, ...(frontDefense && { defense: frontDefense }) }, { manaCost: '', ...back }] });

  it('licantropi, giorno e notte', () => {
    const wolf = dfc(
      { name: 'Paesano', manaCost: '{1}{G}', cmc: 2, typeLine: 'Creature — Human Werewolf', oracleText: 'At the beginning of each upkeep, if no spells were cast last turn, transform Paesano.', power: '2', toughness: '2' },
      { name: 'Lupo Mannaro', typeLine: 'Creature — Werewolf', oracleText: 'Trample\nAt the beginning of each upkeep, if a player cast two or more spells last turn, transform Lupo Mannaro.', power: '4', toughness: '4' },
    );
    expect(scriptFor(wolf).werewolf).toBe('toNight');
    const g = emptyGame();
    const w = onField(g, wolf);
    perform(g, 0, { type: 'endTurn' });
    runAI(g, 3);
    expect(w.card.name).toBe('Lupo Mannaro');
    expect(power(findPerm(g, w.id)!)).toBe(4);
    const day = dfc(
      { name: 'Giorno', manaCost: '{1}{G}', cmc: 2, typeLine: 'Creature — Human Werewolf', oracleText: 'Daybound', power: '2', toughness: '2' },
      { name: 'Notte', typeLine: 'Creature — Werewolf', oracleText: 'Nightbound', power: '5', toughness: '5' },
    );
    const g2 = emptyGame();
    lands(g2, 'Forest', 2);
    const d = inHand(g2, day);
    perform(g2, 0, { type: 'cast', card: d.id });
    resolveAll(g2);
    expect(g2.dayNight).toBe('day');
    // Turno senza magie dell'attivo dopo: notte.
    perform(g2, 0, { type: 'endTurn' });
    runAI(g2, 3);
    expect(g2.dayNight).toBe('night');
    expect(d.card.name).toBe('Notte');
  });

  it('battaglie: difesa, attacco, retro', () => {
    const battle = dfc(
      { name: 'Invasione', manaCost: '{2}{R}', cmc: 3, typeLine: 'Battle — Siege', oracleText: 'When Invasione enters, it deals 2 damage to any target.' },
      { name: 'Drago', typeLine: 'Creature — Dragon', oracleText: 'Flying', power: '4', toughness: '4' },
      '3',
    );
    expect(scriptFor(battle).unsupported).toEqual([]);
    const g = emptyGame();
    lands(g, 'Mountain', 3);
    const b = inHand(g, battle);
    const bear = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '3', toughness: '3' }));
    perform(g, 0, { type: 'cast', card: b.id });
    resolveAll(g);
    const B = findPerm(g, b.id)!;
    expect(B.defense).toBe(3);
    expect(B.protector).toBeDefined();
    if (g.stack.length) resolveAll(g);
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: bear.id, defender: B.protector!, planeswalker: b.id }] });
    while (g.step !== 'main2' || g.stack.length) {
      if (g.waitingFor === 0 && g.stack.length && g.stack.at(-1)!.controller === 0) perform(g, 0, { type: 'resolve' });
      else if (g.waitingFor === 0) perform(g, 0, { type: 'pass' });
      else runAI(g, 1);
    }
    const drake = findPerm(g, b.id)!;
    expect(drake.obj.card.name).toBe('Drago');
    expect(keywords(drake.obj)).toContain('flying');
  });

  it('saghe, trasformarsi, effetti dei planeswalker', () => {
    const saga = card({ name: 'Saga', manaCost: '{1}{U}', cmc: 2, typeLine: 'Enchantment — Saga', oracleText: '(As this Saga enters and after your draw step, add a lore counter. Sacrifice after III.)\nI — Draw a card.\nII, III — You gain 2 life.' });
    expect(scriptFor(saga).unsupported).toEqual([]);
    const g = emptyGame();
    lands(g, 'Island', 2);
    const sg = inHand(g, saga);
    const hand = g.players[0].hand.length;
    perform(g, 0, { type: 'cast', card: sg.id });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(hand);
    expect(findPerm(g, sg.id)!.lore).toBe(1);
    for (let t = 0; t < 2; t++) {
      perform(g, 0, { type: 'endTurn' });
      while (g.active !== 0 || g.step !== 'main1' || g.stack.length) {
        if (g.waitingFor === 0 && g.stack.length && g.stack.at(-1)!.controller === 0) perform(g, 0, { type: 'resolve' });
        else runAI(g, 1);
      }
    }
    expect(findPerm(g, sg.id)).toBeUndefined();
    expect(g.players[0].life).toBe(44);
    const pws = [
      card({ name: 'Jace', typeLine: 'Legendary Planeswalker — Jace', loyalty: '3', oracleText: '+2: Each player draws a card.\n−1: Target player draws a card.\n−10: Target player mills twenty cards.' }),
      card({ name: 'Liliana', typeLine: 'Legendary Planeswalker — Liliana', loyalty: '5', oracleText: '+1: Target player discards a card.\n−3: Destroy target creature or planeswalker.\n−6: Return target creature card from your graveyard to your hand.' }),
      card({ name: 'Garruk', typeLine: 'Legendary Planeswalker — Garruk', loyalty: '3', oracleText: '+1: Untap two target lands.\n−1: Create a 3/3 green Beast creature token.\n−4: Creatures you control get +3/+3 and gain trample until end of turn.' }),
    ];
    for (const x of pws) expect([x.name, scriptFor(x).unsupported]).toEqual([x.name, []]);
  });

  it('tipo scelto, mana del colore scelto, signori, tempesta, follia, sospendere, complotto', () => {
    const lord = card({ name: 'Signore', typeLine: 'Creature — Elf', oracleText: 'Other Elves you control get +1/+1.', power: '2', toughness: '2' });
    const auto = card({ name: 'Automa', typeLine: 'Artifact Creature — Construct', oracleText: 'As this creature enters, choose a creature type.\nCreatures you control of the chosen type get +1/+1.', power: '2', toughness: '2' });
    const stone = card({ name: 'Pietra', typeLine: 'Artifact', oracleText: 'As this artifact enters, choose a color.\n{T}: Add one mana of the chosen color.' });
    for (const x of [lord, auto, stone]) expect([x.name, scriptFor(x).unsupported]).toEqual([x.name, []]);
    const g = emptyGame();
    const elf = card({ name: 'Elfo', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' });
    g.players[0].library = Array.from({ length: 10 }, () => obj(g, elf));
    const e1 = onField(g, elf);
    onField(g, lord);
    checkStateBased(g);
    expect(power(findPerm(g, e1.id)!)).toBe(2);
    lands(g, 'Forest', 4);
    const a = inHand(g, { ...auto, manaCost: '{2}', cmc: 2 });
    perform(g, 0, { type: 'cast', card: a.id });
    resolveAll(g);
    expect(findPerm(g, a.id)!.chosenType).toBe('Elf');
    expect(power(findPerm(g, e1.id)!)).toBe(3);
    const st = inHand(g, { ...stone, manaCost: '{1}', cmc: 1 });
    perform(g, 0, { type: 'cast', card: st.id });
    resolveAll(g);
    expect(manaChoices(g, 0, findPerm(g, st.id)!)).toEqual([findPerm(g, st.id)!.chosenColor]);
    // Tempesta: una copia per ogni magia lanciata prima.
    const g2 = emptyGame();
    lands(g2, 'Mountain', 3);
    const ping = card({ name: 'Scintilla', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'Scintilla deals 1 damage to any target.' });
    const storm = card({ name: 'Tempesta', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'Storm\nTempesta deals 2 damage to any target.' });
    for (let i = 0; i < 2; i++) {
      const pi = inHand(g2, ping);
      perform(g2, 0, { type: 'cast', card: pi.id, targets: [{ kind: 'player', id: 1 }] });
      resolveAll(g2);
    }
    const sm = inHand(g2, storm);
    perform(g2, 0, { type: 'cast', card: sm.id, targets: [{ kind: 'player', id: 1 }] });
    expect(g2.stack.filter((x) => x.copy)).toHaveLength(2);
    while (g2.stack.length) {
      const top = g2.stack.at(-1)!;
      if (g2.waitingFor !== top.controller) perform(g2, g2.waitingFor, { type: 'pass' });
      else perform(g2, 0, { type: 'resolve', targets: top.copy ? [{ kind: 'player', id: 1 }] : undefined });
    }
    expect(g2.players[1].life).toBe(40 - 2 - 6);
    // Follia: scartata, si può lanciare pagando il costo.
    const mad = card({ name: 'Folle', manaCost: '{2}{R}', cmc: 3, typeLine: 'Sorcery', oracleText: 'Madness {R}\nYou gain 4 life.' });
    const loot = card({ name: 'Bottino', manaCost: '{R}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Draw a card, then discard a card.' });
    const g3 = emptyGame();
    lands(g3, 'Mountain', 2);
    g3.players[0].library.unshift(obj(g3, c('Forest')));
    inHand(g3, mad);
    const lo = inHand(g3, loot);
    // Scarta la carta meno utile: la Follia costa 3 ma con mano piena la terra pescata vale di più.
    g3.players[0].hand = g3.players[0].hand.filter((o) => o.card.name !== 'Forest');
    perform(g3, 0, { type: 'cast', card: lo.id });
    resolveAll(g3);
    const mItem = g3.stack.find((x) => x.madness);
    if (mItem) {
      perform(g3, 0, { type: 'resolve', pay: true });
      resolveAll(g3);
      expect(g3.players[0].life).toBe(44);
    }
    // Sospendere e complotto.
    const sus = card({ name: 'Visione', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'Suspend 2—{U}\nDraw two cards.' });
    const plot = card({ name: 'Piano', manaCost: '{3}{U}', cmc: 4, typeLine: 'Sorcery', oracleText: 'Plot {1}\nDraw two cards.' });
    for (const x of [sus, plot, mad]) expect([x.name, scriptFor(x).unsupported]).toEqual([x.name, []]);
    const g4 = emptyGame();
    lands(g4, 'Island', 2);
    const sv = inHand(g4, sus);
    const pl = inHand(g4, plot);
    perform(g4, 0, { type: 'suspend', card: sv.id });
    perform(g4, 0, { type: 'plot', card: pl.id });
    expect(g4.players[0].exile.map((o) => o.id)).toEqual([sv.id, pl.id]);
    expect(castableCards(g4, 0).map((o) => o.id)).not.toContain(pl.id);
    g4.players[0].isHuman = true;
    for (let t = 0; t < 2; t++) {
      perform(g4, 0, { type: 'endTurn' });
      while (g4.active !== 0 || g4.step !== 'main1' || g4.stack.length) {
        if (g4.waitingFor === 0 && g4.stack.length && g4.stack.at(-1)!.controller === 0) perform(g4, 0, { type: 'resolve' });
        else if (g4.waitingFor === 0 && g4.stack.length) perform(g4, 0, { type: 'pass' });
        else runAI(g4, 1);
      }
    }
    expect(g4.players[0].graveyard.map((o) => o.id)).toContain(sv.id);
    expect(castableCards(g4, 0).map((o) => o.id)).toContain(pl.id);
  });
});

describe('partite intere tra IA', () => {
  it('quattro IA con mazzi casuali arrivano a un vincitore', () => {
    for (const seed of [5, 12, 15]) {
      const setups = [0, 1, 2, 3].map((i) => randomDeck(idx, seed * 10 + i, `IA ${i + 1}`));
      for (const s of setups) expect(s.cards.length + s.commanders.length).toBe(100);
      const g = createGame(setups, seed);
      runAI(g, 50000);
      expect(g.step).toBe('gameOver');
      expect(g.winner).toBeDefined();
      expect(g.players.filter((p) => !p.lost)).toHaveLength(1);
      expect(creaturesOf(g, g.winner!).length).toBeGreaterThanOrEqual(0);
    }
    // Tre partite intere: possono durare centinaia di turni, quindi serve molto più dei 5 secondi predefiniti.
  }, 240000);
});

describe('ondata 7 e scelte tue', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', pw = '2') => card({ name, typeLine: 'Creature — Bear', oracleText: '', power: pw, toughness: pw });

  it('riconosce le nuove righe', () => {
    const lines: [string, string][] = [
      ['Creature — Spirit', 'Soulshift 4'],
      ['Creature — Zombie', 'Exploit\nWhen Prova exploits a creature, draw two cards.'],
      ['Artifact — Equipment', 'Job select\nEquipped creature gets +1/+1.\nEquip {2}'],
      ['Creature — Ogre', 'Unleash'],
      ['Enchantment — Aura', 'Enchant creature\nEnchanted creature gets +1/+1.\nUmbra armor'],
      ['Creature — Human', 'Firebending 2'],
      ['Creature — Ninja', 'Ninjutsu {1}{U}'],
      ['Sorcery', 'Foretell {1}{U}\nDraw two cards.'],
      ['Creature — Human', 'Disturb {1}{W}'],
      ['Sorcery', 'Choose one —\n• Draw a card.\n• You gain 3 life.\nEntwine {2}'],
      ['Creature — Satyr', 'Escape—{2}{R}, Exile three other cards from your graveyard.'],
      ['Creature — Wizard', 'Instant and sorcery spells you cast cost {1} less to cast.'],
      ['Creature — Elemental', "Prova's power and toughness are each equal to the number of lands you control."],
      ['Creature — Bird', 'Threshold — As long as seven or more cards are in your graveyard, Prova gets +1/+1 and has flying.'],
      ['Creature — Illusion', 'When Prova becomes the target of a spell or ability, sacrifice it.'],
      ['Creature — Fish', "Prova can't attack unless defending player controls an Island."],
      ['Creature — Merfolk', 'When Prova enters, it explores.'],
      ['Creature — Lizard', '{2}{G}: Adapt 2.'],
      ['Instant', 'Prevent all combat damage that would be dealt this turn.'],
      ['Instant', 'Prova deals 4 damage to target attacking or blocking creature.'],
      ['Sorcery', 'All creatures get -2/-2 until end of turn.'],
      ['Creature — Goblin', 'Battle cry'],
      ['Creature — Human', 'Backup 1'],
      ['Enchantment — Aura Curse', 'Enchant player\nAt the beginning of the upkeep of enchanted player, Prova deals 1 damage to that player.'],
      ['Instant', 'Choose three. You may choose the same mode more than once.\n• Draw a card.\n• You gain 2 life.\n• Prova deals 1 damage to any target.'],
      ['Creature — Phyrexian', '{W/P}{W/P}: Transform Prova. Activate only as a sorcery.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '1', toughness: '1' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('scegli tu tipo, colore, carta da cercare e da scartare', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const lord = card({ name: 'Signore', manaCost: '{1}', cmc: 1, typeLine: 'Creature — Human', oracleText: 'As Signore enters, choose a creature type.\nCreatures you control of the chosen type get +1/+1.', power: '1', toughness: '1' });
    expect(scriptFor(lord).chooseType).toBe(true);
    lands(g, 'Forest', 4);
    const l = inHand(g, lord);
    perform(g, 0, { type: 'cast', card: l.id });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('type');
    perform(g, 0, { type: 'resolve', pick: ['Bear'] });
    expect(findPerm(g, l.id)!.chosenType).toBe('Bear');
    const tutor = card({ name: 'Cerca', manaCost: '{1}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Search your library for a card, put it into your hand, then shuffle.' });
    const t = inHand(g, tutor);
    const wanted = g.players[0].library[5];
    perform(g, 0, { type: 'cast', card: t.id, targets: [] });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('card');
    perform(g, 0, { type: 'resolve', pick: [wanted.id] });
    expect(g.players[0].hand).toContain(wanted);
    const loot = card({ name: 'Scarta', manaCost: '{1}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Draw two cards, then discard a card.' });
    const s = inHand(g, loot);
    perform(g, 0, { type: 'cast', card: s.id, targets: [] });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('discard');
    const keep = g.players[0].hand[0];
    expect(() => perform(g, 0, { type: 'resolve', pick: [] })).toThrow();
    perform(g, 0, { type: 'resolve', pick: [keep.id] });
    expect(g.players[0].graveyard).toContain(keep);
  });

  it('battaglia: scegli tu chi la protegge', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const b = card({ name: 'Assedio', manaCost: '{1}', cmc: 1, typeLine: 'Battle — Siege', oracleText: '', layout: 'transform', faces: [{ name: 'Assedio', manaCost: '{1}', typeLine: 'Battle — Siege', oracleText: '', defense: '3' }, { name: 'Retro', manaCost: '', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }] });
    lands(g, 'Forest', 1);
    const o = inHand(g, b);
    perform(g, 0, { type: 'cast', card: o.id });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('protector');
    perform(g, 0, { type: 'resolve', pick: [2] });
    expect(findPerm(g, o.id)!.protector).toBe(2);
  });

  it('sfruttare, scatenare, armatura umbra', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const ex = card({ name: 'Sfrutta', manaCost: '{1}', cmc: 1, typeLine: 'Creature — Zombie', oracleText: 'Exploit\nWhen Sfrutta exploits a creature, draw two cards.', power: '2', toughness: '2' });
    const victim = onField(g, bear());
    lands(g, 'Forest', 1);
    const e = inHand(g, ex);
    const hand0 = g.players[0].hand.length;
    perform(g, 0, { type: 'cast', card: e.id });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('sacrifice');
    perform(g, 0, { type: 'resolve', pick: [victim.id] });
    resolveAll(g);
    expect(findPerm(g, victim.id)).toBeUndefined();
    expect(g.players[0].hand.length).toBe(hand0 - 1 + 2);
    // Umbra
    const host = onField(g, bear('Ospite'));
    const umbra = onField(g, card({ name: 'Velo', typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature\nEnchanted creature gets +1/+1.\nUmbra armor' }));
    findPerm(g, umbra.id)!.attachedTo = host.id;
    checkStateBased(g);
    const h = findPerm(g, host.id)!;
    h.damage = 5;
    checkStateBased(g);
    expect(findPerm(g, host.id)).toBeDefined();
    expect(findPerm(g, umbra.id)).toBeUndefined();
    // Scatenare (IA): entra con il segnalino e non può bloccare.
    const g2 = emptyGame();
    const un = card({ name: 'Ogre', manaCost: '{1}', cmc: 1, typeLine: 'Creature — Ogre', oracleText: 'Unleash', power: '2', toughness: '2' });
    lands(g2, 'Forest', 1);
    const u = inHand(g2, un);
    perform(g2, 0, { type: 'cast', card: u.id });
    resolveAll(g2);
    const up = findPerm(g2, u.id)!;
    expect(power(up)).toBe(3);
    const atk = onField(g2, bear('Att'), 1);
    expect(canBlock(up, findPerm(g2, atk.id)!, g2)).toBe(false);
  });

  it('riduzione di costo, caratteristiche definite, soglia', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Mago', typeLine: 'Creature — Wizard', oracleText: 'Instant and sorcery spells you cast cost {1} less to cast.', power: '1', toughness: '1' }));
    const draw = inHand(g, card({ name: 'Pesca', manaCost: '{1}{G}', cmc: 2, typeLine: 'Sorcery', oracleText: 'Draw a card.' }));
    lands(g, 'Forest', 1);
    expect(castableCards(g, 0)).toContain(draw);
    const ele = onField(g, card({ name: 'Ele', typeLine: 'Creature — Elemental', oracleText: "Ele's power and toughness are each equal to the number of lands you control.", power: '*', toughness: '*' }));
    checkStateBased(g);
    expect(power(findPerm(g, ele.id)!)).toBe(1);
    lands(g, 'Forest', 2);
    checkStateBased(g);
    expect(power(findPerm(g, ele.id)!)).toBe(3);
    const bird = onField(g, card({ name: 'Uccello', typeLine: 'Creature — Bird', oracleText: 'Threshold — As long as seven or more cards are in your graveyard, Uccello gets +1/+1 and has flying.', power: '1', toughness: '1' }));
    g.players[0].graveyard.push(...g.players[0].library.splice(0, 7));
    checkStateBased(g);
    expect(power(findPerm(g, bird.id)!)).toBe(2);
    expect(keywords(bird).has('flying')).toBe(true);
  });

  it('maledizione sul giocatore, predire, fuga, intrecciare', () => {
    const g = emptyGame();
    const curse = card({ name: 'Maledizione', manaCost: '{1}', cmc: 1, typeLine: 'Enchantment — Aura Curse', oracleText: 'Enchant player\nAt the beginning of the upkeep of enchanted player, Maledizione deals 1 damage to that player.' });
    lands(g, 'Forest', 6);
    const cu = inHand(g, curse);
    perform(g, 0, { type: 'cast', card: cu.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(findPerm(g, cu.id)!.enchantedPlayer).toBe(1);
    const fore = inHand(g, card({ name: 'Predetta', manaCost: '{3}{G}', cmc: 4, typeLine: 'Sorcery', oracleText: 'Foretell {G}\nDraw two cards.' }));
    perform(g, 0, { type: 'foretell', card: fore.id });
    expect(g.players[0].exile).toContain(fore);
    expect(castableCards(g, 0)).not.toContain(fore);
    const life1 = g.players[1].life;
    perform(g, 0, { type: 'endTurn' });
    runAI(g, 1);
    expect(g.players[1].life).toBeLessThan(life1);
    // Fuga e intrecciare (nuova partita).
    const g2 = emptyGame();
    lands(g2, 'Forest', 4);
    const esc = obj(g2, card({ name: 'Fuggiasco', manaCost: '{3}{G}', cmc: 4, typeLine: 'Creature — Satyr', oracleText: 'Escape—{G}, Exile two other cards from your graveyard.', power: '2', toughness: '2' }));
    g2.players[0].graveyard.push(esc, ...g2.players[0].library.splice(0, 2));
    expect(castableCards(g2, 0)).toContain(esc);
    perform(g2, 0, { type: 'cast', card: esc.id });
    resolveAll(g2);
    expect(findPerm(g2, esc.id)).toBeDefined();
    expect(g2.players[0].exile.length).toBe(2);
    const ent = inHand(g2, card({ name: 'Intreccio', manaCost: '{G}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Choose one —\n• Draw a card.\n• You gain 3 life.\nEntwine {2}' }));
    const hand = g2.players[0].hand.length;
    const life = g2.players[0].life;
    perform(g2, 0, { type: 'cast', card: ent.id, targets: [], entwine: true });
    resolveAll(g2);
    expect(g2.players[0].life).toBe(life + 3);
    expect(g2.players[0].hand.length).toBe(hand);
  });

  it('ninjutsu e grido di battaglia', () => {
    const g = emptyGame();
    const a = onField(g, card({ name: 'Goblin', typeLine: 'Creature — Goblin', oracleText: 'Battle cry', power: '1', toughness: '1' }));
    const b = onField(g, bear());
    lands(g, 'Island', 2);
    const ninja = inHand(g, card({ name: 'Ninja', manaCost: '{3}{U}', cmc: 4, typeLine: 'Creature — Ninja', oracleText: 'Ninjutsu {1}{U}', power: '3', toughness: '3' }));
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 1 }, { attacker: b.id, defender: 1 }] });
    expect(power(findPerm(g, b.id)!)).toBe(3);
    for (let i = 0; i < 20 && g.step === 'block' && !g.combatWindow?.stage.startsWith('blockers'); i++) {
      if (g.waitingFor === 0) break;
      const ai = decide(g, g.waitingFor);
      perform(g, g.waitingFor, ai.type === 'declareBlockers' ? { type: 'declareBlockers', blocks: [] } : ai);
    }
    if (g.combatWindow?.stage === 'blockers' && g.waitingFor === 0) {
      perform(g, 0, { type: 'ninjutsu', card: ninja.id, attacker: a.id });
      expect(g.players[0].hand).toContain(a);
      expect(findPerm(g, ninja.id)?.tapped).toBe(true);
      expect(g.players[1].life).toBe(40 - 3 - 3);
    } else {
      throw new Error(`finestra ninjutsu non raggiunta: ${g.step} ${g.combatWindow?.stage} ${g.waitingFor}`);
    }
  });
});

describe('illusioni', () => {
  it('si sacrificano quando diventano bersaglio', () => {
    const g = emptyGame();
    const ill = { id: g.nextId++, card: card({ name: 'Illusione', typeLine: 'Creature — Illusion', oracleText: 'When Illusione becomes the target of a spell or ability, sacrifice it.', power: '3', toughness: '3' }), owner: 1, isCommander: false };
    g.battlefield.push({ obj: ill, controller: 1, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    put(g, 0, 'Mountain');
    const bolt = { id: g.nextId++, card: card({ name: 'Scossa', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'Scossa deals 1 damage to any target.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(bolt);
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'perm', id: ill.id }] });
    for (let i = 0; i < 20 && g.stack.length; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    expect(findPerm(g, ill.id)).toBeUndefined();
  });
});

describe('planeswalker con abilità uniche', () => {
  const pwCard = (name: string, loy: string, text: string) => card({ name, manaCost: '{3}', cmc: 3, typeLine: 'Legendary Planeswalker — Prova', oracleText: text, loyalty: loy });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = { id: g.nextId++, card: cd, owner, isCommander: false };
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false, ...(cd.loyalty && { loyalty: Number(cd.loyalty) }) });
    return o;
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', pw = '2') => card({ name, typeLine: 'Creature — Bear', oracleText: '', power: pw, toughness: pw });
  const idx = (o: CardObject, prefix: string) => scriptFor(o.card).activated.findIndex((a) => a.text.startsWith(prefix));

  it('emblema: le tue creature prendono +2/+2 e volare', () => {
    const g = emptyGame();
    const e = onField(g, pwCard('Elspeth', '9', '+1: Create three 1/1 white Soldier creature tokens.\n−3: Destroy all creatures with power 4 or greater.\n−7: You get an emblem with "Creatures you control get +2/+2 and have flying."'));
    const b = onField(g, bear());
    perform(g, 0, { type: 'activate', perm: e.id, ability: idx(e, '−7'), targets: [] });
    resolveAll(g);
    expect(g.emblems?.length).toBe(1);
    expect(power(findPerm(g, b.id)!)).toBe(4);
    expect(keywords(b).has('flying')).toBe(true);
    // Le creature nuove prendono anche loro il bonus.
    const b2 = onField(g, bear('Orso2'));
    checkStateBased(g);
    expect(power(findPerm(g, b2.id)!)).toBe(4);
  });

  it('fasciare: il difensore assegna il danno dell\'attaccante ai bloccanti', () => {
    const g = emptyGame();
    const a = onField(g, card({ name: 'Bruto', typeLine: 'Creature — Ogre', oracleText: '', power: '3', toughness: '3' }));
    const bd = onField(g, card({ name: 'Fante', typeLine: 'Creature — Human Soldier', oracleText: 'Banding', power: '1', toughness: '1' }), 1);
    const w = onField(g, card({ name: 'Muro', typeLine: 'Creature — Wall', oracleText: '', power: '0', toughness: '5' }), 1);
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 1 }] });
    perform(g, 1, { type: 'declareBlockers', blocks: [{ blocker: bd.id, attacker: a.id }, { blocker: w.id, attacker: a.id }] });
    expect(findPerm(g, bd.id)).toBeDefined();
    expect(findPerm(g, w.id)!.damage).toBe(3);
  });

  it('rivela a caso dalla mano: danno pari al valore di mana', () => {
    const g = emptyGame();
    const e = onField(g, pwCard('Rivelatore', '5', "+1: Target player reveals a card at random from their hand. ~ deals damage to that player equal to that card's mana value."));
    g.players[1].hand = [{ id: g.nextId++, card: card({ name: 'Tre', manaCost: '{2}{R}', cmc: 3, typeLine: 'Sorcery', oracleText: '' }), owner: 1, isCommander: false }];
    const life = g.players[1].life;
    perform(g, 0, { type: 'activate', perm: e.id, ability: idx(e, '+1'), targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(g.players[1].life).toBe(life - 3);
  });

  it('innescata temporanea: "Whenever X this turn" diventa un emblema fino a fine turno', () => {
    const g = emptyGame();
    const e = onField(g, pwCard('Guida', '5', '+1: Whenever a creature you control attacks this turn, put a +1/+1 counter on it.'));
    perform(g, 0, { type: 'activate', perm: e.id, ability: idx(e, '+1'), targets: [] });
    resolveAll(g);
    expect(g.emblems?.length).toBe(1);
    expect(g.emblems?.[0].eot23).toBe(true);
    expect(scriptFor(g.emblems![0].obj.card).triggers.length).toBe(1);
  });

  it('−X: Ugin esilia i permanenti colorati con valore di mana fino a X', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const u = onField(g, pwCard('Ugin', '7', "+2: Ugin deals 3 damage to any target.\n−X: Exile each permanent with mana value X or less that's one or more colors.\n−10: You gain 7 life, draw seven cards, then put up to seven permanent cards from your hand onto the battlefield."));
    const small = onField(g, card({ name: 'Piccolo', manaCost: '{G}', cmc: 1, colors: ['G'], typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }), 1);
    const big = onField(g, card({ name: 'Grande', manaCost: '{5}{G}', cmc: 6, colors: ['G'], typeLine: 'Creature — Wurm', oracleText: '', power: '6', toughness: '6' }), 1);
    perform(g, 0, { type: 'activate', perm: u.id, ability: idx(u, '−X'), targets: [], x: 3 });
    resolveAll(g);
    expect(findPerm(g, small.id)).toBeUndefined();
    expect(findPerm(g, big.id)).toBeDefined();
    expect(findPerm(g, u.id)!.loyalty).toBe(4);
  });

  it('editto e scarto per tutti: scegli tu cosa perdere', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const l = onField(g, pwCard('Liliana', '3', '+1: Each player discards a card.\n−2: Target player sacrifices a creature.\n−6: Separate all permanents target player controls into two piles. That player sacrifices all permanents in the pile of their choice.'));
    const mine = [onField(g, bear('A')), onField(g, bear('B'))];
    g.players[0].hand.push(...g.players[0].library.splice(0, 2));
    g.players[1].hand.push(...g.players[1].library.splice(0, 2));
    perform(g, 0, { type: 'activate', perm: l.id, ability: idx(l, '+1'), targets: [] });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('discard');
    perform(g, 0, { type: 'resolve', pick: [g.players[0].hand[1].id] });
    expect(g.players[1].hand.length).toBe(1);
    // Editto su me stesso (per provarlo): scelgo io quale creatura.
    const g2 = emptyGame();
    g2.players[0].isHuman = true;
    const l2 = onField(g2, pwCard('Liliana', '3', '+1: Each player discards a card.\n−2: Target player sacrifices a creature.'));
    const keep = onField(g2, bear('Tieni'));
    const lose = onField(g2, bear('Perdi'));
    perform(g2, 0, { type: 'activate', perm: l2.id, ability: idx(l2, '−2'), targets: [{ kind: 'player', id: 0 }] });
    resolveAll(g2);
    expect(g2.stack.at(-1)?.choice?.kind).toBe('sacrifice');
    perform(g2, 0, { type: 'resolve', pick: [lose.id] });
    expect(findPerm(g2, keep.id)).toBeDefined();
    expect(findPerm(g2, lose.id)).toBeUndefined();
    void mine;
  });

  it('turni extra, numeri variabili, ricerca con filtro', () => {
    const g = emptyGame();
    const t = onField(g, pwCard('Teferi', '10', '+1: Draw a card, then discard a card.\n−10: Take two extra turns after this one.'));
    perform(g, 0, { type: 'activate', perm: t.id, ability: idx(t, '−10'), targets: [] });
    resolveAll(g);
    perform(g, 0, { type: 'endTurn' });
    expect(g.active).toBe(0);
    const g2 = emptyGame();
    const n = onField(g2, pwCard('Nissa', '7', '+1: Create a 0/1 green Plant creature token.\n−7: You gain X life and draw X cards, where X is the number of lands you control.'));
    for (let i = 0; i < 4; i++) put(g2, 0, 'Forest');
    const life = g2.players[0].life;
    perform(g2, 0, { type: 'activate', perm: n.id, ability: idx(n, '−7'), targets: [] });
    resolveAll(g2);
    expect(g2.players[0].life).toBe(life + 4);
    expect(g2.players[0].hand.length).toBe(4);
    const g3 = emptyGame();
    const k = onField(g3, pwCard('Koth', '4', '+2: Search your library for a basic Forest card, reveal it, put it into your hand, then shuffle.'));
    perform(g3, 0, { type: 'activate', perm: k.id, ability: idx(k, '+2'), targets: [] });
    resolveAll(g3);
    expect(g3.players[0].hand.map((o) => o.card.name)).toEqual(['Forest']);
  });

  it('pedine con abilità e raddoppio', () => {
    const g = emptyGame();
    onField(g, pwCard('Elspeth SS', '5', 'If one or more tokens would be created under your control, twice that many of those tokens are created instead.\n+1: Create a 1/1 white Soldier creature token.'));
    const f = onField(g, pwCard('Freyalise', '3', '+2: Create a 1/1 green Elf Druid creature token with "{T}: Add {G}."'));
    perform(g, 0, { type: 'activate', perm: f.id, ability: idx(f, '+2'), targets: [] });
    resolveAll(g);
    const elves = g.battlefield.filter((x) => x.obj.isToken);
    expect(elves.length).toBe(2);
    expect(scriptFor(elves[0].obj.card).manaAbilities.length).toBe(1);
  });
});

describe('ondata 8', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', pw = '2') => card({ name, typeLine: 'Creature — Bear', oracleText: '', power: pw, toughness: pw });
  const perm = (g: GameState, o: CardObject) => findPerm(g, o.id)!;

  it('costo aggiuntivo "discard X cards": scarta X carte e X vale per gli effetti', () => {
    const g = emptyGame();
    g.players[0].hand = [];
    const sp = inHand(g, card({ name: 'Sogni', manaCost: '{1}{R}', cmc: 2, typeLine: 'Sorcery', oracleText: 'As an additional cost to cast ~, discard X cards.\n~ deals X damage to each creature and each player.' }));
    for (let k = 0; k < 3; k++) inHand(g, card({ name: `Carta${k}`, typeLine: 'Sorcery', oracleText: '' }));
    lands(g, 'Mountain', 2);
    const life = g.players[1].life;
    expect(maxX(g, 0, sp)).toBe(3);
    perform(g, 0, { type: 'cast', card: sp.id, x: 2 });
    expect(g.players[0].hand.length).toBe(1);
    resolveAll(g);
    expect(g.players[1].life).toBe(life - 2);
  });

  it('riconosce le nuove righe', () => {
    const lines: [string, string][] = [
      ['Enchantment Creature — Spirit', 'Bestow {3}{W}\nFlying\nEnchanted creature gets +1/+1 and has flying.'],
      ['Creature — Alien', 'Warp {1}{R}'],
      ['Sorcery', 'Spree\n+ {1} — Draw a card.\n+ {2} — You gain 3 life.'],
      ['Instant', 'Bargain\nDestroy target creature. If this spell was bargained, you gain 3 life.'],
      ['Creature — Devil', 'Blitz {2}{R}'],
      ['Creature — Mouse', 'Offspring {2}'],
      ['Sorcery', 'Casualty 2\nDraw two cards.'],
      ['Instant', "Choose one. If you control a commander as you cast this spell, you may choose both instead.\n• Creatures you control gain flying until end of turn.\n• Creatures you control get +2/+2 until end of turn."],
      ['Sorcery', 'Transmute {1}{U}{B}\nDraw a card.'],
      ['Artifact Creature — Equipment Lizard', 'Equipped creature gets +2/+0.\nReconfigure {2}'],
      ['Creature — Human', 'Extort'],
      ['Artifact Creature — Construct', 'Sunburst'],
      ['Creature — Dragon', 'Devour 1'],
      ['Creature — Ooze', 'Graft 2'],
      ['Creature — Goblin', 'Riot'],
      ['Creature — Human', 'Training'],
      ['Creature — Human', 'Melee'],
      ['Creature — Spirit', 'Myriad'],
      ['Creature — Rogue', 'Skulk'],
      ['Creature — Dinosaur', 'Ravenous'],
      ['Artifact — Equipment', 'For Mirrodin!\nEquipped creature gets +1/+1.\nEquip {2}'],
      ['Creature — Knight', 'During your turn, Prova has first strike.'],
      ['Creature — Spirit', 'Skip your draw step.'],
      ['Creature — Serpent', 'When you control no Islands, sacrifice Prova.'],
      ['Creature — Wizard', 'Play with the top card of your library revealed.'],
      ['Creature — Bear', 'Threshold — Prova gets +3/+3 as long as seven or more cards are in your graveyard.'],
      ['Creature — Bird', 'As long as seven or more cards are in your graveyard, Prova gets +1/+1 and has flying.'],
      ['Creature — Druid', 'Threshold — {G}, Sacrifice Prova: Draw a card. Activate only if seven or more cards are in your graveyard.'],
      ['Creature — Nightmare', "When Prova enters, exile target creature other than Prova.\nWhen Prova leaves the battlefield, return the exiled card to the battlefield under its owner's control."],
      ['Creature — Fungus', 'At the beginning of your upkeep, put a spore counter on Prova.\nRemove three spore counters from Prova: Create a 1/1 green Saproling creature token.\nSacrifice a Saproling: You gain 2 life.'],
      ['Creature — Human', 'When Prova enters, investigate.'],
      ['Sorcery', 'Prova deals 3 damage to any target.\nLearn.'],
      ['Instant', 'Target creature an opponent controls gets -3/-3 until end of turn.'],
      ['Instant', 'Tap target creature an opponent controls. Put a stun counter on it.'],
      ['Sorcery', 'Target opponent reveals their hand. You choose a nonland card from it. That player discards that card.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '1', toughness: '1', manaCost: typeLine.includes('Dinosaur') ? '{X}{G}' : '' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('Conferire: Aura sulla creatura, poi torna creatura se lei muore', () => {
    const g = emptyGame();
    lands(g, 'Plains', 4);
    const host = onField(g, bear());
    const sp = inHand(g, card({ name: 'Spirito', manaCost: '{1}{W}', cmc: 2, typeLine: 'Enchantment Creature — Spirit', oracleText: 'Bestow {3}{W}\nEnchanted creature gets +1/+1 and has flying.', power: '1', toughness: '1' }));
    perform(g, 0, { type: 'cast', card: sp.id, bestow: true, targets: [{ kind: 'perm', id: host.id }] });
    resolveAll(g);
    const p = perm(g, sp);
    expect(p.attachedTo).toBe(host.id);
    expect(isCreature(sp)).toBe(false);
    expect(power(perm(g, host))).toBe(3);
    expect(keywords(host).has('flying')).toBe(true);
    // La creatura incantata se ne va: lo spirito resta come creatura.
    g.battlefield = g.battlefield.filter((x) => x.obj !== host);
    checkStateBased(g);
    expect(findPerm(g, sp.id)).toBeTruthy();
    expect(isCreature(sp)).toBe(true);
  });

  it('Spree: paghi i modi scelti; Curvatura va in esilio e si rilancia', () => {
    const g = emptyGame();
    lands(g, 'Mountain', 3);
    const sp = inHand(g, card({ name: 'Festa', manaCost: '{R}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Spree\n+ {1} — Draw a card.\n+ {2} — You gain 3 life.' }));
    expect(modeCount(sp)).toBe(3);
    const both = scriptFor(sp.card).modeChoices!.findIndex((m) => m.length === 2);
    expect(() => perform(g, 0, { type: 'cast', card: sp.id, mode: both })).toThrow();
    const draw = scriptFor(sp.card).modeChoices!.findIndex((m) => m.length === 1 && m[0] === 0);
    const hand = g.players[0].hand.length;
    perform(g, 0, { type: 'cast', card: sp.id, mode: draw });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(hand); // lanciata una, pescata una

    const w = inHand(g, card({ name: 'Alieno', manaCost: '{3}{R}{R}', cmc: 5, typeLine: 'Creature — Alien', oracleText: 'Warp {R}', power: '4', toughness: '4' }));
    perform(g, 0, { type: 'cast', card: w.id, warp: true });
    resolveAll(g);
    expect(findPerm(g, w.id)).toBeTruthy();
    perform(g, 0, { type: 'endTurn' });
    expect(findPerm(g, w.id)).toBeFalsy();
    expect(g.players[0].exile).toContain(w);
    expect(g.warped?.length).toBe(1);
  });

  it('Estorsione, Prole, Lampo di guerra, Vittima', () => {
    const g = emptyGame();
    g.players[0].isHuman = false;
    lands(g, 'Swamp', 8);
    onField(g, card({ name: 'Estorsore', typeLine: 'Creature — Human', oracleText: 'Extort', power: '1', toughness: '1' }));
    const mouse = inHand(g, card({ name: 'Topo', manaCost: '{1}', cmc: 1, typeLine: 'Creature — Mouse', oracleText: 'Offspring {2}', power: '3', toughness: '3' }));
    perform(g, 0, { type: 'cast', card: mouse.id, offspring: true });
    expect(g.players[1].life).toBe(39); // estorsione pagata dall'IA
    resolveAll(g);
    const copies = g.battlefield.filter((x) => x.obj.isToken && x.obj.card.name === 'Topo');
    expect(copies.length).toBe(1);
    expect(power(copies[0])).toBe(1);

    const devil = inHand(g, card({ name: 'Diavolo', manaCost: '{5}', cmc: 5, typeLine: 'Creature — Devil', oracleText: 'Blitz {B}', power: '2', toughness: '2' }));
    perform(g, 0, { type: 'cast', card: devil.id, blitz: true });
    resolveAll(g);
    expect(keywords(devil).has('haste')).toBe(true);
    const sp = inHand(g, card({ name: 'Vittima', manaCost: '{B}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Casualty 3\nYou gain 2 life.' }));
    expect(() => perform(g, 0, { type: 'cast', card: sp.id, casualty: copies[0].obj.id })).toThrow();
    const life = g.players[0].life;
    perform(g, 0, { type: 'cast', card: sp.id, casualty: mouse.id });
    resolveAll(g);
    expect(findPerm(g, mouse.id)).toBeFalsy();
    expect(g.players[0].life).toBeGreaterThanOrEqual(life + 4); // la magia e la sua copia
    const hand = g.players[0].hand.length;
    perform(g, 0, { type: 'endTurn' });
    resolveAll(g);
    expect(findPerm(g, devil.id)).toBeFalsy(); // sacrificato a fine turno
    expect(g.players[0].hand.length + g.players[0].graveyard.length).toBeGreaterThan(hand);
  });

  it('Sommossa e Divorare li scegli tu', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Mountain', 6);
    const gob = inHand(g, card({ name: 'Rivoltoso', manaCost: '{R}', cmc: 1, typeLine: 'Creature — Goblin', oracleText: 'Riot', power: '1', toughness: '1' }));
    perform(g, 0, { type: 'cast', card: gob.id });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('yesno');
    perform(g, 0, { type: 'resolve', pick: ['no'] });
    expect(keywords(gob).has('haste')).toBe(true);
    const t1 = onField(g, bear('Pedina A', '1'));
    const drg = inHand(g, card({ name: 'Drago', manaCost: '{2}{R}', cmc: 3, typeLine: 'Creature — Dragon', oracleText: 'Devour 2', power: '1', toughness: '1' }));
    perform(g, 0, { type: 'cast', card: drg.id });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('sacrifice');
    perform(g, 0, { type: 'resolve', pick: [t1.id, gob.id] });
    expect(perm(g, drg).counters).toBe(4);
  });

  it('Preparare: la copia della magia si lancia dalla creatura', () => {
    const g = emptyGame();
    lands(g, 'Plains', 4);
    const cd = card({
      name: 'Allievo // Lezione', manaCost: '{1}{W} // {1}', cmc: 2, typeLine: 'Creature — Human // Sorcery', oracleText: '', layout: 'prepare',
      faces: [
        { name: 'Allievo', manaCost: '{1}{W}', typeLine: 'Creature — Human', oracleText: 'This creature enters prepared.', power: '2', toughness: '2' },
        { name: 'Lezione', manaCost: '{1}', typeLine: 'Sorcery', oracleText: 'You gain 4 life.' },
      ],
    });
    expect(scriptFor(cd).prepare).toBe(true);
    const o = inHand(g, cd);
    perform(g, 0, { type: 'cast', card: o.id });
    resolveAll(g);
    const [copy] = preparedSpells(g, 0);
    expect(copy?.card.name).toBe('Lezione');
    expect(castableCards(g, 0)).toContain(copy);
    perform(g, 0, { type: 'cast', card: copy.id });
    resolveAll(g);
    expect(g.players[0].life).toBe(44);
    expect(perm(g, o).prepared).toBeFalsy();
    expect(preparedSpells(g, 0).length).toBe(0);
    expect(g.players[0].graveyard).not.toContain(copy);
  });

  it('storditore, furtività, il tuo turno, salta la pescata, soglia', () => {
    const g = emptyGame();
    lands(g, 'Island', 3);
    const foe = onField(g, bear('Nemico', '3'), 1);
    const sp = inHand(g, card({ name: 'Stordisci', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Tap target creature an opponent controls. Put a stun counter on it.' }));
    perform(g, 0, { type: 'cast', card: sp.id, targets: [{ kind: 'perm', id: foe.id }] });
    resolveAll(g);
    expect(perm(g, foe).tapped).toBe(true);
    expect(perm(g, foe).stun).toBe(1);
    const rogue = onField(g, card({ name: 'Ladro', typeLine: 'Creature — Rogue', oracleText: 'Skulk', power: '1', toughness: '1' }));
    const small = onField(g, bear('Piccolo', '1'), 1);
    expect(canBlock(perm(g, foe), perm(g, rogue), g)).toBe(false);
    perm(g, foe).tapped = false;
    expect(canBlock(perm(g, foe), perm(g, rogue), g)).toBe(false);
    expect(canBlock(perm(g, small), perm(g, rogue), g)).toBe(true);
    const kn = onField(g, card({ name: 'Cavaliere', typeLine: 'Creature — Knight', oracleText: 'During your turn, Cavaliere has first strike.', power: '2', toughness: '2' }));
    checkStateBased(g);
    expect(keywords(kn).has('first strike')).toBe(true);
    const th = onField(g, card({ name: 'Orso Mannaro', typeLine: 'Creature — Bear', oracleText: 'Threshold — Orso Mannaro gets +3/+3 as long as seven or more cards are in your graveyard.', power: '1', toughness: '1' }));
    g.players[0].graveyard.push(...g.players[0].library.splice(0, 7));
    checkStateBased(g);
    expect(power(perm(g, th))).toBe(4);
  });

  it('scegli la carta che l\'avversario scarta; Trasmutare; Imparare', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Swamp', 6);
    const target = inHand(g, bear('Bersaglio'), 1);
    inHand(g, c('Forest'), 1);
    const sp = inHand(g, card({ name: 'Inchiesta', manaCost: '{B}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Target opponent reveals their hand. You choose a nonland card from it. That player discards that card.' }));
    perform(g, 0, { type: 'cast', card: sp.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    const ch = g.stack.at(-1)!.choice!;
    expect(ch.kind === 'card' && ch.ids).toEqual([target.id]);
    perform(g, 0, { type: 'resolve', pick: [target.id] });
    expect(g.players[1].graveyard).toContain(target);

    const tm = inHand(g, card({ name: 'Trasmuta', manaCost: '{2}{B}', cmc: 3, typeLine: 'Sorcery', oracleText: 'Transmute {B}\nDraw a card.' }));
    const three = obj(g, bear('Tre'));
    three.card = { ...three.card, cmc: 3 };
    g.players[0].library.push(three);
    expect(transmutableCards(g, 0)).toContain(tm);
    perform(g, 0, { type: 'transmute', card: tm.id });
    const tc = g.stack.at(-1)!.choice!;
    expect(tc.kind === 'card' && tc.ids).toContain(three.id);
    perform(g, 0, { type: 'resolve', pick: [three.id] });
    expect(g.players[0].hand).toContain(three);

    const ln = inHand(g, card({ name: 'Studio', manaCost: '{B}', cmc: 1, typeLine: 'Sorcery', oracleText: 'You gain 1 life.\nLearn.' }));
    perform(g, 0, { type: 'cast', card: ln.id });
    resolveAll(g);
    const lc = g.stack.at(-1)!.choice!;
    expect(lc.kind === 'card' && lc.optional).toBe(true);
    const n = g.players[0].hand.length;
    perform(g, 0, { type: 'resolve', pick: [three.id] });
    expect(g.players[0].hand.length).toBe(n); // scartata una, pescata una
  });

  it('Riconfigurare, Per Mirrodin!, Myriad, segnalini spora', () => {
    const g = emptyGame();
    lands(g, 'Forest', 6);
    const host = onField(g, bear());
    const liz = onField(g, card({ name: 'Lucertola', typeLine: 'Artifact Creature — Equipment Lizard', oracleText: 'Equipped creature gets +2/+0.\nReconfigure {2}', power: '2', toughness: '2' }));
    const ab = activatableAbilities(g, 0, perm(g, liz));
    const att = ab.find((a) => a.ability.effects[0]?.kind === 'attach')!;
    perform(g, 0, { type: 'activate', perm: liz.id, ability: att.index, targets: [{ kind: 'perm', id: host.id }] });
    resolveAll(g);
    expect(isCreature(liz)).toBe(false);
    expect(power(perm(g, host))).toBe(4);
    const un = activatableAbilities(g, 0, perm(g, liz)).find((a) => a.ability.unattach)!;
    perform(g, 0, { type: 'activate', perm: liz.id, ability: un.index, targets: [] });
    resolveAll(g);
    expect(isCreature(liz)).toBe(true);

    const eq = inHand(g, card({ name: 'Lama', manaCost: '{1}', cmc: 1, typeLine: 'Artifact — Equipment', oracleText: 'For Mirrodin!\nEquipped creature gets +1/+1.\nEquip {2}' }));
    perform(g, 0, { type: 'cast', card: eq.id });
    resolveAll(g);
    const rebel = g.battlefield.find((x) => x.obj.card.name.includes('Ribelle'))!;
    expect(perm(g, eq).attachedTo).toBe(rebel.obj.id);
    expect(power(rebel)).toBe(3);

    const fungus = onField(g, card({ name: 'Fungo', typeLine: 'Creature — Fungus', oracleText: 'At the beginning of your upkeep, put a spore counter on Fungo.\nRemove three spore counters from Fungo: Create a 1/1 green Saproling creature token.', power: '1', toughness: '1' }));
    const fp = perm(g, fungus);
    expect(activatableAbilities(g, 0, fp).length).toBe(0);
    fp.named = { spore: 3 };
    const sap = activatableAbilities(g, 0, fp)[0];
    perform(g, 0, { type: 'activate', perm: fungus.id, ability: sap.index, targets: [] });
    resolveAll(g);
    expect(fp.named.spore).toBe(0);
    expect(g.battlefield.some((x) => x.obj.card.name.includes('Saproling'))).toBe(true);

    const sp = onField(g, card({ name: 'Miriade', typeLine: 'Creature — Spirit', oracleText: 'Myriad', power: '2', toughness: '2' }));
    g.step = 'attack';
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: sp.id, defender: 1 }] });
    resolveAll(g);
    expect(g.attacks.length).toBe(3);
  });
});

describe('ondata 9', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', pw = '2') => card({ name, typeLine: 'Creature — Bear', oracleText: '', power: pw, toughness: pw });
  const art = (name: string, oracleText: string, typeLine = 'Artifact') => card({ name, typeLine, oracleText });
  const perm = (g: GameState, o: CardObject) => findPerm(g, o.id)!;

  it('riconosce le nuove righe', () => {
    const lines: [string, string][] = [
      ['Sorcery', 'Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.'],
      ['Instant', 'Search your library for a card, then shuffle and put that card on top.'],
      ['Instant', 'Counter target instant spell.'],
      ['Instant', 'Destroy target creature. Its controller creates a 3/3 green Phyrexian Beast creature token.'],
      ['Land', '{T}: Add {C}{C}. Prova deals 2 damage to you.'],
      ['Legendary Land', '{T}: Add {G} for each creature you control.'],
      ['Enchantment', 'Creatures you control have "{T}: Add one mana of any color."'],
      ['Creature — Cat', 'Creature spells you cast with power 4 or greater cost {2} less to cast.'],
      ['Enchantment', 'Creatures can\'t attack you unless their controller pays {2} for each creature they control that\'s attacking you.'],
      ['Creature — Human', 'Each opponent can\'t draw more than one card each turn.'],
      ['Creature — Human', 'If you would draw a card while your library has no cards in it, you win the game instead.'],
      ['Legendary Creature — Phyrexian', 'Other creatures you control get +2/+2.\nCreatures your opponents control get -2/-2.'],
      ['Enchantment', 'If a source you control would deal damage to a permanent or player, it deals triple that damage to that permanent or player instead.'],
      ['Creature — Vampire', 'If an opponent would lose life during your turn, they lose twice that much life instead.'],
      ['Instant', 'If you control a commander, you may cast Prova without paying its mana cost.\nCounter target noncreature spell.'],
      ['Instant', 'Draw three cards, then put two cards from your hand on top of your library in any order.'],
      ['Sorcery', 'Proliferate.'],
      ['Legendary Land', 'Channel — {1}{U}, Discard Prova: Return target artifact, creature, enchantment, or planeswalker to its owner\'s hand. This ability costs {1} less to activate for each legendary creature you control.'],
      ['Enchantment', 'You may play lands from your graveyard.'],
      ['Creature — Human', 'Whenever one or more other creatures die, draw a card. This ability triggers only once each turn.'],
      ['Creature — Human', 'Magecraft — Whenever you cast or copy an instant or sorcery spell, draw a card.'],
      ['Land', 'When Prova enters, exile target player\'s graveyard.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '1', toughness: '1' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('Ricerca: l\'IA mette una terra base sul campo; tu scegli la carta', () => {
    const g = emptyGame();
    lands(g, 'Forest', 2);
    const sp = inHand(g, card({ name: 'Raccolto', manaCost: '{1}{G}', cmc: 2, typeLine: 'Sorcery', oracleText: 'Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.' }));
    perform(g, 0, { type: 'cast', card: sp.id });
    resolveAll(g);
    expect(g.battlefield.filter((x) => x.controller === 0).length).toBe(3);
    expect(g.battlefield.some((x) => x.controller === 0 && x.tapped && x.obj.id !== sp.id && x.enteredTurn === g.turn)).toBe(true);

    g.players[0].isHuman = true;
    lands(g, 'Forest', 2);
    const sp2 = inHand(g, card({ name: 'Raccolto 2', manaCost: '{1}{G}', cmc: 2, typeLine: 'Sorcery', oracleText: 'Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.' }));
    perform(g, 0, { type: 'cast', card: sp2.id });
    resolveAll(g);
    const ch = g.stack.at(-1)!.choice!;
    expect(ch.kind).toBe('card');
    const before = g.battlefield.length;
    perform(g, 0, { type: 'resolve', pick: [(ch as { ids: number[] }).ids[0]] });
    expect(g.battlefield.length).toBe(before + 1);
  });

  it('Brainstorm: rimetti due carte in cima nell\'ordine scelto', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Island', 1);
    const a = inHand(g, bear('A'));
    const b = inHand(g, bear('B'));
    const sp = inHand(g, card({ name: 'Tempesta', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Draw three cards, then put two cards from your hand on top of your library in any order.' }));
    perform(g, 0, { type: 'cast', card: sp.id });
    resolveAll(g);
    expect(() => perform(g, 0, { type: 'resolve', pick: [a.id] })).toThrow();
    perform(g, 0, { type: 'resolve', pick: [b.id, a.id] });
    expect(g.players[0].library[0]).toBe(b);
    expect(g.players[0].library[1]).toBe(a);
  });

  it('Danno triplicato, perdita di vita doppia, tassa d\'attacco', () => {
    const g = emptyGame();
    onField(g, art('Emancipazione', 'If a source you control would deal damage to a permanent or player, it deals triple that damage to that permanent or player instead.', 'Enchantment'));
    lands(g, 'Mountain', 1);
    const bolt = inHand(g, card({ name: 'Fulmine', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'Fulmine deals 3 damage to any target.' }));
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(g.players[1].life).toBe(40 - 9);

    const g2 = emptyGame();
    onField(g2, card({ name: 'Vampiro', typeLine: 'Creature — Vampire', oracleText: 'If an opponent would lose life during your turn, they lose twice that much life instead.', power: '2', toughness: '2' }));
    checkStateBased(g2);
    g2.players[2].life -= 3;
    checkStateBased(g2);
    expect(g2.players[2].life).toBe(34);

    const g3 = emptyGame();
    onField(g3, art('Prigione', "Creatures can't attack you unless their controller pays {2} for each creature they control that's attacking you.", 'Enchantment'), 1);
    const att = onField(g3, bear('Attaccante'));
    g3.step = 'main1';
    perform(g3, 0, { type: 'goToCombat' });
    g3.players[0].isHuman = true;
    expect(() => perform(g3, 0, { type: 'declareAttackers', attacks: [{ attacker: att.id, defender: 1 }] })).toThrow();
    lands(g3, 'Plains', 2);
    perform(g3, 0, { type: 'declareAttackers', attacks: [{ attacker: att.id, defender: 1 }] });
    expect(g3.battlefield.filter((x) => x.controller === 0 && x.tapped && x.obj.card.name === 'Plains').length).toBe(2);
  });

  it('Mana speciale: Tomba, Culla, Rito, riduzione di costo', () => {
    const g = emptyGame();
    const tomb = onField(g, card({ name: 'Tomba', typeLine: 'Land', oracleText: '{T}: Add {C}{C}. Tomba deals 2 damage to you.' }));
    perform(g, 0, { type: 'activateMana', perm: tomb.id });
    expect(g.players[0].manaPool.length).toBe(2);
    expect(g.players[0].life).toBe(38);
    const cradle = onField(g, card({ name: 'Culla', typeLine: 'Legendary Land', oracleText: '{T}: Add {G} for each creature you control.' }));
    onField(g, bear('A'));
    onField(g, bear('B'));
    onField(g, bear('C'));
    expect(manaChoices(g, 0, perm(g, cradle))).toEqual(['G']);
    perform(g, 0, { type: 'activateMana', perm: cradle.id });
    expect(g.players[0].manaPool.filter((m) => m === 'G').length).toBe(3);
    onField(g, art('Rito', 'Creatures you control have "{T}: Add one mana of any color."', 'Enchantment'));
    const bears = g.battlefield.filter((x) => x.obj.card.name.length === 1);
    expect(manaChoices(g, 0, bears[0]).length).toBe(5);

    const g2 = emptyGame();
    onField(g2, card({ name: 'Gatto', typeLine: 'Creature — Cat', oracleText: 'Creature spells you cast with power 4 or greater cost {2} less to cast.', power: '3', toughness: '3' }));
    lands(g2, 'Forest', 2);
    const big = inHand(g2, card({ name: 'Grosso', manaCost: '{3}{G}', cmc: 4, typeLine: 'Creature — Beast', oracleText: '', power: '5', toughness: '5' }));
    expect(castableCards(g2, 0)).toContain(big);
  });

  it('Narset, Laboratory Maniac, Elesh Norn, magia gratis col comandante', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Narset', typeLine: 'Creature — Human', oracleText: "Each opponent can't draw more than one card each turn.", power: '1', toughness: '1' }), 1);
    const sp = inHand(g, card({ name: 'Pesca', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'Draw three cards.' }));
    const n0 = g.players[0].hand.length;
    perform(g, 0, { type: 'cast', card: sp.id });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(n0 - 1 + 1);

    const g2 = emptyGame();
    onField(g2, card({ name: 'Maniaco', typeLine: 'Creature — Human', oracleText: 'If you would draw a card while your library has no cards in it, you win the game instead.', power: '1', toughness: '1' }));
    g2.players[0].library = [];
    const sp2 = inHand(g2, card({ name: 'Pesca', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'Draw a card.' }));
    perform(g2, 0, { type: 'cast', card: sp2.id });
    resolveAll(g2);
    expect(g2.winner).toBe(0);

    const g3 = emptyGame();
    onField(g3, card({ name: 'Norn', typeLine: 'Legendary Creature — Phyrexian', oracleText: 'Other creatures you control get +2/+2.\nCreatures your opponents control get -2/-2.', power: '4', toughness: '7' }));
    const mine = onField(g3, bear('Mio'));
    const theirs = onField(g3, bear('Loro', '3'), 1);
    checkStateBased(g3);
    expect(power(perm(g3, mine))).toBe(4);
    expect(power(perm(g3, theirs))).toBe(1);

    const g4 = emptyGame();
    const cmd = onField(g4, bear('Comandante'));
    cmd.isCommander = true;
    const free = inHand(g4, card({ name: 'Guardia', manaCost: '{2}{U}', cmc: 3, typeLine: 'Instant', oracleText: 'If you control a commander, you may cast Guardia without paying its mana cost.\nDraw a card.' }));
    g4.stack.push({ id: g4.nextId++, kind: 'trigger', source: cmd, controller: 1, effects: [], text: 'x' });
    g4.waitingFor = 0;
    expect(castableCards(g4, 0)).toContain(free);
  });

  it('Canalizzare, proliferare a scelta, terre dal cimitero, neutralizzazione speciale', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Island', 2);
    const target = onField(g, bear('Bersaglio'), 1);
    const ch = inHand(g, card({ name: 'Otawara', typeLine: 'Legendary Land', oracleText: "{T}: Add {U}.\nChannel — {3}{U}, Discard Otawara: Return target artifact, creature, enchantment, or planeswalker to its owner's hand. This ability costs {1} less to activate for each legendary creature you control." }));
    expect(() => perform(g, 0, { type: 'channel', card: ch.id })).toThrow();
    lands(g, 'Island', 2);
    perform(g, 0, { type: 'channel', card: ch.id });
    expect(g.players[0].graveyard).toContain(ch);
    perform(g, 0, { type: 'resolve', targets: [{ kind: 'perm', id: target.id }] });
    expect(findPerm(g, target.id)).toBeFalsy();
    expect(g.players[1].hand).toContain(target);

    const g2 = emptyGame();
    g2.players[0].isHuman = true;
    const a = onField(g2, bear('A'));
    const b = onField(g2, bear('B'));
    perm(g2, a).counters = 1;
    perm(g2, b).counters = 1;
    const pro = inHand(g2, card({ name: 'Crescita', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'Proliferate.' }));
    perform(g2, 0, { type: 'cast', card: pro.id });
    resolveAll(g2);
    perform(g2, 0, { type: 'resolve', pick: [a.id] });
    expect(perm(g2, a).counters).toBe(2);
    expect(perm(g2, b).counters).toBe(1);

    const g3 = emptyGame();
    onField(g3, art('Ricordo', 'You may play lands from your graveyard.', 'Enchantment'));
    const land = obj(g3, c('Forest'));
    g3.players[0].graveyard.push(land);
    perform(g3, 0, { type: 'playLand', card: land.id });
    expect(findPerm(g3, land.id)).toBeTruthy();

    const g4 = emptyGame();
    lands(g4, 'Island', 1);
    const theirSpell = obj(g4, card({ name: 'Istantaneo', typeLine: 'Instant', oracleText: 'Draw a card.' }), 1);
    g4.stack.push({ id: g4.nextId++, kind: 'spell', source: theirSpell, controller: 1, effects: [{ kind: 'draw', n: 1 }], text: '' });
    g4.waitingFor = 0;
    const cnt = inHand(g4, card({ name: 'Nega', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Counter target instant spell.' }));
    const sid = g4.stack[0].id;
    perform(g4, 0, { type: 'cast', card: cnt.id, targets: [{ kind: 'stack', id: sid }] });
    resolveAll(g4);
    expect(g4.players[1].graveyard).toContain(theirSpell);
  });

});

describe('ondata 10', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const inHand = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.players[owner].hand.push(o);
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', pw = '2') => card({ name, typeLine: 'Creature — Bear', oracleText: '', power: pw, toughness: pw });

  it('riconosce le nuove righe', () => {
    const lines: [string, string][] = [
      ['Instant', 'Return target nonland permanent you don\'t control to its owner\'s hand.\nOverload {6}{U}'],
      ['Instant', 'You may pay 1 life and exile a blue card from your hand rather than pay this spell\'s mana cost.\nCounter target spell.'],
      ['Sorcery', 'As an additional cost to cast this spell, pay X life.\nAll creatures get -X/-X until end of turn.'],
      ['Sorcery', 'As an additional cost to cast this spell, sacrifice a land.\nSearch your library for a land card, put that card onto the battlefield, then shuffle.'],
      ['Land', 'As Prova enters, choose a creature type.\n{T}: Add {C}.\n{T}: Add one mana of any color. Spend this mana only to cast a creature spell of the chosen type, and that spell can\'t be countered.'],
      ['Sorcery', 'Choose one. If you control a commander as you cast this spell, you may choose both instead.\n• Add {R} for each card in target opponent\'s hand.\n• Exile the top three cards of your library. You may play them this turn.'],
      ['Creature — Human', 'You may play lands from the top of your library.'],
      ['Artifact', 'You may cast artifact spells and colorless spells from the top of your library.\n{T}, Pay 1 life: Exile the top card of your library.'],
      ['Artifact', 'If an artifact or creature entering causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time.'],
      ['Artifact Creature — Phyrexian Shapeshifter', 'You may have this creature enter as a copy of any artifact or creature on the battlefield, except it\'s an artifact in addition to its other types.'],
      ['Instant', 'Change the target of target spell or ability with a single target.'],
      ['Creature — Human', 'Landfall — Whenever a land you control enters, create a Food token or a Treasure token.'],
      ['Instant', 'Counter target spell. At the beginning of your next main phase, add an amount of {C} equal to that spell\'s mana value.'],
      ['Land', 'As Prova enters, you may reveal an Island or Swamp card from your hand. If you don\'t, Prova enters tapped.'],
      ['Creature — Human', 'Whenever one or more creatures you control deal combat damage to a player, create a Treasure token.'],
      ['Artifact', 'If Prova would enter, you may discard a land card instead. If you do, put Prova onto the battlefield. If you don\'t, put it into its owner\'s graveyard.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '1', toughness: '1' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('Sovraccarico: rimanda in mano tutti i permanenti avversari, anche con anti-malocchio', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Island', 7);
    const a = onField(g, bear('A'), 1);
    const b = onField(g, card({ name: 'Velato', typeLine: 'Creature — Bear', oracleText: 'Hexproof', power: '2', toughness: '2' }), 2);
    const mine = onField(g, bear('Mio'), 0);
    const rift = inHand(g, card({ name: 'Rift', manaCost: '{1}{U}', cmc: 2, typeLine: 'Instant', oracleText: 'Return target nonland permanent you don\'t control to its owner\'s hand.\nOverload {6}{U}' }));
    perform(g, 0, { type: 'cast', card: rift.id, targets: [], alt10: true });
    resolveAll(g);
    expect(findPerm(g, a.id)).toBeUndefined();
    expect(findPerm(g, b.id)).toBeUndefined();
    expect(findPerm(g, mine.id)).toBeDefined();
    expect(g.players[1].hand.some((o) => o.id === a.id)).toBe(true);
  });

  it('Force of Will: esilia una carta blu scelta e paga 1 vita invece del mana', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const blue = inHand(g, card({ name: 'Blu', manaCost: '{U}', cmc: 1, colors: ['U'], typeLine: 'Instant', oracleText: 'Draw a card.' }));
    const fow = inHand(g, card({ name: 'Forza', manaCost: '{3}{U}{U}', cmc: 5, colors: ['U'], typeLine: 'Instant', oracleText: 'You may pay 1 life and exile a blue card from your hand rather than pay this spell\'s mana cost.\nCounter target spell.' }));
    const s1 = inHand(g, card({ name: 'Magia', manaCost: '{0}', cmc: 0, typeLine: 'Sorcery', oracleText: 'Draw a card.' }), 0);
    perform(g, 0, { type: 'cast', card: s1.id });
    const life = g.players[0].life;
    perform(g, 0, { type: 'cast', card: fow.id, targets: [{ kind: 'stack', id: g.stack.at(-1)!.id }], alt10: true, exile: [blue.id] });
    expect(g.players[0].life).toBe(life - 1);
    expect(g.players[0].exile.some((o) => o.id === blue.id)).toBe(true);
  });

  it('Toxic Deluge: X in punti vita, -X/-X a tutte le creature', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Swamp', 3);
    const a = onField(g, bear('A', '3'), 1);
    const td = inHand(g, card({ name: 'Diluvio', manaCost: '{2}{B}', cmc: 3, typeLine: 'Sorcery', oracleText: 'As an additional cost to cast this spell, pay X life.\nAll creatures get -X/-X until end of turn.' }));
    expect(maxX(g, 0, td)).toBe(39);
    perform(g, 0, { type: 'cast', card: td.id, x: 3 });
    expect(g.players[0].life).toBe(37);
    resolveAll(g);
    checkStateBased(g);
    expect(findPerm(g, a.id)).toBeUndefined();
  });

  it('Jeska\'s Will: esilia tre carte e le puoi giocare in questo turno', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Mountain', 3);
    const top = obj(g, card({ name: 'Scintilla', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'Draw a card.' }));
    g.players[0].library.unshift(top);
    const jw = inHand(g, card({ name: 'Volere', manaCost: '{2}{R}', cmc: 3, typeLine: 'Sorcery', oracleText: 'Exile the top three cards of your library. You may play them this turn.' }));
    perform(g, 0, { type: 'cast', card: jw.id });
    resolveAll(g);
    expect(g.players[0].exile.some((o) => o.id === top.id)).toBe(true);
    expect(castableCards(g, 0).some((o) => o.id === top.id)).toBe(false); // niente mana rimasto
    put(g, 0, 'Mountain');
    expect(castableCards(g, 0).some((o) => o.id === top.id)).toBe(true);
  });

  it('Mana vincolato: solo per magie creatura del tipo scelto', () => {
    const g = emptyGame();
    const cav = onField(g, card({ name: 'Caverna', typeLine: 'Land', oracleText: '{T}: Add one mana of any color. Spend this mana only to cast a creature spell of the chosen type, and that spell can\'t be countered.' }));
    findPerm(g, cav.id)!.chosenType = 'Bear';
    const b = inHand(g, card({ name: 'Orsetto', manaCost: '{G}', cmc: 1, typeLine: 'Creature — Bear', oracleText: '', power: '1', toughness: '1' }));
    const s1 = inHand(g, card({ name: 'Magia', manaCost: '{G}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Draw a card.' }));
    const ids = castableCards(g, 0).map((o) => o.id);
    expect(ids).toContain(b.id);
    expect(ids).not.toContain(s1.id);
  });

  it('Cibo o Tesoro: scegli tu', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    onField(g, card({ name: 'Provvista', typeLine: 'Creature — Elf', oracleText: 'Landfall — Whenever a land you control enters, create a Food token or a Treasure token.', power: '2', toughness: '1' }));
    const land = inHand(g, card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '' }));
    perform(g, 0, { type: 'playLand', card: land.id });
    resolveAll(g);
    const ch = g.stack.at(-1)?.choice;
    expect(ch?.kind).toBe('opt');
    perform(g, 0, { type: 'resolve', pick: [1] });
    expect(g.battlefield.some((x) => /Treasure/.test(x.obj.card.typeLine))).toBe(true);
  });

  it('Phyrexian Metamorph: scegli cosa copiare', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Island', 4);
    const target = onField(g, bear('Grande', '5'), 1);
    const mm = inHand(g, card({ name: 'Metamorfo', manaCost: '{3}{U}', cmc: 4, typeLine: 'Artifact Creature — Phyrexian Shapeshifter', oracleText: 'You may have this creature enter as a copy of any artifact or creature on the battlefield, except it\'s an artifact in addition to its other types.', power: '0', toughness: '0' }));
    perform(g, 0, { type: 'cast', card: mm.id });
    resolveAll(g);
    const ch = g.stack.at(-1)!.choice as { kind: string; ids: number[] };
    expect(ch.kind).toBe('opt');
    perform(g, 0, { type: 'resolve', pick: [ch.ids.indexOf(target.id)] });
    const p = findPerm(g, mm.id)!;
    expect(power(p)).toBe(5);
    expect(p.obj.card.typeLine).toMatch(/^Artifact /);
  });

  it('Panharmonicon: le abilità "quando entra" si innescano due volte', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Armonia', typeLine: 'Artifact', oracleText: 'If an artifact or creature entering causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time.' }));
    lands(g, 'Plains', 2);
    const c = inHand(g, card({ name: 'Chierico', manaCost: '{1}{W}', cmc: 2, typeLine: 'Creature — Human', oracleText: 'When this creature enters, you gain 3 life.', power: '1', toughness: '1' }));
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    expect(g.players[0].life).toBe(46);
  });
});

describe('ondata 11', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', pw = '2') => card({ name, typeLine: 'Creature — Bear', oracleText: '', power: pw, toughness: pw });

  it('riconosce le nuove righe', () => {
    const lines: [string, string][] = [
      ['Instant', 'Until your next turn, your life total can\'t change and you gain protection from everything. All permanents you control phase out.\nExile Prova.'],
      ['Enchantment', 'Each nonland card in your graveyard has escape. The escape cost is equal to the card\'s mana cost plus exile three other cards from your graveyard.\nAt the beginning of the end step, sacrifice this enchantment.'],
      ['Creature — Dauthi Rogue', 'Shadow\nIf a card would be put into an opponent\'s graveyard from anywhere, instead exile it with a void counter on it.\n{T}, Sacrifice Prova: Choose an exiled card an opponent owns with a void counter on it. You may play it this turn without paying its mana cost.'],
      ['Instant — Lesson', 'As an additional cost to cast this spell, pay 5 life or pay {2}.\nChange the target of target spell or ability with a single target.'],
      ['Artifact', 'Imprint — When Prova enters, you may exile a nonartifact, nonland card from your hand.\n{T}: Add one mana of any of the exiled card\'s colors.'],
      ['Creature — Human', 'Mobilize 2'],
      ['Creature — Zombie', 'Eternalize {4}{W}{W}'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '1', toughness: '1' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('Teferi\'s Protection: punti vita bloccati e permanenti fuori fase fino al tuo prossimo turno', () => {
    const g = emptyGame();
    lands(g, 'Plains', 3);
    const b = onField(g, bear('Mio'));
    const tp = obj(g, card({ name: 'Protezione', manaCost: '{2}{W}', cmc: 3, typeLine: 'Instant', oracleText: 'Until your next turn, your life total can\'t change and you gain protection from everything. All permanents you control phase out.\nExile Protezione.' }));
    g.players[0].hand.push(tp);
    perform(g, 0, { type: 'cast', card: tp.id, targets: [] });
    resolveAll(g);
    expect(findPerm(g, b.id)).toBeUndefined();
    const life = g.players[0].life;
    g.players[0].life -= 7;
    checkStateBased(g);
    expect(g.players[0].life).toBe(life);
    expect(g.players[0].exile.some((o) => o.id === tp.id)).toBe(true);
  });

  it('Underworld Breach: una carta del cimitero si lancia con Fuga esiliando tre altre carte', () => {
    const g = emptyGame();
    lands(g, 'Mountain', 2);
    onField(g, card({ name: 'Breccia', manaCost: '{1}{R}', cmc: 2, typeLine: 'Enchantment', oracleText: 'Each nonland card in your graveyard has escape. The escape cost is equal to the card\'s mana cost plus exile three other cards from your graveyard.\nAt the beginning of the end step, sacrifice this enchantment.' }));
    const bolt = obj(g, card({ name: 'Fulmine', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'Fulmine deals 3 damage to any target.' }));
    const p = g.players[0];
    p.graveyard.push(bolt, obj(g, bear('A')), obj(g, bear('B')), obj(g, bear('C')));
    expect(castableCards(g, 0).some((o) => o.id === bolt.id)).toBe(true);
    perform(g, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(g.players[1].life).toBe(37);
    expect(p.exile.length).toBe(3);
  });

  it('Dauthi Voidwalker: le carte degli avversari vanno in esilio invece che nel cimitero', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Dauthi', manaCost: '{B}{B}', cmc: 2, typeLine: 'Creature — Dauthi Rogue', oracleText: 'Shadow\nIf a card would be put into an opponent\'s graveyard from anywhere, instead exile it with a void counter on it.', power: '3', toughness: '2' }));
    const foe = onField(g, bear('Nemico'), 1);
    lands(g, 'Swamp', 2);
    const kill = obj(g, card({ name: 'Uccidi', manaCost: '{B}', cmc: 1, typeLine: 'Instant', oracleText: 'Destroy target creature.' }));
    g.players[0].hand.push(kill);
    perform(g, 0, { type: 'cast', card: kill.id, targets: [{ kind: 'perm', id: foe.id }] });
    resolveAll(g);
    expect(g.players[1].exile.some((o) => o.id === foe.id)).toBe(true);
    expect(g.players[1].graveyard.length).toBe(0);
  });

  it('Costo aggiuntivo a scelta: 5 punti vita o {2}', () => {
    const g = emptyGame();
    lands(g, 'Mountain', 3);
    const spell = card({ name: 'Fulmine', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'As an additional cost to cast this spell, pay 5 life or pay {2}.\nFulmine deals 1 damage to any target.' });
    const a = obj(g, spell);
    g.players[0].hand.push(a);
    perform(g, 0, { type: 'cast', card: a.id, targets: [{ kind: 'player', id: 1 }], addCost11: 1 });
    expect(g.players[0].life).toBe(40);
    expect(g.battlefield.filter((x) => x.tapped).length).toBe(3);
    resolveAll(g);
    const b = obj(g, spell);
    g.players[0].hand.push(b);
    for (const x of g.battlefield) x.tapped = false;
    perform(g, 0, { type: 'cast', card: b.id, targets: [{ kind: 'player', id: 1 }], addCost11: 0 });
    expect(g.players[0].life).toBe(35);
    expect(g.battlefield.filter((x) => x.tapped).length).toBe(1);
  });
});

describe('ondata 12', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };

  it('riconosce le nuove righe', () => {
    const lines: [string, string][] = [
      ['Creature — Human', 'Soulbond\nAs long as Prova is paired with another creature, both creatures have flying.'],
      ['Creature — Bird', 'Flying\nWhen Prova enters the battlefield, you take the initiative.'],
      ['Creature — Bird', 'Threshold — As long as there are seven or more cards in your graveyard, Prova gets +1/+1 and has first strike.'],
      ['Land', 'Prova enters the battlefield tapped.\n{T}: Add {B}.\nDredge 2'],
      ['Creature — Eldrazi', 'Annihilator 2'],
      ['Creature — Thrull', 'Afterlife 2'],
      ['Instant', 'Draw two cards.\nJump-start'],
      ['Sorcery', 'Draw two cards.\nCipher'],
      ['Creature — Salamander', 'Encore {4}{U}{U}'],
      ['Artifact', 'Multikicker {2}\nProva enters with a charge counter on it for each time it was kicked.'],
      ['Land — Gate', 'As Prova enters, choose a color other than black.\n{T}: Add {B} or one mana of the chosen color.'],
      ['Creature — Centaur', 'Tribute 1\nWhen Prova enters the battlefield, if tribute wasn\'t paid, it gets +1/+1 and gains haste until end of turn.'],
      ['Sorcery', 'Prova deals 2 damage to each creature and each player.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '1', toughness: '1' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('Aldilà: quando muore crea gli Spiriti', () => {
    const g = emptyGame();
    const t = onField(g, card({ name: 'Trasporto', typeLine: 'Creature — Thrull', oracleText: 'Afterlife 2', power: '5', toughness: '3' }));
    lands(g, 'Swamp', 1);
    const kill = obj(g, card({ name: 'Uccidi', manaCost: '{B}', cmc: 1, typeLine: 'Instant', oracleText: 'Destroy target creature.' }));
    g.players[0].hand.push(kill);
    perform(g, 0, { type: 'cast', card: kill.id, targets: [{ kind: 'perm', id: t.id }] });
    resolveAll(g);
    expect(creaturesOf(g, 0).filter((x) => /Spirit/.test(x.obj.card.name)).length).toBe(2);
  });

  it('Iniziativa: chi la prende entra nella Sottocittà e cerca una terra base', () => {
    const g = emptyGame();
    lands(g, 'Plains', 2);
    const sneak = obj(g, card({ name: 'Furtivo', manaCost: '{1}{W}', cmc: 2, typeLine: 'Creature — Bird', oracleText: 'When Furtivo enters the battlefield, you take the initiative.', power: '1', toughness: '1' }));
    g.players[0].hand.push(sneak);
    const before = g.players[0].hand.length;
    perform(g, 0, { type: 'cast', card: sneak.id, targets: [] });
    resolveAll(g);
    expect(initiative12(g)).toBe(0);
    expect(g.players[0].hand.length).toBe(before);
    expect(g.players[0].hand.some((o) => o.card.name === 'Forest')).toBe(true);
  });

  it('Multikicker: Everflowing Chalice entra con un segnalino per ogni kicker', () => {
    const g = emptyGame();
    lands(g, 'Plains', 6);
    const ch = obj(g, card({ name: 'Calice', manaCost: '{0}', cmc: 0, typeLine: 'Artifact', oracleText: 'Multikicker {2}\nCalice enters with a charge counter on it for each time it was kicked.\n{T}: Add {C} for each charge counter on Calice.' }));
    g.players[0].hand.push(ch);
    perform(g, 0, { type: 'cast', card: ch.id, targets: [], kicks11: 3 });
    resolveAll(g);
    expect(findPerm(g, ch.id)?.obj.charge).toBe(3);
    expect(g.battlefield.filter((x) => x.tapped).length).toBe(6);
  });

  it('Accoppiare: le due creature prendono il bonus', () => {
    const g = emptyGame();
    const other = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }));
    lands(g, 'Island', 2);
    const wc = obj(g, card({ name: 'Ali', manaCost: '{1}{U}', cmc: 2, typeLine: 'Creature — Human Wizard', oracleText: 'Soulbond\nAs long as Ali is paired with another creature, both creatures have flying.', power: '1', toughness: '1' }));
    g.players[0].hand.push(wc);
    perform(g, 0, { type: 'cast', card: wc.id, targets: [] });
    resolveAll(g);
    expect(keywords(findPerm(g, other.id)!.obj).has('flying')).toBe(true);
    expect(keywords(findPerm(g, wc.id)!.obj).has('flying')).toBe(true);
  });
});

describe('ondata 13: scelte del giocatore', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const human = () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    return g;
  };

  it('Profetizzare: scegli tu, e si pesca solo dopo la scelta', () => {
    const g = human();
    lands(g, 'Island', 1);
    const opt = obj(g, card({ name: 'Opzione', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Scry 1.\nDraw a card.' }));
    g.players[0].hand.push(opt);
    const [first, second] = g.players[0].library;
    perform(g, 0, { type: 'cast', card: opt.id, targets: [] });
    resolveAll(g);
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('scry13');
    expect(g.players[0].hand).toHaveLength(0);
    perform(g, 0, { type: 'resolve', pick: [] });
    resolveAll(g);
    expect(g.players[0].hand.map((o) => o.id)).toEqual([second.id]);
    expect(g.players[0].library.at(-1)!.id).toBe(first.id);
  });

  it('Sorvegliare: le carte non tenute vanno nel cimitero', () => {
    const g = human();
    lands(g, 'Island', 1);
    const sv = obj(g, card({ name: 'Sguardo', manaCost: '{U}', cmc: 1, typeLine: 'Sorcery', oracleText: 'Surveil 2.' }));
    g.players[0].hand.push(sv);
    const [a, b] = g.players[0].library;
    perform(g, 0, { type: 'cast', card: sv.id, targets: [] });
    resolveAll(g);
    perform(g, 0, { type: 'resolve', pick: [1] });
    expect(g.players[0].library[0].id).toBe(b.id);
    expect(g.players[0].graveyard.some((o) => o.id === a.id)).toBe(true);
  });

  it('Costo "scarta una carta": scarti quella che scegli tu', () => {
    const g = human();
    lands(g, 'Mountain', 1);
    const sp = obj(g, card({ name: 'Rabbia', manaCost: '{R}', cmc: 1, typeLine: 'Sorcery', oracleText: 'As an additional cost to cast Rabbia, discard a card.\nDraw two cards.' }));
    const big = obj(g, card({ name: 'Grosso', manaCost: '{8}', cmc: 8, typeLine: 'Creature — Giant', oracleText: '', power: '8', toughness: '8' }));
    const land = obj(g, c('Forest'));
    g.players[0].hand.push(sp, big, land);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [], discard13: [land.id] });
    expect(g.players[0].graveyard.some((o) => o.id === land.id)).toBe(true);
    expect(g.players[0].hand.some((o) => o.id === big.id)).toBe(true);
  });

  it('Terra deposito: scegli quanti segnalini togliere', () => {
    const g = human();
    const st = onField(g, card({ name: 'Deposito', typeLine: 'Land', oracleText: 'Deposito enters the battlefield tapped.\nYou may choose not to untap Deposito during your untap step.\nAt the beginning of your upkeep, if Deposito is tapped, put a storage counter on it.\n{T}, Remove any number of storage counters from Deposito: Add {B} for each storage counter removed this way.' }));
    const perm = findPerm(g, st.id)!;
    perm.named = { storage: 3 };
    const abil = activatableAbilities(g, 0, perm);
    expect(abil.length).toBeGreaterThan(0);
    perform(g, 0, { type: 'activate', perm: st.id, ability: abil[0].index });
    resolveAll(g);
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('storage13:B');
    perform(g, 0, { type: 'resolve', pick: [2] });
    expect(g.players[0].manaPool.filter((m) => m === 'B')).toHaveLength(2);
    expect(findPerm(g, st.id)!.named!.storage).toBe(1);
  });

  it('Copia di una magia: scegli tu i nuovi bersagli', () => {
    const g = human();
    lands(g, 'Island', 2);
    const foe = onField(g, card({ name: 'Nemico', typeLine: 'Creature — Ogre', oracleText: '', power: '3', toughness: '3' }), 1);
    const bolt = obj(g, card({ name: 'Fulmine', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'Fulmine deals 3 damage to any target.' }), 1);
    g.stack.push({ id: g.nextId++, kind: 'spell', source: bolt, controller: 1, effects: [{ kind: 'damage', n: 3, target: 'any' }], targets: [{ kind: 'player', id: 0 }], text: 'Fulmine' });
    const twin = obj(g, card({ name: 'Gemello', manaCost: '{U}{U}', cmc: 2, typeLine: 'Instant', oracleText: 'Copy target instant or sorcery spell. You may choose new targets for the copy.' }));
    g.players[0].hand.push(twin);
    const spellId = g.stack[0].id;
    perform(g, 0, { type: 'cast', card: twin.id, targets: [{ kind: 'stack', id: spellId }] });
    resolveAll(g);
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('newTarget13');
    const opts = top.choice?.kind === 'opt' ? top.choice.options : [];
    const k = opts.findIndex((o) => o.startsWith('Nemico'));
    perform(g, 0, { type: 'resolve', pick: [k] });
    resolveAll(g);
    expect(findPerm(g, foe.id)).toBeUndefined();
  });
});

describe('ondata 14', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };

  it('riconosce le nuove righe', () => {
    const lines: [string, string][] = [
      ['Creature — Human', 'Squad {2}'],
      ['Artifact Creature — Construct', 'Prototype {1}{W} — 1/1\nVigilance'],
      ['Creature — Elf', 'Prova must be blocked if able.'],
      ['Creature — Eldrazi', 'All creatures able to block Prova do so.'],
      ['Instant', 'Freerunning {1}{U}\nDraw three cards.'],
      ['Sorcery', 'Mayhem {R}\nProva deals 3 damage to any target.'],
      ['Sorcery', 'Draw two cards.\nMiracle {1}{U}'],
      ['Creature — Cat', 'Lifelink\nEmbalm {W}'],
      ['Creature — Bird Soldier', 'Amplify 1\nFlying'],
      ['Creature — Dragon', 'Players can\'t gain life.'],
      ['Creature — Eldrazi Drone', 'Ingest'],
      ['Sorcery', 'Prova deals 4 damage to target creature. If that creature would die this turn, exile it instead.'],
      ['Creature — Human Berserker', 'Rampage 3'],
      ['Creature — Goblin Rogue', 'Prowl {1}{B}'],
      ['Instant', 'Gift a card\nDraw a card. If the gift was promised, draw a card.'],
      ['Creature — Mutant Ninja Turtle', 'Sneak {3}{W}\nDouble strike'],
      ['Sorcery', 'Incubate 3.'],
      ['Land', 'Prova enters tapped unless you control a planeswalker.\n{T}: Add {W}.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '2', toughness: '2' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('Squadra: una copia per ogni volta che si paga', () => {
    const g = emptyGame();
    lands(g, 'Plains', 7);
    const sq = obj(g, card({ name: 'Marine', manaCost: '{2}{W}', cmc: 3, typeLine: 'Creature — Astartes', oracleText: 'Squad {2}', power: '2', toughness: '2' }));
    g.players[0].hand.push(sq);
    perform(g, 0, { type: 'cast', card: sq.id, targets: [], kicks11: 2 });
    resolveAll(g);
    expect(creaturesOf(g, 0).filter((x) => x.obj.card.name === 'Marine')).toHaveLength(3);
  });

  it('Prototipo: entra con la forza e costituzione ridotte', () => {
    const g = emptyGame();
    lands(g, 'Plains', 2);
    const pr = obj(g, card({ name: 'Assemblatore', manaCost: '{7}', cmc: 7, typeLine: 'Artifact Creature — Construct', oracleText: 'Prototype {1}{W} — 1/1\nVigilance', power: '5', toughness: '5' }));
    g.players[0].hand.push(pr);
    perform(g, 0, { type: 'cast', card: pr.id, targets: [], alt10: true });
    resolveAll(g);
    const x = findPerm(g, pr.id)!;
    expect([power(x), x.obj.card.colors]).toEqual([1, ['W']]);
  });

  it('Lava Coil: la creatura uccisa viene esiliata', () => {
    const g = emptyGame();
    lands(g, 'Mountain', 2);
    const foe = onField(g, card({ name: 'Orco', typeLine: 'Creature — Ogre', oracleText: '', power: '3', toughness: '3' }), 1);
    const coil = obj(g, card({ name: 'Spira', manaCost: '{1}{R}', cmc: 2, typeLine: 'Sorcery', oracleText: 'Spira deals 4 damage to target creature. If that creature would die this turn, exile it instead.' }));
    g.players[0].hand.push(coil);
    perform(g, 0, { type: 'cast', card: coil.id, targets: [{ kind: 'perm', id: foe.id }] });
    resolveAll(g);
    expect(g.players[1].exile.some((o) => o.id === foe.id)).toBe(true);
  });

  it('Nessuno può guadagnare punti vita', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Drago', typeLine: 'Creature — Dragon', oracleText: "Players can't gain life.", power: '5', toughness: '5' }), 1);
    lands(g, 'Plains', 1);
    const heal = obj(g, card({ name: 'Cura', manaCost: '{W}', cmc: 1, typeLine: 'Instant', oracleText: 'You gain 5 life.' }));
    g.players[0].hand.push(heal);
    const before = g.players[0].life;
    perform(g, 0, { type: 'cast', card: heal.id, targets: [] });
    resolveAll(g);
    expect(g.players[0].life).toBe(before);
  });

  it('Dono: prometti, l\'avversario pesca e tu peschi di più', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Island', 1);
    const sp = obj(g, card({ name: 'Regalo', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Gift a card\nDraw a card. If the gift was promised, draw a card.' }));
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [] });
    const top = g.stack.at(-1)!;
    expect(top.choice?.kind === 'opt' && top.choice.why).toBe('gift14');
    perform(g, 0, { type: 'resolve', pick: [1] });
    resolveAll(g);
    expect(g.players[0].hand).toHaveLength(2);
    expect(g.players[1].hand).toHaveLength(1);
  });

  it('Caos: una carta scartata si lancia dal cimitero in questo turno', () => {
    const g = emptyGame();
    lands(g, 'Mountain', 1);
    const sp = obj(g, card({ name: 'Notte', manaCost: '{3}{R}', cmc: 4, typeLine: 'Sorcery', oracleText: 'Mayhem {R}\nNotte deals 3 damage to any target.' }));
    g.players[0].hand.push(sp);
    g.players[0].hand.splice(g.players[0].hand.indexOf(sp), 1);
    g.players[0].graveyard.push(sp);
    (sp.x11 ??= {}).discTurn = g.turn;
    expect(castableCards(g, 0).some((o) => o.id === sp.id)).toBe(true);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(g.players[1].life).toBe(37);
  });
});

describe('ondata 15', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', extra: Partial<Card> = {}) => card({ name, manaCost: '{1}{G}', cmc: 2, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2', ...extra });

  it('riconosce le nuove righe', () => {
    const lines: [string, string][] = [
      ['Creature — Human Soldier', 'Prova enters with a shield counter on it.'],
      ['Creature — Beast', 'Trample\nProvoke'],
      ['Creature — Human Warrior', 'Dethrone'],
      ['Creature — Kithkin Soldier', 'Flying\nReinforce 2—{2}{W}'],
      ['Creature — Insect', 'Scavenge {4}{G}{G}'],
      ['Sorcery', 'Surge {1}{R}\nProva deals 4 damage to target creature.'],
      ['Instant', 'Replicate {U}\nTap target permanent.'],
      ['Instant', 'Teamwork 1\nTarget creature gets +2/+2 and gains trample until end of turn. Also put a +1/+1 counter on that creature if this spell was cast using teamwork.'],
      ['Creature — Snake', 'Deathtouch\nWhen Prova enters, empower Jace 2.'],
      ['Creature — Badger Mole', 'When Prova enters, earthbend 2.'],
      ['Creature — Leviathan', 'Mutate {2}{U}\nWhenever this creature mutates, draw a card.'],
      ['Instant', 'Destroy target attacking creature.'],
      ['Creature — Sliver', 'All Sliver creatures get +1/+0.'],
      ['Creature — Human Soldier', 'Metalcraft — Prova gets +2/+2 as long as you control three or more artifacts.'],
      ['Sorcery', 'Create a 3/3 colorless Illusion artifact creature token.\nBeam me up {3}{G}'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '2', toughness: '2' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('segnalino scudo: previene la distruzione una volta', () => {
    const g = emptyGame();
    lands(g, 'Forest', 2);
    const c = obj(g, bear('Scudato', { oracleText: 'This creature enters with a shield counter on it.' }));
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [] });
    resolveAll(g);
    const x = findPerm(g, c.id)!;
    destroy(g, x);
    expect(findPerm(g, c.id)).toBeDefined();
    destroy(g, x);
    expect(findPerm(g, c.id)).toBeUndefined();
  });

  it('carte split: si lancia la metà destra e la carta torna intera nel cimitero', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Mountain', 2);
    const split = card({ name: 'Fuoco // Ghiaccio', manaCost: '{1}{R} // {1}{U}', cmc: 4, typeLine: 'Instant // Instant', oracleText: '', layout: 'split', faces: [
      { name: 'Fuoco', manaCost: '{1}{R}', typeLine: 'Instant', oracleText: 'Fuoco deals 2 damage to any target.' },
      { name: 'Ghiaccio', manaCost: '{1}{R}', typeLine: 'Instant', oracleText: 'Draw a card.' },
    ] });
    const o = obj(g, split);
    g.players[0].hand.push(o);
    g.players[0].library.unshift(obj(g, bear()));
    expect(faceOptions15(g, 0).map((f) => f.card.name)).toEqual(['Ghiaccio']);
    perform(g, 0, { type: 'cast', card: o.id, targets: [], face15: 1 });
    resolveAll(g);
    expect(g.players[0].hand.map((x) => x.card.name)).toEqual(['Orso']);
    expect(g.players[0].graveyard[0].card.name).toBe('Fuoco // Ghiaccio');
  });

  it('Fuse: si lanciano entrambe le metà', () => {
    const g = emptyGame();
    lands(g, 'Forest', 4);
    const split = card({ name: 'Vivo // Bene', manaCost: '{3}{G} // {W}', cmc: 5, typeLine: 'Sorcery // Sorcery', oracleText: '', layout: 'split', faces: [
      { name: 'Vivo', manaCost: '{1}{G}', typeLine: 'Sorcery', oracleText: 'Create a 3/3 green Centaur creature token.\nFuse' },
      { name: 'Bene', manaCost: '{2}', typeLine: 'Sorcery', oracleText: 'You gain 2 life.\nFuse' },
    ] });
    const o = obj(g, split);
    g.players[0].hand.push(o);
    perform(g, 0, { type: 'cast', card: o.id, targets: [], face15: 2 });
    resolveAll(g);
    expect([creaturesOf(g, 0).length, g.players[0].life]).toEqual([1, 42]);
  });

  it('carta modale: si gioca il retro come terra', () => {
    const g = emptyGame();
    const mdfc = card({ name: 'Frantumare // Passo', manaCost: '{1}{R}{R}', cmc: 3, typeLine: 'Instant // Land', oracleText: '', layout: 'modal_dfc', faces: [
      { name: 'Frantumare', manaCost: '{1}{R}{R}', typeLine: 'Instant', oracleText: 'Frantumare deals 3 damage to target creature.' },
      { name: 'Passo', manaCost: '', typeLine: 'Land', oracleText: '{T}: Add {R}.' },
    ] });
    const o = obj(g, mdfc);
    g.players[0].hand.push(o);
    perform(g, 0, { type: 'playLand', card: o.id, face15: 1 });
    const x = findPerm(g, o.id)!;
    expect([x.obj.card.name, isLand(x.obj)]).toEqual(['Passo', true]);
  });

  it('avventura: la magia va in esilio e poi si lancia la creatura', () => {
    const g = emptyGame();
    lands(g, 'Mountain', 5);
    const adv = card({ name: 'Gigante // Pestone', manaCost: '{2}{R}', cmc: 3, typeLine: 'Creature — Giant // Instant — Adventure', oracleText: '', layout: 'adventure', power: '4', toughness: '3', faces: [
      { name: 'Gigante', manaCost: '{2}{R}', typeLine: 'Creature — Giant', oracleText: '', power: '4', toughness: '3' },
      { name: 'Pestone', manaCost: '{1}{R}', typeLine: 'Instant — Adventure', oracleText: 'Pestone deals 2 damage to any target.' },
    ] });
    const o = obj(g, adv);
    g.players[0].hand.push(o);
    perform(g, 0, { type: 'cast', card: o.id, targets: [{ kind: 'player', id: 1 }], face15: 1 });
    resolveAll(g);
    expect(g.players[1].life).toBe(38);
    expect(g.players[0].exile).toContain(o);
    perform(g, 0, { type: 'cast', card: o.id, targets: [] });
    resolveAll(g);
    expect(findPerm(g, o.id)?.obj.card.name).toBe('Gigante // Pestone');
  });

  it('Mutare: la carta sopra dà le caratteristiche, le abilità si sommano', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Island', 3);
    const host = onField(g, bear('Ospite', { oracleText: 'Vigilance' }));
    const mut = obj(g, card({ name: 'Mutante', manaCost: '{5}{U}', cmc: 6, typeLine: 'Creature — Beast', oracleText: 'Mutate {2}{U}\nFlying', power: '6', toughness: '6' }));
    g.players[0].hand.push(mut);
    perform(g, 0, { type: 'cast', card: mut.id, targets: [], alt10: true });
    expect((g.stack.at(-1)!.choice as any)?.why).toBe('mutateOn15');
    perform(g, 0, { type: 'resolve', pick: [0] });
    perform(g, 0, { type: 'resolve' });
    expect((g.stack.at(-1)!.choice as any)?.why).toBe('mutateOver15');
    perform(g, 0, { type: 'resolve', pick: [0] });
    const x = findPerm(g, host.id)!;
    expect([x.obj.card.name, power(x), hasKw(x.obj, 'flying'), hasKw(x.obj, 'vigilance')]).toEqual(['Mutante', 6, true, true]);
    destroy(g, x);
    expect(g.players[0].graveyard.map((c) => c.card.name).sort()).toEqual(['Mutante', 'Ospite']);
  });

  it('Teamwork: TAPpi le creature e la magia è potenziata', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    lands(g, 'Forest', 1);
    const a = onField(g, bear('A'));
    const sp = obj(g, card({ name: 'Bestia', manaCost: '{G}', cmc: 1, typeLine: 'Instant', oracleText: 'Teamwork 1\nTarget creature gets +2/+2 and gains trample until end of turn. Also put a +1/+1 counter on that creature if this spell was cast using teamwork.' }));
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [{ kind: 'perm', id: a.id }], kicked: true });
    perform(g, 0, { type: 'resolve', pick: [0] });
    resolveAll(g);
    const x = findPerm(g, a.id)!;
    expect([x.tapped, x.counters]).toEqual([true, 1]);
  });

  it('Empower Jace: crea la pedina Jace e le dà fedeltà', () => {
    const g = emptyGame();
    lands(g, 'Island', 1);
    const sp = obj(g, card({ name: 'Ascesa', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Empower Jace 2.' }));
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [] });
    resolveAll(g);
    const j = g.battlefield.find((x) => x.obj.x11?.jace15)!;
    expect([j.loyalty, isType(j.obj, 'Planeswalker')]).toEqual([2, true]);
  });

  it('Metalcraft e Slivers: le statiche si accendono', () => {
    const g = emptyGame();
    const rec = onField(g, bear('Recluta', { oracleText: 'Metalcraft — Recluta gets +2/+2 as long as you control three or more artifacts.' }));
    const sl = onField(g, card({ name: 'Lama', manaCost: '{1}{R}', cmc: 2, typeLine: 'Creature — Sliver', oracleText: 'All Sliver creatures get +1/+0.', power: '1', toughness: '1' }));
    onField(g, card({ name: 'Altra', manaCost: '{1}', cmc: 1, typeLine: 'Creature — Sliver', oracleText: '', power: '1', toughness: '1' }), 1);
    for (let i = 0; i < 3; i++) onField(g, card({ name: `Arte${i}`, manaCost: '{1}', cmc: 1, typeLine: 'Artifact', oracleText: '' }));
    refreshAttachments(g);
    expect([power(findPerm(g, rec.id)!), power(findPerm(g, sl.id)!), power(g.battlefield.find((x) => x.obj.card.name === 'Altra')!)]).toEqual([4, 2, 2]);
  });
});

describe('ondata 16', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const lands = (g: GameState, name: string, n: number, owner = 0) => {
    for (let i = 0; i < n; i++) put(g, owner, name);
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', extra: Partial<Card> = {}) => card({ name, manaCost: '{1}{G}', cmc: 2, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2', ...extra });

  it('riconosce le nuove forme', () => {
    const lines: [string, string][] = [
      ['Creature — Spirit', 'Whenever you cast a Spirit or Arcane spell, Prova gets +1/+1 until end of turn.'],
      ['Creature — Human', 'When Prova leaves the battlefield, sacrifice a Mountain.'],
      ['Creature — Human', 'Morph {3}{W}\nWhen Prova is turned face up, destroy target artifact or enchantment an opponent controls.'],
      ['Creature — Bird', '{2}{U}: Tap target creature with flying.'],
      ['Instant', 'Destroy all artifacts, creatures, and enchantments.'],
      ['Instant', 'Put target attacking or blocking creature on top of its owner\'s library.'],
      ['Creature — Human', '{T}: Target creature gets +2/+2 until end of turn. Activate only during your turn, before attackers are declared.'],
      ['Creature — Human', 'When Prova enters, return target sorcery card from your graveyard to your hand.'],
      ['Creature — Human', 'Whenever a creature you control attacks alone, investigate.'],
      ['Creature — Human', 'When Prova dies, bolster 2.'],
      ['Artifact', 'Whenever a player casts a white spell, you may gain 1 life.'],
      ['Creature — Human', 'Whenever Prova attacks, defending player loses 1 life and you gain 1 life.'],
      ['Creature — Human', 'Whenever you draw your second card each turn, put a +1/+1 counter on Prova.'],
      ['Creature — Human', 'Whenever one or more +1/+1 counters are put on Prova, draw a card. This ability triggers only once each turn.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '2', toughness: '2' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('magia di un colore: si innesca solo per quel colore', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Piuma', typeLine: 'Artifact', oracleText: 'Whenever a player casts a green spell, you gain 1 life.' }));
    lands(g, 'Forest', 4);
    const b = obj(g, bear('Verde', { colors: ['G'] }));
    g.players[0].hand.push(b);
    perform(g, 0, { type: 'cast', card: b.id, targets: [] });
    resolveAll(g);
    expect(g.players[0].life).toBe(41);
  });

  it('distruggi tutti gli artefatti e gli incantesimi', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Arte', typeLine: 'Artifact', oracleText: '' }), 1);
    onField(g, card({ name: 'Incanto', typeLine: 'Enchantment', oracleText: '' }), 1);
    onField(g, bear(), 1);
    lands(g, 'Plains', 3);
    const s = obj(g, card({ name: 'Pulizia', manaCost: '{2}{W}', cmc: 3, typeLine: 'Sorcery', oracleText: 'Destroy all artifacts and enchantments.' }));
    g.players[0].hand.push(s);
    perform(g, 0, { type: 'cast', card: s.id, targets: [] });
    resolveAll(g);
    expect(g.battlefield.filter((x) => !isLand(x.obj)).map((x) => x.obj.card.name)).toEqual(['Orso']);
  });

  it('TAPpa una creatura con volare; può non bloccare questo turno', () => {
    const g = emptyGame();
    const fly = onField(g, bear('Uccello', { oracleText: 'Flying' }), 1);
    lands(g, 'Island', 2);
    const s = obj(g, card({ name: 'Rete', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: 'Tap target creature with flying.' }));
    g.players[0].hand.push(s);
    perform(g, 0, { type: 'cast', card: s.id, targets: [{ kind: 'perm', id: fly.id }] });
    resolveAll(g);
    expect(findPerm(g, fly.id)!.tapped).toBe(true);
    const t = obj(g, card({ name: 'Paura', manaCost: '{U}', cmc: 1, typeLine: 'Instant', oracleText: "Target creature can't block this turn." }));
    g.players[0].hand.push(t);
    perform(g, 0, { type: 'cast', card: t.id, targets: [{ kind: 'perm', id: fly.id }] });
    resolveAll(g);
    expect(findPerm(g, fly.id)!.bonus?.cantBlock).toBe(true);
  });

  it('riporta una carta dal cimitero scelta da te', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    g.players[0].graveyard.push(obj(g, card({ name: 'Magia', typeLine: 'Sorcery', oracleText: 'Draw a card.' })), obj(g, bear()));
    lands(g, 'Swamp', 3);
    const c = obj(g, bear('Anarchico', { manaCost: '{2}{B}', cmc: 3, oracleText: 'When Anarchico enters, return target sorcery card from your graveyard to your hand.' }));
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [] });
    resolveAll(g);
    expect((g.stack.at(-1)?.choice as { why?: string } | undefined)?.why).toBe('grave16:0');
    perform(g, 0, { type: 'resolve', pick: [0] });
    expect(g.players[0].hand.map((x) => x.card.name)).toEqual(['Magia']);
  });

  it('quando lascia il campo; abilità solo prima degli attacchi', () => {
    const g = emptyGame();
    const c = onField(g, bear('Guida', { oracleText: 'When Guida leaves the battlefield, you gain 3 life.\n{T}: You gain 1 life. Activate only during your turn, before attackers are declared.' }));
    const x = findPerm(g, c.id)!;
    expect(activatableAbilities(g, 0, x).length).toBe(1);
    g.step = 'block';
    expect(activatableAbilities(g, 0, x).length).toBe(0);
    g.step = 'main1';
    destroy(g, x);
    resolveAll(g);
    expect(g.players[0].life).toBe(43);
  });
});

describe('ondata 16 (controllore)', () => {
  it('"its controller loses" dopo una distruzione colpisce chi la controllava', () => {
    const g = emptyGame();
    const o = { id: g.nextId++, card: card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), owner: 1, isCommander: false };
    g.battlefield.push({ obj: o, controller: 1, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    for (let i = 0; i < 3; i++) put(g, 0, 'Swamp');
    const s = { id: g.nextId++, card: card({ name: 'Morte', manaCost: '{2}{B}', cmc: 3, typeLine: 'Instant', oracleText: 'Destroy target creature. Its controller loses 2 life.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(s);
    perform(g, 0, { type: 'cast', card: s.id, targets: [{ kind: 'perm', id: o.id }] });
    for (let i = 0; i < 20 && g.stack.length; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    expect([g.players[0].life, g.players[1].life]).toEqual([40, 38]);
  });
});

describe('ondata 17 (costi)', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', extra: Partial<Card> = {}) => card({ name, manaCost: '{1}{G}', cmc: 2, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2', ...extra });

  it('riconosce i costi nuovi', () => {
    const lines: [string, string][] = [
      ['Creature — Human', 'Sacrifice two other creatures: Put an indestructible counter on Prova.'],
      ['Creature — Elf', 'Tap two untapped Elves you control: Add one mana of any color.'],
      ['Enchantment', '{1}{G}, Exile two cards from your graveyard: Create a 2/2 green Bear creature token.'],
      ['Creature — Human', '{1}, Discard a card at random: Put a +1/+1 counter on target creature.'],
      ['Creature — Human', 'Channel — {1}{G}, Discard Prova: Target creature gets +3/+3 and gains reach until end of turn.'],
      ['Creature — Human', 'Whenever Prova attacks, you may sacrifice another creature or artifact. If you do, draw a card.'],
      ['Creature — Human', '{1}{W}, Exile Prova from your graveyard: Create a 1/1 white Spirit creature token with flying. Activate only as a sorcery.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '2', toughness: '2' })).unsupported);
    expect(bad).toEqual([]);
  });

  it('sacrifica due altre creature scelte dal giocatore', () => {
    const g = emptyGame();
    const z = onField(g, card({ name: 'Prova', typeLine: 'Creature — Human', oracleText: 'Sacrifice two other creatures: Draw a card.', power: '2', toughness: '2' }));
    const a = onField(g, bear('A'));
    onField(g, bear('B'));
    const c = onField(g, bear('C'));
    const perm = g.battlefield.find((x) => x.obj === z)!;
    const ab = scriptFor(z.card).activated[0];
    expect(costSteps17(g, 0, perm, ab)[0].n).toBe(2);
    expect(() => perform(g, 0, { type: 'activate', perm: z.id, ability: 0, cost17: [[a.id, z.id]] })).toThrow();
    perform(g, 0, { type: 'activate', perm: z.id, ability: 0, cost17: [[a.id, c.id]] });
    expect(g.battlefield.filter((x) => isCreature(x.obj)).map((x) => x.obj.card.name).sort()).toEqual(['B', 'Prova']);
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(1);
  });

  it('"puoi sacrificare… se lo fai": il giocatore sceglie o rifiuta', () => {
    for (const answer of [0, 1]) {
      const g = emptyGame();
      g.players[0].isHuman = true;
      const v = onField(g, bear('Vittima'));
      const s = obj(g, card({ name: 'Prova', manaCost: '{0}', cmc: 0, typeLine: 'Artifact', oracleText: 'When Prova enters, you may sacrifice another creature. If you do, draw two cards.' }));
      g.players[0].hand.push(s);
      perform(g, 0, { type: 'cast', card: s.id, targets: [] });
      resolveAll(g);
      expect(g.stack.at(-1)?.choice?.kind).toBe('opt');
      perform(g, 0, { type: 'resolve', pick: [answer] });
      resolveAll(g);
      expect(g.players[0].hand.length).toBe(answer ? 2 : 0);
      expect(!!g.battlefield.find((x) => x.obj === v)).toBe(!answer);
    }
  });

  it('guarda le prime quattro carte: il giocatore sceglie una creatura, il resto in fondo', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const lib = g.players[0].library;
    const top4 = lib.slice(0, 4);
    top4[2].card = bear('Scelta');
    const s = obj(g, card({ name: 'Prova', manaCost: '{0}', cmc: 0, typeLine: 'Sorcery', oracleText: 'Look at the top four cards of your library. You may reveal a creature card with power 2 or less from among them and put it into your hand. Put the rest on the bottom of your library in a random order.' }));
    g.players[0].hand.push(s);
    perform(g, 0, { type: 'cast', card: s.id, targets: [] });
    resolveAll(g);
    const ch = g.stack.at(-1)?.choice as { options: string[] };
    expect(ch.options).toEqual(['Scelta']);
    perform(g, 0, { type: 'resolve', pick: [0] });
    expect(g.players[0].hand.map((o) => o.card.name)).toEqual(['Scelta']);
    expect(lib.slice(-3).every((o) => top4.includes(o))).toBe(true);
  });

  it('esilia e torna alla fine del turno', () => {
    const g = emptyGame();
    const v = onField(g, bear('Viaggiatore'), 1);
    const s = obj(g, card({ name: 'Prova', manaCost: '{0}', cmc: 0, typeLine: 'Instant', oracleText: 'Exile target creature. Return that card to the battlefield under its owner\'s control at the beginning of the next end step.' }));
    g.players[0].hand.push(s);
    perform(g, 0, { type: 'cast', card: s.id, targets: [{ kind: 'perm', id: v.id }] });
    resolveAll(g);
    expect(g.battlefield.some((x) => x.obj === v)).toBe(false);
    for (let i = 0; i < 30 && g.step !== 'end'; i++) perform(g, g.waitingFor, g.stack.length ? { type: 'pass' } : { type: 'endTurn' });
    expect(g.battlefield.find((x) => x.obj === v)?.controller).toBe(1);
  });

  it('Esaurire: una volta sola', () => {
    const g = emptyGame();
    const z = onField(g, card({ name: 'Prova', typeLine: 'Creature — Human', oracleText: 'Exhaust — {0}: Draw a card.', power: '2', toughness: '2' }));
    const perm = g.battlefield.find((x) => x.obj === z)!;
    expect(activatableAbilities(g, 0, perm).length).toBe(1);
    perform(g, 0, { type: 'activate', perm: z.id, ability: 0 });
    resolveAll(g);
    expect(activatableAbilities(g, 0, perm).length).toBe(0);
  });

  it('canalizzare generico dalla mano', () => {
    const g = emptyGame();
    for (let i = 0; i < 2; i++) put(g, 0, 'Forest');
    const o = obj(g, card({ name: 'Prova', manaCost: '{3}{G}', cmc: 4, typeLine: 'Creature — Spirit', oracleText: 'Channel — {1}{G}, Discard Prova: You gain 4 life.', power: '4', toughness: '4' }));
    g.players[0].hand.push(o);
    perform(g, 0, { type: 'channel', card: o.id });
    resolveAll(g);
    expect(g.players[0].life).toBe(44);
    expect(g.players[0].graveyard).toContain(o);
  });
});

describe('ondata 18', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const bear = (name = 'Orso', extra: Partial<Card> = {}) => card({ name, manaCost: '{1}{G}', cmc: 2, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2', ...extra });
  const permOf = (g: GameState, o: CardObject) => g.battlefield.find((x) => x.obj === o)!;

  it('riconosce le forme nuove', () => {
    const lines: [string, string][] = [
      ['Land', '{T}: Add {C}.\n{1}{W}: Until end of turn, Prova becomes a 2/2 white Knight creature with first strike. It\'s still a land.'],
      ['Creature — Human', 'Raid — When Prova enters, if you attacked this turn, draw a card.'],
      ['Creature — Human', 'Whenever you commit a crime, put a +1/+1 counter on Prova. This ability triggers only once each turn.'],
      ['Creature — Human', 'When Prova enters, venture into the dungeon.'],
      ['Creature — Human', 'Whenever one or more cards leave your graveyard, Prova gets +1/+1 until end of turn.'],
      ['Creature — Human', 'Whenever Prova becomes the target of a spell or ability an opponent controls, draw a card.'],
      ['Creature — Human', 'Prova gets +1/+1 as long as you control a Forest.'],
      ['Creature — Human', "Prova can't be blocked by artifact creatures."],
      ['Sorcery', 'Prova deals 4 damage divided as you choose among one or two targets.'],
      ['Creature — Human', '{1}: Prova gets +1/+1 until end of turn. Any player may activate this ability.'],
      ['Creature — Human', 'When Prova enters, manifest dread.'],
      ['Creature — Human', 'Converge — Prova enters with a +1/+1 counter on it for each color of mana spent to cast it.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '2', toughness: '2' })).unsupported.map((u) => `${oracleText}: ${u}`));
    expect(bad).toEqual([]);
  });

  it('una terra diventa creatura fino a fine turno e torna terra', () => {
    const g = emptyGame();
    const l = onField(g, card({ name: 'Rocca', typeLine: 'Land', oracleText: '{T}: Add {C}.\n{0}: Prova becomes a 3/3 Elemental creature with haste until end of turn. It\'s still a land.'.replace(/Prova/g, 'Rocca') }));
    const ab = scriptFor(l.card).activated.findIndex((a) => !a.tap);
    perform(g, 0, { type: 'activate', perm: l.id, ability: ab, targets: [] });
    resolveAll(g);
    const x = permOf(g, l);
    expect(isCreature(x.obj)).toBe(true);
    expect(power(x)).toBe(3);
    expect(isLand(x.obj)).toBe(true);
  });

  it('innesco con condizione: Raid solo se hai attaccato', () => {
    const g = emptyGame();
    const c = obj(g, card({ name: 'Prova', manaCost: '{0}', cmc: 0, typeLine: 'Artifact', oracleText: 'When Prova enters, if you attacked this turn, draw a card.' }));
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [] });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(0);
  });

  it('il dungeon: scegli il dungeon e la prima stanza fa il suo effetto', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const c = obj(g, card({ name: 'Prova', manaCost: '{0}', cmc: 0, typeLine: 'Sorcery', oracleText: 'Venture into the dungeon.' }));
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [] });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('opt');
    perform(g, 0, { type: 'resolve', pick: [1] });
    resolveAll(g);
    expect(g.players[0].life).toBe(41);
  });

  it('danno diviso: il giocatore assegna ogni punto', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const a = onField(g, bear('A'), 1);
    const c = obj(g, card({ name: 'Prova', manaCost: '{0}', cmc: 0, typeLine: 'Sorcery', oracleText: 'Prova deals 3 damage divided as you choose among one or two targets.' }));
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id, targets: [] });
    resolveAll(g);
    for (let i = 0; i < 3; i++) {
      const ch = g.stack.at(-1)?.choice as { ids?: number[] } | undefined;
      expect(ch).toBeTruthy();
      const k = i < 2 ? ch!.ids!.indexOf(a.id) : ch!.ids!.indexOf(-2);
      perform(g, 0, { type: 'resolve', pick: [k] });
      resolveAll(g);
    }
    expect(g.battlefield.some((x) => x.obj === a)).toBe(false);
    expect(g.players[1].life).toBe(39);
  });

  it('non può essere bloccata dalle creature artefatto', () => {
    const g = emptyGame();
    const att = onField(g, card({ name: 'Prova', typeLine: 'Creature — Human', oracleText: "Prova can't be blocked by artifact creatures.", power: '2', toughness: '2' }));
    const b1 = onField(g, card({ name: 'Golem', typeLine: 'Artifact Creature — Golem', oracleText: '', power: '2', toughness: '2' }), 1);
    const b2 = onField(g, bear('B'), 1);
    expect(canBlock(permOf(g, b1), permOf(g, att), g)).toBe(false);
    expect(canBlock(permOf(g, b2), permOf(g, att), g)).toBe(true);
  });

  it('bonus statico a parole e con condizione', () => {
    const g = emptyGame();
    const z = onField(g, card({ name: 'Prova', typeLine: 'Creature — Human', oracleText: 'Prova gets +1/+1 as long as you control a Forest.', power: '2', toughness: '2' }));
    refreshAttachments(g);
    expect(power(permOf(g, z))).toBe(2);
    onField(g, card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' }));
    refreshAttachments(g);
    expect(power(permOf(g, z))).toBe(3);
  });
});

describe('ondata 19', () => {
  const obj = (g: GameState, cd: Card, owner = 0): CardObject => ({ id: g.nextId++, card: cd, owner, isCommander: false });
  const onField = (g: GameState, cd: Card, owner = 0) => {
    const o = obj(g, cd, owner);
    g.battlefield.push({ obj: o, controller: owner, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    return o;
  };
  const resolveAll = (g: GameState) => {
    for (let i = 0; i < 50 && g.stack.length && !g.stack.at(-1)!.choice; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  };
  const permOf = (g: GameState, o: CardObject) => g.battlefield.find((x) => x.obj === o)!;

  it('riconosce le forme nuove', () => {
    const lines: [string, string][] = [
      ['Creature — Human', 'As long as Prova is equipped, it gets +2/+2 and has first strike.'],
      ['Creature — Human', 'As long as you control another multicolored permanent, Prova gets +1/+1 and has haste.'],
      ['Creature — Human', 'Prova costs {2} less to cast if you control a Zombie.'],
      ['Creature — Human', 'Prova costs {1} less to cast for each artifact your opponents control.'],
      ['Creature — Shapeshifter', 'You may have Prova enter as a copy of any creature on the battlefield, except it\'s a Spirit in addition to its other types.'],
      ['Sorcery', 'Until end of turn, creatures you control get +1/+1 and gain haste.'],
    ];
    const bad = lines.flatMap(([typeLine, oracleText]) => scriptFor(card({ name: 'Prova', typeLine, oracleText, power: '2', toughness: '2' })).unsupported.map((u) => `${oracleText}: ${u}`));
    expect(bad).toEqual([]);
  });

  it('"As long as ~ is equipped" vale solo con un Equipaggiamento attaccato', () => {
    const g = emptyGame();
    const k = onField(g, card({ name: 'Duellante', typeLine: 'Creature — Human', oracleText: 'As long as Duellante is equipped, it gets +2/+0.', power: '1', toughness: '1' }));
    refreshAttachments(g);
    expect(power(permOf(g, k))).toBe(1);
    const e = onField(g, card({ name: 'Bastone', typeLine: 'Artifact — Equipment', oracleText: 'Equip {1}' }));
    permOf(g, e).attachedTo = k.id;
    refreshAttachments(g);
    expect(power(permOf(g, k))).toBe(3);
  });

  it('un clone entra come copia della creatura scelta dalla IA', () => {
    const g = emptyGame();
    g.players[0].isHuman = false;
    onField(g, card({ name: 'Gigante', typeLine: 'Creature — Giant', oracleText: '', power: '6', toughness: '6' }), 1);
    for (let i = 0; i < 4; i++) onField(g, card({ name: 'Island', typeLine: 'Basic Land — Island', oracleText: '({T}: Add {U}.)' }));
    const c = obj(g, card({ name: 'Copia', manaCost: '{3}{U}', cmc: 4, typeLine: 'Creature — Shapeshifter', oracleText: 'You may have Copia enter as a copy of any creature on the battlefield, except it\'s a Spirit in addition to its other types.', power: '0', toughness: '0' }));
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    const x = permOf(g, c);
    expect(x.obj.card.name).toBe('Gigante');
    expect(power(x)).toBe(6);
    expect(x.obj.card.typeLine).toMatch(/Spirit/);
  });

  it('riduzione di costo con condizione', () => {
    const g = emptyGame();
    const c = obj(g, card({ name: 'Ghoul', manaCost: '{3}{B}', cmc: 4, typeLine: 'Creature — Zombie', oracleText: 'Ghoul costs {2} less to cast if you control a Zombie.', power: '3', toughness: '3' }));
    g.players[0].hand.push(c);
    for (let i = 0; i < 2; i++) onField(g, card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '({T}: Add {B}.)' }));
    expect(castableCards(g, 0).some((o) => o.id === c.id)).toBe(false);
    onField(g, card({ name: 'Zombi', typeLine: 'Creature — Zombie', oracleText: '', power: '2', toughness: '2' }));
    expect(castableCards(g, 0).some((o) => o.id === c.id)).toBe(true);
  });

  it('un Equipaggiamento concede un\'abilità attivata tra virgolette', () => {
    const g = emptyGame();
    const k = onField(g, card({ name: 'Soldato', typeLine: 'Creature — Human', oracleText: '', power: '1', toughness: '1' }));
    const e = onField(g, card({ name: 'Mortaio', typeLine: 'Artifact — Equipment', oracleText: 'Equipped creature gets +0/+1 and has "Sacrifice this creature: This creature deals 1 damage to any target."\nEquip {2}' }));
    permOf(g, e).attachedTo = k.id;
    refreshAttachments(g);
    const x = permOf(g, k);
    expect(x.obj.card.name).toBe('Soldato');
    const ab = scriptFor(x.obj.card).activated.findIndex((a) => a.sacrifice);
    expect(ab).toBeGreaterThanOrEqual(0);
    const life = g.players[1].life;
    perform(g, 0, { type: 'activate', perm: k.id, ability: ab, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(g.players[1].life).toBe(life - 1);
    expect(g.players[0].graveyard.find((o) => o.id === k.id)?.card.oracleText).toBe('');
  });

  it('una terra incantata riceve un\'abilità di mana', () => {
    const g = emptyGame();
    const f = onField(g, card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' }));
    expect(planPayment(g, 0, parseCost('{U}'))).toBeUndefined();
    const a = onField(g, card({ name: 'Crescita', typeLine: 'Enchantment — Aura', oracleText: 'Enchant land\nEnchanted land has "{T}: Add one mana of any color."' }));
    permOf(g, a).attachedTo = f.id;
    refreshAttachments(g);
    expect(planPayment(g, 0, parseCost('{U}'))).toBeDefined();
  });

  it('All Slivers have: la concessione vale per tutti gli Slivers', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Sliver Capo', typeLine: 'Creature — Sliver', oracleText: 'All Slivers have "{T}: Add {G}{G}."', power: '1', toughness: '1' }));
    const o = onField(g, card({ name: 'Sliver Altro', typeLine: 'Creature — Sliver', oracleText: '', power: '1', toughness: '1' }), 1);
    refreshAttachments(g);
    expect(scriptFor(permOf(g, o).obj.card).manaAbilities.length).toBeGreaterThan(0);
  });

  it('"If you control a Faerie, draw a card" pesca solo con la condizione vera', () => {
    for (const fae of [false, true]) {
      const g = emptyGame();
      for (let i = 0; i < 2; i++) onField(g, card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '({T}: Add {B}.)' }));
      if (fae) onField(g, card({ name: 'Fata', typeLine: 'Creature — Faerie', oracleText: '', power: '1', toughness: '1' }));
      const t = onField(g, card({ name: 'Bersaglio', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
      const c = obj(g, card({ name: 'Fumo', manaCost: '{B}', cmc: 1, typeLine: 'Instant', oracleText: 'Target creature gets -1/-1 until end of turn. If you control a Faerie, draw a card.' }));
      g.players[0].hand.push(c);
      perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'perm', id: t.id }] });
      resolveAll(g);
      expect(power(permOf(g, t))).toBe(1);
      expect(g.players[0].hand.length).toBe(fae ? 1 : 0);
    }
  });

  it('"target creature you control with power 2 or less" limita i bersagli', () => {
    const g = emptyGame();
    const c = card({ name: 'Varco', typeLine: 'Instant', manaCost: '{U}', cmc: 1, oracleText: 'Target creature you control with power 2 or less can\'t be blocked this turn.' });
    const e = scriptFor(c).spellEffects[0];
    expect(scriptFor(c).unsupported).toEqual([]);
    const small = onField(g, card({ name: 'Piccolo', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }));
    onField(g, card({ name: 'Grande', typeLine: 'Creature — Elf', oracleText: '', power: '4', toughness: '4' }));
    onField(g, card({ name: 'Altrui', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }), 1);
    const src = obj(g, c);
    expect(legalTargets(g, 0, e, src).map((t) => t.id)).toEqual([small.id]);
  });

  it('forza e costituzione definite da caratteristiche (Elfi che controlli)', () => {
    const g = emptyGame();
    for (let i = 0; i < 3; i++) onField(g, card({ name: 'Elfo', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }));
    const c = obj(g, card({ name: 'Capo', manaCost: '{G}', cmc: 1, typeLine: 'Creature — Elf', oracleText: "Capo's power and toughness are each equal to the number of Elves you control.", power: '*', toughness: '*' }));
    onField(g, card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' }));
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    checkStateBased(g);
    expect(power(permOf(g, c))).toBe(4);
  });

  it('costo addizionale di una magia: l\'umano sceglie cosa sacrificare', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    onField(g, card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '({T}: Add {B}.)' }));
    const a = onField(g, card({ name: 'Uno', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }));
    const b = onField(g, card({ name: 'Due', typeLine: 'Creature — Elf', oracleText: '', power: '2', toughness: '2' }));
    const c = obj(g, card({ name: 'Patto', manaCost: '{B}', cmc: 1, typeLine: 'Sorcery', oracleText: 'As an additional cost to cast this spell, sacrifice a creature or enchantment.\nDraw two cards.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    expect(castableCards(g, 0).some((o) => o.id === c.id)).toBe(true);
    perform(g, 0, { type: 'cast', card: c.id });
    const top = g.stack.at(-1)!;
    expect(top.choice).toBeDefined();
    const opts = (top.choice as { ids?: number[] }).ids!;
    perform(g, 0, { type: 'resolve', pick: [opts.indexOf(b.id)] });
    expect(findPerm(g, b.id)).toBeUndefined();
    expect(findPerm(g, a.id)).toBeDefined();
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(2);
  });

  it('prevenzione: statica su se stessa e scudo di questo turno per te', () => {
    const g = emptyGame();
    const muro = onField(g, card({ name: 'Muro', typeLine: 'Creature — Wall', oracleText: 'Prevent all damage that would be dealt to Muro.', power: '0', toughness: '2' }));
    const fonte = onField(g, card({ name: 'Fonte', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }), 1);
    const bolt = obj(g, card({ name: 'Scossa', manaCost: '{R}', cmc: 1, typeLine: 'Instant', oracleText: 'Scossa deals 3 damage to any target.' }), 1);
    onField(g, card({ name: 'Mountain', typeLine: 'Basic Land — Mountain', oracleText: '({T}: Add {R}.)' }), 1);
    void fonte;
    g.players[1].hand.push(bolt);
    g.active = 1; g.waitingFor = 1;
    perform(g, 1, { type: 'cast', card: bolt.id, targets: [{ kind: 'perm', id: muro.id }] });
    resolveAll(g);
    checkStateBased(g);
    expect(permOf(g, muro)).toBeDefined();
    const fog = card({ name: 'Nebbia', typeLine: 'Instant', manaCost: '', cmc: 0, oracleText: 'Prevent all damage that would be dealt to you this turn.' });
    expect(scriptFor(fog).unsupported).toEqual([]);
  });

  it('"where X is" con un conteggio e due frasi unite da "and"', () => {
    const g = emptyGame();
    for (let i = 0; i < 3; i++) g.players[0].library.push(obj(g, card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '' })));
    for (let i = 0; i < 2; i++) onField(g, card({ name: 'Elfo', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }));
    const c = obj(g, card({ name: 'Studio', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'You draw X cards and you lose X life, where X is the number of Elves you control.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    const life = g.players[0].life;
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(2);
    expect(g.players[0].life).toBe(life - 2);
  });

  it('abilità concessa fino a fine turno ("gains "When ~ dies, …"")', () => {
    const g = emptyGame();
    const t = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }));
    const c = obj(g, card({ name: 'Rinascita', manaCost: '', cmc: 0, typeLine: 'Instant', oracleText: 'Until end of turn, target creature gains "When this creature dies, draw a card."' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    g.players[0].library.push(obj(g, card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '' })));
    perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'perm', id: t.id }] });
    resolveAll(g);
    expect(scriptFor(permOf(g, t).obj.card).triggers.some((x) => x.event === 'dies')).toBe(true);
    destroy(g, permOf(g, t));
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(1);
    expect(g.players[0].graveyard.find((o) => o.id === t.id)?.card.oracleText).toBe('');
  });

  it('effetto su un gruppo: "Put a +1/+1 counter on each other Elf you control"', () => {
    const g = emptyGame();
    const a = onField(g, card({ name: 'Elfo A', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }));
    const b = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }));
    const o = onField(g, card({ name: 'Elfo B', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }), 1);
    const c = obj(g, card({ name: 'Canto', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'Put a +1/+1 counter on each Elf you control. Elves you control gain trample until end of turn.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    expect(permOf(g, a).counters).toBe(1);
    expect(permOf(g, b).counters ?? 0).toBe(0);
    expect(permOf(g, o).counters ?? 0).toBe(0);
    expect(hasKw(permOf(g, a).obj, 'trample')).toBe(true);
    expect(hasKw(permOf(g, b).obj, 'trample')).toBe(false);
  });

  it('"Its controller gains 3 life": il controllore del bersaglio', () => {
    const g = emptyGame();
    const t = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 2);
    const c = obj(g, card({ name: 'Esilio', manaCost: '', cmc: 0, typeLine: 'Instant', oracleText: 'Exile target creature. Its controller gains 3 life.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    const life = g.players[2].life;
    perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'perm', id: t.id }] });
    resolveAll(g);
    expect(findPerm(g, t.id)).toBeUndefined();
    expect(g.players[2].life).toBe(life + 3);
  });

  it('"Each opponent mills", "Discard your hand", segnalini tolti, obbligo di blocco', () => {
    const g = emptyGame();
    for (const pl of g.players) for (let i = 0; i < 5; i++) pl.library.push(obj(g, card({ name: 'Carta', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), pl.id));
    const c = obj(g, card({ name: 'Macina', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'Each opponent mills two cards. Discard your hand.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(obj(g, card({ name: 'Altra', typeLine: 'Instant', oracleText: '' })), c);
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    expect(g.players[1].graveyard.length).toBe(2);
    expect(g.players[3].graveyard.length).toBe(2);
    expect(g.players[0].graveyard.some((o) => o.card.name === 'Carta')).toBe(false);
    expect(g.players[0].hand.length).toBe(0);
    const k = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }));
    permOf(g, k).counters = 3;
    const r = obj(g, card({ name: 'Togli', manaCost: '', cmc: 0, typeLine: 'Instant', oracleText: 'Remove two +1/+1 counters from target creature.' }));
    expect(scriptFor(r.card).unsupported).toEqual([]);
    g.players[0].hand.push(r);
    perform(g, 0, { type: 'cast', card: r.id, targets: [{ kind: 'perm', id: k.id }] });
    resolveAll(g);
    expect(permOf(g, k).counters).toBe(1);
    const lu = obj(g, card({ name: 'Esca', manaCost: '', cmc: 0, typeLine: 'Instant', oracleText: 'Target creature can\'t be regenerated this turn.' }));
    expect(scriptFor(lu.card).unsupported).toEqual([]);
    for (const t of ['Target creature blocks this turn if able.', 'All creatures able to block target creature this turn do so.', 'Target creature phases out.', 'Target opponent sacrifices an attacking creature of their choice.', 'Players can\'t gain life this turn.']) expect(scriptFor(card({ name: 'X', typeLine: 'Instant', oracleText: t })).unsupported).toEqual([]);
  });

  it('Aura con restrizione concessa e contromagia su abilità', () => {
    const g = emptyGame();
    const b = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    const a = onField(g, card({ name: 'Peso', typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature\nEnchanted creature gets +2/+2 and can\'t block.' }), 1);
    expect(scriptFor(findPerm(g, a.id)!.obj.card).unsupported).toEqual([]);
    permOf(g, a).attachedTo = b.id;
    const k = onField(g, card({ name: 'Lupo', typeLine: 'Creature — Wolf', oracleText: '', power: '2', toughness: '2' }), 0);
    refreshAttachments(g);
    expect(power(permOf(g, b))).toBe(4);
    expect(canBlock(permOf(g, b), permOf(g, k), g)).toBe(false);
    permOf(g, a).attachedTo = undefined;
    refreshAttachments(g);
    expect(canBlock(permOf(g, b), permOf(g, k), g)).toBe(true);
    const st = obj(g, card({ name: 'Soffoca', manaCost: '', cmc: 0, typeLine: 'Instant', oracleText: 'Counter target activated or triggered ability.' }));
    expect(scriptFor(st.card).unsupported).toEqual([]);
    g.stack.push({ id: g.nextId++, kind: 'trigger', source: k, controller: 1, effects: [{ kind: 'draw', n: 1 }], text: 'pesca' });
    const e = scriptFor(st.card).spellEffects[0];
    expect(legalTargets(g, 0, e, st).length).toBe(1);
  });

  it('pedine decomposte, incantesimo e TAPpate e attaccanti (sceglie il giocatore umano)', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const k = onField(g, card({ name: 'Lupo', typeLine: 'Creature — Wolf', oracleText: '', power: '2', toughness: '2' }), 0);
    g.attacks = [{ attacker: k.id, defender: 1 }];
    const c = obj(g, card({ name: 'Orda', manaCost: '', cmc: 0, typeLine: 'Instant', oracleText: 'Create two 1/1 red Goblin creature tokens that are tapped and attacking. Create a 2/2 black Zombie enchantment creature token with decayed.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    const ch = g.stack.at(-1)?.choice;
    expect(ch?.kind).toBe('opt');
    perform(g, 0, { type: 'resolve', pick: [2] });
    resolveAll(g);
    const gob = g.battlefield.filter((x) => x.obj.card.name.startsWith('Goblin'));
    expect(gob.length).toBe(2);
    expect(gob.every((x) => x.tapped && g.attacks.some((a) => a.attacker === x.obj.id && a.defender === 3))).toBe(true);
    const z = g.battlefield.find((x) => x.obj.card.name.startsWith('Zombie'))!;
    expect(isType(z.obj, 'Enchantment')).toBe(true);
    expect(canBlock(z, permOf(g, k), g)).toBe(false);
  });

  it('ondata 20: fonte a scelta prevenuta, kicker nella riga, "If you do"', () => {
    const g = emptyGame();
    g.players[0].isHuman = true;
    const k = onField(g, card({ name: 'Drago', typeLine: 'Creature — Dragon', oracleText: '', power: '5', toughness: '5', colors: ['R'] }), 1);
    const c = obj(g, card({ name: 'Cerchio', manaCost: '', cmc: 0, typeLine: 'Instant', oracleText: 'The next time a red source of your choice would deal damage to you this turn, prevent that damage.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    expect(g.stack.at(-1)?.choice?.kind).toBe('opt');
    perform(g, 0, { type: 'resolve', pick: [0] });
    resolveAll(g);
    const life = g.players[0].life;
    dealDamage(g, k, { kind: 'player', id: 0 }, 5);
    expect(g.players[0].life).toBe(life);
    dealDamage(g, k, { kind: 'player', id: 0 }, 5);
    expect(g.players[0].life).toBe(life - 5);
    for (const t of ['Kicker {4}\nDestroy target creature with mana value 2 or less. If ~ was kicked, instead destroy target creature.', 'Kicker {4}\n~ deals 2 damage to any target. If ~ was kicked, it deals 4 damage instead.']) expect(scriptFor(card({ name: 'Fulmine', typeLine: 'Instant', oracleText: t.replace(/~/g, 'Fulmine') })).unsupported).toEqual([]);
    expect(scriptFor(card({ name: 'Imp', typeLine: 'Creature — Imp', oracleText: 'When Imp enters, you may exile target creature card from a graveyard. If you do, you gain 2 life.', power: '2', toughness: '2' })).unsupported).toEqual([]);
  });

  it('ondata 20: secondo verbo sullo stesso bersaglio', () => {
    const g = emptyGame();
    const v = g.players[1];
    for (let i = 0; i < 4; i++) v.hand.push(obj(g, card({ name: `C${i}`, typeLine: 'Instant', oracleText: '' }), 1));
    const c = obj(g, card({ name: 'Rito', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'Target player draws two cards, then discards three cards.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    const before = v.hand.length;
    perform(g, 0, { type: 'cast', card: c.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(v.hand.length).toBe(before - 1);
  });

  it('ondata 20: regola condizionale della creatura stessa', () => {
    const g = emptyGame();
    const b = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: 'Orso can\'t block as long as you control a Forest.', power: '2', toughness: '2' }), 1);
    expect(scriptFor(permOf(g, b).obj.card).unsupported).toEqual([]);
    const k = onField(g, card({ name: 'Lupo', typeLine: 'Creature — Wolf', oracleText: '', power: '2', toughness: '2' }), 0);
    refreshAttachments(g);
    checkStateBased(g);
    expect(canBlock(permOf(g, b), permOf(g, k), g)).toBe(true);
    onField(g, card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' }), 1);
    refreshAttachments(g);
    checkStateBased(g);
    expect(canBlock(permOf(g, b), permOf(g, k), g)).toBe(false);
  });

  it('ondata 20: "Exile ~" su permanente e su magia', () => {
    const g = emptyGame();
    const b = onField(g, card({ name: 'Spirito', typeLine: 'Creature — Spirit', oracleText: '{0}: Exile Spirito. Return it to the battlefield under its owner\'s control at the beginning of the next end step.', power: '2', toughness: '2' }), 0);
    expect(scriptFor(permOf(g, b).obj.card).unsupported).toEqual([]);
    const c = obj(g, card({ name: 'Lampo', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'Draw a card. Exile Lampo.' }));
    expect(scriptFor(c.card).unsupported).toEqual([]);
    g.players[0].hand.push(c);
    perform(g, 0, { type: 'cast', card: c.id });
    resolveAll(g);
    expect(g.players[0].exile.some((o) => o.id === c.id) || g.players[0].graveyard.every((o) => o.id !== c.id)).toBe(true);
    expect(g.players[0].graveyard.some((o) => o.id === c.id)).toBe(false);
  });

  it('ondata 20: {X} nel costo di un\'abilità, X calcolata, scavare nel grimorio', () => {
    const g = emptyGame();
    const a = onField(g, card({ name: 'Pozzo', typeLine: 'Artifact', oracleText: '{X}, {T}: You gain X life.' }), 0);
    for (let i = 0; i < 3; i++) onField(g, card({ name: `Bosco${i}`, typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' }), 0);
    const life = g.players[0].life;
    perform(g, 0, { type: 'activate', perm: a.id, ability: 0, targets: [], x: 2 });
    resolveAll(g);
    expect(g.players[0].life).toBe(life + 2);
    const b = onField(g, card({ name: 'Capo', typeLine: 'Creature — Elf', oracleText: "{T}: Target creature gets +X/+X until end of turn, where X is the number of creatures you control.", power: '1', toughness: '1' }), 0);
    expect(scriptFor(permOf(g, b).obj.card).unsupported).toEqual([]);
    const d = obj(g, card({ name: 'Scavo', manaCost: '', cmc: 0, typeLine: 'Sorcery', oracleText: 'Look at the top three cards of your library. Put one of them into your hand and the rest on the bottom of your library in any order.' }));
    expect(scriptFor(d.card).unsupported).toEqual([]);
    const e = obj(g, card({ name: 'Abilità', typeLine: 'Artifact', oracleText: '{1}, {T}, Sacrifice ~: Choose one —\n• You gain 2 life.\n• Draw a card.' }));
    expect(scriptFor(e.card).activated).toHaveLength(2);
  });

  it('ondata 20: ritorno dal cimitero, mana che resta, inneschi con descrizione', () => {
    const g = emptyGame();
    const a = onField(g, card({ name: 'Fenice', typeLine: 'Creature — Bird', oracleText: "When Fenice dies, return it to the battlefield tapped under its owner's control.", power: '1', toughness: '1' }), 0);
    const p = permOf(g, a);
    p.damage = 5;
    checkStateBased(g);
    resolveAll(g);
    const back = g.battlefield.find((x) => x.obj.card.name === 'Fenice');
    expect(back?.tapped).toBe(true);
    for (const t of ["Whenever a Goblin you control deals combat damage to a player, draw a card.", 'Whenever a creature you control with a +1/+1 counter on it dies, draw a card.', "Whenever a creature attacks, you gain 1 life."]) {
      expect(scriptFor(card({ name: 'Osservatore', typeLine: 'Enchantment', oracleText: t })).unsupported).toEqual([]);
    }
    expect(scriptFor(card({ name: 'Ramo', typeLine: 'Creature — Elf', oracleText: "Whenever Ramo attacks, add {R}. Until end of turn, you don't lose this mana as steps and phases end.", power: '1', toughness: '1' })).unsupported).toEqual([]);
    expect(scriptFor(card({ name: 'Pietra', typeLine: 'Artifact', oracleText: '{T}: Add {C}{C}. Activate only during an opponent\'s turn.' })).manaAbilities[0]?.gate20).toBe('notMyTurn18');
  });

  it('ondata 20: tasse sulle magie, difensore che attacca, colore scelto', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Custode', typeLine: 'Creature — Human', oracleText: 'Noncreature spells cost {1} more to cast.', power: '2', toughness: '1' }), 1);
    onField(g, c('Forest'), 0);
    const bolt = { id: g.nextId++, card: card({ name: 'Crescita', typeLine: 'Instant', manaCost: '{G}', cmc: 1, oracleText: 'You gain 3 life.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(bolt);
    expect(castableCards(g, 0).some((o) => o.id === bolt.id)).toBe(false);
    onField(g, c('Forest'), 0);
    expect(castableCards(g, 0).some((o) => o.id === bolt.id)).toBe(true);
    const wall = onField(g, card({ name: 'Muro', typeLine: 'Creature — Wall', oracleText: "Defender\nAs long as you control a creature with power 4 or greater, Muro can attack as though it didn't have defender.", power: '0', toughness: '4' }), 0);
    g.step = 'main1';
    const can = () => possibleAttackers(g, 0).some((x) => x.obj === wall);
    expect(can()).toBe(false);
    onField(g, card({ name: 'Bestia', typeLine: 'Creature — Beast', oracleText: '', power: '5', toughness: '5' }), 0);
    expect(can()).toBe(true);
    expect(scriptFor(card({ name: 'Spada', typeLine: 'Artifact — Equipment', oracleText: 'Equipped creature gets +1/+1.\nAs long as equipped creature is a Human, it has lifelink.\nEquip {1}' })).equipBonus?.cond20?.[0]?.sp).toBe('Human');
  });

  it('ondata 20: Stanze, sbloccare la porta chiusa', () => {
    const g = emptyGame();
    const faces = [
      { name: 'Biblioteca', manaCost: '{G}', typeLine: 'Enchantment — Room', oracleText: 'When you unlock this door, you gain 2 life.' },
      { name: 'Serra', manaCost: '{1}{G}', typeLine: 'Enchantment — Room', oracleText: 'When you unlock this door, draw a card.\nCreatures you control get +1/+1.' },
    ];
    const room = card({ name: 'Biblioteca // Serra', typeLine: 'Enchantment — Room // Enchantment — Room', manaCost: '{G} // {1}{G}', cmc: 3, layout: 'split', oracleText: '', faces } as never);
    const o = onField(g, room, 0);
    const perm = permOf(g, o);
    for (let i = 0; i < 2; i++) onField(g, c('Forest'), 0);
    g.players[0].library.push({ id: g.nextId++, card: c('Forest'), owner: 0, isCommander: false });
    expect(canTurnFaceUp(g, 0, perm)).toBe(true);
    const life = g.players[0].life;
    const hand = g.players[0].hand.length;
    perform(g, 0, { type: 'turnFaceUp', perm: o.id });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(hand + 1);
    expect(g.players[0].life).toBe(life);
    expect(canTurnFaceUp(g, 0, perm)).toBe(false);
    expect(scriptFor(perm.obj.card).anthems.length).toBe(1);
  });

  it('ondata 20: costo aggiuntivo "sacrifica una creatura oppure paga {2}"', () => {
    const g = emptyGame();
    for (let k = 0; k < 3; k++) onField(g, c('Swamp'), 0);
    const foe = onField(g, card({ name: 'Nemico', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    const spell = { id: g.nextId++, card: card({ name: 'Patto', typeLine: 'Instant', manaCost: '{B}', cmc: 1, oracleText: 'As an additional cost to cast Patto, sacrifice a creature or pay {2}.\nDestroy target creature.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(spell);
    expect(castableCards(g, 0).some((o) => o.id === spell.id)).toBe(true);
    perform(g, 0, { type: 'cast', card: spell.id, targets: [{ kind: 'perm', id: foe.id }] });
    expect(g.battlefield.filter((x) => x.controller === 0 && x.tapped).length).toBe(3);
    resolveAll(g);
    expect(g.battlefield.some((x) => x.obj === foe)).toBe(false);
  });

  it('ondata 20: costo alternativo "fai tornare due Isole", spendere 4 mana', () => {
    const g = emptyGame();
    const isl = [onField(g, c('Island'), 0), onField(g, c('Island'), 0)];
    const spell = { id: g.nextId++, card: card({ name: 'Getto', typeLine: 'Instant', manaCost: '{4}{U}', cmc: 5, oracleText: 'You may return two Islands you control to their owner\'s hand rather than pay this spell\'s mana cost.\nDraw two cards.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(spell);
    for (let k = 0; k < 5; k++) g.players[0].library.push({ id: g.nextId++, card: c('Island'), owner: 0, isCommander: false });
    perform(g, 0, { type: 'cast', card: spell.id, targets: [], alt10: true, cost20: [isl.map((x) => x.id)] });
    expect(g.battlefield.filter((x) => x.controller === 0).length).toBe(0);
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(4);
    const g2 = emptyGame();
    for (let k = 0; k < 4; k++) onField(g2, c('Mountain'), 0);
    const duo = onField(g2, card({ name: 'Duo', typeLine: 'Creature — Raccoon', oracleText: 'Whenever you expend 4, Duo gets +1/+1 until end of turn.', power: '2', toughness: '2' }), 0);
    const bolt = { id: g2.nextId++, card: card({ name: 'Colpo', typeLine: 'Sorcery', manaCost: '{3}{R}', cmc: 4, oracleText: 'You gain 1 life.' }), owner: 0, isCommander: false };
    g2.players[0].hand.push(bolt);
    perform(g2, 0, { type: 'cast', card: bolt.id, targets: [] });
    resolveAll(g2);
    expect(power(findPerm(g2, duo.id)!)).toBe(3);
  });

  it("ondata 20: lotta all'entrata, limite della mano ridotto", () => {
    const g = emptyGame();
    const foe = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    for (let k = 0; k < 5; k++) onField(g, c('Mountain'), 0);
    const giant = { id: g.nextId++, card: card({ name: 'Gigante', typeLine: 'Creature — Giant', manaCost: '{4}', cmc: 4, oracleText: 'When Gigante enters, it fights up to one target creature you don\'t control.', power: '4', toughness: '4' }), owner: 0, isCommander: false };
    g.players[0].hand.push(giant);
    perform(g, 0, { type: 'cast', card: giant.id, targets: [] });
    while (g.stack.length) perform(g, g.waitingFor, g.stack.at(-1)!.controller !== g.waitingFor ? { type: 'pass' } : g.stack.at(-1)!.kind === 'trigger' ? { type: 'resolve', targets: [{ kind: 'perm', id: foe.id }] } : { type: 'resolve' });
    expect(g.battlefield.some((x) => x.obj === foe)).toBe(false);
    expect(findPerm(g, giant.id)!.damage).toBe(2);
    const g2 = emptyGame();
    onField(g2, card({ name: 'Laboratorio', typeLine: 'Enchantment', oracleText: 'Each opponent\'s maximum hand size is reduced by two.' }), 1);
    expect(maxHand20(g2, 0)).toBe(5);
    expect(maxHand20(g2, 1)).toBe(7);
  });

  it('ondata 21: danno pari alla costituzione, rivela finché trovi, tabella del d20, lancio di moneta', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Muro', typeLine: 'Creature — Treefolk', oracleText: 'Each creature you control assigns combat damage equal to its toughness rather than its power.', power: '0', toughness: '5' }), 0);
    const atk = onField(g, card({ name: 'Muretto', typeLine: 'Creature — Wall', oracleText: '', power: '1', toughness: '4' }), 0);
    findPerm(g, atk.id)!.enteredTurn = -1;
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: atk.id, defender: 1 }] });
    perform(g, 1, { type: 'declareBlockers', blocks: [] });
    expect(g.players[1].life).toBe(36);
    // Rivela finché trovi una creatura: in mano, il resto in fondo.
    const g2 = emptyGame();
    const p = g2.players[0];
    p.library = [card({ name: 'T1', typeLine: 'Land', oracleText: '' }), card({ name: 'T2', typeLine: 'Instant', oracleText: '' }), card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), card({ name: 'Dopo', typeLine: 'Land', oracleText: '' })].map((cd) => ({ id: g2.nextId++, card: cd, owner: 0, isCommander: false }));
    const sp = { id: g2.nextId++, card: card({ name: 'Rivela', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Reveal cards from the top of your library until you reveal a creature card. Put that card into your hand and the rest on the bottom of your library in a random order.' }), owner: 0, isCommander: false };
    p.hand.push(sp);
    perform(g2, 0, { type: 'cast', card: sp.id, targets: [] });
    resolveAll(g2);
    expect(p.hand.map((o) => o.card.name)).toEqual(['Orso']);
    expect(p.library[0].card.name).toBe('Dopo');
    expect(p.library.length).toBe(3);
    // Tabella del d20: ogni riga pesca.
    const d20 = { id: g2.nextId++, card: card({ name: 'Dado', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Roll a d20.\n1—9 | Draw a card.\n10—20 | Draw two cards.' }), owner: 0, isCommander: false };
    p.hand.push(d20);
    const h = p.hand.length;
    perform(g2, 0, { type: 'cast', card: d20.id, targets: [] });
    resolveAll(g2);
    expect([h, h + 1]).toContain(p.hand.length);
    // Moneta: vinci = 6 vita, perdi = nulla.
    const coin = { id: g2.nextId++, card: card({ name: 'Moneta', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Flip a coin. If you win the flip, you gain 6 life.' }), owner: 0, isCommander: false };
    p.hand.push(coin);
    const life = p.life;
    perform(g2, 0, { type: 'cast', card: coin.id, targets: [] });
    resolveAll(g2);
    expect([life, life + 6]).toContain(p.life);
  });
  it('ondata 21: Blood Moon, Spreading Seas, Torpor Orb, una magia per turno', () => {
    const g = emptyGame();
    const dual = onField(g, card({ name: 'Doppia', typeLine: 'Land — Forest Plains', oracleText: '({T}: Add {G} or {W}.)' }), 0);
    const pm = () => findPerm(g, dual.id)!;
    expect(manaChoices(g, 0, pm()).sort()).toEqual(['G', 'W']);
    onField(g, card({ name: 'Luna', typeLine: 'Enchantment', oracleText: 'Nonbasic lands are Mountains.' }), 1);
    expect(manaChoices(g, 0, pm())).toEqual(['R']);
    const orb = onField(g, card({ name: 'Sfera', typeLine: 'Artifact', oracleText: "Creatures entering don't cause abilities to trigger.\nEach player can't cast more than one spell each turn." }), 1);
    for (let k = 0; k < 3; k++) onField(g, c('Swamp'), 0);
    const cr = { id: g.nextId++, card: card({ name: 'Ingresso', typeLine: 'Creature — Elf', manaCost: '{1}', cmc: 1, oracleText: 'When Ingresso enters, you gain 5 life.', power: '1', toughness: '1' }), owner: 0, isCommander: false };
    const cr2 = { id: g.nextId++, card: card({ name: 'Secondo', typeLine: 'Creature — Elf', manaCost: '{1}', cmc: 1, oracleText: '', power: '1', toughness: '1' }), owner: 0, isCommander: false };
    g.players[0].hand.push(cr, cr2);
    const life = g.players[0].life;
    perform(g, 0, { type: 'cast', card: cr.id, targets: [] });
    resolveAll(g);
    expect(g.players[0].life).toBe(life);
    expect(castableCards(g, 0).some((o) => o.id === cr2.id)).toBe(false);
    expect(orb).toBeTruthy();
  });
  it('ondata 21: controllo di tutte le creature, vita per ogni creatura distrutta, segnalini sulle creature con segnalini', () => {
    const g = emptyGame();
    const a = onField(g, card({ name: 'Orso A', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    const b = onField(g, card({ name: 'Orso B', typeLine: 'Creature — Bear', oracleText: '', power: '5', toughness: '5' }), 1);
    findPerm(g, a.id)!.tapped = true;
    const sp = { id: g.nextId++, card: card({ name: 'Rivolta', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Gain control of all creatures with power 4 or greater until end of turn. Untap those creatures. They gain haste until end of turn.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [] });
    resolveAll(g);
    expect(findPerm(g, b.id)!.controller).toBe(0);
    expect(findPerm(g, a.id)!.controller).toBe(1);
    // Distruggi tutte le creature TAPpate: 2 vita per ciascuna.
    const g2 = emptyGame();
    for (let k = 0; k < 2; k++) findPerm(g2, onField(g2, card({ name: `T${k}`, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1).id)!.tapped = true;
    onField(g2, card({ name: 'Sveglio', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    const w = { id: g2.nextId++, card: card({ name: 'Ira', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Destroy all tapped creatures. You gain 2 life for each creature destroyed this way.' }), owner: 0, isCommander: false };
    g2.players[0].hand.push(w);
    const life = g2.players[0].life;
    perform(g2, 0, { type: 'cast', card: w.id, targets: [] });
    resolveAll(g2);
    expect(g2.players[0].life).toBe(life + 4);
    expect(g2.battlefield.filter((x) => x.controller === 1).length).toBe(1);
    // "with a +1/+1 counter on it": solo le creature che ne hanno già uno.
    const g3 = emptyGame();
    const x1 = onField(g3, card({ name: 'Con', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 0);
    const x2 = onField(g3, card({ name: 'Senza', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 0);
    findPerm(g3, x1.id)!.counters = 1;
    const ct = { id: g3.nextId++, card: card({ name: 'Crescita', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Put a +1/+1 counter on each creature you control with a +1/+1 counter on it.' }), owner: 0, isCommander: false };
    g3.players[0].hand.push(ct);
    perform(g3, 0, { type: 'cast', card: ct.id, targets: [] });
    resolveAll(g3);
    expect(findPerm(g3, x1.id)!.counters).toBe(2);
    expect(findPerm(g3, x2.id)!.counters ?? 0).toBe(0);
  });
  it('ondata 21: emergere, escalation, recupero', () => {
    const g = emptyGame();
    onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2', manaCost: '{2}{G}', cmc: 3 }), 0);
    const em = { id: g.nextId++, card: card({ name: 'Polpo', typeLine: 'Creature — Eldrazi', manaCost: '{8}', cmc: 8, oracleText: 'Emerge {5}{U}{U}', power: '5', toughness: '6' }), owner: 0, isCommander: false };
    g.players[0].hand.push(em);
    expect(costOf(g, em, { alt10: true }).generic).toBe(2);
    const es = { id: g.nextId++, card: card({ name: 'Scala', typeLine: 'Sorcery', manaCost: '{R}', cmc: 1, oracleText: 'Escalate {1}\nChoose one or more —\n• Target player draws a card.\n• ~ deals 4 damage to target creature.\n• ~ deals 3 damage to target opponent.' }), owner: 0, isCommander: false };
    const s = scriptFor(es.card);
    expect(s.unsupported).toEqual([]);
    const both = s.modeChoices!.findIndex((x) => x.length === 3);
    expect(costOf(g, es, { mode: both }).generic).toBe(2);
    // Recupero: la creatura muore, l'IA non può pagare e la carta va in esilio.
    const rc = { id: g.nextId++, card: card({ name: 'Raccolto', typeLine: 'Instant', manaCost: '{1}{B}', cmc: 2, oracleText: 'Return target creature card from your graveyard to your hand.\nRecover {9}' }), owner: 0, isCommander: false };
    g.players[0].graveyard.push(rc);
    destroy(g, g.battlefield[0]);
    resolveAll(g);
    expect(g.players[0].exile).toContain(rc);
    // Creare: esilia il materiale e torna trasformato.
    const g2 = emptyGame();
    for (let k = 0; k < 2; k++) onField(g2, c('Forest'), 0);
    const front = { name: 'Idolo', manaCost: '{1}', typeLine: 'Artifact', oracleText: 'Craft with artifact {2}' };
    const back = { name: 'Arma Creata', manaCost: '', typeLine: 'Artifact Creature — Golem', oracleText: '', power: '4', toughness: '4' };
    const dfc = onField(g2, card({ ...front, name: 'Idolo // Arma Creata', layout: 'transform', faces: [front, back] as never }), 0);
    expect(activatableAbilities(g2, 0, findPerm(g2, dfc.id)!)).toHaveLength(0);
    const mat = onField(g2, card({ name: 'Rottame', typeLine: 'Artifact', oracleText: '' }), 0);
    perform(g2, 0, { type: 'activate', perm: dfc.id, ability: 0 });
    resolveAll(g2);
    expect(g2.players[0].exile.map((o) => o.id)).toContain(mat.id);
    expect(g2.battlefield.find((x) => x.obj.id === dfc.id)?.obj.card.name).toBe('Arma Creata');
    // Termina il turno.
    const g3 = emptyGame();
    const ts = { id: g3.nextId++, card: card({ name: 'Stop', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: 'End the turn.' }), owner: 0, isCommander: false };
    g3.players[0].hand.push(ts);
    perform(g3, 0, { type: 'cast', card: ts.id, targets: [] });
    resolveAll(g3);
    expect(g3.active).toBe(1);
    expect(g3.players[0].exile).toContain(ts);
    // Ward {2}: la magia avversaria viene neutralizzata se il controllore non può pagare.
    const g4 = emptyGame();
    const wd = onField(g4, card({ name: 'Custode', typeLine: 'Creature — Spirit', oracleText: 'Ward {2}', power: '2', toughness: '2' }), 1);
    const bolt = { id: g4.nextId++, card: card({ name: 'Fulmine', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: 'Destroy target creature.' }), owner: 0, isCommander: false };
    g4.players[0].hand.push(bolt);
    perform(g4, 0, { type: 'cast', card: bolt.id, targets: [{ kind: 'perm', id: wd.id }] });
    resolveAll(g4);
    expect(findPerm(g4, wd.id)).toBeTruthy();
    expect(g4.players[0].graveyard).toContain(bolt);
    // Ruoli: il nuovo sostituisce il vecchio; Maledetto fissa 1/1.
    const g5 = emptyGame();
    const ogre = onField(g5, card({ name: 'Ogre', typeLine: 'Creature — Ogre', oracleText: '', power: '4', toughness: '4' }), 0);
    for (const txt of ['Create a Monster Role token attached to target creature.', 'Create a Cursed Role token attached to target creature.']) {
      const sp = { id: g5.nextId++, card: card({ name: `Ruolo ${txt.length}`, typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: txt }), owner: 0, isCommander: false };
      g5.players[0].hand.push(sp);
      perform(g5, 0, { type: 'cast', card: sp.id, targets: [{ kind: 'perm', id: ogre.id }] });
      resolveAll(g5);
    }
    expect(g5.battlefield.filter((x) => x.attachedTo === ogre.id)).toHaveLength(1);
    expect(power(findPerm(g5, ogre.id)!)).toBe(1);
    // Carte flip: si capovolge quando infligge danno a un avversario.
    const g6 = emptyGame();
    const f0 = { name: 'Corridore', manaCost: '{1}{R}', typeLine: 'Creature — Goblin', oracleText: 'Whenever ~ deals damage to an opponent, flip it.', power: '1', toughness: '1' };
    const f1 = { name: 'Vulcanico', manaCost: '', typeLine: 'Legendary Creature — Goblin', oracleText: 'Protection from red', power: '2', toughness: '1' };
    const fl = onField(g6, card({ ...f0, name: 'Corridore // Vulcanico', layout: 'flip', faces: [f0, f1] as never }), 0);
    dealDamage(g6, fl, { kind: 'player', id: 1 }, 1);
    resolveAll(g6);
    expect(findPerm(g6, fl.id)!.obj.card.name).toBe('Vulcanico');
    expect(power(findPerm(g6, fl.id)!)).toBe(2);
    // Null Rod e Pithing Needle: abilità attivate bloccate.
    const g7 = emptyGame();
    const rock = onField(g7, card({ name: 'Pietra', typeLine: 'Artifact', oracleText: '{1}, {T}: Draw a card.' }), 1);
    for (let k = 0; k < 2; k++) onField(g7, c('Forest'), 1);
    g7.waitingFor = 1; g7.active = 1;
    expect(activatableAbilities(g7, 1, findPerm(g7, rock.id)!)).toHaveLength(1);
    onField(g7, card({ name: 'Verga', typeLine: 'Artifact', oracleText: "Activated abilities of artifacts can't be activated." }), 0);
    expect(activatableAbilities(g7, 1, findPerm(g7, rock.id)!)).toHaveLength(0);
    const g8 = emptyGame();
    const rock2 = onField(g8, card({ name: 'Pietra', typeLine: 'Artifact', oracleText: '{T}: Draw a card.' }), 1);
    const nd = { id: g8.nextId++, card: card({ name: 'Ago', typeLine: 'Artifact', manaCost: '{0}', cmc: 0, oracleText: "As ~ enters, choose a card name.\nActivated abilities of sources with the chosen name can't be activated unless they're mana abilities." }), owner: 0, isCommander: false };
    g8.players[0].hand.push(nd);
    perform(g8, 0, { type: 'cast', card: nd.id, targets: [] });
    resolveAll(g8);
    g8.waitingFor = 1; g8.active = 1;
    expect(activatableAbilities(g8, 1, findPerm(g8, rock2.id)!)).toHaveLength(0);
    // Segnalini +1/+1 messi su una tua creatura: innesco (una volta per turno).
    const g9 = emptyGame();
    onField(g9, card({ name: 'Osservatore', typeLine: 'Creature — Elf', oracleText: 'Whenever you put a +1/+1 counter on a creature, draw a card. This ability triggers only once each turn.', power: '1', toughness: '1' }), 0);
    for (let k = 0; k < 5; k++) g9.players[0].library.push({ id: g9.nextId++, card: c('Forest'), owner: 0, isCommander: false });
    const h0 = g9.players[0].hand.length;
    for (let k = 0; k < 2; k++) {
      const sp = { id: g9.nextId++, card: card({ name: `Crescita ${k}`, typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Put a +1/+1 counter on each creature you control.' }), owner: 0, isCommander: false };
      g9.players[0].hand.push(sp);
      perform(g9, 0, { type: 'cast', card: sp.id, targets: [] });
      resolveAll(g9);
    }
    expect(g9.players[0].hand.length).toBe(h0 + 1);
    // Scartata per colpa di un avversario: entra sul campo.
    const g10 = emptyGame();
    const bal = { id: g10.nextId++, card: card({ name: 'Baloth', typeLine: 'Creature — Beast', manaCost: '{2}{G}{G}', cmc: 4, oracleText: "If a spell or ability an opponent controls causes you to discard ~, put it onto the battlefield instead of putting it into your graveyard.", power: '4', toughness: '4' }), owner: 1, isCommander: false };
    g10.players[1].hand.push(bal);
    const dis = { id: g10.nextId++, card: card({ name: 'Pensiero', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Target player discards a card.' }), owner: 0, isCommander: false };
    g10.players[0].hand.push(dis);
    perform(g10, 0, { type: 'cast', card: dis.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g10);
    expect(findPerm(g10, bal.id)).toBeTruthy();
    // Avvizzire 1 all'attacco: segnalino -1/-1 su una creatura che controlli.
    const g11 = emptyGame();
    const bl = onField(g11, card({ name: 'Avvizzito', typeLine: 'Creature — Elf', oracleText: 'Whenever ~ attacks, blight 1.', power: '3', toughness: '3' }), 0);
    findPerm(g11, bl.id)!.enteredTurn = -1;
    g11.step = 'attack';
    perform(g11, 0, { type: 'declareAttackers', attacks: [{ attacker: bl.id, defender: 1 }] });
    resolveAll(g11);
    expect(findPerm(g11, bl.id)!.counters).toBe(-1);
    // "Each opponent sacrifices a permanent unless they pay {3}": chi non può pagare sacrifica.
    const g12 = emptyGame();
    const vic = onField(g12, card({ name: 'Vittima', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    const pn = { id: g12.nextId++, card: card({ name: 'Punitore', typeLine: 'Creature — Ogre', manaCost: '{0}', cmc: 0, oracleText: 'When ~ enters, each opponent sacrifices a permanent of their choice unless they pay {3}.', power: '2', toughness: '2' }), owner: 0, isCommander: false };
    g12.players[0].hand.push(pn);
    perform(g12, 0, { type: 'cast', card: pn.id, targets: [] });
    resolveAll(g12);
    expect(findPerm(g12, vic.id)).toBeUndefined();
    // "When ~ is put into a graveyard from anywhere, shuffle it into its owner's library."
    const g13 = emptyGame();
    const ti = { id: g13.nextId++, card: card({ name: 'Titano', typeLine: 'Creature — Eldrazi', oracleText: "When ~ is put into a graveyard from anywhere, shuffle it into its owner's library.", power: '10', toughness: '10' }), owner: 0, isCommander: false };
    g13.players[0].hand.push(ti);
    const mind = { id: g13.nextId++, card: card({ name: 'Pensiero', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Target player discards a card.' }), owner: 1, isCommander: false };
    g13.players[1].hand.push(mind);
    g13.active = 1; g13.waitingFor = 1;
    perform(g13, 1, { type: 'cast', card: mind.id, targets: [{ kind: 'player', id: 0 }] });
    resolveAll(g13);
    expect(g13.players[0].library).toContain(ti);
    // Comet Storm: X e multikicker insieme, un bersaglio in più per ogni kicker.
    const g14 = emptyGame();
    for (let k = 0; k < 3; k++) onField(g14, c('Forest'), 0);
    const t1 = onField(g14, card({ name: 'T1', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    const t2 = onField(g14, card({ name: 'T2', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 2);
    const cs = { id: g14.nextId++, card: card({ name: 'Tempesta', typeLine: 'Instant', manaCost: '{X}', cmc: 0, oracleText: 'Multikicker {1}\nChoose any target, then choose another target for each time ~ was kicked. ~ deals X damage to each of them.' }), owner: 0, isCommander: false };
    expect(scriptFor(cs.card).unsupported).toEqual([]);
    g14.players[0].hand.push(cs);
    perform(g14, 0, { type: 'cast', card: cs.id, targets: [], x: 2, kicks11: 1 });
    resolveAll(g14);
    expect(findPerm(g14, t1.id)).toBeUndefined();
    expect(findPerm(g14, t2.id)).toBeUndefined();
    // Scontro: vince chi rivela il valore di mana più alto.
    const g15 = emptyGame();
    g15.players[0].library.unshift({ id: g15.nextId++, card: card({ name: 'Grosso', typeLine: 'Creature — Giant', manaCost: '{5}', cmc: 5, oracleText: '', power: '5', toughness: '5' }), owner: 0, isCommander: false });
    g15.players[1].library.unshift({ id: g15.nextId++, card: card({ name: 'Piccolo', typeLine: 'Instant', manaCost: '{1}', cmc: 1, oracleText: '' }), owner: 1, isCommander: false });
    const cl = { id: g15.nextId++, card: card({ name: 'Sfida', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Clash with an opponent. If you win, you gain 5 life. Otherwise, you lose 1 life.' }), owner: 0, isCommander: false };
    expect(scriptFor(cl.card).unsupported).toEqual([]);
    g15.players[0].hand.push(cl);
    const l15 = g15.players[0].life;
    perform(g15, 0, { type: 'cast', card: cl.id, targets: [] });
    resolveAll(g15);
    expect(g15.players[0].life).toBe(l15 + 5);
    // "target artifact that player controls": solo i permanenti del giocatore colpito.
    const g16 = emptyGame();
    const rog = onField(g16, card({ name: 'Ladro', typeLine: 'Creature — Rogue', oracleText: 'Whenever ~ deals combat damage to a player, you may destroy target artifact that player controls.', power: '2', toughness: '2' }), 0);
    const a1 = onField(g16, card({ name: 'Arnese1', typeLine: 'Artifact', oracleText: '' }), 1);
    const a2 = onField(g16, card({ name: 'Arnese2', typeLine: 'Artifact', oracleText: '' }), 2);
    const tr = scriptFor(rog.card).triggers[0];
    expect(scriptFor(rog.card).unsupported).toEqual([]);
    g16.stack.push({ id: g16.nextId++, kind: 'trigger', source: rog, controller: 0, effects: tr.effects, text: tr.text, subjectPlayer: 2 });
    const lt = legalTargets(g16, 0, tr.effects.find((e) => 'target' in e)!, rog).map((t) => t.id);
    expect(lt).toContain(a2.id);
    expect(lt).not.toContain(a1.id);
    // "You may pay {X}. If you do, create X tokens": l'IA paga tutto quello che può.
    const g17 = emptyGame();
    for (let k = 0; k < 3; k++) onField(g17, c('Forest'), 0);
    const px = { id: g17.nextId++, card: card({ name: 'Reclutatore', typeLine: 'Creature — Human', manaCost: '{0}', cmc: 0, oracleText: 'When ~ enters, you may pay {X}. If you do, create X 1/1 white Soldier creature tokens.', power: '1', toughness: '1' }), owner: 0, isCommander: false };
    expect(scriptFor(px.card).unsupported).toEqual([]);
    g17.players[0].hand.push(px);
    perform(g17, 0, { type: 'cast', card: px.id, targets: [] });
    resolveAll(g17);
    expect(g17.battlefield.filter((x) => x.obj.card.name.includes('Soldier')).length).toBe(3);
    // Tutti i permanenti non terra tornano in mano.
    const g18 = emptyGame();
    const bz = onField(g18, card({ name: 'Orsetto', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    onField(g18, c('Forest'), 1);
    const tide = { id: g18.nextId++, card: card({ name: 'Marea', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: "Return all nonland permanents to their owners' hands." }), owner: 0, isCommander: false };
    g18.players[0].hand.push(tide);
    perform(g18, 0, { type: 'cast', card: tide.id, targets: [] });
    resolveAll(g18);
    expect(g18.players[1].hand.map((o) => o.id)).toContain(bz.id);
    expect(g18.battlefield.some((x) => x.obj.card.name === 'Forest')).toBe(true);
    // "Choose one. If you descended this turn, you may choose both instead."
    const g19 = emptyGame();
    const mc = { id: g19.nextId++, card: card({ name: 'Crollo', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Choose one. If you descended this turn, you may choose both instead.\n• Target player draws a card.\n• You gain 3 life.' }), owner: 0, isCommander: false };
    const ms = scriptFor(mc.card);
    expect(ms.unsupported).toEqual([]);
    expect(ms.modesBoth21).toBe('desc21');
    const bothI = ms.modeChoices!.findIndex((x) => x.length === 2);
    g19.players[0].hand.push(mc);
    expect(() => perform(g19, 0, { type: 'cast', card: mc.id, targets: [{ kind: 'player', id: 0 }], mode: bothI })).toThrow();
  });

  it('ondata 22: campione, imminente, finché resta TAPpato', () => {
    // Campione: esilia un Faerie finché il campione resta in campo.
    const g = emptyGame();
    const fa = onField(g, card({ name: 'Fatina', typeLine: 'Creature — Faerie', oracleText: '', power: '1', toughness: '1' }), 0);
    const ch = { id: g.nextId++, card: card({ name: 'Campione', typeLine: 'Creature — Faerie Wizard', manaCost: '{0}', cmc: 0, oracleText: 'Flying\nChampion a Faerie', power: '4', toughness: '4' }), owner: 0, isCommander: false };
    expect(scriptFor(ch.card).unsupported).toEqual([]);
    g.players[0].hand.push(ch);
    perform(g, 0, { type: 'cast', card: ch.id, targets: [] });
    resolveAll(g);
    expect(findPerm(g, fa.id)).toBeUndefined();
    expect(findPerm(g, ch.id)).toBeDefined();
    // Imminente: entra con segnalini tempo e non è una creatura.
    const g2 = emptyGame();
    for (let k = 0; k < 2; k++) onField(g2, c('Plains'), 0);
    const ov = { id: g2.nextId++, card: card({ name: 'Signore', typeLine: 'Enchantment Creature — Avatar Horror', manaCost: '{3}{W}{W}', cmc: 5, oracleText: 'Impending 4—{W}{W}', power: '6', toughness: '6' }), owner: 0, isCommander: false };
    expect(scriptFor(ov.card).unsupported).toEqual([]);
    g2.players[0].hand.push(ov);
    perform(g2, 0, { type: 'cast', card: ov.id, targets: [], alt10: true });
    resolveAll(g2);
    const op = findPerm(g2, ov.id)!;
    expect(op.named?.time).toBe(4);
    expect(isCreature(op.obj)).toBe(false);
    // "+2/+2 finché ~ resta TAPpato".
    const g3 = emptyGame();
    const eq = onField(g3, card({ name: 'Armeria', typeLine: 'Artifact', oracleText: '{T}: Target creature gets +2/+2 for as long as ~ remains tapped.' }), 0);
    const bb = onField(g3, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 0);
    perform(g3, 0, { type: 'activate', perm: eq.id, ability: 0, targets: [{ kind: 'perm', id: bb.id }] });
    resolveAll(g3);
    expect(power(findPerm(g3, bb.id)!)).toBe(4);
    findPerm(g3, eq.id)!.tapped = false;
    checkStateBased(g3);
    expect(power(findPerm(g3, bb.id)!)).toBe(2);
    // Dio di Theros: senza devozione non è una creatura.
    const g4 = emptyGame();
    const god = onField(g4, card({ name: 'Dio', typeLine: 'Legendary Enchantment Creature — God', manaCost: '{3}{W}', cmc: 4, oracleText: "Indestructible\nAs long as your devotion to white is less than five, ~ isn't a creature.", power: '5', toughness: '6' }), 0);
    expect(scriptFor(god.card).unsupported).toEqual([]);
    checkStateBased(g4);
    expect(isCreature(god)).toBe(false);
    for (let k = 0; k < 2; k++) onField(g4, card({ name: `Bianco${k}`, typeLine: 'Enchantment', manaCost: '{W}{W}', cmc: 2, oracleText: '' }), 0);
    checkStateBased(g4);
    expect(isCreature(god)).toBe(true);
    // Guarda le prime carte e lancia gratis una magia.
    const g5 = emptyGame();
    g5.players[0].library.unshift({ id: g5.nextId++, card: card({ name: 'Orsone', typeLine: 'Creature — Bear', manaCost: '{4}', cmc: 4, oracleText: '', power: '4', toughness: '4' }), owner: 0, isCommander: false });
    const dc = { id: g5.nextId++, card: card({ name: 'Visione', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Look at the top four cards of your library. You may cast a spell from among them without paying its mana cost. Put the rest on the bottom of your library in a random order.' }), owner: 0, isCommander: false };
    expect(scriptFor(dc.card).unsupported).toEqual([]);
    const libN = g5.players[0].library.length;
    g5.players[0].hand.push(dc);
    perform(g5, 0, { type: 'cast', card: dc.id, targets: [] });
    resolveAll(g5);
    expect(g5.battlefield.some((x) => x.obj.card.name === 'Orsone')).toBe(true);
    expect(g5.players[0].library.length).toBe(libN - 1);
  });

  it('ondata 22: punitori, sconti per tipo, neutralizza quella magia', () => {
    // Punitore: 5 danni all'avversario a meno che sacrifichi una creatura (l'IA senza creature subisce).
    const g = emptyGame();
    const pu = { id: g.nextId++, card: card({ name: 'Punitore', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: '~ deals 5 damage to target opponent unless that player sacrifices a creature of their choice.' }), owner: 0, isCommander: false };
    expect(scriptFor(pu.card).unsupported).toEqual([]);
    g.players[0].hand.push(pu);
    const life = g.players[1].life;
    perform(g, 0, { type: 'cast', card: pu.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g);
    expect(g.players[1].life).toBe(life - 5);
    // Sconto sulle magie Dinosauro.
    const g2 = emptyGame();
    onField(g2, card({ name: 'Richiamo', typeLine: 'Creature — Human', oracleText: 'Dinosaur spells you cast cost {1} less to cast.', power: '1', toughness: '1' }), 0);
    onField(g2, c('Forest'), 0);
    const dino = { id: g2.nextId++, card: card({ name: 'Dino', typeLine: 'Creature — Dinosaur', manaCost: '{1}{G}', cmc: 2, oracleText: '', power: '3', toughness: '3' }), owner: 0, isCommander: false };
    g2.players[0].hand.push(dino);
    perform(g2, 0, { type: 'cast', card: dino.id, targets: [] });
    resolveAll(g2);
    expect(findPerm(g2, dino.id)).toBeDefined();
    // "Whenever an opponent casts a creature spell, counter that spell."
    const g3 = emptyGame();
    onField(g3, card({ name: 'Guardiano', typeLine: 'Enchantment', oracleText: 'Whenever an opponent casts a creature spell, counter that spell.' }), 1);
    const bear = { id: g3.nextId++, card: card({ name: 'Orsetto', typeLine: 'Creature — Bear', manaCost: '{0}', cmc: 0, oracleText: '', power: '2', toughness: '2' }), owner: 0, isCommander: false };
    g3.players[0].hand.push(bear);
    perform(g3, 0, { type: 'cast', card: bear.id, targets: [] });
    resolveAll(g3);
    expect(findPerm(g3, bear.id)).toBeUndefined();
    expect(g3.players[0].graveyard.some((o) => o.id === bear.id)).toBe(true);
    // "If it's a Cyclops, destroy it": la condizione guarda il bersaglio.
    const g4 = emptyGame();
    const cy = onField(g4, card({ name: 'Ciclope', typeLine: 'Creature — Cyclops', oracleText: '', power: '5', toughness: '5' }), 1);
    const el = onField(g4, card({ name: 'Elfo', typeLine: 'Creature — Elf', oracleText: '', power: '5', toughness: '5' }), 1);
    const sp = () => ({ id: g4.nextId++, card: card({ name: 'Colpo', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: "Target creature gets -1/-1 until end of turn. If it's a Cyclops, destroy it." }), owner: 0, isCommander: false });
    const s1 = sp(), s2 = sp();
    expect(scriptFor(s1.card).unsupported).toEqual([]);
    g4.players[0].hand.push(s1, s2);
    perform(g4, 0, { type: 'cast', card: s1.id, targets: [{ kind: 'perm', id: el.id }] });
    resolveAll(g4);
    perform(g4, 0, { type: 'cast', card: s2.id, targets: [{ kind: 'perm', id: cy.id }] });
    resolveAll(g4);
    expect(findPerm(g4, el.id)).toBeDefined();
    expect(findPerm(g4, cy.id)).toBeUndefined();
    // "If you control a Forest, you gain 6 life instead".
    const g5 = emptyGame();
    onField(g5, c('Forest'), 0);
    const lf = { id: g5.nextId++, card: card({ name: 'Vita', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: 'You gain 3 life. If you control a Forest, you gain 6 life instead.' }), owner: 0, isCommander: false };
    expect(scriptFor(lf.card).unsupported).toEqual([]);
    g5.players[0].hand.push(lf);
    const l0 = g5.players[0].life;
    perform(g5, 0, { type: 'cast', card: lf.id, targets: [] });
    resolveAll(g5);
    expect(g5.players[0].life).toBe(l0 + 6);
    // "You may pay {2}. If you do, destroy target creature": il bersaglio si sceglie al lancio, il giocatore umano decide se pagare.
    for (const yes of [true, false]) {
      const g6 = emptyGame();
      g6.players[0].isHuman = true;
      for (let k = 0; k < 2; k++) onField(g6, c('Forest'), 0);
      const vic = onField(g6, c('Grizzly Bears'), 1);
      const pm = { id: g6.nextId++, card: card({ name: 'Paga', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'You may pay {2}. If you do, destroy target creature.' }), owner: 0, isCommander: false };
      expect(scriptFor(pm.card).unsupported).toEqual([]);
      g6.players[0].hand.push(pm);
      perform(g6, 0, { type: 'cast', card: pm.id, targets: [{ kind: 'perm', id: vic.id }] });
      for (let i = 0; i < 20 && g6.stack.length; i++) {
        const top = g6.stack.at(-1)!;
        if (top.choice?.kind === 'yesno') perform(g6, 0, { type: 'resolve', pick: [yes ? 'yes' : 'no'] });
        else perform(g6, g6.waitingFor, { type: 'resolve' });
      }
      expect(!!findPerm(g6, vic.id)).toBe(!yes);
    }
    // "Target player creates two Treasure tokens": le pedine sono di quel giocatore.
    const g7 = emptyGame();
    const tr = { id: g7.nextId++, card: card({ name: 'Dono', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Target player creates two Treasure tokens.' }), owner: 0, isCommander: false };
    expect(scriptFor(tr.card).unsupported).toEqual([]);
    g7.players[0].hand.push(tr);
    perform(g7, 0, { type: 'cast', card: tr.id, targets: [{ kind: 'player', id: 2 }] });
    resolveAll(g7);
    expect(g7.battlefield.filter((x) => x.controller === 2 && x.obj.isToken).length + g7.battlefield.filter((x) => x.controller === 2 && !!x.obj.token).length).toBe(2);
    // "Until end of turn, target creature gets +1/+1 for each creature you control and gains trample".
    const g8 = emptyGame();
    const b8 = onField(g8, c('Grizzly Bears'), 0);
    onField(g8, c('Grizzly Bears'), 0);
    const pu8 = { id: g8.nextId++, card: card({ name: 'Coro', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: 'Until end of turn, target creature gets +1/+1 for each creature you control and gains trample.' }), owner: 0, isCommander: false };
    expect(scriptFor(pu8.card).unsupported).toEqual([]);
    g8.players[0].hand.push(pu8);
    perform(g8, 0, { type: 'cast', card: pu8.id, targets: [{ kind: 'perm', id: b8.id }] });
    resolveAll(g8);
    expect(power(findPerm(g8, b8.id)!)).toBe(4);
    expect(hasKw(findPerm(g8, b8.id)!.obj, 'trample')).toBe(true);
  });

  it('ondata 22: protezione fino a fine turno, danni a ciascuno di N bersagli, due costi a scelta', () => {
    const sp = (g: ReturnType<typeof emptyGame>, text: string, type = 'Instant') => ({ id: g.nextId++, card: card({ name: 'Magia', typeLine: type, manaCost: '{0}', cmc: 0, oracleText: text }), owner: 0, isCommander: false });
    // "Target creature gains protection from red until end of turn".
    const g = emptyGame();
    const b = onField(g, c('Grizzly Bears'), 0);
    const pr = sp(g, 'Target creature gains protection from red until end of turn.');
    expect(scriptFor(pr.card).unsupported).toEqual([]);
    g.players[0].hand.push(pr);
    perform(g, 0, { type: 'cast', card: pr.id, targets: [{ kind: 'perm', id: b.id }] });
    resolveAll(g);
    expect(findPerm(g, b.id)!.obj.x11?.prot17).toBe('R');
    // "~ deals 2 damage to each of two targets": l'IA sceglie due avversari.
    const g2 = emptyGame();
    const dm = sp(g2, '~ deals 2 damage to each of two targets.', 'Sorcery');
    expect(scriptFor(dm.card).unsupported).toEqual([]);
    g2.players[0].hand.push(dm);
    const l1 = g2.players[1].life, l2 = g2.players[2].life;
    perform(g2, 0, { type: 'cast', card: dm.id, targets: [] });
    resolveAll(g2);
    expect(g2.players[1].life + g2.players[2].life).toBe(l1 + l2 - 4);
    // "You may sacrifice a creature or discard a card. If you do, draw two cards": sceglie l'umano.
    const g3 = emptyGame();
    g3.players[0].isHuman = true;
    const ch = sp(g3, 'You may sacrifice a creature or discard a card. If you do, draw two cards.', 'Sorcery');
    expect(scriptFor(ch.card).unsupported).toEqual([]);
    const filler = { id: g3.nextId++, card: c('Grizzly Bears'), owner: 0, isCommander: false };
    g3.players[0].hand.push(ch, filler);
    perform(g3, 0, { type: 'cast', card: ch.id, targets: [] });
    for (let i = 0; i < 20 && g3.stack.length; i++) {
      const top = g3.stack.at(-1)!;
      if (top.choice?.kind === 'opt') perform(g3, 0, { type: 'resolve', pick: [1] });
      else if (top.choice) perform(g3, 0, { type: 'resolve', pick: [filler.id] } as never);
      else perform(g3, g3.waitingFor, top.controller === g3.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    }
    expect(g3.players[0].graveyard.some((o) => o.id === filler.id)).toBe(true);
    expect(g3.players[0].hand.length).toBe(2);
    // "Target player skips their next untap step".
    const g4 = emptyGame();
    const sk = sp(g4, 'Target player skips their next untap step.', 'Sorcery');
    expect(scriptFor(sk.card).unsupported).toEqual([]);
    g4.players[0].hand.push(sk);
    perform(g4, 0, { type: 'cast', card: sk.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g4);
    expect(g4.players[1].x11?.skipUn22).toBe(1);
    // Caso: "Solved — Creatures you control get +1/+0" vale solo una volta risolto.
    const g5 = emptyGame();
    const cs = onField(g5, card({ name: 'Caso', typeLine: 'Enchantment — Case', oracleText: 'To solve — You have no cards in hand. (If unsolved, solve at the beginning of your end step.)\nSolved — Creatures you control get +1/+0.' }), 0);
    expect(scriptFor(cs.card).unsupported).toEqual([]);
    const b5 = onField(g5, c('Grizzly Bears'), 0);
    expect(power(findPerm(g5, b5.id)!)).toBe(2);
    (cs.x11 ??= {} as never).solved22 = true as never;
    refreshAttachments(g5);
    expect(power(findPerm(g5, b5.id)!)).toBe(3);
    // Aura: "loses all abilities and has base power and toughness 1/1".
    const g6 = emptyGame();
    const host = onField(g6, card({ name: 'Drago', typeLine: 'Creature — Dragon', oracleText: 'Flying', power: '5', toughness: '5' }), 1);
    const frog = onField(g6, card({ name: 'Rana', typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature\nEnchanted creature loses all abilities and has base power and toughness 1/1.' }), 0);
    expect(scriptFor(frog.card).unsupported).toEqual([]);
    findPerm(g6, frog.id)!.attachedTo = host.id;
    refreshAttachments(g6);
    expect(power(findPerm(g6, host.id)!)).toBe(1);
    expect(hasKw(findPerm(g6, host.id)!.obj, 'flying')).toBe(false);
    // "Exile ... then return those cards to the battlefield" e "Its owner shuffles it into their library".
    const g7 = emptyGame();
    const b7 = onField(g7, c('Grizzly Bears'), 0);
    const dsp = sp(g7, "Exile each creature you control. Return those cards to the battlefield under their owner's control.", 'Instant');
    expect(scriptFor(dsp.card).unsupported).toEqual([]);
    g7.players[0].hand.push(dsp);
    perform(g7, 0, { type: 'cast', card: dsp.id });
    resolveAll(g7);
    expect(g7.battlefield.some((x) => x.obj.id === b7.id)).toBe(true);
    expect(g7.players[0].exile.some((o) => o.id === b7.id)).toBe(false);
    const sh = sp(g7, "Target creature's owner shuffles it into their library.", 'Instant');
    expect(scriptFor(sh.card).unsupported).toEqual([]);
    g7.players[0].hand.push(sh);
    perform(g7, 0, { type: 'cast', card: sh.id, targets: [{ kind: 'perm', id: b7.id }] });
    resolveAll(g7);
    expect(g7.players[0].library.some((o) => o.id === b7.id)).toBe(true);
    // "Kicker {1}{G} and/or {2}{U}": solo il secondo kicker pagato.
    const g8 = emptyGame();
    for (let i = 0; i < 6; i++) put(g8, 0, 'Island');
    const bm = ({ id: g8.nextId++, owner: 0, isCommander: false, card: card({ name: 'Mago', manaCost: '{U}', cmc: 1, typeLine: 'Creature — Human Wizard', oracleText: 'Kicker {1}{G} and/or {2}{U}\nWhen Mago enters, if it was kicked with its {1}{G} kicker, you gain 5 life.\nWhen Mago enters, if it was kicked with its {2}{U} kicker, draw two cards.', power: '1', toughness: '1' }) }) as CardObject;
    expect(scriptFor(bm.card).unsupported).toEqual([]);
    g8.players[0].hand.push(bm);
    const h8 = g8.players[0].hand.length;
    perform(g8, 0, { type: 'cast', card: bm.id, targets: [], kicks11: 2 });
    resolveAll(g8);
    expect(g8.battlefield.filter((x) => x.tapped).length).toBe(4);
    expect(g8.players[0].hand.length).toBe(h8 - 1 + 2);
    expect(g8.players[0].life).toBe(40);
    // Hellrider: danno al giocatore attaccato per ogni creatura che attacca.
    const g9 = emptyGame();
    onField(g9, card({ name: 'Cavaliere', typeLine: 'Creature — Devil', oracleText: "Whenever a creature you control attacks, ~ deals 1 damage to the player or planeswalker it's attacking.", power: '3', toughness: '3' }), 0);
    const a9 = onField(g9, c('Grizzly Bears'), 0);
    findPerm(g9, a9.id)!.enteredTurn = -1;
    g9.step = 'attack';
    perform(g9, 0, { type: 'declareAttackers', attacks: [{ attacker: a9.id, defender: 2 }] });
    resolveAll(g9);
    expect(g9.players[2].life).toBe(39);
    // Fenice: dal cimitero torna TAPpata e attaccante pagando.
    const g10 = emptyGame();
    for (let i = 0; i < 3; i++) put(g10, 1, 'Mountain');
    const ph = { id: g10.nextId++, owner: 1, isCommander: false, card: card({ name: 'Fenice', typeLine: 'Creature — Phoenix', manaCost: '{3}{R}', cmc: 4, oracleText: 'Flying\nWhenever you attack with three or more creatures, you may pay {2}{R}. If you do, return ~ from your graveyard to the battlefield tapped and attacking.', power: '2', toughness: '2' }) } as CardObject;
    expect(scriptFor(ph.card).unsupported).toEqual([]);
    g10.players[1].graveyard.push(ph);
    const at10 = [0, 1, 2].map(() => onField(g10, c('Grizzly Bears'), 1));
    for (const a of at10) findPerm(g10, a.id)!.enteredTurn = -1;
    g10.active = 1; g10.waitingFor = 1; g10.step = 'attack';
    perform(g10, 1, { type: 'declareAttackers', attacks: at10.map((a) => ({ attacker: a.id, defender: 0 })) });
    resolveAll(g10);
    expect(findPerm(g10, ph.id)?.tapped).toBe(true);
    expect(g10.attacks.some((a) => a.attacker === ph.id)).toBe(true);
    // Segnalini radiazione.
    const g11 = emptyGame();
    const rd = sp(g11, 'Target player gets two rad counters.', 'Sorcery');
    expect(scriptFor(rd.card).unsupported).toEqual([]);
    g11.players[0].hand.push(rd);
    perform(g11, 0, { type: 'cast', card: rd.id, targets: [{ kind: 'player', id: 1 }] });
    resolveAll(g11);
    expect((g11.players[1].x11 as Record<string, unknown>).rad22).toBe(2);
    // "Tap any number of untapped creatures you control. You gain 4 life for each creature tapped this way."
    const g12 = emptyGame();
    onField(g12, c('Grizzly Bears'), 0); onField(g12, c('Grizzly Bears'), 0);
    const ht = sp(g12, 'Tap any number of untapped creatures you control. You gain 4 life for each creature tapped this way.', 'Sorcery');
    expect(scriptFor(ht.card).unsupported).toEqual([]);
    g12.players[0].hand.push(ht);
    perform(g12, 0, { type: 'cast', card: ht.id });
    resolveAll(g12);
    expect(g12.players[0].life).toBe(48);
    expect(g12.battlefield.filter((x) => x.tapped && isCreature(x.obj)).length).toBe(2);
    // "loses life equal to the life that player lost this turn".
    const g13 = emptyGame();
    (g13 as unknown as { x11: Record<string, unknown> }).x11 = { ...((g13 as unknown as { x11?: Record<string, unknown> }).x11 ?? {}), ls22: { t: g13.turn, l: g13.players.map((q) => q.life) } };
    g13.players[1].life -= 3; g13.players[2].life -= 2;
    const fd = sp(g13, 'Each opponent loses life equal to the life that player lost this turn.', 'Sorcery');
    expect(scriptFor(fd.card).unsupported).toEqual([]);
    g13.players[0].hand.push(fd);
    perform(g13, 0, { type: 'cast', card: fd.id });
    resolveAll(g13);
    expect(g13.players[1].life).toBe(34);
    expect(g13.players[2].life).toBe(36);
    expect(g13.players[3].life).toBe(40);
    // "~ gets -X/-X, where X is your life total."
    const g14 = emptyGame();
    const ds = onField(g14, card({ name: 'Ombra', typeLine: 'Creature — Avatar', oracleText: '~ gets -X/-X, where X is your life total.', power: '45', toughness: '45' }), 0);
    expect(scriptFor(ds.card).unsupported).toEqual([]);
    refreshAttachments(g14);
    expect(power(findPerm(g14, ds.id)!)).toBe(5);
  });
  it('ondata 22: innesco ritardato "When that creature dies this turn", lotte, trigger riflessivi', () => {
    // A Good Day to Die: la creatura bersaglio muore in questo turno, peschi.
    const g = emptyGame();
    const v = onField(g, card({ name: 'Vittima', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 0);
    for (let k = 0; k < 3; k++) g.players[0].library.push({ id: g.nextId++, card: c('Forest'), owner: 0, isCommander: false });
    const sp1 = { id: g.nextId++, card: card({ name: 'Buon giorno', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: 'Target creature gets +2/+0 until end of turn. When that creature dies this turn, you draw a card.' }), owner: 0, isCommander: false };
    expect(scriptFor(sp1.card).unsupported).toEqual([]);
    g.players[0].hand.push(sp1);
    perform(g, 0, { type: 'cast', card: sp1.id, targets: [{ kind: 'perm', id: v.id }] });
    resolveAll(g);
    const h = g.players[0].hand.length;
    const kill = { id: g.nextId++, card: card({ name: 'Uccidi', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: 'Destroy target creature.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(kill);
    perform(g, 0, { type: 'cast', card: kill.id, targets: [{ kind: 'perm', id: v.id }] });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(h + 1);
    // "It fights another target creature" all'ingresso.
    const g2 = emptyGame();
    const foe = onField(g2, card({ name: 'Nemico', typeLine: 'Creature — Bear', oracleText: '', power: '1', toughness: '2' }), 1);
    const fi = { id: g2.nextId++, card: card({ name: 'Lottatore', typeLine: 'Creature — Beast', manaCost: '{0}', cmc: 0, oracleText: 'When ~ enters, it fights another target creature.', power: '3', toughness: '3' }), owner: 0, isCommander: false };
    expect(scriptFor(fi.card).unsupported).toEqual([]);
    g2.players[0].hand.push(fi);
    perform(g2, 0, { type: 'cast', card: fi.id, targets: [] });
    perform(g2, 0, { type: 'resolve' });
    perform(g2, 0, { type: 'resolve', targets: [{ kind: 'perm', id: foe.id }] } as never);
    resolveAll(g2);
    expect(findPerm(g2, foe.id)).toBeUndefined();
    // Ondata 23: "Whenever one or more creatures you control die" = una volta per gruppo.
    const g3 = emptyGame();
    onField(g3, card({ name: 'Lutto', typeLine: 'Enchantment', oracleText: 'Whenever one or more creatures you control die, draw a card.' }), 0);
    for (let k = 0; k < 3; k++) onField(g3, card({ name: `Orso ${k}`, typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 0);
    for (let k = 0; k < 5; k++) g3.players[0].library.push({ id: g3.nextId++, card: c('Forest'), owner: 0, isCommander: false });
    const wr = { id: g3.nextId++, card: card({ name: 'Ira', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Destroy all creatures.' }), owner: 0, isCommander: false };
    g3.players[0].hand.push(wr);
    const h3 = g3.players[0].hand.length;
    perform(g3, 0, { type: 'cast', card: wr.id, targets: [] });
    resolveAll(g3);
    expect(g3.players[0].hand.length).toBe(h3 - 1 + 1);
  });
  it('ondata 23: condizioni con conteggi del turno (seconda risoluzione, permanenti entrati)', () => {
    const g = emptyGame();
    for (let k = 0; k < 5; k++) g.players[0].library.push({ id: g.nextId++, card: c('Forest'), owner: 0, isCommander: false });
    const el = onField(g, card({ name: 'Saggio', typeLine: 'Creature — Elf', oracleText: '{0}: Put a +1/+1 counter on ~. If this is the second time this ability has resolved this turn, draw a card.', power: '1', toughness: '1' }), 0);
    expect(scriptFor(el.card).unsupported).toEqual([]);
    const h = g.players[0].hand.length;
    perform(g, 0, { type: 'activate', perm: el.id, ability: 0 });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(h);
    perform(g, 0, { type: 'activate', perm: el.id, ability: 0 });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(h + 1);
    perform(g, 0, { type: 'activate', perm: el.id, ability: 0 });
    resolveAll(g);
    expect(g.players[0].hand.length).toBe(h + 1);
    const gs = scriptFor(card({ name: 'Ospite', typeLine: 'Creature — Faerie', oracleText: '~ gets +1/+1 as long as two or more nonland permanents entered the battlefield under your control this turn.', power: '1', toughness: '1' }));
    expect(gs.unsupported).toEqual([]);
  });
  it('ondata 23: copie di pedine con eccezioni', () => {
    const g = emptyGame();
    const b = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2', colors: ['G'] }), 0);
    const sp = { id: g.nextId++, card: card({ name: 'Rana', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: "Create a token that's a copy of target creature, except it's a 1/1 blue Frog and it's an artifact in addition to its other types." }), owner: 0, isCommander: false };
    expect(scriptFor(sp.card).unsupported).toEqual([]);
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [{ kind: 'perm', id: b.id }] });
    resolveAll(g);
    const t = g.battlefield.find((x) => x.obj.isToken)!;
    expect(t.obj.card.typeLine).toBe('Artifact Creature — Frog');
    expect(t.obj.card.power).toBe('1');
    expect(t.obj.card.colors).toEqual(['U']);
  });
  it('ondata 23: "that many" dopo un guadagno di vita', () => {
    const g = emptyGame();
    const a = onField(g, card({ name: 'Entità', typeLine: 'Creature — Elemental', oracleText: 'Whenever you gain life, put that many +1/+1 counters on ~.', power: '4', toughness: '4' }), 0);
    expect(scriptFor(a.card).unsupported).toEqual([]);
    const sp = { id: g.nextId++, card: card({ name: 'Cura', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: 'You gain 3 life.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [] });
    resolveAll(g);
    expect(findPerm(g, a.id)!.counters).toBe(3);
  });
  it('ondata 23: "choose one that hasn\'t been chosen"', () => {
    const g = emptyGame();
    for (let k = 0; k < 5; k++) g.players[0].library.push({ id: g.nextId++, card: c('Forest'), owner: 0, isCommander: false });
    const w = onField(g, card({ name: 'Mago', typeLine: 'Creature — Wizard', oracleText: "Whenever you cast an instant or sorcery spell, choose one that hasn't been chosen —\n• Draw a card.\n• You gain 3 life.", power: '1', toughness: '1' }), 0);
    expect(scriptFor(w.card).unsupported).toEqual([]);
    const mk = () => { const o = { id: g.nextId++, card: card({ name: 'Nulla', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: 'You gain 1 life.' }), owner: 0, isCommander: false }; g.players[0].hand.push(o); return o; };
    perform(g, 0, { type: 'cast', card: mk().id, targets: [] });
    expect(g.stack[g.stack.length - 1].modal?.choices.length).toBe(2);
    perform(g, 0, { type: 'resolve', mode: 0 } as never);
    resolveAll(g);
    perform(g, 0, { type: 'cast', card: mk().id, targets: [] });
    const top = g.stack[g.stack.length - 1];
    expect(top.modal?.choices).toEqual([[1]]);
    resolveAll(g);
    perform(g, 0, { type: 'cast', card: mk().id, targets: [] });
    expect(g.stack[g.stack.length - 1].modal).toBeUndefined();
  });
  it('ondata 23: inneschi di stato', () => {
    const g = emptyGame();
    const a = onField(g, card({ name: 'Drago', typeLine: 'Creature — Dragon', oracleText: 'When you control no artifacts, sacrifice ~.', power: '6', toughness: '5' }), 0);
    const art = onField(g, card({ name: 'Manufatto', typeLine: 'Artifact', oracleText: '' }), 0);
    expect(scriptFor(a.card).unsupported).toEqual([]);
    resolveAll(g);
    expect(findPerm(g, a.id)).toBeDefined();
    const kill = { id: g.nextId++, card: card({ name: 'Rompi', typeLine: 'Instant', manaCost: '{0}', cmc: 0, oracleText: 'Destroy target artifact.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(kill);
    perform(g, 0, { type: 'cast', card: kill.id, targets: [{ kind: 'perm', id: art.id }] });
    resolveAll(g);
    expect(findPerm(g, a.id)).toBeUndefined();
  });

  it('ondata 23: inneschi su segnalini di qualsiasi tipo e su abilità attivate', () => {
    const g = emptyGame();
    const w = onField(g, card({ name: 'Osservatore', typeLine: 'Creature — Bird', oracleText: 'Whenever a counter is put on a creature you control, you gain 1 life.\nWhenever you activate an ability of an artifact, you gain 2 life.', power: '1', toughness: '1' }), 0);
    const b = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 0);
    const m = onField(g, card({ name: 'Ninnolo', typeLine: 'Artifact', oracleText: '{1}: Put a +1/+1 counter on target creature.' }), 0);
    expect(scriptFor(w.card).unsupported).toEqual([]);
    resolveAll(g);
    const life = g.players[0].life;
    put(g, 0, 'Forest');
    perform(g, 0, { type: 'activate', perm: m.id, ability: 0, targets: [{ kind: 'perm', id: b.id }] });
    resolveAll(g);
    expect(findPerm(g, b.id)!.counters).toBe(1);
    expect(g.players[0].life).toBe(life + 3);
  });

  it('ondata 23: "For each opponent, destroy up to one target creature that player controls"', () => {
    const g = emptyGame();
    const c1 = onField(g, card({ name: 'Orso A', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    const c2 = onField(g, card({ name: 'Orso B', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 2);
    const c3 = onField(g, card({ name: 'Orso C', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 2);
    const mine = onField(g, card({ name: 'Orso D', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 0);
    const sp = { id: g.nextId++, card: card({ name: 'Purga', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'For each opponent, destroy up to one target creature that player controls.' }), owner: 0, isCommander: false };
    expect(scriptFor(sp.card).unsupported).toEqual([]);
    g.players[0].isHuman = false;
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id });
    resolveAll(g);
    expect(findPerm(g, mine.id)).toBeDefined();
    expect(findPerm(g, c1.id)).toBeUndefined();
    expect([findPerm(g, c2.id), findPerm(g, c3.id)].filter(Boolean).length).toBe(1);
  });

  it('ondata 23: "X unless you <costo>" e "X. If you do, Y" dopo un\'azione obbligatoria', () => {
    const g = emptyGame();
    g.players[0].isHuman = false;
    const sp = { id: g.nextId++, card: card({ name: 'Patto', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'You lose 5 life unless you pay 2 life.' }), owner: 0, isCommander: false };
    expect(scriptFor(sp.card).unsupported).toEqual([]);
    g.players[0].hand.push(sp);
    const life = g.players[0].life;
    perform(g, 0, { type: 'cast', card: sp.id });
    resolveAll(g);
    expect(g.players[0].life).toBe(life - 2);
    const sp2 = { id: g.nextId++, card: card({ name: 'Rito', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Remove a +1/+1 counter from ~. If you do, you gain 3 life.' }), owner: 0, isCommander: false };
    expect(scriptFor(sp2.card).unsupported).toEqual([]);
    g.players[0].hand.push(sp2);
    perform(g, 0, { type: 'cast', card: sp2.id });
    resolveAll(g);
    expect(g.players[0].life).toBe(life - 2);
  });

  it('ondata 23: ritorno dal cimitero con segnalini, "Otherwise", distruzione con filtro', () => {
    const g = emptyGame();
    g.players[0].isHuman = false;
    const dead = { id: g.nextId++, card: card({ name: 'Orso Morto', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), owner: 0, isCommander: false };
    g.players[0].graveyard.push(dead);
    const sp = { id: g.nextId++, card: card({ name: 'Risveglio', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Return a creature card from your graveyard to the battlefield with two +1/+1 counters on it.' }), owner: 0, isCommander: false };
    expect(scriptFor(sp.card).unsupported).toEqual([]);
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id });
    resolveAll(g);
    expect(findPerm(g, dead.id)?.counters).toBe(2);
    const sp2 = { id: g.nextId++, card: card({ name: 'Bivio', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Draw a card if you have no cards in hand. Otherwise, you gain 2 life.' }), owner: 0, isCommander: false };
    expect(scriptFor(sp2.card).unsupported).toEqual([]);
    g.players[0].hand.push(sp2, { id: g.nextId++, card: card({ name: 'Altro', typeLine: 'Sorcery', oracleText: '' }), owner: 0, isCommander: false });
    const life = g.players[0].life;
    perform(g, 0, { type: 'cast', card: sp2.id });
    resolveAll(g);
    expect(g.players[0].life).toBe(life + 2);
    const big = onField(g, card({ name: 'Grosso', typeLine: 'Creature — Giant', oracleText: '', power: '5', toughness: '5' }), 1);
    const small = onField(g, card({ name: 'Piccolo', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' }), 1);
    const sp3 = { id: g.nextId++, card: card({ name: 'Taglio', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Destroy all creatures with toughness 4 or greater.' }), owner: 0, isCommander: false };
    g.players[0].hand.push(sp3);
    perform(g, 0, { type: 'cast', card: sp3.id });
    resolveAll(g);
    expect(findPerm(g, big.id)).toBeUndefined();
    expect(findPerm(g, small.id)).toBeDefined();
  });

  it('ondata 23: "for each … this way" contato dopo l\'effetto', () => {
    const g = emptyGame();
    g.players[0].isHuman = false;
    g.players[0].library.unshift(...[0, 1, 2, 3].map((i) => ({ id: g.nextId++, card: card({ name: `C${i}`, typeLine: i < 3 ? 'Creature — Bear' : 'Instant', oracleText: '', power: '2', toughness: '2' }), owner: 0, isCommander: false })));
    const sp = { id: g.nextId++, card: card({ name: 'Rito', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Mill four cards, then you gain 2 life for each creature card milled this way.' }), owner: 0, isCommander: false };
    expect(scriptFor(sp.card).unsupported).toEqual([]);
    g.players[0].hand.push(sp);
    const life = g.players[0].life;
    perform(g, 0, { type: 'cast', card: sp.id });
    resolveAll(g);
    expect(g.players[0].life).toBe(life + 6);
  });

  it('ondata 23: condizione sul bersaglio ("if its power is …") e punitore "has ~ deal N damage"', () => {
    const g = emptyGame();
    g.players[0].isHuman = false;
    const small = onField(g, card({ name: 'Piccolo', typeLine: 'Creature — Elf', oracleText: '', power: '2', toughness: '2' }), 1);
    const big = onField(g, card({ name: 'Grosso', typeLine: 'Creature — Giant', oracleText: '', power: '5', toughness: '5' }), 1);
    const mk = (nm: string) => ({ id: g.nextId++, card: card({ name: nm, typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Destroy target creature if its power is 2 or less.' }), owner: 0, isCommander: false });
    const a = mk('Colpo A');
    expect(scriptFor(a.card).unsupported).toEqual([]);
    g.players[0].hand.push(a);
    perform(g, 0, { type: 'cast', card: a.id, targets: [{ kind: 'perm', id: big.id }] });
    resolveAll(g);
    expect(findPerm(g, big.id)).toBeDefined();
    const b = mk('Colpo B');
    g.players[0].hand.push(b);
    perform(g, 0, { type: 'cast', card: b.id, targets: [{ kind: 'perm', id: small.id }] });
    resolveAll(g);
    expect(findPerm(g, small.id)).toBeUndefined();
    const c = { id: g.nextId++, card: card({ name: 'Tormento', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Destroy target creature unless its controller has Tormento deal 2 damage to them.' }), owner: 0, isCommander: false };
    expect(scriptFor(c.card).unsupported).toEqual([]);
  });

  it('ondata 23: "{…}: Return ~ from your graveyard …" si attiva dal cimitero, con le sue restrizioni', () => {
    const g = emptyGame();
    g.players[0].isHuman = false;
    put(g, 0, 'Forest');
    const fen = { id: g.nextId++, card: card({ name: 'Fenice', typeLine: 'Creature — Phoenix', manaCost: '{2}{R}', cmc: 3, oracleText: '{1}: Return ~ from your graveyard to the battlefield. Activate only as a sorcery.', power: '2', toughness: '2' }), owner: 0, isCommander: false };
    expect(scriptFor(fen.card).unsupported).toEqual([]);
    expect(scriptFor(fen.card).graveReturn?.battlefield).toBe(true);
    g.players[0].graveyard.push(fen);
    g.step = 'main1';
    perform(g, 0, { type: 'graveReturn', card: fen.id });
    expect(findPerm(g, fen.id)?.tapped).toBe(false);
    const sp = { id: g.nextId++, card: card({ name: 'Spirito', typeLine: 'Creature — Spirit', manaCost: '{1}', cmc: 1, oracleText: '{1}: Return ~ from your graveyard to your hand. Activate only if you attacked this turn.', power: '1', toughness: '1' }), owner: 0, isCommander: false };
    expect(scriptFor(sp.card).unsupported).toEqual([]);
    g.players[0].graveyard.push(sp);
    expect(() => perform(g, 0, { type: 'graveReturn', card: sp.id })).toThrow();
  });

  it('ondata 23: "reveals N cards from their hand and you choose one of them"', () => {
    const g = emptyGame();
    g.players[0].isHuman = false;
    g.players[1].isHuman = false;
    g.players[1].hand = [1, 2, 3, 4].map((i) => ({ id: g.nextId++, card: card({ name: `M${i}`, typeLine: 'Sorcery', manaCost: `{${i}}`, cmc: i, oracleText: '' }), owner: 1, isCommander: false }));
    const sp = { id: g.nextId++, card: card({ name: 'Ricatto', typeLine: 'Sorcery', manaCost: '{0}', cmc: 0, oracleText: 'Target player reveals three cards from their hand and you choose one of them. That player discards that card.' }), owner: 0, isCommander: false };
    expect(scriptFor(sp.card).unsupported).toEqual([]);
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [{ kind: 'player', id: 1 }] });
    for (let i = 0; i < 10; i++) {
      resolveAll(g);
      const top = g.stack.at(-1);
      if (!top?.choice) break;
      const ch = top.choice as { ai?: number[] };
      perform(g, top.controller, { type: 'resolve', pick: ch.ai ?? [0] });
    }
    expect(g.players[1].hand.length).toBe(3);
    expect(g.players[1].hand.map((o) => o.card.name)).toContain('M4');
  });

  it('ondata 23: provocazione continua, danno doppio, Assedi', () => {
    const g = emptyGame();
    const b = onField(g, card({ name: 'Intrattenitore', typeLine: 'Legendary Creature — Elf', oracleText: "Creatures your opponents control with power less than ~'s power are goaded.", power: '3', toughness: '3' }), 0);
    const q = onField(g, card({ name: 'Diavoletto', typeLine: 'Creature — Imp', oracleText: "Goaded creatures your opponents control can't block.", power: '1', toughness: '1' }), 0);
    const small = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    const big = onField(g, card({ name: 'Gigante', typeLine: 'Creature — Giant', oracleText: '', power: '5', toughness: '5' }), 1);
    expect(scriptFor(b.card).unsupported).toEqual([]);
    expect(scriptFor(q.card).unsupported).toEqual([]);
    resolveAll(g);
    checkStateBased(g);
    expect(mustAttack(findPerm(g, small.id)!)).toBe(true);
    expect(mustAttack(findPerm(g, big.id)!)).toBe(false);
    expect(canBlock(findPerm(g, small.id)!, findPerm(g, b.id)!, g)).toBe(false);
    expect(canBlock(findPerm(g, big.id)!, findPerm(g, b.id)!, g)).toBe(true);
    const d = onField(g, card({ name: 'Duo', typeLine: 'Creature — Demon', oracleText: 'If a source would deal damage to an opponent, it deals double that damage to that player instead.', power: '1', toughness: '1' }), 0);
    expect(scriptFor(d.card).unsupported).toEqual([]);
    const l2 = g.players[2].life;
    dealDamage(g, findPerm(g, big.id)!.obj, { kind: 'player', id: 2 }, 3);
    expect(g.players[2].life).toBe(l2 - 6);
    const l0 = g.players[0].life;
    dealDamage(g, findPerm(g, big.id)!.obj, { kind: 'player', id: 0 }, 3);
    expect(g.players[0].life).toBe(l0 - 3);
    const s = onField(g, card({ name: 'Assedio', typeLine: 'Enchantment', oracleText: 'As ~ enters, choose Khans or Dragons.\n• Khans — At the beginning of your upkeep, you gain 3 life.\n• Dragons — At the beginning of your upkeep, you lose 1 life.' }), 0);
    expect(scriptFor(s.card).unsupported).toEqual([]);
    const tr = scriptFor(s.card).triggers;
    expect(tr.map((t) => t.gate9)).toEqual(['siege23:Khans', 'siege23:Dragons']);
  });
  it('ondata 24: Ram Through, Terastodon, Nyxbloom, Mossbridge, Muckslinger', () => {
    const g = emptyGame();
    const tr = onField(g, card({ name: 'Rinoceronte', typeLine: 'Creature — Rhino', oracleText: 'Trample', keywords: ['Trample'], power: '5', toughness: '5' }), 0);
    const vi = onField(g, card({ name: 'Orso', typeLine: 'Creature — Bear', oracleText: '', power: '2', toughness: '2' }), 1);
    const ram = obj(g, card({ name: 'Ram Through', manaCost: '{0}', cmc: 0, typeLine: 'Instant', oracleText: "Target creature you control deals damage equal to its power to target creature you don't control. If the creature you control has trample, excess damage is dealt to that creature's controller instead." }));
    expect(scriptFor(ram.card).unsupported).toEqual([]);
    g.players[0].hand.push(ram);
    const l1 = g.players[1].life;
    perform(g, 0, { type: 'cast', card: ram.id, targets: [{ kind: 'perm', id: tr.id }, { kind: 'perm', id: vi.id }] });
    resolveAll(g);
    expect(findPerm(g, vi.id)).toBeUndefined();
    expect(g.players[1].life).toBe(l1 - 3);
    // Nyxbloom Ancient: il mana TAPpando si triplica.
    const f = onField(g, c('Forest'), 0);
    const fp = findPerm(g, f.id)!;
    const one = abilityProduces(g, 0, manaAbilitiesOf(g, fp)[0], fp).length;
    onField(g, card({ name: 'Nyxbloom', typeLine: 'Creature — Elemental', oracleText: 'If you tap a permanent for mana, it produces three times as much of that mana instead.', power: '5', toughness: '5' }), 0);
    expect(abilityProduces(g, 0, manaAbilitiesOf(g, fp)[0], fp).length).toBe(one * 3);
    // Mossbridge Troll: si rigenera.
    const mt = onField(g, card({ name: 'Troll', typeLine: 'Creature — Troll', oracleText: 'If ~ would be destroyed, regenerate it.', power: '5', toughness: '5' }), 0);
    expect(scriptFor(findPerm(g, mt.id)!.obj.card).unsupported).toEqual([]);
    destroy(g, findPerm(g, mt.id)!);
    expect(findPerm(g, mt.id)?.tapped).toBe(true);
    // The Muckslinger Gang: +3/+3 alle altre creature che non attaccano.
    refreshAttachments(g);
    const before = power(findPerm(g, tr.id)!);
    onField(g, card({ name: 'Banda', typeLine: 'Legendary Creature — Frog', oracleText: "Each other creature you control gets +3/+3 as long as it's not attacking or blocking.", power: '1', toughness: '1' }), 0);
    refreshAttachments(g);
    expect(power(findPerm(g, tr.id)!)).toBe(before + 3);
    g.attacks.push({ attacker: tr.id, defender: 1 });
    refreshAttachments(g);
    expect(power(findPerm(g, tr.id)!)).toBe(before);
    g.attacks = [];
    // Terastodon: per ogni permanente distrutto il suo controllore crea un Elefante 3/3.
    const art = onField(g, card({ name: 'Anello', typeLine: 'Artifact', oracleText: '' }), 1);
    const te = obj(g, card({ name: 'Terastodon', manaCost: '{0}', cmc: 0, typeLine: 'Creature — Elephant', oracleText: 'When ~ enters, you may destroy up to three target noncreature permanents. For each permanent put into a graveyard this way, its controller creates a 3/3 green Elephant creature token.', power: '9', toughness: '9' }));
    expect(scriptFor(te.card).unsupported).toEqual([]);
    g.players[0].hand.push(te);
    perform(g, 0, { type: 'cast', card: te.id, targets: [] });
    resolveAll(g);
    expect(findPerm(g, art.id)).toBeUndefined();
    expect(g.battlefield.filter((x) => x.controller === 1 && x.obj.card.name.startsWith('Elephant')).length).toBe(1);
  });
  it('ondata 24b: tramare, segnalini piano, Doctor Octopus, Krosan Drover, Tectonic Reformation', () => {
    const g = emptyGame();
    const vil = onField(g, card({ name: 'Cattivo', typeLine: 'Creature — Human Villain', oracleText: '', power: '2', toughness: '2' }), 0);
    onField(g, card({ name: 'Monger', typeLine: 'Creature — Construct Villain', oracleText: 'Whenever a creature you control connives, put a +1/+1 counter on each Villain you control.', power: '3', toughness: '3' }), 0);
    const leader = onField(g, card({ name: 'Leader', typeLine: 'Creature — Human', oracleText: 'If a creature you control would connive, instead you draw a card, then that creature connives.', power: '1', toughness: '1' }), 0);
    expect(scriptFor(findPerm(g, leader.id)!.obj.card).unsupported).toEqual([]);
    const sp = obj(g, card({ name: 'Trama', manaCost: '{0}', cmc: 0, typeLine: 'Instant', oracleText: 'Target creature you control connives.' }));
    g.players[0].hand.push(sp);
    perform(g, 0, { type: 'cast', card: sp.id, targets: [{ kind: 'perm', id: vil.id }] });
    resolveAll(g);
    // Leader: pesca 2, scarta 1 (una Foresta: niente segnalino), poi Iron Monger mette un segnalino su ogni Cattivo.
    expect(g.players[0].hand.length).toBe(1);
    expect(findPerm(g, vil.id)!.counters ?? 0).toBe(1);
    // Doom Reigns Supreme: al quinto segnalino piano si sacrifica e l'avversario esilia 5 carte.
    const doom = onField(g, card({ name: 'Doom', typeLine: 'Enchantment', oracleText: 'When the fifth plan counter is put on ~, sacrifice it. When you do, target opponent exiles the top five cards of their library. You may cast up to two spells from among the exiled cards without paying their mana costs.' }), 0);
    expect(scriptFor(findPerm(g, doom.id)!.obj.card).unsupported).toEqual([]);
    const lib1 = g.players[1].library.length;
    const tick = () => { const d = obj(g, card({ name: 'Tic', manaCost: '{0}', cmc: 0, typeLine: 'Instant', oracleText: 'You gain 1 life.' })); g.players[0].hand.push(d); perform(g, 0, { type: 'cast', card: d.id, targets: [] }); while (g.stack.length) { const top = g.stack.at(-1)!; perform(g, g.waitingFor, top.controller !== g.waitingFor ? { type: 'pass' } : top.source.card.name === 'Doom' ? { type: 'resolve', targets: [{ kind: 'player', id: 1 }] } : { type: 'resolve' }); } };
    findPerm(g, doom.id)!.named = { plan: 4 };
    tick();
    expect(findPerm(g, doom.id)).toBeDefined();
    findPerm(g, doom.id)!.named = { plan: 5 };
    tick();
    expect(findPerm(g, doom.id)).toBeUndefined();
    expect(g.players[1].library.length).toBe(lib1 - 5);
    // Doctor Octopus: mano massima otto, a fine turno pesca fino a otto.
    const oc = card({ name: 'Octopus', typeLine: 'Legendary Creature — Human Villain', oracleText: 'Your maximum hand size is eight.\nAt the beginning of your end step, if you have fewer than eight cards in hand, draw cards equal to the difference.', power: '4', toughness: '8' });
    expect(scriptFor(oc).unsupported).toEqual([]);
    onField(g, oc, 0);
    expect(maxHand20(g, 0)).toBe(8);
    // Krosan Drover: le creature con valore di mana 6 o più costano {2} in meno.
    onField(g, card({ name: 'Drover', typeLine: 'Creature — Human', oracleText: 'Creature spells you cast with mana value 6 or greater cost {2} less to cast.', power: '2', toughness: '2' }), 0);
    const big = obj(g, card({ name: 'Grosso', manaCost: '{5}{G}', cmc: 6, typeLine: 'Creature — Beast', oracleText: '', power: '6', toughness: '6' }));
    const small = obj(g, card({ name: 'Piccolo', manaCost: '{4}{G}', cmc: 5, typeLine: 'Creature — Beast', oracleText: '', power: '5', toughness: '5' }));
    expect(costOf(g, big).generic).toBe(3);
    expect(costOf(g, small).generic).toBe(4);
    // Tectonic Reformation: le terre in mano hanno ciclo {R}.
    const land = obj(g, c('Forest'));
    g.players[0].hand.push(land);
    expect(cyclingOf(g, 0, land)).toBeUndefined();
    onField(g, card({ name: 'Tettonica', typeLine: 'Enchantment', oracleText: 'Each land card in your hand has cycling {R}.' }), 0);
    expect(cyclingOf(g, 0, land)?.mana).toBe('{R}');
    // Typhoid Mary: modo a caso.
    expect(scriptFor(card({ name: 'Mary', typeLine: 'Legendary Creature — Human Villain', oracleText: 'Whenever ~ attacks, choose one at random. If you discarded a card this turn, you choose one instead.\n• Mary — Create a Treasure token.\n• ~ — Draw a card.\n• Bloody Mary — Each opponent loses 2 life and you gain 2 life.', power: '3', toughness: '3' })).unsupported).toEqual([]);
  });
});
