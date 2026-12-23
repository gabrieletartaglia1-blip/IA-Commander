/** Ondata 31, area activated: nono blocco. */
import type { ManaSymbol } from '../abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { bag, castSpec16, colorsOf, findPerm, hasKw, hasSubtype, log, refreshAttachments, st11, transformPerm, typeLine } from '../game.ts';
import { ACT30, ACT31 } from './registry.ts';
import { become29 } from './w29-activated-become.ts';
import { lk30 } from './w30-activated-lib.ts';
import { xc, xn } from './w31-activated-a.ts';
import { sconto } from './w31-activated-b.ts';
import { getPaid, paidIds } from './w31-activated-costs.ts';
import { type Part, A, C9, D, E, K, L, P, R31, S, T, T2, T31, type Tx, X, type Ctx, anyT, cmcOf, dividi, emb, exileWith, fx, hurt, isCreature, isLand, isPerm, isType, kin, nm, pin, pinned, power, sacd, vale, seq, share, tgIt, toughness } from './w31-activated-lib.ts';
import { defineHead, defineLine } from './w31-reg-activated.ts';
import { defineTest29 } from './w29-triggers-lib.ts';
import { sub16 } from '../abilities.ts';
import { data, forbid, must, name1, noAct, noBlk, waitTest, when, whenGone } from './w31-activated-rt.ts';

const IS = (o: CardObject | undefined): boolean => !!o && (isType(o, 'Instant') || isType(o, 'Sorcery'));
const crea = (s: GameState, p: PlayerId | undefined) => s.battlefield.filter((x) => x.controller === p && isCreature(x.obj)).length;
const lost = (t: Tx) => (((st11(t.s).log28 as { ev: { e: string; p?: number }[] } | undefined)?.ev) ?? []).some((e) => e.e === 'lose' && e.p === t.q);
const P0 = (t: { s: GameState }, p: PlayerId | undefined) => t.s.players[p ?? 0];
const gyc = (t: Tx, p: PlayerId | undefined) => P0(t, p).graveyard.filter((o) => isType(o, 'Creature')).length;

