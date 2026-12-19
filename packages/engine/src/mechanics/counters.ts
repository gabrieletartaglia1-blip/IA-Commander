/**
 * Segnalini: +1/+1 e -1/-1 (in `perm.counters`, positivo = +1/+1, negativo = -1/-1) e quelli
 * con un nome (in `perm.named`).
 *
 * Tutti i segnalini +1/+1 passano da `addPlusCounters`, che applica le sostituzioni:
 * Hardened Scales (+1), Branching Evolution / Doubling Season (×2), Innkeeper's Talent (×2).
 * Valgono anche per i segnalini con cui un permanente entra, per proliferare e per i
 * segnalini spostati da un permanente all'altro.
 */
import type { PermanentFilter } from '../abilities.ts';
import { filterFrom, filterSpec, spec16Ok } from '../abilities.ts';
import {
  askChoice,
  askOpt10,
  bag,
  creaturesOf,
  findPerm,
  fireTriggers,
  hasKw,
  hasSubtype,
  host16,
  isCreature,
  isType,
  itPerm16,
  LKI18,
  log,
  nm,
  opponents,
  permSpec18,
  permValue0,
  pickPerms11,
  refreshAttachments,
  specMatches,
  subj17,
  w9Perms,
  worstFirst,
  x11Perms,
} from '../game.ts';
import { NUM_RE, num, X_N } from '../text.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { c9, data, defineEffect, defineSentence } from './registry.ts';

/** Mette `n` segnalini +1/+1 su `perm` (con le sostituzioni). `n` negativo = segnalini -1/-1. */
export function addPlusCounters(state: GameState, perm: Permanent, n: number) {
  if (n <= 0) {
    perm.counters = (perm.counters ?? 0) + n;
    return;
  }
  let k = n;
  for (const w of w9Perms(state, perm.controller, (f) => f.counterPlus)) if (w && (isCreature(perm.obj) || isType(perm.obj, 'Artifact'))) k += 1;
  for (const w of w9Perms(state, perm.controller, (f) => f.counterDouble)) if (w) k *= 2;
  for (const w of x11Perms(state, 'innkeeper', perm.controller)) if (w) k *= 2;
  perm.counters = (perm.counters ?? 0) + k;
}

/** Aggiunge (d > 0) o toglie (d < 0) segnalini di un tipo qualsiasi, senza sostituzioni. */
export function addCounters(x: Permanent, ctr: string, d: number) {
  if (ctr === '+1/+1') x.counters = (x.counters ?? 0) + d;
  else if (ctr === '-1/-1') x.counters = (x.counters ?? 0) - d;
  else (x.named ??= {})[ctr] = (x.named?.[ctr] ?? 0) + d;
}

