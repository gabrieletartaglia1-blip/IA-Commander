/** Ondata 31, area activated: sesto blocco. */
import type { CardObject, Permanent, PlayerId } from '../types.ts';
import { addTemp, bag, castSpec16, colorsOf, counterItem, creaturesOf, enterBattlefield, findPerm, hasKw, hasSubtype, log, refreshAttachments, removePermanent, st11, typeLine } from '../game.ts';
import { takeControl } from './control.ts';
import { ACT30, ACT31 } from './registry.ts';
import { abil, xc, xn } from './w31-activated-a.ts';
import { nomeScelto } from './w31-activated-c.ts';
import { finche } from './w31-activated-e.ts';
import { getPaid, paidIds } from './w31-activated-costs.ts';
import { type Part, A, C9, D, E, K, L, P, R31, S, T, T2, T31, type Tx, X, type Ctx, anyT, cloak, cmcOf, dividi, emb, exileWith, fx, hurt, isCreature, isLand, isPerm, isType, kin, nm, pin, pinned, power, sacd, seq, share, tgIt, toughness } from './w31-activated-lib.ts';
import { askName, castGy, controlTurn, data, forbid, gotName, lockPhase, must, name1, noAct, noBlk, regDo, waitTest, when, whenGone } from './w31-activated-rt.ts';

const IS = (o: CardObject | undefined): boolean => !!o && (isType(o, 'Instant') || isType(o, 'Sorcery'));
const blk = (s: Ctx['s'], a: number | undefined, b: number | undefined) => s.blocks.some((y) => y.attacker === a && y.blocker === b);
const contro = (t: Tx) => blk(t.s, t.self?.obj.id, t.x?.obj.id) || blk(t.s, t.x?.obj.id, t.self?.obj.id);
const att = (s: Ctx['s'], id: number | undefined) => s.attacks.some((y) => y.attacker === id);
const nonMuro = (t: Tx) => !!t.x && !hasSubtype(t.x.obj, 'Wall') && t.x.controller === t.s.active && t.x.enteredTurn < t.s.turn;
const attaccato = (c: Ctx, id: number) => c.evs('attack', (e) => e.o === id).length > 0;

// ————— "Target land gains … until ~ is cast from exile" —————

const TERRA = D('terra31', (c) => { const l = (st11(c.s).mods29 ?? []) as { src: number }[]; st11(c.s).mods29 = l.filter((e) => e.src !== c.src.id) as never; refreshAttachments(c.s); });
for (const [n, cost, add] of [['Emrakul, the Exigent Doom', '{3}', '{C}{C}'], ['Glamorous Outlaw', '{2}', '{U}, {B}, or {R}'], ['Shattered Seraph', '{2}', '{W}, {U}, or {B}'], ['Rakish Revelers', '{2}', '{R}, {G}, or {W}'], ['Masked Bandits', '{2}', '{B}, {R}, or {G}'], ["Spara's Adjudicators", '{2}', '{G}, {W}, or {U}']])
  A(`${n}|${cost}, Exile ~ from your hand`, T('land', (c) => { c.mod(c.t, { txt: [`{T}: Add ${add}`] }, 'perm'); c.play([c.src], { until: 'exiled' }); when(c, { e: 'cast', ids: [c.src.id], until: 'game' }, TERRA); }, 'mine'));

// ————— Attaccare per forza —————

