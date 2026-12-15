import type { AgentCredentials } from '../../shared/types.ts';
import { AGENT_PROVIDERS } from '../../shared/types.ts';
import { HttpError } from '../http/json.ts';
import type { AgentConfig } from './agent-config.ts';
import { defaultBaseUrl, isAgentProvider, normalizeBaseUrl } from './agent-config.ts';

const MAX_KEY_CHARS = 512;
const MAX_MODEL_CHARS = 200;
const MAX_URL_CHARS = 500;

function readText(value: unknown, field: string, maxChars: number): string {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new HttpError(400, `credentials.${field} must be a string`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxChars) {
    throw new HttpError(400, `credentials.${field} is longer than ${maxChars} characters`);
  }
  return trimmed;
}

export function resolveAgentConfig(input: unknown, fallback: AgentConfig): AgentConfig {
  if (input === undefined || input === null) return fallback;

  if (typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(400, 'credentials must be an object');
  }

  const raw = input as Record<string, unknown>;
  const provider = typeof raw.provider === 'string' ? raw.provider.trim().toLowerCase() : '';

  if (!isAgentProvider(provider)) {
    throw new HttpError(400, `credentials.provider must be one of ${AGENT_PROVIDERS.join(', ')}`);
  }

  const model = readText(raw.model, 'model', MAX_MODEL_CHARS);
  if (!model) {
    throw new HttpError(400, 'credentials.model is required');
  }

  const apiKey = readText(raw.apiKey, 'apiKey', MAX_KEY_CHARS);
  const baseUrl = normalizeBaseUrl(
    readText(raw.baseUrl, 'baseUrl', MAX_URL_CHARS) || defaultBaseUrl(provider),
  );

  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new HttpError(400, 'credentials.baseUrl must be a valid URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new HttpError(400, 'credentials.baseUrl must use http or https');
  }

  return {
    mode: 'live',
    provider,
    baseUrl,
    model,
    apiKey: apiKey || null,
  };
}

export type { AgentCredentials };
