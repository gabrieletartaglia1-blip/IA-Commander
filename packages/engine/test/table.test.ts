import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { canSeeTop, manaCombos, chargeOf, decide, isCreature, scriptFor, castableCards, createGame, destroy, perform, removePermanent, type GameState, type Permanent, type PlayerSetup } from '../src/index.ts';
import { testIndex as idx } from './test-cards.ts';

// Il tavolo: pescata del primo giocatore, checkpoint sulle fasi, cima del grimorio (Realmwalker).

const c = (n: string): Card => idx.get(n)!;
const card = (p: Partial<Card> & { name: string; typeLine: string; oracleText: string }): Card => ({
  id: p.name, manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '2020-01-01', ...p,
});
const many = (n: string, k: number) => Array.from({ length: k }, () => c(n));
const setup = (name: string, isHuman: boolean, cards: Card[]): PlayerSetup => ({ name, isHuman, commanders: [c('Tatyova, Benthic Druid')], cards });

function put(g: GameState, player: number, cd: Card): Permanent {
  const obj = { id: g.nextId++, card: cd, owner: player, isCommander: false };
  const perm: Permanent = { obj, controller: player, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false };
  g.battlefield.push(perm);
  return perm;
}

function emptyGame(): GameState {
  const decks = [0, 1, 2, 3].map((i) => setup(`G${i}`, i === 0, many('Forest', 40)));
  const g = createGame(decks, 42);
  g.active = 1;
  g.waitingFor = 1;
  g.step = 'main1';
  g.battlefield = [];
  for (const p of g.players) p.hand = [];
  return g;
}

const growth = card({ name: 'Crescita', typeLine: 'Instant', manaCost: '{G}', cmc: 1, colors: ['G'], oracleText: 'You gain 3 life.' });

describe('inizio partita', () => {
  it('anche chi inizia pesca una carta nel primo turno', () => {
    const decks = [0, 1, 2, 3].map((i) => setup(`G${i}`, false, many('Forest', 99)));
    const g = createGame(decks, 7);
    const first = g.waitingFor;
    for (let i = 0; i < 4; i++) perform(g, g.waitingFor, { type: 'keep', bottom: [] });
    expect(g.step).toBe('main1');
    expect(g.active).toBe(first);
    expect(g.players[first].hand.length).toBe(8);
  });
});

