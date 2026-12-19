/**
 * Pedine: come si creano (creature, Tesori, Cibi, Indizi, copie) e quante.
 *
 * Ogni funzione che crea pedine applica da sola i raddoppi, così nessun effetto se ne può
 * dimenticare:
 * - "If an effect would create one or more tokens …, twice that many" (Doubling Season,
 *   Parallel Lives, Anointed Procession…) vale per tutte le pedine;
 * - "If one or more creature tokens would be created …, three times that many" (Ojer Taq)
 *   vale solo per le pedine creatura.
 * Per questo restituiscono sempre un elenco: tutte le pedine create.
 */
import type { Card, Color } from '@iac/cards';
import type { Keyword } from '../abilities.ts';
import { scriptFor } from '../abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { addTemp, askOpt10, bag, enterBattlefield, findPerm, isCreature, log, manufactor11, rng, saveRng, w9Perms, W9OF } from '../game.ts';
import { NUM_RE, NUMW, X_N, num } from '../text.ts';
import { addPlusCounters } from './counters.ts';
import { c9, defineEffect, defineSentence } from './registry.ts';

/** Quante pedine si creano davvero per ognuna richiesta. */
export function tokenMultiplier(state: GameState, player: PlayerId, creature = true): number {
  const doublers = state.battlefield.filter((x) => x.controller === player && !x.obj.token && scriptFor(x.obj.card).statics.doubleTokens).length;
  const creatureMult = creature ? w9Perms(state, player, (f) => f.creatureTokenMult).reduce((m, w) => m * W9OF(w)!.creatureTokenMult!, 1) : 1;
  return 2 ** doublers * creatureMult;
}

const TOKEN_CARDS = new Map<string, Card>();
/** Una carta-pedina per testo (così l'analisi del testo resta in cache). */
export function tokenCard(c: Card): Card {
  const hit = TOKEN_CARDS.get(c.id);
  if (hit) return hit;
  TOKEN_CARDS.set(c.id, c);
  return c;
}

/** Una sola pedina creatura (o artefatto, con `artifact`), senza raddoppi. */
function oneToken(state: GameState, player: PlayerId, name: string, pw: number, tg: number, colors: Color[], keywords: Keyword[], text?: string, artifact?: string): Permanent {
  const card: Card = {
    id: `token-${name}`,
    name: `${name} (pedina)`,
    manaCost: '',
    cmc: 0,
    typeLine: `Token Creature — ${name}`,
    oracleText: '',
    colors,
    colorIdentity: colors,
    keywords: [],
    layout: 'token',
    legality: 'legal',
    firstReleased: '',
    power: String(pw),
    toughness: String(tg),
  };
  let perm: Permanent;
  if (text) {
    // Pedina con abilità: una carta vera (le abilità si leggono dal testo).
    card.oracleText = [keywords.join(', '), text].filter(Boolean).join('\n');
    card.id = `token-${name}-${text}`;
    perm = enterBattlefield(state, { id: state.nextId++, card: tokenCard(card), owner: player, isCommander: false, isToken: true }, player);
  } else {
    const obj: CardObject = { id: state.nextId++, card, owner: player, isCommander: false, token: { power: pw, toughness: tg, colors, keywords } };
    perm = enterBattlefield(state, obj, player);
  }
  if (artifact) bag(perm.obj).tl = `Token Artifact — ${artifact}`;
  return perm;
}

/**
 * Crea `n` pedine creatura (con i raddoppi). `artifact` = è invece una pedina artefatto
 * di quel tipo (Blood, Incubator, Map…), che non conta per i raddoppi delle sole creature.
 */
export function makeToken(state: GameState, player: PlayerId, name: string, pw: number, tg: number, colors: Color[], keywords: Keyword[] = [], text?: string, opts: { n?: number; artifact?: string } = {}): Permanent[] {
  const k = (opts.n ?? 1) * tokenMultiplier(state, player, !opts.artifact);
  const out: Permanent[] = [];
  for (let i = 0; i < k; i++) out.push(oneToken(state, player, name, pw, tg, colors, keywords, text, opts.artifact));
  return out;
}

