import type { AgentMessage } from '../../shared/types.ts';
import { AGENT_SYSTEM_PROMPT } from './agent-prompt.ts';
import type { AgentConfig } from './agent-config.ts';
import type { EmitEvent } from './demo-stream.ts';

type ProviderChunk = {
  choices?: { delta?: { content?: string } }[];
};

export type LiveStreamArgs = {
  config: AgentConfig;
  messages: AgentMessage[];
  emit: EmitEvent;
  signal: AbortSignal;
};

export async function streamLiveReply(args: LiveStreamArgs): Promise<void> {
  const { config, messages, emit, signal } = args;

  if (config.mode !== 'live' || !config.apiKey || !config.model) {
    throw new Error('Agent is not configured for a live provider');
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${config.apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      stream: true,
      temperature: 0.4,
      messages: [{ role: 'system', content: AGENT_SYSTEM_PROMPT }, ...messages],
    }),
    signal,
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 240);
    throw new Error(`Provider responded with ${response.status}: ${detail}`);
  }

  if (!response.body) {
    throw new Error('Provider returned an empty stream');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;

      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;

      let parsed: ProviderChunk;
      try {
        parsed = JSON.parse(payload) as ProviderChunk;
      } catch {
        continue;
      }

      const delta = parsed.choices?.[0]?.delta?.content;
      if (typeof delta === 'string' && delta.length > 0) {
        emit({ type: 'delta', text: delta });
      }
    }
  }
}