/** Raddoppia i segnalini +1/+1 di `x` (passa dalle sostituzioni come ogni altro segnalino messo). */
function doublePlus(state: GameState, x: Permanent | undefined) {
  if (x && (x.counters ?? 0) > 0) addPlusCounters(state, x, x.counters ?? 0);
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Put a \+1\/\+1 counter on each artifact creature you control$/.test(s)) return [c9('countersEach', { s: 'artifact creature' })];
  if (/^Put a -1\/-1 counter on up to one target creature and draw a card$/.test(s)) return [c9('minusCounter', { target: 'creature' }), { kind: 'draw', n: 1 }];
  if (/^Double the number of \+1\/\+1 counters on ~$/.test(s)) return [c9('doubleCountersSelf')];
  if (/^Double the number of \+1\/\+1 counters on each creature you control$/.test(s)) return [c9('doubleCountersAll')];
  if ((m = /^Put a \+1\/\+1 counter on each ([A-Z][a-z]+) creature you control$/.exec(s))) return [c9('counterEachType', { s: m[1] })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Effetti
// ---------------------------------------------------------------------------------------------

/** "Put a +1/+1 counter on each artifact creature you control". */
defineEffect({
  id: 'countersEach',
  resolve: ({ state, player }) => {
    for (const x of creaturesOf(state, player).filter((c) => isType(c.obj, 'Artifact'))) addPlusCounters(state, x, 1);
    return true;
  },
});

/** "Put a +1/+1 counter on each <Tipo> creature you control". */
defineEffect<{ s: string }>({
  id: 'counterEachType',
  resolve: ({ state, player, e }) => {
    const cs = creaturesOf(state, player).filter((c) => hasSubtype(c.obj, e.s));
    for (const c of cs) addPlusCounters(state, c, 1);
    log(state, `${state.players[player].name} mette un segnalino +1/+1 su ${cs.length} creature.`, player);
    return true;
  },
});

/** "Put a -1/-1 counter on up to one target creature". */
defineEffect({
  id: 'minusCounter',
  resolve: ({ state, player, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (x) {
      x.counters = (x.counters ?? 0) - 1;
      log(state, `${nm(state, x.obj)} prende un segnalino -1/-1.`, player);
    }
    return true;
  },
});

/** "Put a -1/-1 counter on ~" (come costo di un'abilità). */
defineEffect({
  id: 'minusOneSelf',
  resolve: ({ state, source }) => {
    const perm = findPerm(state, source.id);
    if (perm) perm.counters = (perm.counters ?? 0) - 1;
    return true;
  },
});

/** "Put N -1/-1 counters on target X" (minus16) / "on that creature" (minusSame16). */
for (const id of ['minus16', 'minusSame16']) {
  defineEffect<{ n?: number }>({
    id,
    resolve: ({ state, player, source, e, target, item }) => {
      const x = id === 'minus16' ? (target?.kind === 'perm' ? findPerm(state, target.id) : undefined) : itPerm16(state, source, item);
      if (!x) return true;
      x.counters = (x.counters ?? 0) - (e.n ?? 1);
      log(state, `${nm(state, x.obj)} riceve ${e.n} segnalini -1/-1.`, player);
      return true;
    },
  });
}

/** "Put N +1/+1 counters on target X". */
defineEffect<{ n?: number }>({
  id: 'plus16',
  resolve: ({ state, player, e, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (x) {
      addPlusCounters(state, x, e.n ?? 1);
      log(state, `${nm(state, x.obj)} riceve ${e.n} segnalini +1/+1.`, player);
    }
    return true;
  },
});

/** "Put N +1/+1 (o -1/-1, n negativo) counters on each <descrizione>". */
defineEffect<{ n?: number; s: string }>({
  id: 'plusEach16',
  resolve: ({ state, player, source, e }) => {
    const spec = filterSpec(String(e.s));
    for (const x of state.battlefield.filter((y) => specMatches(y, spec, player, source))) addPlusCounters(state, x, e.n ?? 1);
    log(state, `${state.players[player].name} mette ${e.n} segnalini +1/+1 su ogni ${e.s}.`, player);
    return true;
  },
});

/** "Put N +1/+1 counters on that creature / it". */
defineEffect<{ n?: number }>({
  id: 'plusSame16',
  resolve: ({ state, source, e, item }) => {
    const x = itPerm16(state, source, item);
    if (x) addPlusCounters(state, x, e.n ?? 1);
    return true;
  },
});

/** "Put N +1/+1 counters on enchanted/equipped creature". */
defineEffect<{ n?: number }>({
  id: 'plusAtt16',
  resolve: ({ state, source, e }) => {
    const x = host16(state, source);
    if (x) addPlusCounters(state, x, e.n ?? 1);
    return true;
  },
});

/** "Double the number of +1/+1 counters on ~". */
defineEffect({
  id: 'doubleCountersSelf',
  resolve: ({ state, source }) => {
    doublePlus(state, findPerm(state, source.id));
    return true;
  },
});

/** "Double the number of +1/+1 counters on each creature you control". */
defineEffect({
  id: 'doubleCountersAll',
  resolve: ({ state, player }) => {
    for (const x of creaturesOf(state, player)) doublePlus(state, x);
    return true;
  },
});

/** "Double the number of +1/+1 counters on target X / ~ / that creature" (m: 1 = ~, 2 = il primo bersaglio). */
defineEffect<{ m?: number }>({
  id: 'dblCtr22',
  resolve: ({ state, source, e, target, item }) => {
    const t0 = item?.targets?.[0];
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : e.m === 1 ? findPerm(state, source.id) : e.m === 2 && t0?.kind === 'perm' ? findPerm(state, t0.id) : undefined;
    doublePlus(state, x);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Proliferare, spostare, distribuire e togliere segnalini
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (s === 'Proliferate') return [c9('proliferate')];
  if (s === 'Proliferate twice') return [c9('proliferate'), c9('proliferate')];
  if ((m = /^Proliferate (two|three) times$/.exec(s))) return Array.from({ length: num(m[1]) }, () => c9('proliferate'));
  if ((m = /^Put its counters on target (.+)$/.exec(s))) {
    const f = filterFrom(m[1]);
    if (f) return [c9('moveCtr18', { target: f })];
  }
  if (/^Put a (?:\+1\/\+1|-1\/-1) counter on each creature target (?:player|opponent) controls$/.test(s)) return [c9('ctrEachT21', { target: /opponent controls$/.test(s) ? 'opponent' : 'player', ...(/^Put a -/.test(s) && { m: 1 }) })];
  if (/^Remove all -1\/-1 counters from (?:it|~|that creature)$/.test(s)) return [c9('rmMinus21', { m: /~/.test(s) ? 1 : 2 })];
  if (/^Move a \+1\/\+1 counter from ~ onto (?:another )?target creature$/.test(s)) return [c9('moveCtr21', { target: /another/.test(s) ? ('another creature' as PermanentFilter) : 'creature' })];
  if ((m = /^Distribute (two|three|four|five|six|X) (\+1\/\+1|-1\/-1) counters among (one or two|up to two|one, two, or three|up to three|one, two, three, or four|any number of) target (creatures?(?: you control| your opponents control)?)$/.exec(s))) {
    return [c9('distCtr21', { n: m[1] === 'X' ? X_N : num(m[1]), m: /two$/.test(m[3]) ? 2 : /three$/.test(m[3]) ? 3 : m[3] === 'any number of' ? 99 : 4, s: JSON.stringify({ k: m[2], you: /you control/.test(m[4]), opp: /opponents/.test(m[4]) }) })];
  }
  if ((m = new RegExp(`^Put ${NUM_RE} (\\+1/\\+1|-1/-1|[a-z]+) counters? on (a|an|another|one|up to one other) (.+?) you control$`).exec(s)) && spec16Ok(m[4])) {
    return [c9('ctrChoose23', { n: num(m[1]), m: /another|other/.test(m[3]) ? 1 : 0, s: JSON.stringify({ k: m[2], spec: m[4] }) })];
  }
  if ((m = /^Remove a counter from (~|target (?:creature|permanent|artifact|planeswalker))$/.exec(s))) return [c9('rmAny22', m[1] === '~' ? {} : { target: m[1].slice(7) as PermanentFilter })];
  return undefined;
});

/** Proliferare: un segnalino in più di ogni tipo sui permanenti scelti (`only`) o su tutti quelli adatti. */
export function proliferate(state: GameState, player: PlayerId, only?: Permanent[]) {
  for (const x of only ?? state.battlefield) {
    const mine = x.controller === player;
    if (mine && (x.counters ?? 0) > 0) addPlusCounters(state, x, 1);
    if (!mine && (x.counters ?? 0) < 0) x.counters = (x.counters ?? 0) - 1;
    if (mine && x.loyalty !== undefined && isType(x.obj, 'Planeswalker')) x.loyalty++;
    if (mine && x.obj.charge !== undefined) x.obj.charge++;
    if (mine && x.named) for (const k of Object.keys(x.named)) x.named[k]++;
  }
  for (const o of opponents(state, player)) if ((o.poison ?? 0) > 0) o.poison = (o.poison ?? 0) + 1;
  log(state, `${state.players[player].name} prolifera.`, player);
  refreshAttachments(state);
  fireTriggers(state, 'prolif22', state.battlefield.filter((x) => x.controller === player));
}

/** I tipi di segnalini presenti su un permanente. */
function counterKinds(x: Permanent): string[] {
  const ks: string[] = [];
  if ((x.counters ?? 0) > 0) ks.push('+1/+1');
  if ((x.counters ?? 0) < 0) ks.push('-1/-1');
  if ((x.loyalty ?? 0) > 0) ks.push('loyalty');
  for (const [k, v] of Object.entries(x.named ?? {})) if (v > 0) ks.push(k);
  return ks;
}

/** Toglie un segnalino di tipo `k`. */
function removeOne(state: GameState, x: Permanent, k: string, player: PlayerId) {
  if (k === '+1/+1') x.counters = (x.counters ?? 0) - 1;
  else if (k === '-1/-1') x.counters = (x.counters ?? 0) + 1;
  else if (k === 'loyalty') x.loyalty = Math.max(0, (x.loyalty ?? 0) - 1);
  else if (x.named?.[k]) x.named[k] -= 1;
  log(state, `Tolto un segnalino ${k} da ${nm(state, x.obj)}.`, player);
}

/** "Proliferate": un umano sceglie i permanenti (la risposta torna a pickPerms9 di game.ts). */
defineEffect({
  id: 'proliferate',
  resolve: ({ state, player, source }) => {
    const cands = state.battlefield.filter((x) => (x.counters ?? 0) !== 0 || x.loyalty !== undefined || (x.obj.charge ?? 0) > 0 || Object.values(x.named ?? {}).some((k) => k > 0));
    if (state.players[player].isHuman && cands.length) {
      askChoice(state, player, source, { kind: 'sacrifice', perm: source.id, ids: cands.map((x) => x.obj.id), why: 'proliferate' }, `${source.card.name}: proliferare. Scegli i permanenti che prendono un segnalino in più di ogni tipo.`);
      return true;
    }
    proliferate(state, player);
    return true;
  },
});

/** Sposta un segnalino da un tuo permanente a un altro permanente (prima scelta: da dove; poi: dove). */
defineEffect({
  id: 'moveCounter11',
  resolve: ({ state, player, source }) => {
    const from = state.battlefield.filter((x) => x.controller === player && ((x.counters ?? 0) !== 0 || Object.values(x.named ?? {}).some((v) => v > 0)));
    if (!from.length) return true;
    pickPerms11(state, player, source, 'moveCounter11:from', from, 'da quale tuo permanente sposti un segnalino?', 1, 1);
    return true;
  },
  pick: ({ state, player, choice, picks, ids, src }) => {
    if (choice.why === 'moveCounter11:from') {
      const from = findPerm(state, ids[picks[0]] ?? -1);
      const to = state.battlefield.filter((x) => x !== from && (x.controller === player || (!hasKw(x.obj, 'hexproof') && !hasKw(x.obj, 'shroud'))));
      if (!from || !to.length || !src) return true;
      pickPerms11(state, player, src, 'moveCounter11:to', [...to].sort((a, b) => Number(b.controller === player) - Number(a.controller === player)), 'su quale permanente lo sposti?', 1, 1, [0], from.obj.id);
      return true;
    }
    const from = findPerm(state, choice.n ?? -1);
    const to = findPerm(state, ids[picks[0]] ?? -1);
    if (!from || !to) return true;
    if ((from.counters ?? 0) > 0) {
      from.counters! -= 1;
      addPlusCounters(state, to, 1);
    } else if ((from.counters ?? 0) < 0) {
      from.counters! += 1;
      to.counters = (to.counters ?? 0) - 1;
    } else {
      const k = Object.keys(from.named ?? {}).find((n) => (from.named![n] ?? 0) > 0);
      if (!k) return true;
      from.named![k] -= 1;
      (to.named ??= {})[k] = (to.named[k] ?? 0) + 1;
    }
    log(state, `${state.players[player].name} sposta un segnalino da ${from.obj.card.name} a ${to.obj.card.name}.`, player);
    return true;
  },
});

/** Due segnalini +1/+1 su una o due tue creature. */
defineEffect({
  id: 'distribute11',
  resolve: ({ state, player, source }) => {
    const cs = creaturesOf(state, player);
    if (!cs.length) return true;
    pickPerms11(state, player, source, 'distribute11', [...cs].sort((a, b) => permValue0(b) - permValue0(a)), 'su quali creature (una o due) metti i due segnalini +1/+1?', 1, 2, [0]);
    return true;
  },
  pick: ({ state, picks, ids }) => {
    const xs = picks.map((i) => findPerm(state, ids[i] ?? -1)).filter((x): x is Permanent => !!x);
    if (xs.length === 1) addPlusCounters(state, xs[0], 2);
    else for (const x of xs) addPlusCounters(state, x, 1);
    return true;
  },
});

/** "Put its counters on target …": i segnalini +1/+1 che aveva il permanente uscito dal campo. */
defineEffect({
  id: 'moveCtr18',
  resolve: ({ state, source, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    const n = LKI18.get(source.id)?.c ?? 0;
    if (x && n > 0) addPlusCounters(state, x, n);
    return true;
  },
});

/** Un segnalino +1/+1 (o -1/-1 con m: 1) su ogni creatura del giocatore bersaglio. */
defineEffect<{ m?: number }>({
  id: 'ctrEachT21',
  resolve: ({ state, e, target }) => {
    if (target?.kind === 'player') for (const x of state.battlefield) if (x.controller === target.id && isCreature(x.obj)) addPlusCounters(state, x, e.m === 1 ? -1 : 1);
    return true;
  },
});

/** Un segnalino +1/+1 su ogni tua creatura che ne ha già. */
defineEffect({
  id: 'ctrEachMod21',
  resolve: ({ state, player }) => {
    for (const x of state.battlefield) if (x.controller === player && isCreature(x.obj) && (x.counters ?? 0) > 0) addPlusCounters(state, x, 1);
    return true;
  },
});

/** Toglie tutti i segnalini -1/-1 da ~ (m: 1) o dal soggetto. */
defineEffect<{ m?: number }>({
  id: 'rmMinus21',
  resolve: ({ state, player, source, e, item }) => {
    const x = e.m === 1 ? findPerm(state, source.id) : subj17(state, source, item, true);
    if (x && (x.counters ?? 0) < 0) {
      x.counters = 0;
      log(state, `${nm(state, x.obj)} perde tutti i segnalini -1/-1.`, player);
    }
    return true;
  },
});

/** Sposta un segnalino +1/+1 da ~ sulla creatura bersaglio. */
defineEffect({
  id: 'moveCtr21',
  resolve: ({ state, player, source, target }) => {
    const me = findPerm(state, source.id);
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!me || !x || (me.counters ?? 0) <= 0) return true;
    me.counters = (me.counters ?? 0) - 1;
    addPlusCounters(state, x, 1);
    log(state, `${nm(state, me.obj)} sposta un segnalino +1/+1 su ${nm(state, x.obj)}.`, player);
    return true;
  },
});

type Distribute = { left: number; max: number; hit: number[]; k: string; you: boolean; opp: boolean };

/** Chiede dove va il prossimo segnalino distribuito (al massimo `max` creature diverse). */
function distributeAsk(state: GameState, player: PlayerId, src: CardObject) {
  const dc = src.x11?.dc21 as Distribute;
  const distinct = new Set(dc.hit);
  const cs = state.battlefield.filter((x) => isCreature(x.obj) && (!dc.you || x.controller === player) && (!dc.opp || x.controller !== player) && !hasKw(x.obj, 'shroud') && !(hasKw(x.obj, 'hexproof') && x.controller !== player) && (distinct.size < dc.max || distinct.has(x.obj.id)));
  if (!cs.length) return;
  const good = dc.k === '+1/+1';
  const order = [...cs].sort((a, b) => (good ? Number(b.controller === player) - Number(a.controller === player) : Number(a.controller === player) - Number(b.controller === player)) || permValue0(b) - permValue0(a));
  pickPerms11(state, player, src, 'distCtr21', order, `${src.card.name}: su quale creatura metti il prossimo segnalino ${dc.k}? (ne restano ${dc.left})`, 1, 1, [0]);
}

/** "Distribute N +1/+1 (-1/-1) counters among …": un segnalino alla volta. */
defineEffect<{ n?: number; m?: number; s: string }>({
  id: 'distCtr21',
  resolve: ({ state, player, source, e }) => {
    const d = data<{ k: string; you: boolean; opp: boolean }>(e);
    bag(source).dc21 = { left: e.n === X_N ? source.xPaid ?? 0 : e.n ?? 1, max: e.m ?? 3, hit: [] as number[], ...d };
    distributeAsk(state, player, source);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    const dc = src.x11?.dc21 as Distribute | undefined;
    if (!dc) return true;
    const x = findPerm(state, ids[picks[0] ?? -1]);
    if (x) {
      dc.hit.push(x.obj.id);
      dc.left -= 1;
      if (dc.k === '+1/+1') addPlusCounters(state, x, 1);
      else x.counters = (x.counters ?? 0) - 1;
      log(state, `${nm(state, x.obj)} riceve un segnalino ${dc.k}.`, player);
      refreshAttachments(state);
    }
    if (dc.left > 0 && x) distributeAsk(state, player, src);
    else delete src.x11!.dc21;
    return true;
  },
});

/** Mette i segnalini scelti alla risoluzione (`bag(source).ctr23`) sul permanente `x`. */
function putChosen(state: GameState, player: PlayerId, source: CardObject, x: Permanent) {
  const c = (bag(source) as Record<string, unknown>).ctr23 as { k: string; n: number } | undefined;
  if (!c) return;
  if (c.k === '+1/+1') addPlusCounters(state, x, c.n);
  else addCounters(x, c.k, c.n);
  log(state, `${state.players[player].name} mette ${c.n} segnalino/i ${c.k} su ${nm(state, x.obj)}.`, player);
}

/** "Put N <tipo> counters on a <cosa> you control" (scelta alla risoluzione, senza bersaglio). */
defineEffect<{ n?: number; m?: number; s: string }>({
  id: 'ctrChoose23',
  resolve: ({ state, player, source, e }) => {
    const d = data<{ k: string; spec: string }>(e);
    const cands = state.battlefield.filter((x) => x.controller === player && permSpec18(x, d.spec) && !(e.m === 1 && x.obj.id === source.id));
    if (!cands.length) return true;
    (bag(source) as Record<string, unknown>).ctr23 = { k: d.k, n: e.n ?? 1 };
    if (cands.length === 1) putChosen(state, player, source, cands[0]);
    else pickPerms11(state, player, source, 'ctrChoose23', d.k === '-1/-1' ? worstFirst(cands).reverse() : [...cands].sort((a, b) => permValue0(b) - permValue0(a)), `su quale permanente metti ${e.n ?? 1} segnalino/i ${d.k}?`, 1, 1);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    const x = findPerm(state, ids[picks[0] ?? 0] ?? -1);
    if (x) putChosen(state, player, src, x);
    return true;
  },
});

/** "Remove a counter from ~ / target …": il tipo si sceglie se ce n'è più d'uno. */
defineEffect({
  id: 'rmAny22',
  resolve: ({ state, player, source, target }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : target ? undefined : findPerm(state, source.id);
    if (!x) return true;
    const ks = counterKinds(x);
    if (ks.length === 1) removeOne(state, x, ks[0], player);
    else if (ks.length > 1) askOpt10(state, player, source, { why: 'rmAny22', options: ks, min: 1, max: 1, ai: [0], ids: [x.obj.id] }, `quale segnalino togli da ${nm(state, x.obj)}?`);
    return true;
  },
  pick: ({ state, player, picks, ids, src }) => {
    if (!src) return false;
    const x = findPerm(state, ids[0] ?? -1);
    if (x) {
      const k = counterKinds(x)[picks[0] ?? 0];
      if (k) removeOne(state, x, k, player);
    }
    return true;
  },
});
