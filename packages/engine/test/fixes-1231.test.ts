/** Le segnalazioni del 30 e 31 dicembre 2026. */
import { describe, expect } from 'vitest';
import type { Card } from '@iac/cards';
import { legalTargets, perform, scriptFor, type TargetRef } from '../src/index.ts';
import { effectNeedsTarget } from '../src/abilities.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

/** I bersagli possibili di ogni effetto che ne chiede uno: `G0`… per i giocatori, il nome per i permanenti. */
function targetsOf(t: Table, c: Card, src = t.field(c)): string[][] {
  const s = scriptFor(c);
  expect(s.unsupported).toEqual([]);
  const fx = [...s.spellEffects, ...s.triggers.flatMap((x) => x.effects), ...s.activated.flatMap((x) => x.effects)];
  const name = (r: TargetRef) => (r.kind === 'player' ? `G${r.id}` : t.perm(r.id).obj.card.name);
  return fx.filter(effectNeedsTarget).map((e) => legalTargets(t.g, 0, e, src).map(name).sort());
}
const sides = (t: Table) => { t.field(creature('Mia')); t.field(creature('Sua'), 1); };

describe('bersagli: "target opponent" e "you control"', () => {
  cardTest('Ms. Bumbleflower', 'fa pescare solo un avversario; il segnalino va su qualunque creatura', (t) => {
    sides(t);
    const [who, what] = targetsOf(t, creature('Ms. Bumbleflower', 1, 5, 'Vigilance\nWhenever you cast a spell, target opponent draws a card. Put a +1/+1 counter on target creature. It gains flying until end of turn. If this is the second time this ability has resolved this turn, you draw two cards.'));
    expect(who).toEqual(['G1', 'G2', 'G3']);
    expect(what).toEqual(['Mia', 'Ms. Bumbleflower', 'Sua']);
  });
  cardTest('Necklace of Girion', 'solo le proprie creature', (t) => {
    sides(t);
    const all = targetsOf(t, card({ name: 'Necklace of Girion', typeLine: 'Legendary Artifact', oracleText: 'Whenever you cast a green spell and whenever a Forest you control enters, put a +1/+1 counter on target creature you control.\n{T}: Add {G}.' }));
    expect(all).toEqual([['Mia'], ['Mia']]);
  });
  cardTest('Crude Bent Blade', '"target opponent sacrifices" non può bersagliare se stessi', (t) => {
    expect(targetsOf(t, card({ name: 'Lama', typeLine: 'Artifact', oracleText: 'When this artifact enters, target opponent sacrifices a creature of their choice.' }))).toEqual([['G1', 'G2', 'G3']]);
    expect(targetsOf(t, spell('Target player sacrifices a creature of their choice.'))[0]).toContain('G0');
  });
  cardTest('Frost Lynx', 'TAPpa solo creature avversarie', (t) => {
    sides(t);
    expect(targetsOf(t, creature('Frost Lynx', 2, 2, "When this creature enters, tap target creature an opponent controls. That creature doesn't untap during its controller's next untap step."))).toEqual([['Sua']]);
  });
  cardTest('Feat of Resistance', 'un bersaglio solo: segnalino e protezione sulla stessa creatura', (t) => {
    sides(t);
    expect(targetsOf(t, spell('Put a +1/+1 counter on target creature you control. It gains protection from the color of your choice until end of turn.'))).toEqual([['Mia']]);
  });
});

