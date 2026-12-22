import assert from 'node:assert/strict';
import test from 'node:test';
import { buildOutputLines } from '../src/run/output-lines.ts';

test('groups streamed chunks into lines while preserving stream colors', () => {
  const lines = buildOutputLines([
    { stream: 'stdout', data: 'first ' },
    { stream: 'stdout', data: 'line\nsecond' },
    { stream: 'stderr', data: ' warning\n' },
    { stream: 'stdout', data: 'tail' },
  ]);

  assert.deepEqual(lines, [
    { segments: [{ stream: 'stdout', text: 'first line' }] },
    {
      segments: [
        { stream: 'stdout', text: 'second' },
        { stream: 'stderr', text: ' warning' },
      ],
    },
    { segments: [{ stream: 'stdout', text: 'tail' }] },
  ]);
});

test('preserves blank lines and omits a phantom line after a trailing newline', () => {
  const lines = buildOutputLines([{ stream: 'stderr', data: 'one\n\ntwo\n' }]);
  assert.deepEqual(lines, [
    { segments: [{ stream: 'stderr', text: 'one' }] },
    { segments: [] },
    { segments: [{ stream: 'stderr', text: 'two' }] },
  ]);
});
