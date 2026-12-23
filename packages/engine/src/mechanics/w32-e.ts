/**
 * Ondata 32, gruppo e: le congiure (Conspiracy). Regole della quinta lettura (vedi README.md).
 *
 * Una congiura nella lista del mazzo comincia la partita nella zona di comando, fuori dal grimorio (`CONG32.prepara`,
 * chiamata da `createGame` attraverso w32-e-ganci.ts). Restano carte bandite in Commander: qui si decide solo come funzionano se qualcuno le gioca.
 *
 * - A faccia in su funziona come un emblema: lo stesso oggetto sta anche in `state.emblems`, così inneschi, effetti continui e
 *   costi la vedono senza altro codice.
 * - "Hidden agenda" / "Double agenda": sta a faccia in giù (`faceDown`), il nome scelto è in `x11.name21` (il secondo in `x11.nome32`).
 *   Si rivela quando si ha la priorità, senza usare la pila, con l'azione `graveReturn` (come le abilità dalle altre zone).
 * - Le scelte prima della partita: per l'umano la mano iniziale si pesca solo dopo averle fatte (`avanti`).
 */
import type { Card } from '@iac/cards';
import { type CardScript, scriptFor } from '../abilities.ts';
import { askOpt10, bag, cmcOf, findPerm, isCreature, isLand, isType, landsAllowed, log, playableLands, pushStack, refreshAttachments, rng, saveRng, shuffle16, st11 } from '../game.ts';
import type { ManaCost } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, PlayerState } from '../types.ts';
import { discardValue } from './draw.ts';
import { ACT30, ACT31, ZONES30 } from './registry.ts';
import './w30-activated-zone.ts'; // riempie ZONES30, che qui si estende
import { name1 } from './w31-activated-rt.ts';
import { defineEffect, defineFirstLine } from './w31-reg-statics.ts';
import { B0, H, K, L, type HC, IS } from './w31-statics2-lib.ts';
import { CONG32, congiura32 } from './w32-e-ganci.ts';

const congiure = (p: PlayerState): CardObject[] => p.commandZone.filter((o) => congiura32(o.card));
/** I nomi scelti (uno, o due con "Double agenda"). */
const nomi = (o: CardObject): string[] => [o.x11?.name21, o.x11?.nome32].filter((n): n is string => typeof n === 'string');
const agenda = (o: CardObject): number => Number(scriptFor(o.card).x11?.agenda32 ?? 0);
/** Che cosa ha scelto una congiura (per l'interfaccia); `giu`: ancora a faccia in giù. */
export function infoCongiura32(o: CardObject): { giu: boolean; nomi: string[]; numero?: number } | undefined {
  return congiura32(o.card) ? { giu: !!o.faceDown, nomi: nomi(o), ...(o.x11?.num32 !== undefined && { numero: Number(o.x11.num32) }) } : undefined;
}

// ————— Prima della partita —————

/** Quante carte ha la mano iniziale (anche dopo un mulligan): cinque con Sovereign's Realm. */
const mano32 = CONG32.mano = (p: PlayerState): number => (p.commandZone.some((o) => o.card.name === "Sovereign's Realm") ? 5 : 7);

/** Power Play: comincia chi ce l'ha; se sono più d'uno, uno di loro a caso. */
CONG32.primo = (state) => {
  const ps = state.players.filter((p) => p.commandZone.some((o) => o.card.name === 'Power Play'));
  if (!ps.length) return;
  let i = 0;
  if (ps.length > 1) { const r = rng(state); i = r.int(ps.length); saveRng(state, r); }
  state.active = state.waitingFor = ps[i].id;
  log(state, `Power Play: ${ps[i].name} è il primo giocatore.`, ps[i].id);
};

function scopri(state: GameState, player: PlayerId, o: CardObject): void {
  o.faceDown = undefined;
  if (!state.emblems?.some((e) => e.obj.id === o.id)) (state.emblems ??= []).push({ player, obj: o });
}

