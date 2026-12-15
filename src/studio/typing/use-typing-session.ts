import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { TypingStats } from './typing-stats';
import { computeTypingStats } from './typing-stats';
import { createTypingState, reduceTyping } from './typing-engine';
import type { TypingState } from './typing-engine';

export type TypingSessionApi = {
  state: TypingState;
  stats: TypingStats;
  flash: boolean;
  pasteBlocked: boolean;
  autoIndent: boolean;
  setAutoIndent: (value: boolean) => void;
  handleKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
  handlePaste: () => void;
  restart: () => void;
};

export function useTypingSession(target: string, onFinished: () => void): TypingSessionApi {
  const [state, setState] = useState<TypingState>(() => createTypingState(target));
  const [autoIndent, setAutoIndent] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [flash, setFlash] = useState(false);
  const [pasteBlocked, setPasteBlocked] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    finishedRef.current = false;
    setState(createTypingState(target));
  }, [target]);

  useEffect(() => {
    if (state.startedAt === null || state.finishedAt !== null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [state.startedAt, state.finishedAt]);

  useEffect(() => {
    if (state.errorSeq === 0) return;
    setFlash(true);
    const timer = window.setTimeout(() => setFlash(false), 190);
    return () => window.clearTimeout(timer);
  }, [state.errorSeq]);

  useEffect(() => {
    if (state.finishedAt === null || finishedRef.current) return;
    finishedRef.current = true;
    onFinished();
  }, [state.finishedAt, onFinished]);

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLElement>) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.nativeEvent.isComposing) return;

      const at = Date.now();

      if (event.key === 'Enter') {
        event.preventDefault();
        setState((current) => reduceTyping(current, { type: 'enter', autoIndent, at }));
        return;
      }

      if (event.key === 'Backspace') {
        event.preventDefault();
        setState((current) => reduceTyping(current, { type: 'backspace' }));
        return;
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        setState((current) => reduceTyping(current, { type: 'char', char: '\t', at }));
        return;
      }

      if (event.key.length === 1) {
        event.preventDefault();
        setState((current) => reduceTyping(current, { type: 'char', char: event.key, at }));
      }
    },
    [autoIndent],
  );

  const handlePaste = useCallback(() => {
    setPasteBlocked(true);
    window.setTimeout(() => setPasteBlocked(false), 1800);
  }, []);

  const restart = useCallback(() => {
    finishedRef.current = false;
    setNow(Date.now());
    setState(createTypingState(target));
  }, [target]);

  return {
    state,
    stats: computeTypingStats(state, now),
    flash,
    pasteBlocked,
    autoIndent,
    setAutoIndent,
    handleKeyDown,
    handlePaste,
    restart,
  };
}
