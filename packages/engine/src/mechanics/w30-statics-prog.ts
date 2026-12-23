/**
 * Ondata 30, area "statics": testi unici scritti come programmi `pg29` (w29-spells-run.ts).
 *
 * `P('testo', …)` lega una frase d'effetto, così com'è scritta sulla carta, a una lista di passi. I passi che mancavano
 * all'interprete stanno in `OPS30`: la fonte e l'oggetto dell'evento, le carte esiliate con lei, i voti, le scelte in cui
 * l'IA non deve prendere tutto.
 */
import { cond18, parseEffects } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { castFreeAsAbility, cmcOf, colorsOf, evalFor29, exiledWith25, findPerm, isCreature, isLand, isType, log, opponents, permValue0, power, refreshAttachments, st11, toughness, transformPerm } from '../game.ts';
import type { CardObject, Permanent } from '../types.ts';
import { takeControl } from './control.ts';
import { addPlusCounters } from './counters.ts';
import { OPS30 } from './registry.ts';
import { c9, defineWhole } from './w30-reg-statics.ts';
import { type Cond, type Group, type Num, type Run, type Step, type Tgt, anyObj, ask, groupOf, ids, num, pls } from './w29-spells-run.ts';
import { count29 } from './w29-statics.ts';

type S = Step | { op: string; [k: string]: unknown };
type G = Partial<Group>;
interface T extends Partial<Tgt> { v: string; tgt?: string; good?: boolean; pl?: 'player' | 'opponent' }
class Unread extends Error {}
/** Una frase già nota al motore, come effetti. */
const E = (t: string): Effect[] => { const e = parseEffects(`${t}.`); if (!e?.length) throw new Unread(t); return e; };
const g = (sp: string, x: G = {}): Group => ({ sp, ...x });
const n = (k: string, v?: string, x: object = {}): Num => ({ k, ...(v && { v }), ...x }) as Num;
const V = (v: string, x: object = {}): Num => n('var', v, x);
const sel = (v: string, sp: string, x: G = {}): S => ({ op: 'sel', v, g: g(sp, x) });
const pick = (v: string, sp: string, min: Num, max: Num, x: G = {}, o: object = {}): S => ({ op: 'pick', v, g: g(sp, x), min, max, ...o });
const zp = (v: string, z: string, pv: string, sp: string, min: Num, max: Num, x: object = {}, gx: G = {}): S => ({ op: 'zpick', v, z, pv, g: g(sp, gx), min, max, ...x });
const mv = (v: string, to: string, x: object = {}): S => ({ op: 'move', v, to, ...x });
const on = (v: string, t: string, x?: Num): S => ({ op: 'do', v, e: E(t), ...(x !== undefined && { x }) });
const eff = (pv: string, t: string, x?: Num): S => ({ op: 'effp', pv, e: E(t), ...(x !== undefined && { x }) });
const times = (pv: string, t: string, k: Num): S => ({ op: 'effp', pv, e: E(t), times: k });
const all = (out = 'all'): S => ({ op: 'pset', out, w: 'all' });
const opp = (out = 'opp'): S => ({ op: 'pset', out, w: 'opp' });
const forp = (pv: string, ...body: S[]): S => ({ op: 'forp', pv, as: 'pc', body });
const none = (v: string): S => ({ op: 'join', v, from: [] });
const add = (v: string, w: string): S => ({ op: 'join', v, from: [v, w] });
const iff = (c: Cond, t: S[], e?: S[]): S => ({ op: 'if', c, t, ...(e && { e }) });
const some = (v: string, sp?: string, x: G = {}): Cond => ({ k: 'some', v, ...(sp !== undefined && { g: g(sp, x) }) });
const cmp = (a: Num, op: string, b: Num): Cond => ({ k: 'cmp', a, op: op as '=', b });
const code = (t: string): Cond => { const c = cond18(t); if (!c) throw new Unread(t); return { k: 'code', s: c }; };
const may = (txt: string, t: S[], e?: S[]): S => ({ op: 'may', txt, t, ...(e && { e }) });
const dmg = (n0: Num, x: object): S => ({ op: 'dmg', n: n0, ...x });
const filt = (v: string, from: string, sp?: string, x: object = {}): S => ({ op: 'filt', v, from, ...(sp !== undefined && { g: g(sp) }), ...x });
const HARM = { harm: true }, TG = { tg: true, harm: true };

const TABLE = new Map<string, () => { tg: T[]; steps: S[] }>();
const norm = (s: string) => s.trim().replace(/\.$/, '').replace(/^./, (x) => x.toLowerCase());
const P = (text: string, f: () => S[] | { tg: T[]; steps: S[] }) => { TABLE.set(norm(text), () => { const r = f(); return Array.isArray(r) ? { tg: [], steps: r } : r; }); };

export const progTexts30 = () => [...TABLE.keys()];
defineWhole((s): Effect[] | undefined => {
  const f = TABLE.get(norm(s));
  if (!f) return undefined;
  try {
    const p = f();
    return [
      ...p.tg.map(({ tgt, good, ...t }, i) => c9('tg29', { target: (tgt ?? t.pl ?? 'permanent') as 'creature', s: JSON.stringify({ ...t, i }), ...(good && { m: 1 }) })),
      c9('pg29', { s: JSON.stringify([{ op: 'me30' }, ...p.steps]), ...(p.tg.length && { m: 1 }) }),
    ];
  } catch (e) { if (e instanceof Unread) return undefined; throw e; }
});

