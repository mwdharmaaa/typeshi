import type { AgentAttachment, AgentImageAttachment } from '../../../shared/attachments.ts';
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

export function buildGeminiContents(
  messages: AgentMessage[],
  attachments: AgentAttachment[] = [],
): unknown[] {
  const images = attachments.filter(
    (attachment): attachment is AgentImageAttachment => attachment.kind === 'image',
  );
  let lastUserIndex = -1;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === 'user') {
      lastUserIndex = index;
      break;
    }
  }

  return messages.map((message, index) => {
    const parts: unknown[] = [{ text: message.content }];

    if (index === lastUserIndex) {
      for (const image of images) {
        parts.push({
          inline_data: { mime_type: image.mimeType, data: image.dataBase64 },
        });
      }
    }

    return {
      role: message.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });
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
      contents: buildGeminiContents(messages, args.attachments),
      generationConfig: { temperature: 0.4 },
    }),
    signal,
  });

  for await (const payload of readSseData(response.body as ReadableStream<Uint8Array>)) {
    const text = parseGeminiPayload(payload);
    if (text) emit({ type: 'delta', text });
  }
}
