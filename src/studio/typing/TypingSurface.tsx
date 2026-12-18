import type { ReactElement } from 'react';
import { useEffect, useMemo, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { buildCodeLines, codeClass } from '@/studio/code-lines';
import type { TypingState } from './typing-engine';

type Props = {
  code: string;
  language: string;
  state: TypingState;
  onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
  onPaste: () => void;
};

function errorGlyph(char: string): string {
  if (char === '\n') return '↵';
  if (char === '\t') return '⇥';
  return char;
}

export function TypingSurface(props: Props): ReactElement {
  const lines = useMemo(
    () => buildCodeLines(props.code, props.language),
    [props.code, props.language],
  );
  const surfaceRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);
  const cursor = props.state.cursor;

  const activeLineIndex = lines.findIndex(
    (line) => cursor >= line.offset && cursor <= line.offset + line.chars.length,
  );
  const lastTypedIndex = cursor - 1;
  const cursorError =
    lastTypedIndex >= 0 &&
    props.state.typed[lastTypedIndex] !== props.state.target[lastTypedIndex];

  useEffect(() => {
    surfaceRef.current?.focus();
  }, []);

  useEffect(() => {
    activeLineRef.current?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  return (
    <div
      ref={surfaceRef}
      className="typing-surface code-text relative h-full overflow-auto bg-canvas px-4 py-4 outline-none scroll-thin"
      data-error={cursorError}
      data-testid="typing-surface"
      role="textbox"
      aria-label="Typing practice surface"
      aria-multiline="true"
      tabIndex={0}
      spellCheck={false}
      onKeyDown={props.onKeyDown}
      onPaste={(event) => {
        event.preventDefault();
        props.onPaste();
      }}
      onDrop={(event) => event.preventDefault()}
      onClick={() => surfaceRef.current?.focus()}
    >
      {lines.map((line) => {
        const isActiveLine = line.number - 1 === activeLineIndex;
        const lineEnd = line.offset + line.chars.length;

        return (
          <div
            key={line.number}
            ref={isActiveLine ? activeLineRef : undefined}
            className="typing-line"
          >
            <span className={`typing-gutter ${isActiveLine ? 'text-ink' : ''}`}>{line.number}</span>
            <span className="typing-line-body">
              {line.chars.map((item, index) => {
                const position = line.offset + index;
                const done = position < cursor;
                const caret = position === cursor;
                const typedChar = done ? (props.state.typed[position] ?? item.char) : item.char;
                const wrong = done && typedChar !== item.char;

                return (
                  <span
                    key={index}
                    className={`typing-char ${codeClass(item.type)} ${
                      done ? 'is-done' : 'is-pending'
                    } ${wrong ? 'is-error' : ''} ${caret ? 'typing-caret' : ''}`}
                  >
                    {wrong ? errorGlyph(typedChar) : typedChar}
                  </span>
                );
              })}

              {cursor === lineEnd ? (
                <span className="typing-caret caret-eol" aria-hidden="true" />
              ) : null}

              {line.chars.length === 0 && cursor !== lineEnd ? '\u00a0' : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}
