/**
 * Danno: bruciare giocatori e permanenti, lottare.
 *
 * Ogni danno passa da `dealDamage` in game.ts (prevenzione, redirezione, tocco letale, legame
 * vitale, segnalini -1/-1 dell'infettare…). Qui stanno gli effetti che decidono chi infligge
 * quanto danno a chi; `fight` è l'unica strada per "lottare".
 */
import { filterSpec } from '../abilities.ts';
import {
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
import { c9, defineEffect, defineSentence } from './registry.ts';

/** `a` e `b` lottano: ognuna infligge all'altra danno pari alla sua forza (con tocco letale). */
export function fight(state: GameState, player: PlayerId, a: Permanent, b: Permanent) {
  if (a === b || !isCreature(a.obj) || !isCreature(b.obj)) return;
  log(state, `${nm(state, a.obj)} lotta con ${nm(state, b.obj)}.`, player);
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
  if ((m = /^~ deals (\d+) damage to you$/.exec(s))) return [c9('selfDamage', { n: Number(m[1]) })];
  if (/^Each creature deals 1 damage to its controller$/.test(s)) return [c9('eachCreatureHitsCtrl')];
  if (/^That creature deals damage equal to its power to ~$/.test(s)) return [c9('backDmg21')];
  if ((m = new RegExp(`^~ deals ${NUM_RE} damage to any target and ${NUM_RE} damage to you$`).exec(s))) return [{ kind: 'damage', n: num(m[1]), target: 'any' }, c9('selfDmg16', { n: num(m[2]) })];
  if ((m = /^(?:~|It) deals (\d+) damage to defending player$/.exec(s))) return [c9('dmgDef18', { n: Number(m[1]) })];
  if ((m = /^~ deals (\d+) damage to that (?:creature|permanent)'s controller$/.exec(s))) return [c9('dmgCtl17', { n: Number(m[1]) })];
  if ((m = /^~ deals (\d+) damage to (?:itself|~)$/.exec(s))) return [c9('dmgSelf19', { n: Number(m[1]) })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Danno a giocatori
// ---------------------------------------------------------------------------------------------

/** "~ deals N damage to you" (selfDamage e selfDmg16 sono la stessa cosa). */
for (const id of ['selfDamage', 'selfDmg16']) {
  defineEffect<{ n?: number }>({
    id,
    resolve: ({ state, player, source, e }) => {
      dealDamage(state, source, playerRef(player), e.n ?? 1);
      return true;
    },
  });
}

/** "~ deals N damage to each creature and each player" (la parte dei giocatori). */
defineEffect<{ n?: number }>({
  id: 'damageEachPlayer12',
  resolve: ({ state, source, e }) => {
    for (const q of state.players.filter((x) => !x.lost)) dealDamage(state, source, playerRef(q.id), e.n ?? 0);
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
defineEffect<{ n?: number }>({
  id: 'dmgDef18',
  resolve: ({ state, source, e }) => {
    for (const a of state.attacks.filter((z) => z.attacker === source.id)) dealDamage(state, source, playerRef(a.defender), e.n ?? 1);
    return true;
  },
});

/** "~ deals N damage to that creature's controller". */
defineEffect<{ n?: number }>({
  id: 'dmgCtl17',
  resolve: ({ state, source, e }) => {
    const l = LAST16;
    const who = l?.kind === 'perm' ? CTL16.get(`perm:${l.id}`) : undefined;
    if (who !== undefined) dealDamage(state, source, playerRef(who), e.n ?? 1);
    return true;
  },
});

/** Danno pari a forza (s = power) o costituzione della creatura sacrificata: al bersaglio o a ogni avversario. */
defineEffect<{ s?: string }>({
  id: 'dmgSac17',
  resolve: ({ state, player, source, e, target }) => {
    const v = e.s === 'power' ? LAST_SAC17.p : LAST_SAC17.t;
    if (v <= 0) return true;
    if (e.target) {
      if (target) dealDamage(state, source, target, v);
    } else for (const q of opponents(state, player)) dealDamage(state, source, playerRef(q.id), v);
    return true;
  },
});

/** "~ deals N (o danno pari alla sua forza) to the player or planeswalker it's attacking" (la frase resta in abilities.ts: "damage equal to" la legge prima una regola generale). */
defineEffect<{ n?: number; m?: number }>({
  id: 'dmgAtk22',
  resolve: ({ state, source, e, item }) => {
    const hid = host16(state, source)?.obj.id;
    const aid = item?.subject !== undefined && state.attacks.some((z) => z.attacker === item.subject) ? item.subject : hid !== undefined && state.attacks.some((z) => z.attacker === hid) ? hid : source.id;
    const at = state.attacks.find((z) => z.attacker === aid);
    const ap = findPerm(state, aid);
    if (!at) return true;
    const n = e.n === -1 ? (ap ? Math.max(0, power(ap)) : 0) : e.n ?? 1;
    const tgt: TargetRef = at.planeswalker !== undefined && findPerm(state, at.planeswalker) ? { kind: 'perm', id: at.planeswalker } : playerRef(at.defender);
    if (n > 0) dealDamage(state, e.m === 1 && ap ? ap.obj : source, tgt, n);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Danno a permanenti
// ---------------------------------------------------------------------------------------------

/** "~ deals N damage to target <filtro>". */
defineEffect<{ n?: number }>({
  id: 'dmgFilter15',
  resolve: ({ state, source, e, target }) => {
    if (target) dealDamage(state, source, target, e.n ?? 0);
    return true;
  },
});

/** "~ deals N damage to each <filtro>" (m = 1: poi le TAPpa). */
defineEffect<{ n?: number; s?: string; m?: number }>({
  id: 'dmgEach15',
  resolve: ({ state, player, source, e }) => {
    const spec = filterSpec(String(e.s));
    const hit = state.battlefield.filter((y) => specMatches(y, spec, player, source));
    for (const x of hit) dealDamage(state, source, perm(x), e.n ?? 0);
    if (e.m === 1) for (const x of hit) if (state.battlefield.includes(x)) x.tapped = true;
    return true;
  },
});

/** "~ deals N damage to each other <filtro>". */
defineEffect<{ n?: number; s?: string }>({
  id: 'dmgOther19',
  resolve: ({ state, player, source, e }) => {
    const spec = filterSpec(String(e.s));
    for (const x of state.battlefield.filter((y) => y.obj.id !== source.id && specMatches(y, spec, player, source))) dealDamage(state, source, perm(x), e.n ?? 0);
    return true;
  },
});

/** "~ deals N damage to itself". */
defineEffect<{ n?: number }>({
  id: 'dmgSelf19',
  resolve: ({ state, source, e }) => {
    if (findPerm(state, source.id)) dealDamage(state, source, { kind: 'perm', id: source.id }, e.n ?? 0);
    return true;
  },
});

/** Danno anche a ogni altra creatura con lo stesso nome (s = name) o che condivide un colore col bersaglio. */
defineEffect<{ n?: number; s?: string }>({
  id: 'dmgShare23',
  resolve: ({ state, source, e }) => {
    const t = LAST16?.kind === 'perm' ? findPerm(state, LAST16.id) : undefined;
    if (!t) return true;
    const cols = new Set(t.obj.card.colors);
    for (const x of state.battlefield.filter((y) => y !== t && isCreature(y.obj) && (e.s === 'name' ? y.obj.card.name === t.obj.card.name : y.obj.card.colors.some((c) => cols.has(c))))) dealDamage(state, source, perm(x), e.n ?? 0);
    return true;
  },
});

/** Danno anche a ogni creatura (m = 1: e planeswalker) del giocatore colpito o del controllore del bersaglio. */
defineEffect<{ n?: number; m?: number }>({
  id: 'dmgEachCrP20',
  resolve: ({ state, source, e }) => {
    const t = LAST16;
    const pid = t?.kind === 'player' ? (t.id as PlayerId) : t?.kind === 'perm' ? findPerm(state, t.id)?.controller : undefined;
    if (pid === undefined) return true;
    for (const x of state.battlefield.filter((y) => y.controller === pid && (isCreature(y.obj) || (e.m === 1 && y.obj.card.typeLine.includes('Planeswalker'))))) dealDamage(state, source, perm(x), e.n ?? 0);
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
defineEffect<{ m?: number }>({
  id: 'fight22',
  resolve: ({ state, player, source, e, target, item }) => {
    const a = e.m === 1 ? host16(state, source) : subj17(state, source, item, true);
    const b = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (a && b) fight(state, player, a, b);
    return true;
  },
});
