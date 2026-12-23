/** Ondata 32, gruppo d, secondo blocco: carte che cambiano il testo o il nome di altre carte, Lightning Storm, City in a Bottle, Attrazioni. */
import type { Card } from '@iac/cards';
import { type Effect, effectNeedsTarget, scriptFor, withX } from '../abilities.ts';
import { askOpt10, bag, creatureTypesFor, enterBattlefield, findPerm, hasSubtype, isLand, isType, legalTargets, log, names21, newTargets13, nm, refreshAttachments, resolveEffects, st11 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem, TargetRef } from '../types.ts';
import { becomeCard, ownCard } from './become-copy.ts';
import { discardObj } from './draw.ts';
import { ACT30, ACT31 } from './registry.ts';
import { note, notePerm } from './turn-log.ts';
import { phaseOut } from './blink.ts';
import { rules30, x30 } from './w30-statics-lib.ts';
import { K, N } from './w30-trigother-lib.ts';
import { A, T31, vale } from './w31-activated-lib.ts';
import { c9, defineEffect } from './w31-reg-statics.ts';
import { E31, L, N31, read31 } from './w31-statics1-lib.ts';
import { D, phaseIn, push, pushTo } from './w31-trigself-lib.ts';
import { TSELF31 } from './w31-trigself-hook.ts';
import { D32 } from './w32-d-hook.ts';

// ————— Carte "vestite": il testo cambiato si tiene sopra quello vero —————
/** Una carta vestita ricorda quella vera in `base32`; `k32` dice chi l'ha vestita. */
type Vestita = Card & { base32?: Card; k32?: string; nm32?: string };
const vesti = (base: Card, k32: string, x: Partial<Card> & { nm32?: string }): Card => ({ ...base, ...x, base32: base, k32 }) as Card;
/** La stessa carta vestita allo stesso modo è sempre lo stesso oggetto (il copione si legge una volta sola). */
const FATTE = new WeakMap<Card, Map<string, Card>>();
function fatta(base: Card, key: string, f: () => Card): Card {
  const m = FATTE.get(base) ?? new Map<string, Card>();
  if (!m.size) FATTE.set(base, m);
  let c = m.get(key);
  if (!c) m.set(key, (c = f()));
  return c;
}
const vera = (o: CardObject): Card => { let c = ownCard(o) as Vestita; while (c.base32) c = c.base32 as Vestita; return c; };
function spoglia(o: CardObject): void {
  if (!(ownCard(o) as Vestita).base32) return;
  o.card = vera(o);
  if (o.x11?.o32) { delete o.x11.o32; o.orig10 = undefined; }
}
/** Mette addosso la carta nuova; quando lascia il campo il motore rimette da solo `orig10`. */
function indossa(o: CardObject, c: Card, campo: boolean): void {
  if (o.card === c) return;
  if (campo && !o.orig10) { bag(o).o32 = true; o.orig10 = vera(o); }
  o.card = c;
}
const testo = (c: Card, f: (t: string, name: string) => string): Partial<Card> => ({ oracleText: f(c.oracleText, c.name), ...(c.faces?.length && { faces: c.faces.map((y, i) => (i ? y : { ...y, oracleText: f(y.oracleText ?? '', y.name) })) }) });

const COLORI = ['white', 'blue', 'black', 'red', 'green'];
const COLORE = ['bianco', 'blu', 'nero', 'rosso', 'verde'];
/** Sostituisce le parole di colore `da` con `a`, senza toccare il nome della carta. */
const tinge = (da: string[], a: string) => (t: string, name: string): string =>
  t.replaceAll(name, '\u0001').replace(new RegExp(`\\b(non)?(${da.join('|')})(s?)\\b`, 'gi'), (x, n: string | undefined, _w, pl: string) => `${n ?? ''}${/^[A-Z]/.test(x) && !n ? a[0].toUpperCase() + a.slice(1) : a}${pl}`).replaceAll('\u0001', name);
