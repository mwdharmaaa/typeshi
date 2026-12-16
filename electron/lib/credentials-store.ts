import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { normalizeStoredCredentials } from '../../shared/credentials.ts';
import type { AgentCredentials } from '../../shared/types.ts';

export type CredentialCipher = {
  isAvailable: () => boolean;
  encrypt: (plainText: string) => Buffer;
  decrypt: (payload: Buffer) => string;
};

type StoredCredentials =
  | { version: 1; encrypted: true; payload: string }
  | { version: 1; encrypted: false; payload: AgentCredentials };

export class CredentialStore {
  private readonly filePath: string;
  private readonly cipher: CredentialCipher;

  constructor(filePath: string, cipher: CredentialCipher) {
    this.filePath = filePath;
    this.cipher = cipher;
  }

  async load(): Promise<AgentCredentials | null> {
    let raw: string;

    try {
      raw = await readFile(this.filePath, 'utf8');
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null;
      throw error;
    }

    let parsed: StoredCredentials;
    try {
      parsed = JSON.parse(raw) as StoredCredentials;
    } catch {
      throw new Error('Saved credentials file is not valid JSON');
    }

    if (parsed.version !== 1) {
      throw new Error('Saved credentials file uses an unsupported version');
    }

    let value: unknown;

    if (parsed.encrypted) {
      if (typeof parsed.payload !== 'string') {
        throw new Error('Saved credentials payload is invalid');
      }
      try {
        value = JSON.parse(this.cipher.decrypt(Buffer.from(parsed.payload, 'base64')));
      } catch {
        throw new Error('Could not decrypt saved credentials');
      }
    } else {
      value = parsed.payload;
    }

    const credentials = normalizeStoredCredentials(value);
    if (!credentials) {
      throw new Error('Saved credentials are incomplete');
    }

    return credentials;
  }

  async save(credentials: AgentCredentials): Promise<void> {
    const normalized = normalizeStoredCredentials(credentials);
    if (!normalized) {
      throw new Error('Refusing to save incomplete agent credentials');
    }

    let stored: StoredCredentials;

    if (this.cipher.isAvailable()) {
      const encrypted = this.cipher.encrypt(JSON.stringify(normalized));
      stored = { version: 1, encrypted: true, payload: encrypted.toString('base64') };
    } else {
      stored = { version: 1, encrypted: false, payload: normalized };
    }

    await mkdir(path.dirname(this.filePath), { recursive: true, mode: 0o700 });
    const tempPath = `${this.filePath}.${process.pid}.tmp`;
    await writeFile(tempPath, JSON.stringify(stored), { encoding: 'utf8', mode: 0o600 });
    await rename(tempPath, this.filePath);
  }

  async clear(): Promise<void> {
    try {
      await unlink(this.filePath);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return;
      throw error;
    }
  }
}
