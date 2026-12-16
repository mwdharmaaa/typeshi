import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AgentConfigError,
  readAgentConfig,
  toAgentStatus,
} from '../server/agent/agent-config.ts';

test('missing credentials fall back to demo mode', () => {
  const config = readAgentConfig({});

  assert.equal(config.mode, 'demo');
  assert.equal(config.apiKey, null);
  assert.equal(config.model, null);
  assert.deepEqual(toAgentStatus(config), {
    mode: 'demo',
    model: null,
    provider: 'offline demo',
  });
});

test('a key and model enable live mode with the default endpoint', () => {
  const config = readAgentConfig({ AGENT_API_KEY: 'sk-test', AGENT_MODEL: 'tiny-coder' });

  assert.equal(config.mode, 'live');
  assert.equal(config.baseUrl, 'https://api.openai.com/v1');
  assert.equal(config.model, 'tiny-coder');
  assert.equal(toAgentStatus(config).provider, 'api.openai.com');
  assert.equal(toAgentStatus(config).model, 'tiny-coder');
});

test('the base url is trimmed and exposed as the provider host', () => {
  const config = readAgentConfig({
    AGENT_API_KEY: 'sk-test',
    AGENT_MODEL: 'local-coder',
    AGENT_BASE_URL: 'http://127.0.0.1:11434/v1/',
  });

  assert.equal(config.baseUrl, 'http://127.0.0.1:11434/v1');
  assert.equal(toAgentStatus(config).provider, '127.0.0.1:11434');
});

test('the provider switches the default endpoint', () => {
  const config = readAgentConfig({
    AGENT_PROVIDER: 'anthropic',
    AGENT_API_KEY: 'sk-ant',
    AGENT_MODEL: 'claude-sonnet-4-5',
  });

  assert.equal(config.provider, 'anthropic');
  assert.equal(config.baseUrl, 'https://api.anthropic.com/v1');
  assert.equal(toAgentStatus(config).provider, 'api.anthropic.com');
});

test('an unknown provider fails fast', () => {
  assert.throws(
    () => readAgentConfig({ AGENT_PROVIDER: 'magic', AGENT_API_KEY: 'sk' }),
    AgentConfigError,
  );
});

test('a key without a model fails fast instead of guessing a model', () => {
  assert.throws(
    () => readAgentConfig({ AGENT_API_KEY: 'sk-test' }),
    (error: unknown) =>
      error instanceof AgentConfigError && error.message.includes('AGENT_MODEL'),
  );
});
