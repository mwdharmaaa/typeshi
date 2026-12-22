import type { ReactElement } from 'react';
import type { ProjectRunPlan } from '@shared/run';
import type { RunDiagnostic } from '@shared/run-location';
import { CodeView } from './CodeView';
import type { EditorReveal } from './editor-reveal';
import { EmptyState } from './EmptyState';
import { PracticePane } from './typing/PracticePane';
import type { PracticeSession } from './typing/practice-session';
import { TabBar } from './TabBar';
import type { OpenFile, WorkspaceApi } from '@/app/use-workspace';

type Props = {
  workspace: WorkspaceApi;
  explorerVisible: boolean;
  agentVisible: boolean;
  practice: PracticeSession | null;
  practiceSaved: boolean;
  practiceSaving: boolean;
  diagnostics: RunDiagnostic[];
  reveal: EditorReveal | null;
  onShowExplorer: () => void;
  onShowAgent: () => void;
  onSavePractice: (code: string) => void;
  onExitPractice: () => void;
  onOpenFile: (path: string) => void;
  onSaveFile: (path: string, content: string) => Promise<boolean>;
  onPracticeFile: (file: OpenFile, code?: string) => void;
  onRunFile: (path: string) => void;
  projectPlan: ProjectRunPlan | null;
  onRunProject: (plan: ProjectRunPlan) => void;
  onOpenLocation: (path: string, line: number, column: number | null) => void;
};

export function StudioPane(props: Props): ReactElement {
  if (props.practice) {
    return (
      <PracticePane
        session={props.practice}
        saved={props.practiceSaved}
        saving={props.practiceSaving}
        onSave={props.onSavePractice}
        onExit={props.onExitPractice}
        onOpenFile={props.onOpenFile}
      />
    );
  }

  const { files, activeFile, activePath, openingPath } = props.workspace;

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-canvas">
      {files.length > 0 ? (
        <TabBar
          files={files}
          activePath={activePath}
          onSelect={(path) => void props.workspace.open(path)}
          onClose={props.workspace.close}
        />
      ) : null}

      <div className="min-h-0 flex-1">
        {activeFile ? (
          <CodeView
            key={activeFile.path}
            file={activeFile}
            projectPlan={props.projectPlan}
            diagnostics={props.diagnostics}
            reveal={props.reveal}
            onSave={(content) => props.onSaveFile(activeFile.path, content)}
            onPractice={(code) => props.onPracticeFile(activeFile, code)}
            onRun={props.onRunFile}
            onRunProject={props.onRunProject}
            onOpenLocation={props.onOpenLocation}
          />
        ) : openingPath ? (
          <div className="grid h-full place-items-center text-[12px] text-muted">
            Opening {openingPath}...
          </div>
        ) : (
          <EmptyState
            explorerVisible={props.explorerVisible}
            agentVisible={props.agentVisible}
            onShowExplorer={props.onShowExplorer}
            onShowAgent={props.onShowAgent}
          />
        )}
      </div>
    </section>
  );
}
