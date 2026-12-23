/**
 * Ondata 30, area "statics": sostituzioni del danno e dell'energia, Divorare, scelte e segnalini entrando, altre riscritture.
 *
 * - `hyd30` danni a questo permanente (o al giocatore) sostituiti con segnalini tolti o messi, o carte esiliate;
 * - `en30`  "If you would get one or more {E}, …"; `hand30` la mano massima;
 * - `dev30` Divorare con un tipo o con X; `ctr30` segnalini tolti dagli altri permanenti entrando;
 * - `more30x` chi controlla più permanenti di te non può lanciarne altri.
 */
import { cond18, scriptFor } from '../abilities.ts';
import type { CardScript } from '../abilities.ts';
import {
  askOpt10, bag, findPerm, isCreature, isLand, isType, log, minus28, nm, permSpec18, permValue0, power, refreshAttachments, rng, sacrifice, saveRng, toughness,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { addPlusCounters } from './counters.ts';
import { discardObj } from './draw.ts';
import { defineCond, defineCount, defineEffect, defineFirstLine, defineHead, defineRewrite } from './w30-reg-statics.ts';
import { cap30, num30, rules30, x30 } from './w30-statics-lib.ts';
import { rules28 } from './restrict.ts';
import { count29 } from './w29-statics.ts';
import { defineTest29 } from './w29-triggers-lib.ts';

const PTY = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery'];
const kinds = (os: CardObject[]) => new Set(os.flatMap((o) => PTY.filter((t) => isType(o, t)))).size;
const exw = (state: GameState, x: Permanent): CardObject[] => { const ids = new Set((x.x11?.exw25 ?? []) as number[]); return state.players.flatMap((q) => q.exile.filter((o) => ids.has(o.id))); };

// ————— righe —————
type Hyd = { k: 'minus' | 'rm' | 'rad' | 'coil' | 'lich' | 'heal' | 'cleric' };
defineFirstLine((script: CardScript, line: string, isSpell: boolean) => {
  const l = line.replace(/\.$/, '').replace(/^[A-Z][\w' ]+ — (?=[A-Z])/, '');
  let m: RegExpExecArray | null;
  if (isSpell) return false;
  const F = (k: string, v: string | number | boolean = true): true => { (script.x11 ??= {})[k] = v; return true; };
  const hyd = (k: Hyd['k']) => x30(script, 'hyd30', { k });
  if (/^If damage would be dealt to ~, prevent that damage\. Put a -1\/-1 counter on ~ for each 1 damage prevented this way$/.test(l)) return hyd('minus');
  if (/^If damage would be dealt to ~, prevent that damage and remove that many \+1\/\+1 counters from it$/.test(l)) return hyd('rm');
  if (/^If damage would be dealt to ~ while it has a \+1\/\+1 counter on it, prevent that damage, remove that many \+1\/\+1 counters from it, then give each player a rad counter for each \+1\/\+1 counter removed this way$/.test(l)) return hyd('rad');
  if (/^If damage would be dealt to you, prevent that damage\. Exile a card from your graveyard for each 1 damage prevented this way$/.test(l)) return hyd('coil');
  if (/^If damage would be dealt to you, exile that many cards from your graveyard instead\. If you can't, you lose the game$/.test(l)) return hyd('lich');
  if (/^If damage would be dealt to ~, instead that damage is dealt, but all other damage already dealt to (?:him|her|it) is healed$/.test(l)) return hyd('heal');
  if (/^If a source would deal damage to a player, you may prevent X of that damage, where X is the number of Clerics you control$/.test(l)) return hyd('cleric');
  if ((m = /^If you would get one or more \{E\}, you get (that many plus one|twice that many) \{E\} instead$/.exec(l))) return x30(script, 'en30', { x2: m[1] !== 'that many plus one' });
  if (/^As long as there are four or more card types among cards in your graveyard, each opponent's maximum hand size is equal to seven minus the number of those card types$/.test(l)) return F('hand30', 'winter');
  // Divorare.
  if ((m = /^Devour (?:([A-Za-z]+) )?(\d+)$/.exec(l)) && m[1]) return x30(script, 'dev30', { sp: m[1], n: Number(m[2]) });
  if (/^Devour X, where X is the number of creatures devoured this way$/.test(l)) return x30(script, 'dev30', { sp: 'creature', n: 0 });
  // Entrando.
  if (/^As ~ enters, remove all counters from all permanents\. ~ enters with a \+1\/\+1 counter on it for each counter removed this way$/.test(l)) return x30(script, 'ctr30', { all: true, mul: 1 });
  if (/^As ~ enters, remove all counters from any number of artifacts, creatures, and enchantments\. ~ enters with X \+1\/\+1 counters on it, where X is twice the number of counters removed this way$/.test(l)) return x30(script, 'ctr30', { mul: 2 });
  if (/^As ~ enters, roll X d6\. It enters with a number of \+1\/\+1 counters on it equal to the total of those results$/.test(l)) { script.hasX = true; return F('roll30'); }
  if ((m = /^As ~ enters, discard any number of creature cards\. It enters with a flying counter on it if a card discarded this way has flying\. The same is true for ([a-z, ]+), and ([a-z]+)$/.exec(l))) return F('indo30', ['flying', ...m[1].split(', '), m[2]].join(','));
  if (/^You may have ~ enter tapped\. If you do, you get two rad counters$/.test(l)) return F('mari30');
  if (/^~ enters with a number of stun counters on it equal to three minus X\. If X is 2 or less, it enters tapped$/.test(l)) { script.hasX = true; return F('trudge30'); }
  if (/^Each opponent who controls more creatures than you can't cast creature spells\. The same is true for artifacts and enchantments$/.test(l)) return ['Creature', 'Artifact', 'Enchantment'].every((t) => x30(script, 'more30x', { t }));
  if (/^Each opponent who controls more lands than you can't play lands$/.test(l)) return x30(script, 'more30x', { t: 'Land' });
  // Gratis, sempre.
  if ((m = /^You may cast spells with mana value less than or equal to the number of lands you control without paying their mana costs$/.exec(l))) { const mv = count29('the number of lands you control'); return mv ? x30(script, 'free29', { sp: 'nonland', free: true, mv }) : false; }
  if ((m = /^As long as (another Aura is attached to enchanted creature), it has ([a-z, ]+)$/.exec(l))) { const c = cond18(m[1]); return c ? x30(script, 'st29', { w: [{ k: 'host' }], c, kws: m[2].split(/, (?:and )?| and /) }) : false; }
  if ((m = /^~ has (.+?) as long as a card exiled with it has \1\. The same is true for ([a-z, ]+), and ([a-z ]+)$/.exec(l))) return F('exKw30', [m[1], ...m[2].split(', '), m[3]].join(','));
  return false;
});
defineRewrite((l0) => {
  const l = l0.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const one = (re: RegExp, ...to: string[]): string[][] | undefined => { const q = re.exec(l); return q ? [to.map((t) => t.replace(/\$(\d)/g, (_x, d) => q[Number(d)] ?? ''))] : undefined; };
  // "Finché C, X prende A. Prende invece B": A sempre, e la differenza finché C.
  if ((m = /^As long as (.+?), (~|enchanted creature|equipped creature) gets ([+-]\d+)\/([+-]\d+)\. It gets ([+-]\d+)\/([+-]\d+) instead$/.exec(l))) { const s = (a: string, b: string) => { const d = Number(b) - Number(a); return d < 0 || Object.is(d, -0) || /^-/.test(b) ? `-${Math.abs(d)}` : `+${d}`; }; return [[`${cap30(m[2])} gets ${m[3]}/${m[4]}.`, `As long as ${m[1]}, ${m[2]} gets ${s(m[3], m[5])}/${s(m[4], m[6])}.`]]; }
  return one(/^If a card or token would be put into your graveyard from anywhere, exile it instead$/, 'If a card would be put into your graveyard from anywhere, exile it instead.')
    ?? one(/^If a source would deal damage to ~, it deals double that damage to ~ instead$/, 'If a source would deal damage to ~, it deals double that damage instead.')
    ?? one(/^Prevent all combat damage that would be dealt to and dealt by creatures you control$/, 'Prevent all combat damage that would be dealt to creatures you control.', 'Prevent all combat damage that would be dealt by creatures you control.')
    ?? one(/^As long as it's your turn, (.+?) is (an? .+? creature with .+?) that's still a planeswalker$/, "As long as it's your turn, $1 is $2 in addition to its other types.")
    ?? one(/^Prevent all damage that would be dealt to ~ during your turn$/, "As long as it's your turn, prevent all damage that would be dealt to ~.")
    ?? one(/^~ enters with six (\+1\/\+1 counters) on it\. It escapes with twelve \1 on it instead$/, '~ enters with six $1 on it.', '~ escapes with six $1 on it.')
    ?? one(/^~ enters with a number of (.+? counters) on (?:him|her) equal to (.+)$/, '~ enters with a number of $1 on it equal to $2.')
    ?? one(/^All creatures able to block ~ or enchanted creature do so$/, 'All creatures able to block ~ do so.', 'All creatures able to block enchanted creature do so.')
    ?? one(/^Equip ((?:\{[^}]+\})+) or ((?:\{[^}]+\})+)$/, 'Equip $1.', 'Equip $2.')
    ?? one(/^Equip—Pay ((?:\{[^}]+\})+) or (.+)$/, 'Equip $1.', 'Equip—$2.')
    ?? one(/^As an additional cost to cast ~, discard a card or sacrifice a (creature)$/, 'As an additional cost to cast ~, sacrifice a $1 or discard a card.')
    ?? one(/^(.+? you control) and (Lesson spells you control) have (lifelink|deathtouch)$/, '$1 have $3.', '$2 have $3.')
    ?? one(/^As long as (equipped|enchanted) creature('s toughness is greater than its power| has vigilance), it assigns (combat damage equal to its toughness rather than its power)$/, 'As long as $1 creature$2, $1 creature assigns $3.')
    ?? one(/^As long as (.+?), it gets ([+-]\d+\/[+-]\d+) and has ([a-z ]+)$/, 'As long as $1, ~ gets $2 and has $3.')
    ?? one(/^As long as (.+?), Óin (gets .+)$/, 'As long as $1, ~ $2.')
    ?? one(/^Whenever you gain life, put a \+1\/\+1 counter on Dr\. Crusher$/, 'Whenever you gain life, put a +1/+1 counter on ~.')
    ?? one(/^(Whenever a creature you control attacks a player alone), it gains double strike until end of turn$/, '$1, ALO30.')
    ?? one(/^(Whenever you cast a spell with \{X\} in its mana cost), create a 0\/0 green Hydra creature token, then put X \+1\/\+1 counters on it$/, '$1, ZAX30.')
    ?? one(/^(Whenever you cast a spell with \{X\} in its mana cost), look at the top X cards of your library\. Put one of them into your hand and the rest on the bottom of your library in a random order$/, '$1, GEO30.')
    ?? one(/^(When ~ enters), search your library for up to X basic land cards, where X is the number of colors among permanents you control\. Reveal those cards, put them into your hand, then shuffle$/, '$1, VIV30.')
    ?? one(/^(When ~ enters), search your library for up to X Plains cards, where X is the number of players who control more lands than you\. Reveal those cards, put them into your hand, then shuffle$/, '$1, ORE30.')
    ?? one(/^(Whenever you attack with one or more Zombies), draw that many cards, then discard that many cards\. You gain that much life$/, '$1, VAR30.')
    ?? one(/^(Whenever you gain life), you get that many \{E\}$/, '$1, ENL30.')
    ?? one(/^(Whenever equipped creature deals combat damage to a player), you draw that many cards$/, '$1, DRW30.')
    ?? one(/^Create an X\/X black Nightmare Horror creature token, where X is half your life total, rounded up\. It deals X damage to you$/, 'CHN30.')
    ?? one(/^Reveal the first card you draw on each of your turns\. Whenever you reveal a land card this way, draw a card\. Whenever you reveal a nonland card this way, ~ deals 3 damage to any target$/, 'Whenever FIRST30M land, draw a card.', 'Whenever FIRST30M nonland, ~ deals 3 damage to any target.')
    ?? one(/^You may reveal the first card you draw each turn as you draw it\. Whenever you reveal an instant or sorcery card this way, (.+)$/, 'Whenever FIRST30 instant or sorcery, $1.');
});
defineHead((h) => {
  let m: RegExpExecArray | null;
  if ((m = /^Whenever FIRST30(M?) (.+)$/.exec(h))) return { e: 'draw', who: 'you', nth: 1, sp: m[2], ...(m[1] && { myTurn: true }) };
  if (/^Whenever a creature you control attacks a player alone$/.test(h)) return { e: 'attack', who: 'you', sp: 'creature', x29: { alone30: 1 } };
  return undefined;
});
export function tests30() { defineTest29('alone30', ({ state, ev }) => { const a = state.attacks.find((x) => x.attacker === ev.o); return !!a && state.attacks.filter((x) => x.defender === a.defender).length === 1; }); }

// ————— condizioni e conteggi —————
defineCond<{ k: string; a?: string[]; n?: number }>({
  id: 'misc30',
  read: (c) => {
    let m: RegExpExecArray | null;
    if ((m = /^there are (\w+) or more card types among cards exiled with ~$/.exec(c))) return { k: 'exTypes', n: num30(m[1]) };
    if (/^another Aura is attached to enchanted creature$/.test(c)) return { k: 'aura2' };
    if (/^(?:equipped|enchanted) creature's toughness is greater than its power$/.test(c)) return { k: 'tough' };
    if ((m = /^(?:equipped|enchanted) creature has (vigilance)$/.exec(c))) return { k: 'hkw', a: [m[1]] };
    if (/^that player is the monarch$/.test(c)) return { k: 'hostMon' };
    if ((m = /^you had another ((?:[A-Z][a-z]+, )+)or ([A-Z][a-z]+) enter the battlefield under your control this turn$/.exec(c))) return { k: 'party', a: [...m[1].split(', ').filter(Boolean), m[2]] };
    return undefined;
  },
  open: ({ state, player, r, perm }) => {
    const x = perm as Permanent | undefined;
    const h = x?.attachedTo !== undefined ? findPerm(state, x.attachedTo) : undefined;
    switch (r.k) {
      case 'exTypes': return !!x && kinds(exw(state, x)) >= r.n!;
      case 'aura2': return !!h && state.battlefield.some((y) => y !== x && y.attachedTo === h.obj.id && isType(y.obj, 'Aura'));
      case 'tough': return !!h && toughness(h) > power(h);
      case 'hkw': return !!h && new RegExp(`\\b${r.a![0]}\\b`, 'i').test(`${h.obj.card.keywords?.join(' ')} ${(h.tempBonus?.keywords ?? []).join(' ')} ${(h.permKw ?? []).join(' ')} ${h.obj.card.oracleText}`);
      case 'hostMon': return !!h && state.monarch === h.controller;
      default: return state.battlefield.some((y) => y !== x && y.controller === player && y.enteredTurn === state.turn && r.a!.some((t) => permSpec18(y, t)));
    }
  },
});
defineCount<{ k: string }>({
  id: 'misc30',
  read: (c) => (/^20 minus the highest life total among players$/.test(c) ? { k: 'sky' } : /^(?:the number of )?cards? in enchanted player's hand$/.test(c) ? { k: 'epHand' } : undefined),
  value: ({ state, r, source }) => {
    if (r.k === 'sky') return 20 - Math.max(...state.players.filter((p) => !p.lost).map((p) => p.life));
    const p = source && findPerm(state, source.id)?.enchantedPlayer;
    return p === undefined ? 0 : state.players[p].hand.length;
  },
});

// ————— in gioco —————
const rad = (state: GameState, p: PlayerId, n: number) => { const q = state.players[p] as unknown as { x11?: Record<string, unknown> }; (q.x11 ??= {}).rad22 = Number(q.x11.rad22 ?? 0) + n; };
/** Il danno a questo permanente o al suo controllore, sostituito. Ritorna quanto ne resta. */
export function hydra30(state: GameState, source: CardObject, target: TargetRef, n: number, np: boolean): number {
  void source;
  if (target.kind === 'perm') {
    const x = findPerm(state, target.id);
    if (!x || x.obj.token || x.obj.faceDown) return n;
    for (const r of rules28<Hyd>(x, 'hyd30')) {
      if (r.k === 'heal') { x.damage = 0; continue; }
      if (np) continue;
      if (r.k === 'minus') { minus28(state, x, n, x.controller); log(state, `${nm(state, x.obj)}: ${n} danni prevenuti, altrettanti segnalini -1/-1.`, x.controller); refreshAttachments(state); return 0; }
      if (r.k === 'rm' || (r.k === 'rad' && (x.counters ?? 0) > 0)) {
        const k = Math.min(n, Math.max(0, x.counters ?? 0));
        x.counters = (x.counters ?? 0) - k;
        log(state, `${nm(state, x.obj)}: ${n} danni prevenuti, perde ${k} segnalini +1/+1.`, x.controller);
        if (r.k === 'rad' && k) { for (const p of state.players) if (!p.lost) rad(state, p.id, k); log(state, `Ogni giocatore prende ${k} segnalini radiazione.`, x.controller); }
        refreshAttachments(state);
        return 0;
      }
    }
    return n;
  }
  if (target.kind !== 'player') return n;
  const q = state.players[target.id];
  for (const [w, r] of rules30<Hyd>(state, 'hyd30')) {
    if (r.k === 'cleric' && !np && w.controller === target.id) { n -= state.battlefield.filter((x) => x.controller === w.controller && permSpec18(x, 'Cleric')).length; if (n <= 0) return 0; }
    if (w.controller !== target.id || (r.k !== 'coil' && r.k !== 'lich') || (r.k === 'coil' && np)) continue;
    const k = Math.min(n, q.graveyard.length);
    // Si esiliano le carte che valgono meno.
    const cs = [...q.graveyard].sort((a, b) => a.card.cmc - b.card.cmc).slice(0, k);
    for (const c of cs) { q.graveyard.splice(q.graveyard.indexOf(c), 1); q.exile.push(c); }
    log(state, `${nm(state, w.obj)}: invece di ${n} danni ${q.name} esilia ${k} carte dal cimitero.`, q.id);
    if (r.k === 'lich' && k < n) { q.life = Math.min(q.life, 0); q.lost = true; log(state, `${q.name} perde la partita.`, q.id); }
    return 0;
  }
  return n;
}
export const energy30 = (state: GameState, p: PlayerId, n: number): number => (n > 0 ? rules30<{ x2?: boolean }>(state, 'en30', p).sort((a, b) => Number(!!a[1].x2) - Number(!!b[1].x2)).reduce((s, [, r]) => (r.x2 ? s * 2 : s + 1), n) : n);
/** La mano massima degli avversari di Winter: sette meno i tipi di carta nel suo cimitero (se sono almeno quattro). */
export const maxHand30 = (state: GameState, p: PlayerId, n: number): number => state.battlefield.filter((x) => x.controller !== p && !x.obj.token && !x.obj.faceDown).reduce((s, x) => { if (!rulesF(x, 'hand30')) return s; const k = kinds(state.players[x.controller].graveyard); return k >= 4 ? Math.min(s, Math.max(0, 7 - k)) : s; }, n);
const rulesF = (x: Permanent, k: string) => scriptFor(x.obj.card).x11?.[k];
/** Chi controlla più permanenti di un tipo di te non può lanciarne altri (Ward of Bones). */
export function tooMany30(state: GameState, p: PlayerId, o: CardObject): boolean {
  return rules30<{ t: string }>(state, 'more30x').some(([w, r]) => {
    if (w.controller === p || !isType(o, r.t)) return false;
    const n = (q: PlayerId) => state.battlefield.filter((x) => x.controller === q && isType(x.obj, r.t)).length;
    return n(p) > n(w.controller);
  });
}
const allCtr = (x: Permanent) => Math.abs(x.counters ?? 0) + (x.loyalty ?? 0) + (x.stun ?? 0) + (x.lore ?? 0) + (x.defense ?? 0) + Object.values(x.named ?? {}).reduce((s, v) => s + Math.max(0, v), 0);
const strip = (x: Permanent) => { const n = allCtr(x); x.counters = 0; if (x.loyalty !== undefined) x.loyalty = 0; x.stun = 0; if (x.lore !== undefined) x.lore = 0; if (x.defense !== undefined) x.defense = 0; if (x.named) x.named = {}; return n; };
/** Le cose fatte entrando: Divorare, segnalini tolti, dadi, carte scartate. */
export function misc30(state: GameState, x: Permanent) {
  if (x.obj.token || x.obj.faceDown) return;
  const p = x.controller, P = state.players[p];
  const s = scriptFor(x.obj.card).x11;
  if (!s) return;
  for (const r of rules28<{ sp: string; n: number }>(x, 'dev30')) {
    const xs = state.battlefield.filter((y) => y !== x && y.controller === p && permSpec18(y, r.sp)).sort((a, b) => permValue0(a) - permValue0(b));
    const lands = state.battlefield.filter((y) => y.controller === p && isLand(y.obj)).length;
    // L'IA divora le pedine piccole, il Cibo e le terre oltre la sesta.
    const ai = xs.map((y, i) => [y, i] as const).filter(([y, i]) => (isLand(y.obj) ? i < lands - 6 : !!(y.obj.token || y.obj.isToken) && (!isCreature(y.obj) || power(y) <= 1))).map(([, i]) => i);
    if (xs.length) askOpt10(state, p, x.obj, { why: 'dev30', options: xs.map((y) => y.obj.card.name), min: 0, max: xs.length, ai, ids: xs.map((y) => y.obj.id), n: r.n }, 'quali permanenti divori?');
  }
  for (const r of rules28<{ all?: boolean; mul: number }>(x, 'ctr30')) {
    const xs = state.battlefield.filter((y) => y !== x && allCtr(y) > 0 && (r.all || isCreature(y.obj) || isType(y.obj, 'Artifact') || isType(y.obj, 'Enchantment')));
    if (r.all) { const n = xs.reduce((t, y) => t + strip(y), 0); if (n) addPlusCounters(state, x, n); log(state, `${nm(state, x.obj)} toglie ${n} segnalini dai permanenti.`, p); refreshAttachments(state); } else if (xs.length) askOpt10(state, p, x.obj, { why: 'ctr30', options: xs.map((y) => `${y.obj.card.name} (${state.players[y.controller].name})`), min: 0, max: xs.length, ai: xs.map((y, i) => (y.controller !== p ? i : -1)).filter((i) => i >= 0), ids: xs.map((y) => y.obj.id), n: r.mul }, 'da quali permanenti togli i segnalini?');
  }
  if (s.roll30) { const g = rng(state); let t = 0; for (let i = 0; i < (x.obj.xPaid ?? 0); i++) t += g.int(6) + 1; saveRng(state, g); if (t) addPlusCounters(state, x, t); log(state, `${nm(state, x.obj)}: i dadi danno ${t}.`, p); }
  if (s.trudge30) { const n = 3 - (x.obj.xPaid ?? 0); if (n > 0) { x.stun = (x.stun ?? 0) + n; x.tapped = true; } }
  if (s.mari30) askOpt10(state, p, x.obj, { why: 'mari30', options: ['Entra TAPpata: due segnalini radiazione', 'Entra STAPpata'], min: 1, max: 1, ai: [1] }, 'la fai entrare TAPpata per prendere due segnalini radiazione?');
  if (s.indo30) {
    const cs = P.hand.filter((o) => isCreature(o));
    const kws = String(s.indo30).split(',');
    const has = (o: CardObject) => kws.filter((k) => new RegExp(`\\b${k}\\b`, 'i').test(o.card.oracleText));
    if (cs.length) askOpt10(state, p, x.obj, { why: 'indo30', options: cs.map((o) => `${o.card.name} (${has(o).join(', ') || '-'})`), min: 0, max: cs.length, ai: cs.map((o, i) => (has(o).length ? i : -1)).filter((i) => i >= 0).slice(0, 2), ids: cs.map((o) => o.id) }, 'quali carte creatura scarti?');
  }
}
defineEffect({
  id: 'dev30',
  resolve: () => true,
  pick: ({ state, picks, ids, src, choice, player }) => {
    const x = src && findPerm(state, src.id);
    const ys = picks.map((i) => findPerm(state, ids[i])).filter((y): y is Permanent => !!y);
    for (const y of ys) sacrifice(state, y);
    if (x && ys.length) { bag(x).dev30n = ys.length; addPlusCounters(state, x, ys.length * (choice.n || ys.length)); log(state, `${nm(state, x.obj)} divora ${ys.length} permanenti.`, player); refreshAttachments(state); }
    return true;
  },
});
defineEffect({ id: 'ctr30', resolve: () => true, pick: ({ state, picks, ids, src, choice }) => { const x = src && findPerm(state, src.id); const n = picks.map((i) => findPerm(state, ids[i])).reduce((t, y) => t + (y ? strip(y) : 0), 0); if (x && n) addPlusCounters(state, x, n * (choice.n ?? 1)); refreshAttachments(state); return true; } });
defineEffect({ id: 'mari30', resolve: () => true, pick: ({ state, picks, src, player }) => { const x = src && findPerm(state, src.id); if (x && picks[0] === 0) { x.tapped = true; rad(state, player, 2); log(state, `${state.players[player].name} prende due segnalini radiazione.`, player); } return true; } });
defineEffect({
  id: 'indo30',
  resolve: () => true,
  pick: ({ state, picks, ids, src, player }) => {
    const x = src && findPerm(state, src.id);
    const kws = String((src && scriptFor(src.card).x11?.indo30) ?? '').split(',');
    const os = picks.map((i) => state.players[player].hand.find((o) => o.id === ids[i])).filter((o): o is CardObject => !!o);
    if (x) for (const k of kws) if (os.some((o) => new RegExp(`\\b${k}\\b`, 'i').test(o.card.oracleText))) { x.named = { ...x.named, [k]: 1 }; }
    for (const o of os) discardObj(state, player, o);
    refreshAttachments(state);
    return true;
  },
});
/** Le parole chiave delle carte esiliate con un permanente. */
export function exiledKw30(state: GameState, add: (id: number, kws: string[]) => void) {
  for (const x of state.battlefield) { const k = x.obj.token || x.obj.faceDown ? undefined : rulesF(x, 'exKw30'); if (!k) continue; const os = exw(state, x); const l = String(k).split(',').filter((w) => os.some((o) => o.card.keywords?.some((y) => y.toLowerCase() === w) || new RegExp(`(?:^|\\n|, )${w}\\b`, 'i').test(o.card.oracleText))); if (l.length) add(x.obj.id, l); }
}
