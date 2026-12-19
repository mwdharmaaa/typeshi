import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { WebSocket } from 'ws';
import type { RunServerEvent } from '../shared/run.ts';
import { readAgentConfig } from '../server/agent/agent-config.ts';
import { startStudioServer } from '../server/app-server.ts';

type RunningServer = Awaited<ReturnType<typeof startStudioServer>>;

async function makeWorkspace(files: Record<string, string>): Promise<string> {
  const root = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-css-run-')), 'workspace');
  await mkdir(root, { recursive: true });

  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content, 'utf8');
  }

  return root;
}

async function startServer(workspaceRoot: string): Promise<RunningServer> {
  return startStudioServer({
    workspaceRoot,
    agentConfig: readAgentConfig({}),
    distDir: path.join(tmpdir(), 'typeshi-css-run-missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });
}

function collectRun(server: RunningServer, file: string): Promise<RunServerEvent[]> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(
      `${server.url.replace(/^http/, 'ws')}/ws/run?path=${encodeURIComponent(file)}`,
    );
    const events: RunServerEvent[] = [];
    socket.on('message', (raw) => events.push(JSON.parse(raw.toString()) as RunServerEvent));
    socket.on('error', reject);
    socket.on('close', () => resolve(events));
  });
}

test('running a stylesheet sends a preview event for the linked HTML page without spawning', async () => {
  const root = await makeWorkspace({
    'snippets/index.html': '<link rel="stylesheet" href="style.css">\n<h1>Card</h1>\n',
    'snippets/style.css': '.card { display: grid; }\n',
  });
  const server = await startServer(root);

  try {
    const events = await collectRun(server, 'snippets/style.css');
    assert.deepEqual(events, [{ type: 'preview', path: 'snippets/index.html' }]);
  } finally {
    await server.close();
  }
});

test('running a stylesheet without a matching or sibling HTML page reports a clear error', async () => {
  const root = await makeWorkspace({ 'snippets/style.css': '.card { display: grid; }\n' });
  const server = await startServer(root);

  try {
    const events = await collectRun(server, 'snippets/style.css');
    assert.deepEqual(events, [
      { type: 'error', message: 'No HTML preview found for snippets/style.css' },
    ]);
  } finally {
    await server.close();
  }
});
