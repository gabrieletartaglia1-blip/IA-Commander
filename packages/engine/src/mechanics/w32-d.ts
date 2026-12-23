/** Ondata 32, gruppo d: copie, nomi e testi cambiati, dadi, Attrazioni, inneschi unici. Regole della quinta lettura (vedi README.md). */
import { askOpt10, bag, creatureTypesFor, findPerm, hasSubtype, isCreature, isLand, isType, log, nm, power, resolveEffects, rng, saveRng, st11 } from '../game.ts';
import { cond18, scriptFor } from '../abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { ACT30 } from './registry.ts';
import { rules30, x30 } from './w30-statics-lib.ts';
import { type Ctx, K, L30, type Part, T } from './w30-trigother-lib.ts';
import { T31, X, sacd, tgIt } from './w31-activated-lib.ts';
import { C31, L, S31 as S, W as RIGA } from './w31-statics1-lib.ts';
import { chap, trig } from './w31-statics2-lib.ts';
import { W, watch } from './w31-trigself-lib.ts';
import { c9, defineCleared31 } from './w31-reg-statics.ts';
import { D32 } from './w32-d-hook.ts';

// I filtri delle vecchie letture ("this turn", "copy"…) non devono scartare queste carte.
defineCleared31("Toralf, God of Fury // Toralf's Hammer", "Toralf's Hammer", 'Psychic Paper', 'Vesuvan Shapeshifter', 'The Valeyard', 'Ob Nixilis, the Adversary', 'The Revelations of Ezio', "Wren's Run Hydra", 'Ob Nixilis of the Black Oath', 'Emerald Dragon // Dissonant Wave', 'Dissonant Wave', 'Monitor Monitor', "Aurelia's Vindicator", 'Bamboozling Beeble', 'Serum Powder', 'Kang the Conqueror', 'Infinite Reflection', 'Swirl the Mists', 'Lightning Storm', 'Spy Kit', 'Done for the Day', "Volrath's Shapeshifter", 'Yixlid Jailer', 'Balduvian Shaman', 'City in a Bottle', 'Barbarian Guides', 'Balloon Stand', 'Pick-a-Beeble', 'Ferris Wheel');

// ————— Toralf's Hammer —————
L('Equipped creature has "{1}{R}, {T}, Unattach ~: It deals 3 damage to any target. Return ~ to its owner\'s hand."', (s) => x30(s, 'st29', { w: [{ k: 'host' }], g: ["{1}{R}, {T}, UNATT31 Toralf's Hammer: TORA32"] }));
/** Il danno lo infligge il martello, che poi torna in mano. */
S('TORA32', T('any', (c) => { const h = c.perm(Number(c.src.x11?.eq31 ?? -1)); c.dmg(c.t ?? c.tp, 3, h?.obj ?? c.src); c.bounce(h); }));

// ————— Avatar Aang —————
K('Avatar Aang // Aang, Master of Elements|Whenever you waterbend', { h: { e: 'bend32', who: 'you' } } as never, (c) => c.draw(1), (c) => { if (new Set(c.evs('bend32', (x) => x.p === c.me).map((x) => x.f)).size >= 4) c.do('Transform ~.'); });

// ————— The Valeyard —————
L('If an opponent would face a villainous choice, they face that choice an additional time.', (s) => x30(s, 'vill32', {}));
D32.vill = (state, p) => rules30<object>(state, 'vill32').filter(([w]) => w.controller !== p).length;

// ————— The Revelations of Ezio —————
W('ezio32', (h) => h.ev.e === 'attack' && h.x?.controller === h.me && hasSubtype(h.x.obj, 'Assassin'), (c) => c.ctr(c.subP, '+1/+1'));
S('Whenever an Assassin you control attacks this turn, put a +1/+1 counter on it', (c) => watch(c, 'ezio32', { once: false }));

// ————— Wren's Run Hydra —————
RIGA('Reinforce X—{X}{G}{G}', '{X}{G}{G}, Discard ~: Put X +1/+1 counters on target creature.');

// ————— Ob Nixilis of the Black Oath —————
// Dentro il testo di un emblema il motore scrive gli apostrofi come virgolette.
for (const q of ["'", '"']) S(`You gain X life and draw X cards, where X is the sacrificed creature${q}s power`, (c) => { const o = sacd(c), n = o ? Math.max(0, c.pow(o)) : 0; c.gain(n); c.draw(n); });

// ————— Dissonant Wave —————
S('Counter target activated or triggered ability from a noncreature source', T31('ability', (t) => !!t.it && (t.it.kind === 'ability' || t.it.kind === 'trigger') && t.it.source.id !== t.src?.id && !isCreature(t.it.source), (c) => {
  const it = tgIt(c), i = it ? c.s.stack.indexOf(it) : -1;
  if (!it || i < 0) return;
  c.s.stack.splice(i, 1);
  c.log(`L'abilità di ${it.source.card.name} è neutralizzata.`);
}));

