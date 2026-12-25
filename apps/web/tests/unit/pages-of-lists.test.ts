import { expect, test } from 'vitest'

import { joinPages, pageByPage } from '../../src/lib/api/pages'

test('a list continues after its last page', () => {
  expect(pageByPage.getNextPageParam({ items: [1], next: 'c2' })).toBe('c2')
  expect(pageByPage.getNextPageParam({ items: [], next: null })).toBeNull()
})

test('the pages of a list are one list', () => {
  const pages = [
    { items: [1, 2], next: 'c2' },
    { items: [], next: 'c3' },
    { items: [3], next: null },
  ]

  expect(joinPages({ pages })).toEqual([1, 2, 3])
})
