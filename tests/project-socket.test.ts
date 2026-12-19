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
  const root = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-project-run-')), 'workspace');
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
    distDir: path.join(tmpdir(), 'typeshi-project-run-missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });
}

function collectProjectRun(server: RunningServer): Promise<RunServerEvent[]> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(`${server.url.replace(/^http/, 'ws')}/ws/run?project=1`);
    const events: RunServerEvent[] = [];
    socket.on('message', (raw) => events.push(JSON.parse(raw.toString()) as RunServerEvent));
    socket.on('error', reject);
    socket.on('close', () => resolve(events));
  });
}

function textOf(events: RunServerEvent[], stream: 'stdout' | 'stderr'): string {
  return events
    .filter(
      (event): event is Extract<RunServerEvent, { type: 'output' }> =>
        event.type === 'output' && event.stream === stream,
    )
    .map((event) => event.data)
    .join('');
}

test('project run websocket executes a multi-file npm start script in the workspace root', async () => {
  const root = await makeWorkspace({
    'package.json': JSON.stringify({
      name: 'demo-project',
      private: true,
      scripts: { start: 'node index.js' },
    }),
    'index.js': "const { label } = require('./helper.js');\nconsole.log(label);\n",
    'helper.js': "module.exports = { label: 'two-file project ok' };\n",
  });
  const server = await startServer(root);

  try {
    const events = await collectProjectRun(server);
    const started = events[0];
    assert.equal(started?.type, 'started');
    if (started?.type === 'started') {
      assert.equal(started.path, 'npm run start');
      assert.equal(started.command, 'npm run start');
    }

    assert.match(textOf(events, 'stdout'), /two-file project ok/);
    const exit = events.at(-1);
    assert.equal(exit?.type, 'exit');
    if (exit?.type === 'exit') {
      assert.equal(exit.code, 0);
      assert.equal(exit.stopped, false);
    }
  } finally {
    await server.close();
  }
});

test('project run websocket executes a typeshi.json custom shell command', async () => {
  const root = await makeWorkspace({
    'typeshi.json': JSON.stringify({ run: "printf 'custom-project-ok\\n'" }),
  });
  const server = await startServer(root);

  try {
    const events = await collectProjectRun(server);
    assert.equal(events[0]?.type, 'started');
    if (events[0]?.type === 'started') {
      assert.equal(events[0].command, "printf 'custom-project-ok\\n'");
    }
    assert.equal(textOf(events, 'stdout'), 'custom-project-ok\n');
    const exit = events.at(-1);
    assert.equal(exit?.type, 'exit');
    if (exit?.type === 'exit') assert.equal(exit.code, 0);
  } finally {
    await server.close();
  }
});

test('project run websocket rejects missing runners and preview-only plans clearly', async () => {
  const empty = await makeWorkspace({ 'README.md': '# none\n' });
  const emptyServer = await startServer(empty);
  try {
    const events = await collectProjectRun(emptyServer);
    assert.deepEqual(events, [
      {
        type: 'error',
        message:
          'No project runner detected. Add a package.json script, go.mod, main.py, index.html, or typeshi.json run command.',
      },
    ]);
  } finally {
    await emptyServer.close();
  }

  const html = await makeWorkspace({ 'index.html': '<h1>preview</h1>\n' });
  const htmlServer = await startServer(html);
  try {
    const events = await collectProjectRun(htmlServer);
    assert.deepEqual(events, [{ type: 'error', message: 'Project preview opens in the Preview window' }]);
  } finally {
    await htmlServer.close();
  }
});
