import { useEffect, useState } from 'react';
import type { CardIndex } from '@iac/cards';
import { wilson } from '@iac/engine';
import { Replay } from './Replay.tsx';
import { MAX_REPLAYS, pruneReplays, replayIds } from './replays.ts';
import { savedInfo } from './savegame.ts';
import { byDeck, FEW_GAMES, loadStats, saveStats, summary, type GameRecord, type Summary } from './stats.ts';

export const LEVEL_IT = { facile: 'Facile', normale: 'Normale', difficile: 'Difficile' } as const;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const dec = (x: number) => x.toLocaleString('it-IT', { maximumFractionDigits: 1 });

/** La percentuale di vittorie, o un avviso se le partite sono troppo poche. */
function WinRate({ s }: { s: Summary }) {
  if (!s.games) return <>—</>;
  const w = wilson(s.wins, s.games);
  return s.games < FEW_GAMES ? (
    <>{pct(s.wins / s.games)} <span className="muted small">poche partite per giudicare</span></>
  ) : (
    <>{pct(s.wins / s.games)} <span className="muted small">probabilmente fra {pct(w.low)} e {pct(w.high)}</span></>
  );
}

export function Stats({ index, onBack }: { index: CardIndex; onBack: () => void }) {
  const [list, setList] = useState<GameRecord[]>(loadStats);
  const [recent, setRecent] = useState(20);
  /** Le partite di cui c'è il replay, e quella che si sta rivedendo. */
  const [replays, setReplays] = useState<Set<string>>(new Set());
  const [watching, setWatching] = useState<GameRecord>();
  const change = (l: GameRecord[]) => {
    saveStats(l);
    setList(l);
  };
  // I replay seguono le partite dell'elenco: quelle cancellate perdono anche il loro.
  useEffect(() => {
    let on = true;
    void (async () => {
      await pruneReplays(list.map((x) => x.id), (await savedInfo())?.id);
      const ids = await replayIds();
      if (on) setReplays(ids);
    })();
    return () => { on = false; };
  }, [list]);
  const all = summary(list);
  const levels = (['facile', 'normale', 'difficile'] as const).map((level) => ({ level, sum: summary(list.filter((x) => x.level === level)) })).filter((x) => x.sum.games);
  if (watching) return <Replay id={watching.id} index={index} onExit={() => setWatching(undefined)} />;
  return (
    <section className="stats">
      <div className="toolbar">
        <button onClick={onBack}>← Mazzi</button>
        <h2>Statistiche</h2>
        {list.length > 0 && <button className="danger" onClick={() => confirm('Cancellare tutte le statistiche e i replay? Non si possono recuperare.') && change([])}>Cancella tutto</button>}
      </div>
      {!list.length ? (
        <p className="muted">Ancora nessuna partita finita. Contano le partite vere, vinte o perse; le prove da solo, le partite automatiche e quelle abbandonate no.</p>
      ) : (
        <>
          <div className="stat-tiles">
            <div className="col"><span className="muted">Partite</span><b>{all.games}</b></div>
            <div className="col"><span className="muted">Vittorie</span><b>{all.wins}</b></div>
            <div className="col"><span className="muted">Percentuale</span><b>{pct(all.wins / all.games)}</b>
              <span className="muted small">{all.games < FEW_GAMES ? 'Ancora poche partite per giudicare.' : 'In quattro giocatori alla pari sarebbe il 25%.'}</span></div>
            <div className="col"><span className="muted">Durata media</span><b>{dec(all.turns)}</b><span className="muted small">turni, contando quelli di tutti</span></div>
          </div>
          <div className="col">
            <h3>Per mazzo</h3>
            <table className="plain-table">
              <thead><tr><th>Mazzo</th><th className="n">Partite</th><th className="n">Vittorie</th><th>Percentuale</th><th className="n">Turni in media</th><th /></tr></thead>
              <tbody>
                {byDeck(list).map((d) => (
                  <tr key={d.key}>
                    <td>{d.name}{d.commanders.length > 0 && <div className="muted small">{d.commanders.join(' + ')}</div>}</td>
                    <td className="n">{d.sum.games}</td><td className="n">{d.sum.wins}</td><td><WinRate s={d.sum} /></td><td className="n">{dec(d.sum.turns)}</td>
                    <td className="n"><button className="link danger" onClick={() => confirm(`Cancellare le partite di "${d.name}"?`) && change(list.filter((x) => (x.deck?.id ?? 'random') !== d.key))}>Cancella</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {levels.length > 1 && <p className="muted small">Per difficoltà: {levels.map((x) => `${LEVEL_IT[x.level]} ${x.sum.wins} su ${x.sum.games}`).join(' · ')}.</p>}
          </div>
          <div className="col">
            <h3>Ultime partite</h3>
            <table className="plain-table">
              <thead><tr><th>Data</th><th>Esito</th><th>Mazzo</th><th>Avversari</th><th>Difficoltà</th><th className="n">Turno</th><th>Replay</th><th /></tr></thead>
              <tbody>
                {[...list].reverse().slice(0, recent).map((r) => (
                  <tr key={r.id}>
                    <td>{new Date(r.date).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td className={r.won ? 'ok' : ''}>{r.won ? 'Vinta' : 'Persa'}</td>
                    <td>{r.deck?.name ?? 'Mazzo casuale'}<div className="muted small">{r.commanders.join(' + ')}</div></td>
                    <td className="small">{r.opponents.map((o) => o.join(' + ')).join(' · ')}</td>
                    <td>{LEVEL_IT[r.level] ?? r.level}</td>
                    <td className="n">{r.turns}</td>
                    <td>{replays.has(r.id) ? <button className="small" title="Rivedi questa partita mossa per mossa" onClick={() => setWatching(r)}>▶ Rivedi</button> : <span className="muted" title="Il replay di questa partita non c'è">—</span>}</td>
                    <td className="n"><button className="link danger" title="Cancella questa partita" onClick={() => change(list.filter((x) => x.id !== r.id))}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {list.length > recent && <button onClick={() => setRecent(recent + 50)}>Mostra altre partite</button>}
          </div>
          <p className="muted small">Contano le partite finite o in cui sei stato eliminato. Le prove da solo, le partite automatiche e quelle abbandonate non contano. Il replay c'è per le partite giocate dalla versione 1.2.0 in poi, e si tengono gli ultimi {MAX_REPLAYS}. I dati restano su questo computer.</p>
        </>
      )}
    </section>
  );
}
