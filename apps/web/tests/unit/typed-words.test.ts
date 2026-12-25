import { expect, test } from 'vitest'

import {
  cleanWords,
  followAddress,
  sendToAddress,
  type TypedWords,
} from '../../src/features/search/typed-words'

const start: TypedWords = { typed: '', inAddress: '', onTheWay: [] }

test('letters typed while the address changes stay', () => {
  const sent = sendToAddress({ ...start, typed: 'jazz b' }, 'jazz')

  expect(followAddress(sent, 'jazz')).toEqual({ typed: 'jazz b', inAddress: 'jazz', onTheWay: [] })
})

test('an older own address does not replace newer words', () => {
  const first = sendToAddress({ ...start, typed: 'jazz' }, 'ja')
  const second = sendToAddress(first, 'jazz')

  expect(followAddress(second, 'ja')).toMatchObject({ typed: 'jazz', onTheWay: ['jazz'] })
  expect(followAddress(second, 'jazz')).toMatchObject({ typed: 'jazz', onTheWay: [] })
})

test('a link to another search changes the field', () => {
  const open = { ...start, typed: 'jazz', inAddress: 'jazz' }

  expect(followAddress(open, '')).toEqual(start)
})

test('words lose the spaces around them and stay short', () => {
  expect(cleanWords('  jazz ')).toBe('jazz')
  expect(cleanWords('a'.repeat(120))).toHaveLength(100)
})
