/** Ondata 29: pedine descritte per intero (nome, tipi, testo tra virgolette, attaccanti) e pedine copia, anche di carte. */
import type { Card, Color } from '@iac/cards';
import { parseKeywordList, scriptFor, third29 } from '../abilities.ts';
import type { Effect } from '../abilities.ts';
import { LASTZ22, addTemp, bag, exc23Card, findPerm, isCreature, log, newTokens28, nm, opponents, refreshAttachments } from '../game.ts';
import type { CardObject, GameState, Permanent, PlayerId, StackItem } from '../types.ts';
import { X_N, num } from '../text.ts';
import { c9, defineEffect, defineSentence29 } from './w29-reg-triggers.ts';
import { cardTokens, makeToken, tokenCopy } from './tokens.ts';
import { log28 } from './turn-log.ts';
import { AIM29, anyCard, exiledBy29, it29, subjectOf, attack29, defenderOf, num29, readCount } from './w29-triggers-lib.ts';
import { allCtr29, eff29, putCtr29 } from './w29-triggers-text.ts';

interface Tok29 {
  card: Card;
  /** Quante: un numero in `n` dell'effetto, oppure contate. */
  cnt?: string;
  /** Forza e costituzione contate (o la X pagata). */
  pt?: string;
  tapped?: boolean;
  atk?: boolean;
  each?: 'opp';
  /** Segnalini all'entrata. */
  ctr?: { k: string; n?: number; c?: string; all?: boolean };
  attach?: boolean;
}
const COLS: Record<string, Color> = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
const DEF: Record<string, string> = {
  Heartwood: 'a red and green Heartwood artifact token with "{T}: Add {R} or {G}"',
  Vibranium: 'a colorless Vibranium artifact token with indestructible and "{T}: Add {C}. Spend this mana only to cast artifact spells or activate abilities"',
  Walker: 'a 2/2 black Zombie creature token named Walker',
  Mutavault: 'a colorless land token named Mutavault with "{T}: Add {C}" and "{1}: ~ becomes a 2/2 creature with all creature types until end of turn. It\'s still a land"',
  'Baneslayer Angel': 'a 5/5 white Angel creature token named Baneslayer Angel with flying, first strike, lifelink, and "Protection from Demons and from Dragons"',
};
const N = (w: string) => (w === 'X' || w === 'that many' ? X_N : /^an?$/.test(w) ? 1 : num(w));

