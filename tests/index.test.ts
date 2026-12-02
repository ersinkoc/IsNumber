import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import isNumberDefault, {
  isNumber,
  isNumberLoose,
  isNumberStrict,
  type Options,
} from '../src/index';

/**
 * Expected results per mode, in this order:
 *   strict   isNumber(value) and isNumberStrict(value)
 *   boxed    isNumber(value, { allowBoxed: true })
 *   coerce   isNumber(value, { allowCoercion: true })
 *   loose    isNumberLoose(value) and isNumber(value, { allowBoxed: true, allowCoercion: true })
 */
type Row = [
  label: string,
  value: unknown,
  strict: boolean,
  boxed: boolean,
  coerce: boolean,
  loose: boolean,
];

const T = true;
const F = false;

const num = (label: string, value: number, ok: boolean): Row => [label, value, ok, ok, ok, ok];
const str = (value: string, ok: boolean, label = JSON.stringify(value)): Row => [
  label,
  value,
  F,
  F,
  ok,
  ok,
];
const box = (label: string, value: unknown, ok: boolean): Row => [label, value, F, ok, F, ok];
const never = (label: string, value: unknown): Row => [label, value, F, F, F, F];

class MyNumber extends Number {}

function boxedWithValueOf(n: number, valueOf: () => unknown): unknown {
  const boxed = new Number(n);
  Object.defineProperty(boxed, 'valueOf', { value: valueOf });
  return boxed;
}

