import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  MAX_IMAGE_ATTACHMENT_BYTES,
  MAX_TEXT_ATTACHMENT_BYTES,
  isImageAttachmentMime,
  isTextAttachmentCandidate,
} from '../shared/attachments.ts';
import type { AgentAttachment, AgentImageAttachment } from '../shared/attachments.ts';
import { readAgentConfig } from '../server/agent/agent-config.ts';
import { buildAgentSystemPrompt } from '../server/agent/agent-prompt.ts';
import {
  buildImageAttachmentsNotice,
  buildTextAttachmentsContext,
  sanitizeAttachments,
} from '../server/agent/agent-attachments.ts';
import { buildAnthropicMessages } from '../server/agent/providers/anthropic.ts';
import { buildGeminiContents } from '../server/agent/providers/gemini.ts';
import { buildOpenAiMessages } from '../server/agent/providers/openai.ts';
import { startStudioServer } from '../server/app-server.ts';
import { bytesToBase64, readAgentAttachment } from '../src/agent/attachments.ts';

const PNG_BASE64 = 'iVBORw0KGgo=';
const IMAGE: AgentImageAttachment = {
  kind: 'image',
  name: 'ref.png',
  mimeType: 'image/png',
  size: 8,
  dataBase64: PNG_BASE64,
};
const TEXT_ATTACHMENT: AgentAttachment = {
  kind: 'text',
  name: 'spec.txt',
  mimeType: 'text/plain',
  size: 31,
  content: 'Use blue buttons from the spec.',
};

test('attachment classifiers recognize supported images and text or code files', () => {
  assert.equal(isImageAttachmentMime('image/png'), true);
  assert.equal(isImageAttachmentMime('image/jpeg'), true);
  assert.equal(isImageAttachmentMime('image/webp'), true);
  assert.equal(isImageAttachmentMime('image/gif'), true);
  assert.equal(isImageAttachmentMime('image/svg+xml'), false);

  assert.equal(isTextAttachmentCandidate('notes.md', ''), true);
  assert.equal(isTextAttachmentCandidate('card.css', 'text/css'), true);
  assert.equal(isTextAttachmentCandidate('data.json', 'application/json'), true);
  assert.equal(isTextAttachmentCandidate('archive.pdf', 'application/pdf'), false);
  assert.equal(isTextAttachmentCandidate('photo.png', 'image/png'), false);
});

test('sanitizeAttachments normalizes valid image and text attachments and names', () => {
  const attachments = sanitizeAttachments([
    {
      kind: 'image',
      name: '../../ref.png',
      mimeType: 'IMAGE/PNG',
      size: 999,
      dataBase64: ` ${PNG_BASE64} `,
    },
    {
      kind: 'text',
      name: 'folder/spec.txt',
      mimeType: 'text/plain',
      size: 1,
      content: 'Use blue buttons from the spec.',
    },
  ]);

  assert.deepEqual(attachments, [
    {
      kind: 'image',
      name: 'ref.png',
      mimeType: 'image/png',
      size: 8,
      dataBase64: PNG_BASE64,
    },
    {
      kind: 'text',
      name: 'spec.txt',
      mimeType: 'text/plain',
      size: 31,
      content: 'Use blue buttons from the spec.',
    },
  ]);

  assert.deepEqual(sanitizeAttachments(undefined), []);
  assert.deepEqual(sanitizeAttachments(null), []);
});

