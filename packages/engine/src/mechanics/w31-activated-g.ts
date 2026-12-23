/** Ondata 31, area activated: settimo blocco (mana con condizioni, nomi scelti entrando, permanenti che danno o tolgono abilità). */
import type { Card } from '@iac/cards';
import type { CardScript, ManaSymbol } from '../abilities.ts';
import { scriptFor } from '../abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { addTemp, bag, castSpec16, colorsOf, creaturesOf, enterBattlefield, findPerm, hasKw, hasSubtype, log, pushStack, refreshAttachments, resolveEffects, st11, typeLine } from '../game.ts';
import { ACT30, ACT31 } from './registry.ts';
import { become29 } from './w29-activated-become.ts';
import { tagMana31 } from './w29-activated-mana.ts';
import { abil, xc, xn } from './w31-activated-a.ts';
import { nomeScelto } from './w31-activated-c.ts';
import { getPaid, paidIds } from './w31-activated-costs.ts';
import { type Part, A, C9, D, E, K, L, P, R31, S, T, T2, T31, type Tx, X, type Ctx, anyT, cambia, cloak, cmcOf, dividi, eff30, emb, exileWith, fx, hurt, isCreature, isLand, isPerm, isType, kin, manaLine, nm, pin, pinned, power, sacd, seq, share, tgIt, toughness } from './w31-activated-lib.ts';
import { askName, castGy, controlTurn, data, forbid, gotName, must, name1, noAct, noBlk, regDo, waitTest, when, whenGone } from './w31-activated-rt.ts';
import { defineLine } from './w31-reg-activated.ts';

const IS = (o: CardObject | undefined): boolean => !!o && (isType(o, 'Instant') || isType(o, 'Sorcery'));
const riga = (line: string, f: (s: CardScript) => void) => defineLine((script, l) => { if (l !== line && l !== line.replace(/\.$/, '')) return false; f(script); return true; });
const x11 = (s: CardScript) => (s.x11 ??= {}) as Record<string, unknown>;

// ————— Mana —————

