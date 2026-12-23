/** Ondata 31, area activated: terzo blocco (nomi di carta, copertura, scelte, durate). */
import type { CardObject, Permanent } from '../types.ts';
import { addTemp, bag, castFreeAsAbility, castSpec16, colorsOf, creaturesOf, findPerm, hasKw, hasSubtype, log, refreshAttachments, st11, typeLine } from '../game.ts';
import { abil, xc, xn } from './w31-activated-a.ts';
import { sconto } from './w31-activated-b.ts';
import { getPaid, paidIds } from './w31-activated-costs.ts';
import { type Part, A, C9, D, E, K, L, P, R31, S, T, T2, T31, X, type Ctx, anyT, cloak, cmcOf, dividi, emb, exileWith, fx, hurt, isCreature, isLand, isPerm, isType, kin, nm, pin, pinned, power, sacd, seq, share, tgIt, toughness } from './w31-activated-lib.ts';
import { askName, castGy, controlTurn, data, forbid, gotName, gyGain, lockPhase, must, name1, noAct, noBlk, phaseInNow, setDir, tax, waitTest, when, whenGone } from './w31-activated-rt.ts';

const IS = (o: CardObject | undefined): boolean => !!o && (isType(o, 'Instant') || isType(o, 'Sorcery'));
const leg = (o: CardObject) => /\bLegendary\b/.test(o.card.typeLine);

// ————— Coprire (cloak) —————

const cop = (c: Ctx, o: CardObject | undefined, tap = false) => { const x = cloak(c, o); if (x && tap) x.tapped = true; return x; };
E('Cloak the top card of your library.', (c) => cop(c, c.top()[0]));
E('You may cloak the top card of your library.', (c) => c.yes('y', 'copri la prima carta del grimorio?'), (c) => { if (c.y('y')) cop(c, c.top()[0]); });
E('Cloak a card from your hand.', (c) => c.card('h', c.hand(), { min: 1, bad: true, txt: 'quale carta copri?' }), (c) => cop(c, c.gotC('h')[0]));
S('Look at the top five cards of your library, cloak two of them, and put the rest on the bottom of your library in a random order.', (c) => { c.v.t = c.top(5).map((o) => o.id); c.card('k', c.top(5), { min: 2, max: 2, txt: 'quali due carte copri?' }); }, (c) => { for (const o of c.gotC('k')) cop(c, o); c.bottom((c.v.t as number[]).map((i) => c.obj(i)).filter((o): o is CardObject => !!o && c.lib().includes(o))); });
S('Exile target nontoken creature you own and the top two cards of your library in a face-down pile, shuffle that pile, then cloak those cards. They enter tapped.', T31('nontoken creature', (t) => t.x!.obj.owner === t.me, (c) => { const o = c.t!.obj; const l = c.top(2); if (!c.exile(c.t)) return; for (const y of l) c.exile(y); const p = [o, ...l]; const r: CardObject[] = []; while (p.length) { const z = c.random(p)!; r.push(z); p.splice(p.indexOf(z), 1); } for (const y of r) if (c.pl().exile.includes(y)) cop(c, y, true); }));
S("For each player, exile up to one target nonland permanent that player controls. For each permanent exiled this way, its controller cloaks the top card of their library.", (c) => { for (const p of c.all) c.pick(`x${p}`, c.legal('nonland permanent').filter((x) => x.controller === p), { min: 0, bad: true, ...(p === c.me && { ai: false }), txt: `quale permanente di ${c.name(p)} esili?` }); }, (c) => { const ps: number[] = []; for (const p of c.all) for (const x of c.got(`x${p}`)) if (c.exile(x)) ps.push(p); for (const p of ps) cloak(c, c.top(1, p)[0], p); });
S('Exile any number of face-up creatures you control with disguise in a face-down pile, shuffle that pile, then cloak them.', (c) => c.pick('d', c.creatures().filter((x) => !x.obj.faceDown && /(^|\n)Disguise/.test(x.obj.card.oracleText)), { min: 0, max: 99, ai: false, txt: 'quali creature ricopri?' }), (c) => { const l = c.got('d').map((x) => x.obj); for (const o of l) c.exile(findPerm(c.s, o.id)); for (const o of l) if (c.pl().exile.includes(o)) cop(c, o); });
E("Cloak the top card of that player's library.", (c) => { const o = c.top(1, c.p)[0]; if (o) { cop(c, o); } });

