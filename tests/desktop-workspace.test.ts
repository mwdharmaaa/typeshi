import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  defaultWorkspacePath,
  ensureWorkspaceDirectory,
  workspaceInfo,
} from '../electron/lib/workspace.ts';

async function makeStarter(): Promise<string> {
  const starter = await mkdtemp(path.join(tmpdir(), 'typeshi-starter-'));
  await mkdir(path.join(starter, 'snippets'), { recursive: true });
  await writeFile(path.join(starter, 'README.md'), '# Starter\n', 'utf8');
  await writeFile(path.join(starter, 'snippets', 'hello.ts'), 'export const hello = true;\n', 'utf8');
  return starter;
}

test('an empty workspace is seeded from the bundled starter tree', async () => {
  const starter = await makeStarter();
  const workspace = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-user-')), 'Typeshi');

  const first = await ensureWorkspaceDirectory(workspace, starter);
  assert.deepEqual(first, { seeded: true });
  assert.equal(await readFile(path.join(workspace, 'README.md'), 'utf8'), '# Starter\n');
  assert.equal(
    await readFile(path.join(workspace, 'snippets', 'hello.ts'), 'utf8'),
    'export const hello = true;\n',
  );

  await writeFile(path.join(workspace, 'README.md'), '# Edited\n', 'utf8');
  const second = await ensureWorkspaceDirectory(workspace, starter);
  assert.deepEqual(second, { seeded: false });
  assert.equal(await readFile(path.join(workspace, 'README.md'), 'utf8'), '# Edited\n');
});

test('workspaces without a starter directory are created but stay empty', async () => {
  const workspace = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-user-')), 'Custom');

  const result = await ensureWorkspaceDirectory(workspace, null);
  assert.deepEqual(result, { seeded: false });
  assert.deepEqual(await readdir(workspace), []);
  assert.deepEqual(workspaceInfo(workspace), { path: workspace, name: 'Custom' });
  assert.equal(defaultWorkspacePath('/home/demo/Documents'), path.join('/home/demo/Documents', 'Typeshi'));
});
