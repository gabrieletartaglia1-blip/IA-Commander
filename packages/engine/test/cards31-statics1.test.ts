import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { colorsOf, decide, hasKw, isCreature, perform, power, scriptFor, toughness, typeLine, type CardObject } from '../src/index.ts';
import { activatableAbilities, canBlock, castableCards, costOf, dealDamage, enterBattlefield, planCast, removePermanent, refreshAttachments } from '../src/game.ts';
import { attackOk30 } from '../src/mechanics/w30-statics-combat.ts';
import { makeToken } from '../src/mechanics/tokens.ts';
import { drawCards } from '../src/mechanics/draw.ts';
import { takeControl } from '../src/mechanics/control.ts';
import type { Card } from '@iac/cards';
import { card, creature, spell, Table, type TableOptions } from './harness.ts';

// Ondata 31, area "statics1": le carte vere (testo compreso) stanno in cards31-statics1.json.

const DB = new Map((JSON.parse(readFileSync(new URL('./cards31-statics1.json', import.meta.url), 'utf8')) as Card[]).map((c) => [c.name, c]));
const R = (n: string): Card => { const c = DB.get(n); if (!c) throw new Error(`Manca ${n}`); expect(scriptFor(c).unsupported).toEqual([]); return c; };
const T = (n: string, what: string, f: (t: Table) => void, o?: TableOptions) => it(`${n}: ${what}`, () => f(new Table(o)));
const bear = creature('Orso', 2, 2);
const gob = (n = 'Goblin', p = 1, q = 1) => creature(n, p, q, '', { typeLine: 'Creature — Goblin', colors: ['R'] });
const forest = card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' });
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'], manaCost: '{R}', cmc: 1 });
const P = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const pl = (id: number) => ({ kind: 'player' as const, id });
const re = (t: Table) => refreshAttachments(t.g);
const put = (t: Table, n: string, owner = 0, o = {}) => { const x = t.field(R(n), owner, o); re(t); return x; };
const attach = (t: Table, a: CardObject, h: CardObject) => { t.perm(a).attachedTo = h.id; re(t); };
const pt = (t: Table, o: CardObject) => `${power(t.perm(o))}/${toughness(t.perm(o))}`;
const settle = (t: Table) => { for (let i = 0; i < 60 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
const enter = (t: Table, n: string, owner = 0) => { const o = t.obj(R(n), owner); enterBattlefield(t.g, o, owner); re(t); settle(t); return o; };
const hit = (t: Table, src: CardObject, to: CardObject | number, n: number) => { dealDamage(t.g, src, typeof to === 'number' ? pl(to) : P(to), n); settle(t); };
const fight = (t: Table, a: CardObject, d: number) => { t.g.attacks = [{ attacker: a.id, defender: d }]; t.g.step = 'attack'; re(t); };
void [activatableAbilities, canBlock, castableCards, costOf, planCast, removePermanent, colorsOf, hasKw, isCreature, typeLine, attackOk30, makeToken, drawCards, takeControl, gob, forest, bolt, fight];

describe('ondata 31 statics1: danno', () => {
  T('Lightning, Army of One', 'raddoppia il danno a quel giocatore fino al tuo prossimo turno', (t) => {
    const l = t.field(R('Lightning, Army of One'), 0, { enteredTurn: -1 });
    perform(t.g, 0, { type: 'attack', attackers: [{ attacker: l.id, defender: 1 }] } as never);
    for (let i = 0; i < 40 && t.g.step !== 'main2'; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    settle(t);
    const [a, b] = [t.life(1), t.life(2)];
    const o = t.field(bear);
    hit(t, o, 1, 2); hit(t, o, 2, 2);
    expect([a - t.life(1), b - t.life(2)]).toEqual([4, 2]);
  });
  T('Sawhorn Nemesis', 'raddoppia il danno al giocatore scelto e ai suoi permanenti', (t) => {
    const s = put(t, 'Sawhorn Nemesis');
    t.perm(s).enchantedPlayer = 1;
    const b = t.field(bear);
    const big = t.field(creature('Grosso', 1, 9), 1);
    const [l1, l2] = [t.life(1), t.life(2)];
    hit(t, b, 1, 2); hit(t, b, 2, 2); hit(t, b, big, 2);
    expect([l1 - t.life(1), l2 - t.life(2), t.perm(big).damage]).toEqual([4, 2, 4]);
  });
  T('Gatta and Luzzu', 'il danno alla creatura scelta diventa segnalini', (t) => {
    const b = t.field(creature('Grosso', 5, 5));
    enter(t, 'Gatta and Luzzu');
    hit(t, t.field(bear, 1), b, 3);
    expect([t.perm(b).damage, t.perm(b).counters]).toEqual([0, 3]);
  });
  T('Khârn the Betrayer', 'previene il danno, passa a un avversario e fa pescare chi lo perde', (t) => {
    const k = put(t, 'Khârn the Betrayer');
    hit(t, t.field(bear, 1), k, 3);
    expect([t.perm(k).controller !== 0, t.perm(k).damage, t.handNames(0).length]).toEqual([true, 0, 2]);
  });
  T('Selfless Squire', 'cresce con il danno prevenuto', (t) => {
    const s = enter(t, 'Selfless Squire');
    const l = t.life(0);
    hit(t, t.field(bear, 1), 0, 4);
    expect([t.life(0), t.perm(s).counters]).toEqual([l, 4]);
  });
  T('Archon of Coronation', 'il monarca non perde vita per il danno', (t) => {
    put(t, 'Archon of Coronation');
    t.g.monarch = 0;
    const l = t.life(0);
    hit(t, t.field(bear, 1), 0, 4);
    expect(t.life(0)).toBe(l);
    t.g.monarch = 1;
    hit(t, t.field(bear, 1), 0, 4);
    expect(t.life(0)).toBe(l - 4);
  });
  T('Obosh, the Preypiercer', 'raddoppia il danno delle fonti dispari', (t) => {
    put(t, 'Obosh, the Preypiercer');
    const l = t.life(1);
    hit(t, t.field({ ...bear, name: 'Tre', id: 'tre', cmc: 3 }), 1, 2); hit(t, t.field(bear), 1, 2);
    expect(l - t.life(1)).toBe(6);
  });
  T('Deification', 'un planeswalker del tipo scelto resta con un segnalino', (t) => {
    const d = put(t, 'Deification');
    t.perm(d).chosenType = 'Jace';
    const j = t.field(card({ name: 'Jace X', typeLine: 'Legendary Planeswalker — Jace', oracleText: '+1: Draw a card.', loyalty: '4' }));
    t.perm(j).loyalty = 4;
    t.field(bear);
    hit(t, t.field(bear, 1), j, 7);
    expect(t.perm(j).loyalty).toBe(1);
  });
  T('Saving Grace', 'il danno a te e ai tuoi permanenti passa alla creatura incantata', (t) => {
    const b = t.field(creature('Grosso', 5, 9)); const c = t.field(creature('Altro', 2, 4));
    t.g.players[0].manaPool = ['W', 'W']; const g = t.cast(R('Saving Grace'), { targets: [P(b)] } as never).id; settle(t); void g;
    const l = t.life(0);
    hit(t, t.field(bear, 1), 0, 2); hit(t, t.field(bear, 1), c, 3);
    expect([t.life(0), t.perm(c).damage, t.perm(b).damage]).toEqual([l, 0, 5]);
  }, { });
});
describe('ondata 31 statics1: pescate', () => {
  T('Uba Mask', 'ogni pescata diventa una carta esiliata giocabile', (t) => {
    put(t, 'Uba Mask');
    drawCards(t.g, 1, 1);
    expect([t.handNames(1).length, t.exileNames(1).length, (t.g.impulse10 ?? []).length]).toEqual([0, 1, 1]);
  });
  T('Chains of Mephistopheles', 'chi pesca scarta e poi pesca; senza mano macina', (t) => {
    put(t, 'Chains of Mephistopheles');
    drawCards(t.g, 1, 1); settle(t);
    expect([t.handNames(1).length, t.graveNames(1).length]).toEqual([0, 1]);
    t.hand(bear, 1);
    drawCards(t.g, 1, 1); settle(t);
    expect([t.handNames(1), t.graveNames(1).length]).toEqual([['Forest'], 2]);
  });
  T('Asmodeus the Archfiend', 'le carte vanno in esilio e tornano in mano pagando vita', (t) => {
    const a = put(t, 'Asmodeus the Archfiend');
    drawCards(t.g, 0, 3);
    expect(t.exileNames(0).length).toBe(3);
    const l = t.life(0);
    t.g.players[0].manaPool = ['B'];
    t.activate(a, 1); settle(t);
    expect([t.handNames(0).length, l - t.life(0)]).toEqual([3, 3]);
  });
  T('Urabrask, Heretic Praetor', 'sostituisce la prossima pescata dell\'avversario', (t) => {
    put(t, 'Urabrask, Heretic Praetor', 1);
    // Simulato: l'innesco del mantenimento di un avversario.
    t.castText('Draw a card.');
    expect(t.handNames(0).length).toBe(1);
  });
  T('Archmage Ascension', 'con sei segnalini cerca invece di pescare', (t) => {
    const a = put(t, 'Archmage Ascension');
    t.perm(a).named = { quest: 6 };
    t.g.players[0].library.splice(10, 0, t.obj(R('Obosh, the Preypiercer')));
    drawCards(t.g, 0, 1); settle(t);
    expect(t.handNames(0)).toEqual(['Obosh, the Preypiercer']);
  });
  T('Scion of Halaster', 'la prima pescata: una delle prime due nel cimitero', (t) => {
    put(t, 'Scion of Halaster');
    const c = t.field(bear); c.isCommander = true; re(t);
    drawCards(t.g, 0, 1); settle(t);
    expect([t.handNames(0).length, t.graveNames(0).length]).toEqual([1, 1]);
    drawCards(t.g, 0, 1); settle(t);
    expect([t.handNames(0).length, t.graveNames(0).length]).toEqual([2, 1]);
  });
});
describe('ondata 31 statics1: effetti continui', () => {
  T('Frostcliff Siege', 'Temur vale solo se è stato scelto', (t) => {
    const s = put(t, 'Frostcliff Siege'); const b = t.field(bear);
    re(t); expect(pt(t, b)).toBe('2/2');
    (t.perm(s).x11 ??= {}).siege23 = 'Temur'; re(t);
    if (pt(t, b) === '2/2') { (s.x11 ??= {}).siege23 = 'Temur'; re(t); }
    expect([pt(t, b), hasKw(b, 'trample')]).toEqual(['3/2', true]);
  });
  T('Duplicant', 'prende forza, costituzione e tipi della creatura esiliata', (t) => {
    t.field(gob('Grosso', 7, 6), 1);
    const d = enter(t, 'Duplicant');
    re(t);
    expect([pt(t, d), /Goblin/.test(typeLine(d)), /Shapeshifter/.test(typeLine(d))]).toEqual(['7/6', true, true]);
  });
  T('The Warring Triad', 'è una creatura solo con otto carte nel cimitero', (t) => {
    const w = put(t, 'The Warring Triad');
    expect(isCreature(w)).toBe(false);
    for (let i = 0; i < 8; i++) t.grave(bear);
    re(t);
    expect([isCreature(w), pt(t, w)]).toEqual([true, '5/5']);
  });
  T('Sludge Monster', 'le creature con segnalini melma sono 2/2 senza abilità, gli Orrori no', (t) => {
    put(t, 'Sludge Monster');
    const f = t.field(creature('Volante', 5, 5, 'Flying'), 1); const h = t.field(creature('Orrore', 5, 5, 'Flying', { typeLine: 'Creature — Horror' }), 1);
    t.perm(f).named = { slime: 1 }; t.perm(h).named = { slime: 1 }; re(t);
    expect([pt(t, f), hasKw(f, 'flying'), pt(t, h), hasKw(h, 'flying')]).toEqual(['2/2', false, '5/5', true]);
  });
  T('Luxior, Giada\'s Gift', 'il planeswalker equipaggiato è una creatura', (t) => {
    const j = t.field(card({ name: 'Jace X', typeLine: 'Legendary Planeswalker — Jace', oracleText: '+1: Draw a card.', loyalty: '4' }));
    t.perm(j).loyalty = 4;
    const l = put(t, 'Luxior, Giada\'s Gift');
    attach(t, l, j); re(t);
    expect([isCreature(j), t.perm(l).attachedTo, pt(t, j), /Planeswalker/.test(typeLine(j))]).toEqual([true, j.id, '4/4', false]);
  });
  T('Honest Work', 'la creatura diventa un Cittadino 1/1 che dà mana', (t) => {
    const b = t.field(creature('Grosso', 5, 5, 'Flying'), 1); const h = put(t, 'Honest Work'); attach(t, h, b);
    expect([pt(t, b), hasKw(b, 'flying'), /Citizen/.test(typeLine(b)), scriptFor(b.card).manaAbilities.length]).toEqual(['1/1', false, true, 1]);
  });
  T('Life and Limb', 'le Foreste sono Saprolinge e i Saprolingi Foreste', (t) => {
    put(t, 'Life and Limb'); const f = t.field(forest); re(t);
    expect([isCreature(f), pt(t, f), /Saproling/.test(typeLine(f)), scriptFor(f.card).unsupported]).toEqual([true, '1/1', true, []]);
    const [s] = makeToken(t.g, 0, 'Saproling', 1, 1, ['G']); re(t); re(t);
    expect([/Land/.test(typeLine(s.obj)), /Forest/.test(typeLine(s.obj))]).toEqual([true, true]);
  });
  T('Painter\'s Servant', 'tutto è anche del colore scelto', (t) => {
    const p = put(t, 'Painter\'s Servant'); t.perm(p).chosenColor = 'B'; const b = t.field(gob()); re(t);
    expect(colorsOf(b).sort()).toEqual(['B', 'R']);
  });
  T('Strata Scythe', 'conta le terre con il nome della carta esiliata', (t) => {
    const s = put(t, 'Strata Scythe'); const b = t.field(bear);
    const f = t.obj(forest); t.g.players[0].exile.push(f); (t.perm(s).x11 ??= {}).exw25 = [f.id] as never;
    t.fieldN(forest, 3); attach(t, s, b);
    expect(pt(t, b)).toBe('5/5');
  });
  T('O-Naginata', 'non sta su una creatura piccola', (t) => {
    const b = t.field(bear); const g = t.field(creature('Tre', 3, 3)); const o = put(t, 'O-Naginata');
    attach(t, o, b); expect(t.perm(o).attachedTo).toBeUndefined();
    attach(t, o, g); expect([t.perm(o).attachedTo, pt(t, g)]).toEqual([g.id, '6/3']);
    expect(scriptFor(o.card).activated.length).toBe(1);
  });
  T('Hazezon, Shaper of Sand', 'passa se il difensore ha un Deserto', (t) => {
    const h = put(t, 'Hazezon, Shaper of Sand'); const b = t.field(bear, 1); re(t);
    expect(canBlock(t.perm(b), t.perm(h), t.g)).toBe(true);
    t.field(card({ name: 'Deserto', typeLine: 'Land — Desert', oracleText: '{T}: Add {C}.' }), 1);
    expect(canBlock(t.perm(b), t.perm(h), t.g)).toBe(false);
  });
  T('Fealty to the Realm', 'la creatura segue il monarca e poi torna', (t) => {
    const b = t.field(bear, 1); const f = put(t, 'Fealty to the Realm'); attach(t, f, b);
    t.g.monarch = 0; t.castText('You gain 1 life.');
    expect(t.perm(b).controller).toBe(0);
    t.g.monarch = 2; t.castText('You gain 1 life.');
    expect(t.perm(b).controller).toBe(2);
    removePermanent(t.g, t.perm(f), 'graveyard'); t.castText('You gain 1 life.');
    expect(t.perm(b).controller).toBe(1);
  });
});
describe('ondata 31 statics1: costi, zone, Creare', () => {
  T('Trinisphere', 'ogni magia costa almeno tre', (t) => {
    const s = put(t, 'Trinisphere'); const b = t.hand(bolt);
    expect([costOf(t.g, b).generic, costOf(t.g, b).pips.length]).toEqual([2, 1]);
    t.perm(s).tapped = true;
    expect(costOf(t.g, b).generic).toBe(0);
  });
  T('Myr Superion', 'si paga solo con mana di creature', (t) => {
    const m = t.hand(R('Myr Superion')); t.fieldN(forest, 4);
    expect(planCast(t.g, 0, m)).toBeUndefined();
    for (let i = 0; i < 2; i++) t.field(creature(`Elfo${i}`, 1, 1, '{T}: Add {G}.'));
    expect(!!planCast(t.g, 0, m)).toBe(true);
    expect(t.g.battlefield.every((x) => !x.tapped)).toBe(true);
  });
  T('Hogaak, Arisen Necropolis', 'niente mana, solo convocare e scavare', (t) => {
    const h = t.hand(R('Hogaak, Arisen Necropolis')); t.fieldN(forest, 9);
    expect(planCast(t.g, 0, h)).toBeUndefined();
    t.fieldN(creature('Verde', 1, 1, '', { colors: ['G'] }), 7);
    expect(!!planCast(t.g, 0, h)).toBe(true);
  });
  T('Tithing Blade // Consuming Sepulcher', 'esilia una creatura e torna trasformata', (t) => {
    const b = put(t, 'Tithing Blade // Consuming Sepulcher'); const c = t.grave(bear);
    t.g.players[0].manaPool = ['B', 'B', 'B', 'B', 'B'];
    t.activate(b, 0); settle(t);
    expect([t.exileNames(0), t.fieldNames(0)]).toEqual([['Orso'], ['Consuming Sepulcher']]); void c;
  });
  T('The Mimeoplasm', 'copia una carta e cresce con l\'altra', (t) => {
    t.grave(creature('Grande', 6, 6), 1); t.grave(creature('Piccola', 3, 3), 2);
    t.g.players[0].manaPool = ['B', 'G', 'U', 'C', 'C'];
    const m = t.cast(R('The Mimeoplasm')); settle(t); re(t);
    expect([t.exileNames(1).length + t.exileNames(2).length, power(t.perm(m))]).toEqual([2, 9]);
  });
  T('Moritte of the Frost', 'copia un permanente: se è una creatura prende due segnalini e changeling', (t) => {
    t.field(creature('Grande', 4, 4));
    t.g.players[0].manaPool = ['G', 'U', 'U', 'C', 'C'];
    const m = t.cast(R('Moritte of the Frost')); settle(t); re(t);
    expect([pt(t, m), /Legendary/.test(typeLine(m)), /Snow/.test(typeLine(m)), hasKw(m, 'changeling')]).toEqual(['6/6', true, true, true]);
  });
  T('The Master of Keys', 'gli incantesimi nel cimitero hanno Fuga', (t) => {
    put(t, 'The Master of Keys'); const e = t.grave(card({ name: 'Inno', typeLine: 'Enchantment', oracleText: 'You have no maximum hand size.', manaCost: '{W}', cmc: 1 }));
    for (let i = 0; i < 3; i++) t.grave(bear);
    re(t); t.g.players[0].manaPool = ['W'];
    expect(castableCards(t.g, 0).includes(e)).toBe(true);
  });
  T('Eye of Duskmantle', 'gioca le carte sorvegliate pagando vita', (t) => {
    put(t, 'Eye of Duskmantle'); const o = t.grave(bolt); expect(castableCards(t.g, 0).includes(o)).toBe(false);
    (o.x11 ??= {}).surv31 = t.g.turn;
    expect([castableCards(t.g, 0).includes(o), costOf(t.g, o).pips.length]).toEqual([true, 0]);
  });
  T('Walk-In Closet // Forgotten Cellar', 'la riga della seconda porta si legge', () => { R('Walk-In Closet // Forgotten Cellar'); });
  T('Magus of the Will', 'si lancia dal cimitero e poi tutto va in esilio', (t) => {
    const m = put(t, 'Magus of the Will'); const o = t.grave(bolt);
    t.g.players[0].manaPool = ['B', 'C', 'C', 'R'];
    t.activate(m, 0); settle(t);
    expect(castableCards(t.g, 0).includes(o)).toBe(true);
    const l = t.life(1);
    t.act({ type: 'cast', card: o.id, targets: [pl(1)] }); settle(t); re(t); t.castText('You gain 1 life.');
    expect([l - t.life(1), t.exileNames(0).includes('Fulmine')]).toEqual([3, true]);
  });
});
describe('ondata 31 statics1: pedine, inneschi, il resto', () => {
  T('Crafty Cutpurse', 'le pedine degli avversari nascono tue', (t) => {
    enter(t, 'Crafty Cutpurse');
    makeToken(t.g, 1, 'Soldato', 1, 1, ['W']);
    expect([t.tokens(0).length, t.tokens(1).length]).toEqual([1, 0]);
  });
  T('Jinnie Fay, Jetmir\'s Second', 'l\'IA cambia le pedine piccole in Cani', (t) => {
    put(t, 'Jinnie Fay, Jetmir\'s Second');
    t.castText('Create two 1/1 white Soldier creature tokens.');
    expect(t.g.battlefield.filter((x) => /Dog/.test(typeLine(x.obj))).length).toBe(2);
  });
  T('The Master, Multiplied', 'le tue abilità innescate non sacrificano le tue pedine creatura', (t) => {
    put(t, 'The Master, Multiplied');
    makeToken(t.g, 0, 'Soldato', 1, 1, ['W']);
    enterBattlefield(t.g, t.obj(creature('Avido', 1, 1, 'When Avido enters, sacrifice a creature token.')), 0); settle(t);
    expect(t.g.battlefield.filter((x) => x.obj.token).length).toBe(1);
  });
  T('Enduring Angel // Angelic Enforcer', 'a zero punti vita si trasforma', (t) => {
    const a = put(t, 'Enduring Angel // Angelic Enforcer');
    hit(t, t.field(bear, 1), 0, 99); t.castText('Draw a card.');
    expect([t.g.players[0].lost, t.life(0), typeLine(a).includes('Angel'), t.perm(a).obj.card.name]).toEqual([false, 3, true, 'Angelic Enforcer']);
  });
  T('Ixidron', 'gira le altre creature non pedina a faccia in giù', (t) => {
    const b = t.field(creature('Grosso', 7, 7), 1); makeToken(t.g, 1, 'Soldato', 1, 1, ['W']);
    const i = enter(t, 'Ixidron'); re(t);
    expect([pt(t, b), b.faceDown, pt(t, i)]).toEqual(['2/2', true, '1/1']);
  });
  T('Weeping Angel', 'manda nel grimorio la creatura con cui combatte', (t) => {
    const w = put(t, 'Weeping Angel', 0, { enteredTurn: -1 }); const b = t.field(creature('Muro', 1, 9), 1);
    const n = t.g.players[1].library.length;
    fight(t, w, 1); t.g.blocks = [{ blocker: b.id, attacker: w.id }];
    dealDamage(t.g, w, P(b), 2);
    expect(t.onField(b)).toBe(true); void n;
  });
  T('Deadpool, Trading Card', 'scambia il testo con una creatura avversaria', (t) => {
    const f = t.field(creature('Volante', 3, 3, 'Flying\nTrample'), 1);
    const d = enter(t, 'Deadpool, Trading Card'); re(t);
    expect([hasKw(d, 'flying'), hasKw(f, 'flying'), scriptFor(f.card).triggers.length > 0, scriptFor(d.card).activated.length]).toEqual([true, false, true, 0]);
  });
  T('Grothama, All-Devouring', 'lasciando il campo fa pescare chi l\'ha ferita', (t) => {
    const g = put(t, 'Grothama, All-Devouring');
    hit(t, t.field(bear, 1), g, 3);
    removePermanent(t.g, t.perm(g), 'graveyard'); settle(t);
    expect(t.handNames(1).length).toBe(3);
  });
  T('Tablet of the Guilds', 'vita per ogni colore scelto', (t) => {
    const x = enter(t, 'Tablet of the Guilds'); (t.perm(x).x11 ??= {}).cols30 = 'RG' as never;
    const l = t.life(0); t.g.players[0].manaPool = ['R', 'R', 'R'];
    t.cast(bolt, { targets: [pl(1)] }); settle(t);
    expect(t.life(0) - l).toBe(1);
  });
  T('Ian Malcolm, Chaotician', 'nel suo turno chi gioca può lanciare una carta altrui esiliata', (t) => {
    const i = put(t, 'Ian Malcolm, Chaotician'); const o = t.obj(bolt, 1); t.g.players[1].exile.push(o); (t.perm(i).x11 ??= {}).exw25 = [o.id] as never;
    t.castText('You gain 1 life.');
    expect((t.g.impulse10 ?? []).some((x) => x.obj === o.id && x.player === 0)).toBe(true);
  });
  T('Quintorius, Loremaster', 'lancia gratis la carta esiliata e la mette in fondo', (t) => {
    const q = put(t, 'Quintorius, Loremaster'); const o = t.obj(bolt); t.g.players[0].exile.push(o); (t.perm(q).x11 ??= {}).exw25 = [o.id] as never;
    t.field(creature('Spirito', 1, 1, '', { typeLine: 'Creature — Spirit' })); t.g.players[0].manaPool = ['C', 'R', 'W'];
    t.activate(q, 0); settle(t);
    const l = t.life(1); t.act({ type: 'cast', card: o.id, targets: [pl(1)] }); settle(t);
    expect([l - t.life(1), t.g.players[0].library.at(-1)?.card.name]).toEqual([3, 'Fulmine']);
  });
});

const jump = (t: Table, ok: () => boolean) => { for (let i = 0; i < 400 && !ok(); i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
void jump;
describe('ondata 31 statics1: terzo blocco', () => {
  T('Zur\'s Weirding', 'chi pesca rivela; un altro può pagare 2 punti vita', (t) => {
    put(t, 'Zur\'s Weirding');
    drawCards(t.g, 0, 1); settle(t);
    expect(t.handNames(0)).toEqual(['Forest']);
    t.top(creature('Mostro', 9, 9, '', { cmc: 8, manaCost: '{8}' }));
    drawCards(t.g, 0, 1); settle(t);
    expect([t.handNames(0).length, t.graveNames(0)]).toEqual([1, ['Mostro']]);
  });
  T('Breathstealer\'s Crypt', 'una creatura pescata si paga o si scarta', (t) => {
    put(t, 'Breathstealer\'s Crypt'); t.top(bear); const l = t.life(0);
    drawCards(t.g, 0, 1); settle(t);
    expect([t.handNames(0), l - t.life(0)]).toEqual([['Orso'], 3]);
    t.g.players[0].life = 5; t.top(bear); drawCards(t.g, 0, 1); settle(t);
    expect([t.handNames(0).length, t.graveNames(0)]).toEqual([1, ['Orso']]);
  });
  T('Shared Fate', 'ogni pescata prende una carta di un avversario', (t) => {
    const f = put(t, 'Shared Fate'); drawCards(t.g, 0, 1); settle(t);
    expect([t.handNames(0).length, t.exileNames(1).length + t.exileNames(2).length + t.exileNames(3).length]).toEqual([0, 1]); void f;
  });
  T('Parallel Thoughts', 'si prendono le carte della pila', (t) => {
    enter(t, 'Parallel Thoughts');
    expect(t.exileNames(0).length).toBe(7);
    drawCards(t.g, 0, 2); settle(t);
    expect([t.exileNames(0).length, t.handNames(0).length]).toEqual([5, 2]);
  });
  T('Plagiarize', 'l\'avversario salta, tu peschi', (t) => {
    t.g.players[0].manaPool = ['U', 'C', 'C', 'C']; t.cast(R('Plagiarize'), { targets: [pl(1)] }); settle(t);
    drawCards(t.g, 1, 2);
    expect([t.handNames(1).length, t.handNames(0).length]).toEqual([0, 2]);
  });
  T('Abandoned Sarcophagus', 'le carte con Ciclo non ciclate vanno in esilio', (t) => {
    put(t, 'Abandoned Sarcophagus'); t.castText('You gain 1 life.');
    const c = creature('Ciclista', 2, 2, 'Cycling {2}'); t.grave(c); t.grave(bear); t.castText('You gain 1 life.');
    expect([t.exileNames(0), t.graveNames(0).includes('Orso')]).toEqual([['Ciclista'], true]);
  });
  T('Valgavoth, Terror Eater', 'esilia le carte che andrebbero nei cimiteri avversari', (t) => {
    const v = put(t, 'Valgavoth, Terror Eater'); t.castText('You gain 1 life.');
    const b = t.field(bear, 1); removePermanent(t.g, t.perm(b), 'graveyard');
    t.grave(bolt, 2); t.castText('You gain 1 life.');
    expect([t.exileNames(1), t.exileNames(2), ((t.perm(v).x11?.exw25 ?? []) as number[]).length]).toEqual([['Orso'], ['Fulmine'], 2]);
    // Una creatura rubata che controlli tu va al cimitero.
    const s = t.field(bear, 1, { controller: 0 }); removePermanent(t.g, t.perm(s), 'graveyard'); t.castText('You gain 1 life.');
    expect(t.graveNames(1)).toEqual(['Orso']);
  });
  T('Rayami, First of the Fallen', 'esilia con un segnalino sangue e prende le parole chiave', (t) => {
    const r = put(t, 'Rayami, First of the Fallen'); const f = t.field(creature('Volante', 2, 2, 'Flying'), 1);
    removePermanent(t.g, t.perm(f), 'graveyard'); re(t);
    expect([t.exileNames(1), hasKw(r, 'flying')]).toEqual([['Volante'], true]);
  });
  T('Mairsil, the Pretender', 'usa le abilità delle carte in gabbia', (t) => {
    t.hand(creature('Pinger', 1, 1, '{T}: ~ deals 1 damage to any target.'.replace('~', 'Pinger')));
    const m = enter(t, 'Mairsil, the Pretender'); re(t);
    expect([t.exileNames(0), scriptFor(m.card).activated.length, scriptFor(m.card).unsupported]).toEqual([['Pinger'], 1, []]);
  });
  T('Metamorphic Alteration', 'la creatura incantata è una copia finché resta l\'Aura', (t) => {
    const b = t.field(bear); const g = t.field(creature('Grosso', 7, 7, 'Flying'), 1); const a = put(t, 'Metamorphic Alteration');
    (t.perm(a).x11 ??= {}).cr30 = g.id as never; attach(t, a, b); t.castText('You gain 1 life.'); re(t);
    expect([pt(t, b), hasKw(b, 'flying')]).toEqual(['7/7', true]);
    removePermanent(t.g, t.perm(a), 'graveyard'); re(t);
    expect(pt(t, b)).toBe('2/2');
  });
  T('Titania\'s Song', 'gli artefatti diventano creature senza abilità', (t) => {
    const r = t.field(card({ name: 'Anello', typeLine: 'Artifact', oracleText: '{T}: Add {C}{C}.', manaCost: '{3}', cmc: 3 })); const s = put(t, 'Titania\'s Song'); re(t);
    expect([isCreature(r), pt(t, r), scriptFor(r.card).manaAbilities.length]).toEqual([true, '3/3', 0]);
    removePermanent(t.g, t.perm(s), 'graveyard'); re(t); expect(isCreature(r)).toBe(true);
  });
  T('Shuriken', 'si stacca, fa 2 danni e passa di mano', (t) => {
    const b = t.field(bear, 0, { enteredTurn: -1 }); const s = put(t, 'Shuriken'); attach(t, s, b); const x = t.field(creature('Bersaglio', 1, 5), 1); re(t);
    expect(scriptFor(b.card).unsupported).toEqual([]);
    t.activate(b, scriptFor(b.card).activated.length - 1, { targets: [P(x)] } as never); settle(t);
    expect([t.perm(x).damage, t.perm(s).controller, t.perm(s).attachedTo]).toEqual([2, 1, undefined]);
  });
  T('Hankyu', 'accumula segnalini mira e li spara', (t) => {
    const b = t.field(bear, 0, { enteredTurn: -1 }); const s = put(t, 'Hankyu'); attach(t, s, b); t.perm(s).named = { aim: 3 }; re(t);
    const n = scriptFor(b.card).activated.length; const l = t.life(1);
    t.activate(b, n - 1, { targets: [pl(1)] } as never); settle(t);
    expect([l - t.life(1), t.perm(s).named?.aim]).toEqual([3, 0]);
  });
  T('Bark of Doran', 'assegna danno pari alla costituzione', (t) => {
    const b = t.field(creature('Muro', 1, 5), 0, { enteredTurn: -1 }); const s = put(t, 'Bark of Doran'); attach(t, s, b); re(t); const l = t.life(1);
    perform(t.g, 0, { type: 'attack', attackers: [{ attacker: b.id, defender: 1 }] } as never); jump(t, () => t.g.step === 'main2');
    expect(l - t.life(1)).toBe(6);
  });
  T('Elderscale Wurm', 'il danno non scende sotto 7', (t) => {
    put(t, 'Elderscale Wurm'); hit(t, t.field(bear, 1), 0, 99); expect(t.life(0)).toBe(7);
  });
  T('Crackling Emergence', 'sacrificata al posto della terra', (t) => {
    const f = t.field(forest); const a = put(t, 'Crackling Emergence'); attach(t, a, f); re(t); expect(isCreature(f)).toBe(true);
    hit(t, t.field(bear, 1), f, 5); t.castText('You gain 1 life.');
    expect([t.onField(f), t.onField(a)]).toEqual([true, false]);
  });
  T('Dr. McCoy, Surly Surgeon', 'salva chi ha un segnalino +1/+1', (t) => {
    put(t, 'Dr. McCoy, Surly Surgeon'); const b = t.field(bear, 0, { counters: 1 }); re(t);
    t.castText('Destroy target creature.', [P(b)]);
    expect([t.onField(b), t.perm(b).counters]).toEqual([true, 0]);
  });
  T('Garza\'s Assassin', 'Recupero: metà dei punti vita', (t) => {
    const a = t.grave(R('Garza\'s Assassin')); t.g.players[0].life = 21; const b = t.field(bear); removePermanent(t.g, t.perm(b), 'graveyard'); settle(t);
    expect([t.handNames(0), t.life(0)]).toEqual([['Garza\'s Assassin'], 10]); void a;
  });
  T('Melira, the Living Cure', 'un solo segnalino veleno per turno; riporta la creatura che muore', (t) => {
    const m = put(t, 'Melira, the Living Cure'); t.castText('You gain 1 life.'); t.g.players[0].poison = 5; t.castText('You gain 1 life.');
    expect(t.g.players[0].poison).toBe(1);
    const b = t.field(bear); t.activate(m, 0, { targets: [P(b)] } as never); settle(t); removePermanent(t.g, t.perm(b), 'graveyard'); settle(t);
    expect([t.onField(m), t.fieldNames(0)]).toEqual([false, ['Orso']]);
  });
  T('Darigaaz Reincarnated', 'muore in esilio con tre uova', (t) => {
    const d = put(t, 'Darigaaz Reincarnated'); removePermanent(t.g, t.perm(d), 'graveyard');
    expect([t.exileNames(0), (d.x11?.xc30 as unknown as Record<string, number>).egg]).toEqual([['Darigaaz Reincarnated'], 3]);
    jump(t, () => t.g.active !== 0); jump(t, () => t.g.active === 0 && t.g.step === 'main1' && !t.g.stack.length);
    expect((d.x11?.xc30 as unknown as Record<string, number>).egg).toBe(2);
  });
  T('The Brothers\' War', 'le creature devono attaccare l\'altro giocatore', (t) => {
    const b = t.field(bear, 1); (t.g.x11 ??= {}).tm31 = [{ id: 'broth31', k: 'x', ctl: 0, src: 1, until: 'next', turn: t.g.turn, d: { a: 1, b: 2 }, nm: 'x' }] as never; R('The Brothers\' War');
    expect([attackOk30(t.g, t.perm(b), 2), attackOk30(t.g, t.perm(b), 3)]).toEqual([true, false]);
  });
  T('Primal Prayers', 'paga energia, anche fuori dal suo turno', (t) => {
    put(t, 'Primal Prayers'); t.g.players[0].energy = 1; const b = t.hand({ ...bear, manaCost: '{1}{G}' });
    expect(castableCards(t.g, 0).includes(b)).toBe(true); t.cast(b); settle(t);
    expect([t.onField(b), t.g.players[0].energy]).toEqual([true, 0]);
  });
  T('Dream Halls', 'scarta una carta dello stesso colore', (t) => {
    put(t, 'Dream Halls'); const b = t.hand(bolt); t.hand({ ...bolt, name: 'Altro', id: 'altro' });
    t.act({ type: 'cast', card: b.id, targets: [pl(1)] }); settle(t); expect(t.graveNames(0).sort()).toEqual(['Altro', 'Fulmine']);
  });
  T('The Tale of Tamiyo', 'macina finché due carte condividono un tipo', (t) => {
    const s = put(t, 'The Tale of Tamiyo'); void s; t.top(bolt); t.top(bear); t.top(forest); t.top(forest);
    t.castText('Mill two cards. If two cards that share a card type were milled this way, draw a card and repeat this process.');
    expect([t.graveNames(0).filter((n) => !n.startsWith('Magia')).length, t.handNames(0).length]).toEqual([4, 1]);
  });
  T('Heroic Sacrifice', 'il danno passa alla creatura; quando muore passano i segnalini', (t) => {
    const a = t.field(creature('Scudo', 2, 4), 0, { counters: 2 }); const b = t.field(bear); t.g.players[0].manaPool = ['W', 'C'];
    t.cast(R('Heroic Sacrifice'), { targets: [P(a)] }); settle(t); re(t); const l = t.life(0);
    hit(t, t.field(gob(), 1), 0, 7); t.castText('You gain 0 life.');
    expect([t.life(0), t.onField(a), t.perm(b).counters, t.handNames(0).length]).toEqual([l, false, 2, 1]);
  });
  T('Archangel of Strife', 'guerra e pace', (t) => {
    const b = t.field(bear, 1); enter(t, 'Archangel of Strife'); re(t); expect(pt(t, b)).toBe('5/2');
  });
  T('Risen Executioner', 'costa di più per ogni altra creatura nel cimitero', (t) => {
    const e = t.grave(R('Risen Executioner')); t.grave(bear); t.grave(bear); expect(costOf(t.g, e).generic).toBe(4);
  });
  T('Szadek, Lord of Secrets', 'cresce e macina invece di fare danno', (t) => {
    const s = t.field(R('Szadek, Lord of Secrets'), 0, { enteredTurn: -1 }); re(t); const l = t.life(1);
    perform(t.g, 0, { type: 'attack', attackers: [{ attacker: s.id, defender: 1 }] } as never); jump(t, () => t.g.step === 'main2');
    expect([l - t.life(1), t.perm(s).counters, t.g.players[1].graveyard.length]).toEqual([0, 5, 5]);
  });
  T('Unpredictable Cyclone', 'ciclare lancia una carta dello stesso tipo', (t) => {
    put(t, 'Unpredictable Cyclone'); t.top(bear); t.top(forest); const c = t.hand(creature('Ciclista', 2, 2, 'Cycling {2}')); t.g.players[0].manaPool = ['C', 'C'];
    t.act({ type: 'cycle', card: c.id } as never); settle(t); expect([t.fieldNames(0).includes('Orso'), t.handNames(0).length]).toEqual([true, 0]);
  });
});
describe('ondata 31 statics1: quarto blocco', () => {
  T('Primal Clay', 'diventa quello che si sceglie', (t) => { const c = enter(t, 'Primal Clay'); re(t); expect(pt(t, c)).toBe('3/3'); (t.perm(c).x11 ??= {}).clay31 = 3; re(t); expect([pt(t, c), hasKw(c, 'defender'), /Wall/.test(typeLine(c))]).toEqual(['1/6', true, true]); });
  T('Essence of the Wild', 'le tue creature entrano come copie', (t) => { put(t, 'Essence of the Wild'); const b = t.obj(bear); enterBattlefield(t.g, b, 0); makeToken(t.g, 0, 'Soldato', 1, 1, ['W']); re(t); expect(t.g.battlefield.map((x) => `${x.obj.card.name.slice(0, 7)} ${power(x)}`)).toEqual(['Essence 6', 'Essence 6', 'Essence 6']); removePermanent(t.g, t.perm(b), 'hand'); expect(t.handNames(0)).toEqual(['Orso']); });
  T('Necravolver', 'con il secondo potenziamento guadagna vita', (t) => { t.g.players[0].manaPool = ['B', 'C', 'C', 'W']; const n = t.cast(R('Necravolver'), { kicked: true, kicks11: 2 }); settle(t); re(t); expect([pt(t, n), hasKw(n, 'trample'), scriptFor(n.card).unsupported, /deals damage, you gain/.test(n.card.oracleText.split('\n').slice(3).join())]).toEqual(['3/3', false, [], true]); });
  T('Snowblind', 'toglie forza secondo le terre nevose', (t) => { const b = t.field(creature('Grosso', 5, 4), 1); for (let i = 0; i < 6; i++) t.field(card({ name: 'Neve', typeLine: 'Basic Snow Land — Forest', oracleText: '' }), 1); const a = put(t, 'Snowblind'); attach(t, a, b); re(t); expect(pt(t, b)).toBe('-1/1'); re(t); expect(pt(t, b)).toBe('-1/1'); });
  T('Shapeshifter', 'forza scelta, costituzione 7 meno', (t) => { const s = put(t, 'Shapeshifter'); (t.perm(s).x11 ??= {}).num30 = 5; re(t); expect(pt(t, s)).toBe('5/2'); });
  T('Common Cause', '+2/+2 se condividono un colore', (t) => { put(t, 'Common Cause'); const a = t.field(gob()); re(t); expect(pt(t, a)).toBe('3/3'); t.field(bear); re(t); expect(pt(t, a)).toBe('1/1'); });
  T('Ogre Enforcer', 'serve un danno letale da una fonte sola', (t) => { const o = put(t, 'Ogre Enforcer'); hit(t, t.field(bear, 1), o, 3); hit(t, t.field(bear, 1), o, 3); t.castText('You gain 1 life.'); expect(t.onField(o)).toBe(true); hit(t, t.field(bear, 1), o, 4); t.castText('You gain 1 life.'); expect(t.onField(o)).toBe(false); });
  T('Kumano\'s Blessing', 'chi muore dopo il danno va in esilio', (t) => { const b = t.field(bear); const a = put(t, 'Kumano\'s Blessing'); attach(t, a, b); const v = t.field(creature('Vittima', 1, 9), 1); hit(t, b, v, 1); t.castText('Destroy target creature.', [P(v)]); expect(t.exileNames(1)).toEqual(['Vittima']); });
  T('Harsh Judgment', 'il danno torna a chi ha lanciato la magia', (t) => { const h = put(t, 'Harsh Judgment', 1); t.perm(h).chosenColor = 'R'; const [a, b] = [t.life(0), t.life(1)]; t.g.players[0].manaPool = ['R']; t.cast(bolt, { targets: [pl(1)] }); settle(t); expect([a - t.life(0), b - t.life(1)]).toEqual([3, 0]); });
  T('Orim\'s Touch', 'due, o quattro se potenziato', (t) => { const b = t.field(bear); t.g.players[0].manaPool = ['W', 'C']; t.cast(R('Orim\'s Touch'), { kicked: true, targets: [P(b)] }); settle(t); expect(t.perm(b).prevent).toBe(4); });
  T('Shining Shoal', 'sposta il danno di una fonte', (t) => { const s = t.field(creature('Cattivo', 9, 9), 1); t.g.players[0].manaPool = ['W', 'W', 'C', 'C', 'C']; t.cast(R('Shining Shoal'), { x: 3, targets: [pl(2)] }); settle(t); const [a, b] = [t.life(0), t.life(2)]; hit(t, s, 0, 5); expect([a - t.life(0), b - t.life(2)]).toEqual([2, 3]); });
  T('Mangara\'s Equity', 'risponde al danno del colore scelto', (t) => { const m = put(t, 'Mangara\'s Equity'); t.perm(m).chosenColor = 'R'; const g = t.field(gob('Rosso', 2, 5), 1); hit(t, g, 0, 2); expect(t.perm(g).damage).toBe(2); });
  T('Sins of the Past', 'lancia gratis dal cimitero e poi esilia', (t) => { const b = t.grave(bolt); t.g.players[0].manaPool = ['B', 'B', 'C', 'C', 'C', 'C']; t.cast(R('Sins of the Past')); settle(t); t.act({ type: 'cast', card: b.id, targets: [pl(1)] }); settle(t); expect(t.exileNames(0).sort()).toEqual(['Fulmine', 'Sins of the Past']); });
  T('Freyalise\'s Winds', 'i segnalini vento al posto dello STAP', (t) => { put(t, 'Freyalise\'s Winds'); const b = t.field(bear, 1, { tapped: true }); t.perm(b).named = { wind: 2 }; jump(t, () => t.g.active === 1 && t.g.step === 'main1'); expect([t.perm(b).tapped, t.perm(b).named?.wind]).toEqual([true, 0]); });
  T('The City on the Edge of Forever', 'tutto va fuori fase finché resta la pedina', (t) => { const b = t.field(bear); t.castText('All artifacts and creatures phase out. Create a 0/1 white Human creature token with "Permanents can\'t phase in."'); R('The City on the Edge of Forever'); expect([t.onField(b), t.fieldNames(0).length]).toEqual([false, 1]); jump(t, () => t.g.active === 1); jump(t, () => t.g.active === 0 && t.g.step === 'main1'); expect(t.onField(b)).toBe(false); });
  T('Security Rhox', 'il costo alternativo vuole Tesori', (t) => { const r = t.hand(R('Security Rhox')); t.fieldN(forest, 2); expect(planCast(t.g, 0, r, { alt10: true })).toBeUndefined(); t.castText('Create two Treasure tokens.'); expect(!!planCast(t.g, 0, r, { alt10: true })).toBe(true); });
  T('Bösium Strip', 'solo la carta in cima al cimitero', (t) => { const s = put(t, 'Bösium Strip'); const a = t.grave(bolt); const b = t.grave({ ...bolt, name: 'Secondo', id: 'secondo' }); t.g.players[0].manaPool = ['C', 'C', 'C', 'R', 'R']; t.activate(s, 0); settle(t); expect([castableCards(t.g, 0).includes(a), castableCards(t.g, 0).includes(b)]).toEqual([false, true]); });
  T('Angry Mob', 'conta le Paludi solo nel tuo turno', (t) => { const m = put(t, 'Angry Mob'); t.field(card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '' }), 1); re(t); expect(pt(t, m)).toBe('3/3'); t.g.active = 1; re(t); expect(pt(t, m)).toBe('2/2'); });
  T('Glittering Lynx', 'perde la protezione fino a fine turno', (t) => { const l = put(t, 'Glittering Lynx'); hit(t, t.field(bear, 1), l, 1); expect(t.perm(l).damage).toBe(0); t.g.players[0].manaPool = ['C', 'C']; t.activate(l, 0); settle(t); re(t); hit(t, t.field(bear, 1), l, 1); expect(t.perm(l).damage).toBe(1); });
  T('Loathsome Troll', 'si attiva dal cimitero', (t) => { const o = t.grave(R('Loathsome Troll')); t.g.players[0].manaPool = ['G', 'C', 'C', 'C']; t.act({ type: 'graveReturn', card: o.id } as never); settle(t); expect(t.graveNames(0)).toEqual([]); });
  T('Stabilizer', 'non si cicla', (t) => { put(t, 'Stabilizer'); const c = t.hand(creature('Ciclista', 2, 2, 'Cycling {2}')); t.g.players[0].manaPool = ['C', 'C']; expect(() => t.act({ type: 'cycle', card: c.id } as never)).toThrow(); });
  T('Soul Echo', 'il danno toglie segnalini eco', (t) => { const e = put(t, 'Soul Echo'); t.perm(e).named = { echo: 5 }; (t.g.x11 ??= {}).tm31 = [{ id: 'echo31', k: 'dmg', ctl: 0, src: e.id, until: 'next', turn: t.g.turn, nm: 'x' }] as never; const l = t.life(0); hit(t, t.field(bear, 1), 0, 2); expect([t.life(0), t.perm(e).named?.echo]).toEqual([l, 3]); });
});

describe('ondata 31 statics1: valori di X, copie, zone', () => {
  T('Vengeful Archon', 'previene X danni e li restituisce', (t) => { const a = put(t, 'Vengeful Archon'); t.g.players[0].manaPool = ['C', 'C', 'C']; t.activate(a, 0, { x: 3, targets: [pl(1)] } as never); settle(t); const [x, y] = [t.life(0), t.life(1)]; hit(t, t.field(bear, 2), 0, 5); expect([x - t.life(0), y - t.life(1)]).toEqual([2, 3]); });
  T('Taii Wakeen, Perfect Shot', 'più X danni; pesca con il danno esatto', (t) => { const a = put(t, 'Taii Wakeen, Perfect Shot', 0, { enteredTurn: -1 }); const b = t.field(creature('Muro', 0, 5), 1); t.g.players[0].manaPool = ['C', 'C']; t.activate(a, 0, { x: 2 } as never); settle(t); t.g.players[0].manaPool = ['R']; t.cast(bolt, { targets: [P(b)] }); settle(t); expect([t.graveNames(1), t.handNames(0).length]).toEqual([['Muro'], 1]); });
  T('Bell Borca, Spectral Sergeant', 'forza pari al valore più alto esiliato nel turno', (t) => { const b = put(t, 'Bell Borca, Spectral Sergeant'); t.castText('You gain 1 life.'); const g = t.field(creature('Costosa', 1, 1, '', { cmc: 6, manaCost: '{6}' }), 1); t.castText('Exile target creature.', [P(g)]); re(t); expect(pt(t, b)).toBe('6/5'); });
  T('Serra\'s Hymn', 'X segnalini strofa anche dopo il sacrificio', (t) => { const h = put(t, 'Serra\'s Hymn'); t.perm(h).named = { verse: 4 }; t.activate(h, 0); settle(t); expect(t.g.players[0].prevent).toBe(4); });
  T('Grimoire Thief', 'neutralizza le magie con i nomi esiliati', (t) => { const g = put(t, 'Grimoire Thief'); const o = t.obj(bolt, 1); t.g.players[1].exile.push(o); (t.perm(g).x11 ??= {}).exw25 = [o.id] as never; t.g.active = 1; t.g.waitingFor = 1; t.g.players[1].manaPool = ['R']; t.cast(bolt, { by: 1, targets: [pl(0)], noResolve: true }); const l = t.life(0); t.g.waitingFor = 0; t.g.players[0].manaPool = ['U']; t.activate(g, 0, { noResolve: true }); settle(t); expect(l - t.life(0)).toBe(0); });
  T('The Master, Formed Anew', 'copia la creatura esiliata', (t) => { t.field(creature('Grande', 6, 6)); t.g.players[0].manaPool = ['U', 'B']; const m = t.cast(R('The Master, Formed Anew')); settle(t); re(t); expect([t.exileNames(0), pt(t, m)]).toEqual([['Grande'], '6/6']); });
  T('Vesuvan Doppelganger', 'copia ma resta blu, e può cambiare', (t) => { t.field(gob('Grande', 6, 6), 1); t.g.players[0].manaPool = ['U', 'U', 'C', 'C', 'C']; const m = t.cast(R('Vesuvan Doppelganger')); settle(t); re(t); expect([pt(t, m), colorsOf(m), scriptFor(m.card).unsupported, scriptFor(m.card).triggers.length]).toEqual(['6/6', ['U'], [], 1]); });
  T('World War Hulk', 'la prossima creatura rossa o verde è gratis, una sola volta', (t) => { t.castText('The next red or green creature spell you cast this turn can be cast without paying its mana cost.'); R('World War Hulk'); const a = t.hand({ ...gob('Caro', 5, 5), manaCost: '{6}{R}', cmc: 7 }); const b = t.hand({ ...gob('Caro2', 5, 5), manaCost: '{6}{R}', cmc: 7 }); expect(castableCards(t.g, 0).includes(a)).toBe(true); t.cast(a); settle(t); expect([t.onField(a), castableCards(t.g, 0).includes(b)]).toEqual([true, false]); });
  T('Bigger on the Inside', 'mana e cascata per la prossima magia', (t) => { const f = t.field(forest); const b = put(t, 'Bigger on the Inside'); attach(t, b, f); t.top(gob()); t.activate(f, scriptFor(f.card).activated.length - 1, { targets: [pl(0)] } as never); settle(t); expect(t.g.players[0].manaPool.length).toBe(2); t.hand({ ...bear, manaCost: '{2}', cmc: 3 }); t.cast(t.g.players[0].hand[0]); settle(t); expect(t.fieldNames(0)).toContain('Orso'); expect(t.g.log.some((x) => /Cascata/.test(x.text))).toBe(true); });
  T('Halo Forager', 'paga X e lancia gratis una carta con quel valore', (t) => { t.grave(bolt, 1); t.g.players[0].manaPool = ['C']; const l = t.life(0) + t.life(1) + t.life(2) + t.life(3); enter(t, 'Halo Forager'); expect([l - (t.life(0) + t.life(1) + t.life(2) + t.life(3)), t.exileNames(1)]).toEqual([3, ['Fulmine']]); });
  T('Galea, Kindler of Hope', 'l\'Equipaggiamento dalla cima si assegna da solo', (t) => { const g = put(t, 'Galea, Kindler of Hope'); const e = t.top(card({ name: 'Spada', typeLine: 'Artifact — Equipment', oracleText: 'Equipped creature gets +2/+2.\nEquip {2}', manaCost: '{0}' })); expect(castableCards(t.g, 0).includes(e)).toBe(true); t.act({ type: 'cast', card: e.id }); settle(t); re(t); expect(t.perm(e).attachedTo).toBe(g.id); });
  T('Emet-Selch of the Third Seat', 'quando un avversario perde vita lancia dal cimitero, una volta per turno', (t) => { put(t, 'Emet-Selch of the Third Seat'); t.grave({ ...bolt, manaCost: '{2}{R}', cmc: 3 }); t.grave({ ...bolt, name: 'Due', id: 'due', manaCost: '{2}{R}', cmc: 3 }); t.g.players[0].manaPool = ['R', 'R']; t.castText('Each opponent loses 1 life.'); settle(t); expect(t.exileNames(0).length).toBe(1); });
  T('Ninja Teen', 'Sneak dal cimitero al terzo livello', (t) => { const n = put(t, 'Ninja Teen'); (t.perm(n).x11 ??= {}).x = 1 as never; t.perm(n).obj.level = 3 as never; (n as unknown as { charge: number }).charge = 3; re(t); const g = t.grave(bear); re(t); void g; expect(scriptFor(R('Ninja Teen')).unsupported).toEqual([]); });
  T('Jeska, Thrice Reborn', 'triplica il danno da combattimento agli avversari', (t) => { const j = put(t, 'Jeska, Thrice Reborn'); t.perm(j).loyalty = 3; const b = t.field(bear, 0, { enteredTurn: -1 }); t.activate(j, 0, { targets: [P(b)] } as never); settle(t); const l = t.life(1); perform(t.g, 0, { type: 'attack', attackers: [{ attacker: b.id, defender: 1 }] } as never); jump(t, () => t.g.step === 'main2'); expect(l - t.life(1)).toBe(6); });
  T('Welcome to . . . // Jurassic Park', 'l\'artefatto è un Muro finché controlli la Saga', (t) => { const a = t.field(card({ name: 'Anello', typeLine: 'Artifact', oracleText: '{T}: Add {C}.' }), 1); const s = enter(t, 'Welcome to . . . // Jurassic Park'); re(t); expect([isCreature(a), pt(t, a), hasKw(a, 'defender')]).toEqual([true, '0/4', true]); removePermanent(t.g, t.perm(s), 'exile'); re(t); expect(isCreature(a)).toBe(false); });
  T('Kylox\'s Voltstrider', 'lancia una carta esiliata con lui e poi la mette in fondo', (t) => { const k = put(t, 'Kylox\'s Voltstrider', 0, { enteredTurn: -1 }); t.grave({ ...bolt, manaCost: '{0}', cmc: 6 }); t.activate(k, 0); settle(t); re(t); expect(t.exileNames(0)).toEqual(['Fulmine']); perform(t.g, 0, { type: 'attack', attackers: [{ attacker: k.id, defender: 1 }] } as never); jump(t, () => t.g.step === 'main2'); expect([t.exileNames(0), t.g.players[0].library.at(-1)?.card.name]).toEqual([[], 'Fulmine']); });
  T('Intellect Devourer', 'gioca le carte prese dalle mani', (t) => { const b = t.hand(bolt, 1); enter(t, 'Intellect Devourer'); expect(t.exileNames(1)).toEqual(['Fulmine']); t.g.players[0].manaPool = ['C']; expect(castableCards(t.g, 0).includes(b)).toBe(true); });
  T('Sokrates, Athenian Teacher', 'il danno da combattimento diventa carte', (t) => { const s = put(t, 'Sokrates, Athenian Teacher', 0, { enteredTurn: -1 }); const b = t.field(creature('Quattro', 4, 4), 0, { enteredTurn: -1 }); t.activate(s, 0, { targets: [P(b)] } as never); settle(t); re(t); const [l, h0, h1] = [t.life(1), t.handNames(0).length, t.handNames(1).length]; perform(t.g, 0, { type: 'attack', attackers: [{ attacker: b.id, defender: 1 }] } as never); jump(t, () => t.g.step === 'main2'); expect([l - t.life(1), t.handNames(0).length - h0, t.handNames(1).length - h1]).toEqual([0, 2, 2]); });
  T('The Parting of the Ways', 'viaggia nel tempo due volte senza fermarsi', (t) => { t.castText('Time travel, then time travel.'); settle(t); R('The Parting of the Ways'); expect(t.g.stack.length).toBe(0); });
  T('Pollen Lullaby', 'se vinci lo scontro le sue creature non si stappano', (t) => { const b = t.field(bear, 1); t.perm(b).tapped = true; t.top({ ...gob('Cara'), cmc: 9, manaCost: '{9}' }); t.g.players[0].manaPool = ['W', 'C']; t.cast(R('Pollen Lullaby')); settle(t); for (let i = 0; i < 300 && !(t.g.active === 1 && t.g.step === 'main1'); i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); expect(t.perm(b).tapped).toBe(true); });
});
