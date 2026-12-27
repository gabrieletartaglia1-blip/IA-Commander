import { describe, expect, it } from 'vitest';
import type { Card } from '@iac/cards';
import { activatableAbilities, castableCards, creaturesOf, decide, legalTargets, perform, possibleAttackers, power, scriptFor, toughness, type CardObject, type GameState } from '../src/index.ts';
import { TESTI } from './cards32-b.data.ts';
import { card, cardTest, creature, spell, table, type Table } from './harness.ts';

// Ondata 32, gruppo b: attacchi e blocchi scelti da altri, bande, danno diviso, settori, effetti da ignorare pagando (mechanics/w32-b*.ts).
const vera = (n: string, extra: Partial<Card> = {}): Card => { const c = card({ name: n, colors: [], ...TESTI[n], ...extra } as Card); expect(scriptFor(c).unsupported).toEqual([]); return c; };
/** La carta vera ma gratis: qui si prova l'effetto, non il mana. */
const gratis = (n: string) => vera(n, { manaCost: '' });
const run = (g: GameState) => { for (let i = 0; i < 80 && g.stack.length; i++) perform(g, g.waitingFor, decide(g, g.waitingFor)); };
const step = (g: GameState) => perform(g, g.waitingFor, g.step === 'block' && !g.combatWindow && !g.stack.length ? { type: 'declareBlockers', blocks: [] } : decide(g, g.waitingFor));
const until = (g: GameState, f: () => boolean) => { for (let i = 0; i < 400 && !f(); i++) step(g); expect(f()).toBe(true); };
const attack = (t: Table, ids: number[], defender = 1) => { if (t.g.step === 'main1') t.act({ type: 'goToCombat' }); t.act({ type: 'declareAttackers', attacks: ids.map((attacker) => ({ attacker, defender })) }); };
/** Turno di un altro giocatore. */
const turno = (t: Table, p: number) => { t.g.active = p; t.g.waitingFor = p; };
/** Risponde alla domanda in cima: id delle carte, oppure un pezzo del testo. */
/** Divide il danno: coppie [chi, quanto]; agli altri 0. */
const danni = (t: Table, ...x: [number, number][]) => {
  const c = t.choice();
  if (c?.kind !== 'opt' || !c.div) throw new Error('Nessun danno da dividere');
  perform(t.g, t.g.waitingFor, { type: 'resolve', pick: c.ids!.map((id) => x.find(([i]) => i === id)?.[1] ?? 0) });
};
const di = (t: Table, ...x: (number | string)[]) => {
  const c = t.choice();
  if (c?.kind !== 'opt') throw new Error(`Nessuna domanda (step ${t.g.step}, tocca a ${t.g.waitingFor}): ${t.g.log.slice(-4).map((l) => l.text).join(' | ')}`);
  const pick = x.map((y) => (typeof y === 'number' ? (c.ids ?? []).indexOf(y) : c.options.findIndex((o) => o.includes(y))));
  if (pick.includes(-1)) throw new Error(`${x} non è tra ${c.options}`);
  perform(t.g, t.g.waitingFor, { type: 'resolve', pick });
};
const why = (t: Table) => { const c = t.choice(); return c?.kind === 'opt' ? c.why : undefined; };
const pass = (t: Table) => t.act({ type: 'pass' });
const perm = (o: { id: number }) => ({ kind: 'perm' as const, id: o.id });
const orso = (n = 'Orso', p = 2, tt = 2, txt = '', extra: Partial<Card> = {}) => creature(n, p, tt, txt, extra);
const terre = (t: Table, n: number, type = 'Mountain', s = 'R', p = 0) => t.fieldN(card({ name: type, typeLine: `Basic Land — ${type}`, oracleText: `({T}: Add {${s}}.)` }), n, p);
const conta = (t: Table, s: string) => t.g.log.filter((l) => l.text.includes(s)).length;
const blocchi = (t: Table) => t.g.blocks.map((b) => [b.blocker, b.attacker]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const attivabili = (t: Table, o: CardObject, p = t.perm(o).controller) => activatableAbilities(t.g, p, t.perm(o));
const H = { human: true };
/** Una magia istantanea qualsiasi: tiene aperta la finestra di chi ce l'ha in mano. */
const nulla = spell('You gain 1 life.', 'Nulla', true);

describe('ondata 32 b: chi sceglie attacchi e blocchi', () => {
  it('tutte le carte del gruppo sono lette per intero', () => {
    expect(Object.keys(TESTI)).toHaveLength(27);
    for (const n of Object.keys(TESTI)) vera(n);
  });
  cardTest('Master Warcraft', 'nel turno di un avversario scegli chi attacca e chi blocca', (t) => {
    const a = t.field(orso('A'), 1), b = t.field(orso('B'), 1), d = t.field(orso('D', 1, 1), 2), e = t.field(orso('E', 1, 1), 2);
    const m = t.hand(gratis('Master Warcraft'));
    turno(t, 1); t.g.stops = [['combat']];
    t.act({ type: 'goToCombat' });
    expect(t.g.waitingFor).toBe(0);
    t.cast(m);
    expect(why(t)).toBe('att32'); expect(t.g.waitingFor).toBe(0);
    di(t, b.id);
    expect(t.g.waitingFor).toBe(1);
    attack(t, [a.id, b.id], 2);
    expect(t.g.attacks.map((x) => x.attacker)).toEqual([b.id]);
    expect(why(t)).toBe('bl32'); expect(t.g.waitingFor).toBe(0);
    di(t, 'Non blocca'); di(t, 'Blocca B');
    expect(t.onField(d)).toBe(true); expect(t.onField(e)).toBe(false);
    // Nel turno dopo l'effetto non c'è più.
    until(t.g, () => t.g.active === 2 && t.g.step === 'main1');
    t.act({ type: 'goToCombat' });
    expect(why(t)).toBeUndefined();
  }, H);
  cardTest('Master Warcraft', "un umano non può saltare il combattimento quando chi attacca lo sceglie un altro; l'IA lo lancia nel suo turno", (t) => {
    const a = t.field(orso('A', 5, 5)); t.fieldN(orso(), 3, 1);
    (t.g.x11 ??= {} as never).scegli32 = [{ t: t.g.turn, me: 1, src: -5, nm: 'Master Warcraft', atk: true, blk: 'free' }] as never;
    expect(() => t.act({ type: 'endTurn' })).toThrow(/combattimento/);
    t.act({ type: 'goToCombat' });
    expect(() => attack(t, [a.id])).toThrow();
    attack(t, []);
    expect(t.g.step).toBe('main2');
    const u = table(); u.field(orso('Grosso', 7, 7)); u.fieldN(orso(), 2, 1); u.fieldN(orso(), 2, 2); u.fieldN(orso(), 2, 3); u.hand(gratis('Master Warcraft'));
    expect(decide(u.g, 0)).toMatchObject({ type: 'cast' });
  }, H);
  cardTest('Brutal Hordechief', "le creature degli avversari bloccano tutte, come scegli tu; l'innesco toglie 1 vita per attaccante", (t) => {
    const c = t.field(vera('Brutal Hordechief')), o = t.field(orso('O', 6, 6)); terre(t, 5);
    const x = t.field(orso('X'), 1), y = t.field(orso('Y'), 1);
    t.activate(c, 0);
    attack(t, [c.id, o.id]); run(t.g);
    // L'IA li ammassa sull'attaccante che le conviene: l'altro passa.
    expect(conta(t, 'sceglie come bloccano')).toBe(1);
    expect(t.life(1)).toBe(40 - 2 - 6); expect(t.life(0)).toBe(42);
    expect([x, y].filter((z) => t.onField(z)).length).toBeLessThan(2);
  });
  cardTest('Brutal Hordechief', 'il giocatore umano sceglie, e non può lasciare fuori nessuno', (t) => {
    const c = t.field(vera('Brutal Hordechief')), o = t.field(orso('Muro', 0, 9)); terre(t, 5);
    const x = t.field(orso('X'), 1), y = t.field(orso('Y'), 1);
    t.activate(c, 0);
    attack(t, [c.id, o.id]); t.resolve();
    expect(t.choice()).toMatchObject({ why: 'bl32', options: ['Blocca Brutal Hordechief (3/3)', 'Blocca Muro (0/9)'] });
    di(t, 'Muro'); di(t, 'Muro');
    until(t.g, () => t.g.step === 'main2');
    expect(t.onField(x) && t.onField(y) && t.onField(o)).toBe(true);
    expect(t.life(1)).toBe(40 - 2 - 3);
  }, H);
  it("Berserker's Frenzy: con 15 o più scegli i blocchi, altrimenti scegli chi deve bloccare", () => {
    const visti = new Set<string>();
    for (let seed = 1; seed < 40 && visti.size < 2; seed++) {
      const t = table({ human: true, seed });
      const a = t.field(orso('A', 4, 4)), x = t.field(orso('X'), 1), y = t.field(orso('Y'), 1);
      t.cast(gratis("Berserker's Frenzy"));
      if (why(t)) {
        visti.add('basso');
        di(t, x.id); t.resolve();
        attack(t, [a.id]);
        until(t.g, () => t.g.step === 'main2');
        expect(t.onField(x)).toBe(false); expect(t.onField(y)).toBe(true); expect(t.life(1)).toBe(40);
      } else {
        visti.add('alto');
        attack(t, [a.id]);
        di(t, 'Non blocca'); di(t, 'Non blocca');
        until(t.g, () => t.g.step === 'main2');
        expect(t.life(1)).toBe(36);
      }
    }
    expect([...visti].sort()).toEqual(['alto', 'basso']);
  });
  cardTest('Invasion Plans', 'tutti bloccano e sceglie chi attacca, anche se la carta è di un altro', (t) => {
    t.field(vera('Invasion Plans'), 3);
    const a = t.field(orso('A', 3, 3)), b = t.field(orso('B', 3, 3)), x = t.field(orso('X', 1, 1), 1), y = t.field(orso('Y', 1, 1), 1);
    attack(t, [a.id, b.id]);
    di(t, 'Blocca A'); di(t, 'Blocca A');
    until(t.g, () => t.g.step === 'main2');
    expect(t.life(1)).toBe(37); expect(t.onField(x) && t.onField(y)).toBe(false); expect(t.onField(a)).toBe(true);
  }, H);
  cardTest('Melee', 'solo nella tua sottofase degli attaccanti; chi non è bloccato si STAPpa ed esce dal combattimento', (t) => {
    const a = t.field(orso('A', 3, 3)), b = t.field(orso('B', 3, 3)), x = t.field(orso('X'), 1);
    const m = t.hand(gratis('Melee'));
    expect(castableCards(t.g, 0)).not.toContain(m);
    attack(t, [a.id, b.id]);
    expect(t.g.combatWindow?.stage).toBe('attackers');
    t.cast(m);
    if (t.g.combatWindow) pass(t);
    di(t, 'Blocca A');
    until(t.g, () => t.g.step === 'main2');
    expect(t.onField(x)).toBe(false); expect(t.life(1)).toBe(40);
    expect(t.perm(a).tapped).toBe(true); expect(t.perm(b).tapped).toBe(false);
  }, H);
  cardTest('Camouflage', "l'umano in difesa fa le pile, che vanno a caso agli attaccanti", (t) => {
    const a = t.field(orso('A', 3, 3), 1), b = t.field(orso('B', 3, 3), 1), x = t.field(orso('X', 1, 9)), y = t.field(orso('Y', 1, 9));
    t.hand(gratis('Camouflage'), 1); turno(t, 1);
    attack(t, [a.id, b.id], 0);
    t.cast(t.g.players[1].hand[0], { by: 1 });
    if (t.g.combatWindow) pass(t);
    expect(t.choice()).toMatchObject({ why: 'bl32', options: ['Pila 1', 'Pila 2'] });
    t.pick([0]);
    expect(t.choice()).toMatchObject({ options: ['Pila 1 (con X)', 'Pila 2'] });
    t.pick([0]);
    until(t.g, () => t.g.step === 'main2');
    expect(t.life(0)).toBe(37);
    expect(t.perm(x).damage + t.perm(y).damage).toBe(3);
  }, H);
  cardTest('General Jarkeld', 'due attaccanti bloccati si scambiano i bloccanti', (t) => {
    const j = t.field(vera('General Jarkeld')), a = t.field(orso('A', 3, 3)), b = t.field(orso('B', 1, 1)), x = t.field(orso('X'), 1), y = t.field(orso('Y', 0, 4), 1);
    expect(attivabili(t, j)).toHaveLength(0);
    attack(t, [a.id, b.id]);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: b.id }, { blocker: y.id, attacker: a.id }] });
    t.activate(j, 0, { targets: [perm(a), perm(b)] });
    expect(blocchi(t).length ? blocchi(t) : 'finito').toEqual(t.g.step === 'block' ? [[x.id, a.id], [y.id, b.id]] : 'finito');
    until(t.g, () => t.g.step === 'main2');
    expect(t.onField(x)).toBe(false); expect(t.onField(b)).toBe(true);
  });
  cardTest("Sorrow's Path", 'due bloccanti si scambiano i blocchi, e la terra fa 2 danni a te e alle tue creature', (t) => {
    const s = t.field(vera("Sorrow's Path")), a = t.field(orso('A', 3, 5)), b = t.field(orso('B', 1, 5)), x = t.field(orso('X', 1, 3), 1), y = t.field(orso('Y', 1, 1, 'Flying', { keywords: ['Flying'] }), 1);
    attack(t, [a.id, b.id]);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: b.id }, { blocker: y.id, attacker: a.id }] });
    t.activate(s, 0, { targets: [perm(x), perm(y)] });
    until(t.g, () => t.g.step === 'main2' && !t.g.stack.length);
    expect(t.onField(x)).toBe(false); expect(t.onField(y)).toBe(false);
    expect(t.life(0)).toBe(38); expect(t.perm(a).damage).toBe(3); expect(t.perm(b).damage).toBe(3);
  });
  cardTest('Rimehorn Aurochs', 'la creatura bersaglio deve bloccare proprio quella scelta', (t) => {
    const r = t.field(vera('Rimehorn Aurochs')), a = t.field(orso('A', 5, 5)), x = t.field(orso('X'), 1);
    terre(t, 2); t.field(card({ name: 'Snow-Covered Forest', typeLine: 'Basic Snow Land — Forest', oracleText: '({T}: Add {G}.)' }));
    t.activate(r, 0, { targets: [perm(x), perm(a)] });
    attack(t, [r.id, a.id]);
    until(t.g, () => t.g.step === 'main2');
    expect(conta(t, 'X blocca A')).toBe(1); expect(t.life(1)).toBe(37);
  });
  cardTest('Meandering Towershell', 'va in esilio e torna attaccando nel tuo turno dopo, anche senza altri attaccanti', (t) => {
    const m = t.field(vera('Meandering Towershell'));
    attack(t, [m.id]); t.resolve();
    expect(t.exileNames()).toEqual(['Meandering Towershell']);
    until(t.g, () => t.g.active === 0 && t.g.turn > 1 && t.g.step === 'main1');
    expect(possibleAttackers(t.g, 0)).toHaveLength(0);
    expect(() => t.act({ type: 'endTurn' })).toThrow(/combattimento/);
    t.act({ type: 'goToCombat' });
    attack(t, []);
    t.resolve();
    const v = t.life(2);
    di(t, 'G2'); t.resolve();
    until(t.g, () => t.g.step === 'main2');
    expect(v - t.life(2)).toBe(5); expect(t.perm(m).tapped).toBe(true);
    // Non è stata dichiarata: resta sul campo, e nel turno dopo non torna nulla.
    expect(t.exileNames()).toEqual([]);
  }, H);
  cardTest('Meandering Towershell', "l'IA la fa tornare; se il turno dopo salta il combattimento non torna più", (t) => {
    const m = t.field(vera('Meandering Towershell'));
    attack(t, [m.id]); run(t.g);
    until(t.g, () => t.g.active === 0 && t.g.turn > 1 && t.g.step === 'main2');
    expect(conta(t, 'Meandering Towershell')).toBeGreaterThan(1); expect(t.onField(m)).toBe(true);
    const u = table(); const k = u.field(vera('Meandering Towershell'));
    attack(u, [k.id]); run(u.g);
    until(u.g, () => u.g.active === 0 && u.g.turn > 1 && u.g.step === 'main1');
    u.act({ type: 'endTurn' });
    until(u.g, () => u.g.active === 0 && u.g.turn > 5 && u.g.step === 'main2');
    expect(u.exileNames()).toEqual(['Meandering Towershell']);
  });
});