// ————— "When you next …" —————

const COPIA = D('copia31', (c) => c.copy());
const COPIA_AB = D('copiaAb31', (c) => c.copyAbil());
waitTest('conX', (_s, _w, ev) => /\{X\}/.test(ev.c?.faces?.[0]?.manaCost ?? ev.c?.manaCost ?? ''));
waitTest('abConX', (s, _w, ev) => { const it = s.stack.find((i) => i.id === ev.n); return !!it && it.x !== undefined; });
A('Magus Lucea Kane|Psychic Stimulus', (c) => { c.mana('CC'); const k = c.s.nextId++; when(c, { e: 'cast', who: 'me', ok: 'conX', data: { k } }, COPIA_K); when(c, { e: 'act30', who: 'me', ok: 'abConX', data: { k } }, COPIA_AK); });
const via = (c: Ctx) => { const k = data(c).k; st11(c.s).waitA31 = ((st11(c.s).waitA31 ?? []) as { data?: { k?: number } }[]).filter((w) => w.data?.k !== k) as never; };
const COPIA_K = D('copiaK31', (c) => { via(c); c.copy(); });
const COPIA_AK = D('copiaAK31', (c) => { via(c); c.copyAbil(); });
A('Brass Infiniscope|{T}', (c) => { c.mana('CC'); when(c, { e: 'cast', who: 'me', ok: 'conX' }, INFINI); });
const INFINI = D('infiniscope', (c) => { const x = c.spell?.x ?? c.sub?.xPaid ?? 0; c.draw(); c.gain(Math.floor(x / 2)); });
A('Solar Array', (c) => c.color('k'), (c) => { c.mana(c.gotColor('k')); when(c, { e: 'cast', who: 'me', sp: 'artifact' }, SOLE); });
const SOLE = D('sunburst31', (c) => { const o = c.sub; if (o && c.spell) bag(o).sun31 = colorsSpent(c, o); if (o) when(c, { e: 'enter', ids: [o.id] }, SOLE2); });
const SOLE2 = D('sunburst31b', (c) => { const o = c.sub, n = Number(o?.x11?.sun31 ?? 0); if (c.subP && n > 0) c.ctr(c.subP, isCreature(c.subP.obj) ? '+1/+1' : 'charge', n); });
/** Quanti colori di mana si sono spesi per lanciarla. */
export const colorsSpent = (_c: Ctx, o: CardObject): number => new Set([...String(o.x11?.sc23 ?? '')].filter((x) => 'WUBRG'.includes(x))).size;
A('The Clone Saga|II —', (c) => when(c, { e: 'cast', who: 'me', sp: 'creature' }, CLONE));
const CLONE = D('clone31', (c) => { const it = c.spell; if (!it) return; c.copy(it); const cp = c.s.stack.at(-1); if (cp && cp !== it && cp.source.card.name === it.source.card.name) { const f = cp.source.card.faces?.[0]; const nl = (t: string) => t.replace(/\bLegendary /, ''); cp.source.card = { ...cp.source.card, id: `${cp.source.card.id}:nl`, typeLine: nl(cp.source.card.typeLine), ...(f && { faces: [{ ...f, typeLine: nl(f.typeLine) }, ...cp.source.card.faces!.slice(1)] }) }; } });
A('The Clone Saga|III —', (c) => askName(c, 'n', 'creature'), (c) => when(c, { e: 'dmg', f: 'combat', toP: 'any', ok: 'nome31', many: true, data: { n: gotName(c, 'n') } }, 'Draw a card.'));
waitTest('nome31', (_s, w, ev) => !!w.data?.n && (ev.c?.faces?.[0]?.name ?? ev.c?.name) === w.data.n);
A("Medomai's Prophecy|III —", (c) => { const n = nomeScelto(c); when(c, { e: 'cast', who: 'me', ok: 'nome31', data: { n } }, 'Draw two cards.'); });
/** Il nome scelto da ~. */
export const nomeScelto = (c: Ctx): string => String(c.src.x11?.name21 ?? c.self?.x11?.name21 ?? '');
A('Pit Automaton|{2}', (c) => when(c, { e: 'act30', who: 'me', ok: 'esaurire' }, COPIA_AB));
waitTest('esaurire', (s, _w, ev) => /^(?:Power-up|Exhaust)\b/.test(s.stack.find((i) => i.id === ev.n)?.text ?? ''));
A('Zevlor, Elturel Exile|{2}', (c) => when(c, { e: 'cast', who: 'me', sp: 'instant or sorcery', ok: 'zevlor' }, ZEVLOR));
waitTest('zevlor', (s, w, ev) => { const t = s.stack.find((i) => i.source.id === ev.o)?.targets ?? []; if (!t.length || new Set(t.map((y) => `${y.kind}${y.id}`)).size !== 1) return false; const y = t[0]; return y.kind === 'player' ? y.id !== w.ctl : y.kind === 'perm' && findPerm(s, y.id)?.controller !== w.ctl; });
const ZEVLOR = D('zevlor31', (c) => { const it = c.spell, t = it?.targets?.[0]; if (!it || !t) return c.stop(); const was = t.kind === 'player' ? t.id : findPerm(c.s, t.id)?.controller; const l = c.opps.filter((p) => p !== was); c.v.l = l; for (const p of l) { const xs = c.legal('permanent').filter((x) => x.controller === p); c.v[`x${p}`] = xs.map((x) => x.obj.id); c.opt(`z${p}`, [c.name(p), ...xs.map((x) => nm(c.s, x.obj))], { ai: t.kind === 'player' ? 0 : 1 + xs.findIndex((x) => isCreature(x.obj)), txt: `bersaglio della copia per ${c.name(p)}?` }); } }, (c) => { const it = c.spell; if (!it) return; for (const p of (c.v.l ?? []) as number[]) { const i = c.i(`z${p}`); const m = c.s.nextId, h = c.pl().isHuman; c.pl().isHuman = false; c.copy(it); c.pl().isHuman = h; const cp = c.s.stack.find((y) => y.id >= m && y.source.card.name === it.source.card.name); if (cp?.targets) cp.targets = cp.targets.map(() => (i <= 0 ? { kind: 'player' as const, id: p } : { kind: 'perm' as const, id: c.v[`x${p}`][i - 1] })); } });
A('Soulfire Grand Master|{2}', (c) => when(c, { e: 'cast', who: 'me', sp: 'instant or sorcery', f: 'hand' }, SOULFIRE));
const SOULFIRE = D('soulfire31', (c) => { const o = c.sub; if (o && c.spell) when(c, { e: 'gyIn', ids: [o.id] }, SOUL2); });
const SOUL2 = D('soulfire31b', (c) => { const o = c.sub; if (o && c.gy('', o.owner).includes(o)) c.put(o, 'hand'); });