describe('checkpoint sulle fasi', () => {
  it('senza checkpoint il turno dell\'avversario va avanti da solo', () => {
    const g = emptyGame();
    put(g, 0, c('Forest'));
    g.players[0].hand.push({ id: g.nextId++, card: growth, owner: 0, isCommander: false });
    perform(g, 1, { type: 'endTurn' });
    expect(g.active).toBe(2);
  });

  it('con un checkpoint sulla fase finale ricevo la priorità e posso lanciare un istantaneo', () => {
    const g = emptyGame();
    g.stops = { 0: ['end'] };
    put(g, 0, c('Forest'));
    const o = { id: g.nextId++, card: growth, owner: 0, isCommander: false };
    g.players[0].hand.push(o);
    perform(g, 1, { type: 'endTurn' });
    expect(g.step).toBe('end');
    expect(g.active).toBe(1);
    expect(g.waitingFor).toBe(0);
    expect(castableCards(g, 0).map((x) => x.id)).toContain(o.id);
    perform(g, 0, { type: 'cast', card: o.id });
    for (let i = 0; i < 10 && g.stack.length; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    expect(g.players[0].life).toBe(43);
    // Dopo la risoluzione la finestra si riapre per me (non ho ancora passato): niente da giocare → si va avanti.
    expect(g.active).toBe(2);
  });

  it('il checkpoint non scatta se non ho niente da giocare, e Passa fa proseguire', () => {
    const g = emptyGame();
    g.stops = { 0: ['upkeep', 'end'] };
    perform(g, 1, { type: 'endTurn' });
    expect(g.active).toBe(2);
    const h = emptyGame();
    h.stops = { 0: ['end'] };
    put(h, 0, c('Forest'));
    h.players[0].hand.push({ id: h.nextId++, card: growth, owner: 0, isCommander: false });
    perform(h, 1, { type: 'endTurn' });
    expect(h.waitingFor).toBe(0);
    perform(h, 0, { type: 'pass' });
    expect(h.active).toBe(2);
  });

  it('checkpoint sul combattimento: prima che l\'avversario dichiari gli attaccanti', () => {
    const g = emptyGame();
    g.stops = { 0: ['combat'] };
    put(g, 0, c('Forest'));
    put(g, 1, c('Grizzly Bears'));
    g.players[0].hand.push({ id: g.nextId++, card: growth, owner: 0, isCommander: false });
    perform(g, 1, { type: 'goToCombat' });
    expect(g.step).toBe('attack');
    expect(g.waitingFor).toBe(0);
    perform(g, 0, { type: 'pass' });
    expect(g.waitingFor).toBe(1);
    expect(g.step).toBe('attack');
  });
});

describe('cima del grimorio', () => {
  const realmwalker = card({
    name: 'Realmwalker', typeLine: 'Creature — Shapeshifter', manaCost: '{2}{G}', cmc: 3, colors: ['G'], power: '2', toughness: '3', keywords: ['Changeling'],
    oracleText: 'Changeling (This card is every creature type.)\nAs Realmwalker enters, choose a creature type.\nYou may look at the top card of your library any time.\nYou may cast creature spells of the chosen type from the top of your library.',
  });
  const elf = card({ name: 'Elfo', typeLine: 'Creature — Elf Druid', manaCost: '{G}', cmc: 1, colors: ['G'], power: '1', toughness: '1', oracleText: '' });
  const goblin = card({ name: 'Goblin', typeLine: 'Creature — Goblin', manaCost: '{G}', cmc: 1, colors: ['G'], power: '1', toughness: '1', oracleText: '' });
  const shifter = card({ name: 'Mutaforma', typeLine: 'Creature — Shapeshifter', manaCost: '{G}', cmc: 1, colors: ['G'], power: '1', toughness: '1', keywords: ['Changeling'], oracleText: 'Changeling (This card is every creature type.)' });

  it('Realmwalker: vedo la cima e lancio le creature del tipo scelto (anche i mutaforma)', () => {
    const g = emptyGame();
    g.active = 0;
    g.waitingFor = 0;
    expect(canSeeTop(g, 0)).toBe(false);
    const rw = put(g, 0, realmwalker);
    rw.chosenType = 'Elf';
    put(g, 0, c('Forest'));
    expect(canSeeTop(g, 0)).toBe(true);
    expect(canSeeTop(g, 1)).toBe(false);
    const lib = g.players[0].library;
    for (const [cd, ok] of [[elf, true], [goblin, false], [shifter, true]] as const) {
      const top = { id: g.nextId++, card: cd, owner: 0, isCommander: false };
      lib.unshift(top);
      expect(castableCards(g, 0).some((x) => x.id === top.id)).toBe(ok);
      lib.shift();
    }
  });
});

describe('comandante che lascia il campo', () => {
  for (const [to, yes] of [['graveyard', true], ['graveyard', false], ['exile', false], ['hand', true]] as const) {
    it(`va in ${to}: l'umano sceglie ${yes ? 'la zona di comando' : 'di lasciarlo lì'}`, () => {
      const g = emptyGame();
      g.active = 0;
      g.waitingFor = 0;
      const cmd = g.players[0].commandZone.shift()!;
      const perm: Permanent = { obj: cmd, controller: 0, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false };
      g.battlefield.push(perm);
      const zone = () => (to === 'graveyard' ? g.players[0].graveyard : to === 'exile' ? g.players[0].exile : g.players[0].hand);
      if (to === 'graveyard') destroy(g, perm);
      else removePermanent(g, perm, to);
      const top = g.stack.at(-1)!;
      expect(top.choice).toMatchObject({ kind: 'yesno', why: 'cmdZone', then: to });
      expect(zone()).toContain(cmd);
      perform(g, 0, { type: 'resolve', pick: [yes ? 'yes' : 'no'] });
      for (let i = 0; i < 10 && g.stack.length; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
      expect(g.players[0].commandZone.includes(cmd)).toBe(yes);
      expect(zone().includes(cmd)).toBe(!yes);
    });
  }

  it("l'IA lo rimanda sempre nella zona di comando (tranne in mano)", () => {
    const g = emptyGame();
    const cmd = g.players[1].commandZone.shift()!;
    const perm: Permanent = { obj: cmd, controller: 1, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false };
    g.battlefield.push(perm);
    destroy(g, perm);
    expect(g.players[1].commandZone).toContain(cmd);
  });
});

describe('terre dolorose', () => {
  const brushland = card({ name: 'Brushland', typeLine: 'Land', oracleText: '{T}: Add {C}.\n{T}: Add {G} or {W}. Brushland deals 1 damage to you.' });
  const bear = (cost: string, cmc: number) => card({ name: `Orso ${cost}`, typeLine: 'Creature — Bear', manaCost: cost, cmc, colors: ['G'], power: '2', toughness: '2', oracleText: '' });
  const run = (lands: Card[], cost: string, cmc: number) => {
    const g = emptyGame();
    g.active = 0;
    g.waitingFor = 0;
    for (const l of lands) put(g, 0, l);
    const o = { id: g.nextId++, card: bear(cost, cmc), owner: 0, isCommander: false };
    g.players[0].hand.push(o);
    perform(g, 0, { type: 'cast', card: o.id });
    return 40 - g.players[0].life;
  };
  it('nessun danno se il colore lo dà un\'altra terra', () => {
    expect(run([brushland, c('Forest')], '{1}{G}', 2)).toBe(0);
    expect(run([brushland, c('Forest')], '{G}', 1)).toBe(0);
  });
  it('1 danno solo per il colore che serve davvero', () => {
    expect(run([brushland], '{G}', 1)).toBe(1);
    expect(run([brushland, brushland], '{G}{G}', 2)).toBe(2);
    expect(run([brushland, brushland, c('Forest')], '{1}{G}{G}', 3)).toBe(1);
  });
  it('talismani: stessa regola', () => {
    const talisman = card({ name: 'Talisman of Unity', typeLine: 'Artifact', manaCost: '{2}', cmc: 2, oracleText: '{T}: Add {C}.\n{T}: Add {G} or {W}. Talisman of Unity deals 1 damage to you.' });
    expect(scriptFor(talisman).painLand).toBe(true);
    expect(run([talisman, c('Forest')], '{1}{G}', 2)).toBe(0);
    expect(run([talisman, c('Forest')], '{G}{G}', 2)).toBe(1);
  });
});

describe('attacchi', () => {
  it('due creature possono attaccare due avversari diversi', () => {
    const g = emptyGame();
    g.active = 0;
    g.waitingFor = 0;
    const a = put(g, 0, c('Grizzly Bears'));
    const b = put(g, 0, c('Grizzly Bears'));
    perform(g, 0, { type: 'goToCombat' });
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: a.obj.id, defender: 1 }, { attacker: b.obj.id, defender: 2 }] });
    for (let i = 0; i < 30 && g.step !== 'main2'; i++) {
      const w = g.waitingFor;
      if (g.step === 'block' && !g.combatWindow && !g.stack.length) perform(g, w, { type: 'declareBlockers', blocks: [] });
      else perform(g, w, g.stack.length && g.stack.at(-1)!.controller === w ? { type: 'resolve' } : { type: 'pass' });
    }
    expect([g.players[1].life, g.players[2].life]).toEqual([38, 38]);
  });
});

