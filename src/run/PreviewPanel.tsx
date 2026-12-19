import type { ReactElement } from 'react';
import { CloseIcon, EyeIcon, RestartIcon } from '@/components/icons';
import type { PreviewState } from './preview-state';
import { previewUrlFor } from './preview-url';

type Props = {
  preview: PreviewState;
  height: number;
  onReload: () => void;
  onClose: () => void;
};

export function PreviewPanel({ preview, height, onReload, onClose }: Props): ReactElement {
  return (
    <section
      aria-label="Preview"
      style={{ height }}
      className="flex flex-none flex-col border-line bg-panel"
    >
      <div className="flex h-9 flex-none items-center justify-between gap-3 border-b border-line px-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <EyeIcon size={13} className="flex-none text-muted" />
          <span className="panel-label flex-none">Preview</span>
          <span
            className="chip min-w-0 truncate font-mono normal-case tracking-normal"
            title={preview.path}
          >
            {preview.path}
          </span>
          <span
            className="flex flex-none items-center gap-1.5 text-[10.5px] text-muted"
            data-testid="preview-status"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-ink" />
            <span className="text-soft">local</span>
          </span>
        </div>

        <div className="flex flex-none items-center gap-1.5">
          <button type="button" className="icon-btn" title="Reload preview" onClick={onReload}>
            <RestartIcon size={14} />
          </button>
          <button type="button" className="icon-btn" title="Hide preview" onClick={onClose}>
            <CloseIcon size={14} />
          </button>
        </div>
      </div>

      <iframe
        key={`${preview.path}:${preview.revision}`}
        src={previewUrlFor(preview.path, preview.revision)}
        title="HTML preview"
        data-testid="html-preview"
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        className="min-h-0 w-full flex-1 border-0 bg-white"
      />
    </section>
  );
}
