export const MAX_RUN_OUTPUT_BYTES = 256 * 1024;

export function isHtmlPreviewPath(path: string): boolean {
  const lower = path.toLowerCase();
  return lower.endsWith('.html') || lower.endsWith('.htm');
}

export type RunStreamName = 'stdout' | 'stderr';

export type RunClientMessage = { type: 'stop' };

export type ProjectCommandPlan = {
  kind: 'command';
  label: string;
  display: string;
  file: string;
  args: string[];
  env: Record<string, string>;
};

export type ProjectPreviewPlan = {
  kind: 'preview';
  label: string;
  display: string;
  path: string;
};

export type ProjectRunPlan = ProjectCommandPlan | ProjectPreviewPlan;

export type ProjectPlanResponse = {
  plan: ProjectRunPlan | null;
};

export type RunServerEvent =
  | { type: 'started'; path: string; command: string; root?: string }
  | { type: 'preview'; path: string }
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
