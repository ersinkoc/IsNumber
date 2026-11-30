import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', 'coverage/', 'node_modules/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      'prefer-const': 'error',
    },
  },
  {
    // Package smoke tests are plain Node.js scripts run against the installed archive.
    files: ['**/*.mjs', '**/*.cjs'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly' } },
  },
  {
    files: ['tests/**/*.ts'],
    rules: {
      // The behavior table deliberately exercises boxed primitives.
      'no-new-wrappers': 'off',
      '@typescript-eslint/no-wrapper-object-types': 'off',
    },
  }
);
