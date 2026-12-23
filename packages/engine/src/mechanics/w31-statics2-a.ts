/** Ondata 31, area statics2: prima parte della lista, le carte più giocate. */
import { cur29, parseEffects } from '../abilities.ts';
import { ANY11 as COLORS, askOpt10, bag, castSpec16, cmcOf, colorsOf, creaturesOf, exiledWith25, findPerm, hasSubtype, isCreature, isLand, isType, log, millCards, nm, opponents, permSpec18, permValue0, power, refreshAttachments, resolving30, scriptX29, st11 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { discardObj } from './draw.ts';
import { log28 } from './turn-log.ts';
import { ownCard } from './become-copy.ts';
import { extraCost29 } from '../abilities.ts';
import { defineCond, defineCost, defineFilter, defineFirstLine, defineRewrite } from './w31-reg-statics.ts';
import { ctx as ctxOf, ask312, B0, casts312, chap, G, H, hook, howMany, K, kin, L, L30, live, N, onAsk, R, S, T, when, x30, exw } from './w31-statics2-lib.ts';
import { fight } from './damage.ts';
import { goad } from './goad.ts';

const X = (s: { x11?: Record<string, unknown> }) => (s.x11 ??= {}) as Record<string, unknown>;
/** Il primo di un elenco che piace di più. */
const best = <T>(xs: T[], v: (x: T) => number): T | undefined => [...xs].sort((a, b) => v(b) - v(a))[0];
void best; void COLORS;

// ————— modi di lanciare con costi non di mana —————
const WAY = /^(Warp|Blitz|Bestow|Escape|Madness)—((?:\{[^}]+\})+)(?:, )?(.*)$/;
defineFirstLine((script, line) => {
  const l = line.replace(/\.$/, '');
  let m = WAY.exec(l);
  if (m) {
    const k = m[1].toLowerCase() as 'warp';
    let life = 0;
    const ps: string[] = [];
    for (const p of m[3].split(/, (?=[A-Z])/).filter(Boolean)) { const v = /^Pay (\d+) life$/.exec(p); if (v) life += Number(v[1]); else ps.push(p); }
    if (k === ('escape' as never) || (script as never as Record<string, unknown>)[k]) return false;
    const e = ps.length ? extraCost29(ps) : {};
    if (!e || (k === ('madness' as never) && ps.length)) return false;
    script[k] = m[2];
    return x30(script, 'way312', { [k]: { ...e, ...(life && { life }) } });
  }
  if ((m = /^You may cast ~ from your graveyard using its (warp|blitz|bestow) ability$/.exec(l))) { X(script).gyWay312 = m[1]; return true; }
  if ((m = /^(Bestow|Warp) ((?:\{[^}]+\})*\{X\}(?:\{[^}]+\})*)$/.exec(l))) { script[m[1].toLowerCase() as 'warp'] = m[2]; return true; }
  if ((m = /^Transmute ((?:\{[^}]+\})+)$/.exec(l))) { script.transmute = m[1]; return true; }
  if (l === 'Mayhem') { X(script).mayh312 = true; return true; }
  return false;
});
// Offerte: "Artifact offering", "Moonfolk offering".
L('Blast-Furnace Hellkite¦Patron of the Moon¦Patron of the Orochi¦Patron of the Nezumi¦Patron of the Kitsune¦Patron of the Akki|', (script, line) => {
  const m = /^([A-Z][a-z]+) offering$/.exec(line.replace(/\.$/, ''));
  if (!m || script.alt10) return false;
  script.alt10 = { kind: 'alt', mana: cur29()!.manaCost, cost20: [{ k: 'sac', n: 1, spec: m[1] === 'Artifact' ? 'artifact' : m[1] }] } as never;
  X(script).offer312 = true;
  return true;
});

