import { app, BrowserWindow, ipcMain, net, shell } from 'electron';
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { syncCards } from '../../../packages/cards/src/node-sync.ts';
import { applyBanList, fetchCommanderBanList } from '../../../packages/cards/src/banlist.ts';
import type { CardDbFile } from '../../../packages/cards/src/types.ts';
import { fetchArchidektDeck, fetchArchidektDecks } from '../../../packages/deck/src/archidekt.ts';
import { fetchDeckCombos, type ComboDeckList } from '../../../packages/deck/src/spellbook.ts';
import { prepareBeta } from './beta.ts';
import { setupAutoUpdate } from './updater.ts';

const cardsPath = () => join(app.getPath('userData'), 'cards.json');
let syncing: Promise<string> | undefined;

ipcMain.handle('cards:get', async () => (existsSync(cardsPath()) ? readFile(cardsPath(), 'utf8') : null));

ipcMain.handle('cards:sync', (event) => {
  // Una sola sincronizzazione alla volta.
  syncing ??= (async () => {
    try {
      const db = await syncCards({ inputPath: process.env.IAC_BULK_FILE, onProgress: (p) => event.sender.send('cards:progress', p) });
      const json = JSON.stringify(db);
      const tmp = `${cardsPath()}.tmp`;
      await writeFile(tmp, json);
      await rename(tmp, cardsPath());
      return json;
    } finally {
      syncing = undefined;
    }
  })();
  return syncing;
});

// net.fetch usa la rete di Chromium, come un normale browser.
const netFetch = ((url: string, init?: RequestInit) => net.fetch(url, init)) as typeof fetch;

// Ban list di Commander: piccola ricerca su Scryfall, applicata al database salvato.
ipcMain.handle('cards:banlist', async () => {
  if (syncing) await syncing.catch(() => undefined);
  if (!existsSync(cardsPath())) return null;
  const banned = await fetchCommanderBanList(netFetch);
  const db = JSON.parse(await readFile(cardsPath(), 'utf8')) as CardDbFile;
  const res = applyBanList(db, banned, new Date().toISOString());
  const json = JSON.stringify(res.db);
  const tmp = `${cardsPath()}.tmp`;
  await writeFile(tmp, json);
  await rename(tmp, cardsPath());
  return { json, changes: res.changes };
});

// Archidekt: dal processo principale, perché la pagina non può chiamarlo (CORS).
ipcMain.handle('archidekt:list', (_e, user: string) => fetchArchidektDecks(String(user), netFetch));
ipcMain.handle('archidekt:deck', (_e, id: number) => fetchArchidektDeck(Number(id), netFetch));

// Commander Spellbook: le combo del mazzo, sempre dal processo principale per il CORS.
ipcMain.handle('spellbook:combos', (_e, deck: ComboDeckList) => fetchDeckCombos(deck, netFetch));

// Segnalazioni: un file di testo nei Documenti, facile da trovare e da mandare; le partite in una sottocartella.
const reportsDir = () => join(app.getPath('documents'), 'IA Commander');
ipcMain.handle('report:add', async (_e, entry: string, game?: { name: string; json: string }) => {
  const dir = reportsDir();
  await mkdir(join(dir, 'partite'), { recursive: true });
  await appendFile(join(dir, 'segnalazioni.txt'), String(entry).replace(/\r?\n/g, '\r\n'), 'utf8');
  if (game && /^[\w.-]+\.json$/.test(game.name)) await writeFile(join(dir, 'partite', game.name), String(game.json), 'utf8');
  return join(dir, 'segnalazioni.txt');
});
ipcMain.handle('report:open', async () => {
  await mkdir(reportsDir(), { recursive: true });
  await shell.openPath(reportsDir());
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#14161c',
    title: 'IA Commander',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.setMenuBarVisibility(false);
  win.once('ready-to-show', () => win.show());
  // I link esterni (Scryfall, ecc.) si aprono nel browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (url.startsWith('https://')) void shell.openExternal(url);
    }
  });
  void win.loadFile(join(__dirname, '../web/index.html'));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else if (!prepareBeta()) {
  app.exit(1);
} else {
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) {
      if (w.isMinimized()) w.restore();
      w.focus();
    }
  });
  app.whenReady().then(() => {
    process.env.IAC_VERSION = app.getVersion();
    createWindow();
    setupAutoUpdate(() => BrowserWindow.getAllWindows()[0]?.webContents);
    app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
  });
  app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
}
