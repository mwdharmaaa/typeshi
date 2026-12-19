import type { IncomingMessage, ServerResponse } from 'node:http';
import { HttpError, sendError, sendJson } from './http/json.ts';
import { isSameOrigin } from './http/origin.ts';
import type { AgentConfig } from './agent/agent-config.ts';
import { toAgentStatus } from './agent/agent-config.ts';
import { handleAgentRequest } from './agent/agent-routes.ts';
import { handlePreviewRequest, isPreviewPathname } from './preview/preview-routes.ts';
import { handleProjectRequest } from './run/project-routes.ts';
import { WorkspacePathError } from './workspace/paths.ts';
import { handleWorkspaceRequest } from './workspace/workspace-routes.ts';

export type ApiContext = {
  workspaceRoot: string;
  agentConfig: AgentConfig;
};

export async function handleApi(
  req: IncomingMessage,
  res: ServerResponse,
  context: ApiContext,
  url: URL,
): Promise<void> {
  if (!isSameOrigin(req)) {
    sendError(res, 403, 'Cross-origin requests are not allowed');
    return;
  }

  try {
    if (url.pathname === '/api/health') {
      sendJson(res, 200, { ok: true, agent: toAgentStatus(context.agentConfig) });
      return;
    }

    if (isPreviewPathname(url.pathname)) {
      await handlePreviewRequest(req, res, context.workspaceRoot, url);
      return;
    }

    if (url.pathname.startsWith('/api/agent')) {
      await handleAgentRequest(req, res, context.agentConfig, url, context.workspaceRoot);
      return;
    }

    if (url.pathname.startsWith('/api/project')) {
      await handleProjectRequest(req, res, context.workspaceRoot, url);
      return;
    }

    await handleWorkspaceRequest(req, res, context.workspaceRoot, url);
  } catch (error) {
    if (error instanceof HttpError) {
      sendError(res, error.status, error.message);
      return;
    }

    if (error instanceof WorkspacePathError) {
      sendError(res, 400, error.message);
      return;
    }

    console.error('[api] unhandled error', error);
    sendError(res, 500, 'Unexpected server error');
  }
}
