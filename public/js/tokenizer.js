/**
 * Compiler-theory symbol tokenizer for SPM calculation.
 *
 * A "symbol" is a compiler token: keyword, identifier, numeric literal,
 * string literal, operator, or punctuation. Whitespace and comments are
 * NOT counted as symbols.
 *
 * To add a language: add its keyword set to KEYWORDS below.
 */

const KEYWORDS = {
  python: new Set([
    'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await',
    'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except',
    'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is',
    'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try',
    'while', 'with', 'yield',
  ]),
  javascript: new Set([
    'async', 'await', 'break', 'case', 'catch', 'class', 'const',
    'continue', 'debugger', 'default', 'delete', 'do', 'else', 'export',
    'extends', 'false', 'finally', 'for', 'function', 'if', 'import',
    'in', 'instanceof', 'let', 'new', 'null', 'of', 'return', 'static',
    'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof',
    'undefined', 'var', 'void', 'while', 'with', 'yield',
  ]),
  golang: new Set([
    'break', 'case', 'chan', 'const', 'continue', 'default', 'defer',
    'else', 'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import',
    'interface', 'map', 'package', 'range', 'return', 'select', 'struct',
    'switch', 'type', 'var',
  ]),
  csharp: new Set([
    'abstract', 'as', 'async', 'await', 'base', 'bool', 'break', 'byte',
    'case', 'catch', 'char', 'checked', 'class', 'const', 'continue',
    'decimal', 'default', 'delegate', 'do', 'double', 'else', 'enum',
    'event', 'explicit', 'extern', 'false', 'finally', 'fixed', 'float',
    'for', 'foreach', 'goto', 'if', 'implicit', 'in', 'int', 'interface',
    'internal', 'is', 'lock', 'long', 'namespace', 'new', 'null', 'object',
    'operator', 'out', 'override', 'params', 'private', 'protected',
    'public', 'readonly', 'ref', 'return', 'sbyte', 'sealed', 'short',
    'sizeof', 'stackalloc', 'static', 'string', 'struct', 'switch', 'this',
    'throw', 'true', 'try', 'typeof', 'uint', 'ulong', 'unchecked',
    'unsafe', 'ushort', 'using', 'var', 'virtual', 'void', 'volatile',
    'while',
  ]),
};

// Alternation order matters — longer/more-specific patterns first.
// Groups: string | number | line-comment | identifier | multi-char-op | single-char-op | punct | whitespace | fallthrough
const TOKEN_RE = new RegExp(
  [
    String.raw`("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\`(?:[^\`\\]|\\.)*\`)`, // 1: string
    String.raw`(\d+(?:\.\d+)?)`,                                              // 2: number
    String.raw`(\/\/[^\n]*|#[^\n]*)`,                                         // 3: line comment
    String.raw`([A-Za-z_]\w*)`,                                               // 4: identifier/keyword
    String.raw`(===|!==|==|!=|<=|>=|=>|->|\+\+|--|&&|\|\||<<|>>|\.\.\.)`,    // 5: multi-char operators
    String.raw`([+\-*/%&|^~!<>=?:@])`,                                        // 6: single-char operators
    String.raw`([{}()\[\];,.])`,                                               // 7: punctuation
    String.raw`(\s+)`,                                                         // 8: whitespace (skip)
    String.raw`(.)`,                                                           // 9: fallthrough (skip)
  ].join('|'),
  'g'
);

/**
 * Tokenize a code string, returning an array of token objects.
 * Each token: { type, value, start, end }
 */
export function tokenize(code, langId) {
  const keywords = KEYWORDS[langId] || new Set();
  const tokens = [];
  TOKEN_RE.lastIndex = 0;

  let match;
  while ((match = TOKEN_RE.exec(code)) !== null) {
    const [full, str, num, comment, ident, multiOp, singleOp, punct, ws] = match;
    if (ws || comment || match[9]) continue; // skip whitespace, comments, fallthrough

    let type;
    if (str)     type = 'string';
    else if (num)     type = 'number';
    else if (ident)   type = keywords.has(ident) ? 'keyword' : 'identifier';
    else if (multiOp) type = 'operator';
    else if (singleOp)type = 'operator';
    else if (punct)   type = 'punctuation';
    else continue;

    tokens.push({ type, value: full, start: match.index, end: match.index + full.length });
  }

  return tokens;
}

/**
 * Count the number of fully-correctly-typed symbols in source[0..upToIndex].
 * A symbol is "correct" if every character in its range is marked correct.
 */
export function countCorrectSymbols(source, typed, upToIndex, langId) {
  if (upToIndex === 0) return 0;
  const prefix = source.slice(0, upToIndex);
  const tokens = tokenize(prefix, langId);

  return tokens.filter(tok =>
    tok.end <= upToIndex &&
    Array.from({ length: tok.end - tok.start }, (_, i) => tok.start + i)
      .every(i => typed[i]?.correct)
  ).length;
}
