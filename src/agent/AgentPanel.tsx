import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { AgentStatus, CodeSegment } from '@shared/types';
import {
  ArrowRightIcon,
  CloseIcon,
  EraserIcon,
  SendIcon,
  SettingsIcon,
  SparkIcon,
  StopIcon,
} from '@/components/icons';
import type { AgentChat } from './use-agent-chat';
import { AgentReply } from './AgentReply';

type Props = {
  status: AgentStatus | null;
  chat: AgentChat;
  contextPath: string | null;
  onPractice: (segment: CodeSegment) => void;
  onReference: (id: string, segment: CodeSegment) => void;
  onSave: (segment: CodeSegment) => void;
  onConfigure: () => void;
  onClose: () => void;
};

const SUGGESTIONS = [
  { label: 'Debounced input hook', prompt: 'Write a debounced input hook in TypeScript with React.' },
  { label: 'Binary search in Go', prompt: 'Write a binary search function in Go.' },
  { label: 'Stable card layout', prompt: 'Write a responsive card component in CSS.' },
];

export function AgentPanel(props: Props): ReactElement {
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const live = props.status?.mode === 'live';

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [props.chat.messages]);

  const submit = (): void => {
    if (props.chat.busy || !draft.trim()) return;
    void props.chat.send(draft);
    setDraft('');
  };

  return (
    <aside className="flex w-[392px] flex-none flex-col border-l border-line bg-panel">
      <div className="panel-header">
        <div className="flex min-w-0 items-center gap-2">
          <span className="panel-label">Agent</span>
          <span
            className="chip"
            title={
              live
                ? `Live model: ${props.status?.model ?? 'unknown'} on ${props.status?.provider ?? 'provider'}`
                : 'Demo mode. Open agent settings to connect any model.'
            }
          >
            <span className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-ink' : 'bg-muted'}`} />
            {live ? 'live' : 'demo'}
          </span>
          {props.status?.model ? (
            <span className="chip max-w-[130px] truncate normal-case tracking-normal">
              {props.status.model}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            className="icon-btn"
            title="Agent settings (Ctrl+,)"
            onClick={props.onConfigure}
          >
            <SettingsIcon />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Clear conversation"
            disabled={props.chat.messages.length === 0 || props.chat.busy}
            onClick={props.chat.clear}
          >
            <EraserIcon />
          </button>
          <button type="button" className="icon-btn" title="Hide agent (Ctrl+Shift+A)" onClick={props.onClose}>
            <CloseIcon />
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4 scroll-thin">
        {props.chat.messages.length === 0 ? (
          <div className="py-6">
            <div className="mx-auto grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-ink">
              <SparkIcon size={16} />
            </div>
            <h2 className="mt-3 text-center text-[13px] font-medium text-ink">
              What should I write for you?
            </h2>
            <p className="mx-auto mt-1 max-w-[280px] text-center text-[12px] leading-relaxed text-soft">
              Ask for one file. Pin the reply as reference, save it, or retype it.
            </p>

            <div className="mt-4 space-y-1.5">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion.label}
                  type="button"
                  className="group flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-2.5 py-2 text-left text-[12px] text-ink transition-colors hover:border-line-strong hover:bg-chip"
                  onClick={() => void props.chat.send(suggestion.prompt)}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <SparkIcon size={12} className="flex-none text-muted" />
                    <span className="truncate">{suggestion.label}</span>
                  </span>
                  <ArrowRightIcon
                    size={12}
                    className="flex-none text-muted opacity-0 transition-opacity group-hover:opacity-100"
                  />
                </button>
              ))}
            </div>

            {live ? null : (
              <div className="mt-4 text-center">
                <p className="text-[10.5px] leading-relaxed text-muted">
                  Demo mode answers with a built-in snippet.
                </p>
                <button
                  type="button"
                  className="btn mx-auto mt-2 h-7 text-[11px]"
                  onClick={props.onConfigure}
                >
                  <SettingsIcon size={13} />
                  Connect a model
                </button>
              </div>
            )}
          </div>
        ) : (
          props.chat.messages.map((message) =>
            message.role === 'user' ? (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-[85%] whitespace-pre-wrap rounded-xl rounded-br-sm bg-ink px-3 py-2 text-[12.5px] leading-relaxed text-canvas">
                  {message.content}
                </div>
              </div>
            ) : (
              <div key={message.id} className="flex items-start gap-2">
                <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-md bg-ink text-canvas">
                  <SparkIcon size={11} />
                </span>
                <div className="min-w-0 flex-1">
                  {message.content ? (
                    <AgentReply
                      messageId={message.id}
                      content={message.content}
                      streaming={message.streaming}
                      onPractice={props.onPractice}
                      onReference={props.onReference}
                      onSave={props.onSave}
                    />
                  ) : message.streaming ? (
                    <span className="flex items-center gap-1.5 text-[11px] text-muted">
                      thinking
                      <span className="typeshi-caret" aria-hidden="true" />
                    </span>
                  ) : null}

                  {message.error ? (
                    <div className="mt-2 rounded-lg border border-danger-line bg-danger-surface px-2.5 py-2 text-[11.5px] leading-relaxed text-danger">
                      {message.error}
                    </div>
                  ) : null}
                </div>
              </div>
            ),
          )
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex-none border-t border-line p-3"
      >
        <div className="rounded-xl border border-line bg-surface transition-shadow focus-within:border-line-strong focus-within:ring-2 focus-within:ring-white/10">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            rows={2}
            placeholder="Ask for code or an edit in this workspace..."
            aria-label="Prompt the agent"
            className="block max-h-40 min-h-[58px] w-full resize-none bg-transparent px-3 pt-2.5 text-[12.5px] leading-relaxed text-ink outline-none placeholder:text-muted"
            spellCheck={false}
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            <span
              className="min-w-0 truncate text-[10px] text-muted"
              title={
                props.contextPath
                  ? `Agent reads ${props.contextPath} and workspace files`
                  : 'Agent reads workspace files'
              }
            >
              {props.contextPath ? `Context: ${props.contextPath}` : 'Workspace context on'}
            </span>
            {props.chat.busy ? (
              <button
                type="button"
                className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-canvas"
                onClick={props.chat.stop}
                title="Stop generating"
              >
                <StopIcon size={13} />
              </button>
            ) : (
              <button
                type="submit"
                className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-canvas transition-opacity disabled:opacity-30"
                disabled={!draft.trim()}
                title="Send prompt"
              >
                <SendIcon size={14} />
              </button>
            )}
          </div>
        </div>
      </form>
    </aside>
  );
}