/** La carta con le parole cambiate; se il motore non saprebbe più leggerla resta com'è. */
function tinta(c: Card, da: string[], a: string, k: string): Card {
  return fatta(c, `${k}:${da.join()}>${a}`, () => {
    const x = testo(c, tinge(da, a));
    if (x.oracleText === c.oracleText && (x.faces?.[0]?.oracleText ?? '') === (c.faces?.[0]?.oracleText ?? '')) return c;
    const v = vesti(c, k, x);
    return scriptFor(v).unsupported.length > scriptFor(c).unsupported.length ? c : v;
  });
}

// ————— Swirl the Mists —————
const swirl = E31('swirl32', (_s, _x, _d, ask) => ask({ options: COLORE, ai: [0], txt: 'quale parola di colore?' }), (state, x, _i, picks) => { bag(x).sw32 = COLORI[picks[0] ?? 0]; log(state, `${nm(state, x.obj)}: tutte le parole di colore diventano "${COLORE[picks[0] ?? 0]}".`, x.controller); refreshAttachments(state); });
L('As ~ enters, choose a color word.', (s) => swirl(s));
L('All instances of color words in the text of spells and permanents are changed to the chosen color word.', (s) => x30(s, 'swirl32', {}));
const parola = (state: GameState): string | undefined => rules30<object>(state, 'swirl32').map(([w]) => w.x11?.sw32 as string | undefined).filter(Boolean).at(-1);

// ————— Yixlid Jailer —————
L('Cards in graveyards lose all abilities.', (s) => x30(s, 'yix32', {}));
const vuota = (c: Card): Card => fatta(c, 'yix', () => vesti(c, 'yix', { ...testo(c, () => ''), keywords: [] }));

// ————— Volrath's Shapeshifter —————
const SCARTA = '{2}: Discard a card.';
L("As long as the top card of your graveyard is a creature card, ~ has the full text of that card and has the text \"{2}: Discard a card.\"", (s) => x30(s, 'volr32', {}));
/** Prende tutto dalla carta in cima al cimitero, ma resta la carta che è (figura compresa). */
const comeCima = (c: Card, top: Card): Card => fatta(c, `volr:${top.id}:${top.oracleText.length}`, () => vesti(c, 'volr', { ...top, id: c.id, ...testo(top, (t) => [t, SCARTA].filter(Boolean).join('\n')) }));

// ————— Psychic Paper —————
L('As ~ becomes attached to a creature, choose a creature card name and a creature type.', (s) => x30(s, 'psy32', {}));
L("Equipped creature has ward {1}, it can't be blocked, and its name and creature type are the last chosen name and creature type.", (s) => read31(s, false, ["Equipped creature has ward {1} and can't be blocked."]));
const NOCRE = /^(?:Equipment|Vehicle|Aura|Saga|Food|Clue|Treasure|Blood|Map|Shrine|Fortification|Plains|Island|Swamp|Mountain|Forest|Desert|Gate)$/;
const rinomina = (c: Card, name: string, type: string): Card => fatta(c, `psy:${name}:${type}`, () => {
  const tl = (t: string) => { const [a, b] = t.split(' — '); return `${a} — ${[...(b ?? '').split(' ').filter((w) => NOCRE.test(w)), ...(type ? [type] : [])].join(' ')}`; };
  const f = c.faces?.[0];
  return vesti(c, 'psy', { name, typeLine: tl(c.typeLine), nm32: f?.name ?? c.name, ...(f && { faces: [{ ...f, name, typeLine: tl(f.typeLine) }, ...c.faces!.slice(1)] }) });
});
defineEffect({ id: 'psyN32', resolve: () => true, pick: ({ state, src, choice, picks }: { state: GameState; src: CardObject | undefined; choice: { options?: string[] }; picks: number[] }) => {
  const w = src && findPerm(state, src.id);
  if (!w) return true;
  bag(w).psyN32 = choice.options?.[picks[0] ?? 0] ?? '';
  const l = creatureTypesFor(state, w.controller);
  askOpt10(state, w.controller, w.obj, { why: 'psyT32', options: l, min: 1, max: 1, ai: [0] }, 'quale tipo di creatura scegli?');
  return true;
} } as never);
defineEffect({ id: 'psyT32', resolve: () => true, pick: ({ state, src, choice, picks }: { state: GameState; src: CardObject | undefined; choice: { options?: string[] }; picks: number[] }) => {
  const w = src && findPerm(state, src.id);
  if (!w) return true;
  bag(w).psy32 = { name: String(w.x11?.psyN32 ?? ''), type: choice.options?.[picks[0] ?? 0] ?? '' } as never;
  refreshAttachments(state);
  return true;
} } as never);

