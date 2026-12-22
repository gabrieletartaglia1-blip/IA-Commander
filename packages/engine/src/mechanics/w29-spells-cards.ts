/**
 * Ondata 29, magie: carte lette riscrivendole per intero.
 *
 *  - Fendere (Cleave): costo alternativo; pagandolo il testo perde le parole tra parentesi quadre. Vale come un
 *    potenziamento che costa la differenza e sostituisce gli effetti.
 *  - "you may collect evidence N", "you may blight N": costi facoltativi, cioè potenziamenti.
 *  - Righe legate fra loro ("… If you control three artifacts, instead …"): unite in una sola.
 *  - "When you cast ~, copy it for each …".
 */
import type { Card } from '@iac/cards';
import { cnt19, cond18, normalizeText } from '../abilities.ts';
import type { CardScript } from '../abilities.ts';
import { evalCount, findPerm, gate9Open, log, scriptX29, st11 } from '../game.ts';
import { defineCard, defineCastCopies, defineLine } from './w29-reg-spells.ts';

const isSpell = (c: Card) => /\b(?:Instant|Sorcery)\b/.test(c.typeLine.split(' // ')[0]);
const textOf = (c: Card) => c.faces?.[0]?.oracleText ?? c.oracleText;
const withText = (c: Card, tag: string, t: string): Card => ({ ...c, id: `${c.id}:${tag}`, oracleText: t, ...(c.faces?.length && { faces: [{ ...c.faces[0], oracleText: t }, ...c.faces.slice(1)] }) });

/** {4}{U}{U}{R} meno {3}{U}: la differenza, se il primo costo contiene il secondo. */
function minus(a: string, b: string): string | undefined {
  const parse = (s: string) => { let g = 0; const p: string[] = []; for (const m of s.matchAll(/\{([^}]+)\}/g)) if (/^\d+$/.test(m[1])) g += Number(m[1]); else p.push(m[1]); return { g, p }; };
  const x = parse(a), y = parse(b);
  let g = x.g - y.g;
  for (const c of y.p) { const i = x.p.indexOf(c); if (i < 0) return undefined; x.p.splice(i, 1); }
  // Il generico del costo base può essere pagato dal colore in più: la differenza totale resta la stessa.
  if (g < 0) { if (-g > x.p.length) return undefined; return undefined; }
  void g;
  return `${g ? `{${g}}` : ''}${x.p.map((c) => `{${c}}`).join('')}` || '{0}';
}

defineCard((card, read) => {
  if (!isSpell(card)) return undefined;
  const t = textOf(card);
  const m = /^Cleave ((?:\{[^}]+\})+)[^\n]*$/m.exec(t);
  if (!m || /\{X\}/.test(m[1])) return undefined;
  const cost = card.faces?.[0]?.manaCost ?? card.manaCost;
  const kicker = minus(m[1], cost);
  if (!kicker) return undefined;
  const body = t.split('\n').filter((l) => !/^Cleave /.test(l)).join('\n');
  const a = read(withText(card, 'cl0', body.replace(/[[\]]/g, '')));
  const b = read(withText(card, 'cl1', body.replace(/ ?\[[^\]]*\]/g, '').replace(/ {2,}/g, ' ').replace(/ ([.,])/g, '$1').trim().replace(/^(\w)/, (x) => x.toUpperCase())));
  if (a.unsupported.length || b.unsupported.length || a.modes || b.modes || a.kicker || !b.spellEffects.length) return undefined;
  return { ...a, kicker, kickedEffects: b.spellEffects, kickedReplaces: true } as CardScript;
});

