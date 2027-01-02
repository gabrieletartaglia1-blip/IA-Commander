import { useCallback, useEffect, useState } from 'react';
import type { ArtChoices, BanListChanges, CardDbFile } from '@iac/cards';
import { applyBanList, CardIndex, fetchCommanderBanList, needsBanListCheck, needsRefresh } from '@iac/cards';
import type { Deck } from '@iac/deck';

export interface CardData {
  index: CardIndex;
  /** true se stiamo usando il piccolo pool di esempio. */
  sample: boolean;
}

import { androidBridge } from './android.ts';
import type { DesktopBridge, UpdateStatus } from '../../desktop/src/bridge.ts';
import type { SyncProgress } from '../../../packages/cards/src/bulk.ts';
export type { SyncProgress, UpdateStatus };

/** Le funzioni dell'app installata, su PC o Android; nel browser non c'è. */
export const desktop: DesktopBridge | undefined = (window as unknown as { iacDesktop?: DesktopBridge }).iacDesktop ?? androidBridge();
export const onAndroid = desktop?.platform === 'android';

async function fetchDb(file: string, reload: boolean): Promise<CardDbFile | undefined> {
  const res = await fetch(`./${file}`, { cache: reload ? 'no-cache' : 'default' });
  if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return undefined;
  return (await res.json()) as CardDbFile;
}

const todayUtc = () => new Date().toISOString().slice(0, 10);

export function useCardData() {
  const [data, setData] = useState<CardData>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<SyncProgress>();
  const [banNews, setBanNews] = useState<BanListChanges>();

  useEffect(() => desktop?.onSyncProgress(setProgress), []);

  const loadSample = useCallback(async (reload: boolean) => {
    const sample = await fetchDb('cards.sample.json', reload);
    if (!sample) throw new Error('Nessun database delle carte trovato.');
    setData({ index: new CardIndex(sample), sample: true });
  }, []);

  const desktopSync = useCallback(async () => {
    setProgress({ phase: 'meta', loaded: 0 });
    try {
      const json = await desktop!.syncCards();
      setData({ index: new CardIndex(JSON.parse(json) as CardDbFile), sample: false });
    } finally {
      setProgress(undefined);
    }
  }, []);

  /** Controlla la ban list di Commander (una volta al giorno) e la applica alle carte caricate. */
  const checkBanList = useCallback(async (db: CardDbFile) => {
    if (!needsBanListCheck(db, todayUtc())) return;
    let res: { db: CardDbFile; changes: BanListChanges } | undefined;
    if (desktop) {
      if (!desktop.updateBanList) return;
      const out = await desktop.updateBanList();
      if (out) res = { db: JSON.parse(out.json) as CardDbFile, changes: out.changes };
    } else {
      res = applyBanList(db, await fetchCommanderBanList(), new Date().toISOString());
    }
    if (!res || (!res.changes.banned.length && !res.changes.unbanned.length)) return;
    setData({ index: new CardIndex(res.db), sample: false });
    setBanNews(res.changes);
  }, []);

  const load = useCallback(async (reload = false) => {
    setLoading(true);
    setError(undefined);
    try {
      if (desktop) {
        const saved = reload ? null : await desktop.getCards();
        if (saved) {
          const db = JSON.parse(saved) as CardDbFile;
          setData({ index: new CardIndex(db), sample: false });
          setLoading(false);
          // È uscito un set nuovo o i dati sono vecchi: aggiorno in sottofondo.
          // Anche se mancano le stampe (database di una versione precedente), per scegliere le illustrazioni.
          if (needsRefresh(db, todayUtc()) || !db.sets) await desktopSync().catch(() => undefined);
          else await checkBanList(db).catch(() => undefined);
          return;
        }
        try {
          await desktopSync();
        } catch (e) {
          setError(`Non riesco a scaricare le carte (${String(e instanceof Error ? e.message : e).replace(/^Error invoking remote method '[^']+': /, '')}). Controlla la connessione e premi "Aggiorna carte".`);
          if (!reload) await loadSample(false);
        }
        return;
      }
      const full = await fetchDb('cards.json', reload).catch(() => undefined);
      if (full) {
        setData({ index: new CardIndex(full), sample: false });
        setLoading(false);
        await checkBanList(full).catch(() => undefined);
      } else await loadSample(reload);
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setLoading(false);
    }
  }, [desktopSync, loadSample, checkBanList]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, error, loading: loading || !!progress, progress, reload: () => load(true), banNews, dismissBanNews: () => setBanNews(undefined) };
}

const KEY = 'iac.decks.v1';

export function loadDecks(): Deck[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Deck[];
  } catch {
    return [];
  }
}

export function useDecks() {
  const [decks, setDecks] = useState<Deck[]>(loadDecks);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(decks));
  }, [decks]);
  const save = (d: Deck) => setDecks((ds) => (ds.some((x) => x.id === d.id) ? ds.map((x) => (x.id === d.id ? d : x)) : [d, ...ds]));
  const remove = (id: string) => setDecks((ds) => ds.filter((x) => x.id !== id));
  return { decks, save, remove };
}

const ART_KEY = 'iac.art.v1';

function loadArt(): ArtChoices {
  try {
    const v = JSON.parse(localStorage.getItem(ART_KEY) ?? '{}') as Partial<ArtChoices> | null;
    return { cards: v?.cards ?? {}, tokens: v?.tokens ?? {} };
  } catch {
    return { cards: {}, tokens: {} };
  }
}

/** Le immagini di carte e pedine scelte nel menù Immagini. Senza `value` si torna a quella predefinita. */
export function useArt() {
  const [art, setArt] = useState<ArtChoices>(loadArt);
  useEffect(() => {
    localStorage.setItem(ART_KEY, JSON.stringify(art));
  }, [art]);
  const choose = (kind: keyof ArtChoices, key: string, value: string | undefined) =>
    setArt((a) => {
      const { [key]: _old, ...rest } = a[kind];
      return { ...a, [kind]: value ? { ...rest, [key]: value } : rest };
    });
  return { art, choose };
}

/** Stato dell'aggiornamento automatico dell'app desktop. */
export function useAppUpdate() {
  const [status, setStatus] = useState<UpdateStatus>({ state: 'idle' });
  useEffect(() => {
    if (!desktop) return;
    void desktop.getUpdateStatus().then(setStatus);
    return desktop.onUpdateStatus(setStatus);
  }, []);
  return { status, install: () => desktop?.installUpdate(), check: () => desktop?.checkForUpdates() };
}
