/** Ondata 29: teste d'innesco nuove ("Whenever …"), lette dal registro del turno. */
import { spec16Ok } from '../abilities.ts';
import { bag, castSpec16, chargeOf, cmcOf, colorsOf, creatureTypesFor, findPerm, gate9Open, hasSubtype, isCreature, power, toughness, trig29 } from '../game.ts';
import type { CardObject, GameState, Permanent } from '../types.ts';
import { num } from '../text.ts';
import { defineHead, defineRewrite } from './w29-reg-triggers.ts';
import { defenderOf, defineTest29, exiledBy29, num29, readCount } from './w29-triggers-lib.ts';
import { type Ev, type K28, log28, subject } from './turn-log.ts';

// ————— Prove —————

const statOf = (ev: Ev, x: Permanent | undefined, s: string): number =>
  x && isCreature(x.obj) ? (s === 'power' ? power(x) : toughness(x)) : ((s === 'power' ? ev.pw : ev.th) ?? (Number((s === 'power' ? ev.c?.power : ev.c?.toughness) ?? NaN)));
const objOf = (state: GameState, ev: Ev): CardObject | undefined =>
  findPerm(state, ev.o ?? -1)?.obj ?? state.stack.find((i) => i.source.id === ev.o)?.source ?? (ev.c ? ({ id: ev.o ?? -1, card: ev.c, owner: ev.p, isCommander: false } as CardObject) : undefined);
const hostId = (w: object) => (w as Permanent).attachedTo;
const spellOf = (state: GameState, ev: Ev) => state.stack.find((i) => i.kind === 'spell' && i.source.id === ev.o);

