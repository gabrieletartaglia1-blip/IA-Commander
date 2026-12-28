import { useEffect, useRef, useState } from 'react';
import type { Card, CardIndex } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { deckSupport, PLAYTEST_DEFAULTS, randomDeck, setupFromDeck, stuckCards, wilson, type PlayerSetup, type PlaytestGame } from '@iac/engine';
import { studyAuto } from './study.ts';
import PlaytestWorker from './playtest.worker.ts?worker&inline';

const RANDOM = 'random';
const COUNTS = [5, 10, 25, 50];
const NAMES = ['Aurora', 'Brando', 'Cora'];
/** Quanto è durata in media una partita automatica su questo computer. */
const MS_KEY = 'iac.testMs';
const workersFor = (n: number) => Math.max(1, Math.min(3, n, (navigator.hardwareConcurrency || 2) - 1));
const pct = (x: number) => `${Math.round(x * 100)}%`;
const dec = (x: number) => x.toLocaleString('it-IT', { maximumFractionDigits: 1 });
function time(ms: number): string {
  const s = Math.max(5, Math.round(ms / 5000) * 5);
  return s < 90 ? `${s} secondi` : `${Math.round(s / 60)} minuti`;
}

/** Al worker non servono le stampe delle carte: si mandano senza, tenendo uguali le copie della stessa carta. */
function slim(s: PlayerSetup): PlayerSetup {
  const m = new Map<string, Card>();
  const f = (c: Card) => {
    let x = m.get(c.id);
    if (!x) {
      const { printings: _p, image: _i, ...rest } = c;
      m.set(c.id, (x = rest));
    }
    return x;
  };
  const { art: _a, ...rest } = s;
  return { ...rest, commanders: s.commanders.map(f), cards: s.cards.map(f) };
}

