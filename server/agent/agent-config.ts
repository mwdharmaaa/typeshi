import type { AgentStatus } from '../../shared/types.ts';

export type AgentConfig = {
  mode: 'live' | 'demo';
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

export function readAgentConfig(env: NodeJS.ProcessEnv): AgentConfig {
  const apiKey = env.AGENT_API_KEY?.trim() ?? '';
  const model = env.AGENT_MODEL?.trim() ?? '';
  const baseUrl = (env.AGENT_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');

  if (apiKey && !model) {
    throw new AgentConfigError(
      'AGENT_MODEL is required when AGENT_API_KEY is set. Point it at a model your provider serves.',
    );
  }

  if (apiKey && model) {
    return { mode: 'live', baseUrl, model, apiKey };
  }

  return { mode: 'demo', baseUrl, model: null, apiKey: null };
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
