/**
 * Registro degli eventi del turno: chi ha lanciato, perso, scartato, inflitto cosa.
 *
 * `note` annota un evento (game.ts la chiama nei punti in cui succede); condizioni ("if a creature
 * left the battlefield under your control this turn"), conteggi ("the number of permanents you've
 * sacrificed this turn") e inneschi generali (`log28`) leggono da qui, senza un contatore per ognuno.
 */
import type { Card } from '@iac/cards';
import { scriptFor, spec16Ok } from '../abilities.ts';
import type { ManaSymbol } from '../abilities.ts';
import {
  bag, castSpec16, gateOpen, emblemPerms, eventSubject28, chargeOf, cmcOf, colorsOf, exiledWith25, findPerm, frontTl28, gate9Open, hasKw, hasSubtype, isCreature, isLand, item28, lastSubject28,
  graveOnly17, graveWatchers17, opponents, permSpec18, power, pushStack, setAmount28, st11, target28, thp28, toughness,
} from '../game.ts';
import { ACT30, TRIG31, ZN31 } from './registry.ts';
import { headOk29 } from './w29-triggers-lib.ts';
import { extra31 } from './w31-statics1-lib.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { NUM } from '../text.ts';

export interface Ev {
  /** cast, enter, leave, die, dmg, mill, discard, sac, draw, coin, monarch, counter, activate, attack, attackP, target, scry, surveil, ctr, gy. */
  e: string;
  /** Chi controlla l'oggetto dell'evento (o il giocatore che fa la cosa). */
  p: PlayerId;
  /** L'oggetto: id e carta. */
  o?: number;
  c?: Card;
  token?: boolean;
  /** Un secondo giocatore: chi subisce il danno o l'attacco, chi ha neutralizzato. */
  q?: PlayerId;
  /** Il permanente che subisce il danno. */
  to?: number;
  toC?: Card;
  n?: number;
  /** Dettagli: combat/noncombat, zona di partenza o d'arrivo, tipo di abilità. */
  f?: string;
  /** Stato del permanente in quel momento (sospettato, modificato, a faccia in giù…). */
  fl?: string[];
  /** Forza e costituzione che aveva lasciando il campo o venendo sacrificata. */
  pw?: number;
  th?: number;
  /** Danno in eccesso. */
  x?: number;
  /** Segnalini che il permanente aveva in quel momento. */
  cs?: Record<string, number>;
  /** Il permanente è entrato in questo turno; è un comandante; forza stampata sulla scheda in campo. */
  now?: boolean;
  cmd?: boolean;
  /** Chi lo possiede, se non è chi lo controlla. */
  ow?: PlayerId;
  /** La risoluzione in corso quando è successo ("this way"). */
  i?: number;
}
interface Log {
  t: number;
  ev: Ev[];
  prev: Ev[];
}

export function log28(state: GameState): Log {
  const s = st11(state);
  let l = s.log28 as Log | undefined;
  if (!l) s.log28 = l = { t: state.turn, ev: [], prev: [] };
  if (l.t !== state.turn) {
    l.prev = l.t === state.turn - 1 ? l.ev : [];
    l.ev = [];
    l.t = state.turn;
  }
  return l;
}
const fake = (e: { o?: number; c?: Card; p: PlayerId; token?: boolean }): CardObject => ({ id: e.o ?? -1, card: e.c!, owner: e.p, isCommander: false, ...(e.token && { isToken: true }) }) as CardObject;
/** Descrizioni che dipendono dallo stato del permanente: si guardano quando l'evento succede. */
const STATE28 = ['suspected', 'modified', 'face-down', 'enchanted', 'equipped'];
const specOk = (e: { o?: number; c?: Card; p: PlayerId; token?: boolean; fl?: string[] }, sp0: string | undefined) => {
  let sp = sp0;
  if (sp) for (const w of STATE28) if (new RegExp(`(?:^| )${w}\\b`).test(sp)) { if (!e.fl?.includes(w)) return false; sp = sp.replace(w, '').replace(/ +/g, ' ').trim(); }
  return !sp || (!!e.c && castSpec16(fake(e), sp));
};

/** Un innesco letto dal registro. */
export interface K28 {
  e: string;
  /** Con `mill`: vale ogni carta messa nel cimitero dal grimorio, anche se non macinata. */
  lib?: true;
  who?: 'you' | 'opp' | 'any';
  sp?: string;
  self?: boolean;
  /** L'oggetto è la creatura a cui questo permanente è assegnato. */
  host?: boolean;
  other?: boolean;
  min?: number;
  max?: number;
  f?: string;
  notF?: string;
  /** Chi subisce: un giocatore (you, opp, player) o un permanente (descrizione). */
  toP?: 'you' | 'opp' | 'player';
  toSp?: string;
  /** L'evento si guarda dal lato di chi subisce (o = to). */
  side?: 't';
  nth?: number;
  /** Una volta per risoluzione ("one or more"). */
  batch?: boolean;
  tok?: boolean;
  myTurn?: boolean;
  /** Danno in eccesso; segnalino sul soggetto; entrato in questo turno; comandante; solo dopo la prima volta; nel turno intero. */
  exc?: boolean;
  ctr?: string;
  now?: boolean;
  cmd?: boolean;
  from2?: boolean;
  allPl?: boolean;
  /** Il giocatore incantato; chi agisce (q) sei tu o un avversario; parola chiave; danneggiata in questo turno da ~ o dalla creatura assegnata. */
  encP?: boolean;
  act?: 'you' | 'opp';
  kw?: string;
  hurtBy?: 'self' | 'host';
  /** Ondata 29: prove in più, con nome e dati (w29-triggers-lib.ts). */
  x29?: Record<string, unknown>;
  /** Di chi parla "that creature" quando non è l'oggetto dell'evento ('to' = quello che subisce). */
  subj29?: 'to' | 'o';
  /** Ondata 31: l'abilità funziona da un'altra zona ('ex' esilio, 'gy' cimitero, 'cmd' zona di comando, 'gone' = lasciando il campo lei stessa). */
  z31?: 'ex' | 'gy' | 'cmd' | 'gone';
  /** "That many": simboli di questo colore nel costo. */
  amtSym29?: string;
}

function matches(state: GameState, w: { obj: CardObject; controller: PlayerId }, k: K28, ev: Ev): boolean {
  if (ev.e !== k.e && !(k.lib && ev.e === 'gyLib')) return false;
  const t = k.side === 't';
  const id = t ? ev.to : ev.o;
  const card = t ? ev.toC : ev.c;
  const p = t ? (ev.q ?? ev.p) : ev.p;
  if (k.self && id !== w.obj.id) return false;
  if (k.host && id !== (w as Permanent).attachedTo) return false;
  if (k.other && id === w.obj.id) return false;
  if (k.who === 'you' && p !== w.controller) return false;
  if (k.who === 'opp' && p === w.controller) return false;
  if (k.tok !== undefined && !!ev.token !== k.tok) return false;
  if (k.sp && !(card && specOk({ o: id, c: card, p, token: ev.token, ...(!t && { fl: ev.fl }) }, k.sp))) return false;
  if (k.min !== undefined && (ev.n ?? 0) < k.min) return false;
  if (k.max !== undefined && (ev.n ?? 0) > k.max) return false;
  if (k.f && ev.f !== k.f) return false;
  if (k.notF && ev.f === k.notF) return false;
  if (k.myTurn && state.active !== w.controller) return false;
  if (k.toP || k.toSp !== undefined) {
    const okP = !!k.toP && ev.to === undefined && ev.q !== undefined && (k.toP === 'player' || (k.toP === 'you') === (ev.q === w.controller));
    const okS = k.toSp !== undefined && ev.to !== undefined && !!ev.toC && specOk({ o: ev.to, c: ev.toC, p: ev.q ?? 0 }, k.toSp);
    if (!okP && !okS) return false;
  }
  if (k.x29 && !headOk29(state, w, k.x29, ev)) return false;
  if (k.exc && !((ev.x ?? 0) > 0)) return false;
  if (k.ctr && !((k.ctr === 'any' ? Object.values(ev.cs ?? {}).some((v) => v > 0) : (ev.cs?.[k.ctr] ?? 0) > 0))) return false;
  if (k.now && !ev.now) return false;
  if (k.cmd && !ev.cmd) return false;
  if (k.kw && !(card && id !== undefined && hasKw(findPerm(state, id)?.obj ?? fake({ o: id, c: card, p }), k.kw as never))) return false;
  if (k.encP && (w as Permanent).enchantedPlayer !== (ev.e === 'dmg' ? ev.q : ev.p)) return false;
  if (k.act && (k.act === 'you') !== (ev.q === w.controller)) return false;
  if (k.hurtBy) { const by = k.hurtBy === 'self' ? w.obj.id : (w as Permanent).attachedTo; if (by === undefined || !log28(state).ev.some((e) => e.e === 'dmg' && e.o === by && e.to === id)) return false; }
  if (k.from2 && log28(state).ev.filter((x) => x.e === ev.e && x.p === ev.p && specOk(x, k.sp)).length < 2) return false;
  if (k.nth && k.allPl) { if (log28(state).ev.filter((x) => x.e === ev.e && specOk(x, k.sp)).length !== k.nth) return false; } else if (k.nth && log28(state).ev.filter((x) => x.e === ev.e && x.p === ev.p && specOk(x, k.sp)).length !== k.nth) return false;
  return true;
}

let GONE31: { obj: CardObject; controller: PlayerId } | undefined;
function zone31(state: GameState, ev: Ev): Permanent[] {
  const out: object[] = [];
  for (const q of state.players) for (const [z, l] of [['gy', q.graveyard], ['ex', q.exile], ['cmd', q.commandZone]] as const) for (const o of l) if (ZN31.has(o.card.name) && !o.isToken) out.push({ obj: o, controller: q.id, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false, z31: z });
  if (GONE31 && ev.e === 'leave' && ev.o === GONE31.obj.id && ZN31.has(GONE31.obj.card.name)) out.push({ ...GONE31, z31: 'gone' });
  return out as Permanent[];
}

/** Ondata 31: la prova di un innesco di stato. */
export const matches31 = matches;

/** Una carta messa in un cimitero da un grimorio: macinata (`mill`) o in altro modo (`gyLib`). */
export const fromLib = (e: { e: string }): boolean => e.e === 'mill' || e.e === 'gyLib';
/** Annota un evento e fa scattare gli inneschi generali che lo guardano. */
/** Ondata 30: chi altro ascolta gli eventi del turno (inneschi rimandati creati da una magia). */
export const LISTEN30: ((state: GameState, ev: Ev) => void)[] = [];
export function note(state: GameState, ev: Ev) {
  const l = log28(state);
  const it = item28();
  if (it !== undefined) ev.i = it;
  l.ev.push(ev);
  ACT30.event?.(state, ev);
  if (l.ev.length > 3000) l.ev.splice(0, 1000);
  for (const f of LISTEN30) f(state, ev);
  for (const w of [...state.battlefield, ...emblemPerms(state), ...graveWatchers17(state), ...zone31(state, ev)]) {
    if (w.obj.token || w.obj.faceDown) continue;
    for (const t of scriptFor(w.obj.card).triggers) {
      const k = t.event === 'log28' ? t.filter?.k28 : undefined;
      if (k?.z31 !== (w as { z31?: string }).z31) continue;
      if (!k || !matches(state, w, k, ev) || !graveOnly17(state, w.obj, t)) continue;
      // Ondata 31: le abilità di un livello non ancora raggiunto (Classi) non scattano.
      if (t.gate && !gateOpen(w.obj, t.gate)) continue;
      const key = `k28:${t.text}`;
      const batch = k.batch || !!t.filter?.batch23;
      if (batch || t.filter?.once) {
        const now = t.filter?.once ? `t${state.turn}` : `${state.turn}/${state.step}/${it ?? ev.i ?? ''}/${ev.e === 'attack' ? ev.q : ''}`;
        if (bag(w.obj)[key] === now) {
          // "that many": gli eventi dello stesso gruppo si sommano nell'innesco già in pila.
          const same = batch ? state.stack.find((x) => x.id === bag(w.obj)[`${key}:id`]) : undefined;
          if (same) same.amount = (same.amount ?? 0) + (ev.n ?? 1);
          if (same) (same.l31 ??= []).push(ev);
          continue;
        }
        bag(w.obj)[key] = now;
        bag(w.obj)[`${key}:id`] = state.nextId;
      }
      const side = k.side === 't';
      const subject = k.subj29 ? ev[k.subj29] : ev.e === 'dmg' && !side && ev.to !== undefined ? ev.to : side ? ev.to : ev.o;
      pushStack(state, {
        id: state.nextId++, kind: 'trigger', source: w.obj, controller: w.controller, effects: t.effects, text: t.text, ...(t.modal && { modal: t.modal }),
        subjectPlayer: k.e === 'unblk' || ev.e === 'dmg' || ev.e === 'attackP' || ev.e === 'attack' ? (ev.q ?? ev.p) : ev.p,
        ...(batch && { l31: [ev] }),
        ...(subject !== undefined && { subject }), ...((ev.n !== undefined || batch) && { amount: ev.n ?? 1 }), ...(k.amtSym29 && { amount: ((ev.c?.faces?.[0]?.manaCost ?? ev.c?.manaCost ?? '').match(/\{[^}]+\}/g) ?? []).filter((x) => x.includes(k.amtSym29!)).length }),
      });
      if (ev.e === 'enter' || ev.e === 'attack') TRIG31.f?.(state, state.stack[state.stack.length - 1], ev);
      { const it31 = state.stack[state.stack.length - 1]; for (let i31 = extra31(state, it31, 'log28', undefined); i31 > 0; i31--) state.stack.push({ ...it31, id: state.nextId++ }); }
    }
  }
}

