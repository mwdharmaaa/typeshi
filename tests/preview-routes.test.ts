import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readAgentConfig } from '../server/agent/agent-config.ts';
import { startStudioServer } from '../server/app-server.ts';

type RunningServer = Awaited<ReturnType<typeof startStudioServer>>;

async function makeWorkspace(files: Record<string, string | Uint8Array>): Promise<string> {
  const root = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-preview-')), 'workspace');
  await mkdir(root, { recursive: true });

  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  return root;
}

async function startServer(workspaceRoot: string | (() => string)): Promise<RunningServer> {
  return startStudioServer({
    workspaceRoot,
    agentConfig: readAgentConfig({}),
    distDir: path.join(tmpdir(), 'typeshi-preview-missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });
}

test('preview route serves HTML, CSS, JS, SVG, and binary assets with safe headers', async () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
  const root = await makeWorkspace({
    'index.html':
      '<!doctype html><link rel="stylesheet" href="style.css"><script src="app.js"></script>',
    'style.css': '.card { color: #111111; }\n',
    'app.js': "document.body.dataset.ready = 'yes';\n",
    'assets/icon.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
    'assets/pixel.png': png,
  });
  const server = await startServer(root);

  try {
    const html = await fetch(`${server.url}/preview/index.html`);
    assert.equal(html.status, 200);
    assert.equal(html.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.equal(html.headers.get('cache-control'), 'no-store');
    assert.equal(html.headers.get('content-security-policy'), "frame-ancestors 'self'");
    assert.equal(html.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.match(await html.text(), /style\.css/);

    const css = await fetch(`${server.url}/preview/style.css`);
    assert.equal(css.status, 200);
    assert.equal(css.headers.get('content-type'), 'text/css; charset=utf-8');
    assert.equal(await css.text(), '.card { color: #111111; }\n');

    const js = await fetch(`${server.url}/preview/app.js`);
    assert.equal(js.status, 200);
    assert.equal(js.headers.get('content-type'), 'text/javascript; charset=utf-8');

    const svg = await fetch(`${server.url}/preview/assets/icon.svg`);
    assert.equal(svg.status, 200);
    assert.equal(svg.headers.get('content-type'), 'image/svg+xml');

    const image = await fetch(`${server.url}/preview/assets/pixel.png`);
    assert.equal(image.status, 200);
    assert.equal(image.headers.get('content-type'), 'image/png');
    assert.deepEqual(new Uint8Array(await image.arrayBuffer()), png);
  } finally {
    await server.close();
  }
});

test('preview route rejects missing, escaping, directory, empty, and non-GET requests', async () => {
  const root = await makeWorkspace({ 'index.html': '<p>home</p>', 'assets/readme.txt': 'asset' });
  const outside = path.join(path.dirname(root), 'outside.html');
  await writeFile(outside, '<p>secret</p>', 'utf8');
  await symlink(outside, path.join(root, 'linked.html'));
  const server = await startServer(root);

  try {
    const missing = await fetch(`${server.url}/preview/missing.html`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { error: 'File not found: missing.html' });

    const escape = await fetch(`${server.url}/preview/..%2Foutside.html`);
    assert.equal(escape.status, 400);
    assert.deepEqual(await escape.json(), { error: 'Path escapes the workspace root' });

    const linked = await fetch(`${server.url}/preview/linked.html`);
    assert.equal(linked.status, 404);

    const directory = await fetch(`${server.url}/preview/assets`);
    assert.equal(directory.status, 404);
    assert.deepEqual(await directory.json(), { error: 'File not found: assets' });

    const empty = await fetch(`${server.url}/preview/`);
    assert.equal(empty.status, 400);
    assert.deepEqual(await empty.json(), { error: 'A preview file path is required' });

    const post = await fetch(`${server.url}/preview/index.html`, { method: 'POST' });
    assert.equal(post.status, 405);
    assert.deepEqual(await post.json(), { error: 'Method not allowed' });

    const health = await fetch(`${server.url}/healthz`);
    assert.equal(health.status, 200);
  } finally {
    await server.close();
  }
});

test('preview route rewrites a missing local stylesheet link to a sibling CSS file', async () => {
  const html =
    '<!doctype html><html><head><link rel="stylesheet" href="logn.css" /></head><body><main class="login-card">Masuk</main></body></html>';
  const root = await makeWorkspace({
    'test/index.html': html,
    'test/style.css': '.login-card { border-radius: 16px; }\n',
  });
  const server = await startServer(root);

  try {
    const response = await fetch(`${server.url}/preview/test/index.html`);
    assert.equal(response.status, 200);
    const body = await response.text();
    assert.match(body, /<link rel="stylesheet" href="style\.css" \/>/);
    assert.doesNotMatch(body, /logn\.css/);

    const css = await fetch(`${server.url}/preview/test/style.css`);
    assert.equal(css.status, 200);
    assert.equal(await css.text(), '.login-card { border-radius: 16px; }\n');

    const onDisk = await readFile(path.join(root, 'test', 'index.html'), 'utf8');
    assert.equal(onDisk, html);
  } finally {
    await server.close();
  }
});

test('preview route leaves existing, external, and ambiguous stylesheet links untouched', async () => {
  const existingHtml =
    '<link rel="stylesheet" href="theme.css"><link rel="stylesheet" href="https://cdn.example.com/site.css">';
  const ambiguousHtml = '<link rel="stylesheet" href="missing.css">';
  const root = await makeWorkspace({
    'site/index.html': existingHtml,
    'site/theme.css': '.theme { color: #111111; }\n',
    'site/style.css': '.site { color: #222222; }\n',
    'other/page.html': ambiguousHtml,
    'other/one.css': '.one { color: #333333; }\n',
    'other/two.css': '.two { color: #444444; }\n',
    'root.html': '<link rel="stylesheet" href="/site/theme.css">',
  });
  const server = await startServer(root);

  try {
    const existing = await (await fetch(`${server.url}/preview/site/index.html`)).text();
    assert.equal(existing, existingHtml);

    const ambiguous = await (await fetch(`${server.url}/preview/other/page.html`)).text();
    assert.equal(ambiguous, ambiguousHtml);

    const rootAbsolute = await (await fetch(`${server.url}/preview/root.html`)).text();
    assert.match(rootAbsolute, /<link rel="stylesheet" href="site\/theme\.css">/);
  } finally {
    await server.close();
  }
});

test('preview route follows the active workspace root at runtime', async () => {
  const first = await makeWorkspace({ 'site/index.html': '<p>first root</p>' });
  const second = await makeWorkspace({ 'site/index.html': '<p>second root</p>' });
  let activeRoot = first;
  const server = await startServer(() => activeRoot);

  try {
    const firstResponse = await fetch(`${server.url}/preview/site/index.html`);
    assert.equal(await firstResponse.text(), '<p>first root</p>');

    activeRoot = second;
    const secondResponse = await fetch(`${server.url}/preview/site/index.html`);
    assert.equal(await secondResponse.text(), '<p>second root</p>');
  } finally {
    await server.close();
  }
});
