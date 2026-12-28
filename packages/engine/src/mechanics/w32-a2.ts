/**
 * Ondata 32, gruppo a: gli agganci chiamati da game.ts per le carte di w32-a.ts.
 *
 * Permessi (`Per32`): "puoi giocare quella carta" quando la carta non sta in esilio con un permesso normale
 * (la cima del grimorio o la mano di un altro, un cimitero qualunque). Per valutarla e per lanciarla la carta si presta:
 * passa per un attimo nell'esilio (o, con Shaman's Trance, nel cimitero) di chi la gioca, che ne risulta proprietario,
 * e poi tutto torna com'era. Così costi, sconti e controlli sono quelli di sempre.
 */
import type { Card } from '@iac/cards';
import { scriptFor } from '../abilities.ts';
import { altCast, askOpt10, cmcOf, createGame, creaturesOf, enterBattlefield, findPerm, isLand, isType, log, planCast, refreshAttachments, shuffle16, st11, x11Perms } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem } from '../types.ts';
import { ownCard } from './become-copy.ts';
import { fromLib, log28 } from './turn-log.ts';

export interface Per32 {
  p: PlayerId;
  /** Dove sta la carta: cima del grimorio di `who`, mano di `who`, un cimitero, l'esilio; 'trance': i cimiteri degli altri come se fossero il tuo; 'adv': solo come Avventura, dal cimitero. */
  z: 'top' | 'hand' | 'gy' | 'ex' | 'trance' | 'adv';
  who?: PlayerId; ids?: number[];
  /** Il turno in cui vale; `next`: fino alla fine del tuo prossimo turno (che è `exp`); senza `t`: finché la carta resta lì. */
  t?: number; next?: boolean; exp?: number;
  any?: boolean; free?: boolean; one?: boolean; spell?: boolean; mine?: boolean;
  /** Vale finché chi l'ha controlla questo permanente. */
  need?: number;
  /** Si paga {valore di mana} con il dominio dell'acqua. */
  wb?: boolean;
  /** Regola fissa di Coram: l'id di Coram. */
  coram?: number;
}
const perms32 = (state: GameState): Per32[] => (st11(state).perm32 ??= []) as Per32[];
export function permit32(state: GameState, x: Per32): void { perms32(state).push(x); }
const live32 = (state: GameState, x: Per32): boolean =>
  (x.t === undefined || x.t === state.turn || (!!x.next && (x.exp === undefined || x.exp === state.turn))) && (!x.mine || state.active === x.p) && (x.need === undefined || findPerm(state, x.need)?.controller === x.p);
/** All'inizio di un turno: chi scade se ne va, chi vale fino alla fine del tuo prossimo turno sa quando finisce. */
export function turn32(state: GameState, player: PlayerId): void {
  const l = st11(state).perm32 as Per32[] | undefined;
  if (l?.length) {
    for (const x of l) if (x.next && x.exp === undefined && x.p === player && state.turn > (x.t ?? 0)) x.exp = state.turn;
    st11(state).perm32 = l.filter((x) => (x.t === undefined || x.t === state.turn || (x.next && (x.exp === undefined || x.exp >= state.turn))) && (x.need === undefined || findPerm(state, x.need)?.controller === x.p) && (x.z !== 'ex' || state.players.some((q) => q.exile.some((o) => x.ids!.includes(o.id))))) as never;
  }
}

