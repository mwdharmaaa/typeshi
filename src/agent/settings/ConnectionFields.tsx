import type { ReactElement } from 'react';
import { ChevronIcon } from '@/components/icons';
import type { AgentPresetId } from '../agent-presets';
import { AGENT_PRESETS, presetById } from '../agent-presets';
import type { SettingsDraft } from './agent-settings-state';
import { ModelField } from './ModelField';

type Props = {
  draft: SettingsDraft;
  onChange: (draft: SettingsDraft) => void;
};

const LABEL_CLASS = 'mb-1.5 block text-[11px] font-medium text-soft';

export function ConnectionFields({ draft, onChange }: Props): ReactElement {
  const preset = presetById(draft.presetId);

  const changePreset = (presetId: AgentPresetId): void => {
    if (presetId === draft.presetId) return;
    const next = presetById(presetId);
    onChange({
      presetId,
      model: next.modelSuggestions[0] ?? '',
      baseUrl: next.baseUrl,
      apiKey: '',
    });
  };

  return (
    <>
      <div>
        <label className={LABEL_CLASS} htmlFor="agent-provider">
          Provider
        </label>
        <div className="relative">
          <select
            id="agent-provider"
            value={draft.presetId}
            onChange={(event) => changePreset(event.target.value as AgentPresetId)}
            className="field h-9 w-full appearance-none pr-9"
          >
            {AGENT_PRESETS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <ChevronIcon
            open
            size={13}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
          />
        </div>
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">{preset.hint}</p>
      </div>

      <ModelField
        value={draft.model}
        placeholder={preset.modelExample}
        suggestions={preset.modelSuggestions}
        onChange={(model) => onChange({ ...draft, model })}
      />

      <div>
        <label className={LABEL_CLASS} htmlFor="agent-base-url">
          Base URL
        </label>
        <input
          id="agent-base-url"
          value={draft.baseUrl}
          onChange={(event) => onChange({ ...draft, baseUrl: event.target.value })}
          placeholder={preset.baseUrl}
          className="field h-9 w-full font-mono !text-[12px]"
          spellCheck={false}
          autoComplete="off"
        />
      </div>
    </>
  );
}
