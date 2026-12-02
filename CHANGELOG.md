# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.2] - 2026-12-02

### Fixed
- The README understated the package size: since the 1.2.0 tsup build (which keeps function
  names) the minified ESM build is about 1 kB (about 0.5 kB gzipped), not "about 0.8 kB
  (under 0.5 kB gzipped)". The README now states the measured size and a test keeps it in
  sync. The code is unchanged.

## [1.2.1] - 2026-12-02

### Fixed
- With `allowBoxed` (and in `isNumberLoose`), objects whose inspection throws — a revoked
  `Proxy` (such as a finalized immer draft), a proxy with a throwing `getPrototypeOf` trap,
  or an object with a throwing `Symbol.toStringTag` getter — made the check throw instead of
  returning `false`.

## [1.2.0] - 2026-12-02

### Changed
- `engines.node` is now `>=18` (was `>=14`), the oldest Node.js version CI tests. The
  code itself is unchanged (still ES2015 syntax); npm only warns on older versions unless
  `engine-strict` is set.
- The build is now tsup instead of two `tsc` runs. `dist/index.js` (ESM), `dist/index.cjs`
  (CommonJS) and their declarations keep their names and exports; `dist/index.d.cts` is a
  real CommonJS declaration file instead of a copy of the ESM one, and the top-level
  `types` field points to it (matching `main`). The JavaScript files no longer carry the
  JSDoc comments (the declarations still do).

### Internal
- Tooling: adopted oxog-standard (ESLint 10 with typescript-eslint
  recommended-type-checked, TypeScript 5.9 with the shared strict base config, managed CI
  and Trusted Publishing release workflows, packed-archive checks with publint and Are The
  Types Wrong).

## [1.1.0] - 2026-11-30

This release includes the previously unreleased octal/binary fix that was listed under
"Unreleased" and never published.

### Fixed
- `allowCoercion` now rejects hexadecimal (`'0x1F'`), binary (`'0b101'`) and octal (`'0o7'`)
  strings. The published 1.0.2 build still accepted all three (despite the 1.0.2 entry below),
  because `Number()` parses them; only decimal strings are accepted now.
- `allowBoxed` no longer throws a `TypeError` for objects that inherit from `Number.prototype`
  without being numbers (e.g. `Object.create(Number.prototype)`, or a `Proxy` around a
  `Number`); they are rejected.
- `allowBoxed` no longer accepts look-alike objects such as
  `Object.assign(Object.create(Number.prototype), { valueOf: () => 5 })`.
- `allowBoxed` now accepts `Number` objects created in another realm (iframes, `vm` contexts),
  which `instanceof Number` missed.
- `allowBoxed` checks a boxed number's internal value and no longer calls a user-defined
  `valueOf`, so `new Number(5)` with an overridden `valueOf` is judged as `5`.
- `isNumber(value, null)` no longer throws; `null` is treated like "no options". Non-object
  second arguments (e.g. the index when passed directly to `Array#filter`) are ignored.
- TypeScript users with `"module": "node16"` (or TypeScript < 5.8 with `nodenext`) can now
  `require` the package: CommonJS consumers get `dist/index.d.cts` instead of an ES-module
  declaration file that failed with TS1471.

### Changed
- `Options` properties accept `undefined` explicitly (works with `exactOptionalPropertyTypes`),
  and the `options` parameter accepts `null`.
- README documents the exact accepted inputs (strings, boxed numbers, arrays, BigInt, objects)
  in tables that are now verified by the test suite. Removed performance and size claims that
  benchmarks did not support (the package is about 0.8 kB minified, not ~300 B, and performs on
  par with lodash.isnumber and is-number rather than 2-3x faster).
- Package exports declare per-condition types (`import` → `index.d.ts`, `require` →
  `index.d.cts`), add `./package.json`, mark the package side-effect free, and ship only `dist`
  (no `src` or source maps).

## [1.0.2] - 2024-XX-XX

### Fixed
- Disallowed hexadecimal string coercion for consistency

## [1.0.1] - 2024-XX-XX

### Initial Release
- Basic `isNumber()` function with options support
- TypeScript support with full type definitions
- Zero runtime dependencies
- Three API variants: `isNumber()`, `isNumberStrict()`, `isNumberLoose()`

[Unreleased]: https://github.com/ersinkoc/IsNumber/compare/v1.2.2...HEAD
[1.2.2]: https://github.com/ersinkoc/IsNumber/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/ersinkoc/IsNumber/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/ersinkoc/IsNumber/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/ersinkoc/IsNumber/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/ersinkoc/IsNumber/releases/tag/v1.0.2
[1.0.1]: https://github.com/ersinkoc/IsNumber/releases/tag/v1.0.1
