export type TypingState = {
  target: string;
  typed: string;
  cursor: number;
  assisted: number;
  errors: number;
  startedAt: number | null;
  finishedAt: number | null;
};

export type TypingAction =
  | { type: 'char'; char: string; at: number }
  | { type: 'enter'; autoIndent: boolean; at: number }
  | { type: 'backspace' }
  | { type: 'reset' };

export function createTypingState(target: string): TypingState {
  return {
    target,
    typed: '',
    cursor: 0,
    assisted: 0,
    errors: 0,
    startedAt: null,
    finishedAt: null,
  };
}

export function isTypingComplete(state: TypingState): boolean {
  return state.target.length > 0 && state.cursor >= state.target.length;
}

function completedAt(state: TypingState, nextCursor: number, at: number): number | null {
  return state.target.length > 0 && nextCursor >= state.target.length ? at : null;
}

function typeChar(state: TypingState, char: string, at: number): TypingState {
  if (state.finishedAt !== null || char.length === 0 || state.cursor >= state.target.length) {
    return state;
  }

  const wrong = state.target[state.cursor] !== char;
  const nextCursor = state.cursor + 1;

  return {
    ...state,
    typed: state.typed + char,
    cursor: nextCursor,
    errors: wrong ? state.errors + 1 : state.errors,
    startedAt: state.startedAt ?? at,
    finishedAt: completedAt(state, nextCursor, at),
  };
}

function pressEnter(state: TypingState, autoIndent: boolean, at: number): TypingState {
  if (state.finishedAt !== null || state.cursor >= state.target.length) return state;

  const { target, cursor } = state;

  if (target[cursor] !== '\n') {
    if (!autoIndent || !/^[ \t]*\n/.test(target.slice(cursor))) {
      return typeChar(state, '\n', at);
    }
  }

  let next = cursor;
  let assisted = 0;

  if (target[cursor] === '\n') {
    next = cursor + 1;
  } else {
    const newlineIndex = target.indexOf('\n', cursor);
    assisted = newlineIndex - cursor;
    next = newlineIndex + 1;
  }

  if (autoIndent) {
    const indent = /^[ \t]*/.exec(target.slice(next))?.[0] ?? '';
    const atLineStart = next === 0 || target[next - 1] === '\n';
    if (atLineStart && indent.length > 0) {
      next += indent.length;
      assisted += indent.length;
    }
  }

  return {
    ...state,
    typed: state.typed + target.slice(cursor, next),
    cursor: next,
    assisted: state.assisted + assisted,
    startedAt: state.startedAt ?? at,
    finishedAt: completedAt(state, next, at),
  };
}

export function reduceTyping(state: TypingState, action: TypingAction): TypingState {
  switch (action.type) {
    case 'char':
      return typeChar(state, action.char, action.at);
    case 'enter':
      return pressEnter(state, action.autoIndent, action.at);
    case 'backspace':
      if (state.finishedAt !== null || state.cursor === 0) return state;
      return {
        ...state,
        cursor: state.cursor - 1,
        typed: state.typed.slice(0, -1),
      };
    case 'reset':
      return createTypingState(state.target);
    default:
      return state;
  }
}
