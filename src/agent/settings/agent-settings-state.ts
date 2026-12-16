import type { AgentCredentials } from '@shared/types';
import type { AgentPresetId } from '../agent-presets.ts';
import { findPresetId, presetById } from '../agent-presets.ts';

export type SettingsDraft = {
  presetId: AgentPresetId;
  model: string;
  baseUrl: string;
  apiKey: string;
};

export function initialDraft(credentials: AgentCredentials | null): SettingsDraft {
  if (!credentials) {
    const preset = presetById('deepseek');
    return {
      presetId: preset.id,
      model: preset.modelSuggestions[0] ?? '',
      baseUrl: preset.baseUrl,
      apiKey: '',
    };
  }

  return {
    presetId: findPresetId(credentials),
    model: credentials.model,
    baseUrl: credentials.baseUrl,
    apiKey: credentials.apiKey,
  };
}

function hasHttpProtocol(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateDraft(draft: SettingsDraft): string | null {
  const preset = presetById(draft.presetId);

  if (!draft.model.trim()) {
    return 'Enter the model id your provider serves.';
  }

  if (!hasHttpProtocol(draft.baseUrl.trim())) {
    return 'Base URL must start with http:// or https://.';
  }

  if (!draft.apiKey.trim() && !preset.keyOptional) {
    return `${preset.label} needs an API key.`;
  }

  return null;
}

export function draftToCredentials(draft: SettingsDraft): AgentCredentials {
  const preset = presetById(draft.presetId);

  return {
    provider: preset.protocol,
    baseUrl: draft.baseUrl.trim().replace(/\/+$/, ''),
    model: draft.model.trim(),
    apiKey: draft.apiKey.trim(),
  };
}
