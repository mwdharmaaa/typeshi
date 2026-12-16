import type { IncomingMessage } from 'node:http';

export function isSameOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;

  if (!origin) {
    return true;
  }

  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}
