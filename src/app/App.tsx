import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { ProjectRunPlan } from '@shared/run';
import { collectRunDiagnostics } from '@shared/run-location';
import type { AgentCredentials, AgentStatus, CodeSegment } from '@shared/types';
import { api } from '@/api/client';
import { AgentPanel } from '@/agent/AgentPanel';
import { AgentSettings } from '@/agent/AgentSettings';
import { statusFromCredentials } from '@/agent/agent-presets';
import { useAgentChat } from '@/agent/use-agent-chat';
import { useAgentCredentials } from '@/agent/use-agent-credentials';
import { TopBar } from '@/components/TopBar';
import { ExplorerPanel } from '@/explorer/ExplorerPanel';
import { errorMessage } from '@/lib/format';
import { ToastStack, useToasts } from '@/lib/toasts';
import { ReferencePane } from '@/reference/ReferencePane';
import { useReference } from '@/reference/use-reference';
import { OutputPanel } from '@/run/OutputPanel';
import { PreviewOverlay } from '@/run/PreviewOverlay';
import { useRun } from '@/run/use-run';
import { StudioPane } from '@/studio/StudioPane';
import type { EditorReveal } from '@/studio/editor-reveal';
import type { PracticeSession } from '@/studio/typing/practice-session';
import { TerminalPanel } from '@/terminal/TerminalPanel';
import { useDesktopShell } from './use-desktop-shell';
import { useLayout } from './use-layout';
import { useWorkspace } from './use-workspace';
import type { OpenFile } from './use-workspace';

