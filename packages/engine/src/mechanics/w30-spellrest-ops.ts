/** Ondata 30, spellrest: passi in più per i programmi di w30-spellrest-lib.ts. */
import { coin312 } from './w31-statics2-lib.ts';
import { alivePlayers, castCopy12, castFreeAsAbility, cmcOf, colorsOf, creatureTypesFor, findPerm, hasSubtype, isCreature, isLand, isType, log, nm, opponents, permValue0, power, refreshAttachments, removePermanent, rng, saveRng, st11, toughness } from '../game.ts';
import { copySpell } from './copies.ts';
import type { CardObject, Permanent, PlayerId } from '../types.ts';
import { INNER, anyObj, ask, bestCards, ids, label, num, objOf, pls, targetable } from './w29-spells-run.ts';
import type { Num, Run } from './w29-spells-run.ts';
import { log28, note } from './turn-log.ts';
import { becomeCard } from './become-copy.ts';
import { takeControl } from './control.ts';
import type { Ev } from './turn-log.ts';
import { legalTargets } from '../game.ts';
import { c9 } from './w30-reg-spellrest.ts';
import { next } from './w30-spellrest-lib.ts';
import type { S } from './w30-spellrest-lib.ts';

/** Il registro di questo turno. */
export const turno = (r: Run): Ev[] => log28(r.state).ev;
export const turnoPrima = (r: Run): Ev[] => log28(r.state).prev;
/** Il primo giocatore di `v`. */
export const uno = (r: Run, v: string): PlayerId | undefined => pls(r, v)[0];
export const campo = (r: Run, f: (x: Permanent) => boolean): number[] => r.state.battlefield.filter(f).map((x) => x.obj.id);
export const obj = (r: Run, id: number): CardObject | undefined => objOf(r, id);
export const inOrdine = (r: Run, ps: PlayerId[], da = r.player): PlayerId[] => { const n = r.state.players.length; return [...ps].sort((a, b) => ((a - da + n) % n) - ((b - da + n) % n)); };

/** Chiede a `by` di scegliere permanenti: l'IA prende quelli col punteggio più alto (`score`), solo se positivo oltre il minimo. */
export function askPerms(r: Run, by: PlayerId, v: string, xs: Permanent[], min: number, max: number, score: (x: Permanent) => number, txt: string) {
  const l = [...xs].sort((a, b) => score(b) - score(a));
  const k = Math.max(Math.min(min, l.length), Math.min(max, l.filter((x) => score(x) > 0).length));
  r.c.o[v] = [];
  if (!l.length || max <= 0) return;
  ask(r, by, v, l.map((x) => label(r, x)), l.map((x) => x.obj.id), Math.min(min, l.length), Math.min(max, l.length), [...Array(k).keys()], txt);
}
export function askCards(r: Run, by: PlayerId, v: string, cs: CardObject[], min: number, max: number, score: (o: CardObject) => number, txt: string) {
  const l = [...cs].sort((a, b) => score(b) - score(a));
  const k = Math.max(Math.min(min, l.length), Math.min(max, l.filter((o) => score(o) > 0).length));
  r.c.o[v] = [];
  if (!l.length || max <= 0) return;
  ask(r, by, v, l.map((o) => o.card.name), l.map((o) => o.id), Math.min(min, l.length), Math.min(max, l.length), [...Array(k).keys()], txt);
}
export const cardVal = (o: CardObject): number => (isLand(o) ? 1 : 1 + cmcOf(o));
/** Quanto vale un permanente per `p` (negativo se è di un altro). */
export const suo = (p: PlayerId) => (x: Permanent): number => (x.controller === p ? permValue0(x) + 0.1 : -permValue0(x) - 0.1);
export const altrui = (p: PlayerId) => (x: Permanent): number => -suo(p)(x);