const PUNISCI = D('punisci31', (c) => { const l = (data(c).ids ?? (c.item.subject !== undefined ? [c.item.subject] : [])) as number[]; for (const i of l) if (!attaccato(c, i)) c.destroy(c.perm(i)); });
for (const n of ['Norritt|{T}: Choose', 'Nettling Imp']) A(n, { tail: n.startsWith('Norritt') ? "Activate only if attackers haven't been declared31." : "Activate only during an opponent's turn, before attackers are declared." }, T31('creature', nonMuro, (c) => { must(c, { ids: [c.t!.obj.id], until: 'turn' }); c.later('end', PUNISCI, c.t!.obj.id); }));
A("Arcum's Whistle", { tail: "Activate only if attackers haven't been declared31." }, T31('creature', nonMuro, (c) => { c.v.x = c.t!.obj.id; c.pay('p', `{${c.mv(c.t)}}`, { p: c.t!.controller, txt: `eviti che ${c.t!.obj.card.name} debba attaccare?`, ai: false }); }), (c) => { if (c.paid('p')) return; must(c, { ids: [c.v.x], until: 'turn' }); c.later('end', PUNISCI, c.v.x); });
A('Maddening Imp', { tail: "Activate only during an opponent's turn, before attackers are declared." }, (c) => { for (const x of c.creatures(c.s.active)) if (!hasSubtype(x.obj, 'Wall')) { must(c, { ids: [x.obj.id], until: 'turn' }); c.later('end', PUNISCI, x.obj.id); } });
A('Oracle en-Vec', T('opponent', (c) => { c.v.p = c.tp; c.pick('x', c.creatures(c.tp), { p: c.tp, min: 0, max: 99, txt: 'quali creature attaccheranno nel tuo prossimo turno? (le altre non potranno)' }); }), (c) => { const p = c.v.p as number, ids = c.got('x').map((x) => x.obj.id); if (ids.length) must(c, { ids, until: 'their', tp: p }); must(c, { ctl: p, onlyIds: ids, until: 'their', tp: p }); for (const i of ids) c.later('myEnd', PUNISCI, i, { p }); });
A('Goblin Kites', T31('creature you control', (t) => toughness(t.x!) <= 2, (c) => { c.pump(c.t, 0, 0, 'flying'); c.later('end', AQUILONE, c.t!.obj.id); }));
const AQUILONE = D('aquilone31', (c) => { if (!c.flip()) c.sac(c.subP); });
A('Phantasmal Mount', T31('creature you control', (t) => toughness(t.x!) <= 2, (c) => { const id = c.t!.obj.id; c.pump(c.t, 1, 1, 'flying'); when(c, { e: 'leave', ids: [c.src.id], data: { id } }, SACRIFICA); when(c, { e: 'leave', ids: [id], data: { id: c.src.id } }, SACRIFICA); }));
const SACRIFICA = D('sacrifica31', (c) => c.sac(c.perm(data(c).id)));
A('War Barge', T('creature', (c) => { c.pump(c.t, 0, 0, 'islandwalk'); when(c, { e: 'leave', ids: [c.src.id], data: { id: c.t!.obj.id } }, AFFONDA); }));
const AFFONDA = D('affonda31', (c) => { const x = c.perm(data(c).id); if (x) c.do("Destroy target creature. It can't be regenerated.", { on: [x] }); });
A('Acidic Dagger', { tail: 'Activate only before blockers are declared.' }, T('creature', (c) => { const id = c.t!.obj.id; when(c, { e: 'dmg', ids: [id], f: 'combat', toPerm: true, many: true, ok: 'nonMuro31' }, PUGNALE); when(c, { e: 'leave', ids: [id], data: { id: c.src.id } }, SACRIFICA); }, 'mine'));
waitTest('nonMuro31', (_s, _w, ev) => !!ev.toC && /\bCreature\b/.test(ev.toC.typeLine) && !/\bWall\b/.test(ev.toC.typeLine));
const PUGNALE = D('pugnale31', (c) => c.destroy(c.perm(data(c).to)));

// ————— Combattimento —————

