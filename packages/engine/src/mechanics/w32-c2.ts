/** Ondata 32, gruppo c, seconda parte: danno prevenuto o sostituito, segnalini, abilità prese in prestito, punti vita pagati in carte. */
import { type ActivatedAbility, scriptFor } from '../abilities.ts';
import { activatableAbilities, bag, cmcOf, colorsOf, findPerm, hasSubtype, inRes31, isLand, isType, log, nm, power, pushStack, refreshAttachments, st11, toughness } from '../game.ts';
import { planPayment } from '../mana.ts';
import type { CardObject, GameState, Permanent, PlayerId, TargetRef } from '../types.ts';
import { ACT30, ACT31, MANA32, vita32 } from './registry.ts';
import { log28 } from './turn-log.ts';
import { ownCard } from './become-copy.ts';
import { give30, kinds30 } from './w30-activated-costs.ts';
import { actLines30 } from './w30-statics-rules.ts';
import { rules30, x30 } from './w30-statics-lib.ts';
import { allCtr29, takeCtr29 } from './w29-triggers-text.ts';
import { defineCost } from './w31-reg-statics.ts';
import { paidIds } from './w31-activated-costs.ts';
import { Ctx } from './w30-trigother-lib.ts';
import { A, K, S, T, T31, eff30, vale } from './w31-activated-lib.ts';
import { me31, source, srcId } from './w31-statics1-d.ts';
import { C31, D31, L, SAVED31, read31, time31, timed31 } from './w31-statics1-lib.ts';

type Score = (state: GameState, me: PlayerId) => number;
/** I punti che l'IA dà a un effetto scritto con `S` (li legge `ACT31.score` in w32-c.ts). */
export const SP = new Map<string, Score>();
/** Le abilità che l'IA attiva in risposta o in combattimento (di suo le usa solo nella fase principale): i bersagli, o `undefined` = adesso no. */
const RISP = new Map<string, (state: GameState, me: PlayerId, x: Permanent) => TargetRef[] | undefined>();
let KEYS: Map<string, string> | undefined;
const prima = ACT31.decide;
ACT31.decide = (state, me) => {
  const d = prima?.(state, me);
  if (d) return d;
  const top = state.stack.at(-1);
  if (top ? top.controller === me || top.choice : !state.combatWindow) return undefined;
  KEYS ??= new Map([...RISP.keys()].map((t) => [String((eff30(t)?.[0] as { s?: string } | undefined)?.s), t]));
  for (const x of state.battlefield) {
    if (x.controller !== me || !scriptFor(x.obj.card).activated.some((a) => KEYS!.has(String((a.effects[0] as { s?: string } | undefined)?.s)))) continue;
    for (const { index, ability } of activatableAbilities(state, me, x)) {
      const f = RISP.get(KEYS.get(String((ability.effects[0] as { s?: string } | undefined)?.s)) ?? '');
      const targets = f?.(state, me, x);
      if (targets) return { type: 'activate', perm: x.obj.id, ability: index, targets };
    }
  }
  return undefined;
};
const nemici = (s: GameState, me: PlayerId) => s.stack.filter((i) => i.controller !== me && !i.choice);
/** Una riga riscritta con le frasi di questo file; per il giocatore il testo resta quello della carta. */
export function riga(text: string, line: string) {
  L(text.replaceAll('\n', ' '), (s, isSpell) => {
    const a = s.activated.length, t = s.triggers.length;
    if (!read31(s, isSpell, [line])) return false;
    for (const x of [...s.activated.slice(a), ...s.triggers.slice(t)]) x.text = text;
    return true;
  });
}

// ————— Grell Philosopher —————
K('Grell Philosopher', { h: ['When ~ enters', 'At the beginning of your upkeep'] }, T('artifact an opponent controls', (c) => {
  const a = c.t;
  if (!a) return;
  const txt = actLines30(ownCard(a.obj)).filter((l) => l.k !== 'loy').map((l) => l.t);
  if (!txt.length) return c.log(`${nm(c.s, a.obj)} non ha abilità attivate.`);
  for (const x of c.mine().filter((y) => hasSubtype(y.obj, 'Horror'))) {
    const had = new Set(scriptFor(x.obj.card).activated.map((y) => y.text));
    c.mod(x, { txt }, 'eot');
    const l = scriptFor(x.obj.card).activated.map((y) => y.text).filter((y) => !had.has(y));
    const g = x.x11?.grell32 as unknown as { t: number; l: string[] } | undefined;
    bag(x).grell32 = { t: c.s.turn, l: [...(g?.t === c.s.turn ? g.l : []), ...l] } as never;
  }
  c.log(`Gli Orrori di ${c.name()} hanno le abilità attivate di ${nm(c.s, a.obj)}.`);
}, 'theirs'));

