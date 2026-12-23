/** Ondata 31, area "statics1": Creare con materiali descritti, cloni, e il secondo blocco di carte. */
import { filterFrom, sub16 } from '../abilities.ts';
import type { ActivatedAbility, CardScript } from '../abilities.ts';
import {
  addTemp, bag, castSpec16, cmcOf, craftDo21, dealDamage, evalFor29, exiledWith25, findPerm, hasKw, hasSubtype, isCreature, isLand, isType, legalTargets, log, nm, opponents, permSpec18, permValue0, power, refreshAttachments, resolveEffects, scriptX29, shuffle16, toughness, transformPerm, typeLine, askOpt10,
} from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { takeControl } from './control.ts';
import { discardObj, discardValue, drawCards } from './draw.ts';
import { exileToPlay } from './impulse.ts';
import { log28 } from './turn-log.ts';
import { become29 } from './w29-activated-become.ts';
import { ownCard } from './become-copy.ts';
import { c9, defineCond, defineEffect, defineFirstLine, defineSentence29 } from './w31-reg-statics.ts';
import { any30, x30 } from './w30-statics-lib.ts';
import { actLines30 } from './w30-statics-rules.ts';
import { type Ctx, IS, K, type Part, T, types } from './w30-trigother-lib.ts';
import { C31, CAST31, COST31, D31, E31, ENDURE31, L, N31, P31, Q31, S31 as S, SBA31, W, X31, Z, castOne31, ctx31, end31, eff31, noDraw31, read31, rule31, time31 } from './w31-statics1-lib.ts';
import { D32 } from './w32-d-hook.ts';

const act = (x: Partial<ActivatedAbility>): ActivatedAbility => ({ mana: '', tap: false, sacrifice: false, payLife: 0, discard: 0, sorcery: false, ...x }) as ActivatedAbility;
const GY = 'grp';

// ————— Creare (Craft) con materiali descritti —————
interface Craft31 { n: number; max?: number; k: string }
const WHAT: Record<string, (o: CardObject) => boolean> = {
  creature: (o) => isType(o, 'Creature'),
  abil: (o) => !isLand(o) && actLines30(ownCard(o)).length > 0,
  share: () => true,
  redIS: (o) => IS(o) && castSpec16(o, 'red'),
  four: (o) => FOUR.some((t) => hasSubtype(o, t)),
  artifact: (o) => isType(o, 'Artifact'),
};
const FOUR = ['Dinosaur', 'Merfolk', 'Pirate', 'Vampire'];
/** Un materiale diverso per ciascuno dei quattro tipi? */
const match4 = (os: CardObject[], ts = FOUR): boolean => !ts.length || os.some((o, i) => hasSubtype(o, ts[0]) && match4(os.filter((_, j) => j !== i), ts.slice(1)));
const setOk = (k: string, os: CardObject[]) => (k === 'share' ? types(os[0] ?? ({ card: { typeLine: '' } } as CardObject)).some((t) => os.every((o) => isType(o, t))) : k === 'four' ? match4(os) : true);
function mats31(state: GameState, player: PlayerId, self: number, r: Craft31): CardObject[] {
  const f = WHAT[r.k];
  const low = (o: CardObject) => cmcOf(o) * 0.1;
  return [
    ...state.players[player].graveyard.filter(f).sort((a, b) => cmcOf(a) - cmcOf(b)),
    ...state.battlefield.filter((x) => x.controller === player && x.obj.id !== self && !x.obj.faceDown && f(x.obj)).sort((a, b) => permValue0(a) + low(a.obj) - permValue0(b) - low(b.obj)).map((x) => x.obj),
  ];
}
/** I primi materiali che vanno bene insieme, cominciando da quelli che valgono meno. */
function auto31(l: CardObject[], r: Craft31): CardObject[] | undefined {
  if (r.k === 'share') { for (let j = 1; j < l.length; j++) for (let i = 0; i < j; i++) if (setOk('share', [l[i], l[j]])) return [l[i], l[j]]; return undefined; }
  if (r.k === 'four') { const go = (ts: string[], left: CardObject[]): CardObject[] | undefined => { if (!ts.length) return []; for (const o of left) if (hasSubtype(o, ts[0])) { const z = go(ts.slice(1), left.filter((y) => y !== o)); if (z) return [o, ...z]; } return undefined; }; return go(FOUR, l); }
  return l.length >= r.n ? l.slice(0, r.n) : undefined;
}
defineCond<Craft31>({ id: 'craft31', read: () => undefined, open: ({ state, player, r, perm }) => !!perm && !!auto31(mats31(state, player, perm.obj.id, r), r) });
defineEffect<{ s: string }>({
  id: 'craft31',
  resolve: ({ state, player, source, e }) => {
    const r = JSON.parse(e.s) as Craft31;
    const l = mats31(state, player, source.id, r);
    const a = auto31(l, r);
    if (!a || !findPerm(state, source.id)) return true;
    askOpt10(state, player, source, { why: `craft31:${e.s.replaceAll(':', '¦')}`, options: l.map((o) => `${o.card.name}${findPerm(state, o.id) ? '' : ' (cimitero)'}`), min: r.n, max: r.max ?? r.n, ai: a.map((o) => l.indexOf(o)), ids: l.map((o) => o.id) }, 'quali materiali esili?');
    return true;
  },
  pick: ({ state, player, src, choice, picks, ids }) => {
    if (!src) return true;
    const r = JSON.parse(choice.why.slice(8).replaceAll('¦', ':')) as Craft31;
    const l = mats31(state, player, src.id, r);
    let os = picks.map((i) => l.find((o) => o.id === ids[i])).filter((o): o is CardObject => !!o);
    if (os.length < r.n || !setOk(r.k, os)) { os = auto31(l, r) ?? []; log(state, `${src.card.name}: i materiali scelti non vanno bene insieme, si prendono i primi adatti.`, player); }
    if (os.length >= r.n) craftDo21(state, player, src, os.map((o) => o.id));
    return true;
  },
});
defineFirstLine((script, line, isSpell) => {
  const m = !isSpell && /^Craft with (.+?) ((?:\{[^}]+\})+)$/.exec(line.replace(/\.$/, ''));
  if (!m) return false;
  const r: Craft31 | undefined = ({ creature: { n: 1, k: 'creature' }, 'four or more nonlands with activated abilities': { n: 4, max: 20, k: 'abil' }, 'two that share a card type': { n: 2, k: 'share' }, 'four or more red instant and/or sorcery cards': { n: 4, max: 20, k: 'redIS' }, 'a Dinosaur, a Merfolk, a Pirate, and a Vampire': { n: 4, k: 'four' }, 'six artifacts': { n: 6, k: 'artifact' } } as Record<string, Craft31>)[m[1]];
  if (!r) return false;
  script.activated.push(act({ text: line, mana: m[2], effects: [c9('craft31', { s: JSON.stringify(r) })], sorcery: true, requires10: `g18:k29:craft31:${JSON.stringify(r)}` } as never));
  return true;
});

