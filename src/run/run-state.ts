import type { RunServerEvent, RunStreamName } from '@shared/run';

export type RunStatus = 'idle' | 'running' | 'passed' | 'failed' | 'stopped' | 'error';

export type RunChunk = {
  stream: RunStreamName;
  data: string;
};

export type RunState = {
  status: RunStatus;
  path: string | null;
  command: string | null;
  root: string | null;
  chunks: RunChunk[];
  exitCode: number | null;
  signal: string | null;
  durationMs: number | null;
  startedAt: number | null;
  error: string | null;
};

export const EMPTY_RUN: RunState = {
  status: 'idle',
  path: null,
  command: null,
  root: null,
  chunks: [],
  exitCode: null,
  signal: null,
  durationMs: null,
  startedAt: null,
  error: null,
};

export function startRunState(path: string, startedAt = Date.now()): RunState {
  return {
    ...EMPTY_RUN,
    status: 'running',
    path,
    startedAt,
  };
}

export function errorRunState(state: RunState, message: string): RunState {
  return {
    ...state,
    status: 'error',
    exitCode: null,
    signal: null,
    durationMs: null,
    error: message,
  };
}

function appendChunk(chunks: RunChunk[], chunk: RunChunk): RunChunk[] {
  if (!chunk.data) return chunks;

  const last = chunks.at(-1);

  if (last && last.stream === chunk.stream) {
    return [...chunks.slice(0, -1), { ...last, data: last.data + chunk.data }];
  }

  return [...chunks, chunk];
}

export function applyRunEvent(state: RunState, event: RunServerEvent): RunState {
  switch (event.type) {
    case 'started':
      return {
        ...state,
        status: 'running',
        path: event.path,
        command: event.command,
        root: event.root ?? state.root,
        startedAt: state.startedAt ?? Date.now(),
      };

    case 'preview':
      return state;

    case 'output':
      return {
        ...state,
        chunks: appendChunk(state.chunks, { stream: event.stream, data: event.data }),
      };

    case 'exit': {
      const status: RunStatus = event.truncated
        ? 'failed'
        : event.stopped
          ? 'stopped'
          : event.code === 0
            ? 'passed'
            : 'failed';

      return {
        ...state,
        status,
        exitCode: event.code,
        signal: event.signal,
        durationMs: event.durationMs,
        error: null,
      };
    }

    case 'error':
      return {
        ...state,
        status: 'error',
        exitCode: null,
        signal: null,
        durationMs: null,
        error: event.message,
      };
  }
}

export function runStatusLabel(state: RunState): string {
  switch (state.status) {
    case 'idle':
      return 'idle';
    case 'running':
      return 'running';
    case 'passed':
      return 'exit 0';
    case 'failed':
      return state.exitCode === null ? 'failed' : `exit ${state.exitCode}`;
    case 'stopped':
      return 'stopped';
    case 'error':
      return 'error';
  }
}
