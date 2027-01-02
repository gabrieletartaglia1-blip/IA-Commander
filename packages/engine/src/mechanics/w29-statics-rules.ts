/**
 * Ondata 29, area "statics": sostituzioni degli eventi scritte in forma generale.
 *
 * - danno: "If FONTE would deal N damage to BERSAGLIO, …" (di più, di meno, prevenuto, dirottato, "prevent that damage and …");
 * - pedine: "those tokens plus …", "that many … are created instead";
 * - segnalini: "that many plus one …", "twice that many …";
 * - pescate: "If … would draw a card, instead …";
 * - inneschi: "that ability triggers an additional time", "don't cause abilities to trigger";
 * - carte che andrebbero al cimitero: in esilio invece.
 * Le parti "e poi fai X" sono effetti normali, con X = la quantità dell'evento.
 */
import { cond18, effectNeedsTarget, list27, parseEffects, spec16Ok, withX } from '../abilities.ts';
import type { CardScript, Effect } from '../abilities.ts';
import {
  askOpt10, bag, castSpec16, dealDamage, evalFor29, findPerm, gate9Open, isCreature, isLand, isType, log, nm, opponents, pushStack, power, removePermanent, resolveEffects, st11, x11Perms, actor28,
} from '../game.ts';
import { notePerm } from './turn-log.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { defineEffect, defineLine, defineRewrite } from './w29-reg-statics.ts';
import { rules28 } from './restrict.ts';
import { tokens30 } from './w30-statics-more.ts';
import { gyOk31, prev31, tokens31 } from './w31-statics1-lib.ts';
import { noCounter30 } from './w30-statics-rules.ts';
import { type Cnt29, count29, desc29, type G29, group29, inGroup29 } from './w29-statics.ts';

const N: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const num = (w: string) => N[w] ?? Number(w);
/** Effetti senza bersagli scritti con "that many/that much": X = la quantità. */
export function then29(t0: string): Effect[] | undefined {
  const t = t0.trim().replace(/\.$/, '');
  const e = parseEffects(`${t[0].toUpperCase()}${t.slice(1)}.`);
  return e && !e.some(effectNeedsTarget) ? e : undefined;
}
export const run29 = (state: GameState, who: PlayerId, src: CardObject, effects: Effect[], n = 0) => resolveEffects(state, who, src, withX(effects, n), []);
const amt = (s: string) => s.replace(/\bthat (?:many|much)\b/g, 'X').replace(/^(.*?)\b(put|create|exile) an? (.+?)( from your graveyard)? for each 1 damage prevented this way/, (_x, a, v, w, g) => `${a}${v} X ${w.replace(/^((?:\d+\/\d+ [a-zA-Z ]*?)?)(token|card|\+1\/\+1 counter|-1\/-1 counter)\b/, '$1$2s').replace(/\btoken\b(?=\b| )/, 'tokens')}${g ?? ''}`).replace(/ equal to the damage prevented this way/, '');

// ---------------------------------------------------------------------------------------------
// Danno
// ---------------------------------------------------------------------------------------------

interface Src29 { who?: 'you' | 'opp'; sp?: string; other?: boolean; self?: boolean; host?: boolean; spell?: boolean; perm?: boolean; ent?: boolean; ct?: boolean; ctr?: boolean }
interface Dmg29 {
  src: Src29[];
  to: 'any' | 'you' | 'opp' | 'oppSide' | 'mySide' | 'player' | 'ep' | 'perm';
  toG?: G29[];
  /** Il bersaglio è te oppure uno di questi permanenti. */
  me?: boolean;
  min?: number;
  max?: number;
  lt?: 'power';
  when?: 'combat' | 'noncombat';
  op: 'mult' | 'plus' | 'minus' | 'half' | 'set' | 'prev' | 'butOne' | 'all' | 'halfUp' | 'redir';
  n?: number;
  cnt?: Cnt29;
  /** Non è prevenzione: sostituzione (vale anche se il danno non si può prevenire). */
  rep?: boolean;
  then?: Effect[];
  /** Chi fa la cosa: il controllore della regola, della fonte, o chi subisce. */
  by?: 'src' | 'victim';
  /** L'effetto è un innesco ("When damage is prevented this way, …"). */
  trig?: boolean;
  dest?: 'self' | 'host' | 'srcCtl' | 'hostCtl';
  /** "~" negli effetti è chi subirebbe il danno. */
  vic?: boolean;
  c?: string;
}

