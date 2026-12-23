/**
 * Ondata 31, inneschi su altri eventi: la libreria a passi dell'ondata 30 (`K`, `R`, `S`, `T`) con in più
 * gli effetti che aspettano un evento (`W31`/`wait`), gli emblemi a tempo, il controllo a tempo e i giocatori a caso.
 */
import { bag, isLand, castFreeAsAbility, castSpec16, colorsOf, enterBattlefield, findPerm, manaChoices, matchesFilter, newTargets13, log, nm, permSpec18, pushStack, refreshAttachments, removePermanent, resolveEffects, st11 } from '../game.ts';
import { type Effect, scriptFor } from '../abilities.ts';
import { become29 } from './w29-activated-become.ts';
import { ownCard } from './become-copy.ts';
import { putCtr29 } from './w29-triggers-text.ts';
import { timeOff30 } from './w30-statics-heads.ts';
import { soloIn } from './w31-trigother-phase.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem } from '../types.ts';
import { ACT30, VOTI31 } from './registry.ts';
import { votaPer31, votiDi31 } from './w31-trigother-voti.ts';
import './w30-activated-lib.ts';
import { Ctx, IS, L30, type Part, compile } from './w30-trigother-lib.ts';
import { type Ev, note } from './turn-log.ts';

export * from './w30-trigother-lib.ts';

export interface On { s: GameState; ev: Ev; me: PlayerId; src: CardObject; d: Record<string, any>; x: Permanent | undefined; is(sp: string): boolean }
interface WDef { on: (h: On) => boolean; fx: Effect[]; once: boolean; now?: (s: GameState, d: Record<string, any>, me: PlayerId, src: CardObject) => void }
const DEFS = new Map<string, WDef>();
interface Wait { id: string; d: Record<string, any>; until: 'turn' | 'combat' | 'next' | 'ever'; src: CardObject; me: PlayerId; t: number }
const waits = (s: GameState): Wait[] => ((st11(s).wait31 ??= []) as Wait[]);

/** Un'abilità innescata rimandata: aspetta l'evento `on` e poi va in pila con questi passi. I dati si leggono con `dat(c)`. */
export function W31(id: string, on: (h: On) => boolean, once: boolean, ...parts: Part[]) {
  const fx = compile(`W31 ${id}`, parts);
  if (!fx) throw new Error(`W31 ${id}: testo non capito`);
  DEFS.set(id, { on, fx, once });
}
/** Come W31, ma senza passare dalla pila (la fine di una durata). */
export function N31(id: string, on: (h: On) => boolean, now: WDef['now']) { DEFS.set(id, { on, fx: [], once: true, now }); }
export function wait(c: Ctx, id: string, d: Record<string, any> = {}, until: Wait['until'] = 'turn') { if (!DEFS.has(id)) throw new Error(`W31 ignoto: ${id}`); waits(c.s).push({ id, d, until, src: c.src, me: c.me, t: c.s.turn }); }
export const dat = (c: Ctx): Record<string, any> => c.item.d31 ?? {};

const before = ACT30.event;
let BUSY = false;
ACT30.event = (state, ev) => {
  before?.(state, ev);
  const all = st11(state).wait31 as Wait[] | undefined;
  if (!all?.length || BUSY) return;
  BUSY = true;
  try {
    for (const w of [...all]) {
      const def = DEFS.get(w.id);
      if (!def || !all.includes(w)) continue;
      const x = ev.o === undefined ? undefined : findPerm(state, ev.o);
      const h: On = { s: state, ev: ev as Ev, me: w.me, src: w.src, d: w.d, x, is: (sp) => (x ? permSpec18(x, sp, w.src.id) : !!(ev as Ev).c && castSpec16({ id: ev.o ?? -1, card: (ev as Ev).c!, owner: ev.p ?? 0, isCommander: false } as CardObject, sp)) };
      if (!def.on(h)) continue;
      if (def.once) all.splice(all.indexOf(w), 1);
      if (def.now) { def.now(state, w.d, w.me, w.src); continue; }
      pushStack(state, {
        id: state.nextId++, kind: 'trigger', source: w.src, controller: w.me, effects: def.fx, text: `${w.src.card.name}: effetto rimandato.`,
        ...(ev.o !== undefined && { subject: ev.o }), subjectPlayer: ev.q ?? ev.p, ...(ev.n !== undefined && { amount: ev.n }), d31: structuredClone(w.d),
      } as StackItem);
    }
  } finally { BUSY = false; }
  // Le durate che finiscono.
  if (ev.e === 't:cleanup') st11(state).wait31 = waits(state).filter((w) => w.until !== 'turn' && w.until !== 'combat');
  // Il danno da combattimento arriva dopo 't:eoc': le durate "this combat" finiscono col combattimento dopo.
  else if (ev.e === 't:combat') st11(state).wait31 = waits(state).filter((w) => w.until !== 'combat');
  else if (ev.e === 't:upkeep') st11(state).wait31 = waits(state).filter((w) => !(w.until === 'next' && w.me === state.active && w.t !== state.turn));
};