interface Lent { o: CardObject; from: CardObject[]; per: Per32 }
let BUSY = 0;
/** Mentre si lancia una carta prestata: da dove viene, e se si paga con il dominio dell'acqua. */
let FROM: 'gy' | 'hand' | 'lib' | 'exile' | undefined;
const WB = new Set<number>();
/** Le carte finite nei cimiteri dai grimori in questo turno. */
export const milled32 = (state: GameState): Set<number> => new Set([...log28(state).ev.filter((e) => fromLib(e) && e.o !== undefined).map((e) => e.o!), ...state.players.flatMap((q) => q.graveyard.filter((o) => o.x11?.surv31 === state.turn).map((o) => o.id))]);
const usedCoram = (state: GameState, id: number, land: boolean) => st11(state)[`coram32:${id}:${land ? 1 : 0}`] === state.turn;
const active32 = (state: GameState): boolean => !!(st11(state).perm32 as Per32[] | undefined)?.length || x11Perms(state, 'coram32').length > 0;
/** Le carte che `p` può giocare grazie a un permesso. */
export function lent32(state: GameState, p: PlayerId): Lent[] {
  if (!active32(state)) return [];
  const l = [...((st11(state).perm32 ?? []) as Per32[]).filter((x) => x.p === p && live32(state, x))];
  if (state.active === p) for (const w of x11Perms(state, 'coram32', p)) l.push({ p, z: 'gy', ids: [...milled32(state)], coram: w.obj.id });
  const out: Lent[] = [];
  const add = (o: CardObject | undefined, from: CardObject[], per: Per32) => {
    if (!o || out.some((x) => x.o === o) || (isLand(o) && (per.spell || per.wb)) || (per.coram !== undefined && usedCoram(state, per.coram, isLand(o)))) return;
    // Le tue carte che puoi già lanciare dal cimitero restano come sono.
    if (o.owner === p && per.z === 'gy' && altCast0(state, o)) return;
    out.push({ o, from, per });
  };
  for (const x of l) {
    if (x.z === 'adv') continue;
    if (x.z === 'top') { const q = state.players[x.who!]; const o = q.library[0]; if (o && !q.lost && (!x.ids || x.ids.includes(o.id))) add(o, q.library, x); } else if (x.z === 'hand') { const q = state.players[x.who!]; if (!q.lost) for (const o of q.hand) add(o, q.hand, x); } else for (const q of state.players) { if (x.z === 'trance' && q.id === p) continue; const z = x.z === 'ex' ? q.exile : q.graveyard; for (const o of z) if (x.z === 'trance' || x.ids!.includes(o.id)) add(o, z, x); }
  }
  return out;
}
const altCast0 = (state: GameState, o: CardObject) => { BUSY++; try { return altCast(state, o); } finally { BUSY--; } };
type Imp = NonNullable<GameState['impulse10']>[number];
const entry = (state: GameState, p: PlayerId, x: Lent): Imp => ({ player: p, obj: x.o.id, turn: state.turn, ...(x.per.free && { free: true }), ...(x.per.any && { any26: true }) });
/** Esegue `fn` con le carte prestate a `p`; dopo, tutto torna com'era. */
function borrow<T>(state: GameState, p: PlayerId, xs: Lent[], fn: () => T): T {
  const me = state.players[p];
  const zones = new Set([me.exile, me.graveyard, ...xs.map((x) => x.from)]);
  const saved = [...zones].map((z) => [z, [...z]] as const);
  const own = xs.map((x) => x.o.owner), imp = state.impulse10, wb = xs.filter((x) => x.per.wb && !WB.has(x.o.id)).map((x) => x.o.id);
  const ids = new Set(xs.map((x) => x.o));
  for (const z of new Set(xs.map((x) => x.from))) z.splice(0, z.length, ...z.filter((o) => !ids.has(o)));
  for (const x of xs) { x.o.owner = p; (x.per.z === 'trance' ? me.graveyard : me.exile).push(x.o); }
  state.impulse10 = [...(imp ?? []).filter((i) => !xs.some((x) => x.o.id === i.obj)), ...xs.filter((x) => x.per.z !== 'trance').map((x) => entry(state, p, x))];
  for (const id of wb) WB.add(id);
  BUSY++;
  try { return fn(); } finally {
    BUSY--;
    for (const id of wb) WB.delete(id);
    state.impulse10 = imp;
    xs.forEach((x, i) => { x.o.owner = own[i]; });
    for (const [z, was] of saved) z.splice(0, z.length, ...was);
  }
}
/** Le carte lanciabili (o le terre giocabili) di sempre, più quelle dei permessi. `undefined`: niente permessi, si va avanti come sempre. */
export function extra32(state: GameState, p: PlayerId, land: boolean, fn: () => CardObject[]): CardObject[] | undefined {
  if (BUSY || !active32(state)) return undefined;
  let xs = lent32(state, p).filter((x) => isLand(x.o) === land);
  // Dai cimiteri degli altri: solo ciò che si potrebbe giocare dal proprio.
  xs = xs.filter((x) => x.per.z !== 'trance' || land || borrow(state, p, [x], () => !!altCast(state, x.o)));
  if (!xs.length) return undefined;
  const more = borrow(state, p, xs, fn).filter((o) => xs.some((x) => x.o === o));
  BUSY++;
  try { return [...new Set([...fn(), ...more])]; } finally { BUSY--; }
}
const find32 = (state: GameState, p: PlayerId, o: CardObject): Lent | undefined => (BUSY ? undefined : lent32(state, p).find((x) => x.o === o));
/** Un calcolo su una carta (costo, pagamento, modo di lanciarla) come se fosse già prestata a chi può giocarla. */
export function via32<T>(state: GameState, o: CardObject, fn: () => T, p: PlayerId = state.waitingFor): { v: T } | undefined {
  const x = find32(state, p, o);
  return x && { v: borrow(state, p, [x], () => fn()) };
}
function used32(state: GameState, x: Lent): void {
  if (x.per.coram !== undefined) st11(state)[`coram32:${x.per.coram}:${isLand(x.o) ? 1 : 0}`] = state.turn;
  if (x.per.one) st11(state).perm32 = perms32(state).filter((y) => y !== x.per) as never;
}
/** Lancia davvero una carta prestata. */
export function lend32(state: GameState, p: PlayerId, o: CardObject, fn: () => void): void {
  const x = find32(state, p, o);
  if (!x) return fn();
  const me = state.players[p], to = x.per.z === 'trance' ? me.graveyard : me.exile, i = x.from.indexOf(o), own = o.owner, imp = state.impulse10;
  x.from.splice(i, 1);
  o.owner = p;
  to.push(o);
  if (to === me.exile) state.impulse10 = [...(imp ?? []).filter((y) => y.obj !== o.id), entry(state, p, x)];
  if (x.per.wb) WB.add(o.id);
  FROM = x.per.z === 'hand' ? 'hand' : x.per.z === 'top' ? 'lib' : x.per.z === 'ex' ? 'exile' : 'gy';
  BUSY++;
  let ok = false;
  try { fn(); ok = true; } finally {
    BUSY--; FROM = undefined; WB.delete(o.id);
    o.owner = own;
    if (!ok) { const k = to.indexOf(o); if (k >= 0) to.splice(k, 1); x.from.splice(i, 0, o); state.impulse10 = imp; }
  }
  used32(state, x);
}
/** La zona da cui si gioca una terra con un permesso (e il permesso si usa). */
export function landZone32(state: GameState, p: PlayerId, o: CardObject): CardObject[] | undefined {
  const x = find32(state, p, o);
  if (!x) return undefined;
  used32(state, x);
  return x.from;
}
/** Da dove viene davvero la carta prestata che si sta lanciando. */
export const lentFrom32 = (): typeof FROM => FROM;
/** Il costo che sostituisce quello stampato (Hama: {valore di mana}). */
export const altCost32 = (o: CardObject): string | undefined => (WB.has(o.id) ? `{${cmcOf(o)}}` : undefined);
export const waterbend32 = (o: CardObject): boolean => WB.has(o.id);
/** Le carte altrui che l'interfaccia mostra a `p` insieme alla sua mano: quelle che può guardare e quelle che può giocare. */
export function shown32(state: GameState, p: PlayerId, can: (o: CardObject) => boolean): CardObject[] {
  const me = state.players[p];
  return lent32(state, p).filter((x) => x.from !== me.graveyard && x.from !== me.exile && x.from !== me.library && x.from !== me.hand && (x.per.z === 'top' || x.per.z === 'hand' || can(x.o))).map((x) => x.o);
}
/** "You may cast it from your graveyard as an Adventure". */
export const adv32 = (state: GameState, p: PlayerId, o: CardObject): boolean => !!((st11(state).perm32 ?? []) as Per32[]).some((x) => x.z === 'adv' && x.p === p && live32(state, x) && x.ids!.includes(o.id)) && state.players[p].graveyard.includes(o);

