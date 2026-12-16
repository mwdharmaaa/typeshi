import type { ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { AgentCredentials, AgentStatus, CodeSegment } from '@shared/types';
import { api } from '@/api/client';
import { AgentPanel } from '@/agent/AgentPanel';
import { AgentSettings } from '@/agent/AgentSettings';
import { statusFromCredentials } from '@/agent/agent-presets';
import { useAgentChat } from '@/agent/use-agent-chat';
import { useAgentCredentials } from '@/agent/use-agent-credentials';
import { TopBar } from '@/components/TopBar';
import { ExplorerPanel } from '@/explorer/ExplorerPanel';
import { ToastStack, useToasts } from '@/lib/toasts';
import { StudioPane } from '@/studio/StudioPane';
import type { PracticeSession } from '@/studio/typing/practice-session';
import { TerminalPanel } from '@/terminal/TerminalPanel';
import { useLayout } from './use-layout';
import { useWorkspace } from './use-workspace';
import type { OpenFile } from './use-workspace';

export function App(): ReactElement {
  const { toasts, notify, notifyError } = useToasts();
  const workspace = useWorkspace(notifyError);
  const { layout, toggle, show, setTerminalHeight } = useLayout();
  const { credentials, save: saveCredentials, clear: clearCredentials } = useAgentCredentials();
  const chat = useAgentChat(credentials);

  const [envAgentStatus, setEnvAgentStatus] = useState<AgentStatus | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [practice, setPractice] = useState<PracticeSession | null>(null);
  const [practiceSaved, setPracticeSaved] = useState(false);
  const [practiceSaving, setPracticeSaving] = useState(false);

  const agentStatus = statusFromCredentials(credentials) ?? envAgentStatus;
  const { saveFile, open, refresh, createFile, deleteFile } = workspace;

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
    const handler = (event: KeyboardEvent): void => {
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
  }, [toggle]);

  const startPractice = useCallback((file: OpenFile) => {
    setPractice({ path: file.path, language: file.language, code: file.content });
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

  const saveAgentFile = useCallback(
    async (segment: CodeSegment) => {
      const saved = await saveFile(segment.path, segment.code);
      if (saved) notify(`Saved ${segment.path}`);
    },
    [notify, saveFile],
  );

  const openPracticedFile = useCallback(
    async (path: string) => {
      setPractice(null);
      setPracticeSaved(false);
      await open(path);
    },
    [open],
  );

  const handleSaveAgent = useCallback(
    (next: AgentCredentials) => {
      saveCredentials(next);
      setSettingsOpen(false);
      notify(`Agent set to ${next.model}`);
    },
    [notify, saveCredentials],
  );

  const handleClearAgent = useCallback(() => {
    clearCredentials();
    setSettingsOpen(false);
    notify('Saved agent key cleared');
  }, [clearCredentials, notify]);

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

  return (
    <div className="flex h-full flex-col overflow-hidden bg-canvas">
      <TopBar
        workspaceName={workspace.tree?.name ?? null}
        agentStatus={agentStatus}
        layout={layout}
        onTogglePanel={toggle}
        onConfigureAgent={() => setSettingsOpen(true)}
      />

      <div className="flex min-h-0 flex-1">
        {layout.explorer ? (
          <ExplorerPanel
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
          <div className="min-h-0 flex-1">
            <StudioPane
              workspace={workspace}
              explorerVisible={layout.explorer}
              agentVisible={layout.agent}
              practice={practice}
              practiceSaved={practiceSaved}
              practiceSaving={practiceSaving}
              onShowExplorer={() => show('explorer')}
              onShowAgent={() => show('agent')}
              onSavePractice={(code) => void handleSavePractice(code)}
              onExitPractice={() => {
                setPractice(null);
                setPracticeSaved(false);
              }}
              onOpenFile={(path) => void openPracticedFile(path)}
              onPracticeFile={startPractice}
            />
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
            visible={layout.terminal}
            height={layout.terminalHeight}
            onClose={() => toggle('terminal')}
          />
        </main>

        {layout.agent ? (
          <AgentPanel
            status={agentStatus}
            chat={chat}
            onPractice={startPracticeFromAgent}
            onSave={(segment) => void saveAgentFile(segment)}
            onConfigure={() => setSettingsOpen(true)}
            onClose={() => toggle('agent')}
          />
        ) : null}
      </div>

      <ToastStack toasts={toasts} />

      <AgentSettings
        open={settingsOpen}
        credentials={credentials}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveAgent}
        onClear={handleClearAgent}
      />
    </div>
  );
}
