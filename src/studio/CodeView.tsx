import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';
import type { ProjectRunPlan } from '@shared/run';
import { CheckIcon, CopyIcon, KeyboardIcon, PlayIcon, SaveIcon } from '@/components/icons';
import { countLines, formatBytes } from '@/lib/format';
import type { OpenFile } from '@/app/use-workspace';
import { RunMenu } from '@/run/RunMenu';
import { CodeEditor } from './CodeEditor';

type Props = {
  file: OpenFile;
  projectPlan: ProjectRunPlan | null;
  onSave: (content: string) => Promise<boolean>;
  onPractice: (code: string) => void;
  onRun: (path: string) => void;
  onRunProject: (plan: ProjectRunPlan) => void;
};

export function CodeView({
  file,
  projectPlan,
  onSave,
  onPractice,
  onRun,
  onRunProject,
}: Props): ReactElement {
  const [draft, setDraft] = useState(file.content);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = draft !== file.content;

  useEffect(() => {
    setDraft(file.content);
    setCopied(false);
  }, [file.path, file.content]);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  const save = async (): Promise<void> => {
    if (!dirty || saving) return;
    setSaving(true);
    await onSave(draft);
    setSaving(false);
  };

  const startRun = async (): Promise<void> => {
    if (saving) return;
    if (dirty) {
      setSaving(true);
      const saved = await onSave(draft);
      setSaving(false);
      if (!saved) return;
    }
    onRun(file.path);
  };

  const startProjectRun = async (plan: ProjectRunPlan): Promise<void> => {
    if (saving) return;
    if (dirty && plan.kind === 'preview' && plan.path === file.path) {
      setSaving(true);
      const saved = await onSave(draft);
      setSaving(false);
      if (!saved) return;
    }
    onRunProject(plan);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-10 flex-none flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="chip">{file.language}</span>
          <span className="text-[11px] text-muted">{countLines(draft)} lines</span>
          <span className="text-[11px] text-line-strong">/</span>
          <span className="text-[11px] text-muted">{formatBytes(new Blob([draft]).size)}</span>
          {dirty ? <span className="chip">modified</span> : null}
        </div>

        <div className="flex flex-none items-center gap-1.5">
          <button type="button" className="btn" onClick={() => void copy()}>
            {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="btn"
            disabled={!dirty || saving}
            onClick={() => void save()}
          >
            <SaveIcon size={13} />
            {saving ? 'Saving' : 'Save'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            title="Run file (Ctrl+Enter)"
            disabled={saving}
            onClick={() => void startRun()}
          >
            <PlayIcon size={12} />
            Run
          </button>
          <RunMenu
            filePath={file.path}
            projectPlan={projectPlan}
            onRunActive={() => void startRun()}
            onRunProject={(plan) => void startProjectRun(plan)}
          />
          <button type="button" className="btn" onClick={() => onPractice(draft)}>
            <KeyboardIcon size={14} />
            Practice
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto bg-canvas scroll-thin">
        <CodeEditor
          value={draft}
          onChange={setDraft}
          onSave={() => void save()}
          onRun={() => void startRun()}
        />
      </div>
    </div>
  );
}
