/**
 * Consigli di sostituzione per un mazzo, dalle partite giocate.
 *
 * Prima si misura quanto si conosce il mazzo: finché le partite non bastano non si consiglia niente. Poi si cercano le
 * carte che nelle partite hanno reso poco (restano in mano, o si vince molto meno quando si usano) e quello che è mancato
 * (terre, carte in mano), e per ciascuna si propongono carte gestite dal motore, legali e della stessa fascia.
 */
import type { Card, CardIndex } from '@iac/cards';
import { deckBuildingRules, frontTypeLine, hasAnyType, isBasicLand } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { isPlayable, scriptFor } from './abilities.ts';
import { estimateBracket, rolesOf, type Role } from './deck-analysis.ts';
import { type Job, jobsOf, jobText, kindOf, wrongColors } from './card-jobs.ts';
import { planFor, subtypesOf, type DeckPlan } from './deck-themes.ts';
import { IDLE_TURNS, type DeckReport } from './deck-watch.ts';
import { creatureTypes, fixColors } from './decks.ts';
import { wilson } from './playtest.ts';

/** Una partita studiata. Quelle automatiche valgono la metà: l'IA non gioca il mazzo come il suo proprietario. */
export interface StudiedGame extends DeckReport { auto?: boolean }

/** Quando un mazzo si considera conosciuto. */
export const KNOWN = {
  /** Partite tue; una automatica vale AUTO. */
  points: 30,
  auto: 0.5,
  /** Quante volte va vista una carta, e quante carte (terre escluse) vanno viste così. */
  seen: 5,
  coverage: 0.9,
  /** Una partita conta se il mazzo aveva almeno questa parte delle carte di adesso, con gli stessi comandanti. */
  same: 0.8,
} as const;

export interface DeckKnowledge {
  ready: boolean;
  /** Da 0 a 1; vale 1 solo se `ready`. */
  progress: number;
  real: number;
  auto: number;
  /** Partite giocate con una versione troppo diversa del mazzo: non contano. */
  old: number;
  points: number;
  /** Carte (terre escluse) viste abbastanza volte, sul totale. */
  known: number;
  cards: number;
  /** Quelle ancora da vedere, dalla meno vista. */
  unseen: { name: string; seen: number }[];
}

/** Il comandante senza le sue rimozioni: "destroy target artifact" non vuol dire che il mazzo viva di artefatti. */
const ownText = (c: Card): Card => {
  const cut = (t: string) => t.replace(/\b(?:destroy|exile) (?:up to \w+ )?target (?![^.]*\byou control\b)[^.]*\b(?:artifact|enchantment|planeswalker|permanent|creature)[^.]*\./gi, '');
  return { ...c, oracleText: cut(c.oracleText), ...(c.faces && { faces: c.faces.map((f) => ({ ...f, oracleText: cut(f.oracleText) })) }) };
};
const isLand = (c: Card) => /\bLand\b/.test(frontTypeLine(c));
interface Entry { card: Card; qty: number }
const entriesOf = (deck: Deck, index: CardIndex): Entry[] => deck.cards.flatMap((e) => { const card = index.get(e.name); return card && e.qty > 0 ? [{ card, qty: e.qty }] : []; });
const commandersOf = (deck: Deck, index: CardIndex): Card[] => deck.commanders.map((n) => index.get(n)).filter((c): c is Card => !!c);

/** Le partite giocate con un mazzo abbastanza simile a quello di adesso. */
function relevant(deck: Deck, index: CardIndex, games: StudiedGame[]): StudiedGame[] {
  const spells = entriesOf(deck, index).filter((e) => !isLand(e.card)).map((e) => e.card.name);
  const cmd = commandersOf(deck, index).map((c) => c.name).sort().join('|');
  if (!spells.length || !cmd) return [];
  return games.filter((g) => {
    if ([...g.commanders].sort().join('|') !== cmd) return false;
    const had = new Set(g.deck);
    return spells.filter((n) => had.has(n)).length / spells.length >= KNOWN.same;
  });
}

interface Use { seen: number; used: number; idle: number }
function usesOf(games: StudiedGame[]): Map<string, Use> {
  const m = new Map<string, Use>();
  for (const g of games) {
    for (const c of g.cards) {
      const u = m.get(c.name) ?? { seen: 0, used: 0, idle: 0 };
      u.seen++;
      if (c.used) u.used++;
      if (c.idle) u.idle++;
      m.set(c.name, u);
    }
  }
  return m;
}

