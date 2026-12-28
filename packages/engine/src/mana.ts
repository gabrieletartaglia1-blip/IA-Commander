import { HOOKS29, HOOKS30, MANA32 } from './mechanics/registry.ts';
import { pianoCanale32 } from './mechanics/w32-f-canale.ts';
import type { Color } from '@iac/cards';
import type { ManaAbility, ManaSymbol } from './abilities.ts';
import { gateOpenFor, scriptFor } from './abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId } from './types.ts';

export interface ManaCost {
  generic: number;
  /** Simboli colorati; un simbolo ibrido ha più colori tra cui scegliere. */
  pips: ManaSymbol[][];
  /** Quanta parte del generico è {S}: la paga solo mana di permanenti neve. */
  snow?: number;
  /** Ondata 32: terre da sacrificare in più (Drought, Brutal Suppression). */
  sac32?: Sac32[];
}
export interface Sac32 { sp: 'Swamp' | 'land'; n: number }

export function parseCost(cost: string): ManaCost {
  const out: ManaCost = { generic: 0, pips: [] };
  for (const m of cost.matchAll(/\{([^}]+)\}/g)) {
    const s = m[1];
    if (/^\d+$/.test(s)) out.generic += Number(s);
    else if (s === 'X') continue;
    else if (s === 'S') { out.generic += 1; out.snow = (out.snow ?? 0) + 1; }
    else if (/^[WUBRGC]$/.test(s)) out.pips.push([s as ManaSymbol]);
    else if (/^[WUBRG]\/P$/.test(s)) out.pips.push([s[0] as ManaSymbol]); // phyrexiano: paghiamo col colore
    else if (/^2\/[WUBRG]$/.test(s)) out.pips.push([s[2] as ManaSymbol]);
    else if (/^[WUBRG]\/[WUBRG]$/.test(s)) out.pips.push([s[0] as ManaSymbol, s[2] as ManaSymbol]);
    else out.generic += 1;
  }
  return out;
}

export function costValue(c: ManaCost): number {
  return c.generic + c.pips.length;
}

interface Source {
  perm: Permanent;
  ability: ManaAbility;
  produces: ManaSymbol[][];
  /** Una creatura che convoca. */
  convoke?: boolean;
  /** Terre filtro: l'abilità senza costo dello stesso permanente ({T}: Add {C}), per pagare il generico. */
  plain?: { ability: ManaAbility; produces: ManaSymbol[][] };
}

/** Colori che le terre di questi giocatori potrebbero produrre (senza contare le abilità "dinamiche"). */
function landColors(state: GameState, players: PlayerId[]): ManaSymbol[] {
  const out = new Set<ManaSymbol>();
  for (const perm of state.battlefield) {
    if (!players.includes(perm.controller) || !/\bLand\b/.test(perm.obj.card.typeLine)) continue;
    for (const a of scriptFor(perm.obj.card).manaAbilities) {
      if (a.opponentLands || a.ownLands) continue;
      const prod = a.commanderIdentity ? [state.players[perm.controller].colorIdentity as ManaSymbol[]] : a.produces;
      for (const o of prod) for (const c of o) out.add(c);
    }
  }
  return [...out];
}

/** Cosa produce davvero un'abilità di mana adesso (identità del comandante, terre degli avversari…). */
export function abilityProduces(state: GameState, player: PlayerId, a: ManaAbility, perm?: Permanent): ManaSymbol[][] {
  const r0 = produces11(state, player, a, perm) ?? produces0(state, player, a, perm);
  const r = perm && r0.length && HOOKS30.produce ? (HOOKS30.produce(state, player, perm, r0) as ManaSymbol[][]) : r0;
  // Ondata 24: Nyxbloom Ancient / Mana Reflection: il mana prodotto TAPpando si moltiplica.
  if (!perm || !r.length) return r;
  let k = 1;
  for (const w of w9List(state)) { const m = w9Of(w)?.manaMult24; if (m && w.controller === player) k *= m; }
  if (k === 1) return r;
  const out: ManaSymbol[][] = [];
  for (let i = 0; i < k; i++) out.push(...r);
  return out;
}

function x11Of(perm: Permanent) {
  return perm.obj.token ? undefined : scriptFor(perm.obj.card).x11;
}

/** Ondata 11: Chrome Mox, Springleaf Drum, Incubation Druid, Goldspan, High Tide. */
function produces11(state: GameState, player: PlayerId, a: ManaAbility, perm?: Permanent): ManaSymbol[][] | undefined {
  if (a.orChosen12) return perm?.chosenColor ? [[...a.produces[0], perm.chosenColor as ManaSymbol]] : a.produces;
  if (a.imprint11) {
    const cols = (perm?.x11?.imprintColors ?? []) as ManaSymbol[];
    return cols.length ? [[...cols]] : [];
  }
  if (a.tapAlso11) {
    const ok = state.battlefield.some((x) => x !== perm && x.controller === player && !x.tapped && /\bCreature\b/.test(tl(x)));
    return ok ? a.produces : [];
  }
  if (a.incubation11) {
    const base = produces0(state, player, { ...a, incubation11: undefined }, perm);
    return base.length && (perm?.counters ?? 0) > 0 ? [base[0], base[0], base[0]] : base;
  }
  if (perm && a.sacrifice && /\bTreasure\b/.test(tl(perm)) && state.battlefield.some((x) => x.controller === player && x11Of(x)?.goldspan)) {
    const base = produces0(state, player, a, perm);
    return base.length ? [...base, ...base] : base;
  }
  if (perm && state.x11?.highTide === state.turn && /\bIsland\b/.test(tl(perm)) && !a.genericCost) {
    const base = produces0(state, player, a, perm);
    return base.length ? [...base, ['U']] : base;
  }
  return undefined;
}

