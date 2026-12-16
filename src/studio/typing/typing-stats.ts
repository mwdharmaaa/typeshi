import type { TypingState } from './typing-engine';

export type TypingStats = {
  correct: number;
  keystrokes: number;
  accuracy: number;
  progress: number;
  elapsedMs: number;
  wpm: number;
};

export function computeTypingStats(state: TypingState, now: number): TypingStats {
  const correct = Math.max(0, state.cursor - state.assisted);
  const keystrokes = correct + state.errors;
  const accuracy = keystrokes === 0 ? 100 : (correct / keystrokes) * 100;
  const progress =
    state.target.length === 0 ? 0 : Math.min(100, (state.cursor / state.target.length) * 100);

  const startedAt = state.startedAt;
  const endedAt = state.finishedAt ?? now;
  const elapsedMs = startedAt === null ? 0 : Math.max(0, endedAt - startedAt);
  const minutes = elapsedMs / 60000;
  const wpm = minutes > 0 && correct > 0 ? Math.round(correct / 5 / minutes) : 0;

  return {
    correct,
    keystrokes,
    accuracy: Math.round(accuracy * 10) / 10,
    progress,
    elapsedMs,
    wpm,
  };
}
