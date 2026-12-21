import type { FormEvent, ReactElement } from 'react';
import { useState } from 'react';
import type { AgentAttachment } from '@shared/attachments';
import type { AgentChatMode } from '@shared/types';
import { PaperclipIcon, SendIcon, StopIcon } from '@/components/icons';
import { AttachmentChips } from './AttachmentChips';
import { ChatModeToggle } from './ChatModeToggle';
import { useAgentAttachments } from './use-agent-attachments';

type Props = {
  busy: boolean;
  chatMode: AgentChatMode;
  contextPath: string | null;
  onChatModeChange: (mode: AgentChatMode) => void;
  onSend: (prompt: string, attachments: AgentAttachment[]) => Promise<void> | void;
  onStop: () => void;
  onError: (message: string) => void;
};

export function AgentComposer({
  busy,
  chatMode,
  contextPath,
  onChatModeChange,
  onSend,
  onStop,
  onError,
}: Props): ReactElement {
  const [draft, setDraft] = useState('');
  const [dragging, setDragging] = useState(false);
  const { attachments, inputRef, addFiles, removeAttachment, clear, openPicker } =
    useAgentAttachments(onError);
  const canSend = !busy && (draft.trim().length > 0 || attachments.length > 0);

  const submit = (): void => {
    if (!canSend) return;
    const pending = attachments;
    const prompt = draft;
    setDraft('');
    clear();
    void onSend(prompt, pending);
  };

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    submit();
  };

  return (
    <form onSubmit={handleSubmit} className="flex-none border-t border-line p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <ChatModeToggle mode={chatMode} busy={busy} onChange={onChatModeChange} />
        <span className="min-w-0 truncate text-[10px] text-muted">
          {chatMode === 'discuss' ? 'Conversation, no file cards' : 'Replies become file cards'}
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (event.dataTransfer.files.length > 0) {
            void addFiles(event.dataTransfer.files);
          }
        }}
        className={`rounded-xl border bg-surface transition-shadow focus-within:border-line-strong focus-within:ring-2 focus-within:ring-white/10 ${
          dragging ? 'border-ink ring-2 ring-white/15' : 'border-line'
        }`}
      >
        {attachments.length > 0 ? (
          <div className="px-2 pt-2">
            <AttachmentChips attachments={attachments} onRemove={removeAttachment} />
          </div>
        ) : null}

        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          onPaste={(event) => {
            const files = event.clipboardData.files;
            if (files.length > 0) {
              event.preventDefault();
              void addFiles(files);
            }
          }}
          rows={2}
          placeholder={
            chatMode === 'discuss'
              ? 'Discuss ideas, tradeoffs, or ask about this workspace...'
              : 'Ask for code or an edit in this workspace...'
          }
          aria-label="Prompt the agent"
          className="block max-h-40 min-h-[58px] w-full resize-none bg-transparent px-3 pt-2.5 text-[12.5px] leading-relaxed text-ink outline-none placeholder:text-muted"
          spellCheck={false}
        />

        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          <span
            className="min-w-0 truncate text-[10px] text-muted"
            title={
              contextPath
                ? `Agent reads ${contextPath} and workspace files`
                : 'Agent reads workspace files'
            }
          >
            {contextPath ? `Context: ${contextPath}` : 'Workspace context on'}
          </span>

          <div className="flex flex-none items-center gap-1">
            <input
              ref={inputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif,.txt,.md,.json,.js,.jsx,.ts,.tsx,.css,.html,.py,.go,.sh,.yml,.yaml,.toml,text/*"
              data-testid="agent-attachment-input"
              className="hidden"
              onChange={(event) => {
                const files = event.target.files;
                if (files && files.length > 0) void addFiles(files);
                event.target.value = '';
              }}
            />
            <button
              type="button"
              className="icon-btn h-7 w-7"
              aria-label="Attach image or file"
              title="Attach image or file"
              onClick={openPicker}
            >
              <PaperclipIcon size={14} />
            </button>

            {busy ? (
              <button
                type="button"
                className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-canvas"
                aria-label="Stop generating"
                title="Stop generating"
                onClick={onStop}
              >
                <StopIcon size={13} />
              </button>
            ) : (
              <button
                type="submit"
                className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-canvas transition-opacity disabled:opacity-30"
                disabled={!canSend}
                aria-label="Send prompt"
                title="Send prompt"
              >
                <SendIcon size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
      {dragging ? (
        <p className="mt-1 text-center text-[10px] text-soft">Drop images or text files to attach</p>
      ) : null}
    </form>
  );
}
