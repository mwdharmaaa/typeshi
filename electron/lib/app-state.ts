import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

export type AppState = {
  workspace: string | null;
  port: number | null;
};

const EMPTY_STATE: AppState = { workspace: null, port: null };

function normalizePort(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null;
  if (value < 0 || value > 65535) return null;
  return value;
}

export async function readAppState(filePath: string): Promise<AppState> {
  try {
    const raw = await readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      workspace: typeof parsed.workspace === 'string' && parsed.workspace.trim() ? parsed.workspace : null,
      port: normalizePort(parsed.port),
    };
  } catch {
    return EMPTY_STATE;
  }
}

export async function writeAppState(filePath: string, state: AppState): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const tempPath = `${filePath}.${process.pid}.tmp`;
  const payload = JSON.stringify(
    { workspace: state.workspace, port: normalizePort(state.port) },
    null,
    2,
  );
  await writeFile(tempPath, payload, { encoding: 'utf8', mode: 0o600 });
  await rename(tempPath, filePath);
}
