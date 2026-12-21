import assert from 'node:assert/strict';
import test from 'node:test';
import { pickDemoReply } from '../server/agent/demo-snippets.ts';
import { parseAgentReply } from '../shared/fences.ts';

const CASES: { prompt: string; path: string }[] = [
  { prompt: 'Write a debounced input hook in TypeScript.', path: 'src/use-debounce.ts' },
  { prompt: 'Write a binary search function in Go.', path: 'snippets/binary-search.go' },
  { prompt: 'Write a responsive card component in CSS.', path: 'snippets/card.css' },
  { prompt: 'Write something with a loop.', path: 'snippets/fizzbuzz.ts' },
];

for (const testCase of CASES) {
  test(`demo reply for "${testCase.prompt}" is a single parsable file`, () => {
    const reply = pickDemoReply(testCase.prompt);
    const segments = parseAgentReply(reply);
    const codeSegments = segments.filter((segment) => segment.kind === 'code');

    assert.equal(codeSegments.length, 1);
    assert.equal(codeSegments[0]?.path, testCase.path);
    assert.ok((codeSegments[0]?.code.length ?? 0) > 40);
    assert.ok(codeSegments[0]?.code.split('\n').length ?? 0 <= 30);
    assert.equal(reply.includes('\u2014'), false);
  });
}

test('demo reply for separate HTML and CSS returns two complete linked files', () => {
  const reply = pickDemoReply('coba bikin file html sama cssnya pisah');
  const code = parseAgentReply(reply).filter((segment) => segment.kind === 'code');

  assert.equal(code.length, 2);
  assert.equal(code[0]?.language, 'html');
  assert.equal(code[0]?.path, 'snippets/profile.html');
  assert.equal(code[1]?.language, 'css');
  assert.equal(code[1]?.path, 'snippets/profile.css');
  assert.match(code[0]?.code ?? '', /<link rel="stylesheet" href="profile\.css" \/>/);
  assert.doesNotMatch(code[0]?.code ?? '', /<style|style=/);
  assert.match(code[0]?.code ?? '', /<\/html>$/);
  assert.match(code[1]?.code ?? '', /\.profile-card \{/);
  assert.equal((code[1]?.code ?? '').includes('</style>'), false);
  assert.equal(reply.includes('\u2014'), false);
});

test('the demo selector prefers the most specific keyword', () => {
  assert.equal(
    parseAgentReply(pickDemoReply('react hook with debounce'))[1]?.kind,
    'code',
  );
  assert.equal(
    parseAgentReply(pickDemoReply('a go binary search'))[1]?.kind,
    'code',
  );
});