manaLine('Eclipsed Realms|{T}: Add one mana of any color.', '{T}: Add one mana of any color.', { rule: { a: [{ k: 'cast', w: 'chtype' }, { k: 'ab', w: 'chtype' }] } });
manaLine('Jasmine Boreal of the Seven|{T}', '{T}: Add {G}{W}.', { rule: { a: [{ k: 'cast', sp: 'creature', w: 'noab' }] } });
riga("Creatures you control with no abilities can't be blocked by creatures with abilities.", (s) => { x11(s).jasmine31 = true; });
const vuota = (x: Permanent) => !(x.obj.token ? x.obj.token.keywords.length || (x.obj.card.oracleText ?? '').trim() : (x.obj.card.faces?.[0]?.oracleText ?? x.obj.card.oracleText).trim()) && !(x.bonus?.keywords.length) && !(x.permKw?.length) && !(x.tempBonus?.keywords.length);
{ const was = ACT31.noBlock; ACT31.noBlock = (state, b, a) => !!was?.(state, b, a) || (state.battlefield.some((w) => w.controller === a.controller && !w.obj.faceDown && !w.obj.token && !!scriptFor(w.obj.card).x11?.jasmine31) && vuota(a) && !vuota(b)); }
const COPIA = D('copiaG31', (c) => c.copy());
const COPIA_AB = D('copiaAbG31', (c) => c.copyAbil());
/** "When you spend this mana to cast …": l'effetto che parte. */
const rider = (on: object[], text: string) => ({ on, fx: { k: 'eff', e: eff30(text)! } });
A('Sunken Palace|{1}{U}', (c) => tagMana31(c.s, c.me, c.src, ['U'], { rider: [rider([{ k: 'cast' }], COPIA), rider([{ k: 'ab' }], COPIA_AB)] }));
ACT31.paidAb = (state, player, perm, rs) => {
  for (const r of rs) for (const d of JSON.parse(r.rider) as { on: { k: string }[]; fx: { k: string; e?: unknown } }[]) if (d.on.some((a) => a.k === 'ab') && d.fx.k === 'eff') {
    const l = (st11(state).waitA31 ??= []) as object[];
    l.push({ e: 'act30', ids: [perm.obj.id], until: 'turn', do: COPIA_AB, ctl: player, src: r.src ?? perm.obj, turn: state.turn, by: player });
  }
};
A('Ronin, Shadow Stalker|Pay 2 life', (c) => c.color('k'), (c) => { const k = c.gotColor('k') as ManaSymbol; tagMana31(c.s, c.me, c.src, [k, k], { rule: { a: [{ k: 'cast', sp: 'Equipment' }, { k: 'ab', w: 'equip' }] } }); });
A('Domri, Chaos Bringer|+1', (c) => c.opt('k', ['{R}', '{G}'], { txt: 'quale mana aggiungi?', ai: 1 }), (c) => tagMana31(c.s, c.me, c.src, [c.i('k') === 0 ? 'R' : 'G'], { rider: [rider([{ k: 'cast', sp: 'creature' }], SOMMOSSA)] }));
const SOMMOSSA = D('sommossa31', (c) => { const o = c.sub; if (o) when(c, { e: 'enter', ids: [o.id] }, SOMMOSSA2); });
const SOMMOSSA2 = D('sommossa31b', (c) => c.opt('k', ['un segnalino +1/+1', 'rapidità'], { txt: 'sommossa: che cosa ottiene?', ai: 1 }), (c) => { if (!c.subP) return; if (c.i('k') === 0) c.ctr(c.subP, '+1/+1'); else { c.subP.permKw = [...(c.subP.permKw ?? []), 'haste']; refreshAttachments(c.s); } });
A('The Unluckiest Planeswalker|+1', (c) => c.color('k'), (c) => tagMana31(c.s, c.me, c.src, [c.gotColor('k') as ManaSymbol], { rider: [rider([{ k: 'cast', sp: 'Aura' }], 'Create a 1/1 red Gremlin creature token.')] }));
A('The Unluckiest Planeswalker|−3', (c) => { for (const o of [...c.hand()]) c.discard(o); c.draw(2 * c.mine('Aura').length); const l = c.perms('Aura').filter((x) => x.enchantedPlayer === c.me); c.v.l = l.map((x) => x.obj.id); for (const x of l) c.who(`w${x.obj.id}`, c.opps, { bad: true, txt: `a chi assegni ${x.obj.card.name}?` }); }, (c) => { for (const i of c.v.l as number[]) { const x = c.perm(i), p = c.gotP(`w${i}`)[0]; if (x && p !== undefined) { x.enchantedPlayer = p; c.log(`${x.obj.card.name} incanta ora ${c.name(p)}.`); } } });
A('Jetfire, Ingenious Scientist // Jetfire, Air Guardian|Remove one', { head: 'Paga ctrA31: ' }, T('player', (c) => { tagMana31(c.s, c.tp!, c.src, seq(X(c)).map(() => 'C' as ManaSymbol), { rule: { not: [{ k: 'cast', sp: 'nonartifact' }] } }); }), 'Transform ~.');
manaLine("Forger's Foundry|{T}: Add {U}", '{T}: Add {U}.', { rider: () => [{ on: [{ k: 'cast', sp: 'instant or sorcery', mvMax31: 3 }], fx: { k: 'eff', e: eff30(FORGIA)! } }] });
const FORGIA = D('forgia31', (c) => { if (c.sub && c.spell) c.yes('y', `esili ${c.sub.card.name} quando si risolve (invece del cimitero)?`); }, (c) => { if (!c.y('y') || !c.sub || !c.spell) return; c.exileOnResolve(); pin(c, [c.sub]); });
A("Forger's Foundry|{3}{U}{U}", (c) => c.card('m', pinned(c).filter((o) => c.castable(o)), { max: 99, txt: 'quali magie lanci senza pagarle?' }), (c) => { for (const o of c.gotC('m')) c.free(o); });
A('Kyren Toy', (c) => c.mana('C'.repeat(X(c) + 1)));
const speso = (c: Ctx): string => String(c.src.x11?.col31 ?? '');
A('Jeweled Amulet|{1}', (c) => { c.ctr(c.self, 'charge'); if (c.self) bag(c.self).nota31 = speso(c).slice(0, 1) || 'C'; });
A('Jeweled Amulet|{T}', (c) => c.mana(String(c.self?.x11?.nota31 ?? '')));
A('Ice Cauldron|{X}', (c) => { c.ctr(c.self, 'charge'); if (c.self) bag(c.self).nota31 = (speso(c) + 'C'.repeat(99)).slice(0, X(c)); c.card('h', c.hand().filter((o) => !isLand(o)), { txt: 'quale carta esili?' }); }, (c) => { const o = c.gotC('h')[0]; if (!o) return; c.play([o], { until: 'exiled' }); if (c.self) bag(c.self).ghiaccio31 = o.id; });
A('Ice Cauldron|{T}', (c) => { const id = c.self?.x11?.ghiaccio31 as number | undefined; const m = [...String(c.self?.x11?.nota31 ?? '')] as ManaSymbol[]; if (m.length) tagMana31(c.s, c.me, c.src, m, { rule: { a: [{ k: 'cast', w: `id:${id ?? -1}` }] } }); });
A('Paragon of Modernity|{3}', (c) => { const n = new Set([...speso(c)].filter((k) => 'WUBRG'.includes(k))).size; if (n === 3) c.ctr(c.self, '+1/+1'); else c.pump(c.self, 1, 1); });
A('Benthic Explorers', { head: '{T}: ' }, (c) => c.pick('l', c.perms('land').filter((x) => x.tapped && x.controller !== c.me), { min: 1, txt: "quale terra avversaria STAPpi per averne il mana?" }), (c) => { const x = c.got('l')[0]; if (!x) return c.stop(); c.tap(x, false); c.askType('k', x); }, (c) => c.mana(c.gotType('k')));
A('Cadaverous Bloom', (c) => c.opt('k', ['{B}{B}', '{G}{G}'], { txt: 'quale mana aggiungi?' }), (c) => c.mana(c.i('k') === 1 ? 'GG' : 'BB'));