// ————— Ashiok, Wicked Manipulator —————
L('If you would pay life while your library has at least that many cards in it, exile that many cards from the top of your library instead', (s) => x30(s, 'ashiok32', {}));
const esilia = (state: GameState, p: PlayerId, n: number, why: string) => {
  const q = state.players[p];
  const l = q.library.splice(0, n);
  q.exile.push(...l);
  if (l.length) log(state, `${q.name} esilia ${l.length === 1 ? 'la prima carta' : `le prime ${l.length} carte`} del grimorio (${why}).`, p);
};
MANA32.life = (state, p, n) => {
  const w = rules30(state, 'ashiok32', p)[0]?.[0];
  if (!w || state.players[p].library.length < n) return false;
  state.players[p].life += n;
  esilia(state, p, n, `invece di pagare ${n} punti vita: ${w.obj.card.name}`);
  return true;
};
// Chi paga punti vita per una scelta scritta a passi ("paghi 3 punti vita?") usa `c.lose` in un passo dopo la domanda.
const chiede = Ctx.prototype.ask, perde = Ctx.prototype.lose;
Ctx.prototype.ask = function (this: Ctx, tag, options, ids, min, max, ai, txt, p) {
  const l = [...`${txt} ${options.join('; ')}`.matchAll(/\bpag(?:a|hi) (\d+) punt[oi] vita/gi)].map((m) => Number(m[1]));
  if (l.length) this.v.vita32 = l;
  chiede.call(this, tag, options, ids, min, max, ai, txt, p);
};
Ctx.prototype.lose = function (this: Ctx, n: number, p?: PlayerId) { p ??= this.me; perde.call(this, n, p); if ((this.v.vita32 as number[] | undefined)?.includes(n)) vita32(this.s, p, n); };
A('Ashiok, Wicked Manipulator|+1', (c) => {
  const l = c.top(2);
  if (!l.length) return c.stop();
  c.v.l = l.map((o) => o.id);
  c.card('e', l, { min: 1, bad: true, txt: "quale carta esili? (l'altra va in mano)" });
}, (c) => { const [e] = c.gotC('e'); c.put(e, 'exile'); const o = c.obj((c.v.l as number[]).find((id) => id !== e?.id)); if (o) c.put(o, 'hand'); });
C31('a card was put into exile this turn', ({ state }) => log28(state).ev.some((e) => e.e === 'exIn' && !e.token));
A('Ashiok, Wicked Manipulator|−2', (c) => c.tokCard({ name: 'Nightmare', type: 'Creature — Nightmare', text: 'At the beginning of combat on your turn, if a card was put into exile this turn, put a +1/+1 counter on Nightmare.', p: 1, t: 1, colors: 'B' }, 2));
const incubo = (s: GameState, me: PlayerId) => s.players.flatMap((q) => q.exile).filter((o) => o.owner === me && !o.faceDown).reduce((n, o) => n + cmcOf(o), 0);
S('INCUBO32.', T('player', (c) => esilia(c.s, c.tp!, Math.min(incubo(c.s, c.me), c.pl(c.tp).library.length), 'Ashiok'), 'theirs'));
riga('−7: Target player exiles the top X cards of their library, where X is the total mana value of cards you own in exile', '−7: INCUBO32.');
SP.set('INCUBO32.', (s, me) => (s.players.some((q) => q.id !== me && !q.lost && q.library.length <= incubo(s, me)) ? 30 : 0));
vale({
  'Ashiok, Wicked Manipulator|+1': 4,
  'Ashiok, Wicked Manipulator|−2': (s, me) => (s.battlefield.some((x) => x.controller === me && isType(x.obj, 'Creature')) ? 3 : 6),
});

