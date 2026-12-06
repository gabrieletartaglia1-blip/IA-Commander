import { useState } from 'react';
import { DeckList } from './DeckList.tsx';
import { Editor } from './Editor.tsx';
import { useCardData, useDecks } from './data.ts';

export function App() {
  const { data, error, loading, reload } = useCardData();
  const { decks, save, remove } = useDecks();
  const [openId, setOpenId] = useState<string>();
  const open = decks.find((d) => d.id === openId);

  return (
    <div className="app">
      <header>
        <h1>IA Commander</h1>
        {data && (
          <span className="muted db-info">
            {data.index.size.toLocaleString('it-IT')} carte valide al {new Date(data.index.db.asOf).toLocaleDateString('it-IT')}
            {data.sample && ' · pool di esempio'}
          </span>
        )}
        <button onClick={reload} disabled={loading}>{loading ? 'Carico…' : 'Aggiorna carte'}</button>
      </header>
      {data?.sample && (
        <p className="notice">
          Stai usando un piccolo pool di carte di esempio. Per avere tutte le carte uscite esegui <code>npm run sync-cards</code>.
        </p>
      )}
      {error && <p className="notice warn">{error}</p>}
      {data && !open && <DeckList decks={decks} index={data.index} onOpen={(d) => setOpenId(d.id)} onSave={save} onRemove={remove} />}
      {data && open && <Editor deck={open} index={data.index} onChange={save} onBack={() => setOpenId(undefined)} />}
      <footer className="muted">
        Dati delle carte da <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>. IA Commander è un progetto non ufficiale e gratuito,
        non affiliato a Wizards of the Coast. Magic: The Gathering è un marchio di Wizards of the Coast LLC.
      </footer>
    </div>
  );
}
