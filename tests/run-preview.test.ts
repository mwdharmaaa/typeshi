import assert from 'node:assert/strict';
import test from 'node:test';
import { isHtmlPreviewPath } from '../shared/run.ts';
import { previewUrlFor } from '../src/run/preview-url.ts';

test('detects HTML preview paths case-insensitively', () => {
  assert.equal(isHtmlPreviewPath('index.html'), true);
  assert.equal(isHtmlPreviewPath('snippets/page.HTM'), true);
  assert.equal(isHtmlPreviewPath('snippets/style.css'), false);
  assert.equal(isHtmlPreviewPath('page.html.ts'), false);
  assert.equal(isHtmlPreviewPath('html'), false);
});

test('builds encoded preview URLs with revision cache busting', () => {
  assert.equal(previewUrlFor('index.html', 1), '/preview/index.html?v=1');
  assert.equal(
    previewUrlFor('my site/card page.html', 3),
    '/preview/my%20site/card%20page.html?v=3',
  );
  assert.equal(previewUrlFor('snippets/a#b.htm', 0), '/preview/snippets/a%23b.htm?v=0');
});
