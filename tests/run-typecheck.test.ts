import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { resolveTypecheckRunner } from '../server/run/typecheck.ts';

async function runtimeWithCompiler(includeTsc: boolean): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), 'typeshi-tsc-'));
  if (includeTsc) {
    const bin = path.join(root, 'node_modules', 'typescript', 'bin');
    await mkdir(bin, { recursive: true });
    await writeFile(path.join(bin, 'tsc'), '#!/usr/bin/env node\n', 'utf8');
  }
  return root;
}

test('resolves a tsc typecheck step for TypeScript files through the bundled compiler', async () => {
  const runtimeRoot = await runtimeWithCompiler(true);
  const runner = resolveTypecheckRunner('snippets/app.ts', {
    runtimeRoot,
    execPath: '/opt/typeshi/typeshi',
    isElectron: true,
  });

  assert.ok(runner);
  assert.equal(runner.label, 'tsc');
  assert.equal(runner.command, 'tsc --noEmit snippets/app.ts');
  assert.equal(runner.file, '/opt/typeshi/typeshi');
  assert.deepEqual(runner.env, { ELECTRON_RUN_AS_NODE: '1' });
  assert.equal(runner.args[0], path.join(runtimeRoot, 'node_modules', 'typescript', 'bin', 'tsc'));
  assert.ok(runner.args.includes('--ignoreConfig'));
  assert.ok(runner.args.includes('--noEmit'));
  assert.equal(runner.args.at(-1), 'snippets/app.ts');
});

test('skips typecheck for JavaScript files or when the compiler is absent', async () => {
  const runtimeRoot = await runtimeWithCompiler(true);
  assert.equal(
    resolveTypecheckRunner('app.js', {
      runtimeRoot,
      execPath: '/usr/bin/node',
      isElectron: false,
    }),
    null,
  );

  const missing = await runtimeWithCompiler(false);
  assert.equal(
    resolveTypecheckRunner('app.ts', {
      runtimeRoot: missing,
      execPath: '/usr/bin/node',
      isElectron: false,
    }),
    null,
  );
});
