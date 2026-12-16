import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readAgentConfig } from '../server/agent/agent-config.ts';
import { startStudioServer } from '../server/app-server.ts';

test('the studio server follows the active workspace root at runtime', async () => {
  const first = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-srv-')), 'first');
  const second = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-srv-')), 'second');
  const { mkdir } = await import('node:fs/promises');
  await mkdir(first, { recursive: true });
  await mkdir(second, { recursive: true });
  await writeFile(path.join(first, 'alpha.ts'), 'export const alpha = 1;\n', 'utf8');
  await writeFile(path.join(second, 'beta.ts'), 'export const beta = 2;\n', 'utf8');

  let activeRoot = first;
  const server = await startStudioServer({
    workspaceRoot: () => activeRoot,
    agentConfig: readAgentConfig({}),
    distDir: path.join(first, 'missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });

  try {
    const health = await fetch(`${server.url}/healthz`);
    assert.equal(health.status, 200);

    const firstTree = (await (await fetch(`${server.url}/api/workspace`)).json()) as {
      name: string;
      entries: { name: string }[];
    };
    assert.equal(firstTree.name, 'first');
    assert.deepEqual(
      firstTree.entries.map((entry) => entry.name),
      ['alpha.ts'],
    );

    activeRoot = second;
    const secondTree = (await (await fetch(`${server.url}/api/workspace`)).json()) as {
      name: string;
      entries: { name: string }[];
    };
    assert.equal(secondTree.name, 'second');
    assert.deepEqual(
      secondTree.entries.map((entry) => entry.name),
      ['beta.ts'],
    );

    const file = await fetch(`${server.url}/api/file?path=beta.ts`);
    assert.equal(file.status, 200);
    assert.equal(((await file.json()) as { content: string }).content, 'export const beta = 2;\n');

    const escape = await fetch(`${server.url}/api/file?path=..%2Ffirst%2Falpha.ts`);
    assert.equal(escape.status, 400);
  } finally {
    await server.close();
  }
});
