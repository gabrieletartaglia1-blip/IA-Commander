import { describe, expect, it } from 'vitest';
import { ante32, livello32, perform, power, runAI, scriptFor, toughness, playableLands, castableCards, legalTargets, untapStep } from '../src/index.ts';
import { LAND, Table, card, cardTest, creature, real, spell, table } from './harness.ts';
const ANTE = (n: string) => `Remove ${n} from your deck before playing if you're not playing for ante.`;
const c = (name: string, typeLine: string, manaCost: string, cmc: number, oracleText: string, x: object = {}) => card({ name, typeLine, manaCost, cmc, oracleText, colors: [...new Set((manaCost.match(/[WUBRG]/g) ?? []))] as never, ...x });
/** Le carte del gruppo, col testo Oracle completo. */
export const C = {
  quoz: c('Amulet of Quoz', 'Artifact', '{6}', 6, `${ANTE('Amulet of Quoz')}\n{T}, Sacrifice Amulet of Quoz: Target opponent may ante the top card of their library. If they don't, you flip a coin. If you win the flip, that player loses the game. If you lose the flip, you lose the game. Activate only during your upkeep.`),
  balance: c('Balance', 'Sorcery', '{1}{W}', 2, 'Each player chooses a number of lands they control equal to the number of lands controlled by the player who controls the fewest, then sacrifices the rest. Players discard cards and sacrifice creatures the same way.'),
  tablet: c('Bronze Tablet', 'Artifact', '{6}', 6, `${ANTE('Bronze Tablet')}\nBronze Tablet enters tapped.\n{4}, {T}: Exile Bronze Tablet and target nontoken permanent an opponent owns. That player may pay 10 life. If they do, put Bronze Tablet into its owner's graveyard. Otherwise, that player owns Bronze Tablet and you own the other exiled card.`),
  channel: c('Channel', 'Sorcery', '{G}{G}', 2, 'Until end of turn, any time you could activate a mana ability, you may pay 1 life. If you do, add {C}.'),
  orb: c('Chaos Orb', 'Artifact', '{2}', 2, '{1}, {T}: If Chaos Orb is on the battlefield, flip Chaos Orb onto the battlefield from a height of at least one foot. If Chaos Orb turns over completely at least once during the flip, destroy all nontoken permanents it touches. Then destroy Chaos Orb.'),
  contract: c('Contract from Below', 'Sorcery', '{B}', 1, `${ANTE('Contract from Below')}\nDiscard your hand, ante the top card of your library, then draw seven cards.`),
  darkpact: c('Darkpact', 'Sorcery', '{B}{B}{B}', 3, `${ANTE('Darkpact')}\nYou own target card in the ante. Exchange that card with the top card of your library.`),
  attorney: c('Demonic Attorney', 'Sorcery', '{1}{B}{B}', 3, `${ANTE('Demonic Attorney')}\nEach player antes the top card of their library.`),
  emrakul: c('Emrakul, the Aeons Torn', 'Legendary Creature — Eldrazi', '{15}', 15, "This spell can't be countered.\nWhen you cast this spell, take an extra turn after this one.\nFlying, protection from spells that are one or more colors, annihilator 6\nWhen Emrakul is put into a graveyard from anywhere, its owner shuffles their graveyard into their library.", { power: '15', toughness: '15', keywords: ['Flying', 'Protection', 'Annihilator'] }),
  star: c('Falling Star', 'Sorcery', '{2}{R}', 3, "Flip Falling Star onto the playing area from a height of at least one foot. Falling Star deals 3 damage to each creature it lands on. Tap all creatures dealt damage by Falling Star. If Falling Star doesn't turn completely over at least once during the flip, it has no effect."),
  fastbond: c('Fastbond', 'Enchantment', '{G}', 1, "You may play any number of lands on each of your turns.\nWhenever you play a land, if it wasn't the first land you played this turn, Fastbond deals 1 damage to you."),
  flash: c('Flash', 'Instant', '{1}{U}', 2, 'You may put a creature card from your hand onto the battlefield. If you do, sacrifice it unless you pay its mana cost reduced by {2}.'),
  imprison: c('Imprison', 'Enchantment — Aura', '{B}', 1, "Enchant creature\nWhenever a player activates an ability of enchanted creature with {T} in its activation cost that isn't a mana ability, you may pay {1}. If you do, counter that ability. If you don't, destroy Imprison.\nWhenever enchanted creature attacks or blocks, you may pay {1}. If you do, tap the creature, remove it from combat, and creatures it was blocking that had become blocked by only that creature this combat become unblocked. If you don't, destroy Imprison."),
  prejudice: c('Invoke Prejudice', 'Enchantment', '{U}{U}{U}{U}', 4, "Whenever an opponent casts a creature spell that doesn't share a color with a creature you control, counter that spell unless that player pays {X}, where X is its mana value."),
  bird: c('Jeweled Bird', 'Artifact', '{1}', 1, `${ANTE('Jeweled Bird')}\n{T}: Ante Jeweled Bird. If you do, put all other cards you own from the ante into your graveyard, then draw a card.`),
  jihad: c('Jihad', 'Enchantment', '{W}{W}{W}', 3, 'As Jihad enters, choose a color and an opponent.\nWhite creatures get +2/+1 as long as the chosen player controls a nontoken permanent of the chosen color.\nWhen the chosen player controls no nontoken permanents of the chosen color, sacrifice Jihad.'),
  limited: c('Limited Resources', 'Enchantment', '{W}', 1, "When Limited Resources enters, each player chooses five lands they control and sacrifices the rest.\nPlayers can't play lands as long as ten or more lands are on the battlefield."),
  nadu: c('Nadu, Winged Wisdom', 'Legendary Creature — Bird Wizard', '{1}{G}{U}', 3, 'Flying\nCreatures you control have "Whenever this creature becomes the target of a spell or ability, reveal the top card of your library. If it\'s a land card, put it onto the battlefield. Otherwise, put it into your hand. This ability triggers only twice each turn."', { power: '3', toughness: '4', keywords: ['Flying'] }),
  prophet: c('Prophet of Kruphix', 'Creature — Human Wizard', '{3}{G}{U}', 5, "Untap all creatures and lands you control during each other player's untap step.\nYou may cast creature spells as though they had flash.", { power: '2', toughness: '3' }),
  rebirth: c('Rebirth', 'Sorcery', '{3}{G}{G}{G}', 6, `${ANTE('Rebirth')}\nEach player may ante the top card of their library. If a player does, that player's life total becomes 20.`),
  shah: c('Shahrazad', 'Sorcery', '{W}{W}', 2, "Players play a Magic subgame, using their libraries as their decks. Each player who doesn't win the subgame loses half their life, rounded up."),
  titan: c('Sundering Titan', 'Artifact Creature — Golem', '{8}', 8, 'When Sundering Titan enters or leaves the battlefield, choose a land of each basic land type, then destroy those lands.', { power: '7', toughness: '10' }),
  efreet: c('Tempest Efreet', 'Creature — Efreet', '{1}{R}{R}{R}', 4, `${ANTE('Tempest Efreet')}\n{T}, Sacrifice Tempest Efreet: Target opponent may pay 10 life. If that player doesn't, they reveal a card at random from their hand. Exchange ownership of the revealed card and Tempest Efreet. Put the revealed card into your hand and Tempest Efreet from anywhere into that player's graveyard. This change in ownership is permanent.`, { power: '3', toughness: '3' }),
  vault: c('Time Vault', 'Artifact', '{2}', 2, "Time Vault enters tapped.\nTime Vault doesn't untap during your untap step.\nIf you would begin your turn while Time Vault is tapped, you may skip that turn instead. If you do, untap Time Vault.\n{T}: Take an extra turn after this one."),
  fiends: c('Timmerian Fiends', 'Creature — Horror', '{1}{B}{B}', 3, `${ANTE('Timmerian Fiends')}\n{B}{B}{B}, Sacrifice Timmerian Fiends: The owner of target artifact may ante the top card of their library. If that player doesn't, exchange ownership of that artifact and Timmerian Fiends. Put the artifact card into your graveyard and Timmerian Fiends from anywhere into that player's graveyard. This change in ownership is permanent.`, { power: '1', toughness: '1' }),
  trade: c('Trade Secrets', 'Sorcery', '{1}{U}{U}', 3, 'Target opponent draws two cards, then you draw up to four cards. That opponent may repeat this process as many times as they choose.'),
};

