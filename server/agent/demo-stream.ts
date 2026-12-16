import type { AgentStreamEvent } from '../../shared/types.ts';

export type EmitEvent = (event: AgentStreamEvent) => void;

const CHUNK_SIZE = 5;
const CHUNK_DELAY_MS = 14;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function streamDemoReply(
  reply: string,
  emit: EmitEvent,
  signal: AbortSignal,
): Promise<void> {
  for (let index = 0; index < reply.length; index += CHUNK_SIZE) {
    if (signal.aborted) return;
    emit({ type: 'delta', text: reply.slice(index, index + CHUNK_SIZE) });
    await delay(CHUNK_DELAY_MS);
  }
}
