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

async function waitToastsClear(page: Page): Promise<void> {
  await expect(page.getByRole('status')).toHaveCount(0);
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

test('run active file flow streams output in the editor with stop, failure, keyboard save, and persistence', async () => {
  await mkdir(SHOTS_DIR, { recursive: true });
  await mkdir(EVIDENCE_DIR, { recursive: true });

  const scratch = await mkdtemp(path.join(tmpdir(), 'typeshi-run-e2e-'));
  const workspaceDir = path.join(scratch, 'workspace');
  const userDataDir = path.join(scratch, 'user-data');
  await cp(path.join(PROJECT_ROOT, 'e2e', 'workspace'), workspaceDir, { recursive: true });
  await writeFile(
    path.join(workspaceDir, 'snippets', 'run-demo.ts'),
    [
      "const topics: string[] = ['variables', 'loops', 'functions'];",
      'for (const [index, topic] of topics.entries()) {',
      '  console.log(`${index + 1}. ${topic}`);',
      '}',
      "console.error('tip: save before you run');",
      '',
    ].join('\n'),
    'utf8',
  );
  await writeFile(
    path.join(workspaceDir, 'snippets', 'long-task.js'),
    [
      "console.log('worker started');",
      'let tick = 0;',
      'const timer = setInterval(() => {',
      '  tick += 1;',
      '  console.log(`heartbeat ${tick}`);',
      '}, 150);',
      'setTimeout(() => {',
      '  clearInterval(timer);',
      "  console.log('worker finished');",
      '}, 30000);',
      '',
    ].join('\n'),
    'utf8',
  );
  await writeFile(
    path.join(workspaceDir, 'snippets', 'failing.py'),
    [
      "print('checking answers')",
      'import sys',
      "sys.stderr.write('\\x1b[31merror: expected 42, got 41\\x1b[0m\\n')",
      'sys.exit(3)',
      '',
    ].join('\n'),
    'utf8',
  );
  await writeFile(
    path.join(workspaceDir, 'snippets', 'unsupported.tsx'),
    'export const App = () => null;\n',
    'utf8',
  );

  const previewHtml = [
    '<!doctype html>',
    '<html lang="en">',
    '  <head>',
    '    <meta charset="utf-8">',
    '    <title>Local preview demo</title>',
    '    <link rel="stylesheet" href="preview-demo.css">',
    '  </head>',
    '  <body>',
    '    <main class="demo-card">',
    '      <h1 class="demo-title">Local preview</h1>',
    '      <p id="demo-status">Waiting for script</p>',
    '    </main>',
    '    <script src="preview-demo.js"></script>',
    '  </body>',
    '</html>',
    '',
  ].join('\n');
  await writeFile(
    path.join(workspaceDir, 'snippets', 'preview-demo.html'),
    previewHtml,
    'utf8',
  );
  await writeFile(
    path.join(workspaceDir, 'snippets', 'preview-demo.css'),
    [
      '.demo-card {',
      '  background-color: #111111;',
      '  color: #ffffff;',
      '  border-radius: 16px;',
      '  padding: 16px;',
      '}',
      '.demo-note {',
      '  color: #f5f5f5;',
      '  margin: 12px 0 0;',
      '}',
      '',
    ].join('\n'),
    'utf8',
  );
  await writeFile(
    path.join(workspaceDir, 'snippets', 'preview-demo.js'),
    "document.getElementById('demo-status').textContent = 'Script ran locally';\n",
    'utf8',
  );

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

    const editor = page.getByTestId('code-editor');
    const output = page.locator('section[aria-label="Output"]');
    const status = page.getByTestId('run-status');
    const runLog = page.getByTestId('run-output');
    const runButton = page.getByRole('button', { name: 'Run', exact: true });
    const stopButton = page.getByRole('button', { name: 'Stop', exact: true });

    await expect(treeItem(page, 'run-demo.ts')).toBeVisible();
    await expect(output).toHaveCount(0);

    await treeItem(page, 'run-demo.ts').click();
    await expect(editor).toHaveValue(/const topics/);
    await expect(runButton).toBeVisible();
    await expect(runButton).toHaveAttribute('title', 'Run file (Ctrl+Enter)');
    const runOptions = page.getByRole('button', { name: 'Run options', exact: true });
    await runOptions.click();
    const optionsMenu = page.getByRole('menu', { name: 'Run options' });
    await expect(optionsMenu).toBeVisible();
    await expect(
      optionsMenu.getByRole('menuitem', { name: /No project runner detected/ }),
    ).toBeVisible();
    await expect(runOptions).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(optionsMenu).toHaveCount(0);
    await shot(page, '12-run-editor-control.jpg');

    await runButton.click();
    await expect(output).toBeVisible();
    await expect(status).toHaveAttribute('data-status', 'passed');
    await expect(status).toContainText('exit 0');
    await expect(output.getByText('node snippets/run-demo.ts', { exact: true })).toBeVisible();
    await expect(runLog).toContainText('1. variables');
    await expect(runLog).toContainText('2. loops');
    await expect(runLog).toContainText('3. functions');
    await expect(runLog).toContainText('tip: save before you run');
    await expect(page.getByTestId('run-duration')).toBeVisible();
    await waitToastsClear(page);
    await shot(page, '13-run-success.jpg');

    await output.getByTitle('Clear output').click();
    await expect(output).toHaveCount(0);
    await expect(page.getByRole('separator', { name: 'Resize output' })).toHaveCount(0);

    await treeItem(page, 'long-task.js').click();
    await expect(editor).toHaveValue(/worker started/);
    await runButton.click();
    await expect(output).toBeVisible();
    await expect(status).toHaveAttribute('data-status', 'running');
    await expect(status).toContainText('running');
    await expect(output.getByText('node snippets/long-task.js', { exact: true })).toBeVisible();
    await expect(runLog).toContainText('worker started');
    await expect(runLog).toContainText(/heartbeat \d+/);
    await expect(stopButton).toBeVisible();
    await expect(page.getByTestId('run-duration')).toContainText(/ms|s/);
    await shot(page, '14-run-running.jpg');

    const resizer = page.getByRole('separator', { name: 'Resize output' });
    await expect(resizer).toBeVisible();
    const beforeResize = (await output.boundingBox())?.height ?? 0;
    const resizerBox = await resizer.boundingBox();
    expect(resizerBox).toBeTruthy();
    if (resizerBox) {
      const startX = resizerBox.x + resizerBox.width / 2;
      const startY = resizerBox.y + resizerBox.height / 2;
      await page.mouse.move(startX, startY);
      await page.mouse.down();
      await page.mouse.move(startX, startY - 80, { steps: 5 });
      await page.mouse.up();
      await expect
        .poll(async () => (await output.boundingBox())?.height ?? 0)
        .toBeGreaterThan(beforeResize + 40);
    }
    const resizedHeight = (await output.boundingBox())?.height ?? 0;

    await stopButton.click();
    await expect(status).toHaveAttribute('data-status', 'stopped');
    await expect(status).toContainText('stopped');
    await expect(stopButton).toHaveCount(0);
    await expect(runLog).toContainText('worker started');
    await shot(page, '15-run-stopped.jpg');

    await output.getByTitle('Hide output').click();
    await expect(output).toHaveCount(0);

    await treeItem(page, 'run-demo.ts').click();
    await expect(editor).toHaveValue(/const topics/);
    const editedDemo = `${await editor.inputValue()}console.log('edited before run');\n`;
    await editor.fill(editedDemo);
    await expect(page.getByText('modified', { exact: true })).toBeVisible();
    await editor.focus();
    await page.keyboard.press('Control+Enter');
    await expect(status).toHaveAttribute('data-status', 'passed');
    await expect(status).toContainText('exit 0');
    await expect(runLog).toContainText('edited before run');
    await expect
      .poll(async () => readFile(path.join(workspaceDir, 'snippets', 'run-demo.ts'), 'utf8'))
      .toBe(editedDemo);
    await expect(page.getByText('modified', { exact: true })).toHaveCount(0);
    await waitToastsClear(page);
    await shot(page, '16-run-keyboard-edited.jpg');

    await treeItem(page, 'failing.py').click();
    await expect(editor).toHaveValue(/checking answers/);
    await runButton.click();
    await expect(status).toHaveAttribute('data-status', 'failed');
    await expect(status).toContainText('exit 3');
    await expect(output.getByText('python3 snippets/failing.py', { exact: true })).toBeVisible();
    await expect(runLog.locator('span.text-ink')).toContainText('checking answers');
    await expect(runLog.locator('span.text-danger')).toContainText('error: expected 42, got 41');
    await shot(page, '17-run-failure.jpg');

    await treeItem(page, 'unsupported.tsx').click();
    await expect(editor).toHaveValue(/export const App/);
    await runButton.click();
    await expect(status).toHaveAttribute('data-status', 'error');
    await expect(status).toContainText('error');
    await expect(output.getByRole('alert')).toHaveText('No runner configured for .tsx files');
    await expect(stopButton).toHaveCount(0);
    await shot(page, '18-run-unsupported.jpg');

    await output.getByTitle('Clear output').click();
    await expect(output).toHaveCount(0);

    await page.reload();
    await expect(treeItem(page, 'run-demo.ts')).toBeVisible();
    await expect(output).toHaveCount(0);
    await treeItem(page, 'run-demo.ts').click();
    await expect(editor).toHaveValue(/edited before run/);
    await runButton.click();
    await expect(output).toBeVisible();
    await expect(status).toHaveAttribute('data-status', 'passed');
    await expect(runLog).toContainText('edited before run');
    await expect
      .poll(async () => Math.round((await output.boundingBox())?.height ?? 0))
      .toBe(Math.round(resizedHeight));
    await waitToastsClear(page);
    await shot(page, '19-run-persisted.jpg');

    const preview = page.getByTestId('preview-overlay');
    const previewFrame = page.frameLocator('[data-testid="html-preview"]');
    await treeItem(page, 'preview-demo.html').click();
    await expect(editor).toHaveValue(/Local preview/);
    await runButton.click();
    await expect(preview).toBeVisible();
    await expect(preview).toHaveAttribute('role', 'dialog');
    await expect(preview).toHaveAttribute('aria-modal', 'true');
    await expect(preview.getByText('snippets/preview-demo.html', { exact: true })).toBeVisible();
    await expect(preview.getByTestId('preview-status')).toContainText('local');
    const backdrop = page.getByTestId('preview-backdrop');
    await expect(backdrop).toBeVisible();
    const viewport = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
    }));
    const previewBox = await preview.boundingBox();
    const backdropBox = await backdrop.boundingBox();
    expect(previewBox && backdropBox).toBeTruthy();
    if (previewBox && backdropBox) {
      expect(previewBox.width).toBeGreaterThanOrEqual(viewport.width - 64);
      expect(previewBox.height).toBeGreaterThanOrEqual(viewport.height - 64);
      expect(backdropBox.width).toBeGreaterThanOrEqual(viewport.width - 2);
      expect(backdropBox.height).toBeGreaterThanOrEqual(viewport.height - 2);
    }
    const closePreview = preview.getByRole('button', { name: 'Close preview', exact: true });
    await expect(closePreview).toBeVisible();
    await expect(previewFrame.getByRole('heading', { name: 'Local preview' })).toBeVisible();
    await expect(previewFrame.getByText('Script ran locally')).toBeVisible();
    const cardStyle = await previewFrame.locator('.demo-card').evaluate((element) => {
      const style = getComputedStyle(element);
      return { backgroundColor: style.backgroundColor, borderRadius: style.borderRadius };
    });
    expect(cardStyle).toEqual({ backgroundColor: 'rgb(17, 17, 17)', borderRadius: '16px' });
    const parentAccess = await previewFrame.locator('body').evaluate(() => {
      try {
        return Boolean(window.parent.document);
      } catch {
        return false;
      }
    });
    expect(parentAccess).toBe(false);
    await shot(page, '20-run-html-preview.jpg');

    await closePreview.click();
    await expect(preview).toHaveCount(0);
    await expect(editor).toBeVisible();

    const editedHtml = previewHtml.replace(
      '</main>',
      '  <p class="demo-note">Edited and rerun from the editor</p>\n    </main>',
    );
    await editor.fill(editedHtml);
    await editor.focus();
    await page.keyboard.press('Control+Enter');
    await expect(preview).toBeVisible();
    await expect(previewFrame.getByText('Edited and rerun from the editor')).toBeVisible();
    await expect
      .poll(async () => readFile(path.join(workspaceDir, 'snippets', 'preview-demo.html'), 'utf8'))
      .toBe(editedHtml);
    await expect(page.getByText('modified', { exact: true })).toHaveCount(0);
    await waitToastsClear(page);
    await shot(page, '21-run-html-edited-preview.jpg');

    const reloadedHtml = editedHtml.replace(
      '</main>',
      '  <p class="demo-note">Reloaded after disk edit</p>\n    </main>',
    );
    await writeFile(
      path.join(workspaceDir, 'snippets', 'preview-demo.html'),
      reloadedHtml,
      'utf8',
    );
    await preview.getByRole('button', { name: 'Reload preview', exact: true }).click();
    await expect(previewFrame.getByText('Reloaded after disk edit')).toBeVisible();
    await shot(page, '22-run-html-reloaded-preview.jpg');

    await page.keyboard.press('Escape');
    await expect(preview).toHaveCount(0);
    await expect(output).toHaveCount(0);
    await expect(editor).toBeVisible();

    await treeItem(page, 'preview-demo.css').click();
    await expect(editor).toHaveValue(/demo-card/);
    await shot(page, '26a-run-css-source.jpg');
    await runButton.click();
    await expect(preview).toBeVisible();
    await expect(preview.getByText('snippets/preview-demo.html', { exact: true })).toBeVisible();
    await expect(previewFrame.getByRole('heading', { name: 'Local preview' })).toBeVisible();
    await expect(previewFrame.getByText('Script ran locally')).toBeVisible();
    await shot(page, '26-run-css-preview.jpg');
    await preview.getByRole('button', { name: 'Close preview', exact: true }).click();
    await expect(preview).toHaveCount(0);
    await expect(output).toHaveCount(0);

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
