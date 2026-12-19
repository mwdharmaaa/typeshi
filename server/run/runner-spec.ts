import path from 'node:path';

export type RunnerRuntime = {
  execPath: string;
  isElectron: boolean;
};

export type RunnerSpec = {
  language: string;
  label: string;
  file: string;
  args: string[];
  env: Record<string, string>;
  display: string;
};

type RunnerKind = 'node' | 'go' | 'python' | 'bash';

const RUNNERS: Record<string, RunnerKind> = {
  ts: 'node',
  mts: 'node',
  cts: 'node',
  js: 'node',
  mjs: 'node',
  cjs: 'node',
  go: 'go',
  py: 'python',
  sh: 'bash',
};

export class UnsupportedRunFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedRunFileError';
  }
}

export function resolveRunner(relativePath: string, runtime?: Partial<RunnerRuntime>): RunnerSpec {
  const execPath = runtime?.execPath ?? process.execPath;
  const isElectron = runtime?.isElectron ?? Boolean(process.versions.electron);
  const extension = path.extname(relativePath).slice(1).toLowerCase();

  if (!extension) {
    throw new UnsupportedRunFileError('No runner configured for files without an extension');
  }

  const kind = RUNNERS[extension];

  if (!kind) {
    throw new UnsupportedRunFileError(`No runner configured for .${extension} files`);
  }

  if (kind === 'node') {
    return {
      language: 'node',
      label: 'node',
      file: execPath,
      args: [relativePath],
      env: isElectron ? { ELECTRON_RUN_AS_NODE: '1' } : {},
      display: `node ${relativePath}`,
    };
  }

  if (kind === 'go') {
    return {
      language: 'go',
      label: 'go',
      file: 'go',
      args: ['run', relativePath],
      env: {},
      display: `go run ${relativePath}`,
    };
  }

  if (kind === 'python') {
    return {
      language: 'python',
      label: 'python3',
      file: 'python3',
      args: [relativePath],
      env: {},
      display: `python3 ${relativePath}`,
    };
  }

  return {
    language: 'bash',
    label: 'bash',
    file: 'bash',
    args: [relativePath],
    env: {},
    display: `bash ${relativePath}`,
  };
}
