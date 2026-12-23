/** Ondata 32, gruppo d: copie, nomi e testi cambiati, dadi, Attrazioni, inneschi unici. Regole della quinta lettura (vedi README.md). */
import { KNOWN_KEYWORDS, type Keyword, cond18, scriptFor } from '../abilities.ts';
import { askOpt10, bag, cmcOf, findPerm, hasSubtype, isCreature, isLand, isType, log, nm, pay, permValue0, pushStack, resolveEffects, rng, saveRng, st11, turnFaceUp } from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, PlayerId, StackItem } from '../types.ts';
import { ownCard } from './become-copy.ts';
import { copyStackItem } from './copies.ts';
import { ACT30 } from './registry.ts';
import { notePerm } from './turn-log.ts';
import { become29 } from './w29-activated-become.ts';
import { rules30, x30 } from './w30-statics-lib.ts';
import { K, L30, type Part, T } from './w30-trigother-lib.ts';
import { T31, exileWith, pinned, sacd, tgIt } from './w31-activated-lib.ts';
import { c9, defineCleared31, defineEffect } from './w31-reg-statics.ts';
import { C31, L, N31, S31 as S, W as RIGA, ctx31, read31, rule31 } from './w31-statics1-lib.ts';
import { trig } from './w31-statics2-lib.ts';
import { D, W, createdBy, linesOf, pushTo, watch } from './w31-trigself-lib.ts';
import { distruggiNR } from './w31-trigother-lib.ts';
import { D32 } from './w32-d-hook.ts';
import './w32-d2.ts';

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

// ————— Vesuvan Shapeshifter —————
const GIU = 'At the beginning of your upkeep, GIU32.';
L("As ~ enters or is turned face up, you may choose another creature on the battlefield. If you do, until ~ is turned face down, it becomes a copy of that creature, except it has \"At the beginning of your upkeep, you may turn ~ face down.\"", (s) => { x30(s, 'vesu32', {}); s.clone10 = { from: 'creatureAny', txt20: GIU.slice(0, -1) } as never; });
S('GIU32', (c) => { const x = c.self; if (x && !x.obj.faceDown && x.obj.orig10) c.yes('y', `giri ${nm(c.s, x.obj)} a faccia in giù?`, { ai: false }); },
  (c) => {
    const x = c.self;
    if (!x || !c.y('y') || !x.obj.orig10) return;
    x.obj.card = x.obj.orig10; x.obj.orig10 = undefined;
    x.obj.faceDown = true;
    x.obj.token = { power: 2, toughness: 2, colors: [], keywords: [] };
    c.refresh();
    c.log(`${c.name()} gira a faccia in giù ${x.obj.card.name}.`);
  });
/** Prima di girarlo (e di pagare) si sceglie la creatura: così l'abilità "mentre viene girata" vale subito. */
D32.upAsk = (state, p, x, free) => {
  if (!scriptFor(x.obj.card).x11?.vesu32 || x.obj.x11?.vesu32 !== undefined) return false;
  const l = state.battlefield.filter((y) => y !== x && isCreature(y.obj) && !y.obj.faceDown).sort((a, b) => permValue0(b) - permValue0(a));
  if (!l.length) return false;
  if (!state.players[p].isHuman) { bag(x.obj).vesu32 = l[0].obj.id; return false; }
  askOpt10(state, p, x.obj, { why: free ? 'vesuF32' : 'vesu32', options: ['Nessuna', ...l.map((y) => `${nm(state, y.obj)} (${state.players[y.controller].name})`)], ids: [-1, ...l.map((y) => y.obj.id)], min: 1, max: 1, ai: [1] }, 'di quale creatura diventa una copia?');
  return true;
};
const scelta = (free: boolean) => ({ resolve: () => true, pick: ({ state, player, picks, ids, src }: { state: GameState; player: PlayerId; picks: number[]; ids: number[]; src: CardObject | undefined }) => {
  const x = src && findPerm(state, src.id);
  if (!x?.obj.faceDown) return true;
  bag(x.obj).vesu32 = ids[picks[0] ?? 0] ?? -1;
  if (free) ctx31(state, player, x.obj).faceUp(x); else turnFaceUp(state, player, x.obj.id);
  return true;
} });
defineEffect({ id: 'vesu32', ...scelta(false) } as never);
defineEffect({ id: 'vesuF32', ...scelta(true) } as never);
D32.up = (state, x) => {
  const id = x.obj.x11?.vesu32 as number | undefined;
  if (id === undefined) return;
  delete x.obj.x11!.vesu32;
  const y = findPerm(state, id);
  if (!y) return;
  const b = y.obj.front ?? ownCard(y.obj), txt = (t: string) => [t, GIU].filter(Boolean).join('\n');
  x.obj.orig10 = x.obj.card;
  x.obj.card = { ...b, id: `${b.id}:vesu32`, oracleText: txt(b.oracleText), ...(b.faces?.length && { faces: [{ ...b.faces[0], oracleText: txt(b.faces[0].oracleText) }, ...b.faces.slice(1)] }) };
  log(state, `${x.obj.orig10.name} diventa una copia di ${b.name}.`, x.controller);
};