describe('ondata 32 b: bande e danno diviso', () => {
  cardTest('Icatian Skirmishers', 'la banda si blocca in gruppo, le compagne hanno attacco improvviso e il danno del bloccante lo dividi tu', (t) => {
    const i = t.field(vera('Icatian Skirmishers')), a = t.field(orso('A', 3, 3)), z = t.field(orso('Z', 1, 1)), x = t.field(orso('X', 2, 9), 1);
    attack(t, [i.id, a.id, z.id]);
    expect(why(t)).toBe('banda32:1/');
    di(t, a.id, z.id); // non valida: nessuna con fasciare
    expect(why(t)).toBe('banda32:1/');
    di(t, i.id, a.id); t.resolve();
    expect(scriptFor(t.perm(a).obj.card).unsupported).toEqual([]);
    expect(t.perm(a).tempBonus?.keywords).toContain('first strike'); expect(t.perm(z).tempBonus?.keywords ?? []).not.toContain('first strike');
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: a.id }] });
    expect(blocchi(t)).toEqual([[x.id, i.id], [x.id, a.id]]);
    expect(why(t)).toBe('danno32:div'); expect(t.g.waitingFor).toBe(0);
    danni(t, [a.id, 2]);
    until(t.g, () => t.g.step === 'main2');
    expect(t.perm(a).damage).toBe(2); expect(t.onField(i)).toBe(true); expect(t.life(1)).toBe(39); expect(t.perm(x).damage).toBe(4);
  }, H);
  cardTest('Icatian Skirmishers', "l'IA in attacco forma la banda da sola e non resta mai bloccata", (t) => {
    const i = t.field(vera('Icatian Skirmishers')), a = t.field(orso('A', 3, 3)); t.field(orso('X', 2, 2), 1);
    attack(t, [i.id, a.id]);
    expect(conta(t, 'Attaccano in banda')).toBe(1);
    until(t.g, () => t.g.step === 'main2');
  });
  cardTest('Icatian Skirmishers', "in difesa, è l'umano che la controlla a dividere il danno dell'attaccante", (t) => {
    const i = t.field(vera('Icatian Skirmishers')), m = t.field(orso('Muro', 0, 6)), a = t.field(orso('A', 4, 9), 1);
    turno(t, 1); attack(t, [a.id], 0);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: i.id, attacker: a.id }, { blocker: m.id, attacker: a.id }] });
    danni(t, [m.id, 4]);
    expect(t.onField(i)).toBe(true); expect(t.perm(m).damage).toBe(4);
  }, H);
  cardTest("Urza's Engine", 'prende fasciare e dà travolgere alla sua banda', (t) => {
    const u = t.field(vera("Urza's Engine")), a = t.field(orso('A', 5, 5)), x = t.field(orso('X', 0, 2), 1); terre(t, 6);
    t.activate(u, 0);
    attack(t, [u.id, a.id]);
    di(t, u.id, a.id);
    t.activate(u, 1);
    expect(t.perm(a).tempBonus?.keywords).toContain('trample');
    if (t.g.combatWindow) pass(t);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: u.id }] });
    until(t.g, () => t.g.step === 'main2');
    expect(t.onField(x)).toBe(false); expect(t.life(1)).toBeLessThanOrEqual(37);
  }, H);
  for (const [n, c] of [["Adventurers' Guildhouse", 'G'], ['Unholy Citadel', 'B']] as const) cardTest(n, 'le tue leggendarie del colore attaccano in banda con altre leggendarie', (t) => {
    t.field(vera(n));
    const leg = (m: string, colors: string[]) => orso(m, 2, 2, '', { typeLine: 'Legendary Creature — Bear', colors: colors as Card['colors'] });
    const v = t.field(leg('Vera', [c])), b = t.field(leg('Bianca', ['W'])), o = t.field(orso()), x = t.field(orso('X', 2, 9), 1);
    attack(t, [v.id, b.id, o.id]);
    expect(t.choice()).toMatchObject({ why: 'banda32:1/', ids: [v.id, b.id] });
    di(t, v.id, b.id);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: b.id }] });
    expect(why(t)).toBe('danno32:div');
    danni(t, [v.id, 2]);
    expect(t.onField(b)).toBe(true); expect(t.onField(v)).toBe(false); expect(t.life(1)).toBe(38);
  }, H);
  cardTest('Unholy Citadel', 'senza una leggendaria nera non si forma nessuna banda', (t) => {
    t.field(vera('Unholy Citadel'));
    const l = [1, 2].map((i) => t.field(orso(`L${i}`, 2, 2, '', { typeLine: 'Legendary Creature — Bear', colors: ['G'] })));
    attack(t, l.map((x) => x.id));
    expect(why(t)).toBeUndefined();
  }, H);
  cardTest('Master of the Hunt', 'i Wolves of the Hunt attaccano in banda tra loro', (t) => {
    const m = t.field(vera('Master of the Hunt')); terre(t, 8, 'Forest', 'G');
    t.activate(m, 0); t.activate(m, 0);
    const w = creaturesOf(t.g, 0).filter((x) => x.obj.card.name === 'Wolves of the Hunt');
    expect(w).toHaveLength(2); expect([power(w[0]), toughness(w[0])]).toEqual([1, 1]);
    for (const x of w) x.enteredTurn = 0;
    attack(t, [m.id, ...w.map((x) => x.obj.id)]);
    expect(t.choice()).toMatchObject({ why: 'banda32:1/', ids: w.map((x) => x.obj.id) });
    di(t, ...w.map((x) => x.obj.id));
    expect(conta(t, 'Attaccano in banda: Wolves of the Hunt, Wolves of the Hunt')).toBe(1);
  }, H);
  cardTest('Defensive Formation', 'il difensore divide il danno di chi lo attacca', (t) => {
    t.field(vera('Defensive Formation'));
    const x = t.field(orso('X', 1, 1)), y = t.field(orso('Y', 1, 4)), a = t.field(orso('A', 5, 9), 1);
    turno(t, 1); attack(t, [a.id], 0);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: a.id }, { blocker: y.id, attacker: a.id }] });
    expect(t.g.waitingFor).toBe(0);
    danni(t, [y.id, 5]);
    expect(t.onField(x)).toBe(true); expect(t.onField(y)).toBe(false);
    // Con travolgere il difensore può lasciare tutto il danno sul bloccante.
    const u = table(); u.field(vera('Defensive Formation'), 1); const b = u.field(orso('B', 1, 1), 1), k = u.field(orso('K', 6, 6, 'Trample', { keywords: ['Trample'] }));
    attack(u, [k.id]); u.act({ type: 'declareBlockers', blocks: [{ blocker: b.id, attacker: k.id }] });
    expect(u.life(1)).toBe(40); expect(u.onField(b)).toBe(false);
  }, H);
  cardTest('Defensive Formation', "contro l'umano, l'ordine dei bloccanti non si chiede: decide l'IA in difesa", (t) => {
    t.field(vera('Defensive Formation'), 1);
    const x = t.field(orso('X', 1, 1), 1), y = t.field(orso('Y', 1, 9), 1), a = t.field(orso('A', 5, 9));
    attack(t, [a.id]);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: a.id }, { blocker: y.id, attacker: a.id }] });
    expect(why(t)).toBeUndefined();
    expect(t.onField(x)).toBe(true); expect(t.perm(y).damage).toBe(5);
  }, H);
  cardTest('Butcher Orgg', 'divide il danno tra il giocatore e qualsiasi sua creatura, anche se è bloccato', (t) => {
    const o = t.field(vera('Butcher Orgg')), x = t.field(orso('X'), 1), y = t.field(orso('Y'), 1);
    attack(t, [o.id]);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: o.id }] });
    expect(why(t)).toBe('danno32');
    di(t, 'G1', y.id, x.id); di(t, '3'); di(t, '2');
    expect(t.life(1)).toBe(37); expect(t.onField(y)).toBe(false); expect(t.onField(x)).toBe(true);
    // Senza destinatari, il danno normale; e l'IA uccide ciò che può.
    const u = table(); const k = u.field(vera('Butcher Orgg')), w = u.field(orso('W', 4, 4), 1);
    attack(u, [k.id]); u.act({ type: 'declareBlockers', blocks: [] });
    expect(u.onField(w)).toBe(false); expect(u.life(1)).toBe(38);
  }, H);
  cardTest('Cunning Giant', 'non bloccato può colpire una creatura; bloccato no', (t) => {
    const c = t.field(vera('Cunning Giant')), x = t.field(orso('X', 3, 4), 1);
    attack(t, [c.id]); t.act({ type: 'declareBlockers', blocks: [] });
    di(t, x.id);
    expect(t.onField(x)).toBe(false); expect(t.life(1)).toBe(40);
    const u = table(H); const k = u.field(vera('Cunning Giant')); u.field(orso('X', 1, 1), 1); const y = u.field(orso('Y', 3, 4), 1);
    attack(u, [k.id]); u.act({ type: 'declareBlockers', blocks: [] });
    u.pick([]);
    expect(u.onField(y)).toBe(true); expect(u.life(1)).toBe(36);
  }, H);
  cardTest('Gurzigost', "si mantiene con due carte del cimitero e può colpire come se non fosse bloccato", (t) => {
    const z = t.field(vera('Gurzigost')), x = t.field(orso('X'), 1); terre(t, 2, 'Forest', 'G'); t.hand(orso('Scarto'));
    t.activate(z, 0);
    if (t.choice()) t.pick([0]);
    expect(t.graveNames()).toEqual(['Scarto']);
    attack(t, [z.id]);
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: z.id }] });
    expect(why(t)).toBe('unblockedDmg15');
    t.pick([1]);
    expect(t.life(1)).toBe(34); expect(t.onField(x)).toBe(true);
    // Senza due carte nel cimitero, al mantenimento si sacrifica.
    until(t.g, () => t.g.active === 0 && t.g.turn > 1 && t.g.step === 'main1');
    expect(t.onField(z)).toBe(false);
  }, H);
  it("bande e danno diviso in partite di sola IA: il combattimento finisce sempre", () => {
    for (let seed = 1; seed < 3; seed++) {
      const t = table({ seed });
      for (const p of [0, 1, 2, 3]) { for (const n of ['Icatian Skirmishers', 'Butcher Orgg', 'Cunning Giant', "Urza's Engine", 'Defensive Formation', 'Brutal Hordechief', 'Rimehorn Aurochs', 'Master of the Hunt', 'General Jarkeld', 'Meandering Towershell', 'Damping Engine']) t.field(vera(n), p); t.perm(t.field(vera('Space Beleren'), p)).loyalty = 3; terre(t, 7, 'Mountain', 'R', p); }
      if (seed % 2) t.field(vera('Invasion Plans'), 2);
      for (const p of [0, 1, 2, 3]) for (const n of ['Melee', 'Camouflage', 'Master Warcraft', "Berserker's Frenzy", "Winter's Chill", 'Peace Talks']) t.hand(gratis(n), p);
      let i = 0;
      for (; i < 3000 && t.g.winner === undefined && t.g.turn < 11; i++) perform(t.g, t.g.waitingFor, decide(t.g, t.g.waitingFor));
      expect(i).toBeLessThan(3000);
    }
  }, 240_000);
});