/** Appena creata la partita: congiure a faccia in su o in giù, scelte segrete, mani iniziali. */
CONG32.prepara = (state) => {
  if (!state.players.some((p) => congiure(p).length)) return;
  for (const p of state.players) {
    const l = congiure(p);
    if (!l.length) continue;
    for (const o of l) {
      if (agenda(o)) { o.faceDown = true; log(state, `${p.name} comincia con una congiura a faccia in giù nella zona di comando.`, p.id); continue; }
      scopri(state, p.id, o);
      log(state, `${p.name} comincia con ${o.card.name} nella zona di comando.`, p.id);
      if (o.card.name === "Sovereign's Realm" && p.library.concat(p.hand).some((c) => isType(c, 'Basic') && isLand(c))) log(state, `Sovereign's Realm: il mazzo di ${p.name} non dovrebbe contenere terre base.`, p.id);
    }
    // Le scelte si fanno prima di vedere la mano: torna nel grimorio (già mescolato), da dove si ripesca.
    p.library.unshift(...p.hand);
    p.hand = [];
    avanti(state, p.id);
  }
  pronto(state);
};

const AIUTO: Record<string, string> = { "Emissary's Ploy": 'scegli 1, 2 o 3: potrai spendere mana di qualsiasi colore per le creature con quel valore di mana.' };
/** La prossima scelta prima della partita di `p`; finite quelle, la mano iniziale. */
function avanti(state: GameState, p: PlayerId): void {
  const q = state.players[p];
  for (const o of congiure(q)) {
    if (nomi(o).length < agenda(o)) return chiediNome(state, p, o);
    if (o.card.name === "Emissary's Ploy" && o.x11?.num32 === undefined) {
      const cs = [...q.library, ...q.commandZone].filter((c) => isType(c, 'Creature'));
      const n = [1, 2, 3].map((k) => cs.filter((c) => cmcOf(c) === k).length);
      return askOpt10(state, p, o, { why: 'cong32:num', options: ['1', '2', '3'], min: 1, max: 1, ai: [n.indexOf(Math.max(...n))] }, AIUTO[o.card.name]);
    }
  }
  q.hand = q.library.splice(0, mano32(q));
  const piu = congiure(q).filter((o) => o.card.name === 'Backup Plan');
  if (piu.length) {
    const mani = [q.hand, ...piu.map(() => q.library.splice(0, 7))];
    if (q.isHuman) q.hand = [];
    bag(q).mani32 = mani;
    const terre = (h: CardObject[]) => h.filter(isLand).length;
    const voto = (h: CardObject[]) => -3 * Math.abs(terre(h) - 3.4) - h.filter((c) => !isLand(c)).reduce((n, c) => n + cmcOf(c), 0) / 8 + (terre(h) < 2 || terre(h) > 5 ? -10 : 0);
    const v = mani.map(voto);
    return askOpt10(state, p, piu[0], { why: 'cong32:mano', options: mani.map((h, i) => `Mano ${i + 1} (${terre(h)} terre): ${h.map((c) => c.card.name).join(', ')}`), min: 1, max: 1, ai: [v.indexOf(Math.max(...v))] }, 'quale mano iniziale tieni? Le altre si rimescolano nel grimorio.');
  }
  pronto(state);
}
/** Finite le scelte di tutti si torna al mulligan, dal primo giocatore. */
function pronto(state: GameState): void {
  if (state.stack.length) { state.waitingFor = state.stack[state.stack.length - 1].controller; return; }
  const n = state.players.length;
  state.waitingFor = Array.from({ length: n }, (_, i) => (state.active + i) % n).find((i) => !state.players[i].kept) ?? state.active;
}