// ————— Protective Sphere —————
const NOME: Record<string, string> = { W: 'bianco', U: 'blu', B: 'nero', R: 'rosso', G: 'verde' };
const grigia = (state: GameState, o: CardObject) => rules30(state, 'fiamma32').length > 0 && colorsOf(o).some((k) => k === 'B' || k === 'R');
const coloriDanno = (state: GameState, o: CardObject): string[] => (grigia(state, o) ? [] : colorsOf(o));
D31('sfera32', (x) => { if (x.np || x.tp || x.vic !== x.me || x.src.id !== x.r?.d) return; log(x.state, `${x.r.nm} previene ${x.n} danni da ${x.src.card.name}.`, x.me); return 0; }, 1);
const sicura = (s: GameState, me: PlayerId, id: number) => timed31(s, 'dmg').some((r) => r.id === 'sfera32' && r.ctl === me && r.d === id);
for (const k of 'WUBRG') {
  S(`SFERA32${k}.`, source('s', (o, c) => coloriDanno(c.s, o).includes(k) && (c.pl().isHuman || !sicura(c.s, c.me, o.id))), (c) => { const id = srcId(c, 's'); if (id !== undefined) { time31(c.s, { id: 'sfera32', k: 'dmg', ...me31(c), until: 'turn', d: id }); c.log(`I danni di ${c.obj(id)?.card.name} a ${c.name()} sono prevenuti per questo turno.`); } });
  // L'IA la usa sulle creature non bloccate che stanno per colpirla.
  RISP.set(`SFERA32${k}.`, (s, me) => {
    if (s.combatWindow?.stage !== 'blockers' || s.stack.length || s.players[me].life <= 3) return undefined;
    return s.attacks.filter((a) => a.defender === me && (a as { planeswalker?: number }).planeswalker === undefined && !s.blocks.some((b) => b.attacker === a.attacker)).map((a) => findPerm(s, a.attacker)).filter((x): x is Permanent => !!x && power(x) >= 2 && !sicura(s, me, x.obj.id) && coloriDanno(s, x.obj).includes(k)).length ? [] : undefined;
  });
}
/** {1} pagato con mana di un colore: un'abilità per colore (col mana incolore non succederebbe nulla, quindi non si offre). */
L('{1}, Pay 1 life: Prevent all damage that would be dealt to you this turn by a source of your choice that shares a color with the mana spent on this activation cost', (s) => {
  const n = s.activated.length;
  if (!read31(s, false, [...'WUBRG'].map((k) => `{${k}}, Pay 1 life: SFERA32${k}.`))) return false;
  for (const [i, a] of s.activated.slice(n).entries()) { a.text = `{1} (mana ${NOME['WUBRG'[i]]}), Pay 1 life: Prevent all damage that would be dealt to you this turn by a source of your choice of that color.`; (a as { gen32?: boolean }).gen32 = true; }
  return true;
});
/** I simboli di mana neri del costo stampato di un'abilità (per Drought): {1} pagato col nero non ne ha. */
export const costo32 = (ab: ActivatedAbility): string => ((ab as { gen32?: boolean }).gen32 ? '{1}' : ab.mana);

// ————— Ghostly Flame —————
L('Black and/or red permanents and spells are colorless sources of damage', (s) => x30(s, 'fiamma32', {}));
MANA32.grey = (state, src, go) => {
  if (!grigia(state, src) || !(findPerm(state, src.id) || state.stack.some((i) => i.source.id === src.id) || inRes31()?.source.id === src.id)) return false;
  const b = bag(src), was = b.col20;
  b.col20 = '' as never;
  try { go(); } finally { if (was === undefined) delete b.col20; else b.col20 = was; }
  return true;
};

