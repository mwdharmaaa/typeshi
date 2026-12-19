import type { IncomingMessage, ServerResponse } from 'node:http';
import { HttpError, sendJson } from '../http/json.ts';
import { detectProjectRunPlan } from './project-plan.ts';

export async function handleProjectRequest(
  req: IncomingMessage,
  res: ServerResponse,
  root: string,
  url: URL,
): Promise<void> {
  if (url.pathname !== '/api/project/plan' || req.method !== 'GET') {
    throw new HttpError(404, 'Unknown project endpoint');
  }

  sendJson(res, 200, { plan: await detectProjectRunPlan(root) });
}
