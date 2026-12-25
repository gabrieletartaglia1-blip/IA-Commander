/**
 * Danno: bruciare giocatori e permanenti, lottare.
 *
 * Ogni danno passa da `dealDamage` in game.ts (prevenzione, redirezione, tocco letale, legame
 * vitale, segnalini -1/-1 dell'infettare…). Qui stanno gli effetti che decidono chi infligge
 * quanto danno a chi; `fight` è l'unica strada per "lottare".
 */
import { share32 } from './w32-d-hook.ts';
import { filterSpec } from '../abilities.ts';
import { notePerm } from './turn-log.ts';
import {
  askOpt10,
  CTL16,
  LAST16,
  LAST_SAC17,
  LKI18,
  dealDamage,
  findPerm,
  hasKw,
  host16,
  isCreature,
  itPerm16,
  log,
  nm,
  opponents,
  power,
  specMatches,
  subj17,
  tPerm10,
} from '../game.ts';
import type { GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { NUM_RE, num } from '../text.ts';
import { c9, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/** `a` e `b` lottano: ognuna infligge all'altra danno pari alla sua forza (con tocco letale). */
export function fight(state: GameState, player: PlayerId, a: Permanent, b: Permanent) {
  if (a === b || !isCreature(a.obj) || !isCreature(b.obj)) return;
  log(state, `${nm(state, a.obj)} lotta con ${nm(state, b.obj)}.`, player);
  for (const [x, y] of [[a, b], [b, a]]) notePerm(state, 'fight31', x, { to: y.obj.id, toC: y.obj.card });
  dealDamage(state, a.obj, { kind: 'perm', id: b.obj.id }, power(a), hasKw(a.obj, 'deathtouch'));
  dealDamage(state, b.obj, { kind: 'perm', id: a.obj.id }, power(b), hasKw(b.obj, 'deathtouch'));
}

const perm = (x: Permanent): TargetRef => ({ kind: 'perm', id: x.obj.id });
const playerRef = (id: PlayerId): TargetRef => ({ kind: 'player', id });

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^~ deals (\d+) damage to you$/.exec(s))) return [damageYou.make({ count: Number(m[1]) })];
  if (/^Each creature deals 1 damage to its controller$/.test(s)) return [c9('eachCreatureHitsCtrl')];
  if (/^That creature deals damage equal to its power to ~$/.test(s)) return [c9('backDmg21')];
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to any target and ${NUM_RE} damage to you$`).exec(s))) return [{ kind: 'damage', n: num(m[1]), target: 'any' }, damageYouToo.make({ count: num(m[2]) })];
  if ((m = /^(?:~|It) deals (\d+) damage to defending player$/.exec(s))) return [damageDefendingPlayer.make({ count: Number(m[1]) })];
  if ((m = /^~ deals (\d+) damage to that (?:creature|permanent)'s controller$/.exec(s))) return [damageThatController.make({ count: Number(m[1]) })];
  if ((m = /^The event creature deals (\d+) damage to its controller$/.exec(s))) return [creatureHitsController.make({ count: Number(m[1]) })];
  if ((m = /^~ deals (\d+) damage to (?:itself|~)$/.exec(s))) return [damageItself.make({ count: Number(m[1]) })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Danno a giocatori
// ---------------------------------------------------------------------------------------------

/** "~ deals N damage to you" (selfDamage e selfDmg16 sono la stessa cosa). */
const [damageYou, damageYouToo] = ['selfDamage', 'selfDmg16'].map((id) =>
  defineCountEffect({
    id,
    fallback: 1,
    resolve: ({ state, player, source, p }) => {
      dealDamage(state, source, playerRef(player), p.count);
      return true;
    },
  }),
);

/** "~ deals N damage to each creature and each player" (la parte dei giocatori). */
export const damageEachPlayer = defineCountEffect({
  id: 'damageEachPlayer12',
  fallback: 0,
  resolve: ({ state, source, p }) => {
    for (const q of state.players.filter((x) => !x.lost)) dealDamage(state, source, playerRef(q.id), p.count);
    return true;
  },
});

/** Ogni creatura infligge 1 danno al suo controllore. */
defineEffect({
  id: 'eachCreatureHitsCtrl',
  resolve: ({ state }) => {
    for (const c of state.battlefield.filter((x) => isCreature(x.obj))) dealDamage(state, c.obj, playerRef(c.controller), 1);
    return true;
  },
});

/** Mana Vault: 1 danno a te nella tua acquisizione se è TAPpato. */
defineEffect({
  id: 'vaultDmg',
  resolve: ({ state, source }) => {
    const x = findPerm(state, source.id);
    if (!x || !x.tapped || state.active !== x.controller) return true;
    dealDamage(state, source, playerRef(x.controller), 1);
    return true;
  },
});

/** "~ deals N damage to defending player". */
export const damageDefendingPlayer = defineCountEffect({
  id: 'dmgDef18',
  fallback: 1,
  resolve: ({ state, source, p }) => {
    for (const a of state.attacks.filter((z) => z.attacker === source.id)) dealDamage(state, source, playerRef(a.defender), p.count);
    return true;
  },
});

/** "~ deals N damage to that creature's controller". */
export const damageThatController = defineCountEffect({
  id: 'dmgCtl17',
  fallback: 1,
  resolve: ({ state, source, p, item }) => {
    // In un innesco su una creatura ("Whenever a creature is dealt damage", Repercussion) è quella creatura, anche se è già morta.
    const sub = item?.kind === 'trigger' && item.subject !== undefined && item.subject !== source.id ? item.subject : undefined;
    const l = LAST16;
    const who = sub !== undefined ? findPerm(state, sub)?.controller ?? LKI18.get(sub)?.ctl ?? CTL16.get(`perm:${sub}`) : l?.kind === 'perm' ? CTL16.get(`perm:${l.id}`) : undefined;
    if (who !== undefined) dealDamage(state, source, playerRef(who), p.count);
    return true;
  },
});

/** "Whenever a goaded creature attacks, it deals N damage to its controller": la fonte del danno è la creatura dell'evento. */
export const creatureHitsController = defineCountEffect({
  id: 'dmgOwn34',
  fallback: 1,
  resolve: ({ state, source, p, item }) => {
    const id = item?.subject ?? source.id;
    const x = findPerm(state, id);
    const who = x?.controller ?? LKI18.get(id)?.ctl ?? CTL16.get(`perm:${id}`);
    if (who !== undefined) dealDamage(state, x?.obj ?? source, playerRef(who), p.count);
    return true;
  },
});

/** Danno pari a forza (s = power) o costituzione della creatura sacrificata: al bersaglio o a ogni avversario. */
export const damageBySacrificed = defineTypedEffect<{ stat: string; target?: string }>({
  id: 'dmgSac17',
  encode: (p) => ({ s: p.stat, ...(p.target && { target: p.target as 'any' }) }),
  decode: (e) => ({ stat: String(e.s), target: e.target as string | undefined }),
  resolve: ({ state, player, source, p, target }) => {
    const v = p.stat === 'power' ? LAST_SAC17.p : LAST_SAC17.t;
    if (v <= 0) return true;
    if (p.target) {
      if (target) dealDamage(state, source, target, v);
    } else for (const q of opponents(state, player)) dealDamage(state, source, playerRef(q.id), v);
    return true;
  },
});

/** "~ deals N (o danno pari alla sua forza) to the player or planeswalker it's attacking" (la frase resta in abilities.ts: "damage equal to" la legge prima una regola generale). */
export const damageAttacked = defineTypedEffect<{ amount: number | 'power'; fromAttacker: boolean }>({
  id: 'dmgAtk22',
  encode: (p) => ({ n: p.amount === 'power' ? -1 : p.amount, m: p.fromAttacker ? 1 : 0 }),
  decode: (e) => ({ amount: e.n === -1 ? 'power' : e.n ?? 1, fromAttacker: e.m === 1 }),
  resolve: ({ state, source, p, item }) => {
    const hid = host16(state, source)?.obj.id;
    const aid = item?.subject !== undefined && state.attacks.some((z) => z.attacker === item.subject) ? item.subject : hid !== undefined && state.attacks.some((z) => z.attacker === hid) ? hid : source.id;
    const at = state.attacks.find((z) => z.attacker === aid);
    const ap = findPerm(state, aid);
    if (!at) return true;
    const n = p.amount === 'power' ? (ap ? Math.max(0, power(ap)) : 0) : p.amount;
    const tgt: TargetRef = at.planeswalker !== undefined && findPerm(state, at.planeswalker) ? { kind: 'perm', id: at.planeswalker } : playerRef(at.defender);
    if (n > 0) dealDamage(state, p.fromAttacker && ap ? ap.obj : source, tgt, n);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Danno a permanenti
// ---------------------------------------------------------------------------------------------

/** "~ deals N damage to target <filtro>". */
export const damageTarget = defineTypedEffect<{ amount: number; what: string }>({
  id: 'dmgFilter15',
  encode: (p) => ({ n: p.amount, target: p.what as 'any' }),
  decode: (e) => ({ amount: e.n ?? 0, what: String(e.target) }),
  resolve: ({ state, source, p, target }) => {
    if (target) dealDamage(state, source, target, p.amount);
    return true;
  },
});

/** "~ deals N damage to each <filtro>" (m = 1: poi le TAPpa). */
export const damageEach = defineTypedEffect<{ amount: number; what: string; thenTap?: boolean }>({
  id: 'dmgEach15',
  encode: (p) => ({ n: p.amount, s: p.what, ...(p.thenTap && { m: 1 }) }),
  decode: (e) => ({ amount: e.n ?? 0, what: String(e.s), thenTap: e.m === 1 }),
  resolve: ({ state, player, source, p }) => {
    const spec = filterSpec(p.what);
    const hit = state.battlefield.filter((y) => specMatches(y, spec, player, source));
    for (const x of hit) dealDamage(state, source, perm(x), p.amount);
    if (p.thenTap) for (const x of hit) if (state.battlefield.includes(x)) x.tapped = true;
    return true;
  },
});

/** "~ deals N damage to each other <filtro>". */
export const damageEachOther = defineTypedEffect<{ amount: number; what: string }>({
  id: 'dmgOther19',
  encode: (p) => ({ n: p.amount, s: p.what }),
  decode: (e) => ({ amount: e.n ?? 0, what: String(e.s) }),
  resolve: ({ state, player, source, p }) => {
    const spec = filterSpec(p.what);
    for (const x of state.battlefield.filter((y) => y.obj.id !== source.id && specMatches(y, spec, player, source))) dealDamage(state, source, perm(x), p.amount);
    return true;
  },
});

/** "~ deals N damage to itself". */
export const damageItself = defineCountEffect({
  id: 'dmgSelf19',
  fallback: 0,
  resolve: ({ state, source, p }) => {
    if (findPerm(state, source.id)) dealDamage(state, source, { kind: 'perm', id: source.id }, p.count);
    return true;
  },
});

/** Danno anche a ogni altra creatura con lo stesso nome (s = name) o che condivide un colore col bersaglio. */
export const damageSharing = defineTypedEffect<{ amount: number; sharing: 'name' | 'color' }>({
  id: 'dmgShare23',
  encode: (p) => ({ n: p.amount, s: p.sharing }),
  decode: (e) => ({ amount: e.n ?? 0, sharing: e.s === 'name' ? 'name' : 'color' }),
  resolve: ({ state, source, p }) => {
    const t = LAST16?.kind === 'perm' ? findPerm(state, LAST16.id) : undefined;
    if (!t) return true;
    const cols = new Set(t.obj.card.colors);
    for (const x of state.battlefield.filter((y) => y !== t && isCreature(y.obj) && (p.sharing === 'name' ? share32(y, t) : y.obj.card.colors.some((c) => cols.has(c))))) dealDamage(state, source, perm(x), p.amount);
    return true;
  },
});

/** Danno anche a ogni creatura (m = 1: e planeswalker) del giocatore colpito o del controllore del bersaglio. */
export const damageEachCreatureOfPlayer = defineTypedEffect<{ amount: number; planeswalkers?: boolean }>({
  id: 'dmgEachCrP20',
  encode: (p) => ({ n: p.amount, ...(p.planeswalkers && { m: 1 }) }),
  decode: (e) => ({ amount: e.n ?? 0, planeswalkers: e.m === 1 }),
  resolve: ({ state, source, p }) => {
    const t = LAST16;
    const pid = t?.kind === 'player' ? (t.id as PlayerId) : t?.kind === 'perm' ? findPerm(state, t.id)?.controller : undefined;
    if (pid === undefined) return true;
    for (const x of state.battlefield.filter((y) => y.controller === pid && (isCreature(y.obj) || (p.planeswalkers && y.obj.card.typeLine.includes('Planeswalker'))))) dealDamage(state, source, perm(x), p.amount);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Danno pari alla forza, lottare
// ---------------------------------------------------------------------------------------------

/** Quando un'altra creatura entra, infligge danno pari alla sua forza al bersaglio. */
defineEffect({
  id: 'subjectPowerDamage',
  resolve: ({ state, target, item }) => {
    const sub = item?.subject !== undefined ? findPerm(state, item.subject) : undefined;
    if (sub && target) dealDamage(state, sub.obj, target, power(sub));
    return true;
  },
});

/** "~ deals damage equal to its power to <bersaglio / that creature>" (anche dopo che ha lasciato il campo). */
defineEffect({
  id: 'powDmg18',
  resolve: ({ state, source, e, target, item }) => {
    const x = findPerm(state, source.id);
    const n = x ? power(x) : LKI18.get(source.id)?.p ?? 0;
    const t = e.target === undefined ? (() => { const y = itPerm16(state, source, item); return y && y.obj.id !== source.id ? perm(y) : undefined; })() : target;
    if (t && n > 0) dealDamage(state, source, t, n);
    return true;
  },
});

/** "That creature deals damage equal to its power to ~". */
defineEffect({
  id: 'backDmg21',
  resolve: ({ state, source, item }) => {
    const x = subj17(state, source, item, false);
    const me = findPerm(state, source.id);
    if (x && me && x !== me && isCreature(x.obj)) dealDamage(state, x.obj, perm(me), Math.max(0, power(x)), hasKw(x.obj, 'deathtouch'));
    return true;
  },
});

/** "~ fights target creature" (attivata). */
defineEffect({
  id: 'fightSelf11',
  resolve: ({ state, player, source, target }) => {
    const x = tPerm10(state, target);
    const me = findPerm(state, source.id);
    if (x && me) fight(state, player, me, x);
    return true;
  },
});

/** "~ fights target creature". */
defineEffect({
  id: 'fight20',
  resolve: ({ state, player, source, target }) => {
    const a = findPerm(state, source.id);
    const b = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (a && b) fight(state, player, a, b);
    return true;
  },
});

/** "Enchanted/Equipped creature (m = 1) o that creature fights target creature". */
export const attachedOrThatFights = defineTypedEffect<{ fighter: 'attached' | 'that'; what: string }>({
  id: 'fight22',
  encode: (p) => ({ target: p.what as 'creature', m: p.fighter === 'attached' ? 1 : 2 }),
  decode: (e) => ({ fighter: e.m === 1 ? 'attached' : 'that', what: String(e.target) }),
  resolve: ({ state, player, source, p, target, item }) => {
    const a = p.fighter === 'attached' ? host16(state, source) : subj17(state, source, item, true);
    const b = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (a && b) fight(state, player, a, b);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Crackle with Power: "~ deals five times X damage to each of up to X targets"
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  const m = new RegExp(`^~ deals ${NUM_RE} times X damage to each of up to X targets$`).exec(s);
  return m ? [c9('timesX29', { n: num(m[1]) })] : undefined;
});

/** Bersagli qualsiasi (giocatori, creature, planeswalker, battaglie), scelti alla risoluzione: prima gli avversari. */
defineEffect<{ n?: number }>({
  id: 'timesX29',
  resolve: ({ state, player, source, e }) => {
    const x = Number(source.x11?.monX23 ?? source.xPaid ?? 0);
    if (x <= 0) return true;
    const opps = opponents(state, player).map((q) => q.id).sort((a, b) => state.players[a].life - state.players[b].life);
    const perms = state.battlefield
      .filter((p) => (isCreature(p.obj) || /\b(?:Planeswalker|Battle)\b/.test(p.obj.card.typeLine)) && !hasKw(p.obj, 'shroud') && !(hasKw(p.obj, 'hexproof') && p.controller !== player))
      .sort((a, b) => Number(a.controller === player) - Number(b.controller === player));
    const refs: TargetRef[] = [...opps.map((id) => ({ kind: 'player' as const, id })), ...perms.map(perm), { kind: 'player', id: player }];
    const labels = refs.map((t) => (t.kind === 'player' ? `${state.players[t.id].name}${t.id === player ? ' (tu)' : ''}` : `${nm(state, findPerm(state, t.id)!.obj)}${findPerm(state, t.id)!.controller !== player ? ` (${state.players[findPerm(state, t.id)!.controller].name})` : ''}`));
    (source.x11 ??= {}).tx29 = JSON.stringify({ refs, d: (e.n ?? 5) * x });
    const good = opps.length + perms.filter((p) => p.controller !== player).length;
    askOpt10(state, player, source, { why: 'timesX29', options: labels, min: 0, max: Math.min(x, refs.length), ai: [...Array(Math.min(x, good)).keys()] }, `a quali bersagli infliggi ${(e.n ?? 5) * x} danni? (fino a ${x})`);
    return true;
  },
  pick: ({ state, picks, src }) => {
    if (!src) return true;
    const { refs, d } = JSON.parse(String(src.x11?.tx29 ?? '{"refs":[],"d":0}')) as { refs: TargetRef[]; d: number };
    for (const i of picks) {
      const t = refs[i];
      if (t && (t.kind === 'player' ? !state.players[t.id].lost : !!findPerm(state, t.id))) dealDamage(state, src, t, d);
    }
    return true;
  },
});