// ————— passi nuovi —————
const objs = (r: Run, v: string): CardObject[] => ids(r, v).map((id) => anyObj(r, id)).filter((o): o is CardObject => !!o);
const perms = (r: Run, v: string): Permanent[] => ids(r, v).map((id) => findPerm(r.state, id)).filter((x): x is Permanent => !!x);
const cardTypes = (o: CardObject) => ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery'].filter((t) => isType(o, t));
Object.assign(OPS30, {
  /** La fonte (`me`), l'oggetto e il giocatore dell'evento (`ev`, `evp`), la quantità (`amt`). */
  me30: (r, s) => {
    void s;
    r.c.o.me = [r.source.id];
    if (r.item?.subject !== undefined) r.c.o.ev = [r.item.subject];
    if (r.item?.subjectPlayer !== undefined) r.c.p.evp = [r.item.subjectPlayer];
    r.c.n.amt = r.item?.amount ?? 0;
    // Chi ha inflitto il danno: la creatura dell'evento o la fonte stessa.
    r.c.o.dl = /Whenever a creature you control deals/.test(r.source.card.oracleText) && r.c.o.ev ? r.c.o.ev : r.c.o.me;
    // Il giocatore scelto (`ch`), la creatura scelta (`cr`), la creatura incantata o equipaggiata (`host`).
    const x = findPerm(r.state, r.source.id);
    r.c.p.ch = x?.enchantedPlayer !== undefined ? [x.enchantedPlayer] : [];
    r.c.o.cr = [((x ?? r.source) as Permanent).x11?.cr30 as number | undefined].filter((v): v is number => v !== undefined);
    r.c.o.host = x?.attachedTo !== undefined ? [x.attachedTo] : [];
  },
  /** Le carte esiliate con la fonte. */
/** Anche quelle esiliate per pagare il suo costo (Gorex). */
  exw30: (r, s) => { const paid = (r.source.x11?.delvIds30 ?? []) as number[]; const x = findPerm(r.state, r.source.id); r.c.o[s.v] = x ? exiledWith25(r.state, x).map((o) => o.id) : ((r.source.x11?.exwL29 ?? r.source.x11?.exw29 ?? []) as number[]).filter((id) => r.state.players.some((p) => p.exile.some((o) => o.id === id)));  r.c.o[s.v].push(...paid.filter((id) => !r.c.o[s.v].includes(id) && r.state.players.some((p) => p.exile.some((o) => o.id === id)))); },
  /** Un conteggio del motore (`count29`). */
  cnt30: (r, s) => { r.c.n[s.v] = Math.max(0, evalFor29(r.state, s.pv ? pls(r, s.pv)[0] ?? r.player : r.player, JSON.parse(s.c), r.source)); },
  /** Un permanente per nome diverso. */
  uniq30: (r, s) => { const seen = new Set<string>(); r.c.o[s.v] = ids(r, s.v).filter((id) => { const k = anyObj(r, id)?.card.name ?? ''; if (seen.has(k)) return false; seen.add(k); return true; }); },
  /** Tiene solo le carte (o i permanenti) la cui riga dei tipi (non) corrisponde. */
  re30: (r, s) => { const re = new RegExp(s.re); r.c.o[s.v] = ids(r, s.from ?? s.v).filter((id) => { const o = anyObj(r, id); return !!o && re.test(`${o.card.typeLine.split(' // ')[0]}${s.kw && o.card.oracleText.includes(s.kw) ? ` ${s.kw}` : ''}${s.cost ? o.card.manaCost : ''}`) !== !!s.not; }); },
  /** Sacrificare quanti se ne vuole (o scartare): l'IA solo le cose da poco. */
  any30: (r, s) => {
    const by = r.player;
    const cs = s.z === 'hand' ? r.state.players[by].hand.filter((o) => o !== r.source).map((o) => ({ id: o.id, name: o.card.name, low: isLand(o) && r.state.battlefield.filter((x) => x.controller === by && isLand(x.obj)).length >= 6 }))
      : groupOf(r, s.g).map((x) => ({ id: x.obj.id, name: x.obj.card.name, low: !!(x.obj.token || x.obj.isToken) && power(x) <= 1 }));
    cs.sort((a, b) => Number(b.low) - Number(a.low));
    ask(r, by, s.v, cs.map((c) => c.name), cs.map((c) => c.id), 0, cs.length, cs.map((c, i) => (c.low ? i : -1)).filter((i) => i >= 0), s.txt);
  },
  /** Quante carte dell'insieme hanno lo stesso valore di mana di un'altra; se tutte condividono un tipo. */
  same30: (r, s) => {
    const os = objs(r, s.v);
    if (s.k === 'mv') r.c.n[s.out] = os.filter((o) => os.some((y) => y !== o && cmcOf(y) === cmcOf(o))).length;
    else if (s.k === 'pair') r.c.n[s.out] = os.some((o, i) => os.some((y, j) => j > i && cardTypes(o).some((t) => cardTypes(y).includes(t)))) ? 1 : 0;
    else r.c.n[s.out] = os.length && cardTypes(os[0]).some((t) => os.every((o) => cardTypes(o).includes(t))) ? 1 : 0;
  },
  /** I voti per dei permanenti. */
  tally30: (r, s) => { for (const id of ids(r, s.v)) r.c.n[`tv:${id}`] = (r.c.n[`tv:${id}`] ?? 0) + 1; r.c.o.tv = [...new Set([...(r.c.o.tv ?? []), ...ids(r, s.v)])]; },
  most30: (r, s) => { const l = r.c.o.tv ?? []; const m = Math.max(0, ...l.map((id) => r.c.n[`tv:${id}`] ?? 0)); r.c.o[s.v] = l.filter((id) => (r.c.n[`tv:${id}`] ?? 0) === m); },
  /** Tiene i primi oggetti finché il valore totale non supera il massimo. */
  trim30: (r, s) => { let left = num(r, s.n); r.c.o[s.v] = ids(r, s.v).filter((id) => { const o = anyObj(r, id); const m = o ? cmcOf(o) : 0; if (m > left) return false; left -= m; return true; }); },
  /** Controllati ma non posseduti da te. */
  stolen30: (r, s) => { r.c.o[s.v] = groupOf(r, s.g).filter((x) => x.obj.owner !== x.controller).map((x) => x.obj.id); },
  owned30: (r, s) => { r.c.o[s.v] = groupOf(r, s.g).filter((x) => x.obj.owner === (s.pv ? pls(r, s.pv)[0] : r.player)).map((x) => x.obj.id); },
  ring30: (r, s) => { const b = (st11(r.state).ring as Record<number, { bearer?: number }> | undefined)?.[r.player]?.bearer; const x = b === undefined ? undefined : findPerm(r.state, b); r.c.n[s.v] = x ? Math.max(0, power(x)) : 0; },
  convert30: (r) => { const x = findPerm(r.state, r.source.id); if (x) transformPerm(r.state, x); },
  /** Scambia il controllo di due permanenti. */
  swap30: (r, s) => { const [a] = perms(r, s.a), [b] = perms(r, s.b); if (!a || !b || a.controller === b.controller) return; const [p, q] = [a.controller, b.controller]; takeControl(r.state, q, a); takeControl(r.state, p, b); refreshAttachments(r.state); log(r.state, `${r.state.players[p].name} e ${r.state.players[q].name} si scambiano ${a.obj.card.name} e ${b.obj.card.name}.`, r.player); },
  /** Una carta dalla mano o un permanente: sceglie il giocatore. */
  handOrPerm30: (r, s) => {
    const by = pls(r, s.pv)[0];
    if (by === undefined) return;
    const hs = r.state.players[by].hand.map((o) => ({ id: o.id, t: `${o.card.name} (mano)`, v: 1 + cmcOf(o) * 0.7 }));
    const xs = r.state.battlefield.filter((x) => x.controller === by).map((x) => ({ id: x.obj.id, t: x.obj.card.name, v: permValue0(x) }));
    const l = [...hs, ...xs].sort((a, b) => a.v - b.v);
    r.c.o[s.v] = [];
    if (l.length) ask(r, by, s.v, l.map((x) => x.t), l.map((x) => x.id), 1, 1, [0], 'quale carta della mano o quale permanente esili?');
  },
  /** Nomi scelti finora per la fonte. */
  names30: (r, s) => { const l = ((r.source.x11 ??= {}).names30 ??= []) as string[]; if (r.c.s[s.v]) l.push(r.c.s[s.v]); r.c.o[s.out] = r.state.battlefield.filter((x) => isCreature(x.obj) && l.includes(x.obj.card.name)).map((x) => x.obj.id); },
  /** Pedine con un nome proprio: "except it's a legendary Alien named Prisoner Zero". */
  rename30: (r, s) => { for (const x of perms(r, s.v)) { const c = x.obj.front ?? x.obj.card; x.obj.card = { ...c, id: `${c.id}:nm30:${s.name}`, name: s.name, typeLine: /^Legendary /.test(c.typeLine) ? c.typeLine : `Legendary ${c.typeLine}` }; } refreshAttachments(r.state); },
  /** Differenza tra forza e costituzione. */
  diff30: (r, s) => { const [x] = perms(r, s.v); r.c.n[s.out] = x ? Math.abs(power(x) - toughness(x)) : 0; },
  colors30: (r, s) => { r.c.n[s.out] = objs(r, s.v).reduce((t, o) => t + colorsOf(o).length, 0); },
  /** I giocatori con meno creature. */
  fewest30: (r, s) => { const ps = r.state.players.filter((p) => !p.lost); const k = (p: number) => r.state.battlefield.filter((x) => x.controller === p && isCreature(x.obj)).length; const m = Math.min(...ps.map((p) => k(p.id))); r.c.p[s.out] = ps.filter((p) => k(p.id) === m).map((p) => p.id); },
  randOpp30: (r, s) => { const os = opponents(r.state, r.player); r.c.p[s.out] = os.length ? [os[r.state.nextId % os.length].id] : []; },
  flip30: (r, s) => { for (const x of r.state.battlefield) if (pls(r, s.pv).includes(x.controller) && (isCreature(x.obj) || isLand(x.obj) || isType(x.obj, 'Artifact'))) x.tapped = !x.tapped; },
/** L'IA sceglie i danni giusti per uccidere la creatura, se se lo può permettere. */
  hell30: (r, s) => { if (!r.state.players[r.player].isHuman) r.c.n[s.k] = r.state.players[r.player].life > r.c.n.th + 5 ? r.c.n.th : 0; },
} satisfies Record<string, (r: Run, s: any) => void>);
const cnt = (v: string, t: string): S => { const c = count29(t); if (!c) throw new Unread(t); return { op: 'cnt30', v, c: JSON.stringify(c) }; };