A('Keeper of the Dead', T31('opponent', (t) => gyc(t, t.q) + 2 <= gyc(t, t.me), (c) => { c.v.p = c.tp; c.pick('x', c.legal('nonblack creature').filter((x) => x.controller === c.tp), { min: 1, bad: true, txt: 'quale creatura distruggi?' }); }), (c) => c.destroy(c.got('x')[0]));
A('Keeper of the Mind', T31('opponent', (t) => P0(t, t.q).hand.length >= P0(t, t.me).hand.length + 2, (c) => c.draw()));
A('Keeper of the Beasts', T31('opponent', (t) => crea(t.s, t.q) > crea(t.s, t.me), (c) => c.do('Create a 2/2 green Beast creature token.')));
A('Keeper of the Flame', T31('opponent', (t) => P0(t, t.q).life > P0(t, t.me).life, (c) => c.dmg(c.tp, 2)));
A('Keeper of the Light', T31('opponent', (t) => P0(t, t.q).life > P0(t, t.me).life, (c) => c.gain(3)));
A('Rix Maadi Guildmage|{B}{R}: Target player who', T31('player', lost, (c) => c.lose(1, c.tp)));
A('Wicked Akuba', T31('player', (t) => hurt(t, t.q), (c) => c.lose(1, c.tp)));
A('Gauntlets of Chaos', T31('permanent you control', (t) => !!t.x && TY(t.x).length > 0, (c) => { c.v.a = c.t!.obj.id; }), T31('permanent an opponent controls', (t) => { const a = t.prev[0]?.kind === 'perm' ? findPerm(t.s, t.prev[0].id) : undefined; return !a || TY(a).some((y) => isType(t.x!.obj, y)); }, (c) => { const a = c.perm(c.v.a), b = c.t!; if (!a) return; const p = b.controller; c.steal(b); c.steal(a, p); if (b.controller !== c.me || a.controller !== p) return; for (const x of [...c.perms('Aura')]) if (x.attachedTo === a.obj.id || x.attachedTo === b.obj.id) c.destroy(x); }));
const TY = (x: Permanent) => ['Artifact', 'Creature', 'Land'].filter((t) => isType(x.obj, t));
A('Oriss, Samite Guardian|Discard', T('player', (c) => { forbid(c, { p: c.tp!, until: 'turn' }); must(c, { ctl: c.tp!, no: true, until: 'turn' }); c.log(`${c.name(c.tp!)} non può lanciare magie né attaccare in questo turno.`); }));
A('Orcish Librarian', (c) => { const l = c.top(8), r = [...l]; for (const _ of seq(4)) { const o = c.random(r); if (o) { r.splice(r.indexOf(o), 1); c.exile(o); } } c.v.r = r.map((o) => o.id); if (r.length > 1) c.ask('o', r.map((o) => o.card.name), r.map((o) => o.id), r.length, r.length, r.map((o, i) => ({ i, m: cmcOf(o) })).sort((a, b) => a.m - b.m).map((y) => y.i), 'in che ordine le rimetti in cima? (la prima scelta sarà in cima)'); }, (c) => { for (const o of [...c.gotC('o')].reverse()) c.put(o, 'top'); });
A("Ashnod's Cylix", T('player', (c) => { c.v.l = c.top(3, c.tp).map((o) => o.id); c.card('k', c.top(3, c.tp), { p: c.tp, min: 1, txt: 'quale carta tieni in cima?' }); }), (c) => { const k = c.gotC('k')[0]; for (const i of c.v.l as number[]) if (i !== k?.id) c.exile(c.obj(i)); });
A('Sword of the Ages', { head: '{T}, Paga ages31: ' }, T('any', (c) => { const d = getPaid(c.s); c.dmg(c.t ?? c.tp, d.n ?? 0); for (const i of d.ids ?? []) { const o = c.obj(i); if (o && c.pl(o.owner).graveyard.includes(o)) c.put(o, 'exile'); } }));
A('Echo Chamber', T('opponent', (c) => c.pick('x', c.legal('creature').filter((x) => x.controller === c.tp), { p: c.tp, min: 1, bad: true, txt: `quale tua creatura copia ${c.name()}?` })), (c) => { const x = c.got('x')[0]; for (const y of c.copyTok(x)) { c.pump(y, 0, 0, 'haste'); c.later('end', ESILIA, y.obj.id); } });
const ESILIA = D('esilia31', (c) => c.exile(c.subP));
A('Twinning Glass', (c) => { const n = new Set(c.evs('cast').map((e) => e.c?.faces?.[0]?.name ?? e.c?.name)); c.card('h', c.hand().filter((o) => c.castable(o) && n.has(name1(o))), { txt: 'quale magia lanci senza pagarla?' }); }, (c) => c.free(c.gotC('h')[0]));
A("Nature's Blessing", T('creature', (c) => { c.v.x = c.t!.obj.id; c.opt('k', ['un segnalino +1/+1', 'fasciare', 'attacco improvviso', 'travolgere'], { txt: 'cosa ottiene?' }); }, 'mine'), (c) => { const x = c.perm(c.v.x), i = c.i('k'); if (i <= 0) c.ctr(x, '+1/+1'); else c.mod(x, { kws: [(['banding', 'first strike', 'trample'] as const)[i - 1] as never] }, 'perm'); });
A('Flowstone Sculpture', (c) => c.opt('k', ['un segnalino +1/+1', 'volare', 'attacco improvviso', 'travolgere'], { txt: 'cosa ottiene?', ai: c.self && hasKw(c.self.obj, 'flying') ? 0 : 1 }), (c) => { const i = c.i('k'); if (i <= 0) c.ctr(c.self, '+1/+1'); else c.mod(c.self, { kws: [(['flying', 'first strike', 'trample'] as const)[i - 1]] }, 'perm'); });
A('Dreams of the Dead', (c) => c.card('g', c.gy('creature').filter((o) => colorsOf(o).some((k) => k === 'W' || k === 'B')), { min: 1, txt: 'quale creatura riporti sul campo?' }), (c) => { const x = c.bf(c.gotC('g')[0], c.me); if (!x) return; bag(x).exLv30 = true; c.mod(x, { txt: ['Cumulative upkeep {2}'] }, 'perm'); });
A('Excavator', T('creature', (c) => { const o = sacd(c); const w = LW.filter(([t]) => o && hasSubtype(o, t)).map(([, k]) => k); c.pump(c.t, 0, 0, ...w); }, 'mine'));
const LW: [string, string][] = [['Plains', 'plainswalk'], ['Island', 'islandwalk'], ['Swamp', 'swampwalk'], ['Mountain', 'mountainwalk'], ['Forest', 'forestwalk']];
A('Rag Man', T('opponent', (c) => { const h = c.hand('', c.tp); c.reveal(h, c.tp); c.discard(c.random(h.filter((o) => isType(o, 'Creature'))), c.tp); }));
A('Rakdos Augermage', T('opponent', (c) => { c.v.p = c.tp; c.reveal(c.hand()); c.card('a', c.hand(), { p: c.tp, min: 1, txt: `quale carta scarta ${c.name()}?` }); }), (c) => { c.discard(c.gotC('a')[0]); const h = c.hand('', c.v.p); c.reveal(h, c.v.p); c.card('b', h, { min: 1, txt: `quale carta scarta ${c.name(c.v.p)}?` }); }, (c) => c.discard(c.gotC('b')[0], c.v.p));
A('Assembly-Worker', T31('creature', (t) => hasSubtype(t.x!.obj, 'Assembly-Worker'), (c) => c.pump(c.t, 1, 1), { aim: 'mine' }));
A('Linessa, Zephyr Mage|Discard', T('player', (c) => { c.v.p = c.tp; c.pick('k0', c.creatures(c.tp!), { p: c.tp, min: 1, bad: true, txt: 'quale creatura riprendi in mano?' }); }), ...['artifact', 'enchantment', 'land', ''].map((t, i): Part => (c) => { c.bounce(c.got(`k${i}`)[0]); if (t) c.pick(`k${i + 1}`, c.perms(t, c.v.p), { p: c.v.p, min: 1, bad: true, txt: `quale permanente (${t}) riprendi in mano?` }); }));
A('Sengir Nosferatu', (c) => { c.tokCard({ name: 'Bat', type: 'Creature — Bat', p: 1, t: 2, colors: 'B', text: 'Flying\n{1}{B}, Sacrifice this creature: Return an exiled card named Sengir Nosferatu to the battlefield under its owner\'s control.' }); });
E("Return an exiled card named Sengir Nosferatu to the battlefield under its owner's control.", (c) => c.card('k', c.s.players.flatMap((q) => q.exile).filter((o) => name1(o) === 'Sengir Nosferatu'), { min: 1, txt: 'quale carta torna sul campo?' }), (c) => c.bf(c.gotC('k')[0]));
A('Droning Bureaucrats', (c) => { const l = c.perms('creature').filter((x) => c.mv(x) === X(c)).map((x) => x.obj.id); if (!l.length) return; must(c, { ids: l, no: true, until: 'turn' }); noBlk(c, { ids: l, until: 'turn' }); });
A("Arcum's Weathervane|{2}, {T}: Target snow", T('snow land', (c) => c.mod(c.t, { dropSup31: 'Snow' }, 'perm')));
A("Arcum's Weathervane|{2}, {T}: Target nonsnow", T31('land', (t) => castSpec16(t.x!.obj, 'basic') && !castSpec16(t.x!.obj, 'snow'), (c) => c.mod(c.t, { sup: ['Snow'] }, 'perm')));
A('Blademane Baku|{1}', (c) => c.pump(c.self, 2 * X(c), 0));
A('Thought Dissector', T('opponent', (c) => { if (X(c) < 1) return; const l: CardObject[] = []; let hit: CardObject | undefined; for (const o of c.pl(c.tp!).library) { l.push(o); if (isType(o, 'Artifact')) { hit = o; break; } if (l.length >= X(c)) break; } c.reveal(l, c.tp); if (hit) { c.bf(hit, c.me); c.sac(c.self); } for (const o of l) if (o !== hit) c.put(o, 'graveyard'); }));
A('Shifty Doppelganger', (c) => c.card('h', c.hand('creature'), { txt: 'quale creatura metti sul campo?' }), (c) => { const x = c.bf(c.gotC('h')[0], c.me); if (!x) return; c.pump(x, 0, 0, 'haste'); c.later('end', DOPPIO, x.obj.id); });
const DOPPIO = D('doppio31', (c) => { if (c.subP && c.subP.controller === c.me && c.sac(c.subP)) { const o = c.obj(c.src.id); if (o && c.pl(o.owner).exile.includes(o)) c.bf(o); } });
A('Assembly Hall', (c) => c.card('h', c.hand('creature'), { min: 1, txt: 'quale creatura riveli?' }), (c) => { const o = c.gotC('h')[0]; if (!o) return c.stop(); c.reveal([o]); c.search('k', c.lib().filter((y) => name1(y) === name1(o)), { txt: 'quale carta prendi?' }); }, (c) => { const o = c.gotC('k')[0]; if (o) { c.reveal([o]); c.put(o, 'hand'); } c.shuffle(); });
A('Candles of Leng', (c) => { const [o] = c.top(); if (!o) return; c.reveal([o]); if (c.gy().some((y) => name1(y) === name1(o))) c.put(o, 'graveyard'); else c.draw(); });
A('Shorecrasher Elemental|{U}', (c) => { const x = c.self; if (!x) return; const o = x.obj; if (!c.exile(x)) return; const y = c.manifest(o, o.owner); if (y) delete y.obj.x11?.manifest18; });
A('Scrying Glass', (c) => { c.amount('n', 10, 'che numero scegli?', { min: 1, ai: 1 }); c.color('k'); }, T('opponent', (c) => { const h = c.hand('', c.tp); c.log(`${c.name()} sceglie ${c.amt('n')} e ${c.gotColor('k')}.`); c.reveal(h, c.tp); if (h.filter((o) => (colorsOf(o) as string[]).includes(c.gotColor('k'))).length === c.amt('n')) c.draw(); }));
A('Lumengrid Augur', T('player', (c) => { c.v.p = c.tp; c.draw(1, c.tp); c.askDiscard('d', { p: c.tp }); }), (c) => { const o = c.gotC('d')[0]; if (c.discard(o, c.v.p) && isType(o, 'Artifact')) c.tap(c.self, false); });
A('Ebon Praetor|Sacrifice', (c) => { const o = sacd(c); c.unctr(c.self, '-2/-2', 1); if (o && hasSubtype(o, 'Thrull')) c.ctr(c.self, '+1/+0'); });
A('Lumbering Laundry|{2}', (c) => { const l = c.perms().filter((x) => x.obj.faceDown && x.controller !== c.me); if (c.pl().isHuman) c.log(l.length ? `Creature a faccia in giù: ${l.map((x) => `${x.obj.card.name} (${c.name(x.controller)})`).join(', ')}.` : 'Nessuna creatura avversaria a faccia in giù.'); });
A("Veteran's Voice|Tap enchanted", T31('creature', (t) => t.x?.obj.id !== t.self?.attachedTo, (c) => c.pump(c.t, 2, 1), { aim: 'mine' }));
A('Orcish Farmer', T('land', (c) => { const x = c.t!; c.mod(x, { dropSubs31: true, subs: ['Swamp'], lose: true }, 'perm'); ((st11(c.s).farm31 ??= []) as object[]).push({ id: x.obj.id, src: c.src.id, p: x.controller, t: c.s.turn }); }));
{ const was = ACT31.turn; ACT31.turn = (state, p) => { was?.(state, p); const l = st11(state).farm31 as { id: number; src: number; p: PlayerId; t: number }[] | undefined; if (!l?.length) return; const via = l.filter((f) => f.p === p && f.t < state.turn); if (!via.length) return; st11(state).farm31 = l.filter((f) => !via.includes(f)) as never; st11(state).mods29 = ((st11(state).mods29 ?? []) as { id: number; src: number }[]).filter((m) => !via.some((f) => f.id === m.id && f.src === m.src)) as never; refreshAttachments(state); }; }
A('Phyrexian Grimoire', T('opponent', (c) => { const l = c.gy().slice(-2); c.v.l = l.map((o) => o.id); c.card('k', l, { p: c.tp, min: 1, txt: `quale carta esili dal cimitero di ${c.name()}? (l'altra gli torna in mano)` }); }), (c) => { const k = c.gotC('k')[0]; c.exile(k); for (const i of c.v.l as number[]) if (i !== k?.id) c.put(c.obj(i), 'hand'); });
A('Eye of Yawgmoth', (c) => { const o = sacd(c); const l = c.top(o ? Math.max(0, c.pow(o)) : 0); c.reveal(l); c.v.l = l.map((y) => y.id); c.card('k', l, { min: 1, txt: 'quale carta prendi in mano?' }); }, (c) => { const k = c.gotC('k')[0]; for (const i of c.v.l as number[]) { const o = c.obj(i); if (i === k?.id) c.put(o, 'hand'); else c.exile(o); } });
/** Le carte di un'espansione vecchia si riconoscono dalla data della prima stampa. */
const HOMELANDS = '1995-10-01', ANTIQUITIES = '1994-03-04';
A('Apocalypse Chime', (c) => { for (const x of [...c.perms()]) if (!c.tok(x) && x.obj.card.firstReleased === HOMELANDS && c.s.battlefield.includes(x)) c.do("Destroy target permanent. It can't be regenerated.", { on: [x] }); });
A('Golgothian Sylex', (c) => { for (const x of [...c.perms()]) if (!c.tok(x) && x.obj.card.firstReleased === ANTIQUITIES) c.sac(x); });
A('Cyclopean Tomb|{2}, {T}', T31('land', (t) => !hasSubtype(t.x!.obj, 'Swamp'), (c) => { const x = c.t!; c.ctr(x, 'mire'); become29(c.s, x, { dropSubs31: true, subs: ['Swamp'], lose: true }, 'ctr:mire' as never, c.me, c.src.id); refreshAttachments(c.s); if (c.self) bag(c.self.obj).fango31 = [...((c.self.obj.x11?.fango31 as number[] | undefined) ?? []), x.obj.id] as never; }));
L('Cyclopean Tomb|When ~ is put', `When ~ dies, ${P((c) => c.later('myUpkeep', ASCIUGA))}`);
const ASCIUGA: string = D('asciuga31', (c) => { const l = ((c.src.x11?.fango31 as number[] | undefined) ?? []).map((i) => c.perm(i)).filter((x): x is Permanent => !!x && c.ctrs(x, 'mire') > 0); if (!l.length) return c.stop(); c.pick('x', l, { min: 1, txt: 'da quale terra togli i segnalini palude?' }); }, (c) => { const x = c.got('x')[0]; if (x) c.unctr(x, 'mire', 99); bag(c.src).fango31 = ((c.src.x11?.fango31 as number[] | undefined) ?? []).filter((i) => i !== x?.obj.id) as never; c.later('myUpkeep', ASCIUGA); });
A('Splintering Wind', T('creature', (c) => { c.dmg(c.t, 1); c.tokCard({ name: 'Splinter', type: 'Creature — Splinter', p: 1, t: 1, colors: 'G', text: 'Flying\nCumulative upkeep {G}\nWhen this creature leaves the battlefield, it deals 1 damage to you and each creature you control.' }); }, 'theirs'));
A('Wand of Ith', T('player', (c) => { const p = c.tp!; c.v.p = p; const o = c.random(c.hand('', p)); if (!o) return c.stop(); c.reveal([o], p); c.v.o = o.id; const n = isLand(o) ? 1 : cmcOf(o); c.v.n = n; if (c.pl(p).life >= n) c.yes('y', `paghi ${n} punti vita per non scartare ${o.card.name}?`, { p, ai: c.pl(p).life > n + 12 }); }), (c) => { if (c.y('y')) c.lose(c.v.n, c.v.p); else c.discard(c.obj(c.v.o), c.v.p); });
A('Giant Slug', (c) => c.later('myUpkeep', LUMACA));
const LUMACA = D('lumaca31', (c) => c.opt('k', LW.map(([t]) => t), { txt: 'quale tipo di terra base?', ai: Math.max(0, LW.findIndex(([t]) => c.opps.some((p) => c.perms(t, p).length))) }), (c) => c.pump(c.self, 0, 0, LW[Math.max(0, c.i('k'))][1]));
A('Discordant Dirge|{B}, Sacrifice', T('opponent', (c) => { const n = c.ctrs(c.self, 'verse') || lk30(c.s, c.src.id)?.ks.verse || 0; c.v.p = c.tp; c.card('d', c.hand('', c.tp), { max: n, txt: `quali carte (fino a ${n}) scarta ${c.name(c.tp!)}?` }); }), (c) => { for (const o of c.gotC('d')) c.discard(o, c.v.p); });
A('Life Matrix', T('creature', (c) => { c.ctr(c.t, 'matrix'); c.mod(c.t, { txt: ['Remove a matrix counter from ~: Regenerate ~'] }, 'perm'); }, 'mine'));
A('Tainted Specter|{1}{B}{B}', T('player', (c) => { c.v.p = c.tp; if (!c.hand('', c.tp).length) return c.stop(); c.opt('k', ['scarti una carta', 'metti una carta della mano in cima al grimorio'], { p: c.tp, txt: 'scegli.', ai: 1 }); }), (c) => { if (c.i('k') === 1) c.card('t', c.hand('', c.v.p), { p: c.v.p, min: 1, bad: true, txt: 'quale metti in cima?' }); else c.askDiscard('d', { p: c.v.p }); }, (c) => { const t = c.gotC('t')[0]; if (t) { c.put(t, 'top'); return; } if (c.discard(c.gotC('d')[0], c.v.p)) c.do('~ deals 1 damage to each creature and each player.'); });
A('Thundercloud Elemental|{3}{U}: All', (c) => { for (const x of c.perms('creature')) if (x !== c.self) c.mod(x, { lk: ['flying'] }, 'eot'); });
A('Raiding Party|Sacrifice an Orc', (c) => { for (const p of c.all) c.pick(`t${p}`, c.creatures(p).filter((x) => !x.tapped && colorsOf(x.obj).includes('W')), { p, min: 0, max: 99, ai: c.perms('Plains', p).length ? undefined : false, txt: 'quali creature bianche TAPpi per salvare le Pianure (due ciascuna)?' }); }, (c) => { for (const p of c.all) { const l = c.got(`t${p}`); for (const x of l) c.tap(x); if (l.length) c.pick(`s${p}`, c.perms('Plains'), { p, min: 0, max: 2 * l.length, txt: 'quali Pianure salvi?' }); } }, (c) => { const s = new Set(c.all.flatMap((p) => c.got(`s${p}`))); for (const x of [...c.perms('Plains')]) if (!s.has(x)) c.destroy(x); });
A('Cycle of Life', T31('creature', (t) => log28c(t.s, t.me, t.x!.obj.id), (c) => { c.mod(c.t, { p: 0, t: 1 }, 'upkeep'); c.later('myUpkeep', CRESCI, c.t!.obj.id); }));
const log28c = (s: GameState, me: PlayerId, id: number) => ((st11(s).log28 as { ev: { e: string; o?: number; p?: number }[] } | undefined)?.ev ?? []).some((e) => e.e === 'cast' && e.o === id && e.p === me);
const CRESCI = D('cresci31', (c) => c.ctr(c.subP, '+1/+1'));
A('Storm Elemental|{U}, Exile the top card of your library: If the exiled card is a snow land', (c) => { const e = c.evs('exIn', (y) => y.p === c.me).at(-1); const o = c.obj(e?.o); if (o && isLand(o) && castSpec16(o, 'snow')) c.pump(c.self, 1, 1); });
A('Metathran Aerostat', (c) => c.card('h', c.hand('creature').filter((o) => cmcOf(o) === X(c)), { txt: 'quale creatura metti sul campo?' }), (c) => { if (c.bf(c.gotC('h')[0], c.me)) c.bounce(c.self); });
// Fuori da un draft non si è annotato nessun numero: vale 0.
A('Custodi Peacekeeper|{W}, {T}', T31('creature', (t) => power(t.x!) <= 0, (c) => c.tap(c.t), { aim: 'theirs' }));
A('Bone Shaman', (c) => when(c, { e: 'dmg', ids: [c.src.id], toPerm: true, many: true, now: true }, OSSA));
const OSSA = D('ossa31', (c) => { const x = c.perm(data(c).to); if (x && isCreature(x.obj)) bag(x).noRegen19 = c.s.turn; });
L('Evershrike|{X}', `{X}{W/B}{W/B}: Return ~ from your graveyard to the battlefield. ${P((c) => c.card('h', c.hand('Aura').filter((o) => cmcOf(o) <= X(c)), { txt: 'quale Aura gli assegni? (altrimenti va in esilio)' }), (c) => { const o = c.gotC('h')[0], me = c.self; const a = o && me && c.bf(o, c.me); if (a && me) { a.attachedTo = me.obj.id; refreshAttachments(c.s); } else c.exile(me); })}`);
// ————— Protezione da giocatori —————
A('Figure of Fable|{3}', (c) => { const x = c.self; if (!x || !hasSubtype(x.obj, 'Soldier')) return; c.mod(x, { subs: ['Kithkin', 'Avatar'], p: 7, t: 8 }, 'perm'); ((st11(c.s).fable31 ??= []) as object[]).push({ id: x.obj.id, me: c.me }); });
{
  const mio = (state: GameState, id: number, p: PlayerId | undefined) => ((st11(state).fable31 ?? []) as { id: number; me: PlayerId }[]).some((f) => f.id === id && p !== undefined && p !== f.me && findPerm(state, id)?.controller === f.me);
  const was = ACT31.prevent; ACT31.prevent = (state, src, t) => !!was?.(state, src, t) || (t.kind === 'perm' && mio(state, t.id, findPerm(state, src.id)?.controller ?? state.stack.find((i) => i.source.id === src.id)?.controller ?? src.owner));
  const wb = ACT31.noBlock; ACT31.noBlock = (state, b, a) => !!wb?.(state, b, a) || mio(state, a.obj.id, b.controller);
  ACT31.hex = (state, p, x) => mio(state, x.obj.id, p) || ((st11(state).protP31 ?? []) as { from: PlayerId; id: number; t: number }[]).some((y) => y.t === state.turn && y.from === p && y.id === x.obj.id);
}
A('Nick Fury, Agent of S.H.I.E.L.D.|Power-up', (c) => { c.ctr(c.self, '+1/+1', 2); const l = c.top(7); c.v.l = l.map((o) => o.id); c.card('k', l.filter((o) => ['Hero', 'Equipment', 'Vehicle'].some((t) => hasSubtype(o, t))), { txt: 'quale carta metti sul campo?' }); }, (c) => { const o = c.gotC('k')[0]; const x = c.bf(o, c.me); c.v.x = x?.obj.id; c.bottom((c.v.l as number[]).filter((i) => i !== o?.id).map((i) => c.obj(i)).filter((y): y is CardObject => !!y && c.lib().includes(y))); if (x && /transform|modal_dfc/.test(x.obj.card.layout)) c.yes('t', `trasformi ${x.obj.card.name}?`, { ai: false }); else c.stop(); }, (c) => { const x = c.perm(c.v.x); if (c.y('t') && x) transformPerm(c.s, x); });

