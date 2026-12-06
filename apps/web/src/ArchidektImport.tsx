import { useState } from 'react';
import type { CardIndex } from '@iac/cards';
import type { ArchidektDeckSummary, Deck } from '@iac/deck';
import { ARCHIDEKT_COMMANDER_FORMAT, archidektDeckId, deckFromList, newDeck } from '@iac/deck';
import { desktop } from './data.ts';

interface Props {
  decks: Deck[];
  index: CardIndex;
  onSave: (d: Deck) => void;
  onClose: () => void;
}

const USER_KEY = 'iac.archidekt.user';

/** Riscarica da Archidekt un mazzo importato e lo riallinea (nome, carte, comandanti, illustrazioni). */
export async function resyncArchidekt(deck: Deck, index: CardIndex): Promise<Deck> {
  const id = deck.source ? archidektDeckId(deck.source) : undefined;
  if (!desktop || id === undefined) throw new Error('Questo mazzo non viene da Archidekt.');
  const a = await desktop.archidektDeck(id);
  return deckFromList({ ...deck, name: a.name, art: undefined }, a.list, index);
}

export const isFromArchidekt = (d: Deck) => !!desktop && !!d.source && archidektDeckId(d.source) !== undefined;

const message = (e: unknown) => String(e instanceof Error ? e.message : e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

export { message as errorMessage };

/** Importa i mazzi pubblici di un profilo Archidekt (solo app desktop). */
export function ArchidektImport({ decks, index, onSave, onClose }: Props) {
  const [user, setUser] = useState(() => localStorage.getItem(USER_KEY) ?? '');
  const [list, setList] = useState<ArchidektDeckSummary[]>();
  const [onlyCommander, setOnlyCommander] = useState(true);
  const [chosen, setChosen] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<string[]>([]);

  if (!desktop) {
    return (
      <div className="import notice">
        L'import da Archidekt funziona solo nell'app desktop: il browser blocca le richieste verso il loro sito.
        <div className="row"><button onClick={onClose}>Chiudi</button></div>
      </div>
    );
  }

  const imported = (id: number) => decks.find((d) => d.source === `https://archidekt.com/decks/${id}`);

  const search = async () => {
    setError(undefined);
    setDone([]);
    setBusy('Cerco i mazzi…');
    try {
      const l = await desktop!.archidektDecks(user);
      localStorage.setItem(USER_KEY, user.trim());
      setList(l);
      setChosen(new Set());
    } catch (e) {
      setError(message(e));
      setList(undefined);
    } finally {
      setBusy(undefined);
    }
  };

  const shown = (list ?? []).filter((d) => !onlyCommander || d.format === ARCHIDEKT_COMMANDER_FORMAT);

  const toggle = (id: number) =>
    setChosen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const importChosen = async () => {
    setError(undefined);
    const ids = shown.filter((d) => chosen.has(d.id)).map((d) => d.id);
    const results: string[] = [];
    for (const [i, id] of ids.entries()) {
      setBusy(`Importo ${i + 1} di ${ids.length}…`);
      try {
        if (i) await new Promise((r) => setTimeout(r, 700));
        const a = await desktop!.archidektDeck(id);
        // Un mazzo già importato viene aggiornato, non duplicato.
        const prev = imported(id);
        const base = prev ? { ...prev, name: a.name } : { ...newDeck(a.name), source: a.url };
        const d = deckFromList(base, a.list, index);
        onSave(d);
        const unknown = [...d.commanders, ...d.cards.map((e) => e.name)].filter((n) => !index.get(n)).length;
        results.push(`${prev ? 'Aggiornato' : 'Importato'} "${a.name}"${unknown ? ` (${unknown} carte non riconosciute)` : ''}`);
      } catch (e) {
        results.push(`Errore su un mazzo: ${message(e)}`);
      }
    }
    setDone(results);
    setChosen(new Set());
    setBusy(undefined);
  };

  return (
    <div className="import archidekt">
      <div className="row">
        <input
          placeholder="Nome utente o link al profilo Archidekt"
          value={user}
          onChange={(e) => setUser(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && user.trim() && !busy && void search()}
        />
        <button className="primary" disabled={!user.trim() || !!busy} onClick={search}>Cerca mazzi</button>
        <button onClick={onClose}>Chiudi</button>
      </div>
      {busy && <p className="muted">{busy}</p>}
      {error && <p className="warn">{error}</p>}
      {done.length > 0 && <ul className="notice">{done.map((r, i) => <li key={i}>{r}</li>)}</ul>}
      {list && (
        <>
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={onlyCommander} onChange={(e) => setOnlyCommander(e.target.checked)} /> Solo mazzi Commander
            </label>
            <span className="muted">{shown.length === 1 ? '1 mazzo pubblico' : `${shown.length} mazzi pubblici`}</span>
            <button className="link" onClick={() => setChosen(new Set(shown.map((d) => d.id)))}>Seleziona tutti</button>
          </div>
          <ul className="archidekt-list">
            {shown.map((d) => (
              <li key={d.id}>
                <label className="card-row">
                  <input type="checkbox" checked={chosen.has(d.id)} onChange={() => toggle(d.id)} />
                  <span className="name">{d.name}</span>
                  {imported(d.id) && <em className="muted">già importato</em>}
                  <span className="muted">{d.size} carte</span>
                  <span className="muted">{d.updatedAt && new Date(d.updatedAt).toLocaleDateString('it-IT')}</span>
                </label>
              </li>
            ))}
            {shown.length === 0 && <li className="muted">Nessun mazzo pubblico{onlyCommander ? ' Commander' : ''}.</li>}
          </ul>
          <div className="row">
            <button className="primary" disabled={!chosen.size || !!busy} onClick={importChosen}>
              Importa {chosen.size || ''} {chosen.size === 1 ? 'mazzo' : 'mazzi'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
