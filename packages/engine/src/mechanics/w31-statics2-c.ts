/** Ondata 31, area statics2: terza parte della lista. */
import { vita32 } from './registry.ts';
import { cur29, extraCost29, filterFrom, grantOk19, type Keyword, parseEffects, scriptFor, with31 } from '../abilities.ts';
import { bag, castSpec16, cmcOf, colorsOf, craftDo21, craftMats21, creaturesOf, findPerm, gate9Open, hasSubtype, isCreature, isLand, isType, log, nm, opponents, permSpec18, permValue0, power, pushStack, refreshAttachments, resolveEffects, st11, toughness, typeLine } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { ownCard } from './become-copy.ts';
import { fight } from './damage.ts';
import { LISTEN30, log28 } from './turn-log.ts';
import { attack29 } from './w29-triggers-lib.ts';
import { become29 } from './w29-activated-become.ts';
import { lastTurn30 } from './w30-statics-lib.ts';
import { defineCleared31, defineCond, defineCost, defineEffect, defineFilter, defineFirstLine } from './w31-reg-statics.ts';
import { compile } from './w30-trigother-lib.ts';
import { type Add, ask312, B0, chap, ctx, exw, G, H, type HC, headTrig, hook, howMany, type Hook, K, kin, L, N, onAsk, onAttack, R, S, T, trig, x30 } from './w31-statics2-lib.ts';

const X = (s: { x11?: Record<string, unknown> }) => (s.x11 ??= {}) as Record<string, unknown>;
const host = (h: HC) => (h.w.attachedTo === undefined ? undefined : findPerm(h.s, h.w.attachedTo));
/** Un'Aura o un Equipaggiamento: effetto continuo su chi lo porta. */
const onHost = (k: string, f: (h: HC, x: Permanent, add: Add) => void, more: Hook = {}) => H(k, { on: (h, add) => { const x = host(h); if (x) f(h, x, add); }, ...more });
const kw = (...ks: Keyword[]) => ({ ...B0, keywords: ks });
const g = (...t: string[]) => ({ ...B0, grant19: t });
type C = ReturnType<typeof ctx>;
const act = (script: { activated: unknown[] }, text: string, mana: string, effects: unknown[] | undefined, x: object = {}): boolean => { if (!effects) return false; script.activated.push({ text, mana, tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: false, effects, ...x }); return true; };

