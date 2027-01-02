import { useEffect, useMemo, useRef, useState } from 'react';
import type { CardIndex } from '@iac/cards';
import { commanderTax, findPerm, viewReplay, type CardObject, type GameState, type Permanent, type PlayerId } from '@iac/engine';
import { soundsBetween, soundSnapshot } from './game-sounds.ts';
import { CardPreview, ManaCost } from './Mana.tsx';
import { LogCards } from './log-cards.ts';
import { LogText } from './LogText.tsx';
import { counterList, HoverCtx, imageOf, ME, PhaseBar, PlayerArea, SEATS, shortType, StackPanel, stepLabel, TargetArrows, useCardIndex, type Seat } from './Play.tsx';
import { Recap } from './Recap.tsx';
import { loadReplay } from './replays.ts';
import { useTouchTable } from './touch.ts';
import { useMuted } from './sound.ts';
import { VolumeSlider } from './TableExtras.tsx';
import { playGameSounds } from './useGameSounds.ts';

/** Quanto resta ogni mossa a velocità 1× (ms). */
const STEP_MS = 1100;
const SPEEDS = [0.5, 1, 2, 4, 8];
const SPEED_KEY = 'iac.replaySpeed';

/** Rivedere una partita finita: la carica e la mostra sul tavolo. */
export function Replay({ id, index, onExit }: { id: string; index: CardIndex; onExit: () => void }) {
  const [frames, setFrames] = useState<GameState[]>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    let on = true;
    loadReplay(id).then((f) => on && setFrames(f), (e: Error) => on && setError(e.message));
    return () => { on = false; };
  }, [id]);
  if (frames) return <ReplayTable frames={frames} index={index} onExit={onExit} />;
  return (
    <section className="stats">
      <div className="toolbar"><button onClick={onExit}>← Statistiche</button><h2>Replay</h2></div>
      {error ? <p className="notice warn">Non riesco ad aprire il replay: {error}</p> : <p className="muted">Apro la partita…</p>}
    </section>
  );
}

/** Le righe del registro scritte in questa mossa. */
export function newLines(before: GameState | undefined, s: GameState): string[] {
  const last = before?.log.at(-1);
  const at = last ? s.log.lastIndexOf(last) : -1;
  // Dopo una ripresa le righe non sono più le stesse in memoria: basta l'ultima.
  return (before && last && at < 0 ? s.log.slice(-1) : s.log.slice(at + 1)).map((l) => l.text);
}

