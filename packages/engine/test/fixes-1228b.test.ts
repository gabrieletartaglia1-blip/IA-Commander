import { describe, expect } from 'vitest';
import type { Card } from '@iac/cards';
import { castableCards, decide, isLand, manaChoices, parseCost, perform, planPayment, power, toughness } from '../src/index.ts';
import { otherTargets, wastesToken } from '../src/ai-look.ts';
import { canPayUpkeep, spellEffectsOf } from '../src/game.ts';
import { scriptFor } from '../src/abilities.ts';
import { card, cardTest, creature, spell } from './harness.ts';

// Segnalazioni di Gabriele del 28 dicembre 2026, sera (versione 1.3.0).

const blor = creature('Blor the Impervious', 3, 3, 'Trample, hexproof, indestructible', { typeLine: 'Legendary Creature — Frog Warrior' });
const strongBack = card({ name: 'Strong Back', manaCost: '{2}{G}', cmc: 3, typeLine: 'Enchantment — Aura', oracleText: 'Enchant creature\nEquip abilities you activate that target enchanted creature cost {3} less to activate.\nAura spells you cast that target enchanted creature cost {3} less to cast.\nEnchanted creature gets +2/+2 for each Aura and Equipment attached to it.' });
const henge = card({ name: 'The Great Henge', manaCost: '{7}{G}{G}', cmc: 9, typeLine: 'Legendary Artifact', oracleText: 'This spell costs {X} less to cast, where X is the greatest power among creatures you control.\n{T}: Add {G}{G}. You gain 2 life.\nWhenever a nontoken creature you control enters, put a +1/+1 counter on it and draw a card.' });
const staff = card({ name: 'Staff of Titania', manaCost: '{2}', cmc: 2, typeLine: 'Artifact — Equipment', oracleText: "Equipped creature gets +X/+X, where X is the number of Forests you control.\nWhenever equipped creature attacks, create a 1/1 green Forest Dryad land creature token. (It's affected by summoning sickness.)\nEquip {3}" });

describe('The Great Henge', () => {
  cardTest('The Great Henge', 'paga da sola Strong Back insieme a una Foresta', (t) => {
    const b = t.field(blor), h = t.field(henge);
    t.field('Forest');
    const s = t.hand(strongBack);
    expect(castableCards(t.g, 0)).toContain(s);
    t.cast(s, { targets: [{ kind: 'perm', id: b.id }] });
    expect(t.onField(s)).toBe(true);
    expect(t.perm(h).tapped).toBe(true);
    expect(t.life()).toBe(42);
  }, { human: true });
  cardTest('The Great Henge', 'TAPpata a mano dà {G}{G} e 2 punti vita, senza pila', (t) => {
    const h = t.field(henge);
    t.act({ type: 'activateMana', perm: h.id });
    expect(t.g.players[0].manaPool).toEqual(['G', 'G']);
    expect(t.life()).toBe(42);
    expect(t.g.stack).toHaveLength(0);
  }, { human: true });
});

describe('Strong Back e Staff of Titania', () => {
  cardTest('Strong Back', 'conta le Aure e gli Equipaggiamenti sulla creatura, anche sé stesso', (t) => {
    t.fieldN('Forest', 4);
    const b = t.field(blor);
    t.cast(strongBack, { targets: [{ kind: 'perm', id: b.id }] });
    expect(power(t.perm(b))).toBe(5);
    // Ogni bastone: +4 per le Foreste e +2 di Strong Back, equipaggiando gratis.
    for (const want of [11, 17]) {
      const s = t.field(staff);
      t.activate(s, 0, { targets: [{ kind: 'perm', id: b.id }] });
      expect([power(t.perm(b)), toughness(t.perm(b))]).toEqual([want, want]);
    }
  }, { human: true });
  cardTest('Staff of Titania', 'la Driade è una Foresta: conta e dà {G} dal turno dopo', (t) => {
    t.fieldN('Forest', 3);
    const b = t.field(blor), s = t.field(staff);
    t.activate(s, 0, { targets: [{ kind: 'perm', id: b.id }] });
    t.act({ type: 'goToCombat' });
    t.act({ type: 'declareAttackers', attacks: [{ attacker: b.id, defender: 1 }] });
    t.resolve();
    const d = t.g.battlefield.find((x) => x.obj.card.name.startsWith('Forest Dryad'))!;
    expect(isLand(d.obj)).toBe(true);
    expect(power(t.perm(b))).toBe(7);
    expect(manaChoices(t.g, 0, d)).toEqual([]);
    d.enteredTurn = 0;
    expect(manaChoices(t.g, 0, d)).toEqual(['G']);
  }, { human: true });
});

describe('Retro delle carte modali', () => {
  const f = 'https://cards.scryfall.io/normal/front/a/b/x.jpg', k = 'https://cards.scryfall.io/normal/back/a/b/x.jpg';
  const face = { manaCost: '', colors: [] };
  const mdfc = { ...card({ name: 'Bridgeworks Battle // Tanglespan Bridgeworks', typeLine: 'Sorcery // Land', oracleText: '' }), layout: 'modal_dfc', image: f, faces: [
    { ...face, name: 'Bridgeworks Battle', manaCost: '{2}{G}', typeLine: 'Sorcery', oracleText: 'Draw a card.', image: f },
    { ...face, name: 'Tanglespan Bridgeworks', typeLine: 'Land', oracleText: "As this land enters, you may pay 3 life. If you don't, it enters tapped.\n{T}: Add {G}.", image: k },
  ] } as unknown as Card;
  for (const chosen of [undefined, f.replace('/x.', '/altra.')])
    cardTest('Tanglespan Bridgeworks', `in campo mostra il retro${chosen ? ' della stampa scelta' : ''}, in mano di nuovo il fronte`, (t) => {
      const o = t.hand(mdfc);
      if (chosen) o.image = chosen;
      t.act({ type: 'playLand', card: o.id, face15: 1, payLife: true });
      expect(o.card.name).toBe('Tanglespan Bridgeworks');
      expect(o.image).toBe(chosen ? chosen.replace('front', 'back') : k);
      t.castText("Return target land to its owner's hand.", [{ kind: 'perm', id: o.id }]);
      expect(o.card.name).toBe(mdfc.name);
      expect(o.image).toBe(chosen);
    }, { human: true });
});

