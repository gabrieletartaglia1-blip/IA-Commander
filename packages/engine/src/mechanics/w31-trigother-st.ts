/** Ondata 31, inneschi su altri eventi: le righe statiche delle stesse carte. */
import type { Keyword } from '../abilities.ts';
import { castSpec16, isCreature, isLand, log } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { cur29, scriptFor, sub16 } from '../abilities.ts';
import { allCtr29 } from './w29-triggers-text.ts';
import { grp30, rules30, x30 } from './w30-statics-lib.ts';
import { defineFirstLine } from './w31-reg-trigother.ts';

/** `{ sp, ctr, min }`: le tue creature di quel tipo, con almeno `min` segnalini, hanno queste parole chiave o +p/+t. */
interface Anth { sp?: string; ctr?: string; min?: number; kws?: Keyword[]; p?: number; t?: number }
export function anth31(s: GameState, w: Permanent, f: object, add: (id: number, b: { power: number; toughness: number; keywords: Keyword[] }) => void) {
  const j = (f as { anth31?: string }).anth31;
  for (const r of j ? (JSON.parse(j) as Anth[]) : []) {
    for (const x of s.battlefield) if (x.controller === w.controller && castSpec16(x.obj, r.sp ?? 'creature') && (allCtr29(x).filter(([k]) => !r.ctr || k === r.ctr).reduce((n, [, v]) => n + v, 0) >= (r.min ?? 0))) add(x.obj.id, { power: r.p ?? 0, toughness: r.t ?? 0, keywords: r.kws ?? [] });
  }
}
/** "Land cards in your graveyard have dredge 2". */
export const dredgeTerre31 = (s: GameState, p: PlayerId, o: CardObject): number | undefined => (isLand(o) && rules30(s, 'dredge31', p).length ? 2 : undefined);
/** "If a player would begin an extra turn, that player skips that turn instead". */
export function noExtra31(s: GameState, p: PlayerId): boolean { const [w] = rules30(s, 'noExtra31'); if (w) log(s, `${s.players[p].name} salta il turno extra (${w[0].obj.card.name}).`, p); return !!w; }
/** Il ninjutsu stampato, o quello dato da un permanente ("each creature card in your hand has ninjutsu"). */
export const nin31 = (s: GameState, o: CardObject): string | undefined => scriptFor(o.card).ninjutsu ?? (isCreature(o) && s.players[o.owner].hand.includes(o) ? rules30<{ m: string }>(s, 'nin31', o.owner)[0]?.[1].m : undefined);

/** Un permanente sta per finire nel cimitero: va invece in esilio ("If a Warlock you control would die…", Ugin's Nexus col suo turno extra). */
export function muoreEsilio31(s: GameState, x: Permanent): boolean {
  if (x.obj.card.name === "Ugin's Nexus") { (s.extraTurns ??= []).unshift(x.controller); log(s, `Ugin's Nexus va in esilio e ${s.players[x.controller].name} giocherà un turno extra.`, x.controller); return true; }
  return muore(s, x);
}
const muore = (s: GameState, x: Permanent): boolean => rules30<{ sp: string }>(s, 'dieEx31', x.controller).some(([, r]) => castSpec16(x.obj, r.sp));

const FISSE: Record<string, (script: never) => boolean> = {
  'Land cards in your graveyard have dredge 2': (s) => x30(s, 'dredge31', {}),
  'Each creature card in your hand has ninjutsu {2}{U}{B}': (s) => x30(s, 'nin31', { m: '{2}{U}{B}' }),
  'If a Warlock you control would die, exile it instead': (s) => x30(s, 'dieEx31', { sp: 'Warlock creature' }),
  'If a player would begin an extra turn, that player skips that turn instead': (s) => x30(s, 'noExtra31', {}),
  'While voting, you may vote an additional time': (s) => x30(s, 'vote31', {}),
  'While voting, you get an additional vote': (s) => x30(s, 'vote31', {}),
  'Creatures you control with three or more +1/+1 counters on them have haste': (s) => x30(s, 'anth31', { ctr: '+1/+1', min: 3, kws: ['haste'] }),
  "Each creature with one or more counters on it can't attack you or planeswalkers you control unless its controller pays {X}, where X is the number of counters on that creature": (s) => { const w = grp30('Creatures'); return !!w && x30(s, 'tax30', { w, act: 'attack', me: 'both', mana: '{1}', tot31: true }); },
};
import { ENTRA31 } from './w31-trigother-lib.ts';
defineFirstLine((script, line, isSpell) => {
  const l31 = line.replace(/\.$/, '');
  const fo = /^Fortify ((?:\{[^}]+\})+)$/.exec(l31);
  if (fo && !isSpell) { const a = sub16(`${fo[1]}: Fortifica31. Activate only as a sorcery.`, false)?.activated; if (!a?.length) return false; script.activated.push(...a.map((x) => ({ ...x, text: line }))); return true; }
  if (!isSpell && ENTRA31.has(l31)) return x30(script, 'entra31', { k: l31 });
  const f = Object.hasOwn(FISSE, line.replace(/\.$/, '')) ? FISSE[line.replace(/\.$/, '')] : undefined; return !isSpell && !!cur29() && !!f && f(script as never); });
