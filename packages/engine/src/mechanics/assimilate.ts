/**
 * Assimilare (Star Trek): "Put it onto the battlefield under your control with a +1/+1 counter.
 * It's a Borg artifact creature and loses all other creature types."
 *
 * Il cambio di tipo usa il retro dell'oggetto (`front`), come Tesoro (become.ts): lasciando il campo la carta torna com'era.
 * Le creature assimilate da un permanente restano in `bag(perm).asm25` ("the Borg assimilated with ~").
 */
import { type Card, frontTypeLine } from '@iac/cards';
import { alivePlayers, bag, bestFirst, enterWithCounters25, exiledWith25, findPerm, isCreature, log, nm, opponents, pickCards11, refreshAttachments, shuffle16, tPerm10 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { flickerPerm } from './blink.ts';
import { takeControl } from './control.ts';
import { addPlusCounters } from './counters.ts';
import { c9, defineEffect, defineSentence } from './registry.ts';

const isCreatureCard = (o: CardObject) => /\bCreature\b/.test(frontTypeLine(o.card));

/** "Borg artifact creature" che perde gli altri tipi di creatura (tiene supertipi, altri tipi di carta e sottotipi non di creatura). */
function borgTypeLine(t: string): string {
  const [left, right = ''] = t.split(' — ');
  const words = left.split(' ').filter(Boolean);
  const sup = words.filter((w) => ['Legendary', 'Snow', 'World', 'Basic'].includes(w));
  const types = words.filter((w) => !sup.includes(w) && w !== 'Artifact' && w !== 'Creature' && w !== 'Kindred' && w !== 'Tribal');
  // I sottotipi delle altre parti (Equipaggiamento, Aura…) restano solo se la carta aveva altri tipi oltre a creatura.
  const keepSub = types.length ? right.split(' ').filter((w) => w && /^(?:Equipment|Vehicle|Aura|Saga|Shrine|Cartouche|Background|Class|Case|Room|Role)$/.test(w)) : [];
  return `${[...sup, ...types, 'Artifact', 'Creature'].join(' ')} — ${['Borg', ...keepSub].join(' ')}`;
}

function becomeBorg(o: CardObject) {
  const c = o.card;
  const tl = borgTypeLine(frontTypeLine(c));
  const card: Card = { ...c, id: `${c.id}-asm25`, typeLine: tl, ...(c.faces && { faces: [{ ...c.faces[0], typeLine: tl }, ...c.faces.slice(1)] }) };
  if (!o.front) o.front = c;
  o.card = card;
}

/** Toglie la carta dalla sua zona (esilio, cimitero, grimorio). */
function takeOut(state: GameState, o: CardObject): boolean {
  for (const q of state.players) for (const z of [q.exile, q.graveyard, q.library]) {
    const i = z.indexOf(o);
    if (i >= 0) {
      z.splice(i, 1);
      return true;
    }
  }
  return false;
}

function remember(state: GameState, source: CardObject | undefined, x: Permanent) {
  const s = source ? findPerm(state, source.id) : undefined;
  if (s) ((bag(s).asm25 ??= []) as number[]).push(x.obj.id);
}

/** Assimila una carta di creatura da una zona qualsiasi. */
export function assimilateCard(state: GameState, player: PlayerId, o: CardObject, source?: CardObject): Permanent | undefined {
  if (!isCreatureCard(o) || !takeOut(state, o)) return undefined;
  becomeBorg(o);
  const x = enterWithCounters25(state, o, player, 1);
  log(state, `${state.players[player].name} assimila ${o.front?.name ?? o.card.name}.`, player);
  remember(state, source, x);
  refreshAttachments(state);
  return x;
}

/** Assimila una creatura già sul campo: ne prende il controllo, +1/+1 e diventa Borg. */
export function assimilatePerm(state: GameState, player: PlayerId, x: Permanent, source?: CardObject) {
  if (x.controller !== player) takeControl(state, player, x);
  addPlusCounters(state, x, 1);
  becomeBorg(x.obj);
  log(state, `${nm(state, x.obj)} è assimilata.`, player);
  remember(state, source, x);
  refreshAttachments(state);
}

/** Sceglie una carta di creatura fra `cards` (umano: scelta; IA: la più costosa) e la assimila. */
function choose(state: GameState, player: PlayerId, source: CardObject, why: string, cards: CardObject[], text: string): CardObject | undefined | 'asked' {
  const cs = bestFirst(cards.filter(isCreatureCard));
  if (!cs.length) return undefined;
  if (cs.length === 1 || !state.players[player].isHuman) return cs[0];
  pickCards11(state, player, source, why, cs, text, 1, 1, [0]);
  return 'asked';
}

const byId = (state: GameState, id: number) => state.players.flatMap((q) => [...q.exile, ...q.graveyard, ...q.library]).find((o) => o.id === id);

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Assimilate (?:a|one) creature card exiled with (?:it|~)$/.test(s)) return [c9('asmExW25')];
  if ((m = /^Assimilate target creature card from (an opponent's|a) graveyard$/.exec(s))) return [c9('asmGy25', { s: m[1] === 'a' ? 'any' : 'opp' })];
  if ((m = /^Assimilate target ((?:nonartifact |non-Borg )?creature(?: an opponent controls)?)$/.exec(s))) return [c9('asmBf25', { target: m[1] as never })];
  if (/^Exile the Borg assimilated with ~, then return (?:it|them) to the battlefield under (?:its|their) owner's control$/.test(s)) return [c9('asmBack25')];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Effetti
// ---------------------------------------------------------------------------------------------

/** "Assimilate a creature card exiled with ~". */
defineEffect({
  id: 'asmExW25',
  resolve: ({ state, player, source }) => {
    const perm = findPerm(state, source.id);
    if (!perm) return true;
    const c = choose(state, player, source, 'asmExW25', exiledWith25(state, perm), `${source.card.name}: quale carta esiliata assimili?`);
    if (c && c !== 'asked') assimilateCard(state, player, c, source);
    return true;
  },
  pick: ({ state, player, src: source, picks, ids }) => {
    const o = picks.length ? byId(state, ids[picks[0]]) : undefined;
    if (o) assimilateCard(state, player, o, source);
    return true;
  },
});

/** "Assimilate target creature card from a/an opponent's graveyard" (s = any|opp). */
defineEffect<{ s?: string }>({
  id: 'asmGy25',
  resolve: ({ state, player, source, e }) => {
    const from = e.s === 'opp' ? opponents(state, player) : alivePlayers(state);
    const c = choose(state, player, source, 'asmGy25', from.flatMap((q) => q.graveyard), `${source.card.name}: quale creatura assimili dal cimitero?`);
    if (c && c !== 'asked') assimilateCard(state, player, c, source);
    return true;
  },
  pick: ({ state, player, src: source, picks, ids }) => {
    const o = picks.length ? byId(state, ids[picks[0]]) : undefined;
    if (o) assimilateCard(state, player, o, source);
    return true;
  },
});

/** "Assimilate target creature an opponent controls". */
defineEffect({
  id: 'asmBf25',
  resolve: ({ state, player, source, target }) => {
    const x = tPerm10(state, target);
    if (x && isCreature(x.obj)) assimilatePerm(state, player, x, source);
    return true;
  },
});

/** "Exile the Borg assimilated with ~, then return it to the battlefield under its owner's control". */
defineEffect({
  id: 'asmBack25',
  resolve: ({ state, player, source }) => {
    const perm = findPerm(state, source.id);
    const ids = (perm?.x11?.asm25 ?? []) as number[];
    for (const id of ids) {
      const x = findPerm(state, id);
      if (x) flickerPerm(state, player, x);
    }
    if (perm) delete bag(perm).asm25;
    return true;
  },
});

/**
 * "Target opponent exiles cards from the top of their library until they exile a creature card. Assimilate that card.
 * They put the rest on the bottom in a random order" (The Borg Queen); m:1 = ogni avversario rivela e ne assimili una (Gift of Perfection).
 */
defineEffect<{ m?: number }>({
  id: 'asmDig25',
  resolve: ({ state, player, source, target, e }) => {
    const who = e.m ? opponents(state, player) : target?.kind === 'player' && !state.players[target.id].lost ? [state.players[target.id]] : [];
    const found: CardObject[] = [];
    const rest = new Map<PlayerId, CardObject[]>();
    for (const q of who) {
      const out: CardObject[] = [];
      while (q.library.length) {
        const o = q.library.shift()!;
        if (isCreatureCard(o)) {
          found.push(o);
          q.library.unshift(o);
          break;
        }
        out.push(o);
      }
      if (out.length) log(state, `${q.name} ${e.m ? 'rivela' : 'esilia'} ${out.map((o) => o.card.name).join(', ')}.`, player, e.m ? out : []);
      rest.set(q.id, out);
    }
    const bottom = (q: PlayerId, extra: CardObject[]) => {
      const cs = [...(rest.get(q) ?? []), ...extra];
      shuffle16(state, cs);
      state.players[q].library.push(...cs);
    };
    if (found.length <= 1 || !state.players[player].isHuman) {
      const best = bestFirst(found)[0];
      if (best) assimilateCard(state, player, best, source);
      for (const q of who) {
        const others = found.filter((o) => o !== best && q.library.includes(o));
        for (const o of others) q.library.splice(q.library.indexOf(o), 1);
        bottom(q.id, others);
      }
      return true;
    }
    for (const q of who) bottom(q.id, []);
    bag(source).asmDig25 = found.map((o) => o.id);
    pickCards11(state, player, source, 'asmDig25', found, `${source.card.name}: quale creatura assimili?`, 1, 1, [found.indexOf(bestFirst(found)[0])]);
    return true;
  },
  pick: ({ state, player, src: source, picks, ids }) => {
    const chosen = picks.length ? ids[picks[0]] : undefined;
    for (const id of ids) {
      const o = byId(state, id);
      if (!o) continue;
      if (id === chosen) {
        assimilateCard(state, player, o, source);
        continue;
      }
      // Le altre creature rivelate vanno in fondo al grimorio del loro proprietario.
      const lib = state.players[o.owner].library;
      const i = lib.indexOf(o);
      if (i >= 0) lib.push(...lib.splice(i, 1));
    }
    if (source) delete bag(source).asmDig25;
    return true;
  },
});
