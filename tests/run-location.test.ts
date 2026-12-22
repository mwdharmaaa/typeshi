import assert from 'node:assert/strict';
import test from 'node:test';
import {
  collectRunDiagnostics,
  findRunLocations,
  normalizeRunPath,
} from '../shared/run-location.ts';

const ROOT = '/home/user/workspace';

test('normalizes absolute, file URL, and relative workspace paths', () => {
  assert.equal(normalizeRunPath('/home/user/workspace/snippets/app.ts', ROOT), 'snippets/app.ts');
  assert.equal(normalizeRunPath('file:///home/user/workspace/app.py', ROOT), 'app.py');
  assert.equal(normalizeRunPath('./app.py', ROOT), 'app.py');
  assert.equal(normalizeRunPath('../outside.ts', ROOT), null);
  assert.equal(normalizeRunPath('/tmp/other/file.ts', ROOT), null);
  assert.equal(normalizeRunPath('/tmp/other/file.ts', null), null);
});

test('parses Node, TypeScript, Python, Go, and Bash locations', () => {
  const nodeLine = "    at Object.<anonymous> (/home/user/workspace/snippets/app.ts:3:5)";
  assert.deepEqual(
    findRunLocations(nodeLine, ROOT).map(({ path, line, column, raw }) => ({
      path,
      line,
      column,
      raw,
    })),
    [{ path: 'snippets/app.ts', line: 3, column: 5, raw: '/home/user/workspace/snippets/app.ts:3:5' }],
  );

  const tscLine = 'snippets/app.ts(1,7): error TS2322: Type string is not assignable to number.';
  assert.deepEqual(
    findRunLocations(tscLine, ROOT).map(({ path, line, column, raw }) => ({
      path,
      line,
      column,
      raw,
    })),
    [{ path: 'snippets/app.ts', line: 1, column: 7, raw: 'snippets/app.ts(1,7)' }],
  );

  const pythonLine = '  File "/home/user/workspace/main.py", line 4, in <module>';
  assert.deepEqual(
    findRunLocations(pythonLine, ROOT).map(({ path, line, column, raw }) => ({
      path,
      line,
      column,
      raw,
    })),
    [{ path: 'main.py', line: 4, column: null, raw: 'File "/home/user/workspace/main.py", line 4' }],
  );

  const goLine = './snippets/app.go:12:9: undefined: answer';
  assert.deepEqual(
    findRunLocations(goLine, ROOT).map(({ path, line, column }) => ({ path, line, column })),
    [{ path: 'snippets/app.go', line: 12, column: 9 }],
  );

  const bashLine = 'snippets/setup.sh: line 7: echo: command not found';
  assert.deepEqual(
    findRunLocations(bashLine, ROOT).map(({ path, line, column }) => ({ path, line, column })),
    [{ path: 'snippets/setup.sh', line: 7, column: null }],
  );
});

test('ignores locations outside the workspace and plain timestamps', () => {
  assert.deepEqual(findRunLocations('error at /tmp/outside.ts:2:1', ROOT), []);
  assert.deepEqual(findRunLocations('started at 12:30:45', ROOT), []);
  assert.deepEqual(findRunLocations('node at /home/user/workspace/run.ts:9', ROOT).length, 1);
});

test('collects deduplicated diagnostics across streamed chunks', () => {
  const chunks = [
    { stream: 'stdout' as const, data: 'snippets/app.ts(1,7): error TS2322: bad type\n' },
    { stream: 'stderr' as const, data: '  File "main.py", line 4, in <m' },
    { stream: 'stderr' as const, data: 'odule>\nTraceback\nFile "main.py", line 4, in <module>\n' },
  ];

  const diagnostics = collectRunDiagnostics(chunks, ROOT);
  assert.deepEqual(
    diagnostics.map(({ path, line, column }) => ({ path, line, column })),
    [
      { path: 'snippets/app.ts', line: 1, column: 7 },
      { path: 'main.py', line: 4, column: null },
    ],
  );
  assert.match(diagnostics[0]?.message ?? '', /error TS2322/);
});