A('Trap Runner', T31('attacking creature', (t) => !t.s.blocks.some((b) => b.attacker === t.x!.obj.id), (c) => { c.s.blocks.push({ attacker: c.t!.obj.id, blocker: -31 }); c.log(`${c.t!.obj.card.name} diventa bloccata.`); }));
A('Silent Assassin', T31('blocking creature', () => true, (c) => c.later('eoc', DISTRUGGI, c.t!.obj.id)));
const DISTRUGGI = D('distruggi31', (c) => c.destroy(c.subP));
A('Goblin Sappers|{R}{R}, {T}', T('creature you control', (c) => { bag(c.t!).unblockTurn = c.s.turn; c.later('eoc', DISTRUGGI, c.t!.obj.id); if (c.self) c.later('eoc', DISTRUGGI, c.src.id); }));
A('Marjhan|{U}{U}', T31('attacking creature', (t) => !hasKw(t.x!.obj, 'flying'), (c) => { c.pump(c.self, -1, 0); c.dmg(c.t, 1); }));
A('Lesser Werewolf', T31('creature', contro, (c) => { if (c.self && power(c.self) >= 1) { c.pump(c.self, -1, 0); c.ctr(c.t, '-0/-1'); } }));
A('Sworn Defender', T31('creature', contro, (c) => { if (c.self) c.mod(c.self, { p: Math.max(0, toughness(c.t!) - 1), t: 1 + power(c.t!) }, 'eot'); }));
A('Sentinel|{0}', T31('creature', contro, (c) => c.mod(c.self, { t: 1 + power(c.t!) }, 'perm')));
A('Zombie Boa', (c) => c.color('k'), (c) => when(c, { e: 'blk', to: [c.src.id], many: true, ok: 'boa', data: { k: c.gotColor('k') } }, D_BOA));
waitTest('boa', (s, w, ev) => { const x = findPerm(s, ev.o ?? -1); return !!x && (colorsOf(x.obj) as string[]).includes(String(w.data?.k)); });
const D_BOA = D('boa31', (c) => c.destroy(c.subP));
A('Knight of Valor|{1}{W}', (c) => { for (const b of c.s.blocks.filter((y) => y.attacker === c.src.id)) { const x = c.perm(b.blocker); if (x && !hasKw(x.obj, 'flanking' as never)) c.pump(x, -1, -1); } });
A('Tidal Flats', (c) => { const l = c.attackers().filter((x) => !hasKw(x.obj, 'flying')); c.v.l = l.map((x) => x.obj.id); for (const x of l) c.pay(`p${x.obj.id}`, '{1}', { p: x.controller, txt: `impedisci l'attacco improvviso a chi blocca ${x.obj.card.name}?` }); }, (c) => { for (const i of c.v.l as number[]) if (!c.paid(`p${i}`)) for (const b of c.s.blocks.filter((y) => y.attacker === i)) { const x = c.perm(b.blocker); if (x?.controller === c.me) c.pump(x, 0, 0, 'first strike'); } });
A('Balduvian Warlord', T('blocking creature', (c) => { const x = c.t!; c.v.x = x.obj.id; c.s.blocks = c.s.blocks.filter((b) => b.blocker !== x.obj.id); c.pick('a', c.attackers(), { min: 1, txt: `quale attaccante blocca ${x.obj.card.name}?` }); }), (c) => { const a = c.got('a')[0], x = c.perm(c.v.x); if (!a || !x) return; const at = c.attacks(a); if (at) c.s.blocks.push({ attacker: a.obj.id, blocker: x.obj.id }); c.log(`${x.obj.card.name} blocca ${a.obj.card.name}.`); });
A('Capricopian|{2}', { tail: 'Activate only if ~ is attacking you31. Any player may activate this ability.' }, (c) => { c.ctr(c.self, '+1/+1'); const at = c.self && c.attacks(c.self); if (!at) return c.stop(); c.who('d', c.all.filter((p) => p !== c.self!.controller), { bad: true, txt: `chi attacca ${c.src.card.name}?`, ai: [0] }); }, (c) => { const at = c.self && c.attacks(c.self), d = c.gotP('d')[0]; if (at && d !== undefined && d !== at.defender) { at.defender = d; delete at.planeswalker; c.log(`${c.src.card.name} ora attacca ${c.name(d)}.`); } });

// ————— Danno e morte —————

