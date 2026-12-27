import { describe, expect } from 'vitest';
import { planAttacks } from '../src/ai-combat.ts';
import { costOf, costValue, highest, maxActX11, maxX, scriptFor, type CardObject } from '../src/index.ts';
import { card, cardTest, creature, table, type Table } from './harness.ts';

// Segnalazioni della sera del 27 dicembre 2026 (versione 1.1.0).

const artifact = (name: string, oracleText = '', extra = {}) => card({ name, typeLine: 'Artifact Creature — Construct', oracleText, power: '2', toughness: '2', ...extra });
const walker = artifact('Hangarback Walker', 'This creature enters with X +1/+1 counters on it.\nWhen this creature dies, create a 1/1 colorless Thopter artifact creature token with flying for each +1/+1 counter on this creature.\n{1}, {T}: Put a +1/+1 counter on this creature.', { manaCost: '{X}{X}', power: '0', toughness: '0' });
const golem = artifact('Mycosynth Golem', 'Affinity for artifacts (This spell costs {1} less to cast for each artifact you control.)\nArtifact creature spells you cast have affinity for artifacts. (They cost {1} less to cast for each artifact you control.)', { manaCost: '{11}', cmc: 11 });
const sculptor = artifact('Etherium Sculptor', 'Artifact spells you cast cost {1} less to cast.', { manaCost: '{1}{U}', cmc: 2 });
const everforger = artifact('The Everforger', 'Whenever you cast an artifact creature or Equipment spell, you may copy that spell. Do this only once each turn. (The copy becomes a token.)', { manaCost: '{6}', cmc: 6 });
const leveler = artifact('Cityscape Leveler', 'Trample\nWhen you cast this spell and whenever this creature attacks, destroy up to one target nonland permanent. Its controller creates a tapped Powerstone token.\nUnearth {8}', { manaCost: '{8}', cmc: 8, power: '8', toughness: '8', keywords: ['Trample', 'Unearth'] });

describe('X nel costo', () => {
  cardTest('Hangarback Walker', 'gli sconti contano nella X: 7 terre e 13 di sconto fanno X = 10', (t) => {
    t.fieldN('Forest', 7);
    t.field(golem); t.field(sculptor); t.fieldN(artifact('Costrutto'), 10);
    const w = t.hand(walker);
    expect(maxX(t.g, 0, w)).toBe(10);
    expect(costValue(costOf(t.g, w, { x: 10 }))).toBe(7);
    // Senza sconti le stesse terre bastano solo per 3.
    t.g.battlefield = t.g.battlefield.filter((x) => x.obj.card.name === 'Forest');
    expect(maxX(t.g, 0, w)).toBe(3);
  });
  cardTest('Hangarback Walker', 'la X non ha un tetto', (t) => {
    t.g.players[0].manaPool = Array.from({ length: 251 }, () => 'C' as const);
    const w = t.cast(walker, { x: maxX(t.g, 0, t.hand(walker)) });
    expect(t.perm(w).counters).toBe(125);
  });
  cardTest('Abilità con X', 'nemmeno la X di un\'abilità ha un tetto', (t) => {
    const o = t.field(artifact('Pozzo', '{X}: This creature gets +X/+0 until end of turn.'));
    t.g.players[0].manaPool = Array.from({ length: 77 }, () => 'C' as const);
    expect(maxActX11(t.g, 0, t.perm(o), scriptFor(o.card).activated[0])).toBe(77);
  });
  cardTest('highest', 'trova il numero più alto anche molto oltre 40', () => {
    for (const n of [0, 1, 39, 40, 41, 79, 80, 81, 1234]) expect(highest((k) => k <= n)).toBe(n);
  });
});

describe('Cityscape Leveler con The Everforger', () => {
  cardTest('Cityscape Leveler', 'la copia non è lanciata: un solo innesco, e la pietra va a chi aveva il permanente', (t) => {
    t.field(everforger);
    const foe = t.field(creature('Vittima'), 1), other = t.field(creature('Altra'), 1);
    t.g.players[0].manaPool = Array.from({ length: 8 }, () => 'C' as const);
    t.cast(leveler, { noResolve: true });
    for (let i = 0; i < 20 && t.g.stack.length; i++) {
      const c = t.choice();
      if (c?.kind === 'yesno') t.act({ type: 'resolve', pick: ['yes'] });
      else if (c) t.act({ type: 'resolve', pick: c.kind === 'opt' ? [0] : [] });
      else if (t.g.stack.at(-1)!.source.card.name === 'Cityscape Leveler' && t.g.stack.at(-1)!.kind === 'trigger') t.act({ type: 'resolve', targets: [{ kind: 'perm', id: foe.id }] });
      else t.resolve(1);
    }
    expect(t.fieldNames(0).filter((n) => n === 'Cityscape Leveler')).toHaveLength(2);
    expect([t.onField(foe), t.onField(other)]).toEqual([false, true]);
    expect(t.g.battlefield.filter((x) => x.obj.isToken || x.obj.token).map((x) => [x.obj.card.name, x.controller])).toEqual([['Cityscape Leveler', 0], ['Pietra del potere (pedina)', 1]]);
    expect(t.g.log.some((l) => l.text.includes('La copia non è lanciata'))).toBe(true);
  });
});

