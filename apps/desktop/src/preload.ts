import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge } from './bridge.ts';

const bridge: DesktopBridge = {
  getCards: () => ipcRenderer.invoke('cards:get'),
  syncCards: () => ipcRenderer.invoke('cards:sync'),
  updateBanList: () => ipcRenderer.invoke('cards:banlist'),
  onSyncProgress: (cb) => {
    const listener = (_e: unknown, p: Parameters<typeof cb>[0]) => cb(p);
    ipcRenderer.on('cards:progress', listener);
    return () => ipcRenderer.removeListener('cards:progress', listener);
  },
  version: process.env.IAC_VERSION ?? '',
  getUpdateStatus: () => ipcRenderer.invoke('update:get'),
  onUpdateStatus: (cb) => {
    const listener = (_e: unknown, s: Parameters<typeof cb>[0]) => cb(s);
    ipcRenderer.on('update:status', listener);
    return () => ipcRenderer.removeListener('update:status', listener);
  },
  installUpdate: () => ipcRenderer.invoke('update:install'),
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  archidektDecks: (user) => ipcRenderer.invoke('archidekt:list', user),
  archidektDeck: (id) => ipcRenderer.invoke('archidekt:deck', id),
  deckCombos: (deck) => ipcRenderer.invoke('spellbook:combos', deck),
  reportIssue: (entry, game) => ipcRenderer.invoke('report:add', entry, game),
  openReports: () => ipcRenderer.invoke('report:open'),
};

contextBridge.exposeInMainWorld('iacDesktop', bridge);
