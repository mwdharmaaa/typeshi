import { streamAnthropic } from './providers/anthropic.ts';
import { streamGemini } from './providers/gemini.ts';
import { streamOpenAi } from './providers/openai.ts';
import type { LiveStreamArgs } from './providers/types.ts';

export type { LiveStreamArgs };

export async function streamLiveReply(args: LiveStreamArgs): Promise<void> {
  const { config } = args;

  if (config.mode !== 'live' || !config.model) {
    throw new Error('Agent is not configured for a live provider');
  }

  if (config.provider === 'anthropic') {
    await streamAnthropic(args);
    return;
  }

  if (config.provider === 'gemini') {
    await streamGemini(args);
    return;
  }

  await streamOpenAi(args);
}
