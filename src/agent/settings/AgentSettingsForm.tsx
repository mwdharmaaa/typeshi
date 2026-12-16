import type { FormEvent, ReactElement } from 'react';
import { useState } from 'react';
import type { AgentCredentials } from '@shared/types';
import { presetById } from '../agent-presets';
import { ConnectionFields } from './ConnectionFields';
import { KeyField } from './KeyField';
import {
  draftToCredentials,
  initialDraft,
  validateDraft,
} from './agent-settings-state';

type Props = {
  credentials: AgentCredentials | null;
  onSave: (credentials: AgentCredentials) => void | Promise<void>;
  onClear: () => void | Promise<void>;
};

export function AgentSettingsForm({ credentials, onSave, onClear }: Props): ReactElement {
  const [draft, setDraft] = useState(() => initialDraft(credentials));
  const [error, setError] = useState<string | null>(null);
  const preset = presetById(draft.presetId);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const failure = validateDraft(draft);

    if (failure) {
      setError(failure);
      return;
    }

    void onSave(draftToCredentials(draft));
  };

  return (
    <form onSubmit={submit} className="space-y-4 p-4">
      <ConnectionFields
        draft={draft}
        onChange={(next) => {
          setDraft(next);
          setError(null);
        }}
      />

      <KeyField
        value={draft.apiKey}
        optional={Boolean(preset.keyOptional)}
        onChange={(apiKey) => {
          setDraft((current) => ({ ...current, apiKey }));
          setError(null);
        }}
      />

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-danger-line bg-danger-surface px-2.5 py-2 text-[11.5px] leading-relaxed text-danger"
        >
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
        <button
          type="button"
          className="btn btn-ghost px-2 text-muted"
          onClick={() => void onClear()}
          disabled={!credentials}
        >
          Clear saved key
        </button>
        <button type="submit" className="btn btn-primary">
          Save agent
        </button>
      </div>
    </form>
  );
}
