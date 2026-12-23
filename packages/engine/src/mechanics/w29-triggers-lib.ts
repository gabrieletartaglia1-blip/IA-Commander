/**
 * Ondata 29, inneschi: gli attrezzi che le regole di `w29-triggers*.ts` usano.
 *
 * - `defineTarget29`: code di un filtro di bersagli che filterSpec non conosce ("creature with mana
 *   value less than or equal to ~'s power"); il filtro diventa `30|{…}` e lo controlla `filterOk30`.
 * - `defineTest29`: prove in più per le teste d'innesco del registro del turno (campo `x29` di K28).
 * - `delay29` / `tick29`: abilità innescate rimandate (prossima fine turno, fine combattimento, mantenimento).
 * - `AIM29`: come l'IA sceglie il bersaglio degli effetti nuovi.
 */
import type { Effect, EquipBonus } from '../abilities.ts';
import { cnt19 } from '../abilities.ts';
import { LAST16, bag, castSpec16, count29, exiledWith25, findPerm, isCreature, item28, log, matchesFilter, pushStack, refreshAttachments, resolveEffects, setLastZ22, st11, trig29 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { type Ev, log28, notePerm } from './turn-log.ts';

// ————— Bersagli —————

export interface TargetCtx<R = any> {
  state: GameState;
  player: PlayerId;
  perm: Permanent;
  source: CardObject | undefined;
  r: R;
  /** L'innesco che sceglie il bersaglio. */
  item: StackItem | undefined;
}
interface TargetRule {
  id: string;
  /** Legge la fine della descrizione: ritorna quello che resta (il filtro di base) e i dati. */
  read(s: string): { base: string; r: object } | undefined;
  ok(ctx: TargetCtx): boolean;
}
const TARGETS = new Map<string, TargetRule>();
export function defineTarget29(rule: TargetRule): void {
  if (TARGETS.has(rule.id)) throw new Error(`Filtro già definito: ${rule.id}`);
  TARGETS.set(rule.id, rule);
}
export function readTarget29(s: string, base: (x: string) => string | undefined): string | undefined {
  for (const t of TARGETS.values()) {
    const m = t.read(s);
    const b = m && base(m.base.trim());
    if (m && b) return `30|${JSON.stringify({ b, q: t.id, r: m.r })}`;
  }
  return undefined;
}
const READ = new Map<string, { b: string; q: string; r: object }>();
export function filterOk30(state: GameState, player: PlayerId, perm: Permanent, f: string, source: CardObject | undefined): boolean {
  let d = READ.get(f);
  if (!d) READ.set(f, (d = JSON.parse(f.slice(3)) as { b: string; q: string; r: object }));
  return matchesFilter(perm, d.b, player) && !!TARGETS.get(d.q)?.ok({ state, player, perm, source, r: d.r, item: trig29(state) });
}

/** Il permanente (o la carta) di cui parla l'innesco, altrimenti la fonte. */
export function subjectOf(state: GameState, item: StackItem | undefined, source: CardObject | undefined): CardObject | undefined {
  const id = item?.subject;
  if (id === undefined) return source;
  const o = findPerm(state, id)?.obj ?? anyCard(state, id);
  if (o) return o;
  // Una pedina che non c'è più: la carta com'era nel registro del turno.
  const e = [...log28(state).ev].reverse().find((x) => x.o === id && x.c);
  return e ? ({ id, card: e.c!, owner: e.p, isCommander: false } as CardObject) : source;
}
export const anyCard = (state: GameState, id: number): CardObject | undefined =>
  state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand, ...q.library, ...q.commandZone]).find((o) => o.id === id) ?? state.stack.find((x) => x.source.id === id)?.source;

/** Il giocatore difensore contro cui attacca `id`. */
export const defenderOf = (state: GameState, id: number | undefined): PlayerId | undefined => state.attacks.find((a) => a.attacker === id)?.defender;

/** Un numero a parole in codice per `num29`. */
export const readCount = (s: string): string | undefined => { const c = cnt19(s); return c && `c19:${JSON.stringify(c)}`; };
export const num29 = count29;

// ————— Teste d'innesco —————

