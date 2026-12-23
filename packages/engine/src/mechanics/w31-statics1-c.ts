/** Ondata 31, area "statics1": terzo blocco di carte. */
import { KNOWN_KEYWORDS, cond18, list27, parseEffects, sub16 } from '../abilities.ts';
import type { CardScript, Effect } from '../abilities.ts';
import {
  askOpt10, bag, cantBeCountered, castFreeAsAbility, castSpec16, clash21, cmcOf, costOf, dealDamage, destroy, enterBattlefield, exiledWith25, findPerm, hasKw, hasSubtype, isCreature, isLand, isType, lifeLost, log, nm, opponents, pay, permSpec18, permValue0, power, pushStack, refreshAttachments, sacrifice, scriptX29, shuffle16, st11, toughness,
} from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { ownCard } from './become-copy.ts';
import { discardObj, drawCards } from './draw.ts';
import { exileToPlay } from './impulse.ts';
import { loseLife } from './life.ts';
import { log28 } from './turn-log.ts';
import { become29 } from './w29-activated-become.ts';
import { defineTest29 } from './w29-triggers-lib.ts';
import { X_N } from '../text.ts';
import { c9, defineCleared31, defineCost, defineEffect, defineFirstLine, defineSentence29 } from './w31-reg-statics.ts';
import { rules30, x30 } from './w30-statics-lib.ts';
import { actLines30 } from './w30-statics-rules.ts';
import { type Ctx, IS, K, L30, N, T, types } from './w30-trigother-lib.ts';
import { C31, COST31, D31, E31, L, LEAVE31, N31, P31, Q31, S31 as S, SAVED31, SBA31, SEARCH31, W, X31, Z, castOne31, ctx31, eff31, end31, noDraw31, read31, rule31, run31, temp31, time31, timed31 } from './w31-statics1-lib.ts';

const host = [{ k: 'host' }], you = (sp: string) => [{ k: 'grp', who: 'you', sp }];
const face = (o: CardObject) => o.card.faces?.[0] ?? o.card;
const n0 = (v: string | undefined) => { const k = parseInt(v ?? '0', 10); return Number.isFinite(k) ? k : 0; };

// ————— Equipaggiamenti che danno abilità con un costo pagato da loro —————
/** "{T}, UNATT31 Shuriken: …": l'Equipaggiamento con quel nome si stacca, si TAPpa o perde i segnalini. */
const eqOf = (state: GameState, x: Permanent, n: string) => state.battlefield.find((e) => e.attachedTo === x.obj.id && e.obj.card.name === n);
defineCost<{ n: string; k: string }>({
  id: 'eq31',
  read: (p) => { const m = /^(UNATT|TAPEQ|AIMEQ)31 (.+)$/.exec(p); return m ? { k: m[1], n: m[2] } : undefined; },
  ok: ({ state, perm, r }) => { const e = eqOf(state, perm, r.n); return !!e && (r.k !== 'TAPEQ' || !e.tapped); },
  pay: ({ state, perm, r }) => {
    const e = eqOf(state, perm, r.n);
    if (!e) return;
    bag(perm.obj).eq31 = e.obj.id;
    if (r.k === 'TAPEQ') e.tapped = true;
    else if (r.k === 'UNATT') { e.attachedTo = undefined; refreshAttachments(state); } else { bag(perm.obj).aim31 = e.named?.aim ?? 0; if (e.named) e.named.aim = 0; }
  },
});
const theEq = (c: Ctx, n: string) => c.perm(Number(c.src.x11?.eq31 ?? -1)) ?? (c.self && eqOf(c.s, c.self, n));
const gives = (...g: string[]) => (s: CardScript) => x30(s, 'st29', { w: host, g });
L('Equipped creature has first strike and "{T}, Unattach ~: ~ deals damage equal to its power to target player or planeswalker."', (s) => x30(s, 'st29', { w: host, kws: ['first strike'], g: ["{T}, UNATT31 Surestrike Trident: ~ deals damage equal to ~'s power to target player or planeswalker"] }));
L('Equipped creature has "{T}, Unattach ~: ~ deals 2 damage to target creature. That creature\'s controller gains control of ~ unless it was unattached from a Ninja."', gives('{T}, UNATT31 Shuriken: SHUR31'));
S('SHUR31', T('creature', (c) => { const o = c.t!.controller; c.dmg(c.t, 2); const e = theEq(c, 'Shuriken'); if (e && !hasSubtype(c.src, 'Ninja')) c.steal(e, o); }, 'theirs'));
L('Equipped creature has "{T}, Unattach ~: It deals 1 damage to any target. Return ~ to its owner\'s hand."', gives('{T}, UNATT31 Razor Boomerang: BOOM31'));
S('BOOM31', T('any', (c) => { c.dmg(c.t ?? c.tp, 1); c.bounce(theEq(c, 'Razor Boomerang')); }));
L('Equipped creature has "Unattach ~: Prevent all combat damage that would be dealt to ~ this turn."', gives('UNATT31 Blinding Powder: Prevent all combat damage that would be dealt to ~ this turn'));
L('Equipped creature has "{1}, {T}, Tap Ξ: Put a bait counter on Ξ."', gives('{1}, {T}, TAPEQ31 Fishing Pole: BAIT31'));
S('BAIT31', (c) => c.ctr(theEq(c, 'Fishing Pole'), 'bait'));
const hank = gives('{T}: AIM31', '{T}, AIMEQ31 Hankyu: SHOOT31');
L('Equipped creature has "{T}: Put an aim counter on ~" and "{T}, Remove all aim counters from ~: ~ deals damage to any target equal to the number of aim counters removed this way."', hank);
L('Equipped creature has "{T}: Put an aim counter on Ξ" and "{T}, Remove all aim counters from Ξ: ~ deals damage to any target equal to the number of aim counters removed this way."', hank);
S('AIM31', (c) => c.ctr(c.self && eqOf(c.s, c.self, 'Hankyu'), 'aim'));
S('SHOOT31', T('any', (c) => c.dmg(c.t ?? c.tp, Number(c.src.x11?.aim31 ?? 0))));

