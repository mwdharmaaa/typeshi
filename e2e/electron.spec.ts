import path from 'node:path';
import { cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { _electron as electron, expect, test } from '@playwright/test';
import type { ElectronApplication, Locator, Page } from '@playwright/test';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS_DIR = path.join(PROJECT_ROOT, 'docs', 'preview', 'screenshots');
const EVIDENCE_DIR = path.join(PROJECT_ROOT, 'test-results', 'evidence');
const FIXTURE = path.join(PROJECT_ROOT, 'e2e', 'workspace', 'snippets', 'fizzbuzz.ts');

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

async function waitTerminalReady(page: Page): Promise<void> {
  await expect(
    page.locator('section[aria-label="Terminal"]').getByText('ready', { exact: true }),
  ).toBeVisible();
}

async function waitToastsClear(page: Page): Promise<void> {
  await expect(page.getByRole('status')).toHaveCount(0);
}

async function waitCaretVisible(surface: Locator): Promise<void> {
  const caret = surface.locator('.typing-caret').first();
  await expect
    .poll(() => caret.evaluate((element) => getComputedStyle(element, '::before').opacity))
    .toBe('1');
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

test('desktop studio flow across panels, vault, workspace switching, and window controls', async () => {
  await mkdir(SHOTS_DIR, { recursive: true });
  await mkdir(EVIDENCE_DIR, { recursive: true });

  const scratch = await mkdtemp(path.join(tmpdir(), 'typeshi-e2e-'));
  const workspaceDir = path.join(scratch, 'workspace');
  const secondWorkspaceDir = path.join(scratch, 'second-workspace');
  const userDataDir = path.join(scratch, 'user-data');
  await cp(path.join(PROJECT_ROOT, 'e2e', 'workspace'), workspaceDir, { recursive: true });
  await mkdir(secondWorkspaceDir, { recursive: true });
  await writeFile(path.join(secondWorkspaceDir, 'hello.py'), 'print("second workspace")\n', 'utf8');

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

    await expect(page.getByText('fizzbuzz.ts', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Prompt the agent')).toBeVisible();
    expect(
      await page.evaluate(() => ({
        desktop: window.typeshi?.isDesktop,
        platform: window.typeshi?.platform,
      })),
    ).toEqual({ desktop: true, platform: expect.any(String) });
    await expect(page.getByRole('button', { name: 'Switch workspace folder' })).toContainText(
      'workspace',
    );
    await expect(page.getByRole('button', { name: 'Minimize window' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Maximize window' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close window' })).toBeVisible();
    await shot(page, '01-landing.jpg');

    await page.getByText('fizzbuzz.ts', { exact: true }).click();
    await expect(page.getByRole('button', { name: 'Practice', exact: true })).toBeVisible();
    await shot(page, '02-file-view.jpg');

    await page.getByRole('button', { name: 'Practice', exact: true }).click();
    const surface = page.getByTestId('typing-surface');
    await expect(surface).toBeVisible();
    await expect(surface).toBeFocused();
    await shot(page, '03-practice.jpg');

    await page.getByRole('button', { name: 'Exit practice', exact: true }).click();
    await expect(surface).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Practice', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Practice', exact: true }).click();
    await expect(surface).toBeVisible();
    await expect(surface).toBeFocused();

    await page.keyboard.press('Control+,');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(surface).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(surface).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Practice', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Practice', exact: true }).click();
    await expect(surface).toBeVisible();
    await expect(surface).toBeFocused();

    const content = await readFile(FIXTURE, 'utf8');
    const wrongChar = content[0] === 'x' ? 'y' : 'x';
    await page.keyboard.type(wrongChar);
    const errorChar = surface.locator('.typing-char.is-error');
    await expect(errorChar).toHaveCount(1);
    await expect(errorChar).toHaveText(wrongChar);
    await expect(surface).toHaveAttribute('data-error', 'true');
    await expect(surface.locator('.typing-char.is-done')).toHaveCount(1);
    const errorCaret = await surface.locator('.typing-caret').first().evaluate((element) => {
      const style = getComputedStyle(element, '::before');
      return {
        backgroundColor: style.backgroundColor,
        animationName: style.animationName,
      };
    });
    expect(errorCaret).toEqual({
      backgroundColor: 'rgb(249, 112, 102)',
      animationName: 'caret-blink',
    });
    await waitCaretVisible(surface);
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'practice-mistake.png'),
      type: 'png',
    });

    await page.keyboard.type(content.slice(1, 6), { delay: 10 });
    await expect(errorChar).toHaveCount(1);
    await expect(surface.locator('.typing-char.is-done')).toHaveCount(6);
    await expect(surface).toHaveAttribute('data-error', 'false');
    await waitCaretVisible(surface);
    await page.screenshot({
      path: path.join(EVIDENCE_DIR, 'practice-mistake-continued.png'),
      type: 'png',
    });

    for (let index = 0; index < 6; index += 1) {
      await page.keyboard.press('Backspace');
    }
    await expect(errorChar).toHaveCount(0);
    await expect(surface).toHaveAttribute('data-error', 'false');
    await expect(surface.locator('.typing-char.is-done')).toHaveCount(0);

    await page.getByTitle('Restart practice').click();
    await surface.focus();
    await expect(surface).toBeFocused();

    const saveResponse = page.waitForResponse(
      (response) => response.url().endsWith('/api/file') && response.request().method() === 'PUT',
    );

    for (const line of content.split('\n')) {
      await page.keyboard.type(line.replace(/^\s+/, ''), { delay: 45 });
      await page.keyboard.press('Enter');
    }

    await expect(page.getByText('File reproduced')).toBeVisible();
    expect((await saveResponse).ok()).toBe(true);
    await expect(page.getByText(/Saved to snippets\/fizzbuzz\.ts/)).toBeVisible();
    await shot(page, '04-practice-complete.jpg');

    await page.getByRole('button', { name: 'Open file' }).click();
    await expect(page.getByRole('button', { name: 'Practice', exact: true })).toBeVisible();

    const agentResponse = page.waitForResponse((response) => response.url().endsWith('/api/agent'));
    await page
      .getByLabel('Prompt the agent')
      .fill('Write a debounced input hook in TypeScript with React.');
    await page.keyboard.press('Enter');

    const streamed = await agentResponse;
    expect(streamed.ok()).toBe(true);
    expect(await streamed.finished()).toBeNull();
    await expect(page.getByText('src/use-debounce.ts').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save file' })).toBeVisible();
    await waitToastsClear(page);
    await shot(page, '05-agent-reply.jpg');

    await page.getByRole('button', { name: 'Reference', exact: true }).click();
    const reference = page.getByRole('complementary', { name: 'Reference' });
    await expect(reference).toBeVisible();
    await expect(reference.getByRole('tab', { name: 'src/use-debounce.ts' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(reference.locator('.code-text')).toBeVisible();
    await expect(reference.locator('.code-text').getByText('1', { exact: true }).first()).toBeVisible();

    const editor = page.getByTestId('code-editor');
    await expect(editor).toBeVisible();
    const resizer = page.getByRole('separator', { name: 'Resize reference' });
    await expect(resizer).toBeVisible();
    const beforeResize = await reference.boundingBox();
    const resizerBox = await resizer.boundingBox();
    expect(beforeResize && resizerBox).toBeTruthy();
    if (beforeResize && resizerBox) {
      const startX = resizerBox.x + resizerBox.width / 2;
      const startY = resizerBox.y + resizerBox.height / 2;
      await page.mouse.move(startX, startY);
      await page.mouse.down();
      await page.mouse.move(startX - 90, startY, { steps: 5 });
      await page.mouse.up();
      await expect
        .poll(async () => (await reference.boundingBox())?.width ?? 0)
        .toBeGreaterThan(beforeResize.width + 40);
    }

    const editedContent = `${await editor.inputValue()}// hand edited from reference\n`;
    await editor.fill(editedContent);
    await expect(page.getByText('modified', { exact: true })).toBeVisible();
    await shot(page, '05a-reference-split.jpg');

    const editorSaveResponse = page.waitForResponse(
      (response) => response.url().endsWith('/api/file') && response.request().method() === 'PUT',
    );
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    expect((await editorSaveResponse).ok()).toBe(true);
    await expect
      .poll(async () => readFile(path.join(workspaceDir, 'snippets', 'fizzbuzz.ts'), 'utf8'))
      .toBe(editedContent);
    await waitToastsClear(page);
    await expect(page.getByText('modified', { exact: true })).toHaveCount(0);

    const shortcutContent = `${editedContent}// saved with shortcut\n`;
    await editor.fill(shortcutContent);
    const shortcutSaveResponse = page.waitForResponse(
      (response) => response.url().endsWith('/api/file') && response.request().method() === 'PUT',
    );
    await editor.focus();
    await page.keyboard.press('Control+s');
    expect((await shortcutSaveResponse).ok()).toBe(true);
    await expect
      .poll(async () => readFile(path.join(workspaceDir, 'snippets', 'fizzbuzz.ts'), 'utf8'))
      .toBe(shortcutContent);
    await waitToastsClear(page);

    await reference.getByTitle('Maximize reference').click();
    await expect(editor).toBeHidden();
    await expect(reference).toBeVisible();
    await expect
      .poll(async () => (await reference.boundingBox())?.width ?? 0)
      .toBeGreaterThan(beforeResize!.width + 250);
    await shot(page, '05b-reference-maximized.jpg');
    await reference.getByTitle('Restore split view').click();
    await expect(editor).toBeVisible();
    await expect(editor).toHaveValue(shortcutContent);
    await reference.getByTitle('Close reference').click();
    await expect(reference).toHaveCount(0);

    await page.getByRole('button', { name: 'Save file' }).click();
    await expect(page.getByText('Saved src/use-debounce.ts')).toBeVisible();
    await waitToastsClear(page);

    await page.keyboard.press('Control+b');
    await page.keyboard.press('Control+Shift+a');
    await expect(page.getByRole('button', { name: 'Explorer', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(page.getByRole('button', { name: 'Agent', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await shot(page, '06-focus-mode.jpg');

    await page.keyboard.press('Control+Backquote');
    await expect(page.getByRole('button', { name: 'Terminal', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await shot(page, '07-file-only.jpg');

    await page.reload();
    await expect(page.getByRole('button', { name: 'Explorer', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(page.getByRole('button', { name: 'Agent', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(page.getByRole('button', { name: 'Terminal', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    await page.getByRole('button', { name: 'Explorer', exact: true }).click();
    await page.getByRole('button', { name: 'Agent', exact: true }).click();
    await page.getByRole('button', { name: 'Terminal', exact: true }).click();
    await expect(page.getByText('fizzbuzz.ts', { exact: true })).toBeVisible();
    await page.getByText('fizzbuzz.ts', { exact: true }).click();
    await expect(page.getByRole('button', { name: 'Practice', exact: true })).toBeVisible();
    await shot(page, '08-restored.jpg');

    await page.locator('header').getByTitle('Agent settings (Ctrl+,)', { exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByLabel('Provider')).toHaveValue('deepseek');
    await expect(page.getByLabel('Model', { exact: true })).toHaveValue('deepseek-flash');
    const modelChoices = page.getByRole('group', { name: 'Model suggestions' });
    await page.getByLabel('Provider').selectOption('opencode-go');
    await expect(page.getByLabel('Model', { exact: true })).toHaveValue('deepseek-v4.1-flash');
    await expect(page.getByLabel('Base URL')).toHaveValue('https://opencode.ai/zen/go/v1');
    await expect(
      modelChoices.getByRole('button', { name: 'deepseek-v4.1-flash', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('Provider').selectOption('deepseek');
    await expect(page.getByLabel('Model', { exact: true })).toHaveValue('deepseek-flash');
    await expect(page.getByLabel('Base URL')).toHaveValue('https://api.deepseek.com');
    await expect(
      modelChoices.getByRole('button', { name: 'deepseek-flash', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await modelChoices.getByRole('button', { name: 'deepseek-v4-pro', exact: true }).click();
    await expect(page.getByLabel('Model', { exact: true })).toHaveValue('deepseek-v4-pro');
    await modelChoices.getByRole('button', { name: 'deepseek-flash', exact: true }).click();
    await expect(page.getByLabel('Model', { exact: true })).toHaveValue('deepseek-flash');
    await modelChoices.getByRole('button', { name: 'deepseek-v4-pro', exact: true }).click();
    await page.getByLabel('API key').fill('sk-typeshi-e2e-secret');
    await shot(page, '09-agent-settings.jpg');
    await page.getByRole('button', { name: 'Save agent' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('header').getByText('deepseek-v4-pro')).toBeVisible();
    await shot(page, '10-agent-saved.jpg');

    const localState = await page.evaluate(() => {
      const values: string[] = [];
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (!key) continue;
        values.push(`${key}=${window.localStorage.getItem(key) ?? ''}`);
      }
      return values.join('\n');
    });
    expect(localState).not.toContain('sk-typeshi-e2e-secret');
    expect(localState).not.toContain('typeshi:agent');

    const vaultPath = path.join(userDataDir, 'agent-credentials.json');
    const vaultInfo = await stat(vaultPath);
    const vaultRaw = await readFile(vaultPath, 'utf8');
    const vault = JSON.parse(vaultRaw) as {
      version: number;
      encrypted: boolean;
      payload: string | { apiKey: string; model: string };
    };
    expect(vault.version).toBe(1);
    expect(vaultInfo.mode & 0o777).toBe(0o600);
    if (vault.encrypted) {
      expect(vaultRaw).not.toContain('sk-typeshi-e2e-secret');
      expect(typeof vault.payload).toBe('string');
    } else {
      expect(vault.payload).toMatchObject({ apiKey: 'sk-typeshi-e2e-secret', model: 'deepseek-v4-pro' });
    }

    await page.reload();
    await expect(page.locator('header').getByText('deepseek-v4-pro')).toBeVisible();
    await page.locator('header').getByTitle('Agent settings (Ctrl+,)', { exact: true }).click();
    await expect(page.getByLabel('Provider')).toHaveValue('deepseek');
    await expect(page.getByLabel('Model', { exact: true })).toHaveValue('deepseek-v4-pro');
    await page.getByRole('button', { name: 'Clear saved key' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('header').getByText('demo agent')).toBeVisible();
    await expect.poll(async () => stat(vaultPath).then(() => true, () => false)).toBe(false);
    await waitToastsClear(page);

    await waitTerminalReady(page);
    await page.locator('.xterm').click();
    await page.keyboard.type('echo typeshi-ok');
    await page.keyboard.press('Enter');
    await expect
      .poll(async () =>
        page.locator('.xterm-rows').evaluate((element) => {
          const text = element.textContent ?? '';
          return text.split('typeshi-ok').length - 1;
        }),
      )
      .toBeGreaterThanOrEqual(2);

    await app.evaluate(({ dialog }, target) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [target] });
    }, secondWorkspaceDir);
    await app.evaluate(({ shell }) => {
      Reflect.set(globalThis, '__typeshiOpened', null);
      shell.openPath = async (target) => {
        Reflect.set(globalThis, '__typeshiOpened', target);
        return '';
      };
    });

    await page.getByRole('button', { name: 'Switch workspace folder' }).click();
    await expect(page.getByText('hello.py', { exact: true })).toBeVisible();
    await expect(page.getByText('fizzbuzz.ts', { exact: true })).toHaveCount(0);
    await page.getByText('hello.py', { exact: true }).click();
    await expect(page.getByRole('button', { name: 'Practice', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Open workspace folder' }).click();
    await expect
      .poll(async () => app?.evaluate(() => Reflect.get(globalThis, '__typeshiOpened')))
      .toBe(secondWorkspaceDir);

    const persisted = JSON.parse(await readFile(path.join(userDataDir, 'state.json'), 'utf8')) as {
      workspace: string;
      port: number;
    };
    expect(persisted.workspace).toBe(secondWorkspaceDir);
    expect(Number.isInteger(persisted.port) && persisted.port > 0).toBe(true);

    await waitTerminalReady(page);
    await page.locator('.xterm').click();
    await page.keyboard.press('Control+u');
    await page.keyboard.type('printf "cwd-%s\\n" "$(basename "$PWD")"');
    await page.keyboard.press('Enter');
    await expect(page.locator('.xterm-rows')).toContainText('cwd-second-workspace');
    await waitToastsClear(page);
    await shot(page, '11-workspace-switched.jpg');

    await page.getByRole('button', { name: 'Maximize window' }).click();

    expect(consoleErrors).toEqual([]);

    const closed = app.waitForEvent('close');
    await page.getByRole('button', { name: 'Close window' }).click();
    await closed;
    app = null;

    await expect
      .poll(async () => {
        try {
          await fetch(`http://127.0.0.1:${persisted.port}/healthz`);
          return 'open';
        } catch {
          return 'closed';
        }
      })
      .toBe('closed');
  } finally {
    if (app) await app.close().catch(() => undefined);
    await rm(scratch, { recursive: true, force: true });
  }
});
