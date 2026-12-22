import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from 'react';
import { useEffect, useMemo, useRef } from 'react';
import type { RunDiagnostic } from '@shared/run-location';
import type { EditorReveal } from './editor-reveal';

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  onRun: () => void;
  diagnostics: RunDiagnostic[];
  reveal: EditorReveal | null;
};

export function CodeEditor(props: Props): ReactElement {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineCount = useMemo(() => props.value.split('\n').length, [props.value]);
  const diagnosticsByLine = useMemo(() => {
    const map = new Map<number, RunDiagnostic[]>();
    for (const diagnostic of props.diagnostics) {
      const list = map.get(diagnostic.line) ?? [];
      list.push(diagnostic);
      map.set(diagnostic.line, list);
    }
    return map;
  }, [props.diagnostics]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.max(textarea.scrollHeight, 320)}px`;
  }, [props.value]);

  useEffect(() => {
    const reveal = props.reveal;
    const textarea = textareaRef.current;
    if (!reveal || !textarea) return;

    const lines = props.value.split('\n');
    const lineIndex = Math.min(Math.max(reveal.line - 1, 0), lines.length - 1);
    let offset = 0;
    for (let index = 0; index < lineIndex; index += 1) offset += lines[index].length + 1;
    const lineLength = lines[lineIndex]?.length ?? 0;
    const columnOffset = reveal.column
      ? Math.min(Math.max(reveal.column - 1, 0), lineLength)
      : 0;
    const position = offset + columnOffset;

    textarea.focus({ preventScroll: true });
    textarea.setSelectionRange(position, position);

    const scroller = textarea.closest('[data-editor-scroll]') as HTMLElement | null;
    if (scroller) {
      const lineTop = 16 + lineIndex * 22;
      scroller.scrollTop = Math.max(0, lineTop - scroller.clientHeight / 2 + 11);
    }
  }, [props.reveal, props.value]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>): void => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      props.onSave();
      return;
    }

    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      props.onRun();
      return;
    }

    if (event.key !== 'Tab') return;
    event.preventDefault();
    const textarea = event.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    props.onChange(`${props.value.slice(0, start)}  ${props.value.slice(end)}`);
    window.requestAnimationFrame(() => {
      textarea.selectionStart = start + 2;
      textarea.selectionEnd = start + 2;
    });
  };

  return (
    <div className="flex min-h-full items-stretch">
      <div
        aria-hidden="true"
        className="flex flex-none select-none flex-col items-end border-r border-line px-3 py-4 font-mono text-[11px] leading-[22px] text-gutter"
      >
        {Array.from({ length: lineCount }, (_, index) => {
          const line = index + 1;
          const diagnostic = diagnosticsByLine.get(line)?.[0];
          return (
            <div
              key={line}
              title={diagnostic?.message}
              data-diagnostic={diagnostic ? 'true' : undefined}
              className={`flex h-[22px] items-center justify-end gap-1 leading-[22px] ${
                diagnostic ? 'font-semibold text-danger' : ''
              }`}
            >
              {diagnostic ? <span className="h-1.5 w-1.5 rounded-full bg-danger" /> : null}
              <span>{line}</span>
            </div>
          );
        })}
      </div>
      <div className="relative min-w-0 flex-1">
        {diagnosticsByLine.size > 0 ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from(diagnosticsByLine.keys()).map((line) => (
              <div
                key={line}
                className="absolute left-0 right-0 border-l-2 border-danger bg-danger/10"
                style={{ top: 16 + (line - 1) * 22, height: 22 }}
              />
            ))}
          </div>
        ) : null}
        <textarea
          ref={textareaRef}
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Code editor"
          data-testid="code-editor"
          spellCheck={false}
          wrap="off"
          className="code-editor-input relative z-10 block min-h-[320px] min-w-0 w-full flex-1 resize-none overflow-x-auto overflow-y-hidden whitespace-pre bg-transparent px-4 py-4 font-mono text-[13px] leading-[22px] text-ink outline-none scroll-thin"
        />
      </div>
    </div>
  );
}
