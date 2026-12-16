import type { ReactElement } from 'react';
import { useState } from 'react';
import { CheckIcon, CopyIcon, KeyboardIcon } from '@/components/icons';
import { countLines, formatBytes } from '@/lib/format';
import type { OpenFile } from '@/app/use-workspace';
import { CodeBlock } from './CodeBlock';

type Props = {
  file: OpenFile;
  onPractice: () => void;
};

export function CodeView({ file, onPractice }: Props): ReactElement {
  const [copied, setCopied] = useState(false);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-10 flex-none items-center justify-between gap-3 border-b border-line px-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="chip">{file.language}</span>
          <span className="text-[11px] text-muted">
            {countLines(file.content)} lines
          </span>
          <span className="text-[11px] text-line-strong">/</span>
          <span className="text-[11px] text-muted">{formatBytes(file.size)}</span>
        </div>

        <div className="flex flex-none items-center gap-1.5">
          <button type="button" className="btn" onClick={() => void copy()}>
            {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" className="btn btn-primary" onClick={onPractice}>
            <KeyboardIcon size={14} />
            Practice
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto bg-canvas px-4 py-4 scroll-thin">
        <CodeBlock code={file.content} language={file.language} />
      </div>
    </div>
  );
}