// "Up to X targets": creature, planeswalker e giocatori insieme. In `o[v]` i permanenti, in `p[v]` i giocatori.
export const anyT = (v: string, n: S | number | string, o: S = {}): S => ({ op: 'any30', v, min: 0, max: n, ...o });
INNER.any30 = (r, s) => {
  const t = legalTargets(r.state, r.player, c9('x29', { target: 'any' }), r.source).filter((x) => x.kind !== 'stack');
  const val = (x: (typeof t)[0]) => { if (x.kind === 'player') return x.id === r.player ? -50 : 3 + (40 - r.state.players[x.id].life) / 20; const y = findPerm(r.state, x.id)!; return y.controller === r.player ? -20 : permValue0(y); };
  t.sort((a, b) => val(b) - val(a));
  const max = Math.min(num(r, s.max), t.length), aiMax = s.pochi ? 1 : max;
  r.c.o[s.v] = []; r.c.p[s.v] = [];
  if (max <= 0) return;
  next(r, { op: 'any30go', v: s.v });
  // I giocatori si distinguono dai permanenti col segno.
  ask(r, r.player, 'any30', t.map((x) => (x.kind === 'player' ? r.state.players[x.id].name : label(r, findPerm(r.state, x.id)!))), t.map((x) => (x.kind === 'player' ? -1 - x.id : x.id)), Math.min(num(r, s.min), max), max, [...Array(Math.max(1, Math.min(aiMax, t.filter((x) => val(x) > 0).length))).keys()], s.txt ?? 'scegli i bersagli.');
};
INNER.any30go = (r, s) => { const l = r.c.o.any30 ?? []; r.c.o[s.v] = l.filter((i) => i >= 0); r.c.p[s.v] = l.filter((i) => i < 0).map((i) => -1 - i); };
/** Divide `n` (danni, prevenzioni…) fra i bersagli scelti: uno per volta, partendo da uno a testa. Il risultato è in `n['q:<id>']`. */
INNER.dividi30 = (r, s) => {
  const list = [...ids(r, s.v), ...(r.c.p[s.v] ?? []).map((p) => -1 - p)];
  let n = num(r, s.n);
  for (const i of list) r.c.n[`q:${i}`] = 0;
  if (!list.length || n <= 0) return;
  if (!r.state.players[r.player].isHuman) {
    // L'IA dà a ogni creatura il danno che la uccide, il resto ai giocatori.
    const need = (i: number) => { const x = i >= 0 ? findPerm(r.state, i) : undefined; return x ? (isCreature(x.obj) ? Math.max(1, toughness(x) - x.damage) : x.loyalty ?? 1) : 1; };
    for (const i of list) if (n > 0) { r.c.n[`q:${i}`] = 1; n--; }
    for (const i of list) while (n > 0 && r.c.n[`q:${i}`] < need(i)) { r.c.n[`q:${i}`]++; n--; }
    const last = list.find((i) => i < 0) ?? list[0];
    r.c.n[`q:${last}`] += n;
    return;
  }
  const steps: S[] = [];
  const nome = (i: number) => (i < 0 ? r.state.players[-1 - i].name : label(r, findPerm(r.state, i)!));
  const left = list.slice(1);
  r.c.n.resto30 = n - left.length;
  // A ogni bersaglio, in ordine, quanto; l'ultimo prende quel che resta.
  list.forEach((i, k) => {
    const dopo = list.length - 1 - k;
    if (dopo) steps.push({ op: 'numopt', v: 'q', min: 1, max: { k: 'var', v: 'resto30' }, txt: `quanto a ${nome(i)}?`, ai: 'max' }, { op: 'q30', i });
    else steps.push({ op: 'q30', i, all: true });
  });
  next(r, ...steps);
};
INNER.q30 = (r, s) => { const v = s.all ? r.c.n.resto30 : r.c.n.q; r.c.n[`q:${s.i}`] = v; r.c.n.resto30 = r.c.n.resto30 - v + (s.all ? 0 : 1); };
export const quota = (r: Run, v: string): [{ kind: 'perm' | 'player'; id: number }, number][] => [...ids(r, v).map((i) => [{ kind: 'perm' as const, id: i }, r.c.n[`q:${i}`] ?? 0] as [{ kind: 'perm' | 'player'; id: number }, number]), ...(r.c.p[v] ?? []).map((p) => [{ kind: 'player' as const, id: p }, r.c.n[`q:${-1 - p}`] ?? 0] as [{ kind: 'perm' | 'player'; id: number }, number])];

