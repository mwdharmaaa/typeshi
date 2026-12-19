import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { FileNode } from '../../shared/types.ts';
import { readTree } from '../workspace/tree.ts';

const MAX_HTML_BYTES = 256 * 1024;
const LINK_HREF_PATTERN = /<link\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>/gi;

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

async function listWorkspaceFiles(root: string): Promise<FileNode[]> {
  const tree = await readTree(root).catch(() => null);
  return tree ? flattenFiles(tree) : [];
}

function baseName(filePath: string): string {
  return path.posix.basename(filePath).toLowerCase();
}

function isIndexHtml(filePath: string): boolean {
  const base = baseName(filePath);
  return base === 'index.html' || base === 'index.htm';
}

function isHtmlPath(filePath: string): boolean {
  const base = baseName(filePath);
  return base.endsWith('.html') || base.endsWith('.htm');
}

function depthOf(filePath: string): number {
  return filePath.split('/').length;
}

export async function findHtmlProjectEntry(root: string): Promise<string | null> {
  const files = await listWorkspaceFiles(root);
  const candidates = files
    .map((file) => file.path)
    .filter(isIndexHtml)
    .sort((left, right) => depthOf(left) - depthOf(right) || left.localeCompare(right));

  return candidates[0] ?? null;
}

function resolvesToStylesheet(htmlPath: string, href: string, cssPath: string): boolean {
  const clean = href.split(/[?#]/)[0].trim();
  if (!clean || /^[a-z]+:/i.test(clean) || clean.startsWith('//')) return false;

  const resolved = clean.startsWith('/')
    ? path.posix.normalize(clean.slice(1))
    : path.posix.normalize(path.posix.join(path.posix.dirname(htmlPath), clean));

  return resolved === cssPath;
}

export async function findPreviewHtmlForStyle(
  root: string,
  cssPath: string,
): Promise<string | null> {
  const files = await listWorkspaceFiles(root);
  const htmlFiles = files.filter((file) => isHtmlPath(file.path));
  if (htmlFiles.length === 0) return null;

  const cssDir = path.posix.dirname(cssPath);
  let best: { path: string; score: number; depth: number } | null = null;

  for (const file of htmlFiles) {
    const htmlDir = path.posix.dirname(file.path);
    let score = 0;

    if (htmlDir === cssDir && isIndexHtml(file.path)) score += 20;
    else if (htmlDir === cssDir) score += 12;
    else if (isIndexHtml(file.path)) score += 5;

    if (file.size <= MAX_HTML_BYTES) {
      const buffer = await readFile(path.join(root, file.path)).catch(() => null);

      if (buffer && !buffer.includes(0)) {
        const content = buffer.toString('utf8');
        for (const match of content.matchAll(LINK_HREF_PATTERN)) {
          if (resolvesToStylesheet(file.path, match[1], cssPath)) {
            score += 100;
            break;
          }
        }
      }
    }

    const depth = depthOf(file.path);
    if (
      !best ||
      score > best.score ||
      (score === best.score &&
        (depth < best.depth || (depth === best.depth && file.path < best.path)))
    ) {
      best = { path: file.path, score, depth };
    }
  }

  return best?.path ?? null;
}
