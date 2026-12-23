import { expect } from 'vitest';
import { decide, perform } from '../src/index.ts';
import { card, cardTest, type Table } from './harness.ts';

const VAULT = card({ name: 'Mana Vault', typeLine: 'Artifact', manaCost: '{1}', cmc: 1, oracleText: "~ doesn't untap during your untap step.\nAt the beginning of your upkeep, you may pay {4}. If you do, untap ~.\nAt the beginning of your draw step, if ~ is tapped, it deals 1 damage to you.\n{T}: Add {C}{C}{C}." });

/** Gioca quattro turni interi e dice in quali turni si è innescata Mana Vault, e la vita persa da ciascuno. */
function giro(t: Table): { turni: number[]; vite: number[] } {
  const g = t.g, fine = g.turn + 4, viste = new Set<number>(), turni: number[] = [];
  const vite = g.players.map((p) => p.life);
  perform(g, 0, { type: 'endTurn' });
  for (let i = 0; i < 600 && g.turn <= fine && g.step !== 'gameOver'; i++) {
    for (const it of g.stack) if (it.source.card.name === 'Mana Vault' && !viste.has(it.id) && /draw step/.test(it.text)) { viste.add(it.id); turni.push(g.active); }
    const top = g.stack.at(-1);
    if (g.turn === fine && !top) break;
    if (top) perform(g, g.waitingFor, top.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
    else perform(g, g.waitingFor, decide(g, g.waitingFor));
  }
  return { turni, vite: g.players.map((p, i) => vite[i] - p.life) };
}

cardTest('Mana Vault', 'TAPpata, si innesca solo nella sottofase di acquisizione di chi la controlla', (t) => {
  t.field(VAULT, 2, { tapped: true });
  expect(giro(t)).toEqual({ turni: [2], vite: [0, 0, 1, 0] });
});
cardTest('Mana Vault', 'STAPpata, non si innesca', (t) => {
  t.field(VAULT, 2);
  t.g.players[2].hand = [];
  expect(giro(t).turni).toEqual([]);
});
