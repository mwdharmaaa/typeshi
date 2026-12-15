import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  resolveInside,
  toWorkspacePath,
  WorkspacePathError,
} from '../server/workspace/paths.ts';
import { readTree } from '../server/workspace/tree.ts';

async function makeRoot(): Promise<string> {
  return mkdtemp(path.join(tmpdir(), 'typealong-workspace-'));
}

test('nested relative paths resolve inside the workspace', async () => {
  const root = await makeRoot();
  const resolved = resolveInside(root, 'snippets/deep/file.ts');

  assert.equal(resolved, path.join(root, 'snippets/deep/file.ts'));
  assert.equal(toWorkspacePath(root, resolved), 'snippets/deep/file.ts');
});

test('parent traversal is rejected', async () => {
  const root = await makeRoot();

  assert.throws(() => resolveInside(root, '../outside.ts'), WorkspacePathError);
  assert.throws(() => resolveInside(root, 'snippets/../../outside.ts'), WorkspacePathError);
});

test('absolute paths, empty paths and null bytes are rejected', async () => {
  const root = await makeRoot();

  assert.throws(() => resolveInside(root, '/etc/passwd'), WorkspacePathError);
  assert.throws(() => resolveInside(root, '   '), WorkspacePathError);
  assert.throws(() => resolveInside(root, 'a\0b'), WorkspacePathError);
});

test('a prefix that merely looks like the root is rejected', async () => {
  const root = await makeRoot();
  const sibling = `${root}-evil`;

  assert.throws(() => resolveInside(root, `../${path.basename(sibling)}/file.ts`), WorkspacePathError);
});

test('the tree sorts folders first and skips ignored directories', async () => {
  const root = await makeRoot();
  await mkdir(path.join(root, 'node_modules'), { recursive: true });
  await writeFile(path.join(root, 'node_modules', 'junk.js'), 'x', 'utf8');
  await mkdir(path.join(root, 'snippets'), { recursive: true });
  await writeFile(path.join(root, 'snippets', 'b.ts'), 'b', 'utf8');
  await writeFile(path.join(root, 'a.ts'), 'aaa', 'utf8');
  await writeFile(path.join(root, 'README.md'), '# hello', 'utf8');

  const tree = await readTree(root);

  assert.deepEqual(
    tree.map((node) => `${node.kind}:${node.name}`),
    ['dir:snippets', 'file:a.ts', 'file:README.md'],
  );
  assert.deepEqual(
    tree[0]?.children?.map((node) => node.name),
    ['b.ts'],
  );
  assert.equal(tree.find((node) => node.name === 'a.ts')?.size, 3);
});