type Test = (ctx: { state: GameState; w: { obj: CardObject; controller: PlayerId }; r: any; ev: Ev; perm: Permanent | undefined }) => boolean;
const TESTS = new Map<string, Test>();
export function defineTest29(id: string, ok: Test): void { TESTS.set(id, ok); }
export function headOk29(state: GameState, w: { obj: CardObject; controller: PlayerId }, x: Record<string, unknown>, ev: Ev): boolean {
  const perm = ev.o !== undefined ? findPerm(state, ev.o) : undefined;
  return Object.entries(x).every(([k, r]) => TESTS.get(k)?.({ state, w, r, ev, perm }) ?? false);
}

// ————— Effetti rimandati —————

interface Late { w: 'end' | 'myEnd' | 'eoc' | 'upkeep' | 'myUpkeep' | 'myMain' | 'myMain1' | 'myNext'; p: PlayerId; src: CardObject; e: Effect[]; text: string; subject?: number; sp?: PlayerId; turn: number; amount?: number }
/** Ondata 31, spells: chi vuole sapere quando comincia una fase. */
export const MOMENTO31: ((state: GameState, when: string) => void)[] = [];
export function delay29(state: GameState, d: Omit<Late, 'turn'>) {
  ((st11(state).late29 ??= []) as Late[]).push({ ...d, turn: state.turn });
}
export function tick29(state: GameState, when: 'end' | 'eoc' | 'upkeep' | 'main1' | 'main2') {
  MOMENTO31.forEach((f) => f(state, when));
  const list = (st11(state).late29 ?? []) as Late[];
  if (!list.length) return;
  const now = (d: Late) => (d.w === when || (d.w === 'myEnd' && when === 'end' && state.active === d.p) || (d.w === 'myNext' && when === 'end' && state.active === d.p && state.turn > d.turn) || (d.w === 'myUpkeep' && when === 'upkeep' && state.active === d.p) || (((d.w === 'myMain' && (when === 'main1' || when === 'main2')) || (d.w === 'myMain1' && when === 'main1')) && state.active === d.p));
  st11(state).late29 = list.filter((d) => !now(d));
  for (const d of list.filter(now)) {
    if (state.players[d.p].lost) continue;
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: d.src, controller: d.p, effects: d.e, text: d.text, ...(d.subject !== undefined && { subject: d.subject }), ...(d.sp !== undefined && { subjectPlayer: d.sp }), ...(d.amount !== undefined && { amount: d.amount }) });
  }
}

/** Chi ha equipaggiato o sellato `x` in questo turno. */
export function crewed29(state: GameState, x: Permanent, crew: Permanent[], saddle: boolean) {
  const b = bag(x);
  const was = b.crew29 as { t: number; ids: number[] } | undefined;
  b.crew29 = { t: state.turn, ids: [...(was?.t === state.turn ? was.ids : []), ...crew.map((c) => c.obj.id)] };
  for (const c of crew) notePerm(state, saddle ? 'saddle' : 'crew', c, { to: x.obj.id, toC: x.obj.card, q: x.controller });
}
export const crewOf = (state: GameState, x: Permanent | undefined): number[] => {
  const c = x?.x11?.crew29 as { t: number; ids: number[] } | undefined;
  return c?.t === state.turn ? c.ids : [];
};

// ————— IA —————

type Aim = (state: GameState, me: PlayerId, e: Effect, opts: TargetRef[]) => { t: TargetRef; v: number } | undefined;
export const AIM29 = new Map<string, Aim>();
const worth = (state: GameState, t: TargetRef) => {
  const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined;
  return x ? 1 + x.obj.card.cmc + (isCreature(x.obj) ? Number(x.obj.card.power) || 0 : 0) : 0;
};
/** "mine": il migliore dei miei; "theirs": il migliore degli altri. Giocatori: me stesso o l'avversario con più punti vita. */
export function aim29(side: 'mine' | 'theirs', ...ids: string[]) {
  for (const id of ids) AIM29.set(id, (state, me, _e, opts) => {
    const ok = opts.filter((t) => (t.kind === 'player' ? (t.id === me) === (side === 'mine') : t.kind === 'perm' ? (findPerm(state, t.id)?.controller === me) === (side === 'mine') : true));
    const v = (t: TargetRef) => (t.kind === 'player' ? 1 + state.players[t.id].life / 100 : worth(state, t));
    const t = ok.sort((a, b) => v(b) - v(a))[0];
    return t && { t, v: v(t) };
  });
}
export const say = log;

