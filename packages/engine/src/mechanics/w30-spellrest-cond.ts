/** Ondata 30, spellrest: condizioni, numeri e meccaniche generali (Paradigma, Livelli di costo, Sneak sulle magie). */
import { parseEffects, scriptFor } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { bag, castCopy12, colorsOf, creaturesOf, findPerm, hasKw, isLand, isType, log, opponents, pushStack, resolveEffects, st11 } from '../game.ts';
import type { CardObject, GameState, PlayerId } from '../types.ts';
import { log28 } from './turn-log.ts';
import { c9, defineCard, defineCond, defineCount, defineEffect, defineFirstLine, defineRewrite, groupOn30 } from './w30-reg-spellrest.ts';
import { embP, faceText, next, run } from './w30-spellrest-lib.ts';
import { onPrevent30 } from './w29-activated-prevent.ts';

interface C30 { alt?: boolean; fore?: boolean; subs?: string[]; snow?: number }
// Altri modi di scrivere le stesse righe.
defineRewrite((l) => {
  let m: RegExpExecArray | null;
  if ((m = /^~ costs (\{[^ ]+\}) less to cast during your end step\.?$/.exec(l))) return [[`~ costs ${m[1]} less to cast if it's your end step.`]];
  if ((m = /^As long as it's your turn, ~ costs (\{[^ ]+\}) less to cast\.?$/.exec(l))) return [[`~ costs ${m[1]} less to cast if it's your turn.`]];
  if ((m = /^~ costs (\{1\}) less to cast if (.+?)(?: and \{1\} less to cast if|\. It also costs \{1\} less to cast if) (.+?)\.?$/.exec(l))) return [[`~ costs {1} less to cast if ${m[2]}.`, `~ costs {1} less to cast if ${m[3]}.`]];
  if ((m = /^(?:[A-Z][a-z ]+ — )?If (.+), you may cast ~ as though it had flash\.?$/.exec(l))) return [[`You may cast ~ as though it had flash if ${m[1]}.`]];
  return undefined;
});
const c30 = (o: CardObject | undefined): C30 => (o?.x11?.c30 ?? {}) as C30;
type Test = (s: GameState, p: PlayerId, o: CardObject | undefined) => boolean;
const cre = (s: GameState, p: PlayerId) => creaturesOf(s, p).length;
const ev = (s: GameState) => log28(s).ev;
const FIX: [string, RegExp, Test][] = [
  ['nothand', /^~ was cast from anywhere other than your hand$/, (_s, _p, o) => !!o?.x11?.cast && o.x11.from21 !== 'hand'],
  ['combat', /^it's (?:a|the) combat phase$/, (s) => s.step === 'attack' || s.step === 'block'],
  ['lesslife', /^you have less life than an opponent$/, (s, p) => opponents(s, p).some((q) => q.life > s.players[p].life)],
  ['fewercr', /^you control fewer creatures than an opponent$/, (s, p) => opponents(s, p).some((q) => cre(s, q.id) > cre(s, p))],
  ['morecr', /^you control more creatures than each other player$/, (s, p) => opponents(s, p).every((q) => cre(s, q.id) < cre(s, p))],
  ['altpaid', /^~'s (?:surge|prowl|freerunning|spectacle|mayhem) cost was paid$|^the (?:\{[^}]+\})+ cost was paid$|^that cost was paid$/, (_s, _p, o) => !!c30(o).alt],
  ['madpaid', /^~'s madness cost was paid$/, (_s, _p, o) => !!o?.x11?.mad30],
  ['sneakpaid', /^~'s sneak cost was paid$/, (_s, _p, o) => !!o?.x11?.sneak30],
  ['foretold', /^~ was foretold$/, (_s, _p, o) => !!c30(o).fore],
  ['treas', /^mana from a Treasure was spent to cast ~$/, (_s, _p, o) => !!o?.x11?.tr29 || !!c30(o).subs?.includes('Treasure')],
  ['first', /^~ is the first spell you've cast this game$/, (s, p) => Number(s.players[p].x11?.casts30 ?? 0) === 1],
  ['nospell', /^you haven't cast a spell this game$/, (s, p) => !s.players[p].x11?.casts30],
  ['oppsearch', /^an opponent searched their library this turn$/, (s, p) => opponents(s, p).some((q) => st11(s)[`srch30:${q.id}`] === s.turn)],
  ['oppgy3', /^an opponent had three or more cards put into their graveyard from anywhere this turn$/, (s, p) => opponents(s, p).some((q) => ev(s).filter((e) => e.e === 'gyIn' && e.p === q.id).length >= 3)],
  ['ncdead', /^a noncreature permanent under your control was destroyed this turn by a spell or ability an opponent controlled$/, (s, p) => ev(s).some((e) => e.e === 'dist30' && e.p === p && e.q !== undefined && e.q !== p && !/\bCreature\b/.test(e.c?.typeLine ?? ''))],
  ['crctr', /^a creature spell you cast this turn was countered by a spell or ability an opponent controlled$/, (s, p) => ev(s).some((e) => e.e === 'counterBy' && e.p !== p && /\bCreature\b/.test(e.c?.typeLine ?? '') && ev(s).some((d) => d.e === 'counter' && d.o === e.o && d.p === p))],
  ['spells2', /^an opponent cast two or more spells this turn$/, (s, p) => opponents(s, p).some((q) => (s.castsThisTurn?.[q.id] ?? 0) >= 2)],
  ['gyleft', /^one or more cards left your graveyard this turn$/, (s, p) => ev(s).some((e) => e.e === 'gyLeave' && e.p === p)],
  ['myend', /^it's your end step$/, (s, p) => s.step === 'end' && s.active === p],
  ['more4', /^an opponent has at least four more cards in hand than you$/, (s, p) => opponents(s, p).some((q) => q.hand.length >= s.players[p].hand.length + 4)],
  ['poison3', /^an opponent has three or more poison counters$/, (s, p) => opponents(s, p).some((q) => (q.poison ?? 0) >= 3)],
  ['voidwarp', /^a nonland permanent left the battlefield this turn or a spell was warped this turn$/, (s) => ev(s).some((e) => e.e === 'leave' && !isLand({ card: e.c!, id: -1, owner: 0, isCommander: false } as CardObject)) || st11(s).warp18 === s.turn],
  ['attackedlast', /^a player attacked you during their last turn$/, (s, p) => Object.values((st11(s).atkMe30 ?? {}) as Record<string, number>).length > 0 && opponents(s, p).some((q) => ((st11(s).atkMe30 ?? {}) as Record<string, number>)[`${q.id}>${p}`] !== undefined && ((st11(s).atkMe30 ?? {}) as Record<string, number>)[`${q.id}>${p}`] === ((st11(s).lastT30 ?? {}) as Record<string, number>)[q.id])],
  ['morehand', /^you have more cards in hand than each opponent$/, (s, p) => opponents(s, p).every((q) => q.hand.length < s.players[p].hand.length)],
  ['opphand0', /^an opponent has no cards in hand$/, (s, p) => opponents(s, p).some((q) => !q.hand.length)],
  ['ncdmg', /^an opponent was dealt noncombat damage last turn$/, (s, p) => log28(s).prev.some((e) => e.e === 'dmg' && e.f === 'noncombat' && e.to === undefined && e.q !== undefined && e.q !== p)],
  ['sopra', /^~ is in your graveyard with a creature card directly above it$/, (s, p, o) => { const g = s.players[p].graveyard, i = g.findIndex((x) => x.id === o?.id); return i >= 0 && !!g[i + 1] && isType(g[i + 1], 'Creature'); }],
  ['noland', /^you have no land cards in hand$/, (s, p) => !s.players[p].hand.some(isLand)],
  ['blackfly', /^a black creature with flying is attacking$/, (s) => s.attacks.some((a) => { const y = findPerm(s, a.attacker); return !!y && colorsOf(y.obj).includes('B') && hasKw(y.obj, 'flying'); })],
  ['life5', /^your life total is 5 or less$/, (s, p) => s.players[p].life <= 5],
  ['turnomio', /^it's not your turn$/, (s, p) => s.active !== p],
  ['q_mio', /^$^/, (s, p) => s.active === p && (s.step === 'attack' || s.step === 'block')],
  ['q_mioatk', /^$^/, (s, p) => s.active === p && (s.step === 'attack' || s.combatWindow?.stage === 'attackers')],
  ['q_dopo', /^$^/, (s, p) => s.active !== p && s.step !== 'upkeep' && s.step !== 'draw'],
  ['q_blk', /^$^/, (s, p) => s.active !== p && s.step === 'block' && !!s.blockersWindowDone],
  ['q_prima', /^$^/, (s) => (s.step === 'main1' || s.step === 'upkeep' || s.step === 'draw') || (s.step === 'attack' && !s.attacks.length)],
  ['q_primaopp', /^$^/, (s, p) => s.active !== p && (s.step === 'main1' || s.step === 'upkeep' || s.step === 'draw')],
  ['q_mant', /^$^/, (s, p) => s.active !== p && s.step === 'upkeep'],
  ['q_primablk', /^$^/, (s) => s.step === 'main1' || s.step === 'upkeep' || s.step === 'draw' || s.step === 'attack' || s.combatWindow?.stage === 'attackers'],
  ['fightwin', /^a creature is attacking and a creature is blocking$/, (s) => s.attacks.length > 0 && s.blocks.length > 0],
];
defineCond<{ k: string }>({
  id: 'r30',
  read: (c) => { const f = FIX.find(([, re]) => re.test(c)); return f && { k: f[0] }; },
  open: ({ state, player, r, perm }) => FIX.find(([k]) => k === r.k)![2](state, player, perm?.obj),
});
defineCount<{ k: string }>({
  id: 'n30',
  read: (c) => (/^(?:the amount of )?\{S\} spent to cast ~$/.test(c) ? { k: 'snow' } : /^(?:the )?damage dealt to your opponents this turn$/.test(c) ? { k: 'oppdmg' } : /^the number of lands you had enter (?:the battlefield under your control )?this turn$/.test(c) ? { k: 'landin' } : undefined),
  value: ({ state, player, r, source }) => (r.k === 'snow' ? c30(source).snow ?? 0 : r.k === 'oppdmg' ? ev(state).filter((e) => e.e === 'dmg' && e.to === undefined && e.q !== undefined && e.q !== player).reduce((a, e) => a + (e.n ?? 0), 0) : ev(state).filter((e) => e.e === 'enter' && e.p === player && /\bLand\b/.test(e.c?.typeLine ?? '')).length),
});

// Paradigma: la prima volta che si risolve una magia con questo nome, va in esilio e se ne può lanciare una copia a ogni prima fase principale.
interface Par { p: PlayerId; id: number; name: string }
const lista = (s: GameState) => (st11(s).par30 ??= []) as Par[];
const PARADIGMA = embP('Paradigma', 'At the beginning of your first main phase', 'eot', run((r) => {
  const i = Number(/^Emblema \(Paradigma (\d+)\)/.exec(r.source.card.name)?.[1] ?? -1);
  const d = lista(r.state).find((x) => x.id === i && x.p === r.player);
  const o = d && r.state.players.flatMap((q) => q.exile).find((x) => x.id === d.id);
  if (!o) return;
  r.c.o.par = [o.id];
  next(r, { op: 'may', txt: `lanci una copia di ${o.card.name}?`, t: [{ op: 'fn30', f: 'ancora:copiaParadigma' }] });
}), run(function copiaParadigma(r) { const o = r.state.players.flatMap((q) => q.exile).find((x) => x.id === r.c.o.par?.[0]); r.c.o.par = []; if (o) castCopy12(r.state, r.player, o); }));
defineEffect({
  id: 'parad30',
  resolve: ({ state, player, source }) => {
    if (source.x11?.copy || source.isToken) return true;
    bag(source).exSelf20 = state.turn;
    if (lista(state).some((x) => x.p === player && x.name === source.card.name)) return true;
    lista(state).push({ p: player, id: source.id, name: source.card.name });
    const text = (PARADIGMA.e as { text: string }[])[0].text;
    const card = { id: `emblem:${text}`, name: `Emblema (Paradigma ${source.id})`, manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], layout: 'emblem', legality: 'legal' as const, firstReleased: '', typeLine: 'Emblem', oracleText: text };
    (state.emblems ??= []).push({ player, obj: { id: state.nextId++, card, owner: player, isCommander: false } });
    log(state, `Paradigma: ${source.card.name} resta in esilio e se ne potrà lanciare una copia a ogni prima fase principale.`, player);
    return true;
  },
});
defineFirstLine((script, line, isSpell) => {
  if (!isSpell || !/^Paradigm\.?$/.test(line)) return false;
  script.spellEffects.push(c9('parad30'));
  return true;
});

defineFirstLine((script, line, isSpell) => { const m = isSpell ? /^Madness ((?:\{X\})+(?:\{[WUBRG\d]+\})*)$/.exec(line) : null; if (m) script.madness = m[1]; return !!m; });

// Livelli ("Tiered"): un solo modo, col suo costo in più.
defineCard((card, read) => {
  const t = faceText(card);
  if (!groupOn30('spellrest') || !/^Tiered\b[^\n]*\n/.test(t)) return undefined;
  const s = read({ ...card, id: `${card.id}:tier`, oracleText: t.replace(/^Tiered\b[^\n]*\n/, 'Spree\n').replace(/^• [^—\n]+ — (\{)/gm, '+ $1') });
  return s.modeChoices ? { ...s, modeChoices: s.modeChoices.filter((c) => c.length === 1) } : undefined;
});

// Scudi con un seguito: quando prevengono, parte il programma con la quantità e la fonte.
onPrevent30((state, code, ctl, source, n) => {
  const d = JSON.parse(code) as { o: Record<string, number[]>; p: Record<string, number[]>; n: Record<string, number>; t: unknown[]; src: number; nome: string };
  if (!d.t) return;
  const src = [...state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand, ...q.library]), ...state.stack.map((i) => i.source)].find((o) => o.id === d.src) ?? ({ id: d.src, card: { ...source.card, name: d.nome, oracleText: '', typeLine: 'Instant', colors: [] }, owner: ctl, isCommander: false } as CardObject);
  const who = findPerm(state, source.id)?.controller ?? state.stack.find((i) => i.source.id === source.id)?.controller ?? source.owner;
  const x = { ...d, o: { ...d.o, fonte: [source.id] }, p: { ...d.p, padrone: [who] }, n: { ...d.n, prev: n }, s: {}, x: 0 };
  pushStack(state, { id: state.nextId++, kind: 'trigger', source: src, controller: ctl, effects: [c9('ctx30', { s: JSON.stringify(x) })], text: `${d.nome}: danno prevenuto` });
});

// ————— Abilità che funzionano dal cimitero, scritte su una magia —————
/** Una creatura finta con la stessa riga: se il motore la legge lì, la magia ha la stessa abilità dal cimitero. */
const finta = (line: string) => ({ id: `gy30:${line}`, name: '~', manaCost: '{2}', cmc: 2, colors: [], colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal' as const, firstReleased: '', typeLine: 'Creature — Spirit', oracleText: line, power: '1', toughness: '1' });
const hasGrave = (e: Effect[]): boolean => e.some((x) => x.kind === 'c9' && (x.id === 'graveSelf17' || (!!x.inner && hasGrave(x.inner))));
defineEffect({
  id: 'gy30',
  resolve: ({ state, player, source, item, e }) => {
    // Solo finché la carta è ancora nel cimitero.
    if (!state.players.some((q) => q.graveyard.includes(source))) return true;
    resolveEffects(state, player, source, JSON.parse(String(e.s)) as Effect[], [], item);
    return true;
  },
});
/** "When ~ is put into your graveyard from your library": vedi `millCards` in game.ts. */
defineFirstLine((script, line, isSpell) => {
  const m = isSpell ? /^When ~ is put into your graveyard from your library, @G (\d+)\.?$/.exec(line) : null;
  const e = m && parseEffects(`@P ${m[1]}.`);
  if (!e) return false;
  (script.x11 ??= {}).mill30 = JSON.stringify(e);
  return true;
});
defineFirstLine((script, line, isSpell) => {
  if (!isSpell) return false;
  const g = /^(.+), @G (\d+)\.?$/.exec(line);
  if (g) {
    const s = scriptFor(finta(`${g[1]}, @P ${g[2]}.`));
    if (s.unsupported.length || !s.triggers.length) return false;
    script.triggers.push(...s.triggers.map((t) => ({ ...t, effects: [c9('gy30', { s: JSON.stringify(t.effects), inner: [c9('graveSelf17', { m: 0 })] })] })));
    return true;
  }
  if (!/~ from your graveyard to your hand/.test(line) || !/^(?:When|Whenever|At the beginning|\{|Tap |Sacrifice )/.test(line)) return false;
  const s = scriptFor(finta(line));
  if (s.unsupported.length || s.activated.length) return false;
  if (s.triggers.length && s.triggers.every((t) => hasGrave(t.effects))) { script.triggers.push(...s.triggers); return true; }
  if (s.graveReturn && !script.graveReturn) { script.graveReturn = s.graveReturn; return true; }
  return false;
});
