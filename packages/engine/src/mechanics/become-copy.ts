/**
 * Un permanente che diventa una copia, o un'altra creatura, fino a fine turno o per sempre
 * (Thespian's Stage, Mirage Mirror, Cyberdrive Awakener).
 *
 * `becomeCard` è l'unica strada: tiene la carta originale in `orig10` (che torna da sola quando il
 * permanente lascia il campo) e, se vale fino a fine turno, annota cosa rimettere a posto.
 */
import type { Card } from '@iac/cards';
import { parseBecomeCopy } from '../abilities.ts';
import { addTemp, bag, castSpec16, bestFirst, creaturesOf, findPerm, isCreature, isType, log, nm, pickCards11, refreshAttachments, st11 } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId } from '../types.ts';
import { X_N, num } from '../text.ts';
import { c9, defineEffect, defineLastSentence, defineTypedEffect } from './registry.ts';

interface Revert27 {
  id: number;
  card: Card;
  prev: Card;
}

/** La carta di un oggetto senza le abilità che gli concedono altri permanenti (non si copiano). */
export function ownCard(o: CardObject): Card {
  const g = o.x11?.g19 as { base: Card; card: Card } | undefined;
  return g && o.card === g.card ? g.base : o.card;
}

/** `x` diventa la carta `card`; con `eot` torna com'era a fine turno. */
export function becomeCard(state: GameState, x: Permanent, card: Card, eot: boolean) {
  const prev = ownCard(x.obj);
  x.obj.orig10 ??= prev;
  x.obj.card = card;
  if (eot) ((st11(state).rev27 ??= []) as Revert27[]).push({ id: x.obj.id, card, prev });
  refreshAttachments(state);
}

/** Fine turno: gli effetti "fino a fine turno" finiscono, dall'ultimo al primo. */
export function revertBecome(state: GameState) {
  const list = (st11(state).rev27 ?? []) as Revert27[];
  if (!list.length) return;
  for (const r of [...list].reverse()) {
    const x = findPerm(state, r.id);
    if (!x) continue;
    if (ownCard(x.obj) === r.card) {
      x.obj.card = r.prev;
      if (x.obj.orig10 === r.prev) x.obj.orig10 = undefined;
      log(state, `${r.card.name} torna ${r.prev.name}.`, x.controller);
    } else {
      // Nel frattempo è diventato altro per sempre: quello resta.
      if (x.obj.orig10 === r.card) x.obj.orig10 = r.prev;
    }
  }
  st11(state).rev27 = [];
  refreshAttachments(state);
}

interface CopyParams {
  eot: boolean;
  /** Tipo della carta da scegliere nel tuo cimitero, invece di un bersaglio sul campo. */
  grave?: string;
  /** Righe di testo che la copia ha in più ("except it has this ability"), con ~ per il nome. */
  keep?: string;
}

function copyInto(state: GameState, player: PlayerId, source: CardObject, of: CardObject, p: CopyParams) {
  const x = findPerm(state, source.id);
  if (!x || of.id === x.obj.id) return;
  const base = ownCard(of);
  const card: Card = { ...base, ...(p.keep && { oracleText: [base.oracleText, p.keep.replaceAll('~', base.name)].filter(Boolean).join('\n') }) };
  if (p.keep && base.faces?.length) card.faces = [{ ...base.faces[0], oracleText: [base.faces[0].oracleText, p.keep.replaceAll('~', base.faces[0].name)].filter(Boolean).join('\n') }, ...base.faces.slice(1)];
  log(state, `${nm(state, x.obj)} diventa una copia di ${base.name}${p.eot ? ' fino a fine turno' : ''}.`, player);
  becomeCard(state, x, card, p.eot);
}

