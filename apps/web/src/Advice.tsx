import { useEffect, useMemo, useState } from 'react';
import type { Card, CardIndex } from '@iac/cards';
import { addCard, setQty, type Deck } from '@iac/deck';
import { adviseSwaps, deckKnowledge, IDLE_TURNS, KNOWN, type DeckKnowledge, type StudiedGame, type Swap } from '@iac/engine';
import { useDeckCombos } from './combos.ts';
import { ManaCost } from './Mana.tsx';
import { loadKept, saveKept, studyDeck } from './study.ts';

interface Props {
  deck: Deck;
  index: CardIndex;
  onChange: (d: Deck) => void;
  /** Mostra la carta nell'anteprima dell'editor. */
  onHover: (c: Card | undefined) => void;
}
const games = (n: number) => (n === 1 ? '1 partita' : `${n} partite`);

/** Consigli di sostituzione: solo per i mazzi che le partite hanno fatto conoscere abbastanza. */
export function Advice({ deck, index, onChange, onHover }: Props) {
  const [studied, setStudied] = useState<StudiedGame[]>();
  const [progress, setProgress] = useState<[number, number]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let on = true;
    studyDeck(deck.id, (a, b) => on && setProgress([a, b]), () => !on).then(
      (l) => on && setStudied(l),
      (e: unknown) => { console.warn('Consigli:', e); if (on) setFailed(true); },
    );
    return () => { on = false; };
  }, [deck.id]);
  const know = useMemo(() => studied && deckKnowledge(deck, index, studied), [deck, index, studied]);
  return (
    <div className="col advice">
      <h3>Consigli <span className="beta">beta</span></h3>
      {failed ? <p className="warn">Non riesco a leggere le partite salvate su questo computer.</p>
        : !know ? <p className="muted" role="status">{progress ? `Studio le tue partite: ${progress[0] + 1} di ${progress[1]}…` : 'Guardo le tue partite…'}</p>
        : know.ready ? <Swaps deck={deck} index={index} studied={studied!} know={know} onChange={onChange} onHover={onHover} />
        : <Learning know={know} />}
    </div>
  );
}

const played = (k: DeckKnowledge) => [k.real ? `${games(k.real)} ${k.real === 1 ? 'tua' : 'tue'}` : '', k.auto ? `${k.real ? k.auto : games(k.auto)} ${k.auto === 1 ? 'automatica' : 'automatiche'}` : ''].filter(Boolean).join(' e ') || 'nessuna partita';

function Learning({ know: k }: { know: DeckKnowledge }) {
  const missing = Math.max(0, Math.ceil(KNOWN.points - k.points));
  const need = Math.ceil(k.cards * KNOWN.coverage);
  return (
    <>
      <p>Non conosco ancora abbastanza bene questo mazzo, quindi per ora non consiglio cambi.</p>
      <div className="playtest-progress"><progress max={1} value={k.progress} aria-label="Quanto conosco il mazzo" /> {Math.floor(k.progress * 100)}%</div>
      <ul className="small">
        <li className={missing ? '' : 'ok'}>{missing ? `Partite contate: ${played(k)}. ${missing === 1 ? 'Ne manca una tua' : `Ne mancano ${missing} tue`}, oppure ${Math.ceil((KNOWN.points - k.points) / KNOWN.auto)} automatiche.` : `Partite contate: ${played(k)}. Bastano.`}</li>
        <li className={k.known >= need ? 'ok' : ''}>Carte viste almeno {KNOWN.seen} volte: {k.known} su {k.cards}, terre escluse. Ne servono {need}.</li>
      </ul>
      {k.unseen.length > 0 && k.points > 0 && <details className="small muted"><summary>Carte ancora da vedere</summary>{k.unseen.map((x) => `${x.name} (${x.seen})`).join(', ')}</details>}
      <p className="muted small">
        Contano le partite finite con questo mazzo di cui c'è il replay e quelle di <b>Prova contro l'IA</b>, che valgono la metà perché a giocare è l'IA.
        {k.old > 0 && ` ${k.old === 1 ? 'Una partita non conta' : `${k.old} partite non contano`}: il mazzo era troppo diverso da adesso.`}
      </p>
    </>
  );
}

const qty = (d: Deck, n: string) => d.cards.find((e) => e.name === n)?.qty ?? 0;

