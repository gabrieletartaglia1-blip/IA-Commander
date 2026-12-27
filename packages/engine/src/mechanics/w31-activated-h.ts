/** Ondata 31, area activated: ottavo blocco. */
import type { CardScript, ManaSymbol } from '../abilities.ts';
import { cond18, scriptFor } from '../abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { addTemp, askOpt10, bag, castSpec16, colorsOf, enterBattlefield, findPerm, hasKw, hasSubtype, legalTargets, log, refreshAttachments, st11, turnFaceUp, typeLine } from '../game.ts';
import { parseCost, highest, planPayment } from '../mana.ts';
import { ACT30, ACT31, effectDef } from './registry.ts';
import { become29 } from './w29-activated-become.ts';
import { lk30 } from './w30-activated-lib.ts';
import { addZone31 } from './w30-activated-zone.ts';
import { abil, xc, xn } from './w31-activated-a.ts';
import { getPaid, paidIds } from './w31-activated-costs.ts';
import { type Part, A, C9, D, E, K, L, P, R31, S, T, T2, T31, type Tx, X, type Ctx, anyT, cambia, cloak, cmcOf, dividi, eff30, emb, exileWith, fx, hurt, isCreature, isLand, isPerm, isType, kin, manaLine, nm, pin, pinned, power, sacd, seq, share, tgIt, toughness } from './w31-activated-lib.ts';
import { askName, castGy, controlTurn, data, forbid, gotName, must, name1, noAct, noBlk, regDo, waitTest, when, whenGone } from './w31-activated-rt.ts';
import { defineCond, defineEffect, defineFirstLine, defineLine } from './w31-reg-activated.ts';

const IS = (o: CardObject | undefined): boolean => !!o && (isType(o, 'Instant') || isType(o, 'Sorcery'));
const riga = (line: string, f: (s: CardScript) => void) => defineLine((script, l) => { if (l !== line && l !== line.replace(/\.$/, '')) return false; f(script); return true; });
const leg = (o: CardObject) => /\bLegendary\b/.test(o.card.typeLine);
const n0 = (s: string | undefined) => Math.max(0, parseInt(s ?? '0', 10) || 0);

// ————— Morph {X} —————

riga('Morph {X}{B}{B}', (s) => { s.morph = { mana: '{X}{B}{B}' }; });
riga('Morph {X}{X}{R}', (s) => { s.morph = { mana: '{X}{X}{R}' }; });
const mx = (c: Ctx) => Number(c.src.x11?.morphX31 ?? 0);
L('Bane of the Living|When ~ is turned', `When ~ is turned face up, ${P((c) => { for (const x of c.perms('creature')) c.pump(x, -mx(c), -mx(c)); })}`);
L('Warbreak Trumpeter|When ~ is turned', `When ~ is turned face up, ${P((c) => { if (mx(c)) c.do(`Create ${mx(c) === 1 ? 'a' : 'X'} 1/1 red Goblin creature token${mx(c) === 1 ? '' : 's'}.`, { x: mx(c) }); })}`);
const maxMX = (state: GameState, p: PlayerId, cost: string) => { const ok = (n: number) => !!planPayment(state, p, parseCost(cost.replaceAll('{X}', `{${n}}`))); return ok(0) ? highest(ok) : -1; };
ACT31.morphX = (state, p, x, cost) => {
  const m = maxMX(state, p, cost);
  if (m < 0) return;
  if (!state.players[p].isHuman) { turnFaceUp(state, p, x.obj.id, m); return; }
  askOpt10(state, p, x.obj, { why: 'morphX31', options: seq(m + 1).map(String), min: 0, max: 1, ai: [m] }, 'quanto vale X?');
};
defineEffect({ id: 'morphX31', resolve: () => true, pick: ({ state, player, picks, src }) => { if (src && picks[0] !== undefined && findPerm(state, src.id)?.obj.faceDown) turnFaceUp(state, player, src.id, picks[0]); return true; } });

// ————— Segnalini tempo sulle carte sospese —————