// ————— righe dette in un altro modo —————
L('Rather than pay the mana cost for a spell, its controller may discard a card that shares a color with that spell', (s) => x30(s, 'free29', { sp: '', free: true, pay30: { disc: true }, all30: true }));
L('LOY31', (s) => x30(s, 'loy30', {}));
S('You may activate the loyalty abilities of planeswalkers you control twice this turn rather than only once.', (c) => { temp31(c.s, c.me, c.src.card.name, ['LOY31']); });
W("As long as you've discarded a card this turn, you may pay {B/R} to cast ~", "If you've discarded a card this turn, you may pay {B/R} rather than pay ~'s mana cost.");
L('You may cast Aura and Equipment spells from the top of your library. When you cast an Equipment spell this way, it gains "When ~ enters, attach it to target creature you control."', (s) => { x30(s, 'top29', { sp: 'Aura' }); x30(s, 'top29', { sp: 'Equipment', mk31: true }); const e = eff31('GAL31.'); if (!e) return false; s.triggers.push({ event: 'log28', filter: { whose: 'any', k28: { e: 'enter', who: 'you', sp: 'Equipment', x29: { gal31: 1 } } }, effects: e, text: 'Quando entra, assegna quell\'Equipaggiamento a una creatura che controlli.', supported: true } as never); return true; });
defineTest29('gal31', ({ perm }) => { if (!perm?.obj.x11?.mk31) return false; delete perm.obj.x11.mk31; return true; });
S('GAL31', (c) => c.pick('x', c.legal('creature you control'), { ai: [0], txt: 'a quale tua creatura lo assegni?' }), (c) => { const [x] = c.got('x'), e = c.subP; if (x && e) { e.attachedTo = x.obj.id; c.refresh(); } });
L('You may cast creature spells with mana value 3 or less by paying {E} rather than paying their mana costs. If you cast a spell this way, you may cast it as though it had flash', (s) => { x30(s, 'pray31', {}); x30(s, 'free29', { sp: 'creature with mana value 3 or less', free: true, pay30: { e: 1 } }); });
L("If a card that has a cycling ability would be put into your graveyard from anywhere and it wasn't cycled, exile it instead", (s) => x30(s, 'gy29', { who: 'you', sp: '', to: 'exile', x31: 'cycl' }));
L("If a card you didn't control would be put into an opponent's graveyard from anywhere, exile it instead", (s) => x30(s, 'gy29', { who: 'opp', sp: '', to: 'exile', x31: 'valga' }));
L('If a black or red permanent, spell, or card not on the battlefield would be put into a graveyard, exile it instead', (s) => x30(s, 'gy29', { who: 'any', sp: 'black or red', tok: true, to: 'exile' }));
L('If a nontoken creature would die, exile that card with a blood counter on it instead', (s) => x30(s, 'gy29', { who: 'any', sp: '', bf: 'die', nontoken: true, to: 'exile', x31: 'blood' }));
W('You may activate abilities of other creatures you control as though those creatures had haste', 'You may activate abilities of creatures you control as though those creatures had haste.');
L('Non-Archon creatures have base power and toughness 3/3', (s) => x30(s, 'st29', { w: [{ k: 'grp', sp: 'non-Archon creature' }], b: [3, 3], b0: true }));
W("You may have ~ assign ~'s combat damage as though ~ weren't blocked", "You may have ~ assign its combat damage as though it weren't blocked.");
/** "It gets +N/+N. If C, it gets +M/+M instead". */
const instead = (a: [number, number], b: [number, number], c: { c?: string; hs?: string }) => (s: CardScript) => { x30(s, 'st29', { w: host, p: a[0], t: a[1] }); return x30(s, 'st29', { w: host, p: b[0] - a[0], t: b[1] - a[1], ...c }); };
const cnd = (t: string) => { const c = cond18(t); return c ? { c } : { c: 'never20' }; };
L("As long as you've completed a dungeon, enchanted creature gets -2/-2. It gets -5/-5 instead", (s) => instead([-2, -2], [-5, -5], cnd("you've completed a dungeon"))(s));
L('As long as an opponent has eight or more cards in their graveyard, equipped creature gets +1/+0. It gets +3/+1 instead', (s) => instead([1, 0], [3, 1], cnd('an opponent has eight or more cards in their graveyard'))(s));
C31("host's controller has seven or more cards in their graveyard", ({ state, perm }) => { const h = perm?.attachedTo === undefined ? undefined : findPerm(state, perm.attachedTo); return !!h && state.players[h.controller].graveyard.length >= 7; });
L('As long as its controller has seven or more cards in their graveyard, enchanted creature gets -2/-0. It gets -6/-0 instead', (s) => instead([-2, 0], [-6, 0], cnd("host's controller has seven or more cards in their graveyard"))(s));
L("Equipped creature gets +1/+1. If it's a Warrior, it gets +2/+1 instead", instead([1, 1], [2, 1], { hs: 'Warrior' }));
L('As long as enchanted creature is green, it gets +1/+1 and all creatures able to block it do so', (s) => x30(s, 'st29', { w: host, hs: 'green', p: 1, t: 1, g: ['All creatures able to block ~ do so'] }));
C31('its controller controls another creature', ({ state, perm }) => { const h = perm?.attachedTo === undefined ? undefined : findPerm(state, perm.attachedTo); return !!h && state.battlefield.some((x) => x !== h && x.controller === h.controller && isCreature(x.obj)); });
L('As long as its controller controls another creature, enchanted creature has shroud', (s) => x30(s, 'st29', { w: host, kws: ['shroud'], c: cnd('its controller controls another creature').c }));
L("Once during each of your turns, you may pay {0} rather than pay the mana cost for a spell you cast from exile", (s) => x30(s, 'free29', { sp: 'nonland', free: true, ex: true, once: 'mine' }));
L('As long as two or more nonland permanents entered the battlefield under your control this turn, ~ is a Dragon with base power and toughness 4/4, flying, and "{R}: Dragons you control get +1/+0 until end of turn."', (s) => x30(s, 'st29', { w: [{ k: 'self' }], c: cnd('two or more nonland permanents entered the battlefield under your control this turn').c, m: { subs: ['Dragon'] }, b: [4, 4], kws: ['flying'], g: ['{R}: Dragons you control get +1/+0 until end of turn'] }));
W("Enchanted permanent can't attack, block, or crew Vehicles. Its activated abilities can't be activated unless they're mana abilities", "Enchanted permanent can't attack, block, or crew Vehicles.", "Enchanted permanent can't attack or block.", "Enchanted permanent's activated abilities can't be activated unless they're mana abilities.");
L('If you would draw a card while your library has no cards in it, skip that draw instead', (s) => x30(s, 'draw29', { who: 'you', libEmpty: true, skip: true }));
W('As long as ~ has an ice counter on it, prevent all combat damage it would deal and it has defender', 'As long as ~ has an ice counter on it, prevent all combat damage that would be dealt by ~.', 'As long as ~ has an ice counter on it, ~ has defender.');
W('If noncombat damage would be dealt to ~, prevent that damage. Put a +1/+1 counter on ~ for each 1 damage prevented this way', 'If noncombat damage would be dealt to ~, prevent that damage and put that many +1/+1 counters on it.');
W('If a spell you control would deal damage to an opponent, prevent that damage. Create a 3/1 red Elemental Shaman creature token with haste for each 1 damage prevented this way', 'If a spell you control would deal damage to an opponent, prevent that damage and create that many 3/1 red Elemental Shaman creature tokens with haste.');
L('You may look at the cards exiled with ~, and you may play lands and cast spells from among those cards', (s) => x30(s, 'exw29', { land: '', sp: '' }));
L("If you would draw a card, you may instead choose land or nonland and reveal cards from the top of your library until you reveal a card of the chosen kind. Put that card into your hand and put all other cards revealed this way on the bottom of your library in a random order", (s) => read31(s, false, ['If you would draw a card, you may instead choose land or nonland and reveal cards from the top of your library until you reveal a card of the chosen kind. Put that card into your hand and put all other cards revealed this way on the bottom of your library in any order.']));
W('Modular—Sunburst', 'Modular 0', 'Sunburst');
L("Mana of any type can be spent to activate ~'s abilities", (s) => x30(s, 'anyAct30', {}));
L('As long as you control a Giant, you may cast ~ from your graveyard by paying {U} rather than paying its mana cost. If you cast ~ this way and it would be put into your graveyard, exile it instead', (s) => { const c = cond18('you control a Giant'); if (!c) return false; (s.x11 ??= {}).selfGy29 = JSON.stringify({ c, mana: '{U}', exile: true }); return true; });
L('You may cast ~ from your graveyard if you pay {1} more to cast it for each other creature card in your graveyard', (s) => { (s.x11 ??= {}).selfGy29 = '{}'; (s.x11).exec31 = true; });
COST31.push((state, o, c) => (scriptX29(o, 'exec31') && state.players[o.owner].graveyard.includes(o) ? { ...c, generic: c.generic + state.players[o.owner].graveyard.filter((x) => x !== o && isType(x, 'Creature')).length } : c));
C31('a creature is attacking you and you control a Forest and a Plains', ({ state, me }) => state.attacks.some((a) => a.defender === me && a.planeswalker === undefined) && ['Forest', 'Plains'].every((t) => state.battlefield.some((x) => x.controller === me && hasSubtype(x.obj, t))));
W('If a creature is attacking you and you control a Forest and a Plains, you may cast ~ without paying its mana cost and as though it had flash', 'If a creature is attacking you and you control a Forest and a Plains, you may cast ~ without paying its mana cost.', 'You may cast ~ as though it had flash if a creature is attacking you and you control a Forest and a Plains.');
L("If ~ is in a graveyard, effects from spells named Muscle Burst count it as a card named Muscle Burst", (s) => { (s.x11 ??= {}).asName31 = 'Muscle Burst'; });
L("If ~ is in a graveyard, effects from spells named Flame Burst count it as a card named Flame Burst", (s) => { (s.x11 ??= {}).asName31 = 'Flame Burst'; });
Z('~ can\'t be the target of spells that can target only Walls or of abilities that can target only Walls', 'Note the mana value of each card as it\'s put into exile');
for (const [t, sp] of [['White', 'white'], ['Red', 'red'], ['Blue', 'blue']]) L(`${t} legendary creatures you control have "bands with other legendary creatures."`, (s) => x30(s, 'bands31', { sp: `${sp} legendary creature` }));
L('As long as you have 7 or more life, damage that would reduce your life total to less than 7 reduces it to 7 instead', (s) => x30(s, 'floor31', {}));
L("The chosen player's maximum hand size is four", (s) => x30(s, 'hand31', { n: 4 }));
L("Permanents your opponents control can't be turned face up during your turn", (s) => x30(s, 'noFace31', {}));
L("~ stations Spacecraft and crews Vehicles as though ~'s power were tripled", (s) => { (s.x11 ??= {}).crewX31 = true; });
L("Each opponent can't venture into the dungeon more than once each turn", (s) => x30(s, 'vent31', {}));
L("You may spend mana as though it were mana of any color to cast spells you don't own or to activate abilities of permanents you control but don't own", (s) => x30(s, 'nath31', {}));
L("If a cycling ability of another nonland card would cause you to draw a card, instead exile cards from the top of your library until you exile a card that shares a card type with the cycled card. You may cast that card without paying its mana cost. Then put the exiled cards that weren't cast this way on the bottom of your library in a random order", (s) => x30(s, 'cyclo31', {}));
/** Le creature a faccia in giù degli avversari: il giocatore umano le vede nel registro. */
L('You may look at face-down creatures your opponents control any time', (s) => x30(s, 'look31', {}));
SBA31.push((state) => { for (const [w] of rules30<object>(state, 'look31')) if (state.players[w.controller].isHuman) for (const x of state.battlefield) if (x.obj.faceDown && x.controller !== w.controller) { const seen = (bag(w).look31 ??= []) as number[]; if (!seen.includes(x.obj.id)) { seen.push(x.obj.id); log(state, `${nm(state, w.obj)}: a faccia in giù c'è ${(x.obj.front ?? x.obj.card).name}.`, w.controller); } } });

