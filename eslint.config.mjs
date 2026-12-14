import eslint from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import prettier from 'eslint-plugin-prettier';
import prettierConfig from 'eslint-config-prettier';
import n from 'eslint-plugin-n';

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      '.vscode-test/**',
      'scripts/**',
      '*.js',
      '**/*.test.ts',
      '**/*.spec.ts',
      'src/test/**',
      'vitest.config.mts'
    ]
  },
  eslint.configs.recommended,
  {
    files: ['src/**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: 'module',
        project: './tsconfig.json'
      },
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly'
      }
    },
    plugins: {
      '@typescript-eslint': tseslint,
      prettier,
      n
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      ...prettierConfig.rules,
      'prettier/prettier': 'error',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_'
      }],
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-non-null-assertion': 'warn',
      'no-console': 'off',
      'no-undef': 'off',
      // The extension runs on the Node bundled with VS Code. engines.vscode
      // is ^1.87.0 (Electron 27, Node 18.17), so flag Node APIs newer than that.
      'n/no-unsupported-features/node-builtins': ['error', { version: '>=18.17.0' }]
    }
  }
];