/** Annota i permanenti che si sono STAPpati dall'ultimo controllo. */
export function noteUntaps29(state: GameState) {
  const s = st11(state);
  const was = s.tap29 as number[] | undefined;
  s.tap29 = state.battlefield.filter((x) => x.tapped).map((x) => x.obj.id);
  if (was) for (const id of was) { const x = findPerm(state, id); if (x && !x.tapped) notePerm(state, 'untap', x); }
}

/** Le carte in esilio per causa di un permanente ("exiled with ~"), anche dopo che ha lasciato il campo. */
export function exiledBy29(state: GameState, id: number): CardObject[] {
  const x = findPerm(state, id);
  if (x?.x11?.exw25) return exiledWith25(state, x);
  const ids = new Set((anyCard(state, id)?.x11?.exwL29 ?? x?.obj.x11?.exwL29 ?? []) as number[]);
  return state.players.flatMap((q) => q.exile.filter((o) => ids.has(o.id)));
}

/** `x` entra attaccando: `def` è il giocatore attaccato (altrimenti quello di un'altra creatura che attacca). Solo durante il combattimento. */
export function attack29(state: GameState, player: PlayerId, source: CardObject, x: Permanent, def?: PlayerId) {
  if (!state.attacks.length || state.attacks.some((a) => a.attacker === x.obj.id) || state.active !== player) return;
  const a = state.attacks.find((y) => y.attacker === source.id) ?? state.attacks[0];
  state.attacks.push(def !== undefined && a.defender !== def ? { attacker: x.obj.id, defender: def } : { ...a, attacker: x.obj.id });
}

// ————— Effetti con una durata —————

/** Fino a quando: per sempre, fine turno, il prossimo turno di `p`, finché la fonte resta sul campo (`ctl`: e la controlla `p`), finché ha un segnalino. */
export interface Dur29 { k: 'ever' | 'eot' | 'nt' | 'nte' | 'src' | 'ctl' | 'ctr' | 'att'; p: PlayerId; t: number; src: number; c?: string; T?: number }
export interface Lasting29 { id: number; d: Dur29; b?: Partial<EquipBonus>; base?: [number, number]; blank?: boolean }
export function live29(state: GameState, d: Dur29, x: Permanent): boolean {
  switch (d.k) {
    case 'ever': return true;
    case 'eot': return state.turn === d.t;
    case 'nt': return !(state.active === d.p && state.turn > d.t);
    case 'nte': if (state.active === d.p && state.turn > d.t) d.T ??= state.turn; return d.T === undefined || state.turn <= d.T;
    case 'src': return !!findPerm(state, d.src);
    case 'ctl': return findPerm(state, d.src)?.controller === d.p;
    case 'att': return findPerm(state, d.src)?.attachedTo === x.obj.id;
    case 'ctr': return (d.c === '+1/+1' ? x.counters ?? 0 : x.named?.[d.c!] ?? 0) > 0;
  }
}
const lastingOf = (state: GameState) => (st11(state).last29 ?? []) as Lasting29[];
export function addLasting29(state: GameState, l: Lasting29) {
  ((st11(state).last29 ??= []) as Lasting29[]).push(l);
  refreshAttachments(state);
}
/** Ricalcolo dei bonus: gli effetti ancora validi si applicano, gli altri si dimenticano. */
export function lasting29(state: GameState, add: (id: number, b: EquipBonus) => void) {
  const ls = lastingOf(state);
  if (!ls.length) return;
  const keep: Lasting29[] = [];
  for (const l of ls) {
    const x = findPerm(state, l.id);
    if (!x || !live29(state, l.d, x)) continue;
    keep.push(l);
    if (l.b) add(l.id, { power: 0, toughness: 0, keywords: [], ...l.b });
    if (l.base) bag(x).base21 = { p: l.base[0], t: l.base[1] };
  }
  st11(state).last29 = keep;
}
export const blank29 = (state: GameState, x: Permanent) => lastingOf(state).some((l) => l.blank && l.id === x.obj.id && live29(state, l.d, x));

/** Le carte in zona di comando con un'abilità che vale anche da lì (Eminenza): permanenti fittizi per gli inneschi. */
export function cmdWatchers29(state: GameState): Permanent[] {
  return state.players.flatMap((q) => (q.lost ? [] : q.commandZone.filter((o) => /is in the command zone/.test(o.card.oracleText ?? '')).map((obj) => ({ obj, controller: q.id, tapped: false, enteredTurn: 0, damage: 0, deathtouched: false }))));
}

