import { describe, expect, it } from 'vitest';
import { colorsOf, decide, hasKw, isCreature, perform, power, scriptFor, toughness, typeLine, type CardObject } from '../src/index.ts';
import { activatableAbilities, canBlock, castableCards, costOf, refreshAttachments } from '../src/game.ts';
import { timeOff30 } from '../src/mechanics/w30-statics-heads.ts';
import { castable30 } from '../src/mechanics/w30-statics-cast.ts';
import { startTurn30 } from '../src/mechanics/w30-statics-lib.ts';
import { attackOk30, attackPay30, attackSet30 } from '../src/mechanics/w30-statics-combat.ts';
import { progTexts30 } from '../src/mechanics/w30-statics-prog.ts';
import { card, cardTest, creature, spell, table, type Table } from './harness.ts';

// Ondata 30, area "statics".

const bear = creature('Orso', 2, 2);
const goblin = creature('Goblin', 1, 1, '', { typeLine: 'Creature — Goblin', colors: ['R'] });
const ench = (name: string, oracleText: string) => card({ name, typeLine: 'Enchantment', oracleText });
const aura = (name: string, oracleText: string, what = 'creature') => card({ name, typeLine: 'Enchantment — Aura', oracleText: `Enchant ${what}\n${oracleText}` });
const forest = card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' });
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'] });
const T = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const ok = (c: { oracleText: string; name: string }) => expect(scriptFor(c as never).unsupported).toEqual([]);
const re = (t: Table) => refreshAttachments(t.g);
const put = (t: Table, c: ReturnType<typeof card>, owner = 0, o = {}) => { ok(c); const x = t.field(c, owner, o); re(t); return x; };
const attach = (t: Table, a: ReturnType<typeof card>, host: CardObject, owner = 0) => { ok(a); const x = t.field(a, owner); t.perm(x).attachedTo = host.id; re(t); return x; };
const pt = (t: Table, o: CardObject) => `${power(t.perm(o))}/${toughness(t.perm(o))}`;
const settle = (t: Table) => { for (let i = 0; i < 40 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };
const play = (t: Table, c: ReturnType<typeof card>, targets?: Parameters<Table['castText']>[1]) => { ok(c); return t.cast(c, targets ? { targets } : {}); };
const blk = (t: Table, b: CardObject, a: CardObject) => canBlock(t.perm(b), t.perm(a), t.g);
void [colorsOf, hasKw, isCreature, typeLine, activatableAbilities, castableCards, costOf, forest, bolt, T, settle, play, pt];

describe('ondata 30 statiche: attaccare e bloccare', () => {
  cardTest('Boldwyr Intimidator', 'i Codardi non bloccano i Guerrieri', (t) => {
    const w = t.field(creature('Guerriero', 2, 2, '', { typeLine: 'Creature — Warrior' }));
    const c = t.field(creature('Codardo', 2, 2, '', { typeLine: 'Creature — Coward' }), 1);
    const b = t.field(bear, 1);
    put(t, ench('Paura', "Cowards can't block Warriors."));
    expect([blk(t, c, w), blk(t, b, w), blk(t, c, t.field(bear))]).toEqual([false, true, true]);
  });
  cardTest('Spectral Grasp', 'la creatura incantata non attacca chi controlla l\'Aura né blocca le sue creature', (t) => {
    const x = t.field(bear, 1);
    attach(t, aura('Presa', "Enchanted creature can't attack you or planeswalkers you control.\nEnchanted creature can't block creatures you control."), x);
    const mine = t.field(bear); const other = t.field(bear, 2);
    expect([blk(t, x, mine), blk(t, x, other)]).toEqual([false, true]);
    expect([attackOk30(t.g, t.perm(x), 0), attackOk30(t.g, t.perm(x), 2)]).toEqual([false, true]);
  });
  cardTest('Mogg Toady', 'attacca solo chi ha meno creature', (t) => {
    const m = put(t, creature('Rospo', 2, 2, "Rospo can't attack unless you control more creatures than defending player.\nRospo can't block unless you control more creatures than attacking player."));
    t.field(bear, 1);
    expect([1, 2].map((d) => attackOk30(t.g, t.perm(m), d))).toEqual([false, true]);
  });
  cardTest('Silent Arbiter', 'una sola creatura attacca, la più forte', (t) => {
    put(t, ench('Arbitro', 'No more than one creature can attack each combat.\nNo more than one creature can block each combat.'));
    const a = t.field(bear); const b = t.field(creature('Grosso', 5, 5));
    const as = attackSet30(t.g, 0, [a, b].map((x) => ({ attacker: x.id, defender: 1 })), [t.perm(a), t.perm(b)], () => true);
    expect(as.map((x) => x.attacker)).toEqual([b.id]);
  });
  cardTest('Brainwash', 'attaccare costa mana a chi controlla la creatura', (t) => {
    const x = t.field(bear);
    attach(t, aura('Plagio', "Enchanted creature can't attack unless its controller pays {3}."), x, 1);
    expect(attackPay30(t.g, 0, [{ attacker: x.id, defender: 2 }])).toEqual([]);
    const ls = t.fieldN(forest, 3);
    expect(attackPay30(t.g, 0, [{ attacker: x.id, defender: 2 }]).length).toBe(1);
    expect(ls.every((l) => t.perm(l).tapped)).toBe(true);
  });
  cardTest('Bombur, Gentle Dreamer', 'resta TAPpato finché non c\'è un racconto duraturo', (t) => {
    const b = put(t, creature('Bombur', 5, 5, "Storied\nBombur doesn't untap during your untap step unless you have an enduring story."));
    expect(scriptFor(b.card).statics.noUntap).toBe(true);
    t.fieldN(card({ name: 'Ninnolo', typeLine: 'Artifact', oracleText: '' }), 3); re(t); re(t);
    expect(scriptFor(b.card).statics.noUntap).toBeFalsy();
  });
});

describe('ondata 30 statiche: regole cambiate', () => {
  cardTest('Marvin, Murderous Mimic', 'ha le abilità attivate delle altre tue creature', (t) => {
    t.field(creature('Arciere', 1, 1, '{T}: Arciere deals 1 damage to any target.'));
    t.field(creature('Elfo', 1, 1, '{T}: Add {G}.'));
    const m = put(t, creature('Marvin', 2, 2, "Marvin has all activated abilities of creatures you control that don't have the same name as Marvin."));
    const s = scriptFor(m.card);
    expect([s.activated.length, s.manaAbilities.length]).toEqual([1, 1]);
    t.g.battlefield = t.g.battlefield.filter((x) => x.obj === m); re(t);
    expect(scriptFor(m.card).activated.length).toBe(0);
  });
  cardTest('Tatterkite', 'niente segnalini', (t) => {
    const x = put(t, creature('Aquilone', 2, 1, "This creature can't have counters put on it."));
    play(t, spell('Put two +1/+1 counters on target creature.', 'Crescita'), [T(x)]); settle(t);
    expect(pt(t, x)).toBe('2/1');
  });
  cardTest('Karplusan Strider', 'non si bersaglia con magie blu o nere', (t) => {
    const x = put(t, creature('Passo', 3, 4, "This creature can't be the target of blue or black spells."), 1);
    const no = spell('~ deals 3 damage to target creature.', 'Nero', true, { colors: ['B'] });
    expect(() => play(t, no, [T(x)])).toThrow();
    play(t, bolt, [T(x)]); settle(t);
    expect(t.perm(x).damage).toBe(3);
  });
  cardTest('Gravebane Zombie', 'torna in cima al grimorio invece di morire', (t) => {
    const x = put(t, creature('Zombi', 3, 2, "If this creature would die, put it on top of its owner's library instead."));
    play(t, bolt, [T(x)]); settle(t);
    expect([t.g.players[0].library[0].id, t.g.players[0].graveyard.some((o) => o.id === x.id)]).toEqual([x.id, false]);
  });
  cardTest('Exquisite Archangel', 'invece di perdere torna a 40', (t) => {
    const a = put(t, creature('Arcangelo', 5, 5, 'If you would lose the game, instead exile this creature and your life total becomes equal to your starting life total.'));
    t.g.players[0].life = 2;
    play(t, bolt, [{ kind: 'player', id: 0 }]); settle(t);
    expect([t.life(0), t.g.players[0].lost, t.onField(a)]).toEqual([40, false, false]);
  });
  cardTest('Lotus Vale', 'entra solo sacrificando due terre STAPpate', (t) => {
    const c = card({ name: 'Valle', typeLine: 'Land', oracleText: "If this land would enter, sacrifice two untapped lands instead. If you do, put this land onto the battlefield. If you don't, put it into its owner's graveyard.\n{T}: Add three mana of any one color." });
    ok(c);
    const a = t.hand(c); t.act({ type: 'playLand', card: a.id }, 0);
    expect(t.onField(a)).toBe(false);
    t.g.players[0].landsPlayed = 0; t.fieldN(forest, 2);
    const b = t.hand(c); t.act({ type: 'playLand', card: b.id }, 0);
    expect(t.fieldNames(0)).toEqual(['Valle']);
  });
  cardTest('The Rack', 'il giocatore scelto subisce danno nel suo mantenimento', (t) => {
    const r = play(t, card({ name: 'Ruota', typeLine: 'Artifact', oracleText: "As this artifact enters, choose an opponent.\nAt the beginning of the chosen player's upkeep, this artifact deals X damage to that player, where X is 3 minus the number of cards in their hand." })); settle(t);
    expect(t.perm(r).enchantedPlayer).toBeGreaterThan(0);
  });
});
void goblin;

describe('ondata 30 statiche: programmi', () => {
  const saga = (n: string, o: string) => card({ name: n, typeLine: 'Enchantment', oracleText: `When ${n} enters, ${o}` });
  const art = card({ name: 'Gingillo', typeLine: 'Artifact', oracleText: '', cmc: 2 });
  const fill = (t: Table) => {
    for (const p of [0, 1, 2]) {
      t.field(bear, p); t.field(creature('Orco', 4, 4, 'When Orco enters, draw a card.', { cmc: 5 }), p); t.field(art, p); t.fieldN(forest, 3, p);
      t.field(creature('Umano', 1, 1, '', { typeLine: 'Creature — Human Shapeshifter Doctor' }), p);
      t.g.players[p].hand.push(...t.fieldN(bear, 0, p));
      for (const c of [bear, art, forest, bolt]) { const o = { id: t.g.nextId++, card: c, owner: p, isCommander: false } as CardObject; t.g.players[p].graveyard.push(o); t.g.players[p].hand.push({ ...o, id: t.g.nextId++ }); t.g.players[p].library.unshift({ ...o, id: t.g.nextId++ }); }
      t.g.players[p].energy = 3;
    }
  };
  for (const human of [false, true]) it(`nessun programma si blocca (${human ? 'umano' : 'IA'})`, { timeout: 240000 }, () => {
    const bad: string[] = [];
    for (const x of progTexts30()) {
      const c = saga('Prova', `${x}.`);
      if (scriptFor(c as never).unsupported.length) continue;
      const t = table({ human, library: 8 });
      fill(t);
      const n0 = t.g.log.length;
      const ids = () => t.g.players.flatMap((p) => [...p.library, ...p.hand, ...p.graveyard, ...p.exile, ...p.commandZone]).concat(t.g.battlefield.map((y) => y.obj)).map((o) => o.id);
      try {
        t.cast(c, { noResolve: true }); settle(t);
        const l = ids();
        if (t.g.stack.length) bad.push(`pila: ${x}`);
        if (new Set(l).size !== l.length) bad.push(`doppioni: ${x}`);
        if (process.env.VEDI && new RegExp(process.env.VEDI).test(x)) console.log(`${x}\n   ${t.g.log.slice(n0).map((y) => (typeof y === 'string' ? y : (y as { text: string }).text)).join(' | ').slice(0, 700)}`);
      } catch (e) { bad.push(`${x}: ${String((e as Error).stack).slice(0, 160)}`); }
    }
    if (process.env.VEDI) bad.push('fine');
    expect(bad).toEqual([]);
  });
  cardTest('Transcendence', 'guadagni il doppio dei punti vita persi', (t) => {
    put(t, ench('Trascendenza', "You don't lose the game for having 0 or less life.\nWhenever you lose life, you gain 2 life for each 1 life you lost."));
    t.cast(spell('Target player loses 3 life.', 'Sorso'), { by: 0, targets: [{ kind: 'player', id: 0 }], noResolve: true }); settle(t);
    expect(t.g.players[0].life).toBe(43);
  });
  cardTest("Chandra's Incinerator", 'i danni non da combattimento colpiscono anche una creatura di quel giocatore', (t) => {
    put(t, creature('Inceneritore', 6, 6, 'Whenever a source you control deals noncombat damage to an opponent, Inceneritore deals that much damage to target creature or planeswalker that player controls.'));
    const b = t.field(bear, 1); const o = t.field(bear, 2);
    t.cast(bolt, { targets: [{ kind: 'player', id: 1 }], noResolve: true }); settle(t);
    expect([b, o].map((x) => t.g.battlefield.some((y) => y.obj.id === x.id))).toEqual([false, true]);
  });
  cardTest('Elspeth Conquers Death', 'il costo in più vale fino al tuo prossimo turno', (t) => {
    ok(card({ name: 'Elspeth', typeLine: 'Enchantment — Saga', oracleText: '(As this Saga enters and after your draw step, add a lore counter.)\nI — Noncreature spells your opponents cast cost {2} more to cast until your next turn.' }));
    t.cast(card({ name: 'Morte', typeLine: 'Enchantment', oracleText: 'When Morte enters, noncreature spells your opponents cast cost {2} more to cast until your next turn.' }), { noResolve: true }); settle(t);
    const c = t.hand(bolt, 1), m = t.hand(bolt, 0);
    expect([costOf(t.g, c).generic, costOf(t.g, m).generic]).toEqual([2, 0]);
  });
  cardTest('Behold the Unspeakable', 'malus e tassa sugli attacchi fino al tuo prossimo turno', (t) => {
    const b = t.field(bear, 1), m = t.field(bear);
    for (const x of ["creatures you don't control get -2/-0 until your next turn.", "until your next turn, creatures can't attack you unless their controller pays {2} for each of those creatures.", 'until your next turn, creatures your opponents control attack each combat if able.']) { t.cast(card({ name: 'Visione', typeLine: 'Enchantment', oracleText: `When Visione enters, ${x}` }), { noResolve: true }); settle(t); re(t); }
    expect([pt(t, b), pt(t, m), t.g.emblems?.length]).toEqual(['0/2', '2/2', 3]);
    startTurn30(t.g, 1); expect(t.g.emblems?.length).toBe(3);
    startTurn30(t.g, 0); re(t); expect([pt(t, b), t.g.emblems?.length]).toEqual(['2/2', 0]);
  });
  cardTest('Muldrotha, the Gravetide', 'una carta dal cimitero per ogni tipo di permanente', (t) => {
    put(t, creature('Mul', 6, 6, 'During each of your turns, you may play a land and cast a permanent spell of each permanent type from your graveyard.'));
    const a = t.grave(bear), b = t.grave(bear); const e = t.grave(ench('Aura vecchia', '')); const s0 = t.grave(bolt);
    const can = () => [a, b, e, s0].map((x) => castableCards(t.g, 0).includes(x));
    expect(can()).toEqual([true, true, true, false]);
    t.fieldN(forest, 4); t.cast(a); settle(t);
    expect(can()).toEqual([false, false, true, false]);
  });
  cardTest('Serra Paragon', 'la carta giocata dal cimitero poi si esilia e dà 2 punti vita', (t) => {
    put(t, creature('Paragone', 3, 4, 'Once during each of your turns, you may play a land from your graveyard or cast a permanent spell with mana value 3 or less from your graveyard. If you do, it gains "When Paragone is put into a graveyard from the battlefield, exile it and you gain 2 life."'.replace('When Paragone', 'When this permanent')));
    const a = t.grave(bear); t.grave(creature('Grosso', 5, 5, '', { cmc: 5 }));
    t.fieldN(forest, 4); t.cast(a); settle(t);
    t.cast(spell('Destroy target creature.'), { targets: [T(a)], noResolve: true }); settle(t);
    expect([t.exileNames(), t.g.players[0].life]).toEqual([['Orso'], 42]);
  });
  cardTest('Aluren', 'tutti lanciano gratis e come con lampo le creature piccole', (t) => {
    put(t, ench('Aluren', 'Any player may cast creature spells with mana value 3 or less without paying their mana costs and as though they had flash.'));
    const c = t.hand(creature('Orso', 2, 2, '', { manaCost: '{1}{G}' }), 1), d = t.hand(creature('Grosso', 5, 5, '', { cmc: 5, manaCost: '{5}' }), 1);
    expect([costOf(t.g, c), costOf(t.g, d)].map((x) => x.generic + x.pips.length)).toEqual([0, 5]);
  });
  cardTest('Maralen, Fae Ascendant', 'una magia esiliata questo turno si lancia gratis, una sola volta', (t) => {
    const m = put(t, creature('Maralen', 4, 5, 'Whenever Maralen attacks, exile the top two cards of target opponent\'s library.\nOnce each turn, you may cast a spell with mana value less than or equal to the number of Elves and Faeries you control from among cards exiled with Maralen this turn without paying its mana cost.', { typeLine: 'Creature — Elf Faerie' }));
    const os = [1, 2].map(() => { const o = t.obj(creature('Topo', 1, 1, '', { cmc: 1, manaCost: '{B}' }), 1); t.g.players[1].exile.push(o); return o; });
    (t.perm(m).x11 ??= {}).exw25 = os.map((o) => o.id) as never; t.perm(m).x11!.exT30 = Object.fromEntries(os.map((o) => [o.id, t.g.turn])) as never;
    expect([os.map((o) => castableCards(t.g, 0).includes(o)), costOf(t.g, os[0]).pips.length]).toEqual([[true, true], 0]);
    t.cast(os[0], { by: 0 }); settle(t);
    expect([t.fieldNames(0).filter((x) => x === 'Topo').length, castableCards(t.g, 0).includes(os[1])]).toEqual([1, false]);
  });
  cardTest('Keranos, God of Storms', 'solo la prima carta pescata nel tuo turno', (t) => {
    put(t, ench('Keranos', 'Reveal the first card you draw on each of your turns. Whenever you reveal a land card this way, draw a card. Whenever you reveal a nonland card this way, Keranos deals 3 damage to any target.'));
    t.g.players[0].library.unshift(t.obj(forest));
    const n = t.g.players[0].hand.length;
    t.cast(spell('Draw a card.'), { noResolve: true }); settle(t);
    expect(t.g.players[0].hand.length - n).toBe(2);
    t.cast(spell('Draw a card.'), { noResolve: true }); settle(t);
    expect(t.g.players[0].hand.length - n).toBe(3);
  });
  cardTest('Phyrexian Hydra', 'danni sostituiti: segnalini -1/-1, +1/+1 tolti, radiazioni, carte esiliate', (t) => {
    const a = put(t, creature('Idra', 7, 7, 'If damage would be dealt to Idra, prevent that damage. Put a -1/-1 counter on Idra for each 1 damage prevented this way.'));
    const b = put(t, creature('Sciame', 0, 0, "If damage would be dealt to Sciame while it has a +1/+1 counter on it, prevent that damage, remove that many +1/+1 counters from it, then give each player a rad counter for each +1/+1 counter removed this way."), 0, { counters: 5 });
    for (const x of [a, b]) { t.cast(bolt, { targets: [T(x)], noResolve: true }); settle(t); }
    expect([pt(t, a), pt(t, b), t.perm(a).damage, Number((t.g.players[2] as unknown as { x11: { rad22: number } }).x11.rad22)]).toEqual(['4/4', '2/2', 0, 3]);
  });
  cardTest('Aether Refinery', 'energia raddoppiata, o una in più', (t) => {
    put(t, ench('Raffineria', 'If you would get one or more {E}, you get twice that many {E} instead.')); put(t, ench('Centrale', 'If you would get one or more {E}, you get that many plus one {E} instead.'));
    t.cast(spell('You get {E}{E}.'), { noResolve: true }); settle(t);
    expect(t.g.players[0].energy).toBe(6);
  });
  cardTest('Thief of Blood', 'toglie i segnalini a tutti e li prende', (t) => {
    const a = t.field(bear, 1, { counters: 3 }); const b = t.field(bear, 0, { counters: 1 });
    const l = play(t, creature('Ladro', 1, 1, 'As Ladro enters, remove all counters from all permanents. Ladro enters with a +1/+1 counter on it for each counter removed this way.')); re(t);
    expect([pt(t, a), pt(t, b), pt(t, l)]).toEqual(['2/2', '2/2', '5/5']);
  });
  cardTest('Ward of Bones', 'chi ha più creature di te non ne lancia altre', (t) => {
    put(t, ench('Ossa', "Each opponent who controls more creatures than you can't cast creature spells. The same is true for artifacts and enchantments."));
    const c = t.hand(bear, 1), d = t.hand(bear, 2);
    t.field(bear, 1);
    expect([c, d].map((o) => castable30(t.g, o.owner, o))).toEqual([false, true]);
  });
  cardTest('Yuriko, Blade of the Mighty', 'doppio attacco solo a chi attacca un giocatore da sola', (t) => {
    put(t, ench('Lama', 'Whenever a creature you control attacks a player alone, it gains double strike until end of turn.'));
    const [a, b, c] = [t.field(bear), t.field(bear), t.field(bear)];
    t.g.step = 'attack'; t.act({ type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 1 }, { attacker: b.id, defender: 2 }, { attacker: c.id, defender: 2 }] } as never);
    expect(t.g.stack.filter((x) => x.kind === 'trigger').map((x) => x.subject)).toEqual([a.id]);
  });
  cardTest('Aeon Chronicler', 'sospesa con X segnalini tempo; ogni segnalino tolto fa pescare', (t) => {
    t.fieldN(forest, 3);
    const c = card({ name: 'Cronista', typeLine: 'Creature — Avatar', manaCost: '{3}{U}{U}', cmc: 5, oracleText: "Suspend X—{X}{G}. X can't be 0.\nWhenever a time counter is removed from Cronista while it's exiled, draw a card." });
    ok(c);
    const o = t.hand(c);
    t.act({ type: 'suspend', card: o.id });
    expect([t.g.suspended?.map((x) => x.time), t.exileNames()]).toEqual([[2], ['Cronista']]);
    timeOff30(t.g, 0, o, 1); const n = t.g.players[0].hand.length; settle(t);
    expect(t.g.players[0].hand.length).toBe(n + 1);
  });
  cardTest('Gorex, the Tombshell', 'riprende una carta esiliata per pagarlo', (t) => {
    const g = put(t, creature('Gorex', 4, 4, 'When Gorex dies, choose a card at random exiled with Gorex and put that card into its owner\'s hand.'));
    const b = t.obj(bear); t.g.players[0].exile.push(b); (g.x11 ??= {}).delvIds30 = [b.id] as never;
    t.cast(spell('Destroy target creature.'), { targets: [T(g)], noResolve: true }); settle(t);
    expect([t.exileNames(), t.handNames()]).toEqual([[], ['Orso']]);
  });
});