// ————— 0–19 —————
H('Rain of Riches|The first spell', { casc: (h, o) => { const l = casts312(h.s, h.me); void o; return l.at(-1)?.treasure && l.filter((x) => x.treasure > 0).length === 1 ? 1 : 0; } });
defineCost<{ x24: true }>({
  id: 'discMv31',
  read: (p) => (p === 'Discard a card with mana value X' ? { x24: true } : undefined),
  ok: ({ state, player }) => state.players[player].hand.length > 0,
  xs: ({ state, player }) => [...new Set(state.players[player].hand.map((o) => cmcOf(o)))].sort((a, b) => a - b),
  pick: ({ state, player, x }) => ({ cards: state.players[player].hand.filter((o) => cmcOf(o) === x), n: 1 }),
  pay: ({ state, player, x, ids }) => { const h = state.players[player].hand; const o = h.find((c) => ids?.includes(c.id)) ?? h.find((c) => cmcOf(c) === x); if (o) { log(state, `${state.players[player].name} scarta ${o.card.name}.`, player); discardObj(state, player, o); } },
});
H('Aven Interrupter|Spells your opponents', { cost: (h, o, cost) => { if (o.owner !== h.me && (h.s.players[o.owner].graveyard.includes(o) || h.s.players.some((q) => q.exile.includes(o)))) cost.generic += 2; } });
L('Quilled Greatwurm|You may cast', (script) => { X(script).selfGy29 = JSON.stringify({ cost: { cost17: [{ k: 'c29', n: 6, ctr: 'rmSix31', spec: JSON.stringify({ n: 6 }) }] } }); return true; });
defineCost<{ n: number }>({
  id: 'rmSix31',
  read: () => undefined,
  ok: ({ state, player, r }) => creaturesOf(state, player).reduce((s, x) => s + ctrN(x), 0) >= r.n,
  pay: ({ state, player, r }) => { let left = r.n; for (const x of [...creaturesOf(state, player)].sort((a, b) => permValue0(a) - permValue0(b))) { const k = Math.min(left, ctrN(x)); if (k) { takeAny(x, k); left -= k; } } log(state, `${state.players[player].name} toglie ${r.n} segnalini dalle sue creature.`, player); refreshAttachments(state); },
});
const ctrN = (x: Permanent) => Math.abs(x.counters ?? 0) + (x.stun ?? 0) + Object.values(x.named ?? {}).reduce((s, v) => s + Math.max(0, v), 0);
function takeAny(x: Permanent, n: number) {
  for (; n > 0; n--) {
    if (x.stun) x.stun--;
    else if ((x.counters ?? 0) < 0) x.counters!++;
    else { const k = Object.keys(x.named ?? {}).find((y) => x.named![y] > 0); if (k) x.named = { ...x.named, [k]: x.named![k] - 1 }; else if (x.counters) x.counters--; }
  }
}
K('Pain for All|When ~ enters', T('any', (c) => { const h = c.host; if (h && c.t !== h) c.dmg(c.t ?? c.tp, c.pow(h), h); }));
K('Pain for All|Whenever', (c) => { const h = c.host; for (const p of c.opps) c.dmg(p, c.n, h ?? c.src); });
K('Jumbo Cactuar|10,000', { h: 'Whenever ~ attacks' }, (c) => c.pump(c.self, 9999, 0));
L("Library of Leng¦Nephalia Academy|If ", (script, line) => x30(script, 'leng312', { opp: /opponent controls/.test(line) }));
onAsk('leng', ({ state, player, picks, ids }) => { const q = state.players[player]; const i = q.graveyard.findIndex((c) => c.id === ids[0]); if (picks[0] === 0 && i >= 0) { q.library.unshift(...q.graveyard.splice(i, 1)); log(state, `${q.name} mette la carta scartata in cima al grimorio.`, player); } });
R('Mjölnir, Hammer of Thor|Equip worthy', 'Equip worthy creature {1}');
defineFilter<{ k: 'w' }>({
  id: 'worthy31',
  read: (f) => (/^worthy creature\b/.test(f) ? { rest: f.replace('worthy ', ''), r: { k: 'w' } } : undefined),
  ok: ({ perm }) => isType(perm.obj, 'Legendary') && !hasSubtype(perm.obj, 'Villain') && colorsOf(perm.obj).some((c) => c === 'R' || c === 'W'),
});
L('Kozilek, the Great Distortion|Discard', (script) => { script.hasX = true; return false; });
L("Solemnity|Counters can't", (script) => x30(script, 'noCt30', { w: [{ k: 'grp', sp: 'artifact or creature or enchantment or land' }] }));
H("Arvinox, the Mind Flail|~ isn't a creature unless", { on: (h, add) => { if (!stolen(h)) add(h.w.obj.id, { ...B0, m29: [{ types: ['enchantment'], subs: [] }] } as never); } });
const stolen = when("you control three or more permanents you don't own");
chap('The Rise of Sozin|II —', [2], T('opponent', (c) => { const p = c.tp; if (p === undefined) { c.stop(); return; } c.v.p = p; const all = [...c.pl(p).graveyard, ...c.pl(p).hand, ...c.pl(p).library].filter((o) => !isLand(o)); const n = new Map<string, number>(); for (const o of all) n.set(o.card.name, (n.get(o.card.name) ?? 0) + 1); const l = [...n.keys()].sort((a, b) => cmcOf(all.find((o) => o.card.name === b)!) - cmcOf(all.find((o) => o.card.name === a)!)); c.v.l = l; c.opt('n', l, { txt: 'quale nome di carta?' }); }), (c) => { const nome = (c.v.l as string[])[c.i('n')]; const q = c.pl(c.v.p); c.log(`${c.name()} nomina ${nome}.`); c.search('v', [...q.graveyard, ...q.hand, ...q.library].filter((o) => o.card.name === nome), { max: 4, txt: 'quali carte con quel nome esili?' }); }, (c) => { for (const o of c.gotC('v')) c.exile(o); c.shuffle(c.v.p); });
defineCond<{ k: 'altar' }>({
  id: 'altar31',
  read: (c) => (c === 'you control a God, a Demigod, or a legendary enchantment' ? { k: 'altar' } : undefined),
  open: ({ state, player }) => state.battlefield.some((x) => x.controller === player && (hasSubtype(x.obj, 'God') || hasSubtype(x.obj, 'Demigod') || (isType(x.obj, 'Legendary') && isType(x.obj, 'Enchantment')))),
});
R('Unstable Molecule Suit|Equip commander', 'Equip commander creature {2}');
defineFilter<{ k: 'aura' }>({
  id: 'aur31',
  read: (f) => (/^creature with another Aura attached to it$/.test(f) ? { rest: 'creature', r: { k: 'aura' } } : undefined),
  ok: ({ state, perm, source }) => state.battlefield.some((a) => a.attachedTo === perm.obj.id && a.obj.id !== source?.id && isType(a.obj, 'Aura')),
});
G('Whenever you cast a spell that shares a creature type with ~, draw a card. This ability triggers only once each turn', { h: { e: 'cast', who: 'you', ok: (h) => !!h.o && kin(h.o, h.w.obj) } }, (c) => c.draw());
H('Sower of Discord|As ~ enters', { enter: (h, x, self) => {
  if (!self) return;
  const ps = h.s.players.filter((p) => !p.lost).sort((a, b) => Number(a.id === h.me) - Number(b.id === h.me) || a.life - b.life);
  ask312(h.s, h.me, x.obj, 'sower', ps.map((p) => p.name), { ids: ps.map((p) => p.id), min: 2, max: 2, ai: [0, 1], txt: 'scegli due giocatori.' });
} });
onAsk('sower', ({ state, picks, ids, x, player }) => { if (x) { bag(x).two312 = picks.map((i) => ids[i]) as never; log(state, `${x.obj.card.name}: ${picks.map((i) => state.players[ids[i]].name).join(' e ')}.`, player); } });
K('Sower of Discord|Whenever', { h: { e: 'dmg', toP: 'player', ok: (h) => !!(h.w.x11?.two312 as number[] | undefined)?.includes(h.ev.q!) && h.ev.to === undefined } }, (c) => { const o = ((c.self?.x11?.two312 ?? []) as number[]).find((p) => p !== c.p); if (o !== undefined) c.lose(c.n, o); });
{
  const q = 'is a 4/4 Elemental creature in addition to its other types and has indestructible, haste, and "Whenever ~ deals combat damage to a player, draw a card."';
  R('Bello, Bard of the Brambles|During your turn', `During your turn, each non-Equipment artifact you control with mana value 4 or greater ${q}`, `During your turn, each non-Aura enchantment you control with mana value 4 or greater ${q}`);
}
H('Coin of Mastery|Each creature you control', { pre: (h, x, self) => { if (!self && x.controller === h.me && isCreature(x.obj)) more(h.s, x, 'artifact'); } });
H('Kalain, Reclusive Painter|Other creatures you control', { pre: (h, x, self) => { if (!self && x.controller === h.me && isCreature(x.obj)) more(h.s, x, 'treasure'); } });
const more = (s: GameState, x: Permanent, k: 'artifact' | 'treasure') => { const m = x.obj.x11?.mana312 as Record<string, number> | undefined; if (m?.[k] && x.obj.x11?.castOn30 === s.turn) x.counters = (x.counters ?? 0) + m[k]; };
H('Unable to Scream|As long as', { noUp: (h: { w: Permanent }, x: Permanent) => h.w.attachedTo === x.obj.id });
H('Vizier of Many Faces|You may have', { enter: (h, x, self) => {
  if (!self || !(x.obj.token || x.obj.isToken) || !/-embalm/.test(x.obj.card.id)) return;
  const xs = h.s.battlefield.filter((y) => y !== x && isCreature(y.obj)).sort((a, b) => permValue0(b) - permValue0(a));
  ask312(h.s, h.me, x.obj, 'vizier', xs.map((y) => y.obj.card.name), { ids: xs.map((y) => y.obj.id), min: 0, txt: 'quale creatura copi?' });
} });
onAsk('vizier', ({ state, picks, ids, x, player, src }) => { const y = picks.length ? findPerm(state, ids[picks[0]]) : undefined; if (x && y) { const c = ctxOf(state, player, src); const o = ownCard(y.obj); c.mod(x, { cp: { ...o, id: `${o.id}-embalm`, colors: ['W'], manaCost: '', cmc: 0, typeLine: / — /.test(o.typeLine) ? o.typeLine.replace(/ — /, ' — Zombie ') : `${o.typeLine} — Zombie` } as never }, 'perm'); } });