function Swaps({ deck, index, studied, know, onChange, onHover }: Props & { studied: StudiedGame[]; know: DeckKnowledge }) {
  const [kept, setKept] = useState(() => loadKept(deck.id));
  /** L'ultimo cambio fatto da qui, per annullarlo. */
  const [last, setLast] = useState<{ out: string; in: string; art?: string }>();
  const combos = useDeckCombos(deck);
  // I pezzi delle combo di due carte non si toccano; quelli delle altre solo se nelle partite rendono poco.
  const piecesOf = (two: boolean) => (combos.state === 'ready' ? [...new Set(combos.combos.filter((c) => c.twoCard === two).flatMap((c) => c.cards))].filter((n) => qty(deck, n) > 0).join('|') : '');
  const locked = piecesOf(true);
  const pieces = piecesOf(false);
  const waiting = combos.state === 'loading';
  const advice = useMemo(() => (waiting ? undefined : adviseSwaps(deck, index, studied, [...kept, ...locked.split('|')], pieces.split('|'))), [waiting, deck, index, studied, kept, locked, pieces]);
  const keep = (names: string[]) => { saveKept(deck.id, names); setKept(names); };
  const swap = (out: string, into: string) => {
    onChange(addCard(setQty(deck, out, qty(deck, out) - 1), into));
    setLast({ out, in: into, art: deck.art?.[out] });
  };
  const undo = () => {
    if (!last) return;
    const d = addCard(setQty(deck, last.in, qty(deck, last.in) - 1), last.out);
    onChange(last.art ? { ...d, art: { ...d.art, [last.out]: last.art } } : d);
    setLast(undefined);
  };
  // L'annullamento vale finché il cambio c'è ancora.
  const canUndo = last && qty(deck, last.in) > 0;
  return (
    <>
      <p>Conosco bene questo mazzo: ho studiato {played(know)}.{know.real < know.auto && <span className="muted"> Per lo più le ha giocate l'IA, quindi i consigli dipendono anche da come gioca lei.</span>}</p>
      {canUndo && <div className="notice update"><span>Hai messo {last.in} al posto di {last.out}.</span><button onClick={undo}>Annulla</button></div>}
      {!advice ? <p className="muted" role="status">Controllo le combo del mazzo, per non toglierne i pezzi…</p> : (
        <>
          {advice.needs.length > 0 && <><b className="small">Che cosa manca</b><ul className="small">{advice.needs.map((n) => <li key={n.need}>{n.why}</li>)}</ul></>}
          {advice.swaps.length === 0 && <p>{advice.unmatched.length ? 'Qualche carta ha reso meno delle altre, ma non ho un cambio migliore da proporre.' : 'Non ho cambi da consigliare: nelle partite nessuna carta ha reso chiaramente meno delle altre.'}</p>}
          {advice.swaps.map((s) => <Row key={s.out} s={s} index={index} onHover={onHover} onSwap={(n) => swap(s.out, n)} onKeep={() => keep([...kept, s.out])} />)}
          {advice.unmatched.length > 0 && <p className="small">Restano spesso in mano, ma sono carte forti o non ho trovato di meglio, quindi non propongo un cambio: {advice.unmatched.join(', ')}.</p>}
          {advice.weakest.length > 0 && (
            <details className="small"><summary>Le carte rimaste più spesso ferme in mano</summary>
              <ul>{advice.weakest.map((w) => <li key={w.name}>{w.name}: {w.idle} {w.idle === 1 ? 'volta' : 'volte'} su {w.seen}</li>)}</ul>
              <p className="muted">Ferma vuol dire tenuta in mano per almeno {IDLE_TURNS} turni e mai giocata.</p>
            </details>
          )}
          {locked && <p className="small muted">Non propongo di togliere i pezzi delle combo di due carte: {locked.split('|').join(', ')}.</p>}
          {advice.swaps.length > 0 && <p className="muted small">Sono pochi cambi alla volta: gioca qualche partita prima di farne altri, così si vede se sono serviti. Le carte proposte sono gestite dal motore e, da sole, non alzano la fascia del mazzo; non controllo se formano combo nuove.</p>}
        </>
      )}
      {kept.length > 0 && <p className="small muted">Non propongo di togliere: {kept.map((n) => <button key={n} className="link" title="Torna a considerarla nei consigli" onClick={() => keep(kept.filter((x) => x !== n))}>{n} ✕</button>)}</p>}
    </>
  );
}

function Row({ s, index, onHover, onSwap, onKeep }: { s: Swap; index: CardIndex; onHover: (c: Card | undefined) => void; onSwap: (name: string) => void; onKeep: () => void }) {
  const out = index.get(s.out);
  return (
    <div className="swap">
      <div className="swap-out" onMouseEnter={() => onHover(out)}>
        <div className="swap-name"><span className="muted small">{s.optional ? 'Facoltativo: togli' : 'Togli'}</span> <b>{s.out}</b> <ManaCost cost={out?.manaCost ?? ''} /></div>
        {s.outWhy.map((w) => <p key={w} className="small muted">{w}</p>)}
        <button className="link small" onClick={onKeep}>No, tienila</button>
      </div>
      <ul>
        {s.ins.map((x) => (
          <li key={x.name} onMouseEnter={() => onHover(index.get(x.name))}>
            <div><div className="swap-name"><b>{x.name}</b> <ManaCost cost={index.get(x.name)?.manaCost ?? ''} /></div><p className="small muted">{x.why.join(', ')}</p>{x.differs && <p className="small differs">{x.differs}</p>}</div>
            <button className="small" title={`Metti ${x.name} al posto di ${s.out}`} onClick={() => onSwap(x.name)}>Scambia</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
