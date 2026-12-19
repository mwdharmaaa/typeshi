import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from 'react';
import { useEffect, useMemo, useRef } from 'react';

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  onRun: () => void;
};

export function CodeEditor(props: Props): ReactElement {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineCount = useMemo(() => props.value.split('\n').length, [props.value]);
  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, index) => index + 1).join('\n'),
    [lineCount],
  );

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.max(textarea.scrollHeight, 320)}px`;
  }, [props.value]);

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
      <pre
        aria-hidden="true"
        className="flex-none select-none border-r border-line px-3 py-4 text-right font-mono text-[11px] leading-[22px] text-gutter"
      >
        {lineNumbers}
      </pre>
      <textarea
        ref={textareaRef}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        aria-label="Code editor"
        data-testid="code-editor"
        spellCheck={false}
        wrap="off"
        className="code-editor-input block min-h-[320px] min-w-0 flex-1 resize-none overflow-x-auto overflow-y-hidden whitespace-pre bg-transparent px-4 py-4 font-mono text-[13px] leading-[22px] text-ink outline-none scroll-thin"
      />
    </div>
  );
}
