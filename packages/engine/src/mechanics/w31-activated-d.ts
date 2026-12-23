/** Ondata 31, area activated: quarto blocco. */
import type { CardObject, Permanent } from '../types.ts';
import { addTemp, bag, castSpec16, enterBattlefield, colorsOf, findPerm, hasKw, hasSubtype, isType as isT, log, refreshAttachments, removePermanent, st11, typeLine } from '../game.ts';
import { abil, giocaCim, xc, xn } from './w31-activated-a.ts';
import { colorsSpent, nomeScelto } from './w31-activated-c.ts';
import { tempo } from './w31-activated-h.ts';
import { sconto } from './w31-activated-b.ts';
import { getPaid, paidIds } from './w31-activated-costs.ts';
import { type Part, A, C9, D, E, K, L, P, R31, S, T, T2, T31, X, type Ctx, anyT, cloak, cmcOf, dividi, emb, exileWith, fx, hurt, isCreature, isLand, isPerm, isType, kin, nm, pin, pinned, power, sacd, seq, share, tgIt, toughness } from './w31-activated-lib.ts';
import { askName, castGy, data, forbid, gotName, gyGain, lockPhase, must, name1, noAct, noBlk, phaseInNow, tax, waitTest, when, whenGone } from './w31-activated-rt.ts';

const IS = (o: CardObject | undefined): boolean => !!o && (isType(o, 'Instant') || isType(o, 'Sorcery'));
const atkAlone = (c: { s: Ctx['s'] }, x: Permanent | undefined) => !!x && c.s.attacks.length === 1 && c.s.attacks[0].attacker === x.obj.id;
const blk = (c: { s: Ctx['s'] }, a: number | undefined, b: number | undefined) => c.s.blocks.some((y) => y.attacker === a && y.blocker === b);
/** Creatura che blocca ~ o che ~ blocca. */
const contro = (t: { s: Ctx['s']; self: Permanent | undefined; x?: Permanent }) => blk(t, t.self?.obj.id, t.x?.obj.id) || blk(t, t.x?.obj.id, t.self?.obj.id);

