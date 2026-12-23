/**
 * Ondata 30, area "statics": capitoli delle Saghe e testi unici.
 *
 * - i capitoli di più frasi si leggono con il compilatore delle magie (`compile`): in un capitolo non c'è un evento
 *   a cui i pronomi possano riferirsi, quindi vale quello che vale per una stregoneria;
 * - `P30` è una tabella di programmi `pg29` scritti a mano per testi unici.
 */
import { cur29 } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { defineWhole, quiet29 } from './w30-reg-statics.ts';
import { HOOKS30 } from './registry.ts';
import { cap30, tempLine30 } from './w30-statics-lib.ts';

const saga = () => /\bSaga\b/.test(cur29()?.typeLine ?? '');
defineWhole((s): Effect[] | undefined => {
  const c = cur29();
  if (!c || /\b(?:Instant|Sorcery)\b/.test(c.typeLine)) return undefined;
  // Fuori dalle Saghe "it" e "that player" possono essere quelli dell'evento: si leggono solo testi senza rimandi.
  if (!saga() && /\b(?:[Ii]t|[Ii]ts|[Tt]hat player|[Tt]hey|them|[Tt]heir|[Tt]hat (?:creature|permanent|card|spell)|this way|that much|that many|those|X)\b/.test(s)) return undefined;
  return quiet29(() => HOOKS30.compile?.(s, !saga()));
});
/** "Until your next turn, STATICA" e "STATICA until your next turn"; "Until end of turn, whenever …". */
defineWhole((s): Effect[] | undefined => {
  const t = s.trim().replace(/\.$/, '');
  if (/\. (?=[A-Z])/.test(t.replace(/"[^"]*"/g, ''))) return undefined;
  const m = /^(Until your next turn|Until end of turn), (.+)$/.exec(t);
  if (m && !/ until /.test(m[2].replace(/^whenever [^,]+, /, ''))) return tempLine30(cap30(m[2]), m[1] === 'Until end of turn' ? 'eot' : 'next');
  if (m && /^whenever/.test(m[2])) return tempLine30(cap30(m[2]), m[1] === 'Until end of turn' ? 'eot' : 'next');
  const q = /^(.+?) until your next turn$/.exec(t);
  if (q && !/\b(?:target|gains? control|goad|~)\b/i.test(q[1])) return tempLine30(cap30(q[1]), 'next');
  const f = /^If (.+?) would deal damage to (.+?) this turn, (it deals .+)$/.exec(t);
  return f ? tempLine30(`If ${f[1]} would deal damage to ${f[2]}, ${f[3]}`, 'eot') : undefined;
});
