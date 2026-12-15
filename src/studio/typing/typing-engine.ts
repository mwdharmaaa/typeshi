export type TypingState = {
  target: string;
  cursor: number;
  assisted: number;
  errors: number;
  errorSeq: number;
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
    cursor: 0,
    assisted: 0,
    errors: 0,
    errorSeq: 0,
    startedAt: null,
    finishedAt: null,
  };
}

export function isTypingComplete(state: TypingState): boolean {
  return state.target.length > 0 && state.cursor >= state.target.length;
}

function fail(state: TypingState, at: number): TypingState {
  return {
    ...state,
    errors: state.errors + 1,
    errorSeq: state.errorSeq + 1,
    startedAt: state.startedAt ?? at,
  };
}

function advance(state: TypingState, nextCursor: number, assisted: number, at: number): TypingState {
  const finished = state.target.length > 0 && nextCursor >= state.target.length;

  return {
    ...state,
    cursor: nextCursor,
    assisted: state.assisted + assisted,
    startedAt: state.startedAt ?? at,
    finishedAt: finished ? at : null,
  };
}

function typeChar(state: TypingState, char: string, at: number): TypingState {
  if (state.finishedAt !== null || char.length === 0) return state;
  if (state.target[state.cursor] !== char) return fail(state, at);
  return advance(state, state.cursor + 1, 0, at);
}

function pressEnter(state: TypingState, autoIndent: boolean, at: number): TypingState {
  if (state.finishedAt !== null) return state;

  const { target, cursor } = state;
  let next = cursor;
  let assisted = 0;

  if (target[cursor] === '\n') {
    next = cursor + 1;
  } else if (autoIndent && /^[ \t]*\n/.test(target.slice(cursor))) {
    const newlineIndex = target.indexOf('\n', cursor);
    assisted = newlineIndex - cursor;
    next = newlineIndex + 1;
  } else {
    return fail(state, at);
  }

  if (autoIndent) {
    const indent = /^[ \t]*/.exec(target.slice(next))?.[0] ?? '';
    const atLineStart = next === 0 || target[next - 1] === '\n';
    if (atLineStart && indent.length > 0) {
      next += indent.length;
      assisted += indent.length;
    }
  }

  return advance(state, next, assisted, at);
}

export function reduceTyping(state: TypingState, action: TypingAction): TypingState {
  switch (action.type) {
    case 'char':
      return typeChar(state, action.char, action.at);
    case 'enter':
      return pressEnter(state, action.autoIndent, action.at);
    case 'backspace':
      if (state.finishedAt !== null || state.cursor === 0) return state;
      return { ...state, cursor: state.cursor - 1 };
    case 'reset':
      return createTypingState(state.target);
    default:
      return state;
  }
}
