/**
 * Ondata 29, area "statics": lanciare magie.
 *
 * - `cant29`  chi non può lanciare cosa (e quando);
 * - `cost29`  magie che costano di più o di meno; `act29` lo stesso per le abilità attivate;
 * - `top29`   lanciare o giocare dalla cima del grimorio; `gyx29` dal cimitero; `exw29` tra le carte esiliate con questo permanente;
 * - `free29`  una magia gratis per turno; `any29` mana come se fosse di qualsiasi colore; `life29` {B} pagati con la vita;
 * - `zone29`  abilità date alle carte in mano, nel cimitero o alle magie ("Each creature card in your graveyard has unearth {2}{B}").
 */
import { needE31 } from './w31-statics1-lib.ts';
import { fromOk30, type Pay30, used30 } from './w30-statics-from.ts';
import { cond18, extraCost29, grantOk19, list27, scriptFor, spec16Ok, sub16 } from '../abilities.ts';
import type { ActivatedAbility } from '../abilities.ts';
import { type ManaCost, parseCost } from '../mana.ts';
import { bag, castSpec16, cmcOf, colorsOf, evalFor29, exiledWith25, findPerm, gate9Open, grant19Apply, isCreature, isLand, isType, st11, x11Perms } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import type { Extra28 } from './extra-costs.ts';
import { defineCond, defineLine, defineRewrite } from './w29-reg-statics.ts';
import { rules28 } from './restrict.ts';
import { zoneAdd30, zonesOn30 } from './w30-statics-more.ts';
import { type Cnt29, count29, desc29, crossColors, type G29, group29, inGroup29 } from './w29-statics.ts';

const NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** La descrizione di una magia o di una carta: "instant and sorcery", "Dragon", "blue creature", "creature … with mana value 3 or less". */
export function spell29(s0: string): string | undefined {
  let s = s0.trim().replace(/^(?:an?|each|all) /i, '');
  let suf = '';
  let m: RegExpExecArray | null;
  if ((m = / with (?:mana value|power|toughness) \d+ or (?:greater|less)$/.exec(s))) { suf = m[0]; s = s.slice(0, m.index); }
  if (!s || /^(?:spells?|cards?)$/i.test(s)) return suf.trim();
  s = crossColors(s.replace(/^(White|Blue|Black|Red|Green)\b/, (w) => w.toLowerCase()));
  s = s.split(/ spells? and |,? and\/or |,? and |,? or |, /).map((w) => w.trim().replace(/^an? /, '').replace(/ ?(?:spells?|cards?)$/, '')).filter(Boolean).map((w) => (/^(?:Instant|Sorcery|Creature|Artifact|Enchantment|Planeswalker|Land|Noncreature|Nonartifact|Nonland|Nonlegendary|Legendary|Historic|Multicolored|Monocolored|Colorless|White|Blue|Black|Red|Green|Kindred|Battle|Permanent|Snow|Commander|Outlaw)\b/.test(w) ? w.charAt(0).toLowerCase() + w.slice(1) : w)).map((w) => w.replace(/^(?:instants|sorceries)$/, (x) => (x === 'instants' ? 'instant' : 'sorcery')).split(' ').map((x) => (/^[A-Z]/.test(x) ? desc29(x) ?? x : x)).join(' ')).join(' or ');
  if (suf && / or /.test(s)) return undefined;
  const out = s + suf;
  return spec16Ok(out) && !/\b(?:spell|card|player)\b/.test(out) ? out : undefined;
}
/** Dov'è la carta: hand, gy, exile, lib, cmd. */
const zoneOf = (state: GameState, o: CardObject) => { const p = state.players[o.owner]; return p.hand.includes(o) ? 'hand' : p.graveyard.includes(o) ? 'gy' : p.exile.includes(o) ? 'exile' : p.library[0] === o ? 'lib' : p.commandZone.includes(o) ? 'cmd' : ''; };
const usedKey = (w: Permanent, k: string) => `cu29:${w.obj.id}:${k}`;
const usedUp = (state: GameState, w: Permanent, k: string) => st11(state)[usedKey(w, k)] === state.turn;

// ---------------------------------------------------------------------------------------------
// Non si può lanciare
// ---------------------------------------------------------------------------------------------

