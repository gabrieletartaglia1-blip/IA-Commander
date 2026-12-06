import { useState } from 'react';
import type { CardIndex } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { deckFromList, newDeck, parseDeckList, validateDeck } from '@iac/deck';
import { ArchidektImport } from './ArchidektImport.tsx';
import { Identity } from './Mana.tsx';

interface Props {
  decks: Deck[];
  index: CardIndex;
  onOpen: (d: Deck) => void;
  onSave: (d: Deck) => void;
  onRemove: (id: string) => void;
}

export function DeckList({ decks, index, onOpen, onSave, onRemove }: Props) {
  const [importing, setImporting] = useState(false);
  const [archidekt, setArchidekt] = useState(false);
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
      </div>
      {archidekt && <ArchidektImport decks={decks} index={index} onSave={onSave} onClose={() => setArchidekt(false)} />}
      {errors.length > 0 && (
        <ul className="notice" onClick={() => setErrors([])}>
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
        {decks.map((d) => {
          const v = validateDeck(d, index);
          return (
            <li key={d.id} className="deck-tile" onClick={() => onOpen(d)}>
              <div className="deck-name">{d.name}</div>
              <div className="muted">{d.commanders.join(' + ') || 'Senza comandante'}</div>
              <div className="row">
                <Identity colors={v.identity} />
                <span className={v.legal ? 'ok' : 'warn'}>{v.legal ? 'Legale' : `${v.size}/100 · ${v.issues.length} ${v.issues.length === 1 ? 'problema' : 'problemi'}`}</span>
              </div>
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