function token29(s0: string): Effect[] | undefined {
  let s = s0;
  let m: RegExpExecArray | null;
  let each: 'opp' | undefined;
  if ((m = /^For each opponent, (?:you )?create (.+)$/.exec(s))) { each = 'opp'; s = `Create ${m[1]}`; }
  if (!(m = /^Create (.+)$/.exec(s))) return undefined;
  s = m[1];
  // "a Heartwood token", "two tapped Vibranium tokens": le pedine con un nome noto.
  if ((m = /^(an?|two|three|four|five|X|that many) (tapped )?(Heartwood|Vibranium|Walker|Mutavault|Baneslayer Angel) tokens?$/.exec(s))) s = DEF[m[3]].replace(/^a /, `${m[1]} ${m[2] ?? ''}`).replace(/ token\b/, /^an?$/.test(m[1]) ? ' token' : ' tokens');
  // Un'abilità concessa che sacrifica l'Equipaggiamento (non la creatura) qui non si sa scrivere.
  if (/'[^']*Sacrifice [A-Z]\w+:/.test(s)) return undefined;
  const d: Partial<Tok29> = { ...(each && { each }) };
  const quotes: string[] = [];
  s = s.replace(/"([^"]+)"/g, (_x, q: string) => { quotes.push(q.replace(/[,.]$/, '').replace(/(^|\s)'(.+?)\.?'(?=$|[ ,.])/g, '$1"$2."')); return `§${quotes.length - 1}`; });
  if ((m = /, then put (?:~'s|its) counters on (?:it|that token)$/.exec(s))) { d.ctr = { k: '', all: true }; s = s.slice(0, m.index); }
  if ((m = /, then put (an?|two|three|X) \+1\/\+1 counters? on (?:it|that token)(?: for each (.+?)| equal to (.+?))?$/.exec(s))) {
    const c = m[2] ?? m[3] ? readCount(m[3] ?? `the number of ${m[2]}`) ?? readCount(m[2] ?? '') : undefined;
    if ((m[2] ?? m[3]) && !c) return undefined;
    d.ctr = { k: '+1/+1', n: N(m[1]), ...(c && { c }) };
    s = s.slice(0, m.index);
  }
  if ((m = / and attach ~ to it$/.exec(s))) { d.attach = true; s = s.slice(0, m.index); }
  let xc: string | undefined;
  if ((m = /,? where X is (.+)$/.exec(s))) { xc = readCount(m[1]); if (!xc) return undefined; s = s.slice(0, m.index); }
  if ((m = / for each (.+)$/.exec(s))) { const c = readCount(`the number of ${m[1]}`) ?? readCount(m[1]); if (!c) return undefined; d.cnt = c; s = s.slice(0, m.index); }
  let name: string | undefined;
  let legend = false;
  if ((m = /^([A-Z~][^§]*?), an? (legendary )?(.+)$/.exec(s))) { name = m[1]; legend = !!m[2]; s = `a ${m[3]}`; }
  if ((m = / that's all colors$/.exec(s))) { s = s.slice(0, m.index); d.card = { colors: ['W', 'U', 'B', 'R', 'G'] } as Card; }
  if ((m = / that(?:'s| are) (tapped and )?attacking(?: that player| that opponent| defending player)?$/.exec(s))) { d.atk = true; if (m[1]) d.tapped = true; s = s.slice(0, m.index); }
  m = /^(an?|one|two|three|four|five|six|seven|eight|ten|X|that many|a number of) (.+?) tokens?\b(.*)$/.exec(s);
  if (!m) return undefined;
  let n = m[1] === 'a number of' ? X_N : N(m[1]);
  let head = m[2];
  let rest = m[3];
  let x: RegExpExecArray | null;
  if ((x = / equal to ([^§]+)$/.exec(rest)) && n === X_N) { const c = readCount(x[1]); if (!c) return undefined; d.cnt = c; rest = rest.slice(0, x.index); n = 1; }
  if ((x = / named ([A-Z~][\w' ,-]*?)(?= with | that |$)/.exec(rest))) { name = x[1]; rest = rest.slice(0, x.index) + rest.slice(x.index + x[0].length); }
  const kws: string[] = [];
  const lines: string[] = [];
  if ((x = /^ with (.+)$/.exec(rest))) {
    for (const part of x[1].replace(/, and |,? and (?=§|equip|crew|\w)/g, ', ').split(', ')) {
      const p = part.trim();
      if (!p) continue;
      if (p[0] === '§') { const q = quotes[Number(p.slice(1))]; if (q === undefined) return undefined; lines.push(q); }
      else if (/^(?:equip|crew) (?:\{\w+\}|\d+)$/.test(p)) lines.push(p[0].toUpperCase() + p.slice(1));
      else if (parseKeywordList(p)) kws.push(p);
      else if (/^(?:training|decayed|changeling|prowess|exalted|mentor|devoid|myriad|toxic \d+|ward \{\d+\}|protection from \w+|banding|islandwalk|forestwalk|mountainwalk|swampwalk)$/.test(p)) lines.push(p[0].toUpperCase() + p.slice(1));
      else return undefined;
    }
    rest = '';
  }
  if (rest.trim()) return undefined;
  if (/^tapped and attacking /.test(head)) { d.tapped = d.atk = true; head = head.slice(21); }
  if (/^tapped /.test(head)) { d.tapped = true; head = head.slice(7); }
  if (/^legendary /.test(head)) { legend = true; head = head.slice(10); }
  let pw: string | undefined, tg: string | undefined;
  if ((x = /^(\d+|X)\/(\d+|X) /.exec(head))) { [pw, tg] = [x[1], x[2]]; head = head.slice(x[0].length); }
  const colors: Color[] = [];
  while ((x = /^(?:and )?(white|blue|black|red|green|colorless),? /.exec(head))) { if (COLS[x[1]]) colors.push(COLS[x[1]]); head = head.slice(x[0].length); }
  const ws = head.split(' ');
  const sub: string[] = [], types: string[] = [];
  for (const w of ws) if (/^[A-Z][A-Za-z'-]+$/.test(w)) sub.push(w); else if (/^(?:artifact|enchantment|creature|land|snow)$/.test(w)) types.push(w[0].toUpperCase() + w.slice(1)); else return undefined;
  const cr = types.includes('Creature');
  if (!types.length || cr !== (pw !== undefined)) return undefined;
  if ((pw === 'X') !== (tg === 'X')) return undefined;
  if (pw === 'X') d.pt = xc ?? 'x';
  if (n === X_N && xc && pw !== 'X') { d.cnt = xc; n = 1; }
  if (n === X_N && xc && pw === 'X') { d.cnt = xc; n = 1; }
  const order = ['Snow', 'Artifact', 'Enchantment', 'Land', 'Creature'].filter((t) => types.includes(t));
  const nmTok = name ?? (sub.join(' ') || 'Token');
  const text = [kws.join(', '), ...lines].filter(Boolean).map((l) => (/[."]$|^(?:Equip|Crew|Training|Decayed|Changeling|Prowess|Mentor|Myriad|Toxic|Ward|Protection)\b/.test(l) || l === kws.join(', ') ? l : `${l}.`)).join('\n');
  const card = {
    id: `tok29-${nmTok}-${pw ?? ''}-${text}`, name: nmTok, manaCost: '', cmc: 0, typeLine: `${legend ? 'Legendary ' : ''}${order.join(' ')}${sub.length ? ` — ${sub.join(' ')}` : ''}`,
    oracleText: text, colors: (d.card?.colors as Color[] | undefined) ?? colors, colorIdentity: colors, keywords: [], layout: 'normal', legality: 'legal', firstReleased: '', ...(cr && { power: pw === 'X' ? '0' : pw, toughness: tg === 'X' ? '0' : tg }),
  } as unknown as Card;
  if (text && scriptFor({ ...card, id: `prova-${card.id}` }).unsupported.length) return undefined;
  return [c9('tok29', { n, s: JSON.stringify({ ...d, card }) })];
}
defineSentence29(token29);

const CARDS = new Map<string, Card>();
defineEffect({
  id: 'tok29',
  resolve: ({ state, player, source, item, e }) => {
    const d = JSON.parse(String(e.s)) as Tok29;
    let card = d.card;
    if (!CARDS.has(card.id)) CARDS.set(card.id, card);
    card = CARDS.get(card.id)!;
    if (card.name.includes('~')) card = { ...card, id: `${card.id}-${source.card.name}`, name: card.name.replace('~', source.card.name.split(/,| the /)[0]) };
    const n = Math.max(0, (e.n ?? 1) * (d.cnt ? num29(state, player, source, d.cnt) : 1));
    if (!n || n === X_N) return true;
    const v = d.pt ? Math.max(0, d.pt === 'x' ? source.xPaid ?? item?.x ?? 0 : num29(state, player, source, d.pt)) : undefined;
    if (v !== undefined) { const k = `${card.id}-${v}`; if (!CARDS.has(k)) CARDS.set(k, { ...card, id: k, power: String(v), toughness: String(v) }); card = CARDS.get(k)!; }
    const defs = d.each ? opponents(state, player).map((q) => q.id) : [d.atk ? defenderOf(state, source.id) ?? item?.subjectPlayer : undefined];
    const was = findPerm(state, source.id) ?? undefined;
    for (const def of defs) {
      const made = cardTokens(state, player, card, n);
      for (const x of made) {
        if (d.tapped) x.tapped = true;
        if (d.atk) attack29(state, player, source, x, def as PlayerId | undefined);
        if (d.ctr?.all) for (const [k, q] of was ? allCtr29(was) : lkiCtr(source)) putCtr29(state, player, x, k, q);
        else if (d.ctr) putCtr29(state, player, x, d.ctr.k, (d.ctr.n === X_N ? 1 : d.ctr.n ?? 1) * (d.ctr.c ? num29(state, player, source, d.ctr.c) : 1));
        if (d.attach && was) was.attachedTo = x.obj.id;
      }
      log(state, `${state.players[player].name} crea ${made.length === 1 ? '' : `${made.length} `}${card.name}${v !== undefined ? ` ${v}/${v}` : ''}.`, player);
    }
    refreshAttachments(state);
    return true;
  },
});
const lkiCtr = (o: CardObject): [string, number][] => Object.entries({ ...((o.x11?.lastCounters as number) > 0 && { '+1/+1': o.x11!.lastCounters as number }) });

// ————— Copie —————

interface Cp { n?: number; cnt?: string; tapped?: boolean; atk?: boolean; of: 'T' | 'card' | 'self'; fl?: string; sacEnd?: boolean }
/** Le eccezioni si leggono con la regola già esistente: mentre succede, quella di qui non vale. */
let IN_FLAGS = false;
const flags = (s: string): string | undefined => {
  if (!s) return '';
  if (IN_FLAGS) return undefined;
  IN_FLAGS = true;
  try { return flags0(s); } finally { IN_FLAGS = false; }
};
const flags0 = (s: string): string | undefined => {
  if (/\. /.test(s)) return undefined;
  const e = eff29(`create a token that's a copy of target creature, except ${s}`)?.[0] as (Effect & { id?: string; s?: string }) | undefined;
  return e?.id === 'cpTok21' ? String(e.s ?? '') : undefined;
};
defineSentence29((s0) => {
  let s = s0.replace(/^(.+?)\. (?:That token|It|The token) gains haste$/, "$1, except it has haste");
  let m: RegExpExecArray | null;
  if (!third29() || IN_FLAGS) return undefined;
  const d: Partial<Cp> = {};
  if ((m = /, where X is ([^,]+)$/.exec(s))) { d.cnt = readCount(m[1]); if (!d.cnt) return undefined; s = s.slice(0, m.index); }
  m = /^Create (an?|two|three|X|that many) (tapped and attacking |tapped )?tokens? that(?:'s a copy| are copies) of (.+?)(?:, except (.+)| and that's tapped and attacking)?$/.exec(s);
  if (!m) return undefined;
  if (/tapped/.test(m[2] ?? '') || /and that's tapped/.test(s)) d.tapped = true;
  if (/attacking/.test(m[2] ?? '') || /and that's tapped/.test(s)) d.atk = true;
  const fl = flags((m[4] ?? '').replace(/^it isn't legendary and it's/, "it's not legendary and it's").replace(/^they're /, "it's ").replace(/\band they have\b/, 'and it has').replace(/they (aren't|have)/g, (_x, w: string) => (w === 'have' ? 'it has' : "it isn't")).replace(/their other/, 'its other').replace(/\b([A-Z][a-z]+) creatures\b/, '$1 creature').replace(/^it's (\d+\/\d+) /, "it's a $1 "));
  if (fl === undefined) return undefined;
  if (fl) d.fl = fl;
  const n = m[1] === 'X' && d.cnt ? 1 : N(m[1]);
  let t: RegExpExecArray | null;
  if (/^(?:the exiled card|that card|the revealed card)$/.test(m[3])) return [c9('copy29', { n, s: JSON.stringify({ ...d, of: 'card' }) })];
  if (/^~$/.test(m[3])) return [c9('copy29', { n, s: JSON.stringify({ ...d, of: 'self' }) })];
  if (/^(?:it|that creature|that permanent|that token|that artifact|that enchantment)$/.test(m[3])) return [c9('copy29', { n, s: JSON.stringify({ ...d, of: 'card' }), m: 1 })];
  if ((t = /^(another )?target (.+)$/.exec(m[3]))) {
    const e = eff29(`destroy ${t[1] ?? ''}target ${t[2]}`)?.[0] as { kind?: string; target?: string } | undefined;
    return e?.kind === 'destroy' && e.target ? [c9('copy29', { target: e.target, n, s: JSON.stringify({ ...d, of: 'T' }) })] : undefined;
  }
  return undefined;
});
/** La carta (o il permanente, anche se nel frattempo se n'è andato) di cui si crea la copia. */
function original(state: GameState, source: CardObject, item: StackItem | undefined, d: Cp, it: boolean, target?: Permanent): CardObject | undefined {
  if (d.of === 'T') return target?.obj;
  if (d.of === 'self') return source;
  const card = (id: number | undefined) => (id === undefined ? undefined : findPerm(state, id)?.obj ?? anyCard(state, id));
  if (it) { const x = it29(state, source, item); return (x && x.obj.id !== source.id ? x.obj : undefined) ?? (item?.subject !== undefined && item.subject !== source.id ? subjectOf(state, item, undefined) : undefined) ?? source; }
  // La carta appena spostata, quella dell'innesco, quella esiliata con questo permanente (o finché resta sul campo).
  return card(LASTZ22) ?? (item?.subject !== source.id ? card(item?.subject) : undefined) ?? exiledBy29(state, source.id)[0] ?? card(findPerm(state, source.id)?.holding?.[0]);
}
defineEffect({
  id: 'copy29',
  resolve: ({ state, player, source, item, e, target }) => {
    const d = JSON.parse(String(e.s)) as Cp;
    let o = original(state, source, item, d, e.m === 1, target?.kind === 'perm' ? findPerm(state, target.id) : undefined);
    if (!o) return true;
    const fl = (d.fl ?? '').split(',').filter(Boolean);
    if (fl.includes('nl')) { const b = o.front ?? o.card; o = { ...o, card: { ...b, typeLine: b.typeLine.replace(/^Legendary /, '') }, front: undefined }; }
    o = exc23Card(o, fl);
    const n = Math.max(0, (e.n ?? 1) * (d.cnt ? num29(state, player, source, d.cnt) : 1));
    if (!n || e.n === X_N) return true;
    const def = defenderOf(state, source.id) ?? item?.subjectPlayer;
    const made = tokenCopy(state, player, o, undefined, n);
    for (const t of made) {
      for (const f of fl) if (f === 'haste' || f === 'flying') t.permKw = [...(t.permKw ?? []), f]; else if (f.startsWith('kw=')) t.permKw = [...(t.permKw ?? []), f.slice(3) as 'haste'];
      if (d.tapped) t.tapped = true;
      if (d.atk && isCreature(t.obj)) attack29(state, player, source, t, def);
    }
    log(state, `${state.players[player].name} crea ${made.length === 1 ? 'una copia' : `${made.length} copie`} di ${nm(state, o)}.`, player);
    refreshAttachments(state);
    return true;
  },
});
AIM29.set('copy29', (state, _me, _e, opts) => {
  const t = opts.filter((o) => o.kind === 'perm').sort((a, b) => (findPerm(state, b.id)?.obj.card.cmc ?? 0) - (findPerm(state, a.id)?.obj.card.cmc ?? 0))[0];
  return t && { t, v: 2 + (findPerm(state, t.id)?.obj.card.cmc ?? 0) };
});

// ————— Le pedine appena create —————

defineSentence29((s) => {
  let m: RegExpExecArray | null;
  if (/^(?:The tokens? (?:is|are)|That token is) goaded for the rest of the game$/.test(s)) return [c9('nt29goad')];
  if (/^(?:The|That) token enters tapped and attacking$|^(?!It )[A-Z][a-z]+ enters tapped and attacking$/.test(s)) return [c9('nt29atk')];
  if ((m = /^(?:The token created this way|The token|That token|Those tokens|The tokens) gains? haste( until end of turn)?( and attacks? this combat if able)?$/.exec(s))) return [c9('nt29haste', { n: m[1] ? 1 : 0, m: m[2] ? 1 : 0 })];
  if (/^That token attacks this combat if able$/.test(s)) return [c9('nt29haste', { n: 2, m: 1 })];
  return undefined;
});
defineEffect({ id: 'nt29goad', resolve: ({ state, player }) => { for (const x of newTokens28(state)) bag(x).goad = { by: player, turn: 1e9 }; return true; } });
defineEffect({ id: 'nt29atk', resolve: ({ state, player, source, item }) => { for (const x of newTokens28(state)) { x.tapped = true; attack29(state, player, source, x, defenderOf(state, source.id) ?? item?.subjectPlayer); } return true; } });
defineEffect({
  id: 'nt29haste',
  resolve: ({ state, e }) => {
    for (const x of newTokens28(state)) {
      if (e.n === 1) addTemp(x, 0, 0, ['haste']); else if (!e.n) x.permKw = [...(x.permKw ?? []), 'haste'];
      if (e.m) bag(x).atkNow29 = state.turn;
    }
    refreshAttachments(state);
    return true;
  },
});

// ————— Reclutare —————

defineSentence29((s) => (s === 'Recruit' ? [{ kind: 'draw', n: 1 }, { kind: 'discard', n: 1 }, c9('recruit29')] : undefined));
defineEffect({
  id: 'recruit29',
  resolve: ({ state, player }) => {
    // Lo scarto di questo reclutamento viene dopo la sua pescata.
    const mine = log28(state).ev.filter((x) => (x.e === 'draw' || x.e === 'discard') && x.p === player);
    const last = mine[mine.length - 1];
    if (last?.e !== 'discard' || !last.c || /\bLand\b/.test(last.c.typeLine.split(' // ')[0])) return true;
    makeToken(state, player, 'Human Soldier', 1, 1, ['W']);
    log(state, `${state.players[player].name} recluta un Umano Soldato.`, player);
    return true;
  },
});