describe("L'IA e le proprie pedine", () => {
  const flux = spell("Exile target creature you control, then return that card to the battlefield under its owner's control. If it's a Spirit, put a +1/+1 counter on it.", 'Essence Flux', true);
  const token = (n: string) => ({ ...creature(n, 3, 3), layout: 'token' });
  cardTest('Essence Flux', 'non sceglie una propria pedina', (t) => {
    const ape = t.field(token('Ape')), real = t.field(creature('Vera'));
    t.perm(ape).obj.isToken = true;
    const o = t.obj(flux), e = spellEffectsOf(o)[0];
    expect(wastesToken(t.g, 0, e, o, { kind: 'perm', id: ape.id })).toBe(true);
    expect(wastesToken(t.g, 0, e, o, { kind: 'perm', id: real.id })).toBe(false);
    expect(otherTargets(t.g, 0, e, o, undefined).map((x) => x.id)).toEqual([real.id]);
  });
  cardTest('Essence Flux', 'con sole pedine non la lancia', (t) => {
    const ape = t.field(token('Ape'));
    t.perm(ape).obj.isToken = true;
    t.field('Island');
    const o = t.hand(flux);
    for (let i = 0; i < 20 && t.g.active === 0 && t.g.step.startsWith('main'); i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
    expect(t.g.players[0].hand).toContain(o);
    expect(t.onField(ape)).toBe(true);
  });
});

describe('Energia e mana neve', () => {
  const snow = card({ name: 'Snow-Covered Forest', typeLine: 'Basic Snow Land — Forest', oracleText: '({T}: Add {G}.)' });
  cardTest('Whirler Virtuoso', 'il registro dice quanta energia si paga', (t) => {
    const w = t.field(creature('Whirler Virtuoso', 2, 3, 'Pay {E}{E}{E}: Create a 1/1 colorless Thopter artifact creature token with flying.'));
    t.g.players[0].energy = 4;
    t.activate(w);
    expect(t.g.players[0].energy).toBe(1);
    expect(t.g.log.some((l) => l.text === 'G0 paga {E}{E}{E} (Whirler Virtuoso).')).toBe(true);
  });
  cardTest('Boreal Centaur', '{S} si paga solo con mana di permanenti neve', (t) => {
    const c = t.field(creature('Boreal Centaur', 2, 2, '{S}: This creature gets +1/+1 until end of turn. Activate only once each turn.'));
    t.fieldN('Forest', 3);
    expect(() => t.activate(c)).toThrow();
    const s = t.field(snow);
    t.activate(c);
    expect(t.perm(s).tapped).toBe(true);
    expect(power(t.perm(c))).toBe(3);
    expect(t.g.log.some((l) => l.text === 'G0 paga {S} (Boreal Centaur).')).toBe(true);
  }, { human: true });
  cardTest('{S}', 'dalla riserva e insieme ai simboli colorati', (t) => {
    const s = t.field(snow);
    t.field('Forest');
    const cost = parseCost('{S}{G}');
    expect(planPayment(t.g, 0, cost)?.tap).toHaveLength(2);
    expect(planPayment(t.g, 0, parseCost('{S}{S}'))).toBeUndefined();
    t.act({ type: 'activateMana', perm: s.id });
    expect(planPayment(t.g, 0, cost)).toMatchObject({ snow: { n: 1, pool: 1 } });
  }, { human: true });
  cardTest('Cover of Winter', 'il mantenimento cumulativo {S} vuole un mana neve per ogni segnalino età', (t) => {
    const cover = t.field(card({ name: 'Cover of Winter', manaCost: '{2}{W}', cmc: 3, typeLine: 'Snow Enchantment', oracleText: 'Cumulative upkeep {S} (At the beginning of your upkeep, put an age counter on this permanent, then sacrifice it unless you pay its upkeep cost for each age counter on it. {S} can be paid with one mana from a snow source.)' }));
    const cost = scriptFor(cover.card).cumulativeUpkeep!;
    expect(cost).toBe('{S}');
    t.fieldN('Forest', 3);
    t.field(snow);
    const due = (n: number) => t.g.stack.push({ id: t.g.nextId++, kind: 'trigger', source: cover, controller: 0, effects: [], text: '', upkeep: { perm: cover.id, cost: cost.repeat(n), what: `Mantenimento cumulativo (${n})` } });
    due(2);
    expect(canPayUpkeep(t.g, t.g.stack[0])).toBe(false);
    t.g.stack.pop();
    due(1);
    t.act({ type: 'resolve', pay: true } as never, 0);
    expect(t.onField(cover)).toBe(true);
    expect(t.g.log.some((l) => l.text === 'G0 paga {S} (Cover of Winter).')).toBe(true);
  }, { human: true });
});