describe('Approach of the Second Sun', () => {
  const approach = spell("If this spell was cast from your hand and you've cast another spell named Approach of the Second Sun this game, you win the game. Otherwise, put Approach of the Second Sun into its owner's library seventh from the top and you gain 7 life.", 'Approach of the Second Sun');
  cardTest('Approach of the Second Sun', 'la prima volta va settima dalla cima e dà 7 punti vita; la seconda si vince', (t) => {
    const n = t.g.players[0].library.length;
    const o = t.cast(approach);
    expect(t.life()).toBe(47);
    expect(t.graveNames()).toEqual([]);
    expect(t.g.players[0].library).toHaveLength(n + 1);
    expect(t.g.players[0].library[6].id).toBe(o.id);
    t.cast(approach);
    expect(t.g.step).toBe('gameOver');
    expect(t.g.winner).toBe(0);
  });
  cardTest('Approach of the Second Sun', 'conta anche se la prima è stata neutralizzata', (t) => {
    t.cast(approach, { noResolve: true });
    const it = t.g.stack.pop()!;
    t.g.players[0].graveyard.push(it.source);
    t.g.priority = undefined;
    t.cast(approach);
    expect(t.g.winner).toBe(0);
  });
});

describe('Edric', () => {
  const edric = creature('Edric', 2, 2, 'Whenever a creature deals combat damage to one of your opponents, its controller may draw a card.');
  const hit = (t: Table, owner: number) => {
    t.field(edric, owner);
    const a = t.field(creature('Attaccante', 2, 2), 1);
    perform(t.g, 1, { type: 'goToCombat' });
    t.act({ type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 2 }] });
    for (let i = 0; i < 10 && t.g.step === 'block'; i++) t.act(t.g.stack.length ? (t.g.stack.at(-1)!.controller === t.g.waitingFor ? { type: 'resolve' } : { type: 'pass' }) : { type: 'declareBlockers', blocks: [] });
    t.resolve();
    expect(t.life(2)).toBe(38);
    return t.g.log.some((l) => /Si innesca Edric/.test(l.text));
  };
  cardTest('Edric, Spymaster of Trest', 'non si innesca se il danno è a chi controlla Edric', (t) => { expect(hit(t, 2)).toBe(false); }, { active: 1 });
  cardTest('Edric, Spymaster of Trest', 'si innesca se il danno è a un suo avversario', (t) => { expect(hit(t, 0)).toBe(true); }, { active: 1 });
  cardTest('Edric, Spymaster of Trest', 'bersagliare un giocatore non lo fa scattare', (t) => {
    t.field(edric);
    t.castText('Target opponent draws a card.', [{ kind: 'player', id: 1 }]);
    expect(t.g.log.some((l) => /Si innesca Edric/.test(l.text))).toBe(false);
  });
});

describe('fase iniziale divisa in passi', () => {
  const watcher = creature('Sfinge', 4, 6, 'Whenever an opponent draws a card, you gain 1 life.');
  const bolt = spell('You gain 3 life.', 'Istante', true);
  cardTest('acquisizione', 'quello che scatta pescando si risolve nel passo di acquisizione, non nella fase principale', (t) => {
    t.field(watcher);
    t.hand(bolt);
    perform(t.g, 0, { type: 'endTurn' });
    expect([t.g.active, t.g.step, t.g.stack.at(-1)?.source.card.name]).toEqual([1, 'draw', 'Sfinge']);
    t.resolve();
    expect([t.g.active, t.g.step]).toEqual([1, 'main1']);
    expect(t.life()).toBe(41);
    expect(t.handNames(1)).toHaveLength(1);
  }, { human: true });
  for (const [stop, hand] of [['upkeep', 0], ['draw', 1]] as const)
    cardTest('checkpoint', `${stop}: la priorità arriva ${hand ? 'dopo' : 'prima di'} pescare`, (t) => {
      t.g.stops = { 0: [stop] };
      t.hand(bolt);
      perform(t.g, 0, { type: 'endTurn' });
      expect([t.g.active, t.g.step, t.g.waitingFor]).toEqual([1, stop, 0]);
      expect(t.handNames(1)).toHaveLength(hand);
      perform(t.g, 0, { type: 'pass' });
      expect([t.g.step, t.g.waitingFor]).toEqual(['main1', 1]);
      expect(t.handNames(1)).toHaveLength(1);
    }, { human: true });
});