const ID = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const G = (id: number) => ({ kind: 'player' as const, id });
/** Mana in riserva, per pagare senza terre. */
const mana = (t: Table, m: string, p = 0) => { t.g.players[p].manaPool = [...m] as never; };
const lancia = (t: Table, cd: Parameters<Table['cast']>[0], m: string, targets: Parameters<Table['cast']>[1] = {}) => { mana(t, m, targets.by ?? 0); return t.cast(cd, targets); };
/** Risponde sì (0) o no (1), o con un indice, alla scelta in cima, di chiunque sia. */
const rispondi = (t: Table, ...picks: number[]) => { const c = t.g.stack.at(-1)!; expect(c.choice).toBeTruthy(); perform(t.g, c.controller, { type: 'resolve', pick: picks }); t.resolve(); };
/** Finisce il turno di chi è attivo e arriva al prossimo che deve agire. */
const passaTurno = (t: Table) => { const n = t.g.turn; for (let i = 0; i < 30 && t.g.turn === n && !t.choice(); i++) t.g.stack.length ? t.resolve() : perform(t.g, t.g.waitingFor, t.g.step === 'discard' ? { type: 'discard', cards: t.g.players[t.g.active].hand.slice(0, t.g.players[t.g.active].hand.length - 7).map((o) => o.id) } : t.g.step === 'attack' ? { type: 'declareAttackers', attacks: [] } : { type: 'endTurn' }); };
const semi = Array.from({ length: 40 }, (_, i) => i + 1);

describe('Ondata 32, gruppo f: lettura', () => {
  it('tutte le carte si leggono per intero', () => { for (const x of Object.values(C)) expect([x.name, scriptFor(x).unsupported]).toEqual([x.name, []]); });
});

