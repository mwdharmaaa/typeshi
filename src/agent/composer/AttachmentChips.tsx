import type { ReactElement } from 'react';
import { imageAttachmentDataUrl } from '@shared/attachments';
import type { AgentAttachment } from '@shared/attachments';
import { CloseIcon, FileIcon } from '@/components/icons';
import { formatBytes } from '@/lib/format';

type Props = {
  attachments: AgentAttachment[];
  onRemove?: (index: number) => void;
  align?: 'start' | 'end';
};

export function AttachmentChips({
  attachments,
  onRemove,
  align = 'start',
}: Props): ReactElement | null {
  if (attachments.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-1.5 ${align === 'end' ? 'justify-end' : ''}`}>
      {attachments.map((attachment, index) => (
        <span
          key={`${attachment.name}:${index}`}
          className="flex max-w-[190px] min-w-0 items-center gap-1.5 rounded-lg border border-line bg-chip px-1.5 py-1 text-[10.5px] text-soft"
        >
          {attachment.kind === 'image' ? (
            <img
              src={imageAttachmentDataUrl(attachment)}
              alt=""
              className="h-5 w-5 flex-none rounded object-cover"
            />
          ) : (
            <FileIcon size={11} className="flex-none text-muted" />
          )}
          <span className="min-w-0 truncate" title={attachment.name}>
            {attachment.name}
          </span>
          <span className="flex-none text-[10px] text-muted">{formatBytes(attachment.size)}</span>
          {onRemove ? (
            <button
              type="button"
              aria-label={`Remove ${attachment.name}`}
              title={`Remove ${attachment.name}`}
              className="grid h-4 w-4 flex-none place-items-center rounded text-muted transition-colors hover:bg-chip-strong hover:text-ink"
              onClick={() => onRemove(index)}
            >
              <CloseIcon size={9} />
            </button>
          ) : null}
        </span>
      ))}
    </div>
  );
}
