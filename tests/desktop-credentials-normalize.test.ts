import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeStoredCredentials } from '../shared/credentials.ts';

test('stored credentials normalize whitespace and keep the API key intact', () => {
  const normalized = normalizeStoredCredentials({
    provider: 'openai',
    baseUrl: '  https://api.deepseek.com  ',
    model: '  deepseek-v4-pro ',
    apiKey: ' sk-keep ',
  });

  assert.deepEqual(normalized, {
    provider: 'openai',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-v4-pro',
    apiKey: ' sk-keep ',
  });
});

test('stored credentials reject unknown providers, missing fields, and oversized values', () => {
  const base = {
    provider: 'openai',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    apiKey: 'sk-test',
  };

  assert.equal(normalizeStoredCredentials(null), null);
  assert.equal(normalizeStoredCredentials({ ...base, provider: 'unknown' }), null);
  assert.equal(normalizeStoredCredentials({ ...base, apiKey: undefined }), null);
  assert.equal(normalizeStoredCredentials({ ...base, apiKey: 42 }), null);
  assert.equal(normalizeStoredCredentials({ ...base, model: '   ' }), null);
  assert.equal(normalizeStoredCredentials({ ...base, baseUrl: '' }), null);
  assert.equal(normalizeStoredCredentials({ ...base, apiKey: 'x'.repeat(513) }), null);
  assert.equal(normalizeStoredCredentials({ ...base, model: 'm'.repeat(201) }), null);
  assert.equal(normalizeStoredCredentials({ ...base, baseUrl: `https://${'a'.repeat(500)}` }), null);
  assert.equal(normalizeStoredCredentials({ ...base, apiKey: 'x'.repeat(512) })?.apiKey.length, 512);
});