// ————— Spy Kit —————
L('Equipped creature gets +1/+1 and has all names of nonlegendary creature cards in addition to its name.', (s) => { x30(s, 'spy32', {}); return read31(s, false, ['Equipped creature gets +1/+1.']); });
/** I nomi delle carte creatura non leggendarie di questa partita. */
let NOMI = new Set<string>();
D32.nameAll = (o, name) => NOMI.has(name) && !o.faceDown;
const zone = function* (state: GameState): Generator<CardObject> { for (const q of state.players) for (const z of [q.library, q.hand, q.graveyard, q.exile, q.commandZone]) yield* z; };

D32.unwrap = (state, o) => { if ((ownCard(o) as Vestita).base32) spoglia(o); const w = !o.token && !o.faceDown && parola(state); if (w) o.card = tinta(o.card, COLORI, w, 'swirl'); };
D32.before = (state) => {
  if (!st11(state).any32) return;
  for (const x of state.battlefield) { spoglia(x.obj); if (x.obj.x11?.spy32) delete x.obj.x11.spy32; }
  for (const o of zone(state)) if ((o.card as Vestita).base32) spoglia(o);
};
D32.refresh = (state) => {
  let any = false;
  for (const x of state.battlefield) if (!x.obj.token && !x.obj.faceDown && scriptFor(x.obj.card).x11?.volr32) {
    const top = state.players[x.controller].graveyard.at(-1);
    if (top && isType(top, 'Creature') && !top.faceDown) { any = true; indossa(x.obj, comeCima(x.obj.card, vera(top)), true); }
  }
  for (const [w] of rules30<object>(state, 'psy32')) {
    const h = w.attachedTo === undefined ? undefined : findPerm(state, w.attachedTo), d = w.x11?.psy32 as { name: string; type: string } | undefined;
    if (!h || !d?.name || h.obj.token || h.obj.faceDown || w.x11?.psyL32 !== h.obj.id) continue;
    any = true;
    indossa(h.obj, rinomina(h.obj.card, d.name, d.type), true);
  }
  const spie = rules30<object>(state, 'spy32').map(([w]) => (w.attachedTo === undefined ? undefined : findPerm(state, w.attachedTo))).filter((h): h is Permanent => !!h);
  if (spie.length) {
    any = true;
    NOMI = new Set();
    for (const o of [...zone(state), ...state.battlefield.map((x) => x.obj).filter((o) => !o.token && !o.isToken)]) { const c = o.orig10 ?? vera(o), f = c.faces?.[0]; const tl = f?.typeLine ?? c.typeLine; if (/\bCreature\b/.test(tl) && !/\bLegendary\b/.test(tl)) NOMI.add(f?.name ?? c.name); }
    for (const h of spie) bag(h.obj).spy32 = true;
  }
  const w = parola(state);
  if (w) {
    any = true;
    for (const x of state.battlefield) if (!x.obj.token && !x.obj.faceDown) indossa(x.obj, tinta(x.obj.card, COLORI, w, 'swirl'), true);
    for (const q of state.players) for (const o of [...q.hand, ...q.commandZone]) indossa(o, tinta(o.card, COLORI, w, 'swirl'), false);
    for (const it of state.stack) {
      const o = it.source;
      if (it.kind !== 'spell' || !(isType(o, 'Instant') || isType(o, 'Sorcery')) || (o.card as Vestita).base32) continue;
      const c = tinta(o.card, COLORI, w, 'swirl'), sc = scriptFor(c);
      if (c === o.card) continue;
      o.card = c;
      const eff = withX(sc.spellEffects, it.x ?? 0);
      if (!sc.modes && eff.filter(effectNeedsTarget).length === it.effects.filter(effectNeedsTarget).length) it.effects = eff;
    }
  }
  if (rules30<object>(state, 'yix32').length) {
    any = true;
    // Una carta che un altro effetto permette di lanciare da lì riprende le sue abilità sulla pila: resta leggibile per sceglierne i bersagli.
    const fuori = new Set([...((state.impulse10 ?? []) as { obj?: number }[]), ...((st11(state).graveCast ?? []) as { obj?: number }[]), ...((st11(state).gy30 ?? []) as { id?: number }[]).map((y) => ({ obj: y.id }))].map((y) => y.obj));
    for (const q of state.players) for (const o of q.graveyard) if (!fuori.has(o.id)) o.card = vuota(o.card);
  }
  if (any) st11(state).any32 = true; else if (st11(state).any32) delete st11(state).any32;
};

