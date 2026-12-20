import { describe, expect, it } from 'vitest';
import { castableCards, createGame, perform, runAI } from '../../src/index.ts';
import { real, table } from '../harness.ts';

// Regole del Commander: tassa, danno da comandante, mulligan, partite intere.

describe('comandante', () => {
  it('torna nella zona di comando e costa 2 in più ogni volta', () => {
    const t = table();
    const g = t.g;
    t.lands('Forest', 4);
    t.lands('Island', 3);
    const p = g.players[0];
    const cmd = p.commandZone[0];
    t.act({ type: 'cast', card: cmd.id }, 0);
    expect(g.stack.map((x) => x.source.id)).toEqual([cmd.id]);
    expect(t.onField(cmd)).toBe(false);
    t.resolveTop();
    expect(t.onField(cmd)).toBe(true);
    // Viene distrutto: torna nella zona di comando, e ora costa 2 in più.
    g.battlefield.filter((x) => x.controller === 0).forEach((x) => (x.tapped = false));
    p.commanderCasts[cmd.id] = 1;
    g.battlefield.splice(g.battlefield.findIndex((x) => x.obj.id === cmd.id), 1);
    p.commandZone.push(cmd);
    expect(castableCards(g, 0).some((o) => o.id === cmd.id)).toBe(true); // 5+2 = 7 terre
    t.field('Forest');
    g.battlefield.filter((x) => x.controller === 0).slice(0, 2).forEach((x) => (x.tapped = true));
    expect(castableCards(g, 0).some((o) => o.id === cmd.id)).toBe(false); // solo 6 disponibili
  });

  it('il danno da comandante si accumula e a 21 si perde', () => {
    const t = table();
    const g = t.g;
    const cmd = g.players[0].commandZone.shift()!;
    g.battlefield.push({ obj: cmd, controller: 0, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    t.attack([[cmd, 2]]);
    t.block(2);
    expect(g.players[2].commanderDamage[cmd.id]).toBe(3);
    g.players[2].commanderDamage[cmd.id] = 21;
    t.act({ type: 'endTurn' }, 0);
    expect(g.players[2].lost).toBe(true);
  });
});

describe('inizio partita', () => {
  it('mulligan Commander: il primo è gratuito, poi una carta in fondo', () => {
    const decks = [0, 1, 2, 3].map((i) => ({ name: `G${i}`, isHuman: false, commanders: [real('Tatyova, Benthic Druid')], cards: Array.from({ length: 99 }, () => real('Forest')) }));
    const g = createGame(decks, 7);
    expect(g.step).toBe('mulligan');
    const first = g.waitingFor;
    perform(g, first, { type: 'mulligan' });
    expect(g.players[first].hand.length).toBe(7);
    expect(() => perform(g, first, { type: 'keep', bottom: [g.players[first].hand[0].id] })).toThrow();
    perform(g, first, { type: 'mulligan' });
    perform(g, first, { type: 'keep', bottom: [g.players[first].hand[0].id] });
    expect(g.players[first].hand.length).toBe(6);
    expect(g.waitingFor).not.toBe(first);
    for (let i = 0; i < 3; i++) perform(g, g.waitingFor, { type: 'keep', bottom: [] });
    expect(g.step).toBe('main1');
    expect(g.waitingFor).toBe(first);
  });
});
