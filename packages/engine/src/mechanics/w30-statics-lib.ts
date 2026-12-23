/**
 * Ondata 30, area "statics": mattoni comuni.
 *
 * - `G30`: un gruppo di permanenti (come `G29` di w29-statics.ts) con qualche descrizione in più;
 * - `x30`/`rules30`: mettere e leggere regole nel copione;
 * - `temp30`: una regola statica che vale "fino a fine turno" o "fino al tuo prossimo turno" (un emblema a tempo);
 * - `turns30`: quando è stato l'ultimo turno di ciascun giocatore.
 */
import { named32 } from './w32-d-hook.ts';
import { grantOk19, list27 } from '../abilities.ts';
import type { CardScript, Effect } from '../abilities.ts';
import { castSpec16, cmcOf, colorsOf, findPerm, log, power, refreshAttachments, st11, x11Perms } from '../game.ts';
import { tokenCard } from './tokens.ts';
import type { Card } from '@iac/cards';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { c9, defineEffect } from './w30-reg-statics.ts';
import { hasManaAb30 } from './w30-statics-rules.ts';
import { rules28 } from './restrict.ts';
import { type G29, group29, inGroup29 } from './w29-statics.ts';

export interface G30 extends G29 {
  /** Con questo nome. */
  nx?: string;
  /** Controllate dal monarca. */
  mon?: boolean;
  /** Che possiedi. */
  own?: boolean;
  /** Che condividono un tipo o un colore con la creatura equipaggiata. */
  sh?: 'color' | 'type';
  /** Parità del valore di mana (scelta: `ch`). */
  mvp?: 'even' | 'odd' | 'chosen' | 'notChosen';
  /** Colore scelto fuori dal gruppo. */
  noname?: boolean;
  /** Con forza base 1 (o costituzione). */
  base?: { p?: number; t?: number; or?: boolean };
  /** Attaccanti: contro chi. */
  atk?: 'you' | 'opp' | 'ep';
  /** Forza minore/maggiore di quella di questo permanente. */
  gt?: 'gt' | 'lt';
  /** A faccia in giù. */
  fd?: boolean;
  /** "that X controls but doesn't own". */
  stolen?: boolean;
  /** Con un'abilità di mana / senza. */
  manaAb?: boolean;
}
export const cap30 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const N30: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, 'ninety-nine': 99, thirty: 30, twenty: 20 };
export const num30 = (w: string): number => N30[w] ?? Number(w);

