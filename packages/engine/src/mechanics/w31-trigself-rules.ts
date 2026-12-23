/** Ondata 31, inneschi su sé stesse: righe statiche che accompagnano gli inneschi, e i divieti a tempo. */
import { bag, castSpec16, hasKw, power, pushStack, st11 } from '../game.ts';
import type { Effect, Keyword } from '../abilities.ts';
import { TSELF31 } from './w31-trigself-hook.ts';
import { defineLine } from './w31-reg-trigself.ts';
import type { Divieto } from './w31-trigself-a.ts';
import { effectNeedsTarget, parseEffects, scriptFor } from '../abilities.ts';
import { LISTEN30, log28 } from './turn-log.ts';

/** Righe con un solo effetto, lette alla lettera: `script.x11[codice] = 1`. */
const RIGHE: Record<string, string> = {
  "Stun counters can't be removed from permanents your opponents control.": 'stun31',
  'Each spell you cast has split second if mana from an artifact was spent to cast it.': 'lampo31',
};
defineLine((script, line) => { const k = RIGHE[line.replace(/^[A-Z][\w' ]+ — /, '')]; if (!k) return false; (script.x11 ??= {})[k] = 1; return true; });
const ha = (s: Parameters<NonNullable<typeof TSELF31.keepStun>>[0], k: string) => s.battlefield.filter((x) => !x.obj.token && !x.obj.faceDown && !!scriptFor(x.obj.card).x11?.[k]);
TSELF31.keepStun = (s, x) => ha(s, 'stun31').some((w) => w.controller !== x.controller);
TSELF31.artifactMana = (s, p, o) => { if (ha(s, 'lampo31').some((w) => w.controller === p) && !hasKw(o, 'split second' as Keyword)) o.extraKeywords = [...(o.extraKeywords ?? []), 'split second' as Keyword]; };
/** Divieti: "that creature's owner can't cast spells with the same name until your next turn", "during that player's next turn". */
TSELF31.noCast = (s, p, o) => {
  const l = st11(s).vieta31 as Divieto[] | undefined;
  if (!l?.length) return false;
  return l.some((d) => {
    if (d.p !== p) return false;
    // `turno`: vale nel prossimo turno di quel giocatore; altrimenti fino al prossimo turno di chi l'ha creato.
    if (d.turno !== undefined) { if (s.active !== p || s.turn <= d.t) return false; if (d.turno < 0) d.turno = s.turn; if (d.turno !== s.turn) return false; } else if (s.active === d.me && s.turn > d.t) { d.p = -1; return false; }
    return (!d.nm || o.card.name === d.nm) && (!d.sp || castSpec16(o, d.sp));
  });
};

// ————— "When ~ is put into your graveyard from your library", "… into your hand from your graveyard" —————

defineLine((script, line) => {
  const m = /^When ~ is put into your (graveyard from your library|hand from your graveyard), (.+)$/.exec(line);
  const e = m && parseEffects(m[2].charAt(0).toUpperCase() + m[2].slice(1));
  if (!m || !e || e.some(effectNeedsTarget)) return false;
  (script.x11 ??= {}).zona31 = JSON.stringify({ k: m[1][0] === 'g' ? 'gyIn' : 'gyLeave', e, t: line });
  return true;
});
LISTEN30.push((state, ev) => {
  if ((ev.e !== 'gyIn' && ev.e !== 'gyLeave') || ev.o === undefined || ev.token || !ev.c) return;
  const z = scriptFor(ev.c).x11?.zona31;
  if (!z) return;
  const d = JSON.parse(String(z)) as { k: string; e: Effect[]; t: string };
  const q = state.players.find((p) => (d.k === 'gyIn' ? p.graveyard : p.hand).some((o) => o.id === ev.o));
  const o = q && (d.k === 'gyIn' ? q.graveyard : q.hand).find((x) => x.id === ev.o);
  if (!q || !o || d.k !== ev.e) return;
  // Dal grimorio: macinata, o messa nel cimitero senza essere stata in campo, in mano o in pila.
  if (d.k === 'gyIn' && log28(state).ev.some((e) => e.o === ev.o && ['leave', 'discard', 'cast'].includes(e.e)) && !log28(state).ev.some((e) => e.o === ev.o && e.e === 'mill')) return;
  pushStack(state, { id: state.nextId++, kind: 'trigger', source: o, controller: q.id, effects: d.e, text: d.t });
});

// ————— Regole che servono a una carta sola —————

const testo = (x: { obj: { card: { oracleText: string } } }, re: RegExp) => re.test(x.obj.card.oracleText);
TSELF31.noSuspect = (s, x) => s.battlefield.some((a) => a.attachedTo === x.obj.id && testo(a, /can't become suspected/));
TSELF31.loseMul = (s, p) => s.battlefield.filter((a) => a.enchantedPlayer === p && testo(a, /If enchanted player would lose life, they lose twice that much life instead/)).length;
defineLine((script, line) => { if (!/^If enchanted player would lose life, they lose twice that much life instead\.?$/.test(line)) return false; (script.x11 ??= {}).doppia31 = 1; return true; });
/** "When ~'s power is N or greater, sacrifice it": si controlla dopo ogni evento che può cambiarla. */
defineLine((script, line) => { const m = /^When ~'s power is (\d+) or greater, sacrifice (?:it|~)\.$/.exec(line); if (!m) return false; (script.x11 ??= {}).forza31 = Number(m[1]); return true; });
LISTEN30.push((state, ev) => {
  if (!['ctr', 'cast', 'mantiene31', 'combat31', 'act30', 'attack', 'attach', 'enter'].includes(ev.e)) return;
  for (const x of state.battlefield) {
    const n = x.obj.token || x.obj.faceDown ? 0 : Number(scriptFor(x.obj.card).x11?.forza31 ?? 0);
    if (!n || power(x) < n || x.x11?.forzaP31 === state.turn) continue;
    bag(x).forzaP31 = state.turn;
    pushStack(state, { id: state.nextId++, kind: 'trigger', source: x.obj, controller: x.controller, effects: parseEffects('Sacrifice ~.')!, text: `${x.obj.card.name}: forza ${n} o più, si sacrifica.` });
  }
});
/** Mystic Barrier: si attacca solo l'avversario vivo più vicino nella direzione scelta (sinistra = il prossimo di turno). */
TSELF31.atkNo = (s, atk, d) => s.battlefield.some((w) => {
  const dir = w.x11?.direzione31 as number | undefined;
  if (!dir) return false;
  const n = s.players.length;
  for (let i = 1; i < n; i++) { const p = (atk.controller + dir * i + n * n) % n; if (!s.players[p].lost) return p !== d; }
  return false;
});
/** Mirri: al massimo una creatura bloccante a testa; Odric: i blocchi li ha già scelti chi attacca. */
TSELF31.blocks = (s, p, blocks) => {
  const o = st11(s).odric31 as { t: number; me: number; b: { blocker: number; attacker: number }[] } | undefined;
  if (o && o.t === s.turn && p !== o.me && s.attacks.length) return o.b.filter((b) => s.battlefield.some((x) => x.obj.id === b.blocker && x.controller === p) && s.attacks.some((a) => a.attacker === b.attacker && a.defender === p));
  const m = st11(s).mirri31 as { t: number; me: number } | undefined;
  if (!m || m.t !== s.turn || m.me === p) return undefined;
  const primo = blocks[0]?.blocker;
  return blocks.filter((b) => b.blocker === primo && !hasKw(s.battlefield.find((x) => x.obj.id === b.attacker)?.obj ?? ({ card: { oracleText: '' } } as never), 'menace'));
};
