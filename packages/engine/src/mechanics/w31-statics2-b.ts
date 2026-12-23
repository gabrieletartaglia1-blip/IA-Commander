/** Ondata 31, area statics2: seconda parte della lista. */
import { cur29, extraCost29, filterFrom, parseEffects, with31, type Keyword } from '../abilities.ts';
import { bag, castSpec16, cmcOf, colorsOf, creaturesOf, creatureTypesFor, enterBattlefield, evalFor29, findPerm, hasSubtype, isCreature, isLand, isType, log, nm, opponents, permSpec18, permValue0, power, pushStack, refreshAttachments, scriptX29, st11, typeLine, toughness } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { ownCard } from './become-copy.ts';
import { phaseOut } from './blink.ts';
import { goad } from './goad.ts';
import { LISTEN30, log28 } from './turn-log.ts';
import { defineCleared31, defineCond, defineCost, defineFilter, defineFirstLine } from './w31-reg-statics.ts';
import { compile } from './w30-trigother-lib.ts';
import { ctx, headTrig as logTrig, ask312, B0, chap, G, H, type HC, hook, howMany, IS, K, L, L30, N, onAsk, onAttack, R, S, T, trig, when, x30, exw } from './w31-statics2-lib.ts';

const X = (s: { x11?: Record<string, unknown> }) => (s.x11 ??= {}) as Record<string, unknown>;
const oppCr = (h: { s: GameState; me: PlayerId }) => h.s.battlefield.filter((x) => x.controller !== h.me && isCreature(x.obj));

