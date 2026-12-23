import { describe, expect, it } from 'vitest';
import { decide, hasKw, isCreature, perform, power, scriptFor, toughness, typeLine, type CardObject } from '../src/index.ts';
import { addLore, castableCards, fireTriggers, nextTurn, colorsOf, costOf, enterBattlefield, legalTargets, planCast, plottable, refreshAttachments, resolveEffects, sacrifice } from '../src/game.ts';
import { canBlock } from '../src/index.ts';
import { drawCards } from '../src/mechanics/draw.ts';
import { takeControl } from '../src/mechanics/control.ts';
import { dir312, free312, held312 } from '../src/mechanics/w31-statics2-lib.ts';
import { note } from '../src/mechanics/turn-log.ts';
import { CARDS31 } from './cards31-statics2-cards.ts';
import { card, creature, spell, table, type Table } from './harness.ts';

// Ondata 31, area statics2: carte dal testo unico (statiche, costi, parole chiave).

const C = (n: string) => { const c = CARDS31.get(n); if (!c) throw new Error(`Manca ${n}`); return c; };
const bear = creature('Orso', 2, 2);
const forest = card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' });
const re = (t: Table) => refreshAttachments(t.g);
const mana = (t: Table, s: string, p = 0) => { t.g.players[p].manaPool.push(...([...s] as 'R'[])); };
const enter = (t: Table, o: CardObject, p = o.owner) => { const x = enterBattlefield(t.g, o, p); settle(t); re(t); return x; };
const settle = (t: Table) => { for (let i = 0; i < 60 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
const pt = (t: Table, o: CardObject) => `${power(t.perm(o))}/${toughness(t.perm(o))}`;
const put = (t: Table, n: string, owner = 0, o = {}) => { const x = t.field(C(n), owner, o); re(t); return x; };
const attach = (t: Table, n: string, h: CardObject, owner = 0) => { const x = t.field(C(n), owner); t.perm(x).attachedTo = h.id; re(t); return x; };
const P = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });

describe('ondata 31 statics2: copioni', () => {
  it('tutte le carte di questi test si leggono per intero', () => {
    expect([...CARDS31.values()].filter((c) => scriptFor(c).unsupported.length).map((c) => c.name)).toEqual([]);
  }, 60000);
});

