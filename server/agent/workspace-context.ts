import { lstat, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { FileNode } from '../../shared/types.ts';
import { readTree } from '../workspace/tree.ts';

export const MAX_CONTEXT_FILES = 6;
export const MAX_CONTEXT_FILE_CHARS = 8000;
export const MAX_CONTEXT_TOTAL_CHARS = 12000;
const MAX_CONTEXT_FILE_BYTES = 128 * 1024;
const MAX_LISTING_FILES = 120;

function flattenFiles(nodes: FileNode[], out: FileNode[] = []): FileNode[] {
  for (const node of nodes) {
    if (node.kind === 'file') {
      out.push(node);
    } else if (node.children) {
      flattenFiles(node.children, out);
    }
  }

  return out;
}

function mentionsFile(prompt: string, filePath: string): boolean {
  const lower = prompt.toLowerCase();
  const base = path.posix.basename(filePath).toLowerCase();
  return lower.includes(filePath.toLowerCase()) || lower.includes(base);
}

async function readContextFile(root: string, file: FileNode): Promise<string | null> {
  if (file.size > MAX_CONTEXT_FILE_BYTES) return null;

  const absolute = path.join(root, file.path);
  const info = await lstat(absolute).catch(() => null);
  if (!info || !info.isFile()) return null;

  const buffer = await readFile(absolute).catch(() => null);
  if (!buffer || buffer.includes(0)) return null;

  const text = buffer.toString('utf8');
  return text.length > MAX_CONTEXT_FILE_CHARS
    ? `${text.slice(0, MAX_CONTEXT_FILE_CHARS)}\n[truncated]`
    : text;
}

export async function buildWorkspaceContext(
  root: string,
  activePath: string | null | undefined,
  prompt: string,
): Promise<string> {
  const tree = await readTree(root).catch(() => null);
  if (!tree) return '';

  const files = flattenFiles(tree);
  if (files.length === 0) return '';

  const listing = files.slice(0, MAX_LISTING_FILES).map((file) => `- ${file.path}`);
  if (files.length > MAX_LISTING_FILES) {
    listing.push(`- ... ${files.length - MAX_LISTING_FILES} more files`);
  }

  const requestedActive = typeof activePath === 'string' ? activePath.trim() : '';
  const activeFile = requestedActive
    ? (files.find((file) => file.path === requestedActive) ?? null)
    : null;
  const picked: { file: FileNode; active: boolean }[] = [];

  if (activeFile) picked.push({ file: activeFile, active: true });

  for (const file of files) {
    if (picked.length >= MAX_CONTEXT_FILES) break;
    if (picked.some((entry) => entry.file.path === file.path)) continue;
    if (mentionsFile(prompt, file.path)) picked.push({ file, active: false });
  }

  for (const file of files) {
    if (picked.length >= MAX_CONTEXT_FILES) break;
    if (picked.some((entry) => entry.file.path === file.path)) continue;
    picked.push({ file, active: false });
  }

  const parts: string[] = [`Workspace files:\n${listing.join('\n')}`];
  let totalChars = 0;

  for (const entry of picked) {
    const text = await readContextFile(root, entry.file);
    if (text === null) continue;
    if (totalChars > 0 && totalChars + text.length > MAX_CONTEXT_TOTAL_CHARS) break;
    totalChars += text.length;
    const marker = entry.active ? ' (active)' : '';
    parts.push(
      `--- FILE: ${entry.file.path}${marker} ---\n${text}\n--- END FILE: ${entry.file.path} ---`,
    );
  }

  return parts.join('\n\n');
}
