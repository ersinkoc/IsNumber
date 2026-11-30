# @oxog/isnumber

> A strict, fast, zero-dependency utility for checking JavaScript numbers

[![npm version](https://img.shields.io/npm/v/@oxog/isnumber.svg)](https://www.npmjs.com/package/@oxog/isnumber)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-green.svg)](https://www.npmjs.com/package/@oxog/isnumber?activeTab=dependencies)

## Installation

```bash
npm install @oxog/isnumber
```

```bash
yarn add @oxog/isnumber
```

```bash
pnpm add @oxog/isnumber
```

## Usage

```typescript
import { isNumber, isNumberStrict, isNumberLoose } from '@oxog/isnumber';

// Default behavior (strict)
isNumber(5);              // true
isNumber('5');            // false
isNumber(new Number(5));  // false
isNumber(NaN);            // false
isNumber(Infinity);       // false

// With options
isNumber('5', { allowCoercion: true });           // true
isNumber(new Number(5), { allowBoxed: true });    // true

// Convenience functions
isNumberStrict(5);        // true - only primitive finite numbers
isNumberLoose('5');       // true - also allows boxed numbers and decimal strings
```

## API

### `isNumber(value: unknown, options?: Options | null): boolean`

Returns `true` when `value` is a **finite** number. By default only primitive numbers qualify;
the options widen what is accepted. Omitting `options` (or passing `null`) means "no options".

#### Options

```typescript
interface Options {
  allowBoxed?: boolean;     // Also accept boxed numbers like new Number(5) (default: false)
  allowCoercion?: boolean;  // Also accept decimal numeric strings like '5', '3.14' (default: false)
}
```

### `isNumberStrict(value: unknown): boolean`

Equivalent to `isNumber(value)` with no options. Only accepts primitive finite numbers.

### `isNumberLoose(value: unknown): boolean`

Equivalent to `isNumber(value, { allowBoxed: true, allowCoercion: true })`.

All three functions return a plain `boolean`; they are not TypeScript type guards (a `false`
result does not mean "not a number" — `NaN` is a number), so they never narrow `value`.

## Exact semantics

| Input | default / `isNumberStrict` | `allowBoxed` | `allowCoercion` |
|-------|:-------:|:-------:|:-------:|
| finite primitive number (`0`, `-0`, `3.14`, `Number.MIN_VALUE`, `Number.MAX_VALUE`, unsafe integers) | ✅ | ✅ | ✅ |
| `NaN`, `Infinity`, `-Infinity` | ❌ | ❌ | ❌ |
| boxed number with a finite value (`new Number(5)`, `Object(5)`, subclasses, other realms/iframes) | ❌ | ✅ | ❌ |
| boxed `NaN` / `Infinity` | ❌ | ❌ | ❌ |
| decimal string (see below) | ❌ | ❌ | ✅ |
| any other string | ❌ | ❌ | ❌ |
| everything else: `BigInt` (`5n`), booleans, `null`, `undefined`, arrays (`[1]`, `['1']`), plain objects (even with `valueOf`/`toString`/`Symbol.toPrimitive`), `Date`, `new String('5')`, symbols, functions | ❌ | ❌ | ❌ |

`isNumberLoose` accepts the union of the `allowBoxed` and `allowCoercion` columns.

**Boxed numbers** are identified by their internal number slot, not by `instanceof` or
`valueOf`: a `Number` object from another realm (iframe, `vm`) is accepted, look-alikes such as
`Object.create(Number.prototype)` or `{ [Symbol.toStringTag]: 'Number' }` are rejected, and a
user-defined `valueOf` on a boxed number is never called. The internal value is what gets checked.

**Decimal strings** (with `allowCoercion`): after removing leading and trailing whitespace (the
same characters as `String.prototype.trim`), the string must be an optionally signed ASCII
decimal literal — digits with an optional fraction and an optional exponent — whose value is finite:

```text
[whitespace] [+|-] ( digits [ . [digits] ] | . digits ) [ (e|E) [+|-] digits ] [whitespace]
```

| Accepted | Rejected |
|----------|----------|
| `'42'`, `'-0'`, `'+1'`, `'007'` | `''`, `'   '`, `'\n'`, `'-'`, `'.'`, `'1e'` |
| `'3.14'`, `'.5'`, `'5.'`, `'-.5'` | `'0x1F'`, `'0b101'`, `'0o7'` (non-decimal literals) |
| `'1e3'`, `'1E-3'`, `'.5e1'` | `'1_000'`, `'1,000'`, `'1 000'`, `'5px'`, `'1n'` |
| `' 1 '`, `'\t10\n'`, `' 5'` (trimmed) | `'NaN'`, `'Infinity'`, `'-Infinity'` |
| `'1e308'` | `'1e309'` (overflows to `Infinity`) |
| | `'١٢٣'`, `'１２'` (non-ASCII digits) |

The check does not round-trip or range-check: `'9007199254740993'` is accepted even though
`Number('9007199254740993')` is `9007199254740992`.

## Examples

### Basic Usage

```typescript
// Primitive numbers
isNumber(42);             // true
isNumber(3.14);           // true
isNumber(-0);             // true
isNumber(0);              // true

// Non-finite values
isNumber(NaN);            // false
isNumber(Infinity);       // false
isNumber(-Infinity);      // false

// Non-numbers
isNumber('42');           // false
isNumber(true);           // false
isNumber(null);           // false
isNumber(undefined);      // false
isNumber({});             // false
isNumber([]);             // false
isNumber(5n);             // false
```

### With Coercion

```typescript
const options = { allowCoercion: true };

isNumber('42', options);      // true
isNumber('3.14', options);    // true
isNumber('1e10', options);    // true
isNumber(' 5 ', options);     // true (trimmed)
isNumber('', options);        // false
isNumber('abc', options);     // false
isNumber('0x1F', options);    // false (only decimal strings)
isNumber('NaN', options);     // false
isNumber('Infinity', options); // false
isNumber(['5'], options);     // false (arrays are never coerced)
```

### With Boxed Numbers

```typescript
const options = { allowBoxed: true };

isNumber(new Number(42), options);       // true
isNumber(new Number(0), options);        // true
isNumber(new Number(NaN), options);      // false
isNumber(new Number(Infinity), options); // false
```

## Comparison with Other Libraries

| Input | `isNumber` | `isNumberLoose` | lodash.isnumber 3.0.3 | is-number 7.0.0 |
|-------|:---:|:---:|:---:|:---:|
| `5` | true | true | true | true |
| `NaN` | false | false | **true** | false |
| `Infinity` | false | false | **true** | false |
| `'5'` | false | true | false | true |
| `'0x1F'` | false | false | false | **true** |
| `new Number(5)` | false | true | true | false |

All three have no runtime dependencies. `@oxog/isnumber` ships its own TypeScript declarations
(ESM and CommonJS) and is about 0.8 kB minified (under 0.5 kB gzipped).

## Performance

Every check is a handful of primitive operations; there is no measurable advantage or
disadvantage compared with the libraries above. On Node.js 24, `isNumber`/`isNumberStrict`
run in the same few-nanoseconds-per-call range as lodash.isnumber, and string coercion runs at
about the same speed as is-number (both are dominated by the `Number()` conversion).

Run the benchmark locally (it compares against inlined copies of those libraries' logic):

```bash
npm run benchmark
```

## TypeScript

Type declarations are included for both `import` and `require` consumers:

```typescript
import { isNumber, type Options } from '@oxog/isnumber';

const options: Options = {
  allowBoxed: true,
  allowCoercion: false
};

function processValue(value: unknown): number | null {
  if (isNumber(value, options)) {
    // `value` is still `unknown` here (isNumber returns boolean, not a type guard);
    // Number() converts the accepted number, boxed number or numeric string.
    return Number(value);
  }
  return null;
}
```

## Use Cases

### Form Validation

```typescript
function validateAge(input: unknown): boolean {
  return isNumber(input, { allowCoercion: true }) && 
         Number(input) >= 0 && 
         Number(input) <= 150;
}
```

### API Response Parsing

```typescript
function parseApiResponse(data: unknown): number[] {
  if (!Array.isArray(data)) return [];
  
  return data
    .filter(item => isNumber(item, { allowCoercion: true }))
    .map(Number);
}
```

### Configuration Validation

```typescript
function validateConfig(config: Record<string, unknown>) {
  const errors: string[] = [];
  
  if (!isNumber(config.port, { allowCoercion: true })) {
    errors.push('Port must be a number');
  }
  
  if (!isNumber(config.timeout)) {
    errors.push('Timeout must be a number in milliseconds');
  }
  
  return errors;
}
```

## Contributing

We welcome contributions! Please open an issue or pull request on [GitHub](https://github.com/ersinkoc/IsNumber).

Before submitting, run `npm run check` (lint, typecheck, tests with coverage).

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT © [Ersin Koc](https://github.com/ersinkoc)

---

Made with ❤️ by the OXOG team