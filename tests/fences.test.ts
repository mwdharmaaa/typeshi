import assert from 'node:assert/strict';
import test from 'node:test';
import { extractFirstCode, parseAgentReply } from '../shared/fences.ts';

test('a fenced block with language and path becomes one code segment', () => {
  const reply = ['Short context.', '', '```tsx src/use-debounce.ts', 'export const value = 1;', '```'].join('\n');
  const segments = parseAgentReply(reply);

  assert.equal(segments.length, 2);
  assert.deepEqual(segments[0], { kind: 'text', text: 'Short context.\n\n' });
  assert.equal(segments[1]?.kind, 'code');

  if (segments[1]?.kind === 'code') {
    assert.equal(segments[1].language, 'tsx');
    assert.equal(segments[1].path, 'src/use-debounce.ts');
    assert.equal(segments[1].code, 'export const value = 1;');
  }
});

test('a fence without a path falls back to snippets/untitled', () => {
  const segments = parseAgentReply('```css\n.a { color: #111; }\n```');
  const code = extractFirstCode('```css\n.a { color: #111; }\n```');

  assert.equal(segments[0]?.kind, 'code');
  assert.equal(code?.path, 'snippets/untitled.css');
});

test('plain prose without fences stays text', () => {
  const segments = parseAgentReply('No code here, just words.');

  assert.deepEqual(segments, [{ kind: 'text', text: 'No code here, just words.' }]);
});

test('an unclosed fence still yields the streamed code', () => {
  const code = extractFirstCode('```ts src/half.ts\nexport const half = 1;');

  assert.equal(code?.path, 'src/half.ts');
  assert.equal(code?.code, 'export const half = 1;');
});

test('leading slashes are stripped from the path', () => {
  const code = extractFirstCode('```go /cmd/main.go\npackage main\n```');
  assert.equal(code?.path, 'cmd/main.go');
});

test('multiple fenced blocks stay separate complete files', () => {
  const reply = [
    'The markup links the stylesheet and every style lives in the CSS file.',
    '',
    '```html snippets/login.html',
    '<!DOCTYPE html>',
    '<link rel="stylesheet" href="login.css" />',
    '<main class="login-card">Sign in</main>',
    '```',
    '',
    '```css snippets/login.css',
    '.login-card {',
    '  padding: 32px;',
    '}',
    '```',
  ].join('\n');
  const code = parseAgentReply(reply).filter((segment) => segment.kind === 'code');

  assert.equal(code.length, 2);
  assert.deepEqual(
    code.map((segment) => [segment.language, segment.path, segment.code]),
    [
      [
        'html',
        'snippets/login.html',
        '<!DOCTYPE html>\n<link rel="stylesheet" href="login.css" />\n<main class="login-card">Sign in</main>',
      ],
      ['css', 'snippets/login.css', '.login-card {\n  padding: 32px;\n}'],
    ],
  );
});
