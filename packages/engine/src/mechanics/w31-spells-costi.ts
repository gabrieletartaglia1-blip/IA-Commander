/**
 * Ondata 31, spells: costi aggiuntivi, alternativi e di flashback scritti carta per carta.
 *
 * `COSTO(nome, riga, come, si può pagare?, …passi)`: la riga del costo è riconosciuta per nome; i passi si eseguono appena la
 * magia è lanciata (prima che si risolva, come le promesse di un dono) e possono fare domande. Quello che scelgono resta sulla
 * magia: `pagato` lo rimette fra le variabili del programma quando si risolve.
 */
import { cur29, with31 } from '../abilities.ts';
import { bag, cmcOf, log, pay } from '../game.ts';
import { askCards, cardVal } from './w30-spellrest-ops.ts';
import type { CardObject } from '../types.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { Run } from './w29-spells-run.ts';
import { COSTI31, SCONTI31 } from './w31-spells-ganci.ts';
import type { Come31, Ok31, Sconto31 } from './w31-spells-ganci.ts';
import type { Effect } from '../abilities.ts';
import { groupOn31 } from './registry.ts';
import { defineFirstLine } from './w31-reg-spellrest.ts';
import { RW, add, build, next, run } from './w30-spellrest-lib.ts';
import type { Item, S } from './w30-spellrest-lib.ts';

export function COSTO(name: string, re: RegExp, come: Come31, ok: Ok31, ...items: Item[]): void {
  const l = COSTI31.get(name) ?? [];
  const prog = add(`${name} (costo)`, {}, [...items, run((r) => { bag(r.source).pg31 = { o: r.c.o, n: r.c.n, s: r.c.s, lk: r.c.lk } as never; })], false);
  let eff: Effect[] | undefined;
  l.push({ re, come, ok, eff: () => (eff ??= with31(() => build(prog, ''))) });
  COSTI31.set(name, l);
  // La riga prende un nome suo, così nessuna lettura più vecchia la capisce a modo suo.
  const src = re.source.replace(/^\^/, '').replaceAll('~', '(?:[Tt]his spell|~)');
  RW(name, [new RegExp(re.source.startsWith('^') ? `^(?=${src})[^\\n]*$` : `^(?=[^\\n]*${src})[^\\n]*$`, 'm'), `@C ${l.length - 1}.`]);
}
/** Le scelte fatte pagando il costo tornano fra le variabili. */
export const pagato: S = run((r) => {
  const w = r.source.x11?.pg31 as { o: Record<string, number[]>; n: Record<string, number>; s: Record<string, string>; lk: Record<number, never> } | undefined;
  if (!w) return;
  const { o, n, s, lk } = structuredClone(w);
  r.c.o = { ...r.c.o, ...o }; r.c.n = { ...r.c.n, ...n }; r.c.s = { ...r.c.s, ...s }; r.c.lk = { ...lk, ...r.c.lk };
});
defineFirstLine((script, line, isSpell) => {
  if (!isSpell || !groupOn31('spellrest')) return false;
  const c = cur29();
  const l = c && (COSTI31.get(c.name) ?? COSTI31.get(c.faces?.[0]?.name ?? ''));
  if (!l) return false;
  const m = /^@C (\d+)\.?$/.exec(line);
  if (!m) return false;
  const i = Number(m[1]);
  const { come } = l[i];
  if (come === 'lampo') (script.x11 ??= {}).lampoC31 = true;
  if (come !== 'add' && come !== 'modi' && come !== 'lampo') {
    if ('fb' in come) { if (script.flashback) return false; script.flashback = come.fb; (script.x11 ??= {}).xfb31 = true; }
    else if ('fo' in come) { if (script.foretell) return false; script.foretell = come.fo; }
    else { if (script.alt10) return false; script.alt10 = { kind: 'alt', mana: come.alt, ...(come.cond && { cond: come.cond }) } as never; }
  }
  if (come === 'modi') script.escalate21 = '{0}';
  const f = (script.x11 ??= {});
  f.costo31 = `${f.costo31 ? `${f.costo31},` : ''}${i}`;
  return true;
});
/** Le righe di flashback con {X} solo nel costo di mana: lanciata così, X vale 0. */
export function FBX0(...names: string[]): void {
  defineFirstLine((script, line, isSpell) => {
    const c = cur29();
    const m = isSpell && c && names.includes(c.name) ? /^Flashback ((?:\{[WUBRG\d]+\})+)\.?$/.exec(line) : null;
    if (!m) return false;
    script.flashback = m[1];
    (script.x11 ??= {}).xfb31 = true;
    return true;
  });
}

