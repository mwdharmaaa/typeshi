import type { ReactElement } from 'react';
import type { AgentStatus } from '@shared/types';
import type { LayoutState, PanelKey } from '@/app/use-layout';
import {
  ChevronIcon,
  FolderIcon,
  PanelLeftIcon,
  RevealIcon,
  SettingsIcon,
  SparkIcon,
  TerminalIcon,
  WindowCloseIcon,
  WindowMaximizeIcon,
  WindowMinimizeIcon,
  WindowRestoreIcon,
} from '@/components/icons';

type Props = {
  workspaceName: string | null;
  agentStatus: AgentStatus | null;
  layout: LayoutState;
  onTogglePanel: (panel: PanelKey) => void;
  onConfigureAgent: () => void;
  desktop: boolean;
  windowMaximized: boolean;
  onMinimizeWindow: () => void;
  onToggleMaximizeWindow: () => void;
  onCloseWindow: () => void;
  onSwitchWorkspace: () => void;
  onRevealWorkspace: () => void;
};

const PANELS: { key: PanelKey; label: string; hint: string; Icon: typeof PanelLeftIcon }[] = [
  { key: 'explorer', label: 'Explorer', hint: 'Ctrl+B', Icon: PanelLeftIcon },
  { key: 'agent', label: 'Agent', hint: 'Ctrl+Shift+A', Icon: SparkIcon },
  { key: 'terminal', label: 'Terminal', hint: 'Ctrl+`', Icon: TerminalIcon },
];

export function TopBar(props: Props): ReactElement {
  const { workspaceName, agentStatus, layout, desktop } = props;

  return (
    <header
      className={`flex h-12 flex-none items-center justify-between gap-3 border-b border-line bg-panel px-3 ${
        desktop ? 'typeshi-titlebar' : ''
      }`}
    >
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
        <span className="text-[13.5px] font-semibold tracking-tight text-ink">typeshi</span>
        <span className="hidden text-[10px] font-medium uppercase tracking-[0.12em] text-muted sm:inline">
          typing studio
        </span>

        <span className="mx-1 hidden h-3.5 w-px bg-line sm:block" />

        {desktop ? (
          <div className="typeshi-no-drag flex min-w-0 items-center gap-0.5">
            <button
              type="button"
              className="btn h-7 max-w-[230px] gap-1.5 bg-chip px-2"
              title="Switch workspace folder"
              aria-label="Switch workspace folder"
              onClick={props.onSwitchWorkspace}
            >
              <FolderIcon open size={13} className="flex-none text-muted" />
              <span className="truncate font-mono text-[11px] font-normal text-soft">
                {workspaceName ?? 'workspace'}
              </span>
              <ChevronIcon open size={11} className="flex-none text-muted" />
            </button>
            <button
              type="button"
              className="icon-btn h-7 w-7"
              title="Open workspace folder"
              aria-label="Open workspace folder"
              onClick={props.onRevealWorkspace}
            >
              <RevealIcon size={13} />
            </button>
          </div>
        ) : (
          <span className="hidden min-w-0 items-center gap-1.5 font-mono text-[11px] text-muted md:flex">
            <span className="truncate">{workspaceName ?? 'workspace'}</span>
            <span className="text-line-strong">/</span>
            <span>local</span>
          </span>
        )}
      </div>

      <div
        className={`flex flex-none items-center gap-1.5 ${desktop ? 'typeshi-no-drag' : ''}`}
      >
        {agentStatus ? (
          <button
            type="button"
            className="mr-1 hidden items-center gap-1.5 text-[10.5px] text-muted transition-colors hover:text-ink lg:flex"
            title="Open agent settings (Ctrl+,)"
            onClick={props.onConfigureAgent}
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
              onClick={() => props.onTogglePanel(key)}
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
          onClick={props.onConfigureAgent}
        >
          <SettingsIcon />
        </button>

        {desktop ? (
          <div className="ml-1 flex items-center gap-0.5 border-l border-line pl-1.5">
            <button
              type="button"
              className="window-btn"
              title="Minimize window"
              aria-label="Minimize window"
              onClick={props.onMinimizeWindow}
            >
              <WindowMinimizeIcon size={14} />
            </button>
            <button
              type="button"
              className="window-btn"
              title={props.windowMaximized ? 'Restore window' : 'Maximize window'}
              aria-label={props.windowMaximized ? 'Restore window' : 'Maximize window'}
              onClick={props.onToggleMaximizeWindow}
            >
              {props.windowMaximized ? (
                <WindowRestoreIcon size={14} />
              ) : (
                <WindowMaximizeIcon size={14} />
              )}
            </button>
            <button
              type="button"
              className="window-btn window-btn-close"
              title="Close window"
              aria-label="Close window"
              onClick={props.onCloseWindow}
            >
              <WindowCloseIcon size={14} />
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
