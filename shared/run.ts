export const MAX_RUN_OUTPUT_BYTES = 256 * 1024;

export function isHtmlPreviewPath(path: string): boolean {
  const lower = path.toLowerCase();
  return lower.endsWith('.html') || lower.endsWith('.htm');
}

export type RunStreamName = 'stdout' | 'stderr';

export type RunClientMessage = { type: 'stop' };

export type RunServerEvent =
  | { type: 'started'; path: string; command: string }
  | { type: 'output'; stream: RunStreamName; data: string }
  | {
      type: 'exit';
      code: number | null;
      signal: string | null;
      durationMs: number;
      stopped: boolean;
      truncated: boolean;
    }
  | { type: 'error'; message: string };