// ————— Tipi di creatura —————
const subs = (o: CardObject) => (isType(o, 'Creature') ? (o.card.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter((w) => /^[A-Z]/.test(w) && !/^(?:Equipment|Vehicle|Saga|Aura|Clue|Food|Treasure)$/.test(w)) : []);
/** Un tipo di creatura, aggiunto all'elenco `v`. `how`: da cosa sceglie l'IA (il proprio campo, il cimitero, le creature degli altri). */
export const askType = (by: string, v: string, how: 'mine' | 'grave' | 'opp' | 'any' = 'any'): S => ({ op: 'tipo30', by, v, how });
export const typesIn = (r: Run, v: string): string[] => (r.c.s[v] ?? '').split('|').filter(Boolean);
INNER.tipo30 = (r, s) => {
  const by = uno(r, s.by);
  if (by === undefined) return;
  const n = new Map<string, number>();
  const count = (o: CardObject, k: number) => { for (const t of new Set(subs(o))) n.set(t, (n.get(t) ?? 0) + k); };
  for (const x of r.state.battlefield) if (s.how !== 'grave') count(x.obj, (x.controller === by ? 1 : -1) * (s.how === 'opp' ? -1 : s.how === 'mine' && x.controller !== by ? 0 : 1));
  if (s.how === 'grave') for (const o of r.state.players[by].graveyard) count(o, cmcOf(o) + 1);
  const base = creatureTypesFor(r.state, by);
  const l = [...new Set([...[...n].sort((a, b) => b[1] - a[1]).map(([t]) => t), ...base])];
  next(r, { op: 'tipogo30', v: s.v, options: l });
  ask(r, by, 'tipo30', l, undefined, 1, 1, [0], 'scegli un tipo di creatura.');
};
INNER.tipogo30 = (r, s) => { const t = s.options[Math.max(0, r.c.n.tipo30 ?? 0)]; r.c.s[s.v] = [...typesIn(r, s.v), t].join('|'); log(r.state, `Tipo scelto: ${t}.`, r.player); };
export const ofTypes = (r: Run, v: string, o: CardObject): boolean => typesIn(r, v).some((t) => hasSubtype(o, t));
export const CTYPES30 = subs;

// ————— Carte —————
/** Rivela le carte di un insieme (con `priv` le vede solo chi controlla la magia: nel registro non compaiono). */
INNER.mostra = (r, s) => { const l = ids(r, s.v).map((id) => anyObj(r, id)?.card.name).filter(Boolean); if (l.length && !s.priv) { r.c.s.shown = '1'; log(r.state, `Carte rivelate: ${l.join(', ')}.`, r.player, ids(r, s.v).map((id) => anyObj(r, id))); } };
/** In cima al grimorio, nell'ordine voluto. */
INNER.cima = (r, s) => next(r, { op: 'order', v: s.v }, { op: 'move', v: s.v, to: 'top' });
INNER.inEsilio = (r, s) => { r.c.o[s.v] = ids(r, s.v).filter((id) => r.state.players.some((q) => q.exile.some((o) => o.id === id))); };
/** Esilia dalla cima finché il valore di mana totale non arriva a `n`. */
INNER.exuntil = (r, s) => {
  const out: number[] = [], n = num(r, s.n as Num);
  for (const p of pls(r, s.pv)) { let t = 0; for (const o of r.state.players[p].library) { if (t >= n) break; t += cmcOf(o); out.push(o.id); } }
  r.c.o[s.v] = out;
  next(r, { op: 'mostra', v: s.v }, { op: 'move', v: s.v, to: 'exile' });
};
/** "Any number of creatures they control with total power N or less". */
INNER.forti = (r, s) => {
  const by = uno(r, s.by);
  r.c.o[s.v] = [];
  if (by === undefined) return;
  const xs = r.state.battlefield.filter((x) => x.controller === by && isCreature(x.obj));
  let left = s.tot as number;
  const keep = [...xs].sort((a, b) => permValue0(b) - permValue0(a)).filter((x) => { const p = Math.max(0, power(x)); if (p > left) return false; left -= p; return true; });
  next(r, { op: 'forti2', v: s.v, tot: s.tot });
  askPerms(r, by, s.v, xs, 0, xs.length, (x) => (keep.includes(x) ? 1 + permValue0(x) : -1), `scegli creature con forza totale ${s.tot} o meno (le altre si sacrificano; quelle di troppo non contano).`);
};
INNER.forti2 = (r, s) => { let left = s.tot as number; r.c.o[s.v] = ids(r, s.v).filter((id) => { const x = findPerm(r.state, id); const p = x ? Math.max(0, power(x)) : 0; if (p > left) return false; left -= p; return true; }); };
/** Per ogni tipo di carta, al più una carta di quel tipo da `from`. */
INNER.pertipo = (r, s) => {
  r.c.o[s.v] = r.c.o[s.v] ?? [];
  const [t, ...rest] = s.tipi as string[];
  if (!t) return;
  next(r, { op: 'join', v: s.v, from: [s.v, 'pt30'] }, { ...s, tipi: rest });
  const cs = ids(r, s.from).filter((id) => !ids(r, s.v).includes(id)).map((id) => objOf(r, id)).filter((o): o is CardObject => !!o && isType(o, t));
  r.c.o.pt30 = [];
  if (cs.length) askCards(r, r.player, 'pt30', cs, 0, 1, cardVal, `scegli una carta di tipo ${t} (facoltativo).`);
};
/** Cosa succede a ogni permanente col proprio numero (danni divisi). */
export const nomi = (r: Run, v: string): string => ids(r, v).map((id) => { const x = findPerm(r.state, id); return x ? nm(r.state, x.obj) : anyObj(r, id)?.card.name; }).join(', ');
export { alivePlayers, bestCards, colorsOf, opponents, targetable };

// ————— Altri passi —————
/** Assegna l'Equipaggiamento o l'Aura `v` alla creatura `a`. */
INNER.attacca30 = (r, s) => { const e = findPerm(r.state, ids(r, s.v)[0] ?? -1), h = findPerm(r.state, ids(r, s.a)[0] ?? -1); if (!e || !h || e === h) return; e.attachedTo = h.obj.id; log(r.state, `${nm(r.state, e.obj)} viene assegnato a ${nm(r.state, h.obj)}.`, r.player); refreshAttachments(r.state); };
/** "You may play N additional lands this turn". */
INNER.terre30 = (r, s) => { const q = r.state.players[r.player]; q.extraLands = (q.extraLands ?? 0) + Math.max(0, num(r, s.n)); };
/** Lancia adesso, senza pagare, le carte dell'insieme; poi vanno in esilio. */
INNER.castora30 = (r, s) => { r.c.o.cast = [...ids(r, s.v)]; next(r, { op: 'castgo', v: 'cast', from: s.v, ex: s.ex !== false }); };
/** "You may cast it this turn. If it would be put into your graveyard, exile it instead": la carta resta nel cimitero. */
INNER.gioca30 = (r, s) => { for (const id of ids(r, s.v)) { const o = objOf(r, id); if (!o) continue; ((st11(r.state).gy30 ??= []) as { p: number; id: number; t: number }[]).push({ p: r.player, id, t: r.state.turn }); log(r.state, `${r.state.players[r.player].name} può lanciare ${o.card.name} dal cimitero in questo turno.`, r.player); } };
/** Copia la magia dell'evento per chi l'ha lanciata. */
INNER.copiaev30 = (r) => { const id = r.item?.subject; const it = r.state.stack.find((y) => y.source.id === id && (y.kind === 'spell' || y.castFree)); if (it) copySpell(r.state, it.controller, r.source, it); };
/** Una pila a faccia in giù (`a`) e una scoperta (`b`): chi sceglie vede solo la seconda. */
INNER.coperta30 = (r, s) => {
  const by = uno(r, s.by) ?? r.player;
  const nA = ids(r, s.a).length, sb = ids(r, s.b).map((id) => anyObj(r, id)!).filter(Boolean);
  const vb = sb.reduce((t, o) => t + cardVal(o), 0);
  next(r, { op: 'pilego', a: s.a, b: s.b, out: s.out, rest: s.rest });
  // Una carta coperta vale in media quanto una carta qualunque.
  ask(r, by, 'pila', [`Pila coperta (${nA} carte)`, `Pila scoperta: ${sb.map((o) => o.card.name).join(', ') || 'vuota'}`], undefined, 1, 1, [(nA * 3 >= vb) !== !!s.male ? 0 : 1], s.male ? "quale pila va in mano all'altro?" : 'quale pila vai a prendere in mano?');
};
// ————— Pila —————
/** Toglie dalla pila un'abilità (o una magia lanciata gratis) neutralizzandola. */
INNER.viapila30 = (r, s) => { const it = r.state.stack.find((y) => y.id === s.id); if (!it) return; r.state.stack.splice(r.state.stack.indexOf(it), 1); if (it.castFree && !it.copy) r.state.players[it.source.owner].graveyard.push(it.source); r.c.n.neu = (r.c.n.neu ?? 0) + 1; log(r.state, `${nm(r.state, it.source)}: neutralizzata.`, it.controller); };
INNER.neutra30 = (r, s) => { r.c.o.nn = []; r.c.n['st:nn'] = s.id; const it = r.state.stack.find((y) => y.id === s.id); if (it) r.c.o.nn = [it.source.id]; next(r, { op: 'ctrspell', v: 'nn' }, { op: 'conta30' }); };
INNER.conta30 = (r) => { r.c.n.neu = (r.c.n.neu ?? 0) + ids(r, 'ctd').length; };
INNER.via30 = (r, s) => { const it = r.state.stack.find((y) => y.id === s.id); if (!it) return; r.state.stack.splice(r.state.stack.indexOf(it), 1); if (!it.copy && !it.source.x11?.copy) r.state.players[it.source.owner].exile.push(it.source); log(r.state, `${nm(r.state, it.source)} va in esilio dalla pila.`, r.player); };
/** Un comandante torna nella zona di comando. */
INNER.comando30 = (r, s) => { const y = findPerm(r.state, s.id); if (!y) return; removePermanent(r.state, y, 'exile'); const q = r.state.players[y.obj.owner]; if (q.exile.includes(y.obj)) { q.exile.splice(q.exile.indexOf(y.obj), 1); q.commandZone.push(y.obj); } log(r.state, `${y.obj.card.name} torna nella zona di comando.`, q.id); };
/** Incantesimi che entrano: le Aure scelgono una creatura da incantare (se ce n'è una adatta), altrimenti restano dove sono. */
INNER.aure30 = (r, s) => {
  const v = ids(r, s.v).map((id) => objOf(r, id)).filter((o): o is CardObject => !!o);
  r.c.o[s.v] = v.filter((o) => !isType(o, 'Aura')).map((o) => o.id);
  next(r, { op: 'move', v: s.v, to: 'bf' });
};

// ————— Caso, copie, equipaggiamenti —————
export function caso<T>(r: Run, l: T[]): T | undefined { if (!l.length) return undefined; const g = rng(r.state); const x = l[g.int(l.length)]; saveRng(r.state, g); return x; }
/** Lancia una moneta: vero se chi controlla la magia vince. */
export function moneta(r: Run): boolean { const g = rng(r.state); const w = g.next() < 0.5 || coin312(r.state, r.player); saveRng(r.state, g); log(r.state, `${r.state.players[r.player].name} lancia una moneta e ${w ? 'vince' : 'perde'}.`, r.player); note(r.state, { e: 'coin', p: r.player, f: w ? 'win' : 'lose' }); return w; }
/** La magia nel cimitero va in esilio; senza di lei il resto non succede. */
INNER.fuorigy30 = (r) => { const q = r.state.players[r.source.owner]; const i = q.graveyard.indexOf(r.source); if (i < 0) { r.c.q = []; return; } q.graveyard.splice(i, 1); q.exile.push(r.source); log(r.state, `${r.source.card.name} va in esilio dal cimitero.`, r.player); };
/** I permanenti di `v` diventano copie di `di` fino a fine turno. */
INNER.copiati30 = (r, s) => { const m = findPerm(r.state, ids(r, s.di)[0] ?? -1); if (!m || m.obj.faceDown) return; const c = m.obj.card; for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (!x || x === m) continue; if (x.obj.token || m.obj.token) continue; becomeCard(r.state, x, { ...c, id: `${c.id}:copia30:${id}` }, true); } log(r.state, `Le altre creature diventano copie di ${c.name} fino a fine turno.`, r.player); };
INNER.ctlcaso30 = (r, s) => { const x = findPerm(r.state, s.id); const p = caso(r, alivePlayers(r.state).map((q) => q.id)); if (x && p !== undefined && x.controller !== p) takeControl(r.state, p, x); };
/** "You may exile ~ and four cards named ~ from your graveyard": le carte `Approach`. */
INNER.approccio30 = (r, s) => {
  const g = r.state.players[r.player].graveyard.filter((o) => o.card.name === r.source.card.name && o !== r.source).slice(0, 4);
  if (g.length < 4 || r.source.x11?.copy) return;
  r.c.o.quattro = g.map((o) => o.id);
  next(r, { op: 'may', txt: `esili questa magia e quattro ${r.source.card.name} per cercare un ${s.tipo}?`, t: [{ op: 'move', v: 'quattro', to: 'exile' }, { op: 'effp', pv: 'you', e: [c9('exSelf20')] }, { op: 'zpick', v: 'l', z: 'lib', pv: 'you', g: { sp: `${s.tipo} creature` }, min: 0, max: 1 }, { op: 'move', v: 'l', to: 'bf', ctl: 'you' }, { op: 'shuf', pv: 'you' }] });
};
/** "For each of those tokens, you may attach an Equipment you control to it". */
INNER.equipaggia30 = (r, s) => next(r, { op: 'for', v: s.v, as: 'it', body: [{ op: 'equi30' }, { op: 'attacca30', v: 'eq', a: 'it' }] });
INNER.equi30 = (r) => { const x = findPerm(r.state, ids(r, 'it')[0] ?? -1); r.c.o.eq = []; if (!x) return; const l = r.state.battlefield.filter((y) => y.controller === r.player && hasSubtype(y.obj, 'Equipment') && y.attachedTo !== x.obj.id); askPerms(r, r.player, 'eq', l, 0, 1, (y) => (y.attachedTo === undefined ? 1 : -1), `quale Equipaggiamento assegni a ${nm(r.state, x.obj)}?`); };

