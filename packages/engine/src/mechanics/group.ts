/**
 * Effetti su un gruppo descritto a parole: "creatures target player controls", "each creature that
 * player controls", "all Zombies", "creatures you control with power 4 or greater".
 *
 * `group` legge la descrizione (chi controlla e che tipo) e un solo effetto, `group27`, ci fa sopra
 * quello che serve: +N/+M e abilità fino a fine turno, danno, STAPpare.
 */
import { spec16Ok } from '../abilities.ts';
import type { Keyword } from '../abilities.ts';
import { addTemp, dealDamage, hasKw, log, permSpec18, refreshAttachments } from '../game.ts';
import type { GameState, Permanent, PlayerId } from '../types.ts';
import { NUMW, X_N, num } from '../text.ts';
import { defineLastSentence, defineTypedEffect } from './registry.ts';

type Who = 'player' | 'opponent' | 'that' | 'you' | 'opps' | 'all';
interface Group {
  who: Who;
  /** Descrizione per permSpec18, al singolare. */
  spec: string;
  /** "other": non la fonte. */
  other?: boolean;
}
interface GroupParams extends Group {
  p?: number;
  t?: number;
  kws?: Keyword[];
  damage?: number;
  untap?: boolean;
}

const KW = 'flying|trample|deathtouch|reach|first strike|haste|lifelink|menace|vigilance|double strike|indestructible|hexproof|shroud|fear|intimidate';
const keywords = (s: string): Keyword[] | undefined => {
  const ks = s.split(/, and |, | and /).map((k) => k.trim());
  return ks.every((k) => new RegExp(`^(?:${KW})$`).test(k)) ? (ks as Keyword[]) : undefined;
};
/** "creatures", "creatures and planeswalkers", "Zombies" al singolare. */
const one = (s: string) =>
  s.replace(/, (and|or) /g, ', ').replace(/ and\/or | and /g, ' or ')
    .replace(/\b(creature|planeswalker|permanent|artifact|enchantment|land|token)s\b/g, '$1').replace(/\bAuras\b/g, 'Aura')
    .replace(/, (?=[a-z]+$)/, ' or ');

function group(s0: string): Group | undefined {
  const s = s0.replace(/^(?:[Ee]ach|[Aa]ll|the) /, '').replace(/^Creatures\b/, 'creatures');
  const m = /^(.+?) (target player controls|target opponent controls|that player controls|you control|your opponents control)( with (?:power|toughness) \d+ or (?:greater|less))?$/.exec(s);
  const who: Who = !m ? 'all' : ({ 'target player controls': 'player', 'target opponent controls': 'opponent', 'that player controls': 'that', 'you control': 'you', 'your opponents control': 'opps' } as Record<string, Who>)[m[2]];
  if (!m && !/^(?:[Ee]ach|[Aa]ll) /.test(s0)) return undefined;
  const what = m ? m[1] : s;
  // Senza "each"/"all" deve essere un plurale: "target creature you control" non è un gruppo.
  if (/^(?:[Tt]arget|[Tt]he|[Aa]n?|[Aa]nother|[Uu]p to|[Tt]hat|[Tt]hose|[Aa]ny) /.test(what)) return undefined;
  if (!/^[Ee]ach /.test(s0) && !/\b(?:creatures|planeswalkers|permanents|artifacts|enchantments|lands|tokens|[A-Z][a-z]+s)\b/.test(what)) return undefined;
  const other = /^[Oo]ther /.test(what);
  let spec = one(what.replace(/^[Oo]ther /, '')) + (m?.[3] ?? '');
  const zs = /^([A-Z][a-z]+)s$/.exec(spec);
  if (zs) spec = `${zs[1]} creature`;
  if (!/\b(creature|planeswalker|permanent|artifact|enchantment|land|token)\b/.test(spec)) return undefined;
  return spec16Ok(spec) ? { who, spec, ...(other && { other }) } : undefined;
}

const members = (state: GameState, player: PlayerId, self: number, g: Group, pid: PlayerId | undefined): Permanent[] =>
  state.battlefield.filter((x) => {
    if (g.who === 'you' ? x.controller !== player : g.who === 'opps' ? x.controller === player : g.who !== 'all' && x.controller !== pid) return false;
    return !(g.other && x.obj.id === self) && permSpec18(x, g.spec);
  });

defineLastSentence((s0) => {
  let m: RegExpExecArray | null;
  // "… until end of turn. Untap them": un effetto solo sullo stesso gruppo.
  const un = /^(.+)\. Untap (?:them|those creatures)$/.exec(s0);
  const s = un ? un[1] : s0;
  if ((m = /^(.+?) (?:gets?|gains?) (.+) until end of turn$/.exec(s)) && !/[.:"]/.test(s) && /\b(?:controls?|[Aa]ll|[Ee]ach)\b/.test(m[1])) {
    const g = group(m[1]);
    const b = /^(?:([+-]\d+)\/([+-]\d+))?(?: and gains? )?(.*)$/.exec(m[2]);
    const kws = b?.[3] ? keywords(b[3]) : [];
    if (!g || !b || !kws || (!b[1] && !kws.length)) return undefined;
    return [groupEffect.make({ ...g, p: Number(b[1] ?? 0), t: Number(b[2] ?? 0), kws, ...(un && { untap: true }) })];
  }
  if (un) return undefined;
  if ((m = new RegExp(`^~ deals ${NUMW} damage to ((?:each|all) .+)$`).exec(s)) && !/[.:"]| or each | and each /.test(m[2])) {
    const g = group(m[2]);
    return g && !/\b(?:permanent|artifact|enchantment|land|token)\b/.test(g.spec) ? [groupEffect.make({ ...g, damage: m[1] === 'X' ? X_N : num(m[1]) })] : undefined;
  }
  if ((m = /^Untap (all .+)$/.exec(s))) {
    const g = group(m[1]);
    return g ? [groupEffect.make({ ...g, untap: true })] : undefined;
  }
  return undefined;
});

export const groupEffect = defineTypedEffect<GroupParams>({
  id: 'group27',
  // Il danno sta in `n`, così "X" e "that much" si sostituiscono come negli altri effetti.
  encode: ({ damage, ...p }) => ({ s: JSON.stringify(p), ...(damage !== undefined && { n: damage }), ...((p.who === 'player' || p.who === 'opponent') && { target: p.who }) }),
  decode: (e) => ({ ...(JSON.parse(String(e.s)) as GroupParams), damage: e.n }),
  resolve: ({ state, player, source, item, target, p }) => {
    const pid = p.who === 'that' ? item?.subjectPlayer : target?.kind === 'player' ? target.id : undefined;
    const xs = members(state, player, source.id, p, pid);
    if (p.damage !== undefined) {
      for (const x of xs) dealDamage(state, source, { kind: 'perm', id: x.obj.id }, p.damage, hasKw(source, 'deathtouch'));
      return true;
    }
    for (const x of xs) {
      if (p.p || p.t || p.kws?.length) addTemp(x, p.p ?? 0, p.t ?? 0, p.kws ?? []);
      if (p.untap) x.tapped = false;
    }
    refreshAttachments(state);
    log(state, `${source.card.name}: l'effetto vale per ${xs.length} permanenti.`, player);
    return true;
  },
});