describe('dividere il danno da combattimento', () => {
  const H = { human: true };
  /** Attacca con `a`, bloccata da tutte quelle date; si ferma alla domanda. */
  const fight = (t: Table, a: CardObject, bl: CardObject[]) => {
    t.g.step = 'attack' as never;
    t.act({ type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 1 }] });
    if (t.g.waitingFor === 1) t.act({ type: 'declareBlockers', blocks: bl.map((b) => ({ blocker: b.id, attacker: a.id })) });
  };
  const div = (t: Table) => { const c = t.choice(); return c?.kind === 'opt' ? c.div : undefined; };

  cardTest('Attaccante', 'bloccato da due creature, il danno si divide come si vuole', (t) => {
    const a = t.field(creature('A', 5, 9)), x = t.field(creature('X', 1, 3), 1), y = t.field(creature('Y', 1, 4), 1);
    fight(t, a, [x, y]);
    expect(div(t)).toEqual({ tot: 5, need: [3, 4] });
    expect(() => t.pick([3, 3])).toThrow(/in tutto 5/);
    expect(() => t.pick([6, -1])).toThrow();
    t.pick([2, 3]);
    expect([t.perm(x).damage, t.perm(y).damage]).toEqual([2, 3]);
  }, H);
  cardTest('Travolgere', 'il giocatore prende danno solo se ogni bloccante ha quello letale', (t) => {
    const a = t.field(creature('A', 7, 9, 'Trample', { keywords: ['Trample'] })), x = t.field(creature('X', 1, 2), 1), y = t.field(creature('Y', 1, 3), 1);
    fight(t, a, [x, y]);
    expect(div(t)).toEqual({ tot: 7, need: [2, 3, 0], over: 2 });
    expect(() => t.pick([1, 3, 3])).toThrow(/letale/);
    t.pick([2, 3, 2]);
    expect(t.life(1)).toBe(38);
    expect([t.onField(x), t.onField(y)]).toEqual([false, false]);
  }, H);
  cardTest('Tocco letale', 'basta un danno a ciascuno', (t) => {
    const a = t.field(creature('A', 3, 9, 'Deathtouch', { keywords: ['Deathtouch'] })), bl = [1, 2, 3].map((i) => t.field(creature(`B${i}`, 1, 5), 1));
    fight(t, a, bl);
    expect(div(t)?.need).toEqual([1, 1, 1]);
    t.pick([1, 1, 1]);
    expect(bl.filter((b) => t.onField(b))).toHaveLength(0);
  }, H);
  cardTest('Doppio attacco', 'nel secondo danno, quello per chi è già morto va al giocatore se ha travolgere', (t) => {
    const a = t.field(creature('A', 4, 9, 'Double strike\nTrample', { keywords: ['Double strike', 'Trample'] })), x = t.field(creature('X', 1, 2), 1), y = t.field(creature('Y', 1, 2), 1);
    fight(t, a, [x, y]);
    t.pick([2, 2, 0]);
    expect(t.life(1)).toBe(36);
  }, H);
  cardTest('Bloccante', 'chi blocca due creature divide il suo danno', (t) => {
    const b = t.field(creature('B', 4, 9, 'This creature can block an additional creature each combat.'));
    const x = t.field(creature('X', 1, 3), 1), y = t.field(creature('Y', 1, 3), 1);
    t.g.active = 1; t.g.waitingFor = 1; t.g.step = 'attack' as never;
    t.act({ type: 'declareAttackers', attacks: [x, y].map((o) => ({ attacker: o.id, defender: 0 })) });
    t.act({ type: 'declareBlockers', blocks: [x, y].map((o) => ({ blocker: b.id, attacker: o.id })) }, 0);
    expect(div(t)).toEqual({ tot: 4, need: [3, 3] });
    t.pick([1, 3]);
    expect([t.onField(x), t.onField(y)]).toEqual([true, false]);
  }, H);
});

describe("l'IA sceglie chi attaccare", () => {
  cardTest('Attacchi', 'a parità non attacca sempre il primo posto al tavolo', (t) => {
    const hit = new Set<number>();
    for (let k = 0; k < 24; k++) {
      const u = table({ active: 3 });
      u.g.turn = 10 + k * 4;
      u.fieldN(creature('A', 3, 3), 2, 3);
      for (const a of planAttacks(u.g, 3).attacks) hit.add(a.defender);
    }
    expect([...hit].sort()).toEqual([0, 1, 2]);
    void t;
  });
  cardTest('Attacchi', 'chi è più pericoloso conta più di chi ha solo meno punti vita', (t) => {
    t.g.active = 3; t.g.waitingFor = 3;
    t.g.players[0].life = 26;
    t.fieldN(creature('Mostro', 7, 7), 3, 1).forEach((o) => { t.perm(o).tapped = true; });
    t.fieldN(creature('A', 3, 3, 'Vigilance', { keywords: ['Vigilance'] }), 2, 3);
    const l = planAttacks(t.g, 3).attacks;
    expect(l.length).toBeGreaterThan(0);
    expect(l.every((a) => a.defender === 1)).toBe(true);
  });
  cardTest('Attacchi', 'chi può essere eliminato viene eliminato', (t) => {
    t.g.players[0].life = 6;
    t.fieldN(creature('Mostro', 5, 5), 2, 1).forEach((o) => { t.perm(o).tapped = true; });
    t.fieldN(creature('A', 3, 3), 2, 3);
    t.g.active = 3; t.g.waitingFor = 3;
    expect(planAttacks(t.g, 3).attacks.map((a) => a.defender)).toEqual([0, 0]);
  });
});