// ————— effetti continui —————
const dor = P31('dor31', (state, w, add, d) => { const h = w.attachedTo === undefined ? undefined : findPerm(state, w.attachedTo); if (h && (d.k === 'vig' ? hasKw(h.obj, 'vigilance') : toughness(h) > power(h))) add(h, { grant19: ['~ assigns combat damage equal to its toughness rather than its power'] }); });
defineCleared31('Bark of Doran', 'Solid Footing');
L("As long as equipped creature's toughness is greater than its power, it assigns combat damage equal to its toughness rather than its power", (s) => dor(s, { k: 'tgh' }));
L("As long as enchanted creature has vigilance, it assigns combat damage equal to its toughness rather than its power", (s) => dor(s, { k: 'vig' }));
const bush = P31('bush31', (state, w, add) => { for (const x of state.battlefield) if (x !== w && x.controller === w.controller && isCreature(x.obj) && hasSubtype(x.obj, 'Samurai')) { const n = [...(ownCard(x.obj).faces?.[0]?.oracleText ?? ownCard(x.obj).oracleText).matchAll(/\bBushido (\d+)/g)].reduce((k, m) => k + Number(m[1]), 0); if (n) add(x, { power: n, toughness: n }); } });
L('Each other Samurai creature you control gets +1/+1 for each point of bushido it has', (s) => bush(s));
const bell = P31('bell31', (state, w, add) => { const n = Math.max(0, ...log28(state).ev.filter((e) => e.e === 'exIn').map((e) => e.c?.cmc ?? 0)); if (n) add(w, { power: n }); });
L("~'s power is equal to the greatest number noted for it this turn", (s) => bell(s));
const hunt = P31('hunt31', (state, w, add) => { const n = w.chosenType ? state.battlefield.filter((x) => isCreature(x.obj) && hasSubtype(x.obj, w.chosenType!)).length : 0; add(w, { power: n, toughness: n }); });
L("~'s power and toughness are each equal to the number of creatures of the chosen type on the battlefield", (s) => hunt(s));
L('As an additional cost to cast ~, choose a creature type', (s) => { s.chooseType = true; });
const song = P31('song31', (state, _w, add) => { for (const x of state.battlefield) if (isType(x.obj, 'Artifact') && !/\bCreature\b/.test(ownCard(x.obj).typeLine) && !x.obj.faceDown) { const n = cmcOf(x.obj); add(x, { m29: [{ lose: true, add: ['creature'] }] } as never); bag(x).base21 = { p: n, t: n }; } });
L('Each noncreature artifact loses all abilities and becomes an artifact creature with power and toughness each equal to its mana value. If ~ leaves the battlefield, this effect continues until end of turn', (s) => song(s));
/** Chi controllava un permanente che se n'è andato (per Valgavoth). */
LEAVE31.push((state, x) => { bag(x.obj).ctlB31 = `${state.turn}:${x.controller}`; bag(x.obj).lastN31 = { ...x.named, ...((x.counters ?? 0) > 0 && { '+1/+1': x.counters }) } as never; });
LEAVE31.push((state, x) => { if (x.obj.card.name === "Titania's Song" && !x.obj.faceDown) time31(state, { id: 'song31', k: 'st', ctl: x.controller, src: -1, until: 'turn', nm: x.obj.card.name }); });
L('Enchanted land loses all land types and abilities and has "{T}: Add {C}" and "{T}, Pay 1 life: Add one mana of any color."', (s) => x30(s, 'st29', { w: host, m: { lose: true, types: ['land'], subs: [] }, g: ['{T}: Add {C}', '{T}, Pay 1 life: Add one mana of any color'] }));
C31("they haven't dealt combat damage yet", ({ perm }) => !!perm && !perm.obj.x11?.hitC31);
/** Gettone di pace o guerra di ciascun giocatore. */
const strife = P31('strife31', (state, w, add) => { const m = (w.x11?.strife31 ?? {}) as Record<number, number>; for (const x of state.battlefield) if (isCreature(x.obj)) { if (m[x.controller] === 0) add(x, { power: 3 }); else if (m[x.controller] === 1) add(x, { toughness: 3 }); } });
const strifeE = E31('strife31', (state, x) => { for (const p of state.players) if (!p.lost) askOpt10(state, p.id, x.obj, { why: 'strife31', options: ['Guerra (+3/+0)', 'Pace (+0/+3)'], min: 1, max: 1, ai: [0], ids: [p.id, p.id] }, 'guerra o pace?'); });
defineEffect({ id: 'strife31', resolve: () => true, pick: ({ state, src, player, picks }) => { const x = src && findPerm(state, src.id); if (x) { ((bag(x).strife31 ??= {}) as Record<number, number>)[player] = picks[0] ?? 0; refreshAttachments(state); } return true; } });
L('As ~ enters, each player chooses war or peace', (s) => { strifeE(s); });
L('Creatures controlled by players who chose war get +3/+0', (s) => strife(s));
Z('Creatures controlled by players who chose peace get +0/+3');
// Mairsil: le abilità attivate delle carte con un segnalino gabbia, ognuna una volta per turno.
const xc = (o: CardObject, k: string) => Number((o.x11?.xc30 as Record<string, number> | undefined)?.[k] ?? 0);
const putXc = (o: CardObject, k: string, n = 1) => { const m = (bag(o).xc30 ??= {}) as Record<string, number>; m[k] = (m[k] ?? 0) + n; };
const mair = P31('mair31', (state, w, add) => { const g = state.players[w.controller].exile.filter((o) => xc(o, 'cage') > 0).flatMap((o) => actLines30(ownCard(o))).filter((a) => a.k !== 'loy').map((a) => (a.k === 'mana' || /Activate only once each turn/.test(a.t) ? a.t : `${a.t}. Activate only once each turn`)); if (g.length) add(w, { grant19: [...new Set(g)] }); });
L('~ has all activated abilities of all cards you own in exile with cage counters on them. You may activate each of those abilities only once each turn', (s) => mair(s));
K('Mairsil, the Pretender|When', (c) => c.card('g', [...c.hand(), ...c.gy()].filter((o) => isType(o, 'Artifact') || isType(o, 'Creature')).sort((a, b) => actLines30(b.card).length - actLines30(a.card).length), { txt: 'quale artefatto o creatura metti in gabbia?', ai: [...c.hand(), ...c.gy()].some((o) => (isType(o, 'Artifact') || isType(o, 'Creature')) && actLines30(o.card).length > 0) ? undefined : false }), (c) => { const [o] = c.gotC('g'); if (o && c.exile(o)) putXc(o, 'cage'); c.refresh(); });

