import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { CredentialStore } from '../electron/lib/credentials-store.ts';
import type { CredentialCipher } from '../electron/lib/credentials-store.ts';

const SAMPLE = {
  provider: 'openai' as const,
  baseUrl: 'https://api.deepseek.com',
  model: 'deepseek-flash',
  apiKey: 'sk-typeshi-secret',
};

function tempFile(name = 'agent-credentials.json'): Promise<string> {
  return mkdtemp(path.join(tmpdir(), 'typeshi-vault-')).then((dir) => path.join(dir, name));
}

const encryptedCipher: CredentialCipher = {
  isAvailable: () => true,
  encrypt: (plainText) => Buffer.from(`vault:${plainText}`, 'utf8'),
  decrypt: (payload) => {
    const text = payload.toString('utf8');
    if (!text.startsWith('vault:')) throw new Error('bad ciphertext');
    return text.slice('vault:'.length);
  },
};

const plainCipher: CredentialCipher = {
  isAvailable: () => false,
  encrypt: () => {
    throw new Error('encryption unavailable');
  },
  decrypt: () => {
    throw new Error('encryption unavailable');
  },
};

test('missing vault file loads as null', async () => {
  const store = new CredentialStore(await tempFile(), encryptedCipher);
  assert.equal(await store.load(), null);
});

test('save encrypts the payload with private file permissions and round trips', async () => {
  const filePath = await tempFile();
  const store = new CredentialStore(filePath, encryptedCipher);

  await store.save({ ...SAMPLE, model: '  deepseek-v4-pro  ', baseUrl: 'https://api.deepseek.com ' });
  const raw = await readFile(filePath, 'utf8');
  const parsed = JSON.parse(raw) as { version: number; encrypted: boolean; payload: string };
  const info = await stat(filePath);

  assert.equal(parsed.version, 1);
  assert.equal(parsed.encrypted, true);
  assert.ok(!raw.includes('sk-typeshi-secret'));
  assert.equal(info.mode & 0o777, 0o600);
  assert.deepEqual(await store.load(), {
    ...SAMPLE,
    model: 'deepseek-v4-pro',
    baseUrl: 'https://api.deepseek.com',
  });
});

test('unavailable OS encryption stores validated plaintext with a warning flag', async () => {
  const filePath = await tempFile();
  const store = new CredentialStore(filePath, plainCipher);

  await store.save(SAMPLE);
  const parsed = JSON.parse(await readFile(filePath, 'utf8')) as {
    encrypted: boolean;
    payload: { apiKey: string };
  };

  assert.equal(parsed.encrypted, false);
  assert.equal(parsed.payload.apiKey, 'sk-typeshi-secret');
  assert.deepEqual(await store.load(), SAMPLE);
});

test('corrupt, unsupported, and undecryptable vault files fail loudly', async () => {
  const filePath = await tempFile();
  const store = new CredentialStore(filePath, encryptedCipher);

  await writeFile(filePath, '{not json', 'utf8');
  await assert.rejects(store.load(), /not valid JSON/);

  await writeFile(filePath, JSON.stringify({ version: 2, encrypted: false, payload: SAMPLE }), 'utf8');
  await assert.rejects(store.load(), /unsupported version/);

  await writeFile(
    filePath,
    JSON.stringify({ version: 1, encrypted: true, payload: Buffer.from('broken').toString('base64') }),
    'utf8',
  );
  await assert.rejects(store.load(), /Could not decrypt/);

  await writeFile(
    filePath,
    JSON.stringify({ version: 1, encrypted: false, payload: { provider: 'openai' } }),
    'utf8',
  );
  await assert.rejects(store.load(), /incomplete/);
});

test('save rejects incomplete credentials and clear removes the vault', async () => {
  const filePath = await tempFile();
  const store = new CredentialStore(filePath, encryptedCipher);

  await assert.rejects(store.save({ ...SAMPLE, model: '   ' }), /incomplete/);
  await assert.rejects(store.save({ ...SAMPLE, apiKey: 'x'.repeat(600) }), /incomplete/);

  await store.save(SAMPLE);
  await store.clear();
  assert.equal(await store.load(), null);
  await store.clear();
});