describe('Sylvan Primordial', () => {
  const sylvan = card({ name: 'Sylvan Primordial', typeLine: 'Creature — Avatar', manaCost: '{5}{G}{G}', cmc: 7, colors: ['G'], power: '7', toughness: '5', keywords: ['Reach'],
    oracleText: 'Reach\nWhen Sylvan Primordial enters, for each opponent, destroy target noncreature permanent that player controls. For each permanent destroyed this way, search your library for a Forest card and put that card onto the battlefield tapped. Then shuffle.' });
  for (const human of [false, true]) {
    it(`distrugge un permanente non creatura per avversario e prende altrettante Foreste TAPpate (${human ? 'umano' : 'IA'})`, () => {
      const g = emptyGame();
      g.players[0].isHuman = human;
      g.active = 0;
      g.waitingFor = 0;
      expect(scriptFor(sylvan).unsupported).toEqual([]);
      const lands = Array.from({ length: 7 }, () => put(g, 0, c('Forest')));
      const rings = [1, 2].map((pl) => put(g, pl, c('Sol Ring')));
      put(g, 3, c('Grizzly Bears'));
      const o = { id: g.nextId++, card: sylvan, owner: 0, isCommander: false };
      g.players[0].hand.push(o);
      perform(g, 0, { type: 'cast', card: o.id });
      for (let i = 0; i < 30 && g.stack.length; i++) {
        const top = g.stack.at(-1)!;
        const w = g.waitingFor;
        if (top.choice && top.controller === w) {
          const ch = top.choice;
          if (ch.kind === 'opt') perform(g, w, { type: 'resolve', pick: ch.options.map((_, k) => k).slice(0, ch.max) });
          else if (ch.kind === 'card') perform(g, w, { type: 'resolve', pick: ch.ids.slice(0, ch.max ?? 1) });
          else if (ch.kind === 'sacrifice') perform(g, w, { type: 'resolve', pick: ch.ids.slice(0, 2) });
          else perform(g, w, { type: 'resolve', pick: ['yes'] });
        } else perform(g, w, top.controller === w ? { type: 'resolve' } : { type: 'pass' });
      }
      for (const r of rings) expect(g.battlefield.includes(r)).toBe(false);
      const forests = g.battlefield.filter((x) => x.controller === 0 && x.obj.card.name === 'Forest');
      expect(forests.length).toBe(9);
      const fetched = forests.filter((x) => !lands.includes(x));
      expect(fetched.length).toBe(2);
      expect(fetched.every((x) => x.tapped)).toBe(true);
    });
  }
});

