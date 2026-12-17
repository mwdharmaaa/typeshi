import type { AgentCredentials, AgentProvider, AgentStatus } from '@shared/types';
import { MODEL_SUGGESTIONS } from './model-catalog.ts';

export type AgentPresetId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'openrouter'
  | 'groq'
  | 'deepseek'
  | 'opencode-go'
  | 'mistral'
  | 'xai'
  | 'together'
  | 'ollama'
  | 'custom';

export type AgentPreset = {
  id: AgentPresetId;
  label: string;
  protocol: AgentProvider;
  baseUrl: string;
  baseUrlAliases?: string[];
  modelExample: string;
  modelSuggestions: string[];
  keyOptional?: boolean;
  hint: string;
};

export const AGENT_PRESETS: AgentPreset[] = [
  {
    id: 'deepseek',
    label: 'DeepSeek',
    protocol: 'openai',
    baseUrl: 'https://api.deepseek.com',
    baseUrlAliases: ['https://api.deepseek.com/v1'],
    modelExample: MODEL_SUGGESTIONS.deepseek[0],
    modelSuggestions: MODEL_SUGGESTIONS.deepseek,
    hint: 'DeepSeek V4.1 Flash and V4 Pro via the OpenAI-compatible API.',
  },
  {
    id: 'opencode-go',
    label: 'OpenCode Go',
    protocol: 'openai',
    baseUrl: 'https://opencode.ai/zen/go/v1',
    baseUrlAliases: ['https://opencode.ai/inference/go/openai/v1'],
    modelExample: MODEL_SUGGESTIONS['opencode-go'][0],
    modelSuggestions: MODEL_SUGGESTIONS['opencode-go'],
    hint: 'OpenCode Go subscription gateway for DeepSeek V4.1 Flash 1214.',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    modelExample: MODEL_SUGGESTIONS.openai[0],
    modelSuggestions: MODEL_SUGGESTIONS.openai,
    hint: 'OpenAI Chat Completions API with streaming.',
  },
  {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    modelExample: MODEL_SUGGESTIONS.anthropic[0],
    modelSuggestions: MODEL_SUGGESTIONS.anthropic,
    hint: 'Anthropic Messages API with native streaming.',
  },
  {
    id: 'google',
    label: 'Google Gemini',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    modelExample: MODEL_SUGGESTIONS.google[0],
    modelSuggestions: MODEL_SUGGESTIONS.google,
    hint: 'Gemini streamGenerateContent endpoint.',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    protocol: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    modelExample: MODEL_SUGGESTIONS.openrouter[0],
    modelSuggestions: MODEL_SUGGESTIONS.openrouter,
    hint: 'One key for hosted frontier and DeepSeek models.',
  },
  {
    id: 'groq',
    label: 'Groq',
    protocol: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    modelExample: MODEL_SUGGESTIONS.groq[0],
    modelSuggestions: MODEL_SUGGESTIONS.groq,
    hint: 'Fast OpenAI-compatible inference.',
  },
  {
    id: 'mistral',
    label: 'Mistral',
    protocol: 'openai',
    baseUrl: 'https://api.mistral.ai/v1',
    modelExample: MODEL_SUGGESTIONS.mistral[0],
    modelSuggestions: MODEL_SUGGESTIONS.mistral,
    hint: 'Mistral La Plateforme API.',
  },
  {
    id: 'xai',
    label: 'xAI (Grok)',
    protocol: 'openai',
    baseUrl: 'https://api.x.ai/v1',
    modelExample: MODEL_SUGGESTIONS.xai[0],
    modelSuggestions: MODEL_SUGGESTIONS.xai,
    hint: 'xAI OpenAI-compatible API.',
  },
  {
    id: 'together',
    label: 'Together AI',
    protocol: 'openai',
    baseUrl: 'https://api.together.xyz/v1',
    modelExample: MODEL_SUGGESTIONS.together[0],
    modelSuggestions: MODEL_SUGGESTIONS.together,
    hint: 'Open models hosted by Together, including DeepSeek.',
  },
  {
    id: 'ollama',
    label: 'Ollama (local)',
    protocol: 'openai',
    baseUrl: 'http://127.0.0.1:11434/v1',
    modelExample: MODEL_SUGGESTIONS.ollama[0],
    modelSuggestions: MODEL_SUGGESTIONS.ollama,
    keyOptional: true,
    hint: 'Local models through the Ollama OpenAI endpoint.',
  },
  {
    id: 'custom',
    label: 'Custom OpenAI-compatible',
    protocol: 'openai',
    baseUrl: 'http://127.0.0.1:8000/v1',
    modelExample: 'your-model-id',
    modelSuggestions: MODEL_SUGGESTIONS.custom,
    keyOptional: true,
    hint: 'Any server exposing POST /chat/completions with streaming.',
  },
];

export function presetById(id: AgentPresetId): AgentPreset {
  return AGENT_PRESETS.find((preset) => preset.id === id) ?? AGENT_PRESETS[AGENT_PRESETS.length - 1];
}

export function findPresetId(credentials: AgentCredentials): AgentPresetId {
  const normalized = credentials.baseUrl.trim().replace(/\/+$/, '');
  const exact = AGENT_PRESETS.find(
    (preset) =>
      preset.protocol === credentials.provider &&
      (preset.baseUrl === normalized || (preset.baseUrlAliases ?? []).includes(normalized)),
  );

  if (exact) return exact.id;
  if (credentials.provider === 'anthropic') return 'anthropic';
  if (credentials.provider === 'gemini') return 'google';
  return 'custom';
}

export function statusFromCredentials(credentials: AgentCredentials | null): AgentStatus | null {
  if (!credentials) return null;

  let provider = 'custom provider';
  try {
    provider = new URL(credentials.baseUrl).host;
  } catch {
    provider = 'custom provider';
  }

  return {
    mode: 'live',
    model: credentials.model,
    provider,
  };
}
