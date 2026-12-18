import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';
import {
  BookOpenIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  WindowMaximizeIcon,
  WindowRestoreIcon,
} from '@/components/icons';
import { countLines } from '@/lib/format';
import { CodeBlock } from '@/studio/CodeBlock';
import type { ReferenceItem } from './reference-state';

type Props = {
  items: ReferenceItem[];
  activeId: string | null;
  active: ReferenceItem | null;
  width: number;
  maximized: boolean;
  onSelect: (id: string) => void;
  onCloseItem: (id: string) => void;
  onClose: () => void;
  onToggleMaximized: () => void;
};

export function ReferencePane(props: Props): ReactElement {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [props.activeId]);

  const copy = async (): Promise<void> => {
    if (!props.active) return;
    try {
      await navigator.clipboard.writeText(props.active.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <aside
      aria-label="Reference"
      className={`flex min-h-0 flex-col bg-panel ${
        props.maximized ? 'min-w-0 flex-1' : 'flex-none'
      }`}
      style={
        props.maximized
          ? undefined
          : { width: `min(${props.width}px, 60%)`, minWidth: 'min(340px, 60%)' }
      }
    >
      <div className="flex h-10 flex-none items-center border-b border-line bg-panel">
        <div className="flex flex-none items-center gap-1.5 px-3">
          <BookOpenIcon size={13} className="text-muted" />
          <span className="panel-label">Reference</span>
        </div>

        <div
          role="tablist"
          aria-label="Reference files"
          className="flex min-w-0 flex-1 items-stretch self-stretch overflow-x-auto scroll-thin"
        >
          {props.items.map((item) => {
            const active = item.id === props.activeId;
            return (
              <div
                key={item.id}
                className={`group flex flex-none items-center gap-1.5 border-l border-line px-2 ${
                  active ? 'bg-surface text-ink' : 'text-muted hover:text-soft'
                }`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={item.path}
                  className="max-w-[190px] truncate font-mono text-[11.5px]"
                  onClick={() => props.onSelect(item.id)}
                >
                  {item.path}
                </button>
                <button
                  type="button"
                  title={`Close ${item.path}`}
                  className="grid h-5 w-5 flex-none place-items-center rounded text-muted hover:bg-chip hover:text-ink"
                  onClick={() => props.onCloseItem(item.id)}
                >
                  <CloseIcon size={10} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-none items-center gap-0.5 px-1">
          <button
            type="button"
            className="icon-btn"
            title="Copy reference code"
            disabled={!props.active}
            onClick={() => void copy()}
          >
            {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            title={props.maximized ? 'Restore split view' : 'Maximize reference'}
            onClick={props.onToggleMaximized}
          >
            {props.maximized ? <WindowRestoreIcon size={13} /> : <WindowMaximizeIcon size={13} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Close reference"
            onClick={props.onClose}
          >
            <CloseIcon size={13} />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto bg-canvas px-4 py-4 scroll-thin">
        {props.active ? (
          <CodeBlock code={props.active.code} language={props.active.language} />
        ) : (
          <div className="grid h-full place-items-center text-[12px] text-muted">
            Open a code card with Reference to pin it here.
          </div>
        )}
      </div>

      {props.active ? (
        <div className="flex h-8 flex-none items-center justify-between gap-3 border-t border-line bg-panel px-3 text-[10.5px] text-muted">
          <span className="truncate font-mono text-soft">{props.active.path}</span>
          <span className="flex flex-none items-center gap-2">
            <span>{countLines(props.active.code)} lines</span>
            <span className="chip">{props.active.language}</span>
          </span>
        </div>
      ) : null}
    </aside>
  );
}
