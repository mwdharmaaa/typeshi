import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createTypingState,
  reduceTyping,
  isTypingComplete,
} from '../src/studio/typing/typing-engine.ts';
import type { TypingState } from '../src/studio/typing/typing-engine.ts';

const AT = 1_000;

function typeText(
  state: TypingState,
  text: string,
  options: { autoIndent?: boolean; at?: number } = {},
): TypingState {
  let current = state;

  for (const char of text) {
    current =
      char === '\n'
        ? reduceTyping(current, {
            type: 'enter',
            autoIndent: options.autoIndent ?? false,
            at: options.at ?? AT,
          })
        : reduceTyping(current, { type: 'char', char, at: options.at ?? AT });
  }

  return current;
}

test('typing every character advances the cursor and completes the target', () => {
  const state = typeText(createTypingState('let x = 1;\n'), 'let x = 1;\n');

  assert.equal(state.cursor, 11);
  assert.equal(state.errors, 0);
  assert.equal(state.finishedAt, AT);
  assert.equal(isTypingComplete(state), true);
});

test('a wrong key is blocked and counted as an error', () => {
  const start = createTypingState('const');
  const state = reduceTyping(start, { type: 'char', char: 'x', at: AT });

  assert.equal(state.cursor, 0);
  assert.equal(state.errors, 1);
  assert.equal(state.errorSeq, 1);
  assert.equal(state.startedAt, AT);

  const recovered = reduceTyping(state, { type: 'char', char: 'c', at: AT });
  assert.equal(recovered.cursor, 1);
});

test('backspace rewinds the cursor without erasing the error log', () => {
  const typed = typeText(createTypingState('lets'), 'let');
  const wrong = reduceTyping(typed, { type: 'char', char: 'z', at: AT });
  const back = reduceTyping(wrong, { type: 'backspace' });

  assert.equal(back.cursor, 2);
  assert.equal(back.errors, 1);

  const finished = typeText(back, 'ts');
  assert.equal(finished.cursor, 4);
  assert.equal(finished.finishedAt, AT);
});

test('enter is rejected when the target expects a regular character', () => {
  const state = reduceTyping(createTypingState('abc'), {
    type: 'enter',
    autoIndent: true,
    at: AT,
  });

  assert.equal(state.cursor, 0);
  assert.equal(state.errors, 1);
});

test('auto-indent consumes the next line indentation after a newline', () => {
  const start = createTypingState('a\n  b\n');
  const first = typeText(start, 'a', { autoIndent: true });
  const afterEnter = reduceTyping(first, { type: 'enter', autoIndent: true, at: AT });

  assert.equal(afterEnter.cursor, 4);
  assert.equal(afterEnter.assisted, 2);
  assert.equal(afterEnter.errors, 0);

  const finished = typeText(afterEnter, 'b\n', { autoIndent: true });
  assert.equal(finished.cursor, 6);
  assert.equal(finished.finishedAt, AT);
});

test('auto-indent swallows trailing spaces before a newline', () => {
  const start = createTypingState('a  \nb');
  const first = typeText(start, 'a', { autoIndent: true });
  const afterEnter = reduceTyping(first, { type: 'enter', autoIndent: true, at: AT });

  assert.equal(afterEnter.cursor, 4);
  assert.equal(afterEnter.assisted, 2);

  const finished = typeText(afterEnter, 'b', { autoIndent: true });
  assert.equal(finished.finishedAt, AT);
  assert.equal(finished.errors, 0);
});

test('auto-indent stays manual when disabled', () => {
  const state = typeText(createTypingState('a\n  b'), 'a', { autoIndent: false });
  const afterEnter = reduceTyping(state, { type: 'enter', autoIndent: false, at: AT });

  assert.equal(afterEnter.cursor, 2);
  assert.equal(afterEnter.assisted, 0);

  const wrong = reduceTyping(afterEnter, { type: 'char', char: 'b', at: AT });
  assert.equal(wrong.cursor, 2);
  assert.equal(wrong.errors, 1);
});

test('actions are ignored after completion until reset', () => {
  const done = typeText(createTypingState('ab'), 'ab');
  const afterBackspace = reduceTyping(done, { type: 'backspace' });
  const afterChar = reduceTyping(done, { type: 'char', char: 'c', at: AT });

  assert.equal(afterBackspace.cursor, 2);
  assert.equal(afterChar.cursor, 2);

  const reset = reduceTyping(done, { type: 'reset' });
  assert.equal(reset.cursor, 0);
  assert.equal(reset.finishedAt, null);
  assert.equal(reset.errors, 0);
});
