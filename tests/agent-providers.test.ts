import assert from 'node:assert/strict';
import { getDefaultResultOrder } from 'node:dns';
import test from 'node:test';
import { parseAnthropicPayload } from '../server/agent/providers/anthropic.ts';
import { describeProviderFetchError } from '../server/agent/providers/request.ts';
import { parseGeminiPayload } from '../server/agent/providers/gemini.ts';
import {
  buildOpenAiHeaders,
  isOpenCodeGateway,
  parseOpenAiPayload,
} from '../server/agent/providers/openai.ts';
import { readSseData } from '../server/agent/providers/sse.ts';

test('openai deltas are extracted and control frames ignored', () => {
  assert.equal(
    parseOpenAiPayload(JSON.stringify({ choices: [{ delta: { content: 'const' } }] })),
    'const',
  );
  assert.equal(parseOpenAiPayload('[DONE]'), null);
  assert.equal(parseOpenAiPayload(JSON.stringify({ choices: [{ delta: {} }] })), null);
  assert.equal(parseOpenAiPayload('not json'), null);
});

test('openai provider errors surface their message', () => {
  assert.throws(
    () => parseOpenAiPayload(JSON.stringify({ error: { message: 'bad key' } })),
    /bad key/,
  );
});

test('opencode gateway requests carry the mandatory session header', () => {
  assert.equal(isOpenCodeGateway('https://opencode.ai/zen/go/v1'), true);
  assert.equal(isOpenCodeGateway('https://opencode.ai/inference/go/openai/v1'), true);
  assert.equal(isOpenCodeGateway('https://api.deepseek.com'), false);
  assert.equal(isOpenCodeGateway('not-a-url'), false);

  assert.deepEqual(
    buildOpenAiHeaders(
      { baseUrl: 'https://opencode.ai/zen/go/v1', apiKey: 'oc_sk_test' },
      'typeshi-test-session',
    ),
    {
      'content-type': 'application/json',
      authorization: 'Bearer oc_sk_test',
      'x-opencode-session': 'typeshi-test-session',
    },
  );
  assert.deepEqual(
    buildOpenAiHeaders({ baseUrl: 'https://api.deepseek.com', apiKey: 'sk-test' }, 'unused'),
    {
      'content-type': 'application/json',
      authorization: 'Bearer sk-test',
    },
  );
  assert.deepEqual(
    buildOpenAiHeaders({ baseUrl: 'http://127.0.0.1:11434/v1', apiKey: null }, 'unused'),
    { 'content-type': 'application/json' },
  );
});

test('anthropic text deltas and the stop event are parsed', () => {
  assert.deepEqual(
    parseAnthropicPayload(
      JSON.stringify({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'fn' } }),
    ),
    { text: 'fn', done: false },
  );
  assert.deepEqual(parseAnthropicPayload(JSON.stringify({ type: 'message_stop' })), {
    text: null,
    done: true,
  });
  assert.throws(
    () => parseAnthropicPayload(JSON.stringify({ type: 'error', error: { message: 'nope' } })),
    /nope/,
  );
});

test('gemini parts are concatenated and empty candidates ignored', () => {
  assert.equal(
    parseGeminiPayload(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: 'export ' }, { text: 'const x = 1;' }] } }],
      }),
    ),
    'export const x = 1;',
  );
  assert.equal(parseGeminiPayload(JSON.stringify({ candidates: [{}] })), null);
  assert.throws(
    () => parseGeminiPayload(JSON.stringify({ error: { message: 'quota' } })),
    /quota/,
  );
});

test('sse parsing handles frames split across chunks', async () => {
  const encoder = new TextEncoder();
  const chunks = [
    'data: {"a":',
    '1}\n\ndata: {"b":2}\n\n',
    'data: {"c":3}',
  ];

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });

  const frames: string[] = [];
  for await (const frame of readSseData(body)) frames.push(frame);

  assert.deepEqual(frames, ['{"a":1}', '{"b":2}', '{"c":3}']);
});

test('provider networking prefers IPv4 and describes fetch failure causes', () => {
  assert.equal(getDefaultResultOrder(), 'ipv4first');

  const cause = Object.assign(new Error('connect timeout'), { code: 'ETIMEDOUT' });
  const error = new TypeError('fetch failed', { cause });
  assert.equal(describeProviderFetchError(error), 'fetch failed (ETIMEDOUT)');
  assert.equal(describeProviderFetchError(new Error('socket hang up')), 'socket hang up');
  assert.equal(describeProviderFetchError('offline'), 'network error');
});