// ————— «~ can be attached only to …»: l'equipaggiare cerca subito chi va bene —————
const only = (sp: string) => (s: CardScript) => { (s.x11 ??= {}).only31 = sp; };
L('~ can be attached only to a creature with power 3 or greater', only('creature with power 3 or greater'));
L('~ can be attached only to a legendary creature', only('legendary creature'));
defineFirstLine((script, line, isSpell) => {
  const sp = script.x11?.only31, m = /^Equip ((?:\{[^}]+\})+)$/.exec(line);
  const f = !isSpell && sp && m ? filterFrom(`${String(sp)} you control`) : undefined;
  if (!f) return false;
  script.activated.push(act({ text: line, mana: m![1], sorcery: true, effects: [{ kind: 'attach', target: f }] as never }));
  return true;
});

// ————— cloni —————
L("You may have ~ enter as a copy of a permanent you control, except it's legendary and snow in addition to its other types and, if it's a creature, it enters with two additional +1/+1 counters on it and has changeling", (s) => { s.clone10 = { from: 'spec19', spec: 'permanent', ctl: 'you', add: 'legendary snow', x29: { cr2: true, crTxt31: 'Changeling' } } as never; });
C31('~2 creature cards in graveyards', ({ state }) => state.players.reduce((n, p) => n + p.graveyard.filter((o) => isType(o, 'Creature')).length, 0) >= 2);
const c31 = (k: string) => `k29:c31:${JSON.stringify({ k })}`;
L('As ~ enters, you may exile two creature cards from graveyards. If you do, it enters as a copy of one of those cards with a number of additional +1/+1 counters on it equal to the power of the other card', (s) => { s.clone10 = { from: 'spec19', spec: 'creature', x29: { gy: 'any', c: c31('~2 creature cards in graveyards'), mimeo31: true, exile: true } } as never; });

// ————— carte fuori dal campo —————
L('Artifact landcycling {2}', (s) => { s.cycling = { mana: '{2}' }; (s.x11 ??= {}).typecycling = 'artifact land'; });
L('Merfolk and Druid cards in your graveyard have retrace', (s) => x30(s, 'zone29', { z: 'gy', sp: 'Merfolk or Druid', g: 'Retrace' }));
L('Creature cards in your graveyard have sneak {3}{B}', (s) => x30(s, 'zone29', { z: 'gy', sp: 'creature', g: 'Sneak {3}{B}' }));
L('You may cast creature spells from your graveyard using their sneak abilities', (s) => x30(s, 'snGy31', {}));
L('You may play Desert lands from your graveyard', (s) => x30(s, 'gyx29', { land: 'Desert' }));
L('You may cast spells with flash or flying from the top of your library', (s) => { x30(s, 'top29', { sp: 'nonland with flash' }); x30(s, 'top29', { sp: 'nonland with flying' }); });
L('You may play lands and cast spells from among cards exiled with ~. If you cast a spell this way, you may spend mana as though it were mana of any color to cast it', (s) => x30(s, 'exw29', { land: '', sp: '', any30: true }));
L('Once each turn, you may play a historic land or cast a historic spell from the top of your library. When you do, create a Food token', (s) => x30(s, 'top29', { land: 'historic', sp: 'historic', once: 'turn', fx31: 'Create a Food token.' }));
L("You may play lands and cast spells from among cards in your graveyard you've surveilled this turn. If you cast a spell this way, you pay life equal to its mana value rather than paying its mana cost", (s) => x30(s, 'gyx29', { land: '', sp: '', q30: 'surv31', life: 'mv' }));

// ————— parole di passaggio —————
const walk = (sp: string) => (s: CardScript) => x30(s, 'walk31', { sp });
L('Desertwalk', walk('Desert'));
L('Legendary landwalk', walk('legendary'));
L('Nonbasic landwalk', walk('nonbasic'));
W('First strike, legendary landwalk', 'First strike', 'Legendary landwalk');
const cloak = P31('cloak31', (state, w, add) => { const h = w.attachedTo === undefined ? undefined : findPerm(state, w.attachedTo); const t = w.x11?.lt30 ?? w.chosenType; if (h && t) add(h, { grant19: [`WALK31 ${String(t)}`] }); });
defineFirstLine((s, l) => { const m = /^WALK31 ([A-Za-z-]+)\.?$/.exec(l); return m ? x30(s, 'walk31', { sp: m[1] }) : false; });
L('Enchanted creature has landwalk of the chosen type', (s) => cloak(s));