// ————— Ob Nixilis, the Adversary —————
L("Casualty X. The copy isn't legendary and has starting loyalty X.", (s) => { s.casualty = 1; x30(s, 'casX32', {}); });
D32.casual = (state, p, obj, x) => {
  if (!scriptFor(obj.card).x11?.casX32) return false;
  const it = state.stack.find((i) => i.kind === 'spell' && i.source === obj);
  if (!it) return false;
  const n = state.nextId;
  copyStackItem(state, p, it);
  for (const i of state.stack) if (i.source.id >= n && i.source.x11?.copy && i.source.card === obj.card) i.source.card = { ...obj.card, id: `${obj.card.id}:cas${x}`, typeLine: obj.card.typeLine.replace(/\bLegendary /, ''), loyalty: String(x) };
  return true;
};

// ————— Aurelia's Vindicator —————
L('Disguise {X}{3}{W}', (s) => { s.morph = { mana: '{X}{3}{W}' }; });
K("Aurelia's Vindicator|When ~ is turned", (c) => {
  const mio = (o: CardObject, p: PlayerId) => (p === c.me ? -100 : 0) + cmcOf(o);
  const l = [...c.legal('other creature').map((x) => ({ id: x.obj.id, t: `${nm(c.s, x.obj)} (${c.name(x.controller)})`, v: 50 + mio(x.obj, x.controller) })),
    ...c.s.players.flatMap((q) => q.graveyard.filter((o) => isType(o, 'Creature')).map((o) => ({ id: o.id, t: `${o.card.name} (cimitero di ${q.name})`, v: mio(o, q.id) })))].sort((a, b) => b.v - a.v);
  const n = Number(c.src.x11?.morphX31 ?? 0);
  c.ask('x', l.map((y) => y.t), l.map((y) => y.id), 0, n, l.flatMap((y, i) => (y.v > 0 && i < n ? [i] : [])), `quali creature esili (al massimo ${n})?`);
}, (c) => { exileWith(c, (c.f.a.x?.id ?? []).map((id) => c.perm(id)?.obj ?? c.obj(id))); });
K("Aurelia's Vindicator|When ~ leaves", (c) => { for (const o of pinned(c)) c.put(o, 'hand'); });

// ————— Infinite Reflection —————
K('Infinite Reflection|When ~ enters', { h: 'When ~ enters' }, (c) => { const h = c.host; if (h) for (const x of c.mine('creature')) if (x !== h && !c.tok(x)) c.become(x, h, 'perm'); });
L('Nontoken creatures you control enter as a copy of enchanted creature.', (s) => x30(s, 'refl32', {}));
D32.copyIn = (state, o, p) => {
  if (o.token || o.isToken) return false;
  const h = rules30<object>(state, 'refl32', p).map(([w]) => (w.attachedTo === undefined ? undefined : findPerm(state, w.attachedTo))).find((x) => x && x.obj !== o);
  if (!h || h.obj.faceDown) return false;
  o.orig10 ??= o.card;
  o.card = h.obj.front ?? ownCard(h.obj);
  log(state, `Infinite Reflection: ${o.orig10.name} entra come copia di ${o.card.name}.`, p);
  return true;
};

// ————— Saproling Burst —————
N31('FADE32', ({ state, src }) => findPerm(state, Number(findPerm(state, src?.id ?? -1)?.x11?.creata31 ?? -1))?.fade ?? 0);
S('Create a green Saproling creature token. It has "~\'s power and toughness are each equal to the number of fade counters on ~."', (c) => { c.tokCard({ name: 'Saproling', type: 'Creature — Saproling', text: "Saproling's power and toughness are each equal to FADE32.", p: 0, t: 0, colors: 'G' }); });
K('Saproling Burst|When ~ leaves', (c) => { for (const x of createdBy(c)) distruggiNR(c, x); });

