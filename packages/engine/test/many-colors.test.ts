/** Mazzi casuali a quattro e cinque colori: comandanti (anche in coppia) e terre che coprono tutti i colori. */
import { arePartners, buildCardDb, CardIndex, COLORS, isBasicLand, type Color } from '@iac/cards';
import { describe, expect, it } from 'vitest';
import { fixColors, perform, randomDeck, runAI, type PlayerSetup } from '../src/index.ts';
import { card, spell, table } from './harness.ts';
import { sc as base } from '../../cards/test/fixtures.ts';

/** I nomi qui differiscono anche solo per un numero: ognuno è una carta diversa. */
const sc = (p: Parameters<typeof base>[0]) => base({ ...p, oracle_id: p.name });

const PAIRS: Color[][] = COLORS.flatMap((a, i) => COLORS.slice(i + 1).map((b) => [a, b]));
const legend = (name: string, ids: Color[], text = '') => sc({
  name, mana_cost: ids.map((c) => `{${c}}`).join(''), cmc: ids.length, type_line: 'Legendary Creature — Human', oracle_text: text,
  colors: ids, color_identity: ids, power: '3', toughness: '3',
});
const BASICS: Record<Color, string> = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' };
const index = new CardIndex(buildCardDb([
  legend('Capo Cinque', [...COLORS]),
  legend('Capo Quattro', ['W', 'U', 'B', 'R']),
  legend('Socio Alba', ['W', 'U'], 'Partner (You can have two commanders if both have partner.)'),
  legend('Socio Brace', ['R', 'G'], 'Partner (You can have two commanders if both have partner.)'),
  legend('Socio Cenere', ['U', 'B'], 'Partner (You can have two commanders if both have partner.)'),
  ...COLORS.map((c) => sc({ name: BASICS[c], type_line: `Basic Land — ${BASICS[c]}`, oracle_text: `({T}: Add {${c}}.)`, color_identity: [c] })),
  // Le terre più giocate danno solo bianco e blu: scegliendo per popolarità gli altri colori restano scoperti.
  ...Array.from({ length: 30 }, (_, i) => sc({ name: `Terra Alba ${i}`, type_line: 'Land', oracle_text: '{T}: Add {W} or {U}.', color_identity: ['W', 'U'], edhrec_rank: 1 + i })),
  ...PAIRS.flatMap(([a, b]) => [0, 1, 2].map((i) => sc({ name: `Terra ${a}${b} ${i}`, type_line: 'Land', oracle_text: `{T}: Add {${a}} or {${b}}.`, color_identity: [a, b], edhrec_rank: 5000 + i }))),
  ...COLORS.flatMap((c) => Array.from({ length: 20 }, (_, i) => sc({ name: `Orso ${c}${i}`, mana_cost: `{1}{${c}}`, cmc: 2, type_line: 'Creature — Bear', oracle_text: '', colors: [c], color_identity: [c], power: '2', toughness: '2' }))),
], '2026-12-06'));

const identity = (d: PlayerSetup) => COLORS.filter((x) => d.commanders.some((c) => c.colorIdentity.includes(x)));
const sources = (d: PlayerSetup) => identity(d).map((x) => d.cards.filter((c) => /\bLand\b/.test(c.typeLine) && fixColors(c, identity(d)).includes(x)).length);

describe('mazzi casuali a quattro e cinque colori', () => {
  const five = Array.from({ length: 5 }, (_, i) => randomDeck(index, i * 31 + 1, 'IA', 5));
  const four = Array.from({ length: 16 }, (_, i) => randomDeck(index, i * 31 + 1, 'IA', 4));

  it('hanno 100 carte, 36 terre e almeno una terra base per colore', () => {
    for (const d of [...five, ...four]) {
      const id = identity(d);
      expect(d.cards.length + d.commanders.length).toBe(100);
      expect(d.cards.filter((c) => /\bLand\b/.test(c.typeLine)).length).toBe(36);
      expect(d.cards.every((c) => c.colorIdentity.every((x) => id.includes(x)))).toBe(true);
      for (const x of id) expect(d.cards.some((c) => isBasicLand(c) && c.name === BASICS[x])).toBe(true);
    }
    expect(five.every((d) => identity(d).length === 5)).toBe(true);
    expect(four.every((d) => identity(d).length === 4)).toBe(true);
  });
  it('nessun colore resta con poche terre, anche se le più giocate danno sempre gli stessi', () => {
    for (const d of [...five, ...four]) expect(Math.min(...sources(d))).toBeGreaterThanOrEqual(11);
  });
  it('a quattro colori gioca anche coppie di comandanti con Partner', () => {
    const pairs = four.filter((d) => d.commanders.length === 2);
    expect(pairs.length).toBeGreaterThan(0);
    expect(pairs.length).toBeLessThan(four.length);
    for (const d of pairs) expect(arePartners(d.commanders[0], d.commanders[1])).toBe(true);
  });
  it('senza un numero di colori chiesto, circa trenta mazzi su cento ne hanno quattro o cinque', () => {
    const n = Array.from({ length: 200 }, (_, i) => identity(randomDeck(index, i * 7919 + 3, 'IA')).length).filter((x) => x >= 4).length;
    expect(n).toBeGreaterThan(35);
  });
});

describe("l'IA sceglie il colore che le manca", () => {
  const forest = card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)', colorIdentity: ['G'] });
  const swamp = card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '({T}: Add {B}.)', colorIdentity: ['B'] });
  const island = card({ name: 'Island', typeLine: 'Basic Land — Island', oracleText: '({T}: Add {U}.)', colorIdentity: ['U'] });
  const setup = () => {
    const t = table();
    const p = t.g.players[0];
    p.colorIdentity = [...COLORS];
    p.hand = [];
    p.commandZone = [];
    t.g.step = 'main1';
    t.fieldN('Forest', 2);
    t.hand(spell('Destroy target creature.', 'Colpo', true, { manaCost: '{B}{B}', cmc: 2, colors: ['B'] }));
    let id = 900000;
    p.library.unshift(...[forest, island, swamp].map((c) => ({ id: id++, card: c, owner: 0, isCommander: false })) as never[]);
    return t;
  };
  it('quando cerca una terra base', () => {
    const t = setup();
    const o = t.hand(spell('Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.', 'Crescita', false, { manaCost: '{1}{G}', cmc: 2, colors: ['G'] }));
    perform(t.g, 0, { type: 'cast', card: o.id, targets: [] });
    for (let i = 0; i < 10 && t.g.stack.length; i++) runAI(t.g, 1);
    expect(t.g.battlefield.filter((x) => x.controller === 0).map((x) => x.obj.card.name).sort()).toEqual(['Forest', 'Forest', 'Swamp']);
  });
  it('quando una terra che entra le fa scegliere un colore', () => {
    const t = setup();
    const o = t.hand(card({ name: 'Bosco Rigoglioso', typeLine: 'Land', oracleText: 'This land enters tapped. As it enters, choose a color other than green.\n{T}: Add {G} or one mana of the chosen color.' }));
    perform(t.g, 0, { type: 'playLand', card: o.id });
    expect(t.g.battlefield.find((x) => x.obj.id === o.id)?.chosenColor).toBe('B');
  });
});