describe('Ondata 32, gruppo f: ante', () => {
  cardTest('Demonic Attorney', 'ognuno punta la prima carta: fuori da ogni zona, col proprietario', (t) => {
    const n = t.g.players.map((p) => p.library.length);
    const top = t.g.players.map((p) => p.library[0].id);
    lancia(t, C.attorney, 'BBB');
    expect(ante32(t.g).map((o) => o.id)).toEqual(top);
    expect(ante32(t.g).map((o) => o.owner)).toEqual([0, 1, 2, 3]);
    expect(t.g.players.map((p) => p.library.length)).toEqual(n.map((x) => x - 1));
    expect(JSON.parse(JSON.stringify(t.g)).x11.ante32).toHaveLength(4);
  });
  cardTest('Contract from Below', 'scarta la mano, punta la cima e pesca sette', (t) => {
    t.hand(LAND); t.hand(LAND); const a = t.top(creature('Puntata')); t.top(creature('Mai'));
    t.g.players[0].library.shift();
    lancia(t, C.contract, 'B');
    expect(ante32(t.g).map((o) => o.id)).toEqual([a.id]);
    expect(t.g.players[0].hand).toHaveLength(7);
    expect(t.graveNames()).toEqual(expect.arrayContaining(['Terra', 'Contract from Below']));
  });
  cardTest('Darkpact', 'senza carte puntate non si lancia; poi ne prende una e la scambia con la cima', (t) => {
    const d = t.hand(C.darkpact); mana(t, 'BBB');
    expect(castableCards(t.g, 0)).not.toContain(d);
    const sua = t.top(creature('Tesoro altrui', 5, 5), 1), mia = t.top(creature('Mia'));
    t.g.players[1].library.shift(); (t.g.x11 ??= {}).ante32 = [sua] as never;
    expect(castableCards(t.g, 0)).toContain(d);
    t.cast(d);
    rispondi(t, 0);
    expect(t.g.players[0].library[0].id).toBe(sua.id);
    expect(sua.owner).toBe(0);
    expect(ante32(t.g).map((o) => o.id)).toEqual([mia.id]);
  }, { human: true });
  cardTest('Jeweled Bird', 'si punta, riprende le altre tue carte puntate e pesca', (t) => {
    const b = t.field(C.bird), mia = t.obj(creature('Mia')), sua = t.obj(creature('Sua'), 1);
    (t.g.x11 ??= {}).ante32 = [mia, sua] as never;
    t.activate(b);
    expect(ante32(t.g).map((o) => o.id)).toEqual([sua.id, b.id]);
    expect(t.graveNames()).toEqual(['Mia']);
    expect(t.g.players[0].hand).toHaveLength(1);
    expect(t.exileNames()).toEqual([]);
  });
  cardTest('Rebirth', 'chi punta va a 20 punti vita, gli altri no', (t) => {
    t.g.players[1].life = 5; t.g.players[2].life = 33; t.g.players[0].life = 7;
    lancia(t, C.rebirth, 'GGGGGG');
    rispondi(t, 1);
    expect(t.g.players.map((p) => p.life)).toEqual([7, 20, 33, 40]);
    expect(ante32(t.g).map((o) => o.owner)).toEqual([1]);
  }, { human: true });
  it('Amulet of Quoz: l\'avversario punta una carta oppure la moneta decide chi perde', () => {
    const apri = (t: Table) => { t.g.step = 'upkeep'; t.g.stepWin = { key: 'x', step: 'upkeep', passed: [], open: true }; };
    const t = table(); apri(t);
    const a = t.field(C.quoz);
    t.activate(a, 0, { targets: [G(1)] });
    expect(ante32(t.g).map((o) => o.owner)).toEqual([1]);
    expect(t.g.players.some((p) => p.lost)).toBe(false);
    const esiti = new Set<number>();
    for (const seed of semi.slice(0, 12)) {
      const u = table({ seed }); apri(u); u.g.players[1].library = [];
      u.activate(u.field(C.quoz), 0, { targets: [G(1)] });
      const persi = u.g.players.filter((p) => p.lost && !/grimorio/.test(p.lostReason ?? '')).map((p) => p.id);
      expect(persi).toHaveLength(1);
      esiti.add(persi[0]);
    }
    expect([...esiti].sort()).toEqual([0, 1]);
  });
  cardTest('Amulet of Quoz', 'fuori dal mantenimento non si attiva; nel tuo mantenimento il motore lo chiede', (t) => {
    const a = t.field(C.quoz);
    expect(() => t.activate(a, 0, { targets: [G(1)] })).toThrow();
    t.g.active = 3; t.g.waitingFor = 3;
    passaTurno(t);
    expect(t.g.step).toBe('upkeep');
    expect(t.g.active).toBe(0);
    rispondi(t, 1);
    expect(t.onField(a)).toBe(false);
    expect(ante32(t.g)).toHaveLength(1);
  }, { human: true });
});

