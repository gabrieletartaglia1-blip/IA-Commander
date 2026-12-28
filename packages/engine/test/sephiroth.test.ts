import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { backFace } from '../src/game.ts';
import { decide, legalTargets, perform, scriptFor } from '../src/index.ts';
import { card, creature, spell, table, type Table } from './harness.ts';

// Gabriele, 28 dicembre 2026: l'effetto di Sephiroth colpisce un solo avversario?

const FRONT = 'Whenever Sephiroth enters or attacks, you may sacrifice another creature. If you do, draw a card.\nWhenever another creature dies, target opponent loses 1 life and you gain 1 life. If this is the fourth time this ability has resolved this turn, transform Sephiroth.';
const BACK = 'Flying\nSuper Nova — As this creature transforms into Sephiroth, One-Winged Angel, you get an emblem with "Whenever a creature dies, target opponent loses 1 life and you gain 1 life."\nWhenever Sephiroth attacks, you may sacrifice any number of other creatures. If you do, draw that many cards.';
const front = { name: 'Sephiroth, Fabled SOLDIER', manaCost: '{2}{B}', typeLine: 'Legendary Creature — Human Avatar Soldier', oracleText: FRONT, power: '3', toughness: '3', colors: ['B'] };
const back = { name: 'Sephiroth, One-Winged Angel', manaCost: '', typeLine: 'Legendary Creature — Angel Nightmare Avatar', oracleText: BACK, power: '5', toughness: '5', colors: ['B'] };
const sephiroth = card({
  name: `${front.name} // ${back.name}`, typeLine: `${front.typeLine} // ${back.typeLine}`, oracleText: `${FRONT}\n//\n${BACK}`,
  manaCost: '{2}{B}', cmc: 3, power: '3', toughness: '3', colors: ['B'], keywords: ['Flying', 'Transform', 'Super Nova'], layout: 'transform', faces: [front, back],
} as Partial<Card> & { name: string; typeLine: string; oracleText: string });

const lives = (t: Table) => t.g.players.map((p) => p.life);

/** Distrugge una creatura e risolve tutto, puntando sempre l'avversario `foe`. */
function kill(t: Table, foe: number) {
  const o = t.field(creature('Orso'), 1);
  t.cast(spell('Destroy target creature.', `Colpo ${o.id}`), { targets: [{ kind: 'perm', id: o.id }], noResolve: true });
  perform(t.g, 0, { type: 'resolve' });
  for (let i = 0; i < 10 && t.g.stack.length; i++) perform(t.g, 0, { type: 'resolve', targets: [{ kind: 'player', id: foe }] });
}

describe('Sephiroth, Fabled SOLDIER', () => {
  it('fronte e retro sono letti per intero', () => {
    expect(scriptFor(sephiroth).unsupported).toEqual([]);
    expect(scriptFor(backFace(sephiroth)!).unsupported).toEqual([]);
  });

  it('a ogni creatura morta perde vita solo l\'avversario scelto', () => {
    const t = table({ human: true });
    const s = t.field(sephiroth);
    const drain = scriptFor(sephiroth).triggers.find((x) => x.event === 'creatureDies')!.effects[0];
    expect(legalTargets(t.g, 0, drain, s).map((x) => x.id)).toEqual([1, 2, 3]);
    kill(t, 2);
    expect(lives(t)).toEqual([41, 40, 39, 40]);
    kill(t, 3);
    expect(lives(t)).toEqual([42, 40, 39, 39]);
  });

  it('anche l\'IA ne colpisce uno solo', () => {
    const t = table();
    t.field(sephiroth);
    const o = t.field(creature('Orso'), 1);
    t.cast(spell('Destroy target creature.', 'Colpo'), { targets: [{ kind: 'perm', id: o.id }], noResolve: true });
    for (let i = 0; i < 10 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    expect(lives(t)[0]).toBe(41);
    expect(lives(t).slice(1).sort()).toEqual([39, 40, 40]);
  });

  it('alla quarta volta si trasforma e dà l\'emblema, che continua a colpire un avversario', () => {
    const t = table({ human: true });
    const s = t.field(sephiroth);
    for (let i = 0; i < 4; i++) kill(t, 1);
    expect(t.perm(s).obj.card.name).toBe('Sephiroth, One-Winged Angel');
    expect(t.g.emblems?.length).toBe(1);
    expect(lives(t)).toEqual([44, 36, 40, 40]);
    kill(t, 2);
    expect(lives(t)).toEqual([45, 36, 39, 40]);
    // L'emblema resta anche senza Sephiroth.
    t.g.battlefield = [];
    kill(t, 3);
    expect(lives(t)).toEqual([46, 36, 39, 39]);
  });

  it('il retro, attaccando, sacrifica altre creature e pesca altrettante carte', () => {
    const t = table({ human: true });
    const s = t.field(backFace(sephiroth)!);
    const a = t.field(creature('A')), b = t.field(creature('B')), c = t.field(creature('C'));
    t.g.step = 'attack';
    t.act({ type: 'declareAttackers', attacks: [{ attacker: s.id, defender: 1 }] });
    t.resolve();
    const ch = t.choice();
    if (ch?.kind !== 'opt') throw new Error('manca la scelta');
    expect([...ch.ids!].sort()).toEqual([a.id, b.id, c.id].sort());
    t.pick([ch.ids!.indexOf(a.id), ch.ids!.indexOf(c.id)]);
    expect(t.fieldNames(0)).toEqual(['Sephiroth, One-Winged Angel', 'B']);
    expect(t.handNames(0).length).toBe(2);
  });
});