function produces0(state: GameState, player: PlayerId, a: ManaAbility, perm?: Permanent): ManaSymbol[][] {
  const p = state.players[player];
  if (a.dyn29) return a.gate20 && MANA_GATE20 && !MANA_GATE20(state, player, a.gate20, perm) ? [] : extras9(state, player, perm, (HOOKS29.produce?.(state, player, a.dyn29, perm) ?? []) as ManaSymbol[][]);
  const n9 = produces9(state, player, a, perm);
  if (n9) return extras9(state, player, perm, n9);
  if (a.produces.length && !a.chosenColor && !a.commanderIdentity && !a.opponentLands && !a.ownLands) return extras9(state, player, perm, a.produces);
  if (a.chosenColor) return perm?.chosenColor ? a.produces.map(() => [perm.chosenColor as ManaSymbol]) : [];
  if (a.commanderIdentity) return a.produces.map(() => (p.colorIdentity.length ? [...p.colorIdentity] : (['C'] as ManaSymbol[])));
  if (a.opponentLands || a.ownLands) {
    const others = state.players.filter((x) => !x.lost && (a.ownLands ? x.id === player : x.id !== player)).map((x) => x.id);
    const colors = landColors(state, others).filter((c) => a.ownLands || c !== 'C');
    return colors.length ? a.produces.map(() => colors) : [];
  }
  return a.produces;
}

/** Può TAPpare questo permanente per mana adesso? (Le creature appena entrate no.) */
export function canTapForMana(state: GameState, perm: Permanent): boolean {
  if (perm.tapped) return false;
  const isCreature = /\bCreature\b/.test(perm.obj.card.typeLine) && !/\bLand\b/.test(perm.obj.card.typeLine);
  return !(isCreature && perm.enteredTurn === state.turn && !scriptFor(perm.obj.card).keywords.has('haste'));
}

/** Fonti di mana non TAPpate del giocatore. */
export function manaSources(state: GameState, player: PlayerId, exclude?: Permanent): Source[] {
  const out: Source[] = [];
  W9S = w9List(state);
  try {
    manaSources0(state, player, exclude, out);
  } finally {
    W9S = undefined;
  }
  return out;
}

function manaSources0(state: GameState, player: PlayerId, exclude: Permanent | undefined, out: Source[]) {
  for (const perm of state.battlefield) {
    if ((perm.controller !== player && !MANA32.foreign?.(state, player, perm, FOR_OBJ)) || perm === exclude || HOLD?.has(perm) || !canTapForMana(state, perm)) continue;
    if (NO_ACT21?.(state, perm)) continue;
    // Una sola abilità per permanente (serve un solo {T}): la più flessibile.
    const options = manaAbilitiesOf(state, perm)
      .filter((a) => (!a.gate || gateOpenFor({ ...perm.obj, charge: (perm.obj.charge ?? 0) + Math.max(0, Number(perm.named?.charge ?? 0)) }, a.gate)) && (!a.spendOnly || spendOk10(state, FOR_OBJ, a.spendOnly, perm)))
      .map((ability) => ({ ability, produces: abilityProduces(state, player, ability, perm) }))
      .filter((x) => x.produces.length > 0);
    // Abilità uguali che danno un solo mana di colori diversi (i tipi di terra base di un Triome: {T}: Add {G} / {U} / {R})
    // contano come una sola fonte che dà uno qualsiasi di quei colori.
    const merged = mergeSingle(options);
    merged.sort((a, b) => flex(b.produces, b.ability) - flex(a.produces, a.ability));
    const best = merged[0];
    const plain = best && best.ability.genericCost > 0 ? merged.find((o) => o.ability.genericCost === 0 && !o.ability.sacrifice) : undefined;
    if (best) out.push({ perm, ability: best.ability, produces: best.produces, ...(plain && { plain }) });
  }
}

function mergeSingle(options: { ability: ManaAbility; produces: ManaSymbol[][] }[]): { ability: ManaAbility; produces: ManaSymbol[][] }[] {
  if (options.length < 2) return options;
  const out: { ability: ManaAbility; produces: ManaSymbol[][] }[] = [];
  const byKey = new Map<string, { ability: ManaAbility; produces: ManaSymbol[][] }>();
  for (const o of options) {
    if (o.produces.length !== 1) { out.push(o); continue; }
    const { produces: _p, ...rest } = o.ability;
    const k = JSON.stringify(rest);
    const m = byKey.get(k);
    if (m) m.produces = [[...new Set([...m.produces[0], ...o.produces[0]])]];
    else { const c = { ability: o.ability, produces: [[...o.produces[0]]] }; byKey.set(k, c); out.push(c); }
  }
  return out;
}

function flex(produces: ManaSymbol[][], a: ManaAbility): number {
  return produces.reduce((s, x) => s + x.length, 0) * 10 + produces.length - a.genericCost * 5 - (a.noUntap14 ? 1000 : 0);
}

export interface PaymentPlan {
  tap: Permanent[];
  /** Indici del mana della riserva usato. */
  pool: number[];
  /** Ondata 20: mana speso (per "expend"). */
  spent?: number;
  /** I simboli colorati da pagare con le fonti TAPpate (per sapere se le terre dolorose devono fare danno). */
  pips?: ManaSymbol[][];
  /** Ondata 29: punti vita pagati al posto di simboli colorati. */
  life29?: number;
  /** Ondata 32: terre da sacrificare; il mana vale come di ogni tipo (North Star). */
  sac32?: Sac32[];
  star32?: boolean;
  /** Mana neve per i simboli {S}: quanto in tutto, quanto dalla riserva, e per quale carta. */
  snow?: { n: number; pool: number; name?: string };
}

/** Usa prima il mana già nella riserva; restituisce il costo che resta. */
function applyPool(pool: ManaSymbol[], cost: ManaCost, skip: number[] = [], noGen: number[] = []): { rest: ManaCost; used: number[] } {
  const used: number[] = [];
  const free = () => pool.map((_, i) => i).filter((i) => !used.includes(i) && !skip.includes(i));
  const pips: ManaSymbol[][] = [];
  for (const pip of [...cost.pips].sort((a, b) => a.length - b.length)) {
    const i = free().find((k) => pip.includes(pool[k]));
    if (i === undefined) pips.push(pip);
    else used.push(i);
  }
  let generic = cost.generic;
  // Per il generico usa prima l'incolore, poi il resto.
  const order = free().filter((i) => !noGen.includes(i)).sort((a, b) => (pool[a] === 'C' ? 0 : 1) - (pool[b] === 'C' ? 0 : 1));
  for (const i of order) {
    if (generic <= 0) break;
    used.push(i);
    generic--;
  }
  return { rest: { generic, pips }, used };
}

