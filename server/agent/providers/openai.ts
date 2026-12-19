import { randomUUID } from 'node:crypto';
import type { AgentAttachment, AgentImageAttachment } from '../../../shared/attachments.ts';
import type { AgentMessage } from '../../../shared/types.ts';
import { AGENT_SYSTEM_PROMPT } from '../agent-prompt.ts';
import { providerFetch } from './request.ts';
import { readSseData } from './sse.ts';
import type { LiveStreamArgs, ProviderChunkError } from './types.ts';
import { providerError } from './types.ts';

type OpenAiContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

type OpenAiMessage = {
  role: 'user' | 'assistant' | 'system';
  content: string | OpenAiContentPart[];
};

export function buildOpenAiMessages(
  messages: AgentMessage[],
  attachments: AgentAttachment[] = [],
): OpenAiMessage[] {
  const images = attachments.filter(
    (attachment): attachment is AgentImageAttachment => attachment.kind === 'image',
  );
  if (images.length === 0) {
    return messages.map((message) => ({ role: message.role, content: message.content }));
  }

  let lastUserIndex = -1;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === 'user') {
      lastUserIndex = index;
      break;
    }
  }

  return messages.map((message, index) => {
    if (index !== lastUserIndex) {
      return { role: message.role, content: message.content };
    }

    return {
      role: message.role,
      content: [
        { type: 'text', text: message.content },
        ...images.map((image) => ({
          type: 'image_url' as const,
          image_url: { url: `data:${image.mimeType};base64,${image.dataBase64}` },
        })),
      ],
    };
  });
}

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
        ...buildOpenAiMessages(messages, args.attachments),
      ],
    }),
    signal,
  });

  for await (const payload of readSseData(response.body as ReadableStream<Uint8Array>)) {
    const text = parseOpenAiPayload(payload);
    if (text) emit({ type: 'delta', text });
  }
}