// ————— Virtual Assistant —————
K('Virtual Assistant|Whenever you cast', { h: { e: 'cast', who: 'you', ok: (h) => !!h.o?.kicked && !!scriptFor(h.o.card).x11?.teamwork15 } }, 'Create a 1/1 colorless Robot Hero artifact creature token with flying.');

// ————— Done for the Day —————
const FESTA = ['Employee', 'Performer', 'Robot'];
const lavora = (state: GameState, p: PlayerId, t: string) => state.battlefield.some((x) => x.controller === p && hasSubtype(x.obj, t));
C31('FESTA32', ({ state, me }) => FESTA.some((t) => lavora(state, me, t)));
/** L'adesivo non fa nulla (nessuno ha fogli di adesivi, come nel resto del motore): si annota e basta. */
L("At the beginning of your end step, if you control an Employee, a Performer, or a Robot, you may get {TK} or create a Treasure token. If you control all three, you may put a sticker on a nonland permanent you own.", (s) => trig(s, 'Alla fine del tuo turno: {TK} o Tesoro.', 'endStep', 'festa32', FINE32, { gate9: cond18('FESTA32') }));
const FINE32: Part[] = [
  (c) => c.opt('q', ['{TK} (un biglietto)', 'Una pedina Tesoro', 'Niente'], { ai: 1, txt: 'che cosa prendi?' }),
  (c) => { if (c.i('q') === 0) resolveEffects(c.s, c.me, c.src, [c9('tk31', { n: 1 })], [], c.item); else if (c.i('q') === 1) c.do('Create a Treasure token.'); if (FESTA.every((t) => lavora(c.s, c.me, t))) c.log('Nessun foglio di adesivi: non succede nulla.'); },
];

// ————— Serum Powder —————
L('Any time you could mulligan and ~ is in your hand, you may exile all the cards from your hand, then draw that many cards.', (s) => x30(s, 'powder32', {}));
D32.powder = (state, p, id) => {
  const q = state.players[p], o = q.hand.find((x) => x.id === id);
  if (!o || !scriptFor(o.card).x11?.powder32) return false;
  const n = q.hand.length;
  q.exile.push(...q.hand.splice(0));
  q.hand.push(...q.library.splice(0, n));
  log(state, `${q.name} usa ${o.card.name}: esilia la mano (${n} carte) e ne pesca altrettante.`, p);
  return true;
};

// ————— Kang the Conqueror —————
/** I turni extra stanno in una pila: si ricorda a che profondità sta quello di Kang, e lo si riconosce quando comincia. */
S("Put a +1/+1 counter on ~. Take an extra turn after this one. During that turn, power-up abilities can't be activated", (c) => {
  c.ctr(c.self, '+1/+1');
  (c.s.extraTurns ??= []).unshift(c.me);
  ((st11(c.s).kang32 ??= []) as number[]).push(c.s.extraTurns.length);
  c.log(`${c.name()} giocherà un turno extra dopo questo.`);
});
D32.noPower = (state) => st11(state).noPow32 === state.turn;

// ————— Barbarian Guides —————
const TERRE = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Cave', 'Desert', 'Gate', 'Lair', 'Locus', 'Mine', 'Power-Plant', 'Sphere', 'Tower', "Urza's", 'Town', 'Planet'];
S("Choose a land type. Target creature you control gains snow landwalk of the chosen type until end of turn. Return that creature to its owner's hand at the beginning of the next end step",
  T('creature you control', (c) => {
    c.v.t = c.t!.obj.id;
    const n = (t: string) => c.perms('land').filter((x) => c.opps.includes(x.controller) && isType(x.obj, 'Snow') && hasSubtype(x.obj, t)).length;
    c.opt('q', TERRE, { txt: 'quale tipo di terra?', ai: TERRE.reduce((b, t, i) => (n(t) > n(TERRE[b]) ? i : b), 0) });
  }),
  (c) => { const x = c.perm(c.v.t); if (!x) return; c.mod(x, { txt: [`SNOWALK32 ${TERRE[c.i('q')]}`] }, 'eot'); c.log(`${nm(c.s, x.obj)} non può essere bloccata da chi controlla ${TERRE[c.i('q')]} neve.`); c.later('end', 'inMano32', x.obj.id); });
for (const t of TERRE) L(`SNOWALK32 ${t}`, (s) => x30(s, 'walk31', { sp: `snow ${t}` }));
L30('inMano32', (c) => c.bounce(c.subP));

// ————— Gli eventi e i momenti del turno —————
const prima = ACT30.event;
ACT30.event = (state, ev) => {
  prima?.(state, ev);
  if (ev.e === 't:upkeep' && st11(state).kang32) {
    const l = st11(state).kang32 as number[], n = state.extraTurns?.length ?? 0;
    if (st11(state).xturn30 === state.turn && l.includes(n + 1)) { st11(state).noPow32 = state.turn; log(state, 'In questo turno non si possono attivare abilità potenziamento (Kang the Conqueror).', state.active); }
    st11(state).kang32 = l.filter((d) => d <= n);
  }
};
