/** Ondata 31, area "statics1": primo blocco di carte (vedi w31-statics1-lib.ts). */
import { KNOWN_KEYWORDS, cond18, list27 } from '../abilities.ts';
import { askOpt10, bag, castSpec16, cmcOf, exiledWith25, findPerm, hasKw, hasSubtype, isCreature, isLand, isType, log, nm, opponents, permSpec18, permValue0, power, pushStack, refreshAttachments, st11, toughness } from '../game.ts';
import type { CardObject, Permanent } from '../types.ts';
import { takeControl } from './control.ts';
import { fight } from './damage.ts';
import { exileToPlay } from './impulse.ts';
import { log28 } from './turn-log.ts';
import { defineEffect } from './w31-reg-statics.ts';
import { x30 } from './w30-statics-lib.ts';
import { type Ctx, IS, K, T, types } from './w30-trigother-lib.ts';
import { C31, D31, E31, L, P31, Q31, S31 as S, W, X31, castOne31, ctx31, end31, temp31, time31 } from './w31-statics1-lib.ts';

/** La forza (o la costituzione) scritta su una carta. */
const n0 = (v: string | undefined) => { const k = parseInt(v ?? '0', 10); return Number.isFinite(k) ? k : 0; };
const face = (o: CardObject) => o.card.faces?.[0] ?? o.card;

// ————— righe dette in un altro modo —————
L('• Temur — Creatures you control get +1/+0 and have trample and haste', (s) => x30(s, 'st29', { w: [{ k: 'grp', who: 'you', sp: 'creature' }], c: 'siege23:Temur', p: 1, t: 0, kws: ['trample', 'haste'] }));
C31('equipped creature is blocking or blocked by a Goblin or Orc', ({ state, perm }) => {
  const h = perm?.attachedTo;
  return h !== undefined && state.blocks.some((b) => { const y = b.blocker === h ? b.attacker : b.attacker === h ? b.blocker : undefined; const x = y === undefined ? undefined : findPerm(state, y); return !!x && (hasSubtype(x.obj, 'Goblin') || hasSubtype(x.obj, 'Orc')); });
});
W('As long as you control your commander, ~ gets +2/+2 and other creatures you control get +2/+2 and have trample', 'As long as you control your commander, ~ gets +2/+2.', 'As long as you control your commander, other creatures you control get +2/+2 and have trample.');
W('As long as you control your commander, ~ gets +2/+2 and creatures you control have vigilance', 'As long as you control your commander, ~ gets +2/+2.', 'As long as you control your commander, creatures you control have vigilance.');
W('Madness—Pay six {C}', 'Madness {C}{C}{C}{C}{C}{C}');
W('Spells you cast with mana value 5 or greater cost {1} less to cast and can\'t be countered', 'Spells you cast with mana value 5 or greater cost {1} less to cast.', "Spells you cast with mana value 5 or greater can't be countered.");
C31('you have six or more unspent mana', ({ state, me }) => state.players[me].manaPool.length >= 6);
W('Creatures you control have "{T}: Add {U} or {R}. Spend this mana only to cast an instant or sorcery spell or to gain a Class level."', 'Creatures you control have "{T}: Add {U} or {R}. Spend this mana only to cast an instant or sorcery spell or activate an ability of a Class source."');
W('If another creature would deal combat damage to equipped creature, it deals double that damage to equipped creature instead', 'If another creature would deal combat damage to equipped creature, it deals double that damage instead.');
L('Non-Horror creatures with slime counters on them lose all abilities and have base power and toughness 2/2', (s) => x30(s, 'st29', { w: [{ k: 'grp', ctr: 'slime', sp: 'non-Horror creature' }], m: { lose: true }, b: [2, 2], b0: true }));
W("Human creatures you control have \"{T}: Add one mana of any of ~'s colors.\"", 'Human creatures you control have "{T}: Add {G} or {W}."');
W("Enchanted creature's controller may have it assign its combat damage as though it weren't blocked", "Enchanted creature has \"You may have ~ assign its combat damage as though it weren't blocked.\"");
W('Equip—Pay {3} or remove a counter from ~', 'Equip {3}', 'Equip—Remove a counter from ~');
W('Equipped creature gets +0/+2 and has hexproof and "Whenever a creature with deathtouch blocks or becomes blocked by ~, destroy that creature."', 'Equipped creature gets +0/+2 and has hexproof.', 'Equipped creature has "Whenever ~ blocks or becomes blocked by a creature with deathtouch, destroy that creature."');
L('If a triggered ability of another Shrine you control triggers while you control six or more Shrines, that ability triggers an additional time', (s) => { const c = cond18('you control six or more Shrines'); return !!c && list27(s, 'trig29', { g: [{ k: 'grp', who: 'you', other: true, sp: 'Shrine' }], c }); });
const escape = (sp: string) => (s: Parameters<Parameters<typeof L>[1]>[0]) => x30(s, 'zone29', { z: 'gy', sp, g: 'Escape—{COST}, Exile three other cards from your graveyard', mvx: 0 });
L("Each enchantment card in your graveyard has escape. The escape cost is equal to the card's mana cost plus exile three other cards from your graveyard", escape('enchantment'));
L("Each Dinosaur card in your graveyard has escape. The escape cost is equal to the card's mana cost plus exile three other cards from your graveyard", escape('Dinosaur'));
W('If a source you control would deal noncombat damage to a permanent or player while there are four or more card types among cards in your graveyard, it deals double that damage instead', 'As long as there are four or more card types among cards in your graveyard, if a source you control would deal noncombat damage to a permanent or player, it deals double that damage instead.');
W('Unrivaled Lethality — Double all damage ~ would deal', 'Double all damage ~ would deal.');
W('Double all damage ~ would deal', 'If ~ would deal damage, it deals double that damage instead.');
L("All cards that aren't on the battlefield, spells, and permanents are the chosen color in addition to their other colors", (s) => x30(s, 'col30', { ch: true }));
W('Equipped creature gets +X/+1, where X is the number of artifacts you control', 'Equipped creature gets +X/+0, where X is the number of artifacts you control.', 'Equipped creature gets +0/+1.');

