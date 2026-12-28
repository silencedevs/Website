const TOKENS = /("[^"]*")|(\bgame\b)|((?<=:)\w+)|(\w+(?=\())|([()])|[^"\w()]+|\w+/g;
const BRACKET_LEVELS = 2;

export interface Token {
  text: string;
  kind?: string;
}

export function highlight(code: string): Token[] {
  let depth = 0;

  return [...code.matchAll(TOKENS)].map(([text, string, global, method, call, bracket]) => {
    if (string) return { text, kind: 'string' };
    if (global) return { text, kind: 'global' };
    if (method) return { text, kind: 'method' };
    if (call) return { text, kind: 'function' };
    if (!bracket) return { text };

    if (bracket === ')') depth -= 1;
    const level = depth % BRACKET_LEVELS;
    if (bracket === '(') depth += 1;
    return { text, kind: `bracket-${level}` };
  });
}
