import type { Color } from '@iac/cards';
import type { ManaAbility, ManaSymbol } from './abilities.ts';
import { scriptFor } from './abilities.ts';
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
}

/** Fonti di mana non TAPpate del giocatore. */
export function manaSources(state: GameState, player: PlayerId): Source[] {
  const p = state.players[player];
  const out: Source[] = [];
  for (const perm of state.battlefield) {
    if (perm.controller !== player || perm.tapped) continue;
    const isCreature = /\bCreature\b/.test(perm.obj.card.typeLine) && !/\bLand\b/.test(perm.obj.card.typeLine);
    const sick = isCreature && perm.enteredTurn === state.turn && !scriptFor(perm.obj.card).keywords.has('haste');
    if (sick) continue;
    const abilities = scriptFor(perm.obj.card).manaAbilities;
    // Una sola abilità per permanente (serve un solo {T}): la più flessibile.
    const best = [...abilities].sort((a, b) => flex(b) - flex(a))[0];
    if (!best) continue;
    const produces = best.commanderIdentity
      ? best.produces.map(() => (p.colorIdentity.length ? [...p.colorIdentity] : (['C'] as ManaSymbol[])))
      : best.produces;
    out.push({ perm, ability: best, produces });
  }
  return out;
}

function flex(a: ManaAbility): number {
  return a.produces.reduce((s, x) => s + x.length, 0) * 10 + a.produces.length - a.genericCost * 5;
}

export interface PaymentPlan {
  tap: Permanent[];
}

/**
 * Trova quali fonti TAPpare per pagare un costo (algoritmo goloso):
 * prima i simboli colorati con le fonti meno flessibili, poi il generico.
 */
export function planPayment(state: GameState, player: PlayerId, cost: ManaCost): PaymentPlan | undefined {
  // Due tentativi golosi: prima risparmiando le fonti con costo di attivazione, poi usandole per prime.
  return tryPlan(state, player, cost, false) ?? tryPlan(state, player, cost, true);
}

function tryPlan(state: GameState, player: PlayerId, cost: ManaCost, filtersFirst: boolean): PaymentPlan | undefined {
  const score = (s: Source) => baseScore(s) + (filtersFirst ? -s.ability.genericCost * 10 : s.ability.genericCost * 3);
  const sources = manaSources(state, player);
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
  return s.produces.reduce((n, o) => n + o.length, 0);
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
  return manaSources(state, player).reduce((n, s) => n + s.produces.length - s.ability.genericCost, 0);
}

export function colorsOfSources(state: GameState, player: PlayerId): Set<ManaSymbol> {
  const out = new Set<ManaSymbol>();
  for (const s of manaSources(state, player)) for (const o of s.produces) for (const c of o) out.add(c);
  return out;
}

export type { Color };