/**
 * Trova quali fonti TAPpare per pagare un costo (algoritmo goloso):
 * prima i simboli colorati con le fonti meno flessibili, poi il generico.
 */
export interface PaymentOptions {
  /** Convocare: le creature non TAPpate pagano {1} o un mana del loro colore. */
  convoke?: boolean;
  /** Improvvisare: gli artefatti non TAPpati pagano {1}. */
  improvise?: boolean;
  /** Ondata 10: la magia che si paga (per il mana con restrizione di spesa). */
  forObj?: CardObject;
  /** Ondata 20: si paga un'abilità di questo oggetto (mana "only to activate abilities"). */
  forAbil20?: CardObject;
  /** Ondata 29: si paga un'azione che non è né una magia né un'abilità ('faceUp', 'morph', 'unlock', 'foretell', 'equip'). */
  kind29?: string;
  /** Ondata 32: non si paga il costo di mana stampato ma uno alternativo. */
  alt32?: boolean;
}

/** Ondata 10: la magia che si sta pagando adesso (undefined = non è una magia). */
let FOR_OBJ: CardObject | undefined;

/** Il mana con "Spend this mana only to cast …" può pagare questa magia? */
let FOR_AB20: CardObject | undefined;
let FOR_KIND29: string | undefined;
export function spendOk10(state: GameState, obj: CardObject | undefined, only0: string, src: Permanent): boolean {
  if (only0.startsWith('s29:')) return HOOKS29.spend?.(state, only0.slice(4), obj, FOR_AB20, src, FOR_KIND29) ?? false;
  // Ondata 20: "…|ab20[:descrizione]" = anche per attivare abilità (di quella descrizione).
  const [only, ab] = only0.split('|');
  if (!obj) {
    if (!FOR_AB20 || !ab) return false;
    const sp = ab.slice(5);
    return !sp || spendOk10(state, FOR_AB20, `spec17:${sp}`, src);
  }
  if (only === 'ab20') return false;
  const tl = obj.card.faces?.[0]?.typeLine ?? obj.card.typeLine;
  if (only === 'legendary') return /\bLegendary\b/.test(tl);
  if (only === 'chosenCreature') return /\bCreature\b/.test(tl) && (!src.chosenType || new RegExp(`\\b${src.chosenType}\\b`).test(tl) || /\bChangeling\b/i.test(obj.card.oracleText));
  if (only === 'creatureSpell') return /\bCreature\b/.test(tl);
  if (only.startsWith('spec17:')) {
    const sp = only.slice(7);
    const w = (x: string) => {
      if (x === 'noncreature') return !/\bCreature\b/.test(tl);
      if (x === 'multicolored') return obj.card.colors.length > 1;
      if (x === 'any') return true;
      return new RegExp(`\\b${x.charAt(0).toUpperCase()}${x.slice(1)}\\b`).test(tl);
    };
    return sp.split(' or ').some((alt) => alt.split(' ').every(w));
  }
  if (only === 'monoChosen') return obj.card.colors.length === 1 && (!src.chosenColor || obj.card.colors[0] === src.chosenColor);
  return true;
}

export function planPayment(state: GameState, player: PlayerId, cost: ManaCost, exclude?: Permanent, opts: PaymentOptions = {}): PaymentPlan | undefined {
  const go = (c: ManaCost) => planPayment0(state, player, c, exclude, opts);
  const run = () => (MANA32.plan ? MANA32.plan(state, player, cost, opts, go) : go(cost));
  const plan = run();
  return plan && !HOLD && state.keepMana?.[player]?.length ? keepPlan(state, player, exclude, opts, plan, run) : plan;
}
export const forKind29 = () => FOR_KIND29;
function planPayment0(state: GameState, player: PlayerId, cost: ManaCost, exclude: Permanent | undefined, opts: PaymentOptions): PaymentPlan | undefined {
  const pool29 = state.players[player].manaPool ?? [];
  // {S}: dalla riserva vale solo il mana prodotto da permanenti neve; il resto lo danno le fonti neve ancora stappate.
  const snow = Math.min(cost.snow ?? 0, cost.generic);
  const snowPool = Math.min(snow, Number(state.players[player].x11?.sn30 ?? 0), pool29.length);
  const { rest, used } = applyPool(pool29, snow ? { ...cost, generic: cost.generic - snow + snowPool } : cost, pool29.length ? HOOKS29.locked?.(state, player, pool29, opts.forObj, opts.forAbil20, opts.kind29) : undefined, pool29.length ? MANA32.noGen?.(state, player) : undefined);
  if (snow > snowPool) { rest.generic += snow - snowPool; rest.snow = snow - snowPool; }
  const snowPaid = snow ? { snow: { n: snow, pool: snowPool, name: (opts.forObj ?? opts.forAbil20)?.card.name } } : {};
  // Due tentativi golosi: prima risparmiando le fonti con costo di attivazione, poi usandole per prime.
  const prev = FOR_OBJ;
  const prev20 = FOR_AB20;
  FOR_OBJ = opts.forObj;
  FOR_AB20 = opts.forAbil20;
  const prevK29 = FOR_KIND29;
  FOR_KIND29 = opts.kind29;
  try {
    const plan = tryPlan(state, player, rest, false, exclude, opts) ?? tryPlan(state, player, rest, true, exclude, opts)
      // Ondata 32: con Jegantha, il suo mana ai simboli colorati e il resto al generico.
      ?? (rest.generic && state.battlefield.some((x) => x.controller === player && !x.tapped && scriptFor(x.obj.card).manaAbilities.some((a) => a.noGen32)) ? tryPlan(state, player, rest, false, exclude, opts, true) : undefined);
    const vita32 = plan ? undefined : pianoCanale32(state, player, rest, opts.forObj, (c) => tryPlan(state, player, c, false, exclude, opts) ?? tryPlan(state, player, c, true, exclude, opts));
    if (vita32) return { tap: vita32.tap, pool: used, spent: costValue(cost), pips: rest.pips, life29: vita32.vita, ...snowPaid };
    return plan && { tap: plan.tap, pool: used, spent: costValue(cost), pips: rest.pips, ...snowPaid };
  } finally {
    FOR_OBJ = prev;
    FOR_AB20 = prev20;
    FOR_KIND29 = prevK29;
  }
}

