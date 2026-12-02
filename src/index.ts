/**
 * Options for the isNumber function
 */
export interface Options {
  /**
   * Also accept boxed numbers such as `new Number(5)` whose internal value is finite.
   * @default false
   */
  allowBoxed?: boolean | undefined;
  /**
   * Also accept strings that, after trimming whitespace, are an optionally signed ASCII
   * decimal literal (e.g. `'5'`, `'-0.5'`, `'.5'`, `'1e3'`) with a finite value.
   * Hex/binary/octal literals, `'Infinity'`, numeric separators and empty strings are rejected.
   * @default false
   */
  allowCoercion?: boolean | undefined;
}

const LOOSE: Options = { allowBoxed: true, allowCoercion: true };

// Number() also understands 0x/0o/0b literals; they are rejected so only decimal strings pass.
// `\s` matches exactly the whitespace Number() and String#trim() skip. Signed forms ('-0x1F')
// are already NaN for Number(), so no sign is needed here.
const NON_DECIMAL_PREFIX = /^\s*0[xXoObB]/;

// eslint-disable-next-line @typescript-eslint/unbound-method -- intrinsic captured once and always invoked with .call()
const numberValueOf = Number.prototype.valueOf;
// eslint-disable-next-line @typescript-eslint/unbound-method -- intrinsic captured once and always invoked with .call()
const objectToString = Object.prototype.toString;

function isDecimalString(value: string): boolean {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return false;
  }
  // Number('') and Number('   ') are 0, but blank strings are not numbers.
  if (n === 0 && value.trim() === '') {
    return false;
  }
  const first = value.charCodeAt(0);
  if (first === 48 /* 0 */) {
    // Lower-case the next char: 0x / 0o / 0b (either case) mark a non-decimal literal.
    const next = value.charCodeAt(1) | 0x20;
    return next !== 120 /* x */ && next !== 111 /* o */ && next !== 98 /* b */;
  }
  // Starts with 1-9: decimal. Otherwise (sign, dot or leading whitespace) use the regex.
  return (first > 48 && first <= 57) || !NON_DECIMAL_PREFIX.test(value);
}

function isFiniteBoxedNumber(value: object): boolean {
  // Any throw below simply means "not a boxed number": a predicate answers, it never throws.
  try {
    // Cheap pre-filter so ordinary objects and arrays never reach the throwing brand check below.
    // `instanceof` covers this realm; the [[Class]] tag covers Number objects from other realms.
    // Both can run user code (proxy traps, a Symbol.toStringTag getter) and throw, e.g. for a
    // revoked proxy.
    if (!(value instanceof Number) && objectToString.call(value) !== '[object Number]') {
      return false;
    }
    // Brand check: the intrinsic Number.prototype.valueOf succeeds only on objects that carry a
    // number internal slot (any realm, subclasses included) and never runs user-defined code.
    // It throws a TypeError for look-alikes such as Object.create(Number.prototype).
    return Number.isFinite(numberValueOf.call(value));
  } catch {
    return false;
  }
}

/**
 * Checks if a value is a finite number
 *
 * @param value - The value to check
 * @param options - Optional configuration; `null`/`undefined` mean "no options"
 * @returns true if the value is a finite number (or an accepted representation of one)
 *
 * @example
 * ```ts
 * isNumber(5) // true
 * isNumber('5') // false
 * isNumber('5', { allowCoercion: true }) // true
 * isNumber(new Number(5)) // false
 * isNumber(new Number(5), { allowBoxed: true }) // true
 * isNumber(NaN) // false
 * isNumber(Infinity) // false
 * ```
 */
export function isNumber(value: unknown, options?: Options | null): boolean {
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }
  if (options == null) {
    return false;
  }
  if (typeof value === 'string') {
    return options.allowCoercion ? isDecimalString(value) : false;
  }
  if (options.allowBoxed && typeof value === 'object' && value !== null) {
    return isFiniteBoxedNumber(value);
  }
  return false;
}

/**
 * Strict version of isNumber (no options)
 * Only accepts primitive finite numbers
 *
 * @param value - The value to check
 * @returns true if the value is a finite primitive number
 *
 * @example
 * ```ts
 * isNumberStrict(5) // true
 * isNumberStrict('5') // false
 * isNumberStrict(new Number(5)) // false
 * ```
 */
export function isNumberStrict(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Loose version of isNumber (all options enabled)
 * Accepts primitive numbers, boxed numbers, and decimal numeric strings
 *
 * @param value - The value to check
 * @returns true if the value can be considered a finite number
 *
 * @example
 * ```ts
 * isNumberLoose(5) // true
 * isNumberLoose('5') // true
 * isNumberLoose(new Number(5)) // true
 * isNumberLoose('abc') // false
 * ```
 */
export function isNumberLoose(value: unknown): boolean {
  return isNumber(value, LOOSE);
}

// Default export
export default isNumber;
