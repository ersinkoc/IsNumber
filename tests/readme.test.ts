import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isNumber, isNumberLoose, isNumberStrict } from '../src/index';

// Keeps the README's documented results in sync with the implementation.
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const evaluate = (source: string, options?: string): unknown =>
  // eslint-disable-next-line @typescript-eslint/no-implied-eval -- evaluates the README's code examples
  new Function(
    'isNumber',
    'isNumberStrict',
    'isNumberLoose',
    `const options = ${options ?? 'undefined'}; return ${source};`
  )(isNumber, isNumberStrict, isNumberLoose);

describe('README', () => {
  it('every `call; // true|false` example holds', () => {
    const examples: [string, string | undefined, boolean][] = [];
    let options: string | undefined;
    for (const line of readme.split('\n')) {
      if (line.startsWith('```')) options = undefined;
      const declared = /^const options = (\{.*\});$/.exec(line);
      if (declared) options = declared[1];
      const example = /^(isNumber\w*\(.*\));\s*\/\/ (true|false)\b/.exec(line);
      if (example?.[1] && example[2]) examples.push([example[1], options, example[2] === 'true']);
    }
    expect(examples.length).toBeGreaterThan(30);
    for (const [source, opts, expected] of examples) {
      expect(evaluate(source, opts), `${source} with options ${opts}`).toBe(expected);
    }
  });

  it('the accepted/rejected string table holds', () => {
    const start = readme.indexOf('| Accepted | Rejected |');
    expect(start).toBeGreaterThan(-1);
    const rows = readme.slice(start).split('\n\n')[0]?.split('\n').slice(2) ?? [];
    let count = 0;
    for (const row of rows) {
      const [, accepted = '', rejected = ''] = row.split('|');
      for (const [cell, expected] of [
        [accepted, true],
        [rejected, false],
      ] as const) {
        for (const literal of cell.match(/'[^']*'/g) ?? []) {
          const value = evaluate(literal);
          expect(isNumber(value, { allowCoercion: true }), literal).toBe(expected);
          count++;
        }
      }
    }
    expect(count).toBeGreaterThan(25);
  });

  it('the comparison table matches this package', () => {
    const start = readme.indexOf('| Input | `isNumber` | `isNumberLoose` |');
    const rows = readme.slice(start).split('\n\n')[0]?.split('\n').slice(2) ?? [];
    expect(rows.length).toBe(6);
    for (const row of rows) {
      const [, input = '', strict = '', loose = ''] = row.split('|').map((cell) => cell.trim());
      const value = evaluate(input.replace(/`/g, ''));
      expect(isNumber(value), input).toBe(strict === 'true');
      expect(isNumberLoose(value), input).toBe(loose === 'true');
    }
  });
});