// ————— chi non può lanciare né attivare —————

interface Mute { p: PlayerId; t: number; act?: boolean }
export function mute32(state: GameState, p: PlayerId, act = false): void { ((st11(state).mute32 ??= []) as Mute[]).push({ p, t: state.turn, ...(act && { act: true }) }); }
const muted = (state: GameState, p: PlayerId, act: boolean) => ((st11(state).mute32 ?? []) as Mute[]).some((m) => m.t === state.turn && m.p === p && (!act || m.act));
/** Shaman's Trance: gli altri non giocano dai cimiteri. */
export function gyOnly32(state: GameState, p: PlayerId): void { ((st11(state).gyOnly32 ??= []) as Mute[]).push({ p, t: state.turn }); }
export function noCast32(state: GameState, p: PlayerId, o: CardObject): boolean {
  if (!isLand(o) && muted(state, p, false)) return true;
  if (((st11(state).gyOnly32 ?? []) as Mute[]).some((m) => m.t === state.turn && m.p !== p) && state.players.some((q) => q.graveyard.includes(o))) return true;
  // Spellweaver Volute senza un istantaneo da incantare.
  return !!scriptFor(o.card).x11?.volute32 && !state.players.some((q) => q.graveyard.some((y) => isType(y, 'Instant')));
}
export const noAct32 = (state: GameState, p: PlayerId): boolean => muted(state, p, true);

