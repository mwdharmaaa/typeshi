import type { ReactElement } from 'react';
import { useMemo } from 'react';
import { buildCodeLines, codeClass } from './code-lines';

type Props = {
  code: string;
  language: string;
  showLineNumbers?: boolean;
  wrap?: boolean;
  className?: string;
};

export function CodeBlock(props: Props): ReactElement {
  const lines = useMemo(
    () => buildCodeLines(props.code, props.language),
    [props.code, props.language],
  );

  return (
    <div className={`code-text ${props.className ?? ''}`}>
      {lines.map((line) => (
        <div key={line.number} className="flex min-h-[22px]">
          {props.showLineNumbers === false ? null : (
            <span className="w-10 flex-none select-none pr-3 text-right text-[11px] leading-[22px] text-[#c6c6cd]">
              {line.number}
            </span>
          )}
          <span
            className={`leading-[22px] ${
              props.wrap
                ? 'min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]'
                : 'whitespace-pre'
            }`}
          >
            {line.chars.length === 0
              ? '\u00a0'
              : line.chars.map((item, index) => (
                  <span key={index} className={codeClass(item.type)}>
                    {item.char}
                  </span>
                ))}
          </span>
        </div>
      ))}
    </div>
  );
}
