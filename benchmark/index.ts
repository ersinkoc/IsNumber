import { Bench } from 'tinybench';
import { isNumber, isNumberLoose, isNumberStrict } from '../src/index';

// Inlined copies of the comparison libraries' logic, so the benchmark needs no extra dependencies.
// lodash.isnumber@3.0.3: also returns true for NaN, Infinity and boxed numbers.
// eslint-disable-next-line @typescript-eslint/unbound-method -- intrinsic captured once and always invoked with .call()
const objectToString = Object.prototype.toString;
const lodashIsNumber = (value: unknown): boolean =>
  typeof value === 'number' ||
  (!!value && typeof value === 'object' && objectToString.call(value) === '[object Number]');

// is-number@7.0.0: accepts finite numbers and numeric strings (including '0x1F').
const isNumberNpm = (value: unknown): boolean => {
  if (typeof value === 'number') {
    return value - value === 0;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    return Number.isFinite(+value);
  }
  return false;
};

const groups: Record<string, unknown[]> = {
  numbers: [42, 0, -3.14, 1e10, NaN, Infinity],
  strings: ['123', '3.14', '1e10', '', 'abc', ' 5 '],
  mixed: [
    42,
    0,
    -3.14,
    '123',
    '3.14',
    '1e10',
    '',
    'abc',
    NaN,
    Infinity,
    new Number(5),
    true,
    null,
    undefined,
    {},
    [],
    [1],
  ],
};

const coercion = { allowCoercion: true };

async function runBenchmarks(): Promise<void> {
  for (const [name, values] of Object.entries(groups)) {
    const bench = new Bench({ time: 500 });
    let sink = 0;
    const add = (label: string, fn: (value: unknown) => boolean): void => {
      bench.add(label, () => {
        for (const value of values) sink += fn(value) ? 1 : 0;
      });
    };

    add('@oxog/isnumber isNumberStrict', isNumberStrict);
    add('@oxog/isnumber isNumber', (value) => isNumber(value));
    add('@oxog/isnumber isNumber (coercion)', (value) => isNumber(value, coercion));
    add('@oxog/isnumber isNumberLoose', isNumberLoose);
    add('lodash.isnumber (inlined)', lodashIsNumber);
    add('is-number (inlined)', isNumberNpm);

    await bench.run();

    console.log(`\n${name} (${values.length} values per operation)`);
    for (const task of bench.tasks) {
      const hz = task.result?.hz ?? 0;
      console.log(
        `  ${task.name.padEnd(38)} ${Math.round(hz).toLocaleString('en-US').padStart(14)} ops/s`
      );
    }
    if (sink < 0) console.log(sink);
  }
}

runBenchmarks().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