test('sanitizeAttachments rejects invalid counts, kinds, image data, signatures, and oversize payloads', () => {
  const many = Array.from({ length: 5 }, () => TEXT_ATTACHMENT);
  assert.throws(() => sanitizeAttachments(many), /At most 4 attachments/);
  assert.throws(() => sanitizeAttachments('nope'), /attachments must be an array/);
  assert.throws(() => sanitizeAttachments([{ kind: 'audio', name: 'x' }]), /Unsupported attachment kind/);
  assert.throws(
    () =>
      sanitizeAttachments([
        { kind: 'image', name: 'x.svg', mimeType: 'image/svg+xml', dataBase64: PNG_BASE64 },
      ]),
    /Unsupported image type/,
  );
  assert.throws(
    () =>
      sanitizeAttachments([{ kind: 'image', name: 'x.png', mimeType: 'image/png', dataBase64: '***' }]),
    /Image attachment data is invalid/,
  );
  assert.throws(
    () =>
      sanitizeAttachments([
        { kind: 'image', name: 'x.jpg', mimeType: 'image/jpeg', dataBase64: PNG_BASE64 },
      ]),
    /Image attachment content does not match image\/jpeg/,
  );

  const hugeImage = Buffer.alloc(MAX_IMAGE_ATTACHMENT_BYTES + 1, 0).toString('base64');
  assert.throws(
    () =>
      sanitizeAttachments([
        { kind: 'image', name: 'huge.png', mimeType: 'image/png', dataBase64: hugeImage },
      ]),
    /Image attachment exceeds 4 MB/,
  );

  assert.throws(
    () =>
      sanitizeAttachments([
        {
          kind: 'text',
          name: 'huge.txt',
          mimeType: 'text/plain',
          content: 'x'.repeat(MAX_TEXT_ATTACHMENT_BYTES + 1),
        },
      ]),
    /Text attachment exceeds 256 KB/,
  );
});

test('text attachment context and image notice describe attached files clearly', () => {
  const textContext = buildTextAttachmentsContext([IMAGE, TEXT_ATTACHMENT]);
  assert.match(textContext, /--- ATTACHED FILE: spec\.txt \(text\/plain\) ---/);
  assert.match(textContext, /Use blue buttons from the spec\./);
  assert.match(textContext, /--- END ATTACHED FILE: spec\.txt ---/);
  assert.equal(buildTextAttachmentsContext([IMAGE]), '');

  assert.equal(
    buildImageAttachmentsNotice([IMAGE, TEXT_ATTACHMENT]),
    'Attached images in the latest user message: ref.png (image/png)',
  );
  assert.equal(buildImageAttachmentsNotice([TEXT_ATTACHMENT]), '');

  const prompt = buildAgentSystemPrompt(textContext);
  assert.match(prompt, /ATTACHED FILE: spec\.txt/);
});

test('provider message builders attach images to the latest user message only when present', () => {
  const messages = [
    { role: 'user' as const, content: 'First prompt' },
    { role: 'assistant' as const, content: 'First answer' },
    { role: 'user' as const, content: 'Apply the attached reference' },
  ];
  const expectedUrl = `data:image/png;base64,${PNG_BASE64}`;

  assert.deepEqual(buildOpenAiMessages(messages, [IMAGE, TEXT_ATTACHMENT]), [
    { role: 'user', content: 'First prompt' },
    { role: 'assistant', content: 'First answer' },
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Apply the attached reference' },
        { type: 'image_url', image_url: { url: expectedUrl } },
      ],
    },
  ]);
  assert.deepEqual(buildOpenAiMessages(messages, []), messages);

  assert.deepEqual(buildAnthropicMessages(messages, [IMAGE]), [
    { role: 'user', content: 'First prompt' },
    { role: 'assistant', content: 'First answer' },
    {
      role: 'user',
      content: [
        { type: 'text', text: 'Apply the attached reference' },
        {
          type: 'image',
          source: { type: 'base64', media_type: 'image/png', data: PNG_BASE64 },
        },
      ],
    },
  ]);
  assert.deepEqual(buildAnthropicMessages(messages, []), messages);

  assert.deepEqual(buildGeminiContents(messages, [IMAGE]), [
    { role: 'user', parts: [{ text: 'First prompt' }] },
    { role: 'model', parts: [{ text: 'First answer' }] },
    {
      role: 'user',
      parts: [
        { text: 'Apply the attached reference' },
        { inline_data: { mime_type: 'image/png', data: PNG_BASE64 } },
      ],
    },
  ]);
  assert.deepEqual(buildGeminiContents(messages, []), [
    { role: 'user', parts: [{ text: 'First prompt' }] },
    { role: 'model', parts: [{ text: 'First answer' }] },
    { role: 'user', parts: [{ text: 'Apply the attached reference' }] },
  ]);
});

