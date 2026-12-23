/** Ondata 31, inneschi su sé stesse: le ultime, con un gancio tutto loro (blocchi scelti, direzioni, emblemi…). */
import { bag, canBlock, isType, log, nm, permValue0, refreshAttachments, st11, tapForMana } from '../game.ts';
import type { CardObject, Permanent } from '../types.ts';
import { delay29, exiledBy29 } from './w29-triggers-lib.ts';
import { K, L30, N, R, S, T, cmcOf, isCreature, isLand } from './w30-trigother-lib.ts';
import { TOK, attachTo, auraTo, blockedBy, ctxOf, now, playIf, watch } from './w31-trigself-lib.ts';
import { defineLine } from './w31-reg-trigself.ts';
import { trattieni } from './w31-trigself-b.ts';
import { LISTEN30 } from './turn-log.ts';
import { scriptFor } from '../abilities.ts';

const avvBlocchi = (c: Parameters<Exclude<Parameters<typeof T>[1], undefined>>[0]) => c.perms('creature').filter((x) => x.controller !== c.me && !x.tapped && c.attackers(c.me).some((a) => c.attacks(a)?.defender === x.controller && canBlock(x, a, c.s)));
K('Odric, Master Tactician', (c) => {
  // L'IA sceglie che nessuno blocchi; l'umano decide per ogni possibile bloccante.
  c.v.b = [];
  if (!c.pl().isHuman) return;
  const l = avvBlocchi(c);
  c.v.b = l.map((x) => x.obj.id);
  l.forEach((x, i) => { const at = c.attackers(c.me).filter((a) => c.attacks(a)?.defender === x.controller && canBlock(x, a, c.s)); c.v[`a${i}`] = at.map((a) => a.obj.id); c.opt(`b${i}`, ['Non blocca', ...at.map((a) => `Blocca ${nm(c.s, a.obj)}`)], { ai: 0, txt: `${nm(c.s, x.obj)} (${c.name(x.controller)}):` }); });
}, (c) => { const b = (c.v.b as number[]).flatMap((id, i) => { const k = c.i(`b${i}`); return k > 0 ? [{ blocker: id, attacker: (c.v[`a${i}`] as number[])[k - 1] }] : []; }); st11(c.s).odric31 = { t: c.s.turn, me: c.me, b }; c.log(`${c.name()} sceglie come bloccano le creature.`); c.later('eoc', 'odricFine31', c.src.id); });
L30('odricFine31', (c) => { delete st11(c.s).odric31; });
L30('mirriFine31', (c) => { delete st11(c.s).mirri31; });
K('Mirri, Weatherlight Duelist|Whenever ~ attacks', (c) => { st11(c.s).mirri31 = { t: c.s.turn, me: c.me }; c.later('eoc', 'mirriFine31', c.src.id); });
K('Mystic Barrier|When ~ enters', { h: ['When ~ enters', 'At the beginning of your upkeep'] }, (c) => c.opt('d', ['Sinistra (il prossimo di turno)', 'Destra (il precedente)'], { ai: 0, txt: 'scegli una direzione.' }), (c) => { if (c.self) bag(c.self).direzione31 = c.i('d') === 1 ? -1 : 1; });
N('Mystic Barrier', 'Each player may attack only the nearest opponent');
K('Cass, Hand of Vengeance|Whenever ~ or another', { h: { e: 'die', who: 'you', sp: 'creature' } }, (c) => { const l = (c.sub?.x11?.attL31l ?? []) as number[]; const eq = l.map((i) => c.perm(i)).filter((x): x is Permanent => !!x && c.is(x, 'Equipment')); const au = c.gy('Aura').filter((o) => l.includes(o.id)); c.v.eq = eq.map((x) => x.obj.id); c.v.au = au.map((o) => o.id); if (!l.length || !(eq.length || au.length)) return c.stop(); c.pick('x', c.legal('creature'), { txt: 'a quale creatura assegni le Aure e gli Equipaggiamenti?' }); }, (c) => { const [x] = c.got('x'); if (!x) return; c.card('a', (c.v.au as number[]).map((i) => c.obj(i)!), { max: 99, txt: 'quali Aure riporti?' }); c.pick('e', (c.v.eq as number[]).map((i) => c.perm(i)).filter((y): y is Permanent => !!y), { min: 0, max: 99, txt: 'quali Equipaggiamenti assegni?' }); }, (c) => { const [x] = c.got('x'); for (const o of c.gotC('a')) auraTo(c, o, x); for (const e of c.got('e')) attachTo(c, e, x); });
const MALEDIZIONE = TOK({ name: "Selenia's Curse", type: 'Legendary Enchantment — Aura Curse', text: 'Enchant player\nIf enchanted player would lose life, they lose twice that much life instead.', colors: 'B' });
K('Selenia, the Cursed Heart|When ~ dies', T('opponent', (c) => { const at = c.s.stack.length; for (const x of c.tokCard(MALEDIZIONE)) { x.enchantedPlayer = c.tp; c.s.stack = c.s.stack.filter((i, k) => k < at || !(i.choice && i.source.id === x.obj.id)); c.log(`Selenia's Curse è assegnata a ${c.name(c.tp)}.`); } refreshAttachments(c.s); }));
K('Airtight Alibi|When ~ enters', (c) => { const h = c.host; if (!h) return; c.tap(h, false); c.pump(h, 0, 0, 'hexproof'); if (h.x11?.susp21) { delete h.x11.susp21; c.log(`${nm(c.s, h.obj)} non è più sospettata.`); } c.refresh(); });
R("Airtight Alibi|Enchanted creature gets +2/+2 and can't", 'Enchanted creature gets +2/+2.');
K('Case File Auditor|When ~ enters', { h: ['When ~ enters', { e: 'caso31', who: 'you' }] }, (c) => { const cs = c.top(6); c.v.l = cs.map((o) => o.id); c.card('g', cs.filter((o) => isType(o, 'Enchantment')), { txt: 'quale incantesimo riveli e prendi in mano?' }); }, (c) => { const [o] = c.gotC('g'); if (o) { c.reveal([o]); c.put(o, 'hand'); } c.bottom((c.v.l as number[]).map((i) => c.obj(i)!).filter((x) => x && x !== o)); });
L30('ippopotamo31', (c) => c.mana('C'.repeat(c.n)));
K('Pygmy Hippo', { h: { e: 'unblk', self: true } }, (c) => { c.v.p = c.p; c.yes('y', `${c.name(c.p)} TAPpa le sue terre e perde il mana? (niente danno da combattimento)`, { ai: c.perms('land', c.p).filter((x) => !x.tapped).length >= 3 }); }, (c) => { if (!c.y('y')) return; const q = c.pl(c.v.p); for (const x of c.perms('land', c.v.p).filter((y) => !y.tapped)) { try { tapForMana(c.s, c.v.p, x); } catch { /* terra senza mana */ } } const n = q.manaPool.length; q.manaPool = []; c.log(`${q.name} perde ${n} mana.`); if (c.self) bag(c.self).noCombatDmg = c.s.turn; if (n) delay29(c.s, { w: 'myMain', p: c.me, src: c.src, e: [{ kind: 'c9', id: 'k30l', s: 'ippopotamo31' } as never], text: `${c.src.card.name}: aggiunge {C}`, amount: n }); });
K('Wall of Caltrops', { h: 'Whenever ~ blocks' }, (c) => { for (const a of blockedBy(c, c.src.id)) { const l = c.s.blocks.filter((b) => b.attacker === a.obj.id && b.blocker !== c.src.id).map((b) => c.perm(b.blocker)).filter((x): x is Permanent => !!x); if (l.length && l.every((x) => c.is(x, 'Wall'))) c.pump(c.self, 0, 0, 'banding'); } });
// Carte da draft: nessuno ha annotato nomi, quindi l'innesco non trova nulla.
K('Spire Phantasm', { h: 'When ~ enters' }, () => {});
K('Smuggler Captain|When ~ enters', (c) => c.yes('y', 'cerchi nel grimorio? (nessun nome è stato annotato: si mescola soltanto)', { ai: false }), (c) => { if (c.y('y')) c.shuffle(); });
// ————— Valki // Tibalt —————
K('Valki, God of Lies // Tibalt, Cosmic Impostor|When ~ enters', (c) => { for (const p of c.opps) { c.reveal(c.hand('', p), p); c.card(`p${p}`, c.hand('creature', p), { min: 1, txt: `quale creatura di ${c.name(p)} esili?` }); } }, (c) => { for (const p of c.opps) trattieni(c, c.gotC(`p${p}`)[0]); });
S('Choose a creature card exiled with ~ with mana value X. ~ becomes a copy of that card.', (c) => c.card('g', c.exiledWith().filter((o) => isCreature(o) && cmcOf(o) === (c.item.x ?? 0)), { min: 1, txt: 'di quale creatura diventa una copia?' }), (c) => { const [o] = c.gotC('g'); if (o) c.become(c.self, o, 'perm'); });
defineLine((script, line) => { if (!/^As ~ enters, you get an emblem with "You may play cards exiled with [^"]+, and you may spend mana as though it were mana of any color to cast those spells\."$/.test(line)) return false; (script.x11 ??= {}).tibalt31 = 1; return true; });
now('tibalt31', (h) => h.ev.e === 'exIn' || h.ev.e === 'mantiene31', (c) => { const l = exiledBy29(c.s, c.src.id).filter((o: CardObject) => !(c.s.impulse10 ?? []).some((e) => e.obj === o.id && e.player === c.me)); if (l.length) playIf(c, l, { until: 'exiled', anyColor: true }); });
LISTEN30.push((state, ev) => { if (ev.e !== 'enter' || ev.o === undefined) return; const x = state.battlefield.find((y) => y.obj.id === ev.o); if (!x || x.obj.faceDown || !scriptFor(x.obj.card).x11?.tibalt31) return; log(state, `${state.players[x.controller].name} ottiene l'emblema di ${nm(state, x.obj)}.`, x.controller); watch(ctxOf(state, x.controller, x.obj), 'tibalt31', { until: 'ever', once: false }); });
void isLand; void permValue0;
