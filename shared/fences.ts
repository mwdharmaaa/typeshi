import type { ReplySegment } from './types.ts';

const FENCE = /```([^\n`]*)\n([\s\S]*?)(?:```|$)/g;

function normalizePath(rawPath: string, language: string): string {
  const cleaned = rawPath.trim().replace(/^\.?\//, '');
  if (cleaned) return cleaned;
  const extension = language.trim() || 'txt';
  return `snippets/untitled.${extension}`;
}

export function parseAgentReply(text: string): ReplySegment[] {
  const segments: ReplySegment[] = [];
  let cursor = 0;

  for (const match of text.matchAll(FENCE)) {
    const start = match.index ?? 0;
    if (start > cursor) {
      segments.push({ kind: 'text', text: text.slice(cursor, start) });
    }

    const info = (match[1] ?? '').trim();
    const [language = 'txt', ...pathParts] = info.split(/\s+/);
    const code = (match[2] ?? '').replace(/\n$/, '');

    segments.push({
      kind: 'code',
      language: language || 'txt',
      path: normalizePath(pathParts.join(' '), language || 'txt'),
      code,
    });

    cursor = start + match[0].length;
  }

  if (cursor < text.length) {
    segments.push({ kind: 'text', text: text.slice(cursor) });
  }

  return segments.filter((segment) =>
    segment.kind === 'code' ? segment.code.length > 0 : segment.text.trim().length > 0,
  );
}

export function extractFirstCode(text: string): { path: string; code: string } | null {
  for (const segment of parseAgentReply(text)) {
    if (segment.kind === 'code') {
      return { path: segment.path, code: segment.code };
    }
  }
  return null;
}
