/**
 * Ondata 30, area "statics": mentre un permanente entra.
 *
 * - `ch30`   le scelte ("As ~ enters, choose a player / a number / odd or even …") e gli effetti da fare entrando;
 * - `stop30` permanenti che non possono entrare, o che entrano solo sacrificando qualcosa;
 * - `open30` carte da rivelare nella mano iniziale.
 * Il giocatore scelto è `enchantedPlayer` (come le Maledizioni): "the chosen player" si legge come "enchanted player".
 */
import { vita32 } from './registry.ts';
import { effectNeedsTarget, parseEffects, scriptFor, withX } from '../abilities.ts';
import type { CardScript, Effect } from '../abilities.ts';
import {
  askOpt10, bag, castSpec16, cmcOf, enterBattlefield, findPerm, isLand, isType, log, nm, opponents, permSpec18, permValue0, power, pushStack, refreshAttachments, resolveEffects, rng, sacrifice, saveRng, scriptX29, st11,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { defineCond, defineCount, defineEffect, defineFirstLine, defineRewrite } from './w30-reg-statics.ts';
import { any30, type G30, grp30, num30, rules30, x30 } from './w30-statics-lib.ts';
import { rules28 } from './restrict.ts';
import { desc29 } from './w29-statics.ts';

type Ch30 = { k: 'pl' | 'num' | 'odd' | 'ct' | 'type' | 'lt' | 'fx' | 'life' | 'cr' | 'anchor' | 'sacAny'; a?: number; b?: number; opts?: string[]; rnd?: boolean; opp?: boolean; g?: G30[]; e?: Effect[]; may?: boolean; note?: boolean; perm?: boolean; c?: string; sp?: string; mul?: number };
const BASIC = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
/** "~" compreso: effetti senza bersagli da fare subito. */
const now30 = (t: string): Effect[] | undefined => { const e = parseEffects(`${t.charAt(0).toUpperCase()}${t.slice(1).replace(/\.$/, '')}.`); return e && !e.some(effectNeedsTarget) ? e : undefined; };

defineFirstLine((script: CardScript, line: string, isSpell: boolean) => {
  if (isSpell) return false;
  const l = line.replace(/\.$/, '').replace(/^[A-Z][\w' ]+ — (?=As ~ enters)/, '');
  const add = (r: Ch30) => x30(script, 'ch30', r);
  let m = /^As ~ enters, (.+)$/.exec(l);
  if (!m) return false;
  let t = m[1];
  // "look at an opponent's hand, then choose …": la mano degli avversari qui è già considerata dall'IA; l'umano la vede nel registro.
  if (/^look at an opponent's hand, then /.test(t)) { t = t.replace(/^look at an opponent's hand, then /, ''); add({ k: 'fx', note: true }); }
  if (/^choose a player$/.test(t)) return add({ k: 'pl' });
  if (/^(?:secretly )?choose an opponent$/.test(t)) return add({ k: 'pl', opp: true });
  if ((m = /^choose a number(?: between (\d+) and (\d+))?$/.exec(t))) return add({ k: 'num', a: Number(m[1] ?? 0), b: Number(m[2] ?? 20) });
  if (/^choose 2, 3, or 4 at random$/.test(t)) return add({ k: 'num', a: 2, b: 4, rnd: true });
  if (/^choose odd or even$/.test(t)) return add({ k: 'odd' });
  if ((m = /^choose a card type(?: other than (creature or land|creature))?$/.exec(t))) { const no = (m[1] ?? '').split(' or '); return add({ k: 'ct', opts: ['artifact', 'creature', 'enchantment', 'instant', 'sorcery', 'planeswalker', 'land'].filter((x) => !no.includes(x)) }); }
  if (/^choose artifact, enchantment, instant, sorcery, or planeswalker$/.test(t)) return add({ k: 'ct', opts: ['artifact', 'enchantment', 'instant', 'sorcery', 'planeswalker'] });
  if ((m = /^choose ((?:[A-Z][a-z]+, )+)or ([A-Z][a-z]+)$/.exec(t))) return add({ k: 'type', opts: [...m[1].split(', ').filter(Boolean), m[2]] });
  if (/^choose any card name$/.test(t) && !script.chooseName21) { script.chooseName21 = ''; return true; }
  if ((m = /^choose a (basic )?land type(?:\. Then you may pay (\d+) life\. If you don't, it enters tapped)?$/.exec(t))) {
    if (m[2]) { if (script.entersTappedUnless) return false; script.entersTappedUnless = { kind: 'payLife', n: Number(m[2]) }; }
    return add({ k: 'lt', opts: m[1] ? BASIC : [...BASIC, 'Desert', 'Gate', 'Cave'] });
  }
  if ((m = /^(you may )?pay any amount of life$/.exec(t))) return add({ k: 'life' });
  if (/^note your life total$/.test(t)) return add({ k: 'life', note: true });
  if ((m = /^(you may )?choose (another|an?) (.+)$/.exec(t))) { const g = grp30(`${m[2] === 'another' ? 'Other ' : ''}${m[3]}`); return g && !/\b(?:color|type|name|player|opponent|number|card)\b/.test(m[3]) ? add({ k: 'cr', g, ...(m[1] && { may: true }) }) : false; }
  if ((m = /^(?:you may )?sacrifice any number of (.+?)(?:\. (?:If you do, it|~) enters with (that many|twice that many) (?:additional )?\+1\/\+1 counters on it)?$/.exec(t))) { const sp = desc29(m[1]); return sp ? add({ k: 'sacAny', sp, ...(m[2] && { mul: m[2] === 'that many' ? 1 : 2 }) }) : false; }
  // Effetti normali fatti mentre entra ("discard your hand", "sacrifice all lands you control").
  let c: string | undefined;
  if ((m = /^if it was kicked, (.+)$/.exec(t))) { c = 'kicked'; t = m[1]; }
  if (/\b(?:choose|becomes?|your choice|roll|flip|instead|chosen|it enters|~ enters|turn all|for each time|remove|X)\b/.test(t)) return false;
  const e = now30(t);
  return e ? add({ k: 'fx', e, ...(c && { c }) }) : false;
});
/** "the chosen player" = "enchanted player": il resto del motore lo sa già fare. */
defineRewrite((l) => {
  if (!/\b[Tt]he chosen player\b/.test(l)) return undefined;
  let t = l.replace(/^At the beginning of the chosen player's/, "At the beginning of enchanted player's").replace(/\bthe chosen player\b/g, 'enchanted player').replace(/\bThe chosen player\b/g, 'Enchanted player');
  t = t.replace(/^(Whenever enchanted player [^,]+, )/, '$1');
  return [[t]];
});
const best = (state: GameState, ctl: PlayerId): number => { const os = opponents(state, ctl); return os.length ? [...os].sort((a, b) => a.life - b.life || b.hand.length - a.hand.length)[0].id : ctl; };
/** Le scelte e gli effetti mentre entra (dopo essere arrivato sul campo, prima degli inneschi). */
export function choose30(state: GameState, x: Permanent) {
  if (x.obj.token || x.obj.faceDown) return;
  const ctl = x.controller;
  const P = state.players;
  rules28<Ch30>(x, 'ch30').forEach((r, i) => {
    const ask = (options: string[], ai: number, ids: number[], text: string) => askOpt10(state, ctl, x.obj, { why: 'ch30', options, min: r.may ? 0 : 1, max: 1, ai: ai < 0 ? [] : [ai], ids, n: i }, text);
    switch (r.k) {
      case 'pl': { const ps = r.opp ? opponents(state, ctl) : [...opponents(state, ctl), P[ctl]]; if (ps.length) ask(ps.map((p) => p.name), Math.max(0, ps.findIndex((p) => p.id === best(state, ctl))), ps.map((p) => p.id), r.opp ? 'scegli un avversario.' : 'scegli un giocatore.'); break; }
      case 'num': {
        if (r.rnd) { const g = rng(state); bag(x).num30 = r.a! + g.int(r.b! - r.a! + 1); saveRng(state, g); log(state, `${nm(state, x.obj)}: a caso esce ${x.x11!.num30}.`, ctl); break; }
        const ns = Array.from({ length: r.b! - r.a! + 1 }, (_y, k) => r.a! + k);
        // L'IA sceglie il valore di mana più comune tra le carte viste degli avversari (di solito 2 o 3).
        const cnt = (n: number) => P.filter((p) => p.id !== ctl).reduce((s, p) => s + [...p.graveyard, ...state.battlefield.filter((y) => y.controller === p.id).map((y) => y.obj)].filter((o) => !isLand(o) && cmcOf(o) === n).length, 0) + (n === 2 ? 0.5 : 0);
        ask(ns.map(String), ns.indexOf([...ns].sort((a, b) => cnt(b) - cnt(a))[0]), ns, 'scegli un numero.');
        break;
      }
      case 'odd': ask(['Dispari', 'Pari'], state.nextId % 2, [1, 0], 'scegli pari o dispari.'); break;
      case 'ct': {
        const n = (t: string) => P.filter((p) => p.id !== ctl).reduce((s, p) => s + p.graveyard.filter((o) => isType(o, cap(t))).length + state.battlefield.filter((y) => y.controller === p.id && isType(y.obj, cap(t))).length, 0);
        ask(r.opts!.map((t) => IT[t]), r.opts!.indexOf([...r.opts!].sort((a, b) => n(b) - n(a))[0]), r.opts!.map((_y, k) => k), 'scegli un tipo di carta.');
        break;
      }
      case 'type': { const n = (t: string) => [...P[ctl].library, ...P[ctl].hand].filter((o) => castSpec16(o, t)).length; ask(r.opts!, r.opts!.indexOf([...r.opts!].sort((a, b) => n(b) - n(a))[0]), r.opts!.map((_y, k) => k), 'scegli un tipo di creatura.'); break; }
      case 'lt': { const need = BASIC.map((t, k) => ({ t, n: [...P[ctl].hand, ...P[ctl].library.slice(0, 20)].reduce((s, o) => s + (o.card.manaCost.match(new RegExp(`\\{${'WUBRG'[k]}\\}`, 'g')) ?? []).length, 0) - 3 * state.battlefield.filter((y) => y.controller === ctl && isType(y.obj, t)).length })).sort((a, b) => b.n - a.n)[0].t; ask(r.opts!, r.opts!.indexOf(need), r.opts!.map((_y, k) => k), 'scegli un tipo di terra.'); break; }
      case 'life': {
        if (r.note) { bag(x).num30 = P[ctl].life; break; }
        const ns = Array.from({ length: Math.max(1, P[ctl].life) }, (_y, k) => k);
        ask(ns.map((n) => `${n}`), Math.max(0, Math.min(ns.length - 1, Math.floor(P[ctl].life / 3))), ns, 'quanti punti vita paghi?');
        break;
      }
      case 'cr': { const xs = state.battlefield.filter((y) => any30(state, x, y, r.g!)).sort((a, b) => (Number(b.controller === ctl) - Number(a.controller === ctl)) || permValue0(b) - permValue0(a)); if (xs.length) ask(xs.map((y) => y.obj.card.name), 0, xs.map((y) => y.obj.id), 'scegli un permanente.'); break; }
      case 'sacAny': {
        const xs = state.battlefield.filter((y) => y !== x && y.controller === ctl && r.sp!.split(' or ').some((s) => permSpec18(y, s))).sort((a, b) => permValue0(a) - permValue0(b));
        // L'IA sacrifica solo pedine e terre di troppo.
        const ai = xs.map((y, k) => [y, k] as const).filter(([y]) => (y.obj.token || y.obj.isToken) && power(y) <= 1).map(([, k]) => k);
        askOpt10(state, ctl, x.obj, { why: 'ch30', options: xs.map((y) => y.obj.card.name), min: 0, max: xs.length, ai, ids: xs.map((y) => y.obj.id), n: i }, 'quali permanenti sacrifichi?');
        break;
      }
      case 'fx': {
        if (r.note) { const o = P[best(state, ctl)]; if (P[ctl].isHuman && o.id !== ctl) log(state, `${nm(state, x.obj)}: la mano di ${o.name} è ${o.hand.map((c) => c.card.name).join(', ') || 'vuota'}.`, ctl); break; }
        if (r.c === 'kicked' && !x.obj.kicked) break;
        resolveEffects(state, ctl, x.obj, withX(r.e!, x.obj.xPaid ?? 0), []);
        break;
      }
    }
  });
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const IT: Record<string, string> = { artifact: 'Artefatto', creature: 'Creatura', enchantment: 'Incantesimo', instant: 'Istantaneo', sorcery: 'Stregoneria', planeswalker: 'Planeswalker', land: 'Terra' };
defineEffect({
  id: 'ch30',
  resolve: () => true,
  pick: ({ state, player, choice, picks, ids, src }) => {
    const x = src && findPerm(state, src.id);
    if (!x) return true;
    const r = rules28<Ch30>(x, 'ch30')[choice.n ?? 0];
    if (r?.k === 'sacAny') {
      let n = 0, pw = 0, th = 0;
      for (const k of picks) { const y = findPerm(state, ids[k]); if (!y) continue; pw += Math.max(0, power(y)); th += y.obj.token ? y.obj.token.toughness : Number(y.obj.card.toughness ?? 0) || 0; sacrifice(state, y); n++; }
      bag(x).num30 = n; bag(x).pow30 = pw; bag(x).tgh30 = th;
      if (r.mul) x.counters = (x.counters ?? 0) + n * r.mul;
      refreshAttachments(state);
      return true;
    }
    const k = picks[0];
    if (!r || k === undefined) return true;
    const v = ids[k];
    const b = bag(x);
    switch (r.k) {
      case 'pl': x.enchantedPlayer = v; break;
      case 'num': b.num30 = v; break;
      case 'odd': b.odd30 = v ? 'odd' : 'even'; break;
      case 'ct': b.cardType = cap(r.opts![k]); break;
      case 'type': x.chosenType = r.opts![k]; break;
      case 'lt': b.lt30 = r.opts![k]; x.chosenType = r.opts![k]; break;
      case 'life': b.num30 = v; if (v) { state.players[player].life -= v; vita32(state, player, v); } break;
      case 'cr': b.cr30 = v; break;
    }
    log(state, `${nm(state, x.obj)}: ${r.k === 'life' ? `${state.players[player].name} paga ${v} punti vita` : `scelta: ${choice.options[k]}`}.`, player);
    refreshAttachments(state);
    return true;
  },
});
/** Numeri scelti o ricordati entrando. */
defineCount<{ k: string }>({
  id: 'num30',
  read: (c) => (/^the (?:chosen number|last chosen number|life paid as (?:it|~) entered|number of [A-Za-z ]+ sacrificed as it entered)$/.test(c) ? { k: 'num30' } : /^the total power of (?:those creatures|the sacrificed creatures)$/.test(c) ? { k: 'pow30' } : undefined),
  value: ({ state, r, source }) => { const x = source && findPerm(state, source.id); return Number(x?.x11?.[r.k] ?? source?.x11?.[r.k] ?? 0); },
});
defineCond<{ k: string }>({
  id: 'chnum30',
  read: (c) => (/^your life total is greater than or equal to the last noted life total for ~$/.test(c) ? { k: 'life' } : undefined),
  open: ({ state, player, perm }) => state.players[player].life >= Number((perm as Permanent | undefined)?.x11?.num30 ?? 0),
});

// ---------------------------------------------------------------------------------------------
// Non può entrare / entra solo sacrificando
// ---------------------------------------------------------------------------------------------

interface Stop30 { sp: string; from?: ('gy' | 'lib')[]; to?: 'exile'; tok?: boolean; uncast?: boolean; self?: boolean; paid?: boolean }
defineFirstLine((script, line, isSpell) => {
  if (isSpell) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const spec = (s: string) => (/^permanent$/i.test(s) ? 'permanent' : /^nonland permanent$/i.test(s) ? 'nonland permanent' : desc29(s));
  if ((m = /^(.+?) cards in (graveyards|libraries|graveyards and libraries) can't enter the battlefield$/.exec(l))) { const sp = spec(m[1].toLowerCase()); return sp ? x30(script, 'stop30', { sp, from: [...(/graveyards/.test(m[2]) ? ['gy'] : []), ...(/libraries/.test(m[2]) ? ['lib'] : [])] }) : false; }
  if (/^Lands can't enter the battlefield$/.test(l)) return x30(script, 'stop30', { sp: 'land' });
  if (/^If a nontoken creature would enter and it wasn't cast, exile it instead$/.test(l)) return x30(script, 'stop30', { sp: 'creature', uncast: true, to: 'exile' });
  if (/^If ~ would enter and it wasn't cast or no mana was spent to cast it, exile it instead$/.test(l)) return x30(script, 'stop30', { sp: '', self: true, uncast: true, paid: true, to: 'exile' });
  if ((m = /^If ~ would enter, sacrifice (an?|two) (untapped )?([A-Za-z]+?)s? instead\. If you do, put ~ onto the battlefield\. If you don't, put it into its owner's graveyard$/.exec(l))) { const sp = desc29(m[3] === 'Plain' ? 'Plains' : m[3]); return sp ? x30(script, 'sacIn30', { n: num30(m[1]), sp: `${m[2] ? 'untapped ' : ''}${sp}` }) : false; }
  return false;
});
/** La carta `obj` sta per entrare: se non può, dice dove va. */
export function stopped30(state: GameState, obj: CardObject, controller: PlayerId): Permanent | undefined {
  if (obj.token || obj.isToken) return undefined;
  const fake = (): Permanent => ({ obj, controller, tapped: false, enteredTurn: state.turn, damage: 0, deathtouched: false });
  const own = state.players[obj.owner];
  const cast = obj.x11?.castT30 === state.turn;
  if (cast) delete obj.x11!.castT30;
  const z = st11(state).zone30 as { gy: number[]; lib: number[] } | undefined;
  const mine = scriptX29(obj, 'stop30') ? (JSON.parse(String(scriptX29(obj, 'stop30'))) as Stop30[]).filter((r) => r.self).map((r) => [undefined, r] as const) : [];
  for (const [w, r] of [...mine, ...rules30<Stop30>(state, 'stop30').filter(([, q]) => !q.self)]) {
    void w;
    if (r.sp && !castSpec16(obj, r.sp)) continue;
    if (r.uncast && cast && !(r.paid && !Number(obj.x11?.spent21 ?? 0))) continue;
    const from = z?.gy.includes(obj.id) ? 'gy' : z?.lib.includes(obj.id) ? 'lib' : undefined;
    if (r.from && (cast || !from || !r.from.includes(from))) continue;
    if (r.to === 'exile') own.exile.push(obj);
    else if (from === 'lib') own.library.push(obj);
    else if (from === 'gy') own.graveyard.push(obj);
    else own.hand.push(obj);
    log(state, `${obj.card.name} non può entrare nel campo di battaglia${r.to === 'exile' ? ': va in esilio' : ''}.`, controller);
    return fake();
  }
  const s = scriptX29(obj, 'sacIn30');
  if (s) for (const r of JSON.parse(String(s)) as { n: number; sp: string }[]) {
    // Si sacrificano i permanenti che valgono meno: prima quelli già TAPpati.
    const xs = state.battlefield.filter((y) => y.controller === controller && permSpec18(y, r.sp)).sort((a, b) => Number(b.tapped) - Number(a.tapped) || permValue0(a) - permValue0(b));
    if (xs.length < r.n) { own.graveyard.push(obj); log(state, `${obj.card.name}: ${state.players[controller].name} non può sacrificare, va nel cimitero.`, controller); return fake(); }
    for (const y of xs.slice(0, r.n)) { log(state, `${state.players[controller].name} sacrifica ${nm(state, y.obj)} per ${obj.card.name}.`, controller); sacrifice(state, y); }
  }
  return undefined;
}
/** Ricorda chi sta nei cimiteri e nei grimori, finché c'è una regola che lo chiede. */
export function zones30(state: GameState) {
  const on = rules30<Stop30>(state, 'stop30').some(([, r]) => r.from);
  if (!on) { if (st11(state).zone30) delete st11(state).zone30; return; }
  st11(state).zone30 = { gy: state.players.flatMap((p) => p.graveyard.map((o) => o.id)), lib: state.players.flatMap((p) => p.library.map((o) => o.id)) };
}

// ---------------------------------------------------------------------------------------------
// Mano iniziale
// ---------------------------------------------------------------------------------------------

interface Open30 { when: 'first' | 'mine' | 'main' | 'field' | 'annex'; e?: Effect[]; ctr?: string; exile?: boolean; notFirst?: boolean }
defineFirstLine((script, line, isSpell) => {
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if (!/opening hand/.test(l)) return false;
  void isSpell;
  if (/^If ~ is in your opening hand and you're not the starting player, you may begin the game with ~ on the battlefield with a luck counter on it\. If you do, exile a card from your hand$/.test(l)) return x30(script, 'open30', { when: 'field', ctr: 'luck', exile: true, notFirst: true });
  if (/^If ~ is in your opening hand, you may begin the game with ~ on the battlefield$/.test(l)) return x30(script, 'open30', { when: 'field' });
  if (/^You may reveal ~ from your opening hand\. If you do, when each opponent casts their first spell of the game, counter that spell unless that player pays \{1\}$/.test(l)) return x30(script, 'open30', { when: 'annex' });
  if (!(m = /^You may reveal ~ from your opening hand\. If you do, (?:at the beginning of (the first upkeep|your first upkeep|your first main phase of the game), (.+)|(.+) at the beginning of your first upkeep)$/s.exec(l))) return false;
  const e = now30((m[2] ?? m[3]).replace(/\bequal to the life lost this way\b/, 'equal to the life lost this way'));
  return e ? x30(script, 'open30', { when: m[1] === 'the first upkeep' ? 'first' : /main/.test(m[1] ?? '') ? 'main' : 'mine', e }) : false;
});
const openOf = (o: CardObject): Open30[] => { const s = scriptX29(o, 'open30'); return s ? (JSON.parse(String(s)) as Open30[]) : []; };
/** Tutti hanno tenuto la mano: chi rivela cosa. */
export function openHands30(state: GameState) {
  const todo: { p: PlayerId; o: CardObject; r: Open30 }[] = [];
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[(state.active + i) % state.players.length];
    for (const o of [...p.hand]) for (const r of openOf(o)) {
      if (r.when !== 'field') { todo.push({ p: p.id, o, r }); log(state, `${p.name} rivela ${o.card.name} dalla mano iniziale.`, p.id, [o]); continue; }
      if (r.notFirst && p.id === state.active) continue;
      if (!p.hand.includes(o)) continue;
      p.hand.splice(p.hand.indexOf(o), 1);
      if (r.exile) { const c = [...p.hand].sort((a, b) => Number(isLand(a)) - Number(isLand(b)) || cmcOf(b) - cmcOf(a))[0]; if (c) { p.hand.splice(p.hand.indexOf(c), 1); p.exile.push(c); log(state, `${p.name} esilia ${c.card.name} dalla mano.`, p.id); } }
      log(state, `${p.name} inizia la partita con ${o.card.name} sul campo.`, p.id);
      const x = enterBattlefield(state, o, p.id);
      if (r.ctr) x.named = { ...(x.named ?? {}), [r.ctr]: 1 };
    }
  }
  if (todo.length) st11(state).open30 = todo.map((t) => ({ p: t.p, o: t.o, r: t.r }));
}
/** Inizio del turno: gli inneschi delle carte rivelate all'inizio. */
export function openTurn30(state: GameState, player: PlayerId, step: 'upkeep' | 'main') {
  const l = st11(state).open30 as { p: PlayerId; o: CardObject; r: Open30 }[] | undefined;
  if (!l?.length) return;
  const hit = l.filter((t) => (step === 'upkeep' ? t.r.when === 'first' || (t.r.when === 'mine' && t.p === player) : t.r.when === 'main' && t.p === player));
  if (!hit.length) return;
  st11(state).open30 = l.filter((t) => !hit.includes(t));
  for (const t of hit) if (!state.players[t.p].lost) pushStack(state, { id: state.nextId++, kind: 'trigger', source: t.o, controller: t.p, effects: t.r.e!, text: `${t.o.card.name}: rivelata dalla mano iniziale.` });
}
/** Chancellor of the Annex rivelato: la prima magia di ogni avversario viene neutralizzata, a meno che paghi {1}. */
export function openCast30(state: GameState, player: PlayerId, spell: CardObject) {
  for (const t of (st11(state).open30 as { p: PlayerId; o: CardObject; r: Open30; d?: PlayerId[] }[] | undefined) ?? []) {
    if (t.r.when !== 'annex' || t.p === player || t.d?.includes(player) || state.players[t.p].lost) continue;
    (t.d ??= []).push(player);
    const e = scriptFor(t.o.card).triggers.find((y) => y.event === 'cast')?.effects;
    if (e) pushStack(state, { id: state.nextId++, kind: 'trigger', source: t.o, controller: t.p, effects: e, subject: spell.id, subjectPlayer: player, text: `${t.o.card.name}: la prima magia di ${state.players[player].name}.` });
  }
}
