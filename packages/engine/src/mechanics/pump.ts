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
import { c9, defineCountEffect, defineEffect, defineSentence, defineTypedEffect } from './registry.ts';

const kwList = (s: string | undefined) => (s ?? '').split(',').filter(Boolean) as Keyword[];

/** Parametri di un "+N/+M": forza e costituzione (n, m nel copione). */
interface PT {
  power: number;
  toughness: number;
}
const ptCodec = {
  encode: (p: PT) => ({ n: p.power, m: p.toughness }),
  decode: (e: { n?: number; m?: number }): PT => ({ power: e.n ?? 0, toughness: e.m ?? 0 }),
};

// ---------------------------------------------------------------------------------------------
// Frasi
// ---------------------------------------------------------------------------------------------

defineSentence((s) => {
  let m: RegExpExecArray | null;
  if ((m = /^Target (creature|creature with power (\d+) or less) can't be blocked this turn$/.exec(s))) return [c9('unblockable', { target: m[2] ? `creature with power ${m[2]} or less` : 'creature' })];
  if ((m = /^Creatures your opponents control get ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [opponentsCreaturesPump.make({ power: Number(m[1]), toughness: Number(m[2]) })];
  if ((m = /^Non-Human creatures you control get \+(\d+)\/\+(\d+) until end of turn$/.exec(s))) return [pumpNonHuman.make({ power: Number(m[1]), toughness: Number(m[2]) })];
  if ((m = /^(Attacking|Blocking) creatures( you control)? get \+(\d+)\/\+(\d+) until end of turn$/.exec(s))) return [pumpCombatants.make({ power: Number(m[3]), toughness: Number(m[4]), which: m[1] as 'Attacking', onlyYours: !!m[2] })];
  if ((m = /^(?:Enchanted|Equipped) creature gains (flying|trample|deathtouch|lifelink|reach|first strike|vigilance|menace|haste|indestructible|hexproof|double strike) until end of turn$/.exec(s))) return [attachedGains.make({ keyword: m[1] as Keyword })];
  if ((m = /^(?:Enchanted|Equipped) creature gets ([+-]\d+)\/([+-]\d+) until end of turn$/.exec(s))) return [attachedPump.make({ power: Number(m[1]), toughness: Number(m[2]) })];
  return undefined;
});

// ---------------------------------------------------------------------------------------------
// Un permanente
// ---------------------------------------------------------------------------------------------

/** "Target … gains <abilità> until end of turn". */
export const permanentGains = defineTypedEffect<{ what: string; keywords: Keyword[] }>({
  id: 'permGains',
  encode: (p) => ({ target: p.what as 'permanent', s: p.keywords.join(',') }),
  decode: (e) => ({ what: String(e.target), keywords: (e.s ?? '').split(',') as Keyword[] }),
  resolve: ({ state, p, target }) => {
    const x = tPerm10(state, target);
    if (x) {
      addTemp(x, 0, 0, p.keywords);
      refreshAttachments(state);
    }
    return true;
  },
});

/** "Target creature gets +X/+X (e abilità) until end of turn". */
export const pumpX = defineTypedEffect<{ what: string; keywords: Keyword[] }>({
  id: 'pumpX',
  encode: (p) => ({ target: p.what as 'creature', s: p.keywords.join(',') }),
  decode: (e) => ({ what: String(e.target), keywords: kwList(e.s) }),
  resolve: ({ state, player, p, target, item }) => {
    const x = tPerm10(state, target);
    const n = item?.x ?? 0;
    if (x) {
      addTemp(x, n, n, p.keywords);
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
export const losesAbility = defineTypedEffect<{ who: 'target' | 'self' | 'that'; what?: string; ability: string }>({
  id: 'loseKw16',
  encode: (p) => ({ ...(p.who === 'target' ? { target: p.what as 'creature' } : { m: p.who === 'self' ? 1 : 2 }), s: p.ability }),
  decode: (e) => ({ who: e.m === 1 ? 'self' : e.m === 2 ? 'that' : 'target', what: e.target as string | undefined, ability: String(e.s) }),
  resolve: ({ state, source, p, target, item }) => {
    const x = p.who === 'self' ? findPerm(state, source.id) : p.who === 'that' ? itPerm16(state, source, item) : tPerm10(state, target);
    if (x) restrict16(state, x, `lose:${p.ability}`);
    return true;
  },
});

/** "Enchanted/Equipped creature gains <abilità> / gets +N/+M until end of turn". */
export const attachedGains = defineTypedEffect<{ keyword: Keyword }>({
  id: 'attKw16',
  encode: (p) => ({ s: p.keyword }),
  decode: (e) => ({ keyword: e.s as Keyword }),
  resolve: ({ state, source, p }) => {
    const x = host16(state, source);
    if (!x) return true;
    addTemp(x, 0, 0, [p.keyword]);
    refreshAttachments(state);
    return true;
  },
});

export const attachedPump = defineTypedEffect<PT>({
  id: 'attPump16',
  ...ptCodec,
  resolve: ({ state, source, p }) => {
    const x = host16(state, source);
    if (!x) return true;
    addTemp(x, p.power, p.toughness);
    refreshAttachments(state);
    return true;
  },
});

/** "{costo}: Enchanted creature gets +N/+M until end of turn" (attivata dall'Aura). */
export const pumpEnchanted = defineTypedEffect<PT>({
  id: 'pumpEnchanted12',
  ...ptCodec,
  resolve: ({ state, source, p }) => {
    const a = findPerm(state, source.id);
    const h = a?.attachedTo !== undefined ? findPerm(state, a.attachedTo) : undefined;
    if (h) addTemp(h, p.power, p.toughness);
    return true;
  },
});

/** "+X/+0 (o +X/+X) dove X è la sua forza" (su sé stessa o sul bersaglio). */
export const pumpByPower = defineTypedEffect<{ toughness?: string; what?: string }>({
  id: 'powPump18',
  encode: (p) => ({ s: JSON.stringify({ t: p.toughness }), ...(p.what && { target: p.what as 'creature' }) }),
  decode: (e) => ({ toughness: e.s ? ((JSON.parse(e.s) as { t?: string }).t) : undefined, what: e.target as string | undefined }),
  resolve: ({ state, source, p, target }) => {
    const x = p.what ? tPerm10(state, target) : findPerm(state, source.id);
    if (x) {
      addTemp(x, Math.max(0, power(x)), p.toughness === 'X' ? Math.max(0, power(x)) : Number(p.toughness ?? 0));
      refreshAttachments(state);
    }
    return true;
  },
});

// ---------------------------------------------------------------------------------------------
// Gruppi
// ---------------------------------------------------------------------------------------------

/** "Permanents you control gain <abilità> until end of turn". */
export const permanentsGain = defineTypedEffect<{ keywords: Keyword[] }>({
  id: 'permsGain',
  encode: (p) => ({ s: p.keywords.join(',') }),
  decode: (e) => ({ keywords: (e.s ?? '').split(',') as Keyword[] }),
  resolve: ({ state, player, p }) => {
    const kws = p.keywords;
    for (const x of state.battlefield.filter((b) => b.controller === player)) addTemp(x, 0, 0, kws);
    refreshAttachments(state);
    log(state, `I permanenti di ${state.players[player].name} ottengono ${kws.join(' e ')} fino a fine turno.`, player);
    return true;
  },
});

/** "Creatures your opponents control get +N/+M until end of turn" (oppPump17 è la stessa cosa, senza log). */
export const opponentsCreaturesPump = defineTypedEffect<PT>({
  id: 'oppCreaturesPump',
  ...ptCodec,
  resolve: ({ state, player, p }) => {
    for (const x of state.battlefield.filter((b) => b.controller !== player && isCreature(b.obj))) addTemp(x, p.power, p.toughness);
    refreshAttachments(state);
    log(state, `Le creature degli avversari prendono ${p.power}/${p.toughness} fino a fine turno.`, player);
    return true;
  },
});

export const opponentsCreaturesPumpQuiet = defineTypedEffect<PT>({
  id: 'oppPump17',
  ...ptCodec,
  resolve: ({ state, player, p }) => {
    for (const x of state.battlefield) if (x.controller !== player && isCreature(x.obj)) addTemp(x, p.power, p.toughness);
    return true;
  },
});

/** "Non-Human creatures you control get +N/+M until end of turn". */
export const pumpNonHuman = defineTypedEffect<PT>({
  id: 'pumpNonHuman',
  ...ptCodec,
  resolve: ({ state, player, p }) => {
    for (const c of creaturesOf(state, player).filter((x) => !hasSubtype(x.obj, 'Human'))) addTemp(c, p.power, p.toughness);
    log(state, `Le creature non Umano di ${state.players[player].name} prendono +${p.power}/+${p.toughness}.`, player);
    return true;
  },
});

/** "Other creatures you control get +N/+M (e abilità) until end of turn". */
export const pumpOthers = defineTypedEffect<PT & { keywords: Keyword[] }>({
  id: 'pumpOthers17',
  encode: (p) => ({ ...ptCodec.encode(p), s: p.keywords.join(',') }),
  decode: (e) => ({ ...ptCodec.decode(e), keywords: kwList(e.s) }),
  resolve: ({ state, player, source, p }) => {
    for (const x of creaturesOf(state, player)) if (x.obj.id !== source.id) addTemp(x, p.power, p.toughness, p.keywords);
    refreshAttachments(state);
    return true;
  },
});

/** "Attacking/Blocking creatures (you control) get +N/+M until end of turn". */
export const pumpCombatants = defineTypedEffect<PT & { which: 'Attacking' | 'Blocking'; onlyYours: boolean }>({
  id: 'pumpCombat15',
  encode: (p) => ({ ...ptCodec.encode(p), s: `${p.which}${p.onlyYours ? ':you' : ''}` }),
  decode: (e) => {
    const [which, you] = String(e.s).split(':');
    return { ...ptCodec.decode(e), which: which === 'Attacking' ? 'Attacking' : 'Blocking', onlyYours: !!you };
  },
  resolve: ({ state, player, p }) => {
    const ids = p.which === 'Attacking' ? state.attacks.map((a) => a.attacker) : state.blocks.map((b) => b.blocker);
    for (const id of new Set(ids)) {
      const x = findPerm(state, id);
      if (x && (!p.onlyYours || x.controller === player)) addTemp(x, p.power, p.toughness);
    }
    refreshAttachments(state);
    return true;
  },
});