describe('Ondata 32, gruppo f: cambi di proprietario', () => {
  cardTest('Bronze Tablet', 'senza pagare, le due carte esiliate cambiano proprietario', (t) => {
    const b = t.field(C.tablet), x = t.field(creature('Orso'), 1); t.g.players[1].life = 15; mana(t, 'CCCC');
    t.activate(b, 0, { targets: [ID(x)] });
    expect([b.owner, x.owner]).toEqual([1, 0]);
    expect(t.exileNames(0)).toEqual(['Orso']);
    expect(t.exileNames(1)).toEqual(['Bronze Tablet']);
  });
  cardTest('Bronze Tablet', 'pagando 10 punti vita va nel cimitero e nessuno cambia proprietario', (t) => {
    const b = t.field(C.tablet, 1), x = t.field(creature('Orso')); t.g.active = 1; t.g.waitingFor = 1; mana(t, 'CCCC', 1);
    t.activate(b, 0, { targets: [ID(x)] });
    rispondi(t, 0);
    expect(t.life()).toBe(30);
    expect(t.graveNames(1)).toEqual(['Bronze Tablet']);
    expect([b.owner, x.owner]).toEqual([1, 0]);
    expect(t.exileNames(0)).toEqual(['Orso']);
  }, { human: true });
  cardTest('Tempest Efreet', 'scambia l\'Efreet con una carta a caso della mano', (t) => {
    const e = t.field(C.efreet), x = t.hand(creature('Asso'), 1); t.g.players[1].life = 15;
    t.activate(e, 0, { targets: [G(1)] });
    expect(t.handNames()).toEqual(['Asso']);
    expect(x.owner).toBe(0);
    expect(e.owner).toBe(1);
    expect(t.graveNames(1)).toEqual(['Tempest Efreet']);
    expect(t.graveNames(0)).toEqual([]);
  });
  cardTest('Timmerian Fiends', 'prende l\'artefatto se il proprietario non punta', (t) => {
    const f = t.field(C.fiends), x = t.field(card({ name: 'Mox', typeLine: 'Artifact', oracleText: '' }), 1); mana(t, 'BBB');
    t.activate(f, 0, { targets: [ID(x)] });
    expect([x.owner, f.owner]).toEqual([0, 1]);
    expect(t.graveNames(0)).toEqual(['Mox']);
    expect(t.graveNames(1)).toEqual(['Timmerian Fiends']);
  });
  cardTest('Timmerian Fiends', 'puntando una carta il proprietario salva l\'artefatto', (t) => {
    const f = t.field(C.fiends), x = t.field(card({ name: 'Colosso', typeLine: 'Artifact', oracleText: '', cmc: 9 }), 1); mana(t, 'BBB');
    t.activate(f, 0, { targets: [ID(x)] });
    expect(t.onField(x)).toBe(true);
    expect(ante32(t.g).map((o) => o.owner)).toEqual([1]);
  });
});

describe('Ondata 32, gruppo f: destrezza simulata', () => {
  it('Chaos Orb: tocca da zero a tre permanenti, risparmia le pedine e si distrugge sempre', () => {
    const casi = new Set<number>();
    for (const seed of semi) {
      const t = table({ seed }), orb = t.field(C.orb), l = [1, 2, 3, 4, 5].map((i) => t.field(creature(`O${i}`), 1)); mana(t, 'C');
      const mio = t.field(LAND);
      t.activate(orb);
      expect(t.onField(orb)).toBe(false);
      expect(t.onField(mio)).toBe(true);
      casi.add(l.filter((x) => !t.onField(x)).length);
    }
    expect([...casi].sort()).toEqual([0, 1, 2]); // la prima del campo ha un vicino solo
    const m = new Set<number>();
    for (const seed of semi) {
      const t = table({ seed }), orb = t.field(C.orb), l = [1, 2, 9, 4, 5].map((i) => t.field(creature(`O${i}`, i, i), 1)); mana(t, 'C');
      t.activate(orb);
      const via = l.map((x, i) => (t.onField(x) ? -1 : i)).filter((i) => i >= 0);
      if (via.length) expect(via).toContain(2); // l'IA mira la più forte, che ha un vicino per lato
      m.add(via.length);
    }
    expect([...m].sort()).toEqual([0, 1, 2, 3]);
  });
  cardTest('Chaos Orb', 'il giocatore umano sceglie a che cosa mirare', (t) => {
    const orb = t.field(C.orb), a = t.field(creature('A'), 1), b = t.field(creature('B'), 2); mana(t, 'C');
    t.activate(orb);
    const ch = t.choice(); expect(ch?.kind === 'opt' && ch.ids).toEqual(expect.arrayContaining([a.id, b.id]));
    rispondi(t, ch?.kind === 'opt' ? ch.ids!.indexOf(b.id) : 0);
    expect(t.onField(a)).toBe(true);
    expect(t.onField(orb)).toBe(false);
  }, { human: true });
  it('Falling Star: 3 danni e TAPpa chi li riceve, oppure nulla', () => {
    const casi = new Set<number>();
    for (const seed of semi) {
      const t = table({ seed }), l = [4, 5, 6].map((k) => t.field(creature(`O${k}`, 1, k), 1));
      lancia(t, C.star, 'RCC');
      const hit = l.filter((x) => t.perm(x).damage === 3);
      expect(l.filter((x) => t.perm(x).tapped)).toEqual(hit);
      casi.add(hit.length);
    }
    expect(casi.has(0)).toBe(true);
    expect(casi.has(1)).toBe(true);
    expect(casi.has(2)).toBe(true);
  });
});

