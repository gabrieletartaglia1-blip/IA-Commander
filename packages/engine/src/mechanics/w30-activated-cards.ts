/** Ondata 30, gruppo activated: testi unici, scritti come programmi. */
import { cond18, grantOk19, parseEffects, scriptFor, spec16Ok } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import {
  STARTING_LIFE, alivePlayers, bag, castSpec16, cmcOf, colorsOf, creaturesOf, dealDamage, enterBattlefield, exiledWith25, findPerm, hasSubtype, isCreature, isLand, isType, log, manifest11, millCards, nm, opponents, permSpec18, power, pushStack, refreshAttachments, removePermanent, rng, saveRng,
  shuffle16, st11, syncDayNight, toughness, transformPerm, typeLine, w9st,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { ownCard } from './become-copy.ts';
import { addPlusCounters } from './counters.ts';
import { takeControl } from './control.ts';
import { discardCards, discardObj, drawCards } from './draw.ts';
import { exileToPlay } from './impulse.ts';
import { createTreasure, tokenCopy } from './tokens.ts';
import { become29, build } from './w29-activated-become.ts';
import { creatureTypes29 } from './w29-activated.ts';
import { ask, cond as runCond, ids, num, objOf, pls, step30 } from './w29-spells-run.ts';
import type { Run, Step } from './w29-spells-run.ts';
import { addTgt, cap, cond, graveCards, group, number, nv, perms, player, pronoun, setObj, tgtPlayer } from './w29-spells-read.ts';
import type { St } from './w29-spells-read.ts';
import { sentence } from './w29-spells.ts';
import { give30, kinds30 } from './w30-activated-costs.ts';
import { ask30, lk30, mod30 } from './w30-activated-lib.ts';
import { P, Q, all, early30, later, rule30, whole30 } from './w30-activated-pg.ts';
import { c9, defineCond, defineCount, defineFilter, defineFirstLine } from './w30-reg-activated.ts';

const card = (st: St, v: string, one = true) => setObj(st, { v, one, kind: 'card' });
const perm = (st: St, v: string, one = true, tok = false) => setObj(st, { v, one, kind: 'perm', ...(tok && { tok: true }) });
const src = (st: St) => { const v = nv(st); P(st, { op: 'src', v }); return v; };
const V = (v: string, plus = 0) => ({ k: 'var', v, ...(plus && { plus }) });
const isYes = (v: string) => ({ k: 'cmp', a: { k: 'var', v }, op: '=', b: 1 });
const p0 = (r: Run) => r.state.players[r.player];

// Liliana, Dreadhorde General.
whole30(/^Each opponent chooses a permanent they control of each permanent type and sacrifices the rest$/, (st) => {
  const body: object[] = [{ op: 'join', v: 'kp', from: [] }];
  for (const t of ['artifact', 'battle', 'creature', 'enchantment', 'land', 'planeswalker']) body.push({ op: 'pick', v: 'k1', by: 'pc', g: { sp: t, pv: 'pc' }, min: 1, max: 1, txt: `quale tieni (${t})?` }, { op: 'join', v: 'kp', from: ['kp', 'k1'] });
  body.push({ op: 'sel', v: 'rs', g: { sp: '', pv: 'pc', ex: 'kp' } }, { op: 'sac', v: 'rs' });
  return P(st, { op: 'pset', out: 'pp', w: 'opp' }, { op: 'forp', pv: 'pp', as: 'pc', body });
});
// The Black Gate.
early30(/^Choose a player with the most life or tied for most life$/, (st) => { st.ply = 'pml'; return P(st, Q('mostLife')); });
step30('mostLife', (r) => { const ps = alivePlayers(r.state); const m = Math.max(...ps.map((q) => q.life)); const l = ps.filter((q) => q.life === m).sort((a, b) => Number(a.id === r.player) - Number(b.id === r.player)); r.c.p.pml = [l[0].id]; if (l.length < 2) return; r.c.q.unshift(Q('mostLife2', { l: l.map((q) => q.id) })); ask(r, r.player, 'ml', l.map((q) => q.name), undefined, 1, 1, [0], 'quale giocatore?'); });
step30('mostLife2', (r, s) => { r.c.p.pml = [s.l[Math.max(0, r.c.n.ml ?? 0)]]; });
// Sunforger.
whole30(/^(Search your library for an? .+? card(?: with mana value \d+ or less)?) and cast that card without paying its mana cost\. Then shuffle$/, (st, m) => all(st, m[1]) && !!st.card && P(st, { op: 'cast', v: st.card.v, max: 1 }, { op: 'shuf', pv: 'you' }));
// Eladamri.
whole30(/^Reveal a card from your hand or the top card of your library\. If you reveal a creature card this way, put it onto the battlefield$/, (st) => P(st, Q('eladamri'), Q('show', { v: 'el' }), { op: 'filt', v: 'el', from: 'el', g: { sp: 'creature' } }, { op: 'move', v: 'el', to: 'bf', ctl: 'you' }));
step30('eladamri', (r) => { const p = p0(r); const hs = p.hand.filter((o) => isType(o, 'Creature')).sort((a, b) => cmcOf(b) - cmcOf(a)); const rest = p.hand.filter((o) => !hs.includes(o)); const l = [...hs, ...rest]; r.c.o.el = []; const top = p.library[0]; r.c.q.unshift(Q('eladamri2', { l: l.map((o) => o.id), top: top?.id })); const o = [...l.map((x) => x.card.name), ...(top ? ['La prima carta del grimorio'] : [])]; if (o.length) ask(r, r.player, 'eli', o, undefined, 1, 1, [hs.length ? 0 : o.length - 1], 'quale carta riveli?'); });
step30('eladamri2', (r, s) => { const i = r.c.n.eli ?? 0; const id = i < s.l.length ? s.l[i] : s.top; r.c.o.el = id === undefined ? [] : [id]; });
// Karn, the Great Creator: qui non c'è una riserva, quindi resta l'esilio.
whole30(/^You may reveal an artifact card you own from outside the game or choose a face-up artifact card you own in exile\. Put that card into your hand$/, (st) => P(st, { op: 'zpick', v: 'v0', z: 'exile', pv: 'you', g: { sp: 'artifact' }, min: 0, max: 1 }, { op: 'move', v: 'v0', to: 'hand' }));
// Zack Fair: i segnalini e l'Equipaggiamento che aveva ~.
rule30(/^Put ~'s counters on that creature and attach an Equipment that was attached to ~ to that creature$/, (st) => !!st.perm && P(st, Q('zack', { v: st.perm.v })));
step30('zack', (r, s) => { const x = findPerm(r.state, ids(r, s.v)[0] ?? -1); const l = lk30(r.state, r.source.id); if (!x || !l) return; for (const [k, n] of Object.entries(l.ks)) if (k === '+1/+1') addPlusCounters(r.state, x, n); else give30(x, k, n); const e = l.att.map((id) => findPerm(r.state, id)).filter((y): y is Permanent => !!y && hasSubtype(y.obj, 'Equipment')); if (e.length) { r.c.q.unshift(Q('attach', { a: 'zq', b: s.v })); ask30(r, 'zq', e.map((y) => y.obj), 1, 1, [0], 'quale Equipaggiamento gli assegni?'); } refreshAttachments(r.state); });
step30('attach', (r, s) => { const a = findPerm(r.state, ids(r, s.a)[0] ?? -1), b = findPerm(r.state, ids(r, s.b)[0] ?? -1); if (a && b && a !== b) { a.attachedTo = b.obj.id; refreshAttachments(r.state); log(r.state, `${nm(r.state, a.obj)} viene assegnato a ${nm(r.state, b.obj)}.`, r.player); } });
// "If you don't put the card onto the battlefield, put it into your hand".
early30(/^If you don't put (?:the|that) card onto the battlefield, put it into your hand$/, (st) => !!st.card && P(st, Q('notBf', { v: st.card.v })));
step30('notBf', (r, s) => { for (const id of ids(r, s.v)) if (!findPerm(r.state, id)) r.c.q.unshift({ op: 'bind', o: 'nb', id } as never, { op: 'move', v: 'nb', to: 'hand' }); });
// Liliana of the Veil.
whole30(/^Separate all permanents target player controls into two piles\. That player sacrifices all permanents in the pile of their choice$/, (st) => { const p = tgtPlayer(st, 'player', true); return P(st, { op: 'sel', v: 'v1', g: { sp: '', pv: p } }, { op: 'pile', from: 'v1', a: 'a1', b: 'b1', by: 'you' }, { op: 'pilec', a: 'a1', b: 'b1', by: p, out: 'o1', rest: 'r1', worst: true }, { op: 'sac', v: 'o1' }); });
defineCond<{ n: number }>({ id: 'overStart30', read: (c) => { const m = /^you have at least (\d+) life more than your starting life total$/.exec(c); return m ? { n: Number(m[1]) } : undefined; }, open: ({ state, player: p, r }) => state.players[p].life >= STARTING_LIFE + r.n });
rule30(/^[Ee]xile ~ and each (.+)$/, (st, m) => { const a = src(st); const b = perms(st, `each ${m[1]}`, true); return !!b && P(st, { op: 'join', v: 'xa', from: [a, b.v] }, { op: 'move', v: 'xa', to: 'exile' }); });
// Yenna.
defineFilter<object>({ id: 'uniq30', read: (f) => { const m = /^(.+?) that doesn't have the same name as another permanent you control$/.exec(f); return m ? { rest: m[1], r: {} } : undefined; }, ok: ({ state, player: p, perm: x }) => !state.battlefield.some((y) => y !== x && y.controller === p && y.obj.card.name === x.obj.card.name) });
early30(/^If the token is an Aura, untap ~, then scry 2$/, (st) => { const t = st.obj; const e = parseEffects('Scry 2.'); return !!t?.tok && !!e && P(st, { op: 'if', c: { k: 'some', v: t.v, g: { sp: 'Aura' } }, t: [{ op: 'effp', pv: 'you', e: parseEffects('Untap ~.') }, { op: 'effp', pv: 'you', e }] }); });
// Teferi, Temporal Pilgrim.
whole30(/^Target opponent chooses a permanent they control and returns it to its owner's hand\. Then they shuffle each nonland permanent they control into its owner's library$/, (st) => { const p = tgtPlayer(st, 'opponent', true); return P(st, { op: 'pick', v: 'v1', by: p, g: { sp: '', pv: p }, min: 1, max: 1 }, { op: 'move', v: 'v1', to: 'hand' }, { op: 'sel', v: 'v2', g: { sp: 'nonland', pv: p } }, { op: 'pof', v: 'v2', out: 'p9', own: true }, { op: 'move', v: 'v2', to: 'bottom' }, { op: 'shuf', pv: 'p9' }); });
early30(/^Create your choice of a (Blood|Clue|Food|Treasure|Map) token, a (Blood|Clue|Food|Treasure|Map) token, or a (Blood|Clue|Food|Treasure|Map) token$/, (st, m) => { const e = [m[1], m[2], m[3]].map((x) => parseEffects(`Create a ${x} token.`)); return e.every(Boolean) && P(st, { op: 'opt', v: 'tk', options: [m[1], m[2], m[3]], ai: 1, txt: 'quale pedina?' }, ...e.map((x, i) => ({ op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'tk' }, op: '=', b: i }, t: [{ op: 'effp', pv: 'you', e: x }] }))); });
// Papalymo.
early30(/^Each opponent who lost life this turn sacrifices a creature with the greatest power among creatures they control$/, (st) => { const c = { k: 'code', s: cond18("you've lost life this turn") ?? cond18('you lost life this turn'), pv: 'pq' }; return !!c.s && P(st, { op: 'pset', out: 'pp', w: 'opp', c }, { op: 'forp', pv: 'pp', as: 'pc', body: [{ op: 'pick', v: 'sc', by: 'pc', g: { sp: 'creature', pv: 'pc', ext: ['pw', 'max'] }, min: 1, max: 1, harm: true }, { op: 'sac', v: 'sc' }] }); });
defineFilter<object>({ id: 'myCmd30', read: (f) => (f === 'commander you own' ? { rest: 'permanent', r: {} } : undefined), ok: ({ player: p, perm: x }) => x.obj.isCommander && x.obj.owner === p });
early30(/^Return target commander you own from the battlefield to your hand$/, (st) => { const r = perms(st, 'target commander you own', false); return !!r && P(st, { op: 'move', v: r.v, to: 'hand' }); });
// Yes Man, Stiltzkin.
whole30(/^Target opponent gains control of (~|another target permanent you control)\. (?:When|If) they do, you draw (a card|two cards)( and put a quest counter on ~)?$/, (st, m) => { const p = tgtPlayer(st, 'opponent', false); const x = m[1] === '~' ? src(st) : perms(st, 'another target permanent you control', false)?.v; const e = parseEffects(`Draw ${m[2]}.`); return !!x && !!e && P(st, Q('ctlOk', { v: x, pv: p }), { op: 'if', c: isYes('ctlOk'), t: [{ op: 'effp', pv: 'you', e }, ...(m[3] ? [Q('give', { v: x, kind: 'quest' })] : [])] }); });
step30('ctlOk', (r, s) => { r.c.n.ctlOk = 0; const x = findPerm(r.state, ids(r, s.v)[0] ?? -1), p = pls(r, s.pv)[0]; if (!x || p === undefined || x.controller === p) return; takeControl(r.state, p, x); refreshAttachments(r.state); r.c.n.ctlOk = x.controller === p ? 1 : 0; });
// Dadi.
const die = (r: Run, n: number) => { const g = rng(r.state); const v = 1 + g.int(n); saveRng(r.state, g); log(r.state, `${p0(r).name} tira un d${n}: ${v}.`, r.player); return v; };
step30('die', (r, s) => { r.c.n[s.v ?? 'die'] = die(r, s.n); });
whole30(/^Roll a d4 and create a number of Treasure tokens equal to the result\. The player to your right gains control of ~$/, (st) => { const e = parseEffects('The player to your right gains control of ~.'); return !!e && P(st, Q('die', { n: 4 }), Q('treas', { n: V('die') }), { op: 'effp', pv: 'you', e }); });
step30('treas', (r, s) => { const n = num(r, s.n); if (n > 0) { const xs = createTreasure(r.state, r.player, false, n); if (s.tapped) for (const x of xs) x.tapped = true; } });
whole30(/^Roll X six-sided dice, where X is the number of Bobbleheads you control\. Create a tapped Treasure token for each even result\. If you rolled 6 exactly seven times, you win the game$/, (st) => { const n = number(st, 'the number of Bobbleheads you control'); return n !== undefined && P(st, Q('luck', { n })); });
step30('luck', (r, s) => { const v = Array.from({ length: num(r, s.n) }, () => die(r, 6)); r.c.n.ev = v.filter((x) => x % 2 === 0).length; if (v.filter((x) => x === 6).length === 7) { log(r.state, `${p0(r).name} vince la partita!`, r.player); for (const q of opponents(r.state, r.player)) { q.lost = true; q.lostReason = 'Luck Bobblehead'; } } r.c.q.unshift(Q('treas', { n: V('ev'), tapped: true })); });
whole30(/^Roll a six-sided die\. You gain life equal to the result$/, (st) => { const e = parseEffects('You gain 1 life.')!; void e; return P(st, Q('die', { n: 6 }), { op: 'effp', pv: 'you', e: [{ kind: 'gainLife', n: -9999 }], x: V('die') }); });
whole30(/^Roll a d10\. Put target (artifact, creature, or planeswalker) into its owner's library just beneath the top X cards of that library, where X is the result$/, (st) => { const r = perms(st, 'target artifact, creature, or planeswalker', true) ?? perms(st, 'target artifact or creature or planeswalker', true); return !!r && P(st, Q('die', { n: 10 }), Q('tuckN', { v: r.v, n: V('die') })); });
step30('tuckN', (r, s) => { r.c.q.unshift({ op: 'move', v: s.v, to: 'nth', n: num(r, s.n) + 1 }); });
whole30(/^Roll a d8\. Reveal cards from the top of your library until you reveal a creature card with mana value equal to the result\. Put that card onto the battlefield and the rest on the bottom of your library in a random order$/, (st) => P(st, Q('die', { n: 8 }), { op: 'until', v: 'v0', rest: 'v1', pv: 'you', g: { sp: 'creature', q: [['mv', '=', V('die')]] } }, { op: 'move', v: 'v0', to: 'bf', ctl: 'you' }, { op: 'move', v: 'v1', to: 'bottom', rand: true }));
whole30(/^Roll a d10\. Return up to X cards from among cards exiled with ~ to their owners' hands, where X is the result$/, (st) => P(st, Q('die', { n: 10 }), Q('exw', { v: 'xw' }), { op: 'zpick', v: 'v1', z: 'exile', pv: '*', g: { sp: '', of: 'xw' }, min: 0, max: V('die') }, { op: 'move', v: 'v1', to: 'hand' }));
/** Le carte esiliate con ~ (anche se ~ non c'è più). */
export const exw30 = (state: GameState, o: CardObject): CardObject[] => { const x = findPerm(state, o.id); const l = x ? exiledWith25(state, x) : []; const i = new Set<number>([...((o.x11?.exw29 ?? []) as number[]), ...((o.x11?.exw30 ?? []) as number[])]); return [...new Set([...l, ...state.players.flatMap((q) => q.exile.filter((c) => i.has(c.id)))])]; };
step30('exw', (r, s) => { r.c.o[s.v] = exw30(r.state, r.source).map((o) => o.id); });
/** Segna le carte come esiliate con ~. */
step30('pin', (r, s) => { const b = bag(r.source); b.exw30 = [...((b.exw30 ?? []) as number[]), ...ids(r, s.v)]; const x = findPerm(r.state, r.source.id); if (x) bag(x).exw25 = [...((x.x11?.exw25 ?? []) as number[]), ...ids(r, s.v)]; });
// Nissa, Ascended Animist e simili.
defineCount<object>({ id: 'selfLoy30', read: (c) => (c === "~'s loyalty" || c === 'the number of loyalty counters on ~' ? {} : undefined), value: ({ state, source }) => (source && (findPerm(state, source.id)?.loyalty ?? lk30(state, source.id)?.ks.loyalty)) || 0 });
early30(/^Until end of turn, (creatures you control) get \+1\/\+1 for each (.+?) and gain (trample)$/, (st, m) => sentence(st, `${cap(m[1])} get +1/+1 for each ${m[2]} until end of turn`) && sentence(st, `${cap(m[1])} gain ${m[3]} until end of turn`));
// Tevesh Szat.
whole30(/^You may sacrifice another creature or planeswalker\. If you do, draw two cards, then draw another card if the sacrificed permanent was a commander$/, (st) => { const s = src(st); return P(st, { op: 'pick', v: 'v1', g: { sp: 'creature or planeswalker', who: 'you', ex: s }, min: 0, max: 1, harm: true, txt: 'quale sacrifichi?' }, Q('cmdN', { v: 'v1' }), { op: 'sac', v: 'v1' }, { op: 'effp', pv: 'you', e: [{ kind: 'draw', n: -9999 }], x: V('cmdN') }); });
step30('cmdN', (r, s) => { const x = findPerm(r.state, ids(r, s.v)[0] ?? -1); r.c.n.cmdN = !x ? 0 : x.obj.isCommander ? 3 : 2; });
whole30(/^Gain control of all commanders\. Put all commanders from the command zone onto the battlefield under your control$/, (st) => P(st, Q('allCmd')));
step30('allCmd', (r) => { for (const x of [...r.state.battlefield]) if (x.obj.isCommander && x.controller !== r.player) takeControl(r.state, r.player, x); for (const q of r.state.players) for (const o of q.commandZone.filter((c) => c.isCommander && !isType(c, 'Background') || c.isCommander)) { q.commandZone.splice(q.commandZone.indexOf(o), 1); enterBattlefield(r.state, o, r.player); log(r.state, `${o.card.name} entra sotto il controllo di ${p0(r).name}.`, r.player); } refreshAttachments(r.state); });
defineFilter<{ a: string[] }>({ id: 'kwOr30', read: (f) => { const m = /^creature with ([a-z]+) or ([a-z]+)( you control)?$/.exec(f); return m && spec16Ok(`creature with ${m[1]}`) && spec16Ok(`creature with ${m[2]}`) ? { rest: `creature${m[3] ?? ''}`, r: { a: [m[1], m[2]] } } : undefined; }, ok: ({ perm: x, r }) => r.a.some((k) => permSpec18(x, `creature with ${k}`)) });
// Vivien, Champion of the Wilds.
whole30(/^Look at the top three cards of your library\. Exile one face down and put the rest on the bottom of your library in any order\. For as long as it remains exiled, you may cast it if it's a creature spell$/, (st) => P(st, { op: 'top', v: 'v0', pv: 'you', n: 3 }, { op: 'zpick', v: 'v1', z: 'lib', pv: 'you', g: { sp: '', of: 'v0' }, min: 1, max: 1 }, { op: 'filt', v: 'v2', from: 'v0', not: 'v1' }, { op: 'move', v: 'v1', to: 'exile' }, { op: 'move', v: 'v2', to: 'bottom' }, { op: 'filt', v: 'v3', from: 'v1', g: { sp: 'creature' } }, { op: 'play', v: 'v3', until: 'exiled' }));
// Aminatou.
whole30(/^Choose left or right\. Each player gains control of all nonland permanents other than ~ controlled by the next player in the chosen direction$/, (st) => P(st, { op: 'opt', v: 'lr', options: ['sinistra', 'destra'], ai: 0, txt: 'in quale direzione?' }, Q('rotate')));
step30('rotate', (r) => { const ps = alivePlayers(r.state).map((q) => q.id); const d = r.c.n.lr === 1 ? -1 : 1; const l = r.state.battlefield.filter((x) => !isLand(x.obj) && x.obj.id !== r.source.id).map((x) => [x, ps[(ps.indexOf(x.controller) - d + ps.length) % ps.length]] as const); for (const [x, p] of l) takeControl(r.state, p, x); refreshAttachments(r.state); });
// Unstable Amulet: vale una sola carta alla volta.
whole30(/^Exile the top card of your library\. You may play it until you exile another card with ~$/, (st) => P(st, Q('dropSrc'), { op: 'top', v: 'v0', pv: 'you', n: 1 }, { op: 'move', v: 'v0', to: 'exile' }, { op: 'play', v: 'v0', until: 'exiled' }));
step30('dropSrc', (r) => { r.state.impulse10 = (r.state.impulse10 ?? []).filter((x) => x.src23 !== r.source.id); });
whole30(/^Exile the top card of your library\. Until (?:your next end step|the beginning of your next upkeep|your next turn), you may (play it|play that card|cast it if it's an instant or sorcery spell)$/, (st, m) => { const w = /upkeep/.test(m[0]) || /your next turn/.test(m[0]) ? 't:upkeep' : 't:end'; return P(st, { op: 'top', v: 'v0', pv: 'you', n: 1 }, { op: 'move', v: 'v0', to: 'exile' }, { op: 'filt', v: 'v1', from: 'v0', g: { sp: /instant/.test(m[1]) ? 'instant or sorcery' : '' } }, { op: 'play', v: 'v1', until: 'next' }, Q('late', { w, my: true, steps: [Q('dropImp', { v: 'v1' })], now: true })); });
// Scroll of Fate.
whole30(/^Manifest a card from your hand$/, (st) => P(st, { op: 'zpick', v: 'v0', z: 'hand', pv: 'you', g: { sp: '' }, min: 1, max: 1 }, Q('manif', { v: 'v0' })));
step30('manif', (r, s) => { for (const id of ids(r, s.v)) { const p = p0(r); const o = p.hand.find((c) => c.id === id); if (!o) continue; p.hand.splice(p.hand.indexOf(o), 1); p.library.unshift(o); manifest11(r.state, r.player); } });
// Realmbreaker.
whole30(/^Target opponent mills three cards\. Put a land card from their graveyard onto the battlefield tapped under your control\. It gains "If ~ would leave the battlefield, exile it instead of putting it anywhere else\."$/, (st) => { const p = tgtPlayer(st, 'opponent', true); return P(st, { op: 'effp', pv: p, e: [{ kind: 'mill', n: 3 }] }, { op: 'zpick', v: 'v1', z: 'gy', pv: p, by: 'you', g: { sp: 'land' }, min: 1, max: 1 }, { op: 'move', v: 'v1', to: 'bf', ctl: 'you', tap: true }, Q('exlv', { v: 'v1' })); });
// Teferi, Who Slows the Sunset.
whole30(/^Choose up to one target artifact, up to one target creature, and up to one target land\. Untap the chosen permanents you control\. Tap the chosen permanents you don't control\. You gain 2 life$/, (st) => P(st, ...['artifact', 'creature', 'land'].map((sp, i) => ({ op: 'pick', v: `t${i}`, g: { sp }, min: 0, max: 1, tg: true, harm: false, txt: `scegli fino a un bersaglio (${sp}).` })), { op: 'join', v: 'ts', from: ['t0', 't1', 't2'] }, Q('flip', { v: 'ts' }), { op: 'effp', pv: 'you', e: [{ kind: 'gainLife', n: 2 }] }));
step30('flip', (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) x.tapped = x.controller !== r.player; } });
// Animation Module.
whole30(/^Choose a counter on target permanent or player\. Give that permanent or player another counter of that kind$/, (st) => { if (!sentence(st, 'Choose target creature or player')) return false; const t = JSON.parse(String((st.tg[0] as { s: string }).s)); t.f = 'permanent'; (st.tg[0] as { s: string }).s = JSON.stringify(t); return P(st, Q('module', { v: t.v })); });
step30('module', (r, s) => { const x = findPerm(r.state, ids(r, s.v)[0] ?? -1); const q = pls(r, s.v)[0]; const p = ids(r, s.v).length || q === undefined ? undefined : r.state.players[q]; const ks = x ? Object.keys(kinds30(x)) : p ? [...((p.poison ?? 0) > 0 ? ['veleno'] : []), ...((p.energy ?? 0) > 0 ? ['energia'] : [])] : []; if (!ks.length) return; r.c.q.unshift(Q('module2', { ...s, ks })); ask(r, r.player, 'mk', ks, undefined, 1, 1, [0], 'quale segnalino?'); });
step30('module2', (r, s) => { const k = s.ks[r.c.n.mk ?? 0]; const x = findPerm(r.state, ids(r, s.v)[0] ?? -1); if (x) { if (k === '+1/+1') addPlusCounters(r.state, x, 1); else give30(x, k, 1); refreshAttachments(r.state); log(r.state, `Un altro segnalino ${k} su ${nm(r.state, x.obj)}.`, r.player); return; } const q = r.state.players[pls(r, s.v)[0]]; if (k === 'veleno') q.poison++; else q.energy = (q.energy ?? 0) + 1; log(r.state, `${q.name} ha un altro segnalino ${k}.`, q.id); });
// Gilraen.
whole30(/^Exile another target creature you control\. You may return that card to the battlefield under its owner's control\. If you don't, at the beginning of the next end step, return that card to the battlefield under its owner's control with a vigilance counter and a lifelink counter on it$/, (st) => { const r = perms(st, 'another target creature you control', false); return !!r && P(st, { op: 'move', v: r.v, to: 'exile' }, { op: 'may', t: [{ op: 'move', v: r.v, to: 'bf' }], e: [Q('late', { w: 't:end', steps: [{ op: 'move', v: r.v, to: 'bf' }, Q('give', { v: r.v, kind: 'vigilance' }), Q('give', { v: r.v, kind: 'lifelink' })] })], txt: 'la fai tornare subito?' }); });
// Pyre of Heroes: la creatura sacrificata.
step30('sacd', (r) => { const s = st11(r.state).sac29 as { o: CardObject; turn: number } | undefined; r.c.o.sac = s && s.turn === r.state.turn ? [s.o.id] : []; if (s) { const x = r.c as unknown as { lk: Record<number, unknown> }; x.lk[s.o.id] ??= { p: 0, t: 0, m: cmcOf(s.o), c: 0, ctl: r.player, own: s.o.owner, card: s.o.card }; } });
whole30(/^Search your library for a creature card that shares a creature type with the sacrificed creature and has mana value equal to 1 plus that creature's mana value\. Put that card onto the battlefield, then shuffle$/, (st) => P(st, Q('sacd'), { op: 'zpick', v: 'v0', z: 'lib', pv: 'you', g: { sp: 'creature', same: ['ctype', 'sac'], q: [['mv', '=', { k: 'mv', v: 'sac', plus: 1 }]] }, min: 0, max: 1 }, { op: 'move', v: 'v0', to: 'bf', ctl: 'you' }, { op: 'shuf', pv: 'you' }));
early30(/^Shuffle your graveyard and hand into your library, then draw seven cards$/, (st) => P(st, { op: 'zone2lib', pv: 'you', z: ['hand', 'gy'] }, { op: 'effp', pv: 'you', e: [{ kind: 'draw', n: 7 }] }));
// Sorin, Lord of Innistrad.
whole30(/^Destroy up to three target creatures and\/or other planeswalkers\. Return each card put into a graveyard this way to the battlefield under your control$/, (st) => { const s = src(st); return P(st, { op: 'pick', v: 'v1', g: { sp: 'creature or planeswalker', ex: s }, min: 0, max: 3, harm: true, tg: true }, { op: 'kill', v: 'v1', out: 'w1' }, Q('inGy', { v: 'w1' }), { op: 'move', v: 'w1', to: 'bf', ctl: 'you' }); });
step30('inGy', (r, s) => { r.c.o[s.v] = ids(r, s.v).filter((id) => r.state.players.some((q) => q.graveyard.some((o) => o.id === id))); });
// Goldberry.
whole30(/^Move a counter of each kind not on ~ from another target permanent you control onto ~$/, (st) => { const r = perms(st, 'another target permanent you control', false); const s = src(st); return !!r && P(st, Q('gold', { a: r.v, b: s })); });
step30('gold', (r, s) => { const a = findPerm(r.state, ids(r, s.a)[0] ?? -1), b = findPerm(r.state, ids(r, s.b)[0] ?? -1); if (!a || !b || a === b) return; for (const k of Object.keys(kinds30(a))) if (!kinds30(b)[k]) { give30(a, k, -1); give30(b, k, 1); log(r.state, `Un segnalino ${k} passa a ${nm(r.state, b.obj)}.`, r.player); } refreshAttachments(r.state); });
// Nicol Bolas, God-Pharaoh.
whole30(/^~ deals (\d+) damage to target opponent, creature an opponent controls, or planeswalker an opponent controls$/, (st, m) => { const v = addTgt(st, { g: { sp: 'creature or planeswalker', who: 'opp' }, pl: 'opponent' }, 'player', false); return P(st, { op: 'dmg', v, pv: v, n: Number(m[1]) }); });
// Agility Bobblehead.
whole30(/^Up to X target creatures you control each gain haste until end of turn and can't be blocked this turn except by creatures with haste, where X is (.+?) as you activate this ability$/, (st, m) => { const n = number(st, m[1]); return n !== undefined && P(st, { op: 'pick', v: 'v0', g: { sp: 'creature', who: 'you' }, min: 0, max: n, harm: false, tg: true }, mod30('v0', { kws: ['haste'] }), Q('nb', { v: 'v0', sp: 'creature with haste' })); });
// Progenitor's Icon.
whole30(/^The next spell of the chosen type you cast this turn can be cast as though it had flash$/, (st) => P(st, Q('flashType')));
step30('flashType', (r) => { const t = findPerm(r.state, r.source.id)?.chosenType; if (!t) return; const f = { player: r.player, turn: r.state.turn, sp22: t }; (w9st(r.state).flash ??= []).push(f); r.c.q.unshift(Q('late', { w: 'cast', who: true, sp: t, until: 'turn', now: true, steps: [Q('unflash', { t })] })); });
step30('unflash', (r, s) => { const l = w9st(r.state).flash ?? []; const i = l.findIndex((f) => f.player === r.player && f.sp22 === s.t); if (i >= 0) l.splice(i, 1); });
// Calix.
whole30(/^Exile target creature or enchantment you don't control until target enchantment you control leaves the battlefield$/, (st) => { const a = perms(st, "target creature or enchantment you don't control", true), A = a && { ...a }; const b = A && perms(st, 'target enchantment you control', false); return !!A && !!b && P(st, { op: 'if', c: { k: 'some', v: b.v }, t: [{ op: 'move', v: A.v, to: 'exile' }, Q('late', { w: 'leave', v: b.v, steps: [{ op: 'move', v: A.v, to: 'bf' }] })] }); });
// Proteus Staff.
early30(/^(?:That creature's controller|That player|Its controller) reveals cards from the top of their library until they reveal an? (.*?)card\. X$/, () => false);
whole30(/^Put target creature on the bottom of its owner's library\. That creature's controller reveals cards from the top of their library until they reveal a creature card\. The player puts that card onto the battlefield and the rest on the bottom of their library in any order$/, (st) => { const r = perms(st, 'target creature', true); return !!r && P(st, { op: 'pof', v: r.v, out: 'pc1' }, { op: 'move', v: r.v, to: 'bottom' }, { op: 'until', v: 'v1', rest: 'v2', pv: 'pc1', g: { sp: 'creature' } }, { op: 'move', v: 'v1', to: 'bf', ctl: 'pc1' }, { op: 'move', v: 'v2', to: 'bottom' }); });
// Karn, Scion of Urza.
whole30(/^Reveal the top two cards of your library\. An opponent chooses one of them\. Put that card into your hand and exile the other with a silver counter on it$/, (st) => P(st, { op: 'top', v: 'v0', pv: 'you', n: 2, show: true }, { op: 'ppick', out: 'pq1', w: 'opp', harm: true }, { op: 'zpick', v: 'v1', z: 'lib', pv: 'you', by: 'pq1', worst: true, g: { sp: '', of: 'v0' }, min: 1, max: 1, txt: 'quale carta va in mano?' }, { op: 'filt', v: 'v2', from: 'v0', not: 'v1' }, { op: 'move', v: 'v1', to: 'hand' }, { op: 'move', v: 'v2', to: 'exile' }, Q('xctr', { v: 'v2', c: 'silver' })));
early30(/^Target player mills three times X cards$/, (st) => { const p = tgtPlayer(st, 'player', true); return P(st, { op: 'effp', pv: p, e: [{ kind: 'mill', n: -9999 }], x: { k: 'x', mul: 3 } }); });
// Karn, Living Legacy.
whole30(/^Pay any amount of mana\. Look at that many cards from the top of your library, then put one of those cards into your hand and the rest on the bottom of your library in a random order$/, (st) => P(st, Q('payAny'), { op: 'top', v: 'v0', pv: 'you', n: V('paid') }, { op: 'zpick', v: 'v1', z: 'lib', pv: 'you', g: { sp: '', of: 'v0' }, min: 1, max: 1 }, { op: 'filt', v: 'v2', from: 'v0', not: 'v1' }, { op: 'move', v: 'v1', to: 'hand' }, { op: 'move', v: 'v2', to: 'bottom', rand: true }));
step30('payAny', (r) => { r.c.n.paid = 0; r.c.q.unshift({ op: 'joinf', only: true } as never); });
// Radiant Lotus.
whole30(/^Choose a color\. Target player adds three mana of the chosen color for each artifact sacrificed this way$/, (st) => all(st, 'Choose a color') && (() => { const p = tgtPlayer(st, 'player', false); return P(st, Q('manaOf', { pv: p, s: st.chosen!.color, n: { k: 'x', mul: 3 } })); })());
step30('manaOf', (r, s) => { const n = num(r, s.n), c = s.c ?? r.c.s[s.s]; for (const p of pls(r, s.pv ?? 'you')) { for (let i = 0; i < n; i++) r.state.players[p].manaPool.push(c); if (n > 0) log(r.state, `${r.state.players[p].name} aggiunge ${n} mana ${c}.`, p); } });
// Conteggi e filtri.
defineCount<object>({ id: 'notOwn30', read: (c) => (c === "the number of permanents you control but don't own" || c === "permanent you control but don't own" ? {} : undefined), value: ({ state, player: p }) => state.battlefield.filter((x) => x.controller === p && x.obj.owner !== p).length });
defineCount<object>({ id: 'diffPow30', read: (c) => (c === 'the number of different powers among creatures you control' ? {} : undefined), value: ({ state, player: p }) => new Set(creaturesOf(state, p).map(power)).size });
early30(/^Roll the planar die$/, (st) => P(st, { op: 'log', t: 'Il dado planare non ha effetto senza i piani.' }));
early30(/^Add one mana of that color for each different power among creatures you control$/, (st) => !!st.chosen?.color && P(st, Q('manaOf', { s: st.chosen.color, n: number(st, 'the number of different powers among creatures you control') })));
early30(/^Choose a color of a card in your graveyard$/, (st) => { st.chosen = { ...st.chosen, color: 's9' }; return P(st, Q('gyCol')); });
step30('gyCol', (r) => { const cs = [...'WUBRG'].filter((c) => p0(r).graveyard.some((o) => (colorsOf(o) as string[]).includes(c))); r.c.s.s9 = cs[0] ?? ''; if (cs.length < 2) return; r.c.q.unshift({ op: 'optgo', v: 's9', options: cs } as never); ask(r, r.player, 's9', cs.map((c) => ({ W: 'bianco', U: 'blu', B: 'nero', R: 'rosso', G: 'verde' })[c]!), undefined, 1, 1, [0], 'quale colore?'); });
early30(/^Add one mana of that color$/, (st) => !!st.chosen?.color && P(st, Q('manaOf', { s: st.chosen.color, n: 1 })));
// Chandra, Legacy of Fire.
whole30(/^Remove a loyalty counter from each of any number of permanents you control\. Exile that many cards from the top of your library\. You may play them this turn$/, (st) => P(st, Q('hasLoy', { v: 'hl' }), { op: 'pick', v: 'v0', g: { sp: '', who: 'you', of: 'hl' }, min: 0, max: 999, harm: true, txt: 'da quali togli un segnalino lealtà?' }, Q('take', { v: 'v0', kind: 'loyalty' }), { op: 'top', v: 'v1', pv: 'you', n: { k: 'size', v: 'v0' } }, { op: 'move', v: 'v1', to: 'exile' }, { op: 'play', v: 'v1', until: 'turn' }));
step30('hasLoy', (r, s) => { r.c.o[s.v] = r.state.battlefield.filter((x) => x.controller === r.player && (x.loyalty ?? 0) > 0).map((x) => x.obj.id); });
early30(/^You may play target (.+?) card from your graveyard without paying its mana cost$/, (st, m) => sentence(st, `You may cast target ${m[1]} card from your graveyard without paying its mana cost`));
// Scion of the Ur-Dragon, e chi diventa la copia di una carta.
step30('bcopy', (r, s) => { const x = findPerm(r.state, ids(r, s.v)[0] ?? -1); const id = ids(r, s.of)[0]; const o = id === undefined ? undefined : findPerm(r.state, id)?.obj ?? objOf(r, id); if (!x || !o) return; const base0 = o.front ?? ownCard(o); const base = s.nl ? { ...base0, id: `${base0.id}:nl`, typeLine: base0.typeLine.replace(/\bLegendary /, '') } : base0; const cp = s.mod ? build(base, [s.mod]) : base; become29(r.state, x, { cp: s.name ? { ...cp, name: r.source.card.name } : cp }, s.until ?? 'eot', r.player, r.source.id); refreshAttachments(r.state); log(r.state, `${x.obj.card.name} diventa una copia di ${o.card.name}.`, r.player); });
whole30(/^Search your library for a Dragon permanent card and put it into your graveyard\. If you do, ~ becomes a copy of that card until end of turn\. Then shuffle$/, (st) => { const s = src(st); return P(st, { op: 'zpick', v: 'v1', z: 'lib', pv: 'you', g: { sp: 'Dragon permanent' }, min: 0, max: 1 }, { op: 'move', v: 'v1', to: 'gy' }, Q('bcopy', { v: s, of: 'v1' }), { op: 'shuf', pv: 'you' }); });
// Hauntwoods Shrieker.
whole30(/^Reveal target face-down permanent\. If it's a creature card, you may turn it face up$/, (st) => { const r = perms(st, 'target face-down permanent', false); const e = parseEffects('Turn target face-down creature face up.') ?? parseEffects('Turn target face-down permanent face up.'); return !!r && !!e && P(st, Q('fdCr', { v: r.v }), { op: 'if', c: isYes('fdCr'), t: [{ op: 'may', t: [{ op: 'do', v: r.v, e: e.map((x) => ({ ...x, target: 'permanent' })) }], txt: 'la giri a faccia in su?' }] }); });
step30('fdCr', (r, s) => { const x = findPerm(r.state, ids(r, s.v)[0] ?? -1); r.c.n.fdCr = x && /\bCreature\b/.test(x.obj.card.typeLine) ? 1 : 0; if (x) log(r.state, `Viene rivelata ${x.obj.card.name}.`, r.player, [x.obj]); });
// Ajani Unrelenting.
early30(/^(?:Ajani|~) deals (\d+) damage to each creature except for tokens you control$/, (st, m) => P(st, { op: 'sel', v: 'v0', g: { sp: 'creature' } }, { op: 'sel', v: 'v1', g: { sp: 'token', who: 'you' } }, { op: 'filt', v: 'v2', from: 'v0', not: 'v1' }, { op: 'dmg', v: 'v2', n: Number(m[1]) }));
early30(/^(?:Ajani|Sorin|Chandra|Sarkhan) deals (.+)$/, (st, m) => !/himself|herself/.test(m[1]) && sentence(st, `~ deals ${m[1]}`));
early30(/^(~ deals \d+ damage to (?:any|each|target) .+?) and (you gain \d+ life|you gain X life, where X is .+)$/, (st, m) => all(st, m[1], cap(m[2])));
// Grindstone.
whole30(/^Target player mills two cards\. If two cards that share a color were milled this way, repeat this process$/, (st) => { const p = tgtPlayer(st, 'player', true); return P(st, Q('grind', { pv: p })); });
step30('grind', (r, s) => { for (const p of pls(r, s.pv)) { const q = r.state.players[p]; let n = 0; for (let i = 0; i < 200 && q.library.length; i++) { const m = millCards(r.state, q, 2); n += m.length; if (!(m.length >= 2 && colorsOf(m[0]).some((c) => colorsOf(m[1]).includes(c)))) break; } log(r.state, `${q.name} macina ${n} carte.`, p); } });
// The Celestus.
whole30(/^If it's night, it becomes day\. Otherwise, it becomes night$/, (st) => P(st, Q('dayNight')));
step30('dayNight', (r) => { r.state.dayNight = r.state.dayNight === 'night' ? 'day' : 'night'; log(r.state, r.state.dayNight === 'day' ? 'Si fa giorno.' : 'Si fa notte.', r.player); syncDayNight(r.state); refreshAttachments(r.state); });
// Inferno of the Star Mounts.
whole30(/^~ gets \+1\/\+0 until end of turn\. When its power becomes 20 this way, it deals 20 damage to any target$/, (st) => { if (!all(st, '~ gets +1/+0 until end of turn')) return false; const s = src(st); const b = later(st, '~ deals 20 damage to any target'); return !!b && P(st, { op: 'if', c: { k: 'cmp', a: { k: 'pw', v: s }, op: '=', b: 20 }, t: b }); });
// Haldir.
whole30(/^Until end of turn, other Elves you control gain vigilance and get \+1\/\+1 for each \+1\/\+1 counter on ~$/, (st) => { const s = src(st); const e = parseEffects('Target creature gets +X/+X until end of turn.'); return !!e && P(st, { op: 'let', v: 'hc', n: { k: 'ctr', v: s } }, { op: 'sel', v: 'v1', g: { sp: 'Elf', who: 'you', ex: s } }, mod30('v1', { kws: ['vigilance'] }), { op: 'do', v: 'v1', e, x: V('hc') }); });
// Requiem Monolith.
early30(/^That creature's controller may have ~ deal 1 damage to it$/, (st) => { const r = st.perm; return !!r && P(st, { op: 'pof', v: r.v, out: 'pm' }, { op: 'may', by: 'pm', t: [{ op: 'dmg', v: r.v, n: 1 }], txt: 'fai infliggere 1 danno alla creatura?' }); });
// Memory Jar.
whole30(/^Each player exiles all cards from their hand face down and draws seven cards\. At the beginning of the next end step, each player discards their hand and returns to their hand each card they exiled this way$/, (st) => P(st, Q('jar'), Q('late', { w: 't:end', steps: [Q('jar2')] })));
step30('jar', (r) => { r.c.o.jar = []; for (const q of alivePlayers(r.state)) { r.c.o.jar.push(...q.hand.map((o) => o.id)); q.exile.push(...q.hand.splice(0)); log(r.state, `${q.name} esilia la mano a faccia in giù.`, q.id); } for (const q of alivePlayers(r.state)) drawCards(r.state, q.id, 7); });
step30('jar2', (r) => { for (const q of alivePlayers(r.state)) { for (const o of [...q.hand]) discardObj(r.state, q.id, o); const b = q.exile.filter((o) => ids(r, 'jar').includes(o.id)); for (const o of b) { q.exile.splice(q.exile.indexOf(o), 1); q.hand.push(o); } log(r.state, `${q.name} scarta la mano e riprende ${b.length} carte.`, q.id); } });
// Chandra, Chill of Compliance.
whole30(/^Surveil 1\. If you put a noncreature,? nonland card into your graveyard this way, put that card into your hand$/, (st) => P(st, { op: 'top', v: 'v0', pv: 'you', n: 1 }, Q('surv1', { v: 'v0' })));
step30('surv1', (r, s) => { const o = objOf(r, ids(r, s.v)[0] ?? -1); if (!o) return; const good = !isLand(o) && !isType(o, 'Creature'); ((st11(r.state).scry29 ??= {}) as Record<number, number>)[r.player] = r.state.turn; r.c.q.unshift({ op: 'if', c: isYes('sv'), t: good ? [{ op: 'move', v: s.v, to: 'gy' }, { op: 'move', v: s.v, to: 'hand' }] : [{ op: 'move', v: s.v, to: 'gy' }] } as Step); ask(r, r.player, 'sv', [`Lascia ${o.card.name} in cima`, 'Mettila nel cimitero'], undefined, 1, 1, [good || (isLand(o) && r.state.battlefield.filter((x) => x.controller === r.player && isLand(x.obj)).length > 6) ? 1 : 0], 'sorveglia 1.'); });
// Ashiok, Nightmare Muse.
whole30(/^You may cast up to three spells from among face-up cards your opponents own from exile without paying their mana costs$/, (st) => P(st, { op: 'pset', out: 'pp', w: 'opp' }, { op: 'zsel', v: 'v0', z: 'exile', pv: 'pp', g: { sp: 'nonland' } }, { op: 'cast', v: 'v0', max: 3 }));
// Jace Reawakened.
whole30(/^You may exile a nonland card with mana value 3 or less from your hand\. If you do, it becomes plotted$/, (st) => P(st, { op: 'zpick', v: 'v0', z: 'hand', pv: 'you', g: { sp: 'nonland', q: [['mv', '<=', 3]] }, min: 0, max: 1, txt: 'quale carta complotti?' }, { op: 'move', v: 'v0', to: 'exile' }, Q('plot', { v: 'v0' })));
step30('plot', (r, s) => { for (const id of ids(r, s.v)) { const o = objOf(r, id); if (o && !isLand(o)) (r.state.plotted ??= []).push({ player: o.owner, obj: id, turn: r.state.turn }); } });
whole30(/^Until end of turn, whenever you cast a spell, copy it\. You may choose new targets for the copy$/, (st) => { const t = 'Whenever you cast a spell, copy it. You may choose new targets for the copy.'; const e = parseEffects(`You get an emblem with "${t}"`); return !!e?.length && P(st, { op: 'effp', pv: 'you', e: e.map((x) => ({ ...x, eot23: true })) }); });
// Nissa, Steward of Elements.
whole30(/^Look at the top card of your library\. If it's a land card or a creature card with mana value less than or equal to the number of loyalty counters on ~, you may put that card onto the battlefield$/, (st) => { const n = number(st, 'the number of loyalty counters on ~'); return n !== undefined && P(st, { op: 'top', v: 'v0', pv: 'you', n: 1 }, { op: 'filt', v: 'v1', from: 'v0', g: { sp: 'land' } }, { op: 'filt', v: 'v2', from: 'v0', g: { sp: 'creature', q: [['mv', '<=', n]] } }, { op: 'join', v: 'v3', from: ['v1', 'v2'] }, { op: 'if', c: { k: 'some', v: 'v3' }, t: [{ op: 'may', t: [{ op: 'move', v: 'v3', to: 'bf', ctl: 'you' }], txt: 'metti la carta sul campo di battaglia?' }] }); });
void c9;  void scriptFor; void grantOk19; void pushStack; void removePermanent; void shuffle16; void transformPerm; void typeLine; void toughness; void tokenCopy; void creatureTypes29; void discardCards; void exileToPlay; void dealDamage; void isCreature; void castSpec16; void runCond; void group; void graveCards; void player; void pronoun; void card; void perm;
type _U = [Effect, PlayerId]; export type { _U };

// Ugin's Labyrinth.
defineCond<object>({ id: 'exwAny30', read: (c) => (c === 'a card is exiled with ~' ? {} : undefined), open: ({ state, perm: x }) => !!x && exw30(state, x.obj).length > 0 });
defineFirstLine((script, l) => {
  const m = /^(\{T\}: Add )(\{C\})\. If (a card is exiled with ~), add (\{C\}\{C\}) instead\.?$/.exec(l);
  const c = m && cond18(m[3]);
  if (!m || !c) return false;
  // Due abilità di mana: quella ricca vale solo con la condizione.
  const mk = (cs: string[]) => ({ genericCost: 0, produces: cs.map((x) => [x]) });
  script.manaAbilities.push(mk(['C']) as never, { ...mk(['C', 'C']), gate20: c } as never);
  return true;
});
early30(/^Return the exiled card to its owner's hand$/, (st) => P(st, Q('exw', { v: 'xw' }), { op: 'move', v: 'xw', to: 'hand' }));
early30(/^Until end of turn, face-up nontoken creatures you control gain "When ~ dies, manifest the top card of your library\.?"$/, (st) => P(st, { op: 'sel', v: 'fu', g: { sp: 'nontoken creature', who: 'you' } }, mod30('fu', { txt: ['When ~ dies, manifest the top card of your library'] })));
