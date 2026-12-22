import type { RunStreamName } from '@shared/run';

export type OutputSegment = {
  stream: RunStreamName;
  text: string;
};

export type OutputLine = {
  segments: OutputSegment[];
};

function pushSegment(line: OutputSegment[], stream: RunStreamName, text: string): void {
  if (!text) return;
  const last = line.at(-1);
  if (last && last.stream === stream) {
    last.text += text;
    return;
  }
  line.push({ stream, text });
}

export function buildOutputLines(
  chunks: { stream: RunStreamName; data: string }[],
): OutputLine[] {
  const lines: OutputLine[] = [];
  let current: OutputSegment[] = [];
  let trailingNewline = true;

  for (const chunk of chunks) {
    let cursor = 0;

    while (cursor < chunk.data.length) {
      const newline = chunk.data.indexOf('\n', cursor);

      if (newline === -1) {
        pushSegment(current, chunk.stream, chunk.data.slice(cursor));
        trailingNewline = false;
        break;
      }

      pushSegment(current, chunk.stream, chunk.data.slice(cursor, newline));
      lines.push({ segments: current });
      current = [];
      trailingNewline = true;
      cursor = newline + 1;
    }
  }

  if (!trailingNewline || current.length > 0) lines.push({ segments: current });
  return lines;
}