describe('Ondata 32, gruppo f: magie', () => {
  cardTest('Balance', 'terre, mani e creature al livello di chi ne ha meno', (t) => {
    t.fieldN(LAND, 5); t.fieldN(LAND, 2, 1); t.fieldN(LAND, 3, 2); t.fieldN(LAND, 4, 3);
    for (const p of [0, 1, 2, 3]) for (let i = 0; i <= p; i++) t.hand(creature(`M${p}${i}`), p);
    t.field(creature('Mia')); t.fieldN(creature('Sue'), 3, 1); t.field(creature('X'), 2); t.fieldN(creature('Y'), 2, 3);
    lancia(t, C.balance, 'WC');
    for (const p of [0, 1, 2, 3]) {
      expect(t.g.battlefield.filter((x) => x.controller === p && x.obj.card.name === 'Terra')).toHaveLength(2);
      expect(t.g.players[p].hand).toHaveLength(1);
      expect(t.g.battlefield.filter((x) => x.controller === p && /Creature/.test(x.obj.card.typeLine))).toHaveLength(1);
    }
  });
  cardTest('Balance', 'l\'umano sceglie quali terre tenere', (t) => {
    const l = t.fieldN(LAND, 3); t.field(LAND, 1); t.field(LAND, 2); t.field(LAND, 3);
    lancia(t, C.balance, 'WC');
    const ch = t.choice(); rispondi(t, ch?.kind === 'opt' ? ch.ids!.indexOf(l[1].id) : -1);
    expect(l.map((x) => t.onField(x))).toEqual([false, true, false]);
  }, { human: true });
  cardTest('Channel', 'l\'umano paga 1 vita per {C} quando vuole, solo fino a fine turno', (t) => {
    expect(() => t.act({ type: 'life32' })).toThrow();
    lancia(t, C.channel, 'GG');
    for (let i = 0; i < 6; i++) t.act({ type: 'life32' });
    expect(t.life()).toBe(34);
    expect(t.g.players[0].manaPool).toEqual([...'CCCCCC']);
    t.cast(card({ name: 'Colosso', typeLine: 'Artifact Creature — Golem', oracleText: '', manaCost: '{6}', cmc: 6, power: '6', toughness: '6' }));
    expect(t.fieldNames(0)).toContain('Colosso');
    t.g.turn += 4;
    expect(() => t.act({ type: 'life32' })).toThrow();
  }, { human: true });
  cardTest('Channel', 'l\'IA lo usa per lanciare una magia che non potrebbe pagare', (t) => {
    t.fieldN(real('Forest'), 3);
    const e = t.hand(card({ name: 'Colosso', typeLine: 'Artifact Creature — Golem', oracleText: '', manaCost: '{11}', cmc: 11, power: '11', toughness: '11' })); t.hand(C.channel);
    for (let i = 0; i < 6 && !t.onField(e); i++) runAI(t.g, 1);
    expect(t.onField(e)).toBe(true);
    expect(t.life()).toBe(30);
  });
  cardTest('Flash', 'paga il costo ridotto di {2} e la creatura resta', (t) => {
    const o = t.hand(creature('Bestia', 4, 4, '', { manaCost: '{3}{G}', cmc: 4 })); mana(t, 'UCCG');
    t.cast(C.flash);
    rispondi(t, 0); rispondi(t, 0);
    expect(t.onField(o)).toBe(true);
    expect(t.g.players[0].manaPool).toEqual([]);
  }, { human: true });
  cardTest('Flash', 'senza pagare la creatura si sacrifica (e muore davvero)', (t) => {
    const o = t.hand(creature('Bestia', 4, 4, 'When Bestia dies, you gain 3 life.', { manaCost: '{3}{G}', cmc: 4 })); mana(t, 'UCCG');
    t.cast(C.flash);
    rispondi(t, 0); rispondi(t, 1);
    expect(t.onField(o)).toBe(false);
    expect(t.graveNames()).toContain('Bestia');
    expect(t.life()).toBe(43);
  }, { human: true });
  cardTest('Trade Secrets', 'due carte a lui, fino a quattro a te, e può ripetere', (t) => {
    t.g.active = 1; t.g.waitingFor = 1;
    lancia(t, C.trade, 'UUC', { by: 1, targets: [G(0)] });
    expect([t.g.players[0].hand.length, t.g.players[1].hand.length]).toEqual([2, 4]);
    rispondi(t, 0);
    expect([t.g.players[0].hand.length, t.g.players[1].hand.length]).toEqual([4, 8]);
    rispondi(t, 0);
    rispondi(t, 1);
    expect([t.g.players[0].hand.length, t.g.players[1].hand.length]).toEqual([6, 12]);
    expect(t.choice()).toBeUndefined();
  }, { human: true });
});