// ————— Nomi —————

A('Garth One-Eye|{T}', (c) => { const no = (c.self?.x11?.garth31 as string[] | undefined) ?? []; const l = GARTH.filter((g) => !no.includes(g.name)); c.v.l = l.map((g) => g.name); if (l.length) c.opt('n', l.map((g) => g.name), { ai: Math.max(0, l.findIndex((g) => g.name === 'Shivan Dragon' || g.name === 'Black Lotus')), txt: 'quale nome scegli?' }); }, (c) => { const n = c.v.l?.[c.i('n')]; const g = GARTH.find((y) => y.name === n); if (!g) return c.stop(); if (c.self) bag(c.self).garth31 = [...((c.self.x11?.garth31 as string[] | undefined) ?? []), n] as never; c.v.o = g.name; if (/X/.test(g.manaCost)) c.amount('x', Math.max(0, c.maxMana() - 2), 'quanto vale X?'); }, (c) => { const g = GARTH.find((y) => y.name === c.v.o)!; c.pay('p', g.manaCost.replace('{X}', `{${c.amt('x')}}`), { txt: `lanci la copia di ${g.name}?` }); }, (c) => { const g = GARTH.find((y) => y.name === c.v.o); if (!g || !c.paid('p')) return; const card = { ...g, id: `garth:${g.name}`, colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '' }; const o = { id: c.s.nextId++, card, owner: c.me, isCommander: false, isToken: true, xPaid: c.amt('x'), x11: { copy: true, mad30: true } } as unknown as CardObject; castFreeAsAbility(c.s, c.me, o, c.src.card.name); });
const GARTH = [
  { name: 'Disenchant', manaCost: '{1}{W}', cmc: 2, typeLine: 'Instant', colors: ['W'], oracleText: 'Destroy target artifact or enchantment.' },
  { name: 'Terror', manaCost: '{1}{B}', cmc: 2, typeLine: 'Instant', colors: ['B'], oracleText: "Destroy target nonartifact, nonblack creature. It can't be regenerated." },
  { name: 'Shivan Dragon', manaCost: '{4}{R}{R}', cmc: 6, typeLine: 'Creature — Dragon', colors: ['R'], power: '5', toughness: '5', oracleText: 'Flying\n{R}: Shivan Dragon gets +1/+0 until end of turn.' },
  { name: 'Regrowth', manaCost: '{1}{G}', cmc: 2, typeLine: 'Sorcery', colors: ['G'], oracleText: 'Return target card from your graveyard to your hand.' },
  { name: 'Black Lotus', manaCost: '{0}', cmc: 0, typeLine: 'Artifact', colors: [], oracleText: '{T}, Sacrifice Black Lotus: Add three mana of any one color.' },
  { name: 'Braingeyser', manaCost: '{X}{U}{U}', cmc: 2, typeLine: 'Sorcery', colors: ['U'], oracleText: 'Target player draws X cards.' },
];
A("Liar's Pendulum", (c) => askName(c, 'n', '', { ai: c.hand().map(name1) }), T('opponent', (c) => { c.v.n = gotName(c, 'n'); c.v.p = c.tp; c.log(`${c.name()} nomina ${c.v.n}.`); c.opt('g', ['Sì, è nella sua mano', 'No'], { p: c.tp, ai: c.random([0, 1]), txt: `${c.v.n} è nella mano di ${c.name()}?` }); }), (c) => { c.v.has = c.hand().some((o) => name1(o) === c.v.n); c.v.wrong = (c.i('g') === 0) !== c.v.has; c.log(`${c.name(c.v.p)} risponde ${c.i('g') === 0 ? 'sì' : 'no'}.`); c.yes('r', 'riveli la mano?', { ai: c.v.wrong }); }, (c) => { if (!c.y('r')) return; c.reveal(c.hand()); if (c.v.wrong) c.draw(); });
A('Wood Sage|{T}', (c) => askName(c, 'n', 'creature', { ai: piu(c.lib('creature').map(name1)) }), (c) => { const n = gotName(c, 'n'), l = c.top(4); c.log(`${c.name()} nomina ${n}.`); c.reveal(l); for (const o of l) c.put(o, name1(o) === n ? 'hand' : 'graveyard'); });
/** I nomi dal più al meno frequente. */
const piu = (l: string[]) => [...new Set(l)].sort((a, b) => l.filter((x) => x === b).length - l.filter((x) => x === a).length);
E("Choose a card name. Target opponent reveals a card at random from their hand. If that card has the chosen name, that player discards it.", (c) => askName(c, 'n'), T('opponent', (c) => { const o = c.random(c.hand('', c.tp)); if (!o) return; c.reveal([o], c.tp); if (name1(o) === gotName(c, 'n')) c.discard(o, c.tp); }));
A('Nebuchadnezzar', (c) => askName(c, 'n'), T('opponent', (c) => { const n = gotName(c, 'n'), h = [...c.hand('', c.tp)]; const l: CardObject[] = []; for (const _ of seq(X(c))) { const o = c.random(h); if (!o) break; h.splice(h.indexOf(o), 1); l.push(o); } c.log(`${c.name()} nomina ${n}.`); c.reveal(l, c.tp); for (const o of l) if (name1(o) === n) c.discard(o, c.tp); }));
for (const n of ['Cursed Scroll', 'Magus of the Scroll']) A(n, (c) => askName(c, 'n', '', { ai: piu(c.hand().map(name1)) }), T('any', (c) => { const o = c.random(c.hand()), k = gotName(c, 'n'); c.log(`${c.name()} nomina ${k}.`); if (!o) return; c.reveal([o]); if (name1(o) === k) c.dmg(c.t ?? c.tp, 2); }));
A("Diviner's Lockbox", (c) => askName(c, 'n', '', { ai: piu(c.lib().map(name1)) }), (c) => { const [o] = c.top(), k = gotName(c, 'n'); c.log(`${c.name()} nomina ${k}.`); if (!o) return; c.reveal([o]); if (name1(o) === k) { c.sac(c.self); c.draw(3); } });
const sfinge = (dmg: number): Part[] => [T('player', (c) => { c.v.p = c.tp; askName(c, 'n', '', { p: c.tp, ai: piu(c.lib('', c.tp).map(name1)) }); }), (c) => { const p = c.v.p as number, [o] = c.top(1, p), k = gotName(c, 'n'); c.log(`${c.name(p)} nomina ${k}.`, p); if (!o) return; c.reveal([o], p); if (name1(o) === k) c.put(o, 'hand'); else { c.put(o, 'graveyard'); if (dmg) c.dmg(p, dmg); } }];
A('Petra Sphinx', ...sfinge(0));
A('Vexing Arcanix', ...sfinge(2));
S('Choose a card name. Until your next turn, spells with the chosen name can\'t be cast and lands with the chosen name can\'t be played.', (c) => askName(c, 'n'), (c) => { const n = gotName(c, 'n'); c.log(`${n} non si può giocare fino al prossimo turno di ${c.name()}.`); forbid(c, { name: n, land: true, until: 'next' }); });
S("Choose a card name. Until your next turn, your opponents can't cast spells with the chosen name.", (c) => askName(c, 'n'), (c) => { const n = gotName(c, 'n'); c.log(`Gli avversari di ${c.name()} non possono lanciare ${n} fino al suo prossimo turno.`); forbid(c, { name: n, notP: c.me, until: 'next' }); });
E("Choose a nonland card name. Opponents can't cast spells with the chosen name until your next turn.", (c) => askName(c, 'n', 'nonland'), (c) => { const n = gotName(c, 'n'); c.log(`Gli avversari di ${c.name()} non possono lanciare ${n} fino al suo prossimo turno.`); forbid(c, { name: n, notP: c.me, until: 'next' }); });
E("Choose target nonland permanent. Until your next turn, it can't attack or block, and its activated abilities can't be activated.", T('nonland permanent', (c) => { const x = c.t!; must(c, { ids: [x.obj.id], no: true, until: 'next' }); noBlk(c, { ids: [x.obj.id], until: 'next' }); noAct(c, x); }, 'theirs'));
A('Cheering Fanatic|Whenever ~ attacks', (c) => askName(c, 'n', '', { ai: piu(c.hand().filter((o) => !isLand(o)).map(name1)) }), (c) => { const n = gotName(c, 'n'); c.log(`Le magie ${n} costano {1} in meno.`); ((st11(c.s).nomeMeno31 ??= []) as object[]).push({ n, t: c.s.turn, k: 1 }); });
L('Silverquill Silencer|Whenever', `Whenever an opponent casts a spell with the chosen name, ${P((c) => { c.lose(3, c.p); c.draw(); })}`);
L('Curse of Silence|Whenever', `Whenever enchanted player casts a spell with the chosen name, ${P((c) => c.yes('s', 'sacrifichi la Maledizione per pescare?', { ai: false }), (c) => { if (c.y('s') && c.sac(c.self)) c.draw(); })}`);
const KAI = D('kai31', (c) => c.lose(3, c.p));
L('Kai Winn, Faithless Leader|Whenever', `Whenever an opponent casts a spell with the chosen name, ${KAI}`, `Whenever an opponent activates an ability of a source with the chosen name, ${KAI}`);
