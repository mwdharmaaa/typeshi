import path from 'node:path';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { _electron as electron, expect, test } from '@playwright/test';
import type { ElectronApplication, Locator, Page } from '@playwright/test';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS_DIR = path.join(PROJECT_ROOT, 'docs', 'preview', 'screenshots');
const EVIDENCE_DIR = path.join(PROJECT_ROOT, 'test-results', 'evidence');

async function shot(page: Page, name: string): Promise<void> {
  const stem = name.replace(/\.(?:jpe?g|png)$/i, '');
  await page.screenshot({
    path: path.join(SHOTS_DIR, `${stem}.jpg`),
    type: 'jpeg',
    quality: 80,
    animations: 'disabled',
  });
  await page.screenshot({
    path: path.join(EVIDENCE_DIR, `${stem}.png`),
    type: 'png',
    animations: 'disabled',
  });
}

function childEnv(userDataDir: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (typeof value === 'string') env[key] = value;
  }
  env.TYPESHI_USER_DATA_DIR = userDataDir;
  env.TYPESHI_DISABLE_SANDBOX = '1';
  env.TYPESHI_DISABLE_GPU = '1';
  env.NODE_ENV = 'production';
  return env;
}

function treeItem(page: Page, name: string): Locator {
  return page.getByRole('treeitem').filter({ has: page.getByText(name, { exact: true }) });
}