/** "~ becomes a copy of target X [until end of turn]". */
defineTypedEffect<CopyParams>({
  // La frase resta in abilities.ts (parseBecomeCopy): serve la riga intera.
  id: 'becomeCopy27',
  encode: (p) => ({ s: JSON.stringify(p) }),
  decode: (e) => JSON.parse(String(e.s)) as CopyParams,
  resolve: ({ state, player, source, target, p }) => {
    if (p.grave) {
      const cs = bestFirst(state.players[player].graveyard.filter((o) => castSpec16(o, p.grave!)));
      if (!cs.length || !findPerm(state, source.id)) return true;
      bag(source).copy27 = JSON.stringify(p);
      pickCards11(state, player, source, 'becomeCopy27', cs, 'di quale carta nel tuo cimitero diventa una copia?', 1, 1, [0]);
      return true;
    }
    if (target?.kind !== 'perm') return true;
    // Una creatura appena esiliata si copia dalla carta in esilio (Identity Thief).
    const of = findPerm(state, target.id)?.obj ?? state.players.flatMap((q) => q.exile).find((o) => o.id === target.id);
    if (of) copyInto(state, player, source, of, p);
    return true;
  },
  pick: ({ state, player, src, picks, ids }) => {
    const o = state.players[player].graveyard.find((x) => x.id === ids[picks[0]]);
    if (src && o) copyInto(state, player, src, o, JSON.parse(String(bag(src).copy27 ?? '{"eot":true}')) as CopyParams);
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Gruppi: forza e costituzione base, artefatti che diventano creature
// ---------------------------------------------------------------------------------------------

defineLastSentence((s) => {
  let m: RegExpExecArray | null;
  const cp = parseBecomeCopy(s, '');
  if (cp && !/this ability/.test(s)) return cp;
  if ((m = /^(?:Until end of turn, creatures you control have base power and toughness (\d+|X)\/(\d+|X)( and gain all creature types)?|Creatures you control have base power and toughness (\d+|X)\/(\d+|X) until end of turn)$/.exec(s))) {
    const [p, t] = [m[1] ?? m[4], m[2] ?? m[5]];
    if (p !== t) return undefined;
    return [c9('massBase27', { n: p === 'X' ? X_N : num(p), m: m[3] ? 1 : 0 })];
  }
  if ((m = /^(?:Each (noncreature )?artifact you control becomes an? (\d+)\/(\d+) artifact creature|(Noncreature a|A)rtifacts you control become (?:(\d+)\/(\d+) artifact creatures|artifact creatures with base power and toughness (\d+)\/(\d+))) until end of turn$/.exec(s))) {
    return [c9('massAnim27', { s: `${m[2] ?? m[5] ?? m[7]}/${m[3] ?? m[6] ?? m[8]}`, m: m[1] || m[4] === 'Noncreature a' ? 1 : 0 })];
  }
  return undefined;
});

/** Le creature che controlli hanno forza e costituzione base N/N fino a fine turno (m = 1: anche ogni tipo di creatura). */
defineEffect({
  id: 'massBase27',
  resolve: ({ state, player, e }) => {
    const n = Math.max(0, e.n ?? 0);
    const mine = creaturesOf(state, player);
    for (const x of mine) {
      bag(x).base17 = { p: n, t: n };
      if (e.m) addTemp(x, 0, 0, ['changeling']);
    }
    refreshAttachments(state);
    log(state, `${mine.length} creature diventano ${n}/${n} fino a fine turno.`, player);
    return true;
  },
});

/** Gli artefatti che controlli diventano creature artefatto N/N fino a fine turno (m = 1: solo quelli non creatura). */
defineEffect({
  id: 'massAnim27',
  resolve: ({ state, player, e }) => {
    const [p, t] = String(e.s).split('/');
    const xs = state.battlefield.filter((x) => x.controller === player && isType(x.obj, 'Artifact') && !(e.m && isCreature(x.obj)));
    for (const x of xs) {
      if (isCreature(x.obj)) {
        bag(x).base17 = { p: Number(p), t: Number(t) };
        continue;
      }
      const c = ownCard(x.obj);
      const [l, r] = c.typeLine.split(' // ')[0].split(' — ');
      const typeLine = `${l} Creature${r ? ` — ${r}` : ''}`;
      becomeCard(state, x, { ...c, typeLine, power: p, toughness: t, ...(c.faces?.length && { faces: [{ ...c.faces[0], typeLine, power: p, toughness: t }, ...c.faces.slice(1)] }) }, true);
    }
    refreshAttachments(state);
    log(state, `${xs.length} artefatti diventano creature ${p}/${t} fino a fine turno.`, player);
    return true;
  },
});
