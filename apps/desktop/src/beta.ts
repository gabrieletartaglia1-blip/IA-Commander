import { app, dialog } from 'electron';
import { closeSync, cpSync, existsSync, openSync, renameSync, rmSync } from 'node:fs';
import { basename, join } from 'node:path';

/** La versione di prova (vedi electron-builder.beta.cjs): ha i suoi dati e non si aggiorna da sola. */
export const isBeta = () => app.getVersion().endsWith('-beta');

/** Mazzi, statistiche e scelte; partita in sospeso, replay e partite studiate; le carte già scaricate. */
const DATA = ['Local Storage', 'IndexedDB', 'cards.json'];

/** Un database di Chromium è in uso se il suo file LOCK non si apre (solo su Windows, dove il blocco vale per tutti). */
function inUse(dir: string): boolean {
  const lock = join(dir, 'Local Storage', 'leveldb', 'LOCK');
  if (!existsSync(lock)) return false;
  try {
    closeSync(openSync(lock, 'r+'));
    return false;
  } catch {
    return true;
  }
}

/**
 * Al primo avvio la beta parte da una copia dei dati dell'app normale, che restano come sono.
 * Va chiamata prima che Electron apra i suoi archivi. Falso se bisogna chiudere e riprovare.
 */
export function prepareBeta(): boolean {
  if (!isBeta()) return true;
  const from = join(app.getPath('appData'), 'IA Commander');
  const to = app.getPath('userData');
  if (!existsSync(from) || existsSync(join(to, 'Local Storage'))) return true;
  if (inUse(from)) {
    dialog.showErrorBox('IA Commander Beta', 'Al primo avvio la beta copia i mazzi e le partite da IA Commander. Chiudi IA Commander e riapri la beta.');
    return false;
  }
  const tmp = join(to, 'copia');
  try {
    rmSync(tmp, { recursive: true, force: true });
    for (const d of DATA) if (existsSync(join(from, d))) cpSync(join(from, d), join(tmp, d), { recursive: true, filter: (f) => basename(f) !== 'LOCK' });
    // "Local Storage" per ultimo: finché manca, la copia non è finita e si rifà.
    for (const d of [...DATA].reverse()) {
      if (!existsSync(join(tmp, d))) continue;
      rmSync(join(to, d), { recursive: true, force: true });
      renameSync(join(tmp, d), join(to, d));
    }
    rmSync(tmp, { recursive: true, force: true });
    return true;
  } catch (e) {
    dialog.showErrorBox('IA Commander Beta', `Non riesco a copiare i dati di IA Commander: ${(e as Error).message}\nI dati originali non sono stati toccati. Riapri la beta per riprovare.`);
    return false;
  }
}