/** Creature che possono convocare (anche appena entrate), come fonti di "mana". */
function convokeSources(state: GameState, player: PlayerId, already: Source[], exclude?: Permanent): Source[] {
  const out: Source[] = [];
  for (const perm of state.battlefield) {
    if (perm.controller !== player || perm.tapped || perm === exclude || HOLD?.has(perm) || already.some((s) => s.perm === perm)) continue;
    if (!/\bCreature\b/.test(perm.obj.card.typeLine) && !perm.obj.token && !perm.obj.crewed) continue;
    const colors = (perm.obj.token ? perm.obj.token.colors : perm.obj.card.colors) as ManaSymbol[];
    out.push({ perm, ability: { genericCost: 0, produces: [[...colors, 'C']] }, produces: [[...colors, 'C']], convoke: true });
  }
  return out;
}

/**
 * Il costo di attivazione di un'abilità di mana: generico più eventuali simboli colorati.
 * Terre filtro ({B/G}, {T}: Add …): un simbolo ibrido; "{2}{G}{G}, {T}" (genericCost 4, costPip G G): due {G}.
 */
export function manaAbilityCost(a: ManaAbility): ManaCost {
  const cp = a.costPip ?? [];
  const pips: ManaSymbol[][] = cp.length === 2 && cp[0] !== cp[1] ? [[...cp]] : cp.map((c) => [c]);
  if (!pips.length || pips.length > a.genericCost) return { generic: a.genericCost, pips: [] };
  return { generic: a.genericCost - pips.length, pips };
}

function tryPlan(state: GameState, player: PlayerId, cost: ManaCost, filtersFirst: boolean, exclude: Permanent | undefined, opts: PaymentOptions, nogFirst = false): { tap: Permanent[] } | undefined {
  // Ondata 32: prima le terre altrui (Piracy).
  const alien = (s: Source) => (s.perm.controller === player ? 0 : -60) - (nogFirst && s.ability.noGen32 ? 60 : 0);
  const score = (s: Source) => alien(s) + baseScore(s) + (filtersFirst ? -s.ability.genericCost * 10 : s.ability.genericCost * 3);
  const base = manaSources(state, player, exclude);
  let sources = opts.convoke ? [...base, ...convokeSources(state, player, base, exclude)] : base;
  if (opts.improvise) {
    for (const perm of state.battlefield) {
      if (perm.controller !== player || perm.tapped || perm === exclude || HOLD?.has(perm) || sources.some((s) => s.perm === perm) || !/\bArtifact\b/.test(perm.obj.card.typeLine)) continue;
      sources = [...sources, { perm, ability: { genericCost: 0, produces: [['C']] }, produces: [['C']], convoke: true }];
    }
  }
  const used = new Set<Source>();
  // Mana in eccesso prodotto da fonti multiple, con la fonte che l'ha prodotto.
  const floating: { opt: ManaSymbol[]; from: Source }[] = [];
  let generic = cost.generic;
  // Costi di attivazione (es. {1} dei Sigilli, {B/G} delle terre filtro): non si pagano con il mana della fonte stessa.
  const debts: { src: Source; pip?: ManaSymbol[] }[] = [];

  const pips = [...cost.pips].sort((a, b) => a.length - b.length);
  const takeFloating = (ok: (opt: ManaSymbol[]) => boolean, notFrom?: Source, gen = false) => {
    const i = floating.findIndex((f) => ok(f.opt) && f.from !== notFrom && !(gen && f.from.ability.noGen32));
    if (i < 0) return false;
    floating.splice(i, 1);
    return true;
  };
  const useSource = (src: Source, consumeIndex: number) => {
    used.add(src);
    const ac = manaAbilityCost(src.ability);
    // Prima i simboli colorati (più difficili da trovare), poi il generico.
    for (const pip of ac.pips) debts.unshift({ src, pip });
    for (let k = 0; k < ac.generic; k++) debts.push({ src });
    src.produces.forEach((opt, i) => {
      if (i !== consumeIndex) floating.push({ opt, from: src });
    });
  };
  // Colori che servono alle altre carte in mano: per il generico si lasciano stappate le fonti più rare di quei colori.
  const need = handColors(state, player);
  const scarce = (s: Source) => {
    let pen = 0;
    for (const c of need) {
      if (!s.produces.some((o) => o.includes(c))) continue;
      const others = sources.filter((x) => x !== s && !used.has(x) && (x.plain ? x.ability.genericCost <= 1 : true) && x.produces.some((o) => o.includes(c))).length;
      pen += 6 / (1 + others);
    }
    return pen;
  };
  const plainSrc = (s: Source): Source => ({ perm: s.perm, ability: s.plain!.ability, produces: s.plain!.produces });
  const genericCost = (s: Source) => Math.min(genericScore(s) + scarce(s), s.plain ? genericScore(plainSrc(s)) + scarce(plainSrc(s)) : Infinity) + alien(s);
  const freshSource = (exclude?: Source) => {
    const s = sources
      .filter((x) => !used.has(x) && !x.ability.noGen32 && x !== exclude && (x.produces.length > x.ability.genericCost || !!x.plain))
      .sort((a, b) => genericCost(a) - genericCost(b))[0];
    if (!s?.plain) return s;
    // Per il generico, l'abilità senza costo della terra filtro rende lo stesso e non chiede altro mana.
    const pl = plainSrc(s);
    if (genericScore(pl) + scarce(pl) <= genericScore(s) + scarce(s) || s.produces.length <= s.ability.genericCost) {
      used.add(s);
      return pl;
    }
    return s;
  };

  // {S}: prima di tutto, con le fonti neve che servono meno ai simboli colorati.
  const isSnow = (s: Source) => !s.convoke && /\bSnow\b/.test(tl(s.perm));
  for (let k = 0; k < Math.min(cost.snow ?? 0, cost.generic); k++) {
    const i = floating.findIndex((f) => isSnow(f.from));
    if (i >= 0) floating.splice(i, 1);
    else {
      const wanted = (s: Source) => pips.filter((pip) => s.produces.some((opt) => opt.some((c) => pip.includes(c)))).length;
      const pick = sources.filter((s) => !used.has(s) && isSnow(s) && !s.ability.noGen32).sort((a, b) => wanted(a) - wanted(b) || score(a) - score(b))[0];
      if (!pick) return undefined;
      useSource(pick, 0);
    }
    generic--;
  }
  for (const pip of pips) {
    if (takeFloating((opt) => opt.some((c) => pip.includes(c)))) continue;
    const candidates = sources
      .filter((s) => !used.has(s))
      .map((s) => ({ s, idx: s.produces.findIndex((opt) => opt.some((c) => pip.includes(c))) }))
      .filter((x) => x.idx >= 0)
      .sort((a, b) => score(a.s) - score(b.s));
    const pick = candidates[0];
    if (!pick) return undefined;
    useSource(pick.s, pick.idx);
  }
  // Generico del costo: prima il mana già prodotto in eccesso, poi altre fonti.
  while (generic > 0) {
    if (takeFloating(() => true, undefined, true)) {
      generic--;
      continue;
    }
    const pick = freshSource();
    if (!pick) return undefined;
    useSource(pick, 0);
    generic--;
  }
  // Costi di attivazione, pagati con mana di altre fonti.
  while (debts.length) {
    const { src, pip } = debts.shift()!;
    if (pip) {
      if (takeFloating((opt) => opt.some((c) => pip.includes(c)), src)) continue;
      const cand = sources
        .filter((x) => !used.has(x) && x !== src)
        .map((x) => ({ x, idx: x.produces.findIndex((opt) => opt.some((c) => pip.includes(c))) }))
        .filter((c) => c.idx >= 0)
        .sort((a, b) => score(a.x) - score(b.x))[0];
      if (!cand) return undefined;
      useSource(cand.x, cand.idx);
      continue;
    }
    if (takeFloating(() => true, src, true)) continue;
    const pick = freshSource(src);
    if (!pick) return undefined;
    useSource(pick, 0);
  }
  return { tap: [...new Set([...used].map((s) => s.perm))] };
}

