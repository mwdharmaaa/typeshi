import { dialog, ipcMain, shell } from 'electron';
import type { BrowserWindow, IpcMainInvokeEvent } from 'electron';
import path from 'node:path';
import { DESKTOP_CHANNELS } from '../../shared/desktop';
import type { WorkspaceChooseResult, WorkspaceInfo } from '../../shared/desktop';
import { normalizeStoredCredentials } from '../../shared/credentials';
import type { AgentCredentials } from '../../shared/types';
import type { CredentialStore } from './credentials-store';
import { workspaceInfo } from './workspace';

export type DesktopIpcOptions = {
  getWindow: () => BrowserWindow | null;
  getWorkspaceRoot: () => string;
  setWorkspaceRoot: (next: string) => Promise<void>;
  credentialStore: CredentialStore;
};

function assertTrustedSender(event: IpcMainInvokeEvent, window: BrowserWindow | null): BrowserWindow {
  if (!window || window.isDestroyed() || event.sender !== window.webContents) {
    throw new Error('Untrusted IPC sender');
  }
  return window;
}

export function registerDesktopIpc(options: DesktopIpcOptions): void {
  const { getWindow, getWorkspaceRoot, setWorkspaceRoot, credentialStore } = options;

  const trusted = (event: IpcMainInvokeEvent): BrowserWindow =>
    assertTrustedSender(event, getWindow());

  ipcMain.handle(DESKTOP_CHANNELS.windowMinimize, (event) => {
    trusted(event).minimize();
  });

  ipcMain.handle(DESKTOP_CHANNELS.windowToggleMaximize, (event) => {
    const window = trusted(event);
    if (window.isMaximized()) window.unmaximize();
    else window.maximize();
  });

  ipcMain.handle(DESKTOP_CHANNELS.windowClose, (event) => {
    trusted(event).close();
  });

  ipcMain.handle(DESKTOP_CHANNELS.workspaceInfo, (event): WorkspaceInfo => {
    trusted(event);
    return workspaceInfo(getWorkspaceRoot());
  });

  ipcMain.handle(DESKTOP_CHANNELS.workspaceChoose, async (event): Promise<WorkspaceChooseResult> => {
    const window = trusted(event);
    const result = await dialog.showOpenDialog(window, {
      title: 'Choose Typeshi workspace',
      defaultPath: getWorkspaceRoot(),
      properties: ['openDirectory', 'createDirectory'],
    });

    if (result.canceled || result.filePaths.length === 0) return { changed: false };

    const target = path.resolve(result.filePaths[0] ?? '');
    const current = path.resolve(getWorkspaceRoot());
    if (!target || target === current) return { changed: false };

    await setWorkspaceRoot(target);
    return { changed: true };
  });

  ipcMain.handle(DESKTOP_CHANNELS.workspaceReveal, async (event) => {
    trusted(event);
    const error = await shell.openPath(getWorkspaceRoot());
    if (error) throw new Error(error);
  });

  ipcMain.handle(DESKTOP_CHANNELS.credentialsLoad, async (event): Promise<AgentCredentials | null> => {
    trusted(event);
    return credentialStore.load();
  });

  ipcMain.handle(DESKTOP_CHANNELS.credentialsSave, async (event, value: unknown): Promise<void> => {
    trusted(event);
    const credentials = normalizeStoredCredentials(value);
    if (!credentials) throw new Error('Incomplete agent credentials');
    await credentialStore.save(credentials);
  });

  ipcMain.handle(DESKTOP_CHANNELS.credentialsClear, async (event): Promise<void> => {
    trusted(event);
    await credentialStore.clear();
  });
}
