/** Ondata 31, area activated: primo blocco. */
import { cond18 } from '../abilities.ts';
import { addTemp, bag, colorsOf, creaturesOf, findPerm, hasKw, log, st11 } from '../game.ts';
import type { CardObject } from '../types.ts';
import { A, C9, D, E, emb, fx, K, L, L30, P, S, T, T2, T31, X, type Ctx, cmcOf, exileWith, hurt, isCreature, isLand, isPerm, isType, kin, pin, pinned, power, sacd, seq, share, tgIt, toughness } from './w31-activated-lib.ts';
import { getPaid, paidIds } from './w31-activated-costs.ts';
import { askName, castGy, data, forbid, gotName, lockPhase, must, name1, setDir, waitTest, when, whenGone } from './w31-activated-rt.ts';

const legend = (o: { card: { typeLine: string } }) => /\bLegendary\b/.test(o.card.typeLine);

A('The Eternal Wanderer|+1', T('artifact or creature', (c) => { const x = c.t; if (!x) return; const id = x.obj.id, p = x.obj.owner; if (c.exile(x)) c.later('myEnd', 'torna30', id, { p }); }, undefined, true));
A('The Eternal Wanderer|−4', (c) => { for (const p of c.all) c.pick(`k${p}`, c.creatures(p), { txt: `quale creatura tiene ${c.name(p)}?`, ai: [0], bad: p !== c.me }); }, (c) => { for (const p of c.all) { const keep = c.got(`k${p}`); for (const x of [...c.creatures(p)]) if (!keep.includes(x)) c.sac(x); } });
A('Wand of Wonder|{4}', (c) => { const r = c.roll(20); c.v.x = r < 10 ? 1 : r < 20 ? 2 : 3; const hits: number[] = []; for (const p of c.opps) { const u = c.until((o) => isType(o, 'Instant') || isType(o, 'Sorcery'), p); c.reveal(u.all, p); for (const o of u.rest) void o; if (u.hit) { hits.push(u.hit.id); c.exile(u.hit); } c.shuffle(p); } c.v.h = hits; c.card('m', hits.map((i) => c.obj(i)!), { max: c.v.x, txt: 'quali magie lanci senza pagarle?' }); }, (c) => { for (const o of c.gotC('m')) c.free(o); });
for (const r of ['1—9', '10—19', '20']) L(`Wand of Wonder|${r}`);
A('Tamiyo, Field Researcher|+1', T('creature', (c) => { c.v.a = c.t ? [c.t.obj.id] : []; }, undefined, true), T2('creature', (c) => { const ids = [...(c.v.a ?? []), ...(c.t ? [c.t.obj.id] : [])]; if (ids.length) when(c, { e: 'dmg', ids, f: 'combat', until: 'next', many: true }, 'Draw a card.'); }, { opt: true }));
A("Biomancer's Familiar", T('creature', (c) => { if (c.t) { bag(c.t).adapt31 = c.s.turn; c.log(`${c.t.obj.card.name} potrà adattarsi come se non avesse segnalini.`); } }, 'mine'));
A('Hope of Ghirapur', T31('player', (t) => hurt(t, t.q, true), (c) => { forbid(c, { p: c.tp!, sp: 'noncreature', until: 'next' }); c.log(`${c.name(c.tp!)} non può lanciare magie non creatura.`); }));
A('Shay Cormac|{1}', (c) => { for (const x of c.perms()) if (x.controller !== c.me) c.mod(x, { lk: ['hexproof', 'indestructible', 'shroud', 'ward'] as never, rm31: ['protection', 'ward', 'hexproof'] }, 'eot'); });
const DESERTO = D('deserto', (c) => c.dmg(c.subP, 1));
A('Desert|{T}: ~ deals', { tail: 'Activate only during combat after blockers are declared.' }, T('attacking creature', (c) => { if (c.t) c.later('eoc', DESERTO, c.t.obj.id); }));
A('Tasha, the Witch Queen|+1', (c) => { c.draw(); for (const p of c.opps) c.card(`e${p}`, c.gy('', p).filter((o) => isType(o, 'Instant') || isType(o, 'Sorcery')), { txt: `quale carta di ${c.name(p)} esili?` }); }, (c) => { for (const p of c.opps) for (const o of c.gotC(`e${p}`)) if (c.exile(o)) xc(o, 'page'); });
A('Tasha, the Witch Queen|−3', (c) => c.card('m', c.s.players.flatMap((q) => q.exile).filter((o) => xn(o, 'page') > 0 && c.castable(o)), { txt: 'quale lanci senza pagarla?' }), (c) => { for (const o of c.gotC('m')) c.free(o); });
/** Segnalini sulle carte in esilio (come `xctr` di w30). */
export function xc(o: { x11?: Record<string, unknown> } | undefined, k: string, n = 1) { if (!o) return; const c = ((o.x11 ??= {}).xc30 ??= {}) as Record<string, number>; c[k] = Math.max(0, (c[k] ?? 0) + n); }
export const xn = (o: { x11?: Record<string, unknown> }, k: string): number => Number((o.x11?.xc30 as Record<string, number> | undefined)?.[k] ?? 0);
const DECK = D('mazzoDelleMeraviglie', (d) => { const p = data(d).ow as number; if (d.pl(p).lost) return; d.pl(p).lost = true; d.pl(p).lostReason = 'The Deck of Many Things'; d.log(`${d.name(p)} perde la partita.`, p); });
A('The Deck of Many Things', (c) => { const v = c.roll(20) - c.hand().length; c.v.r = v; if (v <= 0) { for (const o of [...c.hand()]) c.discard(o); return c.stop(); } if (v < 10) { const o = c.random(c.gy()); if (o) c.put(o, 'hand'); return c.stop(); } if (v < 20) { c.draw(2); return c.stop(); } c.card('g', c.all.flatMap((p) => c.gy('creature', p)), { min: 1, txt: 'quale creatura metti sul campo?' }); }, (c) => { const x = c.bf(c.gotC('g')[0], c.me); if (x) when(c, { e: 'die', ids: [x.obj.id], until: 'game', data: { ow: x.obj.owner } }, DECK); });
for (const r of ['1—9', '10—19', '20']) L(`The Deck of Many Things|${r}`);
A('Teyo, Geometric Tactician|−2', (c) => c.opt('d', ['sinistra', 'destra'], { txt: 'in che direzione si attacca?', ai: 1 }), (c) => { setDir(c, c.i('d') === 0); c.log(`Fino al prossimo turno di ${c.name()} si attacca solo verso ${c.i('d') === 0 ? 'sinistra' : 'destra'}.`); });
A('Tam, Mindful First-Year|{T}', T('creature you control', (c) => c.mod(c.t, { cols: 'WUBRG' }, 'eot')));
A('Kaya the Inexorable|+1', T('nontoken creature', (c) => { c.ctr(c.t, 'ghostform'); if (c.t) when(c, { e: 'leave', ids: [c.t.obj.id], ok: 'gyex', until: 'game', ctl: c.t.controller }, FANTASMA); }, undefined, true));
const FANTASMA = D('fantasma', (c) => { const o = c.sub; if (o && c.s.players.some((q) => q.graveyard.includes(o) || q.exile.includes(o))) c.put(o, 'hand'); c.do('Create a 1/1 white Spirit creature token with flying.'); });
waitTest('gyex', (_s, _w, ev) => ev.f === 'graveyard' || ev.f === 'exile');
E('You may cast a legendary spell from your hand, from your graveyard, or from among cards you own in exile without paying its mana cost.', (c) => c.card('m', [...c.hand(), ...c.gy(), ...c.pl().exile].filter((o) => legend(o) && c.castable(o)), { txt: 'quale magia leggendaria lanci?' }), (c) => { for (const o of c.gotC('m')) c.free(o); });
/** Carte di un cimitero giocabili in questo turno: le proprie magie restano lì, terre e carte altrui passano dall'esilio e tornano a fine turno. */
export function giocaCim(c: Ctx, os: CardObject[]) { castGy(c, os.filter((o) => o.owner === c.me && !isLand(o))); const l = os.filter((o) => o.owner !== c.me || isLand(o)); if (!l.length) return; c.play(l, { until: 'turn' }); for (const o of l) c.later('end', TORNA_CIM, o.id); }
const TORNA_CIM = D('tornaCim', (c) => { const o = c.sub; if (o && c.pl(o.owner).exile.includes(o)) c.put(o, 'graveyard'); });
const LICH = D('havengul', (d) => { const txt = abil(d.sub); if (d.self && txt.length) d.mod(d.self, { txt }, 'eot'); });
A('Havengul Lich|{1}', (c) => c.card('g', c.all.flatMap((p) => c.gy('creature', p)), { min: 1, txt: 'quale creatura puoi lanciare?' }), (c) => { const o = c.gotC('g')[0]; if (!o) return; giocaCim(c, [o]); when(c, { e: 'cast', ids: [o.id], who: 'me' }, LICH); });
/** Le righe con abilità attivate di una carta (il suo nome diventa ~). */
export function abil(o: { card: { name: string; oracleText: string; faces?: { name: string; oracleText: string }[] } } | undefined, trig = false): string[] {
  if (!o) return [];
  const n = o.card.faces?.[0]?.name ?? o.card.name;
  const t = (o.card.faces?.[0]?.oracleText ?? o.card.oracleText).replace(/ ?\([^)]*\)/g, '').replaceAll(n, '~').replace(/\b[Tt]his (?:creature|artifact|enchantment|land|permanent|Vehicle|Equipment)\b/g, '~');
  return t.split('\n').filter((l) => /^(?:[^"]*?): /.test(l.replace(/"[^"]*"/g, '')) && !/^(?:When|Whenever|At|•|[IVX]+ —) ?/.test(l) || (trig && /^(?:[A-Z][^"]{1,30} — )?(?:When|Whenever|At) /.test(l)));
}
A('Blitzball Stadium|Go for the Goal!', T('creature', (c) => { c.mod(c.t, { txt: ['Whenever ~ deals combat damage to a player, draw a card for each kind of counter on it'] }, 'eot'); if (c.t) bag(c.t).unblockTurn = c.s.turn; }, 'mine'));
E('Draw a card for each kind of counter on it.', (c) => c.draw(c.allCtrs(c.self).length));
A('The Stasis Coffin', (c) => fx(c, C9('protAll11')));
A('Chandra, Dressed to Kill|−7', (c) => { const cs = c.top(5); for (const o of cs) c.exile(o); c.play(cs.filter((o) => !isLand(o) && colorsOf(o).includes('R')), {}); c.do('You get an emblem with "Whenever you cast a red spell, ~ deals X damage to any target, where X is the amount of mana spent to cast that spell."'); });
A('Requiem Monolith', T('creature', (c) => { c.mod(c.t, { txt: ['Whenever ~ is dealt damage, you draw that many cards and lose that much life'] }, 'eot'); if (c.t) c.v.t = c.t.obj.id; if (c.t) c.yes('d', `${c.src.card.name} infligge 1 danno a ${c.t.obj.card.name}?`, { p: c.t.controller, ai: toughness(c.t) - c.t.damage > 1 && c.pl(c.t.controller).life > 5 }); }), (c) => { if (c.y('d')) c.dmg(c.perm(c.v.t), 1); });
E('You draw that many cards and lose that much life.', (c) => { c.draw(c.n); c.lose(c.n); });
A('Primordial Mist|Exile', (c) => { const o = c.obj(getPaid(c.s).ids?.[0]); if (o) c.play([o], { until: 'turn' }); });
/** La carta esiliata per il costo. */
export const paidEx = (c: Ctx) => c.obj(st11(c.s).exc29 as number | undefined);
A('Liliana, Untouched by Death|−3', (c) => castGy(c, c.gy('Zombie').filter((o) => !isLand(o))));
const DEBOLE = D('debole', (c) => c.pump(c.subP, -1, 0));
A('Jace, Architect of Thought|+1', (c) => when(c, { e: 'attack', who: 'opp', sp: 'creature', until: 'next', many: true }, DEBOLE));
A('Sigurd, Jarl of Ravensthorpe|Boast', T('Saga you control', (c) => { if (!c.t) return; if (c.ctrs(c.t, 'lore') > 0) c.opt('m', ['aggiungi un segnalino sapere', 'togli un segnalino sapere'], { txt: 'cosa fai alla Saga?', ai: 0 }); else c.v.a = 1; c.v.t = c.t.obj.id; }), (c) => { const x = c.perm(c.v.t); if (!x) return; if (c.i('m') === 1) c.unctr(x, 'lore', 1); else c.ctr(x, 'lore', 1); });
A('Lobelia, Defender of Bag End|{T}', (c) => c.opt('m', ['gioca senza pagarla una carta esiliata', 'ogni avversario perde 2 punti vita, tu ne guadagni 2'], { txt: 'scegli.', ai: pinned(c).length ? 0 : 1 }), (c) => { if (c.i('m') === 1) { for (const p of c.opps) c.lose(2, p); c.gain(2); return c.stop(); } c.card('k', pinned(c), { txt: 'quale carta puoi giocare?' }); }, (c) => c.play(c.gotC('k'), { until: 'turn', free: true }));
for (const r of ['• Until end of turn, you may play', '• Each opponent loses 2 life']) L(`Lobelia, Defender of Bag End|${r}`);
