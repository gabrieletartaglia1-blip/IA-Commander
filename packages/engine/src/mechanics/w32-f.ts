/**
 * Ondata 32, gruppo f: le carte bandite in Commander rimaste dell'elenco di Gabriele. Regole della quinta lettura (vedi README.md).
 * Restano bandite: qui si insegna solo al motore a giocarle, se qualcuno le mette nel mazzo.
 *
 * Zona ante, cambi di proprietario, turni saltati e sotto-partite stanno in w32-f2.ts; il mana di Channel in w32-f-canale.ts.
 *
 * Destrezza (Chaos Orb, Falling Star): non si può lanciare davvero una carta sul tavolo, quindi il lancio si simula. Chi lancia mira un
 * permanente (non è un bersaglio, come sulla carta), poi il generatore della partita estrae un numero da 1 a 6:
 *   1 = la carta non si gira del tutto (nessun effetto); 2-4 = tocca solo ciò a cui si mirava;
 *   5 = tocca anche un permanente vicino; 6 = anche due vicini.
 * "Vicini" sono i permanenti accanto sullo stesso campo (stesso controllore, prima e dopo nell'ordine d'ingresso).
 */
import { activateAbility, bag, colorsOf, creaturesOf, fireTriggers, findPerm, isCreature, isLand, isType, log, nm, power, rng, saveRng, st11, toughness } from '../game.ts';
import { parseCost, planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { ACT30, ACT31 } from './registry.ts';
import { loseLife } from './life.ts';
import { sub16 } from '../abilities.ts';
import { A, T31, merge31, vale as valeA } from './w31-activated-lib.ts';
import { x30 } from './w30-statics-lib.ts';
import { B0, H, L, ask312, onAsk } from './w31-statics2-lib.ts';
import { outOfCombat } from './w31-trigself-lib.ts';
import { type Ctx, K, type Part, S, T, cmcOf, eff30, permCol } from './w31-trigother-lib.ts';
import { GANCI32F, canale32, vitaIA32 } from './w32-f-canale.ts';
import { alCimitero32, ante32, cambiaPadrone32, chiedi32, punta32, puntaCima32, togliAnte32 } from './w32-f2.ts';

// ————— Quanto valgono per l'IA —————

type Voto = (s: GameState, me: PlayerId) => number;
const VOTI = new Map<string, Voto>();
let CHIAVI: Map<string, Voto> | undefined;
/** Una magia scritta a passi, con quanto la vuole lanciare l'IA. */
function M(testo: string, voto: Voto, ...parts: Part[]) { S(testo, ...parts); VOTI.set(testo, voto); }
{
  const prima = ACT31.score;
  ACT31.score = (e, s, me) => {
    const x = e as { kind: string; id?: string; s?: string };
    if (x.kind === 'c9' && x.id?.startsWith('k30')) {
      if (!CHIAVI) { CHIAVI = new Map(); for (const [t, v] of VOTI) { const k = (eff30(t)?.[0] as { s?: string } | undefined)?.s?.split('§')[0]; if (k) CHIAVI.set(k, v); } }
      const [k, i] = String(x.s).split('§'), v = CHIAVI.get(k);
      if (v) return i === '0' ? v(s, me) : 0;
    }
    // Time Vault STAPpata: un turno in più vale sempre la pena.
    if (x.kind === 'custom' && x.id === 'extraTurns' && s.battlefield.some((y) => y.controller === me && !y.tapped && y.obj.card.name === 'Time Vault')) return 8;
    return prima?.(e, s, me) ?? 0;
  };
}
const vale = (x: Permanent): number => (isLand(x.obj) ? 3 : x.obj.token || x.obj.isToken ? 1 : 1 + cmcOf(x.obj)) + (isCreature(x.obj) ? (power(x) + toughness(x)) / 3 : 0);
const altri = (s: GameState, me: PlayerId) => s.players.filter((q) => !q.lost && q.id !== me);

// ————— Ante —————

/** Chiede a un giocatore se punta la prima carta del grimorio; `punta` legge la risposta e lo fa. */
const chiediAnte = (c: Ctx, tag: string, p: PlayerId, ai: boolean, perche: string) => { if (c.pl(p).library.length) c.yes(tag, `punti la prima carta del tuo grimorio (zona ante)? ${perche}`, { p, ai }); };
const punta = (c: Ctx, tag: string, p: PlayerId): boolean => c.y(tag) && puntaCima32(c.s, p);
const perde = (c: Ctx, p: PlayerId) => c.do('Target player loses the game.', { on: [p] });

A('Amulet of Quoz|{T}', T('opponent', (c) => { c.v.p = c.tp!; chiediAnte(c, 'a', c.tp!, true, `Altrimenti ${c.name()} lancia una moneta: se vince perdi la partita, se perde la perde lui.`); }),
  (c) => { const p = c.v.p as PlayerId; if (punta(c, 'a', p)) return; perde(c, c.flip() ? p : c.me); });
// Nel proprio mantenimento di solito il motore non si ferma: se l'amuleto si può usare, lo chiede (l'IA rischia solo se sta per perdere).
{
  const prima = ACT30.event;
  ACT30.event = (s, ev) => {
    prima?.(s, ev);
    if (ev.e !== 't:upkeep') return;
    for (const x of s.battlefield) if (x.controller === s.active && !x.tapped && !x.obj.faceDown && x.obj.card.name === 'Amulet of Quoz') {
      const ps = altri(s, x.controller).sort((a, b) => b.life - a.life);
      if (ps.length) ask312(s, x.controller, x.obj, 'quoz32', ['Non lo uso', ...ps.map((q) => `Contro ${q.name}`)], { ids: [-1, ...ps.map((q) => q.id)], ai: [s.players[x.controller].life <= 4 ? 1 : 0], txt: 'è il tuo mantenimento: vuoi TAPparlo e sacrificarlo?' });
    }
  };
}
onAsk('quoz32', ({ state, player, x, picks, ids }) => {
  const p = ids[picks[0] ?? 0];
  if (p === undefined || p < 0 || !x || x.tapped || x.controller !== player) return;
  // A pila vuota, nel mantenimento, si apre per un attimo la finestra in cui il giocatore può agire.
  const { stepWin, waitingFor } = state;
  state.stepWin = { key: 'quoz32', step: 'upkeep', passed: [], open: true };
  state.waitingFor = player;
  try { activateAbility(state, player, x.obj.id, 0, [{ kind: 'player', id: p }]); } finally { state.stepWin = stepWin; state.waitingFor = waitingFor; }
});

M('Discard your hand, ante the top card of your library, then draw seven cards.', (s, me) => (s.players[me].library.length > 15 ? 14 - 2 * Math.max(0, s.players[me].hand.length - 1) : -20),
  (c) => { for (const o of [...c.pl().hand]) c.discard(o); puntaCima32(c.s, c.me); c.draw(7); });
M('Each player antes the top card of their library.', () => 0, (c) => { for (const p of c.all) puntaCima32(c.s, p); });
M('Each player may ante the top card of their library. If a player does, that player\'s life total becomes 20.', (s, me) => (20 - s.players[me].life) * 0.6 - altri(s, me).reduce((n, q) => n + Math.max(0, 20 - q.life), 0) * 0.2,
  (c) => { for (const p of c.all) chiediAnte(c, `a${p}`, p, c.pl(p).life < 20, `Se lo fai, i tuoi punti vita diventano 20 (ora sono ${c.pl(p).life}).`); },
  (c) => { for (const p of c.all) if (punta(c, `a${p}`, p)) { const d = 20 - c.pl(p).life; if (d > 0) c.gain(d, p); else c.lose(-d, p); } });
// Il bersaglio nella zona ante si sceglie quando si risolve (come le carte nei cimiteri); senza carte lì la magia non si può lanciare (`noCast`).
M('You own target card in the ante. Exchange that card with the top card of your library.', (s, me) => (ante32(s).some((o) => o.owner !== me || cmcOf(o) > 3) ? 3 : -20), (c) => {
  const l = [...ante32(c.s)].sort((a, b) => cmcOf(b) - cmcOf(a));
  c.v.l = l.map((o) => o.id);
  c.opt('o', l.map((o) => `${o.card.name} (${c.name(o.owner)})`), { txt: 'quale carta nella zona ante prendi?' });
}, (c) => {
  const o = ante32(c.s).find((x) => x.id === (c.v.l as number[])[c.i('o')]);
  if (!o) return;
  if (o.owner !== c.me) cambiaPadrone32(c.s, o, c.me);
  // Lo scambio serve una carta da dare: senza grimorio resta puntata.
  const [cima] = c.top();
  if (!cima) return;
  c.takeOut(cima); togliAnte32(c.s, o);
  c.pl().library.unshift(o);
  punta32(c.s, cima);
  c.log(`${c.name()} mette ${o.card.name} in cima al suo grimorio.`);
});
A('Jeweled Bird|{T}', (c) => {
  const x = c.self, o = c.src;
  if (!x || x.obj.token || x.obj.isToken) return;
  // Va nella zona ante lasciando il campo: di mezzo passa dall'esilio, senza restarci.
  if (!c.exile(x) || !c.takeOut(o)) return;
  punta32(c.s, o);
  for (const y of ante32(c.s).filter((y) => y.owner === c.me && y.id !== o.id)) alCimitero32(c.s, y);
  c.draw(1);
});

// ————— Cambi di proprietario —————

A('Bronze Tablet|{4}, {T}', T31('permanent', (t) => !!t.x && !t.x.obj.token && !t.x.obj.isToken && t.x.obj.owner !== t.me, (c) => {
  const x = c.t!, p = x.obj.owner;
  c.v.o = x.obj.id; c.v.p = p;
  if (c.self) c.exile(c.self);
  c.exile(x);
  if (c.pl(p).life >= 10) c.yes('y', `paghi 10 punti vita? Altrimenti ${c.name()} diventa proprietario di ${x.obj.card.name} (e tu di ${c.src.card.name}).`, { p, ai: c.pl(p).life > 22 && vale(x) >= 5 });
}, { aim: 'theirs' }), (c) => {
  const p = c.v.p as PlayerId, t = c.obj(c.src.id), o = c.obj(c.v.o);
  if (c.y('y')) { c.lose(10, p); if (t && !c.self) alCimitero32(c.s, t); return; }
  if (t) cambiaPadrone32(c.s, t, p);
  if (o && c.s.players.some((q) => q.exile.includes(o))) cambiaPadrone32(c.s, o, c.me);
});
A('Tempest Efreet|{T}', T('opponent', (c) => {
  const p = (c.v.p = c.tp!) as PlayerId;
  if (c.pl(p).life >= 10) c.yes('y', `paghi 10 punti vita? Altrimenti ${c.name()} si tiene una carta a caso della tua mano (e tu ${c.src.card.name}).`, { p, ai: c.pl(p).life > 25 && c.pl(p).hand.length > 0 });
}), (c) => {
  const p = c.v.p as PlayerId;
  if (c.y('y')) { c.lose(10, p); return; }
  const o = c.random(c.pl(p).hand), e = c.obj(c.src.id);
  if (!o) return;
  c.reveal([o], p);
  // Una pedina (o un comandante) non cambia proprietario: lo scambio non avviene.
  if (!e || o.isCommander || !cambiaPadrone32(c.s, e, p)) return;
  cambiaPadrone32(c.s, o, c.me);
  alCimitero32(c.s, e);
});
A('Timmerian Fiends|{B}{B}{B}', T('artifact', (c) => {
  const x = c.t!, p = x.obj.owner;
  c.v.o = x.obj.id; c.v.p = p;
  chiediAnte(c, 'a', p, vale(x) >= 3, `Altrimenti ${c.name()} si prende ${x.obj.card.name}.`);
}, 'theirs'), (c) => {
  const p = c.v.p as PlayerId, x = c.perm(c.v.o), e = c.obj(c.src.id);
  if (punta(c, 'a', p) || !x) return;
  if (p !== c.me) { if (!e || x.obj.token || x.obj.isToken || x.obj.isCommander || !cambiaPadrone32(c.s, e, p)) return; cambiaPadrone32(c.s, x.obj, c.me); }
  alCimitero32(c.s, x.obj);
  if (e) alCimitero32(c.s, e);
});

// ————— Destrezza —————

const MIRA = ' Il lancio è simulato: su 6 casi, in 1 la carta non si gira e non fa nulla, in 3 tocca solo il permanente a cui miri, in 2 anche uno o due vicini.';
/** Mira un permanente, e poi `caduta` dice che cosa si tocca. L'IA: il più utile da colpire (`voto`) fra quelli degli avversari. */
function mira(c: Ctx, xs: Permanent[], cosa: string, voto: (x: Permanent) => number) {
  const v = (x: Permanent) => (x.controller === c.me ? -100 : 0) + voto(x), l = [...xs].sort((a, b) => v(b) - v(a));
  c.ask('m', l.map((x) => `${nm(c.s, x.obj)}${x.controller !== c.me ? ` (${c.name(x.controller)})` : ''}`), l.map((x) => x.obj.id), 1, 1, [0], `a quale ${cosa} miri?${MIRA}`);
}
function caduta(c: Ctx, ok: (x: Permanent) => boolean): Permanent[] {
  const [m] = c.got('m'), r = rng(c.s), n = r.int(6) + 1, verso = r.int(2) ? 1 : -1;
  saveRng(c.s, r);
  if (!m) return [];
  if (n === 1) { c.log(`${c.src.card.name} non si gira del tutto: nessun effetto.`); return []; }
  const l = c.perms('', m.controller).filter((x) => ok(x) || x === m), i = l.indexOf(m);
  const vicini = [l[i + verso], l[i - verso]].filter((x): x is Permanent => !!x).slice(0, Math.max(0, n - 4));
  const out = [m, ...vicini];
  c.log(`${c.src.card.name} si gira e cade su ${out.map((x) => nm(c.s, x.obj)).join(', ')}.`);
  return out;
}
const vera = (x: Permanent) => !x.obj.token && !x.obj.isToken;
A('Chaos Orb|{1}, {T}', (c) => { if (c.self) mira(c, c.perms().filter((x) => x !== c.self), 'permanente', (x) => (vera(x) ? vale(x) : 0)); }, (c) => {
  if (!c.self) return;
  const l = caduta(c, () => true);
  for (const x of l) if (vera(x)) c.destroy(x);
  c.destroy(c.self);
});
M("Flip ~ onto the playing area from a height of at least one foot. ~ deals 3 damage to each creature it lands on. Tap all creatures dealt damage by ~. If ~ doesn't turn completely over at least once during the flip, it has no effect.",
  (s, me) => Math.max(0, ...altri(s, me).flatMap((q) => creaturesOf(s, q.id)).filter((x) => toughness(x) - x.damage <= 3).map((x) => vale(x) * 0.7)),
  (c) => mira(c, c.perms('creature'), 'creatura', (x) => vale(x) - (toughness(x) - x.damage > 3 ? 50 : 0)),
  (c) => { const l = caduta(c, (x) => isCreature(x.obj)); for (const x of l) { const d = x.damage; c.dmg(x, 3); if (x.damage > d) { c.v[`t${x.obj.id}`] = 1; if (!x.tapped) { x.tapped = true; fireTriggers(c.s, 'becomesTapped', [x]); } } } });

valeA({
  'Chaos Orb|{1}, {T}': (s, me) => Math.max(0, ...altri(s, me).flatMap((q) => s.battlefield.filter((x) => x.controller === q.id && vera(x) && !isLand(x.obj))).map((x) => vale(x) * 0.8 - 1)),
  'Jeweled Bird|{T}': (s, me) => (s.players[me].library.length > 5 ? 2 + ante32(s).filter((o) => o.owner === me).length : 0),
});

// ————— Shahrazad —————

M("Players play a Magic subgame, using their libraries as their decks. Each player who doesn't win the subgame loses half their life, rounded up.", (s, me) => (s.players[me].library.length >= 25 && s.players[me].life <= 30 ? 2 : -20), (c) => chiedi32(c.s, c.src.card.name));

// ————— Balance —————

const conta = (c: Ctx, f: (p: PlayerId) => number) => Math.min(...c.all.map(f));
/** Ognuno sceglie quali tenere (tanti quanti chi ne ha meno) e poi tutti insieme sacrificano gli altri. */
const pareggia = (sp: 'land' | 'creature', nome: string): Part[] => [
  (c) => { const n = conta(c, (p) => c.perms(sp, p).length); c.v[`n${sp}`] = n; for (const p of c.all) { const l = c.perms(sp, p); if (n && l.length > n) c.pick(`${sp}${p}`, l, { p, min: n, max: n, txt: `quali ${n} ${nome} tieni? (le altre si sacrificano)` }); } },
  (c) => { const n = c.v[`n${sp}`] as number; const via: Permanent[] = []; for (const p of c.all) { const l = c.perms(sp, p); if (l.length <= n) continue; const t = n ? c.got(`${sp}${p}`) : []; via.push(...l.filter((x) => !t.includes(x))); } for (const x of via) c.sac(x); },
];
M('Each player chooses a number of lands they control equal to the number of lands controlled by the player who controls the fewest, then sacrifices the rest. Players discard cards and sacrifice creatures the same way.', (s, me) => {
  const vivi = s.players.filter((q) => !q.lost), terre = (p: PlayerId) => s.battlefield.filter((x) => x.controller === p && isLand(x.obj)).length;
  const mano = (p: PlayerId) => s.players[p].hand.length - (p === me ? 1 : 0), cr = (p: PlayerId) => creaturesOf(s, p);
  const mt = Math.min(...vivi.map((q) => terre(q.id))), mm = Math.min(...vivi.map((q) => mano(q.id))), mc = Math.min(...vivi.map((q) => cr(q.id).length));
  const perso = (p: PlayerId) => (terre(p) - mt) * 3 + (mano(p) - mm) * 2 + cr(p).map(vale).sort((a, b) => a - b).slice(0, cr(p).length - mc).reduce((n, v) => n + v, 0);
  return altri(s, me).reduce((n, q) => n + perso(q.id), 0) / Math.max(1, vivi.length - 1) - perso(me) * 1.2 - 3;
},
...pareggia('land', 'terre'),
(c) => { const n = conta(c, (p) => c.pl(p).hand.length); for (const p of c.all) { const k = c.pl(p).hand.length - n; if (k > 0) c.askDiscard(`d${p}`, { p, min: k, max: k, txt: `quali ${k} carte scarti?` }); } },
(c) => { for (const p of c.all) for (const o of c.gotC(`d${p}`)) c.discard(o, p); },
...pareggia('creature', 'creature'));

// ————— Channel —————

/** Il giocatore paga 1 punto vita e aggiunge {C} (azione `life32`). */
export function paga32(state: GameState, player: PlayerId): boolean {
  if (!canale32(state, player) || state.players[player].life < 1 || st11(state).lifeLock?.[player]) return false;
  loseLife(state, player, 1);
  state.players[player].manaPool.push('C');
  log(state, `${state.players[player].name} paga 1 punto vita e aggiunge {C} (Channel).`, player);
  return true;
}
GANCI32F.paga = paga32;
M('Until end of turn, any time you could activate a mana ability, you may pay 1 life. If you do, add {C}.', (s, me) => {
  // Vale se permette di lanciare subito qualcosa di grosso che adesso non si può pagare.
  const max = vitaIA32(s, me);
  const l = s.players[me].hand.concat(s.players[me].commandZone).filter((o) => !isLand(o) && cmcOf(o) >= 5).filter((o) => { const k = parseCost(o.card.faces?.[0]?.manaCost ?? o.card.manaCost); const c2 = { generic: Math.max(0, k.generic - max) + 0, pips: [...k.pips, ['G'], ['G']] as typeof k.pips }; return !planPayment(s, me, k) && !!planPayment(s, me, c2); });
  return l.length ? Math.max(...l.map(cmcOf)) : -20;
}, (c) => {
  const was = st11(c.s).channel32 as unknown as { t: number; ps: PlayerId[] } | undefined;
  st11(c.s).channel32 = { t: c.s.turn, ps: [...(was?.t === c.s.turn ? was.ps : []), c.me] } as never;
  c.log(`Fino a fine turno ${c.name()} può pagare 1 punto vita per aggiungere {C}, quante volte vuole.`);
});

// ————— Flash —————

const scontato = (o: CardObject): string | undefined => {
  const m = o.card.faces?.[0]?.manaCost ?? o.card.manaCost;
  if (!m) return undefined; // senza costo di mana non si può pagare
  let via = 2;
  return m.replace(/\{X\}/g, '').replace(/\{(\d+)\}/g, (_t, n: string) => { const k = Math.min(via, Number(n)); via -= k; return Number(n) - k ? `{${Number(n) - k}}` : ''; }) || '{0}';
};
const paga = (c: Ctx, o: CardObject): boolean => { const k = scontato(o); return !!k && !!planPayment(c.s, c.me, parseCost(k)); };
M('You may put a creature card from your hand onto the battlefield. If you do, sacrifice it unless you pay its mana cost reduced by {2}.', (s, me) => {
  const v = s.players[me].hand.filter((o) => isType(o, 'Creature')).map((o) => { const k = scontato(o); if (!k) return 0; const p = parseCost(k); return planPayment(s, me, { generic: p.generic + 1, pips: [...p.pips, ['U']] }) ? cmcOf(o) : 0; });
  return Math.max(0, ...v) > 3 ? Math.max(...v) : -20;
}, (c) => { const l = c.hand('creature').sort((a, b) => Number(paga(c, b)) - Number(paga(c, a)) || cmcOf(b) - cmcOf(a)); c.v.ok = l.filter((o) => paga(c, o)).map((o) => o.id); c.card('o', l, { ai: l.some((o) => paga(c, o)) ? undefined : false, txt: 'quale creatura metti sul campo? (poi paghi il suo costo ridotto di {2} o la sacrifichi)' }); },
(c) => { const [o] = c.gotC('o'), x = c.bf(o, c.me); if (!o || !x) return c.stop(); c.v.x = x.obj.id; const k = scontato(o); if (k) c.pay('p', k, { txt: `altrimenti sacrifichi ${o.card.name}` }); },
(c) => { if (!c.paid('p')) c.sac(c.perm(c.v.x)); });

// ————— Trade Secrets —————

const segreti: Part[] = [
  (c) => { c.draw(2, c.p); const l = c.pl().library.length; if (l || c.pl().isHuman) c.amount('n', 4, 'quante carte peschi?', { ai: Math.min(4, Math.max(0, l - 5)) }); },
  (c) => { c.draw(c.amt('n')); if (!c.pl(c.p).lost) c.yes('r', `ripeti? Peschi altre due carte e ${c.name()} ne pesca fino a quattro.`, { p: c.p, ai: c.pl(c.p).hand.length <= 3 && c.pl(c.p).library.length > 20 }); },
  (c) => { if (c.y('r')) c.do('Ripeti Trade Secrets.', { sp: c.p }); },
];
S('Ripeti Trade Secrets.', ...segreti);
M('Target opponent draws two cards, then you draw up to four cards. That opponent may repeat this process as many times as they choose.', () => 4, T('opponent', (c) => { c.do('Ripeti Trade Secrets.', { sp: c.tp! }); }));

// ————— Permanenti —————

L('Emrakul, the Aeons Torn|Flying, protection', (script) => {
  script.keywords.add('flying');
  const ann = sub16('Annihilator 6', false);
  if (!ann) return false;
  merge31(script as never, ann as never);
  return x30(script, 'prot30', { w: [{ k: 'self' }], q: [{ k: 'spCol32' }] });
});

L('Prophet of Kruphix|Untap all creatures and lands', (script) => { (script.statics.w9 ??= {}).untapOthers = 'spec:creature or land'; });

L('Fastbond|You may play any number of lands', (script) => { script.statics.extraLand = (script.statics.extraLand ?? 0) + 99; });
K('Fastbond|Whenever you play a land', { h: { e: 'land', who: 'you', ok: (h) => !h.first() } }, (c) => c.dmg(c.me, 1));

const presidio = (s: GameState, w: Permanent): boolean => w.enchantedPlayer !== undefined && !!w.chosenColor && !s.players[w.enchantedPlayer].lost && s.battlefield.some((x) => x.controller === w.enchantedPlayer && vera(x) && permCol(x, w.chosenColor!));
H('Jihad|White creatures get', { on: (h, add) => { if (!presidio(h.s, h.w)) return; for (const x of h.s.battlefield) if (isCreature(x.obj) && permCol(x, 'W')) add(x.obj.id, { ...B0, power: 2, toughness: 1 }); } });
// L'IA sceglie insieme avversario e colore: il colore di cui quell'avversario ha più permanenti (il motore da solo sceglierebbe il proprio).
{
  const prima = ACT30.event;
  ACT30.event = (s, ev) => {
    prima?.(s, ev);
    const x = ev.e === 'enter' && ev.o !== undefined ? findPerm(s, ev.o) : undefined;
    if (!x || x.obj.card.name !== 'Jihad' || s.players[x.controller].isHuman) return;
    const l = altri(s, x.controller).flatMap((q) => [...'WUBRG'].map((k) => ({ p: q.id, k, n: s.battlefield.filter((y) => y.controller === q.id && vera(y) && permCol(y, k)).length }))).sort((a, b) => b.n - a.n)[0];
    if (l?.n) { x.enchantedPlayer = l.p; x.chosenColor = l.k as never; }
  };
}
K('Jihad|When the chosen player', { h: { e: 'state31', self: true, ok: (h) => h.w.enchantedPlayer !== undefined && !!h.w.chosenColor && !presidio(h.s, h.w) } }, (c) => c.sac(c.self));

K('Limited Resources|When ~ enters', { h: 'When ~ enters' }, (c) => { for (const p of c.all) { const l = c.perms('land', p); if (l.length > 5) c.pick(`t${p}`, l, { p, min: 5, max: 5, txt: 'quali cinque terre tieni? (le altre si sacrificano)' }); } },
  (c) => { const via: Permanent[] = []; for (const p of c.all) { const l = c.perms('land', p); if (l.length <= 5) continue; const t = c.got(`t${p}`); via.push(...l.filter((x) => !t.includes(x))); } for (const x of via) c.sac(x); });
L("Limited Resources|Players can't play lands", (script) => x30(script, 'noLand32', {}));
{
  const prima = ACT31.noCast;
  ACT31.noCast = (s, p, o) => {
    if (prima?.(s, p, o)) return true;
    if (o.card.name === 'Darkpact' && !ante32(s).length) return true;
    if (!isLand(o)) return false;
    if (s.battlefield.some((x) => x.obj.card.name === 'Limited Resources' && !x.obj.faceDown) && s.battlefield.filter((x) => isLand(x.obj)).length >= 10) return true;
    // Fastbond: l'IA non si uccide giocando terre.
    return !s.players[p].isHuman && s.players[p].landsPlayed > 0 && s.players[p].life <= 5 && s.battlefield.some((x) => x.controller === p && x.obj.card.name === 'Fastbond');
  };
}

const NADU = 'Whenever ~ becomes the target of a spell or ability, reveal the top card of your library. If it\'s a land card, put it onto the battlefield. Otherwise, put it into your hand. This ability triggers only twice each turn.';
/** Quante volte si è già innescata in questo turno: quelle risolte più quelle in pila. */
const naduN = (s: GameState, o: CardObject) => { const n = o.x11?.nadu32 as { t: number; n: number } | undefined; return (n?.t === s.turn ? n.n : 0) + s.stack.filter((i) => i.source.id === o.id && i.text.startsWith('Whenever ~ becomes the target of a spell or ability, reveal the top')).length; };
K(`*|${NADU.slice(0, 80)}`, { h: { e: 'targetPerm', self: true, ok: (h) => naduN(h.s, h.w.obj) < 2 } }, (c) => {
  const b = bag(c.src), n = b.nadu32 as unknown as { t: number; n: number } | undefined;
  b.nadu32 = { t: c.s.turn, n: (n?.t === c.s.turn ? n.n : 0) + 1 } as never;
  const [o] = c.top();
  if (!o) return;
  c.reveal([o]);
  if (isLand(o)) c.bf(o); else c.put(o, 'hand');
});

const TIPI = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'], NOMI = ['Pianura', 'Isola', 'Palude', 'Montagna', 'Foresta'];
K('Sundering Titan|When ~ enters or leaves', { h: ['When ~ enters', 'When ~ leaves the battlefield'] },
  (c) => { for (const [i, t] of TIPI.entries()) c.pick(`l${i}`, c.perms(t).filter((x) => isLand(x.obj)), { bad: true, txt: `scegli una terra ${NOMI[i]}: sarà distrutta.` }); },
  (c) => { for (const x of new Set(TIPI.flatMap((_t, i) => c.got(`l${i}`)))) c.destroy(x); });

L('Time Vault|If you would begin your turn', (script) => x30(script, 'vault32', {}));

// ————— Imprison e Invoke Prejudice —————

K('Imprison|Whenever a player activates', { h: { e: 'act30', host: true, ok: (h) => /^[^:]*\{T\}[^:]*:/.test(h.s.stack.find((i) => i.id === h.ev.n)?.text ?? '') } },
  (c) => { c.v.a = c.abil?.id; c.pay('p', '{1}', { txt: `neutralizzi l'abilità di ${c.sub?.card.name ?? 'quella creatura'}? (altrimenti Imprison è distrutta)` }); },
  (c) => { if (c.paid('p')) { const it = c.s.stack.find((i) => i.id === c.v.a); if (it) c.counter(it); } else c.destroy(c.self); });
K('Imprison|Whenever enchanted creature attacks', { h: [{ e: 'attack', host: true }, { e: 'block', host: true }] },
  (c) => c.pay('p', '{1}', { txt: `TAPpi ${c.sub?.card.name ?? 'la creatura'} e la togli dal combattimento? (altrimenti Imprison è distrutta)` }),
  // I blocchi tolti qui non lasciano traccia: le creature bloccate solo da lei tornano non bloccate, come dice la carta.
  (c) => { if (c.paid('p')) { const x = c.subP; if (x) { if (!x.tapped) { x.tapped = true; fireTriggers(c.s, 'becomesTapped', [x]); } outOfCombat(c, x); c.log(`${nm(c.s, x.obj)} esce dal combattimento.`); } } else c.destroy(c.self); });
K('Invoke Prejudice|Whenever an opponent casts', { h: { e: 'cast', who: 'opp', sp: 'creature', ok: (h) => !!h.o && !creaturesOf(h.s, h.me).some((x) => colorsOf(x.obj).some((k) => colorsOf(h.o!).includes(k))) } },
  (c) => { if (!c.spell) return c.stop(); c.pay('p', `{${c.mv(c.sub)}}`, { p: c.p, txt: `${c.src.card.name}: altrimenti ${c.sub?.card.name} è neutralizzata` }); },
  (c) => { if (c.spell && !c.paid('p')) c.counter(); });
