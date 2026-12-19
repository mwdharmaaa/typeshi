import { lstat, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ProjectCommandPlan, ProjectRunPlan } from '../../shared/run.ts';
import { findHtmlProjectEntry } from './html-projects.ts';
import { resolveRunner } from './runner-spec.ts';

const MAX_CONFIG_BYTES = 64 * 1024;
const SCRIPT_ORDER = ['dev', 'start', 'serve', 'preview'];

async function readTextIfFile(filePath: string, maxBytes = MAX_CONFIG_BYTES): Promise<string | null> {
  const info = await lstat(filePath).catch(() => null);
  if (!info || !info.isFile() || info.size > maxBytes) return null;
  return readFile(filePath, 'utf8');
}

async function fileExists(root: string, relative: string): Promise<boolean> {
  const info = await lstat(path.join(root, relative)).catch(() => null);
  return Boolean(info?.isFile());
}

function commandPlan(
  label: string,
  display: string,
  file: string,
  args: string[],
  env: Record<string, string> = {},
): ProjectCommandPlan {
  return { kind: 'command', label, display, file, args, env };
}

function parseCustomConfig(text: string): ProjectCommandPlan | null {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;

  const record = parsed as { run?: unknown; label?: unknown };
  let command = '';
  let label =
    typeof record.label === 'string' && record.label.trim() ? record.label.trim() : 'custom command';

  if (typeof record.run === 'string') {
    command = record.run.trim();
  } else if (typeof record.run === 'object' && record.run !== null && !Array.isArray(record.run)) {
    const run = record.run as { command?: unknown; label?: unknown };
    if (typeof run.command === 'string') command = run.command.trim();
    if (typeof run.label === 'string' && run.label.trim()) label = run.label.trim();
  }

  if (!command) return null;

  return commandPlan(label, command, 'bash', ['-lc', command]);
}

async function detectNodeProject(root: string): Promise<ProjectCommandPlan | null> {
  const text = await readTextIfFile(path.join(root, 'package.json'));
  if (!text) return null;

  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;

  const record = parsed as { scripts?: unknown; main?: unknown };

  if (typeof record.scripts === 'object' && record.scripts !== null && !Array.isArray(record.scripts)) {
    const names = Object.entries(record.scripts as Record<string, unknown>)
      .filter(([, value]) => typeof value === 'string')
      .map(([name]) => name);

    if (names.length > 0) {
      const chosen = SCRIPT_ORDER.find((name) => names.includes(name)) ?? names[0];
      return commandPlan(`npm run ${chosen}`, `npm run ${chosen}`, 'npm', ['run', chosen]);
    }
  }

  if (typeof record.main === 'string' && record.main.trim()) {
    const main = record.main.trim().replace(/^\.\//, '');

    if (await fileExists(root, main)) {
      try {
        const runner = resolveRunner(main);
        if (runner.language === 'node') {
          return commandPlan(runner.display, runner.display, runner.file, runner.args, runner.env);
        }
      } catch {
        return null;
      }
    }
  }

  return null;
}

export async function detectProjectRunPlan(root: string): Promise<ProjectRunPlan | null> {
  const customText = await readTextIfFile(path.join(root, 'typeshi.json'));
  if (customText) {
    const custom = parseCustomConfig(customText);
    if (custom) return custom;
  }

  const nodeProject = await detectNodeProject(root);
  if (nodeProject) return nodeProject;

  if (await fileExists(root, 'go.mod')) {
    return commandPlan('go run .', 'go run .', 'go', ['run', '.']);
  }

  if (await fileExists(root, 'main.py')) {
    return commandPlan('python3 main.py', 'python3 main.py', 'python3', ['main.py']);
  }

  if (await fileExists(root, 'app.py')) {
    return commandPlan('python3 app.py', 'python3 app.py', 'python3', ['app.py']);
  }

  const htmlEntry = await findHtmlProjectEntry(root);
  if (htmlEntry) {
    return {
      kind: 'preview',
      label: `Preview ${htmlEntry}`,
      display: `Preview ${htmlEntry}`,
      path: htmlEntry,
    };
  }

  if (await fileExists(root, 'Cargo.toml')) {
    return commandPlan('cargo run', 'cargo run', 'cargo', ['run']);
  }

  return null;
}