/** I colori (simboli singoli) dei costi delle carte in mano, tranne la magia che si sta pagando. */
function handColors(state: GameState, player: PlayerId): ManaSymbol[] {
  const out = new Set<ManaSymbol>();
  for (const o of state.players[player]?.hand ?? []) {
    if (o === FOR_OBJ || (FOR_OBJ && o.id === FOR_OBJ.id)) continue;
    for (const pip of parseCost(o.card.faces?.[0]?.manaCost ?? o.card.manaCost ?? '').pips) if (pip.length === 1 && pip[0] !== 'C') out.add(pip[0]);
  }
  return [...out];
}

/** Meno è flessibile, prima la usiamo. */
function baseScore(s: Source): number {
  // I Tesori (si sacrificano) si usano per ultimi.
  // Le terre dolorose si usano per il colore solo se serve (fanno 1 danno).
  const pain = !s.convoke && scriptFor(s.perm.obj.card).painLand && s.produces.some((o) => o.some((c) => c !== 'C')) ? 4 : 0;
  return s.produces.reduce((n, o) => n + o.length, 0) + (s.ability.sacrifice ? 100 : 0) + (s.convoke ? 50 : 0) + pain;
}
function genericScore(s: Source): number {
  const colorless = s.produces.every((o) => o.length === 1 && o[0] === 'C') ? -10 : 0;
  return colorless - s.produces.length * 2 + baseScore(s) + s.ability.genericCost * 3;
}

/** Il numero più alto che si può ancora pagare. Prova uno per volta, poi a salti: con tanto mana una X non ha un tetto fisso. */
export function highest(ok: (n: number) => boolean): number {
  let n = 0;
  while (n < 40 && ok(n + 1)) n++;
  if (n < 40) return n;
  let hi = 2 * n;
  while (hi < 1e6 && ok(hi)) { n = hi; hi *= 2; }
  while (hi - n > 1) { const mid = (n + hi) >> 1; if (ok(mid)) n = mid; else hi = mid; }
  return n;
}

export function canPay(state: GameState, player: PlayerId, cost: ManaCost): boolean {
  return !!planPayment(state, player, cost);
}

/** Quanto mana può produrre in tutto (stima per l'IA). */
export function availableMana(state: GameState, player: PlayerId): number {
  return (state.players[player].manaPool?.length ?? 0) + manaSources(state, player).reduce((n, s) => n + s.produces.length - s.ability.genericCost, 0);
}

export function colorsOfSources(state: GameState, player: PlayerId): Set<ManaSymbol> {
  const out = new Set<ManaSymbol>();
  for (const s of manaSources(state, player)) for (const o of s.produces) for (const c of o) out.add(c);
  return out;
}

export type { Color };

// ————— Ondata 9: mana condizionale, per quantità, concesso ed extra —————

const ALL_COLORS: ManaSymbol[] = ['W', 'U', 'B', 'R', 'G'];
const NUMS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
const tl = (p: Permanent) => (p.obj.token ? 'Token Creature' : p.obj.card.faces?.[0]?.typeLine ?? p.obj.card.typeLine);
const isCre = (p: Permanent) => /\bCreature\b/.test(tl(p));
const powerOf = (p: Permanent) => (p.obj.token ? p.obj.token.power : parseInt(p.obj.card.power ?? '0', 10) || 0) + (p.counters ?? 0) + (p.bonus?.power ?? 0);
const w9Of = (p: Permanent) => (p.obj.token ? undefined : scriptFor(p.obj.card).statics.w9);
/** I permanenti con regole dell'ondata 9 (calcolati una volta per manaSources). */
let W9S: Permanent[] | undefined;
const w9List = (state: GameState) => W9S ?? (state.emblems?.length ? [...state.battlefield, ...state.emblems.map((e) => ({ obj: e.obj, controller: e.player, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false }) as Permanent)] : state.battlefield).filter((w) => w9Of(w));