// ————— Scotty: "each card in your graveyard has beam me up" —————

/** Il costo di Beam me up dato da Scotty a un istantaneo o stregoneria. */
export function beam32(state: GameState, o: CardObject): string | undefined {
  if (state.active !== o.owner || (state.step !== 'main1' && state.step !== 'main2') || !(isType(o, 'Instant') || isType(o, 'Sorcery')) || o.token) return undefined;
  if (scriptFor(o.card).flashback || !x11Perms(state, 'scotty32', o.owner).length || !beamers32(state, o.owner).length) return undefined;
  return o.card.faces?.[0]?.manaCost ?? o.card.manaCost;
}
/** Le creature che si possono teletrasportare: non lo Scotty che dà l'abilità (con due, l'uno può richiamare l'altro). */
export function beamers32(state: GameState, p: PlayerId): Permanent[] { const s = x11Perms(state, 'scotty32', p); return creaturesOf(state, p).filter((x) => s.length !== 1 || x !== s[0]); }

// ————— Opposition Agent —————

/** L'Opposition Agent di un altro giocatore che controlla le ricerche di `p`. */
export const agentOf32 = (state: GameState, p: PlayerId): Permanent | undefined => x11Perms(state, 'agent32').filter((x) => x.controller !== p && !state.players[x.controller].lost).at(-1);
/**
 * `p` cerca nel proprio grimorio: se un altro giocatore controlla Opposition Agent sceglie lui, e le carte trovate vanno in esilio (le potrà giocare).
 * Vero se la ricerca è stata presa in mano da lui: l'effetto non trova niente.
 */
export function agent32(state: GameState, p: PlayerId, src: CardObject, cs: CardObject[], max: number): boolean {
  const w = agentOf32(state, p);
  if (!w) return false;
  const q = state.players[p];
  const l = [...cs].filter((o) => q.library.includes(o)).sort((a, b) => cmcOf(b) - cmcOf(a));
  log(state, `${state.players[w.controller].name} controlla la ricerca di ${q.name} (${w.obj.card.name}).`, w.controller);
  if (!l.length) { shuffle16(state, q.library); return true; }
  const n = Math.min(max, l.length);
  askOpt10(state, w.controller, w.obj, { why: 'agent32', options: l.map((o) => o.card.name), min: 0, max: n, ai: [...Array(n).keys()], ids: l.map((o) => o.id), n: p }, `${q.name} cerca nel grimorio (${src.card.name}): che cosa trova? La carta va in esilio e la potrai giocare.`);
  return true;
}

// ————— Guile —————

