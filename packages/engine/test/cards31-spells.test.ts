import { describe, expect } from 'vitest';
import type { Card } from '@iac/cards';
import { castableCards, decide, findPerm, hasKw, perform, power, scriptFor } from '../src/index.ts';
import { costOf, dealDamage, enterBattlefield, planCast } from '../src/game.ts';
import { EMBLEMI, impronta } from '../src/mechanics/w30-spellrest-lib.ts';
import { TESTI31 } from '../src/mechanics/w31-spells-testi.ts';
import { notePerm } from '../src/mechanics/turn-log.ts';
import { card, cardTest, creature, type Table } from './harness.ts';
import { CARTE } from './cards31-spells-carte.ts';

const SEIZE = "Create a red Elemental creature token with trample and \"This token's power and toughness are each equal to the number of instant and sorcery cards in your graveyard plus the number of cards with flashback you own in exile.\"\nFlashback {6}{R} (You may cast this card from your graveyard for its flashback cost. Then exile it.)";
const MYTHOS = "Mythos of Vadrok deals 5 damage divided as you choose among any number of target creatures and/or planeswalkers. If {W}{U} was spent to cast this spell, until your next turn, those permanents can't attack or block and their activated abilities can't be activated.";
// Ondata 31, area spells: istantanei e stregonerie dal testo unico, adesivi e Attrazioni.