async function waitForAgentReply(page: Page): Promise<void> {
  await expect(page.getByText('src/use-debounce.ts').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save file' })).toBeVisible();
}

test('agent composer attaches image and text files, sends them, edits a sent prompt, and regenerates replies', async () => {
  await mkdir(SHOTS_DIR, { recursive: true });
  await mkdir(EVIDENCE_DIR, { recursive: true });

  const scratch = await mkdtemp(path.join(tmpdir(), 'typeshi-agent-e2e-'));
  const workspaceDir = path.join(scratch, 'workspace');
  const userDataDir = path.join(scratch, 'user-data');
  await cp(path.join(PROJECT_ROOT, 'e2e', 'workspace'), workspaceDir, { recursive: true });
  const imagePath = path.join(scratch, 'ref-card.png');
  const specPath = path.join(scratch, 'spec.txt');
  await writeFile(
    imagePath,
    await readFile(path.join(PROJECT_ROOT, 'assets', 'logo', 'logo-128.png')),
  );
  const specContent = 'Use blue buttons for the card.';
  await writeFile(specPath, specContent, 'utf8');

  let app: ElectronApplication | null = null;
  const consoleErrors: string[] = [];

  try {
    app = await electron.launch({
      args: [
        '.',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--workspace',
        workspaceDir,
        '--port',
        '0',
      ],
      cwd: PROJECT_ROOT,
      env: childEnv(userDataDir),
      timeout: 60_000,
    });

    const page = await app.firstWindow({ timeout: 60_000 });
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(String(error)));

    await page.waitForLoadState('domcontentloaded');
    await app.evaluate(({ BrowserWindow }) => {
      const window = BrowserWindow.getAllWindows()[0];
      window?.setBounds({ x: 0, y: 0, width: 1920, height: 1080 });
    });
    await page.waitForFunction(() => window.innerWidth >= 1800 && window.innerHeight >= 1000);

    await expect(treeItem(page, 'fizzbuzz.ts')).toBeVisible();
    await treeItem(page, 'fizzbuzz.ts').click();
    await expect(page.getByTestId('code-editor')).toHaveValue(/export function fizzbuzz/);
    await expect(page.getByText('Context: snippets/fizzbuzz.ts', { exact: true })).toBeVisible();

    const attachmentInput = page.getByTestId('agent-attachment-input');
    await attachmentInput.setInputFiles([imagePath, specPath]);
    await expect(page.getByText('ref-card.png', { exact: true })).toBeVisible();
    await expect(page.getByText('spec.txt', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove ref-card.png' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove spec.txt' })).toBeVisible();
    await shot(page, '27-agent-attachments.jpg');

    const promptInput = page.getByLabel('Prompt the agent');
    const firstPrompt = 'Write a debounced input hook in TypeScript with React.';
    await promptInput.fill(firstPrompt);
    const firstRequestPromise = page.waitForRequest(
      (request) => request.url().endsWith('/api/agent') && request.method() === 'POST',
    );
    const firstResponsePromise = page.waitForResponse(
      (response) => response.url().endsWith('/api/agent') && response.request().method() === 'POST',
    );
    await page.getByTitle('Send prompt').click();
    const firstRequest = await firstRequestPromise;
    const firstPayload = firstRequest.postDataJSON() as {
      attachments?: { kind: string; name: string; content?: string }[];
    };
    expect(firstPayload.attachments).toHaveLength(2);
    expect(firstPayload.attachments?.[0]).toMatchObject({
      kind: 'image',
      name: 'ref-card.png',
      mimeType: 'image/png',
    });
    expect(firstPayload.attachments?.[1]).toMatchObject({
      kind: 'text',
      name: 'spec.txt',
      mimeType: 'text/plain',
      content: specContent,
    });
    const firstResponse = await firstResponsePromise;
    expect(firstResponse.ok()).toBe(true);
    await firstResponse.finished();

    await expect(page.getByText(firstPrompt, { exact: true })).toBeVisible();
    await expect(page.getByText('ref-card.png', { exact: true })).toBeVisible();
    await expect(page.getByText('spec.txt', { exact: true })).toBeVisible();
    await expect(attachmentInput).toHaveValue('');
    await waitForAgentReply(page);
    await shot(page, '28-agent-sent-attachments.jpg');

    await page.getByRole('button', { name: 'Edit prompt', exact: true }).click();
    const editBox = page.getByLabel('Edit prompt text');
    await expect(editBox).toHaveValue(firstPrompt);
    await expect(page.getByText('ref-card.png', { exact: true })).toBeVisible();
    const editedPrompt =
      'Write a debounced input hook in TypeScript with React using the blue save button.';
    await editBox.fill(editedPrompt);
    const editRequestPromise = page.waitForRequest(
      (request) => request.url().endsWith('/api/agent') && request.method() === 'POST',
    );
    const editResponsePromise = page.waitForResponse(
      (response) => response.url().endsWith('/api/agent') && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Save and resend', exact: true }).click();
    const editRequest = await editRequestPromise;
    const editPayload = editRequest.postDataJSON() as {
      attachments?: { name: string }[];
      messages: { role: string; content: string }[];
    };
    expect(editPayload.attachments?.map((item) => item.name)).toEqual(['ref-card.png', 'spec.txt']);
    expect(editPayload.messages).toEqual([{ role: 'user', content: editedPrompt }]);
    const editResponse = await editResponsePromise;
    expect(editResponse.ok()).toBe(true);
    await editResponse.finished();

    await expect(editBox).toHaveCount(0);
    await expect(page.getByText(editedPrompt, { exact: true })).toBeVisible();
    await expect(page.getByText(firstPrompt, { exact: true })).toHaveCount(0);
    await expect(page.getByText('ref-card.png', { exact: true })).toBeVisible();
    await expect(page.getByText('spec.txt', { exact: true })).toBeVisible();
    await waitForAgentReply(page);
    await shot(page, '29-agent-prompt-edited.jpg');

    const regenerateRequestPromise = page.waitForRequest(
      (request) => request.url().endsWith('/api/agent') && request.method() === 'POST',
    );
    const regenerateResponsePromise = page.waitForResponse(
      (response) => response.url().endsWith('/api/agent') && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Regenerate response', exact: true }).click();
    const regenerateRequest = await regenerateRequestPromise;
    const regeneratePayload = regenerateRequest.postDataJSON() as {
      attachments?: { name: string }[];
      messages: { role: string; content: string }[];
    };
    expect(regeneratePayload.attachments?.map((item) => item.name)).toEqual([
      'ref-card.png',
      'spec.txt',
    ]);
    expect(regeneratePayload.messages).toEqual([{ role: 'user', content: editedPrompt }]);
    const regenerateResponse = await regenerateResponsePromise;
    expect(regenerateResponse.ok()).toBe(true);
    await regenerateResponse.finished();
    await waitForAgentReply(page);
    await expect(page.getByText(editedPrompt, { exact: true })).toBeVisible();

    const multiPrompt = 'coba bikin file html sama cssnya pisah';
    await promptInput.fill(multiPrompt);
    const multiResponsePromise = page.waitForResponse(
      (response) => response.url().endsWith('/api/agent') && response.request().method() === 'POST',
    );
    await page.getByTitle('Send prompt').click();
    const multiResponse = await multiResponsePromise;
    expect(multiResponse.ok()).toBe(true);
    await multiResponse.finished();

    await expect(page.getByText(multiPrompt, { exact: true })).toBeVisible();
    await expect(page.getByText('snippets/profile.html', { exact: true })).toBeVisible();
    await expect(page.getByText('snippets/profile.css', { exact: true })).toBeVisible();
    const saveAllButton = page.getByRole('button', { name: 'Save all 2 files' });
    await expect(saveAllButton).toBeVisible();
    await saveAllButton.scrollIntoViewIfNeeded();
    await shot(page, '30-agent-multi-file-reply.jpg');

    await saveAllButton.click();
    await expect(treeItem(page, 'profile.html')).toBeVisible();
    await expect(treeItem(page, 'profile.css')).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Saved 2 files' })).toBeVisible();
    const htmlOnDisk = await readFile(path.join(workspaceDir, 'snippets', 'profile.html'), 'utf8');
    const cssOnDisk = await readFile(path.join(workspaceDir, 'snippets', 'profile.css'), 'utf8');
    expect(htmlOnDisk).toContain('<link rel="stylesheet" href="profile.css" />');
    expect(htmlOnDisk).not.toContain('<style');
    expect(htmlOnDisk).not.toContain('style=');
    expect(cssOnDisk).toContain('.profile-card {');
    expect(cssOnDisk).not.toContain('<html');
    await shot(page, '31-agent-multi-file-saved.jpg');

    await treeItem(page, 'profile.html').click();
    await expect(page.getByTestId('code-editor')).toHaveValue(
      /<link rel="stylesheet" href="profile\.css" \/>/,
    );
    await treeItem(page, 'profile.css').click();
    await expect(page.getByTestId('code-editor')).toHaveValue(/\.profile-card \{/);
    await shot(page, '32-agent-multi-file-editor.jpg');

    const discussButton = page.getByRole('button', { name: 'Discuss', exact: true });
    const codeButton = page.getByRole('button', { name: 'Code', exact: true });
    const codeCardCount = await page.getByRole('button', { name: 'Save file' }).count();
    await discussButton.click();
    await expect(discussButton).toHaveAttribute('aria-pressed', 'true');
    await expect(codeButton).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('Conversation, no file cards', { exact: true })).toBeVisible();
    await expect(promptInput).toHaveAttribute(
      'placeholder',
      'Discuss ideas, tradeoffs, or ask about this workspace...',
    );

    const discussPrompt = 'Help me plan the next change before I write code.';
    await promptInput.fill(discussPrompt);
    const discussRequestPromise = page.waitForRequest(
      (request) => request.url().endsWith('/api/agent') && request.method() === 'POST',
    );
    const discussResponsePromise = page.waitForResponse(
      (response) => response.url().endsWith('/api/agent') && response.request().method() === 'POST',
    );
    await page.getByTitle('Send prompt').click();
    const discussRequest = await discussRequestPromise;
    const discussPayload = discussRequest.postDataJSON() as { chatMode?: string };
    expect(discussPayload.chatMode).toBe('discuss');
    const discussResponse = await discussResponsePromise;
    expect(discussResponse.ok()).toBe(true);
    await discussResponse.finished();

    await expect(page.getByText(discussPrompt, { exact: true })).toBeVisible();
    await expect(
      page.getByText('I would start by naming the behavior that feels wrong'),
    ).toBeVisible();
    await expect(page.locator('span.chip').filter({ hasText: 'Discuss' })).toBeVisible();
    expect(await page.getByRole('button', { name: 'Save file' }).count()).toBe(codeCardCount);
    await expect(page.getByRole('status')).toHaveCount(0);
    await shot(page, '35-agent-discuss-mode.jpg');

    await page.getByRole('button', { name: 'Edit prompt', exact: true }).last().click();
    const editDiscussBox = page.getByLabel('Edit prompt text');
    const editedDiscussPrompt = 'Explain the tradeoffs of splitting HTML and CSS files.';
    await editDiscussBox.fill(editedDiscussPrompt);
    const editDiscussRequestPromise = page.waitForRequest(
      (request) => request.url().endsWith('/api/agent') && request.method() === 'POST',
    );
    const editDiscussResponsePromise = page.waitForResponse(
      (response) => response.url().endsWith('/api/agent') && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Save and resend', exact: true }).click();
    const editDiscussRequest = await editDiscussRequestPromise;
    const editDiscussPayload = editDiscussRequest.postDataJSON() as { chatMode?: string };
    expect(editDiscussPayload.chatMode).toBe('discuss');
    const editDiscussResponse = await editDiscussResponsePromise;
    expect(editDiscussResponse.ok()).toBe(true);
    await editDiscussResponse.finished();
    await expect(page.getByText(editedDiscussPrompt, { exact: true })).toBeVisible();
    await expect(
      page.getByText('Keeping structure and presentation separate is easier to maintain'),
    ).toBeVisible();
    expect(await page.getByRole('button', { name: 'Save file' }).count()).toBe(codeCardCount);

    await page.getByTitle('Clear conversation').click();
    await expect(
      page.getByRole('heading', { name: 'What should we talk through?' }),
    ).toBeVisible();
    await expect(
      page.getByText(
        'Ask about your workspace, compare approaches, or think out loud. Replies stay conversational with no file cards.',
      ),
    ).toBeVisible();
    await expect(page.getByText('Review the active file', { exact: true })).toBeVisible();
    await expect(discussButton).toHaveAttribute('aria-pressed', 'true');
    await shot(page, '36-agent-discuss-empty.jpg');

    await page.reload();
    await expect(page.getByRole('button', { name: 'Discuss', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(
      page.getByRole('heading', { name: 'What should we talk through?' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Code', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'What should I write for you?' }),
    ).toBeVisible();
    await expect(page.getByLabel('Prompt the agent')).toHaveAttribute(
      'placeholder',
      'Ask for code or an edit in this workspace...',
    );

    expect(consoleErrors).toEqual([]);

    const closed = app.waitForEvent('close');
    await page.getByRole('button', { name: 'Close window' }).click();
    await closed;
    app = null;
  } finally {
    if (app) await app.close().catch(() => undefined);
    await rm(scratch, { recursive: true, force: true });
  }
});
