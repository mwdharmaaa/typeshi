import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

const MIME_TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

async function streamFile(
  res: ServerResponse,
  filePath: string,
  headers: Record<string, string>,
): Promise<boolean> {
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return false;
    res.writeHead(200, {
      ...headers,
      'content-type': MIME_TYPES[path.extname(filePath)] ?? 'application/octet-stream',
      'content-length': String(info.size),
    });
    createReadStream(filePath).pipe(res);
    return true;
  } catch {
    return false;
  }
}

export async function serveStatic(
  req: IncomingMessage,
  res: ServerResponse,
  distDir: string,
): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const resolved = path.resolve(distDir, relative);
  const insideDist = resolved === distDir || resolved.startsWith(distDir + path.sep);

  if (!insideDist) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  const isAsset = pathname.startsWith('/assets/');
  const cacheControl = isAsset ? 'public, max-age=31536000, immutable' : 'no-cache';

  if (await streamFile(res, resolved, { 'cache-control': cacheControl })) {
    return;
  }

  const fallback = path.join(distDir, 'index.html');
  if (await streamFile(res, fallback, { 'cache-control': 'no-cache' })) {
    return;
  }

  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
}
