import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { activatableAbilities, decide, canBlock, hasKw, isCreature, perform, power, scriptFor, toughness, type CardObject } from '../src/index.ts';
import { createGame, refreshAttachments } from '../src/game.ts';
import { D32 } from '../src/mechanics/w32-d-hook.ts';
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
/** L'indice dell'opzione che contiene `x` nella scelta in cima. */
const idxOpt = (t: Table, x: string) => { const c = t.choice() as { options?: string[] } | undefined; const i = c?.options?.findIndex((o) => o.includes(x)) ?? -1; expect(i).toBeGreaterThanOrEqual(0); return i; };
const log32 = (t: Table) => t.g.log.map((l) => l.text);
/** Va avanti (decide l'IA per tutti) finché `ok`. */
const finoA = (t: Table, ok: () => boolean, max = 200) => { for (let i = 0; i < max && !ok(); i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); expect(ok()).toBe(true); };
/** Comincia il turno di un giocatore (mantenimento compreso). */
const turnoDi = (t: Table, p: number) => { t.g.active = (p + 3) % 4; t.g.step = 'main2'; t.g.waitingFor = t.g.active; t.act({ type: 'endTurn' }); t.resolve(); };
const attach = (t: Table, e: CardObject, x: CardObject) => { t.perm(e).attachedTo = x.id; refreshAttachments(t.g); };
void [bersaglio, spell, table, canBlock, hasKw, isCreature, creature, PT];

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

  // ————— copie —————

  cardTest('Vesuvan Shapeshifter', 'entra come copia, si gira a faccia in giù e poi di nuovo in su come altra copia', (t) => {
    const a = t.field(creature('Gigante', 6, 6), 1), b = t.field(creature('Drago', 5, 5, 'Flying'), 2);
    mana(t, 'UUUUU');
    const v = t.cast(K('Vesuvan Shapeshifter'));
    t.pickId('clone', a.id);
    expect(PT(t, v)).toBe('6/6');
    expect(t.perm(v).obj.card.name).toBe('Gigante');
    // Al mantenimento si gira a faccia in giù.
    turnoDi(t, 0);
    expect(t.choice()).toBeDefined();
    t.pick([0]);
    expect(t.perm(v).obj.faceDown).toBe(true);
    expect(PT(t, v)).toBe('2/2');
    expect(t.perm(v).obj.card.name).toBe('Vesuvan Shapeshifter');
    mana(t, 'UU');
    t.act({ type: 'turnFaceUp', perm: v.id });
    t.pickId('vesu32', b.id);
    expect(PT(t, v)).toBe('5/5');
    expect(hasKw(t.perm(v).obj, 'flying')).toBe(true);
    expect(t.g.players[0].manaPool).toHaveLength(0);
    // Quando lascia il campo torna sé stesso.
    t.castText('Destroy target creature.', [bersaglio(v)]);
    expect(t.graveNames()).toContain('Vesuvan Shapeshifter');
  }, { human: true });
  cardTest('Vesuvan Shapeshifter', "l'IA girandolo copia la creatura migliore", (t) => {
    const v = t.field(K('Vesuvan Shapeshifter'));
    t.perm(v).obj.faceDown = true; t.perm(v).obj.token = { power: 2, toughness: 2, colors: [], keywords: [] };
    t.field(creature('Gigante', 6, 6), 1);
    mana(t, 'UU');
    t.act({ type: 'turnFaceUp', perm: v.id });
    expect(PT(t, v)).toBe('6/6');
  });

  cardTest('Ob Nixilis, the Adversary', 'Casualty X: la copia non è leggendaria ed entra con lealtà X', (t) => {
    const v = t.field(creature('Bestia', 5, 1));
    mana(t, 'BRR');
    const o = t.cast(K('Ob Nixilis, the Adversary'), { casualty: v.id });
    const l = t.g.battlefield.filter((x) => x.obj.card.name === o.card.name);
    expect(l).toHaveLength(2);
    expect(t.perm(o).loyalty).toBe(3);
    const c = l.find((x) => x.obj !== t.perm(o).obj)!;
    expect(c.loyalty).toBe(5);
    expect(c.obj.card.typeLine).not.toContain('Legendary');
    expect(t.onField(v)).toBe(false);
  });

  cardTest("Aurelia's Vindicator", 'girata pagando X esilia fino a X creature, che tornano in mano quando se ne va', (t) => {
    const v = t.field(K("Aurelia's Vindicator"));
    t.perm(v).obj.faceDown = true; t.perm(v).obj.token = { power: 2, toughness: 2, colors: [], keywords: [] };
    const a = t.field(creature('Gigante', 6, 6), 1), b = t.grave(creature('Zombi', 3, 3), 2);
    t.field(creature('Altro', 1, 1), 1);
    mana(t, 'WWWWWW');
    t.act({ type: 'turnFaceUp', perm: v.id });
    t.pick([2]);
    t.pick([0, idxOpt(t, 'Zombi')]);
    expect(t.exileNames(1)).toEqual(['Gigante']);
    expect(t.exileNames(2)).toEqual(['Zombi']);
    expect(PT(t, v)).toBe('4/4');
    t.castText('Destroy target creature.', [bersaglio(v)]);
    expect(t.handNames(1)).toEqual(['Gigante']);
    expect(t.handNames(2)).toEqual(['Zombi']);
    void [a, b];
  }, { human: true });

  cardTest('Infinite Reflection', 'le altre creature diventano copie, e quelle che entrano dopo pure', (t) => {
    const g = t.field(creature('Gigante', 6, 6)), o = t.field(creature('Orso', 2, 2)), nem = t.field(creature('Nemico', 1, 1), 1);
    mana(t, 'UUUUUU');
    t.cast(K('Infinite Reflection'), { targets: [bersaglio(g)] });
    expect(PT(t, o)).toBe('6/6');
    expect(PT(t, nem)).toBe('1/1');
    const n = t.cast(creature('Topo', 1, 1));
    expect(PT(t, n)).toBe('6/6');
    t.castText('Create a 1/1 red Goblin creature token.');
    expect(power(t.tokens()[0])).toBe(1);
    t.castText('Destroy target creature.', [bersaglio(n)]);
    expect(t.graveNames()).toContain('Topo');
  });

  cardTest('Saproling Burst', 'quando lascia il campo distrugge le sue pedine e solo quelle', (t) => {
    mana(t, 'GGGGG');
    const b = t.cast(K('Saproling Burst'));
    t.activate(b, 0); t.activate(b, 0);
    const l = t.g.battlefield.filter((x) => x.obj.card.name === 'Saproling');
    expect(l).toHaveLength(2);
    expect(l.map((x) => `${power(x)}/${toughness(x)}`)).toEqual(['5/5', '5/5']);
    t.castText('Create a 1/1 red Goblin creature token.');
    t.castText('Creatures you control get +3/+3 until end of turn.');
    t.castText('Destroy target enchantment.', [bersaglio(b)]);
    expect(t.g.battlefield.map((x) => x.obj.card.name)).toEqual(['Goblin (pedina)']);
  });

  cardTest('Miss Highwater', 'chi firma pesca sette; se perde, il diavolo copia artefatti e creature', (t) => {
    const m = t.field(K('Miss Highwater'));
    t.field(creature('Gigante', 6, 6), 1); t.field(card({ name: 'Anello', typeLine: 'Artifact', oracleText: '' }), 1); t.field(LAND, 1);
    t.hand(LAND, 1);
    attacca(t, m);
    finoA(t, () => !t.g.attacks.length && !t.g.stack.length);
    expect(t.life(1)).toBe(35);
    expect(t.handNames(1)).toHaveLength(7);
    expect(t.graveNames(1)).toEqual(['Terra']);
    t.castText('Target player loses 60 life.', [bersaglio(1)]);
    expect(t.g.players[1].lost).toBe(true);
    expect(t.fieldNames(0).sort()).toEqual(['Anello', 'Gigante', 'Miss Highwater']);
  });

  cardTest('The Celestial Toymaker', 'mucchi: il difensore sceglie, e a fine turno gli avversari perdono 2', (t) => {
    const m = t.field(K('The Celestial Toymaker'));
    t.top(creature('C', 1, 1)); t.top(creature('B', 1, 1)); t.top(creature('A', 1, 1));
    attacca(t, m);
    t.pick([idxOpt(t, 'A')]);
    // Il difensore (IA) lascia la carta coperta e fa esiliare le due scoperte.
    expect(t.handNames()).toEqual(['A']);
    expect(t.exileNames().sort()).toEqual(['B', 'C']);
    finoA(t, () => t.g.active !== 0);
    expect(t.life(2)).toBe(38);
    expect(t.life(3)).toBe(38);
  }, { human: true });

  cardTest('Mirror-Shield Hoplite', 'copia la prima abilità Backup che bersaglia una tua creatura', (t) => {
    const h = t.field(K('Mirror-Shield Hoplite')), x = t.field(creature('Orso', 2, 2));
    const b = creature('Aiuto', 1, 1, "Backup 1 (When this creature enters, put a +1/+1 counter on target creature. If that's another creature, it gains the following abilities until end of turn.)\nFlying\nWhenever this creature attacks, you gain 2 life.");
    expect(scriptFor(b).unsupported).toEqual([]);
    const y = t.cast(b, { noResolve: true });
    perform(t.g, 0, { type: 'resolve' });
    perform(t.g, 0, { type: 'resolve', targets: [bersaglio(x)] });
    expect(PT(t, x)).toBe('3/3');
    expect(hasKw(t.perm(x).obj, 'flying')).toBe(true);
    // La copia: l'umano sceglie un altro bersaglio.
    expect(t.g.stack.at(-1)!.source.card.name).toBe('Mirror-Shield Hoplite');
    perform(t.g, 0, { type: 'resolve' });
    expect(t.g.stack.at(-1)!.text).toMatch(/^Backup 1/);
    risolvi(t, h);
    expect(t.g.stack).toHaveLength(0);
    expect(PT(t, h)).toBe('3/3');
    expect(hasKw(t.perm(h).obj, 'flying')).toBe(true);
    const l = t.life();
    attacca(t, x);
    expect(t.life()).toBe(l + 2);
    void y;
  }, { human: true });

  // ————— dadi —————

  cardTest('Monitor Monitor', "ritira una volta per turno pagando {1}", (t) => {
    t.field(K('Monitor Monitor'));
    for (let i = 0; i < 40; i++) {
      t.g.turn++;
      mana(t, 'UU');
      t.castText('Roll a six-sided die. You gain life equal to the result.');
      const n = 2 - t.g.players[0].manaPool.length;
      expect(n).toBeLessThanOrEqual(1);
      const r = log32(t).filter((x) => x.includes('ritira il dado'));
      if (r.length) { expect(n).toBe(1); expect(Number(/\((\d)/.exec(r[0])![1])).toBeLessThanOrEqual(3); return; }
      expect(n).toBe(0);
      t.g.players[0].manaPool = [];
    }
    throw new Error('mai ritirato');
  });
  cardTest('Monitor Monitor', "l'umano sceglie quando ritirare", (t) => {
    mana(t, 'UUUU');
    const m = t.cast(K('Monitor Monitor'));
    for (let i = 0; i < 4 && t.g.stack.length; i++) if (t.choice()) t.pick([4]); else t.resolve();
    expect(t.perm(m).x11?.pref31).toBe(4);
    mana(t, 'U');
    t.castText('Roll a six-sided die. You gain life equal to the result.');
    expect(log32(t).some((x) => x.includes('ritira il dado'))).toBe(true);
  }, { human: true });

  cardTest('Bamboozling Beeble', 'il prossimo tiro del bersaglio ha un dado in più e se ne ignora uno', (t) => {
    const b = t.field(K('Bamboozling Beeble'));
    mana(t, 'U');
    t.activate(b, 0, { targets: [bersaglio(0)] });
    t.pick([1]);
    t.castText('Roll a six-sided die. You gain life equal to the result.');
    const [r] = log32(t).filter((x) => x.includes('un dado in più'));
    const m = /\((\d) e (\d)\)/.exec(r)!;
    expect(t.life()).toBe(40 + Math.min(Number(m[1]), Number(m[2])));
    t.castText('Roll a six-sided die. You gain life equal to the result.');
    expect(log32(t).filter((x) => x.includes('un dado in più'))).toHaveLength(1);
  }, { human: true });

  // ————— testi e nomi cambiati —————

  cardTest('Swirl the Mists', 'tutte le parole di colore diventano quella scelta; tolta lei tornano com\'erano', (t) => {
    const crociato = card({ name: 'Crociato', typeLine: 'Enchantment', oracleText: 'White creatures get +1/+1.' });
    const c = t.field(crociato), blu = t.field(creature('Blu', 2, 2, '', { colors: ['U'] })), bianca = t.field(creature('Bianca', 2, 2, '', { colors: ['W'] }));
    refreshAttachments(t.g);
    expect([PT(t, blu), PT(t, bianca)]).toEqual(['2/2', '3/3']);
    mana(t, 'UUUU');
    const w = t.cast(K('Swirl the Mists'));
    if (t.choice()) t.pick([idxOpt(t, 'blu')]);
    expect([PT(t, blu), PT(t, bianca)]).toEqual(['3/3', '2/2']);
    // Anche le magie: "distruggi una creatura nera" ne vuole una blu.
    const m = t.hand(spell('Destroy target black creature.', 'Morte', true));
    refreshAttachments(t.g);
    t.cast(m, { targets: [bersaglio(blu)] });
    expect(t.onField(blu)).toBe(false);
    t.castText('Destroy target enchantment.', [bersaglio(w)]);
    expect(PT(t, bianca)).toBe('3/3');
    expect(t.perm(c).obj.card).toBe(crociato);
  }, { human: true });

  cardTest('Yixlid Jailer', 'niente flashback e niente abilità dal cimitero; gli inneschi di morte restano', (t) => {
    const f = t.grave(spell('You gain 3 life.\nFlashback {0}', 'Ritorno', false, { keywords: ['Flashback'] }));
    expect(scriptFor(f.card).flashback).toBeTruthy();
    const j = t.field(K('Yixlid Jailer'));
    const x = t.field(creature('Martire', 1, 1, 'When this creature dies, you gain 2 life.'));
    refreshAttachments(t.g);
    expect(scriptFor(f.card).flashback).toBeFalsy();
    t.castText('Destroy target creature.', [bersaglio(x)]);
    expect(t.life()).toBe(42);
    expect(x.card.oracleText).toBe('');
    // Fuori dal cimitero riprende il suo testo.
    t.castText('Return target creature card from your graveyard to your hand.', [], { noResolve: true });
    finoA(t, () => !t.g.stack.length, 10);
    refreshAttachments(t.g);
    expect(t.g.players[0].hand.find((o) => o.id === x.id)?.card.oracleText).toMatch(/dies/);
    t.castText('Destroy target creature.', [bersaglio(j)]);
    expect(scriptFor(f.card).flashback).toBeTruthy();
  });

  cardTest("Volrath's Shapeshifter", 'è la creatura in cima al cimitero, e può sempre scartare', (t) => {
    const v = t.field(K("Volrath's Shapeshifter"));
    refreshAttachments(t.g);
    expect(PT(t, v)).toBe('0/1');
    t.hand(creature('Drago', 5, 5, 'Flying', { keywords: ['Flying'] }));
    mana(t, 'UU');
    t.activate(v, idx(t, v, 'Discard a card'));
    expect(t.perm(v).obj.card.name).toBe('Drago');
    expect(PT(t, v)).toBe('5/5');
    expect(hasKw(t.perm(v).obj, 'flying')).toBe(true);
    // Un'altra carta sopra: torna se stesso.
    t.hand(LAND);
    mana(t, 'UU');
    t.activate(v, idx(t, v, 'Discard a card'));
    expect(t.graveNames()).toEqual(['Drago', 'Terra']);
    expect(PT(t, v)).toBe('0/1');
    t.g.players[0].graveyard.pop();
    refreshAttachments(t.g);
    expect(PT(t, v)).toBe('5/5');
    t.castText('Destroy target creature.', [bersaglio(v)]);
    expect(t.graveNames().slice(0, 2)).toEqual(['Drago', "Volrath's Shapeshifter"]);
  });

  cardTest('Psychic Paper', "l'equipaggiata prende nome e tipo scelti, sorvegliare {1} e non si blocca", (t) => {
    const p = t.field(K('Psychic Paper')), x = t.field(creature('Orso', 2, 2)), y = t.field(creature('Lupo', 3, 3));
    mana(t, 'UU');
    t.activate(p, idx(t, p, 'Equip'), { targets: [bersaglio(x)] });
    const nome = (t.choice() as { options: string[] }).options[idxOpt(t, 'Lupo')];
    t.pick([idxOpt(t, 'Lupo')]);
    t.pick([idxOpt(t, 'Elf')]);
    const o = t.perm(x).obj;
    expect([o.card.name, nome]).toEqual(['Lupo', 'Lupo']);
    expect(o.card.typeLine).toMatch(/^Creature — (Elf|.*Elf.*)$/);
    expect(o.card.typeLine).not.toContain('Bear');
    const b = t.field(creature('Muro', 0, 5), 1);
    expect(canBlock(t.perm(b), t.perm(x), t.g)).toBe(false);
    // Spostata: la prima torna se stessa e si sceglie di nuovo.
    mana(t, 'UU');
    t.activate(p, idx(t, p, 'Equip'), { targets: [bersaglio(y)] });
    expect(t.perm(x).obj.card.name).toBe('Orso');
    t.pick([idxOpt(t, 'Orso')]);
    t.pick([0]);
    expect(t.perm(y).obj.card.name).toBe('Orso');
  }, { human: true });

  cardTest('Spy Kit', '+1/+1 e tutti i nomi delle creature non leggendarie', (t) => {
    const k = t.field(K('Spy Kit')), x = t.field(creature('Orso', 2, 2)), y = t.field(creature('Lupo', 3, 3));
    attach(t, k, x);
    expect(PT(t, x)).toBe('3/3');
    t.castText('Destroy target creature and all other creatures with the same name as that creature.', [bersaglio(y)]);
    expect(t.onField(x)).toBe(false);
  });
  cardTest('Spy Kit', 'ha anche il nome "Lupo" per chi lo cerca', (t) => {
    t.field(creature('Lupo', 3, 3));
    const k = t.field(K('Spy Kit')), x = t.field(creature('Orso', 2, 2));
    t.field(card({ name: 'Branco', typeLine: 'Enchantment', oracleText: 'Creatures you control named Lupo get +2/+2.' }));
    refreshAttachments(t.g);
    expect(PT(t, x)).toBe('2/2');
    attach(t, k, x);
    expect(PT(t, x)).toBe('5/5');
    t.castText('Destroy target artifact.', [bersaglio(k)]);
    expect(PT(t, x)).toBe('2/2');
  });

  cardTest('Balduvian Shaman', "cambia una parola di colore e dà mantenimento cumulativo", (t) => {
    const s = t.field(K('Balduvian Shaman')), nera = t.field(creature('Nera', 2, 2, '', { colors: ['B'] })), rossa = t.field(creature('Rossa', 2, 2, '', { colors: ['R'] }));
    const e = t.field(card({ name: 'Stendardo', typeLine: 'Enchantment', oracleText: 'Black creatures get +1/+1.', colors: ['W'] }));
    refreshAttachments(t.g);
    expect([PT(t, nera), PT(t, rossa)]).toEqual(['3/3', '2/2']);
    perform(t.g, 0, { type: 'activate', perm: s.id, ability: 0, targets: [bersaglio(e)] });
    for (let i = 0; i < 4 && t.g.stack.length; i++) { const c = t.choice() as { options?: string[] } | undefined; if (c) t.pick([c.options!.includes('rosso') ? c.options!.indexOf('rosso') : 0]); else t.resolve(); }
    expect([PT(t, nera), PT(t, rossa)]).toEqual(['2/2', '3/3']);
    expect(t.perm(e).obj.card.oracleText).toContain('Cumulative upkeep {1}');
    // Non può più essere bersaglio: ha già il mantenimento cumulativo.
    t.perm(s).tapped = false;
    expect(() => { perform(t.g, 0, { type: 'activate', perm: s.id, ability: 0, targets: [bersaglio(e)] }); }).toThrow();
    // Senza pagare, al mantenimento si sacrifica.
    t.g.players[0].isHuman = false;
    turnoDi(t, 0);
    expect(t.onField(e)).toBe(false);
  }, { human: true });

  cardTest('City in a Bottle', 'i permanenti di Arabian Nights si sacrificano e le carte non si giocano', (t) => {
    const a = t.field(card({ name: 'Juzám Djinn', typeLine: 'Creature — Djinn', oracleText: '', power: '5', toughness: '5' }), 1), b = t.field(creature('Orso'), 1);
    const c = t.field(card({ name: 'City of Brass', typeLine: 'Land', oracleText: '' }));
    const orco = t.hand(creature('Kird Ape', 1, 1)), des = t.hand(card({ name: 'Desert', typeLine: 'Land — Desert', oracleText: '' }));
    mana(t, 'RR');
    t.cast(K('City in a Bottle'));
    t.resolve();
    expect([a, b, c].map((o) => t.onField(o))).toEqual([false, true, false]);
    expect(t.fieldNames()).toContain('City in a Bottle');
    expect(() => t.cast(orco)).toThrow();
    expect(() => t.act({ type: 'playLand', card: des.id })).toThrow();
  });

  cardTest('Lightning Storm', 'ogni terra scartata aggiunge due danni e può cambiare bersaglio', (t) => {
    mana(t, 'RRR');
    const l = t.hand(LAND);
    t.cast(K('Lightning Storm'), { targets: [bersaglio(1)], noResolve: true });
    t.act({ type: 'channel', card: l.id }, 0);
    expect(t.graveNames()).toEqual(['Terra']);
    perform(t.g, 0, { type: 'resolve' });
    t.pick([idxOpt(t, 'G2')]);
    if (t.g.stack.length) t.resolve();
    expect([t.life(1), t.life(2)]).toEqual([40, 35]);
  }, { human: true });
  cardTest('Lightning Storm', "l'IA colpita scarta una terra e la rimanda indietro", (t) => {
    mana(t, 'RRR');
    t.hand(LAND, 1);
    t.cast(K('Lightning Storm'), { targets: [bersaglio(1)], noResolve: true });
    finoA(t, () => !t.g.stack.length, 40);
    expect(t.graveNames(1)).toEqual(['Terra']);
    expect([t.life(0), t.life(1)]).toEqual([35, 40]);
  });
  cardTest('Lightning Storm', 'senza la magia sulla pila la terra non si scarta', (t) => {
    const l = t.hand(LAND);
    t.field(K('Yixlid Jailer'));
    expect(() => t.act({ type: 'channel', card: l.id }, 0)).toThrow();
  });

  // ————— Attrazioni —————

  const visita = (t: Table, n: number, p = 0) => { D32.visit!(t.g, p, n); refreshAttachments(t.g); if (t.g.stack.length === 0) return; t.resolve(); };

  cardTest('Balloon Stand', 'il mazzo Attrazioni è a parte; si apre e si visita', (t) => {
    const att = [K('Balloon Stand'), K('Ferris Wheel')];
    const forest = t.g.players[0].library[0].card;
    const g = createGame([0, 1, 2, 3].map((i) => ({ name: `G${i}`, isHuman: false, commanders: [t.g.players[i].commandZone[0].card], cards: [...Array.from({ length: 40 }, () => forest), ...(i ? [] : att)] })), 7);
    const tutte = () => [...g.players[0].library, ...g.players[0].hand].map((o) => o.card.name);
    expect(tutte().filter((n) => n !== 'Forest')).toEqual([]);
    g.active = g.waitingFor = 0; g.step = 'main1'; g.players[0].hand = [];
    t = Object.assign(Object.create(Object.getPrototypeOf(t)), { g }) as Table;
    t.castText('Open an Attraction.');
    t.castText('Open an Attraction.');
    expect(t.fieldNames(0).sort()).toEqual(['Balloon Stand', 'Ferris Wheel']);
    t.castText('Open an Attraction.');
    expect(t.fieldNames(0)).toHaveLength(2);
    t.castText('Destroy target artifact.', [bersaglio(g.battlefield.find((x) => x.obj.card.name === 'Balloon Stand')!.obj)]);
    expect(t.graveNames()).not.toContain('Balloon Stand');
  });
  cardTest('Balloon Stand', 'crea un Palloncino, o lo sacrifica per dare volare', (t) => {
    t.field(K('Balloon Stand'));
    const x = t.field(creature('Orso'));
    const passi = (...n: ((t: Table) => number)[]) => { visita(t, 6); for (const f of n) { expect(t.choice()).toBeTruthy(); t.pick([f(t)]); } };
    visita(t, 1);
    expect(t.g.stack).toHaveLength(0);
    passi(() => 0);
    expect(t.tokens()).toHaveLength(1);
    expect(hasKw(t.tokens()[0].obj, 'flying')).toBe(true);
    passi((u) => idxOpt(u, 'Sacrifica'));
    for (let i = 0; i < 3 && t.choice(); i++) { const c = t.choice() as { ids?: number[] }; t.pick([Math.max(0, c.ids?.indexOf(x.id) ?? 0)]); }
    expect(t.tokens()).toHaveLength(0);
    expect(hasKw(t.perm(x).obj, 'flying')).toBe(true);
  }, { human: true });
  cardTest('Balloon Stand', "a inizio prima fase principale si tira per visitare", (t) => {
    t.field(K('Balloon Stand'));
    for (let i = 0; i < 30 && !t.tokens().length; i++) { t.g.active = 3; t.g.step = 'main2'; t.g.waitingFor = 3; t.act({ type: 'endTurn' }); finoA(t, () => t.g.step === 'main1' && t.g.active === 0 && !t.g.stack.length); }
    expect(t.tokens().length).toBeGreaterThan(0);
    expect(log32(t).some((x) => x.includes('visita Balloon Stand'))).toBe(true);
  });

  cardTest('Pick-a-Beeble', 'segnalini fortuna, Tesori e premio a sei', (t) => {
    const b = t.field(K('Pick-a-Beeble'));
    const tesori = () => t.fieldNames(0).filter((n) => n.startsWith('Tesoro')).length;
    t.g.players[0].x11 = { attr32: [t.obj(K('Ferris Wheel'))] } as never;
    for (let i = 1; i <= 6; i++) {
      visita(t, 6);
      if (!t.onField(b)) { expect(tesori()).toBe(i + 2); expect(t.fieldNames(0)).toContain('Ferris Wheel'); expect(t.graveNames()).not.toContain('Pick-a-Beeble'); return; }
      expect(tesori()).toBe(i);
    }
    throw new Error('premio mai vinto');
  });

  cardTest('Ferris Wheel', 'la creatura resta fuori fase finché non tiri 3 o meno; poi non risale', (t) => {
    const w = t.field(K('Ferris Wheel')), x = t.field(creature('Mostro', 6, 6), 1);
    visita(t, 6);
    expect(t.onField(x)).toBe(false);
    turnoDi(t, 1);
    expect(t.onField(x)).toBe(false);
    D32.visit!(t.g, 1, 2);
    expect(t.onField(x)).toBe(false);
    t.castText('Destroy target artifact.', [bersaglio(w)], { by: t.g.waitingFor });
    D32.visit!(t.g, 0, 3);
    expect(t.onField(x)).toBe(true);
    // La stessa ruota non la può più prendere.
    t.g.battlefield.push({ obj: w, controller: 0, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false });
    visita(t, 5);
    expect(t.onField(x)).toBe(true);
  });
});