A('Goblin Test Pilot', (c) => { const { xs, ps } = anyT(c); const l: (Permanent | PlayerId)[] = [...xs, ...(ps ?? [])]; const t = c.random(l); if (t !== undefined) { c.log(`Bersaglio a caso: ${typeof t === 'number' ? c.name(t) : t.obj.card.name}.`); c.dmg(t, 2); } });
A('Onakke Javelineer', (c) => { const bs = c.perms().filter((x) => isType(x.obj, 'Battle')); c.v.b = bs.map((x) => x.obj.id); const l = c.all.filter((p) => p !== c.me).concat(c.me); c.v.p = l; c.opt('t', [...l.map((p) => c.name(p)), ...bs.map((x) => x.obj.card.name)], { txt: 'a chi infliggi 2 danni?' }); }, (c) => { const i = c.i('t'), l = c.v.p as number[]; c.dmg(i < l.length ? l[Math.max(0, i)] : c.perm(c.v.b[i - l.length]), 2); });
A('Coalborn Entity', (c) => { const xs = c.legal('permanent').filter((x) => (c.tok(x) && isCreature(x.obj)) || isType(x.obj, 'Planeswalker')); c.v.xs = xs.map((x) => x.obj.id); c.opt('t', [...c.opps, c.me].map((p) => c.name(p)).concat(xs.map((x) => nm(c.s, x.obj))), { txt: 'a chi infliggi 1 danno?' }); }, (c) => { const l = [...c.opps, c.me], i = Math.max(0, c.i('t')); c.dmg(i < l.length ? l[i] : c.perm(c.v.xs[i - l.length]), 1); });
A("Heretic's Punishment", T('any', (c) => { const m = c.mill(3); c.dmg(c.t ?? c.tp, Math.max(0, ...m.map(cmcOf))); }));
A('Living Inferno', ...dividi((c) => (c.self ? power(c.self) : 0), 99, (c) => ({ xs: c.legal('creature') }), undefined, (c, xs) => { for (const x of xs) c.dmg(c.self, power(x), x); }));
A("Tsabo's Assassin", T('creature', (c) => { const n = (k: string) => c.s.battlefield.filter((x) => (colorsOf(x.obj) as string[]).includes(k)).length; const m = Math.max(...[...'WUBRG'].map(n)); if (m > 0 && colorsOf(c.t!.obj).some((k) => n(k) === m)) c.do("Destroy target creature. It can't be regenerated.", { on: [c.t!] }); }, 'theirs'));
A('Fiery Bombardment|{2}', T('any', (c) => { const o = sacd(c); const n = ((o?.card.faces?.[0]?.manaCost ?? o?.card.manaCost ?? '').match(/\{[^}]*R[^}]*\}/g) ?? []).length; c.dmg(c.t ?? c.tp, n); }));
A('Voodoo Doll', T('any', (c) => c.dmg(c.t ?? c.tp, c.ctrs(c.self, 'pin'))));
A('Goblin Lyre', T('opponent', (c) => { if (c.flip()) c.dmg(c.tp, c.creatures().length); else c.dmg(c.me, c.creatures(c.tp!).length); }));
A('Soul of Shandalar|{3}{R}{R}', T('player', (c) => { c.v.p = c.tp; c.dmg(c.tp, 3); c.pick('x', c.legal('creature').filter((x) => x.controller === c.tp), { min: 0, bad: true, txt: '3 danni a quale creatura?' }); }), (c) => c.dmg(c.got('x')[0], 3));
A('Runesword', T('attacking creature', (c) => { const id = c.t!.obj.id; c.pump(c.t, 2, 0); when(c, { e: 'leave', ids: [id], data: { id: c.src.id } }, SACRIFICA); when(c, { e: 'dmg', ids: [id], toPerm: true, many: true, now: true }, RUNA); }, 'mine'));
const RUNA = D('runa31', (c) => { const x = c.perm(data(c).to); if (x) { bag(x).noRegen19 = c.s.turn; bag(x.obj).exDie17 = c.s.turn; } });
A('Selfless Exorcist', (c) => c.card('g', c.all.flatMap((p) => c.gy('creature', p)), { min: 1, txt: 'quale creatura esili?', ai: [0] }), (c) => { const o = c.gotC('g')[0]; if (!o) return; c.exile(o); c.dmg(c.self, Math.max(0, parseInt(o.card.power ?? '0', 10) || 0), o); });
A('Tornado|{2}{G}', { head: '{2}{G}, Paga velocity31: ' }, T('permanent', (c) => { c.destroy(c.t); c.ctr(c.self, 'velocity'); }, 'theirs'));
A('Moratorium Stone|{2}{W}{B}', (c) => c.card('g', c.all.flatMap((p) => c.gy('', p)).filter((o) => !isLand(o)), { min: 1, txt: 'quale carta esili?' }), (c) => { const o = c.gotC('g')[0]; if (!o) return; const n = name1(o); for (const p of c.all) for (const y of [...c.gy('', p)]) if (name1(y) === n) c.exile(y); for (const x of [...c.perms()]) if (name1(x.obj) === n) c.exile(x); });
A('Goblin Artisans', T31('spell', (t) => !!t.it && t.it.controller === t.me && isType(t.it.source, 'Artifact'), (c) => { if (c.flip()) c.draw(); else c.counter(tgIt(c)); }, { opt: true }));