/** Crea `n` pedine copia di `of` (con i raddoppi); `pt` = forza e costituzione fisse. */
export function tokenCopy(state: GameState, player: PlayerId, of: CardObject, pt?: { power: number; toughness: number }, n = 1): Permanent[] {
  const card = of.front ?? of.card;
  const k = n * tokenMultiplier(state, player, /\bCreature\b/.test(card.typeLine));
  const out: Permanent[] = [];
  for (let i = 0; i < k; i++) {
    const copy: CardObject = { id: state.nextId++, card, owner: player, isCommander: false, isToken: true, ...(of.image && { image: of.image }) };
    const perm = enterBattlefield(state, copy, player);
    if (pt) perm.dyn = { power: pt.power, toughness: pt.toughness };
    out.push(perm);
  }
  return out;
}

/** Crea `n` pedine che sono copie esatte di una carta (con i raddoppi). */
export function cardTokens(state: GameState, player: PlayerId, card: Card, n = 1): Permanent[] {
  const k = n * tokenMultiplier(state, player, /\bCreature\b/.test(card.typeLine));
  const out: Permanent[] = [];
  for (let i = 0; i < k; i++) out.push(enterBattlefield(state, { id: state.nextId++, card, owner: player, isCommander: false, isToken: true }, player));
  return out;
}

const ARTIFACT_TOKENS: Record<'Food' | 'Clue' | 'Treasure', { name: string; text: string; id: string }> = {
  Food: { id: 'token-Food', name: 'Cibo (pedina)', text: '{2}, {T}, Sacrifice this artifact: You gain 3 life.' },
  Clue: { id: 'token-Clue', name: 'Indizio (pedina)', text: '{2}, Sacrifice this artifact: Draw a card.' },
  Treasure: { id: 'token-treasure', name: 'Tesoro (pedina)', text: '{T}, Sacrifice this artifact: Add one mana of any color.' },
};

function oneArtifact(state: GameState, player: PlayerId, kind: 'Food' | 'Clue' | 'Treasure'): Permanent {
  const t = ARTIFACT_TOKENS[kind];
  const card: Card = {
    id: t.id,
    name: t.name,
    manaCost: '',
    cmc: 0,
    typeLine: `Token Artifact — ${kind}`,
    oracleText: t.text,
    colors: [],
    colorIdentity: [],
    keywords: [],
    layout: 'token',
    legality: 'legal',
    firstReleased: '',
  };
  return enterBattlefield(state, { id: state.nextId++, card, owner: player, isCommander: false, isToken: true }, player);
}

/**
 * Crea `n` Cibi, Indizi o Tesori (con i raddoppi e con Academy Manufactor, che li sostituisce
 * con uno di ciascuno). `noRepl` = una sola pedina, senza raddoppi né sostituzioni.
 */
export function createArtifactToken(state: GameState, player: PlayerId, kind: 'Food' | 'Clue' | 'Treasure', noRepl = false, n = 1): Permanent[] {
  if (noRepl) return [oneArtifact(state, player, kind)];
  const k = n * tokenMultiplier(state, player, false);
  const out: Permanent[] = [];
  for (let i = 0; i < k; i++) {
    const mark = state.nextId;
    if (manufactor11(state, player)) out.push(...state.battlefield.filter((x) => x.obj.id >= mark));
    else out.push(oneArtifact(state, player, kind));
  }
  return out;
}