/** Una magia sta per essere neutralizzata da chi controlla Guile: va in esilio e la può giocare gratis. */
export function guile32(state: GameState, it: StackItem, by: PlayerId | undefined): boolean {
  if (by === undefined || !(it.kind === 'spell' || it.castFree) || !state.stack.includes(it)) return false;
  const [w] = x11Perms(state, 'guile32', by);
  if (!w) return false;
  state.stack.splice(state.stack.indexOf(it), 1);
  const o = it.source;
  log(state, `${o.card.name} non è neutralizzata: va in esilio (${w.obj.card.name}).`, by);
  const whole = o.x11?.faceOrig15 as unknown as Card | undefined;
  if (whole) { o.card = whole; delete o.x11!.faceOrig15; delete o.x11!.faceKind15; }
  o.bestowed = undefined;
  if (o.faceDown) { o.faceDown = undefined; o.token = undefined; }
  if (it.copy || o.token || o.isToken || o.prepCopyOf !== undefined || state.players[o.owner].lost) return true;
  state.players[o.owner].exile.push(o);
  askOpt10(state, by, w.obj, { why: 'guile32', options: ['Sì', 'No'], min: 1, max: 1, ai: [0], ids: [o.id, -1] }, `giochi ${o.card.name} senza pagarne il costo di mana?`);
  return true;
}

// ————— Marshland Bloodcaster —————

interface Blood { p: PlayerId; t: number; all: boolean }
/** La prossima magia di `p` si paga in punti vita? Sempre, oppure solo se il mana non basta (come ha scelto). */
export function blood32(state: GameState, o: CardObject): boolean {
  const b = st11(state).blood32 as Blood | undefined;
  if (BLOOD || !b || b.t !== state.turn || b.p !== o.owner) return false;
  const q = state.players[b.p];
  if (q.life <= cmcOf(o) + (q.isHuman ? 0 : 5) || x11Perms(state, 'pay30').length) return false;
  if (b.all) return true;
  BLOOD = true;
  try { return !planCast(state, b.p, o); } finally { BLOOD = false; }
}
let BLOOD = false;
/** Al lancio: paga i punti vita (se la magia si è pagata così). */
export function bloodPay32(state: GameState, p: PlayerId, o: CardObject, x: number): void {
  if (!st11(state).blood32 || x || !blood32(state, o)) return;
  const n = cmcOf(o), q = state.players[p];
  q.life -= n;
  log(state, `${q.name} paga ${n} punti vita per ${o.card.name}.`, p);
}

// ————— Illusionary Mask —————

/** Una creatura coperta dalla Maschera si scopre prima di infliggere danno, subirlo o essere TAPpata. */
export function unmask32(state: GameState, x: Permanent | undefined): void {
  if (!x?.obj.faceDown || !x.obj.x11?.mask32) return;
  x.obj.faceDown = undefined;
  x.obj.token = undefined;
  delete x.obj.x11.mask32;
  log(state, `${x.obj.card.name} si scopre (Illusionary Mask).`, x.controller);
  refreshAttachments(state);
}
/** Prima dei danni da combattimento: chi li infligge o li subisce. */
export function maskCombat32(state: GameState): void {
  if (!state.battlefield.some((x) => x.obj.faceDown && x.obj.x11?.mask32)) return;
  for (const a of state.attacks) {
    const bs = state.blocks.filter((b) => b.attacker === a.attacker);
    unmask32(state, findPerm(state, a.attacker));
    for (const b of bs) unmask32(state, findPerm(state, b.blocker));
  }
}
export function maskDamage32(state: GameState, src: CardObject, id: number | undefined): void {
  if (src.faceDown && src.x11?.mask32) unmask32(state, findPerm(state, src.id));
  if (id !== undefined) unmask32(state, findPerm(state, id));
}

// ————— carte coperte (cloak) —————

/** Una carta coperta ha egida {2} finché resta a faccia in giù. */
export const cloaked32 = (x: Permanent): boolean => !!x.obj.faceDown && !!(x.permKw as string[] | undefined)?.includes('g19:Ward {2}');
/** Scoperta, l'egida se ne va. */
export function uncloak32(state: GameState): void {
  for (const x of state.battlefield) if (!x.obj.faceDown && x.obj.x11?.manifest18 && (x.permKw as string[] | undefined)?.includes('g19:Ward {2}')) { x.permKw = x.permKw!.filter((k) => (k as string) !== 'g19:Ward {2}'); refreshAttachments(state); }
}

// ————— Karn Liberated: la partita ricomincia —————