// ————— Nomi scelti entrando —————

riga('As ~ enters, choose a noncreature, nonland card name.', (s) => { s.chooseName21 = 'noncreature nonland'; });
E('Choose a land card name.', (c) => askName(c, 'n', 'land'), (c) => { const n = gotName(c, 'n'); bag(c.src).name21 = n; c.log(`${c.name()} sceglie ${n}.`); });
riga('Lands with the chosen name have "{T}: Add {C}."', (s) => { x11(s).terre31 = 'hamlet'; });
riga('As ~ enters, choose a nonbasic land card name.', (s) => { s.chooseName21 = 'land nonbasic'; });
riga('Lands your opponents control with the chosen name lose all land types and abilities, and they gain "{T}: Add one mana of any color."', (s) => { x11(s).terre31 = 'moon'; });
{ const via = ACT30.leave; ACT30.leave = (state, x) => { if (x.attachedTo !== undefined) bag(x.obj).host31 = x.attachedTo; via?.(state, x); }; }
const giro = ACT30.event;
ACT30.event = (state, ev) => {
  giro?.(state, ev);
  if (ev.e !== 't:sba') return;
  const fonti = state.battlefield.filter((w) => !w.obj.faceDown && !w.obj.token && !!scriptFor(w.obj.card).x11?.terre31 && !!w.obj.x11?.name21);
  const fatti = (st11(state).terre31 ??= []) as { id: number; src: number }[];
  if (!fonti.length && !fatti.length) return;
  let ch = false;
  for (const f of [...fatti]) if (!fonti.some((w) => w.obj.id === f.src) || !findPerm(state, f.id)) { fatti.splice(fatti.indexOf(f), 1); st11(state).mods29 = ((st11(state).mods29 ?? []) as { id: number; src: number }[]).filter((m) => !(m.id === f.id && m.src === f.src)) as never; ch = true; }
  for (const w of fonti) for (const x of state.battlefield) {
    const k = scriptFor(w.obj.card).x11!.terre31 as 'hamlet' | 'moon';
    if (!isLand(x.obj) || name1(x.obj) !== w.obj.x11!.name21 || (k === 'moon' && x.controller === w.controller) || fatti.some((f) => f.id === x.obj.id && f.src === w.obj.id)) continue;
    fatti.push({ id: x.obj.id, src: w.obj.id });
    become29(state, x, k === 'moon' ? { lose: true, types: ['Land'], dropSubs31: true, txt: ['{T}: Add one mana of any color'] } : { txt: ['{T}: Add {C}'] }, 'perm', w.controller, w.obj.id);
    ch = true;
  }
  if (ch) refreshAttachments(state);
};
L('Null Chamber|As ~ enters', `When ~ enters, ${P((c) => { c.v.p = c.opps[0]; askName(c, 'a', 'nonbasic'); askName(c, 'b', 'nonbasic', { p: c.v.p }); }, (c) => { const l = [gotName(c, 'a'), gotName(c, 'b')].filter(Boolean); c.log(`Non si possono giocare: ${l.join(', ')}.`); forbid(c, { names: l, land: true, until: 'game', src: c.src.id }); })}`);
L('Null Chamber|Spells with');
L('Booby Trap|As ~ enters', `When ~ enters, ${P((c) => c.who('p', c.opps, { bad: true, txt: 'quale avversario scegli?' }), (c) => { c.v.p = c.gotP('p')[0]; askName(c, 'n', '', { ai: [...new Set(c.lib('nonbasic', c.v.p).map(name1))] }); }, (c) => { const n = gotName(c, 'n'); c.log(`${c.src.card.name}: ${c.name(c.v.p)}, ${n}.`); when(c, { e: 'draw', who: c.v.p, many: true, until: 'game' }, TRAPPOLA); if (c.self) bag(c.self).trap31 = n; })}`);
L('Booby Trap|The chosen player reveals'); L('Booby Trap|When the chosen player');
const TRAPPOLA = D('trappola31', (c) => { const o = c.sub, p = data(c).p as number; if (!c.self || !o) return; c.reveal([o], p); if (name1(o) === c.self.x11?.trap31 && c.sac(c.self)) c.dmg(p, 10); });
A('Declaration of Naught|{U}', T31('spell', (t) => !!t.it && name1(t.it.source) === String(t.src?.x11?.name21 ?? t.self?.obj.x11?.name21 ?? '\0'), (c) => c.counter(tgIt(c))));
A('Mindreaver|{U}{U}', T31('spell', (t) => { const l = new Set((t.src?.x11?.exw30 as number[] | undefined) ?? []); return !!t.it && t.s.players.some((q) => q.exile.some((o) => l.has(o.id) && name1(o) === name1(t.it!.source))); }, (c) => c.counter(tgIt(c))));
L('Mindreaver|Heroic', `Whenever you cast a spell that targets ~, ${P(T('player', (c) => { exileWith(c, c.top(3, c.tp)); }))}`);
riga('Prevent all damage that would be dealt to you and permanents you control by sources with the chosen name.', (s) => { x11(s).gideonInt31 = true; });
ACT31.prevent = (state, src, t) => {
  const p = t.kind === 'player' ? t.id : t.kind === 'perm' ? findPerm(state, t.id)?.controller : undefined;
  if (p === undefined) return false;
  const w = state.battlefield.find((y) => y.controller === p && !y.obj.faceDown && !y.obj.token && !!scriptFor(y.obj.card).x11?.gideonInt31 && !!y.obj.x11?.name21 && y.obj.x11.name21 === name1(src));
  if (w) log(state, `${w.obj.card.name} previene il danno di ${name1(src)}.`, p);
  return !!w;
};

