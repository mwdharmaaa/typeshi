import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readAgentConfig } from '../server/agent/agent-config.ts';
import { startStudioServer } from '../server/app-server.ts';
import { detectProjectRunPlan } from '../server/run/project-plan.ts';

async function makeWorkspace(files: Record<string, string>): Promise<string> {
  const root = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-project-')), 'workspace');
  await mkdir(root, { recursive: true });

  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content, 'utf8');
  }

  return root;
}

test('typeshi.json custom run command overrides other project runners', async () => {
  const root = await makeWorkspace({
    'typeshi.json': JSON.stringify({
      run: { command: 'node custom.js', label: 'custom task' },
    }),
    'package.json': JSON.stringify({ scripts: { dev: 'vite' } }),
    'custom.js': "console.log('custom');\n",
  });

  assert.deepEqual(await detectProjectRunPlan(root), {
    kind: 'command',
    label: 'custom task',
    display: 'node custom.js',
    file: 'bash',
    args: ['-lc', 'node custom.js'],
    env: {},
  });

  const simple = await makeWorkspace({
    'typeshi.json': JSON.stringify({ run: 'echo hello project' }),
  });
  assert.deepEqual(await detectProjectRunPlan(simple), {
    kind: 'command',
    label: 'custom command',
    display: 'echo hello project',
    file: 'bash',
    args: ['-lc', 'echo hello project'],
    env: {},
  });
});

test('package.json scripts prefer dev, start, serve, preview, then any script', async () => {
  const dev = await makeWorkspace({
    'package.json': JSON.stringify({
      scripts: { build: 'vite build', start: 'node server.js', dev: 'vite' },
    }),
  });
  assert.deepEqual(await detectProjectRunPlan(dev), {
    kind: 'command',
    label: 'npm run dev',
    display: 'npm run dev',
    file: 'npm',
    args: ['run', 'dev'],
    env: {},
  });

  const start = await makeWorkspace({
    'package.json': JSON.stringify({ scripts: { serve: 'http-server', start: 'node app.js' } }),
  });
  assert.equal((await detectProjectRunPlan(start))?.display, 'npm run start');

  const first = await makeWorkspace({
    'package.json': JSON.stringify({ scripts: { lint: 'eslint .' } }),
  });
  assert.equal((await detectProjectRunPlan(first))?.display, 'npm run lint');
});

test('package.json main falls back to the node runtime when the file exists', async () => {
  const root = await makeWorkspace({
    'package.json': JSON.stringify({ main: 'server.js' }),
    'server.js': "console.log('server');\n",
  });

  assert.deepEqual(await detectProjectRunPlan(root), {
    kind: 'command',
    label: 'node server.js',
    display: 'node server.js',
    file: process.execPath,
    args: ['server.js'],
    env: {},
  });

  const missing = await makeWorkspace({ 'package.json': JSON.stringify({ main: 'missing.js' }) });
  assert.equal(await detectProjectRunPlan(missing), null);
});

test('go.mod, Python entry files, HTML projects, and Cargo projects are detected in order', async () => {
  const go = await makeWorkspace({ 'go.mod': 'module demo\n', 'index.html': '<p>x</p>' });
  assert.deepEqual(await detectProjectRunPlan(go), {
    kind: 'command',
    label: 'go run .',
    display: 'go run .',
    file: 'go',
    args: ['run', '.'],
    env: {},
  });

  const pythonMain = await makeWorkspace({
    'main.py': "print('main')\n",
    'app.py': "print('app')\n",
    'index.html': '<p>x</p>',
  });
  assert.deepEqual(await detectProjectRunPlan(pythonMain), {
    kind: 'command',
    label: 'python3 main.py',
    display: 'python3 main.py',
    file: 'python3',
    args: ['main.py'],
    env: {},
  });

  const pythonApp = await makeWorkspace({ 'app.py': "print('app')\n" });
  assert.equal((await detectProjectRunPlan(pythonApp))?.display, 'python3 app.py');

  const html = await makeWorkspace({ 'index.html': '<h1>site</h1>', 'Cargo.toml': '[package]\n' });
  assert.deepEqual(await detectProjectRunPlan(html), {
    kind: 'preview',
    label: 'Preview index.html',
    display: 'Preview index.html',
    path: 'index.html',
  });

  const cargo = await makeWorkspace({ 'Cargo.toml': '[package]\nname = "demo"\n' });
  assert.deepEqual(await detectProjectRunPlan(cargo), {
    kind: 'command',
    label: 'cargo run',
    display: 'cargo run',
    file: 'cargo',
    args: ['run'],
    env: {},
  });

  const empty = await makeWorkspace({ 'README.md': '# empty\n' });
  assert.equal(await detectProjectRunPlan(empty), null);
});

test('nested index.html projects are detected shallowest first when no root entry exists', async () => {
  const nested = await makeWorkspace({
    'deep/site/index.html': '<h1>deep</h1>\n',
    'snippets/index.html': '<h1>nested</h1>\n',
  });
  assert.deepEqual(await detectProjectRunPlan(nested), {
    kind: 'preview',
    label: 'Preview snippets/index.html',
    display: 'Preview snippets/index.html',
    path: 'snippets/index.html',
  });

  const nestedHtm = await makeWorkspace({ 'pages/index.htm': '<h1>home</h1>\n' });
  assert.deepEqual(await detectProjectRunPlan(nestedHtm), {
    kind: 'preview',
    label: 'Preview pages/index.htm',
    display: 'Preview pages/index.htm',
    path: 'pages/index.htm',
  });

  const rootWins = await makeWorkspace({
    'index.html': '<h1>root</h1>\n',
    'snippets/index.html': '<h1>nested</h1>\n',
  });
  const rootPlan = await detectProjectRunPlan(rootWins);
  assert.equal(rootPlan?.kind, 'preview');
  if (rootPlan?.kind === 'preview') assert.equal(rootPlan.path, 'index.html');
});

test('malformed typeshi.json falls through to the next detected runner', async () => {
  const root = await makeWorkspace({
    'typeshi.json': '{not json',
    'package.json': JSON.stringify({ scripts: { start: 'node index.js' } }),
  });
  assert.equal((await detectProjectRunPlan(root))?.display, 'npm run start');
});

test('project plan endpoint follows the active workspace root at runtime', async () => {
  const first = await makeWorkspace({ 'index.html': '<h1>first</h1>' });
  const second = await makeWorkspace({
    'package.json': JSON.stringify({ scripts: { start: 'node index.js' } }),
  });
  let activeRoot = first;
  const server = await startStudioServer({
    workspaceRoot: () => activeRoot,
    agentConfig: readAgentConfig({}),
    distDir: path.join(tmpdir(), 'typeshi-project-missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });

  try {
    const firstResponse = await fetch(`${server.url}/api/project/plan`);
    assert.equal(firstResponse.status, 200);
    assert.deepEqual(await firstResponse.json(), {
      plan: {
        kind: 'preview',
        label: 'Preview index.html',
        display: 'Preview index.html',
        path: 'index.html',
      },
    });

    activeRoot = second;
    const secondResponse = await fetch(`${server.url}/api/project/plan`);
    assert.equal(secondResponse.status, 200);
    assert.deepEqual(await secondResponse.json(), {
      plan: {
        kind: 'command',
        label: 'npm run start',
        display: 'npm run start',
        file: 'npm',
        args: ['run', 'start'],
        env: {},
      },
    });
  } finally {
    await server.close();
  }
});
