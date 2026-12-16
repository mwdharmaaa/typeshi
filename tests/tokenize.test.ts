import assert from 'node:assert/strict';
import test from 'node:test';
import { tokenize, tokenTypeAt } from '../shared/tokenize.ts';

function typesOf(code: string, language = ''): string[] {
  return tokenize(code, language).map((token) => token.type);
}

test('typescript keywords, strings and comments are classified', () => {
  const code = "const title = 'hello'; // greeting";
  const tokens = tokenize(code, 'ts');

  assert.equal(tokens[0]?.type, 'keyword');
  assert.ok(tokens.some((token) => token.type === 'string'));
  assert.ok(tokens.some((token) => token.type === 'comment'));
  assert.equal(tokenTypeAt(tokens, 0), 'keyword');
  assert.equal(tokenTypeAt(tokens, code.indexOf('hello')), 'string');
});

test('function calls are detected and uppercase identifiers become types', () => {
  assert.deepEqual(typesOf('render()'), ['fn', 'punct', 'punct']);
  assert.deepEqual(typesOf('Response'), ['type']);
});

test('hash comments apply to python but not to css colors', () => {
  assert.deepEqual(typesOf('# note', 'py'), ['comment']);
  assert.equal(typesOf('a { color: #fff; }', 'css').includes('comment'), false);
});

test('every character covered by one token in order', () => {
  const code = 'export function run<T>(value: T): T {\n  return value;\n}\n';
  const tokens = tokenize(code, 'ts');
  let position = 0;

  for (const token of tokens) {
    assert.equal(token.start, position);
    assert.ok(token.end > token.start);
    position = token.end;
  }

  assert.equal(position, code.length);
});

test('unclosed strings and comments stop at the end of the input', () => {
  const string = tokenize("const a = 'unterminated", 'ts');
  const comment = tokenize('/* still open', 'ts');

  assert.equal(string.at(-1)?.type, 'string');
  assert.equal(string.at(-1)?.end, "const a = 'unterminated".length);
  assert.equal(comment.at(-1)?.type, 'comment');
  assert.equal(comment.at(-1)?.end, '/* still open'.length);
});