// ————— Miss Highwater —————
K('Miss Highwater|Whenever', { h: { e: 'dmg', self: true, f: 'combat', toP: 'player', ok: (h) => h.ev.q !== undefined && h.ev.to === undefined && h.s.players[h.ev.q].x11?.contr32 === undefined } },
  (c) => c.yes('y', `scarti la mano (${c.pl(c.p).hand.length} carte) per pescare sette carte? Se poi perdi la partita, ${c.name()} avrà una copia di ogni tuo artefatto e creatura.`, { p: c.p, ai: c.pl(c.p).hand.length <= 4 }),
  (c) => {
    if (!c.y('y') || c.pl(c.p).x11?.contr32 !== undefined) return;
    for (const o of [...c.pl(c.p).hand]) c.discard(o, c.p);
    c.draw(7, c.p);
    bag(c.pl(c.p)).contr32 = { p: c.me, src: c.src } as never;
    c.log(`${c.name(c.p)} ottiene un segnalino contratto.`, c.p);
  });
D('patto32', (c) => { for (const o of c.v.cards as CardObject[]) c.copyTok(o); });
D32.lost = (state, p) => {
  const k = state.players[p].x11?.contr32 as unknown as { p: PlayerId; src: CardObject } | undefined;
  if (!k || state.players[k.p].lost) return;
  const cards = state.battlefield.filter((x) => x.controller === p && !x.obj.faceDown && (isCreature(x.obj) || isType(x.obj, 'Artifact'))).map((x) => ({ id: x.obj.id, owner: x.obj.owner, isCommander: false, card: x.obj.front ?? ownCard(x.obj), ...(x.obj.token && { token: x.obj.token }) }));
  if (cards.length) pushTo(state, k.p, k.src, 'patto32', { v: { cards } });
};

// ————— The Celestial Toymaker —————
K('The Celestial Toymaker|Whenever ~ attacks',
  (c) => { const l = c.top(3); c.v.d = c.def() ?? c.opps[0]; c.v.l = l.map((o) => o.id); c.card('g', l, { max: 3, min: 0, ai: [0], txt: 'quali carte metti nel mucchio coperto? (le altre vanno in quello scoperto)' }); },
  (c) => {
    const g = c.gotC('g').map((o) => o.id), l = (c.v.l as number[]).map((id) => c.obj(id)!), su = l.filter((o) => !g.includes(o.id));
    c.v.g = g;
    c.log(`${c.name()} divide le carte: ${g.length} coperte; scoperte: ${su.map((o) => o.card.name).join(', ') || 'nessuna'}.`);
    if (l.length) c.opt('q', [`Mucchio coperto (${g.length} ${g.length === 1 ? 'carta' : 'carte'})`, `Mucchio scoperto: ${su.map((o) => o.card.name).join(', ') || 'vuoto'}`], { p: c.v.d, txt: `quale mucchio va in mano a ${c.name()}?`, ai: g.length * 3 <= su.reduce((n, o) => n + (isLand(o) ? 1 : 1 + cmcOf(o)), 0) ? 0 : 1 });
  },
  (c) => { const giu = c.i('q') === 0; for (const id of c.v.l as number[]) c.put(c.obj(id), (c.v.g as number[]).includes(id) === giu ? 'hand' : 'exile'); });
const mucchi = (state: GameState): number => { const m = st11(state).pile32 as { t: number; n: number } | undefined; return m?.t === state.turn ? m.n : 0; };
K('The Celestial Toymaker|At the beginning', (c) => { const n = mucchi(c.s); if (n) for (const p of c.opps) c.lose(2 * n, p); });

// ————— Mirror-Shield Hoplite —————
const backup = (it: StackItem): boolean => it.kind === 'trigger' && /^Backup \d/.test(it.text);
K('Mirror-Shield Hoplite|Whenever', { h: { e: 'backup32', who: 'you', sp: 'creature' } } as never,
  (c) => {
    const it = st11(c.s).back32 as unknown as StackItem | undefined;
    if (!it) return;
    c.log(`${c.name()} copia l'abilità ${it.text} di ${it.source.card.name}.`);
    pushStack(c.s, { ...it, id: c.s.nextId++, controller: c.me });
  });

