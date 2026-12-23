import { describe, expect } from 'vitest';
import type { Card } from '@iac/cards';
import { decide, perform, scriptFor, type CardObject, type GameState } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 31, inneschi su altri eventi: fasi aggiuntive, voti, controllo, zone (mechanics/w31-trigother-*.ts), con i testi veri.
const TESTI: Record<string, Partial<Card>> = {
  "Sphinx of the Second Sun": {"name": "Sphinx of the Second Sun", "manaCost": "{6}{U}{U}", "cmc": 8, "typeLine": "Creature — Sphinx", "oracleText": "Flying\nAt the beginning of each of your postcombat main phases, there is an additional beginning phase after this phase. (The beginning phase includes the untap, upkeep, and draw steps.)", "power": "6", "toughness": "6", "colors": ["U"], "keywords": ["Flying"]},
  "Obeka, Splitter of Seconds": {"name": "Obeka, Splitter of Seconds", "manaCost": "{1}{U}{B}{R}", "cmc": 4, "typeLine": "Legendary Creature — Ogre Warlock", "oracleText": "Menace\nWhenever Obeka deals combat damage to a player, you get that many additional upkeep steps after this phase.", "power": "2", "toughness": "5", "colors": ["U", "B", "R"], "keywords": ["Menace"]},
  "Y'shtola Rhul": {"name": "Y'shtola Rhul", "manaCost": "{4}{U}{U}", "cmc": 6, "typeLine": "Legendary Creature — Cat Druid", "oracleText": "At the beginning of your end step, exile target creature you control, then return it to the battlefield under its owner's control. Then if it's the first end step of the turn, there is an additional end step after this step.", "power": "3", "toughness": "5", "colors": ["U"]},
  "Grudge Keeper": {"name": "Grudge Keeper", "manaCost": "{1}{B}", "cmc": 2, "typeLine": "Creature — Zombie Wizard", "oracleText": "Whenever players finish voting, each opponent who voted for a choice you didn't vote for loses 2 life.", "power": "2", "toughness": "1", "colors": ["B"]},
  "Messenger Jays": {"name": "Messenger Jays", "manaCost": "{4}{U}", "cmc": 5, "typeLine": "Creature — Bird", "oracleText": "Flying\nCouncil's dilemma — When this creature enters, starting with you, each player votes for feather or quill. Put a +1/+1 counter on this creature for each feather vote and draw a card for each quill vote. For each card drawn this way, discard a card.", "power": "2", "toughness": "1", "colors": ["U"], "keywords": ["Flying", "Council's dilemma"]},
  "Ballot Broker": {"name": "Ballot Broker", "manaCost": "{2}{W}", "cmc": 3, "typeLine": "Creature — Human Advisor", "oracleText": "While voting, you may vote an additional time. (The votes can be for different choices or for the same choice.)", "power": "2", "toughness": "3", "colors": ["W"]},
  "Strict Proctor": {"name": "Strict Proctor", "manaCost": "{1}{W}", "cmc": 2, "typeLine": "Creature — Spirit Cleric", "oracleText": "Flying\nWhenever a permanent entering causes a triggered ability to trigger, counter that ability unless its controller pays {2}.", "power": "1", "toughness": "3", "colors": ["W"], "keywords": ["Flying"]},
  "Unbound Flourishing": {"name": "Unbound Flourishing", "manaCost": "{2}{G}", "cmc": 3, "typeLine": "Enchantment", "oracleText": "Whenever you cast a permanent spell with a mana cost that contains {X}, double the value of X.\nWhenever you cast an instant or sorcery spell or activate an ability, if that spell's mana cost or that ability's activation cost contains {X}, copy that spell or ability. You may choose new targets for the copy.", "colors": ["G"], "keywords": ["Double"]},
  "Karmic Justice": {"name": "Karmic Justice", "manaCost": "{2}{W}", "cmc": 3, "typeLine": "Enchantment", "oracleText": "Whenever a spell or ability an opponent controls destroys a noncreature permanent you control, you may destroy target permanent that opponent controls.", "colors": ["W"]},
  "Ugin's Nexus": {"name": "Ugin's Nexus", "manaCost": "{5}", "cmc": 5, "typeLine": "Legendary Artifact", "oracleText": "If a player would begin an extra turn, that player skips that turn instead.\nIf Ugin's Nexus would be put into a graveyard from the battlefield, instead exile it and take an extra turn after this one."},
  "Bumi, Unleashed": {"name": "Bumi, Unleashed", "manaCost": "{3}{R}{G}", "cmc": 5, "typeLine": "Legendary Creature — Human Noble Ally", "oracleText": "Trample\nWhen Bumi enters, earthbend 4.\nWhenever Bumi deals combat damage to a player, untap all lands you control. After this phase, there is an additional combat phase. Only land creatures can attack during that combat phase.", "power": "5", "toughness": "4", "colors": ["R", "G"], "keywords": ["Trample", "Earthbend"]},
  "Toluz, Clever Conductor": {"name": "Toluz, Clever Conductor", "manaCost": "{W/U}{U}{U/B}", "cmc": 3, "typeLine": "Legendary Creature — Human Rogue", "oracleText": "When Toluz enters, it connives. (Draw a card, then discard a card. If you discarded a nonland card, put a +1/+1 counter on this creature.)\nWhenever you discard one or more cards, exile them from your graveyard.\nWhen Toluz dies, put the cards exiled with it into their owner's hand.", "power": "3", "toughness": "1", "colors": ["W", "U", "B"], "keywords": ["Connive"]},
  "Deep-Sea Kraken": {"name": "Deep-Sea Kraken", "manaCost": "{7}{U}{U}{U}", "cmc": 10, "typeLine": "Creature — Kraken", "oracleText": "This creature can't be blocked.\nSuspend 9—{2}{U} (Rather than cast this card from your hand, you may pay {2}{U} and exile it with nine time counters on it. At the beginning of your upkeep, remove a time counter. When the last is removed, you may cast it without paying its mana cost. It has haste.)\nWhenever an opponent casts a spell, if this card is suspended, remove a time counter from it.", "power": "6", "toughness": "6", "colors": ["U"], "keywords": ["Suspend"]},
  "Builder's Talent": {"name": "Builder's Talent", "manaCost": "{1}{W}", "cmc": 2, "typeLine": "Enchantment — Class", "oracleText": "(Gain the next level as a sorcery to add its ability.)\nWhen this Class enters, create a 0/4 white Wall creature token with defender.\n{W}: Level 2\nWhenever one or more noncreature, nonland permanents you control enter, put a +1/+1 counter on target creature you control.\n{4}{W}: Level 3\nWhen this Class becomes level 3, return target noncreature, nonland permanent card from your graveyard to the battlefield.", "colors": ["W"]},
  "Creature Bond": {"name": "Creature Bond", "manaCost": "{1}{U}", "cmc": 2, "typeLine": "Enchantment — Aura", "oracleText": "Enchant creature\nWhen enchanted creature dies, this Aura deals damage equal to that creature's toughness to the creature's controller.", "colors": ["U"], "keywords": ["Enchant"]},
  "Wedding Ring": {"name": "Wedding Ring", "manaCost": "{2}{W}{W}", "cmc": 4, "typeLine": "Artifact", "oracleText": "When this artifact enters, if it was cast, target opponent creates a token that's a copy of it.\nWhenever an opponent who controls an artifact named Wedding Ring draws a card during their turn, you draw a card.\nWhenever an opponent who controls an artifact named Wedding Ring gains life during their turn, you gain that much life.", "colors": ["W"]},
  "Protean Hydra": {"name": "Protean Hydra", "manaCost": "{X}{G}", "cmc": 1, "typeLine": "Creature — Hydra", "oracleText": "This creature enters with X +1/+1 counters on it.\nIf damage would be dealt to this creature, prevent that damage and remove that many +1/+1 counters from it.\nWhenever a +1/+1 counter is removed from this creature, put two +1/+1 counters on it at the beginning of the next end step.", "power": "0", "toughness": "0", "colors": ["G"]},
  "Fatespinner": {"name": "Fatespinner", "manaCost": "{1}{U}{U}", "cmc": 3, "typeLine": "Creature — Human Wizard", "oracleText": "At the beginning of each opponent's upkeep, that player chooses draw step, main phase, or combat phase. The player skips each instance of the chosen step or phase this turn.", "power": "1", "toughness": "2", "colors": ["U"]},
};
const vera = (n: string): Card => { const c = card({ colors: [], ...TESTI[n] } as Card); expect(scriptFor(c).unsupported).toEqual([]); return c; };
const run = (g: GameState) => { for (let i = 0; i < 80 && g.stack.length; i++) perform(g, g.waitingFor, decide(g, g.waitingFor)); };
const step = (g: GameState) => perform(g, g.waitingFor, g.step === 'block' && !g.stack.length ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
const until = (g: GameState, f: () => boolean) => { for (let i = 0; i < 300 && !f(); i++) step(g); expect(f()).toBe(true); };
const attack = (t: Table, ids: number[], defender = 1) => { t.act({ type: 'goToCombat' }); run(t.g); t.act({ type: 'declareAttackers', attacks: ids.map((attacker) => ({ attacker, defender })) }); };
const lanciaDa = (t: Table, c: Card, by: number, o: object = {}): CardObject => { t.g.active = by; t.g.waitingFor = by; const x = t.cast(c, { by, ...o, noResolve: true }); run(t.g); return x; };
const conta = (t: Table, s: string) => t.g.log.filter((l) => l.text.includes(s)).length;
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const orso = creature('Orso', 2, 2);
const TERRA = card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '({T}: Add {B}.)' });
const sin = creature('Contabile', 1, 1, 'When ~ enters, you gain 3 life.');
const via = spell('Destroy target permanent.', 'Via', true);

