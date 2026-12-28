import { useMemo, useRef, useState } from 'react';
import type { GameState, HarmKind, PlayerId } from '@iac/engine';
import { commanderHits, harmTotal, topHarm } from '@iac/engine';

/** Un colore fisso per giocatore, distinguibile anche da chi non vede bene i colori (controllato sullo sfondo scuro del tavolo). */
const COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05'];
const KIND: Record<HarmKind, string> = { damage: '', loss: 'vita persa', poison: 'veleno' };
const W = 640;
const H = 210;
const PAD = { l: 34, r: 14, t: 10, b: 24 };

/** Un passo "tondo" per le linee dell'asse. */
function niceStep(max: number): number {
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(Math.max(1, raw)));
  return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw) ?? 10 * p;
}

export function Recap({ s, closed = false }: { s: GameState; /** All'inizio si vede solo il tasto per aprirlo. */ closed?: boolean }) {
  const [open, setOpen] = useState(!closed);
  const r = s.recap;
  if (!r) return null;
  return (
    <>
      <button className="link" onClick={() => setOpen(!open)}>{open ? 'Nascondi il riepilogo e guarda il tavolo' : 'Mostra il riepilogo'}</button>
      {open && (
        <div className="recap">
          <p className="muted">{s.practice ? 'Prova da solo: non conta nelle statistiche. ' : ''}Partita finita al turno {s.turn}.</p>
          <LifeChart s={s} />
          <Damage s={s} />
        </div>
      )}
    </>
  );
}

