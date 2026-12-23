/**
 * Ondata 30, gruppo activated: abilità attivate e di planeswalker. Qui c'è il ponte verso l'interprete delle magie
 * (w29-spells.ts): il testo di un'abilità attivata non ha un evento a cui riferirsi, quindi si legge come una magia.
 */
import type { Card } from '@iac/cards';
import { cur29, normalizeText } from '../abilities.ts';
import { defineWhole, quiet29 } from './w30-reg-activated.ts';
import { compile30 } from './w30-activated-pg.ts';
import './w30-activated-mod.ts';
import './w30-activated-cards.ts';
import './w30-activated-cards2.ts';
import './w30-activated-cards3.ts';
import './w30-activated-zone.ts';
import { REWRITTEN30 } from './w30-activated-costs.ts';

const BODIES = new WeakMap<Card, Set<string>>();
/** I testi dopo il costo di ogni abilità attivata della carta (e i modi di quelle modali), senza le restrizioni in coda. */
export function bodies30(c: Card): Set<string> {
  let v = BODIES.get(c);
  if (!v) {
    v = new Set();
    for (const f of [c, ...(c.faces ?? [])]) {
      let act = false;
      for (const l of normalizeText(c, f.oracleText, f.name).flatMap((x) => x.split('\n'))) {
        const m = /^(?:[^:"]|"[^"]*")*?: (.+)$/s.exec(l);
        if (/^(?:•|\d+(?:—\d+)? \|)/.test(l)) { if (act) v.add(tidy(l.replace(/^(?:•|\d+(?:—\d+)? \|) ?/, ''))); continue; }
        // Un innesco di un passo del turno non ha un oggetto dell'evento.
        { const w = /^At the beginning of (?:combat on your turn|your [a-z ]+|the end step), (?!if )(.+)$/i.exec(l); if (w && !/that player/.test(w[1])) v.add(tidy(w[1].charAt(0).toUpperCase() + w[1].slice(1))); }
        act = !!m && !/^(?:When|Whenever|At) /.test(l);
        if (act) v.add(tidy(m![1]));
      }
    }
    BODIES.set(c, v);
  }
  return v;
}
const tidy = (s: string) => s.replace(/(?:\. |^)(?:Activate|You may activate|Any player may activate|Only your opponents may activate|X can't be 0|This ability costs|Spend only)\b.*$/, '').replace(/\.$/, '').trim();
export const isBody30 = (s: string): boolean => { const c = cur29(); return !!c && (bodies30(c).has(tidy(s)) || [...REWRITTEN30].some((r) => tidy(r) === tidy(s))); };

defineWhole((s) => (isBody30(s) ? quiet29(() => compile30(s)) : undefined));