// ————— Balduvian Shaman —————
const presenti = (o: CardObject | undefined): string[] => { const c = o && ownCard(o), t = c ? (c.faces?.[0]?.oracleText ?? c.oracleText).replaceAll(c.faces?.[0]?.name ?? c.name, '') : ''; return COLORI.filter((w) => new RegExp(`\\b(?:non)?${w}s?\\b`, 'i').test(t)); };
A('Balduvian Shaman|{T}', T31('enchantment you control', (t) => !!t.x && t.x.controller === t.me && castSpecW(t.x) && !/(?:^|\n)Cumulative upkeep/i.test(t.x.obj.card.faces?.[0]?.oracleText ?? t.x.obj.card.oracleText), (c) => {
  c.v.t = c.t!.obj.id;
  c.v.da = presenti(c.t!.obj);
  if (c.v.da.length) c.opt('a', (c.v.da as string[]).map((w) => COLORE[COLORI.indexOf(w)]), { txt: 'quale parola di colore cambi?' });
}), (c) => { c.v.w = (c.v.da as string[])[Math.max(0, c.i('a'))]; c.v.su = COLORI.filter((w) => w !== c.v.w); if (c.v.w) c.opt('b', (c.v.su as string[]).map((w) => COLORE[COLORI.indexOf(w)]), { txt: 'con quale parola la sostituisci?' }); },
(c) => {
  const x = c.perm(c.v.t);
  if (!x) return;
  const b = ownCard(x.obj), a = (c.v.su as string[])[Math.max(0, c.i('b'))], f = tinge([c.v.w], a);
  const card = { ...b, id: `${b.id}:sciamano`, ...testo(b, (t, n) => `${c.v.w ? f(t, n) : t}\nCumulative upkeep {1}`) };
  becomeCard(c.s, x, card, false);
  c.log(`${nm(c.s, x.obj)}: ${c.v.w ? `"${COLORE[COLORI.indexOf(c.v.w)]}" diventa "${COLORE[COLORI.indexOf(a)]}", e ` : ''}ottiene Mantenimento cumulativo {1}.`);
});
const castSpecW = (x: Permanent): boolean => (x.obj.card.faces?.[0]?.colors ?? x.obj.card.colors).includes('W');
/** Per l'IA è solo un costo in più: non la usa. */
vale({ 'Balduvian Shaman|{T}': -20 });

