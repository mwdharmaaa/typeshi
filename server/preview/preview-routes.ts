import { lstat, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { HttpError } from '../http/json.ts';
import { resolveInside } from '../workspace/paths.ts';
import { rewriteMissingStylesheetLinks } from './style-links.ts';

const PREVIEW_PREFIX = '/preview/';
const MAX_PREVIEW_BYTES = 8 * 1024 * 1024;
const MAX_PREVIEW_MB = MAX_PREVIEW_BYTES / (1024 * 1024);

const MIME_TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.htm': 'text/html; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
};

export function isPreviewPathname(pathname: string): boolean {
  return pathname.startsWith(PREVIEW_PREFIX);
}

function requirePreviewRelative(url: URL): string {
  let decoded: string;

  try {
    decoded = decodeURIComponent(url.pathname.slice(PREVIEW_PREFIX.length));
  } catch {
    throw new HttpError(400, 'Preview path is not valid URL encoding');
  }

  const relative = decoded.trim();

  if (!relative) {
    throw new HttpError(400, 'A preview file path is required');
  }

  return relative;
}

export async function handlePreviewRequest(
  req: IncomingMessage,
  res: ServerResponse,
  root: string,
  url: URL,
): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    throw new HttpError(405, 'Method not allowed');
  }

  const relative = requirePreviewRelative(url);
  const absolute = resolveInside(root, relative);
  const info = await lstat(absolute).catch(() => null);

  if (!info || !info.isFile()) {
    throw new HttpError(404, `File not found: ${relative}`);
  }

  if (info.size > MAX_PREVIEW_BYTES) {
    throw new HttpError(413, `Preview file is larger than ${MAX_PREVIEW_MB} MB`);
  }

  const buffer = await readFile(absolute);
  const extension = path.extname(relative).toLowerCase();
  const contentType = MIME_TYPES[extension] ?? 'application/octet-stream';
  const isHtml = extension === '.html' || extension === '.htm';
  const body =
    isHtml && !buffer.includes(0)
      ? Buffer.from(
          await rewriteMissingStylesheetLinks(root, relative, buffer.toString('utf8')),
          'utf8',
        )
      : buffer;

  res.writeHead(200, {
    'content-type': contentType,
    'content-length': String(body.byteLength),
    'cache-control': 'no-store',
    'content-security-policy': "frame-ancestors 'self'",
    'x-frame-options': 'SAMEORIGIN',
    'x-content-type-options': 'nosniff',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}
