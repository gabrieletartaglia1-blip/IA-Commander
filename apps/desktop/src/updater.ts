import { app, ipcMain, type WebContents } from 'electron';
import { autoUpdater } from 'electron-updater';
import { isBeta } from './beta.ts';
import type { UpdateStatus } from './bridge.ts';

const CHECK_EVERY_MS = 4 * 60 * 60 * 1000;

/**
 * Aggiornamento automatico dell'app: controlla all'avvio e ogni 4 ore, scarica in
 * sottofondo e avvisa la pagina; l'installazione parte quando l'utente lo chiede
 * (o alla chiusura dell'app).
 */
export function setupAutoUpdate(getTarget: () => WebContents | undefined): void {
  let last: UpdateStatus = { state: 'idle' };
  const send = (s: UpdateStatus) => {
    last = s;
    getTarget()?.send('update:status', s);
  };

  ipcMain.handle('update:get', () => last);
  ipcMain.handle('update:install', () => autoUpdater.quitAndInstall());
  ipcMain.handle('update:check', async () => {
    if (isBeta() || (!app.isPackaged && !process.env.IAC_UPDATE_TEST)) return send({ state: 'latest' });
    await autoUpdater.checkForUpdates().catch(() => undefined); // l'errore arriva dall'evento 'error'
  });

  // In sviluppo non c'è nulla da aggiornare, salvo il test (IAC_UPDATE_TEST + dev-app-update.yml).
  const testing = !!process.env.IAC_UPDATE_TEST;
  // La beta non si aggiorna: la versione pubblicata prenderebbe il suo posto.
  if (isBeta() || (!app.isPackaged && !testing)) return;
  if (testing) autoUpdater.forceDevUpdateConfig = true;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => send({ state: 'checking' }));
  autoUpdater.on('update-not-available', () => send({ state: 'latest' }));
  autoUpdater.on('update-available', (info) => send({ state: 'downloading', version: info.version, percent: 0 }));
  autoUpdater.on('download-progress', (p) => send({ state: 'downloading', version: last.version, percent: p.percent }));
  autoUpdater.on('update-downloaded', (info) => send({ state: 'ready', version: info.version }));
  // Solo la prima riga: il resto sono intestazioni HTTP e stack.
  autoUpdater.on('error', (e) => send({ state: 'error', message: String(e?.message ?? e).split('\n')[0].slice(0, 300) }));

  const check = () => autoUpdater.checkForUpdates().catch(() => undefined);
  setTimeout(check, testing ? 500 : 5_000);
  setInterval(check, CHECK_EVERY_MS);
}
