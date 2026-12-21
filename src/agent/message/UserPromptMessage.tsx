import type { ReactElement } from 'react';
import { useState } from 'react';
import { AttachmentChips } from '../composer/AttachmentChips';
import type { ChatMessage } from '../use-agent-chat';

type Props = {
  message: ChatMessage;
  busy: boolean;
  onEditAndResend: (id: string, content: string) => Promise<void>;
};

export function UserPromptMessage({ message, busy, onEditAndResend }: Props): ReactElement {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const attachments = message.attachments ?? [];

  const startEditing = (): void => {
    setDraft(message.content);
    setEditing(true);
  };

  const submitEdit = async (): Promise<void> => {
    const trimmed = draft.trim();
    if (!trimmed || busy) return;
    setEditing(false);
    await onEditAndResend(message.id, trimmed);
  };

  return (
    <div className="group flex flex-col items-end gap-1">
      {editing ? (
        <div className="w-full rounded-xl border border-line-strong bg-surface p-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void submitEdit();
              }
              if (event.key === 'Escape') {
                event.preventDefault();
                setEditing(false);
              }
            }}
            rows={3}
            aria-label="Edit prompt text"
            className="block max-h-40 min-h-[58px] w-full resize-none bg-transparent text-[12.5px] leading-relaxed text-ink outline-none"
            spellCheck={false}
            autoFocus
          />
          {attachments.length > 0 ? (
            <div className="mt-2">
              <AttachmentChips attachments={attachments} />
            </div>
          ) : null}
          <div className="mt-2 flex items-center justify-end gap-1.5">
            <button
              type="button"
              className="btn h-7 px-2 text-[11px]"
              disabled={busy}
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary h-7 px-2 text-[11px]"
              disabled={!draft.trim() || busy}
              onClick={() => void submitEdit()}
            >
              Save and resend
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="max-w-[85%] whitespace-pre-wrap rounded-xl rounded-br-sm bg-ink px-3 py-2 text-[12.5px] leading-relaxed text-canvas">
            {message.content}
          </div>
          {attachments.length > 0 ? (
            <div className="max-w-[85%]">
              <AttachmentChips attachments={attachments} align="end" />
            </div>
          ) : null}
          <div className="flex items-center gap-2">
            {message.chatMode === 'discuss' ? <span className="chip">Discuss</span> : null}
            <button
              type="button"
              className="text-[10px] text-muted transition-colors hover:text-ink disabled:opacity-40"
              aria-label="Edit prompt"
              title="Edit prompt"
              disabled={busy}
              onClick={startEditing}
            >
              Edit
            </button>
          </div>
        </>
      )}
    </div>
  );
}
