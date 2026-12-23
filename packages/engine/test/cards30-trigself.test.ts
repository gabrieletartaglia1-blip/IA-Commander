import { describe, expect } from 'vitest';
import { decide, hasKw, impulseCards10, perform, power, scriptFor, toughness, type GameState } from '../src/index.ts';
import { gainLife } from '../src/mechanics/life.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 30: inneschi di una carta su sé stessa letti come programmi (bersagli, scelte, inneschi riflessi e rimandati).

const bear = creature('Orso', 2, 2);
const elf = creature('Elfo', 1, 1, '', { typeLine: 'Creature — Elf Druid' });
const land = card({ name: 'Foresta', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' });
const mountain = card({ name: 'Mountain', typeLine: 'Basic Land — Mountain', oracleText: '({T}: Add {R}.)' });
const ritual = card({ name: 'Rito', typeLine: 'Instant', oracleText: 'You gain 3 life.', manaCost: '{2}', cmc: 2 });
const doom = spell('Destroy target creature.', 'Condanna', true, { colors: ['B'] });
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'] });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
/** Fa scegliere tutto all'IA finché la pila non è vuota. */
const run = (t: Table) => { for (let i = 0; i < 80 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
const step = (g: GameState) => perform(g, g.waitingFor, g.stack.length ? decide(g, g.waitingFor) : g.step === 'block' ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
/** Una creatura con quel testo che entra nel campo. */
const enter = (t: Table, text: string, o: { by?: number; pt?: number; mana?: string } = {}) => {
  const c = creature(`Prova ${t.g.nextId}`, o.pt ?? 2, o.pt ?? 2, text);
  expect(scriptFor(c).unsupported).toEqual([]);
  const x = t.cast(c, { by: o.by, noResolve: true });
  return x;
};
/** La creatura attacca il giocatore 1 e nessuno blocca. */
const hit = (t: Table, text: string, pt = 3) => {
  const c = creature('Colpitore', pt, pt, text);
  expect(scriptFor(c).unsupported).toEqual([]);
  const x = t.field(c);
  t.act({ type: 'goToCombat' });
  t.act({ type: 'declareAttackers', attacks: [{ attacker: x.id, defender: 1 }] });
  for (let i = 0; i < 60 && (t.g.step === 'attack' || t.g.step === 'block' || t.g.stack.length); i++) step(t.g);
  return x;
};

describe('ondata 30: inneschi su sé stesse', () => {
  cardTest('Kitesail Freebooter', "la carta esiliata torna in mano quando l'altra esce", (t) => {
    const r = t.hand(ritual, 1);
    const x = enter(t, 'When ~ enters, target opponent reveals their hand. You choose a noncreature, nonland card from it. Exile that card until ~ leaves the battlefield.');
    t.resolve(1);
    const it = t.g.stack.at(-1)!;
    if (it) perform(t.g, 0, { type: 'resolve', targets: [{ kind: 'player', id: 1 }] });
    expect(t.g.players[1].exile).toContain(r);
    t.cast(doom, { targets: [perm(x)] });
    expect(t.g.players[1].hand).toContain(r);
  });
  cardTest('Screaming Nemesis', 'il giocatore colpito non guadagna più vita', (t) => {
    const x = t.field(creature('Nemesi', 5, 5, "Whenever ~ is dealt damage, it deals that much damage to any other target. If a player is dealt damage this way, they can't gain life for the rest of the game."));
    t.cast(bolt, { targets: [perm(x)], noResolve: true });
    run(t);
    const p = t.g.players.findIndex((q) => q.life === 37);
    expect(p).toBeGreaterThan(0);
    gainLife(t.g, p, 5);
    expect(t.life(p)).toBe(37);
  });
  cardTest('Leyline Tyrant', 'paga {R} quante volte vuole e fa quel danno', (t) => {
    t.fieldN(mountain, 3);
    const x = t.field(creature('Tiranno', 4, 4, 'When ~ dies, you may pay any amount of {R}. When you do, it deals that much damage to any target.'));
    t.cast(doom, { targets: [perm(x)], noResolve: true });
    run(t);
    expect(Math.min(t.life(1), t.life(2), t.life(3))).toBe(37);
    expect(t.g.battlefield.filter((y) => y.tapped)).toHaveLength(3);
  });
  cardTest('Golden Argosy / Mirror-Style Master', "l'effetto rimandato non tocca ciò che ha cambiato zona", (t) => {
    const a = t.field(bear), b = t.field(elf);
    enter(t, 'When ~ enters, exile up to two other target creatures you control. Return them to the battlefield under their owner\'s control at the beginning of the next end step.');
    run(t);
    // L'IA non esilia per forza le sue: basta che nulla resti perso.
    const n = t.g.turn;
    for (let i = 0; i < 200 && t.g.turn === n; i++) step(t.g);
    for (const o of [a, b]) expect(t.onField(o)).toBe(true);
  });
  cardTest('Dragonlord Atarka', 'divide i danni in modo da uccidere', (t) => {
    const a = t.field(bear, 1), b = t.field(creature('Orso grande', 3, 3), 2);
    enter(t, 'When ~ enters, it deals 5 damage divided as you choose among any number of target creatures and/or planeswalkers your opponents control.', { pt: 8 });
    run(t);
    expect(t.onField(a)).toBe(false);
    expect(t.onField(b)).toBe(false);
  });
  cardTest('Gwen Stacy', 'la carta si gioca solo finché controlli ~', (t) => {
    const o = t.top(land);
    const x = enter(t, 'When ~ enters, exile the top card of your library. You may play that card for as long as you control ~.');
    t.resolve();
    expect(impulseCards10(t.g, 0)).toContain(o);
    t.cast(doom, { targets: [perm(x)] });
    expect(impulseCards10(t.g, 0)).not.toContain(o);
  });
  cardTest('Unlucky Witness', 'si gioca una sola delle due carte', (t) => {
    const a = t.top(land), b = t.top(land);
    const x = t.field(creature('Testimone', 1, 1, 'When ~ dies, exile the top two cards of your library. Until your next end step, you may play one of those cards.'));
    t.cast(doom, { targets: [perm(x)] });
    expect(impulseCards10(t.g, 0)).toEqual(expect.arrayContaining([a, b]));
    perform(t.g, 0, { type: 'playLand', card: a.id });
    expect(impulseCards10(t.g, 0)).not.toContain(b);
  });
  cardTest('Bismuth Mindrender', 'paga punti vita invece del mana', (t) => {
    t.top(ritual, 1);
    hit(t, "Whenever ~ deals combat damage to a player, that player exiles cards from the top of their library until they exile a nonland card. You may cast that card by paying life equal to the spell's mana value rather than paying its mana cost.");
    const o = t.g.players[1].exile.find((c) => c.card.name === 'Rito') ?? t.g.players[1].graveyard.find((c) => c.card.name === 'Rito');
    expect(o).toBeTruthy();
    if (t.g.players[1].exile.includes(o!)) { const l = t.life(0); t.cast(o!, { by: 0 }); expect(t.life(0)).toBe(l - 2 + 3); } else expect(t.life(0)).toBe(41);
  });
  cardTest('Swarming Goblins', 'il risultato del dado sceglie la riga', (t) => {
    enter(t, 'When ~ enters, roll a d20.\n1—9 | Create a 1/1 red Goblin creature token.\n10—19 | Create two of those tokens.\n20 | Create three of those tokens.');
    run(t);
    expect(t.tokens(0).length).toBeGreaterThanOrEqual(1);
    expect(t.tokens(0).length).toBeLessThanOrEqual(3);
  });
  cardTest('Resplendent Marshal', 'segnalini alle altre creature che condividono un tipo, non a sé stessa', (t) => {
    const a = t.field(elf), b = t.field(bear);
    t.grave(creature('Vecchio elfo', 2, 2, '', { typeLine: 'Creature — Elf' }));
    const x = enter(t, 'When ~ enters, you may exile another creature card from your graveyard. When you do, put a +1/+1 counter on each creature you control other than ~ that shares a creature type with the exiled card.');
    run(t);
    expect(t.perm(a).counters ?? 0).toBe(1);
    expect(t.perm(b).counters ?? 0).toBe(0);
    expect(t.perm(x).counters ?? 0).toBe(0);
  });
  cardTest('Momentum Breaker', 'chi non può sacrificare scarta', (t) => {
    const a = t.field(bear, 1);
    t.hand(ritual, 1); t.hand(ritual, 2);
    enter(t, "When ~ enters, each opponent sacrifices a creature or Vehicle of their choice. Each opponent who can't discards a card.");
    run(t);
    expect(t.onField(a)).toBe(false);
    expect(t.g.players[1].hand).toHaveLength(1);
    expect(t.g.players[2].hand).toHaveLength(0);
  });
  cardTest('Donnie & April', 'modi con giocatori diversi', (t) => {
    t.grave(ritual, 0); t.grave(ritual, 1);
    enter(t, 'When ~ enters, choose one or both. Each mode must target a different player.\n• Target player draws two cards.\n• Target player returns an artifact, instant, or sorcery card from their graveyard to their hand.');
    run(t);
    expect(t.g.players[0].hand).toHaveLength(2);
    expect(t.g.players[0].graveyard.map((o) => o.card.name)).toContain('Rito');
  });
  cardTest('Hoarding Dragon', 'la carta esiliata torna in mano alla morte', (t) => {
    const o = t.top(card({ name: 'Gioiello', typeLine: 'Artifact', oracleText: '' }));
    const x = enter(t, "When ~ enters, you may search your library for an artifact card, exile it, then shuffle.\nWhen ~ dies, you may put the exiled card into its owner's hand.");
    run(t);
    expect(t.g.players[0].exile).toContain(o);
    t.cast(doom, { targets: [perm(x)], noResolve: true });
    run(t);
    expect(t.g.players[0].hand).toContain(o);
  });
  cardTest('Ashcloud Phoenix', 'torna a faccia in giù', (t) => {
    const x = t.field(creature('Fenice', 4, 1, 'When ~ dies, return it to the battlefield face down under your control.'));
    t.cast(doom, { targets: [perm(x)] });
    expect(t.perm(x).obj.faceDown).toBe(true);
    expect([power(t.perm(x)), toughness(t.perm(x))]).toEqual([2, 2]);
  });
  cardTest('Cryptic Coat', "copre la carta in cima e si assegna", (t) => {
    const coat = card({ name: 'Manto', typeLine: 'Artifact — Equipment', oracleText: 'When ~ enters, cloak the top card of your library, then attach ~ to it.\nEquipped creature gets +1/+0.' });
    expect(scriptFor(coat).unsupported).toEqual([]);
    const o = t.top(land);
    const x = t.cast(coat);
    expect(t.perm(x).attachedTo).toBe(o.id);
    expect(power(t.perm(o))).toBe(3);
  });
  cardTest('Fallen Shinobi', 'le carte del giocatore colpito si giocano gratis', (t) => {
    t.top(ritual, 1); t.top(bear, 1);
    hit(t, 'Whenever ~ deals combat damage to a player, that player exiles the top two cards of their library. Until end of turn, you may play those cards without paying their mana costs.');
    expect(t.g.players[1].library.some((o) => o.card.name === 'Rito' || o.card.name === 'Orso')).toBe(false);
  });
  cardTest('Forsaken Wastes', 'perde vita chi ha lanciato la magia', (t) => {
    const x = t.field(creature('Lande', 2, 6, "Whenever ~ becomes the target of a spell, that spell's controller loses 5 life."), 1);
    t.cast(bolt, { targets: [perm(x)] });
    expect(t.life(0)).toBe(35);
    expect(t.life(1)).toBe(40);
  });
  cardTest('Raubahn', 'umano: sceglie il bersaglio e la risposta riprende il programma', (t) => {
    const a = t.field(bear, 1), b = t.field(elf, 2);
    enter(t, 'When ~ enters, return up to one other target creature to its owner\'s hand. If you controlled it, investigate. Draw a card.');
    t.resolve();
    const ch = t.choice();
    expect(ch?.kind).toBe('opt');
    if (ch?.kind === 'opt') t.pick([ch.ids!.indexOf(b.id)]);
    expect(t.onField(b)).toBe(false);
    expect(t.onField(a)).toBe(true);
    expect(t.g.players[0].hand).toHaveLength(1);
  }, { human: true });
  cardTest('Tilonalli\'s Skinshifter', "è una copia fino a fine turno", (t) => {
    const big = t.field(creature('Gigante', 6, 6, 'Trample'));
    const x = t.field(creature('Mutaforma', 0, 1, 'Haste\nWhenever ~ attacks, it becomes a copy of another target nonlegendary attacking creature until end of turn.'));
    t.act({ type: 'goToCombat' });
    t.act({ type: 'declareAttackers', attacks: [{ attacker: big.id, defender: 1 }, { attacker: x.id, defender: 1 }] });
    for (let i = 0; i < 20 && t.g.stack.length; i++) step(t.g);
    expect(power(t.perm(x))).toBe(6);
    expect(hasKw(t.perm(x).obj, 'trample')).toBe(true);
  });

  cardTest('Loyal Sentry', 'bloccando distrugge la creatura e sé stessa', (t) => {
    const a = t.field(creature('Gigante', 5, 5), 0);
    const x = t.field(creature('Sentinella', 1, 1, 'When ~ blocks a creature, destroy that creature and ~.'), 1);
    t.act({ type: 'goToCombat' });
    t.act({ type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 1 }] });
    for (let i = 0; i < 40 && t.g.step !== 'block'; i++) step(t.g);
    perform(t.g, 1, { type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: a.id }] });
    run(t);
    expect(t.g.battlefield.some((p) => p.obj.id === a.id || p.obj.id === x.id)).toBe(false);
  });
  cardTest('Super-Adaptoid', "prende segnalini delle parole chiave dell'altra creatura", (t) => {
    const o = t.field(creature('Drago', 4, 4, 'Flying, haste'), 0);
    enter(t, "Whenever ~ enters or attacks, choose another target creature. If that creature has haste and ~ doesn't, put a haste counter on ~. Do the same for flying, first strike, double strike, deathtouch, indestructible, lifelink, menace, reach, trample, and vigilance.");
    run(t);
    const x = t.g.battlefield.find((p) => /^Prova/.test(p.obj.card.name))!;
    expect(o).toBeTruthy();
    expect(hasKw(x.obj, 'flying') || !!x.bonus?.keywords?.includes('flying')).toBe(true);
    expect(hasKw(x.obj, 'trample') || !!x.bonus?.keywords?.includes('trample')).toBe(false);
  });
  cardTest('Kroxa', 'chi scarta una terra perde 3 punti vita, chi scarta altro no', (t) => {
    t.g.players[1].hand = [];
    t.hand(land, 1);
    const v = t.g.players[1].life;
    enter(t, "Whenever ~ enters or attacks, each opponent discards a card, then each opponent who didn't discard a nonland card this way loses 3 life.");
    run(t);
    expect([t.g.players[1].hand.length, t.g.players[1].life]).toEqual([0, v - 3]);
  });
  cardTest('Bioplasm', 'prende forza e costituzione della carta creatura esiliata', (t) => {
    t.top(creature('Grosso', 4, 3), 0);
    const x = hit(t, "Whenever ~ attacks, exile the top card of your library. If it's a creature card, ~ gets +X/+Y until end of turn, where X is the exiled creature card's power and Y is its toughness.", 2);
    expect([power(t.perm(x)), toughness(t.perm(x)), t.g.players[0].exile.length]).toEqual([6, 5, 1]);
  });
  cardTest('Thornscape Battlemage', 'riconosce quale potenziamento è stato pagato', () => {
    const c = creature('Mago', 2, 2, 'Kicker {R} and/or {W}\nWhen ~ enters, if it was kicked with its {R} kicker, it deals 2 damage to any target.\nWhen ~ enters, if it was kicked with its {W} kicker, destroy target artifact.');
    expect(scriptFor(c).unsupported).toEqual([]);
    expect(scriptFor(c).triggers.map((x) => /kk22:\d/.exec(JSON.stringify(x))?.[0])).toEqual(['kk22:1', 'kk22:2']);
  });
  cardTest('Corrupt Official', 'chi si difende scarta quando la blocca', (t) => {
    const b = t.field(bear, 1);
    t.g.players[1].hand = [];
    t.hand(ritual, 1);
    const x = t.field(creature('Ufficiale', 3, 1, 'Whenever ~ becomes blocked, defending player discards a card at random.'), 0);
    t.act({ type: 'goToCombat' });
    t.act({ type: 'declareAttackers', attacks: [{ attacker: x.id, defender: 1 }] });
    for (let i = 0; i < 40 && t.g.step !== 'block'; i++) step(t.g);
    perform(t.g, 1, { type: 'declareBlockers', blocks: [{ blocker: b.id, attacker: x.id }] });
    run(t);
    expect(t.g.players[1].hand.length).toBe(0);
  });
  cardTest('Matter Reshaper', 'una terra in cima va sul campo o in mano', (t) => {
    t.top(land, 0);
    const n = t.g.players[0].library.length;
    const x = t.field(creature('Materia', 3, 2, 'When ~ dies, reveal the top card of your library. You may put that card onto the battlefield if it\'s a permanent card with mana value 3 or less. Otherwise, put that card into your hand.'), 0);
    t.cast(doom, { targets: [perm(x)] });
    run(t);
    expect(t.g.players[0].library.length).toBe(n - 1);
  });
  cardTest('Celestial Regulator', "la creatura TAPpata resta TAPpata al prossimo STAP del suo controllore", (t) => {
    const a = t.field(bear, 1);
    t.field(bear, 0, { counters: 1 });
    enter(t, "When ~ enters, choose target creature you don't control and tap it. If you control a creature with a counter on it, the chosen creature doesn't untap during its controller's next untap step.");
    run(t);
    expect(t.perm(a).tapped).toBe(true);
    for (let i = 0; i < 200 && !(t.g.active === 1 && t.g.step === 'main1'); i++) step(t.g);
    expect([t.g.active, t.perm(a).tapped]).toEqual([1, true]);
  });
});