// ————— Emblemi e righe particolari —————

const TEZ = D('tezzeret31', T('artifact you control', (c) => { c.ctr(c.t, '+1/+1', 3); if (c.t && !isCreature(c.t.obj)) c.mod(c.t, { p: 0, t: 0, types: ['Artifact', 'Creature'], subs: ['Robot'] }, 'perm'); }));
// Il testo cambia una parola, perché la quarta lettura capisce male quello stampato (i segnalini su un artefatto non creatura si perdono).
R31("At the beginning of combat on your turn, put three +1/+1 counters on target artifact you control, then if it isn't a creature it becomes a 0/0 Robot artifact creature.", `At the beginning of combat on your turn, ${TEZ}`);
defineTest29('tgPerm31', ({ state, ev }) => !!state.stack.find((i) => i.source.id === ev.o && (i.kind === 'spell' || i.castFree))?.targets?.some((t) => t.kind === 'perm'));
defineHead((h) => (h === 'Whenever you cast a spell that targets one or more permanents' ? { e: 'cast', who: 'you', x29: { tgPerm31: 1 } } : undefined));
R31('Whenever you cast a spell that targets one or more permanents, gain control of those permanents.', `Whenever you cast a spell that targets one or more permanents, ${D('dack31', (c) => { for (const t of c.spell?.targets ?? []) if (t.kind === 'perm') c.steal(c.perm(t.id)); })}`);
const emblema = (c: Ctx, text: string) => { emb(c, text, 'game'); c.log(`${c.name()} ottiene un emblema: “${text}”`); };
A('Tezzeret, Cruel Captain|−7', (c) => emblema(c, "At the beginning of combat on your turn, put three +1/+1 counters on target artifact you control, then if it isn't a creature it becomes a 0/0 Robot artifact creature."));
A('Dack Fayden|−6', (c) => emblema(c, 'Whenever you cast a spell that targets one or more permanents, gain control of those permanents.'));
A("Arlinn, the Pack's Hope // Arlinn, the Moon's Fury|+1", (c) => { emb(c, 'You may cast creature spells as though they had flash.', 'next'); emb(c, 'Each creature you control enters with an additional +1/+1 counter on it.', 'next'); });
A('Prairie Dog|{4}{W}', (c) => emb(c, 'If one or more +1/+1 counters would be put on a creature you control, that many plus one +1/+1 counters are put on it instead.', 'eot'));
defineLine((script, l) => {
  if (!/^\{4\}, \{T\}: Draw a card\. For each mana in this ability's activation cost, you may tap an untapped creature you control rather than pay that mana\. Activate only as a sorcery\.?$/.test(l)) return false;
  const s = sub16('{4}, {T}: Draw a card. Activate only as a sorcery.', false);
  if (!s?.activated.length) return false;
  script.activated.push({ ...s.activated[0], text: l, wb21: true, conv31: true } as never);
  return true;
});
E('It deals 1 damage to you and each creature you control.', (c) => { c.dmg(c.me, 1); for (const x of [...c.creatures()]) c.dmg(x, 1); });

const tutti = (n: number, ...ns: string[]) => (s: GameState, me: PlayerId) => (ns.every((x) => s.battlefield.some((y) => y.controller === me && y.obj.owner === me && name1(y.obj) === x)) ? n : 0);
const inCim = (n: number) => (s: GameState, me: PlayerId) => (s.players[me].graveyard.some((o) => isType(o, 'Creature')) ? n : 0);
const inMano = (n: number) => (s: GameState, me: PlayerId) => (s.players[me].hand.some((o) => isType(o, 'Creature')) ? n : 0);
vale({
  'Wand of Wonder|{4}': 5, 'Tasha, the Witch Queen|+1': 4, 'Tasha, the Witch Queen|−3': 3, 'Teferi, Temporal Archmage|−10': 8, 'Nissa, Ascended Animist|−7': 4, 'Chandra, Dressed to Kill|−7': 8, 'Jace, Reality Sculptor|+1': 3,
  'Jace, Architect of Thought|+1': 2, 'Cryptic Gateway': inMano(3), 'Lolth, Spider Queen|−8': 8, 'Teferi, Who Slows the Sunset|−7': 8, 'Narset Transcendent|−9': 8, 'Ellywick Tumblestrum|−7': 6, 'Sorin, Solemn Visitor|−6': 8, 'Gideon of the Trials|0': 3,
  'Dovin Baan|−7': 8, 'Tezzeret, Cruel Captain|−7': 8, 'Dack Fayden|−6': 8, "Arlinn, the Pack's Hope // Arlinn, the Moon's Fury|+1": 3, 'Lobelia, Defender of Bag End|{T}': 2.5, 'Urianger Augurelt': 2.5, 'Garth One-Eye|{T}': 4, 'Wood Sage|{T}': 3,
  'Fabrication Foundry|{2}{W}': 3, 'Wonderscape Sage': 1.8, 'Alaundo the Seer': 4, "Jacob Hauken, Inspector // Hauken's Insight|{T}": 3, 'Garruk, Veiled Butcher|−3': 5, 'Lukka, Coppercoat Outcast|+1': 3, "Survivor's Med Kit": 2.5, 'Three Bowls of Porridge': 2.5,
  'The Mind Stone|{5}{W}': 4, 'Expert-Level Safe|{1}, {T}': 2, 'Skyship Weatherlight|{4}': 2, 'Krumar Initiate|{X}{B}': 2, 'Geth, Thane of Contracts|{1}{B}{B}': inCim(4), 'Chief Montgomery Scott|{6}': inMano(4), 'Sifa Grent|−6': 6, 'Tezzeret, Cruel Machinist|−7': 5,
  'Shell of the Last Kappa|{3}, {T}, Sacrifice': 2, "Fa'adiyah Seer": 2, Sindbad: 2, "Forger's Foundry|{3}{U}{U}": 2, 'Kianne, Dean of Substance // Imbraham, Dean of Theory|{T}': 2, 'Kianne, Dean of Substance // Imbraham, Dean of Theory|{4}{G}': 2, 'La Forge, Thoughtful as Ever|{T}': 2,
  "B'Elanna Torres, Scrapper|{2}": 2.5, "Alexander, Ship's Fool|{T}": 2.5, 'Magus of the Mind': 4, 'Memory Vessel': 3, 'Helm of Kaldra': tutti(6, 'Helm of Kaldra', 'Sword of Kaldra', 'Shield of Kaldra'), 'Bargaining Table': 2.2, 'Nick Fury, Agent of S.H.I.E.L.D.|Power-up': 5, 'Twinning Glass': 2, 'Candles of Leng': 2, 'Assembly Hall': inMano(2.5),
  'Dreams of the Dead': inCim(4), 'Urza, Planeswalker|+2': 2, 'Hanweir Battlements|{3}{R}{R}': tutti(8, 'Hanweir Garrison'), 'Urza, Lord Protector|{7}': tutti(12, 'The Mightstone and Weakstone'), 'Domri, Chaos Bringer|+1': 2, 'The Unluckiest Planeswalker|+1': 2, 'Sivitri, Dragon Master|+1': 2, 'Kaya, Ghost Assassin|0': 1.8, 'Churning Reservoir': 1.6,
});
A('Corpseweft|{1}{B}', (c) => { const [x] = c.tokCard({ name: 'Zombie Horror', type: 'Creature — Zombie Horror', p: 2 * X(c), t: 2 * X(c), colors: 'B' }); c.tap(x); });