// ————— 60–79 —————
G('Whenever ~ or another creature with the same name deals combat damage to a player, you draw a card', { h: { e: 'dmg', f: 'combat', toP: 'player', ok: (h) => h.ev.to === undefined && !!h.o && isCreature(h.o) && h.o.card.name === h.w.obj.card.name } }, (c) => c.draw());
L('Dargo, the Shipwrecker|As an additional cost', (script) => { script.kicker = '{0}'; X(script).multikicker = true; return x30(script, 'sacL30', { n: 2, sp: 'artifact or creature' }) && x30(script, 'h312', { k: 'dargo' }); });
hook('dargo', { selfCost: (s, o, cost) => { const n = log28(s).ev.filter((e) => e.e === 'sac' && e.p === o.owner && /\b(?:Artifact|Creature)\b/.test(e.c?.typeLine.split(' // ')[0] ?? '')).length; cost.generic = Math.max(0, cost.generic - 2 * n); } });
H('Final-Word Phantom|During each opponent', { flash: (h) => h.s.step === 'end' && h.s.active !== h.me });
/** "As ~ enters, it becomes your choice of …": forza, costituzione e parola chiave scelte restano finché resta sul campo. */
const SHAPES: Record<string, [number, number, Keyword?][]> = { corrupted: [[3, 3, 'flying'], [2, 5, 'vigilance'], [0, 12, 'defender']], sentry: [[5, 2, 'haste'], [2, 5, 'defender']], aqua: [[5, 1], [1, 5]] };
const shapeOn = (k: string) => (h: HC, add: Parameters<NonNullable<Parameters<typeof H>[1]['on']>>[1]) => { const i = Number(h.w.x11?.shape312 ?? 0); const [p, t, kw] = SHAPES[k][i]; bag(h.w).base21 = { p, t } as never; if (kw) add(h.w.obj.id, { ...B0, keywords: [kw] }); };
const shapeAsk = (h: HC, x: Permanent, k: string) => ask312(h.s, h.me, x.obj, 'shape', SHAPES[k].map(([p, t, kw]) => `${p}/${t}${kw ? ` ${kw}` : ''}`), { ai: [0], txt: 'che cosa diventa?' });
onAsk('shape', ({ state, x, picks }) => { if (x) { bag(x).shape312 = picks[0] ?? 0; refreshAttachments(state); } });
H('Corrupted Shapeshifter|As ~ enters', { enter: (h, x, self) => { if (self) shapeAsk(h, x, 'corrupted'); }, on: shapeOn('corrupted') });
H('Aquamorph Entity|As ~ enters', { enter: (h, x, self) => { if (self) shapeAsk(h, x, 'aqua'); }, on: shapeOn('aqua') });
L('Aquamorph Entity|As ~ enters', (script, line) => x30(script, 'h312', { k: 'Aquamorph Entity|As ~ enters' }) && trig(script, line, 'faceUp16', 'aqua312', [(c) => { const w = c.self; if (w) shapeAsk({ s: c.s, w, me: c.me, c }, w, 'aqua'); }]));
H('Molten Sentry|As ~ enters', { enter: (h, x, self) => { if (self) { const i = h.c.random([0, 1])!; bag(x).shape312 = i; h.c.log(`${x.obj.card.name}: la moneta dà ${i ? 'croce, 2/5 difensore' : 'testa, 5/2 rapidità'}.`); } }, on: shapeOn('sentry') });
L('God-Eternal Kefnet|You may reveal', (script, line) => logTrig(script, line, 'kefnet312', { e: 'draw', who: 'you', nth: 1, ok: (h) => !!h.o && IS(h.o) }, [
  (c) => { const o = c.sub; if (!o) return; const m = o.card.faces?.[0]?.manaCost ?? o.card.manaCost; const g = Number(/\{(\d+)\}/.exec(m)?.[1] ?? 0); c.pay('k', m.replace(/\{X\}/g, '').replace(/\{\d+\}/, g > 2 ? `{${g - 2}}` : '') || '{0}', { txt: `riveli ${o.card.name} e lanci la copia` }); },
  (c) => { const o = c.sub; if (o && c.paid('k')) { c.reveal([o]); c.freeCopy(o); } },
]));
H('Gonti, Canny Acquisitor|Spells you cast', { cost: (h, o, cost) => { if (o.owner !== h.me && h.s.waitingFor === h.me && (h.s.impulse10 ?? []).some((x) => x.player === h.me && x.obj === o.id)) cost.generic = Math.max(0, cost.generic - 1); } });
K('Gonti, Canny Acquisitor|Whenever', (c) => c.play(c.top(1, c.p), { until: 'exiled', anyColor: true }));
H('Edgar, King of Figaro|The first time you flip', { coin: true });
L('Battle of Hoover Dam|As ~ enters', (script) => { script.siege23 = ['NCR', 'Legion']; return true; });
H('Indoraptor, the Perfect Hybrid|Bloodthirst X', { pre: (h, x, self) => blood(h, x, self) });
H('Petrified Wood-Kin|Bloodthirst X', { pre: (h, x, self) => blood(h, x, self) });
const blood = (h: HC, x: Permanent, self: boolean) => { if (self) x.counters = (x.counters ?? 0) + log28(h.s).ev.filter((e) => e.e === 'dmg' && e.to === undefined && e.q !== undefined && e.q !== h.me).reduce((s, e) => s + (e.n ?? 0), 0); };
H('Hama Pashar, Ruin Seeker|Room abilities', { rooms: true });
H('Abaddon the Despoiler|During your turn', { casc: (h, o) => (h.s.active === h.me && o.x11?.from21 === 'hand' && cmcOf(o) + (o.xPaid ?? 0) <= oppLost(h) ? 1 : 0) });
const oppLost = howMany('life your opponents have lost this turn');
H('Myth Unbound|Your commander costs', { cost: (h, o, cost) => { if (o.isCommander && o.owner === h.me) cost.generic = Math.max(0, cost.generic - (h.s.players[h.me].commanderCasts[o.id] ?? 0)); } });
L('Myth Unbound|Whenever your commander', (script, line) => logTrig(script, line, 'myth312', { e: 'cmdZ312', who: 'you' }, [(c) => c.draw()]));
K("Wizard's Spellbook|{T}: Exile", (c) => c.card('v', c.s.players.flatMap((q) => q.graveyard).filter(IS), { min: 1, txt: 'quale carta esili?' }), (c) => {
  const [o] = c.gotC('v');
  if (!o) { c.stop(); return; }
  c.exile(o);
  const w = X(c.src);
  w.book312 = [...((w.book312 as number[] | undefined) ?? []), o.id];
  const d = (c.random(Array.from({ length: 20 }, (_x, i) => i + 1))) ?? 1;
  c.v.d = d; c.v.o = o.id;
  c.log(`${c.name()} lancia un d20: ${d}.`);
  if (d === 20) c.card('m', c.s.players.flatMap((q) => q.exile).filter((x) => (w.book312 as number[]).includes(x.id)), { max: 99, txt: 'quali copie lanci senza pagare?' });
  else c.pay('p', d < 10 ? o.card.manaCost.split(' // ')[0].replace(/\{X\}/g, '') || '{0}' : '{1}', { txt: `lanci una copia di ${o.card.name}` });
}, (c) => { if (c.v.d === 20) { for (const o of c.gotC('m')) c.freeCopy(o); return; } const o = c.obj(c.v.o); if (o && c.paid('p')) c.freeCopy(o); });
N("Wizard's Spellbook", '1—9', '10—19', '20 |');
H("Thrasta, Tempest's Roar|Trample over", { overPw: true });
// Fuga con costi particolari.
L('Nethergoyf|Escape', (script) => { script.escape = { cost: '{2}{B}', n: 0 }; return x30(script, 'way312', { escape: { cost17: [{ k: 'c29', n: 1, ctr: 'types31', spec: JSON.stringify({ n: 4 }) }] } }); });
L('Lunar Hatchling|Escape', (script) => { const e = extraCost29(['Exile a land you control']); if (!e) return false; script.escape = { cost: '{4}{G}{U}', n: 5 }; return x30(script, 'way312', { escape: e }); });
const CT = ['Artifact', 'Battle', 'Creature', 'Enchantment', 'Instant', 'Kindred', 'Land', 'Planeswalker', 'Sorcery'];
const fourTypes = (cs: CardObject[], n: number): CardObject[] | undefined => { const got = new Set<string>(), out: CardObject[] = []; const l = [...cs]; while (got.size < n) { l.sort((a, b) => news(b, got) - news(a, got) || cmcOf(a) - cmcOf(b)); const o = l.shift(); if (!o || !news(o, got)) return undefined; out.push(o); for (const t of CT) if (isType(o, t)) got.add(t); } return out; };
const news = (o: CardObject, got: Set<string>) => CT.filter((t) => isType(o, t) && !got.has(t)).length;
defineCost<{ n: number }>({
  id: 'types31',
  read: () => undefined,
  ok: ({ state, player, perm, r }) => !!fourTypes(state.players[player].graveyard.filter((o) => o !== perm.obj), r.n),
  pay: ({ state, player, perm, r }) => { const q = state.players[player]; const l = fourTypes(q.graveyard.filter((o) => o !== perm.obj), r.n) ?? []; for (const o of l) { q.graveyard.splice(q.graveyard.indexOf(o), 1); q.exile.push(o); } log(state, `${q.name} esilia ${l.length} carte con ${r.n} tipi dal cimitero.`, player); },
});
G('Whenever ~ attacks, create a 1/1 green Squirrel creature token. Put a +1/+1 counter on that token for each Aura and Equipment attached to ~ other than ~', { h: 'Whenever ~ attacks' }, (c) => { const n = c.perms().filter((a) => a.attachedTo === c.src.id && (permSpec18(a, 'Aura') || permSpec18(a, 'Equipment'))).length - 1; for (const x of c.born(() => c.do('Create a 1/1 green Squirrel creature token'))) c.ctr(x, '+1/+1', n); });
L('Souls of the Lost|As an additional cost', (script) => { X(script).addCost = 'discard|sacPerm'; return true; });
L('Dusk Mangler|As an additional cost', (script) => { X(script).addCost = 'sacCreature|discard|life4'; return true; });
H('Cryptic Spires|As you create', { enter: (h, x, self) => { if (!self) return; const id = [...'WUBRG'].filter((k) => h.s.players[h.me].colorIdentity.includes(k as 'W')); const l = [...id, ...[...'WUBRG'].filter((k) => !id.includes(k))]; bag(x).spire312 = l.slice(0, 2).join(''); const N0: Record<string, string> = { W: 'bianco', U: 'blu', B: 'nero', R: 'rosso', G: 'verde' }; if (id.length > 2) ask312(h.s, h.me, x.obj, 'spire', l.map((k) => N0[k]), { min: 2, max: 2, ai: [0, 1], txt: 'quali due colori hai cerchiato?' }); } });
onAsk('spire', ({ state, x, picks, player }) => { if (!x) return; const id = [...'WUBRG'].filter((k) => state.players[player].colorIdentity.includes(k as 'W')); const l = [...id, ...[...'WUBRG'].filter((k) => !id.includes(k))]; bag(x).spire312 = picks.map((i) => l[i]).join(''); });
L('Cryptic Spires|{T}: Add', (script) => { script.manaAbilities.push({ genericCost: 0, produces: [[...'WUBRG'] as never], dyn29: JSON.stringify({ k: 'spire312' }) } as never); return true; });
defineCost<{ n: number }>({
  id: 'zemo31',
  read: (p) => (/^Exile any number of black cards from your graveyard with fifteen or more black mana symbols among their mana costs$/.test(p) ? { n: 15 } : undefined),
  ok: ({ state, player, r }) => state.players[player].graveyard.filter((o) => colorsOf(o).includes('B')).reduce((s, o) => s + blackSym(o), 0) >= r.n,
  pay: ({ state, player, perm, r }) => { const q = state.players[player]; let t = 0; const l: CardObject[] = []; for (const o of q.graveyard.filter((c) => colorsOf(c).includes('B')).sort((a, b) => cmcOf(b) - cmcOf(a) || blackSym(b) - blackSym(a))) { if (t >= r.n) break; const n = blackSym(o); if (!n) continue; t += n; l.push(o); } for (const o of l) { q.graveyard.splice(q.graveyard.indexOf(o), 1); q.exile.push(o); } bag(perm.obj).zemo312 = l.map((o) => o.id) as never; log(state, `${q.name} esilia ${l.length} carte nere dal cimitero.`, player); },
});
const blackSym = (o: CardObject) => ((o.card.faces?.[0]?.manaCost ?? o.card.manaCost).match(/\{[^}]*B[^}]*\}/g) ?? []).length;
S('Copy those exiled cards. You may cast up to three of the copies without paying their mana costs.', (c) => { const ids = (c.src.x11?.zemo312 ?? []) as number[]; c.card('v', c.pl().exile.filter((o) => ids.includes(o.id) && c.castable(o)), { max: 3, txt: 'quali copie lanci senza pagare (fino a tre)?' }); }, (c) => { for (const o of c.gotC('v')) c.freeCopy(o); });