// ————— Protezioni —————

const prot = (c: Ctx, x: Permanent | undefined, ...ws: string[]) => c.mod(x, { txt: ws.map((w) => `Protection from ${w}`) }, 'eot');
const NCOL: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
A('Devoted Caretaker', T('permanent you control', (c) => prot(c, c.t, 'instants', 'sorceries')));
A('Samite Elder', T('permanent you control', (c) => { const l = colorsOf(c.t!.obj).map((k) => NCOL[k]); if (l.length) for (const x of c.creatures()) prot(c, x, ...l); }));
const fratelli = (c: Ctx) => { const h = c.obj(Number(c.src.x11?.host31 ?? -1)) ?? c.host?.obj; const x = h && c.perm(h.id); return x ? c.perms('creature').filter((y) => y === x || kin(x.obj, y.obj)) : []; };
A('Crown of Awe|Sacrifice', (c) => { for (const x of fratelli(c)) prot(c, x, 'black', 'red'); });
A('Crown of Suspicion|Sacrifice', (c) => { for (const x of fratelli(c)) c.pump(x, 2, -1); });
A('Cephalid Snitch', T('creature', (c) => c.mod(c.t, { rm31: ['protection from black'] }, 'eot')));
A("Jodah's Avenger", (c) => { c.pump(c.self, -1, -1); c.opt('k', ['doppio attacco', 'protezione dal rosso', 'cautela', 'ombra'], { txt: 'quale abilità?' }); }, (c) => { const i = c.i('k'); if (i === 1) prot(c, c.self, 'red'); else c.pump(c.self, 0, 0, ['double strike', '', 'vigilance', 'shadow'][Math.max(0, i)]); });
const scelto = (c: { src: CardObject | undefined; self: Permanent | undefined }): PlayerId | undefined => (c.src?.x11?.oppS31 ?? c.self?.x11?.oppS31) as PlayerId | undefined;
for (const n of ['Guardian Archon', 'Emissary of Grudges']) L(`${n}|As ~ enters`, `When ~ enters, ${P((c) => c.who('p', c.opps, { bad: true, txt: 'scegli in segreto un avversario.' }), (c) => { bag(c.src).oppS31 = c.gotP('p')[0]; })}`);
A('Guardian Archon|Reveal', T('permanent you control', (c) => { const p = scelto(c); if (p === undefined) return; c.log(`Il giocatore scelto è ${c.name(p)}.`); ((st11(c.s).protP31 ??= []) as object[]).push({ from: p, me: c.me, id: c.t!.obj.id, t: c.s.turn }); }));
interface PP { from: PlayerId; me: PlayerId; id: number; t: number }
const pp = (state: GameState) => ((st11(state).protP31 ?? []) as PP[]).filter((x) => x.t === state.turn);
{ const was = ACT31.prevent; ACT31.prevent = (state, src, t) => { if (was?.(state, src, t)) return true; const l = pp(state); if (!l.length) return false; const own = findPerm(state, src.id)?.controller ?? state.stack.find((i) => i.source.id === src.id)?.controller ?? src.owner; return l.some((x) => x.from === own && (t.kind === 'player' ? t.id === x.me : t.id === x.id)); }; }
{ const was = ACT31.noBlock; ACT31.noBlock = (state, b, a) => !!was?.(state, b, a) || pp(state).some((x) => x.id === a.obj.id && b.controller === x.from); }
A('Emissary of Grudges|Reveal', T31('ability', (t) => { const it = t.it; return !!it && it.controller === scelto(t) && !!it.targets?.some((y) => (y.kind === 'player' ? y.id === t.me : y.kind === 'perm' && findPerm(t.s, y.id)?.controller === t.me)); }, (c) => { c.v.k = tgIt(c)?.id; }), ...cambia((c) => c.s.stack.find((i) => i.id === c.v.k)));