/** Sconti e tasse scritti carta per carta: il valore più alto di un tuo comandante, il tuo turno, una carta che costa di più a chi la lancia. */
export const SCONTO = (name: string, re: RegExp, f: Sconto31, flashback?: string): void => {
  SCONTI31.set(name, f);
  defineFirstLine((script, line, isSpell) => {
    if (cur29()?.name !== name || !re.test(line) || !isSpell || (flashback && script.flashback)) return false;
    if (flashback) script.flashback = flashback;
    (script.x11 ??= {}).sconto31 = name;
    return true;
  });
};
/** Una X pagata in mana mentre si lancia (un costo alternativo con {X} che la carta non ha nel costo normale): `v` = X, `per` = quante {X}. */
export const pagaX = (v: string, per = 1): S[] => [run((r) => {
  let k = 0;
  while (k < 30 && planPayment(r.state, r.player, { generic: (k + 1) * per, pips: [] })) k++;
  r.c.n[v] = 0;
  if (k) next(r, { op: 'numopt', v, max: k, txt: `quanto vale X?${per > 1 ? ` (paghi ${per} mana per ogni punto)` : ''}`, ai: 'max' });
}), run((r) => {
  const n = (r.c.n[v] ?? 0) * per, plan = n > 0 ? planPayment(r.state, r.player, { generic: n, pips: [] }) : undefined;
  if (plan) { pay(r.state, r.player, plan); log(r.state, `${r.state.players[r.player].name} paga {${n}}.`, r.player); } else r.c.n[v] = 0;
})];
/** "You may pay {1}{G} any number of times": quante volte finisce in `v`; `vuole` = quante ne vuole l'IA. */
export const pagaVolte = (v: string, mana: string, vuole?: (r: Run) => number): S[] => [run((r) => {
  const c = parseCost(mana);
  const costo = (n: number) => ({ generic: c.generic * n, pips: Array.from({ length: n }, () => c.pips).flat() });
  let k = 0;
  while (k < 20 && planPayment(r.state, r.player, costo(k + 1))) k++;
  r.c.n[v] = 0;
  if (!k) return;
  const ai = Math.max(0, Math.min(k, vuole ? vuole(r) : k));
  next(r, { op: 'opt', v, options: Array.from({ length: k + 1 }, (_, i) => String(i)), ai, txt: `quante volte paghi ${mana}?` });
}), run((r) => {
  const n = Math.max(0, r.c.n[v] ?? 0), c = parseCost(mana);
  const plan = n ? planPayment(r.state, r.player, { generic: c.generic * n, pips: Array.from({ length: n }, () => c.pips).flat() }) : undefined;
  if (plan) { pay(r.state, r.player, plan); log(r.state, `${r.state.players[r.player].name} paga ${mana} ${n} volte.`, r.player); } else r.c.n[v] = 0;
})];
/** Carte da pagare con X a scelta: l'IA ne usa `quante`, le meno utili (o le più utili con `meglio`). */
export const paghiCarte = (v: string, da: 'hand' | 'gy', ok: (o: CardObject) => boolean, txt: string, quante: (r: Run, l: CardObject[]) => number, meglio = false): S => run((r) => {
  const q = r.state.players[r.player];
  const l = (da === 'hand' ? q.hand : q.graveyard).filter((o) => o !== r.source && ok(o)).sort((a, b) => (meglio ? cmcOf(b) - cmcOf(a) : cardVal(a) - cardVal(b)));
  const k = Math.max(0, Math.min(l.length, quante(r, l)));
  askCards(r, r.player, v, l, 0, l.length, (o) => (l.indexOf(o) < k ? 1000 - l.indexOf(o) : -1), txt);
});
