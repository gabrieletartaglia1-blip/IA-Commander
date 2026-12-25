import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { type CardObject, castableCards, createGame, decide, type GameState, graveReturnable, hasInstantAction, infoCongiura32, perform, planCast, playableLands, power, runAI, scriptFor, toughness } from '../src/index.ts';
import { card, creature, real, spell, Table } from './harness.ts';

// Ondata 32, gruppo e: le congiure (mechanics/w32-e.ts), con i testi veri.
const HA = 'Hidden agenda (Start the game with this conspiracy face down in the command zone and secretly choose a card name. You may turn this conspiracy face up any time and reveal that name.)\n';
const DA = 'Double agenda (Start the game with this conspiracy face down in the command zone and secretly choose two different card names. You may turn this conspiracy face up any time and reveal those names.)\n';
const TESTI: Record<string, string> = {
  "Adriana's Valor": `${HA}Whenever a creature you control with the chosen name attacks, you may pay {W}. If you do, that creature gains indestructible until end of turn.`,
  'Advantageous Proclamation': '(Start the game with this conspiracy face up in the command zone.)\nYour minimum deck size is reduced by five.',
  'Assemble the Rank and Vile': `${HA}Creatures you control with the chosen name have "When this creature dies, you may pay {B}. If you do, create a tapped 2/2 black Zombie creature token."`,
  'Backup Plan': '(Start the game with this conspiracy face up in the command zone.)\nDraw an additional hand of seven cards as the game begins. Before taking mulligans, shuffle all but one of your hands into your library.',
  "Brago's Favor": `${HA}Spells with the chosen name you cast cost {1} less to cast.`,
  'Double Stroke': `${HA}Whenever you cast an instant or sorcery spell with the chosen name, you may copy it. You may choose new targets for the copy.`,
  'Echoing Boon': `${HA}Whenever you cast an instant or sorcery spell, if it targets a creature you control with the chosen name, you may copy that spell and may choose new targets for the copy.`,
  "Emissary's Ploy": '(Start the game with this conspiracy face up in the command zone.)\nBefore drawing your opening hand, choose 1, 2, or 3.\nYou may spend mana as though it were mana of any color to cast creature spells with mana value equal to the chosen number.',
  'Hired Heist': `${HA}Whenever a creature you control with the chosen name deals combat damage to a player, you may pay {U}. If you do, draw a card.`,
  'Hold the Perimeter': '(Start the game with this conspiracy face up in the command zone.)\nAt the beginning of your first upkeep, create a 1/2 white Soldier creature token with defender.\nAt the beginning of each other player\'s first upkeep, that player creates a 1/1 red Goblin creature token with "This creature can\'t block."',
  'Immediate Action': `${HA}Creatures you control with the chosen name have haste.`,
  'Incendiary Dissent': `${HA}Creatures you control with the chosen name have "{R}: This creature gets +1/+0 until end of turn."`,
  'Iterative Analysis': `${HA}Whenever you cast an instant or sorcery spell with the chosen name, you may draw a card.`,
  "Muzzio's Preparations": `${HA}Each creature you control with the chosen name enters with an additional +1/+1 counter on it.`,
  'Natural Unity': `${HA}Creatures you control with the chosen name have "At the beginning of combat on your turn, you may pay {G}. If you do, put a +1/+1 counter on this creature."`,
  'Power Play': '(Start the game with this conspiracy face up in the command zone.)\nYou are the starting player. If multiple players would be the starting player, one of those players is chosen at random.',
  'Secret Summoning': `${HA}Whenever a creature you control with the chosen name enters, you may search your library for any number of cards with that name, reveal them, put them into your hand, then shuffle.`,
  'Secrets of Paradise': `${HA}Creatures you control with the chosen name have "{T}: Add one mana of any color."`,
  'Sentinel Dispatch': '(Start the game with this conspiracy face up in the command zone.)\nAt the beginning of the first upkeep, create a 1/1 colorless Construct artifact creature token with defender.',
  "Sovereign's Realm": '(Start the game with this conspiracy face up in the command zone.)\nYour starting deck can\'t have basic land cards and your starting hand size is five.\nExile a card from your hand: This turn, you may play basic lands from outside the game.',
  "Summoner's Bond": `${DA}Whenever you cast a creature spell with one of the chosen names, you may search your library for a creature card with the other chosen name, reveal it, put it into your hand, then shuffle.`,
  'Unexpected Potential': `${HA}You may spend mana as though it were mana of any color to cast spells with the chosen name.`,
  Worldknit: '(Start the game with this conspiracy face up in the command zone.)\nAs long as every card in your card pool started the game in your library or in the command zone, lands you control have "{T}: Add one mana of any color."',
};
const cong = (n: string): Card => card({ name: n, typeLine: 'Conspiracy', oracleText: TESTI[n], legality: 'banned' });
const terra = (n: string, k: string): Card => card({ name: n, typeLine: `Basic Land — ${n}`, oracleText: `({T}: Add {${k}}.)` });
const [PLAINS, ISLAND, SWAMP, MOUNTAIN, FOREST] = [terra('Plains', 'W'), terra('Island', 'U'), terra('Swamp', 'B'), terra('Mountain', 'R'), terra('Forest', 'G')];
const ORSO = creature('Orso', 2, 2, '', { manaCost: '{1}{G}', colors: ['G'] });
const LUPO = creature('Lupo', 3, 3, '', { manaCost: '{2}{G}', cmc: 3, colors: ['G'] });
const LAMPO = spell('Lampo deals 3 damage to any target.', 'Lampo', true, { manaCost: '{R}', cmc: 1 });

