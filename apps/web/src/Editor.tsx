import { useMemo, useState } from 'react';
import type { Card, CardIndex } from '@iac/cards';
import { arePartners, canBeCommander, canBeInCommandZone, canHavePartner, frontTypeLine, hasAnyType, maxCopies } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { addCard, exportDeckList, rename, setArt, setCommanders, setQty, validateDeck } from '@iac/deck';
import { ArtPicker } from './ArtPicker.tsx';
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
  index: CardIndex;
  onChange: (d: Deck) => void;
  onBack: () => void;
}

export function Editor({ deck, index, onChange, onBack }: Props) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [onlyIdentity, setOnlyIdentity] = useState(true);
  const [hover, setHover] = useState<Card>();
  const [copied, setCopied] = useState(false);
  /** Carta di cui si sta scegliendo l'illustrazione. */
  const [picking, setPicking] = useState<Card>();
  const artOf = (c: Card | undefined) => (c ? deck.art?.[c.name] : undefined);

  const artButton = (card: Card | undefined) =>
    card ? (
      <button
        className={`link art-btn ${artOf(card) ? 'chosen' : ''}`}
        title={artOf(card) ? 'Illustrazione scelta: cambiala' : 'Scegli l\'illustrazione'}
        onClick={() => setPicking(card)}
      >
        🖌
      </button>
    ) : null;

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
      </div>

      <div className="columns">
        <div className="col deck-col">
          <h3>Comandante</h3>
          {deck.commanders.length === 0 && <p className="muted">Cerca a destra e scegli il comandante.</p>}
          {deck.commanders.map((n) => (
            <div key={n} className="card-row commander" onMouseEnter={() => setHover(index.get(n))}>
              <span className="name">{n}</span>
              <ManaCost cost={index.get(n)?.manaCost ?? ''} />
              {artButton(index.get(n))}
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

          {grouped.map(({ group, entries }) => (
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
                  <ManaCost cost={e.card?.manaCost ?? ''} />
                  {artButton(e.card)}
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="col search-col">
          <div className="search-bar">
            <input
              autoFocus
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
          {hover && (deck.commanders.includes(hover.name) || qtyOf(hover.name) > 0) && (
            <button className="small art-change" onClick={() => setPicking(hover)}>🖌 Cambia illustrazione</button>
          )}
        </div>
      </div>
      {picking && (
        <ArtPicker
          card={picking}
          index={index}
          defaultImage={index.image(picking)}
          current={artOf(picking)}
          onPick={(id) => onChange(setArt(deck, picking.name, id))}
          onClose={() => setPicking(undefined)}
        />
      )}
    </section>
  );
}