// ————— Walk-In Closet // Forgotten Cellar, Magus of the Will —————
const WILL = 'If a card would be put into your graveyard from anywhere, exile it instead';
K('Walk-In Closet // Forgotten Cellar|When you unlock this door', { h: 'When you unlock this door' }, (c) => { temp31(c.s, c.me, 'Forgotten Cellar', ['You may cast spells from your graveyard', WILL]); });
L('You may cast spells from your graveyard', (s) => x30(s, 'gyx29', { sp: '' }));
S('Until end of turn, you may play lands and cast spells from your graveyard. If a card would be put into your graveyard from anywhere this turn, exile that card instead.', (c) => { temp31(c.s, c.me, c.src.card.name, ['You may play lands and cast spells from your graveyard', WILL]); });

// ————— danno raddoppiato, spostato, sostituito —————
D31('dblP31', (x) => (x.vic === x.d.p ? x.n * 2 : undefined));
K('Lightning, Army of One', (c) => time31(c.s, { id: 'dblP31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'next', d: { p: c.p }, nm: c.src.card.name }));
const dblEp = D31('dblEp31', (x) => (x.w?.enchantedPlayer === x.vic ? x.n * 2 : undefined));
L('If a source would deal damage to the chosen player or a permanent they control, it deals double that damage instead', (s) => dblEp(s));
D31('jeska31', (x) => (x.combat && x.src.id === x.d.o && !x.tp && x.vic !== x.me ? x.n * 3 : undefined));
S('Choose target creature. Until your next turn, if that creature would deal combat damage to one of your opponents, it deals triple that damage to that player instead.', T('creature', (c) => time31(c.s, { id: 'jeska31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'next', d: { o: c.t!.obj.id }, nm: c.src.card.name }), 'mine'));
/** Il danno a una creatura diventa segnalini +1/+1. */
D31('toCtr31', (x) => { if (x.np || x.tp?.obj.id !== x.d.o) return; log(x.state, `${nm(x.state, x.tp!.obj)}: ${x.n} danni prevenuti.`, x.me); ctx31(x.state, x.me, x.tp!.obj).ctr(x.tp, '+1/+1', x.n); return 0; }, 1);
K('Gatta and Luzzu', T('creature you control', (c) => time31(c.s, { id: 'toCtr31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { o: c.t!.obj.id }, nm: c.src.card.name })));
const socr = D31('socr31', (x) => {
  if (x.np || !x.combat || x.tp || x.src.id !== x.w?.obj.id) return;
  const k = Math.floor(x.n / 2);
  log(x.state, `${nm(x.state, x.src)}: ${x.n} danni prevenuti.`, x.me);
  const c = ctx31(x.state, x.me, x.src);
  c.draw(k, x.w.controller); c.draw(k, x.vic);
  return 0;
}, 1);
const SOCR = "If ~ would deal combat damage to a player, prevent that damage. ~'s controller and that player each draw half that many cards, rounded down";
L(SOCR, (s) => socr(s));
S(`Until end of turn, target creature gains "${SOCR}."`, T('creature', (c) => c.mod(c.t, { txt: [SOCR] }, 'eot')));
const kharn = D31('kharn31', (x) => {
  if (x.np || !x.w || x.tp !== x.w) return;
  log(x.state, `${nm(x.state, x.w.obj)}: ${x.n} danni prevenuti.`, x.me);
  const os = opponents(x.state, x.me).sort((a, b) => a.life - b.life);
  if (os.length) askOpt10(x.state, x.me, x.w.obj, { why: 'kharn31', options: os.map((p) => p.name), min: 1, max: 1, ai: [0], ids: os.map((p) => p.id) }, 'quale avversario ne prende il controllo?');
  return 0;
}, 1);
defineEffect({ id: 'kharn31', resolve: () => true, pick: ({ state, src, ids, picks }) => { const x = src && findPerm(state, src.id); if (x && picks.length) takeControl(state, ids[picks[0]], x); return true; } });
L('The Betrayer — If damage would be dealt to ~, prevent that damage and an opponent of your choice gains control of it', (s) => kharn(s));
L('Sigil of Corruption — When you lose control of ~, draw two cards', (s) => x30(s, 'lose31', { t: 'Draw two cards.' }));
L("As long as you're the monarch, damage doesn't cause you to lose life", (s) => x30(s, 'noLoss31', { k: 'mon' }));

// ————— inneschi —————
K('Selfless Squire|Whenever damage that would', { h: { e: 'prev31', who: 'you' } }, (c) => c.ctr(c.self, '+1/+1', c.n));
K('Emet-Selch of the Third Seat', { h: 'Whenever an opponent loses life' }, (c) => { if (c.done) c.stop(); }, ...castOne31('g', (c) => c.gy().filter(IS), { ex: true, txt: 'quale istantaneo o stregoneria lanci dal cimitero?', after: (c) => c.did() }));
const FISH = 'Kraken or Leviathan or Merfolk or Octopus or Serpent';
L('LEVIA31', (s) => { s.triggers.push({ event: 'log28', filter: { whose: 'any', k28: { e: 'attack', sp: FISH } }, effects: [{ kind: 'draw', n: 1 }], text: 'Quando attacca un mostro marino, pesca una carta.', supported: true } as never); });
S('Until end of turn, whenever a Kraken, Leviathan, Merfolk, Octopus, or Serpent attacks, draw a card.', (c) => { temp31(c.s, c.me, 'Summon: Leviathan', ['LEVIA31']); });
const DIE = new Set(['dies', 'creatureDies', 'permDies', 'leaves16', 'equippedDies', 'enchDies16', 'gyBf']);
/** Una creatura che muore ha fatto innescare l'abilità? */
const byDeath = (state: Parameters<typeof log28>[0], event: string, cause: CardObject | undefined) => (DIE.has(event) && !!cause && isType(cause, 'Creature')) || (event === 'log28' && ((e) => !!e && ['die', 'leave'].includes(e.e) && /\bCreature\b/.test(e.c?.typeLine ?? ''))(log28(state).ev.at(-1)));
const masa = X31('masa31', ({ state, w, src, event, cause }) => (src.id === w.obj.id || (src.card.typeLine === 'Emblem' && src.owner === w.controller)) && byDeath(state, event, cause));
L('If a creature dying causes a triggered ability of ~ or an emblem you own to trigger, that ability triggers an additional time', (s) => masa(s));
K('Dire Fleet Daredevil', (c) => c.card('g', c.opps.flatMap((p) => c.gy('', p)).filter(IS), { min: 1, txt: 'quale istantaneo o stregoneria esili e puoi lanciare?' }), (c) => { const [o] = c.gotC('g'); if (!o) return; c.play([o], { until: 'turn', anyColor: true }); bag(o).exSelf20 = c.s.turn; });
S('Tap target creature defending player controls. If that creature has greater power than ~, put a number of +1/+1 counters on ~ equal to the difference.', (c) => { const d = c.def(c.src.id); c.pick('t', c.legal('creature').filter((x) => x.controller === d), { bad: true, txt: 'quale creatura TAPpi?' }); }, (c) => { const [x] = c.got('t'); if (!x) return; c.tap(x); const k = c.pow(x) - c.pow(c.self); if (c.self && k > 0) c.ctr(c.self, '+1/+1', k); });
S('It and other creatures you control that share a creature type with it each get +2/+0 and gain undying until end of turn.', (c) => { const me = c.self; if (!me) return; for (const x of c.creatures()) if (x === me || c.kin(x.obj, me.obj)) c.pump(x, 2, 0, 'undying'); });
K('Halo Forager', (c) => { const m = c.maxMana(); const cs = c.all.flatMap((p) => c.gy('', p)).filter((o) => IS(o) && cmcOf(o) <= m); if (!cs.length) return c.stop(); c.v.l = cs.map((o) => o.id); c.amount('x', m, 'quanto mana paghi ({X})? Poi lanci gratis un istantaneo o stregoneria con quel valore di mana.', { ai: Math.max(...cs.map(cmcOf)) }); }, (c) => c.pay('p', `{${c.amt('x')}}`), (c) => { if (!c.paid('p')) return c.stop(); }, ...castOne31('g', (c) => c.all.flatMap((p) => c.gy('', p)).filter((o) => IS(o) && cmcOf(o) === c.amt('x')), { free: true, ex: true }));
K('Grothama, All-Devouring|Other creatures have', { h: { e: 'attack', sp: 'creature', other: true } }, (c) => { if (!c.subP || !c.self) return c.stop(); const a = c.subP, g = c.self; c.yes('y', `fai combattere ${nm(c.s, a.obj)} con ${nm(c.s, g.obj)}?`, { p: a.controller, ai: a.controller !== g.controller && (hasKw(a.obj, 'deathtouch') || power(a) >= toughness(g) - g.damage) }); }, (c) => { if (c.y('y') && c.subP && c.self) fight(c.s, c.subP.controller, c.subP, c.self); });
K('Grothama, All-Devouring|When', { h: 'When ~ leaves the battlefield' }, (c) => { for (const p of c.all) c.draw(c.evs('dmg', (e) => e.to === c.src.id && e.p === p).reduce((n, e) => n + (e.n ?? 0), 0), p); });
C31('~ dealt damage to another creature this turn', ({ state, perm }) => !!perm && log28(state).ev.some((e) => e.e === 'dmg' && e.o === perm.obj.id && e.to !== undefined && e.to !== perm.obj.id && /\bCreature\b/.test(e.toC?.typeLine ?? '')));
W('Equipped creature gets +0/+2, is a Wizard in addition to its other types, and has "Whenever ~ attacks, exile up to one target instant or sorcery card from defending player\'s graveyard. If you do, copy it. You may cast the copy by paying {3} rather than paying its mana cost."', 'Equipped creature gets +0/+2 and is a Wizard in addition to its other types.', 'Equipped creature has "Whenever ~ attacks, exile up to one target instant or sorcery card from defending player\'s graveyard. If you do, copy it. You may cast the copy by paying {3} rather than paying its mana cost."');
S("Exile up to one target instant or sorcery card from defending player's graveyard. If you do, copy it. You may cast the copy by paying {3} rather than paying its mana cost.", (c) => { const d = c.def(c.src.id); if (d === undefined) return c.stop(); c.card('g', c.gy('', d).filter(IS), { txt: 'quale istantaneo o stregoneria esili?' }); }, (c) => { const [o] = c.gotC('g'); if (!o || !c.exile(o)) return c.stop(); c.v.o = o.id; c.pay('p', '{3}', { txt: `lanci la copia di ${o.card.name}?` }); }, (c) => { const o = c.obj(c.v.o); if (o && c.paid('p')) c.freeCopy(o); });

// ————— Urabrask: la prossima pescata —————
Q31('urab31', ({ state, p, d, r }) => { if (p !== d.p || !r) return false; end31(state, r); const o = state.players[p].library[0]; if (o) { exileToPlay(state, p, [o], { until: 'turn' }); log(state, `Urabrask: ${state.players[p].name} esilia ${o.card.name} invece di pescare e può giocarla in questo turno.`, p); } return true; });
K("Urabrask, Heretic Praetor|At the beginning of each opponent's", { h: "At the beginning of each opponent's upkeep" }, (c) => time31(c.s, { id: 'urab31', k: 'draw', ctl: c.me, src: c.src.id, until: 'turn', d: { p: c.s.active }, nm: c.src.card.name }));
const asmo = Q31('asmo31', ({ state, p, me, w }) => { if (p !== me || !w) return false; const o = state.players[p].library.shift(); if (!o) return true; state.players[p].exile.push(o); ((bag(w).exw25 ??= []) as number[]).push(o.id); log(state, `${nm(state, w.obj)}: una carta va in esilio a faccia in giù invece di essere pescata.`, p); return true; });
L('Binding Contract — If you would draw a card, exile the top card of your library face down instead', (s) => asmo(s));
S("Return all cards exiled with ~ to their owner's hand and you lose that much life.", (c) => { const cs = c.exiledWith(); let k = 0; for (const o of cs) if (c.put(o, 'hand')) k++; c.log(`Tornano in mano ${k} carte.`); c.lose(k); });

// ————— effetti continui —————
const dupl = P31('dupl31', (state, w, add) => {
  const l = exiledWith25(state, w);
  const last = l.filter((o) => isType(o, 'Creature')).at(-1);
  if (!last) return;
  const f = face(last);
  add(w, { m29: [{ add: (f.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean) }] } as never);
  bag(w).base21 = { p: n0(f.power), t: n0(f.toughness) };
});
L("As long as a card exiled with ~ is a creature card, ~ has the power, toughness, and creature types of the last creature card exiled with it. It's still a Shapeshifter", (s) => dupl(s));
/** "~ isn't a creature": perde il tipo e i sottotipi di creatura. */
const noCre = P31('noCre31', (state, w, add, d) => {
  if (d.k === 'gy' ? state.players[w.controller].graveyard.length >= d.n : false) return;
  const l = typesOf(w);
  add(w, { m29: [{ types: l, subs: [] }] } as never);
});
const typesOf = (w: Permanent) => types(w.obj).filter((t) => t !== 'Creature').map((t) => t.toLowerCase());
L("As long as there are fewer than eight cards in your graveyard, ~ isn't a creature", (s) => noCre(s, { k: 'gy', n: 8 }));
const luxi = P31('luxi31', (state, w, add) => { const h = w.attachedTo === undefined ? undefined : findPerm(state, w.attachedTo); if (!h) return; const l = types(h.obj).filter((t) => t !== 'Planeswalker' && t !== 'Creature').map((t) => t.toLowerCase()); const subs = (h.obj.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean); add(h, { m29: [{ types: [...l, 'creature'], subs }] } as never); });
L("Equipped permanent isn't a planeswalker and is a creature in addition to its other types", (s) => { luxi(s); (s.x11 ??= {}).eqAny31 = true; });
L('Equip planeswalker {1}', (s) => { s.activated.push({ text: 'Equip planeswalker {1}', mana: '{1}', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: true, effects: [{ kind: 'attach', target: 'planeswalker you control' }] } as never); });
/** Per un po': permanenti che diventano altro finché controlli la fonte. */
P31('wall31', (state, w, add, d) => { if (w.controller !== d.ctl) return; for (const id of d.ids as number[]) { const x = findPerm(state, id); if (!x) continue; add(x, { keywords: ['defender'], m29: [{ add: ['creature', 'Wall'] }] } as never); bag(x).base21 = { p: 0, t: 4 }; } });
S('For each opponent, up to one target noncreature artifact they control becomes a 0/4 Wall artifact creature with defender for as long as you control ~.', ...[0, 1, 2, 3, 4].map((i) => (c: Ctx) => { c.v.w = [...((c.v.w as number[] | undefined) ?? []), ...(i ? c.got(`a${i - 1}`).map((x) => x.obj.id) : [])]; const p = c.opps[i]; if (p !== undefined) c.pick(`a${i}`, c.legal('artifact').filter((x) => x.controller === p && !isCreature(x.obj)), { min: 0, bad: true, txt: `quale artefatto di ${c.name(p)} diventa un Muro 0/4?` }); else if (!c.v.done) { c.v.done = true; if ((c.v.w as number[]).length) time31(c.s, { id: 'wall31', k: 'st', ctl: c.me, src: c.src.id, until: 'bf', d: { ids: c.v.w, ctl: c.me }, nm: c.src.card.name }); c.refresh(); } }));

// ————— pezzi per una carta sola —————
L("Triggered abilities you control can't cause you to sacrifice or exile creature tokens you control", (s) => x30(s, 'keepTok31', {}));
L('Mana abilities of ~ cost an additional 1 life to activate', (s) => x30(s, 'manaLife31', {}));
L('As long as ~ is untapped, each spell that would cost less than three mana to cast costs three mana to cast', (s) => x30(s, 'tri31', {}));
L('Other creatures with the same name as ~ are goaded', (s) => x30(s, 'goad31', {}));
L('You gain life rather than lose life from radiation', (s) => x30(s, 'rad31', {}));
L('As you cascade, you may put a land card from among the exiled cards onto the battlefield tapped', (s) => x30(s, 'casc31', {}));
S('Target player adds two mana of any one color. The next spell they cast this turn has cascade.', T('player', (c) => { c.v.p = c.tp; c.color('k', { p: c.tp }); }), (c) => { const p = c.v.p as number; c.mana(c.gotColor('k').repeat(2), p); time31(c.s, { id: 'casc31', k: 'x', ctl: p, src: c.src.id, until: 'turn', nm: 'Bigger on the Inside' }); });
S('Choose target creature you control. Until end of turn, double its power and toughness and it gains trample.', T('creature you control', (c) => c.pump(c.t, c.pow(c.t), c.tou(c.t), 'trample')));
L('FREEGR31', (s) => x30(s, 'free29', { sp: 'red creature or green creature', free: true, once: 'turn' }));
S('The next red or green creature spell you cast this turn can be cast without paying its mana cost.', (c) => { const em = temp31(c.s, c.me, 'World War Hulk', ['FREEGR31']); time31(c.s, { id: 'nextFree31', k: 'x', ctl: c.me, src: c.src.id, until: 'turn', d: { em, sp: 'red creature or green creature' }, nm: 'World War Hulk' }); });
K('Gift of Doom|As ~ is turned face up', { h: 'When ~ is turned face up' }, (c) => c.pick('t', c.legal('creature'), { min: 0, txt: 'a quale creatura la assegni?' }), (c) => { const [x] = c.got('t'); const me = c.self; if (!me) return; if (x) { me.attachedTo = x.obj.id; c.refresh(); } else { c.log(`${nm(c.s, me.obj)} non incanta nulla: va nel cimitero.`); c.sac(me); } });
const deadp = E31('deadp31', (state, x, _d, ask) => {
  const l = state.battlefield.filter((y) => y !== x && isCreature(y.obj) && !y.obj.token && !y.obj.faceDown).sort((a, b) => Number(b.controller !== x.controller) - Number(a.controller !== x.controller) || face(b.obj).oracleText.length - face(a.obj).oracleText.length || permValue0(b) - permValue0(a));
  ask({ options: l.map((y) => y.obj.card.name), ids: l.map((y) => y.obj.id), min: 0, ai: l[0] && l[0].controller !== x.controller && face(l[0].obj).oracleText ? [0] : [], txt: 'con quale creatura scambi il riquadro di testo?' });
}, (state, x, [id]) => {
  const y = id === undefined ? undefined : findPerm(state, id);
  if (!y) return;
  const own = (o: CardObject) => { const f = face(o); return f.oracleText.split('\n').filter(Boolean).map((l) => l.split(f.name).join('~').split(f.name.split(',')[0]).join('~')); };
  const [a, b] = [own(x.obj), own(y.obj)];
  const c = ctx31(state, x.controller, x.obj);
  // Le righe di sole parole chiave ("Flying, vigilance") passano come parole chiave.
  const mod = (l: string[]) => { const kws: string[] = [], txt: string[] = []; for (const t of l) { const ks = t.split(/, |; /).map((k) => k.toLowerCase()); if (ks.every((k) => (KNOWN_KEYWORDS as readonly string[]).includes(k))) kws.push(...ks); else txt.push(t); } return { lose: true, kws, txt } as never; };
  c.mod(x, mod(b), 'perm'); c.mod(y, mod(a), 'perm');
  log(state, `${nm(state, x.obj)} e ${nm(state, y.obj)} si scambiano i riquadri di testo.`, x.controller);
});
L("As ~ enters, you may exchange ~'s text box and another creature's", (s) => deadp(s));
void [castSpec16, isLand, permSpec18, pushStack, refreshAttachments, st11, Q31];