// ————— 20–39 —————
chap('Maximum Carnage|I —', [1], (c) => { const s = st11(c.s); s.carn312 = [...((s.carn312 as object[]) ?? []), { p: c.me, t: c.s.turn }] as never; c.log('Fino al suo prossimo turno ogni creatura attacca se può, e non lui.'); });
{
  const go: Parameters<typeof chap>[2][] = [
    (c) => { c.v.k = c.random([0, 1, 2]); c.log(`${c.src.card.name}: ${['Unione', 'Difesa', 'Lotta'][c.v.k]}.`); const xs = c.v.k === 2 ? c.perms('creature').filter((x) => x.controller !== c.me) : c.perms('creature'); c.pick('t', xs, { min: c.v.k === 2 ? 0 : 1, bad: c.v.k === 2, txt: 'quale creatura?' }); },
    (c) => { const [t] = c.got('t'); if (c.v.k === 1) { c.ctr(t, 'shield'); if (t) c.gain(3); } else if (c.v.k === 0) c.ctr(t, '+1/+1', 3); else if (t && c.self) fight(c.s, c.me, c.self, t); },
  ];
  chap('Summon: Magus Sisters|I, II, III', [1, 2, 3], ...go);
  N('Summon: Magus Sisters', '• Combine', '• Defense', '• Fight', 'Combine Powers', 'Defense!', 'Fight!');
}
H('Displaced Dinosaurs|As a historic', { enter: (h, x) => { if (x.controller === h.me && permSpec18(x, 'historic permanent')) h.c.mod(x, { p: 7, t: 7, types: ['Creature'], keep: true, subs: ['Dinosaur'], keepSubs: true }, 'perm'); } });
H("Zurgo, Thunder's Decree|During your end step", { noSac: (h: { s: GameState; me: PlayerId }, x: Permanent) => h.s.step === 'end' && h.s.active === h.me && x.controller === h.me && !!(x.obj.token || x.obj.isToken) && permSpec18(x, 'Warrior') });
chap('Summon: Esper Valigarmanda|I —', [1], (c) => { for (const p of c.all) c.card(`g${p}`, c.pl(p).graveyard.filter((o) => isType(o, 'Instant') || isType(o, 'Sorcery')), { min: 1, txt: `quale carta esili dal cimitero di ${c.name(p)}?` }); }, (c) => { const l = c.all.flatMap((p) => c.gotC(`g${p}`)); for (const o of l) c.exile(o); X(c.src).val312 = l.map((o) => o.id); });
chap('Summon: Esper Valigarmanda|II, III, IV', [2, 3, 4], (c) => { c.mana('R'.repeat(Math.max(1, c.self?.lore ?? 1))); const ids = (c.src.x11?.val312 ?? []) as number[]; c.card('v', c.s.players.flatMap((q) => q.exile).filter((o) => ids.includes(o.id)), { txt: 'quale carta vuoi poter lanciare?' }); }, (c) => c.play(c.gotC('v'), { until: 'turn', anyColor: true }));
defineCond<{ n: number }>({
  id: 'life31',
  read: (c) => { const m = /^your life total is (?:at least (\d+) greater|greater) than your starting life total$/.exec(c); return m ? { n: Number(m[1] ?? 1) } : undefined; },
  open: ({ state, player, r }) => state.players[player].life >= 40 + r.n,
});
R('Elenda, Saint of Dusk|As long as', 'As long as your life total is greater than your starting life total, ~ gets +1/+1 and has menace.', 'As long as your life total is at least 10 greater than your starting life total, ~ gets +5/+5.');
H('Fblthp, Lost on the Range|The top card', { plotTop: true });
L('Fblthp, Lost on the Range|You may plot', () => true);
L("Minthara, Merciless Soul|~ has ward", (script) => x30(script, 'h312', { k: 'exp312' }));
hook('exp312', { ward: howMany('the number of experience counters you have') });
H("Greymond, Avacyn's Stalwart|As ~ enters", { enter: (h, x, self) => { if (self) ask312(h.s, h.me, x.obj, 'grey', ['attacco improvviso', 'cautela', 'legame vitale'], { min: 2, max: 2, ai: [0, 2], txt: 'scegli due abilità.' }); } });
onAsk('grey', ({ state, picks, x }) => { if (x) { bag(x).kw312 = picks.map((i) => ['first strike', 'vigilance', 'lifelink'][i]) as never; refreshAttachments(state); } });
H("Greymond, Avacyn's Stalwart|Humans you control have each", { on: (h, add) => { const kws = h.w.x11?.kw312 as never[] | undefined; if (kws) for (const y of h.c.mine('Human')) add(y.obj.id, { ...B0, keywords: kws }); } });
G('Whenever ~ becomes tapped for the first time during each of your turns, put a +1/+1 counter on it', { h: 'Whenever ~ becomes tapped' }, (c) => { if (c.s.active === c.me && c.times('tap') === 1) c.ctr(c.self, '+1/+1'); });
H('Liesa, Shroud of Dusk|Rather than pay', {
  selfCost: (s, o, cost) => { if (s.players[o.owner].commandZone.includes(o)) cost.generic = Math.max(0, cost.generic - 2 * (s.players[o.owner].commanderCasts[o.id] ?? 0)); },
  selfExtra: (s, o) => { const n = s.players[o.owner].commandZone.includes(o) ? s.players[o.owner].commanderCasts[o.id] ?? 0 : 0; return n ? { life: 2 * n } : undefined; },
});
defineCost<{ x24: true }>({
  id: 'enX31',
  read: (p) => (p === 'Pay X {E}' ? { x24: true } : undefined),
  ok: ({ state, player }) => (state.players[player].energy ?? 0) > 0,
  xs: ({ state, player }) => Array.from({ length: state.players[player].energy ?? 0 }, (_x, i) => i + 1),
  pay: ({ state, player, x }) => { const q = state.players[player]; q.energy = Math.max(0, (q.energy ?? 0) - (x ?? 0)); log(state, `${q.name} paga ${x} energia.`, player); },
});
/** "X are Equipment in addition to their other types and have "Equipped creature gets +2/+0" and equip {2}". */
defineRewrite((l0) => {
  const m = /^(Treasures|Blood tokens|Clues|Noncreature, non-Equipment artifacts) you control are Equipment in addition to their other types and have "(Equipped creature gets \+\d\/\+\d),?"(?:,? and)? equip (?:(Pirate) (\{\d\}), and equip )?(\{\d\})\.?$/.exec(l0);
  if (!m) return undefined;
  const g = m[1].startsWith('Noncreature') ? 'Noncreature non-Equipment artifacts' : m[1];
  return [[`EQP312 ${g}|${m[2]}|Equip ${m[5]}${m[3] ? `|Equip ${m[3]} ${m[4]}` : ''}`]];
});
defineFirstLine((script, line) => { const m = /^EQP312 (.+)$/.exec(line); if (!m) return false; const [g, ...t] = m[1].split('|'); return x30(script, 'eqp312', { g: { Treasures: 'Treasure', Clues: 'Clue', 'Blood tokens': 'Blood' }[g] ?? 'art', t }) && x30(script, 'h312', { k: 'eqp312' }); });
hook('eqp312', { on: (h, add) => {
  for (const r of JSON.parse(String(scriptX29(h.w.obj, 'eqp312') ?? '[]')) as { g: string; t: string[] }[]) for (const x of h.s.battlefield) {
    if (x.controller !== h.me) continue;
    const c = ownCard(x.obj), tl = x.obj.token || x.obj.isToken && !c.typeLine ? '' : c.typeLine;
    if (r.g === 'art' ? !permSpec18(x, 'artifact') || /\bEquipment\b/.test(tl.split(' // ')[0]) || isCreature(x.obj) : !permSpec18(x, r.g)) continue;
    add(x.obj.id, { ...B0, grant19: r.t, m29: [{ add: ['Equipment'] }] } as never);
  }
} });
H('Ruxa, Patient Professor|For each creature', { unbl: (h, x) => x.controller === h.me && permSpec18(x, 'creature') && noAb(x) });
const noAb = (x: Permanent) => { const c = x.obj.token ? undefined : x.obj.card; return x.obj.token ? !x.obj.token.keywords.length : !(c!.faces?.[0]?.oracleText ?? c!.oracleText).replace(/\([^)]*\)/g, '').trim(); };
H('Siege Behemoth|As long as ~ is attacking', { unbl: (h, x) => x.controller === h.me && isCreature(x.obj) && h.s.attacks.some((a) => a.attacker === h.w.obj.id) });
H('Altar of the Pantheon|Your devotion', { dev: 1 });

