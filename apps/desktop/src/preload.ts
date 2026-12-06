import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge } from './bridge.ts';

const bridge: DesktopBridge = {
  getCards: () => ipcRenderer.invoke('cards:get'),
  syncCards: () => ipcRenderer.invoke('cards:sync'),
  onSyncProgress: (cb) => {
    const listener = (_e: unknown, p: Parameters<typeof cb>[0]) => cb(p);
    ipcRenderer.on('cards:progress', listener);
    return () => ipcRenderer.removeListener('cards:progress', listener);
  },
  version: process.env.IAC_VERSION ?? '',
};

contextBridge.exposeInMainWorld('iacDesktop', bridge);