A('Fabrication Foundry|{2}{W}', { head: '{2}{W}, {T}, Paga exArts31: ' }, (c) => c.card('g', c.gy('artifact').filter((o) => cmcOf(o) <= X(c)), { min: 1, txt: 'quale artefatto riporti sul campo?' }), (c) => c.bf(c.gotC('g')[0], c.me));
A('Wonderscape Sage', (c) => { c.draw(); const o = c.obj(paidIds(c.s, 'bounce')[0]); if (o && LANDS.test(o.card.typeLine)) return c.stop(); c.askDiscard('d'); }, (c) => c.discard(c.gotC('d')[0]));
/** Tipi di terra non base. */
const LANDS = /\b(?:Cave|Desert|Gate|Lair|Locus|Mine|Planet|Power-Plant|Sphere|Tower|Town|Urza's)\b/;
A('Gideon Jura|+2', T('opponent', (c) => { if (c.self) must(c, { ctl: c.tp!, pw: c.self.obj.id, until: 'their', tp: c.tp! }); }));
A('Rowan Kenrith|+2', T('player', (c) => must(c, { ctl: c.tp!, until: 'their', tp: c.tp! })));
A('Rowan Kenrith|−8', T('player', (c) => { emb(c, COPIA_ATT, 'game', c.tp!); c.log(`${c.name(c.tp!)} ottiene un emblema: “${COPIA_ATT}”`); }));
const COPIA_ATT = "Whenever you activate an ability that isn't a mana ability, copy it. You may choose new targets for the copy.";
R31(COPIA_ATT, `Whenever you activate an ability that isn't a mana ability, ${D('copiaEmb31', (c) => c.copyAbil(c.s.stack.filter((i) => i.kind === 'ability' && i.controller === c.me).at(-1)))}`);
// "Repeat this process": fino a otto volte, più di quante un cimitero permetta di solito.
L('Insatiable Frugivore|When ~ enters', `When ~ enters, ${P(...seq(8).flatMap((i): Part[] => [(c) => { if (i && c.gotC(`e${i - 1}`).length < 3) return c.stop(); for (const o of i ? c.gotC(`e${i - 1}`) : []) c.exile(o); c.do('Create a Food token.'); if (c.gy().length < 3) return c.stop(); c.card(`e${i}`, c.gy(), { max: 3, bad: true, ai: c.gy().filter((o) => !isPerm(o) || isLand(o)).length > 5 ? [0, 1, 2] : false, txt: 'esili tre carte dal cimitero per ripetere?' }); }]))}`);
A('Insatiable Frugivore|{3}{B}', (c) => { for (const x of c.creatures()) c.pump(x, X(c), 0, 'menace'); });
A('Apple of Eden, Isu Relic', T('opponent', (c) => { const p = c.tp!, l = [...c.hand('', p)]; c.log(`${c.name()} guarda la mano di ${c.name(p)}.`); const ex = exileWith(c, l); c.play(ex, { until: 'turn', anyColor: true }); const ids = ex.map((o) => o.id); if (ids.length) { when(c, { e: 'cast', who: 'me', ids, many: true }, MELA); when(c, { e: 'land', who: 'me', ids, many: true }, MELA); st11(c.s).mela31 = { ids } as never; c.later('end', MELA2, undefined); } }));
const MELA = D('mela31', (c) => { if (c.sub) c.draw(1, c.sub.owner); });
const MELA2 = D('mela31b', (c) => { const ids = (st11(c.s).mela31 as { ids: number[] } | undefined)?.ids ?? []; for (const q of c.s.players) for (const o of [...q.exile]) if (ids.includes(o.id)) c.put(o, 'hand'); });
A('Magar of the Magic Strings', (c) => c.card('g', c.gy().filter(IS), { min: 1, txt: 'quale magia metti sul campo a faccia in giù?' }), (c) => { const o = c.gotC('g')[0]; if (!o || !c.takeOut(o)) return; o.faceDown = true; o.token = { power: 3, toughness: 3, colors: [], keywords: [] }; const x = enterBattlefield(c.s, o, c.me); bag(x).exLv30 = true; when(c, { e: 'dmg', ids: [o.id], f: 'combat', toP: 'any', many: true, until: 'game', ok: 'magar', data: { id: o.id } }, MAGAR); });
waitTest('magar', (s, _w, ev) => !!findPerm(s, ev.o ?? -1)?.obj.faceDown);
const MAGAR = D('magar31', (c) => { const o = c.obj(data(c).id); if (o) c.card('m', [o], { txt: 'lanci la copia senza pagarla?' }); }, (c) => { const o = c.gotC('m')[0]; if (o) c.freeCopy({ ...o, faceDown: undefined, token: undefined } as CardObject); });
A('Kargan Intimidator', (c) => c.fresh('m', ['+1/+1 a ~', 'una creatura diventa Codardo', 'un Guerriero ha travolgere'], 'turn', [0, 2, 1]), (c) => { const m = c.mode('m'); c.v.m = m; if (m === 0) { c.pump(c.self, 1, 1); return c.stop(); } if (m < 0) return c.stop(); c.pick('t', c.legal(m === 1 ? 'creature' : 'Warrior'), { min: 1, ...(m === 1 && { bad: true }), txt: 'quale?' }); }, (c) => { const x = c.got('t')[0]; if (c.v.m === 1) c.mod(x, { subs: ['Coward'] }, 'eot'); else c.pump(x, 0, 0, 'trample'); });
for (const r of ['• ~ gets +1/+1', '• Target creature becomes a Coward', '• Target Warrior gains']) L(`Kargan Intimidator|${r}`);
A("Survivor's Med Kit", (c) => c.fresh('m', ['Stimpak: pesca una carta', 'Fancy Lads Snack Cakes: crea un Cibo', 'RadAway: un giocatore perde i segnalini rad; sacrifica ~'], 'game', [0, 1, 2]), (c) => { const m = c.mode('m'); if (m === 0) { c.draw(); return c.stop(); } if (m === 1) { c.do('Create a Food token.'); return c.stop(); } if (m < 0) return c.stop(); c.who('p', c.all, { txt: 'chi perde i segnalini rad?' }); }, (c) => { const p = c.gotP('p')[0]; if (p !== undefined) { const q = c.pl(p) as unknown as Record<string, unknown>; if (q.x11) (q.x11 as Record<string, unknown>).rad22 = 0; } c.sac(c.self); });
for (const r of ['• Stimpak', '• Fancy Lads', '• RadAway']) L(`Survivor's Med Kit|${r}`);
A('Three Bowls of Porridge', (c) => c.fresh('m', ['2 danni a una creatura', 'TAPpa una creatura', 'sacrifica ~, 3 punti vita'], 'game', [0, 1, 2]), (c) => { const m = c.mode('m'); c.v.m = m; if (m === 2) { c.sac(c.self); c.gain(3); } if (m === 2 || m < 0) return c.stop(); c.pick('t', c.legal('creature'), { min: 1, bad: true, txt: 'quale creatura?' }); }, (c) => { const x = c.got('t')[0]; if (c.v.m === 0) c.dmg(x, 2); else c.tap(x); });
for (const r of ['• ~ deals 2 damage', '• Tap target creature', '• Sacrifice ~']) L(`Three Bowls of Porridge|${r}`);
A('Estrid, the Masked|−1', T31('permanent', (t) => t.x !== t.self, (c) => { const [m] = c.tokCard({ name: 'Mask', type: 'Enchantment — Aura', text: 'Enchant permanent\nUmbra armor', colors: 'W' }); if (m && c.t) { m.attachedTo = c.t.obj.id; refreshAttachments(c.s); } }, { aim: 'mine' }));
A('Jaya, Fiery Negotiator|−2', T('creature an opponent controls', (c) => when(c, { e: 'youAtk', who: 'me', many: true, data: { t: c.t!.obj.id } }, JAYA)));
const JAYA = D('jaya31', (c) => c.dmg(c.perm(data(c).t), c.n));
A('Nezumi Graverobber // Nighteyes the Desecrator|{1}{B}', (c) => c.card('g', c.opps.flatMap((p) => c.gy('', p)), { min: 1, txt: 'quale carta esili?' }), (c) => { const o = c.gotC('g')[0]; if (!o) return; const p = o.owner; c.exile(o); if (!c.gy('', p).length) c.do('Flip ~.'); });
A('Rift Elemental', { head: '{1}{R}, Paga time31: ' }, (c) => { c.pump(c.self, 2, 0); for (const s of [...(c.s.suspended ?? [])]) if (s.time <= 0) tempo(c, s.obj, 0); });
A('Jacob Hauken, Inspector // Hauken\'s Insight|{T}', (c) => { c.draw(); c.card('h', c.hand(), { min: 1, bad: true, txt: 'quale carta esili a faccia in giù?' }); }, (c) => { exileWith(c, c.gotC('h')); c.pay('p', '{4}{U}{U}', { txt: 'trasformi ~?' }); }, (c) => { if (c.paid('p')) c.do('Transform ~.'); });
A('War Cadence', (c) => { ((st11(c.s).blkTax31 ??= []) as object[]).push({ t: c.s.turn, n: X(c) }); });
A('Lukka, Coppercoat Outcast|+1', (c) => { const l = c.top(3); for (const o of l) c.exile(o); for (const o of l) if (isType(o, 'Creature') && c.pl().exile.includes(o)) { bag(o).lukka31 = c.me; c.play([o], { until: 'exiled' }); } });
A('Lukka, Coppercoat Outcast|−2', T('creature you control', (c) => { const m = c.mv(c.t); if (!c.exile(c.t)) return; const u = c.until((o) => isType(o, 'Creature') && cmcOf(o) > m); c.reveal(u.all); if (u.hit) c.bf(u.hit, c.me); c.bottom(u.rest); }));
A('Helm of Kaldra', (c) => { const E3 = ['Helm of Kaldra', 'Sword of Kaldra', 'Shield of Kaldra'].map((n) => c.mine('Equipment').find((x) => name1(x.obj) === n)); if (E3.some((x) => !x)) return; const [k] = c.tokCard({ name: 'Kaldra', type: 'Legendary Creature — Avatar', p: 4, t: 4 }); if (!k) return; for (const x of E3) x!.attachedTo = k.obj.id; refreshAttachments(c.s); });
A('Coin of Fate', (c) => { const l = paidIds(c.s, 'exileGrave').map((i) => c.obj(i)).filter((o): o is CardObject => !!o); c.v.l = l.map((o) => o.id); c.v.p = c.opps[0]; if (l.length) c.card('b', l, { p: c.v.p, min: 1, txt: `quale va in fondo al grimorio di ${c.name()}? (l'altra torna sul campo)` }); }, (c) => { const b = c.gotC('b')[0]; if (b) c.put(b, 'bottom'); for (const i of c.v.l as number[]) if (i !== b?.id) c.bf(c.obj(i), c.me, { tapped: true }); c.do('You become the monarch.'); });
A('Jorn, God of Winter // Kaldring, the Rimestaff|{T}: You may play', (c) => c.card('g', c.gy('snow').filter((o) => isPerm(o)), { min: 1, txt: 'quale permanente neve puoi giocare?' }), (c) => { const o = c.gotC('g')[0]; if (!o) return; giocaCim(c, [o]); when(c, { e: 'enter', ids: [o.id] }, TAPPATO); });
const TAPPATO = D('tappato31', (c) => c.tap(c.subP));
A('Queen Kayla bin-Kroog', (c) => { const l = [...c.hand()]; for (const o of l) c.discard(o); c.draw(l.length); c.v.l = l.map((o) => o.id); for (const n of [1, 2, 3]) c.card(`c${n}`, l.filter((o) => (isType(o, 'Artifact') || isType(o, 'Creature')) && cmcOf(o) === n && c.gy().includes(o)), { txt: `quale carta con valore di mana ${n} riporti?` }); }, (c) => { for (const n of [1, 2, 3]) c.bf(c.gotC(`c${n}`)[0], c.me); });
A('Garruk, Veiled Butcher|−3', (c) => { for (const p of c.opps) c.askDiscard(`d${p}`, { p, min: 2, max: 2 }); }, (c) => { for (const p of c.opps) { const l = c.gotC(`d${p}`); for (const o of l) c.discard(o, p); if (l.filter((o) => !isLand(o)).length < 2) c.draw(); } });
A('Dermotaxi|Tap two', (c) => { const o = pinned(c)[0] ?? c.exiledWith()[0]; if (o) c.become(c.self, o, 'eot', "it's a Vehicle artifact in addition to its other types"); });
A('Flamewar, Brash Veteran // Flamewar, Streetwise Operative|{1}, Discard', (c) => { for (const o of [...c.pl().exile]) if (xn(o, 'intel') > 0) c.put(o, 'hand'); });
A('Alaundo the Seer', (c) => { c.draw(); c.card('h', c.hand(), { min: 1, txt: 'quale carta esili con segnalini tempo?' }); }, (c) => { const o = c.gotC('h')[0]; if (o && c.exile(o)) { xc(o, 'time', cmcOf(o)); bag(o).alaundo31 = 1; } const done: number[] = []; for (const y of [...c.pl().exile]) if (y !== o && xn(y, 'time') > 0) { xc(y, 'time', -1); if (!xn(y, 'time') && y.x11?.alaundo31) done.push(y.id); } for (const s of [...(c.s.suspended ?? [])]) if (s.player === c.me && s.obj !== o?.id) tempo(c, s.obj, -1); c.card('m', done.map((i) => c.obj(i)!).filter((y) => c.castable(y)), { max: 9, txt: 'quali lanci senza pagarle?' }); }, (c) => { for (const y of c.gotC('m')) { if (isType(y, 'Creature')) when(c, { e: 'enter', ids: [y.id] }, FRETTA); c.free(y); } });
const FRETTA = D('fretta31', (c) => c.pump(c.subP, 0, 0, 'haste'));
A('Hexhaven Dueling Arena|{2}', T31('creature', (t) => log28x(t.s, 'attack', t.x!.obj.id), (c) => c.do('Target creature becomes prepared.', { on: [c.t!] })));
const log28x = (s: Ctx['s'], e: string, id: number) => ((st11(s).log28 as { ev: { e: string; o?: number }[] } | undefined)?.ev ?? []).some((y) => y.e === e && y.o === id);
A('Arcee, Sharpshooter // Arcee, Acrobatic Coupe|{1}', { head: '{1}, Paga ctrX31: ' }, T('creature', (c) => c.dmg(c.t, X(c))), 'Transform ~.');
A("Delif's Cone", T('creature you control', (c) => when(c, { e: 'unblk', ids: [c.t!.obj.id] }, CONO)));
const CONO = D('cono31', (c) => { if (c.subP) c.yes('y', `guadagni ${power(c.subP)} punti vita invece di infliggere danno?`, { ai: false }); }, (c) => { if (!c.y('y') || !c.subP) return; c.gain(Math.max(0, power(c.subP))); bag(c.subP).noCombatDmg = c.s.turn; });
A("Delif's Cube|{2}", T('creature you control', (c) => { when(c, { e: 'unblk', ids: [c.t!.obj.id] }, CUBO); }));
const CUBO = D('cubo31', (c) => { if (c.subP) bag(c.subP).noCombatDmg = c.s.turn; c.ctr(c.self, 'cube'); });
A('Magosi, the Waterveil|{U}, {T}', (c) => { c.ctr(c.self, 'eon'); const b = bag(c.pl()); b.skip20 = Number(b.skip20 ?? 0) + 1; c.log(`${c.name()} salterà il suo prossimo turno.`); });
A('Porcuparrot', T('any', (c) => c.dmg(c.t ?? c.tp, Number(c.src.x11?.mut31 ?? 0))));
