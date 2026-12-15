import type { ReactElement } from 'react';
import type { AgentStatus } from '@shared/types';
import type { LayoutState, PanelKey } from '@/app/use-layout';
import { PanelLeftIcon, SettingsIcon, SparkIcon, TerminalIcon } from '@/components/icons';

type Props = {
  workspaceName: string | null;
  agentStatus: AgentStatus | null;
  layout: LayoutState;
  onTogglePanel: (panel: PanelKey) => void;
  onConfigureAgent: () => void;
};

const PANELS: { key: PanelKey; label: string; hint: string; Icon: typeof PanelLeftIcon }[] = [
  { key: 'explorer', label: 'Explorer', hint: 'Ctrl+B', Icon: PanelLeftIcon },
  { key: 'agent', label: 'Agent', hint: 'Ctrl+Shift+A', Icon: SparkIcon },
  { key: 'terminal', label: 'Terminal', hint: 'Ctrl+`', Icon: TerminalIcon },
];

export function TopBar({
  workspaceName,
  agentStatus,
  layout,
  onTogglePanel,
  onConfigureAgent,
}: Props): ReactElement {
  return (
    <header className="flex h-12 flex-none items-center justify-between gap-3 border-b border-line bg-panel px-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="grid h-6 w-6 flex-none place-items-center rounded-[7px] bg-ink text-canvas">
          <svg
            width="13"
            height="13"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 5l3 3-3 3M9.5 11h2.5" />
          </svg>
        </div>
        <span className="text-[13.5px] font-semibold tracking-tight text-ink">typealong</span>
        <span className="hidden text-[10px] font-medium uppercase tracking-[0.12em] text-muted sm:inline">
          typing studio
        </span>

        <span className="mx-1 hidden h-3.5 w-px bg-line sm:block" />

        <span className="hidden min-w-0 items-center gap-1.5 font-mono text-[11px] text-muted md:flex">
          <span className="truncate">{workspaceName ?? 'workspace'}</span>
          <span className="text-line-strong">/</span>
          <span>local</span>
        </span>
      </div>

      <div className="flex flex-none items-center gap-1.5">
        {agentStatus ? (
          <button
            type="button"
            className="mr-1 hidden items-center gap-1.5 text-[10.5px] text-muted transition-colors hover:text-ink lg:flex"
            title="Open agent settings (Ctrl+,)"
            onClick={onConfigureAgent}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                agentStatus.mode === 'live' ? 'bg-ink' : 'bg-muted'
              }`}
            />
            {agentStatus.mode === 'live' ? agentStatus.model : 'demo agent'}
          </button>
        ) : null}

        {PANELS.map(({ key, label, hint, Icon }) => {
          const active = layout[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => onTogglePanel(key)}
              title={`${label} (${hint})`}
              aria-pressed={active}
              className={`btn h-7 gap-1.5 px-2 ${
                active ? 'border-line-strong bg-chip text-ink' : 'text-muted'
              }`}
            >
              <Icon size={14} />
              <span className="hidden xl:inline">{label}</span>
            </button>
          );
        })}

        <button
          type="button"
          className="icon-btn ml-0.5"
          title="Agent settings (Ctrl+,)"
          onClick={onConfigureAgent}
        >
          <SettingsIcon />
        </button>
      </div>
    </header>
  );
}
