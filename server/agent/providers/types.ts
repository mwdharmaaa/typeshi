import type { AgentAttachment } from '../../../shared/attachments.ts';
import type { AgentMessage } from '../../../shared/types.ts';
import type { AgentConfig } from '../agent-config.ts';
import type { EmitEvent } from '../demo-stream.ts';

export type LiveStreamArgs = {
  config: AgentConfig;
  messages: AgentMessage[];
  attachments?: AgentAttachment[];
  systemPrompt?: string;
  emit: EmitEvent;
  signal: AbortSignal;
};

export type ProviderChunkError = {
  error?: { message?: unknown };
};

export function providerError(chunk: ProviderChunkError): Error | null {
  if (!chunk.error) return null;
  const message =
    typeof chunk.error.message === 'string' && chunk.error.message.trim()
      ? chunk.error.message
      : 'unknown provider error';
  return new Error(`Provider error: ${message}`);
}
