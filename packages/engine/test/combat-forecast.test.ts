/** La previsione del combattimento: regole vere su una copia, senza toccare la partita. */
import { describe, expect, it } from 'vitest';
import { cloneable, createGame, forecastCombat, perform, quickDecide, randomDeck, runAI, type CombatForecast } from '../src/index.ts';
import { cardTest, creature, spell, type Table } from './harness.ts';
import { testIndex } from './test-cards.ts';

const H = { human: true };
const kw = (name: string, p: number, th: number, ...words: string[]) => creature(name, p, th, words.join(', '), { keywords: words });

/** Il giocatore 1 attacca il giocatore 0 (umano), che deve dichiarare i blocchi. */
function attacked(t: Table, ids: number[]) {
  t.g.active = t.g.waitingFor = 1;
  t.g.step = 'attack';
  perform(t.g, 1, { type: 'declareAttackers', attacks: ids.map((attacker) => ({ attacker, defender: 0 })) });
  expect([t.g.step, t.g.waitingFor, t.g.combatWindow]).toEqual(['block', 0, undefined]);
}
const me = (f: CombatForecast | undefined, p = 0) => f!.players.find((x) => x.player === p);
/** Blocchi previsti. */
const blocks = (t: Table, ...bs: [number, number][]) => forecastCombat(t.g, 0, { blocks: bs.map(([blocker, attacker]) => ({ blocker, attacker })) });

describe('previsione dei blocchi', () => {
  cardTest('Senza blocchi', 'dice il danno subito e la vita che resta, e la partita vera non cambia', (t) => {
    const a = t.field(kw('A', 3, 3), 1);
    const b = t.field(kw('B', 2, 2));
    attacked(t, [a.id]);
    const before = cloneable(t.g);
    expect(me(blocks(t))).toMatchObject({ damage: 3, life: { from: 40, to: 37 }, out: false });
    expect(blocks(t, [b.id, a.id])).toEqual({ dies: [b.id], players: [] });
    expect(cloneable(t.g)).toEqual(before);
  }, H);
  cardTest('Attacco improvviso', 'chi colpisce per primo non muore', (t) => {
    const a = t.field(kw('A', 2, 2, 'First strike'), 1);
    const b = t.field(kw('B', 2, 2));
    attacked(t, [a.id]);
    expect(blocks(t, [b.id, a.id])!.dies).toEqual([b.id]);
  }, H);
  cardTest('Tocco letale', 'un 1/1 porta con sé un 5/5', (t) => {
    const a = t.field(kw('A', 5, 5), 1);
    const b = t.field(kw('B', 1, 1, 'Deathtouch'));
    attacked(t, [a.id]);
    expect(blocks(t, [b.id, a.id])!.dies.sort()).toEqual([a.id, b.id].sort());
  }, H);
  cardTest('Travolgere', 'il danno in eccesso arriva al giocatore', (t) => {
    const a = t.field(kw('A', 5, 5, 'Trample'), 1);
    const b = t.field(kw('B', 2, 2));
    attacked(t, [a.id]);
    const f = blocks(t, [b.id, a.id]);
    expect(me(f)).toMatchObject({ damage: 3, life: { to: 37 } });
  }, H);
  cardTest('Legame vitale', 'la vita guadagnata dal bloccante si conta a parte dal danno', (t) => {
    const a = t.field(kw('A', 4, 4), 1);
    const c = t.field(kw('C', 2, 2), 1);
    const b = t.field(kw('B', 3, 3, 'Lifelink'));
    attacked(t, [a.id, c.id]);
    expect(me(blocks(t, [b.id, a.id]))).toMatchObject({ damage: 2, life: { from: 40, to: 41 } });
  }, H);
  cardTest('Comandante', 'ventuno danni dallo stesso comandante sono letali anche con tanta vita', (t) => {
    const a = t.field(kw('Capo', 6, 6), 1);
    a.isCommander = true;
    t.g.players[0].commanderDamage[a.id] = 15;
    const b = t.field(kw('B', 1, 1));
    attacked(t, [a.id]);
    expect(me(blocks(t))).toMatchObject({ out: true, life: { to: 34 }, commander: { id: a.id, from: 15, to: 21 } });
    expect(me(blocks(t, [b.id, a.id]))).toBeUndefined();
  }, H);
  cardTest('Letale', 'se perdo lo dice, e i miei permanenti non contano come morti', (t) => {
    const a = t.field(kw('A', 5, 5), 1);
    t.field(kw('B', 1, 1));
    t.g.players[0].life = 5;
    attacked(t, [a.id]);
    expect(blocks(t)).toMatchObject({ dies: [], players: [{ player: 0, out: true }] });
  }, H);
  cardTest('Infettare', 'il danno diventa veleno', (t) => {
    const a = t.field(kw('A', 3, 3, 'Infect'), 1);
    attacked(t, [a.id]);
    expect(me(blocks(t))).toMatchObject({ life: { from: 40, to: 40 }, poison: { from: 0, to: 3 } });
  }, H);
  cardTest('Altri difensori', 'chi attacca gli altri non entra nella mia previsione', (t) => {
    const a = t.field(kw('A', 3, 3), 1);
    const c = t.field(kw('C', 9, 9), 1);
    t.g.active = t.g.waitingFor = 1;
    t.g.step = 'attack';
    perform(t.g, 1, { type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 0 }, { attacker: c.id, defender: 2 }] });
    for (let i = 0; i < 5 && !(t.g.waitingFor === 0 && !t.g.combatWindow); i++) t.act(t.g.combatWindow ? { type: 'pass' } : { type: 'declareBlockers', blocks: [] });
    expect(blocks(t)!.players.map((p) => [p.player, p.damage])).toEqual([[0, 3]]);
  }, H);
  cardTest('Blocco non valido', 'non si prevede niente', (t) => {
    const a = t.field(kw('A', 3, 3, 'Flying'), 1);
    const b = t.field(kw('B', 2, 2));
    attacked(t, [a.id]);
    expect(blocks(t, [b.id, a.id])).toBeUndefined();
  }, H);
});

