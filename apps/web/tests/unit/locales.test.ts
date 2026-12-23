import { expect, test } from 'vitest'

import english from '../../src/locales/en.json'
import turkish from '../../src/locales/tr.json'

const englishWords = [
  'API',
  'cache',
  'database',
  'DeepSeek',
  'ElevenLabs',
  'FLUX',
  'GPU',
  'inference',
  'job',
  'LLM',
  'Lyria',
  'model',
  'OpenAI',
  'prompt',
  'Qwen',
  'seed',
  'server',
  'storage',
  'timeout',
  'token',
  'vision',
  'worker',
]

const turkishWords = ['komut', 'sunucu', 'veritabanı', 'önbellek']

const forbidden = [
  /[\u2013\u2014\u2212]/,
  /[\u2190-\u21ff\u27f5-\u27ff]|->|=>/,
  /[+-]?\d+[.,]\d+/,
  new RegExp(`(?<!\\p{L})(${englishWords.join('|')})s?(?!\\p{L})`, 'iu'),
  new RegExp(`(?<!\\p{L})(${turkishWords.join('|')})`, 'iu'),
]

function listTexts(group: object, path = ''): [string, string][] {
  return Object.entries(group).flatMap(([name, value]) =>
    typeof value === 'string' ? [[path + name, value]] : listTexts(value, `${path + name}.`),
  )
}

const allTexts = [...listTexts(turkish), ...listTexts(english)]

test('Turkish and English have the same texts', () => {
  const turkishNames = listTexts(turkish).map(([name]) => name)
  const englishNames = listTexts(english).map(([name]) => name)

  expect(englishNames).toEqual(turkishNames)
})

test('no text is blank', () => {
  expect(allTexts.filter(([, value]) => value.trim() === '')).toEqual([])
})

test('no text has a dash, an arrow, a decimal number or a technical word', () => {
  const badTexts = allTexts.filter(([, value]) => forbidden.some((pattern) => pattern.test(value)))

  expect(badTexts).toEqual([])
})

test.each([
  'Sad → Happy',
  'Valence · 0.68',
  'Calm — now slightly energetic',
  'The photo is sent to the vision AI',
  'Review the prompts',
  'Music generation needs an ElevenLabs key',
  'Müzik sunucusu kapalı',
])('the check finds the problem in "%s"', (example) => {
  expect(forbidden.some((pattern) => pattern.test(example))).toBe(true)
})
