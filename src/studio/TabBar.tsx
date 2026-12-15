import type { ReactElement } from 'react';
import { CloseIcon, FileIcon } from '@/components/icons';
import { basename } from '@/lib/format';
import type { OpenFile } from '@/app/use-workspace';

type Props = {
  files: OpenFile[];
  activePath: string | null;
  onSelect: (path: string) => void;
  onClose: (path: string) => void;
};

export function TabBar({ files, activePath, onSelect, onClose }: Props): ReactElement {
  return (
    <div className="flex h-10 flex-none items-stretch overflow-x-auto border-b border-line bg-panel scroll-thin">
      {files.map((file) => {
        const active = file.path === activePath;

        return (
          <div
            key={file.path}
            className={`group relative flex flex-none items-center gap-1.5 border-r border-line pl-3 pr-1.5 text-[12px] ${
              active ? 'bg-canvas text-ink' : 'text-soft hover:bg-chip'
            }`}
          >
            <button
              type="button"
              className="flex items-center gap-1.5 py-2.5"
              onClick={() => onSelect(file.path)}
              title={file.path}
            >
              <FileIcon size={13} className={active ? 'text-ink' : 'text-muted'} />
              <span className="max-w-[170px] truncate">{basename(file.path)}</span>
            </button>
            <button
              type="button"
              className={`icon-btn h-5 w-5 ${
                active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
              onClick={() => onClose(file.path)}
              title={`Close ${basename(file.path)}`}
            >
              <CloseIcon size={12} />
            </button>
            {active ? <span className="absolute inset-x-0 -bottom-px h-[2px] bg-ink" /> : null}
          </div>
        );
      })}
    </div>
  );
}