defineCard((card, read) => {
  if (!isSpell(card)) return undefined;
  const t = textOf(card);
  const m = /^As an additional cost to cast this spell, you may (collect evidence \d+|blight \d+)[^\n]*$/m.exec(t);
  // "This spell costs {2} less if evidence was collected": lo sconto non si potrebbe applicare.
  if (!m || /less to cast/.test(m[0])) return undefined;
  const r = t.replace(m[0], `Kicker—${m[1].charAt(0).toUpperCase()}${m[1].slice(1)}.`)
    .replace(/\bif evidence was collected\b/g, 'if this spell was kicked').replace(/\bIf evidence was collected\b/g, 'If this spell was kicked')
    .replace(/\b([Ii])f (?:this spell's additional cost was paid|this spell was blighted|the additional cost was paid|you blighted)\b/g, '$1f this spell was kicked');
  return read(withText(card, 'opt', r));
});

/** Righe che non sono effetti della magia. */
const ALONE = /^(?:•|\+ \{|[A-Z][a-z' -]+(?: [A-Za-z' -]+)?$|(?:Flashback|Kicker|Buyback|Cycling|Overload|Madness|Suspend|Foretell|Escalate|Entwine|Strive|Replicate|Splice|Affinity|Bargain|Casualty|Gift|Teamwork|Freerunning|Sneak|Spectacle|Surge|Prowl|Jump-start|Aftermath|Fuse|Convoke|Delve|Improvise|Cascade|Storm|Rebound|Retrace|Epic|Cipher|Conspire|Demonstrate|Awaken|Multikicker|Undaunted|Miracle|Harmonize|Plot|Mayhem|Warp|Cleave|Basic landcycling|\w+cycling|Split second|Devoid)\b|This spell |As an additional cost|Cast this spell only|You may cast this spell|When(?:ever)? |At the beginning of your|If this spell would|Roll |\d+(?:—\d+)? \||.*\brather than pay this spell's mana cost)/;
defineCard((card, read) => {
  if (!isSpell(card)) return undefined;
  const ls = textOf(card).split('\n').map((l) => l.replace(/ ?\([^)]*\)/g, '').trim()).filter(Boolean);
  if (ls.length < 2 || ls.some((l) => /^•|—$|^\+ \{/.test(l))) return undefined;
  const out: string[] = [];
  let joined = false;
  for (const l of ls) {
    const prev = out[out.length - 1];
    if (!ALONE.test(l) && prev !== undefined && !ALONE.test(prev)) {
      // Le parole di abilità ("Spell mastery — ") non cambiano nulla.
      const b = l.replace(/^[A-Z][A-Za-z' ]{2,30} — /, '');
      out[out.length - 1] = `${prev.replace(/([^."])$/, '$1.')} ${b}`;
      joined = true;
    } else out.push(l);
  }
  return joined ? read(withText(card, 'join', out.join('\n'))) : undefined;
});

// ---------------------------------------------------------------------------------------------
// Copie al lancio
// ---------------------------------------------------------------------------------------------

interface CC { c?: string; n?: string; k: number; grave?: boolean }
defineLine((script, line, spell) => {
  if (!spell) return false;
  const l = line.replace(/\.$/, '');
  if (script.x11?.cc29) return false;
  const out: CC[] = [];
  let m: RegExpExecArray | null;
  if (l === 'Gravestorm') out.push({ k: 1, grave: true });
  else if ((m = /^When you cast ~(?: from your hand)?(, if (.+?)| while (.+?))?,? copy (?:it|~)(.*?)(?:\. You may choose (?:new targets for the cop(?:y|ies)|a new target for the copy))?$/.exec(l))) {
    if (/from your hand/.test(l.slice(0, 34)) || /you may copy/.test(l)) return false;
    let c: string | undefined;
    if (m[1]) { c = cond18(m[2] ?? m[3]); if (!c) return false; }
    const t = m[4].trim();
    let q: RegExpExecArray | null;
    if (!t) out.push({ k: 1, c });
    else if (t === 'twice') out.push({ k: 2, c });
    else if ((q = /^for each (.+)$/.exec(t))) { const n = cnt19(`the number of ${q[1].replace(/^time you've cast your commander/, "times you've cast your commander").replace(/^other instant and sorcery spell you've cast this turn$/, "other instant and sorcery spells you've cast this turn")}`) ?? cnt19(q[1]); if (!n || /obj21|thp20/.test(n.c)) return false; out.push({ k: 1, n: JSON.stringify(n), ...(c && { c }) }); }
    else if ((q = /^if (.+)$/.exec(t)) && !c) { const d = cond18(q[1]); if (!d) return false; out.push({ k: 1, c: d }); }
    else return false;
  } else return false;
  (script.x11 ??= {}).cc29 = JSON.stringify(out);
  return true;
});
defineCastCopies((state, player, obj, copy) => {
  const s = scriptX29(obj, 'cc29');
  if (!s) return;
  for (const r of JSON.parse(String(s)) as CC[]) {
    if (r.c && !gate9Open(state, player, r.c, findPerm(state, obj.id) ?? { obj, controller: player })) continue;
    const grave = () => ((st11(state).log28 as { t: number; ev: { e: string; o?: number }[] } | undefined)?.t === state.turn ? new Set((st11(state).log28 as { ev: { e: string; f?: string; o?: number }[] }).ev.filter((e) => e.e === 'leave' && e.f === 'graveyard').map((e) => e.o)).size : 0);
    const n = r.k * (r.grave ? grave() : r.n ? evalCount(state, player, `c19:${r.n}`) : 1);
    if (n > 0) { copy(n, 'innesco al lancio'); log(state, `${obj.card.name}: ${n} ${n === 1 ? 'copia' : 'copie'}.`, player); }
  }
});
void normalizeText;