/** Un evento su un permanente. */
export function notePerm(state: GameState, e: string, x: { obj: CardObject; controller: PlayerId }, extra: Partial<Ev> = {}) {
  const y = x as Partial<Permanent>;
  GONE31 = e === 'leave' ? x : undefined;
  // Ondata 31: "cards exiled with ~" resta noto anche quando ~ non è più sul campo.
  if (e === 'leave' && y.x11?.exw25) bag(x.obj).exw31 = y.x11.exw25;
  const cs = e === 'die' || e === 'leave' ? { ...y.named, ...((y.counters ?? 0) > 0 && { '+1/+1': y.counters! }), ...((y.counters ?? 0) < 0 && { '-1/-1': -y.counters! }) } : undefined;
  const fl = y.damage !== undefined && ['die', 'leave', 'sac', 'attack', 'dmg'].includes(e) ? STATE28.filter((w) => castSpec16(x.obj, w)) : [];
  note(state, { ...(fl.length > 0 && { fl }), ...(cs && Object.keys(cs).length > 0 && { cs }), ...((e === 'sac' || e === 'leave' || e === 'die') && y.damage !== undefined && isCreature(x.obj) && { pw: power(x as Permanent), th: toughness(x as Permanent) }), ...(y.enteredTurn === state.turn && { now: true }), ...(x.obj.isCommander && { cmd: true }), ...(x.obj.owner !== x.controller && { ow: x.obj.owner }), e, p: x.controller, o: x.obj.id, c: x.obj.card, ...((x.obj.token || x.obj.isToken) && { token: true }), ...extra });
}

// ---------------------------------------------------------------------------------------------
// Inneschi
// ---------------------------------------------------------------------------------------------

