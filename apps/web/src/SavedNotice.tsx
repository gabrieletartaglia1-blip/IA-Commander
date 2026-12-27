import { useEffect, useState } from 'react';
import type { CardIndex } from '@iac/cards';
import { deleteSave, loadGame, savedInfo, type SavedGame, type SavedInfo } from './savegame.ts';

/** "Partita in sospeso": la riprende o la elimina. Non si vede se non c'è niente da riprendere. */
export function SavedNotice({ index, note, onResume }: { index: CardIndex; /** Una frase in più. */ note?: string; onResume: (g: SavedGame) => void }) {
  const [info, setInfo] = useState<SavedInfo>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let on = true;
    void savedInfo().then((i) => on && setInfo(i));
    return () => { on = false; };
  }, []);
  if (!info) return null;
  const foes = info.foes.length > 1 ? `${info.foes.slice(0, -1).join(', ')} e ${info.foes.at(-1)}` : info.foes[0] ?? '';
  const resume = async () => {
    setBusy(true);
    setError(undefined);
    try {
      onResume(await loadGame(index));
    } catch (e) {
      setError(`Non riesco a riaprire la partita: ${(e as Error).message} Puoi solo eliminarla.`);
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!confirm('Eliminare la partita in sospeso? Non si potrà più riprendere.')) return;
    await deleteSave();
    setInfo(undefined);
  };
  return (
    <div className="notice update saved-game" role="status">
      <span>
        <b>Partita in sospeso</b>: turno {info.turn}, {info.mine} contro {foes}.
        {note && <span className="muted"> {note}</span>}
        {error && <span className="warn"> {error}</span>}
      </span>
      <span className="row">
        <button className="primary" disabled={busy} onClick={() => void resume()}>Riprendi</button>
        <button onClick={() => void remove()}>Elimina</button>
      </span>
    </div>
  );
}
