/** Ondata 29: altre abilità attivate: contromagie sulle abilità, copie di abilità, piccoli effetti di singole famiglie. */
import { cnt19, cond18, effectNeedsTarget, filterFrom, grantOk19, parseEffects, scriptFor, spec16Ok, sub16 } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import {
  addTemp, alivePlayers, askOpt10, bag, castSpec16, cmcOf, dealDamage, destroy, enterBattlefield, evalCountOf29, findPerm, hasKw, hasSubtype, host16, isCreature, isLand, isType, itPerm16,
  legalTargets, log, nm, permSpec18, pickCards11, pickPerms11, power, refreshAttachments, resolveEffects, rng, sacrifice, saveRng, shuffle16, st11, toughness, transformPerm,
} from '../game.ts';
import type { CardObject, GameState, PlayerId, StackItem, TargetRef } from '../types.ts';
import { NUM, X_N, num } from '../text.ts';
import { drawCards } from './draw.ts';
import { gainLife } from './life.ts';
import { become29 } from './w29-activated-become.ts';
import { shareType29 } from './w29-activated.ts';
import { targets29, tgt29 } from './w29-activated-prevent.ts';
import { c9, defineCost, defineEffect, defineFilter, defineFirst29, defineFirstLine, definePre29, defineRewrite, defineSentence29 } from './w29-reg-activated.ts';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const cnt = (t: string): string | undefined => { const c = cnt19(t); return c ? `c19:${JSON.stringify(c)}` : undefined; };
const tperm = (state: GameState, t: TargetRef | undefined | null) => (t?.kind === 'perm' ? findPerm(state, t.id) : undefined);

// ---------------------------------------------------------------------------------------------
// Contromagie: magie e abilità descritte (filtro `sp19:{"k29":…}` letto da counter19Ok)
// ---------------------------------------------------------------------------------------------