defineTest29('toHost', ({ w, ev }) => ev.to !== undefined && ev.to === hostId(w));
defineTest29('byHost', ({ w, ev }) => ev.o !== undefined && ev.o === hostId(w));
defineTest29('toSelf', ({ w, ev }) => ev.to === w.obj.id);
defineTest29('toSp', ({ ev, r }) => !!ev.toC && castSpec16({ id: ev.to ?? -1, card: ev.toC, owner: 0, isCommander: false } as CardObject, String(r)));
defineTest29('toYours', ({ w, ev, r }) => (ev.q === w.controller) === !!r);
// La prima volta che quell'attaccante viene bloccato in questo combattimento (un bloccante alla volta nel registro).
defineTest29('firstBlk', ({ state, ev }) => !log28(state).ev.some((x) => x !== ev && x.e === 'blk' && x.to === ev.to && x.f === ev.f && log28(state).ev.indexOf(x) > log28(state).ev.map((y) => y.e).lastIndexOf('youAtk')));
defineTest29('ct', ({ w, ev, state }) => { const t = (w as Permanent).chosenType; const o = objOf(state, ev); return !!t && !!o && hasSubtype(o, t); });
defineTest29('lct', ({ w, ev, state }) => { const t = (w as Permanent).chosenType; const o = objOf(state, ev); return !!t && !!o && hasSubtype(o, t); });
defineTest29('cc', ({ w, ev, state }) => { const c = (w as Permanent).chosenColor; const o = objOf(state, ev); return !!c && !!o && colorsOf(o).includes(c); });
defineTest29('colored', ({ ev, state }) => { const o = objOf(state, ev); return !!o && colorsOf(o).length > 0; });
defineTest29('pEqT', ({ ev, perm }) => statOf(ev, perm, 'power') === statOf(ev, perm, 'toughness'));
defineTest29('pGtBase', ({ ev, perm }) => statOf(ev, perm, 'power') > Number(ev.c?.power ?? 0));
defineTest29('basePow', ({ ev, r }) => Number(ev.c?.power ?? NaN) === r);
defineTest29('pt', ({ ev, perm, r }) => (r.s as string[]).some((s) => { const v = statOf(ev, perm, s); return r.up ? v >= r.n : v <= r.n; }));
defineTest29('maxPow', ({ state, ev }) => state.battlefield.filter((x) => x.controller === ev.p && isCreature(x.obj) && x.obj.id !== ev.o).every((x) => power(x) <= (ev.pw ?? 0)));
defineTest29('owner', ({ w, ev, r }) => ((ev.ow ?? ev.p) === w.controller) === !!r);
defineTest29('ctr', ({ ev, perm, r }) => {
  if (ev.cs) return r === 'any' ? Object.values(ev.cs).some((v) => v > 0) : (ev.cs[r] ?? 0) > 0;
  if (!perm || ev.e === 'die' || ev.e === 'leave') return false;
  if (r === '+1/+1') return (perm.counters ?? 0) > 0;
  if (r === '-1/-1') return (perm.counters ?? 0) < 0;
  if (r === 'charge') return chargeOf(perm.obj) > 0;
  return r === 'any' ? !!perm.counters || Object.values(perm.named ?? {}).some((v) => v > 0) || chargeOf(perm.obj) > 0 : (perm.named?.[r] ?? 0) > 0;
});
defineTest29('faceDown', ({ perm }) => !!perm?.obj.faceDown);
defineTest29('back', ({ perm }) => !!perm?.obj.front);
defineTest29('fromNotHand', ({ perm, ev, state }) => { const o = perm?.obj; const f = bag(o ?? {}).played29 as { t: number; f: string } | undefined; return !(f && f.t === state.turn && f.f === 'hand') && ev.e === 'enter' && !(o?.x11?.fromHand29 === state.turn); });
defineTest29('unplayed', ({ perm, state }) => (perm?.obj.x11?.played29 as { t: number } | undefined)?.t !== state.turn);
defineTest29('mv', ({ state, w, ev, r }) => { const o = objOf(state, ev); if (!o) return false; const n = num29(state, w.controller, w.obj, r.c); const v = cmcOf(o); return r.k === 'eq' ? v === n : r.k === 'gt' ? v > n : r.k === 'lt' ? v < n : r.k === 'le' ? v <= n : v >= n; });
defineTest29('mvCtr', ({ state, w, ev, r }) => { const o = objOf(state, ev); const x = findPerm(state, w.obj.id); return !!o && !!x && cmcOf(o) === (r === 'charge' ? chargeOf(x.obj) : x.named?.[r] ?? 0); });
defineTest29('kicked', ({ state, ev }) => !!spellOf(state, ev)?.source.kicked);
defineTest29('sym', ({ ev, r }) => ((ev.c?.faces?.[0]?.manaCost ?? ev.c?.manaCost ?? '').match(/\{[^}]+\}/g) ?? []).some((s) => s.includes(r)));
defineTest29('firstSym', ({ state, ev, r }) => log28(state).ev.filter((x) => x.e === 'cast' && x.p === ev.p && ((x.c?.faces?.[0]?.manaCost ?? x.c?.manaCost ?? '').match(/\{[^}]+\}/g) ?? []).some((s) => s.includes(r))).length === 1);
defineTest29('gate', ({ state, w, r }) => gate9Open(state, w.controller, String(r), findPerm(state, w.obj.id) ?? w));
defineTest29('mainPhase', ({ state, w }) => state.active === w.controller && (state.step === 'main1' || state.step === 'main2'));
defineTest29('inOppTurn', ({ state, w, r }) => (state.active !== w.controller) === !!r);
defineTest29('nameEx', ({ state, w, ev }) => exiledBy29(state, w.obj.id).some((o) => o.card.name === ev.c?.name));
defineTest29('nameGy', ({ state, ev }) => state.players[ev.p].graveyard.some((o) => o.card.name === ev.c?.name));
defineTest29('noTypeShare', ({ state, w, ev }) => {
  const kin = (o: CardObject) => new Set(creatureTypesFor(state, w.controller).filter((t) => hasSubtype(o, t)));
  const o = objOf(state, ev);
  if (!o) return false;
  const mine = [...state.battlefield.filter((x) => x.controller === w.controller && isCreature(x.obj)).map((x) => x.obj), ...state.players[w.controller].graveyard.filter(isCreature)];
  const ts = (ev.c?.typeLine.split(' // ')[0].split(' — ')[1] ?? '').split(' ').filter(Boolean);
  void kin;
  return !mine.some((x) => ts.some((t) => hasSubtype(x, t)));
});
defineTest29('tg', ({ state, w, ev, r }) => {
  const ts = spellOf(state, ev)?.targets ?? [];
  const ok = (t: (typeof ts)[number]) => {
    if (t.kind === 'player') return (r.pl as string[] | undefined)?.some((p) => (p === 'you') === (t.id === w.controller)) ?? false;
    const x = t.kind === 'perm' ? findPerm(state, t.id) : undefined;
    return !!x && !!r.sp && (r.who === 'you') === (x.controller === w.controller) && castSpec16(x.obj, r.sp);
  };
  return r.only ? ts.length === 1 && ok(ts[0]) : ts.some(ok);
});
defineTest29('byOpp', ({ state, w }) => { const c = trig29(state)?.controller; return c !== undefined && c !== w.controller && !trig29(state)?.choice; });
defineTest29('atkWith', ({ state, w, r }) => state.attacks.some((a) => a.attacker === w.obj.id) && state.attacks.some((a) => { const x = findPerm(state, a.attacker); return !!x && x.obj.id !== w.obj.id && castSpec16(x.obj, r); }));
defineTest29('atkAnd', ({ state, w }) => state.attacks.some((a) => { const o = findPerm(state, a.attacker)?.obj; return !!o && (o.id === w.obj.id || (o.isCommander && o.owner === w.controller)); }));
defineTest29('atkMin', ({ state, r }) => state.attacks.length >= r);
defineTest29('exactly', ({ ev, r }) => ev.n === r);
defineTest29('totPow', ({ state, r }) => state.attacks.reduce((n, a) => { const x = findPerm(state, a.attacker); return n + (x ? Math.max(0, power(x)) : 0); }, 0) >= r);
defineTest29('firstEv', ({ state, ev }) => log28(state).ev.filter((x) => x.e === ev.e && x.p === ev.p).length === 1);
defineTest29('monarch', ({ state, ev }) => ev.q !== undefined && state.monarch === ev.q);
defineTest29('dmgOwner', ({ state, ev }) => ev.to === undefined && findPerm(state, ev.o ?? -1)?.obj.owner === ev.q);
defineTest29('crewedVeh', ({ state, w, ev }) => { const c = findPerm(state, ev.o ?? -1)?.x11?.crew29 as { t: number; ids: number[] } | undefined; return c?.t === state.turn && c.ids.includes(w.obj.id); });
defineTest29('sacTok', ({ ev, r }) => (ev.f === 'token') === !!r);
defineTest29('notFromBf', ({ state, ev }) => !log28(state).ev.some((x) => x.e === 'leave' && x.o === ev.o && x.i === ev.i));
defineTest29('lands8', ({ state, ev, r }) => ev.q !== undefined && state.battlefield.filter((x) => x.controller === ev.q && castSpec16(x.obj, 'land')).length >= r);
defineTest29('hasDefender', ({ state, ev }) => defenderOf(state, ev.o) !== undefined);
defineTest29('attTo', ({ w, ev, state, r }) => { const x = findPerm(state, ev.to ?? -1); return !!x && (r === 'you' ? x.controller === w.controller : true) && isCreature(x.obj); });