// ————— Altre azioni —————
/** Le creature di `v` entrano TAPpate e attaccanti (se c'è un combattimento in corso). */
INNER.attaccano30 = (r, s) => {
  const g = r.source.x11?.sneak30 as { defender: PlayerId; planeswalker?: number } | undefined;
  for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (!x) continue; x.tapped = true; if (g && r.state.step === 'block' && !r.state.players[g.defender].lost) r.state.attacks.push({ attacker: id, defender: g.defender }); }
};
/** "Unless any player pays {N}": in ordine di turno; `n.pagato` = 1 se qualcuno ha pagato. */
INNER.chiunquepaga30 = (r, s) => {
  r.c.n.pagato = 0;
  const bene = !!s.vuole;
  next(r, ...inOrdine(r, alivePlayers(r.state).map((q) => q.id)).flatMap((p) => { r.c.p[`cq${p}`] = [p]; return [{ op: 'if', c: { k: 'cmp', a: { k: 'var', v: 'pagato' }, op: '=', b: 0 }, t: r.state.players[p].isHuman || (p === r.player) === bene ? [{ op: 'unless', pv: `cq${p}`, mana: s.mana, t: [{ op: 'let', v: 'pagato', n: 1 }], e: [] }] : [] }]; }));
};
INNER.notte30 = (r) => { r.state.dayNight = 'night'; log(r.state, 'È notte.', r.player); };
/** Diventano artefatti Cibo ("They are Food artifacts with …"). */
INNER.cibo30 = (r, s) => { for (const id of ids(r, s.v)) { const x = findPerm(r.state, id); if (x) becomeCard(r.state, x, { ...x.obj.card, id: `${x.obj.card.id}:cibo30`, typeLine: 'Artifact — Food', oracleText: '{2}, {T}, Sacrifice this artifact: You gain 3 life.', power: undefined, toughness: undefined, keywords: [], faces: undefined }, false); } };
/** Un altro giocatore può lanciare la carta senza pagarla. */
INNER.castper30 = (r, s) => { const p = uno(r, s.pv), o = ids(r, s.v).map((id) => objOf(r, id))[0]; if (p === undefined || !o || isLand(o)) return; next(r, { op: 'may', by: s.pv, txt: `lanci ${o.card.name} senza pagarne il costo?`, t: [{ op: 'castda30', v: s.v, pv: s.pv }] }); };
INNER.castda30 = (r, s) => { const p = uno(r, s.pv), o = ids(r, s.v).map((id) => objOf(r, id))[0]; if (p === undefined || !o) return; for (const q of r.state.players) for (const z of [q.exile, q.hand, q.graveyard, q.library]) if (z.includes(o)) { const i = z.indexOf(o); z.splice(i, 1); if (!castFreeAsAbility(r.state, p, o, r.source.card.name)) z.splice(i, 0, o); return; } };
/** Lancia una copia della carta (che resta dov'è). */
INNER.copialancia30 = (r, s) => { const o = ids(r, s.v).map((id) => objOf(r, id))[0]; if (o) castCopy12(r.state, r.player, o); };
/** Una creatura con questa forza da salvare (Celestial Judgment). */
INNER.scegliforza30 = (r, s) => { const xs = r.state.battlefield.filter((x) => isCreature(x.obj) && power(x) === s.p); next(r, { op: 'join', v: 'ks', from: ['ks', 'k'] }); r.c.o.k = []; askPerms(r, r.player, 'k', xs, 1, 1, (x) => suo(r.player)(x) + 1000, `quale creatura con forza ${s.p} si salva?`); };