// ————— capitoli —————
P('Other creatures you control get +2/+2 until end of turn. Put an indestructible counter on each of them', () => [sel('o', 'creature', { who: 'you', ex: 'me' }), on('o', 'Target creature gets +2/+2 until end of turn'), on('o', 'Put an indestructible counter on target creature')]);
P("The Ring tempts you, then each player mills cards equal to your Ring-bearer's power", () => [eff('you', 'The Ring tempts you'), { op: 'ring30', v: 'k' }, all(), eff('all', 'Mill X cards', V('k'))]);
P("Return each creature that isn't a Kraken, Leviathan, Merfolk, Octopus, or Serpent to its owner's hand", () => [sel('o', 'creature'), { op: 're30', v: 'o', re: '\\b(?:Kraken|Leviathan|Merfolk|Octopus|Serpent)\\b', kw: 'Changeling', not: true }, mv('o', 'hand')]);
P('Starting with you, each player chooses up to one permanent with mana value 3 or greater from among permanents your opponents control. Exile those permanents', () => [all(), none('w'), forp('all', pick('v', 'permanent', 0, 1, { who: 'opp', q: [['mv', '>=', 3]] }, { by: 'pc', ...HARM }), add('w', 'v')), mv('w', 'exile')]);
P("Each opponent chooses a creature with the greatest mana value among creatures they control. Return those creatures to their owners' hands", () => [opp(), none('w'), forp('opp', pick('v', 'creature', 1, 1, { pv: 'pc', ext: ['mv', 'max'] }, { by: 'pc' }), add('w', 'v')), mv('w', 'hand')]);
P("Exile all opponents' graveyards", () => [opp(), { op: 'zsel', v: 'w', z: 'gy', pv: 'opp', g: g('') }, mv('w', 'exile')]);
P("Discard a card, then draw two cards. When you discard a card this way, ~ deals damage equal to that card's mana value to each opponent", () => [zp('v', 'hand', 'you', '', 1, 1, { worst: true, txt: 'quale carta scarti?' }), { op: 'disc', v: 'v' }, eff('you', 'Draw two cards'), opp(), dmg(n('mv', 'v'), { pv: 'opp' })]);
P("Choose a card name. Search target opponent's graveyard, hand, and library for up to four cards with that name and exile them. Then that player shuffles", () => ({ tg: [{ v: 'p', pl: 'opponent' }], steps: [{ op: 'nameopt', v: 'nm', sp: 'nonland' }, zp('v', 'gyhl', 'p', '', 0, 4, { by: 'you' }, { name: 'nm' }), mv('v', 'exile'), { op: 'shuf', pv: 'p' }] }));
P('For each player, exile up to one target non-Saga, nonland permanent that player controls until ~ leaves the battlefield', () => [all(), forp('all', pick('v', 'non-Saga nonland permanent', 0, 1, { pv: 'pc' }, TG), on('v', 'Exile target permanent until ~ leaves the battlefield'))]);
P("Put two +1/+1 counters on each creature you control that's a Zombie or Mutant", () => [sel('o', 'Zombie creature§Mutant creature', { who: 'you' }), { op: 'ctr', v: 'o', n: 2 }]);
P("Return ~ and the exiled card to their owner's hand", () => [{ op: 'exw30', v: 'w' }, mv('w', 'hand'), mv('me', 'hand')]);
P("Choose any number of artifact tokens and/or creature tokens you control with different names. For each of them, create a token that's a copy of it", () => [sel('o', 'artifact token§creature token', { who: 'you' }), { op: 'uniq30', v: 'o' }, pick('v', '', 0, 99, { of: 'o' }), { op: 'copy', v: 'v' }]);
P('Search your library for a card, exile it face down, then shuffle', () => [zp('v', 'lib', 'you', '', 1, 1), mv('v', 'exile'), { op: 'shuf', pv: 'you' }]);
P("Turn the exiled card face up. If it's a creature card, you lose life equal to its mana value", () => [{ op: 'exw30', v: 'w' }, filt('c', 'w', 'creature'), eff('you', 'You lose X life', n('mv', 'c'))]);
P("You may put the exiled card onto the battlefield if it's a creature card. If you don't put it onto the battlefield, put it into its owner's hand", () => [{ op: 'exw30', v: 'w' }, zp('v', 'exile', 'you', 'creature', 0, 1, {}, { of: 'w' }), mv('v', 'bf', { ctl: 'you' }), filt('r', 'w', undefined, { not: 'v' }), mv('r', 'hand')]);
P("Each player may discard a card. Each player who doesn't loses 3 life", () => [all(), forp('all', zp('v', 'hand', 'pc', '', 0, 1, { by: 'pc', worst: true, txt: 'puoi scartare una carta (altrimenti perdi 3 punti vita).' }), iff(some('v'), [{ op: 'disc', v: 'v' }], [eff('pc', 'You lose 3 life')]))]);
P('Sacrifice any number of creatures. Search your library and/or graveyard for a creature card with mana value less than or equal to the number of creatures sacrificed this way and put it onto the battlefield. If you search your library this way, shuffle', () => [{ op: 'any30', v: 's', g: g('creature', { who: 'you' }), txt: 'quali creature sacrifichi?' }, { op: 'sac', v: 's' }, zp('v', 'gyl', 'you', 'creature', 0, 1, {}, { q: [['mv', '<=', n('size', 's')]] }), mv('v', 'bf', { ctl: 'you' }), { op: 'shuf', pv: 'you' }]);
P('Each player mills four cards. Then you may exile a creature or planeswalker card from each graveyard', () => [all(), eff('all', 'Mill four cards'), forp('all', zp('v', 'gy', 'pc', 'creature§planeswalker', 0, 1, { by: 'you' }), mv('v', 'exile'))]);
P('Until end of turn, you may cast spells from among cards exiled with ~, and you may spend mana as though it were mana of any color to cast those spells', () => [{ op: 'exw30', v: 'w' }, filt('c', 'w', 'nonland'), { op: 'play', v: 'c', until: 'turn', any: true }]);
P('For each opponent, gain control of up to one target nonlegendary creature that player controls for as long as ~ remains on the battlefield', () => [opp(), forp('opp', pick('v', 'nonlegendary creature', 0, 1, { pv: 'pc' }, TG), on('v', 'Gain control of target creature for as long as ~ remains on the battlefield'))]);
P("Draw a card for each creature you control but don't own", () => [{ op: 'stolen30', v: 'o', g: g('creature', { who: 'you' }) }, eff('you', 'Draw X cards', n('size', 'o'))]);
P('Starting with you, each player chooses a creature. Destroy each creature chosen this way', () => [all(), none('w'), forp('all', pick('v', 'creature', 1, 1, {}, { by: 'pc', ...HARM }), add('w', 'v')), { op: 'kill', v: 'w' }]);
P("Choose target nontoken creature you control that doesn't have the same name as a token you control. Create a token that's a copy of it, except it isn't legendary, is a Reflection in addition to its other types, and has haste", () => [sel('t', 'token', { who: 'you' }), sel('a', 'nontoken creature', { who: 'you' }), sel('b', 'nontoken creature', { who: 'you', same: ['name', 't'] }), filt('c', 'a', undefined, { not: 'b' }), pick('v', '', 1, 1, { of: 'c' }, { tg: true }), { op: 'copy', v: 'v', fl: ['nl', 'sub=Reflection', 'kw=haste'] }]);
P('Starting with you, each player votes for innocent or guilty. If guilty gets more votes, the owner of each card exiled with ~ puts that card on the bottom of their library', () => [{ op: 'vote', opts: ['guilty', 'innocent'] }, iff(cmp(V('voti:guilty'), '>', V('voti:innocent')), [{ op: 'exw30', v: 'w' }, mv('w', 'bottom')])]);
P("Choose up to three target creature cards with total mana value 8 or less in your graveyard. Return each of them to the battlefield with a necrodermis counter on it. They're artifacts in addition to their other types", () => [zp('v', 'gy', 'you', 'creature', 0, 3, { tot: 8 }), mv('v', 'bf', { ctl: 'you' }), on('v', 'Put a necrodermis counter on target creature'), { op: 'become', v: 'v', ty: 'Artifact', add: true, tag: 'nec' }]);
P('Reveal up to five nonland cards from your hand. For each of those cards that has the same mana value as another card revealed this way, create a Treasure token', () => [zp('v', 'hand', 'you', 'nonland', 0, 5), { op: 'same30', v: 'v', k: 'mv', out: 'k' }, times('you', 'Create a Treasure token', V('k'))]);
P('Pay any amount of {E}. If you paid one or more {E} this way, shuffle your library, then exile that many cards from the top. You may play one of those cards without paying its mana cost', () => [{ op: 'energy' }, iff(cmp(V('paid'), '>', 0), [{ op: 'shuf', pv: 'you' }, { op: 'top', v: 'v', n: V('paid') }, mv('v', 'exile'), { op: 'cast', v: 'v', max: 1 }])]);
P('You may put a creature card from your hand onto the battlefield. If its mana cost contains {X}, it enters with a number of +1/+1 counters on it equal to the number of lands you control', () => [zp('v', 'hand', 'you', 'creature', 0, 1), mv('v', 'bf', { ctl: 'you' }), { op: 're30', v: 'x', from: 'v', re: '\\{X\\}', cost: true }, { op: 'ctr', v: 'x', n: n('gsize', undefined, { g: g('land', { who: 'you' }) }) }]);
P('Exile a creature with the greatest power among creatures target opponent controls', () => ({ tg: [{ v: 'p', pl: 'opponent' }], steps: [pick('v', 'creature', 1, 1, { pv: 'p', ext: ['pw', 'max'] }, HARM), mv('v', 'exile')] }));
const swap = (sp: string): S[] => [pick('a', sp, 1, 1, { who: 'opp' }, TG), pick('b', sp, 1, 1, { who: 'you', same: ['type', 'a'] }, { by: 'you', ...TG }), { op: 'swap30', a: 'a', b: 'b' }];
P('You may exchange control of two target nonbasic, noncreature permanents that share a card type', () => [may('scambi due permanenti?', swap('nonbasic noncreature permanent'))]);
P('Exchange control of two target nonland permanents that share a card type', () => swap('nonland permanent'));
P("Scry 4, then you may reveal the top card of your library. If it's a planeswalker card, put it into your hand", () => [eff('you', 'Scry 4'), { op: 'top', v: 'v', n: 1, look: true }, filt('w', 'v', 'planeswalker'), mv('w', 'hand')]);
P('Each player secretly votes for up to one creature, then those votes are revealed. If no creature got votes, each player draws a card. Otherwise, destroy each creature with the most votes or tied for most votes', () => [all(), none('tv'), forp('all', pick('v', 'creature', 0, 1, {}, { by: 'pc', ...HARM, txt: 'per quale creatura voti?' }), { op: 'tally30', v: 'v' }), { op: 'most30', v: 'w' }, iff(some('w'), [{ op: 'kill', v: 'w' }], [eff('all', 'Draw a card')])]);
P("Create a token that's a copy of target creature, except it's a legendary Alien named Prisoner Zero", () => ({ tg: [{ v: 'v', f: 'creature', tgt: 'creature', good: true }], steps: [{ op: 'copy', v: 'v', fl: ['setSub=Alien'], out: 'c' }, { op: 'rename30', v: 'c', name: 'Prisoner Zero' }] }));
P('If you have one or fewer cards in hand, draw four cards. Otherwise, scry 2, then draw two cards', () => [iff(cmp(n('hand', undefined, { pv: 'you' }), '<=', 1), [eff('you', 'Draw four cards')], [eff('you', 'Scry 2'), eff('you', 'Draw two cards')])]);
const MUT = ['nl', 'sub=Mutant'];
P("Exile target creature card from your graveyard. Create a token that's a copy of it, except it isn't legendary and is a Mutant in addition to its other types", () => [zp('v', 'gy', 'you', 'creature', 1, 1), mv('v', 'exile'), { op: 'copy', v: 'v', fl: MUT }]);
P("Create a token that's a copy of a card exiled with ~, except it isn't legendary and is a Mutant in addition to its other types", () => [{ op: 'exw30', v: 'w' }, zp('v', 'exile', '*', '', 1, 1, { by: 'you' }, { of: 'w' }), { op: 'copy', v: 'v', fl: MUT }]);
P('Choose a creature card name, then goad all creatures with a name chosen for ~', () => [{ op: 'nameopt', v: 'nm', sp: 'creature' }, { op: 'names30', v: 'nm', out: 'o' }, on('o', 'Goad target creature')]);
P("You may put a Hero creature card with mana value 3 or less from your hand onto the battlefield. If you don't, draw a card", () => [zp('v', 'hand', 'you', 'Hero creature', 0, 1, {}, { q: [['mv', '<=', 3]] }), iff(some('v'), [mv('v', 'bf', { ctl: 'you' })], [eff('you', 'Draw a card')])]);
P("Reveal cards from the top of your library until you reveal a Doctor card, a card with doctor's companion, or a Vehicle card. Put that card into your hand and the rest on the bottom of your library in a random order", () => [{ op: 'top', v: 'l', n: 999 }, { op: 're30', v: 'm', from: 'l', re: "\\bDoctor\\b|\\bVehicle\\b|Doctor's companion$", kw: "Doctor's companion" }, { op: 'firstOf30', from: 'l', m: 'm', v: 'v', rest: 'r' }, mv('v', 'hand'), mv('r', 'bottom', { rand: true })]);
Object.assign(OPS30, {
  /** Le carte dell'insieme `from` fino alla prima che sta in `m`. */
  firstOf30: (r: Run, s: { from: string; m: string; v: string; rest: string }) => { const l = ids(r, s.from), i = l.findIndex((id) => ids(r, s.m).includes(id)); r.c.o[s.v] = i < 0 ? [] : [l[i]]; r.c.o[s.rest] = i < 0 ? l : l.slice(0, i); r.c.s.shown = '1'; if (i >= 0) log(r.state, `Rivela ${anyObj(r, l[i])?.card.name} (dopo altre ${i} carte).`, r.player); },
});
P('For each player, exile up to one other target enchantment or creature that player controls until ~ leaves the battlefield', () => [all(), forp('all', pick('v', 'enchantment§creature', 0, 1, { pv: 'pc', ex: 'me' }, TG), on('v', 'Exile target permanent until ~ leaves the battlefield'))]);
P("Return two cards exiled with ~ to the battlefield under their owners' control and put the rest on the bottom of their owners' libraries", () => [{ op: 'exw30', v: 'w' }, zp('v', 'exile', '*', '', 2, 2, { by: 'you' }, { of: 'w' }), filt('r', 'w', undefined, { not: 'v' }), mv('v', 'bf'), mv('r', 'bottom')]);
P('Any number of target Shapeshifter creatures you control have base power and toughness 4/4', () => [pick('v', 'Shapeshifter creature', 0, 99, { who: 'you' }, { tg: true }), { op: 'become', v: 'v', p: 4, t: 4, add: true, tag: 'bears' }]);
P('Choose up to one target creature or planeswalker. Each creature with power 4 or greater you control deals damage equal to its power to that permanent', () => [pick('v', 'creature§planeswalker', 0, 1, {}, TG), sel('s', 'creature', { who: 'you', q: [['pw', '>=', 4]] }), dmg(n('pw', '@'), { src: 's', v: 'v' })]);
P('Choose target opponent. If they control fewer lands than you, create a number of 4/4 green Troll Warrior creature tokens with trample equal to the difference', () => ({ tg: [{ v: 'p', pl: 'opponent' }], steps: [eff('you', 'Create X 4/4 green Troll Warrior creature tokens with trample', n('sum', undefined, { a: n('gsize', undefined, { g: g('land', { who: 'you' }) }), b: n('gsize', undefined, { g: g('land', { pv: 'p' }), mul: -1 }) }))] }));
P('Exile cards from the top of your library until you exile a legendary card. You may play that card for as long as ~ remains on the battlefield. Put the rest of those exiled cards on the bottom of your library in a random order', () => [{ op: 'until', v: 'v', rest: 'r', pv: 'you', g: g('legendary card') }, { op: 'play', v: 'v', until: 'exiled' }, mv('r', 'bottom', { rand: true })]);
const DOCT = may('esili tutte le altre creature?', [sel('a', 'creature'), filt('o', 'a', undefined, { not: 'v' }), mv('o', 'exile'), dmg(13, { pv: 'you' })]);
P('Choose up to three Doctors. You may exile all other creatures. If you do, ~ deals 13 damage to you', () => [pick('v', 'Doctor', 0, 3), { op: 'let', v: 'lf', n: n('life', undefined, { pv: 'you' }) }, iff(cmp(V('lf'), '>', 18), [DOCT], [{ ...DOCT, no: true } as S])]);
P('Discard any number of cards, then investigate twice for each card discarded this way', () => [{ op: 'any30', v: 'v', z: 'hand', txt: 'quali carte scarti?' }, { op: 'disc', v: 'v' }, times('you', 'Investigate twice', n('size', 'v'))]);
P("Sacrifice another creature. If you can't, ~ deals 6 damage to you", () => [pick('v', 'creature', 1, 1, { who: 'you', ex: 'me' }, { by: 'you', ...HARM }), iff(some('v'), [{ op: 'sac', v: 'v' }], [dmg(6, { pv: 'you' })])]);
P('Put a +1/+1 counter on target creature you control with the greatest power', () => [pick('v', 'creature', 1, 1, { who: 'you', ext: ['pw', 'max'] }, { tg: true }), { op: 'ctr', v: 'v', n: 1 }]);
P('Target creature you control with the greatest power gains flying, first strike, and lifelink until end of turn', () => [pick('v', 'creature', 1, 1, { who: 'you', ext: ['pw', 'max'] }, { tg: true }), on('v', 'Target creature gains flying, first strike, and lifelink until end of turn')]);
P('Choose three cards in each graveyard. Their owners shuffle those cards into their libraries', () => [all(), forp('all', zp('v', 'gy', 'pc', '', 3, 3, { by: 'you' }), mv('v', 'bottom'), { op: 'shuf', pv: 'pc' })]);
P("Look at the top card of each player's library", () => [{ op: 'look30' }]);
Object.assign(OPS30, { look30: (r: Run) => { if (r.state.players[r.player].isHuman) for (const p of r.state.players) if (!p.lost && p.library[0]) log(r.state, `In cima al grimorio di ${p.name}: ${p.library[0].card.name}.`, r.player); } });
P('Gain control of up to two target creatures with total mana value 6 or less for as long as ~ remains on the battlefield', () => [pick('v', 'creature', 0, 2, { who: 'opp', q: [['mv', '<=', 6]] }, TG), { op: 'trim30', v: 'v', n: 6 }, on('v', 'Gain control of target creature for as long as ~ remains on the battlefield')]);
P('You may put a card you own from outside the game on top of your library', () => [{ op: 'log', t: 'In Commander non ci sono carte fuori dal gioco da prendere.' }]);
P('You may exile a Human you control and an artifact you control. If you do, search your library for a Doctor card, put it onto the battlefield, then shuffle', () => [pick('a', 'Human', 0, 1, { who: 'you' }, { txt: 'quale Umano esili?' }), pick('b', 'artifact', 0, 1, { who: 'you', ex: 'a' }, { txt: 'quale artefatto esili?' }), iff({ k: 'and', a: some('a'), b: some('b') }, [mv('a', 'exile'), mv('b', 'exile'), zp('v', 'lib', 'you', 'Doctor', 0, 1), mv('v', 'bf', { ctl: 'you' }), { op: 'shuf', pv: 'you' }])]);
P('Create a Spellgorger Weird token', () => [eff('you', 'Create a 2/2 red Weird creature token with "Whenever you cast a noncreature spell, put a +1/+1 counter on ~."')]);
P('Tap any number of untapped artifacts you control. When you do, ~ deals that much damage to target creature or planeswalker', () => [pick('a', 'untapped artifact', 0, 99, { who: 'you' }), on('a', 'Tap target permanent'), iff(some('a'), [pick('v', 'creature§planeswalker', 1, 1, {}, TG), dmg(n('size', 'a'), { v: 'v' })])]);
P('The owner of up to one target creature draws two cards, then shuffles that creature into their library', () => [pick('v', 'creature', 0, 1, {}, TG), { op: 'pof', v: 'v', out: 'p', own: true }, iff(some('v'), [eff('p', 'Draw two cards'), mv('v', 'bottom'), { op: 'shuf', pv: 'p' }])]);
P('Choose target creature. Its owner shuffles it into their library, then investigates', () => ({ tg: [{ v: 'v', f: 'creature', tgt: 'creature' }], steps: [{ op: 'pof', v: 'v', out: 'p', own: true }, mv('v', 'bottom'), { op: 'shuf', pv: 'p' }, eff('p', 'Investigate')] }));
P('Choose up to two target cards in graveyards. The owners of those cards shuffle them into their libraries', () => [zp('v', 'gy', '*', '', 0, 2, { by: 'you' }), { op: 'pof', v: 'v', out: 'p', own: true }, mv('v', 'bottom'), { op: 'shuf', pv: 'p' }]);
P('If all cards exiled with ~ share a card type, you gain 10 life', () => [{ op: 'exw30', v: 'w' }, { op: 'same30', v: 'w', k: 'all', out: 'k' }, iff(cmp(V('k'), '=', 1), [eff('you', 'You gain 10 life')])]);