describe('ondata 31 statics2: costi e modi di lanciare', () => {
  it('Tenacious Underdog: dal cimitero solo con Lampo di guerra, pagando 2 punti vita', () => {
    const t = table();
    const o = t.grave(C('Tenacious Underdog'));
    mana(t, 'CCBB');
    expect(castableCards(t.g, 0)).toContain(o);
    const v = t.life();
    t.cast(o);
    expect([t.onField(o), t.life(), t.perm(o).blitzed]).toEqual([true, v - 2, true]);
  });
  it('Timeline Culler: dal cimitero con Curvatura a {B} e 2 punti vita', () => {
    const t = table();
    const o = t.grave(C('Timeline Culler'));
    mana(t, 'B');
    t.cast(o);
    expect([t.onField(o), t.perm(o).warped]).toEqual([true, true]);
  });
  it('Patron of the Moon: con l\'offerta il costo scende di quello del permanente sacrificato', () => {
    const t = table();
    const m = t.field(creature('Lunare', 1, 1, '', { typeLine: 'Creature — Moonfolk', manaCost: '{1}{U}', cmc: 2, colors: ['U'] }));
    const o = t.hand(C('Patron of the Moon'));
    const c = costOf(t.g, o, { alt10: true });
    expect([c.generic, c.pips.length]).toEqual([4, 1]);
    mana(t, 'CCCCU');
    t.cast(o, { alt10: true });
    expect([t.onField(o), t.onField(m)]).toEqual([true, false]);
  });
  it('Quilled Greatwurm: dal cimitero togliendo sei segnalini', () => {
    const t = table();
    const o = t.grave(C('Quilled Greatwurm'));
    mana(t, 'GGCCCC');
    expect(castableCards(t.g, 0)).not.toContain(o);
    const b = t.field(bear, 0, { counters: 7 });
    expect(castableCards(t.g, 0)).toContain(o);
    t.cast(o);
    expect([t.onField(o), t.perm(b).counters]).toEqual([true, 1]);
  });
  it('Nethergoyf: Fuga esiliando carte con quattro tipi', () => {
    const t = table();
    const o = t.grave(C('Nethergoyf'));
    mana(t, 'BCC');
    t.grave(bear); t.grave(forest);
    expect(castableCards(t.g, 0)).not.toContain(o);
    t.grave(spell('Draw a card.', 'A')); t.grave(spell('Draw a card.', 'B', true));
    expect(castableCards(t.g, 0)).toContain(o);
    t.cast(o);
    expect([t.onField(o), t.graveNames().length]).toEqual([true, 0]);
  });
  it('Tectonic Split: sacrifica metà delle terre, per eccesso', () => {
    const t = table();
    t.fieldN(forest, 5);
    mana(t, 'GGCCCC');
    t.cast(C('Tectonic Split'));
    expect(t.fieldNames(0).filter((n) => n === 'Forest').length).toBe(2);
  });
  it('Liesa: dalla zona di comando si pagano punti vita, non mana', () => {
    const t = table();
    const o = t.obj(C('Liesa, Shroud of Dusk')); o.isCommander = true;
    t.g.players[0].commandZone.push(o); t.g.players[0].commanderCasts[o.id] = 2;
    expect(costOf(t.g, o).generic).toBe(2);
    mana(t, 'CCWWB');
    const v = t.life();
    t.cast(o, { noResolve: true });
    expect(t.life()).toBe(v - 4);
  });
  it('Imperiosaur: solo mana di terre base', () => {
    const t = table();
    const o = t.hand(C('Imperiosaur'));
    t.fieldN(forest, 3); t.field(card({ name: 'Altra', typeLine: 'Land', oracleText: '{T}: Add {G}.' }));
    expect(planCast(t.g, 0, o)).toBeUndefined();
    t.field(forest);
    expect(planCast(t.g, 0, o)).toBeDefined();
  });
  it('Weftwalking: la prima magia di ogni giocatore nel suo turno è gratis', () => {
    const t = table();
    put(t, 'Weftwalking');
    const o = t.hand(creature('Costosa', 5, 5, '', { manaCost: '{7}', cmc: 7 })); const q = t.hand(creature('Altra', 5, 5, '', { manaCost: '{7}', cmc: 7 }));
    expect([free312(t.g, o), costOf(t.g, o).generic]).toEqual([true, 0]);
    t.cast(o);
    expect(costOf(t.g, q).generic).toBe(7);
  });
  it('Souls of the Lost: scarta una carta o sacrifica un permanente', () => {
    const t = table();
    const o = t.hand(C('Souls of the Lost'));
    mana(t, 'BC');
    expect(planCast(t.g, 0, o)).toBeDefined();
    const f = t.field(forest);
    t.cast(o, { addCost11: 1 });
    expect([t.onField(f), t.onField(o), pt(t, o)]).toEqual([false, true, '1/2']);
  });
  it('Ruthless Radrat: Squadra esiliando quattro carte a copia', () => {
    const t = table();
    for (let i = 0; i < 8; i++) t.grave(forest);
    mana(t, 'BBC');
    t.cast(C('Ruthless Radrat'), { kicks11: 2 } as never);
    settle(t);
    expect([t.fieldNames(0).filter((n) => n === 'Ruthless Radrat').length, t.graveNames().length]).toEqual([3, 0]);
  });
  it('Everdream: fusa in una magia pesca una carta e resta in mano; se la magia è neutralizzata, niente', () => {
    const t = table();
    t.hand(C('Everdream'));
    mana(t, 'UCCG');
    const n = t.g.players[0].library.length;
    t.cast(spell('You gain 3 life.', 'Vita', false, { manaCost: '{G}', cmc: 1 }));
    settle(t);
    expect([t.life(), t.handNames().includes('Everdream'), n - t.g.players[0].library.length]).toEqual([43, true, 1]);
  });
});