export function Playtest({ deck, decks, index }: { deck: Deck; decks: Deck[]; index: CardIndex }) {
  const [count, setCount] = useState(10);
  const [opps, setOpps] = useState([RANDOM, RANDOM, RANDOM]);
  const [games, setGames] = useState<PlaytestGame[]>([]);
  const [running, setRunning] = useState<{ total: number; since: number }>();
  const [failed, setFailed] = useState<string>();
  const run = useRef<{ stop: () => void } | undefined>(undefined);
  useEffect(() => () => run.current?.stop(), []);

  const legal = decks.filter((d) => d.commanders.length > 0);
  const mine = setupFromDeck(deck, index, 'Tu', false);
  const support = deckSupport(mine);
  const perGame = games.length ? games.reduce((n, g) => n + g.ms, 0) / games.length : Number(localStorage.getItem(MS_KEY)) || 10000;
  const left = running ? (perGame * (running.total - games.length)) / workersFor(running.total) : (perGame * count) / workersFor(count);

  const start = () => {
    const total = count;
    const base = Date.now() >>> 0;
    const results: PlaytestGame[] = [];
    let next = 0;
    let stopped = false;
    const workers: Worker[] = [];
    const stop = () => {
      stopped = true;
      workers.forEach((w) => w.terminate());
      if (results.length) localStorage.setItem(MS_KEY, String(Math.round(results.reduce((n, g) => n + g.ms, 0) / results.length)));
      setRunning(undefined);
    };
    run.current = { stop };
    setGames([]);
    setFailed(undefined);
    setRunning({ total, since: Date.now() });
    /** Prepara una partita un mazzo alla volta, così l'interfaccia non si ferma, e la dà al worker. */
    const feed = async (w: Worker) => {
      if (stopped || next >= total) return;
      const n = next++;
      const seed = base + n * 7919;
      const setups = [slim(mine)];
      for (const [i, id] of opps.entries()) {
        const d = legal.find((x) => x.id === id);
        setups.push(slim(d ? setupFromDeck(d, index, NAMES[i], false) : randomDeck(index, seed + (i + 1) * 104729, NAMES[i])));
        await new Promise((r) => setTimeout(r, 0));
        if (stopped) return;
      }
      w.postMessage({ setups, seed });
    };
    try {
      for (let i = 0; i < workersFor(total); i++) {
        const w = new PlaytestWorker();
        workers.push(w);
        w.onmessage = (e: MessageEvent<PlaytestGame>) => {
          if (stopped) return;
          results.push(e.data);
          if (e.data.end !== 'error') void studyAuto(deck.id, base + results.length, e.data.report);
          setGames([...results]);
          if (results.length >= total) stop();
          else void feed(w);
        };
        w.onerror = (e) => {
          setFailed(`Le partite automatiche si sono interrotte: ${e.message || 'il browser non ha avviato il processo'}.`);
          stop();
        };
        void feed(w);
      }
    } catch (e) {
      setFailed(`Non riesco ad avviare le partite automatiche: ${(e as Error).message}`);
      stop();
    }
  };

  return (
    <div className="col playtest">
      <h3>Prova contro l'IA</h3>
      <p className="muted small">L'IA gioca il tuo mazzo in partite intere a quattro, senza di te. Decide in fretta, quindi gioca un po' peggio che al tavolo. Queste partite non entrano nelle statistiche, ma aiutano i Consigli a conoscere il mazzo.</p>
      <div className="row playtest-opts">
        <label>Partite{' '}
          <select value={count} disabled={!!running} onChange={(e) => setCount(Number(e.target.value))}>{COUNTS.map((n) => <option key={n} value={n}>{n}</option>)}</select>
        </label>
        {opps.map((id, i) => (
          <label key={i}>Avversario {i + 1}{' '}
            <select value={id} disabled={!!running} onChange={(e) => setOpps((o) => o.map((x, j) => (j === i ? e.target.value : x)))}>
              <option value={RANDOM}>Casuale, ogni volta nuovo</option>
              {legal.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        ))}
        {running ? <button onClick={() => run.current?.stop()}>Ferma</button> : <button className="primary" disabled={!mine.commanders.length || mine.cards.length < 40} onClick={start}>Avvia</button>}
        <span className="muted small">{running ? (games.length ? `Mancano circa ${time(left)}.` : 'Preparo le prime partite…') : `Durata prevista: circa ${time(left)}.`}</span>
      </div>
      {(!mine.commanders.length || mine.cards.length < 40) && <p className="warn small">Serve un comandante e almeno 40 carte.</p>}
      {support.partial.length > 0 && (
        <details className="small muted"><summary>{support.partial.length === 1 ? 'Una carta del mazzo non è gestita' : `${support.partial.length} carte del mazzo non sono gestite`} del tutto dal motore: il risultato può essere più basso del vero.</summary>{support.partial.join(', ')}</details>
      )}
      {running && <div className="playtest-progress"><progress max={running.total} value={games.length} /> {games.length} di {running.total}</div>}
      {failed && <p className="warn">{failed}</p>}
      {games.length > 0 && <Results games={games} random={opps.every((x) => x === RANDOM)} done={!running} />}
    </div>
  );
}

function Results({ games, random, done }: { games: PlaytestGame[]; random: boolean; done: boolean }) {
  const errors = games.filter((g) => g.end === 'error').length;
  // Una partita fermata dal limite dice qualcosa solo se il mazzo era già stato eliminato.
  const counted = games.filter((g) => g.end === 'won' || (g.end === 'limit' && g.lost));
  const wins = counted.filter((g) => g.won).length;
  const undecided = games.length - errors - counted.length;
  const w = wilson(wins, counted.length);
  const whys = new Map<string, number>();
  for (const g of counted) if (!g.won) { const k = g.lost?.why || 'ha vinto un altro giocatore'; whys.set(k, (whys.get(k) ?? 0) + 1); }
  const stuck = stuckCards(games).slice(0, 8);
  const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
  const verdict = !done ? 'Il risultato si aggiorna a ogni partita.'
    : w.low > 0.25 ? `Il mazzo sembra più forte ${random ? 'dei mazzi casuali' : 'di questi avversari'}, almeno guidato dall'IA.`
    : w.high < 0.25 ? `Il mazzo sembra più debole ${random ? 'dei mazzi casuali' : 'di questi avversari'}, almeno guidato dall'IA.`
    : 'La differenza dal 25% può essere solo fortuna: per saperlo servono più partite.';
  return (
    <div className="playtest-results">
      <div className="stat-tiles">
        <div><span className="muted">Vittorie</span><b>{wins} su {counted.length}</b><span className="muted small">{counted.length ? pct(wins / counted.length) : '—'}</span></div>
        <div><span className="muted">Percentuale vera, probabilmente</span><b>{counted.length ? `${pct(w.low)} – ${pct(w.high)}` : '—'}</b><span className="muted small">alla pari sarebbe il 25%</span></div>
        <div><span className="muted">Durata media</span><b>{dec(mean(games.map((g) => g.turns)))} turni</b><span className="muted small">contando quelli di tutti · {dec(mean(games.map((g) => g.ms)) / 1000)} secondi a partita</span></div>
      </div>
      <p>{verdict}</p>
      {whys.size > 0 && <p className="small"><b>Come ha perso:</b> {[...whys].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`).join(', ')}.{' '}
        {counted.some((g) => g.lost) && `In media è uscito al turno ${dec(mean(counted.filter((g) => g.lost).map((g) => g.lost!.turn)))}.`}</p>}
      {undecided > 0 && <p className="small muted">{undecided === 1 ? 'Una partita è stata fermata' : `${undecided} partite sono state fermate`} dopo {PLAYTEST_DEFAULTS.maxTurns} turni o un minuto senza un risultato: non {undecided === 1 ? 'conta' : 'contano'}.</p>}
      {errors > 0 && <p className="small warn">{errors === 1 ? 'Una partita si è interrotta' : `${errors} partite si sono interrotte`} per un errore del motore e non {errors === 1 ? 'conta' : 'contano'}.</p>}
      {stuck.length > 0 && done && (
        <p className="small"><b>Restano spesso in mano:</b> {stuck.map((c) => `${c.name} (${c.stuck} volte su ${c.seen})`).join(', ')}. L'IA non le ha giocate per almeno quattro suoi turni; può dipendere anche da come gioca l'IA.</p>
      )}
    </div>
  );
}
