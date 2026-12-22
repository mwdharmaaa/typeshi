import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { AgentConfigError, readAgentConfig } from './agent/agent-config.ts';
import type { AgentConfig } from './agent/agent-config.ts';
import { startStudioServer } from './app-server.ts';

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

const running = await startStudioServer({
  workspaceRoot,
  agentConfig,
  distDir,
  runtimeRoot: rootDir,
  host,
  port,
  viteMiddleware: vite
    ? (req, res, next) => {
        vite?.middlewares(req, res, next);
      }
    : undefined,
});

const mode = agentConfig.mode === 'live' ? `live (${agentConfig.model})` : 'demo, no API key';
console.log(`typeshi studio ready on ${running.url}`);
console.log(`workspace: ${workspaceRoot}`);
console.log(`agent: ${mode}`);

async function shutdown(signal: string): Promise<void> {
  console.log(`\n[${signal}] shutting down`);
  await running.close();
  await vite?.close();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
