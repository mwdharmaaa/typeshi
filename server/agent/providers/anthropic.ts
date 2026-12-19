import type { AgentAttachment, AgentImageAttachment } from '../../../shared/attachments.ts';
import type { AgentMessage } from '../../../shared/types.ts';
import { AGENT_SYSTEM_PROMPT } from '../agent-prompt.ts';
import { providerFetch } from './request.ts';
import { readSseData } from './sse.ts';
import type { LiveStreamArgs, ProviderChunkError } from './types.ts';
import { providerError } from './types.ts';

const ANTHROPIC_VERSION = '2023-06-01';

type AnthropicContentPart =
  | { type: 'text'; text: string }
  | {
      type: 'image';
      source: { type: 'base64'; media_type: AgentImageAttachment['mimeType']; data: string };
    };

type AnthropicMessage = {
  role: 'user' | 'assistant';
  content: string | AnthropicContentPart[];
};

export function buildAnthropicMessages(
  messages: AgentMessage[],
  attachments: AgentAttachment[] = [],
): AnthropicMessage[] {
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
          type: 'image' as const,
          source: {
            type: 'base64' as const,
            media_type: image.mimeType,
            data: image.dataBase64,
          },
        })),
      ],
    };
  });
}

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
      messages: buildAnthropicMessages(messages, args.attachments),
    }),
    signal,
  });

  for await (const payload of readSseData(response.body as ReadableStream<Uint8Array>)) {
    const parsed = parseAnthropicPayload(payload);
    if (parsed.text) emit({ type: 'delta', text: parsed.text });
    if (parsed.done) break;
  }
}