// ————— Silhouette —————
const mira = (l: readonly TargetRef[] | undefined, id: number) => !!l?.some((t) => t.kind === 'perm' && t.id === id);
D31('ombra32', (x) => {
  if (x.np || x.combat || !x.tp || x.tp.obj.id !== x.r?.d) return;
  const it = inRes31();
  if (!it || !mira(it.targets, x.tp.obj.id)) return;
  log(x.state, `${x.r.nm} previene ${x.n} danni a ${nm(x.state, x.tp.obj)}.`, x.me);
  return 0;
}, 1);
const colpite = (s: GameState, me: PlayerId) => s.battlefield.filter((x) => x.controller === me && isType(x.obj, 'Creature') && nemici(s, me).some((i) => mira(i.targets, x.obj.id) && /\bdamage\b/i.test(i.source.card.oracleText)));
const SIL = 'Choose target creature. If a spell or ability that targets that creature would cause a source to deal damage to that creature this turn, prevent that damage.';
// L'IA sceglie la creatura che sta per essere colpita.
S(SIL, T31('creature', (t) => { const l = t.s.players[t.me].isHuman ? [] : colpite(t.s, t.me); return !l.length || l.includes(t.x!); }, (c) => { if (c.t) time31(c.s, { id: 'ombra32', k: 'dmg', ...me31(c), until: 'turn', d: c.t.obj.id }); }, { aim: 'mine' }));
SP.set(SIL, (s, me) => (colpite(s, me).length ? 5 : 0));

// ————— Vodalian War Machine —————
const ev = ACT30.event;
ACT30.event = (state, e) => {
  ev?.(state, e);
  if (e.e === 'act30' && e.o !== undefined) {
    const x = findPerm(state, e.o);
    if (x && x.obj.card.oracleText.includes('tapped this turn to pay for its abilities')) {
      const was = x.obj.x11?.tap32 as unknown as { t: number; l: number[] } | undefined;
      bag(x.obj).tap32 = { t: state.turn, l: [...(was?.t === state.turn ? was.l : []), ...paidIds(state, 'tap')] } as never;
    }
  }
  if (e.e === 't:sba') pulisci(state);
};
K('Vodalian War Machine|When', (c) => {
  const m = c.src.x11?.tap32 as unknown as { t: number; l: number[] } | undefined;
  if (m?.t !== c.s.turn) return;
  for (const id of new Set(m.l)) { const x = c.perm(id); if (x && hasSubtype(x.obj, 'Merfolk')) c.destroy(x); }
});

// ————— Balduvian Fallen —————
L("Whenever ~'s cumulative upkeep is paid, it gets +1/+0 until end of turn for each {B} or {R} spent this way", (s) => {
  x30(s, 'caduto32', {});
  const e = eff30('CADUTO32.');
  if (!e) return false;
  s.triggers.push({ event: 'log28', filter: { whose: 'any', k28: { e: 'age31', self: true, f: 'paid' } }, effects: e, text: "Whenever ~'s cumulative upkeep is paid, it gets +1/+0 until end of turn for each {B} or {R} spent this way.", supported: true } as never);
  return true;
});
S('CADUTO32.', (c) => { const n = Number(c.src.x11?.br32 ?? 0); if (n) c.pump(c.self, n, 0); });
/** Il mantenimento si paga, se si può, col nero e col rosso; se il giocatore ha già nella riserva tutto il mana, con quello. */
MANA32.upkeep = (state, player, perm, cost, go) => {
  if (!scriptFor(perm.obj.card).x11?.caduto32) return undefined;
  const pool = state.players[player].manaPool, tot = cost.generic + cost.pips.length;
  const br = (l: number[]) => l.filter((i) => pool[i] === 'B' || pool[i] === 'R').length;
  let plan = go(cost), n = 0;
  if (!plan) return undefined;
  if (pool.length >= tot) n = br(plan.pool);
  else for (let k = cost.generic; k > 0; k--) {
    const p = go({ generic: cost.generic - k, pips: [...cost.pips, ...Array.from({ length: k }, () => ['B', 'R'] as ('B' | 'R')[])] });
    // Con Celestial Dawn e simili il mana speso è bianco: conta solo quello che è davvero nero o rosso.
    if (p) { plan = p; n = rules30(state, 'alba32', player).length || (state.x11?.f32 as { alba?: { t: number } } | undefined)?.alba?.t === state.turn ? br(p.pool) : k; break; }
  }
  bag(perm.obj).br32 = n as never;
  return plan;
};

