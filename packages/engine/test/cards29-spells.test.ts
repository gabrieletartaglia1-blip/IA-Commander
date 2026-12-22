import { describe, expect } from 'vitest';
import { decide, findPerm, hasKw, legalTargets, perform, power, scriptFor, toughness } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 29: istantanei e stregonerie letti per intero (programmi `pg29`).

const elf = creature('Elfo', 1, 1, '', { typeLine: 'Creature — Elf Druid', colors: ['G'] });
const bear = creature('Orso', 2, 2, '', { colors: ['G'] });
const giant = creature('Gigante', 5, 5, '', { typeLine: 'Creature — Giant', cmc: 6, colors: ['R'] });
const rock = card({ name: 'Sasso', typeLine: 'Artifact', oracleText: '', cmc: 3 });
const aura = card({ name: 'Velo', typeLine: 'Enchantment', oracleText: '', cmc: 2 });
const mountain = card({ name: 'Mountain', typeLine: 'Basic Land — Mountain', oracleText: '({T}: Add {R}.)' });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const pl = (id: number) => ({ kind: 'player' as const, id });
const mine = (t: Table, p: number, n: string) => t.g.battlefield.filter((x) => x.controller === p && x.obj.card.name.includes(n));
/** Lascia decidere all'IA tutto quello che resta in pila. */
const drain = (t: Table) => { for (let i = 0; i < 60 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor)); };

describe('ondata 29: oggetti e giocatori già nominati', () => {
  cardTest('Crumble', 'la vita va a chi controllava l\'artefatto, pari al valore di mana', (t) => {
    const l = t.life(1);
    t.castText("Destroy target artifact. It can't be regenerated. That artifact's controller gains life equal to its mana value.", [perm(t.field(rock, 1))]);
    expect(t.graveNames(1)).toContain('Sasso');
    expect(t.life(1)).toBe(l + 3);
  });
  cardTest('Backlash', 'danno pari alla forza a chi controlla la creatura', (t) => {
    const g = t.field(giant, 2), l = t.life(2);
    t.castText('Tap target untapped creature. That creature deals damage equal to its power to its controller.', [perm(g)]);
    expect(t.perm(g).tapped).toBe(true);
    expect(t.life(2)).toBe(l - 5);
  });
  cardTest('Blood Money', 'solo le creature non pedina distrutte danno un Tesoro', (t) => {
    t.field(bear, 1); t.field(giant, 0);
    t.field(creature('Tenace', 1, 1, 'Indestructible'), 2);
    t.castText('Create a 1/1 white Soldier creature token.');
    t.castText('Destroy all creatures. For each nontoken creature destroyed this way, you create a tapped Treasure token.');
    expect(t.g.battlefield.filter((x) => x.controller === 0 && x.obj.card.typeLine.includes('Treasure'))).toHaveLength(2);
  });
  cardTest('Descent of the Dragons', 'ogni controllore riceve il proprio Drago', (t) => {
    t.field(bear, 1); t.field(bear, 2);
    t.castText('Destroy any number of target creatures. For each creature destroyed this way, its controller creates a 4/4 red Dragon creature token with flying.');
    expect([0, 1, 2, 3].map((p) => mine(t, p, 'Dragon').length)).toEqual([0, 1, 1, 0]);
  });
  cardTest('Fiery Annihilation', '"that creature" resta la creatura anche dopo l\'Equipaggiamento', (t) => {
    const g = t.field(creature('Muro', 0, 5), 1);
    const eq = t.field(card({ name: 'Spada', typeLine: 'Artifact — Equipment', oracleText: 'Equip {1}' }), 1);
    t.perm(eq).attachedTo = g.id;
    t.castText('~ deals 5 damage to target creature. Exile up to one target Equipment attached to that creature. If that creature would die this turn, exile it instead.', [perm(g)]);
    expect(t.exileNames(1).sort()).toEqual(['Muro', 'Spada']);
  });
  cardTest('Red Sun\'s Twilight', '"those tokens" sono le copie, non gli artefatti distrutti', (t) => {
    t.field(rock, 1);
    t.castText("Destroy up to two target artifacts. For each artifact destroyed this way, create a token that's a copy of it. Those tokens gain haste. Exile them at the beginning of the next end step.");
    const c = mine(t, 0, 'Sasso');
    expect(c).toHaveLength(1);
    expect(hasKw(c[0].obj, 'haste')).toBe(true);
  });
  cardTest('Curious Herd', 'conta gli artefatti dell\'avversario scelto, non i tuoi', (t) => {
    t.fieldN(rock, 3, 0); t.fieldN(rock, 2, 1);
    t.castText('Choose target opponent. You create X 3/3 green Beast creature tokens, where X is the number of artifacts that player controls.', [pl(1)]);
    expect(mine(t, 0, 'Beast')).toHaveLength(2);
  });
  cardTest('Waiting in the Weeds', 'ognuno conta le proprie terre', (t) => {
    const forest = card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' });
    t.fieldN(forest, 2, 0); t.field(forest, 1);
    t.castText('Each player creates a 1/1 green Cat creature token for each untapped Forest they control.');
    expect([0, 1, 2].map((p) => mine(t, p, 'Cat').length)).toEqual([2, 1, 0]);
  });
});