/** "End the combat phase": via dalla pila tutto il resto, niente più attaccanti né bloccanti. */
INNER.finecombat30 = (r) => {
  const g = r.state;
  if (g.step !== 'attack' && g.step !== 'block') return;
  for (const it of [...g.stack]) { if (it.choice || it.source === r.source) continue; g.stack.splice(g.stack.indexOf(it), 1); if (it.kind === 'spell' && !it.copy) g.players[it.source.owner].exile.push(it.source); }
  g.attacks = []; g.blocks = []; g.pendingBlockers = []; g.combatWindow = undefined; g.priority = undefined;
  g.step = 'main2'; g.waitingFor = g.active;
  log(g, 'La fase di combattimento termina.', r.player);
};
/** Viaggiare nel tempo: un segnalino tempo in più o in meno su ogni tua carta sospesa e ogni tuo permanente che ne ha. */
INNER.tempo30 = (r) => {
  const sosp = (r.state.suspended ?? []).filter((s) => s.player === r.player);
  const perm = r.state.battlefield.filter((x) => x.controller === r.player && ((x.time ?? 0) > 0 || (x.named?.time ?? 0) > 0));
  next(r, ...sosp.map((s) => ({ op: 'tempo1', obj: s.obj, sosp: true })), ...perm.map((x) => ({ op: 'tempo1', obj: x.obj.id })));
};
INNER.tempo1 = (r, s) => { const o = s.sosp ? r.state.players[r.player].exile.find((x) => x.id === s.obj) : findPerm(r.state, s.obj)?.obj; if (!o) return; next(r, { op: 'opt', v: 'tq', options: ['Lascia', 'Togli un segnalino tempo', 'Aggiungi un segnalino tempo'], ai: s.sosp ? 1 : 2, txt: `${o.card.name}: cosa fai?` }, { ...s, op: 'tempo2' }); };
INNER.tempo2 = (r, s) => {
  const d = [0, -1, 1][r.c.n.tq ?? 0] ?? 0;
  if (!d) return;
  if (s.sosp) { const x = (r.state.suspended ?? []).find((y) => y.obj === s.obj); if (!x) return; x.time += d; if (x.time <= 0) { r.state.suspended = (r.state.suspended ?? []).filter((y) => y !== x); const ex = r.state.players[r.player].exile; const o = ex.find((y) => y.id === s.obj); if (o) { ex.splice(ex.indexOf(o), 1); o.suspendHaste = true; castFreeAsAbility(r.state, r.player, o, 'Sospendere'); } } return; }
  const y = findPerm(r.state, s.obj);
  if (!y) return;
  if ((y.time ?? 0) > 0) y.time = (y.time ?? 0) + d; else if (y.named) y.named.time = Math.max(0, (y.named.time ?? 0) + d);
};
