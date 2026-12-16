import type { ReactElement } from 'react';

type Props = {
  value: string;
  placeholder: string;
  suggestions: string[];
  onChange: (value: string) => void;
};

const LABEL_CLASS = 'mb-1.5 block text-[11px] font-medium text-soft';

export function ModelField({ value, placeholder, suggestions, onChange }: Props): ReactElement {
  return (
    <div>
      <label className={LABEL_CLASS} htmlFor="agent-model">
        Model
      </label>
      <input
        id="agent-model"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field h-9 w-full font-mono !text-[12px]"
        spellCheck={false}
        autoComplete="off"
      />
      {suggestions.length > 0 ? (
        <div role="group" aria-label="Model suggestions" className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((model) => {
            const active = value === model;

            return (
              <button
                key={model}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(model)}
                className={`max-w-full rounded-md border px-2 py-1 text-left font-mono text-[10.5px] leading-snug break-all transition-colors ${
                  active
                    ? 'border-line-strong bg-chip-strong text-ink'
                    : 'border-line bg-surface text-soft hover:border-line-strong hover:text-ink'
                }`}
              >
                {model}
              </button>
            );
          })}
        </div>
      ) : null}
      <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
        Pick a preset model or type any model id your provider serves.
      </p>
    </div>
  );
}