describe('Seven of Nine, Tertiary Adjunct', () => {
  const seven = card({ name: 'Seven of Nine, Tertiary Adjunct', manaCost: '{2}{U}', cmc: 3, typeLine: 'Legendary Artifact Creature — Borg', power: '1', toughness: '4',
    oracleText: 'That Is Irrelevant — {T}: Draw a card, then discard a card. When you discard a nonland card this way, put two charge counters on up to one target artifact.' });
  const ship = card({ name: 'Nave', manaCost: '{3}', cmc: 3, typeLine: 'Artifact — Spacecraft', power: '5', toughness: '5',
    oracleText: "Station (Tap another creature you control: Put charge counters equal to its power on this Spacecraft. Station only as a sorcery. It's an artifact creature at 2+.)\nFlying" });
  for (const human of [true, false]) {
    it(`mette due segnalini carica sull'Astronave, che diventa una creatura (${human ? 'umano' : 'IA'})`, () => {
      const g = emptyGame();
      g.players[0].isHuman = human;
      g.active = 0;
      g.waitingFor = 0;
      const s = put(g, 0, seven);
      const sh = put(g, 0, ship);
      put(g, 1, c('Sol Ring'));
      g.players[0].hand.push({ id: g.nextId++, card: c('Grizzly Bears'), owner: 0, isCommander: false });
      g.players[0].library = g.players[0].library.map((o) => ({ ...o, card: c('Grizzly Bears') }));
      perform(g, 0, { type: 'activate', perm: s.obj.id, ability: 0 });
      for (let i = 0; i < 20 && g.stack.length; i++) {
        const top = g.stack.at(-1)!;
        const w = g.waitingFor;
        if (!human) perform(g, w, decide(g, w)!);
        else if (top.choice && top.controller === w) perform(g, w, { type: 'resolve', pick: top.choice.kind === 'opt' ? [top.choice.options.indexOf('Grizzly Bears')] : [] });
        else perform(g, w, top.controller === w ? { type: 'resolve', targets: top.kind === 'trigger' && top.effects.length ? [{ kind: 'perm', id: sh.obj.id }] : [] } : { type: 'pass' });
      }
      expect(chargeOf(sh.obj)).toBe(2);
      expect(isCreature(sh.obj)).toBe(true);
    });
  }
});

describe('terre filtro (Fetid Heath)', () => {
  const heath = card({ name: 'Fetid Heath', typeLine: 'Land', colorIdentity: ['B', 'G'], oracleText: '{T}: Add {C}.\n{B/G}, {T}: Add {B}{B}, {B}{G}, or {G}{G}.' });
  const gg = card({ name: 'Doppio Verde', typeLine: 'Sorcery', manaCost: '{G}{G}', cmc: 2, colors: ['G'], oracleText: 'You gain 1 life.' });
  const wastes = card({ name: 'Deserto', typeLine: 'Basic Land', oracleText: '{T}: Add {C}.' });
  const setupHeath = (other: string) => {
    const g = emptyGame();
    g.active = 0;
    g.waitingFor = 0;
    put(g, 0, heath);
    put(g, 0, other === 'Wastes' ? wastes : c(other));
    const o = { id: g.nextId++, card: gg, owner: 0, isCommander: false };
    g.players[0].hand.push(o);
    return { g, o };
  };
  it('il costo {B/G} non si paga con mana incolore', () => {
    const { g, o } = setupHeath('Wastes');
    expect(castableCards(g, 0).some((x) => x.id === o.id)).toBe(false);
  });
  it('con una Foresta: la Foresta paga {B/G} e la terra filtro dà {G}{G}', () => {
    const { g, o } = setupHeath('Forest');
    expect(castableCards(g, 0).some((x) => x.id === o.id)).toBe(true);
    perform(g, 0, { type: 'cast', card: o.id });
    expect(g.stack.at(-1)?.source.id).toBe(o.id);
    expect(g.battlefield.every((x) => x.tapped)).toBe(true);
  });
});

