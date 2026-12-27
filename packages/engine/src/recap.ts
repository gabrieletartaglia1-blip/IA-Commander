/**
 * Riepilogo della partita: la vita di ciascuno turno per turno, chi ha fatto danno a chi e quando un giocatore è uscito.
 *
 * Sono solo dati semplici dentro lo stato, così si salvano e si copiano insieme alla partita. Le prove dell'IA
 * lavorano su copie senza riepilogo: lì tutte queste funzioni non fanno niente.
 */
import type { CardObject, GameState, PlayerId } from './types.ts';

/** Danno, punti vita persi per un effetto (non danno), segnalini veleno. */
export type HarmKind = 'damage' | 'loss' | 'poison';

export interface Harm {
  card: string;
  /** Chi controllava la fonte. */
  from: PlayerId;
  kind: HarmKind;
  /** Quanto a ciascun giocatore. */
  to: Record<PlayerId, number>;
}

export interface Recap {
  /** Riconosce la partita (il seme e l'ora di inizio): serve a non contarla due volte nelle statistiche. */
  id: string;
  /** La vita di tutti alla fine di ogni turno, in ordine di turno. */
  life: { turn: number; l: number[] }[];
  harm: Harm[];
  /** I comandanti di tutti, per leggere i danni da comandante (la chiave è l'id dell'oggetto). */
  commanders: { id: number; name: string; owner: PlayerId }[];
  /** Chi ha perso, in che turno e perché. */
  out: { p: PlayerId; turn: number; why: string }[];
}

/** Oltre questi limiti si tiene un turno ogni due, e le fonti minori finiscono insieme. */
export const MAX_TURNS = 200;
export const MAX_SOURCES = 80;
/** Il nome delle fonti messe insieme. */
export const OTHER_SOURCES = 'Altre fonti';

export function newRecap(players: { life: number; commandZone: CardObject[] }[], seed: number): Recap {
  return {
    id: `${seed}-${Date.now().toString(36)}`,
    life: [{ turn: 0, l: players.map((p) => p.life) }],
    harm: [],
    commanders: players.flatMap((p, owner) => p.commandZone.filter((o) => o.isCommander).map((o) => ({ id: o.id, name: o.card.name, owner }))),
    out: [],
  };
}

/** Segna la vita di tutti nella riga del turno in corso, e chi è uscito dalla partita. */
export function noteLife(state: GameState): void {
  const r = state.recap;
  if (!r) return;
  const l = state.players.map((p) => p.life);
  const last = r.life[r.life.length - 1];
  if (last?.turn === state.turn) last.l = l;
  else {
    r.life.push({ turn: state.turn, l });
    // Troppi turni: si toglie una riga ogni due, ma restano la prima e le ultime.
    if (r.life.length > MAX_TURNS) r.life = r.life.filter((_, i) => i % 2 === 0 || i >= r.life.length - 2);
  }
  for (const p of state.players) if (p.lost && !r.out.some((o) => o.p === p.id)) r.out.push({ p: p.id, turn: state.turn, why: p.lostReason ?? '' });
}

/**
 * Aggiunge `n` danni (o vita persa, o veleno) fatti dalla carta `card` di `from` al giocatore `to`. Va chiamata prima di
 * togliere la vita: quello che supera la vita rimasta non conta, così un colpo da mille non nasconde tutto il resto.
 */
export function noteHarm(state: GameState, card: string, from: PlayerId, to: PlayerId, n: number, kind: HarmKind): void {
  const r = state.recap;
  if (!r) return;
  if (kind !== 'poison') n = Math.min(n, state.players[to].life);
  if (!(n > 0)) return;
  const hit = r.harm.find((h) => h.card === card && h.from === from && h.kind === kind);
  if (hit) {
    hit.to[to] = (hit.to[to] ?? 0) + n;
    return;
  }
  if (r.harm.length >= MAX_SOURCES) {
    // La metà più piccola diventa una sola voce per giocatore e tipo.
    r.harm.sort((a, b) => harmTotal(b) - harmTotal(a));
    for (const h of r.harm.splice(MAX_SOURCES / 2)) {
      let o = r.harm.find((x) => x.card === OTHER_SOURCES && x.from === h.from && x.kind === h.kind);
      if (!o) r.harm.push((o = { card: OTHER_SOURCES, from: h.from, kind: h.kind, to: {} }));
      for (const [p, k] of Object.entries(h.to)) o.to[Number(p)] = (o.to[Number(p)] ?? 0) + k;
    }
  }
  r.harm.push({ card, from, kind, to: { [to]: n } });
}

export const harmTotal = (h: Harm): number => Object.values(h.to).reduce((a, b) => a + b, 0);

/** Le fonti di danno più grandi. */
export function topHarm(r: Recap, n = 8): Harm[] {
  return [...r.harm].sort((a, b) => harmTotal(b) - harmTotal(a)).slice(0, n);
}

/** I danni da comandante della partita, dal più grande. */
export function commanderHits(state: GameState): { name: string; owner: PlayerId; to: PlayerId; n: number }[] {
  const names = new Map((state.recap?.commanders ?? []).map((c) => [c.id, c]));
  return state.players
    .flatMap((p) => Object.entries(p.commanderDamage).map(([id, n]) => ({ c: names.get(Number(id)), to: p.id, n })))
    .filter((x) => x.c && x.n > 0)
    .map((x) => ({ name: x.c!.name, owner: x.c!.owner, to: x.to, n: x.n }))
    .sort((a, b) => b.n - a.n);
}
