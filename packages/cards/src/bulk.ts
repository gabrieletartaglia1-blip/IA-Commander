/** Dove Scryfall tiene il file con tutte le carte. Usato da tutte le sincronizzazioni (PC, riga di comando, Android). */

export const SCRYFALL_HEADERS = {
  'User-Agent': 'IACommander/0.3 (deck builder; github.com/gabrieletartaglia1-blip/IA-Commander)',
  Accept: 'application/json',
};

export interface SyncProgress {
  phase: 'meta' | 'download' | 'done';
  /** Byte scaricati finora e totali (se noti). */
  loaded: number;
  total?: number;
}

export interface BulkMeta {
  url: string;
  updated_at: string;
  /** Byte da scaricare, se noti. */
  size?: number;
}

interface BulkEntry {
  type?: string;
  download_uri?: string;
  jsonl_download_uri?: string;
  updated_at?: string;
  size?: number;
  compressed_size?: number;
}

export async function fetchBulkMeta(fetchImpl: typeof fetch = fetch): Promise<BulkMeta> {
  // L'elenco dei file bulk: https://scryfall.com/docs/api/bulk-data
  const res = await fetchImpl('https://api.scryfall.com/bulk-data', { headers: SCRYFALL_HEADERS });
  if (!res.ok) throw new Error(`Scryfall non risponde (HTTP ${res.status}).`);
  const text = await res.text();
  let body: { data?: BulkEntry[] };
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`Risposta di Scryfall non leggibile: ${text.slice(0, 200)}`);
  }
  const entry = body.data?.find((d) => d.type === 'default_cards');
  if (!entry) throw new Error(`Scryfall non elenca "default_cards". Tipi disponibili: ${body.data?.map((d) => d.type).join(', ') || 'nessuno'}.`);
  if (entry.jsonl_download_uri) {
    return { url: entry.jsonl_download_uri, updated_at: entry.updated_at ?? '', size: entry.compressed_size };
  }
  if (entry.download_uri) return { url: entry.download_uri, updated_at: entry.updated_at ?? '', size: entry.size };
  throw new Error(`Scryfall non indica dove scaricare "default_cards" (campi: ${Object.keys(entry).join(', ')}).`);
}
