import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  addSearch,
  forgetSearch,
  forgetSearches,
  readSearches,
  rememberSearch,
} from '../../src/lib/recent-searches'

import { allowSaving } from './allow-saving'

const saved = new Map<string, string>()

const readSaved = () => readSearches(saved.get('recent searches of a visitor') ?? null)

beforeEach(() => {
  saved.clear()
  allowSaving()

  vi.stubGlobal('window', {
    localStorage: {
      setItem: (name: string, text: string) => saved.set(name, text),
      removeItem: (name: string) => saved.delete(name),
    },
  })
})

afterEach(() => {
  forgetSearches()
  vi.unstubAllGlobals()
})

test('the newest search is first and appears one time', () => {
  expect(addSearch(['jazz', 'rain'], 'rain')).toEqual(['rain', 'jazz'])
})

test('the list keeps only the last eight searches', () => {
  const searches = ['1', '2', '3', '4', '5', '6', '7', '8'].reduce<string[]>(addSearch, [])

  expect(addSearch(searches, '9')).toEqual(['9', '8', '7', '6', '5', '4', '3', '2'])
})

test('one search or all searches leave the device', () => {
  rememberSearch('jazz')
  rememberSearch('rain')
  expect(readSaved()).toEqual(['rain', 'jazz'])

  forgetSearch('rain')
  expect(readSaved()).toEqual(['jazz'])

  forgetSearches()
  expect(saved.size).toBe(0)
})

test.each([null, '', '{}', '[1]', 'null', '["jazz", null]'])(
  'the saved text %j gives a blank list',
  (text) => {
    expect(readSearches(text)).toEqual([])
  },
)
