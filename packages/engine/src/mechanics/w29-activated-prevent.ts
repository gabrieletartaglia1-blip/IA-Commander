/**
 * Ondata 29: scudi di questo turno contro il danno: prevenirlo (tutto, metà, tutto meno 1), spostarlo su
 * un altro bersaglio, una sola volta o i prossimi N. La fonte può essere scelta quando l'abilità si risolve.
 *
 * I bersagli della frase diventano effetti `tgt29`, che li ricordano in ordine; `shield29` li usa.
 */
import { filterFrom, filterSpec, spec16Ok } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { askOpt10, bag, castSpec16, dealDamage, destroy, findPerm, host16, isCreature, log, nm, power, specMatches, st11 } from '../game.ts';
import type { CardObject, GameState, PlayerId, TargetRef } from '../types.ts';
import { X_N } from '../text.ts';
import { prev31 } from './w31-statics1-lib.ts';
import { c9, defineEffect, defineSentence29 } from './w29-reg-activated.ts';

/** Ricorda un bersaglio per gli effetti che seguono (n = 0: comincia una lista nuova). */
defineEffect({
  id: 'tgt29',
  resolve: ({ source, target, e }) => {
    const b = bag(source);
    b.t29 = [...(e.n === 0 ? [] : ((b.t29 ?? []) as (TargetRef | null)[])), target ?? null];
    return true;
  },
});
export const targets29 = (source: CardObject): (TargetRef | null)[] => (source.x11?.t29 ?? []) as (TargetRef | null)[];
/** I `tgt29` per queste descrizioni di bersaglio, in ordine. */
export function tgt29(fs: string[]): Effect[] | undefined {
  const out: Effect[] = [];
  for (const f of fs) {
    const t = f === 'any target' ? 'any' : /^target (?:player|opponent)$/.test(f) ? f.slice(7) : f.startsWith('another target ') ? filterFrom(`another ${f.slice(15)}`) : f.startsWith('target ') ? filterFrom(f.slice(7)) : undefined;
    if (!t) return undefined;
    out.push(c9('tgt29', { n: out.length ? 1 : 0, target: t, m: 9 } as never));
  }
  return out;
}

export type By = { k: 'any' } | { k: 'id'; id: number } | { k: 't'; i: number } | { k: 'spec'; sp: string } | { k: 'self' } | { k: 'choose'; sp?: string; w?: string } | { k: 'none' } | { k: 'f30'; f: string };
export type To = { k: 'any' } | { k: 'you' } | { k: 'self' } | { k: 'youSelf' } | { k: 'host' } | { k: 't'; i: number } | { k: 'spec'; sp: string } | { k: 'opp' } | { k: 'allCr' } | { k: 'mine30' };
export interface Shield {
  by: By; to: To; combat?: boolean;
  /** Quanto resta da fermare (assente = tutto). */
  n?: number;
  once?: boolean;
  act: 'prevent' | 'half' | 'but1' | 'redir' | 'srcCtl' | 'srcSelf' | 'destroy';
  dest?: 'self' | 'you' | { t: number };
  /** Ondata 30: cosa succede quando previene (un effetto `ctx30`): riceve la quantità e la fonte. */
  then30?: string;
}
/** Ondata 30: `nt` = vale fino al prossimo turno di chi l'ha creato; `then30` = cosa succede col danno fermato (`AFTER30`). */
export const AFTER30: ((state: GameState, s: Live, n: number, source: CardObject) => void)[] = [];
export type Live = Shield & { nt?: boolean; then30?: string; turn: number; ctl: PlayerId; self: number; ts: (TargetRef | null)[]; ch?: string };