// ————— City in a Bottle —————
/** I nomi stampati per la prima volta in Arabian Nights (Mountain era già uscita prima). */
const ARABI = new Set("Abu Ja'far|Aladdin|Aladdin's Lamp|Aladdin's Ring|Ali Baba|Ali from Cairo|Army of Allah|Bazaar of Baghdad|Bird Maiden|Bottle of Suleiman|Brass Man|Camel|City in a Bottle|City of Brass|Cuombajj Witches|Cyclone|Dancing Scimitar|Dandan|Desert|Desert Nomads|Desert Twister|Diamond Valley|Drop of Honey|Ebony Horse|El-Hajjaj|Elephant Graveyard|Erg Raiders|Erhnam Djinn|Eye for an Eye|Fishliver Oil|Flying Carpet|Flying Men|Ghazban Ogre|Giant Tortoise|Guardian Beast|Hasran Ogress|Hurr Jackal|Ifh-Biff Efreet|Island Fish Jasconius|Island of Wak-Wak|Jandor's Ring|Jandor's Saddlebags|Jeweled Bird|Jihad|Junun Efreet|Juzam Djinn|Khabal Ghoul|King Suleiman|Kird Ape|Library of Alexandria|Magnetic Mountain|Merchant Ship|Metamorphosis|Mijae Djinn|Moorish Cavalry|Nafs Asp|Oasis|Old Man of the Sea|Oubliette|Piety|Pyramids|Repentant Blacksmith|Ring of Ma'ruf|Rukh Egg|Sandals of Abdallah|Sandstorm|Serendib Djinn|Serendib Efreet|Shahrazad|Sindbad|Singing Tree|Sorceress Queen|Stone-Throwing Devils|Unstable Mutation|War Elephant|Wyluli Wolf|Ydwen Efreet".split('|'));
const liscio = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'");
const arabo = (o: CardObject): boolean => !o.faceDown && ARABI.has(liscio(o.card.faces?.[0]?.name ?? o.card.name));
const vittime = (state: GameState, w: number): Permanent[] => state.battlefield.filter((x) => x.obj.id !== w && !x.obj.token && !x.obj.isToken && (arabo(x.obj) || (!!x.obj.x11?.spy32 && [...NOMI].some((n) => ARABI.has(liscio(n))))));
L('Whenever one or more other nontoken permanents with a name originally printed in the Arabian Nights expansion are on the battlefield, their controllers sacrifice them.', (s) => x30(s, 'citta32', {}));
L("Players can't cast spells or play lands with a name originally printed in the Arabian Nights expansion.", (s) => x30(s, 'arabi32', {}));
D('citta32', (c) => { for (const x of vittime(c.s, c.src.id)) c.sac(x); });
{ const was = ACT31.noCast; ACT31.noCast = (state, p, o) => !!was?.(state, p, o) || (arabo(o) && rules30<object>(state, 'arabi32').length > 0); }