export function ReplayTable({ frames, index, onExit }: { frames: GameState[]; index?: CardIndex; onExit: () => void }) {
  useCardIndex(index);
  const end = frames.length - 1;
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(end > 0);
  const [speed, setSpeedState] = useState(() => { const v = Number(localStorage.getItem(SPEED_KEY)); return SPEEDS.includes(v) ? v : 1; });
  const setSpeed = (v: number) => { localStorage.setItem(SPEED_KEY, String(v)); setSpeedState(v); };
  const [muted, setMuted] = useMuted();
  const [logOpen, setLogOpen] = useState(() => window.innerWidth >= 1400);
  const [hover, setHover] = useState<CardObject>();
  const [previewSide, setPreviewSide] = useState<'left' | 'right'>('right');
  useTouchTable(() => setHover(undefined));
  const s = viewReplay(frames[at]);
  const logCards = useMemo(() => {
    const c = new LogCards();
    c.addGame(frames[0]);
    for (const f of frames) c.addTable(f);
    c.addGame(frames[end]);
    return c;
  }, [frames, end]);

  /** Dove comincia ogni turno. */
  const turns = useMemo(() => frames.flatMap((f, i) => (i === 0 || f.turn !== frames[i - 1].turn ? [i] : [])), [frames]);
  const nextTurn = turns.find((i) => i > at) ?? end;
  // Indietro: prima all'inizio di questo turno, poi al turno prima.
  const prevTurn = turns.filter((i) => i < at).at(-1) ?? 0;

  /** Una mossa scelta a mano ferma la riproduzione. */
  const go = (i: number) => {
    setPlaying(false);
    setAt(Math.max(0, Math.min(end, i)));
  };
  const toggle = () => {
    // Arrivati in fondo si ricomincia.
    if (!playing && at === end) setAt(0);
    setPlaying(!playing);
  };

  useEffect(() => {
    if (!playing) return;
    if (at >= end) return setPlaying(false);
    const t = setTimeout(() => setAt(at + 1), STEP_MS / speed);
    return () => clearTimeout(t);
  }, [playing, at, end, speed]);

  // I suoni della partita, solo andando avanti di una mossa.
  const heard = useRef(at);
  useEffect(() => {
    const was = heard.current;
    heard.current = at;
    if (!muted && at === was + 1) playGameSounds(soundsBetween(soundSnapshot(frames[was], ME), frames[at], ME));
  }, [at, frames, muted]);

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target instanceof HTMLSelectElement) return;
    // Sulla barra le frecce la muovono già da sole.
    const slider = e.target instanceof HTMLInputElement;
    if (e.key === ' ') { if (!e.repeat) toggle(); }
    else if (slider) return;
    else if (e.key === 'ArrowRight') go(e.shiftKey ? nextTurn : at + 1);
    else if (e.key === 'ArrowLeft') go(e.shiftKey ? prevTurn : at - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(end);
    else return;
    e.preventDefault();
  };
  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current(e);
    // Il tasto cliccato per ultimo non deve scattare anche lui quando si rilascia lo spazio.
    const up = (e: KeyboardEvent) => { if (e.key === ' ' && !(e.target instanceof HTMLSelectElement)) e.preventDefault(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const logRef = useRef<HTMLOListElement>(null);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [at, logOpen]);

  const lines = useMemo(() => newLines(frames[at - 1], frames[at]), [frames, at]);
  const me = s.players[ME];
  const others = s.players.filter((p) => p.id !== ME);
  const seatOf = new Map<PlayerId, Seat>([[ME, 'bl'], ...others.map((p, i): [PlayerId, Seat] => [p.id, SEATS[i] ?? 'br'])]);
  const permState = (p: Permanent) => (s.attacks.some((a) => a.attacker === p.obj.id) ? ['attacking'] : []);
  const permInfo = (p: Permanent): string | undefined => {
    const b = s.blocks.find((x) => x.blocker === p.obj.id);
    if (b) return `blocca ${findPerm(s, b.attacker)?.obj.card.name ?? ''}`;
    const a = s.attacks.find((x) => x.attacker === p.obj.id);
    if (a) return `→ ${(a.planeswalker !== undefined && findPerm(s, a.planeswalker)?.obj.card.name) || s.players[a.defender].name}`;
    if (p.attachedTo !== undefined) return `⚙ ${findPerm(s, p.attachedTo)?.obj.card.name ?? ''}`;
    return undefined;
  };
  const winner = s.winner !== undefined ? s.players[s.winner] : undefined;
  const hovered = hover && findPerm(s, hover.id);
  const counters = hovered ? counterList(hovered) : [];
  const nothing = () => {};

  return (
    <HoverCtx.Provider value={setHover}>
      <section className={`table pg replay${logOpen ? ' log-open' : ''}`} onMouseMove={(e) => setPreviewSide(e.clientX > window.innerWidth / 2 ? 'left' : 'right')}>
        <div className="pg-top">
          <button className="pg-exit" onClick={onExit}>← Statistiche</button>
          <div className="pg-turn">
            <b>Turno {s.turn}</b>
            <span className="muted">{s.players[s.active].name} · {s.step === 'block' ? 'scelta dei bloccanti' : stepLabel(s)}</span>
          </div>
          <PhaseBar s={s} stops={[]} />
          <div className="pg-tools">
            <span className="hud-badge">Replay</span>
            <button className="small icon" onClick={() => setMuted(!muted)} title={muted ? 'Attiva i suoni' : 'Disattiva i suoni'}>{muted ? '🔇' : '🔊'}</button>
            <VolumeSlider muted={muted} />
            <button className={`small icon${logOpen ? ' on' : ''}`} onClick={() => setLogOpen(!logOpen)} title={logOpen ? 'Nascondi il registro della partita' : 'Mostra il registro della partita'}>📜</button>
          </div>
        </div>
        <div className="pg-body">
          <div className="pg-mats">
            {[...others, me].map((p) => (
              <PlayerArea key={p.id} s={s} id={p.id} seat={seatOf.get(p.id)!} compact={p.id !== ME} targetable={false} onPlayer={nothing} onPerm={nothing} permState={permState} blockInfo={permInfo} onHover={setHover} />
            ))}
            <div className="pg-center">
              <div className="pg-lives">
                {(['tl', 'tr', 'bl', 'br'] as Seat[]).map((seat) => {
                  const p = s.players.find((x) => seatOf.get(x.id) === seat);
                  return p ? (
                    <div key={seat} data-player={p.id} className={`pg-life at-${seat}${s.active === p.id ? ' active' : ''}${p.lost ? ' lost' : ''}`} title={`${p.name}: ${p.life} punti vita`}>
                      <span className="pg-life-n">{p.life}</span>
                      <span className="pg-life-name">{p.name}</span>
                    </div>
                  ) : <span key={seat} />;
                })}
              </div>
              {s.stack.length > 0 && <StackPanel s={s} onHover={setHover} isTarget={() => false} onPick={nothing} />}
              {s.step === 'gameOver' && !playing && (
                <div className="pg-over">
                  <b>{winner ? (winner.id === ME ? 'Hai vinto la partita!' : `Vince ${winner.name}.`) : 'Partita finita.'}</b>
                  <Recap s={s} closed />
                </div>
              )}
            </div>
          </div>
          {logOpen && (
            <aside className="pg-log">
              <div className="pg-log-title">Registro</div>
              <ol className="log" ref={logRef}>
                {s.log.map((l, i) => <li key={i} className={`${l.text.startsWith('—') ? 'turn' : ''}${i >= s.log.length - lines.length ? ' now' : ''}`}><LogText text={l.text} cards={logCards} /></li>)}
              </ol>
            </aside>
          )}
        </div>
        <div className="pg-dock">
          <div className="pg-hand">
            <span className="pg-hand-label">{me.hand.length} {me.hand.length === 1 ? 'carta' : 'carte'} in mano</span>
            <div className="pg-hand-cards">
              {[...me.commandZone, ...me.hand].map((o) => <HandCard key={o.id} o={o} tax={me.commandZone.includes(o) ? commanderTax(me, o) : undefined} onHover={setHover} />)}
            </div>
          </div>
          <div className="controls pg-controls replay-controls">
            <div className="replay-now" title={lines.join('\n')}>{lines.length ? lines.map((l, i) => <div key={i}><LogText text={l} cards={logCards} /></div>) : <span className="muted">Nessuna riga nel registro per questa mossa.</span>}</div>
            <input type="range" min={0} max={end} value={at} onChange={(e) => go(Number(e.target.value))} aria-label="Mossa della partita" aria-valuetext={`Turno ${s.turn}, mossa ${at + 1} di ${frames.length}`} />
            <div className="replay-buttons">
              <button onClick={() => go(prevTurn)} disabled={at === 0} title="Turno precedente (Maiusc + ←)">⏮ Turno</button>
              <button onClick={() => go(at - 1)} disabled={at === 0} title="Mossa precedente (←)">◀ Indietro</button>
              <button className="primary" onClick={toggle} title="Barra spaziatrice">{playing ? '⏸ Pausa' : at === end ? '↻ Ricomincia' : '▶ Riproduci'}</button>
              <button onClick={() => go(at + 1)} disabled={at === end} title="Mossa successiva (→)">Avanti ▶</button>
              <button onClick={() => go(nextTurn)} disabled={at === end} title="Turno successivo (Maiusc + →)">Turno ⏭</button>
              <select className="speed" title="Velocità della riproduzione" aria-label="Velocità della riproduzione" value={speed} onChange={(e) => { setSpeed(Number(e.target.value)); e.target.blur(); }}>
                {SPEEDS.map((v) => <option key={v} value={v}>{v.toLocaleString('it-IT')}×</option>)}
              </select>
              <span className="muted small">Mossa {at + 1} di {frames.length}</span>
            </div>
          </div>
        </div>
        <TargetArrows s={s} />
        {hover && (
          <div className={`pg-preview ${previewSide}`}>
            <CardPreview card={hover.card} image={imageOf(hover)} withText />
            {counters.length > 0 && <div className="preview-counters"><b>Segnalini:</b> {counters.join(' · ')}</div>}
          </div>
        )}
      </section>
    </HoverCtx.Provider>
  );
}

/** Una carta della tua mano o della zona di comando, solo da guardare. */
function HandCard({ o, tax, onHover }: { o: CardObject; /** Nella zona di comando: quanto costa in più. */ tax?: number; onHover: (o?: CardObject) => void }) {
  const img = imageOf(o);
  return (
    <div className={`hand-slot${img ? ' with-image' : ''}`}>
      <div className={`card-tile${img ? ' with-image' : ''}${tax !== undefined ? ' commander' : ''}`} onMouseEnter={() => onHover(o)} onMouseLeave={() => onHover(undefined)} title={o.card.name}>
        {img ? <img src={img} alt={o.card.name} loading="lazy" draggable={false} /> : (
          <>
            <span className="tile-top"><span className="tile-name">{o.card.name}</span><ManaCost cost={o.card.faces?.[0]?.manaCost ?? o.card.manaCost} /></span>
            <span className="tile-type muted">{shortType(o)}</span>
          </>
        )}
        {tax !== undefined && <span className="tile-badge">Zona di comando{tax ? ` · tassa +${tax}` : ''}</span>}
      </div>
    </div>
  );
}
