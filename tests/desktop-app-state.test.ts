import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readAppState, writeAppState } from '../electron/lib/app-state.ts';

async function stateFile(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'typeshi-state-'));
  return path.join(dir, 'nested', 'state.json');
}

test('missing state falls back to empty pointers', async () => {
  assert.deepEqual(await readAppState(await stateFile()), { workspace: null, port: null });
});

test('state persists workspace and port with private permissions', async () => {
  const filePath = await stateFile();
  const workspace = '/home/demo/Documents/Typeshi';

  await writeAppState(filePath, { workspace, port: 49152 });

  assert.deepEqual(await readAppState(filePath), { workspace, port: 49152 });
  const info = await stat(filePath);
  assert.equal(info.mode & 0o777, 0o600);
  const raw = JSON.parse(await readFile(filePath, 'utf8')) as { workspace: string; port: number };
  assert.deepEqual(raw, { workspace, port: 49152 });
});

test('invalid state values are discarded instead of crashing startup', async () => {
  const filePath = await stateFile();
  await writeAppState(filePath, { workspace: '   ', port: 70000 });
  assert.deepEqual(await readAppState(filePath), { workspace: null, port: null });

  await writeFile(filePath, '{broken', 'utf8');
  assert.deepEqual(await readAppState(filePath), { workspace: null, port: null });

  await writeAppState(filePath, { workspace: '/tmp/ws', port: 0 });
  assert.deepEqual(await readAppState(filePath), { workspace: '/tmp/ws', port: 0 });
});
