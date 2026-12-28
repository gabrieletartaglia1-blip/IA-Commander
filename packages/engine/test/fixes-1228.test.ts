import { describe, expect } from 'vitest';
import { decide, perform, scriptFor, type TargetRef } from '../src/index.ts';
import { card, cardTest, creature, spell, type Table } from './harness.ts';

// Segnalazioni di Gabriele del 28 dicembre 2026 (versioni 1.2.0 e 1.3.0).

const shock = card({ name: 'Stomping Ground', typeLine: 'Land — Mountain Forest', oracleText: "({T}: Add {R} or {G}.)\nAs this land enters, you may pay 2 life. If you don't, it enters tapped." });
const fetch = card({ name: 'Wooded Foothills', typeLine: 'Land', oracleText: '{T}, Pay 1 life, Sacrifice this land: Search your library for a Mountain or Forest card, put it onto the battlefield, then shuffle.' });
const landfall = card({ name: 'Prato', typeLine: 'Enchantment', oracleText: 'Landfall — Whenever a land you control enters, you gain 1 life.' });
const slowFetch = card({ name: 'Cerca lenta', typeLine: 'Sorcery', oracleText: 'Search your library for a Mountain or Forest card, put it onto the battlefield tapped, then shuffle.' });

/** Risolve la pila; quando c'è da cercare prende Stomping Ground. Si ferma sulla domanda dei punti vita. */
function search(t: Table) {
  for (let i = 0; i < 10 && t.g.stack.length; i++) {
    const c = t.choice();
    if (c?.kind === 'yesno' && c.why === 'payLand') return;
    if (c?.kind === 'opt') t.act({ type: 'resolve', pick: [c.options.findIndex((o) => o.startsWith('Stomping Ground'))] });
    else if (c?.kind === 'card') t.act({ type: 'resolve', pick: [c.ids.find((id) => t.g.players[0].library.some((o) => o.id === id && o.card.name === 'Stomping Ground'))!] });
    else if (c) t.act({ type: 'resolve', pick: ['yes'] });
    else t.act(t.g.stack.at(-1)!.controller === t.g.waitingFor ? { type: 'resolve' } : { type: 'pass' });
  }
}

