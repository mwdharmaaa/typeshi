import type { ReactElement } from 'react';
import { useMemo, useState } from 'react';
import type { CodeSegment } from '@shared/types';
import { parseAgentReply } from '@shared/fences';
import {
  BookOpenIcon,
  CheckIcon,
  CopyIcon,
  FileIcon,
  KeyboardIcon,
} from '@/components/icons';
import { countLines } from '@/lib/format';
import { CodeBlock } from '@/studio/CodeBlock';

type ReplyProps = {
  messageId: string;
  content: string;
  streaming: boolean;
  onPractice: (segment: CodeSegment) => void;
  onReference: (id: string, segment: CodeSegment) => void;
  onSave: (segment: CodeSegment) => void | Promise<void>;
  onSaveAll: (segments: CodeSegment[]) => void | Promise<void>;
};

function CodeCard(props: {
  referenceId: string;
  segment: CodeSegment;
  onPractice: (segment: CodeSegment) => void;
  onReference: (id: string, segment: CodeSegment) => void;
  onSave: (segment: CodeSegment) => void | Promise<void>;
}): ReactElement {
  const [copied, setCopied] = useState(false);
  const { segment } = props;

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(segment.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center gap-2 border-b border-line bg-panel px-2.5 py-1.5">
        <FileIcon size={13} className="flex-none text-muted" />
        <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-ink">
          {segment.path}
        </span>
        <span className="chip">{segment.language}</span>
        <button
          type="button"
          className="icon-btn h-6 w-6"
          title="Copy code"
          onClick={() => void copy()}
        >
          {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
        </button>
      </div>

      <div className="max-h-56 overflow-auto px-3 py-2.5 scroll-thin">
        <CodeBlock code={segment.code} language={segment.language} wrap />
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line bg-panel px-2.5 py-1.5">
        <span className="text-[10.5px] text-muted">{countLines(segment.code)} lines</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className="btn h-6 px-2 text-[11px]"
            onClick={() => props.onSave(segment)}
          >
            Save file
          </button>
          <button
            type="button"
            className="btn h-6 px-2 text-[11px]"
            title="Open in reference pane"
            onClick={() => props.onReference(props.referenceId, segment)}
          >
            <BookOpenIcon size={12} />
            Reference
          </button>
          <button
            type="button"
            className="btn btn-primary h-6 px-2 text-[11px]"
            onClick={() => props.onPractice(segment)}
          >
            <KeyboardIcon size={12} />
            Practice
          </button>
        </div>
      </div>
    </div>
  );
}

export function AgentReply(props: ReplyProps): ReactElement {
  const segments = useMemo(() => parseAgentReply(props.content), [props.content]);
  const codeSegments = useMemo(
    () => segments.filter((segment): segment is CodeSegment => segment.kind === 'code'),
    [segments],
  );
  const [savingAll, setSavingAll] = useState(false);
  const canSaveAll = codeSegments.length > 1 && !props.streaming;

  const saveAll = async (): Promise<void> => {
    if (savingAll) return;
    setSavingAll(true);
    try {
      await props.onSaveAll(codeSegments);
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="space-y-2.5">
      {segments.map((segment, index) =>
        segment.kind === 'text' ? (
          <p
            key={index}
            className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-soft"
          >
            {segment.text.trim()}
          </p>
        ) : (
          <CodeCard
            key={index}
            referenceId={`${props.messageId}:${index}`}
            segment={segment}
            onPractice={props.onPractice}
            onReference={props.onReference}
            onSave={props.onSave}
          />
        ),
      )}
      {canSaveAll ? (
        <div className="flex justify-end">
          <button
            type="button"
            className="btn h-6 px-2 text-[11px]"
            disabled={savingAll}
            onClick={() => void saveAll()}
          >
            {savingAll ? 'Saving files...' : `Save all ${codeSegments.length} files`}
          </button>
        </div>
      ) : null}
      {props.streaming ? <span className="typeshi-caret" aria-hidden="true" /> : null}
    </div>
  );
}
