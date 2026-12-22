import type { RunStreamName } from './run.ts';

export type RunLocation = {
  path: string;
  line: number;
  column: number | null;
  start: number;
  end: number;
  raw: string;
};

export type RunDiagnostic = {
  path: string;
  line: number;
  column: number | null;
  message: string;
};

export type DiagnosticChunk = {
  stream: RunStreamName;
  data: string;
};

type LocationPattern = {
  source: string;
  pathGroup: number;
  lineGroup: number;
  columnGroup: number | null;
};

const PATH_PREFIX = String.raw`(?:file:\/\/)?(?:[A-Za-z]:)?`;
const FILE_PATH = String.raw`[^\s:()"']+\.[A-Za-z0-9]+`;

const PATTERNS: LocationPattern[] = [
  { source: String.raw`File "([^"]+)", line (\d+)`, pathGroup: 1, lineGroup: 2, columnGroup: null },
  { source: String.raw`(${PATH_PREFIX}${FILE_PATH}): line (\d+)`, pathGroup: 1, lineGroup: 2, columnGroup: null },
  {
    source: String.raw`(${PATH_PREFIX}${FILE_PATH})\((\d+),(\d+)\)`,
    pathGroup: 1,
    lineGroup: 2,
    columnGroup: 3,
  },
  {
    source: String.raw`(${PATH_PREFIX}${FILE_PATH}):(\d+)(?::(\d+))?`,
    pathGroup: 1,
    lineGroup: 2,
    columnGroup: 3,
  },
];

export function normalizeRunPath(rawPath: string, root?: string | null): string | null {
  let value = rawPath.trim();

  if (value.startsWith('file://')) {
    try {
      value = decodeURIComponent(value.slice('file://'.length));
    } catch {
      value = value.slice('file://'.length);
    }
  }

  value = value.replace(/\\/g, '/');
  const cleanRoot = root ? root.replace(/\\/g, '/').replace(/\/+$/, '') : '';

  if (value.startsWith('/')) {
    if (!cleanRoot || !value.startsWith(`${cleanRoot}/`)) return null;
    value = value.slice(cleanRoot.length + 1);
  }

  while (value.startsWith('./')) value = value.slice(2);
  if (!value || value === '..' || value.startsWith('../') || value.startsWith('/')) return null;
  return value;
}

export function findRunLocations(line: string, root?: string | null): RunLocation[] {
  const candidates: RunLocation[] = [];

  for (const pattern of PATTERNS) {
    const regex = new RegExp(pattern.source, 'g');
    let match = regex.exec(line);

    while (match !== null) {
      const rawPath = match[pattern.pathGroup];
      const rawLine = match[pattern.lineGroup];
      const lineNumber = rawLine ? Number.parseInt(rawLine, 10) : Number.NaN;
      const normalized = rawPath ? normalizeRunPath(rawPath, root) : null;

      if (normalized && Number.isFinite(lineNumber) && lineNumber > 0) {
        const rawColumn = pattern.columnGroup === null ? undefined : match[pattern.columnGroup];
        const column = rawColumn ? Number.parseInt(rawColumn, 10) : null;
        candidates.push({
          path: normalized,
          line: lineNumber,
          column: Number.isFinite(column) && column !== null ? column : null,
          start: match.index,
          end: match.index + match[0].length,
          raw: match[0],
        });
      }

      match = regex.exec(line);
    }
  }

  candidates.sort((a, b) => a.start - b.start || b.end - a.end);
  const accepted: RunLocation[] = [];

  for (const candidate of candidates) {
    if (accepted.some((item) => candidate.start < item.end && candidate.end > item.start)) continue;
    accepted.push(candidate);
  }

  return accepted;
}

export function collectRunDiagnostics(
  chunks: DiagnosticChunk[],
  root?: string | null,
): RunDiagnostic[] {
  const text = chunks.map((chunk) => chunk.data).join('');
  const diagnostics: RunDiagnostic[] = [];
  const seen = new Set<string>();

  for (const line of text.split('\n')) {
    for (const location of findRunLocations(line, root)) {
      const message = line.trim();
      const key = `${location.path}:${location.line}:${location.column ?? '0'}:${message}`;
      if (seen.has(key)) continue;
      seen.add(key);
      diagnostics.push({
        path: location.path,
        line: location.line,
        column: location.column,
        message,
      });
    }
  }

  return diagnostics;
}
