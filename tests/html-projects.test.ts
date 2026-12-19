import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { findHtmlProjectEntry, findPreviewHtmlForStyle } from '../server/run/html-projects.ts';

async function makeWorkspace(files: Record<string, string>): Promise<string> {
  const root = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-html-')), 'workspace');
  await mkdir(root, { recursive: true });

  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content, 'utf8');
  }

  return root;
}

test('project entry prefers root index, then shallowest nested index.html or index.htm', async () => {
  const nested = await makeWorkspace({
    'deep/site/index.html': '<h1>deep</h1>\n',
    'snippets/index.htm': '<h1>nested</h1>\n',
  });
  assert.equal(await findHtmlProjectEntry(nested), 'snippets/index.htm');

  const rootWins = await makeWorkspace({
    'index.html': '<h1>root</h1>\n',
    'snippets/index.html': '<h1>nested</h1>\n',
  });
  assert.equal(await findHtmlProjectEntry(rootWins), 'index.html');

  const noEntry = await makeWorkspace({ 'pages/about.html': '<h1>about</h1>\n' });
  assert.equal(await findHtmlProjectEntry(noEntry), null);
});

test('stylesheet preview resolves relative hrefs, query strings, and workspace-absolute hrefs', async () => {
  const relative = await makeWorkspace({
    'site/index.html': '<link rel="stylesheet" href="../styles/theme.css?v=2#dark">\n',
    'styles/theme.css': 'body { color: black; }\n',
  });
  assert.equal(await findPreviewHtmlForStyle(relative, 'styles/theme.css'), 'site/index.html');

  const absolute = await makeWorkspace({
    'pages/home.html': "<link rel='stylesheet' href='/styles/site.css'>\n",
    'styles/site.css': 'body { color: black; }\n',
  });
  assert.equal(await findPreviewHtmlForStyle(absolute, 'styles/site.css'), 'pages/home.html');
});

test('stylesheet preview falls back to a sibling index page when the href does not match yet', async () => {
  const root = await makeWorkspace({
    'snippets/index.html': '<link rel="stylesheet" href="src/card.css">\n<h1>Card</h1>\n',
    'snippets/style.css': '.card { display: grid; }\n',
    'other/page.html': '<p>other</p>\n',
  });
  assert.equal(await findPreviewHtmlForStyle(root, 'snippets/style.css'), 'snippets/index.html');

  const noHtml = await makeWorkspace({ 'snippets/style.css': '.card {}\n' });
  assert.equal(await findPreviewHtmlForStyle(noHtml, 'snippets/style.css'), null);
});

test('stylesheet preview prefers the page that links the stylesheet over a sibling index', async () => {
  const root = await makeWorkspace({
    'site/index.html': '<h1>home</h1>\n',
    'site/card.html': '<link rel="stylesheet" href="card.css">\n',
    'site/card.css': '.card { display: grid; }\n',
  });
  assert.equal(await findPreviewHtmlForStyle(root, 'site/card.css'), 'site/card.html');
});