function LifeChart({ s }: { s: GameState }) {
  const r = s.recap!;
  const [at, setAt] = useState<number>();
  const svg = useRef<SVGSVGElement>(null);
  // L'avversario finto della prova ha una vita enorme che schiaccerebbe il grafico.
  const players = s.players.filter((p) => !p.passive);
  const outAt = (p: PlayerId) => r.out.find((o) => o.p === p);
  const lines = useMemo(() => players.map((p) => {
    const out = r.out.find((o) => o.p === p.id);
    const pts = r.life.filter((x) => !out || x.turn <= out.turn).map((x) => ({ turn: x.turn, v: Math.max(0, x.l[p.id]) }));
    return { p, out, pts };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [r.life.length, s.turn, s.step]);
  const lastTurn = Math.max(1, r.life[r.life.length - 1].turn);
  const top = Math.max(40, ...lines.flatMap((l) => l.pts.map((x) => x.v)));
  const step = niceStep(top);
  const max = Math.ceil(top / step) * step;
  const x = (t: number) => PAD.l + (t / lastTurn) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const xStep = Math.max(1, niceStep(lastTurn * 0.8));
  const row = at === undefined ? undefined : r.life[at];
  const move = (e: React.PointerEvent) => {
    const b = svg.current!.getBoundingClientRect();
    const t = ((((e.clientX - b.left) / b.width) * W - PAD.l) / (W - PAD.l - PAD.r)) * lastTurn;
    let best = 0;
    r.life.forEach((l, i) => { if (Math.abs(l.turn - t) < Math.abs(r.life[best].turn - t)) best = i; });
    setAt(best);
  };
  const valueAt = (p: PlayerId) => {
    const o = outAt(p);
    return row && o && row.turn >= o.turn ? 'fuori' : String(Math.max(0, row!.l[p]));
  };
  return (
    <div className="recap-chart">
      <h4>Punti vita alla fine di ogni turno</h4>
      <div className="recap-legend">
        {lines.map(({ p, out }) => (
          <span key={p.id}><i style={{ background: COLORS[p.id] }} />{p.name} <span className="muted">{out ? `fuori al turno ${out.turn}` : s.winner === p.id ? `${p.life}, vince` : p.life}</span></span>
        ))}
      </div>
      <div className="recap-plot">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Punti vita di ${players.map((p) => p.name).join(', ')} in ${lastTurn} turni. I valori sono nella tabella sotto.`} onPointerMove={move} onPointerLeave={() => setAt(undefined)}>
          {Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step).map((v) => (
            <g key={v}><line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke={v ? '#2b2f3a' : '#4a4f5e'} /><text x={PAD.l - 6} y={y(v) + 4} textAnchor="end">{v}</text></g>
          ))}
          {Array.from({ length: Math.floor(lastTurn / xStep) + 1 }, (_, i) => i * xStep).map((t) => <text key={t} x={x(t)} y={H - 7} textAnchor={t ? 'middle' : 'start'}>{t ? t : 'turno'}</text>)}
          {row && <line x1={x(row.turn)} x2={x(row.turn)} y1={PAD.t} y2={H - PAD.b} stroke="#7c8296" />}
          {lines.map(({ p, pts }) => <polyline key={p.id} points={pts.map((q) => `${x(q.turn)},${y(q.v)}`).join(' ')} fill="none" stroke={COLORS[p.id]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />)}
          {lines.map(({ p, pts }) => { const q = pts[pts.length - 1]; return q && <circle key={p.id} cx={x(q.turn)} cy={y(q.v)} r={4} fill={COLORS[p.id]} stroke="#0f1117" strokeWidth={2} />; })}
        </svg>
        {row && (
          <div className="recap-tip" style={x(row.turn) > W * 0.6 ? { right: `${100 - (x(row.turn) / W) * 100 + 2}%` } : { left: `${(x(row.turn) / W) * 100 + 2}%` }}>
            <b>{row.turn ? `Turno ${row.turn}` : 'Inizio'}</b>
            {players.map((p) => <span key={p.id}><i style={{ background: COLORS[p.id] }} />{p.name} <b>{valueAt(p.id)}</b></span>)}
          </div>
        )}
      </div>
      <details>
        <summary>Valori in tabella</summary>
        <div className="recap-table">
          <table className="plain-table">
            <thead><tr><th className="n">Turno</th>{players.map((p) => <th key={p.id} className="n">{p.name}</th>)}</tr></thead>
            <tbody>{r.life.map((l) => <tr key={l.turn}><td className="n">{l.turn}</td>{players.map((p) => <td key={p.id} className="n">{(outAt(p.id)?.turn ?? Infinity) <= l.turn ? '—' : l.l[p.id]}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function Damage({ s }: { s: GameState }) {
  // Il giocatore umano si chiama "Tu": nelle frasi diventa "tua" e "te".
  const you = (p: PlayerId) => s.players[p]?.name === 'Tu';
  const name = (p: PlayerId) => (you(p) ? 'te' : s.players[p]?.name ?? '?');
  const of = (p: PlayerId) => (you(p) ? 'tua' : `di ${name(p)}`);
  const top = topHarm(s.recap!, 8);
  const cmd = commanderHits(s).slice(0, 8);
  const max = Math.max(1, ...top.map(harmTotal));
  const targets = (to: Record<PlayerId, number>) => Object.entries(to).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${name(Number(p))} ${n}`).join(' · ');
  return (
    <div className="recap-damage">
      <div>
        <h4>Chi ha fatto più danno ai giocatori</h4>
        {!top.length && <p className="muted small">Nessun danno ai giocatori.</p>}
        <table className="plain-table">
          <tbody>
            {top.map((h) => (
              <tr key={`${h.card}|${h.from}|${h.kind}`}>
                <td>{h.card} <span className="muted small">{of(h.from)}{KIND[h.kind] && `, ${KIND[h.kind]}`}</span></td>
                <td className="recap-bar"><i style={{ width: `${Math.max(3, (harmTotal(h) / max) * 100)}%`, background: COLORS[h.from] ?? '#7c8296' }} /></td>
                <td className="n"><b>{harmTotal(h)}</b></td>
                <td className="small muted">a {targets(h.to)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {top.length > 0 && <p className="muted small">Il danno oltre la vita rimasta non conta.</p>}
      </div>
      {cmd.length > 0 && (
        <div>
          <h4>Danni da comandante</h4>
          <ul>{cmd.map((c, i) => <li key={i}>{c.name} <span className="muted small">{of(c.owner)}</span>: <b>{c.n}</b> a {name(c.to)}{c.n >= 21 && ' (letali)'}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
