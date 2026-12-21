import type { AgentAttachment } from '@shared/attachments';
import type {
  AgentChatMode,
  AgentCredentials,
  AgentMessage,
  AgentStreamEvent,
} from '@shared/types';

export async function streamAgent(
  messages: AgentMessage[],
  credentials: AgentCredentials | null,
  activePath: string | null,
  attachments: AgentAttachment[],
  chatMode: AgentChatMode,
  onEvent: (event: AgentStreamEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const response = await fetch('/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages, credentials, activePath, attachments, chatMode }),
    signal,
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Agent request failed with status ${response.status}`);
  }

  if (!response.body) {
    throw new Error('Agent returned an empty stream');
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += value;
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      const dataLine = frame
        .split('\n')
        .map((line) => line.trim())
        .find((line) => line.startsWith('data:'));

      if (!dataLine) continue;

      try {
        const event = JSON.parse(dataLine.slice(5).trim()) as AgentStreamEvent;
        onEvent(event);
      } catch {
        continue;
      }
    }
  }
}