/** Ondata 30: fonti descritte da una funzione. */
export const FONTI30 = new Map<string, (state: GameState, source: CardObject, ctl: PlayerId) => boolean>();
let THEN30: ((state: GameState, code: string, ctl: PlayerId, source: CardObject, n: number) => void) | undefined;
export const onPrevent30 = (f: typeof THEN30): void => { THEN30 = f; };
/** Applica gli scudi al danno `n`: ritorna quanto ne resta da infliggere al bersaglio di partenza. */
export function shields29(state: GameState, source: CardObject, target: TargetRef, n: number, combat: boolean, np: boolean, deathtouch: boolean): number {
  const all = st11(state).sh29 as Live[] | undefined;
  if (!all?.length) return n;
  const live = all.filter((s) => (s.turn === state.turn || (s.nt && state.active !== s.ctl)) && (s.n === undefined || s.n > 0));
  st11(state).sh29 = live;
  for (const s of [...live]) {
    if (n <= 0) return 0;
    if (s.combat && !combat) continue;
    if (np && (s.act === 'prevent' || s.act === 'half' || s.act === 'but1')) continue;
    const id = target.kind === 'perm' ? target.id : -1;
    const tp = target.kind === 'perm' ? findPerm(state, target.id) : undefined;
    const to = s.to;
    const okTo = to.k === 'any' ? true : to.k === 'you' ? target.kind === 'player' && target.id === s.ctl : to.k === 'self' ? id === s.self : to.k === 'youSelf' ? id === s.self || (target.kind === 'player' && target.id === s.ctl)
      : to.k === 'host' ? id === findPerm(state, s.self)?.attachedTo : to.k === 't' ? !!s.ts[to.i] && s.ts[to.i]!.kind === target.kind && s.ts[to.i]!.id === target.id : to.k === 'opp' ? target.kind === 'player' && target.id !== s.ctl
        : to.k === 'mine30' ? (target.kind === 'player' ? target.id === s.ctl : tp?.controller === s.ctl)
        : to.k === 'allCr' ? target.kind === 'player' || (!!tp && isCreature(tp.obj)) : !!tp && specMatches(tp, filterSpec(to.sp), s.ctl, findPerm(state, s.self)?.obj);
    if (!okTo) continue;
    const by = s.by;
    const okBy = by.k === 'any' ? true : by.k === 'id' ? source.id === by.id : by.k === 'self' ? source.id === s.self : by.k === 't' ? tgtSrc(state, s.ts[by.i]) === source.id : by.k === 'spec' ? castSpec16(source, by.sp) : by.k === 'f30' ? !!FONTI30.get(by.f)?.(state, source, s.ctl) : false;
    if (!okBy) continue;
    const k = Math.min(n, s.n ?? n);
    if (s.n !== undefined) s.n -= k;
    if (s.once) s.n = 0;
    st11(state).prevN29 = { t: state.turn, n: k };
    if (s.then30) for (const f of AFTER30) f(state, s, k, source);
    if (s.act === 'prevent' || s.act === 'half' || s.act === 'but1') prev31(state, source, target, s.act === 'prevent' ? k : s.act === 'half' ? Math.floor(n / 2) : n - 1);
    if (s.act === 'prevent') { log(state, `Vengono prevenuti ${k} danni di ${nm(state, source)}.`); n -= k; if (s.then30) THEN30?.(state, s.then30, s.ctl, source, k); continue; }
    if (s.act === 'half') { const h = Math.floor(n / 2); log(state, `Vengono prevenuti ${h} danni di ${nm(state, source)}.`); n -= h; continue; }
    if (s.act === 'but1') { log(state, `Vengono prevenuti ${n - 1} danni di ${nm(state, source)}.`); n = 1; continue; }
    if (s.act === 'destroy') { if (tp) { log(state, `${nm(state, tp.obj)} viene distrutta al posto del danno.`); destroy(state, tp); } return 0; }
    const sc = findPerm(state, source.id)?.controller ?? state.stack.find((i) => i.source.id === source.id)?.controller ?? source.owner;
    const d: TargetRef | null | undefined = s.act === 'srcCtl' ? { kind: 'player', id: sc } : s.act === 'srcSelf' ? { kind: 'perm', id: source.id } : s.dest === 'self' ? { kind: 'perm', id: s.self } : s.dest === 'you' ? { kind: 'player', id: s.ctl } : s.dest ? s.ts[s.dest.t] : undefined;
    // Un bersaglio che non c'è più: il danno resta dov'era.
    if (!d || (d.kind === 'perm' && !findPerm(state, d.id)) || (d.kind === 'player' && state.players[d.id].lost)) continue;
    if (d.kind === target.kind && d.id === target.id) continue;
    log(state, `${k} danni di ${nm(state, source)} vengono spostati.`);
    dealDamage(state, source, d, k, deathtouch);
    n -= k;
  }
  return Math.max(0, n);
}
const tgtSrc = (state: GameState, t: TargetRef | null | undefined): number | undefined => (!t ? undefined : t.kind === 'stack' ? state.stack.find((i) => i.id === t.id)?.source.id : t.id);

