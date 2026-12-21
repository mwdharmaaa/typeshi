import type { AgentChatMode } from '../../shared/types.ts';

const DEBOUNCE = [
  'Waiting for the user to stop typing is a classic effect, and a hook keeps the timer logic in one place.',
  '',
  '```tsx src/use-debounce.ts',
  "import { useEffect, useState } from 'react';",
  '',
  'export function useDebounce<T>(value: T, delay = 250): T {',
  '  const [settled, setSettled] = useState(value);',
  '',
  '  useEffect(() => {',
  '    const timer = window.setTimeout(() => setSettled(value), delay);',
  '    return () => window.clearTimeout(timer);',
  '  }, [value, delay]);',
  '',
  '  return settled;',
  '}',
  '```',
].join('\n');

const BINARY_SEARCH = [
  'This version returns a sentinel instead of an error, which keeps the caller branch light.',
  '',
  '```go snippets/binary-search.go',
  'package search',
  '',
  'func BinarySearch(items []int, target int) int {',
  '\tlow := 0',
  '\thigh := len(items) - 1',
  '',
  '\tfor low <= high {',
  '\t\tmid := low + (high-low)/2',
  '\t\tswitch {',
  '\t\tcase items[mid] == target:',
  '\t\t\treturn mid',
  '\t\tcase items[mid] < target:',
  '\t\t\tlow = mid + 1',
  '\t\tdefault:',
  '\t\t\thigh = mid - 1',
  '\t\t}',
  '\t}',
  '',
  '\treturn -1',
  '}',
  '```',
].join('\n');

const CARD = [
  'An aspect ratio box keeps the media slot stable while the image loads.',
  '',
  '```css snippets/card.css',
  '.card {',
  '  display: grid;',
  '  gap: 12px;',
  '  padding: 20px;',
  '  border: 1px solid #e4e4e7;',
  '  border-radius: 16px;',
  '  background: #ffffff;',
  '}',
  '',
  '.card__media {',
  '  aspect-ratio: 16 / 9;',
  '  border-radius: 12px;',
  '  background: #f4f4f5;',
  '}',
  '',
  '.card__title {',
  '  font-size: 15px;',
  '  font-weight: 600;',
  '  color: #111111;',
  '}',
  '```',
].join('\n');

const PROFILE_PAGE = [
  'Here are two complete files: the HTML links the stylesheet and every style stays in the CSS file.',
  '',
  '```html snippets/profile.html',
  '<!DOCTYPE html>',
  '<html lang="en">',
  '<head>',
  '  <meta charset="UTF-8" />',
  '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
  '  <title>Profile Card</title>',
  '  <link rel="stylesheet" href="profile.css" />',
  '</head>',
  '<body>',
  '  <main class="profile-card">',
  '    <h1 class="profile-card__name">Maya Putri</h1>',
  '    <p class="profile-card__role">Frontend Engineer</p>',
  '    <a class="profile-card__action" href="#">Follow</a>',
  '  </main>',
  '</body>',
  '</html>',
  '```',
  '',
  '```css snippets/profile.css',
  '* {',
  '  box-sizing: border-box;',
  '}',
  '',
  'body {',
  '  min-height: 100vh;',
  '  display: grid;',
  '  place-items: center;',
  '  margin: 0;',
  '  background: #f4f4f5;',
  '  color: #111111;',
  '  font-family: system-ui, sans-serif;',
  '}',
  '',
  '.profile-card {',
  '  width: 320px;',
  '  padding: 28px;',
  '  border: 1px solid #e4e4e7;',
  '  border-radius: 16px;',
  '  background: #ffffff;',
  '  text-align: center;',
  '}',
  '',
  '.profile-card__name {',
  '  margin: 0;',
  '  font-size: 20px;',
  '}',
  '',
  '.profile-card__role {',
  '  margin: 8px 0 20px;',
  '  color: #6b7280;',
  '  font-size: 14px;',
  '}',
  '',
  '.profile-card__action {',
  '  display: inline-block;',
  '  padding: 10px 18px;',
  '  border-radius: 10px;',
  '  background: #111111;',
  '  color: #ffffff;',
  '  text-decoration: none;',
  '  font-size: 14px;',
  '}',
  '```',
].join('\n');

const FIZZBUZZ = [
  'FizzBuzz written as a pure function so the output can be asserted directly in a test.',
  '',
  '```ts snippets/fizzbuzz.ts',
  'export function fizzbuzz(limit: number): string[] {',
  '  const output: string[] = [];',
  '',
  '  for (let value = 1; value <= limit; value += 1) {',
  "    if (value % 15 === 0) output.push('FizzBuzz');",
  "    else if (value % 3 === 0) output.push('Fizz');",
  "    else if (value % 5 === 0) output.push('Buzz');",
  '    else output.push(String(value));',
  '  }',
  '',
  '  return output;',
  '}',
  '```',
].join('\n');

const MATCHERS: { pattern: RegExp; reply: string }[] = [
  { pattern: /(?=[\s\S]*html)(?=[\s\S]*css)/i, reply: PROFILE_PAGE },
  { pattern: /debounce|hook|react|input/i, reply: DEBOUNCE },
  { pattern: /binary|search|golang|\bgo\b/i, reply: BINARY_SEARCH },
  { pattern: /css|card|grid|layout/i, reply: CARD },
];

const DISCUSSION_ARCHITECTURE = [
  'Keeping structure and presentation separate is easier to maintain because HTML and CSS then change for different reasons.',
  '',
  'The tradeoff is that the page has to load one extra file and the link has to stay in sync. I would keep the markup semantic, put all visual rules in one stylesheet, and make the href match the stylesheet filename exactly.',
  '',
  'What part do you want to examine first: naming, layout rules, or how the preview loads them?',
].join('\n');

const DISCUSSION_REVIEW = [
  'I would start by naming the behavior that feels wrong, then trace the smallest path that produces it before editing anything.',
  '',
  'For a next step, check the active file first, list the assumptions the code makes, and pick one change you can verify in the preview right away.',
  '',
  'What are you trying to change or understand better?',
].join('\n');

const DISCUSSION_DEFAULT = [
  'Here is how I would think about it: describe the outcome you want, point out the part that feels unclear, and separate must-have behavior from nice-to-have details.',
  '',
  'Once those are clear, we can compare two approaches and pick the smaller one that fits the workspace you already have.',
  '',
  'What would you like to dig into first?',
].join('\n');

const DISCUSSION_MATCHERS: { pattern: RegExp; reply: string }[] = [
  { pattern: /html|css|layout|style|split|pisah/i, reply: DISCUSSION_ARCHITECTURE },
  { pattern: /review|refactor|improve|plan|next|diskusi|discuss/i, reply: DISCUSSION_REVIEW },
];

export function pickDemoReply(prompt: string, chatMode: AgentChatMode = 'code'): string {
  if (chatMode === 'discuss') {
    return (
      DISCUSSION_MATCHERS.find((matcher) => matcher.pattern.test(prompt))?.reply ??
      DISCUSSION_DEFAULT
    );
  }

  return MATCHERS.find((matcher) => matcher.pattern.test(prompt))?.reply ?? FIZZBUZZ;
}