// ————— righe dette in un altro modo —————
L('During your turn, ~ is a 4/4 Human Soldier creature with indestructible that\'s still a planeswalker', (s) => x30(s, 'st29', { w: [{ k: 'self' }], c: 'myTurn18', kws: ['indestructible'], b: [4, 4], m: { add: ['creature', 'Human', 'Soldier'] } }));
L("As long as it's your turn, ~ is a 4/4 Human Soldier creature with indestructible that's still a planeswalker", (s) => x30(s, 'st29', { w: [{ k: 'self' }], c: 'myTurn18', kws: ['indestructible'], b: [4, 4], m: { add: ['creature', 'Human', 'Soldier'] } }));
L('Enchanted creature loses all abilities and is a Citizen with base power and toughness 1/1 and "{T}: Add {C}" named Humble Merchant', (s) => x30(s, 'st29', { w: [{ k: 'host' }], m: { lose: true, subs: ['Citizen'], nm: 'Humble Merchant' }, b: [1, 1], g: ['{T}: Add {C}'] }));
W('If ~ would be dealt damage, prevent that damage and remove a +1/+1 counter from it', 'If damage would be dealt to ~, prevent that damage. Remove a +1/+1 counter from ~.');
L("Non-Human Werewolves you control can't transform", (s) => x30(s, 'noTr30', { w: [{ k: GY, who: 'you', sp: 'non-Human Werewolf' }] }));
L('All Forests and all Saprolings are 1/1 green Saproling creatures and Forest lands in addition to their other types', (s) => x30(s, 'st29', { w: [{ k: GY, sp: 'Forest' }, { k: GY, sp: 'Saproling' }], b: [1, 1], col: 'G', m: { add: ['creature', 'land', 'Saproling', 'Forest'] } }));
W("If ~ would be put into a graveyard, you may put it on top of its owner's library instead", 'If ~ would die, put it on top of its owner\'s library instead.');
N31('SCYTHE31', ({ state, src }) => { const w = src && findPerm(state, src.id); const o = w && exiledWith25(state, w).at(-1); return o ? state.battlefield.filter((x) => isLand(x.obj) && !x.obj.faceDown && x.obj.card.name === o.card.name).length : 0; });
W('Equipped creature gets +1/+1 for each land on the battlefield with the same name as the exiled card', 'Equipped creature gets +X/+X, where X is SCYTHE31.');
C31('an artifact creature you control is attacking', ({ state, me }) => state.attacks.some((a) => { const x = findPerm(state, a.attacker); return !!x && x.controller === me && isType(x.obj, 'Artifact') && isCreature(x.obj); }));
W("Lands on the battlefield and land cards in graveyards can't be the targets of spells or abilities your opponents control", "Lands can't be the targets of spells or abilities your opponents control.");
L('Equipment you control have equip Knight {0}', (s) => x30(s, 'st29', { w: [{ k: GY, who: 'you', sp: 'Equipment' }], g: ['Equip Knight {0}'] }));
L('Equipment named Sword of Kaldra, ~, and Helm of Kaldra have indestructible', (s) => x30(s, 'st30', { w: ['Sword of Kaldra', 'Shield of Kaldra', 'Helm of Kaldra'].map((nx) => ({ k: GY, sp: 'Equipment', nx })), kws: ['indestructible'] }));
L('~', (s) => { s.keywords.add('flash'); });
// Nessuno ha dadi planari in un mazzo Commander; né una pila di piani.
Z('If you would roll one or more planar dice, instead roll that many planar dice plus one and ignore one', 'If you would planeswalk, instead look at the top two cards of your planar deck, put one on the bottom of your planar deck and the other on top, then planeswalk');
L('Reconfigure—Pay {2} or {E}{E}{E}', (s) => {
  const n = s.activated.length;
  const e = sub16('Pay {E}{E}{E}: Draw a card.', false)?.activated[0];
  if (!e || !read31(s, false, ['Reconfigure {2}'])) return false;
  for (const a of s.activated.slice(n)) s.activated.push({ ...a, mana: '', ...Object.fromEntries(Object.entries(e).filter(([k]) => !['text', 'mana', 'effects', 'sorcery'].includes(k) && !(k in a))), ...((e as { cost17?: unknown }).cost17 !== undefined && { cost17: (e as { cost17?: unknown }).cost17 }), text: a.text.replace('{2}', '{E}{E}{E}') } as never);
  return true;
});
L("Enchanted planeswalker has \"[−12]: You get an emblem with 'You may activate loyalty abilities of planeswalkers you control on any player's turn any time you could cast an instant.'\"", (s) => x30(s, 'st29', { w: [{ k: 'host' }], g: ['−12: You get an emblem with LOYEMB31'] }));
S('You get an emblem with LOYEMB31.', (c) => {
  const card = { ...c.src.card, id: 'emb31:teferi', name: "Talento di Teferi", typeLine: 'Emblem', oracleText: 'Planeswalkers you control have "You may activate loyalty abilities of ~ on any player\'s turn any time you could cast an instant."', faces: undefined, power: undefined, toughness: undefined, loyalty: undefined, manaCost: '' };
  (c.s.emblems ??= []).push({ player: c.me, obj: { id: c.s.nextId++, card, owner: c.me, isCommander: false } } as never);
  c.log(`${c.name()} ottiene un emblema: abilità di fedeltà in ogni turno.`); c.refresh();
});

