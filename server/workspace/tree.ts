import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import type { FileNode } from '../../shared/types.ts';
import { resolveInside } from './paths.ts';

const IGNORED = new Set([
  '.DS_Store',
  '.cache',
  '.git',
  '.next',
  'dist',
  'node_modules',
]);

const MAX_DEPTH = 6;

export async function readTree(root: string, relative = '', depth = 0): Promise<FileNode[]> {
  const directory = resolveInside(root, relative || '.');
  const entries = await readdir(directory, { withFileTypes: true });
  const nodes: FileNode[] = [];

  for (const entry of entries) {
    if (IGNORED.has(entry.name) || entry.isSymbolicLink()) continue;

    const childRelative = relative ? `${relative}/${entry.name}` : entry.name;
    const absolute = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        path: childRelative,
        kind: 'dir',
        size: 0,
        children: depth < MAX_DEPTH ? await readTree(root, childRelative, depth + 1) : [],
      });
      continue;
    }

    if (!entry.isFile()) continue;

    const info = await stat(absolute);
    nodes.push({
      name: entry.name,
      path: childRelative,
      kind: 'file',
      size: info.size,
    });
  }

  const sorted = nodes.sort((left, right) => {
    if (left.kind !== right.kind) return left.kind === 'dir' ? -1 : 1;
    return left.name.localeCompare(right.name);
  });

  return sorted;
}
