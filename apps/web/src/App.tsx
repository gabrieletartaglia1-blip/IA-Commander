import { useEffect, useState } from 'react';
import { ReportButton } from './Report.tsx';
import { prepareRandomDecks } from '@iac/engine';
import { DeckList } from './DeckList.tsx';
import { Editor } from './Editor.tsx';
import { Images } from './Images.tsx';
import { Play } from './Play.tsx';
import { SavedNotice } from './SavedNotice.tsx';
import type { SavedGame } from './savegame.ts';
import { Stats } from './Stats.tsx';
import { forgetDeck } from './study.ts';
import { playSound, useMuted } from './sound.ts';
import { desktop, onAndroid, useAppUpdate, useArt, useCardData, useDecks } from './data.ts';

export function App() {
  const { data, error, loading, progress, reload, banNews, dismissBanNews } = useCardData();
  const { decks, save, remove } = useDecks();
  const update = useAppUpdate();
  const [openId, setOpenId] = useState<string>();
  const [playing, setPlaying] = useState(false);
  /** Partita in sospeso da riprendere: vale finché si resta al tavolo. */
  const [saved, setSaved] = useState<SavedGame>();
  const [images, setImages] = useState(false);
  const [stats, setStats] = useState(false);
  /** Il mazzo da provare da solo, se si parte da lì. */
  const [solo, setSolo] = useState(false);
  const { art, choose } = useArt();
  if (data) data.index.art = art;
  const [muted] = useMuted();
  const open = decks.find((d) => d.id === openId);

  // Appena ci sono le carte, prepara a piccoli passi quelle dei mazzi casuali: la prima partita parte subito.
  useEffect(() => {
    if (!data) return;
    const step = prepareRandomDecks(data.index);
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (!step(12)) timer = setTimeout(tick, 4);
    };
    timer = setTimeout(tick, 500);
    return () => clearTimeout(timer);
  }, [data]);

  // Il tasto Indietro di Android: chiude quello che è aperto. Al tavolo e nella schermata iniziale ci pensa il telefono (mette da parte l'app).
  useEffect(() => {
    if (!onAndroid) return;
    (window as unknown as { iacBack: () => boolean }).iacBack = () => {
      const close = document.querySelector<HTMLElement>('.modal-head .link');
      if (close) close.click();
      else if (document.querySelector('.pg') || (!playing && !images && !stats && !openId)) return false;
      else if (playing) setPlaying(false);
      else if (images) setImages(false);
      else if (stats) setStats(false);
      else setOpenId(undefined);
      return true;
    };
  }, [playing, images, stats, openId]);

  // Fuori dalla partita ogni bottone fa un piccolo click.
  useEffect(() => {
    if (playing || muted) return;
    const onClick = (e: MouseEvent) => {
      if (clickable(e.target as Element | null)) playSound('click');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [playing, muted]);

  return (
    <div className="app">
      <ReportButton />
      <header>
        <h1>IA Commander</h1>
        {data && (
          <span className="muted db-info">
            {data.index.size.toLocaleString('it-IT')} carte valide al {new Date(data.index.db.asOf).toLocaleDateString('it-IT')}
            {data.sample && ' · pool di esempio'}
          </span>
        )}
        {data && !playing && <button className="primary" onClick={() => setPlaying(true)}>Gioca una partita</button>}
        {data && !playing && !images && !stats && !open && <button onClick={() => setImages(true)}>Immagini</button>}
        {data && !playing && !images && !stats && !open && <button onClick={() => setStats(true)}>Statistiche</button>}
        <button onClick={reload} disabled={loading}>{loading ? 'Aggiorno…' : 'Aggiorna carte'}</button>
      </header>
      {update.status.state === 'ready' && (
        <div className="notice update">
          <span>È pronta la versione {update.status.version} di IA Commander.{onAndroid && ` ${update.status.message ?? 'Alla fine l\'app si chiude: riaprila tu.'}`}</span>
          <button className="primary" onClick={update.install}>{onAndroid ? 'Aggiorna' : 'Riavvia e aggiorna'}</button>
        </div>
      )}
      {update.status.state === 'installing' && (
        <p className="notice update">Installo la nuova versione: tra qualche secondo l'app si chiude, poi riaprila tu. Se Android o Google Play Protect chiedono conferma, scegli di installare.</p>
      )}
      {update.status.state === 'error' && (
        <div className="notice warn update">
          <span>Non riesco a controllare gli aggiornamenti: {update.status.message}</span>
          <button onClick={update.check}>Riprova</button>
        </div>
      )}
      {update.status.state === 'downloading' && (
        <p className="notice muted">
          Scarico la versione {update.status.version} in sottofondo… {Math.round(update.status.percent ?? 0)}%
        </p>
      )}
      {progress && (
        <div className="notice progress">
          {progress.phase === 'meta' ? 'Contatto Scryfall…' : `Scarico le carte da Scryfall: ${(progress.loaded / 1e6).toFixed(0)}${progress.total ? ` di ${(progress.total / 1e6).toFixed(0)}` : ''} MB`}
          {progress.total ? <progress max={progress.total} value={progress.loaded} /> : <progress />}
          {!data && <div className="muted">È il primo avvio: serve qualche minuto, poi le carte restano {onAndroid ? 'sul telefono. Sono circa 60 MB: meglio con il Wi-Fi, e tieni aperta l\'app' : 'sul computer'}.</div>}
        </div>
      )}
      {data?.sample && !progress && (
        <p className="notice">
          Stai usando un piccolo pool di carte di esempio.{' '}
          {desktop ? 'Premi "Aggiorna carte" per scaricare tutte le carte uscite.' : <>Per avere tutte le carte uscite esegui <code>npm run sync-cards</code>.</>}
        </p>
      )}
      {banNews && (
        <div className="notice update">
          <span>
            Ban list di Commander aggiornata.
            {banNews.banned.length > 0 && <> Ora bandite: {banNews.banned.join(', ')}.</>}
            {banNews.unbanned.length > 0 && <> Non più bandite: {banNews.unbanned.join(', ')}.</>}
          </span>
          <button onClick={dismissBanNews}>OK</button>
        </div>
      )}
      {error && <p className="notice warn">{error}</p>}
      {data && playing && <Play decks={decks} index={data.index} saved={saved} practiceDeck={solo ? open : undefined} onExit={() => { setPlaying(false); setSaved(undefined); setSolo(false); }} />}
      {data && !playing && !open && images && <Images index={data.index} art={art} onChoose={choose} onBack={() => setImages(false)} />}
      {data && !playing && !open && stats && <Stats index={data.index} onBack={() => setStats(false)} />}
      {data && !playing && !open && !images && !stats && <SavedNotice index={data.index} onResume={(g) => { setSaved(g); setPlaying(true); }} />}
      {data && !playing && !open && !images && !stats && <DeckList decks={decks} index={data.index} onOpen={(d) => setOpenId(d.id)} onSave={save} onRemove={(id) => { remove(id); void forgetDeck(id); }} />}
      {data && !playing && open && <Editor deck={open} decks={decks} index={data.index} onPractice={() => { setSolo(true); setPlaying(true); }} onChange={save} onBack={() => setOpenId(undefined)} />}
      <footer className="muted">
        Dati delle carte da <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>. IA Commander è un progetto non ufficiale e gratuito,
        non affiliato a Wizards of the Coast. Magic: The Gathering è un marchio di Wizards of the Coast LLC.
        {desktop?.version && (
          <>
            {' · '}Versione {desktop.version}{' · '}
            {desktop.version.endsWith('-beta') ? 'la beta si aggiorna a mano, con l’installer nuovo' : (
            <button className="link" onClick={update.check} disabled={update.status.state === 'checking' || update.status.state === 'downloading'}>
              {update.status.state === 'checking' ? 'Controllo…' : update.status.state === 'latest' ? 'Hai già l’ultima versione' : 'Controlla aggiornamenti'}
            </button>
            )}
          </>
        )}
      </footer>
    </div>
  );
}

/** Fuori dalla partita suona tutto ciò che si può cliccare: bottoni, mazzi, carte, illustrazioni, selezioni, caselle. */
function clickable(el: Element | null): boolean {
  for (let x = el; x && x !== document.body; x = x.parentElement) {
    if (x instanceof HTMLButtonElement) return !x.disabled;
    if (x instanceof HTMLInputElement) return x.type === 'checkbox' || x.type === 'radio';
    if (x instanceof HTMLTextAreaElement) return false;
    if (x instanceof HTMLSelectElement || x.tagName === 'A' || x.tagName === 'SUMMARY' || x.tagName === 'LABEL') return true;
    if (x.matches('.card-row, .deck-tile, .art-tile, .card-tile, img') || getComputedStyle(x).cursor === 'pointer') return true;
  }
  return false;
}