/** Un'abilità "di gioco" a tempo per un giocatore (un emblema che sparisce): 'eot', 'next' = fino al tuo prossimo turno. */
export function emblem(c: Ctx, text: string, dur: 'eot' | 'next' | 'ever' = 'eot', p: PlayerId = c.me) {
  resolveEffects(c.s, p, c.src, [{ kind: 'emblem', text, who: 'you', ...(dur === 'eot' ? { eot23: true } : dur === 'next' ? { nt24: true } : {}) } as unknown as Effect], [], c.item);
}
/** Un'abilità scritta data a un permanente. */
export const grant = (c: Ctx, x: Permanent | undefined, text: string | string[], until: 'eot' | 'next' | 'perm' = 'eot') => c.mod(x, { txt: Array.isArray(text) ? text : [text] }, until);

N31('ridai', (h) => h.ev.e === 't:cleanup' && h.s.active === h.d.of && h.s.turn > h.d.t, (s, d) => { const x = findPerm(s, d.x); if (x && x.controller === d.to && !s.players[d.back].lost) { x.controller = d.back; x.enteredTurn = s.turn; log(s, `${nm(s, x.obj)} torna sotto il controllo di ${s.players[d.back].name}.`, d.back); refreshAttachments(s); } });
/** Prende il controllo fino alla fine del prossimo turno di `c.me`. */
export function stealNext(c: Ctx, x: Permanent | undefined) { if (!x || x.controller === c.me) return; const back = x.controller; c.steal(x); wait(c, 'ridai', { x: x.obj.id, back, to: c.me, of: c.me, t: c.s.turn }, 'ever'); }
/** Prende il controllo fino a fine turno. */
export const stealEot = (c: Ctx, x: Permanent | undefined, p: PlayerId = c.me) => { if (x && x.controller !== p) c.do('Gain control of target permanent until end of turn.', { on: [x], p }); };

N31('fineAttacco', (h) => h.ev.e === 't:eoc' || h.ev.e === 't:cleanup', (s, d) => { const x = findPerm(s, d.x); if (x?.x11) delete x.x11.encoreTo; });
/** "~ attacks that player this combat if able". */
export function mustAttack(c: Ctx, x: Permanent | undefined, p: PlayerId | undefined) {
  if (!x || p === undefined) return;
  bag(x).encoreTo = p;
  c.do('Target creature attacks this turn if able.', { on: [x] });
  wait(c, 'fineAttacco', { x: x.obj.id }, 'ever');
}
/** Le carte dalla cima fino alla prima che va bene, esiliate; ritorna quella giusta. */
export function digExile(c: Ctx, ok: (o: CardObject) => boolean, p: PlayerId = c.me): CardObject | undefined { const u = c.until(ok, p); c.reveal(u.all, p); for (const o of u.all) c.put(o, 'exile'); return u.hit; }
/** "Reveal cards until … . Put the rest on the bottom": rivela, e dopo `f` (che prende la carta) il resto va in fondo. */
export function digBottom(c: Ctx, ok: (o: CardObject) => boolean, f: (o: CardObject) => void, p: PlayerId = c.me) { const u = c.until(ok, p); c.reveal(u.all, p); if (u.hit) f(u.hit); c.bottom(u.rest.filter((o) => c.pl(p).library.includes(o))); }
/** Il testo di una carta (faccia davanti). */
export const txt = (o: CardObject | undefined): string => o?.card.faces?.[0]?.oracleText ?? o?.card.oracleText ?? '';
/** Quante volte si è già risolta in questo turno, compresa questa. */
export const cost = (o: CardObject | undefined): string => o?.card.faces?.[0]?.manaCost ?? o?.card.manaCost ?? '';
/** Per ogni giocatore, una domanda con la sua sigla. */
export const each = (ps: PlayerId[], f: (p: PlayerId) => void) => { for (const p of ps) f(p); };