// ————— Soggetti —————

const KWS = 'flying|trample|deathtouch|defender|reach|first strike|haste|lifelink|menace|vigilance|skulk|toxic|infect|horsemanship|shadow';
type Sub = Partial<K28> & { x29?: Record<string, unknown> };
/** Come `subject` di turn-log, con più descrizioni ("of the chosen type", "with a +1/+1 counter on it", "you own"). */
export function who29(s0: string): Sub | undefined {
  let s = s0.trim();
  const x: Record<string, unknown> = {};
  const out: Sub = {};
  const cut = (re: RegExp, f: (m: RegExpExecArray) => void) => { const m = re.exec(s); if (m) { f(m); s = (s.slice(0, m.index) + s.slice(m.index + m[0].length)).trim(); } };
  if (s === 'enchanted creature' || s === 'equipped creature' || s === 'enchanted artifact' || s === 'enchanted permanent' || s === 'enchanted land') return { host: true };
  cut(/ of the chosen type\b/, () => (x.ct = 1));
  cut(/ of the chosen color\b/, () => (x.cc = 1));
  cut(/ enchanted player controls$/, () => (out.encP = true));
  cut(/ you control but don't own$/, () => { x.owner = false; s += ' you control'; });
  cut(/ you own$/, () => (x.owner = true));
  cut(/ owned by another player$/, () => (x.owner = false));
  cut(/ other than ~$/, () => (out.other = true));
  cut(/ with (?:an?|one or more) ((?:\+1\/\+1|-1\/-1|[a-z]+) )?counters? on (?:it|them)\b/, (m) => (x.ctr = m[1]?.trim() ?? 'any'));
  cut(/ with (?:power equal to its toughness|toughness equal to its power)\b/, () => (x.pEqT = 1));
  cut(/ with power greater than its base power\b/, () => (x.pGtBase = 1));
  cut(/ with base power (\d+)\b/, (m) => (x.basePow = Number(m[1])));
  cut(/ with power or toughness (\d+) or (less|greater)\b/, (m) => (x.pt = { s: ['power', 'toughness'], n: Number(m[1]), up: m[2] === 'greater' }));
  cut(/ with (power|toughness) (\d+) or (less|greater)\b/, (m) => (x.pt = { s: [m[1]], n: Number(m[2]), up: m[3] === 'greater' }));
  cut(new RegExp(` with (${KWS})\\b`), (m) => (out.kw = m[1]));
  cut(/^(a|another) face-down (?=permanent|creature)/, (m) => { x.faceDown = 1; s = `${m[1]} ${s}`; });
  const b = subject(s);
  if (!b) return undefined;
  return { ...b, ...out, ...(Object.keys(x).length > 0 && { x29: x }) };
}
const add = (k: Sub | undefined, more: Partial<K28>, x?: Record<string, unknown>): K28 | undefined => {
  if (!k) return undefined;
  const x29 = { ...(k.x29 ?? {}), ...(x ?? {}) };
  return { ...k, ...more, ...(Object.keys(x29).length > 0 && { x29 }) } as K28;
};
const WHO: Record<string, 'you' | 'opp' | 'any'> = { you: 'you', 'an opponent': 'opp', 'a player': 'any' };

defineHead((h) => {
  const s = h.replace(/^(?:[A-Z][\w',!?: -]+ — )?(?:Whenever|When) /, '');
  if (s === h) return undefined;
  let m: RegExpExecArray | null;
  let a: Sub | undefined;
  // Bloccare.
  if ((m = /^(.+?) becomes blocked$/.exec(s))) return add(who29(m[1]), { e: 'blk', side: 't' }, { firstBlk: 1 });
  if ((m = /^(equipped|enchanted) creature becomes blocked by (an? .+|one or more .+)$/.exec(s))) { a = who29(m[2].replace(/s$/, '')); return add(a, { e: 'blk' }, { toHost: 1 }); }
  if ((m = /^(?:equipped|enchanted) creature blocks (an? .+)$/.exec(s)) && spec16Ok(m[1].replace(/^an? /, ''))) return { e: 'blk', host: true, subj29: 'to', x29: { toSp: m[1].replace(/^an? /, '') } } as K28;
  if ((m = /^(an? .+?) blocks$/.exec(s))) return add(who29(m[1]), { e: 'block' });
  if ((m = /^(an? .+?) attacks and isn't blocked$/.exec(s))) return add(who29(m[1]), { e: 'unblk' });
  // Attaccare.
  if ((m = /^(.+?) attacks?$/.exec(s))) {
    if (m[1] === 'equipped creature and at least one other creature') return { e: 'attack', host: true, x29: { atkMin: 2 } } as K28;
    if (m[1] === 'a Vehicle crewed by ~ this turn') return { e: 'attack', who: 'you', x29: { crewedVeh: 1 } } as K28;
    a = who29(m[1]);
    return a?.x29 || a?.kw ? add(a, { e: 'attack' }) : undefined;
  }
  if (s === 'equipped creature attacks the monarch') return { e: 'attack', host: true, x29: { monarch: 1 } } as K28;
  if ((m = /^~ attacks a player who controls (\w+) or more lands$/.exec(s))) return { e: 'attack', self: true, toP: 'player', x29: { lands8: num(m[1]) } } as K28;
  if ((m = /^(.+?) attacks one of your opponents$/.exec(s))) return add(who29(m[1]), { e: 'attack', toP: 'opp' });
  if ((m = /^one or more (.+?) you control that entered this turn (attack|deal combat damage to) a player$/.exec(s))) return add(who29(`one or more ${m[1]} you control`), m[2] === 'attack' ? { e: 'attack', now: true, toP: 'player' } : { e: 'dmg', now: true, toP: 'player', f: 'combat' });
  if ((m = /^you attack a player(?: or planeswalker)? with one or more creatures( with power \d+ or (?:greater|less))?$/.exec(s))) return add(who29(`one or more creatures you control${m[1] ?? ''}`), { e: 'attack', ...(!/planeswalker/.test(s) && { toP: 'player' as const }) });
  if ((m = /^you attack with ~ and another (.+)$/.exec(s)) && spec16Ok(m[1])) return { e: 'youAtk', who: 'you', x29: { atkWith: m[1] } } as K28;
  if (s === 'you attack with ~ and/or your commander') return { e: 'youAtk', who: 'you', x29: { atkAnd: 1 } } as K28;
  if ((m = /^you attack with exactly (\w+) creatures$/.exec(s))) return { e: 'youAtk', who: 'you', x29: { exactly: num(m[1]) } } as K28;
  if ((m = /^you attack with creatures with total power (\d+) or greater for the first time each turn$/.exec(s))) return { e: 'youAtk', who: 'you', x29: { totPow: Number(m[1]), firstEv: 1 } } as K28;
  if (/^an opponent attacks you while you're the monarch$/.test(s)) return { e: 'attackP', who: 'opp', sp: 'creature', min: 1, toP: 'you', x29: { gate: 'monarch22' } } as K28;
  // Danno.
  if ((m = /^(.+?) deals? (combat )?damage to (.+)$/.exec(s))) {
    const f = m[2] ? { f: 'combat' } : {};
    const T: Record<string, [Partial<K28>, Record<string, unknown>?]> = {
      'a player': [{ toP: 'player' }], 'an opponent': [{ toP: 'opp' }], 'one of your opponents': [{ toP: 'opp' }], you: [{ toP: 'you' }], 'a planeswalker': [{ toSp: 'planeswalker' }],
      'a player or planeswalker': [{ toP: 'player', toSp: 'planeswalker' }], 'enchanted player': [{ toP: 'player', encP: true }], 'enchanted opponent': [{ toP: 'player', encP: true }], 'its owner': [{ toP: 'player' }, { dmgOwner: 1 }],
    };
    const t = T[m[3]];
    a = who29(m[1]);
    return t && a ? add(a, { e: 'dmg', ...f, ...t[0] }, t[1]) : undefined;
  }
  if (s === 'combat damage is dealt to you') return { e: 'dmg', toP: 'you', f: 'combat' };
  if ((m = /^an? (.+?) with an? (\w+) counter on it is dealt damage$/.exec(s))) return add(who29(`a ${m[1]}`), { e: 'dmg', side: 't' }, { ctrTo: m[2] });
  // Morire, lasciare il campo.
  if ((m = /^enchanted (?:artifact|land|permanent|enchantment|creature) is put into (?:a|its owner's|your) graveyard$/.exec(s))) return undefined;
  if ((m = /^(.+?) dealt damage by (~|equipped creature|enchanted creature) this turn dies$/.exec(s))) return add(who29(m[1]), { e: 'die', hurtBy: m[2] === '~' ? 'self' : 'host' });
  if ((m = /^(.+?) with the greatest power among creatures that player controls dies$/.exec(s))) return add(who29(m[1]), { e: 'die' }, { maxPow: 1 });
  if ((m = /^(an?|another) (.+?) (?:is )?put into your graveyard from the battlefield$/.exec(s))) return add(who29(`${m[1]} ${m[2]}`), { e: 'die' }, { owner: true });
  if ((m = /^(.+?) (?:dies|is put into a graveyard(?: from the battlefield)?)$/.exec(s))) { a = who29(m[1]); return a?.self ? undefined : add(a, { e: 'die' }); }
  if ((m = /^(.+?) leaves the battlefield$/.exec(s))) { a = who29(m[1]); return a?.x29 ? add(a, { e: 'leave' }) : undefined; }
  if ((m = /^(.+?) (?:is|are) (?:put into exile|exiled) from the battlefield$/.exec(s))) { a = who29(m[1]); return a?.self ? undefined : add(a, { e: 'leave', f: 'exile' }); }
  if ((m = /^(one or more .+?|an? .+?) (?:is|are) returned to (?:a player's |an opponent's |your )?hand$/.exec(s))) return add(who29(m[1]), { e: 'leave', f: 'hand' });
  // Entrare.
  if ((m = /^(.+?) enters?(?: the battlefield)?$/.exec(s))) { a = who29(m[1]); return a?.x29 || a?.encP || a?.kw ? add(a, { e: 'enter' }) : undefined; }
  if ((m = /^(an? .+?) enters transformed$/.exec(s))) return add(who29(m[1]), { e: 'enter' }, { back: 1 });
  if ((m = /^(an? .+?|one or more .+?) enters? under an opponent's control without being played$/.exec(s))) return add(who29(m[1]), { e: 'enter', who: 'opp' }, { unplayed: 1 });
  if ((m = /^a player puts an? (.+?) onto the battlefield$/.exec(s))) return add(who29(`a ${m[1]}`), { e: 'enter' });
  if ((m = /^a (creature|1\/1 creature|permanent) you control enters$/.exec(s)) && m[1][0] === '1') return add(who29('a creature you control'), { e: 'enter' }, { pt11: 1 });
  // Trasformarsi, girarsi a faccia in su, TAPpare.
  if ((m = /^(an? .+?) transforms(?: into an? (.+))?$/.exec(s)) && (!m[2] || spec16Ok(m[2]))) return add(who29(m[1]), { e: 'xform' }, m[2] ? { nowSp: m[2] } : {});
  if ((m = /^(another .+?|an? .+?) is turned face up$/.exec(s))) return add(who29(m[1].replace('face-down ', '')), { e: 'faceUp' });
  if ((m = /^(.+?) becomes untapped$/.exec(s))) { a = who29(m[1]); return a?.self ? undefined : add(a, { e: 'untap' }); }
  if ((m = /^(an? .+?) becomes tapped$/.exec(s))) { a = who29(m[1]); return a?.x29 ? add(a, { e: 'tap' }) : undefined; }
  if ((m = /^you tap an untapped creature an opponent controls$/.exec(s))) return { e: 'tap', who: 'opp', sp: 'creature', act: 'you' };
  if ((m = /^~ (crews|saddles) an? (Vehicle|Mount)$/.exec(s))) return { e: m[1] === 'crews' ? 'crew' : 'saddle', self: true };
  if (s === '~ saddles a Mount or crews a Vehicle') return undefined;
  if ((m = /^(an? .+?) becomes renowned$/.exec(s))) return add(who29(m[1]), { e: 'renown' });
  if ((m = /^(an? .+?) exploits a (nontoken )?creature$/.exec(s))) return add(who29(m[1]), { e: 'exploit' }, m[2] ? { sacTok: false } : {});
  if (s === 'an Aura you control becomes attached to a creature you control') return { e: 'attach', who: 'you', sp: 'Aura', x29: { attTo: 'you' }, subj29: 'to' } as K28;
  if (s === 'an Aura becomes attached to a creature you control') return { e: 'attach', sp: 'Aura', x29: { attTo: 'you' }, subj29: 'to' } as K28;
  if (s === 'you face a dilemma') return { e: 'dilemma', who: 'you' };
  // Giocatori: perdere vita, scartare, sacrificare, commettere crimini.
  if ((m = /^(you|a player|an opponent) loses? life$/.exec(s))) return { e: 'lose', who: WHO[m[1]] };
  if ((m = /^an opponent loses life for the first time during each of their turns$/.exec(s))) return { e: 'lose', who: 'opp', x29: { ownTurnFirst: 1 } } as K28;
  if (s === 'an opponent commits a crime') return { e: 'crime', who: 'opp' };
  if (s === 'a player commits a crime') return { e: 'crime', who: 'any' };
  if ((m = /^a player sacrifices another (.+)$/.exec(s))) return add(who29(`another ${m[1]}`), { e: 'sac', who: 'any' });
  if ((m = /^one or more players sacrifice one or more (.+)$/.exec(s))) return add(who29(`one or more ${m[1]}`), { e: 'sac', who: 'any' });
  if (s === 'a spell or ability an opponent controls causes you to discard a card') return { e: 'discard', who: 'you', x29: { byOpp: 1 } } as K28;
  if ((m = /^(an? (?:.+ )?card|another card) leaves (your|an opponent's|a) graveyard$/.exec(s))) return add(who29(m[1].replace(/ card$/, m[1] === 'a card' ? ' permanent' : '').replace(/^another card$/, 'another permanent')), { e: 'gyLeave', who: m[2] === 'your' ? 'you' : m[2] === 'a' ? 'any' : 'opp' });
  if ((m = /^(an?|another)(?: (.+?))? card is put into (your|a|an opponent's) graveyard from anywhere( other than the battlefield)?$/.exec(s)) && (!m[2] || spec16Ok(m[2]))) return { e: 'gyIn', who: m[3] === 'your' ? 'you' : m[3] === 'a' ? 'any' : 'opp', ...(m[2] && { sp: m[2] }), tok: false, ...(m[1] === 'another' && { other: true }), ...(m[4] && { x29: { notFromBf: 1 } }) } as K28;
  if ((m = /^a (.+?) card is put into a graveyard from a library$/.exec(s)) && spec16Ok(m[1])) return { e: 'mill', lib: true, who: 'any', sp: m[1] };
  // Bersagli.
  if ((m = /^a (player|permanent|creature) becomes the target of an ability you control$/.exec(s))) return m[1] === 'player' ? ({ e: 'target', who: 'you', toP: 'player', f: 'ability' } as K28) : { e: 'targetPerm', ...(m[1] === 'creature' && { sp: 'creature' }), f: 'ability', act: 'you' };
  if ((m = /^(an? .+?) becomes the target of a (spell|spell or ability) an opponent controls$/.exec(s))) { a = who29(m[1]); return a?.x29 ? add(a, { e: 'targetPerm', act: 'opp', ...(m[2] === 'spell' && { f: 'spell' }) }) : undefined; }
  // Lanciare e copiare.
  if ((m = /^(you|an opponent|a player) cop(?:y|ies) an? (?:(.+?) )?spell$/.exec(s)) && (!m[2] || spec16Ok(m[2]))) return { e: 'copy', who: WHO[m[1]], ...(m[2] && { sp: m[2] }) };
  if ((m = /^(you play|a player plays|an opponent plays) a land from (exile|your graveyard|anywhere other than your hand)$/.exec(s))) return { e: 'land', who: m[1] === 'you play' ? 'you' : m[1] === 'a player plays' ? 'any' : 'opp', ...(m[2] === 'exile' ? { f: 'exile' } : m[2] === 'your graveyard' ? { f: 'gy' } : { notF: 'hand' }) } as K28;
  if (s === 'a player kicks a spell' || s === 'you kick a spell') return { e: 'cast', who: s[0] === 'y' ? 'you' : 'any', x29: { kicked: 1 } } as K28;
  if (s === 'you activate a loyalty ability of a Chandra planeswalker') return { e: 'activate', who: 'you', f: 'loyalty', sp: 'Chandra' };
  if ((m = /^(you|an opponent|a player) casts? (.+)$/.exec(s))) return cast29(WHO[m[1]], m[2]);
  return undefined;
});
defineTest29('ctrTo', ({ state, ev, r }) => (findPerm(state, ev.to ?? -1)?.named?.[r] ?? 0) > 0);
defineTest29('pt11', ({ perm }) => !!perm && power(perm) === 1 && toughness(perm) === 1);
defineTest29('nowSp', ({ perm, r }) => !!perm && castSpec16(perm.obj, r));
defineTest29('ownTurnFirst', ({ state, ev }) => state.active === ev.p && log28(state).ev.filter((x) => x.e === 'lose' && x.p === ev.p).length === 1);
defineTest29('kwText', ({ ev, r }) => new RegExp(`(?:^|\\n|, )${r}\\b`, 'i').test(ev.c?.faces?.[0]?.oracleText ?? ev.c?.oracleText ?? ''));

/** "a creature spell with mana value equal to ~'s power", "a spell that targets an opponent", "your first spell with {W} in its mana cost each turn". */
function cast29(who: 'you' | 'opp' | 'any', s: string): K28 | undefined {
  let m: RegExpExecArray | null;
  const x: Record<string, unknown> = {};
  const k: Partial<K28> = { e: 'cast', who };
  const done = (sp: string | undefined): K28 | undefined => (sp && !spec16Ok(sp) ? undefined : ({ ...k, ...(sp && { sp }), ...(Object.keys(x).length > 0 && { x29: x }) } as K28));
  if ((m = /^your first spell with \{([WUBRGCHX])\} in its mana cost each turn$/.exec(s))) { x.sym = m[1]; x.firstSym = m[1]; return done(undefined); }
  if ((m = /^an? (\w+) spell or an? (\w+) spell$/.exec(s))) return done(`${m[1]} or ${m[2]}`);
  m = /^(an?|another) (?:(.+?) )?spell(?: (.+))?$/.exec(s);
  if (!m) return undefined;
  if (m[1] === 'another') k.other = true;
  const sp = m[2]?.replace(/ and\/or /g, ' or ');
  let q = m[3] ?? '';
  let t: RegExpExecArray | null;
  if (!q) return undefined;
  if (q === 'of the chosen type') { x.ct = 1; return done(sp); }
  if (q === 'of the chosen color') { x.cc = 1; return done(sp); }
  if (q === "that's one or more colors") { x.colored = 1; return done(sp); }
  if ((t = /^with (?:\{([WUBRGCHX])\}|one or more (white|blue|black|red|green) mana symbols) in its mana cost$/.exec(q))) { if (t[2]) k.amtSym29 = ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[t[2]]; x.sym = t[1] ?? ({ white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' } as Record<string, string>)[t[2]]; return done(sp); }
  if ((t = /^with mana value equal to the number of (\w+) counters on ~$/.exec(q))) { x.mvCtr = t[1]; return done(sp); }
  if ((t = /^with mana value (equal to|greater than or equal to|less than or equal to|greater than|less than) (.+)$/.exec(q))) {
    const c = readCount(t[2]);
    if (!c) return undefined;
    x.mv = { k: t[1] === 'equal to' ? 'eq' : t[1] === 'greater than' ? 'gt' : t[1] === 'less than' ? 'lt' : t[1].startsWith('less') ? 'le' : 'ge', c };
    return done(sp);
  }
  if (q === 'while ~ is attacking') { x.gate = 'attacking22'; return done(sp); }
  if (q === 'during your main phase') { x.mainPhase = 1; return done(sp); }
  if (q === 'during your turn') { x.inOppTurn = who !== 'opp' ? false : false; return done(sp); }
  if (q === 'with the same name as a card exiled with ~') { x.nameEx = 1; return done(sp); }
  if (q === 'with the same name as a card in their graveyard') { x.nameGy = 1; return done(sp); }
  if ((t = /^that has (flash|convoke|storm|cascade|affinity|cycling|suspend|foretell)$/.exec(q))) { x.kwText = t[1]; return done(sp); }
  if (q === "that doesn't share a creature type with a creature you control or a creature card in your graveyard") { x.noTypeShare = 1; return done(sp); }
  if ((t = /^that targets (only )?(.+)$/.exec(q))) {
    const w = t[2];
    const r: Record<string, unknown> = { ...(t[1] && { only: 1 }) };
    const g = /^(?:(you|an opponent)(?: or )?)?(?:(?:an? |a single )?(.+?) (you control|an opponent controls))?$/.exec(w);
    if (!g || (!g[1] && !g[2])) return undefined;
    if (g[1]) r.pl = [g[1] === 'you' ? 'you' : 'opp'];
    if (g[2]) { if (!spec16Ok(g[2])) return undefined; r.sp = g[2]; r.who = g[3] === 'you control' ? 'you' : 'opp'; }
    x.tg = r;
    return done(sp);
  }
  return undefined;
}

// ————— Righe con due teste —————

const CLAUSE = /^(?:~|you|an? |another |one or more |enchanted |equipped |at the beginning )/;
defineRewrite((l) => {
  let m: RegExpExecArray | null;
  const out: string[][] = [];
  const lead = /^([A-Z][\w',!?: -]+ — )?(.*)$/s.exec(l)!;
  const t = lead[2];
  // "When A and when(ever) B, X" = due inneschi (senza limiti "una volta per turno").
  if (/once each turn|only once|first time/.test(l)) return undefined;
  if ((m = /^(When|Whenever) ([^,]+?) and (when|whenever|at) ([^,]+), (.+)$/s.exec(t))) out.push([`${m[1]} ${m[2]}, ${m[5]}`, `${m[3][0].toUpperCase()}${m[3].slice(1)} ${m[4]}, ${m[5]}`]);
  if ((m = /^(When|Whenever) ~ enters or (attacks|dies|becomes monstrous|leaves the battlefield|deals combat damage to a player|mutates|is turned face up|transforms into ~), (.+)$/s.exec(t))) out.push([`When ~ enters, ${m[3]}`, `Whenever ~ ${m[2]}, ${m[3]}`]);
  if ((m = /^(When|Whenever) (you|an opponent|a player) casts? or cop(?:y|ies) (an? [^,]+), (.+)$/s.exec(t))) out.push([`Whenever ${m[2]} ${m[2] === 'you' ? 'cast' : 'casts'} ${m[3]}, ${m[4]}`, `Whenever ${m[2]} ${m[2] === 'you' ? 'copy' : 'copies'} ${m[3]}, ${m[4]}`]);
  if ((m = /^Whenever equipped creature blocks or becomes blocked by (an? [^,]+), (.+)$/s.exec(t))) out.push([`Whenever equipped creature blocks ${m[1]}, ${m[2]}`, `Whenever equipped creature becomes blocked by ${m[1]}, ${m[2]}`]);
  if ((m = /^Whenever you play (a card|a land) or cast a spell from ([^,]+), (.+)$/s.exec(t)) || (m = /^Whenever you play a (land) from \w+ or cast a spell from ([^,]+), (.+)$/s.exec(t)) || (m = /^Whenever you play (a card) from ([^,]+), (.+)$/s.exec(t))) out.push([`Whenever you play a land from ${m[2]}, ${m[3]}`, `Whenever you cast a spell from ${m[2]}, ${m[3]}`]);
  if ((m = /^Whenever a player or permanent becomes the target of ([^,]+), (.+)$/s.exec(t))) out.push([`Whenever a player becomes the target of ${m[1]}, ${m[2]}`, `Whenever a permanent becomes the target of ${m[1]}, ${m[2]}`]);
  if ((m = /^(Whenever) (.+?) (enters|dies|attacks|transforms|discards a card|casts? an? [^,]+?|cast an? [^,]+?) or (an? [^,]+|you [^,]+|mills [^,]+), (.+)$/s.exec(t))) {
    const b = /^mills/.test(m[4]) ? `${m[2]} ${m[4]}` : m[4];
    if (CLAUSE.test(m[2]) && / /.test(b) && /\b(?:enters?|dies|attacks?|casts?|is put|deals?|leaves?|transforms|mills|becomes?)\b/.test(b)) out.push([`Whenever ${m[2]} ${m[3]}, ${m[5]}`, `Whenever ${b}, ${m[5]}`]);
  }
  if ((m = /^Whenever you cast (an? .+? spell) or (a spell that [^,]+), (.+)$/s.exec(t))) out.push([`Whenever you cast ${m[1]}, ${m[3]}`, `Whenever you cast ${m[2]}, ${m[3]}`]);
  if ((m = /^Whenever another (\w+) (?:you control )?is put into your graveyard from the battlefield or an? \1 card is put into your graveyard from anywhere other than the battlefield, (.+)$/s.exec(t))) out.push([`Whenever another ${m[1]} is put into your graveyard from the battlefield, ${m[2]}`, `Whenever a ${m[1]} card is put into your graveyard from anywhere other than the battlefield, ${m[2]}`]);
  const pre = lead[1] ?? '';
  void pre;
  return out.length ? out : undefined;
});