describe('Shock land cercate da una fetch', () => {
  for (const pay of [true, false])
    cardTest('Stomping Ground', pay ? 'pagando 2 entra stappata' : 'senza pagare entra tappata', (t) => {
      t.field(landfall);
      const f = t.field(fetch), s = t.top(shock);
      t.activate(f, 0, { noResolve: true });
      search(t);
      expect(t.choice()).toMatchObject({ kind: 'yesno', why: 'payLand' });
      expect(t.life()).toBe(39);
      t.pick([pay ? 'yes' : 'no'] as never);
      expect(t.perm(s).tapped).toBe(!pay);
      // 40 - 1 (fetch) - 2 se paga + 1 (terra entrata)
      expect(t.life()).toBe(pay ? 38 : 40);
    }, { human: true });

  cardTest('Stomping Ground', 'se l\'effetto la mette in campo tappata non chiede niente', (t) => {
    const s = t.top(shock);
    t.cast(slowFetch, { noResolve: true });
    search(t);
    expect(t.g.stack).toHaveLength(0);
    expect(t.perm(s).tapped).toBe(true);
    expect(t.life()).toBe(40);
  }, { human: true });

  cardTest('Stomping Ground', 'l\'IA decide da sola', (t) => {
    const f = t.field(fetch), s = t.top(shock);
    t.activate(f, 0, { noResolve: true });
    for (let i = 0; i < 10 && t.g.stack.length; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    expect(t.onField(s)).toBe(true);
    expect(t.g.stack).toHaveLength(0);
  });
});

describe('Scegliere un giocatore', () => {
  cardTest('Gluntch, the Bestower', 'gli id delle carte non si confondono con quelli dei giocatori', (t) => {
    const all = t.g.players.flatMap((p) => [...p.library, ...p.hand, ...p.commandZone]);
    expect(Math.min(...all.map((o) => o.id))).toBeGreaterThan(t.g.players.length);
  });
  cardTest('Gluntch, the Bestower', 'segnalini a uno, carta a un altro, Tesori al terzo', (t) => {
    t.field(creature('Gluntch, the Bestower', 0, 5, 'Flying\nAt the beginning of your end step, choose a player. They put two +1/+1 counters on a creature they control. Choose a second player to draw a card. Then choose a third player to create two Treasure tokens.', { typeLine: 'Legendary Creature — Jellyfish' }));
    const his = t.field(creature('Sua'), 3);
    t.act({ type: 'endTurn' });
    const asked: string[] = [];
    const want = ['G3', 'G0', 'G1'];
    for (let i = 0; i < 20 && t.g.stack.length; i++) {
      const c = t.choice();
      if (c?.kind === 'opt' && c.options.some((o) => /^G\d$/.test(o))) { const n = want[asked.length]; asked.push(n); t.act({ type: 'resolve', pick: [c.options.indexOf(n)] }); }
      else if (c) t.act({ type: 'resolve', pick: [0] });
      else t.act({ type: t.g.stack.at(-1)!.controller === t.g.waitingFor ? 'resolve' : 'pass' }, t.g.waitingFor);
    }
    expect(asked).toEqual(want);
    expect(t.perm(his).counters).toBe(2);
    expect(t.fieldNames(1)).toEqual(['Tesoro (pedina)', 'Tesoro (pedina)']);
  }, { human: true });
});

describe('Willbreaker', () => {
  const willbreaker = creature('Willbreaker', 2, 3, 'Whenever a creature an opponent controls becomes the target of a spell or ability you control, gain control of that creature for as long as you control this creature.');
  const bumble = creature('Ms. Bumbleflower', 1, 5, 'Vigilance\nWhenever you cast a spell, target opponent draws a card. Put a +1/+1 counter on target creature. It gains flying until end of turn. If this is the second time this ability has resolved this turn, you draw two cards.');

  cardTest('Willbreaker', 'prende la creatura bersagliata da un\'abilità innescata, prima che si risolva', (t) => {
    expect(scriptFor(willbreaker).unsupported).toEqual([]);
    const w = t.field(willbreaker);
    t.field(bumble);
    const golem = t.field(creature('Meteor Golem', 3, 3), 1);
    t.cast(card({ name: 'Sigillo', typeLine: 'Artifact', oracleText: '' }), { noResolve: true });
    const targets: TargetRef[] = [{ kind: 'player', id: 3 }, { kind: 'perm', id: golem.id }];
    t.act({ type: 'resolve', targets });
    // L'innesco di Willbreaker sta sopra quello di Ms. Bumbleflower.
    expect(t.g.stack.at(-1)!.source.card.name).toBe('Willbreaker');
    expect(t.perm(golem).counters ?? 0).toBe(0);
    t.act({ type: 'resolve' });
    expect(t.perm(golem).controller).toBe(0);
    t.resolve();
    expect(t.perm(golem).counters).toBe(1);
    expect(t.handNames(3)).toHaveLength(1);
    expect(t.g.stack).toHaveLength(0);
    // Perso Willbreaker, la creatura torna al suo controllore.
    t.castText('Destroy target creature.', [{ kind: 'perm', id: w.id }]);
    for (let i = 0; i < 5 && t.g.stack.length; i++) t.act({ type: 'resolve', targets });
    expect(t.perm(golem).controller).toBe(1);
  }, { human: true });

  cardTest('Willbreaker', 'una creatura propria bersagliata non fa scattare niente', (t) => {
    t.field(willbreaker);
    t.field(bumble);
    const mine = t.field(creature('Mia'));
    t.cast(card({ name: 'Sigillo', typeLine: 'Artifact', oracleText: '' }), { noResolve: true });
    t.act({ type: 'resolve', targets: [{ kind: 'player', id: 3 }, { kind: 'perm', id: mine.id }] });
    expect(t.perm(mine).counters).toBe(1);
  }, { human: true });
});

describe('Academy Rector', () => {
  const rector = creature('Academy Rector', 1, 2, 'When this creature dies, you may exile it. If you do, search your library for an enchantment card, put that card onto the battlefield, then shuffle.');
  for (const yes of [true, false])
    cardTest('Academy Rector', yes ? 'esiliandolo si cerca un incantesimo' : 'senza esiliarlo non succede niente', (t) => {
      const e = t.top(landfall), r = t.field(rector);
      t.castText('Destroy target creature.', [{ kind: 'perm', id: r.id }]);
      expect(t.choice()).toMatchObject({ kind: 'yesno', why: 'may' });
      t.act({ type: 'resolve', pick: [yes ? 'yes' : 'no'] });
      if (yes) t.act({ type: 'resolve', pick: [e.id] });
      expect(t.g.stack).toHaveLength(0);
      expect(t.g.players[0].exile.includes(r)).toBe(yes);
      expect(t.g.players[0].graveyard.includes(r)).toBe(!yes);
      expect(t.onField(e)).toBe(yes);
    }, { human: true });
});

describe('Fuga', () => {
  const uro = creature("Uro, Titan of Nature's Wrath", 6, 6, 'When Uro enters, sacrifice it unless it escaped.\nWhenever Uro enters or attacks, you gain 3 life and draw a card, then you may put a land card from your hand onto the battlefield.\nEscape—{G}{G}{G}{G}, Exile five other cards from your graveyard. (You may cast this card from your graveyard for its escape cost.)', { typeLine: 'Legendary Creature — Elder Giant', manaCost: '{2}{G}', cmc: 3 });
  const cling = spell('Exile target card from a graveyard. If it was a creature card, you gain 3 life. Otherwise, you draw a card.\nEscape—{3}{B}, Exile five other cards from your graveyard. (You may cast this card from your graveyard for its escape cost.)', 'Cling to Dust', true);
  const catacombs = spell('Put target creature card from a graveyard onto the battlefield under your control with a corpse counter on it. You take the initiative. If that creature would leave the battlefield, exile it instead of putting it anywhere else.\nEscape—{3}{B}{B}, Exile five other cards from your graveyard. (You may cast this card from your graveyard for its escape cost.)', 'From the Catacombs');

  for (const [gy, where] of [[6, 'campo'], [3, 'cimitero'], [1, 'comando']] as const)
    cardTest("Uro, Titan of Nature's Wrath", `comandante dell'IA con ${gy} carte nel cimitero: finisce in ${where}`, (t) => {
      t.fieldN('Forest', 7);
      for (let i = 0; i < gy; i++) t.grave('Forest');
      const o = t.obj(uro), me = t.g.players[0];
      o.isCommander = true;
      me.commandZone = [o];
      for (let i = 0; i < 30 && t.g.active === 0 && t.g.step.startsWith('main'); i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
      expect(t.onField(o)).toBe(where === 'campo');
      expect(me.graveyard.includes(o)).toBe(where === 'cimitero');
      expect(me.commandZone.includes(o)).toBe(where === 'comando');
    });

  for (const human of [true, false])
    cardTest('Cling to Dust', `${human ? 'persona' : 'IA'}: una creatura dà 3 punti vita`, (t) => {
      const c = t.grave(creature('Morto'), 1);
      t.cast(cling);
      if (human) t.pick([c.id]);
      expect(t.g.players[1].exile).toContain(c);
      expect(t.life()).toBe(43);
      expect(t.g.players[0].hand).toHaveLength(0);
    }, { human });

  cardTest('From the Catacombs', 'ha Fuga', () => {
    expect(scriptFor(catacombs)).toMatchObject({ escape: { cost: '{3}{B}{B}', n: 5 }, unsupported: [] });
  });
});
