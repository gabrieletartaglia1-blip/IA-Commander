import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { activatableAbilities, decide, canBlock, isCreature, perform, power, scriptFor, toughness, type CardObject } from '../src/index.ts';
import { refreshAttachments } from '../src/game.ts';
import { card, cardTest, creature, LAND, spell, type Table, table } from './harness.ts';
import { CARTE, K } from './cards32-d.data.ts';

/** Mana in riserva per un giocatore. */
const mana = (t: Table, s: string, p = 0) => t.g.players[p].manaPool.push(...([...s] as 'R'[]));
/** L'indice dell'abilità attivabile il cui testo contiene `s`. */
const idx = (t: Table, o: CardObject, s: string) => { const a = activatableAbilities(t.g, t.perm(o).controller, t.perm(o)).find((x) => x.ability.text.includes(s)); if (!a) throw new Error(`Abilità non attivabile: ${s}`); return a.index; };
const face = (c: Card, i: number): Card => ({ ...c, ...c.faces![i], id: `${c.id}:${i}`, faces: undefined, layout: 'normal' }) as Card;
const PT = (t: Table, o: CardObject) => `${power(t.perm(o))}/${toughness(t.perm(o))}`;
const bersaglio = (o: CardObject | number) => (typeof o === 'number' ? { kind: 'player' as const, id: o } : { kind: 'perm' as const, id: o.id });
/** Attacca il giocatore 1 con queste creature e risolve gli inneschi. */
const attacca = (t: Table, ...xs: CardObject[]) => { const p = t.g.active; t.act({ type: 'goToCombat' }); t.resolve(); t.act({ type: 'declareAttackers', attacks: xs.map((x) => ({ attacker: x.id, defender: p === 1 ? 0 : 1 })) }); t.resolve(); };
/** L'umano risolve l'abilità in cima con questi bersagli. */
const risolvi = (t: Table, ...xs: (CardObject | number)[]) => { perform(t.g, 0, { type: 'resolve', targets: xs.map(bersaglio) }); t.resolve(); };
const attach = (t: Table, e: CardObject, x: CardObject) => { t.perm(e).attachedTo = x.id; refreshAttachments(t.g); };
void [bersaglio, spell, table, canBlock, isCreature, creature, PT];