/** Crea `n` Tesori (vedi createArtifactToken). */
export function createTreasure(state: GameState, player: PlayerId, noRepl = false, n = 1): Permanent[] {
  return createArtifactToken(state, player, 'Treasure', noRepl, n);
}

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if (/^Create that many Treasure tokens$/i.test(s)) return [c9('treasureThatMuch')];
  if ((m = /^Create (a|two|three) Blood tokens?$/.exec(s))) return [c9('blood15', { n: num(m[1]) })];
  if ((m = new RegExp(`^Create ${NUM_RE} tapped Treasure tokens?$`).exec(s))) return [c9('tapTreasure18', { n: num(m[1]) })];
  if ((m = new RegExp(`^Incubate ${NUMW}$`).exec(s))) return [c9('incubate14', { n: m[1] === 'X' ? X_N : num(m[1]) })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Effetti
// ---------------------------------------------------------------------------------------------

const treasures = (n: number) => (n === 1 ? 'un Tesoro' : `${n} Tesori`);

/** "Roll a d20. You create a number of Treasure tokens equal to the result". */
defineEffect({
  id: 'd20Treasure',
  resolve: ({ state, player }) => {
    const r = rng(state);
    const roll = 1 + Math.floor(r.next() * 20);
    saveRng(state, r);
    const n = createTreasure(state, player, false, roll).length;
    log(state, `${state.players[player].name} tira un d20: ${roll}. Crea ${treasures(n)}.`, player);
    return true;
  },
});

/** "Create a Food token or a Treasure token" (sceglie il giocatore). */
defineEffect({
  id: 'foodOrTreasure',
  resolve: ({ state, player, source }) => {
    askOpt10(state, player, source, { why: 'foodOrTreasure', options: ['Cibo', 'Tesoro'], min: 1, max: 1, ai: [1] }, 'crea un Cibo o un Tesoro?');
    return true;
  },
  pick: ({ state, player, picks }) => {
    const food = picks[0] === 0;
    const n = createArtifactToken(state, player, food ? 'Food' : 'Treasure').length;
    log(state, `${state.players[player].name} crea ${food ? (n === 1 ? 'un Cibo' : `${n} Cibi`) : treasures(n)}.`, player);
    return true;
  },
});

/** "Create that many Treasure tokens" (la quantità dell'innesco). */
defineEffect({
  id: 'treasureThatMuch',
  resolve: ({ state, player, item }) => {
    const n = createTreasure(state, player, false, item?.amount ?? 0).length;
    if (n) log(state, `${state.players[player].name} crea ${treasures(n)}.`, player);
    return true;
  },
});

/** "Create X Treasure tokens" (la X pagata). */
defineEffect({
  id: 'treasureX11',
  resolve: ({ state, player, item }) => {
    const n = createTreasure(state, player, false, item?.x ?? 0).length;
    log(state, `${state.players[player].name} crea ${treasures(n)}.`, player);
    return true;
  },
});

/** "Create a tapped Treasure token". */
defineEffect({
  id: 'tappedTreasure11',
  resolve: ({ state, player }) => {
    for (const t of createTreasure(state, player)) t.tapped = true;
    return true;
  },
});

/** "Create N tapped Treasure tokens". */
defineEffect<{ n?: number }>({
  id: 'tapTreasure18',
  resolve: ({ state, player, e }) => {
    for (const t of createTreasure(state, player, false, e.n ?? 1)) t.tapped = true;
    return true;
  },
});

/** "Create N Blood tokens". */
defineEffect<{ n?: number }>({
  id: 'blood15',
  resolve: ({ state, player, e }) => {
    makeToken(state, player, 'Blood', 0, 0, [], [], '{1}, {T}, Discard a card, Sacrifice this artifact: Draw a card.', { n: e.n ?? 1, artifact: 'Blood' });
    return true;
  },
});

/** "Create a 1/1 colorless Thopter artifact creature token with flying. It gains haste until end of turn". */
defineEffect({
  id: 'thopterHaste11',
  resolve: ({ state, player }) => {
    for (const t of makeToken(state, player, 'Thopter', 1, 1, [], ['flying'])) addTemp(t, 0, 0, ['haste']);
    return true;
  },
});

/** Incubare N: una pedina Incubatrice con N segnalini +1/+1. */
defineEffect<{ n?: number }>({
  id: 'incubate14',
  resolve: ({ state, player, e }) => {
    const n = e.n ?? 1;
    for (const t of makeToken(state, player, 'Incubator', 0, 0, [], [], '{2}: Transform this artifact.', { artifact: 'Incubator' })) addPlusCounters(state, t, n);
    log(state, `${state.players[player].name} incuba ${n}.`, player);
    return true;
  },
});

/** "{2}: Transform this artifact" dell'Incubatrice: diventa una creatura artefatto Phyrexiana 0/0. */
defineEffect({
  id: 'incubFlip14',
  resolve: ({ state, player, source }) => {
    const x = findPerm(state, source.id);
    if (!x || isCreature(x.obj)) return true;
    x.obj.card = { ...x.obj.card, id: 'Phyrexian Token', name: 'Phyrexian Token', typeLine: 'Token Artifact Creature — Phyrexian', oracleText: '', power: '0', toughness: '0' };
    if (x.obj.token) x.obj.token = { ...x.obj.token, power: 0, toughness: 0 };
    bag(x.obj).tl = 'Token Artifact Creature — Phyrexian';
    log(state, `L'Incubatrice si trasforma in una creatura artefatto Phyrexiana.`, player);
    return true;
  },
});
