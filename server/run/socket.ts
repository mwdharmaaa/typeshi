import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { lstat } from 'node:fs/promises';
import { StringDecoder } from 'node:string_decoder';
import { WebSocket, WebSocketServer } from 'ws';
import { MAX_RUN_OUTPUT_BYTES } from '../../shared/run.ts';
import type { RunClientMessage, RunServerEvent, RunStreamName } from '../../shared/run.ts';
import type { UpgradeHandler } from '../http/upgrade.ts';
import { isSameOrigin } from '../http/origin.ts';
import { resolveInside, WorkspacePathError } from '../workspace/paths.ts';
import { sanitizeOutputChunk } from './output.ts';
import { resolveRunner, UnsupportedRunFileError } from './runner-spec.ts';

const KILL_GRACE_MS = 400;
const OUTPUT_LIMIT_KB = Math.round(MAX_RUN_OUTPUT_BYTES / 1024);

export type RunUpgrade = {
  handleUpgrade: UpgradeHandler;
  dispose: () => void;
};

function send(socket: WebSocket, payload: RunServerEvent): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

function buildRunEnv(extra: Record<string, string>): NodeJS.ProcessEnv {
  return {
    ...process.env,
    TERM: 'dumb',
    NO_COLOR: '1',
    FORCE_COLOR: '0',
    TERM_PROGRAM: 'typeshi',
    ...extra,
  };
}

function killProcessTree(child: ChildProcess): void {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const pid = child.pid;
  if (!pid) return;

  const signalTree = (signal: NodeJS.Signals): void => {
    try {
      if (process.platform === 'win32') child.kill(signal);
      else process.kill(-pid, signal);
    } catch {
      // The process exited between the guard and the signal.
    }
  };

  signalTree('SIGTERM');
  const timer = setTimeout(() => {
    if (child.exitCode === null && child.signalCode === null) signalTree('SIGKILL');
  }, KILL_GRACE_MS);
  timer.unref();
}

async function startRun(
  client: WebSocket,
  rawPath: string | null,
  root: string,
  children: Set<ChildProcess>,
): Promise<void> {
  const closeWithError = (message: string): void => {
    send(client, { type: 'error', message });
    if (client.readyState === WebSocket.OPEN) client.close();
  };

  const relative = (rawPath ?? '').trim();

  if (!relative) {
    closeWithError('A file path is required');
    return;
  }

  let absolute: string;

  try {
    absolute = resolveInside(root, relative);
  } catch (error) {
    closeWithError(error instanceof WorkspacePathError ? error.message : 'Invalid workspace path');
    return;
  }

  const info = await lstat(absolute).catch(() => null);

  if (!info) {
    closeWithError(`File not found: ${relative}`);
    return;
  }

  if (!info.isFile()) {
    closeWithError(`Only files can be run: ${relative}`);
    return;
  }

  let runner: ReturnType<typeof resolveRunner>;

  try {
    runner = resolveRunner(relative);
  } catch (error) {
    closeWithError(
      error instanceof UnsupportedRunFileError ? error.message : 'No runner configured for this file',
    );
    return;
  }

  if (client.readyState !== WebSocket.OPEN) return;

  const startedAt = Date.now();
  let stopped = false;
  let truncated = false;
  let settled = false;
  let outputBytes = 0;
  const decoders: Record<RunStreamName, StringDecoder> = {
    stdout: new StringDecoder('utf8'),
    stderr: new StringDecoder('utf8'),
  };

  const child = spawn(runner.file, runner.args, {
    cwd: root,
    env: buildRunEnv(runner.env),
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
  });

  children.add(child);
  send(client, { type: 'started', path: relative, command: runner.display });

  const emit = (stream: RunStreamName, raw: string): void => {
    const text = sanitizeOutputChunk(raw);
    if (!text || truncated) return;

    const bytes = Buffer.byteLength(text, 'utf8');
    const remaining = MAX_RUN_OUTPUT_BYTES - outputBytes;

    if (bytes <= remaining) {
      outputBytes += bytes;
      send(client, { type: 'output', stream, data: text });
      return;
    }

    if (remaining > 0) {
      const prefix = Buffer.from(text, 'utf8').subarray(0, remaining).toString('utf8');
      outputBytes += Buffer.byteLength(prefix, 'utf8');
      if (prefix) send(client, { type: 'output', stream, data: prefix });
    }

    truncated = true;
    send(client, {
      type: 'output',
      stream: 'stderr',
      data: `\n[output limit reached: run stopped after ${OUTPUT_LIMIT_KB} KB]\n`,
    });
    killProcessTree(child);
  };

  child.stdout?.on('data', (chunk: Buffer) => emit('stdout', decoders.stdout.write(chunk)));
  child.stderr?.on('data', (chunk: Buffer) => emit('stderr', decoders.stderr.write(chunk)));

  child.on('error', (error) => {
    if (settled) return;
    settled = true;
    children.delete(child);
    closeWithError(`Failed to start ${runner.label}: ${error.message}`);
  });

  child.on('close', (code, signal) => {
    if (settled) return;
    settled = true;
    children.delete(child);
    emit('stdout', decoders.stdout.end());
    emit('stderr', decoders.stderr.end());
    send(client, {
      type: 'exit',
      code,
      signal,
      durationMs: Date.now() - startedAt,
      stopped,
      truncated,
    });
    if (client.readyState === WebSocket.OPEN) client.close();
  });

  client.on('message', (raw) => {
    let message: RunClientMessage;

    try {
      message = JSON.parse(raw.toString()) as RunClientMessage;
    } catch {
      return;
    }

    if (message.type === 'stop' && !settled) {
      stopped = true;
      killProcessTree(child);
    }
  });

  client.on('close', () => {
    if (!settled) killProcessTree(child);
  });
}

export function createRunUpgrade(workingDirectory: string | (() => string)): RunUpgrade {
  const resolveWorkingDirectory =
    typeof workingDirectory === 'function' ? workingDirectory : (): string => workingDirectory;
  const wss = new WebSocketServer({ noServer: true });
  const children = new Set<ChildProcess>();
  const clients = new Set<WebSocket>();

  const handleUpgrade: UpgradeHandler = (request, socket, head) => {
    if (!isSameOrigin(request)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (client) => {
      clients.add(client);
      client.on('close', () => clients.delete(client));

      const url = new URL(request.url ?? '/', 'http://localhost');
      void startRun(client, url.searchParams.get('path'), resolveWorkingDirectory(), children).catch(
        (error: unknown) => {
          const message = error instanceof Error ? error.message : 'Unable to start run';
          send(client, { type: 'error', message });
          if (client.readyState === WebSocket.OPEN) client.close();
        },
      );
    });
  };

  return {
    handleUpgrade,
    dispose: () => {
      for (const child of children) killProcessTree(child);
      for (const client of clients) client.terminate();
      children.clear();
      clients.clear();
      wss.close();
    },
  };
}
