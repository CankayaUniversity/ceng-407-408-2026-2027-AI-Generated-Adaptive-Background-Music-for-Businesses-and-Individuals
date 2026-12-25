import stylistic from '@stylistic/eslint-plugin'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import { defineConfig, globalIgnores } from 'eslint/config'
import { readdirSync } from 'node:fs'

import { generatedFiles } from './generated-files.mjs'

const features = readdirSync('src/features')

export default defineConfig([
  globalIgnores(['.next/**', ...generatedFiles]),

  ...nextVitals,
  ...nextTypescript,

  {
    plugins: { '@stylistic': stylistic },

    linterOptions: { noInlineConfig: true },

    rules: {
      '@stylistic/jsx-newline': ['error', { prevent: false }],

      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: ['block-like', 'export', 'return', 'throw'] },
        {
          blankLine: 'always',
          prev: ['block-like', 'const', 'directive', 'import', 'let'],
          next: '*',
        },
        { blankLine: 'any', prev: ['const', 'let'], next: ['const', 'let'] },
        { blankLine: 'any', prev: 'import', next: 'import' },
        { blankLine: 'always', prev: '*', next: ['multiline-const', 'multiline-expression'] },
        { blankLine: 'always', prev: ['multiline-const', 'multiline-expression'], next: '*' },
      ],

      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-check': true, 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true },
      ],

      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],

      'max-lines': ['error', 150],
    },
  },

  {
    files: ['**/*.ts', '**/*.tsx'],

    languageOptions: { parserOptions: { projectService: true } },

    rules: {
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/no-empty-function': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-unnecessary-boolean-literal-compare': 'error',
      '@typescript-eslint/no-unnecessary-condition': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/only-throw-error': 'error',
      '@typescript-eslint/prefer-promise-reject-errors': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/use-unknown-in-catch-callback-variable': 'error',
      'import/no-cycle': 'error',
      'import/no-duplicates': 'error',

      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            { target: './src/lib', from: ['./src/app', './src/components', './src/features'] },
            { target: './src/components', from: ['./src/app', './src/features'] },
            { target: './src/features', from: './src/app' },

            ...features.map((feature) => ({
              target: `./src/features/${feature}`,
              from: './src/features',
              except: [`./${feature}`],
            })),
          ],
        },
      ],

      'no-empty': 'error',
    },
  },
])