// ————— Balduvian Hydra —————
defineCost<{ k: 1 }>({ id: 'ctr10_32', read: (p) => (p === 'Remove a +1/+0 counter from ~' ? { k: 1 } : undefined), ok: ({ perm }) => (kinds30(perm)['+1/+0'] ?? 0) > 0, pay: ({ state, perm }) => { give30(perm, '+1/+0', -1); refreshAttachments(state); } });
RISP.set('SHIELD31.', (s, _me, h) => {
  if (s.combatWindow?.stage !== 'blockers' || s.stack.length) return undefined;
  const foes = s.blocks.flatMap((b) => (b.attacker === h.obj.id ? [b.blocker] : b.blocker === h.obj.id ? [b.attacker] : [])).map((id) => findPerm(s, id));
  const dmg = foes.reduce((n, x) => n + (x ? Math.max(0, power(x)) : 0), 0), need = dmg - (toughness(h) - h.damage) + 1 - (h.prevent ?? 0);
  return need > 0 && need <= (kinds30(h)['+1/+0'] ?? 0) ? [] : undefined;
});

// ————— Autumn Willow —————
interface Open { id: number; p: PlayerId; t: number }
const aperti = (s: GameState) => ((s.x11?.salice32 as unknown as Open[] | undefined) ?? []).filter((x) => x.t === s.turn);
MANA32.open = (s, p, x) => !!s.x11?.salice32 && aperti(s).some((o) => o.id === x.obj.id && o.p === p);
S('SALICE32.', T('player', (c) => { if (!c.self) return; st11(c.s).salice32 = [...aperti(c.s), { id: c.self.obj.id, p: c.tp!, t: c.s.turn }] as never; c.log(`${c.name(c.tp)} può bersagliare ${c.src.card.name} per questo turno.`); }, 'mine'));
riga("{G}: Until end of turn, ~ can be the target of spells and abilities controlled by target player as though it didn't have shroud", '{G}: SALICE32.');
SP.set('SALICE32.', (s, me) => (s.active === me && s.step === 'main1' && !aperti(s).some((o) => o.p === me) && s.players[me].hand.some((o) => isType(o, 'Aura') && !!planPayment(s, me, { generic: cmcOf(o) + 1, pips: [] })) ? 2 : 0));

// ————— Suncleanser —————
interface Lock { src: number; id?: number; p?: PlayerId }
const chiusi = (s: GameState): Lock[] => { const l = s.x11?.sole32 as unknown as Lock[] | undefined; if (!l?.length) return []; const live = l.filter((x) => findPerm(s, x.src)); if (live.length !== l.length) st11(s).sole32 = live as never; return live; };
const chiudi = (s: GameState, l: Lock) => { if (findPerm(s, l.src)) st11(s).sole32 = [...chiusi(s), l] as never; };
MANA32.noCtr = (s, x) => !!s.x11?.sole32 && chiusi(s).some((l) => l.id === x.obj.id);
MANA32.noCtrP = (s, p) => !!s.x11?.sole32 && chiusi(s).some((l) => l.p === p);
const via = (x: Permanent) => { for (const [k, n] of allCtr29(x)) takeCtr29(x, k, n); };
const viaP = (s: GameState, p: PlayerId): boolean => {
  const q = s.players[p], b = bag(q) as Record<string, unknown>;
  const had = q.poison > 0 || (q.energy ?? 0) > 0 || ['exp', 'rad22', 'tk29'].some((k) => Number(b[k] ?? 0) > 0);
  if (had) { q.poison = 0; if (q.energy) q.energy = 0; for (const k of ['exp', 'rad22', 'tk29']) if (b[k]) b[k] = 0; }
  return had;
};
/** Segnalini arrivati lo stesso per vie che non passano dal controllo: spariscono subito. */
function pulisci(s: GameState) {
  if (!s.x11?.sole32) return;
  let hit = false;
  for (const l of chiusi(s)) { const x = l.id === undefined ? undefined : findPerm(s, l.id); if (x && allCtr29(x).length) { via(x); hit = true; } if (l.p !== undefined) viaP(s, l.p); }
  if (hit) refreshAttachments(s);
}
S('SOLE32A.', T('creature', (c) => { const x = c.t; if (!x) return; via(x); chiudi(c.s, { src: c.src.id, id: x.obj.id }); c.refresh(); c.log(`${nm(c.s, x.obj)} perde tutti i segnalini.`); }, 'theirs'));
S('SOLE32B.', T('opponent', (c) => { viaP(c.s, c.tp!); chiudi(c.s, { src: c.src.id, p: c.tp! }); c.log(`${c.name(c.tp)} perde tutti i segnalini e non può riceverne.`); }, 'theirs'));
SP.set('SOLE32A.', () => 3);
SP.set('SOLE32B.', (s, me) => (s.players.some((q) => q.id !== me && !q.lost && ((q.energy ?? 0) >= 3 || Number((q.x11 as Record<string, unknown> | undefined)?.exp ?? 0) >= 2)) ? 6 : 0.5));
riga("When ~ enters, choose one —\n• Remove all counters from target creature. It can't have counters put on it for as long as ~ remains on the battlefield.\n• Target opponent loses all counters. That player can't get counters for as long as ~ remains on the battlefield", 'When ~ enters, choose one —\n• SOLE32A.\n• SOLE32B.');

