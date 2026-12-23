/**
 * Ondata 31, area spells: i mattoni di w30-spellrest-lib.ts più quelli che mancavano.
 *
 * `TR(nome, riga, testa, …pezzi)` scrive l'effetto di una riga innescata o attivata: la riga che corrisponde a `riga` diventa
 * `testa` seguita dal programma. `bers(v, frase)` chiede un bersaglio e gli dà un nome.
 */
import { with31 } from '../abilities.ts';
import type { CardObject, Permanent } from '../types.ts';
import { creaturesOf, findPerm, permValue0 } from '../game.ts';
import { ids } from './w29-spells-run.ts';
import type { Run } from './w29-spells-run.ts';
import { RW, add, def, norm, run, next as next30 } from './w30-spellrest-lib.ts';
import type { Item, S } from './w30-spellrest-lib.ts';

export * from './w30-spellrest-lib.ts';
/** Come `next` di w30-spellrest-lib.ts, ma i passi si possono scrivere in breve (frasi, gruppi e numeri a parole). */
export const next = (r: Run, ...steps: S[]): void => next30(r, ...with31(() => steps.map((s) => norm({ tg: [], steps: [], i: 0, text: '' }, s))));
export type { Run };

/** Un numero calcolato in TypeScript. */
export const conta = (v: string, f: (r: Run) => number): S => run((r) => { r.c.n[v] = f(r); });
/** Un insieme calcolato in TypeScript. */
export const insieme = (v: string, f: (r: Run) => (Permanent | CardObject | number)[]): S => run((r) => { r.c.o[v] = f(r).map((x) => (typeof x === 'number' ? x : 'obj' in x ? x.obj.id : x.id)); });
/** Una condizione calcolata in TypeScript. */
export const se = (f: (r: Run) => boolean, t: Item[], e: Item[] = []): S[] => [run((r) => { r.c.n.se31 = f(r) ? 1 : 0; }), { op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'se31' }, op: '=', b: 1 }, t, ...(e.length && { e }) }];
/** Un bersaglio col nome `v` (permanente, carta o magia; per un giocatore il nome vale fra i giocatori). */
export const bers = (v: string, frase: string): Item[] => [`Choose ${frase}`, { op: 'fn30', da: /^(?:target )?(?:player|opponent)$/.test(frase.replace(/^target /, '')) ? '$p' : '$o', v, f: 'ancora:nome31' }];
/** Un bersaglio descritto coi campi di `Tgt` (w29-spells-run.ts), per le frasi che non si leggono. `target`: spell, permanent o player. */
export const bersT = (v: string, tgt31: S, target: string, good = false): S => ({ tgt31, target, good, v });
/** Il primo permanente di un insieme. */
export const perm1 = (r: Run, v: string): Permanent | undefined => findPerm(r.state, ids(r, v)[0] ?? -1);
export const cre = (r: Run, p: number = r.player): Permanent[] => creaturesOf(r.state, p);
/** Il valore, per chi deve rinunciarci (prima quelli che valgono meno). */
export const poco = (y: Permanent): number => 1000 - permValue0(y);

def('nome31', (r, s) => {
  r.c.o[s.v] = [...(r.c.o[s.da] ?? [])];
  r.c.p[s.v] = [...(r.c.p[s.da] ?? [])];
  if (r.c.n[`st:${s.da}`] !== undefined) r.c.n[`st:${s.v}`] = r.c.n[`st:${s.da}`];
});
/** La riga `riga` diventa `testa` + programma. */
export function TR(name: string, riga: RegExp, testa: string, ...items: Item[]): void {
  const p = add(name, {}, items, false);
  RW(name, [riga, `${testa} @P ${p.i}.`]);
}