// ————— Finché ~ resta TAPpato —————

A('Rootwater Matriarch', T('creature', (c) => { const x = c.t!; if (!incantata(c, x)) return; const was = x.controller; if (was === c.me) return; c.steal(x); ((st11(c.s).inc31 ??= []) as object[]).push({ id: x.obj.id, was, me: c.me }); }));
const incantata = (c: Ctx, x: Permanent) => c.s.battlefield.some((y) => y.attachedTo === x.obj.id && hasSubtype(y.obj, 'Aura'));
A('Old Man of the Sea', T31('creature', (t) => !!t.self && power(t.x!) <= power(t.self), (c) => { if (!c.t || !c.self) return; finche(c, c.t); ((st11(c.s).vecchio31 ??= []) as object[]).push({ id: c.t.obj.id, src: c.src.id }); }));
A('Scarwood Bandits', T('artifact', (c) => { c.v.x = c.t!.obj.id; c.v.l = c.opps; for (const p of c.opps) c.pay(`p${p}`, '{2}', { p, txt: `impedisci a ${c.name()} di prendere ${c.t!.obj.card.name}?`, ai: p === c.t!.controller }); }), (c) => { let ok = false; for (const p of c.v.l as number[]) if (!ok && c.paid(`p${p}`)) ok = true; if (!ok) finche(c, c.perm(c.v.x), false); });
A('Giant Oyster', T('tapped creature', (c) => { const x = c.t!; bag(x.obj).lock21 = JSON.stringify({ src: c.src.id, k: 'tapped', ctl: c.me }); ((st11(c.s).ostr31 ??= []) as object[]).push({ id: x.obj.id, src: c.src.id, me: c.me }); whenGone(c, true, OSTRICA, { id: x.obj.id }); }, 'theirs'));
const OSTRICA = D('ostrica31', (c) => { const x = c.perm(data(c).id); st11(c.s).ostr31 = ((st11(c.s).ostr31 ?? []) as { src: number }[]).filter((o) => o.src !== c.src.id) as never; if (x && (x.counters ?? 0) < 0) { x.counters = 0; refreshAttachments(c.s); } });
A("Tawnos's Coffin", T('creature', (c) => { const x = c.t!, o = x.obj; const as = c.s.battlefield.filter((y) => y.attachedTo === o.id && hasSubtype(y.obj, 'Aura')); const ks = c.allCtrs(x); const l = as.map((y) => y.obj.id); for (const y of as) c.exile(y); if (!c.exile(x)) return; whenGone(c, true, BARA, { id: o.id, ks, l }); }, 'theirs'));
const BARA = D('bara31', (c) => { const d = data(c); const o = c.obj(d.id); if (!o) return; const x = c.bf(o, undefined, { tapped: true }); if (!x) return; for (const [k, n] of d.ks as [string, number][]) c.ctr(x, k, n); for (const i of d.l as number[]) { const a = c.bf(c.obj(i)); if (a) { a.attachedTo = x.obj.id; } } refreshAttachments(c.s); });
A('Flickerform', (c) => { const x = c.host; if (!x) return; const o = x.obj; const as = c.s.battlefield.filter((y) => y.attachedTo === o.id && hasSubtype(y.obj, 'Aura')); const l = as.map((y) => y.obj.id); for (const y of as) c.exile(y); if (!c.exile(x)) return; c.later('end', SFARFALLA, o.id); ((st11(c.s).sfarf31 ??= {}) as Record<number, number[]>)[o.id] = l; });
const SFARFALLA = D('sfarfalla31', (c) => { const id = c.item.subject!; const l = (st11(c.s).sfarf31 as Record<number, number[]> | undefined)?.[id] ?? []; const x = c.bf(c.obj(id)); if (!x) return; for (const i of l) { const a = c.bf(c.obj(i)); if (a) a.attachedTo = x.obj.id; } refreshAttachments(c.s); });
A('The Pandorica|{1}{W}', T31('nonland permanent', (t) => t.x !== t.self, (c) => { const x = c.t!; c.tap(x, false); if (c.self?.tapped) lockPhase(x, { src: c.src.id, tap: true }); c.phase(x); }, { aim: 'theirs' }));
A('The Moment|{2}', T('creature you control', (c) => { const x = c.t!; c.tap(x, false); if (c.self) lockPhase(x, { src: c.src.id }); c.phase(x); }));
A('Soul Sculptor', T('creature', (c) => { const x = c.t!; c.mod(x, { types: ['Enchantment'], lose: true }, 'perm'); when(c, { e: 'cast', sp: 'creature', until: 'game', data: { id: x.obj.id } }, SCULTORE); }, 'theirs'));
const SCULTORE = D('scultore31', (c) => { const l = (st11(c.s).mods29 ?? []) as { id: number; src: number; mod: { lose?: boolean } }[]; st11(c.s).mods29 = l.filter((e) => !(e.id === data(c).id && e.src === c.src.id && e.mod.lose)) as never; refreshAttachments(c.s); });
A('Lwaxana Troi, Charming Guest', T31('creature you control', (t) => t.x !== t.self, (c) => { ((st11(c.s).lwax31 ??= []) as object[]).push({ id: c.t!.obj.id, src: c.src.id }); }));

