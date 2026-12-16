import { lstat, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type {
  FileCreateRequest,
  FilePayload,
  FileWriteRequest,
} from '../../shared/types.ts';
import { HttpError, readJsonBody, sendJson } from '../http/json.ts';
import { resolveInside } from './paths.ts';
import { readTree } from './tree.ts';

const MAX_FILE_BYTES = 512 * 1024;

function requireRelativePath(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new HttpError(400, 'A file path is required');
  }
  return value.trim();
}

async function readWorkspaceFile(root: string, relative: string): Promise<FilePayload> {
  const absolute = resolveInside(root, relative);
  const info = await lstat(absolute).catch(() => null);

  if (!info || !info.isFile()) {
    throw new HttpError(404, `File not found: ${relative}`);
  }

  if (info.size > MAX_FILE_BYTES) {
    throw new HttpError(413, 'File is larger than 512 KB');
  }

  const buffer = await readFile(absolute);

  if (buffer.includes(0)) {
    throw new HttpError(415, 'Binary files cannot be opened in the studio');
  }

  return { path: relative, content: buffer.toString('utf8'), size: info.size };
}

async function writeWorkspaceFile(
  root: string,
  relative: string,
  content: string,
  exclusive: boolean,
): Promise<FilePayload> {
  if (Buffer.byteLength(content) > MAX_FILE_BYTES) {
    throw new HttpError(413, 'File is larger than 512 KB');
  }

  const absolute = resolveInside(root, relative);
  await mkdir(path.dirname(absolute), { recursive: true });

  try {
    await writeFile(absolute, content, { encoding: 'utf8', flag: exclusive ? 'wx' : 'w' });
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
      throw new HttpError(409, `File already exists: ${relative}`);
    }
    throw error;
  }

  return { path: relative, content, size: Buffer.byteLength(content) };
}

export async function handleWorkspaceRequest(
  req: IncomingMessage,
  res: ServerResponse,
  root: string,
  url: URL,
): Promise<void> {
  if (url.pathname === '/api/workspace' && req.method === 'GET') {
    const entries = await readTree(root);
    sendJson(res, 200, { name: path.basename(root), entries });
    return;
  }

  if (url.pathname !== '/api/file') {
    throw new HttpError(404, 'Unknown workspace endpoint');
  }

  if (req.method === 'GET') {
    const relative = requireRelativePath(url.searchParams.get('path'));
    sendJson(res, 200, await readWorkspaceFile(root, relative));
    return;
  }

  if (req.method === 'PUT') {
    const body = await readJsonBody<FileWriteRequest>(req);
    const relative = requireRelativePath(body.path);
    if (typeof body.content !== 'string') {
      throw new HttpError(400, 'File content must be a string');
    }
    sendJson(res, 200, await writeWorkspaceFile(root, relative, body.content, false));
    return;
  }

  if (req.method === 'POST') {
    const body = await readJsonBody<FileCreateRequest>(req);
    const relative = requireRelativePath(body.path);
    sendJson(res, 201, await writeWorkspaceFile(root, relative, '', true));
    return;
  }

  if (req.method === 'DELETE') {
    const relative = requireRelativePath(url.searchParams.get('path'));
    const absolute = resolveInside(root, relative);
    const info = await lstat(absolute).catch(() => null);

    if (!info) {
      throw new HttpError(404, `File not found: ${relative}`);
    }

    if (!info.isFile()) {
      throw new HttpError(400, 'Only files can be deleted');
    }

    await unlink(absolute);
    sendJson(res, 200, { deleted: relative });
    return;
  }

  throw new HttpError(405, 'Method not allowed');
}
