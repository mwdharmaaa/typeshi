import type { ReactElement } from 'react';
import type { AgentChatMode } from '@shared/types';

type Props = {
  mode: AgentChatMode;
  busy: boolean;
  onChange: (mode: AgentChatMode) => void;
};

const MODES: { id: AgentChatMode; label: string; title: string }[] = [
  { id: 'code', label: 'Code', title: 'Code mode turns replies into file cards' },
  { id: 'discuss', label: 'Discuss', title: 'Discuss mode keeps replies conversational' },
];

export function ChatModeToggle({ mode, busy, onChange }: Props): ReactElement {
  return (
    <div
      role="group"
      aria-label="Agent chat mode"
      className="inline-flex flex-none items-center rounded-lg border border-line bg-surface p-0.5"
    >
      {MODES.map((item) => {
        const active = item.id === mode;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            title={item.title}
            disabled={busy}
            onClick={() => onChange(item.id)}
            className={`h-6 rounded-md px-2 text-[11px] font-medium transition-colors disabled:opacity-40 ${
              active ? 'bg-ink text-canvas' : 'text-soft hover:bg-chip hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