const table: Row[] = [
  // Primitive numbers: accepted in every mode when finite.
  num('0', 0, T),
  num('-0', -0, T),
  num('1', 1, T),
  num('-1', -1, T),
  num('3.14', 3.14, T),
  num('1e10', 1e10, T),
  num('1e-10', 1e-10, T),
  num('Number.MAX_SAFE_INTEGER', Number.MAX_SAFE_INTEGER, T),
  num('Number.MIN_SAFE_INTEGER', Number.MIN_SAFE_INTEGER, T),
  num('Number.MAX_SAFE_INTEGER + 2', Number.MAX_SAFE_INTEGER + 2, T),
  num('Number.MAX_VALUE', Number.MAX_VALUE, T),
  num('-Number.MAX_VALUE', -Number.MAX_VALUE, T),
  num('Number.MIN_VALUE', Number.MIN_VALUE, T),
  num('Number.EPSILON', Number.EPSILON, T),
  num('NaN', NaN, F),
  num('Infinity', Infinity, F),
  num('-Infinity', -Infinity, F),

  // Decimal strings: accepted only with allowCoercion.
  str('0', T),
  str('-0', T),
  str('42', T),
  str('3.14', T),
  str('-3.14', T),
  str('+1', T),
  str('.5', T),
  str('-.5', T),
  str('5.', T),
  str('007', T),
  str('1e3', T),
  str('1E3', T),
  str('1e+3', T),
  str('1e-3', T),
  str('.5e1', T),
  str('9007199254740993', T),
  str('1e308', T),
  str(' 1 ', T),
  str('\t10\n', T),
  str(' 5 ', T, 'NBSP/em-space around 5'),
  str('﻿5', T, 'BOM before 5'),
  str(' ' + '5' + ' ', T, 'line/paragraph separators around 5'),

  // Strings Number() might accept or that look numeric, but are rejected.
  str('', F),
  str('   ', F),
  str('\n', F),
  str('\t\r\n ', F),
  str('-', F),
  str('+', F),
  str('.', F),
  str('-.', F),
  str('e3', F),
  str('1e', F),
  str('1e3.5', F),
  str('1.2.3', F),
  str('+-1', F),
  str('--1', F),
  str('abc', F),
  str('5px', F),
  str('1,000', F),
  str('1 000', F),
  str('1_000', F),
  str('1n', F),
  str('NaN', F),
  str('Infinity', F),
  str('-Infinity', F),
  str('+Infinity', F),
  str('infinity', F),
  str('1e309', F),
  str('-1e309', F),
  str('0x1F', F),
  str('0X1F', F),
  str('-0x1F', F),
  str('+0x1F', F),
  str(' 0x1F ', F),
  str('0b101', F),
  str('0B101', F),
  str('-0b101', F),
  str('0o7', F),
  str('0O7', F),
  str('+0o7', F),
  str('١٢٣', F, 'Arabic-Indic digits ١٢٣'),
  str('１２', F, 'full-width digits １２'),
  str('२', F, 'Devanagari digit २'),
  str('5\u0000', F, '5 followed by NUL'),

  // Boxed numbers: accepted only with allowBoxed, judged by their internal value.
  box('new Number(5)', new Number(5), T),
  box('new Number(0)', new Number(0), T),
  box('new Number(-0)', new Number(-0), T),
  box('new Number(-3.14)', new Number(-3.14), T),
  box('Object(5)', Object(5), T),
  box('subclass of Number', new MyNumber(5), T),
  box('Number from another realm (vm)', runInNewContext('new Number(5)'), T),
  box(
    'new Number(5) with valueOf -> NaN',
    boxedWithValueOf(5, () => NaN),
    T
  ),
  box(
    'new Number(NaN) with valueOf -> 5',
    boxedWithValueOf(NaN, () => 5),
    F
  ),
  box('new Number(NaN)', new Number(NaN), F),
  box('new Number(Infinity)', new Number(Infinity), F),
  box('new Number(-Infinity)', new Number(-Infinity), F),
  never('Object.create(Number.prototype)', Object.create(Number.prototype)),
  never(
    'Object.create(Number.prototype) with valueOf -> 5',
    Object.assign(Object.create(Number.prototype) as object, { valueOf: () => 5 })
  ),
  never('object tagged as Number', { [Symbol.toStringTag]: 'Number', valueOf: () => 5 }),
  never('Proxy around new Number(5)', new Proxy(new Number(5), {})),
  never('new String("5")', new String('5')),
  never('new Boolean(true)', new Boolean(true)),
  never('Object(5n)', Object(BigInt(5))),

  // Everything else is never a number, whatever it coerces to.
  never('BigInt 5n', BigInt(5)),
  never('BigInt 0n', BigInt(0)),
  never('null', null),
  never('undefined', undefined),
  never('true', true),
  never('false', false),
  never('[]', []),
  never('[1]', [1]),
  never("['1']", ['1']),
  never('[[1]]', [[1]]),
  never('{}', {}),
  never('Object.create(null)', Object.create(null)),
  never('{ valueOf: () => 5 }', { valueOf: () => 5 }),
  never("{ toString: () => '5' }", { toString: () => '5' }),
  never('{ [Symbol.toPrimitive]: () => 5 }', { [Symbol.toPrimitive]: () => 5 }),
  never('new Date()', new Date(0)),
  never('new Date(NaN)', new Date(NaN)),
  never('Symbol()', Symbol('test')),
  never('function', () => 1),
  never('RegExp', /1/),
  never('Float64Array [1]', new Float64Array([1])),
  never('Map', new Map()),
];

describe('behavior table', () => {
  const boxedOptions: Options = { allowBoxed: true };
  const coerceOptions: Options = { allowCoercion: true };
  const bothOptions: Options = { allowBoxed: true, allowCoercion: true };

  it.each(table)('%s', (_label, value, strict, boxed, coerce, loose) => {
    expect(isNumber(value)).toBe(strict);
    expect(isNumberStrict(value)).toBe(strict);
    expect(isNumber(value, {})).toBe(strict);
    expect(isNumber(value, { allowBoxed: false, allowCoercion: false })).toBe(strict);
    expect(isNumber(value, boxedOptions)).toBe(boxed);
    expect(isNumber(value, coerceOptions)).toBe(coerce);
    expect(isNumber(value, bothOptions)).toBe(loose);
    expect(isNumberLoose(value)).toBe(loose);
  });
});

