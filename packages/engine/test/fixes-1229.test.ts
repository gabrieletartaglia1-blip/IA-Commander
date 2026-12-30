import { describe, expect } from 'vitest';
import { decide, findPerm, menaceAlone, mustTarget, perform, planPayment, parseCost, power, toughness } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Segnalazioni di Gabriele del 29 dicembre 2026, notte (versione 1.3.2).
const belcher = creature('Plague Belcher', 5, 4, 'Menace\nWhen this creature enters, put two -1/-1 counters on target creature you control.\nWhenever another Zombie you control dies, each opponent loses 1 life.', { manaCost: '{2}{B}', cmc: 3, typeLine: 'Creature — Zombie Beast', keywords: ['Menace'] });
const play = (t: Table) => { for (let i = 0; i < 30 && t.g.active === 0 && t.g.step.startsWith('main'); i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };

describe('Bersagli obbligatori degli inneschi', () => {
  cardTest('Plague Belcher', "l'IA deve mettere i segnalini su una sua creatura", (t) => {
    t.fieldN('Swamp', 3);
    const b = t.hand(belcher);
    play(t);
    expect([power(t.perm(b)), toughness(t.perm(b))]).toEqual([3, 2]);
  });
  cardTest('Plague Belcher', "l'IA li mette dove perde meno", (t) => {
    t.fieldN('Swamp', 3);
    const big = t.field(creature('Grossa', 6, 6)), b = t.hand(belcher);
    play(t);
    expect(t.onField(b)).toBe(true);
    expect((t.perm(b).counters ?? 0) + (t.perm(big).counters ?? 0)).toBe(-2);
  });
  cardTest('Plague Belcher', 'il bersaglio è obbligatorio, con "up to" o "may" no', (t) => {
    const b = t.field(belcher);
    const item = (text: string) => ({ id: 1, kind: 'trigger' as const, source: b, controller: 0, text, effects: [{ kind: 'c9' as const, id: 'minus16', target: 'creature you control', n: 2 }] }) as never;
    expect(mustTarget(t.g, item('put two -1/-1 counters on target creature you control.'))).toBe(true);
    expect(mustTarget(t.g, item('put two -1/-1 counters on up to one target creature you control.'))).toBe(false);
    expect(mustTarget(t.g, item('you may put two -1/-1 counters on target creature you control.'))).toBe(false);
  }, { human: true });
});

describe('Minaccia', () => {
  cardTest('Plague Belcher', 'con una sola creatura non si può bloccare, con due sì', (t) => {
    const b = t.field(belcher, 1), one = t.field(creature('Uno', 2, 2));
    expect(menaceAlone(t.g, findPerm(t.g, one.id)!, t.perm(b))).toBe(true);
    t.field(creature('Due', 2, 2));
    expect(menaceAlone(t.g, findPerm(t.g, one.id)!, t.perm(b))).toBe(false);
  }, { human: true });
});

// Segnalazioni del 29 dicembre 2026, giorno.
describe('Fanatic of Rhonas', () => {
  const fanatic = creature('Fanatic of Rhonas', 1, 4, '{T}: Add {G}.\nFerocious — {T}: Add {G}{G}{G}{G}. Activate only if you control a creature with power 4 or greater.');
  cardTest('Fanatic of Rhonas', 'TAPpato a mano dà {G}{G}{G}{G} con una creatura di forza 4, altrimenti {G}', (t) => {
    const a = t.field(fanatic), b = t.field(fanatic);
    t.act({ type: 'activateMana', perm: a.id, choice: 'G' });
    expect(t.g.players[0].manaPool).toEqual(['G']);
    t.field(creature('Grossa', 4, 4));
    t.act({ type: 'activateMana', perm: b.id, choice: 'G' });
    expect(t.g.players[0].manaPool).toEqual(['G', 'G', 'G', 'G', 'G']);
  }, { human: true });
});

describe('Terre "puoi pagare 3 punti vita"', () => {
  const face = { manaCost: '', colors: [] };
  const mdfc = { ...card({ name: 'Bridgeworks Battle // Tanglespan Bridgeworks', typeLine: 'Sorcery // Land', oracleText: '' }), layout: 'modal_dfc', faces: [
    { ...face, name: 'Bridgeworks Battle', manaCost: '{2}{G}', typeLine: 'Sorcery', oracleText: 'Draw a card.' },
    { ...face, name: 'Tanglespan Bridgeworks', typeLine: 'Land', oracleText: "As this land enters, you may pay 3 life. If you don't, it enters tapped.\n{T}: Add {G}." },
  ] } as never;
  for (const yes of [true, false])
    cardTest('Tanglespan Bridgeworks', `chiede prima di pagare: ${yes ? 'sì' : 'no'}`, (t) => {
      const o = t.hand(mdfc);
      t.act({ type: 'playLand', card: o.id, face15: 1 });
      expect(t.life()).toBe(40);
      expect(t.g.stack.at(-1)?.choice).toMatchObject({ kind: 'yesno', why: 'payLand', cost: 3 });
      t.act({ type: 'resolve', pick: [yes ? 'yes' : 'no'] });
      expect([t.life(), t.perm(o).tapped]).toEqual(yes ? [37, false] : [40, true]);
    }, { human: true });
});

describe("L'IA e il potenziamento", () => {
  const chalice = card({ name: 'Everflowing Chalice', manaCost: '{0}', cmc: 0, typeLine: 'Artifact', oracleText: 'Multikicker {2}\nThis artifact enters with a charge counter on it for each time it was kicked.\n{T}: Add {C} for each charge counter on this artifact.' });
  for (const [lands, kicks] of [[1, 0], [2, 1], [4, 2], [6, 3]])
    cardTest('Everflowing Chalice', `con ${lands} terre ${kicks ? `la lancia potenziata ${kicks} volte` : 'la tiene in mano'}`, (t) => {
      t.fieldN('Forest', lands);
      const c = t.hand(chalice);
      play(t);
      expect(t.onField(c)).toBe(kicks > 0);
      if (!kicks) return;
      expect(t.g.battlefield.filter((x) => x.controller === 0 && x.tapped)).toHaveLength(kicks * 2);
      for (const x of t.g.battlefield) x.tapped = x.obj !== c;
      expect([kicks, kicks + 1].map((n) => !!planPayment(t.g, 0, parseCost(`{${n}}`)))).toEqual([true, false]);
    });
  cardTest('Everflowing Chalice', 'con 4 terre e una creatura da 2 la potenzia una volta e lancia anche la creatura', (t) => {
    t.fieldN('Forest', 4);
    const c = t.hand(chalice), bear = t.hand(creature('Orso', 3, 3, '', { manaCost: '{2}', cmc: 2 }));
    play(t);
    expect([t.onField(c), t.onField(bear)]).toEqual([true, true]);
  });
  const burst = spell('Kicker {4}\nBurst Lightning deals 2 damage to any target. If this spell was kicked, it deals 4 damage instead.', 'Burst Lightning', true);
  for (const [tough, kicked] of [[2, false], [4, true]] as const)
    cardTest('Burst Lightning', `${kicked ? 'potenziata' : 'senza potenziamento'} contro una costituzione ${tough}`, (t) => {
      t.fieldN('Mountain', 5);
      const foe = t.field(creature('Nemica', 6, tough), 1), o = t.hand({ ...burst, manaCost: '{R}', cmc: 1, colors: ['R'] } as never);
      if (!kicked) t.hand(creature('Orso', 4, 4, '', { manaCost: '{4}', cmc: 4 }));
      play(t);
      expect(t.onField(foe)).toBe(false);
      expect(t.g.players[0].graveyard).toContain(o);
      expect(t.g.battlefield.filter((x) => x.controller === 0 && x.tapped)).toHaveLength(5);
      if (!kicked) expect(t.g.players[0].hand).toHaveLength(0);
    });
});
