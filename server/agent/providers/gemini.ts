import type { AgentMessage } from '../../../shared/types.ts';
import { AGENT_SYSTEM_PROMPT } from '../agent-prompt.ts';
import { providerFetch } from './request.ts';
import { readSseData } from './sse.ts';
import type { LiveStreamArgs, ProviderChunkError } from './types.ts';
import { providerError } from './types.ts';

type GeminiChunk = ProviderChunkError & {
  candidates?: { content?: { parts?: { text?: unknown }[] } }[];
};

export function parseGeminiPayload(payload: string): string | null {
  if (!payload || payload === '[DONE]') return null;

  let parsed: GeminiChunk;
  try {
    parsed = JSON.parse(payload) as GeminiChunk;
  } catch {
    return null;
  }

  const failure = providerError(parsed);
  if (failure) throw failure;

  const parts = parsed.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;

  const text = parts
    .map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('');

  return text.length > 0 ? text : null;
}

function toGeminiContents(messages: AgentMessage[]): unknown[] {
  return messages.map((message) => ({
    role: message.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: message.content }],
  }));
}

export async function streamGemini(args: LiveStreamArgs): Promise<void> {
  const { config, messages, emit, signal } = args;
  const model = (config.model ?? '').replace(/^models\//, '');
  const endpoint = `${config.baseUrl}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;

  const response = await providerFetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(config.apiKey ? { 'x-goog-api-key': config.apiKey } : {}),
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: args.systemPrompt ?? AGENT_SYSTEM_PROMPT }] },
      contents: toGeminiContents(messages),
      generationConfig: { temperature: 0.4 },
    }),
    signal,
  });

  for await (const payload of readSseData(response.body as ReadableStream<Uint8Array>)) {
    const text = parseGeminiPayload(payload);
    if (text) emit({ type: 'delta', text });
  }
}
