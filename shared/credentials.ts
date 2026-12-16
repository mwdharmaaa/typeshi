import type { AgentCredentials } from './types.ts';
import { AGENT_PROVIDERS } from './types.ts';

const MAX_KEY_CHARS = 512;
const MAX_MODEL_CHARS = 200;
const MAX_URL_CHARS = 500;

export function normalizeStoredCredentials(value: unknown): AgentCredentials | null {
  if (typeof value !== 'object' || value === null) return null;

  const parsed = value as Partial<AgentCredentials>;
  const provider = parsed.provider as string;

  if (!(AGENT_PROVIDERS as readonly string[]).includes(provider)) return null;
  if (typeof parsed.model !== 'string' || typeof parsed.baseUrl !== 'string') return null;
  if (typeof parsed.apiKey !== 'string') return null;

  const model = parsed.model.trim();
  const baseUrl = parsed.baseUrl.trim();

  if (!model || !baseUrl) return null;
  if (model.length > MAX_MODEL_CHARS || baseUrl.length > MAX_URL_CHARS) return null;
  if (parsed.apiKey.length > MAX_KEY_CHARS) return null;

  return {
    provider: provider as AgentCredentials['provider'],
    baseUrl,
    model,
    apiKey: parsed.apiKey,
  };
}