// ————— vincoli, Aure, Equipaggiamenti —————
R('Bound in Gold|Enchanted permanent', "Enchanted permanent can't attack.", "Enchanted permanent can't block.", "Enchanted permanent can't crew Vehicles.", "Enchanted permanent's activated abilities can't be activated unless they're mana abilities.");
R('Serra Bestiary|Enchanted creature', "Enchanted creature can't attack.", "Enchanted creature can't block.", "Enchanted creature's activated abilities with {T} in their costs can't be activated.");
H('Elvish Refueler|During your turn', { refuel: true });
defineFilter<{ k: 'c' }>({ id: 'nocmd31', read: (f) => (/^noncommander creature\b/.test(f) ? { rest: f.replace('noncommander ', ''), r: { k: 'c' } } : undefined), ok: ({ perm }) => !perm.obj.isCommander });
defineFilter<{ k: 't' }>({ id: 'tapcast31', read: (f) => (f === 'creature tapped as you cast' ? { rest: 'creature', r: { k: 't' } } : undefined), ok: ({ state, perm, source }) => perm.tapped || (!!source && findPerm(state, source.id)?.attachedTo === perm.obj.id) });
L("Enthralling Hold|You can't choose", (script) => { const f = with31(() => filterFrom('creature tapped as you cast')); if (!f) return false; script.enchant = f; return true; });
onHost('Become the Pilot|Enchanted creature gets', (h, x, add) => { const a = h.s.attacks.find((y) => y.attacker === x.obj.id); add(x.obj.id, { ...B0, power: 2, toughness: 2, ...(a && a.defender !== x.obj.owner && { grant19: ["~ can't be blocked"] }) }); });
H('Midnight Oil|Your maximum hand size', { maxHand: (h: HC) => h.w.named?.hour ?? 0 });
const BASIC = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
H('Magnigoth Treefolk|For each basic land type', { on: (h, add) => { const ts = BASIC.filter((t) => h.c.mine(t).length); if (ts.length) add(h.w.obj.id, kw(...ts.map((t) => `${t.toLowerCase()}walk` as Keyword))); } });
L('Kheru Mind-Eater|You may look at', (script) => x30(script, 'exw29', { land: '', sp: '' }));
G('Whenever ~ deals combat damage to a player, you may cast an artifact, instant, or sorcery spell from among cards exiled with ~ without paying its mana cost', { h: 'Whenever ~ deals combat damage to a player' }, (c) => { const ids = (c.src.x11?.escL312 ?? []) as number[]; c.card('v', c.pl().exile.filter((o) => ids.includes(o.id) && ['Artifact', 'Instant', 'Sorcery'].some((t) => isType(o, t))), { txt: 'quale magia lanci gratis?' }); }, (c) => { for (const o of c.gotC('v')) c.free(o); });
H('Skyway Robber|~ escapes with', { on: (h, add) => { if (h.w.obj.x11?.esc27) add(h.w.obj.id, g('Whenever ~ deals combat damage to a player, you may cast an artifact, instant, or sorcery spell from among cards exiled with ~ without paying its mana cost')); } });
H('Wonder Man, Hollywood Hero|Each power-up', { powerUp: true });
L('Enduring Renewal|Play with your hand revealed', () => true);
defineFirstLine((script, line) => {
  const m = /^((?:I|II|III|IV|V|VI)(?:, (?:I|II|III|IV|V|VI))*) — Choose one —\s*•([\s\S]+)$/.exec(line);
  if (!m) return false;
  const modes = m[2].split(/\s*•\s*/).map((t) => parseEffects(t.trim()));
  if (modes.length < 2 || modes.some((e) => !e?.length)) return false;
  const ns = m[1].split(', ').map((r) => ['I', 'II', 'III', 'IV', 'V', 'VI'].indexOf(r) + 1);
  for (const chapter of ns) script.triggers.push({ event: 'chapter', chapter, effects: [], text: line, supported: true, modal: { modes: modes as never, choices: modes.map((_x, i) => [i]) } });
  script.sagaFinal = Math.max(script.sagaFinal ?? 0, ...ns);
  return true;
});
H('Tsagan, Raider Warlord|~ has deathtouch', { on: (h, add) => { if (Number(h.s.players[h.me].speed ?? 0) < 4) return; add(h.w.obj.id, kw('deathtouch')); for (const x of creaturesOf(h.s, h.me)) if (x !== h.w) add(x.obj.id, kw('first strike')); } });
S('you may fateseal 1.', (c) => c.who('o', c.opps, { bad: true, min: 0, txt: 'di quale avversario guardi la prima carta del grimorio?' }), (c) => { const [p] = c.gotP('o'); if (p === undefined || !c.top(1, p).length) { c.stop(); return; } c.v.p = p; const [o] = c.top(1, p); c.yes('b', `${c.name(p)}: ${o.card.name}. La metti in fondo?`, { ai: !isLand(o) }); }, (c) => { if (c.y('b')) c.put(c.top(1, c.v.p)[0], 'bottom'); });
L("Hedonist's Trove|You may play lands", (script) => x30(script, 'exw29', { land: '' }));
L("Hedonist's Trove|You may cast spells", (script) => x30(script, 'exw29', { sp: '', once: 'turn' }));
L('Isu the Abominable|You may play snow', (script) => x30(script, 'top29', { land: 'snow', sp: 'snow' }));
R('Ivorytusk Fortress|Untap each', "Untap each creature with a +1/+1 counter on it you control during each other player's untap step.");
H('Tazri, Stalwart Survivor|Each creature you control', { on: (h, add) => { for (const x of creaturesOf(h.s, h.me)) { if (x.obj.token || !scriptFor((x.obj.x11?.g19 as { base?: never } | undefined)?.base ?? x.obj.card).activated.length) continue; const cs = colorsOf(x.obj); if (cs.length) add(x.obj.id, g(`{T}: Add ${cs.map((k) => `{${k}}`).join(cs.length > 2 ? ', ' : ' or ').replace(/, ([^,]+)$/, ', or $1')}. Spend this mana only to activate an ability of a creature`)); } } });
S("Mill five cards. Put all creature cards with activated abilities that aren't mana abilities from among the milled cards into your hand.", (c) => { const l = c.mill(5); for (const o of l) if (isCreature(o) && scriptFor(o.card).activated.length) c.put(o, 'hand'); });
H('Kentaro, the Smiling Cat|You may pay {X}', { cost: (h, o, cost) => { if (o.owner === h.me && hasSubtype(o, 'Samurai')) { cost.generic += cost.pips.length; cost.pips = []; } } });
L('Patron of the Nezumi|Whenever', (script, line) => headTrig(script, line, 'nezumi312', { e: 'die', ok: (h) => h.ev.to === undefined && !h.ev.token && (h.ev.ow ?? h.ev.p) !== h.me }, [(c) => { const p = c.sub?.owner ?? c.p; if (p !== c.me) c.lose(1, p); }]));
G('Whenever ~ attacks, draw X cards, then you may put up to X land cards from your hand onto the battlefield tapped, where X is the number of other creatures you control with a Communicator attached to them', { h: 'Whenever ~ attacks' }, (c) => { const n = comm(c); c.v.n = n; if (!n) { c.stop(); return; } c.draw(n); }, (c) => c.card('l', c.pl().hand.filter(isLand), { max: c.v.n, txt: 'quali terre metti sul campo TAPpate?' }), (c) => { for (const o of c.gotC('l')) c.bf(o, c.me, { tapped: true }); });
const comm = (c: C) => c.mine('creature').filter((x) => x.obj.id !== c.src.id && c.perms('Communicator').some((a) => a.attachedTo === x.obj.id)).length;
G("Whenever ~ attacks, if you control another creature with a Communicator attached to it, ~ can't be blocked this turn", { h: 'Whenever ~ attacks' }, (c) => { if (comm(c) && c.self) c.do("Target creature can't be blocked this turn", { on: [c.self] }); });
chap('The Curse of Fenric|II —', [2], T('nontoken creature', (c) => { const x = c.t; if (!x) return; const o = ownCard(x.obj); become29(c.s, x, { cp: { ...o, id: `${o.id}:fenric`, name: 'Fenric', typeLine: 'Legendary Creature — Horror', oracleText: '', power: '6', toughness: '6', keywords: [], faces: undefined, layout: 'normal' } } as never, 'perm', c.me, c.src.id); c.log(`${o.name} diventa Fenric, un Orrore leggendario 6/6.`); c.refresh(); }));
chap('The Curse of Fenric|III —', [3], T('Mutant creature', (c) => { c.v.m = c.t?.obj.id; c.pick('f', c.perms('creature').filter((x) => x.obj.card.name === 'Fenric' && x !== c.t), { bad: true, txt: 'con quale Fenric combatte?' }); }), (c) => { const a = c.perm(c.v.m), [b] = c.got('f'); if (a && b) fight(c.s, c.me, a, b); });
H("Ulamog's Despoiler|As ~ enters", { enter: (h, x, self) => { if (!self) return; const l = h.s.players.filter((p) => p.id !== h.me).flatMap((p) => p.exile); if (l.length >= 2) ask312(h.s, h.me, x.obj, 'despo', l.map((o) => o.card.name), { ids: l.map((o) => o.id), min: 0, max: 2, ai: [0, 1], txt: 'quali due carte esiliate metti nei cimiteri (due, o nessuna)?' }); } });
onAsk('despo', ({ state, x, player, src, picks, ids }) => { if (picks.length !== 2) return; const c = ctx(state, player, src); for (const i of picks) c.put(c.obj(ids[i]), 'graveyard'); c.ctr(x, '+1/+1', 4); });
defineCost<{ k: 1 }>({
  id: 'unatt31',
  read: (p) => (p === 'Unattach its Equipment' ? { k: 1 } : undefined),
  ok: ({ state, perm }) => state.battlefield.some((a) => a.attachedTo === perm.obj.id && /Unattach /.test(a.obj.card.oracleText)),
  pay: ({ state, perm }) => { const a = state.battlefield.find((y) => y.attachedTo === perm.obj.id && /Unattach /.test(y.obj.card.oracleText)); if (a) { a.attachedTo = undefined; log(state, `${nm(state, a.obj)} si stacca.`, a.controller); refreshAttachments(state); } },
});
const peek = { enter: (h: HC, x: Permanent) => { if (!h.s.players[h.me].isHuman) return; for (const y of x === h.w ? h.s.battlefield : [x]) if (y.obj.faceDown && y.controller !== h.me) h.c.log(`Guardi la creatura a faccia in giù di ${h.c.name(y.controller)}: è ${(y.obj.front ?? y.obj.card).name}.`); } };
H('Keeper of the Lens|You may look at', peek);
L('Lens of Clarity|You may look at', (script, line) => { void line; return x30(script, 'h312', { k: 'Keeper of the Lens|You may look at' }); });
onHost("Warmonger's Chariot|As long as equipped", (_h, x, add) => { if (scriptFor(x.obj.card).keywords.has('defender') || x.bonus?.keywords?.includes('defender')) add(x.obj.id, g("~ can attack as though it didn't have defender")); });
H('Food Fight|Artifacts you control have', { on: (h, add) => { for (const x of h.c.mine('artifact')) add(x.obj.id, g('{2}, Sacrifice ~: Food Fight deals its damage to any target')); } });
S('Food Fight deals its damage to any target.', T('any', (c) => c.dmg(c.t ?? c.tp, 1 + c.mine().filter((x) => x.obj.card.name === 'Food Fight').length)));
L('Fugitive Codebreaker|Disguise', (script) => { if (script.morph) return false; script.morph = { mana: '{5}{R}', disguise: true } as never; X(script).upLess312 = true; return true; });
L('Jade Seedstones|Craft', (script, line) => act(script, line, '{5}{G}{G}', [{ kind: 'c9', id: 'craft21', s: 'creature', n: 0 }], { sorcery: true, requires10: 'g18:craft21:creature' }));
L('Visage of Dread|Craft', (script, line) => act(script, line, '{5}{B}', compile('craft2x312', [(c) => { const l = craftMats21(c.s, c.me, c.src, 'creature'); if (l.length < 2) { c.stop(); return; } c.card('m', l, { min: 2, max: 2, bad: true, txt: 'quali due creature esili (campo o cimitero)?' }); }, (c) => craftDo21(c.s, c.me, c.src, c.f.a.m.id)]), { sorcery: true, requires10: 'g18:craft21:creature' }));
onHost('Snow Devil|As long as enchanted', (h, x, add) => { if (h.s.blocks.some((b) => b.blocker === x.obj.id) && h.c.mine('snow land').length) add(x.obj.id, kw('first strike')); });
L('Snow Devil|Enchanted creature has first strike', (script) => x30(script, 'h312', { k: 'Snow Devil|As long as enchanted' }));
R('Indrik Umbra|Enchanted creature gets', 'Enchanted creature gets +4/+4 and has first strike.', 'All creatures able to block enchanted creature do so.');
H('Bludgeon Brawl|Each noncreature', { on: (h, add) => { for (const x of h.s.battlefield) { const c = ownCard(x.obj); if (!isType(x.obj, 'Artifact') || isCreature(x.obj) || (!x.obj.token && /\bEquipment\b/.test(c.typeLine.split(' // ')[0]))) continue; const n = cmcOf(x.obj); add(x.obj.id, { ...g(`Equipped creature gets +${n}/+0`, `Equip {${n}}`), m29: [{ add: ['Equipment'] }] } as never); } } });
L('Kodama of the Center Tree|~ has soulshift', (script, line) => trig(script, line, 'dies', 'kodama312', [(c) => { const n = c.mine('Spirit').length; c.card('v', c.pl().graveyard.filter((o) => hasSubtype(o, 'Spirit') && cmcOf(o) <= n && o.id !== c.src.id), { txt: `quale Spirito (valore di mana ${n} o meno) riprendi in mano?` }); }, (c) => { for (const o of c.gotC('v')) c.put(o, 'hand'); }]));
H("Loot, the Anomaly|If ~'s power is negative", { posPow: true });
L('Arcanum Wings|Aura swap', (script, line) => act(script, line, '{2}{U}', compile('swap312', [(c) => { if (c.self?.attachedTo === undefined) { c.stop(); return; } c.card('v', c.pl().hand.filter((o) => castSpec16(o, 'Aura') && /^Enchant (?:creature|permanent)/m.test(o.card.oracleText)), { txt: 'quale Aura della mano scambi con questa?' }); }, (c) => { const [o] = c.gotC('v'); const w = c.self, h = w?.attachedTo; if (!o || !w || h === undefined) return; const x = c.bf(o, c.me); if (x) { x.attachedTo = h; c.bounce(w); c.refresh(); } }])));
chap("Chainer's Torment|III —", [3], (c) => { const n = Math.ceil(Math.max(0, c.pl().life) / 2); for (const x of c.born(() => c.do('Create an X/X black Nightmare Horror creature token', { x: n }))) c.dmg(c.me, n, x); });
H('Advancing the Spirit|You may pay {0}', { act: (h: HC, x: Permanent, ab: { powerUp17?: boolean }, c: { generic: number; pips: unknown[] }) => { if (ab.powerUp17 && x.controller === h.me && h.s.active === h.me && st11(h.s)[`pwr312:${h.me}`] !== h.s.turn) { c.generic = 0; c.pips.length = 0; } } });
H('Idris, Soul of the TARDIS|~ has all activated', { on: (h, add) => { const o = exw(h).at(-1); if (!o) return; const n = cmcOf(o); const t = (o.card.faces?.[0]?.oracleText ?? o.card.oracleText).replace(/\([^)]*\)/g, '').split('\n').map((l) => l.trim().replaceAll(o.card.faces?.[0]?.name ?? o.card.name, '~').replace(/\bthis artifact\b/gi, '~').replace(/\.$/, '')).filter((l) => /^(?:When|Whenever|At )/.test(l) || /^[^".]*: /.test(l)).filter((l) => grantOk19(l)); add(h.w.obj.id, { ...B0, power: n, toughness: n, ...(t.length && { grant19: t }) }); } });
L('Harmonious Emergence|If enchanted land', (script) => { script.umbra = true; X(script).harm312 = true; return true; });
H('Tyrannical Pitlord|The chosen creature', { on: (h, add) => { const x = h.w.x11?.cr30 === undefined ? undefined : findPerm(h.s, Number(h.w.x11.cr30)); if (x) add(x.obj.id, { ...B0, power: 3, toughness: 3, keywords: ['flying'] }); } });
H('Land Equilibrium|If an opponent', { enter: (h, x) => { if (x.controller === h.me || !isLand(x.obj)) return; const n = (p: PlayerId) => h.s.battlefield.filter((y) => y.controller === p && isLand(y.obj)).length; if (n(x.controller) - 1 < n(h.me)) return; const ls = h.s.battlefield.filter((y) => y.controller === x.controller && isLand(y.obj)).sort((a, b) => permValue0(a) - permValue0(b)); ask312(h.s, x.controller, h.w.obj, 'equil', ls.map((y) => y.obj.card.name), { ids: ls.map((y) => y.obj.id), txt: 'quale terra sacrifichi?' }); } });
onAsk('equil', ({ state, player, src, picks, ids }) => { ctx(state, player, src).sac(findPerm(state, ids[picks[0] ?? 0])); });
H('Kira Nerys, Firebrand|If a creature you control', { enter: (h, x) => { if (x.controller !== h.me || !isCreature(x.obj) || !h.s.attacks.some((a) => { const y = findPerm(h.s, a.attacker); return y && y.controller === h.me; })) return; x.tapped = true; attack29(h.s, h.me, h.w.obj, x); } });
K('Kira Nerys, Firebrand|Whenever another', (c) => c.pump(c.subP, 1, 1));
H('Steel Exemplar|~ enters with two', { pre: (_h, x, self) => { if (self && new Set([...String(x.obj.x11?.castOn30 !== undefined ? x.obj.x11.sc23 ?? '' : '')].filter((k) => 'WUBRG'.includes(k))).size < 2) x.counters = (x.counters ?? 0) + 2; } });
H('Favor of the Mighty|Each creature with', { on: (h, add) => { const xs = h.s.battlefield.filter((x) => isCreature(x.obj)); const m = Math.max(...xs.map((x) => cmcOf(x.obj))); for (const x of xs) if (cmcOf(x.obj) === m) add(x.obj.id, g(...['white', 'blue', 'black', 'red', 'green'].map((k) => `Protection from ${k}`))); } });
H('Spark Rupture|Each planeswalker', { on: (h, add) => { for (const x of h.s.battlefield) { const n = x.loyalty ?? 0; if (n <= 0 || !/\bPlaneswalker\b/.test(ownCard(x.obj).typeLine.split(' // ')[0])) continue; add(x.obj.id, { ...B0, m29: [{ lose: true, types: ['creature'], subs: [] }] } as never); bag(x).base21 = { p: n, t: n } as never; } } });
G('At the beginning of your end step, sacrifice ~ and attach ~ to a creature or land you control', (c) => { const a = c.s.battlefield.find((y) => y.attachedTo === c.src.id && y.obj.card.name === 'Nettlevine Blight'); if (!a || !c.self) { c.stop(); return; } c.v.a = a.obj.id; c.pick('h', c.mine('creature or land').filter((y) => y.obj.id !== c.src.id), { ai: [0], bad: true, txt: 'a quale tua creatura o terra passa Nettlevine Blight?' }); }, (c) => { const a = c.perm(c.v.a), [y] = c.got('h'); if (a && y) a.attachedTo = y.obj.id; c.sac(c.self); c.refresh(); });
H("Bewitching Leechcraft|Enchanted creature has", { untap: (h: HC, p: PlayerId, out: Set<Permanent>) => { const x = host(h); if (!x || x.controller !== p || !x.tapped || out.has(x)) return; if ((x.counters ?? 0) > 0) { x.counters!--; h.c.log(`${nm(h.s, x.obj)} perde un segnalino +1/+1 per STAPparsi.`, p); } else out.add(x); } });
L("Pharika's Spawn|~ escapes with", (script, line) => { X(script).escCtr20 = 2; return trig(script, line, 'etb', 'spawn312', [(c) => { if (!c.src.x11?.esc27) { c.stop(); return; } for (const p of c.opps) c.pick(`s${p}`, c.perms('creature', p).filter((x) => !hasSubtype(x.obj, 'Gorgon')).sort((a, b) => permValue0(a) - permValue0(b)), { p, bad: true, txt: 'quale creatura non Gorgone sacrifichi?' }); }, (c) => { for (const p of c.opps) for (const x of c.got(`s${p}`)) c.sac(x); }]); });
const spent = (o: CardObject, k: string) => Math.floor([...String(o.x11?.castOn30 !== undefined ? o.x11.sc23 ?? '' : '')].filter((y) => y === k).length / 2);
H('Clay Champion|~ enters with three', { pre: (_h, x, self) => { if (self) x.counters = (x.counters ?? 0) + 3 * spent(x.obj, 'G'); } });
K('Clay Champion|When ~ enters', (c) => c.pick('t', c.mine('creature').filter((x) => x !== c.self), { min: 0, max: 2, txt: 'quali altre tue creature (fino a due)?' }), (c) => { for (const x of c.got('t')) c.ctr(x, '+1/+1', spent(c.src, 'W')); });
H('Rescuer Sphinx|As ~ enters', { enter: (h, x, self) => { if (!self) return; const l = h.s.battlefield.filter((y) => y !== x && y.controller === h.me && !isLand(y.obj)).sort((a, b) => permValue0(a) - permValue0(b)); ask312(h.s, h.me, x.obj, 'sphinx', l.map((y) => nm(h.s, y.obj)), { ids: l.map((y) => y.obj.id), min: 0, ai: l[0] && cmcOf(l[0].obj) <= 1 && !l[0].obj.token && !l[0].obj.isToken ? [0] : [], txt: 'quale permanente non terra riprendi in mano (per un segnalino +1/+1)?' }); } });
onAsk('sphinx', ({ state, player, src, x, picks, ids }) => { const y = picks.length ? findPerm(state, ids[picks[0]]) : undefined; if (y) { const c = ctx(state, player, src); c.bounce(y); c.ctr(x, '+1/+1'); } });
onHost('Burden of Proof|Enchanted creature gets', (h, x, add) => { if (x.controller === h.me && hasSubtype(x.obj, 'Detective')) add(x.obj.id, { ...B0, power: 2, toughness: 2 }); else { bag(x).base21 = { p: 1, t: 1 } as never; add(x.obj.id, g("~ can't block Detectives")); } });
onHost("Mishra's Domination|As long as you control", (h, x, add) => add(x.obj.id, x.controller === h.me ? { ...B0, power: 2, toughness: 2 } : g("~ can't block")));
L('Primitive Etchings|Reveal the first card', (script, line) => headTrig(script, line, 'etch312', { e: 'draw', who: 'you', nth: 1, ok: (h) => !!h.o && isCreature(h.o) }, [(c) => { if (c.sub) c.reveal([c.sub]); c.draw(); }]));
defineFilter<{ n: number }>({ id: 'tough31', read: (f) => { const m = /^creature you control with toughness (\d) or greater$/.exec(f); return m ? { rest: 'creature you control', r: { n: Number(m[1]) } } : undefined; }, ok: ({ perm, r }) => toughness(perm) >= r.n });
L('Gate Smasher|~ can be attached only', () => true);
L('Gate Smasher|Equip {3}', (script, line) => { const f = with31(() => filterFrom('creature you control with toughness 4 or greater')); return !!f && act(script, line, '{3}', [{ kind: 'attach', target: f }], { sorcery: true }); });
L('Gate Smasher|Equipped creature gets', (script) => x30(script, 'h312', { k: 'smash312' }));
defineCleared31("Warmonger's Chariot");
hook('smash312', { on: (h, add) => { const x = host(h); if (!x) return; if (toughness(x) < 4) { h.w.attachedTo = undefined; return; } add(x.obj.id, { ...B0, power: 3, keywords: ['trample'] }); } });
// Infestare.
L('Cry of Contrition¦Benediction of Moons¦Seize the Soul|Haunt', (script) => { script.spellEffects.push({ kind: 'c9', id: 'haunt312' } as never); return true; });
L('Cry of Contrition¦Benediction of Moons¦Seize the Soul|When the creature ~ haunts dies, ', (script, line) => { const t = line.replace(/^When the creature ~ haunts dies, /, ''); const s = t.charAt(0).toUpperCase() + t.slice(1); if (!parseEffects(s)) return false; X(script).haunt312 = s; return true; });
defineEffect({
  id: 'haunt312',
  resolve: ({ state, player, source, item }) => {
    if (item?.copy || source.isToken) return true;
    const xs = state.battlefield.filter((x) => isCreature(x.obj)).sort((a, b) => toughness(a) - toughness(b) || permValue0(a) - permValue0(b));
    if (!xs.length) return true;
    bag(source).exSelf20 = state.turn;
    ask312(state, player, source, 'haunt', xs.map((x) => `${nm(state, x.obj)} (${state.players[x.controller].name})`), { ids: xs.map((x) => x.obj.id), txt: 'quale creatura infesta?' });
    return true;
  },
});
onAsk('haunt', ({ state, player, src, picks, ids }) => { ((st11(state).haunts312 ??= [] as never) as unknown as object[]).push({ o: src, id: ids[picks[0] ?? 0], p: player }); log(state, `${src.card.name} infesta ${findPerm(state, ids[picks[0] ?? 0])?.obj.card.name ?? 'una creatura'}.`, player); });
LISTEN30.push((state, ev) => {
  const l = st11(state).haunts312 as unknown as { o: CardObject; id: number; p: PlayerId }[] | undefined;
  if (!l?.length || ev.e !== 'die') return;
  for (const r of l.filter((y) => y.id === ev.o)) { const t = String(scriptFor(r.o.card).x11?.haunt312 ?? ''); const e = with31(() => parseEffects(t)); if (e) pushStack(state, { id: state.nextId++, kind: 'trigger', source: r.o, controller: r.p, effects: e, text: `${r.o.card.name} (infestare): ${t}` }); }
  st11(state).haunts312 = l.filter((y) => y.id !== ev.o) as never;
});
H('Rootwater Shaman|You may cast Aura', { flash: (_h, o) => /^Enchant creature\b/m.test(o.card.oracleText) && castSpec16(o, 'Aura') });
L('Quantum Reduction|Teamwork', (script) => { script.kicker = '{0}'; X(script).teamwork15 = 2; return true; });
H('Quantum Reduction|You may cast', { selfFlash: (s, p) => s.players[p].isHuman && creaturesOf(s, p).filter((x) => !x.tapped).reduce((n, x) => n + Math.max(0, power(x)), 0) >= 2, onlyKicked: true });
H('Coalition Flag¦Coalition Honor Guard|While an opponent', { flag: true });
// Passare attraverso terre di un certo tipo.
const walk = (k: string, sp: string, eq = false) => H(k, { noBlock: (h: HC, b: Permanent, a: Permanent) => (eq ? h.w.attachedTo === a.obj.id : h.w === a) && h.s.battlefield.some((x) => x.controller === b.controller && isLand(x.obj) && permSpec18(x, sp)) });
walk('Zombie Musher|Snow landwalk', 'snow land');
walk('Desert Nomads|Desertwalk', 'Desert');
walk('Legions of Lim-Dûl|Snow swampwalk', 'snow Swamp');
walk('Rime Dryad|Snow forestwalk', 'snow Forest');
walk('Vectis Gloves|Equipped creature gets', 'artifact land', true);
L('Vectis Gloves|Equipped creature gets', (script) => x30(script, 'h312', { k: 'vectis312' }));
hook('vectis312', { on: (h, add) => { const x = host(h); if (x) add(x.obj.id, { ...B0, power: 2 }); } });
H('Graxiplon|~ can\'t be blocked unless', { noBlock: (h: HC, b: Permanent, a: Permanent) => { if (h.w !== a) return false; const xs = creaturesOf(h.s, b.controller).map((x) => x.obj); return !xs.some((o) => xs.filter((y) => y === o || kin(o, y)).length >= 3); } });
R('Expedition Lookout|As long as', "As long as an opponent has eight or more cards in their graveyard, ~ can attack as though it didn't have defender.", "As long as an opponent has eight or more cards in their graveyard, ~ can't be blocked.");
L('Skyshroud Cutter|If you control a Forest', (script) => { if (script.alt10) return false; script.alt10 = { kind: 'alt', mana: '', cond: 'g23:ctrl18:1:Forest' } as never; X(script).regala30 = 'tutti:5'; return true; });
const guarded = (h: HC, x: Permanent) => !h.w.tapped && x.controller === h.me && isType(x.obj, 'Artifact') && !isCreature(x.obj);
H('Guardian Beast|As long as ~ is untapped', { on: (h, add) => { for (const x of h.s.battlefield) if (guarded(h, x)) add(x.obj.id, kw('indestructible')); }, noSteal: guarded, noEnch: guarded });
defineFirstLine((script, line) => { const m = /^Eternalize—((?:\{[^}]+\})+), (.+)$/.exec(line.replace(/\.$/, '')); const e = m && extraCost29([m[2]]); if (!m || !e?.cost17 || script.graveReturn) return false; script.graveReturn = { cost: m[1], sorcery: true, eternalize11: true, pay28: e.cost17 }; return true; });
H('Illusionary Terrain|As ~ enters', { enter: (h, x, self) => { if (!self) return; const n = (t: string, me: boolean) => h.s.battlefield.filter((y) => (y.controller === h.me) === me && isType(y.obj, 'Basic') && hasSubtype(y.obj, t)).length; const a = [...BASIC].sort((p, q) => n(q, false) - n(p, false) - 2 * (n(q, true) - n(p, true))); ask312(h.s, h.me, x.obj, 'terr1', a, { txt: 'primo tipo di terra (quello che cambia)?' }); } });
onAsk('terr1', ({ state, player, src, x, picks, choice }) => { if (!x) return; const a = choice.options[picks[0] ?? 0]; bag(x).ter1 = a as never; const l = BASIC.filter((t) => t !== a); ask312(state, player, src, 'terr2', l, { txt: 'secondo tipo (quello che diventa)?' }); });
onAsk('terr2', ({ state, x, picks, choice }) => { if (x) { bag(x).ter2 = choice.options[picks[0] ?? 0] as never; refreshAttachments(state); } });
H('Illusionary Terrain|Basic lands of the first', { on: (h, add) => { const a = h.w.x11?.ter1 as string | undefined, b = h.w.x11?.ter2 as string | undefined; if (!a || !b) return; for (const x of h.s.battlefield) { const tl = x.obj.token ? '' : ownCard(x.obj).typeLine; if (isLand(x.obj) && /\bBasic\b/.test(tl) && new RegExp(`\\b${a}\\b`).test(tl)) add(x.obj.id, { ...B0, m29: [{ subs: [b], lose: true }] } as never); } } });
H('Tidewalker|~ enters with a time', { pre: (h, x, self) => { if (self) x.time = h.c.mine('Island').length; } });
L('Tidewalker|Vanishing', () => true);
H("Tidewalker|~'s power and toughness", { on: (h) => { const n = h.w.time ?? 0; bag(h.w).base21 = { p: n, t: n } as never; } });

// ————— ultime —————
H('Alms Beast|Creatures blocking', { on: (h, add) => { for (const b of h.s.blocks) { if (b.attacker === h.w.obj.id) add(b.blocker, kw('lifelink')); if (b.blocker === h.w.obj.id) add(b.attacker, kw('lifelink')); } } });
L('Imperiosaur|Spend only', (script) => { X(script).basics312 = true; return true; });
R('Carry Away|You control', 'You control enchanted permanent.');
G('At the beginning of your upkeep, sacrifice ~ unless you pay its mana cost', (c) => { const o = ownCard(c.src); c.pay('m', (o.faces?.[0]?.manaCost ?? o.manaCost).replace(/\{X\}/g, '') || '{0}', { txt: `per non sacrificare ${o.name}` }); }, (c) => { if (!c.paid('m')) c.sac(c.self); });
R('Marooned|Enchanted permanent', "Enchanted permanent doesn't untap during its controller's untap step.");
L("Volrath's Laboratory|As ~ enters", (script) => { script.chooseColor = true; script.chooseType = true; return true; });
S('Create a 2/2 creature token of the chosen color and type.', (c) => { const w = c.self; const t = w?.chosenType ?? 'Shapeshifter'; c.tokCard({ name: t, type: `Creature — ${t}`, p: 2, t: 2, colors: w?.chosenColor ?? '' }); });
H('Canker Abomination|As ~ enters', { enter: (h, x, self) => { if (!self) return; const n = (p: PlayerId) => creaturesOf(h.s, p).length; const ps = opponents(h.s, h.me).sort((a, b) => n(a.id) - n(b.id)); ask312(h.s, h.me, x.obj, 'canker', ps.map((p) => `${p.name} (${n(p.id)})`), { ids: ps.map((p) => p.id), txt: 'scegli un avversario: un segnalino -1/-1 per ogni sua creatura.' }); } });
onAsk('canker', ({ state, player, src, x, picks, ids }) => { ctx(state, player, src).ctr(x, '-1/-1', creaturesOf(state, ids[picks[0] ?? 0]).length); });
R('Chlorophant|As long as', 'At the beginning of your upkeep, if seven or more cards are in your graveyard, you may put a +1/+1 counter on ~.');
S('you may have it deal 3 damage to target Spirit creature.', T('Spirit creature', (c) => { c.v.t = c.t?.obj.id; c.yes('d', 'infliggi 3 danni allo Spirito bersaglio?', { ai: !!c.t && c.t.controller !== c.me }); }), (c) => { if (c.y('d')) c.dmg(c.perm(c.v.t), 3); });
H('Crown of Convergence|As long as the top card', { on: (h, add) => { const o = h.s.players[h.me].library[0]; if (!o || !isCreature(o)) return; const cs = colorsOf(o); for (const x of creaturesOf(h.s, h.me)) if (colorsOf(x.obj).some((k) => cs.includes(k))) add(x.obj.id, { ...B0, power: 1, toughness: 1 }); } });
S('Put the top card of your library on the bottom of your library.', (c) => { for (const o of c.top(1)) c.put(o, 'bottom'); });
onHost("Merseine|Enchanted creature doesn't", (h, x, add) => { if ((h.w.named?.net ?? 0) > 0) { const o = ownCard(x.obj); const m = (o.faces?.[0]?.manaCost ?? o.manaCost).replace(/\{X\}/g, '') || '{0}'; add(x.obj.id, { ...g(`${m}: Remove a net counter from Merseine`), noUntap: true } as never); } });
L("Merseine|Pay enchanted creature's", () => true);
const grantTo = (k: string, text: string, more: object = {}) => { hook(`gr312 ${k}`, { on: (h, add) => { const x = host(h); if (x) add(x.obj.id, { ...g(text), ...more }); } }); L(k, (script) => with31(() => grantOk19(text)) && x30(script, 'h312', { k: `gr312 ${k}` })); };
grantTo('Animal Friend|Enchanted creature has', 'Whenever ~ attacks, create a 1/1 green Squirrel creature token. Put a +1/+1 counter on that token for each Aura and Equipment attached to ~ other than ~');
grantTo('Heartseeker|Equipped creature gets', '{T}, Unattach its Equipment: Destroy target creature', { power: 2, toughness: 1 });
grantTo('Leonin Bola|Equipped creature has', '{T}, Unattach its Equipment: Tap target creature');
grantTo('Nettlevine Blight|Enchanted permanent has', 'At the beginning of your end step, sacrifice ~ and attach ~ to a creature or land you control');
H('Clash of Realities|Non-Spirit creatures', { on: (h, add) => { for (const x of h.s.battlefield) if (isCreature(x.obj) && !hasSubtype(x.obj, 'Spirit')) add(x.obj.id, g('When ~ enters, you may have it deal 3 damage to target Spirit creature')); } });
S('Remove a net counter from Merseine.', (c) => { const a = c.s.battlefield.find((y) => y.attachedTo === c.src.id && y.obj.card.name === 'Merseine'); c.unctr(a, 'net', 1); c.refresh(); });
H('Firestorm Phoenix|If ~ would die', { toHand: true });
H('Arsenal Thresher|As ~ enters', { enter: (h, x, self) => { if (!self) return; const l = h.s.players[h.me].hand.filter((o) => isType(o, 'Artifact')); ask312(h.s, h.me, x.obj, 'arsen', l.map((o) => o.card.name), { ids: l.map((o) => o.id), min: 0, max: l.length, ai: l.map((_o, i) => i), txt: 'quali carte artefatto riveli?' }); } });
onAsk('arsen', ({ state, player, src, x, picks, ids }) => { const c = ctx(state, player, src); c.reveal(picks.map((i) => c.obj(ids[i])).filter((o): o is CardObject => !!o)); c.ctr(x, '+1/+1', picks.length); });
L('Diregraf Escort|As long as ~ is paired', (script) => { X(script).pairBonus = JSON.stringify({ p: 0, t: 0, kws: [], g: ['Protection from Zombies'] }); return true; });
onAttack('batt', (state) => { for (const a of state.attacks) { const x = findPerm(state, a.attacker); if (!x) continue; bag(x).lastAtk312 = state.turn; const pw = a.planeswalker === undefined ? undefined : findPerm(state, a.planeswalker); if (pw && isType(pw.obj, 'Battle')) bag(x).batt312 = state.turn; } });
H('War Historian|As long as ~ attacked', { on: (h, add) => { if (h.w.x11?.batt312 === h.s.turn) add(h.w.obj.id, kw('indestructible')); } });
L('War Historian|~ has indestructible', (script) => x30(script, 'h312', { k: 'War Historian|As long as ~ attacked' }));
H('Tizerus Charger|~ escapes with', { enter: (h, x, self) => { if (self && x.obj.x11?.esc27) ask312(h.s, h.me, x.obj, 'tizer', ['+1/+1', 'volare'], { ai: [1], txt: 'quale segnalino?' }); } });
onAsk('tizer', ({ state, player, src, x, picks }) => { const c = ctx(state, player, src); if (picks[0] === 1) { c.ctr(x, 'flying'); if (x && !x.permKw?.includes('flying')) x.permKw = [...(x.permKw ?? []), 'flying']; refreshAttachments(state); } else c.ctr(x, '+1/+1'); });
H('Dracoplasm|As ~ enters', { enter: (h, x, self) => { if (!self) return; const l = creaturesOf(h.s, h.me).filter((y) => y !== x).sort((a, b) => permValue0(a) - permValue0(b)); const ai = l.map((y, i) => [y, i] as const).filter(([y]) => y.obj.token || y.obj.isToken).map(([, i]) => i); ask312(h.s, h.me, x.obj, 'draco', l.map((y) => nm(h.s, y.obj)), { ids: l.map((y) => y.obj.id), min: 0, max: l.length, ai: ai.length ? ai : l.length ? [0] : [], txt: 'quali creature sacrifichi?' }); }, on: (h) => { const d = h.w.x11?.draco312 as { p: number; t: number } | undefined; if (d) bag(h.w).base21 = { ...d } as never; } });
onAsk('draco', ({ state, player, src, x, picks, ids }) => { const c = ctx(state, player, src); let p = 0, t = 0; for (const i of picks) { const y = findPerm(state, ids[i]); if (!y) continue; p += Math.max(0, power(y)); t += Math.max(0, toughness(y)); c.sac(y); } if (x) { bag(x).draco312 = { p, t } as never; refreshAttachments(state); } });
H('Thick-Skinned Goblin|You may pay {0}', { echo0: true });
S("Counter target spell. That spell's controller reveals their hand, then discards each card with the same name as a card spliced onto that spell.", T('spell', (c) => { const it = c.target?.kind === 'stack' ? c.s.stack.find((i) => i.id === c.target!.id) : undefined; if (!it) return; const names = (it.source.x11?.spliced312 ?? []) as unknown as string[]; const p = it.controller; c.counter(it); c.reveal(c.pl(p).hand, p); for (const o of [...c.pl(p).hand]) if (names.includes(o.card.name)) c.discard(o, p); }));
H("Tangle Kelp|Enchanted creature doesn't", { untap: (h: HC, p: PlayerId, out: Set<Permanent>) => { const x = host(h); if (x && x.controller === p && x.x11?.lastAtk312 !== undefined && x.x11.lastAtk312 === lastTurn30(h.s, p)) out.add(x); } });
H('Nameless Race|As ~ enters', { enter: (h, x, self) => { if (!self) return; const n = opponents(h.s, h.me).reduce((s, p) => s + p.graveyard.filter((o) => colorsOf(o).includes('W')).length + h.s.battlefield.filter((y) => y.controller === p.id && !y.obj.token && !y.obj.isToken && colorsOf(y.obj).includes('W')).length, 0); const m = Math.min(n, h.s.players[h.me].life - 1); if (m <= 0) return; ask312(h.s, h.me, x.obj, 'race', Array.from({ length: m + 1 }, (_y, i) => String(i)), { ai: [Math.min(m, Math.floor(h.s.players[h.me].life / 4))], txt: 'quanti punti vita paghi?' }); } });
onAsk('race', ({ state, player, x, picks }) => { const n = picks[0] ?? 0; state.players[player].life -= n; vita32(state, player, n); if (x) { bag(x).race312 = n; refreshAttachments(state); } log(state, `${state.players[player].name} paga ${n} punti vita.`, player); });
H("Nameless Race|~'s power and toughness", { on: (h) => { const n = Number(h.w.x11?.race312 ?? 0); bag(h.w).base21 = { p: n, t: n } as never; } });
for (const [n, a, b] of [['Degavolver', 'Pay 3 life: Regenerate ~', 'first strike'], ['Rakavolver', 'Whenever ~ deals damage, you gain that much life', 'flying']] as const) {
  hook(`${n}1`, { pre: (_h, x, self) => { if (self && (Number(x.obj.x11?.kk22 ?? 0) & 1)) { x.counters = (x.counters ?? 0) + 2; x.permKw = [...(x.permKw ?? []), `g19:${a}` as never]; } } });
  hook(`${n}2`, { pre: (_h, x, self) => { if (self && (Number(x.obj.x11?.kk22 ?? 0) & 2)) { x.counters = (x.counters ?? 0) + 1; x.permKw = [...(x.permKw ?? []), b]; } } });
  L(`${n}|If ~ was kicked`, (script, line) => { const k = /\bfirst kicker\b/.test(line) ? 1 : /\bsecond kicker\b/.test(line) ? 2 : /its \{1\}/.test(line) ? 1 : 2; return (k === 2 || grantOk19(a)) && x30(script, 'h312', { k: `${n}${k}` }); });
}
// Le invenzioni ("Contraption") non esistono in questi mazzi: la sostituzione non succede mai.
L('Steamflogger Boss|If a Rigger', () => true);
H('Melting|All lands are no longer', { on: (h, add) => { for (const x of h.s.battlefield) if (isLand(x.obj) && !x.obj.token && /\bSnow\b/.test(ownCard(x.obj).typeLine)) add(x.obj.id, { ...B0, m29: [{ rm312: 'Snow' }] } as never); } });
// Senza draft non è stato annotato nessun numero: X è 0.
L('Lurking Automaton¦Pyretic Hunter|~ enters with X', () => true);
L('Retriever Phoenix|As long as ~ is in your graveyard', (script) => { X(script).learnGy312 = true; return true; });
void [cur29, defineCleared31, defineCond, gate9Open, howMany, resolveEffects, typeLine, N, log28];
// "Assist": un altro giocatore può aiutare a pagare. Nessun avversario lo fa, quindi l'aiuto e la pescata in più non succedono mai.
L('Yume, Chronicler of Valor|The first spell you cast', () => true);
