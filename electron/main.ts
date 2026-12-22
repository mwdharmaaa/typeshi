import { app, BrowserWindow, Menu, safeStorage } from 'electron';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { AgentConfigError, readAgentConfig } from '../server/agent/agent-config.ts';
import type { AgentConfig } from '../server/agent/agent-config.ts';
import { startStudioServer } from '../server/app-server.ts';
import type { RunningStudioServer } from '../server/app-server.ts';
import { DESKTOP_CHANNELS } from '../shared/desktop';
import { readAppState, writeAppState } from './lib/app-state.ts';
import { CredentialStore } from './lib/credentials-store.ts';
import { registerDesktopIpc } from './lib/ipc.ts';
import { LaunchArgError, parseLaunchArgs } from './lib/launch-args.ts';
import type { LaunchArgs } from './lib/launch-args.ts';
import { defaultWorkspacePath, ensureWorkspaceDirectory } from './lib/workspace.ts';

const HELP_TEXT = `Typeshi - AI writes the code, you type it back.

Usage: typeshi [workspace] [options]

Options:
  -w, --workspace <dir>   Open a specific workspace folder
  -p, --port <port>       Studio server port (0 picks an ephemeral port)
  -v, --version           Print the version
  -h, --help              Show this help
`;

const userDataDir = process.env.TYPESHI_USER_DATA_DIR?.trim();
if (userDataDir) app.setPath('userData', path.resolve(userDataDir));

if (process.env.TYPESHI_DISABLE_SANDBOX === '1') {
  app.commandLine.appendSwitch('no-sandbox');
  app.commandLine.appendSwitch('disable-dev-shm-usage');
}
if (process.env.TYPESHI_DISABLE_GPU === '1') {
  app.commandLine.appendSwitch('disable-gpu');
}

function loadLaunchArgs(): LaunchArgs | null {
  try {
    return parseLaunchArgs(process.argv, {
      cwd: process.cwd(),
      ignorePaths: ['.', app.getAppPath(), path.resolve(process.cwd())],
    });
  } catch (error) {
    if (error instanceof LaunchArgError) {
      console.error(`typeshi: ${error.message}`);
      app.exit(2);
      return null;
    }
    throw error;
  }
}

const launchArgs = loadLaunchArgs();
let mainWindow: BrowserWindow | null = null;
let runningServer: RunningStudioServer | null = null;
let workspaceRoot = '';
let stateFilePath = '';
let shuttingDown = false;

function loadAgentConfig(): AgentConfig {
  try {
    return readAgentConfig(process.env);
  } catch (error) {
    const message = error instanceof AgentConfigError ? error.message : String(error);
    console.error(`[config] ${message}`);
    console.error('[config] falling back to offline demo mode');
    return readAgentConfig({});
  }
}

async function listenStudio(options: {
  agentConfig: AgentConfig;
  distDir: string;
  port: number;
}): Promise<RunningStudioServer> {
  const shared = {
    workspaceRoot: () => workspaceRoot,
    agentConfig: options.agentConfig,
    distDir: options.distDir,
    runtimeRoot: app.getAppPath(),
  };

  try {
    return await startStudioServer({ ...shared, host: '127.0.0.1', port: options.port });
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? error.code : null;
    if (options.port !== 0 && code === 'EADDRINUSE') {
      console.warn(`[typeshi] port ${options.port} is busy, picking an ephemeral port`);
      return startStudioServer({ ...shared, host: '127.0.0.1', port: 0 });
    }
    throw error;
  }
}

function notifyMaximize(window: BrowserWindow, maximized: boolean): void {
  if (!window.isDestroyed()) {
    window.webContents.send(DESKTOP_CHANNELS.windowMaximizeChange, maximized);
  }
}

function createWindow(studioUrl: string): BrowserWindow {
  const appRoot = app.getAppPath();
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    show: false,
    frame: false,
    backgroundColor: '#0a0a0a',
    title: 'Typeshi',
    icon: path.join(appRoot, 'assets', 'logo', 'logo.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  window.on('maximize', () => notifyMaximize(window, true));
  window.on('unmaximize', () => notifyMaximize(window, false));
  window.once('ready-to-show', () => window.show());
  window.on('closed', () => {
    if (mainWindow === window) mainWindow = null;
  });

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (url !== studioUrl && !url.startsWith(`${studioUrl}/`)) event.preventDefault();
  });

  void window.loadURL(studioUrl);
  return window;
}

async function persistState(port: number): Promise<void> {
  await writeAppState(stateFilePath, { workspace: workspaceRoot, port });
}

async function setWorkspaceRoot(next: string): Promise<void> {
  const resolved = path.resolve(next);
  await ensureWorkspaceDirectory(resolved, null);
  workspaceRoot = resolved;
  if (runningServer) await persistState(runningServer.port);
}

async function bootstrap(): Promise<void> {
  if (!launchArgs) return;
  const appRoot = app.getAppPath();
  stateFilePath = path.join(app.getPath('userData'), 'state.json');
  const state = await readAppState(stateFilePath);
  const defaultDir = defaultWorkspacePath(app.getPath('documents'));
  const starterDir = path.join(appRoot, 'workspace');

  workspaceRoot = path.resolve(launchArgs.workspace ?? state.workspace ?? defaultDir);
  await ensureWorkspaceDirectory(workspaceRoot, workspaceRoot === defaultDir ? starterDir : null);
  await mkdir(app.getPath('userData'), { recursive: true, mode: 0o700 });

  const server = await listenStudio({
    agentConfig: loadAgentConfig(),
    distDir: path.join(appRoot, 'dist'),
    port: launchArgs.port ?? state.port ?? 0,
  });
  runningServer = server;
  await persistState(server.port);

  const credentialStore = new CredentialStore(
    path.join(app.getPath('userData'), 'agent-credentials.json'),
    {
      isAvailable: () => safeStorage.isEncryptionAvailable(),
      encrypt: (plainText) => safeStorage.encryptString(plainText),
      decrypt: (payload) => safeStorage.decryptString(payload),
    },
  );

  registerDesktopIpc({
    getWindow: () => mainWindow,
    getWorkspaceRoot: () => workspaceRoot,
    setWorkspaceRoot,
    credentialStore,
  });

  Menu.setApplicationMenu(null);
  mainWindow = createWindow(server.url);
}

function startApplication(): void {
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }

  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    void bootstrap().catch((error: unknown) => {
      console.error('[typeshi] failed to start', error);
      app.exit(1);
    });
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0 && runningServer) {
      mainWindow = createWindow(runningServer.url);
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('before-quit', (event) => {
    if (shuttingDown || !runningServer) return;
    event.preventDefault();
    shuttingDown = true;
    const server = runningServer;
    runningServer = null;
    void server.close().finally(() => app.quit());
  });
}

if (launchArgs?.help) {
  process.stdout.write(HELP_TEXT);
  app.exit(0);
} else if (launchArgs?.version) {
  process.stdout.write(`Typeshi v${app.getVersion()}\n`);
  app.exit(0);
} else if (!launchArgs) {
  app.exit(2);
} else {
  startApplication();
}