interface Opz { human?: boolean; altri?: Card[][]; seed?: number }
/** Una partita nuova: il giocatore 0 ha queste carte in più, tutti il resto Foreste. */
function nuova(carte: Card[], o: Opz = {}): GameState {
  return createGame([0, 1, 2, 3].map((i) => ({
    name: `G${i}`, isHuman: !!o.human && i === 0, commanders: [real('Tatyova, Benthic Druid')],
    cards: [...(i ? o.altri?.[i - 1] ?? [] : carte), ...Array.from({ length: 40 }, () => FOREST)],
  })), o.seed ?? 7);
}
const nome = (g: GameState, n: string) => {
  const ch = g.stack.at(-1)!.choice!;
  expect(ch.kind === 'opt' && ch.why).toBe('cong32:nome');
  const i = ch.kind === 'opt' ? ch.options.indexOf(n) : -1;
  expect(i).toBeGreaterThanOrEqual(0);
  perform(g, 0, { type: 'resolve', pick: [i] });
};
/** Partita dell'umano 0 con una congiura dal nome scelto, rivelata, nella prima fase principale. */
function gioca(n: string, scelti: string[], carte: Card[] = [ORSO, LUPO, LAMPO], rivela = true): Table {
  const g = nuova([cong(n), ...carte], { human: true });
  for (const x of scelti) nome(g, x);
  expect(g.stack).toEqual([]);
  g.active = g.waitingFor = 0;
  g.step = 'main1';
  for (const p of g.players) { p.kept = true; p.library.push(...p.hand); p.hand = []; }
  const t = Object.assign(Object.create(Table.prototype) as Table, { g });
  if (rivela && scelti.length) scopri(t);
  return t;
}
const congiura = (g: GameState, p = 0): CardObject => g.players[p].commandZone.find((o) => infoCongiura32(o))!;
const scopri = (t: Table) => { t.act({ type: 'graveReturn', card: congiura(t.g).id }, 0); expect(congiura(t.g).faceDown).toBeFalsy(); };
/** Risponde sì a tutto e fa scegliere l'IA per il resto. */
const avanti = (g: GameState) => { for (let i = 0; i < 80 && g.stack.length; i++) perform(g, g.waitingFor, decide(g, g.waitingFor)); };
/** Risolve fino a "paghi il costo?" e paga. */
const paga = (t: Table) => { t.resolve(); const ch = t.choice(); expect(ch?.kind === 'opt' && ch.options[0]).toBe('Non farlo'); t.pick([1]); };
const attacca = (t: Table, o: CardObject) => { t.act({ type: 'goToCombat' }, 0); avanti(t.g); t.act({ type: 'declareAttackers', attacks: [{ attacker: o.id, defender: 1 }] }, 0); };

