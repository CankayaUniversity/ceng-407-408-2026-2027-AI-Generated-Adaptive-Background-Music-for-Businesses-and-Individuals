import { expect, test } from 'vitest'

import { findMovedRows } from '../../src/lib/find-moved-rows'

const list = new Map([
  ['first', 0],
  ['second', 56],
  ['third', 112],
])

test('the rows below a removed row move up', () => {
  const current = new Map([
    ['first', 0],
    ['third', 56],
  ])

  expect(findMovedRows(list, current)).toEqual(new Map([['third', 56]]))
})

test('the rows below a new row make room', () => {
  const current = new Map([
    ['first', 0],
    ['new', 56],
    ['second', 112],
    ['third', 168],
  ])

  expect(findMovedRows(list, current)).toEqual(
    new Map([
      ['second', -56],
      ['third', -56],
    ]),
  )
})

test('nothing moves when the order changes or when several rows leave', () => {
  const sorted = new Map([
    ['third', 0],
    ['second', 56],
    ['first', 112],
  ])

  expect(findMovedRows(list, sorted).size).toBe(0)
  expect(findMovedRows(list, new Map([['third', 0]])).size).toBe(0)
})
