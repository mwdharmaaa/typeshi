import type { FormEvent } from 'react';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { WorkspaceTree } from '@shared/types';
import { CloseIcon, PlusIcon, RefreshIcon } from '@/components/icons';
import { countFiles, FileTree } from './FileTree';

type Props = {
  tree: WorkspaceTree | null;
  loading: boolean;
  activePath: string | null;
  onOpen: (path: string) => void;
  onCreate: (path: string) => Promise<boolean>;
  onDelete: (path: string) => Promise<boolean>;
  onRefresh: () => void;
  onClose: () => void;
  onNotify: (message: string) => void;
};

export function ExplorerPanel(props: Props): ReactElement {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState('');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (!props.tree || initialized.current) return;
    initialized.current = true;
    setExpanded(new Set(props.tree.entries.filter((node) => node.kind === 'dir').map((node) => node.path)));
  }, [props.tree]);

  const toggleDir = (path: string): void => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const submitCreate = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const path = draft.trim().replace(/^\/+/, '');
    if (!path) return;

    if (await props.onCreate(path)) {
      setCreating(false);
      setDraft('');
      props.onNotify(`Created ${path}`);
    }
  };

  const confirmDelete = async (path: string): Promise<void> => {
    setDeletingPath(path);
    const deleted = await props.onDelete(path);

    if (deleted) {
      setPendingDelete(null);
      props.onNotify(`Deleted ${path}`);
    }

    setDeletingPath(null);
  };

  return (
    <aside className="flex w-[264px] flex-none flex-col border-r border-line bg-panel">
      <div className="panel-header">
        <span className="panel-label">Explorer</span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            className="icon-btn"
            title="New file"
            onClick={() => {
              setCreating(true);
              setDraft('');
            }}
          >
            <PlusIcon />
          </button>
          <button type="button" className="icon-btn" title="Refresh workspace" onClick={props.onRefresh}>
            <RefreshIcon />
          </button>
          <button type="button" className="icon-btn" title="Hide explorer (Ctrl+B)" onClick={props.onClose}>
            <CloseIcon />
          </button>
        </div>
      </div>

      {creating ? (
        <form onSubmit={(event) => void submitCreate(event)} className="border-b border-line p-2">
          <input
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setCreating(false);
                setDraft('');
              }
            }}
            placeholder="snippets/hello.ts"
            aria-label="New file path"
            className="field h-8 w-full font-mono !text-[11.5px]"
            spellCheck={false}
          />
        </form>
      ) : null}

      <div className="min-h-0 flex-1 overflow-auto p-1.5 scroll-thin" role="tree">
        {props.loading ? (
          <div className="space-y-1.5 p-1">
            {[72, 54, 88, 60, 46].map((width) => (
              <div key={width} className="h-4 rounded bg-chip" style={{ width: `${width}%` }} />
            ))}
          </div>
        ) : props.tree ? (
          <FileTree
            nodes={props.tree.entries}
            activePath={props.activePath}
            expanded={expanded}
            pendingDelete={pendingDelete}
            deletingPath={deletingPath}
            onToggleDir={toggleDir}
            onOpenFile={props.onOpen}
            onRequestDelete={setPendingDelete}
            onConfirmDelete={(path) => void confirmDelete(path)}
          />
        ) : null}
      </div>

      <div className="flex flex-none items-center justify-between gap-2 border-t border-line px-3 py-2 text-[10.5px] text-muted">
        <span>
          {props.tree ? countFiles(props.tree.entries) : 0} files
        </span>
        <span className="truncate font-mono">{props.tree?.name ?? 'workspace'}</span>
      </div>
    </aside>
  );
}