// ————— mentre entra —————
const feud = E31('feud31', (state, x, _d, ask) => { const me = state.players[x.controller]; const ps = [...opponents(state, x.controller).sort((a, b) => b.life - a.life), me]; ask({ options: ps.map((p) => p.name), ids: ps.map((p) => p.id), min: 2, max: 2, ai: ps.length > 2 ? [0, 1] : [0, ps.length - 1], txt: 'scegli due giocatori.' }); }, (_s, x, ids) => { bag(x).feud31 = ids as never; });
L('As ~ enters, choose two players', (s) => feud(s));
const feudD = D31('feud31', (x) => { const l = (x.w?.x11?.feud31 ?? []) as PlayerId[]; return l.includes(x.by) && l.includes(x.vic) && x.by !== x.vic ? x.n * 2 : undefined; });
L('If a source controlled by one of the chosen players would deal damage to the other chosen player or a permanent that player controls, that source deals double that damage to that player or permanent instead', (s) => feudD(s));
const lhur = E31('lhur31', (state, x) => { const o = x.obj as CardObject & { kicks11?: number }; const n = o.kicked ? Math.max(1, Number(o.x11?.kicks11 ?? (o as { kicks?: number }).kicks ?? kicks(o))) : 0; if (n) ctx31(state, x.controller, x.obj).mill(3 * n); });
/** Quanti dei due potenziamenti "and/or" sono stati pagati. */
const kicks = (o: CardObject) => { const k = o.x11?.kick22 ?? o.x11?.kickedWith ?? 1; return Array.isArray(k) ? k.length : Number(k) >= 2 ? 2 : 1; };
L('As ~ enters, mill three cards for each time it was kicked', (s) => lhur(s));
const whack = E31('whack31', (state, x) => { const c = ctx31(state, x.controller, x.obj); bag(x).whack31 = [c.roll(6), c.roll(6)] as never; });
const whackP = P31('whack31', (_s, w) => { const v = w.x11?.whack31 as [number, number] | undefined; if (v) bag(w).base21 = { p: v[0], t: v[1] }; });
L('As ~ enters, roll a six-sided die twice. Its base power becomes the first result and its base toughness becomes the second result', (s) => { whack(s); whackP(s); });
const name = E31('name31', (state, x, _d, ask) => { const os = opponents(state, x.controller).flatMap((p) => { if (p.hand.length) log(state, `${p.name} rivela la mano: ${p.hand.map((o) => o.card.name).join(', ')}.`, p.id, p.hand); return p.hand.filter((o) => !isLand(o)); }).sort((a, b) => cmcOf(b) - cmcOf(a)); const l = [...new Set(os.map((o) => o.card.faces?.[0]?.name ?? o.card.name))]; bag(x).names31 = l as never; ask({ options: l, ai: [0], txt: 'scegli un nome.' }); }, (state, x, _i, picks) => { const n = (x.x11?.names31 as string[] | undefined)?.[picks[0]]; if (n) { bag(x.obj).name21 = n; bag(x).name21 = n; log(state, `${nm(state, x.obj)}: nome scelto ${n}.`, x.controller); } });
L('As ~ enters, each opponent reveals their hand. You choose the name of a nonland card revealed this way', (s) => name(s));
L('Each creature without mana value of the chosen quality enters tapped', (s) => x30(s, 'tapIn31', {}));
const SAR = [['Citizen', 'white'], ['Camarid', 'blue'], ['Thrull', 'black'], ['Goblin', 'red'], ['Saproling', 'green']];
const sarp = E31('sarp31', (_s, _x, _d, ask) => ask({ options: ['Cittadino bianco', 'Camaride blu', 'Thrull nero', 'Goblin rosso', 'Saprolingio verde'], ai: [4], txt: 'quale creatura?' }), (_s, x, _i, picks) => { bag(x).sarp31 = picks[0] ?? 0; });
L('As ~ enters, choose white Citizen, blue Camarid, black Thrull, red Goblin, or green Saproling', (s) => sarp(s));
S('Create a 1/1 creature token of the chosen color and type.', (c) => { const [t, k] = SAR[Number(c.self?.x11?.sarp31 ?? c.src.x11?.sarp31 ?? 0)]; c.do(`Create a 1/1 ${k} ${t} creature token.`); });
const dread = E31('dread31', (state, x, _d, ask) => { if (!x.obj.x11?.cast) return; const l = state.players[x.controller].graveyard.filter((o) => isType(o, 'Creature')).sort((a, b) => n0(face(b).power) - n0(face(a).power)); ask({ options: l.map((o) => o.card.name), ids: l.map((o) => o.id), min: 0, ai: [0], txt: 'quale creatura del cimitero esili?' }); }, (state, x, [id]) => { const c = ctx31(state, x.controller, x.obj); const o = c.obj(id); if (o && c.exile(o)) ((bag(x).exw25 ??= []) as number[]).push(o.id); });
L('Fallen Warrior — As an additional cost to cast ~, you may exile a creature card from your graveyard', (s) => dread(s));
L('You may have ~ enter as a copy of a creature card in exile with a takeover counter on it', (s) => { s.clone10 = { from: 'spec19', spec: 'creature', x29: { ex31: 'takeover' } } as never; });
K('The Master, Formed Anew|Body Thief', { h: 'When you cast ~' }, (c) => c.pick('x', c.creatures(), { min: 0, ai: c.creatures().some((x) => permValue0(x) > 4 && !c.tok(x)) ? [0] : false, txt: 'quale tua creatura esili (il Maestro ne entrerà come copia)?' }), (c) => { const [x] = c.got('x'); if (!x) return; const o = x.obj; if (c.exile(x)) putXc(o, 'takeover'); });
L("You may have ~ enter as a copy of any creature on the battlefield, except it doesn't copy that creature's color and it has \"At the beginning of your upkeep, you may have ~ become a copy of target creature, except it doesn't copy that creature's color and it has this ability.\"", (s) => { s.clone10 = { from: 'creatureAny', txt20: 'At the beginning of your upkeep, VESU31', x29: { col31: true } } as never; });
S('VESU31', T('creature', (c) => { c.v.t = c.t!.obj.id; const me = c.self; c.yes('y', `diventi una copia di ${nm(c.s, c.t!.obj)}?`, { ai: !!me && c.t !== me && permValue0(c.t!) > permValue0(me) }); }), (c) => { const x = c.self, o = c.perm(c.v.t); if (!x || !o || !c.y('y')) return; const b = o.obj.front ?? ownCard(o.obj), f = b.faces?.[0]; const cp = { ...b, id: `${b.id}:vesu31`, oracleText: `${f?.oracleText ?? b.oracleText}\nAt the beginning of your upkeep, VESU31.`, colors: ['U'], ...(f && { name: b.name, typeLine: f.typeLine, power: f.power, toughness: f.toughness }), faces: undefined }; become29(c.s, x, { cp } as never, 'perm', c.me, c.src.id); c.refresh(); });

// ————— Metamorphic Alteration —————
L('Enchanted creature is a copy of the chosen creature', (s) => x30(s, 'meta31', {}));
SBA31.push((state) => {
  for (const [w] of rules30<object>(state, 'meta31')) {
    if (w.attachedTo === undefined || w.x11?.meta31 === w.attachedTo) continue;
    const of = findPerm(state, Number(w.x11?.cr30 ?? -1)), h = findPerm(state, w.attachedTo);
    if (!of || !h) continue;
    meta31off(state, w.obj.id);
    bag(w).meta31 = w.attachedTo;
    become29(state, h, { cp: of.obj.front ?? ownCard(of.obj) } as never, 'perm', w.controller, w.obj.id);
    log(state, `${nm(state, h.obj)} diventa una copia di ${of.obj.card.name}.`, w.controller);
    refreshAttachments(state);
  }
});
const meta31off = (state: GameState, id: number) => { const l = st11(state).mods29 as { src: number; until: string }[] | undefined; if (l) st11(state).mods29 = l.filter((e) => !(e.src === id && e.until === 'perm')) as never; };
LEAVE31.push((state, x) => { if (x.x11?.meta31 !== undefined) meta31off(state, x.obj.id); });

