import { randomUUID } from 'node:crypto';
import { AGENT_SYSTEM_PROMPT } from '../agent-prompt.ts';
import { providerFetch } from './request.ts';
import { readSseData } from './sse.ts';
import type { LiveStreamArgs, ProviderChunkError } from './types.ts';
import { providerError } from './types.ts';

const OPENCODE_SESSION_ID = `typeshi-${randomUUID()}`;

type OpenAiChunk = ProviderChunkError & {
  choices?: { delta?: { content?: unknown } }[];
};

export function isOpenCodeGateway(baseUrl: string): boolean {
  try {
    return new URL(baseUrl).hostname === 'opencode.ai';
  } catch {
    return false;
  }
}

export function buildOpenAiHeaders(
  config: { baseUrl: string; apiKey: string | null },
  sessionId: string = OPENCODE_SESSION_ID,
): Record<string, string> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (config.apiKey) headers.authorization = `Bearer ${config.apiKey}`;
  if (isOpenCodeGateway(config.baseUrl)) headers['x-opencode-session'] = sessionId;
  return headers;
}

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
    headers: buildOpenAiHeaders(config),
    body: JSON.stringify({
      model: config.model,
      stream: true,
      temperature: 0.4,
      messages: [
        { role: 'system', content: args.systemPrompt ?? AGENT_SYSTEM_PROMPT },
        ...messages,
      ],
    }),
    signal,
  });

  for await (const payload of readSseData(response.body as ReadableStream<Uint8Array>)) {
    const text = parseOpenAiPayload(payload);
    if (text) emit({ type: 'delta', text });
  }
}
