import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readAgentConfig } from '../server/agent/agent-config.ts';
import { buildAgentSystemPrompt, AGENT_SYSTEM_PROMPT } from '../server/agent/agent-prompt.ts';
import { buildWorkspaceContext } from '../server/agent/workspace-context.ts';
import { startStudioServer } from '../server/app-server.ts';

async function makeWorkspace(files: Record<string, string | Uint8Array>): Promise<string> {
  const root = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-context-')), 'workspace');
  await mkdir(root, { recursive: true });

  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  return root;
}

test('workspace context lists files and injects the active file first', async () => {
  const root = await makeWorkspace({
    'index.html': '<h1 class="hero">Existing</h1>\n<link rel="stylesheet" href="style.css">\n',
    'style.css': '.hero { color: red; }\n',
    'src/card.css': '.card { display: grid; }\n',
    'notes.txt': 'remember the card layout\n',
    'node_modules/pkg/index.js': "module.exports = 'ignored';\n",
    'image.png': new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01]),
  });

  const context = await buildWorkspaceContext(root, 'index.html', 'bikin style css buat index html yang ada');

  assert.match(context, /Workspace files:/);
  assert.match(context, /- index\.html/);
  assert.match(context, /- style\.css/);
  assert.match(context, /- src\/card\.css/);
  assert.doesNotMatch(context, /node_modules/);
  assert.match(context, /--- FILE: index\.html \(active\) ---/);
  assert.match(context, /<h1 class="hero">Existing<\/h1>/);
  assert.match(context, /--- FILE: style\.css ---/);
  assert.match(context, /--- FILE: src\/card\.css ---/);
  assert.match(context, /\.card \{ display: grid; \}/);
  assert.doesNotMatch(context, /--- FILE: image\.png ---/);
  assert.ok(
    context.indexOf('--- FILE: index.html (active) ---') <
      context.indexOf('--- FILE: style.css ---'),
  );
});

test('workspace context prioritizes prompt-referenced files and ignores escaping active paths', async () => {
  const root = await makeWorkspace({
    'main.ts': "console.log('main');\n",
    'a.txt': 'file a\n',
    'b.txt': 'file b\n',
    'c.txt': 'file c\n',
    'd.txt': 'file d\n',
    'e.txt': 'file e\n',
    'z-target.txt': 'target payload\n',
  });
  const outside = path.join(path.dirname(root), 'secret.txt');
  await writeFile(outside, 'outside secret\n', 'utf8');

  const context = await buildWorkspaceContext(root, 'main.ts', 'please read z-target.txt next');
  assert.match(context, /--- FILE: z-target\.txt ---/);
  assert.match(context, /target payload/);
  assert.ok(context.indexOf('--- FILE: main.ts (active) ---') < context.indexOf('--- FILE: z-target.txt ---'));
  assert.ok(context.indexOf('--- FILE: z-target.txt ---') < context.indexOf('--- FILE: a.txt ---'));

  const escaped = await buildWorkspaceContext(root, '../secret.txt', 'summary');
  assert.doesNotMatch(escaped, /outside secret/);
  assert.doesNotMatch(escaped, /secret\.txt/);
});

test('workspace context truncates oversized files and caps total size', async () => {
  const root = await makeWorkspace({
    'big.txt': 'x'.repeat(12000),
    'other.txt': 'y'.repeat(4000),
  });

  const context = await buildWorkspaceContext(root, 'big.txt', '');
  assert.match(context, /\[truncated\]/);
  assert.ok(context.length < 10000);
  assert.doesNotMatch(context, /y{4000}/);
});

test('agent system prompt includes workspace context only when present', async () => {
  assert.equal(buildAgentSystemPrompt(''), AGENT_SYSTEM_PROMPT);
  assert.equal(buildAgentSystemPrompt('   '), AGENT_SYSTEM_PROMPT);
  assert.match(AGENT_SYSTEM_PROMPT, /Reuse existing filenames, classes, IDs, and markup/);
  assert.match(AGENT_SYSTEM_PROMPT, /one fenced code block per file/);
  assert.match(AGENT_SYSTEM_PROMPT, /complete file content/);
  assert.match(AGENT_SYSTEM_PROMPT, /Never inline CSS or JavaScript/);
  assert.match(AGENT_SYSTEM_PROMPT, /href or src must match that file's emitted path/);
  assert.doesNotMatch(AGENT_SYSTEM_PROMPT, /exactly one fenced code block/);

  const withContext = buildAgentSystemPrompt('Workspace files:\n- index.html');
  assert.ok(withContext.startsWith(AGENT_SYSTEM_PROMPT));
  assert.match(withContext, /Workspace context:\nWorkspace files:\n- index\.html/);
});

test('agent route injects active workspace file context into the provider system prompt', async () => {
  const root = await makeWorkspace({
    'index.html': '<h1 class="hero">Existing</h1>\n<link rel="stylesheet" href="style.css">\n',
    'style.css': '.hero { color: red; }\n',
  });

  type CapturedBody = {
    model: string;
    messages: { role: string; content: string }[];
  };
  let captured: CapturedBody | null = null;
  const stub = createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
      res.writeHead(404).end();
      return;
    }

    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      captured = JSON.parse(Buffer.concat(chunks).toString('utf8')) as CapturedBody;
      res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8' });
      const frame = {
        choices: [{ delta: { content: 'Updated style.\n```css style.css\n.hero { color: blue; }\n```' } }],
      };
      res.write(`data: ${JSON.stringify(frame)}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    });
  });
  await new Promise<void>((resolve) => stub.listen(0, '127.0.0.1', resolve));
  const stubPort = (stub.address() as AddressInfo).port;
  const server = await startStudioServer({
    workspaceRoot: root,
    agentConfig: readAgentConfig({}),
    distDir: path.join(tmpdir(), 'typeshi-context-missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });

  try {
    const response = await fetch(`${server.url}/api/agent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'bikin style css buat index html yang ada' }],
        activePath: 'index.html',
        credentials: {
          provider: 'openai',
          baseUrl: `http://127.0.0.1:${stubPort}/v1`,
          model: 'stub-model',
          apiKey: 'stub-key',
        },
      }),
    });
    assert.equal(response.status, 200);
    const trace = await response.text();
    assert.match(trace, /Updated style\./);

    assert.ok(captured);
    const payload = captured as CapturedBody;
    assert.equal(payload.model, 'stub-model');
    const system = payload.messages.find((message) => message.role === 'system');
    assert.ok(system);
    assert.match(system.content, /Reuse existing filenames, classes, IDs, and markup/);
    assert.match(system.content, /Workspace files:/);
    assert.match(system.content, /<h1 class="hero">Existing<\/h1>/);
    assert.match(system.content, /\.hero \{ color: red; \}/);
    assert.equal(payload.messages.at(-1)?.role, 'user');
    assert.equal(payload.messages.at(-1)?.content, 'bikin style css buat index html yang ada');
  } finally {
    await server.close();
    await new Promise<void>((resolve, reject) =>
      stub.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