// ————— danno —————
D31('noTo31', (x) => (!x.np && x.tp?.obj.id === x.d.o ? 0 : undefined), 1);
D31('noBy31', (x) => (!x.np && x.src.id === x.d.o ? 0 : undefined), 1);
S('Prevent all damage that would be dealt by up to one target creature for as long as ~ remains on the battlefield.', T('creature', (c) => { if (c.t) time31(c.s, { id: 'noBy31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'bf', d: { o: c.t.obj.id }, nm: c.src.card.name }); }, 'theirs', true));
P31('gid31', (state, w, add, d) => { const x = findPerm(state, d.o as number); if (!x) return; add(x, { keywords: ['indestructible'], m29: [{ add: ['creature', 'Human', 'Soldier'] }] } as never); bag(x).base21 = { p: x.loyalty ?? 0, t: x.loyalty ?? 0 }; void w; });
S("Until end of turn, ~ becomes a Human Soldier creature with power and toughness each equal to the number of loyalty counters on ~ and gains indestructible. It's still a planeswalker. Prevent all damage that would be dealt to ~ this turn.", (c) => { const d = { o: c.src.id }; time31(c.s, { id: 'gid31', k: 'st', ctl: c.me, src: c.src.id, until: 'turn', d, nm: c.src.card.name }); time31(c.s, { id: 'noTo31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d, nm: c.src.card.name }); c.refresh(); });
const COLS: Record<string, string> = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
D31('col31', (x) => (!x.np && (x.tp ? x.tp.obj.id === x.d.o : x.vic === x.d.p) && castSpec16(x.src, COLS[x.d.k as string]) ? 0 : undefined), 1);
const shieldCol = [(c: Ctx) => { c.v.o = c.t?.obj.id; c.v.p = c.tp; const os = c.s.battlefield.filter((x) => x.controller !== c.me).flatMap((x) => x.obj.card.colors); const n = (k: string) => os.filter((y) => y === k).length; c.opt('k', ['bianco', 'blu', 'nero', 'rosso', 'verde'], { txt: 'fonti di quale colore?', ai: [...'WUBRG'].map((k, i) => [n(k), -i]).reduce((b, v, i, a) => (v[0] > a[b][0] ? i : b), 0) }); }, (c: Ctx) => time31(c.s, { id: 'col31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { o: c.v.o ?? -1, p: c.v.p ?? -1, k: c.gotColor('k') }, nm: c.src.card.name })] as const;
S('Prevent all damage that would be dealt to another target creature this turn by sources of the color of your choice.', T('another creature', shieldCol[0], 'mine'), shieldCol[1]);
S('Prevent all damage that would be dealt to target player or planeswalker this turn by sources of the color of your choice.', T('player', shieldCol[0], 'mine'), shieldCol[1]);
D31('over31', (x) => (x.src.id === x.d.o ? x.n * 2 : undefined));
S('Each time target permanent would deal damage to a permanent or player this turn, it deals double that damage to that permanent or player instead.', T('permanent', (c) => time31(c.s, { id: 'over31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { o: c.t!.obj.id }, nm: c.src.card.name }), 'mine'));
const jared = D31('jared31', (x) => { if (x.np || !x.w || x.tp !== x.w || x.state.monarch !== x.me) return; ctx31(x.state, x.me, x.w.obj).ctr(x.w, '+1/+1', x.n); return 0; }, 1);
L("If damage would be dealt to ~ while you're the monarch, prevent that damage and put that many +1/+1 counters on it", (s) => jared(s));
K('Jared Carthalion, True Heir|When', T('opponent', (c) => { c.do('You become the monarch.', { p: c.tp }); time31(c.s, { id: 'noMon31', k: 'x', ctl: c.me, src: c.src.id, until: 'turn', nm: c.src.card.name }); }));
const sekki = D31('sekki31', (x) => { if (x.np || !x.w || x.tp !== x.w) return; const w = x.w; w.counters = Math.max(0, (w.counters ?? 0) - x.n); ctx31(x.state, x.me, w.obj).do('Create X 1/1 colorless Spirit creature tokens.', { x: x.n }); refreshAttachments(x.state); return 0; }, 1);
L('If damage would be dealt to ~, prevent that damage, remove that many +1/+1 counters from ~, and create that many 1/1 colorless Spirit creature tokens', (s) => sekki(s));
const szad = D31('szad31', (x) => { if (!x.combat || x.tp || !x.w || x.src.id !== x.w.obj.id) return; const c = ctx31(x.state, x.me, x.w.obj); c.ctr(x.w, '+1/+1', x.n); c.mill(x.n, x.vic); return 0; }, 2);
L('If ~ would deal combat damage to a player, instead put that many +1/+1 counters on ~ and that player mills that many cards', (s) => szad(s));
const pumm = D31('pumm31', (x) => {
  if (x.np || !x.w || x.tp !== x.w || (x.w.counters ?? 0) <= 0) return;
  const k = Math.min(x.n, x.w.counters ?? 0);
  x.w.counters = (x.w.counters ?? 0) - k;
  log(x.state, `${nm(x.state, x.w.obj)}: ${x.n} danni prevenuti, perde ${k} segnalini.`, x.me);
  const e = eff31('~ deals X damage to any target.');
  if (e) pushStack(x.state, { id: x.state.nextId++, kind: 'trigger', source: x.w.obj, controller: x.me, effects: (JSON.parse(JSON.stringify(e).split(`${X_N}`).join(String(k))) as Effect[]), text: `${k} danni a un bersaglio qualsiasi.` });
  return 0;
}, 1);
L('If damage would be dealt to ~ while it has a +1/+1 counter on it, prevent that damage and remove that many +1/+1 counters from it. When one or more counters are removed from ~ this way, it deals that much damage to any target', (s) => pumm(s));
/** Danno fra bloccante e bloccato. */
const wall = D31('wall31', (x) => { if (x.np || !x.w || x.tp !== x.w || (x.d.cb && !x.combat)) return; const b = x.state.blocks.some((y) => (x.d.k === 'by' ? y.blocker === x.src.id && y.attacker === x.w!.obj.id : y.blocker === x.w!.obj.id && y.attacker === x.src.id)); return b ? 0 : undefined; }, 1);
L("Prevent all damage that would be dealt to ~ by creatures it's blocking", (s) => wall(s, { k: 'at' }));
L('Prevent all combat damage that would be dealt to ~ by creatures blocking it', (s) => wall(s, { k: 'by', cb: true }));
D31('mine31', (x) => { if (x.np || x.vic !== x.me || x.by === x.me) return; const to = x.d.to === undefined ? undefined : findPerm(x.state, x.d.to as number); log(x.state, `${x.n} danni prevenuti.`, x.me); if (to) dealDamage(x.state, x.d.src as CardObject, { kind: 'perm', id: to.obj.id }, x.n); return 0; }, 1);
S("Prevent all damage that would be dealt to you and permanents you control this turn by sources you don't control. If damage is prevented this way, you may have ~ deal that much damage to target creature.", T('creature', (c) => time31(c.s, { id: 'mine31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { to: c.t?.obj.id, src: { id: c.src.id, card: c.src.card, owner: c.src.owner, isCommander: false } }, nm: c.src.card.name }), 'theirs', true));
D31('eye31', (x) => { if (x.src.id !== x.d.o || x.tp || x.vic !== x.me || !x.r) return; end31(x.state, x.r); const by = x.by; const src = x.d.src as CardObject; pushStack(x.state, { id: x.state.nextId++, kind: 'trigger', source: src, controller: x.me, effects: [c9('eye31', { n: x.n, m: by })], text: `${x.n} danni a ${x.state.players[by].name}.` }); }, 2);
defineEffect<{ n: number; m: number }>({ id: 'eye31', resolve: ({ state, source, e }) => { dealDamage(state, source, { kind: 'player', id: e.m }, e.n); return true; } });
/** Una fonte a scelta: prima le magie avversarie in pila, poi chi ti sta attaccando. */
const sources = (c: Ctx, tag: string) => { const l = [...c.s.stack.filter((i) => i.source.id !== c.src.id).sort((a, b) => Number(b.controller !== c.me) - Number(a.controller !== c.me)).map((i) => i.source), ...c.perms().sort((a, b) => Number(c.attacks(b)?.defender === c.me) - Number(c.attacks(a)?.defender === c.me) || Number(b.controller !== c.me) - Number(a.controller !== c.me) || power(b) - power(a)).map((x) => x.obj)]; c.ask(tag, l.map((o) => o.card.name), l.map((o) => o.id), 1, 1, [0], 'quale fonte?'); };
S("The next time a source of your choice would deal damage to you this turn, instead that source deals that much damage to you and ~ deals that much damage to that source's controller.", (c) => sources(c, 's'), (c) => { const id = c.f.a.s?.id[0]; if (id !== undefined) time31(c.s, { id: 'eye31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { o: id, src: { id: c.src.id, card: c.src.card, owner: c.src.owner, isCommander: false } }, nm: c.src.card.name }); });
D31('mart31', (x) => { if (!x.tp || !isCreature(x.tp.obj) || (x.d.k === 'mie' && x.tp.controller !== x.me)) return; log(x.state, `Il danno a ${nm(x.state, x.tp.obj)} passa a ${x.state.players[x.me].name}.`, x.me); dealDamage(x.state, x.src, { kind: 'player', id: x.me }, x.n, x.dt, x.ll); return 0; }, 1);
S('Until end of turn, if damage would be dealt to any creature, you may have that damage dealt to you instead.', (c) => c.opt('o', ['Solo quello alle tue creature', 'Quello a tutte le creature'], { txt: 'quale danno prendi su di te in questo turno?', ai: 0 }), (c) => time31(c.s, { id: 'mart31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { k: c.i('o') === 1 ? 'tutte' : 'mie' }, nm: c.src.card.name }));
S('Choose a creature you control. Until your next turn, all damage that would be dealt to creatures you control is dealt to that creature instead.', (c) => c.pick('x', c.creatures().sort((a, b) => Number(hasKw(b.obj, 'indestructible')) - Number(hasKw(a.obj, 'indestructible')) || toughness(b) - toughness(a)), { ai: [0], txt: 'quale creatura prende tutto il danno?' }), (c) => { const [x] = c.got('x'); if (x) time31(c.s, { id: 'redir31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'next', d: { to: x.obj.id, what: 'cr' }, nm: c.src.card.name }); });
S("Choose target creature you control. Until end of turn, all damage that would be dealt to you and creatures you control is dealt to the chosen creature instead. When that creature dies this turn, put its counters on up to one target creature you control and draw a card.", T('creature you control', (c) => { time31(c.s, { id: 'redir31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { to: c.t!.obj.id, you: true, what: 'cr' }, nm: c.src.card.name }); time31(c.s, { id: 'die31', k: 'x', ctl: c.me, src: c.src.id, until: 'turn', d: { o: c.t!.obj.id, t: 'HERO31' }, nm: c.src.card.name }); }));
S('HERO31', (c) => c.pick('x', c.creatures(), { min: 0, txt: 'su quale creatura metti i suoi segnalini?' }), (c) => { const [x] = c.got('x'); const cs = (c.src.x11?.last31 ?? {}) as Record<string, number>; if (x) for (const [k, n] of Object.entries(cs)) c.ctr(x, k, n); c.draw(); });
/** "When that creature dies this turn, …": l'effetto `d.t` con quella creatura come soggetto. */
LEAVE31.push((state, x, to) => {
  if (to !== 'graveyard') return;
  for (const r of timed31(state, 'x').filter((y) => y.id === 'die31' && y.d.o === x.obj.id)) {
    end31(state, r);
    const src = findPerm(state, r.src)?.obj ?? { ...x.obj, id: state.nextId++, x11: {} };
    const s: CardObject = { ...src, x11: { ...(src.x11 ?? {}), last31: { ...x.named, ...((x.counters ?? 0) > 0 && { '+1/+1': x.counters }) } as never } };
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: s, controller: r.ctl, effects: structuredClone(eff31(`${r.d.t}.`) ?? []), text: `${r.nm}: la creatura è morta.`, subject: x.obj.id });
  }
});
S("Choose another target creature or artifact. When it's put into a graveyard this turn, return that card to the battlefield under its owner's control.", T('another permanent', (c) => { if (isCreature(c.t!.obj) || isType(c.t!.obj, 'Artifact')) time31(c.s, { id: 'die31', k: 'x', ctl: c.me, src: c.src.id, until: 'turn', d: { o: c.t!.obj.id, t: 'BACK31' }, nm: c.src.card.name }); }, 'mine'));
S('BACK31', (c) => { const o = c.sub; if (o && c.s.players.some((p) => p.graveyard.includes(o))) c.bf(o); });
/** "Prevent the next N damage … divided as you choose": si scelgono i bersagli, i punti si dividono in parti uguali. */
export const divide31 = (n: (c: Ctx) => number) => [
  (c: Ctx) => { const k = n(c); c.v.k = k; const xs = c.legal('creature').concat(c.legal('planeswalker')).filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => Number(b.controller === c.me) - Number(a.controller === c.me) || permValue0(b) - permValue0(a)); c.v.l = [...c.all.map((p) => -1 - p), ...xs.map((x) => x.obj.id)]; if (k > 0) c.ask('t', [...c.all.map((p) => c.name(p)), ...xs.map((x) => `${nm(c.s, x.obj)}${x.controller !== c.me ? ` (${c.name(x.controller)})` : ''}`)], undefined, 1, k, [0], `proteggi fino a ${k} bersagli (i ${k} punti si dividono in parti uguali).`); },
  (c: Ctx) => { const l = (c.f.a.t?.i ?? []).map((i) => (c.v.l as number[])[i]); if (!l.length) return; const k = c.v.k as number; l.forEach((id, i) => { const m = Math.floor(k / l.length) + (i < k % l.length ? 1 : 0); const x = id < 0 ? c.pl(-1 - id) : c.perm(id); if (x) x.prevent = (x.prevent ?? 0) + m; }); c.log(`I prossimi ${k} danni vengono prevenuti.`); },
];
K('Angel of Salvation|When', ...divide31(() => 5));

// ————— pescate —————
const ask31 = (id: string, f: (x: { state: GameState; p: PlayerId; w: Permanent | undefined; pick: number; ids: number[] }) => void) => defineEffect({ id, resolve: () => true, pick: ({ state, player, src, picks, ids }) => { f({ state, p: player, w: src && findPerm(state, src.id), pick: picks[0] ?? -1, ids }); return true; } });
const weird = Q31('weird31', ({ state, p, w }) => {
  const o = state.players[p].library[0];
  if (!w || !o) return false;
  log(state, `${state.players[p].name} rivela ${o.card.name} (${nm(state, w.obj)}).`, p, [o]);
  weirdAsk(state, w, o, p, alive(state, p));
  return true;
});
const alive = (state: GameState, not: PlayerId) => state.players.filter((q) => !q.lost && q.id !== not).map((q) => q.id);
/** Chiede a ciascuno degli altri giocatori, in ordine, se paga 2 punti vita. */
function weirdAsk(state: GameState, w: Permanent, o: CardObject, p: PlayerId, left: PlayerId[]) {
  const q = left.find((x) => state.players[x].life > 2);
  if (q === undefined) { noDraw31(w, () => drawCards(state, p, 1)); return; }
  const good = !isLand(o) && cmcOf(o) >= 4 && state.players[q].life > 15;
  askOpt10(state, q, w.obj, { why: 'weird31', options: ['Lasciala pescare', `Paga 2 punti vita: ${o.card.name} va nel cimitero`], min: 1, max: 1, ai: [good ? 1 : 0], ids: [p, q, o.id, ...left.slice(left.indexOf(q) + 1)] }, `${state.players[p].name} sta per pescare ${o.card.name}.`);
}
ask31('weird31', ({ state, w, pick, ids }) => { const [p, q, id, ...left] = ids; const l = state.players[p].library; const o = l[0]; if (!o || o.id !== id) return; if (pick === 1) { loseLife(state, q, 2); lifeLost(state, q); l.shift(); state.players[p].graveyard.push(o); log(state, `${state.players[q].name} paga 2 punti vita: ${o.card.name} va nel cimitero.`, q); } else if (w) weirdAsk(state, w, o, p, left); else drawCards(state, p, 1); });
L("If a player would draw a card, they reveal it instead. Then any other player may pay 2 life. If a player does, put that card into its owner's graveyard. Otherwise, that player draws a card", (s) => weird(s));
const crypt = Q31('crypt31', ({ state, p, w }) => {
  if (!w) return false;
  const h = state.players[p].hand, n = h.length;
  noDraw31(w, () => drawCards(state, p, 1));
  const o = h.length > n ? h[h.length - 1] : undefined;
  if (!o) return true;
  log(state, `${state.players[p].name} rivela ${o.card.name}.`, p, [o]);
  if (isType(o, 'Creature')) askOpt10(state, p, w.obj, { why: 'crypt31', options: ['Scartala', 'Paga 3 punti vita'], min: 1, max: 1, ai: [state.players[p].life > 12 ? 1 : 0], ids: [o.id, o.id] }, `${o.card.name}: paghi 3 punti vita per tenerla?`);
  return true;
});
ask31('crypt31', ({ state, p, pick, ids }) => { const o = state.players[p].hand.find((x) => x.id === ids[0]); if (pick === 1 && state.players[p].life >= 3) { loseLife(state, p, 3); lifeLost(state, p); } else if (o) discardObj(state, p, o); });
L("If a player would draw a card, instead they draw a card and reveal it. If it's a creature card, that player discards it unless they pay 3 life", (s) => crypt(s));
const fate = Q31('fate31', ({ state, p, w }) => {
  if (!w) return false;
  const os = opponents(state, p).filter((q) => q.library.length).sort((a, b) => b.library.length - a.library.length);
  if (!os.length) return true;
  askOpt10(state, p, w.obj, { why: 'fate31', options: os.map((q) => q.name), min: 1, max: 1, ai: [0], ids: os.map((q) => q.id) }, 'dal grimorio di chi esili una carta (al posto della pescata)?');
  return true;
});
ask31('fate31', ({ state, p, w, pick, ids }) => { const o = state.players[ids[pick]]?.library[0]; if (o) { exileToPlay(state, p, [o], w ? { until: 'exiled', src: w.obj.id } : { until: 'turn' }); log(state, `${state.players[p].name} esilia a faccia in giù una carta di ${state.players[ids[pick]].name}${state.players[p].isHuman ? `: ${o.card.name}` : ''}.`, p); } });
L("If a player would draw a card, that player exiles the top card of one of their opponents' libraries face down instead", (s) => fate(s));
Z('Each player may look at cards they exiled with ~, and they may play lands and cast spells from among those cards');
/** Le pile a faccia in giù di Parallel Thoughts e Mangara's Tome. */
const pile = (n: number) => [(c: Ctx) => c.search('p', c.lib(), { min: Math.min(n, c.lib().length), max: n, txt: `quali ${n} carte esili in una pila a faccia in giù?` }), (c: Ctx) => { const l = c.gotC('p').filter((o) => c.put(o, 'exile')); shuffle16(c.s, l); if (c.self) bag(c.self).pile31 = l.map((o) => o.id) as never; c.shuffle(); }];
K('Parallel Thoughts|When', ...pile(7));
K("Mangara's Tome|When", ...pile(5));
function fromPile(state: GameState, w: Permanent | undefined): boolean {
  const l = (w?.x11?.pile31 ?? []) as number[];
  while (l.length) { const id = l.shift()!; const q = state.players.find((p) => p.exile.some((o) => o.id === id)); if (!q) continue; q.hand.push(...q.exile.splice(q.exile.findIndex((o) => o.id === id), 1)); log(state, `${q.name} prende la prima carta della pila esiliata.`, q.id); return true; }
  return false;
}
const par = Q31('par31', ({ state, p, me, w }) => { if (p !== me || !((w?.x11?.pile31 as number[] | undefined)?.length)) return false; askOpt10(state, p, w!.obj, { why: 'par31', options: ['Dalla pila esiliata', 'Pesca'], min: 1, max: 1, ai: [0] }, 'prendi la prima carta della pila invece di pescare?'); return true; });
ask31('par31', ({ state, p, w, pick }) => { if (pick === 0 && fromPile(state, w)) return; noDraw31(w, () => drawCards(state, p, 1)); });
L('If you would draw a card, you may instead put the top card of the pile you exiled into your hand', (s) => par(s));
Q31('tome31', ({ state, p, me, w, r }) => { if (p !== me || !r) return false; end31(state, r); fromPile(state, w); return true; });
S("The next time you would draw a card this turn, instead put the top card of the exiled pile into its owner's hand.", (c) => time31(c.s, { id: 'tome31', k: 'draw', ctl: c.me, src: c.src.id, until: 'turn', nm: c.src.card.name }));
Q31('plag31', ({ state, p, me, d, w }) => { if (p !== d.p || p === me) return false; void w; log(state, `${state.players[p].name} salta la pescata (Plagiarize).`, p); drawCards(state, me, 1); return true; });
S('Until end of turn, if target player would draw a card, instead that player skips that draw and you draw a card.', T('player', (c) => time31(c.s, { id: 'plag31', k: 'draw', ctl: c.me, src: c.src.id, until: 'turn', d: { p: c.tp }, nm: c.src.card.name }), 'theirs'));
K('Rowen|Reveal the first card', { h: { e: 'draw', who: 'you', nth: 1 } }, (c) => { const o = c.sub; if (!o) return; c.reveal([o]); if (isLand(o) && /\bBasic\b/.test(o.card.typeLine)) c.draw(); });

// ————— inneschi in più, prove —————
const crush = X31('crush31', ({ state, src, event }) => event === 'gainLife' && !!findPerm(state, src.id));
L('If you gaining life causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time', (s) => crush(s));
/** Nessuno la salva dalla distruzione: McCoy e Crackling Emergence. */
L('If another creature you control with a +1/+1 counter on it would be destroyed, instead remove all +1/+1 counters from it and all damage already dealt to it is healed', (s) => x30(s, 'mccoy31', {}));
SAVED31.push((state, x) => { const w = isCreature(x.obj) && (x.counters ?? 0) > 0 ? rules30<object>(state, 'mccoy31', x.controller).find(([y]) => y !== x)?.[0] : undefined; if (!w) return false; x.counters = 0; x.damage = 0; x.deathtouched = false; log(state, `${nm(state, w.obj)}: ${nm(state, x.obj)} non è distrutta, perde i segnalini +1/+1.`, x.controller); refreshAttachments(state); return true; });
L('If enchanted land would be destroyed, instead sacrifice ~ and that land gains indestructible until end of turn', (s) => x30(s, 'crack31', {}));
SAVED31.push((state, x) => { const w = rules30<object>(state, 'crack31').find(([y]) => y.attachedTo === x.obj.id)?.[0]; if (!w) return false; x.damage = 0; x.deathtouched = false; const c = ctx31(state, w.controller, w.obj); c.pump(x, 0, 0, 'indestructible'); sacrifice(state, w); return true; });

// ————— carte con più passi —————
K('Spectral Arcanist|When', ...castOne31('g', (c) => { const n = c.mine('Spirit').length; return c.all.flatMap((p) => c.gy('', p)).filter((o) => IS(o) && cmcOf(o) <= n); }, { free: true, ex: true }));
S('Mill two cards. If two cards that share a card type were milled this way, draw a card and repeat this process.', (c) => { for (let i = 0; i < 60; i++) { const l = c.mill(2); if (l.length < 2 || !types(l[0]).some((t) => isType(l[1], t))) return; c.draw(); } });
const tamiyo = (i: number) => [(c: Ctx) => { const id = (c.v.l as number[])[i]; const o = id === undefined ? undefined : c.obj(id); c.v[`o${i}`] = o?.id; if (o) c.pay(`p${i}`, (o.card.faces?.[0]?.manaCost ?? o.card.manaCost).replace(/\{X\}/g, '') || '{0}', { txt: `lanci la copia di ${o.card.name}?` }); }, (c: Ctx) => { const o = c.v[`o${i}`] === undefined ? undefined : c.obj(c.v[`o${i}`]); if (o && c.paid(`p${i}`)) c.freeCopy(o); }];
S('Exile any number of target instant, sorcery, and/or Tamiyo planeswalker cards from your graveyard. Copy them. You may cast any number of the copies.', (c) => c.card('g', c.gy().filter((o) => IS(o) || (isType(o, 'Planeswalker') && hasSubtype(o, 'Tamiyo'))), { max: 99, txt: 'quali carte esili e copi?' }), (c) => { c.v.l = c.gotC('g').filter((o) => c.exile(o)).map((o) => o.id); }, ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(tamiyo));
S('Each player creates three tapped 1/1 white Warrior creature tokens. The tokens are goaded for as long as ~ remains on the battlefield.', (c) => { const l: number[] = []; for (const p of c.all) for (const x of c.born(() => c.do('Create three tapped 1/1 white Warrior creature tokens.', { p }))) l.push(x.obj.id); time31(c.s, { id: 'warg31', k: 'st', ctl: c.me, src: c.src.id, until: 'bf', d: { ids: l }, nm: c.src.card.name }); c.refresh(); });
P31('warg31', (state, _w, add, d) => { for (const id of d.ids as number[]) { const x = findPerm(state, id); if (x) add(x, { goad15: true } as never); } });
K('Nathan Drake, Treasure Hunter|Whenever', (c) => { const l = c.all.flatMap((p) => c.top(1, p)); c.v.l = l.filter((o) => c.exile(o)).map((o) => o.id); }, ...castOne31('g', (c) => (c.v.l as number[]).map((id) => c.obj(id)).filter((o): o is CardObject => !!o), { any: true, txt: 'quale magia lanci?' }));
S('Create a 1/1 white Human Noble creature token with vanishing 3 and "Prevent all damage that would be dealt to ~."', (c) => { for (const x of c.tokCard({ name: 'Human Noble', type: 'Creature — Human Noble', text: 'Vanishing 3\nPrevent all damage that would be dealt to Human Noble.', p: 1, t: 1, colors: 'W' })) if (!x.time) x.time = 3; });
S('Whenever a creature you control deals combat damage to a player this turn, time travel.', (c) => { temp31(c.s, c.me, c.src.card.name, ['Whenever a creature you control deals combat damage to a player, time travel.']); });
const basics = (c: Ctx) => c.gotC('b');
K('Druid of the Emerald Grove|When', (c) => c.search('b', c.lib().filter((o) => isLand(o) && /\bBasic\b/.test(o.card.typeLine)), { max: 2, txt: 'quali terre base cerchi (fino a due)?' }), (c) => { c.reveal(basics(c)); const r = c.roll(20); c.v.r = r; if (r >= 10 && r < 20 && basics(c).length > 1) c.card('h', basics(c), { min: 1, txt: 'quale metti sul campo TAPpata? (l\'altra in mano)' }); }, (c) => { const l = basics(c); const r = c.v.r as number; const f = r >= 20 ? l : r >= 10 ? (l.length > 1 ? c.gotC('h') : l) : []; for (const o of l) if (f.includes(o)) c.bf(o, c.me, { tapped: true }); else c.put(o, 'hand'); c.shuffle(); });
N('Druid of the Emerald Grove', '9 or less', '10—19', '20', 'Put those cards');
S('Create X Map tokens, where X is one plus the number of opponents who control an artifact.', (c) => c.do('Create X Map tokens.', { x: 1 + c.opps.filter((p) => c.perms('artifact', p).length).length }));
K('Kosei, Penitent Warlord|As long as', { h: { e: 'dmg', self: true, f: 'combat', toP: 'player', ok: (h) => { const w = h.w; const a = h.s.battlefield.filter((x) => x.attachedTo === w.obj.id); return a.some((x) => isType(x.obj, 'Aura') || hasSubtype(x.obj, 'Aura')) && a.some((x) => hasSubtype(x.obj, 'Equipment')) && ((w.counters ?? 0) !== 0 || Object.values(w.named ?? {}).some((n) => n > 0) || !!w.stun); } } }, (c) => { const n = c.n; c.draw(n); for (const p of c.opps) if (p !== c.p) c.dmg(p, n); });
K('Journey to the Lost City|At the beginning', { h: 'At the beginning of your upkeep' }, (c) => { const l = c.top(4).filter((o) => c.exile(o)); c.v.l = l.map((o) => o.id); const r = c.roll(20); c.v.r = r; if (r < 10) c.card('b', l.filter(isLand), { txt: 'quale terra metti sul campo?' }); }, (c) => { const r = c.v.r as number; if (r < 10) { c.bf(c.gotC('b')[0], c.me); return; } if (r < 20) { const n = (c.v.l as number[]).map((id) => c.obj(id)).filter((o) => o && isType(o, 'Creature')).length; for (const x of c.born(() => c.do('Create a 2/2 green Wolf creature token.'))) c.ctr(x, '+1/+1', n); return; } for (const o of c.exiledWith()) if (!IS(o)) c.bf(o, c.me); c.sac(c.self); });
N('Journey to the Lost City', '1—9', '10—19', '20');
S('Look at the top three cards of your library. Exile one of them face down with a hatching counter on it, then put the rest on the bottom of your library in any order.', (c) => c.card('g', c.top(3).sort((a, b) => Number(isType(b, 'Creature')) - Number(isType(a, 'Creature')) || cmcOf(b) - cmcOf(a)), { min: 1, ai: [0], txt: 'quale carta esili con un segnalino schiusa?' }), (c) => { const [o] = c.gotC('g'); const r = c.top(3).filter((x) => x !== o); if (o && c.exile(o)) putXc(o, 'hatching'); c.bottom(r); });
S('You gain 2 life. Look at the top three cards of your library. Exile one of them face down with a hatching counter on it, then put the rest on the bottom of your library in any order.', 'You gain 2 life.', (c) => c.card('g', c.top(3).sort((a, b) => Number(isType(b, 'Creature')) - Number(isType(a, 'Creature')) || cmcOf(b) - cmcOf(a)), { min: 1, ai: [0], txt: 'quale carta esili con un segnalino schiusa?' }), (c) => { const [o] = c.gotC('g'); const r = c.top(3).filter((x) => x !== o); if (o && c.exile(o)) putXc(o, 'hatching'); c.bottom(r); });
K("Dragon-Kami's Egg|Whenever", { h: [{ e: 'die', self: true }, { e: 'die', who: 'you', sp: 'Dragon', other: true }] }, ...castOne31('g', (c) => c.pl().exile.filter((o) => xc(o, 'hatching') > 0 && isType(o, 'Creature')), { free: true }));
K('Power Pack|Whenever', (c) => { const o = c.random(c.gy().filter(IS)); if (!o || !c.exile(o)) return; c.later('myUpkeep', 'PWR31.', o.id); });
S('PWR31', ...castOne31('g', (c) => { const o = c.sub; return o && c.s.players.some((p) => p.exile.includes(o)) ? [o] : []; }, { free: true, ex: true, txt: 'lanci la carta esiliata senza pagarla?' }));
S('For each non-Saga permanent, choose a counter on it. You may put an additional counter of that kind on that permanent.', (c) => { const l = c.perms().filter((x) => !hasSubtype(x.obj, 'Saga')).flatMap((x) => c.allCtrs(x).filter(([, n]) => n > 0).map(([k]) => ({ id: x.obj.id, k, mine: x.controller === c.me }))); c.v.l = l; const bad = (k: string) => /^(?:-1\/-1|stun|doom|time|age|fade|slime|bounty|sleep|ice)$/.test(k); const ai = l.map((y, i) => [y, i] as const).filter(([y]) => y.mine !== bad(y.k)); const seen = new Set<number>(); c.ask('k', l.map((y) => `${nm(c.s, c.perm(y.id)!.obj)}: ${y.k}`), undefined, 0, l.length, ai.filter(([y]) => !seen.has(y.id) && !!seen.add(y.id)).map(([, i]) => i), 'su quali permanenti metti un altro segnalino dello stesso tipo? (uno per permanente)'); }, (c) => { const l = c.v.l as { id: number; k: string }[]; const seen = new Set<number>(); for (const i of c.f.a.k?.i ?? []) { const y = l[i]; if (!y || seen.has(y.id)) continue; seen.add(y.id); c.ctr(c.perm(y.id), y.k); } });
S("Prevent all combat damage that would be dealt this turn. Clash with an opponent. If you win, creatures that player controls don't untap during the player's next untap step.", 'Prevent all combat damage that would be dealt this turn.', (c) => c.who('o', c.opps, { bad: true, txt: 'con quale avversario ti scontri?' }), (c) => { const [p] = c.gotP('o'); if (p === undefined) return; clash21(c.s, c.me, c.src, p); if (Number(c.src.x11?.clashW21) === 1) for (const x of c.perms('creature', p)) c.do("Target creature doesn't untap during its controller's next untap step.", { on: [x] }); });
S('Choose two target players. Until your next turn, each creature they control attacks the other chosen player each combat if able.', (c) => c.who('p', c.all, { max: 2, min: 2, bad: true, txt: 'quali due giocatori si combattono fino al tuo prossimo turno?' }), (c) => { const [a, b] = c.gotP('p'); if (b !== undefined) time31(c.s, { id: 'broth31', k: 'x', ctl: c.me, src: c.src.id, until: 'next', d: { a, b }, nm: c.src.card.name }); });
S("{7}: ~'s controller sacrifices it and draws a card", () => {});
W("Enchanted creature can't attack or block and has \"{7}: ~'s controller sacrifices it and draws a card. Activate only as a sorcery.\"", "Enchanted creature can't attack or block.", 'Enchanted creature has "{7}: HOLD31. Activate only as a sorcery."');
S('HOLD31', (c) => { const w = c.s.battlefield.find((x) => x.attachedTo === c.src.id && x.obj.card.name === 'Hold for Ransom'); if (!w) return; const p = w.controller; if (c.sac(w)) c.draw(1, p); });
const pcs = (c: Ctx) => [...c.all.map((p) => ({ n: c.name(p), id: -1 - p })), ...c.perms().filter((x) => isType(x.obj, 'Planeswalker') || (isCreature(x.obj) && hasSubtype(x.obj, 'Sliver'))).sort((a, b) => Number(b.controller === c.me) - Number(a.controller === c.me)).map((x) => ({ n: nm(c.s, x.obj), id: x.obj.id }))];
S('Prevent the next 1 damage that would be dealt to target player, planeswalker, or Sliver creature this turn.', (c) => { const l = pcs(c); c.v.l = l.map((x) => x.id); c.opt('t', l.map((x) => x.n), { ai: 0, txt: 'chi proteggi?' }); }, (c) => { const id = (c.v.l as number[])[c.i('t')]; const x = id === undefined ? undefined : id < 0 ? c.pl(-1 - id) : c.perm(id); if (x) x.prevent = (x.prevent ?? 0) + 1; });
S('Return target card with foretell from your graveyard to your hand.', (c) => c.card('g', c.gy().filter((o) => /(?:^|\n)Foretell\b/.test(o.card.faces?.[0]?.oracleText ?? o.card.oracleText) || (o.card.faces ?? []).some((f) => /(?:^|\n)Foretell\b/.test(f.oracleText))), { min: 1, txt: 'quale carta con Predire riprendi?' }), (c) => { c.put(c.gotC('g')[0], 'hand'); });
K('Infernal Darkness|Cumulative upkeep', { h: 'At the beginning of your upkeep' }, (c) => { const x = c.self; if (!x) return c.stop(); x.age = (x.age ?? 0) + 1; c.v.n = x.age; if (c.pl().life < x.age) return; c.pay('p', '{B}'.repeat(x.age), { txt: `e ${x.age} punti vita (altrimenti lo sacrifichi)`, ai: c.pl().life > x.age + 6 }); }, (c) => { if (c.v.n !== undefined && c.pl().life >= c.v.n && c.paid('p')) c.lose(c.v.n); else c.sac(c.self); });

// ————— Panglacial Wurm, Recover, Melira, Darigaaz, Hidden Retreat —————
L("While you're searching your library, you may cast ~ from your library", (s) => { (s.x11 ??= {}).pangl31 = true; });
SEARCH31.push((state, p) => {
  const o = state.players[p].library.find((x) => scriptX29(x, 'pangl31'));
  if (!o || !planPayment(state, p, costOf(state, o), undefined, { forObj: o })) return;
  askOpt10(state, p, o, { why: 'pangl31', options: [`Lancia ${o.card.name}`, 'No'], min: 1, max: 1, ai: [0], ids: [o.id, o.id] }, 'lo lanci dal grimorio mentre cerchi?');
});
defineEffect({ id: 'pangl31', resolve: () => true, pick: ({ state, player, picks, ids }) => { const l = state.players[player].library, i = l.findIndex((x) => x.id === ids[0]); if (picks[0] !== 0 || i < 0) return true; const o = l[i]; const plan = planPayment(state, player, costOf(state, o), undefined, { forObj: o }); if (!plan) return true; pay(state, player, plan); l.splice(i, 1); if (!castFreeAsAbility(state, player, o, 'Dal grimorio')) l.splice(i, 0, o); return true; } });
defineEffect({ id: 'gyOk31', resolve: () => true });
L('Recover—Pay half your life, rounded up', (s) => { const e = eff31('REC31.'); if (!e) return false; s.triggers.push({ event: 'log28', filter: { whose: 'any', k28: { e: 'die', who: 'you', sp: 'creature', other: true } }, effects: [c9('gyOk31'), ...e], text: 'Recupero — paga metà dei tuoi punti vita', supported: true } as never); return true; });
S('REC31', (c) => { if (!c.pl(c.src.owner).graveyard.includes(c.src)) return c.stop(); const n = Math.ceil(c.pl().life / 2); c.v.n = n; c.yes('y', `paghi ${n} punti vita per riprendere ${c.src.card.name}? (altrimenti va in esilio)`, { ai: c.pl().life > 12 }); }, (c) => { if (c.y('y')) { c.lose(c.v.n); c.put(c.src, 'hand'); } else c.exile(c.src); });
SBA31.push((state) => {
  const on = rules30<object>(state, 'mel31');
  const m = (st11(state).mel31 ??= {}) as Record<number, { n: number; t: number }>;
  for (const p of state.players) {
    const k = p.poison ?? 0, was = (m[p.id] ??= { n: k, t: -1 });
    if (k > was.n && on.some(([w]) => w.controller === p.id)) { if (was.t === state.turn) p.poison = was.n; else { p.poison = was.n + 1; was.t = state.turn; } if (p.poison !== k) log(state, `Melira: ${p.name} prende ${p.poison - was.n} segnalini veleno invece di ${k - was.n}.`, p.id); }
    was.n = p.poison ?? 0;
  }
});
L("If you would get one or more poison counters, instead you get one poison counter and you can't get additional poison counters this turn", (s) => x30(s, 'mel31', {}));
L('If ~ would die, instead exile it with three egg counters on it', (s) => { (s.x11 ??= {}).egg31 = 3; });
L('At the beginning of your upkeep, if ~ is exiled with an egg counter on it, remove an egg counter from it. Then if ~ has no egg counters on it, return it to the battlefield', () => true);
/** Darigaaz: muore → in esilio con tre segnalini uovo (chiamata dalla regola gy29 sotto). */
D31('hid31', (x) => (!x.np && x.src.id === x.d.o ? 0 : undefined), 1);
S('Prevent all damage that would be dealt by target instant or sorcery spell this turn.', (c) => { const l = c.s.stack.filter((i) => (i.kind === 'spell' || i.castFree) && IS(i.source)).sort((a, b) => Number(b.controller !== c.me) - Number(a.controller !== c.me)); c.ask('s', l.map((i) => i.source.card.name), l.map((i) => i.source.id), 1, 1, [0], 'il danno di quale magia previeni?'); }, (c) => { const id = c.f.a.s?.id[0]; if (id !== undefined) time31(c.s, { id: 'hid31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { o: id }, nm: c.src.card.name }); });

// ————— Dynaheir —————
S("When you next activate an ability that isn't a mana ability this turn by spending four or more mana to activate it, copy that ability. You may choose new targets for the copy.", (c) => time31(c.s, { id: 'dyna31', k: 'x', ctl: c.me, src: c.src.id, until: 'turn', nm: c.src.card.name }));
void [KNOWN_KEYWORDS, list27, parseEffects, sub16, cantBeCountered, destroy, enterBattlefield, permSpec18, parseCost, defineFirstLine, defineSentence29, N31, L30, rule31, run31, you, X31];