/** Ricomincia la partita: ognuno riprende le sue carte, tranne `keep` (che restano in esilio ed entreranno dopo i mulligan sotto `p`). */
export function restart32(state: GameState, p: PlayerId, keep: CardObject[]): void {
  const ctl = st11(state).ctlNow31 as { who: PlayerId; human: boolean } | undefined;
  if (ctl?.human) state.players[ctl.who].isHuman = true;
  const all = [...new Set([...state.players.flatMap((q) => [...q.library, ...q.hand, ...q.graveyard, ...q.exile, ...q.commandZone]), ...state.battlefield.map((x) => x.obj), ...(state.phased ?? []).map((x) => x.obj), ...state.stack.filter((i) => i.kind === 'spell' || i.castFree).map((i) => i.source)])].filter((o) => !o.isToken && o.prepCopyOf === undefined && !(o.token && !o.faceDown));
  // Le creature unite da Mutare tornano carte separate.
  for (const x of state.battlefield) for (const o of ((x.x11?.mut15 as { others?: CardObject[] } | undefined)?.others ?? [])) if (!all.includes(o) && !o.isToken) all.push(o);
  const orig = (o: CardObject): Card => (o.x11?.faceOrig15 as unknown as Card | undefined) ?? o.front ?? o.orig10 ?? ownCard(o);
  const out = new Set(keep);
  const mine = (q: PlayerId, cmd: boolean) => all.filter((o) => o.owner === q && !out.has(o) && !!o.isCommander === cmd);
  const lost = state.players.map((q) => ({ lost: q.lost, why: q.lostReason }));
  const img = new Map<Card, string>();
  for (const o of all) if (o.image) img.set(orig(o), o.image);
  const seed = Math.abs(Number(state.rngState)) || 1;
  const fresh = createGame(state.players.map((q) => ({ name: q.name, isHuman: q.isHuman, commanders: lost[q.id].lost ? [] : mine(q.id, true).map(orig), cards: lost[q.id].lost ? [] : mine(q.id, false).map(orig) })), seed);
  for (const q of fresh.players) {
    const was = state.players[q.id];
    q.colorIdentity = was.colorIdentity;
    // Chi gioca resta lo stesso: difficoltà dell'IA, avversario fermo della prova, mazzo per le statistiche.
    if (was.level) q.level = was.level;
    if (was.passive) q.passive = true;
    if (was.deck) q.deck = was.deck;
    if (lost[q.id].lost) { q.lost = true; q.lostReason = lost[q.id].why; q.kept = true; q.life = was.life; }
    for (const o of [...q.library, ...q.hand, ...q.commandZone]) { const i = img.get(o.card); if (i) o.image = i; }
  }
  const back: number[] = [];
  for (const o of keep) {
    if (fresh.players[o.owner].lost) continue;
    const n: CardObject = { id: fresh.nextId++, card: orig(o), owner: o.owner, isCommander: o.isCommander, ...(o.image && { image: o.image }) };
    fresh.players[o.owner].exile.push(n);
    back.push(n.id);
  }
  fresh.active = p;
  fresh.waitingFor = p;
  fresh.log = state.log;
  if (state.practice) fresh.practice = true;
  if (state.aiMs) fresh.aiMs = state.aiMs;
  // Nelle prove dell'IA il riepilogo non c'è; altrimenti ricorda chi era già fuori.
  if (state.recap && fresh.recap) fresh.recap.out = state.recap.out;
  else delete fresh.recap;
  // Gli id restano crescenti: niente di vecchio può essere scambiato per una carta nuova.
  const s = state as unknown as Record<string, unknown>;
  for (const k of Object.keys(s)) delete s[k];
  Object.assign(state, fresh);
  // L'abilità che si sta risolvendo finisce sul registro nuovo.
  st11(state).k30 = {};
  st11(state).karn32 = { p, ids: back } as never;
  log(state, `La partita ricomincia: inizia ${state.players[p].name}.`, p);
}
/** Dopo i mulligan: le carte lasciate in esilio da Karn entrano sotto il controllo di chi l'ha usato. */
export function start32(state: GameState): void {
  const k = st11(state).karn32 as { p: PlayerId; ids: number[] } | undefined;
  if (!k) return;
  delete st11(state).karn32;
  for (const q of state.players) for (const o of [...q.exile]) if (k.ids.includes(o.id)) { q.exile.splice(q.exile.indexOf(o), 1); const x = enterBattlefield(state, o, k.p); log(state, `${o.card.name} entra nel campo di battaglia (${state.players[k.p].name}).`, k.p); void x; }
}
