/**
 * La regola delle leggende: chi controlla due o più permanenti leggendari con lo stesso nome ne tiene uno e gli altri
 * vanno al cimitero (non è un sacrificio). Qui si tiene da solo quello più "carico": comandante, poi aure ed
 * equipaggiamenti attaccati, segnalini, non pedina, e a parità l'ultimo arrivato.
 */

import { log, nm, removePermanent, typeLine } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { c9, defineEffect } from './registry.ts';

const nameOf = (o: CardObject): string => o.card.name.replace(/ \(pedina\)$/, '');
const textOf = (o: CardObject): string => (o.token ? o.card?.oracleText ?? '' : o.card.faces?.[0]?.oracleText ?? o.card.oracleText);

function spared(state: GameState, player: PlayerId, group: Permanent[]): (p: Permanent) => boolean {
  if (state.players[player].legendOff === state.turn) return () => true;
  const rules: ((p: Permanent) => boolean)[] = [];
  for (const x of state.battlefield) {
    const m = /"legend rule" doesn't apply(?: to (.+?) you control)?\./.exec(textOf(x.obj));
    if (!m) continue;
    if (/^If there are exactly two permanents named/m.test(textOf(x.obj))) {
      const same = state.battlefield.filter((y) => nameOf(y.obj) === nameOf(x.obj));
      if (same.length === 2) rules.push((p) => same.includes(p));
      continue;
    }
    if (!m[1]) { if (!/legend rule" doesn't apply to/.test(m[0])) return () => true; continue; }
    if (x.controller !== player) continue;
    const w = m[1];
    if (w === 'permanents') return () => true;
    rules.push((p) => {
      const tl = typeLine(p.obj);
      const tok = !!p.obj.isToken || !!p.obj.token;
      if (w === 'tokens') return tok;
      if (w === 'creature tokens') return tok && /\bCreature\b/.test(tl);
      if (w === 'creatures') return /\bCreature\b/.test(tl);
      return new RegExp(`\\b${w.replace(/s$/, '')}\\b`).test(tl);
    });
  }
  void group;
  return (p) => rules.some((r) => r(p));
}

const weight = (state: GameState, p: Permanent): number =>
  (p.obj.isCommander ? 1000 : 0) + state.battlefield.filter((x) => x.attachedTo === p.obj.id).length * 20
  + Math.min(9, (p.counters ?? 0) + (p.loyalty ?? 0)) * 2 + (p.obj.isToken || p.obj.token ? 0 : 1);

export function legendRule(state: GameState): void {
  const groups = new Map<string, Permanent[]>();
  for (const p of state.battlefield) {
    if (p.obj.faceDown || !p.obj.card || !/\bLegendary\b/.test(typeLine(p.obj))) continue;
    if ((p.obj.isToken || p.obj.token) && /isn't legendary if it's a token/.test(textOf(p.obj))) continue;
    // Spy Kit: ha anche i nomi di tutte le creature non leggendarie, quindi ne condivide con chiunque altro li abbia.
    const k = `${p.controller}|${p.obj.x11?.spy32 ? 'Spy Kit' : nameOf(p.obj)}`;
    const g = groups.get(k);
    if (g) g.push(p); else groups.set(k, [p]);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const ok = spared(state, g[0].controller, g);
    const under = g.filter((p) => !ok(p));
    if (under.length < 2) continue;
    const keep = under.reduce((a, b) => (weight(state, b) >= weight(state, a) ? b : a));
    for (const p of under) {
      if (p === keep) continue;
      log(state, `${nm(state, p.obj)} va al cimitero: ne resta una sola (regola delle leggende).`, p.controller);
      removePermanent(state, p, 'graveyard');
    }
  }
}

defineEffect({ id: 'legendOff30', resolve: ({ state, player }) => { state.players[player].legendOff = state.turn; return true; } });
export const legendOff = () => c9('legendOff30');
