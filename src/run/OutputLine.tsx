import type { ReactElement, ReactNode } from 'react';
import { findRunLocations } from '@shared/run-location';
import type { OutputSegment } from './output-lines';

type Props = {
  segments: OutputSegment[];
  root: string | null;
  onOpenLocation: (path: string, line: number, column: number | null) => void;
};

function streamClass(stream: OutputSegment['stream']): string {
  return stream === 'stderr' ? 'text-danger' : 'text-ink';
}

export function OutputLine({ segments, root, onOpenLocation }: Props): ReactElement {
  const text = segments.map((segment) => segment.text).join('');
  const locations = findRunLocations(text, root);
  const pieces: ReactNode[] = [];

  const streamAt = (offset: number): OutputSegment['stream'] => {
    let cursor = 0;
    for (const segment of segments) {
      cursor += segment.text.length;
      if (offset < cursor) return segment.stream;
    }
    return segments.at(-1)?.stream ?? 'stdout';
  };

  const renderRange = (start: number, end: number, keyPrefix: string): void => {
    let offset = 0;

    segments.forEach((segment, index) => {
      const segmentStart = offset;
      const segmentEnd = offset + segment.text.length;
      offset = segmentEnd;
      const from = Math.max(start, segmentStart);
      const to = Math.min(end, segmentEnd);
      if (from >= to) return;
      pieces.push(
        <span key={`${keyPrefix}:${index}:${from}`} className={streamClass(segment.stream)}>
          {text.slice(from, to)}
        </span>,
      );
    });
  };

  let cursor = 0;

  locations.forEach((location, index) => {
    renderRange(cursor, location.start, `text-${index}`);
    const position = location.column
      ? `${location.path}:${location.line}:${location.column}`
      : `${location.path}:${location.line}`;
    pieces.push(
      <button
        key={`location-${index}-${location.start}`}
        type="button"
        title={`Open ${position}`}
        aria-label={`Open ${location.path} line ${location.line}`}
        onClick={() => onOpenLocation(location.path, location.line, location.column)}
        className={`cursor-pointer rounded-[3px] text-left font-mono underline decoration-current/40 underline-offset-2 hover:decoration-current ${streamClass(
          streamAt(location.start),
        )}`}
      >
        {location.raw}
      </button>,
    );
    cursor = location.end;
  });

  renderRange(cursor, text.length, 'tail');

  return (
    <div className="min-h-[20px] whitespace-pre-wrap break-words" data-testid="run-output-line">
      {pieces}
    </div>
  );
}
