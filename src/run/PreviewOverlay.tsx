import type { ReactElement } from 'react';
import { CloseIcon, EyeIcon, RestartIcon } from '@/components/icons';
import type { PreviewState } from './preview-state';
import { previewUrlFor } from './preview-url';

type Props = {
  preview: PreviewState;
  onReload: () => void;
  onClose: () => void;
};

export function PreviewOverlay({ preview, onReload, onClose }: Props): ReactElement {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-6">
      <div
        data-testid="preview-backdrop"
        aria-hidden="true"
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-label="HTML preview"
        data-testid="preview-overlay"
        className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line-strong bg-panel shadow-[0_28px_90px_rgba(0,0,0,0.78)]"
      >
        <div className="flex h-12 flex-none items-center justify-between gap-3 border-b border-line bg-panel px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <EyeIcon size={14} className="flex-none text-muted" />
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

          <div className="flex flex-none items-center gap-1">
            <button
              type="button"
              className="icon-btn"
              aria-label="Reload preview"
              title="Reload preview"
              onClick={onReload}
            >
              <RestartIcon size={14} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close preview"
              title="Close preview (Esc)"
              onClick={onClose}
            >
              <CloseIcon size={15} />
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
    </div>
  );
}