defineEffect({
  id: 'shield29',
  resolve: ({ state, player, source, e }) => {
    const sh = JSON.parse(String(e.s)) as Shield;
    const x = findPerm(state, source.id);
    if (sh.n === X_N) sh.n = Math.max(0, e.n ?? 0);
    const live: Live = { ...sh, turn: state.turn, ctl: player, self: source.id, ts: [...targets29(source)] };
    if (sh.to.k === 'host') { const h = host16(state, source)?.obj.id ?? (source.x11?.att29 as number | undefined); if (h === undefined) return true; live.to = { k: 't', i: live.ts.length }; live.ts.push({ kind: 'perm', id: h }); }
    if (sh.by.k === 'spec' && sh.by.sp === 'chtype29') { if (!x?.chosenType) return true; live.by = { k: 'spec', sp: x.chosenType }; }
    if (sh.by.k !== 'choose') { (st11(state).sh29 ??= [] as Live[]).push(live as never); log(state, `${source.card.name}: scudo contro il danno fino a fine turno.`, player); return true; }
    const { sp, w } = sh.by;
    const col = x?.chosenColor ?? source.x11?.chc29;
    const NAMES: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
    const spec = sp === 'chcolor29' ? NAMES[String(col)] ?? 'nessuno' : sp;
    const objs: CardObject[] = [...state.battlefield.map((y) => y.obj), ...state.stack.map((it) => it.source)].filter((o, i, a) => a.indexOf(o) === i && (!spec || castSpec16(o, spec)) && (w !== 'creature' || !!findPerm(state, o.id)) && (w !== 'unblocked' || (state.attacks.some((a) => a.attacker === o.id) && state.step === 'block' && !state.blocks.some((b) => b.attacker === o.id))));
    if (!objs.length) return true;
    const val = (o: CardObject) => { const y = findPerm(state, o.id); const st = state.stack.find((i) => i.source === o); const ctl = y?.controller ?? st?.controller; return ctl === player ? -1 : st ? 20 : y && isCreature(y.obj) ? power(y) + (state.attacks.some((a) => a.attacker === o.id && a.defender === player) ? 30 : 0) : 0; };
    bag(source).sh29 = live;
    const ai = objs.map((o, i) => [i, val(o)] as const).sort((a, b) => b[1] - a[1])[0][0];
    askOpt10(state, player, source, { why: 'shield29', options: objs.map((o) => nm(state, o)), min: 1, max: 1, ai: [ai], ids: objs.map((o) => o.id) }, 'quale fonte di danno?');
    return true;
  },
  pick: ({ state, player, src, picks, ids }) => {
    const live = src?.x11?.sh29 as Live | undefined;
    if (!src || !live) return true;
    delete src.x11!.sh29;
    const id = ids[picks[0] ?? 0];
    (st11(state).sh29 ??= [] as Live[]).push({ ...live, by: { k: 'id', id } } as never);
    log(state, `${src.card.name}: scudo contro il danno della fonte scelta.`, player);
    return true;
  },
});

