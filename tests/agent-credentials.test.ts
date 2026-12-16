import assert from 'node:assert/strict';
import test from 'node:test';
import type { AgentConfig } from '../server/agent/agent-config.ts';
import { readAgentConfig } from '../server/agent/agent-config.ts';
import { resolveAgentConfig } from '../server/agent/credentials.ts';
import { HttpError } from '../server/http/json.ts';

const FALLBACK: AgentConfig = readAgentConfig({});

function httpStatus(error: unknown): number | null {
  return error instanceof HttpError ? error.status : null;
}

test('missing credentials keep the server fallback', () => {
  assert.equal(resolveAgentConfig(undefined, FALLBACK), FALLBACK);
  assert.equal(resolveAgentConfig(null, FALLBACK), FALLBACK);
});

test('request credentials build a live config and normalize the url', () => {
  const config = resolveAgentConfig(
    {
      provider: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1/',
      model: '  claude-sonnet-4-5  ',
      apiKey: '  sk-ant  ',
    },
    FALLBACK,
  );

  assert.equal(config.mode, 'live');
  assert.equal(config.provider, 'anthropic');
  assert.equal(config.baseUrl, 'https://api.anthropic.com/v1');
  assert.equal(config.model, 'claude-sonnet-4-5');
  assert.equal(config.apiKey, 'sk-ant');
});

test('openai compatible providers can run without a key', () => {
  const config = resolveAgentConfig(
    {
      provider: 'openai',
      baseUrl: 'http://127.0.0.1:11434/v1',
      model: 'qwen2.5-coder:7b',
      apiKey: '',
    },
    FALLBACK,
  );

  assert.equal(config.mode, 'live');
  assert.equal(config.apiKey, null);
  assert.equal(config.baseUrl, 'http://127.0.0.1:11434/v1');
});

test('an empty base url falls back to the provider default', () => {
  const config = resolveAgentConfig(
    { provider: 'gemini', baseUrl: '', model: 'gemini-2.5-flash', apiKey: 'key' },
    FALLBACK,
  );

  assert.equal(config.baseUrl, 'https://generativelanguage.googleapis.com/v1beta');
});

test('unknown providers are rejected', () => {
  assert.throws(
    () => resolveAgentConfig({ provider: 'magic', model: 'x', apiKey: 'y' }, FALLBACK),
    (error: unknown) => httpStatus(error) === 400,
  );
});

test('a missing model is rejected instead of guessed', () => {
  assert.throws(
    () => resolveAgentConfig({ provider: 'openai', model: '  ', apiKey: 'y' }, FALLBACK),
    (error: unknown) => httpStatus(error) === 400,
  );
});

test('non http urls are rejected', () => {
  assert.throws(
    () =>
      resolveAgentConfig(
        { provider: 'openai', baseUrl: 'file:///etc/passwd', model: 'x', apiKey: 'y' },
        FALLBACK,
      ),
    (error: unknown) => httpStatus(error) === 400,
  );
});