test('frontend attachment helper encodes base64 and reads text and image files', async () => {
  assert.equal(bytesToBase64(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), 'iVBORw==');

  const textFile = new File(['.card { color: blue; }\n'], 'card.css', { type: 'text/css' });
  const textAttachment = await readAgentAttachment(textFile);
  assert.deepEqual(textAttachment, {
    kind: 'text',
    name: 'card.css',
    mimeType: 'text/css',
    size: 23,
    content: '.card { color: blue; }\n',
  });

  const imageBytes = Uint8Array.from(Buffer.from(PNG_BASE64, 'base64'));
  const imageFile = new File([imageBytes.buffer as ArrayBuffer], 'ref.png', { type: 'image/png' });
  const imageAttachment = await readAgentAttachment(imageFile);
  assert.deepEqual(imageAttachment, {
    kind: 'image',
    name: 'ref.png',
    mimeType: 'image/png',
    size: 8,
    dataBase64: PNG_BASE64,
  });

  await assert.rejects(
    () => readAgentAttachment(new File(['pdf'], 'archive.pdf', { type: 'application/pdf' })),
    /Unsupported attachment type/,
  );
});

test('agent route injects text attachments into the system prompt and images into the user content', async () => {
  const root = path.join(await mkdtemp(path.join(tmpdir(), 'typeshi-attach-')), 'workspace');
  const { mkdir } = await import('node:fs/promises');
  await mkdir(root, { recursive: true });

  type CapturedMessage = { role: string; content: string | unknown[] };
  type CapturedBody = { model: string; messages: CapturedMessage[] };
  let captured: CapturedBody | null = null;
  let calls = 0;
  const stub = createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
      res.writeHead(404).end();
      return;
    }

    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      calls += 1;
      captured = JSON.parse(Buffer.concat(chunks).toString('utf8')) as CapturedBody;
      res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8' });
      const frame = { choices: [{ delta: { content: 'Attachments received.' } }] };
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
    distDir: path.join(tmpdir(), 'typeshi-attach-missing-dist'),
    host: '127.0.0.1',
    port: 0,
  });

  try {
    const credentials = {
      provider: 'openai',
      baseUrl: `http://127.0.0.1:${stubPort}/v1`,
      model: 'stub-model',
      apiKey: 'stub-key',
    };
    const response = await fetch(`${server.url}/api/agent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Apply the attached reference' }],
        credentials,
        attachments: [TEXT_ATTACHMENT, IMAGE],
      }),
    });
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Attachments received\./);

    assert.ok(captured);
    const payload = captured as CapturedBody;
    const system = payload.messages.find((message) => message.role === 'system');
    assert.ok(system && typeof system.content === 'string');
    assert.match(system.content, /ATTACHED FILE: spec\.txt \(text\/plain\)/);
    assert.match(system.content, /Use blue buttons from the spec\./);
    assert.match(system.content, /Attached images in the latest user message: ref\.png \(image\/png\)/);

    const last = payload.messages.at(-1);
    assert.ok(last && Array.isArray(last.content));
    assert.deepEqual(last.content, [
      { type: 'text', text: 'Apply the attached reference' },
      {
        type: 'image_url',
        image_url: { url: `data:image/png;base64,${PNG_BASE64}` },
      },
    ]);

    const invalid = await fetch(`${server.url}/api/agent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'bad attachment' }],
        credentials,
        attachments: [{ kind: 'image', name: 'bad.png', mimeType: 'image/png', dataBase64: '***' }],
      }),
    });
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { error: 'Image attachment data is invalid' });
    assert.equal(calls, 1);
  } finally {
    await server.close();
    await new Promise<void>((resolve, reject) =>
      stub.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
