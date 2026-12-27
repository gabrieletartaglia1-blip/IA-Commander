import { useEffect } from 'react';
import type { Action, GameState, PlayerId } from '@iac/engine';
import { addRecord, loadStats, recordOf, saveStats } from './stats.ts';
import { useVolume } from './sound.ts';
import { useGameSounds } from './useGameSounds.ts';

/** Ciò che accompagna il tavolo: suoni, statistiche a fine partita e aiuti della prova da solo. */
export function TableExtras({ s, me, muted, fast, act, onRestart }: { s: GameState; me: PlayerId; muted: boolean; fast: boolean; act: (a: Action) => void; onRestart: () => void }) {
  useGameSounds(s, me, muted, fast);
  // La partita si conta una volta sola, appena il tuo risultato è deciso.
  const decided = !!s.recap && (s.step === 'gameOver' || s.players[me].lost);
  useEffect(() => {
    if (!decided) return;
    const r = recordOf(s, me);
    if (r) saveStats(addRecord(loadStats(), r));
  }, [decided, s, me]);

  if (!s.practice) return null;
  const free = s.waitingFor === me && !s.stack.length && s.step !== 'mulligan' && s.step !== 'discard' && s.step !== 'gameOver';
  return (
    <div className="practice-bar" role="toolbar" aria-label="Aiuti della prova">
      <b>Prova da solo</b>
      <span className="muted small">non conta nelle statistiche</span>
      <span className="row">
        <button className="small" disabled={!free} onClick={() => act({ type: 'practice', tool: 'draw' })}>Pesca una carta</button>
        <button className="small" disabled={!free} onClick={() => act({ type: 'practice', tool: 'untap' })}>STAPpa tutto</button>
        <button className="small" onClick={onRestart}>Ricomincia</button>
      </span>
      <span className="row">
        <span className="muted small">Aggiungi mana</span>
        {(['W', 'U', 'B', 'R', 'G', 'C'] as const).map((c) => (
          <button key={c} className={`pip pip-${c}`} disabled={!free} title={`Aggiungi {${c}} alla riserva`} onClick={() => act({ type: 'practice', tool: 'mana', color: c })}>{c}</button>
        ))}
      </span>
    </div>
  );
}

/** Il volume dei suoni, accanto al bottone che li spegne. */
export function VolumeSlider({ muted }: { muted: boolean }) {
  const [volume, setVolume] = useVolume();
  return <input className="volume" type="range" min={0} max={1} step={0.05} value={volume} disabled={muted} aria-label="Volume dei suoni" title={`Volume dei suoni: ${Math.round(volume * 100)}%`} onChange={(e) => setVolume(Number(e.target.value))} />;
}
