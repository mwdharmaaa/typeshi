import type { ReactElement } from 'react';
import { KeyboardIcon, PanelLeftIcon, SparkIcon } from '@/components/icons';

type Props = {
  explorerVisible: boolean;
  agentVisible: boolean;
  onShowExplorer: () => void;
  onShowAgent: () => void;
};

export function EmptyState(props: Props): ReactElement {
  return (
    <div className="grid h-full place-items-center px-6 py-10">
      <div className="max-w-[340px] text-center">
        <div className="mx-auto grid h-10 w-10 place-items-center rounded-xl border border-line bg-panel text-soft">
          <KeyboardIcon size={18} />
        </div>

        <h1 className="mt-4 text-[15px] font-semibold tracking-tight text-ink">Nothing open yet</h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-soft">
          Pick a file from the explorer, or ask the agent for a snippet. You retype every character
          and Typealong checks each key before the cursor moves.
        </p>

        <div className="mt-5 flex items-center justify-center gap-2">
          {props.explorerVisible ? null : (
            <button type="button" className="btn" onClick={props.onShowExplorer}>
              <PanelLeftIcon size={14} />
              Browse files
            </button>
          )}
          {props.agentVisible ? null : (
            <button type="button" className="btn btn-primary" onClick={props.onShowAgent}>
              <SparkIcon size={14} />
              Open agent
            </button>
          )}
        </div>

        {props.explorerVisible && props.agentVisible ? (
          <p className="mt-4 whitespace-nowrap font-mono text-[9.5px] text-muted">
            ctrl+b explorer / ctrl+shift+a agent / ctrl+` terminal
          </p>
        ) : null}
      </div>
    </div>
  );
}
