import type { Color } from '@iac/cards';
import type { ManaAbility, ManaSymbol } from './abilities.ts';
import { gateOpenFor, scriptFor } from './abilities.ts';
import type { GameState, Permanent, PlayerId } from './types.ts';

export interface ManaCost {
  generic: number;
  /** Simboli colorati; un simbolo ibrido ha più colori tra cui scegliere. */
  pips: ManaSymbol[][];
}

export function parseCost(cost: string): ManaCost {
  const out: ManaCost = { generic: 0, pips: [] };
  for (const m of cost.matchAll(/\{([^}]+)\}/g)) {
    const s = m[1];
    if (/^\d+$/.test(s)) out.generic += Number(s);
    else if (s === 'X') continue;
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
  const p = state.players[player];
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
  for (const perm of state.battlefield) {
    if (perm.controller !== player || perm === exclude || !canTapForMana(state, perm)) continue;
    // Una sola abilità per permanente (serve un solo {T}): la più flessibile.
    const options = scriptFor(perm.obj.card).manaAbilities
      .filter((a) => gateOpenFor(perm.obj, a.gate))
      .map((ability) => ({ ability, produces: abilityProduces(state, player, ability, perm) }))
      .filter((x) => x.produces.length > 0)
      .sort((a, b) => flex(b.produces, b.ability) - flex(a.produces, a.ability));
    const best = options[0];
    if (best) out.push({ perm, ability: best.ability, produces: best.produces });
  }
  return out;
}

function flex(produces: ManaSymbol[][], a: ManaAbility): number {
  return produces.reduce((s, x) => s + x.length, 0) * 10 + produces.length - a.genericCost * 5;
}

export interface PaymentPlan {
  tap: Permanent[];
  /** Indici del mana della riserva usato. */
  pool: number[];
}

/** Usa prima il mana già nella riserva; restituisce il costo che resta. */
function applyPool(pool: ManaSymbol[], cost: ManaCost): { rest: ManaCost; used: number[] } {
  const used: number[] = [];
  const free = () => pool.map((_, i) => i).filter((i) => !used.includes(i));
  const pips: ManaSymbol[][] = [];
  for (const pip of [...cost.pips].sort((a, b) => a.length - b.length)) {
    const i = free().find((k) => pip.includes(pool[k]));
    if (i === undefined) pips.push(pip);
    else used.push(i);
  }
  let generic = cost.generic;
  // Per il generico usa prima l'incolore, poi il resto.
  const order = free().sort((a, b) => (pool[a] === 'C' ? 0 : 1) - (pool[b] === 'C' ? 0 : 1));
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
}

export function planPayment(state: GameState, player: PlayerId, cost: ManaCost, exclude?: Permanent, opts: PaymentOptions = {}): PaymentPlan | undefined {
  const { rest, used } = applyPool(state.players[player].manaPool ?? [], cost);
  // Due tentativi golosi: prima risparmiando le fonti con costo di attivazione, poi usandole per prime.
  const plan = tryPlan(state, player, rest, false, exclude, opts) ?? tryPlan(state, player, rest, true, exclude, opts);
  return plan && { tap: plan.tap, pool: used };
}

/** Creature che possono convocare (anche appena entrate), come fonti di "mana". */
function convokeSources(state: GameState, player: PlayerId, already: Source[], exclude?: Permanent): Source[] {
  const out: Source[] = [];
  for (const perm of state.battlefield) {
    if (perm.controller !== player || perm.tapped || perm === exclude || already.some((s) => s.perm === perm)) continue;
    if (!/\bCreature\b/.test(perm.obj.card.typeLine) && !perm.obj.token && !perm.obj.crewed) continue;
    const colors = (perm.obj.token ? perm.obj.token.colors : perm.obj.card.colors) as ManaSymbol[];
    out.push({ perm, ability: { genericCost: 0, produces: [[...colors, 'C']] }, produces: [[...colors, 'C']], convoke: true });
  }
  return out;
}

function tryPlan(state: GameState, player: PlayerId, cost: ManaCost, filtersFirst: boolean, exclude: Permanent | undefined, opts: PaymentOptions): { tap: Permanent[] } | undefined {
  const score = (s: Source) => baseScore(s) + (filtersFirst ? -s.ability.genericCost * 10 : s.ability.genericCost * 3);
  const base = manaSources(state, player, exclude);
  let sources = opts.convoke ? [...base, ...convokeSources(state, player, base, exclude)] : base;
  if (opts.improvise) {
    for (const perm of state.battlefield) {
      if (perm.controller !== player || perm.tapped || perm === exclude || sources.some((s) => s.perm === perm) || !/\bArtifact\b/.test(perm.obj.card.typeLine)) continue;
      sources = [...sources, { perm, ability: { genericCost: 0, produces: [['C']] }, produces: [['C']], convoke: true }];
    }
  }
  const used = new Set<Source>();
  // Mana in eccesso prodotto da fonti multiple, con la fonte che l'ha prodotto.
  const floating: { opt: ManaSymbol[]; from: Source }[] = [];
  let generic = cost.generic;
  // Costi di attivazione (es. {1} dei Sigilli): non si pagano con il mana della fonte stessa.
  const debts: Source[] = [];

  const pips = [...cost.pips].sort((a, b) => a.length - b.length);
  const takeFloating = (ok: (opt: ManaSymbol[]) => boolean, notFrom?: Source) => {
    const i = floating.findIndex((f) => ok(f.opt) && f.from !== notFrom);
    if (i < 0) return false;
    floating.splice(i, 1);
    return true;
  };
  const useSource = (src: Source, consumeIndex: number) => {
    used.add(src);
    for (let k = 0; k < src.ability.genericCost; k++) debts.push(src);
    src.produces.forEach((opt, i) => {
      if (i !== consumeIndex) floating.push({ opt, from: src });
    });
  };
  const freshSource = (exclude?: Source) =>
    sources
      .filter((s) => !used.has(s) && s !== exclude && s.produces.length > s.ability.genericCost)
      .sort((a, b) => genericScore(a) - genericScore(b))[0];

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
    if (takeFloating(() => true)) {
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
    const src = debts.shift()!;
    if (takeFloating(() => true, src)) continue;
    const pick = freshSource(src);
    if (!pick) return undefined;
    useSource(pick, 0);
  }
  return { tap: [...used].map((s) => s.perm) };
}

/** Meno è flessibile, prima la usiamo. */
function baseScore(s: Source): number {
  // I Tesori (si sacrificano) si usano per ultimi.
  return s.produces.reduce((n, o) => n + o.length, 0) + (s.ability.sacrifice ? 100 : 0) + (s.convoke ? 50 : 0);
}
function genericScore(s: Source): number {
  const colorless = s.produces.every((o) => o.length === 1 && o[0] === 'C') ? -10 : 0;
  return colorless - s.produces.length * 2 + baseScore(s) + s.ability.genericCost * 3;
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
