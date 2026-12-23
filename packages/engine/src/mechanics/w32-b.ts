/**
 * Ondata 32, gruppo b: le carte rimaste dell'elenco di Gabriele. Regole della quinta lettura (vedi README.md).
 *
 * Qui: chi sceglie attacchi e blocchi al posto di un altro (Master Warcraft, Brutal Hordechief, Berserker's Frenzy, Invasion
 * Plans, Melee), le pile di Camouflage, chi scambia i blocchi, il ritorno di Meandering Towershell, i settori di Space Beleren
 * e gli effetti che un giocatore può ignorare pagando. Bande e assegnazione del danno sono in `w32-b2.ts`.
 * Le funzioni `…32` in fondo entrano in game.ts con `B32` (w32-b-hook.ts): non fanno nulla se nessuna di queste carte ha lasciato un segno.
 */
import { type CardScript, cur29, scriptFor, sub16 } from '../abilities.ts';
import {
  askOpt10, bag, canBlock, creaturesOf, findPerm, fireTriggers, hasKw, isCreature, isInstantSpeed, isLand, isType, log, mustAttack, nm, opponents, permValue0, possibleAttackers, power, refreshAttachments, rng, saveRng, scriptX29, st11, toughness, IllegalAction, activatableAbilities, trig29,
} from '../game.ts';
import { planPayment } from '../mana.ts';
import type { Block, CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { ACT30, ACT31 } from './registry.ts';
import { notePerm } from './turn-log.ts';
import { defineCond, defineEffect, defineFirstLine } from './w31-reg-statics.ts';
import { A, T31, vale } from './w31-activated-lib.ts';
import { blockExtra30 } from './w30-statics-combat.ts';
import { SBA31, src31 } from './w31-statics1-lib.ts';
import { H, L, hook, rules30, x30 } from './w31-statics2-lib.ts';
import { K, L30, S, T, compile, eff30, type Ctx, type Part } from './w30-trigother-lib.ts';
import { W, outOfCombat, payNow, canPay, watch } from './w31-trigself-lib.ts';
import { B32 } from './w32-b-hook.ts';
import { altri32, bande32, daAtt32, daBlo32, danni32, dopoAttacchi32 } from './w32-b2.ts';

const vivo = (x: Permanent | undefined): x is Permanent => !!x;
const difende = (state: GameState, p: PlayerId) => state.attacks.filter((a) => a.defender === p).map((a) => findPerm(state, a.attacker)).filter(vivo);
/** Il numero del combattimento: cambia con ogni combattimento, anche nello stesso turno. */
export const combat32 = (state: GameState): string => `${state.turn}:${(st11(state).combatN as { turn: number; n: number } | undefined)?.n ?? 0}`;
/** È la sottofase di dichiarazione delle creature attaccanti (dopo gli attacchi, prima dei blocchi)? */
const dopoAtt = (state: GameState) => state.step === 'block' && state.combatWindow?.stage === 'attackers';

// ————— Righe di magie scritte a passi —————

/** Quanto vale per l'IA lanciare una magia (o attivare un'abilità) scritta qui: chiave dei passi → punti. */
const VALE = new Map<string, (state: GameState, me: PlayerId) => number>();
{ const was = ACT31.score; ACT31.score = (e, state, me) => { const s = String((e as { s?: string }).s ?? '').split('§'); const f = s[1] === '0' ? VALE.get(s[0]) : undefined; return f ? f(state, me) : was?.(e, state, me) ?? 0; }; }
function magia(k: string, ai: ((state: GameState, me: PlayerId) => number) | undefined, ...parts: Part[]) {
  const key = `w32 ${k.replaceAll('|', ' ')}`;
  if (ai) VALE.set(key, ai);
  L(k, (script) => { const fx = compile(key, parts); if (!fx) return false; script.spellEffects.push(...fx); return true; });
}
const niente = (...ks: string[]) => { for (const k of ks) L(k, () => true); };
const quando = new Map<string, (s: GameState, p: PlayerId, w: { obj: CardObject; controller: PlayerId } | undefined) => boolean>();
defineCond<{ k: string }>({ id: 'w32q', read: (c) => (quando.has(c) ? { k: c } : undefined), open: ({ state, player, r, perm }) => quando.get(r.k)!(state, player, perm) });
const codice = (k: string) => `g18:k29:w32q:${JSON.stringify({ k })}`;
function solo(k: string, id: string, f: (s: GameState, p: PlayerId) => boolean) { quando.set(id, f); L(k, (s) => { s.castOnly21 = codice(id); return true; }); }

// ————— Chi sceglie attacchi e blocchi —————

interface Scelta { t: number; me: PlayerId; src: number; nm: string; /** Sceglie chi attacca. */ atk?: boolean; /** Sceglie chi blocca: liberamente, o tutti bloccano se possono. */ blk?: 'free' | 'must'; /** Solo questo combattimento. */ c?: string; /** Solo le creature dei suoi avversari. */ opp?: boolean }
const scelte = (state: GameState): Scelta[] => ((st11(state).scegli32 ?? []) as Scelta[]).filter((x) => x.t === state.turn && !state.players[x.me].lost && (!x.c || x.c === combat32(state)));
function scegli(c: Ctx, x: Partial<Scelta>) { st11(c.s).scegli32 = [...scelte(c.s), { t: c.s.turn, me: c.me, src: c.src.id, nm: c.src.card.name, ...x }]; }
/** Chi sceglie i blocchi di `p` (se non lo fa lui), e se tutte le creature devono bloccare. */
function sceglie(state: GameState, p: PlayerId): (Scelta & { must: boolean }) | undefined {
  const l = scelte(state).filter((x) => x.blk && !(x.opp && x.me === p));
  const [inv] = rules30<object>(state, 'invas32').at(-1) ?? [];
  const last = l.at(-1) ?? (inv && { t: state.turn, me: state.active, src: inv.obj.id, nm: inv.obj.card.name });
  return last && last.me !== p && !state.players[last.me].lost ? { ...last, must: !!inv || l.some((x) => x.blk === 'must') } : undefined;
}
const extra = (state: GameState, b: Permanent): number => Number(scriptX29(b.obj, 'blockExtra14') ?? 0) + (b.x11?.blkX20t === state.turn ? Number(b.x11.blkX20 ?? 0) : 0) + blockExtra30(state, b);
/** Gli attaccanti che `b` può davvero bloccare (con minaccia servono due bloccanti possibili). */
function possibili(state: GameState, b: Permanent, ats: Permanent[]): Permanent[] {
  return ats.filter((a) => canBlock(b, a, state) && (!hasKw(a.obj, 'menace') || creaturesOf(state, b.controller).filter((y) => canBlock(y, a, state)).length > 1));
}
const uccide = (a: Permanent, b: Permanent) => power(a) >= toughness(b) - b.damage || (power(a) > 0 && hasKw(a.obj, 'deathtouch'));
/** Le scelte dell'IA per le creature di un altro giocatore. */
function blocchiIA(state: GameState, me: PlayerId, p: PlayerId, must: boolean): Block[] {
  const ats = difende(state, p), bs = creaturesOf(state, p).filter((b) => possibili(state, b, ats).length);
  // Chi attacca lascia passare tutti, o ammassa i bloccanti su un attaccante solo.
  if (state.active === me) {
    if (!must) return [];
    const n = (a: Permanent) => bs.filter((b) => possibili(state, b, [a]).length).length;
    const v = (a: Permanent) => n(a) * 100 - power(a) * 2 - permValue0(a);
    return bs.map((b) => ({ blocker: b.obj.id, attacker: possibili(state, b, ats).sort((x, y) => v(y) - v(x))[0].obj.id }));
  }
  // Un terzo giocatore: gli scambi che fanno più danni a tutti e due.
  const v = (b: Permanent, a: Permanent) => (uccide(a, b) ? permValue0(b) : 0) + (uccide(b, a) ? permValue0(a) : 0);
  return bs.flatMap((b) => { const l = possibili(state, b, ats).sort((x, y) => v(b, y) - v(b, x)); return must || v(b, l[0]) > 0 ? [{ blocker: b.obj.id, attacker: l[0].obj.id }] : []; });
}
interface Domande { k: string; a: Record<string, number[]>; n: number }
const domande = (state: GameState, k: string): Domande => { const d = st11(state).bl32 as Domande | undefined; return d?.k === k ? d : ((st11(state).bl32 = { k, a: {}, n: 0 } as never) as unknown as Domande); };
defineEffect({ id: 'bl32', resolve: () => true, pick: ({ state, choice, picks }) => { const d = st11(state).bl32 as Domande | undefined; if (d) d.a[String(choice.n)] = [...picks]; return true; } });
/** Toglie i blocchi che non si possono dichiarare (un solo bloccante su una creatura con minaccia, troppi bloccanti). */
function pota(state: GameState, bs: Block[]): Block[] {
  return bs.filter((b) => {
    const a = findPerm(state, b.attacker), l = bs.filter((y) => y.attacker === b.attacker);
    if (!a) return false;
    const st = a.obj.token ? undefined : scriptFor(a.obj.card);
    return l.length >= Math.max(hasKw(a.obj, 'menace') ? 2 : 1, Number(st?.x11?.minBlockers15 ?? 0)) && (!st?.statics.maxBlockers || l.indexOf(b) < st.statics.maxBlockers);
  });
}
type Dichiara = (p: PlayerId, blocks: Block[]) => void;
/** Tocca a `pendingBlockers[0]`: `true` se i blocchi li ha decisi (o li sta decidendo) qualcun altro. */
function blocchi32(state: GameState, dichiara: Dichiara): boolean {
  const p = state.pendingBlockers[0];
  if (camo(state)) return pile(state, p, dichiara);
  const w = sceglie(state, p);
  if (!w) return false;
  const ats = difende(state, p), bs = creaturesOf(state, p).filter((b) => possibili(state, b, ats).length);
  const human = state.players[w.me].isHuman;
  const d = domande(state, `${combat32(state)}:${p}`);
  if (human) for (const b of bs) {
    if (d.a[b.obj.id]) continue;
    const l = possibili(state, b, ats), x = Math.min(l.length, 1 + extra(state, b)), more = x > 1;
    askOpt10(state, w.me, src31(state, w.src, w.nm), { why: 'bl32', n: b.obj.id, options: [...(more || w.must ? [] : ['Non blocca']), ...l.map((a) => `Blocca ${nm(state, a.obj)} (${power(a)}/${toughness(a)})`)], min: more && !w.must ? 0 : 1, max: x, ai: [0] }, `${nm(state, b.obj)} (${power(b)}/${toughness(b)}) di ${state.players[p].name}: come blocca?`);
    return true;
  }
  let out = human ? bs.flatMap((b) => { const l = possibili(state, b, ats), k = 1 + extra(state, b) > 1 && l.length > 1 || w.must ? 0 : 1; return d.a[b.obj.id].filter((i) => i >= k).map((i) => ({ blocker: b.obj.id, attacker: l[i - k].obj.id })); }) : blocchiIA(state, w.me, p, w.must);
  const ok = pota(state, out);
  // Una scelta impossibile si rifà (un paio di volte), poi cadono solo i blocchi sbagliati.
  if (human && ok.length < out.length && d.n < 2) { d.n++; d.a = {}; log(state, `${w.nm}: così non si può bloccare (minaccia o numero di bloccanti), scegli di nuovo.`, w.me); return blocchi32(state, dichiara); }
  out = ok;
  log(state, `${w.nm}: ${state.players[w.me].name} sceglie come bloccano le creature di ${state.players[p].name}.`, w.me);
  esegui(state, p, out, 'scelti', dichiara);
  return true;
}
function esegui(state: GameState, p: PlayerId, bs: Block[], modo: 'scelti' | 'pile', dichiara: Dichiara) {
  st11(state).mod32 = modo as never;
  try { dichiara(p, bs); } catch (e) { if (!(e instanceof IllegalAction)) throw e; st11(state).mod32 = 'pile' as never; dichiara(p, []); } finally { delete st11(state).mod32; delete st11(state).bl32; }
}
/** Gli obblighi di blocco (`f`), quando i blocchi non li ha scelti il difensore: si aggiustano senza chiedergli nulla; con le pile non contano. */
function obblighi32(state: GameState, p: PlayerId, bs: Block[], f: () => Block[]): Block[] {
  const m = st11(state).mod32 as string | undefined;
  if (!m) return f();
  if (m === 'pile') return bs;
  const q = state.players[p], was = q.isHuman;
  q.isHuman = false;
  try { return f(); } finally { q.isHuman = was; }
}

/** Le creature che attaccano le sceglie un altro giocatore: `true` se glielo sta chiedendo. */
function attacchi32(state: GameState): boolean {
  const w = scelte(state).filter((x) => x.atk).at(-1), a = state.active;
  if (!w || w.me === a || state.attacks.length) return false;
  const k = combat32(state);
  if ((st11(state).att32 as { k: string } | undefined)?.k === k) return false;
  delete st11(state).att32;
  const l = possibleAttackers(state, a).filter((x) => opponents(state, a).some((q) => ACT31.allow?.(state, x, q.id) !== false));
  if (!l.length) return false;
  const must = l.map((x, i) => (mustAttack(x) ? i : -1)).filter((i) => i >= 0);
  // L'IA manda all'attacco solo chi è obbligato; l'attaccante decide poi contro chi.
  askOpt10(state, w.me, src31(state, w.src, w.nm), { why: 'att32', options: l.map((x) => nm(state, x.obj)), ids: l.map((x) => x.obj.id), min: 0, max: l.length, ai: must }, `quali creature di ${state.players[a].name} attaccano? (chi è obbligato ad attaccare attacca comunque)`);
  return state.players[w.me].isHuman;
}
defineEffect({ id: 'att32', resolve: () => true, pick: ({ state, choice, picks, player, src }) => {
  const all = (choice.ids ?? []).map((i) => findPerm(state, i)).filter(vivo);
  const si = all.filter((x) => mustAttack(x) || picks.some((i) => choice.ids![i] === x.obj.id));
  st11(state).att32 = { k: combat32(state), ids: si.map((x) => x.obj.id) } as never;
  log(state, `${src?.card.name}: ${state.players[player].name} sceglie chi attacca: ${si.map((x) => nm(state, x.obj)).join(', ') || 'nessuna creatura'}.`, player);
  return true;
} });
const scelto32 = (state: GameState) => { const d = st11(state).att32 as { k: string; ids: number[] } | undefined; return d?.k === combat32(state) ? d.ids : undefined; };
{
  const was = ACT31.allow;
  ACT31.allow = (state, x, d, pw) => { S32 = state; const l = scelto32(state); return !(l && !l.includes(x.obj.id)) && !pace(state) && (was?.(state, x, d, pw) ?? true); };
  const must = ACT31.must;
  ACT31.must = (x) => !!must?.(x) || (!!S32 && !!scelto32(S32)?.includes(x.obj.id));
}
/** L'ultima partita guardata (come in w31-activated-rt.ts): `must` non riceve lo stato. */
let S32: GameState | undefined;

/** Quanta forza passerebbe in più, per l'IA, se nessuno (o quasi) potesse bloccare. */
const spinta = (state: GameState, me: PlayerId): number => {
  if (state.active !== me) return 0;
  const l = state.attacks.length ? state.attacks.map((a) => findPerm(state, a.attacker)).filter(vivo) : state.step === 'main1' ? possibleAttackers(state, me) : [];
  return l.filter((a) => state.battlefield.some((b) => b.controller !== me && isCreature(b.obj) && canBlock(b, a, state))).reduce((n, a) => n + power(a), 0);
};

magia('Master Warcraft|You choose which creatures attack this turn', (s, me) => spinta(s, me) * 0.8, (c) => { scegli(c, { atk: true, blk: 'free' }); c.log(`${c.name()} sceglie chi attacca e chi blocca in questo turno.`); });
niente('Master Warcraft|You choose which creatures block this turn');
const ORDA = (c: Ctx) => { scegli(c, { blk: 'must', opp: true }); c.log(`Le creature degli avversari di ${c.name()} bloccano se possono, come sceglie ${c.name()}.`); };
A('Brutal Hordechief|{3}{R/W}{R/W}', ORDA);
vale({ 'Brutal Hordechief|{3}{R/W}{R/W}': (s, me) => (s.step === 'main1' && !scelte(s).some((x) => x.me === me && x.blk) && possibleAttackers(s, me).length > 1 ? spinta(s, me) * 0.5 : 0) });
L('Invasion Plans|The attacking player chooses how each creature blocks', (s) => x30(s, 'invas32', {}));
solo('Melee|Cast ~ only during your turn', 'melee32', (s, p) => s.active === p && (s.step === 'attack' || dopoAtt(s)));
magia('Melee|You choose which creatures block', (s, me) => spinta(s, me) * 0.8, (c) => {
  scegli(c, { blk: 'free', c: combat32(c.s) });
  watch(c, 'mischia32', { until: 'combat', once: false });
  c.log(`${c.name()} sceglie chi blocca in questo combattimento.`);
});
niente("Melee|Whenever a creature attacks and isn't blocked");
W('mischia32', (h) => h.ev.e === 'unblk', (c) => { const x = c.subP; if (!x) return; c.tap(x, false); outOfCombat(c, x); c.log(`${nm(c.s, x.obj)} viene STAPpata ed esce dal combattimento.`); });
magia("Berserker's Frenzy|Roll two d20", (s, me) => spinta(s, me) * 0.35, (c) => {
  const a = c.roll(20), b = c.roll(20);
  c.v.r = Math.max(a, b);
  if (c.v.r >= 15) { scegli(c, { blk: 'free' }); c.log(`${c.name()} sceglie chi blocca in questo turno.`); return; }
  // L'IA fa bloccare le creature altrui che morirebbero contro il suo attaccante più forte.
  const top = Math.max(0, ...c.creatures().map(power));
  const l = c.perms('creature').sort((x, y) => Number(y.controller !== c.me) - Number(x.controller !== c.me) || permValue0(y) - permValue0(x));
  c.ask('b', l.map((x) => `${nm(c.s, x.obj)} (${c.name(x.controller)})`), l.map((x) => x.obj.id), 0, l.length, l.flatMap((x, i) => (x.controller !== c.me && toughness(x) <= top && power(x) < 3 ? [i] : [])), 'quali creature devono bloccare in questo turno, se possono?');
}, (c) => { for (const x of c.got('b')) { bag(x).mb19 = JSON.stringify({ t: c.s.turn }); c.log(`${nm(c.s, x.obj)} deve bloccare in questo turno, se può.`); } });
niente("Berserker's Frenzy|1", "Berserker's Frenzy|15");

// ————— Camouflage: i bloccanti in pile, assegnate a caso —————

const camo = (state: GameState): boolean => st11(state).camo32 === state.turn;
solo('Camouflage|Cast ~ only during your declare attackers step', 'camo32', (s, p) => s.active === p && dopoAtt(s) && s.attacks.length > 0);
magia('Camouflage|This turn, instead of declaring blockers', (s, me) => (s.attacks.length > 1 ? spinta(s, me) * 0.35 : 0), (c) => { st11(c.s).camo32 = c.s.turn as never; c.log('In questo turno i difensori dividono i bloccanti in pile, assegnate a caso agli attaccanti.'); });
function pile(state: GameState, p: PlayerId, dichiara: Dichiara): boolean {
  const ats = difende(state, p), n = ats.length, bs = creaturesOf(state, p).filter((b) => ats.some((a) => canBlock(b, a, state)));
  const d = domande(state, `${combat32(state)}:${p}`);
  const src = src31(state, -32, 'Camouflage');
  const q = state.players[p];
  if (q.isHuman && n) for (const b of bs) {
    if (d.a[b.obj.id]) continue;
    askOpt10(state, p, src, { why: 'bl32', n: b.obj.id, options: ats.map((_, i) => `Pila ${i + 1}${bs.some((y) => d.a[y.obj.id]?.includes(i)) ? ` (con ${bs.filter((y) => d.a[y.obj.id]?.includes(i)).map((y) => nm(state, y.obj)).join(', ')})` : ''}`), min: 0, max: Math.min(n, 1 + extra(state, b)), ai: [] }, `${nm(state, b.obj)}: in quale pila di bloccanti va? (nessuna = non blocca; le pile vanno a caso alle ${n} creature attaccanti)`);
    return true;
  }
  // L'IA mette i bloccanti più robusti, uno per pila.
  const mie = q.isHuman ? undefined : new Map([...bs].sort((x, y) => toughness(y) - toughness(x)).slice(0, n).filter((b) => ats.filter((a) => canBlock(b, a, state) && (!uccide(a, b) || uccide(b, a))).length * 2 >= n || power(ats[0]) >= q.life).map((b, i) => [b.obj.id, [i]]));
  const r = rng(state), ord = ats.map((a) => a);
  r.shuffle(ord); saveRng(state, r);
  const out = bs.flatMap((b) => (mie ? mie.get(b.obj.id) ?? [] : d.a[b.obj.id] ?? []).flatMap((i) => (ord[i] && canBlock(b, ord[i], state) ? [{ blocker: b.obj.id, attacker: ord[i].obj.id }] : [])));
  ord.forEach((a, i) => { const l = bs.filter((b) => (mie ? mie.get(b.obj.id) : d.a[b.obj.id])?.includes(i)); if (l.length) log(state, `Camouflage: la pila ${l.map((b) => nm(state, b.obj)).join(', ')} va a ${nm(state, a.obj)}.`, p); });
  esegui(state, p, pota(state, out), 'pile', dichiara);
  return true;
}

// ————— Scambiare i blocchi —————

const bloccanti = (s: GameState, id: number) => s.blocks.filter((b) => b.attacker === id).map((b) => findPerm(s, b.blocker)).filter(vivo);
const bloccati = (s: GameState, id: number) => s.blocks.filter((b) => b.blocker === id).map((b) => findPerm(s, b.attacker)).filter(vivo);
/** `a` potrebbe essere bloccata da tutte queste creature insieme? */
const tutti = (s: GameState, a: Permanent, bs: Permanent[]) => { const m = a.obj.token ? 0 : scriptFor(a.obj.card).statics.maxBlockers ?? 0; return bs.every((b) => canBlock(b, a, s)) && !(bs.length === 1 && hasKw(a.obj, 'menace')) && !(m && bs.length > m); };
A('General Jarkeld', { tail: 'Activate only during the declare blockers step.' }, T31('attacking creature', (t) => t.s.blocks.some((b) => b.attacker === t.x?.obj.id), (c) => { c.v.a = c.t!.obj.id; }), T31('attacking creature', (t) => t.s.blocks.some((b) => b.attacker === t.x?.obj.id) && !t.prev.some((y) => y.kind === 'perm' && y.id === t.x?.obj.id), (c) => {
  const x = c.perm(c.v.a), y = c.t;
  if (!x || !y) return;
  const bx = bloccanti(c.s, x.obj.id), by = bloccanti(c.s, y.obj.id);
  if (!tutti(c.s, x, by) || !tutti(c.s, y, bx)) return c.log('Le due creature non possono scambiarsi i bloccanti.');
  const due = (b: { blocker: number }) => [x, y].every((z) => c.s.blocks.some((k) => k.blocker === b.blocker && k.attacker === z.obj.id));
  c.s.blocks = c.s.blocks.map((b) => (b.blocker < 0 || due(b) ? b : b.attacker === x.obj.id ? { ...b, attacker: y.obj.id } : b.attacker === y.obj.id ? { ...b, attacker: x.obj.id } : b));
  c.refresh();
  c.log(`${nm(c.s, x.obj)} e ${nm(c.s, y.obj)} si scambiano i bloccanti.`);
}));
A("Sorrow's Path|{T}", T31('blocking creature', (t) => t.x!.controller !== t.me, (c) => { c.v.a = c.t!.obj.id; c.v.p = c.t!.controller; }), T31('blocking creature', (t) => t.x!.controller !== t.me && t.prev.every((y) => y.kind !== 'perm' || (y.id !== t.x!.obj.id && findPerm(t.s, y.id)?.controller === t.x!.controller)), (c) => {
  const x = c.perm(c.v.a), y = c.t;
  if (!x || !y || x.controller !== y.controller) return;
  const ax = bloccati(c.s, x.obj.id), ay = bloccati(c.s, y.obj.id);
  const puo = (b: Permanent, l: Permanent[]) => l.length <= 1 + extra(c.s, b) && l.every((a) => tutti(c.s, a, [...bloccanti(c.s, a.obj.id).filter((z) => z !== x && z !== y), b]));
  if (!puo(x, ay) || !puo(y, ax)) return c.log('Le due creature non possono scambiarsi i blocchi.');
  c.s.blocks = [...c.s.blocks.filter((b) => b.blocker !== x.obj.id && b.blocker !== y.obj.id), ...ay.map((a) => ({ blocker: x.obj.id, attacker: a.obj.id })), ...ax.map((a) => ({ blocker: y.obj.id, attacker: a.obj.id }))];
  c.refresh();
  c.log(`${nm(c.s, x.obj)} e ${nm(c.s, y.obj)} si scambiano i blocchi.`);
  // Erano uscite dal combattimento: bloccano di nuovo.
  for (const [b, l] of [[x, ay], [y, ax]] as const) { fireTriggers(c.s, 'blocks15', [b]); for (const a of l) notePerm(c.s, 'blk', b, { q: a.controller, to: a.obj.id, toC: a.obj.card }); }
}));
K("Sorrow's Path|Whenever ~ becomes tapped", (c) => { c.dmg(c.me, 2); for (const x of c.creatures()) c.dmg(x, 2); });
A('Rimehorn Aurochs|{2}{S}', T('creature', (c) => { c.v.b = c.t!.obj.id; }, 'theirs'), T31('creature', () => true, (c) => {
  const b = c.perm(c.v.b), a = c.t;
  if (!a || !b) return;
  bag(b).mb19 = JSON.stringify({ t: c.s.turn, a: a.obj.id });
  c.log(`${nm(c.s, b.obj)} deve bloccare ${nm(c.s, a.obj)} in questo turno, se può.`);
}, { aim: 'mine' }));

// ————— Meandering Towershell: torna attaccando nel turno dopo —————

interface Torna { id: number; me: PlayerId; t: number; T?: number }
const torne = (state: GameState, p: PlayerId): Torna[] => ((st11(state).torna32 ?? []) as Torna[]).filter((x) => x.me === p && state.active === p && x.t < state.turn && (x.T === undefined || x.T === state.turn) && state.players.some((q) => q.exile.some((o) => o.id === x.id)));
/** Un permanente deve tornare in questa dichiarazione degli attaccanti: il combattimento si fa anche senza altri attaccanti. */
const torna32 = (state: GameState, p: PlayerId): boolean => torne(state, p).length > 0;
K('Meandering Towershell|Whenever ~ attacks', (c) => { const x = c.self; if (!x) return; const o = x.obj; if (c.exile(x) && c.pl(o.owner).exile.includes(o)) ((st11(c.s).torna32 ??= []) as Torna[]).push({ id: o.id, me: c.me, t: c.s.turn }); });
{
  const was = ACT31.turn;
  ACT31.turn = (state, p) => {
    was?.(state, p);
    const l = st11(state).torna32 as Torna[] | undefined;
    if (!l) return;
    for (const x of l) if (x.me === p && x.t < state.turn) x.T ??= state.turn;
    st11(state).torna32 = l.filter((x) => x.T === undefined || x.T === state.turn) as never;
  };
}
/** Appena dichiarati gli attaccanti: gli inneschi della sottofase e le bande. */
function dichiarati32(state: GameState, player: PlayerId): void {
  const l = torne(state, player);
  if (l.length) {
    st11(state).torna32 = ((st11(state).torna32 ?? []) as Torna[]).filter((x) => !l.includes(x)) as never;
    for (const x of l) {
      const o = state.players.flatMap((q) => q.exile).find((y) => y.id === x.id)!;
      state.stack.push({ id: state.nextId++, kind: 'trigger', source: o, controller: player, effects: structuredClone(eff30('Torna32 attaccando.')!), text: 'Torna sul campo TAPpata e attaccante.' });
    }
  }
  dopoAttacchi32(state, player);
}
S('Torna32 attaccando.', (c) => {
  const l = c.opps.flatMap((p) => [{ d: p, t: c.name(p) }, ...c.s.battlefield.filter((w) => (isType(w.obj, 'Planeswalker') && w.controller === p) || (isType(w.obj, 'Battle') && w.protector === p)).map((w) => ({ d: p, w: w.obj.id, t: `${nm(c.s, w.obj)} (${c.name(p)})` }))]);
  c.v.l = l;
  const best = l.map((_, i) => i).sort((a, b) => Number(l[b].t === c.name(l[b].d)) - Number(l[a].t === c.name(l[a].d)) || c.pl(l[a].d).life - c.pl(l[b].d).life)[0] ?? 0;
  c.opt('d', l.map((y) => y.t), { ai: best, txt: 'chi attacca tornando sul campo?' });
}, (c) => {
  const y = (c.v.l as { d: PlayerId; w?: number }[])[Math.max(0, c.i('d'))];
  const x = c.bf(c.s.players.flatMap((q) => q.exile).find((o) => o.id === c.src.id), c.me, { tapped: true });
  if (!x || !y || c.s.step !== 'block' || !isCreature(x.obj)) return;
  c.s.attacks.push({ attacker: x.obj.id, defender: y.d, ...(y.w !== undefined && { planeswalker: y.w }) });
  const n = c.s.players.length, ord = (p: PlayerId) => (p - c.s.active + n) % n;
  if (!c.s.pendingBlockers.includes(y.d)) c.s.pendingBlockers = [...c.s.pendingBlockers, y.d].sort((a, b) => ord(a) - ord(b));
  c.refresh();
});
/** Un combattimento che il giocatore non può saltare finendo il turno. */
function saltare32(state: GameState, p: PlayerId): void {
  if (state.step === 'main2' || !state.players[p].isHuman || state.attacks.length) return;
  if (torna32(state, p)) throw new IllegalAction('Vai prima al combattimento: Meandering Towershell torna attaccando.');
  const w = state.step === 'attack' && !scelto32(state)?.length ? undefined : scelte(state).filter((x) => x.atk).at(-1);
  if (w && w.me !== p && possibleAttackers(state, p).length) throw new IllegalAction(`Vai prima al combattimento: chi attacca lo sceglie ${state.players[w.me].name} (${w.nm}).`);
}

// ————— Winter's Chill —————

/** "X can't be greater than …": la X più alta permessa dalla carta. */
const tettoX32 = (state: GameState, p: PlayerId, o: CardObject, x: number): number => (scriptX29(o, 'nevi32') ? Math.min(x, nevi(state, p)) : x);
const nevi = (state: GameState, p: PlayerId): number => state.battlefield.filter((y) => y.controller === p && isLand(y.obj) && /\bSnow\b/.test(y.obj.card.typeLine)).length;
L("Winter's Chill|X can't be greater than", (s) => { (s.x11 ??= {}).nevi32 = 1; return true; });
magia("Winter's Chill|Choose X target attacking creatures", (s, me) => { const l = s.attacks.filter((a) => a.defender === me).map((a) => findPerm(s, a.attacker)).filter(vivo); return nevi(s, me) ? l.reduce((n, a) => n + power(a), 0) * 0.9 : 0; }, (c) => {
  const l = c.legal('attacking creature'), x = Math.min(c.item.x ?? c.src.xPaid ?? 0, nevi(c.s, c.me), l.length);
  if (x <= 0) return c.stop();
  c.pick('c', l, { min: x, max: x, bad: true, txt: `scegli ${x} creature attaccanti.` });
}, (c) => {
  for (const x of c.got('c')) {
    const p = x.controller, can = [1, 2].filter((n) => canPay(c, `{${n}}`, p));
    c.v[`p${x.obj.id}`] = can;
    if (can.length) c.opt(`p${x.obj.id}`, ['Non pagare (sarà distrutta)', ...can.map((n) => (n === 1 ? 'Paga {1} (niente danno da combattimento)' : 'Paga {2} (nessun effetto)'))], { p, ai: can.length, txt: `${nm(c.s, x.obj)}: quanto paghi?` });
  }
}, (c) => {
  for (const x of c.got('c')) {
    // Se nel frattempo il mana non basta più, si scende di un gradino.
    let n = c.i(`p${x.obj.id}`) > 0 ? (c.v[`p${x.obj.id}`] as number[])[c.i(`p${x.obj.id}`) - 1] : 0;
    while (n > 0 && !payNow(c, `{${n}}`, x.controller)) n--;
    if (!n) { c.log(`${nm(c.s, x.obj)} sarà distrutta alla fine del combattimento.`); c.later('eoc', 'distruggi32', x.obj.id); } else if (n === 1) { bag(x).noCombatDmg = c.s.turn; c.log(`Il danno da combattimento di ${nm(c.s, x.obj)}, inflitto e subito, è prevenuto.`); c.later('eoc', 'gelo32', x.obj.id); }
  }
});
L30('distruggi32', (c) => { c.destroy(c.subP); });
L30('gelo32', (c) => { if (c.subP?.x11) delete c.subP.x11.noCombatDmg; });

/**
 * Il motore non segnala che un permanente si TAPpa per pagare la propria abilità non di mana (activateAbility mette solo
 * `tapped = true`): per Sorrow's Path lo si dice qui. Se un giorno lo farà game.ts, questa riga va tolta.
 */
{ const was = ACT30.event; ACT30.event = (state, ev) => { was?.(state, ev); const x = ev.e === 'act30' && ev.o !== undefined ? findPerm(state, ev.o) : undefined; if (x?.tapped && x.obj.card.name === "Sorrow's Path") fireTriggers(state, 'becomesTapped', [x]); }; }

// ————— Effetti continui —————

H("Wirecat|~ can't attack or block", { on: (h, add) => { if (h.s.battlefield.some((x) => isType(x.obj, 'Enchantment'))) add(h.w.obj.id, { power: 0, toughness: 0, keywords: [], cantAttackOrBlock: true }); } });
H('Standard Bearer|While an opponent is choosing targets', { flag: true });

/** Peace Talks: "this turn and next turn". */
const pace = (state: GameState): boolean => { const t = st11(state).pace32 as number | undefined; return t !== undefined && state.turn - t >= 0 && state.turn - t <= 1; };
magia('Peace Talks|This turn and next turn', (s, me) => {
  const f = (p: PlayerId) => creaturesOf(s, p).reduce((n, x) => n + power(x), 0);
  const next = opponents(s, me).sort((a, b) => ((a.id - me + s.players.length) % s.players.length) - ((b.id - me + s.players.length) % s.players.length))[0];
  return s.step === 'main2' && next ? Math.min(6, (f(next.id) - f(me)) * 0.4) : 0;
}, (c) => { st11(c.s).pace32 = c.s.turn as never; c.log('In questo turno e nel prossimo le creature non attaccano e nessuno può essere bersagliato da magie o abilità attivate.'); });
/** Giocatori e permanenti non si possono bersagliare con magie e abilità attivate (gli inneschi sì). */
function bersagli32(state: GameState, source: CardObject | undefined, r: TargetRef[]): TargetRef[] {
  if (!pace(state)) return r;
  const top = trig29(state);
  return top?.kind === 'trigger' && top.source.id === source?.id ? r : r.filter((t) => t.kind === 'stack');
}

// ————— "… for that player to ignore this effect until end of turn" —————

const chiave = (w: number, p: PlayerId) => `ign32:${w}:${p}`;
const ignora = (state: GameState, w: number, p: PlayerId): boolean => st11(state)[chiave(w, p)] === state.turn;
const TESTO = 'per ignorare questo effetto fino a fine turno.';
S('Ignora32 fino a fine turno.', (c) => { st11(c.s)[chiave(c.src.id, c.me)] = c.s.turn as never; c.refresh(); });
/** È un'azione speciale: appena pagata vale, senza passare dalla pila. */
{
  const was = ACT30.event;
  ACT30.event = (state, ev) => {
    was?.(state, ev);
    if (ev.e !== 'activate') return;
    const i = state.stack.findIndex((y) => y.kind === 'ability' && y.source.id === ev.o && y.text.endsWith(TESTO));
    if (i < 0) return;
    const [it] = state.stack.splice(i, 1);
    st11(state)[chiave(it.source.id, it.controller)] = state.turn as never;
    log(state, `${state.players[it.controller].name} ignora ${it.source.card.name} fino a fine turno.`, it.controller);
    refreshAttachments(state);
  };
}
/** Aggiunge l'azione alla carta: la può fare chiunque, ma solo quando `gate` lo permette. */
function azione(script: CardScript, costo: string, che: string, gate: string): boolean {
  const s = sub16(`${costo}: Ignora32 fino a fine turno. Any player may activate this ability.`, false);
  if (!s || s.activated.length !== 1) return false;
  script.activated.push({ ...s.activated[0], requires10: codice(gate), text: `${che} ${TESTO}` } as never);
  return true;
}
const momento = (s: GameState, p: PlayerId) => s.active === p || dopoAtt(s);
quando.set('maledetto32', (s, p, w) => { const h = w && findPerm(s, findPerm(s, w.obj.id)?.attachedTo ?? -1); return !!h && h.controller === p && !ignora(s, w!.obj.id, p) && (momento(s, p) || !!scriptFor(h.obj.card).activated.length); });
const piu = (s: GameState, p: PlayerId): boolean => { const n = (q: PlayerId) => s.battlefield.filter((x) => x.controller === q).length; return s.players.every((q) => q.id === p || q.lost || n(q.id) < n(p)); };
const frenato = (o: CardObject) => isLand(o) || ['Artifact', 'Creature', 'Enchantment'].some((t) => isType(o, t));
quando.set('frenato32', (s, p, w) => !!w && !ignora(s, w.obj.id, p) && piu(s, p) && (s.active === p || s.players[p].hand.some((o) => frenato(o) && !isLand(o) && isInstantSpeed(o))));
/** L'Aura ferma la creatura, finché chi la controlla non ha pagato in questo turno. */
const AURA = { on: (h: { s: GameState; w: Permanent }, add: (id: number, b: { power: number; toughness: number; keywords: []; cantAttackOrBlock: boolean }) => void) => { const x = findPerm(h.s, h.w.attachedTo ?? -1); if (x && !ignora(h.s, h.w.obj.id, x.controller)) add(x.obj.id, { power: 0, toughness: 0, keywords: [], cantAttackOrBlock: true }); } };
const COPPIE: [string, string, string][] = [["Volrath's Curse", 'Sacrifice a permanent', 'Sacrifica un permanente'], ['Lost in Thought', 'Exile three cards from your graveyard', 'Esilia tre carte dal tuo cimitero']];
defineFirstLine((script, line) => {
  const c = COPPIE.find(([n]) => n === cur29()?.name);
  if (!c || !line.startsWith("Enchanted creature can't attack or block, and its activated abilities can't be activated.") || !azione(script, c[1], c[2], 'maledetto32')) return false;
  return x30(script, 'h312', { k: 'aura32' });
});
hook('aura32', AURA as never);
{ const was = ACT30.noAct; ACT30.noAct = (state, x) => !!was?.(state, x) || state.battlefield.some((w) => w.attachedTo === x.obj.id && !w.obj.faceDown && String(scriptX29(w.obj, 'h312') ?? '').includes('"aura32') && !ignora(state, w.obj.id, x.controller)); }
L('Damping Engine|A player who controls more permanents', (s) => azione(s, 'Sacrifice a permanent', 'Sacrifica un permanente', 'frenato32') && x30(s, 'freno32', {}));
{ const was = ACT31.noCast; ACT31.noCast = (state, p, o) => !!was?.(state, p, o) || (frenato(o) && rules30<object>(state, 'freno32').some(([w]) => !ignora(state, w.obj.id, p)) && piu(state, p)); }
/** L'IA paga per ignorare l'effetto quando le conviene: prima di attaccare con una buona creatura, o se non può giocare nulla. */
{
  const was = ACT31.decide;
  ACT31.decide = (state, me) => {
    const a = was?.(state, me);
    if (a || state.active !== me || state.step !== 'main1' || state.stack.length || state.waitingFor !== me) return a;
    for (const w of state.battlefield) {
      const sc = scriptX29(w.obj, 'h312') || scriptX29(w.obj, 'freno32');
      if (!sc) continue;
      const ab = activatableAbilities(state, me, w).find((y) => y.ability.text.endsWith(TESTO));
      if (!ab) continue;
      const mine = state.battlefield.filter((x) => x.controller === me && x !== w).sort((x, y) => prezzo(state, x) - prezzo(state, y));
      const host = findPerm(state, w.attachedTo ?? -1), gy = /cimitero/.test(ab.ability.text);
      const guadagno = host ? (host.tapped || host.enteredTurn >= state.turn ? 0 : power(host)) : state.players[me].hand.filter((o) => frenato(o) && (isLand(o) || !!planPayment(state, me, { generic: o.card.cmc, pips: [] }))).length * 2.5;
      const vitt = mine.find((x) => x !== host);
      if (gy ? guadagno < 3 : !vitt || guadagno <= prezzo(state, vitt) + 1) continue;
      return { type: 'activate', perm: w.obj.id, ability: ab.index, cost17: [gy ? state.players[me].graveyard.slice(0, 3).map((o) => o.id) : [vitt!.obj.id]] };
    }
    return undefined;
  };
}
const prezzo = (state: GameState, x: Permanent): number => (isLand(x.obj) ? (state.battlefield.filter((y) => y.controller === x.controller && isLand(y.obj)).length > 6 ? 1.5 : 5) : permValue0(x) + (x.obj.isCommander ? 20 : 0) + (x.obj.token || x.obj.isToken ? 0 : 1));

// ————— Space Beleren: i settori —————

const SETTORI = ['alfa', 'beta', 'gamma'];
const settore = (x: Permanent): number | undefined => x.x11?.sett32 as number | undefined;
for (const r of ['~ sculptor', 'Space sculptor']) L(`Space Beleren|${r}`, (s) => x30(s, 'sett32', {}));
const metti = (state: GameState, x: Permanent, i: number) => { bag(x).sett32 = i; log(state, `${nm(state, x.obj)} va nel settore ${SETTORI[i]}.`, x.controller); };
defineEffect({ id: 'sett32', resolve: () => true, pick: ({ state, choice, picks }) => {
  const l = (choice.ids ?? []).map((i) => findPerm(state, i)).filter((x): x is Permanent => !!x && settore(x) === undefined), i = picks[0] ?? 0;
  if (i < 3) for (const x of l) metti(state, x, i); else st11(state).unaPerUna32 = l.map((x) => x.obj.id) as never;
  return true;
} });
/** Azione basata sullo stato: ogni creatura senza settore ne riceve uno da chi la controlla (prima chi non controlla lo scultore). */
SBA31.push((state) => {
  const w = rules30<object>(state, 'sett32').map(([x]) => x);
  if (!w.length) { for (const x of state.battlefield) if (x.x11?.sett32 !== undefined) { delete x.x11.sett32; delete st11(state).confini32; } return; }
  if (state.stack.some((i) => i.choice?.kind === 'opt' && i.choice.why === 'sett32')) return;
  const senza = state.battlefield.filter((x) => isCreature(x.obj) && settore(x) === undefined);
  if (!senza.length) return;
  const n = state.players.length, ord = (p: PlayerId) => (p - state.active + n) % n, ctl = new Set(w.map((x) => x.controller));
  for (const g of [false, true]) {
    const ps = [...new Set(senza.map((x) => x.controller))].filter((p) => ctl.has(p) === g).sort((a, b) => ord(a) - ord(b));
    let attesa = false;
    for (const p of ps) {
      const l = senza.filter((x) => x.controller === p);
      if (!state.players[p].isHuman) { for (const x of l) metti(state, x, menoPieno(state, p)); continue; }
      const una = ((st11(state).unaPerUna32 ?? []) as number[]).some((i) => l.some((x) => x.obj.id === i));
      const q = una || l.length === 1 ? [l[0]] : l;
      askOpt10(state, p, w[0].obj, { why: 'sett32', options: q.length > 1 ? [...SETTORI.map((s) => `Tutte in ${s}`), 'Una per una'] : SETTORI.map((s) => `Settore ${s}`), min: 1, max: 1, ai: [0], n: 0, ids: q.map((x) => x.obj.id) }, q.length > 1 ? `in quale settore metti le tue ${q.length} creature senza settore?` : `in quale settore metti ${nm(state, q[0].obj)}?`);
      attesa = true;
    }
    if (attesa) return;
  }
});
/** Il settore in cui quel giocatore ha meno creature: così può bloccare ovunque. */
const menoPieno = (state: GameState, p: PlayerId): number => { const n = [0, 1, 2].map((i) => state.battlefield.filter((x) => x.controller === p && settore(x) === i).length); return n.indexOf(Math.min(...n)); };
A('Space Beleren|+1', (c) => { st11(c.s).confini32 = c.s.turn as never; c.log('In questo turno le creature si bloccano solo nello stesso settore.'); });
{ const was = ACT31.noBlock; ACT31.noBlock = (state, b, a) => !!was?.(state, b, a) || (st11(state).confini32 === state.turn && settore(a) !== undefined && settore(b) !== settore(a)); }
const nel = (c: Ctx, i: number) => c.perms('creature').filter((x) => settore(x) === i);
const chiedi = (c: Ctx, v: (x: Permanent) => number, txt: string) => { const p = [0, 1, 2].map((i) => nel(c, i).reduce((n, x) => n + v(x), 0)); c.opt('s', [0, 1, 2].map((i) => `Settore ${SETTORI[i]} (${nel(c, i).filter((x) => x.controller === c.me).length} tue, ${nel(c, i).filter((x) => x.controller !== c.me).length} altrui)`), { ai: p.indexOf(Math.max(...p)), txt }); };
for (const m of ['−', '-', '–']) {
  A(`Space Beleren|${m}1`, (c) => chiedi(c, (x) => (x.controller === c.me ? 1 : -1), 'in quale settore ogni creatura riceve un segnalino +1/+1?'), (c) => { for (const x of nel(c, c.i('s'))) c.ctr(x, '+1/+1'); });
  A(`Space Beleren|${m}5`, (c) => chiedi(c, (x) => (x.controller === c.me ? -1 : 1) * permValue0(x), 'quale settore distruggi?'), (c) => { for (const x of nel(c, c.i('s'))) c.destroy(x); });
}
const saldo = (s: GameState, me: PlayerId, v: (x: Permanent) => number) => Math.max(0, ...[0, 1, 2].map((i) => s.battlefield.filter((x) => isCreature(x.obj) && settore(x) === i).reduce((n, x) => n + v(x) * (x.controller === me ? 1 : -1), 0)));
vale({ 'Space Beleren|+1': 1, 'Space Beleren|−1': (s, me) => saldo(s, me, () => 1) * 1.2, 'Space Beleren|−5': (s, me) => Math.max(0, ...[0, 1, 2].map((i) => s.battlefield.filter((x) => isCreature(x.obj) && settore(x) === i).reduce((n, x) => n + permValue0(x) * (x.controller === me ? -1.2 : 1), 0))) });

Object.assign(B32, { attacchi: attacchi32, torna: torna32, dichiarati: dichiarati32, blocchi: blocchi32, obblighi: obblighi32, bande: bande32, danni: danni32, altri: altri32, daAtt: daAtt32, daBlo: daBlo32, saltare: saltare32, tettoX: tettoX32, bersagli: bersagli32 } satisfies typeof B32);