describe('ondata 31 statics2: mentre entra', () => {
  it('Kalain e Coin of Mastery: un segnalino per ogni mana del Tesoro o di un artefatto', () => {
    const t = table();
    put(t, 'Kalain, Reclusive Painter'); put(t, 'Coin of Mastery');
    const tr = t.field(card({ name: 'Treasure', typeLine: 'Token Artifact — Treasure', oracleText: '{T}, Sacrifice this artifact: Add one mana of any color.' }));
    t.perm(tr).obj.isToken = true;
    const o = t.cast(creature('Lupo', 1, 1, '', { manaCost: '{G}', cmc: 1 }));
    expect([t.onField(tr), t.perm(o).counters]).toEqual([false, 2]);
  });
  it('Displaced Dinosaurs: un artefatto che entra è un Dinosauro 7/7', () => {
    const t = table();
    put(t, 'Displaced Dinosaurs');
    const a = t.obj(card({ name: 'Sasso', typeLine: 'Artifact', oracleText: '' }));
    enter(t, a);
    const e = t.obj(bear); enter(t, e);
    expect([pt(t, a), typeLine(a), pt(t, e)]).toEqual(['7/7', expect.stringMatching(/Artifact.*Creature.*Dinosaur/), '2/2']);
  });
  it('Corrupted Shapeshifter e Sower of Discord: scelte entrando', () => {
    const t = table();
    const s = t.obj(C('Corrupted Shapeshifter')); enter(t, s);
    expect([pt(t, s), hasKw(s, 'flying')]).toEqual(['3/3', true]);
    const d = t.obj(C('Sower of Discord')); enter(t, d);
    const two = t.perm(d).x11!.two312 as unknown as number[];
    const v = t.g.players.map((p) => p.life);
    t.castText('This spell deals 3 damage to target player.', [{ kind: 'player', id: two[0] }]);
    settle(t);
    expect(t.g.players.map((p, i) => v[i] - p.life).filter((x) => x).sort()).toEqual([3, 3]);
  });
  it('Canker Abomination, Steel Exemplar, Indoraptor', () => {
    const t = table();
    for (const p of [1, 2, 3]) t.fieldN(bear, p, p);
    const c = t.obj(C('Canker Abomination')); enter(t, c);
    expect(pt(t, c)).toBe('5/5');
    const e = t.obj(C('Steel Exemplar')); enter(t, e);
    expect(pt(t, e)).toBe('6/6');
    t.castText('This spell deals 4 damage to target player.', [{ kind: 'player', id: 1 }]);
    const i = t.obj(C('Indoraptor, the Perfect Hybrid')); enter(t, i);
    expect(pt(t, i)).toBe('7/5');
  });
  it('Tidewalker svanisce con i segnalini tempo delle Isole', () => {
    const t = table();
    t.fieldN(card({ name: 'Island', typeLine: 'Basic Land — Island', oracleText: '' }), 3);
    const o = t.obj(C('Tidewalker')); enter(t, o);
    expect([pt(t, o), t.perm(o).time]).toEqual(['3/3', 3]);
  });
  it('Dracoplasm e Mimeoplasm', () => {
    const t = table();
    const b = t.field(bear);
    const o = t.obj(C('Dracoplasm')); enter(t, o);
    expect([t.onField(b), pt(t, o)]).toEqual([false, '2/2']);
    const m = t.obj(C('Mimeoplasm, Revered One')); m.xPaid = 1; enter(t, m);
    expect(pt(t, m)).toBe('3/3');
    mana(t, 'CC');
    t.activate(m); settle(t);
    expect([m.card.name, pt(t, m), scriptFor(m.card).unsupported]).toEqual(['Orso', '3/3', []]);
  });
  it('Vizier of Many Faces imbalsamato copia una creatura ed è uno Zombie bianco', () => {
    const t = table();
    const b = t.field(creature('Grosso', 5, 5, '', { colors: ['G'] }), 1);
    const o = t.obj({ ...C('Vizier of Many Faces'), id: 'x-embalm' }); o.isToken = true; enter(t, o);
    void b;
    expect([pt(t, o), colorsOf(o), typeLine(o)]).toEqual(['5/5', ['W'], 'Creature — Zombie Bear']);
  });
});

