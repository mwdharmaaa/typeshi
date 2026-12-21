import type { ReactElement } from 'react';
import { useEffect, useRef } from 'react';
import type { AgentStatus, CodeSegment } from '@shared/types';
import {
  ArrowRightIcon,
  CloseIcon,
  EraserIcon,
  RestartIcon,
  SettingsIcon,
  SparkIcon,
} from '@/components/icons';
import { AgentReply } from './AgentReply';
import { AgentComposer } from './composer/AgentComposer';
import { UserPromptMessage } from './message/UserPromptMessage';
import type { AgentChat } from './use-agent-chat';

type Props = {
  status: AgentStatus | null;
  chat: AgentChat;
  contextPath: string | null;
  onPractice: (segment: CodeSegment) => void;
  onReference: (id: string, segment: CodeSegment) => void;
  onSave: (segment: CodeSegment) => void | Promise<void>;
  onSaveAll: (segments: CodeSegment[]) => void | Promise<void>;
  onConfigure: () => void;
  onClose: () => void;
  onError: (message: string) => void;
};

const CODE_SUGGESTIONS = [
  { label: 'Debounced input hook', prompt: 'Write a debounced input hook in TypeScript with React.' },
  { label: 'Binary search in Go', prompt: 'Write a binary search function in Go.' },
  { label: 'Stable card layout', prompt: 'Write a responsive card component in CSS.' },
];

const DISCUSS_SUGGESTIONS = [
  { label: 'Review the active file', prompt: 'What should I improve in the active file first?' },
  { label: 'Plan before coding', prompt: 'Help me plan the next change before I write code.' },
  {
    label: 'Explain tradeoffs',
    prompt: 'Walk me through the tradeoffs of splitting HTML and CSS files.',
  },
];

export function AgentPanel(props: Props): ReactElement {
  const scrollRef = useRef<HTMLDivElement>(null);
  const live = props.status?.mode === 'live';
  const discuss = props.chat.chatMode === 'discuss';
  const suggestions = discuss ? DISCUSS_SUGGESTIONS : CODE_SUGGESTIONS;

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [props.chat.messages]);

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
              {discuss ? 'What should we talk through?' : 'What should I write for you?'}
            </h2>
            <p className="mx-auto mt-1 max-w-[280px] text-center text-[12px] leading-relaxed text-soft">
              {discuss
                ? 'Ask about your workspace, compare approaches, or think out loud. Replies stay conversational with no file cards.'
                : 'Ask for one or more files, attach an image or spec, pin the reply as reference, save it, or retype it.'}
            </p>

            <div className="mt-4 space-y-1.5">
              {suggestions.map((suggestion) => (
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
                  {discuss
                    ? 'Demo mode answers with a built-in discussion reply.'
                    : 'Demo mode answers with a built-in snippet.'}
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
          props.chat.messages.map((message, index) =>
            message.role === 'user' ? (
              <UserPromptMessage
                key={message.id}
                message={message}
                busy={props.chat.busy}
                onEditAndResend={props.chat.editAndResend}
              />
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
                      onSaveAll={props.onSaveAll}
                    />
                  ) : message.streaming ? (
                    <span className="flex items-center gap-1.5 text-[11px] text-muted">
                      thinking
                      <span className="typeshi-caret" aria-hidden="true" />
                    </span>
                  ) : null}

                  {message.error ? (
                    <div className="mt-2 rounded-lg border border-danger-line bg-danger-surface px-2.5 py-2 text-[11.5px] leading-relaxed text-danger">
                      <p>{message.error}</p>
                      <button
                        type="button"
                        className="mt-2 inline-flex items-center gap-1 rounded-md border border-danger-line px-2 py-1 text-[10.5px] font-medium text-danger transition-colors hover:bg-[#261412] disabled:opacity-40"
                        aria-label="Retry response"
                        title="Retry response"
                        disabled={props.chat.busy}
                        onClick={() => void props.chat.retry()}
                      >
                        <RestartIcon size={11} />
                        Retry
                      </button>
                    </div>
                  ) : null}

                  {index === props.chat.messages.length - 1 &&
                  !message.streaming &&
                  !message.error &&
                  !props.chat.busy ? (
                    <button
                      type="button"
                      className="mt-2 inline-flex items-center gap-1 text-[10px] text-muted transition-colors hover:text-ink disabled:opacity-40"
                      aria-label="Regenerate response"
                      title="Regenerate response"
                      onClick={() => void props.chat.retry()}
                    >
                      <RestartIcon size={10} />
                      Regenerate
                    </button>
                  ) : null}
                </div>
              </div>
            ),
          )
        )}
      </div>

      <AgentComposer
        busy={props.chat.busy}
        chatMode={props.chat.chatMode}
        contextPath={props.contextPath}
        onChatModeChange={props.chat.setChatMode}
        onSend={props.chat.send}
        onStop={props.chat.stop}
        onError={props.onError}
      />
    </aside>
  );
}
