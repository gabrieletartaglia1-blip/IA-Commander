import { describe, expect } from 'vitest';
import { channelableCards, colorsOf, costOf, decide, graveReturnable, hasKw, perform, power, scriptFor, toughness, type GameState } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 28: registro degli eventi del turno, costi non di mana, "invece", restrizioni e colori generali.

const elf = creature('Elfo', 1, 1, '', { typeLine: 'Creature — Elf Druid' });
const bear = creature('Orso', 2, 2);
const ench = (name: string, oracleText: string) => card({ name, typeLine: 'Enchantment', oracleText });
const art = (name: string, oracleText = '') => card({ name, typeLine: 'Artifact', oracleText });
const swamp = card({ name: 'Swamp', typeLine: 'Basic Land — Swamp', oracleText: '({T}: Add {B}.)' });
const mountain = card({ name: 'Mountain', typeLine: 'Basic Land — Mountain', oracleText: '({T}: Add {R}.)' });
const island = card({ name: 'Island', typeLine: 'Basic Land — Island', oracleText: '({T}: Add {U}.)' });
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'] });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const step = (g: GameState) => perform(g, g.waitingFor, g.stack.length ? (g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' }) : g.step === 'block' ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
const endTurn = (g: GameState) => { const n = g.turn; perform(g, 0, { type: 'endTurn' }); for (let i = 0; i < 100 && g.turn === n; i++) step(g); };
const attack = (t: Table, ids: number[], defender = 1) => {
  t.act({ type: 'goToCombat' });
  t.act({ type: 'declareAttackers', attacks: ids.map((attacker) => ({ attacker, defender })) });
};
const ok = (t: { oracleText: string; name: string }) => expect(scriptFor(t as never).unsupported).toEqual([]);

