/** Pezzi dell'app Android che non toccano la pagina, così si provano con i test. */

/** Il file che accompagna ogni Release e dice qual è l'ultimo APK (lo scrive apps/android/manifest.mjs). */
export const ANDROID_MANIFEST_URL = 'https://github.com/gabrieletartaglia1-blip/IA-Commander/releases/latest/download/android.json';

export interface AndroidRelease {
  version: string;
  url: string;
  sha256: string;
  size: number;
}

/** L'indirizzo che fa fare la richiesta al telefono. Il corpo va nell'indirizzo: Android non passa quello delle POST. */
export function netUrl(origin: string, url: string, init?: RequestInit): string {
  const q = new URLSearchParams({ u: url });
  const headers = new Headers(init?.headers);
  if (init?.method && init.method !== 'GET') q.set('m', init.method);
  if (typeof init?.body === 'string') q.set('b', init.body);
  for (const [k, name] of [['a', 'accept'], ['c', 'content-type']]) {
    const v = headers.get(name);
    if (v) q.set(k, v);
  }
  return `${origin}/__net?${q}`;
}

/** `a` è una versione più nuova di `b`? (numeri separati da punti) */
export function isNewer(a: string, b: string): boolean {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d > 0;
  }
  return false;
}

/** Il testo in pezzi di al massimo `size` caratteri, senza spezzare i caratteri che ne occupano due. */
export function* pieces(text: string, size: number): Generator<string> {
  for (let i = 0; i < text.length; ) {
    let end = Math.min(i + size, text.length);
    const last = text.charCodeAt(end - 1);
    if (end < text.length && last >= 0xd800 && last <= 0xdbff) end--;
    yield text.slice(i, end);
    i = end;
  }
}
