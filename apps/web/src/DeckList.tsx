import { useState } from 'react';
import type { CardIndex } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { deckFromList, newDeck, parseDeckList, validateDeck } from '@iac/deck';
import { ArchidektImport, errorMessage, isFromArchidekt, resyncArchidekt } from './ArchidektImport.tsx';
import { Identity } from './Mana.tsx';
import { deckMatches } from './Play.tsx';

interface Props {
  decks: Deck[];
  index: CardIndex;
  onOpen: (d: Deck) => void;
  onSave: (d: Deck) => void;
  onRemove: (id: string) => void;
}

export function DeckList({ decks, index, onOpen, onSave, onRemove }: Props) {
  const [importing, setImporting] = useState(false);
  const [query, setQuery] = useState('');
  const [archidekt, setArchidekt] = useState(false);
  const [syncing, setSyncing] = useState<Set<string>>(new Set());
  const fromArchidekt = decks.filter(isFromArchidekt);

  /** Riallinea con Archidekt i mazzi indicati, uno alla volta. */
  const resync = async (list: Deck[]) => {
    setSyncing(new Set(list.map((d) => d.id)));
    const msgs: string[] = [];
    for (const [i, d] of list.entries()) {
      try {
        if (i) await new Promise((r) => setTimeout(r, 700));
        onSave(await resyncArchidekt(d, index));
        msgs.push(`Aggiornato "${d.name}" da Archidekt.`);
      } catch (e) {
        msgs.push(`"${d.name}": ${errorMessage(e)}`);
      }
      setSyncing((s) => new Set([...s].filter((x) => x !== d.id)));
    }
    setErrors(msgs);
  };
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  const create = () => {
    const d = newDeck(`Nuovo mazzo ${decks.length + 1}`);
    onSave(d);
    onOpen(d);
  };

  const doImport = () => {
    const p = parseDeckList(text);
    const d = deckFromList(newDeck(name.trim() || 'Mazzo importato'), p, index);
    onSave(d);
    setImporting(false);
    setText('');
    setName('');
    // Se qualche riga non è stata letta resto sulla lista e lo dico; altrimenti apro il mazzo.
    if (p.errors.length) setErrors(p.errors.map((l) => `Riga non letta: ${l}`));
    else onOpen(d);
  };

  return (
    <section className="decks">
      <div className="toolbar">
        <h2>I tuoi mazzi</h2>
        <button className="primary" onClick={create}>+ Nuovo mazzo</button>
        <button onClick={() => setImporting((v) => !v)}>Importa lista</button>
        <button onClick={() => setArchidekt((v) => !v)}>Importa da Archidekt</button>
        {decks.length > 3 && <input className="deck-search" type="search" placeholder="🔍 Cerca per nome o comandante" value={query} onChange={(e) => setQuery(e.target.value)} />}
        {fromArchidekt.length > 0 && (
          <button disabled={syncing.size > 0} onClick={() => void resync(fromArchidekt)}>
            {syncing.size ? `Aggiorno… (${syncing.size})` : `↻ Aggiorna da Archidekt (${fromArchidekt.length})`}
          </button>
        )}
      </div>
      {archidekt && <ArchidektImport decks={decks} index={index} onSave={onSave} onClose={() => setArchidekt(false)} />}
      {errors.length > 0 && (
        <ul className="notice" title="Clic per chiudere" onClick={() => setErrors([])}>
          {errors.map((e, i) => <li key={i}>{e}</li>)}
        </ul>
      )}
      {importing && (
        <div className="import">
          <input placeholder="Nome del mazzo" value={name} onChange={(e) => setName(e.target.value)} />
          <textarea
            rows={12}
            placeholder={'Commander\n1 Tatyova, Benthic Druid\n\nDeck\n1 Sol Ring\n35 Forest\n…'}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="row">
            <button className="primary" disabled={!text.trim()} onClick={doImport}>Importa</button>
            <button onClick={() => setImporting(false)}>Annulla</button>
          </div>
        </div>
      )}
      {decks.length === 0 && !importing && <p className="muted">Nessun mazzo ancora. Creane uno o importa una lista.</p>}
      <ul className="deck-grid">
        {decks.filter((d) => deckMatches(d, query)).map((d) => {
          const v = validateDeck(d, index);
          const arts = d.commanders.map((n) => commanderArt(index, d, n)).filter((x): x is string => !!x);
          const bg = arts.length > 1 ? `linear-gradient(90deg, transparent 49.5%, #0008 50%, transparent 50.5%), url("${arts[0]}") left center / 50% auto no-repeat, url("${arts[1]}") right center / 50% auto no-repeat` : arts.length ? `url("${arts[0]}") center 25% / cover no-repeat` : undefined;
          return (
            <li key={d.id} className={`deck-tile${bg ? ' has-art' : ''}`} onClick={() => onOpen(d)}>
              {bg && <div className="deck-art" style={{ background: bg }} />}
              <div className="deck-name">{d.name}</div>
              <div className="muted">{d.commanders.join(' + ') || 'Senza comandante'}</div>
              <div className="row">
                <Identity colors={v.identity} />
                <span className={v.legal ? 'ok' : 'warn'}>{v.legal ? 'Legale' : `${v.size}/100 · ${v.issues.length} ${v.issues.length === 1 ? 'problema' : 'problemi'}`}</span>
              </div>
              {isFromArchidekt(d) && (
                <button
                  className="link"
                  title="Riscarica il mazzo da Archidekt"
                  disabled={syncing.has(d.id)}
                  onClick={(e) => {
                    e.stopPropagation();
                    void resync([d]);
                  }}
                >
                  {syncing.has(d.id) ? 'Aggiorno…' : '↻ Archidekt'}
                </button>
              )}
              <button
                className="link danger"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`Eliminare "${d.name}"?`)) onRemove(d.id);
                }}
              >
                Elimina
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Illustrazione ritagliata del comandante (stampa scelta nel mazzo, se c'è) per lo sfondo della tessera. */
function commanderArt(index: CardIndex, d: Deck, name: string): string | undefined {
  const card = index.get(name);
  const img = card && index.image(card, d.art?.[name]);
  if (!img) return undefined;
  return /scryfall/.test(img) ? img.replace(/\/(normal|large|small|png|border_crop)\//, '/art_crop/').replace(/\.png(\?|$)/, '.jpg$1') : img;
}
