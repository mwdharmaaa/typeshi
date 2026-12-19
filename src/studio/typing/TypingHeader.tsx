import type { ReactElement } from 'react';
import { ArrowLeftIcon, KeyboardIcon, RestartIcon } from '@/components/icons';
import type { TypingState } from './typing-engine';
import type { TypingStats } from './typing-stats';

type Props = {
  path: string;
  language: string;
  state: TypingState;
  stats: TypingStats;
  autoIndent: boolean;
  onToggleAutoIndent: () => void;
  onRestart: () => void;
  onExit: () => void;
};

function Metric({ label, value }: { label: string; value: string }): ReactElement {
  return (
    <div className="flex flex-col items-end leading-none">
      <span className="text-[9px] font-medium uppercase tracking-[0.12em] text-muted">{label}</span>
      <span className="mt-1 text-[13px] font-semibold tabular-nums text-ink">{value}</span>
    </div>
  );
}

export function TypingHeader(props: Props): ReactElement {
  return (
    <div className="relative flex h-12 flex-none items-center justify-between gap-3 border-b border-line bg-panel px-2.5">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          className="btn h-7 px-2 text-[11px]"
          onClick={props.onExit}
          title="Exit practice (Esc)"
        >
          <ArrowLeftIcon size={13} />
          Exit practice
        </button>
        <span className="truncate font-mono text-[12px] font-medium text-ink">{props.path}</span>
        <span className="chip">{props.language}</span>
      </div>

      <div className="flex flex-none items-center gap-4">
        <button
          type="button"
          onClick={props.onToggleAutoIndent}
          title="Auto-indent follows the file indentation when you press Enter"
          className={`btn hidden h-7 px-2 text-[11px] sm:inline-flex ${
            props.autoIndent ? 'border-line-strong bg-chip-strong' : 'text-muted'
          }`}
        >
          <KeyboardIcon size={13} />
          auto-indent {props.autoIndent ? 'on' : 'off'}
        </button>

        <div className="hidden items-center gap-4 md:flex">
          <Metric label="wpm" value={String(props.stats.wpm)} />
          <Metric label="acc" value={`${props.stats.accuracy}%`} />
          <Metric label="errors" value={String(props.state.errors)} />
        </div>

        <button type="button" className="icon-btn" onClick={props.onRestart} title="Restart practice">
          <RestartIcon />
        </button>
      </div>

      <div className="absolute inset-x-0 -bottom-px h-[2px] bg-line">
        <div
          className="h-full bg-ink transition-[width] duration-150"
          style={{ width: `${props.stats.progress}%` }}
        />
      </div>
    </div>
  );
}