describe('segnalazioni del 23 dicembre', () => {
  const bluffs = card({ name: 'Cascade Bluffs', typeLine: 'Land', colorIdentity: ['U', 'R'], oracleText: '{T}: Add {C}.\n{U/R}, {T}: Add {U}{U}, {U}{R}, or {R}{R}.' });
  const snarl = card({ name: 'Frostboil Snarl', typeLine: 'Land', colorIdentity: ['U', 'R'], oracleText: '{T}: Add {U} or {R}.' });
  const monk = card({ name: 'Monaco', typeLine: 'Creature — Monk', manaCost: '{4}{R}', cmc: 5, colors: ['R'], power: '2', toughness: '2', oracleText: '' });
  const slip = card({ name: 'Slip Out the Back', typeLine: 'Instant', manaCost: '{U}', cmc: 1, colors: ['U'], oracleText: "Put a +1/+1 counter on up to one target creature. It phases out. (Treat it and anything attached to it as though they don't exist until your next untap step.)" });
  const crackle = card({ name: 'Crackle with Power', typeLine: 'Sorcery', manaCost: '{X}{R}{R}{R}', cmc: 3, colors: ['R'], oracleText: 'Crackle with Power deals five times X damage to each of up to X targets.' });
  const start = () => {
    const g = emptyGame();
    g.active = 0;
    g.waitingFor = 0;
    return g;
  };
  const hand = (g: GameState, cd: Card) => {
    const o = { id: g.nextId++, card: cd, owner: 0, isCommander: false };
    g.players[0].hand.push(o);
    return o;
  };
  const settle = (g: GameState, pick: (ch: NonNullable<GameState['stack'][number]['choice']>) => (number | string)[] = () => [0]) => {
    for (let i = 0; i < 20 && g.stack.length; i++) {
      const top = g.stack.at(-1)!;
      const w = g.waitingFor;
      if (top.choice && top.controller === w) perform(g, w, { type: 'resolve', pick: pick(top.choice) });
      else perform(g, w, top.controller === w ? { type: 'resolve' } : { type: 'pass' });
    }
  };

  it('pagando una magia lascia stappata la terra che serve alle carte in mano (la terra filtro paga il generico con {C})', () => {
    const g = start();
    const island = put(g, 0, c('Island'));
    put(g, 0, c('Mountain'));
    put(g, 0, c('Mountain'));
    put(g, 0, bluffs);
    put(g, 0, snarl);
    const o = hand(g, monk);
    hand(g, slip);
    perform(g, 0, { type: 'cast', card: o.id });
    const untapped = g.battlefield.filter((x) => x.controller === 0 && !x.tapped);
    expect(untapped.length).toBe(0);
    // con una terra in più deve restare una fonte di {U} da sola
    const g2 = start();
    put(g2, 0, c('Island'));
    put(g2, 0, c('Mountain'));
    put(g2, 0, c('Mountain'));
    put(g2, 0, bluffs);
    put(g2, 0, c('Mountain'));
    put(g2, 0, snarl);
    const o2 = hand(g2, monk);
    hand(g2, slip);
    perform(g2, 0, { type: 'cast', card: o2.id });
    const left = g2.battlefield.filter((x) => x.controller === 0 && !x.tapped);
    expect(left.length).toBe(1);
    expect(['Island', 'Frostboil Snarl']).toContain(left[0].obj.card.name);
    void island;
  });

  it('terra filtro TAPpata a mano: si sceglie {U}{R}', () => {
    const g = start();
    put(g, 0, c('Island'));
    const b = put(g, 0, bluffs);
    const combos = manaCombos(g, 0, b).map((k) => k.join(''));
    expect(combos).toEqual(expect.arrayContaining(['UU', 'UR', 'RR']));
    perform(g, 0, { type: 'activateMana', perm: b.obj.id, combo: ['U', 'R'] });
    expect([...g.players[0].manaPool].sort()).toEqual(['R', 'U']);
    expect(g.battlefield.every((x) => x.tapped)).toBe(true);
  });

  it('Slip Out the Back: segnalino +1/+1 e la creatura va fuori fase', () => {
    const g = start();
    put(g, 0, c('Island'));
    const bears = put(g, 0, c('Grizzly Bears'));
    const o = hand(g, slip);
    perform(g, 0, { type: 'cast', card: o.id, targets: [{ kind: 'perm', id: bears.obj.id }] });
    settle(g);
    expect(bears.counters).toBe(1);
    expect(g.battlefield.includes(bears)).toBe(false);
    expect(g.phased).toContain(bears);
  });

  it('Crackle with Power: X=2 infligge 10 danni a due bersagli', () => {
    const g = start();
    for (let i = 0; i < 5; i++) put(g, 0, c('Mountain'));
    const bears = put(g, 1, c('Grizzly Bears'));
    const o = hand(g, crackle);
    expect(scriptFor(crackle).unsupported).toEqual([]);
    perform(g, 0, { type: 'cast', card: o.id, x: 2 });
    let labels: string[] = [];
    settle(g, (ch) => {
      if (ch.kind !== 'opt') return [];
      labels = ch.options;
      return [ch.options.findIndex((l) => l.startsWith('G1')), ch.options.findIndex((l) => l.startsWith('Grizzly'))];
    });
    expect(labels.length).toBeGreaterThan(2);
    expect(g.players[1].life).toBe(30);
    expect(g.battlefield.includes(bears)).toBe(false);
  });
});