describe('string coercion semantics', () => {
  // The README promises: after trimming whitespace, the string must be an optionally signed
  // ASCII decimal literal (digits, optional fraction, optional exponent) with a finite value.
  const decimal = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
  const spec = (s: string): boolean => decimal.test(s.trim()) && Number.isFinite(Number(s));

  it('matches the documented grammar for generated strings', () => {
    const alphabet = [
      '0',
      '1',
      '9',
      '.',
      'e',
      'E',
      '+',
      '-',
      ' ',
      '\t',
      'x',
      'b',
      'o',
      'n',
      '_',
      ',',
      'I',
      ' ',
      '١',
    ];
    let seed = 0x2f6e2b1;
    const random = (): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x80000000;
    };
    let accepted = 0;
    for (let i = 0; i < 20000; i++) {
      let s = '';
      const length = Math.floor(random() * 7);
      for (let j = 0; j < length; j++) s += alphabet[Math.floor(random() * alphabet.length)];
      const expected = spec(s);
      if (expected) accepted++;
      expect(isNumber(s, { allowCoercion: true }), JSON.stringify(s)).toBe(expected);
    }
    // Guard against a vacuous run where the generator never produces a valid number.
    expect(accepted).toBeGreaterThan(500);
  });

  it('handles very long inputs in linear time', () => {
    const started = Date.now();
    expect(isNumber(' '.repeat(1_000_000) + 'x', { allowCoercion: true })).toBe(false);
    expect(isNumber('1'.repeat(1_000_000), { allowCoercion: true })).toBe(false); // Infinity
    expect(isNumber('0.' + '1'.repeat(1_000_000), { allowCoercion: true })).toBe(true);
    expect(Date.now() - started).toBeLessThan(1000);
  });
});

describe('options handling', () => {
  it('treats missing, null and non-object options as no options', () => {
    for (const options of [undefined, null, 0, 1, 'x', true]) {
      expect(isNumber(5, options as Options)).toBe(true);
      expect(isNumber('5', options as Options)).toBe(false);
      expect(isNumber(new Number(5), options as Options)).toBe(false);
    }
  });

  it('works as an Array#filter callback (index passed as options)', () => {
    // TypeScript rejects the index as `Options`; plain JavaScript callers do this, though.
    const callback = isNumber as (value: unknown, index: unknown) => boolean;
    expect([1, '2', NaN, new Number(3), 4].filter(callback)).toEqual([1, 4]);
  });

  it('accepts explicitly undefined option values', () => {
    const options: Options = { allowBoxed: undefined, allowCoercion: undefined };
    expect(isNumber('5', options)).toBe(false);
  });

  it('does not call user code on boxed numbers', () => {
    let calls = 0;
    const boxed = new Number(5);
    Object.defineProperty(boxed, 'valueOf', {
      value: () => {
        calls++;
        return 5;
      },
    });
    expect(isNumber(boxed, { allowBoxed: true })).toBe(true);
    expect(calls).toBe(0);
  });

  it('returns false instead of throwing for objects whose inspection throws', () => {
    const { proxy, revoke } = Proxy.revocable(new Number(5), {});
    revoke();
    const hostile: unknown[] = [
      proxy,
      {
        get [Symbol.toStringTag](): string {
          throw new Error('boom');
        },
      },
      new Proxy(
        {},
        {
          getPrototypeOf(): object {
            throw new Error('trap');
          },
        }
      ),
    ];
    for (const value of hostile) {
      expect(isNumber(value, { allowBoxed: true })).toBe(false);
      expect(isNumberLoose(value)).toBe(false);
    }
  });
});

describe('exports', () => {
  it('default export is isNumber', () => {
    expect(isNumberDefault).toBe(isNumber);
  });
});
