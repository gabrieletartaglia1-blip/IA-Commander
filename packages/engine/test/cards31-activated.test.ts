import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decide, findPerm, hasKw, perform, power, scriptFor, toughness, activatableAbilities, legalTargets, playableLands, graveReturnable, type CardObject, type GameState } from '../src/index.ts';
import { eff30 } from '../src/mechanics/w30-trigother-lib.ts';
import { fuse31 } from '../src/mechanics/w31-activated-meld.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 31, area activated: carte scritte a passi (abilità attivate, planeswalker, fusione, nomi, copertura, turni controllati).

type C = Parameters<typeof scriptFor>[0];
const art = (name: string, oracleText = '', extra = {}) => card({ name, typeLine: 'Artifact', oracleText, ...extra });
const walker = (name: string, oracleText: string, loyalty = 9) => card({ name, typeLine: `Legendary Planeswalker — ${name.split(',')[0]}`, oracleText, loyalty: String(loyalty) } as never);
const rainbow = card({ name: 'Arcobaleno', typeLine: 'Land', oracleText: '{T}: Add one mana of any color.' });
const bear = creature('Orso', 2, 2);
const big = creature('Gigante', 5, 5);
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'] });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const you = (id: number) => ({ kind: 'player' as const, id });
const read = (c: C) => { expect(scriptFor(c).unsupported).toEqual([]); return c; };
const put = (t: Table, c: C, owner = 0, o = {}): CardObject => { const x = t.field(read(c), owner, o); const l = Number((c as { loyalty?: string }).loyalty); if (l) t.perm(x).loyalty = l; return x; };
const mana = (t: Table, n: number, p = 0) => { t.fieldN(rainbow, n, p); };
const step = (g: GameState) => perform(g, g.waitingFor, decide(g, g.waitingFor));
const noCmd = (t: Table) => { for (const p of t.g.players) p.commandZone = []; };
const settle = (t: Table) => { for (let i = 0; i < 80 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
/** Finisce il turno e arriva all'inizio di quello dopo. */
const next = (t: Table) => { const g = t.g, n = g.turn; settle(t); perform(g, g.waitingFor, { type: 'endTurn' }); for (let i = 0; i < 200 && g.turn === n; i++) step(g); settle(t); };
const use = (t: Table, o: CardObject, n = 0, extra = {}) => { t.activate(o, n, { ...extra, noResolve: true } as never); settle(t); };
const pt = (t: Table, o: CardObject) => [power(t.perm(o)), toughness(t.perm(o))];

describe('ondata 31: fusione', () => {
  const gis = creature('Gisela, the Broken Blade', 4, 3, 'Flying, first strike, lifelink\nAt the beginning of your end step, if you both own and control Gisela and a creature named Bruna, the Fading Light, exile them, then meld them into Brisela, Voice of Nightmares.', { typeLine: 'Legendary Creature — Angel Horror' });
  const bru = creature('Bruna, the Fading Light', 5, 7, 'Flying, vigilance', { typeLine: 'Legendary Creature — Angel Horror' });
  cardTest('Gisela, the Broken Blade', 'si fonde con Bruna e le carte tornano separate', (t) => {
    const g = put(t, gis), b = t.field(bru);
    next(t);
    expect(t.fieldNames(0)).toEqual(['Brisela, Voice of Nightmares']);
    const x = t.g.battlefield.find((y) => y.controller === 0)!;
    expect([power(x), toughness(x)]).toEqual([9, 10]);
    expect(t.g.players[0].exile).toHaveLength(0);
    t.g.active = t.g.waitingFor = 0; t.g.step = 'main1';
    t.castText('Destroy target creature.', [perm(x.obj)]);
    settle(t);
    expect(t.graveNames(0).sort()).toEqual(['Bruna, the Fading Light', 'Gisela, the Broken Blade', expect.stringMatching(/^Magia/)].sort());
    void g; void b;
  });
  cardTest('Gisela, the Broken Blade', 'senza Bruna non succede nulla', (t) => { put(t, gis); next(t); expect(t.fieldNames(0)).toEqual(['Gisela, the Broken Blade']); });
  it('le carte fuse si leggono tutte', () => { for (const c of Object.values(fuse31)) expect([c.name, scriptFor(c).unsupported]).toEqual([c.name, []]); });
});

describe('ondata 31: turni controllati', () => {
  const slaver = art('Mindslaver', '{4}, {T}, Sacrifice Mindslaver: You control target player during that player\'s next turn.');
  cardTest('Worst Fears', 'controlla il prossimo turno del bersaglio e si esilia', (t) => {
    t.cast(card({ name: 'Worst Fears', typeLine: 'Sorcery', oracleText: "You control target player during that player's next turn. Exile Worst Fears." }), { targets: [you(1)] });
    t.resolve();
    expect(t.g.players[0].exile.map((o) => o.card.name)).toContain('Worst Fears');
    next(t);
    expect(t.g.log.some((l) => /controlla .* per questo turno/.test(l.text))).toBe(true);
  });
  cardTest('Emrakul, the Promised End', 'dopo il turno controllato il bersaglio ne gioca un altro', (t) => {
    t.cast(creature('Emrakul', 13, 13, "When you cast this spell, you gain control of target opponent during that player's next turn. After that turn, that player takes an extra turn."), { noResolve: true });
    settle(t);
    for (let i = 0; i < 800 && t.g.turn < 6; i++) step(t.g);
    expect(t.g.log.some((l) => /controlla .* per questo turno/.test(l.text))).toBe(true);
    const turni = t.g.log.filter((l) => /^— Turno/.test(l.text)).map((l) => l.text.replace(/— Turno \d+: /, ''));
    expect(turni.some((x, i) => i > 0 && x === turni[i - 1])).toBe(true);
  });
  cardTest('Mindslaver', 'il bersaglio non lancia niente e attacca chi vuole l\'altro', (t) => {
    const m = put(t, slaver);
    mana(t, 4);
    const x = t.field(big, 1);
    t.hand(bear, 1); mana(t, 3, 1);
    use(t, m, 0, { targets: [you(1)] });
    next(t);
    expect(t.g.active).toBe(1);
    const life = [0, 2, 3].map((p) => t.life(p));
    for (let i = 0; i < 60 && t.g.turn === 2; i++) step(t.g);
    expect(t.fieldNames(1)).not.toContain('Orso');
    expect(t.life(0)).toBe(life[0]);
    expect(t.life(2) + t.life(3)).toBeLessThan(life[1] + life[2]);
    expect(t.g.players[1].isHuman).toBe(false);
    void x;
  });
});

describe('ondata 31: nomi di carta', () => {
  cardTest('Conjurer\'s Ban', 'il nome scelto non si può lanciare', (t) => {
    noCmd(t);
    t.field(big, 1);
    t.castText('Choose a card name. Until your next turn, spells with the chosen name can\'t be cast and lands with the chosen name can\'t be played.');
    settle(t);
    const g = t.hand(big); mana(t, 5);
    expect(() => t.cast(g)).toThrow();
  });
  cardTest('Cursed Scroll', 'danno se la carta rivelata ha il nome', (t) => {
    const s = put(t, art('Cursed Scroll', '{3}, {T}: Choose a card name, then reveal a card at random from your hand. If that card has the chosen name, Cursed Scroll deals 2 damage to any target.'));
    mana(t, 3); t.hand(bear);
    use(t, s, 0, { targets: [you(1)] });
    expect(t.life(1)).toBe(38);
  });
  cardTest('Alpine Moon', 'la terra avversaria col nome scelto perde le abilità', (t) => {
    const base = card({ name: 'Terra Forte', typeLine: 'Land — Desert', oracleText: '{T}: Add {C}{C}{C}.' });
    const l = t.field(base, 1), mia = t.field(base, 0);
    t.cast(read(card({ name: 'Alpine Moon', typeLine: 'Enchantment', oracleText: 'As Alpine Moon enters, choose a nonbasic land card name.\nLands your opponents control with the chosen name lose all land types and abilities, and they gain "{T}: Add one mana of any color."' })));
    settle(t);
    expect(t.perm(l).obj.card.oracleText).toMatch(/one mana of any color/);
    expect(t.perm(l).obj.card.typeLine).toBe('Land');
    expect(t.perm(mia).obj.card.oracleText).toMatch(/\{C\}\{C\}\{C\}/);
  });
  cardTest('Null Chamber', 'due nomi vietati finché resta in campo', (t) => {
    noCmd(t);
    t.field(big, 1);
    const n = t.cast(read(card({ name: 'Null Chamber', typeLine: 'World Enchantment', oracleText: 'As Null Chamber enters, you and an opponent each choose a card name other than a basic land card name.\nSpells with the chosen names can\'t be cast and lands with the chosen names can\'t be played.' })));
    settle(t);
    mana(t, 5);
    const h = t.hand(big);
    expect(() => t.cast(h)).toThrow();
    t.castText('Destroy target enchantment.', [perm(n)]);
    settle(t);
    t.cast(h);
    expect(t.fieldNames(0)).toContain('Gigante');
  });
});

describe('ondata 31: coprire', () => {
  cardTest('Hide in Plain Sight', 'copre due carte con egida {2}', (t) => {
    t.castText('Look at the top five cards of your library, cloak two of them, and put the rest on the bottom of your library in a random order.');
    settle(t);
    const xs = t.g.battlefield.filter((x) => x.controller === 0);
    expect(xs).toHaveLength(2);
    expect(xs.every((x) => x.obj.faceDown && power(x) === 2)).toBe(true);
    expect(t.g.players[0].library).toHaveLength(31);
  });
});

describe('ondata 31: abilità attivate', () => {
  cardTest('Krumar Initiate', 'X vale per mana, vita e perseveranza', (t) => {
    const k = put(t, creature('Krumar Initiate', 2, 2, '{X}{B}, {T}, Pay X life: Krumar Initiate endures X. Activate only as a sorcery.'));
    mana(t, 4);
    use(t, k, 0, { x: 3 });
    expect(t.life(0)).toBe(37);
    const tot = t.g.battlefield.filter((x) => x.controller === 0 && !/Land/.test(x.obj.card.typeLine)).reduce((n, x) => n + power(x), 0);
    expect(tot).toBe(5);
  });
  cardTest('Glamorous Outlaw', 'la terra ha l\'abilità finché ~ non è lanciata dall\'esilio', (t) => {
    const o = read(creature('Glamorous Outlaw', 4, 5, 'Vigilance, deathtouch\nWhen Glamorous Outlaw enters, draw a card.\n{2}, Exile Glamorous Outlaw from your hand: Target land gains "{T}: Add {U}, {B}, or {R}" until Glamorous Outlaw is cast from exile. You may cast Glamorous Outlaw for as long as it remains exiled.', { manaCost: '{3}', cmc: 3 }));
    const l = t.field('Forest'); mana(t, 5);
    const h = t.hand(o);
    perform(t.g, 0, { type: 'channel', card: h.id } as never);
    for (let i = 0; i < 10 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    expect(t.exileNames(0)).toEqual(['Glamorous Outlaw']);
    const f = t.g.battlefield.find((x) => /\{U\}, \{B\}, or \{R\}/.test(x.obj.card.oracleText));
    expect(f).toBeTruthy();
    t.cast(h); settle(t);
    expect(t.g.battlefield.some((x) => /\{U\}, \{B\}, or \{R\}/.test(x.obj.card.oracleText) && !/Outlaw/.test(x.obj.card.name))).toBe(false);
    void l;
  });
  cardTest('Alluring Siren', 'la creatura deve attaccare chi controlla la Sirena', (t) => {
    const s = put(t, creature('Alluring Siren', 1, 1, '{T}: Target creature an opponent controls attacks you this turn if able.'));
    const x = t.field(big, 1);
    t.g.active = 1; t.g.waitingFor = 1; t.g.step = 'main1';
    t.cast(bolt, { by: 1, targets: [you(2)], noResolve: true } as never);
    t.g.waitingFor = 0;
    perform(t.g, 0, { type: 'activate', perm: s.id, ability: 0, targets: [perm(x)] });
    settle(t);
    t.g.waitingFor = 1; t.g.step = 'attack';
    perform(t.g, 1, { type: 'declareAttackers', attacks: [] });
    expect(t.g.attacks).toEqual([expect.objectContaining({ attacker: x.id, defender: 0 })]);
  });
  cardTest('Tawnos\'s Coffin', 'la creatura torna TAPpata con i segnalini', (t) => {
    const s = put(t, art('Tawnos\'s Coffin', 'You may choose not to untap Tawnos\'s Coffin during your untap step.\n{3}, {T}: Exile target creature and all Auras attached to it. Note the number and kind of counters that were on that creature. When Tawnos\'s Coffin leaves the battlefield or becomes untapped, return that exiled card to the battlefield under its owner\'s control tapped with the noted number and kind of counters on it. If you do, return the other exiled cards to the battlefield under their owner\'s control attached to that permanent.'));
    mana(t, 3);
    const x = t.field(big, 1, { counters: 2 });
    use(t, s, 0, { targets: [perm(x)] });
    expect(t.onField(x)).toBe(false);
    t.castText('Destroy target artifact.', [perm(s)]); settle(t);
    expect(t.perm(x).counters).toBe(2);
    expect(t.perm(x).tapped).toBe(true);
    expect(t.perm(x).controller).toBe(1);
  });
  cardTest('Old Man of the Sea', 'la restituisce quando diventa troppo forte', (t) => {
    const s = put(t, creature('Old Man of the Sea', 2, 3, 'You may choose not to untap Old Man of the Sea during your untap step.\n{T}: Gain control of target creature with power less than or equal to Old Man of the Sea\'s power for as long as Old Man of the Sea remains tapped and that creature\'s power remains less than or equal to Old Man of the Sea\'s power.'));
    const x = t.field(bear, 1), y = t.field(big, 1);
    expect(legalTargets(t.g, 0, scriptFor(s.card).activated[0].effects[0], s).map((r) => r.id)).toEqual(expect.arrayContaining([x.id]));
    expect(legalTargets(t.g, 0, scriptFor(s.card).activated[0].effects[0], s).map((r) => r.id)).not.toContain(y.id);
    use(t, s, 0, { targets: [perm(x)] });
    expect(t.perm(x).controller).toBe(0);
    t.castText('Put a +1/+1 counter on target creature.', [perm(x)]); settle(t);
    expect(t.perm(x).controller).toBe(1);
  });
  cardTest('Tidal Control / Pay 2 life or {2}', 'il costo si legge', () => { read(card({ name: 'Tidal Control', typeLine: 'Enchantment', oracleText: 'Pay 2 life or {2}: Counter target red or green spell. Any player may activate this ability.' })); });
  cardTest('Magus Lucea Kane', 'copia la prossima magia con X', (t) => {
    const s = put(t, creature('Magus Lucea Kane', 1, 1, 'Psychic Stimulus — {T}: Add {C}{C}. When you next cast a spell with {X} in its mana cost or activate an ability with {X} in its activation cost this turn, copy that spell or ability. You may choose new targets for the copy.'));
    mana(t, 1);
    use(t, s);
    expect(t.g.players[0].manaPool).toEqual(['C', 'C']);
    t.cast(spell('~ deals X damage to any target.', 'Fiammata', false, { manaCost: '{X}{R}' }), { x: 2, targets: [you(1)] }); settle(t);
    expect(t.life(1)).toBe(36);
  });
  cardTest('Aeon Engine', 'inverte l\'ordine dei turni', (t) => {
    const s = put(t, art('Aeon Engine', '{T}, Exile Aeon Engine: Reverse the game\'s turn order.'));
    use(t, s);
    next(t);
    expect(t.g.active).toBe(3);
  });
  cardTest('Bane of the Living', 'Morph {X}{B}{B}: -X/-X a tutte', (t) => {
    const b = t.field(read(creature('Bane of the Living', 4, 3, 'Morph {X}{B}{B}\nWhen Bane of the Living is turned face up, all creatures get -X/-X until end of turn.')));
    b.faceDown = true; b.token = { power: 2, toughness: 2, colors: [], keywords: [] };
    mana(t, 4);
    const x = t.field(bear, 1), y = t.field(big, 1);
    perform(t.g, 0, { type: 'turnFaceUp', perm: b.id }); settle(t);
    expect(t.onField(x)).toBe(false);
    expect(pt(t, y)).toEqual([3, 3]);
    expect(pt(t, b)).toEqual([2, 1]);
  });
  cardTest('Greater Gargadon', 'si toglie un segnalino tempo dall\'esilio', (t) => {
    const g = t.obj(read(creature('Greater Gargadon', 9, 7, 'Suspend 10—{R}\nSacrifice an artifact, creature, or land: Remove a time counter from Greater Gargadon. Activate only if Greater Gargadon is suspended.')));
    t.g.players[0].exile.push(g);
    (t.g.suspended ??= []).push({ player: 0, obj: g.id, time: 1 });
    t.field(bear);
    perform(t.g, 0, { type: 'graveReturn', card: g.id }); settle(t);
    expect(t.fieldNames(0)).toEqual(['Greater Gargadon']);
  });
  cardTest('Shell of the Last Kappa', 'esilia la magia che ti bersaglia', (t) => {
    const s = put(t, art('Shell of the Last Kappa', '{3}, {T}: Exile target instant or sorcery spell that targets you.\n{3}, {T}, Sacrifice Shell of the Last Kappa: You may cast a spell from among cards exiled with Shell of the Last Kappa without paying its mana cost.'));
    mana(t, 6);
    t.g.active = t.g.waitingFor = 1;
    t.cast(bolt, { by: 1, targets: [you(0)], noResolve: true } as never);
    t.g.waitingFor = 0;
    perform(t.g, 0, { type: 'activate', perm: s.id, ability: 0, targets: [{ kind: 'stack', id: t.g.stack[0].id }] }); settle(t);
    expect(t.life(0)).toBe(40);
    expect(t.exileNames(1)).toEqual(['Fulmine']);
    t.perm(s).tapped = false; t.g.active = t.g.waitingFor = 0;
    use(t, s, 1);
    expect(t.g.players.reduce((n, p) => n + p.life, 0)).toBe(157);
  });
  cardTest('Oracle en-Vec', 'gli altri non attaccano, i pigri muoiono', (t) => {
    const s = put(t, creature('Oracle en-Vec', 1, 1, '{T}: Target opponent chooses any number of creatures they control. During that player\'s next turn, the chosen creatures attack if able, and other creatures can\'t attack. At the beginning of that turn\'s end step, destroy each of the chosen creatures that didn\'t attack this turn. Activate only during your turn.'));
    t.field(bear, 1); t.field(big, 1);
    use(t, s, 0, { targets: [you(1)] });
    expect(((t.g.x11 as Record<string, unknown[]>).must31).length).toBeGreaterThan(0);
    next(t); next(t);
    expect(t.g.active).toBe(2);
  });
});

describe('ondata 31: planeswalker ed emblemi', () => {
  cardTest('Lolth, Spider Queen', 'emblema: si perdono almeno 8 punti vita', (t) => {
    const s = put(t, walker('Lolth, Spider Queen', '−8: You get an emblem with "Whenever an opponent is dealt combat damage by one or more creatures you control, if that player lost less than 8 life this turn, they lose life equal to the difference."'));
    const a = t.field(bear);
    use(t, s);
    expect(t.g.emblems).toHaveLength(1);
    perform(t.g, 0, { type: 'goToCombat' });
    for (let i = 0; i < 20 && t.g.step !== 'attack'; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    perform(t.g, 0, { type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 1 }] });
    for (let i = 0; i < 40 && t.g.step !== 'main2'; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    settle(t);
    expect(t.life(1)).toBe(32);
  });
  cardTest('Garruk, Veiled Butcher', 'pesca per chi non scarta due carte non terra', (t) => {
    const s = put(t, walker('Garruk, Veiled Butcher', '−3: Each opponent discards two cards. For each opponent who didn\'t discard two nonland cards this way, you draw a card.'));
    for (const p of [1, 2]) { t.hand(bear, p); t.hand(bear, p); }
    use(t, s);
    expect(t.g.players[1].hand).toHaveLength(0);
    expect(t.g.players[0].hand).toHaveLength(1);
  });
});

describe('ondata 31: durate e costi', () => {
  cardTest('Prairie Dog', 'un segnalino in più fino a fine turno', (t) => {
    const s = put(t, creature('Prairie Dog', 2, 2, '{4}{W}: Until end of turn, if you would put one or more +1/+1 counters on a creature you control, put that many plus one +1/+1 counters on it instead.'));
    mana(t, 5); use(t, s);
    t.castText('Put a +1/+1 counter on target creature.', [perm(s)]); settle(t);
    expect(t.perm(s).counters).toBe(2);
  });
  cardTest('Arlinn, the Pack\'s Hope', 'le creature entrano con un segnalino in più', (t) => {
    const s = put(t, walker('Arlinn, the Pack\'s Hope', '+1: Until your next turn, you may cast creature spells as though they had flash, and each creature you control enters with an additional +1/+1 counter on it.', 4));
    use(t, s);
    const b = t.cast(bear); settle(t);
    expect(pt(t, b)).toEqual([3, 3]);
  });
  cardTest('Tezzeret, Cruel Captain', 'l\'emblema anima un artefatto', (t) => {
    const s = put(t, walker('Tezzeret, Cruel Captain', '−7: You get an emblem with "At the beginning of combat on your turn, put three +1/+1 counters on target artifact you control. If it\'s not a creature, it becomes a 0/0 Robot artifact creature."'));
    const a = t.field(art('Sasso'));
    use(t, s);
    perform(t.g, 0, { type: 'goToCombat' }); settle(t);
    expect(pt(t, a)).toEqual([3, 3]);
  });
  cardTest('Dack Fayden', 'l\'emblema prende il controllo dei bersagli', (t) => {
    const s = put(t, walker('Dack Fayden', '−6: You get an emblem with "Whenever you cast a spell that targets one or more permanents, gain control of those permanents."'));
    const x = t.field(big, 1);
    use(t, s);
    t.cast(spell('Tap target creature.', 'Sonno', true), { targets: [perm(x)] }); settle(t);
    expect(t.perm(x).controller).toBe(0);
  });
  cardTest('Heirloom Epic', 'le creature pagano al posto del mana', (t) => {
    const s = put(t, art('Heirloom Epic', '{4}, {T}: Draw a card. For each mana in this ability\'s activation cost, you may tap an untapped creature you control rather than pay that mana. Activate only as a sorcery.'));
    t.fieldN(bear, 4); const a = t.field(art('Sasso'));
    use(t, s);
    expect(t.g.players[0].hand).toHaveLength(1);
    expect(t.perm(a).tapped).toBe(false);
  });
  cardTest('War Tax', 'attaccare costa {X}', (t) => {
    const s = put(t, card({ name: 'War Tax', typeLine: 'Enchantment', oracleText: '{X}{U}: This turn, creatures can\'t attack unless their controller pays {X} for each attacking creature they control.' }));
    mana(t, 4); const b = t.field(bear);
    use(t, s, 0, { x: 2 });
    perform(t.g, 0, { type: 'goToCombat' });
    perform(t.g, 0, { type: 'declareAttackers', attacks: [{ attacker: b.id, defender: 1 }] });
    expect(t.g.attacks).toHaveLength(0);
  });
  cardTest('The Moment', 'la creatura resta fuori fase finché ~ è in campo', (t) => {
    const s = put(t, art('The Moment', '{2}, {T}: Untap target creature you control. It phases out until The Moment leaves the battlefield.'));
    mana(t, 2); const b = t.field(big);
    use(t, s, 0, { targets: [perm(b)] });
    expect(t.onField(b)).toBe(false);
    for (let i = 0; i < 4; i++) next(t);
    expect(t.g.active).toBe(0);
    expect(t.onField(b)).toBe(false);
    t.castText('Destroy target artifact.', [perm(s)]); settle(t);
    expect(t.onField(b)).toBe(true);
  });
  cardTest('Insatiable Frugivore', 'X Cibi per +X/+0', (t) => {
    const s = put(t, creature('Insatiable Frugivore', 2, 4, '{3}{B}, Sacrifice X Foods: Creatures you control get +X/+0 and gain menace until end of turn.'));
    mana(t, 4); t.castText('Create two Food tokens.'); settle(t);
    use(t, s, 0, { x: 2 });
    expect(pt(t, s)).toEqual([4, 4]);
  });
  cardTest('Cursecloth Wrappings', 'la creatura nel cimitero si imbalsama', (t) => {
    const s = put(t, art('Cursecloth Wrappings', '{T}: Target creature card in your graveyard gains embalm until end of turn. The embalm cost is equal to its mana cost.'));
    const g = t.grave(creature('Orso', 2, 2, '', { manaCost: '{1}{G}' }));
    use(t, s);
    expect(scriptFor(g.card).unsupported).toEqual([]);
    expect(g.card.oracleText).toMatch(/Embalm \{1\}\{G\}/);
    next(t);
    expect(g.card.oracleText).toBe('');
  });
});

describe('ondata 31: costi ed eventi', () => {
  cardTest('Corpseweft', 'pedina doppia delle creature esiliate', (t) => {
    const s = put(t, card({ name: 'Corpseweft', typeLine: 'Enchantment', oracleText: '{1}{B}, Exile one or more creature cards from your graveyard: Create a tapped X/X black Zombie Horror creature token, where X is twice the number of cards exiled this way.' }));
    mana(t, 2); for (let i = 0; i < 3; i++) t.grave(bear);
    use(t, s, 0, { x: 3 });
    const z = t.g.battlefield.find((x) => /Horror/.test(x.obj.card.name))!;
    expect([power(z), toughness(z), z.tapped]).toEqual([6, 6, true]);
    expect(t.graveNames(0)).toEqual([]);
  });
  cardTest('Jandor\'s Ring', 'si scarta l\'ultima carta pescata', (t) => {
    const s = put(t, art('Jandor\'s Ring', '{2}, {T}, Discard the last card you drew this turn: Draw a card.'));
    mana(t, 2); t.hand(big);
    expect(() => use(t, s)).toThrow();
    t.top(bear); t.castText('Draw a card.'); settle(t);
    use(t, s);
    expect(t.graveNames(0)).toContain('Orso');
    expect(t.handNames(0)).toHaveLength(2);
  });
  cardTest('Booby Trap', '10 danni quando pesca la carta col nome', (t) => {
    noCmd(t);
    for (const p of [1, 2, 3]) { t.g.players[p].library = []; t.top(bear, p); t.top(bear, p); }
    t.cast(read(art('Booby Trap', 'As Booby Trap enters, choose an opponent and a card name other than a basic land card name.\nThe chosen player reveals each card they draw.\nWhen the chosen player draws a card with the chosen name, sacrifice Booby Trap. If you do, Booby Trap deals 10 damage to that player.')));
    // L'IA sceglie il nome di una carta del grimorio dell'avversario.
    settle(t);
    expect(t.fieldNames(0)).toContain('Booby Trap');
    t.castText('Each opponent draws a card.'); settle(t);
    expect([1, 2, 3].map((p) => t.life(p)).sort()).toEqual([30, 40, 40]);
    expect(t.fieldNames(0)).not.toContain('Booby Trap');
  });
});

describe('ondata 31: testi dei passi', () => {
  it('le frasi usate durante la partita si leggono', () => {
    const dir = new URL('../src/mechanics/', import.meta.url);
    for (const f of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'meld']) {
      const s = readFileSync(new URL(`w31-activated-${f}.ts`, dir), 'utf8');
      for (const m of s.matchAll(/\bc\.do\((['"])((?:\\.|(?!\1).)*)\1/g)) { const x = m[2].replace(/\\'/g, "'"); expect([x, !!eff30(x)]).toEqual([x, true]); }
    }
  });
});
void activatableAbilities; void playableLands; void graveReturnable; void hasKw; void findPerm;
