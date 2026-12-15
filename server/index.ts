import { mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { handleApi } from './api.ts';
import { AgentConfigError, readAgentConfig } from './agent/agent-config.ts';
import type { AgentConfig } from './agent/agent-config.ts';
import { sendJson } from './http/json.ts';
import { serveStatic } from './http/static.ts';
import { attachTerminal } from './terminal/socket.ts';

const rootDir = path.resolve(import.meta.dirname, '..');
const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT ?? 8787);
const host = process.env.HOST ?? '127.0.0.1';
const workspaceRoot = path.resolve(process.env.WORKSPACE_DIR ?? path.join(rootDir, 'workspace'));
const distDir = path.join(rootDir, 'dist');

function loadAgentConfig(): AgentConfig {
  try {
    return readAgentConfig(process.env);
  } catch (error) {
    if (error instanceof AgentConfigError) {
      console.error(`[config] ${error.message}`);
      process.exit(1);
    }
    throw error;
  }
}

const agentConfig = loadAgentConfig();

await mkdir(workspaceRoot, { recursive: true });

type ViteServer = Awaited<ReturnType<typeof import('vite').createServer>>;
let vite: ViteServer | null = null;

if (!isProduction) {
  const { createServer: createViteServer } = await import('vite');
  vite = await createViteServer({
    configFile: path.join(rootDir, 'vite.config.ts'),
    server: { middlewareMode: true },
    appType: 'spa',
  });
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  if (url.pathname === '/healthz') {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    void handleApi(req, res, { workspaceRoot, agentConfig }, url);
    return;
  }

  if (vite) {
    vite.middlewares(req, res, () => {
      void serveStatic(req, res, distDir);
    });
    return;
  }

  void serveStatic(req, res, distDir);
});

const disposeTerminal = attachTerminal(server, workspaceRoot);

server.listen(port, host, () => {
  const mode = agentConfig.mode === 'live' ? `live (${agentConfig.model})` : 'demo, no API key';
  console.log(`typealong ready on http://${host}:${port}`);
  console.log(`workspace: ${workspaceRoot}`);
  console.log(`agent: ${mode}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`\n[${signal}] shutting down`);
  disposeTerminal();
  await vite?.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
