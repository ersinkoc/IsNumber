import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  // Keep the syntax level of the 1.x (tsc, ES2015) builds.
  target: 'es2015',
  keepNames: true,
  platform: 'neutral',
  sourcemap: false,
  splitting: false,
  treeshake: false,
});
