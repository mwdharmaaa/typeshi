import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { lstat } from 'node:fs/promises';
import path from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { WebSocket, WebSocketServer } from 'ws';
import { MAX_RUN_OUTPUT_BYTES } from '../../shared/run.ts';
import type { RunClientMessage, RunServerEvent, RunStreamName } from '../../shared/run.ts';
import type { UpgradeHandler } from '../http/upgrade.ts';
import { isSameOrigin } from '../http/origin.ts';
import { resolveInside, WorkspacePathError } from '../workspace/paths.ts';
import { findPreviewHtmlForStyle } from './html-projects.ts';
import { sanitizeOutputChunk } from './output.ts';
import { detectProjectRunPlan } from './project-plan.ts';
import { resolveRunner, UnsupportedRunFileError } from './runner-spec.ts';
import { resolveTypecheckRunner } from './typecheck.ts';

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

type RunTarget = {
  path: string;
  label: string;
  command: string;
  file: string;
  args: string[];
  env: Record<string, string>;
};

type RunTargetResolution =
  | { kind: 'target'; target: RunTarget }
  | { kind: 'preview'; previewPath: string }
  | { kind: 'error'; error: string };

async function resolveRunTarget(url: URL, root: string): Promise<RunTargetResolution> {
  if (url.searchParams.get('project') === '1') {
    let plan: Awaited<ReturnType<typeof detectProjectRunPlan>>;

    try {
      plan = await detectProjectRunPlan(root);
    } catch (error) {
      return {
        kind: 'error',
        error: error instanceof Error ? error.message : 'Unable to detect project runner',
      };
    }

    if (!plan) {
      return {
        kind: 'error',
        error:
          'No project runner detected. Add a package.json script, go.mod, main.py, index.html, or typeshi.json run command.',
      };
    }

    if (plan.kind === 'preview') {
      return { kind: 'error', error: 'Project preview opens in the Preview window' };
    }

    return {
      kind: 'target',
      target: {
        path: plan.label,
        label: 'project',
        command: plan.display,
        file: plan.file,
        args: plan.args,
        env: plan.env,
      },
    };
  }

  const relative = (url.searchParams.get('path') ?? '').trim();

  if (!relative) {
    return { kind: 'error', error: 'A file path is required' };
  }

  let absolute: string;

  try {
    absolute = resolveInside(root, relative);
  } catch (error) {
    return {
      kind: 'error',
      error: error instanceof WorkspacePathError ? error.message : 'Invalid workspace path',
    };
  }

  const info = await lstat(absolute).catch(() => null);

  if (!info) {
    return { kind: 'error', error: `File not found: ${relative}` };
  }

  if (!info.isFile()) {
    return { kind: 'error', error: `Only files can be run: ${relative}` };
  }

  if (path.extname(relative).toLowerCase() === '.css') {
    const previewPath = await findPreviewHtmlForStyle(root, relative);
    if (!previewPath) {
      return { kind: 'error', error: `No HTML preview found for ${relative}` };
    }
    return { kind: 'preview', previewPath };
  }

  let runner: ReturnType<typeof resolveRunner>;

  try {
    runner = resolveRunner(relative);
  } catch (error) {
    return {
      kind: 'error',
      error:
        error instanceof UnsupportedRunFileError
          ? error.message
          : 'No runner configured for this file',
    };
  }

  return {
    kind: 'target',
    target: {
      path: relative,
      label: runner.label,
      command: runner.display,
      file: runner.file,
      args: runner.args,
      env: runner.env,
    },
  };
}

type RunStep = {
  label: string;
  command: string;
  file: string;
  args: string[];
  env: Record<string, string>;
  typecheck?: boolean;
};

type StepResult =
  | { kind: 'exit'; code: number | null; signal: NodeJS.Signals | null }
  | { kind: 'error'; error: Error };