// ————— altri testi —————
P('You may put a creature or Vehicle card from your hand onto the battlefield. If you put an artifact onto the battlefield this way, put two +1/+1 counters on it', () => [zp('v', 'hand', 'you', 'creature§Vehicle', 0, 1), mv('v', 'bf', { ctl: 'you' }), filt('a', 'v', 'artifact'), { op: 'ctr', v: 'a', n: 2 }]);
P("Exile the top two cards of target opponent's library face down. You may look at and play those cards for as long as they remain exiled", () => ({ tg: [{ v: 'p', pl: 'opponent' }], steps: [{ op: 'top', v: 'v', pv: 'p', n: 2 }, { op: 'play', v: 'v', until: 'exiled' }] }));
P('You draw a card. Each opponent exiles a card from their hand or a permanent they control', () => [eff('you', 'Draw a card'), opp(), none('w'), forp('opp', { op: 'handOrPerm30', v: 'v', pv: 'pc' }, add('w', 'v')), mv('w', 'exile')]);
P("Each opponent who doesn't control a legendary creature or planeswalker loses the game", () => [opp(), forp('opp', sel('v', 'legendary creature§legendary planeswalker', { pv: 'pc' }), iff({ k: 'not', c: some('v') }, [eff('pc', 'You lose the game')]))]);
P('Search your library for up to two basic Forest cards, reveal them, put one onto the battlefield tapped and the other into your hand, then shuffle', () => [zp('v', 'lib', 'you', 'basic Forest', 0, 2), zp('a', 'lib', 'you', '', 1, 1, { txt: 'quale entra nel campo di battaglia?' }, { of: 'v' }), filt('b', 'v', undefined, { not: 'a' }), mv('a', 'bf', { ctl: 'you', tap: true }), mv('b', 'hand'), { op: 'shuf', pv: 'you' }]);
P('~ deals that much damage to target creature or planeswalker that player controls', () => [pick('v', 'creature§planeswalker', 1, 1, { pv: 'evp' }, TG), dmg(V('amt'), { v: 'v' })]);
P("Look at the top X cards of your library, where X is ~'s power. Put any number of land cards from among them onto the battlefield tapped, then shuffle", () => [{ op: 'top', v: 'l', n: n('pw', 'me') }, zp('v', 'lib', 'you', 'land', 0, 99, {}, { of: 'l' }), mv('v', 'bf', { ctl: 'you', tap: true }), { op: 'shuf', pv: 'you' }]);
P("That spell deals damage to each opponent equal to the number of instant and sorcery spells you've cast this turn", () => [cnt('k', "instant and sorcery spells you've cast this turn"), opp(), dmg(V('k'), { src: 'ev', pv: 'opp' })]);
P('Each player mills four cards. Put a creature card with an even mana value from among the milled cards onto the battlefield under your control', () => [all(), { op: 'top', v: 'w', pv: 'all', n: 4 }, eff('all', 'Mill four cards'), { op: 'let', v: 'z', n: 0 }, zp('v', 'gy', '*', 'creature', 1, 1, { by: 'you' }, { of: 'w', odd: 'z' }), mv('v', 'bf', { ctl: 'you' })]);
P('Exile any number of other nonland permanents you own and control. Return those cards to the battlefield at the beginning of the next end step', () => [{ op: 'owned30', v: 'o', g: g('nonland permanent', { who: 'you', ex: 'me' }) }, { op: 'etbs30', v: 'o' }, pick('v', '', 0, 99, { of: 'o' }), mv('v', 'exile'), { op: 'backend', v: 'v' }]);
Object.assign(OPS30, { etbs30: (r: Run, s: { v: string }) => { if (!r.state.players[r.player].isHuman) r.c.o[s.v] = perms(r, s.v).filter((x) => !(x.obj.token || x.obj.isToken) && !x.attachedTo && !(x.counters ?? 0) && /\bWhen (?:this|[A-Z][^.]{0,40}) enters\b/.test(x.obj.card.oracleText)).map((x) => x.obj.id); } });
P('It gets +X/+X until end of turn, where X is the difference between its power and toughness', () => [{ op: 'diff30', v: 'ev', out: 'k' }, on('ev', 'Target creature gets +X/+X until end of turn', V('k'))]);
P('Put a +1/+1 counter on ~. Then if it has an odd number of counters on it, draw two cards', () => [{ op: 'ctr', v: 'me', n: 1 }, { op: 'odd30', out: 'k' }, iff(cmp(V('k'), '=', 1), [eff('you', 'Draw two cards')])]);
Object.assign(OPS30, { odd30: (r: Run, s: { out: string }) => { const x = findPerm(r.state, r.source.id); r.c.n[s.out] = x ? (Math.abs(x.counters ?? 0) + (x.stun ?? 0) + Object.values(x.named ?? {}).reduce((a, b) => a + Math.max(0, b), 0)) % 2 : 0; } });
P('You may mill that many cards. Put any number of land cards from among them onto the battlefield tapped', () => [may('macini altrettante carte?', [{ op: 'top', v: 'w', n: V('amt') }, eff('you', 'Mill X cards', V('amt')), zp('v', 'gy', 'you', 'land', 0, 99, {}, { of: 'w' }), mv('v', 'bf', { ctl: 'you', tap: true })])]);
P("Draw a card and reveal it. The creature gets +X/+X until end of turn and you lose X life, where X is that card's mana value", () => [{ op: 'top', v: 'w', n: 1, show: true }, eff('you', 'Draw a card'), { op: 'let', v: 'k', n: n('mv', 'w') }, on('host', 'Target creature gets +X/+X until end of turn', V('k')), eff('you', 'You lose X life', V('k'))]);
P('Target opponent exiles cards from the top of their library until they exile a land card', () => ({ tg: [{ v: 'p', pl: 'opponent' }], steps: [{ op: 'until', v: 'a', rest: 'b', pv: 'p', g: g('land') }, mv('b', 'exile'), mv('a', 'exile')] }));
P("Choose an opponent at random. ~ deals damage equal to its power to that player unless they sacrifice a nontoken creature of their choice", () => [{ op: 'randOpp30', out: 'p' }, pick('v', 'nontoken creature', 0, 1, { pv: 'p' }, { by: 'p', txt: 'sacrifichi una creatura non pedina per evitare il danno?' }), iff(some('v'), [{ op: 'sac', v: 'v' }], [dmg(n('pw', 'me'), { pv: 'p' })])]);
P('If it has mutate, draw a card, then discard a card', () => [{ op: 're30', v: 'm', from: 'ev', re: 'Mutate$', kw: 'Mutate' }, iff(some('m'), [eff('you', 'Draw a card, then discard a card')])]);
P('Exile the top ten cards of your library. You may cast any number of spells with total mana value 10 or less from among them without paying their mana costs', () => [{ op: 'top', v: 'v', n: 10 }, mv('v', 'exile'), zp('c', 'exile', 'you', 'nonland', 0, 99, { tot: 10 }, { of: 'v' }), { op: 'cast', v: 'c', max: 99 }]);
P("Choose a card type, then reveal the top two cards of your library. Put all cards of the chosen type revealed this way into your hand and the rest on the bottom of your library in any order", () => [{ op: 'opt', v: 'ty', options: ['land', 'creature', 'artifact', 'enchantment', 'instant', 'sorcery', 'planeswalker', 'battle', 'kindred'], ai: 0, txt: 'quale tipo di carta?' }, { op: 'top', v: 'w', n: 2, show: true }, filt('a', 'w', '', { g: { sp: '', chosen: ['type', 'ty'] } }), filt('b', 'w', undefined, { not: 'a' }), mv('a', 'hand'), { op: 'order', v: 'b' }, mv('b', 'bottom')]);
P('Exile the top six cards of your library. You may cast a Vehicle or artifact creature spell from among them. Then put the rest on the bottom of your library in a random order', () => { throw new Unread('paga il costo'); });
P('Each player gains control of each land they own that you control', () => [all(), forp('all', { op: 'owned30', v: 'o', pv: 'pc', g: g('land', { who: 'you' }) }, { op: 'ctl', v: 'o', pv: 'pc' })]);
P("You may convert ~. If you do, add {C} for each 1 life your opponents have lost this turn", () => [may('converti?', [{ op: 'convert30' }, cnt('k', 'life your opponents have lost this turn'), { op: 'mana', n: V('k'), c: 'C' }])]);
P('You gain 2 life for each 1 life you lost', () => [eff('you', 'You gain X life', V('amt', { mul: 2 }))]);
P("Up to one target player's life total becomes half their starting life total, rounded down", () => [{ op: 'ppick', out: 'p', w: 'all', harm: true, min: 0, max: 1 }, { op: 'half30', pv: 'p' }]);
Object.assign(OPS30, { half30: (r: Run, s: { pv: string }) => { r.c.q.unshift({ op: 'setlife', pv: s.pv, n: 20 }); } });
P("You may cast target instant or sorcery card from an opponent's graveyard without paying its mana cost", () => [opp(), { op: 'zsel', v: 'w', z: 'gy', pv: 'opp', g: g('instant§sorcery') }, { op: 'cast', v: 'w', max: 1 }]);
P('Each player who controls the fewest creatures creates a 4/3 blue Salamander Warrior creature token', () => [{ op: 'fewest30', out: 'p' }, eff('p', 'Create a 4/3 blue Salamander Warrior creature token')]);
P('Sacrifice a permanent for each 1 life you lost', () => [pick('v', 'permanent', V('amt'), V('amt'), { who: 'you' }, { by: 'you', ...HARM, txt: 'quali permanenti sacrifichi?' }), { op: 'sac', v: 'v' }]);
P("It deals an amount of damage of your choice to you and target creature. The damage can't be prevented", () => [pick('v', 'creature', 1, 1, {}, TG), { op: 'let', v: 'th', n: n('th', 'v') }, { op: 'numopt', v: 'k', min: 0, max: n('life', undefined, { pv: 'you', plus: -1 }), txt: 'quanti danni?', ai: 'min' }, { op: 'hell30', k: 'k' }, dmg(V('k'), { v: 'v', np: true }), dmg(V('k'), { pv: 'you', np: true })]);
P('You lose 3 life and draw a card. Then if your life total is 0 or less, create ten 1/1 red Officer creature tokens', () => { throw new Unread('vita a 0'); });
P('Choose up to two other target creatures you control. For each {W}{W} spent to cast ~, put a +1/+1 counter on each of them', () => { throw new Unread('mana speso'); });
P('That player simultaneously untaps each tapped artifact, creature, and land they control and taps each untapped artifact, creature, and land they control', () => [{ op: 'flip30', pv: 'evp' }]);
P('Tap target creature. If evidence was collected, put a stun counter on it', () => ({ tg: [{ v: 'v', f: 'creature', tgt: 'creature' }], steps: [on('v', 'Tap target creature'), iff({ k: 'kicked' }, [on('v', 'Put a stun counter on target creature')])] }));
P('If you control three or fewer lands, you gain 1 life', () => [iff(cmp(n('gsize', undefined, { g: g('land', { who: 'you' }) }), '<=', 3), [eff('you', 'You gain 1 life')])]);
P('That player exiles that many cards from the top of their library. You may play those cards this turn', () => [{ op: 'top', v: 'v', pv: 'evp', n: V('amt') }, { op: 'play', v: 'v', until: 'turn' }]);
P('Any player may sacrifice two lands of their choice or have ~ deal 5 damage to that player. If a player does either, destroy ~', () => [all(), { op: 'let', v: 'done', n: 0 }, forp('all', iff(cmp(V('done'), '=', 0), [{ op: 'opt', v: 'w', by: 'pc', options: ['Niente', 'Sacrifica due terre', 'Subisci 5 danni'], ai: 0, txt: 'distruggi Worms of the Earth?' }, iff(cmp(V('w'), '=', 1), [pick('l', 'land', 2, 2, { pv: 'pc' }, { by: 'pc', ...HARM }), iff(cmp(n('size', 'l'), '=', 2), [{ op: 'sac', v: 'l' }, { op: 'let', v: 'done', n: 1 }])]), iff(cmp(V('w'), '=', 2), [dmg(5, { pv: 'pc' }), { op: 'let', v: 'done', n: 1 }])])), iff(cmp(V('done'), '=', 1), [{ op: 'kill', v: 'me' }])]);
P('If a card is exiled with it, it gets +X/+X until end of turn, where X is the power of the exiled card', () => [{ op: 'exw30', v: 'w' }, on('me', 'Target creature gets +X/+X until end of turn', n('pw', 'w'))]);
P('Exile the top card of each player\'s library. You may cast a spell from among those cards', () => { throw new Unread('paga il costo'); });

