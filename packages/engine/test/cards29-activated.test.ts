import { describe, expect } from 'vitest';
import { hasKw, perform, power, decide, scriptFor, toughness, typeLine, type CardObject, type GameState } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Ondata 29: permanenti con abilità attivate (di mana, normali e di lealtà).

const art = (name: string, oracleText = '', extra = {}) => card({ name, typeLine: 'Artifact', oracleText, ...extra });
const land = (name: string, oracleText = '', typeLine = 'Land') => card({ name, typeLine, oracleText });
const walker = (name: string, oracleText: string, loyalty = 5) => card({ name, typeLine: `Legendary Planeswalker — ${name}`, oracleText, loyalty: String(loyalty) } as never);
const elf = creature('Elfo', 1, 1, '', { typeLine: 'Creature — Elf Druid' });
const bear = creature('Orso', 2, 2);
const bolt = spell('~ deals 3 damage to any target.', 'Fulmine', true, { colors: ['R'] });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const you = (id: number) => ({ kind: 'player' as const, id });
/** Mette sul campo una carta controllando che il motore ne legga tutto il testo. */
const put = (t: Table, c: Parameters<Table['field']>[0], owner = 0, o = {}): CardObject => { if (typeof c !== 'string') expect(scriptFor(c).unsupported).toEqual([]); return t.field(c, owner, o); };
const step = (g: GameState) => perform(g, g.waitingFor, g.stack.length ? (g.stack.at(-1)!.controller === g.waitingFor ? { type: 'resolve' } : { type: 'pass' }) : g.step === 'block' ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
const endTurn = (g: GameState) => { const n = g.turn; perform(g, 0, { type: 'endTurn' }); for (let i = 0; i < 100 && g.turn === n; i++) step(g); };
const pt = (t: Table, o: CardObject) => [power(t.perm(o)), toughness(t.perm(o))];

describe('ondata 29: permanenti che si trasformano', () => {
  cardTest('Mishra\'s Factory', 'diventa una creatura fino a fine turno e resta una terra', (t) => {
    const f = put(t, land('Fabbrica', '{T}: Add {C}.\n{0}: ~ becomes a 2/2 Assembly-Worker artifact creature until end of turn. It\'s still a land.\n{T}: Target Assembly-Worker creature gets +1/+1 until end of turn.'));
    t.activate(f, 0);
    expect(pt(t, f)).toEqual([2, 2]);
    expect(typeLine(t.perm(f).obj)).toMatch(/Land/);
    expect(typeLine(t.perm(f).obj)).toMatch(/Creature/);
    t.activate(f, 1, { targets: [perm(f)] });
    expect(pt(t, f)).toEqual([3, 3]);
    endTurn(t.g);
    expect(typeLine(t.perm(f).obj)).not.toMatch(/Creature/);
  });
  cardTest('Figure of Destiny', 'sale di livello solo se è già uno Spirito', (t) => {
    const f = put(t, creature('Figura', 1, 1, '{0}: ~ becomes a Kithkin Spirit with base power and toughness 2/2.\n{0}: If ~ is a Spirit, it becomes a Kithkin Spirit Warrior with base power and toughness 4/4.', { typeLine: 'Creature — Kithkin' }));
    t.activate(f, 1);
    expect(pt(t, f)).toEqual([1, 1]);
    t.activate(f, 0);
    expect(pt(t, f)).toEqual([2, 2]);
    t.activate(f, 1);
    expect(pt(t, f)).toEqual([4, 4]);
    endTurn(t.g);
    expect(pt(t, f)).toEqual([4, 4]);
  });
  cardTest('Omnibian', 'il bersaglio diventa una Rana 3/3 e poi torna com\'era', (t) => {
    const o = put(t, creature('Rana', 3, 3, '{T}: Target creature becomes a Frog with base power and toughness 3/3 until end of turn.'));
    const e = t.field(elf, 1);
    t.activate(o, 0, { targets: [perm(e)] });
    expect(pt(t, e)).toEqual([3, 3]);
    expect(typeLine(t.perm(e).obj)).toMatch(/Frog/);
    endTurn(t.g);
    expect(pt(t, e)).toEqual([1, 1]);
  });
  cardTest('Liquimetal Coating', 'un permanente diventa anche artefatto', (t) => {
    const o = put(t, art('Rivestimento', '{T}: Target permanent becomes an artifact in addition to its other types until end of turn.'));
    const e = t.field(elf, 1);
    t.activate(o, 0, { targets: [perm(e)] });
    expect(typeLine(t.perm(e).obj)).toMatch(/Artifact/);
    expect(typeLine(t.perm(e).obj)).toMatch(/Creature/);
    t.castText('Destroy target artifact.', [perm(e)]);
    expect(t.onField(e)).toBe(false);
  });
});

describe('ondata 29: mana con condizioni', () => {
  cardTest('Boseiju, Who Shelters All', 'la magia pagata con quel mana non si può neutralizzare', (t) => {
    put(t, land('Rifugio', '{T}: Add {R}. If that mana is spent on an instant or sorcery spell, that spell can\'t be countered.'));
    const a = t.life(1);
    const b = t.cast({ ...bolt, manaCost: '{R}', cmc: 1 }, { targets: [you(1)], noResolve: true });
    const on = (o: CardObject) => [{ kind: 'stack' as const, id: t.g.stack.find((x) => x.source.id === o.id)!.id }];
    expect(() => t.castText('Counter target spell.', on(b), { instant: true })).toThrow();
    t.resolve();
    expect(t.life(1)).toBe(a - 3);
    // Senza quel mana si neutralizza eccome.
    t.castText('Counter target spell.', on(t.cast(bolt, { targets: [you(1)], noResolve: true })), { instant: true });
    expect(t.life(1)).toBe(a - 3);
  });
  cardTest('Generator Servant', 'dà rapidità alla creatura lanciata con quel mana', (t) => {
    const g = put(t, creature('Servitore', 2, 1, '{T}, Sacrifice ~: Add {C}{C}. If any of that mana is spent on a creature spell, it gains haste until end of turn.'));
    const c = t.hand({ ...bear, manaCost: '{2}' });
    t.act({ type: 'tapForMana', perm: g.id } as never);
    t.cast(c);
    expect(t.onField(c)).toBe(true);
    expect(hasKw(t.perm(c).obj, 'haste')).toBe(true);
  });
  cardTest('Food Chain', 'dà uno in più del valore di mana della creatura esiliata, solo per creature', (t) => {
    const f = put(t, card({ name: 'Catena', typeLine: 'Enchantment', oracleText: 'Exile a creature you control: Add X mana of any one color, where X is 1 plus the exiled creature\'s mana value. Spend this mana only to cast creature spells.' }));
    const b = t.field({ ...bear, cmc: 2 });
    t.activate(f, 0);
    expect(t.onField(b)).toBe(false);
    expect(t.g.players[0].manaPool).toHaveLength(3);
  });
});

describe('ondata 29: costi e requisiti', () => {
  cardTest('Necropolis', 'tanti segnalini quanto il valore di mana della carta esiliata', (t) => {
    const n = put(t, creature('Necropoli', 0, 1, 'Defender\nExile a creature card from your graveyard: Put X +0/+1 counters on ~, where X is the exiled card\'s mana value.'));
    t.grave({ ...bear, cmc: 4 });
    t.activate(n, 0);
    expect(pt(t, n)).toEqual([0, 5]);
    expect(t.exileNames(0)).toEqual(['Orso']);
  });
  cardTest('Priest of Forgotten Gods', 'solo gli avversari perdono vita e sacrificano', (t) => {
    const p = put(t, creature('Sacerdote', 1, 2, '{T}, Sacrifice two other creatures: Any number of target players each lose 2 life and sacrifice a creature of their choice. You add {B}{B} and draw a card.'));
    t.fieldN(elf, 2); const e = t.field(bear, 1);
    const l = [t.life(0), t.life(1)];
    t.activate(p, 0);
    expect([t.life(0), t.life(1)]).toEqual([l[0], l[1] - 2]);
    expect(t.onField(e)).toBe(false);
    expect(t.onField(p)).toBe(true);
    expect(t.g.players[0].hand).toHaveLength(1);
  });
  cardTest('Birthing Pod', 'cerca una creatura che costa uno in più di quella sacrificata', (t) => {
    const p = put(t, art('Baccello', '{T}, Sacrifice a creature: Search your library for a creature card with mana value equal to 1 plus the sacrificed creature\'s mana value, put that card onto the battlefield, then shuffle. Activate only as a sorcery.'));
    t.top({ ...bear, name: 'Quattro', cmc: 4 }); t.top({ ...bear, name: 'Tre', cmc: 3 });
    const e = t.field({ ...bear, cmc: 2 });
    t.activate(p, 0);
    expect(t.onField(e)).toBe(false);
    expect(t.fieldNames(0)).toContain('Tre');
    expect(t.fieldNames(0)).not.toContain('Quattro');
  });
  cardTest('Mercadian Lift', 'X segnalini tolti, una creatura di quel valore', (t) => {
    const m = put(t, art('Montacarichi', '{0}: Put a winch counter on ~.\n{T}, Remove X winch counters from ~: You may put a creature card with mana value X from your hand onto the battlefield.'));
    t.hand({ ...bear, cmc: 2 });
    t.activate(m, 0); t.activate(m, 0);
    t.activate(m, 1, { x: 2 } as never);
    expect(t.fieldNames(0)).toContain('Orso');
  });
  cardTest('Angel\'s Herald', 'una sola creatura di tre colori non paga tre sacrifici', (t) => {
    const h = put(t, creature('Araldo', 1, 1, '{T}, Sacrifice a green creature, a white creature, and a blue creature: Draw three cards.'));
    t.field({ ...bear, colors: ['G', 'W', 'U'] });
    try { t.activate(h, 0); } catch { /* mossa non legale */ }
    expect(t.g.players[0].hand).toHaveLength(0);
    t.field({ ...bear, colors: ['W'] }); t.field({ ...bear, colors: ['U'] });
    t.activate(h, 0);
    expect(t.g.players[0].hand).toHaveLength(3);
  });
  cardTest('Tinder Wall', 'colpisce la creatura che stava bloccando anche se si è sacrificato', (t) => {
    const w = put(t, creature('Muro', 0, 3, 'Defender\nSacrifice ~: It deals 2 damage to target creature it\'s blocking.'), 1);
    const a = t.field(bear);
    t.act({ type: 'goToCombat' });
    t.act({ type: 'declareAttackers', attacks: [{ attacker: a.id, defender: 1 }] });
    for (let i = 0; i < 10 && !(t.g.step === 'block' && t.g.waitingFor === 1); i++) step(t.g);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: w.id, attacker: a.id }] }, 1);
    t.g.waitingFor = 1;
    perform(t.g, 1, { type: 'activate', perm: w.id, ability: 0, targets: [perm(a)] });
    t.resolve();
    expect(t.onField(w)).toBe(false);
    expect(t.onField(a)).toBe(false);
  });
});

