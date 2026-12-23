/** Ondata 31, spells: magie modali con un numero di modi che dipende da una condizione, o con ripetizioni. */
import { cond18 } from '../abilities.ts';
import type { CardScript } from '../abilities.ts';
import { defineCleared30, defineMano30, groupOn31 } from './registry.ts';
import { defineCard } from './w31-reg-spellrest.ts';
import { BYNAME } from './w30-spellrest-lib.ts';

const NOMI = new Set<string>();
/** "Choose one. If C, choose any number / one or more instead." */
export function DUE(name: string): void { NOMI.add(name); defineCleared30(name); if (!BYNAME.has(name)) defineMano30(name); }
/** Il testo con i modi scritti a programma (`PM`) al loro posto: dentro un'altra regola di carta non verrebbero sostituiti. */
const con = (card: Parameters<Parameters<typeof defineCard>[0]>[0], k: string, t: string) => {
  let i = 0;
  const out = t.split('\n').map((l) => { if (!l.startsWith('•')) return l; i++; const p = BYNAME.get(card.name)?.find((x) => x.o.mode === i); return p ? `• @P ${p.i}` : l; }).join('\n');
  return { ...card, id: `${card.id}:${k}`, oracleText: out };
};
defineCard((card, read) => {
  if (!groupOn31('spellrest') || !NOMI.has(card.name) || card.id.includes(':due')) return undefined;
  const m = /^((?:[^\n]*\n)?)(?:[A-Z][a-z0-9 ]+ — )?Choose one\. If (.+?), choose (?:any number|one or more) instead\.\n((?:•[^\n]+\n?)+)$/.exec(card.oracleText);
  const c = m && (/^this spell was kicked$/.test(m[2]) ? 'kicked' : cond18(m[2].replace(/ as you cast this spell$/, '')));
  if (!m || !c) return undefined;
  const a = read(con(card, 'due1', `${m[1]}Choose one —\n${m[3]}`)), b = read(con(card, 'due2', `${m[1]}Choose one or more —\n${m[3]}`));
  if (a.unsupported.length || b.unsupported.length || !a.modeChoices || !b.modeChoices) return a.unsupported.length ? a : b;
  return { ...a, modeChoices: [...a.modeChoices, ...b.modeChoices.filter((x) => x.length > 1)], modesBoth21: c } as CardScript;
});
/** "Choose five" e "Choose up to four" con ripetizioni. */
const RIP: Record<string, [min: number, max: number]> = { 'Unite the Coalition': [5, 5], 'Moment of Reckoning': [1, 4] };
defineCard((card, read) => {
  const k = RIP[card.name];
  if (!groupOn31('spellrest') || !k || card.id.includes(':rip31')) return undefined;
  const s = read(con(card, 'rip31', card.oracleText.replace(/Choose (?:five|up to four)\. You may choose the same mode more than once\./, 'Choose two. You may choose the same mode more than once.')));
  if (s.unsupported.length || !s.modes) return s;
  const out: number[][] = [];
  const rec = (from: number, acc: number[]) => { if (acc.length >= k[0]) out.push(acc); if (acc.length < k[1]) for (let i = from; i < s.modes!.length; i++) rec(i, [...acc, i]); };
  rec(0, []);
  return { ...s, modeChoices: out } as CardScript;
});
for (const n of Object.keys(RIP)) { defineCleared30(n); defineMano30(n); }
/** Tiered con programmi: un solo modo, col suo costo in più. */
defineCard((card, read) => {
  if (!groupOn31('spellrest') || card.name !== "Tifa's Limit Break" || card.id.includes(':tier31')) return undefined;
  const costi = [...card.oracleText.matchAll(/^• [^—\n]+ — ((?:\{[^}]+\})+) — /gm)].map((m) => m[1]);
  const s = read(con(card, 'tier31', card.oracleText.replace(/^Tiered[^\n]*/, 'Choose one —').replace(/^• [^—\n]+ — (?:\{[^}]+\})+ — /gm, '• ')));
  return s.modes?.length === costi.length ? ({ ...s, modeCosts: costi } as CardScript) : undefined;
});
