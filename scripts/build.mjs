// Builds dist/ with the TypeScript compiler only:
//   dist/index.js   + dist/index.d.ts   (ES module, used by `import`)
//   dist/index.cjs  + dist/index.d.cts  (CommonJS, used by `require`)
import { execFileSync } from 'node:child_process';
import { copyFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const cjsTmp = join(dist, '.cjs');
const tsc = join(root, 'node_modules/typescript/bin/tsc');
const run = args => execFileSync(process.execPath, [tsc, '-p', join(root, 'tsconfig.json'), ...args], { cwd: root, stdio: 'inherit' });

rmSync(dist, { recursive: true, force: true });
run(['--outDir', dist]);
run(['--outDir', cjsTmp, '--module', 'commonjs', '--declaration', 'false']);
renameSync(join(cjsTmp, 'index.js'), join(dist, 'index.cjs'));
rmSync(cjsTmp, { recursive: true, force: true });
// The declarations describe both builds; the .d.cts copy tells TypeScript the CommonJS file is CommonJS.
copyFileSync(join(dist, 'index.d.ts'), join(dist, 'index.d.cts'));