/** Aggiunge o toglie un segnalino tempo a una carta sospesa; tolto l'ultimo, chi la possiede la può lanciare gratis. */
export function tempo(c: Ctx, id: number, d: number) {
  const s = c.s.suspended?.find((x) => x.obj === id);
  if (!s) return;
  s.time += d;
  if (s.time > 0) return;
  c.s.suspended = c.s.suspended!.filter((x) => x !== s);
  const o = c.obj(id);
  if (!o) return;
  if (isType(o, 'Creature')) when(c, { e: 'enter', ids: [id] }, RAPIDA);
  c.free(o, { p: s.player });
}
const RAPIDA = D('rapida31', (c) => { if (c.subP) { c.subP.permKw = [...(c.subP.permKw ?? []), 'haste']; refreshAttachments(c.s); } });
A('Rotating Fireplace', (c) => { const l = [...(c.s.suspended ?? []).filter((s) => s.player === c.me).map((s) => ({ id: s.obj, s: true, n: c.obj(s.obj)?.card.name })), ...c.mine().filter((x) => c.ctrs(x, 'time') > 0).map((x) => ({ id: x.obj.id, s: false, n: x.obj.card.name }))]; c.v.l = l; for (const y of l) c.opt(`t${y.id}`, ['niente', 'aggiungi un segnalino tempo', 'togli un segnalino tempo'], { ai: y.s ? 2 : 1, txt: `${y.n}?` }); }, (c) => { for (const y of c.v.l as { id: number; s: boolean }[]) { const i = c.i(`t${y.id}`); if (i < 1) continue; if (y.s) tempo(c, y.id, i === 1 ? 1 : -1); else if (i === 1) c.ctr(c.perm(y.id), 'time'); else c.unctr(c.perm(y.id), 'time'); } });
defineCond<object>({ id: 'susp31', read: (c) => (c === '~ is suspended' ? {} : undefined), open: ({ state, perm }) => !!state.suspended?.some((s) => s.obj === perm?.obj.id) });
const GARG = P((c) => tempo(c, c.src.id, -1));
defineFirstLine((script, line) => { if (!/^Sacrifice an artifact, creature, or land: Remove a time counter from ~\. Activate only if ~ is suspended\.?$/.test(line)) return false; const e = eff30(GARG), g = cond18('~ is suspended'); if (!e || !g) return false; addZone31(script, { z: ['exile'], cost17: [{ k: 'sac', n: 1, spec: 'artifact or creature or land' }] as never, req: [g], e, text: line }); return true; });
A('The Face of Boe', (c) => c.card('h', c.hand().filter((o) => !!sosp(o)), { txt: 'quale magia con sospendere lanci pagandone il costo di sospendere?' }), (c) => { const o = c.gotC('h')[0], k = o && sosp(o); if (k) c.pay('p', k, { txt: `lanci ${o.card.name}?` }); else c.stop(); }, (c) => { if (c.paid('p')) c.free(c.gotC('h')[0]); });
const sosp = (o: CardObject): string | undefined => /(?:^|\n)Suspend (?:\d+)—((?:\{[^}]+\})+)/.exec(o.card.faces?.[0]?.oracleText ?? o.card.oracleText)?.[1];

// ————— Copie, controllo, bersagli —————