/** Che carte ha senso nominare per ogni congiura. */
const CREA = /^(?:Adriana's Valor|Assemble the Rank and Vile|Echoing Boon|Hired Heist|Immediate Action|Incendiary Dissent|Muzzio's Preparations|Natural Unity|Secret Summoning|Secrets of Paradise|Summoner's Bond)$/;
const MAGIE = /^(?:Double Stroke|Iterative Analysis)$/;
/** Le facce con un nome proprio che si può lanciare (Avventure, carte divise, carte modali a due facce). */
const facce = (c: Card): { name: string; typeLine: string }[] => (c.faces?.length && ['adventure', 'split', 'modal_dfc'].includes(c.layout) ? c.faces.map((f) => ({ name: f.name, typeLine: f.typeLine })) : [{ name: c.faces?.[0]?.name ?? c.name, typeLine: (c.faces?.[0]?.typeLine ?? c.typeLine).split(' // ')[0] }]);
function chiediNome(state: GameState, p: PlayerId, o: CardObject): void {
  const q = state.players[p];
  const gia = nomi(o);
  const conta = new Map<string, { n: number; o: CardObject }>();
  const leggi = (ok: (t: string) => boolean) => { for (const c of [...q.commandZone, ...q.library, ...q.hand]) if (!congiura32(c.card)) for (const f of facce(c.card)) if (ok(f.typeLine) && !gia.includes(f.name)) { const e = conta.get(f.name); if (e) e.n++; else conta.set(f.name, { n: 1, o: c }); } };
  const n = o.card.name;
  leggi((t) => (CREA.test(n) ? /\bCreature\b/.test(t) : MAGIE.test(n) ? /\b(?:Instant|Sorcery)\b/.test(t) : !/\bLand\b/.test(t)));
  if (!conta.size) leggi(() => true);
  if (!conta.size) { bag(o)[gia.length ? 'nome32' : 'name21'] = ''; return avanti(state, p); }
  const l = [...conta].sort(([a], [b]) => a.localeCompare(b));
  // L'IA: il comandante se può (è la carta che vede di certo), altrimenti molte copie, poi il costo che conviene alla congiura.
  const voto = ([, e]: [string, { n: number; o: CardObject }]): number => {
    const mv = cmcOf(e.o);
    const base = n === 'Double Stroke' ? (mv <= 6 ? mv : 3) : n === "Summoner's Bond" ? (gia.length && mv <= 7 ? mv : 5 - Math.abs(mv - 2)) : 6 - mv;
    return base + (n === 'Secret Summoning' ? 20 : 4) * (e.n - 1) + (e.o.isCommander && n !== 'Secret Summoning' ? 12 : 0);
  };
  const best = l.reduce((b, e, i) => (voto(e) > voto(l[b]) ? i : b), 0);
  askOpt10(state, p, o, { why: 'cong32:nome', options: l.map(([x]) => x), ids: l.map(([, e]) => e.o.id), min: 1, max: 1, ai: [best] }, gia.length ? `scegli in segreto il secondo nome (il primo è ${gia[0]})` : 'scegli in segreto il nome di una carta');
}
defineEffect({
  id: 'cong32',
  resolve: () => true,
  pick: ({ state, player, choice, picks, src }) => {
    if (!src) return true;
    const k = picks[0] ?? 0, q = state.players[player];
    switch (choice.why.split(':')[1]) {
      case 'nome': bag(src)[src.x11?.name21 === undefined ? 'name21' : 'nome32'] = choice.options[k]; avanti(state, player); break;
      case 'num': bag(src).num32 = k + 1; log(state, `${src.card.name}: ${q.name} sceglie ${k + 1}.`, player); avanti(state, player); break;
      case 'mano': {
        const mani = q.x11!.mani32 as CardObject[][];
        delete q.x11!.mani32;
        q.hand = mani[k];
        q.library.push(...mani.filter((_h, i) => i !== k).flat());
        shuffle16(state, q.library);
        log(state, `${src.card.name}: ${q.name} tiene una mano e rimescola ${mani.length === 2 ? "l'altra" : 'le altre'} nel grimorio.`, player);
        pronto(state);
        break;
      }
      // Sovereign's Realm: la carta esiliata per pagare.
      case 'regno': { const o = q.hand.find((c) => c.id === choice.ids?.[k]); if (o && picks.length) regno(state, player, src, o); break; }
    }
    return true;
  },
});

// ————— Rivelare, e le abilità dalla zona di comando —————

/** Congiure che valgono anche nel turno degli altri, se la creatura nominata è già in gioco. */
const SEMPRE = /^(?:Assemble the Rank and Vile|Incendiary Dissent|Secrets of Paradise)$/;
const haNome = (o: CardObject, n: string): boolean => !o.faceDown && !o.token && name1(o) === n;
const inCampo = (state: GameState, p: PlayerId, o: CardObject): boolean => state.battlefield.some((x) => x.controller === p && nomi(o).some((n) => haNome(x.obj, n)));
/** Nel turno di un altro il giocatore riceve la priorità anche solo per rivelare, quando può cambiare qualcosa. */
CONG32.rivelabile = (state, p) => state.players[p].commandZone.some((o) => o.faceDown && congiura32(o.card) && SEMPRE.test(o.card.name) && inCampo(state, p, o));
/** Per l'IA: vale la pena rivelarla adesso? (la carta nominata è in campo, in mano o è il comandante che si può quasi lanciare) */
function utile(state: GameState, p: PlayerId, o: CardObject): boolean {
  if (inCampo(state, p, o) && !MAGIE.test(o.card.name)) return true;
  const q = state.players[p], terre = state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length;
  return [...q.hand, ...q.commandZone.filter((c) => c.isCommander && cmcOf(c) + 2 * (q.commanderCasts[c.id] ?? 0) <= terre + 1)].some((c) => facce(c.card).some((f) => nomi(o).includes(f.name)));
}
const REGNO = "Sovereign's Realm";
const terreFuori = (state: GameState, p: PlayerId) => state.players[p].exile.filter((o) => o.x11?.fuori32);
function regnoOk(state: GameState, p: PlayerId): boolean {
  const q = state.players[p];
  if (!q.hand.length) return false;
  if (q.isHuman) return true;
  // L'IA: solo se in questo turno le manca la terra da giocare.
  return state.active === p && !state.stack.length && /^main/.test(state.step) && !q.hand.some(isLand) && !playableLands(state, p).length && q.landsPlayed < landsAllowed(state, p) && q.hand.length > 1 && state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length < 7;
}
const prima = { ...ZONES30 };
ZONES30.others = (state, p) => [...(prima.others?.(state, p) ?? []), ...state.players[p].commandZone.filter((o) => congiura32(o.card) && (o.faceDown || o.card.name === REGNO))];
ZONES30.ok = (state, p, o) => {
  if (!congiura32(o.card)) return !!prima.ok?.(state, p, o);
  if (state.stack[state.stack.length - 1]?.choice) return false;
  if (o.faceDown) return state.players[p].isHuman || utile(state, p, o);
  return o.card.name === REGNO && regnoOk(state, p);
};
ZONES30.go = (state, p, o) => {
  if (!congiura32(o.card)) { prima.go?.(state, p, o); return; }
  if (o.faceDown) {
    scopri(state, p, o);
    log(state, `${state.players[p].name} rivela ${o.card.name}: ${nomi(o).filter(Boolean).join(' e ') || 'nessun nome'}.`, p, [o]);
    refreshAttachments(state);
    return;
  }
  const terre = state.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length;
  const l = [...state.players[p].hand].sort((a, b) => discardValue(a, terre) - discardValue(b, terre));
  askOpt10(state, p, o, { why: 'cong32:regno', options: l.map((c) => c.card.name), ids: l.map((c) => c.id), min: 0, max: 1, ai: [0] }, 'quale carta esili dalla mano?');
};
// L'IA rivela (e usa Sovereign's Realm) appena serve, nella sua fase principale.
const decidi = ACT31.decide;
ACT31.decide = (state, me) => {
  const a = decidi?.(state, me);
  if (a || state.stack.length || state.active !== me || !/^main/.test(state.step)) return a;
  const o = congiure(state.players[me]).find((c) => ZONES30.ok!(state, me, c));
  return o ? { type: 'graveReturn', card: o.id } : undefined;
};

// "Hidden agenda", "Double agenda" (il promemoria tra parentesi è già tolto).
defineFirstLine((script, line) => {
  const m = /^(Hidden|Double) agenda\.?$/.exec(line);
  if (!m) return false;
  (script.x11 ??= {}).agenda32 = m[1] === 'Double' ? 2 : 1;
  script.graveReturn = { cost: '', sorcery: false, z30: true };
  return true;
});

// ————— Le carte —————

const mia = (h: HC, x: Permanent): boolean => x.controller === h.me && isCreature(x.obj) && !x.obj.faceDown && haNome(x.obj, String(h.w.obj.x11?.name21 ?? '\0'));
/** "Creatures you control with the chosen name have …" (i testi concessi si scrivono senza punto finale). */
const dai = (k: string, b: { grant19?: string[]; keywords?: string[] }) => H(k, { on: (h, add) => { for (const x of h.s.battlefield) if (mia(h, x)) add(x.obj.id, { ...B0, ...b } as never); } });
dai('Assemble the Rank and Vile|Creatures you control', { grant19: ['When ~ dies, you may pay {B}. If you do, create a tapped 2/2 black Zombie creature token'] });
dai('Immediate Action|Creatures you control', { keywords: ['haste'] });
dai('Incendiary Dissent|Creatures you control', { grant19: ['{R}: ~ gets +1/+0 until end of turn'] });
dai('Natural Unity|Creatures you control', { grant19: ['At the beginning of combat on your turn, you may pay {G}. If you do, put a +1/+1 counter on ~'] });
dai('Secrets of Paradise|Creatures you control', { grant19: ['{T}: Add one mana of any color'] });
// Le carte del mazzo sono sempre nel grimorio o nella zona di comando all'inizio (non c'è una riserva): la condizione è sempre vera.
H('Worldknit|As long as every card', { on: (h, add) => { for (const x of h.s.battlefield) if (x.controller === h.me && isLand(x.obj)) add(x.obj.id, { ...B0, grant19: ['{T}: Add one mana of any color'] }); } });

type Prova = { w: Permanent; o: CardObject | undefined; x: Permanent | undefined };
const nominata = (h: Prova): boolean => { const n = h.w.obj.x11?.name21; return !!n && !!h.o && !h.x?.obj.faceDown && haNome(h.o, String(n)); };
const creatura = (h: Prova): boolean => nominata(h) && !!h.x && isCreature(h.x.obj);
K("Adriana's Valor|Whenever", { h: { e: 'attack', who: 'you', ok: creatura } }, (c) => c.pay('p', '{W}', { txt: `${c.sub?.card.name}: indistruttibile fino a fine turno` }), (c) => { if (c.paid('p')) c.pump(c.subP, 0, 0, 'indestructible'); });
K('Hired Heist|Whenever', { h: { e: 'dmg', who: 'you', toP: 'player', f: 'combat', ok: (h) => nominata(h) && (h.x ? isCreature(h.x.obj) : isType(h.o!, 'Creature')) } }, (c) => c.pay('p', '{U}', { txt: 'peschi una carta' }), (c) => { if (c.paid('p')) c.draw(); });
K('Double Stroke|Whenever', { h: { e: 'cast', who: 'you', ok: (h) => nominata(h) && IS(h.o!) } }, (c) => c.yes('y', `copi ${c.sub?.card.name}?`), (c) => { if (c.y('y')) c.copy(); });
K('Iterative Analysis|Whenever', { h: { e: 'cast', who: 'you', ok: (h) => nominata(h) && IS(h.o!) } }, (c) => c.yes('y', 'peschi una carta?'), (c) => { if (c.y('y')) c.draw(); });
K('Echoing Boon|Whenever', { h: { e: 'cast', who: 'you', ok: (h) => { const n = String(h.w.obj.x11?.name21 ?? '\0'); return !!h.o && IS(h.o) && (h.it?.targets ?? []).some((t) => { const x = t.kind === 'perm' ? findPerm(h.s, t.id) : undefined; return !!x && x.controller === h.me && isCreature(x.obj) && haNome(x.obj, n); }); } } },
  (c) => c.yes('y', `copi ${c.sub?.card.name}?`, { ai: !(c.spell?.targets ?? []).some((t) => t.kind === 'perm') || !c.spell?.effects.some((e) => /^(?:destroy|damage|exile|bounce)/.test(e.kind)) }), (c) => { if (c.y('y')) c.copy(); });
K('Secret Summoning|Whenever', { h: { e: 'enter', who: 'you', ok: creatura } },
  (c) => { const n = String(c.src.x11?.name21), l = c.lib().filter((o) => haNome(o, n)); c.yes('y', `cerchi nel grimorio altre carte chiamate ${n}?`, { ai: l.length > 0 }); },
  (c) => { if (!c.y('y')) return c.stop(); const l = c.lib().filter((o) => haNome(o, String(c.src.x11?.name21))); c.search('k', l, { max: Math.max(1, l.length), txt: 'quali carte prendi in mano?' }); },
  (c) => { const l = c.gotC('k'); c.reveal(l); for (const o of l) c.put(o, 'hand'); c.shuffle(); });
K("Summoner's Bond|Whenever", { h: { e: 'cast', who: 'you', ok: (h) => !!h.o && isType(h.o, 'Creature') && !h.o.faceDown && nomi(h.w.obj).some((n) => haNome(h.o!, n)) } },
  (c) => { const l = nomi(c.src), n = l.find((x) => !c.sub || !haNome(c.sub, x)); c.v.n = n ?? ''; c.yes('y', `cerchi ${n} nel grimorio?`, { ai: c.lib().some((o) => haNome(o, c.v.n)) }); },
  (c) => { if (!c.y('y')) return c.stop(); c.search('k', c.lib('creature').filter((o) => haNome(o, c.v.n)), { txt: 'quale carta prendi in mano?' }); },
  (c) => { const l = c.gotC('k'); c.reveal(l); for (const o of l) c.put(o, 'hand'); c.shuffle(); });
H("Muzzio's Preparations|Each creature you control", { pre: (h, x, self) => { if (!self && mia(h, x)) x.counters = (x.counters ?? 0) + 1; } });

/** Mana di qualsiasi colore per lanciare: i simboli colorati diventano generici. */
function ogniColore(cost: ManaCost): void {
  const col = cost.pips.filter((p) => p.every((c) => 'WUBRG'.includes(c)));
  cost.generic += col.length;
  cost.pips = cost.pips.filter((p) => !col.includes(p));
}
/** Chi lancia una carta: chi la possiede, o chi ha il permesso di giocarla dall'esilio. */
const chi = (s: GameState, o: CardObject): PlayerId => (s.impulse10 ?? []).find((x) => x.obj === o.id)?.player ?? o.owner;
H('Unexpected Potential|You may spend mana', { cost: (h, o, cost, ch) => { if (chi(h.s, o) === h.me && !ch.faceDown && haNome(o, String(h.w.obj.x11?.name21 ?? '\0'))) ogniColore(cost); } });
H("Emissary's Ploy|You may spend mana", { cost: (h, o, cost, ch) => { if (chi(h.s, o) === h.me && isType(o, 'Creature') && !ch.faceDown && cmcOf(o) + Number(ch.x ?? 0) * scriptFor(o.card).xCount === Number(h.w.obj.x11?.num32 ?? -1)) ogniColore(cost); } });

/** Quanti mantenimenti sono cominciati in tutta la partita, in tutto e per giocatore (questo compreso). */
const upk = (s: GameState): Record<string, number> => (st11(s).upk32 ??= {}) as Record<string, number>;
const evento = ACT30.event;
ACT30.event = (state, ev) => {
  evento?.(state, ev);
  if (ev.e === 'mantiene31' && ev.p !== undefined) { const n = upk(state); n.tot = (n.tot ?? 0) + 1; n[ev.p] = (n[ev.p] ?? 0) + 1; return; }
  // Sovereign's Realm: giocata una terra da fuori ce n'è subito un'altra uguale; a fine turno spariscono quelle non giocate.
  if (ev.e === 'land' && ev.o !== undefined) {
    const o = findPerm(state, ev.o)?.obj ?? state.players.flatMap((q) => [...q.graveyard, ...q.exile, ...q.hand]).find((c) => c.id === ev.o);
    if (o?.x11?.fuori32) { delete o.x11.fuori32; fuori(state, o.owner, o.card.name); }
  } else if (ev.e === 't:cleanup') for (const q of state.players) if (q.exile.some((o) => o.x11?.fuori32)) q.exile = q.exile.filter((o) => !o.x11?.fuori32);
};
K('Hold the Perimeter|At the beginning of your', { h: { e: 'mantiene31', who: 'you', ok: (h) => upk(h.s)[h.ev.p] === 1 } }, 'Create a 1/2 white Soldier creature token with defender.');
K('Hold the Perimeter|At the beginning of each', { h: { e: 'mantiene31', who: 'opp', ok: (h) => upk(h.s)[h.ev.p] === 1 } }, (c) => c.do('Create a 1/1 red Goblin creature token with "~ can\'t block."', { p: c.p }));
K('Sentinel Dispatch|At the beginning', { h: { e: 'mantiene31', who: 'any', ok: (h) => upk(h.s).tot === 1 } }, 'Create a 1/1 colorless Construct artifact creature token with defender.');

const BASE: [string, string][] = [['Plains', 'W'], ['Island', 'U'], ['Swamp', 'B'], ['Mountain', 'R'], ['Forest', 'G'], ['Wastes', 'C']];
/** Una terra base da fuori partita: finché si può giocare sta fra le carte esiliate giocabili in questo turno. */
function fuori(state: GameState, p: PlayerId, nome: string): void {
  const m = BASE.find(([n]) => n === nome);
  if (!m || terreFuori(state, p).some((o) => o.card.name === nome)) return;
  const card: Card = { id: `fuori32-${nome}`, name: nome, manaCost: '', cmc: 0, typeLine: nome === 'Wastes' ? 'Basic Land' : `Basic Land — ${nome}`, oracleText: nome === 'Wastes' ? '{T}: Add {C}.' : `({T}: Add {${m[1]}}.)`, colors: [], colorIdentity: m[1] === 'C' ? [] : [m[1] as 'W'], keywords: [], layout: 'normal', legality: 'legal', firstReleased: '' };
  const o: CardObject = { id: state.nextId++, card, owner: p, isCommander: false, x11: { fuori32: true } };
  state.players[p].exile.push(o);
  (state.impulse10 ??= []).push({ player: p, obj: o.id, turn: state.turn }); // senza scriverlo nel diario per ogni terra
}
defineEffect({ id: 'regno32', resolve: ({ state, player }) => { for (const [n] of BASE) fuori(state, player, n); log(state, `${state.players[player].name} può giocare terre base da fuori partita in questo turno.`, player); return true; } });
function regno(state: GameState, p: PlayerId, src: CardObject, o: CardObject): void {
  const q = state.players[p];
  q.hand.splice(q.hand.indexOf(o), 1);
  q.exile.push(o);
  log(state, `${src.card.name}: ${q.name} esilia ${o.card.name} dalla mano.`, p);
  pushStack(state, { id: state.nextId++, kind: 'trigger', source: src, controller: p, effects: [{ kind: 'c9', id: 'regno32' }], text: 'In questo turno puoi giocare terre base da fuori partita.' });
}
L("Sovereign's Realm|Exile a card", (s: CardScript) => { s.graveReturn = { cost: '', sorcery: false, z30: true }; });
// Le parti che valgono prima della partita: la mano di cinque carte (`mano32`), le mani in più, chi comincia, il numero scelto (`avanti`).
// "Your starting deck can't have basic land cards" e "Your minimum deck size is reduced by five" riguardano la costruzione del mazzo:
// durante la partita non fanno nulla (l'app lascia giocare qualunque mazzo e avvisa soltanto).
for (const k of ["Sovereign's Realm|Your starting deck", 'Advantageous Proclamation|Your minimum deck size', 'Backup Plan|Draw an additional hand', 'Power Play|You are the starting player', "Emissary's Ploy|Before drawing"]) L(k, () => true);
