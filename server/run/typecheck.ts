import { existsSync } from 'node:fs';
import path from 'node:path';

export type TypecheckRunner = {
  label: 'tsc';
  command: string;
  file: string;
  args: string[];
  env: Record<string, string>;
};

export type TypecheckRuntime = {
  runtimeRoot: string;
  execPath: string;
  isElectron: boolean;
};

const TYPESCRIPT_EXTENSIONS = new Set(['ts', 'mts', 'cts']);
const TSC_FLAGS = [
  '--ignoreConfig',
  '--noEmit',
  '--pretty',
  'false',
  '--skipLibCheck',
  '--target',
  'ES2022',
  '--module',
  'ESNext',
  '--moduleResolution',
  'bundler',
];

export function resolveTypecheckRunner(
  relativePath: string,
  runtime: TypecheckRuntime,
): TypecheckRunner | null {
  const extension = path.extname(relativePath).slice(1).toLowerCase();
  if (!TYPESCRIPT_EXTENSIONS.has(extension)) return null;

  const tscBin = path.join(runtime.runtimeRoot, 'node_modules', 'typescript', 'bin', 'tsc');
  if (!existsSync(tscBin)) return null;

  return {
    label: 'tsc',
    command: `tsc --noEmit ${relativePath}`,
    file: runtime.execPath,
    args: [tscBin, ...TSC_FLAGS, relativePath],
    env: runtime.isElectron ? { ELECTRON_RUN_AS_NODE: '1' } : {},
  };
}
