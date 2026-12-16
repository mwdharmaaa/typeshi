import { useCallback, useState } from 'react';
import type { AgentCredentials } from '@shared/types';
import { AGENT_PROVIDERS } from '@shared/types';

const STORAGE_KEY = 'typealong:agent:v1';

function readCredentials(): AgentCredentials | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<AgentCredentials>;
    if (!parsed || typeof parsed !== 'object') return null;

    const provider = parsed.provider as string;
    if (!(AGENT_PROVIDERS as readonly string[]).includes(provider)) return null;
    if (typeof parsed.model !== 'string' || typeof parsed.baseUrl !== 'string') return null;
    if (typeof parsed.apiKey !== 'string') return null;
    if (!parsed.model.trim() || !parsed.baseUrl.trim()) return null;

    return {
      provider: provider as AgentCredentials['provider'],
      baseUrl: parsed.baseUrl,
      model: parsed.model,
      apiKey: parsed.apiKey,
    };
  } catch {
    return null;
  }
}

export type AgentCredentialsApi = {
  credentials: AgentCredentials | null;
  save: (credentials: AgentCredentials) => void;
  clear: () => void;
};

export function useAgentCredentials(): AgentCredentialsApi {
  const [credentials, setCredentials] = useState<AgentCredentials | null>(readCredentials);

  const save = useCallback((next: AgentCredentials) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setCredentials(next);
  }, []);

  const clear = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setCredentials(null);
  }, []);

  return { credentials, save, clear };
}
