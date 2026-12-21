import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  AGENT_SYSTEM_PROMPT,
  DISCUSSION_SYSTEM_PROMPT,
  buildAgentSystemPrompt,
} from '../server/agent/agent-prompt.ts';
import { readAgentConfig } from '../server/agent/agent-config.ts';
import { pickDemoReply } from '../server/agent/demo-snippets.ts';
import { startStudioServer } from '../server/app-server.ts';
import { streamAgent } from '../src/api/agent-stream.ts';
import { parseAgentReply } from '../shared/fences.ts';

async function makeWorkspace(files: Record<string, string>): Promise<string> {
  const root = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-chat-mode-')), 'workspace');
  await mkdir(root, { recursive: true });

  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  return root;
}

function joinDeltas(trace: string): string {
  let reply = '';
  for (const frame of trace.split('\n\n')) {
    const line = frame
      .split('\n')
      .map((part) => part.trim())
      .find((part) => part.startsWith('data:'));
    if (!line) continue;
    const event = JSON.parse(line.slice(5).trim()) as { type?: string; text?: string };
    if (event.type === 'delta' && event.text) reply += event.text;
  }
  return reply;
}

test('discussion system prompt is conversational and keeps workspace context', () => {
  assert.notEqual(DISCUSSION_SYSTEM_PROMPT, AGENT_SYSTEM_PROMPT);
  assert.match(DISCUSSION_SYSTEM_PROMPT, /conversational prose/i);
  assert.match(DISCUSSION_SYSTEM_PROMPT, /Do not emit fenced file blocks/i);
  assert.match(DISCUSSION_SYSTEM_PROMPT, /No emojis, no em dashes, and no bullet lists/);
  assert.equal(buildAgentSystemPrompt('', 'discuss'), DISCUSSION_SYSTEM_PROMPT);
  assert.equal(buildAgentSystemPrompt('', 'code'), AGENT_SYSTEM_PROMPT);

  const withContext = buildAgentSystemPrompt('Workspace files:\n- index.html', 'discuss');
  assert.ok(withContext.startsWith(DISCUSSION_SYSTEM_PROMPT));
  assert.match(withContext, /Workspace context:\nWorkspace files:\n- index\.html/);
});

test('demo discussion replies stay plain prose with no fenced code blocks', () => {
  const prompts = [
    'Help me plan the next change before I write code.',
    'Explain the tradeoffs of splitting HTML and CSS files.',
    'What should we talk through first?',
  ];

  for (const prompt of prompts) {
    const reply = pickDemoReply(prompt, 'discuss');
    const segments = parseAgentReply(reply);

    assert.ok(reply.length > 80);
    assert.equal(reply.includes('```'), false);
    assert.equal(reply.includes('\u2014'), false);
    assert.ok(segments.length > 0);
    assert.equal(segments.every((segment) => segment.kind === 'text'), true);
  }

  assert.equal(pickDemoReply(prompts[0]).includes('```'), true);
});

test('streamAgent sends the selected chatMode in the request payload', async () => {
  const originalFetch = globalThis.fetch;
  let captured: Record<string, unknown> | null = null;

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    captured = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
    return new Response('data: {"type":"done"}\n\n', {
      status: 200,
      headers: { 'content-type': 'text/event-stream; charset=utf-8' },
    });
  }) as typeof fetch;

  try {
    const events: unknown[] = [];
    await streamAgent(
      [{ role: 'user', content: 'Talk this through with me.' }],
      null,
      'index.html',
      [],
      'discuss',
      (event) => events.push(event),
      new AbortController().signal,
    );
    assert.deepEqual(events, [{ type: 'done' }]);
  } finally {
    globalThis.fetch = originalFetch;
  }

  const payload = captured as Record<string, unknown> | null;
  assert.ok(payload);
  assert.equal(payload.chatMode, 'discuss');
  assert.equal(payload.activePath, 'index.html');
});

test('agent route forwards discuss chatMode to the live provider with workspace context', async () => {
  const root = await makeWorkspace({
    'index.html': '<h1 class="hero">Existing</h1>\n',
  });
  const captured: { messages: { role: string; content: string }[] }[] = [];
  const stub = createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
      res.writeHead(404).end();
      return;
    }

    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      captured.push(JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
        messages: { role: string; content: string }[];
      });
      res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8' });
      const frame = { choices: [{ delta: { content: 'Let us talk it through.' } }] };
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
    distDir: path.join(tmpdir(), 'typeshi-chat-mode-missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });
  const credentials = {
    provider: 'openai',
    baseUrl: `http://127.0.0.1:${stubPort}/v1`,
    model: 'stub-model',
    apiKey: 'stub-key',
  };

  try {
    const discussResponse = await fetch(`${server.url}/api/agent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'How should I structure this page?' }],
        activePath: 'index.html',
        chatMode: 'discuss',
        credentials,
      }),
    });
    assert.equal(discussResponse.status, 200);
    assert.match(await discussResponse.text(), /Let us talk it through\./);
    assert.equal(captured.length, 1);
    const discussSystem = captured[0]?.messages.find((message) => message.role === 'system');
    assert.ok(discussSystem);
    assert.match(discussSystem.content, /conversational prose/i);
    assert.match(discussSystem.content, /Workspace files:/);
    assert.match(discussSystem.content, /<h1 class="hero">Existing<\/h1>/);
    assert.doesNotMatch(discussSystem.content, /one fenced code block per file/);

    const invalidResponse = await fetch(`${server.url}/api/agent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Write the file.' }],
        activePath: 'index.html',
        chatMode: 'unknown-mode',
        credentials,
      }),
    });
    assert.equal(invalidResponse.status, 200);
    await invalidResponse.text();
    assert.equal(captured.length, 2);
    const codeSystem = captured[1]?.messages.find((message) => message.role === 'system');
    assert.ok(codeSystem);
    assert.match(codeSystem.content, /one fenced code block per file/);
    assert.doesNotMatch(codeSystem.content, /conversational prose/i);
  } finally {
    await server.close();
    await new Promise<void>((resolve, reject) =>
      stub.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

test('agent route streams plain prose demo replies for discuss chatMode', async () => {
  const root = await makeWorkspace({ 'index.html': '<p>demo</p>\n' });
  const server = await startStudioServer({
    workspaceRoot: root,
    agentConfig: readAgentConfig({}),
    distDir: path.join(tmpdir(), 'typeshi-chat-mode-missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });

  try {
    const response = await fetch(`${server.url}/api/agent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Help me plan the next change before I write code.' }],
        chatMode: 'discuss',
      }),
    });
    assert.equal(response.status, 200);
    const reply = joinDeltas(await response.text());
    assert.ok(reply.length > 80);
    assert.equal(reply.includes('```'), false);
    assert.equal(reply.includes('\u2014'), false);
    assert.equal(parseAgentReply(reply).every((segment) => segment.kind === 'text'), true);
  } finally {
    await server.close();
  }
});
