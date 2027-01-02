/**
 * Sincronizzazione con Scryfall senza Node: serve all'app Android, dove gira in un worker della pagina.
 * Fa lo stesso lavoro di node-sync.ts, ma con gli stream del browser e tenendo in memoria il meno possibile.
 */
import { CardDbBuilder, todayUtc } from './build.ts';
import { fetchBulkMeta, SCRYFALL_HEADERS, type SyncProgress } from './bulk.ts';
import type { CardDbFile, ScryfallCard, ScryfallFace } from './types.ts';

/** Solo i campi che servono: una carta di Scryfall intera pesa molte volte tanto, e il telefono ha poca memoria. */
export function slimCard(c: ScryfallCard): ScryfallCard {
  const image = (u: { normal?: string } | undefined) => (u?.normal ? { normal: u.normal } : undefined);
  const face = (f: ScryfallFace): ScryfallFace => ({
    name: f.name,
    oracle_id: f.oracle_id,
    mana_cost: f.mana_cost,
    type_line: f.type_line,
    oracle_text: f.oracle_text,
    colors: f.colors,
    power: f.power,
    toughness: f.toughness,
    loyalty: f.loyalty,
    defense: f.defense,
    image_uris: image(f.image_uris),
  });
  return {
    id: c.id,
    oracle_id: c.oracle_id,
    name: c.name,
    lang: c.lang,
    layout: c.layout,
    released_at: c.released_at,
    set: c.set,
    set_name: c.set_name,
    collector_number: c.collector_number,
    set_type: c.set_type,
    games: c.games,
    digital: c.digital,
    promo: c.promo,
    variation: c.variation,
    mana_cost: c.mana_cost,
    cmc: c.cmc,
    type_line: c.type_line,
    oracle_text: c.oracle_text,
    colors: c.colors,
    color_identity: c.color_identity,
    power: c.power,
    toughness: c.toughness,
    loyalty: c.loyalty,
    defense: c.defense,
    keywords: c.keywords,
    legalities: { commander: c.legalities.commander },
    card_faces: c.card_faces?.map(face),
    image_uris: image(c.image_uris),
    edhrec_rank: c.edhrec_rank,
    all_parts: c.all_parts?.filter((p) => p.component === 'token').map((p) => ({ id: p.id, component: p.component })),
  };
}

/** Le righe di uno stream di testo UTF-8, compresso con gzip o no. */
async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const first = await reader.read();
  const rest = new ReadableStream<Uint8Array>({
    start(c) {
      if (first.value) c.enqueue(first.value);
      if (first.done) c.close();
    },
    async pull(c) {
      const r = await reader.read();
      if (r.done) c.close();
      else c.enqueue(r.value);
    },
    cancel: (why) => reader.cancel(why),
  });
  const gz = first.value?.[0] === 0x1f && first.value[1] === 0x8b;
  const plain = gz ? rest.pipeThrough(new DecompressionStream('gzip') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>) : rest;
  const text = plain.getReader();
  const decoder = new TextDecoder();
  let tail = '';
  for (;;) {
    const r = await text.read();
    const parts = (tail + (r.done ? decoder.decode() : decoder.decode(r.value, { stream: true }))).split('\n');
    tail = parts.pop()!;
    yield* parts;
    if (r.done) break;
  }
  if (tail) yield tail;
}

export interface WebSyncOptions {
  asOf?: string;
  onProgress?: (p: SyncProgress) => void;
  fetchImpl?: typeof fetch;
}

/** Scarica le carte da Scryfall (file JSON Lines) e genera il database. */
export async function syncCardsWeb(opts: WebSyncOptions = {}): Promise<CardDbFile> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const report = opts.onProgress ?? (() => {});
  report({ phase: 'meta', loaded: 0 });
  const meta = await fetchBulkMeta(fetchImpl);
  const res = await fetchImpl(meta.url, { headers: { 'User-Agent': SCRYFALL_HEADERS['User-Agent'], Accept: '*/*' } });
  if (!res.ok || !res.body) throw new Error(`Download delle carte fallito (HTTP ${res.status}).`);
  const total = meta.size;
  let loaded = 0;
  let last = 0;
  const counted = res.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, c) {
      loaded += chunk.length;
      if (loaded - last > 500_000) report({ phase: 'download', loaded: (last = loaded), total });
      c.enqueue(chunk);
    },
  }));
  const builder = new CardDbBuilder(opts.asOf ?? todayUtc());
  let n = 0;
  for await (const line of readLines(counted)) {
    // Anche il vecchio formato (un array con una carta per riga) si legge così.
    const t = line.trim().replace(/,$/, '');
    if (!t || t === '[' || t === ']') continue;
    builder.add(slimCard(JSON.parse(t) as ScryfallCard));
    n++;
  }
  if (!n) throw new Error('Scryfall ha mandato un file senza carte.');
  const db = builder.build({ sourceUpdatedAt: meta.updated_at });
  report({ phase: 'done', loaded, total });
  return db;
}
