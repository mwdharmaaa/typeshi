import { copyFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import type { WorkspaceInfo } from '../../shared/desktop.ts';

async function copyStarterTree(source: string, target: string): Promise<void> {
  await mkdir(target, { recursive: true });
  const entries = await readdir(source, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);

    if (entry.isDirectory()) {
      await copyStarterTree(from, to);
      continue;
    }

    if (entry.isFile()) {
      await copyFile(from, to);
    }
  }
}

export function defaultWorkspacePath(documentsDir: string): string {
  return path.join(documentsDir, 'Typeshi');
}

export function workspaceInfo(workspacePath: string): WorkspaceInfo {
  return {
    path: workspacePath,
    name: path.basename(workspacePath) || workspacePath,
  };
}

export async function ensureWorkspaceDirectory(
  workspacePath: string,
  starterDir: string | null,
): Promise<{ seeded: boolean }> {
  await mkdir(workspacePath, { recursive: true });

  if (!starterDir) return { seeded: false };

  const existing = await readdir(workspacePath);
  if (existing.length > 0) return { seeded: false };

  let starterEntries: string[];
  try {
    starterEntries = await readdir(starterDir);
  } catch {
    return { seeded: false };
  }

  if (starterEntries.length === 0) return { seeded: false };

  await copyStarterTree(starterDir, workspacePath);
  return { seeded: true };
}
