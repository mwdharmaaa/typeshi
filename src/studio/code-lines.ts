import { tokenize } from '@shared/tokenize';
import type { TokenType } from '@shared/tokenize';

export type CodeChar = {
  char: string;
  type: TokenType;
};

export type CodeLine = {
  number: number;
  offset: number;
  chars: CodeChar[];
};

export function buildCodeLines(code: string, language: string): CodeLine[] {
  const types = new Array<TokenType>(code.length).fill('plain');

  for (const token of tokenize(code, language)) {
    for (let index = token.start; index < token.end && index < types.length; index += 1) {
      types[index] = token.type;
    }
  }

  const lines: CodeLine[] = [];
  let offset = 0;

  code.split('\n').forEach((text, lineIndex) => {
    const chars = text.split('').map((char, charIndex) => ({
      char,
      type: types[offset + charIndex] ?? 'plain',
    }));

    lines.push({ number: lineIndex + 1, offset, chars });
    offset += text.length + 1;
  });

  return lines;
}

export function codeClass(type: TokenType): string {
  return `tok-${type}`;
}
