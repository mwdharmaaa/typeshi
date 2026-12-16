import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAnthropicPayload } from '../server/agent/providers/anthropic.ts';
import { parseGeminiPayload } from '../server/agent/providers/gemini.ts';
import { parseOpenAiPayload } from '../server/agent/providers/openai.ts';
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
