import { useEffect, useRef, useState } from 'react';
import type { GameState } from '@iac/engine';
import { desktop, onAndroid } from './data.ts';

// "Segnala un problema": un tasto sempre presente (anche in partita) che scrive ora, problema e,
// se c'è una partita aperta, la sua situazione, in un file da mandare a chi sviluppa l'app.

let currentGame: GameState | undefined;
/** La partita in corso, da allegare alle segnalazioni (undefined quando si esce). */
export function setReportGame(g: GameState | undefined) {
  currentGame = g;
}

const two = (n: number) => String(n).padStart(2, '0');
/** 20261221-204812: il nome del file della partita. */
function stamp(d: Date) {
  return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
}

/** La situazione della partita, in breve e leggibile. */
function gameSummary(g: GameState): string {
  const name = (id: number) => g.players[id]?.name ?? `G${id}`;
  const me = g.players.find((p) => p.isHuman) ?? g.players[0];
  const perms = (pid: number) => g.battlefield.filter((x) => x.controller === pid).map((x) => `${x.obj.card.name}${x.tapped ? ' (TAP)' : ''}`).join(', ') || '—';
  const lines = [
    `Partita: turno ${g.turn}, fase ${g.step}, di turno ${name(g.active)}, decide ${name(g.waitingFor)}`,
    `Vita: ${g.players.map((p) => `${p.name} ${p.life}`).join(' · ')}`,
    `Pila (dalla cima): ${[...g.stack].reverse().map((it) => `${it.source.card.name}: ${it.text}${it.choice ? ` [scelta ${it.choice.kind}]` : ''}`).join(' | ') || 'vuota'}`,
    `Mano di ${me.name}: ${me.hand.map((o) => o.card.name).join(', ') || '—'}`,
    ...g.players.map((p) => `Campo di ${p.name}: ${perms(p.id)}`),
    'Ultime righe del registro:',
    ...g.log.slice(-25).map((l) => `  ${l.text}`),
  ];
  return lines.join('\n');
}

/** La partita intera in JSON: le carte sono scritte solo per nome, così il file resta piccolo. */
function gameJson(g: GameState): string {
  const short = (k: string, v: unknown) => (k === 'card' && v && typeof v === 'object' && 'name' in v ? (v as { name: string }).name : v);
  try {
    return JSON.stringify(g, short);
  } catch {
    // Riferimenti circolari: ogni oggetto una volta sola.
    const seen = new WeakSet<object>();
    return JSON.stringify(g, (k, v) => {
      v = short(k, v);
      if (v && typeof v === 'object') {
        if (seen.has(v)) return '[già scritto]';
        seen.add(v);
      }
      return v;
    });
  }
}

function download(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** inline: dentro la barra del tavolo; altrimenti fisso in basso a sinistra (nascosto quando il tavolo è aperto). */
export function ReportButton({ inline = false }: { inline?: boolean }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (open) area.current?.focus();
  }, [open]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(''), 8000);
    return () => clearTimeout(t);
  }, [msg]);

  const save = async () => {
    const now = new Date();
    const g = currentGame;
    const file = g ? `partita-${stamp(now)}.json` : undefined;
    const entry = [
      `=== ${now.toLocaleString('it-IT')} · IA Commander ${desktop?.version || 'web'} ===`,
      `Problema: ${text.trim()}`,
      ...(g ? [gameSummary(g), `Partita completa: partite/${file}`] : ['(nessuna partita aperta)']),
      '',
      '',
    ].join('\n');
    try {
      if (desktop?.reportIssue) {
        const where = await desktop.reportIssue(entry, g && file ? { name: file, json: gameJson(g) } : undefined);
        setMsg(`Salvato in ${where}`);
      } else {
        download(`segnalazione-${stamp(now)}.txt`, entry + (g ? `\n--- partita ---\n${gameJson(g)}\n` : ''));
        setMsg('Segnalazione scaricata.');
      }
      setText('');
      setOpen(false);
    } catch (e) {
      setMsg(`Non riesco a salvare: ${(e as Error).message}`);
    }
  };

  return (
    <div className={`report ${inline ? 'inline' : 'floating'}`}>
      {open && (
        <div className="report-box">
          <b>Segnala un problema</b>
          <span className="muted small">Scrivo ora, problema{currentGame ? ' e la situazione della partita' : ''} nel file delle segnalazioni.</span>
          <textarea ref={area} rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Cosa non va? (es. la carta X non ha fatto Y)"
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && text.trim()) void save(); if (e.key === 'Escape') setOpen(false); }} />
          <div className="report-actions">
            <button className="primary" disabled={!text.trim()} onClick={() => void save()}>Salva</button>
            <button onClick={() => setOpen(false)}>Annulla</button>
            {desktop?.openReports && <button onClick={() => void desktop!.openReports!()}>{onAndroid ? 'Condividi le segnalazioni' : 'Apri cartella'}</button>}
          </div>
        </div>
      )}
      {msg && !open && <span className="report-msg" onClick={() => setMsg('')}>{msg}</span>}
      <button className={`report-btn${inline ? ' small' : ''}`} title="Segnala un problema" onClick={() => { setMsg(''); setOpen((o) => !o); }}>🐞 Segnala</button>
    </div>
  );
}
