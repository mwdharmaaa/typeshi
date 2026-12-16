import type { AgentPresetId } from './agent-presets.ts';

export const MODEL_SUGGESTIONS: Record<AgentPresetId, string[]> = {
  deepseek: ['deepseek-flash', 'deepseek-v4-pro'],
  openai: [
    'gpt-6.3-astra',
    'gpt-6.2-sol',
    'gpt-6.2-astra',
    'gpt-6.1-terra',
    'gpt-5.6',
    'gpt-5.4-mini',
  ],
  anthropic: [
    'claude-sonnet-5-5',
    'claude-opus-5-5',
    'claude-haiku-5-5',
    'claude-fable-5-2',
    'claude-opus-5',
  ],
  google: [
    'gemini-4-neon',
    'gemini-4-hydrogen',
    'gemini-4-carbon',
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
  ],
  openrouter: [
    'deepseek/deepseek-v4.1-flash-1214',
    'deepseek/deepseek-v4-pro-0813',
    'openai/gpt-6.3-astra',
    'anthropic/claude-sonnet-5.5',
    'google/gemini-4-neon',
    'x-ai/grok-4.7',
  ],
  groq: ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'],
  mistral: [
    'mistral-large-latest',
    'mistral-small-latest',
    'deepseek-v4-1-flash-1017',
    'zai-glm-5-4',
    'ministral-14b-latest',
  ],
  xai: [
    'grok-4.7',
    'grok-4.6',
    'grok-4.5',
    'grok-4.3',
    'grok-4.20-0309-reasoning',
  ],
  together: [
    'deepseek-ai/DeepSeek-V4.1-Flash-1214',
    'deepseek-ai/DeepSeek-V4.1-Flash-1017',
    'deepseek-ai/DeepSeek-V4.1-Flash',
    'moonshotai/Kimi-K3.1-Pro',
    'stepfun-ai/Step-5',
  ],
  ollama: ['deepseek-r1:8b', 'qwen2.5-coder:7b', 'llama3.2'],
  custom: [],
};
