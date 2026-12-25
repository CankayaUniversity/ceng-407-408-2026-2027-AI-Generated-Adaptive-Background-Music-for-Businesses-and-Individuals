import { expect, test } from 'vitest'

import { adminTexts } from '../../src/locales/admin-texts'
import { languages, texts, type Language } from '../../src/locales/languages'
import { legalTexts } from '../../src/locales/legal-texts'
import { forbiddenWords } from '../browser/forbidden-words'

type Texts = string | Texts[] | { [name: string]: Texts }

const forbiddenSigns = [
  /[\u2013\u2014\u2212]/,
  /[\u2190-\u21ff\u27f5-\u27ff]|->|=>/,
  /[+-]?\d+[.,]\d+/,
]

function listTexts(group: Texts, path: string[] = []): [string, string][] {
  return typeof group === 'string'
    ? [[path.join('.'), group]]
    : Object.entries(group).flatMap(([name, value]) => listTexts(value, [...path, name]))
}

function listTextsOf(language: Language): [string, string][] {
  return listTexts([texts[language], legalTexts[language], { admin: adminTexts[language] }])
}

function hasAny(patterns: RegExp[], text: string) {
  return patterns.some((pattern) => pattern.test(text))
}

const allTexts = languages.flatMap(listTextsOf)
const names = listTextsOf('tr').map(([name]) => name)

test.each(languages)('the language "%s" has each text', (language) => {
  expect(listTextsOf(language).map(([name]) => name)).toEqual(names)
})

test('no text has two names', () => {
  const versions = names.map((name) =>
    allTexts.filter(([other]) => other === name).map(([, value]) => value),
  )

  const together = versions.map((version) => version.join(' / '))

  expect(together).toEqual([...new Set(together)])
})

test('no text is blank', () => {
  expect(allTexts.filter(([, value]) => value.trim() === '')).toEqual([])
})

test('no text has a dash, an arrow or a decimal number', () => {
  expect(allTexts.filter(([, value]) => hasAny(forbiddenSigns, value))).toEqual([])
})

test('only the admin area has technical words', () => {
  const badTexts = allTexts.filter(
    ([name, value]) => !name.startsWith('2.admin.') && hasAny(forbiddenWords, value),
  )

  expect(badTexts).toEqual([])
})

test.each([
  'Sad → Happy',
  'Valence · 0.68',
  'Calm — now slightly energetic',
  'The photo is sent to the vision AI',
  'Review the prompts',
  'Music generation needs an ElevenLabs key',
  'Planned with Qwen4-35B',
  'Müzik sunucusu kapalı',
])('the check finds the problem in "%s"', (example) => {
  expect(hasAny([...forbiddenSigns, ...forbiddenWords], example)).toBe(true)
})

test.each(['4eZ7H7xefxF2joB6y-pH3m', 'XaXp2HSl0qwiHxddpN7Llm'])(
  'the check finds no word inside the random id "%s"',
  (id) => {
    expect(hasAny(forbiddenWords, id)).toBe(false)
  },
)
