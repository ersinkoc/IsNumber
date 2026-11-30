// Runs against the packed and installed archive (see scripts/check-package.mjs).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import isNumberDefault, { isNumber, isNumberLoose, isNumberStrict } from '@oxog/isnumber';

const require = createRequire(import.meta.url);
const cjs = require('@oxog/isnumber');

assert.equal(isNumberDefault, isNumber);
assert.equal(cjs.default, cjs.isNumber);
assert.equal(require('@oxog/isnumber/package.json').name, '@oxog/isnumber');

for (const m of [{ isNumber, isNumberLoose, isNumberStrict }, cjs]) {
  assert.equal(m.isNumber(5), true);
  assert.equal(m.isNumber(-0), true);
  assert.equal(m.isNumber(NaN), false);
  assert.equal(m.isNumber(Infinity), false);
  assert.equal(m.isNumber('5'), false);
  assert.equal(m.isNumber('5', { allowCoercion: true }), true);
  assert.equal(m.isNumber(' 1e3 ', { allowCoercion: true }), true);
  assert.equal(m.isNumber('0x1F', { allowCoercion: true }), false);
  assert.equal(m.isNumber('0b101', { allowCoercion: true }), false);
  assert.equal(m.isNumber('0o7', { allowCoercion: true }), false);
  assert.equal(m.isNumber('Infinity', { allowCoercion: true }), false);
  assert.equal(m.isNumber(new Number(5)), false);
  assert.equal(m.isNumber(new Number(5), { allowBoxed: true }), true);
  assert.equal(m.isNumber(runInNewContext('new Number(5)'), { allowBoxed: true }), true);
  assert.equal(m.isNumber(Object.create(Number.prototype), { allowBoxed: true }), false);
  assert.equal(m.isNumber(5, null), true);
  assert.equal(m.isNumberStrict(new Number(5)), false);
  assert.equal(m.isNumberLoose('5'), true);
  assert.equal(m.isNumberLoose([1]), false);
  assert.equal(m.isNumberLoose(BigInt(1)), false);
}

console.log('smoke ok');