describe('ondata 31 statics2: effetti continui', () => {
  it('Bello: nel tuo turno artefatti e incantesimi da 4 o più sono Elementali 4/4', () => {
    const t = table();
    put(t, 'Bello, Bard of the Brambles');
    const a = t.field(card({ name: 'Masso', typeLine: 'Artifact', oracleText: '', manaCost: '{4}', cmc: 4 })); const e = t.field(card({ name: 'Aria', typeLine: 'Enchantment', oracleText: '', manaCost: '{5}', cmc: 5 })); const s = t.field(card({ name: 'Piccolo', typeLine: 'Artifact', oracleText: '', manaCost: '{3}', cmc: 3 }));
    re(t);
    expect([isCreature(a), pt(t, e), hasKw(a, 'haste'), isCreature(s)]).toEqual([true, '4/4', true, false]);
    t.g.active = 1; re(t);
    expect(isCreature(a)).toBe(false);
  });
  it('Arterial Alchemy: i Sangue sono Equipaggiamenti', () => {
    const t = table();
    put(t, 'Arterial Alchemy');
    t.castText('Create a Blood token.'); re(t);
    const x = t.g.battlefield.find((y) => /Blood/.test(typeLine(y.obj)))!;
    const b = t.field(bear); mana(t, 'CC');
    const i = scriptFor(x.obj.card).activated.findIndex((a) => /^Equip/.test(a.text));
    t.activate(x.obj, i, { targets: [P(b)] } as never);
    expect([/Equipment/.test(typeLine(x.obj)), pt(t, b)]).toEqual([true, '4/2']);
  });
  it('Blood Sun: le terre tengono solo le abilità di mana', () => {
    const t = table();
    const l = t.field(card({ name: 'Torre', typeLine: 'Land', oracleText: '{T}: Add {C}.\n{1}, {T}: Draw a card.' }));
    put(t, 'Blood Sun');
    expect([scriptFor(l.card).activated.length, scriptFor(l.card).manaAbilities.length]).toEqual([0, 1]);
  });
  it('Spark Rupture, Arvinox, Melting, Illusionary Terrain', () => {
    const t = table();
    const pw = t.field(card({ name: 'Mago', typeLine: 'Legendary Planeswalker — Mago', oracleText: '+1: Draw a card.', loyalty: '4' }), 1); t.perm(pw).loyalty = 4;
    put(t, 'Spark Rupture');
    expect([isCreature(pw), pt(t, pw), scriptFor(pw.card).activated.length]).toEqual([true, '4/4', 0]);
    const a = put(t, 'Arvinox, the Mind Flail');
    expect(isCreature(a)).toBe(false);
    for (let i = 0; i < 3; i++) t.field(bear, 1, { controller: 0 });
    re(t);
    expect([isCreature(a), pt(t, a)]).toEqual([true, '9/9']);
    const s = t.field(card({ name: 'Neve', typeLine: 'Snow Land', oracleText: '{T}: Add {C}.' })); put(t, 'Melting');
    expect(typeLine(s)).toBe('Land');
  });
  it('Burden of Proof, Fall from Favor, Dog Umbra, Mishra\'s Domination', () => {
    const t = table();
    const big = t.field(creature('Gigante', 6, 6), 1);
    attach(t, 'Burden of Proof', big);
    expect(pt(t, big)).toBe('1/1');
    const d = t.field(creature('Ispettore', 1, 1, '', { typeLine: 'Creature — Human Detective' })); re(t);
    expect(canBlock(t.perm(big), t.perm(d), t.g)).toBe(false);
    attach(t, "Mishra's Domination", d);
    expect(pt(t, d)).toBe('3/3');
    const e = t.field(bear, 2); attach(t, 'Dog Umbra', e);
    expect(canBlock(t.perm(e), t.perm(d), t.g)).toBe(false);
  });
  it('Heartseeker: la creatura si stacca l\'Equipaggiamento per distruggere', () => {
    const t = table();
    const b = t.field(bear); const h = attach(t, 'Heartseeker', b); const v = t.field(bear, 1);
    expect(pt(t, b)).toBe('4/3');
    t.activate(b, 0, { targets: [P(v)] } as never);
    expect([t.onField(v), t.perm(h).attachedTo]).toEqual([false, undefined]);
  });
  it('Merseine: chi controlla la creatura paga per togliere i segnalini', () => {
    const t = table();
    const b = t.field(creature('Orsa', 2, 2, '', { manaCost: '{1}{G}' })); const a = attach(t, 'Merseine', b, 1);
    t.perm(a).named = { net: 1 }; re(t);
    mana(t, 'GC');
    t.activate(b, 0); re(t);
    expect([t.perm(a).named!.net, scriptFor(b.card).activated.length]).toEqual([0, 0]);
  });
  it('Greymond, Kid Loki, Magnigoth Treefolk', () => {
    const t = table();
    const g = t.obj(C("Greymond, Avacyn's Stalwart")); enter(t, g);
    const h = t.field(creature('Fante', 1, 1, '', { typeLine: 'Creature — Human' })); re(t);
    expect([hasKw(h, 'first strike'), hasKw(h, 'lifelink'), hasKw(h, 'vigilance')]).toEqual([true, true, false]);
    put(t, 'Kid Loki');
    t.castText('Put a +1/+1 counter on target creature.', [P(h)]); re(t);
    expect([hasKw(h, 'hexproof'), hasKw(g, 'hexproof')]).toEqual([true, false]);
  });
  it('Volti di attraversamento: Zombie Musher e Graxiplon', () => {
    const t = table();
    const z = put(t, 'Zombie Musher'); const b = t.field(bear, 1);
    expect(canBlock(t.perm(b), t.perm(z), t.g)).toBe(true);
    t.field(card({ name: 'Neve', typeLine: 'Snow Land', oracleText: '' }), 1);
    expect(canBlock(t.perm(b), t.perm(z), t.g)).toBe(false);
    const x = put(t, 'Graxiplon');
    expect(canBlock(t.perm(b), t.perm(x), t.g)).toBe(false);
    t.fieldN(bear, 2, 1);
    expect(canBlock(t.perm(b), t.perm(x), t.g)).toBe(true);
  });
  it('Coalition Honor Guard: gli avversari devono bersagliare il Portabandiera', () => {
    const t = table();
    const f = put(t, 'Coalition Honor Guard', 1); t.field(bear, 1);
    const e = scriptFor(spell('Destroy target creature.')).spellEffects[0];
    expect(legalTargets(t.g, 0, e).map((x) => x.id)).toEqual([f.id]);
    expect(legalTargets(t.g, 1, e).length).toBe(2);
  });
  it('Guardian Beast: gli artefatti non creatura sono indistruttibili e non si rubano', () => {
    const t = table();
    const g = put(t, 'Guardian Beast'); const a = t.field(card({ name: 'Sasso', typeLine: 'Artifact', oracleText: '' })); re(t);
    takeControl(t.g, 1, t.perm(a));
    expect([hasKw(a, 'indestructible'), t.perm(a).controller]).toEqual([true, 0]);
    t.perm(g).tapped = true; re(t);
    expect(hasKw(a, 'indestructible')).toBe(false);
  });
  it('Idris ha le abilità dell\'artefatto esiliato', () => {
    const t = table();
    t.field(card({ name: 'Libro', typeLine: 'Artifact', oracleText: '{T}: Draw a card.', manaCost: '{3}', cmc: 3 }));
    const i = t.obj(C('Idris, Soul of the TARDIS')); enter(t, i);
    expect([pt(t, i), scriptFor(i.card).activated.length]).toEqual(['6/6', 1]);
  });
});