describe('ondata 28: registro del turno', () => {
  cardTest('Brimstone Volley', '5 danni se una creatura è morta in questo turno, altrimenti 3', (t) => {
    const volley = spell('~ deals 3 damage to any target.\nMorbid — ~ deals 5 damage instead if a creature died this turn.', 'Raffica');
    ok(volley);
    const b = t.life(1);
    t.cast(volley, { targets: [{ kind: 'player', id: 1 }] });
    expect(t.life(1)).toBe(b - 3);
    t.cast(bolt, { targets: [perm(t.field(elf, 1))] });
    t.cast(volley, { targets: [{ kind: 'player', id: 1 }] });
    expect(t.life(1)).toBe(b - 8);
  });
  cardTest('Akoum Hellkite', 'conta la terra entrata, non il bersaglio', (t) => {
    t.field(creature('Drago', 4, 4, 'Landfall — Whenever a land you control enters, ~ deals 1 damage to any target. If that land is a Mountain, ~ deals 2 damage instead.'));
    const tot = () => [1, 2, 3].reduce((n, p) => n + t.life(p), 0) - t.g.battlefield.filter((x) => x.controller).reduce((n, x) => n + x.damage, 0);
    const a = tot();
    perform(t.g, 0, { type: 'playLand', card: t.hand(mountain).id });
    for (let i = 0; i < 10 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    expect(a - tot()).toBe(2);
  });
  cardTest('Massacre Girl, Known Killer', 'usa la costituzione che la creatura aveva morendo', (t) => {
    t.field(creature('Ragazza', 4, 4, 'Whenever a creature an opponent controls dies, if its toughness was less than 1, draw a card.'));
    t.cast(bolt, { targets: [perm(t.field(elf, 1))] });
    expect(t.g.players[0].hand).toHaveLength(0);
    t.castText('Target creature gets -2/-2 until end of turn.', [perm(t.field(elf, 1))]);
    expect(t.g.players[0].hand).toHaveLength(1);
  });
  cardTest('Hapatra, Vizier of Poisons', 'una pedina per ogni volta che metti segnalini -1/-1', (t) => {
    t.field(creature('Hapatra', 2, 2, 'Whenever you put one or more -1/-1 counters on a creature, create a 1/1 green Snake creature token with deathtouch.'));
    t.castText('Put two -1/-1 counters on target creature.', [perm(t.field(creature('Muro', 0, 5), 1))]);
    expect(t.g.battlefield.filter((x) => x.controller === 0 && x.obj.card.name.includes('Snake'))).toHaveLength(1);
  });
  cardTest('Parting Thoughts', 'conta i segnalini che la creatura distrutta aveva', (t) => {
    const c = t.field(bear, 1, { counters: 2 });
    const l = t.life(0);
    t.castText('Destroy target creature. You draw X cards and you lose X life, where X is the number of counters on that creature.', [perm(c)]);
    expect(t.g.players[0].hand).toHaveLength(2);
    expect(t.life(0)).toBe(l - 2);
  });
  cardTest('Goblin Negotiation', 'pedine pari al danno in eccesso', (t) => {
    t.castText('~ deals 5 damage to target creature. Create a number of 1/1 red Goblin creature tokens equal to the amount of excess damage dealt to that creature this way.', [perm(t.field(bear, 1))]);
    expect(t.g.battlefield.filter((x) => x.controller === 0 && x.obj.card.name.includes('Goblin'))).toHaveLength(3);
  });
  cardTest('Bottle-Cap Blast', '"that many" è il danno in eccesso', (t) => {
    t.castText('~ deals 5 damage to any target. If excess damage was dealt to a permanent this way, create that many tapped Treasure tokens.', [perm(t.field(bear, 1))]);
    expect(t.g.battlefield.filter((x) => x.controller === 0 && x.obj.card.typeLine.includes('Treasure'))).toHaveLength(3);
  });
  cardTest('Adrenaline Jockey', 'solo chi lancia fuori dal proprio turno subisce danno', (t) => {
    t.field(creature('Fantino', 3, 3, "Whenever a player casts a spell, if it's not their turn, ~ deals 4 damage to them."));
    const l = t.life(0);
    t.cast(spell('You gain 1 life.', 'Vita'));
    expect(t.life(0)).toBe(l + 1);
  });
  cardTest('Skyfire Phoenix', 'l\'innesco funziona dal cimitero', (t) => {
    const f = t.grave(creature('Fenice', 3, 3, 'When you cast your commander, return ~ from your graveyard to the battlefield.'));
    const c = t.hand(bear);
    c.isCommander = true;
    t.cast(c);
    expect(t.onField(f)).toBe(true);
  });
  cardTest('Shelinda, Yevon Acolyte', '"Otherwise" segue l\'esito di prima, non quello dopo il segnalino', (t) => {
    const s = t.field(creature('Shelinda', 2, 2, "Whenever another creature you control enters, put a +1/+1 counter on that creature if its power is less than ~'s power. Otherwise, put a +1/+1 counter on ~."));
    const e = t.cast(elf);
    expect(t.perm(e).counters).toBe(1);
    expect(t.perm(s).counters ?? 0).toBe(0);
    t.cast(bear);
    expect(t.perm(s).counters).toBe(1);
  });
});

describe('ondata 28: condizioni su più effetti', () => {
  cardTest('Arterial Flow', 'senza la condizione non succede nessuno dei due effetti', (t) => {
    const text = 'If you control a Swamp, each opponent loses 2 life and you gain 2 life.';
    const [a, b] = [t.life(0), t.life(1)];
    t.castText(text);
    expect([t.life(0), t.life(1)]).toEqual([a, b]);
    t.field(swamp);
    t.castText(text);
    expect([t.life(0), t.life(1)]).toEqual([a + 2, b - 2]);
  });
  cardTest('Unholy Annex', 'altrimenti perdi 2 punti vita e basta', (t) => {
    const a = t.life(0);
    t.castText('Draw a card. If you control a Demon, each opponent loses 2 life and you gain 2 life. Otherwise, you lose 2 life.');
    expect(t.life(0)).toBe(a - 2);
    t.field(creature('Demone', 5, 5, '', { typeLine: 'Creature — Demon' }));
    t.castText('Draw a card. If you control a Demon, each opponent loses 2 life and you gain 2 life. Otherwise, you lose 2 life.');
    expect(t.life(0)).toBe(a);
  });
});

describe('ondata 28: conteggi dopo gli effetti che li precedono', () => {
  cardTest('Spellbound Dragon', 'X è il valore di mana della carta appena scartata', (t) => {
    const d = t.field(creature('Drago', 3, 5, "Whenever ~ attacks, draw a card, then discard a card. ~ gets +X/+0 until end of turn, where X is the discarded card's mana value."));
    t.g.players[0].library = [];
    t.top(creature('Gigante', 7, 7, '', { cmc: 7 }));
    attack(t, [d.id]);
    t.resolve();
    if (t.choice()) t.pick([0]);
    expect(power(t.perm(d))).toBe(10);
  });
  cardTest("Death's Approach", 'conta il cimitero di chi controlla la creatura incantata', (t) => {
    const c = t.field(creature('Gigante', 7, 7), 1);
    t.grave(bear, 1); t.grave(elf, 1); t.grave(bear, 0);
    t.cast(card({ name: 'Approccio', typeLine: 'Enchantment — Aura', oracleText: "Enchant creature\nEnchanted creature gets -X/-X, where X is the number of creature cards in its controller's graveyard." }), { targets: [perm(c)] });
    expect(power(t.perm(c))).toBe(5);
  });
});

describe('ondata 28: costi non di mana', () => {
  cardTest('Cauldron Familiar', 'si riprende dal cimitero sacrificando un Cibo', (t) => {
    const cat = t.grave(creature('Gatto', 1, 1, 'Sacrifice a Food: Return ~ from your graveyard to the battlefield.'));
    expect(graveReturnable(t.g, 0)).toHaveLength(0);
    const food = t.field(card({ name: 'Food', typeLine: 'Artifact — Food', oracleText: '' }));
    t.act({ type: 'graveReturn', card: cat.id });
    t.resolve();
    expect(t.onField(cat)).toBe(true);
    expect(t.onField(food)).toBe(false);
  });
  cardTest('Salvage Titan', 'non può esiliare sé stesso per pagarsi', (t) => {
    const ti = t.grave(card({ name: 'Titano', typeLine: 'Artifact Creature — Golem', oracleText: 'Exile three artifact cards from your graveyard: Return ~ from your graveyard to your hand.', power: '6', toughness: '4' }));
    t.grave(art('A')); t.grave(art('B'));
    expect(graveReturnable(t.g, 0)).toHaveLength(0);
    t.grave(art('C'));
    t.act({ type: 'graveReturn', card: ti.id });
    t.resolve();
    expect(t.g.players[0].hand.map((o) => o.id)).toEqual([ti.id]);
    expect(t.exileNames(0).sort()).toEqual(['A', 'B', 'C']);
  });
  cardTest('Skullport Merchant', "sacrifica un'altra creatura o un artefatto, mai sé stesso", (t) => {
    const m = t.field(creature('Mercante', 1, 4, 'Sacrifice another creature or an artifact: Draw a card.'));
    expect(() => t.activate(m)).toThrow();
    const a = t.field(art('Ninnolo'));
    t.activate(m);
    if (t.choice()) t.pick([0]);
    expect(t.onField(a)).toBe(false);
    expect(t.g.players[0].hand).toHaveLength(1);
  });
  cardTest('Forensic Researcher', 'raccogliere prove 3 esilia abbastanza valore di mana', (t) => {
    const r = t.field(creature('Ricercatore', 3, 3, "Collect evidence 3: Tap target creature you don't control."));
    const v = t.field(bear, 1);
    t.grave(creature('Uno', 1, 1, '', { cmc: 1 }));
    expect(() => t.activate(r, 0, { targets: [perm(v)] })).toThrow();
    t.grave(creature('Due', 1, 1, '', { cmc: 2 }));
    t.activate(r, 0, { targets: [perm(v)] });
    expect(t.perm(v).tapped).toBe(true);
    expect(t.g.players[0].graveyard).toHaveLength(0);
  });
  cardTest('Sky Hussar', 'previsione: resta in mano, una volta per turno', (t) => {
    const h = t.hand(creature('Ussaro', 4, 3, 'Forecast — Tap two untapped white and/or blue creatures you control, Reveal ~ from your hand: Draw a card.'));
    expect(channelableCards(t.g, 0)).toHaveLength(0);
    t.fieldN(creature('Fante', 1, 1, '', { colors: ['W'] }), 2);
    t.act({ type: 'channel', card: h.id });
    t.resolve();
    expect(t.g.players[0].hand).toHaveLength(2);
    expect(t.g.players[0].hand.some((o) => o.id === h.id)).toBe(true);
    expect(channelableCards(t.g, 0)).toHaveLength(0);
  });
  cardTest('Constant Mists', 'il riscatto si paga con una terra', (t) => {
    const l = t.field(swamp);
    const m = t.hand(spell('Buyback—Sacrifice a land.\nYou gain 2 life.', 'Nebbie'));
    t.cast(m, { buyback: true });
    expect(t.onField(l)).toBe(false);
    expect(t.g.players[0].hand.map((o) => o.id)).toEqual([m.id]);
  });
  cardTest("Patrician's Scorn", 'gratis dopo una sola altra magia bianca', (t) => {
    const s = t.hand(spell("If you've cast another white spell this turn, you may cast this spell without paying its mana cost.\nDestroy all enchantments.", 'Sdegno', true, { manaCost: '{3}{W}', cmc: 4, colors: ['W'] }));
    const e = t.field(ench('Aura', ''), 1);
    t.cast(spell('You gain 1 life.', 'Preghiera', false, { colors: ['W'] }));
    t.cast(s, { alt10: true } as never);
    expect(t.onField(e)).toBe(false);
  });
});

describe('ondata 28: "invece"', () => {
  cardTest('Take the Fall', 'il secondo ramo colpisce lo stesso bersaglio', (t) => {
    const c = t.field(creature('Gigante', 6, 6), 1);
    t.field(creature('Ladro', 1, 1, '', { typeLine: 'Creature — Human Rogue' }));
    t.castText('Target creature gets -1/-0 until end of turn. It gets -4/-0 until end of turn instead if you control an outlaw.', [perm(c)]);
    expect(power(t.perm(c))).toBe(2);
  });
  cardTest('Fatal Push', 'arriva a 4 solo con Rivolta', (t) => {
    const text = 'Destroy target creature if it has mana value 2 or less.\nRevolt — Destroy that creature if it has mana value 4 or less instead if a permanent left the battlefield under your control this turn.';
    const c = t.field(creature('Quattro', 4, 4, '', { cmc: 4 }), 1);
    t.castText(text, [perm(c)]);
    expect(t.onField(c)).toBe(true);
    t.cast(bolt, { targets: [perm(t.field(elf))] });
    t.castText(text, [perm(c)]);
    expect(t.onField(c)).toBe(false);
  });
  cardTest('Serpentine Curve', 'i segnalini vanno sulla pedina appena creata', (t) => {
    t.grave(bolt);
    t.castText('Create a 0/0 green and blue Fractal creature token. Put X +1/+1 counters on it, where X is one plus the total number of instant and sorcery cards you own in exile and in your graveyard.');
    const f = t.g.battlefield.find((x) => x.obj.card.name.includes('Fractal'))!;
    expect(power(f)).toBe(2);
  });
});

describe('ondata 28: regole continue', () => {
  cardTest('Reverence', 'le creature deboli non attaccano te, ma gli altri sì', (t) => {
    t.field(ench('Riverenza', "Creatures with power 2 or less can't attack you."), 1);
    const c = t.field(bear);
    expect(() => attack(t, [c.id], 1)).toThrow();
    t.act({ type: 'declareAttackers', attacks: [{ attacker: c.id, defender: 2 }] });
    expect(t.g.attacks).toHaveLength(1);
  }, { human: true });
  cardTest('Darkest Hour', 'tutte le creature sono nere', (t) => {
    const c = t.field(creature('Verde', 2, 2, '', { colors: ['G'] }), 1);
    t.field(ench('Ora', 'All creatures are black.'));
    t.cast(spell('You gain 1 life.'));
    expect(colorsOf(t.perm(c).obj)).toEqual(['B']);
  });
  cardTest('Grounded', 'la creatura incantata perde volare', (t) => {
    const c = t.field(creature('Falco', 1, 1, 'Flying'), 1);
    t.cast(card({ name: 'A terra', typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature\nEnchanted creature loses flying.' }), { targets: [perm(c)] });
    expect(hasKw(t.perm(c).obj, 'flying')).toBe(false);
  });
  cardTest('Citanul Hierophants', 'le creature danno mana', (t) => {
    t.field(creature('Ierofante', 3, 2, 'Creatures you control have "{T}: Add {G}."'));
    const c = t.field(bear);
    t.cast(spell('You gain 1 life.'));
    t.act({ type: 'activateMana', perm: c.id });
    expect(t.g.players[0].manaPool).toEqual(['G']);
  });
  cardTest('Tarmogoyf', 'forza e costituzione dai tipi nei cimiteri', (t) => {
    const g = t.field(creature('Lhurgoyf', 0, 1, "~'s power is equal to the number of card types among cards in all graveyards and its toughness is equal to that number plus 1.", { power: '*', toughness: '1+*' }));
    t.grave(bear, 1); t.grave(swamp, 2);
    t.cast(spell('You gain 1 life.'));
    expect([power(t.perm(g)), toughness(t.perm(g))]).toEqual([3, 4]);
  });
  cardTest('Skullcrack', 'il danno non si previene', (t) => {
    t.field(ench('Scudo', 'Prevent all damage that would be dealt to you.'), 1);
    const l = t.life(1);
    t.cast(bolt, { targets: [{ kind: 'player', id: 1 }] });
    expect(t.life(1)).toBe(l);
    t.castText("Damage can't be prevented this turn. ~ deals 3 damage to any target.", [{ kind: 'player', id: 1 }]);
    expect(t.life(1)).toBe(l - 3);
  });
  cardTest('Switcheroo', 'scambia il controllo di due creature', (t) => {
    const [a, b] = [t.field(elf), t.field(bear, 1)];
    t.castText('Exchange control of target creature you control and target creature an opponent controls.', [perm(a), perm(b)]);
    expect([t.perm(a).controller, t.perm(b).controller]).toEqual([1, 0]);
  });
  cardTest('Polar Kraken', 'mantenimento cumulativo: senza terre si sacrifica', (t) => {
    const k = t.field(creature('Kraken', 11, 11, 'Cumulative upkeep—Sacrifice a land.'));
    t.field(island);
    for (let i = 0; i < 4; i++) { const n = t.g.turn; if (t.g.active === 0) endTurn(t.g); else for (let j = 0; j < 100 && t.g.turn === n; j++) step(t.g); }
    for (let j = 0; j < 20 && t.g.active === 0 && t.g.stack.length; j++) step(t.g);
    expect(t.onField(k)).toBe(true);
    expect(t.g.players[0].graveyard.map((o) => o.card.name)).toContain('Island');
  });
  cardTest('Letture scartate', 'una frase capita a metà resta segnata come non gestita', () => {
    for (const x of [
      spell('Draw X cards. For each card drawn this way, discard a card unless you sacrifice a permanent.', 'Rune', false, { manaCost: '{X}{U}' }),
      spell("Destroy target artifact, enchantment, or land. If a land was destroyed this way, its controller may search their library for up to two basic land cards, put them onto the battlefield tapped, then shuffle. Otherwise, its controller may search their library for a basic land card, put it onto the battlefield tapped, then shuffle.", 'Furia'),
      art('Corteccia', "As long as equipped creature's toughness is greater than its power, it assigns combat damage equal to its toughness rather than its power.\nEquip {1}"),
    ]) expect(scriptFor(x).unsupported.length).toBeGreaterThan(0);
  });
  cardTest('Costi', 'Avatar of Might costa {6} in meno se un avversario ha quattro creature in più', (t) => {
    const a = t.hand(creature('Avatar', 8, 8, 'If an opponent controls at least four more creatures than you, this spell costs {6} less to cast.', { manaCost: '{6}{G}{G}', cmc: 8 }));
    expect(costOf(t.g, a).generic).toBe(6);
    t.fieldN(elf, 4, 2);
    expect(costOf(t.g, a).generic).toBe(0);
  });
});