A('The Peregrine Dynamo|{1}', T31('ability', (t) => !!t.it && t.it.controller === t.me && (t.it.kind === 'ability' || t.it.kind === 'trigger') && t.it.source.id !== t.src?.id && leg(t.it.source) && !t.it.source.isCommander, (c) => c.copyAbil(tgIt(c))));
S("you gain control of target opponent during that player's next turn. After that turn, that player takes an extra turn.", T('opponent', (c) => controlTurn(c, c.tp!, false, true)));
for (const t of ['', ' Exile ~.']) S(`You control target player during that player's next turn.${t}`, T('player', (c) => { if (c.tp !== c.me) controlTurn(c, c.tp!); if (t) c.src.x11 = { ...c.src.x11, exSelf20: c.s.turn } as never; }));
S('You control target opponent during their next combat phase. If ~ was kicked, you control that player during their next turn instead.', T('opponent', (c) => controlTurn(c, c.tp!, !c.src.kicked)));
K('Construct a Cosmic Cube|When the seventh', { h: { e: 'ctrAny', self: true, f: 'plan', ok: (h) => (h.x?.named?.plan ?? 0) >= 6 } }, (c) => { if (c.ctrs(c.self, 'plan') < 7 || !c.sac(c.self)) c.stop(); }, T('opponent', (c) => controlTurn(c, c.tp!)));
const soloSe = (t: Tx) => !!t.it?.targets?.length && t.it.targets.every((y) => y.kind === 'perm' && y.id === t.src?.id);
const preso = (c: Ctx) => c.s.stack.find((i) => i.id === c.v.k);
const prendi = (c: Ctx) => { c.v.k = tgIt(c)?.id; };
A('Torchling|{R}', T31('spell', soloSe, prendi), ...cambia(preso, () => true, 1));
A('Quicksilver Dragon|{U}', T31('spell', soloSe, prendi), ...cambia(preso, (c, t) => t.kind === 'perm' && isCreature(c.obj(t.id)!), 1));
A('Silver Wyvern', T31('ability', soloSe, prendi), ...cambia(preso, (c, t) => t.kind === 'perm' && isCreature(c.obj(t.id)!), 1));
A('Reflecting Mirror', { head: '{T}, Paga specchio31: ' }, T31('spell', (t) => specchio(t.s, t.me, t.it) && 2 * cmcOf(t.it!.source) <= 2 * 20, prendi), (c) => { const it = preso(c); if (!it) return c.stop(); c.pay('p', `{${2 * c.mv(it.source)}}`, { txt: 'paghi X per cambiare il bersaglio?' }); }, (c) => { if (!c.paid('p')) c.stop(); }, ...cambia(preso, (_c, t) => t.kind === 'player', 1));
const specchio = (s: GameState, me: PlayerId, it: { targets?: TargetRef[] } | undefined) => it?.targets?.length === 1 && it.targets[0].kind === 'player' && it.targets[0].id === me;
A('Goblin Flectomancer', T31('spell', (t) => IS(t.it?.source), (c) => { const it = tgIt(c); if (it) effectDef('retarget')?.resolve({ state: c.s, player: c.me, source: c.src, e: C9('retarget', { n: 2, target: 'spell' }) as never, target: { kind: 'stack', id: it.id }, item: c.item }); }));
A('Mirror Sheen', T31('spell', (t) => IS(t.it?.source) && !!t.it?.targets?.some((y) => y.kind === 'player' && y.id === t.me), (c) => c.copy(tgIt(c))));
const abArt = (t: Tx) => t.it?.kind === 'ability' && isType(t.it.source, 'Artifact');
A('Ayesha Tanaka|{T}', T31('ability', abArt, (c) => { const it = tgIt(c); c.v.k = it?.id; if (it) c.pay('p', '{W}', { p: it.controller, txt: `eviti che l'abilità di ${it.source.card.name} sia neutralizzata?` }); }), (c) => { const it = preso(c); if (it && !c.paid('p')) via(c, it); });
A('Ouphe Vandals', T31('ability', abArt, (c) => { const it = tgIt(c); if (!it) return; via(c, it); c.destroy(c.perm(it.source.id)); }));
const via = (c: Ctx, it: { id: number; source: CardObject }) => { const i = c.s.stack.findIndex((y) => y.id === it.id); if (i >= 0) { c.s.stack.splice(i, 1); c.log(`L'abilità di ${it.source.card.name} è neutralizzata.`); } };
A('Thrull Wizard', T31('spell', (t) => !!t.it && colorsOf(t.it.source).includes('B'), (c) => { const it = tgIt(c)!; c.v.k = it.id; c.v.p = it.controller; const can = (k: string) => !!planPayment(c.s, it.controller, parseCost(k)); const l = ['{B}', '{3}'].filter(can); c.v.l = l; if (l.length) c.opt('k', [...l.map((k) => `paga ${k}`), 'non pagare'], { p: it.controller, txt: `eviti che ${it.source.card.name} sia neutralizzata?`, ai: 0 }); }), (c) => { const k = c.v.l[c.i('k')] as string | undefined; if (k) c.pay('p', k, { p: c.v.p, txt: 'confermi:' }); }, (c) => { const it = preso(c); if (it && !c.paid('p')) c.counter(it); });
A('Mundungu', T31('spell', () => true, (c) => { const it = tgIt(c)!; c.v.k = it.id; c.v.p = it.controller; if (c.pl(it.controller).life > 1) c.pay('p', '{1}', { p: it.controller, txt: `e 1 punto vita, per salvare ${it.source.card.name}:` }); }, { aim: 'theirs' }), (c) => { const it = preso(c); if (c.paid('p')) c.lose(1, c.v.p); else if (it) c.counter(it); });
A('Hisoka, Minamo Sensei', T31('spell', () => true, (c) => { const it = tgIt(c)!, e = c.evs('discard', (y) => y.p === c.me).at(-1); if (e?.c && c.mv(it.source) === (e.c.cmc ?? 0)) c.counter(it); }));