function src29(s0: string): Src29 | undefined {
  let s = s0.trim();
  const o: Src29 = {};
  if (s === '~') return { self: true };
  if (/^(?:enchanted|equipped) creature$/.test(s)) return { host: true };
  if (/^another /.test(s)) o.other = true;
  s = s.replace(/^(?:an?|another|any) /, '');
  if (/ you control\b/.test(s)) { o.who = 'you'; s = s.replace(/ you control\b/, ''); } else if (/ an opponent controls\b| you don't control\b/.test(s)) { o.who = 'opp'; s = s.replace(/ an opponent controls\b| you don't control\b/, ''); }
  if (/ that entered this turn$/.test(s)) { o.ent = true; s = s.replace(/ that entered this turn$/, ''); }
  if (/ with counters on them$/.test(s)) { o.ctr = true; s = s.replace(/ with counters on them$/, ''); }
  if (/ of the chosen type$/.test(s)) { o.ct = true; s = s.replace(/ of the chosen type$/, ''); }
  if (/ spells?$|^spells?$/.test(s)) { o.spell = true; s = s.replace(/ ?spells?$/, ''); } else if (/^(?:creature|artifact|enchantment|land|permanent|planeswalker)s?$| (?:creature|planeswalker)s?$|^[A-Z][a-z]+ creatures?$/.test(s) && !/source/.test(s)) o.perm = true;
  s = s.replace(/ ?sources?$/, '').trim();
  if (!s) return o;
  const d = desc29(s) ?? (/^(?:(?:white|blue|black|red|green) )?(?:instant|sorcery|instant or sorcery|instant and sorcery)$/.test(s) ? s.replace(' and ', ' or ').replace(/^((?:white|blue|black|red|green) )instant or sorcery$/, '$1instant or $1sorcery') : undefined);
  if (d === undefined || !spec16Ok(d)) return undefined;
  o.sp = d;
  return o;
}
const srcs29 = (s: string): Src29[] | undefined => {
  const one = src29(s);
  if (one) return [one];
  const p = s.split(/ or (?=an? |another )/).map(src29);
  return p.length > 1 && p.every(Boolean) ? (p as Src29[]) : undefined;
};
function to29(s0: string): Pick<Dmg29, 'to' | 'toG' | 'me'> | undefined {
  const s = s0.trim();
  const T: Record<string, Dmg29['to']> = { 'a permanent or player': 'any', 'a player or permanent': 'any', 'an opponent or a permanent an opponent controls': 'oppSide', 'an opponent': 'opp', 'your opponents': 'opp', you: 'you', 'a player': 'player', 'you or a permanent you control': 'mySide', 'you and permanents you control': 'mySide', 'enchanted player': 'ep' };
  if (T[s]) return { to: T[s] };
  let m: RegExpExecArray | null;
  let me = false;
  let r = s;
  if ((m = /^you (?:or|and\/or|and) (.+)$/.exec(r))) { me = true; r = m[1]; }
  r = r.replace(/^(?:an?|one or more) /, '').replace(/^another /, 'other ');
  if (r === '~') return { to: 'perm', toG: [{ k: 'self' }], ...(me && { me }) };
  const g = group29(r.replace(/^other /, 'Other '));
  return g && !g.some((x) => x.k === 'you') ? { to: 'perm', toG: g, ...(me && { me }) } : undefined;
}
/** Cosa succede al danno prevenuto o sostituito. */
function after29(t0: string): Pick<Dmg29, 'then' | 'by' | 'trig' | 'vic'> | undefined {
  let t = t0.trim().replace(/\.$/, '');
  if (!t) return {};
  let m: RegExpExecArray | null;
  if ((m = /^When (?:damage is|one or more damage is) prevented this way, (.+)$/.exec(t))) {
    const e = parseEffects(`${m[1][0].toUpperCase()}${m[1].slice(1)}.`.replace(/\bthat much damage\b/, 'X damage').replace(/^~ deals X damage to any other target/, '~ deals X damage to any target'));
    return e ? { then: e, trig: true } : undefined;
  }
  let by: Dmg29['by'];
  if ((m = /^[Tt]he source's controller (draws|mills|loses) (.+)$/.exec(t))) { by = 'src'; t = `${m[1].slice(0, -1).replace(/^los$/, 'lose')} ${m[2].replace(/^cards equal to the damage prevented this way$/, 'X cards')}`; }
  t = amt(t.replace(/^you may /, '')).replace(/^gain life$/, 'you gain X life').replace(/^You gain life equal to the damage prevented this way$/, 'you gain X life').replace(/^You gain life$/, 'you gain X life').replace(/\btwice X cards\b/, '2X cards').replace(/(-1\/-1|\+1\/\+1|[a-z]+) counters? on it\b/, '$1 counters on ~');
  let vic = false;
  if (/ counters on that creature$/.test(t)) { vic = true; t = t.replace(/that creature$/, '~'); }
  if (/\b2X\b|\bthat player\b|\bthat creature\b/.test(t)) return undefined;
  const e = then29(t);
  return e ? { then: e, ...(by && { by }), ...(vic && { vic }) } : undefined;
}
const CARDX = /^mill twice that many cards$/;

/** Una riga sul danno, o undefined. */
export function dmgLine29(l: string): Dmg29[] | undefined {
  let m: RegExpExecArray | null;
  let c: string | undefined;
  let s = l;
  if ((m = /^As long as ([^,]+), (.+)$/.exec(s))) { c = cond18(m[1]); if (!c) return undefined; s = `${m[2][0].toUpperCase()}${m[2].slice(1)}`; } else if ((m = /^During your turn, (.+)$/.exec(s))) { c = 'myTurn18'; s = `${m[1][0].toUpperCase()}${m[1].slice(1)}`; }
  const C = c ? { c } : {};
  // "Double all damage that creatures you control would deal."
  if ((m = /^Double all damage that (.+?) would deal$/.exec(s))) { const src = srcs29(m[1]); return src ? [{ src, to: 'any', op: 'mult', n: 2, rep: true, ...C }] : undefined; }
  // Dirottato: "All damage that would be dealt to you is dealt to ~ instead."
  if ((m = /^All (combat )?damage that would be dealt to (.+?)(?: by ([a-z ]+?))? is dealt to (~|enchanted creature|equipped creature|its controller) instead$/.exec(s))) {
    const t = m[2] === 'you and other permanents you control' ? { to: 'perm' as const, me: true, toG: [{ k: 'grp', who: 'you', other: true, sp: 'permanent' } as G29] } : to29(m[2]);
    const src = m[3] ? srcs29(m[3].replace(/s$/, '')) : [{}];
    if (!t || !src) return undefined;
    return [{ src, ...t, op: 'redir', rep: true, dest: m[4] === '~' ? 'self' : m[4] === 'its controller' ? 'hostCtl' : 'host', ...(m[1] && { when: 'combat' }), ...C }];
  }
  // "Prevent all damage that would be dealt to X by Y."
  if ((m = /^[Pp]revent all (combat |noncombat )?damage that would be dealt to (.+?)(?: by (.+))?$/.exec(s))) {
    const t = to29(m[2] === 'you' ? 'you' : m[2]);
    const by = m[3] ? srcs29(m[3].replace(/^instant and sorcery spells$/, 'instant or sorcery spell')) : [{}];
    if (!t || !by || /\btarget\b|this turn/.test(s)) return undefined;
    return [{ src: by, ...t, op: 'all', ...(m[1] && { when: m[1].trim() as 'combat' }), ...C }];
  }
  if ((m = /^[Pp]revent all (combat |noncombat )?damage that would be dealt by (.+)$/.exec(s)) && !/this turn/.test(s)) {
    const src = srcs29(m[2]);
    return src ? [{ src, to: 'any', op: 'all', ...(m[1] && { when: m[1].trim() as 'combat' }), ...C }] : undefined;
  }
  // Chi subisce, senza fonte: "If damage would be dealt to ~, prevent that damage and …".
  let head: { src: Src29[]; to: string; when?: 'combat' | 'noncombat'; min?: number; max?: number; lt?: 'power' } | undefined;
  let rest = '';
  if ((m = /^[Ii]f (combat |noncombat )?damage would be dealt to (.+?), (.+)$/s.exec(s))) { head = { src: [{}], to: m[2], ...(m[1] && { when: m[1].trim() as 'combat' }) }; rest = m[3]; }
  else if ((m = /^[Ii]f (.+?) would be dealt damage, (.+)$/s.exec(s))) { head = { src: [{}], to: m[1] }; rest = m[2]; }
  else if ((m = /^[Ii]f (.+?) would deal (?:(\d+) or (more|less) |an amount of |)(combat |noncombat )?damage( less than ~'s power)? to (.+?), (.+)$/s.exec(s))) {
    const src = srcs29(m[1]);
    if (!src) return undefined;
    head = { src, to: m[6], ...(m[4] && { when: m[4].trim() as 'combat' }), ...(m[3] === 'more' && { min: Number(m[2]) }), ...(m[3] === 'less' && { max: Number(m[2]) }), ...(m[5] && { lt: 'power' as const }) };
    rest = m[7];
  } else if ((m = /^[Ii]f (.+?) would deal (combat |noncombat )?damage, (.+)$/s.exec(s))) { const src = srcs29(m[1]); if (!src) return undefined; head = { src, to: 'a permanent or player', ...(m[2] && { when: m[2].trim() as 'combat' }) }; rest = m[3]; }
  if (!head) return undefined;
  const t = to29(head.to.replace(/^one or more creatures you control$/, 'a creature you control'));
  if (!t) return undefined;
  const { to: _to, ...h } = head;
  void _to;
  const B = { ...h, ...t, ...C } as Omit<Dmg29, 'op'>;
  const r = rest.replace(/ to (?:that (?:permanent or player|player or permanent|player|creature|planeswalker)|you)(?= instead| |\.|$)/, (x) => (/that source deals|it deals/.test(rest) ? '' : x)).replace(/^instead (.+)$/, '$1 instead');
  if ((m = /^(?:it|that source) deals (double|triple|twice) that (?:much )?damage(?: instead)?$/.exec(r))) return [{ ...B, op: 'mult', n: m[1] === 'triple' ? 3 : 2, rep: true }];
  if ((m = /^(?:it|that source) deals that much damage (plus|minus) (\d+)(?: instead)?$/.exec(r))) return [{ ...B, op: m[1] as 'plus', n: Number(m[2]), rep: true }];
  if ((m = /^(?:it|that source) deals that much damage plus an amount of damage equal to (.+?) instead$/.exec(r))) { const k = count29(m[1]); return k ? [{ ...B, op: 'plus', cnt: k, rep: true }] : undefined; }
  if (/^(?:it|that source) deals half that damage, rounded down,?(?: instead)?$/.test(r)) return [{ ...B, op: 'half', rep: true }];
  if ((m = /^(?:it|that source) deals (\d+) damage(?: instead)?$/.exec(r))) return [{ ...B, op: 'set', n: Number(m[1]), rep: true }];
  if (/^that source deals damage equal to ~'s power instead$/.test(rest.replace(/ to that player/, '')) && head.lt) return [{ ...B, op: 'set', cnt: { c: 'selfPow19', mul: 1, plus: 0 }, rep: true }];
  if ((m = /^prevent (\d+|X) of that damage(?:, where X is (.+))?$/.exec(rest)) && (m[1] === 'X') === !!m[2]) { const k = m[2] ? count29(m[2]) : undefined; return m[2] && !k ? undefined : [{ ...B, op: 'prev', ...(k ? { cnt: k } : { n: Number(m[1]) }) }]; }
  if ((m = /^prevent (\d+) damage that spell would deal to that permanent or player$/.exec(rest))) return [{ ...B, op: 'prev', n: Number(m[1]) }];
  if (/^prevent all but 1 of that damage$/.test(rest)) return [{ ...B, op: 'butOne' }];
  if (/^prevent half that damage, rounded up$/.test(rest)) return [{ ...B, op: 'halfUp' }];
  if ((m = /^(?:instead )?prevent that damage(?:\. | and |, then |$)(.*)$/s.exec(rest))) {
    if (CARDX.test(m[1])) { const e = then29('mill X cards'); return e ? [{ ...B, op: 'all', then: [...e, ...e] }] : undefined; }
    const a = after29(m[1]);
    return a ? [{ ...B, op: 'all', ...a }] : undefined;
  }
  // "put that many counters on ~ instead", "that player exiles that many cards … instead".
  if ((m = /^(?:instead )?(.+?)(?: instead)?$/.exec(rest)) && /\binstead\b/.test(rest) && /\bthat many\b/.test(rest)) {
    const v = /^that player (exiles|mills|discards|sacrifices) (.+)$/.exec(m[1]);
    const a = after29(v ? `${v[1].slice(0, -1)} ${v[2].replace(/\btheir library\b/, 'your library')}` : m[1]);
    return a?.then ? [{ ...B, op: 'all', rep: true, ...a, ...(v && { by: 'victim' as const }) }] : undefined;
  }
  return undefined;
}

function srcOk(state: GameState, w: Permanent, o: CardObject, ctl: PlayerId, r: Src29): boolean {
  if (r.self && o.id !== w.obj.id) return false;
  if (r.host && o.id !== w.attachedTo) return false;
  if (r.other && o.id === w.obj.id) return false;
  if (r.who && (r.who === 'you') !== (ctl === w.controller)) return false;
  const x = findPerm(state, o.id);
  if (r.spell && x) return false;
  if (r.perm && !x) return false;
  if (r.ent && x?.enteredTurn !== state.turn) return false;
  if (r.ctr && !(x && ((x.counters ?? 0) !== 0 || Object.values(x.named ?? {}).some((v) => v > 0)))) return false;
  if (r.ct && !(w.chosenType && castSpec16(o, w.chosenType))) return false;
  return !r.sp || castSpec16(o, r.sp);
}
let DEPTH = 0;
/** Il danno che resta dopo le regole di quest'ondata (0 = niente danno). */
export function damage29(state: GameState, source: CardObject, target: TargetRef, n: number, combat: boolean, noPrevent: boolean, deathtouch: boolean, lifelink: PlayerId | undefined): number {
  const ws = x11Perms(state, 'dmg29');
  if (!ws.length || DEPTH > 4) return n;
  const ctl = findPerm(state, source.id)?.controller ?? state.stack.find((s) => s.source.id === source.id)?.controller ?? source.owner;
  const tp = target.kind === 'perm' ? findPerm(state, target.id) : undefined;
  if (target.kind === 'perm' && !tp) return n;
  const vic = tp ? tp.controller : (target.id as PlayerId);
  const hit = (w: Permanent, r: Dmg29): boolean => {
    if (r.when && (r.when === 'combat') !== combat) return false;
    if ((r.min !== undefined && n < r.min) || (r.max !== undefined && n > r.max)) return false;
    if (r.lt && n >= power(w)) return false;
    if (!r.src.some((q) => srcOk(state, w, source, ctl, q))) return false;
    if (r.c && !gate9Open(state, w.controller, r.c, w)) return false;
    if (r.me && !tp && vic === w.controller) return true;
    switch (r.to) {
      case 'any': return true;
      case 'you': return !tp && vic === w.controller;
      case 'opp': return !tp && vic !== w.controller;
      case 'oppSide': return vic !== w.controller;
      case 'mySide': return vic === w.controller;
      case 'player': return !tp;
      case 'ep': return !tp && vic === w.enchantedPlayer;
      case 'perm': return !!tp && !!r.toG?.some((g) => inGroup29(state, w, tp, g));
    }
  };
  // Prima quelle che cambiano la quantità, poi quelle che prevengono o spostano.
  const list = ws.flatMap((w) => rules28<Dmg29>(w, 'dmg29').map((r) => [w, r] as const));
  const late = (r: Dmg29) => (['all', 'redir'].includes(r.op) ? 1 : 0);
  for (const [w, r] of list.sort((a, b) => late(a[1]) - late(b[1]))) {
    if (n <= 0) return 0;
    if (!r.rep && noPrevent) continue;
    if (!state.battlefield.includes(w) || !hit(w, r)) continue;
    const k = r.cnt ? evalFor29(state, w.controller, r.cnt, w.obj) : r.n ?? 0;
    const was = n;
    switch (r.op) {
      case 'mult': n *= k; break;
      case 'plus': n += k; break;
      case 'minus': case 'prev': n = Math.max(0, n - k); break;
      case 'half': n = Math.floor(n / 2); break;
      case 'halfUp': n -= Math.ceil(n / 2); break;
      case 'butOne': n = Math.min(n, 1); break;
      case 'set': n = k; break;
      case 'redir': {
        const host = w.attachedTo !== undefined ? findPerm(state, w.attachedTo) : undefined;
        const to = r.dest === 'self' ? w : r.dest === 'host' ? host : undefined;
        if (r.dest === 'hostCtl') { if (!tp) break; DEPTH++; try { dealDamage(state, source, { kind: 'player', id: tp.controller }, n, deathtouch, lifelink); } finally { DEPTH--; } return 0; }
        if (!to || to === tp) break;
        log(state, `Il danno di ${nm(state, source)} passa a ${nm(state, to.obj)}.`, w.controller);
        DEPTH++;
        try { dealDamage(state, source, { kind: 'perm', id: to.obj.id }, n, deathtouch, lifelink); } finally { DEPTH--; }
        return 0;
      }
      case 'all': n = 0; break;
    }
    if (n < was && !r.rep) prev31(state, source, target, was - n);
    if (n < was && !r.rep) log(state, `${nm(state, w.obj)}: ${was - n} danni di ${nm(state, source)} vengono prevenuti.`, w.controller);
    if (r.then && was > n) {
      const q = was - n;
      const who = r.by === 'src' ? ctl : r.by === 'victim' ? vic : w.controller;
      if (r.trig) pushStack(state, { id: state.nextId++, kind: 'trigger', source: w.obj, controller: who, effects: withX(r.then, q), text: `${nm(state, w.obj)}: danno prevenuto.` });
      else {
        // "~" nella riga è questo permanente; "it"/"that creature" è chi subirebbe il danno (Panther Habit).
        const self = tp && (r.vic || r.toG?.every((g) => g.k === 'host')) ? tp.obj : w.obj;
        DEPTH++;
        try { run29(state, who, self, r.then, q); } finally { DEPTH--; }
      }
    }
  }
  return n;
}
defineLine((script: CardScript, line: string, isSpell: boolean) => {
  if (isSpell || !/\bdamage\b/.test(line)) return false;
  const rs = dmgLine29(line.replace(/\.$/, ''));
  if (!rs) return false;
  for (const r of rs) list27(script, 'dmg29', r);
  return true;
});

// ---------------------------------------------------------------------------------------------
// Pedine
// ---------------------------------------------------------------------------------------------

interface Tok29 { who: 'you' | 'any'; kind: string; op: 'each' | 'one' | 'repl' | 'x2'; mk?: Effect[]; c?: string }
defineLine((script, line, isSpell) => {
  if (isSpell || !/token/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const add = (r: Tok29) => list27(script, 'tok29', r);
  const kind = (s: string | undefined) => (s ?? '').trim() || 'any';
  const make = (spec: string, n: string): Effect[] | undefined => then29(`create ${n} ${spec}`);
  if (/^If one or more tokens would be created, twice that many of those tokens are created instead$/.test(l)) return add({ who: 'any', kind: 'any', op: 'x2' });
  if ((m = /^If one or more (?:([a-z]+|[A-Z][a-z]+) )?tokens would be created under your control, those tokens plus that many (.+? tokens) are created instead$/.exec(l))) { const mk = make(m[2], 'X'); return mk ? add({ who: 'you', kind: kind(m[1]), op: 'each', mk }) : false; }
  if ((m = /^If one or more (?:([a-z]+|[A-Z][a-z]+) )?tokens would be created under your control, that many (.+? tokens(?: with [a-z ]+)?) are created instead$/.exec(l))) { const mk = make(m[2], 'X'); return mk ? add({ who: 'you', kind: kind(m[1]), op: 'repl', mk }) : false; }
  if ((m = /^If one or more (?:([a-z]+|[A-Z][a-z]+) )?tokens would be created under your control, those tokens plus an? (?:additional )?(.+? token(?: with [a-z ]+)?) are created instead$/.exec(l))) { const mk = make(m[2], 'a'); return mk ? add({ who: 'you', kind: kind(m[1]), op: 'one', mk }) : false; }
  if ((m = /^If you would create one or more (?:([a-z]+|[A-Z][a-z]+) )?tokens, instead create those tokens plus an additional (.+? token)$/.exec(l))) { const mk = make(m[2], 'a'); return mk ? add({ who: 'you', kind: kind(m[1]), op: 'one', mk }) : false; }
  if ((m = /^If you would create an? ([A-Z][a-z]+) token, instead create an? \1 token and an? (.+? token)$/.exec(l))) { const mk = make(m[2], 'a'); return mk ? add({ who: 'you', kind: m[1], op: 'each', mk }) : false; }
  return false;
});
let TOKBUSY = 0;
/** Quante volte in più per "If one or more tokens would be created, twice that many" di chiunque. */
export const tokenDouble29 = (state: GameState) => (TOKBUSY ? 1 : 2 ** x11Perms(state, 'tok29').reduce((n, w) => n + rules28<Tok29>(w, 'tok29').filter((r) => r.op === 'x2').length, 0));
export const tokBusy29 = () => TOKBUSY > 0;
/** Crea le pedine con `make` applicando le sostituzioni; `info` dice che pedina è. */
export function tokens29(state: GameState, player: PlayerId, info: { creature: boolean; artifact: boolean; name: string; pw?: number }, k: number, make: () => Permanent[]): Permanent[] {
  if (!TOKBUSY) { const r31 = tokens31(state, player, k, info); if (r31) return r31; }
  if (!TOKBUSY) { const r30 = tokens30(state, player, k, info.creature ? 3 : 1); if (r30) return r30; }
  const ws = TOKBUSY || k <= 0 ? [] : x11Perms(state, 'tok29', player);
  if (!ws.length) return make();
  const rs = ws.flatMap((w) => rules28<Tok29>(w, 'tok29').map((r) => [w, r] as const)).filter(([, r]) => r.op !== 'x2' && (r.kind === 'any' || (r.kind === 'creature' ? info.creature : r.kind === 'artifact' ? info.artifact : info.name === r.kind)));
  if (!rs.length) return make();
  TOKBUSY++;
  try {
    const repl = rs.find(([, r]) => r.op === 'repl');
    const mark = state.nextId;
    let out: Permanent[];
    if (repl) { run29(state, player, repl[0].obj, repl[1].mk!, k); out = state.battlefield.filter((x) => x.obj.id >= mark && (x.obj.token || x.obj.isToken)); } else out = make();
    for (const [w, r] of rs) if (r.op === 'each') run29(state, player, w.obj, r.mk!, k); else if (r.op === 'one') run29(state, player, w.obj, r.mk!, 1);
    return out;
  } finally { TOKBUSY--; }
}

// ---------------------------------------------------------------------------------------------
// Segnalini
// ---------------------------------------------------------------------------------------------

interface Ctr29 { on: G29[]; k: string; op: 'plus' | 'x2' | 'minus'; me?: boolean }
defineLine((script, line, isSpell) => {
  if (isSpell || !/counters? would be put|would put (?:one|a)/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const g = (s: string): G29[] | undefined => (s === '~' ? [{ k: 'self' }] : group29(s.replace(/^an? /, '').replace(/^another /, 'Other ')));
  const add = (on: string, k: string, op: Ctr29['op'], me = false) => { const o = g(on); return o ? list27(script, 'ctr29', { on: o, k, op, ...(me && { me }) }) : false; };
  if ((m = /^If one or more (?:(\+1\/\+1|-1\/-1|[a-z]+) )?counters would be put on (.+?), that many plus one (?:\1 counters|of each of those kinds of counters) are put on (?:it|that permanent|that creature) instead$/.exec(l))) return add(m[2], m[1] ?? 'any', 'plus');
  if ((m = /^If one or more -1\/-1 counters would be put on (.+?), that many -1\/-1 counters minus one are put on it instead$/.exec(l))) return add(m[1], '-1/-1', 'minus');
  if ((m = /^If one or more (?:(\+1\/\+1|[a-z]+) )?counters would be put on (.+?), twice that many (?:\1 counters|of each of those kinds of counters) are put on (?:it|that creature|that permanent) instead$/.exec(l))) return add(m[2], m[1] ?? 'any', 'x2');
  if ((m = /^If you would put one or more (?:([a-z]+) )?counters on (.+?), put (twice that many|that many plus one of each of those kinds of) (?:\1 )?counters on that (?:artifact|permanent|creature) instead$/.exec(l))) return add(m[2], m[1] ?? 'any', /^twice/.test(m[3]) ? 'x2' : 'plus', true);
  return false;
});
/** Quanti segnalini `k` si mettono davvero su `x`. */
export function counters29(state: GameState, x: Permanent, k: string, n: number, by: PlayerId | undefined): number {
  if (n <= 0) return n;
  if (noCounter30(state, x, k)) return 0;
  const rs = x11Perms(state, 'ctr29').flatMap((w) => rules28<Ctr29>(w, 'ctr29').map((r) => [w, r] as const)).filter(([w, r]) => (r.k === 'any' || r.k === k) && (!r.me || (by ?? x.controller) === w.controller) && r.on.some((g) => inGroup29(state, w, x, g)));
  for (const [, r] of rs) if (r.op === 'plus') n++;
  for (const [, r] of rs) if (r.op === 'x2') n *= 2;
  for (const [, r] of rs) if (r.op === 'minus') n = Math.max(0, n - 1);
  // I segnalini sapere sulle Saghe li annota `loreChapters`, insieme ai capitoli.
  if (n > 0 && !(k === 'lore' && x.lore !== undefined)) notePerm(state, 'ctrAny', x, { n, f: k, ...((by ?? actor28()) !== undefined && { q: by ?? actor28() }) });
  return n;
}

// ---------------------------------------------------------------------------------------------
// Pescate
// ---------------------------------------------------------------------------------------------

interface Draw29 { who: 'you' | 'opp' | 'any'; exc?: boolean; first?: boolean; c?: string; libEmpty?: boolean; many?: boolean; then?: Effect[]; by?: 'you' | 'drawer'; ask?: 'abundance'; lose?: string; skip?: boolean; plus?: number }
defineLine((script, line, isSpell) => {
  if (isSpell || !/\bdraw\b/.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  let c: string | undefined;
  if ((m = /^As long as ([^,]+), (if .+)$/.exec(l))) { c = cond18(m[1]); if (!c) return false; l = `I${m[2].slice(1)}`; }
  const add = (r: Draw29) => list27(script, 'draw29', { ...r, ...(c && { c }) });
  if (/^If you would draw a card, you may instead choose land or nonland and reveal cards from the top of your library until you reveal a card of the chosen kind\. Put that card into your hand and put all other cards revealed this way on the bottom of your library in any order$/.test(l)) return add({ who: 'you', ask: 'abundance' });
  if (/^If a player would draw a card, that player skips that draw instead$/.test(l)) return add({ who: 'any', skip: true });
  if (/^If you would draw one or more cards, you draw that many cards plus one instead$/.test(l)) return add({ who: 'you', plus: 1 });
  if (/^If an opponent would draw two or more cards, instead you and that player each draw a card$/.test(l)) return add({ who: 'opp', many: true });
  const EXC = /^If an opponent would draw a card except the first one they draw in each of their draw steps, instead (.+)$/;
  if ((m = EXC.exec(l))) { const t = then29(m[1].replace(/^that player skips that draw and /, '')); return t ? add({ who: 'opp', exc: true, then: t, by: 'you' }) : false; }
  if ((m = /^The first time you would draw a card each turn except the first card you draw during each of your draw steps, you draw (\w+) cards instead$/.exec(l)) && num(m[1])) { const t = then29(`draw ${m[1]} cards`); return t ? add({ who: 'you', exc: true, first: true, then: t }) : false; }
  if ((m = /^If you would draw a card( while you have no cards in hand| while your library has no cards in it)?, (.+)$/.exec(l))) {
    let t = m[2];
    let lose = false as boolean;
    if (!/\binstead\b/.test(t) || /^you may\b/.test(t)) return false;
    t = t.replace(/^instead /, '').replace(/ instead(?=\.|$)/, '').replace(/^you draw (.+) and you lose (\d+) life$/, 'draw $1. You lose $2 life').replace(/\. If you can't, you lose the game$/, () => { lose = true; return ''; });
    const gc = /^return an? (?:([a-z]+) )?card from your graveyard/.exec(t);
    if (lose && !gc) return false;
    const e = then29(t);
    if (!e) return false;
    if (/no cards in hand/.test(m[1] ?? '')) c = 'hand0';
    return add({ who: 'you', ...(/library/.test(m[1] ?? '') && { libEmpty: true }), ...(lose && { lose: gc![1] ?? '' }), then: e });
  }
  return false;
});
const DRAWBUSY = new Set<number>();
/** Quante carte in più se ne pescano `n` insieme ("that many cards plus one"), o meno (Alms Collector). */
export function drawCount29(state: GameState, player: PlayerId, n: number): number {
  for (const w of x11Perms(state, 'draw29')) for (const r of rules28<Draw29>(w, 'draw29')) {
    if (DRAWBUSY.has(w.obj.id) || (r.c && !gate9Open(state, w.controller, r.c, w))) continue;
    if (r.plus && w.controller === player && n > 0) n += r.plus;
    if (r.many && w.controller !== player && n >= 2) {
      n = 1;
      DRAWBUSY.add(w.obj.id);
      try { log(state, `${nm(state, w.obj)}: tu e ${state.players[player].name} pescate una carta a testa.`, w.controller); run29(state, w.controller, w.obj, [{ kind: 'draw', n: 1 }]); } finally { DRAWBUSY.delete(w.obj.id); }
    }
  }
  return n;
}
/** `true` = questa pescata è stata sostituita. */
export function draw29(state: GameState, player: PlayerId, exempt: boolean): boolean {
  for (const w of x11Perms(state, 'draw29')) for (const r of rules28<Draw29>(w, 'draw29')) {
    if (r.plus || r.many || DRAWBUSY.has(w.obj.id)) continue;
    if (r.who === 'you' ? w.controller !== player : r.who === 'opp' && w.controller === player) continue;
    if (r.exc && exempt) continue;
    if (r.c && !gate9Open(state, w.controller, r.c, w)) continue;
    if (r.libEmpty && state.players[player].library.length) continue;
    if (r.first) { if (bag(w).dr29 === state.turn) continue; bag(w).dr29 = state.turn; }
    if (r.skip) { log(state, `${state.players[player].name} salta la pescata (${nm(state, w.obj)}).`, player); return true; }
    if (r.ask === 'abundance') {
      const p = state.players[player];
      if (!p.library.length) continue;
      const lands = state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length;
      const inHand = p.hand.filter(isLand).length;
      askOpt10(state, player, w.obj, { why: 'abund29', options: ['Pesca normalmente', 'Rivela fino a una terra', 'Rivela fino a una carta non terra'], min: 1, max: 1, ai: [lands + inHand < 5 ? 1 : 2] }, 'come peschi questa carta?');
      return true;
    }
    if (r.lose !== undefined && !state.players[player].graveyard.some((o) => !r.lose || castSpec16(o, r.lose))) { run29(state, player, w.obj, [{ kind: 'c9', id: 'loseGame22' }]); return true; }
    DRAWBUSY.add(w.obj.id);
    try { run29(state, r.by === 'you' ? w.controller : player, w.obj, r.then!); } finally { DRAWBUSY.delete(w.obj.id); }
    return true;
  }
  return false;
}
defineEffect({
  id: 'abund29',
  resolve: () => true,
  pick: ({ state, player, picks, src }) => {
    const p = state.players[player];
    const k = picks[0] ?? 0;
    if (!k || !src) { if (src) DRAWBUSY.add(src.id); try { run29(state, player, src ?? p.library[0], [{ kind: 'draw', n: 1 }]); } finally { if (src) DRAWBUSY.delete(src.id); } return true; }
    const i = p.library.findIndex((o) => isLand(o) === (k === 1));
    const seen = p.library.splice(0, i < 0 ? p.library.length : i + 1);
    const hit = i < 0 ? undefined : seen.pop();
    if (hit) p.hand.push(hit);
    p.library.push(...seen);
    log(state, `${p.name} rivela ${seen.length + (hit ? 1 : 0)} carte e prende ${hit?.card.name ?? 'niente'}.`, player, [...seen, hit]);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Inneschi in più, o nessuno
// ---------------------------------------------------------------------------------------------

interface Trig29 { g?: G29[]; w?: 'host' | 'selfEq' | 'stolen' | 'colorless'; ev?: string; sp?: string; you?: boolean; c?: string }
defineLine((script, line, isSpell) => {
  if (isSpell || !/trigger/.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  let c: string | undefined;
  if ((m = /^As long as ([^,]+), (if .+)$/.exec(l))) { c = cond18(m[1]); if (!c) return false; l = `I${m[2].slice(1)}`; }
  const add = (r: Trig29) => list27(script, 'trig29', { ...r, ...(c && { c }) });
  if ((m = /^If a triggered ability of (.+?) triggers, (?:it|that ability) triggers an additional time$/.exec(l))) {
    if (m[1] === 'equipped creature') return add({ w: 'host' });
    if (m[1] === '~ or an Equipment attached to it') return add({ w: 'selfEq' });
    if (m[1] === "a permanent you control but don't own") return add({ w: 'stolen' });
    if (m[1] === 'a colorless spell you control or another colorless permanent you control') return add({ w: 'colorless' });
    const g = group29(m[1].replace(/^an? /, '').replace(/^another /, 'Other '));
    return g && !g.some((x) => x.k === 'you') ? add({ g }) : false;
  }
  if ((m = /^If (.+?) causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time$/.exec(l))) {
    let x: RegExpExecArray | null;
    if (m[1] === 'a player drawing a card') return add({ ev: 'draw' });
    if (m[1] === 'turning a face-down permanent face up') return add({ ev: 'faceUp' });
    if (m[1] === 'a creature you control dealing combat damage to a player') return add({ ev: 'cdmg', you: true });
    if ((x = /^an? (.+?) entering or leaving the battlefield$/.exec(m[1]))) { const sp = desc29(x[1]); return sp ? add({ ev: 'enter,leave', sp }) : false; }
    return false;
  }
  // "Permanents entering don't cause abilities of permanents your opponents control to trigger."
  if ((m = /^(.+?) entering(?: the battlefield)?( or dying)? don't cause abilities( of permanents your opponents control)? to trigger$/.exec(l))) {
    const sp = desc29(m[1]);
    return sp ? list27(script, 'mute29', { sp, die: !!m[2], opp: !!m[3] }) : false;
  }
  return false;
});
const EVS: Record<string, string[]> = {
  draw: ['draw', 'yourDraw20', 'drawNth'],
  faceUp: ['faceUp16', 'anyFaceUp18'],
  cdmg: ['combatDamagePlayer', 'creatureCombatDamage', 'oneOrMoreCombat', 'dmgCombat16', 'dmgPlayer16', 'equippedCombatDamage', 'enchCDmg20'],
  enter: ['etb', 'creatureEtb', 'permEtb', 'landfall'],
  leave: ['dies', 'creatureDies', 'permDies', 'leaves16', 'equippedDies', 'enchDies16'],
};
/** Quante volte in più si innesca un'abilità di `src`. */
export function extraTriggers29(state: GameState, player: PlayerId, src: CardObject, event: string, cause: CardObject | undefined): number {
  let n = 0;
  for (const w of x11Perms(state, 'trig29', player)) for (const r of rules28<Trig29>(w, 'trig29')) {
    if (r.c && !gate9Open(state, player, r.c, w)) continue;
    const x = findPerm(state, src.id);
    if (r.ev) {
      if (!x || !r.ev.split(',').some((e) => EVS[e]?.includes(event))) continue;
      if (r.sp && !(cause && castSpec16(cause, r.sp))) continue;
      if (r.you && cause && (findPerm(state, cause.id)?.controller ?? cause.owner) !== player) continue;
      n++;
      continue;
    }
    if (r.w === 'host' ? w.attachedTo === src.id
      : r.w === 'selfEq' ? src.id === w.obj.id || (!!x && x.attachedTo === w.obj.id && isType(src, 'Equipment'))
      : r.w === 'stolen' ? !!x && x.obj.owner !== player
      : r.w === 'colorless' ? src.id !== w.obj.id && castSpec16(src, 'colorless')
      : !!x && !!r.g?.some((g) => inGroup29(state, w, x, g))) n++;
  }
  return n;
}
/** L'evento non fa innescare le abilità di un permanente di `ctl`. */
export function muted29(state: GameState, event: string, cause: CardObject, ctl: PlayerId): boolean {
  const e = EVS.enter.includes(event) || event === 'enter' ? 'enter' : ['dies', 'creatureDies', 'permDies', 'die', 'equippedDies', 'enchDies16'].includes(event) ? 'die' : undefined;
  if (!e) return false;
  return x11Perms(state, 'mute29').some((w) => rules28<{ sp: string; die: boolean; opp: boolean }>(w, 'mute29').some((r) => (e === 'enter' || (r.die && isCreature(cause))) && (!r.opp || ctl !== w.controller) && castSpec16(cause, r.sp)));
}

// ---------------------------------------------------------------------------------------------
// Al cimitero? In esilio
// ---------------------------------------------------------------------------------------------

interface Gy29 { ice312?: boolean; who: 'any' | 'opp' | 'you' | 'ep'; sp: string; tok?: boolean; bf?: 'die' | 'perm'; nontoken?: boolean; to: 'exile' | 'bottom'; then?: Effect[]; ent?: boolean; owner?: boolean; hurt?: boolean; x31?: string }
defineLine((script, line, isSpell) => {
  if (isSpell || !/would (?:be put into|die)/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const add = (r: Gy29) => list27(script, 'gy29', r);
  if (/^If a card or token would be put into a graveyard from anywhere, exile it instead$/.test(l)) return add({ who: 'any', sp: '', tok: true, to: 'exile' });
  if ((m = /^If (?:an? )(.*?) ?card would be put into (a|your|an opponent's|enchanted player's) graveyard from anywhere, (?:exile (?:it|that card) instead|instead exile it)$/.exec(l))) {
    const sp = !m[1] ? '' : /^instant or sorcery$/.test(m[1]) ? m[1] : desc29(m[1]);
    if (sp === undefined) return false;
    return add({ who: m[2] === 'a' ? 'any' : m[2] === 'your' ? 'you' : m[2] === "an opponent's" ? 'opp' : 'ep', sp, to: 'exile' });
  }
  if (/^If a card would be put into enchanted player's graveyard from anywhere, instead that card is revealed and put on the bottom of that player's library$/.test(l)) return add({ who: 'ep', sp: '', to: 'bottom' });
  if (/^If a permanent would be put into a graveyard, exile it instead$/.test(l)) return add({ who: 'any', sp: '', tok: true, bf: 'perm', to: 'exile' });
  if (/^If a nontoken creature an opponent owns would die or a creature card not on the battlefield would be put into an opponent's graveyard, exile that card instead$/.test(l)) return add({ who: 'opp', sp: 'creature', to: 'exile' });
  // "If a nontoken creature an opponent controls would die, exile it instead [and …]".
  if ((m = /^If (?:an? )(nontoken )?creature an opponent controls would die, (?:exile (?:it|that card) instead|instead exile (?:it|that card))(?: and (.+)|\. When you do, (.+))?$/.exec(l))) {
    const t = m[2] ?? m[3];
    const e = t ? then29(t.replace(/^put a number of \+1\/\+1 counters equal to that creature's power on ~$/, 'put X +1/+1 counters on ~')) : undefined;
    if (t && !e) return false;
    return add({ who: 'opp', sp: '', bf: 'die', ...(m[1] ? { nontoken: true } : { tok: true }), to: 'exile', ...(e && { then: e }) });
  }
  return false;
});
/** Una creatura (o un permanente) sta andando dal campo al cimitero: `true` = va in esilio. */
export function dieExile29(state: GameState, x: Permanent): boolean {
  for (const w of x11Perms(state, 'gy29')) for (const r of rules28<Gy29>(w, 'gy29')) {
    if (r.to !== 'exile' || (w === x && r.then)) continue;
    const isTok = !!(x.obj.token || x.obj.isToken);
    if (isTok && !r.tok) continue;
    if (r.bf === 'die') { if (!isCreature(x.obj) || (r.who === 'opp' && x.controller === w.controller)) continue; } else {
      const own = x.obj.owner;
      if (r.who === 'opp' ? own === w.controller : r.who === 'you' ? own !== w.controller : r.who === 'ep' ? own !== w.enchantedPlayer : false) continue;
      if (r.sp && !castSpec16(x.obj, r.sp)) continue;
    }
    if (r.x31 && !gyOk31(state, w, r.x31, x.obj, x.controller)) continue;
    log(state, `${nm(state, x.obj)} va in esilio invece che al cimitero (${nm(state, w.obj)}).`, w.controller);
    if (r.ice312) (x.obj.x11 ??= {}).exCtr29 = { ice: 1 } as never;
    if (r.then) ((st11(state).after29 ??= []) as object[]).push({ c: w.controller, id: w.obj.id, e: r.then, n: Math.max(0, power(x)) });
    return true;
  }
  return false;
}
/** Gli effetti "and …" di chi è appena andato in esilio così. */
export function afterDie29(state: GameState) {
  const l = st11(state).after29 as { c: PlayerId; id: number; e: Effect[]; n: number }[] | undefined;
  if (!l?.length) return;
  delete st11(state).after29;
  for (const a of l) { const w = findPerm(state, a.id); if (w) run29(state, a.c, w.obj, a.e, a.n); }
}
/** Le carte appena arrivate nei cimiteri da altrove (macinate, scartate, magie risolte) vanno in esilio. */
export function graveSweep29(state: GameState) {
  const ws = x11Perms(state, 'gy29').flatMap((w) => rules28<Gy29>(w, 'gy29').filter((r) => !r.bf).map((r) => [w, r] as const));
  if (!ws.length) { if (st11(state).gy29) delete st11(state).gy29; return; }
  const prev = st11(state).gy29 as number[] | undefined;
  const seen = new Set(prev ?? state.players.flatMap((p) => p.graveyard.map((o) => o.id)));
  for (const p of state.players) for (const o of [...p.graveyard]) {
    if (seen.has(o.id)) continue;
    const hit = ws.find(([w, r]) => (r.who === 'opp' ? p.id !== w.controller : r.who === 'you' ? p.id === w.controller : r.who === 'ep' ? p.id === w.enchantedPlayer : true) && (!r.sp || castSpec16(o, r.sp)) && (!r.x31 || gyOk31(state, w, r.x31, o, undefined)));
    if (!hit) continue;
    p.graveyard.splice(p.graveyard.indexOf(o), 1);
    if (hit[1].to === 'bottom') p.library.push(o); else p.exile.push(o);
    log(state, `${o.card.name} va ${hit[1].to === 'bottom' ? 'in fondo al grimorio' : 'in esilio'} invece che al cimitero.`, p.id);
  }
  st11(state).gy29 = state.players.flatMap((p) => p.graveyard.map((o) => o.id));
}

/** "You, planeswalkers you control, and …" e altre righe che sono due regole in una. */
defineRewrite((l) => {
  let m: RegExpExecArray | null;
  if ((m = /^If a source would deal damage to an opponent or a permanent an opponent controls, that source deals double that damage to that player or permanent instead\.?$/.exec(l))) return [['If a source would deal damage to an opponent or a permanent an opponent controls, it deals double that damage instead.']];
  return undefined;
});
void opponents; void removePermanent;