describe('ondata 29: danni, segnalini e copie', () => {
  cardTest('Duggan, Private Detective', 'il doppio della SUA forza, non di quella del bersaglio', (t) => {
    const d = put(t, creature('Investigatore', 3, 3, '{T}: ~ deals damage equal to twice its power to another target creature.'));
    const m = t.field(creature('Muraglia', 0, 9), 1);
    t.activate(d, 0, { targets: [perm(m)] });
    expect(t.perm(m).damage).toBe(6);
  });
  cardTest('Circle of Protection', 'previene solo il prossimo danno', (t) => {
    const c = put(t, card({ name: 'Cerchio', typeLine: 'Enchantment', oracleText: '{0}: The next time a red source of your choice would deal damage to you this turn, prevent that damage.' }));
    const l = t.life(0);
    t.cast(bolt, { targets: [you(0)], noResolve: true });
    t.activate(c, 0);
    expect(t.life(0)).toBe(l);
    t.cast(bolt, { targets: [you(0)] });
    expect(t.life(0)).toBe(l - 3);
  });
  cardTest('Mirrorwood Treefolk', 'il danno prevenuto finisce altrove', (t) => {
    const m = put(t, creature('Specchio', 2, 4, '{0}: The next time damage would be dealt to ~ this turn, that damage is dealt to any target instead.'));
    const l = t.life(1);
    t.activate(m, 0, { targets: [you(1)] });
    t.cast(bolt, { targets: [perm(m)] });
    expect(t.perm(m).damage).toBe(0);
    expect(t.life(1)).toBe(l - 3);
  });
  cardTest('Armor Thrull', 'un segnalino +1/+2', (t) => {
    const a = put(t, creature('Thrull', 1, 3, '{T}, Sacrifice ~: Put a +1/+2 counter on target creature.'));
    const e = t.field(elf);
    t.activate(a, 0, { targets: [perm(e)] });
    expect(pt(t, e)).toEqual([2, 3]);
  });
  cardTest('Rhys the Redeemed', 'copia ogni pedina creatura', (t) => {
    const r = put(t, creature('Rhys', 1, 1, '{0}: Create a 1/1 green and white Elf Warrior creature token.\n{T}: For each creature token you control, create a token that\'s a copy of that creature.'));
    t.activate(r, 0); t.activate(r, 0);
    t.activate(r, 1);
    expect(t.fieldNames(0)).toHaveLength(5);
    expect(t.fieldNames(0).filter((n) => n === 'Rhys')).toHaveLength(1);
  });
  cardTest('Shapesharer', 'copia fino al tuo prossimo turno', (t) => {
    const s = put(t, creature('Mutaforma', 1, 1, '{0}: Target Shapeshifter becomes a copy of target creature until your next turn.', { typeLine: 'Creature — Shapeshifter' }));
    const m = t.field(creature('Gigante', 6, 6), 1);
    t.activate(s, 0, { targets: [perm(s), perm(m)] });
    expect(pt(t, s)).toEqual([6, 6]);
    endTurn(t.g);
    expect(pt(t, s)).toEqual([6, 6]);
  });
  cardTest('Naga Fleshcrafter', 'le altre creature copiano quella che ha preso il segnalino', (t) => {
    const n = t.grave(creature('Naga', 2, 2, 'Renew — {0}, Exile ~ from your graveyard: Put a +1/+1 counter on target nonlegendary creature you control. Each other creature you control becomes a copy of that creature until end of turn. Activate only as a sorcery.'));
    expect(scriptFor(n.card).unsupported).toEqual([]);
    const a = t.field(creature('Gigante', 5, 5)), b = t.field(elf), l = t.field(creature('Regina', 1, 1, '', { typeLine: 'Legendary Creature — Elf' }));
    t.act({ type: 'graveReturn', card: n.id } as never);
    t.act({ type: 'resolve', targets: [perm(a)] } as never);
    expect(pt(t, a)).toEqual([6, 6]);
    expect([b, l].map((x) => t.perm(x).obj.card.name)).toEqual(['Gigante', 'Gigante']);
    expect(pt(t, b)).toEqual([5, 5]);
  });
  cardTest('Cold Storage', 'rimette in campo le creature esiliate con sé', (t) => {
    const c = put(t, art('Cella', '{0}: Exile target creature you control.\nSacrifice ~: Return each creature card exiled with ~ to the battlefield under your control.'));
    const a = t.field(bear), b = t.field(elf);
    t.activate(c, 0, { targets: [perm(a)] }); t.activate(c, 0, { targets: [perm(b)] });
    expect(t.exileNames(0).sort()).toEqual(['Elfo', 'Orso']);
    t.activate(c, 1);
    expect(t.fieldNames(0).sort()).toEqual(['Elfo', 'Orso']);
  });
});

