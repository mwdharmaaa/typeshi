import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { WebSocket } from 'ws';
import { MAX_RUN_OUTPUT_BYTES } from '../shared/run.ts';
import type { RunServerEvent } from '../shared/run.ts';
import { readAgentConfig } from '../server/agent/agent-config.ts';
import { startStudioServer } from '../server/app-server.ts';

type RunningServer = Awaited<ReturnType<typeof startStudioServer>>;

async function makeWorkspace(files: Record<string, string>): Promise<string> {
  const root = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-run-')), 'workspace');
  await mkdir(root, { recursive: true });

  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content, 'utf8');
  }

  return root;
}

async function startServer(workspaceRoot: string | (() => string)): Promise<RunningServer> {
  return startStudioServer({
    workspaceRoot,
    agentConfig: readAgentConfig({}),
    distDir: path.join(tmpdir(), 'typeshi-run-missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });
}

function runSocketUrl(server: RunningServer, file: string): string {
  return `${server.url.replace(/^http/, 'ws')}/ws/run?path=${encodeURIComponent(file)}`;
}

function collectRun(
  server: RunningServer,
  file: string,
  onEvent?: (event: RunServerEvent, socket: WebSocket) => void,
): Promise<RunServerEvent[]> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(runSocketUrl(server, file));
    const events: RunServerEvent[] = [];

    socket.on('message', (raw) => {
      const event = JSON.parse(raw.toString()) as RunServerEvent;
      events.push(event);
      onEvent?.(event, socket);
    });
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

test(
  'run websocket executes a TypeScript file in the active workspace and streams its output',
  { timeout: 15_000 },
  async () => {
    const root = await makeWorkspace({
      'hello.ts':
        "const subject: string = 'typeshi';\nconsole.log(`hello ${subject}`);\nconsole.error('warning line');\n",
    });
    const server = await startServer(root);

    try {
      const events = await collectRun(server, 'hello.ts');
      const started = events[0];

      assert.equal(started?.type, 'started');
      if (started?.type === 'started') {
        assert.equal(started.path, 'hello.ts');
        assert.equal(started.command, 'tsc --noEmit hello.ts && node hello.ts');
        assert.equal(started.root, root);
      }

      assert.match(textOf(events, 'stdout'), /hello typeshi\n/);
      assert.match(textOf(events, 'stderr'), /warning line\n/);

      const exit = events.at(-1);
      assert.equal(exit?.type, 'exit');
      if (exit?.type === 'exit') {
        assert.equal(exit.code, 0);
        assert.equal(exit.signal, null);
        assert.equal(exit.stopped, false);
        assert.equal(exit.truncated, false);
        assert.ok(exit.durationMs >= 0);
      }
    } finally {
      await server.close();
    }
  },
);

test(
  'run websocket reports TypeScript type errors and skips execution',
  { timeout: 15_000 },
  async () => {
    const root = await makeWorkspace({
      'typed.ts': "const count: number = 'nope';\nconsole.log('SHOULD_NOT_RUN');\n",
    });
    const server = await startServer(root);

    try {
      const events = await collectRun(server, 'typed.ts');
      const started = events[0];

      assert.equal(started?.type, 'started');
      if (started?.type === 'started') {
        assert.equal(started.command, 'tsc --noEmit typed.ts && node typed.ts');
      }

      const stderr = textOf(events, 'stderr');
      assert.match(stderr, /typed\.ts\(1,7\): error TS2322/);
      assert.doesNotMatch(textOf(events, 'stdout'), /SHOULD_NOT_RUN/);

      const exit = events.at(-1);
      assert.equal(exit?.type, 'exit');
      if (exit?.type === 'exit') {
        assert.notEqual(exit.code, 0);
        assert.equal(exit.signal, null);
      }
    } finally {
      await server.close();
    }
  },
);

test(
  'run websocket reports non-zero exits, stderr, and strips ANSI escapes',
  { timeout: 15_000 },
  async () => {
    const root = await makeWorkspace({
      'fail.py': [
        "print('before exit')",
        'import sys',
        "sys.stderr.write('\\x1b[31mred error\\x1b[0m\\n')",
        'sys.exit(3)',
        '',
      ].join('\n'),
    });
    const server = await startServer(root);

    try {
      const events = await collectRun(server, 'fail.py');
      assert.equal(textOf(events, 'stdout'), 'before exit\n');
      assert.equal(textOf(events, 'stderr'), 'red error\n');

      const exit = events.at(-1);
      assert.equal(exit?.type, 'exit');
      if (exit?.type === 'exit') {
        assert.equal(exit.code, 3);
        assert.equal(exit.signal, null);
        assert.equal(exit.stopped, false);
      }
    } finally {
      await server.close();
    }
  },
);

test(
  'run websocket stops a running process when the client sends stop',
  { timeout: 15_000 },
  async () => {
    const root = await makeWorkspace({
      'slow.js': "console.log('slow-start');\nsetInterval(() => {}, 1000);\n",
    });
    const server = await startServer(root);

    try {
      let stopSent = false;
      const events = await collectRun(server, 'slow.js', (event, socket) => {
        if (event.type === 'output' && event.data.includes('slow-start') && !stopSent) {
          stopSent = true;
          socket.send(JSON.stringify({ type: 'stop' }));
        }
      });

      assert.equal(stopSent, true);
      assert.match(textOf(events, 'stdout'), /slow-start\n/);

      const exit = events.at(-1);
      assert.equal(exit?.type, 'exit');
      if (exit?.type === 'exit') {
        assert.equal(exit.stopped, true);
        assert.equal(exit.signal, 'SIGTERM');
        assert.equal(exit.code, null);
      }
    } finally {
      await server.close();
    }
  },
);

test(
  'run websocket rejects unsupported, missing, and escaping files without spawning',
  { timeout: 15_000 },
  async () => {
    const root = await makeWorkspace({
      'card.css': '.card { color: red; }\n',
      'component.tsx': 'export const App = () => null;\n',
    });
    const server = await startServer(root);

    try {
      const unsupported = await collectRun(server, 'component.tsx');
      assert.deepEqual(unsupported, [
        { type: 'error', message: 'No runner configured for .tsx files' },
      ]);

      const cssWithoutHtml = await collectRun(server, 'card.css');
      assert.deepEqual(cssWithoutHtml, [
        { type: 'error', message: 'No HTML preview found for card.css' },
      ]);

      const missing = await collectRun(server, 'missing.ts');
      assert.deepEqual(missing, [{ type: 'error', message: 'File not found: missing.ts' }]);

      const escape = await collectRun(server, '../outside.ts');
      assert.deepEqual(escape, [{ type: 'error', message: 'Path escapes the workspace root' }]);

      const health = await fetch(`${server.url}/healthz`);
      assert.equal(health.status, 200);
    } finally {
      await server.close();
    }
  },
);

test(
  'run websocket follows the active workspace root at runtime',
  { timeout: 15_000 },
  async () => {
    const first = await makeWorkspace({ 'where.js': "console.log('first-root');\n" });
    const second = await makeWorkspace({ 'where.js': "console.log('second-root');\n" });
    let activeRoot = first;
    const server = await startServer(() => activeRoot);

    try {
      const firstEvents = await collectRun(server, 'where.js');
      assert.match(textOf(firstEvents, 'stdout'), /first-root/);

      activeRoot = second;
      const secondEvents = await collectRun(server, 'where.js');
      assert.match(textOf(secondEvents, 'stdout'), /second-root/);
    } finally {
      await server.close();
    }
  },
);

test(
  'run websocket caps runaway output and marks the run as truncated',
  { timeout: 15_000 },
  async () => {
    const root = await makeWorkspace({
      'flood.js': "process.stdout.write('x'.repeat(400000));\n",
    });
    const server = await startServer(root);

    try {
      const events = await collectRun(server, 'flood.js');
      const stdout = textOf(events, 'stdout');
      const stderr = textOf(events, 'stderr');

      assert.ok(Buffer.byteLength(stdout, 'utf8') <= MAX_RUN_OUTPUT_BYTES);
      assert.match(stderr, /output limit reached/);

      const exit = events.at(-1);
      assert.equal(exit?.type, 'exit');
      if (exit?.type === 'exit') {
        assert.equal(exit.truncated, true);
      }
    } finally {
      await server.close();
    }
  },
);

test(
  'run websocket rejects cross-origin upgrade requests',
  { timeout: 15_000 },
  async () => {
    const root = await makeWorkspace({ 'hello.js': "console.log('hello');\n" });
    const server = await startServer(root);

    try {
      const error = await new Promise<Error>((resolve) => {
        const socket = new WebSocket(runSocketUrl(server, 'hello.js'), {
          headers: { Origin: 'http://evil.example' },
        });
        socket.on('error', (cause) => resolve(cause));
        socket.on('close', () => resolve(new Error('socket closed without an error')));
      });
      assert.match(error.message, /403/);
    } finally {
      await server.close();
    }
  },
);