describe('previsione degli attacchi', () => {
  cardTest('Se nessuno blocca', 'dice il danno a ciascun difensore e chi esce, senza contare le risposte', (t) => {
    const a = t.field(kw('A', 4, 4, 'Double strike'));
    const c = t.field(kw('C', 3, 3));
    t.field(kw('Muro', 0, 8), 1);
    t.hand(spell('Prevent all combat damage that would be dealt this turn.', 'Nebbia', true), 1);
    t.g.players[2].life = 3;
    t.g.step = 'attack';
    const f = forecastCombat(t.g, 0, { attacks: [{ attacker: a.id, defender: 1 }, { attacker: c.id, defender: 2 }] });
    expect(f!.dies).toEqual([]);
    expect(f!.players.map((p) => [p.player, p.damage, p.life.to, p.out])).toEqual([[1, 8, 32, false], [2, 3, 0, true]]);
    expect(t.g.players.map((p) => p.life)).toEqual([40, 40, 3, 40]);
    expect(t.perm(a).tapped).toBe(false);
  }, H);
});

describe('partite vere', () => {
  it('a ogni dichiarazione legale di una partita fra IA la previsione riesce e non cambia niente', () => {
    let n = 0;
    for (const seed of [5, 61]) {
      const g = createGame([0, 1, 2, 3].map((i) => randomDeck(testIndex, seed + i, `IA ${i}`)), seed, { aiMs: 30 });
      for (let i = 0; i < 500 && g.step !== 'gameOver' && g.turn < 40; i++) {
        const me = g.waitingFor;
        const a = !g.stack.length && !g.combatWindow && (g.step === 'attack' || g.step === 'block') ? quickDecide(g, me) : undefined;
        const plan = a?.type === 'declareAttackers' && a.attacks.length ? { attacks: a.attacks } : a?.type === 'declareBlockers' ? { blocks: a.blocks } : undefined;
        if (plan) {
          const before = JSON.stringify([g.players.map((p) => [p.life, p.hand.length, p.library.map((o) => o.id)]), g.battlefield.map((x) => [x.obj.id, x.tapped, x.damage]), g.nextId, g.rngState]);
          expect(forecastCombat(g, me, plan), `turno ${g.turn}, ${JSON.stringify(plan)}`).toBeDefined();
          expect(JSON.stringify([g.players.map((p) => [p.life, p.hand.length, p.library.map((o) => o.id)]), g.battlefield.map((x) => [x.obj.id, x.tapped, x.damage]), g.nextId, g.rngState])).toBe(before);
          n++;
        }
        runAI(g, 1);
      }
    }
    expect(n).toBeGreaterThan(10);
  });
});
