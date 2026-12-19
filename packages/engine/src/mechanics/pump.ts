/**
 * Potenziare fino a fine turno: +X/+Y, abilità guadagnate o perse, "can't be blocked".
 *
 * Ogni bonus fino a fine turno passa da `addTemp` in game.ts (che lo toglie a fine turno);
 * `refreshAttachments` ricalcola poi le statistiche che dipendono da Aure ed Equipaggiamenti.
 */
import type { Keyword } from '../abilities.ts';
import {
  addTemp,
  creaturesOf,
  findPerm,
  hasSubtype,
  host16,
  isCreature,
  itPerm16,
  log,
  nm,
  power,
  refreshAttachments,
  restrict16,
  tPerm10,
} from '../game.ts';
import { c9, defineEffect, defineSentence } from './registry.ts';

const kwList = (s: string | undefined) => (s ?? '').split(',').filter(Boolean) as Keyword[];

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^Target (creature|creature with power (\d+) or less) can't be blocked this turn$/.exec(s))) return [c9('unblockable', { target: m[2] ? `creature with power ${m[2]} or less` : 'creature' })];
  if ((m = /^Creatures your opponents control get ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [c9('oppCreaturesPump', { n: Number(m[1]), m: Number(m[2]) })];
  if ((m = /^Non-Human creatures you control get \+(\d+)\/\+(\d+) until end of turn$/.exec(s))) return [c9('pumpNonHuman', { n: Number(m[1]), m: Number(m[2]) })];
  if ((m = /^(Attacking|Blocking) creatures( you control)? get \+(\d+)\/\+(\d+) until end of turn$/.exec(s))) return [c9('pumpCombat15', { n: Number(m[3]), m: Number(m[4]), s: `${m[1]}${m[2] ? ':you' : ''}` })];
  if ((m = /^(?:Enchanted|Equipped) creature gains (flying|trample|deathtouch|lifelink|reach|first strike|vigilance|menace|haste|indestructible|hexproof|double strike) until end of turn$/.exec(s))) return [c9('attKw16', { s: m[1] })];
  if ((m = /^(?:Enchanted|Equipped) creature gets ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [c9('attPump16', { n: Number(m[1]), m: Number(m[2]) })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Un permanente
// ---------------------------------------------------------------------------------------------

/** "Target … gains <abilità> until end of turn". */
defineEffect<{ s?: string }>({
  id: 'permGains',
  resolve: ({ state, e, target }) => {
    const x = tPerm10(state, target);
    if (x) {
      addTemp(x, 0, 0, (e.s ?? '').split(',') as Keyword[]);
      refreshAttachments(state);
    }
    return true;
  },
});

/** "Target creature gets +X/+X (e abilità) until end of turn". */
defineEffect<{ s?: string }>({
  id: 'pumpX',
  resolve: ({ state, player, e, target, item }) => {
    const x = tPerm10(state, target);
    const n = item?.x ?? 0;
    if (x) {
      addTemp(x, n, n, kwList(e.s));
      refreshAttachments(state);
      log(state, `${nm(state, x.obj)} prende +${n}/+${n}.`, player);
    }
    return true;
  },
});

/** "Target creature can't be blocked this turn". */
defineEffect({
  id: 'unblockable',
  resolve: ({ state, player, target }) => {
    const x = tPerm10(state, target);
    if (x) {
      x.tempBonus = { ...(x.tempBonus ?? { power: 0, toughness: 0, keywords: [] }), unblockable: true };
      refreshAttachments(state);
      log(state, `${nm(state, x.obj)} non può essere bloccata in questo turno.`, player);
    }
    return true;
  },
});

/** "Target … loses <abilità> until end of turn" (m = 1: la fonte, m = 2: quella dell'innesco). */
defineEffect<{ s?: string; m?: number }>({
  id: 'loseKw16',
  resolve: ({ state, source, e, target, item }) => {
    const x = e.m === 1 ? findPerm(state, source.id) : e.m === 2 ? itPerm16(state, source, item) : tPerm10(state, target);
    if (x) restrict16(state, x, `lose:${e.s}`);
    return true;
  },
});

/** "Enchanted/Equipped creature gains <abilità> / gets +N/+M until end of turn". */
defineEffect<{ s?: string }>({
  id: 'attKw16',
  resolve: ({ state, source, e }) => {
    const x = host16(state, source);
    if (!x) return true;
    addTemp(x, 0, 0, [e.s as Keyword]);
    refreshAttachments(state);
    return true;
  },
});

defineEffect<{ n?: number; m?: number }>({
  id: 'attPump16',
  resolve: ({ state, source, e }) => {
    const x = host16(state, source);
    if (!x) return true;
    addTemp(x, e.n ?? 0, e.m ?? 0);
    refreshAttachments(state);
    return true;
  },
});

/** "{costo}: Enchanted creature gets +N/+M until end of turn" (attivata dall'Aura). */
defineEffect<{ n?: number; m?: number }>({
  id: 'pumpEnchanted12',
  resolve: ({ state, source, e }) => {
    const a = findPerm(state, source.id);
    const h = a?.attachedTo !== undefined ? findPerm(state, a.attachedTo) : undefined;
    if (h) addTemp(h, e.n ?? 0, e.m ?? 0);
    return true;
  },
});

/** "+X/+0 (o +X/+X) dove X è la sua forza" (su sé stessa o sul bersaglio). */
defineEffect<{ s?: string }>({
  id: 'powPump18',
  resolve: ({ state, source, e, target }) => {
    const d = e.s ? (JSON.parse(e.s) as Record<string, unknown>) : {};
    const x = e.target ? tPerm10(state, target) : findPerm(state, source.id);
    if (x) {
      addTemp(x, Math.max(0, power(x)), d.t === 'X' ? Math.max(0, power(x)) : Number(d.t ?? 0));
      refreshAttachments(state);
    }
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Gruppi
// ---------------------------------------------------------------------------------------------

/** "Permanents you control gain <abilità> until end of turn". */
defineEffect<{ s?: string }>({
  id: 'permsGain',
  resolve: ({ state, player, e }) => {
    const kws = (e.s ?? '').split(',') as Keyword[];
    for (const x of state.battlefield.filter((b) => b.controller === player)) addTemp(x, 0, 0, kws);
    refreshAttachments(state);
    log(state, `I permanenti di ${state.players[player].name} ottengono ${kws.join(' e ')} fino a fine turno.`, player);
    return true;
  },
});

/** "Creatures your opponents control get +N/+M until end of turn" (oppPump17 è la stessa cosa, senza log). */
defineEffect<{ n?: number; m?: number }>({
  id: 'oppCreaturesPump',
  resolve: ({ state, player, e }) => {
    for (const x of state.battlefield.filter((b) => b.controller !== player && isCreature(b.obj))) addTemp(x, e.n ?? 0, e.m ?? 0);
    refreshAttachments(state);
    log(state, `Le creature degli avversari prendono ${e.n}/${e.m} fino a fine turno.`, player);
    return true;
  },
});

defineEffect<{ n?: number; m?: number }>({
  id: 'oppPump17',
  resolve: ({ state, player, e }) => {
    for (const x of state.battlefield) if (x.controller !== player && isCreature(x.obj)) addTemp(x, e.n ?? 0, e.m ?? 0);
    return true;
  },
});

/** "Non-Human creatures you control get +N/+M until end of turn". */
defineEffect<{ n?: number; m?: number }>({
  id: 'pumpNonHuman',
  resolve: ({ state, player, e }) => {
    for (const c of creaturesOf(state, player).filter((x) => !hasSubtype(x.obj, 'Human'))) addTemp(c, e.n ?? 0, e.m ?? 0);
    log(state, `Le creature non Umano di ${state.players[player].name} prendono +${e.n}/+${e.m}.`, player);
    return true;
  },
});

/** "Other creatures you control get +N/+M (e abilità) until end of turn". */
defineEffect<{ n?: number; m?: number; s?: string }>({
  id: 'pumpOthers17',
  resolve: ({ state, player, source, e }) => {
    const kws = kwList(e.s);
    for (const x of creaturesOf(state, player)) if (x.obj.id !== source.id) addTemp(x, e.n ?? 0, e.m ?? 0, kws);
    refreshAttachments(state);
    return true;
  },
});

/** "Attacking/Blocking creatures (you control) get +N/+M until end of turn". */
defineEffect<{ n?: number; m?: number; s?: string }>({
  id: 'pumpCombat15',
  resolve: ({ state, player, e }) => {
    const [which, you] = String(e.s).split(':');
    const ids = which === 'Attacking' ? state.attacks.map((a) => a.attacker) : state.blocks.map((b) => b.blocker);
    for (const id of new Set(ids)) {
      const x = findPerm(state, id);
      if (x && (!you || x.controller === player)) addTemp(x, e.n ?? 0, e.m ?? 0);
    }
    refreshAttachments(state);
    return true;
  },
});
