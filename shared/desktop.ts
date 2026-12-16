import type { AgentCredentials } from './types.ts';

export type WorkspaceInfo = {
  path: string;
  name: string;
};

export type WorkspaceChooseResult = {
  changed: boolean;
};

export type TypeshiBridge = {
  isDesktop: true;
  platform: string;
  window: {
    minimize: () => Promise<void>;
    toggleMaximize: () => Promise<void>;
    close: () => Promise<void>;
    onMaximizeChange: (listener: (maximized: boolean) => void) => () => void;
  };
  workspace: {
    info: () => Promise<WorkspaceInfo>;
    choose: () => Promise<WorkspaceChooseResult>;
    reveal: () => Promise<void>;
  };
  credentials: {
    load: () => Promise<AgentCredentials | null>;
    save: (credentials: AgentCredentials) => Promise<void>;
    clear: () => Promise<void>;
  };
};

export const DESKTOP_CHANNELS = {
  windowMinimize: 'typeshi:window-minimize',
  windowToggleMaximize: 'typeshi:window-toggle-maximize',
  windowClose: 'typeshi:window-close',
  windowMaximizeChange: 'typeshi:window-maximize-change',
  workspaceInfo: 'typeshi:workspace-info',
  workspaceChoose: 'typeshi:workspace-choose',
  workspaceReveal: 'typeshi:workspace-reveal',
  credentialsLoad: 'typeshi:credentials-load',
  credentialsSave: 'typeshi:credentials-save',
  credentialsClear: 'typeshi:credentials-clear',
} as const;
