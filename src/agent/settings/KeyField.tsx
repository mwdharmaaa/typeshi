import type { ReactElement } from 'react';
import { useState } from 'react';
import { EyeIcon, EyeOffIcon } from '@/components/icons';

type Props = {
  value: string;
  optional: boolean;
  onChange: (value: string) => void;
};

export function KeyField({ value, optional, onChange }: Props): ReactElement {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-medium text-soft" htmlFor="agent-api-key">
        API key
      </label>
      <div className="relative">
        <input
          id="agent-api-key"
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={optional ? 'Optional for this provider' : 'Paste your key'}
          className="field h-9 w-full pr-10 font-mono !text-[12px]"
          spellCheck={false}
          autoComplete="off"
        />
        <button
          type="button"
          className="icon-btn absolute right-1.5 top-1/2 h-7 w-7 -translate-y-1/2"
          title={visible ? 'Hide API key' : 'Show API key'}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}
        </button>
      </div>
      <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
        Stored in this browser and sent only to your local server with each prompt.
        {optional ? ' This provider also accepts an empty key.' : ''}
      </p>
    </div>
  );
}
