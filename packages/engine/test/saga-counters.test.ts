import { describe, expect, it } from 'vitest';
import { toCard } from '../../cards/src/build.ts';
import { legalTargets, perform, scriptFor, stackTargetsNeeded } from '../src/index.ts';
import type { Card } from '../../cards/src/types.ts';
import { creature, Table } from './harness.ts';
import raw from './saga-cards.json' with { type: 'json' };

/** I capitoli si innescano con qualunque segnalino sapere, non solo con quello messo a inizio turno. */
const cards = (raw as { oracle_id: string }[]).map((c) => toCard(c.oracle_id, c as never, '2025-01-01')!) as Card[];
const C = (n: string) => cards.find((c) => c.name.startsWith(n))!;

const table = (human: boolean, lore = 1) => {
  const t = new Table({ human });
  for (const l of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) t.fieldN(l, 4);
  const saga = t.field(C('History of Benalia'));
  Object.assign(t.perm(saga), { lore, loreSeen: lore });
  t.field(creature('Nemico'), 1);
  return { t, saga };
};
const knights = (t: Table) => t.g.battlefield.filter((x) => x.controller === 0 && x.obj.token && /Knight/.test(x.obj.card.typeLine + x.obj.card.name)).length;

/** Risolve tutta la pila, scegliendo la Saga (o il segnalino sapere) quando si può. */
function settle(t: Table, saga: number) {
  for (let i = 0; i < 40 && (t.g.stack.length || t.choice()); i++) {
    const c = t.choice() as { kind: string; why?: string; ids?: number[]; options?: string[] } | undefined;
    const top = t.g.stack.at(-1)!;
    const who = t.g.waitingFor;
    if (c) {
      const at = Math.max(0, c.ids?.indexOf(saga) ?? -1, c.options?.findIndex((x) => /lore|aggiungi/i.test(x)) ?? -1);
      perform(t.g, who, { type: 'resolve', pick: [c.kind === 'sacrifice' ? c.ids![at] : at] });
    } else if (top.controller !== who) perform(t.g, who, { type: 'pass' });
    else {
      const targets = stackTargetsNeeded(top).map((e) => { const l = legalTargets(t.g, who, e, top.source); return l.find((x) => x.id === saga) ?? l[0]; });
      perform(t.g, who, targets.length ? { type: 'resolve', targets } : { type: 'resolve' });
    }
  }
}

function attack(t: Table, id: number, saga: number) {
  perform(t.g, 0, { type: 'goToCombat' });
  settle(t, saga);
  perform(t.g, 0, { type: 'declareAttackers', attacks: [{ attacker: id, defender: 2 }] });
  settle(t, saga);
}

describe.each([['umano', true], ['IA', false]])('segnalini sapere messi da altre carte (%s)', (_, human) => {
  it.each(['Dathon', 'Satsuki'])('%s: abilità attivata', (n) => {
    const { t, saga } = table(human);
    const o = t.field(C(n));
    const i = scriptFor(C(n)).activated.findIndex((a) => /counter/.test(a.text));
    const needs = legalTargets(t.g, 0, scriptFor(C(n)).activated[i].effects[0], o).length > 0;
    perform(t.g, 0, { type: 'activate', perm: o.id, ability: i, targets: needs ? [{ kind: 'perm', id: saga.id }] : [] });
    settle(t, saga.id);
    expect(t.perm(saga).lore).toBe(2);
    expect(knights(t)).toBe(1);
  });

  it.each(['Keldon Warcaller', 'Chong and Lily'])('%s: quando attacca', (n) => {
    const { t, saga } = table(human);
    attack(t, t.field(C(n)).id, saga.id);
    expect(t.perm(saga).lore).toBe(2);
    expect(knights(t)).toBe(1);
  });

  it('Contentious Plan: proliferare', () => {
    const { t, saga } = table(human);
    perform(t.g, 0, { type: 'cast', card: t.hand(C('Contentious Plan')).id, targets: [] });
    settle(t, saga.id);
    expect(t.perm(saga).lore).toBe(2);
    expect(knights(t)).toBe(1);
  });

  it('Clash of the Eikons: toglierlo non innesca, metterlo sì', () => {
    // "Choose one or more": i modi sono le combinazioni; 1 = solo il secondo, 3 = solo il terzo.
    for (const [mode, lore, n] of [[1, 0, 0], [3, 2, 1]]) {
      const { t, saga } = table(human);
      perform(t.g, 0, { type: 'cast', card: t.hand(C('Clash')).id, mode, targets: [{ kind: 'perm', id: saga.id }] });
      settle(t, saga.id);
      expect([t.perm(saga).lore, knights(t)]).toEqual([lore, n]);
    }
  });

  it('Storyweave: due segnalini, due capitoli; con il terzo la Saga si sacrifica', () => {
    const { t, saga } = table(human);
    perform(t.g, 0, { type: 'cast', card: t.hand(C('Storyweave')).id, mode: 1, targets: [{ kind: 'perm', id: saga.id }] });
    settle(t, saga.id);
    expect(knights(t)).toBe(1);
    const text = t.g.log.map((l) => l.text).join('\n');
    expect(text).toContain('capitolo 2');
    expect(text).toContain('capitolo 3');
    expect(t.g.players[0].graveyard.some((o) => o.id === saga.id)).toBe(true);
  });

  it('Sigurd si innesca una volta per segnalino, anche se lo mette Keldon Warcaller', () => {
    const { t, saga } = table(human);
    t.field(C('Sigurd'));
    attack(t, t.field(C('Keldon')).id, saga.id);
    expect(t.g.log.filter((l) => l.text.startsWith('Si innesca Sigurd')).length).toBe(1);
  });
});

it('Un salvataggio vecchio non rifà i capitoli già avvenuti', () => {
  const { t, saga } = table(true, 2);
  delete t.perm(saga).loreSeen;
  attack(t, t.field(creature('Mio')).id, saga.id);
  expect(t.perm(saga).lore).toBe(2);
  expect(knights(t)).toBe(0);
});