describe('Ondata 32, gruppo f: permanenti', () => {
  cardTest('Emrakul, the Aeons Torn', 'le magie colorate non la toccano, abilità e magie incolori sì; annientatore 6', (t) => {
    const e = t.field(C.emrakul); t.castText('You gain 1 life.');
    const rossa = t.obj(spell('Destroy target creature.', 'Rossa', true, { colors: ['R'], manaCost: '{R}' }), 1), grigia = t.obj(spell('Destroy target creature.', 'Grigia', true), 1);
    const fx = scriptFor(rossa.card).spellEffects[0];
    const puo = (src: typeof rossa) => legalTargets(t.g, 1, fx, src).some((x) => x.kind === 'perm' && x.id === e.id);
    expect(puo(rossa)).toBe(false);
    expect(puo(grigia)).toBe(true);
    expect(puo(t.field(creature('Mago', 1, 1, '{T}: Destroy target creature.', { colors: ['R'] }), 1))).toBe(true);
    t.fieldN(LAND, 8, 1);
    t.act({ type: 'goToCombat' }); t.act({ type: 'declareAttackers', attacks: [{ attacker: e.id, defender: 1 }] });
    t.resolve();
    expect(t.fieldNames(1)).toHaveLength(3);
  });
  cardTest('Emrakul, the Aeons Torn', 'lanciarla dà un turno in più', (t) => {
    lancia(t, C.emrakul, 'C'.repeat(15));
    expect(t.g.extraTurns).toEqual([0]);
  });
  cardTest('Fastbond', 'quante terre vuoi, 1 danno per ognuna dopo la prima', (t) => {
    t.field(C.fastbond);
    for (let i = 0; i < 4; i++) { const l = t.hand(LAND); t.act({ type: 'playLand', card: l.id }); t.resolve(); }
    expect(t.fieldNames(0).filter((n) => n === 'Terra')).toHaveLength(4);
    expect(t.life()).toBe(37);
  }, { human: true });
  cardTest('Imprison', 'pagando {1} neutralizza l\'abilità con {T}; il mana e le abilità senza {T} passano', (t) => {
    const x = t.field(creature('Mago', 1, 1, '{T}: You gain 5 life.\n{0}: You gain 1 life.'), 1);
    const i = t.field(C.imprison); t.perm(i).attachedTo = x.id;
    t.g.active = 1; t.g.waitingFor = 1; mana(t, 'C');
    t.activate(x, 1);
    expect(t.life(1)).toBe(41);
    t.activate(x, 0);
    expect(t.life(1)).toBe(41);
    expect(t.onField(i)).toBe(true);
    t.perm(x).tapped = false;
    t.activate(x, 0);
    expect(t.life(1)).toBe(46);
    expect(t.onField(i)).toBe(false);
  });
  cardTest('Imprison', 'toglie l\'attaccante dal combattimento e lo TAPpa', (t) => {
    const x = t.field(creature('Lupo', 5, 5, 'Vigilance', { keywords: ['Vigilance'] }), 1);
    const i = t.field(C.imprison); t.perm(i).attachedTo = x.id;
    t.g.active = 1; t.g.waitingFor = 1; t.field(card({ name: 'Fonte', typeLine: 'Artifact', oracleText: '{T}: Add {C}.' }));
    t.g.step = 'attack'; t.act({ type: 'declareAttackers', attacks: [{ attacker: x.id, defender: 2 }] });
    t.resolve();
    expect(t.g.attacks).toEqual([]);
    expect(t.perm(x).tapped).toBe(true);
    expect(t.life(2)).toBe(40);
    expect(t.onField(i)).toBe(true);
  });
  cardTest('Imprison', 'tolto il bloccante, la creatura torna non bloccata', (t) => {
    const a = t.field(creature('Lupo', 5, 5)), b = t.field(creature('Muro', 0, 9), 1);
    const i = t.field(C.imprison); t.perm(i).attachedTo = b.id;
    t.field(card({ name: 'Fonte', typeLine: 'Artifact', oracleText: '{T}: Add {C}.' }));
    t.act({ type: 'goToCombat' }); t.act({ type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 1 }] });
    if (t.g.step === 'block') { t.g.combatWindow = undefined; t.g.waitingFor = 1; t.act({ type: 'declareBlockers', blocks: [{ blocker: b.id, attacker: a.id }] }, 1); }
    t.resolve();
    for (let k = 0; k < 5 && t.g.step === 'block'; k++) t.act({ type: 'pass' });
    expect(t.onField(i)).toBe(true);
    expect(t.perm(b).tapped).toBe(true);
    expect(t.life(1)).toBe(35);
  });
  cardTest('Invoke Prejudice', 'neutralizza le creature di altri colori se non si paga, non quelle dei tuoi', (t) => {
    t.field(C.prejudice); t.field(creature('Mia', 2, 2, '', { colors: ['G'] }));
    t.g.active = 1; t.g.waitingFor = 1;
    const v = lancia(t, creature('Verde', 2, 2, '', { colors: ['G'], manaCost: '{1}{G}' }), 'CG', { by: 1 });
    expect(t.onField(v)).toBe(true);
    const r = lancia(t, creature('Rossa', 2, 2, '', { colors: ['R'], manaCost: '{1}{R}' }), 'CRC', { by: 1 });
    expect(t.onField(r)).toBe(false);
    expect(t.graveNames(1)).toEqual(['Rossa']);
    const s = lancia(t, creature('Rossa', 2, 2, '', { colors: ['R'], manaCost: '{1}{R}' }), 'CRCC', { by: 1 });
    expect(t.onField(s)).toBe(true);
  });
  cardTest('Jihad', 'le creature bianche crescono finché l\'avversario ha quel colore, poi si sacrifica', (t) => {
    const w = t.field(creature('Cavaliere', 2, 2, '', { colors: ['W'] })), n = t.field(creature('Nera', 2, 2, '', { colors: ['B'] }), 1);
    const altro = t.field(creature('Bianca altrui', 1, 1, '', { colors: ['W'] }), 2);
    const j = lancia(t, C.jihad, 'WWW');
    const s = t.perm(j);
    expect([s.enchantedPlayer, s.chosenColor].join()).toMatch(/1,B|2,W/);
    s.enchantedPlayer = 1; s.chosenColor = 'B'; t.act({ type: 'goToCombat' });
    expect([power(t.perm(w)), toughness(t.perm(w)), power(t.perm(altro)), power(t.perm(n))]).toEqual([4, 3, 3, 2]);
    t.g.battlefield = t.g.battlefield.filter((x) => x.obj.id !== n.id);
    t.act(t.g.step === 'attack' ? { type: 'declareAttackers', attacks: [] } : { type: 'endTurn' });
    for (let k = 0; k < 5 && t.onField(j); k++) t.resolve();
    expect(t.onField(j)).toBe(false);
    expect(power(t.perm(w))).toBe(2);
  });
  cardTest('Jihad', 'l\'umano sceglie colore e avversario prima che si controlli il sacrificio', (t) => {
    t.field(creature('Nera', 2, 2, '', { colors: ['B'] }), 2); const w = t.field(creature('Cavaliere', 2, 2, '', { colors: ['W'] }));
    const j = lancia(t, C.jihad, 'WWW');
    for (let k = 0; k < 4 && t.choice(); k++) { const c = t.choice()!; if (c.kind === 'color') { perform(t.g, 0, { type: 'resolve', pick: ['B'] }); t.resolve(); } else rispondi(t, c.kind === 'opt' ? c.options.indexOf('G2') : 0); }
    expect([t.perm(j).enchantedPlayer, t.perm(j).chosenColor]).toEqual([2, 'B']);
    expect(power(t.perm(w))).toBe(4);
  }, { human: true });
  cardTest('Limited Resources', 'cinque terre a testa, e con dieci in campo non se ne giocano', (t) => {
    t.fieldN(LAND, 7); t.fieldN(LAND, 6, 1); t.fieldN(LAND, 2, 2);
    const l = t.hand(LAND);
    const e = lancia(t, C.limited, 'W');
    expect([0, 1, 2].map((p) => t.fieldNames(p).filter((n) => n === 'Terra').length)).toEqual([5, 5, 2]);
    expect(playableLands(t.g, 0)).toEqual([]);
    t.g.battlefield = t.g.battlefield.filter((x) => x.controller !== 2 && x.controller !== 1);
    expect(playableLands(t.g, 0)).toEqual([l]);
    void e;
  });
  cardTest('Nadu, Winged Wisdom', 'ogni creatura bersagliata rivela la cima, due volte per turno', (t) => {
    t.field(C.nadu); const x = t.field(creature('Orso')); t.castText('You gain 1 life.');
    const cr = t.top(creature('Pescata')), la = t.top(LAND);
    const colpo = () => t.cast(spell('Target creature gets +1/+1 until end of turn.', `B${t.g.nextId}`, true), { targets: [ID(x)] });
    colpo(); expect(t.onField(la)).toBe(true);
    colpo(); expect(t.handNames()).toEqual(['Pescata']);
    const n = t.g.players[0].library.length;
    colpo(); expect(t.g.players[0].library).toHaveLength(n);
    void cr;
    const y = t.field(creature('Altro')); t.castText('You gain 1 life.'); t.cast(spell('Target creature gets +1/+1 until end of turn.', 'Z', true), { targets: [ID(y)] });
    expect(t.g.players[0].library).toHaveLength(n - 1);
  });
  cardTest('Prophet of Kruphix', 'STAPpa creature e terre nel turno degli altri, non gli artefatti', (t) => {
    t.field(C.prophet); const c = t.field(creature('Orso'), 0, { tapped: true }), l = t.field(LAND, 0, { tapped: true }), a = t.field(card({ name: 'Sasso', typeLine: 'Artifact', oracleText: '' }), 0, { tapped: true });
    untapStep(t.g, 1);
    expect([c, l, a].map((o) => t.perm(o).tapped)).toEqual([false, false, true]);
  });
  cardTest('Sundering Titan', 'entrando e uscendo distrugge una terra per tipo base', (t) => {
    const f = t.fieldN(real('Forest'), 2, 1), m = t.field(real('Mountain'), 2), mia = t.field(LAND);
    const x = lancia(t, C.titan, 'C'.repeat(8));
    expect(f.filter((o) => t.onField(o))).toHaveLength(1);
    expect(t.onField(m)).toBe(false);
    expect(t.onField(mia)).toBe(true);
    t.castText('Destroy target creature.', [ID(x)]);
    expect(f.filter((o) => t.onField(o))).toHaveLength(0);
  });
  cardTest('Time Vault', 'saltando il turno si STAPpa, e poi dà un turno in più', (t) => {
    const v = t.field(C.vault, 0, { tapped: true });
    t.g.active = 3; t.g.waitingFor = 3; const n = t.g.turn;
    passaTurno(t);
    expect(t.choice()?.kind).toBe('opt');
    rispondi(t, 1);
    expect(t.perm(v).tapped).toBe(false);
    expect([t.g.active, t.g.turn]).toEqual([1, n + 1]); // il turno di G0 non c'è stato
    t.g.active = 0; t.g.waitingFor = 0; t.g.step = 'main1'; t.g.stack = [];
    t.activate(v);
    expect(t.g.extraTurns).toEqual([0]);
    passaTurno(t);
    // Anche il turno extra si può saltare; dicendo di no si gioca, e la Vault resta TAPpata.
    rispondi(t, 0);
    expect([t.g.active, t.perm(v).tapped]).toEqual([0, true]);
  }, { human: true });
});

