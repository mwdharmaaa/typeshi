import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { ProjectRunPlan } from '@shared/run';
import { ChevronIcon, PlayIcon } from '@/components/icons';

type Props = {
  filePath: string;
  projectPlan: ProjectRunPlan | null;
  onRunActive: () => void;
  onRunProject: (plan: ProjectRunPlan) => void;
};

export function RunMenu({ filePath, projectPlan, onRunActive, onRunProject }: Props): ReactElement {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent): void => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="btn px-1.5"
        aria-label="Run options"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Run options"
        onClick={() => setOpen((current) => !current)}
      >
        <ChevronIcon open={open} size={12} />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Run options"
          className="absolute right-0 top-[calc(100%+6px)] z-30 w-[268px] rounded-xl border border-line-strong bg-panel p-1.5 text-left shadow-[0_18px_50px_rgba(0,0,0,0.65)]"
        >
          <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
            Run
          </p>
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-start justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-ink hover:bg-chip"
            onClick={() => {
              setOpen(false);
              onRunActive();
            }}
          >
            <span className="min-w-0">
              <span className="block text-[12px]">Active file</span>
              <span className="block truncate font-mono text-[10.5px] text-muted">{filePath}</span>
            </span>
            <span className="kbd mt-0.5 flex-none">Ctrl+Enter</span>
          </button>

          <div className="my-1 h-px bg-line" />
          <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
            Project
          </p>

          {projectPlan ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-start justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-chip"
              onClick={() => {
                setOpen(false);
                onRunProject(projectPlan);
              }}
            >
              <span className="min-w-0">
                <span className="block text-[12px] text-ink">
                  {projectPlan.kind === 'preview' ? 'Preview project' : 'Run project'}
                </span>
                <span
                  className="block truncate font-mono text-[10.5px] text-muted"
                  title={projectPlan.display}
                >
                  {projectPlan.display}
                </span>
              </span>
              <PlayIcon size={11} className="mt-1 flex-none text-muted" />
            </button>
          ) : (
            <div
              role="menuitem"
              aria-disabled="true"
              className="rounded-lg px-2 py-1.5 text-[11.5px] leading-relaxed text-muted"
            >
              No project runner detected. Add package.json scripts, go.mod, main.py, index.html,
              or typeshi.json.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
