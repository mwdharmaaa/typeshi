import { AGENT_SYSTEM_PROMPT } from '../agent-prompt.ts';
import { providerFetch } from './request.ts';
import { readSseData } from './sse.ts';
import type { LiveStreamArgs, ProviderChunkError } from './types.ts';
import { providerError } from './types.ts';

const ANTHROPIC_VERSION = '2023-06-01';

type AnthropicChunk = ProviderChunkError & {
  type?: string;
  delta?: { type?: string; text?: unknown };
};

export type AnthropicPayload = {
  text: string | null;
  done: boolean;
};

export function parseAnthropicPayload(payload: string): AnthropicPayload {
  if (!payload || payload === '[DONE]') return { text: null, done: true };

  let parsed: AnthropicChunk;
  try {
    parsed = JSON.parse(payload) as AnthropicChunk;
  } catch {
    return { text: null, done: false };
  }

  const failure = providerError(parsed);
  if (failure) throw failure;

  if (parsed.type === 'message_stop') return { text: null, done: true };

  if (parsed.type === 'content_block_delta' && typeof parsed.delta?.text === 'string') {
    return { text: parsed.delta.text, done: false };
  }

  return { text: null, done: false };
}

export async function streamAnthropic(args: LiveStreamArgs): Promise<void> {
  const { config, messages, emit, signal } = args;

  const response = await providerFetch(`${config.baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'anthropic-version': ANTHROPIC_VERSION,
      ...(config.apiKey ? { 'x-api-key': config.apiKey } : {}),
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 2048,
      temperature: 0.4,
      stream: true,
      system: args.systemPrompt ?? AGENT_SYSTEM_PROMPT,
      messages,
    }),
    signal,
  });

  for await (const payload of readSseData(response.body as ReadableStream<Uint8Array>)) {
    const parsed = parseAnthropicPayload(payload);
    if (parsed.text) emit({ type: 'delta', text: parsed.text });
    if (parsed.done) break;
  }
}
