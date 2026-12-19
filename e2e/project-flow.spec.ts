import path from 'node:path';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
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

test('project runner detects multi-file project, exposes Run options, and shows active agent context', async () => {
  await mkdir(SHOTS_DIR, { recursive: true });
  await mkdir(EVIDENCE_DIR, { recursive: true });

  const scratch = await mkdtemp(path.join(tmpdir(), 'typeshi-project-e2e-'));
  const workspaceDir = path.join(scratch, 'workspace');
  const userDataDir = path.join(scratch, 'user-data');
  await mkdir(workspaceDir, { recursive: true });
  await writeFile(
    path.join(workspaceDir, 'package.json'),
    JSON.stringify(
      {
        name: 'project-demo',
        private: true,
        scripts: { start: 'node index.js' },
      },
      null,
      2,
    ),
    'utf8',
  );
  await writeFile(
    path.join(workspaceDir, 'index.js'),
    "const { label } = require('./helper.js');\nconsole.log(label);\n",
    'utf8',
  );
  await writeFile(
    path.join(workspaceDir, 'helper.js'),
    "module.exports = { label: 'two-file project ok' };\n",
    'utf8',
  );
  await writeFile(path.join(workspaceDir, 'README.md'), '# Project demo\n', 'utf8');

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
    const runLog = page.getByTestId('run-output');

    await expect(treeItem(page, 'index.js')).toBeVisible();
    await treeItem(page, 'index.js').click();
    await expect(editor).toHaveValue(/require\('\.\/helper\.js'\)/);
    await expect(page.getByText('Context: index.js', { exact: true })).toBeVisible();
    await expect(output).toHaveCount(0);

    const runOptions = page.getByRole('button', { name: 'Run options', exact: true });
    await runOptions.click();
    const optionsMenu = page.getByRole('menu', { name: 'Run options' });
    await expect(optionsMenu).toBeVisible();
    await expect(optionsMenu.getByRole('menuitem', { name: /Active file/ })).toContainText(
      'index.js',
    );
    const projectItem = optionsMenu.getByRole('menuitem', { name: /Run project/ });
    await expect(projectItem).toBeVisible();
    await expect(projectItem).toContainText('npm run start');
    await shot(page, '23-run-options.jpg');

    await projectItem.click();
    await expect(optionsMenu).toHaveCount(0);
    await expect(output).toBeVisible();
    await expect(page.getByTestId('run-status')).toHaveAttribute('data-status', 'passed');
    await expect(page.getByTestId('run-status')).toContainText('exit 0');
    await expect(output.getByText('npm run start', { exact: true })).toBeVisible();
    await expect(runLog).toContainText('two-file project ok');
    await expect(page.getByTestId('run-duration')).toBeVisible();
    await shot(page, '24-project-run.jpg');

    await output.getByTitle('Clear output').click();
    await expect(output).toHaveCount(0);
    await expect(page.getByRole('separator', { name: 'Resize output' })).toHaveCount(0);
    await expect(editor).toBeVisible();
    await expect(page.getByText('Context: index.js', { exact: true })).toBeVisible();
    await shot(page, '25-output-idle-removed.jpg');

    await treeItem(page, 'helper.js').click();
    await expect(editor).toHaveValue(/two-file project ok/);
    await expect(page.getByText('Context: helper.js', { exact: true })).toBeVisible();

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