describe('ondata 29: condizioni e "invece"', () => {
  cardTest('Cinder Strike', 'con il costo pagato 4 danni invece di 2', (t) => {
    const s = spell("As an additional cost to cast this spell, you may blight 1.\n~ deals 2 damage to target creature. It deals 4 damage to that creature instead if this spell's additional cost was paid.", 'Brace');
    expect(scriptFor(s).unsupported).toEqual([]);
    const g = t.field(giant, 1);
    t.cast(s, { targets: [perm(g)] });
    expect(t.perm(g).damage).toBe(2);
    t.field(creature('Mulo', 3, 3), 0);
    t.cast(s, { targets: [perm(t.field(creature('Muro', 0, 4), 1))], kicked: true });
    expect(t.graveNames(1)).toContain('Muro');
  });
  cardTest('Anoint with Affliction', 'guarda il valore di mana, o i veleni di chi la controlla', (t) => {
    const s = 'Exile target creature if it has mana value 3 or less.\nCorrupted — Exile that creature instead if its controller has three or more poison counters.';
    const g = t.field(giant, 1);
    t.castText(s, [perm(g)]);
    expect(t.onField(g)).toBe(true);
    t.g.players[1].poison = 3;
    t.castText(s, [perm(g)]);
    expect(t.exileNames(1)).toContain('Gigante');
  });
  cardTest('Earth\'s Mightiest Heroes', 'senza potenziamento una sola creatura, il resto nel cimitero', (t) => {
    for (const c of [bear, giant, elf]) t.top(c);
    t.castText('Reveal the top three cards of your library. You may put a creature card from among them onto the battlefield. If you control a Dragon, put any number of creature cards from among them onto the battlefield instead. Put the rest into your graveyard.');
    expect(t.fieldNames(0)).toHaveLength(1);
    expect(t.graveNames(0).filter((n) => /Orso|Elfo|Gigante/.test(n))).toHaveLength(2);
  });
  cardTest('Extinction Event', 'solo il valore di mana della parità scelta', (t) => {
    const a = t.field(giant, 1), b = t.field(creature('Dispari', 1, 1, '', { cmc: 3 }), 1);
    t.castText('Choose odd or even. Exile each creature with mana value of the chosen quality.');
    expect([t.onField(a), t.onField(b)]).toEqual([false, true]);
  });
});