describe('ondata 31: inneschi su altri eventi', () => {
  cardTest('Sphinx of the Second Sun', 'dopo la seconda fase principale: STAP, mantenimento e pescata, una volta', (t) => {
    t.field(vera('Sphinx of the Second Sun'));
    const l = t.field(TERRA, 0, { tapped: true });
    const n = t.g.players[0].library.length;
    t.act({ type: 'endTurn' });
    until(t.g, () => t.g.active !== 0);
    expect(t.perm(l).tapped).toBe(false);
    expect(n - t.g.players[0].library.length).toBe(1);
  });
  cardTest('Obeka, Splitter of Seconds', 'tanti mantenimenti in più quanto il danno, poi la seconda fase principale', (t) => {
    const o = t.field(vera('Obeka, Splitter of Seconds'));
    t.field(card({ name: 'Orologio', typeLine: 'Enchantment', oracleText: 'At the beginning of your upkeep, you gain 1 life.' }));
    const v = t.life(0), n = t.g.players[0].library.length;
    attack(t, [o.id]);
    until(t.g, () => t.g.step === 'main2' && !t.g.stack.length);
    expect(t.life(0) - v).toBe(Number(TESTI['Obeka, Splitter of Seconds'].power));
    expect(t.g.players[0].library.length).toBe(n);
    expect(t.g.active).toBe(0);
  });
  cardTest("Y'shtola Rhul", 'un solo passo finale in più, e la creatura rientra', (t) => {
    t.field(vera("Y'shtola Rhul"));
    t.field(sin);
    t.field(card({ name: 'Vespro', typeLine: 'Enchantment', oracleText: 'At the beginning of your end step, you lose 1 life.' }));
    t.act({ type: 'endTurn' });
    until(t.g, () => t.g.active !== 0);
    expect(conta(t, 'ha un altro passo finale')).toBe(1);
    expect(t.g.battlefield.filter((x) => x.controller === 0)).toHaveLength(3);
  });
  cardTest('Grudge Keeper', 'chi vota diversamente da te perde 2 punti vita; il voto in più conta', (t) => {
    t.field(vera('Grudge Keeper'));
    t.field(vera('Ballot Broker'));
    const v = [1, 2, 3].map((p) => t.life(p));
    const j = t.cast({ ...vera('Messenger Jays'), manaCost: '' }, { noResolve: true });
    run(t.g);
    const voti = t.g.x11!.esito31 as [number, string][];
    expect(voti).toHaveLength(5);
    expect(voti.filter(([p]) => p === 0)).toHaveLength(2);
    const mie = new Set(voti.filter(([p]) => p === 0).map(([, o]) => o));
    for (const p of [1, 2, 3]) expect(v[p - 1] - t.life(p)).toBe(voti.some(([q, o]) => q === p && !mie.has(o)) ? 2 : 0);
    expect(t.onField(j)).toBe(true);
  });
  cardTest('Strict Proctor', "senza {2} l'abilità d'entrata è neutralizzata", (t) => {
    t.field(vera('Strict Proctor'));
    const v = t.life(0);
    t.cast(sin, { noResolve: true }); run(t.g);
    expect(t.life(0)).toBe(v);
    t.field(TERRA); t.field(TERRA);
    t.cast(sin, { noResolve: true }); run(t.g);
    expect(t.life(0)).toBe(v + 3);
  });
  cardTest('Unbound Flourishing', 'raddoppia la X di un permanente', (t) => {
    t.field(vera('Unbound Flourishing'));
    for (let i = 0; i < 3; i++) t.field(TERRA);
    const h = t.cast(creature('Idra', 0, 0, '~ enters with X +1/+1 counters on it.', { manaCost: '{X}' }), { x: 3, noResolve: true });
    run(t.g);
    expect(t.perm(h).counters).toBe(6);
  });
  cardTest('Karmic Justice', 'solo se è un avversario a distruggere', (t) => {
    t.field(vera('Karmic Justice'));
    const a = t.field(card({ name: 'Sasso', typeLine: 'Artifact', oracleText: '' })), b = t.field(card({ name: 'Sasso2', typeLine: 'Artifact', oracleText: '' }));
    const x = t.field(orso, 1), y = t.field(orso, 2);
    t.cast(via, { targets: [perm(a)], noResolve: true }); run(t.g);
    expect(t.onField(x) && t.onField(y)).toBe(true);
    lanciaDa(t, via, 1, { targets: [perm(b)] });
    expect(t.onField(x)).toBe(false);
    expect(t.onField(y)).toBe(true);
  });
  cardTest("Ugin's Nexus", 'invece di morire va in esilio e dà un turno extra', (t) => {
    const n = t.field(vera("Ugin's Nexus"));
    t.cast(via, { targets: [perm(n)], noResolve: true }); run(t.g);
    expect(t.g.players[0].exile.some((o) => o.id === n.id)).toBe(true);
    expect(t.g.extraTurns).toEqual([0]);
  });
  cardTest('Bumi, Unleashed', 'nel combattimento in più attaccano solo le creature terra', (t) => {
    const b = t.field(vera('Bumi, Unleashed'));
    const o = t.field(orso), d = t.field(creature('Driade', 1, 1, '', { typeLine: 'Land Creature — Dryad' }));
    attack(t, [b.id]);
    until(t.g, () => t.g.step === 'main2' && !t.g.stack.length && t.g.waitingFor === 0);
    t.act({ type: 'goToCombat' });
    expect(() => t.act({ type: 'declareAttackers', attacks: [{ attacker: o.id, defender: 1 }] })).toThrow();
    t.act({ type: 'declareAttackers', attacks: [{ attacker: d.id, defender: 1 }] });
  });
  cardTest('Toluz, Clever Conductor', 'le carte scartate vanno in esilio e tornano quando muore', (t) => {
    const x = t.field(vera('Toluz, Clever Conductor'));
    t.hand(orso);
    t.castText('Discard a card.');
    run(t.g);
    expect(t.g.players[0].exile.map((o) => o.card.name)).toContain('Orso');
    t.cast(via, { targets: [perm(x)], noResolve: true }); run(t.g);
    expect(t.g.players[0].hand.map((o) => o.card.name)).toContain('Orso');
  });
  cardTest('Deep-Sea Kraken', 'sospeso, perde un segnalino a ogni magia avversaria e poi arriva', (t) => {
    const k = t.obj(vera('Deep-Sea Kraken'));
    t.g.players[0].exile.push(k);
    t.g.suspended = [{ player: 0, obj: k.id, time: 2 }];
    lanciaDa(t, sin, 1);
    expect(t.g.suspended[0].time).toBe(1);
    lanciaDa(t, sin, 1);
    expect(t.onField(k)).toBe(true);
  });
  cardTest("Builder's Talent", 'il secondo livello non scatta al primo', (t) => {
    const b = t.field(vera("Builder's Talent")), o = t.field(orso);
    t.cast(card({ name: 'Sasso', typeLine: 'Artifact', oracleText: '' }), { noResolve: true }); run(t.g);
    expect(t.perm(o).counters ?? 0).toBe(0);
    t.perm(b).obj.level = 2;
    t.cast(card({ name: 'Sasso', typeLine: 'Artifact', oracleText: '' }), { noResolve: true }); run(t.g);
    expect(t.perm(o).counters).toBe(1);
  });
  cardTest('Creature Bond', 'il controllore della creatura morta subisce danni pari alla costituzione', (t) => {
    const c = t.field(creature('Muro', 0, 5), 1), a = t.field(vera('Creature Bond'));
    t.perm(a).attachedTo = c.id;
    const v = t.life(1);
    t.cast(via, { targets: [perm(c)], noResolve: true }); run(t.g);
    expect(v - t.life(1)).toBe(5);
  });
  cardTest('Wedding Ring', "vale solo nel turno di chi ha l'altro anello", (t) => {
    t.field(vera('Wedding Ring')); t.field(vera('Wedding Ring'), 1);
    const v = t.life(0), dono = spell('You gain 2 life.', 'Dono', true);
    t.castText('Target player gains 2 life.', [{ kind: 'player', id: 1 }], { noResolve: true }); run(t.g);
    expect(t.life(0)).toBe(v);
    lanciaDa(t, dono, 1);
    expect(t.life(0)).toBe(v + 2);
  });
  cardTest('Protean Hydra', 'per ogni segnalino tolto, due alla prossima sottofase finale', (t) => {
    const h = t.field(vera('Protean Hydra'), 0, { counters: 5 });
    t.castText('Draw a card.');
    t.cast(spell('~ deals 3 damage to target creature.', 'Colpo', true), { targets: [perm(h)], noResolve: true }); run(t.g);
    expect(t.perm(h).counters).toBe(2);
    t.act({ type: 'endTurn' }); until(t.g, () => t.g.active !== 0);
    expect(t.perm(h).counters).toBe(8);
  });
  cardTest('Fatespinner', "l'avversario salta quello che sceglie", (t) => {
    t.field(vera('Fatespinner'));
    t.act({ type: 'endTurn' }); until(t.g, () => t.g.active === 1 && (t.g.step === 'main1' || t.g.step === 'main2') && !t.g.stack.length);
    expect(conta(t, 'G1 salta')).toBeGreaterThan(0);
    until(t.g, () => t.g.active === 2);
  });
});
