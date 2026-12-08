import { useEffect, useState } from 'react';
import type { CardIndex } from '@iac/cards';
import { coverageReport, coverageText, type CoverageReport as Report } from '@iac/engine';

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—');

export function Coverage({ index, onBack }: { index: CardIndex; onBack: () => void }) {
  const [report, setReport] = useState<Report>();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    // Lascia disegnare la pagina prima del calcolo (decine di migliaia di carte).
    const t = setTimeout(() => setReport(coverageReport(index.db.cards)), 30);
    return () => clearTimeout(t);
  }, [index]);

  const copy = async () => {
    if (!report) return;
    const lines = [coverageText(report), '', 'Righe che da sole sbloccano più carte:', ...report.unlocking.slice(0, 30).map((p) => `${p.unlocks}× ${p.text}  (es. ${p.example})`)];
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
