import { isTouch } from './touch.ts';
import { useMemo, useState } from 'react';
import type { Card, CardIndex } from '@iac/cards';
import { arePartners, canBeCommander, canBeInCommandZone, canHavePartner, frontTypeLine, hasAnyType, maxCopies, normalizeName } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { addCard, exportDeckList, rename, setCommanders, setQty, validateDeck } from '@iac/deck';
import { DeckAnalysisPanel } from './DeckAnalysis.tsx';
import { Advice } from './Advice.tsx';
import { Playtest } from './Playtest.tsx';
import { TokenDialog, TokenGrid, tokenNames, tokensMadeBy } from './tokens.tsx';
import { CardPreview, Identity, ManaCost } from './Mana.tsx';

const GROUPS = ['Creature', 'Planeswalker', 'Battle', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Land'] as const;
const GROUP_IT: Record<string, string> = {
  Creature: 'Creature', Planeswalker: 'Planeswalker', Battle: 'Battaglie', Instant: 'Istantanei', Sorcery: 'Stregonerie',
  Artifact: 'Artefatti', Enchantment: 'Incantesimi', Land: 'Terre', Other: 'Altro', Unknown: 'Non trovate',
};

function groupOf(c: Card | undefined): string {
  if (!c) return 'Unknown';
  const t = frontTypeLine(c);
  // Una terra-creatura conta come terra; un artefatto-creatura come creatura.
  if (/\bLand\b/.test(t)) return 'Land';
  return GROUPS.find((g) => new RegExp(`\\b${g}\\b`).test(t)) ?? 'Other';
}

interface Props {
  deck: Deck;
  /** Tutti i mazzi salvati: possono fare da avversari nelle prove. */
  decks: Deck[];
  onPractice: () => void;
  index: CardIndex;
  onChange: (d: Deck) => void;
  onBack: () => void;
}

export function Editor({ deck, decks, onPractice, index, onChange, onBack }: Props) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [onlyIdentity, setOnlyIdentity] = useState(true);
  /** Cerca tra le carte già nel mazzo. */
  const [mine, setMine] = useState('');
  const [hover, setHover] = useState<Card>();
  const [panel, setPanel] = useState<'analysis' | 'test' | 'advice'>();
  const [copied, setCopied] = useState(false);
  /** La carta di cui sono aperte le pedine. */
  const [tokensOf, setTokensOf] = useState<Card>();
  const deckTokens = useMemo(() => tokensMadeBy([...deck.commanders, ...deck.cards.map((e) => e.name)], index), [deck.commanders, deck.cards, index]);
  const tokenChip = (c: Card | undefined) => c?.tokens && (
    <button className="token-chip" title={`Crea: ${tokenNames(c.tokens)}`} aria-label={`Pedine create da ${c.name}`} onClick={() => setTokensOf(c)}>
      {c.tokens.length === 1 ? 'pedina' : `${c.tokens.length} pedine`}
    </button>
  );
  /** Stampa indicata nella lista importata, se c'è. L'immagine si cambia dal menù Immagini. */
  const artOf = (c: Card | undefined) => (c ? deck.art?.[c.name] : undefined);

  const v = useMemo(() => validateDeck(deck, index), [deck, index]);
  const cmdCards = deck.commanders.map((n) => index.get(n)).filter((c): c is Card => !!c);
  const choosingCommander = cmdCards.length === 0;
  const canAddPartner = cmdCards.length === 1 && canHavePartner(cmdCards[0]);

  const results = useMemo(() => {
    if (choosingCommander) return index.search({ text: query, type: type || undefined, limit: 60 }, canBeCommander);
    // Dentro l'identità, o ammessa da un Rulebreaker del comandante.
    const fits = (c: Card) => {
      const outside = c.colorIdentity.filter((col) => !v.identity.includes(col));
      return !outside.length || v.rules.allowsOffIdentity(c) || (outside.length === 1 && hasAnyType(c, v.rules.extraColorTypes));
    };
    return index.search({ text: query, type: type || undefined, limit: 60 }, onlyIdentity ? fits : undefined);
  }, [index, query, type, onlyIdentity, v.identity, v.rules, choosingCommander]);

  // I possibili secondi comandanti, anche di altri colori: allargano l'identità del mazzo.
  const partnerResults = useMemo(() => {
    if (!canAddPartner) return [];
    const first = cmdCards[0];
    return index.search({ text: query, limit: 12 }, (c) => canBeInCommandZone(c) && arePartners(first, c));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, query, canAddPartner, deck.commanders.join('|')]);

  const qtyOf = (name: string) => deck.cards.find((e) => e.name === name)?.qty ?? 0;
  const issuesFor = (name: string) => v.issues.filter((i) => i.card === name);

  const words = normalizeName(mine).split(' ').filter(Boolean);
  const matches = (name: string, card: Card | undefined) => {
    const text = normalizeName([name, card?.typeLine, card?.oracleText, ...(card?.faces ?? []).flatMap((f) => [f.typeLine, f.oracleText]), GROUP_IT[groupOf(card)]].filter(Boolean).join(' '));
    return words.every((w) => text.includes(w));
  };
  const grouped = useMemo(() => {
    const m = new Map<string, { name: string; qty: number; card?: Card }[]>();
    for (const e of deck.cards) {
      const card = index.get(e.name);
      const g = groupOf(card);
      if (!m.has(g)) m.set(g, []);
      m.get(g)!.push({ ...e, card });
    }
    for (const list of m.values()) list.sort((a, b) => (a.card?.cmc ?? 0) - (b.card?.cmc ?? 0) || a.name.localeCompare(b.name));
    return [...GROUPS, 'Other', 'Unknown'].filter((g) => m.has(g)).map((g) => ({ group: g, entries: m.get(g)! }));
  }, [deck.cards, index]);

  const shown = grouped.map((g) => ({ ...g, entries: g.entries.filter((e) => matches(e.name, e.card)) })).filter((g) => g.entries.length);
  const found = shown.reduce((n, g) => n + g.entries.reduce((k, e) => k + e.qty, 0), 0);

  const copy = async () => {
    await navigator.clipboard?.writeText(exportDeckList(deck, index));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className="editor">
      <div className="toolbar">
        <button onClick={onBack}>← Mazzi</button>
        <input className="deck-title" value={deck.name} onChange={(e) => onChange(rename(deck, e.target.value))} />
        <Identity colors={v.identity} />
        <span className={v.legal ? 'ok' : 'warn'}>{v.size}/100{v.rules.noMaxSize && '+'}</span>
        <button onClick={copy}>{copied ? 'Copiata!' : 'Copia lista'}</button>
        <button aria-expanded={panel === 'analysis'} onClick={() => setPanel(panel === 'analysis' ? undefined : 'analysis')}>Analisi</button>
        <button aria-expanded={panel === 'test'} onClick={() => setPanel(panel === 'test' ? undefined : 'test')}>Prova contro l'IA</button>
        <button aria-expanded={panel === 'advice'} onClick={() => setPanel(panel === 'advice' ? undefined : 'advice')}>Consigli <span className="beta">beta</span></button>
        <button disabled={!cmdCards.length || !deck.cards.length} title="Gioca il mazzo contro un avversario che non fa niente" onClick={onPractice}>Prova da solo</button>
      </div>
      {panel === 'analysis' && <DeckAnalysisPanel deck={deck} index={index} />}
      {panel === 'test' && <Playtest key={deck.id} deck={deck} decks={decks} index={index} />}
      {panel === 'advice' && <Advice key={deck.id} deck={deck} index={index} onChange={onChange} onHover={setHover} />}

      <div className="columns">
        <div className="col deck-col">
          {deck.cards.length > 0 && (
            <div className="deck-search">
              <input type="search" aria-label="Cerca nel mazzo" placeholder="Cerca nel mazzo per nome, tipo o testo…" value={mine} onChange={(e) => setMine(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setMine(''); }} />
              {words.length > 0 && <span className="muted small" role="status">{found === 1 ? '1 carta' : `${found} carte`}</span>}
            </div>
          )}
          <h3>Comandante</h3>
          {deck.commanders.length === 0 && <p className="muted">Cerca una carta fra i risultati e scegli il comandante.</p>}
          {deck.commanders.map((n) => (
            <div key={n} className="card-row commander" onMouseEnter={() => setHover(index.get(n))}>
              <span className="name">{n}</span>
              {tokenChip(index.get(n))}
              <ManaCost cost={index.get(n)?.manaCost ?? ''} />
              <button className="link" title="Togli comandante" onClick={() => onChange(setCommanders(deck, deck.commanders.filter((x) => x !== n)))}>✕</button>
            </div>
          ))}

          {v.rules.rulebreakers.map((t) => <p key={t} className="muted rulebreaker">{t}</p>)}
          {v.issues.length > 0 && (
            <details className="issues" open={v.issues.length <= 6}>
              <summary>{v.issues.length === 1 ? '1 problema' : `${v.issues.length} problemi`} di legalità</summary>
              <ul>{v.issues.map((i, k) => <li key={k}>{i.message}</li>)}</ul>
            </details>
          )}
          {v.legal && <p className="ok">Mazzo legale per Commander.</p>}

          {shown.map(({ group, entries }) => (
            <div key={group} className="group">
              <h4>{GROUP_IT[group] ?? group} ({entries.reduce((s, e) => s + e.qty, 0)})</h4>
              {entries.map((e) => (
                <div
                  key={e.name}
                  className={`card-row ${issuesFor(e.name).length ? 'bad' : ''}`}
                  title={issuesFor(e.name).map((i) => i.message).join('\n')}
                  onMouseEnter={() => setHover(e.card)}
                >
                  <span className="qty">
                    <button className="link" onClick={() => onChange(setQty(deck, e.name, e.qty - 1))}>−</button>
                    {e.card && maxCopies(e.card) > 1 ? (
                      <input
                        className="qty-input"
                        type="number"
                        min={0}
                        value={e.qty}
                        onChange={(ev) => onChange(setQty(deck, e.name, Math.max(0, Number(ev.target.value) || 0)))}
                      />
                    ) : (
                      e.qty
                    )}
                    {e.card && maxCopies(e.card) > 1 && <button className="link" onClick={() => onChange(setQty(deck, e.name, e.qty + 1))}>+</button>}
                  </span>
                  <span className="name">{e.name}</span>
                  {tokenChip(e.card)}
                  <ManaCost cost={e.card?.manaCost ?? ''} />
                </div>
              ))}
            </div>
          ))}

          {deckTokens.length > 0 && (
            <details className="deck-tokens" open>
              <summary>Pedine che può creare ({deckTokens.length})</summary>
              <TokenGrid tokens={deckTokens} index={index} />
            </details>
          )}
          {!index.knowsCardTokens && deck.cards.length > 0 && <p className="muted small">Per vedere le pedine create dal mazzo premi "Aggiorna carte".</p>}
        </div>

        <div className="col search-col">
          <div className="search-bar">
            <input
              autoFocus={!isTouch()} /* sul telefono coprirebbe tutto con la tastiera */
              placeholder={choosingCommander ? 'Cerca un comandante…' : 'Cerca per nome o testo…'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Tutti i tipi</option>
              {GROUPS.map((g) => <option key={g} value={g}>{GROUP_IT[g]}</option>)}
              <option value="Legendary">Leggendarie</option>
            </select>
            {!choosingCommander && (
              <label className="check">
                <input type="checkbox" checked={onlyIdentity} onChange={(e) => setOnlyIdentity(e.target.checked)} /> Solo colori del comandante
              </label>
            )}
          </div>
          {partnerResults.length > 0 && (
            <>
              <h4 className="section-title">Secondo comandante</h4>
              <ul className="results partners">
                {partnerResults.map((c) => (
                  <li key={c.id} className="card-row" onMouseEnter={() => setHover(c)}>
                    <span className="name">{c.name}</span>
                    <Identity colors={c.colorIdentity} />
                    <button className="primary small" onClick={() => { onChange(setCommanders(deck, [...deck.commanders, c.name])); setQuery(''); }}>2° comandante</button>
                  </li>
                ))}
              </ul>
              <h4 className="section-title">Carte</h4>
            </>
          )}
          <ul className="results">
            {results.map((c) => {
              const inDeck = qtyOf(c.name);
              const full = inDeck >= maxCopies(c) || deck.commanders.includes(c.name);
              return (
                <li key={c.id} className="card-row" onMouseEnter={() => setHover(c)}>
                  <span className="name">
                    {c.name}
                    {c.legality === 'banned' && <em className="warn"> bandita</em>}
                  </span>
                  <ManaCost cost={c.manaCost} />
                  {choosingCommander ? (
                    <button className="primary small" onClick={() => { onChange(setCommanders(deck, [c.name])); setQuery(''); }}>Comandante</button>
                  ) : (
                    <button className="small" disabled={full} onClick={() => onChange(addCard(deck, c.name))}>
                      {inDeck ? `+ (${inDeck})` : '+'}
                    </button>
                  )}
                </li>
              );
            })}
            {results.length === 0 && <li className="muted">Nessuna carta trovata.</li>}
          </ul>
        </div>

        <div className="col preview-col">
          <CardPreview card={hover} image={hover && index.image(hover, artOf(hover))} />
          {hover?.tokens && (
            <div className="preview-tokens">
              <h4>{hover.tokens.length === 1 ? 'Crea questa pedina' : `Crea ${hover.tokens.length} pedine`}</h4>
              <TokenGrid tokens={hover.tokens.map((key) => ({ key }))} index={index} />
            </div>
          )}
        </div>
      </div>
      {tokensOf?.tokens && <TokenDialog card={tokensOf.name} tokens={tokensOf.tokens} index={index} onClose={() => setTokensOf(undefined)} />}
    </section>
  );
}