export function deckKnowledge(deck: Deck, index: CardIndex, games: StudiedGame[]): DeckKnowledge {
  const good = relevant(deck, index, games);
  const uses = usesOf(good);
  const spells = entriesOf(deck, index).filter((e) => !isLand(e.card)).map((e) => ({ name: e.card.name, seen: uses.get(e.card.name)?.seen ?? 0 }));
  const auto = good.filter((g) => g.auto).length;
  const real = good.length - auto;
  const points = real + auto * KNOWN.auto;
  const known = spells.filter((x) => x.seen >= KNOWN.seen).length;
  const share = spells.length ? known / spells.length : 0;
  const ready = points >= KNOWN.points && share >= KNOWN.coverage;
  // Le due condizioni pesano uguale: servono tutte e due.
  const progress = ready ? 1 : Math.min(0.99, (Math.min(1, points / KNOWN.points) + Math.min(1, share / KNOWN.coverage)) / 2);
  return {
    ready, progress, real, auto, old: games.length - good.length, points, known, cards: spells.length,
    unseen: spells.filter((x) => x.seen < KNOWN.seen).sort((a, b) => a.seen - b.seen || a.name.localeCompare(b.name)),
  };
}

export type Need = Role | 'land' | 'spell';
/** Quello che è mancato al mazzo, dalle partite o dalla lista. */
export interface DeckNeed { need: Need; why: string; /** Si è visto nelle partite; altrimenti lo dice solo la lista. */ played: boolean }
export interface SwapIn {
  name: string;
  why: string[];
  /** Perché va bene anche se il tipo o il compito è diverso da quello della carta che esce. */
  differs?: string;
}
export interface Swap {
  /** Le partite non dicono che la carta va male: ce n'è solo una che sembra più adatta. */
  optional?: true;
  out: string;
  outWhy: string[];
  /** Le alternative, dalla migliore. */
  ins: SwapIn[];
}
export interface DeckAdvice {
  knowledge: DeckKnowledge;
  needs: DeckNeed[];
  swaps: Swap[];
  /** Le carte rimaste più spesso ferme in mano, anche se non bastano a consigliare un cambio. */
  weakest: { name: string; seen: number; idle: number }[];
  /** Carte che hanno reso poco ma per cui non c'è un cambio migliore. */
  unmatched: string[];
}

/** Al massimo pochi cambi alla volta: così le partite dopo dicono se sono serviti. */
export const MAX_SWAPS = 5;
const ALTERNATIVES = 3;
const MAX_OPTIONAL = 3;
/** Quanto deve valere in più chi entra, se le partite non dicono che chi esce va male. */
const OPTIONAL_GAIN = 2;
/** Sotto questo numero di carte un ruolo è scoperto; sotto ROLE_GOAL può servirne un'altra, se per chi esce non c'è niente di simile. */
const ROLE_MIN: Partial<Record<Role, number>> = { ramp: 6, draw: 6, removal: 5 };
const ROLE_GOAL = 10;
const ROLE_NAME = { ramp: 'carte che accelerano il mana', draw: 'carte che fanno pescare', removal: 'rimozioni' } as const;
const ROLE_LOW: Partial<Record<Role, string>> = { ramp: 'poche carte che accelerano il mana', draw: 'poche carte che fanno pescare', removal: 'poche rimozioni' };

/** I lavori che di solito coprono un ruolo. */
const NEED_JOBS: Record<Role, Job[]> = { ramp: ['ramp', 'discount'], draw: ['draw'], removal: ['removal', 'counter', 'wipe'], wipe: ['wipe'] };

const pct = (x: number) => `${Math.round(x * 100)}%`;
const times = (n: number) => (n === 1 ? '1 volta' : `${n} volte`);
/** Carte che è normale tenere in mano per il momento giusto. */
const waits = (c: Card) => /\bInstant\b/.test(frontTypeLine(c)) || c.keywords.includes('Flash') || rolesOf(c).includes('wipe');
/** Quanto è giocata: da 0 (quasi mai) a circa 4 (le più giocate). */
const popularity = (c: Card) => 5 * Math.max(0, 1 - Math.log10(c.edhrecRank ?? 1e6) / 4.3);
/** Tra le più giocate in assoluto: se resta in mano lo si dice, ma toglierla lo decide il giocatore. */
const staple = (c: Card) => (c.edhrecRank ?? 1e6) <= 200;
/** Oltre questa posizione una carta è troppo di nicchia per consigliarla. */
const MAX_RANK = 15000;

