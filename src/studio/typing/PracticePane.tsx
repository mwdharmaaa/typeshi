import type { ReactElement } from 'react';
import { useCallback } from 'react';
import { CheckIcon, RestartIcon } from '@/components/icons';
import { formatDuration } from '@/lib/format';
import type { PracticeSession } from './practice-session';
import { TypingHeader } from './TypingHeader';
import { TypingSurface } from './TypingSurface';
import { useTypingSession } from './use-typing-session';

type Props = {
  session: PracticeSession;
  saved: boolean;
  saving: boolean;
  onSave: (code: string) => void;
  onExit: () => void;
  onOpenFile: (path: string) => void;
};

export function PracticePane(props: Props): ReactElement {
  const { session } = props;

  const handleFinished = useCallback(() => {
    props.onSave(session.code);
  }, [props, session.code]);

  const typing = useTypingSession(session.code, handleFinished);
  const completed = typing.state.finishedAt !== null;

  return (
    <section className="relative flex h-full min-h-0 flex-col bg-canvas">
      <TypingHeader
        path={session.path}
        language={session.language}
        state={typing.state}
        stats={typing.stats}
        autoIndent={typing.autoIndent}
        onToggleAutoIndent={() => typing.setAutoIndent(!typing.autoIndent)}
        onRestart={typing.restart}
        onExit={props.onExit}
      />

      {session.code.trim().length === 0 ? (
        <div className="grid flex-1 place-items-center px-6 text-center">
          <p className="max-w-xs text-[12.5px] text-soft">
            This file is empty. Ask the agent for a snippet, then practice it here.
          </p>
        </div>
      ) : (
        <div className="min-h-0 flex-1">
          <TypingSurface
            code={session.code}
            language={session.language}
            state={typing.state}
            flash={typing.flash}
            onKeyDown={typing.handleKeyDown}
            onPaste={typing.handlePaste}
          />
        </div>
      )}

      {typing.pasteBlocked ? (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-ink px-3 py-1.5 text-[11px] font-medium text-canvas">
          Paste is disabled. Type it out.
        </div>
      ) : null}

      {completed ? (
        <div className="flex flex-none flex-wrap items-center justify-between gap-3 border-t border-line bg-panel px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-ink text-canvas">
              <CheckIcon size={13} />
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-medium text-ink">File reproduced</p>
              <p className="truncate font-mono text-[11px] text-muted">
                {props.saving
                  ? 'Saving to workspace...'
                  : props.saved
                    ? `Saved to ${session.path}`
                    : 'Not saved yet'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-4 sm:flex">
              <span className="text-[11px] text-soft">
                {typing.stats.accuracy}% accuracy
              </span>
              <span className="text-[11px] text-soft">
                {formatDuration(typing.stats.elapsedMs)}
              </span>
            </div>
            <button type="button" className="btn" onClick={typing.restart}>
              <RestartIcon size={13} />
              Again
            </button>
            <button
              type="button"
              className="btn-primary btn"
              onClick={() => props.onOpenFile(session.path)}
              disabled={props.saving}
            >
              Open file
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