// ————— Lightning Storm —————
L('~ deals X damage to any target, where X is 3 plus the number of charge counters on ~.', (s, spell) => read31(s, spell, ['~ deals X damage to any target, where X is TEMPESTA32.']));
N31('TEMPESTA32', ({ src }) => 3 + Number(src?.x11?.car32 ?? 0));
L('Discard a land card: Put two charge counters on ~. You may choose a new target for it. Any player may activate this ability but only if ~ is on the stack.', (s) => x30(s, 'storm32', {}));
const tempesta = (state: GameState): StackItem | undefined => [...state.stack].reverse().find((i) => (i.kind === 'spell' || i.castFree) && !i.source.faceDown && !!scriptFor(i.source.card).x11?.storm32);
D32.storm = (state, _p, o) => state.stack.length > 0 && isLand(o) && !!tempesta(state);
D('carica32', (c) => {
  const it = c.s.stack.find((i) => i.id === c.v.it);
  if (!it) return;
  bag(it.source).car32 = Number(it.source.x11?.car32 ?? 0) + 2;
  c.log(`Due segnalini carica su ${it.source.card.name}: ora infligge ${3 + Number(it.source.x11?.car32)} danni.`);
  if (c.pl().isHuman) { newTargets13(c.s, c.me, c.src, it, true); return; }
  const nuovo = bersaglioIA(c.s, c.me, it);
  if (nuovo) { it.targets = [nuovo]; c.log(`${c.name()} sceglie un nuovo bersaglio per ${it.source.card.name}: ${nuovo.kind === 'player' ? c.name(nuovo.id) : c.perm(nuovo.id)?.obj.card.name}.`); }
});
D32.stormGo = (state, p, o) => {
  const it = tempesta(state)!;
  log(state, `${state.players[p].name} scarta ${o.card.name} per ${it.source.card.name}.`, p);
  discardObj(state, p, o);
  pushTo(state, p, it.source, 'carica32', { v: { it: it.id } });
};
const contro = (state: GameState, p: PlayerId, t: TargetRef | undefined): boolean => (t?.kind === 'player' ? t.id === p : t?.kind === 'perm' && findPerm(state, t.id)?.controller === p);
/** Dove l'IA manda la tempesta: se colpisce lei, contro chi l'ha lanciata (o l'avversario con meno vita). */
function bersaglioIA(state: GameState, p: PlayerId, it: StackItem): TargetRef | undefined {
  if (!contro(state, p, it.targets?.[0])) return undefined;
  const e = it.effects.find(effectNeedsTarget);
  const l = e ? legalTargets(state, it.controller, e as Effect, it.source).filter((t) => t.kind === 'player' && t.id !== p && !state.players[t.id].lost) : [];
  return l.find((t) => t.id === it.controller) ?? l.sort((a, b) => state.players[a.id].life - state.players[b.id].life)[0];
}
{ const was = ACT31.decide; ACT31.decide = (state, me) => {
  const h = was?.(state, me);
  if (h) return h;
  const it = state.stack.length ? tempesta(state) : undefined;
  if (!it || state.stack.at(-1) !== it || it.choice) return undefined;
  // Si difende scartando una terra; se la magia è sua, ne scarta quanto basta per uccidere.
  const t = it.targets?.[0], n = state.players[me].hand.filter(isLand).length, v = t?.kind === 'player' ? state.players[t.id].life : 0, d = 3 + Number(it.source.x11?.car32 ?? 0);
  if (!bersaglioIA(state, me, it) && !(it.controller === me && t?.kind === 'player' && t.id !== me && v > d && v <= d + 2 * n)) return undefined;
  const o = state.players[me].hand.find(isLand);
  return o ? { type: 'channel', card: o.id } : undefined;
}; }

// ————— Attrazioni —————
/** Quali numeri sono accesi, per nome: le stampe di una stessa Attrazione li hanno diversi, e la carta qui non li porta scritti. */
const LUCI: Record<string, number[][]> = {
  'Balloon Stand': [[2, 6], [3, 6], [4, 6], [5, 6]],
  'Pick-a-Beeble': [[2, 3, 6], [2, 4, 6], [2, 5, 6], [3, 4, 6], [3, 5, 6], [4, 5, 6]],
  'Ferris Wheel': [[4, 5, 6]],
};
/** Per le altre Attrazioni: tre numeri accesi (il 6 lo è sempre, l'1 mai). */
const luci = (o: CardObject): number[] => { const l = LUCI[o.card.name] ?? [[2, 4, 6], [3, 5, 6], [4, 5, 6]]; return l[o.id % l.length]; };
const mazzo = (state: GameState, p: PlayerId): CardObject[] | undefined => state.players[p].x11?.attr32 as unknown as CardObject[] | undefined;
const attrazioni = (state: GameState, p: PlayerId): Permanent[] => state.battlefield.filter((x) => x.controller === p && !x.obj.faceDown && hasSubtype(x.obj, 'Attraction'));
D32.open = (state, p) => {
  const o = mazzo(state, p)?.shift();
  if (!o) return false;
  const x = enterBattlefield(state, o, p);
  log(state, `${state.players[p].name} apre un'Attrazione: ${o.card.name} (numeri accesi: ${luci(o).join(', ')}).`, p);
  note(state, { e: 'apre32', p, o: x.obj.id });
  return true;
};
D32.visit = (state, p, n) => {
  if (n <= 3) phaseIn(state, (x) => x.x11?.ruota32 === p);
  for (const x of attrazioni(state, p)) if (luci(x.obj).includes(n)) { log(state, `${state.players[p].name} visita ${nm(state, x.obj)}.`, p); notePerm(state, 'visit31', x); }
};
const VISITA = { h: { e: 'visit31', self: true } };
K('Balloon Stand|Visit', VISITA,
  (c) => { const l = c.mine('Balloon'); c.opt('m', ['Crea un Palloncino 1/1 rosso volante', ...(l.length ? ['Sacrifica un Palloncino: una creatura ha volare fino a fine turno'] : [])], { txt: 'quale modo scegli?', ai: 0 }); },
  (c) => { if (c.i('m') === 0) { c.do('Create a 1/1 red Balloon creature token with flying.'); c.stop(); } else c.pick('s', c.mine('Balloon'), { bad: true, txt: 'quale Palloncino sacrifichi?' }); },
  (c) => { const [x] = c.got('s'); if (!x || !c.sac(x)) { c.stop(); return; } c.pick('t', c.legal('creature'), { txt: 'quale creatura ottiene volare?' }); },
  (c) => { for (const x of c.got('t')) c.pump(x, 0, 0, 'flying'); });