/** "Activate only if you control …". */
function requires9(state: GameState, player: PlayerId, req: string): boolean {
  const mine = state.battlefield.filter((x) => x.controller === player);
  let m: RegExpExecArray | null;
  if ((m = /^(two|three|four|five|six|seven) or more (lands|artifacts|creatures)$/.exec(req))) {
    const t = { lands: 'Land', artifacts: 'Artifact', creatures: 'Creature' }[m[2]]!;
    return mine.filter((x) => new RegExp(`\\b${t}\\b`).test(tl(x))).length >= NUMS[m[1]];
  }
  if (req === 'a creature with power 4 or greater') return mine.some((x) => isCre(x) && powerOf(x) >= 4);
  return req.split(/ or (?=an? )/).some((piece) => {
    const w = piece.replace(/^an? /, '');
    const word = w.charAt(0).toUpperCase() + w.slice(1);
    return mine.some((x) => new RegExp(`\\b${word}\\b`).test(tl(x)) || (/^(Plains|Island|Swamp|Mountain|Forest)$/.test(word) && landHasType9(state, x, word)));
  });
}

/** Tipi di terra concessi (Urborg, Prismatic Omen). */
function landHasType9(state: GameState, land: Permanent, t: string): boolean {
  if (!/\bLand\b/.test(tl(land))) return false;
  if (new RegExp(`\\b${t}\\b`).test(tl(land))) return true;
  return state.battlefield.some((w) => {
    const f = w9Of(w);
    return !!f && (f.landType === t || (f.allLandTypes && w.controller === land.controller));
  });
}

function devotion9(state: GameState, player: PlayerId, c: string): number {
  return state.battlefield.filter((x) => x.controller === player && !x.obj.token).reduce((n, x) => n + (x.obj.card.manaCost.match(new RegExp(`\\{(?:${c}|${c}/[WUBRGP]|[WUBRG]/${c}|2/${c})\\}`, 'g')) ?? []).length, 0);
}

/** Quanto vale "for each …" / "X is …" in un'abilità di mana. */
export function manaCount9(state: GameState, player: PlayerId, what: string, perm?: Permanent): number {
  const mine = state.battlefield.filter((x) => x.controller === player);
  const plural = (w: string) => w.replace(/(?:s|es)$/, '').replace(/^Elve$/, 'Elf');
  let m: RegExpExecArray | null;
  if ((m = /^(basic )?(Plains|Island|Swamp|Mountain|Forest) you control$/.exec(what))) return mine.filter((x) => landHasType9(state, x, m![2]) && (!m![1] || /\bBasic\b/.test(tl(x)))).length;
  if (/^(?:the number of )?\+1\/\+1 counters? on ~$/.test(what)) return Math.max(0, perm?.counters ?? 0);
  if ((m = /^(?:the number of )?(charge|descent) counters? on ~$/.exec(what))) return m[1] === 'charge' ? perm?.obj.charge ?? perm?.named?.charge ?? 0 : perm?.named?.[m[1]] ?? 0;
  if ((m = /^(?:the number of )?(\w+?)s? on the battlefield$/.exec(what))) {
    const t = m[1] === 'creature' ? 'Creature' : plural(m[1]);
    return state.battlefield.filter((x) => new RegExp(`\\b${t}\\b`).test(tl(x))).length;
  }
  if ((m = /^(?:the number of )?(\w+?) you control$/.exec(what))) {
    const w = plural(m[1]);
    const t = w.charAt(0).toUpperCase() + w.slice(1);
    return mine.filter((x) => new RegExp(`\\b${t}\\b`).test(tl(x))).length;
  }
  if (what === 'tapped land your opponents control') return state.battlefield.filter((x) => x.controller !== player && x.tapped && /\bLand\b/.test(tl(x))).length;
  if (what === 'the greatest power among creatures you control') return Math.max(0, ...mine.filter(isCre).map(powerOf));
  if (what === 'the total power of creatures you control') return mine.filter(isCre).reduce((n, x) => n + Math.max(0, powerOf(x)), 0);
  if (what === "~'s power") return perm ? Math.max(0, powerOf(perm)) : 0;
  if (what === 'creatures of the chosen type') return perm?.chosenType ? mine.filter((x) => isCre(x) && (new RegExp(`\\b${perm.chosenType}\\b`).test(tl(x)) || !!x.obj.x11?.everyType)).length : 0;
  if ((m = /^your devotion to (white|blue|black|red|green)$/.exec(what))) return devotion9(state, player, { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }[m[1]]!);
  if (what === 'colors among permanents you control') return new Set(mine.flatMap((x) => (x.obj.token ? x.obj.token.colors : x.obj.card.colors))).size;
  if (what === 'the total mana value of historic permanents you control') return mine.filter((x) => /\b(Legendary|Artifact|Saga)\b/.test(tl(x))).reduce((n, x) => n + x.obj.card.cmc, 0);
  return 0;
}

/** Produzione di un'abilità di mana dell'ondata 9 (undefined: abilità normale). */
function produces9(state: GameState, player: PlayerId, a: ManaAbility, perm?: Permanent): ManaSymbol[][] | undefined {
  if (a.requires === 'entered22') {
    if (!(perm && perm.enteredTurn === state.turn) && !state.battlefield.some((x) => x.controller === player && /\bBasic\b/.test(tl(x)) && /\bLand\b/.test(tl(x)))) return [];
  } else if (a.requires && !requires9(state, player, a.requires)) return [];
  if (a.gate20 && MANA_GATE20 && !MANA_GATE20(state, player, a.gate20, perm)) return [];
  if (a.perCount) {
    const n = manaCount9(state, player, a.perCount, perm);
    if (a.perCount === 'colors among permanents you control') {
      const cols = [...new Set(state.battlefield.filter((x) => x.controller === player).flatMap((x) => (x.obj.token ? x.obj.token.colors : x.obj.card.colors)))] as ManaSymbol[];
      return cols.map((c) => [c]);
    }
    return Array.from({ length: n }, () => [...a.produces[0]]);
  }
  if (a.tron) {
    const mine = state.battlefield.filter((x) => x.controller === player);
    const kinds = ['Mine', 'Power-Plant', 'Tower'].filter((k) => mine.some((x) => new RegExp(`Urza's ${k}`).test(tl(x))));
    const own = ['Mine', 'Power-Plant', 'Tower'].find((k) => perm && new RegExp(`Urza's ${k}`).test(tl(perm)));
    return kinds.filter((k) => k !== own).length >= 2 ? Array.from({ length: a.tron }, () => ['C'] as ManaSymbol[]) : a.produces;
  }
  if (a.among) {
    const legend = state.battlefield.filter((x) => x.controller === player && /\bLegendary\b/.test(tl(x)) && (a.among === 'legendary permanents' || /\b(Creature|Planeswalker)\b/.test(tl(x))));
    const cols = [...new Set(legend.flatMap((x) => (x.obj.token ? x.obj.token.colors : x.obj.card.colors)))] as ManaSymbol[];
    return cols.length ? [cols] : [];
  }
  return undefined;
}

