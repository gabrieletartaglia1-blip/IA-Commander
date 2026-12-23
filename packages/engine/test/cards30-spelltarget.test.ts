import { describe, expect } from 'vitest';
import { perform, power, scriptFor, toughness, type GameState } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 30: istantanei e stregonerie con bersagli.

const bear = creature('Orso', 2, 2);
const wall = creature('Muro', 0, 5);
const elf = creature('Elfo', 1, 1, '', { typeLine: 'Creature — Elf Druid' });
const angel = creature('Angelo', 4, 4, '', { cmc: 5 });
const relic = card({ name: 'Reliquia', typeLine: 'Artifact', oracleText: '', cmc: 3 });
const swamp = card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '({T}: Add {B}.)' });
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'], cmc: 1 });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const pl = (id: number) => ({ kind: 'player' as const, id });
const cr = (t: Table, p: number) => t.g.battlefield.filter((x) => x.controller === p).length;
const step = (g: GameState) => perform(g, g.waitingFor, g.stack.length ? (g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' }) : { type: 'endTurn' });
const toEnd = (t: Table) => { for (let i = 0; i < 60 && t.g.step !== 'end' && t.g.active === 0; i++) step(t.g); t.resolve(); };
const say = (c: { oracleText: string }) => expect(scriptFor(c as never).unsupported).toEqual([]);

describe('ondata 30: magie con bersagli', () => {
  cardTest('Fell the Mighty', 'distrugge chi ha forza maggiore del bersaglio', (t) => {
    const a = t.field(bear, 0), b = t.field(angel, 1), c = t.field(elf, 2);
    t.castText("Destroy all creatures with power greater than target creature's power.", [perm(a)]);
    expect([a, b, c].map((o) => t.onField(o))).toEqual([true, false, true]);
  });
  cardTest('Polymorph', 'il controllore trova la prossima creatura', (t) => {
    const x = t.field(angel, 1);
    t.top(bear, 1);
    t.top(swamp, 1);
    const n = t.g.players[1].library.length;
    t.castText("Destroy target creature. It can't be regenerated. Its controller reveals cards from the top of their library until they reveal a creature card. The player puts that card onto the battlefield, then shuffles all other cards revealed this way into their library.", [perm(x)]);
    expect(t.fieldNames(1)).toEqual(['Orso']);
    expect(t.g.players[1].library).toHaveLength(n - 1);
  });
  cardTest('Teferi\'s Time Twist', 'torna a fine turno con un segnalino se è una creatura', (t) => {
    const x = t.field(bear, 0);
    t.castText("Exile target permanent you control. Return that card to the battlefield under its owner's control at the beginning of the next end step. If it enters as a creature, it enters with an additional +1/+1 counter on it.", [perm(x)]);
    expect(t.onField(x)).toBe(false);
    toEnd(t);
    expect(power(t.perm(x))).toBe(3);
  });
  cardTest('Commandeer', 'la magia rubata cambia controllore e bersaglio', (t) => {
    const l = [t.life(0), t.life(1)];
    const b = t.cast(bolt, { targets: [pl(1)], noResolve: true });
    t.g.waitingFor = 1;
    t.castText('Gain control of target noncreature spell. You may choose new targets for it.', [{ kind: 'stack', id: t.g.stack.find((s) => s.source === b)!.id }], { by: 1, instant: true });
    // Il nuovo controllore (l'IA) non bersaglia sé stesso.
    expect(t.life(1)).toBe(l[1]);
    expect(t.life(0) + t.life(2) + t.life(3)).toBe(l[0] * 3 - 3);
  });
  cardTest('Role Reversal', 'scambia il controllo', (t) => {
    const a = t.field(bear, 0), b = t.field(angel, 1);
    t.castText('Exchange control of two target permanents that share a permanent type.', [perm(a), perm(b)]);
    expect([t.perm(a).controller, t.perm(b).controller]).toEqual([1, 0]);
  });
  cardTest('Role Reversal', 'senza un tipo in comune il secondo bersaglio non è legale', (t) => {
    const a = t.field(bear, 0), b = t.field(relic, 1);
    expect(() => t.castText('Exchange control of two target permanents that share a permanent type.', [perm(a), perm(b)])).toThrow();
  });
  cardTest('Heartless Act', 'non bersaglia una creatura con segnalini', (t) => {
    const a = t.field(bear, 1, { counters: 1 });
    const act = 'Destroy target creature with no counters on it.';
    expect(() => t.castText(act, [perm(a)])).toThrow();
    const b = t.field(bear, 1);
    t.castText(act, [perm(b)]);
    expect(t.onField(b)).toBe(false);
  });
  cardTest('Render Inert', 'toglie fino a cinque segnalini', (t) => {
    const a = t.field(bear, 1, { counters: 7 });
    t.castText('Remove up to five counters from target permanent.', [perm(a)]);
    expect(t.perm(a).counters).toBe(2);
  });
  cardTest('Hunter\'s Insight', 'pesca quanti danni da combattimento infligge', (t) => {
    const a = t.field(angel, 0);
    t.castText('Choose target creature you control. Whenever that creature deals combat damage to a player or planeswalker this turn, draw that many cards.', [perm(a)]);
    t.act({ type: 'goToCombat' });
    t.act({ type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 1 }] });
    for (let i = 0; i < 40 && !t.g.players[0].hand.length; i++) {
      const g = t.g;
      if (g.stack.length) t.resolve(); else if (g.step === 'block') perform(g, g.waitingFor, g.combatWindow ? { type: 'pass' } : { type: 'declareBlockers', blocks: [] }); else break;
    }
    expect(t.g.players[0].hand).toHaveLength(4);
  });
  cardTest('Searing Blood', '3 danni al controllore quando la creatura muore in questo turno', (t) => {
    const a = t.field(bear, 1), l = t.life(1);
    t.castText("~ deals 2 damage to target creature. When that creature dies this turn, ~ deals 3 damage to the creature's controller.", [perm(a)]);
    expect(t.life(1)).toBe(l - 3);
  });
  cardTest('Chain Lightning', 'si può copiare pagando {R}{R}: senza mana non succede nulla', (t) => {
    const l = t.life(1);
    t.castText("~ deals 3 damage to any target. Then that player or that permanent's controller may pay {R}{R}. If the player does, they may copy ~ and may choose a new target for that copy.", [pl(1)]);
    expect(t.life(1)).toBe(l - 3);
    expect(t.g.stack).toHaveLength(0);
  });
  cardTest('Chain of Smog', 'il bersaglio scarta due carte e può copiarla', (t) => {
    for (const p of [1, 2, 3]) for (let i = 0; i < 5; i++) t.hand(swamp, p);
    const cd = spell('Target player discards two cards. That player may copy ~ and may choose a new target for that copy.', 'Catena');
    say(cd);
    t.cast(cd, { targets: [pl(1)] });
    // La catena passa da un giocatore all'altro, ma finisce.
    expect(t.g.players[1].hand.length).toBeLessThanOrEqual(3);
    expect(t.g.log.some((l) => l.text.includes('copia Catena'))).toBe(true);
    expect(t.g.stack).toHaveLength(0);
  });
  cardTest('Delay', 'la magia neutralizzata è sospesa', (t) => {
    const b = t.cast(bolt, { targets: [pl(1)], noResolve: true });
    const d = spell("Counter target spell. If the spell is countered this way, exile it with three time counters on it instead of putting it into its owner's graveyard. If it doesn't have suspend, it gains suspend.", 'Ritardo', true);
    say(d);
    t.g.waitingFor = 1;
    const it = t.g.stack.find((s) => s.source === b)!;
    t.act({ type: 'cast', card: t.hand(d, t.g.waitingFor).id, targets: [{ kind: 'stack', id: it.id }] });
    t.resolve();
    expect(t.exileNames(0)).toEqual(['Fulmine']);
    expect(t.g.suspended).toMatchObject([{ player: 0, obj: b.id, time: 3 }]);
  });
  cardTest('Test of Faith', 'un segnalino per ogni danno prevenuto', (t) => {
    const a = t.field(wall, 0);
    t.castText('Prevent the next 3 damage that would be dealt to target creature this turn. For each 1 damage prevented this way, put a +1/+1 counter on that creature.', [perm(a)]);
    t.cast(spell('~ deals 5 damage to target creature.', 'Colpo'), { targets: [perm(a)] });
    expect(t.perm(a).damage).toBe(2);
    expect(toughness(t.perm(a))).toBe(8);
  });
  cardTest('Captain\'s Maneuver', 'il danno passa a un altro bersaglio', (t) => {
    const l = [t.life(0), t.life(1)];
    const c = spell('The next X damage that would be dealt to target creature, planeswalker, or player this turn is dealt to another target creature, planeswalker, or player instead.', 'Manovra', true, { manaCost: '{X}' });
    say(c);
    for (let i = 0; i < 2; i++) t.field(swamp, 0);
    t.cast(c, { targets: [pl(0), pl(1)], x: 2 });
    t.cast(bolt, { targets: [pl(0)] });
    expect([t.life(0), t.life(1)]).toEqual([l[0] - 1, l[1] - 2]);
  });
  cardTest('Glamerdye', 'cambia una parola di colore nel testo', (t) => {
    const k = t.field(creature('Cavaliere', 2, 2, 'Protection from black'), 0);
    t.castText('Change the text of target spell or permanent by replacing all instances of one color word with another.', [perm(k)]);
    expect(t.perm(k).obj.card.oracleText).toBe('Protection from white');
  });
  cardTest('Mirrorform', 'i permanenti diventano copie', (t) => {
    const a = t.field(angel, 1);
    t.field(bear, 0); t.field(relic, 0); t.field(swamp, 0);
    t.castText('Each nonland permanent you control becomes a copy of target non-Aura permanent.', [perm(a)]);
    expect(t.fieldNames(0).sort()).toEqual(['Angelo', 'Angelo', 'Swamp']);
  });
  cardTest('Run Away Together', 'i bersagli devono avere controllori diversi', (t) => {
    const a = t.field(bear, 1), b = t.field(elf, 1), c = t.field(elf, 2);
    const s = "Choose two target creatures controlled by different players. Return those creatures to their owners' hands.";
    expect(() => t.castText(s, [perm(a), perm(b)])).toThrow();
    t.castText(s, [perm(a), perm(c)]);
    expect([t.onField(a), t.onField(b), t.onField(c)]).toEqual([false, true, false]);
  });
  cardTest('Settle the Wreckage', 'senza attaccanti non cerca terre', (t) => {
    const n = t.g.players[1].library.length;
    t.castText('Exile all attacking creatures target player controls. That player may search their library for that many basic land cards, put those cards onto the battlefield tapped, then shuffle.', [pl(1)]);
    expect(t.g.players[1].library).toHaveLength(n);
  });
  cardTest('Winds of Abandon', 'il controllore cerca una terra base TAPpata', (t) => {
    const a = t.field(angel, 1);
    t.castText("Exile target creature you don't control. For each creature exiled this way, its controller searches their library for a basic land card. Those players put those cards onto the battlefield tapped, then shuffle.", [perm(a)]);
    expect(t.fieldNames(1)).toEqual(['Forest']);
    expect(t.g.battlefield.find((x) => x.controller === 1)!.tapped).toBe(true);
  });
  cardTest('Profane Transfusion', 'scambia i punti vita e crea un Orrore grande quanto la differenza', (t) => {
    t.g.players[1].life = 12;
    const l = t.life(0);
    t.castText("Two target players exchange life totals. You create an X/X colorless Horror artifact creature token, where X is the difference between those players' life totals.", [pl(0), pl(1)]);
    expect([t.life(0), t.life(1)]).toEqual([12, l]);
    expect(power(t.tokens(0)[0])).toBe(l - 12);
  });
  cardTest('Legions to Ashes', 'con le pedine dallo stesso nome', (t) => {
    t.castText('Target opponent creates two 1/1 green Saproling creature tokens.'.replace('Target opponent creates', 'Create'));
    const [a] = t.tokens(0);
    for (const x of t.tokens(0)) x.controller = 1;
    t.field(bear, 1);
    t.castText('Exile target nonland permanent an opponent controls and all tokens that player controls with the same name as that permanent.', [perm(a.obj)]);
    expect(t.fieldNames(1)).toEqual(['Orso']);
  });
  cardTest('Continue?', 'solo creature morte in questo turno', (t) => {
    t.grave(angel, 0);
    const b = t.field(bear, 0);
    t.castText('Destroy target creature.', [perm(b)]);
    t.castText('Choose up to four target creature cards in your graveyard that were put there from the battlefield this turn. Return them to the battlefield.');
    expect(t.fieldNames(0)).toEqual(['Orso']);
  });
  cardTest('Unified Will', 'neutralizza solo con più creature', (t) => {
    const s = "Counter target spell if you control more creatures than that spell's controller.";
    say(spell(s, 'Volontà', true));
    const b = t.cast(bolt, { targets: [pl(2)], noResolve: true });
    const l = t.life(2);
    const id = t.g.stack.find((x) => x.source === b)!.id;
    t.g.waitingFor = 1;
    t.castText(s, [{ kind: 'stack', id }], { by: 1, instant: true });
    expect(t.life(2)).toBe(l - 3);
    const c = t.cast(bolt, { targets: [pl(2)], noResolve: true });
    t.field(bear, 1);
    t.g.waitingFor = 1;
    t.castText(s, [{ kind: 'stack', id: t.g.stack.find((x) => x.source === c)!.id }], { by: 1, instant: true });
    expect(t.life(2)).toBe(l - 3);
  });
  cardTest('Six-Sided Die', 'una sola riga della tabella vale', (t) => {
    const a = t.field(creature('Gigante', 9, 9), 1);
    const c = spell('Choose target creature. Roll a six-sided die.\n1 — It has base toughness 1 until end of turn.\n2 — Put two -1/-1 counters on it.\n3 — ~ deals 3 damage to it and you gain 3 life.\n4 — It gets -4/-4 until end of turn.\n5 — Destroy it.\n6 — Exile it.', 'Dado');
    say(c);
    t.cast(c, { targets: [perm(a)] });
    const x = t.g.battlefield.find((y) => y.obj === a);
    const out = [!x, toughness(x ?? ({ obj: a } as never)) === 1, !!x && toughness(x) === 7, x?.damage === 3, !!x && toughness(x) === 5];
    expect(out.filter(Boolean)).toHaveLength(1);
  });
  cardTest('Thunder Magic', 'ogni modo costa il suo', (t) => {
    const s = scriptFor(spell('Tiered (Choose one additional cost.)\n• Thunder — {0} — ~ deals 2 damage to target creature.\n• Thundara — {3} — ~ deals 4 damage to target creature.\n• Thundaga — {5}{R} — ~ deals 8 damage to target creature.', 'Tuono', true));
    expect(s.unsupported).toEqual([]);
    expect(s.modeCosts).toEqual(['{0}', '{3}', '{5}{R}']);
    expect(s.modeChoices).toEqual([[0], [1], [2]]);
    void t;
  });
  cardTest('Disorder in the Court', 'le creature tornano TAPpate a fine turno', (t) => {
    const a = t.field(angel, 2);
    const c = spell("Exile X target creatures, then investigate X times. Return the exiled cards to the battlefield tapped under their owners' control at the beginning of the next end step.", 'Disordine', true, { manaCost: '{X}' });
    say(c);
    t.field(swamp, 0);
    t.cast(c, { x: 1 });
    expect(t.onField(a)).toBe(false);
    expect(t.fieldNames(0).some((n) => /Clue|Indizio/.test(n))).toBe(true);
    toEnd(t);
    expect(t.perm(a).tapped).toBe(true);
    expect(t.perm(a).controller).toBe(2);
  });
  cardTest('Incremental Growth', 'mette 1, 2 e 3 segnalini', (t) => {
    const [a, b, c] = t.fieldN(bear, 3, 0);
    t.castText('Put a +1/+1 counter on target creature, two +1/+1 counters on another target creature, and three +1/+1 counters on a third target creature.', [perm(a), perm(b), perm(c)]);
    expect([a, b, c].map((o) => t.perm(o).counters)).toEqual([1, 2, 3]);
  });
  cardTest('Mogg Infestation', 'due Goblin per ogni creatura morta', (t) => {
    t.fieldN(bear, 2, 1);
    t.castText('Destroy all creatures target player controls. For each creature that died this way, that player creates two 1/1 red Goblin creature tokens.', [pl(1)]);
    expect(cr(t, 1)).toBe(4);
  });
  cardTest('Render Inert', 'il giocatore umano sceglie quanti segnalini togliere', (t) => {
    const a = t.field(bear, 1, { counters: 3 });
    t.castText('Remove up to five counters from target permanent.', [perm(a)]);
    t.pick([1]);
    t.pick([1]);
    t.pick([0]);
    expect(t.perm(a).counters).toBe(1);
    expect(t.g.stack).toHaveLength(0);
  }, { human: true });
  cardTest('Mnemonic Deluge', 'il giocatore umano lancia due copie su tre', (t) => {
    const l = t.life(0);
    const v = t.grave(spell('You gain 5 life.', 'Vita'), 1);
    t.castText('Exile target instant or sorcery card from a graveyard. Copy that card three times. You may cast the copies without paying their mana costs.');
    if (t.choice()?.kind === 'opt' && (t.choice() as { ids?: number[] }).ids?.includes(v.id)) t.pick([0]);
    t.pick([0, 2]);
    expect(t.exileNames(1)).toEqual(['Vita']);
    expect(t.life(0)).toBe(l + 10);
  }, { human: true });
  cardTest('Game of Chaos', 'la posta raddoppia finché chi vince vuole continuare', (t) => {
    const s = t.life(0) + t.life(1);
    t.castText('Flip a coin. If you win the flip, you gain 1 life and target opponent loses 1 life, and you decide whether to flip again. If you lose the flip, you lose 1 life and that opponent gains 1 life, and that player decides whether to flip again. Double the life stakes with each flip.', [pl(1)]);
    expect(t.life(0) + t.life(1)).toBe(s);
    expect(t.life(0)).not.toBe(s / 2);
    expect(t.g.stack).toHaveLength(0);
  });
  cardTest("Morningtide's Light", 'il danno a te è prevenuto anche nel turno degli avversari', (t) => {
    const l = t.life(0);
    t.castText('Until your next turn, prevent all damage that would be dealt to you.');
    toEnd(t);
    for (let i = 0; i < 40 && t.g.active === 0; i++) step(t.g);
    t.g.waitingFor = t.g.active;
    const x = t.g.active;
    if (t.g.step === 'main1' || t.g.step === 'upkeep') { t.g.step = 'main1'; t.cast(spell('~ deals 3 damage to any target.', 'Colpo'), { by: x, targets: [pl(0)] }); }
    expect(t.life(0)).toBe(l);
    expect(t.g.log.some((y) => y.text.includes('Vengono prevenuti 3 danni'))).toBe(true);
  });
  cardTest('Hour of Need', 'Sforzo: senza pagare di più c\'è un solo bersaglio', (t) => {
    const a = t.field(angel, 1), b = t.field(angel, 2);
    const c = spell('Strive — This spell costs {1}{U} more to cast for each target beyond the first.\nExile any number of target creatures. For each creature exiled this way, its controller creates a 4/4 blue Sphinx creature token with flying.', 'Ora del Bisogno', true);
    say(c);
    t.cast(c);
    expect([a, b].filter((o) => t.onField(o))).toHaveLength(1);
  });
});
