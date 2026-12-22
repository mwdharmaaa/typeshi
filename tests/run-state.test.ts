import assert from 'node:assert/strict';
import test from 'node:test';
import { formatRunDuration } from '../src/run/run-format.ts';
import {
  applyRunEvent,
  EMPTY_RUN,
  errorRunState,
  runStatusLabel,
  startRunState,
} from '../src/run/run-state.ts';

test('a fresh run starts in the running state with a cleared log', () => {
  const state = startRunState('snippets/hello.ts', 1000);

  assert.equal(state.status, 'running');
  assert.equal(state.path, 'snippets/hello.ts');
  assert.equal(state.command, null);
  assert.deepEqual(state.chunks, []);
  assert.equal(state.exitCode, null);
  assert.equal(state.durationMs, null);
  assert.equal(state.error, null);
  assert.equal(state.startedAt, 1000);
  assert.equal(runStatusLabel(state), 'running');
  assert.equal(runStatusLabel(EMPTY_RUN), 'idle');
});

test('started and output events populate the command and merge adjacent streams', () => {
  let state = startRunState('snippets/hello.ts', 1000);

  state = applyRunEvent(state, {
    type: 'started',
    path: 'snippets/hello.ts',
    command: 'node snippets/hello.ts',
    root: '/home/user/workspace',
  });
  state = applyRunEvent(state, { type: 'output', stream: 'stdout', data: 'hello ' });
  state = applyRunEvent(state, { type: 'output', stream: 'stdout', data: 'world\n' });
  state = applyRunEvent(state, { type: 'output', stream: 'stderr', data: 'warn\n' });
  state = applyRunEvent(state, { type: 'output', stream: 'stdout', data: 'again\n' });
  state = applyRunEvent(state, { type: 'output', stream: 'stdout', data: '' });

  assert.equal(state.command, 'node snippets/hello.ts');
  assert.equal(state.root, '/home/user/workspace');
  assert.deepEqual(state.chunks, [
    { stream: 'stdout', data: 'hello world\n' },
    { stream: 'stderr', data: 'warn\n' },
    { stream: 'stdout', data: 'again\n' },
  ]);
});

test('exit events map to passed, failed, and stopped states with labels', () => {
  const running = startRunState('a.js', 500);

  const passed = applyRunEvent(running, {
    type: 'exit',
    code: 0,
    signal: null,
    durationMs: 42,
    stopped: false,
    truncated: false,
  });
  assert.equal(passed.status, 'passed');
  assert.equal(passed.exitCode, 0);
  assert.equal(passed.durationMs, 42);
  assert.equal(runStatusLabel(passed), 'exit 0');

  const failed = applyRunEvent(running, {
    type: 'exit',
    code: 3,
    signal: null,
    durationMs: 80,
    stopped: false,
    truncated: false,
  });
  assert.equal(failed.status, 'failed');
  assert.equal(runStatusLabel(failed), 'exit 3');

  const stopped = applyRunEvent(running, {
    type: 'exit',
    code: null,
    signal: 'SIGTERM',
    durationMs: 120,
    stopped: true,
    truncated: false,
  });
  assert.equal(stopped.status, 'stopped');
  assert.equal(stopped.signal, 'SIGTERM');
  assert.equal(runStatusLabel(stopped), 'stopped');

  const truncated = applyRunEvent(running, {
    type: 'exit',
    code: null,
    signal: 'SIGTERM',
    durationMs: 60,
    stopped: false,
    truncated: true,
  });
  assert.equal(truncated.status, 'failed');
  assert.equal(runStatusLabel(truncated), 'failed');
});

test('error events and connection failures surface as error state without dropping output', () => {
  const withOutput = applyRunEvent(startRunState('card.css', 10), {
    type: 'output',
    stream: 'stdout',
    data: 'partial\n',
  });

  const serverError = applyRunEvent(withOutput, {
    type: 'error',
    message: 'No runner configured for .css files',
  });
  assert.equal(serverError.status, 'error');
  assert.equal(serverError.error, 'No runner configured for .css files');
  assert.equal(runStatusLabel(serverError), 'error');
  assert.deepEqual(serverError.chunks, [{ stream: 'stdout', data: 'partial\n' }]);

  const connectionError = errorRunState(withOutput, 'Could not reach the run server');
  assert.equal(connectionError.status, 'error');
  assert.equal(connectionError.error, 'Could not reach the run server');
  assert.deepEqual(connectionError.chunks, [{ stream: 'stdout', data: 'partial\n' }]);
});

test('run durations format milliseconds and seconds deterministically', () => {
  assert.equal(formatRunDuration(0), '0ms');
  assert.equal(formatRunDuration(42.4), '42ms');
  assert.equal(formatRunDuration(999), '999ms');
  assert.equal(formatRunDuration(1000), '1.00s');
  assert.equal(formatRunDuration(1234), '1.23s');
  assert.equal(formatRunDuration(Number.NaN), '0ms');
  assert.equal(formatRunDuration(-10), '0ms');
});