/** Mana extra quando si TAPpa una terra (Crypt Ghast, Mirari's Wake, Wild Growth…). */
function extras9(state: GameState, player: PlayerId, perm: Permanent | undefined, prod: ManaSymbol[][]): ManaSymbol[][] {
  if (!perm || !prod.length) return prod;
  const list = w9List(state);
  if (!list.length) return prod;
  const out = [...prod];
  const land = /\bLand\b/.test(tl(perm));
  for (const w of list) {
    const f = w9Of(w)?.extraManaOnTap;
    if (!f) continue;
    if (f.enchanted) {
      if (w.attachedTo !== perm.obj.id) continue;
      for (let i = 0; i < (f.n ?? 1); i++) out.push(f.add === 'G' ? ['G'] : f.add !== 'any' && w.chosenColor ? [w.chosenColor as ManaSymbol] : [...ALL_COLORS]);
      continue;
    }
    if (w.controller !== player && !f.all) continue;
    if (f.land === 'creature') { if (isCre(perm)) out.push([f.add as ManaSymbol]); continue; }
    if (f.land === 'C') {
      if (prod.some((o) => o.length === 1 && o[0] === 'C')) out.push(['C']);
    } else if (!land) continue;
    else if (f.add === 'same' && f.land === 'land') out.push([...prod[0]]);
    else if (f.add === 'chosen') {
      if (w.chosenColor && prod.some((o) => o.includes(w.chosenColor as ManaSymbol))) out.push([w.chosenColor as ManaSymbol]);
    } else if (f.land !== 'land' && landHasType9(state, perm, f.land)) out.push([f.add as ManaSymbol]);
  }
  return out;
}

