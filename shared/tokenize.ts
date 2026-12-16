export type TokenType =
  | 'plain'
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'fn'
  | 'type'
  | 'punct';

export type Token = {
  type: TokenType;
  start: number;
  end: number;
};

const KEYWORDS = new Set([
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'chan',
  'class',
  'const',
  'continue',
  'defer',
  'def',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'export',
  'extends',
  'fallthrough',
  'false',
  'finally',
  'for',
  'from',
  'func',
  'function',
  'go',
  'if',
  'import',
  'in',
  'interface',
  'let',
  'map',
  'new',
  'nil',
  'null',
  'package',
  'range',
  'return',
  'select',
  'static',
  'struct',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'var',
  'void',
  'while',
  'with',
  'yield',
]);

const HASH_COMMENT_LANGUAGES = new Set([
  'py',
  'python',
  'sh',
  'bash',
  'zsh',
  'yaml',
  'yml',
  'toml',
  'rb',
  'ruby',
  'ps1',
]);

const IDENTIFIER = /[A-Za-z_$][A-Za-z0-9_$]*/y;
const NUMBER = /(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/y;

function isIdentifierStart(char: string): boolean {
  return /[A-Za-z_$]/.test(char);
}

export function tokenize(code: string, language = ''): Token[] {
  const tokens: Token[] = [];
  const lang = language.toLowerCase();
  const hashComments = HASH_COMMENT_LANGUAGES.has(lang);
  let index = 0;

  const push = (type: TokenType, start: number, end: number): void => {
    tokens.push({ type, start, end });
  };

  while (index < code.length) {
    const char = code[index] ?? '';
    const next = code[index + 1] ?? '';

    if (char === '/' && next === '/') {
      const end = code.indexOf('\n', index);
      const stop = end === -1 ? code.length : end;
      push('comment', index, stop);
      index = stop;
      continue;
    }

    if (char === '/' && next === '*') {
      const end = code.indexOf('*/', index + 2);
      const stop = end === -1 ? code.length : end + 2;
      push('comment', index, stop);
      index = stop;
      continue;
    }

    if (char === '#' && hashComments) {
      const end = code.indexOf('\n', index);
      const stop = end === -1 ? code.length : end;
      push('comment', index, stop);
      index = stop;
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      let cursor = index + 1;
      while (cursor < code.length) {
        const current = code[cursor];
        if (current === '\\') {
          cursor += 2;
          continue;
        }
        if (current === char) {
          cursor += 1;
          break;
        }
        cursor += 1;
      }
      push('string', index, Math.min(cursor, code.length));
      index = Math.min(cursor, code.length);
      continue;
    }

    if (/\d/.test(char)) {
      NUMBER.lastIndex = index;
      const match = NUMBER.exec(code);
      if (match) {
        push('number', index, index + match[0].length);
        index += match[0].length;
        continue;
      }
    }

    if (isIdentifierStart(char)) {
      IDENTIFIER.lastIndex = index;
      const match = IDENTIFIER.exec(code);
      const word = match ? match[0] : char;
      const end = index + word.length;
      let cursor = end;
      while (cursor < code.length && code[cursor] === ' ') cursor += 1;
      const following = code[cursor];

      if (KEYWORDS.has(word)) {
        push('keyword', index, end);
      } else if (following === '(') {
        push('fn', index, end);
      } else if (/^[A-Z]/.test(word)) {
        push('type', index, end);
      } else {
        push('plain', index, end);
      }
      index = end;
      continue;
    }

    if (/\s/.test(char)) {
      push('plain', index, index + 1);
      index += 1;
      continue;
    }

    push('punct', index, index + 1);
    index += 1;
  }

  return tokens;
}

export function tokenTypeAt(tokens: Token[], position: number): TokenType {
  let low = 0;
  let high = tokens.length - 1;

  while (low <= high) {
    const middle = (low + high) >> 1;
    const token = tokens[middle];
    if (!token) break;
    if (position < token.start) high = middle - 1;
    else if (position >= token.end) low = middle + 1;
    else return token.type;
  }

  return 'plain';
}
