import type { ReactElement } from 'react';
import { useEffect } from 'react';
import type { AgentCredentials } from '@shared/types';
import { CloseIcon } from '@/components/icons';
import { AgentSettingsForm } from './settings/AgentSettingsForm';

type Props = {
  open: boolean;
  credentials: AgentCredentials | null;
  onClose: () => void;
  onSave: (credentials: AgentCredentials) => void | Promise<void>;
  onClear: () => void | Promise<void>;
};

export function AgentSettings(props: Props): ReactElement | null {
  const { open, onClose } = props;

  useEffect(() => {
    if (!open) return;

    const handler = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-settings-title"
        className="max-h-[calc(100vh-2rem)] w-full max-w-[460px] overflow-y-auto rounded-2xl border border-line bg-panel shadow-[0_24px_80px_rgba(0,0,0,0.7)]"
      >
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            <h2 id="agent-settings-title" className="text-[13.5px] font-semibold text-ink">
              Agent settings
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">Connect any hosted or local model.</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            title="Close settings"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </header>

        <AgentSettingsForm
          credentials={props.credentials}
          onSave={props.onSave}
          onClear={props.onClear}
        />
      </div>
    </div>
  );
}