interface Ct { k29: 'spell' | 'all' | 'act' | 'trig'; sp?: string; src?: string; tg?: string[]; x?: boolean; mv?: 'disc'; nm?: boolean }
export function counter29Ok(state: GameState, player: PlayerId, it: StackItem, s: string): boolean {
  const f = JSON.parse(s) as Ct;
  if (it.choice || it.contLast || it.madness) return false;
  if (it.kind === 'spell' ? f.k29 !== 'spell' && f.k29 !== 'all' : f.k29 === 'spell' || (it.kind === 'ability' ? f.k29 === 'trig' : f.k29 === 'act')) return false;
  if (it.kind === 'spell' && (scriptFor(it.source.card).uncounterable || it.uncounterable10)) return false;
  if (f.sp && !castSpec16(it.source, f.sp)) return false;
  if (f.src && !castSpec16(it.source, f.src)) return false;
  if (f.x && !/\{X\}/.test(it.source.card.faces?.[0]?.manaCost ?? it.source.card.manaCost ?? '')) return false;
  if (f.tg && !(it.targets ?? []).some((t) => f.tg!.some((w) => {
    if (w === 'you') return t.kind === 'player' && t.id === player;
    const x = tperm(state, t);
    if (!x) return false;
    if (w === '~') return x.obj.id === CTSRC;
    return (!/ you control$/.test(w) || x.controller === player) && permSpec18(x, w.replace(/ you control$/, ''));
  }))) return false;
  return true;
}
let CTSRC = -1;
export function ctSource29(src: CardObject | undefined) { CTSRC = src?.id ?? -1; }
defineSentence29((s) => {
  const m = /^Counter target (.+?)(?: unless (?:its controller|that (?:spell|ability)'s controller) pays \{(\d+)\})?$/.exec(s);
  if (!m) return undefined;
  let t = m[1];
  const f: Ct = { k29: 'spell' };
  let k: RegExpExecArray | null;
  if ((k = / that targets (.+)$/.exec(t))) {
    const parts = k[1].split(/ or (?=an? |you\b|~)/).map((w) => w.replace(/^an? /, ''));
    const mine = / you control$/.test(k[1]);
    f.tg = parts.map((w) => (w === 'you' || w === '~' ? w : mine && !/ you control$/.test(w) ? `${w} you control` : w));
    if (!f.tg.every((w) => w === 'you' || w === '~' || spec16Ok(w.replace(/ you control$/, '')))) return undefined;
    t = t.slice(0, k.index);
  }
  if (/ with \{X\} in its mana cost$/.test(t)) { f.x = true; t = t.replace(/ with \{X\} in its mana cost$/, ''); }
  if ((k = / from an? ([a-z]+) source$/.exec(t))) { f.src = k[1]; t = t.slice(0, k.index); }
  if (t === 'spell or ability') f.k29 = 'all';
  else if (t === 'activated ability') f.k29 = 'act';
  else if (t === 'triggered ability') f.k29 = 'trig';
  else if ((k = /^(.*?) ?spell$/.exec(t))) { if (k[1]) { if (!spec16Ok(k[1])) return undefined; f.sp = k[1]; } } else return undefined;
  if (!f.tg && !f.src && !f.x && f.k29 === 'spell') return undefined;
  return [{ kind: 'counterSpecial', filter: `sp19:${JSON.stringify(f)}`, ...(m[2] && { un22: Number(m[2]) }) } as Effect];
});

/** Copie di abilità: più volte, o di fonti descritte in altri modi. */
defineSentence29((s) => {
  const m = /^Copy target (activated or triggered|triggered|activated) ability you control(?: from an? (.+?) source)?( twice| X times)?(?:\. You may choose new targets for the cop(?:y|ies))?$/.exec(s);
  if (!m || (m[2] && !spec16Ok(m[2]))) return undefined;
  const one = c9('copyAb21', { s: JSON.stringify({ k: m[1], src: m[2] ?? '' }) } as never);
  if (m[3] === ' X times') return [c9('rep29', { n: X_N, inner: [one] } as never)];
  return m[3] ? [one, structuredClone(one)] : [one];
});
defineEffect({ id: 'rep29', resolve: ({ state, player, source, e, item }) => { const inner = Array.from({ length: Math.max(0, Math.min(20, e.n ?? 0)) }, () => structuredClone(e.inner ?? [])).flat(); resolveEffects(state, player, source, inner, [], item); return true; } });

// ---------------------------------------------------------------------------------------------
// Copia con "this ability": il testo della riga va nella copia
// ---------------------------------------------------------------------------------------------

defineFirstLine((script, line, isSpell) => {
  if (isSpell || !/ becomes? a copy of [^.]*\bthis ability\b/.test(line) || /@THIS/.test(line)) return false;
  // Il testo originale, con ~, va aggiunto alle abilità della carta copiata.
  const s = sub16(line.replace(/\bthis ability\b/, '"~ can\'t be blocked by @THIS"').replace(/"~ can't be blocked by @THIS"/, '"@THIS"'), false);
  if (!s || s.activated.length !== 1 || s.triggers.length || s.manaAbilities.length) return false;
  const eff = JSON.parse(JSON.stringify(s.activated[0].effects).split('@THIS').join(JSON.stringify(JSON.stringify(line)).slice(3, -3))) as Effect[];
  script.activated.push({ ...s.activated[0], text: line, effects: eff });
  return true;
});

// ---------------------------------------------------------------------------------------------
// Segnalini diversi da +1/+1 e -1/-1 ("+1/+2", "-0/-1"): il bonus si conta da `named` (bonus29)
// ---------------------------------------------------------------------------------------------

const ODD = '([+-]\\d+\\/[+-]\\d+)';
const odd = (k: string) => !/^(?:\+1\/\+1|-1\/-1)$/.test(k);
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^Put (an?|two|three|X) ${ODD} counters? on (~|target .+?)(?:, where X is (.+))?$`).exec(s))) {
    const f = m[3] === '~' ? undefined : filterFrom(m[3].slice(7));
    if (m[3] !== '~' && !f) return undefined;
    const c = m[4] ? cnt(m[4].replace(/^that creature's mana value$/, "that creature's mana value")) : undefined;
    if (m[4] && !c) return undefined;
    if (!odd(m[2])) return f && m[2] === '+1/+1' ? [c9('plus16', { target: f, n: c ? 1 : m[1] === 'X' ? X_N : num(m[1]), ...(c && { count: c }) } as never)] : undefined;
    return [c9('oddCtr29', { s: m[2], n: c ? 1 : m[1] === 'X' ? X_N : num(m[1]), ...(f && { target: f }), ...(c && { count: c }) } as never)];
  }
  return undefined;
});
defineEffect({
  id: 'oddCtr29',
  resolve: ({ state, player, source, e, target }) => { const x = e.target ? tperm(state, target) : findPerm(state, source.id); const n = e.n ?? 1; if (x && n > 0) { (x.named ??= {})[String(e.s)] = (x.named?.[String(e.s)] ?? 0) + n; refreshAttachments(state); log(state, `${nm(state, x.obj)} prende ${n} segnalini ${e.s}.`, player); } return true; },
});
defineCost<{ k: string }>({
  id: 'oddCtr',
  read: (p) => { const m = new RegExp(`^Put a ${ODD} counter on ~$`).exec(p); return m && odd(m[1]) ? { k: m[1] } : undefined; },
  ok: () => true,
  pay: ({ state, perm, r }) => { (perm.named ??= {})[r.k] = (perm.named?.[r.k] ?? 0) + 1; refreshAttachments(state); },
});

// ---------------------------------------------------------------------------------------------
// Frasi una per una (ognuna con il suo effetto)
// ---------------------------------------------------------------------------------------------

defineFilter<object>({
  id: 'asmw',
  read: (f) => { const m = /^((?:attacking )?)Assembly-Worker(?: creature)?( you control)?$/.exec(f); return m ? { rest: `${m[1]}creature${m[2] ?? ''}`, r: {} } : undefined; },
  ok: ({ perm }) => hasSubtype(perm.obj, 'Assembly-Worker') || /\bAssembly-Worker\b/.test(perm.obj.card.typeLine),
});
defineFilter<object>({
  id: 'swamp',
  read: (f) => { const m = /^non-(Swamp|Island|Forest|Plains|Mountain) land( .+)?$/.exec(f); return m ? { rest: `land${m[2] ?? ''}`, r: { t: m[1] } } : undefined; },
  ok: ({ perm, r }) => !hasSubtype(perm.obj, (r as { t: string }).t),
});
defineFilter<object>({
  id: 'welder',
  read: (f) => (f === 'artifact whose controller has an artifact card in their graveyard' ? { rest: 'artifact', r: {} } : undefined),
  ok: ({ state, perm }) => state.players[perm.controller].graveyard.some((o) => isType(o, 'Artifact')),
});

defineEffect({
  id: 'fx29',
  resolve: ({ state, player, source, e, target, item }) => {
    const p = state.players[player];
    const me = findPerm(state, source.id);
    const x = tperm(state, target);
    const ts = targets29(source);
    const k = String(e.s).split('|');
    switch (k[0]) {
      case 'skite': {
        const it = target?.kind === 'stack' ? state.stack.find((i) => i.id === target.id) : undefined;
        if (!it?.targets?.length || !me) return true;
        const needs = it.effects.filter(effectNeedsTarget);
        // Il primo bersaglio che può diventare ~ (se più d'uno, uno qualsiasi basta).
        const i = it.targets.findIndex((t, j) => t.id !== me.obj.id && needs[j] && legalTargets(state, it.controller, needs[j], it.source).some((y) => y.kind === 'perm' && y.id === me.obj.id));
        if (i < 0) { log(state, `${nm(state, source)} non è un bersaglio valido.`, player); return true; }
        it.targets = it.targets.map((t, j) => (j === i ? { kind: 'perm', id: me.obj.id } : t));
        log(state, `${it.source.card.name} ora bersaglia ${nm(state, source)}.`, player);
        return true;
      }
      case 'shareUnb': {
        const [a, b] = [tperm(state, ts[0]), tperm(state, ts[1])];
        if (a && b && shareType29(a, b)) for (const y of [a, b]) resolveEffects(state, player, source, [c9('unblockable', { target: 'creature' } as never)], [{ kind: 'perm', id: y.obj.id }], item);
        return true;
      }
      case 'saveTwo': {
        const cs = state.battlefield.filter((y) => isCreature(y.obj));
        const ord = [...cs].sort((a, b) => Number(b.controller === player) - Number(a.controller === player) || power(b) + cmcOf(b.obj) - power(a) - cmcOf(a.obj));
        pickPerms11(state, player, source, 'saveTwo29', ord, 'quali creature salvi (fino a due)? Le altre vengono distrutte', 0, 2, ord.flatMap((y, i) => (y.controller === player && i < 2 ? [i] : [])));
        return true;
      }
      case 'draw2': for (const t of ts) if (t?.kind === 'player') drawCards(state, t.id, e.n ?? 1); return true;
      case 'kwain': {
        const ps = alivePlayers(state);
        for (const q of ps) if (!q.isHuman) { drawCards(state, q.id, 1); gainLife(state, q.id, 1); }
        for (const q of ps) if (q.isHuman) askOpt10(state, q.id, source, { why: 'kwain29', options: ['Pesca una carta e guadagna 1 punto vita', 'Non pescare'], min: 1, max: 1, ai: [0] }, 'peschi?');
        return true;
      }
      case 'forge': if (x) { if (isCreature(x.obj)) resolveEffects(state, player, source, [c9('plus16', { target: 'permanent', n: 1 } as never)], [{ kind: 'perm', id: x.obj.id }], item); if (isType(x.obj, 'Planeswalker')) x.loyalty = (x.loyalty ?? 0) + 1; refreshAttachments(state); } return true;
      case 'peekRand': {
        if (target?.kind !== 'player') return true;
        const q = state.players[target.id];
        if (!q.hand.length) return true;
        const r = rng(state); const o = q.hand[r.int(q.hand.length)]; saveRng(state, r);
        log(state, p.isHuman ? `${p.name} vede ${o.card.name} nella mano di ${q.name}.` : `${p.name} guarda una carta a caso nella mano di ${q.name}.`, player);
        return true;
      }
      case 'xform': {
        const c = Number(k[2]);
        if (!me || (me.named?.[k[1]] ?? 0) < c) return true;
        me.named![k[1]] = 0;
        transformPerm(state, me);
        log(state, `${k[1]}: i segnalini vengono tolti e ${nm(state, me.obj)} si trasforma.`, player);
        if (e.inner?.length) resolveEffects(state, player, me.obj, e.inner, [], item);
        return true;
      }
      case 'jtms': {
        if (target?.kind !== 'player') return true;
        const q = state.players[target.id];
        const o = q.library[0];
        if (!o) return true;
        bag(source).jt29 = q.id;
        const good = !isLand(o) && cmcOf(o) >= 3;
        askOpt10(state, player, source, { why: 'jtms29', options: [`Lascia ${o.card.name} in cima`, 'Mettila in fondo'], min: 1, max: 1, ai: [(q.id === player) === good ? 0 : 1] }, `la prima carta di ${q.name} è ${o.card.name}: dove va?`);
        return true;
      }
      case 'jult': { if (target?.kind !== 'player') return true; const q = state.players[target.id]; q.exile.push(...q.library.splice(0)); q.library.push(...q.hand.splice(0)); shuffle16(state, q.library); log(state, `Il grimorio di ${q.name} viene esiliato: la sua mano diventa il grimorio.`, player); return true; }
      case 'anyP': {
        const ps = alivePlayers(state);
        bag(source).anyP29 = JSON.stringify(e.inner ?? []);
        askOpt10(state, player, source, { why: 'anyP29', options: ps.map((q) => q.name), min: 0, max: ps.length, ai: ps.flatMap((q, i) => ((q.id === player) === (k[1] === 'good') ? [i] : [])), ids: ps.map((q) => q.id) }, 'quali giocatori bersagli?');
        return true;
      }
      case 'anyC': {
        const cs = legalTargets(state, player, { kind: 'destroy', target: k[2] } as Effect, source).map((t) => findPerm(state, t.id)!).filter(Boolean).sort((a, b) => Number(b.controller === player) - Number(a.controller === player) || power(b) - power(a));
        const n = k[1] === 'any' ? cs.length : Math.max(0, evalCountOf29(state, player, k.slice(3).join('|'), source));
        if (!cs.length || n < 1) return true;
        bag(source).anyC29 = JSON.stringify(e.inner ?? []);
        pickPerms11(state, player, source, 'anyC29', cs, `quali scegli${k[1] === 'any' ? '' : ` (fino a ${n})`}?`, 0, n, cs.flatMap((y, i) => (y.controller === player && i < n ? [i] : [])));
        return true;
      }
      case 'chProt': { if (!x) return true; bag(source).chp29 = x.obj.id; askOpt10(state, player, source, { why: 'chProt29', options: ['creatures', 'artifacts', 'enchantments', 'instants', 'sorceries', 'planeswalkers', 'lands'], min: 1, max: 1, ai: [0] }, 'protezione da quale tipo di carta?'); return true; }
      case 'pm': { const h = k[3] === 'host' ? host16(state, source) : x; if (!h) return true; bag(source).pm29 = [h.obj.id, k[1], k[2], e.n ?? 1]; const good = h.controller === player; askOpt10(state, player, source, { why: 'pm29', options: [k[1], k[2]].map((o) => o.replaceAll('X', String(e.n ?? 1))), min: 1, max: 1, ai: [good ? 0 : 1] }, `che bonus dai a ${h.obj.card.name}?`); return true; }
      case 'welder': {
        if (!x) return true;
        const q = state.players[x.controller];
        const cs = q.graveyard.filter((o) => isType(o, 'Artifact')).sort((a, b) => (q.id === player ? cmcOf(b) - cmcOf(a) : cmcOf(a) - cmcOf(b)));
        if (!cs.length) return true;
        bag(source).weld29 = x.obj.id;
        pickCards11(state, player, source, 'weld29', cs, `quale artefatto torna al posto di ${x.obj.card.name}?`, 1, 1, [0]);
        return true;
      }
      case 'retLater': {
        const id = k[1] === 'self' ? source.id : item?.subject ?? x?.obj.id;
        if (id === undefined) return true;
        (st11(state).ret17 ??= []).push({ id, ctl: k[2] === 'you' ? player : -1, turn: state.turn, step: state.step, gy29: true, ...(k[3] === 'tapped' && { tap29: true }) });
        return true;
      }
      case 'getMine': { if (me) { me.controller = player; refreshAttachments(state); log(state, `${p.name} prende il controllo di ${nm(state, me.obj)}.`, player); } return true; }
      case 'shufLib': { if (target?.kind === 'player') { shuffle16(state, state.players[target.id].library); log(state, `${state.players[target.id].name} rimescola il grimorio.`, player); } return true; }
      case 'halfDmg': { const n = e.n ?? 0; if (target) dealDamage(state, source, target, Math.floor(n / 2), hasKw(source, 'deathtouch')); dealDamage(state, source, { kind: 'player', id: player }, Math.ceil(n / 2)); return true; }
      case 'dmgOwnerMv': { if (!x) return true; const c = x.controller, v = cmcOf(x.obj); destroy(state, x); dealDamage(state, source, { kind: 'player', id: c }, v); return true; }
      case 'ctrlSac': { if (x) { const c = x.controller; sacrifice(state, x); log(state, `${state.players[c].name} sacrifica ${nm(state, x.obj)}.`, c); } return true; }
      default: return false;
    }
  },
});
defineEffect({ id: 'saveTwo29', resolve: () => true, pick: ({ state, picks, ids }) => { const keep = new Set(picks.map((i) => ids[i])); for (const y of state.battlefield.filter((z) => isCreature(z.obj) && !keep.has(z.obj.id))) destroy(state, y); return true; } });
defineEffect({ id: 'kwain29', resolve: () => true, pick: ({ state, player, picks }) => { if (picks[0] === 0) { drawCards(state, player, 1); gainLife(state, player, 1); } return true; } });
defineEffect({ id: 'jtms29', resolve: () => true, pick: ({ state, src, picks }) => { const q = state.players[Number(src?.x11?.jt29 ?? 0)]; if (picks[0] === 1) { const o = q.library.shift(); if (o) { q.library.push(o); log(state, `La prima carta di ${q.name} va in fondo al grimorio.`, q.id); } } return true; } });
defineEffect({ id: 'anyP29', resolve: () => true, pick: ({ state, player, src, picks, ids }) => { if (src) for (const i of picks) resolveEffects(state, player, src, JSON.parse(String(src.x11?.anyP29)) as Effect[], [{ kind: 'player', id: ids[i] }]); return true; } });
defineEffect({ id: 'anyC29', resolve: () => true, pick: ({ state, player, src, picks, ids }) => { if (src) for (const i of picks) resolveEffects(state, player, src, JSON.parse(String(src.x11?.anyC29)) as Effect[], [{ kind: 'perm', id: ids[i] }]); return true; } });
defineEffect({ id: 'chProt29', resolve: () => true, pick: ({ state, player, src, choice, picks }) => { const x = src && findPerm(state, Number(src.x11?.chp29 ?? -1)); if (x) { addTemp(x, 0, 0, [`g19:Protection from ${choice.options[picks[0] ?? 0]}` as never]); refreshAttachments(state); log(state, `${nm(state, x.obj)} ha protezione da ${choice.options[picks[0] ?? 0]} fino a fine turno.`, player); } return true; } });
defineEffect({
  id: 'pm29', resolve: () => true,
  pick: ({ state, player, src, picks }) => { const [id, a, b, n] = (src?.x11?.pm29 ?? []) as [number, string, string, number]; const x = findPerm(state, id); if (x) { const [p, t] = (picks[0] === 1 ? b : a).split('/').map((v) => Number(v.replace('X', String(n)))); addTemp(x, p, t); refreshAttachments(state); log(state, `${nm(state, x.obj)} prende ${p}/${t}.`, player); } return true; },
});
defineEffect({
  id: 'weld29', resolve: () => true,
  pick: ({ state, src, picks, ids }) => { const x = src && findPerm(state, Number(src.x11?.weld29 ?? -1)); if (!x) return true; const q = state.players[x.controller]; const o = q.graveyard.find((c) => c.id === ids[picks[0] ?? 0]); if (!o) return true; sacrifice(state, x); q.graveyard.splice(q.graveyard.indexOf(o), 1); enterBattlefield(state, o, q.id); log(state, `${q.name} sacrifica ${x.obj.card.name} e rimette sul campo ${o.card.name}.`, q.id); return true; },
});

const fx = (s: string, extra: object = {}): Effect[] => [c9('fx29', { s, ...extra } as never)];
const VERB: Record<string, string> = { mill: 'mills', lose: 'loses', sacrifice: 'sacrifices', draw: 'draws', discard: 'discards', gain: 'gains', get: 'gets', exile: 'exiles' };
defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if (/^Change (?:a|the) target of target spell(?: or ability)?(?: that targets only ~| with a single target)? to ~$/.test(s)) return fx('skite', { target: 'spell' });
  if (/^Two target creatures you control that share a creature type can't be blocked this turn$/.test(s)) return [...tgt29(['target creature you control', 'another target creature you control'])!, ...fx('shareUnb')];
  if (/^Choose up to two creatures, then destroy the rest$/.test(s)) return fx('saveTwo');
  if ((m = /^Two target players each draw (a card|two cards)$/.exec(s))) return [...tgt29(['target player', 'target player'])!, ...fx('draw2', { n: m[1] === 'a card' ? 1 : 2 })];
  if (/^Each player may draw a card, then each player who drew a card this way gains 1 life$/.test(s)) return fx('kwain');
  if (/^Choose target commander that entered this turn\. Put a \+1\/\+1 counter on (?:it|~|that creature) if it's a creature and a loyalty counter on (?:it|~|that creature) if it's a planeswalker$/.test(s)) return fx('forge', { target: filterFrom('commander that entered this turn') });
  if (/^Look at a card at random in target player's hand$/.test(s)) return fx('peekRand', { target: 'player' });
  if (/^Look at the top card of target player's library\. You may put that card on the bottom of that player's library$/.test(s)) return fx('jtms', { target: 'player' });
  if (/^Exile all cards from target player's library, then that player shuffles their hand into their library$/.test(s)) return fx('jult', { target: 'player' });
  if ((m = /^Choose any number of target creatures\. Each of those creatures (gains? [^.]+)$/.exec(s))) { const r = parseEffects(`Target creature ${m[1]}.`); return r?.length === 1 && effectNeedsTarget(r[0]) ? fx('anyC|any|creature', { inner: r }) : undefined; }
  if ((m = /^Up to X target (creatures you control|creatures) (?:each )?(get|gain) (.+), where X is (.+?)(?: as you activate this ability)?$/.exec(s))) { const c = cnt(m[4]); const r = parseEffects(`Target creature ${m[2]}s ${m[3].replace(/ and gain /, ' and gains ')}.`); return c && r?.length && effectNeedsTarget(r[0]) && r.filter(effectNeedsTarget).length === 1 ? fx(`anyC|n|${m[1].replace('creatures', 'creature')}|${c}`, { inner: r }) : undefined; }
  if (/^Another target creature you control gains protection from the card type of your choice until end of turn$/.test(s)) return fx('chProt', { target: 'another creature you control' });
  if ((m = /^(Target creature|Enchanted creature|Equipped creature) gets ([+-]\d+\/[+-]\d+|\+X\/\+X) or ([+-]\d+\/[+-]\d+|-X\/-X) until end of turn(?:, where X is (.+))?$/.exec(s))) { const c = m[4] ? cnt(m[4]) : undefined; if (m[4] && !c) return undefined; return fx(`pm|${m[2]}|${m[3]}${m[1] === 'Target creature' ? '' : '|host'}`, { ...(m[1] === 'Target creature' && { target: 'creature' }), n: 1, ...(c && { count: c }) }); }
  if (/^Choose target artifact a player controls and target artifact card in that player's graveyard\. If both targets are still legal as this ability resolves, that player simultaneously sacrifices the artifact and returns the artifact card to the battlefield$/.test(s)) return fx('welder', { target: filterFrom('artifact whose controller has an artifact card in their graveyard') });
  if (/^Return (?:it|~) to the battlefield tapped under its owner's control at the beginning of the next end step$/.test(s)) return fx('retLater|self|owner|tapped');
  if (/^Return that card to the battlefield at the beginning of the next end step$/.test(s)) return fx('retLater|subj|owner');
  if (/^Gain control of ~$/.test(s)) return fx('getMine');
  if (/^Target player shuffles$/.test(s)) return fx('shufLib', { target: 'player' });
  if (/^~ deals half X damage, rounded down, to any target, and half X damage, rounded up, to you$/.test(s)) return fx('halfDmg', { target: 'any', n: X_N });
  if (/^Destroy target artifact\. ~ deals damage to that artifact's controller equal to the artifact's mana value$/.test(s)) return fx('dmgOwnerMv', { target: 'artifact' });
  if ((m = /^Target (artifact creature|creature|artifact)'s controller sacrifices it$/.exec(s))) return fx('ctrlSac', { target: m[1] });
  if ((m = /^You may play the exiled card without paying its mana cost if (.+)$/.exec(s))) { const c = cond18(m[1]); return c ? [c9('if19', { s: JSON.stringify({ s: c, k: 1 }) } as never), c9('hideawayPlay11', { s: 'ok29' } as never)] : undefined; }
  if (/^The "legend rule" doesn't apply to permanents you control this turn$/.test(s)) return [c9('legendOff30')];
  if ((m = /^~'s base (power|toughness) becomes equal to (.+)$/.exec(s))) { const t = /^target (.+?)'s power$/.exec(m[2]); if (t) { const f = filterFrom(t[1]); return f ? [c9('basePow29', { target: f, s: m[1] } as never)] : undefined; } const c = cnt(m[2]); return c && !/target/.test(m[2]) ? [c9('basePow29', { s: `${m[1]}|perm`, n: 1, count: c } as never)] : undefined; }
  if ((m = /^Until end of turn, ~'s base (power|toughness) becomes equal to (.+)$/.exec(s))) { const c = cnt(m[2]); return c ? [c9('basePow29', { s: `${m[1]}|eot`, n: 1, count: c } as never)] : undefined; }
  // Un X fisso scritto dentro la frase del danno.
  if ((m = /^~ deals damage equal to (\d+) plus (the sacrificed .+?'s mana value) to any target$/.exec(s))) return parseEffects(`~ deals X damage to any target, where X is ${m[1]} plus ${m[2]}.`);
  if ((m = /^Roll a (d\d+) and create a number of (.+?) tokens equal to the result$/.exec(s))) return parseEffects(`Roll a ${m[1]}. Create a number of ${m[2]} tokens equal to the result.`);
  if ((m = /^Draw cards equal to (the sacrificed creature's toughness), then discard cards equal to its power$/.exec(s))) { const a = cnt("the sacrificed creature's toughness"), b = cnt("the sacrificed creature's power"); return a && b ? [{ kind: 'draw', n: 1, count: a }, { kind: 'discard', n: 1, count: b } as unknown as Effect] : undefined; }
  if (/^Shuffle your graveyard and hand into your library, then draw seven cards$/.test(s)) return parseEffects('Shuffle your hand and graveyard into your library, then draw seven cards.');
  // "Until end of turn, target X gains K, can attack …, and assigns …": tutto sullo stesso bersaglio.
  if ((m = /^Until end of turn, target (.+?) ((?:gains|gets) .+)$/.exec(s)) && /can attack as though|assigns combat damage/.test(m[2])) {
    const f = filterFrom(m[1]);
    const kws: string[] = [];
    let p = 0, t = 0;
    const hold: string[] = [];
    const body = m[2].replace(/"([^"]+)"/g, (_x, q: string) => { hold.push(q.replace(/[.,]$/, '')); return `@${hold.length - 1}@`; });
    for (const part of body.split(/,? and (?=gains|can|assigns|gets)|, (?=gains|can|assigns|gets)/)) {
      let k: RegExpExecArray | null;
      if ((k = /^gets ([+-]\d+)\/([+-]\d+)$/.exec(part))) { p = Number(k[1]); t = Number(k[2]); } else if ((k = /^gains @(\d+)@$/.exec(part))) { if (!grantOk19(hold[Number(k[1])])) return undefined; kws.push(`g19:${hold[Number(k[1])]}`); } else if ((k = /^gains (haste|flying|trample|menace|vigilance)$/.exec(part))) kws.push(k[1]); else { const g = `~ ${part}`; if (!grantOk19(g)) return undefined; kws.push(`g19:${g}`); }
    }
    return f ? [{ kind: 'pump', power: p, toughness: t, keywords: kws as never[], target: f } as Effect] : undefined;
  }
  return undefined;
});
defineEffect({
  id: 'basePow29',
  resolve: ({ state, player, source, e, target }) => { const me = findPerm(state, source.id); if (!me) return true; const [w, u] = String(e.s).split('|'); const x = tperm(state, target); const v = e.target ? (x ? Math.max(0, power(x)) : undefined) : e.n ?? 0; if (v === undefined) return true; become29(state, me, w === 'power' ? { p: v } : { t: v }, u === 'eot' ? 'eot' : 'perm', player, source.id); refreshAttachments(state); log(state, `${nm(state, me.obj)} ora è ${power(me)}/${toughness(me)}.`, player); return true; },
});

definePre29((t) => t
  .replace(/\bnamed Kobolds of ~/, 'named Kobolds of Kher Keep')
  .replace(/^(Untap all attacking creatures\. )They gain /, '$1Attacking creatures gain ')
  .replace(/(If a )permanent (dealt damage this way would die this turn, exile it instead)/, '$1creature $2')
  .replace(/^Exile ~\. Return it to the battlefield tapped/, 'Exile ~. Return ~ to the battlefield tapped')
  .replace(/^(You may cast target .+? card(?: with mana value \d+ or less)? from your graveyard)\. (If that spell)/, '$1 this turn. $2'));
/** Una carta creatura lanciata dal cimitero in questo turno: la carta si sceglie subito. */
defineSentence29((s) => { const m = /^You may cast (?:target (.+?) card|an? (.+?) spell) from your graveyard this turn$/.exec(s); const sp = m?.[1] ?? m?.[2]; return sp && spec16Ok(sp) && /creature/.test(sp) ? [c9('gyCast21', { s: sp, n: 0 } as never)] : undefined; });
/** Righe scritte in un altro ordine. */
defineRewrite((l) => {
  const out: string[][] = [];
  const add = (re: RegExp, to: string) => { if (re.test(l)) out.push([l.replace(re, to)]); };
  add(/^((?:[^:"]*, )?)(Remove [a-z]+ (?:[a-z]+|\+1\/\+1) counters? from ~) and exile it: /, '$1$2, Exile ~: ');
  add(/^((?:[^:"]*, )?)(Remove [a-z]+ (?:[a-z]+|\+1\/\+1) counters? from ~) and return it to its owner's hand: /, "$1$2, Return ~ to its owner's hand: ");
  if (/\bKing Darien\b/.test(l)) out.push([l.replace(/\bKing Darien\b/g, '~')]);
  { const m = /^(.*?)Sacrifice (an? [a-z]+ creature), (an? [a-z]+ creature), and (an? [a-z]+ creature): (.+)$/.exec(l); if (m) out.push([`${m[1]}Sacrifice ${m[2]}, Sacrifice ${m[3]}, Sacrifice ${m[4]}: ${m[5]}`]); }
  return out.length ? out : undefined;
});
defineFirst29((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^(?:Then i|I)f (?:~ has|there are) (\w+) or more ([a-z]+) counters on (?:it|~), remove (?:those counters|them|all of them|all \w+ counters from it)(?:, | and )(?:and )?transform (?:it|~)(?:, (?:and |then )([^.]+))?$/.exec(s)) && NUM[m[1]]) { const inner = m[3] ? parseEffects(`${cap(m[3].replace(/^untap it$/, 'untap ~'))}.`) : []; return inner ? fx(`xform|${m[2]}|${NUM[m[1]]}`, { ...(inner.length && { inner }) }) : undefined; }
  return undefined;
});
defineFirst29((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^Any number of target players each ([a-z]+) ([^.]+)$/.exec(s)) && VERB[m[1]]) { const r = parseEffects(`Target player ${VERB[m[1]]} ${m[2].replace(/ and (sacrifice|discard|lose|mill|draw) /, (_x, v: string) => ` and ${VERB[v]} `).replace(/ of their choice$/, '')}.`); return r && r.filter(effectNeedsTarget).length >= 1 && effectNeedsTarget(r[0]) && r.filter(effectNeedsTarget).length === 1 ? fx(`anyP|${/^(?:draw|gain)$/.test(m[1]) ? 'good' : 'bad'}`, { inner: r }) : undefined; }
  return undefined;
});
// "Put each creature card exiled with ~ onto the battlefield … with a flying counter on it. Each of them is a 1/1 Spirit in addition to its other types."
defineFirst29((s) => {
  const m = /^Put each (.*?)cards? exiled with ~ onto the battlefield under your control with an? ([a-z]+) counter on (?:it|~)\. Each of them is a (\d+)\/(\d+) ([A-Z][a-z]+) in addition to its other types$/.exec(s);
  return m && (!m[1].trim() || spec16Ok(m[1].trim())) ? [c9('gy29', { s: JSON.stringify({ z: 'exw', ...(m[1].trim() && { sp: m[1].trim() }), n: 99, all: true, to: 'bf', ctr: m[2], mod: { p: Number(m[3]), t: Number(m[4]), subs: [m[5]], keepSubs: true, keep: true } }) } as never)] : undefined;
});
