import assert from 'node:assert/strict';
import test from 'node:test';
import { AGENT_PRESETS, findPresetId, presetById } from '../src/agent/agent-presets.ts';
import { MODEL_SUGGESTIONS } from '../src/agent/model-catalog.ts';
import {
  draftToCredentials,
  initialDraft,
  validateDraft,
} from '../src/agent/settings/agent-settings-state.ts';

test('deepseek preset uses the canonical api endpoint and current v4 models', () => {
  const preset = presetById('deepseek');

  assert.equal(preset.protocol, 'openai');
  assert.equal(preset.baseUrl, 'https://api.deepseek.com');
  assert.equal(preset.modelExample, 'deepseek-flash');
  assert.deepEqual(preset.modelSuggestions, ['deepseek-flash', 'deepseek-v4-pro']);
  assert.equal(preset.modelSuggestions.includes('deepseek-chat'), false);
  assert.equal(preset.modelSuggestions.includes('deepseek-reasoner'), false);
});

test('opencode-go preset routes DeepSeek V4.1 Flash through the Go gateway', () => {
  const preset = presetById('opencode-go');

  assert.equal(preset.label, 'OpenCode Go');
  assert.equal(preset.protocol, 'openai');
  assert.equal(preset.baseUrl, 'https://opencode.ai/zen/go/v1');
  assert.deepEqual(preset.modelSuggestions, ['deepseek-v4.1-flash']);
  assert.equal(preset.modelExample, 'deepseek-v4.1-flash');

  for (const baseUrl of [
    'https://opencode.ai/zen/go/v1',
    'https://opencode.ai/inference/go/openai/v1',
  ]) {
    assert.equal(
      findPresetId({
        provider: 'openai',
        baseUrl,
        model: 'deepseek-v4.1-flash',
        apiKey: 'oc_sk_test',
      }),
      'opencode-go',
    );
  }
});

test('deepseek is first and legacy v1 base url still resolves to its preset', () => {
  assert.equal(AGENT_PRESETS[0].id, 'deepseek');
  assert.equal(
    findPresetId({
      provider: 'openai',
      baseUrl: 'https://api.deepseek.com',
      model: 'deepseek-v4-pro',
      apiKey: 'sk-test',
    }),
    'deepseek',
  );
  assert.equal(
    findPresetId({
      provider: 'openai',
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-flash',
      apiKey: 'sk-test',
    }),
    'deepseek',
  );
});

test('every provider preset exposes verified model suggestions except custom', () => {
  for (const preset of AGENT_PRESETS) {
    assert.deepEqual(preset.modelSuggestions, MODEL_SUGGESTIONS[preset.id]);

    if (preset.id === 'custom') {
      assert.equal(preset.modelSuggestions.length, 0);
      continue;
    }

    assert.ok(preset.modelSuggestions.length > 0, `${preset.id} needs model choices`);
    assert.equal(preset.modelExample, preset.modelSuggestions[0]);
  }
});

test('proxy providers include deepseek model ids', () => {
  assert.ok(presetById('openrouter').modelSuggestions.includes('deepseek/deepseek-v4.1-flash-1214'));
  assert.ok(presetById('openrouter').modelSuggestions.includes('deepseek/deepseek-v4-pro-0813'));
  assert.ok(
    presetById('together').modelSuggestions.includes('deepseek-ai/DeepSeek-V4.1-Flash-1214'),
  );
  assert.ok(presetById('mistral').modelSuggestions.includes('deepseek-v4-1-flash-1017'));
  assert.ok(presetById('ollama').modelSuggestions.includes('deepseek-r1:8b'));
});

test('fresh agent settings draft defaults to DeepSeek with deepseek-flash', () => {
  const draft = initialDraft(null);

  assert.deepEqual(draft, {
    presetId: 'deepseek',
    model: 'deepseek-flash',
    baseUrl: 'https://api.deepseek.com',
    apiKey: '',
  });
  assert.equal(validateDraft({ ...draft, apiKey: 'sk-test' }), null);
  assert.deepEqual(draftToCredentials({ ...draft, apiKey: '  sk-test  ' }), {
    provider: 'openai',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    apiKey: 'sk-test',
  });
});

test('saved legacy DeepSeek credentials reopen on the DeepSeek preset', () => {
  const draft = initialDraft({
    provider: 'openai',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-v4-pro',
    apiKey: 'sk-saved',
  });

  assert.equal(draft.presetId, 'deepseek');
  assert.equal(draft.model, 'deepseek-v4-pro');
  assert.equal(draft.apiKey, 'sk-saved');
});
