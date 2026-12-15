import type { ReactElement } from 'react';
import { useState } from 'react';
import '@xterm/xterm/css/xterm.css';
import { CloseIcon, EraserIcon, RestartIcon, TerminalIcon } from '@/components/icons';
import { useTerminal } from './use-terminal';

type Props = {
  visible: boolean;
  height: number;
  onClose: () => void;
};

const STATUS_LABEL = {
  connecting: 'connecting',
  ready: 'ready',
  closed: 'closed',
  error: 'offline',
} as const;

export function TerminalPanel({ visible, height, onClose }: Props): ReactElement {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const terminal = useTerminal(container, visible);

  return (
    <section
      className={`${visible ? 'flex' : 'hidden'} flex-none flex-col border-line bg-white`}
      style={{ height }}
      aria-label="Terminal"
    >
      <div className="flex h-9 flex-none items-center justify-between border-b border-line px-2.5">
        <div className="flex items-center gap-2">
          <TerminalIcon size={13} className="text-muted" />
          <span className="panel-label">Terminal</span>
          <span className="chip">bash</span>
          <span className="flex items-center gap-1 text-[10.5px] text-muted">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                terminal.status === 'ready'
                  ? 'bg-ink'
                  : terminal.status === 'error'
                    ? 'bg-[#b42318]'
                    : 'bg-[#c6c6cd]'
              }`}
            />
            {STATUS_LABEL[terminal.status]}
          </span>
        </div>

        <div className="flex items-center gap-0.5">
          <button type="button" className="icon-btn" title="Clear terminal" onClick={terminal.clear}>
            <EraserIcon size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Restart shell"
            onClick={terminal.restart}
          >
            <RestartIcon size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Hide terminal (Ctrl+`)"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      <div ref={setContainer} className="min-h-0 flex-1 overflow-hidden bg-white" />
    </section>
  );
}
