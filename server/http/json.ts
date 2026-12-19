import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ApiErrorBody } from '../../shared/types.ts';

const MAX_BODY_BYTES = 1024 * 1024;

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'HttpError';
  }
}

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(payload);
}

export function sendError(res: ServerResponse, status: number, message: string): void {
  const body: ApiErrorBody = { error: message };
  sendJson(res, status, body);
}

export async function readJsonBody<T>(
  req: IncomingMessage,
  maxBytes: number = MAX_BODY_BYTES,
): Promise<T> {
  const chunks: Buffer[] = [];
  let size = 0;

  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;
    if (size > maxBytes) {
      const limitMb = Math.round(maxBytes / (1024 * 1024));
      throw new HttpError(413, `Request body is larger than ${limitMb} MB`);
    }
    chunks.push(buffer);
  }

  if (size === 0) {
    throw new HttpError(400, 'Request body is required');
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as T;
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON');
  }
}