describe('ondata 32: congiure', () => {
  it('tutte le carte sono lette per intero e non si lanciano', () => {
    expect(Object.keys(TESTI)).toHaveLength(23);
    for (const n of Object.keys(TESTI)) expect([n, scriptFor(cong(n)).unsupported]).toEqual([n, []]);
  });
  it('cominciano nella zona di comando, a faccia in giù se hanno un nome segreto, senza occupare il grimorio', () => {
    const g = nuova([cong('Immediate Action'), cong('Worldknit'), ORSO], { human: true });
    const p = g.players[0];
    expect(p.commandZone.map((o) => o.card.name)).toEqual(['Tatyova, Benthic Druid', 'Immediate Action', 'Worldknit']);
    expect(p.commandZone[1].faceDown).toBe(true);
    // La scelta viene prima della mano.
    expect([p.hand.length, p.library.length, g.waitingFor]).toEqual([0, 41, 0]);
    nome(g, 'Orso');
    expect([p.hand.length, p.library.length]).toEqual([7, 34]);
    expect(infoCongiura32(p.commandZone[1])).toEqual({ giu: true, nomi: ['Orso'] });
    expect(g.log.some((l) => l.text.includes('Orso'))).toBe(false);
    g.active = g.waitingFor = 0; g.step = 'main1';
    p.manaPool.push(...(['C', 'C', 'C', 'C', 'C'] as const));
    expect(castableCards(g, 0).some((o) => infoCongiura32(o))).toBe(false);
  });
  it('un mazzo senza congiure comincia come prima', () => {
    const g = nuova([]);
    expect(g.players.map((p) => [p.hand.length, p.commandZone.length])).toEqual(Array(4).fill([7, 1]));
    expect(g.emblems).toBeUndefined();
  });
  it('a faccia in giù non fanno nulla; si rivelano quando si ha la priorità, una volta sola', () => {
    const t = gioca('Immediate Action', ['Orso'], undefined, false);
    const o = t.field(ORSO, 0, { enteredTurn: t.g.turn });
    t.field(LUPO);
    t.act({ type: 'goToCombat' }, 0);
    expect(() => t.act({ type: 'declareAttackers', attacks: [{ attacker: o.id, defender: 1 }] }, 0)).toThrow();
    scopri(t);
    expect(graveReturnable(t.g, 0)).toEqual([]);
    t.act({ type: 'declareAttackers', attacks: [{ attacker: o.id, defender: 1 }] }, 0);
    expect(t.g.attacks.map((a) => a.attacker)).toEqual([o.id]);
  });
  it('nel turno di un avversario si riceve la priorità per rivelare quando serve', () => {
    const t = gioca('Assemble the Rank and Vile', ['Orso'], undefined, false);
    t.g.active = 1;
    expect(hasInstantAction(t.g, 0)).toBe(false);
    t.field(ORSO);
    expect(hasInstantAction(t.g, 0)).toBe(true);
    t.field(MOUNTAIN, 1);
    t.g.waitingFor = 1;
    const l = t.cast(LAMPO, { by: 1, noResolve: true, targets: [{ kind: 'perm', id: t.g.battlefield[0].obj.id }] });
    expect([l.card.name, t.g.waitingFor]).toEqual(['Lampo', 0]);
    t.field(SWAMP);
    scopri(t);
    paga(t);
    expect(t.tokens().map((x) => [power(x), x.tapped])).toEqual([[2, true]]);
  });
});

