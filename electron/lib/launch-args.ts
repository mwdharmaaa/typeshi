import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

export type LaunchArgs = {
  help: boolean;
  version: boolean;
  workspace: string | null;
  port: number | null;
};

export class LaunchArgError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LaunchArgError';
  }
}

function parsePort(raw: string): number {
  if (!/^\d+$/.test(raw)) {
    throw new LaunchArgError(`Invalid port: ${raw}`);
  }

  const port = Number(raw);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new LaunchArgError(`Port must be between 0 and 65535: ${raw}`);
  }

  return port;
}

export function parseLaunchArgs(
  argv: string[],
  options: { ignorePaths?: string[]; cwd?: string } = {},
): LaunchArgs {
  const cwd = options.cwd ?? process.cwd();
  const ignored = new Set((options.ignorePaths ?? []).map((item) => path.resolve(cwd, item)));
  const result: LaunchArgs = { help: false, version: false, workspace: null, port: null };

  for (let index = 1; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === undefined) continue;

    if (arg === '-h' || arg === '--help') {
      result.help = true;
      continue;
    }

    if (arg === '-v' || arg === '--version') {
      result.version = true;
      continue;
    }

    if (arg === '-w' || arg === '--workspace') {
      const value = argv[index + 1];
      if (!value || value.startsWith('-')) {
        throw new LaunchArgError('Missing path after --workspace');
      }
      result.workspace = path.resolve(cwd, value);
      index += 1;
      continue;
    }

    if (arg.startsWith('--workspace=')) {
      const value = arg.slice('--workspace='.length);
      if (!value) throw new LaunchArgError('Missing path after --workspace');
      result.workspace = path.resolve(cwd, value);
      continue;
    }

    if (arg === '-p' || arg === '--port') {
      const value = argv[index + 1];
      if (!value) throw new LaunchArgError('Missing port after --port');
      result.port = parsePort(value);
      index += 1;
      continue;
    }

    if (arg.startsWith('--port=')) {
      result.port = parsePort(arg.slice('--port='.length));
      continue;
    }

    if (arg.startsWith('-')) continue;

    const resolved = path.resolve(cwd, arg);
    if (arg === '.' || ignored.has(resolved)) continue;

    if (existsSync(resolved) && statSync(resolved).isDirectory()) {
      result.workspace = resolved;
    }
  }

  return result;
}