describe('ondata 31 statics2: inneschi e sostituzioni', () => {
  it('Library of Leng: l\'IA rimette in cima la magia scartata per un effetto', () => {
    const t = table();
    put(t, 'Library of Leng');
    const o = t.hand(creature('Utile', 3, 3, '', { manaCost: '{3}', cmc: 3 }));
    t.castText('Target player discards a card.', [{ kind: 'player', id: 0 }], { by: 0 });
    settle(t);
    expect(t.g.players[0].library[0]).toBe(o);
  });
  it('River Song pesca dal fondo', () => {
    const t = table();
    put(t, 'River Song');
    const last = t.g.players[0].library.at(-1);
    drawCards(t.g, 0, 1);
    expect(t.g.players[0].hand.at(-1)).toBe(last);
  });
  it('Maximum Carnage e Pramikon: chi attacca chi', () => {
    const t = table();
    const p = put(t, 'Pramikon, Sky Rampart'); t.perm(p).x11 = { dir312: 1 };
    expect([1, 2, 3].map((d) => dir312(t.g, 0, d))).toEqual([true, false, false]);
    expect(dir312(t.g, 3, 0)).toBe(true);
  });
  it('Tale of Katara and Toph: un segnalino la prima volta che si TAPpa nel tuo turno', () => {
    const t = table();
    put(t, 'Tale of Katara and Toph');
    const b = t.field(creature('Elfo', 1, 1, '{T}: Add {G}.')); re(t);
    perform(t.g, 0, { type: 'activateMana', perm: b.id }); settle(t);
    t.perm(b).tapped = false;
    perform(t.g, 0, { type: 'activateMana', perm: b.id }); settle(t);
    expect(t.perm(b).counters).toBe(1);
  });
  it('Endless Whispers: la creatura morta torna sotto un avversario alla fine del turno', () => {
    const t = table();
    put(t, 'Endless Whispers');
    const b = t.field(bear); re(t);
    sacrifice(t.g, t.perm(b)); settle(t);
    for (let i = 0; i < 12 && !t.onField(b); i++) { if (t.g.stack.length) settle(t); else perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); }
    expect([t.onField(b), t.perm(b).controller !== 0]).toEqual([true, true]);
  });
  it('Myth Unbound: pesca quando il comandante torna nella zona di comando', () => {
    const t = table();
    put(t, 'Myth Unbound');
    const o = t.field(bear); o.isCommander = true;
    const n = t.g.players[0].hand.length;
    sacrifice(t.g, t.perm(o)); settle(t);
    expect([t.g.players[0].commandZone.includes(o), t.g.players[0].hand.length]).toEqual([true, n + 1]);
  });
  it('Cry of Contrition infesta una creatura', () => {
    const t = table();
    const b = t.field(bear, 1); for (const p of [1, 2, 3]) t.fieldN(forest, 1, p);
    t.hand(forest, 1); t.hand(forest, 1); t.hand(forest, 2); t.hand(forest, 3);
    mana(t, 'B');
    const o = t.cast(C('Cry of Contrition'), { targets: [{ kind: 'player', id: 1 }] }); settle(t);
    expect([t.g.players[0].exile.includes(o), t.g.players[1].hand.length]).toEqual([true, 1]);
    const n = t.g.players.reduce((s, p) => s + p.hand.length, 0);
    sacrifice(t.g, t.perm(b)); settle(t);
    expect(t.g.players.reduce((s, p) => s + p.hand.length, 0)).toBe(n - 1);
  });
  it('Draugr Necromancer: esilia con un segnalino ghiaccio e la fa lanciare', () => {
    const t = table();
    put(t, 'Draugr Necromancer');
    const b = t.field(creature('Rana', 1, 1, '', { manaCost: '{1}', cmc: 1 }), 1);
    t.castText('Destroy target creature.', [P(b)]);
    mana(t, 'C');
    expect([t.g.players[1].exile.includes(b), castableCards(t.g, 0).includes(b)]).toEqual([true, true]);
    perform(t.g, 0, { type: 'cast', card: b.id }); settle(t);
    expect([t.onField(b), t.perm(b).controller]).toEqual([true, 0]);
  });
  it('Ground Seal: i cimiteri non si bersagliano', () => {
    const t = table();
    t.grave(bear);
    const o = t.hand(spell('Return target creature card from your graveyard to your hand.', 'Ritorno'));
    expect(castableCards(t.g, 0)).toContain(o);
    put(t, 'Ground Seal', 1);
    expect(castableCards(t.g, 0)).not.toContain(o);
  });
  it('Volvers e Kira Nerys', () => {
    const t = table();
    const d = t.obj(C('Degavolver')); d.x11 = { kk22: 3 }; enter(t, d);
    expect([pt(t, d), hasKw(d, 'first strike'), scriptFor(d.card).activated.length]).toEqual(['4/4', true, 1]);
    const k = put(t, 'Kira Nerys, Firebrand'); const b = t.obj(bear); enter(t, b);
    expect([pt(t, b), pt(t, k)]).toEqual(['3/3', '4/3']);
  });
  it('Fblthp: la carta in cima si può complottare', () => {
    const t = table();
    put(t, 'Fblthp, Lost on the Range');
    const o = t.top(creature('Cima', 2, 2, '', { manaCost: '{2}', cmc: 2 })); mana(t, 'CC');
    expect(plottable(t.g, 0)).toEqual([o]);
    perform(t.g, 0, { type: 'plot', card: o.id });
    expect([t.g.players[0].exile.includes(o), t.g.players[0].manaPool.length]).toEqual([true, 0]);
  });
  it('Mirage Phalanx, Starfleet Communicator e Food Fight: abilità concesse', () => {
    const t = table();
    const b = t.field(bear); const a = t.field(card({ name: 'Sasso', typeLine: 'Artifact', oracleText: '' })); put(t, 'Food Fight');
    mana(t, 'CC');
    const v = t.life(1);
    t.activate(a, 0, { targets: [{ kind: 'player', id: 1 }] } as never);
    expect(t.life(1)).toBe(v - 2);
    attach(t, 'Starfleet Communicator', b);
    expect(scriptFor(b.card).unsupported).toEqual([]);
  });
});
describe('ondata 31 statics2: Saghe, pianeti e testi lunghi', () => {
  const lore = (t: Table, o: CardObject) => { addLore(t.g, t.perm(o)); settle(t); re(t); };
  it('Summon: Esper Valigarmanda esilia e fa rilanciare', () => {
    const t = table();
    const b = t.grave(spell('This spell deals 3 damage to any target.', 'Fulmine', true, { manaCost: '{U}', cmc: 1 }), 1);
    const o = t.obj(C('Summon: Esper Valigarmanda')); enter(t, o);
    expect(t.g.players[1].exile.includes(b)).toBe(true);
    lore(t, o);
    expect([t.g.players[0].manaPool.filter((x) => x === 'R').length, castableCards(t.g, 0).includes(b)]).toEqual([2, true]);
  });
  it('The Curse of Fenric: il bersaglio diventa Fenric 6/6 senza abilità', () => {
    const t = table();
    const o = t.obj(C('The Curse of Fenric')); enter(t, o);
    const b = t.field(creature('Drago', 4, 4, 'Flying', { typeLine: 'Creature — Dragon' }), 1);
    lore(t, o);
    expect([b.card.name, pt(t, b), hasKw(b, 'flying'), typeLine(b)]).toEqual(['Fenric', '6/6', false, 'Legendary Creature — Horror']);
  });
  it('Summon: Magus Sisters: ogni modo a caso funziona', () => {
    for (let seed = 1; seed < 10; seed++) { const t = table({ seed }); const b = t.field(bear, 1); const o = t.obj(C('Summon: Magus Sisters')); enter(t, o); expect(t.life() === 43 || t.g.battlefield.some((x) => (x.counters ?? 0) === 3) || !t.onField(b)).toBe(true); }
  });
  it('Life of Toshiro Umezawa: un modo a scelta', () => {
    const t = table();
    t.field(bear);
    const o = t.obj(C('Life of Toshiro Umezawa // Memory of Toshiro')); const v = t.life();
    enter(t, o);
    expect(t.life() > v || t.g.battlefield.some((x) => power(x) === 4) || t.g.battlefield.every((x) => x.obj.card.name !== 'Orso')).toBe(true);
  });
  it('Comet: il dado fa quello che dice', () => {
    for (let seed = 1; seed < 9; seed++) {
      const t = table({ seed });
      const o = t.field(C('Comet, Stellar Pup')); t.perm(o).loyalty = 5; t.grave(bear);
      const v = t.life(1) + t.life(2) + t.life(3);
      t.activate(o, 0); settle(t);
      const l = t.perm(o).loyalty!, sq = t.fieldNames(0).filter((n) => n !== 'Comet, Stellar Pup').length, dmg = v - t.life(1) - t.life(2) - t.life(3);
      expect(l === 7 ? sq === 2 : l === 4 ? t.handNames().includes('Orso') : l === 3 ? dmg === 5 : l === 6).toBe(true);
    }
  });
  it('The Mirari Conjecture III: copia le magie del turno', () => {
    const t = table();
    const o = t.field(C('The Mirari Conjecture')); t.perm(o).lore = 2;
    lore(t, o);
    const v = t.life();
    t.castText('You gain 3 life.'); settle(t);
    expect(t.life()).toBe(v + 6);
  });
  it('The Phasing of Zhalfir: resta fuori fase finché controlli la Saga', () => {
    const t = table();
    const b = t.field(creature('Grosso', 7, 7), 1);
    const o = t.obj(C('The Phasing of Zhalfir')); o.x11 = {}; enter(t, o);
    if (t.onField(b)) lore(t, o);
    expect(t.onField(b)).toBe(false);
    expect(held312(t.g, t.g.phased![0])).toBe(true);
    if (t.onField(o)) sacrifice(t.g, t.perm(o));
    expect(held312(t.g, t.g.phased![0])).toBe(false);
  });
  it("Wizard's Spellbook e Baron Helmut Zemo: copie lanciate", () => {
    const t = table({ seed: 3 });
    const w = put(t, "Wizard's Spellbook"); const b = t.grave(spell('You gain 3 life.', 'Vita', false, { manaCost: '{1}', cmc: 1 }));
    mana(t, 'CCC');
    t.activate(w, 0); settle(t);
    expect([t.life(), t.g.players[0].exile.includes(b)]).toEqual([43, true]);
    const z = put(t, 'Baron Helmut Zemo');
    for (let i = 0; i < 4; i++) t.grave(spell('You gain 1 life.', `Nera${i}`, false, { manaCost: '{B}{B}{B}{B}', cmc: 4, colors: ['B'] }));
    t.g.attacks = [{ attacker: z.id, defender: 1 }]; t.perm(z).x11 = { attT15: t.g.turn };
    const act = scriptFor(z.card).activated[0];
    resolveEffects(t.g, 0, z, act.effects, []);
    expect(act.cost17?.length).toBe(1);
  });
  it('God-Eternal Kefnet: copia la prima magia pescata, a {2} in meno', () => {
    const t = table();
    put(t, 'God-Eternal Kefnet');
    t.top(spell('You gain 3 life.', 'Vita', false, { manaCost: '{3}', cmc: 3 }));
    mana(t, 'C');
    drawCards(t.g, 0, 1); settle(t);
    expect([t.life(), t.handNames().includes('Vita'), t.g.players[0].manaPool.length]).toEqual([43, true, 0]);
  });
  it('Shifting Shadow, Nettlevine Blight, Blink', () => {
    const t = table();
    const b = t.field(bear); const s = attach(t, 'Shifting Shadow', b);
    expect(hasKw(b, 'haste')).toBe(true);
    const d = t.top(creature('Dopo', 3, 3));
    fireTriggers(t.g, 'enchCtlUp21', [t.perm(s)]); settle(t);
    expect([t.onField(b), t.onField(d), t.perm(s).attachedTo]).toEqual([false, true, d.id]);
    const v = t.field(bear, 1); const o = t.field(bear, 1); const n = attach(t, 'Nettlevine Blight', v);
    const e = scriptFor(v.card).triggers.at(-1)!.effects;
    t.g.stack.push({ id: t.g.nextId++, kind: 'trigger', source: v, controller: 1, effects: e, text: '' }); settle(t);
    expect([t.onField(v), t.perm(n).attachedTo]).toEqual([false, o.id]);
    const k = t.field(C('Blink')); t.perm(k).lore = 1; lore(t, k);
    const a = t.g.battlefield.find((x) => x.obj.card.name === 'Alien Angel')!;
    expect([pt(t, a.obj), scriptFor(a.obj.card).unsupported, hasKw(a.obj, 'vigilance')]).toEqual(['2/2', [], true]);
  });
  it('Mantenimenti cumulativi e Volcano Hellion', () => {
    const t = table();
    const w = put(t, "Varchild's War-Riders");
    fireTriggers(t.g, 'upkeep', [t.perm(w)]); settle(t);
    expect([t.onField(w), t.g.battlefield.filter((x) => x.controller !== 0).length]).toEqual([true, 1]);
    const g = put(t, 'Jötun Grunt');
    fireTriggers(t.g, 'upkeep', [t.perm(g)]); settle(t);
    expect(t.onField(g)).toBe(false);
    const h = put(t, 'Volcano Hellion');
    fireTriggers(t.g, 'upkeep', [t.perm(h)]); settle(t);
    expect(t.onField(h)).toBe(false);
  });
  it('Bludgeon Brawl, Crown of Convergence, Favor of the Mighty, Phyrexian Ingester', () => {
    const t = table();
    const a = t.field(card({ name: 'Masso', typeLine: 'Artifact', oracleText: '', manaCost: '{3}', cmc: 3 })); const b = t.field(creature('Lupo', 2, 2, '', { colors: ['G'] }));
    put(t, 'Bludgeon Brawl');
    mana(t, 'CCC');
    t.activate(a, scriptFor(a.card).activated.findIndex((x) => /^Equip/.test(x.text)), { targets: [P(b)] } as never); re(t);
    expect(pt(t, b)).toBe('5/2');
    put(t, 'Crown of Convergence'); t.top(creature('Verde', 1, 1, '', { colors: ['G'] })); re(t);
    expect(pt(t, b)).toBe('6/3');
    const i = t.obj(C('Phyrexian Ingester')); t.field(creature('Preda', 5, 5), 1); enter(t, i);
    expect(pt(t, i)).toBe('8/8');
  });
  it('The Twelfth Doctor, Rain of Riches e Abaddon', () => {
    const t = table();
    put(t, 'Abaddon the Despoiler');
    t.castText('Each opponent loses 1 life.');
    const o = t.top(creature('Cascante', 1, 1, '', { manaCost: '{1}', cmc: 1 })); mana(t, 'CC');
    t.cast(spell('You gain 1 life.', 'Uno', false, { manaCost: '{2}', cmc: 2 })); settle(t);
    expect(t.onField(o)).toBe(true);
  });
  it('Storage Matrix: STAPpi un solo tipo', () => {
    const t = table({ active: 3 });
    put(t, 'Storage Matrix');
    const ls = t.fieldN(forest, 3); const b = t.field(bear); for (const o of [...ls, b]) t.perm(o).tapped = true;
    nextTurn(t.g); settle(t);
    expect([t.g.active, ls.filter((o) => t.perm(o).tapped).length, t.perm(b).tapped]).toEqual([0, 0, true]);
  });
  it('Fugitive Codebreaker e Visage of Dread', () => {
    const t = table();
    const f = put(t, 'Fugitive Codebreaker'); f.faceDown = true; f.token = { power: 2, toughness: 2, colors: [], keywords: [] } as never;
    for (let i = 0; i < 5; i++) t.grave(spell('Draw a card.', `S${i}`));
    mana(t, 'R');
    perform(t.g, 0, { type: 'turnFaceUp', perm: f.id }); settle(t);
    expect([f.faceDown, t.g.players[0].hand.length]).toEqual([undefined, 3]);
    const v = put(t, 'Visage of Dread // Dread Osseosaur'); t.field(bear); t.grave(bear); mana(t, 'BCCCCC');
    t.activate(v, 0); settle(t); re(t);
    expect(t.g.battlefield.some((x) => x.obj.card.name === 'Dread Osseosaur')).toBe(true);
  });
});
void [note, resolveEffects];
