import type { AgentCredentials, AgentProvider, AgentStatus } from '@shared/types';

export type AgentPresetId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'openrouter'
  | 'groq'
  | 'deepseek'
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
  modelExample: string;
  modelSuggestions: string[];
  keyOptional?: boolean;
  hint: string;
};

export const AGENT_PRESETS: AgentPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    modelExample: 'gpt-4o-mini',
    modelSuggestions: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
    hint: 'OpenAI Chat Completions API with streaming.',
  },
  {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    modelExample: 'claude-sonnet-4-5',
    modelSuggestions: ['claude-sonnet-4-5', 'claude-haiku-4-5', 'claude-opus-4-1'],
    hint: 'Anthropic Messages API with native streaming.',
  },
  {
    id: 'google',
    label: 'Google Gemini',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    modelExample: 'gemini-2.5-flash',
    modelSuggestions: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    hint: 'Gemini streamGenerateContent endpoint.',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    protocol: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    modelExample: 'openai/gpt-4o-mini',
    modelSuggestions: [
      'openai/gpt-4o-mini',
      'anthropic/claude-sonnet-4.5',
      'google/gemini-2.5-flash',
    ],
    hint: 'One key for hundreds of hosted models.',
  },
  {
    id: 'groq',
    label: 'Groq',
    protocol: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    modelExample: 'llama-3.3-70b-versatile',
    modelSuggestions: ['llama-3.3-70b-versatile'],
    hint: 'Fast OpenAI-compatible inference.',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    protocol: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    modelExample: 'deepseek-chat',
    modelSuggestions: ['deepseek-chat', 'deepseek-reasoner'],
    hint: 'DeepSeek OpenAI-compatible API.',
  },
  {
    id: 'mistral',
    label: 'Mistral',
    protocol: 'openai',
    baseUrl: 'https://api.mistral.ai/v1',
    modelExample: 'mistral-small-latest',
    modelSuggestions: ['mistral-small-latest', 'codestral-latest'],
    hint: 'Mistral La Plateforme API.',
  },
  {
    id: 'xai',
    label: 'xAI (Grok)',
    protocol: 'openai',
    baseUrl: 'https://api.x.ai/v1',
    modelExample: 'grok-3-mini',
    modelSuggestions: ['grok-3-mini', 'grok-3'],
    hint: 'xAI OpenAI-compatible API.',
  },
  {
    id: 'together',
    label: 'Together AI',
    protocol: 'openai',
    baseUrl: 'https://api.together.xyz/v1',
    modelExample: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    modelSuggestions: ['meta-llama/Llama-3.3-70B-Instruct-Turbo'],
    hint: 'Open models hosted by Together.',
  },
  {
    id: 'ollama',
    label: 'Ollama (local)',
    protocol: 'openai',
    baseUrl: 'http://127.0.0.1:11434/v1',
    modelExample: 'qwen2.5-coder:7b',
    modelSuggestions: ['qwen2.5-coder:7b', 'llama3.2', 'deepseek-coder-v2'],
    keyOptional: true,
    hint: 'Local models through the Ollama OpenAI endpoint.',
  },
  {
    id: 'custom',
    label: 'Custom OpenAI-compatible',
    protocol: 'openai',
    baseUrl: 'http://127.0.0.1:8000/v1',
    modelExample: 'your-model-id',
    modelSuggestions: [],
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
    (preset) => preset.protocol === credentials.provider && preset.baseUrl === normalized,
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
