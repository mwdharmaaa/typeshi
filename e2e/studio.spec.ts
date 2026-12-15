import path from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const SHOTS_DIR = path.resolve('docs/preview/screenshots');
const FIXTURE = path.resolve('e2e/workspace/snippets/fizzbuzz.ts');

async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({
    path: path.join(SHOTS_DIR, name),
    type: 'jpeg',
    quality: 80,
    animations: 'disabled',
  });
}

test('studio flow across every panel state', async ({ page }) => {
  await mkdir(SHOTS_DIR, { recursive: true });

  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(String(error)));

  await page.goto('/');
  await expect(page.getByText('fizzbuzz.ts', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Prompt the agent')).toBeVisible();
  await shot(page, '01-landing.jpg');

  await page.getByText('fizzbuzz.ts', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Practice', exact: true })).toBeVisible();
  await shot(page, '02-file-view.jpg');

  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  const surface = page.getByTestId('typing-surface');
  await expect(surface).toBeVisible();
  await expect(surface).toBeFocused();
  await shot(page, '03-practice.jpg');

  const content = await readFile(FIXTURE, 'utf8');
  const saveResponse = page.waitForResponse(
    (response) => response.url().endsWith('/api/file') && response.request().method() === 'PUT',
  );

  for (const line of content.split('\n')) {
    await page.keyboard.type(line.replace(/^\s+/, ''), { delay: 140 });
    await page.keyboard.press('Enter');
  }

  await expect(page.getByText('File reproduced')).toBeVisible();
  expect((await saveResponse).ok()).toBe(true);
  await expect(page.getByText(/Saved to snippets\/fizzbuzz\.ts/)).toBeVisible();
  await shot(page, '04-practice-complete.jpg');

  await page.getByRole('button', { name: 'Open file' }).click();
  await expect(page.getByRole('button', { name: 'Practice', exact: true })).toBeVisible();
  await expect(page.getByText('Saved snippets/fizzbuzz.ts')).toHaveCount(0);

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
  await shot(page, '05-agent-reply.jpg');

  await page.getByRole('button', { name: 'Save file' }).click();
  await expect(page.getByText('Saved src/use-debounce.ts')).toBeVisible();
  await expect(page.getByText('Saved src/use-debounce.ts')).toHaveCount(0);
  await expect(page.getByText('Saved snippets/fizzbuzz.ts')).toHaveCount(0);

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
  await page.getByLabel('Provider').selectOption('custom');
  await page.getByLabel('Model').fill('local-coder');
  await page.getByLabel('Base URL').fill('http://127.0.0.1:8080/v1');
  await shot(page, '09-agent-settings.jpg');
  await page.getByRole('button', { name: 'Save agent' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('header').getByText('local-coder')).toBeVisible();

  await page.reload();
  await expect(page.locator('header').getByText('local-coder')).toBeVisible();

  await page.locator('header').getByTitle('Agent settings (Ctrl+,)', { exact: true }).click();
  await page.getByRole('button', { name: 'Clear saved key' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('header').getByText('demo agent')).toBeVisible();

  await page.locator('.xterm').click();
  await page.keyboard.type('echo typealong-ok');
  await page.keyboard.press('Enter');
  await expect(page.locator('.xterm-rows')).toContainText('typealong-ok');

  expect(consoleErrors).toEqual([]);
});