const COLW = '(white|blue|black|red|green|colorless|artifact)';
function readBy(s: string, ts: string[]): By | undefined {
  let m: RegExpExecArray | null;
  if (s === '~') return { k: 'self' };
  if ((m = new RegExp(`^an? (?:${COLW} )?source of your choice$`).exec(s))) return { k: 'choose', ...(m[1] && { sp: m[1] }) };
  if (s === 'a source of your choice of the chosen color') return { k: 'choose', sp: 'chcolor29' };
  if (s === 'a creature of the chosen type') return { k: 'spec', sp: 'chtype29' };
  if ((m = /^a creature of your choice(?: with (shadow|flying))?$/.exec(s))) return { k: 'choose', w: 'creature', sp: m[1] ? `creature with ${m[1]}` : 'creature' };
  if (s === 'an unblocked creature of your choice') return { k: 'choose', w: 'unblocked', sp: 'creature' };
  if (s === 'an instant or sorcery spell') return { k: 'spec', sp: 'instant or sorcery' };
  if (/^target /.test(s)) { ts.push(s); return { k: 't', i: ts.length - 1 }; }
  if ((m = /^([a-z]+) creatures and ([a-z]+) creatures$/.exec(s)) && spec16Ok(m[1]) && spec16Ok(m[2])) return { k: 'spec', sp: `${m[1]} creature or ${m[2]} creature` };
  return undefined;
}
function readTo(s: string, ts: string[]): To | undefined {
  if (s === 'you') return { k: 'you' };
  if (s === '~') return { k: 'self' };
  if (s === '~ and/or you') return { k: 'youSelf' };
  if (s === 'an opponent') return { k: 'opp' };
  if (s === 'enchanted creature' || s === 'equipped creature') return { k: 'host' };
  if (s === 'each creature and each player') return { k: 'allCr' };
  if (/^target |^any target$/.test(s)) { ts.push(s); return { k: 't', i: ts.length - 1 }; }
  const g = /^each (creature.*)$/.exec(s)?.[1];
  if (g && filterSpec(g)) return { k: 'spec', sp: g };
  return undefined;
}
defineSentence29((s0) => {
  let m: RegExpExecArray | null;
  const ts: string[] = [];
  const done = (sh: Shield, n?: number): Effect[] | undefined => {
    const t = tgt29(ts);
    return t && [...(ts.length ? t : [c9('tgt0x29')]), c9('shield29', { s: JSON.stringify(sh), ...(n !== undefined && { n }) } as never)];
  };
  const s = s0.replace(/^All damage that would be dealt to (.+?) this turn by (.+?) is dealt to ~ instead$/, 'All damage that would be dealt to $1 by $2 this turn is dealt to ~ instead');
  const dest = (d: string): Shield['dest'] | undefined => (d === '~' ? 'self' : d === 'you' ? 'you' : /^(?:any target|(?:another )?target .+)$/.test(d) && !/opponent's choice/.test(d) ? (ts.push(d), { t: ts.length - 1 }) : undefined);
  // "The next time X would deal damage to Y this turn, …".
  if ((m = /^The next time (.+?) would deal (combat )?damage(?: to (.+?))? this turn, (.+)$/.exec(s)) || (m = /^The next time ()(combat )?damage would be dealt to (.+?) this turn, (.+)$/.exec(s))) {
    const by = m[1] ? readBy(m[1], ts) : { k: 'any' as const };
    const to = m[3] ? readTo(m[3], ts) : { k: 'any' as const };
    if (!by || !to) return undefined;
    const base = { by, to, once: true, ...(m[2] && { combat: true }) };
    const r = m[4];
    let k: RegExpExecArray | null;
    if (r === 'prevent that damage') return done({ ...base, act: 'prevent' });
    if (r === 'prevent half that damage, rounded down') return done({ ...base, act: 'half' });
    if (r === 'prevent all but 1 of that damage') return done({ ...base, act: 'but1' });
    if (r === 'that spell deals that damage to its controller instead') return done({ ...base, act: 'srcCtl' });
    if (r === 'that creature deals that damage to itself instead') return done({ ...base, act: 'srcSelf' });
    if (r === 'destroy that creature instead') return done({ ...base, act: 'destroy' });
    if ((k = /^(?:that damage is dealt to|that source deals that damage to|it deals that damage to) (.+) instead$/.exec(r))) { const d = dest(k[1]); return d ? done({ ...base, act: 'redir', dest: d }) : undefined; }
    return undefined;
  }
  // "The next N damage that would be dealt to X this turn is dealt to Y instead".
  if ((m = /^The next (\d+|X) damage that would be dealt (?:to (.+?) this turn|this turn to (.+?)) is dealt to (.+) instead$/.exec(s))) {
    const to = readTo(m[2] ?? m[3], ts);
    const d = to && dest(m[4]);
    return to && d ? done({ by: { k: 'any' }, to, n: m[1] === 'X' ? X_N : Number(m[1]), act: 'redir', dest: d }, m[1] === 'X' ? X_N : undefined) : undefined;
  }
  if ((m = /^All (combat )?damage that would be dealt to (.+?)(?: by (.+?))? this turn(?: by (.+?))? is dealt to (.+) instead$/.exec(s))) {
    const to = readTo(m[2], ts);
    const b = m[3] ?? m[4];
    const by = !b ? { k: 'any' as const } : b === 'unblocked creatures' ? { k: 'spec' as const, sp: 'unblocked creature' } : readBy(b, ts);
    const d = to && by && dest(m[5]);
    return to && by && d ? done({ by, to, act: 'redir', dest: d, ...(m[1] && { combat: true }) }) : undefined;
  }
  // Prevenire tutto quello che una fonte scelta farebbe.
  if ((m = /^Prevent all (combat )?damage (?:that )?(.+?) would deal(?: to (you|.+?))? this turn$/.exec(s)) || (m = /^Prevent all (combat )?damage that would be dealt by (.+?)(?: to (you|.+?))? this turn$/.exec(s))) {
    const by = readBy(m[2], ts);
    const to = m[3] ? readTo(m[3], ts) : { k: 'any' as const };
    return by && to ? done({ by, to, act: 'prevent', ...(m[1] && { combat: true }) }) : undefined;
  }
  if ((m = /^Prevent all (combat )?damage that would be dealt (?:to (.+?) this turn|this turn to (.+?)) by (.+?)$/.exec(s)) || (m = /^Prevent all (combat )?damage that would be dealt to (.+?)() by (.+?) this turn$/.exec(s))) {
    const by = readBy(m[4], ts);
    const to = readTo(m[2] ?? m[3], ts);
    return by && to ? done({ by, to, act: 'prevent', ...(m[1] && { combat: true }) }) : undefined;
  }
  // Prevenire i prossimi N.
  if ((m = /^Prevent the next (\d+|X) (combat )?damage that would be dealt to (.+?) this turn$/.exec(s))) {
    const to = readTo(m[3], ts);
    if (!to) return undefined;
    const n = m[1] === 'X' ? X_N : Number(m[1]);
    // "each creature": N per ciascuna, non N in tutto.
    if (to.k === 'spec' || to.k === 'allCr') return m[1] === 'X' ? undefined : [c9('shEach29', { n, s: JSON.stringify(to), m: m[2] ? 1 : 0 } as never)];
    return done({ by: { k: 'any' }, to, n, act: 'prevent', ...(m[2] && { combat: true }) }, m[1] === 'X' ? X_N : undefined);
  }
  if ((m = /^Prevent the next (\d+) damage that would be dealt by (~|target .+?) this turn$/.exec(s))) {
    const by = readBy(m[2], ts);
    return by ? done({ by, to: { k: 'any' }, n: Number(m[1]), act: 'prevent' }) : undefined;
  }
  return undefined;
});
defineEffect({ id: 'tgt0x29', resolve: ({ source }) => { bag(source).t29 = []; return true; } });
defineEffect({
  id: 'shEach29',
  resolve: ({ state, player, source, e }) => {
    const to = JSON.parse(String(e.s)) as To;
    const add = (t: TargetRef) => (st11(state).sh29 ??= [] as Live[]).push({ by: { k: 'any' }, to: { k: 't', i: 0 }, n: e.n, act: 'prevent', ...(e.m && { combat: true }), turn: state.turn, ctl: player, self: source.id, ts: [t] } as never);
    if (to.k === 'allCr') for (const p of state.players) add({ kind: 'player', id: p.id });
    for (const x of state.battlefield) if (to.k === 'allCr' ? isCreature(x.obj) : to.k === 'spec' && specMatches(x, filterSpec(to.sp), player, source)) add({ kind: 'perm', id: x.obj.id });
    log(state, `${source.card.name}: i prossimi ${e.n} danni a ciascuno vengono prevenuti.`, player);
    return true;
  },
});
