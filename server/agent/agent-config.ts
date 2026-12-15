import type { AgentProvider, AgentStatus } from '../../shared/types.ts';
import { AGENT_PROVIDERS } from '../../shared/types.ts';

export type AgentConfig = {
  mode: 'live' | 'demo';
  provider: AgentProvider;
  baseUrl: string;
  model: string | null;
  apiKey: string | null;
};

export class AgentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AgentConfigError';
  }
}

export function defaultBaseUrl(provider: AgentProvider): string {
  if (provider === 'anthropic') return 'https://api.anthropic.com/v1';
  if (provider === 'gemini') return 'https://generativelanguage.googleapis.com/v1beta';
  return 'https://api.openai.com/v1';
}

export function normalizeBaseUrl(input: string): string {
  return input.trim().replace(/\/+$/, '');
}

export function isAgentProvider(value: string): value is AgentProvider {
  return (AGENT_PROVIDERS as readonly string[]).includes(value);
}

export function readAgentConfig(env: NodeJS.ProcessEnv): AgentConfig {
  const rawProvider = env.AGENT_PROVIDER?.trim().toLowerCase() ?? '';
  const provider: AgentProvider = rawProvider === '' ? 'openai' : (rawProvider as AgentProvider);

  if (!isAgentProvider(provider)) {
    throw new AgentConfigError(
      `AGENT_PROVIDER must be one of ${AGENT_PROVIDERS.join(', ')}.`,
    );
  }

  const apiKey = env.AGENT_API_KEY?.trim() ?? '';
  const model = env.AGENT_MODEL?.trim() ?? '';
  const baseUrl = normalizeBaseUrl(env.AGENT_BASE_URL?.trim() || defaultBaseUrl(provider));

  if (apiKey && !model) {
    throw new AgentConfigError(
      'AGENT_MODEL is required when AGENT_API_KEY is set. Point it at a model your provider serves.',
    );
  }

  if (apiKey && model) {
    return { mode: 'live', provider, baseUrl, model, apiKey };
  }

  return { mode: 'demo', provider, baseUrl, model: null, apiKey: null };
}

export function toAgentStatus(config: AgentConfig): AgentStatus {
  let provider = 'offline demo';

  if (config.mode === 'live') {
    try {
      provider = new URL(config.baseUrl).host;
    } catch {
      provider = 'custom provider';
    }
  }

  return {
    mode: config.mode,
    model: config.model,
    provider,
  };
}
