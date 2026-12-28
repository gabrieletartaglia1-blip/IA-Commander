/** Mazzi attorno al comandante, mana tenuto per rispondere, previsione del turno dopo. */
import { describe, expect, it } from 'vitest';
import { lookAhead } from '../src/ai-look.ts';
import { cloneState, decide, perform, planPayment, randomDeck, runAI } from '../src/index.ts';
import { planFor } from '../src/deck-themes.ts';
import { card, creature, spell, table } from './harness.ts';
import { testIndex } from './test-cards.ts';

const types = new Set(['Elf', 'Zombie', 'Angel', 'Human']);
const boss = (oracleText: string, sub = 'Human') => card({ name: 'Capo, il Primo', typeLine: `Legendary Creature — ${sub}`, oracleText, power: '3', toughness: '3' });
const elf = card({ name: 'Elfo', typeLine: 'Creature — Elf', oracleText: '', power: '1', toughness: '1' });
const bear = creature('Orso');

describe('il piano di un comandante', () => {
  it('riconosce il tipo di creatura che chiede', () => {
    const p = planFor(boss('Other Elves you control get +1/+1.'), types);
    expect(p.tribes).toEqual(['Elf']);
    expect(p.synergy(elf)).toBeGreaterThan(p.synergy(bear));
  });
  it('riconosce i segnalini e premia chi li moltiplica', () => {
    const p = planFor(boss('At the beginning of combat, put a +1/+1 counter on target creature you control.'), types);
    expect(p.themes.map((t) => t.name)).toContain('+1/+1');
    expect(p.synergy(spell('Proliferate.'))).toBeGreaterThan(p.synergy(bear));
  });
  it('se non chiede niente gioca con i suoi simili, solo quando sono abbastanza', () => {
    expect(planFor(boss('Flying', 'Angel'), types, () => 40).tribes).toEqual(['Angel']);
    expect(planFor(boss('Flying', 'Angel'), types, () => 5).tribes).toEqual([]);
  });
  it('i mazzi restano di 100 carte, nei colori del comandante e senza doppioni', () => {
    for (let s = 1; s <= 12; s++) {
      const d = randomDeck(testIndex, s * 17, 'IA');
      const id = d.commanders[0].colorIdentity;
      expect(d.cards.length + d.commanders.length).toBe(100);
      expect(d.cards.every((c) => c.colorIdentity.every((x) => id.includes(x)))).toBe(true);
      const names = d.cards.filter((c) => !/Basic/.test(c.typeLine)).map((c) => c.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

describe('mana per rispondere', () => {
  const counter = spell('Counter target spell.', 'Contromagia', true, { manaCost: '{U}{U}', cmc: 2, colors: ['U'] });
  it('paga lasciando libere le terre giuste per la contromagia', () => {
    const t = table();
    t.g.step = 'main1';
    t.fieldN('Island', 2); t.fieldN('Forest', 2);
    const c = t.hand(counter);
    const o = t.hand(creature('Orso', 3, 3, '', { manaCost: '{2}', cmc: 2 }));
    for (let i = 0; i < 6 && t.g.players[0].hand.some((x) => x.id === o.id); i++) runAI(t.g, 1);
    expect(t.g.players[0].hand.map((x) => x.id)).toEqual([c.id]);
    expect(planPayment(t.g, 0, { generic: 0, pips: [['U'], ['U']] })).toBeTruthy();
    // La preferenza vale solo per quel pagamento.
    expect(t.g.keepMana?.[0]).toBeUndefined();
  });
});

describe('previsione fino al turno dopo', () => {
  it('con più pescate dà un valore a ogni mossa rimasta e tiene sempre la prima', () => {
    const t = table();
    t.g.step = 'attack';
    const a = t.field(creature('Mia', 3, 3));
    const actions = [[], [1], [2], [3]].map((ds) => ({ type: 'declareAttackers' as const, attacks: ds.map((d) => ({ attacker: a.id, defender: d })) }));
    const seen = lookAhead(t.g, 0, actions, 20000, 3);
    expect(seen.length).toBeLessThan(actions.length);
    expect(seen.map((x) => x.action)).toContain(actions[0]);
    expect(seen.every((x) => Number.isFinite(x.value))).toBe(true);
  });
  it('a Difficile gli attacchi scelti sono sempre permessi', () => {
    const t = table();
    t.g.players[0].level = 'difficile';
    t.g.aiMs = 100;
    t.g.step = 'attack';
    for (let i = 0; i < 4; i++) t.field(creature(`Mia ${i}`, 2 + i, 3));
    t.field(creature('Muro', 1, 6), 1);
    const x = decide(t.g, 0);
    if (x.type !== 'declareAttackers') throw new Error(x.type);
    expect(new Set(x.attacks.map((y) => y.attacker)).size).toBe(x.attacks.length);
    expect(x.attacks.length).toBeGreaterThan(0);
    perform(t.g, 0, x);
  });
  it('una previsione interrotta a metà non viene confrontata', () => {
    const t = table();
    t.g.step = 'main1';
    expect(lookAhead(t.g, 0, [{ type: 'goToCombat' }], -1e6)).toEqual([]);
    expect(lookAhead(t.g, 0, [{ type: 'goToCombat' }], 5000)).toHaveLength(1);
  });
  it('prevedere non cambia la partita vera', () => {
    const t = table();
    t.g.step = 'main1';
    const before = JSON.stringify(cloneState(t.g).players.map((p) => p.life));
    lookAhead(t.g, 0, [{ type: 'goToCombat' }], 300);
    expect(JSON.stringify(t.g.players.map((p) => p.life))).toBe(before);
    expect(t.g.step).toBe('main1');
  });
});