// ————— "It" / "that creature" —————

/** L'ultimo permanente entrato durante questa stessa risoluzione (la creatura tornata, la pedina creata), se non è la fonte. */
export function newest29(state: GameState, source: CardObject): Permanent | undefined {
  const e = st11(state).ent29 as { id: number; r?: number } | undefined;
  return e && e.r !== undefined && e.r === item28() && e.id !== source.id ? findPerm(state, e.id) : undefined;
}
/** Di chi parla "it": l'ultimo bersaglio, il soggetto dell'innesco, ciò che è appena entrato, la fonte. */
export function it29(state: GameState, source: CardObject, item: StackItem | undefined): Permanent | undefined {
  if (LAST16?.kind === 'perm') return findPerm(state, LAST16.id);
  if (item?.subject !== undefined && item.subject !== source.id) return findPerm(state, item.subject);
  return newest29(state, source) ?? findPerm(state, source.id);
}
/** "It" in un innesco che parla di un'altra creatura: si riscrive "that creature" (solo nella prima frase). */
export function itIsThat29(b: string): string {
  const i = b.search(/\. [A-Z]/);
  const first = i < 0 ? b : b.slice(0, i);
  if (/\btarget\b|\bcreate\b.*\bit\b/.test(first)) return b;
  const t = first.replace(/^((?:you may have )?)it (gets?|gains?|has|can't|connives|explores|fights)\b/, '$1that creature $2').replace(/\b(on|untap|tap|sacrifice|destroy|goad) it\b/gi, '$1 that creature').replace(/\breturn it to the battlefield\b/, 'return that card to the battlefield');
  return t + b.slice(first.length);
}
export function exileDead29(state: GameState, id: number) {
  const q = state.players.find((p) => p.graveyard.some((o) => o.id === id));
  const o = q?.graveyard.find((c) => c.id === id);
  if (!q || !o) return;
  q.graveyard.splice(q.graveyard.indexOf(o), 1);
  q.exile.push(o);
  setLastZ22(id);
  log(state, `${o.card.name} viene esiliata dal cimitero.`, q.id);
}
/** "Create a token that's a copy of that creature" quando la creatura è già morta: si copia la carta. */
export function deadCopy29(state: GameState, player: PlayerId, source: CardObject, item: StackItem | undefined, inner: Effect[]): boolean {
  for (const e of inner) {
    if (e.kind !== 'c9' || !['copyToken', 'cpTok21', 'copy29'].includes(e.id) || item?.subject === undefined) continue;
    const d = e.id === 'copy29' ? (JSON.parse(String(e.s)) as object) : { ...(e.s && { fl: e.s }) };
    resolveEffects(state, player, source, [{ kind: 'c9', id: 'copy29', n: e.n ?? 1, m: 1, s: JSON.stringify({ ...d, of: 'card' }) } as Effect], [], item);
  }
  return true;
}
/** "Any target that isn't a Dragon": anche dentro un effetto "that much damage". */
export function notTarget29(e: Effect & { kind: 'c9' }, o: CardObject): boolean {
  const d = (e.id === 'dmgNot29' ? e : e.id === 'amtT29' ? e.inner?.[0] : undefined) as (Effect & { id?: string; s?: string }) | undefined;
  return d?.id === 'dmgNot29' && castSpec16(o, String(d.s));
}
/** Testi che la terza lettura capirebbe solo in parte: meglio lasciarli non gestiti. */
export const REJECT30 = new RegExp([
  'at the beginning of the next end step, [^.]* and return', 'that (?:permanent )?card (?:to|onto) the battlefield(?: tapped)? instead', 'named ~ from your graveyard to the battlefield\\."',
  '"[^"]*card named ~ from[^"]*"', 'remove that many reprieve counters', 'if it was cast, exile it', 'another modified creature you control dies', 'gains control of all other permanents', 'shuffles any number of target cards',
  'leaves the battlefield, create a Mutagen token for each', '[Ee]xchange control of target [^.]*(?:equal or lesser|less than or equal)', 'sacrifice it\\. If you do, it deals', 'It enters tapped and attacking and gains', 'Magnifying Glass', 'exile it at end of combat, then return it', 'under your control, then return [^.]* to the battlefield transformed', "isn't legendary and it's an Illusion",
].join('|'));
