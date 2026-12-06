import { useEffect, useState } from 'react';
import type { Card, CardIndex } from '@iac/cards';
import { frontTypeLine } from '@iac/cards';
import { isPlayable, scriptFor } from '@iac/engine';

interface Pattern {
  text: string;
  count: number;
  example: string;
}

interface Report {
  total: number;
  full: number;
  playable: number;
  /** Tra le carte più giocate (rango EDHREC ≤ 1000). */
  topTotal: number;
  topFull: number;
  byType: { type: string; total: number; full: number }[];
  patterns: Pattern[];
}

const TYPES = ['Creature', 'Land', 'Artifact', 'Enchantment', 'Instant', 'Sorcery', 'Planeswalker', 'Battle'];

/** Toglie numeri, simboli di mana e nomi per raggruppare righe simili. */
function pattern(line: string): string {
  return line
    .replace(/\{[^}]+\}/g, '{M}')
    .replace(/\b\d+\b/g, 'N')
    .replace(/\b(a|an|one|two|three|four|five|six)\b/g, 'N')
    .replace(/\s+/g, ' ')
    .slice(0, 90);
}

function analyze(cards: Card[]): Report {
  const byType = new Map<string, { total: number; full: number }>();
  const pats = new Map<string, Pattern>();
  let full = 0;
  let playable = 0;
  let topTotal = 0;
  let topFull = 0;
  for (const c of cards) {
    const s = scriptFor(c);
    const ok = s.fullySupported;
    if (ok) full++;
    if (isPlayable(c)) playable++;
    if ((c.edhrecRank ?? 1e9) <= 1000) {
      topTotal++;
      if (ok) topFull++;
    }
    const t = TYPES.find((x) => new RegExp(`\\b${x}\\b`).test(frontTypeLine(c))) ?? 'Altro';
    const bt = byType.get(t) ?? { total: 0, full: 0 };
    bt.total++;
    if (ok) bt.full++;
    byType.set(t, bt);
    // Le righe mancanti pesano di più se la carta è giocata spesso.
    for (const u of s.unsupported) {
      const k = pattern(u);
      const p = pats.get(k) ?? { text: k, count: 0, example: c.name };
      p.count++;
      pats.set(k, p);
    }
  }
  return {
    total: cards.length,
    full,
    playable,
    topTotal,
    topFull,
    byType: [...byType].map(([type, v]) => ({ type, ...v })).sort((a, b) => b.total - a.total),
    patterns: [...pats.values()].sort((a, b) => b.count - a.count).slice(0, 60),
  };
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—');

export function Coverage({ index, onBack }: { index: CardIndex; onBack: () => void }) {
  const [report, setReport] = useState<Report>();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    // Lascia disegnare la pagina prima del calcolo (decine di migliaia di carte).
    const t = setTimeout(() => setReport(analyze(index.db.cards)), 30);
    return () => clearTimeout(t);
  }, [index]);

  const copy = async () => {
    if (!report) return;
    const lines = [
      `Copertura IA Commander: ${report.full}/${report.total} carte gestite per intero (${pct(report.full, report.total)}), tra le 1000 più giocate ${report.topFull}/${report.topTotal}.`,
      ...report.byType.map((t) => `${t.type}: ${t.full}/${t.total}`),
      '',
      'Righe non gestite più comuni:',
      ...report.patterns.map((p) => `${p.count}× ${p.text}  (es. ${p.example})`),
    ];
    await navigator.clipboard?.writeText(lines.join('\n'));
    setCopied(true);
  };

  return (
    <section className="coverage">
      <div className="toolbar">
        <button onClick={onBack}>← Mazzi</button>
        <h2>Copertura delle carte</h2>
        {report && <button onClick={copy}>{copied ? 'Copiato!' : 'Copia il resoconto'}</button>}
      </div>
      {!report && <p className="muted">Analizzo le carte…</p>}
      {report && (
        <>
          <p>
            Il motore gestisce per intero <b>{report.full.toLocaleString('it-IT')}</b> carte su {report.total.toLocaleString('it-IT')} ({pct(report.full, report.total)}).
            Tra le 1000 più giocate in Commander: <b>{report.topFull}</b> su {report.topTotal} ({pct(report.topFull, report.topTotal)}).
            Le altre si possono comunque giocare quasi tutte ({pct(report.playable, report.total)}): entrano in campo e combattono, ma alcune abilità non fanno nulla.
          </p>
          <div className="cov-types">
            {report.byType.map((t) => (
              <div key={t.type} className="cov-type">
                <span>{t.type}</span>
                <progress max={t.total} value={t.full} />
                <span className="muted small">{t.full}/{t.total}</span>
              </div>
            ))}
          </div>
          <h3 className="section-title">Righe di testo non ancora gestite, dalle più comuni</h3>
          <ol className="cov-list">
            {report.patterns.map((p) => (
              <li key={p.text}>
                <b>{p.count}×</b> <code>{p.text}</code> <span className="muted small">es. {p.example}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