describe('ondata 32: le carte', () => {
  it("Adriana's Valor: chi attacca con quel nome diventa indistruttibile pagando {W}", () => {
    const t = gioca("Adriana's Valor", ['Orso']);
    const o = t.field(ORSO), l = t.field(LUPO), w = t.field(PLAINS);
    t.act({ type: 'goToCombat' }, 0);
    t.act({ type: 'declareAttackers', attacks: [{ attacker: o.id, defender: 1 }, { attacker: l.id, defender: 1 }] }, 0);
    expect(t.g.stack).toHaveLength(1);
    t.resolve();
    t.pick([0]);
    expect(t.perm(w).tapped).toBe(true);
    t.g.players[1].hand = [];
    const via = t.obj(spell('Destroy all creatures.', 'Ira', true), 0);
    t.g.players[0].hand.push(via);
    t.g.step = 'main2'; t.g.attacks = []; t.g.combatWindow = undefined; t.g.waitingFor = 0;
    t.cast(via);
    expect([t.onField(o), t.onField(l)]).toEqual([true, false]);
  });
  it('Assemble the Rank and Vile: senza pagare niente Zombie; le altre creature non hanno l’abilità', () => {
    const t = gioca('Assemble the Rank and Vile', ['Orso']);
    const o = t.field(ORSO), l = t.field(LUPO);
    t.field(SWAMP); t.field(SWAMP);
    t.castText('Destroy target creature.', [{ kind: 'perm', id: l.id }]);
    avanti(t.g);
    expect(t.tokens()).toHaveLength(0);
    t.castText('Destroy target creature.', [{ kind: 'perm', id: o.id }]);
    paga(t);
    expect(t.tokens().map((x) => [power(x), x.tapped])).toEqual([[2, true]]);
    expect(t.graveNames()).toContain('Orso');
  });
  it('Backup Plan: due mani, se ne tiene una e l’altra si rimescola', () => {
    const g = nuova([cong('Backup Plan'), ORSO, LUPO, LAMPO], { human: true });
    const ch = g.stack.at(-1)!.choice!;
    expect(ch.kind === 'opt' && ch.options.length).toBe(2);
    expect(g.players[0].hand).toHaveLength(0);
    const seconda = (g.players[0].x11!.mani32 as CardObject[][])[1].map((o) => o.id);
    perform(g, 0, { type: 'resolve', pick: [1] });
    expect(g.players[0].hand.map((o) => o.id)).toEqual(seconda);
    expect(g.players[0].library).toHaveLength(43 - 7);
    expect(g.step).toBe('mulligan');
    // E poi il mulligan normale, dal primo giocatore.
    expect(g.waitingFor).toBe(g.active);
    const ai = nuova([cong('Backup Plan'), ORSO, LUPO, LAMPO]);
    expect([ai.players[0].hand.length, ai.players[0].library.length, ai.stack.length]).toEqual([7, 36, 0]);
  });
  it("Brago's Favor: costa {1} in meno solo quella magia", () => {
    const t = gioca("Brago's Favor", ['Orso']);
    t.field(FOREST);
    const o = t.hand(ORSO), l = t.hand(creature('Altro', 2, 2, '', { manaCost: '{1}{G}' }));
    expect([!!planCast(t.g, 0, o), !!planCast(t.g, 0, l)]).toEqual([true, false]);
  });
  it('Double Stroke: copia la magia nominata con un nuovo bersaglio', () => {
    const t = gioca('Double Stroke', ['Lampo']);
    t.field(MOUNTAIN);
    t.cast(LAMPO, { targets: [{ kind: 'player', id: 1 }] });
    t.pick([0]);
    avanti(t.g);
    expect(t.life(1) + t.life(2) + t.life(3)).toBe(120 - 6);
    // Un'altra magia non si copia.
    t.castText('Target player loses 2 life.', [{ kind: 'player', id: 1 }]);
    expect(t.g.stack).toHaveLength(0);
  });
  it('Echoing Boon: solo se bersaglia una propria creatura con quel nome', () => {
    const t = gioca('Echoing Boon', ['Orso']);
    const o = t.field(ORSO), l = t.field(LUPO);
    t.castText('Put a +1/+1 counter on target creature.', [{ kind: 'perm', id: l.id }]);
    expect([t.perm(l).counters, t.g.stack.length]).toEqual([1, 0]);
    t.castText('Put a +1/+1 counter on target creature.', [{ kind: 'perm', id: o.id }]);
    t.pick([0]);
    avanti(t.g);
    expect((t.perm(l).counters ?? 0) + (t.perm(o).counters ?? 0)).toBe(3);
  });
  it("Emissary's Ploy: mana di qualsiasi colore per le creature col valore scelto", () => {
    const t = (() => {
      const g = nuova([cong("Emissary's Ploy"), ORSO], { human: true });
      expect(g.players[0].hand).toHaveLength(0);
      perform(g, 0, { type: 'resolve', pick: [1] });
      expect(g.players[0].hand).toHaveLength(7);
      g.active = g.waitingFor = 0; g.step = 'main1'; g.players[0].hand = [];
      return Object.assign(Object.create(Table.prototype) as Table, { g });
    })();
    for (let i = 0; i < 3; i++) t.field(ISLAND);
    expect(!!planCast(t.g, 0, t.hand(ORSO))).toBe(true);
    expect(!!planCast(t.g, 0, t.hand(LUPO))).toBe(false);
    expect(!!planCast(t.g, 0, t.hand(spell('Draw a card.', 'Verde', false, { manaCost: '{1}{G}', cmc: 2 })))).toBe(false);
    // L'avversario non ne approfitta.
    t.field(ISLAND, 1); t.field(ISLAND, 1);
    expect(!!planCast(t.g, 1, t.hand(ORSO, 1))).toBe(false);
  });
  it('Hired Heist: danno da combattimento a un giocatore, {U}, una carta', () => {
    const t = gioca('Hired Heist', ['Orso']);
    const o = t.field(ORSO);
    t.field(ISLAND);
    const n = t.g.players[0].hand.length;
    attacca(t, o);
    for (let i = 0; i < 30 && t.g.step === 'block'; i++) perform(t.g, t.g.waitingFor, t.g.stack.length ? { type: 'pass' } : { type: 'declareBlockers', blocks: [] });
    expect(t.life(1)).toBe(38);
    avanti(t.g);
    expect(t.g.players[0].hand.length).toBe(n + 1);
  });
  it('Hold the Perimeter e Sentinel Dispatch: solo i primi mantenimenti', () => {
    const g = nuova([cong('Hold the Perimeter'), cong('Sentinel Dispatch')]);
    const nate = () => g.players.map((p) => g.battlefield.filter((x) => x.controller === p.id && (x.obj.token || x.obj.isToken)).map((x) => `${power(x)}/${toughness(x)}`).sort().join(' '));
    for (let i = 0; i < 4000 && g.turn < 7; i++) perform(g, g.waitingFor, g.step === 'main1' && !g.stack.length ? { type: 'endTurn' } : decide(g, g.waitingFor));
    expect(g.turn).toBe(7);
    expect(nate()).toEqual(['1/1 1/2', '1/1', '1/1', '1/1']);
    const goblin = g.battlefield.find((x) => x.controller === 1 && x.obj.isToken)!;
    expect([goblin.obj.card.colors, goblin.obj.card.oracleText]).toEqual([['R'], "~ can't block."]);
  });
  it('Incendiary Dissent: {R}: +1/+0 solo alla creatura nominata', () => {
    const t = gioca('Incendiary Dissent', ['Orso']);
    const o = t.field(ORSO), l = t.field(LUPO);
    t.field(MOUNTAIN); t.field(MOUNTAIN);
    t.castText('You gain 1 life.');
    expect([scriptFor(t.perm(o).obj.card).activated.length, scriptFor(t.perm(l).obj.card).activated.length]).toEqual([1, 0]);
    t.activate(o); t.activate(o);
    expect(power(t.perm(o))).toBe(4);
  });
  it('Iterative Analysis: pesca lanciando la magia nominata', () => {
    const t = gioca('Iterative Analysis', ['Lampo']);
    t.field(MOUNTAIN);
    t.cast(LAMPO, { targets: [{ kind: 'player', id: 1 }] });
    t.pick([0]);
    avanti(t.g);
    expect([t.g.players[0].hand.length, t.life(1)]).toEqual([1, 37]);
  });
  it("Muzzio's Preparations: un segnalino in più entrando, anche per le pedine copia", () => {
    const t = gioca("Muzzio's Preparations", ['Orso']);
    for (let i = 0; i < 6; i++) t.field(FOREST);
    const o = t.cast(ORSO), l = t.cast(LUPO);
    expect([t.perm(o).counters, t.perm(l).counters ?? 0]).toEqual([1, 0]);
    t.castText('Create a token that\'s a copy of target creature you control.', [{ kind: 'perm', id: o.id }]);
    expect(t.g.battlefield.filter((x) => x.obj.card.name === 'Orso').map((x) => x.counters)).toEqual([1, 1]);
  });
  it('Natural Unity: a inizio combattimento {G} per un segnalino', () => {
    const t = gioca('Natural Unity', ['Orso']);
    const o = t.field(ORSO);
    t.field(LUPO); t.field(FOREST);
    t.castText('You gain 1 life.');
    t.act({ type: 'goToCombat' }, 0);
    expect(t.g.stack).toHaveLength(1);
    paga(t);
    expect(t.perm(o).counters).toBe(1);
  });
  it('Power Play: comincia chi ce l’ha; con due, uno dei due', () => {
    for (let seed = 1; seed < 12; seed++) {
      expect(nuova([cong('Power Play')], { seed }).active).toBe(0);
      expect([0, 2]).toContain(nuova([cong('Power Play')], { seed, altri: [[], [cong('Power Play')]] }).active);
    }
  });
  it('Secret Summoning: cerca tutte le copie', () => {
    const t = gioca('Secret Summoning', ['Orso'], [ORSO, ORSO, ORSO, LUPO]);
    t.field(FOREST); t.field(FOREST);
    t.cast(ORSO);
    t.pick([0]);
    const ch = t.choice();
    expect(ch?.kind === 'opt' && [ch.options, ch.min]).toEqual([['Orso', 'Orso', 'Orso'], 0]);
    t.pick([0, 1]);
    expect(t.handNames()).toEqual(['Orso', 'Orso']);
  });
  it('Secrets of Paradise: la creatura nominata dà mana', () => {
    const t = gioca('Secrets of Paradise', ['Orso']);
    const o = t.field(ORSO);
    t.field(LUPO);
    t.castText('You gain 1 life.');
    expect(!!planCast(t.g, 0, t.hand(LAMPO))).toBe(true);
    t.act({ type: 'activateMana', perm: o.id, choice: 'U' }, 0);
    expect(t.g.players[0].manaPool).toEqual(['U']);
  });
  it("Sovereign's Realm: mano di cinque carte e terre base da fuori partita", () => {
    const g = nuova([cong("Sovereign's Realm"), ORSO, LUPO], { human: true });
    expect(g.players[0].hand).toHaveLength(5);
    g.active = g.waitingFor = 0;
    perform(g, 0, { type: 'mulligan' });
    expect(g.players[0].hand).toHaveLength(5);
    g.step = 'main1'; g.players[0].hand = [];
    const t = Object.assign(Object.create(Table.prototype) as Table, { g });
    t.hand(ORSO); t.hand(LUPO);
    t.act({ type: 'graveReturn', card: congiura(g).id }, 0);
    t.pick([0]);
    avanti(g);
    expect(t.exileNames().filter((n) => n === 'Orso' || n === 'Lupo')).toHaveLength(1);
    expect(playableLands(g, 0).map((o) => o.card.name)).toEqual(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Wastes']);
    const isola = playableLands(g, 0)[1];
    t.act({ type: 'playLand', card: isola.id }, 0);
    expect(t.fieldNames(0)).toEqual(['Island']);
    expect(playableLands(g, 0)).toEqual([]);
    // A fine turno le altre non ci sono più.
    t.act({ type: 'endTurn' }, 0);
    expect(t.exileNames().length).toBe(1);
  });
  it("Summoner's Bond: due nomi, lanciandone uno si cerca l'altro", () => {
    const t = gioca("Summoner's Bond", ['Orso', 'Lupo']);
    for (let i = 0; i < 5; i++) t.field(FOREST);
    t.cast(ORSO);
    t.pick([0]);
    t.pick([0]);
    avanti(t.g);
    expect(t.handNames()).toEqual(['Lupo']);
    t.cast(t.g.players[0].hand[0]);
    t.pick([0]);
    avanti(t.g);
    expect(t.handNames()).toEqual(['Orso']);
  });
  it('Unexpected Potential: mana di qualsiasi colore per la magia nominata', () => {
    const t = gioca('Unexpected Potential', ['Lampo']);
    t.field(ISLAND);
    expect(!!planCast(t.g, 0, t.hand(LAMPO))).toBe(true);
    expect(!!planCast(t.g, 0, t.hand(spell('Draw a card.', 'Rosso', false, { manaCost: '{R}', cmc: 1 })))).toBe(false);
  });
  it('Worldknit: le terre danno mana di qualsiasi colore; Advantageous Proclamation non cambia la partita', () => {
    const t = gioca('Worldknit', [], [cong('Advantageous Proclamation')]);
    t.field(FOREST); t.field(FOREST, 1);
    t.castText('You gain 1 life.');
    expect(!!planCast(t.g, 0, t.hand(LAMPO))).toBe(true);
    expect(!!planCast(t.g, 1, t.hand(LAMPO, 1))).toBe(false);
  });
});

describe('ondata 32: le congiure in mano all’IA', () => {
  it('sceglie una carta del suo mazzo e la rivela quando serve', () => {
    const g = nuova([cong('Double Stroke'), cong('Secret Summoning'), cong("Summoner's Bond"), LAMPO, ORSO, ORSO, ORSO, LUPO]);
    const c = g.players[0].commandZone.slice(1);
    expect(infoCongiura32(c[0])).toEqual({ giu: true, nomi: ['Lampo'] });
    expect(infoCongiura32(c[1])).toEqual({ giu: true, nomi: ['Orso'] });
    expect(infoCongiura32(c[2])!.nomi).toHaveLength(2);
    expect(new Set(infoCongiura32(c[2])!.nomi).size).toBe(2);
    g.active = g.waitingFor = 0; g.step = 'main1';
    g.players[0].hand = [];
    expect(decide(g, 0).type).not.toBe('graveReturn');
    g.players[0].hand = [{ id: g.nextId++, card: LAMPO, owner: 0, isCommander: false }];
    expect(decide(g, 0)).toEqual({ type: 'graveReturn', card: c[0].id });
    perform(g, 0, { type: 'graveReturn', card: c[0].id });
    expect(c[0].faceDown).toBeFalsy();
  });
  it('partite intere con tutte le congiure arrivano avanti senza errori', () => {
    const tutte = Object.keys(TESTI).map(cong);
    const mazzo = [...Array.from({ length: 12 }, () => ORSO), ...Array.from({ length: 8 }, () => LUPO), ...Array.from({ length: 8 }, () => LAMPO), ...Array.from({ length: 6 }, () => MOUNTAIN)];
    for (const seed of [3]) {
      const g = nuova([...tutte, ...mazzo], { seed, altri: [[...tutte, ...mazzo], mazzo, [...tutte, ...mazzo]] });
      const n = runAI(g, 700);
      expect(n).toBeGreaterThan(100);
      expect(g.step === 'gameOver' || g.turn > 8).toBe(true);
      for (const p of [0, 1, 3]) if (!g.players[p].lost) expect([seed, p, g.players[p].commandZone.filter((o) => o.faceDown).length < 10]).toEqual([seed, p, true]);
    }
    // L'IA prova le mosse prima di giocarle: 700 decisioni durano circa 40 secondi, oltre 60 sulle macchine lente di GitHub.
  }, 240_000);
});
