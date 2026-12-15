import type { ReactElement } from 'react';
import { Fragment } from 'react';
import type { FileNode } from '@shared/types';
import { ChevronIcon, FileIcon, FolderIcon, TrashIcon } from '@/components/icons';

export type FileTreeProps = {
  nodes: FileNode[];
  depth?: number;
  activePath: string | null;
  expanded: Set<string>;
  pendingDelete: string | null;
  deletingPath: string | null;
  onToggleDir: (path: string) => void;
  onOpenFile: (path: string) => void;
  onRequestDelete: (path: string | null) => void;
  onConfirmDelete: (path: string) => void;
};

export function FileTree(props: FileTreeProps): ReactElement {
  const depth = props.depth ?? 0;

  return (
    <Fragment>
      {props.nodes.map((node) => {
        const isDir = node.kind === 'dir';
        const open = props.expanded.has(node.path);
        const active = node.path === props.activePath;
        const confirming = props.pendingDelete === node.path;

        const activate = (): void => {
          if (isDir) {
            props.onToggleDir(node.path);
            return;
          }
          props.onOpenFile(node.path);
        };

        return (
          <Fragment key={node.path}>
            <div
              role="treeitem"
              aria-selected={active}
              aria-expanded={isDir ? open : undefined}
              tabIndex={0}
              onClick={activate}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  activate();
                }
              }}
              className={`group flex h-[26px] cursor-pointer select-none items-center gap-1.5 rounded-md pr-1 text-[12.5px] transition-colors ${
                active ? 'bg-chip-strong font-medium text-ink' : 'text-soft hover:bg-chip hover:text-ink'
              }`}
              style={{ paddingLeft: 6 + depth * 12 }}
            >
              {isDir ? (
                <ChevronIcon open={open} size={12} className="flex-none text-muted" />
              ) : (
                <span className="w-3 flex-none" />
              )}

              {isDir ? (
                <FolderIcon open={open} size={14} className="flex-none text-soft" />
              ) : (
                <FileIcon size={13} className="flex-none text-muted" />
              )}

              <span className="min-w-0 flex-1 truncate">{node.name}</span>

              {isDir ? null : confirming ? (
                <span className="flex flex-none items-center gap-0.5">
                  <button
                    type="button"
                    className="rounded px-1 text-[10px] font-semibold text-[#b42318] hover:bg-white"
                    disabled={props.deletingPath === node.path}
                    onClick={(event) => {
                      event.stopPropagation();
                      props.onConfirmDelete(node.path);
                    }}
                  >
                    DELETE
                  </button>
                  <button
                    type="button"
                    className="rounded px-1 text-[10px] font-medium text-muted hover:bg-white hover:text-ink"
                    onClick={(event) => {
                      event.stopPropagation();
                      props.onRequestDelete(null);
                    }}
                  >
                    KEEP
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  title={`Delete ${node.name}`}
                  className="icon-btn h-5 w-5 flex-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                  onClick={(event) => {
                    event.stopPropagation();
                    props.onRequestDelete(node.path);
                  }}
                >
                  <TrashIcon size={12} />
                </button>
              )}
            </div>

            {isDir && open && node.children ? (
              <FileTree
                nodes={node.children}
                depth={depth + 1}
                activePath={props.activePath}
                expanded={props.expanded}
                pendingDelete={props.pendingDelete}
                deletingPath={props.deletingPath}
                onToggleDir={props.onToggleDir}
                onOpenFile={props.onOpenFile}
                onRequestDelete={props.onRequestDelete}
                onConfirmDelete={props.onConfirmDelete}
              />
            ) : null}
          </Fragment>
        );
      })}
    </Fragment>
  );
}

export function countFiles(nodes: FileNode[]): number {
  return nodes.reduce(
    (total, node) => total + (node.kind === 'file' ? 1 : countFiles(node.children ?? [])),
    0,
  );
}
