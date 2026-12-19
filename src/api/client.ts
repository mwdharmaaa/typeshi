import type { ProjectPlanResponse } from '@shared/run';
import type { AgentStatus, FilePayload, WorkspaceTree } from '@shared/types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

export const api = {
  workspace: (): Promise<WorkspaceTree> => request<WorkspaceTree>('/api/workspace'),

  file: (path: string): Promise<FilePayload> =>
    request<FilePayload>(`/api/file?path=${encodeURIComponent(path)}`),

  saveFile: (path: string, content: string): Promise<FilePayload> =>
    request<FilePayload>('/api/file', {
      method: 'PUT',
      body: JSON.stringify({ path, content }),
    }),

  createFile: (path: string): Promise<FilePayload> =>
    request<FilePayload>('/api/file', {
      method: 'POST',
      body: JSON.stringify({ path }),
    }),

  deleteFile: (path: string): Promise<{ deleted: string }> =>
    request<{ deleted: string }>(`/api/file?path=${encodeURIComponent(path)}`, {
      method: 'DELETE',
    }),

  agentStatus: (): Promise<AgentStatus> => request<AgentStatus>('/api/agent/status'),

  projectPlan: (): Promise<ProjectPlanResponse> =>
    request<ProjectPlanResponse>('/api/project/plan'),
};