const N: Record<string, number> = { ...NUM, first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
const num28 = (s: string) => N[s] ?? Number(s);
/** Il singolare di un tipo di creatura: Allies → Ally, Elves → Elf, Zombies → Zombie. */
function singular28(w: string): string {
  if (/^(?:Zombies|Faeries|Pixies|Brownies|Kelpies|Yetis|Eldrazis)$/.test(w) || /(?:ss|us)$/.test(w)) return /(?:ss|us)$/.test(w) ? w : w.slice(0, -1);
  if (w === 'Heroes') return 'Hero';
  if (/(?:x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (/ies$/.test(w)) return `${w.slice(0, -3)}y`;
  if (/^(?:Elves|Dwarves|Wolves|Werewolves)$/.test(w)) return w.replace(/ves$/, 'f');
  return w.slice(0, -1);
}
const one = (s: string) => s.replace(/\b(creature|permanent|artifact|enchantment|land|planeswalker|token|card)s\b/g, '$1').replace(/\b([A-Z][a-z]+)s\b/g, (x) => singular28(x)).replace(/ and\/or | and /g, ' or ');

type Subj = Pick<K28, 'self' | 'host' | 'other' | 'who' | 'sp' | 'tok' | 'batch'>;
/** "~", "equipped creature", "another nontoken creature you control", "a source", "one or more other Merfolk you control". */
export function subject(s: string): Subj | undefined {
  if (s === '~') return { self: true };
  if (/^(?:equipped|enchanted) (?:creature|permanent|artifact)$/.test(s)) return { host: true };
  const m = /^(an?|another|one or more other|one or more|any) (.+?)( you control| an opponent controls| your opponents control)?$/.exec(s);
  if (!m) return undefined;
  let sp = one(m[2]).replace(/ (?:spell|source)$/, '').replace(/^(?:spell|source|permanent)$/, '');
  let tok: boolean | undefined;
  if (/\btoken\b/.test(sp) && !/nontoken/.test(sp)) { tok = true; sp = sp.replace(/ ?\btoken\b ?/, ' ').trim(); }
  if (/\bnontoken\b/.test(sp)) { tok = false; sp = sp.replace(/\bnontoken /, ''); }
  if (/ with | that | of the | other than | named /.test(sp) || (sp && !spec16Ok(sp))) return undefined;
  return { who: !m[3] ? 'any' : m[3] === ' you control' ? 'you' : 'opp', ...(sp && { sp }), ...(/other/.test(m[1]) && { other: true }), ...(tok !== undefined && { tok }), ...(/one or more/.test(m[1]) && { batch: true }) };
}
const TARGETS: Record<string, Pick<K28, 'toP' | 'toSp'>> = {
  'a creature': { toSp: 'creature' }, 'a player': { toP: 'player' }, 'an opponent': { toP: 'opp' }, you: { toP: 'you' }, 'one or more players': { toP: 'player' }, 'one or more of your opponents': { toP: 'opp' }, 'defending player': { toP: 'opp' },
  'a planeswalker': { toSp: 'planeswalker' }, 'a creature or opponent': { toP: 'opp', toSp: 'creature' }, 'a creature or player': { toP: 'player', toSp: 'creature' }, 'a creature or planeswalker': { toSp: 'creature or planeswalker' },
  'a permanent or player': { toP: 'player', toSp: '' }, 'one or more permanents and/or players': { toP: 'player', toSp: '' }, 'one or more blocking creatures': { toSp: 'creature' }, 'an opponent or battle': { toP: 'opp', toSp: 'battle' },
};

/** Legge la testa di un innesco ("Whenever a source you control deals noncombat damage to an opponent"). */
export function head28(h: string): K28 | undefined {
  const s = h.replace(/^(?:[A-Z][\w' -]+ — )?(?:Whenever|When) /, '');
  if (s === h) return undefined;
  let m: RegExpExecArray | null;
  if ((m = /^(.+?) deals? (combat |noncombat )?(?:(\d+) or more )?damage(?: to (.+?))?( during your turn)?$/.exec(s))) {
    const a = subject(m[1]);
    const t = m[4] ? TARGETS[m[4]] : {};
    if (!a || !t) return undefined;
    return { e: 'dmg', ...a, ...(/^an? spell\b/.test(m[1]) && { sp: 'instant or sorcery' }), ...t, ...(m[2] && { f: m[2].trim() }), ...(m[3] && { min: Number(m[3]) }), ...(m[5] && { myTurn: true }) };
  }
  if ((m = /^(.+?) (?:is|are) dealt (combat |noncombat )?(?:(\d+) or more )?damage$/.exec(s))) {
    const f = { ...(m[2] && { f: m[2].trim() }), ...(m[3] && { min: Number(m[3]) }) };
    if (m[1] === 'you' || m[1] === "you're") return { e: 'dmg', toP: 'you', ...f };
    if (/^(?:an opponent|one or more opponents)$/.test(m[1])) return { e: 'dmg', toP: 'opp', ...(/more/.test(m[1]) && { batch: true }), ...f };
    const a = subject(m[1]);
    return a && !(a.who === 'any' && !a.sp) ? { e: 'dmg', side: 't', ...a, ...f } : undefined;
  }
  if ((m = /^you're dealt (combat |noncombat )?damage$/.exec(s))) return { e: 'dmg', toP: 'you', ...(m[1] && { f: m[1].trim() }) };
  if ((m = /^(.+?) leaves? the battlefield( without dying)?$/.exec(s))) { const a = subject(m[1]); return a && !a.self && !a.host ? { e: 'leave', ...a, ...(m[2] && { notF: 'graveyard' }) } : undefined; }
  if ((m = /^(.+?) (?:is|are) exiled from the battlefield$/.exec(s))) { const a = subject(m[1]); return a && !a.self ? { e: 'leave', f: 'exile', ...a } : undefined; }
  if ((m = /^(.+?) (?:is|are) returned to (?:your|a player's|its owner's|their owner's) hand(?: from the battlefield)?$/.exec(s))) { const a = subject(m[1]); return a && !a.self && !/ card/.test(m[1]) ? { e: 'leave', f: 'hand', ...a, ...(/your hand/.test(s) && { who: 'you' as const }) } : undefined; }
  if ((m = /^(you|a player|an opponent) casts? (your|their) (first|second|third|fourth|fifth) (?:(.+?) )?spell (?:each|in a) turn$/.exec(s)) && (!m[4] || spec16Ok(m[4]))) return { e: 'cast', who: m[1] === 'you' ? 'you' : m[1] === 'a player' ? 'any' : 'opp', nth: N[m[3]], ...(m[4] && { sp: m[4] }) };
  if ((m = /^(a player|an opponent) draws their (second|third) card each turn$/.exec(s))) return { e: 'draw', who: m[1] === 'a player' ? 'any' : 'opp', nth: N[m[2]] };
  if ((m = /^(you|a player|an opponent) casts? (?:an?) (?:(.+?) )?spell from (anywhere other than (?:your|their) hand|exile|your graveyard|a graveyard|your library)$/.exec(s)) && (!m[2] || spec16Ok(m[2]))) {
    const z = m[3].startsWith('anywhere') ? { notF: 'hand' } : { f: m[3] === 'exile' ? 'exile' : /graveyard/.test(m[3]) ? 'gy' : 'other' };
    return { e: 'cast', who: m[1] === 'you' ? 'you' : m[1] === 'a player' ? 'any' : 'opp', ...(m[2] && { sp: m[2] }), ...z };
  }
  if ((m = /^(you|a player|an opponent) (?:mills?|mill) (?:an?|one or more) (?:(.+?) )?cards?$/.exec(s)) && (!m[2] || spec16Ok(m[2]))) return { e: 'mill', who: m[1] === 'you' ? 'you' : m[1] === 'a player' ? 'any' : 'opp', ...(m[2] && { sp: m[2] }), ...(/one or more/.test(s) && { batch: true }) };
  if ((m = /^one or more (?:(.+?) )?cards are (milled|put into your graveyard from your library)$/.exec(s)) && (!m[1] || spec16Ok(m[1]))) return { e: 'mill', who: m[2] === 'milled' ? 'any' : 'you', ...(m[1] && { sp: m[1] }), batch: true, ...(m[2] !== 'milled' && { lib: true }) };
  if ((m = /^an? (?:(.+?) )?card is put into your graveyard from your library$/.exec(s)) && (!m[1] || spec16Ok(m[1]))) return { e: 'mill', lib: true, who: 'you', ...(m[1] && { sp: m[1] }) };
  if (s === 'you win a coin flip') return { e: 'coin', who: 'you', f: 'win' };
  if (s === 'you lose a coin flip') return { e: 'coin', who: 'you', f: 'lose' };
  if (s === 'you become the monarch') return { e: 'monarch', who: 'you' };
  if ((m = /^a (?:(.+?) )?spell you've cast is countered$/.exec(s)) && (!m[1] || spec16Ok(m[1]))) return { e: 'counter', who: 'you', ...(m[1] && { sp: m[1] }) };
  if (s === 'a spell or ability you control counters a spell') return { e: 'counterBy', who: 'you' };
  if ((m = /^(you|an opponent) activates? a (loyalty|boast) ability$/.exec(s)) || (m = /^(you) activates? an (exhaust) ability$/.exec(s))) return { e: 'activate', who: m[1] === 'you' ? 'you' : 'opp', f: m[2] };
  if ((m = /^(one|two|three|four) or more (.+?)( you control| your opponents control)? attack (a player|you|one of your opponents)$/.exec(s))) {
    const sp = one(m[2]);
    return m[3] && spec16Ok(sp) && !/ with | that /.test(sp) ? { e: 'attackP', who: m[3] === ' you control' ? 'you' : 'opp', sp, min: N[m[1]], toP: m[4] === 'you' ? 'you' : m[4] === 'a player' ? 'player' : 'opp' } : undefined;
  }
  if ((m = /^an opponent attacks you with (one|two|three|four) or more creatures$/.exec(s))) return { e: 'attackP', who: 'opp', sp: 'creature', min: N[m[1]], toP: 'you' };
  if ((m = /^(.+?) attacks (a player|one of your opponents(?: or a planeswalker (?:an opponent controls|they control))?)$/.exec(s))) { const a = subject(m[1]); return a ? { e: 'attack', ...a, toP: m[2] === 'a player' ? 'player' : 'opp' } : undefined; }
  if ((m = /^you become the target of a spell( or ability)?( an opponent controls)?$/.exec(s))) return { e: 'target', toP: 'you', ...(!m[1] && { f: 'spell' }), ...(m[2] && { who: 'opp' as const }) };
  // Coda dell'ondata 28.
  if ((m = /^(?:you put )?(?:one or more|a) (-1\/-1|\+1\/\+1) counters? (?:are put |is put )?on (a creature(?: you don't control| you control)?|~)$/.exec(s))) return { e: 'ctr', f: m[1], ...(m[2] === '~' ? { self: true } : { sp: 'creature' }), ...(/don't/.test(m[2]) ? { who: 'opp' as const } : / you control/.test(m[2]) && { who: 'you' as const }), ...(/^you put/.test(s) && { act: 'you' as const }) };
  if ((m = /^(.+?) dealt damage by (~|enchanted creature|equipped creature) this turn dies$/.exec(s)) && m[1] === 'a creature') return { e: 'die', sp: 'creature', hurtBy: m[2] === '~' ? 'self' : 'host' };
  if ((m = /^(.+?)( you control| an opponent controls) with an? (?:(\+1\/\+1|-1\/-1|[a-z]+) )?counter on it (dies|leaves the battlefield)$/.exec(s))) { const a = subject(m[1] + m[2]); return a && { e: m[4] === 'dies' ? 'die' : 'leave', ...a, ctr: m[3] ?? 'any' }; }
  if ((m = /^(.+?) becomes? the target of an? (instant or sorcery spell|spell or ability|spell)( an opponent controls| you control)?$/.exec(s)) && !/ spell you control$/.test(m[1])) { const a = subject(m[1]); return a && !a.self && !a.host && a.who !== 'any' ? { e: 'targetPerm', ...a, ...(m[2] !== 'spell or ability' && { f: 'spell' }), ...(m[3] && { act: / you/.test(m[3]) ? 'you' as const : 'opp' as const }) } : undefined; }
  if ((m = /^(?:a|an) (.+?) you control other than ~ deals damage to an opponent$/.exec(s))) { const a = subject(`another ${m[1]} you control`); return a && { e: 'dmg', ...a, toP: 'opp' }; }
  if ((m = /^a creature deals (combat )?damage to enchanted (?:player|opponent)$/.exec(s))) return { e: 'dmg', sp: 'creature', encP: true, toP: 'player', ...(m[1] && { f: 'combat' }) };
  if ((m = /^enchanted (?:player|opponent) draws a card$/.exec(s))) return { e: 'draw', encP: true };
  if ((m = /^a creature (?:you control )?with (skulk|deathtouch|flying|toxic|infect) deals (combat )?damage to (a player|one of your opponents|an opponent)$/.exec(s))) return { e: 'dmg', sp: 'creature', kw: m[1], ...(/you control/.test(s) && { who: 'you' as const }), toP: m[3] === 'a player' ? 'player' : 'opp', ...(m[2] && { f: 'combat' }) };
  if ((m = /^(an opponent|a player) is dealt (\d+) or more damage by a single source$/.exec(s))) return { e: 'dmg', toP: m[1] === 'an opponent' ? 'opp' : 'player', min: Number(m[2]) };
  if ((m = /^the (first|second|third|fourth|fifth) (?:(.+?) )?spell of a turn is cast$/.exec(s)) && (!m[2] || spec16Ok(m[2]))) return { e: 'cast', nth: N[m[1]], allPl: true, ...(m[2] && { sp: m[2] }) };
  if ((m = /^you cast a spell other than your first spell each turn$/.exec(s))) return { e: 'cast', who: 'you', from2: true };
  if ((m = /^an opponent casts an? (instant|sorcery|creature) spell other than the first \1 spell that player casts each turn$/.exec(s))) return { e: 'cast', who: 'opp', sp: m[1], from2: true };
  if ((m = /^one or more (.+?) you control that entered this turn (attack a player|deal combat damage to a player)$/.exec(s))) { const a = subject(`one or more ${m[1]} you control`); return a && (m[2][0] === 'a' ? { e: 'attack', ...a, now: true, toP: 'player' } : { e: 'dmg', ...a, now: true, toP: 'player', f: 'combat' }); }
  if ((m = /^one or more creatures your opponents control are dealt excess (noncombat )?damage$/.exec(s))) return { e: 'dmg', side: 't', who: 'opp', sp: 'creature', exc: true, batch: true, ...(m[1] && { f: 'noncombat' }) };
  if ((m = /^a creature(?: or planeswalker)? an opponent controls is dealt excess (noncombat )?damage$/.exec(s))) return { e: 'dmg', side: 't', who: 'opp', sp: /planeswalker/.test(s) ? 'creature or planeswalker' : 'creature', exc: true, ...(m[1] && { f: 'noncombat' }) };
  if (/^(?:your commander attacks|you attack with your commander)$/.test(s)) return { e: 'attack', who: 'you', cmd: true };
  if (s === 'your commander deals combat damage to a player') return { e: 'dmg', who: 'you', cmd: true, toP: 'player', f: 'combat' };
  if (s === 'you cast your commander') return { e: 'cast', who: 'you', cmd: true };
  if (s === 'your commander dies') return { e: 'die', who: 'you', cmd: true };
  if ((m = /^you cast an? (?:(.+?) )?spell (from your graveyard|from exile)$/.exec(s)) && (!m[1] || spec16Ok(m[1]))) return { e: 'cast', who: 'you', f: /exile/.test(m[2]) ? 'exile' : 'gy', ...(m[1] && { sp: m[1] }) };
  if ((m = /^you cast a (creature|noncreature) spell with (infect|flying|toxic|flash|convoke)$/.exec(s))) return { e: 'cast', who: 'you', sp: m[1], kw: m[2] };
  if ((m = /^you cast an (instant or sorcery) spell (with mana value \d+ or (?:greater|less)) from your hand$/.exec(s))) return { e: 'cast', who: 'you', sp: `${m[1]} ${m[2]}`, f: 'hand' };
  if (s === 'your commander enters') return { e: 'enter', who: 'you', f: 'cmd' };
  return undefined;
}

// ---------------------------------------------------------------------------------------------
// Condizioni
// ---------------------------------------------------------------------------------------------

interface Cond28 {
  k: string;
  [x: string]: unknown;
}
const L = (e: string, x: object = {}): Cond28 => ({ k: 'log', e, ...x });
const cl = (s: string | undefined) => (s ?? '').trim();
const COLORS28: Record<string, ManaSymbol> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };

/** Condizioni fisse. */
const FIXED: Record<string, Cond28> = {
  'you have max speed': { k: 'speed' },
  "it's not their turn": { k: 'thatTurn', not: true },
  "it's not that player's turn": { k: 'thatTurn', not: true },
  "it isn't that player's turn": { k: 'thatTurn', not: true },
  'it entered under your control': { k: 'subjMine' },
  "~ didn't attack or come under your control this turn": { k: 'and', a: L('attack', { self: true, none: true }), b: { k: 'entered', not: true } },
  'a creature has a -1/-1 counter on it': { k: 'fieldCtr', ctr: '-1/-1', min: 1, who: 'any' },
  "a player's life total is less than or equal to half their starting life total": { k: 'halfLife' },
  'an opponent controls no basic lands': { k: 'some', w: 'field', sp: 'basic land', max: 0 },
  'defending player controls more lands than you': { k: 'defMore', sp: 'land' },
  'defending player controls the most creatures or is tied for the most': { k: 'defMost', sp: 'creature' },
  'exactly one creature is attacking': { k: 'atkNow', min: 1, max: 1 },
  'excess damage was dealt this way': L('dmg', { exc: true, way: true }),
  'excess damage was dealt to a creature this way': L('dmg', { exc: true, way: true, toSp: 'creature' }),
  'excess damage was dealt to a permanent this way': L('dmg', { exc: true, way: true }),
  'that creature was dealt excess damage this turn': L('dmg', { exc: true, toSubj: true }),
  'a creature or planeswalker an opponent controlled was dealt excess damage this turn': L('dmg', { exc: true, qOpp: true }),
  "that creature wasn't dealt damage this turn": L('dmg', { toSubj: true, none: true }),
  'it attacked this turn': L('attack', { subj: true }),
  'it was dealt noncombat damage this turn': L('dmg', { toSubj: true, f: 'noncombat' }),
  'it devoured a creature': { k: 'devd' },
  "it's the second creature spell you cast this turn": L('cast', { who: 'you', sp: 'creature', eq: 2 }),
  'its controller controls no other creatures': { k: 'alone' },
  "its power is less than ~'s power": { k: 'cmpSelf', s: ['power'], up: false },
  "its power is greater than ~'s power": { k: 'cmpSelf', s: ['power'], up: true },
  "that creature's power is greater than ~'s": { k: 'cmpSelf', s: ['power'], up: true },
  "its power is greater than ~'s power or its toughness is greater than ~'s toughness": { k: 'cmpSelf', s: ['power', 'toughness'], up: true },
  'that creature has greater power or toughness than ~': { k: 'cmpSelf', s: ['power', 'toughness'], up: true },
  'it has greater power or toughness than ~': { k: 'cmpSelf', s: ['power', 'toughness'], up: true },
  'no other creature has greater power': { k: 'maxPow' },
  'that creature entered this turn': { k: 'subjNow' },
  'the creature you control entered this turn': { k: 'subjNow' },
  "that creature's toughness is greater than its power": { k: 'subjTough' },
  'that creature is 1/1': { k: 'subjPT', p: 1, t: 1 },
  'no mana was spent to cast it': { k: 'free' },
  'no mana was spent to cast that spell': { k: 'free' },
  'that spell was kicked': { k: 'subjKicked' },
  'you control a 1/1 creature': { k: 'any28', w: 'pt', p: 1, t: 1 },
  "you control a commander that's a creature or planeswalker": { k: 'any28', w: 'cmd' },
  'you control a creature with power greater than its base power': { k: 'any28', w: 'base' },
  'you control three or more creatures that each have toughness greater than their power': { k: 'any28', w: 'tgp', min: 3 },
  "you control three or more permanents you don't own": { k: 'any28', w: 'stolen', min: 3 },
  'you control at least two creatures that share a creature type': { k: 'shareType', min: 2 },
  'you control three or more creatures that share a creature type': { k: 'shareType', min: 3 },
  'you control three or more lands with the same name': { k: 'sameName', min: 3 },
  'you control each creature on the battlefield with the greatest power': { k: 'allMax' },
  'you control no permanents other than ~ and have no cards in hand': { k: 'and', a: { k: 'field', who: 'you', sp: '', max: 0, other: true }, b: { k: 'hand', max: 0 } },
  'you have 30 or more life and an opponent has 10 or less life': { k: 'life3010' },
  'your team gained life this turn': { k: 'life', how: 'gain' },
  "you've been dealt damage by two or more creatures this turn": { k: 'srcs', me: true, sp: 'creature', min: 2 },
  'three or more sources you controlled dealt damage this turn': { k: 'srcs', min: 3 },
  'a source you controlled dealt 5 or more damage this turn': { k: 'srcMax', n: 5 },
  'an opponent controls at least four more creatures than you': { k: 'defMore', any: true, sp: 'creature', by: 4 },
  "equipped creature's toughness is greater than its power": { k: 'hostTough' },
  'there are ten or more creature cards total in all graveyards': { k: 'gyAll', sp: 'creature', min: 10 },
  'you draw one or more cards this way': L('draw', { who: 'you', way: true }),
  'that player is you': { k: 'thatYou' },
  'you have more life than an opponent': { k: 'moreLife' },
  'you gained or lost life this turn': { k: 'life', how: 'or' },
  'you gained and lost life this turn': { k: 'life', how: 'and' },
  "you didn't lose life this turn": { k: 'life', how: 'notLost' },
  'an opponent gained life this turn': { k: 'life', how: 'oppGain' },
  'an opponent lost life last turn': { k: 'life', how: 'oppLast' },
  "you've scried or surveilled this turn": L('scry', { who: 'you' }),
  "you've surveilled this turn": L('scry', { who: 'you', f: 'surveil' }),
  "you haven't cast a spell this turn": L('cast', { who: 'you', none: true }),
  "you didn't cast a spell this turn": L('cast', { who: 'you', none: true }),
  'no creatures died this turn': L('die', { sp: 'creature', none: true }),
  'no creatures attacked this turn': L('attack', { none: true }),
  'no permanents left the battlefield this turn': L('leave', { none: true }),
  "you've drawn more than one card this turn": L('draw', { who: 'you', min: 2 }),
  'a player discarded a card this turn': L('discard'),
  'a player other than you lost life this turn': { k: 'life', how: 'othersLost' },
  'an opponent was dealt noncombat damage this turn': L('dmg', { toOpp: true, f: 'noncombat' }),
  'an opponent has been dealt noncombat damage this turn': L('dmg', { toOpp: true, f: 'noncombat' }),
  'an opponent was dealt noncombat damage last turn': L('dmg', { toOpp: true, f: 'noncombat', last: true }),
  'an opponent was dealt 3 or more damage this turn': { k: 'oppDmg', n: 3 },
  'an opponent is poisoned': { k: 'poison', who: 'opp' },
  'defending player is poisoned': { k: 'poison', who: 'def' },
  'defending player is the monarch': { k: 'monarch', who: 'def' },
  'an opponent is the monarch': { k: 'monarch', who: 'opp' },
  "~ isn't a token": { k: 'self', w: 'nontoken' },
  "it's not a token": { k: 'subj', w: 'nontoken' },
  "it isn't a token": { k: 'subj', w: 'nontoken' },
  '~ is suspected': { k: 'self', w: 'suspected' },
  "it's not suspected": { k: 'self', w: 'suspected', not: true },
  'a player has one or fewer cards in hand': { k: 'anyHand', n: 1 },
  'an opponent owns a card in exile': { k: 'exile', who: 'opp' },
  'you own a card in exile': { k: 'exile', who: 'you' },
  'you own a card in exile that has an Adventure': { k: 'exile', who: 'you', adv: true },
  'your library has no cards in it': { k: 'lib0' },
  'you have a card in hand': { k: 'hand', min: 1 },
  'your opponents control no creatures': { k: 'field', who: 'opp', sp: 'creature', max: 0 },
  'there are five colors among permanents you control': { k: 'colors', n: 5 },
  '~ was cast from anywhere other than your hand': { k: 'from', not: 'hand' },
  '~ was cast from your hand': { k: 'from', is: 'hand' },
  '~ was cast from a graveyard': { k: 'from', is: 'gy' },
  "you've put one or more +1/+1 counters on a creature this turn": L('ctr', { by: 'you', sp: 'creature', f: '+1/+1' }),
  "you've put one or more +1/+1 counters on ~ this turn": L('ctr', { self: true, f: '+1/+1' }),
  'you put a counter on a creature this turn': L('ctr', { by: 'you', sp: 'creature' }),
  'a +1/+1 counter was put on a permanent under your control this turn': L('ctr', { who: 'you', f: '+1/+1' }),
  'a counter was put on ~ this turn': L('ctr', { self: true }),
  '~ attacked or blocked this turn': { k: 'or', a: L('attack', { self: true }), b: L('block', { self: true }) },
  '~ attacked or blocked this combat': { k: 'or', a: L('attack', { self: true }), b: L('block', { self: true }) },
  'it attacked or blocked this turn': { k: 'or', a: L('attack', { subj: true }), b: L('block', { subj: true }) },
  "it didn't attack this turn": L('attack', { subj: true, none: true }),
  'it dealt combat damage to a player this turn': L('dmg', { subj: true, f: 'combat', toPlayer: true }),
  'it was dealt damage this turn': L('dmg', { toSubj: true }),
  "~ didn't enter the battlefield this turn": { k: 'entered', not: true },
  'enchanted permanent is tapped': { k: 'host', w: 'tapped' },
  "enchanted creature's power is 4 or greater": { k: 'host', w: 'creature with power 4 or greater' },
  'enchanted creature is attacking alone': { k: 'hostAlone' },
  "it's paired with a creature": { k: 'gate', g: 'paired19' },
  'an instant card and a sorcery card are in your graveyard': { k: 'gyBoth' },
  'you control fewer creatures than each opponent': { k: 'fewestCr' },
  "there are no Zombies on the battlefield": { k: 'field', who: 'any', sp: 'Zombie', max: 0 },
};

/** Una condizione a parole: il suo codice per gate9Open, o undefined. */
export function cond28(c0: string): string | undefined {
  const r = read28(c0.trim());
  return r && `k28:${JSON.stringify(r)}`;
}

function read28(c: string): Cond28 | undefined {
  if (Object.hasOwn(FIXED, c)) return FIXED[c];
  let m: RegExpExecArray | null;
  const sp = (s: string | undefined) => { const t = one(cl(s)); return !t || (spec16Ok(t) && !/ with (?!power|toughness|mana|a|flying)/.test(t)) ? t : undefined; };
  const MIN: Record<string, number> = { a: 1, an: 1, another: 1, 'one or more': 1, 'two or more': 2, 'three or more': 3, 'four or more': 4, 'five or more': 5, 'seven or more': 7, 'eight or more': 8, 'ten or more': 10 };
  const NM = '(an?|another|(?:one|two|three|four|five|seven|eight|ten) or more)';
  // Eventi sui permanenti.
  if ((m = new RegExp(`^${NM} (.+?) died under (your|an opponent's) control this turn$`).exec(c))) { const s = sp(m[2]); return s !== undefined ? L('die', { sp: s, who: m[3] === 'your' ? 'you' : 'opp', min: MIN[m[1]], ...(m[1] === 'another' && { other: true }) }) : undefined; }
  if ((m = new RegExp(`^${NM} (.+?) left the battlefield under your control this turn$`).exec(c))) { const s = sp(m[2]); return s !== undefined ? L('leave', { sp: s, who: 'you', min: MIN[m[1]] }) : undefined; }
  if ((m = new RegExp(`^${NM} (.+?) entered the battlefield under (your|an opponent's) control this turn$`).exec(c)) || (m = new RegExp(`^you had ${NM} (.+?) enter the battlefield under (your) control (?:this|last) turn$`).exec(c)) || (m = new RegExp(`^an opponent had ${NM} (.+?) enter the battlefield under (their) control this turn$`).exec(c))) {
    const s = sp(m[2]);
    return s !== undefined ? L('enter', { sp: s, who: m[3] === 'your' ? 'you' : 'opp', min: MIN[m[1]], ...(m[1] === 'another' && { other: true }), ...(m[3] === 'their' && { each: true }), ...(/last turn$/.test(c) && { last: true }) }) : undefined;
  }
  if ((m = /^(?:a|an) (.+?) (?:was put into your hand|was returned to your hand) from the battlefield this turn$/.exec(c))) { const s = sp(m[1]); return s !== undefined ? L('leave', { sp: s === 'permanent' ? '' : s, who: 'you', f: 'hand' }) : undefined; }
  if ((m = /^(?:a|an) (.+?) (?:you controlled )?was put into (?:a|your) graveyard from the battlefield this turn$/.exec(c))) { const s = sp(m[1]); return s !== undefined ? L('leave', { sp: s, f: 'graveyard', ...(/your graveyard|you controlled/.test(c) && { who: 'you' }) }) : undefined; }
  if ((m = /^(?:a|an) (.+?) card was put into your graveyard from anywhere this turn$/.exec(c))) { const s = sp(m[1]); return s ? { k: 'or', a: { k: 'or', a: L('mill', { who: 'you', sp: s, lib: true }), b: L('discard', { who: 'you', sp: s }) }, b: L('leave', { who: 'you', sp: s, f: 'graveyard', notTok: true }) } : undefined; }
  if ((m = new RegExp(`^you attacked with ${NM} (.+?) this turn$`).exec(c))) { const s = sp(m[2]); return s !== undefined ? L('attack', { who: 'you', sp: s, min: MIN[m[1]] }) : undefined; }
  if ((m = new RegExp(`^${NM} creatures are attacking$`).exec(c))) return { k: 'atkNow', min: MIN[m[1]] };
  if ((m = /^an? (.+?) (?:creature )?is attacking$/.exec(c))) { const s = sp(`${m[1]} creature`); return s ? { k: 'atkNow', min: 1, sp: s } : undefined; }
  if ((m = /^you attacked with creatures with total power (\d+) or greater this combat$/.exec(c))) return { k: 'atkNow', pow: Number(m[1]) };
  if (/^you sacrificed an? (.+?) this (?:turn|way)$/.test(c)) { m = /^you sacrificed an? (.+?) this (turn|way)$/.exec(c)!; const s = sp(m[1]); return s !== undefined ? L('sac', { who: 'you', sp: s, ...(m[2] === 'way' && { way: true }) }) : undefined; }
  // Magie lanciate.
  if ((m = /^you've cast (an?|another) (?:(.+?) )?spell( with mana value \d+ or (?:greater|less))? this turn$/.exec(c))) { const s = sp(m[2]); return s !== undefined ? L('cast', { who: 'you', sp: `${s || (m[3] ? 'nonland' : '')}${m[3] ?? ''}`, min: m[1] === 'another' ? 2 : 1 }) : undefined; }
  if ((m = /^an opponent cast an? (.+?) spell this turn$/.exec(c))) { const s = sp(m[1]); return s !== undefined ? L('cast', { who: 'opp', sp: s }) : undefined; }
  if ((m = /^that player didn't cast a (?:(.+?) )?spell this turn$/.exec(c))) { const s = sp(m[1]); return s !== undefined ? L('cast', { that: true, sp: s, none: true }) : undefined; }
  if (/^(?:it was|that spell was|~ was) the (second|third) spell (?:you|cast)(?: cast)? this turn$/.test(c)) return L('cast', { who: 'you', eq: /third/.test(c) ? 3 : 2 });
  // "In questo modo" e l'ultima cosa sacrificata o scartata.
  if ((m = /^(?:an?|one or more) (.+?) (?:is|are|was|were) destroyed this way$/.exec(c))) { const s = sp(m[1]); return s !== undefined ? L('leave', { sp: s === 'permanent' ? '' : s, f: 'graveyard', way: true }) : undefined; }
  if ((m = /^the (sacrificed|discarded) (?:creature|artifact|permanent|card) (was|wasn't) (?:an? )?(.+?)$/.exec(c))) { const s = sp(m[3].replace(/ card$/, '')); return s ? { k: 'last', e: m[1] === 'sacrificed' ? 'sac' : 'discard', sp: s, ...(m[2] === "wasn't" && { not: true }) } : undefined; }
  if ((m = /^you discarded an? (?:(.+?) )?card this way$/.exec(c))) { const s = sp(m[1]); return s !== undefined ? L('discard', { who: 'you', sp: s, way: true }) : undefined; }
  if ((m = /^a (.+?) is dealt damage this way$/.exec(c))) { const s = sp(m[1]); return m[1] === 'player' ? L('dmg', { toPlayer: true, way: true }) : s ? L('dmg', { toSp: s, way: true }) : undefined; }
  // Il soggetto ("that creature", "that land", "it").
  if ((m = /^(?:that (?:creature|land|permanent|spell|card)|it|the (?:creature|permanent)) (is|isn't|was|wasn't) (?:an? |another )?(.+?)$/.exec(c)) && !/\b(?:turn|way|cast|paid|kicked|with|attack|block|dealt|tie|main|equal|suspended|phase|combat|on the)/.test(m[2])) {
    if (/^that land\b/.test(c)) { const s = sp(m[2].replace(/^nonbasic$/, 'nonbasic land')); return s ? { k: 'subj', w: s, ev: true, ...(/n't$/.test(m[1]) && { not: true }) } : undefined; }
    const s = sp(m[2].replace(/^1\/1$/, 'creature').replace(/^nonbasic$/, 'nonbasic land').replace(/^(snow|basic) land$/, '$1 land'));
    return s && m[2] !== '1/1' ? { k: 'subj', w: s, ...(/n't$/.test(m[1]) && { not: true }), ...(/(?:is|was) another /.test(c) && { other: true }) } : undefined;
  }
  if ((m = /^(?:that creature|it|the creature) (?:has|had) (?:(power|toughness|mana value) (\d+) or (greater|less)|(flying|trample|deathtouch|reach|first strike|haste|lifelink|menace|vigilance|defender|infect|toxic))$/.exec(c))) return m[4] ? { k: 'subjKw', kw: m[4] } : { k: 'stat', s: m[1], n: Number(m[2]), up: m[3] === 'greater' };
  if ((m = /^its (power|toughness) (?:is|was) (\d+) or (greater|less)$/.exec(c)) || (m = /^that creature's (power|toughness) is (\d+) or (greater|less)$/.exec(c))) return { k: 'stat', s: m[1], n: Number(m[2]), up: m[3] === 'greater' };
  if ((m = /^its (power|toughness) (?:is|was) less than (\d+)$/.exec(c))) return { k: 'stat', s: m[1], n: Number(m[2]) - 1, up: false };
  if ((m = /^(?:that creature|it) (?:has|had) (an?|two or more|three or more|no) (?:(\+1\/\+1|-1\/-1|[a-z]+) )?counters? on it$/.exec(c))) return { k: 'subjCtr', ...(m[2] && { ctr: m[2] }), ...(m[1] === 'no' ? { max: 0 } : { min: MIN[m[1]] ?? 1 }) };
  if ((m = /^that player (?:has (\d+) or less life|controls more lands than each other player)$/.exec(c)) && m[1]) return { k: 'thatLife', n: Number(m[1]) };
  if (/^that player has more cards in hand than you$/.test(c)) return { k: 'thatHand' };
  if ((m = /^4 or more damage was dealt to it this turn$/.exec(c))) return { k: 'subjDmg', n: 4 };
  // Segnalini su questo permanente.
  if ((m = /^(?:~|it) has fewer than (\w+) (\+1\/\+1|[a-z]+) counters on (?:it|~)$/.exec(c)) && num28(m[1])) return { k: 'selfCtr', ctr: m[2], max: num28(m[1]) - 1 };
  if ((m = /^(?:it has no|there are no) (\+1\/\+1|[a-z]+) counters on (?:it|~)$/.exec(c))) return { k: 'selfCtr', ctr: m[1], max: 0 };
  if ((m = /^there are (\w+) or more cards exiled with ~$/.exec(c)) && num28(m[1])) return { k: 'exWith', min: num28(m[1]) };
  // Coda dell'ondata 28.
  if ((m = /^~ has dealt (\d+) or more damage this turn$/.exec(c))) return { k: 'selfDealt', n: Number(m[1]) };
  if ((m = /^~ has (\w+) or (more|fewer) (\+1\/\+1|-1\/-1|[a-z]+) counters on it$/.exec(c)) && num28(m[1])) return m[2] === 'more' ? { k: 'selfCtr', ctr: m[3], min: num28(m[1]) } : { k: 'selfCtr', ctr: m[3], max: num28(m[1]) };
  if ((m = /^(?:~ is enchanted by|equipped creature has) (two|three) or more (Aura|Equipment)s?$/.exec(c)) || (m = /^(two|three) or more (Aura|Equipment)s? are attached to (?:it|~)$/.exec(c))) return { k: 'attN', sp: m[2], min: num28(m[1]) };
  if ((m = /^a (?:creature|permanent) named (.+) is on the battlefield$/.exec(c))) return { k: 'named', name: m[1], who: 'any', min: 1 };
  if (/^another permanent with the same name is on the battlefield$/.test(c)) return { k: 'named', who: 'any', min: 2, subj: true };
  if (/^a creature not named ~ died this turn$/.test(c)) return L('die', { sp: 'creature', notNm: true });
  if ((m = /^(?:a graveyard has (\w+) or more cards in it|there are (\w+) or more cards in a single graveyard)$/.exec(c)) && num28(m[1] ?? m[2])) return { k: 'some', all: true, w: 'gy', min: num28(m[1] ?? m[2]) };
  if ((m = /^a player cast (\w+) or more spells last turn$/.exec(c)) && num28(m[1])) return L('cast', { last: true, each: true, min: num28(m[1]) });
  if ((m = /^an opponent drew (\w+) or more cards this turn$/.exec(c)) && num28(m[1])) return L('draw', { who: 'opp', each: true, min: num28(m[1]) });
  if ((m = /^(?:defending player|that player|an opponent) has (\w+) or (more|fewer) cards in (hand|their graveyard)$/.exec(c)) && num28(m[1])) return { k: 'some', w: m[3] === 'hand' ? 'hand' : 'gy', side: c.startsWith('def') ? 'def' : c.startsWith('that') ? 'that' : 'opp', ...(m[2] === 'more' ? { min: num28(m[1]) } : { max: num28(m[1]) }) };
  if (/^defending player has a rad counter$/.test(c)) return { k: 'some', w: 'rad', side: 'def', min: 1 };
  if ((m = /^(\w+) or more cards are in your graveyard$/.exec(c)) && num28(m[1])) return { k: 'gyMine', min: num28(m[1]) };
  if ((m = /^(\w+) or more (.+?) cards are in your graveyard$/.exec(c)) && num28(m[1])) { const s = sp(m[2]); return s ? { k: 'gyMine', sp: s, min: num28(m[1]) } : undefined; }
  if ((m = /^there are fewer than (\w+) (.+?) cards in your graveyard$/.exec(c)) && num28(m[1])) { const s = sp(m[2]); return s ? { k: 'gyMine', sp: s, max: num28(m[1]) - 1 } : undefined; }
  if ((m = /^(?:enchanted|equipped) creature has (flying|vigilance|defender|toxic|trample|deathtouch|haste|menace|reach|lifelink|first strike)$/.exec(c))) return { k: 'hostKw', kw: m[1] };
  if ((m = /^its power is exactly (\d+)$/.exec(c))) return { k: 'subjPT', p: Number(m[1]) };
  if ((m = /^that permanent had mana value (\d+) or (less|greater)$/.exec(c)) || (m = /^the card's mana value is (\d+) or (less|greater)$/.exec(c))) return { k: 'stat', s: 'mana value', n: Number(m[1]), up: m[2] === 'greater' };
  if ((m = /^there are (\w+) or more counters among creatures you control$/.exec(c)) && num28(m[1])) return { k: 'ctrTot', min: num28(m[1]) };
  if ((m = /^you control no (.+?) other than ~$/.exec(c))) { const s = sp(m[1]); return s ? { k: 'field', who: 'you', sp: s === 'permanent' ? '' : s, max: 0, other: true } : undefined; }
  if ((m = /^you have (\w+) or more cards in your (library|hand)$/.exec(c)) && num28(m[1])) return m[2] === 'hand' ? { k: 'hand', min: num28(m[1]) } : { k: 'libN', min: num28(m[1]) };
  if ((m = /^the sacrificed creature's (power|toughness) was (\d+) or (greater|less)$/.exec(c))) return { k: 'lastStat', s: m[1], n: Number(m[2]), up: m[3] === 'greater' };
  if (/^there are no (.+?) tokens on the battlefield$/.test(c)) { m = /^there are no (.+?) tokens/.exec(c)!; return { k: 'field', who: 'any', sp: '', nm: m[1], max: 0 }; }
  // Il campo.
  if ((m = /^there are (\w+) or more (.+?) on the battlefield$/.exec(c)) && num28(m[1])) { const s = sp(m[2]); return s ? { k: 'field', who: 'any', sp: s, min: num28(m[1]) } : undefined; }
  if ((m = /^you control (ten|thirteen|fifteen|twenty|thirty|\d+) or more (.+?)$/.exec(c)) && num28(m[1])) { const s = sp(m[2]); return s ? { k: 'field', who: 'you', sp: s === 'permanent' ? '' : s, min: num28(m[1]) } : undefined; }
  if ((m = /^you control exactly (\w+) permanents$/.exec(c)) && num28(m[1])) return { k: 'field', who: 'you', sp: '', min: num28(m[1]), max: num28(m[1]) };
  if ((m = /^you control (?:(an?)|(\w+) or more) (?:creatures?|permanents?) with (an?|one or more) (\+1\/\+1|[a-z]+) counters? on (?:it|them)$/.exec(c))) return { k: 'fieldCtr', ctr: m[4], min: m[2] ? num28(m[2]) : 1 };
  if ((m = /^you control (?:a|(\w+) or more) (?:other )?creatures? named (?:~|(.+))$/.exec(c)) && !/ and /.test(c)) return { k: 'named', min: m[1] ? num28(m[1]) : 1, ...(m[2] && { name: m[2] }) };
  if (/^you control another creature named ~$/.test(c)) return { k: 'named', min: 2 };
  if ((m = /^you control (?:creatures|artifacts) named (.+) and (.+)$/.exec(c))) return { k: 'names', a: m[1], b: m[2] };
  if ((m = /^defending player controls no (.+?)$/.exec(c))) { const s = sp(m[1]); return s ? { k: 'field', who: 'def', sp: s, max: 0 } : undefined; }
  if ((m = /^(?:each player has (\d+) or less life)$/.exec(c))) return { k: 'allLife', n: Number(m[1]) };
  if ((m = /^creatures you control have total toughness (\d+) or greater$/.exec(c))) return { k: 'totTough', n: Number(m[1]) };
  if ((m = /^there are (\w+) or more basic land types among lands you control$/.exec(c)) && num28(m[1])) return { k: 'domain', min: num28(m[1]) };
  if (c === 'there are five basic land types among lands you control') return { k: 'domain', min: 5 };
  if ((m = /^~'s power is (\d+) or less$/.exec(c))) return { k: 'selfPowLe', n: Number(m[1]) };
  if ((m = /^~ is an? ([A-Z][a-z]+)$/.exec(c))) return { k: 'self', w: m[1] };
  if ((m = /^(?:enchanted|equipped) (?:creature|permanent|land) is an? (.+?)$/.exec(c)) && !/ with | attached|attacking|blocking/.test(m[1])) { const s = sp(m[1].replace(/ or an? /g, ' or ').replace(/^basic (\w+)$/, 'basic $1')); return s ? { k: 'host', w: s } : undefined; }
  if ((m = /^your devotion to (\w+)(?: and (\w+))? is (\w+) or greater$/.exec(c)) && COLORS28[m[1]] && num28(m[3])) return { k: 'devot', c: `${COLORS28[m[1]]}${m[2] ? COLORS28[m[2]] : ''}`, n: num28(m[3]) };
  return undefined;
}

/** L'ultima volta che quell'oggetto ha lasciato il campo in questo turno (con forza e segnalini di allora). */
export const lastSeen = (state: GameState, o: CardObject | undefined) => (o ? [...log28(state).ev].reverse().find((e) => e.o === o.id && (e.e === 'leave' || e.e === 'die')) : undefined);
/** Forza o costituzione di un oggetto: sul campo, com'era quando l'ha lasciato, o quella stampata. */
export function ptOf(state: GameState, o: CardObject, s: string): number {
  const y = findPerm(state, o.id);
  if (y) return s === 'power' ? power(y) : toughness(y);
  const e = lastSeen(state, o);
  return Number((s === 'power' ? e?.pw ?? o.card.power : e?.th ?? o.card.toughness) ?? 0) || 0;
}
const hostOf = (state: GameState, x: Permanent | undefined) => (x?.attachedTo !== undefined ? findPerm(state, x.attachedTo)?.obj : undefined);

const TYPES28 = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const domain = (state: GameState, p: PlayerId) => TYPES28.filter((t) => state.battlefield.some((x) => x.controller === p && isLand(x.obj) && hasSubtype(x.obj, t))).length;
const ctrOn = (x: Permanent | undefined, ctr?: string) => !x ? 0 : ctr === '+1/+1' ? Math.max(0, x.counters ?? 0) : ctr === '-1/-1' ? Math.max(0, -(x.counters ?? 0)) : ctr === 'charge' ? chargeOf(x.obj) : ctr ? x.named?.[ctr] ?? 0 : Math.abs(x.counters ?? 0) + Object.values(x.named ?? {}).reduce((s, v) => s + Math.max(0, v), 0) + chargeOf(x.obj);

/** Valuta una condizione scritta da `cond28`. */
export function condOpen28(state: GameState, player: PlayerId, code: string, perm?: { obj: CardObject; controller: PlayerId }): boolean {
  return open(state, player, JSON.parse(code.slice(4)) as Cond28, perm);
}
function open(state: GameState, player: PlayerId, r: Cond28, perm?: { obj: CardObject; controller: PlayerId }): boolean {
  const s = st11(state);
  const x = perm ? findPerm(state, perm.obj.id) : undefined;
  const def = perm ? state.attacks.find((a) => a.attacker === perm.obj.id)?.defender : undefined;
  const between = (v: number) => v >= Number(r.min ?? (r.max !== undefined ? 0 : 1)) && v <= Number(r.max ?? Infinity);
  const whoIs = (p: PlayerId) => (r.who === 'you' ? p === player : r.who === 'opp' ? p !== player : r.who === 'def' ? p === def : true);
  const gained = (p: PlayerId) => (s[`gl18:${p}`] as { t: number } | undefined)?.t === state.turn;
  const lost = (p: PlayerId) => s[`ll18:${p}`] === state.turn;
  const hold = (v: boolean) => v !== !!r.not;
  switch (r.k) {
    case 'log': {
      // "If excess damage was dealt this way, create that many…": la quantità è il danno in eccesso.
      if (r.exc && r.way) setAmount28(count28(state, player, { ...r, count: true, sum: 'x' }, perm));
      return count28(state, player, r, perm) >= 1;
    }
    case 'and': return open(state, player, r.a as Cond28, perm) && open(state, player, r.b as Cond28, perm);
    case 'thatTurn': { const p = item28('player') ?? [...log28(state).ev].reverse().find((e) => e.e === 'cast')?.p; return p !== undefined && hold(state.active === p); }
    case 'thatYou': return (target28() ?? item28('player')) === player;
    case 'subjMine': { const o = lastSubject28(state, perm?.obj); return !!o && (findPerm(state, o.id)?.controller ?? (state.players[o.owner]?.exile.includes(o) ? o.owner : undefined)) === player; }
    case 'subjNow': { const o = lastSubject28(state, perm?.obj); return !!o && findPerm(state, o.id)?.enteredTurn === state.turn; }
    case 'subjTough': { const o = lastSubject28(state, perm?.obj); const y = o && findPerm(state, o.id); return !!y && toughness(y) > power(y); }
    case 'subjPT': { const o = lastSubject28(state, perm?.obj); const y = o && findPerm(state, o.id); return !!y && power(y) === r.p && (r.t === undefined || toughness(y) === r.t); }
    case 'subjKicked': return !!lastSubject28(state, perm?.obj)?.kicked;
    case 'free': return !!lastSubject28(state, perm?.obj)?.x11?.noMana;
    case 'halfLife': return state.players.some((q) => !q.lost && q.life <= 20);
    case 'devd': return Number(perm?.obj.x11?.devN28 ?? 0) > 0;
    case 'alone': { const o = hostOf(state, x) ?? lastSubject28(state, perm?.obj); const y = o && findPerm(state, o.id); return !!y && !state.battlefield.some((z) => z !== y && z.controller === y.controller && isCreature(z.obj)); }
    case 'cmpSelf': { const o = lastSubject28(state, perm?.obj); return !!o && !!x && (r.s as string[]).some((k) => { const v = ptOf(state, o, k); const w = k === 'power' ? power(x) : toughness(x); return r.up ? v > w : v < w; }); }
    case 'maxPow': { const o = lastSubject28(state, perm?.obj); const z = o && findPerm(state, o.id); return !!z && !state.battlefield.some((y) => y !== z && isCreature(y.obj) && power(y) > power(z)); }
    case 'allMax': { const cs = state.battlefield.filter((y) => isCreature(y.obj)); const top = Math.max(...cs.map(power)); return cs.length > 0 && cs.filter((y) => power(y) === top).every((y) => y.controller === player); }
    case 'any28': return between(state.battlefield.filter((y) => y.controller === player && (r.w === 'stolen' ? y.obj.owner !== player : r.w === 'cmd' ? y.obj.isCommander && (isCreature(y.obj) || permSpec18(y, 'planeswalker')) : isCreature(y.obj) && (r.w === 'pt' ? power(y) === r.p && toughness(y) === r.t : r.w === 'tgp' ? toughness(y) > power(y) : power(y) > (Number(y.obj.token?.power ?? y.obj.card?.power) || 0)))).length);
    case 'shareType': return between(eval28(state, player, `k28|{"k":"sameType"}`, undefined));
    case 'sameName': { const n = new Map<string, number>(); for (const y of state.battlefield) if (y.controller === player && isLand(y.obj)) n.set(y.obj.card.name, (n.get(y.obj.card.name) ?? 0) + 1); return between(Math.max(0, ...n.values())); }
    case 'life3010': return state.players[player].life >= 30 && opponents(state, player).some((q) => q.life <= 10);
    case 'srcs': return between(new Set(log28(state).ev.filter((e) => e.e === 'dmg' && (r.me ? e.to === undefined && e.q === player : e.p === player) && specOk(e, r.sp as string | undefined)).map((e) => e.o)).size);
    case 'srcMax': { const n = new Map<number, number>(); for (const e of log28(state).ev) if (e.e === 'dmg' && e.p === player && e.o !== undefined) n.set(e.o, (n.get(e.o) ?? 0) + (e.n ?? 0)); return [...n.values()].some((v) => v >= Number(r.n)); }
    case 'selfDealt': return !!perm && log28(state).ev.filter((e) => e.e === 'dmg' && e.o === perm.obj.id).reduce((n, e) => n + (e.n ?? 0), 0) >= Number(r.n);
    case 'attN': return !!perm && between(state.battlefield.filter((y) => y.attachedTo === perm.obj.id && hasSubtype(y.obj, String(r.sp))).length);
    case 'defMore': case 'defMost': {
      const n = (p: PlayerId) => state.battlefield.filter((y) => y.controller === p && permSpec18(y, String(r.sp))).length;
      if (r.any) return opponents(state, player).some((q) => n(q.id) >= n(player) + Number(r.by));
      return def !== undefined && (r.k === 'defMore' ? n(def) > n(player) : state.players.every((q) => q.lost || n(q.id) <= n(def)));
    }
    case 'some': {
      const p = r.side === 'that' ? item28('player') : def;
      const qs = state.players.filter((q) => !q.lost && (r.all || (r.side === 'def' || r.side === 'that' ? q.id === p : q.id !== player)));
      return qs.some((q) => between(r.w === 'hand' ? q.hand.length : r.w === 'gy' ? q.graveyard.length : r.w === 'rad' ? Number((q.x11 as Record<string, unknown> | undefined)?.rad22 ?? 0) : state.battlefield.filter((y) => y.controller === q.id && permSpec18(y, String(r.sp))).length));
    }
    case 'gyMine': return between(state.players[player].graveyard.filter((o) => !r.sp || castSpec16(o, String(r.sp))).length);
    case 'gyAll': return between(state.players.flatMap((q) => q.graveyard).filter((o) => castSpec16(o, String(r.sp))).length);
    case 'hostKw': { const h = x?.attachedTo !== undefined ? findPerm(state, x.attachedTo) : undefined; return !!h && hasKw(h.obj, r.kw as never); }
    case 'hostTough': { const h = x?.attachedTo !== undefined ? findPerm(state, x.attachedTo) : undefined; return !!h && toughness(h) > power(h); }
    case 'ctrTot': return between(state.battlefield.filter((y) => y.controller === player && isCreature(y.obj)).reduce((n, y) => n + ctrOn(y), 0));
    case 'libN': return between(state.players[player].library.length);
    case 'lastStat': { const e = [...log28(state).ev].reverse().find((y) => y.e === 'sac' && y.p === player); const v = Number((r.s === 'power' ? e?.pw ?? e?.c?.power : e?.th ?? e?.c?.toughness) ?? NaN); return r.up ? v >= Number(r.n) : v <= Number(r.n); }
    case 'or': return open(state, player, r.a as Cond28, perm) || open(state, player, r.b as Cond28, perm);
    case 'gate': return gate9Open(state, player, String(r.g), perm);
    case 'speed': return (state.players[player] as { speed?: number }).speed === 4;
    case 'moreLife': return opponents(state, player).some((q) => state.players[player].life > q.life);
    case 'life': {
      const opps = opponents(state, player).map((q) => q.id);
      switch (r.how) {
        case 'or': return gained(player) || lost(player);
        case 'and': return gained(player) && lost(player);
        case 'notLost': return !lost(player);
        case 'gain': return gained(player);
        case 'lost': return lost(player);
        case 'oppGain': return opps.some(gained);
        case 'othersLost': return opps.some(lost);
        default: return opps.some((p) => ((s[`llTs23:${p}`] as number[] | undefined) ?? []).includes(state.turn - 1));
      }
    }
    case 'oppDmg': return opponents(state, player).some((q) => log28(state).ev.filter((e) => e.e === 'dmg' && e.to === undefined && e.q === q.id).reduce((n, e) => n + (e.n ?? 0), 0) >= Number(r.n));
    case 'poison': return state.players.some((q) => whoIs(q.id) && !q.lost && q.poison > 0);
    case 'monarch': return state.players.some((q) => whoIs(q.id) && state.monarch === q.id);
    case 'self': return !!perm && hold(castSpec16(perm.obj, String(r.w)));
    case 'subj': { const o = (r.ev ? eventSubject28(state) : undefined) ?? lastSubject28(state, perm?.obj); return !!o && !(r.other && o.id === perm?.obj.id) && hold(castSpec16(o, String(r.w))); }
    case 'subjKw': { const o = lastSubject28(state, perm?.obj); return !!o && hasKw(o, r.kw as never); }
    case 'stat': {
      const o = lastSubject28(state, perm?.obj);
      if (!o) return false;
      const v = r.s === 'mana value' ? cmcOf(o) : ptOf(state, o, String(r.s));
      return r.up ? v >= Number(r.n) : v <= Number(r.n);
    }
    case 'subjCtr': { const o = lastSubject28(state, perm?.obj); return between(ctrOn(o && findPerm(state, o.id), r.ctr as string | undefined)); }
    case 'subjDmg': { const id = lastSubject28(state, perm?.obj)?.id; return log28(state).ev.filter((e) => e.e === 'dmg' && e.to !== undefined && e.to === id).reduce((n, e) => n + (e.n ?? 0), 0) >= Number(r.n); }
    case 'last': { const e = [...log28(state).ev].reverse().find((y) => y.e === r.e && y.p === player); return !!e && hold(specOk(e, String(r.sp))); }
    case 'thatLife': { const p = item28('player'); return p !== undefined && state.players[p].life <= Number(r.n); }
    case 'thatHand': { const p = item28('player'); return p !== undefined && state.players[p].hand.length > state.players[player].hand.length; }
    case 'anyHand': return state.players.some((q) => !q.lost && q.hand.length <= Number(r.n));
    case 'hand': return between(state.players[player].hand.length);
    case 'lib0': return state.players[player].library.length === 0;
    case 'exile': return state.players.some((q) => whoIs(q.id) && q.exile.some((o) => !r.adv || o.card.layout === 'adventure'));
    case 'colors': return new Set(state.battlefield.filter((y) => y.controller === player).flatMap((y) => colorsOf(y.obj))).size >= Number(r.n);
    case 'from': { const f = (perm?.obj.x11?.from21 as string | undefined) ?? 'other'; return r.is ? f === r.is : f !== r.not; }
    case 'entered': return !!x && hold(x.enteredTurn === state.turn);
    case 'host': { const h = x?.attachedTo !== undefined ? findPerm(state, x.attachedTo) : undefined; return !!h && permSpec18(h, String(r.w)); }
    case 'hostAlone': return x?.attachedTo !== undefined && state.attacks.length === 1 && state.attacks[0].attacker === x.attachedTo;
    case 'gyBoth': { const g = state.players[player].graveyard; return ['Instant', 'Sorcery'].every((t) => g.some((o) => frontTl28(o).includes(t))); }
    case 'fewestCr': { const n = (p: PlayerId) => state.battlefield.filter((y) => y.controller === p && isCreature(y.obj)).length; return opponents(state, player).every((q) => n(player) < n(q.id)); }
    case 'atkNow': {
      const as = state.attacks.map((a) => findPerm(state, a.attacker)).filter((y): y is Permanent => !!y);
      return r.pow !== undefined ? as.filter((y) => y.controller === player).reduce((n, y) => n + Math.max(0, power(y)), 0) >= Number(r.pow) : as.filter((y) => !r.sp || permSpec18(y, String(r.sp))).length >= Number(r.min) && (r.max === undefined || as.length <= Number(r.max));
    }
    case 'selfCtr': return !!x && between(ctrOn(x, String(r.ctr)));
    case 'exWith': return !!x && between(exiledWith25(state, x).length);
    case 'field': return between(state.battlefield.filter((y) => whoIs(y.controller) && !(r.other && y === x) && !(r.nm && y.obj.card.name !== r.nm) && (!r.sp || permSpec18(y, String(r.sp)))).length);
    case 'fieldCtr': return between(state.battlefield.filter((y) => (r.who === 'any' || y.controller === player) && ctrOn(y, String(r.ctr)) > 0).length);
    case 'named': return between(state.battlefield.filter((y) => (r.who === 'any' || y.controller === player) && y.obj.card.name === (r.name ?? (r.subj ? lastSubject28(state, perm?.obj) : perm?.obj)?.card.name)).length);
    case 'names': return [r.a, r.b].every((n) => state.battlefield.some((y) => y.controller === player && y.obj.card.name === n));
    case 'allLife': return state.players.every((q) => q.lost || q.life <= Number(r.n));
    case 'totTough': return state.battlefield.filter((y) => y.controller === player && isCreature(y.obj)).reduce((n, y) => n + toughness(y), 0) >= Number(r.n);
    case 'domain': return between(domain(state, player));
    case 'selfPowLe': return !!x && power(x) <= Number(r.n);
    case 'devot': return devotion28(state, player, String(r.c)) >= Number(r.n);
    default: return false;
  }
}

const devotion28 = (state: GameState, player: PlayerId, cs: string) => state.battlefield.filter((x) => x.controller === player).reduce((n, x) => n + ((x.obj.card.faces?.[0]?.manaCost ?? x.obj.card.manaCost ?? '').match(/\{[^}]+\}/g) ?? []).filter((s) => [...cs].some((c) => s.includes(c))).length, 0);

/** Quante voci del registro rispettano la regola (0 o 1 se c'è un minimo, un massimo o "nessuno"). */
function count28(state: GameState, player: PlayerId, r: Cond28, perm?: { obj: CardObject }): number {
  const l = log28(state);
  const it = item28();
  const that = r.that ? item28('player') : undefined;
  const subj = r.subj || r.toSubj ? lastSubject28(state, perm?.obj)?.id : undefined;
  const hits = (r.last ? l.prev : l.ev).filter((e) => {
    if (e.e !== r.e && !(r.lib && e.e === 'gyLib')) return false;
    if (r.who === 'you' ? e.p !== player : r.who === 'opp' ? e.p === player : false) return false;
    if (r.by === 'you' && (e.q ?? e.p) !== player) return false;
    if (r.that && e.p !== that) return false;
    if (r.self && e.o !== perm?.obj.id) return false;
    if (r.toSelf && e.to !== perm?.obj.id) return false;
    if (r.other && e.o === perm?.obj.id) return false;
    if (r.f && e.f !== r.f) return false;
    if (r.exc && !((e.x ?? 0) > 0)) return false;
    if (r.qOpp && !(e.to !== undefined && e.q !== player && e.toC && specOk({ o: e.to, c: e.toC, p: 0 }, 'creature or planeswalker'))) return false;
    if ((r.subj || r.toSubj) && (r.subj ? e.o : e.to) !== subj) return false;
    if (r.notNm && e.c?.name === perm?.obj.card.name) return false;
    if (r.notTok && e.token) return false;
    if (r.tok && !e.token) return false;
    if (r.way && e.i !== it) return false;
    if (r.toOpp && !(e.to === undefined && e.q !== undefined && e.q !== player)) return false;
    if (r.toPlayer && !(e.to === undefined && e.q !== undefined)) return false;
    if (r.toSp && !(e.toC && specOk({ o: e.to, c: e.toC, p: e.q ?? 0 }, String(r.toSp)))) return false;
    return specOk(e, r.sp as string | undefined);
  });
  if (r.count) return r.sum ? hits.reduce((n, e) => n + ((r.sum === 'x' ? e.x : e.n) ?? 0), 0) : hits.length;
  if (r.none) return hits.length ? 0 : 1;
  if (r.eq !== undefined) return hits.length === r.eq ? 1 : 0;
  const min = Number(r.min ?? 1);
  if (r.each) return state.players.some((q) => hits.filter((e) => e.p === q.id).length >= min) ? 1 : 0;
  return hits.length >= min ? 1 : 0;
}

// ---------------------------------------------------------------------------------------------
// Conteggi
// ---------------------------------------------------------------------------------------------

/** Un numero a parole che si legge dal registro o dal campo: il codice per evalCount17. */
export function number28(c0: string): string | undefined {
  const c = c0.trim().replace(/^the number of /, '');
  const r = readNumber(c, c0.trim());
  return r && `k28|${JSON.stringify(r)}`;
}
function readNumber(c: string, full: string): Cond28 | undefined {
  let m: RegExpExecArray | null;
  const sp = (s: string) => { const t = one(cl(s)); return !t || (spec16Ok(t) && !/ with (?!power|toughness|mana|flying)/.test(t)) ? (t === 'permanent' ? '' : t) : undefined; };
  if (/^the (?:total )?(?:amount of )?life you(?:'ve)? gained this turn$/.test(full) || /^1 life you(?:'ve)? gained this turn$/.test(c)) return { k: 'gained' };
  if (c === 'your speed') return { k: 'speedN' };
  if (/^(?:unspent mana you have|the amount of unspent mana you have)$/.test(c)) return { k: 'pool' };
  if ((m = /^unspent (white|blue|black|red|green) mana you have$/.exec(c))) return { k: 'pool', c: COLORS28[m[1]] };
  if ((m = /^the greatest (power|toughness|mana value) among (other |tapped )?(.+?)( you control| your opponents control| cards in your graveyard)$/.exec(c))) { const s = sp(m[3]); return s !== undefined ? { k: 'agg', how: 'max', s: m[1], sp: s, who: m[4] === ' you control' ? 'you' : m[4] === ' your opponents control' ? 'opp' : 'gy', ...(m[2] === 'other ' && { other: true }), ...(m[2] === 'tapped ' && { tapped: true }) } : undefined; }
  if ((m = /^the total (power|toughness|mana value) of (other )?(.+?)( you control| cards in your graveyard)( with flying)?$/.exec(c))) { const s = sp(m[3]); return s !== undefined ? { k: 'agg', how: 'sum', s: m[1], sp: `${s}${m[5] ?? ''}`, who: m[4] === ' you control' ? 'you' : 'gy', ...(m[2] && { other: true }) } : undefined; }
  if (/^the greatest mana value among your commanders$|^the (?:greatest )?mana value of a commander you own on the battlefield or in the command zone$/.test(c)) return { k: 'cmdMv' };
  if ((m = /^the greatest number of (.+?) an opponent controls$/.exec(c))) { const s = sp(m[1]); return s ? { k: 'oppMost', sp: s } : undefined; }
  if (/^the greatest number of creatures you control that have a creature type in common$/.test(c)) return { k: 'sameType' };
  if (/^tokens? you created this turn$/.test(c)) return { ...L('enter', { who: 'you', tok: true, count: true }) };
  if ((m = /^(.+?) (?:you've )?sacrificed this turn$/.exec(c))) { const s = sp(m[1]); return s !== undefined ? L('sac', { ...(/you've/.test(c) && { who: 'you' }), sp: s, count: true }) : undefined; }
  if ((m = /^(nontoken )?(.+?) (?:you controlled )?that died this turn$/.exec(c))) { const s = sp(m[2]); return s !== undefined ? L('die', { ...(/you controlled/.test(c) && { who: 'you' }), sp: s, ...(m[1] && { notTok: true }), count: true }) : undefined; }
  if ((m = /^(nontoken )?(.+?) (?:that (?:entered|left) the battlefield under your control|you had enter the battlefield under your control|you control that entered) this turn$/.exec(c))) { const s = sp(m[2]); return s !== undefined ? L(/ left /.test(c) ? 'leave' : 'enter', { who: 'you', sp: s, ...(m[1] && { notTok: true }), count: true }) : undefined; }
  if ((m = /^creatures? you attacked with this turn$/.exec(c))) return L('attack', { who: 'you', count: true });
  if (/^spells? you've cast (?:this turn from anywhere other than your hand|from anywhere other than your hand this turn)$/.test(c)) return { k: 'castNotHand' };
  if (/^(?:other )?spells? cast this turn$/.test(c)) return { ...L('cast', { count: true }), ...(/other/.test(c) && { less: 1 }) };
  if ((m = /^(opponents?|players?) who (lost life|was dealt damage|were dealt damage|discarded a card) this turn$/.exec(c))) return { k: 'who', opp: /^opp/.test(m[1]), w: m[2] === 'lost life' ? 'lost' : /damage/.test(m[2]) ? 'dmg' : 'disc' };
  if ((m = /^(?:of )?(?:your )?opponents? (?:who (?:has|have)|with) (\w+) or (more|fewer) cards in hand$/.exec(c)) && num28(m[1])) return { k: 'who', opp: true, w: 'hand', n: num28(m[1]), up: m[2] === 'more' };
  if ((m = /^opponents? who controls? (more|fewer) (creature|land)s than you$/.exec(c))) return { k: 'who', opp: true, w: m[1], sp: m[2] };
  if (/^(?:the discarded card's mana value|the mana value of the discarded card)$/.test(c)) return { k: 'lastMv', e: 'discard' };
  if (/^the milled card's mana value$/.test(c)) return { k: 'lastMv', e: 'mill' };
  if (/^the (?:mana value of the sacrificed (?:permanent|artifact|creature|enchantment)|sacrificed (?:permanent|artifact|creature|enchantment)'s mana value)$/.test(c)) return { k: 'lastMv', e: 'sac' };
  if (/^(?:the total number of |total )?instant and sorcery cards you own in exile and in your graveyard$/.test(c)) return { k: 'exGy', sp: 'instant or sorcery' };
  if (/^cards you own in exile$/.test(c)) return { k: 'exGy', sp: '', ex: true };
  if ((m = /^differently named (.+?) you control$/.exec(c))) { const s = sp(m[1]); return s ? { k: 'names28', sp: s } : undefined; }
  if ((m = /^permanents? you control with (\+1\/\+1|[a-z]+) counters? on (?:them|it)$/.exec(c))) return { k: 'ctrPerms', ctr: m[1] };
  if ((m = /^(\+1\/\+1|[a-z]+) counters? (?:among|on) (other )?(creature|land|permanent)s you control$/.exec(c))) return { k: 'ctrSum', ctr: m[1], sp: m[3] === 'permanent' ? '' : m[3], ...(m[2] && { other: true }) };
  if (/^counters? (?:among|on) permanents you control$/.test(c)) return { k: 'ctrSum', sp: '' };
  if (/^creatures? in your party$/.test(c)) return { k: 'party' };
  if (/^creatures? attacking (?:you|them)$/.test(c)) return /them/.test(c) ? { k: 'atkYou', them: 'thp20|' } : { k: 'atkYou' };
  if (/^of (?:its|~'s) colors$/.test(c)) return { k: 'colSelf' };
  if (/^of that spell's colors$/.test(c)) return { k: 'colSubj' };
  if ((m = /^colors? among (other )?(.+?) you control$/.exec(c))) { const s = sp(m[2]); return s !== undefined ? { k: 'colAmong', sp: s, ...(m[1] && { other: true }) } : undefined; }
  if (/^basic land types? among lands you control$/.test(c)) return { k: 'domainN' };
  if (/^card types? among cards in all graveyards$/.test(c)) return { k: 'gyTypesAll' };
  if (/^card types? among cards in your opponents' graveyards$/.test(c)) return { k: 'gyTypesAll', opp: true };
  if ((m = /^creature cards? in (all|your opponents') graveyards$/.exec(c))) return { k: 'gyCr', opp: m[1] !== 'all' };
  if (/^cards? in your opponents' hands$/.test(c)) return { k: 'oppHands' };
  if (/^creatures? it devoured$/.test(c)) return { k: 'devoured' };
  if (/^cards? discarded this way$/.test(c)) return L('discard', { way: true, count: true });
  // Coda dell'ondata 28.
  if (/^the (?:amount of )?excess damage dealt (?:to that creature )?this way$/.test(full)) return L('dmg', { way: true, count: true, sum: 'x' });
  if (/^the (?:amount of )?damage dealt this way$/.test(full)) return L('dmg', { way: true, count: true, sum: 'n' });
  if (/^the damage already dealt to it this turn$/.test(full)) return L('dmg', { toSubj: true, count: true, sum: 'n' });
  if ((m = /^the total (power|mana value) of (?:the )?(creatures|permanents|artifacts) (sacrificed|destroyed) this way$/.exec(full))) return { k: 'wayStat', s: m[1], e: m[3] === 'sacrificed' ? 'sac' : 'leave' };
  if (/^the sacrificed creature's (power|toughness)$/.test(full)) return { k: 'wayStat', s: /power/.test(full) ? 'power' : 'toughness', e: 'sac', last: true };
  if ((m = /^the greatest mana value among (instant and sorcery )?spells you've cast this turn$/.exec(full))) return { k: 'castMax', ...(m[1] && { sp: 'instant or sorcery' }) };
  if (/^the greatest mana value among cards (?:in your graveyard|discarded this way)$/.test(full)) return /discarded/.test(full) ? { k: 'wayStat', s: 'mana value', e: 'discard', max: true } : { k: 'agg', how: 'max', s: 'mana value', sp: '', who: 'gy' };
  if ((m = /^(?:of )?(white|blue|black|red|green) mana symbols in the mana costs of permanents you control$/.exec(c)) || (m = /^(white|blue|black|red|green) mana symbol in the mana costs of permanents you control$/.exec(c))) return { k: 'devN', c: COLORS28[m[1]] };
  if (/^artifacts that were put into graveyards from the battlefield this turn$/.test(c)) return L('leave', { sp: 'artifact', f: 'graveyard', count: true });
  if (/^creatures? put into your graveyard from the battlefield this turn$/.test(c)) return L('die', { sp: 'creature', who: 'you', count: true });
  if (/^creatures? you controlled that dealt combat damage to a player this turn$/.test(c)) return { k: 'hitters' };
  if (/^cards? drawn this way$/.test(c)) return L('draw', { way: true, count: true });
  if (/^noncreature spells they've cast this turn$/.test(c)) return L('cast', { that: true, sp: 'noncreature', count: true });
  if (/^spells? they've cast this turn$/.test(c)) return L('cast', { that: true, count: true });
  if (/^cards? in (?:its controller's|that creature's controller's) hand$/.test(c)) return { k: 'subjCtl', w: 'hand' };
  if ((m = /^(creature )?cards? in its controller's graveyard$/.exec(c))) return { k: 'subjCtl', w: 'gy', ...(m[1] && { sp: 'creature' }) };
  if (/^nonbasic lands that creature's controller controls$/.test(c)) return { k: 'subjCtl', w: 'field', sp: 'nonbasic land' };
  if (/^cards in the hand of the opponent with the most cards in hand$/.test(c)) return { k: 'oppHandMax' };
  if (/^counters? on that creature$/.test(c)) return { k: 'subjCtrs' };
  if (/^(?:the )?different kinds of counters among permanents you control$/.test(c)) return { k: 'ctrKinds' };
  if (/^creatures? on the battlefield with (shadow|flying)$/.test(c) || /^other creatures? on the battlefield with (shadow|flying)$/.test(c)) return { k: 'kwAll', kw: /shadow/.test(c) ? 'shadow' : 'flying', ...(/^other/.test(c) && { other: true }) };
  if (/^that creature's power plus its toughness$/.test(full) || /^its power plus its toughness$/.test(full)) return { k: 'subjSum' };
  if ((m = /^cards? with (?:a cycling ability|cycling) in your graveyard$/.exec(c))) return { k: 'gyTxt', re: 'cycling' };
  if ((m = /^lands? you control named (\w+)$/.exec(c))) return { k: 'nmN', name: m[1] };
  if ((m = /^cards? named ~ in (each graveyard|all graveyards)$/.exec(c))) return { k: 'gyNm' };
  if (/^graveyards? with seven or more cards in it$/.test(c)) return { k: 'gy7' };
  if ((m = /^different mana (?:value|cost) among nonland cards in your graveyard$/.exec(c))) return { k: 'gyDiff', w: /cost/.test(c) ? 'cost' : 'mv' };
  if (/^the total life lost by (all players|your opponents) this turn$/.test(full)) return undefined;
  if (/^the highest life total among (?:all )?players$/.test(c)) return { k: 'topLife' };
  return undefined;
}

/** Valuta un numero scritto da `number28`. */
export function eval28(state: GameState, player: PlayerId, code: string, source: CardObject | undefined): number {
  const r = JSON.parse(code.slice(4)) as Cond28;
  const s = st11(state);
  const me = state.players[player];
  const val = (o: CardObject, x?: Permanent) => (r.s === 'mana value' ? cmcOf(o) : x ? (r.s === 'power' ? power(x) : toughness(x)) : Number((r.s === 'power' ? o.card.power : o.card.toughness) ?? 0) || 0);
  const mine = state.battlefield.filter((x) => x.controller === player && !(r.other && x.obj.id === source?.id));
  switch (r.k) {
    case 'log': return Math.max(0, count28(state, player, r, source && { obj: source }) - Number(r.less ?? 0));
    case 'gained': { const g = s[`gl18:${player}`] as { t: number; n: number } | undefined; return g?.t === state.turn ? g.n : 0; }
    case 'speedN': return Number((me as { speed?: number }).speed ?? 0);
    case 'pool': return me.manaPool.filter((c) => !r.c || c === r.c).length;
    case 'agg': {
      const vs = r.who === 'gy' ? me.graveyard.filter((o) => !r.sp || castSpec16(o, String(r.sp))).map((o) => val(o))
        : (r.who === 'you' ? mine : state.battlefield.filter((x) => x.controller !== player)).filter((x) => (!r.sp || permSpec18(x, String(r.sp))) && (!r.tapped || x.tapped)).map((x) => val(x.obj, x));
      return r.how === 'sum' ? vs.reduce((a, b) => a + b, 0) : Math.max(0, ...vs);
    }
    case 'cmdMv': return Math.max(0, ...[...me.commandZone, ...state.battlefield.filter((x) => x.obj.owner === player && x.obj.isCommander).map((x) => x.obj)].map(cmcOf));
    case 'oppMost': return Math.max(0, ...opponents(state, player).map((q) => state.battlefield.filter((x) => x.controller === q.id && permSpec18(x, String(r.sp))).length));
    case 'sameType': {
      const n = new Map<string, number>();
      for (const x of mine.filter((y) => isCreature(y.obj))) for (const t of new Set((frontTl28(x.obj).split(' — ')[1] ?? '').split(' ').filter(Boolean))) n.set(t, (n.get(t) ?? 0) + 1);
      return Math.max(0, ...n.values());
    }
    case 'castNotHand': return log28(state).ev.filter((e) => e.e === 'cast' && e.p === player && e.f !== 'hand').length;
    case 'who': return state.players.filter((q) => !q.lost && (!r.opp || q.id !== player)).filter((q) => {
      if (r.w === 'lost') return s[`ll18:${q.id}`] === state.turn;
      if (r.w === 'hand') return r.up ? q.hand.length >= Number(r.n) : q.hand.length <= Number(r.n);
      if (r.w === 'dmg') return log28(state).ev.some((e) => e.e === 'dmg' && e.to === undefined && e.q === q.id);
      if (r.w === 'disc') return log28(state).ev.some((e) => e.e === 'discard' && e.p === q.id);
      const n = (p: PlayerId) => state.battlefield.filter((x) => x.controller === p && permSpec18(x, String(r.sp))).length;
      return r.w === 'more' ? n(q.id) > n(player) : n(q.id) < n(player);
    }).length;
    case 'lastMv': { const e = [...log28(state).ev].reverse().find((y) => y.e === r.e && (r.e === 'mill' || y.p === player)); return e?.c ? cmcOf(fake(e)) : 0; }
    case 'exGy': return [...me.exile, ...(r.ex ? [] : me.graveyard)].filter((o) => !r.sp || castSpec16(o, String(r.sp))).length;
    case 'names28': return new Set(mine.filter((x) => permSpec18(x, String(r.sp))).map((x) => x.obj.card.name)).size;
    case 'ctrPerms': return mine.filter((x) => ctrOn(x, String(r.ctr)) > 0).length;
    case 'ctrSum': return mine.filter((x) => !r.sp || permSpec18(x, String(r.sp))).reduce((n, x) => n + ctrOn(x, r.ctr as string | undefined), 0);
    case 'party': {
      const roles = ['Cleric', 'Rogue', 'Warrior', 'Wizard'];
      const cs = mine.filter((x) => isCreature(x.obj)).map((x) => roles.filter((t) => hasSubtype(x.obj, t))).filter((t) => t.length);
      const used = new Map<string, number>();
      const fit = (i: number, seen: Set<string>): boolean => cs[i].some((t) => { if (seen.has(t)) return false; seen.add(t); const o = used.get(t); if (o === undefined || fit(o, seen)) { used.set(t, i); return true; } return false; });
      return cs.filter((_c, i) => fit(i, new Set())).length;
    }
    case 'atkYou': { const p = r.them ? thp28() ?? item28('player') ?? player : player; return state.attacks.filter((a) => a.defender === p).length; }
    case 'colSelf': { const x = source && findPerm(state, source.id); const o = x?.attachedTo !== undefined ? findPerm(state, x.attachedTo)?.obj : x ? source : lastSubject28(state, source) ?? source; return o ? colorsOf(o).length : 0; }
    case 'colSubj': { const o = lastSubject28(state, source); return o ? colorsOf(o).length : 0; }
    case 'colAmong': return new Set(mine.filter((x) => !r.sp || permSpec18(x, String(r.sp))).flatMap((x) => colorsOf(x.obj))).size;
    case 'domainN': return domain(state, player);
    case 'gyTypesAll': return new Set(state.players.filter((q) => !r.opp || q.id !== player).flatMap((q) => q.graveyard).flatMap((o) => frontTl28(o).split(' — ')[0].split(' ').filter((t) => /^(?:Artifact|Battle|Creature|Enchantment|Instant|Kindred|Land|Planeswalker|Sorcery)$/.test(t)))).size;
    case 'gyCr': return state.players.filter((q) => !r.opp || q.id !== player).flatMap((q) => q.graveyard).filter((o) => frontTl28(o).includes('Creature')).length;
    case 'oppHands': return opponents(state, player).reduce((n, q) => n + q.hand.length, 0);
    case 'devoured': return Number(source?.x11?.devN28 ?? 0);
    case 'wayStat': {
      const it = item28();
      const es = log28(state).ev.filter((e) => e.e === r.e && !!e.c && (r.last ? e.p === player : e.i === it) && (r.e !== 'leave' || e.f === 'graveyard'));
      const v = (e: Ev) => (r.s === 'mana value' ? cmcOf(fake(e)) : Number((r.s === 'power' ? e.pw ?? e.c!.power : e.th ?? e.c!.toughness) ?? 0) || 0);
      return r.last ? (es.length ? v(es[es.length - 1]) : 0) : r.max ? Math.max(0, ...es.map(v)) : es.reduce((n, e) => n + v(e), 0);
    }
    case 'castMax': return Math.max(0, ...log28(state).ev.filter((e) => e.e === 'cast' && e.p === player && e.c && specOk(e, r.sp as string | undefined)).map((e) => cmcOf(fake(e))));
    case 'devN': return devotion28(state, player, String(r.c));
    case 'hitters': return new Set(log28(state).ev.filter((e) => e.e === 'dmg' && e.f === 'combat' && e.p === player && e.to === undefined).map((e) => e.o)).size;
    case 'subjCtl': { const o = hostOf(state, source && findPerm(state, source.id)) ?? lastSubject28(state, source); const y = o && findPerm(state, o.id); const q = y?.controller ?? o?.owner; if (q === undefined) return 0; const p = state.players[q]; return r.w === 'hand' ? p.hand.length : r.w === 'gy' ? p.graveyard.filter((c) => !r.sp || castSpec16(c, String(r.sp))).length : state.battlefield.filter((z) => z.controller === q && permSpec18(z, String(r.sp))).length; }
    case 'oppHandMax': return Math.max(0, ...opponents(state, player).map((q) => q.hand.length));
    case 'subjCtrs': { const o = lastSubject28(state, source); const y = o && findPerm(state, o.id); return y ? ctrOn(y) : Object.values(lastSeen(state, o)?.cs ?? {}).reduce((n, v) => n + Math.max(0, v), 0); }
    case 'ctrKinds': { const ks = new Set<string>(); for (const x of mine) { if ((x.counters ?? 0) > 0) ks.add('+'); if ((x.counters ?? 0) < 0) ks.add('-'); if (chargeOf(x.obj)) ks.add('charge'); if ((x.loyalty ?? 0) > 0) ks.add('loyalty'); for (const [k, v] of Object.entries(x.named ?? {})) if (v > 0) ks.add(k); } return ks.size; }
    case 'kwAll': return state.battlefield.filter((x) => isCreature(x.obj) && !(r.other && x.obj.id === source?.id) && hasKw(x.obj, r.kw as never)).length;
    case 'subjSum': { const o = lastSubject28(state, source); const y = o && findPerm(state, o.id); return y ? Math.max(0, power(y) + toughness(y)) : o ? Math.max(0, ptOf(state, o, 'power') + ptOf(state, o, 'toughness')) : 0; }
    case 'gyTxt': return me.graveyard.filter((o) => /\b(?:[a-z]+)?cycling\b/i.test(o.card.oracleText ?? '')).length;
    case 'nmN': return mine.filter((x) => isLand(x.obj) && x.obj.card.name === r.name).length;
    case 'gyNm': return state.players.flatMap((q) => q.graveyard).filter((o) => o.card.name === source?.card.name).length;
    case 'gy7': return state.players.filter((q) => q.graveyard.length >= 7).length;
    case 'gyDiff': return new Set(me.graveyard.filter((o) => castSpec16(o, 'nonland')).map((o) => (r.w === 'cost' ? o.card.faces?.[0]?.manaCost ?? o.card.manaCost : cmcOf(o)))).size;
    case 'topLife': return Math.max(...state.players.filter((q) => !q.lost).map((q) => q.life));
    default: return 0;
  }
}