/** Un gruppo a parole; "~", "it" e "enchanted creature" compresi. */
export function grp30(s0: string): G30[] | undefined {
  let s = s0.trim();
  const x: Partial<G30> = {};
  let m: RegExpExecArray | null;
  if (/^(?:it|~)$/.test(s)) return [{ k: 'self' }];
  if ((m = / named ([A-Z][^,"]*?)$/.exec(s))) { x.nx = m[1]; s = s.slice(0, m.index); }
  if (/ the monarch controls$/.test(s)) { x.mon = true; s = s.replace(/ the monarch controls$/, ''); }
  if (/ that don't have a name$/.test(s)) { x.noname = true; s = s.replace(/ that don't have a name$/, ''); }
  if (/ (?:you control but don't own)$/.test(s)) { x.stolen = true; s = s.replace(/ but don't own$/, ''); }
  if (/ you own$/.test(s)) { x.own = true; s = s.replace(/ you own$/, ''); }
  if ((m = / that share a (color|creature type) with equipped creature$/.exec(s))) { x.sh = m[1] === 'color' ? 'color' : 'type'; s = s.slice(0, m.index); }
  if ((m = / with (even|odd) mana values?$/.exec(s))) { x.mvp = m[1] as 'even'; s = s.slice(0, m.index); }
  if ((m = / with(out)? mana value of the chosen quality$/.exec(s))) { x.mvp = m[1] ? 'notChosen' : 'chosen'; s = s.slice(0, m.index); }
  if ((m = / with power (greater|less) than ~'s power$/.exec(s))) { x.gt = m[1] === 'greater' ? 'gt' : 'lt'; s = s.slice(0, m.index); }
  if ((m = / with base power (?:(\d+)|or toughness (\d+)|(\d+) or toughness \d+|and toughness (\d+)\/(\d+))$/.exec(s))) { x.base = m[1] ? { p: Number(m[1]) } : m[2] ? { p: Number(m[2]), t: Number(m[2]), or: true } : { p: Number(m[4]), t: Number(m[5]) }; s = s.slice(0, m.index); }
  if (/ with a mana ability$/.test(s)) { x.manaAb = true; s = s.replace(/ with a mana ability$/, ''); }
  if ((m = /^((?:[Aa]ll )?[Cc]reatures) attacking (you|your opponents|enchanted player)$/.exec(s))) { x.atk = m[2] === 'you' ? 'you' : m[2] === 'enchanted player' ? 'ep' : 'opp'; s = m[1]; }
  if ((m = /^[Ee]ach creature that's attacking (you|one of your opponents)$/.exec(s))) { x.atk = m[1] === 'you' ? 'you' : 'opp'; s = 'Creatures'; }
  const face = /^((?:[Ee]ach |[Aa]ll |[Oo]ther )?)([Ff])ace-down (creatures?|permanents?)/.exec(s);
  if (face) { x.fd = true; s = `${face[1]}${face[3]}${s.slice(face[0].length)}`; }
  const g = group29(cap30(s).replace(/^(?:An?|One or more) /, '').replace(/^Another /, 'Other '));
  if (!g || g.some((y) => y.k === 'you')) return undefined;
  return Object.keys(x).length ? (g.length === 1 && g[0].k === 'grp' ? [{ ...g[0], ...x }] : undefined) : g;
}
const basePT = (x: Permanent): { p: number; t: number } => {
  const b = (x.x11?.base17 ?? x.x11?.base29 ?? x.x11?.base21) as { p: number; t: number } | undefined;
  if (b) return b;
  const n = (v: string | undefined) => { const k = parseInt(v ?? '0', 10); return Number.isFinite(k) ? k : 0; };
  return x.obj.token ? { p: x.obj.token.power, t: x.obj.token.toughness } : { p: x.dyn?.power ?? n(x.obj.card.faces?.[0]?.power ?? x.obj.card.power), t: x.dyn?.toughness ?? n(x.obj.card.faces?.[0]?.toughness ?? x.obj.card.toughness) };
};
const types30 = (o: CardObject) => ((o.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter((s) => /^[A-Z]/.test(s)));
export function in30(state: GameState, w: Permanent, x: Permanent, g: G30): boolean {
  if (!inGroup29(state, w, x, g)) return false;
  if (g.k !== 'grp') return true;
  if (g.nx && !named32(x.obj, g.nx)) return false;
  if (g.mon && state.monarch !== x.controller) return false;
  if (g.noname && !(x.obj.faceDown || !x.obj.card.name)) return false;
  if (g.stolen && x.obj.owner === x.controller) return false;
  if (g.own && x.obj.owner !== w.controller) return false;
  if (g.mvp) {
    const odd = cmcOf(x.obj) % 2 === 1;
    const want = g.mvp === 'chosen' || g.mvp === 'notChosen' ? w.x11?.odd30 : g.mvp;
    if (!want || (want === 'odd') !== (g.mvp === 'notChosen' ? !odd : odd)) return false;
  }
  if (g.gt && !(g.gt === 'gt' ? power(x) > power(w) : power(x) < power(w))) return false;
  if (g.base) { const b = basePT(x); const p = g.base.p !== undefined && b.p === g.base.p; const t = g.base.t !== undefined && b.t === g.base.t; if (g.base.or ? !(p || t) : !(p && (g.base.t === undefined || t))) return false; }
  if (g.atk && !state.attacks.some((a) => a.attacker === x.obj.id && (g.atk === 'you' ? a.defender === w.controller : g.atk === 'ep' ? a.defender === w.enchantedPlayer : a.defender !== w.controller))) return false;
  if (g.fd && !x.obj.faceDown) return false;
  if (g.manaAb && !hasManaAb30(x)) return false;
  if (g.sh) {
    const h = w.attachedTo !== undefined ? findPerm(state, w.attachedTo) : undefined;
    if (!h) return false;
    if (g.sh === 'color' ? !colorsOf(h.obj).some((c) => colorsOf(x.obj).includes(c)) : !types30(h.obj).some((t) => castSpec16(x.obj, t))) return false;
  }
  return true;
}
export const any30 = (state: GameState, w: Permanent, x: Permanent, gs: G30[]): boolean => gs.some((g) => in30(state, w, x, g));

export const x30 = (script: CardScript, key: string, v: object): true => list27(script, key, v);
/** Le regole `key` in gioco, con il permanente che le dà. */
export const rules30 = <T>(state: GameState, key: string, player?: PlayerId): (readonly [Permanent, T])[] =>
  x11Perms(state, key, player).flatMap((w) => rules28<T>(w, key).map((r) => [w, r] as const));

// ————— regole a tempo —————

/** Una riga statica che vale per un po': la dà un emblema nascosto che poi sparisce. */
export const tempLine30 = (text: string, until: 'eot' | 'next'): Effect[] | undefined => (!/~|\bchosen\b|^Prevent all damage/.test(text) && grantOk19(text) ? [c9('temp30', { s: text, m: until === 'eot' ? 0 : 1 })] : undefined);
defineEffect<{ s: string; m: number }>({
  id: 'temp30',
  resolve: ({ state, player, e, source }) => {
    const card = tokenCard({ id: `temp30:${source.card.name}:${e.s}`, name: source.card.name, manaCost: '', cmc: 0, colors: source.card.colors, colorIdentity: [], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '', typeLine: 'Emblem', oracleText: `${e.s}.` } as unknown as Card);
    (state.emblems ??= []).push({ player, obj: { id: state.nextId++, card, owner: player, isCommander: false }, ...(e.m ? { nt30: player } : { eot23: true }) });
    log(state, `${source.card.name}: ${e.m ? 'fino al suo prossimo turno' : 'fino a fine turno'} vale "${e.s}".`, player);
    refreshAttachments(state);
    return true;
  },
});

/** Inizio del turno di `player`: finiscono le regole a tempo; si ricorda quando è stato il suo turno. */
export function startTurn30(state: GameState, player: PlayerId) {
  if (state.emblems?.some((e) => e.nt30 === player)) state.emblems = state.emblems.filter((e) => e.nt30 !== player);
  const s = st11(state);
  const t = (s.turns30 ??= {}) as Record<number, number[]>;
  t[player] = [state.turn, ...(t[player] ?? [])].slice(0, 2);
}
/** Il numero dell'ultimo turno già finito di `player`. */
export function lastTurn30(state: GameState, player: PlayerId): number {
  const t = (st11(state).turns30 as Record<number, number[]> | undefined)?.[player] ?? [];
  return (state.active === player ? t[1] : t[0]) ?? -1;
}
