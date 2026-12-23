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
import type { Effect, Keyword } from '../abilities.ts';
import { scriptFor } from '../abilities.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { LASTZ22, ROLES21, addTemp, askOpt10, bag, creaturesOf, enterBattlefield, exc23Card, findPerm, isCreature, log, manufactor11, nm, refreshAttachments, removePermanent, resolveEffects, rng, saveRng, st11, subj17, typeLine, w9Perms, W9OF } from '../game.ts';
import { NUM_RE, NUMW, X_N, num } from '../text.ts';
import { anyCard } from './w29-triggers-lib.ts';
import { addPlusCounters } from './counters.ts';
import { tokBusy29, tokenDouble29, tokens29 } from './w29-statics-rules.ts';
import { ACT30, c9, data, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

/** Quante pedine si creano davvero per ognuna richiesta. */
export function tokenMultiplier(state: GameState, player: PlayerId, creature = true): number {
  const doublers = state.battlefield.filter((x) => x.controller === player && !x.obj.token && scriptFor(x.obj.card).statics.doubleTokens).length;
  const creatureMult = creature ? w9Perms(state, player, (f) => f.creatureTokenMult).reduce((m, w) => m * W9OF(w)!.creatureTokenMult!, 1) : 1;
  if (tokBusy29()) return 1;
  return 2 ** doublers * creatureMult * tokenDouble29(state) * (ACT30.tokens?.(state, player) ?? 1);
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
function oneToken(state: GameState, player: PlayerId, name: string, pw: number, tg: number, colors: Color[], keywords: Keyword[], text?: string, artifact?: string, types?: string): Permanent {
  const card: Card = {
    id: `token-${types ? `${types}-` : ''}${name}`,
    name: `${name} (pedina)`,
    manaCost: '',
    cmc: 0,
    // Pedine non creatura con nome (Mappa, Oro, Frammento…): il tipo vero, così i sottotipi contano (Ondata 26).
    typeLine: artifact ? `Token ${artifact === 'Shard' ? 'Enchantment' : 'Artifact'} — ${artifact}` : `Token ${types ? `${types} ` : ''}Creature — ${name}`,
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
    card.id = `token-${types ? `${types}-` : ''}${name}-${text}`;
    perm = enterBattlefield(state, { id: state.nextId++, card: tokenCard(card), owner: player, isCommander: false, isToken: true }, player);
  } else {
    const obj: CardObject = { id: state.nextId++, card, owner: player, isCommander: false, token: { power: pw, toughness: tg, colors, keywords } };
    perm = enterBattlefield(state, obj, player);
  }
  if (artifact) bag(perm.obj).tl = card.typeLine;
  // Ondata 26: "artifact creature token": è anche un artefatto (Regina Borg, Urza…).
  else if (types) bag(perm.obj).tl = card.typeLine;
  return perm;
}

/**
 * Crea `n` pedine creatura (con i raddoppi). `artifact` = è invece una pedina artefatto
 * di quel tipo (Blood, Incubator, Map…), che non conta per i raddoppi delle sole creature.
 */
export function makeToken(state: GameState, player: PlayerId, name: string, pw: number, tg: number, colors: Color[], keywords: Keyword[] = [], text?: string, opts: { n?: number; artifact?: string; types?: string } = {}): Permanent[] {
  const k = (opts.n ?? 1) * tokenMultiplier(state, player, !opts.artifact);
  return tokens29(state, player, { creature: !opts.artifact, artifact: !!opts.artifact || /artifact/i.test(opts.types ?? ''), name, pw }, k, () => {
    const out: Permanent[] = [];
    for (let i = 0; i < k; i++) out.push(oneToken(state, player, name, pw, tg, colors, keywords, text, opts.artifact, opts.types));
    return out;
  });
}

/** Crea `n` pedine copia di `of` (con i raddoppi); `pt` = forza e costituzione fisse. */
export function tokenCopy(state: GameState, player: PlayerId, of: CardObject, pt?: { power: number; toughness: number }, n = 1): Permanent[] {
  const card = of.front ?? of.card;
  const k = n * tokenMultiplier(state, player, /\bCreature\b/.test(card.typeLine));
  return tokens29(state, player, { creature: /\bCreature\b/.test(card.typeLine), artifact: /\bArtifact\b/.test(card.typeLine), name: card.name }, k, () => {
  const out: Permanent[] = [];
  for (let i = 0; i < k; i++) {
    const copy: CardObject = { id: state.nextId++, card, owner: player, isCommander: false, isToken: true, ...(of.image && { image: of.image }) };
    const perm = enterBattlefield(state, copy, player);
    if (pt) perm.dyn = { power: pt.power, toughness: pt.toughness };
    out.push(perm);
  }
  return out;
  });
}

/** Crea `n` pedine che sono copie esatte di una carta (con i raddoppi). */
export function cardTokens(state: GameState, player: PlayerId, card: Card, n = 1): Permanent[] {
  const k = n * tokenMultiplier(state, player, /\bCreature\b/.test(card.typeLine));
  return tokens29(state, player, { creature: /\bCreature\b/.test(card.typeLine), artifact: /\bArtifact\b/.test(card.typeLine), name: card.name }, k, () => {
  const out: Permanent[] = [];
  for (let i = 0; i < k; i++) out.push(enterBattlefield(state, { id: state.nextId++, card, owner: player, isCommander: false, isToken: true }, player));
  return out;
  });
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
  return tokens29(state, player, { creature: false, artifact: true, name: kind }, k, () => {
  const out: Permanent[] = [];
  for (let i = 0; i < k; i++) {
    const mark = state.nextId;
    if (manufactor11(state, player)) out.push(...state.battlefield.filter((x) => x.obj.id >= mark));
    else out.push(oneArtifact(state, player, kind));
  }
  return out;
  });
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
  if ((m = /^Create (a|two|three) Blood tokens?$/.exec(s))) return [bloodTokens.make({ count: num(m[1]) })];
  if ((m = new RegExp(`^Create ${NUM_RE} tapped Treasure tokens?$`).exec(s))) return [tappedTreasures.make({ count: num(m[1]) })];
  if ((m = new RegExp(`^Incubate ${NUMW}$`).exec(s))) return [incubate.make({ count: m[1] === 'X' ? X_N : num(m[1]) })];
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
export const tappedTreasures = defineCountEffect({
  id: 'tapTreasure18',
  fallback: 1,
  resolve: ({ state, player, p }) => {
    for (const t of createTreasure(state, player, false, p.count)) t.tapped = true;
    return true;
  },
});

/** "Create N Blood tokens". */
export const bloodTokens = defineCountEffect({
  id: 'blood15',
  fallback: 1,
  resolve: ({ state, player, p }) => {
    makeToken(state, player, 'Blood', 0, 0, [], [], '{1}, {T}, Discard a card, Sacrifice this artifact: Draw a card.', { n: p.count, artifact: 'Blood' });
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
export const incubate = defineCountEffect({
  id: 'incubate14',
  fallback: 1,
  resolve: ({ state, player, p }) => {
    const n = p.count;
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

// ---------------------------------------------------------------------------------------------
// Copie, Ruoli e pedine particolari
// ---------------------------------------------------------------------------------------------

/** "Create a token that's a copy of target …" (con rinforzo: 5 copie). */
defineEffect({
  id: 'copyToken',
  resolve: ({ state, player, source, target, item }) => {
    const x = target?.kind === 'perm' ? findPerm(state, target.id) : undefined;
    if (!x) return true;
    const n = tokenCopy(state, player, x.obj, undefined, item?.source.kicked && scriptFor(source.card).kicker ? 5 : 1).length;
    log(state, `${state.players[player].name} crea ${n === 1 ? 'una copia' : `${n} copie`} di ${nm(state, x.obj)}.`, player);
    return true;
  },
});

/** Second Harvest: copia ogni pedina che controlli. */
defineEffect({
  id: 'secondHarvest',
  resolve: ({ state, player }) => {
    const toks = state.battlefield.filter((x) => x.controller === player && (x.obj.token || x.obj.isToken));
    for (const t of toks) {
      if (t.obj.token) {
        const tk = t.obj.token;
        makeToken(state, player, t.obj.card.name.replace(/ \(pedina\)$/, ''), tk.power, tk.toughness, tk.colors, tk.keywords);
      } else tokenCopy(state, player, t.obj);
    }
    log(state, `${state.players[player].name} copia ${toks.length} pedine.`, player);
    return true;
  },
});

/** "Create a token that's a copy of …" con varianti (fl: nl = non leggendaria, haste, flying, kw=, ctr=1, sacEnd, exEnd). */
export const copyTokenWith = defineTypedEffect<{ of: 'attached' | 'that' | 'target'; what?: string; flags: string[] }>({
  id: 'cpTok21',
  encode: (p) => {
    const flags = p.flags.length ? { s: p.flags.join(',') } : {};
    return p.of === 'attached' ? { ...flags, m: 3 } : p.of === 'target' ? { target: p.what as 'creature', ...flags } : flags;
  },
  decode: (e) => ({ of: e.m === 3 ? 'attached' : e.target !== undefined ? 'target' : 'that', what: e.target as string | undefined, flags: String(e.s ?? '').split(',') }),
  resolve: ({ state, player, source, p, target, item }) => {
    const me3 = p.of === 'attached' ? findPerm(state, source.id) : undefined;
    const x = p.of === 'attached' ? (me3?.attachedTo !== undefined ? findPerm(state, me3.attachedTo) : undefined) : target?.kind === 'perm' ? findPerm(state, target.id) : subj17(state, source, item, false);
    let o = x?.obj ?? (p.of === 'that' && item?.subject === undefined ? (LASTZ22 !== undefined ? anyCard(state, LASTZ22) : findPerm(state, source.id)?.obj) : undefined);
    if (!o) return true;
    const fl = p.flags;
    if (fl.includes('nl')) { const base = o.front ?? o.card; o = { ...o, card: { ...base, typeLine: base.typeLine.replace(/^Legendary /, '') }, front: undefined }; }
    o = exc23Card(o, fl);
    for (const t of tokenCopy(state, player, o)) {
      for (const k of ['haste', 'flying'] as Keyword[]) if (fl.includes(k)) t.permKw = [...(t.permKw ?? []), k];
      for (const f of fl) if (f.startsWith('kw=')) t.permKw = [...(t.permKw ?? []), f.slice(3) as Keyword];
      if (fl.includes('ctr=1')) addPlusCounters(state, t, 1);
      if (fl.includes('sacEnd')) (st11(state).sacAtEnd ??= []).push(t.obj.id);
      if (fl.includes('exEnd')) (st11(state).exileAtEnd ??= []).push(t.obj.id);
    }
    log(state, `${state.players[player].name} crea una copia di ${nm(state, o)}.`, player);
    return true;
  },
});

/** Pedine non creatura descritte per intero (tipo, nome, testo, colori; s = JSON). */
/** Una pedina non creatura descritta per intero: riga del tipo, nome, testo, colori, se entra TAPpata. */
interface NoncreatureToken {
  tl: string;
  nm: string;
  text: string;
  colors: Color[];
  tapped: boolean;
}

export const noncreatureTokens = defineTypedEffect<{ count: number; token: NoncreatureToken }>({
  id: 'ncTok21',
  encode: (p) => ({ n: p.count, s: JSON.stringify(p.token) }),
  decode: (e) => ({ count: e.n ?? 1, token: data<NoncreatureToken>(e) }),
  resolve: ({ state, player, p }) => {
    const d = p.token;
    const card = { id: `token-${d.nm}-${d.text}`, name: d.nm, manaCost: '', cmc: 0, typeLine: d.tl, oracleText: d.text, colors: d.colors, colorIdentity: d.colors, keywords: [], layout: 'token', legality: 'legal', firstReleased: '' } as Card;
    const made = cardTokens(state, player, card, p.count);
    if (d.tapped) for (const x of made) x.tapped = true;
    log(state, `${state.players[player].name} crea ${made.length} ${d.nm}.`, player);
    return true;
  },
});

/** Pedina Ruolo: Aura sulla creatura; i Ruoli più vecchi dello stesso giocatore su quella creatura vanno nel cimitero. */
export const roleToken = defineTypedEffect<{ role: string; on: 'target' | 'self' | 'that'; what?: string; optional?: boolean }>({
  id: 'role21',
  encode: (p) => (p.on === 'target' ? { target: p.what as 'creature', s: p.role, ...(p.optional && { optional: true }) } : { s: p.role, m: p.on === 'self' ? 1 : 2 }),
  decode: (e) => ({ role: String(e.s), on: e.m === 1 ? 'self' : e.m === 2 ? 'that' : 'target', what: e.target as string | undefined, optional: (e as { optional?: boolean }).optional }),
  resolve: ({ state, player, source, p, target, item }) => {
    const host = target?.kind === 'perm' ? findPerm(state, target.id) : p.on === 'self' ? findPerm(state, source.id) : p.on === 'that' ? findPerm(state, item?.subject ?? source.id) : undefined;
    if (!host) return true;
    const r = ROLES21[p.role];
    if (!r) return true;
    const card = { id: `token-role-${p.role}`, name: `Ruolo ${r[0]}`, manaCost: '', cmc: 0, typeLine: 'Token Enchantment — Aura Role', oracleText: `Enchant creature\n${r[1]}`, colors: [], colorIdentity: [], keywords: [], layout: 'token', legality: 'legal', firstReleased: '' } as Card;
    for (const old of state.battlefield.filter((x) => x.attachedTo === host.obj.id && x.controller === player && /\bRole\b/.test(typeLine(x.obj)))) removePermanent(state, old, 'graveyard');
    const x = enterBattlefield(state, { id: state.nextId++, card, owner: player, isCommander: false, isToken: true }, player);
    x.attachedTo = host.obj.id;
    refreshAttachments(state);
    log(state, `${state.players[player].name} crea un Ruolo ${r[0]} su ${nm(state, host.obj)}.`, player);
    return true;
  },
});

/** "Create a Treasure token or a Food token" e simili: si sceglie quale (gli effetti interni sono le alternative). */
export const chooseToken = defineTypedEffect<{ choices: string[]; inner: Effect[]; perChoice: number }>({
  id: 'chTok22',
  encode: (p) => ({ s: JSON.stringify(p.choices), inner: p.inner, n: p.perChoice }),
  decode: (e) => ({ choices: data<string[]>(e), inner: e.inner ?? [], perChoice: e.n ?? 1 }),
  resolve: ({ state, player, source, p }) => {
    const parts = p.choices;
    bag(source).chTok22 = JSON.stringify(p.inner);
    askOpt10(state, player, source, { why: 'chTok22', options: parts.map((x) => x.replace(/^(?:a|an) /, '')), min: 1, max: 1, ai: [parts.findIndex((x) => /Treasure/.test(x)) >= 0 ? parts.findIndex((x) => /Treasure/.test(x)) : 0] }, 'quale pedina crei?');
    return true;
  },
  pick: ({ state, player, picks, src }) => {
    if (!src) return false;
    const inner = JSON.parse(String(src.x11?.chTok22 ?? '[]')) as Effect[];
    const e = inner[picks[0] ?? 0];
    if (e) resolveEffects(state, player, src, [e], []);
    return true;
  },
});

/** Gli effetti interni creano pedine: quelle nuove entrano TAPpate. */
defineEffect({
  id: 'tappedTok16',
  resolve: ({ state, player, source, e }) => {
    const mark = state.nextId;
    resolveEffects(state, player, source, e.inner ?? [], []);
    for (const x of state.battlefield) if (x.obj.id >= mark && x.controller === player) x.tapped = true;
    return true;
  },
});

/** Sokenzan: due Spiriti 1/1 con rapidità. */
defineEffect({
  id: 'sokenzan',
  resolve: ({ state, player }) => {
    for (const t of makeToken(state, player, 'Spirit', 1, 1, [], [], undefined, { n: 2 })) addTemp(t, 0, 0, ['haste']);
    return true;
  },
});

/** Costrutto 0/0 che prende +1/+1 per ogni artefatto. */
defineEffect({
  id: 'construct11',
  resolve: ({ state, player }) => {
    for (const t of makeToken(state, player, 'Construct', 0, 0, [], [], '~ gets +1/+1 for each artifact you control.')) bag(t.obj).artifactTok = true;
    return true;
  },
});

/** Boromir: un Umano Soldato se non controlli creature leggendarie. */
defineEffect({
  id: 'boromirToken11',
  resolve: ({ state, player }) => {
    if (!creaturesOf(state, player).some((x) => /\bLegendary\b/.test(typeLine(x.obj)))) makeToken(state, player, 'Human Soldier', 1, 1, ['W'], [], 'Whenever this creature attacks, the Ring tempts you.');
    return true;
  },
});

/**
 * Ondata 26: "create a token that's a copy of that creature, except it's a Food artifact with "{2}, {T}, Sacrifice this token:
 * You gain 3 life," and it loses all other card types" (Shelob, Child of Ungoliant). La creatura è quella dell'innesco.
 */
defineEffect({
  id: 'foodCopy26',
  resolve: ({ state, player, item }) => {
    const id = item?.subject;
    const o = id === undefined ? undefined : state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand, ...q.library]).find((x) => x.id === id);
    if (!o) return true;
    const c = o.front ?? o.card;
    const sup = (c.typeLine.split(' — ')[0].match(/\b(?:Legendary|Snow)\b/g) ?? []).join(' ');
    const card: Card = { ...c, id: `${c.id}-food26`, typeLine: `${sup ? `${sup} ` : ''}Artifact — Food`, oracleText: `${c.oracleText ? `${c.oracleText}\n` : ''}{2}, {T}, Sacrifice this token: You gain 3 life.`, power: undefined, toughness: undefined, faces: undefined };
    const n = cardTokens(state, player, card).length;
    log(state, `${state.players[player].name} crea ${n === 1 ? 'una pedina' : `${n} pedine`} Cibo copia di ${c.name}.`, player);
    return true;
  },
});

const COLOR_WORD: Record<string, Color> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };

/**
 * Ondata 26: pedina con un nome proprio: "[If you don't control a creature named N, ]create N, a legendary 3/3 colorless Phyrexian Golem
 * artifact creature token" (Venser, Corpse Puppet).
 */
defineSentence((s) => {
  const m = /^(?:If you don't control a creature named (.+?), )?[Cc]reate ([A-Z][^,]+), a (legendary )?(\d+)\/(\d+) (colorless|white|blue|black|red|green)(?: and (white|blue|black|red|green))? ((?:[A-Z][a-z]+ )+)(artifact )?creature token$/.exec(s);
  if (!m || (m[1] && m[1] !== m[2])) return undefined;
  const colors = [m[6], m[7]].filter((c): c is string => !!c && c !== 'colorless').map((c) => COLOR_WORD[c]);
  return [c9('namedTok26', { s: JSON.stringify({ name: m[2], legend: !!m[3], p: m[4], t: m[5], colors, sub: m[8].trim(), art: !!m[9], only: !!m[1] }) })];
});

defineEffect<{ s?: string }>({
  id: 'namedTok26',
  resolve: ({ state, player, e }) => {
    const d = JSON.parse(String(e.s)) as { name: string; legend: boolean; p: string; t: string; colors: Color[]; sub: string; art: boolean; only: boolean };
    if (d.only && state.battlefield.some((x) => x.controller === player && isCreature(x.obj) && x.obj.card.name === d.name)) return true;
    const card: Card = { id: `tok26-${d.name}`, name: d.name, manaCost: '', cmc: 0, typeLine: `${d.legend ? 'Legendary ' : ''}${d.art ? 'Artifact ' : ''}Creature — ${d.sub}`, oracleText: '', colors: d.colors, colorIdentity: d.colors, power: d.p, toughness: d.t, keywords: [], layout: 'token', legality: 'legal', firstReleased: '2020-01-01' } as Card;
    const n = cardTokens(state, player, card).length;
    if (n) log(state, `${state.players[player].name} crea ${d.name}.`, player);
    return true;
  },
});
