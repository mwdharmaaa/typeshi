import { AGENT_SYSTEM_PROMPT } from '../agent-prompt.ts';
import { providerFetch } from './request.ts';
import { readSseData } from './sse.ts';
import type { LiveStreamArgs, ProviderChunkError } from './types.ts';
import { providerError } from './types.ts';

type OpenAiChunk = ProviderChunkError & {
  choices?: { delta?: { content?: unknown } }[];
};

export function parseOpenAiPayload(payload: string): string | null {
  if (!payload || payload === '[DONE]') return null;

  let parsed: OpenAiChunk;
  try {
    parsed = JSON.parse(payload) as OpenAiChunk;
  } catch {
    return null;
  }

  const failure = providerError(parsed);
  if (failure) throw failure;

  const content = parsed.choices?.[0]?.delta?.content;
  return typeof content === 'string' && content.length > 0 ? content : null;
}

export async function streamOpenAi(args: LiveStreamArgs): Promise<void> {
  const { config, messages, emit, signal } = args;

  const response = await providerFetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}),
    },
    body: JSON.stringify({
      model: config.model,
      stream: true,
      temperature: 0.4,
      messages: [{ role: 'system', content: AGENT_SYSTEM_PROMPT }, ...messages],
    }),
    signal,
  });

  for await (const payload of readSseData(response.body as ReadableStream<Uint8Array>)) {
    const text = parseOpenAiPayload(payload);
    if (text) emit({ type: 'delta', text });
  }
}