function needsOf(games: StudiedGame[], entries: Entry[], roles: Map<string, Role[]>): DeckNeed[] {
  const out: DeckNeed[] = [];
  const lands = entries.reduce((n, e) => n + (isLand(e.card) ? e.qty : 0), 0);
  const count = (r: Role) => entries.filter((e) => roles.get(e.card.name)?.includes(r)).length;
  const five = games.filter((g) => g.lands5 !== undefined);
  const short = five.filter((g) => g.lands5! <= 3).length;
  const flood = games.filter((g) => g.landsLeft >= 3).length;
  if (five.length >= 15 && wilson(short, five.length).low > 0.35) out.push({ need: 'land', why: `Al quinto turno del mazzo c'erano al massimo tre terre in ${short} partite su ${five.length}.`, played: true });
  else if (lands >= 37 && wilson(flood, games.length).low > 0.35) out.push({ need: 'spell', why: `Alla fine restavano in mano tre o più terre in ${flood} partite su ${games.length}.`, played: true });
  const late = games.reduce((n, g) => n + g.late, 0);
  const empty = games.reduce((n, g) => n + g.lateEmpty, 0);
  if (late >= 60 && empty / late > 0.5 && count('draw') < 12) out.push({ need: 'draw', why: `Dal quinto turno in poi il ${pct(empty / late)} dei turni è finito con al massimo una carta in mano.`, played: true });
  for (const r of ['ramp', 'draw', 'removal'] as const) {
    const n = r === 'removal' ? count('removal') + count('wipe') : count(r);
    if (n < ROLE_MIN[r]! && !out.some((x) => x.need === r)) out.push({ need: r, why: `Il mazzo ha ${ROLE_LOW[r]}: ${n}.`, played: false });
  }
  return out;
}

/**
 * `keep`: carte che non vanno tolte. `pieces`: pezzi di combo, da togliere solo se nelle partite rendono poco, e dicendolo.
 * Senza una conoscenza sufficiente del mazzo non consiglia niente.
 */
