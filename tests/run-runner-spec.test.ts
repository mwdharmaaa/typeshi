import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveRunner, UnsupportedRunFileError } from '../server/run/runner-spec.ts';

test('resolves TypeScript and JavaScript files through a Node runtime', () => {
  for (const extension of ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs']) {
    const runner = resolveRunner(`snippets/example.${extension}`, {
      execPath: '/opt/typeshi/typeshi',
      isElectron: true,
    });

    assert.equal(runner.language, 'node');
    assert.equal(runner.label, 'node');
    assert.equal(runner.file, '/opt/typeshi/typeshi');
    assert.deepEqual(runner.args, [`snippets/example.${extension}`]);
    assert.deepEqual(runner.env, { ELECTRON_RUN_AS_NODE: '1' });
    assert.equal(runner.display, `node snippets/example.${extension}`);
  }

  const plainNode = resolveRunner('app.js', { execPath: '/usr/bin/node', isElectron: false });
  assert.equal(plainNode.file, '/usr/bin/node');
  assert.deepEqual(plainNode.env, {});
});

test('resolves Go, Python, and Bash files', () => {
  const go = resolveRunner('snippets/binary-search.go', {
    execPath: '/usr/bin/node',
    isElectron: false,
  });
  assert.equal(go.language, 'go');
  assert.equal(go.file, 'go');
  assert.deepEqual(go.args, ['run', 'snippets/binary-search.go']);
  assert.equal(go.display, 'go run snippets/binary-search.go');

  const python = resolveRunner('scripts/report.PY', {
    execPath: '/usr/bin/node',
    isElectron: false,
  });
  assert.equal(python.language, 'python');
  assert.equal(python.file, 'python3');
  assert.deepEqual(python.args, ['scripts/report.PY']);
  assert.equal(python.display, 'python3 scripts/report.PY');

  const bash = resolveRunner('scripts/setup.sh', {
    execPath: '/usr/bin/node',
    isElectron: false,
  });
  assert.equal(bash.language, 'bash');
  assert.equal(bash.file, 'bash');
  assert.deepEqual(bash.args, ['scripts/setup.sh']);
  assert.equal(bash.display, 'bash scripts/setup.sh');
});

test('rejects unsupported extensions and extensionless files with clear errors', () => {
  assert.throws(
    () => resolveRunner('styles/card.css'),
    (error: unknown) =>
      error instanceof UnsupportedRunFileError &&
      error.message === 'No runner configured for .css files',
  );

  assert.throws(
    () => resolveRunner('src/App.tsx'),
    (error: unknown) =>
      error instanceof UnsupportedRunFileError &&
      error.message === 'No runner configured for .tsx files',
  );

  assert.throws(
    () => resolveRunner('README'),
    (error: unknown) =>
      error instanceof UnsupportedRunFileError &&
      error.message === 'No runner configured for files without an extension',
  );
});