N('Balloon Stand', '• Create', '• Sacrifice');
K('Pick-a-Beeble|Visit', VISITA, (c) => {
  c.ctr(c.self, 'luck', c.roll(6));
  c.do('Create a Treasure token.');
  if (c.ctrs(c.self, 'luck') >= 6) { c.log(`${c.name()} vince il premio di ${c.src.card.name}!`); push(c, 'premio32'); }
});
N('Pick-a-Beeble', 'Prize');
D('premio32', (c) => { c.do('Create two Treasure tokens.'); c.sac(c.self); if (!D32.open!(c.s, c.me)) c.log('Nessun\'altra Attrazione da aprire.'); });
K('Ferris Wheel|Visit', VISITA, (c) => c.pick('x', c.legal('creature').filter((x) => !((x.x11?.giro32 as number[] | undefined) ?? []).includes(c.src.id)), { bad: true, txt: 'quale creatura sale sulla ruota (fuori fase finché non tiri 3 o meno visitando le Attrazioni)?' }), (c) => {
  for (const x of c.got('x')) {
    bag(x).giro32 = [...((x.x11?.giro32 as number[] | undefined) ?? []), c.src.id];
    bag(x).ruota32 = c.me;
    c.log(`${nm(c.s, x.obj)} va fuori fase.`);
    phaseOut(c.s, x);
  }
});
{ const was = TSELF31.stay; TSELF31.stay = (state, x) => x.x11?.ruota32 !== undefined || !!was?.(state, x); }

// ————— I momenti —————
const prima = ACT30.event;
ACT30.event = (state, ev) => {
  prima?.(state, ev);
  // All'inizio della prima fase principale si tira per visitare le Attrazioni (non usa la pila).
  if (ev.e === 't:main1') { const [a] = attrazioni(state, state.active); if (a) resolveEffects(state, state.active, a.obj, [c9('visita31')], []); return; }
  if (ev.e !== 't:sba' || state.step === 'mulligan') return;
  // Un'Attrazione che andrebbe nel cimitero, in mano o nel grimorio finisce fuori dal gioco.
  for (const q of state.players) if (q.x11?.attr32) for (const z of [q.graveyard, q.hand, q.library]) for (const o of z.filter((y) => hasSubtype(y, 'Attraction'))) z.splice(z.indexOf(o), 1);
  for (const [w] of rules30<object>(state, 'psy32')) {
    const now = w.attachedTo;
    if (w.x11?.psyL32 === now) continue;
    bag(w).psyL32 = now;
    if (w.x11) { delete w.x11.psy32; delete w.x11.psyN32; }
    if (now === undefined) continue;
    const l = names21(state, w.controller, 'creature');
    if (l.length) askOpt10(state, w.controller, w.obj, { why: 'psyN32', options: l, min: 1, max: 1, ai: [0] }, 'quale nome di carta creatura scegli?');
  }
  for (const [w] of rules30<object>(state, 'citta32')) {
    if (!vittime(state, w.obj.id).length || state.stack.some((i) => i.source.id === w.obj.id && i.effects.length > 1)) continue;
    pushTo(state, w.controller, w.obj, 'citta32');
  }
};
