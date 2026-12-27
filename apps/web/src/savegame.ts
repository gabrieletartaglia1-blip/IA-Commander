import { useEffect, useRef } from 'react';
import { cloneable, restoreSnapshot, takeSnapshot, type CardObject, type GameState, type PlayerSetup, type ReplayRecorder, type Snapshot } from '@iac/engine';
import type { CardIndex } from '@iac/cards';
import { inStore, REPLAYS, SAVED, transact } from './db.ts';
import { appendReplay, finishReplay } from './replays.ts';

// La partita in corso, salvata da sola in IndexedDB: si ritrova anche dopo aver chiuso l'app.
// Ce n'è una sola. IndexedDB copia l'oggetto tutto insieme, quindi i riferimenti fra stato e memoria del motore restano giusti.

/** Da aumentare se cambia la forma del salvataggio: quelli vecchi non si riaprono. */
const VERSION = 1;
/** Al massimo un salvataggio ogni tanti ms, mentre l'IA gioca. */
const EVERY = 1000;

interface SavedRecord extends Snapshot {
  version: number;
  setups: PlayerSetup[];
}
/** Quello che serve per l'avviso, senza leggere tutta la partita. */
export interface SavedInfo {
  version: number;
  /** L'id della partita: il suo replay non va buttato. */
  id?: string;
  turn: number;
  mine: string;
  foes: string[];
}
export interface SavedGame {
  game: GameState;
  setups: PlayerSetup[];
}

/** I comandanti con il nome breve ("Jodah" per "Jodah, Archmage Eternal"): nell'elenco le virgole separano i giocatori. */
const names = (s: PlayerSetup | undefined) => s?.commanders.map((c) => c.name.split(',')[0]).join(' + ') || 'senza comandante';

/** Il replay della partita al tavolo. L'id arriva alla prima mossa: è quello del riepilogo. */
export interface Recording {
  rec: ReplayRecorder;
  id?: string;
}

/**
 * Salva la partita com'è adesso (mai a metà di un'azione: le azioni del motore non si interrompono).
 * Il pezzo nuovo del replay entra nella stessa operazione: o si salvano tutti e due o nessuno.
 */
async function saveGame(game: GameState, setups: PlayerSetup[], replay?: Recording): Promise<void> {
  const info: SavedInfo = { version: VERSION, ...(replay?.id && { id: replay.id }), turn: game.turn, mine: names(setups[0]), foes: setups.slice(1).map(names) };
  await transact(replay?.id ? [SAVED, REPLAYS] : [SAVED], 'readwrite', (tx) => {
    const s = tx.objectStore(SAVED);
    const rec: SavedRecord = { version: VERSION, setups, ...takeSnapshot(game) };
    try {
      s.put(rec, 'game');
    } catch (e) {
      if ((e as Error).name !== 'DataCloneError') throw e;
      s.put(cloneable(rec), 'game');
    }
    s.put(info, 'info');
    const chunk = replay?.id ? replay.rec.take() : undefined;
    if (chunk) appendReplay(tx, replay!.id!, chunk);
  });
}

export async function deleteSave(): Promise<void> {
  await inStore(SAVED, 'readwrite', (s) => s.clear()).catch(() => undefined);
}

/** L'avviso della partita in sospeso; undefined se non ce n'è (o se il browser non lascia salvare). */
export async function savedInfo(): Promise<SavedInfo | undefined> {
  return inStore<SavedInfo>(SAVED, 'readonly', (s) => s.get('info')).catch(() => undefined);
}

/** Riapre la partita in sospeso. Se non ci riesce lancia un errore con il motivo. */
export async function loadGame(index: CardIndex): Promise<SavedGame> {
  const rec = await inStore<SavedRecord>(SAVED, 'readonly', (s) => s.get('game'));
  if (!rec) throw new Error('Il salvataggio non c\'è più.');
  if (rec.version !== VERSION) throw new Error('È stata salvata con una versione diversa dell\'app.');
  const game = restoreSnapshot(rec);
  refreshArt(game, index);
  return { game, setups: rec.setups };
}

/** Le immagini cambiate nel menù Immagini mentre la partita era in sospeso valgono anche per le carte già in gioco. */
function refreshArt(g: GameState, index: CardIndex) {
  const fix = (o: CardObject) => {
    const c = index.art.cards[o.card.name] ? index.get(o.card.name) : undefined;
    const image = c && c.name === o.card.name ? index.image(c) : undefined;
    if (image && o.image) o.image = image;
  };
  for (const p of g.players) for (const z of [p.library, p.hand, p.graveyard, p.exile, p.commandZone]) z.forEach(fix);
  g.battlefield.forEach((x) => fix(x.obj));
  g.stack.forEach((x) => fix(x.source));
}

/**
 * Salva da solo dopo ogni mossa (`moves` cambia a ogni mossa) e cancella il salvataggio a partita finita.
 * Restituisce la funzione che salva subito: vero se ci è riuscita.
 */
export function useAutosave(game: GameState, setups: PlayerSetup[] | undefined, moves: number, replay?: Recording): () => Promise<boolean> {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const now = useRef(async () => true);
  const save = async () => {
    if (!setups) return true;
    if (game.step === 'gameOver') {
      await deleteSave();
      if (replay) await finishReplay(replay);
      return true;
    }
    try {
      await saveGame(game, setups, replay);
      return true;
    } catch (e) {
      console.warn('Partita non salvata:', e);
      if (!replay) return false;
    }
    // Forse non c'è posto per il replay: la partita conta di più. Il replay riprende dalla prossima mossa.
    replay.rec.restart();
    try {
      await saveGame(game, setups);
      return true;
    } catch {
      return false;
    }
  };
  /** Un salvataggio alla volta: i pezzi del replay vanno scritti in ordine. */
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  now.current = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const p = queue.current.then(save);
    queue.current = p;
    return p;
  };
  useEffect(() => {
    if (game.step === 'gameOver') void now.current();
    else timer.current ??= setTimeout(() => void now.current(), EVERY);
  }, [game, moves]);
  useEffect(() => {
    // La finestra si chiude o passa in secondo piano: non si aspetta il prossimo giro.
    const hide = () => { if (timer.current) void now.current(); };
    const vis = () => { if (document.visibilityState === 'hidden') hide(); };
    window.addEventListener('pagehide', hide);
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearTimeout(timer.current);
      timer.current = undefined;
      window.removeEventListener('pagehide', hide);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);
  return () => now.current();
}