describe('ondata 32 b: settori e altri effetti', () => {
  cardTest('Space Beleren', 'settori scelti da chi controlla le creature; +1, −1 e −5', (t) => {
    const a = t.field(orso('A')), b = t.field(orso('B')), x = t.field(orso('X'), 1), y = t.field(orso('Y'), 1);
    const j = t.cast(gratis('Space Beleren'));
    const s = (o: CardObject) => t.perm(o).x11?.sett32;
    expect([s(x), s(y)]).toEqual([0, 1]);
    expect(why(t)).toBe('sett32');
    di(t, 'Una per una'); di(t, 'alfa'); di(t, 'gamma');
    expect([s(a), s(b)]).toEqual([0, 2]);
    t.activate(j, 0);
    attack(t, [a.id, b.id]);
    expect(() => t.act({ type: 'declareBlockers', blocks: [{ blocker: y.id, attacker: a.id }] })).toThrow();
    expect(() => t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: b.id }] })).toThrow();
    t.act({ type: 'declareBlockers', blocks: [{ blocker: x.id, attacker: a.id }] });
    until(t.g, () => t.g.step === 'main2');
    expect(t.life(1)).toBe(38);
    until(t.g, () => t.g.active === 0 && t.g.turn > 1 && t.g.step === 'main1');
    t.perm(j).loyalty = 6;
    t.activate(j, 1); di(t, 'gamma'); t.resolve();
    expect(t.perm(b).counters).toBe(1);
    until(t.g, () => t.g.active === 0 && t.g.turn > 5 && t.g.step === 'main1');
    t.perm(j).loyalty = 6;
    t.activate(j, 2); di(t, 'gamma'); t.resolve();
    expect(t.onField(b)).toBe(false); expect(t.onField(y)).toBe(true);
    // Le creature nuove prendono un settore; tolto lo scultore, i settori spariscono.
    const n = t.field(orso('N'), 1); t.castText('You gain 1 life.');
    expect(s(n)).toBeDefined();
    t.castText('Destroy target planeswalker.', [perm(j)]);
    expect(s(n)).toBeUndefined();
  }, H);
  cardTest('Wirecat', "non attacca né blocca se c'è un incantesimo", (t) => {
    const w = t.field(vera('Wirecat')); t.castText('You gain 1 life.');
    expect(possibleAttackers(t.g, 0).map((x) => x.obj.id)).toContain(w.id);
    const e = t.field(card({ name: 'E', typeLine: 'Enchantment', oracleText: '' }), 1); t.castText('You gain 1 life.');
    expect(possibleAttackers(t.g, 0)).toHaveLength(0);
    t.castText('Destroy target enchantment.', [perm(e)]);
    expect(possibleAttackers(t.g, 0)).toHaveLength(1);
  });
  cardTest("Winter's Chill", 'X fino alle terre neve; chi paga 1 non fa danno, chi non paga perde la creatura', (t) => {
    const a = t.field(orso('A', 3, 3)), b = t.field(orso('B', 3, 3)), c = t.field(orso('C', 3, 3)); const m = terre(t, 1);
    for (let i = 0; i < 2; i++) t.field(card({ name: 'Snow-Covered Island', typeLine: 'Basic Snow Land — Island', oracleText: '({T}: Add {U}.)' }), 1);
    terre(t, 3, 'Island', 'U', 1);
    const w = t.hand(vera("Winter's Chill"), 1);
    attack(t, [a.id, b.id, c.id]);
    expect(t.g.waitingFor).toBe(1);
    t.cast(w, { by: 1, x: 2 });
    for (let i = 0; i < 6 && !why(t)?.startsWith('k30'); i++) step(t.g);
    const primo = t.choice()?.kind === 'opt' ? (t.g.stack.at(-1)!.text + JSON.stringify(t.choice())) : '';
    expect(primo).not.toBe('');
    di(t, 'Paga {1}');
    // La seconda creatura: il mana è uno solo.
    if (t.choice()) di(t, t.choice()?.kind === 'opt' && (t.choice() as { options: string[] }).options.some((o) => o.includes('{1}')) ? '{1}' : 'Non pagare');
    until(t.g, () => t.g.step === 'main2' && !t.g.stack.length);
    expect([a, b, c].filter((x) => t.onField(x))).toHaveLength(2);
    expect(t.life(1)).toBe(40 - 6);
    expect(t.perm(m[0]).tapped).toBe(true);
  }, H);
  for (const n of ["Volrath's Curse", 'Lost in Thought']) cardTest(n, 'ferma la creatura finché chi la controlla non paga, solo per quel turno', (t) => {
    const a = t.field(orso('A', 3, 3, '{T}: You gain 1 life.')), v = t.field(orso('Vittima', 1, 1));
    const m = t.field(vera(n), 1); t.perm(m).attachedTo = a.id;
    for (let i = 0; i < 3; i++) t.grave(orso(`G${i}`));
    t.castText('You gain 1 life.');
    const puo = () => possibleAttackers(t.g, 0).some((x) => x.obj.id === a.id);
    expect(puo()).toBe(false); expect(attivabili(t, a)).toHaveLength(0);
    const ab = attivabili(t, m, 0);
    expect(ab).toHaveLength(1);
    // Chi controlla l'Aura non può pagare al posto suo.
    turno(t, 1); expect(attivabili(t, m, 1).some((x) => /ignorare/.test(x.ability.text))).toBe(false); turno(t, 0);
    t.act({ type: 'activate', perm: m.id, ability: ab[0].index, ...(n === "Volrath's Curse" ? { cost17: [[v.id]] } : {}) }, 0);
    if (t.choice()) n === "Volrath's Curse" ? di(t, v.id) : t.pick([0, 1, 2]);
    expect(puo()).toBe(true); expect(attivabili(t, a)).toHaveLength(1);
    expect(n === "Volrath's Curse" ? t.onField(v) : t.exileNames().length !== 3).toBe(false);
    expect(attivabili(t, m, 0)).toHaveLength(0);
    until(t.g, () => t.g.active === 1);
    expect(t.g.battlefield.some((x) => x.obj.id === a.id)).toBe(true); expect(attivabili(t, a)).toHaveLength(0);
  }, H);
  cardTest("Volrath's Curse", "torna in mano con {1}{U}; l'IA paga se le conviene attaccare", (t) => {
    const a = t.field(orso('A', 7, 7)); t.field(orso('Topo', 0, 1));
    const m = t.field(vera("Volrath's Curse"), 1); t.perm(m).attachedTo = a.id;
    t.castText('You gain 1 life.');
    expect(decide(t.g, 0)).toMatchObject({ type: 'activate', perm: m.id });
    until(t.g, () => t.g.step === 'main2');
    expect(conta(t, 'ignora Volrath')).toBe(1); expect(t.fieldNames(0)).not.toContain('Topo');
    terre(t, 2, 'Island', 'U', 1); turno(t, 1);
    const r = attivabili(t, m, 1).find((x) => /owner's hand/.test(x.ability.text))!;
    t.act({ type: 'activate', perm: m.id, ability: r.index }, 1); t.resolve();
    expect(t.handNames(1)).toEqual(["Volrath's Curse"]);
  });
  cardTest('Damping Engine', 'chi ha più permanenti di tutti non gioca terre e permanenti, se non sacrifica qualcosa', (t) => {
    const d = t.field(vera('Damping Engine'), 1); const o = t.field(orso('O')); t.fieldN(orso(), 2);
    const l = t.hand(card({ name: 'Forest', typeLine: 'Basic Land — Forest', oracleText: '({T}: Add {G}.)' })), c = t.hand(orso('Gratis', 1, 1, '', { manaCost: '' })), s = t.hand(nulla);
    expect(castableCards(t.g, 0)).toEqual([s]);
    expect(() => t.act({ type: 'playLand', card: l.id })).toThrow();
    const ab = attivabili(t, d, 0);
    expect(ab).toHaveLength(1);
    t.act({ type: 'activate', perm: d.id, ability: ab[0].index, cost17: [[o.id]] }, 0);
    if (t.choice()) di(t, o.id);
    expect(t.onField(o)).toBe(false);
    expect(castableCards(t.g, 0)).toContain(c);
    t.act({ type: 'playLand', card: l.id });
    // Chi non ha più permanenti di tutti non è toccato.
    turno(t, 2); const k = t.hand(orso('Altro', 1, 1, '', { manaCost: '' }), 2);
    expect(castableCards(t.g, 2)).toContain(k); expect(attivabili(t, d, 2)).toHaveLength(0);
  }, H);
  cardTest('Peace Talks', 'per questo turno e il prossimo niente attacchi e niente bersagli per magie e attivate', (t) => {
    const a = t.field(orso('A')), b = t.field(orso('B'), 1), q = t.field(orso('Q', 1, 1, 'When ~ enters, destroy target creature.'), 1);
    const via = scriptFor(spell('Destroy target creature.', 'Via', true)).spellEffects[0];
    expect(legalTargets(t.g, 0, via, a)).toHaveLength(3);
    t.cast(gratis('Peace Talks'));
    expect(legalTargets(t.g, 0, via, a)).toHaveLength(0);
    attack(t, [a.id]);
    expect(t.life(1)).toBe(40);
    // Gli inneschi invece possono avere bersagli.
    t.g.step = 'main1';
    t.cast(orso('Boia', 1, 1, 'When ~ enters, destroy target creature an opponent controls.', { manaCost: '' }), { noResolve: true }); run(t.g);
    expect([b, q].filter((x) => t.onField(x))).toHaveLength(1);
    until(t.g, () => t.g.active === 2 && t.g.step === 'main1');
    expect(t.life(0)).toBe(40);
    expect(legalTargets(t.g, 0, via, a).length).toBeGreaterThan(0);
  });
  cardTest('Standard Bearer', 'le magie degli avversari devono bersagliare un Alfiere se possono', (t) => {
    const s = t.field(vera('Standard Bearer'), 1), x = t.field(orso('X'), 1);
    const via = spell('Destroy target creature.', 'Via', true, { manaCost: '' });
    expect(() => t.cast(via, { targets: [perm(x)] })).toThrow();
    t.cast(via, { targets: [perm(s)] });
    expect(t.onField(s)).toBe(false);
    // Se arriva quando i bersagli sono già scelti non li cambia; e per gli inneschi non conta.
    t.cast(via, { targets: [perm(x)], noResolve: true });
    const s2 = t.field(vera('Standard Bearer'), 1); run(t.g);
    expect(t.onField(x)).toBe(false);
    const y = t.field(orso('Y', 9, 9), 1);
    t.cast(orso('Boia', 1, 1, 'When ~ enters, destroy target creature an opponent controls.', { manaCost: '' }), { noResolve: true }); run(t.g);
    expect(t.onField(y)).toBe(false); expect(t.onField(s2)).toBe(true);
  });
});
