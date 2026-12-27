import { useMemo, useState } from 'react';
import type { Card, CardIndex } from '@iac/cards';
import type { Deck } from '@iac/deck';
import { analyzeDeck, GAME_CHANGERS_DATE, type Role } from '@iac/engine';

const ROLE_IT: Record<Role, string> = { ramp: 'Accelerazione di mana', draw: 'Pescate', removal: 'Rimozioni', wipe: 'Rimozioni di massa' };
const TYPE_IT: Record<string, string> = { Land: 'Terre', Creature: 'Creature', Artifact: 'Artefatti', Enchantment: 'Incantesimi', Instant: 'Istantanei', Sorcery: 'Stregonerie', Planeswalker: 'Planeswalker', Battle: 'Battaglie' };
const COLOR_IT: Record<string, string> = { W: 'Bianco', U: 'Blu', B: 'Nero', R: 'Rosso', G: 'Verde' };
const dec = (x: number) => x.toLocaleString('it-IT', { maximumFractionDigits: 1 });
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function DeckAnalysisPanel({ deck, index }: { deck: Deck; index: CardIndex }) {
  const cards = useMemo(() => deck.cards.flatMap((e) => { const card = index.get(e.name); return card ? [{ card, qty: e.qty }] : []; }), [deck.cards, index]);
  const commanders = useMemo(() => deck.commanders.map((n) => index.get(n)).filter((c): c is Card => !!c), [deck.commanders, index]);
  const a = useMemo(() => analyzeDeck(commanders, cards), [commanders, cards]);
  if (!cards.length) return <div className="col analysis"><p className="muted">Aggiungi delle carte per vedere l'analisi.</p></div>;
  const maxCurve = Math.max(1, ...a.curve);
  const pips = a.colors.reduce((n, c) => n + c.pips, 0) || 1;
  return (
    <div className="col analysis">
      <div className="analysis-grid">
        <div>
          <h3>Curva di mana</h3>
          <div className="curve" role="img" aria-label={`Magie per valore di mana: ${a.curve.map((n, i) => `${i === 7 ? '7 o più' : i}: ${n}`).join(', ')}`}>
            {a.curve.map((n, i) => (
              <div key={i} title={`${n} ${n === 1 ? 'carta' : 'carte'} con valore di mana ${i === 7 ? '7 o più' : i}`}><span>{n || ''}</span><i style={{ height: `${(n / maxCurve) * 100}px` }} /><em>{i === 7 ? '7+' : i}</em></div>
            ))}
          </div>
          <p className="muted small">Valore di mana medio {a.average.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, terre escluse.</p>
        </div>
        <div>
          <h3>Colori</h3>
          {a.colors.length ? (
            <table className="plain-table">
              <thead><tr><th>Colore</th><th className="n">Simboli nei costi</th><th className="n">Terre che lo danno</th><th className="n">Altre fonti</th></tr></thead>
              <tbody>
                {a.colors.map((c) => (
                  <tr key={c.color}>
                    <td><span className={`pip pip-${c.color}`}>{c.color}</span> {COLOR_IT[c.color]}</td>
                    <td className="n">{dec(c.pips)} <span className="muted small">{pct(c.pips / pips)}</span></td>
                    <td className="n">{c.lands} <span className="muted small">{a.lands ? pct(c.lands / a.lands) : '—'}</span></td>
                    <td className="n">{c.others}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted small">Il mazzo è incolore.</p>}
          {a.colors.filter((c) => a.lands && a.colors.length > 1 && c.pips / pips - c.lands / a.lands > 0.1).map((c) => (
            <p key={c.color} className="warn small">{COLOR_IT[c.color]}: è il {pct(c.pips / pips)} dei simboli, ma lo dà solo il {pct(c.lands / a.lands)} delle terre.</p>
          ))}
        </div>
        <div>
          <h3>Tipi</h3>
          <p>{a.types.map((t) => <span key={t.type} className="count"><b>{t.n}</b> {TYPE_IT[t.type]}</span>)}</p>
          <h3>Ruoli</h3>
          {(Object.keys(ROLE_IT) as Role[]).map((r) => {
            const n = a.roles[r].reduce((k, x) => k + x.qty, 0);
            return (
              <details key={r} className="role"><summary><b>{n}</b> {ROLE_IT[r]}</summary><span className="small muted">{a.roles[r].map((x) => (x.qty > 1 ? `${x.qty} ${x.name}` : x.name)).join(', ') || 'Nessuna carta.'}</span></details>
            );
          })}
          <p className="muted small">I ruoli si riconoscono dal testo delle carte: qualcuna può mancare. Una carta può averne più di uno.</p>
        </div>
        <div>
          <h3>Fascia stimata (bracket)</h3>
          <p><b className="bracket">{a.bracket.bracket}</b> {a.bracket.name} <span className="muted small">stima</span></p>
          <ul className="small">{a.bracket.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="muted small">È la fascia più bassa che ammette queste carte, secondo le regole ufficiali del 14 dicembre 2026 (lista dei Game Changers controllata il {new Date(GAME_CHANGERS_DATE).toLocaleDateString('it-IT')}). Le combinazioni di due carte non sono controllate: se il mazzo ne ha una voluta, è almeno di Fascia 4. Conta anche quanto è veloce, e quello lo sai tu.</p>
        </div>
      </div>
      <TestHand cards={cards} index={index} deck={deck} />
    </div>
  );
}

interface Hand { hand: Card[]; library: Card[]; mulligans: number; /** Quante carte vanno ancora in fondo. */ bottom: number; kept: boolean; drawn: number }

/** Pesca una mano di prova dal mazzo, con il mulligan di Commander: il primo è gratuito, poi una carta in fondo per ciascuno. */
function TestHand({ cards, index, deck }: { cards: { card: Card; qty: number }[]; index: CardIndex; deck: Deck }) {
  const [h, setH] = useState<Hand>();
  const deal = (mulligans: number) => {
    const all = cards.flatMap((x) => Array.from({ length: x.qty }, () => x.card));
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    setH({ hand: all.slice(0, 7), library: all.slice(7), mulligans, bottom: 0, kept: false, drawn: 0 });
  };
  const keep = (x: Hand) => setH({ ...x, kept: true, bottom: Math.min(x.hand.length, Math.max(0, x.mulligans - 1)) });
  const putBack = (i: number) => h && h.bottom > 0 && setH({ ...h, hand: h.hand.filter((_, k) => k !== i), library: [...h.library, h.hand[i]], bottom: h.bottom - 1 });
  const draw = () => h && h.library.length && setH({ ...h, hand: [...h.hand, h.library[0]], library: h.library.slice(1), drawn: h.drawn + 1 });
  const lands = h?.hand.filter((c) => /\bLand\b/.test(c.typeLine.split(' // ')[0])).length ?? 0;
  return (
    <div className="test-hand">
      <div className="row">
        <h3>Mano di prova</h3>
        <button onClick={() => deal(0)}>{h ? 'Nuova mano' : 'Pesca 7 carte'}</button>
        {h && !h.kept && <button onClick={() => deal(h.mulligans + 1)}>Mulligan{h.mulligans === 0 ? ' (gratuito)' : ''}</button>}
        {h && !h.kept && <button onClick={() => keep(h)}>Tieni{h.mulligans > 1 ? ` e metti in fondo ${h.mulligans - 1}` : ''}</button>}
        {h?.kept && h.bottom === 0 && <button onClick={draw} disabled={!h.library.length}>Pesca la prossima</button>}
        {h && <span className="muted small">{h.bottom > 0 ? `Clicca ${h.bottom === 1 ? 'la carta' : `${h.bottom} carte`} da mettere in fondo al mazzo.` : `${h.hand.length} carte, ${lands} ${lands === 1 ? 'terra' : 'terre'}${h.mulligans ? `, ${h.mulligans} mulligan` : ''}${h.drawn ? `, ${h.drawn} ${h.drawn === 1 ? 'pescata' : 'pescate'} dopo` : ''}`}</span>}
      </div>
      {h && (
        <div className="test-hand-cards">
          {h.hand.map((c, i) => {
            const img = index.image(c, deck.art?.[c.name]);
            const inner = img ? <img src={img} alt={c.name} loading="lazy" /> : <span>{c.name}<br /><span className="muted small">{c.typeLine}</span></span>;
            return h.bottom > 0 ? <button key={i} title={`Metti in fondo ${c.name}`} onClick={() => putBack(i)}>{inner}</button> : <div key={i} title={c.name}>{inner}</div>;
          })}
        </div>
      )}
    </div>
  );
}
