import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { handleApi } from './api.ts';
import type { AgentConfig } from './agent/agent-config.ts';
import { sendJson } from './http/json.ts';
import { serveStatic } from './http/static.ts';
import { attachUpgradeRoutes } from './http/upgrade.ts';
import { isPreviewPathname } from './preview/preview-routes.ts';
import { createRunUpgrade } from './run/socket.ts';
import { createTerminalUpgrade } from './terminal/socket.ts';

export type StudioServerOptions = {
  workspaceRoot: string | (() => string);
  agentConfig: AgentConfig;
  distDir: string;
  runtimeRoot?: string;
  viteMiddleware?: (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => void;
};

export type RunningStudioServer = {
  url: string;
  port: number;
  close: () => Promise<void>;
};

export function createStudioServer(options: StudioServerOptions): {
  server: Server;
  dispose: () => void;
} {
  const { workspaceRoot, agentConfig, distDir, viteMiddleware, runtimeRoot } = options;
  const resolveWorkspaceRoot =
    typeof workspaceRoot === 'function' ? workspaceRoot : (): string => workspaceRoot;

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    if (url.pathname === '/healthz') {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (url.pathname.startsWith('/api/') || isPreviewPathname(url.pathname)) {
      void handleApi(req, res, { workspaceRoot: resolveWorkspaceRoot(), agentConfig }, url);
      return;
    }

    if (viteMiddleware) {
      viteMiddleware(req, res, () => {
        void serveStatic(req, res, distDir);
      });
      return;
    }

    void serveStatic(req, res, distDir);
  });

  const terminal = createTerminalUpgrade(resolveWorkspaceRoot);
  const run = createRunUpgrade(resolveWorkspaceRoot, { runtimeRoot });
  const disposeRoutes = attachUpgradeRoutes(server, [
    { pathname: '/ws/terminal', handle: terminal.handleUpgrade },
    { pathname: '/ws/run', handle: run.handleUpgrade },
  ]);

  const dispose = (): void => {
    disposeRoutes();
    terminal.dispose();
    run.dispose();
  };

  return { server, dispose };
}

export async function startStudioServer(
  options: StudioServerOptions & { host: string; port: number },
): Promise<RunningStudioServer> {
  const { host, port, ...studioOptions } = options;
  const { server, dispose } = createStudioServer(studioOptions);

  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error): void => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = (): void => {
      server.off('error', onError);
      resolve();
    };

    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  }).catch((error) => {
    dispose();
    throw error;
  });

  const address = server.address();

  if (!address || typeof address === 'string') {
    dispose();
    throw new Error('Studio server did not bind a TCP port');
  }

  let closing: Promise<void> | null = null;

  const close = (): Promise<void> => {
    if (closing) return closing;

    closing = new Promise<void>((resolve) => {
      let timer: NodeJS.Timeout;
      const done = (): void => {
        clearTimeout(timer);
        resolve();
      };

      timer = setTimeout(done, 1500);
      timer.unref();
      dispose();
      server.close(done);
      server.closeAllConnections();
    });

    return closing;
  };

  return {
    url: `http://${host}:${address.port}`,
    port: address.port,
    close,
  };
}
