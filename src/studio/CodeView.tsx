import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';
import type { ProjectRunPlan } from '@shared/run';
import type { RunDiagnostic } from '@shared/run-location';
import { CheckIcon, CopyIcon, KeyboardIcon, PlayIcon, SaveIcon } from '@/components/icons';
import { countLines, formatBytes } from '@/lib/format';
import type { OpenFile } from '@/app/use-workspace';
import { RunMenu } from '@/run/RunMenu';
import { CodeEditor } from './CodeEditor';
import type { EditorReveal } from './editor-reveal';

type Props = {
  file: OpenFile;
  projectPlan: ProjectRunPlan | null;
  diagnostics: RunDiagnostic[];
  reveal: EditorReveal | null;
  onSave: (content: string) => Promise<boolean>;
  onPractice: (code: string) => void;
  onRun: (path: string) => void;
  onRunProject: (plan: ProjectRunPlan) => void;
  onOpenLocation: (path: string, line: number, column: number | null) => void;
};

export function CodeView({
  file,
  projectPlan,
  diagnostics,
  reveal,
  onSave,
  onPractice,
  onRun,
  onRunProject,
  onOpenLocation,
}: Props): ReactElement {
  const [draft, setDraft] = useState(file.content);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = draft !== file.content;
  const fileDiagnostics = diagnostics.filter((diagnostic) => diagnostic.path === file.path);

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

      {fileDiagnostics.length > 0 ? (
        <div
          role="group"
          aria-label="Editor diagnostics"
          data-testid="editor-diagnostics"
          className="flex flex-none flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-danger/5 px-3 py-1.5 text-[11px] text-danger"
        >
          <span className="flex-none font-medium">
            {fileDiagnostics.length} {fileDiagnostics.length === 1 ? 'issue' : 'issues'}
          </span>
          {fileDiagnostics.slice(0, 3).map((diagnostic, index) => (
            <button
              key={`${diagnostic.line}:${diagnostic.column ?? 0}:${index}`}
              type="button"
              title={diagnostic.message}
              onClick={() => onOpenLocation(diagnostic.path, diagnostic.line, diagnostic.column)}
              className="min-w-0 max-w-full cursor-pointer truncate font-mono underline decoration-current/40 underline-offset-2 hover:decoration-current"
            >
              line {diagnostic.line}: {diagnostic.message}
            </button>
          ))}
          {fileDiagnostics.length > 3 ? (
            <span className="flex-none text-muted">+{fileDiagnostics.length - 3} more</span>
          ) : null}
        </div>
      ) : null}

      <div
        data-editor-scroll
        className="min-h-0 flex-1 overflow-auto bg-canvas scroll-thin"
      >
        <CodeEditor
          value={draft}
          onChange={setDraft}
          onSave={() => void save()}
          onRun={() => void startRun()}
          diagnostics={fileDiagnostics}
          reveal={reveal?.path === file.path ? reveal : null}
        />
      </div>
    </div>
  );
}
