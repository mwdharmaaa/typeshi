import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createTypingState,
  reduceTyping,
} from '../src/studio/typing/typing-engine.ts';
import type { TypingState } from '../src/studio/typing/typing-engine.ts';
import { computeTypingStats } from '../src/studio/typing/typing-stats.ts';

function typeText(state: TypingState, text: string, at: number): TypingState {
  return [...text].reduce(
    (current, char) => reduceTyping(current, { type: 'char', char, at }),
    state,
  );
}

test('stats report full accuracy and positive wpm for clean typing', () => {
  const typed = typeText(createTypingState('abcdefghij'), 'abcde', 1_000);
  const stats = computeTypingStats(typed, 7_000);

  assert.equal(stats.correct, 5);
  assert.equal(stats.keystrokes, 5);
  assert.equal(stats.accuracy, 100);
  assert.equal(stats.progress, 50);
  assert.equal(stats.elapsedMs, 6_000);
  assert.equal(stats.wpm, 10);
});

test('stats count corrected mistakes in the accuracy denominator', () => {
  const start = createTypingState('abc');
  const wrong = reduceTyping(start, { type: 'char', char: 'x', at: 1_000 });
  const rewound = reduceTyping(wrong, { type: 'backspace' });
  const typed = typeText(rewound, 'abc', 2_000);
  const stats = computeTypingStats(typed, 3_000);

  assert.equal(stats.correct, 3);
  assert.equal(stats.keystrokes, 4);
  assert.equal(stats.accuracy, 75);
});

test('stats exclude uncorrected wrong characters from the correct count', () => {
  const typed = typeText(createTypingState('abc'), 'xbc', 1_000);
  const stats = computeTypingStats(typed, 2_000);

  assert.equal(typed.cursor, 3);
  assert.equal(typed.errors, 1);
  assert.equal(stats.correct, 2);
  assert.equal(stats.keystrokes, 3);
  assert.equal(stats.accuracy, 66.7);
});

test('stats never report negative or infinite values before typing starts', () => {
  const stats = computeTypingStats(createTypingState('abc'), 0);

  assert.equal(stats.correct, 0);
  assert.equal(stats.accuracy, 100);
  assert.equal(stats.progress, 0);
  assert.equal(stats.elapsedMs, 0);
  assert.equal(stats.wpm, 0);
});

test('assisted indentation is excluded from the typed character count', () => {
  const start = createTypingState('a\n  b');
  const first = reduceTyping(start, { type: 'char', char: 'a', at: 1_000 });
  const afterEnter = reduceTyping(first, { type: 'enter', autoIndent: true, at: 1_000 });
  const finished = reduceTyping(afterEnter, { type: 'char', char: 'b', at: 1_000 });
  const stats = computeTypingStats(finished, 2_000);

  assert.equal(stats.correct, 3);
  assert.equal(stats.progress, 100);
  assert.equal(stats.accuracy, 100);
});