async function startRun(
  client: WebSocket,
  url: URL,
  root: string,
  children: Set<ChildProcess>,
  runtimeRoot: string,
): Promise<void> {
  const closeWithError = (message: string): void => {
    send(client, { type: 'error', message });
    if (client.readyState === WebSocket.OPEN) client.close();
  };

  const resolved = await resolveRunTarget(url, root);

  if (resolved.kind === 'error') {
    closeWithError(resolved.error);
    return;
  }

  if (resolved.kind === 'preview') {
    send(client, { type: 'preview', path: resolved.previewPath });
    if (client.readyState === WebSocket.OPEN) client.close();
    return;
  }

  if (client.readyState !== WebSocket.OPEN) return;

  const target = resolved.target;
  const steps: RunStep[] = [
    {
      label: target.label,
      command: target.command,
      file: target.file,
      args: target.args,
      env: target.env,
    },
  ];

  if (url.searchParams.get('project') !== '1') {
    const typecheck = resolveTypecheckRunner(target.path, {
      runtimeRoot,
      execPath: process.execPath,
      isElectron: Boolean(process.versions.electron),
    });

    if (typecheck) {
      steps.unshift({
        label: typecheck.label,
        command: typecheck.command,
        file: typecheck.file,
        args: typecheck.args,
        env: typecheck.env,
        typecheck: true,
      });
    }
  }

  const command = steps.map((step) => step.command).join(' && ');
  const startedAt = Date.now();
  let stopped = false;
  let truncated = false;
  let aborted = false;
  let outputBytes = 0;
  let activeChild: ChildProcess | null = null;

  send(client, { type: 'started', path: target.path, command, root });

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
    if (activeChild) killProcessTree(activeChild);
  };

  client.on('message', (raw) => {
    let message: RunClientMessage;

    try {
      message = JSON.parse(raw.toString()) as RunClientMessage;
    } catch {
      return;
    }

    if (message.type === 'stop' && !aborted) {
      stopped = true;
      if (activeChild) killProcessTree(activeChild);
    }
  });

  client.on('close', () => {
    aborted = true;
    if (activeChild) killProcessTree(activeChild);
  });

  let finalCode: number | null = 0;
  let finalSignal: NodeJS.Signals | null = null;

  for (const step of steps) {
    if (stopped || aborted) break;

    const decoders: Record<RunStreamName, StringDecoder> = {
      stdout: new StringDecoder('utf8'),
      stderr: new StringDecoder('utf8'),
    };

    const result = await new Promise<StepResult>((resolve) => {
      const child = spawn(step.file, step.args, {
        cwd: root,
        env: buildRunEnv(step.env),
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: process.platform !== 'win32',
      });

      activeChild = child;
      children.add(child);
      let settled = false;

      child.stdout?.on('data', (chunk: Buffer) => {
        emit(step.typecheck ? 'stderr' : 'stdout', decoders.stdout.write(chunk));
      });
      child.stderr?.on('data', (chunk: Buffer) => {
        emit('stderr', decoders.stderr.write(chunk));
      });

      child.on('error', (error) => {
        if (settled) return;
        settled = true;
        if (activeChild === child) activeChild = null;
        children.delete(child);
        resolve({ kind: 'error', error });
      });

      child.on('close', (code, signal) => {
        if (settled) return;
        settled = true;
        if (activeChild === child) activeChild = null;
        children.delete(child);
        emit(step.typecheck ? 'stderr' : 'stdout', decoders.stdout.end());
        emit('stderr', decoders.stderr.end());
        resolve({ kind: 'exit', code, signal });
      });
    });

    if (aborted) return;

    if (result.kind === 'error') {
      closeWithError(`Failed to start ${step.label}: ${result.error.message}`);
      return;
    }

    finalCode = result.code;
    finalSignal = result.signal;

    if (stopped || truncated || result.code !== 0 || result.signal !== null) break;
  }

  if (stopped) {
    finalCode = null;
    finalSignal = finalSignal ?? 'SIGTERM';
  }

  send(client, {
    type: 'exit',
    code: finalCode,
    signal: finalSignal,
    durationMs: Date.now() - startedAt,
    stopped,
    truncated,
  });
  if (client.readyState === WebSocket.OPEN) client.close();
}

export function createRunUpgrade(
  workingDirectory: string | (() => string),
  options: { runtimeRoot?: string } = {},
): RunUpgrade {
  const resolveWorkingDirectory =
    typeof workingDirectory === 'function' ? workingDirectory : (): string => workingDirectory;
  const runtimeRoot = options.runtimeRoot ?? process.cwd();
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
      void startRun(client, url, resolveWorkingDirectory(), children, runtimeRoot).catch(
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
