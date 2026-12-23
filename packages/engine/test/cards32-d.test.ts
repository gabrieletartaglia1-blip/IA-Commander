import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { activatableAbilities, decide, canBlock, hasKw, isCreature, perform, power, scriptFor, toughness, type CardObject } from '../src/index.ts';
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
});