// ————— 40–59 —————
L('Herigast, Erupting Nullkite|Each creature spell', (script) => x30(script, 'zone29', { z: 'cast', sp: 'creature', g: 'Emerge {COST}', mvx: 0 }));
K('Comet, Stellar Pup|0:', (c) => { c.v.d = 1 + (c.random([0, 1, 2, 3, 4, 5]) ?? 0); c.log(`${c.name()} lancia un dado: ${c.v.d}.`); const w = c.self, d = c.v.d as number; const loy = (n: number) => { if (w) w.loyalty = Math.max(0, (w.loyalty ?? 0) + n); };
  if (d <= 2) { loy(2); for (const x of c.born(() => c.do('Create two 1/1 green Squirrel creature tokens'))) c.pump(x, 0, 0, 'haste'); }
  else if (d === 3) { loy(-1); c.card('g', c.pl().graveyard.filter((o) => cmcOf(o) <= 2), { min: 1, txt: 'quale carta riprendi in mano?' }); }
  else if (d <= 5) { const xs = [...c.s.battlefield.filter((x) => isCreature(x.obj) && x.controller !== c.me).sort((a, b) => permValue0(b) - permValue0(a)), ...c.mine('creature')], ps = [...c.opps, c.me]; c.ask('d', [...ps.map((p) => c.name(p)), ...xs.map((x) => nm(c.s, x.obj))], [...ps.map((p) => -1 - p), ...xs.map((x) => x.obj.id)], 1, 1, [0], 'a chi infligge danno Comet?'); }
  else { loy(1); if (w) { bag(w).loy312n = ((w.x11?.loy312t === c.s.turn ? Number(w.x11.loy312n) : 0) + 2) as never; bag(w).loy312t = c.s.turn; } } },
  (c) => { const d = c.v.d as number, w = c.self; if (d === 3) for (const o of c.gotC('g')) c.put(o, 'hand'); if (d === 4 || d === 5) { const id = c.f.a.d?.id[0]; const n = w?.loyalty ?? 0; if (id !== undefined) c.dmg(id < 0 ? -1 - id : c.perm(id), n); if (w) w.loyalty = Math.max(0, (w.loyalty ?? 0) - 2); } });
