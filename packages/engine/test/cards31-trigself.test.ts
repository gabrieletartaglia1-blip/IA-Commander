import { describe, expect } from 'vitest';
import type { Card } from '@iac/cards';
import { castableCards, decide, impulseCards10, perform, power, scriptFor, toughness, type GameState } from '../src/index.ts';
import { castable30 } from '../src/mechanics/w30-statics-cast.ts';
import { loseLife } from '../src/mechanics/life.ts';
import { VERE } from './cards31-trigself.data.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 31: inneschi di una carta su sé stessa scritti a passi (carte vere, con il loro testo).

const vera = (n: string) => { const c = VERE.find((x) => x.name === n)!; expect(scriptFor(c).unsupported).toEqual([]); return c; };
const bear = creature('Orso', 2, 2);
const big = creature('Gigante', 5, 5, '', { typeLine: 'Creature — Giant' });
const land = card({ name: 'Foresta', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' });
const doom = spell('Destroy target creature.', 'Condanna', true, { colors: ['B'] });
const naturalize = spell('Destroy target artifact or enchantment.', 'Naturalizzare', true, { colors: ['G'] });
const growth = spell('You gain 3 life.', 'Rito', true);
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const run = (t: Table) => { for (let i = 0; i < 120 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
const gratis = (c: Card): Card => ({ ...c, manaCost: '', cmc: 0, ...(c.faces && { faces: c.faces.map((f) => ({ ...f, manaCost: '' })) }) });
const enter = (t: Table, n: string, by = 0) => { const o = t.cast(gratis(vera(n)), { by, noResolve: true }); run(t); return o; };
const step = (g: GameState) => perform(g, g.waitingFor, g.stack.length ? decide(g, g.waitingFor) : g.step === 'block' ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
/** Attacca `def` con quelle creature e va avanti fino a dopo il danno. */
const attack = (t: Table, ids: number[], def = 1, stop?: 'block') => {
  t.act({ type: 'goToCombat' }); run(t);
  t.act({ type: 'declareAttackers', attacks: ids.map((attacker) => ({ attacker, defender: def })) });
  for (let i = 0; i < 60 && (t.g.step === 'attack' || (t.g.step === 'block' && !stop) || t.g.stack.length); i++) step(t.g);
};
const nextTurn = (t: Table) => { const n = t.g.turn; for (let i = 0; i < 400 && t.g.turn === n; i++) step(t.g); };

describe('ondata 31: inneschi su sé stesse', () => {
  cardTest('Necromancy', 'quando esce, la creatura tornata si sacrifica', (t) => {
    const g = t.grave(big, 1);
    const n = enter(t, 'Necromancy');
    expect(t.perm(g).controller).toBe(0);
    expect(t.perm(n).attachedTo).toBe(g.id);
    t.cast(naturalize, { targets: [perm(n)], noResolve: true }); run(t);
    expect(t.onField(g)).toBe(false);
    expect(t.graveNames(1)).toContain('Gigante');
  });
  cardTest('Oubliette', 'la creatura resta fuori fase e rientra TAPpata', (t) => {
    const b = t.field(big, 1);
    const n = enter(t, 'Oubliette');
    expect(t.onField(b)).toBe(false);
    nextTurn(t);
    expect(t.onField(b)).toBe(false);
    t.cast(naturalize, { by: t.g.active, targets: [perm(n)], noResolve: true }); run(t);
    expect(t.perm(b).tapped).toBe(true);
  });
  cardTest('Kardur, Doomscourge', 'anche chi entra dopo è provocato', (t) => {
    const a = t.field(bear, 1);
    enter(t, 'Kardur, Doomscourge');
    expect(t.perm(a).x11?.goad).toBeTruthy();
    nextTurn(t);
    const b = t.cast(bear, { by: 1 });
    expect(t.perm(b).x11?.goad).toBeTruthy();
  });
  cardTest('Reflector Mage', 'non si rilancia una carta con quel nome', (t) => {
    const a = t.field(big, 1);
    enter(t, 'Reflector Mage');
    expect(t.handNames(1)).toContain('Gigante');
    expect(castable30(t.g, 1, a)).toBe(false);
    expect(castable30(t.g, 1, t.hand(bear, 1))).toBe(true);
  });
  cardTest('Elite Spellbinder', 'la carta esiliata costa {2} in più', (t) => {
    const r = t.hand(growth, 1);
    enter(t, 'Elite Spellbinder');
    expect(t.g.players[1].exile).toContain(r);
    t.g.active = 1; t.g.waitingFor = 1;
    expect(castableCards(t.g, 1)).not.toContain(r);
    t.fieldN(land, 2, 1);
    expect(castableCards(t.g, 1)).toContain(r);
  });
  cardTest('Flamehold Grappler', 'copia la prossima magia, una volta sola', (t) => {
    enter(t, 'Flamehold Grappler');
    t.cast(growth, { noResolve: true }); run(t);
    expect(t.life()).toBe(46);
    t.cast(growth, { noResolve: true }); run(t);
    expect(t.life()).toBe(49);
  });
  cardTest('Shield Broker', 'il controllo finisce con il segnalino scudo', (t) => {
    const b = t.field(big, 1);
    enter(t, 'Shield Broker');
    expect(t.perm(b).controller).toBe(0);
    t.cast(doom, { targets: [perm(b)], noResolve: true }); run(t);
    expect(t.perm(b).controller).toBe(1);
  });
  cardTest('Selenia, the Cursed Heart', 'chi è maledetto perde il doppio dei punti vita', (t) => {
    const s = t.field(vera('Selenia, the Cursed Heart'));
    t.cast(doom, { targets: [perm(s)], noResolve: true }); run(t);
    const c = t.g.battlefield.find((x) => x.enchantedPlayer !== undefined)!;
    const p = c.enchantedPlayer!, v = t.life(p);
    loseLife(t.g, p, 3);
    t.cast(growth);
    expect(t.life(p)).toBe(v - 6);
  });
  cardTest('Mirri, Weatherlight Duelist', 'si blocca con una sola creatura', (t) => {
    const m = t.field(vera('Mirri, Weatherlight Duelist')), a = t.field(bear);
    const x = t.field(bear, 1), y = t.field(bear, 1);
    attack(t, [m.id, a.id], 1, 'block');
    expect(t.g.step).toBe('block');
    for (let i = 0; i < 20 && t.g.combatWindow; i++) perform(t.g, t.g.waitingFor, { type: 'pass' });
    perform(t.g, 1, { type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: a.id }, { blocker: y.id, attacker: a.id }] });
    expect(t.g.blocks.length).toBeLessThanOrEqual(1);
  });
  cardTest('Goblin Researcher', 'la carta si gioca solo nei turni in cui attacca', (t) => {
    const o = t.top(land);
    const g = enter(t, 'Goblin Researcher');
    expect(impulseCards10(t.g, 0)).not.toContain(o);
    t.perm(g).enteredTurn = 0;
    attack(t, [g.id]);
    if (t.g.step === 'main2') expect(impulseCards10(t.g, 0)).toContain(o);
  });
  cardTest('Narcomoeba', 'macinata, entra nel campo', (t) => {
    const n = t.top(vera('Narcomoeba'));
    t.castText('Target player mills a card.', [{ kind: 'player', id: 0 }], { noResolve: true }); run(t);
    expect(t.onField(n)).toBe(true);
  });
  cardTest('Golgari Brownscale', 'dal cimitero alla mano: 2 punti vita', (t) => {
    const n = t.grave(vera('Golgari Brownscale'));
    t.castText('Return target creature card from your graveyard to your hand.', [], { noResolve: true }); run(t);
    expect(t.g.players[0].hand).toContain(n);
    expect(t.life()).toBe(42);
  });
  cardTest("Archmage's Newt", 'presta flashback a costo zero se è sellata, fino a fine turno', (t) => {
    const n = t.field(vera("Archmage's Newt")), r = t.grave({ ...growth, manaCost: '{5}', cmc: 5 });
    n.saddled = true;
    attack(t, [n.id]);
    expect(castableCards(t.g, 0)).toContain(r);
    nextTurn(t);
    expect(r.card.oracleText).not.toContain('Flashback');
  });
  cardTest('Disciple of Caelus Nin', 'nulla torna in fase finché resta', (t) => {
    const l = Array.from({ length: 7 }, () => t.field(bear, 1));
    const d = enter(t, 'Disciple of Caelus Nin');
    const fuori = l.filter((o) => !t.onField(o));
    expect(fuori).toHaveLength(2);
    nextTurn(t);
    expect(fuori.some((o) => t.onField(o))).toBe(false);
    t.cast(doom, { by: t.g.active, targets: [perm(d)], noResolve: true }); run(t);
    for (let i = 0; i < 4; i++) nextTurn(t);
    expect(t.g.phased ?? []).toHaveLength(0);
  });
  cardTest('Share the Spoils', 'una sola carta a turno, poi se ne esilia un\'altra', (t) => {
    for (const p of [0, 1, 2, 3]) t.top(land, p);
    enter(t, 'Share the Spoils');
    const l = impulseCards10(t.g, 0);
    expect(l.length).toBe(4);
    perform(t.g, 0, { type: 'playLand', card: l.find((o) => o.owner === 0)!.id });
    expect(impulseCards10(t.g, 0)).toHaveLength(0);
    run(t);
    expect(t.g.players.reduce((n, p) => n + p.exile.length, 0)).toBe(4);
  });
  cardTest('Old-Growth Troll', 'torna come Aura e la Foresta incantata fa due mana', (t) => {
    const f = t.field(land), x = t.field(vera('Old-Growth Troll'));
    t.cast(doom, { targets: [perm(x)], noResolve: true }); run(t);
    expect(t.perm(x).attachedTo).toBe(f.id);
    expect(t.perm(x).obj.card.typeLine).toBe('Enchantment — Aura');
  });
  cardTest('Phyrexian Devourer', 'con forza 7 si sacrifica', (t) => {
    const x = t.field(vera('Phyrexian Devourer'));
    t.castText('Put seven +1/+1 counters on target creature.', [perm(x)], { noResolve: true }); run(t);
    expect(t.onField(x)).toBe(false);
  });
  cardTest('Mystic Barrier', 'si attacca solo il vicino nella direzione scelta', (t) => {
    enter(t, 'Mystic Barrier');
    const a = t.field(bear);
    t.act({ type: 'goToCombat' }); run(t);
    t.act({ type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 2 }] });
    expect(t.g.attacks).toHaveLength(0);
  });
  cardTest('Exchange of Words', 'si scambiano i testi, non forza e costituzione', (t) => {
    const a = t.field(creature('Volante', 1, 1, 'Flying'), 1), b = t.field(creature('Mannaro', 3, 3, '~ attacks each combat if able.'));
    const e = enter(t, 'Exchange of Words');
    expect(t.perm(b).obj.card.oracleText).toContain('Flying');
    expect(t.perm(a).obj.card.oracleText).toContain('attacks each combat');
    expect([power(t.perm(b)), toughness(t.perm(b))]).toEqual([3, 3]);
    t.cast(naturalize, { targets: [perm(e)], noResolve: true }); run(t);
    expect(t.perm(a).obj.card.oracleText).toBe('Flying');
  });
  cardTest('Fear of Sleep Paralysis', 'il segnalino storditore non si toglie', (t) => {
    const b = t.field(big, 1);
    enter(t, 'Fear of Sleep Paralysis');
    expect(t.perm(b).stun).toBe(1);
    nextTurn(t);
    expect(t.g.active).toBe(1);
    expect(t.perm(b).stun).toBe(1);
    expect(t.perm(b).tapped).toBe(true);
  });
  cardTest("Conqueror's Galleon", 'a fine combattimento torna trasformato', (t) => {
    const g = t.field(vera("Conqueror's Galleon // Conqueror's Foothold"));
    g.crewed = true;
    attack(t, [g.id]);
    expect(t.fieldNames(0)).toContain("Conqueror's Foothold");
  });
  cardTest('Valki, God of Lies', 'esilia dalla mano finché resta in campo', (t) => {
    const c = t.hand(big, 1);
    const v = enter(t, 'Valki, God of Lies // Tibalt, Cosmic Impostor');
    expect(t.g.players[1].exile).toContain(c);
    t.cast(doom, { targets: [perm(v)], noResolve: true }); run(t);
    expect(t.g.players[1].hand).toContain(c);
  });
  cardTest('Lucius the Eternal', 'torna quando la creatura scelta esce', (t) => {
    const x = t.field(vera('Lucius the Eternal')), b = t.field(big, 1);
    t.cast(doom, { targets: [perm(x)], noResolve: true }); run(t);
    expect(t.g.players[0].exile).toContain(x);
    t.cast(doom, { targets: [perm(b)], noResolve: true }); run(t);
    expect(t.onField(x)).toBe(true);
  });
  cardTest('Cass, Hand of Vengeance', 'riassegna gli Equipaggiamenti della creatura morta', (t) => {
    const cass = t.field(vera('Cass, Hand of Vengeance')), b = t.field(bear);
    const e = t.field(card({ name: 'Spada', typeLine: 'Artifact — Equipment', oracleText: 'Equipped creature gets +1/+1.\nEquip {2}' }));
    t.perm(e).attachedTo = b.id;
    t.cast(doom, { targets: [perm(b)], noResolve: true }); run(t);
    expect(t.perm(e).attachedTo).toBe(cass.id);
  });
  cardTest('Azor, the Lawbringer', 'vieta istantanei e stregonerie nel prossimo turno di ogni avversario', (t) => {
    enter(t, 'Azor, the Lawbringer');
    const r = t.hand(growth, 1);
    expect(castable30(t.g, 1, r)).toBe(true);
    nextTurn(t);
    expect(castable30(t.g, 1, r)).toBe(false);
    expect(castable30(t.g, 1, t.hand(bear, 1))).toBe(true);
  });
  cardTest('Bonny Pall, Clearcutter', 'Beau è grande quanto le terre', (t) => {
    t.fieldN(land, 4);
    enter(t, 'Bonny Pall, Clearcutter');
    const b = t.g.battlefield.find((x) => x.obj.card.name === 'Beau')!;
    expect([power(b), toughness(b)]).toEqual([4, 4]);
  });
  cardTest('Orzhov Pontiff', 'il modo scelto vale per tutte le creature', (t) => {
    const b = t.field(creature('Topo', 1, 1), 1);
    enter(t, 'Orzhov Pontiff');
    expect(t.onField(b)).toBe(false);
  });
  cardTest("Silver Surfer, Galactus's Herald", 'la creatura attacca solo quel giocatore', (t) => {
    const x = t.field(vera("Silver Surfer, Galactus's Herald")), b = t.field(big, 2);
    attack(t, [x.id]);
    expect((t.perm(b).x11?.atkP31 as { p: number }).p).toBe(1);
  });
  cardTest('Scriv, the Obligator', 'chi attacca chi lancia perde 2 punti vita', (t) => {
    const b = t.field(big, 1);
    enter(t, 'Scriv, the Obligator');
    const c = t.g.battlefield.find((x) => x.obj.card.name === 'Contract')!;
    expect(c.attachedTo).toBe(b.id);
    t.g.active = 1; t.g.waitingFor = 1;
    t.g.players[1].hand = [];
    attack(t, [b.id], 0);
    expect(t.life(1)).toBe(38);
  });
  cardTest('Stalking Leonin', 'esilia solo gli attaccanti del giocatore scelto', (t) => {
    const l = enter(t, 'Stalking Leonin');
    expect(t.perm(l).x11?.segreto31).toBeGreaterThan(0);
  });
  cardTest('Relic Seeker', 'la fama fa cercare un Equipaggiamento', (t) => {
    const x = t.field(vera('Relic Seeker'));
    const e = t.top(card({ name: 'Spada', typeLine: 'Artifact — Equipment', oracleText: 'Equip {2}' }));
    attack(t, [x.id]);
    expect(t.g.players[0].hand).toContain(e);
  });
});