/** Abilità di mana concesse da altri permanenti (Cryptolith Rite, Chromatic Lantern, Urborg…). */
function granted9(state: GameState, perm: Permanent): ManaAbility[] {
  const list = w9List(state);
  if (!list.length) return [];
  const out: ManaAbility[] = [];
  const land = /\bLand\b/.test(tl(perm));
  for (const w of list) {
    const f = w9Of(w);
    if (!f) continue;
    const mine = w.controller === perm.controller;
    if (mine && f.grantMana === 'lands' && land) out.push({ genericCost: 0, produces: [[...ALL_COLORS]] });
    if (mine && f.worldTree && land && state.battlefield.filter((x) => x.controller === w.controller && /\bLand\b/.test(x.obj.card.typeLine)).length >= 6) out.push({ genericCost: 0, produces: [[...ALL_COLORS]] });
    if (mine && f.grantMana === 'creatures' && isCre(perm)) out.push({ genericCost: 0, produces: [[...ALL_COLORS]] });
    if (mine && f.grantMana === 'tokens' && (perm.obj.token || perm.obj.isToken)) out.push({ genericCost: 0, produces: [['G']] });
    if (mine && f.grantMana === 'countered' && isCre(perm) && ((perm.counters ?? 0) !== 0 || Object.values(perm.named ?? {}).some((n) => n > 0))) out.push({ genericCost: 0, produces: [['G']] });
    if (land && (f.landType || (f.allLandTypes && mine))) {
      const types = f.allLandTypes ? ['W', 'U', 'B', 'R', 'G'] : [{ Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' }[f.landType!]!];
      out.push({ genericCost: 0, produces: [types as ManaSymbol[]] });
    }
  }
  return out;
}

/** Tutte le abilità di mana di un permanente, comprese quelle concesse. */
/** Ondata 21: tipo di terra base imposto (Blood Moon, Spreading Seas…). */
let LAND_TYPE21: ((state: GameState, perm: Permanent) => string | undefined) | undefined;
export function setLandType21(f: (state: GameState, perm: Permanent) => string | undefined): void {
  LAND_TYPE21 = f;
}
const BASIC21: Record<string, ManaSymbol> = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' };

export function manaAbilitiesOf(state: GameState, perm: Permanent): ManaAbility[] {
  const lt = LAND_TYPE21?.(state, perm);
  if (lt && BASIC21[lt]) return [{ genericCost: 0, produces: [[BASIC21[lt]]] } as ManaAbility];
  const all = manaAbilities0(state, perm);
  return MANA32.abilities ? MANA32.abilities(state, perm, all) : all;
}
function manaAbilities0(state: GameState, perm: Permanent): ManaAbility[] {
  const own = scriptFor(perm.obj.card).manaAbilities;
  const g = [...granted9(state, perm), ...granted11(state, perm)];
  return g.length ? [...own, ...g] : own;
}

/** Ondata 11: Relic of Legends (leggendarie: un mana qualsiasi), Urza (artefatti: {U}). */
function granted11(state: GameState, perm: Permanent): ManaAbility[] {
  const out: ManaAbility[] = [];
  const t = tl(perm);
  for (const w of state.battlefield) {
    if (w.controller !== perm.controller) continue;
    const f = x11Of(w);
    if (!f) continue;
    if (f.relic && /\bLegendary\b/.test(t) && /\bCreature\b/.test(t)) out.push({ genericCost: 0, produces: [[...ALL_COLORS]] });
    if (f.urzaArt && /\bArtifact\b/.test(t)) out.push({ genericCost: 0, produces: [['U']] });
  }
  return out;
}

/** Ondata 21: abilità di mana bloccate (Null Rod, Collector Ouphe…). */
let NO_ACT21: ((state: GameState, perm: Permanent) => boolean) | undefined;
export function setNoAct21(f: (state: GameState, perm: Permanent) => boolean): void {
  NO_ACT21 = f;
}

/** Ondata 20: il controllo delle condizioni ("Activate only if …") arriva dal motore. */
let MANA_GATE20: ((state: GameState, player: PlayerId, code: string, perm?: Permanent) => boolean) | undefined;
export function setManaGate20(f: (state: GameState, player: PlayerId, code: string, perm?: Permanent) => boolean): void {
  MANA_GATE20 = f;
}

/**
 * Quante delle terre dolorose TAPpate devono davvero dare mana colorato (e fare 1 danno):
 * i simboli colorati che le altre fonti TAPpate non riescono a coprire. Le altre danno {C}, senza danno.
 */
export function painLandsHurt(state: GameState, player: PlayerId, tap: Permanent[], pips: ManaSymbol[][], isPain: (p: Permanent) => boolean): Permanent[] {
  const pain = tap.filter(isPain);
  if (!pain.length) return [];
  const colored = pips.filter((o) => !o.includes('C'));
  if (!colored.length) return [];
  // Ogni simbolo prodotto dalle altre fonti è uno "slot" con i suoi colori possibili.
  const slots: ManaSymbol[][] = [];
  for (const src of manaSources(state, player)) {
    if (!tap.includes(src.perm) || isPain(src.perm)) continue;
    slots.push(...src.produces);
  }
  // Abbinamento massimo simboli ↔ slot (cammini aumentanti).
  const owner = new Array<number>(slots.length).fill(-1);
  const tryPip = (i: number, seen: boolean[]): boolean => {
    for (let j = 0; j < slots.length; j++) {
      if (seen[j] || !slots[j].some((c) => colored[i].includes(c))) continue;
      seen[j] = true;
      if (owner[j] < 0 || tryPip(owner[j], seen)) {
        owner[j] = i;
        return true;
      }
    }
    return false;
  };
  let matched = 0;
  for (let i = 0; i < colored.length; i++) if (tryPip(i, new Array<boolean>(slots.length).fill(false))) matched++;
  return pain.slice(0, Math.max(0, Math.min(pain.length, colored.length - matched)));
}

// ————— mana tenuto da parte —————

/** Permanenti messi da parte: per il pagamento in corso è come se non ci fossero. */
let HOLD: Set<Permanent> | undefined;
/** Quante fonti di mana si prova a scambiare cercando un pagamento che lasci il mana tenuto da parte. */
const KEEP_TRIES = 8;

function holding<T>(held: Set<Permanent>, fn: () => T): T {
  const prev = HOLD;
  HOLD = held;
  try {
    return fn();
  } finally {
    HOLD = prev;
  }
}

/** Il costo stampato di una carta (X vale 0). */
export const printedCost = (o: CardObject): ManaCost => parseCost(o.card.faces?.[0]?.manaCost ?? (o.card.manaCost ?? '').split(' // ')[0]);

/** Le carte in mano per cui il giocatore tiene da parte il mana, nell'ordine in cui le ha segnate. */
export function keptCards(state: GameState, player: PlayerId): CardObject[] {
  const hand = state.players[player].hand;
  return (state.keepMana?.[player] ?? []).map((id) => hand.find((o) => o.id === id)).filter((o): o is CardObject => !!o && costValue(printedCost(o)) > 0);
}

/** Le fonti per pagare queste carte una dopo l'altra, senza usare `busy` né il mana della riserva. */
function reserve(state: GameState, player: PlayerId, cards: CardObject[], busy: Iterable<Permanent>, exclude?: Permanent): { ok: CardObject[]; taps: Permanent[] } {
  const held = new Set(busy);
  const ok: CardObject[] = [];
  const taps: Permanent[] = [];
  const prev = [FOR_OBJ, FOR_AB20, FOR_KIND29] as const;
  FOR_AB20 = FOR_KIND29 = undefined;
  try {
    for (const o of cards) {
      FOR_OBJ = o;
      const cost = printedCost(o);
      const plan = holding(held, () => tryPlan(state, player, cost, false, exclude, {}) ?? tryPlan(state, player, cost, true, exclude, {}));
      if (!plan) continue;
      ok.push(o);
      for (const x of plan.tap) { held.add(x); taps.push(x); }
    }
  } finally {
    [FOR_OBJ, FOR_AB20, FOR_KIND29] = prev;
  }
  return { ok, taps };
}

/**
 * Un pagamento che lascia stappate le fonti per le carte segnate con "Tieni mana". Se non esiste resta quello
 * normale: segnare una carta non cambia mai che cosa si può pagare, solo con quali terre.
 */
function keepPlan(state: GameState, player: PlayerId, exclude: Permanent | undefined, opts: PaymentOptions, plan: PaymentPlan, run: () => PaymentPlan | undefined): PaymentPlan {
  const cards = keptCards(state, player).filter((o) => o.id !== opts.forObj?.id);
  const want = cards.length && plan.tap.length ? reserve(state, player, cards, [], exclude).ok : [];
  if (!want.length) return plan;
  // Quante delle prime carte segnate restano già pagabili con il pagamento normale.
  const left = reserve(state, player, want, plan.tap, exclude).ok;
  const already = want.findIndex((o) => !left.includes(o));
  if (already < 0) return plan;
  // Prima tutte le carte segnate, poi rinunciando alle ultime.
  for (let n = want.length; n > already; n--) {
    const some = want.slice(0, n);
    const first = reserve(state, player, some, [], exclude).taps;
    const tries = [first];
    for (const x of first.slice(0, KEEP_TRIES)) {
      const r = reserve(state, player, some, [x], exclude);
      if (r.ok.length === n) tries.push(r.taps);
    }
    for (const taps of tries) {
      const p = holding(new Set(taps), run);
      if (p && !(p.life29 && !plan.life29)) return p;
    }
  }
  return plan;
}