export function adviseSwaps(deck: Deck, index: CardIndex, all: StudiedGame[], keep: Iterable<string> = [], pieces: Iterable<string> = []): DeckAdvice {
  const knowledge = deckKnowledge(deck, index, all);
  if (!knowledge.ready) return { knowledge, needs: [], swaps: [], weakest: [], unmatched: [] };
  const games = relevant(deck, index, all);
  const entries = entriesOf(deck, index);
  const commanders = commandersOf(deck, index);
  const spells = entries.filter((e) => !isLand(e.card));
  const uses = usesOf(games);
  const roles = new Map(entries.map((e) => [e.card.name, rolesOf(e.card)]));
  const roleCount = (r: Role) => entries.filter((e) => roles.get(e.card.name)!.includes(r)).length;
  const needs = needsOf(games, entries, roles);

  const plans: DeckPlan[] = commanders.map((c) => planFor(ownText(c), creatureTypes(index)));
  const synergy = (c: Card) => Math.max(0, ...plans.map((p) => p.synergy(c)));
  const value = (c: Card) => Math.min(4, synergy(c)) + popularity(c) - 0.3 * Math.max(0, c.cmc - 3);

  // --- Chi esce.
  const kept = new Set(keep);
  const combo = new Set(pieces);
  const spellUses = spells.map((e) => uses.get(e.card.name)).filter((u): u is Use => !!u);
  const usual = spellUses.reduce((n, u) => n + u.idle, 0) / Math.max(1, spellUses.reduce((n, u) => n + u.seen, 0));
  /** Con poche partite la quota si avvicina a quella media del mazzo: un caso solo non basta. */
  const idleShare = (u: Use | undefined) => (u ? (u.idle + 4 * usual) / (u.seen + 4) : usual);
  const decided = games.filter((g) => g.won !== undefined);
  const rate = (auto: boolean) => { const l = decided.filter((g) => !!g.auto === auto); return l.length ? l.filter((g) => g.won).length / l.length : 0; };
  const base = { real: rate(false), auto: rate(true) };
  /** Vittorie nelle partite in cui la carta è stata usata, e quante ce ne si aspettava. */
  const winsWith = (name: string) => {
    const l = decided.filter((g) => g.cards.some((c) => c.name === name && c.used));
    return { n: l.length, wins: l.filter((g) => g.won).length, expected: l.reduce((s, g) => s + (g.auto ? base.auto : base.real), 0) / Math.max(1, l.length) };
  };
  const outs: { card: Card; why: string[]; bad: number; /** Esce solo per fare posto. */ spare?: true }[] = [];
  const spare: typeof outs = [];
  for (const { card } of spells) {
    const u = uses.get(card.name);
    if (!u || u.seen < KNOWN.seen || kept.has(card.name)) continue;
    const why: string[] = [];
    let bad = 0;
    const share = idleShare(u);
    // Ferma più spesso delle altre, e non per caso: più partite ci sono, più piccola è la differenza che basta.
    if (u.idle >= 3 && share >= (waits(card) ? 0.35 : 0.2) && wilson(u.idle, u.seen).low > usual) {
      why.push(`È rimasta in mano per almeno ${IDLE_TURNS} turni senza essere mai giocata ${times(u.idle)} su ${u.seen}; di media succede al ${pct(usual)} delle carte.`);
      bad += share;
    }
    // Le carte sono tante: si chiede una differenza che difficilmente è solo fortuna.
    const w = winsWith(card.name);
    if (w.n >= 15 && wilson(w.wins, w.n, 2.6).high < w.expected) {
      why.push(`Nelle partite in cui è stata usata il mazzo ha vinto ${times(w.wins)} su ${w.n}; di solito vince nel ${pct(w.expected)}.`);
      bad += w.expected - w.wins / w.n + 0.3;
    }
    if (why.length) {
      if (combo.has(card.name)) why.push('Attenzione: nel mazzo fa parte di una combo.');
      outs.push({ card, why, bad });
    } else if (!waits(card) && !combo.has(card.name)) spare.push({ card, why: ['È tra le carte che aiutano meno il comandante, e serve posto.'], bad: share - value(card) / 4, spare: true });
  }
  outs.sort((a, b) => b.bad - a.bad);
  // Se alle partite è mancato qualcosa serve posto, anche se nessuna carta ha reso poco.
  const lacks = needs.filter((n) => n.need !== 'spell');
  const urgent = lacks.filter((n) => n.played).length;
  spare.sort((a, b) => b.bad - a.bad);
  while (outs.length < urgent && spare.length) {
    const s = spare.shift()!;
    // Non si toglie una carta del ruolo che manca.
    if (!roles.get(s.card.name)!.some((r) => needs.some((n) => n.need === r))) outs.push(s);
  }
  if (needs.some((n) => n.need === 'spell')) {
    const basic = entries.filter((e) => isBasicLand(e.card) && !kept.has(e.card.name)).sort((a, b) => b.qty - a.qty)[0];
    if (basic) outs.unshift({ card: basic.card, why: ['Il mazzo pesca più terre di quante gliene servano.'], bad: 1 });
  }

  // --- Chi entra.
  const rules = deckBuildingRules(commanders);
  const identity = new Set(commanders.flatMap((c) => c.colorIdentity));
  const inDeck = new Set([...commanders, ...entries.map((e) => e.card)].map((c) => c.id));
  // Il colore in più di un Rulebreaker è uno solo e lo sceglie il giocatore: vale solo se il mazzo lo usa già.
  const extra = new Set(entries.filter((e) => !rules.allowsOffIdentity(e.card)).flatMap((e) => e.card.colorIdentity).filter((x) => !identity.has(x)));
  const fits = (c: Card) => {
    const outside = c.colorIdentity.filter((x) => !identity.has(x));
    return !outside.length || rules.allowsOffIdentity(c) || (outside.length === 1 && extra.has(outside[0]) && hasAnyType(c, rules.extraColorTypes));
  };
  const pool = index.db.cards
    .filter((c) => c.legality === 'legal' && (c.edhrecRank ?? 1e6) <= MAX_RANK && !inDeck.has(c.id) && !isBasicLand(c) && fits(c) && !wrongColors(c, identity))
    .map((card) => ({ card, land: isLand(card), value: value(card) }))
    .sort((a, b) => b.value - a.value);
  const colors = [...identity];
  const bracketOf = (cards: Card[]) => estimateBracket(cards).bracket;
  const now = [...commanders, ...entries.map((e) => e.card)];
  const bracket = bracketOf(now);
  /** Rileggere il testo di una carta costa: si fa una volta sola e solo per quelle in cima. */
  const checked = new Map<string, Role[] | undefined>();
  const check = (c: Card): Role[] | undefined => {
    if (!checked.has(c.id)) {
      const ok = isPlayable(c) && scriptFor(c).fullySupported && bracketOf([...now, c]) <= bracket;
      checked.set(c.id, ok ? rolesOf(c) : undefined);
    }
    return checked.get(c.id);
  };

  const proposed = new Set<string>();
  const swaps: Swap[] = [];
  const open = [...lacks];
  const has = (rs: Role[], n: Need) => n === 'land' || n === 'spell' || rs.includes(n) || (n === 'removal' && rs.includes('wipe'));
  /** Il tipo di creatura del comandante, se ne vuole uno: anche quello è un compito. */
  const tribeOf = (c: Card) => plans.flatMap((p) => p.tribes).find((t) => subtypesOf(c).includes(t));
  /**
   * Le alternative per `o`. Di norma fanno lo stesso lavoro, meglio se dello stesso tipo. Con `other` fanno invece quello
   * che manca al mazzo, e `other.why` spiega perché il compito cambia.
   */
  const replacements = (o: Card, atLeast: number, other?: { need: Need; why: string }): SwapIn[] => {
    const mine = jobsOf(o);
    const tribe = tribeOf(o);
    const short = o.name.split(/,| \/\/ /)[0];
    const kind = kindOf(o);
    const found: (SwapIn & { score: number; card: Card })[] = [];
    for (const p of pool) {
      const c = p.card;
      if (proposed.has(c.id) || p.land !== (other?.need === 'land')) continue;
      if (p.land && colors.length > 1 && fixColors(c, colors).length < 2) continue;
      // Chi entra non deve costare molto più di chi esce: il problema è spesso proprio il costo.
      if (!isLand(o) && !p.land && c.cmc > Math.max(2, o.cmc)) continue;
      const jobs = jobsOf(c);
      const shared = [...mine].filter((j) => jobs.has(j));
      const sameTribe = !!tribe && tribeOf(c) === tribe;
      // Una prima scelta dal testo; il ruolo vero si controlla alla fine.
      if (other && other.need in NEED_JOBS && !NEED_JOBS[other.need as Role].some((j) => jobs.has(j))) continue;
      const cheaper = !p.land && !isLand(o) && c.cmc < o.cmc;
      const sameKind = kindOf(c) === kind;
      // Una creatura senza un compito particolare serve a combattere: la sostituisce un'altra creatura.
      const body = !mine.size && sameKind && kind === 'una creatura';
      if (!other && !shared.length && !sameTribe && !body) continue;
      const lost = [...mine].filter((j) => !jobs.has(j));
      const score = p.value + (other ? 0 : 0.8 * Math.min(2, shared.length) + (sameTribe ? 0.8 : 0) - 0.5 * lost.length + (sameKind ? 1.2 : 0)) + (cheaper ? 0.4 : 0);
      if (score < atLeast) continue;
      // Un tipo diverso va giustificato: senza un vantaggio da dire non si propone.
      let differs = other?.why;
      if (!other && !sameKind) {
        const gain = cheaper ? `costa ${c.cmc} invece di ${o.cmc}` : synergy(c) >= synergy(o) + 1 ? 'si lega meglio al comandante' : (c.edhrecRank ?? 1e6) * 3 <= (o.edhrecRank ?? 1e6) ? 'è molto più giocata' : undefined;
        if (!gain) continue;
        differs = `È ${kindOf(c)} e non ${kind}, ma fa lo stesso lavoro e ${gain}.`;
      }
      const why: string[] = [];
      if (!other) {
        const same = [...shared.map(jobText), ...(sameTribe ? [`è un altro ${tribe}`] : [])];
        why.push(same.length ? `come ${short} ${same.join(', ')}` : `è una creatura come ${short}`);
        const more = [...jobs].filter((j) => !mine.has(j)).map(jobText);
        if (more.length) why.push(`in più ${more.slice(0, 2).join(', ')}`);
        if (lost.length) why.push(`ma non ${lost.slice(0, 2).map(jobText).join(', non ')}`);
      } else if (p.land) why.push('è una terra che dà i colori del mazzo');
      else why.push(...[...jobs].slice(0, 3).map(jobText));
      if (synergy(c) >= 1) why.push(`va d'accordo con ${commanders.map((x) => x.name.split(',')[0]).join(' e ')}`);
      if (cheaper && !differs?.includes('costa')) why.push(`costa ${c.cmc} invece di ${o.cmc}`);
      if ((c.edhrecRank ?? 1e6) <= 1000) why.push('è tra le mille più giocate in Commander');
      found.push({ card: c, name: c.name, why, score, ...(differs && { differs }) });
    }
    // Leggere per intero una carta costa: si parte dalle migliori e ci si ferma appena bastano.
    const out: SwapIn[] = [];
    for (const { score: _s, card, ...x } of found.sort((a, b) => b.score - a.score).slice(0, 60)) {
      const rs = check(card);
      if (rs && (!other || has(rs, other.need))) out.push(x);
      if (out.length === ALTERNATIVES) break;
    }
    return out;
  };
  /** Il ruolo più scoperto del mazzo, se per `o` non c'è niente di simile. */
  const gap = (o: Card): { need: Role; why: string } | undefined => {
    const l = (['ramp', 'draw', 'removal'] as const).map((r) => ({ r, n: entries.filter((e) => has(roles.get(e.card.name)!, r)).length })).filter((x) => x.n < ROLE_GOAL && !has(roles.get(o.name)!, x.r)).sort((a, b) => a.n - b.n)[0];
    return l && { need: l.r, why: `Compito diverso: non ho trovato di meglio che faccia lo stesso lavoro di ${o.name.split(',')[0]}, e il mazzo ha solo ${l.n} ${ROLE_NAME[l.r]} (di solito ne servono circa ${ROLE_GOAL}).` };
  };
  const unmatched: string[] = [];
  for (const o of outs) {
    if (swaps.length >= MAX_SWAPS) break;
    let need: DeckNeed | undefined;
    let ins: SwapIn[] = [];
    if (staple(o.card)) {
      if (!o.spare) unmatched.push(o.card.name);
      continue;
    }
    const least = value(o.card) + 0.5 - 1.5 * o.bad;
    // Prima quello che si è visto mancare nelle partite, poi una carta che faccia lo stesso lavoro, poi quello che manca alla lista.
    const fill = (l: DeckNeed[]) => { for (const n of l) if ((ins = replacements(o.card, 0, { need: n.need, why: `Compito diverso, perché al mazzo serve altro. ${n.why}` })).length) return n; return undefined; };
    if (isLand(o.card)) ins = replacements(o.card, 0, { need: 'spell', why: 'Non è una terra, perché il mazzo ne pesca più di quante gliene servano.' });
    else {
      need = fill(open.filter((n) => n.played));
      if (!need && !o.spare) {
        ins = replacements(o.card, least);
        if (!ins.length) need = fill(open.filter((n) => !n.played));
        const g = ins.length ? undefined : gap(o.card);
        if (g) ins = replacements(o.card, least, g);
      }
    }
    if (!ins.length) {
      if (!o.spare) unmatched.push(o.card.name);
      continue;
    }
    if (need) open.splice(open.indexOf(need), 1);
    for (const x of ins) proposed.add(index.get(x.name)!.id);
    swaps.push({ out: o.card.name, outWhy: o.why, ins });
  }
  // --- Cambi facoltativi: carte che vanno come le altre, ma ce n'è una molto più adatta al comandante o molto più giocata.
  const used = new Set(swaps.map((s) => s.out));
  const weak = spare.filter((o) => !used.has(o.card.name) && uses.get(o.card.name)!.idle > 0 && idleShare(uses.get(o.card.name)) >= usual).sort((a, b) => value(a.card) - value(b.card));
  for (const o of weak) {
    if (swaps.filter((s) => s.optional).length >= MAX_OPTIONAL || swaps.length >= MAX_SWAPS) break;
    const ins = replacements(o.card, value(o.card) + OPTIONAL_GAIN);
    if (!ins.length) continue;
    for (const x of ins) proposed.add(index.get(x.name)!.id);
    const u = uses.get(o.card.name)!;
    swaps.push({ out: o.card.name, outWhy: [`È rimasta ferma in mano ${times(u.idle)} su ${u.seen}, più o meno come le altre, ma aiuta poco il comandante o è poco giocata.`], ins, optional: true });
  }
  const weakest = spells.flatMap((e) => { const u = uses.get(e.card.name); return u && u.idle ? [{ name: e.card.name, seen: u.seen, idle: u.idle }] : []; })
    .sort((a, b) => idleShare(uses.get(b.name)) - idleShare(uses.get(a.name))).slice(0, 8);
  return { knowledge, needs, swaps, weakest, unmatched };
}