/** Gli eventi dello stesso gruppo ("one or more …") dell'innesco. */
export const batch = (c: Ctx): Ev[] => (c.item).l31 ?? [];
/** Chi controlla (o controllava) l'oggetto dell'evento. */
export const ctlOf = (c: Ctx, id: number | undefined = c.item.subject): PlayerId | undefined => c.perm(id)?.controller ?? [...c.evs('leave'), ...c.evs('dmg')].reverse().find((e) => e.o === id)?.p;
/** Un'Aura che può stare su quel permanente. */
export const canEnchant = (c: Ctx, a: Permanent, x: Permanent): boolean => { const e = scriptFor(a.obj.card).enchant; return !!e && matchesFilter(x, e, a.controller); };
/** La riga della carta che comincia così, con ~ al posto del nome: "except it has this ability". */
export function rigaDi(c: Ctx, start: string): string {
  const k = c.src.card, l = (k.faces?.[0]?.oracleText ?? k.oracleText).split('\n').find((x) => x.replace(/^[A-Z][^—\n".]{1,40} — /, '').startsWith(start) || x.startsWith(start)) ?? '';
  const names = [k.name, k.name.split(' // ')[0], k.name.split(',')[0]].sort((a, b) => b.length - a.length);
  return names.reduce((t, n) => t.replaceAll(n, '~'), l).replace(/\bthis (?:creature|enchantment|artifact|permanent)\b/gi, '~').replace(/ \([^)]*\)/g, '');
}
/** La carta nascosta (Hideaway) sotto questo permanente, e come giocarla gratis. */
export const nascosta = (c: Ctx): CardObject | undefined => { const id = c.self?.x11?.hidden; return id === undefined ? undefined : c.s.players.flatMap((q) => q.exile).find((o) => o.id === id); };
export function giocaNascosta(c: Ctx) { resolveEffects(c.s, c.me, c.src, [{ kind: 'c9', id: 'hideawayPlay11', s: 'ok29' } as Effect], [], c.item); }
/** Una magia permanente copiata: la pedina avrà rapidità (e poi si sacrificherà). */
export function copiaPerm(it: StackItem, end?: 'end' | 'myEnd') { bag(it.source).cp31 = end ?? 'haste'; }
/** Copia la magia dell'evento; se è un permanente, la copia ha rapidità e magari si sacrifica. */
export function copiaMagia(c: Ctx, end?: 'end' | 'myEnd') { const it = c.spell; if (!it) return; const n = c.s.nextId; c.copy(it); if (!IS(it.source)) for (const y of c.s.stack) if (y.kind === 'spell' && y.source.id >= n) copiaPerm(y, end); }
/** Torna sul campo a faccia in giù: è una terra Foresta. */
export function foresta(c: Ctx, o: CardObject | undefined) {
  if (!o || o.token || o.isToken || !c.s.players.some((q) => q.graveyard.includes(o))) return;
  o.front = undefined;
  const base = o.card;
  o.card = { ...base, id: 'foresta31', name: 'Forest', typeLine: 'Land — Forest', oracleText: '({T}: Add {G}.)', manaCost: '', cmc: 0, colors: [], keywords: [], faces: undefined, power: undefined, toughness: undefined };
  const x = c.bf(o);
  o.front = base;
  if (!x) o.card = base;
}
/** Non può essere bloccata dalle creature degli avversari, in questo turno. */
export function sfuggente(c: Ctx, x: Permanent | undefined) { if (x) for (const p of c.opps) ((st11(c.s).nb30 ??= []) as object[]).push({ id: x.obj.id, until: 'turn', own: c.me, t: c.s.turn, ctl: p }); }
const chain = ACT30.event;
ACT30.event = (state, ev) => {
  chain?.(state, ev);
  if (ev.e === 'enter' && ev.o !== undefined) {
    const x = findPerm(state, ev.o), w = x?.obj.x11?.cp31;
    if (x && w) { delete x.obj.x11!.cp31; become29(state, x, { kws: ['haste'], ...(w !== 'haste' && { txt: [w === 'end' ? 'At the beginning of the end step, sacrifice ~.' : 'At the beginning of your end step, sacrifice ~.'] }) }, 'perm', x.controller, x.obj.id); refreshAttachments(state); }
  }
  // Neyali: in ogni turno in cui hai attaccato con una pedina.
  const ney = st11(state).neyali31 as { o: number; p: PlayerId }[] | undefined;
  if (ney && ev.e === 'attack' && (ev as Ev).token) for (const n of ney) if (n.p === ev.p && state.players.some((q) => q.exile.some((o) => o.id === n.o)) && !(state.impulse10 ?? []).some((i) => i.obj === n.o && i.turn === state.turn)) (state.impulse10 ??= []).push({ player: n.p, obj: n.o, turn: state.turn });
};
/** La magia dell'evento entrerà con questi segnalini in più. */
export function ctrIn(c: Ctx, k: string, n: number) { const o = c.sub; if (o && n > 0 && !IS(o)) { const l = (bag(o).ec31 ??= []) as [string, number, PlayerId][]; l.push([k, n, c.me]); log(c.s, `${o.card.name} entrerà con ${n} ${n === 1 ? 'segnalino' : 'segnalini'} ${k} in più.`, c.me); } }
/** Cambia bersagli alla copia o alla magia in pila (li sceglie `c.me`). */
export function retarget(c: Ctx, it: StackItem | undefined = c.spell, p: PlayerId = c.me) { if (it?.targets?.length) newTargets13(c.s, p, c.src, it); }
/** Lancia gratis, una dopo l'altra, le carte scelte. */
export const lanciaTutte = (c: Ctx, cs: CardObject[], x: { ex?: boolean } = {}) => { for (const o of cs) c.free(o, x); };
const enterChain = ACT30.event;
ACT30.event = (state, ev) => {
  enterChain?.(state, ev);
  if (ev.e !== 'enter' || ev.o === undefined) return;
  const x = findPerm(state, ev.o), l = x?.obj.x11?.ec31 as [string, number, PlayerId][] | undefined;
  if (!x || !l) return;
  delete x.obj.x11!.ec31;
  for (const [k, n, p] of l) putCtr29(state, p, x, k, n);
  refreshAttachments(state);
};
/** Una carta in un cimitero qualunque. */
export const inGy = (c: Ctx, id: number = c.src.id): CardObject | undefined => c.s.players.flatMap((q) => q.graveyard).find((o) => o.id === id);
/** Torna dal cimitero al campo già trasformata. */
export function tornaTrasformata(c: Ctx, p?: PlayerId): Permanent | undefined { const o = inGy(c); const x = o && c.bf(o, p); if (x) c.do('Transform ~.'); return x; }
interface Con { name?: string; kws?: string[]; types?: string; pt?: [number, number]; nome?: string }
/** Diventa una copia di `o`, ma con questo nome, queste parole chiave, questi tipi, e conserva la riga che comincia così. */
export function copiaCon(c: Ctx, o: Permanent | CardObject | undefined, until: 'eot' | 'next' | 'perm', m: Con, start?: string, x: Permanent | undefined = c.self) {
  if (!o || !x) return;
  const b = ownCard('obj' in o ? o.obj : o), f = b.faces?.[0];
  let text = f?.oracleText ?? b.oracleText;
  if (m.name) for (const n of [f?.name ?? b.name, (f?.name ?? b.name).split(',')[0]]) text = text.replaceAll(n, m.name);
  const card = { ...b, ...(f && { typeLine: f.typeLine, manaCost: f.manaCost ?? b.manaCost, power: f.power ?? b.power, toughness: f.toughness ?? b.toughness }), id: `${b.id}:con31:${c.src.card.name}:${m.name ?? ''}:${start ?? ''}${start ? `:k30:${c.src.card.name}` : ''}`, name: m.name ?? f?.name ?? b.name, oracleText: [...(m.kws ?? []).map((k) => k[0].toUpperCase() + k.slice(1)), text, ...(start ? [rigaDi(c, start)] : [])].join('\n'), keywords: [...(b.keywords ?? []), ...(m.kws ?? [])], faces: undefined, ...(m.types && { typeLine: m.types.replace('$', (f?.typeLine ?? b.typeLine).split(' — ')[1] ?? '').trim() }), ...(m.pt && { power: String(m.pt[0]), toughness: String(m.pt[1]) }) };
  become29(c.s, x, { cp: card as never }, until, c.me, c.src.id);
  log(c.s, `${nm(c.s, x.obj)} diventa una copia di ${b.name}.`, c.me);
  refreshAttachments(c.s);
}
/** Le sue abilità attivate non si possono attivare (fino a fine turno o al tuo prossimo turno). */
export const noAct = (c: Ctx, x: Permanent | undefined, until: 'turn' | 'next' = 'next') => { if (x) ((st11(c.s).na30 ??= []) as object[]).push({ id: x.obj.id, until, own: c.me, t: c.s.turn, src: c.src.id }); };
/** Mana con una restrizione: `rule` come in w29-activated-mana (a = solo per…, not = mai per…). */
export function manaPer(c: Ctx, cols: string, rule: object, p: PlayerId = c.me) {
  const q = c.s.players[p];
  c.mana(cols, p);
  ((bag(q).tags29 ??= []) as object[]).push(...[...cols].map((k, i) => ({ c: k, src: c.src.id, uid: -(c.s.nextId * 100 + i), subs: [], rule: JSON.stringify(rule), at: `${c.s.turn}:${c.s.step}:${c.s.active}` })));
}
/** Una costola di creatura che protegge dai colori della magia. */
export const NOMI: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
N31('finche', (h) => (h.d.w === 'monarca' ? h.s.monarch !== h.d.p : h.d.w === 'src' ? !findPerm(h.s, h.d.src) : h.d.w === 'att' ? findPerm(h.s, h.d.src)?.attachedTo !== h.d.x : findPerm(h.s, h.d.src)?.controller !== h.d.to), (s, d) => { const x = findPerm(s, d.x); if (x && x.controller === d.to && !s.players[d.back].lost) { x.controller = d.back; x.enteredTurn = s.turn; log(s, `${nm(s, x.obj)} torna sotto il controllo di ${s.players[d.back].name}.`, d.back); refreshAttachments(s); } });
/** Prende il controllo finché `w`: 'monarca' (quel giocatore lo è), 'src' (~ resta sul campo), 'ctl' (controlli ~). */
export function stealWhile(c: Ctx, x: Permanent | undefined, w: 'monarca' | 'src' | 'ctl' | 'att', p?: PlayerId, to: PlayerId = c.me, src: number = c.src.id) { if (!x || x.controller === to) return; const back = x.controller; c.steal(x, to); wait(c, 'finche', { x: x.obj.id, back, to, w, p, src }, 'ever'); }
export const permCol = (x: { obj: CardObject }, k: string): boolean => colorsOf(x.obj).includes(k as never);
export const colsOf = (o: CardObject | undefined): string[] => (o ? [...colorsOf(o)] : []);
/** Un permanente in fondo al grimorio di chi lo possiede. */
export function inFondo(c: Ctx, x: Permanent) { const o = x.obj; if (c.s.battlefield.includes(x)) { removePermanent(c.s, x, 'hand'); if (!o.isToken && !o.token) c.put(o, 'bottom'); } }
/** Una carta (già tolta dalla sua zona) entra a faccia in giù (2/2). */
export function mettiGiu(c: Ctx, o: CardObject, p: PlayerId = c.me): Permanent { o.faceDown = true; o.token = { power: 2, toughness: 2, colors: [], keywords: [] }; const x = enterBattlefield(c.s, o, p); log(c.s, `${c.name(p)} mette sul campo una carta a faccia in giù.`, p); refreshAttachments(c.s); return x; }
const mon = ACT30.event;
ACT30.event = (state, ev) => { mon?.(state, ev); if (ev.e === 't:upkeep') st11(state).monT31 = { t: state.turn, m: state.monarch }; };
/** Le sue abilità di lealtà si attivano una volta in più in questo turno. */
export function dueVolte(c: Ctx, x: Permanent | undefined) { if (!x) return; const b = bag(x), d = b.due31 as { t: number; n: number } | undefined; b.due31 = { t: c.s.turn, n: (d?.t === c.s.turn ? d.n : 0) + 1 }; }
/** Che mana può fare una terra o un artefatto (anche se è già TAPpato). */
export function tipi(c: Ctx, x: Permanent | undefined): string[] { if (!x) return []; const was = x.tapped, ent = x.enteredTurn; x.tapped = false; x.enteredTurn = 0; const l = [...new Set(manaChoices(c.s, x.controller, x) as string[])]; x.tapped = was; x.enteredTurn = ent; return l; }
/** Un combattimento aggiuntivo dopo questa fase (`r`: chi può attaccare). */
export function altroCombattimento(c: Ctx, r?: { sp?: string; ids?: number[] }) { resolveEffects(c.s, c.me, c.src, [{ kind: 'c9', id: 'extraCombat11' } as Effect], [], c.item); if (r) soloIn(c.s, r); }
/** Il combattimento in corso è il primo del turno? */
export const primoCombattimento = (c: Ctx): boolean => { const n = st11(c.s).combatN as { turn: number; n: number } | undefined; return n?.turn === c.s.turn && n.n === 1; };
/** Segnalini tempo di una carta sospesa: aggiunge o toglie (all'ultimo si lancia, come al mantenimento). */
export function tempoSospesa(c: Ctx, id: number, d: number) {
  const l = c.s.suspended ?? [], x = l.find((y) => y.obj === id);
  if (!x) return;
  x.time += d;
  const ex = c.s.players[x.player].exile, o = ex.find((y) => y.id === id);
  if (!o) return;
  log(c.s, `${o.card.name}: ${x.time} segnalini tempo.`, x.player);
  if (d < 0) timeOff30(c.s, x.player, o, x.time);
  if (x.time > 0) return;
  c.s.suspended = l.filter((y) => y !== x);
  ex.splice(ex.indexOf(o), 1);
  o.suspendHaste = true;
  castFreeAsAbility(c.s, x.player, o, 'Sospendere');
}
export const sospesa = (s: GameState, id: number): boolean => (s.suspended ?? []).some((x) => x.obj === id);
/** Segnalini su una carta in esilio (croak, stash, hit…). */
export const segna = (o: CardObject, k: string, n = 1): void => { const m = (bag(o).xc30 ??= {}) as Record<string, number>; m[k] = Math.max(0, (m[k] ?? 0) + n); };
export const segni = (o: CardObject, k: string): number => Number((o.x11?.xc30 as Record<string, number> | undefined)?.[k] ?? 0);
/** Permanenti che, entrando, danno di nuovo il permesso di giocare le carte in esilio con un certo segnalino. */
const RIPRESA = new Map<string, { k: string; ok: (o: CardObject, p: PlayerId) => boolean; any?: boolean; mio?: boolean }>();
export const ripresa = (name: string, r: { k: string; ok: (o: CardObject, p: PlayerId) => boolean; any?: boolean; mio?: boolean }): void => { RIPRESA.set(name, r); };
export function permetti(s: GameState, p: PlayerId, src: number, o: CardObject, r: { any?: boolean; mio?: boolean; livello?: number }) { (s.impulse10 ??= []).push({ player: p, obj: o.id, turn: s.turn, src23: src, ctl30: [src, p], ...(r.any && { any26: true }), ...(r.mio && { mio31: true }), ...(r.livello && { liv31: r.livello }) } as never); }
const rip = ACT30.event;
ACT30.event = (state, ev) => { rip?.(state, ev); if (ev.e !== 'enter' || ev.o === undefined) return; const x = findPerm(state, ev.o), r = x && RIPRESA.get(x.obj.card.name); if (x && r) for (const q of state.players) for (const o of q.exile) if (segni(o, r.k) && r.ok(o, x.controller)) permetti(state, x.controller, x.obj.id, o, r); };
/** Danno da combattimento a un giocatore in tutta la partita, per nome della fonte (o per oggetto). */
const RIC = new Set<string>();
export const ricorda = (...n: string[]): void => { for (const x of n) RIC.add(x); };
export const colpiti = (s: GameState, name: string, k: 'nome' | 'ogg', id?: number): number[] => ((st11(s).colpi31 as Record<string, number[]> | undefined)?.[k === 'nome' ? name : `#${id}`] ?? []);
const ric = ACT30.event;
ACT30.event = (state, ev) => {
  ric?.(state, ev);
  const e = ev as Ev;
  if (e.e !== 'dmg' || !e.c || e.q === undefined || !RIC.has(e.c.name)) return;
  const m = (st11(state).colpi31 ??= {}) as Record<string, number[]>;
  const put = (k: string, v: number) => { if (!(m[k] ??= []).includes(v)) m[k].push(v); };
  if (e.to === undefined) { if (e.f === 'combat') put(e.c.name, e.q); put(`#${e.o}`, e.q); } else put(`#${e.o}`, -e.to);
};
/** Il difensore dell'innesco d'attacco sacrifica N permanenti. */
export const annienta = (c: Ctx, tag: string, n: number, p: PlayerId | undefined = c.def(c.src.id) ?? c.p) => { if (p !== undefined && p !== c.me && n > 0) c.pick(tag, c.perms('', p), { p, bad: true, min: n, max: n, txt: `quali ${n} permanenti sacrifichi?` }); };
/** Entra con segnalini calcolati in quel momento: la riga statica la riconosce w31-trigother-st.ts. */
export const ENTRA31 = new Map<string, (s: GameState, x: Permanent) => [string, number]>();
const ent = ACT30.event;
ACT30.event = (state, ev) => { ent?.(state, ev); if (ev.e !== 'enter' || ev.o === undefined || !ENTRA31.size) return; const x = findPerm(state, ev.o); if (!x || x.obj.token || x.obj.faceDown) return; const j = scriptFor(x.obj.card).x11?.entra31 as string | undefined; for (const { k } of j ? (JSON.parse(j) as { k: string }[]) : []) { const f = ENTRA31.get(k); if (f) { const [c, n] = f(state, x); if (n > 0) { putCtr29(state, x.controller, x, c, n); refreshAttachments(state); } } } };

// ————— Voti —————
/** Ogni giocatore vota (chi ha voti in più vota ancora); nel passo dopo `voti` li conta. `ai`: l'indice preferito da ognuno. */
export function vota(c: Ctx, tag: string, opts: string[], ai: (p: PlayerId) => number, txt = 'per cosa voti?') {
  const l: [PlayerId, string][] = [];
  if (opts.length) for (const p of c.all) for (let i = 0; i < votiDi31(c.s, p); i++) { const by = votaPer31(c.s, p); l.push([p, `${tag}v${p}n${i}`]); c.opt(`${tag}v${p}n${i}`, opts, { p: by, ai: ai(by), txt: by === p ? txt : `${txt} (al posto di ${c.name(p)})` }); }
  c.v[`voti${tag}`] = l;
}
/** I voti: per ogni voto, chi e quale scelta (indice). Annuncia la fine della votazione. */
export function voti(c: Ctx, tag: string): [PlayerId, number][] { const out = (c.v[`voti${tag}`] as [PlayerId, string][]).map(([p, t]) => [p, c.i(t)] as [PlayerId, number]).filter(([, i]) => i >= 0); VOTI31.fine?.(c.s, out.map(([p, i]) => [p, String(i)]), c.me); return out; }
/** Gli indici più votati (anche a pari merito). */
export function piuVotati(v: [PlayerId, number][]): number[] { const n = new Map<number, number>(); for (const [, i] of v) n.set(i, (n.get(i) ?? 0) + 1); const m = Math.max(0, ...n.values()); return [...n].filter(([, k]) => k === m).map(([i]) => i); }
/** Chi ha votato una tua stessa scelta (`stessa`) o una che tu non hai votato, fra gli avversari. */
export function votanti(c: Ctx, stessa: boolean): PlayerId[] { const e = (st11(c.s).esito31 ?? []) as [PlayerId, string][]; const mie = new Set(e.filter(([p]) => p === c.me).map(([, o]) => o)); return c.opps.filter((p) => e.some(([q, o]) => q === p && mie.has(o) === stessa)); }

// ————— Altro —————
/** Toglie la magia dell'evento dalla pila e la esilia; con `n`, sospesa con n segnalini tempo. */
export function esiliaMagia(c: Ctx, n = 0): CardObject | undefined {
  const it = c.spell;
  if (!it) return undefined;
  c.s.stack.splice(c.s.stack.indexOf(it), 1);
  const o = it.source;
  if (o.isToken || o.token || it.copy) return undefined;
  c.pl(o.owner).exile.push(o);
  if (n) (c.s.suspended ??= []).push({ player: o.owner, obj: o.id, time: n });
  log(c.s, `${o.card.name} va in esilio${n ? ` con ${n} segnalini tempo (sospesa)` : ''}.`, c.me);
  return o;
}
/** "You may cast ~ from your graveyard (this turn)". */
export const daCimitero = (c: Ctx, o: CardObject | undefined) => { if (o && c.s.players[o.owner].graveyard.includes(o)) { ((st11(c.s).gy30 ??= []) as object[]).push({ p: o.owner, id: o.id, t: c.s.turn }); log(c.s, `${c.name(o.owner)} può lanciare ${o.card.name} dal cimitero in questo turno.`, o.owner); } };
/** Distrugge senza che si possa rigenerare. */
export const distruggiNR = (c: Ctx, x: Permanent | undefined) => { if (x) { bag(x).noRegen19 = c.s.turn; c.destroy(x); } };
/** "If it would leave the battlefield, exile it instead of putting it anywhere else". */
export const esceInEsilio = (x: Permanent | undefined) => { if (x) bag(x).exLv30 = true; };
/** Chi ha TAPpato terre per mana in questo turno, colori in comune… */
export const coloriComuni = (a: CardObject, b: CardObject): boolean => colorsOf(a).some((k) => colorsOf(b).includes(k));
L30('esilia31', (c) => { c.exile(c.subP); });
L30('fondo31', (c) => { if (c.subP) inFondo(c, c.subP); });
/** "That creature attacks during its controller's next combat phase if able". */
N31('attaccaPoi', (h) => h.ev.e === 't:combat' && h.s.active === (findPerm(h.s, h.d.o)?.controller ?? h.d.p), (s, d) => { const x = findPerm(s, d.o); if (x) { bag(x).atkNow29 = s.turn; log(s, `${nm(s, x.obj)} deve attaccare in questo combattimento, se può.`, x.controller); } });
const usc = ACT30.event;
ACT30.event = (state, ev) => {
  usc?.(state, ev);
  const e = ev as Ev, g = st11(state);
  if (e.e === 'cycle31' && e.c?.name === 'Yidaro, Wandering Monster') { const m = (g.yid31 ??= {}) as Record<number, number>; m[e.p] = (m[e.p] ?? 0) + 1; }
};
/** Annuncia che si è foraggiato o raccolto indizi. */
export const foraggia = (c: Ctx) => note(c.s, { e: 'forage31', p: c.me });
export const indizi = (c: Ctx, n: number) => note(c.s, { e: 'evid31', p: c.me, n });
/** Com'era il tavolo all'inizio del turno (prima di STAPpare): terre STAPpate, permanenti STAPpati, carte in mano. */
const ini = ACT30.event;
ACT30.event = (state, ev) => {
  ini?.(state, ev);
  if (ev.e !== 't:cleanup') return;
  const g = st11(state);
  g.surge31 = Object.fromEntries(state.players.map((q) => [q.id, state.battlefield.filter((x) => x.controller === q.id && !x.tapped && isLand(x.obj)).length]));
  g.ritte31 = state.battlefield.filter((x) => !x.tapped).map((x) => x.obj.id);
  g.mani31 = Object.fromEntries(state.players.map((q) => [q.id, q.hand.length]));
};
const xt = ACT30.event;
ACT30.event = (state, ev) => { xt?.(state, ev); if (ev.e === 't:upkeep' && st11(state).xturn30 === state.turn) { const l = (st11(state).xt31 ??= []) as number[]; if (!l.includes(state.active)) l.push(state.active); } };
/** "Blocks this turn if able". */
export const deveBloccare = (c: Ctx, x: Permanent | undefined) => { if (x) bag(x).mb19 = JSON.stringify({ t: c.s.turn }); };
/** Chi ha attaccato, bloccato o è stato bloccato, e quando; l'ultimo mantenimento di ognuno. */
const mem = ACT30.event;
ACT30.event = (state, ev) => {
  mem?.(state, ev);
  const m = (id: number | undefined, k: string) => { const x = id === undefined ? undefined : findPerm(state, id); if (x) bag(x.obj)[k] = state.turn; };
  if (ev.e === 'attack') m(ev.o, 'att31');
  else if (ev.e === 'blk') { m(ev.o, 'blo31'); m(ev.to, 'bloccata31'); }
  else if (ev.e === 't:upkeep') { const g = st11(state), n = (g.upkN31 ??= {}) as Record<number, number>, p = (g.upkP31 ??= {}) as Record<number, number>; if (n[state.active] !== state.turn) { p[state.active] = n[state.active] ?? 0; n[state.active] = state.turn; } }
};
/** Le carte esiliate con ~, anche se ~ non è più sul campo (sacrificata per il costo). */
export const esiliateCon = (c: Ctx): CardObject[] => { if (c.self) return c.exiledWith(); const ids = (c.src.x11?.exw31 as number[] | undefined) ?? []; return c.s.players.flatMap((q) => q.exile.filter((o) => ids.includes(o.id))); };