describe('ondata 29: contromagie, ricerche e planeswalker', () => {
  cardTest('Mistfolk', 'neutralizza solo le magie che lo bersagliano', (t) => {
    const m = put(t, creature('Nebbia', 1, 2, '{0}: Counter target spell that targets ~.'));
    const b = t.cast(bolt, { targets: [perm(m)], noResolve: true });
    t.activate(m, 0, { targets: [{ kind: 'stack', id: t.g.stack.find((x) => x.source.id === b.id)!.id }] });
    expect(t.perm(m).damage).toBe(0);
    expect(t.graveNames(0)).toContain('Fulmine');
  });
  cardTest('Arcum Dagsson', 'cerca chi controllava la creatura sacrificata', (t) => {
    const a = put(t, creature('Arcum', 2, 2, '{T}: Target artifact creature\'s controller sacrifices it. That player may search their library for a noncreature artifact card, put it onto the battlefield, then shuffle.'));
    const v = t.field(creature('Automa', 1, 1, '', { typeLine: 'Artifact Creature — Construct' }), 1);
    t.top(art('Reliquia'), 1); t.top(art('Mia reliquia'), 0);
    t.activate(a, 0, { targets: [perm(v)] });
    expect(t.onField(v)).toBe(false);
    expect(t.fieldNames(1)).toEqual(['Reliquia']);
    expect(t.fieldNames(0)).toEqual(['Arcum']);
  });
  cardTest('Aether Vial', 'mette una creatura del valore giusto', (t) => {
    const v = put(t, art('Fiala', '{0}: Put a charge counter on ~.\n{T}: You may put a creature card with mana value equal to the number of charge counters on ~ from your hand onto the battlefield.'));
    t.hand({ ...bear, cmc: 2 }); t.hand({ ...elf, cmc: 1 });
    t.activate(v, 0);
    t.activate(v, 1);
    expect(t.fieldNames(0).sort()).toEqual(['Elfo', 'Fiala']);
  });
  cardTest('Goblin Welder', 'scambia un artefatto sul campo con uno nel cimitero', (t) => {
    const w = put(t, creature('Saldatore', 1, 1, '{T}: Choose target artifact a player controls and target artifact card in that player\'s graveyard. If both targets are still legal as this ability resolves, that player simultaneously sacrifices the artifact and returns the artifact card to the battlefield.'));
    const a = t.field(art('Rottame')); t.grave(art('Colosso', '', { cmc: 9 }));
    t.activate(w, 0, { targets: [perm(a)] });
    expect(t.fieldNames(0).sort()).toEqual(['Colosso', 'Saldatore']);
    expect(t.graveNames(0)).toEqual(['Rottame']);
  });
  cardTest('Jace, the Mind Sculptor', 'pesca tre e rimette due carte; l\'ultima esilia il grimorio', (t) => {
    const j = put(t, walker('Jace', '0: Draw three cards, then put two cards from your hand on top of your library in any order.\n−1: Return target creature to its owner\'s hand.\n−12: Exile all cards from target player\'s library, then that player shuffles their hand into their library.'));
    const n = t.g.players[0].library.length;
    t.perm(j).loyalty = 13;
    t.activate(j, 0);
    expect(t.g.players[0].hand).toHaveLength(1);
    expect(t.g.players[0].library).toHaveLength(n - 1);
    endTurn(t.g);
    for (let i = 0; i < 400 && !(t.g.active === 0 && t.g.step === 'main1' && !t.g.stack.length); i++) step(t.g);
    t.hand(elf, 1);
    const h = t.g.players[1].hand.length;
    t.activate(j, 2, { targets: [you(1)] });
    expect(t.g.players[1].library).toHaveLength(h);
    expect(t.g.players[1].hand).toHaveLength(0);
  });
  cardTest('Oko', 'Alce 3/3 senza abilità, per sempre', (t) => {
    const o = put(t, walker('Oko', '+1: Target artifact or creature loses all abilities and becomes a green Elk creature with base power and toughness 3/3.'));
    const d = t.field(creature('Drago', 7, 7, 'Flying'), 1);
    t.activate(o, 0, { targets: [perm(d)] });
    expect(pt(t, d)).toEqual([3, 3]);
    expect(hasKw(t.perm(d).obj, 'flying')).toBe(false);
    endTurn(t.g);
    expect(pt(t, d)).toEqual([3, 3]);
  });
});
