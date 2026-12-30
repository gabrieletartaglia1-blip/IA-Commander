/** Di quali colori ha bisogno un giocatore dell'IA: serve per giocare e cercare le terre giuste, soprattutto nei mazzi con tanti colori. */
import type { Card, Color } from '@iac/cards';
import { scriptFor } from './abilities.ts';
import { fixColors } from './decks.ts';
import type { GameState, PlayerId } from './types.ts';

export interface ColorNeed {
  /** Fonti di mana in campo. */
  sources: number;
  /** Quanto vale una fonte in più di quel colore: tanto se lo chiedono le carte in mano o il comandante e in campo manca. */
  worth: Record<Color, number>;
}

export function colorNeed(state: GameState, me: PlayerId): ColorNeed {
  const p = state.players[me];
  const have: Record<string, number> = {};
  let sources = 0;
  for (const x of state.battlefield) {
    if (x.controller !== me || x.obj.token || !scriptFor(x.obj.card).manaAbilities.length) continue;
    sources++;
    for (const c of fixColors(x.obj.card, p.colorIdentity)) have[c] = (have[c] ?? 0) + 1;
  }
  const need: Record<string, number> = {};
  for (const o of [...p.hand, ...p.commandZone]) {
    // Pesano di più le carte che si potranno lanciare presto.
    const w = o.card.cmc <= sources + 2 ? 1 : 0.4;
    for (const m of o.card.manaCost.match(/\{([WUBRG])\}/g) ?? []) need[m[1]] = (need[m[1]] ?? 0) + w;
  }
  const worth = {} as Record<Color, number>;
  for (const c of ['W', 'U', 'B', 'R', 'G'] as Color[]) worth[c] = (Math.min(3, need[c] ?? 0) / (1 + 2 * (have[c] ?? 0))) * 1.5;
  return { sources, worth };
}

/** Quanto serve una terra per i suoi colori; anche un colore che nessuna carta in mano chiede vale un po', se manca del tutto. */
export function landWorth(card: Card, identity: Color[], need: ColorNeed): number {
  const cols = fixColors(card, identity);
  return cols.reduce((v, c) => v + need.worth[c], cols.length * 0.4);
}

/** Il colore che serve di più adesso, tra quelli dati. */
export function neededColor(state: GameState, me: PlayerId, among: readonly Color[]): Color | undefined {
  const { worth } = colorNeed(state, me);
  return [...among].sort((a, b) => worth[b] - worth[a])[0];
}