describe('ondata 29: bersagli', () => {
  cardTest('Cut Down', 'forza più costituzione al massimo 5', (t) => {
    const a = t.field(bear, 1), b = t.field(giant, 1);
    const s = scriptFor(spell('Destroy target creature with total power and toughness 5 or less.', 'Taglio')).spellEffects[0];
    const ids = legalTargets(t.g, 0, s).map((x) => x.id);
    expect(ids).toContain(a.id);
    expect(ids).not.toContain(b.id);
  });
  cardTest('Power Word Kill', '"non-A, non-B" vale per tutti', (t) => {
    const d = t.field(creature('Drago', 4, 4, '', { typeLine: 'Creature — Dragon' }), 1), a = t.field(creature('Angelo', 4, 4, '', { typeLine: 'Creature — Angel' }), 1), o = t.field(bear, 1);
    const s = scriptFor(spell('Destroy target non-Angel, non-Demon, non-Devil, non-Dragon creature.', 'Parola')).spellEffects[0];
    const ids = legalTargets(t.g, 0, s).map((x) => x.id);
    expect(ids).toEqual([o.id]);
    expect(ids).not.toContain(d.id + a.id);
  });
  cardTest('Suit Up', 'il filtro largo non accetta un artefatto che non è un Veicolo', (t) => {
    const r = t.field(rock, 0), c = t.field(bear, 0);
    const s = scriptFor(spell('Until end of turn, target creature or Vehicle becomes an artifact creature with base power and toughness 4/5.', 'Tuta')).spellEffects[0];
    const ids = legalTargets(t.g, 0, s).map((x) => x.id);
    expect(ids).toEqual([c.id]);
    expect(ids).not.toContain(r.id);
  });
  cardTest('Mutant\'s Prey', 'la lotta usa la forza di tutte e due', (t) => {
    const a = t.field(bear, 0, { counters: 1 }), b = t.field(bear, 1);
    t.castText('Target creature you control with a +1/+1 counter on it fights target creature an opponent controls.', [perm(a), perm(b)]);
    expect(t.graveNames(1)).toContain('Orso');
    expect(t.perm(a).damage).toBe(2);
  });
  cardTest('Unsubstantiate', 'riprende una magia in pila', (t) => {
    const s = t.cast(spell('You gain 5 life.', 'Vita', true), { by: 0, noResolve: true });
    const it = t.g.stack.find((x) => x.source === s)!;
    const l = t.life(0);
    t.castText("Return target spell or creature to its owner's hand.", [{ kind: 'stack', id: it.id }], { by: 0, instant: true });
    expect(t.handNames(0)).toContain('Vita');
    expect(t.life(0)).toBe(l);
  });
});

describe('ondata 29: scelte', () => {
  cardTest('Agonizing Memories', 'scegli tu due carte, che tornano in cima nell\'ordine deciso', (t) => {
    const [a, b] = [t.hand(bear, 1), t.hand(giant, 1), t.hand(elf, 1)];
    t.castText("Look at target player's hand and choose two cards from it. Put them on top of that player's library in any order.", [pl(1)]);
    const ids = (t.choice() as { ids: number[] }).ids;
    t.pick([ids.indexOf(a.id), ids.indexOf(b.id)]);
    const o = (t.choice() as { ids: number[] }).ids;
    t.pick([o.indexOf(b.id), o.indexOf(a.id)]);
    expect(t.g.players[1].library.slice(0, 2).map((x) => x.id)).toEqual([b.id, a.id]);
    expect(t.handNames(1)).toEqual(['Elfo']);
  }, { human: true });
  cardTest('Counterspell con pagamento', 'chi paga tiene la magia e vale "If they do"', (t) => {
    t.fieldN(mountain, 3, 1);
    t.g.active = t.g.waitingFor = 1;
    const s = t.cast(spell('You gain 5 life.', 'Vita', true), { by: 1, noResolve: true });
    const it = t.g.stack.find((x) => x.source === s)!;
    t.g.waitingFor = 0;
    const l = t.life(1);
    t.castText('Counter target spell unless its controller pays {2}. If they do, you create a Clue token.', [{ kind: 'stack', id: it.id }], { by: 0, instant: true });
    drain(t);
    expect(t.life(1)).toBe(l + 5);
    expect(t.g.battlefield.filter((x) => x.controller === 0 && x.obj.card.typeLine.includes('Clue'))).toHaveLength(1);
  });
  cardTest('Browbeat', 'se nessuno accetta il danno si pesca; se qualcuno accetta no', (t) => {
    const s = 'Any player may have ~ deal 5 damage to them. If no one does, you draw three cards.';
    for (const p of t.g.players) p.life = 10;
    t.castText(s);
    expect(t.g.players[0].hand).toHaveLength(3);
    for (const p of t.g.players) p.life = 40;
    t.castText(s);
    expect(t.g.players[0].hand).toHaveLength(3);
    expect(t.g.players.filter((p) => p.life === 35)).toHaveLength(1);
  });
  cardTest('Plea for Power', 'vince l\'opzione più votata', (t) => {
    t.castText('Will of the council — Starting with you, each player votes for time or knowledge. If time gets more votes, take an extra turn after this one. If knowledge gets more votes or the vote is tied, draw three cards.');
    expect(t.g.players[0].hand).toHaveLength(3);
    expect(t.g.extraTurns ?? []).toHaveLength(0);
  });
  cardTest('Show and Tell', 'ognuno mette la propria carta sotto il proprio controllo', (t) => {
    t.hand(giant, 0); t.hand(bear, 1); t.hand(rock, 2);
    t.castText('Each player may put an artifact, creature, enchantment, or land card from their hand onto the battlefield.');
    expect([0, 1, 2].map((p) => t.fieldNames(p))).toEqual([['Gigante'], ['Orso'], ['Sasso']]);
  });
  cardTest('Steam Augury', 'due pile: una in mano, l\'altra nel cimitero', (t) => {
    t.castText('Reveal the top five cards of your library and separate them into two piles. An opponent chooses one of those piles. Put that pile into your hand and the other into your graveyard.');
    const h = t.g.players[0].hand.length, g = t.g.players[0].graveyard.filter((o) => o.card.name === 'Forest').length;
    expect(h + g).toBe(5);
    expect(h).toBeGreaterThan(0);
  });
});