interface Cant29 { who: 'you' | 'opp' | 'any' | 'ep' | 'hostCtl' | 'def'; sp?: string; col?: boolean; ct?: boolean; name?: 'ex'; even?: boolean; lands?: boolean; one?: boolean; when?: 'combat' | 'notMine' | 'sorcery' | 'attacked'; from?: string[]; c?: string; act?: boolean; land?: boolean; ownTurn?: boolean }
defineLine((script, line, isSpell) => {
  if (isSpell || !/\bcast\b/.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const add = (r: Cant29) => list27(script, 'cant29', r);
  const WHO: Record<string, Cant29['who']> = { 'Your opponents': 'opp', 'Each opponent': 'opp', Players: 'any', You: 'you', 'Enchanted player': 'ep', "Enchanted creature's controller": 'hostCtl' };
  if (/^Your opponents can't cast spells with even mana values$/.test(l)) return add({ who: 'opp', even: true });
  if (/^Your opponents can't cast spells of the chosen color$/.test(l)) return add({ who: 'opp', col: true });
  if (/^Players can't cast spells of the chosen type$/.test(l) && script.x11?.cardT29) return add({ who: 'any', ct: true });
  if ((m = /^(Your opponents|Players) can't cast spells with the same name as the exiled card$/.exec(l))) return add({ who: WHO[m[1]], name: 'ex' });
  if (/^Each opponent can't cast noncreature spells with mana value greater than the number of lands that player controls$/.test(l)) return add({ who: 'opp', sp: 'noncreature', lands: true });
  if (/^Each player who has cast a nonartifact spell this turn can't cast additional nonartifact spells$/.test(l)) { (script.x11 ??= {}).oneSp27 = 'nonartifact'; return true; }
  if ((m = /^(You|Enchanted player) can't cast more than one spell each turn$/.exec(l))) return add({ who: WHO[m[1]], one: true });
  if (/^You can't play lands or cast spells from your hand$/.test(l)) return add({ who: 'you', from: ['hand'], land: true });
  if (/^Players can't cast spells during combat$/.test(l)) return add({ who: 'any', when: 'combat' });
  if (/^During combat, players can't cast instant spells or activate abilities that aren't mana abilities$/.test(l)) return add({ who: 'any', sp: 'instant', when: 'combat', act: true });
  if (/^Players can cast spells only during their own turns$/.test(l)) return add({ who: 'any', when: 'notMine' });
  if (/^Players can cast spells and activate abilities only during their own turns$/.test(l)) return add({ who: 'any', when: 'notMine', act: true });
  if (/^Each opponent can cast spells only any time they could cast a sorcery$/.test(l)) return add({ who: 'opp', when: 'sorcery' });
  if (/^Each opponent who attacked with a creature this turn can't cast spells$/.test(l)) return add({ who: 'opp', when: 'attacked' });
  if (/^Players can't cast spells from graveyards(?: or libraries)?$/.test(l)) return add({ who: 'any', from: /libraries/.test(l) ? ['gy', 'lib'] : ['gy'] });
  if (/^As long as ~ is attacking, defending player can't cast spells$/.test(l)) return add({ who: 'def' });
  if ((m = /^(Your opponents|Each opponent|Players|You|Enchanted player|Enchanted creature's controller) can't cast (.+ spells(?: with (?:mana value|power|toughness) \d+ or (?:greater|less))?|spells with (?:mana value|power|toughness) \d+ or (?:greater|less))$/.exec(l))) { const sp = spell29(m[2].replace(/ spells(?= with|$)/, '').replace(/^spells(?= with)/, '')); return sp ? add({ who: WHO[m[1]], sp }) : false; }
  // La carta stessa.
  if (/^You can't cast ~ during your first, second, or third turns of the game$/.test(l) && !script.castOnly21) { script.castOnly21 = 'g18:k29:late29:3'; return true; }
  if ((m = /^You can't cast ~ unless (.+)$/.exec(l)) && !script.castOnly21) { const c = cond18(m[1]); if (c) { script.castOnly21 = `g18:${c}`; return true; } }
  return false;
});
defineCond<object>({ id: 'late29', read: () => undefined, open: ({ state, r }) => state.turn > state.players.length * Number(r) });
function whoOk(state: GameState, w: Permanent, who: Cant29['who'], p: PlayerId): boolean {
  switch (who) {
    case 'any': return true;
    case 'you': return p === w.controller;
    case 'opp': return p !== w.controller;
    case 'ep': return p === w.enchantedPlayer;
    case 'hostCtl': return w.attachedTo !== undefined && findPerm(state, w.attachedTo)?.controller === p;
    case 'def': return state.attacks.some((a) => a.attacker === w.obj.id && a.defender === p);
  }
}
/** Il giocatore può lanciare questa magia (secondo le regole di quest'ondata)? */
export function castable29(state: GameState, player: PlayerId, o: CardObject): boolean {
  for (const w of x11Perms(state, 'cant29')) for (const r of rules28<Cant29>(w, 'cant29')) {
    if (!whoOk(state, w, r.who, player)) continue;
    const combat = state.step === 'attack' || state.step === 'block';
    if (r.when === 'combat' && !combat) continue;
    if (r.when === 'notMine' && state.active === player) continue;
    if (r.when === 'sorcery' && state.active === player && (state.step === 'main1' || state.step === 'main2') && !state.stack.length) continue;
    if (r.when === 'attacked' && st11(state)[`raid18:${player}`] !== state.turn) continue;
    if (r.from && !r.from.includes(zoneOf(state, o))) continue;
    if (r.one && !(state.castsThisTurn?.[player] ?? 0)) continue;
    if (r.sp && !castSpec16(o, r.sp)) continue;
    if (r.even && cmcOf(o) % 2) continue;
    if (r.col && !(w.chosenColor && colorsOf(o).includes(w.chosenColor))) continue;
    if (r.ct && !(w.x11?.cardType && isType(o, String(w.x11.cardType)))) continue;
    if (r.name && !exiledWith25(state, w).some((x) => x.card.name === o.card.name)) continue;
    if (r.lands && cmcOf(o) <= state.battlefield.filter((x) => x.controller === player && isLand(x.obj)).length) continue;
    return false;
  }
  return true;
}
/** Le abilità (non di mana) non si possono attivare adesso. */
export const noActivate29 = (state: GameState, player: PlayerId) => x11Perms(state, 'cant29').some((w) => rules28<Cant29>(w, 'cant29').some((r) => r.act && (r.when === 'combat' ? state.step === 'attack' || state.step === 'block' : state.active !== player)));
export const noHandLand29 = (state: GameState, player: PlayerId) => x11Perms(state, 'cant29', player).some((w) => rules28<Cant29>(w, 'cant29').some((r) => r.land));

// ---------------------------------------------------------------------------------------------
// Costi delle magie
// ---------------------------------------------------------------------------------------------

interface Cost29 { who: 'you' | 'opp' | 'any'; sp?: string; more?: boolean; n: string; cnt?: Cnt29; first?: boolean; kick?: boolean; ct?: boolean; col?: boolean; nm?: boolean; from?: string[]; myTurn?: boolean; notOwn?: boolean; tg?: 'self' | 'creature' | 'perTarget'; colored?: boolean; own?: 'artifacts' | 'name'; share?: boolean }
defineLine((script, line, isSpell) => {
  if (isSpell || !/\bcosts?\b/.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  let B: Partial<Cost29> = {};
  if ((m = /^During your turn, (spells .+)$/.exec(l))) { B = { myTurn: true }; l = cap(m[1]); }
  const add = (r: Cost29) => list27(script, 'cost29', { ...r, ...B });
  const MANA = '((?:\\{(?:\\d+|[WUBRG])\\})+)';
  l = l.replace(/^(Each) (.+?) spell(?=\b| )/, (_x, _e, a) => `${cap(a)} spells`).replace(/^Each spell /, 'Spells ').replace(/ costs \{/, ' cost {').replace(/\bcasts?s?\b(?= costs? \{)/, (x) => x);
  if (/^Spells cost \{3\} more to cast except during its controller's turn$/.test(l)) return add({ who: 'any', more: true, n: '{3}', notOwn: true });
  if (/^Artifact spells cost \{1\} more to cast for each artifact its controller controls$/.test(l)) return add({ who: 'any', sp: 'artifact', more: true, n: '{1}', own: 'artifacts' });
  if ((m = new RegExp(`^Spells of the chosen type you cast cost ${MANA} less to cast\\. This effect reduces only the amount of colored mana you pay$`).exec(l))) return add({ who: 'you', ct: true, n: m[1], colored: true });
  if ((m = new RegExp(`^Spells of the chosen type cost ${MANA} more to cast$`).exec(l)) && script.x11?.cardT29) return add({ who: 'any', nm: false, ct: true, more: true, n: m[1] });
  if ((m = new RegExp(`^Spells (your opponents cast )?with the chosen name cost ${MANA} more to cast$`).exec(l))) return add({ who: m[1] ? 'opp' : 'any', nm: true, more: true, n: m[2] });
  if ((m = new RegExp(`^(.+?) spells you cast cost ${MANA} less to cast\\. This effect reduces only the amount of colored mana you pay$`).exec(l))) { const sp = spell29(m[1]); return sp ? add({ who: 'you', sp, n: m[2], colored: true }) : false; }
  if ((m = new RegExp(`^Spells (you cast )?that target (~|a creature) cost ${MANA} less to cast$`).exec(l))) return add({ who: m[1] ? 'you' : 'any', n: m[3], tg: m[2] === '~' ? 'self' : 'creature' });
  if ((m = new RegExp(`^(.+?) spells you cast cost ${MANA} less to cast for each creature it targets$`).exec(l))) { const sp = spell29(m[1]); return sp ? add({ who: 'you', sp, n: m[2], tg: 'perTarget' }) : false; }
  if ((m = new RegExp(`^Spells with flash you cast cost ${MANA} less to cast$`).exec(l))) return add({ who: 'you', sp: 'nonland with flash', n: m[1] });
  if ((m = new RegExp(`^The first kicked spell you cast each turn costs? ${MANA} less to cast$`).exec(l))) return add({ who: 'you', kick: true, first: true, n: m[1] });
  if ((m = new RegExp(`^Spells you cast from your graveyard or from exile cost ${MANA} less to cast$`).exec(l))) return add({ who: 'you', from: ['gy', 'exile'], n: m[1] });
  if ((m = new RegExp(`^Spells you cast cost ${MANA} less to cast for each card with the same name as that spell in your graveyard$`).exec(l))) return add({ who: 'you', own: 'name', n: m[1] });
  if ((m = new RegExp(`^Spells you cast that's an? (.+?) cost ${MANA} less to cast$`).exec(l))) { const sp = spell29(m[1]); return sp ? add({ who: 'you', sp, n: m[2] }) : false; }
  if ((m = new RegExp(`^(.+?) spells you cast that share a creature type with ~ cost ${MANA} less to cast$`).exec(l))) { const sp = spell29(m[1]); return sp ? add({ who: 'you', sp, share: true, n: m[2] }) : false; }
  if ((m = new RegExp(`^(?:(.+?) )?[Ss]pells(?: (you|your opponents) cast)?( during your turn)?( with (?:mana value|power|toughness) \\d+ or (?:greater|less))? cost ${MANA} (less|more) to cast(?: for each (.+))?$`).exec(l))) {
    const sp = spell29(`${m[1] ?? ''}${m[4] ?? ''}`);
    const cnt = m[7] ? count29(m[7]) : undefined;
    if (sp === undefined || (m[7] && !cnt)) return false;
    return add({ who: m[2] === 'you' ? 'you' : m[2] ? 'opp' : 'any', ...(sp && { sp }), ...(m[6] === 'more' && { more: true }), n: m[5], ...(cnt && { cnt }), ...(m[3] && { myTurn: true }) });
  }
  return false;
});
const castCount = (state: GameState, p: PlayerId, f: (o: CardObject) => boolean) => { const v = st11(state)[`cl23:${p}`] as { t: number; o: CardObject[] } | undefined; return v?.t === state.turn ? v.o.filter(f).length : 0; };
/** Applica i costi in più e in meno (l'ultimo pezzo di `costOf`). */
export function spellCost29(state: GameState, o: CardObject, cost: ManaCost, ch: { kicked?: boolean }, targets: TargetRef[] | undefined) {
  const p = o.owner;
  const drop = (n: string, k: number, colored: boolean) => {
    const c = parseCost(n);
    for (let i = 0; i < k; i++) {
      if (!colored) cost.generic = Math.max(0, cost.generic - c.generic);
      for (const pip of c.pips) { const j = cost.pips.findIndex((q) => q.includes(pip[0])); if (j >= 0) cost.pips.splice(j, 1); else if (!colored) cost.generic = Math.max(0, cost.generic - 1); }
    }
  };
  const own = scriptFor(o.card).x11?.selfLess29 as string | undefined;
  if (own) for (const r of JSON.parse(own) as { n: string; cnt?: Cnt29; c?: string; tg?: string }[]) {
    if (r.c && !gate9Open(state, p, r.c, { obj: o, controller: p })) continue;
    drop(r.n, r.cnt ? evalFor29(state, p, r.cnt, o) : 1, false);
  }
  const rs = x11Perms(state, 'cost29').flatMap((w) => rules28<Cost29>(w, 'cost29').map((r) => [w, r] as const));
  for (const [w, r] of rs) {
    if (r.who === 'you' ? w.controller !== p : r.who === 'opp' && w.controller === p) continue;
    if (r.myTurn && state.active !== w.controller) continue;
    if (r.notOwn && state.active === p) continue;
    if (r.sp && !castSpec16(o, r.sp)) continue;
    if (r.ct && !(w.x11?.cardType ? isType(o, String(w.x11.cardType)) : w.chosenType && castSpec16(o, w.chosenType))) continue;
    if (r.nm && String(w.obj.x11?.name21 ?? '') !== (o.card.faces?.[0]?.name ?? o.card.name)) continue;
    if (r.from && !r.from.includes(zoneOf(state, o))) continue;
    if (r.kick && (!ch.kicked || castCount(state, p, (x) => !!x.kicked) > 0)) continue;
    if (r.share && !(o.card.typeLine.split(' — ')[1] ?? '').split(' ').some((t) => t && castSpec16(w.obj, t))) continue;
    let k = r.cnt ? evalFor29(state, w.controller, r.cnt, w.obj) : 1;
    if (r.own === 'artifacts') k = state.battlefield.filter((x) => x.controller === p && isType(x.obj, 'Artifact')).length;
    if (r.own === 'name') k = state.players[p].graveyard.filter((x) => x.card.name === o.card.name).length;
    if (r.tg) {
      const hit = (targets ?? []).filter((t) => t.kind === 'perm').map((t) => findPerm(state, t.id)).filter((x): x is Permanent => !!x && (r.tg === 'self' ? x === w : isCreature(x.obj)));
      if (!hit.length) continue;
      if (r.tg === 'perTarget') k = new Set(hit).size;
    }
    if (r.more) { const c = parseCost(r.n); for (let i = 0; i < k; i++) { cost.generic += c.generic; cost.pips.push(...c.pips); } } else drop(r.n, k, !!r.colored);
  }
  if (anyColor29(state, p, o)) { cost.generic += cost.pips.filter((q) => q.every((c) => 'WUBRG'.includes(c))).length; cost.pips = cost.pips.filter((q) => !q.every((c) => 'WUBRG'.includes(c))); }
}
// Quanto costa in meno questa carta.
defineLine((script, line) => {
  const l = line.replace(/\.$/, '');
  const m = /^~ costs ((?:\{(?:\d+|[WUBRG])\})+) less to cast(?: if (.+)| for each (.+))$/.exec(l) ?? /^~ costs \{X\} less to cast, where X is (.+)$/.exec(l);
  if (!m || /\btargets?\b/.test(l)) return false;
  if (m.length === 2) { const c = /^the difference$/.test(m[1]) ? undefined : count29(m[1]); return c ? list27(script, 'selfLess29', { n: '{1}', cnt: c }) : false; }
  if (m[2]) { const c = cond18(m[2]); return c ? list27(script, 'selfLess29', { n: m[1], c }) : false; }
  const c = count29(m[3]);
  return c ? list27(script, 'selfLess29', { n: m[1], cnt: c }) : false;
});

// ---------------------------------------------------------------------------------------------
// Costi delle abilità attivate
// ---------------------------------------------------------------------------------------------

interface Act29 { who: 'you' | 'opp' | 'any'; g?: G29[]; more?: boolean; n: number; notMana?: boolean; nm?: boolean; host?: boolean; eq?: boolean; tgSelf?: boolean; tgG?: G29[]; myTurn?: boolean; kind?: string; min?: boolean; first?: 'turn' | 'mine'; free?: boolean }
defineLine((script, line, isSpell) => {
  if (isSpell || !/\bactivate|\bcosts?\b|equip/i.test(line)) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const add = (r: Act29) => list27(script, 'act29', r);
  const NM = "( unless they're mana abilities)?";
  if ((m = new RegExp(`^Activated abilities cost \\{(\\d+)\\} more to activate${NM}$`).exec(l))) return add({ who: 'any', more: true, n: Number(m[1]), ...(m[2] && { notMana: true }) });
  if ((m = new RegExp(`^Activated abilities of sources with the chosen name cost \\{(\\d+)\\} more to activate${NM}$`).exec(l))) return add({ who: 'any', nm: true, more: true, n: Number(m[1]), ...(m[2] && { notMana: true }) });
  if ((m = /^Enchanted (?:artifact|creature|permanent)'s activated abilities cost \{(\d+)\} less to activate(\. This effect can't reduce the mana in that cost to less than one mana)?$/.exec(l))) return add({ who: 'any', host: true, n: Number(m[1]), ...(m[2] && { min: true }) });
  if ((m = /^Equip abilities you activate that target ~ cost \{(\d+)\} less to activate$/.exec(l)) || (m = /^Activated abilities of Equipment you control that target ~ cost \{(\d+)\} less to activate$/.exec(l))) return add({ who: 'you', eq: true, tgSelf: true, n: Number(m[1]) });
  if ((m = /^Abilities your opponents activate that target an? (.+? you control) cost \{(\d+)\} more to activate$/.exec(l))) { const g = group29(m[1]); return g ? add({ who: 'opp', tgG: g, more: true, n: Number(m[2]) }) : false; }
  if ((m = new RegExp(`^(During your turn, )?abilities your opponents activate cost \\{(\\d+)\\} more to activate${NM}$`, 'i').exec(l))) return add({ who: 'opp', more: true, n: Number(m[2]), ...(m[1] && { myTurn: true }), ...(m[3] && { notMana: true }) });
  if ((m = /^Loyalty abilities of planeswalkers your opponents control cost \{(\d+)\} more to activate$/.exec(l))) return add({ who: 'opp', kind: 'loyalty', more: true, n: Number(m[1]) });
  if ((m = /^You may pay \{0\} rather than pay the equip cost of the first equip ability you activate (each turn|during each of your turns)$/.exec(l))) return add({ who: 'you', eq: true, free: true, n: 99, first: m[1] === 'each turn' ? 'turn' : 'mine' });
  if (/^(?:During your turn, you may activate equip abilities|You may activate equip abilities) any time you could cast an instant$/.test(l)) { (script.x11 ??= {}).eqFlash29 = /^During/.test(l) ? 'mine' : 'any'; return true; }
  if ((m = /^(Exhaust|Power-up) abilities of other (permanents|creatures) you control cost \{(\d+)\} less to activate$/.exec(l))) return add({ who: 'you', kind: m[1], n: Number(m[3]), g: [{ k: 'grp', other: true, who: 'you', sp: m[2].slice(0, -1) }] });
  if ((m = /^Activated abilities of (.+?) cost \{(\d+)\} (less|more) to activate$/.exec(l))) { const g = group29(cap(m[1])); return g ? add({ who: 'any', g, ...(m[3] === 'more' && { more: true }), n: Number(m[2]) }) : false; }
  return false;
});
/** Il costo di un'abilità attivata dopo gli aumenti e gli sconti. `targets` = i bersagli scelti, se già noti. */
export function abilityCost29(state: GameState, perm: Permanent, ab: ActivatedAbility, cost: ManaCost, targets: TargetRef[] | undefined, legal: () => TargetRef[]): ManaCost {
  const rs = x11Perms(state, 'act29').flatMap((w) => rules28<Act29>(w, 'act29').map((r) => [w, r] as const));
  const c = { generic: cost.generic, pips: [...cost.pips] };
  if (rs.length) {
    const equip = /^(?:[A-Z][^—]* — )?Equip\b/.test(ab.text);
    for (const [w, r] of rs) {
      if (r.who === 'you' ? perm.controller !== w.controller : r.who === 'opp' && perm.controller === w.controller) continue;
      if (r.myTurn && state.active !== w.controller) continue;
      if (r.host && w.attachedTo !== perm.obj.id) continue;
      if (r.eq && !equip) continue;
      if (r.kind === 'loyalty' && ab.loyalty === undefined && !ab.loyaltyX) continue;
      if (r.kind && r.kind !== 'loyalty' && !ab.text.startsWith(`${r.kind} —`)) continue;
      if (r.nm && String(w.obj.x11?.name21 ?? '') !== (perm.obj.card.faces?.[0]?.name ?? perm.obj.card.name)) continue;
      if (r.g && !r.g.some((g) => inGroup29(state, w, perm, g))) continue;
      if (r.tgSelf || r.tgG) {
        const ts = targets ?? legal();
        if (!ts.some((t) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return !!x && (r.tgSelf ? x === w : r.tgG!.some((g) => inGroup29(state, w, x, g))); })) continue;
        // Finché il bersaglio non è scelto, l'aumento conta solo se non c'è altro.
        if (r.more && !targets && ts.some((t) => { const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined; return !x || !r.tgG!.some((g) => inGroup29(state, w, x, g)); })) continue;
      }
      if (r.free) { if ((r.first === 'mine' && state.active !== w.controller) || usedUp(state, w, 'eq')) continue; return { generic: 0, pips: [] }; }
      if (r.more) c.generic += r.n;
      else c.generic = Math.max(Math.min(c.generic, r.min && !c.pips.length ? 1 : 0), c.generic - r.n);
    }
  }
  if (x11Perms(state, 'any29').some((w) => rules28<Any29>(w, 'any29').some((r) => (r.all || w.controller === perm.controller) && (!r.what || r.what === 'act') && (r.what !== 'act' || !r.cr || isCreature(perm.obj))))) { c.generic += c.pips.filter((q) => q.every((x) => 'WUBRG'.includes(x))).length; c.pips = c.pips.filter((q) => !q.every((x) => 'WUBRG'.includes(x))); }
  return c;
}
/** Segna l'equipaggiamento gratis del turno. */
export function equipped29(state: GameState, player: PlayerId, ab: ActivatedAbility) {
  if (!/^(?:[A-Z][^—]* — )?Equip\b/.test(ab.text)) return;
  const w = x11Perms(state, 'act29', player).find((x) => rules28<Act29>(x, 'act29').some((r) => r.free && (r.first !== 'mine' || state.active === player)) && !usedUp(state, x, 'eq'));
  if (w) st11(state)[usedKey(w, 'eq')] = state.turn;
}
export const equipFlash29 = (state: GameState, player: PlayerId, ab: ActivatedAbility) => /^(?:[A-Z][^—]* — )?Equip\b/.test(ab.text) && x11Perms(state, 'eqFlash29', player).some((w) => scriptFor(w.obj.card).x11!.eqFlash29 === 'any' || state.active === player);

// ---------------------------------------------------------------------------------------------
// Mana di qualsiasi colore, {B} pagati con la vita
// ---------------------------------------------------------------------------------------------

interface Any29 { all?: boolean; what?: 'cast' | 'act'; sp?: string; cr?: boolean }
defineLine((script, line, isSpell) => {
  if (isSpell) return false;
  const l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  if (/^You may spend mana as though it were mana of any color$/.test(l)) return list27(script, 'any29', {});
  if (/^Players may spend mana as though it were mana of any color$/.test(l)) return list27(script, 'any29', { all: true });
  if ((m = /^You (?:may|can) spend (?:mana as though it were mana of any color|mana of any type) to cast (.+?) spells$/.exec(l))) { const sp = spell29(m[1]); return sp ? list27(script, 'any29', { what: 'cast', sp }) : false; }
  if (/^You may spend mana as though it were mana of any color to activate abilities of creatures you control$/.test(l)) return list27(script, 'any29', { what: 'act', cr: true });
  if ((m = /^For each \{([WUBRG])\} in a cost, you may pay 2 life rather than pay that mana$/.exec(l))) return list27(script, 'life29', { col: m[1] });
  // I Defiler: 2 punti vita al posto di un {G} delle magie permanenti verdi.
  if ((m = /^As an additional cost to cast (white|blue|black|red|green) permanent spells, you may pay 2 life\. Those spells cost \{([WUBRG])\} less to cast if you paid life this way\. This effect reduces only the amount of \1 mana you pay$/.exec(l))) return list27(script, 'life29', { col: m[2], sp: `${m[1]} permanent`, one: true });
  return false;
});
const anyColor29 = (state: GameState, p: PlayerId, o: CardObject) => x11Perms(state, 'any29').some((w) => rules28<Any29>(w, 'any29').some((r) => (r.all || w.controller === p) && r.what !== 'act' && (!r.sp || castSpec16(o, r.sp))));
/** Quanti simboli si possono pagare con 2 punti vita l'uno (di che colore, e quanti al massimo). */
export function lifePips29(state: GameState, player: PlayerId, cost: ManaCost, o: CardObject | undefined): number[] {
  const out: number[] = [];
  for (const w of x11Perms(state, 'life29', player)) for (const r of rules28<{ col: string; sp?: string; one?: boolean }>(w, 'life29')) {
    if (r.sp && !(o && castSpec16(o, r.sp))) continue;
    let k = r.one ? 1 : 99;
    cost.pips.forEach((p, i) => { if (k > 0 && !out.includes(i) && p.length === 1 && p[0] === r.col) { out.push(i); k--; } });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Dalla cima del grimorio, dal cimitero, dall'esilio; una magia gratis
// ---------------------------------------------------------------------------------------------

/** Il permesso di giocare una carta in esilio, per chiunque valga. */
export const ex30 = (state: GameState, o: CardObject): [Permanent, From29] | undefined => { for (const p of state.players) { const f = find29(state, p.id, o, 'exw29'); if (f) return f; } return undefined; };
export interface From29 { land?: string; sp?: string; once?: 'turn' | 'mine'; mine?: boolean; c?: string; life?: 'mv'; cost?: Extra28; free?: boolean; hand?: boolean; top?: boolean; mv?: Cnt29; ex?: boolean; fin?: boolean; exile?: boolean; haste?: boolean; ctr?: boolean; surv?: boolean; keepCost?: boolean; q30?: string; any30?: boolean; gr30?: string; types30?: boolean; pay30?: Pay30; all30?: boolean; fx31?: string; tag31?: string; mk31?: boolean }
defineLine((script, line, isSpell) => {
  if (isSpell || !/\b(?:play|cast)\b/.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const B: From29 = {};
  if ((m = /^(Once during each of your turns|Once each turn|During your turn), you may (.+)$/.exec(l))) { if (m[1] === 'During your turn') B.mine = true; else B.once = m[1] === 'Once each turn' ? 'turn' : 'mine'; l = `You may ${m[2]}`; }
  let tail = '';
  if ((m = /^(You may [^.]+)\. (.+)$/.exec(l))) { l = m[1]; tail = m[2]; }
  const TAIL: [RegExp, Partial<From29>][] = [
    [/^If you cast a spell this way, (?:that|it) (?:artifact|creature|permanent|spell)? ?enters with a finality counter on it$/, { fin: true }],
    [/^If a spell cast this way would be put into your graveyard, exile it instead$/, { exile: true }],
    [/^If you cast a creature spell this way, it gains haste until end of turn$/, { haste: true }],
    [/^If you cast a creature spell this way, that creature enters with an additional \+1\/\+1 counter on it$/, { ctr: true }],
    [/^If you cast a spell this way, (?:you )?pay life equal to its mana value rather than pay(?:ing)? its mana cost$/, { life: 'mv' }],
  ];
  if (tail) { const t = TAIL.find(([re]) => re.test(tail)); if (!t) return false; Object.assign(B, t[1]); }
  const add = (key: string, r: From29) => list27(script, key, { ...r, ...B });
  const LAND: Record<string, string> = { lands: '', 'historic lands': 'historic', Forests: 'Forest', 'a land': '', 'a historic land': 'historic' };
  const landOf = (s: string) => (s in LAND ? LAND[s] : undefined);
  // Dal grimorio, dal cimitero, tra le carte esiliate con ~.
  if ((m = /^You may play (.+?) and cast (.+?) (?:spells |spell )?((?:with (?:mana value|power|toughness) \d+ or (?:greater|less) )?)from (the top of your library|your graveyard|among cards exiled with ~)$/.exec(l))) {
    const land = landOf(m[1]);
    const sp = spell29(`${m[2].replace(/^spells$/, '')} ${m[3]}`.trim());
    if (land === undefined || sp === undefined) return false;
    return add(/library/.test(m[4]) ? 'top29' : /graveyard/.test(m[4]) ? 'gyx29' : 'exw29', { land, sp });
  }
  if ((m = /^You may cast (.+?) (?:spells|spell)( with (?:mana value|power|toughness) \d+ or (?:greater|less))? from (the top of your library|your graveyard)$/.exec(l)) || (m = /^You may cast (spells) (with (?:flash or flying)) from (the top of your library)$/.exec(l))) {
    const sp = /flash or flying/.test(l) ? 'nonland with flash' : spell29(`${m[1]}${m[2] ?? ''}`);
    if (sp === undefined || /flash or flying/.test(l)) return false;
    return add(/library/.test(m[3]) ? 'top29' : 'gyx29', { sp });
  }
  if ((m = /^You may play (lands|Forests|historic lands) from (your graveyard|the top of your library)$/.exec(l))) return add(/library/.test(m[2]) ? 'top29' : 'gyx29', { land: landOf(m[1])! });
  if (/^You may play cards exiled with ~$/.test(l)) return add('exw29', { land: '', sp: '' });
  if (/^You may play a land (?:from your graveyard )?or cast a permanent spell(?: with mana value \d+ or less)? from your graveyard$/.test(l)) { const sp = spell29(/cast a (.+?) from your/.exec(l)![1].replace(/ spell\b/, '')); return sp ? add('gyx29', { land: '', sp }) : false; }
  // "You may cast an instant or sorcery spell from your graveyard by sacrificing a creature in addition to paying its other costs."
  if ((m = /^You may cast (.+?) spells?( with (?:mana value|power) \d+ or less)? from (your graveyard|the top of your library) by (.+?) in addition to paying (?:its|their) other costs$/.exec(l))) {
    const sp = spell29(`${m[1]}${m[2] ?? ''}`);
    const e = pay29(m[4]);
    return sp !== undefined && e && !e.mana ? add(/library/.test(m[3]) ? 'top29' : 'gyx29', { sp, cost: e }) : false;
  }
  // Una magia gratis.
  if ((m = /^You may cast (.+?) spell from your hand( or the top of your library)? without paying its mana cost$/.exec(l)) && B.once) { const sp = spell29(m[1]); return sp !== undefined ? add('free29', { sp, hand: true, ...(m[2] && { top: true }), free: true }) : false; }
  if ((m = /^You may cast (.+?) spell( from your hand)? by paying life equal to its mana value rather than paying its mana cost$/.exec(l)) && B.once) { const sp = spell29(m[1]); return sp !== undefined ? add('free29', { sp, ...(m[2] && { hand: true }), free: true, life: 'mv' }) : false; }
  if ((m = /^You may pay \{0\} rather than pay the mana cost for (.+?) spell you cast( from your hand| from exile)?( with mana value X or less, where X is (.+))?$/.exec(l)) && B.once) {
    const sp = spell29(m[1]);
    const mv = m[4] ? count29(m[4]) : undefined;
    if (sp === undefined || (m[4] && !mv)) return false;
    return add('free29', { sp, free: true, ...(m[2] === ' from your hand' && { hand: true }), ...(m[2] === ' from exile' && { ex: true }), ...(mv && { mv }) });
  }
  if ((m = /^You may cast spells with mana value less than or equal to (.+?) from your hand without paying their mana costs$/.exec(l))) { const mv = count29(m[1]); return mv ? add('free29', { sp: '', free: true, hand: true, mv }) : false; }
  return false;
});
/** "discarding a card and paying 3 life" come costo in più. */
function pay29(t: string): (Extra28 & { mana?: string }) | undefined {
  const w = t.replace(/\b(discard|sacrific|exil|pay|remov|return|tapp)ing\b/g, (_x, a) => ({ sacrific: 'sacrifice', exil: 'exile', remov: 'remove', tapp: 'tap' } as Record<string, string>)[a] ?? a);
  let life = 0;
  let mana = '';
  const cs: string[] = [];
  for (const p0 of w.split(/ and (?=(?:discard|sacrifice|exile|pay|remove|return|tap)\b)|, (?=(?:discard|sacrifice|exile|pay|remove|return|tap)\b)/)) {
    const p = p0.trim();
    let m: RegExpExecArray | null;
    if ((m = /^pay (\d+) life$/.exec(p))) life += Number(m[1]);
    else if ((m = /^pay ((?:\{[^}X]+\})+)$/.exec(p))) mana += m[1];
    else cs.push(cap(p));
  }
  const e = cs.length ? extraCost29(cs.map((c) => c.replace(/^Exile another creature card from your graveyard$/, 'Exile a creature card from your graveyard').replace(/^Exile (\w+) other cards from your graveyard$/, 'Exile $1 cards from your graveyard'))) : {};
  if (!e) return undefined;
  return { ...e, ...(life && { life }), ...(mana && { mana }) };
}
const open29 = (state: GameState, w: Permanent, r: From29, k: string, p: PlayerId) => w.controller === p && (!r.once || !usedUp(state, w, k + (r.tag31 ?? ''))) && (!(r.mine || r.once === 'mine') || state.active === p) && (!r.c || gate9Open(state, p, r.c, w));
const fits = (o: CardObject, r: From29) => (isLand(o) ? r.land !== undefined && (!r.land || castSpec16(o, r.land)) : r.sp !== undefined && (!r.sp || castSpec16(o, r.sp)));
function find29(state: GameState, player: PlayerId, o: CardObject, key: string): [Permanent, From29] | undefined {
  for (const w of x11Perms(state, key, player)) for (const r of rules28<From29>(w, key)) if (open29(state, w, r, key, player) && fits(o, r) && (r.life !== 'mv' || state.players[player].life > cmcOf(o)) && (key !== 'exw29' || exiledWith25(state, w).includes(o)) && fromOk30(state, w, r, o, player, key)) return [w, r];
  return undefined;
}
export const topRule29 = (state: GameState, player: PlayerId, o: CardObject): CardObject | undefined => (state.players[player].library[0] === o ? (find29(state, player, o, 'top29') ?? (isLand(o) ? undefined : freeFor(state, player, o, true)))?.[0].obj : undefined);
/** Le terre che si possono giocare da altre zone. */
export function lands29(state: GameState, player: PlayerId): CardObject[] {
  const gy = x11Perms(state, 'gyx29', player).length ? state.players[player].graveyard.filter((o) => isLand(o) && find29(state, player, o, 'gyx29')) : [];
  return [...gy, ...exiled29(state, player).filter(isLand)];
}
/** Le carte esiliate con un permanente che si possono giocare. */
export function exiled29(state: GameState, player: PlayerId): CardObject[] {
  return x11Perms(state, 'exw29', player).flatMap((w) => rules28<From29>(w, 'exw29').flatMap((r) => (open29(state, w, r, 'exw29', player) ? exiledWith25(state, w).filter((o) => fits(o, r) && fromOk30(state, w, r, o, player, 'exw29')) : [])));
}
interface Self29 { c?: string; cost?: Extra28; mana?: string; ctr?: string; fin?: boolean; exile?: boolean }
const selfGy = (state: GameState, o: CardObject): Self29 | undefined => { const s = scriptFor(o.card).x11?.selfGy29; if (!s) return undefined; const r = JSON.parse(String(s)) as Self29; return !r.c || gate9Open(state, o.owner, r.c, { obj: o, controller: o.owner }) ? r : undefined; };
export const gyCast29 = (state: GameState, o: CardObject): boolean => !isLand(o) && (!!selfGy(state, o) || !!find29(state, o.owner, o, 'gyx29'));
/** Il costo di mana che sostituisce quello stampato, per come la si lancia. */
export function altMana29(state: GameState, o: CardObject): string | undefined {
  const z = zoneOf(state, o);
  if (z === 'gy') { const s = selfGy(state, o); if (s?.mana) return s.mana; }
  const r = z === 'gy' ? find29(state, o.owner, o, 'gyx29') : z === 'lib' ? find29(state, o.owner, o, 'top29') : undefined;
  if (z === 'exile') { const f = ex30(state, o)?.[1]; if (f?.free || f?.life) return '{0}'; }
  return r?.[1].life ? '{0}' : undefined;
}
/** I costi in più (non di mana) per lanciarla da lì. */
export function extras29(state: GameState, o: CardObject): Extra28[] {
  const z = zoneOf(state, o);
  if (z === 'exile') { const e = ex30(state, o)?.[1]; if (e?.cost) return [e.cost]; }
  if (z !== 'gy' && z !== 'lib') { const f = freeNow.get(o.id); return f?.[1].life ? [{ life: cmcOf(o) }] : []; }
  const s = z === 'gy' ? selfGy(state, o) : undefined;
  if (s) return s.cost ? [s.cost] : [];
  const r = find29(state, o.owner, o, z === 'gy' ? 'gyx29' : 'top29')?.[1];
  return r ? [...(r.cost ? [r.cost] : []), ...(r.life ? [{ life: cmcOf(o) }] : [])] : [];
}
const freeNow = new Map<number, [Permanent, From29]>();
function freeFor(state: GameState, player: PlayerId, o: CardObject, top = false): [Permanent, From29] | undefined {
  if (scriptFor(o.card).xCount) return undefined;
  const z = zoneOf(state, o);
  for (const w of x11Perms(state, 'free29')) for (const r of rules28<From29>(w, 'free29')) {
    if (!open29(state, w, r, 'free29', r.all30 ? w.controller : player) || !fromOk30(state, w, r, o, player, 'free29') || (r.sp && !castSpec16(o, r.sp))) continue;
    if (z === 'lib' ? !r.top : r.hand ? z !== 'hand' : r.ex ? z !== 'exile' : false) continue;
    if (top && !r.top) continue;
    if (r.mv && cmcOf(o) > evalFor29(state, player, r.mv, w.obj)) continue;
    if (r.life && state.players[player].life <= cmcOf(o) + (state.players[player].isHuman ? 0 : 5)) continue;
    return [w, r];
  }
  return undefined;
}
/** La magia si lancia gratis adesso? Solo quando conviene: costa almeno 3, o non la si potrebbe pagare. */
export function free29(state: GameState, o: CardObject, value: number, payable: () => boolean): boolean {
  freeNow.delete(o.id);
  const f = freeFor(state, o.owner, o);
  if (!f || (f[1].once && value < 3 && payable()) || ((f[1].life || f[1].pay30) && !needE31(state, o.owner, o) && payable())) return false;
  freeNow.set(o.id, f);
  return true;
}
/** Prima di pagare: segna le regole "una volta per turno" usate e cosa succede alla magia. */
export function castNote29(state: GameState, player: PlayerId, o: CardObject) {
  const z = zoneOf(state, o);
  const use = (key: string, x: [Permanent, From29] | undefined) => {
    if (!x) return;
    const [w, r] = x;
    if (r.once) st11(state)[usedKey(w, key + (r.tag31 ?? ''))] = state.turn;
    used30(state, w, r, o, player);
    if (r.fin) bag(o).fin25 = true;
    if (r.exile) bag(o).exG29 = true;
    if (r.haste && isCreature(o)) bag(o).has29 = true;
    if (r.ctr && isCreature(o)) bag(o).ctr29 = 1;
  };
  delete bag(o).exG29;
  if (z === 'gy') {
    const s = selfGy(state, o);
    if (s) { if (s.fin) bag(o).fin25 = true; if (s.ctr) bag(o).ctr29 = Number(s.ctr); if (s.exile) bag(o).exG29 = true; } else use('gyx29', find29(state, player, o, 'gyx29'));
  } else if (z === 'lib') use('top29', find29(state, player, o, 'top29')); else if (z === 'exile') use('exw29', ex30(state, o));
  use('free29', freeNow.get(o.id));
  freeNow.delete(o.id);
}
/** Una terra giocata dal cimitero, dalla cima o dall'esilio con un permesso "una volta per turno". */
export function landNote29(state: GameState, player: PlayerId, o: CardObject) {
  const z = zoneOf(state, o);
  const key = z === 'gy' ? 'gyx29' : z === 'lib' ? 'top29' : undefined;
  const x = key && find29(state, player, o, key);
  if (x && x[1].once) st11(state)[usedKey(x[0], key! + (x[1].tag31 ?? ''))] = state.turn;
  if (x) used30(state, x[0], x[1], o, player);
}
/** Appena entrata: segnalini e rapidità dati dal modo in cui è stata lanciata. */
export function entered29(x: Permanent, add: (n: number) => void, haste: () => void) {
  const b = x.obj.x11;
  if (!b) return;
  if (b.ctr29) { const n = Number(b.ctr29); delete b.ctr29; add(n); }
  if (b.has29) { delete b.has29; haste(); }
}
// La carta stessa, dal cimitero.
defineLine((script, line, isSpell) => {
  void isSpell;
  if (script.x11?.selfGy29) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  const r: Self29 = {};
  if ((m = /^(You may cast ~ from your graveyard.*?)\. If you do, (?:it|~) enters with (?:(two|an?) \+1\/\+1 counters?|(a finality counter)) on it$/.exec(l))) { l = m[1]; if (m[3]) r.fin = true; else r.ctr = String(NUM[m[2]]); }
  const add = () => { (script.x11 ??= {}).selfGy29 = JSON.stringify(r); return true; };
  if (l === 'You may cast ~ from your graveyard') return r.fin || r.ctr ? add() : false;
  if ((m = /^You may cast ~ from your graveyard if (.+)$/.exec(l)) || (m = /^As long as ([^,]+), you may cast ~ from your graveyard$/.exec(l))) { const c = cond18(m[1]); if (!c) return false; r.c = c; return add(); }
  if ((m = /^You may cast ~ from your graveyard by (.+?) in addition to paying its other costs$/.exec(l))) { const e = pay29(m[1]); if (!e || e.mana) return false; r.cost = e; return add(); }
  if ((m = /^You may cast ~ from your graveyard by (.+?) rather than paying its mana cost$/.exec(l))) { const e = pay29(m[1]); if (!e?.mana) return false; const { mana, ...rest } = e; r.mana = mana; if (rest.cost17 || rest.life) r.cost = rest; return add(); }
  return false;
});
// Magie che non si possono neutralizzare, descritte a parole.
defineLine((script, line, isSpell) => {
  if (isSpell || !/can't be countered/.test(line)) return false;
  const m = /^(?:(.+?) )?[Ss]pells( you control| you cast)?( with (?:mana value|power|toughness) \d+ or (?:greater|less)| with flash)? can't be countered$/.exec(line.replace(/\.$/, ''));
  if (!m || m[1] === '~') return false;
  const sp = m[3] === ' with flash' ? (m[1] ? undefined : 'nonland with flash') : spell29(`${m[1] ?? ''}${m[3] ?? ''}`);
  return sp === undefined ? false : list27(script, 'unc29', { sp, ...(m[2] && { you: true }) });
});
export const uncounterable29 = (state: GameState, o: CardObject, ctl: PlayerId) => x11Perms(state, 'unc29').some((w) => rules28<{ sp: string; you?: boolean }>(w, 'unc29').some((r) => (!r.you || w.controller === ctl) && (!r.sp || castSpec16(o, r.sp))));
// "~ has cascade as long as C": conta mentre la si lancia.
defineLine((script, line) => {
  const m = /^As long as (.+), ~ has cascade$/.exec(line.replace(/\.$/, '')) ?? /^~ has cascade as long as (.+)$/.exec(line.replace(/\.$/, ''));
  const c = m && cond18(m[1]);
  if (!c) return false;
  (script.x11 ??= {}).selfCasc29 = c;
  return true;
});
defineRewrite((l) => {
  let m: RegExpExecArray | null;
  if ((m = /^As long as (.+?), you may cast ~ from your graveyard\.?$/.exec(l))) return [[`You may cast ~ from your graveyard if ${m[1]}.`]];
  if (/^You may cast ~ from your graveyard or from exile\.?$/.test(l)) return [['You may cast ~ from your graveyard.', 'You may cast ~ from exile.']];
  if ((m = /^If (.+?), you may cast ~ as though it had flash\.?$/.exec(l))) return [[`You may cast ~ as though it had flash if ${m[1]}.`]];
  if ((m = /^You may look at the top card of your library any time, and (you may .+)$/.exec(l))) return [['You may look at the top card of your library any time.', cap(m[1])]];
  if ((m = /^As long as ([^,]+), you may look at the top card of your library any time, and (you may .+)$/.exec(l))) return [[`As long as ${m[1]}, ${m[2]}`]];
  if ((m = /^As long as ([^,]+), you may play the top card of your library\.?$/.exec(l))) return [[`As long as ${m[1]}, you may play lands and cast spells from the top of your library.`]];
  if ((m = /^(.+?) spells you cast with (mana value \d+ or (?:greater|less)) cost (\{\d+\}) less to cast and can't be countered\.?$/.exec(l) ?? /^(Spells) you cast with (mana value \d+ or (?:greater|less)) cost (\{\d+\}) less to cast and can't be countered\.?$/.exec(l))) return [[`${m[1] === 'Spells' ? 'Spells' : `${m[1]} spells`} you cast with ${m[2]} cost ${m[3]} less to cast.`, `${m[1] === 'Spells' ? 'Spells' : `${m[1]} spells`} you cast with ${m[2]} can't be countered.`]];
  if ((m = /^Spells with flash you cast cost (\{\d+\}) less to cast and can't be countered\.?$/.exec(l))) return [[`Spells with flash you cast cost ${m[1]} less to cast.`, "Spells you cast with flash can't be countered."]];
  // Magie con una spinta in più: "Artifact, instant, and sorcery spells …".
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Lampo per tutti
// ---------------------------------------------------------------------------------------------

defineLine((script, line, isSpell) => {
  if (isSpell) return false;
  const m = /^(Any player|You) may cast (?:(.+?) )?spells( with (?:mana value|power|toughness) \d+ or (?:greater|less))? as though they had flash$/.exec(line.replace(/\.$/, ''));
  if (!m) return false;
  const sp = spell29(`${m[2] ?? ''}${m[3] ?? ''}`);
  return sp === undefined ? false : list27(script, 'flash29', { sp, ...(m[1] === 'Any player' && { all: true }) });
});
export const flash29 = (state: GameState, player: PlayerId, o: CardObject) => x11Perms(state, 'flash29').some((w) => rules28<{ sp: string; all?: boolean }>(w, 'flash29').some((r) => (r.all || w.controller === player) && (!r.sp || castSpec16(o, r.sp))));

// ---------------------------------------------------------------------------------------------
// Abilità date alle carte fuori dal campo e alle magie
// ---------------------------------------------------------------------------------------------

interface Zone29 { z: 'gy' | 'hand' | 'cast'; sp: string; two?: boolean; mvx?: number; g: string; first?: boolean; c?: string; ex?: boolean; all30?: boolean; col30?: number }
const KWZ = /^(?:unearth|scavenge|encore|flashback|jump-start|mayhem|retrace|miracle|madness|warp|foretell|casualty|demonstrate|conspire|replicate|rebound|delve|ripple|prowl|affinity|cascade|storm|improvise|convoke|lifelink|devour|kicker|cycling|slivercycling|evoke|dash|blitz|escape|bargain|web-slinging)\b/;
defineLine((script, line, isSpell) => {
  if (isSpell || !/\b(?:has|have)\b/.test(line)) return false;
  let l = line.replace(/\.$/, '');
  let m: RegExpExecArray | null;
  let c: string | undefined;
  if ((m = /^As long as it's your turn, (.+)$/.exec(l))) { c = 'myTurn18'; l = cap(m[1]); }
  let first = false;
  if ((m = /^The first (.+?) spell you cast each turn has (.+)$/.exec(l))) { first = true; l = `${cap(m[1])} spells you cast have ${m[2]}`; }
  l = l.replace(/^Each (.+?) spell you cast has /, (_x, a) => `${cap(a)} spells you cast have `).replace(/^(.+? spells you )control have /, '$1cast have ');
  const cards = /^(?:Each )?(.+?) cards? (in your graveyard|in your hand)( that's an? .+?| that's exactly two colors| without foretell)? (?:has|have) (.+)$/.exec(l);
  const spells = !cards ? /^(?:(.+?) )?[Ss]pells you cast( from exile)? have (.+)$/.exec(l) : null;
  if (!cards && !spells) return false;
  let g = (cards ? cards[4] : spells![3]).trim();
  if (!KWZ.test(g)) return false;
  let sp0 = (cards ? cards[1] : spells![1]) ?? '';
  let two = false;
  if (cards?.[3]) { if (/two colors/.test(cards[3])) two = true; else if (/^ that's/.test(cards[3])) sp0 = cards[3].replace(/^ that's an? /, ''); }
  const sp = spell29(sp0);
  if (sp === undefined) return false;
  // "The flashback cost is equal to its mana cost [reduced by {N}]."
  let mvx: number | undefined;
  if ((m = /^([a-z-]+)\. (?:The|Its) \1 cost is equal to (?:its|that card's|that spell's) mana cost(?: reduced by \{(\d+)\})?$/.exec(g))) { mvx = Number(m[2] ?? 0); g = `${m[1]} {COST}`; } else if ((m = /^encore \{X\}, where X is its mana value$/.exec(g))) g = 'encore {MV}';
  else if (!/^[a-z-]+(?: (?:\d+|(?:\{[^}]+\})+|for [a-z]+))?$/.test(g)) return false;
  g = cap(g);
  const sample = g.replace('{COST}', '{2}').replace('{MV}', '{2}');
  // Deve essere capita sia su una creatura sia su un istantaneo, secondo cosa può toccare.
  const perm = !sp || !sp.split(' or ').every((a) => /\b(?:instant|sorcery)\b/.test(a));
  const spl = !sp || /\b(?:instant|sorcery|noncreature|white|blue|black|red|green|multicolored|colorless|nonland)\b/.test(sp) || !/\b(?:creature|artifact|enchantment|permanent|planeswalker|land)\b|^[A-Z]/.test(sp);
  const okS = !!sub16(sample, true);
  const okP = grantOk19(sample);
  if ((spl && !okS) || (perm && !okP)) return false;
  return list27(script, 'zone29', { z: cards ? (/graveyard/.test(cards[2]) ? 'gy' : 'hand') : 'cast', sp, g, ...(two && { two }), ...(mvx !== undefined && { mvx }), ...(first && { first }), ...(c && { c }), ...(spells?.[2] && { ex: true }) } satisfies Zone29);
});
const lessCost = (mc: string, n: number) => { let k = n; const out = mc.replace(/\{(\d+)\}/, (_x, d) => { const r = Math.max(0, Number(d) - k); k = 0; return r ? `{${r}}` : ''; }); return out || '{0}'; };
/** Dà e toglie il testo alle carte fuori dal campo (chiamata da `refreshAttachments`). */
export function zones29(state: GameState) {
  const ws = x11Perms(state, 'zone29');
  const on30 = zonesOn30(state);
  if (!ws.length && !on30 && !st11(state).z29) return;
  st11(state).z29 = ws.length > 0 || on30 || undefined;
  for (const p of state.players) {
    const rs = ws.flatMap((w) => rules28<Zone29>(w, 'zone29').filter((r) => (w.controller === p.id || !!r.all30) && (!r.c || gate9Open(state, p.id, r.c, w))));
    const zones: [string, CardObject[]][] = [['gy', p.graveyard], ['hand', p.hand], ['cmd', p.commandZone], ['exile', p.exile], ['lib', p.library.slice(0, 1)]];
    for (const [z, cards] of zones) for (const o of cards) {
      const mc = o.card.faces?.[0]?.manaCost ?? o.card.manaCost;
      const gs = rs.filter((r) => {
        if (r.z !== 'cast' && r.z !== z) return false;
        if (r.ex && z !== 'exile') return false;
        if (r.g.includes('{COST}') && (!mc || /\{X\}/.test(mc))) return false;
        if (isLand(o) && !(r.sp && castSpec16(o, r.sp))) return false;
        if (r.sp && !castSpec16(o, r.sp)) return false;
        if (r.two && colorsOf(o).length !== 2) return false;
        if (r.col30 && !(r.col30 === 1 ? colorsOf(o).length > 0 : colorsOf(o).length === r.col30)) return false;
        if (r.first && castCount(state, p.id, (x) => !r.sp || castSpec16(x, r.sp)) > 0) return false;
        return true;
      }).map((r) => r.g.replace('{COST}', lessCost(mc, r.mvx ?? 0)).replace('{MV}', `{${cmcOf(o)}}`));
      const ad30 = on30 ? zoneAdd30(state, p.id, o, z) : undefined;
      if (gs.length || ad30 || o.x11?.g19) grant19Apply(o, gs, ad30);
    }
  }
}