// ————— secondo giro —————
Object.assign(OPS30, {
  /** Il giocatore `pv` ha più carte in mano / terre / punti vita di ogni altro. */
  most30p: (r: Run, s: { k: 'hand' | 'land' | 'life'; pv: string; out: string }) => {
    const [p] = pls(r, s.pv);
    const v = (q: number) => (s.k === 'hand' ? r.state.players[q].hand.length : s.k === 'life' ? r.state.players[q].life : r.state.battlefield.filter((x) => x.controller === q && isLand(x.obj)).length);
    r.c.n[s.out] = p !== undefined && r.state.players.every((q) => q.lost || q.id === p || v(q.id) < v(p)) ? 1 : 0;
  },
  /** Paga energia pari a `n` se si può. */
  payE30: (r: Run, s: { n: Num; out: string }) => { const q = r.state.players[r.player], k = num(r, s.n); const ok = (q.energy ?? 0) >= k; if (ok) { q.energy = (q.energy ?? 0) - k; log(r.state, `${q.name} paga ${k} energia.`, r.player); } r.c.n[s.out] = ok ? 1 : 0; },
  /** Assegna la fonte (Equipaggiamento o no) all'oggetto, o l'oggetto alla fonte. */
  att30: (r: Run, s: { v: string; to: string }) => { const [a] = perms(r, s.v), [b] = perms(r, s.to); if (a && b && isCreature(b.obj)) { a.attachedTo = b.obj.id; refreshAttachments(r.state); log(r.state, `${a.obj.card.name} viene assegnato a ${b.obj.card.name}.`, r.player); } },
  bottom30: (r: Run, s: { v: string; pv: string }) => { r.c.o[s.v] = pls(r, s.pv).map((p) => r.state.players[p].library.at(-1)?.id).filter((x): x is number => x !== undefined); },
  /** Simboli di mana colorati nel costo; i colori, per il mana. */
  symbols30: (r: Run, s: { v: string; out: string }) => { r.c.n[s.out] = objs(r, s.v).reduce((t, o) => t + (o.card.manaCost.match(/\{[^}]*[WUBRG][^}]*\}/g) ?? []).length, 0); },
  combo30: (r: Run, s: { v: string; n: number }) => { const [o] = objs(r, s.v); const c = o ? colorsOf(o) : []; if (c.length === 1) r.c.q.unshift({ op: 'mana', n: s.n, c: c[0] }); else if (c.length) r.c.q.unshift({ op: 'combo', n: s.n, c }); },
  /** I punti vita annotati sulla fonte. */
  noted30: (r: Run, s: { out: string; set?: boolean }) => { const x = findPerm(r.state, r.source.id); if (!x) return; if (s.set) (x.x11 ??= {}).num30 = r.state.players[r.player].life; else r.c.n[s.out] = Number(x.x11?.num30 ?? 0); },
  /** Lancia (o mette sul campo, se è una terra) senza pagare, come il giocatore `pv`. */
  castBy30: (r: Run, s: { v: string; pv: string }) => { const [p] = pls(r, s.pv); for (const id of ids(r, s.v)) { const q = r.state.players.find((y) => y.exile.some((o) => o.id === id)); const o = q?.exile.find((y) => y.id === id); if (!q || !o || p === undefined) continue; q.exile.splice(q.exile.indexOf(o), 1); if (!castFreeAsAbility(r.state, p, o, r.source.card.name)) q.exile.push(o); } },
  /** Copia su `to` i segnalini di ogni tipo della fonte. */
  cpctr30: (r: Run, s: { to: string }) => { const a = findPerm(r.state, r.source.id), [b] = perms(r, s.to); if (!a || !b) return; if ((a.counters ?? 0) > 0) addPlusCounters(r.state, b, a.counters!); for (const [k, v] of Object.entries(a.named ?? {})) if (v > 0) (b.named ??= {})[k] = (b.named[k] ?? 0) + v; refreshAttachments(r.state); log(r.state, `${b.obj.card.name} riceve gli stessi segnalini di ${a.obj.card.name}.`, r.player); },
  /** I tipi di permanente tra le carte nel tuo cimitero. */
  ptypes30: (r: Run, s: { out: string }) => { r.c.n[s.out] = new Set(r.state.players[r.player].graveyard.flatMap((o) => cardTypes(o).filter((t) => !/^(?:Instant|Sorcery|Kindred)$/.test(t)))).size; },
  /** Permanenti con un segnalino di un certo nome. */
  withCtr30: (r: Run, s: { v: string; k: string }) => { r.c.o[s.v] = r.state.battlefield.filter((x) => (x.named?.[s.k] ?? 0) > 0).map((x) => x.obj.id); },
  /** Gli oggetti con forza o costituzione pari al numero scelto. */
  eqnum30: (r: Run, s: { v: string }) => { const k = Number(findPerm(r.state, r.source.id)?.x11?.num30 ?? NaN); r.c.o[s.v] = perms(r, s.v).filter((x) => power(x) === k || toughness(x) === k).map((x) => x.obj.id); },
  /** Sceglie da un insieme di carte: l'IA prende le migliori `ai`. */
  some30: (r: Run, s: { v: string; from: string; max: number; ai: number; txt: string }) => { const l = objs(r, s.from).sort((a, b) => cmcOf(b) - cmcOf(a)); ask(r, r.player, s.v, l.map((o) => o.card.name), l.map((o) => o.id), 0, s.max, l.map((_o, i) => i).slice(0, s.ai), s.txt); },
  /** Guadagna energia. */
});
P('Draw a card if that player has more cards in hand than each other player. Then you create a Treasure token if that player controls more lands than each other player. Then you gain 3 life if that player has more life than each other player', () => [['hand', 'Draw a card'], ['land', 'Create a Treasure token'], ['life', 'You gain 3 life']].flatMap(([k, t]) => [{ op: 'most30p', k, pv: 'evp', out: 'k' }, iff(cmp(V('k'), '=', 1), [eff('you', t)])]));
P("Exchange control of ~ and target creature an opponent controls. If you do, you get {E}{E}{E}{E}, then sacrifice that creature unless you pay an amount of {E} equal to its mana value", () => ({ tg: [{ v: 'v', f: "creature you don't control", tgt: 'creature' }], steps: [{ op: 'swap30', a: 'me', b: 'v' }, filt('w', 'v', '', { g: g('', { who: 'you' }) }), iff(some('w'), [eff('you', 'You get {E}{E}{E}{E}'), may('paghi energia pari al valore di mana?', [{ op: 'payE30', n: n('mv', 'v'), out: 'k' }], [{ op: 'let', v: 'k', n: 0 }]), iff(cmp(V('k'), '=', 0), [{ op: 'sac', v: 'v' }])])] }));
P('Gain control of target artifact with mana value X or less. If that artifact is an Equipment, attach it to ~', () => ({ tg: [{ v: 'v', g: g('artifact', { q: [['mv', '<=', { k: 'x' }]] }), tgt: 'artifact' }], steps: [on('v', 'Gain control of target permanent'), filt('w', 'v', 'Equipment'), { op: 'att30', v: 'w', to: 'me' }] }));
P("Exile the top X cards of target opponent's library, where X is the number of outlaws you control. Until end of turn, you may cast spells from among those cards, and mana of any type can be spent to cast those spells", () => ({ tg: [{ v: 'p', pl: 'opponent' }], steps: [{ op: 'top', v: 'v', pv: 'p', n: n('gsize', undefined, { g: g('outlaw', { who: 'you' }) }) }, mv('v', 'exile'), filt('w', 'v', 'nonland'), { op: 'play', v: 'w', until: 'turn', any: true }] }));
P('If there are cards exiled with it, you may play one of them without paying its mana cost', () => [{ op: 'exw30', v: 'w' }, { op: 'cast', v: 'w', max: 1 }]);
P("Exile the bottom card of each opponent's library face down. For as long as those cards remain exiled, you may look at them, you may cast permanent spells from among them, and you may spend mana as though it were mana of any color to cast those spells", () => [opp(), { op: 'bottom30', v: 'v', pv: 'opp' }, mv('v', 'exile'), { op: 're30', v: 'v', re: '\\b(?:Instant|Sorcery|Land)\\b', not: true }, { op: 'play', v: 'v', until: 'exiled', any: true }]);
P("Look at the top card of your library. You may reveal that card if it has three or more colored mana symbols in its mana cost. If you do, add three mana in any combination of its colors and put it into your hand. If you don't reveal it, put it into your hand", () => [{ op: 'top', v: 'v', n: 1, look: true }, { op: 'symbols30', v: 'v', out: 'k' }, iff(cmp(V('k'), '>=', 3), [may('riveli la carta per aggiungere tre mana?', [{ op: 'combo30', v: 'v', n: 3 }])]), mv('v', 'hand')]);
P('It deals X damage to each of up to X target creatures', () => [pick('v', 'creature', 0, { k: 'x' }, {}, TG), dmg({ k: 'x' }, { v: 'v' })]);
P('Draw a card if your life total is greater than or equal to the last noted life total for ~. Then note your life total', () => [{ op: 'noted30', out: 'k' }, iff(cmp(n('life', undefined, { pv: 'you' }), '>=', V('k')), [eff('you', 'Draw a card')]), { op: 'noted30', out: '', set: true }]);
P('You may pay {W}{U}{B}{R}{G} if that player has 10 or less life. When you do, that player loses the game', () => [iff(cmp(n('life', undefined, { pv: 'evp' }), '<=', 10), [{ op: 'unless', pv: 'you', mana: '{W}{U}{B}{R}{G}', t: [eff('evp', 'You lose the game')] }])]);
P('Put a loyalty counter on enchanted planeswalker', () => [on('host', 'Put a loyalty counter on target planeswalker')]);
P("That player exiles the top card of their library. Until end of turn, that creature's controller may play that card and they may spend mana as though it were mana of any color to cast that spell", () => [{ op: 'pof', v: 'ev', out: 'c' }, { op: 'top', v: 'v', pv: 'evp', n: 1 }, { op: 'play', v: 'v', pv: 'c', until: 'turn', any: true }]);
P("If you cast them and there are three or more Dragon and/or Lesson cards in your graveyard, create a token that's a copy of ~, except it's not legendary", () => [{ op: 'zsel', v: 'w', z: 'gy', pv: 'you', g: g('Dragon§Lesson') }, iff({ k: 'and', a: code('you cast it'), b: cmp(n('size', 'w'), '>=', 3) }, [{ op: 'copy', v: 'me', fl: ['nl'] }])]);
P('Target opponent loses life equal to the life that player lost this turn. If no life is lost this way, convert ~', () => ({ tg: [{ v: 'p', pl: 'opponent' }], steps: [{ ...cnt('k', 'life you lost this turn'), pv: 'p' }, eff('p', 'You lose X life', V('k')), iff(cmp(V('k'), '=', 0), [{ op: 'convert30' }])] }));
P('If ~ has counters on it, put the same number of each kind of counter on that creature', () => [{ op: 'cpctr30', to: 'ev' }]);
P("That player exiles the top card of their library. If it's a land card, the player puts it onto the battlefield. Otherwise, the player casts it without paying its mana cost if able", () => [{ op: 'top', v: 'v', pv: 'evp', n: 1, show: true }, mv('v', 'exile'), filt('l', 'v', 'land'), mv('l', 'bf', { ctl: 'evp' }), filt('c', 'v', undefined, { not: 'l' }), { op: 'castBy30', v: 'c', pv: 'evp' }]);
P('That player loses 3 life, searches their library for a card, puts it into their hand, then shuffles', () => [eff('evp', 'You lose 3 life'), zp('v', 'lib', 'evp', '', 1, 1, { by: 'evp' }), mv('v', 'hand'), { op: 'shuf', pv: 'evp' }]);
P('It deals that much damage to enchanted player', () => [dmg(V('amt'), { src: 'dl', pv: 'ch' })]);
P("Choose a card at random exiled with ~ and put that card into its owner's hand", () => [{ op: 'exw30', v: 'w' }, zp('v', 'exile', '*', '', 1, 1, { rand: true }, { of: 'w' }), mv('v', 'hand')]);
P('If any of those creatures have power or toughness equal to the chosen number, ~ deals damage equal to its power to defending player', () => [sel('a', 'attacking creature'), { op: 'eqnum30', v: 'a' }, iff(some('a'), [dmg(n('pw', 'me'), { pv: 'evp' })])]);
P('Put X +1/+1 counters on ~ and draw X cards, where X is the number of permanent types among cards in your graveyard', () => [{ op: 'ptypes30', out: 'k' }, { op: 'ctr', v: 'me', n: V('k') }, eff('you', 'Draw X cards', V('k'))]);
const PAY1 = (cs: string[], t: S[]): S => ({ op: 'unless', pv: 'you', mana: cs[0], t, ...(cs.length > 1 && { e: [PAY1(cs.slice(1), t)] }) });
P('You may pay {G}, {W}, or {U}. If you do, put a +1/+1 counter on ~', () => [PAY1(['{G}', '{W}', '{U}'], [{ op: 'ctr', v: 'me', n: 1 }])]);
P('You lose 3 life and draw a card. Then if your life total is 0 or less, create ten 1/1 red Officer creature tokens', () => [eff('you', 'You lose 3 life'), eff('you', 'Draw a card'), iff(cmp(n('life', undefined, { pv: 'you' }), '<=', 0), [eff('you', 'Create ten 1/1 red Officer creature tokens')])]);
P('Sacrifice the chosen creature', () => [{ op: 'sac', v: 'cr' }]);
P('You may sacrifice it. If you do, you may cast the exiled card without paying its mana cost', () => [may('sacrifichi la creatura per lanciare la carta esiliata?', [{ op: 'exw30', v: 'w' }, { op: 'sac', v: 'me' }, { op: 'cast', v: 'w', max: 1 }])]);
P('Exile target card from a graveyard. When a creature card is exiled this way, put a +1/+1 counter on target creature you control', () => [zp('v', 'gy', '*', '', 1, 1, { by: 'you' }), mv('v', 'exile'), filt('c', 'v', 'creature'), iff(some('c'), [pick('t', 'creature', 1, 1, { who: 'you' }, { tg: true }), { op: 'ctr', v: 't', n: 1 }])]);
P("~'s controller loses 2 life and you draw a card", () => [{ op: 'pof', v: 'me', out: 'c' }, eff('c', 'You lose 2 life'), eff('you', 'Draw a card')]);
const LAND1 = (pv: string): S[] => [zp('l', 'hand', pv, 'land', 0, 1, { by: pv }), mv('l', 'bf', { ctl: pv })];
P("Draw a card, then you may put a land card from your hand onto the battlefield. ~'s owner draws a card, then that player may put a land card from their hand onto the battlefield", () => [eff('you', 'Draw a card'), ...LAND1('you'), { op: 'pof', v: 'me', out: 'w', own: true }, eff('w', 'Draw a card'), ...LAND1('w')]);
P('You get {E}, then you may pay one or more {E}. If you do, create an X/X black Aetherborn creature token, where X is the amount of {E} paid this way', () => [eff('you', 'You get {E}'), { op: 'energy' }, iff(cmp(V('paid'), '>', 0), [eff('you', 'Create an X/X black Aetherborn creature token', V('paid'))])]);
P('Look at the top five cards of your library. You may put any number of them into your hand and the rest into your graveyard. You lose 3 life for each card you put into your hand this way', () => [{ op: 'top', v: 'w', n: 5, look: true }, { op: 'some30', v: 'v', from: 'w', max: 5, ai: 2, txt: 'quali carte prendi in mano (3 punti vita ciascuna)?' }, filt('r', 'w', undefined, { not: 'v' }), mv('v', 'hand'), mv('r', 'gy'), eff('you', 'You lose X life', n('size', 'v', { mul: 3 }))]);
P('Choose a nonland card name, then reveal the top four cards of your library. Put all cards with the chosen name from among them into your hand and the rest into your graveyard', () => [{ op: 'nameopt', v: 'nm', sp: 'nonland' }, { op: 'top', v: 'w', n: 4, show: true }, filt('v', 'w', '', { g: g('', { name: 'nm' }) }), filt('r', 'w', undefined, { not: 'v' }), mv('v', 'hand'), mv('r', 'gy')]);
P('Gain control of each permanent with a corruption counter on it', () => [{ op: 'withCtr30', v: 'o', k: 'corruption' }, { op: 'ctl', v: 'o', pv: 'you' }]);
P('Up to one other target creature loses all abilities and becomes a green ~ creature with base power and toughness 4/4', () => [pick('v', 'creature', 0, 1, { ex: 'me' }, TG), { op: 'become', v: 'v', p: 4, t: 4, sub: ['Lizard'], col: 'G', lose: true, tag: 'liz' }]);
P('Search your library for an instant or sorcery card that shares a color with ~, exile that card, then shuffle. You may cast that card without paying its mana cost', () => [zp('v', 'lib', 'you', 'instant§sorcery', 0, 1, {}, { same: ['color', 'me'] }), mv('v', 'exile'), { op: 'shuf', pv: 'you' }, { op: 'cast', v: 'v', max: 1 }]);
P('Choose a creature or planeswalker, then destroy all other creatures and planeswalkers', () => [pick('v', 'creature§planeswalker', 1, 1), sel('o', 'creature§planeswalker', { ex: 'v' }), { op: 'kill', v: 'o' }]);
P('Target creature deals 6 damage to itself', () => ({ tg: [{ v: 'v', f: 'creature', tgt: 'creature' }], steps: [dmg(6, { src: 'v', v: 'v' })] }));
P("Exile target instant or sorcery card from your graveyard. Copy it. You may cast the copy", () => { throw new Unread('paga il costo'); });
P('You may exile a nontoken creature you control. When you do, exile all Warriors', () => [pick('v', 'nontoken creature', 0, 1, { who: 'you' }, HARM), iff(some('v'), [mv('v', 'exile'), sel('o', 'Warrior'), mv('o', 'exile')])]);
P('They lose half their life, rounded up', () => [eff('evp', 'You lose X life', n('life', undefined, { pv: 'evp', half: 'up' }))]);
P('DBL30', () => [{ op: 'let', v: 'k', n: n('ctr', 'ev') }, { op: 'ctr', v: 'ev', n: V('k') }]);

