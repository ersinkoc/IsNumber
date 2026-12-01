import { oxogConfig } from './eslint.base.mjs';

export default [
  ...oxogConfig(),
  {
    // Repo policy kept from 1.x
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  {
    files: ['tests/**/*.ts'],
    rules: {
      // The behavior table deliberately exercises boxed primitives.
      'no-new-wrappers': 'off',
      '@typescript-eslint/no-wrapper-object-types': 'off',
    },
  },
];