// ————— 80–99 —————
H('River Song|You draw cards from the bottom', { drawBottom: true });
K('River Song|Whenever', { h: [{ e: 'scry', who: 'opp' }, 'Whenever an opponent searches their library'] }, (c) => { c.ctr(c.self, '+1/+1'); if (c.self) c.dmg(c.p, c.pow(c.self)); });
H('Valiant Changeling|~ costs', { selfCost: (s, o, cost) => { const ts = new Set<string>(); for (const x of creaturesOf(s, o.owner)) { if (hasSubtype(x.obj, 'Zzz') || /\bChangeling\b/.test(x.obj.card.oracleText)) { for (let i = 0; i < 5; i++) ts.add(`*${i}`); continue; } for (const w of (typeLine(x.obj).split(' // ')[0].split(' — ')[1] ?? '').split(' ')) if (w && !/^(?:Equipment|Vehicle|Aura|Saga|Food|Clue|Treasure|Blood)$/.test(w)) ts.add(w); } cost.generic = Math.max(0, cost.generic - Math.min(5, ts.size)); } });
L('Draugr Necromancer|If a nontoken', (script) => x30(script, 'gy29', { to: 'exile', bf: 'die', who: 'opp', ice312: true }));
H('Draugr Necromancer|You may cast spells', { exCast: (h: HC, o: CardObject) => o.owner !== h.me && !isLand(o) && ice(o), cost: (h, o, cost) => { if (o.owner === h.me || h.s.waitingFor !== h.me || !ice(o) || !h.s.players[o.owner].exile.includes(o)) return; let k = h.s.battlefield.filter((x) => x.controller === h.me && !x.tapped && permSpec18(x, 'snow') && isLand(x.obj)).length; cost.pips = cost.pips.filter((p) => { if (k > 0 && p.every((y) => 'WUBRG'.includes(y))) { k--; cost.generic++; return false; } return true; }); } });
const ice = (o: CardObject) => ((o.x11?.exCtr29 as Record<string, number> | undefined)?.ice ?? 0) > 0;
H('Storm Cauldron|Each player may', { landAll: true });
K('Storm Cauldron|Whenever a land', { h: 'Whenever a player taps a land for mana' }, (c) => c.bounce(c.subP));
/** Mantenimento cumulativo con un'azione al posto di un costo. */
const cum = (name: string, can: (c: Parameters<Parameters<typeof L30>[1]>[0], n: number) => boolean, ask: (c: Parameters<Parameters<typeof L30>[1]>[0], n: number) => void, act: (c: Parameters<Parameters<typeof L30>[1]>[0], n: number) => void, ai = true) => L(`${name}|Cumulative upkeep`, (script, line) => trig(script, line, 'upkeep', `cum312 ${name}`, [
  (c) => { const x = c.self; if (!x) { c.stop(); return; } x.age = (x.age ?? 0) + 1; c.v.n = x.age; if (!can(c, x.age)) { c.sac(x); c.stop(); return; } c.yes('p', `paghi il mantenimento cumulativo (${x.age})?`, { ai }); ask(c, x.age); },
  (c) => { if (!c.y('p')) c.sac(c.self); else act(c, c.v.n); },
]));
cum('Sheltering Ancient', (c) => oppCr(c).length > 0, (c) => c.pick('t', oppCr(c), { ai: [oppCr(c).length - 1], txt: 'su quale creatura avversaria vanno i segnalini?' }), (c, n) => c.ctr(c.got('t')[0] ?? oppCr(c)[0], '+1/+1', n));
cum("Varchild's War-Riders", (c) => c.opps.length > 0, (c) => c.who('t', c.opps, { txt: 'quale avversario crea i Superstiti 1/1?' }), (c, n) => { const p = c.gotP('t')[0] ?? c.opps[0]; for (let i = 0; i < n; i++) c.do('Create a 1/1 red Survivor creature token', { p }); });
cum('Jötun Grunt', (c, n) => c.all.reduce((s, p) => s + Math.floor(c.pl(p).graveyard.length / 2), 0) >= n, () => undefined, (c, n) => { let left = n; for (const p of [...c.all].sort((a, b) => Number(a === c.me) - Number(b === c.me) || c.pl(b).graveyard.length - c.pl(a).graveyard.length)) while (left > 0 && c.pl(p).graveyard.length >= 2) { const l = [...c.pl(p).graveyard].sort((a, b) => (p === c.me ? 1 : -1) * (cmcOf(a) - cmcOf(b))).slice(0, 2); for (const o of l) c.put(o, 'bottom'); left--; } c.log('Le carte dei cimiteri vanno in fondo ai grimori.'); });
H('Manascape Refractor|You may spend mana', { anyMana: true });
H('Ground Seal¦Silent Gravestone¦Underworld Cerberus¦Dennick, Pious Apprentice|Cards in graveyards', { gyLock: true });
chap('The Phasing of Zhalfir|I, II', [1, 2], T('nonland permanent', (c) => { const x = c.t; if (!x || x === c.self) return; bag(x).held312 = { id: c.src.id, p: c.me } as never; c.log(`${nm(c.s, x.obj)} esce di fase.`); phaseOut(c.s, x); c.refresh(); }, 'theirs'));
H('Haldan, Avid Arcanist|You may play lands', { exCast: (h: HC, o: CardObject) => fetch(o, h.me) && !isCreature(o), cost: (h, o, cost) => { if (h.s.waitingFor === h.me && fetch(o, h.me) && h.s.players[o.owner].exile.includes(o)) { cost.generic += cost.pips.length; cost.pips = []; } } });
const fetch = (o: CardObject, p: PlayerId) => ((o.x11?.exCtr29 as Record<string, number> | undefined)?.fetch ?? 0) > 0 && (o.x11?.exBy312 === undefined || o.x11.exBy312 === p);
chap('Vault 101: Birthday Party|II, III', [2, 3], (c) => c.card('v', [...c.pl().hand, ...c.pl().graveyard].filter((o) => castSpec16(o, 'Aura') || castSpec16(o, 'Equipment')), { txt: "quale Aura o Equipaggiamento metti sul campo?" }), (c) => { const [o] = c.gotC('v'); if (!o) { c.stop(); return; } c.v.eq = castSpec16(o, 'Equipment'); const aura = !c.v.eq; c.v.o = o.id; const cs = aura ? c.perms('creature') : c.mine('creature'); if (aura && !cs.length) { c.stop(); return; } if (!aura) c.bf(o, c.me); c.pick('h', cs, { min: aura ? 1 : 0, bad: aura && /can't|loses|-\d\/-\d/.test(o.card.oracleText), txt: aura ? 'quale creatura incanta?' : 'a quale creatura lo assegni?' }); }, (c) => { const [h] = c.got('h'); const o = c.obj(c.v.o); if (!o || !h) return; const x = c.v.eq ? c.perm(o.id) : c.bf(o, c.me); if (x) x.attachedTo = h.obj.id; c.refresh(); });
S("Your opponents can't cast spells or activate planeswalkers' loyalty abilities this turn.", "Your opponents can't cast spells this turn.", (c) => { ((st11(c.s).noLoy312 ??= [] as never) as unknown as object[]).push({ p: c.me, t: c.s.turn }); });

// ————— 95–131 —————
defineCond<{ k: 'party' }>({
  id: 'party31',
  read: (c) => (/^you had another Cleric, Rogue, Warrior, or Wizard enter the battlefield under your control this turn$/.test(c) ? { k: 'party' } : undefined),
  open: ({ state, player, perm }) => log28(state).ev.some((e) => e.e === 'enter' && e.p === player && e.o !== perm?.obj.id && !!e.c && ['Cleric', 'Rogue', 'Warrior', 'Wizard'].some((t) => castSpec16({ id: e.o ?? -1, card: e.c!, owner: e.p, isCommander: false } as CardObject, t))),
});
R("Nimble Trapfinder|~ can't be blocked", "As long as you had another Cleric, Rogue, Warrior, or Wizard enter the battlefield under your control this turn, ~ can't be blocked.");
L('Fleshwrither|Transfigure', (script, line) => {
  const fx = compile('transf312', [(c) => { const n = c.mv(c.src); c.search('v', c.pl().library.filter((o) => isCreature(o) && cmcOf(o) === n), { txt: 'quale creatura cerchi?' }); }, (c) => { for (const o of c.gotC('v')) c.bf(o, c.me); c.shuffle(); }]);
  if (!fx) return false;
  script.activated.push({ text: line, mana: '{1}{B}{B}', tap: false, sacrifice: true, payLife: 0, discard: 0, sorcery: true, effects: fx } as never);
  return true;
});
H('Zabaz, the Glimmerwasp|If a modular', { modular: true });
{
  const g = 'If ~ would leave the battlefield, exile it instead of putting it anywhere else';
  L('The Eighth Doctor|Once during each', (script) => x30(script, 'gyx29', { land: 'historic', sp: 'historic permanent', once: 'mine', gr30: g }));
}
chap('Kang Dynasty|I, II', [1, 2], (c) => { for (const p of c.opps) c.pick(`t${p}`, c.legal('creature').filter((x) => x.controller === p), { min: 0, bad: true, txt: `quale creatura di ${c.name(p)}?` }); }, (c) => { const l = c.opps.flatMap((p) => c.got(`t${p}`)); for (const x of l) { x.tapped = true; goad(c.s, x, c.me); } ((st11(c.s).kang312 ??= [] as never) as unknown as object[]).push({ p: c.me, ids: l.map((x) => x.obj.id), t: c.s.turn, src: c.src }); });
LISTEN30.push((state, ev) => {
  const l = st11(state).kang312 as unknown as { p: PlayerId; ids: number[]; t: number; src: CardObject }[] | undefined;
  if (!l?.length || ev.e !== 'dmg' || ev.f !== 'combat' || ev.to !== undefined) return;
  st11(state).kang312 = l.filter((k) => k.t === state.turn || state.active !== k.p) as never;
  for (const k of st11(state).kang312 as unknown as typeof l) if (ev.o !== undefined && k.ids.includes(ev.o)) pushStack(state, { id: state.nextId++, kind: 'trigger', source: k.src, controller: k.p, effects: parseEffects('Draw a card.')!, text: `${k.src.card.name}: una creatura istigata ha inflitto danno, pesca una carta.` });
});
G('When ~ dies, choose target opponent. That player puts ~ from its owner\'s graveyard onto the battlefield under their control at the beginning of the next end step', { h: 'When ~ dies' }, T('opponent', (c) => { if (c.tp !== undefined) c.later('end', 'whisp312', c.src.id, { sp: c.tp }); }));
L30('whisp312', (c) => { const o = c.sub; if (o && c.s.players.some((q) => q.graveyard.includes(o))) c.bf(o, c.item.subjectPlayer); });
H('Dark Matter Manipulator|~ gets', { on: (h, add) => { const n = 2 * Math.floor(h.s.players[h.me].graveyard.length / 7); if (n) add(h.w.obj.id, { ...B0, power: n }); } });
H('Meatsqueak, Hoard Lord|For every seven', { on: (h, add) => { const n = 3 * Math.floor(h.c.mine('Food').length / 7); if (n) for (const x of h.c.mine('Squirrel')) add(x.obj.id, { ...B0, power: n, toughness: n }); } });
const num0 = (v: string | undefined) => { const n = parseInt(v ?? '0', 10); return Number.isFinite(n) ? n : 0; };
const pt0 = (o: CardObject): [number, number] => [num0(o.card.faces?.[0]?.power ?? o.card.power), num0(o.card.faces?.[0]?.toughness ?? o.card.toughness)];
H('Phyrexian Ingester|~ gets', { on: (h, add) => { const o = exw(h).filter((x) => isCreature(x)).at(-1); if (o) { const [p, t] = pt0(o); add(h.w.obj.id, { ...B0, power: p, toughness: t }); } } });
H('Sutured Ghoul|~\'s power', { on: (h) => { const l = exw(h).filter((x) => isCreature(x)); bag(h.w).base21 = { p: l.reduce((s, o) => s + pt0(o)[0], 0), t: l.reduce((s, o) => s + pt0(o)[1], 0) } as never; } });
H("Embalmer's Tools|Activated abilities", { gyLess: true });
H('Clara Oswald|If ~ is your commander', { on: (h) => { const w = h.w; if (!w.obj.isCommander) return; const k = (bag(w.obj).clara312 ??= [...h.s.players[h.me].colorIdentity][0] as never) as unknown as string; bag(w.obj).colS28 = k; } , enter: (h, x, self) => { const id = h.s.players[h.me].colorIdentity; if (self && x.obj.isCommander && !x.obj.x11?.clara312) ask312(h.s, h.me, x.obj, 'clara', ['bianco', 'blu', 'nero', 'rosso', 'verde'], { ai: [Math.max(0, 'WUBRG'.indexOf(id[0] ?? 'W'))], txt: 'di che colore è Clara?' }); } });
onAsk('clara', ({ state, src, picks }) => { bag(src).clara312 = 'WUBRG'[picks[0] ?? 0] as never; refreshAttachments(state); });
H('Weftwalking|The first spell', { freeFirst: true });
H('Storage Matrix|As long as ~ is untapped', { untap: (h: HC, p: PlayerId, out: Set<Permanent>) => {
  if (h.w.tapped) return;
  const mine = h.s.battlefield.filter((x) => x.controller === p && x.tapped && !out.has(x));
  const ok = [(x: Permanent) => isType(x.obj, 'Artifact'), (x: Permanent) => isCreature(x.obj), (x: Permanent) => isLand(x.obj)];
  const n = ok.map((f) => mine.filter(f).length);
  if (!mine.length) return;
  const best = n.indexOf(Math.max(...n));
  if (h.s.players[p].isHuman) { for (const x of mine) out.add(x); ask312(h.s, p, h.w.obj, 'matrix', ['Artefatti', 'Creature', 'Terre'], { ids: mine.filter((x) => !x.stun && !x.bonus?.noUntap).map((x) => x.obj.id), ai: [best], txt: 'quale tipo di permanenti STAPpi?' }); } else for (const x of mine) if (!ok[best](x)) out.add(x);
} });
onAsk('matrix', ({ state, picks, ids, player, choice }) => { void ids; const f = [(x: Permanent) => isType(x.obj, 'Artifact'), (x: Permanent) => isCreature(x.obj), (x: Permanent) => isLand(x.obj)][picks[0] ?? 0]; for (const id of choice.ids ?? []) { const x = findPerm(state, id); if (x && x.controller === player && f(x)) x.tapped = false; } });
K('Noctis, Heir Apparent|{3}: Exile', (c) => { const o = c.src, own = o.owner; if (o.token || o.isToken || !c.exile(c.self)) return; ((st11(c.s).noct312 ??= [] as never) as unknown as object[]).push({ id: o.id, p: own }); });
onAttack('noctis', (state, p) => {
  const l = st11(state).noct312 as unknown as { id: number; p: PlayerId }[] | undefined;
  if (!l?.length) return;
  st11(state).noct312 = l.filter((r) => r.p !== p) as never;
  for (const r of l.filter((x) => x.p === p)) { const o = state.players[p].exile.find((x) => x.id === r.id); if (!o) continue; const c = ctx(state, p, o); const d = state.attacks[0]?.defender ?? opponents(state, p).sort((a, b) => a.life - b.life)[0]?.id; const x = c.bf(o, p, { tapped: true, ...(d !== undefined && { atk: d }) }); if (x) { c.do("Target creature can't be blocked this turn", { on: [x] }); } }
});
H('Mimeoplasm, Revered One|As ~ enters', { enter: (h, x, self) => { if (!self) return; const n = x.obj.xPaid ?? 0; const l = h.s.players[h.me].graveyard.filter((o) => isCreature(o)).sort((a, b) => cmcOf(b) - cmcOf(a)); if (n && l.length) ask312(h.s, h.me, x.obj, 'mimeo', l.map((o) => o.card.name), { ids: l.map((o) => o.id), min: 0, max: Math.min(n, l.length), ai: l.slice(0, n).map((_o, i) => i), txt: `quali carte creatura esili (fino a ${n})?` }); } });
onAsk('mimeo', ({ state, x, player, picks, ids, src }) => { const c = ctx(state, player, src); const l = picks.map((i) => c.obj(ids[i])).filter((o): o is CardObject => !!o); for (const o of l) c.exile(o); bag(src).mimeo312 = l.map((o) => o.id) as never; if (x) c.ctr(x, '+1/+1', 3 * l.length); });
{
  const t = "~ becomes a copy of target creature card exiled with it, except it's 0/0 and has this ability";
  G(`{2}: ${t}`, (c) => { const ids = (c.src.x11?.mimeo312 ?? []) as number[]; c.card('v', c.s.players.flatMap((q) => q.exile).filter((o) => ids.includes(o.id)), { min: 1, txt: 'quale carta copi?' }); }, (c) => { const [o] = c.gotC('v'); if (!o || !c.self) return; const card = o.card.faces?.[0] ? { ...o.card, ...o.card.faces[0] } : o.card; c.become(c.self, { ...o, card: { ...card, id: `${card.id}:mimeo`, power: '0', toughness: '0' } } as never, 'perm', undefined, `{2}: ~ becomes a copy of target creature card exiled with it, except it's 0/0 and has this ability.`); });
}
L('Ruthless Radrat¦Thrill-Kill Disciple|Squad', (script, line) => { if (script.kicker) return false; const rad = /graveyard/.test(line); script.kicker = rad ? '{0}' : '{1}'; X(script).multikicker = true; X(script).squad14 = true; return x30(script, 'h312', { k: rad ? 'squadG' : 'squadD' }); });
hook('squadG', { selfExtra: (_s, _o, ch) => (Number(ch.kicks11 ?? 0) ? { cost17: extraCost29(['Exile four cards from your graveyard'])!.cost17!.map((c) => ({ ...c, n: 4 * Number(ch.kicks11) })) } : undefined) });
hook('squadD', { selfExtra: (_s, _o, ch) => (Number(ch.kicks11 ?? 0) ? { cost17: extraCost29(['Discard a card'])!.cost17!.map((c) => ({ ...c, n: Number(ch.kicks11) })) } : undefined) });
L('Kangee, Aerie Keeper|Kicker', (script) => { script.kicker = '{1}'; X(script).multikicker = true; X(script).kickX30 = true; script.hasX = true; return x30(script, 'h312', { k: 'kangee' }); });
hook('kangee', { selfCost: (_s, _o, cost, ch) => { if (Number(ch.kicks11 ?? 0) > 0) cost.generic += 2; } });
H('Curse of Leeches|As ~ transforms', { on: (h) => { const w = h.w; if (w.enchantedPlayer === undefined) { const ps = [...opponents(h.s, h.me)].sort((a, b) => a.life - b.life); w.enchantedPlayer = ps[0]?.id; if (h.s.players[h.me].isHuman && ps.length > 1) ask312(h.s, h.me, w.obj, 'leech', ps.map((p) => p.name), { ids: ps.map((p) => p.id), txt: 'quale giocatore incanta?' }); } } });
onAsk('leech', ({ x, picks, ids }) => { if (x) x.enchantedPlayer = ids[picks[0] ?? 0]; });
chap('Founding the Third Path|I —', [1], (c) => c.card('v', c.pl().hand.filter((o) => IS(o) && cmcOf(o) >= 1 && cmcOf(o) <= 2), { txt: 'quale magia lanci gratis?' }), (c) => { for (const o of c.gotC('v')) c.free(o); });
chap('Founding the Third Path|III —', [3], (c) => c.card('v', c.pl().graveyard.filter(IS), { min: 1, txt: 'quale carta esili e copi?' }), (c) => { const [o] = c.gotC('v'); if (!o) { c.stop(); return; } c.exile(o); c.v.o = o.id; c.pay('p', o.card.manaCost.split(' // ')[0].replace(/\{X\}/g, '') || '{0}', { txt: `lanci la copia di ${o.card.name}` }); }, (c) => { const o = c.obj(c.v.o); if (o && c.paid('p')) c.freeCopy(o); });
chap('Long List of the Ents|I, II', [1, 2, 3, 4, 5, 6], (c) => { const was = (c.src.x11?.ents312 ?? []) as string[]; const l = creatureTypesFor(c.s, c.me).filter((t) => !was.includes(t)).slice(0, 40); c.v.l = l; c.opt('t', l, { txt: 'quale tipo di creatura annoti?' }); }, (c) => { const t = (c.v.l as string[])[c.i('t')]; if (!t) return; X(c.src).ents312 = [...((c.src.x11?.ents312 ?? []) as string[]), t]; c.log(`${c.src.card.name}: annotato ${t}.`); ((st11(c.s).ents312 ??= [] as never) as unknown as object[]).push({ p: c.me, t: c.s.turn, ty: t }); });
S("~ isn't a creature until end of turn.", (c) => c.mod(c.self, { types: ['Artifact'], subs: [] }, 'eot'));
chap('Blink|II, IV', [2, 4], (c) => { c.tokCard({ name: 'Alien Angel', type: 'Artifact Creature — Alien Angel', p: 2, t: 2, colors: 'B', text: "First strike, vigilance\nWhenever an opponent casts a creature spell, Alien Angel isn't a creature until end of turn." }); });
H("Fall from Favor|Enchanted creature doesn't", { on: (h, add) => { const x = h.w.attachedTo === undefined ? undefined : findPerm(h.s, h.w.attachedTo); if (x && h.s.monarch !== x.controller) add(x.obj.id, { ...B0, noUntap: true } as never); } });
R('Bloodthorn Flail|Equip', 'Equip {3}', 'Equip—Discard a card.');
L('Heart of Kiran|You may remove', (script) => { const fx = compile('kiran312', [(c) => { if (c.self) { c.self.obj.crewed = true; c.refresh(); } }]); const e = extraCost29(['Remove a loyalty counter from a planeswalker you control']); if (!fx || !e) return false; script.activated.push({ text: 'Crew: togli un segnalino fedeltà da un planeswalker che controlli.', mana: '{0}', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: false, cost17: e.cost17, effects: fx } as never); return true; });
L('Sanctuary Blade|As ~ becomes attached', (script, line) => trig(script, line, 'att22', 'blade312', [(c) => c.color('c'), (c) => { if (c.self) { c.self.chosenColor = c.gotColor('c') as never; c.refresh(); } }]));
defineFirstLine((script, line) => {
  const m = /^Splice onto (Arcane|instant or sorcery)(?: ((?:\{[^}]+\})+)|—(.+))$/.exec(line.replace(/\.$/, ''));
  if (!m) return false;
  const e = m[3] ? spl(m[3]) : undefined;
  if (m[3] && !e) return false;
  return x30(script, 'splice312', { on: m[1] === 'Arcane' ? 'Arcane' : 'is', ...(m[2] && { mana: m[2] }), ...(e && { cost: e }) });
});
const spl = (t: string) => extraCost29([t]) ?? (t === 'An opponent gains 5 life' ? { cost17: [{ k: 'c29', n: 1, ctr: 'opp5', spec: '{}' }] } as never : undefined);
defineCost<{ k?: 1 }>({ id: 'opp5', read: () => undefined, ok: () => true, pay: ({ state, player }) => { const q = opponents(state, player).sort((a, b) => b.life - a.life)[0]; if (q) { q.life += 5; log(state, `${q.name} guadagna 5 punti vita.`, q.id); } } });
S('Each opponent chooses a creature they control. Tap and goad the chosen creatures.', (c) => { for (const p of c.opps) c.pick(`t${p}`, c.mine('').length >= 0 ? c.perms('creature', p) : [], { p, ai: [0], txt: 'quale tua creatura viene TAPpata e istigata?' }); }, (c) => { for (const x of c.opps.flatMap((p) => c.got(`t${p}`))) { x.tapped = true; goad(c.s, x, c.me); } });
L('Shifting Shadow|Enchanted creature has', (script, line) => x30(script, 'h312', { k: 'shift312' }) && trig(script, line, 'enchCtlUp21', 'shift312', [(c) => { const h = c.host; if (!h) { c.stop(); return; } const p = h.controller, w = c.self; if (w) w.attachedTo = undefined; const died = c.destroy(h); const { hit, all, rest } = c.until((o) => isCreature(o), p); c.reveal(all, p); const x = hit ? c.bf(hit, p) : undefined; c.bottom(rest); if (w) w.attachedTo = x ? x.obj.id : died ? undefined : h.obj.id; c.refresh(); }]));
hook('shift312', { on: (h, add) => { if (h.w.attachedTo !== undefined) add(h.w.attachedTo, { ...B0, keywords: ['haste'] }); } });
const atkChosen = (h: HC) => { const p = h.w.enchantedPlayer ?? (h.w.x11?.opp312 as number | undefined); return p === undefined ? [] : h.s.attacks.filter((a) => a.defender === p && a.planeswalker === undefined).map((a) => a.attacker); };
const last = (n: string, b: object) => { H(`${n}|Creatures attacking the last chosen`, { on: (h, add) => { for (const id of atkChosen(h)) add(id, { ...B0, ...b }); } }); };
last('Triarch Stalker', { keywords: ['menace'] });
last("Beckoning Will-o'-Wisp", { power: 1 });
for (const n of ['Triarch Stalker', "Beckoning Will-o'-Wisp"]) K(`${n}|At the beginning`, (c) => c.who('o', c.opps, { bad: true, txt: 'scegli un avversario.' }), (c) => { const [p] = c.gotP('o'); if (p !== undefined && c.self) { bag(c.self).opp312 = p; c.log(`${c.src.card.name}: ${c.name(p)}.`); c.refresh(); } });
H('The Fourteenth Doctor|You may have', { selfCast: (s: GameState, p: PlayerId, o: CardObject) => { bag(o).doc312 = s.players[p].library.map((c) => c.id) as never; }, enter: (h, x, self) => { if (!self) return; const ids = new Set([...((x.obj.x11?.doc312 ?? []) as number[]), ...log28(h.s).ev.filter((e) => e.e === 'mill' && e.p === h.me).map((e) => e.o)]); const l = h.s.players[h.me].graveyard.filter((o) => hasSubtype(o, 'Doctor') && isCreature(o) && ids.has(o.id)).sort((a, b) => cmcOf(b) - cmcOf(a)); if (l.length) ask312(h.s, h.me, x.obj, 'doc14', l.map((o) => o.card.name), { ids: l.map((o) => o.id), min: 0, txt: 'quale Dottore copi?' }); } });
onAsk('doc14', ({ state, x, player, picks, ids, src }) => { const c = ctx(state, player, src); const o = picks.length ? c.obj(ids[picks[0]]) : undefined; if (x && o) { c.become(x, o, 'perm'); c.pump(x, 0, 0, 'haste'); } });
H('Tapestry Warden|Each creature you control with toughness greater than its power stations', { stTou: true });
R('Noble Quarry|All creatures', 'All creatures able to block ~ do so.', 'All creatures able to block enchanted creature do so.');
H('Callous Oppressor|As ~ enters', { enter: (h, x, self) => { if (!self) return; const os = opponents(h.s, h.me); const v = new Map<string, number>(); for (const y of h.s.battlefield) if (y.controller !== h.me && isCreature(y.obj)) for (const t of (typeLine(y.obj).split(' // ')[0].split(' — ')[1] ?? '').split(' ')) if (t) v.set(t, (v.get(t) ?? 0) + permValue0(y)); const l = [...new Set([...[...v].sort((a, b) => b[1] - a[1]).map(([t]) => t), 'Human', 'Zombie', 'Elf', 'Goblin', 'Soldier'])].slice(0, 30); const who = os.find((p) => p.isHuman) ?? os[0]; if (who) { x.chosenType = l[0]; if (who.isHuman) ask312(h.s, who.id, x.obj, 'oppr', l, { txt: 'scegli il tipo di creatura che non si può rubare.' }); } } });
onAsk('oppr', ({ x, choice, picks }) => { if (x) x.chosenType = choice.options[picks[0] ?? 0]; });
defineFilter<{ k: 't' }>({ id: 'notch31', read: (f) => (f === 'oppressible creature' ? { rest: 'creature', r: { k: 't' } } : undefined), ok: ({ state, perm, source }) => { const t = source && findPerm(state, source.id)?.chosenType; return !t || !hasSubtype(perm.obj, t); } });
L('Callous Oppressor|{T}:', (script, line) => { const f = with31(() => filterFrom('oppressible creature')); if (!f) return false; script.activated.push({ text: line, mana: '{0}', tap: true, sacrifice: false, payLife: 0, discard: 0, sorcery: false, effects: [{ kind: 'c9', id: 'ctl20', target: f, s: 'ctlTap' }] } as never); return true; });
L('The Mirari Conjecture|III —', (script, line) => { script.triggers.push({ event: 'chapter', chapter: 3, effects: [{ kind: 'c9', id: 'temp30', s: 'Whenever you cast an instant or sorcery spell, copy it. You may choose new targets for the copy', m: 0 } as never], text: line, supported: true }); script.sagaFinal = 3; return true; });
defineCleared31('The Rise of Sozin // Fire Lord Sozin');
const isMana = (l: string) => /^(?:\{[^}]+\}(?:, )?)+: Add\b/.test(l) || /^(?:\{[^}]+\}, )*[^":]*: Add\b/.test(l);
H('Blood Sun|All lands lose', { on: (h, add) => { for (const x of h.s.battlefield) { if (!isLand(x.obj) || x.obj.token) continue; const c = ownCard(x.obj); const ls = (c.faces?.[0]?.oracleText ?? c.oracleText).replace(/\([^)]*\)/g, '').split('\n').map((l) => l.trim()).filter(Boolean); const keep = ls.filter(isMana); if (keep.length === ls.length) continue; add(x.obj.id, { ...B0, m29: [{ lose: true }], ...(keep.length && { grant19: keep.map((l) => l.replaceAll(c.name, '~').replace(/\.$/, '')) }) } as never); } }, enter: (_h, x) => { if (isLand(x.obj) && x.tapped && /enters(?: the battlefield)? tapped/.test(x.obj.card.oracleText)) x.tapped = false; } });
L('Volcano Hellion|~ has echo', (script, line) => trig(script, line, 'upkeep', 'hellion312', [(c) => { const w = c.self; if (!w || w.x11?.echo312) { c.stop(); return; } bag(w).echo312 = 1; c.pay('e', `{${Math.max(0, c.pl().life)}}`, { txt: `eco di ${c.src.card.name}` }); }, (c) => { if (!c.paid('e')) c.sac(c.self); }]));
void [colorsOf, enterBattlefield, evalFor29, power, toughness, when, cur29];