// ————— inneschi —————
K('Quintorius, Loremaster|At the beginning', { h: 'At the beginning of your end step' }, (c) => c.card('g', c.gy().filter((o) => !isLand(o) && !isType(o, 'Creature')), { min: 1, txt: 'quale carta né creatura né terra esili?' }), (c) => { const [o] = c.gotC('g'); if (!o) return c.stop(); c.exile(o); c.do('Create a 3/2 red and white Spirit creature token.'); });
C31('you drew two or more cards this turn', ({ state, me }) => log28(state).ev.filter((e) => e.e === 'draw' && e.p === me).length >= 2);
S("Choose target card exiled with ~. You may cast that card this turn without paying its mana cost. If that spell would be put into a graveyard, put it on the bottom of its owner's library instead.", (c) => c.card('g', c.exiledWith().filter((o) => !isLand(o)), { min: 1, txt: 'quale carta esiliata potrai lanciare gratis?' }), (c) => { const [o] = c.gotC('g'); if (!o) return; c.play([o], { until: 'turn', free: true }); bag(o).bot30 = c.s.turn; });
const cols = E31('cols31', (state, x, _d, ask) => {
  const p = state.players[x.controller];
  const n = (k: string) => [...p.library, ...p.hand].filter((o) => o.card.colors.includes(k as 'W')).length;
  const l = [...'WUBRG'];
  ask({ options: ['bianco', 'blu', 'nero', 'rosso', 'verde'], min: 2, max: 2, ai: [...l].sort((a, b) => n(b) - n(a)).slice(0, 2).map((k) => l.indexOf(k)), txt: 'scegli due colori.' });
}, (_state, x, _ids, picks) => { bag(x).cols30 = picks.map((i) => 'WUBRG'[i]).join(''); });
L('As ~ enters, choose two colors', (s) => cols(s));
K("Tablet of the Guilds|Whenever you cast a spell", { h: { e: 'cast', who: 'you' } }, (c) => { const ks = String(c.self?.x11?.cols30 ?? ''); const o = c.sub; if (o) c.gain([...ks].filter((k) => castSpec16(o, ({ W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' } as Record<string, string>)[k])).length); });
K('Taii Wakeen, Perfect Shot|Whenever', { h: { e: 'dmg', who: 'you', f: 'noncombat', ok: (h) => { const y = h.ev.to === undefined ? undefined : findPerm(h.s, h.ev.to); return !!y && isCreature(y.obj) && h.ev.n === toughness(y); } } }, (c) => c.draw());
D31('taii31', (x) => (!x.combat && x.by === x.me ? x.n + (x.d.n as number) : undefined));
S('If a source you control would deal noncombat damage to a permanent or player this turn, it deals that much damage plus X instead.', (c) => time31(c.s, { id: 'taii31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { n: c.item.x ?? c.src.xPaid ?? 0 }, nm: c.src.card.name }));
S('If a source would deal damage to a player or battle this turn, it deals that much damage plus 2 instead.', (c) => time31(c.s, { id: 'plus2p31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', nm: c.src.card.name }));
D31('plus2p31', (x) => (!x.tp || isType(x.tp.obj, 'Battle') ? x.n + 2 : undefined));
D31('sky31', (x) => (x.combat && !x.np && !x.tp && x.vic === x.me ? 0 : undefined), 1);
K('Suppressor Skyguard', { h: 'Whenever a player attacks you' }, (c) => { const a = c.s.active; if (c.all.some((q) => q !== a && q !== c.me && !c.s.attacks.some((z) => z.defender === q))) time31(c.s, { id: 'sky31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', nm: c.src.card.name }); });
S('Target creature gets +5/+5 and gains indestructible until end of turn. All creatures your opponents control able to block that creature this turn do so.', T('creature', (c) => { c.pump(c.t, 5, 5, 'indestructible'); c.do('All creatures able to block target creature this turn do so.', { on: [c.t!] }); }, 'mine'));
K('Weeping Angel|Whenever', (c) => { if (c.self) time31(c.s, { id: 'noCre31', k: 'st', ctl: c.me, src: c.src.id, until: 'turn', d: { k: 'on' }, nm: c.src.card.name }); c.refresh(); });
const angel = D31('angel31', (x) => {
  if (x.np || !x.combat || !x.tp || !isCreature(x.tp.obj) || x.src.id !== x.w?.obj.id) return;
  const y = x.tp.obj, q = x.state.players[y.owner];
  log(x.state, `${nm(x.state, x.src)}: ${nm(x.state, y)} finisce nel grimorio.`, x.me);
  const c = ctx31(x.state, x.me, x.src);
  c.bounce(x.tp); if (q.hand.includes(y)) { c.put(y, 'top'); }
  shuffle16(x.state, q.library);
  return 0;
}, 1);
L("If ~ would deal combat damage to a creature, prevent that damage and that creature's owner shuffles it into their library", (s) => angel(s));
S('Target player mills two cards, then exiles their graveyard.', T('player', (c) => { const p = c.tp!; c.mill(2, p); const l = [...c.gy('', p)]; for (const o of l) c.exile(o); const w = c.self; if (w) bag(w).exw25 = [...((w.x11?.exw25 ?? []) as number[]), ...l.map((o) => o.id)] as never; }));
S("Put all creature cards exiled with ~ onto the battlefield face down under your control. They're 2/2 Cyberman artifact creatures.", (c) => { for (const o of c.exiledWith().filter((y) => isType(y, 'Creature'))) { const x = c.manifest(o); if (x) { delete bag(x.obj).manifest18; bag(x.obj).tl = 'Artifact Creature — Cyberman'; } } c.refresh(); });
defineSentence29((s) => (/^Time travel$/.test(s) ? [c9('pg29', { s: JSON.stringify([{ op: 'tempo30' }]) })] : undefined));
S('Time travel, then time travel.', (c) => c.do('Time travel.'), (c) => c.do('Time travel.'));
S("Exile the top five cards of your library. For each nonland card exiled this way, put a number of time counters on that card equal to its mana value. If it doesn't have suspend, it gains suspend.", (c) => { for (const o of c.top(5)) if (isLand(o) || cmcOf(o) <= 0) c.exile(o); else c.suspend(o, cmcOf(o)); });
/** The Valeyard: la scelta si affronta altre volte (al massimo tre: gli altri giocatori). */
const dalekQ = (c: Ctx) => { const v = (p: PlayerId, d: boolean) => c.creatures(p).filter((x) => c.is(x, 'Dalek') === d).reduce((n, x) => n + permValue0(x), 0); c.opt('o', ['Distruggi tutti i Dalek: ogni avversario di chi controlla la Saga perde vita pari alla forza dei Dalek morti in questo turno', 'Distruggi tutte le creature non Dalek'], { p: c.v.p, txt: 'quale scelta malvagia?', ai: c.perms('Dalek creature').reduce((n, x) => n + power(x), 0) >= c.pl(c.v.p).life || v(c.v.p, false) < 3 ? 1 : 0 }); };
const dalekF: Part[] = [(c) => { const d = c.i('o') === 0; for (const x of c.perms('creature').filter((y) => c.is(y, 'Dalek') === d)) c.destroy(x); if (d) c.v.go = true; }, (c) => { if (!c.v.go) return; const n = c.evs('die', (e) => !!e.c && /\bDalek\b/.test(e.c.typeLine)).reduce((k, e) => k + Math.max(0, e.pw ?? 0), 0); for (const p of c.opps) c.lose(n, p); }];
const dalekR = (c: Ctx) => { c.v.k = Number(c.v.k ?? 0) + 1; c.v.go = false; if (c.v.k > (D32.vill?.(c.s, c.v.p) ?? 0)) c.stop(); else dalekQ(c); };
S("Target opponent faces a villainous choice — Destroy all Dalek creatures and each of your opponents loses life equal to the total power of Daleks that died this turn, or destroy all non-Dalek creatures.", T('opponent', (c) => { c.v.p = c.tp; dalekQ(c); }), ...dalekF, dalekR, ...dalekF, dalekR, ...dalekF, dalekR, ...dalekF);

// ————— danno —————
/** Il danno a `me` (e/o ai suoi permanenti) passa a un permanente. */
D31('redir31', (x) => {
  const to = findPerm(x.state, x.d.to as number);
  if (!to || x.tp === to || !(x.tp ? x.tp.controller === x.me && (x.d.what !== 'cr' || isCreature(x.tp.obj)) : x.vic === x.me && x.d.you)) return;
  log(x.state, `Il danno di ${nm(x.state, x.src)} passa a ${nm(x.state, to.obj)}.`, x.me);
  dealDamage(x.state, x.src, { kind: 'perm', id: to.obj.id }, x.n, x.dt, x.ll);
  return 0;
}, 1);
K('Saving Grace', (c) => { if (c.host) time31(c.s, { id: 'redir31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { to: c.host.obj.id, you: true, what: 'perm' }, nm: c.src.card.name }); });
D31('frog31', (x) => (x.combat && !x.np && x.src.id !== x.d.o && !!findPerm(x.state, x.src.id) ? 0 : undefined), 1);
K('Haze Frog', (c) => time31(c.s, { id: 'frog31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { o: c.src.id }, nm: c.src.card.name }));
D31('ria31', (x) => {
  if (!x.combat || x.np || x.src.id !== x.d.o || x.tp || !x.r) return;
  // "To one or more players": tutto il danno di quella creatura in questo scontro.
  log(x.state, `${nm(x.state, x.src)}: ${x.n} danni prevenuti.`, x.me);
  const w = x.w?.obj ?? x.src;
  end31(x.state, x.r);
  const e = eff31('Create X 1/1 colorless Phyrexian Mite artifact creature tokens with toxic 1 and "~ can\'t block."');
  if (e) ctx31(x.state, x.me, w).do('Create X 1/1 colorless Phyrexian Mite artifact creature tokens with toxic 1 and "~ can\'t block."', { x: x.n });
  return 0;
}, 1);
K('Ria Ivor, Bane of Bladehold|At the beginning', { h: 'At the beginning of combat on your turn' }, T('creature', (c) => time31(c.s, { id: 'ria31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { o: c.t!.obj.id }, nm: c.src.card.name }), 'mine'));
const obosh = D31('obosh31', (x) => (x.by === x.me && !isLand(x.src) && cmcOf(x.src) % 2 === 1 ? x.n * 2 : undefined));
L('If a source you control with an odd mana value would deal damage to a permanent or player, it deals double that damage to that permanent or player instead', (s) => obosh(s));
/** La prossima volta che quella fonte infliggerebbe danno: il doppio, o niente. */
D31('next31', (x) => { if (x.src.id !== x.d.o || (x.d.cb && !x.combat) || !x.r) return; if (x.d.x2) { end31(x.state, x.r); return x.n * 2; } if (x.np) return; end31(x.state, x.r); log(x.state, `${nm(x.state, x.src)}: ${x.n} danni prevenuti.`, x.me); return 0; }, 1);
K('Impulsive Maneuvers', { h: { e: 'attack', sp: 'creature' } }, (c) => { if (c.sub) time31(c.s, { id: 'next31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { o: c.sub.id, cb: true, x2: c.flip() }, nm: c.src.card.name }); });
S('Choose a source you control and flip a coin. If you win the flip, the next time that source would deal damage this turn, it deals double that damage instead. If you lose the flip, the next time it would deal damage this turn, prevent that damage.', (c) => { const l = [...c.s.stack.filter((i) => i.controller === c.me && i.source.id !== c.src.id).map((i) => i.source), ...c.mine().sort((a, b) => Number(!!c.attacks(b)) - Number(!!c.attacks(a)) || power(b) - power(a)).map((x) => x.obj)]; c.ask('s', l.map((o) => o.card.name), l.map((o) => o.id), 1, 1, [0], 'quale fonte?'); }, (c) => { const id = c.f.a.s?.id[0]; if (id !== undefined) time31(c.s, { id: 'next31', k: 'dmg', ctl: c.me, src: c.src.id, until: 'turn', d: { o: id, x2: c.flip() }, nm: c.src.card.name }); });
const deif = D31('deif31', (x) => { if (!x.tp || !x.w || x.tp.controller !== x.w.controller || !isType(x.tp.obj, 'Planeswalker') || isCreature(x.tp.obj) || !x.w.chosenType || !hasSubtype(x.tp.obj, x.w.chosenType) || !x.state.battlefield.some((y) => y.controller === x.me && isCreature(y.obj))) return; const l = x.tp.loyalty ?? 0; return x.n >= l ? Math.max(0, l - 1) : undefined; }, 2);
L('As long as you control a creature, if damage dealt to a planeswalker you control of the chosen type would result in all loyalty counters on it being removed, instead all but one of those counters are removed', (s) => deif(s));
const PW = ['Jace', 'Chandra', 'Liliana', 'Gideon', 'Garruk', 'Ajani', 'Nissa', 'Teferi', 'Sorin', 'Elspeth', 'Vraska', 'Kaya', 'Nahiri', 'Tezzeret', 'Ashiok', 'Karn', 'Ugin', 'Tamiyo', 'Kaito', 'Narset', 'Vivien', 'Domri', 'Ral', 'Saheeli', 'Tibalt', 'Urza', 'Wrenn'];
const pwt = E31('pwt31', (state, x, _d, ask) => {
  const p = state.players[x.controller];
  const ts = (o: CardObject) => (typeLine(o).split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean);
  const own = [...state.battlefield.filter((y) => y.controller === p.id).map((y) => y.obj), ...p.hand, ...p.graveyard, ...p.library, ...p.commandZone].filter((o) => isType(o, 'Planeswalker')).flatMap(ts);
  const l = [...new Set([...own, ...PW])];
  const n = (t: string) => own.filter((y) => y === t).length;
  ask({ options: l, ai: [l.indexOf([...l].sort((a, b) => n(b) - n(a))[0])], txt: 'scegli un tipo di planeswalker.' });
}, (_s, x, _ids, picks) => { const st = _s; const p = st.players[x.controller]; const ts = (o: CardObject) => (typeLine(o).split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean); const own = [...st.battlefield.filter((y) => y.controller === p.id).map((y) => y.obj), ...p.hand, ...p.graveyard, ...p.library, ...p.commandZone].filter((o) => isType(o, 'Planeswalker')).flatMap(ts); x.chosenType = [...new Set([...own, ...PW])][picks[0]]; log(st, `${nm(st, x.obj)}: scelto il tipo ${x.chosenType}.`, x.controller); });
L('As ~ enters, choose a planeswalker type', (s) => pwt(s));

// ————— pescate —————
const uba = Q31('uba31', ({ state, p, w }) => { const o = state.players[p].library[0]; if (!o) return false; exileToPlay(state, p, [o], { until: 'turn' }); log(state, `${w ? nm(state, w.obj) : 'Uba Mask'}: ${state.players[p].name} esilia ${o.card.name} invece di pescare e può giocarla in questo turno.`, p); return true; });
L('If a player would draw a card, that player exiles that card face up instead', (s) => uba(s));
Z('Each player may play lands and cast spells from among cards they exiled with ~ this turn');
const arch = Q31('arch31', ({ state, p, me, w }) => {
  if (p !== me || !w || (w.named?.quest ?? 0) < 6) return false;
  const c = ctx31(state, me, w.obj);
  const l = c.lib().sort((a, b) => cmcOf(b) - cmcOf(a));
  if (!l.length) return false;
  const best = l.findIndex((o) => !isLand(o));
  askOpt10(state, p, w.obj, { why: 'arch31', options: l.map((o) => o.card.name), min: 0, max: 1, ai: [Math.max(0, best)], ids: l.map((o) => o.id) }, 'quale carta cerchi invece di pescare? (nessuna: peschi)');
  return true;
});
defineEffect({ id: 'arch31', resolve: () => true, pick: ({ state, player, src, picks, ids }) => {
  const w = src && findPerm(state, src.id);
  if (!picks.length) { noDraw31(w, () => drawCards(state, player, 1)); return true; }
  const p = state.players[player], i = p.library.findIndex((o) => o.id === ids[picks[0]]);
  if (i >= 0) p.hand.push(...p.library.splice(i, 1));
  shuffle16(state, p.library);
  log(state, `${p.name} cerca una carta invece di pescare.`, player);
  return true;
} });
L('As long as ~ has six or more quest counters on it, if you would draw a card, you may instead search your library for a card, put that card into your hand, then shuffle', (s) => arch(s));
const scion = Q31('scion31', ({ state, p, me, w, drawn }) => {
  if (p !== me || !w || drawn > 0 || w.x11?.scion31 === state.turn) return false;
  const l = state.players[p].library.slice(0, 2);
  if (!l.length) return false;
  bag(w).scion31 = state.turn;
  const lands = state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length;
  askOpt10(state, p, w.obj, { why: 'scion31', options: l.map((o) => o.card.name), min: 1, max: 1, ai: [l.length > 1 && (lands >= 5 ? !isLand(l[0]) && isLand(l[1]) : isLand(l[0]) && !isLand(l[1])) ? 1 : 0], ids: l.map((o) => o.id) }, 'quale carta metti nel cimitero? (l\'altra resta in cima, poi peschi)');
  return true;
});
defineEffect({ id: 'scion31', resolve: () => true, pick: ({ state, player, src, picks, ids }) => { const p = state.players[player], i = p.library.findIndex((o) => o.id === ids[picks[0]]); if (i >= 0) { const [o] = p.library.splice(i, 1); p.graveyard.push(o); log(state, `${p.name} mette ${o.card.name} nel cimitero.`, player); } noDraw31(src && findPerm(state, src.id), () => drawCards(state, player, 1)); return true; } });
L('The first time you would draw a card each turn, instead look at the top two cards of your library. Put one of them into your graveyard and the other back on top of your library. Then draw a card', (s) => scion(s));
const chains = Q31('chains31', ({ state, p, w, exempt }) => {
  if (exempt || !w) return false;
  const q = state.players[p];
  if (!q.hand.length) { ctx31(state, p, w.obj).mill(1, p); return true; }
  const lands = state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length;
  const l = [...q.hand].sort((a, b) => discardValue(a, lands) - discardValue(b, lands));
  askOpt10(state, p, w.obj, { why: 'chains31', options: l.map((o) => o.card.name), min: 1, max: 1, ai: [0], ids: l.map((o) => o.id) }, 'quale carta scarti? (poi peschi)');
  return true;
});
defineEffect({ id: 'chains31', resolve: () => true, pick: ({ state, player, src, picks, ids }) => { const o = state.players[player].hand.find((x) => x.id === ids[picks[0]]); if (o) { discardObj(state, player, o); noDraw31(src && findPerm(state, src.id), () => drawCards(state, player, 1)); } return true; } });
L("If a player would draw a card except the first one they draw in each of their draw steps, that player discards a card instead. If the player discards a card this way, they draw a card. If the player doesn't discard a card this way, they mill a card", (s) => chains(s));
const isl = Q31('isl31', ({ state, p, me, w, exempt }) => {
  if (p !== me || !exempt || !w || state.active !== me) return false;
  const c = ctx31(state, me, w.obj);
  const danger = c.opps.reduce((n, q) => n + c.creatures(q).filter((x) => !hasKw(x.obj, 'flying')).reduce((k, x) => k + power(x), 0), 0) >= state.players[me].life + c.creatures().reduce((n, x) => n + toughness(x), 0);
  askOpt10(state, me, w.obj, { why: 'isl31', options: ['Pesca', 'Salta la pescata'], min: 1, max: 1, ai: [danger ? 1 : 0] }, 'salti la pescata? (fino al tuo prossimo turno ti attaccano solo creature con volare o passa-isole)');
  return true;
});
defineEffect({ id: 'isl31', resolve: () => true, pick: ({ state, player, src, picks }) => { const w = src && findPerm(state, src.id); if (picks[0] === 1 && src) time31(state, { id: 'isl31', k: 'x', ctl: player, src: src.id, until: 'next', nm: src.card.name }); else noDraw31(w, () => drawCards(state, player, 1)); return true; } });
L("If you would draw a card during your draw step, instead you may skip that draw. If you do, until your next turn, you can't be attacked except by creatures with flying and/or islandwalk", (s) => isl(s));

// ————— inneschi in più —————
const HURT = new Set(['dealt16', 'dealtC21', 'crDealt22', 'eqDealt21', 'enchDealt18', 'dmgAnyCr18', 'dmgCreature17', 'plDealt21']);
const wayta = X31('wayta31', ({ state, w, src, event, cause }) => !!findPerm(state, src.id) && ((HURT.has(event) && !!cause && findPerm(state, cause.id)?.controller === w.controller && isType(cause, 'Creature')) || (event === 'log28' && ((e) => !!e && e.e === 'dmg' && e.to !== undefined && e.q === w.controller && /\bCreature\b/.test(e.toC?.typeLine ?? ''))(log28(state).ev.at(-1)))));
L('If a creature you control being dealt damage causes a triggered ability of a permanent you control to trigger, that ability triggers an additional time', (s) => wayta(s));
L('Room abilities of dungeons you own trigger an additional time', (s) => x30(s, 'rooms31', {}));

// ————— entrare, morire, mana —————
const ixi = E31('ixi31', (state, x) => { for (const y of state.battlefield) if (y !== x && isCreature(y.obj) && !y.obj.token && !y.obj.isToken && !y.obj.faceDown) { y.obj.faceDown = true; y.obj.token = { power: 2, toughness: 2, colors: [], keywords: [] }; } log(state, `${nm(state, x.obj)}: tutte le altre creature non pedina vanno a faccia in giù.`, x.controller); refreshAttachments(state); });
L('As ~ enters, turn all other nontoken creatures face down', (s) => ixi(s));
L('Spend only mana produced by creatures to cast ~', (s) => { (s.x11 ??= {}).onlyMana31 = 'creature'; });
L("You can't spend mana to cast ~", (s) => { (s.x11 ??= {}).onlyMana31 = 'none'; });
ENDURE31.push((state, p) => {
  const w = state.battlefield.find((x) => x.controller === p && !x.obj.faceDown && !!scriptX29(x.obj, 'endure31'));
  if (!w) return false;
  const was = w.obj.card;
  transformPerm(state, w);
  if (w.obj.card === was) return false;
  state.players[p].life = 3;
  log(state, `${nm(state, w.obj)} si trasforma: ${state.players[p].name} resta a 3 punti vita.`, p);
  return true;
});
L("If your life total would be reduced to 0 or less, instead transform ~ and your life total becomes 3. Then if ~ didn't transform this way, you lose the game", (s) => { (s.x11 ??= {}).endure31 = true; });

// ————— Fealty to the Realm —————
L('The monarch controls enchanted creature', (s) => x30(s, 'feal31', {}));
SBA31.push((state) => {
  for (const x of [...state.battlefield]) {
    const w = state.battlefield.find((a) => a.attachedTo === x.obj.id && !a.obj.faceDown && !!scriptX29(a.obj, 'feal31'));
    const was = x.x11?.feal31 as { p: PlayerId } | undefined;
    if (w && state.monarch !== undefined && x.controller !== state.monarch) { if (!was) bag(x).feal31 = { p: x.controller } as never; takeControl(state, state.monarch, x); } else if (!w && was) { delete x.x11!.feal31; if (x.controller !== was.p && !state.players[was.p].lost) takeControl(state, was.p, x); }
  }
});

// ————— Mavinda —————
S("You may cast target instant or sorcery card from your graveyard this turn. If that spell doesn't target a creature you control, it costs {8} more to cast this way. If that spell would be put into your graveyard, exile it instead.", (c) => c.card('g', c.gy().filter(IS), { min: 1, txt: 'quale carta potrai lanciare dal cimitero?' }), (c) => { const [o] = c.gotC('g'); if (!o) return; ((c.s.x11 ??= {}).gy30 = [...((c.s.x11.gy30 ?? []) as unknown as object[]), { p: c.me, id: o.id, t: c.s.turn }] as never); bag(o).mav31 = c.s.turn; });
COST31.push((state, o, c, targets) => {
  if (o.x11?.mav31 !== state.turn || !state.players[o.owner].graveyard.includes(o)) return c;
  const mine = targets ? targets.some((t) => t.kind === 'perm' && ((x) => !!x && isCreature(x.obj) && x.controller === o.owner)(findPerm(state, t.id))) : /\btarget (?:[a-z]+ )?creature/.test(o.card.oracleText) && state.battlefield.some((x) => x.controller === o.owner && isCreature(x.obj));
  return mine ? c : { ...c, generic: c.generic + 8 };
});

// ————— Sanwell, Echoing Equation —————
K('Sanwell, Avenger Ace|Whenever', (c) => { c.v.l = c.top(6).map((o) => o.id); for (const o of c.top(6)) c.exile(o); }, ...castOne31('g', (c) => (c.v.l as number[]).map((id) => c.obj(id)).filter((o): o is CardObject => !!o && (hasSubtype(o, 'Vehicle') || (isType(o, 'Artifact') && isType(o, 'Creature')))), { txt: 'quale Veicolo o creatura artefatto lanci?' }), (c) => c.bottom((c.v.l as number[]).filter((id) => id !== c.v.cast).map((id) => c.obj(id)).filter((o): o is CardObject => !!o && c.s.players.some((p) => p.exile.includes(o)))));
/** `x` diventa una copia di `o` che non è leggendaria. */
export function copyNL31(c: Ctx, x: Permanent, o: Permanent) { const b = o.obj.front ?? ownCard(o.obj); const f = (t: string) => t.replace(/\bLegendary /, ''); const card = { ...b, id: `${b.id}:nl`, typeLine: f(b.typeLine), ...(b.faces?.length && { faces: [{ ...b.faces[0], typeLine: f(b.faces[0].typeLine) }, ...b.faces.slice(1)] }) }; become29(c.s, x, { cp: card } as never, 'eot', c.me, c.src.id); }
S("Choose target creature you control. Each other creature you control becomes a copy of it until end of turn, except those creatures aren't legendary.", T('creature you control', (c) => { for (const x of c.creatures()) if (x !== c.t) copyNL31(c, x, c.t!); c.refresh(); }));

// ————— Ian Malcolm —————
L("During each player's turn, that player may cast a spell from among the cards they don't own exiled with ~, and mana of any type can be spent to cast it", (s) => x30(s, 'ian31', {}));
SBA31.push((state) => {
  const a = state.active;
  for (const w of state.battlefield) {
    if (w.obj.faceDown || !scriptX29(w.obj, 'ian31')) continue;
    const l = (state.impulse10 ??= []) as { player: PlayerId; obj: number; turn: number; any26?: boolean; ian31?: number }[];
    const used = w.x11?.ian31 === state.turn;
    if (used) { if (l.some((x) => x.ian31 === w.obj.id)) state.impulse10 = l.filter((x) => x.ian31 !== w.obj.id) as never; continue; }
    for (const o of exiledWith25(state, w)) if (o.owner !== a && !isLand(o) && !l.some((x) => x.obj === o.id && x.player === a && x.turn === state.turn)) l.push({ player: a, obj: o.id, turn: state.turn, any26: true, ian31: w.obj.id });
  }
});
CAST31.push((state, ev) => { const k = ((state.impulse10 ?? []) as { player: PlayerId; obj: number; ian31?: number }[]).find((x) => x.obj === ev.o && x.player === ev.p && x.ian31 !== undefined); const w = k && findPerm(state, k.ian31!); if (w) bag(w).ian31 = state.turn; });

// ————— pedine rubate, terre rubate, monete —————
K('Crafty Cutpurse', (c) => time31(c.s, { id: 'cutp31', k: 'tok', ctl: c.me, src: c.src.id, until: 'turn', nm: c.src.card.name }));
const pref = (opts: string[], mk: string[], txt = 'come saranno le tue pedine da ora in poi?') => (s: CardScript) => { x30(s, 'tokP31', { opts, mk, txt }); rule31(s, 'ent31', 'pref31'); return read31(s, false, ['At the beginning of your upkeep, PREF31.']); };
E31('pref31', (state, x) => askPref(state, x));
function askPref(state: GameState, x: Permanent) { const r = (JSON.parse(String(scriptX29(x.obj, 'tokP31') ?? '[]')) as { opts: string[]; txt: string }[])[0]; if (r && state.players[x.controller].isHuman) askOpt10(state, x.controller, x.obj, { why: 'pref31', options: r.opts, min: 1, max: 1, ai: [0] }, r.txt); }
defineEffect({ id: 'pref31', resolve: ({ state, source }) => { const x = findPerm(state, source.id); if (x) askPref(state, x); return true; }, pick: ({ state, src, picks }) => { const x = src && findPerm(state, src.id); if (x) bag(x).pref31 = picks[0] ?? 0; return true; } });
defineSentence29((s) => (s === 'PREF31' ? [c9('pref31')] : undefined));
L('If you would create one or more tokens, you may instead create that many 2/2 green Cat creature tokens with haste or that many 3/1 green Dog creature tokens with vigilance', pref(['Le pedine previste', 'Gatti 2/2 con rapidità', 'Cani 3/1 con cautela'], ['Create X 2/2 green Cat creature tokens with haste.', 'Create X 3/1 green Dog creature tokens with vigilance.']));
L('If you would create one or more tokens, you may create that many Clue tokens instead', pref(['Le pedine previste', 'Indizi'], ['Create X Clue tokens.']));
K('Herald of Leshrac|Cumulative upkeep', { h: 'At the beginning of your upkeep' }, (c) => { const x = c.self; if (!x) return c.stop(); x.age = (x.age ?? 0) + 1; const l = c.perms('land').filter((y) => y.controller !== c.me); if (l.length < x.age) { c.sac(x); return c.stop(); } c.v.n = x.age; c.yes('y', `prendi il controllo di ${x.age} terre? (altrimenti sacrifichi l'Araldo)`); }, (c) => { if (!c.y('y')) { c.sac(c.self); return c.stop(); } c.pick('l', c.perms('land').filter((y) => y.controller !== c.me), { min: c.v.n, max: c.v.n, bad: true, txt: 'quali terre prendi?' }); }, (c) => { for (const y of c.got('l')) c.steal(y); });
K('Karplusan Minotaur|Cumulative upkeep', { h: 'At the beginning of your upkeep' }, (c) => { const x = c.self; if (!x) return c.stop(); x.age = (x.age ?? 0) + 1; c.yes('y', `lanci ${x.age} ${x.age === 1 ? 'moneta' : 'monete'}? (altrimenti sacrifichi ~)`.replace('~', c.src.card.name)); }, (c) => { if (!c.y('y')) c.sac(c.self); else for (let i = 0; i < (c.self?.age ?? 0); i++) c.flip(); });
K('Karplusan Minotaur|Whenever you lose', { h: 'Whenever you lose a coin flip' }, (c) => c.who('o', c.opps, { txt: 'quale avversario sceglie il bersaglio?' }), (c) => { const [p] = c.gotP('o'); if (p === undefined) return c.stop(); c.v.p = p; const xs = c.legal('creature').concat(c.legal('planeswalker')).filter((x, i, a) => a.indexOf(x) === i); c.v.ids = [...c.all.map((q) => -1 - q), ...xs.map((x) => x.obj.id)]; c.opt('t', [...c.all.map((q) => c.name(q)), ...xs.map((x) => `${nm(c.s, x.obj)} (${c.name(x.controller)})`)], { p, txt: '1 danno a chi?', ai: c.all.indexOf(c.me) }); }, (c) => { const v = (c.v.ids as number[])[c.i('t')]; if (v === undefined) return; if (v < 0) c.dmg(-1 - v, 1); else c.dmg(c.perm(v), 1); });

// ————— dadi —————
const die = (k: string) => (s: CardScript) => { x30(s, 'die31', { k }); return pref(['Non modificare', 'Aumenta di 1', 'Riduci di 1'], [], 'come modifichi i prossimi tiri di dado?')(s); };
L('After you roll a die, you may pay 1 life. If you do, increase or decrease the result by 1. Do this only once each turn', die('life'));
L('After you roll a die, you may remove a +1/+1 counter from ~. If you do, increase or decrease the result by 1', die('ctr'));
K('Night Shift of the Living Dead|Whenever you roll', { h: { e: 'roll', who: 'you', min: 6, max: 6 } }, 'Create a 2/2 black Zombie Employee creature token.');
void [addTemp, evalFor29, legalTargets, opponents, permSpec18, resolveEffects, any30];
