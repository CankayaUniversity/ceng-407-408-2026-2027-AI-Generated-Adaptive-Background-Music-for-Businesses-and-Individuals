import stylistic from '@stylistic/eslint-plugin'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['.next/**', 'next-env.d.ts']),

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
])
