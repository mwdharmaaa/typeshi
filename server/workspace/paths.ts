import path from 'node:path';

export class WorkspacePathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkspacePathError';
  }
}

export function resolveInside(root: string, relative: string): string {
  const requested = relative.trim();

  if (!requested) {
    throw new WorkspacePathError('A workspace path is required');
  }

  if (requested.includes('\0')) {
    throw new WorkspacePathError('Path contains an invalid character');
  }

  if (path.isAbsolute(requested)) {
    throw new WorkspacePathError('Path must be relative to the workspace');
  }

  const absoluteRoot = path.resolve(root);
  const target = path.resolve(absoluteRoot, requested);
  const insideRoot = target === absoluteRoot || target.startsWith(absoluteRoot + path.sep);

  if (!insideRoot) {
    throw new WorkspacePathError('Path escapes the workspace root');
  }

  return target;
}

export function toWorkspacePath(root: string, absolute: string): string {
  const relative = path.relative(path.resolve(root), absolute);
  return relative.split(path.sep).join('/');
}
