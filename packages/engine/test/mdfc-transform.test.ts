/** Carte modali a due facce che si trasformano (Tony Stark, Peter Parker, Bruce Banner…): segnalazione del 31 dicembre 2026. */
import { describe, expect } from 'vitest';
import { toCard } from '../../cards/src/build.ts';
import { backFace, cmcOf, faceOptions15, perform, power, scriptFor, transformPerm } from '../src/index.ts';
import { card, cardTest, creature, spell } from './harness.ts';
import raw from './mdfc-cards.json' with { type: 'json' };

const cards = (raw as unknown as (Parameters<typeof toCard>[1] & { oracle_id: string })[]).map((c) => toCard(c.oracle_id, c, '2025-09-26')!);
const LANDS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const tony = cards.find((c) => c.name.startsWith('Tony Stark'))!;

describe('carte modali che si trasformano', () => {
  for (const c of cards)
    cardTest(c.name, "si trasforma con la sua abilità, e lasciando il campo torna sul fronte", (t) => {
      const [front, back] = c.faces!;
      const s = scriptFor(c), i = s.activated.findIndex((a) => a.effects.some((e) => e.kind === 'transform'));
      expect([s.unsupported, scriptFor(backFace(c)!).unsupported]).toEqual([[], []]);
      for (const l of LANDS) t.fieldN(l, 4);
      const o = t.field(c);
      expect(cmcOf(o)).toBe(c.cmc);
      t.activate(o, i);
      expect(o.card.name).toBe(back.name);
      expect(power(t.perm(o))).toBe(Number(back.power) + (t.perm(o).counters ?? 0));
      // Conta il costo della faccia visibile: è diverso dalle altre carte a due facce.
      expect(o.card.manaCost).toBe(back.manaCost);
      expect(cmcOf(o)).toBeGreaterThan(c.cmc);
      t.castText('Return target creature to its owner\'s hand.', [{ kind: 'perm', id: o.id }]);
      expect(o.card.name).toBe(c.name);
      expect(front.name).not.toBe(back.name);
    }, { human: true });

  cardTest(tony.name, 'trasformato, a inizio combattimento può mettere un artefatto sul campo', (t) => {
    for (const l of LANDS) t.fieldN(l, 4);
    const o = t.field(tony);
    t.activate(o, scriptFor(tony).activated.findIndex((a) => a.effects.some((e) => e.kind === 'transform')));
    t.hand(card({ name: 'Spada', typeLine: 'Artifact — Equipment', oracleText: 'Equipped creature gets +2/+0.\nEquip {2}' }));
    perform(t.g, 0, { type: 'goToCombat' });
    expect(t.g.stack.at(-1)?.source.id).toBe(o.id);
    for (let i = 0; i < 6 && t.g.stack.length; i++) t.act(t.choice() ? { type: 'resolve', pick: [0] } : { type: 'resolve' });
    expect(t.fieldNames(0)).toContain('Spada');
    expect(power(t.perm(o))).toBe(7);
  }, { human: true });

  cardTest(tony.name, 'lanciato dal retro, se si trasforma torna Tony Stark', (t) => {
    const o = t.obj(tony);
    t.g.players[0].hand.push(o);
    for (const l of LANDS) t.fieldN(l, 4);
    const f = faceOptions15(t.g, 0).find((x) => x.obj.id === o.id)!;
    perform(t.g, 0, { type: 'cast', card: o.id, face15: f.face } as never);
    t.resolve();
    expect(o.card.name).toBe('The Invincible Iron Man');
    transformPerm(t.g, t.perm(o));
    expect(o.card.name).toBe(tony.name);
    transformPerm(t.g, t.perm(o));
    expect(o.card.name).toBe('The Invincible Iron Man');
  }, { human: true });

  cardTest('Carta modale con retro istantaneo', 'non si trasforma', (t) => {
    const mdfc = card({ ...creature('Fronte // Retro', 2, 2, '{1}: Transform Fronte.\n//\nDraw a card.'), layout: 'modal_dfc', faces: [
      { name: 'Fronte', manaCost: '{1}', typeLine: 'Creature — Bear', oracleText: '{1}: Transform Fronte.', power: '2', toughness: '2' },
      { name: 'Retro', manaCost: '{U}', typeLine: spell('').typeLine, oracleText: 'Draw a card.' },
    ] } as never);
    expect(backFace(mdfc)).toBeUndefined();
    void t;
  });
});