/** Una magia o abilità comincia a risolversi. */
D32.item = (state, it, targets) => {
  // Toymaker: magie e abilità che hanno fatto indovinare qualcosa o dividere in mucchi.
  if (/\bpiles?\b|\bguess(?:es|ed)?\b/.test(it.kind === 'spell' ? it.source.card.oracleText : it.text) && !(it.kind === 'spell' && !isType(it.source, 'Instant') && !isType(it.source, 'Sorcery')) && !/for each spell or ability that caused/.test(it.text)) st11(state).pile32 = { t: state.turn, n: mucchi(state) + 1 };
  // Backup: un'altra creatura ottiene le abilità scritte sotto, fino a fine turno.
  const t = targets?.[0];
  const x = backup(it) && t?.kind === 'perm' ? findPerm(state, t.id) : undefined;
  if (!x) return;
  const { targets: _t, ward21Set: _w, ...copia } = it;
  st11(state).back32 = copia as never;
  notePerm(state, 'backup32', x);
  if (x.obj.id === it.source.id) return;
  const l = linesOf(it.source), i = l.findIndex((y) => /^Backup \d/.test(y));
  if (i < 0) return;
  const kws: Keyword[] = [], txt: string[] = [];
  for (const y of l.slice(i + 1).map((z) => z.replace(/ ?\([^)]*\)/g, '').trim()).filter(Boolean)) { const k = y.toLowerCase().split(', '); if (k.every((w) => (KNOWN_KEYWORDS as readonly string[]).includes(w))) kws.push(...(k as Keyword[])); else txt.push(y); }
  if (kws.length + txt.length) become29(state, x, { ...(kws.length && { kws }), ...(txt.length && { txt }) }, 'eot', it.controller, it.source.id);
};

// ————— Monitor Monitor, Bamboozling Beeble —————
/** Il risultato di un dado serve subito: quando ritirare si decide prima (mentre entra e a ogni tuo mantenimento). */
const SOGLIE = ['Non ritirare', 'Ritira se esce 1', 'Ritira nel quarto più basso', 'Ritira nella metà più bassa', 'Ritira sempre'];
L('Once each turn, you may pay {1} to reroll one or more dice you rolled.', (s) => { x30(s, 'reroll32', {}); x30(s, 'tokP31', { opts: SOGLIE, mk: [], txt: 'quando ritiri un dado pagando {1}? (una volta per turno)' }); rule31(s, 'ent31', 'pref31'); return read31(s, false, ['At the beginning of your upkeep, PREF31.']); });
S('The next time target player would roll one or more dice this turn, instead they roll that many dice plus one and you choose one of those rolls to ignore',
  T('player', (c) => { c.v.p = c.tp; c.opt('q', ['Il più basso', 'Il più alto'], { ai: c.tp === c.me ? 0 : 1, txt: 'quale risultato ignorerai?' }); }),
  (c) => { ((st11(c.s).beeb32 ??= []) as object[]).push({ p: c.v.p, alto: c.i('q') === 1, t: c.s.turn }); });
D32.die = (state, p, v, sides) => {
  const tira = () => { const r = rng(state); const n = r.int(sides) + 1; saveRng(state, r); return n; };
  const l = ((st11(state).beeb32 ?? []) as { p: PlayerId; alto: boolean; t: number }[]).filter((b) => b.t === state.turn), b = l.find((y) => y.p === p);
  if (b) {
    st11(state).beeb32 = l.filter((y) => y !== b);
    const n = tira();
    log(state, `Bamboozling Beeble: ${state.players[p].name} tira un dado in più (${v} e ${n}); si ignora ${b.alto ? 'il più alto' : 'il più basso'}.`, p);
    v = b.alto ? Math.min(v, n) : Math.max(v, n);
  }
  for (const [w] of rules30<object>(state, 'reroll32', p)) {
    const k = state.players[p].isHuman ? Number(w.x11?.pref31 ?? 0) : 3;
    if (v > [0, 1, sides / 4, sides / 2, sides][k] || w.x11?.rer32 === state.turn) continue;
    const plan = planPayment(state, p, parseCost('{1}'));
    if (!plan) continue;
    pay(state, p, plan);
    bag(w).rer32 = state.turn;
    const n = tira();
    log(state, `${nm(state, w.obj)}: ${state.players[p].name} paga {1} e ritira il dado (${v} → ${n}).`, p);
    v = n;
  }
  return v;
};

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
