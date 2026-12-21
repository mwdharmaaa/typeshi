import type { IncomingMessage, ServerResponse } from 'node:http';
import { MAX_AGENT_REQUEST_BYTES } from '../../shared/attachments.ts';
import type {
  AgentChatMode,
  AgentMessage,
  AgentRequest,
  AgentStreamEvent,
} from '../../shared/types.ts';
import { HttpError, readJsonBody, sendJson } from '../http/json.ts';
import type { AgentConfig } from './agent-config.ts';
import { toAgentStatus } from './agent-config.ts';
import {
  buildImageAttachmentsNotice,
  buildTextAttachmentsContext,
  sanitizeAttachments,
} from './agent-attachments.ts';
import { buildAgentSystemPrompt } from './agent-prompt.ts';
import { resolveAgentConfig } from './credentials.ts';
import { buildWorkspaceContext } from './workspace-context.ts';
import { pickDemoReply } from './demo-snippets.ts';
import { streamDemoReply } from './demo-stream.ts';
import { streamLiveReply } from './live-stream.ts';

const MAX_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 8000;

function sanitizeMessages(input: unknown): AgentMessage[] {
  if (!Array.isArray(input)) {
    throw new HttpError(400, 'messages must be an array');
  }

  const messages: AgentMessage[] = [];

  for (const item of input.slice(-MAX_MESSAGES)) {
    if (typeof item !== 'object' || item === null) continue;
    const candidate = item as Partial<AgentMessage>;
    if (candidate.role !== 'user' && candidate.role !== 'assistant') continue;
    if (typeof candidate.content !== 'string') continue;
    const content = candidate.content.trim();
    if (!content) continue;
    messages.push({ role: candidate.role, content: content.slice(0, MAX_MESSAGE_CHARS) });
  }

  if (messages.length === 0) {
    throw new HttpError(400, 'At least one user message is required');
  }

  return messages;
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'The agent request failed';
}

export async function handleAgentRequest(
  req: IncomingMessage,
  res: ServerResponse,
  config: AgentConfig,
  url: URL,
  workspaceRoot: string,
): Promise<void> {
  if (url.pathname === '/api/agent/status' && req.method === 'GET') {
    sendJson(res, 200, toAgentStatus(config));
    return;
  }

  if (url.pathname !== '/api/agent' || req.method !== 'POST') {
    throw new HttpError(404, 'Unknown agent endpoint');
  }

  const body = await readJsonBody<AgentRequest>(req, MAX_AGENT_REQUEST_BYTES);
  const messages = sanitizeMessages(body.messages);
  const attachments = sanitizeAttachments(body.attachments);
  const requestConfig = resolveAgentConfig(body.credentials, config);
  const activePath = typeof body.activePath === 'string' ? body.activePath.trim() : '';
  const chatMode: AgentChatMode = body.chatMode === 'discuss' ? 'discuss' : 'code';
  const latestPrompt = messages.filter((message) => message.role === 'user').at(-1)?.content ?? '';
  const workspaceContext =
    requestConfig.mode === 'live'
      ? await buildWorkspaceContext(workspaceRoot, activePath, latestPrompt)
      : '';
  const contextParts = [
    workspaceContext,
    buildTextAttachmentsContext(attachments),
    buildImageAttachmentsNotice(attachments),
  ].filter((part) => part.length > 0);
  const systemPrompt = buildAgentSystemPrompt(
    requestConfig.mode === 'live' ? contextParts.join('\n\n') : '',
    chatMode,
  );

  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  });

  const controller = new AbortController();
  res.on('close', () => controller.abort());

  const emit = (event: AgentStreamEvent): void => {
    if (res.writableEnded || res.destroyed) return;
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  try {
    if (requestConfig.mode === 'live') {
      await streamLiveReply({
        config: requestConfig,
        messages,
        attachments,
        systemPrompt,
        emit,
        signal: controller.signal,
      });
    } else {
      const prompt = messages.filter((message) => message.role === 'user').at(-1)?.content ?? '';
      await streamDemoReply(pickDemoReply(prompt, chatMode), emit, controller.signal);
    }

    emit({ type: 'done' });
  } catch (error) {
    if (!controller.signal.aborted) {
      emit({ type: 'error', message: toErrorMessage(error) });
    }
  } finally {
    if (!res.writableEnded) res.end();
  }
}