// ————— riscritture di w30-statics-misc.ts —————
Object.assign(OPS30, {
  /** La X della magia dell'evento. */
  evx30: (r: Run, s: { out: string }) => { const it = r.state.stack.find((x) => x.source.id === r.item?.subject); r.c.n[s.out] = it?.x ?? it?.source.xPaid ?? anyObj(r, r.item?.subject ?? -1)?.xPaid ?? 0; },
  /** Quanti giocatori controllano più terre di te. */
  richer30: (r: Run, s: { out: string }) => { const k = (p: number) => r.state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length; r.c.n[s.out] = r.state.players.filter((p) => !p.lost && k(p.id) > k(r.player)).length; },
  cols30: (r: Run, s: { out: string }) => { r.c.n[s.out] = new Set(r.state.battlefield.filter((x) => x.controller === r.player).flatMap((x) => colorsOf(x.obj))).size; },
  /** Le pedine diventano attaccanti contro il giocatore che la fonte attacca. */
  atk30: (r: Run, s: { v: string }) => { const a = r.state.attacks.find((x) => x.attacker === r.source.id); for (const x of perms(r, s.v)) { x.tapped = true; if (a) r.state.attacks.push({ ...a, attacker: x.obj.id }); } },
  defp30: (r: Run, s: { out: string }) => { const a = r.state.attacks.find((x) => x.attacker === r.source.id); r.c.p[s.out] = a ? [a.defender] : []; },
  advent30: (r: Run, s: { v: string }) => { r.c.o[s.v] = objs(r, s.v).filter((o) => /\bAdventure\b/.test(o.card.faces?.[1]?.typeLine ?? '')).map((o) => o.id); },
});
P('ZAX30', () => [{ op: 'evx30', out: 'k' }, { op: 'effp', pv: 'you', e: E('Create a 0/0 green Hydra creature token'), out: 't' }, { op: 'ctr', v: 't', n: V('k') }]);
P('GEO30', () => [{ op: 'evx30', out: 'k' }, { op: 'top', v: 'w', n: V('k'), look: true }, zp('v', 'lib', 'you', '', 1, 1, {}, { of: 'w' }), filt('r', 'w', undefined, { not: 'v' }), mv('v', 'hand'), mv('r', 'bottom', { rand: true })]);
P('VIV30', () => [{ op: 'cols30', out: 'k' }, zp('v', 'lib', 'you', 'basic land', 0, V('k')), mv('v', 'hand'), { op: 'shuf', pv: 'you' }]);
P('ORE30', () => [{ op: 'richer30', out: 'k' }, zp('v', 'lib', 'you', 'Plains', 0, V('k')), mv('v', 'hand'), { op: 'shuf', pv: 'you' }]);
P('VAR30', () => [eff('you', 'Draw X cards', V('amt')), zp('v', 'hand', 'you', '', V('amt'), V('amt'), { worst: true, txt: 'quali carte scarti?' }), { op: 'disc', v: 'v' }, eff('you', 'You gain X life', V('amt'))]);
P('DRW30', () => [eff('you', 'Draw X cards', V('amt'))]);
P('ENL30', () => [times('you', 'You get {E}', V('amt'))]);
P('CHN30', () => [{ op: 'let', v: 'k', n: n('life', undefined, { pv: 'you', half: 'up' }) }, { op: 'effp', pv: 'you', e: E('Create an X/X black Nightmare Horror creature token'), x: V('k'), out: 't' }, dmg(V('k'), { src: 't', pv: 'you' })]);
P('Create X tokens that are copies of it and that are tapped and attacking, where X is the number of creatures defending player controls. Exile the tokens at the beginning of the next end step', () => [{ op: 'defp30', out: 'd' }, sel('c', 'creature', { pv: 'd' }), { op: 'copy', v: 'me', n: n('size', 'c'), out: 't' }, { op: 'atk30', v: 't' }, { op: 'end', v: 't', act: 'exile' }]);
P('Mill seven cards. Then put all cards that have an Adventure from among the milled cards into your hand', () => [{ op: 'top', v: 'w', n: 7 }, eff('you', 'Mill seven cards'), { op: 'advent30', v: 'w' }, mv('w', 'hand')]);
P("Target creature you control gets +1/+1 until end of turn. It can't be blocked by creatures with power 3 or greater this turn", () => ({ tg: [{ v: 'v', f: 'creature you control', tgt: 'creature', good: true }], steps: [on('v', 'Target creature gets +1/+1 until end of turn'), on('v', 'Target creature gains "~ can\'t be blocked by creatures with power 3 or greater" until end of turn')] }));
P('Have an opponent create a 1/1 red Survivor creature token', () => [{ op: 'ppick', out: 'p', w: 'opp' }, eff('p', 'Create a 1/1 red Survivor creature token')]);
P('The chosen creature gains indestructible until end of turn', () => [on('cr', 'Target creature gains indestructible until end of turn')]);
P('Create a Tarmogoyf token', () => [eff('you', 'Create a 0/1 green Lhurgoyf creature token named Tarmogoyf with "~\'s power is equal to the number of card types among cards in all graveyards and its toughness is equal to that number plus 1."')]);
P('Untap it and it can\'t be blocked by creatures with greater power this combat', () => [on('ev', 'Untap target creature'), on('ev', 'Target creature gains "~ can\'t be blocked by creatures with greater power" until end of turn')]);
P('ALO30', () => [on('ev', 'Target creature gains double strike until end of turn')]);
