import { useCallback, useEffect, useState } from 'react';
import type { AgentCredentials } from '@shared/types';
import { normalizeStoredCredentials } from '@shared/credentials';

const STORAGE_KEY = 'typeshi:agent:v1';

function readLocalCredentials(): AgentCredentials | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeStoredCredentials(JSON.parse(raw));
  } catch {
    return null;
  }
}

export type AgentCredentialsApi = {
  credentials: AgentCredentials | null;
  loading: boolean;
  save: (credentials: AgentCredentials) => Promise<void>;
  clear: () => Promise<void>;
};

export function useAgentCredentials(): AgentCredentialsApi {
  const bridge = typeof window === 'undefined' ? undefined : window.typeshi;
  const [credentials, setCredentials] = useState<AgentCredentials | null>(() =>
    bridge ? null : readLocalCredentials(),
  );
  const [loading, setLoading] = useState(Boolean(bridge));

  useEffect(() => {
    if (!bridge) return;
    let cancelled = false;

    bridge.credentials
      .load()
      .then((stored) => {
        if (!cancelled) setCredentials(stored);
      })
      .catch((error: unknown) => {
        console.warn('Could not load saved agent credentials', error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bridge]);

  const save = useCallback(
    async (next: AgentCredentials): Promise<void> => {
      const normalized = normalizeStoredCredentials(next);
      if (!normalized) throw new Error('Incomplete agent credentials');

      if (bridge) {
        await bridge.credentials.save(normalized);
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      }

      setCredentials(normalized);
    },
    [bridge],
  );

  const clear = useCallback(async (): Promise<void> => {
    if (bridge) {
      await bridge.credentials.clear();
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }

    setCredentials(null);
  }, [bridge]);

  return { credentials, loading, save, clear };
}