describe('punti da sistemare del 23 dicembre', () => {
  const start = () => {
    const g = emptyGame();
    g.active = 0;
    g.waitingFor = 0;
    return g;
  };
  const hand = (g: GameState, cd: Card, owner = 0) => {
    const o = { id: g.nextId++, card: cd, owner, isCommander: false };
    g.players[owner].hand.push(o);
    return o;
  };
  const shock = card({ name: 'Scossa', typeLine: 'Instant', manaCost: '{R}', cmc: 1, colors: ['R'], oracleText: 'Scossa deals 2 damage to target creature.' });
  const wardy = card({ name: 'Wardy', typeLine: 'Creature — Bird', manaCost: '{1}{U}', keywords: ['Ward'], power: '1', toughness: '1', oracleText: 'Ward {2} (Whenever this creature becomes the target of a spell or ability an opponent controls, counter it unless that player pays {2}.)' });
  const etber = card({ name: 'Etber', typeLine: 'Creature — Elf', manaCost: '{R}', cmc: 1, power: '1', toughness: '1', oracleText: 'When this creature enters, it deals 1 damage to target creature.' });

  it('Ward: un\'abilità innescata che bersaglia la creatura aspetta la Ward (che chiede il pagamento)', () => {
    const g = start();
    for (let i = 0; i < 3; i++) put(g, 0, c('Mountain'));
    const w = put(g, 1, wardy);
    perform(g, 0, { type: 'cast', card: hand(g, etber).id });
    perform(g, 0, { type: 'resolve' });
    expect(g.stack.at(-1)?.kind).toBe('trigger');
    perform(g, 0, { type: 'resolve', targets: [{ kind: 'perm', id: w.obj.id }] });
    // Il danno non c'è ancora: prima si risolve la Ward.
    expect(w.damage).toBe(0);
    expect(g.battlefield.includes(w)).toBe(true);
    expect(g.stack.at(-1)?.source.id).toBe(w.obj.id);
    for (let i = 0; i < 10 && g.stack.length; i++) {
      const top = g.stack.at(-1)!;
      const wf = g.waitingFor;
      if (top.choice?.kind === 'opt' && top.choice.why === 'ward21') perform(g, wf, { type: 'resolve', pick: [1] });
      else perform(g, wf, top.controller === wf ? { type: 'resolve' } : { type: 'pass' });
    }
    expect(g.battlefield.includes(w)).toBe(false);
    expect(g.battlefield.filter((x) => x.controller === 0 && x.tapped).length).toBe(3);
  });

  it('Repercussion: il danno alla creatura colpisce anche chi la controlla', () => {
    const g = start();
    put(g, 0, card({ name: 'Repercussion', typeLine: 'Enchantment', manaCost: '{1}{R}{R}', oracleText: "Whenever a creature is dealt damage, Repercussion deals that much damage to that creature's controller." }));
    put(g, 0, c('Mountain'));
    const bears = put(g, 1, c('Grizzly Bears'));
    perform(g, 0, { type: 'cast', card: hand(g, shock).id, targets: [{ kind: 'perm', id: bears.obj.id }] });
    for (let i = 0; i < 10 && g.stack.length; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    expect(g.players[1].life).toBe(38);
    expect(g.players[0].life).toBe(40);
  });

  it('Furycalm Snarl: il giocatore sceglie se e quale carta rivelare', () => {
    const snarl = card({ name: 'Furycalm Snarl', typeLine: 'Land', colorIdentity: ['R', 'W'], oracleText: 'As this land enters, you may reveal a Mountain or Plains card from your hand. If you don\'t, this land enters tapped.\n{T}: Add {R} or {W}.' });
    const g = start();
    const m = hand(g, c('Mountain'));
    const s1 = hand(g, snarl);
    perform(g, 0, { type: 'playLand', card: s1.id, reveal: -1 });
    expect(g.battlefield.find((x) => x.obj.id === s1.id)?.tapped).toBe(true);
    const g2 = start();
    const m2 = hand(g2, c('Mountain'));
    const s2 = hand(g2, snarl);
    perform(g2, 0, { type: 'playLand', card: s2.id, reveal: m2.id });
    expect(g2.battlefield.find((x) => x.obj.id === s2.id)?.tapped).toBe(false);
    void m;
  });

  it("Life's Legacy: pesca quanto la forza della creatura sacrificata, potenziamenti compresi", () => {
    const legacy = card({ name: "Life's Legacy", typeLine: 'Sorcery', manaCost: '{1}{G}', cmc: 2, colors: ['G'], oracleText: "As an additional cost to cast this spell, sacrifice a creature.\nDraw cards equal to the sacrificed creature's power." });
    const g = start();
    put(g, 0, c('Forest'));
    put(g, 0, c('Forest'));
    const bears = put(g, 0, c('Grizzly Bears'));
    bears.counters = 2;
    perform(g, 0, { type: 'cast', card: hand(g, legacy).id, sacrifice: bears.obj.id });
    for (let i = 0; i < 10 && g.stack.length; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    expect(g.battlefield.includes(bears)).toBe(false);
    expect(g.players[0].hand.length).toBe(4);
  });

  it("Ascesa su una stregoneria: con dieci permanenti si ottiene la benedizione della città", () => {
    const secrets = card({ name: 'Secrets of the Golden City', typeLine: 'Sorcery', manaCost: '{1}{U}{U}', cmc: 3, colors: ['U'], keywords: ['Ascend'], oracleText: "Ascend (If you control ten or more permanents, you get the city's blessing for the rest of the game.)\nDraw two cards. If you have the city's blessing, draw three cards instead." });
    const g = start();
    for (let i = 0; i < 10; i++) put(g, 0, c('Island'));
    perform(g, 0, { type: 'cast', card: hand(g, secrets).id });
    for (let i = 0; i < 10 && g.stack.length; i++) perform(g, g.waitingFor, g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    expect(g.players[0].blessing).toBe(true);
    expect(g.players[0].hand.length).toBe(3);
  });

  it('The Muckslinger Gang: la creatura che blocca perde il +3/+3 e muore', () => {
    const g = emptyGame();
    put(g, 0, card({ name: 'The Muckslinger Gang', typeLine: 'Legendary Creature — Goblin Lizard Beast', manaCost: '{1}{B}{R}{G}', power: '3', toughness: '3', oracleText: "Each other creature you control gets +3/+3 as long as it's not attacking or blocking." }));
    const bears = put(g, 0, c('Grizzly Bears'));
    const brute = put(g, 1, card({ name: 'Bruto', typeLine: 'Creature — Ogre', manaCost: '{2}{R}', power: '3', toughness: '3', oracleText: '' }));
    g.step = 'attack' as never;
    perform(g, 1, { type: 'declareAttackers', attacks: [{ attacker: brute.obj.id, defender: 0 }] });
    for (let i = 0; i < 10 && g.step !== 'block'; i++) perform(g, g.waitingFor, { type: 'pass' });
    perform(g, 0, { type: 'declareBlockers', blocks: [{ blocker: bears.obj.id, attacker: brute.obj.id }] });
    for (let i = 0; i < 10 && g.step === 'block'; i++) perform(g, g.waitingFor, { type: 'pass' });
    expect(g.battlefield.includes(bears)).toBe(false);
  });

  it("Green Sun's Zenith: cerca una creatura verde con valore di mana X o meno", () => {
    const gsz = card({ name: "Green Sun's Zenith", typeLine: 'Sorcery', manaCost: '{X}{G}', cmc: 1, colors: ['G'], oracleText: "Search your library for a green creature card with mana value X or less, put it onto the battlefield, then shuffle. Shuffle Green Sun's Zenith into its owner's library." });
    const g = start();
    for (let i = 0; i < 3; i++) put(g, 0, c('Forest'));
    const bears = { id: g.nextId++, card: c('Grizzly Bears'), owner: 0, isCommander: false };
    g.players[0].library.push(bears);
    const o = hand(g, gsz);
    perform(g, 0, { type: 'cast', card: o.id, x: 2 });
    for (let i = 0; i < 10 && g.stack.length; i++) {
      const top = g.stack.at(-1)!;
      if (top.choice?.kind === 'card') {
        expect(top.choice.ids).toContain(bears.id);
        perform(g, 0, { type: 'resolve', pick: [bears.id] });
      } else perform(g, g.waitingFor, top.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    }
    expect(g.battlefield.some((x) => x.obj.id === bears.id)).toBe(true);
    expect(g.players[0].library.some((x) => x.id === o.id)).toBe(true);
  });

  it('Fauna Shaman: scarta una creatura e ne cerca un\'altra', () => {
    const g = start();
    put(g, 0, c('Forest'));
    const fs = put(g, 0, card({ name: 'Fauna Shaman', typeLine: 'Creature — Elf Shaman', manaCost: '{1}{G}', cmc: 2, colors: ['G'], power: '2', toughness: '2', oracleText: '{G}, {T}, Discard a creature card: Search your library for a creature card, reveal it, put it into your hand, then shuffle.' }));
    const bears = hand(g, c('Grizzly Bears'));
    const elves = { id: g.nextId++, card: c('Llanowar Elves'), owner: 0, isCommander: false };
    g.players[0].library.push(elves);
    perform(g, 0, { type: 'activate', perm: fs.obj.id, ability: 0, cost17: [[bears.id]] });
    for (let i = 0; i < 10 && g.stack.length; i++) {
      const top = g.stack.at(-1)!;
      if (top.choice?.kind === 'card') perform(g, 0, { type: 'resolve', pick: [elves.id] });
      else perform(g, g.waitingFor, top.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    }
    expect(g.players[0].graveyard.some((x) => x.id === bears.id)).toBe(true);
    expect(g.players[0].hand.map((x) => x.id)).toEqual([elves.id]);
  });

  it('più bloccanti: il giocatore divide il danno come vuole', () => {
    const g = start();
    const big = put(g, 0, card({ name: 'Grosso', typeLine: 'Creature — Beast', power: '5', toughness: '5', oracleText: '' }));
    const bears = put(g, 1, c('Grizzly Bears'));
    const wall = put(g, 1, card({ name: 'Muro', typeLine: 'Creature — Wall', power: '0', toughness: '4', oracleText: '' }));
    g.step = 'attack' as never;
    perform(g, 0, { type: 'declareAttackers', attacks: [{ attacker: big.obj.id, defender: 1 }] });
    for (let i = 0; i < 12 && g.step === 'block'; i++) {
      const w = g.waitingFor;
      const top = g.stack.at(-1);
      if (top?.choice?.kind === 'opt' && top.choice.div) {
        expect(top.choice.ids).toEqual([bears.obj.id, wall.obj.id]);
        expect(top.choice.div).toEqual({ tot: 5, need: [2, 4] });
        perform(g, 0, { type: 'resolve', pick: [1, 4] });
      } else if (w === 1 && g.pendingBlockers[0] === 1) perform(g, 1, { type: 'declareBlockers', blocks: [{ blocker: bears.obj.id, attacker: big.obj.id }, { blocker: wall.obj.id, attacker: big.obj.id }] });
      else perform(g, w, g.players[w].isHuman ? { type: 'pass' } : decide(g, w)!);
    }
    // 4 al muro, 1 all'orso, che sopravvive.
    expect(g.battlefield.includes(wall)).toBe(false);
    expect(g.battlefield.includes(bears)).toBe(true);
  });
});

describe('segnalazioni del 24 dicembre', () => {
  const start = () => {
    const g = emptyGame();
    g.active = 0;
    g.waitingFor = 0;
    return g;
  };
  const courtyard = card({ name: 'Cabaretti Courtyard', typeLine: 'Land', oracleText: 'When this land enters, sacrifice it. When you do, search your library for a basic Mountain, Forest, or Plains card, put it onto the battlefield tapped, then shuffle and you gain 1 life.' });
  const settle = (g: GameState) => {
    for (let i = 0; i < 12 && g.stack.length; i++) {
      const top = g.stack.at(-1)!;
      const w = g.waitingFor;
      if (top.choice && top.controller === w) perform(g, w, { type: 'resolve', pick: top.choice.kind === 'card' ? top.choice.ids.slice(0, 1) : [0] });
      else perform(g, w, top.controller === w ? { type: 'resolve' } : { type: 'pass' });
    }
  };

  it('Horizon Explorer: la terra cercata "tapped" entra stappata; l\'approdo scatta due volte', () => {
    const g = start();
    put(g, 0, card({ name: 'Horizon Explorer', typeLine: 'Creature — Insect Scout', power: '2', toughness: '4', oracleText: 'Lands you control enter untapped.' }));
    put(g, 0, card({ name: 'Approdo', typeLine: 'Creature — Elemental', power: '1', toughness: '1', oracleText: 'Landfall — Whenever a land you control enters, you gain 1 life.' }));
    const o = { id: g.nextId++, card: courtyard, owner: 0, isCommander: false };
    g.players[0].hand.push(o);
    perform(g, 0, { type: 'playLand', card: o.id });
    settle(g);
    const forest = g.battlefield.find((x) => x.controller === 0 && x.obj.card.name === 'Forest');
    expect(forest?.tapped).toBe(false);
    expect(g.players[0].life).toBe(43);
  });

  it("l'IA apre le fetch land", () => {
    const g = emptyGame();
    const heath = put(g, 1, card({ name: 'Windswept Heath', typeLine: 'Land', oracleText: '{T}, Pay 1 life, Sacrifice this land: Search your library for a Forest or Plains card, put it onto the battlefield, then shuffle.' }));
    for (let i = 0; i < 8 && g.active === 1 && (g.battlefield.includes(heath) || g.stack.length); i++) perform(g, g.waitingFor, decide(g, g.waitingFor)!);
    expect(g.battlefield.includes(heath)).toBe(false);
    expect(g.battlefield.some((x) => x.controller === 1 && x.obj.card.name === 'Forest')).toBe(true);
  });
});