export function App(): ReactElement {
  const { toasts, notify, notifyError } = useToasts();
  const desktop = useDesktopShell(notifyError);
  const workspace = useWorkspace(notifyError);
  const {
    layout,
    toggle,
    show,
    setTerminalHeight,
    showRunOutput,
    hideRunOutput,
    setRunOutputHeight,
  } = useLayout();
  const run = useRun(showRunOutput);
  const resetRun = run.reset;
  const runFile = run.run;
  const runProject = run.runProject;
  const closePreview = run.closePreview;
  const previewOpen = run.preview !== null;
  const reference = useReference();
  const { credentials, save: saveCredentials, clear: clearCredentials } = useAgentCredentials();
  const chat = useAgentChat(credentials, workspace.activePath);
  const outputVisible = layout.runOutput && run.state.status !== 'idle';
  const diagnostics = useMemo(
    () => collectRunDiagnostics(run.state.chunks, run.state.root),
    [run.state.chunks, run.state.root],
  );

  const [workspaceEpoch, setWorkspaceEpoch] = useState(0);
  const [editorReveal, setEditorReveal] = useState<EditorReveal | null>(null);
  const revealCounter = useRef(0);
  const [projectPlan, setProjectPlan] = useState<ProjectRunPlan | null>(null);
  const [envAgentStatus, setEnvAgentStatus] = useState<AgentStatus | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [practice, setPractice] = useState<PracticeSession | null>(null);
  const [practiceSaved, setPracticeSaved] = useState(false);
  const [practiceSaving, setPracticeSaving] = useState(false);

  const agentStatus = statusFromCredentials(credentials) ?? envAgentStatus;
  const { saveFile, open, reset: resetWorkspace, refresh, createFile, deleteFile } = workspace;

  useEffect(() => {
    let cancelled = false;

    api
      .agentStatus()
      .then((status) => {
        if (!cancelled) setEnvAgentStatus(status);
      })
      .catch(() => {
        if (!cancelled) setEnvAgentStatus(null);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    api
      .projectPlan()
      .then((response) => {
        if (!cancelled) setProjectPlan(response.plan);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setProjectPlan(null);
          notifyError(errorMessage(error));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [notifyError, workspace.tree, workspaceEpoch]);

  const exitPractice = useCallback(() => {
    setPractice(null);
    setPracticeSaved(false);
    setPracticeSaving(false);
  }, []);

  const openRunLocation = useCallback(
    async (path: string, line: number, column: number | null): Promise<void> => {
      exitPractice();
      const opened = await open(path);
      if (!opened) return;
      revealCounter.current += 1;
      setEditorReveal({ path, line, column, requestId: revealCounter.current });
    },
    [exitPractice, open],
  );

  useEffect(() => {
    if (editorReveal && workspace.activePath !== editorReveal.path) setEditorReveal(null);
  }, [editorReveal, workspace.activePath]);

  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && practice && !settingsOpen) {
        event.preventDefault();
        exitPractice();
        return;
      }

      if (event.key === 'Escape' && previewOpen && !settingsOpen) {
        event.preventDefault();
        closePreview();
        return;
      }

      if (!(event.metaKey || event.ctrlKey)) return;

      if (!event.shiftKey && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        toggle('explorer');
        return;
      }

      if (event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        toggle('agent');
        return;
      }

      if (event.key === '`') {
        event.preventDefault();
        toggle('terminal');
        return;
      }

      if (!event.shiftKey && event.key === ',') {
        event.preventDefault();
        setSettingsOpen(true);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [closePreview, exitPractice, practice, previewOpen, settingsOpen, toggle]);

  const startPractice = useCallback((file: OpenFile, code = file.content) => {
    setPractice({ path: file.path, language: file.language, code });
    setPracticeSaved(false);
    setPracticeSaving(false);
  }, []);

  const startPracticeFromAgent = useCallback(
    (segment: CodeSegment) => {
      setPractice({ path: segment.path, language: segment.language, code: segment.code });
      setPracticeSaved(false);
      setPracticeSaving(false);
      notify(`Loaded ${segment.path} for practice`);
    },
    [notify],
  );

  const handleSavePractice = useCallback(
    async (code: string) => {
      if (!practice) return;
      setPracticeSaving(true);
      const saved = await saveFile(practice.path, code);
      setPracticeSaving(false);

      if (saved) {
        setPracticeSaved(true);
        notify(`Saved ${practice.path}`);
      }
    },
    [notify, practice, saveFile],
  );

  const saveAgentFiles = useCallback(
    async (segments: CodeSegment[]) => {
      const saved: string[] = [];
      for (const segment of segments) {
        if (await saveFile(segment.path, segment.code)) saved.push(segment.path);
      }
      if (saved.length === 1) notify(`Saved ${saved[0]}`);
      if (saved.length > 1) notify(`Saved ${saved.length} files`);
    },
    [notify, saveFile],
  );

  const saveEditorFile = useCallback(
    async (path: string, content: string): Promise<boolean> => {
      const saved = await saveFile(path, content);
      if (saved) notify(`Saved ${path}`);
      return saved;
    },
    [notify, saveFile],
  );

  const openPracticedFile = useCallback(
    async (path: string) => {
      exitPractice();
      await open(path);
    },
    [exitPractice, open],
  );

  const handleSaveAgent = useCallback(
    async (next: AgentCredentials) => {
      try {
        await saveCredentials(next);
        setSettingsOpen(false);
        notify(`Agent set to ${next.model}`);
      } catch (error) {
        notifyError(errorMessage(error));
      }
    },
    [notify, notifyError, saveCredentials],
  );

  const handleClearAgent = useCallback(async () => {
    try {
      await clearCredentials();
      setSettingsOpen(false);
      notify('Saved agent key cleared');
    } catch (error) {
      notifyError(errorMessage(error));
    }
  }, [clearCredentials, notify, notifyError]);

  const handleSwitchWorkspace = useCallback(async () => {
    const changed = await desktop.chooseWorkspace();
    if (!changed) return;

    resetWorkspace();
    resetRun();
    await refresh();
    exitPractice();
    setEditorReveal(null);
    setWorkspaceEpoch((current) => current + 1);
    notify('Workspace switched');
  }, [desktop.chooseWorkspace, exitPractice, notify, refresh, resetRun, resetWorkspace]);

  const startTerminalResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      const startY = event.clientY;
      const startHeight = layout.terminalHeight;

      const onMove = (move: PointerEvent): void => {
        setTerminalHeight(startHeight + (startY - move.clientY));
      };

      const onUp = (): void => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [layout.terminalHeight, setTerminalHeight],
  );

  const startOutputResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      const startY = event.clientY;
      const startHeight = layout.runOutputHeight;

      const onMove = (move: PointerEvent): void => {
        setRunOutputHeight(startHeight + (startY - move.clientY));
      };

      const onUp = (): void => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [layout.runOutputHeight, setRunOutputHeight],
  );

  const startReferenceResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      const startX = event.clientX;
      const startWidth = reference.width;

      const onMove = (move: PointerEvent): void => {
        reference.resize(startWidth + (startX - move.clientX));
      };

      const onUp = (): void => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [reference],
  );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-canvas">
      <TopBar
        workspaceName={workspace.tree?.name ?? null}
        agentStatus={agentStatus}
        layout={layout}
        onTogglePanel={toggle}
        onConfigureAgent={() => setSettingsOpen(true)}
        desktop={desktop.bridge !== null}
        windowMaximized={desktop.maximized}
        onMinimizeWindow={desktop.minimizeWindow}
        onToggleMaximizeWindow={desktop.toggleMaximizeWindow}
        onCloseWindow={desktop.closeWindow}
        onSwitchWorkspace={() => void handleSwitchWorkspace()}
        onRevealWorkspace={desktop.revealWorkspace}
      />

      <div className="flex min-h-0 flex-1">
        {layout.explorer ? (
          <ExplorerPanel
            key={workspaceEpoch}
            tree={workspace.tree}
            loading={workspace.loading}
            activePath={workspace.activePath}
            onOpen={(path) => void open(path)}
            onCreate={createFile}
            onDelete={deleteFile}
            onRefresh={() => void refresh()}
            onClose={() => toggle('explorer')}
            onNotify={notify}
          />
        ) : null}

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1">
            <div
              className={
                reference.open && reference.maximized
                  ? 'hidden'
                  : 'flex min-h-0 min-w-0 flex-1 flex-col'
              }
            >
              <StudioPane
                workspace={workspace}
                explorerVisible={layout.explorer}
                agentVisible={layout.agent}
                practice={practice}
                practiceSaved={practiceSaved}
                practiceSaving={practiceSaving}
                diagnostics={diagnostics}
                reveal={editorReveal}
                onShowExplorer={() => show('explorer')}
                onShowAgent={() => show('agent')}
                onSavePractice={(code) => void handleSavePractice(code)}
                onExitPractice={exitPractice}
                onOpenFile={(path) => void openPracticedFile(path)}
                onSaveFile={saveEditorFile}
                onPracticeFile={startPractice}
                onRunFile={runFile}
                projectPlan={projectPlan}
                onRunProject={runProject}
                onOpenLocation={(path, line, column) => void openRunLocation(path, line, column)}
              />

              {outputVisible ? (
                <div
                  className="resizer"
                  role="separator"
                  aria-orientation="horizontal"
                  aria-label="Resize output"
                  onPointerDown={startOutputResize}
                />
              ) : null}

              {outputVisible ? (
                <OutputPanel
                  state={run.state}
                  height={layout.runOutputHeight}
                  onStop={run.stop}
                  onClear={run.clear}
                  onClose={hideRunOutput}
                  onOpenLocation={(path, line, column) => void openRunLocation(path, line, column)}
                />
              ) : null}
            </div>

            {reference.open && !reference.maximized ? (
              <div
                className="resizer-v"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize reference"
                onPointerDown={startReferenceResize}
              />
            ) : null}

            {reference.open ? (
              <ReferencePane
                items={reference.items}
                activeId={reference.activeId}
                active={reference.active}
                width={reference.width}
                maximized={reference.maximized}
                onSelect={reference.selectItem}
                onCloseItem={reference.closeItem}
                onClose={reference.closePane}
                onToggleMaximized={reference.toggleMaximized}
              />
            ) : null}
          </div>

          {layout.terminal ? (
            <div
              className="resizer"
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize terminal"
              onPointerDown={startTerminalResize}
            />
          ) : null}

          <TerminalPanel
            key={workspaceEpoch}
            visible={layout.terminal}
            height={layout.terminalHeight}
            onClose={() => toggle('terminal')}
          />
        </main>

        {layout.agent ? (
          <AgentPanel
            status={agentStatus}
            chat={chat}
            contextPath={workspace.activePath}
            onPractice={startPracticeFromAgent}
            onReference={reference.openItem}
            onSave={(segment) => saveAgentFiles([segment])}
            onSaveAll={(segments) => saveAgentFiles(segments)}
            onConfigure={() => setSettingsOpen(true)}
            onClose={() => toggle('agent')}
            onError={notifyError}
          />
        ) : null}
      </div>

      {run.preview ? (
        <PreviewOverlay
          preview={run.preview}
          onReload={run.reloadPreview}
          onClose={run.closePreview}
        />
      ) : null}

      <ToastStack toasts={toasts} />

      <AgentSettings
        key={credentials ? `${credentials.provider}:${credentials.baseUrl}:${credentials.model}` : 'no-credentials'}
        open={settingsOpen}
        credentials={credentials}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveAgent}
        onClear={handleClearAgent}
      />
    </div>
  );
}