describe('ondata 29: effetti che durano, copie, zone', () => {
  cardTest('Turn to Frog', 'perde abilità e forza fino a fine turno', (t) => {
    const f = t.field(creature('Falco', 4, 4, 'Flying'), 1);
    t.castText('Until end of turn, target creature loses all abilities and becomes a blue Frog with base power and toughness 1/1.', [perm(f)]);
    const x = t.perm(f);
    expect([power(x), toughness(x), hasKw(x.obj, 'flying')]).toEqual([1, 1, false]);
    const n = t.g.turn;
    perform(t.g, 0, { type: 'endTurn' });
    for (let i = 0; i < 60 && t.g.turn === n; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    const y = findPerm(t.g, f.id)!;
    expect([power(y), hasKw(y.obj, 'flying')]).toEqual([4, true]);
  });
  cardTest('Scale Up', 'col Sovraccarico vale per tutte le tue creature', (t) => {
    const a = t.field(elf, 0), b = t.field(bear, 0);
    const s = spell('Until end of turn, target creature you control becomes a green Wurm with base power and toughness 6/4.\nOverload {0}', 'Crescita');
    expect(scriptFor(s).unsupported).toEqual([]);
    t.cast(s, { alt10: true, targets: [] });
    expect([a, b].map((o) => power(t.perm(o)))).toEqual([6, 6]);
  });
  cardTest('Bygone Marvels', 'copie al lancio solo se la condizione vale', (t) => {
    const s = spell('When you cast this spell, copy it if you gained life this turn.\nDraw a card.', 'Eco');
    t.cast(s);
    expect(t.g.players[0].hand).toHaveLength(1);
    t.castText('You gain 1 life.');
    t.cast(s);
    expect(t.g.players[0].hand).toHaveLength(3);
  });
  cardTest('Fierce Retribution', 'Fendere costa di più e toglie le parole tra parentesi', (t) => {
    const s = spell('Cleave {5}{W}\nDestroy target [attacking] creature.', 'Giustizia', true, { manaCost: '{1}{W}', cmc: 2 });
    expect(scriptFor(s)).toMatchObject({ unsupported: [], kicker: '{4}', kickedReplaces: true });
    void t;
  });
  cardTest('Necromentia', 'conta solo le carte esiliate dalla mano', (t) => {
    t.hand(bear, 1); t.grave(bear, 1); t.field(bear, 1);
    t.castText('Choose a creature card name. Search target opponent\'s graveyard, hand, and library for any number of cards with that name and exile them. That player shuffles, then draws a card for each card exiled from their hand this way.', [pl(1)]);
    const ch = t.choice() as { options: string[] };
    t.pick([ch.options.indexOf('Orso')]);
    t.pick([0, 1]);
    expect(t.exileNames(1)).toEqual(['Orso', 'Orso']);
    expect(t.g.players[1].hand).toHaveLength(1);
  }, { human: true });
  cardTest('Debt to the Deathless', 'guadagni tutta la vita persa', (t) => {
    const l = t.life(0);
    t.castText('Each opponent loses 4 life. You gain life equal to the life lost this way.');
    expect(t.life(0)).toBe(l + 12);
  });
  cardTest('Open the Vaults', 'ognuno riprende le proprie', (t) => {
    t.grave(rock, 1); t.grave(aura, 2); t.grave(bear, 1);
    t.castText("Return all artifact and enchantment cards from all graveyards to the battlefield under their owners' control.");
    expect([t.fieldNames(1), t.fieldNames(2), t.graveNames(1)]).toEqual([['Sasso'], ['Velo'], ['Orso']]);
  });
});
