import { contextBridge, ipcRenderer } from 'electron';
import type { IpcRendererEvent } from 'electron';
import { DESKTOP_CHANNELS } from '../shared/desktop';
import type { TypeshiBridge, WorkspaceChooseResult, WorkspaceInfo } from '../shared/desktop';
import type { AgentCredentials } from '../shared/types';

const bridge: TypeshiBridge = {
  isDesktop: true,
  platform: process.platform,
  window: {
    minimize: () => ipcRenderer.invoke(DESKTOP_CHANNELS.windowMinimize) as Promise<void>,
    toggleMaximize: () =>
      ipcRenderer.invoke(DESKTOP_CHANNELS.windowToggleMaximize) as Promise<void>,
    close: () => ipcRenderer.invoke(DESKTOP_CHANNELS.windowClose) as Promise<void>,
    onMaximizeChange: (listener: (maximized: boolean) => void): (() => void) => {
      const handler = (_event: IpcRendererEvent, maximized: unknown): void => {
        listener(Boolean(maximized));
      };
      ipcRenderer.on(DESKTOP_CHANNELS.windowMaximizeChange, handler);
      return () => ipcRenderer.removeListener(DESKTOP_CHANNELS.windowMaximizeChange, handler);
    },
  },
  workspace: {
    info: () => ipcRenderer.invoke(DESKTOP_CHANNELS.workspaceInfo) as Promise<WorkspaceInfo>,
    choose: () =>
      ipcRenderer.invoke(DESKTOP_CHANNELS.workspaceChoose) as Promise<WorkspaceChooseResult>,
    reveal: () => ipcRenderer.invoke(DESKTOP_CHANNELS.workspaceReveal) as Promise<void>,
  },
  credentials: {
    load: () =>
      ipcRenderer.invoke(DESKTOP_CHANNELS.credentialsLoad) as Promise<AgentCredentials | null>,
    save: (credentials: AgentCredentials) =>
      ipcRenderer.invoke(DESKTOP_CHANNELS.credentialsSave, credentials) as Promise<void>,
    clear: () => ipcRenderer.invoke(DESKTOP_CHANNELS.credentialsClear) as Promise<void>,
  },
};

contextBridge.exposeInMainWorld('typeshi', bridge);