describe('Ondata 32, gruppo d', () => {
  it('TUTTE le 33 carte (con le loro facce) sono lette per intero', () => {
    const l = CARTE.flatMap((c) => [c, ...(c.faces ?? []).map((_, i) => face(c, i))]);
    expect(CARTE.length).toBe(33);
    expect(l.flatMap((c) => scriptFor(c).unsupported.map((u) => `${c.name}: ${u}`))).toEqual([]);
  });

  cardTest("Toralf's Hammer", 'la creatura equipaggiata lo stacca: 3 danni dal martello, che torna in mano', (t) => {
    const x = t.field(creature('Orso', 2, 2)), h = t.field(face(K('Toralf, God of Fury'), 1));
    attach(t, h, x);
    mana(t, 'RR');
    perform(t.g, 0, { type: 'activate', perm: x.id, ability: idx(t, x, 'TORA32'), targets: [bersaglio(1)] });
    expect(t.perm(h).attachedTo).toBeUndefined();
    t.resolve();
    expect(t.life(1)).toBe(37);
    expect(t.handNames()).toEqual(["Toralf's Hammer"]);
    expect(t.perm(x).tapped).toBe(true);
  });

  cardTest('Avatar Aang', 'ogni dominio fa pescare; con tutti e quattro nel turno si trasforma', (t) => {
    const a = t.field(K('Avatar Aang'));
    t.castText('Earthbend 2.', [bersaglio(t.field(LAND))]);
    expect(t.handNames()).toHaveLength(1);
    const v = t.field(creature('Vittima'), 1);
    t.castText('Airbend target creature.', [bersaglio(v)]);
    expect(t.handNames()).toHaveLength(2);
    mana(t, 'RR');
    const w = t.field(card({ name: 'Onda', typeLine: 'Artifact', oracleText: 'Waterbend {2}: You gain 1 life.' }));
    t.activate(w, 0);
    expect(t.handNames()).toHaveLength(3);
    expect(t.perm(a).obj.card.name).toMatch(/^Avatar Aang/);
    // Attacca: firebending 2.
    attacca(t, a);
    expect(t.handNames()).toHaveLength(4);
    expect(t.perm(a).obj.card.name).toBe('Aang, Master of Elements');
  });

  cardTest('Avatar Aang', 'i domini degli avversari non contano', (t) => {
    t.field(K('Avatar Aang'), 1);
    t.castText('Earthbend 2.', [bersaglio(t.field(LAND))]);
    expect(t.handNames(1)).toHaveLength(0);
  });

  cardTest('The Valeyard', 'un avversario affronta due volte la scelta malvagia', (t) => {
    const s = 'When this creature enters, each opponent faces a villainous choice — That player loses 3 life, or you draw a card.';
    const cast = () => { const l = t.life(1), h = t.handNames().length; t.cast(creature(`Mostro ${t.g.nextId}`, 1, 1, s)); return (l - t.life(1)) / 3 + t.handNames().length - h; };
    expect(scriptFor(creature('Mostro', 1, 1, s)).unsupported).toEqual([]);
    expect(cast()).toBe(1);
    t.field(K('The Valeyard'));
    expect(cast()).toBe(2);
    t.field(K('The Valeyard'), 1);
    expect(cast()).toBe(2);
  });

  cardTest('The Revelations of Ezio', 'capitolo II: ogni Assassino che attacca nel turno riceve un segnalino', (t) => {
    const e = t.field(K('The Revelations of Ezio'));
    const a = t.field(creature('Sicario', 2, 2, '', { typeLine: 'Creature — Human Assassin' })), b = t.field(creature('Orso', 2, 2));
    t.perm(e).lore = 1;
    t.g.active = 3; t.g.step = 'main2'; t.g.waitingFor = 3;
    t.act({ type: 'endTurn' }, 3);
    t.resolve();
    expect(t.g.active).toBe(0);
    expect(t.perm(e).lore).toBe(2);
    attacca(t, a, b);
    expect(PT(t, a)).toBe('3/3');
    expect(PT(t, b)).toBe('2/2');
  });

  cardTest("Wren's Run Hydra", 'rinforzare X: si scarta e mette X segnalini', (t) => {
    const h = t.hand(K("Wren's Run Hydra")), x = t.field(creature('Orso', 2, 2));
    mana(t, 'GGGGG');
    perform(t.g, 0, { type: 'channel', card: h.id });
    perform(t.g, 0, { type: 'resolve', pick: [3] });
    risolvi(t, x);
    expect(t.graveNames()).toEqual(["Wren's Run Hydra"]);
    expect(PT(t, x)).toBe('5/5');
  }, { human: true });

  cardTest('Ob Nixilis of the Black Oath', "l'emblema sacrifica una creatura per vita e carte", (t) => {
    const o = t.field(K('Ob Nixilis of the Black Oath'));
    t.perm(o).loyalty = 8;
    t.activate(o, 2);
    const e = t.g.emblems![0];
    const v = t.field(creature('Bestia', 4, 1));
    mana(t, 'BB');
    perform(t.g, 0, { type: 'activate', perm: (e as unknown as { obj: CardObject }).obj.id, ability: 0, cost17: undefined } as never);
    t.resolve();
    expect(t.onField(v)).toBe(false);
    expect(t.life()).toBe(44);
    expect(t.handNames()).toHaveLength(4);
  });

  cardTest('Dissonant Wave', "neutralizza un'abilità di una fonte che non è una creatura", (t) => {
    const a = t.field(card({ name: 'Bacchetta', typeLine: 'Artifact', oracleText: '{T}: You gain 5 life.' }), 1);
    const b = t.field(creature('Curatore', 1, 1, '{T}: You gain 5 life.'), 1);
    t.g.waitingFor = 1; t.g.active = 1;
    t.activate(b, 0, { noResolve: true });
    t.g.waitingFor = 0;
    const w = face(K('Emerald Dragon'), 1);
    mana(t, 'GGG');
    expect(() => t.cast(w, { targets: [{ kind: 'stack', id: t.g.stack.at(-1)!.id }], noResolve: true })).toThrow();
    t.resolve();
    expect(t.life(1)).toBe(45);
    t.g.waitingFor = 1;
    t.activate(a, 0, { noResolve: true });
    t.g.waitingFor = 0;
    t.cast(t.hand(w), { targets: [{ kind: 'stack', id: t.g.stack.at(-1)!.id }] });
    expect(t.life(1)).toBe(45);
    expect(t.g.stack).toHaveLength(0);
  });

  cardTest('Virtual Assistant', 'solo le magie lanciate con teamwork creano il Robot', (t) => {
    t.field(K('Virtual Assistant'));
    t.field(creature('Aiutante', 3, 3));
    const c = card({ name: 'Insieme', typeLine: 'Sorcery', oracleText: 'Teamwork 3 (As an additional cost to cast this spell, you may tap any number of creatures you control with total power 3 or more.)\nYou gain 1 life. If this spell was cast using teamwork, you gain 3 life instead.' });
    t.cast(c);
    expect(t.tokens()).toHaveLength(0);
    t.cast({ ...c, id: 'Insieme2' }, { kicked: true });
    expect(t.tokens()).toHaveLength(1);
    expect(t.perm(t.tokens()[0].obj).obj.card.typeLine).toContain('Robot Hero');
  });

  cardTest('Done for the Day', 'nella tua sottofase finale scegli {TK} o Tesoro; senza lavoratori niente', (t) => {
    t.field(K('Done for the Day'));
    t.act({ type: 'endTurn' });
    t.resolve();
    expect(t.choice()).toBeUndefined();
  }, { human: true });
  cardTest('Done for the Day', 'con un Robot chiede', (t) => {
    t.field(K('Done for the Day'));
    t.field(creature('Latta', 1, 1, '', { typeLine: 'Artifact Creature — Robot' }));
    t.act({ type: 'endTurn' });
    t.resolve();
    expect(t.choice()).toMatchObject({ options: ['{TK} (un biglietto)', 'Una pedina Tesoro', 'Niente'] });
    t.pick([0]);
    expect(t.g.players[0].x11?.tk31).toBe(1);
  }, { human: true });

  cardTest('Serum Powder', 'al mulligan esilia la mano e ripesca, senza contare come mulligan', (t) => {
    t.g.step = 'mulligan';
    const p = t.g.players[0];
    p.kept = false; p.hand = [];
    const s = t.hand(K('Serum Powder'));
    for (let i = 0; i < 6; i++) t.hand(LAND);
    perform(t.g, 0, { type: 'mulligan', powder32: s.id });
    expect(p.exile).toHaveLength(7);
    expect(p.hand).toHaveLength(7);
    expect(p.mulligans).toBe(0);
    expect(() => perform(t.g, 0, { type: 'mulligan', powder32: s.id })).toThrow();
  });

  cardTest('Serum Powder', "l'IA lo usa prima di fare mulligan", (t) => {
    t.g.step = 'mulligan';
    const p = t.g.players[1];
    p.kept = false; p.hand = [];
    t.hand(K('Serum Powder'), 1);
    for (let i = 0; i < 6; i++) t.hand(creature(), 1);
    t.g.waitingFor = 1;
    expect(decide(t.g, 1)).toMatchObject({ type: 'mulligan', powder32: p.hand[0].id });
  });

  cardTest('Kang the Conqueror', 'turno extra in cui le abilità potenziamento non si attivano', (t) => {
    const k = t.field(K('Kang the Conqueror'));
    const altro = t.field(creature('Eroe', 1, 1, 'Power-up — {1}: You gain 3 life.'));
    mana(t, 'UUUUUUUU');
    t.activate(k, idx(t, k, 'Power-up'));
    expect(PT(t, k)).toBe('5/6');
    mana(t, 'UU');
    idx(t, altro, 'Power-up');
    t.act({ type: 'endTurn' });
    t.resolve();
    expect(t.g.active).toBe(0);
    expect(t.g.turn).toBe(2);
    t.fieldN(LAND, 1); mana(t, 'UU');
    expect(() => idx(t, altro, 'Power-up')).toThrow();
    t.act({ type: 'endTurn' });
    t.resolve();
    expect(t.g.active).toBe(1);
  });

  cardTest('Barbarian Guides', 'passeggiare per terre neve del tipo scelto, poi torna in mano', (t) => {
    const g = t.field(K('Barbarian Guides')), x = t.field(creature('Orso', 2, 2)), b = t.field(creature('Muro', 0, 4), 1);
    const isola = t.field(card({ name: 'Island', typeLine: 'Basic Land — Island', oracleText: '' }), 1);
    mana(t, 'RRR');
    t.activate(g, 0, { targets: [bersaglio(x)] });
    expect(t.choice()).toBeDefined();
    t.pick([1]);
    expect(canBlock(t.perm(b), t.perm(x), t.g)).toBe(true);
    t.perm(isola).obj.card = card({ name: 'Snow-Covered Island', typeLine: 'Basic Snow Land — Island', oracleText: '' });
    expect(canBlock(t.perm(b), t.perm(x), t.g)).toBe(false);
    t.act({ type: 'endTurn' });
    t.resolve();
    expect(t.handNames()).toContain('Orso');
  }, { human: true });
});
