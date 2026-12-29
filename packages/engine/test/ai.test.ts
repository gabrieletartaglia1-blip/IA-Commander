/** L'IA: attacchi, blocchi, uso del mana, risposte, mazzi a più colori. */
import { describe, expect, it } from 'vitest';
import { cloneState, createGame, decide, evaluate, fixColors, randomDeck, runAI, sandbox, scriptFor, tryActions } from '../src/index.ts';
import { card, cardTest, creature, spell, table } from './harness.ts';
import { testIndex } from './test-cards.ts';

const attacks = (t: ReturnType<typeof table>) => {
  t.g.step = 'attack';
  const a = decide(t.g, 0);
  if (a.type !== 'declareAttackers') throw new Error(a.type);
  return a.attacks;
};

describe('prove su una copia', () => {
  it('provare le mosse non cambia la partita vera', () => {
    const play = (withTries: boolean) => {
      const g = createGame([0, 1, 2, 3].map((i) => randomDeck(testIndex, 50 + i, `IA ${i}`)), 9);
      for (let i = 0; i < 60 && g.step !== 'gameOver'; i++) {
        if (withTries) sandbox(() => { const c = cloneState(g); for (let k = 0; k < 3 && c.step !== 'gameOver'; k++) runAI(c, 1); });
        runAI(g, 1);
      }
      return { log: g.log.map((l) => l.text), life: g.players.map((p) => p.life), rng: g.rngState };
    };
    expect(play(true)).toEqual(play(false));
  });
  it('la copia non rivela le carte del grimorio e condivide le carte', () => {
    const t = table();
    const o = t.hand(creature('Mia', 2, 2));
    const names = Array.from({ length: 30 }, (_, i) => creature(`C${i}`));
    t.g.players[0].library = names.map((c, i) => ({ id: 9000 + i, card: c, owner: 0, isCommander: false }));
    const c = cloneState(t.g);
    expect(c.players[0].library.map((x) => x.id)).not.toEqual(t.g.players[0].library.map((x) => x.id));
    expect(c.players[0].hand[0]).not.toBe(o);
    expect(c.players[0].hand[0].card).toBe(o.card);
  });
  it('una mossa illegale non conta e la situazione vera resta com\'era', () => {
    const t = table();
    const before = JSON.stringify(t.g.players.map((p) => p.life));
    expect(tryActions(t.g, 0, [{ type: 'cast', card: 123456 }])).toEqual([]);
    expect(JSON.stringify(t.g.players.map((p) => p.life))).toBe(before);
  });
  it('vincere vale più di tutto, perdere meno di tutto', () => {
    const t = table();
    const now = evaluate(t.g, 0);
    t.g.players[1].life = 5;
    expect(evaluate(t.g, 0)).toBeGreaterThan(now);
    t.g.players[0].lost = true;
    expect(evaluate(t.g, 0)).toBeLessThan(now);
  });
});

describe('attacchi', () => {
  it('attacca chi non ha bloccanti', () => {
    const t = table();
    const a = t.field(creature('Mia', 3, 3));
    for (const p of [1, 2]) t.field(creature('Muro', 4, 4), p);
    expect(attacks(t)).toEqual([{ attacker: a.id, defender: 3 }]);
  });
  it('non butta via una creatura contro un bloccante più forte', () => {
    const t = table();
    t.field(creature('Mia', 2, 2));
    for (const p of [1, 2, 3]) t.field(creature('Muro', 4, 4), p);
    expect(attacks(t)).toEqual([]);
  });
  it('se può eliminare un avversario attacca con tutto quello che serve', () => {
    const t = table();
    t.g.players[2].life = 6;
    t.field(creature('A', 3, 3));
    t.field(creature('B', 3, 3));
    expect(attacks(t).map((x) => x.defender)).toEqual([2, 2]);
  });
  it('resta in difesa se il contrattacco la ucciderebbe', () => {
    const t = table();
    t.g.players[0].life = 4;
    t.field(creature('Mia', 4, 4));
    t.field(creature('Loro', 5, 5), 1);
    expect(attacks(t)).toEqual([]);
  });
});