describe('Shahrazad', () => {
  /** L'umano gioca come l'IA (i suoi turni li fa l'IA, per arrivare in fondo). */
  const finisci = (t: Table, liv: number) => { t.g.players[0].isHuman = false; for (let i = 0; i < 60 && livello32(t.g) >= liv; i++) runAI(t.g, 200); };
  cardTest('Shahrazad', 'comincia una partita nuova coi grimori e poi torna a quella vecchia', (t) => {
    const g = t.g, orso = t.field(creature('Orso')), mano = t.hand(creature('In mano'));
    g.players[1].life = 21; g.players[2].life = 7;
    const ids = g.players.map((p) => p.library.map((o) => o.id).sort((a, b) => a - b));
    const s = lancia(t, C.shah, 'WW');
    expect(livello32(g)).toBe(1);
    expect(g.step).toBe('mulligan');
    expect(g.battlefield).toEqual([]);
    expect(g.players.map((p) => [p.life, p.hand.length, p.library.length, p.commandZone.length])).toEqual(Array.from({ length: 4 }, () => [40, 7, 26, 1]));
    expect(JSON.parse(JSON.stringify(g)).x11.sub32.main.players[1].life).toBe(21);
    // Finisce: vince il giocatore 2.
    const chi = g.waitingFor;
    for (const p of g.players) if (p.id !== 2) p.life = 0;
    perform(g, chi, { type: 'keep', bottom: [] });
    expect(livello32(g)).toBe(0);
    expect(g.players.map((p) => p.life)).toEqual([20, 10, 7, 20]);
    expect(t.onField(orso)).toBe(true);
    expect(g.players[0].hand.map((o) => o.id)).toEqual([mano.id]);
    expect(t.graveNames()).toEqual(['Shahrazad']);
    expect(g.players.map((p) => p.library.map((o) => o.id).sort((a, b) => a - b))).toEqual(ids);
    expect(s.owner).toBe(0);
    expect([g.active, g.step, g.waitingFor, g.winner]).toEqual([0, 'main1', 0, undefined]);
    t.act({ type: 'endTurn' });
    expect(g.active).not.toBe(0);
  });
  cardTest('Shahrazad', 'l\'IA porta a termine la sotto-partita da sola', (t) => {
    lancia(t, C.shah, 'WW');
    finisci(t, 1);
    expect(livello32(t.g)).toBe(0);
    expect(t.g.players.filter((p) => p.life === 20)).toHaveLength(3);
    expect(t.g.players.every((p) => p.library.length === 33)).toBe(true);
  }, { human: true });
  cardTest('Shahrazad', 'chi ha meno di sette carte perde subito; una sotto-partita dentro l\'altra', (t) => {
    const g = t.g;
    g.players[3].library.length = 3;
    lancia(t, C.shah, 'WW');
    expect(g.players[3].lost).toBe(true);
    while (g.step === 'mulligan') perform(g, g.waitingFor, { type: 'keep', bottom: [] });
    const p = g.active; g.stack = []; g.step = 'main1'; g.waitingFor = p;
    lancia(t, C.shah, 'WW', { by: p });
    expect(livello32(g)).toBe(2);
    for (const q of g.players) if (q.id !== p) q.life = 0;
    perform(g, g.waitingFor, { type: 'keep', bottom: [] });
    expect(livello32(g)).toBe(1);
    expect(g.players[p].life).toBe(40);
    expect(g.players[3].lost).toBe(true);
    for (const q of g.players) if (q.id !== p) q.life = 0;
    g.stack = []; g.step = 'main1'; g.waitingFor = p; g.active = p;
    perform(g, p, { type: 'endTurn' });
    expect(livello32(g)).toBe(0);
    expect(g.players[3].lost).toBe(false);
    expect(g.players[3].life).toBe(20);
  });
});
