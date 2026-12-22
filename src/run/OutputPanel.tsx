import type { ReactElement } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CloseIcon, EraserIcon, PlayIcon, StopIcon } from '@/components/icons';
import { OutputLine } from './OutputLine';
import { buildOutputLines } from './output-lines';
import { formatRunDuration } from './run-format';
import { runStatusLabel } from './run-state';
import type { RunState } from './run-state';

type Props = {
  state: RunState;
  height: number;
  onStop: () => void;
  onClear: () => void;
  onClose: () => void;
  onOpenLocation: (path: string, line: number, column: number | null) => void;
};

const DOT_CLASS: Record<RunState['status'], string> = {
  idle: 'bg-muted',
  running: 'bg-ink animate-pulse',
  passed: 'bg-ink',
  failed: 'bg-danger',
  stopped: 'bg-muted',
  error: 'bg-danger',
};

const TEXT_CLASS: Record<RunState['status'], string> = {
  idle: 'text-muted',
  running: 'text-soft',
  passed: 'text-ink',
  failed: 'text-danger',
  stopped: 'text-muted',
  error: 'text-danger',
};

export function OutputPanel({
  state,
  height,
  onStop,
  onClear,
  onClose,
  onOpenLocation,
}: Props): ReactElement {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const [now, setNow] = useState(() => Date.now());
  const running = state.status === 'running';
  const hasContent = state.chunks.length > 0;
  const lines = useMemo(() => buildOutputLines(state.chunks), [state.chunks]);
  const statusLabel = runStatusLabel(state);
  const elapsedMs =
    running && state.startedAt !== null ? Math.max(0, now - state.startedAt) : state.durationMs;

  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [running, state.startedAt]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node && stickRef.current) node.scrollTop = node.scrollHeight;
  }, [state.chunks, state.status]);

  return (
    <section
      aria-label="Output"
      style={{ height }}
      className="flex flex-none flex-col border-line bg-panel"
    >
      <div className="flex h-9 flex-none items-center justify-between gap-3 border-b border-line px-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <PlayIcon size={12} className="flex-none text-muted" />
          <span className="panel-label flex-none">Output</span>
          {state.command ? (
            <span
              className="chip min-w-0 truncate font-mono normal-case tracking-normal"
              title={state.command}
            >
              {state.command}
            </span>
          ) : null}
          <span
            className="flex flex-none items-center gap-1.5 text-[10.5px] text-muted"
            data-testid="run-status"
            data-status={state.status}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASS[state.status]}`} />
            <span className={TEXT_CLASS[state.status]}>{statusLabel}</span>
          </span>
        </div>

        <div className="flex flex-none items-center gap-1.5">
          {elapsedMs !== null ? (
            <span className="font-mono text-[11px] text-muted" data-testid="run-duration">
              {formatRunDuration(elapsedMs)}
            </span>
          ) : null}
          {running ? (
            <button type="button" className="btn btn-danger" onClick={onStop}>
              <StopIcon size={11} />
              Stop
            </button>
          ) : null}
          <button
            type="button"
            className="icon-btn"
            title="Clear output"
            disabled={!hasContent && state.status === 'idle'}
            onClick={onClear}
          >
            <EraserIcon size={14} />
          </button>
          <button type="button" className="icon-btn" title="Hide output" onClick={onClose}>
            <CloseIcon size={14} />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={() => {
          const node = scrollRef.current;
          if (!node) return;
          stickRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 24;
        }}
        className="min-h-0 flex-1 overflow-auto bg-canvas px-4 py-3 font-mono text-[12.5px] leading-[20px] scroll-thin"
        data-testid="run-output"
      >
        {hasContent ? (
          <>
            <div className="whitespace-pre-wrap break-words" role="log" aria-label="Run output">
              {lines.map((line, index) => (
                <OutputLine
                  key={index}
                  segments={line.segments}
                  root={state.root}
                  onOpenLocation={onOpenLocation}
                />
              ))}
            </div>
            {state.error ? (
              <p className="mt-2 text-danger" role="alert">
                {state.error}
              </p>
            ) : null}
          </>
        ) : state.error ? (
          <p className="text-danger" role="alert">
            {state.error}
          </p>
        ) : running ? (
          <p className="text-muted">Starting {state.path}...</p>
        ) : state.status === 'passed' ? (
          <p className="text-muted">Finished with no output.</p>
        ) : state.status === 'stopped' ? (
          <p className="text-muted">Run stopped before producing output.</p>
        ) : (
          <p className="text-muted">
            {state.exitCode !== null ? `Exited with code ${state.exitCode}.` : 'Run failed.'}
          </p>
        )}
      </div>
    </section>
  );
}
