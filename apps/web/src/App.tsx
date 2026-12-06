import { useState } from 'react';
import { DeckList } from './DeckList.tsx';
import { Editor } from './Editor.tsx';
import { desktop, useCardData, useDecks } from './data.ts';

export function App() {
  const { data, error, loading, progress, reload } = useCardData();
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
        <button onClick={reload} disabled={loading}>{loading ? 'Aggiorno…' : 'Aggiorna carte'}</button>
      </header>
      {progress && (
        <div className="notice progress">
          {progress.phase === 'meta' ? 'Contatto Scryfall…' : `Scarico le carte da Scryfall: ${(progress.loaded / 1e6).toFixed(0)}${progress.total ? ` di ${(progress.total / 1e6).toFixed(0)}` : ''} MB`}
          {progress.total ? <progress max={progress.total} value={progress.loaded} /> : <progress />}
          {!data && <div className="muted">È il primo avvio: serve qualche minuto, poi le carte restano sul computer.</div>}
        </div>
      )}
      {data?.sample && !progress && (
        <p className="notice">
          Stai usando un piccolo pool di carte di esempio.{' '}
          {desktop ? 'Premi "Aggiorna carte" per scaricare tutte le carte uscite.' : <>Per avere tutte le carte uscite esegui <code>npm run sync-cards</code>.</>}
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