N('Comet, Stellar Pup', '1 or 2', '3 —', '4 or 5', '6 —');
S('Look at the top two cards of your library and exile them face down. For as long as they remain exiled, you may play them if you control a Wizard.', (c) => { const l = c.top(2); c.play(l, { until: 'exiled' }); for (const o of l) { const e = c.s.impulse10?.find((x) => x.obj === o.id && x.player === c.me); if (e) (e as { wiz312?: boolean }).wiz312 = true; } });
H('Pramikon, Sky Rampart|As ~ enters', { enter: (h, x, self) => { if (self) ask312(h.s, h.me, x.obj, 'dir', ['Sinistra', 'Destra'], { ids: [1, -1], ai: [h.s.nextId % 2], txt: 'scegli una direzione.' }); } });
onAsk('dir', ({ state, picks, ids, x, player }) => { if (x) { bag(x).dir312 = ids[picks[0] ?? 0]; log(state, `${x.obj.card.name}: ${picks[0] ? 'destra' : 'sinistra'}.`, player); } });
H('Pramikon, Sky Rampart|Each player may', { dir: true });
S('~ gets +X/+X until end of turn, where X is the amount of life you gained.', (c) => c.pump(c.self, c.n, c.n));
{
  const q = "At the beginning of combat on your turn, create a token that's a copy of ~, except it has haste and loses soulbond. Exile it at end of combat";
  L('Mirage Phalanx|As long as ~ is paired', (script) => { X(script).pairBonus = JSON.stringify({ p: 0, t: 0, kws: [], g: [q] }); return true; });
  S("Create a token that's a copy of ~, except it has haste and loses soulbond. Exile it at end of combat.", (c) => copyNoBond(c));
  const copyNoBond = (c: Parameters<Parameters<typeof L30>[1]>[0]) => {
    const card = ownCard(c.src);
    const cut = (t: string) => t.split('\n').filter((l) => !/^Soulbond\b/.test(l)).join('\n');
    const o = { ...c.src, front: undefined, card: { ...card, id: `${card.id}:nosb`, oracleText: cut(card.oracleText), ...(card.faces?.length && { faces: [{ ...card.faces[0], oracleText: cut(card.faces[0].oracleText) }, ...card.faces.slice(1)] }) } };
    for (const x of c.copyTok(o as never, { haste: true })) c.later('eoc', 'via312', x.obj.id);
  };
}
L30('via312', (c) => { const x = c.subP; if (x) c.exile(x); });
H('Azula, Cunning Usurper|During your turn', { flash: (h, o) => h.s.active === h.me && !isLand(o) && exw(h).includes(o) });
L('Azula, Cunning Usurper|During your turn', (script) => x30(script, 'exw29', { sp: '', mine: true, any30: true }));
L('Salvation Colossus|Unearth', (script) => { script.unearth = '{0}'; X(script).unEn312 = 8; return true; });
L('Dog Umbra|As long as another player', (script) => { script.umbra = true; X(script).dog312 = true; return x30(script, 'h312', { k: 'Dog Umbra|' }); });
hook('Dog Umbra|', { on: (h, add) => { const x = h.w.attachedTo === undefined ? undefined : findPerm(h.s, h.w.attachedTo); if (x && x.controller !== h.me) add(x.obj.id, { ...B0, grant19: ["~ can't attack", "~ can't block"] }); } });
H('Tectonic Split|As an additional cost', { selfExtra: (s, o) => { const n = Math.ceil(s.battlefield.filter((x) => x.controller === o.owner && isLand(x.obj)).length / 2); return n ? { cost17: [{ k: 'sac', n, spec: 'land' }] } : undefined; } });
H('The Twelfth Doctor|The first spell', { demo: (h, o) => o.x11?.from21 !== 'hand' && !casts312(h.s, h.me).some((x) => x.from !== 'hand') });
defineCost<{ n: number; sp: string }>({
  id: 'exTot31',
  read: (p) => { const m = /^Exile any number of historic cards from your graveyard with total mana value (\d+) or greater$/.exec(p); return m ? { n: Number(m[1]), sp: 'historic' } : undefined; },
  ok: ({ state, player, r }) => state.players[player].graveyard.filter((o) => castSpec16(o, r.sp)).reduce((s, o) => s + cmcOf(o), 0) >= r.n,
  pay: ({ state, player, r }) => { const q = state.players[player]; let t = 0; const l: CardObject[] = []; for (const o of q.graveyard.filter((c) => castSpec16(c, r.sp)).sort((a, b) => cmcOf(b) - cmcOf(a))) { if (t >= r.n) break; t += cmcOf(o); l.push(o); } for (const o of l) { q.graveyard.splice(q.graveyard.indexOf(o), 1); q.exile.push(o); } log(state, `${q.name} esilia ${l.length} carte storiche dal cimitero.`, player); },
});
chap('Summon: Brynhildr|I —', [1], (c) => { const l = c.top(1); X(c.src).bry312 = l.map((o) => o.id); c.play(l); });
chap('Summon: Brynhildr|II, III', [2, 3], (c) => { const ids = (c.src.x11?.bry312 ?? []) as number[]; c.play(c.pl().exile.filter((o) => ids.includes(o.id))); st11(c.s)[`haste312:${c.me}`] = c.s.turn; });
S('you may put a creature card from your hand onto the battlefield. If that card is an enchantment card, it enters tapped and attacking.', (c) => c.card('v', c.pl().hand.filter((o) => isCreature(o)), { txt: 'quale creatura metti sul campo?' }), (c) => { for (const o of c.gotC('v')) { const e = isType(o, 'Enchantment'); c.bf(o, c.me, e ? { tapped: true, atk: c.def(c.src.id) ?? true } : {}); } });
H('Scarlet Spider, Ben Reilly|If ~ was cast', { pre: (_h, x, self) => { const n = x.obj.x11?.web312 as { t: number; mv: number } | undefined; if (self && n) { x.counters = (x.counters ?? 0) + n.mv; delete x.obj.x11!.web312; } } });
R('Verdeloth the Ancient|Saproling creatures', 'Saproling creatures get +1/+1.', 'Other Treefolk creatures get +1/+1.');
H('Kid Loki|Each creature you control', { on: (h, add) => { const ids = new Set(log28(h.s).ev.filter((e) => e.e === 'ctr' && e.f === '+1/+1' && e.q === h.me).map((e) => e.o)); for (const x of creaturesOf(h.s, h.me)) if (ids.has(x.obj.id)) add(x.obj.id, { ...B0, keywords: ['hexproof'] }); } });
L('Access Maze|Once during each', (script) => x30(script, 'free29', { sp: '', hand: true, free: true, life: 'mv', once: 'mine' }));
void [opponents, power, colorsOf, millCards, askOpt10, when, live, parseEffects, goad, exiledWith25, defineRewrite];