// ————— Più scelte —————

A('Koh, the Face Stealer|Pay 1 life', (c) => c.card('k', (pinned(c).length ? pinned(c) : c.exiledWith()).filter((o) => isType(o, 'Creature')), { min: 1, txt: 'quale carta scegli?' }), (c) => { const o = c.gotC('k')[0]; if (!o || !c.self) return; st11(c.s).mods29 = ((st11(c.s).mods29 ?? []) as { id: number; src: number }[]).filter((m) => !(m.id === c.src.id && m.src === c.src.id)) as never; const txt = abil(o, true); c.log(`${c.src.card.name} ha le abilità di ${o.card.name}.`); if (txt.length) c.mod(c.self, { txt }, 'perm'); refreshAttachments(c.s); });
riga('~ has all activated and triggered abilities of the last chosen card.', (s) => { (s.x11 ??= {}).koh31 = true as never; });
A('Symbiote Spider-Man|Find New Host', T('creature you control', (c) => { c.ctr(c.t, '+1/+1'); c.mod(c.t, { txt: ['Whenever ~ deals combat damage to a player, look at that many cards from the top of your library. Put one of them into your hand and the rest into your graveyard'] }, 'perm'); }));
A('Panoptic Mirror|Imprint', (c) => c.card('h', c.hand().filter((o) => IS(o) && cmcOf(o) === X(c)), { txt: 'quale magia imprimi?' }), (c) => { exileWith(c, c.gotC('h')); });
L('Panoptic Mirror|At the beginning', `At the beginning of your upkeep, ${P((c) => c.card('k', pinned(c).filter((o) => c.castable(o)), { txt: 'quale magia copi e lanci senza pagarla?' }), (c) => { const o = c.gotC('k')[0]; if (o) c.freeCopy(o); })}`);
A('Aeon Engine', (c) => { st11(c.s).rev31 = !st11(c.s).rev31 as never; c.log("L'ordine dei turni si inverte."); });
A('Crooked Scales', T('creature an opponent controls', (c) => { c.v.a = c.t!.obj.id; }), T('creature you control', (c) => { c.v.b = c.t!.obj.id; }), ...seq(8).flatMap((i): Part[] => [(c) => { if (i && !c.paid(`p${i - 1}`)) { c.destroy(c.perm(c.v.b)); return c.stop(); } if (c.flip()) { c.destroy(c.perm(c.v.a)); return c.stop(); } c.f.a[`p${i}`] = { i: [], id: [] }; c.pay(`p${i}`, '{3}', { txt: 'salvi la tua creatura e rilanci?' }); }]), (c) => c.destroy(c.perm(c.v.b)));
A('Vazi, Keen Negotiator|{T}', T('opponent', (c) => { const n = c.evs('enter', (e) => e.p === c.me && !!e.token && /\bTreasure\b/.test(e.c?.typeLine ?? '')).length; if (n) c.do(n === 1 ? 'Create a Treasure token.' : 'Create X Treasure tokens.', { p: c.tp, x: n }); }));
const tesoro = (o: CardObject | undefined) => { const a = o?.x11?.c30 as { subs?: string[] } | undefined, b = o?.x11?.paid29 as { subs?: string[] } | undefined; return !!(a?.subs?.includes('Treasure') || b?.subs?.includes('Treasure')); };
K('Vazi, Keen Negotiator|Whenever an opponent', { h: [{ e: 'cast', who: 'opp', ok: (h) => !!(h.o?.x11?.c30 as { subs?: string[] } | undefined)?.subs?.includes('Treasure') }, { e: 'act30', who: 'opp', ok: (h) => !!(h.x?.obj.x11?.paid29 as { subs?: string[] } | undefined)?.subs?.includes('Treasure') }] }, T('creature', (c) => { c.ctr(c.t, '+1/+1'); c.draw(); }, 'mine'));
void tesoro;
L("Skyblade's Boon|{2}{W}", "{2}{W}: Return ~ to its owner's hand.", '{2}{W}: Return ~ from your graveyard to your hand.');
A('Spire Mechcycle|Exhaust', (c) => { const n = c.mine().filter((x) => x !== c.self && (hasSubtype(x.obj, 'Mount') || hasSubtype(x.obj, 'Vehicle'))).length; c.mod(c.self, { types: ['Artifact', 'Creature'], keep: true }, 'perm'); c.ctr(c.self, '+1/+1', n); });
A('The Book of Vile Darkness|{T}', { head: '{T}, Paga vecna31: ' }, (c) => { const t = (getPaid(c.s).cards ?? []).flatMap((o) => abil(o, true)).filter((l) => /^(?:[^"]{1,30} — )?(?:When|Whenever|At) /.test(l)); c.tokCard({ name: 'Vecna', type: 'Legendary Creature — Zombie God', p: 8, t: 8, colors: 'B', text: ['Indestructible', ...t.map((l) => l.replaceAll('~', 'Vecna'))].join('\n') }); });
A('Memory Vessel', (c) => { for (const p of c.all) { const l = c.top(7, p); for (const o of l) c.exile(o); c.play(l, { p, until: p === c.me ? 'turn' : 'next' }); } forbid(c, { from: 'hand', land: true, until: 'next' }); c.log('Fino al suo prossimo turno nessuno gioca carte dalla mano.'); });
manaLine('Undiscovered Paradise|{T}', '{T}: Add one mana of any color.', {});
{ const was = ACT31.turn; ACT31.turn = (state, p) => { was?.(state, p); for (const x of [...state.battlefield]) if (x.controller === p && x.tapped && !x.obj.token && /During your next untap step, as you untap your permanents, return/.test(x.obj.card.oracleText)) { state.battlefield.splice(state.battlefield.indexOf(x), 1); state.players[x.obj.owner].hand.push(x.obj); log(state, `${x.obj.card.name} torna in mano a ${state.players[x.obj.owner].name}.`, p); } }; }
A('Uvilda, Dean of Perfection // Nassari, Dean of Expression|{T}', (c) => c.card('h', c.hand().filter(IS), { txt: 'quale magia esili con tre segnalini affinamento?' }), (c) => { const o = c.gotC('h')[0]; if (o && c.exile(o)) { xc(o, 'refine', 3); c.later('myUpkeep', AFFINA, o.id); } });
const AFFINA: string = D('affina31', (c) => { const o = c.sub; if (!o || !c.pl(o.owner).exile.includes(o) || !xn(o, 'refine')) return c.stop(); xc(o, 'refine', -1); if (xn(o, 'refine')) { c.later('myUpkeep', AFFINA, o.id); return c.stop(); } const k = parseCost((o.card.faces?.[0]?.manaCost ?? o.card.manaCost).replace(/\{X\}/g, '')); const g = Math.max(0, k.generic - 4); c.pay('p', `${g || !k.pips.length ? `{${g}}` : ''}${k.pips.map((p) => `{${p.join('/')}}`).join('')}`, { txt: `lanci ${o.card.name}?` }); }, (c) => { if (c.paid('p')) c.free(c.sub); });
L('Uvilda, Dean of Perfection // Nassari, Dean of Expression|At the beginning', `At the beginning of your upkeep, ${P((c) => { const l = c.opps.flatMap((p) => c.top(1, p)); for (const o of l) c.exile(o); c.play(l.filter((o) => !isLand(o)), { until: 'turn', anyColor: true }); })}`);
A('Obsidian Fireheart', T31('land', (t) => !(t.x?.named?.blaze), (c) => { const x = c.t!; c.ctr(x, 'blaze'); become29(c.s, x, { txt: ['At the beginning of your upkeep, ~ deals 1 damage to you'] }, 'ctr:blaze' as never, c.me, c.src.id); refreshAttachments(c.s); }, { aim: 'theirs' }));
defineCond<object>({ id: 'mani0', read: (c) => (c === 'each player has no cards in hand' ? {} : undefined), open: ({ state }) => state.players.every((q) => q.lost || !q.hand.length) });
A('Howltooth Hollow|{B}, {T}', (c) => { const o = c.exiledWith()[0] ?? pinned(c)[0]; if (o && c.s.players.every((q) => q.lost || !q.hand.length)) c.play([o], { until: 'turn', free: true }); });
A('Kianne, Dean of Substance // Imbraham, Dean of Theory|{T}', (c) => { const [o] = c.top(); if (!o) return; c.exile(o); if (isLand(o)) c.put(o, 'hand'); else xc(o, 'study'); });
A('Kianne, Dean of Substance // Imbraham, Dean of Theory|{4}{G}', (c) => { const n = new Set(c.pl().exile.filter((o) => !isLand(o) && xn(o, 'study') > 0).map(cmcOf)).size; const [x] = c.born(() => c.do('Create a 0/0 green and blue Fractal creature token.')); if (x && c.s.battlefield.includes(x)) c.ctr(x, '+1/+1', n); });
A('Kianne, Dean of Substance // Imbraham, Dean of Theory|{X}{U}{U}', (c) => { for (const o of c.top(X(c))) if (c.exile(o)) xc(o, 'study'); c.card('k', c.pl().exile.filter((o) => xn(o, 'study') > 0), { txt: 'quale carta prendi in mano?' }); }, (c) => c.put(c.gotC('k')[0], 'hand'));
A("Alexander, Ship's Fool|{T}", (c) => { let m = 0; for (const p of c.all) { const [o] = c.top(1, p); if (o) { c.reveal([o], p); m = Math.max(m, cmcOf(o)); } } for (const p of c.all) c.draw(1, p); const q = c.random(c.opps); if (q !== undefined) c.dmg(q, m); });
A('Cabal Interrogator', T('player', (c) => { const p = c.tp!; c.v.p = p; const h = c.hand('', p); c.card('r', h, { p, min: X(c), max: X(c), bad: true, txt: 'quali carte riveli?' }); }), (c) => { const l = c.gotC('r'); c.reveal(l, c.v.p); c.card('d', l, { min: 1, txt: 'quale carta scarta?' }); }, (c) => c.discard(c.gotC('d')[0], c.v.p));
A('Bargaining Table', { head: '{T}, Paga tavolo31: ' }, 'Draw a card.');
A('Magus of the Mind', (c) => { const n = 1 + Object.values(c.s.castsThisTurn ?? {}).reduce((a: number, b) => a + Number(b ?? 0), 0); c.shuffle(); const l = c.top(n); for (const o of l) c.exile(o); c.play(l, { until: 'turn', free: true }); });
A("Planeswalker's Mischief", T('opponent', (c) => { const o = c.random(c.hand('', c.tp)); if (!o) return; c.reveal([o], c.tp); if (!IS(o)) return; c.exile(o); c.play([o], { until: 'exiled', free: true }); c.later('end', RIDAI, o.id); }));
const RIDAI = D('ridai31', (c) => { const o = c.sub; if (o && c.pl(o.owner).exile.includes(o)) { c.s.impulse10 = (c.s.impulse10 ?? []).filter((x) => x.obj !== o.id); c.put(o, 'hand'); } });
A("Planeswalker's Mirth", T('opponent', (c) => { const o = c.random(c.hand('', c.tp)); if (o) { c.reveal([o], c.tp); c.gain(cmcOf(o)); } }));
A('Hired Torturer', T('opponent', (c) => { c.lose(2, c.tp); const o = c.random(c.hand('', c.tp)); if (o) c.reveal([o], c.tp); }));
A('Fendeep Summoner', ...[0, 1].map((i): Part => T31('Swamp', (t) => !t.prev.some((y) => y.kind === 'perm' && y.id === t.x?.obj.id), (c) => { void i; if (c.t) c.mod(c.t, { p: 3, t: 5, types: ['Creature'], keep: true, subs: ['Treefolk', 'Warrior'], keepSubs: true }, 'eot'); }, { aim: 'mine', opt: true })));
A('La Forge, Thoughtful as Ever|{T}', (c) => { const ids = new Set([...c.evs('ctr', (e) => e.q === c.me), ...c.evs('ctrAny', (e) => e.q === c.me)].map((e) => e.o)); const n = c.mine().filter((x) => ids.has(x.obj.id)).length; for (const _ of seq(n)) c.do('Create a 1/1 blue Faerie creature token with flying.'); });
A('Mannichi, the Fevered Dream', (c) => { for (const x of c.perms('creature')) c.do("Switch target creature's power and toughness until end of turn.", { on: [x] }); });
A("B'Elanna Torres, Scrapper|{2}", 'Surveil 2.', (c) => { const [o] = c.top(); if (o) c.yes('y', `riveli ${c.pl().isHuman ? o.card.name : 'la prima carta'}?`, { ai: isType(o, 'Artifact') }); }, (c) => { const [o] = c.top(); if (c.y('y') && o) { c.reveal([o]); if (isType(o, 'Artifact')) return c.draw(); } c.ctr(c.self, '+1/+1', 2); });
