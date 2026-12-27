/** "Tieni mana": il pagamento automatico lascia stappate le fonti per le carte segnate, senza cambiare che cosa si può lanciare. */
import { describe, expect } from 'vitest';
import { castableCards, cloneState, keepManaLost, planPayment, toggleKeepMana } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

const counter = spell('Counter target spell.', 'Contromagia', true, { manaCost: '{U}{U}', cmc: 2, colors: ['U'] });
const bear = creature('Orso', 2, 2, '', { manaCost: '{2}', cmc: 2 });
const land = (name: string, ...cols: string[]) => card({ name, typeLine: 'Land', oracleText: `{T}: Add ${cols.map((c) => `{${c}}`).join(' or ')}.` });
/** Quante Isole restano stappate. */
const freshIslands = (t: Table) => t.g.battlefield.filter((x) => x.obj.card.name === 'Island' && !x.tapped).length;
const keep = (t: Table, c = counter) => { const o = t.hand(c); toggleKeepMana(t.g, 0, o.id); return o; };
const canPayUU = (t: Table) => !!planPayment({ ...t.g, keepMana: undefined }, 0, { generic: 0, pips: [['U'], ['U']] });

describe('tieni mana', () => {
  cardTest('Isole e Foreste', 'il generico si paga con le altre terre', (t) => {
    t.fieldN('Island', 2);
    t.fieldN('Forest', 2);
    keep(t);
    t.cast(bear);
    expect(freshIslands(t)).toBe(2);
  });
  cardTest('Terra doppia', 'il colore si paga con la doppia sbagliata solo se non toglie il blu', (t) => {
    // {G}{1}: la doppia U/G serve al blu, quindi verde dalla Foresta e generico dall'altra Foresta.
    t.field('Island');
    t.field(land('Doppia', 'U', 'G'));
    t.fieldN('Forest', 2);
    keep(t);
    t.cast(creature('Elfo', 2, 2, '', { manaCost: '{1}{G}', cmc: 2 }));
    expect(canPayUU(t)).toBe(true);
  });
  cardTest('Scambio di fonti', 'se la prima scelta di terre da tenere non lascia pagare, ne prova altre', (t) => {
    // Per {B} serve la palude o la doppia U/B; per {U}{U} due fra Isola, U/B e U/W.
    t.field('Island');
    t.field(land('Blu-nera', 'U', 'B'));
    t.field(land('Blu-bianca', 'U', 'W'));
    keep(t);
    t.cast(creature('Topo', 1, 1, '', { manaCost: '{B}', cmc: 1 }));
    expect(canPayUU(t)).toBe(true);
    expect(t.g.battlefield.find((x) => x.obj.card.name === 'Blu-nera')!.tapped).toBe(true);
  });
  cardTest('Impossibile', 'se il mana non basta per tutte e due si paga come sempre', (t) => {
    t.fieldN('Island', 2);
    t.field('Forest');
    keep(t);
    const plain = { ...t.g, keepMana: undefined };
    const o = t.hand(bear);
    expect(castableCards(t.g, 0)).toContain(o);
    expect(planPayment(t.g, 0, { generic: 2, pips: [] })!.tap.map((x) => x.obj.id)).toEqual(planPayment(plain, 0, { generic: 2, pips: [] })!.tap.map((x) => x.obj.id));
    expect(keepManaLost(t.g, 0, { type: 'cast', card: o.id }).map((x) => x.card.name)).toEqual(['Contromagia']);
    t.cast(o);
    expect(t.onField(o)).toBe(true);
  });
  cardTest('La carta segnata', 'non tiene il mana contro sé stessa', (t) => {
    t.fieldN('Island', 2);
    const o = keep(t, creature('Tritone', 2, 2, '', { manaCost: '{U}{U}', cmc: 2 }));
    expect(keepManaLost(t.g, 0, { type: 'cast', card: o.id })).toEqual([]);
    t.cast(o);
    expect(t.onField(o)).toBe(true);
  });
  cardTest('Due carte segnate', 'se non bastano per tutte vale la prima', (t) => {
    t.fieldN('Island', 2);
    t.fieldN('Mountain', 1);
    t.field('Forest');
    const a = keep(t);
    keep(t, spell('Destroy target artifact.', 'Rottura', true, { manaCost: '{R}', cmc: 1, colors: ['R'] }));
    t.cast(bear);
    expect(freshIslands(t)).toBe(2);
    expect(t.g.keepMana![0]![0]).toBe(a.id);
  });
  cardTest('Avviso', 'tace se la carta segnata si può ancora lanciare o non si poteva già prima', (t) => {
    t.fieldN('Island', 2);
    t.fieldN('Forest', 2);
    keep(t);
    const caro = keep(t, creature('Colosso', 9, 9, '', { manaCost: '{9}', cmc: 9 }));
    const o = t.hand(bear);
    expect(keepManaLost(t.g, 0, { type: 'cast', card: o.id })).toEqual([]);
    expect(t.g.battlefield.some((x) => x.tapped)).toBe(false);
    toggleKeepMana(t.g, 0, caro.id);
    expect(t.g.keepMana![0]).not.toContain(caro.id);
  });
  cardTest('Copie per le prove', 'la copia della partita non porta con sé le carte segnate', (t) => {
    keep(t);
    expect(cloneState(t.g).keepMana).toBeUndefined();
  });
});