/** A ogni controllo delle azioni di stato: creature prese finché sono incantate o abbastanza deboli. */
const prev = ACT30.event;
ACT30.event = (state, ev) => {
  prev?.(state, ev);
  if (ev.e === 't:sba') {
    const inc = st11(state).inc31 as { id: number; was: PlayerId; me: PlayerId }[] | undefined;
    if (inc?.length) for (const r of [...inc]) { const x = findPerm(state, r.id); if (x && x.controller === r.me && state.battlefield.some((y) => y.attachedTo === x.obj.id && hasSubtype(y.obj, 'Aura'))) continue; inc.splice(inc.indexOf(r), 1); if (x && x.controller === r.me) { takeControl(state, state.players[r.was].lost ? x.obj.owner : r.was, x); refreshAttachments(state); } }
    const ve = st11(state).vecchio31 as { id: number; src: number }[] | undefined;
    if (ve?.length) for (const r of [...ve]) {
      const g = ((st11(state).gone31 ?? []) as { src: { id: number }; d: { id: number; was: PlayerId } }[]).find((y) => y.src.id === r.src && y.d.id === r.id);
      const x = findPerm(state, r.id), m = findPerm(state, r.src);
      if (g && x && m && power(x) <= power(m)) continue;
      ve.splice(ve.indexOf(r), 1);
      if (g) (st11(state).gone31 as unknown[]).splice((st11(state).gone31 as unknown[]).indexOf(g), 1);
      if (g && x && m && x.controller === m.controller) { takeControl(state, state.players[g.d.was].lost ? x.obj.owner : g.d.was, x); refreshAttachments(state); }
    }
  }
  if (ev.e === 't:upkeep') for (const o of (st11(state).ostr31 ?? []) as { id: number; src: number; me: PlayerId }[]) { const x = findPerm(state, o.id), m = findPerm(state, o.src); if (x && m?.tapped && state.active === o.me) { x.counters = (x.counters ?? 0) - 1; log(state, `${nm(state, x.obj)}: un segnalino -1/-1.`, o.me); refreshAttachments(state); } }
};
ACT31.trig = (state, src) => ((st11(state).lwax31 ?? []) as { id: number; src: number }[]).filter((r) => r.id === src && findPerm(state, r.src)?.tapped).length;