// ————— Pyramids —————
const laccio = (s: GameState, x: Permanent | undefined) => !!x && hasSubtype(x.obj, 'Aura') && x.attachedTo !== undefined && isLand(findPerm(s, x.attachedTo)?.obj ?? x.obj);
S('PIRA32A.', T31('enchantment', (t) => laccio(t.s, t.x), (c) => { c.destroy(c.t); }, { aim: 'theirs' }));
const minate = (s: GameState, me: PlayerId) => s.battlefield.filter((x) => x.controller === me && isLand(x.obj) && !x.x11?.pira32 && nemici(s, me).some((i) => /\bdestroy\b/i.test(i.source.card.oracleText) && mira(i.targets, x.obj.id)));
S('PIRA32B.', T31('land', (t) => { const l = t.s.players[t.me].isHuman ? [] : minate(t.s, t.me); return !l.length || l.includes(t.x!); }, (c) => {
  if (!c.t) return;
  const was = c.t.x11?.pira32 as unknown as { t: number; n: number } | undefined;
  bag(c.t).pira32 = { t: c.s.turn, n: (was?.t === c.s.turn ? was.n : 0) + 1 } as never;
  c.log(`${nm(c.s, c.t.obj)}: la prossima distruzione di questo turno è sostituita.`);
}, { aim: 'mine' }));
SP.set('PIRA32A.', (s, me) => (s.battlefield.some((x) => x.controller !== me && laccio(s, x)) ? 3 : 0));
SP.set('PIRA32B.', (s, me) => (minate(s, me).length ? 5 : 0));
RISP.set('PIRA32B.', (s, me) => { const [x] = minate(s, me); return x && [{ kind: 'perm', id: x.obj.id }]; });
SAVED31.push((state, x) => {
  const m = x.x11?.pira32 as unknown as { t: number; n: number } | undefined;
  if (m?.t !== state.turn || m.n <= 0 || !isLand(x.obj)) return false;
  m.n--; x.damage = 0; x.deathtouched = false;
  log(state, `${nm(state, x.obj)} non viene distrutta (Pyramids): il danno su di lei sparisce.`, x.controller);
  return true;
});
riga('{2}: Choose one —\n• Destroy target Aura attached to a land.\n• The next time target land would be destroyed this turn, remove all damage marked on it instead', '{2}: Choose one —\n• PIRA32A.\n• PIRA32B.');

// ————— Foul Emissary —————
const EMI = 'When you sacrifice ~ while casting a spell with emerge, create a 3/2 colorless Eldrazi Horror creature token';
L(EMI, (s) => { if (!eff30('Create a 3/2 colorless Eldrazi Horror creature token.')) return false; (s.x11 ??= {} as never).emis32 = true; return true; });
MANA32.emerge = (state, player, perm) => { if (!perm.obj.faceDown && scriptFor(perm.obj.card).x11?.emis32) ((st11(state).emis32 ??= [] as never) as unknown as object[]).push({ p: player, o: perm.obj }); };
/** L'innesco va in pila sopra la magia che si sta lanciando: quando il lancio è finito. */
export function emissari(state: GameState) {
  const l = state.x11?.emis32 as unknown as { p: PlayerId; o: CardObject }[] | undefined;
  if (!l?.length) return;
  delete st11(state).emis32;
  for (const { p, o } of l) pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: p, effects: structuredClone(eff30('Create a 3/2 colorless Eldrazi Horror creature token.')!), text: `${EMI.replaceAll('~', o.card.name)}.` });
}
