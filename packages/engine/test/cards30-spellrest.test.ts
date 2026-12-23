import { describe, expect } from 'vitest';
import { castableCards, decide, findPerm, hasKw, perform, power, scriptFor } from '../src/index.ts';
import { EMBLEMI } from '../src/mechanics/w30-spellrest-lib.ts';
import { card, cardTest, creature, type Table } from './harness.ts';

// Ondata 30: istantanei e stregonerie senza bersagli, scritti carta per carta (programmi `@P`).

const orso = creature('Orso', 2, 2, '', { colors: ['G'] });
const gigante = creature('Gigante', 5, 5, '', { typeLine: 'Creature — Giant', cmc: 6, colors: ['R'] });
const sasso = card({ name: 'Sasso', typeLine: 'Artifact', oracleText: '', cmc: 3 });
const terra = (n: string) => card({ name: n, typeLine: `Basic Land — ${n}`, oracleText: `({T}: Add {${{ Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' }[n]}}.)` });
const mag = (name: string, oracleText: string, manaCost = '', extra = {}) => card({ name, typeLine: 'Sorcery', oracleText, manaCost, ...extra });
/** Lascia decidere all'IA tutto quello che resta in pila. */
const drain = (t: Table) => { for (let i = 0; i < 80 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
const lancia = (t: Table, c: ReturnType<typeof card>, o: object = {}) => { expect(scriptFor(c).unsupported).toEqual([]); const x = t.cast(c, o); drain(t); return x; };
/** Finisce i turni finché non comincia quello di `p`. */
const finoA = (t: Table, p: number) => { const da = t.g.turn; for (let i = 0; i < 400 && !(t.g.active === p && t.g.turn > da && t.g.step === 'main1' && !t.g.stack.length); i++) { const me = t.g.waitingFor; perform(t.g, me, t.g.stack.length ? decide(t.g, me) : t.g.step === 'main1' && t.g.active === me ? { type: 'endTurn' } : decide(t.g, me)); } };

describe('ondata 30: programmi di una carta', () => {
  cardTest('Scapeshift', 'cerca tante terre quante ne sacrifica', (t) => {
    t.fieldN(terra('Island'), 3);
    lancia(t, mag('Scapeshift', 'Sacrifice any number of lands. Search your library for up to that many land cards, put them onto the battlefield tapped, then shuffle.'));
    expect(t.g.battlefield).toHaveLength(3);
  });
  cardTest('Dark Deal', 'ognuno pesca una carta in meno di quelle scartate', (t) => {
    for (let i = 0; i < 3; i++) t.hand(orso, 1);
    t.hand(orso, 2);
    lancia(t, mag('Dark Deal', 'Each player discards all the cards in their hand, then draws that many cards minus one.'));
    expect([0, 1, 2, 3].map((p) => t.handNames(p).length)).toEqual([0, 2, 0, 0]);
  });
  cardTest("Kaya's Wrath", 'vita solo per le proprie creature distrutte', (t) => {
    t.fieldN(orso, 2, 0); t.fieldN(orso, 3, 1);
    const l = t.life();
    lancia(t, mag("Kaya's Wrath", 'Destroy all creatures. You gain life equal to the number of creatures you controlled that were destroyed this way.'));
    expect(t.life()).toBe(l + 2);
    expect(t.g.battlefield).toHaveLength(0);
  });
  cardTest('Oversimplify', 'ognuno riceve un Frattale con la forza totale delle proprie creature', (t) => {
    t.field(gigante, 1); t.field(orso, 1); t.field(orso, 2);
    lancia(t, mag('Oversimplify', 'Exile all creatures. Each player creates a 0/0 green and blue Fractal creature token and puts a number of +1/+1 counters on it equal to the total power of creatures they controlled that were exiled this way.'));
    expect([1, 2].map((p) => t.g.battlefield.filter((x) => x.controller === p).map(power))).toEqual([[7], [2]]);
  });
  cardTest('Expropriate', 'chi vota denaro cede un proprio permanente', (t) => {
    for (const p of [1, 2, 3]) t.field(gigante, p);
    lancia(t, mag('Expropriate', "Council's dilemma — Starting with you, each player votes for time or money. For each time vote, take an extra turn after this one. For each money vote, choose a permanent owned by the voter and gain control of it. Exile Expropriate."));
    expect(t.fieldNames(0)).toHaveLength(3);
    expect(t.g.extraTurns).toEqual([0]);
    expect(t.exileNames()).toContain('Expropriate');
  });
  cardTest('Wheel of Misfortune', "chi ha detto il numero più basso non cambia la mano", (t) => {
    t.hand(orso, 0);
    const c = mag('Wheel of Misfortune', "Each player secretly chooses a number 0 or greater, then all players reveal those numbers simultaneously and determine the highest and lowest numbers revealed this way. Wheel of Misfortune deals damage equal to the highest number to each player who chose that number. Each player who didn't choose the lowest number discards their hand, then draws seven cards.");
    expect(scriptFor(c).unsupported).toEqual([]);
    t.cast(c);
    t.pick([0]);
    drain(t);
    expect(t.handNames(0)).toEqual(['Orso']);
  }, { human: true });
});

describe('ondata 30: effetti che durano', () => {
  cardTest('Anzrag\'s Rampage', 'la creatura torna in mano a fine turno', (t) => {
    t.top(gigante); t.field(sasso, 1);
    lancia(t, mag("Anzrag's Rampage", "Destroy all artifacts you don't control, then exile the top X cards of your library, where X is the number of artifacts that were put into graveyards from the battlefield this turn. You may put a creature card exiled this way onto the battlefield. It gains haste. Return it to your hand at the beginning of the next end step."));
    expect(t.fieldNames(0)).toEqual(['Gigante']);
    t.g.attacks = [];
    finoA(t, 1);
    expect(t.fieldNames(0)).not.toContain('Gigante');
  });
  cardTest("Don't Move", 'fino al tuo prossimo turno, non oltre', (t) => {
    lancia(t, mag("Don't Move", 'Destroy all tapped creatures. Until your next turn, whenever a creature becomes tapped, destroy it.'));
    expect(t.g.emblems).toHaveLength(1);
    finoA(t, 1);
    expect(t.g.emblems).toHaveLength(1);
    finoA(t, 0);
    expect(t.g.emblems).toHaveLength(0);
  });
  cardTest("Angel's Grace", 'non si perde in questo turno', (t) => {
    lancia(t, mag("Angel's Grace", "Split second\nYou can't lose the game this turn and your opponents can't win the game this turn. Until end of turn, damage that would reduce your life total to less than 1 reduces it to 1 instead."));
    t.g.players[0].life = 3;
    lancia(t, mag('Fuoco', 'Fuoco deals 10 damage to each player.'));
    expect(t.life(0)).toBe(1);
    expect(t.g.players[0].lost).toBe(false);
  });
  cardTest('Paradigma', 'una copia a ogni propria prima fase principale', (t) => {
    t.field(orso);
    lancia(t, mag('Germination Practicum', 'Put two +1/+1 counters on each creature you control.\nParadigm (Then exile this spell. After you first resolve a spell with this name, you may cast a copy of it from exile without paying its mana cost at the beginning of each of your first main phases.)'));
    expect(t.g.battlefield[0].counters).toBe(2);
    expect(t.exileNames()).toContain('Germination Practicum');
    finoA(t, 0);
    drain(t);
    expect(t.g.battlefield.find((x) => x.obj.card.name === 'Orso')?.counters).toBe(4);
  });
  cardTest('Gli emblemi a tempo', 'si leggono tutti', () => {
    for (const text of EMBLEMI) expect([text, scriptFor(card({ name: 'Emblema', typeLine: 'Emblem', oracleText: text, layout: 'emblem' })).unsupported]).toEqual([text, []]);
  });
});

describe('ondata 30: costi', () => {
  const marcia = mag('March of Wretched Sorrow', 'As an additional cost to cast this spell, you may exile any number of black cards from your hand. This spell costs {2} less to cast for each card exiled this way.\nMarch of Wretched Sorrow deals X damage to target creature or planeswalker and you gain X life.', '{X}{B}', { typeLine: 'Instant', colors: ['B'] });
  cardTest('March of Wretched Sorrow', 'ogni carta nera esiliata vale due mana', (t) => {
    const g = t.field(gigante, 1);
    t.field(terra('Swamp'));
    t.hand(mag('Nera', 'Draw a card.', '{B}', { colors: ['B'] })); t.hand(mag('Nera', 'Draw a card.', '{B}', { colors: ['B'] }));
    const c = t.hand(marcia), l = t.life();
    t.cast(c, { x: 4, kicks11: 2, targets: [{ kind: 'perm', id: g.id }] });
    drain(t);
    expect(t.life()).toBe(l + 4);
    expect(t.exileNames()).toEqual(['Nera', 'Nera']);
  });
  cardTest("Nature's Rhythm", 'Armonizzare con la X', (t) => {
    t.fieldN(terra('Forest'), 6); t.top(orso);
    const c = t.grave(mag("Nature's Rhythm", 'Search your library for a creature card with mana value X or less, put it onto the battlefield, then shuffle.\nHarmonize {X}{G}{G}{G}{G}', '{X}{G}{G}'));
    t.cast(c, { x: 2 });
    drain(t);
    expect(t.fieldNames()).toContain('Orso');
    expect(t.g.battlefield.filter((x) => x.tapped)).toHaveLength(6);
  });
  cardTest('Sickening Shoal', 'la X è il valore di mana della carta esiliata', (t) => {
    const g = t.field(gigante, 1);
    t.hand(mag('Nera', 'Draw a card.', '{4}{B}', { colors: ['B'], cmc: 5 }));
    t.cast(mag('Sickening Shoal', "You may exile a black card with mana value X from your hand rather than pay this spell's mana cost.\nTarget creature gets -X/-X until end of turn.", '{X}{B}{B}', { typeLine: 'Instant — Arcane', colors: ['B'] }), { alt10: true, targets: [{ kind: 'perm', id: g.id }] });
    drain(t);
    expect(findPerm(t.g, g.id)).toBeUndefined();
  });
  cardTest('Plumb the Forbidden', 'una copia per creatura sacrificata', (t) => {
    t.fieldN(orso, 2); t.fieldN(terra('Swamp'), 2);
    t.cast(mag('Plumb the Forbidden', 'As an additional cost to cast this spell, you may sacrifice one or more creatures. When you do, copy this spell for each creature sacrificed this way.\nYou draw a card and lose 1 life.', '{1}{B}', { typeLine: 'Instant' }), { kicks11: 2 });
    drain(t);
    expect(t.handNames()).toHaveLength(3);
    expect(t.fieldNames()).not.toContain('Orso');
  });
  cardTest('Path of Peril', 'col costo di fendere distrugge tutte le creature', (t) => {
    t.fieldN(terra('Swamp'), 5); t.field(terra('Plains')); t.field(gigante, 1);
    const testo = 'Cleave {4}{W}{B}\nDestroy all creatures [with mana value 2 or less].';
    t.cast(mag('Path of Peril', testo, '{1}{B}{B}'), { alt10: true });
    drain(t);
    expect(t.fieldNames(1)).toEqual([]);
  });
  cardTest('Mission Briefing', 'la carta scelta si può lanciare dal cimitero e poi va in esilio', (t) => {
    t.fieldN(terra('Swamp'), 3); const c = t.grave(mag('Nera', 'You gain 3 life.', '{B}'));
    lancia(t, mag('Mission Briefing', 'Surveil 2, then choose an instant or sorcery card in your graveyard. You may cast it this turn. If that spell would be put into your graveyard, exile it instead.'));
    expect(castableCards(t.g, 0)).toContain(c);
    t.cast(c); drain(t);
    expect(t.exileNames()).toContain('Nera');
  });
});

describe('ondata 30: scudi e combattimento', () => {
  cardTest('Comeuppance', 'il danno della creatura torna alla creatura', (t) => {
    const g = t.field(gigante, 1), l = t.life();
    lancia(t, mag('Comeuppance', "Prevent all damage that would be dealt to you and planeswalkers you control this turn by sources you don't control. If damage from a creature source is prevented this way, Comeuppance deals that much damage to that creature. If damage from a noncreature source is prevented this way, Comeuppance deals that much damage to the source's controller."));
    t.castText('Target creature deals damage equal to its power to you.', [{ kind: 'perm', id: g.id }]);
    drain(t);
    expect(t.life()).toBe(l);
    expect(t.onField(g)).toBe(false);
  });
  cardTest('Empty City Ruse', "l'avversario salta il combattimento del suo prossimo turno", (t) => {
    t.field(orso, 1, { enteredTurn: -5 });
    lancia(t, mag('Empty City Ruse', 'Target opponent skips all combat phases of their next turn.'), { targets: [{ kind: 'player', id: 1 }] });
    finoA(t, 1);
    perform(t.g, 1, { type: 'goToCombat' });
    expect(t.g.step).toBe('main2');
  });
  cardTest('Sylvan Awakening', 'le terre diventano creature 2/2 indistruttibili', (t) => {
    const f = t.field(terra('Forest'));
    lancia(t, mag('Sylvan Awakening', "Until your next turn, all lands you control become 2/2 Elemental creatures with reach, indestructible, and haste. They're still lands."));
    expect([power(t.perm(f)), hasKw(t.perm(f).obj, 'indestructible')]).toEqual([2, true]);
  });
});
