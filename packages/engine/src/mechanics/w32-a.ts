/**
 * Ondata 32, gruppo a: controllo degli altri giocatori, carte giocate da zone insolite o altrui, Karn che ricomincia la partita.
 * Regole della quinta lettura (vedi README.md); gli agganci chiamati da game.ts stanno in w32-a2.ts.
 */
import { type ActivatedAbility, cond18, list27, scriptFor } from '../abilities.ts';
import {
  alivePlayers, askOpt10, bag, castableCards, castFreeAsAbility, castSpell, castSpec16, cmcOf, colorsOf, costOf, findPerm, isCreature, isInstantSpeed, isLand, isType, landsAllowed, legalTargets, log, maxX, modeCount, modeLabel, nm, pay, power, pushStack, refreshAttachments, removePermanent, shuffle16, st11, targetedEffects, enterBattlefield, x11Perms,
} from '../game.ts';
import { manaAbilitiesOf, parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { ACT30, ACT31 } from './registry.ts';
import { addZone31 } from './w30-activated-zone.ts';
import { type Ctx, IS, L30, S, eff30, onda31 } from './w30-trigother-lib.ts';
import { A, L as LA, P, T31, X, emb, vale } from './w31-activated-lib.ts';
import './w31-activated-rt.ts';
import { defineCleared31, defineEffect, defineFirstLine } from './w31-reg-statics.ts';
import { S31 } from './w31-statics1-lib.ts';
import { K, L, T, hook, x30 } from './w31-statics2-lib.ts';
import { manaPer } from './w31-trigother-lib.ts';
import { agent32, gyOnly32, mute32, noCast32, permit32, restart32, turn32, uncloak32, unmask32 } from './w32-a2.ts';

onda31();
void agent32;

// ————— Agganci —————

const prevNo = ACT31.noCast;
ACT31.noCast = (state, p, o) => !!prevNo?.(state, p, o) || noCast32(state, p, o);
const prevTurn = ACT31.turn;
ACT31.turn = (state, p) => { turn32(state, p); prevTurn?.(state, p); };
const prevEv = ACT30.event;
ACT30.event = (state, ev) => {
  prevEv?.(state, ev);
  // Bloodcaster: "the next spell you cast".
  if (ev.e === 'cast') { const b = st11(state).blood32 as { p: PlayerId } | undefined; if (b && b.p === ev.p) delete st11(state).blood32; }
  if (ev.e !== 't:sba') return;
  // Maschera illusoria: chi viene TAPpato si scopre.
  if (state.battlefield.some((x) => x.obj.faceDown && x.obj.x11?.mask32)) for (const x of [...state.battlefield]) if (x.tapped) unmask32(state, x);
  voluteGone(state);
  qGone(state);
  uncloak32(state);
};
/** Una riga che accende una regola fissa del copione. */
const flag = (k: string, name: string) => L(k, (script) => { (script.x11 ??= {})[name] = true; });

// ————— Opposition Agent —————

flag('Opposition Agent|You control your opponents while', 'agent32');
L('Opposition Agent|While an opponent is searching', () => true);
defineEffect({
  id: 'agent32',
  resolve: () => true,
  pick: ({ state, player, picks, ids, choice, src }) => {
    const q = state.players[Number((choice as { n?: number }).n)];
    const got = picks.map((i) => q.library.find((o) => o.id === ids[i])).filter((o): o is CardObject => !!o);
    for (const o of got) { q.library.splice(q.library.indexOf(o), 1); q.exile.push(o); log(state, `${q.name} trova ${o.card.name}: va in esilio (${src?.card.name ?? 'Opposition Agent'}).`, player); }
    if (got.length) permit32(state, { p: player, z: 'ex', ids: got.map((o) => o.id), any: true });
    shuffle16(state, q.library);
    return true;
  },
});

// ————— Xanathar, Sen Triplets, Shaman's Trance —————

K('Xanathar, Guild Kingpin|At the beginning', T('opponent', (c) => {
  const q = c.tp!;
  mute32(c.s, q);
  permit32(c.s, { p: c.me, z: 'top', who: q, t: c.s.turn, any: true });
  c.log(`${c.name(q)} non può lanciare magie in questo turno; ${c.name()} può giocare dalla cima del suo grimorio.`);
}));
K('Sen Triplets|At the beginning', T('opponent', (c) => {
  const q = c.tp!;
  mute32(c.s, q, true);
  permit32(c.s, { p: c.me, z: 'hand', who: q, t: c.s.turn });
  c.reveal(c.hand('', q), q);
  c.log(`${c.name(q)} non può lanciare magie né attivare abilità in questo turno; ${c.name()} può giocare dalla sua mano.`);
}));
S("Other players can't play lands or cast spells from their graveyards this turn. You may play lands and cast spells from other players' graveyards this turn as though those cards were in your graveyard.", (c) => {
  gyOnly32(c.s, c.me);
  permit32(c.s, { p: c.me, z: 'trance', t: c.s.turn });
  c.log(`Per questo turno solo ${c.name()} gioca dai cimiteri, anche da quelli degli altri.`);
});

// ————— Coram, Osteomancer Adept, Locke —————

flag('Coram, the Undertaker|During each of your turns', 'coram32');
const OSTEO = 'You may cast creature spells from your graveyard by foraging in addition to paying their other costs. If you cast a spell this way, that creature enters with a finality counter on it.';
defineFirstLine((script, line) => (line === OSTEO ? list27(script, 'gyx29', { sp: 'creature', fin: true, cost: { cost17: [{ k: 'forage28', n: 1 }] } }) : false));
A('Osteomancer Adept|{T}', (c) => { emb(c, OSTEO, 'eot'); c.log(`${c.name()} può lanciare creature dal cimitero foraggiando.`); });
vale({ 'Osteomancer Adept|{T}': (s, me) => (s.active === me && s.step === 'main1' && s.players[me].graveyard.some((o) => isType(o, 'Creature')) && (s.players[me].graveyard.length > 3 || s.battlefield.some((x) => x.controller === me && /\bFood\b/.test(x.obj.card.typeLine))) ? 3 : 0) });
K('Locke, Treasure Hunter|Whenever', (c) => {
  const l = c.all.flatMap((p) => c.mill(1, p));
  if (l.some(isLand)) c.do('Create a Treasure token.');
  const ids = l.filter((o) => !isLand(o)).map((o) => o.id);
  if (ids.length) permit32(c.s, { p: c.me, z: 'gy', ids, t: c.s.turn, one: true, spell: true });
});

// ————— Temporal Aperture, Meeting of the Five —————

A('Temporal Aperture|{5}, {T}', (c) => {
  c.shuffle();
  const [o] = c.top();
  if (!o) return;
  c.reveal([o]);
  permit32(c.s, { p: c.me, z: 'top', who: c.me, ids: [o.id], t: c.s.turn, free: true });
});
vale({ 'Temporal Aperture|{5}, {T}': (s, me) => (s.active === me && s.step === 'main1' ? 4 : 0) });
S('Exile the top ten cards of your library. You may cast spells with exactly three colors from among them this turn. Add {W}{W}{U}{U}{B}{B}{R}{R}{G}{G}. Spend this mana only to cast spells with exactly three colors.', (c) => {
  const l = c.top(10).filter((o) => c.put(o, 'exile'));
  c.play(l.filter((o) => !isLand(o) && colorsOf(o).length === 3), { until: 'turn' });
  manaPer(c, 'WWUUBBRRGG', { a: [{ k: 'cast', w: 'col3' }] });
});

// ————— Hama —————

K('Hama, the Bloodbender|When', T('opponent', (c) => {
  c.mill(3, c.tp);
  c.card('h', c.gy('', c.tp).filter((o) => !isLand(o) && !isType(o, 'Creature')), { txt: `quale carta esili dal cimitero di ${c.name(c.tp)}?` });
}), (c) => {
  const [o] = c.gotC('h');
  if (o && c.exile(o)) permit32(c.s, { p: c.me, z: 'ex', ids: [o.id], need: c.src.id, mine: true, wb: true, spell: true });
});

// ————— Mosswood Dreadknight, Hildibrand Manderville —————

for (const n of ['Mosswood Dreadknight', 'Hildibrand Manderville']) K(`${n}|When ~ dies`, (c) => {
  if (!c.pl(c.src.owner).graveyard.some((o) => o.id === c.src.id) || c.src.owner !== c.me) return;
  permit32(c.s, { p: c.me, z: 'adv', ids: [c.src.id], t: c.s.turn, next: true });
  c.log(`${c.name()} può lanciare ${c.src.card.name} come Avventura dal cimitero fino alla fine del suo prossimo turno.`);
});

// ————— Scotty —————

flag('Scotty, Miracle Worker|During your main phase', 'scotty32');

// ————— Marshland Bloodcaster —————

A('Marshland Bloodcaster|{1}{B}', (c) => c.opt('m', ['Solo se il mana non basta', 'Sempre'], { txt: 'la prossima magia la paghi in punti vita (quanto il suo valore di mana)?', ai: 0 }), (c) => { st11(c.s).blood32 = { p: c.me, t: c.s.turn, all: c.i('m') === 1 } as never; });
vale({ 'Marshland Bloodcaster|{1}{B}': (s, me) => {
  const q = s.players[me];
  if (s.active !== me || s.step !== 'main1' || st11(s).blood32) return 0;
  return q.hand.some((o) => !isLand(o) && cmcOf(o) >= 4 && q.life > cmcOf(o) + 8 && !planPayment(s, me, parseCost(o.card.faces?.[0]?.manaCost ?? o.card.manaCost))) ? 6 : 0;
} });

// ————— Guile —————

flag('Guile|If a spell or ability you control would counter', 'guile32');
defineEffect({
  id: 'guile32',
  resolve: () => true,
  pick: ({ state, player, picks, ids, src }) => {
    const o = state.players.flatMap((q) => q.exile).find((y) => y.id === ids[0]);
    if (!o) return true;
    const cmd = () => { if (o.isCommander) { const q = state.players[o.owner]; q.exile.splice(q.exile.indexOf(o), 1); q.commandZone.push(o); } };
    if (picks[0] !== 0) { cmd(); return true; }
    const z = state.players[o.owner].exile, i = z.indexOf(o);
    z.splice(i, 1);
    if (castFreeAsAbility(state, player, o, src?.card.name ?? 'Guile')) return true;
    z.splice(i, 0, o);
    // Le Aure hanno bisogno di un bersaglio: si lanciano dall'esilio in questo turno.
    permit32(state, { p: player, z: 'ex', ids: [o.id], t: state.turn, free: true, spell: true });
    return true;
  },
});

// ————— Etrata —————

/** Il vero tipo di una carta a faccia in giù: istantaneo o stregoneria? */
const magia = (o: CardObject): boolean => /\b(?:Instant|Sorcery)\b/.test(o.card.faces?.[0]?.typeLine ?? o.card.typeLine);

LA('Etrata, Deadly Fugitive|Face-down creatures you control have', `{2}{U}{B}: ${P((c) => c.pick('x', c.creatures().filter((x) => x.obj.faceDown), { txt: 'quale creatura a faccia in giù scopri?' }), (c) => {
  const [x] = c.got('x');
  if (!x?.obj.faceDown) return;
  if (!magia(x.obj)) { c.faceUp(x); return c.stop(); }
  // Non si può girare: istantanei e stregonerie.
  c.v.o = x.obj.id;
  c.reveal([x.obj]);
  if (c.exile(x)) c.yes('y', `lanci ${x.obj.card.name} senza pagarne il costo di mana?`); else c.stop();
}, (c) => { if (c.y('y')) c.free(c.obj(c.v.o)); })}`);
vale({ 'Etrata, Deadly Fugitive|Face-down creatures you control have': (s, me) => (s.battlefield.some((x) => x.controller === me && x.obj.faceDown && isCreature(x.obj) && (magia(x.obj) || x.obj.card.cmc > 2)) ? 5 : 0) });

// ————— Storybook Ride —————

S31('Exile the top X cards of your library, where X is the number of Attractions you\'ve visited this turn. You may play those cards this turn. At the beginning of the next end step, if any of those cards remain exiled, put them on the bottom of your library in any order.', (c) => {
  const l = c.top(c.evs('visit31', (e) => e.p === c.me).length);
  if (!l.length) return;
  c.play(l, { until: 'turn' });
  c.v.l = l.map((o) => o.id);
  ((st11(c.s).story32 ??= []) as object[]).push({ p: c.me, ids: c.v.l });
  c.later('end', 'storybook32');
});
L30('storybook32', (c) => {
  const l = (st11(c.s).story32 ?? []) as { p: PlayerId; ids: number[] }[];
  const i = l.findIndex((x) => x.p === c.me);
  if (i < 0) return;
  const [x] = l.splice(i, 1);
  const left = c.pl().exile.filter((o) => x.ids.includes(o.id));
  c.bottom(left);
  if (left.length) c.log(`${left.length === 1 ? 'Una carta rimasta' : `${left.length} carte rimaste`} in esilio ${left.length === 1 ? 'va' : 'vanno'} in fondo al grimorio (Storybook Ride).`);
});

// ————— Riku of Many Paths —————

const RIKU = ['Esilia la prima carta: la giochi fino alla fine del tuo prossimo turno', 'Un segnalino +1/+1 e travolgere fino a fine turno', 'Un Uccello 1/1 blu volante'];
K('Riku of Many Paths|Whenever', { h: { e: 'dilemma', who: 'you', ok: (h) => h.ev.o !== undefined } }, (c) => {
  // Quanti modi sono stati scelti per quella magia.
  const n = c.evs('dilemma', (e) => e.o === c.item.subject).at(-1)?.n ?? 1;
  const k = Math.min(3, n);
  c.ask('m', RIKU, undefined, 0, k, c.self ? [0, 2, 1] : [0, 2], `scegli fino a ${k} ${k === 1 ? 'modo' : 'modi'}.`);
}, (c) => {
  const m = c.f.a.m?.i ?? [];
  if (m.includes(0)) c.play(c.top(), { until: 'next' });
  if (m.includes(1) && c.self) { c.ctr(c.self, '+1/+1'); c.pump(c.self, 0, 0, 'trample'); }
  if (m.includes(2)) c.do('Create a 1/1 blue Bird creature token with flying.');
});
for (const s of ['• Exile the top card of your library. Until', '• Put a +1/+1 counter on ~. It gains trample', '• Create a 1/1 blue Bird']) L(`Riku of Many Paths|${s}`, () => true);

// ————— Cruel Entertainment, The Dominion Bracelet —————

const ctl = (c: Ctx, who: PlayerId, by: PlayerId) => {
  ((st11(c.s).ctlTurno31 ??= []) as object[]).push({ who, by, t: c.s.turn });
  c.log(`${c.name(by)} controllerà ${c.name(who)} nel suo prossimo turno.`);
};
S("Choose target player and another target player. The first player controls the second player during the second player's next turn, and the second player controls the first player during the first player's next turn.",
  T31('player', () => true, (c) => { c.v.a = c.tp; }, { aim: 'theirs' }),
  T31('player', (t) => !t.prev.some((y) => y.kind === 'player' && y.id === t.q), (c) => { const a = c.v.a as PlayerId, b = c.tp!; if (a === b) return; ctl(c, b, a); ctl(c, a, b); }, { aim: 'theirs' }));
// L'abilità sta sull'Equipaggiamento invece che sulla creatura equipaggiata: stesso controllore, stesso costo, stessi effetti.
LA('The Dominion Bracelet|Equipped creature gets', 'Equipped creature gets +1/+1.', `{15}, Exile ~: ${P(T('opponent', (c) => ctl(c, c.tp!, c.me)))} Activate only as a sorcery.`);
vale({ 'The Dominion Bracelet|Equipped creature gets': 9 });
const prevCost = ACT30.cost;
ACT30.cost = (state, perm, ab, cost, targets, legal) => {
  prevCost?.(state, perm, ab, cost, targets, legal);
  if (perm.obj.token || perm.obj.card.name !== 'The Dominion Bracelet' || !/\{15\}/.test((ab as ActivatedAbility).text)) return;
  const h = findPerm(state, perm.attachedTo ?? -1);
  if (!h || h.controller !== perm.controller) cost.generic = 9999;
  else cost.generic = Math.max(0, cost.generic - Math.max(0, power(h)));
};

// ————— Word of Command —————

const wordCard = (c: Ctx): CardObject | undefined => c.pl(c.v.q).hand.find((o) => o.id === c.v.o);
/** Le fonti di mana che non sono terre non si possono usare mentre si gioca la carta scelta. */
function onlyLands<T>(s: GameState, q: PlayerId, fn: () => T): T {
  const xs = s.battlefield.filter((x) => x.controller === q && !x.tapped && !isLand(x.obj) && manaAbilitiesOf(s, x).length > 0);
  const w = s.waitingFor;
  for (const x of xs) x.tapped = true;
  s.waitingFor = q;
  try { return fn(); } finally { for (const x of xs) if (s.battlefield.includes(x)) x.tapped = false; s.waitingFor = w; }
}
/** `q` potrebbe lanciare questa carta adesso, se il momento fosse quello giusto? (divieti, bersagli, mana delle sole terre) */
function able(s: GameState, q: PlayerId, o: CardObject): boolean {
  const { active, step, stack } = s;
  if (!stack.length || !isInstantSpeed(o)) { s.active = q; s.step = 'main1'; s.stack = []; }
  try { return onlyLands(s, q, () => castableCards(s, q).includes(o)); } finally { s.active = active; s.step = step; s.stack = stack; }
}
/** I passi dopo la scelta della carta: modo, X, bersagli, lancio. */
const WORD: ((c: Ctx) => void)[] = [
  (c) => {
    const o = wordCard(c);
    if (!o) return c.stop();
    if (isLand(o)) {
      const p = c.pl(c.v.q);
      if (c.s.active !== p.id || (c.s.step !== 'main1' && c.s.step !== 'main2') || p.landsPlayed >= landsAllowed(c.s, p.id) || noCast32(c.s, p.id, o)) { c.log(`${p.name} non può giocare ${o.card.name} adesso.`); return c.stop(); }
      p.hand.splice(p.hand.indexOf(o), 1); p.landsPlayed++;
      c.log(`${p.name} gioca ${o.card.name}.`, p.id);
      enterBattlefield(c.s, o, p.id);
      return c.stop();
    }
    const n = modeCount(o);
    c.v.m = undefined;
    if (n) c.opt('m', Array.from({ length: n }, (_, i) => modeLabel(o, i)), { txt: `quale modo di ${o.card.name}?` });
  },
  (c) => {
    const o = wordCard(c)!;
    if (modeCount(o)) c.v.m = Math.max(0, c.i('m'));
    const x = onlyLands(c.s, c.v.q, () => maxX(c.s, c.v.q, o));
    c.v.x = 0;
    if (x > 0) c.amount('x', x, `quanto vale X per ${o.card.name}?`);
  },
  (c) => { if (c.f.a.x?.i.length) c.v.x = c.amt('x'); c.v.ts = []; },
  ...Array.from({ length: 6 }, (_, i): ((c: Ctx) => void)[] => [
    (c) => {
      const o = wordCard(c)!, e = targetedEffects(o, c.v.m)[i];
      c.v.l = undefined;
      if (!e) return;
      o.xPaid = c.v.x;
      const l = legalTargets(c.s, c.v.q, e, o).filter((t) => !(c.v.ts as TargetRef[]).some((y) => y.kind === t.kind && y.id === t.id));
      c.v.l = l;
      const own = (t: TargetRef): PlayerId | undefined => (t.kind === 'player' ? t.id : t.kind === 'perm' ? c.perm(t.id)?.controller : c.s.stack.find((y) => y.id === t.id)?.controller);
      const nome = (t: TargetRef) => (t.kind === 'player' ? c.name(t.id) : t.kind === 'perm' ? `${nm(c.s, c.perm(t.id)!.obj)} (${c.name(own(t)!)})` : c.s.stack.find((y) => y.id === t.id)?.source.card.name ?? 'una carta');
      // L'IA lascia gli effetti utili sui propri permanenti e i danni su quelli del giocatore controllato.
      const good = /\b(?:gets? \+|gains?|counter on|untap|return target .* to the battlefield)\b/i.test(o.card.oracleText);
      const ai = l.findIndex((t) => (own(t) === (good ? c.me : c.v.q)));
      if (l.length) c.opt(`t${i}`, l.map(nome), { txt: `bersaglio di ${o.card.name}?`, ai: Math.max(0, ai) });
    },
    (c) => { const l = c.v.l as TargetRef[] | undefined; if (l?.length) (c.v.ts as TargetRef[]).push(l[Math.max(0, c.i(`t${i}`))]); },
  ]).flat(),
  (c) => {
    const o = wordCard(c)!, q = c.v.q as PlayerId;
    try {
      if (!able(c.s, q, o)) throw new Error('vietata');
      onlyLands(c.s, q, () => castSpell(c.s, q, o, c.v.ts, c.v.m, { x: c.v.x }));
    } catch { c.log(`${c.name(q)} non può lanciare ${o.card.name}.`); }
  },
];
S("Look at target opponent's hand and choose a card from it. You control that player until ~ finishes resolving. The player plays that card if able. While doing so, the player can activate mana abilities only if they're from lands that player controls and only if mana they produce is spent to activate other mana abilities of lands the player controls and/or to play that card. If the chosen card is cast as a spell, you control the player while that spell is resolving.",
  T('opponent', (c) => {
    c.v.q = c.tp;
    const h = c.hand('', c.tp);
    const ok = h.filter((o) => !isLand(o) && onlyLands(c.s, c.tp!, () => !!planPayment(c.s, c.tp!, costOf(c.s, o), undefined, { forObj: o })));
    const l = [...ok.sort((a, b) => Number(isCreature(a)) - Number(isCreature(b)) || cmcOf(b) - cmcOf(a)), ...h.filter((o) => !ok.includes(o))];
    c.ask('w', l.map((o) => o.card.name), l.map((o) => o.id), 1, 1, [0], `quale carta deve giocare ${c.name(c.tp)}?`);
  }),
  (c) => { const [o] = c.gotC('w'); if (!o) return c.stop(); c.v.o = o.id; },
  ...WORD);

// ————— Q, Stacking the Deck —————

const QLINE = 'Exile a card from your hand: Create a copy of ~. You may cast the copy. Activate only during your turn and only if ~ is exiled.';
S('Copia Q32.', (c) => {
  const o = c.pl(c.src.owner).exile.find((y) => y.id === c.src.id) ?? c.src;
  const base = (o.x11?.q32 as unknown as CardObject['card'] | undefined) ?? o.card;
  c.v.cost = base.faces?.[0]?.manaCost ?? base.manaCost;
  const k = (String(c.v.cost).match(/\{X\}/g) ?? []).length;
  if (!k) return;
  let n = 0;
  while (n < 40 && planPayment(c.s, c.me, parseCost(String(c.v.cost).replaceAll('{X}', `{${n + 1}}`)))) n++;
  c.amount('x', n, `quanto vale X per la copia di ${base.name}?`);
}, (c) => {
  const o = c.src, base = (o.x11?.q32 as unknown as CardObject['card'] | undefined) ?? o.card;
  c.v.x = c.f.a.x ? c.amt('x') : 0;
  c.pay('p', String(c.v.cost).replaceAll('{X}', `{${c.v.x}}`) || '{0}', { txt: `lanci la copia di ${base.name}?` });
}, (c) => {
  if (!c.paid('p')) return;
  const base = (c.src.x11?.q32 as unknown as CardObject['card'] | undefined) ?? c.src.card;
  const copy: CardObject = { id: c.s.nextId++, card: base, owner: c.me, isCommander: false, isToken: true, xPaid: c.v.x };
  bag(copy).copy = true;
  if (c.v.x) bag(copy).mad30 = true;
  castFreeAsAbility(c.s, c.me, copy, 'Q');
});
defineFirstLine((script, line) => {
  if (line !== QLINE) return false;
  const e = eff30('Copia Q32.'), g = cond18("it's your turn");
  if (!e || !g) return false;
  addZone31(script, { z: ['exile'], cost17: [{ k: 'c29', ctr: 'exHand30', n: 1, spec: JSON.stringify({ sp: '' }) }] as never, req: [g], e, text: 'Esilia una carta dalla mano: crea una copia di questa carta e puoi lanciarla.' });
  return true;
});
K('Q, Stacking the Deck|When', (c) => {
  c.shuffle();
  const { hit, all } = c.until((o) => !isLand(o));
  for (const o of all) c.put(o, 'exile');
  if (!hit) return;
  const f = hit.card.faces?.[0];
  bag(hit).q32 = hit.card as never;
  hit.card = { ...hit.card, id: `${hit.card.id}:q32`, oracleText: `${hit.card.oracleText}\n${QLINE}`, ...(f && { faces: [{ ...f, oracleText: `${f.oracleText}\n${QLINE}`.trim() }, ...hit.card.faces!.slice(1)] }) };
  ((st11(c.s).q32 ??= []) as number[]).push(hit.id);
  c.log(`${(hit.x11!.q32 as unknown as { name: string }).name} in esilio: esiliando una carta dalla mano, nel tuo turno, ne lanci una copia.`);
});
/** Fuori dall'esilio la carta perde l'abilità data da Q. */
function qGone(state: GameState): void {
  const l = st11(state).q32 as number[] | undefined;
  if (!l?.length) return;
  for (const id of [...l]) {
    if (state.players.some((q) => q.exile.some((o) => o.id === id))) continue;
    l.splice(l.indexOf(id), 1);
    const o = [...state.players.flatMap((q) => [...q.library, ...q.hand, ...q.graveyard, ...q.commandZone]), ...state.battlefield.map((x) => x.obj), ...state.stack.map((i) => i.source)].find((y) => y.id === id);
    if (o?.x11?.q32) { o.card = o.x11.q32 as never; delete o.x11.q32; }
  }
}

// ————— Spellweaver Volute —————

const inGy = (s: GameState, id: unknown): CardObject | undefined => (typeof id === 'number' ? s.players.flatMap((q) => q.graveyard).find((o) => o.id === id && isType(o, 'Instant')) : undefined);
const instants = (s: GameState) => s.players.flatMap((q) => q.graveyard).filter((o) => isType(o, 'Instant'));
/** La carta incantata si sceglie al lancio (o entrando, se non è stata lanciata). */
function chooseVolute(s: GameState, me: PlayerId, o: CardObject, not?: number): void {
  const l = instants(s).filter((y) => y.id !== not).sort((a, b) => cmcOf(b) - cmcOf(a));
  bag(o).vol32 = -1;
  if (!l.length) { bag(o).vol32 = 0; return; }
  askOpt10(s, me, o, { why: 'volute32', options: l.map((y) => `${y.card.name} (${s.players[y.owner].name})`), min: 1, max: 1, ai: [0], ids: l.map((y) => y.id) }, 'quale istantaneo in un cimitero incanti?');
}
defineEffect({ id: 'volute32', resolve: () => true, pick: ({ state, picks, ids, src }) => { if (src) { const o = findPerm(state, src.id)?.obj ?? src; bag(o).vol32 = ids[picks[0] ?? 0]; log(state, `${o.card.name} incanta ${inGy(state, ids[picks[0] ?? 0])?.card.name ?? 'una carta'}.`, findPerm(state, src.id)?.controller); } return true; } });
const VOL = 'Spellweaver Volute|Enchant instant card in a graveyard';
L(VOL, (script) => { (script.x11 ??= {}).volute32 = true; return x30(script, 'h312', { k: VOL }); });
hook(VOL, {
  selfCast: (s: GameState, p: PlayerId, o: CardObject) => chooseVolute(s, p, o),
  enter: (h, x, self) => { if (self && x.obj.x11?.vol32 === undefined) chooseVolute(h.s, h.me, x.obj); },
});
/** Senza la carta incantata l'Aura va nel cimitero. */
function voluteGone(state: GameState): void {
  for (const x of x11Perms(state, 'volute32')) {
    const id = x.obj.x11?.vol32;
    if (id === undefined || id === -1 || inGy(state, id)) continue;
    delete x.obj.x11!.vol32;
    log(state, `${x.obj.card.name} non incanta più nulla.`, x.controller);
    removePermanent(state, x, 'graveyard');
  }
}
K('Spellweaver Volute|Whenever', (c) => {
  const o = inGy(c.s, c.self?.obj.x11?.vol32);
  if (!o) return c.stop();
  c.v.o = o.id;
  c.yes('y', `lanci una copia di ${o.card.name} senza pagarne il costo di mana?`);
}, (c) => {
  const o = inGy(c.s, c.v.o);
  if (!o || !c.y('y') || !c.freeCopy(o)) return;
  if (c.self) bag(c.self.obj).vol32 = -1;
  c.exile(o);
  if (c.self) chooseVolute(c.s, c.me, c.self.obj, o.id);
});

// ————— Illusionary Mask —————

/**
 * Il costo della creatura si paga quando l'abilità si risolve (invece di {X} attivandola): così X è sempre quanto serve,
 * con i colori giusti, e nessuno paga a vuoto.
 */
const masked = (s: GameState, me: PlayerId) => s.players[me].hand.filter((o) => isType(o, 'Creature') && !!(o.card.faces?.[0]?.manaCost ?? o.card.manaCost) && !!planPayment(s, me, parseCost((o.card.faces?.[0]?.manaCost ?? o.card.manaCost).replaceAll('{X}', ''))));
A('Illusionary Mask|{X}', { head: '{0}: ' }, (c) => c.card('m', masked(c.s, c.me), { txt: 'quale creatura lanci a faccia in giù (pagandone il costo)?' }), (c) => {
  const [o] = c.gotC('m');
  const p = c.pl();
  if (!o || !p.hand.includes(o)) return;
  const plan = planPayment(c.s, c.me, parseCost((o.card.faces?.[0]?.manaCost ?? o.card.manaCost).replaceAll('{X}', '')));
  if (!plan) return;
  pay(c.s, c.me, plan);
  p.hand.splice(p.hand.indexOf(o), 1);
  o.faceDown = true;
  o.token = { power: 2, toughness: 2, colors: [], keywords: [] };
  bag(o).mask32 = true;
  c.log(`${c.name()} lancia una creatura a faccia in giù.`);
  pushStack(c.s, { id: c.s.nextId++, kind: 'spell', source: o, controller: c.me, effects: [], text: 'Creatura 2/2 a faccia in giù.', faceDown: true });
});
// L'IA la usa solo quando c'è chi reagisce a una creatura coperta: di norma lanciarla scoperta è meglio.
vale({ 'Illusionary Mask|{X}': (s, me) => (masked(s, me).length && s.battlefield.some((x) => x.controller === me && /face-down|face down/.test(x.obj.card.oracleText) && x.obj.card.name !== 'Illusionary Mask') ? 2 : 0) });

// ————— Karn Liberated —————

A('Karn Liberated|−14', (c) => restart32(c.s, c.me, c.exiledWith().filter((o) => !IS(o) && !/\bAura\b/.test(o.card.faces?.[0]?.typeLine ?? o.card.typeLine))));
// Conviene a chi è indietro nei punti vita (14 di lealtà in meno pesano molto nel conto dell'IA).
vale({ 'Karn Liberated|−14': (s, me) => (alivePlayers(s).every((q) => q.id === me || q.life >= s.players[me].life) ? 40 : 4) });
void defineCleared31; void castSpec16; void refreshAttachments; void X; void scriptFor;
