/** Statistiche personali e scelta dei suoni: le parti senza interfaccia. */
import { describe, expect, it } from 'vitest';
import { Table } from '../../../packages/engine/test/harness.ts';
import { creature, LAND } from '../../../packages/engine/test/harness.ts';
import { addRecord, byDeck, recordOf, summary, type GameRecord } from '../src/stats.ts';
import { MAX_AT_ONCE, soundsBetween, soundSnapshot } from '../src/game-sounds.ts';

const row = (id: string, won: boolean, deck?: { id: string; name: string }): GameRecord => ({ id, date: '2026-12-27', ...(deck && { deck }), commanders: ['X'], opponents: [], won, turns: 10, level: 'normale' });

describe('statistiche', () => {
  it('una partita in corso non si conta; vinta o persa sì', () => {
    const g = new Table({ human: true }).g;
    expect(recordOf(g, 0)).toBeUndefined();
    g.step = 'gameOver';
    g.winner = 0;
    expect(recordOf(g, 0)).toMatchObject({ won: true, level: 'normale', opponents: [expect.any(Array), expect.any(Array), expect.any(Array)] });
    g.winner = 2;
    g.players[0].lost = true;
    expect(recordOf(g, 0)).toMatchObject({ won: false });
  });
  it('se sei eliminato la sconfitta conta subito, col turno in cui sei uscito', () => {
    const g = new Table({ human: true }).g;
    g.players[0].lost = true;
    g.turn = 30;
    g.recap!.out.push({ p: 0, turn: 12, why: 'punti vita a zero' });
    expect(recordOf(g, 0)).toMatchObject({ won: false, turns: 12 });
  });
  it('le prove da solo e le sotto-partite non contano', () => {
    const g = new Table({ human: true }).g;
    g.step = 'gameOver';
    expect(recordOf({ ...g, practice: true }, 0)).toBeUndefined();
    expect(recordOf({ ...g, recap: undefined }, 0)).toBeUndefined();
  });
  it('la stessa partita si conta una volta sola', () => {
    const l = addRecord(addRecord([], row('a', true)), row('a', false));
    expect(l).toEqual([row('a', true)]);
  });
  it('divide per mazzo e mette insieme i mazzi casuali', () => {
    const l = [row('a', true, { id: '1', name: 'Vecchio' }), row('b', false, { id: '1', name: 'Nuovo' }), row('c', true), row('d', true, { id: '1', name: 'Nuovo' })];
    expect(byDeck(l).map((d) => [d.name, d.sum.wins, d.sum.games])).toEqual([['Nuovo', 2, 3], ['Mazzi casuali', 1, 1]]);
    expect(summary([])).toEqual({ games: 0, wins: 0, turns: 0 });
  });
});

describe('suoni', () => {
  const change = (f: (t: Table) => void, setup?: (t: Table) => void) => {
    const t = new Table({ human: true });
    setup?.(t);
    const was = soundSnapshot(t.g, 0);
    f(t);
    return soundsBetween(was, t.g, 0);
  };
  it('niente cambia, nessun suono', () => expect(change(() => {})).toEqual([]));
  it('terra, pedina e pescata', () => {
    expect(change((t) => t.field(LAND))).toEqual(['land']);
    expect(change((t) => { t.field(creature()).token = { power: 1, toughness: 1, colors: [], keywords: [] }; })).toEqual(['token']);
    expect(change((t) => t.hand(LAND))).toEqual(['draw']);
  });
  it('il danno suona secondo la grandezza', () => {
    const hit = (n: number) => change((t) => { t.g.players[2].life -= n; });
    expect([hit(1), hit(5), hit(15)]).toEqual([['hitSmall'], ['hitMid'], ['hitBig']]);
    expect(change((t) => { t.g.players[0].life += 3; })).toEqual(['gain']);
  });
  it('una creatura che va al cimitero suona, una che torna in mano a un avversario no', () => {
    const go = (zone: 'graveyard' | 'hand') => change((t) => { const x = t.g.battlefield.pop()!; t.g.players[1][zone].push(x.obj); }, (t) => t.field(creature(), 1));
    expect(go('graveyard')).toEqual(['death']);
    expect(go('hand')).toEqual([]);
  });
  it('vittoria e sconfitta coprono tutto il resto', () => {
    expect(change((t) => { t.field(LAND); t.g.step = 'gameOver'; t.g.winner = 0; })).toEqual(['victory']);
    expect(change((t) => { t.g.players[0].lost = true; t.g.players[0].life = 0; })).toEqual(['defeat']);
    expect(change((t) => { t.g.step = 'gameOver'; t.g.winner = 2; }, (t) => { t.g.players[0].lost = true; })).toEqual([]);
  });
  it('mai più di tre insieme', () => {
    const l = change((t) => { t.field(LAND); t.hand(LAND); t.g.players[0].life += 1; t.g.players[1].life -= 12; t.field(creature()).token = { power: 1, toughness: 1, colors: [], keywords: [] }; });
    expect(l).toHaveLength(MAX_AT_ONCE);
    expect(l[0]).toBe('hitBig');
  });
});
