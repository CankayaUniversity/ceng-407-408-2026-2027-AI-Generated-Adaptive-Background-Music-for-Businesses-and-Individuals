import { expect, test } from 'vitest'

import english from '../../src/locales/en.json'
import turkish from '../../src/locales/tr.json'

function listTexts(group: object, path = ''): [string, string][] {
  return Object.entries(group).flatMap(([name, value]) =>
    typeof value === 'string' ? [[path + name, value]] : listTexts(value, `${path + name}.`),
  )
}

test('Turkish and English have the same texts', () => {
  const turkishNames = listTexts(turkish).map(([name]) => name)
  const englishNames = listTexts(english).map(([name]) => name)

  expect(englishNames).toEqual(turkishNames)
})

test('no text is blank', () => {
  const blankTexts = [...listTexts(turkish), ...listTexts(english)].filter(
    ([, value]) => value.trim() === '',
  )

  expect(blankTexts).toEqual([])
})