describe('blocchi', () => {
  const blocks = (life: number, atk: [number, number], mine: [number, number][], text = '') => {
    const t = table({ active: 1 });
    t.g.players[0].life = life;
    const a = t.field(creature('Attaccante', atk[0], atk[1], text), 1);
    const bs = mine.map(([p, q], i) => t.field(creature(`B${i}`, p, q)));
    t.g.step = 'block';
    t.g.attacks = [{ attacker: a.id, defender: 0 }];
    t.g.pendingBlockers = [0];
    t.g.waitingFor = 0;
    const d = decide(t.g, 0);
    if (d.type !== 'declareBlockers') throw new Error(d.type);
    return d.blocks.map((b) => bs.findIndex((x) => x.id === b.blocker));
  };
  it('non sacrifica una creatura per pochi danni quando ha tanta vita', () => expect(blocks(38, [5, 5], [[1, 1]])).toEqual([]));
  it('si mette in mezzo se il danno sarebbe letale', () => expect(blocks(5, [5, 5], [[1, 1]])).toEqual([0]));
  it('blocca in due per abbattere una creatura grossa', () => expect(blocks(20, [5, 5], [[3, 3], [3, 3]]).sort()).toEqual([0, 1]));
  it('contro minaccia blocca in due o niente', () => expect([0, 2]).toContain(blocks(5, [5, 5], [[1, 1], [1, 1]], 'Menace').length));
});

describe('uso delle carte', () => {
  cardTest('Rimozione', 'colpisce la creatura migliore di un avversario', (t) => {
    t.field(creature('Mia', 6, 6));
    t.field(creature('Piccola', 1, 1), 1);
    const big = t.field(creature('Grossa', 6, 6), 2);
    t.hand(spell('Destroy target creature.', 'Uccidi'));
    expect(decide(t.g, 0)).toMatchObject({ type: 'cast', targets: [{ kind: 'perm', id: big.id }] });
  });
  cardTest('Distruzione totale', 'solo quando gli altri perdono di più', (t) => {
    t.field(creature('Mia', 6, 6));
    t.field(creature('Piccola', 1, 1), 1);
    t.hand(spell('Destroy all creatures.', 'Ira'));
    expect(decide(t.g, 0).type).not.toBe('cast');
    for (const p of [1, 2, 3]) t.fieldN(creature('Grossa', 5, 5), 2, p);
    expect(decide(t.g, 0).type).toBe('cast');
  });
  it('un patto si lancia solo se poi si può pagare', () => {
    const t = table();
    t.field(creature('Grossa', 7, 7), 1);
    t.hand(card({ name: 'Slaughter Pact', typeLine: 'Instant', manaCost: '{0}', oracleText: "Destroy target nonblack creature.\nAt the beginning of your next upkeep, pay {2}{B}. If you don't, you lose the game." }));
    expect(decide(t.g, 0).type).not.toBe('cast');
  });
});

describe('patti', () => {
  it("l'IA paga il patto al mantenimento invece di perdere", () => {
    const t = table();
    t.fieldN('Island', 6);
    (t.g.x11 ??= {} as never).pacts = [{ player: 0, cost: '{3}{U}{U}', name: 'Pact of Negation' }] as never;
    for (let i = 0; i < 80 && !(t.g.active === 0 && t.g.turn > 1 && t.g.step !== 'upkeep') && t.g.step !== 'gameOver'; i++) runAI(t.g, 1);
    expect(t.g.players[0].lost).toBe(false);
    expect(t.g.log.some((l) => /paga \{3\}\{U\}\{U\} per Pact of Negation/.test(l.text))).toBe(true);
  });
});

describe('mazzi casuali', () => {
  const decks = Array.from({ length: 60 }, (_, i) => randomDeck(testIndex, i * 31 + 1, 'IA'));
  it('hanno sempre 100 carte, tutte nei colori del comandante', () => {
    for (const d of decks) {
      const id = d.commanders.flatMap((c) => c.colorIdentity);
      expect(d.cards.length + d.commanders.length).toBe(100);
      expect(d.cards.every((c) => c.colorIdentity.every((x) => id.includes(x)))).toBe(true);
    }
  });
  it('le terre che cercano altre terre contano per i colori che trovano', () => {
    const heath = card({ name: 'Brughiera', typeLine: 'Land', oracleText: '{T}, Pay 1 life, Sacrifice Brughiera: Search your library for a Forest or Plains card, put it onto the battlefield, then shuffle.' });
    expect(scriptFor(heath).activated.length).toBe(1);
    expect(fixColors(heath, ['W', 'U', 'G'])).toEqual(['W', 'G']);
  });
});