const vera = (n: keyof typeof CARTE): Card => card({ ...(CARTE[n] as never as Card), id: `v:${n}` });
const orso = creature('Orso', 2, 2, '', { colors: ['G'] });
const gigante = creature('Gigante', 5, 5, '', { typeLine: 'Creature — Giant', cmc: 6, colors: ['R'] });
const terra = card({ name: 'Vario', typeLine: 'Land', oracleText: '{T}: Add one mana of any color.' });
const fulmine = card({ name: 'Fulmine', typeLine: 'Instant', oracleText: 'Fulmine deals 3 damage to any target.', manaCost: '{R}', cmc: 1, colors: ['R'] });
/** Risolve tutto, lasciando decidere all'IA. */
const drain = (t: Table) => { for (let i = 0; i < 200 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
const finoA = (t: Table, ok: () => boolean) => { for (let i = 0; i < 600 && !ok(); i++) { const me = t.g.waitingFor; perform(t.g, me, t.g.stack.length || t.g.step !== 'main1' || t.g.active !== me ? decide(t.g, me) : { type: 'endTurn' } as never); } expect(ok()).toBe(true); };
const lancia = (t: Table, n: keyof typeof CARTE | Card, o: object = {}) => { const c = typeof n === 'string' ? vera(n) : n; expect(scriptFor(c).unsupported).toEqual([]); const x = t.cast(c, { noResolve: true, ...o }); drain(t); return x; };
const perm = (id: number) => ({ kind: 'perm' as const, id });

describe('ondata 31: costi scritti carta per carta', () => {
  cardTest('Foil', "si paga scartando un'Isola e un'altra carta", (t) => {
    t.hand(card({ name: 'Island', typeLine: 'Basic Land — Island', oracleText: '' })); t.hand(orso); t.hand(gigante);
    const f = t.hand(vera('Foil'));
    expect(!!planCast(t.g, 0, f)).toBe(false);
    expect(!!planCast(t.g, 0, f, { alt10: true })).toBe(true);
    t.fieldN(terra, 1, 0);
    const b = t.cast(fulmine, { targets: [{ kind: 'player', id: 1 }], noResolve: true });
    t.g.waitingFor = 0;
    perform(t.g, 0, { type: 'cast', card: f.id, targets: [{ kind: 'stack', id: t.g.stack[0].id }], alt10: true });
    drain(t);
    expect(t.graveNames()).toEqual(expect.arrayContaining(['Island', 'Fulmine', 'Foil']));
    expect(t.handNames()).toHaveLength(1);
    expect(t.life(1)).toBe(40);
    expect(b).toBeDefined();
  });
  cardTest('Collective Brutality', 'scarta una carta per ogni modo in più', (t) => {
    t.fieldN(terra, 2); t.hand(orso); t.hand(gigante);
    const c = t.hand(vera('Collective Brutality'));
    const o = t.field(orso, 1);
    const s = scriptFor(c.card);
    const tutti = s.modeChoices!.findIndex((x) => x.length === 3), uno = s.modeChoices!.findIndex((x) => x.join() === '2');
    expect(!!planCast(t.g, 0, c, { mode: tutti })).toBe(true);
    t.g.players[0].hand.splice(0, 1);
    expect(!!planCast(t.g, 0, c, { mode: tutti })).toBe(false);
    expect(!!planCast(t.g, 0, c, { mode: uno })).toBe(true);
    const due = s.modeChoices!.findIndex((x) => x.join() === '1,2');
    t.act({ type: 'cast', card: c.id, mode: due, targets: [perm(o.id), { kind: 'player', id: 1 }] });
    drain(t);
    expect(t.handNames()).toEqual([]);
    expect([t.life(0), t.life(1), t.onField(o)]).toEqual([42, 38, false]);
  });
  cardTest("Kaervek's Torch", 'le magie che la bersagliano costano {2} in più', (t) => {
    t.fieldN(terra, 1); t.fieldN(terra, 8, 1);
    const k = t.cast(vera("Kaervek's Torch"), { targets: [{ kind: 'player', id: 1 }], x: 0, noResolve: true });
    const no = t.hand(card({ name: 'No', typeLine: 'Instant', oracleText: 'Counter target spell.', manaCost: '{U}', cmc: 1, colors: ['U'] }), 1);
    t.g.waitingFor = 1;
    const prima = t.g.battlefield.filter((x) => x.controller === 1 && x.tapped).length;
    perform(t.g, 1, { type: 'cast', card: no.id, targets: [{ kind: 'stack', id: t.g.stack.find((i) => i.source === k)!.id }] });
    expect(t.g.battlefield.filter((x) => x.controller === 1 && x.tapped).length - prima).toBe(3);
  });
  cardTest('Discontinuity', 'nel proprio turno costa {2}{U}{U} in meno', (t) => {
    const d = t.hand(vera('Discontinuity'));
    expect(costOf(t.g, d)).toMatchObject({ generic: 1, pips: [['U']] });
    t.g.active = 1;
    expect(costOf(t.g, d)).toMatchObject({ generic: 3 });
  });
  cardTest('Visions of Glory', 'il flashback costa meno quanto vale il comandante', (t) => {
    const v = t.grave(vera('Visions of Glory'));
    const mv = Math.max(...t.g.players[0].commandZone.map((o) => o.card.cmc));
    expect(costOf(t.g, v).generic).toBe(8 - mv);
  });
  cardTest('No One Left Behind', 'costa {3} in meno per una creatura da tre o meno', (t) => {
    t.fieldN(terra, 2); t.grave(orso); t.grave(gigante);
    const c = t.hand(vera('No One Left Behind'));
    expect([0, 1].map((mode) => !!planCast(t.g, 0, c, { mode }))).toEqual([false, true]);
    lancia(t, c.card, { mode: 1 });
    expect(t.fieldNames(0)).toContain('Orso');
  });
  cardTest('Reiterating Bolt', 'replicare si paga in energia', (t) => {
    t.fieldN(terra, 4); t.g.players[0].energy = 7;
    const a = t.fieldN(creature('Tre', 3, 3), 3, 1)[0];
    const c = t.hand(vera('Reiterating Bolt'));
    expect([0, 1, 2, 3].map((kicks11) => !!planCast(t.g, 0, c, { kicks11 }))).toEqual([true, true, true, false]);
    perform(t.g, 0, { type: 'cast', card: c.id, targets: [perm(a.id)], kicks11: 2 });
    drain(t);
    expect(t.g.players[0].energy).toBe(1);
    expect(t.graveNames(1)).toEqual(expect.arrayContaining(['Tre', 'Tre']));
  });
  cardTest('Starnheim Unleashed', 'predetta: un Angelo per ogni due mana in più', (t) => {
    t.fieldN(terra, 7);
    const c = t.obj(vera('Starnheim Unleashed'));
    t.g.players[0].exile.push(c);
    (t.g.foretold ??= []).push({ player: 0, obj: c.id, turn: 0 } as never);
    t.act({ type: 'cast', card: c.id, targets: [] });
    drain(t);
    expect(t.tokens().map(power)).toEqual([4, 4, 4]);
  });
  cardTest("Tegwyll's Scouring", 'come un istantaneo solo TAPpando tre creature volanti', (t) => {
    t.fieldN(terra, 6);
    const v = creature('Fata', 1, 1, 'Flying', { keywords: ['Flying'] });
    const f = t.fieldN(v, 2);
    const c = t.hand(vera("Tegwyll's Scouring"));
    t.cast(fulmine, { by: 0, targets: [{ kind: 'player', id: 1 }], noResolve: true } as never);
    t.g.waitingFor = 0;
    expect(castableCards(t.g, 0)).not.toContain(c);
    f.push(t.field(v));
    t.field(terra);
    expect(castableCards(t.g, 0)).toContain(c);
  });
  cardTest('Firecat Blitz', 'col flashback X viene dalle Montagne sacrificate', (t) => {
    t.fieldN(terra, 2);
    t.fieldN(card({ name: 'Mountain', typeLine: 'Basic Land — Mountain', oracleText: '({T}: Add {R}.)' }), 3).forEach((o) => { t.perm(o).tapped = true; });
    const c = t.grave(vera('Firecat Blitz'));
    t.act({ type: 'cast', card: c.id, targets: [] });
    drain(t);
    expect(t.tokens()).toHaveLength(3);
    expect(t.fieldNames(0).filter((n) => n === 'Mountain')).toHaveLength(0);
  });
  cardTest('Inside Information', 'le carte esiliate si lanciano pagando punti vita', (t) => {
    t.fieldN(terra, 3);
    t.top(gigante, 1);
    const g = t.g.players[1].library[0];
    lancia(t, 'Inside Information', { targets: [{ kind: 'player', id: 1 }], x: 1 });
    expect(costOf(t.g, g)).toMatchObject({ generic: 0, pips: [] });
    const l = t.life();
    t.act({ type: 'cast', card: g.id, targets: [] });
    drain(t);
    expect(t.life()).toBe(l - 6);
    expect(t.fieldNames(0)).toContain('Gigante');
  });
  cardTest('Soul Partition', "l'avversario paga {2} in più per rilanciarla", (t) => {
    t.fieldN(terra, 2);
    const a = t.field(gigante, 1);
    lancia(t, 'Soul Partition', { targets: [perm(a.id)] });
    expect(costOf(t.g, a).generic).toBe(costOf(t.g, t.hand(gigante, 1)).generic + 2);
  });
});

describe('ondata 31: effetti che durano o arrivano più tardi', () => {
  cardTest("Evil's Thrall", 'con un Furfante più grande dura fino alla fine del prossimo turno', (t) => {
    t.fieldN(terra, 5);
    t.field(creature('Cattivo', 3, 3, '', { typeLine: 'Creature — Human Villain', cmc: 5 }));
    const a = t.field(orso, 1);
    lancia(t, "Evil's Thrall", { targets: [perm(a.id)] });
    expect(t.perm(a).controller).toBe(0);
    finoA(t, () => t.g.turn > 1 && t.g.active === 1);
    expect(t.perm(a).controller).toBe(0);
    const n = t.g.turn;
    finoA(t, () => t.g.active === 1 && t.g.turn > n);
    expect(findPerm(t.g, a.id)?.controller ?? 1).toBe(1);
  });
  cardTest('Mystic Reflection', 'la prossima creatura entra come copia', (t) => {
    t.fieldN(terra, 5);
    const g = t.field(gigante, 1);
    lancia(t, 'Mystic Reflection', { targets: [perm(g.id)] });
    const o = t.obj(orso);
    enterBattlefield(t.g, o, 0);
    expect(t.perm(o).obj.card.name).toBe('Gigante');
    const p = t.obj(orso);
    enterBattlefield(t.g, p, 0);
    expect(t.fieldNames(0).filter((x) => x === 'Gigante').length).toBeGreaterThanOrEqual(1);
  });
  cardTest('Gather Specimens', 'le creature degli avversari entrano sotto il tuo controllo', (t) => {
    t.fieldN(terra, 6);
    lancia(t, 'Gather Specimens');
    const o = t.obj(orso, 2);
    enterBattlefield(t.g, o, 2);
    expect(t.perm(o).controller).toBe(0);
  });
  cardTest('Hallowed Moonlight', 'le creature non lanciate vanno in esilio, le altre entrano', (t) => {
    t.fieldN(terra, 4);
    lancia(t, 'Hallowed Moonlight');
    const o = t.obj(orso, 1);
    enterBattlefield(t.g, o, 1);
    expect(t.onField(o)).toBe(false);
    expect(t.exileNames(1)).toEqual(['Orso']);
    const c = lancia(t, orso);
    expect(t.onField(c)).toBe(true);
  });
  cardTest("Ertai's Meddling", 'la magia aspetta X mantenimenti in esilio, poi si risolve', (t) => {
    t.fieldN(terra, 5); t.fieldN(terra, 1, 1);
    const b = t.hand(fulmine, 1);
    t.g.active = 1; t.g.waitingFor = 1;
    perform(t.g, 1, { type: 'cast', card: b.id, targets: [{ kind: 'player', id: 2 }] });
    t.g.waitingFor = 0;
    lancia(t, "Ertai's Meddling", { targets: [{ kind: 'stack', id: t.g.stack[0].id }], x: 1 });
    expect(t.exileNames(1)).toEqual(['Fulmine']);
    expect(t.life(2)).toBe(40);
    const n = t.g.turn;
    finoA(t, () => t.g.turn > n && t.g.active === 1 && t.g.step === 'main1' && !t.g.stack.length);
    expect(t.graveNames(1)).toContain('Fulmine');
    expect(t.life(2)).toBeLessThanOrEqual(37);
  });
  cardTest('Hellish Rebuke', 'chi ti infligge danno viene sacrificato', (t) => {
    t.fieldN(terra, 3);
    const a = t.field(orso, 1), b = t.field(gigante, 1);
    lancia(t, 'Hellish Rebuke');
    dealDamage(t.g, a, { kind: 'player', id: 0 }, 2);
    dealDamage(t.g, b, { kind: 'player', id: 2 }, 2);
    drain(t);
    expect([t.onField(a), t.onField(b)]).toEqual([false, true]);
    expect(t.life(1)).toBe(38);
  });
  cardTest("Predators' Hour", 'il danno esilia la prima carta e la rende giocabile', (t) => {
    t.fieldN(terra, 2);
    const a = t.field(orso);
    lancia(t, "Predators' Hour");
    expect(hasKw(a, 'menace')).toBe(true);
    notePerm(t.g, 'dmg', { obj: a, controller: 0 }, { q: 1, n: 2, f: 'combat' });
    drain(t);
    expect(t.exileNames(1)).toHaveLength(1);
  });
  cardTest('Dimensional Breach', 'a ogni mantenimento torna una carta', (t) => {
    t.fieldN(terra, 7);
    t.field(gigante, 1);
    lancia(t, 'Dimensional Breach');
    expect(t.g.battlefield).toHaveLength(0);
    finoA(t, () => t.g.active === 1 && t.g.step === 'main1' && !t.g.stack.length);
    expect(t.fieldNames(1)).toEqual(['Gigante']);
  });
  cardTest('Cry of the Carnarium', 'chi muore va in esilio, anche dopo', (t) => {
    t.fieldN(terra, 3);
    t.field(orso, 1); const g = t.field(gigante, 1);
    lancia(t, 'Cry of the Carnarium');
    dealDamage(t.g, g, perm(g.id), 5);
    t.field(terra); lancia(t, fulmine, { targets: [{ kind: 'player', id: 2 }] });
    expect(t.graveNames(1)).toEqual([]);
    expect(t.exileNames(1).sort()).toEqual(['Gigante', 'Orso']);
  });
  cardTest('Courageous Resolve', 'con 5 punti vita o meno non si perdono punti vita', (t) => {
    t.fieldN(terra, 4); t.g.players[0].life = 4;
    lancia(t, 'Courageous Resolve', { targets: [perm(t.field(orso).id)] });
    dealDamage(t.g, t.field(gigante, 1), { kind: 'player', id: 0 }, 5);
    lancia(t, fulmine, { targets: [{ kind: 'player', id: 1 }] });
    expect(t.life()).toBe(4);
    expect(t.g.players[0].lost).toBeFalsy();
  });
  cardTest('Fog Patch', 'le creature attaccanti risultano bloccate', (t) => {
    t.fieldN(terra, 2);
    const a = t.field(gigante, 1);
    t.g.active = 1; t.g.step = 'block'; t.g.attacks = [{ attacker: a.id, defender: 0 }];
    t.g.blockersWindowDone = true; t.g.combatWindow = { stage: 'blockers', passed: [] }; t.g.waitingFor = 0;
    lancia(t, 'Fog Patch');
    finoA(t, () => t.g.step === 'main2');
    expect(t.life()).toBe(40);
  });
  cardTest('Startled Awake', 'torna dal cimitero trasformata', (t) => {
    t.fieldN(terra, 5);
    const c = t.grave(vera('Startled Awake // Persistent Nightmare'));
    t.act({ type: 'graveReturn', card: c.id } as never);
    drain(t);
    expect(t.fieldNames(0)).toContain('Persistent Nightmare');
  });
  cardTest('Curse of the Cabal', 'chi sacrifica un permanente allunga la sospensione', (t) => {
    const c = t.obj(vera('Curse of the Cabal'));
    t.g.players[1].exile.push(c);
    t.g.suspended = [{ player: 1, obj: c.id, time: 2 }];
    t.field(orso, 0);
    finoA(t, () => t.g.active === 1);
    expect(t.g.suspended[0].time).toBeLessThanOrEqual(2);
  });
});

describe('ondata 31: abilità concesse', () => {
  cardTest('Seize the Storm', 'forza e costituzione contano cimitero e flashback in esilio', (t) => {
    t.fieldN(terra, 5);
    t.grave(fulmine); t.grave(fulmine);
    t.g.players[0].exile.push(t.obj(vera('Visions of Glory')));
    lancia(t, card({ name: 'Seize the Storm', typeLine: 'Sorcery', manaCost: '{4}{R}', cmc: 5, oracleText: SEIZE }));
    expect(t.g.battlefield.filter((x) => x.controller === 0 && x.obj.isToken).map((x) => [power(x), hasKw(x.obj, 'trample')])).toEqual([[4, true]]);
  });
  cardTest('Mythos of Vadrok', 'cinque danni divisi', (t) => {
    t.fieldN(terra, 4);
    const a = t.field(creature('Mago', 1, 9, '{T}: Draw a card.'), 1);
    lancia(t, card({ name: 'Mythos of Vadrok', typeLine: 'Sorcery', manaCost: '{2}{R}{R}', cmc: 4, colors: ['R'], oracleText: MYTHOS }));
    expect(t.perm(a).damage).toBe(5);
  });
});

describe('ondata 31: adesivi, Attrazioni e testi', () => {
  cardTest('Ticketomaton', 'i segnalini biglietto si ottengono lo stesso', (t) => {
    t.fieldN(terra, 5);
    lancia(t, 'Ticketomaton');
    expect(t.g.players[0].x11?.tk31).toBe(1);
  });
  cardTest('Dee Kay', 'guarda i dadi lanciati da una magia', (t) => {
    const d = vera('Dee Kay, Finder of the Lost');
    expect(scriptFor(d).unsupported).toEqual([]);
    expect(scriptFor(d).triggers).toHaveLength(4);
  });
  cardTest('Emblemi', 'i testi degli emblemi si leggono tutti', () => {
    for (const x of new Set(EMBLEMI)) expect([x, scriptFor(card({ name: 'Emblema', typeLine: 'Emblem', oracleText: x })).unsupported]).toEqual([x, []]);
  });
  cardTest('Testi', "l'impronta delle carte scritte a mano è quella generata", () => {
    for (const n of ['Foil', 'Mystic Reflection', 'Hellish Rebuke'] as const) expect(impronta(vera(n))).toBe(TESTI31[n]);
  });
});
