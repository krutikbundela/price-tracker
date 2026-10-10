// Validate raw JSON before native parsing: no last-key-wins, bad UTF8 or depth escape.
export function parseJson(input: string | Uint8Array, byteLimit = 65536): unknown {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  if (bytes.length > byteLimit) throw new Error('JSON size bound');
  const source = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  let at = 0;
  const whitespace = () => {
    while (/[\t\r\n ]/.test(source[at] ?? '\u0000')) at++;
  };
  const string = (): string => {
    const start = at++;
    while (at < source.length) {
      const char = source[at++];
      if (char === '\\') {
        at++;
        continue;
      }
      if (char === '"') {
        const result: unknown = JSON.parse(source.slice(start, at));
        if (typeof result !== 'string') throw new Error('Invalid JSON string');
        return result;
      }
    }
    throw new Error('Unterminated JSON string');
  };
  const value = (depth: number): void => {
    if (depth > 64) throw new Error('JSON depth bound');
    whitespace();
    const char = source[at];
    if (char === '"') {
      string();
      return;
    }
    if (char === '{' || char === '[') {
      at++;
      whitespace();
      const close = char === '{' ? '}' : ']';
      const keys = new Set<string>();
      if (source[at] === close) {
        at++;
        return;
      }
      while (true) {
        whitespace();
        if (char === '{') {
          if (source[at] !== '"') throw new Error('Invalid JSON key');
          const key = string();
          if (keys.has(key)) throw new Error('Duplicate JSON key');
          keys.add(key);
          whitespace();
          if (source[at++] !== ':') throw new Error('Invalid JSON separator');
        }
        value(depth + 1);
        whitespace();
        if (source[at] === close) {
          at++;
          return;
        }
        if (source[at++] !== ',') throw new Error('Invalid JSON separator');
      }
    }
    const token = /^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(
      source.slice(at),
    )?.[0];
    if (!token) throw new Error('Invalid JSON token');
    if (/^[-\d]/.test(token) && !Number.isFinite(Number(token)))
      throw new Error('Nonfinite JSON number');
    at += token.length;
  };
  value(0);
  whitespace();
  if (at !== source.length) throw new Error('Trailing JSON bytes');
  const parsed: unknown = JSON.parse(source);
  return parsed;
}
