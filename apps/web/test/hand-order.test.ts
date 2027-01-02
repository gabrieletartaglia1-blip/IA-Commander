import { describe, expect, it } from 'vitest';
import { moveItem, nearestSpot, spotWhile } from '../src/hand-order.ts';

describe('riordinare la mano', () => {
  it('le carte che fanno posto finiscono dove le mette il rilascio', () => {
    for (let from = 0; from < 7; from++) for (let to = 0; to < 7; to++) {
      const hand = [0, 1, 2, 3, 4, 5, 6];
      moveItem(hand, from, to);
      for (let i = 0; i < 7; i++) expect(hand.indexOf(i), `${from}→${to}`).toBe(spotWhile(i, from, to));
    }
  });
  it('sceglie il posto più vicino, anche sulla seconda riga', () => {
    const spots = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 150 }, { x: 100, y: 150 }];
    expect(nearestSpot(spots, { x: -500, y: 10 })).toBe(0);
    expect(nearestSpot(spots, { x: 60, y: 20 })).toBe(1);
    expect(nearestSpot(spots, { x: 90, y: 100 })).toBe(3);
  });
});
